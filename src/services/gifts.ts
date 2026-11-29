import { supabase } from '@/lib/supabase';
import { AppError } from '@/lib/errors';
import type { Json } from '@/types/database';
import type { Gift, MyGift, ReserveResult, Store } from '@/types/domain';
import { check, statusOf } from './rpc';

function parseStores(value: Json): Store[] {
  if (!Array.isArray(value)) return [];
  const stores: Store[] = [];
  for (const item of value) {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const { id, store_name, url } = item;
      if (typeof id === 'string' && typeof store_name === 'string' && typeof url === 'string') {
        stores.push({ id, store_name, url });
      }
    }
  }
  return stores;
}

/** O PostgREST devolve numeric como número (ou texto, em alguns clientes); aceita os dois. */
function toPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Catálogo público. Com token, marca quais presentes são do próprio visitante. */
export async function listGifts(token: string | null): Promise<Gift[]> {
  const { data } = check(
    await supabase.rpc('list_gifts', token ? { p_token: token } : {}),
    'Não foi possível carregar a lista de presentes.',
  );
  return (data ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    description: g.description,
    imageUrl: g.image_url,
    categoryId: g.category_id,
    categoryName: g.category_name,
    stores: parseStores(g.stores),
    isReserved: g.is_reserved,
    isMine: g.is_mine,
    estimatedPrice: toPrice(g.estimated_price),
  }));
}

export async function listMyGifts(token: string): Promise<MyGift[]> {
  const { data } = check(await supabase.rpc('list_my_gifts', { p_token: token }), 'Não foi possível carregar seus presentes.');
  return (data ?? []).map((g) => ({
    reservationId: g.reservation_id,
    productId: g.product_id,
    name: g.name,
    imageUrl: g.image_url,
    categoryName: g.category_name,
    stores: parseStores(g.stores),
  }));
}

/** Reserva atômica no banco. Nunca confia em verificação feita só no navegador. */
export async function reserveGift(token: string, productId: string): Promise<ReserveResult> {
  const { data } = check(
    await supabase.rpc('reserve_gift', { p_token: token, p_product_id: productId }),
    'Não foi possível reservar o presente.',
  );
  const status = statusOf(data);
  const known: ReserveResult[] = ['reserved', 'already_yours', 'already_reserved', 'unavailable', 'not_found', 'guest_not_found', 'invalid_token'];
  if (!known.includes(status as ReserveResult)) throw new AppError('Resposta inesperada do servidor.', status);
  return status as ReserveResult;
}

export async function cancelReservation(token: string, reservationId: string): Promise<boolean> {
  const { data } = check(
    await supabase.rpc('cancel_reservation', { p_token: token, p_reservation_id: reservationId }),
    'Não foi possível cancelar a reserva.',
  );
  return statusOf(data) === 'canceled';
}
