---
generated: "2026-05-30"
agent: tester
strategy: "Test Pyramid bottom-up"
test_runner: vitest
---

# Test Plan — Aioson Business Kit

## Estratégia: Test Pyramid (bottom-up)
App implementado, cobertura quase zero nos caminhos críticos. Construir de baixo para cima:
**Unit → Integração → (E2E adiado)**. E2E real do fluxo Stripe→licença depende de Stripe + §17
(externos) — fica como smoke manual documentado, não automatizado nesta fase.

## Camada Unit (sem DB) — concluída/em andamento
- ✓ money, statusPill, crypto (baseline @qa)
- ✓ rate-limit (fake timers — sem Mystery Guest), password (argon2id roundtrip)

## Camada Integração (P0 — DB-bound) — ✅ **concluída (abordagem A — DB real)**
Os módulos de maior risco (handlers do webhook, idempotência, outbox) tocam o Prisma.
Duas abordagens possíveis:

| Abordagem | Fidelidade | Custo | Observação |
|---|---|---|---|
| **A. DB de teste real** (MySQL do Docker, schema `_test`) | Alta (Tier 4) | Docker obrigatório nos testes + migrate + truncate | Testa idempotência/handlers/outbox de verdade |
| **B. Prisma mockado** (tx fake) | Média | Rápido, sem Docker | Risco de Mock Overdose — testa chamadas, não comportamento |

**Recomendação: A** — os caminhos são money/licença/no-loss; vale a fidelidade real.

### Casos planejados (camada de integração)
- **Idempotência:** mesmo `event.id` processado 2× → 1 order/license; 2ª retorna duplicate (no-op).
- **checkout.session.completed (one_time):** cria customer+order(paid)+license(pending) + outbound `payment.paid`+`license.created`.
- **checkout (subscription):** cria subscription(active)+license(pending) + `subscription.created`+`license.created`.
- **invoice.payment_failed → past_due:** subscription+license `past_due` + `license.past_due`.
- **customer.subscription.deleted → cancelled** + `license.cancelled`.
- **charge.refunded (total):** order `refunded` + license `revoked` + `payment.refunded`; (parcial) → `partially_refunded`, licença mantém.
- **outbox:** evento que falha vira `failed` com `nextAttemptAt` futuro (backoff); reclaim de `sending` órfão (>5min) é re-selecionado; sucesso → `synced` + `applyAiosonResponse` ativa a licença.
- **checkout price integrity:** valor vem do produto (server-side), não do cliente.

## Camada Property-based (opt-in)
- `parseMoneyToCents`/`centsToInput` roundtrip — candidato a fast-check (invariante money). Adiado (já há casos representativos).

## Cobertura-alvo (MEDIUM)
- Linha ≥80% geral, ≥90% caminhos críticos; branch ≥80% nos críticos.
- Mutation (Stryker) nos módulos de money/licença — recomendado após a camada de integração.

## Resultados
- **38 testes passando** · `npm test` (27 unit) + `npm run test:int` (11 integração).
- Unit: money (11), statusPill (5), crypto (4), rate-limit (4), password (3).
- Integração (DB de teste `aioson_business_kit_test` via Docker): handlers (7) — one_time, subscription,
  **idempotência (event.id 2× → 1 registro)**, past_due, cancel, refund total/parcial; outbox (4) —
  backoff, **reclaim de `sending` órfão**, sending recente intocado, `attempts ≥ max` ignorado.
- Infra: `vitest.integration.config.ts` + `vitest.integration.setup.ts` (globalSetup `prisma db push`),
  `lib/__tests__/integration/_helpers.ts` (reset + factories + `ingest`). Scripts `test:int`/`test:all`.

## Bugs encontrados durante os testes
- Nenhum bug novo. A correção do `sending` órfão (feita pelo @qa) agora tem **teste de regressão**.

## Observação de testabilidade (não modifiquei produção)
- `app/api/stripe/webhook/route.ts` inlina a transação de ingestão, só testável via HTTP+assinatura.
  Sugestão p/ @dev: extrair `ingestStripeEvent(event)` para testar a rota direto. Nesta sessão a lógica
  foi exercitada via helper `ingest` (espelho fiel da transação) — cobre handlers + idempotência; a
  verificação da **assinatura** do webhook fica para @pentester/E2E com Stripe.

## Pendências (próximos tiers)
- Coverage instrumentado (`@vitest/coverage-v8`) + **mutation (Stryker)** nos módulos de money/licença.
- E2E real Stripe→licença (Stripe CLI + §17) — adiado (depende de serviços externos).
