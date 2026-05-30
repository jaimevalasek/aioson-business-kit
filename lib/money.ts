// Dinheiro: armazenado em centavos (Int). Exibido com Intl em pt-BR (discovery BR-11).

export function formatMoney(cents: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

// Aceita "49,90", "49.90", "1.299,90", "1,299.90" → centavos. Retorna null se inválido.
export function parseMoneyToCents(input: string): number | null {
  const s = input.trim().replace(/[^\d.,]/g, "");
  if (!s) return null;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");

  let normalized: string;
  if (lastComma > lastDot) {
    // vírgula é separador decimal (pt-BR): remove pontos de milhar, vírgula → ponto
    normalized = s.replace(/\./g, "").replace(",", ".");
  } else if (lastDot > lastComma) {
    // ponto é separador decimal: remove vírgulas de milhar
    normalized = s.replace(/,/g, "");
  } else {
    normalized = s;
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

// centavos → string editável "49,90" (para preencher inputs de edição)
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
