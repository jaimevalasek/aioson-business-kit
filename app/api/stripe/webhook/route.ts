import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { constructStripeEvent } from "@/lib/services/stripe/webhook";
import { handleStripeEvent } from "@/lib/services/webhook/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("stripe-signature");

  let event;
  try {
    event = await constructStripeEvent(rawBody, signature);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Assinatura inválida" },
      { status: 400 },
    );
  }

  try {
    // Idempotência + mutação de negócio + enfileiramento outbox na MESMA transação.
    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          provider: "stripe",
          eventId: event.id,
          eventType: event.type,
          payloadJson: event as unknown as Prisma.InputJsonValue,
          status: "processed",
          processedAt: new Date(),
        },
      });
      await handleStripeEvent(tx, event);
    });
  } catch (e) {
    // Violação de UNIQUE(provider, event_id) = evento duplicado → no-op idempotente.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ received: true, duplicate: true });
    }
    // Erro real → 500 para o Stripe reenviar (nenhum evento perdido — CA-S02).
    // SF-project-07: loga id/type + mensagem, não o objeto cru do evento.
    console.error(
      `[stripe webhook] erro ao processar ${event.id} (${event.type}):`,
      e instanceof Error ? e.message : e,
    );
    return NextResponse.json({ error: "Erro ao processar" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
