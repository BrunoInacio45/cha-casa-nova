import { describe, expect, it } from 'vitest';
import { EVENT } from './event';

describe('EVENT', () => {
  it('traz os dados do convite', () => {
    expect(EVENT.couple).toBe('Bruno & Wdi');
    expect(EVENT.dateLong).toBe('09 de janeiro de 2027');
    expect(EVENT.timeLabel).toBe('A partir das 17h');
    expect(EVENT.venue.street).toBe('Rua Honório Pires França, 427');
    expect(EVENT.drinksMessage).toBe('Fique à vontade para levar sua bebida alcoólica.');
  });
  it('a data ISO corresponde à data exibida (09/01/2027, 17h em Brasília)', () => {
    const d = new Date(EVENT.startsAt);
    expect(d.toISOString()).toBe('2027-01-09T20:00:00.000Z');
  });
  it('o link do Maps busca o endereço', () => {
    const url = new URL(EVENT.mapsUrl);
    expect(url.hostname).toBe('www.google.com');
    expect(url.searchParams.get('query')).toContain('Honório Pires França, 427');
  });
});
