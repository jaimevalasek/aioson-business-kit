import { z } from "zod";

// Validação fail-fast das variáveis de ambiente (architecture §6.3).
// Segredos de integração (Aioson/Stripe) são opcionais no env porque podem ser
// configurados pela UI de Settings (cifrados no banco). Só infra essencial é obrigatória.
const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL é obrigatória"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  AIOSON_API_URL: z.string().url().default("https://aioson.com"),
  AIOSON_API_KEY: z.string().optional(),
  AIOSON_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  APP_ENCRYPTION_KEY: z.string().optional(),
  OPERATOR_PASSWORD_HASH: z.string().optional(),
  SESSION_SECRET: z.string().optional(),
  JOBS_TRIGGER_SECRET: z.string().optional(),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error(
    "❌ Variáveis de ambiente inválidas:",
    parsed.error.flatten().fieldErrors,
  );
  throw new Error("Configuração de ambiente inválida — verifique o .env");
}

export const env = parsed.data;
