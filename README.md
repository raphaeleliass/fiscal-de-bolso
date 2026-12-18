# Fiscal de Bolso

Monorepo com React/Vite e TanStack Router no frontend, Hono em Node.js no backend, Better Auth, Drizzle e PostgreSQL no Neon.

## Desenvolvimento

```bash
pnpm install
pnpm dev
```

Frontend: `http://localhost:3001`. Backend: `http://localhost:3000`.

Para testar pelo celular na mesma rede ou pelo Tailscale, adicione
`DEV_ORIGIN=http://100.71.172.16:3001` em `apps/server/.env` e reinicie `pnpm dev`.
Abra esse endereço no celular. Em desenvolvimento, o frontend encaminha `/api`
para `VITE_SERVER_URL` pelo proxy do Vite; mantenha esse valor como
`http://localhost:3000`. Assim, o celular não precisa acessar a porta do backend.
`DEV_ORIGIN` só é aceito em `NODE_ENV=development`. Os cookies permitem HTTP
somente nesse ambiente quando `BETTER_AUTH_URL` também usa HTTP; produção
continua exigindo cookies seguros.

Para rodar o backend em dev, instale e autentique o ngrok e mantenha
`BETTER_AUTH_URL=http://localhost:3000`. O `pnpm dev` abre um túnel HTTPS e
registra a URL no Telegram usando o token e o segredo do bot configurados
em `apps/server/.env`. Use um bot de desenvolvimento, pois esse registro
substitui o webhook anterior do mesmo bot. Ao encerrar o comando, o túnel fecha.

Documentação da API: `http://localhost:3000/reference` (Scalar) e `http://localhost:3000/openapi.json` (OpenAPI). As rotas geradas pelo Better Auth não entram automaticamente nessa especificação.

Os arquivos `apps/server/.env`, `apps/web/.env` e `packages/db/.env` são locais e ignorados pelo Git. O backend precisa de `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGIN` e `DATABASE_URL`; o frontend precisa de `VITE_SERVER_URL`; o pacote de banco precisa de `DATABASE_URL` para os comandos Drizzle. Os esquemas `.env.schema` descrevem os valores. Use `pnpm db:generate` para gerar migrações e `pnpm db:migrate` para aplicá-las. Num banco vazio, as migrações criam tudo, inclusive as tabelas do Better Auth.

## Testes

`pnpm test` roda os testes do backend com um Postgres em memória e credenciais falsas; nenhum teste acessa o Neon, o Telegram ou o Resend.

## Deploy

- **Backend:** o projeto `fiscal-de-bolso-server` está vinculado à Vercel com raiz `apps/server`. `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` e `CORS_ORIGIN` estão cadastrados para produção. O Hono é exportado por `src/index.ts`.
- **Frontend:** `apps/web/.env.production` aponta para `https://fiscal-de-bolso-server.vercel.app`. Execute `pnpm deploy:web` para publicar na Cloudflare com o CLI `cf`. O Worker se chama `fiscal-de-bolso-web`.

Os endereços de produção usam os domínios padrão dos provedores. Se configurar domínios próprios, atualize `BETTER_AUTH_URL` e `CORS_ORIGIN` na Vercel e `VITE_SERVER_URL` em `apps/web/.env.production` antes dos deploys.

## Convites, aprovação e Telegram

O cadastro exige convite. O administrador envia convites pelo dashboard; novos usuários ficam pendentes até aprovação. O vínculo com Telegram exige confirmação da pessoa no dashboard e aprovação do administrador. O bot registra despesas em reais por texto e pede confirmação antes de salvar uma despesa por voz.

Para habilitar os convites, verifique `fdb.raphaelelias.dev` no Resend e adicione ao DNS os registros que o Resend mostrar. Configure no backend `RESEND_API_KEY` e `EMAIL_FROM=convites@fdb.raphaelelias.dev`. O endereço de envio não precisa ser uma caixa de entrada.

O convite de acesso usa o token próprio do aplicativo e o cadastro do Better Auth; o plugin de convites do Better Auth é específico para organizações. A redefinição de senha usa os tokens e endpoints nativos do Better Auth, com o Resend no callback de envio. Na tela de login, use **Esqueci minha senha**; o link expira em uma hora e a troca revoga as sessões existentes.

Depois de aplicar as migrações, envie o primeiro convite de administrador com `pnpm --filter server bootstrap:admin raphaeleliass@outlook.com`. O comando só funciona antes de existir um administrador. Não há promoção a administrador pela API pública.

Para o bot, configure `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` e um `TELEGRAM_WEBHOOK_SECRET` aleatório no backend. Depois do deploy HTTPS, registre o webhook com `pnpm --filter server telegram:webhook`. O endpoint é `/api/telegram/webhook`.

Defina `GEMINI_API_KEY` em `apps/server/.env` para sugerir uma categoria por
texto e interpretar uma despesa por áudio. Teste com `12,50 Café` ou uma
mensagem de voz de até 10 segundos. Áudios geram um rascunho que expira em 15
minutos. A confirmação exige a migração da tabela `expense_draft`. Se a
classificação por texto estiver indisponível, a despesa fica sem categoria.

Aplique as migrações **antes** de cada deploy do backend. O login depende da tabela `rate_limit`, e os formulários públicos, da `request_limit`.
