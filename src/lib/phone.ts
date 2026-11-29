/** Telefones brasileiros: DDD + número (celular com 9 dígitos ou fixo com 8). */

/** Somente dígitos, sem o código do país (55). */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return /^55\d{10,11}$/.test(digits) ? digits.slice(2) : digits;
}

/** Mesma regra do banco: DDD 11–99 e celular começando em 9 ou fixo começando em 2–9. */
export function isValidPhone(raw: string): boolean {
  return /^[1-9][1-9](9\d{8}|[2-9]\d{7})$/.test(normalizePhone(raw));
}

/** Máscara enquanto digita: (34) 99999-9999 ou (34) 3333-4444. */
export function maskPhone(raw: string): string {
  const d = normalizePhone(raw).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Exibição de um telefone já normalizado (somente dígitos). */
export const formatPhone = maskPhone;
