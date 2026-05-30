# Instalação

## Pré-requisitos
- **Node.js 20+** (testado em 22/23)
- **Docker** + Docker Compose (para o MySQL local) — ou um MySQL/MariaDB próprio
- Conta no **Stripe** (modo teste serve)
- Conta de desenvolvedor no **aioson.com** com API key (para o fluxo de licença)

## Passo a passo

### 1. Dependências
```bash
npm install
```

### 2. Variáveis de ambiente
```bash
cp .env.example .env
```
Gere as chaves locais (criptografia, sessão, senha do operador):
```bash
node scripts/gen-secrets.mjs
# Senha customizada: OPERATOR_PASSWORD="minhasenha" node scripts/gen-secrets.mjs
```
Isso preenche `APP_ENCRYPTION_KEY`, `SESSION_SECRET`, `JOBS_TRIGGER_SECRET` e `OPERATOR_PASSWORD_HASH`
(senha default: `admin`).

### 3. Banco de dados
Com Docker:
```bash
docker compose up -d --wait        # sobe o MySQL 8 em localhost:3306
npx prisma migrate dev             # cria as 8 tabelas
```
Sem Docker: aponte `DATABASE_URL` no `.env` para o seu MySQL/MariaDB e rode `npx prisma migrate deploy`.

> O `DATABASE_URL` de dev usa o usuário `root` para o Prisma poder criar o *shadow database* do `migrate dev`.
> Em produção, use um usuário com escopo e `npx prisma migrate deploy`.

### 4. (Opcional) Seed
```bash
node scripts/seed.mjs              # cria um produto publicado de exemplo (App Demo)
```

### 5. Rodar
```bash
npm run dev                        # http://localhost:3000
```
Acesse `/login` e entre com a senha do operador (`admin` por default).

## Próximos passos
- [Configurar Stripe](STRIPE_SETUP.md)
- [Integração com o aioson.com](AIOSON_INTEGRATION.md)
- [Deploy](DEPLOY.md)
