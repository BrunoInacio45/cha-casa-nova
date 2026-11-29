import type { Gift } from '@/types/domain';

export type SortKey = 'price-asc' | 'price-desc' | 'name';
export type Availability = 'all' | 'available' | 'reserved';

export interface GiftFilters {
  /** id da categoria ou 'all'. */
  category: string;
  query: string;
  minPrice: number | null;
  maxPrice: number | null;
  availability: Availability;
  sort: SortKey;
}

/** A lista abre ordenada do menor para o maior preço estimado. */
export const DEFAULT_FILTERS: GiftFilters = {
  category: 'all',
  query: '',
  minPrice: null,
  maxPrice: null,
  availability: 'all',
  sort: 'price-asc',
};

/** Minúsculas e sem acentos, para a busca por nome ignorar "Cafeteira" vs "cafeteirá". */
export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Há algum filtro (exceto a ordenação) mudando a lista? */
export function hasActiveFilters(f: GiftFilters): boolean {
  return (
    f.category !== 'all' ||
    f.query.trim() !== '' ||
    f.minPrice !== null ||
    f.maxPrice !== null ||
    f.availability !== 'all'
  );
}

/** Há filtro de preço? Nesse caso presentes sem preço estimado ficam de fora. */
export function hasPriceFilter(f: GiftFilters): boolean {
  return f.minPrice !== null || f.maxPrice !== null;
}

/**
 * Aplica filtros e ordenação sem alterar a lista original.
 * - Presentes SEM preço estimado vão sempre para o fim nas ordenações por preço.
 * - Com filtro de preço, presentes sem preço não entram (não dá para saber se cabem).
 * - Empate: ordem alfabética (pt-BR) e, por fim, a ordem original (estável).
 */
export function applyGiftFilters(gifts: readonly Gift[], f: GiftFilters): Gift[] {
  const query = normalizeText(f.query);
  const filtered = gifts
    .map((gift, index) => ({ gift, index }))
    .filter(({ gift }) => {
      if (f.category !== 'all' && gift.categoryId !== f.category) return false;
      if (f.availability === 'available' && gift.isReserved) return false;
      if (f.availability === 'reserved' && !gift.isReserved) return false;
      if (query && !normalizeText(`${gift.name} ${gift.description}`).includes(query)) return false;
      if (hasPriceFilter(f)) {
        const price = gift.estimatedPrice;
        if (price === null) return false;
        if (f.minPrice !== null && price < f.minPrice) return false;
        if (f.maxPrice !== null && price > f.maxPrice) return false;
      }
      return true;
    });

  const byName = (a: Gift, b: Gift) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });

  filtered.sort((a, b) => {
    if (f.sort === 'name') return byName(a.gift, b.gift) || a.index - b.index;
    const pa = a.gift.estimatedPrice;
    const pb = b.gift.estimatedPrice;
    if (pa === null && pb === null) return byName(a.gift, b.gift) || a.index - b.index;
    if (pa === null) return 1;
    if (pb === null) return -1;
    const diff = f.sort === 'price-asc' ? pa - pb : pb - pa;
    return diff || byName(a.gift, b.gift) || a.index - b.index;
  });

  return filtered.map(({ gift }) => gift);
}
