import { describe, expect, it } from 'vitest';
import { applyGiftFilters, DEFAULT_FILTERS, hasActiveFilters, normalizeText, type GiftFilters } from './giftFilters';
import type { Gift } from '@/types/domain';

let n = 0;
const gift = (name: string, price: number | null, extra: Partial<Gift> = {}): Gift => ({
  id: `g${++n}`, name, description: '', imageUrl: null, categoryId: 'c1', categoryName: 'Cozinha',
  stores: [], isReserved: false, isMine: false, estimatedPrice: price, ...extra,
});
const names = (list: Gift[]) => list.map((g) => g.name);
const f = (patch: Partial<GiftFilters> = {}): GiftFilters => ({ ...DEFAULT_FILTERS, ...patch });

describe('applyGiftFilters', () => {
  const list = [
    gift('Cafeteira', 300), gift('Panela', 150), gift('Toalha', 40, { categoryId: 'c2', categoryName: 'Banheiro' }),
    gift('Sem preço B', null), gift('Air fryer', 450, { isReserved: true }), gift('Sem preço A', null), gift('Faca', 150),
  ];

  it('padrão: menor preço primeiro, sem preço por último (A-Z), empate por nome', () => {
    expect(names(applyGiftFilters(list, f()))).toEqual([
      'Toalha', 'Faca', 'Panela', 'Cafeteira', 'Air fryer', 'Sem preço A', 'Sem preço B',
    ]);
    expect(DEFAULT_FILTERS.sort).toBe('price-asc');
  });

  it('maior preço: sem preço continua no fim', () => {
    expect(names(applyGiftFilters(list, f({ sort: 'price-desc' })))).toEqual([
      'Air fryer', 'Cafeteira', 'Faca', 'Panela', 'Toalha', 'Sem preço A', 'Sem preço B',
    ]);
  });

  it('nome A–Z', () => {
    expect(names(applyGiftFilters(list, f({ sort: 'name' })))[0]).toBe('Air fryer');
  });

  it('não altera a lista original', () => {
    const copy = [...list];
    applyGiftFilters(list, f({ sort: 'price-desc' }));
    expect(list).toEqual(copy);
  });

  it('categoria', () => {
    expect(names(applyGiftFilters(list, f({ category: 'c2' })))).toEqual(['Toalha']);
  });

  it('faixa de preço é inclusiva e esconde quem não tem preço', () => {
    expect(names(applyGiftFilters(list, f({ minPrice: 150, maxPrice: 300 })))).toEqual(['Faca', 'Panela', 'Cafeteira']);
    expect(names(applyGiftFilters(list, f({ maxPrice: 100 })))).toEqual(['Toalha']);
    expect(names(applyGiftFilters(list, f({ minPrice: 400 })))).toEqual(['Air fryer']);
    expect(applyGiftFilters(list, f({ minPrice: 0 })).some((g) => g.estimatedPrice === null)).toBe(false);
  });

  it('disponibilidade', () => {
    expect(names(applyGiftFilters(list, f({ availability: 'reserved' })))).toEqual(['Air fryer']);
    expect(applyGiftFilters(list, f({ availability: 'available' })).some((g) => g.isReserved)).toBe(false);
  });

  it('busca ignora acento e maiúsculas, e olha nome e descrição', () => {
    const l = [gift('Cafeteira', 1, { description: 'Elétrica, para café coado' }), gift('Toalha', 2)];
    expect(names(applyGiftFilters(l, f({ query: 'CAFÉ' })))).toEqual(['Cafeteira']);
    expect(names(applyGiftFilters(l, f({ query: 'toalhá' })))).toEqual(['Toalha']);
    expect(applyGiftFilters(l, f({ query: 'xyz' }))).toEqual([]);
  });

  it('combina filtros', () => {
    expect(names(applyGiftFilters(list, f({ category: 'c1', minPrice: 100, availability: 'available' })))).toEqual([
      'Faca', 'Panela', 'Cafeteira',
    ]);
  });

  it('preço zero é um preço válido (não é tratado como "sem preço")', () => {
    const l = [gift('Grátis', 0), gift('Caro', 10), gift('Nada', null)];
    expect(names(applyGiftFilters(l, f()))).toEqual(['Grátis', 'Caro', 'Nada']);
  });
});

describe('helpers', () => {
  it('hasActiveFilters ignora a ordenação', () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters(f({ sort: 'name' }))).toBe(false);
    expect(hasActiveFilters(f({ query: ' x ' }))).toBe(true);
    expect(hasActiveFilters(f({ maxPrice: 10 }))).toBe(true);
    expect(hasActiveFilters(f({ availability: 'available' }))).toBe(true);
    expect(hasActiveFilters(f({ category: 'c1' }))).toBe(true);
  });
  it('normalizeText', () => {
    expect(normalizeText('  Cafeteirá Ç ')).toBe('cafeteira c');
  });
});
