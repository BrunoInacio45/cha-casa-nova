import { supabase } from '@/lib/supabase';
import { AppError } from '@/lib/errors';
import type { AdminGiftRow, AdminRsvpRow, AdminStats } from '@/types/domain';
import { asObject, check } from './rpc';

export async function getAdminStats(): Promise<AdminStats> {
  const { data } = check(await supabase.rpc('admin_dashboard_stats'), 'Não foi possível carregar os indicadores.');
  const o = asObject(data);
  return {
    totalProducts: Number(o.total_products ?? 0),
    reservedProducts: Number(o.reserved_products ?? 0),
    confirmedGuests: Number(o.confirmed_guests ?? 0),
    totalPeople: Number(o.total_people ?? 0),
  };
}

export async function listAdminRsvps(): Promise<AdminRsvpRow[]> {
  const { data } = check(await supabase.rpc('admin_list_rsvps'), 'Não foi possível carregar a lista de convidados.');
  return (data ?? []).map((r) => ({
    rsvpId: r.rsvp_id,
    guestName: r.guest_name,
    phone: r.phone,
    companions: r.companions ?? [],
    totalPeople: r.total_people,
    confirmedAt: r.confirmed_at,
  }));
}

export async function listAdminGiftStatus(): Promise<AdminGiftRow[]> {
  const { data } = check(await supabase.rpc('admin_list_gift_status'), 'Não foi possível carregar a lista de presentes.');
  return (data ?? []).map((r) => {
    if (r.status !== 'available' && r.status !== 'reserved' && r.status !== 'hidden') {
      throw new AppError('Resposta inesperada do servidor.', 'bad_response');
    }
    return {
      productId: r.product_id,
      productName: r.product_name,
      categoryName: r.category_name,
      active: r.active,
      status: r.status,
    };
  });
}

/** 'not_found': o registro já tinha sido removido (pelo próprio convidado ou em outra aba). */
export type CancelOutcome = 'canceled' | 'not_found';

function toCancelOutcome(data: unknown): CancelOutcome {
  if (data !== 'canceled' && data !== 'not_found') {
    throw new AppError('Resposta inesperada do servidor.', 'bad_response');
  }
  return data;
}

export async function cancelReservationAsAdmin(productId: string): Promise<CancelOutcome> {
  const { data } = check(
    await supabase.rpc('admin_cancel_reservation', { p_product_id: productId }),
    'Não foi possível remover a reserva.',
  );
  return toCancelOutcome(data);
}

export async function cancelRsvpAsAdmin(rsvpId: string): Promise<CancelOutcome> {
  const { data } = check(
    await supabase.rpc('admin_cancel_rsvp', { p_rsvp_id: rsvpId }),
    'Não foi possível remover a confirmação.',
  );
  return toCancelOutcome(data);
}
