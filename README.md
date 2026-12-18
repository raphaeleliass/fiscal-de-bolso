<p align="center">
  <img src="apps/web/public/fiscal-de-bolso-logo-192.png" alt="Símbolo do Fiscal de Bolso" width="80" height="80" />
</p>

<h1 align="center">Fiscal de Bolso</h1>

<p align="center">Controle de despesas pessoais integrado ao Telegram.</p>

O Fiscal de Bolso é uma aplicação full stack que simplifica o registro de despesas do dia a dia. A pessoa informa o gasto por texto ou áudio em uma conversa com o bot do Telegram, confirma o lançamento e acompanha suas despesas em um painel web.

O projeto está em desenvolvimento, com acesso por convite e lista de espera.

## Funcionalidades

- Registro de despesas pelo Telegram, com confirmação antes de salvar.
- Interpretação de mensagens de voz de até 10 segundos e sugestão de categorias com Google Gemini.
- Painel web responsivo para consultar, pesquisar, filtrar, categorizar, editar e excluir despesas.
- Acompanhamento mensal dos gastos e distribuição por categoria.
- Cadastro por convite, aprovação de contas e vínculo seguro com o Telegram.
- Lista de espera com remoção voluntária por link enviado por e-mail.
- Recuperação de senha e revogação das sessões anteriores após a redefinição.

## Como funciona

```mermaid
flowchart LR
    U[Usuário] --> T[Bot do Telegram]
    U --> W[Painel web]
    T --> A[API Hono]
    W --> A
    A --> G[Google Gemini]
    A --> D[(PostgreSQL)]
    A --> E[Resend]
```

O bot recebe, por exemplo, a mensagem `12,50 Café` e prepara um rascunho com valor, descrição e categoria. O usuário pode alterar a categoria, confirmar ou cancelar. Os rascunhos expiram em 15 minutos e as despesas confirmadas ficam disponíveis no painel web.

### Decisões técnicas

- Valores monetários são armazenados em centavos inteiros para preservar a precisão dos lançamentos.
- A confirmação de uma despesa do Telegram é idempotente, evitando duplicatas quando uma interação é reenviada.
- Os limites de requisições e de tentativas de autenticação são persistidos no banco, permitindo seu funcionamento entre instâncias serverless.
- O envio de e-mails é processado em segundo plano e a API limita os dados retornados ao cliente.
- Os testes de integração executam migrações reais em um PostgreSQL em memória, com serviços externos simulados.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | React, Vite, TanStack Router, TanStack Query, Tailwind CSS, shadcn/ui |
| Backend | Node.js, TypeScript, Hono, Zod, OpenAPI, Scalar |
| Autenticação | Better Auth |
| Banco de dados | PostgreSQL (Neon), Drizzle ORM |
| Integrações | Telegram Bot API (grammY), Google Gemini, Resend |
| Ferramentas | pnpm, Turborepo, Biome, Varlock, PGlite |
| Hospedagem | Cloudflare Workers (frontend), Vercel (backend) |

## Estrutura do repositório

```text
apps/
  web/        Interface web e painel de despesas
  server/     API HTTP, bot do Telegram e serviços de negócio
packages/
  auth/       Configuração e regras de autenticação
  db/         Schemas, conexão e migrações do banco
  config/     Configurações TypeScript compartilhadas
  ui/         Componentes de interface reutilizáveis
```

## Desenvolvimento local

### Pré-requisitos

- Node.js 24 e pnpm 11.6.0.
- Uma conexão PostgreSQL no Neon destinada ao desenvolvimento.
- Conta no Resend para os fluxos de convite e recuperação de senha.
- Bot de desenvolvimento do Telegram, chave do Gemini e ngrok para testar a integração do bot.

### 1. Instalar e configurar

```bash
git clone https://github.com/raphaeleliass/fiscal-de-bolso.git
cd fiscal-de-bolso
pnpm install
```

Crie os arquivos locais abaixo. Os schemas `.env.schema` de cada workspace definem as variáveis disponíveis.

`apps/server/.env`

```dotenv
NODE_ENV=development
BETTER_AUTH_SECRET=<segredo-aleatorio-com-pelo-menos-32-caracteres>
BETTER_AUTH_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3001
DATABASE_URL=<url-de-conexao-do-neon>
```

`apps/web/.env`

```dotenv
VITE_SERVER_URL=http://localhost:3000
```

`packages/db/.env`

```dotenv
DATABASE_URL=<url-de-conexao-do-neon>
```

Use o mesmo banco de desenvolvimento no backend e no pacote de banco. Para habilitar integrações, configure as variáveis opcionais no backend.

| Variável | Finalidade |
| --- | --- |
| `RESEND_API_KEY`, `EMAIL_FROM` | Envio de convites, redefinição de senha e links de remoção da lista de espera |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | Identificação do bot e autenticação do webhook |
| `GEMINI_API_KEY` | Interpretação de áudio e sugestão de categorias |
| `DEV_ORIGIN` | Origem adicional permitida para testes pela rede local |

O frontend também aceita `VITE_TELEGRAM_BOT_USERNAME`, sem `@`, para exibir um link para o bot. Os arquivos `.env` locais são ignorados pelo Git.

### 2. Preparar o banco

```bash
pnpm db:migrate
```

As migrações criam as tabelas do Better Auth e do aplicativo, inclusive em um banco vazio. Para criar o primeiro administrador, configure o Resend com um domínio de envio verificado e execute:

```bash
pnpm --filter server bootstrap:admin admin@example.com
```

O comando envia um convite inicial e só funciona antes de existir um administrador.

### 3. Executar

Para desenvolver a interface e a API sem ngrok, abra dois terminais:

```bash
pnpm dev:web
```

```bash
pnpm --filter server exec tsx watch src/dev.ts
```

| Serviço | Endereço local |
| --- | --- |
| Frontend | [localhost:3001](http://localhost:3001) |
| API | [localhost:3000](http://localhost:3000) |
| Documentação da API | [localhost:3000/reference](http://localhost:3000/reference) |
| Especificação OpenAPI | [localhost:3000/openapi.json](http://localhost:3000/openapi.json) |

Para desenvolver com o bot, instale e autentique o ngrok, configure as variáveis do Telegram e execute `pnpm dev`. O comando abre um túnel HTTPS e registra automaticamente o webhook. Utilize um bot exclusivo para desenvolvimento, pois o registro substitui o webhook anterior do mesmo bot.

O Vite encaminha as chamadas `/api` ao backend durante o desenvolvimento. Para acessar o aplicativo de outro dispositivo na mesma rede, configure `DEV_ORIGIN` com a origem de acesso ao frontend.

## Testes e qualidade

```bash
pnpm test           # Testes de autenticação e backend
pnpm check-types    # Verificação de tipos dos workspaces
pnpm build          # Build dos aplicativos
pnpm exec biome check .
```

Os testes do backend utilizam PGlite, credenciais fictícias e respostas simuladas dos serviços externos. Nenhum teste utiliza o banco de produção nem envia mensagens ou e-mails reais.

## Deploy

O frontend é publicado no Cloudflare Workers e o backend na Vercel, com PostgreSQL no Neon.

1. Configure os ambientes de produção e aplique `pnpm db:migrate` antes do deploy do backend.
2. Publique o backend na Vercel com `apps/server` como diretório raiz.
3. Configure `VITE_SERVER_URL` com a URL pública da API e execute `pnpm deploy:web` para publicar o frontend pelo CLI `cf`.
4. Configure `CORS_ORIGIN` e `BETTER_AUTH_URL` com os endereços públicos correspondentes. Em produção, utilize HTTPS.
5. Com as credenciais do bot configuradas, registre o webhook de produção com `pnpm --filter server telegram:webhook`.

O deploy do frontend utiliza o arquivo `apps/web/cloudflare.config.ts`. As tabelas `rate_limit` e `request_limit` precisam existir antes da publicação do backend.
