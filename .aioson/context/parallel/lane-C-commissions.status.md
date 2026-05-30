# lane-C-commissions.status.md
Lane: C — Comissões
Status: not_started
Owner: @dev
Depends on: Lane 0 (aioson-client)
Blocks: nothing
§17-gated: sim (commission-invoices) — UI com mock pode ser construída; dados ao vivo esperam §17

## Scope (Fase 7)
- Read-through `GET /api/dev/commission-invoices[/current]` no aioson-client
- `app/(admin)/commissions`: fatura atual (10% em mono grande) + histórico + "Pagar comissão" (abre checkout Aioson)
- Sem persistência local de comissão (decisão: read-through)

## May write
app/(admin)/commissions/*, extensão read-through em lib/services/aioson-client.ts (somente métodos GET de comissão — coordenar via shared-decisions se tocar o core do client)

## Out of scope
schema (Lane 0) · produtos/checkout (A) · webhook/outbox (B) · demais painéis (Z).

## Must respect
shared-decisions.md · ui-spec.md §5 (#9): loading skeleton + erro (aioson.com indisponível) + empty · architecture §5.2 (read-through)

## Done criteria
Dev vê comissão de 10% e inicia pagamento (CA-07 build); estados loading/erro/empty cobertos.
Completion signal: DONE | DONE_WITH_CONCERNS | BLOCKED
