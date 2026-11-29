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
