"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { setSetting } from "@/lib/services/settings";

const ALLOWED_KEYS = new Set([
  "AIOSON_API_URL",
  "AIOSON_API_KEY",
  "AIOSON_WEBHOOK_SECRET",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "APP_URL",
]);

export async function saveSettingsAction(
  _prev: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  const session = await getSession();
  if (!session.operator) return "Não autorizado.";

  let saved = 0;
  for (const [key, value] of formData.entries()) {
    if (!ALLOWED_KEYS.has(key)) continue;
    const v = String(value).trim();
    if (v === "") continue; // não sobrescreve com vazio (preserva segredo já configurado)
    await setSetting(key, v);
    saved += 1;
  }

  revalidatePath("/settings");
  return saved > 0 ? `${saved} configuração(ões) salva(s).` : "Nada para salvar.";
}
