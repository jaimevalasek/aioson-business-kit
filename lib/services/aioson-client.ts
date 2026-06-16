import { createHmac, randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { getSetting } from "./settings";

// Cliente HTTP assinado para o aioson.com (architecture §5.2). aioson.com é a
// autoridade da licença. Consumido pelas Lanes A (apps), B (events), C (comissões).

function sign(secret: string, timestamp: string, body: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

function assertHttpsAllowed(url: URL): void {
  // SF-project-04: exceção localhost só fora de produção.
  const localAllowed =
    env.NODE_ENV !== "production" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  if (url.protocol !== "https:" && !localAllowed) {
    throw new Error(`AIOSON_API_URL deve usar https (SSRF/SEC-SBD-06). Recebido: ${url.protocol}`);
  }
}

async function resolveConfig() {
  const apiUrl = (await getSetting("AIOSON_API_URL")) ?? "https://aioson.com";
  const apiKey = await getSetting("AIOSON_API_KEY");
  const webhookSecret = await getSetting("AIOSON_WEBHOOK_SECRET");
  return { apiUrl, apiKey, webhookSecret };
}

export type AiosonResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

async function signedFetch<T>(
  path: string,
  init: { method: string; body?: unknown; eventId?: string },
): Promise<AiosonResult<T>> {
  const { apiUrl, apiKey, webhookSecret } = await resolveConfig();
  if (!apiKey || !webhookSecret) {
    return { ok: false, status: 0, error: "Aioson API não configurada (API key / webhook secret)." };
  }

  const base = new URL(apiUrl);
  assertHttpsAllowed(base);

  const body = init.body != null ? JSON.stringify(init.body) : "";
  const timestamp = String(Math.floor(Date.now() / 1000));
  // eventId estável (do outbox) garante idempotência no lado do aioson.com entre retries.
  const eventId = init.eventId ?? randomUUID();

  try {
    const res = await fetch(new URL(path, base), {
      method: init.method,
      headers: {
        "Content-Type": "application/json",
        "X-Aioson-Api-Key": apiKey,
        "X-Aioson-Signature": sign(webhookSecret, timestamp, body),
        "X-Aioson-Timestamp": timestamp,
        "X-Aioson-Event-Id": eventId,
      },
      body: body || undefined,
      cache: "no-store",
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      return { ok: false, status: res.status, error: json?.error ?? res.statusText };
    }
    return { ok: true, data: json as T };
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : "Erro de rede" };
  }
}

// ── Endpoints §17 (skeleton — implementação plena nas Lanes A/B/C) ──
export type DevApp = { id: string; name: string; status: string };

export function listApps(): Promise<AiosonResult<DevApp[]>> {
  return signedFetch<DevApp[]>("/api/dev/apps", { method: "GET" });
}

export function postEvent(
  payload: Record<string, unknown>,
  eventId?: string,
): Promise<AiosonResult<{ aioson_license_id?: string; license_key?: string }>> {
  return signedFetch("/api/dev/events", { method: "POST", body: payload, eventId });
}

export type CommissionInvoice = {
  id: string;
  period: string;
  sales_total: number; // centavos
  commission_amount: number; // centavos (10%)
  currency: string;
  status: string; // open | paid | overdue
  due_date: string | null;
  pay_url?: string | null;
};

export function getCurrentCommission(): Promise<AiosonResult<CommissionInvoice | null>> {
  return signedFetch("/api/dev/commission-invoices/current", { method: "GET" });
}

export function listCommissions(): Promise<AiosonResult<CommissionInvoice[]>> {
  return signedFetch("/api/dev/commission-invoices", { method: "GET" });
}

// Testar conexão — usa o endpoint de apps como ping autenticado.
export function testConnection(): Promise<AiosonResult<DevApp[]>> {
  return listApps();
}

// ── Preço da fonte única (app-licensing-revenue-share Fase 5, BR-01) ──
// O aioson.com é a fonte única do preço do app (loja). O checkout do kit puxa
// daqui em vez de confiar no preço local — assim loja e checkout não divergem.
// Endpoint público (GET /api/store/systems/{slug}); não precisa de assinatura.
export type StorePrice = {
  priceInCents: number | null;
  visibility: string; // FREE | PAID | PRIVATE
  currency: string;
};

export async function getStorePrice(slug: string): Promise<AiosonResult<StorePrice>> {
  const { apiUrl } = await resolveConfig();
  const base = new URL(apiUrl);
  assertHttpsAllowed(base);
  try {
    const res = await fetch(new URL(`/api/store/systems/${encodeURIComponent(slug)}`, base), {
      cache: "no-store",
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok || !json?.ok) {
      return { ok: false, status: res.status, error: json?.error ?? res.statusText };
    }
    return {
      ok: true,
      data: {
        priceInCents: typeof json.priceInCents === "number" ? json.priceInCents : null,
        visibility: typeof json.visibility === "string" ? json.visibility : "FREE",
        currency: "BRL",
      },
    };
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : "Erro de rede" };
  }
}
