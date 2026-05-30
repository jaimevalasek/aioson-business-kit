---
project: "aioson-business-kit"
agent: architect
mode: project
classification: MEDIUM
stack: "Next.js (App Router) + TypeScript + Prisma + MariaDB/MySQL + Stripe + Tailwind"
gate: B
generated_at: "2026-05-29"
consumes:
  - discovery.md
  - prd.md
  - spec.md
---

# Architecture — Aioson Business Kit (Seller Kit)

## 1. Visão geral da arquitetura

App **Next.js (App Router, TypeScript)** auto-hospedado pelo dev, em **instância única single-operator**.
Camadas finas: **route handlers / server actions → services → repositories (Prisma) → MariaDB/MySQL**.
Dois pontos de integração externos: **Stripe** (checkout + webhooks do dev) e **`aioson.com`** (cliente HTTP
assinado). O coração é o **webhook Stripe idempotente em transação única** que grava o fato e **enfileira um
evento outbound** processado de forma assíncrona por um worker desacoplado. Consome o modelo de dados de
`discovery.md` **sem redesenhá-lo** (ver discovery.md §4–9).

`framework_installed=false` → a sequência inclui o scaffold inicial.

## 2. Estrutura de pastas (Next.js MEDIUM)

```
app/
├── (public)/
│   └── apps/[slug]/page.tsx        ← página pública de venda (conversão)
├── (admin)/                         ← grupo protegido por sessão single-operator
│   ├── layout.tsx                   ← guarda de auth + shell do painel
│   ├── dashboard/page.tsx
│   ├── products/(list|new|[id])
│   ├── customers/page.tsx
│   ├── subscriptions/page.tsx
│   ├── licenses/page.tsx
│   ├── commissions/page.tsx
│   └── settings/page.tsx
├── login/page.tsx                   ← login single-operator (fora do grupo admin)
└── api/
    ├── checkout/route.ts            ← cria Stripe Checkout Session
    ├── stripe/webhook/route.ts      ← raw body + verificação de assinatura (idempotente)
    ├── aioson/test-connection/route.ts
    └── jobs/process-outbox/route.ts ← trigger HTTP do worker (cron/serverless)
components/
├── ui/                              ← primitivas Tailwind
└── features/                        ← dashboard/, products/, licenses/, public-sale/
lib/
├── auth/                            ← session.ts, password.ts, rate-limit.ts
├── services/
│   ├── stripe.ts                    ← cliente Stripe + montagem de checkout
│   ├── aioson-client.ts            ← cliente HTTP assinado (HMAC) p/ aioson.com
│   ├── crypto.ts                    ← AES-256-GCM (segredos em repouso)
│   ├── webhook/                     ← handlers por tipo de evento Stripe
│   ├── license-service.ts          ← transições de estado da licença
│   └── outbox-processor.ts         ← drena aioson_outbound_events (retry/backoff)
├── repositories/                    ← acesso Prisma por entidade
├── scheduler.ts                     ← node-cron (wiring in-process do worker)
└── env.ts                           ← validação de env (zod) na inicialização
prisma/
├── schema.prisma
└── migrations/
docs/                                ← README, INSTALL, DEPLOY, STRIPE_SETUP, AIOSON_INTEGRATION
.env.example
```

> Respeita o `design-doc.md` (kebab-case nas pastas, ≤3 níveis, 1 responsabilidade por arquivo, split >500 linhas).

## 3. Ordem de migração

Conforme **discovery.md §6** (não redesenhar): `settings → customers → products → subscriptions → orders →
licenses → aioson_outbound_events → webhook_events`.

## 4. Modelos e relacionamentos (mapeamento Prisma)

Consome **discovery.md §4–5 e §7** (campos, enums, índices). Mapeamento de implementação:

- Modelos Prisma em **camelCase**, colunas/tabelas via `@map`/`@@map` em **snake_case** (Convenções do projeto).
- `Settings, Product, Customer, Subscription, Order, License, WebhookEvent, AisonOutboundEvent` → tabelas plural.
- **Dinheiro:** `Int` em **centavos** (`priceAmount`, `amount`, `refundedAmount`) + `currency Char(3)` (example-monetary-values; nunca `Float`/`Decimal` para valor monetário).
- **JSON:** `payloadJson`/`responseJson` → tipo Prisma **`Json`** (R-03 resolvido). No MariaDB/MySQL o `Json` mapeia para coluna `JSON` (alias de `LONGTEXT` no MariaDB) — exige **Prisma ≥ 6.17** (DR-01). Pin no `package.json`.
- **Enums:** Prisma `enum` para `status`/`pricing_model`/`provider`/`kind`/`sync_status` (ver discovery §4).
- **Índices únicos críticos:** `@@unique([provider, eventId])` (webhook_events), `@unique` em `eventUid`, `slug`, `stripe*Id`; `@@index([syncStatus, nextAttemptAt])` no outbox.
- **FKs:** `onDelete: Restrict` por padrão (preserva histórico financeiro); `order/subscription` em `License` são opcionais e mutuamente exclusivos (invariante validado em service).

## 5. Arquitetura de integração

### 5.1 Stripe (conta do dev)
- **Checkout:** `POST /api/checkout` cria `Checkout Session` (`mode=payment` p/ `one_time`, `mode=subscription` p/ `monthly`/`yearly`) a partir do `stripe_price_id` do produto. `success_url` → página de ativação no `aioson-play`.
- **Webhook:** `POST /api/stripe/webhook` — ver §6.1. Eventos consumidos e o mapa inbound→outbound estão em **discovery.md §9**.
- **Segredos:** `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` só no servidor; `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` é o único exposto.

### 5.2 Cliente `aioson.com` (`lib/services/aioson-client.ts`)
- **`aioson.com` é a autoridade da licença** (discovery BR-08). Requests assinados:
  headers `X-Aioson-Api-Key`, `X-Aioson-Signature` (HMAC-SHA256 do `timestamp + "." + body` com `AIOSON_WEBHOOK_SECRET`), `X-Aioson-Timestamp`, `X-Aioson-Event-Id`.
- **Endpoints consumidos:** `POST /api/dev/events` (outbound), `GET /api/dev/apps`, `GET /api/dev/commission-invoices[/current]`.
- **`license.created` response** preenche `aioson_license_id` + `license_key` na `License` (sai de `pending` → `active`).
- **Comissões = read-through** (sem persistência local no MVP — discovery §13).
- **SSRF (SEC-SBD-06):** `AIOSON_API_URL` é seguido server-side → **allowlist de scheme `https`** + bloqueio de range privado, exceto quando explicitamente `http://localhost` em modo dev.

### 5.3 Worker de sync — **deployment-agnostic** (DR-04 / R-07 resolvido)
Outbox em DB (`aioson_outbound_events`), **sem infra extra** (sem Redis/BullMQ no MVP). A lógica de drenagem vive em
`outbox-processor.ts` e é acionável por **dois wirings** — o dev escolhe pelo alvo de deploy:
- **(default) in-process:** `lib/scheduler.ts` com `node-cron` quando rodando como processo Node/Docker de longa duração.
- **(serverless) HTTP trigger:** `POST /api/jobs/process-outbox` protegido por header secreto (`JOBS_TRIGGER_SECRET`), chamado por cron externo / Vercel Cron.
- **Retry:** seleciona `sync_status ∈ {pending,failed} AND next_attempt_at ≤ now AND attempts < max_attempts`; sucesso→`synced`; falha→`failed` + backoff exponencial; **retry manual** zera `next_attempt_at` (discovery BR-05, CA-S02). **Nenhum evento perdido.**

## 6. Cross-cutting concerns

### 6.1 Idempotência + atomicidade do webhook (SEC-SBD-04 — crítico, audit-blocking)
1. Ler **raw body** (route handler com `await req.text()`, sem parse prévio — discovery BR-02).
2. Verificar assinatura Stripe (`stripe.webhooks.constructEvent`) + tolerância de **timestamp ≤ 5 min** (BR-03).
3. **Em uma única transação Prisma (`$transaction`)**: `INSERT webhook_events` (UNIQUE `provider,event_id`) + mutação de negócio (order/subscription/license) + `INSERT aioson_outbound_events` (`pending`).
4. Commit → responder **200 rápido**. Violação de unique = duplicado → 200 no-op (BR-01, CA-04, CA-S01).
5. Sync ao `aioson.com` **nunca inline** — fica para o worker (BR-04).

### 6.2 Autenticação (DR-05 ratificado)
- **Sessão single-operator**, sem tabela `users` (coerente com discovery — não há entidade de usuário).
- Senha do operador em `OPERATOR_PASSWORD_HASH` (**argon2id**) no env; login emite **cookie httpOnly assinado** (`iron-session` ou JWT `jose`).
- `app/(admin)/layout.tsx` + `middleware.ts` aplicam **default-deny** (SEC-SBD-07) a todo o grupo admin e às rotas `/api` internas (exceto `stripe/webhook`, que usa assinatura própria).
- **Rate limit / backoff** no `/login` (SEC-SBD-08): N tentativas → lockout temporário; resposta uniforme.

### 6.3 Segredos & criptografia (SEC-SBD-05 + R-05 resolvido)
- `.env` no `.gitignore`; `.env.example` sem valores. `lib/env.ts` valida na inicialização (zod) e **falha rápido** se faltar segredo.
- Segredos editáveis na UI de settings são cifrados em repouso: **AES-256-GCM** (`crypto.ts`) com `APP_ENCRYPTION_KEY` (32 bytes base64) do env → gravados em `settings.value` com `encrypted=true`.
- **Precedência:** env tem prioridade para bootstrap; valores de DB são overrides editáveis em runtime. Segredo **nunca** retorna ao frontend (settings da UI mostram apenas máscara/estado "configurado").

### 6.4 Validação de entrada (SEC-SBD-01)
- **zod server-side** em todo route handler / server action: limites de comprimento, tipo e range (preço ≥ 0, slug regex, e-mail). Testes negativos de overflow/tipo errado são requisito de Gate D.

### 6.5 Logging, erros e observabilidade
- Erros estruturados (sem vazar segredo). `webhook_events.status`/`error_message` e `aioson_outbound_events.sync_status`/`last_error` são a trilha de auditoria.
- Dashboard expõe **eventos com erro** e **licenças `pending`** (R-04) — observabilidade do outbox é requisito de produto.

### 6.6 Mapa de controles security-baseline (MEDIUM = audit-blocking)
| Controle | Status nesta arquitetura |
|---|---|
| SEC-SBD-01 input limits | zod server-side (§6.4) |
| SEC-SBD-03 IDOR | superfície baixa (single-operator); página pública só expõe produtos `published` |
| SEC-SBD-04 atomic state | transação única no webhook (§6.1) |
| SEC-SBD-05 secrets | env + AES-256-GCM (§6.3) |
| SEC-SBD-06 external URL/SSRF | allowlist https em `AIOSON_API_URL` (§5.2) |
| SEC-SBD-07 default-deny | middleware no grupo admin (§6.2) |
| SEC-SBD-08 auth rate limit | backoff no `/login` (§6.2) |
| SEC-SBD-02 upload signature | **N/A** — sem upload no MVP |

## 7. Sequência de implementação para @dev

Gateada por **§17 / Fase 0** (discovery R-01 — sem os endpoints do `aioson.com`, as fases 6–8 não fecham end-to-end; o resto avança).

1. **Scaffold** — `create-next-app` (TS/Tailwind/ESLint), Prisma init (MySQL), `lib/env.ts`, `.env.example`, layout admin + login stub.
2. **Schema Prisma + migrations** — todas as entidades na ordem de migração (§3); `prisma migrate dev`.
3. **Auth single-operator** (§6.2) — login, sessão, middleware default-deny.
4. **Settings + crypto** (§6.3) — CRUD de settings cifrado + `POST /api/aioson/test-connection`.
5. **Sync de apps** — `GET /api/dev/apps` no `aioson-client`; tela de vínculo `aioson_app_id` → produto.
6. **Produtos + página pública** `/apps/[slug]` (CRUD + conversão).
7. **Checkout Stripe** — `/api/checkout` (one_time/monthly/yearly).
8. **Webhook Stripe** (§6.1) — handlers + idempotência transacional + enfileiramento outbox.
9. **Outbox + sync de licença** (§5.3) — `outbox-processor`, `aioson-client.POST /events`, transições de licença (license-service), retry/backoff + retry manual.
10. **Painel de comissões** — read-through `commission-invoices` + botão pagar (checkout Aioson).
11. **Painéis** — dashboard/clientes/assinaturas/licenças (com erros e `pending` visíveis).
12. **Documentação open-source** (docs/) + `.env.example` final.

## 8. Decisões resolvidas e não-objetivos

**Resolvidas aqui:**
- **Reembolso parcial (R-06):** refund **total** → `License.revoked`; **parcial** (`refunded_amount < amount`) → licença permanece, `order.partially_refunded`, emite `payment.refunded` com o valor para o `aioson.com` **ajustar a comissão pro-rata**. (Política default — `@product` pode endurecer.)
- Auth (DR-05), worker (DR-04), encryption key (R-05), tipo JSON (R-03) — ver §6.2 / §5.3 / §6.3 / §4.

**Não-objetivos / adiados (discovery §13):** Stripe Connect; fila externa (Redis/BullMQ); `product_prices`; cache local de comissões; multi-tenant; i18n além de pt-BR; NF/fiscal.

## 9. Handoff para @ux-ui

- **Telas-chave:** página pública `/apps/[slug]` (**conversão** — preço claro, CTA, prova/prints, FAQ); dashboard (vendas, assinaturas, licenças, **eventos com erro**, comissão aberta); listas (clientes/assinaturas/licenças) com **empty states**; settings com estados "configurado/testar conexão".
- **Constraint de biblioteca:** Tailwind utility-first (design_skill = `pending-selection` — `@ux-ui` confirma ou mantém em branco; ver config Visual system gate).
- **Riscos de UX a mitigar:** estado **`pending`** da licença (sync em andamento) precisa de feedback claro; falha de sync com **retry manual** visível; mascaramento de segredos em settings; diferença visual entre admin (funcional) e página pública (conversão).

---
> **Gate B:** Architecture approved — @dev can proceed.
