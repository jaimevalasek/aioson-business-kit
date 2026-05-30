---
project: "aioson-business-kit"
updated: "2026-05-29"
gate_design: approved
gate_plan: approved
---

# Project Spec

## Stack
- Backend: Node.js / Next.js (API routes)
- Frontend: React (Next.js) + Tailwind CSS
- Database: MariaDB/MySQL (Prisma ORM)
- Auth: Painel do dev (sessão / API key local) — a definir em @architect
- UI/UX: Tailwind CSS
- Pagamentos: Stripe (conta do próprio dev)
- Integração: Aioson API SDK → `aioson.com`

## Current state
Pipeline AIOSON completo (discovery→architecture→ui-spec→plano→orquestração). **Fase 1 / Lane 0
(Foundation) em andamento.** Slices 1.1 e 1.2 concluídos e verificados (`npm run build` limpo):
- 1.1: scaffold Next.js 15.5.18 (App Router, TS strict) + React 19 + Tailwind v3 + next/font.
- 1.2: design system copiado p/ `app/styles/aioson-ds/`, importado em `globals.css` (preflight do Tailwind
  desligado — skill é dono do base); App Shell (Topbar + Sidebar), Dashboard placeholder (5 stat cards),
  login stub. Rotas `/`(→/dashboard), `/dashboard`, `/login`.
- 1.3: `prisma/schema.prisma` (8 entidades) — `validate` ✓; Prisma Client **v6.19.3** (≥6.17, DR-01);
  `lib/db.ts` singleton; `docker-compose.yml` (MySQL 8.4) + `scripts/gen-secrets.mjs` + `.env`/`.env.example`.
- 1.4: env.ts (zod), crypto AES-256-GCM, **auth single-operator** (argon2id + iron-session + rate-limit +
  middleware default-deny + guarda no layout), login real, `aioson-client` assinado (HMAC + SSRF guard),
  `stripe/client`, `settings` (DB>env, cifrado), página de Settings + "Testar conexão" (`/api/aioson/test-connection`).
  `npm run build` ✓ (7 rotas + middleware, types/lint limpos).

**Foundation (Lane 0) completa em build/typecheck.** Único passo pendente: **`prisma migrate`** (bloqueado —
Docker Desktop não está rodando). Destravar: iniciar Docker → `docker compose up -d --wait` →
`npx prisma migrate dev --name init`. Depois disso, runtime das telas que tocam o banco (settings, futuras lanes).
Senha do operador em dev: **admin** (.env, gitignored).

**Lane A (Catálogo & Venda) completa** — build ✓; produtos runtime-verificado (migrate + `scripts/seed.mjs` → produto "App Demo"):
- A.1 CRUD produtos (`/products`, `/products/new`, `/products/[id]`) + repo + actions (zod) + money helper (centavos).
- A.2 página pública `/apps/[slug]` (marketing-layout: hero bespoke + `ao-plan-card` + terminal + FAQ).
- A.3 checkout `/api/checkout` + `stripe/checkout.ts` (payment/subscription); CTA na página pública.
- A.4 `/sync` (apps do aioson.com, read-through §17, empty/CTA sem conexão) + prefill `app_id` no form.
Runtime de checkout/sync depende de STRIPE_SECRET_KEY / §17 (degrada com erro amigável). 11 rotas + middleware.
**Lane B (Pipeline de pagamento) completa** — build ✓; outbox runtime-verificado (`scripts/smoke-outbox.mjs`):
- Webhook `/api/stripe/webhook`: raw body → verifica assinatura → **transação única** (webhook_events UNIQUE +
  mutação + enfileira outbox); duplicado (P2002) = no-op idempotente; erro real = 500 (Stripe reenvia).
- Handlers dos 6 eventos (discovery §9): checkout.session.completed, invoice.paid/payment_failed,
  customer.subscription.deleted, charge.refunded → order/subscription/license + eventos outbound.
- `license-service.applyAiosonResponse` (license.created → preenche key/id, ativa).
- `outbox-processor` (retry/backoff exp, cap 1h) + `/api/jobs/process-outbox` (trigger HTTP) +
  `lib/scheduler.ts` (setInterval, zero-dep — em vez de node-cron) + `instrumentation.ts` (ENABLE_OUTBOX_CRON).
- Retry manual: `outbox-actions.retryOutboundEvent`.
Decisão [dev]: worker in-process via setInterval (zero-dep) em vez de node-cron — mesmo efeito, sem dependência.
**Lane Z (Painéis) completa** — build ✓ (usa Prisma já validado em runtime):
- Dashboard real (5 KPIs do banco: vendas do mês, assinaturas/licenças ativas, eventos com erro, comissão
  estimada 10%) + callout de licenças `pending` + eventos recentes.
- Clientes (com contagens), Assinaturas (status + próx. cobrança), Licenças (2 pills status+sync + re-sincronizar),
  Eventos de sync (tabs outbound/inbound via searchParams + retry manual).
- Mapa `status→ao-status` (`lib/labels`) aplicado em todas as telas.
**MVP COMPLETO — 6/6 lanes (0, A, B, Z, C, D).** 19 rotas + middleware, `npm run build` limpo.
- C: `/commissions` (read-through fatura atual + histórico + pagar, §17-gated, estados loading/erro/empty).
- D: README.md + docs/{INSTALL,STRIPE_SETUP,AIOSON_INTEGRATION,DEPLOY}.md.
Runtime ao vivo depende de: STRIPE_SECRET_KEY + webhook; §17 no aioson.com (apps/eventos/comissões).
Sem isso, loja+checkout+webhook funcionam e o outbox acumula `pending` (drena quando §17 existir).
Próximo no workflow: @qa / @tester (sem testes ainda — test_runner vazio).

## Features

### Done (MVP)
- Foundation: scaffold Next.js, design system, Prisma+MySQL, auth single-operator, crypto, env, clients
- Settings (AIOSON_API_*, chaves Stripe) cifradas + "Testar conexão"
- Sincronização de apps publicados (`/sync`, read-through)
- CRUD de produtos + página pública `/apps/{slug}`
- Checkout Stripe (compra única / mensal / anual)
- Webhook Stripe idempotente (transação única) + 6 handlers
- Outbox + sync de licenças (created/renewed/past_due/cancelled/refunded) + retry
- Painel de comissões (read-through 10% + pagar)
- Painéis: dashboard, clientes, assinaturas, licenças, eventos de sync
- Documentação open-source (README + docs/*)

### Planned (pós-MVP)
- Testes (@qa / @tester) — nenhum ainda (test_runner vazio)
- Command Dock completo do skill (substituir topbar placeholder)
- Stripe Connect (futuro), reembolso parcial refinado, branding avançado

## Open decisions
- Estratégia de auth do painel do dev (sessão local vs. API key vs. outro)
- Sistema visual / `design_skill` (pendente — confirmar em @ux-ui / @product; Tailwind já definido)
- Geração de license key: local no Business Kit vs. solicitada ao `aioson.com`
- Criptografia de settings sensíveis no banco

## Key decisions
- 2026-05-29 Banco MariaDB/MySQL (em vez do SQLite/PostgreSQL sugerido no plano) — decisão do dono do projeto, vale para dev e produção
- 2026-05-29 Classificação MEDIUM — 2 papéis (dev + cliente), Stripe + Aioson API, regras de licença/comissão complexas
- 2026-05-29 Modelo sem repasse financeiro pela Aioson — dev usa Stripe próprio; Aioson cobra comissão de 10%
- 2026-05-29 [dev] Next.js pinado em **15.5.18** (linha 15.x patchada) em vez de 16.x — resolve CVE-2025-66478 sem bump de major no meio do scaffold
- 2026-05-29 [dev] Scaffold **manual** (não `create-next-app`) — repo não-vazio (agents/, plans/, .aioson/) faria o create-next-app recusar
- 2026-05-29 [dev] Fontes via **next/font** com vars `--font-body`/`--font-mono` (nomes exatos do skill); tokens.css copiado NÃO redefine essas vars
- 2026-05-29 [dev] Tailwind v3 só para utilitários; cores/fontes referenciam CSS vars do aioson-design-system (sem paleta paralela)

## QA sign-off (@qa)
- Data: 2026-05-30 · Modo: project (MEDIUM) · Verdict: **PASS** (0 Critical, 0 High após correção).
- Baseline de testes: **Vitest** — 20 testes ✓ (money, statusPill, crypto AES-256-GCM roundtrip+tamper).
- Correção aplicada na revisão: reclaim de eventos outbox `sending` órfãos (reforça CA-S02).
- Residual (Medium/Low): listas admin sem paginação; sem testes de integração do webhook/outbox;
  invariante de licença (order XOR subscription) só em app; rate-limit de login em memória.
- Próximos: **@tester** (integração webhook/idempotência/outbox), **@pentester** (auth/money/crypto/SSRF).
- Modo direto sem CLI; ACs de fluxo ao vivo dependem de Stripe + §17 — não e2e-verificados.

## Pentester + remediação (@pentester → @dev)
- Review app_target estático: **7 findings (0C/0H/3M/3L/1I)** em `security-findings-project.json`.
- @dev tratou os 7 (status=`fixed`; @qa decide o residual):
  - SF-01 headers de segurança (`next.config.mjs`: CSP, X-Frame-Options DENY, nosniff, Referrer-Policy, HSTS em prod).
  - SF-02 sem senha default — `gen-secrets` gera senha aleatória (impressa 1×).
  - SF-03 **rate-limit durável** (DB-backed, model `LoginAttempt` + migration `login_attempts`).
  - SF-04 SSRF: exceção localhost só fora de produção. SF-05 regex em `aiosonAppId`.
  - SF-06 logging de eventos de auth. SF-07 log do webhook sem objeto cru.
- Testes: **39 passando** (23 unit + 16 integração DB real). rate-limit migrou p/ integração (durável).
- **@qa re-verificação (2026-05-30): PASS** — 7 fixes confirmados no código (grep) + 39 testes verdes + build limpo.
  `status=fixed` aceito; 0 Critical/High → Gate D sem bloqueadores.
- Risco residual aceito (Medium/Low, documentado): paginação das listas admin; invariante de licença
  (order XOR subscription) só em app; CSP usa `'unsafe-inline'` (estilos inline do React); browser-DAST
  (Playwright) e E2E Stripe→§17 não automatizados.

## Notes
- Dependência externa (plano §17): o MVP só fecha quando o `aioson.com` já tiver license
  server, API keys de dev, `POST /api/dev/events`, `GET /api/dev/apps` e commission invoices.
- Ordem recomendada no ecossistema: aioson-com → aioson-play → aioson (publish) → aioson-business-kit.
- Cliente final instala/usa os apps no `aioson-play` / `aioson-play-online`.
- Plano de referência completo: `plans/plano-implementacao-aioson-business-kit.md`.
