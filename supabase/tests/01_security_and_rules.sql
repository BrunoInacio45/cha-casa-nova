-- Testes de segurança, autorização e regras de negócio.
-- Cada bloco usa ASSERT: qualquer falha interrompe a execução com erro.
\set ON_ERROR_STOP on

-- ---------- dados de apoio (como superusuário) ----------
create schema test;
create function test.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FALHA: %', p_msg; end if;
end $$;
grant usage on schema test to public;
create function test.jwt(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_sub, 'role', 'authenticated')::text, false);
$$;
-- admin de teste
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@teste.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'naoadmin@teste.local');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-0000000000a1');

-- tokens de dois convidados (43 caracteres base64url)
\set tokA '''AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'''
\set tokB '''BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'''

-- ============================================================================
-- 1. VISITANTE (anon): leitura pública permitida, dados privados bloqueados
-- ============================================================================
set role anon;

do $$ begin
  assert (select count(*) from public.categories) = 6, 'anon deve ver as 6 categorias';
  assert (select pix_key is null from public.event_settings), 'anon lê event_settings';
end $$;

-- sem acesso direto às tabelas privadas
do $$ declare t text; begin
  foreach t in array array['guests','reservations','rsvps','companions','admins'] loop
    begin
      execute format('select count(*) from public.%I', t);
      raise exception 'FALHA: anon conseguiu ler %', t;
    exception when insufficient_privilege then null; end;
  end loop;
end $$;

-- sem escrita direta nas tabelas públicas
do $$ begin
  begin
    insert into public.categories (name) values ('Invasora');
    raise exception 'FALHA: anon inseriu categoria';
  exception when insufficient_privilege then null; end;
  begin
    update public.event_settings set pix_key = 'hack';
    raise exception 'FALHA: anon alterou PIX';
  exception when insufficient_privilege then null; end;
end $$;

-- funções administrativas e helpers internos inacessíveis
do $$ begin
  begin perform public.admin_dashboard_stats(); raise exception 'FALHA: anon executou admin_dashboard_stats';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_list_rsvps(); raise exception 'FALHA: anon executou admin_list_rsvps';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_list_gift_status(); raise exception 'FALHA: anon executou admin_list_gift_status';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_save_product(null,'x','',null,null,true,'[]'); raise exception 'FALHA: anon executou admin_save_product';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_delete_product(gen_random_uuid()); raise exception 'FALHA: anon executou admin_delete_product';
  exception when insufficient_privilege then null; end;
  begin perform private.hash_token('x'); raise exception 'FALHA: anon alcançou schema private';
  exception when insufficient_privilege then null; end;
end $$;

-- cadastro de convidados: validações
select
  public.register_guest('curto', 'Ana Souza', '(34) 99999-1111') ->> 'status' as token_curto,
  public.register_guest(:tokA, 'A', '(34) 99999-1111') ->> 'status' as nome_curto,
  public.register_guest(:tokA, 'Ana Souza', '123') ->> 'status' as telefone_invalido,
  public.register_guest(:tokA, 'Ana Souza', '(00) 99999-1111') ->> 'status' as ddd_invalido
\gset
select test.ok(:'token_curto' = 'invalid_token', 'token curto');
select test.ok(:'nome_curto' = 'invalid_name', 'nome curto');
select test.ok(:'telefone_invalido' = 'invalid_phone', 'telefone inválido');
select test.ok(:'ddd_invalido' = 'invalid_phone', 'DDD inválido');

select public.register_guest(:tokA, '  Ana   Clara  Souza ', '+55 (34) 99999-1111') ->> 'status' as r1 \gset
select public.register_guest(:tokB, 'Bruno Teste', '34 3333-2222') ->> 'status' as r2 \gset
select public.get_my_profile(:tokA) -> 'guest' ->> 'full_name' as nome_a,
       public.get_my_profile(:tokA) -> 'guest' ->> 'phone' as fone_a,
       public.get_my_profile('ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ') -> 'guest' as perfil_desconhecido
\gset
select test.ok(:'r1' = 'ok' and :'r2' = 'ok', 'cadastro ok');
select test.ok(:'nome_a' = 'Ana Clara Souza', 'nome normalizado (espaços)');
select test.ok(:'fone_a' = '34999991111', 'telefone normalizado (sem +55 e sem máscara)');
select test.ok(:'perfil_desconhecido' = 'null', 'token desconhecido não retorna perfil');

-- ============================================================================
-- 2. ADMIN cria categorias/produtos (authenticated + is_admin)
-- ============================================================================
reset role;
set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000a1');

do $$ begin assert public.is_admin(), 'admin reconhecido'; end $$;

select id as cat_cozinha from public.categories where name = 'Cozinha' \gset
select id as cat_sala from public.categories where name = 'Sala' \gset

select public.admin_save_product(null, '  Kit   Café ', 'Chaleira e coador', :'cat_cozinha',
  'https://exemplo.com/cafe.jpg', true,
  '[{"store_name":"Amazon","url":"https://www.amazon.com.br"},{"store_name":"Mercado Livre","url":"https://www.mercadolivre.com.br"}]'::jsonb
) as p1 \gset
select public.admin_save_product(null, 'Manta', 'Manta macia', :'cat_sala', null, true, '[]'::jsonb) as p2 \gset
select public.admin_save_product(null, 'Oculto', '', :'cat_sala', null, false, '[]'::jsonb) as p3 \gset

select test.ok((select count(*) from public.products) = 3, 'admin vê todos os produtos (inclusive inativo)');
select test.ok((select name from public.products where id = :'p1') = 'Kit Café', 'nome limpo');
select test.ok((select count(*) from public.store_links where product_id = :'p1') = 2, 'dois links');

-- validação de URL: javascript: é recusada pelo banco
do $$ begin
  begin
    perform public.admin_save_product(null, 'Ruim', '', (select id from public.categories limit 1), null, true,
      '[{"store_name":"X","url":"javascript:alert(1)"}]'::jsonb);
    raise exception 'FALHA: URL javascript: aceita';
  exception when check_violation then null; end;
end $$;

-- usuário logado que NÃO é admin
select test.jwt('00000000-0000-0000-0000-0000000000b2');
do $$ begin
  assert not public.is_admin(), 'não-admin não é admin';
  begin perform public.admin_dashboard_stats(); raise exception 'FALHA: não-admin executou função admin';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.categories (name) values ('Invasora');
    raise exception 'FALHA: não-admin inseriu categoria';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from public.guests) = 0, 'não-admin não lê guests (RLS)';
  assert (select count(*) from public.reservations) = 0, 'não-admin não lê reservations (RLS)';
  assert (select count(*) from public.products) = 2, 'não-admin só vê produtos ativos';
  update public.event_settings set pix_key = 'hack';
  assert (select pix_key from public.event_settings) is null, 'não-admin não altera PIX (RLS filtra a linha)';
end $$;

-- ============================================================================
-- 3. CATÁLOGO PÚBLICO e RESERVAS
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;

select test.ok((select count(*) from public.list_gifts(null)) = 2, 'catálogo público: 2 ativos');
select test.ok((select count(*) from public.list_gifts(null) where is_reserved) = 0, 'nenhum reservado ainda');
select test.ok((select jsonb_array_length(stores) from public.list_gifts(null) where id = :'p1') = 2, 'links no catálogo');

select public.reserve_gift(:tokA, :'p1') ->> 'status' as a_reserva \gset
select public.reserve_gift(:tokB, :'p1') ->> 'status' as b_reserva \gset
select public.reserve_gift(:tokA, :'p1') ->> 'status' as a_reserva_dup \gset
select public.reserve_gift(:tokA, :'p3') ->> 'status' as reserva_inativo \gset
select public.reserve_gift(:tokA, gen_random_uuid()) ->> 'status' as reserva_inexistente \gset
select public.reserve_gift('curto', :'p2') ->> 'status' as reserva_token_invalido \gset
select test.ok(:'a_reserva' = 'reserved', 'A reserva');
select test.ok(:'b_reserva' = 'already_reserved', 'B não pode reservar o mesmo produto');
select test.ok(:'a_reserva_dup' = 'already_yours', 'A repetindo recebe already_yours');
select test.ok(:'reserva_inativo' = 'unavailable', 'produto inativo indisponível');
select test.ok(:'reserva_inexistente' = 'not_found', 'produto inexistente');
select test.ok(:'reserva_token_invalido' = 'invalid_token', 'token em formato inválido não reserva');

-- RESERVA ANÔNIMA: o banco não grava quem reservou
reset role;
select test.ok((select count(*) from public.reservations where product_id = :'p1' and status = 'active') = 1, 'A tem 1 reserva ativa em p1');
select test.ok((select guest_id is null and owner_hash is not null from public.reservations where product_id = :'p1' and status = 'active'), 'reserva nova: guest_id NULL e owner_hash preenchido');
select test.ok(not exists (select 1 from public.reservations r join public.guests g on g.private_token_hash = r.owner_hash), 'owner_hash não bate com guests.private_token_hash (sem ligação a nome/telefone)');
select test.ok((select count(*) from public.guests) = 2, 'reservar não cria nem altera cadastros (só A e B do RSVP/identificação)');
set role anon;

-- catálogo: reservado aparece como reservado, "is_mine" só para o dono, sem dados de pessoas
select test.ok((select is_reserved from public.list_gifts(null) where id = :'p1'), 'p1 reservado para o público');
select test.ok((select not is_mine from public.list_gifts(null) where id = :'p1'), 'anônimo não é dono');
select test.ok((select is_mine from public.list_gifts(:tokA) where id = :'p1'), 'A é dono');
select test.ok((select not is_mine from public.list_gifts(:tokB) where id = :'p1'), 'B não é dono');
select test.ok((to_jsonb((select g from public.list_gifts(:tokB) g limit 1)))::text !~* 'ana|34999991111|full_name|phone', 'catálogo não vaza nome ou telefone');

-- "Meus presentes"
select test.ok((select count(*) from public.list_my_gifts(:tokA)) = 1, 'A tem 1 presente');
select test.ok((select count(*) from public.list_my_gifts(:tokB)) = 0, 'B não vê o presente de A');
select test.ok((select count(*) from public.list_my_gifts('ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ')) = 0, 'token desconhecido: vazio');

-- cancelamento: B não consegue cancelar a reserva de A
select reservation_id as res_a from public.list_my_gifts(:tokA) limit 1 \gset
select public.cancel_reservation(:tokB, :'res_a') ->> 'status' as b_cancela \gset
select public.cancel_reservation('ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ', :'res_a') ->> 'status' as intruso_cancela \gset
select test.ok(:'b_cancela' = 'not_found', 'B não cancela reserva de A');
select test.ok(:'intruso_cancela' = 'not_found', 'intruso não cancela');
select test.ok((select is_reserved from public.list_gifts(null) where id = :'p1'), 'reserva de A segue ativa');

select public.cancel_reservation(:tokA, :'res_a') ->> 'status' as a_cancela \gset
select public.cancel_reservation(:tokA, :'res_a') ->> 'status' as a_cancela_2 \gset
select test.ok(:'a_cancela' = 'canceled', 'A cancela a própria reserva');
select test.ok(:'a_cancela_2' = 'not_found', 'cancelar duas vezes não repete');
select test.ok((select not is_reserved from public.list_gifts(null) where id = :'p1'), 'produto volta a ficar disponível');

-- após cancelar, B pode reservar
select public.reserve_gift(:tokB, :'p1') ->> 'status' as b_reserva_2 \gset
select test.ok(:'b_reserva_2' = 'reserved', 'B reserva após o cancelamento de A');

-- ============================================================================
-- 4. RSVP
-- ============================================================================
select public.save_rsvp(:tokA, array['  Maria   Souza ', '', 'João Pedro']) ->> 'status' as rsvp1 \gset
select public.save_rsvp(:tokA, array['X']) ->> 'status' as rsvp_nome_curto \gset
select public.save_rsvp(:tokA, (select array_agg('Pessoa ' || g) from generate_series(1, 11) g)) ->> 'status' as rsvp_muitos \gset
select public.save_rsvp('ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ', '{}') ->> 'status' as rsvp_sem_cadastro \gset
select test.ok(:'rsvp1' = 'ok', 'RSVP salvo');
select test.ok(:'rsvp_nome_curto' = 'invalid_companion', 'acompanhante com nome curto');
select test.ok(:'rsvp_muitos' = 'too_many_companions', 'limite de acompanhantes');
select test.ok(:'rsvp_sem_cadastro' = 'guest_not_found', 'RSVP exige cadastro');
select test.ok(jsonb_array_length(public.get_my_profile(:tokA) -> 'rsvp' -> 'companions') = 2, 'dois acompanhantes (em branco descartado)');
select test.ok(public.get_my_profile(:tokA) -> 'rsvp' -> 'companions' ->> 0 = 'Maria Souza', 'ordem e limpeza preservadas');
select test.ok(public.get_my_profile(:tokB) -> 'rsvp' = 'null'::jsonb, 'B não tem RSVP');

-- alterar acompanhantes
select public.save_rsvp(:tokA, array['Maria Souza']) ->> 'status' as rsvp2 \gset
select test.ok(jsonb_array_length(public.get_my_profile(:tokA) -> 'rsvp' -> 'companions') = 1, 'acompanhantes atualizados');

select public.save_rsvp(:tokB, '{}') ->> 'status' as rsvp_b \gset

-- ============================================================================
-- 5. ADMIN: dados completos, indicadores e exclusão
-- ============================================================================
reset role;
set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000a1');

select test.ok((public.admin_dashboard_stats() ->> 'total_products')::int = 3, 'total de presentes cadastrados');
select test.ok((public.admin_dashboard_stats() ->> 'reserved_products')::int = 1, 'presentes reservados');
select test.ok((public.admin_dashboard_stats() ->> 'confirmed_guests')::int = 2, 'responsáveis confirmados');
select test.ok((public.admin_dashboard_stats() ->> 'total_people')::int = 3, 'pessoas confirmadas: 2 responsáveis + 1 acompanhante');
select test.ok((select count(*) from public.guests) = 2, 'admin lê guests');
select test.ok((select count(*) from public.admin_list_rsvps()) = 2, 'admin lista RSVPs');
select test.ok((select total_people from public.admin_list_rsvps() where guest_name = 'Ana Clara Souza') = 2, 'total por convidado');
select test.ok((select status from public.admin_list_gift_status() where product_id = :'p1') = 'reserved', 'admin vê que p1 está reservado');
select test.ok((select reserved_at is not null from public.admin_list_gift_status() where product_id = :'p1'), 'admin vê quando foi reservado');
select test.ok((select to_jsonb(g)::text from public.admin_list_gift_status() g where product_id = :'p1') !~* 'bruno|ana clara|reserved_by|phone|3333|9999', 'admin NÃO vê quem reservou');
select test.ok((select status from public.admin_list_gift_status() where product_id = :'p3') = 'hidden', 'status oculto');
select test.ok((select status from public.admin_list_gift_status() where product_id = :'p2') = 'available', 'status disponível');

-- cancelar RSVP (pelo dono)
reset role; select set_config('request.jwt.claims', '', false); set role anon;
select public.cancel_rsvp(:tokA) ->> 'status' as cancel_rsvp_a \gset
select public.cancel_rsvp(:tokA) ->> 'status' as cancel_rsvp_a2 \gset
select test.ok(:'cancel_rsvp_a' = 'canceled' and :'cancel_rsvp_a2' = 'not_found', 'cancelamento de RSVP');
reset role; set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  assert (public.admin_dashboard_stats() ->> 'confirmed_guests')::int = 1, 'cancelado sai da contagem';
  assert (select count(*) from public.admin_list_rsvps()) = 1, 'cancelado sai da lista';
end $$;
-- reconfirmar reaproveita a linha
reset role; select set_config('request.jwt.claims', '', false); set role anon;
select public.save_rsvp(:tokA, array['Maria Souza']) ->> 'status' as reconfirma \gset
select test.ok(:'reconfirma' = 'ok', 'reconfirmar após cancelar');
reset role;
do $$ begin assert (select count(*) from public.rsvps) = 2, 'uma linha por convidado (UNIQUE)'; end $$;

-- exclusão de produto: com histórico arquiva; sem histórico apaga
set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000a1');
select public.admin_delete_product(:'p1') as del_p1,
       public.admin_delete_product(:'p2') as del_p2,
       public.admin_delete_product(gen_random_uuid()) as del_none \gset
select test.ok(:'del_p1' = 'archived', 'produto com reservas é arquivado, não apagado');
select test.ok(:'del_p2' = 'deleted', 'produto sem histórico é apagado');
select test.ok(:'del_none' = 'not_found', 'produto inexistente');
select test.ok((select active from public.products where id = :'p1') = false, 'arquivado fica inativo');
select test.ok((select count(*) from public.reservations where product_id = :'p1') = 2, 'histórico de reservas preservado (A cancelada + B ativa)');

-- produto arquivado sai do catálogo público, mas a reserva continua em "Meus presentes"
reset role; select set_config('request.jwt.claims', '', false); set role anon;
select test.ok((select count(*) from public.list_gifts(null) where id = :'p1') = 0, 'arquivado some do catálogo');
select test.ok((select count(*) from public.list_my_gifts(:tokB) where product_id = :'p1') = 1, 'B ainda vê sua reserva em Meus presentes');
select test.ok((select count(*) from public.store_links where product_id = :'p1') = 0, 'anon não vê links de produto inativo');

-- categoria com produtos vinculados NÃO pode ser excluída (bloqueio no banco)
reset role; set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  begin
    delete from public.categories where name = 'Cozinha';
    raise exception 'FALHA: categoria em uso foi excluída';
  exception when foreign_key_violation then null; end;
  -- categoria sem produtos pode ser excluída
  delete from public.categories where name = 'Banheiro';
  assert (select count(*) from public.categories where name = 'Banheiro') = 0, 'categoria vazia excluída';
  -- nome duplicado (sem diferenciar maiúsculas) é recusado
  begin
    insert into public.categories (name) values ('cozinha');
    raise exception 'FALHA: categoria duplicada aceita';
  exception when unique_violation then null; end;
end $$;

-- admin altera o PIX
update public.event_settings set pix_key = 'chave-teste@exemplo.com', pix_qr_code_url = 'https://exemplo.com/qr.png';
reset role; select set_config('request.jwt.claims', '', false); set role anon;
do $$ begin
  assert (select pix_key from public.event_settings) = 'chave-teste@exemplo.com', 'PIX alterado reflete no público';
end $$;

-- ============================================================================
-- 6. Storage: só o admin escreve
-- ============================================================================
reset role; set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000b2');
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('gift-images', 'products/x.png');
    raise exception 'FALHA: não-admin enviou arquivo';
  exception when insufficient_privilege then null; end;
end $$;
select test.jwt('00000000-0000-0000-0000-0000000000a1');
insert into storage.objects (bucket_id, name) values ('gift-images', 'products/x.png');
reset role;

-- ============================================================================
-- 7. Preço estimado (coluna aditiva; produtos antigos ficam sem preço)
-- ============================================================================
reset role; set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000a1');

-- produto criado sem informar preço (como os que já existem em produção) fica NULL
select public.admin_save_product(null, 'Manta de preço', 'Manta macia', :'cat_sala', null, true, '[]'::jsonb) as p2 \gset
select test.ok((select estimated_price is null from public.products where id = :'p2'), 'produto sem preço informado fica NULL');

-- admin define o preço: só o preço muda (nome, descrição, categoria, imagem e status ficam iguais)
select name as n_before, description as d_before, category_id::text as c_before, active as a_before
  from public.products where id = :'p2' \gset
select public.admin_save_product(:'p2', :'n_before', :'d_before', :'c_before'::uuid, null, :'a_before'::boolean, '[]'::jsonb, 129.9) as _x \gset
select test.ok((select estimated_price from public.products where id = :'p2') = 129.90, 'preço gravado com 2 casas');
select test.ok((select name = :'n_before' and description = :'d_before' and category_id::text = :'c_before' and active = :'a_before'::boolean
                from public.products where id = :'p2'), 'salvar preço não altera os outros campos');

-- arredonda para centavos; aceita zero; rejeita negativo e absurdo
select public.admin_save_product(:'p2', :'n_before', :'d_before', :'c_before'::uuid, null, true, '[]'::jsonb, 49.999) as _x \gset
select test.ok((select estimated_price from public.products where id = :'p2') = 50.00, 'arredonda para centavos');
do $$ begin
  begin
    perform public.admin_save_product((select id from public.products where name = 'Manta de preço'), 'Manta de preço', 'Manta macia',
      (select category_id from public.products where name = 'Manta de preço'), null, true, '[]'::jsonb, -1);
    raise exception 'FALHA: preço negativo aceito';
  exception when check_violation then null; end;
  begin
    perform public.admin_save_product((select id from public.products where name = 'Manta de preço'), 'Manta de preço', 'Manta macia',
      (select category_id from public.products where name = 'Manta de preço'), null, true, '[]'::jsonb, 99999999);
    raise exception 'FALHA: preço absurdo aceito';
  exception when check_violation or numeric_value_out_of_range then null; end;
end $$;

-- novo produto já com preço; e limpar o preço (NULL) funciona
select public.admin_save_product(null, 'Panela', '', :'cat_cozinha', null, true, '[]'::jsonb, 200) as p4 \gset
select test.ok((select estimated_price from public.products where id = :'p4') = 200.00, 'novo produto com preço');
select public.admin_save_product(:'p4', 'Panela', '', :'cat_cozinha', null, true, '[]'::jsonb) as _x \gset
select test.ok((select estimated_price is null from public.products where id = :'p4'), 'sem informar preço, volta a NULL');
select public.admin_save_product(:'p4', 'Panela', '', :'cat_cozinha', null, true, '[]'::jsonb, 200) as _x \gset

-- o público enxerga o preço pelo catálogo (e continua sem ver dados de quem reservou)
reset role; select set_config('request.jwt.claims', '', false); set role anon;
select test.ok((select estimated_price from public.list_gifts(null) where id = :'p2') = 50.00, 'catálogo traz o preço');
select test.ok((select estimated_price from public.list_gifts(null) where id = :'p4') = 200.00, 'catálogo traz o preço (novo)');
select test.ok((to_jsonb((select g from public.list_gifts(null) g limit 1)))::text !~* 'full_name|phone|guest', 'catálogo com preço continua sem dados privados');

-- visitante e não-admin não conseguem gravar preço
do $$ begin
  begin perform public.admin_save_product(null,'x','',null,null,true,'[]', 10); raise exception 'FALHA: anon gravou preço';
  exception when insufficient_privilege then null; end;
end $$;
reset role; set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000b2');
do $$ begin
  begin perform public.admin_save_product(null,'x','',(select id from public.categories limit 1),null,true,'[]', 10);
    raise exception 'FALHA: não-admin gravou preço';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------- compatibilidade: reserva ANTIGA (com guest_id) continua funcionando para o dono ----------
insert into public.reservations (product_id, guest_id)
  select :'p4', g.id from public.guests g where g.private_token_hash = private.hash_token(:tokA);
reset role; set role anon;
select test.ok((select is_mine from public.list_gifts(:tokA) where id = :'p4'), 'reserva antiga: dono reconhecido');
select test.ok((select not is_mine from public.list_gifts(:tokB) where id = :'p4'), 'reserva antiga: outro não é dono');
select test.ok((select count(*) from public.list_my_gifts(:tokA) where product_id = :'p4') = 1, 'reserva antiga aparece em Meus presentes');
select public.reserve_gift(:tokB, :'p4') ->> 'status' as legado_b \gset
select public.reserve_gift(:tokA, :'p4') ->> 'status' as legado_a \gset
select test.ok(:'legado_b' = 'already_reserved' and :'legado_a' = 'already_yours', 'reserva antiga bloqueia outros e reconhece o dono');
select reservation_id as res_legado from public.list_my_gifts(:tokA) where product_id = :'p4' \gset
select public.cancel_reservation(:tokB, :'res_legado') ->> 'status' as legado_cancel_b \gset
select public.cancel_reservation(:tokA, :'res_legado') ->> 'status' as legado_cancel_a \gset
select test.ok(:'legado_cancel_b' = 'not_found' and :'legado_cancel_a' = 'canceled', 'reserva antiga: só o dono cancela');
-- token válido, sem nenhum cadastro, consegue reservar (anônimo) e cancelar
select public.reserve_gift('ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ', :'p4') ->> 'status' as anon_reserva \gset
select test.ok(:'anon_reserva' = 'reserved', 'quem nunca se cadastrou consegue reservar');
select test.ok((select count(*) from public.list_my_gifts('ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ')) = 1, 'e vê a própria reserva');
reset role;
select test.ok((select count(*) from public.guests) = 2, 'nenhum cadastro novo foi criado');

-- ---------- admin remove reserva e confirmação (item por item, sem apagar linhas) ----------
reset role; select set_config('request.jwt.claims', '', false); set role anon;
select public.reserve_gift('ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ', :'p2') ->> 'status' as adm_res \gset
select public.save_rsvp(:tokA, array['Acompanhante Teste']) ->> 'status' as adm_rsvp \gset
select test.ok(:'adm_res' = 'reserved' and :'adm_rsvp' = 'ok', 'preparo da remoção pelo admin');
do $$ begin
  begin perform public.admin_cancel_reservation(gen_random_uuid()); raise exception 'FALHA: anon removeu reserva';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_cancel_rsvp(gen_random_uuid()); raise exception 'FALHA: anon removeu confirmação';
  exception when insufficient_privilege then null; end;
end $$;
reset role; set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000b2');
do $$ begin
  begin perform public.admin_cancel_reservation(gen_random_uuid()); raise exception 'FALHA: não-admin removeu reserva';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_cancel_rsvp(gen_random_uuid()); raise exception 'FALHA: não-admin removeu confirmação';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select count(*) as n_res from public.reservations \gset
select count(*) as n_rsvp from public.rsvps \gset
select r.id as adm_rsvp_id from public.rsvps r join public.guests g on g.id = r.guest_id
  where g.private_token_hash = private.hash_token(:tokA) \gset
set role authenticated;
select test.jwt('00000000-0000-0000-0000-0000000000a1');
select public.admin_cancel_reservation(:'p2') as c1 \gset
select public.admin_cancel_reservation(:'p2') as c2 \gset
select public.admin_cancel_rsvp(:'adm_rsvp_id') as c3 \gset
select public.admin_cancel_rsvp(:'adm_rsvp_id') as c4 \gset
select test.ok(:'c1' = 'canceled' and :'c2' = 'not_found', 'admin remove a reserva uma única vez');
select test.ok(:'c3' = 'canceled' and :'c4' = 'not_found', 'admin remove a confirmação uma única vez');
select test.ok(not exists (select 1 from public.admin_list_rsvps() where rsvp_id = :'adm_rsvp_id'), 'sai da lista de convidados');
reset role;
select test.ok((select count(*) from public.reservations) = :n_res and (select count(*) from public.rsvps) = :n_rsvp, 'nenhuma linha apagada');
select set_config('request.jwt.claims', '', false); set role anon;
select test.ok((select not is_reserved from public.list_gifts(null) where id = :'p2'), 'presente volta a ficar disponível');
select public.save_rsvp(:tokA) ->> 'status' as reconf \gset
select test.ok(:'reconf' = 'ok', 'convidado pode confirmar de novo');
reset role;

\echo 'OK: seguranca e regras'
