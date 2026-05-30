import { prisma } from "@/lib/db";

// Rate limiter durável (DB-backed) para o login — SEC-SBD-08 / SF-project-03.
// Sobrevive a reinícios e é compartilhado entre instâncias (ao contrário do Map em memória).
export async function checkRateLimit(
  identifier: string,
  limit = 5,
  windowMs = 60_000,
): Promise<{ allowed: boolean; retryAfterMs: number }> {
  const now = new Date();
  const row = await prisma.loginAttempt.findUnique({ where: { identifier } });
  const windowExpired = row ? row.windowStart.getTime() + windowMs <= now.getTime() : true;

  if (!row || windowExpired) {
    await prisma.loginAttempt.upsert({
      where: { identifier },
      create: { identifier, count: 1, windowStart: now },
      update: { count: 1, windowStart: now },
    });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (row.count >= limit) {
    return { allowed: false, retryAfterMs: row.windowStart.getTime() + windowMs - now.getTime() };
  }

  await prisma.loginAttempt.update({
    where: { identifier },
    data: { count: { increment: 1 } },
  });
  return { allowed: true, retryAfterMs: 0 };
}

export async function resetRateLimit(identifier: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { identifier } });
}
