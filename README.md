# Fiscal de Bolso

Monorepo com React/Vite e TanStack Router no frontend, Hono em Node.js no backend, Better Auth, Drizzle e PostgreSQL no Neon.

## Desenvolvimento

```bash
pnpm install
pnpm dev
```

Frontend: `http://localhost:3001`. Backend: `http://localhost:3000`.

Documentação da API: `http://localhost:3000/reference` (Scalar) e `http://localhost:3000/openapi.json` (OpenAPI). As rotas geradas pelo Better Auth não entram automaticamente nessa especificação.

Os arquivos `apps/server/.env`, `apps/web/.env` e `packages/db/.env` são locais e ignorados pelo Git. O backend precisa de `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGIN` e `DATABASE_URL`; o frontend precisa de `VITE_SERVER_URL`; o pacote de banco precisa de `DATABASE_URL` para os comandos Drizzle. Os esquemas `.env.schema` descrevem os valores. Use `pnpm db:generate` para gerar migrações e `pnpm db:migrate` para aplicá-las. As tabelas iniciais de autenticação já foram criadas no Neon.

## Deploy

- **Backend:** o projeto `fiscal-de-bolso-server` está vinculado à Vercel com raiz `apps/server`. `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` e `CORS_ORIGIN` estão cadastrados para produção. O Hono é exportado por `src/index.ts`.
- **Frontend:** `apps/web/.env.production` aponta para `https://fiscal-de-bolso-server.vercel.app`. Execute `pnpm deploy:web` para publicar na Cloudflare com o CLI `cf`. O Worker se chama `fiscal-de-bolso-web`.

Os endereços de produção usam os domínios padrão dos provedores. Se configurar domínios próprios, atualize `BETTER_AUTH_URL` e `CORS_ORIGIN` na Vercel e `VITE_SERVER_URL` em `apps/web/.env.production` antes dos deploys.

O bot do Telegram e as funcionalidades financeiras ainda não fazem parte deste scaffold.
