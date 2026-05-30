# lane-B-payment-pipeline.status.md
Lane: B — Pipeline de pagamento
Status: not_started
Owner: @dev
Depends on: Lane 0 (schema + aioson-client + stripe/client)
Blocks: Lane Z (licenças/eventos)
§17-gated: core independente; tail (drain de licença) espera §17 — código + testes com mock podem ser escritos já

## Scope (Fases 5–6)
- Webhook Stripe `api/stripe/webhook` + `lib/services/stripe/webhook.ts`: raw body → verify → **transação única** (webhook_events UNIQUE + mutação + enfileira outbox) → 200
- Handlers por evento (`lib/services/webhook/*`) — mapa inbound→outbound de discovery §9
- `license-service.ts`: transições (pending→active via resposta; past_due; cancelled; revoked)
- Outbox: `outbox-processor.ts` + `lib/scheduler.ts` (node-cron) + `api/jobs/process-outbox`; aioson-client `POST /events` assinado; retry/backoff + retry manual

## May write
api/stripe/webhook, lib/services/stripe/webhook.ts, lib/services/webhook/*, lib/services/outbox-processor.ts, lib/scheduler.ts, api/jobs/process-outbox, lib/services/license-service.ts

## Out of scope
schema (Lane 0) · checkout/produtos (Lane A) · comissões (C) · painéis (Z).

## Must respect
shared-decisions.md (contrato webhook→outbox; só `webhook.ts` no split Stripe) · architecture.md §6.1 (idempotência/atomicidade) + §5.3 (worker) · discovery BR-01..10, CA-S01/02/04/05 · SEC-SBD-04 (audit-blocking)

## Done criteria
Pagamento cria order/subscription/license(pending) idempotente; duplicado é no-op; outbox enfileira; processor drena (mock até §17), falha vira `failed` c/ retry; 0 evento perdido.
Completion signal: DONE | DONE_WITH_CONCERNS | BLOCKED
