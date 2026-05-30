"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

// Retry manual de um evento outbound em `failed` (Eventos de sync → Lane Z).
export async function retryOutboundEvent(id: number): Promise<void> {
  const session = await getSession();
  if (!session.operator) return;
  await prisma.aiosonOutboundEvent.update({
    where: { id },
    data: { syncStatus: "pending", nextAttemptAt: new Date(), lastError: null, attempts: 0 },
  });
  revalidatePath("/events");
}
