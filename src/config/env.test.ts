import { describe, expect, it } from 'vitest';
import { looksLikeSecretKey } from './env';

const jwt = (role: string) => {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256' })}.${b64({ role })}.assinatura`;
};

describe('looksLikeSecretKey', () => {
  it('detecta chave secreta nova e service_role legada', () => {
    expect(looksLikeSecretKey('sb_secret_abc123')).toBe(true);
    expect(looksLikeSecretKey(jwt('service_role'))).toBe(true);
  });
  it('aceita chave publishable e anon', () => {
    expect(looksLikeSecretKey('sb_publishable_abc123')).toBe(false);
    expect(looksLikeSecretKey(jwt('anon'))).toBe(false);
    expect(looksLikeSecretKey('qualquer-coisa')).toBe(false);
  });
});
