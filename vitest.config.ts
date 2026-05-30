import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(process.cwd()) },
  },
  test: {
    environment: "node",
    include: ["lib/__tests__/*.test.ts"],
    // Env mínimo para os módulos que validam process.env na importação (lib/env.ts).
    env: {
      DATABASE_URL: "mysql://test:test@localhost:3306/test",
      APP_ENCRYPTION_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    },
  },
});
