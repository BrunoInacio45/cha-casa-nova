const dateTime = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso)).replace(',', ' às');
}

export function pluralize(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 129.9 → "R$ 129,90". */
export function formatBRL(value: number): string {
  return brl.format(value).replace(/ /g, ' ');
}
