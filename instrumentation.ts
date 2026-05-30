// Hook de inicialização do servidor Next (roda uma vez no boot).
// Inicia o worker de outbox in-process apenas quando explicitamente habilitado
// e em runtime Node (nunca em edge/build). Default: desligado (use o trigger HTTP).
export async function register(): Promise<void> {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.ENABLE_OUTBOX_CRON === "true"
  ) {
    const { startOutboxScheduler } = await import("@/lib/scheduler");
    startOutboxScheduler();
  }
}
