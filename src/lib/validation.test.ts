import { describe, expect, it } from 'vitest';
import { cleanText, isHttpUrl, validateCompanionName, validateFullName, validatePhone } from './validation';

describe('validation', () => {
  it('cleanText colapsa espaços', () => {
    expect(cleanText('  Ana   Clara \n Souza ')).toBe('Ana Clara Souza');
  });

  it('nome completo exige nome e sobrenome', () => {
    expect(validateFullName('')).not.toBeNull();
    expect(validateFullName('Ana')).toBe('Informe nome e sobrenome.');
    expect(validateFullName('Ana Souza')).toBeNull();
    expect(validateFullName('A '.repeat(80))).not.toBeNull();
  });

  it('telefone usa a mesma regra do banco', () => {
    expect(validatePhone('')).not.toBeNull();
    expect(validatePhone('123')).not.toBeNull();
    expect(validatePhone('(34) 99999-9999')).toBeNull();
  });

  it('acompanhante exige nome', () => {
    expect(validateCompanionName(' ')).not.toBeNull();
    expect(validateCompanionName('Pedro')).toBeNull();
  });

  it('só aceita URLs http(s)', () => {
    expect(isHttpUrl('https://loja.com/produto')).toBe(true);
    expect(isHttpUrl('http://loja.com')).toBe(true);
    expect(isHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpUrl('data:text/html,<script>')).toBe(false);
    expect(isHttpUrl('loja.com')).toBe(false);
  });
});
