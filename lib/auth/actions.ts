"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { env } from "@/lib/env";
import { getSession } from "./session";
import { verifyPassword } from "./password";
import { checkRateLimit, resetRateLimit } from "./rate-limit";

// Login single-operator. Rate-limit por IP (SEC-SBD-08), verificação argon2id.
export async function loginAction(
  _prev: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  const password = String(formData.get("password") ?? "");
  const fwd = (await headers()).get("x-forwarded-for");
  const ip = fwd?.split(",")[0]?.trim() || "local";

  const rl = await checkRateLimit(`login:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    console.warn(`[auth] login bloqueado (rate-limit) ip=${ip}`);
    return `Muitas tentativas. Tente novamente em ${Math.ceil(rl.retryAfterMs / 1000)}s.`;
  }
  if (!env.OPERATOR_PASSWORD_HASH) {
    return "Operador não configurado (OPERATOR_PASSWORD_HASH ausente).";
  }
  const ok = await verifyPassword(env.OPERATOR_PASSWORD_HASH, password);
  if (!ok) {
    console.warn(`[auth] login falhou ip=${ip}`);
    return "Senha incorreta.";
  }

  await resetRateLimit(`login:${ip}`);
  console.info(`[auth] login ok ip=${ip}`);
  const session = await getSession();
  session.operator = true;
  await session.save();
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}
