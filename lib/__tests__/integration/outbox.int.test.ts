import { describe, it, expect, beforeEach, afterAll } from "vitest";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { processOutbox } from "@/lib/services/outbox-processor";
import { resetDb } from "./_helpers";

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

let n = 0;
function makeOutbound(over: Partial<Prisma.AiosonOutboundEventUncheckedCreateInput> = {}) {
  return prisma.aiosonOutboundEvent.create({
    data: {
      eventUid: "uid_" + ++n,
      eventType: "license.created",
      aiosonAppId: "app_demo",
      payloadJson: { event: "license.created" },
      occurredAt: new Date(),
      nextAttemptAt: new Date(),
      syncStatus: "pending",
      ...over,
    },
  });
}

describe("outbox-processor (integração — Aioson não configurado)", () => {
  it("evento pending vira failed com backoff (CA-S02)", async () => {
    const ev = await makeOutbound();
    const res = await processOutbox();

    expect(res.processed).toBe(1);
    expect(res.failed).toBe(1);
    const after = await prisma.aiosonOutboundEvent.findUniqueOrThrow({ where: { id: ev.id } });
    expect(after.syncStatus).toBe("failed");
    expect(after.attempts).toBe(1);
    expect(after.nextAttemptAt!.getTime()).toBeGreaterThan(Date.now());
    expect(after.lastError).toBeTruthy();
  });

  it("reclaim de evento 'sending' órfão (>5min) — é reprocessado", async () => {
    const ev = await makeOutbound({ syncStatus: "sending" });
    await prisma.$executeRawUnsafe(
      "UPDATE aioson_outbound_events SET updated_at = ? WHERE id = ?",
      new Date(Date.now() - 10 * 60 * 1000),
      ev.id,
    );

    const res = await processOutbox();
    expect(res.processed).toBe(1);
    expect((await prisma.aiosonOutboundEvent.findUniqueOrThrow({ where: { id: ev.id } })).syncStatus).toBe("failed");
  });

  it("'sending' recente NÃO é reclamado", async () => {
    const ev = await makeOutbound({ syncStatus: "sending" });
    const res = await processOutbox();

    expect(res.processed).toBe(0);
    expect((await prisma.aiosonOutboundEvent.findUniqueOrThrow({ where: { id: ev.id } })).syncStatus).toBe("sending");
  });

  it("evento com attempts >= maxAttempts é ignorado (não reincrementa)", async () => {
    const ev = await makeOutbound({
      syncStatus: "failed",
      attempts: 8,
      maxAttempts: 8,
      nextAttemptAt: new Date(Date.now() - 1000),
    });
    const res = await processOutbox();

    expect(res.processed).toBe(0);
    expect((await prisma.aiosonOutboundEvent.findUniqueOrThrow({ where: { id: ev.id } })).attempts).toBe(8);
  });
});
