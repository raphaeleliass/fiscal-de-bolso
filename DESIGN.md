---

name: Fiscal de Bolso
description: Interface de finanças pessoais com a precisão visual do preset Sera Mist.
colors:
light-background: "oklch(1 0 0)"
light-foreground: "oklch(0.148 0.004 228.8)"
light-card: "oklch(1 0 0)"
light-primary: "oklch(0.218 0.008 223.9)"
light-primary-foreground: "oklch(0.987 0.002 197.1)"
light-secondary: "oklch(0.963 0.002 197.1)"
light-muted-foreground: "oklch(0.56 0.021 213.5)"
light-border: "oklch(0.925 0.005 214.3)"
light-ring: "oklch(0.723 0.014 214.4)"
dark-background: "oklch(0.148 0.004 228.8)"
dark-foreground: "oklch(0.987 0.002 197.1)"
dark-card: "oklch(0.218 0.008 223.9)"
dark-primary: "oklch(0.925 0.005 214.3)"
dark-primary-foreground: "oklch(0.218 0.008 223.9)"
dark-secondary: "oklch(0.275 0.011 216.9)"
dark-muted-foreground: "oklch(0.723 0.014 214.4)"
dark-border: "oklch(1 0 0 / 10%)"
dark-ring: "oklch(0.56 0.021 213.5)"
chart-1: "oklch(0.872 0.007 219.6)"
chart-2: "oklch(0.56 0.021 213.5)"
chart-3: "oklch(0.45 0.017 213.2)"
chart-4: "oklch(0.378 0.015 216)"
chart-5: "oklch(0.275 0.011 216.9)"
typography:
body:
fontFamily: "Geist Mono Variable, monospace"
fontSize: "1rem"
heading:
fontFamily: "JetBrains Mono Variable, monospace"
fontSize: "0.875rem"
fontWeight: 500
button-label:
fontFamily: "Geist Mono Variable, monospace"
fontSize: "0.75rem"
fontWeight: 600
letterSpacing: "0.1em"
rounded:
component: "0"
base-token: "0.625rem"
spacing:
compact: "0.5rem"
regular: "1rem"
panel: "1.5rem"
components:
button-primary:
backgroundColor: "{colors.dark-primary}"
textColor: "{colors.dark-primary-foreground}"
typography: "{typography.button-label}"
rounded: "{rounded.component}"
height: "2.5rem"
padding: "0 1.5rem"
button-outline:
backgroundColor: "transparent"
textColor: "{colors.dark-foreground}"
typography: "{typography.button-label}"
rounded: "{rounded.component}"
height: "2.5rem"
padding: "0 1.5rem"
card:
backgroundColor: "{colors.dark-card}"
textColor: "{colors.dark-foreground}"
rounded: "{rounded.component}"
padding: "1rem"
input:
backgroundColor: "transparent"
textColor: "{colors.dark-foreground}"
rounded: "{rounded.component}"
height: "2rem"
padding: "0 0.625rem"
---

# Design System: Fiscal de Bolso

## Overview

**Creative North Star: "Livro-caixa de precisão".** A interface deve permitir consultar valores e agir com clareza, como uma ferramenta financeira confiável. O preset shadcn `b3L1sXtgvo` define o estilo Sera, a paleta Mist, ícones Remix, Geist Mono no corpo e JetBrains Mono em títulos. A referência anexada fixa a expressão preferida: fundo quase preto, painéis carvão, limites discretos, texto claro e controles compactos. A opção de tema claro continua disponível no código.

Este documento separa três níveis de evidência: os tokens em `packages/ui/src/styles/globals.css` são implementados; o botão em `apps/web/src/components/ui/button.tsx` é Sera implementado; o arranjo de painéis, campos e gráficos da imagem é direção visual. O aplicativo atual ainda é um scaffold com autenticação e uma página inicial simples. Saldo, receitas, despesas, categorias, histórico, integração visual com Telegram e gráficos financeiros são contextos de aplicação futura, não telas existentes.

**Key Characteristics:**

- Superfícies planas em camadas de cinza frio, com alto contraste para valores e ações.
- Texto monoespaçado, títulos curtos em caixa alta e ritmo compacto sem sacrificar leitura.
- Geometria retangular com bordas finas; estados reconhecíveis por texto, forma e foco.

## Colors

Os valores normativos estão no frontmatter e em `:root`/`.dark` do CSS compartilhado. Use as variáveis semânticas (`--background`, `--foreground`, `--card`, `--border`, `--primary`), para que os dois temas continuem coerentes.

### Primary

- **Claro de ação:** `dark-primary` para a ação principal em fundo escuro; texto `dark-primary-foreground`. No tema claro, os papéis são `light-primary` e `light-primary-foreground`.

### Neutral

- **Noite Mist:** `dark-background` para o plano de fundo e `dark-card` para painéis. A imagem usa contraste tonal, sem brilho ou gradientes.
- **Texto de leitura:** `dark-foreground` para saldos, títulos e decisões; `dark-muted-foreground` para descrições, legendas e metadados.
- **Separação discreta:** `dark-border` para contornos e divisórias. No tema claro, use `light-background`, `light-card`, `light-foreground` e `light-border` com os mesmos papéis.
- **Gráficos frios:** `chart-1` a `chart-5` são uma escala cinza azulada já definida nos dois temas. Em visualizações financeiras futuras, cor sozinha não deve distinguir séries ou sinalizar receita/despesa.

**The Contrast Before Color Rule.** O valor financeiro principal e a ação prioritária recebem o maior contraste; categorias e dados auxiliares recuam para tons secundários. Não introduza cores de saldo positivo ou negativo sem definir também texto, ícone ou sinal explícito.

## Typography

**Body Font:** Geist Mono Variable, com fallback `monospace`; é o `--font-sans` implementado. **Heading Font:** JetBrains Mono Variable, com fallback `monospace`; está disponível como `--font-heading`. O uso desse token nos títulos ainda depende dos componentes consumidores. O contraste entre as duas famílias deve produzir hierarquia por tamanho, peso e espaçamento, não por uma terceira fonte.

### Hierarchy

- **Títulos de área:** JetBrains Mono, curtos, preferencialmente em caixa alta como na imagem. O componente `CardTitle` compartilhado usa `text-sm` e peso médio; a transformação para caixa alta ainda não é global.
- **Texto de leitura:** Geist Mono. O corpo herda o tamanho padrão do navegador; listas densas podem usar `text-xs` ou `text-sm` já presentes nos componentes. Em blocos explicativos, preserve linhas confortáveis e quebras naturais.
- **Rótulos de ação Sera:** `0.75rem`, peso 600, `0.1em` de espaçamento e caixa alta no botão local. Rótulos de campo e valores monetários não devem herdar caixa alta automaticamente.
- **Dados financeiros:** use algarismos alinhados e unidades visíveis; separe valor, moeda e período por hierarquia textual. Isso é direção para telas futuras.

**The Numeric Scan Rule.** Saldos e transações devem alinhar números pela coluna decimal quando houver tabelas ou comparações; descrições longas não podem deslocar a leitura dos valores.

## Layout

O código atual tem uma barra superior simples e conteúdo central com largura máxima de `48rem`; ainda não há grid financeiro nem layout da imagem implementado. A imagem mostra módulos independentes com margens amplas entre grupos e controles internamente densos. Reaplique a cadência com passos observados de `0.5rem`, `1rem` e `1.5rem`, ajustando a largura pelo conteúdo real.

Para telas futuras: no desktop, coloque resumo, lançamentos e análises em regiões legíveis sem comprimir números; no celular, empilhe as mesmas prioridades, preserve áreas de toque e permita rolagem horizontal em tabelas que não possam ser resumidas. O bot do Telegram é outro canal de interação, não uma réplica pixel a pixel da web. Defina breakpoints e uma grade somente quando houver uma tela para medir.

## Elevation & Depth

**Flat by default.** O sistema atual usa diferenças de tom, borda e `ring` para separar superfícies. Os componentes examinados não estabelecem uma escala de sombras. A referência reforça painéis planos: evite sombras decorativas e use foco visível para interação, nunca como camada permanente.

## Shapes

O token global `--radius` vale `0.625rem`, mas os botões Sera e os componentes compartilhados examinados usam `rounded-none`. A silhueta efetiva é retangular. Use cantos retos em cartões, campos, botões e grupos de controles, com bordas de 1 px quando a separação tonal não bastar. O token de raio permanece registrado porque existe no CSS; ele não autoriza arredondar os componentes desta direção.

## Components

### Buttons

- **Sera implementado em `apps/web`:** botão local com altura padrão de `2.5rem`, padding horizontal de `1.5rem`, texto compacto em caixa alta e variantes primary, secondary, outline, ghost, destructive e link. Hover e foco estão definidos na própria variante; foco usa `focus-visible:ring-2`.
- **Componente compartilhado anterior em `packages/ui`:** botão usado pelas telas atuais, altura padrão de `2rem`, texto sem a caixa alta Sera e foco `ring-1`. Ele ainda não foi convertido para o estilo Sera; a paleta Mist já vem do CSS compartilhado.
- **Direção da imagem:** ações primárias claras sobre o painel escuro; secundárias tonais; outline com borda; ghost reservado a ações de menor peso. Ícones Remix são a escolha do preset para novos componentes, embora telas legadas ainda importem Lucide.

### Cards / Containers

- **Implementado:** `Card` compartilhado com `bg-card`, texto `card-foreground`, `ring-1`, cantos retos, espaçamento interno padrão de `1rem` e variante pequena de `0.75rem`.
- **Direção:** painéis de saldo, categorias e análises devem usar o mesmo contraste tonal e deixar claro o título, o período e a ação disponível. Não transformar cartões em mosaico decorativo.

### Inputs / Fields

- **Implementado:** `Input` compartilhado com altura de `2rem`, borda semântica, fundo transparente e foco com borda/anel. Erro usa `aria-invalid`; desabilitado reduz interação e contraste.
- **Direção:** valores monetários precisam de moeda, formato e mensagem de erro legíveis. Em celular, o campo pode ganhar altura de toque maior sem perder a linguagem retangular.

### Navigation

- **Implementado:** header com links Home e Dashboard, alternador de tema e menu de usuário. Ainda não há navegação financeira, estado ativo desenhado como na referência ou adaptação móvel específica.
- **Direção:** priorizar acesso a visão geral, lançamentos e categorias quando essas áreas existirem. O estado ativo deve ser identificável sem depender apenas da cor; ícones precisam de rótulos acessíveis.

### Tables and Charts

- **Ainda não implementados.** A referência mostra barras em tons frios e linhas de dados compactas. Quando criados, tabelas devem alinhar datas e valores, permitir leitura por teclado e oferecer estados vazios; gráficos precisam de legenda, unidade, período e alternativa textual.

## Do's and Don'ts

### Do:

- **Do** usar os tokens de `globals.css` como fonte de cor e os modos claro/escuro existentes.
- **Do** manter valores, moeda, sinal e período inequívocos em qualquer tela financeira futura.
- **Do** verificar contraste, foco visível, navegação por teclado e legibilidade em tela estreita.
- **Do** distinguir componentes Sera novos dos componentes compartilhados anteriores até a migração ser feita.

### Don't:

- **Don't** afirmar que saldo, receitas, despesas, categorias, histórico ou gráficos já estão implementados.
- **Don't** misturar ícones Remix e Lucide dentro do mesmo padrão novo sem uma decisão de migração.
- **Don't** usar a imagem como autorização para inventar cores, medidas ou comportamentos ausentes do código.
- **Don't** usar cor isolada para comunicar estado financeiro, erro ou seleção.
