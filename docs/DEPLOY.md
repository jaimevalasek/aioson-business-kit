# Deploy

## Build e execução
```bash
npm run build
npm start            # porta 3000 (ajuste com -p)
```

## Banco de dados
- Aponte `DATABASE_URL` para o MySQL/MariaDB de produção.
- Aplique as migrations:
  ```bash
  npx prisma migrate deploy
  ```
- Use um usuário com escopo (não `root`) e um schema dedicado.

## Variáveis de ambiente obrigatórias
```env
APP_URL=https://apps.seudominio.com
DATABASE_URL=mysql://user:pass@host:3306/aioson_business_kit
APP_ENCRYPTION_KEY=...        # 32 bytes base64 (node scripts/gen-secrets.mjs)
SESSION_SECRET=...            # ≥32 chars
OPERATOR_PASSWORD_HASH=...    # argon2id da senha do operador
JOBS_TRIGGER_SECRET=...       # se usar o trigger HTTP do worker
# Stripe e Aioson podem ser configurados pela UI de Configurações (cifrados no banco)
```
Mantenha `.env` fora do versionamento. Gere os segredos com `node scripts/gen-secrets.mjs`.

## Worker de sync (outbox) — escolha **um** wiring

### A) In-process (servidor Node de longa duração / Docker)
```env
ENABLE_OUTBOX_CRON=true
OUTBOX_INTERVAL_MS=15000
```
O `instrumentation.ts` inicia um loop que drena o outbox a cada intervalo.

### B) Serverless / cron externo (ex.: Vercel Cron, cron do sistema)
Chame periodicamente:
```bash
curl -X POST https://SEU_DOMINIO/api/jobs/process-outbox \
  -H "x-jobs-secret: $JOBS_TRIGGER_SECRET"
```

## Stripe
- Configure o webhook apontando para `https://SEU_DOMINIO/api/stripe/webhook` (ver [STRIPE_SETUP.md](STRIPE_SETUP.md)).
- Garanta **HTTPS** (o Stripe exige) — use um reverse proxy (Nginx/Caddy) ou a plataforma de hospedagem.

## Aioson
- Configure `AIOSON_API_KEY` / `AIOSON_WEBHOOK_SECRET` e valide com **Testar conexão**.
- Confirme que o `aioson.com` já expõe os endpoints `/api/dev/*` (gate §17) antes de esperar o fluxo de licença ao vivo.

## Checklist de produção
- [ ] `prisma migrate deploy` aplicado
- [ ] Segredos definidos (env ou Configurações), `.env` não commitado
- [ ] Webhook do Stripe ativo e em HTTPS
- [ ] Conexão com o aioson.com testada
- [ ] Worker de outbox ligado (A ou B)
- [ ] Senha do operador trocada (não usar `admin`)
