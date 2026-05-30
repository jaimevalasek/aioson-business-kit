// Gera segredos locais e os anexa ao .env (idempotente — não sobrescreve existentes).
//   node scripts/gen-secrets.mjs
// Senha do operador customizável: OPERATOR_PASSWORD=minhasenha node scripts/gen-secrets.mjs
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { hash } from "@node-rs/argon2";

const envPath = ".env";
const existing = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
const has = (key) => new RegExp(`^${key}=`, "m").test(existing);

const lines = [];
if (!has("APP_ENCRYPTION_KEY"))
  lines.push(`APP_ENCRYPTION_KEY="${randomBytes(32).toString("base64")}"`);
if (!has("SESSION_SECRET"))
  lines.push(`SESSION_SECRET="${randomBytes(32).toString("base64")}"`);
if (!has("JOBS_TRIGGER_SECRET"))
  lines.push(`JOBS_TRIGGER_SECRET="${randomBytes(24).toString("hex")}"`);

// SF-project-02: sem default fraco — gera senha aleatória (impressa uma vez) se não informada.
const devPassword = process.env.OPERATOR_PASSWORD || randomBytes(9).toString("base64url");
if (!has("OPERATOR_PASSWORD_HASH")) {
  const h = await hash(devPassword);
  lines.push(`OPERATOR_PASSWORD_HASH="${h}"`);
}

if (lines.length) {
  appendFileSync(envPath, "\n" + lines.join("\n") + "\n");
  console.log(
    `Anexados ${lines.length} segredo(s) ao .env (senha do operador: "${devPassword}").`,
  );
} else {
  console.log("Segredos já presentes no .env — nada a fazer.");
}
