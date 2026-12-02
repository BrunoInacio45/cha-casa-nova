# Chá de Casa Nova · Bruno & Wdi

Site do chá de casa nova: convite, confirmação de presença (RSVP), lista de presentes com reserva em tempo real e um painel administrativo para o casal.

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS (visual fiel ao protótipo do Google Stitch, em `referencia-stitch/`).
- **Backend:** Supabase direto do navegador (PostgreSQL, Auth, Storage, RLS e funções SQL). Não existe servidor próprio.
- **Convidados não têm conta.** Quem confirma presença é identificado por nome + telefone + um código privado aleatório guardado no navegador (no banco fica só o hash). **Reservas de presentes são anônimas**: o banco guarda apenas um hash do código do navegador (nome e telefone digitados ao reservar ficam só no aparelho, nunca são enviados).

## O que o site faz

**Área pública**
- `/` convite: dados do evento, botão do Google Maps, confirmação de presença e mensagem sobre bebidas.
- `/presentes` lista de presentes: ordenada por preço estimado (crescente por padrão), filtros por categoria, busca, faixa de preço e disponibilidade, "Vou levar!" (reserva atômica), "Onde encontrar?" (links de lojas), "Já escolhido ❤️", "Meus presentes" (com cancelamento) e seção PIX (copiar chave + QR Code).
- A confirmação de presença é independente das reservas. O convidado pode adicionar/remover acompanhantes, ver, editar e cancelar a confirmação.

**Área administrativa (`/admin`, login com e-mail e senha)**
- Dashboard com 4 indicadores e atalhos; configuração da chave PIX e do QR Code.
- `/admin/presentes`: cadastro, edição e exclusão de presentes, categorias, upload de imagem ou URL e vários links de lojas por presente.
- `/admin/convidados`: quem confirmou, telefone, acompanhantes e total de pessoas, com botão para remover uma confirmação.
- `/admin/lista`: status de cada presente (disponível / reservado / oculto), sem mostrar quem reservou, com botão para remover uma reserva.

## Pré-requisitos

- Node.js 20 ou superior e npm.
- Um projeto no [Supabase](https://supabase.com) (o plano gratuito basta).

## Como rodar

```bash
npm install
cp .env.example .env      # no Windows: copy .env.example .env
# edite .env com a URL e a chave publishable do seu projeto
npm run dev               # http://localhost:5173
```

Variáveis de ambiente (`.env`):

| Variável | O que é |
| --- | --- |
| `VITE_SUPABASE_URL` | URL do projeto, ex.: `https://xxxx.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave **publishable/anon** (Project Settings → API). Pode ir ao navegador: o acesso é limitado por RLS. |

> **Nunca** use a chave `service_role`/`secret` no frontend. O app detecta e se recusa a iniciar com ela.

## Configurar o Supabase (passos manuais, uma única vez)

1. **Criar o banco.** No painel do projeto, abra **SQL Editor** e rode o conteúdo de `supabase/apply-all.sql` (ou, se preferir, cada arquivo de `supabase/migrations/` em ordem de nome):
   1. `20261124120000_schema.sql` tabelas, índices e categorias iniciais
   2. `20261124120100_functions.sql` funções (reserva, RSVP, admin)
   3. `20261124120200_security.sql` RLS e permissões
   4. `20261124120300_storage.sql` bucket `gift-images` e suas políticas
   5. `20261128120000_estimated_price.sql` campo **preço estimado** dos presentes
   6. `20261128130000_anonymous_reservations.sql` **reservas anônimas** (o banco deixa de guardar quem reservou)
   7. `20261202120000_admin_cancel.sql` o admin pode **remover** reservas e confirmações de presença

   > **Projeto já em uso?** Rode **apenas** os arquivos que ainda não rodou (5, 6 e 7) no SQL Editor. Eles só acrescentam colunas opcionais e criam ou recriam funções; nenhum dado é alterado ou apagado.
2. **Desligar o cadastro público.** Authentication → Sign In / Providers → Email → desative **Allow new users to sign up** (e mantenha os outros provedores desligados). Assim ninguém consegue criar conta no seu projeto.
3. **Criar o administrador.** Authentication → Users → **Add user** → informe e-mail e senha (marque *Auto Confirm User*). Depois, no SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'SEU-EMAIL@exemplo.com';
   ```
   Só quem está na tabela `admins` acessa os dados privados. Use uma senha forte e troque a senha inicial.
4. Entre em `/admin`, cadastre os presentes e informe a chave PIX/QR Code no dashboard.

## Alterar dados do evento

Data, horário, local, mensagem de bebidas e link do Maps ficam em **`src/config/event.ts`**. A chave PIX e o QR Code **não** ficam no código: são configurados no painel.

## Testes

```bash
npm test            # testes do frontend (Vitest): validações, telefone, token, erros, cartão de presente, serviços
npm run typecheck   # TypeScript
npm run build       # typecheck + build de produção em dist/
npm run test:db     # banco: segurança (RLS), regras e reserva concorrente (30 sessões ao mesmo tempo)
```

`npm run test:db` é opcional: precisa de PostgreSQL 14+ local com `psql` e de um shell bash (no Windows, use WSL ou Git Bash). Por padrão conecta como superusuário `postgres` pelo socket local; use `PGHOST`, `PGPORT` e `PGUSER` para ajustar. Ele cria um banco temporário com um *stub* do Supabase e aplica as mesmas migrations. Não toca no seu projeto real.

## Segurança em resumo

- RLS ativo em todas as tabelas. Convidados, reservas, confirmações e acompanhantes só são legíveis pelo administrador; o público acessa apenas funções que devolvem o mínimo (por exemplo, a lista de presentes só informa se está reservado, nunca por quem).
- Reserva atômica: índice único parcial garante **no máximo uma reserva ativa por presente**, mesmo com cliques simultâneos.
- Funções `SECURITY DEFINER` com `search_path` fixo e `EXECUTE` concedido explicitamente.
- O código privado do convidado nunca é gravado em texto puro (apenas sha256).
- Upload de imagens: só admin escreve; apenas JPG/PNG/WebP/GIF até 5 MB.
- Sem `service_role` no navegador; `.env` fica fora do controle de versão.

## Limitações conhecidas (por decisão de projeto)

- **Não há verificação de identidade** (sem e-mail/SMS): qualquer pessoa pode se cadastrar com qualquer nome/telefone.
- O convidado **perde o acesso aos próprios registros** (reservas e confirmação) se limpar os dados do navegador ou trocar de aparelho. O casal consegue ver e ajustar tudo pelo painel.
- Presente com histórico de reservas não é apagado: é **ocultado** para preservar o histórico. Categoria com presentes não pode ser excluída.

## Preparar o deploy (ainda não feito)

O build é estático (`npm run build` gera `dist/`). Para publicar na Vercel mais tarde:

1. Importe o repositório; framework **Vite**, build `npm run build`, saída `dist`.
2. Cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` nas variáveis do projeto.
3. Adicione uma regra de *rewrite* de todas as rotas para `/index.html` (é uma SPA), por exemplo em `vercel.json`:
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
4. No Supabase, em Authentication → URL Configuration, informe o domínio final.

## Estrutura

```
docs/                 prompt original, análise e decisões técnicas
referencia-stitch/    protótipo visual oficial (HTML)
supabase/migrations/  SQL do banco (ordem numérica); apply-all.sql = todos juntos
supabase/tests/       testes de segurança e concorrência do banco
src/config/           dados do evento e leitura do .env
src/services/         acesso ao Supabase (RPCs, tabelas, Storage)
src/contexts/         convidado, autenticação do admin e avisos (toasts)
src/components/       ui/, public/ e admin/
src/pages/            public/ e admin/
```
