---
generated: "2026-05-30"
framework: "Next.js"
test_runner: "vitest"
classification: "MEDIUM"
---

# Test Inventory — Aioson Business Kit

## Summary
- Módulos-fonte relevantes (lib + rotas API): ~30
- Com cobertura: 3 (money, labels, crypto — baseline @qa)
- Em andamento (esta sessão): rate-limit, password
- Sem cobertura (crítico): handlers do webhook, outbox-processor, idempotência da rota, license-service

## Coverage map

| Módulo | Teste | Status | Risco |
|---|---|---|---|
| `lib/money.ts` | `__tests__/money.test.ts` | ✓ covered | money |
| `lib/labels.ts` | `__tests__/labels.test.ts` | ✓ covered | ui |
| `lib/services/crypto.ts` | `__tests__/crypto.test.ts` | ✓ covered | security |
| `lib/auth/rate-limit.ts` | `__tests__/rate-limit.test.ts` | ✓ (esta sessão) | **auth** |
| `lib/auth/password.ts` | `__tests__/password.test.ts` | ✓ (esta sessão) | **auth** |
| `lib/services/webhook/handlers.ts` | — | ✗ **missing** | **CRÍTICO — money/licença** |
| `app/api/stripe/webhook/route.ts` | — | ✗ **missing** | **CRÍTICO — idempotência** |
| `lib/services/outbox-processor.ts` | — | ✗ **missing** | **CRÍTICO — no-loss/retry** |
| `lib/services/license-service.ts` | — | ✗ missing | alto |
| `lib/services/stripe/checkout.ts` | — | ✗ missing | alto — integridade de preço |
| `lib/services/products-actions.ts` | — | ✗ missing | médio — validação zod |
| `lib/services/settings.ts` | — | ✗ missing | médio — fallback/cripto |
| `lib/repositories/products.ts` | — | ✗ missing | baixo (thin) |
| `lib/services/aioson-client.ts` | — | ◑ parcial | alto — assinatura/SSRF (→ @pentester) |
| `lib/auth/session.ts`, `actions.ts` | — | ✗ missing | integração |
| `lib/dates.ts`, `scheduler.ts`, `db.ts`, `env.ts` | — | ✗ (baixa prioridade) | baixo |

## Risk priorities
- **P0 (crítico, zero cobertura):** handlers do webhook (máquina de estados + money), idempotência da rota (`UNIQUE` + transação → duplicado no-op), outbox-processor (no-loss, retry/backoff, reclaim de `sending` órfão).
- **P1 (alto):** rate-limit ✓, password ✓, checkout (preço server-side).
- **P2 (médio):** products-actions (zod/slug), settings (cripto + fallback env).
- **P3 (baixo):** dates, scheduler, repositories.

> P0 é DB-bound (Prisma) — exige decisão de estratégia de integração (ver test-plan.md).
