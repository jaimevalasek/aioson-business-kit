# lane-Z-panels.status.md
Lane: Z — Painéis operacionais (CONVERGENCE — sequential, after A+B+C)
Status: not_started
Owner: @dev
Depends on: Lane A (produtos/orders) + Lane B (licenças/eventos) + Lane C (comissão no dashboard)
Blocks: nothing (última lane antes de @qa)
§17-gated: mostra dados locais (independe); KPIs de comissão dependem de C

## Scope (Fase 8)
Telas do `ui-spec.md` com dados reais + empty/loading/error:
- Dashboard (5 stat cards + eventos recentes + callout licenças `pending`)
- Clientes (tabela + drawer) · Assinaturas · Licenças (2 pills + reenviar/re-sync)
- Eventos de sync (tabs outbound/inbound + retry manual)

## May write
app/(admin)/{dashboard,customers,subscriptions,licenses,events}/*

## Out of scope
schema · serviços de A/B/C (apenas lê/consome) · docs.

## Must respect
ui-spec.md §3 (mapa status→pill), §4 (App Shell), §5 (#2,#6,#7,#8,#10) · não recriar componentes do skill

## Done criteria
Todas as telas com dados reais; eventos com erro e licenças `pending` visíveis; estados vazio/loading/erro.
Completion signal: DONE | DONE_WITH_CONCERNS | BLOCKED
