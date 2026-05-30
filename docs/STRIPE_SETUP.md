# Configuração do Stripe

O Business Kit usa **a conta Stripe do próprio dev** — você recebe direto, sem repasse.

## 1. Chaves da API
No [dashboard do Stripe](https://dashboard.stripe.com/apikeys) (modo teste para começar):
- `STRIPE_SECRET_KEY` — chave secreta (`sk_test_...`)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — chave publicável (`pk_test_...`)

Configure-as em **Configurações** no painel (recomendado — ficam cifradas no banco) ou no `.env`.

## 2. Webhook
Crie um endpoint em **Developers → Webhooks → Add endpoint**:

- **URL:** `https://SEU_DOMINIO/api/stripe/webhook` (em dev, use a [Stripe CLI](https://stripe.com/docs/stripe-cli))
- **Eventos a escutar:**
  ```
  checkout.session.completed
  invoice.paid
  invoice.payment_failed
  customer.subscription.deleted
  charge.refunded
  ```
- Copie o **Signing secret** (`whsec_...`) para `STRIPE_WEBHOOK_SECRET` (em Configurações ou `.env`).

### Testar localmente com a Stripe CLI
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
# use o whsec_ exibido como STRIPE_WEBHOOK_SECRET
stripe trigger checkout.session.completed
```

## 3. Como funciona
- O checkout é criado em `POST /api/checkout` (modo `payment` para compra única, `subscription` para mensal/anual).
- O webhook lê o **raw body**, valida a assinatura e processa o evento de forma **idempotente**
  (`UNIQUE(provider, event_id)` + mutação na mesma transação). Eventos duplicados são ignorados.
- Cada pagamento cria `order`/`subscription` + uma `license` em estado `pending`, e enfileira o
  evento de licença para o `aioson.com` (ver [AIOSON_INTEGRATION.md](AIOSON_INTEGRATION.md)).

## Segurança
- `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` **nunca** vão ao frontend.
- Quando armazenados no banco (via Configurações), ficam **cifrados** (AES-256-GCM).
- Apenas `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` é exposto ao cliente.
