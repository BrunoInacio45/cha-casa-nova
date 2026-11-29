import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { listGifts, reserveGift } from './gifts';

beforeEach(() => rpc.mockReset());

describe('reserveGift', () => {
  it.each(['reserved', 'already_yours', 'already_reserved', 'unavailable'])('repassa o status %s', async (status) => {
    rpc.mockResolvedValue({ data: { status }, error: null });
    await expect(reserveGift('t'.repeat(43), 'p1')).resolves.toBe(status);
    expect(rpc).toHaveBeenCalledWith('reserve_gift', { p_token: 't'.repeat(43), p_product_id: 'p1' });
  });

  it('falha com resposta inesperada', async () => {
    rpc.mockResolvedValue({ data: { status: 'hack' }, error: null });
    await expect(reserveGift('t'.repeat(43), 'p1')).rejects.toThrow();
  });

  it('erro do servidor vira mensagem amigável', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'internal detail xyz', code: 'XX000' } });
    await expect(reserveGift('t'.repeat(43), 'p1')).rejects.toThrow(/reservar/i);
  });
});

describe('listGifts', () => {
  it('só expõe booleanos de reserva e converte links', async () => {
    rpc.mockResolvedValue({
      data: [{
        id: 'g1', name: 'Panela', description: '', image_url: null, category_id: 'c', category_name: 'Cozinha',
        stores: [{ id: 's1', store_name: 'Loja', url: 'https://x.com' }, { lixo: true }],
        is_reserved: true, is_mine: false,
      }],
      error: null,
    });
    const [gift] = await listGifts(null);
    expect(gift).toMatchObject({ isReserved: true, isMine: false });
    expect(gift?.stores).toEqual([{ id: 's1', store_name: 'Loja', url: 'https://x.com' }]);
    expect(Object.keys(gift ?? {})).not.toContain('reservedBy');
    expect(rpc).toHaveBeenCalledWith('list_gifts', {});
  });
});
