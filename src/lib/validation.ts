import { isValidPhone } from './phone';

export function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** "Nome completo": ao menos duas palavras. Mensagens em português. */
export function validateFullName(value: string): string | null {
  const name = cleanText(value);
  if (name === '') return 'Informe seu nome completo.';
  if (name.split(' ').length < 2) return 'Informe nome e sobrenome.';
  if (name.length < 3 || name.length > 120) return 'O nome deve ter entre 3 e 120 caracteres.';
  return null;
}

export function validatePhone(value: string): string | null {
  if (value.trim() === '') return 'Informe seu telefone com DDD.';
  if (!isValidPhone(value)) return 'Telefone inválido. Use DDD + número, por exemplo (34) 99999-9999.';
  return null;
}

export function validateCompanionName(value: string): string | null {
  const name = cleanText(value);
  if (name.length < 2) return 'Informe o nome do acompanhante.';
  if (name.length > 120) return 'O nome é muito longo.';
  return null;
}

/** Somente http(s): bloqueia javascript:, data: etc. */
export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
