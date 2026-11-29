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
