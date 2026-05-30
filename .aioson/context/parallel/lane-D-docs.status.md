# lane-D-docs.status.md
Lane: D — Documentação open-source
Status: not_started
Owner: @dev
Depends on: nothing (independente — pode rodar a qualquer momento, idealmente em paralelo)
Blocks: nothing
§17-gated: no

## Scope (Fase 9)
`docs/README.md`, `INSTALL.md`, `DEPLOY.md`, `STRIPE_SETUP.md`, `AIOSON_INTEGRATION.md` + `.env.example` final.
Explicar: instalar, configurar Stripe, gerar API key no aioson.com, sincronizar apps, testar webhooks, deploy (node-cron vs cron externo do worker).

## May write
docs/*, .env.example (coordenar a versão final com Lane 0 via shared-decisions)

## Out of scope
Qualquer código de aplicação.

## Must respect
project.context.md (Installation commands) · architecture.md §5.3 (dois wirings do worker) · discovery (variáveis de ambiente)

## Done criteria
Instalação do zero reproduzível seguindo os docs (setup-alvo < 30 min).
Completion signal: DONE | DONE_WITH_CONCERNS | BLOCKED
