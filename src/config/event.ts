/**
 * Dados do evento: ÚNICO lugar para alterar data, horário, local e textos fixos do convite.
 * (Chave PIX e QR Code NÃO ficam aqui: são configurados no painel administrativo.)
 */
const venue = {
  name: 'Condomínio Debran Residence',
  street: 'Rua Honório Pires França, 427',
  city: 'Uberaba - MG',
} as const;

export const EVENT = {
  couple: 'Bruno & Wdi',
  title: 'Chá de Casa Nova',
  /** Início do evento (horário de Brasília). */
  startsAt: '2027-01-09T17:00:00-03:00',
  dateLong: '09 de janeiro de 2027',
  dateShort: '09 jan 2027',
  timeLabel: 'A partir das 17h',
  venue,
  /** Mensagem obrigatória sobre bebidas. */
  drinksMessage: 'Fique à vontade para levar sua bebida alcoólica.',
  /** Link do Google Maps com a busca pelo endereço. */
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${venue.street}, ${venue.city}`,
  )}`,
} as const;
