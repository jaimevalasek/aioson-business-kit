import { describe, it, expect } from "vitest";
import { statusPill } from "@/lib/labels";

describe("statusPill — mapa de status → variante de pill (ui-spec §3)", () => {
  it("estados ativos → ok", () => {
    for (const s of ["active", "synced", "paid", "processed", "published"]) {
      expect(statusPill(s)).toBe("ok");
    }
  });
  it("em andamento → info", () => {
    for (const s of ["pending", "sending", "received"]) {
      expect(statusPill(s)).toBe("info");
    }
  });
  it("avisos → warn", () => {
    for (const s of ["past_due", "partially_refunded", "open"]) {
      expect(statusPill(s)).toBe("warn");
    }
  });
  it("erros → err", () => {
    for (const s of ["revoked", "failed", "overdue"]) {
      expect(statusPill(s)).toBe("err");
    }
  });
  it("terminais/neutros → off", () => {
    for (const s of ["draft", "archived", "cancelled", "canceled", "refunded", "ignored", "qualquer"]) {
      expect(statusPill(s)).toBe("off");
    }
  });
});
