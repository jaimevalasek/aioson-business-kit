import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { postEvent } from "./aioson-client";
import { applyAiosonResponse } from "./license-service";

// Drena o outbox: envia eventos pendentes/falhos ao aioson.com com retry/backoff.
// Idempotência no lado do aioson.com via eventUid estável. Nenhum evento perdido (CA-S02).
export async function processOutbox(
  batch = 10,
): Promise<{ processed: number; synced: number; failed: number }> {
  const now = new Date();
  const staleBefore = new Date(now.getTime() - 5 * 60 * 1000);
  const due = await prisma.aiosonOutboundEvent.findMany({
    where: {
      OR: [
        {
          syncStatus: { in: ["pending", "failed"] },
          OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
        },
        // Reclaim de eventos "sending" órfãos (crash entre o set "sending" e o update
        // final) para não perder eventos — CA-S02.
        { syncStatus: "sending", updatedAt: { lt: staleBefore } },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: batch * 3,
  });

  let processed = 0;
  let synced = 0;
  let failed = 0;

  for (const ev of due) {
    if (processed >= batch) break;
    if (ev.attempts >= ev.maxAttempts) continue;
    processed++;

    await prisma.aiosonOutboundEvent.update({
      where: { id: ev.id },
      data: { syncStatus: "sending" },
    });

    const payload = (ev.payloadJson ?? {}) as Record<string, unknown>;
    const result = await postEvent(payload, ev.eventUid);

    if (result.ok) {
      await applyAiosonResponse(ev, result.data ?? null);
      await prisma.aiosonOutboundEvent.update({
        where: { id: ev.id },
        data: {
          syncStatus: "synced",
          syncedAt: new Date(),
          responseJson: (result.data ?? {}) as unknown as Prisma.InputJsonValue,
        },
      });
      synced++;
    } else {
      const attempts = ev.attempts + 1;
      const backoffMs = Math.min(15_000 * 2 ** attempts, 3_600_000); // cap 1h
      await prisma.aiosonOutboundEvent.update({
        where: { id: ev.id },
        data: {
          syncStatus: "failed",
          attempts,
          lastError: result.error,
          nextAttemptAt: new Date(Date.now() + backoffMs),
        },
      });
      failed++;
    }
  }

  return { processed, synced, failed };
}
