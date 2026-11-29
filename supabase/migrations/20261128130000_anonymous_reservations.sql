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
