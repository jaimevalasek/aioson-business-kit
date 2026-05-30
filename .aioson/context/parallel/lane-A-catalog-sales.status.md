# lane-A-catalog-sales.status.md
Lane: A — Catálogo & Venda
Status: not_started
Owner: @dev
Depends on: Lane 0 (schema + aioson-client + stripe/client)
Blocks: Lane Z (painéis usam produtos/orders)
§17-gated: parcial (lista de apps via GET /api/dev/apps espera §17; resto é independente)

## Scope (Fases 3–4)
- Sync de apps: `GET /api/dev/apps` no aioson-client + tela de vínculo `aioson_app_id` → produto (empty/CTA até §17)
- CRUD produtos (`app/(admin)/products`) — 1 produto = 1 pricing_model + 1 preço
- Página pública `/apps/[slug]` (marketing-layout: hero + pricing + FAQ + CTA)
- Checkout: `api/checkout` + `lib/services/stripe/checkout.ts` (one_time/monthly/yearly)

## May write
app/(admin)/products/*, app/(public)/apps/[slug]/*, api/checkout, lib/services/stripe/checkout.ts

## Out of scope
schema (Lane 0) · webhook/outbox (Lane B) · comissões (C) · painéis (Z). Nunca escrever no outbox.

## Must respect
shared-decisions.md (split Stripe: só `checkout.ts`) · ui-spec.md §5 (#3,#4,#5,#12) + §10 (página pública: strips self-contained) · discovery (products/customers/orders/subscriptions)

## Done criteria
Dev cria produto e publica página (CA-02/03 build) · cliente paga em modo teste · checkout registra order/subscription.
Completion signal: DONE | DONE_WITH_CONCERNS | BLOCKED
