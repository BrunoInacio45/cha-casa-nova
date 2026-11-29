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
