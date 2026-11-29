import { describe, expect, it } from 'vitest';
import { AppError, toAppError } from './errors';

describe('toAppError', () => {
  it('mapeia violação de FK para "em uso"', () => {
    expect(toAppError({ code: '23503', message: 'violates foreign key constraint' }).code).toBe('in_use');
  });
  it('mapeia duplicidade, check e RLS', () => {
    expect(toAppError({ code: '23505' }).code).toBe('duplicate');
    expect(toAppError({ code: '23514' }).code).toBe('invalid');
    expect(toAppError({ code: '42501' }).code).toBe('forbidden');
    expect(toAppError({ message: 'new row violates row-level security policy' }).code).toBe('forbidden');
  });
  it('mapeia sessão expirada e rede', () => {
    expect(toAppError({ message: 'JWT expired' }).code).toBe('session_expired');
    expect(toAppError(new TypeError('Failed to fetch')).code).toBe('network');
  });
  it('mantém AppError e usa o texto padrão no desconhecido', () => {
    const original = new AppError('x', 'custom');
    expect(toAppError(original)).toBe(original);
    expect(toAppError({ message: 'boom' }, 'Falhou.').message).toBe('Falhou.');
  });
  it('nunca vaza mensagem técnica ao usuário', () => {
    expect(toAppError({ message: 'relation "guests" does not exist' }).message).not.toMatch(/relation|guests/);
  });
});
