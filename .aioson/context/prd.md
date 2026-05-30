# PRD — Aioson Business Kit (Seller Kit)

> PRD base gerado por `@product` a partir de `plans/plano-implementacao-aioson-business-kit.md`
> (material-fonte do dono do projeto). Documento vivo — `@analyst`, `@architect`, `@ux-ui`,
> `@pm` e `@sheldon` enriquecem apenas as seções de sua propriedade (ver `prd-section-ownership`).
> Classificação: MEDIUM · Idioma: pt-BR.

## Objetivo
<!-- @product: owner of this section -->
App open-source que o desenvolvedor/empresa instala no próprio domínio para listar, publicar e
vender seus apps do ecossistema AIOSON, recebendo no **Stripe próprio** e sincronizando licenças,
eventos e comissões com o `aioson.com` — sem que a Aioson precise fazer repasse financeiro a terceiros.

## Problema
<!-- @product: owner of this section -->
Para a Aioson vender apps de terceiros hoje, ela teria que processar pagamentos e repassar valores
aos devs — operação financeira complexa e arriscada no início. O dev, por sua vez, não tem uma loja
pronta para vender seus apps AIOSON no próprio domínio com seu próprio Stripe. Falta a ponte: vender
direto do fornecedor, manter o controle de licença/instalação centralizado na Aioson e apurar a
comissão de 10% sem repasse.

## Usuários e Personas
<!-- @product: owner of this section -->
- **Dev/Autor (operador do Business Kit):** instala no próprio domínio, conecta API key da Aioson +
  Stripe próprio, sincroniza apps, cria produtos/páginas de venda, acompanha vendas, licenças e comissões.
- **Cliente final (comprador):** descobre o app na página pública de venda, compra/assina via Stripe do
  dev, recebe a licença e instala/usa no `aioson-play` / `aioson-play-online`.
- **Aioson (autoridade central, via `aioson.com`):** mantém o registry de apps, emite/renova licenças e
  apura/cobra a comissão de 10%. Ator **externo** — não é usuário da UI do Business Kit.

## Funcionalidades
<!-- @product: owner of this section -->
### Must-have 🔴 (MVP)
- **Configuração inicial:** settings com `AIOSON_API_URL/KEY/WEBHOOK_SECRET` e chaves Stripe; botão
  "Testar conexão" com o `aioson.com`.
- **Sincronizar apps do `aioson.com`:** listar apps publicados do workspace do dev e vincular a produtos
  locais (`aioson_app_id`).
- **CRUD de produtos + página pública `/apps/{slug}`:** nome, descrição, preço, modelo (compra única /
  mensal / anual) e botão comprar/assinar.
- **Checkout Stripe (conta do dev):** compra única, assinatura mensal e anual.
- **Webhook Stripe com idempotência:** processar eventos-chave (`checkout.session.completed`,
  `invoice.paid/payment_failed`, `customer.subscription.*`, `charge.refunded`) → criar cliente/order/subscription.
- **Sync de licença com o `aioson.com`:** enviar eventos assinados (HMAC + timestamp + event id)
  `license.created/renewed/past_due/cancelled` e `payment.refunded`, com retry e log de sync.
- **Painel de comissões:** buscar fatura atual/histórico no `aioson.com`, mostrar a comissão de 10% e
  botão "Pagar comissão" (abre checkout da Aioson).
- **Painéis operacionais:** dashboard (vendas, assinaturas, licenças, eventos com erro, comissão aberta),
  clientes, assinaturas e licenças.

### Should-have 🟡
- Reenvio / re-sync manual de licença na tela de licenças.
- Branding básico da loja (logo, links de suporte) nas settings.
- Criptografia de settings sensíveis no banco.
- Documentação open-source (README, INSTALL, DEPLOY, STRIPE_SETUP, AIOSON_INTEGRATION).

### Requisitos técnicos adicionais _(sheldon)_
- **Webhook Stripe:** ler **raw body** (no Next.js App Router não pode haver parse antes da verificação
  da assinatura); `webhook_events.event_id` com **UNIQUE**; registro de idempotência + mutação de negócio
  na **mesma transação**; tolerância de timestamp ≤ 5 min.
- **Sync com o `aioson.com` assíncrono:** verificar assinatura → enfileirar → responder `200` rápido;
  **não** sincronizar inline no handler. Retry com backoff; evento que falha fica em `failed` com retry
  manual (nenhum evento perdido).
- **Segredos em repouso (elevado para must 🔴):** `STRIPE_SECRET_KEY` e `AIOSON_API_KEY` criptografados
  no banco; nunca expostos ao frontend (aplica `security-baseline`).
- **Máquina de estados da assinatura:** `past_due` → grace/dunning (`invoice.payment_failed` com retries)
  → `cancelled`.
- **Reembolso/chargeback:** `charge.refunded` deve revogar/ajustar a licença no `aioson.com` e
  **reverter a comissão** correspondente.

## Critérios de Aceite
<!-- @product: owner of this section -->
- CA-01: Dev configura API key da Aioson + chaves do Stripe; "Testar conexão" retorna workspace/dev válido.
- CA-02: Dev vê os apps publicados no `aioson.com` dentro do Business Kit e vincula a um produto local.
- CA-03: Cliente abre a página pública `/apps/{slug}` e conclui pagamento no modo teste do Stripe.
- CA-04: Pagamento aprovado cria registro local (cliente/order/subscription) de forma idempotente
  (evento duplicado não gera duplicidade).
- CA-05: Compra cria licença no `aioson.com`; renovação renova; cancelamento cancela; falha marca `past_due`.
- CA-06: Eventos enviados ao `aioson.com` são assinados (HMAC + timestamp + event id) e ficam logados;
  falhas permitem retry manual.
- CA-07: Dev vê a comissão de 10% apurada e consegue iniciar o pagamento da comissão.
- CA-08: Cliente consegue ativar/usar o app no `aioson-play` após a compra.

### Critérios adicionais _(sheldon)_
- CA-S01: Evento duplicado (mesmo `event.id`) **não** cria registro nem reenvia licença (idempotência verificável).
- CA-S02: Falha de sync com o `aioson.com` deixa o evento em `failed` com retry manual; nenhum evento é perdido.
- CA-S03: Segredos (Stripe/Aioson) ficam **criptografados em repouso** e nunca chegam ao frontend.
- CA-S04: `charge.refunded` revoga/ajusta a licença no `aioson.com` e **reverte a comissão** correspondente.
- CA-S05: `invoice.payment_failed` marca a assinatura `past_due` e dispara `license.past_due`; o cancelamento final dispara `license.cancelled`.

## Fora de escopo
<!-- @product: owner of this section -->
- Processamento de pagamento centralizado pela Aioson / repasse financeiro a terceiros.
- Multi-tenant na mesma instância (cada dev roda a própria instância open-source).
- Marketplace de descoberta no domínio do dev (a descoberta central é do `aioson.com`; aqui é venda direta por app).
- Emissão de nota fiscal / faturamento fiscal.
- i18n da loja além de pt-BR no MVP.

## Fluxos principais
<!-- @product: owner of this section -->
### Venda → licença (núcleo)
Cliente compra em `/apps/{slug}` → Stripe do dev recebe → webhook chega no Business Kit → cria
order/subscription (idempotente) → envia evento assinado ao `aioson.com` → `aioson.com` cria/renova a
licença → cliente ativa no `aioson-play` → `aioson.com` apura comissão de 10% → Business Kit mostra a
comissão ao dev.

### Onboarding do dev
Dev cria conta + ativa modo Developer + aceita termos no `aioson.com` → gera API key → instala o Business
Kit no domínio → configura API key da Aioson e Stripe → sincroniza apps → cria produto/preço/página.

## Métricas de sucesso
<!-- @product: owner of this section -->
- Tempo de setup do dev (do clone à primeira "conexão OK") < 30 min.
- ≥ 1 venda de ponta a ponta em modo teste (compra → licença criada no `aioson.com` → ativação no
  `aioson-play`) sem intervenção manual.
- 100% dos webhooks Stripe processados com idempotência (zero duplicidade) em teste.
- 0 eventos de licença perdidos: todo evento ou é sincronizado ou fica em estado `failed` com retry disponível.

## Perguntas em aberto
<!-- @product: owner of this section -->
- **Auth do painel do dev:** sessão local simples, senha única, ou API key? → decisão de `@architect`.
- **Geração da license key:** criada localmente no Business Kit ou sempre solicitada ao `aioson.com`?
  (define a fonte de verdade da licença).
- **Confiança na comissão:** o modelo "dev usa Stripe próprio + Aioson apura comissão por eventos
  sincronizados" depende de o Business Kit reportar honestamente as vendas. Vale avaliar **Stripe Connect**
  (application fee automática) como alternativa/futuro? _(inferência do @product — risco de produto; decisão do dono)_
- **Contrato com o `aioson.com` (dependência §17 do plano):** os endpoints `/api/dev/*`, o license server
  e as commission invoices precisam existir antes de o MVP fechar. Qual o status?
- **Reembolso parcial / chargeback:** como refletir em licença e comissão? → `TBD`.

### Encaminhamentos _(sheldon)_
- Resolvidos como decisão → ver `## Decisões Registradas`: banco/Prisma, modelo de pagamento (Stripe próprio vs. Connect), idempotência, sync assíncrono e gate §17.
- Permanecem para os agentes donos: **auth do painel** e **mecanismo de fila** → `@architect`; **fonte de verdade da license key** e **modelagem das entidades** → `@analyst`.
- 🟢 Refinamentos: empty states (dashboard/listas vazios) → `@ux-ui`; moeda (plano usa BRL) → confirmar tratamento multi-currency.

## Identidade visual
<!-- @product: owner of this section -->
### Design skill
`pending-selection` — nenhum design skill empacotado em `.aioson/skills/design/`. `@ux-ui` deve confirmar o
sistema visual e, se um skill for escolhido, ler `.aioson/skills/design/{skill}/SKILL.md` antes do trabalho de
design. **Tailwind CSS** já está definido como lib base.
### Direção estética
`TBD — não discutido.` Ponto de partida sugerido: painel admin limpo/funcional + página pública de venda com apelo de conversão.
### Cor & tema
`TBD — não discutido.`
### Tipografia
`TBD — não discutido.`
### Motion & interações
`TBD — não discutido.`
### Estilo de componentes
`TBD — não discutido.` (Tailwind utility-first.)
### Quality bar
Admin: funcional e direto. Página pública `/apps/{slug}`: prioridade de conversão (clareza de preço, CTA, prints/prova).

### Sistema visual definido (@ux-ui)
<!-- added by @ux-ui — design skill confirmado nesta sessão -->
- **Design skill:** `aioson-design-system` (instalado em `.aioson/installed-skills/aioson-design-system/`) — substitui o `pending-selection`. Regra absoluta: um único skill.
- **Tema:** dual (escuro padrão + claro curado), toggle persistido (`aioson-theme`).
- **Direção estética:** admin via **App Shell + data-components** (denso/técnico); página pública via **marketing-layout** (hero + pricing + prova, foco em conversão).
- **Cor & tema:** acentos semânticos do skill — cyan (ação), violet (dados/billing), gold (comissão/premium), emerald (status vivo).
- **Tipografia:** Inter (UI) + JetBrains Mono (license keys, ids, timestamps, valores).
- **Motion:** vocabulário do skill (toast/modal/drawer/skeleton + dot pulsante de sync), com `prefers-reduced-motion`.
- **Estilo de componentes:** classes `.ao-*` / `.marketing-*` / `.cmd-*` do skill; `color-mix()` como primitiva, sem hex novo.
- Detalhamento completo em `.aioson/context/ui-spec.md` (mapa de telas, matriz de estados, mapa de status→pill).

## Delivery plan
<!-- @sheldon: sizing de alto nível. A seção detalhada `## Fases de Entrega` é de propriedade do @pm. -->
_(sheldon)_ — Fases gateadas pela dependência §17. Detalhamento e datas ficam para `@pm`.
- **Fase 0 — Contrato com o `aioson.com` (gate bloqueante §17):** endpoints `/api/dev/*`, license server e modelo de comissão. Critério: autenticar e enviar um `license.created` fake processado pelo aioson.com. **Nada da metade de licença/comissão começa antes disso.**
- **Fase 1 — Base:** Next.js + Prisma (≥6.17) + MariaDB/MySQL + Tailwind + layout admin + `.env.example`.
- **Fase 2 — Settings + "Testar conexão"** (Aioson + Stripe; segredos criptografados).
- **Fase 3 — Sincronizar apps do `aioson.com`** + vínculo a produto local.
- **Fase 4 — Produtos + página pública `/apps/{slug}`.**
- **Fase 5 — Stripe Checkout** (compra única / mensal / anual).
- **Fase 6 — Webhook Stripe** (raw body, idempotência, estados).
- **Fase 7 — Sync de licença** com o `aioson.com` (assíncrono + retry).
- **Fase 8 — Painel de comissões.**
- **Fase 9 — Documentação open-source.**

## Fases de Entrega
<!-- @pm: owner of this section. Detalhe de execução em .aioson/context/implementation-plan.md (Gate C). -->
Sequenciamento por caminho crítico — **front-load do que não depende do `aioson.com`**:

| Bloco | Fases | Depende de §17? | Entregável |
|---|---|---|---|
| **A — Fundação vendável** | 1 Base/schema · 2 Auth+Settings · 3 Apps+Produtos+Página pública · 4 Checkout · 5 Webhook idempotente | **Não** | Cliente compra no Stripe do dev e o pagamento vira order/subscription/license(`pending`) idempotente |
| **B — Licença & comissão** ⛔ | 6 Outbox+Sync de licença · 7 Painel de comissões | **Sim (bloqueante)** | Licença criada/renovada no `aioson.com` + comissão de 10% visível/pagável |
| **C — Operação & entrega** | 8 Painéis (dashboard/clientes/assinaturas/licenças/eventos) · 9 Documentação open-source | Não (8 mostra dados de A+B) | Painel operacional completo + repo instalável |

- **Gate §17 (Fase 0):** bloqueia o Bloco B. Confirmar status do `aioson.com` (license server, API keys, `/api/dev/*`) antes de iniciar a Fase 6 — é a pergunta em aberto de maior risco (R-01).
- **Done do MVP:** Bloco A + Bloco B end-to-end (CA-01..08) + Bloco C. Métrica-alvo: ≥1 venda ponta-a-ponta em modo teste sem intervenção manual.
- Critérios de aceite por fase: ver `implementation-plan.md` (coluna *Done criteria* → CA da PRD). Critérios técnicos detalhados já estão em `## Critérios de Aceite` (CA-S01..05).

## Decisões Registradas
<!-- @sheldon: owner of this section (project-level) -->
- DR-01: **Banco** MariaDB/MySQL via Prisma **≥ 6.17** (caveat de coluna JSON em `webhook_events.payload_json`) — confirmado por pesquisa.
- DR-02: **Modelo de pagamento** = Stripe próprio do dev + comissão de 10% apurada por **eventos auto-reportados** (sem Stripe Connect no MVP). **Stripe Connect** fica como alternativa futura para enforcement automático — decisão consciente do dono.
- DR-03: **Idempotência de webhook** = `UNIQUE(event_id)` + idempotência na **mesma transação**; timestamp ≤ 5 min — confirmado por pesquisa.
- DR-04: **Sync com o `aioson.com` assíncrono** (fila/worker + retry); mecanismo exato a ratificar por `@architect`.
- DR-05: **Auth do painel** = sessão local single-operator (proposta; ratificar `@architect`).
- DR-06: **§17 é gate bloqueante** (Fase 0).

## Reference sources (sheldon)
- `researchs/stripe-connect-vs-direct-commission/summary.md` — verdict: has-alternatives
- `researchs/stripe-webhook-idempotency/summary.md` — verdict: confirmed
- `researchs/prisma-mariadb-support/summary.md` — verdict: confirmed
