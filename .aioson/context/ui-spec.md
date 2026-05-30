---
project: "aioson-business-kit"
agent: ux-ui
mode: project
classification: MEDIUM
design_skill: "aioson-design-system"
design_skill_path: ".aioson/installed-skills/aioson-design-system/"
theme: "dual (dark default + curated light)"
generated_at: "2026-05-29"
consumes:
  - discovery.md
  - architecture.md
  - prd.md
---

# UI Spec — Aioson Business Kit (Seller Kit)

> **Fonte da verdade visual:** `aioson-design-system` (instalado em `.aioson/installed-skills/aioson-design-system/`).
> **Regra absoluta:** um único design skill. Nenhum token, cor ou componente fora deste sistema.
> Tudo abaixo **mapeia o domínio do Business Kit nos componentes que o skill já entrega** — não reinventa.

## 1. Intenção (quem / o quê / sensação)

| Superfície | Quem | O que precisa fazer/sentir | Direção do skill |
|---|---|---|---|
| **Painel admin** (rotas `(admin)`) | Dev-operador (single-operator) | Operar com confiança: configurar, monitorar vendas/licenças/**eventos com erro**, agir (reenviar/re-sync, pagar comissão) | **App Shell** (`app-shell.css`) + **data-components** (`data-components.css`) — denso, técnico, dark default |
| **Página pública** `/apps/[slug]` | Cliente comprador | Confiar e **converter** (comprar/assinar) | **marketing-layout** (`marketing-layout.css` + `marketing-components.md`) — hero, pricing, prova |

Tema **escuro por padrão** com toggle claro persistido (`aioson-theme` em localStorage) — é a alma do aioson.com; coerente entre admin e página pública.

## 2. Direção visual e tokens (consumidos do skill)

Sem hex novos. Uso exclusivo dos tokens do skill (ver `references/tokens.md`):
- **Tipografia:** `--font-body` (Inter) para UI; `--font-mono` (JetBrains Mono) para **dados de máquina** — license_key, event_id, stripe ids, timestamps, valores monetários, eyebrows. **Nunca `--font-sans`** (não existe).
- **Acentos semânticos:** `--accent` cyan (ação/foco), `--accent-2` violet (dados/billing), `--accent-3` gold (premium/comissão/alerta suave), `--accent-4` emerald (status vivo/success).
- **Radii:** `--radius-md` inputs, `--radius-lg/xl` cards/painéis, `--radius-pill` pills.
- **Variações:** sempre via `color-mix(in srgb, var(--accent) X%, var(--border))` — primitiva de cor do skill.

### Elemento de assinatura (bespoke deste produto, dentro do skill)
1. **Ledger monoespaçado:** toda licença, evento e id externo renderiza em `--font-mono` + `tabular-nums` (classe `.ao-table .mono`) → estética de "livro-razão de eventos".
2. **Heartbeat de sync:** o status `sending` do outbox usa **dot pulsante** (`blipPing`/`cmdPulse` de `motion-and-effects.md`) — a "sincronização viva" do Business Kit.

## 3. Mapa semântico de status → `ao-status` (CONTRIBUIÇÃO-CHAVE)

Toda a máquina de estados de `discovery.md §4/§8` colapsa nas 5 variantes de pill do skill. **@dev usa esta tabela como única fonte de mapeamento** — nenhum status inventa cor própria:

| Entidade · status (discovery) | Variante `ao-status` | Tom |
|---|---|---|
| `license.pending` · `order.pending` · `webhook.received` · `sync.pending` | `ao-status--info` | cyan |
| `license.active` · `subscription.active` · `order.paid` · `webhook.processed` · `sync.synced` · `product.published` | `ao-status--ok` | emerald |
| `license.past_due` · `subscription.past_due` · `order.partially_refunded` | `ao-status--warn` | gold |
| `license.revoked` · `order.failed` · `webhook.failed` · `sync.failed` | `ao-status--err` | red |
| `license.cancelled` · `subscription.canceled` · `order.refunded` · `webhook.ignored` · `product.draft`/`archived` | `ao-status--off` | muted |
| `sync.sending` | `ao-status--info` + **dot pulsante** | cyan + motion |

## 4. Layout admin (App Shell)

`.ao-shell` (dock + sidebar + content). **Command Dock** no topo (ver `command-dock.md`) com brand "Aioson Business Kit", busca/⌘K opcional (pós-MVP), **theme toggle** e **account/operador** (single-operator → avatar simples + Logout; sem variantes de workspace). Aurora Rail **opcional** no admin (pode ser omitida; é mais marketing).

### Sidebar contextual (`.ao-sidebar`)
```
VISÃO GERAL          → Dashboard
CATÁLOGO             → Produtos · Apps sincronizados
VENDAS               → Clientes · Assinaturas · Licenças
AIOSON               → Comissões · Eventos de sync
(foot)               → Configurações  +  nota de status: "Aioson conectado · Stripe modo teste"
```
Link ativo = `aria-current="page"` (faixa `inset 2px accent`). Badge mono opcional (ex.: contagem de eventos com erro em "Eventos de sync").

## 5. Mapa de telas

> Cada tela usa **apenas** componentes do skill. Componentes reutilizados entre telas ficam idênticos (continuidade visual).

| # | Tela / rota | Componentes do skill | Estados obrigatórios |
|---|---|---|---|
| 1 | **Login** `/login` (fora do shell) | `ao-card`/`ao-modal` centrado, `ao-field` + `ao-input` (senha), botão primário, brand glow | default · focus · loading · **error (rate-limit / senha)** — SEC-SBD-08 |
| 2 | **Dashboard** `(admin)/dashboard` | `ao-page-header` · `ao-stat-grid` (5 cards) · `ao-table` (eventos recentes) | loading (`ao-skel`) · empty · **callout de licenças `pending`** · erro |
| 3 | **Produtos** `(admin)/products` | `ao-page-header` (ação "Novo produto") · `ao-table` · `ao-status` | empty (`ao-empty` → CTA) · loading · row hover |
| 4 | **Produto novo/editar** `(admin)/products/[new\|id]` | `ao-card` + `ao-field`/`ao-input`/`ao-select`/`ao-textarea` · `ao-switch` · `ao-toast` | default · focus · disabled · validação (erro por campo) · success (toast) |
| 5 | **Apps sincronizados** `(admin)/products` (aba) | `ao-table` (read-through `GET /api/dev/apps`) · ação "vincular a produto" | loading skeleton · **empty/sem conexão → CTA Configurações** · erro |
| 6 | **Clientes** `(admin)/customers` | `ao-table` · `ao-drawer` (detalhe) · `ao-status` | empty · loading · drawer open |
| 7 | **Assinaturas** `(admin)/subscriptions` | `ao-table` · `ao-status` (active/past_due/canceled) | empty · loading · `cancel_at_period_end` realçado |
| 8 | **Licenças** `(admin)/licenses` ⭐ | `ao-table` (license_key mono copiável) · **dois pills**: `status` + `sync_status` · `ao-btn-ghost` "Reenviar" / "Re-sincronizar" | **`pending` em destaque** · `failed` com retry · loading · empty |
| 9 | **Comissões** `(admin)/commissions` | `ao-card` "Fatura atual" (valor 10% em mono grande) · `ao-status` · botão primário "Pagar comissão" · `ao-table` histórico | loading skeleton · **erro/aioson.com indisponível** · empty (sem fatura) |
| 10 | **Eventos de sync** `(admin)/events` | `ao-tabs` (Outbound \| Inbound) · `ao-table` (event_type, status, attempts, next_attempt, last_error) · `ao-btn-ghost` "Retry manual" | `failed` + retry · `sending` pulsante · empty · loading |
| 11 | **Configurações** `(admin)/settings` | `ao-tabs` (Aioson \| Stripe \| Vendedor/Branding) · `ao-field` · `ao-switch` · botão "Testar conexão" · `ao-toast` | **segredo mascarado = estado "configurado"** (BR-07, nunca o valor) · teste: loading→success/error |
| 12 | **Página pública** `/apps/[slug]` (público) | `marketing-hero` · `signal-pill-*` (benefícios) · `ao-plan-card`/pricing · `terminal-card` (instalar no aioson-play) · FAQ · footer suporte · CTA primário | default · hover CTA · **sold/indisponível** · `prefers-reduced-motion` |

## 6. Matriz de estados de componentes

Reuso direto do skill — estados já implementados no CSS:
- **Inputs** (`.ao-input/.ao-select/.ao-textarea`): default · focus (ring `box-shadow accent 14%`) · disabled · erro (borda `--err`).
- **Botões:** primário (gradient accent→accent-2 do skill) · `.ao-btn-ghost` (neutro) · danger (usar tom `--err`) · loading (spinner inline) · disabled.
- **`ao-status`:** 5 variantes da §3 (+ dot pulsante para `sending`).
- **`ao-stat-card`:** variantes `--violet/--gold/--teal` (Dashboard) — cor = semântica, não decoração.
- **Tabela:** header mono uppercase · row hover (`accent-soft 14%`) · célula `.num` tabular-nums right · `.mono` para ids/keys.
- **Vazio/erro/carregando:** `ao-empty` (com CTA de próxima ação) · `ao-skel` · toast `--err`.
- **Overlays:** `ao-modal` (confirmações destrutivas: revogar/cancelar) · `ao-drawer` (detalhe cliente/licença) · `ao-toast` (feedback de ação).

## 7. Responsividade

- App Shell colapsa sidebar `< 960px` (regra do skill); content padding reduz.
- Command Dock colapsa progressivamente (⌘K ≤1320, avatar texto ≤1180, nav ≤1024, `.cmd-center` quebra ≤720) — **não reimplementar, vem do skill**.
- Tabelas densas: scroll horizontal no container `< 720px` (preferir a stacked-cards para manter o ledger legível).
- **Validar dark + light em 1440 / 1280 / 720** antes de "pronto" (regra 5 do skill — bugs de z-index/overflow só aparecem fora de 1440).

## 8. Acessibilidade

- Foco visível: ring do skill (`box-shadow accent`); nunca remover outline sem substituto.
- Contraste mínimo 4.5:1 — atenção a `--muted` sobre `--panel` em tabelas densas (validar nos dois temas).
- HTML semântico: `<nav>`, `<main>`, `<table>`/`<th scope>`, botões reais (não `div` clicável).
- Teclado: foco navegável no dock, dropdowns fecham com Esc (vem do `account-dropdown.js`).
- `prefers-reduced-motion`: desliga `aoSkel`, dot pulsante do sync, aurora e fades. **Obrigatório.**

## 9. Motion

Apenas o vocabulário do skill (`motion-and-effects.md`): `aoToastIn`, `aoModalIn`, `aoDrawerIn`, `aoSkel`, `blipPing`/`cmdPulse` (dot de `sending`). Sem motion inventado. Tudo com fallback `prefers-reduced-motion`.

## 10. Não-negociáveis para @dev (constraints do skill)

1. **Consumir o skill como está** — copiar `assets/tokens/*.css` + `assets/components/*.css` para o app e importar em `app/globals.css`; usar classes `.ao-*` / `.marketing-*` / `.cmd-*`. Tailwind só para utilitários incidentais de layout (mapear cores do Tailwind para as CSS vars do skill, sem criar paleta paralela).
2. `--font-body` / `--font-mono` — **nunca** `--font-sans`. Carregar Inter + JetBrains Mono (next/font ou o `<link>` do skill).
3. `color-mix()` é a primitiva — **proibido hex novo** em componente. Token novo segue o processo dual-theme do skill (`tokens.md` → dark + light + CHANGELOG).
4. **Sem emoji decorativo** — ícones SVG inline `currentColor`.
5. **Terminal/CLI sempre escuro** nos dois temas (página pública: card "instalar no aioson-play").
6. **Tema dual curado** — toda regra de cor tem contraparte `[data-theme="light"]`; nunca `filter:invert()`.
7. Dropdowns `z-index ≥ 200`; `.cmd-actions` filhos com `flex-shrink:0`; account menu via `.is-open` (bugs já resolvidos — não repetir).
8. Página pública: **strips são self-contained, nunca card-em-card**; divisor entre seções via `section + section` (princípios 10/11 + `page-layout.md`).
9. Valores monetários: armazenados em centavos (discovery BR-11) → exibir com `Intl.NumberFormat` (pt-BR + currency) em `--font-mono` tabular-nums.

## 11. Token ownership

Tokens e linguagem visual pertencem ao **`aioson-design-system`** (via @ux-ui). @dev **consome**, não cria. Qualquer necessidade semântica nova (ex.: um 6º tom de status) volta para @ux-ui e entra no skill pelo processo dual-theme — não nasce solta num componente.

## 12. Ponto de partida

`assets/examples/dashboard.html` do skill é copiável — base direta para o Dashboard (#2). Demais telas derivam dos componentes acima.

---
> **Stage @ux-ui:** pronto para handoff. `ui-spec.md` produzido; `design_skill` confirmado = `aioson-design-system`.
> Gate de design (project mode) já estava aprovado em `spec.md` por @architect (`gate_design: approved`).
