-- Todas as migrations em um só arquivo, na ordem certa (para colar no SQL Editor do Supabase).
-- Gerado a partir de supabase/migrations/*.sql. Rode UMA vez em um projeto novo.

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
-- =============================================================================
-- Migração 2/4: funções (helpers privados, RPCs públicas e RPCs administrativas)
-- =============================================================================
-- Todas as funções SECURITY DEFINER usam search_path vazio e nomes qualificados.
-- Os privilégios de EXECUTE são definidos na migração 3.

-- -----------------------------------------------------------------------------
-- Helpers privados (schema "private", não exposto pela API)
-- -----------------------------------------------------------------------------
create function private.hash_token(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
$$;

-- Token válido: base64url, 32 a 128 caracteres (o app gera 43).
create function private.valid_token(p_token text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_token is not null and p_token ~ '^[A-Za-z0-9_-]{32,128}$'
$$;

create function private.guest_id_from_token(p_token text)
returns uuid
language sql
stable
set search_path = ''
as $$
  select g.id
  from public.guests g
  where private.valid_token(p_token)
    and g.private_token_hash = private.hash_token(p_token)
$$;

create function private.clean_text(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(regexp_replace(btrim(coalesce(p_text, '')), '\s+', ' ', 'g'), '')
$$;

-- Mantém só dígitos e remove o código do país (55) quando presente.
create function private.normalize_phone(p_phone text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when d ~ '^55[0-9]{10,11}$' then substr(d, 3)
    else d
  end
  from (select regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') as d) t
$$;

-- -----------------------------------------------------------------------------
-- is_admin(): usada pelas políticas RLS e pelo app.
-- Lê o usuário do JWT validado pelo Supabase (auth.uid()), nunca de parâmetro.
-- -----------------------------------------------------------------------------
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  )
$$;

create function private.assert_admin()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito ao administrador.' using errcode = '42501';
  end if;
end;
$$;

-- =============================================================================
-- RPCs PÚBLICAS (convidados, identificados apenas pelo token privado)
-- =============================================================================

-- Cadastra ou atualiza a identificação do convidado dono do token.
create function public.register_guest(p_token text, p_full_name text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name  text := private.clean_text(p_full_name);
  v_phone text := private.normalize_phone(p_phone);
begin
  if not private.valid_token(p_token) then
    return jsonb_build_object('status', 'invalid_token');
  end if;
  if v_name is null or char_length(v_name) < 3 or char_length(v_name) > 120 then
    return jsonb_build_object('status', 'invalid_name');
  end if;
  if v_phone !~ '^[1-9][1-9](9[0-9]{8}|[2-9][0-9]{7})$' then
    return jsonb_build_object('status', 'invalid_phone');
  end if;

  insert into public.guests (full_name, phone, private_token_hash)
  values (v_name, v_phone, private.hash_token(p_token))
  on conflict (private_token_hash)
  do update set full_name = excluded.full_name, phone = excluded.phone;

  return jsonb_build_object(
    'status', 'ok',
    'guest', jsonb_build_object('full_name', v_name, 'phone', v_phone)
  );
end;
$$;

-- Perfil e confirmação de presença do convidado dono do token (e de mais ninguém).
create function public.get_my_profile(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_guest public.guests%rowtype;
  v_rsvp  public.rsvps%rowtype;
begin
  select g.* into v_guest
  from public.guests g
  where g.id = private.guest_id_from_token(p_token);

  if not found then
    return jsonb_build_object('guest', null, 'rsvp', null);
  end if;

  select r.* into v_rsvp from public.rsvps r where r.guest_id = v_guest.id;

  return jsonb_build_object(
    'guest', jsonb_build_object('full_name', v_guest.full_name, 'phone', v_guest.phone),
    'rsvp', case when v_rsvp.id is null then null else jsonb_build_object(
      'status', v_rsvp.status,
      'companions', coalesce((
        select jsonb_agg(c.name order by c.position, c.created_at)
        from public.companions c where c.rsvp_id = v_rsvp.id
      ), '[]'::jsonb)
    ) end
  );
end;
$$;

-- Catálogo público. Devolve apenas booleanos de disponibilidade:
-- nunca o nome ou o telefone de quem reservou.
create function public.list_gifts(p_token text default null)
returns table (
  id            uuid,
  name          text,
  description   text,
  image_url     text,
  category_id   uuid,
  category_name text,
  created_at    timestamptz,
  stores        jsonb,
  is_reserved   boolean,
  is_mine       boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select private.guest_id_from_token(p_token) as guest_id)
  select
    p.id,
    p.name,
    p.description,
    p.image_url,
    c.id,
    c.name,
    p.created_at,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('id', s.id, 'store_name', s.store_name, 'url', s.url)
        order by s.position, s.created_at
      )
      from public.store_links s where s.product_id = p.id
    ), '[]'::jsonb),
    exists (
      select 1 from public.reservations r
      where r.product_id = p.id and r.status = 'active'
    ),
    exists (
      select 1 from public.reservations r, me
      where r.product_id = p.id and r.status = 'active' and r.guest_id = me.guest_id
    )
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.active
  order by p.created_at, p.id
$$;

-- Presentes reservados pelo dono do token (inclui produtos depois arquivados).
create function public.list_my_gifts(p_token text)
returns table (
  reservation_id uuid,
  product_id     uuid,
  name           text,
  description    text,
  image_url      text,
  category_name  text,
  stores         jsonb,
  reserved_at    timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    p.id,
    p.name,
    p.description,
    p.image_url,
    c.name,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('id', s.id, 'store_name', s.store_name, 'url', s.url)
        order by s.position, s.created_at
      )
      from public.store_links s where s.product_id = p.id
    ), '[]'::jsonb),
    r.created_at
  from public.reservations r
  join public.products p on p.id = r.product_id
  join public.categories c on c.id = p.category_id
  where r.guest_id = private.guest_id_from_token(p_token)
    and r.status = 'active'
  order by r.created_at
$$;

-- Reserva ATÔMICA. O índice único parcial reservations_one_active_per_product
-- decide a corrida: quem chegar depois recebe 'already_reserved'.
create function public.reserve_gift(p_token text, p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guest  uuid := private.guest_id_from_token(p_token);
  v_active boolean;
  v_res    uuid;
begin
  if v_guest is null then
    return jsonb_build_object('status', 'guest_not_found');
  end if;

  -- FOR SHARE: impede que o produto seja arquivado no meio da reserva.
  select p.active into v_active
  from public.products p where p.id = p_product_id
  for share;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if not v_active then
    return jsonb_build_object('status', 'unavailable');
  end if;

  begin
    insert into public.reservations (product_id, guest_id)
    values (p_product_id, v_guest)
    returning id into v_res;
    return jsonb_build_object('status', 'reserved', 'reservation_id', v_res);
  exception when unique_violation then
    if exists (
      select 1 from public.reservations r
      where r.product_id = p_product_id and r.guest_id = v_guest and r.status = 'active'
    ) then
      return jsonb_build_object('status', 'already_yours');
    end if;
    return jsonb_build_object('status', 'already_reserved');
  end;
end;
$$;

-- Cancela uma reserva do dono do token. Reserva de terceiros responde
-- 'not_found', igual a uma reserva inexistente (não revela nada).
create function public.cancel_reservation(p_token text, p_reservation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guest uuid := private.guest_id_from_token(p_token);
  v_id    uuid;
begin
  if v_guest is null then
    return jsonb_build_object('status', 'not_found');
  end if;

  update public.reservations r
     set status = 'canceled', canceled_at = now()
   where r.id = p_reservation_id
     and r.guest_id = v_guest
     and r.status = 'active'
  returning r.id into v_id;

  if v_id is null then
    return jsonb_build_object('status', 'not_found');
  end if;
  return jsonb_build_object('status', 'canceled');
end;
$$;

-- Cria, atualiza ou reconfirma a presença do dono do token.
create function public.save_rsvp(p_token text, p_companions text[] default '{}')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guest uuid := private.guest_id_from_token(p_token);
  v_names text[];
  v_name  text;
  v_rsvp  uuid;
begin
  if v_guest is null then
    return jsonb_build_object('status', 'guest_not_found');
  end if;

  -- Limpa os nomes e descarta entradas em branco.
  v_names := array(
    select private.clean_text(n)
    from unnest(coalesce(p_companions, '{}')) with ordinality as t(n, i)
    where private.clean_text(n) is not null
    order by i
  );
  if coalesce(array_length(v_names, 1), 0) > 10 then
    return jsonb_build_object('status', 'too_many_companions');
  end if;
  foreach v_name in array v_names loop
    if char_length(v_name) < 2 or char_length(v_name) > 120 then
      return jsonb_build_object('status', 'invalid_companion');
    end if;
  end loop;

  insert into public.rsvps (guest_id, status)
  values (v_guest, 'confirmed')
  on conflict (guest_id) do update
    set confirmed_at = case when public.rsvps.status = 'canceled'
                            then now() else public.rsvps.confirmed_at end,
        status = 'confirmed',
        canceled_at = null
  returning id into v_rsvp;

  delete from public.companions where rsvp_id = v_rsvp;
  insert into public.companions (rsvp_id, name, position)
  select v_rsvp, n, (i - 1)::smallint
  from unnest(v_names) with ordinality as t(n, i);

  return jsonb_build_object(
    'status', 'ok',
    'rsvp', jsonb_build_object('status', 'confirmed', 'companions', to_jsonb(v_names))
  );
end;
$$;

-- Cancela a presença do dono do token (mantém o registro para histórico).
create function public.cancel_rsvp(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guest uuid := private.guest_id_from_token(p_token);
  v_id    uuid;
begin
  if v_guest is null then
    return jsonb_build_object('status', 'not_found');
  end if;

  update public.rsvps r
     set status = 'canceled', canceled_at = now()
   where r.guest_id = v_guest and r.status = 'confirmed'
  returning r.id into v_id;

  if v_id is null then
    return jsonb_build_object('status', 'not_found');
  end if;
  return jsonb_build_object('status', 'canceled');
end;
$$;

-- =============================================================================
-- RPCs ADMINISTRATIVAS (todas exigem is_admin())
-- =============================================================================

create function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  return jsonb_build_object(
    'total_products', (select count(*) from public.products),
    'reserved_products', (
      select count(distinct r.product_id) from public.reservations r where r.status = 'active'
    ),
    'confirmed_guests', (select count(*) from public.rsvps where status = 'confirmed'),
    'total_people', (
      select count(*) from public.rsvps where status = 'confirmed'
    ) + (
      select count(*) from public.companions c
      join public.rsvps r on r.id = c.rsvp_id where r.status = 'confirmed'
    )
  );
end;
$$;

create function public.admin_list_rsvps()
returns table (
  rsvp_id      uuid,
  guest_name   text,
  phone        text,
  companions   text[],
  total_people integer,
  confirmed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  return query
  select
    r.id,
    g.full_name,
    g.phone,
    coalesce(array(
      select c.name from public.companions c
      where c.rsvp_id = r.id order by c.position, c.created_at
    ), '{}'::text[]),
    1 + (select count(*)::integer from public.companions c where c.rsvp_id = r.id),
    r.confirmed_at
  from public.rsvps r
  join public.guests g on g.id = r.guest_id
  where r.status = 'confirmed'
  order by r.confirmed_at, r.id;
end;
$$;

create function public.admin_list_gift_status()
returns table (
  product_id        uuid,
  product_name      text,
  category_name     text,
  active            boolean,
  status            text,
  reserved_by_name  text,
  reserved_by_phone text,
  reserved_at       timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  return query
  select
    p.id,
    p.name,
    c.name,
    p.active,
    case
      when r.id is not null then 'reserved'
      when not p.active then 'hidden'
      else 'available'
    end,
    g.full_name,
    g.phone,
    r.created_at
  from public.products p
  join public.categories c on c.id = p.category_id
  left join public.reservations r on r.product_id = p.id and r.status = 'active'
  left join public.guests g on g.id = r.guest_id
  order by p.created_at, p.id;
end;
$$;

-- Salva produto + links de lojas na mesma transação.
-- p_id nulo = criar; preenchido = atualizar. p_stores: [{"store_name": "...", "url": "..."}]
create function public.admin_save_product(
  p_id          uuid,
  p_name        text,
  p_description text,
  p_category_id uuid,
  p_image_url   text,
  p_active      boolean,
  p_stores      jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform private.assert_admin();

  if jsonb_typeof(coalesce(p_stores, '[]'::jsonb)) <> 'array' then
    raise exception 'Links de lojas inválidos.' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.products (name, description, category_id, image_url, active)
    values (
      private.clean_text(p_name),
      coalesce(private.clean_text(p_description), ''),
      p_category_id,
      nullif(btrim(coalesce(p_image_url, '')), ''),
      coalesce(p_active, true)
    )
    returning id into v_id;
  else
    update public.products p
       set name = private.clean_text(p_name),
           description = coalesce(private.clean_text(p_description), ''),
           category_id = p_category_id,
           image_url = nullif(btrim(coalesce(p_image_url, '')), ''),
           active = coalesce(p_active, true)
     where p.id = p_id
    returning p.id into v_id;
    if v_id is null then
      raise exception 'Produto não encontrado.' using errcode = 'P0002';
    end if;
  end if;

  delete from public.store_links where product_id = v_id;
  insert into public.store_links (product_id, store_name, url, position)
  select
    v_id,
    private.clean_text(e.item ->> 'store_name'),
    btrim(e.item ->> 'url'),
    (e.i - 1)::smallint
  from jsonb_array_elements(coalesce(p_stores, '[]'::jsonb))
       with ordinality as e(item, i);

  return v_id;
end;
$$;

-- Exclusão consistente: sem histórico de reservas apaga; com histórico, arquiva.
create function public.admin_delete_product(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  if not exists (select 1 from public.products where id = p_id) then
    return 'not_found';
  end if;

  if exists (select 1 from public.reservations where product_id = p_id) then
    update public.products set active = false where id = p_id;
    return 'archived';
  end if;

  delete from public.products where id = p_id;
  return 'deleted';
end;
$$;
-- =============================================================================
-- Migração 3/4: RLS, privilégios de tabela e de função
-- =============================================================================
-- Princípio: nada é permitido por padrão. Visitantes só alcançam dados privados
-- por RPCs que validam o token privado; o administrador é reconhecido por
-- public.is_admin() (auth.uid() do JWT validado pelo Supabase).

alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.store_links    enable row level security;
alter table public.guests         enable row level security;
alter table public.reservations   enable row level security;
alter table public.rsvps          enable row level security;
alter table public.companions     enable row level security;
alter table public.event_settings enable row level security;
alter table public.admins         enable row level security;

-- -----------------------------------------------------------------------------
-- Privilégios de tabela (defesa em profundidade, além do RLS)
-- -----------------------------------------------------------------------------
revoke all on
  public.categories, public.products, public.store_links, public.guests,
  public.reservations, public.rsvps, public.companions, public.event_settings,
  public.admins
from anon, authenticated;

-- Conteúdo público do convite.
grant select on public.categories, public.products, public.store_links, public.event_settings
  to anon, authenticated;
-- Escrita: somente usuários logados, e o RLS ainda exige is_admin().
grant insert, update, delete on public.categories, public.products, public.store_links
  to authenticated;
grant update on public.event_settings to authenticated;
-- Dados pessoais: leitura apenas para logados, e o RLS exige is_admin().
-- Visitantes (anon) não têm NENHUM acesso direto. Escrita só por RPC.
grant select on public.guests, public.reservations, public.rsvps, public.companions
  to authenticated;
grant select on public.admins to authenticated;

-- -----------------------------------------------------------------------------
-- Políticas
-- -----------------------------------------------------------------------------
-- categories
create policy categories_select on public.categories
  for select to anon, authenticated using (true);
create policy categories_insert on public.categories
  for insert to authenticated with check (public.is_admin());
create policy categories_update on public.categories
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy categories_delete on public.categories
  for delete to authenticated using (public.is_admin());

-- products: o público vê só os ativos; o admin vê todos.
create policy products_select on public.products
  for select to anon, authenticated using (active or public.is_admin());
create policy products_insert on public.products
  for insert to authenticated with check (public.is_admin());
create policy products_update on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy products_delete on public.products
  for delete to authenticated using (public.is_admin());

-- store_links: visíveis quando o produto é visível (a subconsulta respeita o RLS de products).
create policy store_links_select on public.store_links
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = store_links.product_id));
create policy store_links_insert on public.store_links
  for insert to authenticated with check (public.is_admin());
create policy store_links_update on public.store_links
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy store_links_delete on public.store_links
  for delete to authenticated using (public.is_admin());

-- event_settings (PIX é conteúdo público do convite; só o admin altera)
create policy event_settings_select on public.event_settings
  for select to anon, authenticated using (true);
create policy event_settings_update on public.event_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Dados pessoais: somente o administrador lê.
create policy guests_admin_select on public.guests
  for select to authenticated using (public.is_admin());
create policy reservations_admin_select on public.reservations
  for select to authenticated using (public.is_admin());
create policy rsvps_admin_select on public.rsvps
  for select to authenticated using (public.is_admin());
create policy companions_admin_select on public.companions
  for select to authenticated using (public.is_admin());

-- admins: cada usuário logado enxerga apenas a própria linha. Sem escrita pelo app.
create policy admins_select_self on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Privilégios de EXECUTE nas funções
-- Primeiro revoga tudo (o Supabase concede EXECUTE a anon/authenticated por padrão),
-- depois concede somente o necessário.
-- -----------------------------------------------------------------------------
revoke all on function private.touch_updated_at()                     from public, anon, authenticated;
revoke all on function private.hash_token(text)                       from public, anon, authenticated;
revoke all on function private.valid_token(text)                      from public, anon, authenticated;
revoke all on function private.guest_id_from_token(text)              from public, anon, authenticated;
revoke all on function private.clean_text(text)                       from public, anon, authenticated;
revoke all on function private.normalize_phone(text)                  from public, anon, authenticated;
revoke all on function private.assert_admin()                         from public, anon, authenticated;

revoke all on function public.is_admin()                              from public, anon, authenticated;
revoke all on function public.register_guest(text, text, text)        from public, anon, authenticated;
revoke all on function public.get_my_profile(text)                    from public, anon, authenticated;
revoke all on function public.list_gifts(text)                        from public, anon, authenticated;
revoke all on function public.list_my_gifts(text)                     from public, anon, authenticated;
revoke all on function public.reserve_gift(text, uuid)                from public, anon, authenticated;
revoke all on function public.cancel_reservation(text, uuid)          from public, anon, authenticated;
revoke all on function public.save_rsvp(text, text[])                 from public, anon, authenticated;
revoke all on function public.cancel_rsvp(text)                       from public, anon, authenticated;
revoke all on function public.admin_dashboard_stats()                 from public, anon, authenticated;
revoke all on function public.admin_list_rsvps()                      from public, anon, authenticated;
revoke all on function public.admin_list_gift_status()                from public, anon, authenticated;
revoke all on function public.admin_save_product(uuid, text, text, uuid, text, boolean, jsonb)
                                                                      from public, anon, authenticated;
revoke all on function public.admin_delete_product(uuid)              from public, anon, authenticated;

-- is_admin() é chamada pelas políticas RLS no contexto de quem consulta.
grant execute on function public.is_admin() to anon, authenticated;

-- Visitantes (token privado).
grant execute on function public.register_guest(text, text, text)     to anon, authenticated;
grant execute on function public.get_my_profile(text)                 to anon, authenticated;
grant execute on function public.list_gifts(text)                     to anon, authenticated;
grant execute on function public.list_my_gifts(text)                  to anon, authenticated;
grant execute on function public.reserve_gift(text, uuid)             to anon, authenticated;
grant execute on function public.cancel_reservation(text, uuid)       to anon, authenticated;
grant execute on function public.save_rsvp(text, text[])              to anon, authenticated;
grant execute on function public.cancel_rsvp(text)                    to anon, authenticated;

-- Administração: somente logados (e cada função ainda valida is_admin()).
grant execute on function public.admin_dashboard_stats()              to authenticated;
grant execute on function public.admin_list_rsvps()                   to authenticated;
grant execute on function public.admin_list_gift_status()             to authenticated;
grant execute on function public.admin_save_product(uuid, text, text, uuid, text, boolean, jsonb)
                                                                      to authenticated;
grant execute on function public.admin_delete_product(uuid)           to authenticated;
-- =============================================================================
-- Migração 4/4: Storage (fotos dos produtos e QR Code do PIX)
-- =============================================================================
-- Bucket público: qualquer pessoa LÊ o arquivo pela URL pública.
-- Somente o administrador envia, troca ou remove arquivos.
-- SVG não é aceito (evita script embutido em imagem).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gift-images', 'gift-images', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "gift-images: admin envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'gift-images' and public.is_admin());

create policy "gift-images: admin lista" on storage.objects
  for select to authenticated
  using (bucket_id = 'gift-images' and public.is_admin());

create policy "gift-images: admin atualiza" on storage.objects
  for update to authenticated
  using (bucket_id = 'gift-images' and public.is_admin())
  with check (bucket_id = 'gift-images' and public.is_admin());

create policy "gift-images: admin remove" on storage.objects
  for delete to authenticated
  using (bucket_id = 'gift-images' and public.is_admin());

-- Preço estimado do presente.
--
-- MIGRATION ADITIVA, segura para um banco em produção:
--   * só ACRESCENTA uma coluna opcional (estimated_price) em public.products;
--   * nenhuma linha é apagada ou alterada (a coluna nasce vazia/NULL em todos os produtos);
--   * duas funções mudam de assinatura (list_gifts devolve o preço; admin_save_product recebe o
--     preço). O PostgreSQL exige "drop function + create" quando o formato do retorno/parâmetros
--     muda. Isso NÃO toca em dados; tudo roda numa única transação (se algo falhar, nada muda).
-- Pode ser executada com segurança mais de uma vez.

begin;

alter table public.products
  add column if not exists estimated_price numeric(10, 2);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_estimated_price_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_estimated_price_check
      check (estimated_price is null or (estimated_price >= 0 and estimated_price < 1000000));
  end if;
end $$;

comment on column public.products.estimated_price is
  'Preço estimado em reais (R$). NULL = sem estimativa.';

-- ---------------------------------------------------------------------------
-- list_gifts: passa a devolver estimated_price (demais colunas idênticas).
-- ---------------------------------------------------------------------------
drop function if exists public.list_gifts(text);
create function public.list_gifts(p_token text default null)
returns table (
  id              uuid,
  name            text,
  description     text,
  image_url       text,
  category_id     uuid,
  category_name   text,
  created_at      timestamptz,
  stores          jsonb,
  is_reserved     boolean,
  is_mine         boolean,
  estimated_price numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select private.guest_id_from_token(p_token) as guest_id)
  select
    p.id,
    p.name,
    p.description,
    p.image_url,
    c.id,
    c.name,
    p.created_at,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('id', s.id, 'store_name', s.store_name, 'url', s.url)
        order by s.position, s.created_at
      )
      from public.store_links s where s.product_id = p.id
    ), '[]'::jsonb),
    exists (
      select 1 from public.reservations r
      where r.product_id = p.id and r.status = 'active'
    ),
    exists (
      select 1 from public.reservations r, me
      where r.product_id = p.id and r.status = 'active' and r.guest_id = me.guest_id
    ),
    p.estimated_price
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.active
  order by p.created_at, p.id
$$;

revoke all on function public.list_gifts(text) from public, anon, authenticated;
grant execute on function public.list_gifts(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- admin_save_product: novo parâmetro p_estimated_price (último, opcional).
-- ---------------------------------------------------------------------------
drop function if exists public.admin_save_product(uuid, text, text, uuid, text, boolean, jsonb);
create or replace function public.admin_save_product(
  p_id              uuid,
  p_name            text,
  p_description     text,
  p_category_id     uuid,
  p_image_url       text,
  p_active          boolean,
  p_stores          jsonb,
  p_estimated_price numeric default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform private.assert_admin();

  if jsonb_typeof(coalesce(p_stores, '[]'::jsonb)) <> 'array' then
    raise exception 'Links de lojas inválidos.' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.products (name, description, category_id, image_url, active, estimated_price)
    values (
      private.clean_text(p_name),
      coalesce(private.clean_text(p_description), ''),
      p_category_id,
      nullif(btrim(coalesce(p_image_url, '')), ''),
      coalesce(p_active, true),
      p_estimated_price
    )
    returning id into v_id;
  else
    update public.products p
       set name = private.clean_text(p_name),
           description = coalesce(private.clean_text(p_description), ''),
           category_id = p_category_id,
           image_url = nullif(btrim(coalesce(p_image_url, '')), ''),
           active = coalesce(p_active, true),
           estimated_price = p_estimated_price
     where p.id = p_id
    returning p.id into v_id;
    if v_id is null then
      raise exception 'Produto não encontrado.' using errcode = 'P0002';
    end if;
  end if;

  delete from public.store_links where product_id = v_id;
  insert into public.store_links (product_id, store_name, url, position)
  select
    v_id,
    private.clean_text(e.item ->> 'store_name'),
    btrim(e.item ->> 'url'),
    (e.i - 1)::smallint
  from jsonb_array_elements(coalesce(p_stores, '[]'::jsonb))
       with ordinality as e(item, i);

  return v_id;
end;
$$;

revoke all on function public.admin_save_product(uuid, text, text, uuid, text, boolean, jsonb, numeric)
  from public, anon, authenticated;
grant execute on function public.admin_save_product(uuid, text, text, uuid, text, boolean, jsonb, numeric)
  to authenticated;

commit;

-- Reservas anônimas: o banco deixa de gravar QUEM reservou um presente.
--
-- MIGRATION SEGURA PARA UM BANCO EM PRODUÇÃO (nada é apagado, nenhuma linha existente é alterada):
--   * reservations.guest_id passa a aceitar NULL (a coluna continua existindo);
--   * nova coluna reservations.owner_hash: hash do token do navegador, calculado como
--     sha256('reservation:' || token). É diferente de guests.private_token_hash (que é sha256(token)),
--     portanto NÃO dá para ligar uma reserva nova a nenhum nome/telefone, nem a uma confirmação de presença;
--   * reservas novas gravam só owner_hash (guest_id fica NULL); nenhum nome ou telefone é gravado;
--   * reservas antigas continuam funcionando para o dono (compatibilidade via guest_id);
--   * admin_list_gift_status deixa de devolver nome e telefone (o casal vê só "Reservado").
-- As funções abaixo mudam só o corpo (create or replace), exceto admin_list_gift_status, que muda o
-- formato do retorno (drop + create). Tudo roda numa única transação. Pode rodar mais de uma vez.

begin;

-- ---------------------------------------------------------------------------
-- Tabela: dono anônimo da reserva
-- ---------------------------------------------------------------------------
alter table public.reservations alter column guest_id drop not null;
alter table public.reservations add column if not exists owner_hash text;

do $$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'reservations_owner_hash_format' and conrelid = 'public.reservations'::regclass) then
    alter table public.reservations
      add constraint reservations_owner_hash_format
      check (owner_hash is null or owner_hash ~ '^[0-9a-f]{64}$');
  end if;
  if not exists (select 1 from pg_constraint
                 where conname = 'reservations_has_owner' and conrelid = 'public.reservations'::regclass) then
    alter table public.reservations
      add constraint reservations_has_owner
      check (guest_id is not null or owner_hash is not null);
  end if;
end $$;

create index if not exists reservations_owner_hash_idx
  on public.reservations (owner_hash) where owner_hash is not null;

comment on column public.reservations.owner_hash is
  'sha256(''reservation:'' || token do navegador). Anônimo: não se liga a guests. Substitui guest_id nas reservas novas.';

-- ---------------------------------------------------------------------------
-- Helper privado
-- ---------------------------------------------------------------------------
create or replace function private.reservation_owner_hash(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when private.valid_token(p_token)
              then private.hash_token('reservation:' || p_token) end
$$;
revoke all on function private.reservation_owner_hash(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- list_gifts: "is_mine" também reconhece reservas anônimas (mesmo formato de retorno)
-- ---------------------------------------------------------------------------
create or replace function public.list_gifts(p_token text default null)
returns table (
  id              uuid,
  name            text,
  description     text,
  image_url       text,
  category_id     uuid,
  category_name   text,
  created_at      timestamptz,
  stores          jsonb,
  is_reserved     boolean,
  is_mine         boolean,
  estimated_price numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select private.reservation_owner_hash(p_token) as owner_hash,
           private.guest_id_from_token(p_token)     as guest_id
  )
  select
    p.id,
    p.name,
    p.description,
    p.image_url,
    c.id,
    c.name,
    p.created_at,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('id', s.id, 'store_name', s.store_name, 'url', s.url)
        order by s.position, s.created_at
      )
      from public.store_links s where s.product_id = p.id
    ), '[]'::jsonb),
    exists (
      select 1 from public.reservations r
      where r.product_id = p.id and r.status = 'active'
    ),
    exists (
      select 1 from public.reservations r, me
      where r.product_id = p.id and r.status = 'active'
        and (r.owner_hash = me.owner_hash or r.guest_id = me.guest_id)
    ),
    p.estimated_price
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.active
  order by p.created_at, p.id
$$;

-- ---------------------------------------------------------------------------
-- list_my_gifts
-- ---------------------------------------------------------------------------
create or replace function public.list_my_gifts(p_token text)
returns table (
  reservation_id uuid,
  product_id     uuid,
  name           text,
  description    text,
  image_url      text,
  category_name  text,
  stores         jsonb,
  reserved_at    timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    p.id,
    p.name,
    p.description,
    p.image_url,
    c.name,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('id', s.id, 'store_name', s.store_name, 'url', s.url)
        order by s.position, s.created_at
      )
      from public.store_links s where s.product_id = p.id
    ), '[]'::jsonb),
    r.created_at
  from public.reservations r
  join public.products p on p.id = r.product_id
  join public.categories c on c.id = p.category_id
  where r.status = 'active'
    and (r.owner_hash = private.reservation_owner_hash(p_token)
         or r.guest_id = private.guest_id_from_token(p_token))
  order by r.created_at
$$;

-- ---------------------------------------------------------------------------
-- reserve_gift: não exige (nem cria) cadastro; grava só o hash anônimo.
-- O índice único parcial reservations_one_active_per_product continua decidindo a corrida.
-- ---------------------------------------------------------------------------
create or replace function public.reserve_gift(p_token text, p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner  text := private.reservation_owner_hash(p_token);
  v_guest  uuid := private.guest_id_from_token(p_token);
  v_active boolean;
  v_res    uuid;
begin
  if v_owner is null then
    return jsonb_build_object('status', 'invalid_token');
  end if;

  -- FOR SHARE: impede que o produto seja arquivado no meio da reserva.
  select p.active into v_active
  from public.products p where p.id = p_product_id
  for share;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if not v_active then
    return jsonb_build_object('status', 'unavailable');
  end if;

  begin
    insert into public.reservations (product_id, owner_hash)
    values (p_product_id, v_owner)
    returning id into v_res;
    return jsonb_build_object('status', 'reserved', 'reservation_id', v_res);
  exception when unique_violation then
    if exists (
      select 1 from public.reservations r
      where r.product_id = p_product_id and r.status = 'active'
        and (r.owner_hash = v_owner or r.guest_id = v_guest)
    ) then
      return jsonb_build_object('status', 'already_yours');
    end if;
    return jsonb_build_object('status', 'already_reserved');
  end;
end;
$$;

-- ---------------------------------------------------------------------------
-- cancel_reservation
-- ---------------------------------------------------------------------------
create or replace function public.cancel_reservation(p_token text, p_reservation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner text := private.reservation_owner_hash(p_token);
  v_guest uuid := private.guest_id_from_token(p_token);
  v_id    uuid;
begin
  if v_owner is null then
    return jsonb_build_object('status', 'not_found');
  end if;

  update public.reservations r
     set status = 'canceled', canceled_at = now()
   where r.id = p_reservation_id
     and r.status = 'active'
     and (r.owner_hash = v_owner or r.guest_id = v_guest)
  returning r.id into v_id;

  if v_id is null then
    return jsonb_build_object('status', 'not_found');
  end if;
  return jsonb_build_object('status', 'canceled');
end;
$$;

-- ---------------------------------------------------------------------------
-- admin_list_gift_status: sem nome e telefone de quem reservou.
-- ---------------------------------------------------------------------------
drop function if exists public.admin_list_gift_status();
create function public.admin_list_gift_status()
returns table (
  product_id    uuid,
  product_name  text,
  category_name text,
  active        boolean,
  status        text,
  reserved_at   timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  return query
  select
    p.id,
    p.name,
    c.name,
    p.active,
    case
      when r.id is not null then 'reserved'
      when not p.active then 'hidden'
      else 'available'
    end,
    r.created_at
  from public.products p
  join public.categories c on c.id = p.category_id
  left join public.reservations r on r.product_id = p.id and r.status = 'active'
  order by p.created_at, p.id;
end;
$$;

revoke all on function public.admin_list_gift_status() from public, anon, authenticated;
grant execute on function public.admin_list_gift_status() to authenticated;

commit;

-- Painel admin: remover (cancelar) uma reserva ou uma confirmação de presença, item por item.
--
-- MIGRATION SEGURA PARA UM BANCO EM PRODUÇÃO: só cria duas funções; aplicar não altera nenhum dado.
-- As funções nunca apagam linhas: marcam o registro como 'canceled', preservando o histórico.
-- Pode rodar mais de uma vez.

begin;

-- Libera o presente: cancela a reserva ativa do produto. Retorno: 'canceled' ou 'not_found'.
create or replace function public.admin_cancel_reservation(p_product_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  update public.reservations
     set status = 'canceled', canceled_at = now()
   where product_id = p_product_id and status = 'active';
  return case when found then 'canceled' else 'not_found' end;
end;
$$;

-- Tira o convidado da lista de confirmados. Retorno: 'canceled' ou 'not_found'.
create or replace function public.admin_cancel_rsvp(p_rsvp_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  update public.rsvps
     set status = 'canceled', canceled_at = now()
   where id = p_rsvp_id and status = 'confirmed';
  return case when found then 'canceled' else 'not_found' end;
end;
$$;

revoke all on function public.admin_cancel_reservation(uuid) from public, anon, authenticated;
revoke all on function public.admin_cancel_rsvp(uuid)        from public, anon, authenticated;
grant execute on function public.admin_cancel_reservation(uuid) to authenticated;
grant execute on function public.admin_cancel_rsvp(uuid)        to authenticated;

commit;
