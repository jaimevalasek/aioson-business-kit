---
feature: project
status: approved
created_by: pm
created_at: "2026-05-29"
classification: MEDIUM
gate: C
gate_status: approved
---

# Implementation Plan — Aioson Business Kit (MVP)

## Gate C Summary
Gate A (discovery) e Gate B (architecture) aprovados; `ui-spec.md` com design skill confirmado.
Entidades, regras, system design e telas estão fechados. **Gate C aprovado** — @dev pode executar.
Único gate aberto é **externo**: §17 (contrato com o `aioson.com`) — ver Sequenciamento.

## Required Context Package (ordem de leitura para @dev)
1. `project.context.md` — stack, convenções, `design_skill`
2. `discovery.md` — entidades, BRs, mapa de eventos (§9)
3. `architecture.md` — estrutura, services, cross-cutting, sequência (§7)
4. `ui-spec.md` — telas, mapa `status → ao-status`, integração do skill (§10)
5. este plano
> Skill visual on-demand: `.aioson/installed-skills/aioson-design-system/` (tokens.md, app-shell, data-components, marketing-components, page-layout, motion).

## Pre-Taken Decisions (@dev NÃO re-discute)
- **DB:** MariaDB/MySQL via Prisma **≥6.17**; `payload_json`/`response_json` = tipo `Json` (DR-01/R-03).
- **Pagamento:** Stripe próprio + comissão 10% auto-reportada; **sem Stripe Connect** (DR-02).
- **Idempotência:** `UNIQUE(provider,event_id)` + mutação na **mesma transação**; timestamp ≤ 5 min (DR-03).
- **Sync:** outbox em DB + worker **deployment-agnostic** (node-cron in-process **ou** `POST /api/jobs/process-outbox`); **sem fila externa** (DR-04).
- **Auth:** sessão single-operator, **sem tabela `users`**; rate-limit no login (DR-05).
- **Licença:** `aioson.com` é a **autoridade** — `license_key`/`aioson_license_id` vêm da resposta; licença nasce `pending`.
- **Cripto:** AES-256-GCM, `APP_ENCRYPTION_KEY` no env; env tem precedência sobre DB; segredo nunca vai ao frontend.
- **Reembolso:** total → licença `revoked`; parcial → mantém + `payment.refunded` pro-rata (R-06).
- **Dinheiro:** inteiro em centavos + `currency` ISO-4217 (BR-11).
- **Visual:** `aioson-design-system` — consumir CSS pronto (classes `.ao-*`/`.marketing-*`/`.cmd-*`), `color-mix()`, **sem hex novo**.
- **Produto:** 1 produto = 1 `pricing_model` + 1 preço (sem `product_prices` no MVP).

## Sequenciamento (prioridade)
**Front-load do que NÃO depende do `aioson.com`.** Fases 1–4 e parte da 5 avançam sem o gate §17.
As fases de **licença/comissão (6–7)** ficam **bloqueadas até §17 confirmado** (R-01). Isso mantém o time
produtivo enquanto a dependência externa não fecha — não há motivo para parar tudo esperando §17.

## Execution Sequence

| Fase | Escopo | Arquivos primários | Done criteria (CA da PRD) |
|---|---|---|---|
| **0** ⛔ | **Gate §17 (externo):** `aioson.com` com license server, API keys, `/api/dev/{events,apps,commission-invoices}` | — (dependência externa) | Autenticar + `license.created` fake processado pelo aioson.com |
| **1** | Scaffold + schema. `create-next-app` (TS/Tailwind), `env.ts`, `.env.example`, integrar CSS do skill, App Shell + login stub; Prisma schema (8 entidades, ordem de migração) + migrate | `app/`, `prisma/schema.prisma`, `lib/env.ts`, `app/globals.css` | App roda, dashboard vazio abre, `migrate` ok, tema dual funciona |
| **2** | Auth single-operator + Settings + crypto + Testar conexão | `lib/auth/*`, `middleware.ts`, `app/(admin)/settings`, `lib/services/crypto.ts`, `api/aioson/test-connection` | Login protege admin (default-deny); "Testar conexão" retorna workspace (CA-01); segredos mascarados (CA-S03) |
| **3** | Sync de apps + CRUD produtos + página pública `/apps/[slug]` | `lib/services/aioson-client.ts`, `app/(admin)/products`, `app/(public)/apps/[slug]` | Dev vê apps do aioson.com e vincula (CA-02); cliente abre página de venda (CA-03) |
| **4** | Checkout Stripe (one_time/monthly/yearly) | `api/checkout`, `lib/services/stripe.ts` | Cliente paga em modo teste; registra checkout (CA-03) |
| **5** | Webhook Stripe idempotente (transação única) + handlers | `api/stripe/webhook`, `lib/services/webhook/*` | Pagamento cria order/subscription/license(`pending`) idempotente; duplicado é no-op (CA-04, CA-S01) |
| **6** ⛔§17 | Outbox + sync de licença assíncrono (assinado, retry/backoff, retry manual) | `lib/services/outbox-processor.ts`, `lib/scheduler.ts`, `api/jobs/process-outbox`, `lib/services/license-service.ts` | Compra cria licença; renova/past_due/cancela; falha fica `failed` c/ retry; 0 evento perdido (CA-05, CA-06, CA-S02/04/05) |
| **7** ⛔§17 | Painel de comissões (read-through + pagar) | `app/(admin)/commissions`, `aioson-client` (commission-invoices) | Dev vê 10% e inicia pagamento (CA-07) |
| **8** | Painéis: dashboard, clientes, assinaturas, licenças, eventos de sync | `app/(admin)/{dashboard,customers,subscriptions,licenses,events}` | Telas do `ui-spec.md` com dados reais + empty/loading/error; eventos com erro e licenças `pending` visíveis |
| **9** | Documentação open-source | `docs/{README,INSTALL,DEPLOY,STRIPE_SETUP,AIOSON_INTEGRATION}.md`, `.env.example` | Instalação do zero reproduzível (setup < 30 min) |

> CA-08 (ativar no `aioson-play`) é validado de ponta a ponta após Fase 6, dependente do ecossistema.

## Checkpoints (após cada fase)
1. Rodar a verificação real da stack (`npx tsc --noEmit` / `npm test` / `prisma migrate`) antes de marcar a fase `done`.
2. Atualizar `spec.md` (decisões do projeto) e `skeleton-system.md` quando arquivos materiais mudarem.
3. Conferir o(s) CA(s) da fase contra a PRD.
4. Se a fase é ⛔§17 e o gate ainda não fechou: **parar e confirmar status do `aioson.com`** antes de iniciar.
5. Segurança (MEDIUM, audit-blocking): SEC-SBD-04/05/07 verificados nas fases 2, 5 e 6.
