-- =============================================================================
-- Chá de Casa Nova — Bruno & Wdi
-- Migração 1/4: tabelas, restrições, índices e dados iniciais
-- =============================================================================
-- Schema interno (não exposto pela API do Supabase): helpers e funções privadas.
create schema if not exists private;

-- -----------------------------------------------------------------------------
-- Categorias
-- -----------------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null
             check (name = btrim(name) and char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);
-- Nome único sem diferenciar maiúsculas de minúsculas.
create unique index categories_name_unique on public.categories (lower(name));

-- -----------------------------------------------------------------------------
-- Produtos (cada produto = uma única unidade reservável)
-- -----------------------------------------------------------------------------
create table public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null
              check (name = btrim(name) and char_length(name) between 1 and 120),
  description text not null default ''
              check (char_length(description) <= 500),
  -- RESTRICT: o banco impede apagar uma categoria que ainda tem produtos.
  category_id uuid not null references public.categories (id) on delete restrict,
  image_url   text
              check (image_url is null
                     or (image_url ~* '^https?://[^[:space:]]+$' and char_length(image_url) <= 2048)),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_active_idx on public.products (active);

-- -----------------------------------------------------------------------------
-- Links de lojas (N por produto)
-- -----------------------------------------------------------------------------
create table public.store_links (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  store_name text not null
             check (store_name = btrim(store_name) and char_length(store_name) between 1 and 60),
  url        text not null
             check (url ~* '^https?://[^[:space:]]+$' and char_length(url) <= 2048),
  position   smallint not null default 0,
  created_at timestamptz not null default now()
);
create index store_links_product_idx on public.store_links (product_id);

-- -----------------------------------------------------------------------------
-- Convidados (identificação privada, sem conta)
-- Guarda apenas o HASH do token. O token em texto puro nunca é persistido.
-- -----------------------------------------------------------------------------
create table public.guests (
  id                 uuid primary key default gen_random_uuid(),
  full_name          text not null
                     check (full_name = btrim(full_name) and char_length(full_name) between 3 and 120),
  -- Somente dígitos: DDD (2 dígitos) + celular (9 + 8 dígitos) ou fixo (8 dígitos).
  phone              text not null
                     check (phone ~ '^[1-9][1-9](9[0-9]{8}|[2-9][0-9]{7})$'),
  private_token_hash text not null unique
                     check (private_token_hash ~ '^[0-9a-f]{64}$'),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Reservas (o histórico é preservado: cancelar não apaga a linha)
-- -----------------------------------------------------------------------------
create table public.reservations (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete restrict,
  guest_id    uuid not null references public.guests (id) on delete restrict,
  status      text not null default 'active' check (status in ('active', 'canceled')),
  created_at  timestamptz not null default now(),
  canceled_at timestamptz,
  constraint reservations_canceled_at_consistent check (
    (status = 'active' and canceled_at is null)
    or (status = 'canceled' and canceled_at is not null)
  )
);
-- GARANTIA DE EXCLUSIVIDADE: no máximo UMA reserva ativa por produto.
-- É este índice que decide a corrida entre duas pessoas reservando ao mesmo tempo.
create unique index reservations_one_active_per_product
  on public.reservations (product_id) where status = 'active';
create index reservations_guest_idx on public.reservations (guest_id);

-- -----------------------------------------------------------------------------
-- Confirmações de presença (RSVP) e acompanhantes
-- -----------------------------------------------------------------------------
create table public.rsvps (
  id           uuid primary key default gen_random_uuid(),
  guest_id     uuid not null unique references public.guests (id) on delete restrict,
  status       text not null default 'confirmed' check (status in ('confirmed', 'canceled')),
  confirmed_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  canceled_at  timestamptz,
  constraint rsvps_canceled_at_consistent check (
    (status = 'confirmed' and canceled_at is null)
    or (status = 'canceled' and canceled_at is not null)
  )
);

create table public.companions (
  id         uuid primary key default gen_random_uuid(),
  rsvp_id    uuid not null references public.rsvps (id) on delete cascade,
  name       text not null
             check (name = btrim(name) and char_length(name) between 2 and 120),
  position   smallint not null default 0,
  created_at timestamptz not null default now()
);
create index companions_rsvp_idx on public.companions (rsvp_id);

-- -----------------------------------------------------------------------------
-- Configurações do evento (linha única): chave PIX e QR Code
-- -----------------------------------------------------------------------------
create table public.event_settings (
  id              smallint primary key default 1 check (id = 1),
  pix_key         text check (pix_key is null or char_length(pix_key) between 1 and 200),
  pix_qr_code_url text check (pix_qr_code_url is null or pix_qr_code_url ~* '^https?://[^[:space:]]+$'),
  updated_at      timestamptz not null default now()
);
insert into public.event_settings (id) values (1);

-- -----------------------------------------------------------------------------
-- Administradores. Estar logado NÃO basta: o usuário precisa estar nesta tabela.
-- Linhas são inseridas manualmente (SQL Editor do Supabase), nunca pelo app.
-- -----------------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- updated_at automático
-- -----------------------------------------------------------------------------
create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger products_touch before update on public.products
  for each row execute function private.touch_updated_at();
create trigger guests_touch before update on public.guests
  for each row execute function private.touch_updated_at();
create trigger rsvps_touch before update on public.rsvps
  for each row execute function private.touch_updated_at();
create trigger event_settings_touch before update on public.event_settings
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Dados iniciais: categorias sugeridas (editáveis pelo painel)
-- -----------------------------------------------------------------------------
insert into public.categories (name) values
  ('Cozinha'), ('Banheiro'), ('Quarto'), ('Lavanderia'), ('Sala'), ('Outros');
