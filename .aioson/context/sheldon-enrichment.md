---
prd: prd.md
rounds: 1
last_enrichment: 2026-05-29
plan_path: null
sizing_score: 6
sizing_decision: "Path A — in-place + Delivery plan"
---

# Sheldon Enrichment Log — Aioson Business Kit

## Round 1 — 2026-05-29

### Sources used
- `plans/plano-implementacao-aioson-business-kit.md` (base da PRD, via @product)
- Web (salvas em `researchs/`):
  - Stripe Connect vs. comissão auto-reportada → `has-alternatives`
  - Idempotência/assinatura de webhook Stripe → `confirmed`
  - Prisma + MariaDB → `confirmed` (caveat JSON, Prisma ≥6.17)

### Improvements applied (usuário selecionou "todas")
- 🔴 Críticos: contrato de idempotência do webhook; estratégia de sync assíncrono; §17 como Fase 0 (gate); fonte de verdade da license key (encaminhado a @analyst).
- 🟡 Importantes: auth do painel (default proposto, ratificar @architect); fluxo de reembolso/chargeback; máquina de estados de assinatura; segredos em repouso (elevado should→must).
- 🟢 Refinamentos: empty states (→@ux-ui); pin Prisma ≥6.17; nota de moeda/multi-currency.

### Improvements discarded
- Nenhum (usuário selecionou todas).

### Sizing
- Score **6** (limítrofe com 7). Decisão: **Path A** (in-place + `## Delivery plan`).
- Plano faseado externo (`.aioson/plans/`) **adiado**: respeita a propriedade de `## Fases de Entrega` (@pm) e a regra "discovery antes de arquitetura" (@analyst primeiro).

### Sections touched in prd.md
- Adicionadas (atribuídas `_(sheldon)_`): Requisitos técnicos adicionais; Critérios adicionais (CA-S01..05); Encaminhamentos; `## Delivery plan`; `## Decisões Registradas` (DR-01..06); `## Reference sources (sheldon)`.
- Intocadas: Objetivo, Problema, Usuários e Personas (propriedade @product).
