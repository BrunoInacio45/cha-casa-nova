import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { hasActiveFilters, type Availability, type GiftFilters, type SortKey } from '@/lib/giftFilters';
import { parseMoney } from '@/lib/money';
import { pluralize } from '@/lib/format';

interface Props {
  filters: GiftFilters;
  onChange: (next: GiftFilters) => void;
  onClear: () => void;
  /** Quantos presentes aparecem com os filtros atuais. */
  resultCount: number;
  /** Algum presente cadastrado ainda não tem preço estimado? (explica por que somem com filtro de preço) */
  someWithoutPrice: boolean;
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'price-asc', label: 'Menor preço' },
  { value: 'price-desc', label: 'Maior preço' },
  { value: 'name', label: 'Nome (A–Z)' },
];

const AVAILABILITY_OPTIONS: { value: Availability; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'available', label: 'Disponíveis' },
  { value: 'reserved', label: 'Já escolhidos' },
];

const select = `${field.input} appearance-none pr-9`;

/** Busca, faixa de preço, disponibilidade e ordenação da lista de presentes. */
export function GiftFiltersBar({ filters, onChange, onClear, resultCount, someWithoutPrice }: Props) {
  // O texto digitado fica aqui; só o valor já interpretado sobe para a página.
  const [minText, setMinText] = useState('');
  const [maxText, setMaxText] = useState('');
  const minParsed = parseMoney(minText);
  const maxParsed = parseMoney(maxText);
  const rangeInverted =
    typeof minParsed === 'number' && typeof maxParsed === 'number' && minParsed > maxParsed;

  function setPrice(kind: 'min' | 'max', text: string) {
    if (kind === 'min') setMinText(text);
    else setMaxText(text);
    const parsed = parseMoney(text);
    const value = typeof parsed === 'number' ? parsed : null;
    onChange({ ...filters, [kind === 'min' ? 'minPrice' : 'maxPrice']: value });
  }

  function clear() {
    setMinText('');
    setMaxText('');
    onClear();
  }

  const active = hasActiveFilters(filters) || minText !== '' || maxText !== '';
  const priceFilterOn = filters.minPrice !== null || filters.maxPrice !== null;

  return (
    <section aria-label="Filtros e ordenação" className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-4 sm:p-5 mb-8">
      <div className="grid grid-cols-1 sm:grid-cols-6 lg:grid-cols-12 gap-gutter-md">
        <div className="sm:col-span-6 lg:col-span-5 flex flex-col gap-gutter-xs">
          <label htmlFor="gift-search" className={field.label}>Buscar presente</label>
          <div className="relative">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-light-outline pointer-events-none" />
            <input
              id="gift-search" type="search" value={filters.query} autoComplete="off" maxLength={80}
              onChange={(e) => onChange({ ...filters, query: e.target.value })}
              placeholder="Ex.: panela, toalha…" className={`${field.input} pl-10`}
            />
          </div>
        </div>

        <div className="sm:col-span-3 lg:col-span-4 flex flex-col gap-gutter-xs">
          <label htmlFor="gift-sort" className={field.label}>Ordenar por</label>
          <div className="relative">
            <select id="gift-sort" value={filters.sort} onChange={(e) => onChange({ ...filters, sort: e.target.value as SortKey })} className={select}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <Icon name="expand_more" className="absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-light-outline pointer-events-none" />
          </div>
        </div>

        <div className="sm:col-span-3 lg:col-span-3 flex flex-col gap-gutter-xs">
          <label htmlFor="gift-availability" className={field.label}>Disponibilidade</label>
          <div className="relative">
            <select id="gift-availability" value={filters.availability} onChange={(e) => onChange({ ...filters, availability: e.target.value as Availability })} className={select}>
              {AVAILABILITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <Icon name="expand_more" className="absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-light-outline pointer-events-none" />
          </div>
        </div>

        <div className="sm:col-span-3 lg:col-span-3 flex flex-col gap-gutter-xs">
          <label htmlFor="gift-min" className={field.label}>Preço mínimo</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-body text-body-md text-light-outline pointer-events-none" aria-hidden="true">R$</span>
            <input
              id="gift-min" type="text" inputMode="decimal" autoComplete="off" value={minText} placeholder="0,00"
              aria-invalid={minParsed === 'invalid'} onChange={(e) => setPrice('min', e.target.value)}
              className={`${field.input} pl-11 tabular-nums`}
            />
          </div>
        </div>

        <div className="sm:col-span-3 lg:col-span-3 flex flex-col gap-gutter-xs">
          <label htmlFor="gift-max" className={field.label}>Preço máximo</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-body text-body-md text-light-outline pointer-events-none" aria-hidden="true">R$</span>
            <input
              id="gift-max" type="text" inputMode="decimal" autoComplete="off" value={maxText} placeholder="sem limite"
              aria-invalid={maxParsed === 'invalid' || rangeInverted} onChange={(e) => setPrice('max', e.target.value)}
              className={`${field.input} pl-11 tabular-nums`}
            />
          </div>
        </div>

        <div className="sm:col-span-6 lg:col-span-6 flex items-end justify-between lg:justify-end gap-gutter-md">
          <p role="status" aria-live="polite" className="font-body text-body-md text-light-on-surface-variant">
            {resultCount === 0 ? 'Nenhum presente' : pluralize(resultCount, 'presente', 'presentes')}
          </p>
          {active && (
            <button type="button" onClick={clear} className={btn.tonal}>Limpar filtros</button>
          )}
        </div>
      </div>

      {(minParsed === 'invalid' || maxParsed === 'invalid') && (
        <p role="alert" className={`${field.error} mt-3`}>Use apenas números nos preços, por exemplo 150 ou 89,90.</p>
      )}
      {rangeInverted && (
        <p role="alert" className={`${field.error} mt-3`}>O preço mínimo está maior que o máximo.</p>
      )}
      {priceFilterOn && someWithoutPrice && !rangeInverted && (
        <p className={`${field.hint} mt-3`}>Presentes ainda sem preço estimado não aparecem quando há filtro de preço.</p>
      )}
    </section>
  );
}
