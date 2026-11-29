import { describe, expect, it } from 'vitest';
import { formatPhone, isValidPhone, maskPhone, normalizePhone } from './phone';

describe('phone', () => {
  it('normaliza removendo máscara e código do país', () => {
    expect(normalizePhone('(34) 99999-9999')).toBe('34999999999');
    expect(normalizePhone('+55 34 99999-9999')).toBe('34999999999');
    expect(normalizePhone('55 34 3333-4444')).toBe('3433334444');
  });

  it('aceita celular (9 dígitos) e fixo (8 dígitos)', () => {
    expect(isValidPhone('(34) 99999-9999')).toBe(true);
    expect(isValidPhone('34 3333-4444')).toBe(true);
  });

  it('rejeita números inválidos', () => {
    expect(isValidPhone('')).toBe(false);
    expect(isValidPhone('99999-9999')).toBe(false); // sem DDD
    expect(isValidPhone('(34) 89999-9999')).toBe(false); // celular precisa começar com 9
    expect(isValidPhone('(04) 99999-9999')).toBe(false); // DDD inexistente
    expect(isValidPhone('(34) 1333-4444')).toBe(false); // fixo não começa com 1
    expect(isValidPhone('abc')).toBe(false);
  });

  it('aplica máscara enquanto digita', () => {
    expect(maskPhone('3')).toBe('(3');
    expect(maskPhone('349')).toBe('(34) 9');
    expect(maskPhone('3433334444')).toBe('(34) 3333-4444');
    expect(maskPhone('34999999999')).toBe('(34) 99999-9999');
    expect(formatPhone('34999999999')).toBe('(34) 99999-9999');
  });
});
