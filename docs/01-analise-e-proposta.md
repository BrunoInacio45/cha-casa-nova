# Chá de Casa Nova — Bruno & Wdi
## Etapa 1: análise do protótipo Stitch e proposta de estrutura

Data: 24/11/2026 · Status: aguardando aprovação para seguir à Etapa 2

---

## 1. O que veio no ZIP do Stitch

| Arquivo | Tela | Rota alvo |
|---|---|---|
| `convite_in_cio.html` | Home do convite (hero, "Quando e onde", chamada da lista, modais de identificação e RSVP) | `/` |
| `lista_de_presentes_presentes.html` | Grade de cards, filtros por categoria, PIX, modais (identificação, reservar, onde encontrar, meus presentes) | `/presentes` |
| `admin_dashboard_admin.html` | 4 indicadores + 3 atalhos | `/admin` |
| `admin_cadastrar_presentes_admin_presentes.html` | Formulário (nome, descrição, categoria, imagem URL/upload, links de lojas) + tabela de produtos | `/admin/presentes` |
| `admin_lista_de_convidados_admin_convidados.html` | Tabela de confirmados | `/admin/convidados` |
| `admin_visualizar_lista_admin_lista.html` | Tabela produto × status × quem reservou | `/admin/lista` |
| `bruno_wdi_ch_de_casa_nova_design_system.md` | Tokens: cores, tipografia, espaçamento, raios, motion, voz | — |

Não há pasta de imagens, nem tela de login, nem JavaScript compartilhado: cada HTML é autônomo, com seu próprio script.

## 2. O que será reaproveitado (quase tudo)

- **Todos os tokens do Tailwind** (cores `light-*`, espaçamentos `gutter-*`, raios, escala tipográfica, durações `state-change/surface-enter/surface-exit`). O bloco `tailwind.config` de cada página é idêntico, então vira um único `tailwind.config.ts`.
- **Markup de cada tela**, convertido para componentes React sem alterar classes, proporções ou textos.
- **Padrões já definidos:** `<dialog>` nativo para modais (acessível: foco preso, Esc fecha), chips de filtro com `aria-pressed`, cards `aspect-square`, grade `1 col → 2 cols (≥340px) → 3 cols (lg)`, header sticky, subnav admin no mobile, animação `fadeUp`.
- **Fontes:** Instrument Sans, Manrope, Source Code Pro. **Ícones:** Material Symbols Outlined.

## 3. Limitações do código exportado (e como resolver)

| # | Achado | Tratamento |
|---|---|---|
| 1 | Tailwind via **CDN em runtime** (script `cdn.tailwindcss.com`) | Compilar em build com Tailwind 3.4 + plugins `forms` e `container-queries` (mesma sintaxe de config) |
| 2 | Fontes e ícones carregados do Google Fonts | Instalar via pacotes npm (self-host) para não depender de CDN; o visual é idêntico |
| 3 | **Todo o estado em `localStorage`** (`bw_casanova_state_v1`): convidado, reservas, RSVP | Substituir por Supabase. No navegador fica só o token privado |
| 4 | Header, footer e modal de identificação **duplicados** em cada página | Layouts e componentes reutilizáveis |
| 5 | Dados fixos no HTML: evento (repetido na home, rodapé e link do Maps), chave PIX de exemplo, 8 produtos, convidados | Evento centralizado em `src/config/event.ts`; PIX e produtos vêm do banco; **nada do mock vai para a versão final** |
| 6 | Imagens dos produtos são URLs temporárias do Stitch (`lh3.googleusercontent.com/aida/…`) e os scripts apontam para `../../images/prod_*.jpg`, que não existem no ZIP | Não aproveitar. O catálogo começa vazio e as fotos entram pelo painel |
| 7 | Renderização por `innerHTML` com texto interpolado (risco de XSS) | React escapa por padrão. URLs de loja serão validadas (`http/https` apenas) |
| 8 | Links relativos entre HTMLs (`../lista-presentes/…`) | React Router |
| 9 | `prefers-reduced-motion` pedido no design system, mas não implementado | Implementar |
| 10 | O design system cita `components/*.html`, que não veio no ZIP | Sem impacto: os componentes estão embutidos nas telas com `data-component-id` |

## 4. Divergências entre o Stitch e o prompt

| Item | Stitch | Prompt | Decisão |
|---|---|---|---|
| Bebida | "…levar sua bebida alcoólica **preferida**!" | "Fique à vontade para levar sua bebida alcoólica." (mensagem obrigatória) | Usar o texto exato do prompt |
| Local | "Debran Residence" | "Condomínio Debran Residence" | Usar o nome completo; incluir "Uberaba - MG" (ausente no Stitch) |
| Título da home | "BRUNO & WDI" em caixa alta | "Bruno & Wdi" em destaque | Manter a caixa alta do Stitch (decisão visual do protótipo) |
| PIX | Só a chave e o botão copiar | Chave + copiar + **QR Code** | Acrescentar o QR Code no mesmo estilo |

## 5. O que o Stitch não tem e será criado no mesmo estilo

Telas e estados exigidos pelo prompt que não existem no protótipo. Serão desenhados com os mesmos tokens, componentes e tom de voz, sem inventar linguagem visual nova:

1. **Login do admin** (`/admin` sem sessão) e botão **Sair** no header do painel.
2. **Gerenciar categorias** (criar, renomear, excluir), dentro de `/admin/presentes`.
3. **Ativo/inativo** do produto e **confirmação de exclusão** (modal `alert`).
4. **Configurações do PIX** (chave, upload do QR Code): seção no dashboard, sem virar quarta página.
5. **RSVP completo:** o Stitch só cria a confirmação. Faltam consultar, editar acompanhantes e cancelar. Vão no mesmo modal.
6. **Feedback:** toasts, estados de carregamento, vazio e erro, mensagem amigável de "acabou de ser reservado".
7. **Cancelar reserva** com modal de confirmação em "Meus presentes".
8. **Detalhes dos produtos** (citado na Etapa 4 do prompt): proponho **não criar rota própria**. O card, o modal "Onde encontrar?" e "Meus presentes" já cobrem o que o prompt descreve. Se quiser uma página de detalhe, me avise.

## 6. Proposta de estrutura do projeto

```
cha-casa-nova/
├── docs/                      # prompt, análise, decisões técnicas
├── referencia-stitch/         # HTMLs originais (somente consulta)
├── supabase/
│   ├── migrations/            # SQL versionado: tabelas, índices, RLS, RPCs, seed de categorias
│   └── tests/                 # testes SQL: reserva concorrente e autorização
├── src/
│   ├── config/                # event.ts (dados do evento), env.ts
│   ├── lib/                   # cliente Supabase, token privado, formatação
│   ├── types/                 # tipos do banco (gerados) e de domínio
│   ├── services/              # gifts, categories, guests, reservations, rsvp, settings, admin, storage
│   ├── hooks/                 # useGifts, useGuest, useReservations, useRsvp...
│   ├── contexts/              # GuestContext, AuthContext, ToastContext
│   ├── components/
│   │   ├── ui/                # Button, Chip, Card, Modal(dialog), Table, Field, Toast
│   │   ├── public/            # Header, Footer, GiftCard, StoresModal, MyGiftsModal, RsvpModal, PixSection...
│   │   └── admin/             # AdminShell, KpiCard, GiftForm, CategoryManager, PixSettings...
│   ├── pages/
│   │   ├── public/            # Home, Gifts
│   │   └── admin/             # Login, Dashboard, Gifts, Guests, GiftList
│   ├── routes/                # router + ProtectedRoute
│   ├── styles/                # index.css (fadeUp, dialog backdrop, reduced-motion)
│   └── main.tsx
├── .env.example · tailwind.config.ts · vite.config.ts · tsconfig.json · README.md
```

Stack: React 18 + TypeScript + Vite + Tailwind 3.4 + React Router + `@supabase/supabase-js`. Testes com Vitest + Testing Library. Sem bibliotecas extras de UI nem de formulário: os formulários são pequenos e os modais usam `<dialog>` nativo.

## 7. Direção técnica (detalhada na Etapa 2)

**Banco.** As 8 entidades do prompt, com estas decisões:
- `reservations`: índice único parcial `(product_id) WHERE status = 'active'`. A exclusividade fica no banco, não no React.
- Reserva e cancelamento por **RPC** (`SECURITY DEFINER`, `search_path` fixo, `EXECUTE` só para quem precisa). Retorno claro: `reserved`, `already_reserved`, `product_unavailable`.
- Produto com histórico de reservas **não é apagado fisicamente**: vira inativo/arquivado. Exclusão física só se nunca teve reserva.
- Categoria com produtos vinculados: bloquear a exclusão ou pedir para mover os produtos antes.

**Identificação privada.** O navegador gera um token aleatório de 256 bits (`crypto.getRandomValues`) e guarda no `localStorage`. O banco guarda só o `sha256` (`private_token_hash`). Toda RPC do convidado recebe o token, calcula o hash no servidor e compara. Nome e telefone nunca autorizam nada. Perdeu o armazenamento do navegador, perdeu o acesso: a interface não promete recuperação.

**Leitura pública sem vazar dados.** Visitantes não têm `SELECT` em `guests`, `reservations`, `rsvps` nem `companions`. O catálogo vem de uma RPC que devolve cada produto com `is_reserved` (booleano) e `is_mine` (comparando o hash do token), sem nome nem telefone de ninguém.

**Admin.** Supabase Auth (e-mail e senha) com cadastro público desligado no projeto. Tabela `admins(user_id)` e função `is_admin()` usada nas políticas RLS: logar não basta, o usuário precisa estar em `admins`. O primeiro admin é criado pelo painel do Supabase. Sem senha no código.

**Storage.** Bucket público `gift-images` para as fotos dos produtos e o QR Code. Leitura pública, escrita só para admin, com limite de tipo e tamanho.

**Testes.** Reserva concorrente e RLS testadas direto no PostgreSQL (papéis `anon` e `authenticated`, JWT simulado) e testes de componentes/fluxos no front. A suíte de segurança do item 11 do prompt vira checklist automatizado.

## 8. Limites do ambiente que afetam a execução

- **O terminal do seu PC não está disponível** (falta de espaço em disco: o ambiente precisa de até 17 GB livres). Por isso vou construir e testar o projeto no meu workspace na nuvem e gravar os arquivos em `D:\Projetos\pessoal\cha-casa-nova`. `node_modules` não vai junto: você roda `npm install` localmente.
- **Não tenho acesso a um projeto Supabase.** Escrevo as migrações e os testes; a aplicação delas no seu projeto e a criação do primeiro admin são passos manuais, que ficam no README.
- **Não farei deploy** (conforme o prompt).

## 9. Decisões pendentes (preciso da sua resposta)

1. **Supabase:** você já tem um projeto criado? Se sim, me passe só a URL e a `anon key` (nunca a `service_role`) para eu configurar o `.env` local. Se não, sigo sem e deixo o passo a passo no README.
2. **Detalhe do produto:** confirma que **não** precisa de página própria (item 5.8)?
3. **Exclusão de categoria com produtos:** prefere **bloquear** (aviso "mova os produtos antes") ou **mover automaticamente para "Outros"**? Recomendo bloquear.
