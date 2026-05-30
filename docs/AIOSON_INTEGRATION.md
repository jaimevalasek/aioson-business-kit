# Integração com o aioson.com

O `aioson.com` é a **autoridade central** de apps, licenças e comissões. O Business Kit:
- lista seus apps publicados (`GET /api/dev/apps`),
- envia eventos de licença assinados (`POST /api/dev/events`),
- consulta a comissão de 10% (`GET /api/dev/commission-invoices[/current]`).

## Dependência (gate §17)
O fluxo completo de licença/comissão só funciona quando o `aioson.com` já expõe:
```
- license server
- API keys de dev
- POST /api/dev/events
- GET  /api/dev/apps
- GET  /api/dev/commission-invoices
```
Até lá, o Business Kit funciona como loja (catálogo, página de venda, checkout, webhook); os eventos
de licença ficam em `pending` no **outbox** e são drenados automaticamente quando a API estiver disponível.

## Configuração
1. Crie a conta no `aioson.com`, ative o modo Developer e aceite os termos de comissão.
2. Gere a **API key** de dev.
3. Em **Configurações** do painel (ou no `.env`):
   - `AIOSON_API_URL` (default `https://aioson.com`)
   - `AIOSON_API_KEY`
   - `AIOSON_WEBHOOK_SECRET` (usado para assinar os eventos)
4. Clique em **Testar conexão** — deve listar seus apps publicados.

## Assinatura dos eventos
Cada requisição ao `aioson.com` leva os headers:
```
X-Aioson-Api-Key
X-Aioson-Signature     HMAC-SHA256 de  `${timestamp}.${body}`  com AIOSON_WEBHOOK_SECRET
X-Aioson-Timestamp
X-Aioson-Event-Id      id estável (idempotência no lado do aioson.com)
```
A URL é restrita a **https** (proteção SSRF), exceto `localhost` em dev.

## Eventos enviados (outbox)
| Gatilho (Stripe) | Evento(s) → aioson.com |
|---|---|
| compra única paga | `payment.paid`, `license.created` |
| assinatura criada | `subscription.created`, `license.created` |
| assinatura renovada | `license.renewed` |
| falha de pagamento | `license.past_due` |
| assinatura cancelada | `license.cancelled` |
| reembolso | `payment.refunded` |

## Fonte de verdade da licença
O **`aioson.com` emite a `license_key`**. A licença nasce `pending`; quando o evento `license.created`
é sincronizado, a resposta preenche `aioson_license_id` + `license_key` e a licença vira `active`.

## Worker de sync (outbox)
Eventos falhos ficam em `failed` com **backoff exponencial** e **retry manual** (tela *Eventos de sync*) —
nenhum evento é perdido. Ver [DEPLOY.md](DEPLOY.md) para ligar o worker em produção.
