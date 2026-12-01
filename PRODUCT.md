# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pessoas que querem controlar despesas pessoais no momento em que acontecem. O canal principal para registrar esses lançamentos será um bot do Telegram; a interface web servirá para consultá-los e organizá-los.

## Product Purpose

Fiscal de Bolso é um gerenciador de finanças pessoais. O primeiro resultado desejado é que a pessoa registre despesas pelo Telegram e consiga encontrar, revisar e organizar esses registros na web. Critérios de sucesso quantitativos ainda não foram definidos.

## Operating Context

- **Telegram:** canal planejado para registrar despesas em conversa com o bot.
- **Web:** canal planejado para consultar e organizar os lançamentos feitos pelo bot, em computador ou celular.
- **Backend:** integra autenticação, persistência e, futuramente, o bot com a interface web.

## Capabilities and Constraints

- O monorepo já contém um frontend Vite/React com TanStack Router, backend Hono em Node.js, Better Auth, Drizzle e PostgreSQL no Neon.
- O frontend e o backend têm destinos de deploy separados: Cloudflare e Vercel, respectivamente.
- O código atual implementa a base de autenticação e uma tela inicial; o bot, o vínculo entre conta web e Telegram e as funções financeiras ainda não estão implementados.
- O recorte confirmado para o primeiro lançamento é registrar despesas pelo bot e consultar/organizar os lançamentos na web. Formato das mensagens, categorias, moeda, receitas, orçamentos, relatórios, contas compartilhadas e notificações permanecem por decidir.

## Brand Commitments

- Nome do produto: **Fiscal de Bolso**.
- A referência visual e o preset Sera/Mist estão documentados em `DESIGN.md`; decisões visuais pertencem àquele arquivo.

## Evidence on Hand

- `README.md` e o código do monorepo mostram a infraestrutura existente.
- `DESIGN.md` registra os tokens atuais e a direção visual aprovada.
- Ainda não há dados financeiros reais, depoimentos ou telas funcionais de finanças para usar como prova do produto.

## Product Principles

- Tornar o registro de despesas simples no canal em que a pessoa já conversa.
- Fazer da web um lugar claro para conferir e corrigir os lançamentos.
- Tratar valores e histórico com precisão; não sugerir que uma função planejada já está disponível.
