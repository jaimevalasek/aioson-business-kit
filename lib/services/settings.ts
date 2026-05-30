import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { decryptSecret, encryptSecret } from "./crypto";

// Settings: DB (override editável em runtime) tem precedência; env é fallback de bootstrap.
const ENV_FALLBACK: Record<string, string | undefined> = {
  APP_URL: env.APP_URL,
  AIOSON_API_URL: env.AIOSON_API_URL,
  AIOSON_API_KEY: env.AIOSON_API_KEY,
  AIOSON_WEBHOOK_SECRET: env.AIOSON_WEBHOOK_SECRET,
  STRIPE_SECRET_KEY: env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: env.STRIPE_WEBHOOK_SECRET,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
};

// Chaves cifradas em repouso (BR-07).
const SECRET_KEYS = new Set([
  "AIOSON_API_KEY",
  "AIOSON_WEBHOOK_SECRET",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
]);

export async function getSetting(key: string): Promise<string | undefined> {
  const row = await prisma.settings.findUnique({ where: { key } });
  if (row?.value != null && row.value !== "") {
    return row.encrypted ? decryptSecret(row.value) : row.value;
  }
  return ENV_FALLBACK[key];
}

export async function setSetting(key: string, value: string): Promise<void> {
  const encrypted = SECRET_KEYS.has(key);
  const stored = encrypted ? encryptSecret(value) : value;
  await prisma.settings.upsert({
    where: { key },
    create: { key, value: stored, encrypted },
    update: { value: stored, encrypted },
  });
}

// Para a UI: nunca retorna o valor de um segredo, só se está configurado.
export async function getSettingStatus(
  key: string,
): Promise<{ configured: boolean; masked: string }> {
  const v = await getSetting(key);
  if (!v) return { configured: false, masked: "" };
  if (SECRET_KEYS.has(key)) return { configured: true, masked: "••••••••" };
  return { configured: true, masked: v };
}
