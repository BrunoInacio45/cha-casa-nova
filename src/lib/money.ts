/**
 * Lê um valor em reais digitado por uma pessoa.
 * Aceita "129,90", "129.90", "1.299,90", "R$ 1299", "1299,9".
 * Retorna: número com 2 casas | null (campo vazio) | 'invalid'.
 */
export function parseMoney(raw: string): number | null | 'invalid' {
  const text = raw.replace(/R\$/gi, '').replace(/\s/g, '');
  if (text === '') return null;
  if (!/^[\d.,]+$/.test(text)) return 'invalid';

  let normalized: string;
  const hasDot = text.includes('.');
  const hasComma = text.includes(',');
  if (hasDot && hasComma) {
    // O último separador é o decimal; o outro é separador de milhar.
    const decimalSep = text.lastIndexOf(',') > text.lastIndexOf('.') ? ',' : '.';
    const thousandSep = decimalSep === ',' ? '.' : ',';
    const parts = text.split(decimalSep);
    if (parts.length !== 2) return 'invalid';
    const [intPart = '', decPart = ''] = parts;
    // A parte inteira só pode ter milhares bem formados: 1.299 / 12.345.678 (nunca 1.2.3).
    const groups = new RegExp(`^\\d{1,3}(\\${thousandSep}\\d{3})+$`);
    if (!groups.test(intPart)) return 'invalid';
    normalized = `${intPart.split(thousandSep).join('')}.${decPart}`;
  } else if (hasComma) {
    if (text.split(',').length > 2) return 'invalid';
    normalized = text.replace(',', '.');
  } else if (hasDot) {
    // "1.299" (grupos de 3) é milhar; "129.90" é decimal.
    normalized = /^\d{1,3}(\.\d{3})+$/.test(text) ? text.split('.').join('') : text;
    if (normalized.split('.').length > 2) return 'invalid';
  } else {
    normalized = text;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return 'invalid';
  const value = Number(normalized);
  if (!Number.isFinite(value) || value >= 1_000_000) return 'invalid';
  return Math.round(value * 100) / 100;
}

/** Valor para preencher o campo ao editar: 129.9 → "129,90". */
export function moneyToInput(value: number | null): string {
  return value === null ? '' : value.toFixed(2).replace('.', ',');
}
