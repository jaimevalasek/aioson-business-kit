import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { checkRateLimit, resetRateLimit } from "@/lib/auth/rate-limit";

beforeEach(async () => {
  await prisma.loginAttempt.deleteMany();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe("checkRateLimit (DB-backed, durável — SF-project-03)", () => {
  it("permite até o limite e bloqueia o excedente", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await checkRateLimit("login:1.1.1.1", 5, 60_000)).allowed).toBe(true);
    }
    const blocked = await checkRateLimit("login:1.1.1.1", 5, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it("é durável: o estado persiste no DB (sobrevive a reinício)", async () => {
    for (let i = 0; i < 5; i++) await checkRateLimit("login:2.2.2.2", 5, 60_000);
    // nova chamada (outro processo) relê do banco e mantém o bloqueio
    expect((await checkRateLimit("login:2.2.2.2", 5, 60_000)).allowed).toBe(false);
    const row = await prisma.loginAttempt.findUniqueOrThrow({ where: { identifier: "login:2.2.2.2" } });
    expect(row.count).toBeGreaterThanOrEqual(5);
  });

  it("resetRateLimit libera (login bem-sucedido)", async () => {
    for (let i = 0; i < 5; i++) await checkRateLimit("login:3.3.3.3", 5, 60_000);
    await resetRateLimit("login:3.3.3.3");
    expect((await checkRateLimit("login:3.3.3.3", 5, 60_000)).allowed).toBe(true);
  });

  it("isola por identificador (IP)", async () => {
    for (let i = 0; i < 5; i++) await checkRateLimit("login:a", 5, 60_000);
    expect((await checkRateLimit("login:a", 5, 60_000)).allowed).toBe(false);
    expect((await checkRateLimit("login:b", 5, 60_000)).allowed).toBe(true);
  });

  it("reseta após a janela expirar", async () => {
    for (let i = 0; i < 5; i++) await checkRateLimit("login:w", 5, 60_000);
    expect((await checkRateLimit("login:w", 5, 60_000)).allowed).toBe(false);
    // determinístico: empurra windowStart para o passado (em vez de esperar real)
    await prisma.loginAttempt.update({
      where: { identifier: "login:w" },
      data: { windowStart: new Date(Date.now() - 120_000) },
    });
    expect((await checkRateLimit("login:w", 5, 60_000)).allowed).toBe(true);
  });
});
