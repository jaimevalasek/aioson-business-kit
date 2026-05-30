---
project: "aioson-business-kit"
agent: analyst
mode: project
classification: MEDIUM
gate: A
generated_at: "2026-05-29"
sources:
  - prd.md
  - plans/plano-implementacao-aioson-business-kit.md
  - sheldon-enrichment.md
---

# Discovery — Aioson Business Kit (Seller Kit)

## 1. O que estamos construindo

App open-source que o dev/empresa instala no próprio domínio para listar, vender e
licenciar seus apps do ecossistema AIOSON, recebendo no **Stripe próprio** e sincronizando
**licenças, eventos e comissões** com o `aioson.com` — sem repasse financeiro pela Aioson.
O núcleo é o fluxo **venda → webhook Stripe (idempotente) → evento assinado ao `aioson.com` →
licença criada/renovada → comissão de 10% apurada**.

## 2. Tipos de usuário e permissões

| Ator | Usa a UI? | Pode fazer |
|------|-----------|------------|
| **Dev/Autor** (operador, single-operator) | Sim (painel admin) | Configurar API Aioson + Stripe, sincronizar apps, CRUD de produtos, publicar página, ver dashboard/clientes/assinaturas/licenças/comissões, reenviar/re-sincronizar licença, pagar comissão |
| **Cliente final** (comprador) | Sim (somente página pública `/apps/{slug}`) | Ver oferta, comprar/assinar via Stripe do dev, receber link de ativação no `aioson-play` |
| **Aioson** (`aioson.com`) | **Não** — ator externo | Emitir/renovar/cancelar licenças, apurar/cobrar comissão de 10%, expor `GET /api/dev/apps`, `POST /api/dev/events`, `GET /api/dev/commission-invoices` |

Auth do painel (sessão local single-operator) é **decisão de `@architect`** (DR-05) — fora do escopo do @analyst.

## 3. Escopo do MVP (priorizado)

1. **Configuração inicial** — settings (`AIOSON_API_URL/KEY/WEBHOOK_SECRET`, chaves Stripe) + "Testar conexão".
2. **Sincronizar apps do `aioson.com`** e vincular a produto local (`aioson_app_id`).
3. **CRUD de produtos** + página pública `/apps/{slug}`.
4. **Checkout Stripe** (compra única / mensal / anual).
5. **Webhook Stripe** com idempotência (raw body, mesma transação).
6. **Sync de licença** com o `aioson.com` (assíncrono, assinado, com retry).
7. **Painel de comissões** (fatura de 10% — read-through do `aioson.com`).
8. **Painéis operacionais** — dashboard, clientes, assinaturas, licenças.

> **§17 / Fase 0 é gate bloqueante:** o fluxo de licença/comissão (itens 6–7) só fecha quando o
> `aioson.com` já expõe license server, API keys de dev e os endpoints `/api/dev/*`.

## 4. Entidades e campos

> Convenções: tabelas/colunas em **snake_case** (plural); dinheiro como **inteiro em centavos** +
> `currency` ISO-4217; PK `id` `bigint` auto-increment; `created_at`/`updated_at` `timestamp` em todas.

### 4.1 `settings` — configuração key/value (segredos criptografados em repouso)
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| key | string(120) | não | UNIQUE |
| value | text | sim | conteúdo cifrado quando `encrypted=true` |
| encrypted | boolean | não | default `false` |

Chaves conhecidas: `AIOSON_API_URL`, `AIOSON_API_KEY` 🔒, `AIOSON_WEBHOOK_SECRET` 🔒, `STRIPE_SECRET_KEY` 🔒, `STRIPE_WEBHOOK_SECRET` 🔒, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (público), `APP_URL`, `branding.logo_url`, `branding.support_url`. 🔒 = criptografado (BR-07).

### 4.2 `products` — produto local vinculado a um app do `aioson.com`
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| aioson_app_id | string(64) | não | INDEX (id do app no aioson.com) |
| name | string(160) | não | |
| slug | string(160) | não | UNIQUE (rota `/apps/{slug}`) |
| description | text | sim | |
| status | enum | não | `draft` \| `published` \| `archived` — default `draft` |
| pricing_model | enum | não | `one_time` \| `monthly` \| `yearly` |
| price_amount | integer | não | centavos, ≥ 0 |
| currency | char(3) | não | ISO-4217, default `BRL` |
| stripe_product_id | string(64) | sim | |
| stripe_price_id | string(64) | sim | |

> **1 produto = 1 `pricing_model` + 1 preço** (PRD: "modelo" no singular). Oferecer mensal *e* anual do mesmo app = criar produtos separados com o mesmo `aioson_app_id`. (Alternativa `product_prices` filha foi avaliada e **adiada** — viola "small solution" para o MVP.)

### 4.3 `customers` — comprador
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| name | string(160) | sim | Stripe nem sempre fornece |
| email | string(255) | não | UNIQUE, INDEX |
| stripe_customer_id | string(64) | sim | UNIQUE quando presente |
| aioson_workspace_id | string(64) | sim | identidade do comprador no aioson.com (preenchido quando conhecido) |

### 4.4 `subscriptions` — assinatura recorrente
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| product_id | bigint FK→products | não | RESTRICT |
| customer_id | bigint FK→customers | não | RESTRICT |
| status | enum | não | `active` \| `past_due` \| `canceled` — default `active` |
| stripe_subscription_id | string(64) | não | UNIQUE |
| current_period_start | timestamp | sim | |
| current_period_end | timestamp | sim | |
| cancel_at_period_end | boolean | não | default `false` |
| canceled_at | timestamp | sim | |

### 4.5 `orders` — registro de pagamento (compra única **e** fatura de assinatura)
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| product_id | bigint FK→products | não | RESTRICT |
| customer_id | bigint FK→customers | não | RESTRICT |
| subscription_id | bigint FK→subscriptions | sim | null = compra única; setado = fatura de assinatura |
| kind | enum | não | `one_time` \| `subscription_invoice` |
| amount | integer | não | centavos |
| currency | char(3) | não | ISO-4217 |
| status | enum | não | `pending` \| `paid` \| `failed` \| `refunded` \| `partially_refunded` |
| refunded_amount | integer | não | centavos, default `0` |
| stripe_payment_intent_id | string(64) | sim | UNIQUE |
| stripe_invoice_id | string(64) | sim | UNIQUE (faturas de assinatura) |
| stripe_checkout_session_id | string(64) | sim | UNIQUE |

### 4.6 `licenses` — estado da licença (autoridade = `aioson.com`)
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| product_id | bigint FK→products | não | RESTRICT |
| customer_id | bigint FK→customers | não | RESTRICT |
| order_id | bigint FK→orders | sim | setado para compra única |
| subscription_id | bigint FK→subscriptions | sim | setado para assinatura |
| aioson_app_id | string(64) | não | denormalizado p/ payload do evento |
| aioson_license_id | string(64) | sim | **null até o sync** — id retornado pelo aioson.com |
| license_key | string(128) | sim | **null até o sync** — emitida pelo aioson.com (decisão do dono) |
| status | enum | não | `pending` \| `active` \| `past_due` \| `cancelled` \| `revoked` — default `pending` |
| issued_at | timestamp | sim | quando o aioson.com confirmou |
| expires_at | timestamp | sim | **null = perpétua** (compra única); setado = fim do período da assinatura |
| last_event_type | string(40) | sim | último evento aplicado |

Invariante: exatamente um de (`order_id`, `subscription_id`) preenchido. Uma licença **ativa** por (`customer_id`, `product_id`) — BR-13.

### 4.7 `webhook_events` — idempotência **inbound** (Stripe + Aioson)
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| provider | enum | não | `stripe` \| `aioson` |
| event_id | string(255) | não | id do evento na origem |
| event_type | string(80) | não | INDEX |
| payload_json | JSON | não | Prisma ≥6.17 (caveat DR-01) — `Json`/`LongText` a ratificar em @architect |
| status | enum | não | `received` \| `processed` \| `failed` \| `ignored` — default `received` |
| error_message | text | sim | |
| processed_at | timestamp | sim | |

**UNIQUE(`provider`, `event_id`)** ← idempotência (BR-01, DR-03).

### 4.8 `aioson_outbound_events` — outbox de eventos **outbound** (refina o `license_syncs` do plano)
| Campo | Tipo | Nullable | Constraints |
|-------|------|----------|-------------|
| id | bigint PK | não | auto-increment |
| event_uid | string(64) | não | UNIQUE — nosso `X-Aioson-Event-Id` (idempotência no lado do aioson.com) |
| event_type | string(40) | não | INDEX (ver §9) |
| license_id | bigint FK→licenses | sim | |
| order_id | bigint FK→orders | sim | |
| subscription_id | bigint FK→subscriptions | sim | |
| aioson_app_id | string(64) | não | |
| payload_json | JSON | não | corpo enviado |
| signature | string(128) | sim | HMAC enviado (log) |
| sync_status | enum | não | `pending` \| `sending` \| `synced` \| `failed` — default `pending` |
| attempts | integer | não | default `0` |
| max_attempts | integer | não | default `8` |
| next_attempt_at | timestamp | sim | backoff |
| last_error | text | sim | |
| response_json | JSON | sim | resposta (traz `aioson_license_id`/`license_key` no `license.created`) |
| occurred_at | timestamp | não | quando o fato ocorreu |
| synced_at | timestamp | sim | |

## 5. Relacionamentos

- `products` 1—N `subscriptions`, `orders`, `licenses` (vínculo externo a app via `aioson_app_id`, sem FK)
- `customers` 1—N `subscriptions`, `orders`, `licenses`
- `subscriptions` 1—N `orders` (faturas), 1—N `licenses` (uma ativa por produto)
- `orders` N—1 `products`, `customers`; N—1 `subscriptions` (opcional)
- `licenses` N—1 `products`, `customers`; N—1 `orders`/`subscriptions` (opcional, mutuamente exclusivo); 1—N `aioson_outbound_events`
- `aioson_outbound_events` N—1 `licenses`/`orders`/`subscriptions` (todos opcionais)
- `webhook_events`, `settings` — independentes

## 6. Ordem de migração (respeita FKs)

1. `settings`
2. `customers`
3. `products`
4. `subscriptions` (FK → products, customers)
5. `orders` (FK → products, customers, subscriptions)
6. `licenses` (FK → products, customers, orders, subscriptions)
7. `aioson_outbound_events` (FK → licenses, orders, subscriptions)
8. `webhook_events` (independente — qualquer momento)

## 7. Índices recomendados (apenas os que importam em produção)

- `webhook_events`: **UNIQUE(provider, event_id)** — hot path da idempotência; INDEX(event_type), INDEX(status)
- `aioson_outbound_events`: **UNIQUE(event_uid)**; **INDEX(sync_status, next_attempt_at)** — polling do worker; INDEX(event_type)
- `products`: **UNIQUE(slug)** — lookup da página pública; INDEX(aioson_app_id); INDEX(status)
- `customers`: UNIQUE(email); UNIQUE(stripe_customer_id)
- `orders`: UNIQUE(stripe_payment_intent_id), UNIQUE(stripe_invoice_id), UNIQUE(stripe_checkout_session_id); INDEX(customer_id), INDEX(subscription_id)
- `subscriptions`: UNIQUE(stripe_subscription_id); INDEX(status)
- `licenses`: INDEX(customer_id, product_id); INDEX(status); INDEX(aioson_license_id)

## 8. Regras de negócio críticas

- **BR-01 — Idempotência inbound:** `INSERT webhook_events` + mutação de negócio na **mesma transação**; `UNIQUE(provider,event_id)` faz duplicado ser ignorado (CA-04, CA-S01, DR-03).
- **BR-02 — Raw body:** o handler do webhook Stripe lê o **raw body** antes de qualquer parse, para validar a assinatura (Next.js App Router).
- **BR-03 — Tolerância de timestamp ≤ 5 min** nos webhooks (DR-03).
- **BR-04 — Sync assíncrono:** validar assinatura → enfileirar `aioson_outbound_events` → responder **200 rápido**; nunca sincronizar inline (DR-04, CA-S02).
- **BR-05 — Nenhum evento perdido:** outbound que falha fica em `failed` com backoff automático + **retry manual**; `attempts < max_attempts` (CA-S02, métrica de sucesso).
- **BR-06 — Eventos outbound assinados:** HMAC + `X-Aioson-Timestamp` + `X-Aioson-Event-Id` + `X-Aioson-Api-Key`; tudo logado (CA-06).
- **BR-07 — Segredos em repouso:** `STRIPE_SECRET_KEY` e `AIOSON_API_KEY` **criptografados**, nunca expostos ao frontend; `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` é público (CA-S03, security-baseline).
- **BR-08 — Fonte de verdade da licença = `aioson.com`** (decisão do dono): `license.created` é enviado e a resposta preenche `aioson_license_id`/`license_key`; a licença **nasce `pending`** e vira `active` após o sync.
- **BR-09 — Máquina de estados da assinatura:** `active` → `past_due` (`invoice.payment_failed`) → `active` (recuperado) **ou** `cancelled` (`customer.subscription.deleted`); dispara `license.past_due` / `license.cancelled` (CA-S05).
- **BR-10 — Reembolso:** `charge.refunded` → `order` `refunded`/`partially_refunded` → `license` `revoked` + evento `payment.refunded` → `aioson.com` **reverte a comissão** (CA-S04).
- **BR-11 — Dinheiro em centavos** (inteiro) + `currency` ISO-4217; nunca float.
- **BR-12 — Compra única = licença perpétua** (`expires_at = null`); assinatura expira em `current_period_end`.
- **BR-13 — Uma licença ativa por (`customer`, `product`);** recompra após cancelamento reativa ou cria nova preservando histórico.
- **BR-14 — §17 gate bloqueante:** sem os endpoints `/api/dev/*` do `aioson.com`, o fluxo de licença/comissão não fecha end-to-end.

## 9. Mapa de eventos (Stripe inbound → Aioson outbound)

| Evento Stripe (inbound) | Mutação local | Evento(s) Aioson (outbound) |
|---|---|---|
| `checkout.session.completed` (one_time) | cria/atualiza `customer`, `order` `paid`, `license` `pending` | `payment.paid`, `license.created` |
| `customer.subscription.created` | cria `subscription` `active`, `license` `pending` | `subscription.created`, `license.created` |
| `invoice.paid` | `order` (kind=subscription_invoice) `paid`, estende período, `license` `active` | `license.renewed` |
| `invoice.payment_failed` | `subscription` `past_due`, `license` `past_due` | `license.past_due` |
| `customer.subscription.deleted` | `subscription` `canceled`, `license` `cancelled` | `license.cancelled` |
| `charge.refunded` | `order` `refunded`/`partially_refunded`, `license` `revoked` | `payment.refunded` |

## 10. Classificação

Rubrica oficial (0–6):
- **Tipos de usuário:** dev + cliente = 2 papéis de UI → **1** (Aioson é externo)
- **Integrações externas:** Stripe + Aioson API = 2 → **1**
- **Complexidade de regras:** idempotência + máquina de estados + sync assíncrono + reembolso/comissão → **complexo = 2**

**Total = 4 → MEDIUM.** Concorda com o sizing 6 do @sheldon (ambos ≥4) — classificação **MEDIUM** mantida.

## 11. Referências visuais

Nenhuma referência fornecida. `design_skill` = `pending-selection` → **`@ux-ui`** confirma o sistema visual.
Quality bar (PRD): admin funcional/direto; página pública `/apps/{slug}` prioriza **conversão** (clareza de preço, CTA, prova). Tailwind já definido como base.

## 12. Riscos identificados

- **R-01 — Dependência externa §17 (gate bloqueante):** sem os endpoints do `aioson.com`, metade do MVP (licença/comissão) não fecha. **Confirmar status antes das Fases 6–8.**
- **R-02 — Comissão auto-reportada (DR-02):** depende de reporte honesto do Business Kit; risco de produto. Stripe Connect (application fee) é alternativa futura — decisão consciente do dono.
- **R-03 — Prisma + JSON em MariaDB/MySQL:** usar Prisma **≥6.17** (DR-01); tipo de `payload_json` (`Json`/`LongText`) a ratificar em `@architect`.
- **R-04 — Janela `pending` da licença (modelo escolhido):** se o `aioson.com` estiver fora, a licença fica `pending` até o retry; exige UI/observabilidade do outbox.
- **R-05 — Gestão da chave de criptografia** dos segredos no banco (env/KMS) → `@architect`.
- **R-06 — Reembolso parcial / chargeback:** CA-S04 cobre refund total; parcial (`refunded_amount`) precisa de regra de revogação/comissão → refinar com `@architect`/`@product`.
- **R-07 — Mecanismo de fila/worker do sync (DR-04) não definido** → `@architect` (cron in-process vs. fila externa).

## 13. Fora de escopo (MVP)

- Processamento/repasse financeiro centralizado pela Aioson.
- Multi-tenant na mesma instância (cada dev roda sua própria instância).
- Marketplace de descoberta no domínio do dev (descoberta é do `aioson.com`).
- Emissão de nota fiscal / faturamento fiscal.
- i18n além de pt-BR.
- **Stripe Connect** (alternativa futura, não MVP).
- **Tabela local de comissões** (MVP usa read-through do `aioson.com`).
- **`product_prices`** filha (múltiplos preços por produto) — adiado.
