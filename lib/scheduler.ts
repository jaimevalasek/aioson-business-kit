import { processOutbox } from "@/lib/services/outbox-processor";

// Wiring in-process do worker de outbox (processo Node de longa duração).
// Realizado com setInterval (zero-dep) — mesmo efeito do cron periódico da arquitetura.
// Ativado por ENABLE_OUTBOX_CRON=true via instrumentation.ts.
let started = false;

export function startOutboxScheduler(): void {
  if (started) return;
  started = true;
  const intervalMs = Number(process.env.OUTBOX_INTERVAL_MS ?? 15000);
  setInterval(() => {
    processOutbox().catch((e) => console.error("[outbox] erro no ciclo:", e));
  }, intervalMs);
  console.log(`[outbox] scheduler in-process ativo (cada ${intervalMs}ms)`);
}
