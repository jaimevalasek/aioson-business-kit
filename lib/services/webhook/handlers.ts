/* eslint-disable @typescript-eslint/no-explicit-any */
import type Stripe from "stripe";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";

// Handlers do webhook Stripe → mutação local + enfileiramento no outbox.
// Tudo roda dentro da MESMA transação do route (atomicidade — SEC-SBD-04, BR-01).
// Mapa inbound→outbound: discovery.md §9.
// Payloads do Stripe variam entre versões da API; navegamos o objeto de forma frouxa.

type Tx = Prisma.TransactionClient;

const idOf = (v: any): string | null =>
  typeof v === "string" ? v : (v?.id ?? null);

async function upsertCustomer(
  tx: Tx,
  p: { email: string; name: string | null; stripeCustomerId: string | null },
) {
  return tx.customer.upsert({
    where: { email: p.email },
    update: {
      name: p.name ?? undefined,
      stripeCustomerId: p.stripeCustomerId ?? undefined,
    },
    create: { email: p.email, name: p.name, stripeCustomerId: p.stripeCustomerId },
  });
}

async function enqueue(
  tx: Tx,
  eventType: string,
  payload: Record<string, unknown>,
  refs: { licenseId?: number; orderId?: number; subscriptionId?: number; aiosonAppId: string },
  occurredAt: Date,
) {
  await tx.aiosonOutboundEvent.create({
    data: {
      eventUid: randomUUID(),
      eventType,
      licenseId: refs.licenseId ?? null,
      orderId: refs.orderId ?? null,
      subscriptionId: refs.subscriptionId ?? null,
      aiosonAppId: refs.aiosonAppId,
      payloadJson: { ...payload, occurred_at: occurredAt.toISOString() } as Prisma.InputJsonValue,
      occurredAt,
      nextAttemptAt: occurredAt,
      syncStatus: "pending",
    },
  });
}

function licensePayload(a: {
  aiosonAppId: string;
  email: string;
  amount: number;
  currency: string;
  pricingModel: string;
  externalPaymentId?: string | null;
  externalSubscriptionId?: string | null;
}): Record<string, unknown> {
  return {
    event: "license.created",
    app_id: a.aiosonAppId,
    customer_email: a.email,
    amount: a.amount,
    currency: a.currency.toUpperCase(),
    pricing_model: a.pricingModel,
    external_payment_id: a.externalPaymentId ?? null,
    external_subscription_id: a.externalSubscriptionId ?? null,
  };
}

// ── checkout.session.completed (compra única ou início de assinatura) ──
async function handleCheckout(tx: Tx, s: any, occurredAt: Date) {
  const productId = Number(s.metadata?.product_id);
  if (!productId) return;
  const product = await tx.product.findUnique({ where: { id: productId } });
  if (!product) return;

  const email =
    s.customer_details?.email ?? s.customer_email ?? `desconhecido+${s.id}@local`;
  const customer = await upsertCustomer(tx, {
    email,
    name: s.customer_details?.name ?? null,
    stripeCustomerId: idOf(s.customer),
  });
  const currency = (s.currency ?? product.currency) as string;

  if (s.mode === "subscription") {
    const stripeSubId = idOf(s.subscription) ?? `sub_${s.id}`;
    const subscription = await tx.subscription.create({
      data: {
        productId,
        customerId: customer.id,
        status: "active",
        stripeSubscriptionId: stripeSubId,
      },
    });
    const license = await tx.license.create({
      data: {
        productId,
        customerId: customer.id,
        subscriptionId: subscription.id,
        aiosonAppId: product.aiosonAppId,
        status: "pending",
      },
    });
    await enqueue(
      tx,
      "subscription.created",
      { app_id: product.aiosonAppId, external_subscription_id: stripeSubId },
      { subscriptionId: subscription.id, licenseId: license.id, aiosonAppId: product.aiosonAppId },
      occurredAt,
    );
    await enqueue(
      tx,
      "license.created",
      licensePayload({
        aiosonAppId: product.aiosonAppId,
        email,
        amount: s.amount_total ?? product.priceAmount,
        currency,
        pricingModel: product.pricingModel,
        externalSubscriptionId: stripeSubId,
      }),
      { licenseId: license.id, subscriptionId: subscription.id, aiosonAppId: product.aiosonAppId },
      occurredAt,
    );
  } else {
    const pi = idOf(s.payment_intent);
    const order = await tx.order.create({
      data: {
        productId,
        customerId: customer.id,
        kind: "one_time",
        amount: s.amount_total ?? product.priceAmount,
        currency: currency.toUpperCase(),
        status: "paid",
        stripePaymentIntentId: pi,
        stripeCheckoutSessionId: s.id,
      },
    });
    const license = await tx.license.create({
      data: {
        productId,
        customerId: customer.id,
        orderId: order.id,
        aiosonAppId: product.aiosonAppId,
        status: "pending",
      },
    });
    await enqueue(
      tx,
      "payment.paid",
      { app_id: product.aiosonAppId, external_payment_id: pi, amount: order.amount, currency: order.currency },
      { orderId: order.id, licenseId: license.id, aiosonAppId: product.aiosonAppId },
      occurredAt,
    );
    await enqueue(
      tx,
      "license.created",
      licensePayload({
        aiosonAppId: product.aiosonAppId,
        email,
        amount: order.amount,
        currency: order.currency,
        pricingModel: product.pricingModel,
        externalPaymentId: pi,
      }),
      { licenseId: license.id, orderId: order.id, aiosonAppId: product.aiosonAppId },
      occurredAt,
    );
  }
}

function subIdFromInvoice(inv: any): string | null {
  return idOf(inv.subscription) ?? idOf(inv.parent?.subscription_details?.subscription);
}

// ── invoice.paid (renovação de assinatura) ──
async function handleInvoicePaid(tx: Tx, inv: any, occurredAt: Date) {
  const stripeSubId = subIdFromInvoice(inv);
  if (!stripeSubId) return;
  const subscription = await tx.subscription.findUnique({
    where: { stripeSubscriptionId: stripeSubId },
    include: { product: true, licenses: true },
  });
  if (!subscription) return;

  const periodEndUnix = inv.lines?.data?.[0]?.period?.end as number | undefined;
  const periodEnd = periodEndUnix ? new Date(periodEndUnix * 1000) : null;

  await tx.order.create({
    data: {
      productId: subscription.productId,
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      kind: "subscription_invoice",
      amount: inv.amount_paid ?? 0,
      currency: ((inv.currency ?? "brl") as string).toUpperCase(),
      status: "paid",
      stripeInvoiceId: idOf(inv),
    },
  });
  await tx.subscription.update({
    where: { id: subscription.id },
    data: { status: "active", currentPeriodEnd: periodEnd ?? undefined },
  });

  const license = subscription.licenses[0];
  if (license) {
    await tx.license.update({
      where: { id: license.id },
      data: { status: "active", expiresAt: periodEnd ?? undefined, lastEventType: "license.renewed" },
    });
    await enqueue(
      tx,
      "license.renewed",
      { app_id: subscription.product.aiosonAppId, external_subscription_id: stripeSubId },
      { licenseId: license.id, subscriptionId: subscription.id, aiosonAppId: subscription.product.aiosonAppId },
      occurredAt,
    );
  }
}

// ── invoice.payment_failed (past_due) ──
async function handleInvoiceFailed(tx: Tx, inv: any, occurredAt: Date) {
  const stripeSubId = subIdFromInvoice(inv);
  if (!stripeSubId) return;
  const subscription = await tx.subscription.findUnique({
    where: { stripeSubscriptionId: stripeSubId },
    include: { product: true, licenses: true },
  });
  if (!subscription) return;

  await tx.subscription.update({ where: { id: subscription.id }, data: { status: "past_due" } });
  const license = subscription.licenses[0];
  if (license) {
    await tx.license.update({
      where: { id: license.id },
      data: { status: "past_due", lastEventType: "license.past_due" },
    });
    await enqueue(
      tx,
      "license.past_due",
      { app_id: subscription.product.aiosonAppId, external_subscription_id: stripeSubId },
      { licenseId: license.id, subscriptionId: subscription.id, aiosonAppId: subscription.product.aiosonAppId },
      occurredAt,
    );
  }
}

// ── customer.subscription.deleted (cancelamento) ──
async function handleSubDeleted(tx: Tx, sub: any, occurredAt: Date) {
  const subscription = await tx.subscription.findUnique({
    where: { stripeSubscriptionId: sub.id },
    include: { product: true, licenses: true },
  });
  if (!subscription) return;

  await tx.subscription.update({
    where: { id: subscription.id },
    data: { status: "canceled", canceledAt: occurredAt },
  });
  const license = subscription.licenses[0];
  if (license) {
    await tx.license.update({
      where: { id: license.id },
      data: { status: "cancelled", lastEventType: "license.cancelled" },
    });
    await enqueue(
      tx,
      "license.cancelled",
      { app_id: subscription.product.aiosonAppId, external_subscription_id: sub.id },
      { licenseId: license.id, subscriptionId: subscription.id, aiosonAppId: subscription.product.aiosonAppId },
      occurredAt,
    );
  }
}

// ── charge.refunded (reembolso → revoga se total; reverte comissão) ──
async function handleRefund(tx: Tx, charge: any, occurredAt: Date) {
  const pi = idOf(charge.payment_intent);
  if (!pi) return;
  const order = await tx.order.findUnique({
    where: { stripePaymentIntentId: pi },
    include: { product: true, licenses: true },
  });
  if (!order) return;

  const refunded = (charge.amount_refunded ?? 0) as number;
  const full = refunded >= order.amount;
  await tx.order.update({
    where: { id: order.id },
    data: { status: full ? "refunded" : "partially_refunded", refundedAmount: refunded },
  });

  const license = order.licenses[0];
  if (license && full) {
    await tx.license.update({
      where: { id: license.id },
      data: { status: "revoked", lastEventType: "payment.refunded" },
    });
  }
  if (license) {
    await enqueue(
      tx,
      "payment.refunded",
      { app_id: order.product.aiosonAppId, external_payment_id: pi, amount_refunded: refunded, full },
      { licenseId: license.id, orderId: order.id, aiosonAppId: order.product.aiosonAppId },
      occurredAt,
    );
  }
}

export async function handleStripeEvent(tx: Tx, event: Stripe.Event): Promise<void> {
  const occurredAt = new Date(event.created * 1000);
  const obj = event.data.object as unknown as any;

  switch (event.type) {
    case "checkout.session.completed":
      return handleCheckout(tx, obj, occurredAt);
    case "invoice.paid":
      return handleInvoicePaid(tx, obj, occurredAt);
    case "invoice.payment_failed":
      return handleInvoiceFailed(tx, obj, occurredAt);
    case "customer.subscription.deleted":
      return handleSubDeleted(tx, obj, occurredAt);
    case "charge.refunded":
      return handleRefund(tx, obj, occurredAt);
    default:
      return; // demais eventos: ignorados
  }
}
