# lane-0-foundation.status.md
Lane: 0 — Foundation (PREREQUISITE — sequential, no parallel)
Status: code_complete (build ✓) · migrate PENDENTE (Docker daemon off)
Owner: @dev
Status line: Foundation implementada e buildando; falta só `prisma migrate dev` (Docker Desktop precisa subir).
Depends on: nothing
Blocks: ALL other lanes (A, B, C, D, Z)
§17-gated: no

## Scope
Scaffold + base que tudo consome. Fases 1–2 do `implementation-plan.md`.
- `create-next-app` (TS/Tailwind/ESLint), `lib/env.ts` (zod), `.env.example` base
- Integrar CSS do `aioson-design-system` (tokens + componentes) em `app/globals.css`; tema dual + toggle
- App Shell (dock + sidebar) + `app/login` stub
- Prisma schema: 8 entidades na ordem de migração (discovery §6) + `migrate`
- Auth single-operator (`lib/auth/*`, `middleware.ts`, rate-limit) — default-deny no grupo `(admin)`
- Settings + crypto (AES-256-GCM, `lib/services/crypto.ts`); `api/aioson/test-connection`
- `lib/services/aioson-client.ts` (skeleton + assinatura HMAC); `lib/services/stripe/client.ts` (init)

## May write
prisma/, lib/env.ts, lib/auth/*, middleware.ts, lib/services/crypto.ts, lib/services/aioson-client.ts, lib/services/stripe/client.ts, app/globals.css, app/(admin)/layout.tsx, app/login, app/(admin)/settings, api/aioson/test-connection, App Shell components

## Out of scope
Produtos, checkout, webhook, outbox, comissões, painéis de dados, docs (outras lanes).

## Must respect
shared-decisions.md (schema é fonte única aqui) · architecture.md §6.1–6.3 · ui-spec.md §10 (constraints do skill) · discovery §4 (campos exatos)

## Done criteria
App roda · `migrate` ok · login protege `(admin)` · "Testar conexão" responde · tema dual funciona · `tsc --noEmit` limpo.
Completion signal: DONE | DONE_WITH_CONCERNS | BLOCKED
