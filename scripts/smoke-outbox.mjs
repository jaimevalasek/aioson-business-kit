// Smoke test do outbox — confirma escrita/leitura da tabela aioson_outbound_events.
//   node scripts/smoke-outbox.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ev = await prisma.aiosonOutboundEvent.create({
  data: {
    eventUid: "smoke-" + Math.floor(Math.random() * 1e9),
    eventType: "license.created",
    aiosonAppId: "app_demo",
    payloadJson: { event: "license.created", app_id: "app_demo", amount: 4990, currency: "BRL" },
    occurredAt: new Date(),
    nextAttemptAt: new Date(),
    syncStatus: "pending",
  },
});

const pending = await prisma.aiosonOutboundEvent.count({ where: { syncStatus: "pending" } });
console.log(`OK — outbound event id ${ev.id} (${ev.syncStatus}). Pendentes: ${pending}.`);

await prisma.$disconnect();
