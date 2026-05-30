// Mapa central de status → variante de pill do skill (ui-spec.md §3) + rótulos pt-BR.
export type PillTone = "ok" | "info" | "warn" | "err" | "off";

export function statusPill(status: string): PillTone {
  switch (status) {
    case "active":
    case "synced":
    case "paid":
    case "processed":
    case "published":
      return "ok";
    case "pending":
    case "sending":
    case "received":
      return "info";
    case "past_due":
    case "partially_refunded":
    case "open":
      return "warn";
    case "overdue":
    case "revoked":
    case "failed":
      return "err";
    default:
      // draft, archived, cancelled, canceled, refunded, ignored
      return "off";
  }
}

export const PRICING_LABEL: Record<string, string> = {
  one_time: "Compra única",
  monthly: "Mensal",
  yearly: "Anual",
};

export const PRODUCT_STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho",
  published: "Publicado",
  archived: "Arquivado",
};
