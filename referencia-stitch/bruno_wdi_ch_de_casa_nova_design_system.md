---
name: "Bruno & Wdi — Chá de Casa Nova"
description: "Identidade leve, minimalista e acolhedora para o convite digital e lista de presentes de Bruno & Wdi, com off-white quente, tons de areia, grafite e verde-sálvia."
---

## Overview

O sistema de design de **Bruno & Wdi — Chá de Casa Nova** traduz a sensação de um convite digital pessoal, feito com carinho e acabamento de produto moderno. A estética combina **Minimalismo orgânico** e **Editorial descontraído**: muito espaço em branco, superfícies em off-white quente e areia, tipografia geométrica limpa sem caligrafias, rabiscos e formas geométricas sutis, e microinterações suaves.

- **Público:** Amigos e familiares convidados (área pública, mobile-first) e o casal Bruno & Wdi (painel administrativo).
- **Restrições visuais explícitas:** Não usar fotografias de casas, salas, cozinhas, quartos ou ambientes decorados; não usar estética imobiliária, de arquitetura, infantil ou excessivamente floral/romântica; não usar gradientes exagerados; não usar aparência de e-commerce convencional. Apenas os itens da lista de presentes exibem fotos ilustrativas dos próprios produtos.

## Colors

A paleta é predominantemente neutra e acolhedora, centrada em off-white quente (`#FBF9F6`), camadas de areia e cinza claro (`#F5F3F1`, `#EFEEEB`, `#E4E2E0`) e grafite (`#1B1C1A`) para leitura confortável. O verde-sálvia acinzentado (`#435849`) atua como cor secundária discreta para ações principais e destaques, com terracota suave (`#694B4E`) para estados afetivos pontuais.

```yaml
colors:
  light:
    primary: "#435849"
    on-primary: "#FFFFFF"
    primary-container: "#5B7060"
    on-primary-container: "#DBF3DF"
    secondary: "#586059"
    on-secondary: "#FFFFFF"
    secondary-container: "#DCE5DB"
    on-secondary-container: "#2A322C"
    tertiary: "#694B4E"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFE7E9"
    on-tertiary-container: "#43292D"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FBF9F6"
    on-background: "#1B1C1A"
    surface: "#FBF9F6"
    surface-dim: "#DBDAD7"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F3F1"
    surface-container: "#EFEEEB"
    surface-container-high: "#E9E8E5"
    surface-container-highest: "#E4E2E0"
    on-surface: "#1B1C1A"
    surface-variant: "#DFE4DD"
    on-surface-variant: "#434843"
    outline: "#737873"
    outline-variant: "#C3C8C1"
    inverse-surface: "#30312F"
    inverse-on-surface: "#F2F0EE"
    inverse-primary: "#B5CCB9"
```

## Typography

Combinação moderna e descontraída sem fontes manuscritas ou caligráficas: **Instrument Sans** para títulos e destaque dos nomes **Bruno & Wdi** (com personalidade geométrica e traço limpo), **Manrope** para textos de apoio, rótulos e tabelas (priorizando legibilidade em mobile e desktop), e **Source Code Pro** para chaves PIX e códigos.

```yaml
typography:
  display-lg:
    fontFamily: "Instrument Sans"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Instrument Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.75px
  display-md:
    fontFamily: "Instrument Sans"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.75px
  display-md-mobile:
    fontFamily: "Instrument Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Instrument Sans"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Arquitetura **mobile-first** com grade fluida no celular (margens de `16px`–`20px`, cards em 2 colunas quando houver espaço ou 1 coluna em telas muito estreitas) e container centralizado no desktop (`max-w-5xl` na área pública para manter o clima intimista de convite; `max-w-6xl` no painel administrativo). Ritmo de espaçamento baseado em múltiplos de `4px` e `8px`, com respiro generoso entre seções.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 20px
```

## Elevation & Depth

Hierarquia construída por **camadas tonais** (`surface` → `surface-container-low` → `surface-container-lowest`) e **bordas sutis** (`outline-variant` com baixa opacidade), evitando sombras pesadas ou gradientes. Modais flutuantes utilizam superfície `surface-container-lowest` com borda sutil e sombra difusa muito suave sobre `scrim` discreto.

## Shapes

Cantos levemente arredondados que transmitem acolhimento sem parecer infantil ou excessivamente corporativo: botões e chips usam `full` ou `md` (`12px`), cards usam `lg` (`16px`), e modais usam `xl` (`24px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Microanimações suaves e orgânicas. Transições de estado (hover em cards, filtros e botões) acontecem de forma leve, enquanto modais e painéis entram com desaceleração suave. Respeitar `prefers-reduced-motion` e animar apenas `transform`, `opacity` e cores.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tom de voz:** Leve, próximo, carinhoso e descontraído, em português brasileiro natural. Sem formalidade excessiva de casamento tradicional e sem linguagem comercial ou imperativa de loja virtual ("compre", "adicione ao carrinho", "aproveite").
- **Capitalização:** Sentence case em títulos, botões e rótulos; destaque tipográfico reservado a **Bruno & Wdi** na abertura.
- **Rótulos de ação:** Verbos acolhedores e claros — `"Confirmar presença"`, `"Explorar lista de presentes"`, `"Vou levar!"`, `"Onde encontrar?"`, `"Copiar chave PIX"`.
- **Datas e números:** Formato brasileiro (`09 de janeiro de 2027`, `17h`, telefones `(XX) XXXXX-XXXX`) com `tabular-nums` em contadores e tabelas.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html`: `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html`: `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html`: `chip-action`, `chip-input`, `chip-with-icon`
- **Modal** → `@components/modal.html`: `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html`: `table-standard`, `table-interactive`, `table-selectable`
