import { describe, it, expect } from "vitest";
import { encryptSecret, decryptSecret } from "@/lib/services/crypto";

describe("crypto AES-256-GCM (segredos em repouso)", () => {
  it("faz roundtrip de um segredo", () => {
    const plain = "sk_test_super_secret_value";
    const enc = encryptSecret(plain);
    expect(enc).not.toContain(plain);
    expect(decryptSecret(enc)).toBe(plain);
  });

  it("gera ciphertext diferente a cada vez (IV aleatório)", () => {
    expect(encryptSecret("x")).not.toBe(encryptSecret("x"));
  });

  it("detecta adulteração (auth tag do GCM)", () => {
    const enc = encryptSecret("hello world");
    const parts = enc.split(".");
    const ctBuf = Buffer.from(parts[2], "base64");
    ctBuf[0] = ctBuf[0] ^ 0xff; // corrompe um byte do ciphertext
    const tampered = [parts[0], parts[1], ctBuf.toString("base64")].join(".");
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("rejeita payload malformado", () => {
    expect(() => decryptSecret("nao-valido")).toThrow();
  });
});
