# Shared Decisions — Aioson Business Kit (orchestration)

> Contratos compartilhados entre lanes. **Toda decisão que afeta model/rota/schema é registrada AQUI antes de implementar.** Workers leem este arquivo antes de tocar contratos compartilhados.

## Fonte da verdade
- **Prisma schema** (`prisma/schema.prisma`) é criado/editado **APENAS pela Lane 0 (Foundation)**. Demais lanes **leem** os models; nunca alteram o schema. Necessidade de campo novo → registrar aqui + Lane 0 aplica.
- **Mapa `status → ao-status`** = `ui-spec.md §3`. Nenhum status inventa cor própria.
- **Dinheiro** = inteiro em centavos + `currency` ISO-4217 (discovery BR-11).
- **`aioson.com` é autoridade da licença** — `license_key`/`aioson_license_id` vêm da resposta de `license.created`.

## Ownership de arquivos/rotas (evita colisão entre lanes)
| Recurso | Dono |
|---|---|
| `prisma/schema.prisma`, `lib/env.ts`, `lib/auth/*`, `middleware.ts`, `lib/services/crypto.ts`, `lib/services/aioson-client.ts` (skeleton+assinatura), `lib/services/stripe/client.ts`, App Shell + `app/globals.css` + CSS do skill | **Lane 0** |
| `app/(admin)/products/*`, `app/(public)/apps/[slug]/*`, `api/checkout`, `lib/services/stripe/checkout.ts` | **Lane A** |
| `api/stripe/webhook`, `lib/services/stripe/webhook.ts`, `lib/services/webhook/*`, `lib/services/outbox-processor.ts`, `lib/scheduler.ts`, `api/jobs/process-outbox`, `lib/services/license-service.ts` | **Lane B** |
| `app/(admin)/commissions/*` (+ extensão read-through no aioson-client) | **Lane C** |
| `app/(admin)/{dashboard,customers,subscriptions,licenses,events}/*` | **Lane Z** |
| `docs/*`, `.env.example` | **Lane D** |

## Contrato Stripe (split p/ evitar colisão A↔B)
- `lib/services/stripe/client.ts` — init do SDK (**Lane 0**, fonte única).
- `checkout.ts` (Lane A) monta Checkout Session; `webhook.ts` (Lane B) verifica assinatura + lê raw body.

## Contrato do webhook → outbox (Lane B)
- Transação única: `INSERT webhook_events` (UNIQUE provider,event_id) + mutação + `INSERT aioson_outbound_events('pending')`. Lane A (checkout) **nunca** escreve no outbox.

## Contrato aioson-client (Lane 0 define; B/C consomem)
- Headers assinados: `X-Aioson-Api-Key`, `X-Aioson-Signature` (HMAC-SHA256 de `timestamp.body`), `X-Aioson-Timestamp`, `X-Aioson-Event-Id`. Allowlist `https` (SSRF, SEC-SBD-06).

## Gate externo §17 (bloqueante)
Endpoints do `aioson.com`: `GET /api/dev/apps`, `POST /api/dev/events`, `GET /api/dev/commission-invoices`, license server, API keys.
- **§17-independente** (pode ser construído já): scaffold, schema, auth, settings (Stripe), checkout, webhook, persistência local (order/subscription/license `pending`), painéis de dados locais, docs.
- **§17-gated** (código pode ser escrito + testado com mock; *drain* ao vivo espera §17): sync de apps (apps list), outbound license events (outbox drain), comissões ao vivo.
- Design do outbox garante: licenças acumulam em `pending` até §17; quando ativo, o worker drena. Nenhum evento perdido.

## Status: nenhum worker iniciado ainda
(Registrar aqui cada decisão cross-lane conforme as lanes executam.)
