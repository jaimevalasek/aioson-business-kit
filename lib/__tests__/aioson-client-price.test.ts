import { beforeEach, describe, expect, it, vi } from "vitest";

// app-licensing-revenue-share Fase 5 (BR-01): o checkout puxa o preço da fonte
// única (aioson.com). getStorePrice é a ponte; se a loja cair, devolve ok:false
// e o checkout cai pro preço local (não trava a venda).

vi.mock("@/lib/env", () => ({ env: { NODE_ENV: "test" } }));
vi.mock("@/lib/services/settings", () => ({
  getSetting: vi.fn(async (k: string) => (k === "AIOSON_API_URL" ? "https://aioson.com" : null)),
}));

import { getStorePrice } from "@/lib/services/aioson-client";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("getStorePrice", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("retorna o preço canônico da loja", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ ok: true, priceInCents: 2000, visibility: "PAID" })),
    );
    const res = await getStorePrice("my-app");
    expect(res).toEqual({
      ok: true,
      data: { priceInCents: 2000, visibility: "PAID", currency: "BRL" },
    });
  });

  it("ok:false quando a loja responde erro", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ ok: false, error: "not_found" }, 404)));
    const res = await getStorePrice("ghost");
    expect(res.ok).toBe(false);
  });

  it("ok:false em erro de rede (checkout cai pro preço local)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    const res = await getStorePrice("my-app");
    expect(res.ok).toBe(false);
  });
});
