import { describe, expect, it } from 'vitest';
import { moneyToInput, parseMoney } from './money';
import { formatBRL } from './format';

describe('parseMoney', () => {
  it.each([
    ['129,90', 129.9], ['129.90', 129.9], ['1.299,90', 1299.9], ['1,299.90', 1299.9],
    ['R$ 1299', 1299], ['R$ 89,9', 89.9], ['1.299', 1299], ['0', 0], ['0,5', 0.5], ['  150 ', 150],
    ['129,999', 'invalid'],
  ])('%s → %s', (input, expected) => {
    expect(parseMoney(input as string)).toBe(expected);
  });

  it('vazio é "sem preço" (null)', () => {
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('   ')).toBeNull();
    expect(parseMoney('R$')).toBeNull();
  });

  it('rejeita lixo, negativo e valores absurdos', () => {
    for (const bad of ['abc', '-10', '12a', '1,2,3', '1.2.3,4', '1000000', '99999999', '12,345', '--', '1e3']) {
      expect(parseMoney(bad), bad).toBe('invalid');
    }
  });

  it('moneyToInput formata para edição', () => {
    expect(moneyToInput(129.9)).toBe('129,90');
    expect(moneyToInput(50)).toBe('50,00');
    expect(moneyToInput(null)).toBe('');
    expect(parseMoney(moneyToInput(1299.9))).toBe(1299.9);
  });
});

describe('formatBRL', () => {
  it('usa vírgula, ponto de milhar e R$', () => {
    expect(formatBRL(129.9)).toBe('R$ 129,90');
    expect(formatBRL(1299)).toBe('R$ 1.299,00');
    expect(formatBRL(0)).toBe('R$ 0,00');
  });
});
