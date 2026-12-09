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

Este documento separa três níveis de evidência: os tokens em `packages/ui/src/styles/globals.css` são implementados; o botão em `apps/web/src/components/ui/button.tsx` é Sera implementado; o arranjo de painéis, campos e gráficos da imagem é direção visual. O aplicativo já tem autenticação, a página inicial pública (`apps/web/src/routes/index.tsx`), o painel do mês em `routes/_auth/-dashboard` (total, categorias, busca, edição com desfazer) e o vínculo com o Telegram. A página inicial é o único lugar com movimento autoral; as telas de uso seguem planas e silenciosas.

**Key Characteristics:**

- Superfícies planas em camadas de cinza frio, com alto contraste para valores e ações.
- Texto monoespaçado, títulos curtos em caixa alta e ritmo compacto sem sacrificar leitura.
- Geometria retangular com bordas finas; estados reconhecíveis por texto, forma e foco.

## Colors

Os valores normativos estão no frontmatter e em `:root`/`.dark` do CSS compartilhado. Use as variáveis semânticas (`--background`, `--foreground`, `--card`, `--border`, `--primary`), para que os dois temas continuem coerentes.

### Primary

- **Claro de ação:** `dark-primary` para a ação principal em fundo escuro; texto `dark-primary-foreground`. No tema claro, os papéis são `light-primary` e `light-primary-foreground`.

**The One Fill Rule.** Em cada vista, só a ação principal usa o preenchimento `primary`. Na página inicial é o botão "Entrar na lista de espera". Controles de demonstração (o play do áudio, as teclas do bot, a mensagem do usuário) usam contorno ou `secondary`, para não competir com ela nem parecerem botões da página.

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

**Página inicial (implementada).** Largura máxima do conteúdo alinhada ao header. O hero é uma grade com áreas nomeadas: no celular, `title → voice → draft → form → lead`, com o botão de envio visível na primeira tela em 390×844; a partir de `64rem`, a faixa do áudio ocupa a largura toda e abaixo ficam duas colunas, a demonstração (`1fr`) e título, texto e formulário (`28rem`). As seções seguintes leem como lançamentos de livro-caixa: título à esquerda, prova à direita (`1fr / 1.25fr`), separadas por uma linha de 1 px e `py-20`/`py-28`/`py-32`. A frase sobre o banco é a única linha grande sem contêiner (`py-24`/`py-36`).

**The Breathing Rule.** O ritmo tem três degraus, não um espaçamento repetido: 8–16 px dentro de um grupo, 32–64 px entre grupos, 80–128 px entre seções. No hero de desktop, os intervalos ficam nos itens (`mb`/`mt`), porque cada linha da grade tem uma relação diferente. Abaixo de `64rem` há um bloco próprio, com degraus maiores porque a coluna única não tem a separação lateral: 8–16 px dentro do grupo, 40–64 px entre grupos e 96–128 px de cada lado da linha entre seções. No desktop, o botão de envio fica visível na primeira tela (1366×768). Em 390×844 aparecem o rótulo e o campo de e-mail, e o botão fica logo abaixo da dobra. Meça depois de mexer em espaçamentos. O formulário do hero mostra só o link de privacidade; a explicação completa fica no formulário da seção da lista de espera.

## Elevation & Depth

**Flat by default.** O sistema atual usa diferenças de tom, borda e `ring` para separar superfícies. Os componentes examinados não estabelecem uma escala de sombras. A referência reforça painéis planos: evite sombras decorativas e use foco visível para interação, nunca como camada permanente. Isso vale também para toasts e avisos: borda de 1 px e `bg-popover`, sem `shadow-*`.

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

- **Implementado:** na página inicial, o header leva às âncoras "Na web" e "Dúvidas" e a "Já tem conta? Entrar" (só "Entrar" no celular), com o alternador de tema. Nas telas autenticadas, o header leva ao painel e ao menu de usuário.
- **Direção:** priorizar acesso a visão geral, lançamentos e categorias quando essas áreas existirem. O estado ativo deve ser identificável sem depender apenas da cor; ícones precisam de rótulos acessíveis.

### Tables and Charts

- **Implementados no painel.** Barras em `chart-1` sobre trilho `muted`, linhas de dados compactas com datas e categorias em `muted-foreground` e valores em `foreground`, `font-semibold`, alinhados à direita com `tabular-nums`. Regra para qualquer tabela ou gráfico novo: alinhar datas e valores, permitir leitura por teclado, prever estado vazio e dar a gráficos legenda, unidade, período e alternativa textual.

### Landing demonstrations

Peças da página inicial que ilustram o produto. São figuras, não controles: cada uma tem legenda "Exemplo com valores fictícios" e datas relativas a hoje (`landing-example-dates.ts`).

- **Nota de voz** (`landing-voice-demo.tsx`): botão quadrado com contorno `foreground` (o único controle real: repete o exemplo, `aria-label` "Rever o exemplo"), 64 barras quadradas `muted` com uma cópia `foreground` revelada por `clip-path`, duração em `tabular-nums`. A transcrição vem em JetBrains Mono, tamanho de destaque, entre aspas tipográficas; o falante é dito só para leitores de tela ("Você diz:").
- **Resposta do bot** (`landing-bot-draft.tsx`): painel `card` com borda, remetente "Fiscal de Bolso" em caixa alta pequena, resumo `valor · descrição · categoria` (separadores lidos como vírgulas por leitores de tela) e uma linha de estado. As teclas do teclado inline têm contorno e texto `muted-foreground`; a tecla tocada ganha `bg-secondary` e borda `foreground`. Os rótulos vêm do bot real (Confirmar, Cancelar, Alterar categoria). A página não mostra o teclado de categorias: doze teclas pesavam mais que a ideia que ilustram.
- **Mensagem do usuário:** `bg-secondary`, borda de 1 px, alinhada à borda direita do cartão do bot, como num chat.
- **Linha do histórico:** grade `data · descrição · categoria · valor` sob uma linha de 1 px, no mesmo formato das linhas do painel.
- **Prévia do painel** (`landing-web-preview.tsx`): miniatura plana do mês com total, busca, quatro linhas, barras por categoria e o toast "Despesa atualizada. Desfazer".

### Motion

O momento principal fica no hero (`use-voice-demo-motion.ts`, tempos em `lib/animation/tokens.ts`): o áudio toca (0,6 s, linear), surgem a transcrição e a resposta (`expo.out`, 14 px), "Confirmar" é tocado em 1,7 s e a resposta vira "Despesa registrada" com a linha do histórico, em cerca de 2,3 s. O HTML já nasce no estado final, então sem JavaScript, ou com `prefers-reduced-motion`, a página mostra o resultado sem deslocamento (no modo reduzido, só esmaecimentos). As trocas de estado do cartão são esmaecimentos de 200 ms em células sobrepostas, sem mudar a altura.

O resto da página anima com a rolagem, em escala de cartaz (`use-landing-scroll-motion.ts` e `landing-scenes.ts`, GSAP ScrollTrigger e SplitText). A agressividade vem de escala, corte e contraste; nunca de cor nova, canto arredondado, sombra ou inclinação. Nada disso roda com `prefers-reduced-motion`. As curvas são as do GSAP, nomeadas por tipo de movimento em `tokens.ts` (`expo.out` para entradas, `expo.inOut` para transformações, `sine.inOut` para deslizes, `back`/`elastic` para o que tem peso); só a digitação usa `steps`, uma letra por passo.

- **Hero:** o título é composto letra a letra; as barras da onda abrem com mola e, na rolagem, despencam atrás do texto, já no tom `muted`, para não disputar a leitura.
- **Letreiro** (`landing-ticker.tsx`): "Fale, Confira, Confirme" em duas faixas que correm em sentidos opostos. Decorativo e `aria-hidden`.
- **"Prefere digitar?":** a mensagem é digitada em tamanho de cartaz, encolhe até virar o balão e a resposta entra. Em telas largas a página fica presa durante a cena.
- **Prévia do painel:** impressa como um recibo; o total conta, as linhas entram pela lateral e as barras têm mola.
- **Senha do banco:** 16 barras sobem desiguais e se fecham numa parede `foreground` que inverte a tela; a página para, as palavras batem uma a uma e "senha" é riscada. É a única inversão da página. Sem movimento, ou em telas baixas, a seção mantém o leiaute comum.
- **Aberturas de seção:** a linha de 1 px é desenhada e as palavras do título sobem; listas e dúvidas entram pelos lados.

Os formulários da lista de espera nunca são escondidos nem animados.

## Do's and Don'ts

### Do:

- **Do** usar os tokens de `globals.css` como fonte de cor e os modos claro/escuro existentes.
- **Do** manter valores, moeda, sinal e período inequívocos em qualquer tela financeira futura.
- **Do** verificar contraste, foco visível, navegação por teclado e legibilidade em tela estreita.
- **Do** distinguir componentes Sera novos dos componentes compartilhados anteriores até a migração ser feita.

### Don't:

- **Don't** apresentar valores de demonstração como dados reais: toda figura ilustrativa leva a legenda de valores fictícios.
- **Don't** usar o preenchimento `primary` em mais de uma ação por vista, nem em elementos ilustrativos.
- **Don't** usar caracteres Unicode (↑, →, ✓) no lugar de ícones; use Remix.
- **Don't** misturar ícones Remix e Lucide dentro do mesmo padrão novo sem uma decisão de migração.
- **Don't** usar a imagem como autorização para inventar cores, medidas ou comportamentos ausentes do código.
- **Don't** usar cor isolada para comunicar estado financeiro, erro ou seleção.
