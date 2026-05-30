import { describe, it, expect } from "vitest";
import { parseMoneyToCents, formatMoney, centsToInput } from "@/lib/money";

describe("parseMoneyToCents", () => {
  it("interpreta vírgula decimal (pt-BR)", () => {
    expect(parseMoneyToCents("49,90")).toBe(4990);
  });
  it("interpreta ponto decimal", () => {
    expect(parseMoneyToCents("49.90")).toBe(4990);
  });
  it("interpreta milhar pt-BR", () => {
    expect(parseMoneyToCents("1.299,90")).toBe(129990);
  });
  it("interpreta milhar en", () => {
    expect(parseMoneyToCents("1,299.90")).toBe(129990);
  });
  it("interpreta inteiro", () => {
    expect(parseMoneyToCents("49")).toBe(4900);
  });
  it("arredonda com segurança de float", () => {
    expect(parseMoneyToCents("19,99")).toBe(1999);
  });
  it("remove símbolo de moeda", () => {
    expect(parseMoneyToCents("R$ 49,90")).toBe(4990);
  });
  it("retorna null para entrada inválida", () => {
    expect(parseMoneyToCents("abc")).toBeNull();
    expect(parseMoneyToCents("")).toBeNull();
  });
});

describe("formatMoney", () => {
  it("formata centavos como BRL", () => {
    expect(formatMoney(4990)).toMatch(/R\$\s?49,90/);
  });
  it("formata zero", () => {
    expect(formatMoney(0)).toMatch(/R\$\s?0,00/);
  });
});

describe("centsToInput ↔ parseMoneyToCents", () => {
  it("faz roundtrip sem perda", () => {
    for (const cents of [0, 4990, 129990, 1, 99]) {
      expect(parseMoneyToCents(centsToInput(cents))).toBe(cents);
    }
  });
});
