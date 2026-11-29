import { beforeEach, describe, expect, it } from 'vitest';
import { clearToken, generateToken, getOrCreateToken, getStoredToken, isValidToken } from './guestToken';

describe('guestToken', () => {
  beforeEach(() => {
    localStorage.clear();
    clearToken();
  });

  it('gera 43 caracteres base64url e valores diferentes', () => {
    const a = generateToken();
    const b = generateToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });

  it('valida formato', () => {
    expect(isValidToken(generateToken())).toBe(true);
    expect(isValidToken('curto')).toBe(false);
    expect(isValidToken(null)).toBe(false);
    expect(isValidToken('a'.repeat(31) + '!')).toBe(false);
  });

  it('cria uma vez e reutiliza', () => {
    expect(getStoredToken()).toBeNull();
    const first = getOrCreateToken();
    expect(getOrCreateToken()).toBe(first);
    expect(localStorage.getItem('bw_casanova_token_v1')).toBe(first);
  });

  it('ignora valor inválido no armazenamento e recria', () => {
    localStorage.setItem('bw_casanova_token_v1', 'lixo');
    const token = getOrCreateToken();
    expect(isValidToken(token)).toBe(true);
    expect(token).not.toBe('lixo');
  });

  it('clearToken remove o token', () => {
    getOrCreateToken();
    clearToken();
    expect(getStoredToken()).toBeNull();
  });
});
