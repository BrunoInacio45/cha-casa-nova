# Decisões técnicas (Etapa 2)

Respostas do casal à Etapa 1: o detalhe do produto é só o modal "Onde encontrar?" (sem rota própria) e categorias com produtos vinculados **não podem ser excluídas**.

## 1. Modelo de dados

| Tabela | Observações |
|---|---|
| `categories` | `name` único sem diferenciar maiúsculas. FK de `products.category_id` com `ON DELETE RESTRICT`: o banco impede apagar categoria em uso. |
| `products` | `active` oculta o produto do público sem apagar. `category_id` obrigatório. |
| `store_links` | N links por produto, `ON DELETE CASCADE`. URL validada por `CHECK` (`http`/`https`). |
| `guests` | Um registro por token. `private_token_hash` é `sha256` do token, único. Telefone só com dígitos (DDD + número), validado por `CHECK`. |
| `reservations` | `status` `active`/`canceled`. **Índice único parcial `(product_id) WHERE status = 'active'`**: no máximo uma reserva ativa por produto. Cancelar mantém a linha (auditoria) e libera o produto. |
| `rsvps` | Uma linha por convidado (`UNIQUE(guest_id)`). `status` `confirmed`/`canceled`. Reconfirmar reaproveita a linha. |
| `companions` | Pertencem ao RSVP (`ON DELETE CASCADE`), com `position` para manter a ordem. |
| `event_settings` | Singleton (`id = 1`, `CHECK`) com `pix_key` e `pix_qr_code_url`. |
| `admins` | `user_id` → `auth.users`. Quem não está aqui não é admin, mesmo logado. |

Ajustes em relação ao modelo mínimo do prompt: `products.category_id NOT NULL`, `companions.position`, `UNIQUE(guest_id)` em `rsvps`, e a tabela `admins`.

## 2. Identificação privada (sem contas para convidados)

1. O navegador gera 32 bytes aleatórios (`crypto.getRandomValues`) e codifica em base64url (43 caracteres). Fica no `localStorage`.
2. O banco guarda só `sha256(token)`. O token em texto puro nunca é persistido.
3. Toda operação do convidado é uma RPC que recebe o token, calcula o hash **no servidor** e age apenas sobre registros daquele hash. Nome e telefone **nunca** autorizam nada.
4. Perdeu o `localStorage`, perdeu o acesso aos próprios registros. A interface não promete recuperação.

Limite conhecido: sem verificação de identidade, qualquer pessoa pode se cadastrar com qualquer nome/telefone. É a decisão do projeto (sem SMS, e-mail ou senha). A mitigação é validação rigorosa e limites de tamanho.

## 3. Reserva atômica

`reserve_gift(token, product_id)` faz `INSERT` em `reservations`. O índice único parcial é o árbitro: com duas chamadas simultâneas, a segunda espera a primeira terminar e recebe `unique_violation`, que a função converte em `already_reserved`. Não há "verificar e depois inserir" separado, então não existe janela de corrida. Retornos: `reserved`, `already_yours`, `already_reserved`, `unavailable`, `guest_not_found`.

## 4. RLS e privilégios (defesa em camadas)

- RLS ligado em **todas** as tabelas.
- `guests`, `reservations`, `rsvps`, `companions`: sem acesso para `anon`; `authenticated` só lê se `is_admin()`. Escrita só por RPC.
- `categories`, `products` (ativos), `store_links` (de produtos ativos), `event_settings`: leitura pública. Escrita só `is_admin()`.
- Além das políticas, os `GRANT`s são revogados onde não são necessários.
- Funções `SECURITY DEFINER` com `search_path = ''` (tudo qualificado), `EXECUTE` revogado de `PUBLIC` e concedido só aos papéis necessários, parâmetros validados. Helpers internos ficam no schema `private`, não exposto pela API.
- O catálogo público é a RPC `list_gifts`, que devolve apenas `is_reserved` e `is_mine` (booleanos). Nenhum nome ou telefone sai dela.
- Funções administrativas (`admin_*`) levantam exceção se `is_admin()` for falso.

## 5. Administração

- Supabase Auth com e-mail e senha. **Cadastro público de usuários deve ficar desligado** no projeto (passo manual no README).
- Primeiro admin: criado no painel do Supabase (Authentication → Users) e inserido em `admins` pelo SQL Editor. Nenhuma senha no código.
- O front consulta `is_admin()` após o login. Sem ser admin, a sessão é encerrada. Isso é só experiência de uso: a segurança está nas políticas e nas funções do banco.
- Exclusão de produto (`admin_delete_product`): se nunca teve reserva, apaga de verdade. Se tem histórico, **arquiva** (`active = false`), preservando as reservas. Reservas ativas de produto arquivado continuam visíveis para quem reservou em "Meus presentes".
- Salvar produto + links de lojas é uma única RPC (`admin_save_product`), na mesma transação.

## 6. Storage

Bucket público `gift-images` (5 MB, JPEG/PNG/WebP/GIF; SVG fica de fora). Leitura pública pela URL. Escrita, troca e remoção só para `is_admin()`. Fotos em `products/`, QR Code em `pix/`.

## 7. Front-end

- Tokens do Stitch copiados 1:1 para `tailwind.config.ts` (Tailwind 3.4 + `forms` + `container-queries`).
- Ícones: o mesmo Material Symbols do Stitch, embutidos como SVG (componente `Icon`), sem carregar fonte de ícones.
- Fontes: pacotes `@fontsource-variable` (Instrument Sans, Manrope, Source Code Pro).
- Modais: `<dialog>` nativo (foco preso, Esc, backdrop), como no Stitch.
- Estado: `GuestContext` (token + perfil + RSVP), `AuthContext` (admin), `ToastContext`. Acesso ao Supabase só em `services/`.
- Sem bibliotecas de formulário ou UI. Dependências de runtime: React, React Router, supabase-js.
- Dados do evento só em `src/config/event.ts`.
- Atualização do catálogo: recarrega ao abrir a página e ao voltar o foco para a aba. Sem Realtime, para não expor dados.

## 8. Testes

- **SQL** (PostgreSQL 16 local com papéis `anon`/`authenticated` simulados): corrida de reserva com várias sessões em paralelo, isolamento entre convidados, bloqueio de leitura direta, funções admin, regras de exclusão.
- **Front** (Vitest): validação de telefone e nome, token, componentes críticos.
- **Visual**: capturas de tela com dados simulados na camada de rede (só no teste), comparadas com o Stitch.
