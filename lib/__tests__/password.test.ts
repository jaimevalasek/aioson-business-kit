import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password (argon2id)", () => {
  it("verifica a senha correta", async () => {
    const hash = await hashPassword("s3nha-correta");
    expect(await verifyPassword(hash, "s3nha-correta")).toBe(true);
  });

  it("rejeita a senha incorreta", async () => {
    const hash = await hashPassword("s3nha-correta");
    expect(await verifyPassword(hash, "errada")).toBe(false);
  });

  it("usa salt — mesma senha gera hashes diferentes", async () => {
    const a = await hashPassword("mesma");
    const b = await hashPassword("mesma");
    expect(a).not.toBe(b);
    expect(await verifyPassword(a, "mesma")).toBe(true);
    expect(await verifyPassword(b, "mesma")).toBe(true);
  });
});
