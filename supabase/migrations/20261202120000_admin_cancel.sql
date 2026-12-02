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
