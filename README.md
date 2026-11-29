# Chá de Casa Nova · Bruno & Wdi

Site do chá de casa nova: convite, confirmação de presença (RSVP), lista de presentes com reserva em tempo real e um painel administrativo para o casal.

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS (visual fiel ao protótipo do Google Stitch, em `referencia-stitch/`).
- **Backend:** Supabase direto do navegador (PostgreSQL, Auth, Storage, RLS e funções SQL). Não existe servidor próprio.
- **Convidados não têm conta.** São identificados por nome + telefone + um código privado aleatório guardado no navegador (no banco fica só o hash).

## O que o site faz

**Área pública**
- `/` convite: dados do evento, botão do Google Maps, confirmação de presença e mensagem sobre bebidas.
- `/presentes` lista de presentes: ordenada por preço estimado (crescente por padrão), filtros por categoria, busca, faixa de preço e disponibilidade, "Vou levar!" (reserva atômica), "Onde encontrar?" (links de lojas), "Já escolhido ❤️", "Meus presentes" (com cancelamento) e seção PIX (copiar chave + QR Code).
- A confirmação de presença é independente das reservas. O convidado pode adicionar/remover acompanhantes, ver, editar e cancelar a confirmação.

**Área administrativa (`/admin`, login com e-mail e senha)**
- Dashboard com 4 indicadores e atalhos; configuração da chave PIX e do QR Code.
- `/admin/presentes`: cadastro, edição e exclusão de presentes, categorias, upload de imagem ou URL e vários links de lojas por presente.
- `/admin/convidados`: quem confirmou, telefone, acompanhantes e total de pessoas.
- `/admin/lista`: status de cada presente e quem reservou.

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

   > **Projeto já em uso?** Rode **apenas** o arquivo 5 (`20261128120000_estimated_price.sql`) no SQL Editor. Ele só adiciona a coluna `estimated_price` (vazia) e recria as funções `list_gifts` e `admin_save_product`; nenhum dado é alterado ou apagado.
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

## Publicar no GitHub Pages

O workflow `.github/workflows/deploy.yml` testa, gera o build e publica a cada push na branch `main`.

> **Repositório privado exige GitHub Pro ou superior.** No plano gratuito o Pages só publica repositórios públicos. O site publicado é público nos dois casos.

1. Crie o repositório **privado** no GitHub e envie o código.
2. Settings → Pages → *Source*: **GitHub Actions**.
3. Settings → Secrets and variables → Actions → aba **Variables**: crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (mesmos valores do `.env`; nunca a `service_role`).
4. Actions → *Publicar no GitHub Pages* → **Run workflow**.

**Domínio próprio:** informe-o em Settings → Pages → *Custom domain*, configure o DNS no registrador e rode o workflow de novo (o caminho base muda de `/repositorio/` para `/`). Faça isso **antes de enviar o convite**: a identificação do convidado fica no navegador, por endereço.

O workflow copia `index.html` para `404.html`, para que `/presentes` e `/admin` abram direto. Nesses acessos o servidor responde com status 404, mas a página funciona.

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
