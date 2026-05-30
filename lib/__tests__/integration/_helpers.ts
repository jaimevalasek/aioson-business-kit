import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleStripeEvent } from "@/lib/services/webhook/handlers";

const TABLES = [
  "aioson_outbound_events",
  "licenses",
  "orders",
  "subscriptions",
  "customers",
  "products",
  "webhook_events",
  "settings",
];

export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS=0");
  for (const t of TABLES) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${t}\``);
  }
  await prisma.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS=1");
}

export function seedProduct(over: Partial<Prisma.ProductCreateInput> = {}) {
  return prisma.product.create({
    data: {
      name: "App Demo",
      slug: "demo-" + (++seq),
      aiosonAppId: "app_demo",
      status: "published",
      pricingModel: "monthly",
      priceAmount: 4990,
      currency: "BRL",
      ...over,
    },
  });
}

// Espelha a transação da rota /api/stripe/webhook (idempotência + handlers).
// Mantido aqui (e não na produção) para não modificar código sob teste.
export async function ingest(event: unknown): Promise<"ok" | "duplicate"> {
  const e = event as { id: string; type: string };
  try {
    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          provider: "stripe",
          eventId: e.id,
          eventType: e.type,
          payloadJson: event as Prisma.InputJsonValue,
          status: "processed",
          processedAt: new Date(),
        },
      });
      await handleStripeEvent(tx, event as Parameters<typeof handleStripeEvent>[1]);
    });
    return "ok";
  } catch (err) {
    if (err && typeof err === "object" && (err as { code?: string }).code === "P2002") {
      return "duplicate";
    }
    throw err;
  }
}

// ── Factories de eventos Stripe (campos mínimos que os handlers leem) ──
let seq = 0;
const uid = (p: string) => `${p}_${++seq}`;
const CREATED = 1_700_000_000;

export function evtCheckoutOneTime(a: { productId: number; eventId?: string; pi?: string; email?: string }) {
  return {
    id: a.eventId ?? uid("evt"),
    type: "checkout.session.completed",
    created: CREATED,
    data: {
      object: {
        id: uid("cs"),
        mode: "payment",
        metadata: { product_id: String(a.productId), aioson_app_id: "app_demo" },
        customer: "cus_1",
        customer_details: { email: a.email ?? "buyer@test.com", name: "Buyer" },
        payment_intent: a.pi ?? uid("pi"),
        amount_total: 4990,
        currency: "brl",
      },
    },
  };
}

export function evtCheckoutSub(a: { productId: number; eventId?: string; sub?: string; email?: string }) {
  return {
    id: a.eventId ?? uid("evt"),
    type: "checkout.session.completed",
    created: CREATED,
    data: {
      object: {
        id: uid("cs"),
        mode: "subscription",
        metadata: { product_id: String(a.productId), aioson_app_id: "app_demo" },
        customer: "cus_1",
        customer_details: { email: a.email ?? "sub@test.com", name: "Sub Buyer" },
        subscription: a.sub ?? "sub_1",
        amount_total: 4990,
        currency: "brl",
      },
    },
  };
}

export function evtInvoiceFailed(a: { sub: string; eventId?: string }) {
  return {
    id: a.eventId ?? uid("evt"),
    type: "invoice.payment_failed",
    created: CREATED,
    data: { object: { id: uid("in"), subscription: a.sub } },
  };
}

export function evtSubDeleted(a: { sub: string; eventId?: string }) {
  return {
    id: a.eventId ?? uid("evt"),
    type: "customer.subscription.deleted",
    created: CREATED,
    data: { object: { id: a.sub } },
  };
}

export function evtChargeRefunded(a: { pi: string; amountRefunded: number; eventId?: string }) {
  return {
    id: a.eventId ?? uid("evt"),
    type: "charge.refunded",
    created: CREATED,
    data: { object: { id: uid("ch"), payment_intent: a.pi, amount_refunded: a.amountRefunded } },
  };
}
