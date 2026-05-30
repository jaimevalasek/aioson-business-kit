import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import {
  resetDb,
  seedProduct,
  ingest,
  evtCheckoutOneTime,
  evtCheckoutSub,
  evtInvoiceFailed,
  evtSubDeleted,
  evtChargeRefunded,
} from "./_helpers";

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("webhook handlers (integração — DB real)", () => {
  it("checkout one_time cria customer+order(paid)+license(pending) e enfileira 2 eventos", async () => {
    const product = await seedProduct({ pricingModel: "one_time" });
    expect(await ingest(evtCheckoutOneTime({ productId: product.id }))).toBe("ok");

    const orders = await prisma.order.findMany();
    expect(orders).toHaveLength(1);
    expect(orders[0].status).toBe("paid");
    expect(orders[0].kind).toBe("one_time");

    const licenses = await prisma.license.findMany();
    expect(licenses).toHaveLength(1);
    expect(licenses[0].status).toBe("pending");

    const out = await prisma.aiosonOutboundEvent.findMany();
    expect(out.map((o) => o.eventType).sort()).toEqual(["license.created", "payment.paid"]);
  });

  it("é idempotente: mesmo event.id processado 2x não duplica", async () => {
    const product = await seedProduct({ pricingModel: "one_time" });
    const evt = evtCheckoutOneTime({ productId: product.id, eventId: "evt_dup" });
    expect(await ingest(evt)).toBe("ok");
    expect(await ingest(evt)).toBe("duplicate");

    expect(await prisma.order.count()).toBe(1);
    expect(await prisma.license.count()).toBe(1);
    expect(await prisma.aiosonOutboundEvent.count()).toBe(2);
  });

  it("checkout subscription cria subscription(active)+license(pending)", async () => {
    const product = await seedProduct({ pricingModel: "monthly" });
    await ingest(evtCheckoutSub({ productId: product.id, sub: "sub_A" }));

    const subs = await prisma.subscription.findMany();
    expect(subs).toHaveLength(1);
    expect(subs[0].status).toBe("active");
    expect(subs[0].stripeSubscriptionId).toBe("sub_A");

    const out = await prisma.aiosonOutboundEvent.findMany();
    expect(out.map((o) => o.eventType).sort()).toEqual(["license.created", "subscription.created"]);
  });

  it("invoice.payment_failed marca subscription+license past_due", async () => {
    const product = await seedProduct({ pricingModel: "monthly" });
    await ingest(evtCheckoutSub({ productId: product.id, sub: "sub_B" }));
    await ingest(evtInvoiceFailed({ sub: "sub_B" }));

    expect((await prisma.subscription.findFirstOrThrow()).status).toBe("past_due");
    expect((await prisma.license.findFirstOrThrow()).status).toBe("past_due");
    const types = (await prisma.aiosonOutboundEvent.findMany()).map((o) => o.eventType);
    expect(types).toContain("license.past_due");
  });

  it("customer.subscription.deleted cancela subscription+license", async () => {
    const product = await seedProduct({ pricingModel: "monthly" });
    await ingest(evtCheckoutSub({ productId: product.id, sub: "sub_C" }));
    await ingest(evtSubDeleted({ sub: "sub_C" }));

    expect((await prisma.subscription.findFirstOrThrow()).status).toBe("canceled");
    expect((await prisma.license.findFirstOrThrow()).status).toBe("cancelled");
    const types = (await prisma.aiosonOutboundEvent.findMany()).map((o) => o.eventType);
    expect(types).toContain("license.cancelled");
  });

  it("charge.refunded total revoga a licença e marca order refunded", async () => {
    const product = await seedProduct({ pricingModel: "one_time" });
    await ingest(evtCheckoutOneTime({ productId: product.id, pi: "pi_R" }));
    await ingest(evtChargeRefunded({ pi: "pi_R", amountRefunded: 4990 }));

    const order = await prisma.order.findFirstOrThrow();
    expect(order.status).toBe("refunded");
    expect(order.refundedAmount).toBe(4990);
    expect((await prisma.license.findFirstOrThrow()).status).toBe("revoked");
    const types = (await prisma.aiosonOutboundEvent.findMany()).map((o) => o.eventType);
    expect(types).toContain("payment.refunded");
  });

  it("charge.refunded parcial mantém a licença (partially_refunded)", async () => {
    const product = await seedProduct({ pricingModel: "one_time" });
    await ingest(evtCheckoutOneTime({ productId: product.id, pi: "pi_P" }));
    await ingest(evtChargeRefunded({ pi: "pi_P", amountRefunded: 1000 }));

    expect((await prisma.order.findFirstOrThrow()).status).toBe("partially_refunded");
    expect((await prisma.license.findFirstOrThrow()).status).toBe("pending");
  });
});
