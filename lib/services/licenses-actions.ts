"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

// Re-sincroniza uma licença: re-enfileira o último evento outbound dela.
export async function resyncLicense(licenseId: number): Promise<void> {
  const session = await getSession();
  if (!session.operator) return;
  const latest = await prisma.aiosonOutboundEvent.findFirst({
    where: { licenseId },
    orderBy: { createdAt: "desc" },
  });
  if (latest) {
    await prisma.aiosonOutboundEvent.update({
      where: { id: latest.id },
      data: { syncStatus: "pending", nextAttemptAt: new Date(), attempts: 0, lastError: null },
    });
  }
  revalidatePath("/licenses");
}
