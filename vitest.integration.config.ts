import { defineConfig } from "vitest/config";
import path from "node:path";

// Testes de integração contra um MySQL de teste real (Docker). Requer o container up.
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(process.cwd()) },
  },
  test: {
    environment: "node",
    include: ["lib/__tests__/integration/**/*.test.ts"],
    globalSetup: ["./vitest.integration.setup.ts"],
    fileParallelism: false, // serial — evita corrida no truncate entre arquivos
    hookTimeout: 60_000,
    testTimeout: 30_000,
    env: {
      DATABASE_URL: "mysql://root:rootpass@localhost:3306/aioson_business_kit_test",
      APP_ENCRYPTION_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    },
  },
});
