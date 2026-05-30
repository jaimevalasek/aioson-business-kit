# Aioson Business Kit

> Seller Kit for AIOSON Apps — venda seus apps do ecossistema AIOSON no próprio domínio.

App open-source que o desenvolvedor instala no próprio domínio para **listar, vender e licenciar**
seus apps publicados no `aioson.com`, recebendo no **Stripe próprio** e sincronizando licenças,
eventos e comissões com a Aioson — **sem repasse financeiro** (a Aioson cobra apenas a comissão de 10%).

```txt
Cliente compra em /apps/{slug}  →  Stripe do dev recebe  →  webhook (idempotente)
   →  evento assinado ao aioson.com  →  licença criada/renovada  →  ativação no aioson-play
   →  aioson.com apura a comissão de 10%  →  você paga pelo painel
```

## Stack
- **Next.js 15** (App Router, TypeScript) + React 19
- **Prisma** + **MySQL 8 / MariaDB**
- **Stripe** (conta do próprio dev)
- **Tailwind CSS** + design system `aioson-design-system`
- Auth single-operator (sessão local, sem multiusuário)

## Quickstart (dev)

```bash
# 1. Dependências
npm install

# 2. Ambiente + segredos
cp .env.example .env
node scripts/gen-secrets.mjs          # gera chaves e a senha do operador (default: "admin")

# 3. Banco (Docker)
docker compose up -d --wait
npx prisma migrate dev                # cria as tabelas
node scripts/seed.mjs                 # (opcional) produto de exemplo

# 4. Rodar
npm run dev                           # http://localhost:3000  (login: senha "admin")
```

## Documentação
- [`docs/INSTALL.md`](docs/INSTALL.md) — instalação passo a passo
- [`docs/STRIPE_SETUP.md`](docs/STRIPE_SETUP.md) — configurar Stripe e webhook
- [`docs/AIOSON_INTEGRATION.md`](docs/AIOSON_INTEGRATION.md) — integração com o `aioson.com`
- [`docs/DEPLOY.md`](docs/DEPLOY.md) — deploy em produção + worker de sync

## Dependência externa (importante)
O fluxo de **licença e comissão** depende do `aioson.com` expor: license server, API keys de dev,
`POST /api/dev/events`, `GET /api/dev/apps` e `GET /api/dev/commission-invoices`. Enquanto isso não
existe, o restante (catálogo, página de venda, checkout, webhook) funciona normalmente — os eventos
de licença ficam na fila (`pending`) e são drenados automaticamente quando a Aioson estiver pronta.

## Licença
Open-source. Veja [`LICENSE`](LICENSE).
