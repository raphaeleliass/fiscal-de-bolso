# Fiscal de Bolso

<img src="apps/web/public/fiscal-de-bolso-logo-192.png" alt="Símbolo do Fiscal de Bolso" width="80" height="80" />

Registre suas despesas pelo Telegram e acompanhe seus gastos em um painel web, pelo celular ou computador.

**[Acessar o Fiscal de Bolso](https://fdb.raphaelelias.dev)** · [Bot do Telegram](https://t.me/FiscalDeBolsoBot)

O aplicativo está em desenvolvimento e funciona com acesso por convite. É possível solicitar acesso pela lista de espera do site.

## Como funciona

1. Envie uma mensagem como `12,50 Café` ao bot do Telegram ou grave um áudio de até 10 segundos.
2. Confira o valor, a descrição e a categoria sugerida. Confirme, ajuste a categoria ou cancele o lançamento.
3. Acompanhe os gastos no painel web, com totais mensais, distribuição por categoria e histórico de despesas.

Os rascunhos expiram em 15 minutos. As despesas confirmadas ficam disponíveis no painel, onde podem ser pesquisadas, filtradas, editadas ou excluídas.

## Funcionalidades

- Registro de gastos por texto e áudio no Telegram.
- Interpretação de mensagens de voz e sugestão de categorias com Google Gemini.
- Organização das despesas com filtros, pesquisa e resumo mensal.
- Cadastro por convite, aprovação de contas e vínculo seguro com o Telegram.
- Lista de espera e recuperação de senha por e-mail.

## Tecnologias

| Camada         | Tecnologias                                                            |
| -------------- | ---------------------------------------------------------------------- |
| Web            | React, Vite, TanStack Router, TanStack Query, Tailwind CSS e shadcn/ui |
| API            | Node.js, TypeScript, Hono, Zod, OpenAPI e Scalar                       |
| Autenticação   | Better Auth                                                            |
| Banco          | PostgreSQL (Neon) e Drizzle ORM                                        |
| Integrações    | Telegram (grammY), Google Gemini e Resend                              |
| Infraestrutura | Cloudflare Workers e Vercel                                            |
| Ferramentas    | pnpm, Turborepo, Biome, Varlock e PGlite                               |

O frontend e o bot se comunicam com a mesma API. Os valores são armazenados em centavos inteiros, as confirmações de despesas são idempotentes e os limites de requisições são persistidos no banco de dados.

## Estrutura do projeto

```text
apps/
  web/       Interface web e painel de despesas
  server/    API, bot do Telegram e serviços de negócio
packages/
  auth/      Autenticação e controle de acesso
  db/        Conexão, schemas e migrações
  config/    Configurações TypeScript compartilhadas
  ui/        Componentes de interface
```

## Desenvolvimento local

### 1. Instalação

Requer Node.js 24, pnpm 11.6.0 e um banco PostgreSQL de desenvolvimento.

```bash
git clone https://github.com/raphaeleliass/fiscal-de-bolso.git
cd fiscal-de-bolso
pnpm install
```

### 2. Variáveis de ambiente

Crie os arquivos `.env` abaixo. Consulte os arquivos `.env.schema` para conhecer todos os valores aceitos.

**`apps/server/.env`**

```dotenv
NODE_ENV=development
BETTER_AUTH_SECRET=<segredo-aleatorio-com-pelo-menos-32-caracteres>
BETTER_AUTH_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3001
DATABASE_URL=<url-do-postgresql>
```

**`apps/web/.env`**

```dotenv
VITE_SERVER_URL=http://localhost:3000
```

**`packages/db/.env`**

```dotenv
DATABASE_URL=<url-do-postgresql>
```

Use o mesmo banco de desenvolvimento nos dois workspaces que acessam o PostgreSQL. Para habilitar as integrações, configure também as variáveis do backend.

| Variáveis                                                                | Finalidade                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `RESEND_API_KEY`, `EMAIL_FROM`                                           | Convites, recuperação de senha e lista de espera                         |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | Bot e autenticação do webhook. O segredo deve ter ao menos 32 caracteres |
| `GEMINI_API_KEY`                                                         | Áudio e sugestão de categorias                                           |
| `DEV_ORIGIN`                                                             | Origem adicional para desenvolvimento pela rede local                    |

O frontend aceita `VITE_TELEGRAM_BOT_USERNAME` (sem `@`) para mostrar o link do bot.

### 3. Banco e primeiro acesso

```bash
pnpm db:migrate
pnpm --filter server bootstrap:admin admin@example.com
```

O segundo comando exige Resend configurado com um domínio de envio verificado. Ele envia o convite inicial e funciona enquanto não houver um administrador.

### 4. Executar o projeto

Abra dois terminais para iniciar a interface e a API.

```bash
pnpm dev:web
```

```bash
pnpm --filter server exec tsx watch src/dev.ts
```

- [Interface web](http://localhost:3001)
- [API](http://localhost:3000)
- [Documentação da API](http://localhost:3000/reference)
- [Especificação OpenAPI](http://localhost:3000/openapi.json)

Para testar o Telegram, configure as credenciais de um bot exclusivo de desenvolvimento, instale e autentique o ngrok e execute `pnpm dev`. O comando abre um túnel HTTPS e registra o webhook automaticamente, substituindo o webhook anterior daquele bot.

## Testes e qualidade

```bash
pnpm test                 # Testes de autenticação e backend
pnpm check-types          # Verificação de tipos
pnpm build                # Build dos aplicativos
pnpm exec biome check .   # Lint e formatação
```

Os testes do backend executam as migrações reais em um PostgreSQL em memória (PGlite), com os serviços externos simulados.

## Deploy

| Serviço  | Ambiente de produção                               |
| -------- | -------------------------------------------------- |
| Frontend | [Cloudflare Workers](https://fdb.raphaelelias.dev) |
| Backend  | [Vercel](https://api-fdb.raphaelelias.dev)         |
| Banco    | Neon PostgreSQL                                    |

1. Configure as variáveis de produção e execute `pnpm db:migrate` antes de publicar a API.
2. Publique o backend na Vercel, usando `apps/server` como diretório raiz.
3. Configure `BETTER_AUTH_URL` com a URL pública da API e `CORS_ORIGIN` com a URL do frontend. Use HTTPS e domínios do mesmo site.
4. Configure `VITE_SERVER_URL` com a URL da API e execute `pnpm deploy:web`. O deploy usa o CLI `cf` e o arquivo `apps/web/cloudflare.config.ts`.
5. Registre o webhook de produção com `pnpm --filter server telegram:webhook`.
