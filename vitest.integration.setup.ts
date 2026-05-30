import { execSync } from "node:child_process";

// Sincroniza o schema no banco de teste antes da suíte (cria o DB + tabelas).
export default function setup() {
  const DATABASE_URL =
    "mysql://root:rootpass@localhost:3306/aioson_business_kit_test";
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL },
    stdio: "inherit",
  });
}
