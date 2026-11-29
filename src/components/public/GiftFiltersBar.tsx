import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { field } from '@/components/ui/styles';
import { hasActiveFilters, hasPriceFilter, type GiftFilters, type SortKey } from '@/lib/giftFilters';
import { formatBRL, pluralize } from '@/lib/format';
import { parseMoney } from '@/lib/money';

export interface FilterCategory {
  id: string;
  name: string;
}

interface Props {
  filters: GiftFilters;
  categories: FilterCategory[];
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

const chip = 'filter-chip inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-md transition-colors duration-state-change';
const chipOn = `${chip} bg-light-primary text-light-on-primary`;
const chipOff = `${chip} bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant/70 hover:bg-light-surface-container`;
const chipTint = `${chip} bg-light-secondary-container text-light-on-secondary-container border border-light-primary/60`;

/** "R$ 150" quando o valor é inteiro, "R$ 89,90" quando não é. */
function brl(value: number): string {
  return Number.isInteger(value) ? formatBRL(value).replace(/,00$/, '') : formatBRL(value);
}

function priceLabel(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${brl(min)} – ${brl(max)}`;
  if (min !== null) return `A partir de ${brl(min)}`;
  if (max !== null) return `Até ${brl(max)}`;
  return 'Preço';
}

/**
 * Categorias, preço, disponibilidade, busca e ordenação da lista de presentes.
 * Visual discreto: chips numa linha, busca num ícone, preço num painel que abre sob demanda.
 */
export function GiftFiltersBar({ filters, categories, onChange, onClear, resultCount, someWithoutPrice }: Props) {
  const panelId = useId();
  const searchRowId = useId();

  // O texto digitado fica aqui; só o valor já interpretado sobe para a página.
  const [minText, setMinText] = useState('');
  const [maxText, setMaxText] = useState('');
  const [panelOpen, setPanelOpen] = useState(false);
  const [searchToggled, setSearchToggled] = useState(false);

  const chipRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const minRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const minParsed = parseMoney(minText);
  const maxParsed = parseMoney(maxText);
  const rangeInverted =
    typeof minParsed === 'number' && typeof maxParsed === 'number' && minParsed > maxParsed;
  const priceInvalid = minParsed === 'invalid' || maxParsed === 'invalid' || rangeInverted;

  const searchOpen = searchToggled || filters.query !== '';
  const priceOn = hasPriceFilter(filters);
  const availableOnly = filters.availability === 'available';
  const active = hasActiveFilters(filters);

  // Se os filtros foram limpos por fora (ex.: botão da tela vazia), esvazia o texto dos campos de preço.
  useEffect(() => {
    if (filters.minPrice === null && typeof parseMoney(minText) === 'number') setMinText('');
    if (filters.maxPrice === null && typeof parseMoney(maxText) === 'number') setMaxText('');
  }, [filters.minPrice, filters.maxPrice, minText, maxText]);

  function closePanel(returnFocus: boolean) {
    setPanelOpen(false);
    // Texto que não é número não vale como filtro: não deixa a caixa "suja" para a próxima abertura.
    if (minParsed === 'invalid') setMinText('');
    if (maxParsed === 'invalid') setMaxText('');
    if (returnFocus) chipRef.current?.focus();
  }

  // Painel de preço: Esc fecha (devolvendo o foco ao chip); clicar fora também fecha.
  useEffect(() => {
    if (!panelOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (chipRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      closePanel(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanel(true);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelOpen, minText, maxText]);

  useEffect(() => {
    if (panelOpen) minRef.current?.focus();
  }, [panelOpen]);

  useEffect(() => {
    if (searchToggled) searchRef.current?.focus();
  }, [searchToggled]);

  function setPrice(kind: 'min' | 'max', text: string) {
    if (kind === 'min') setMinText(text);
    else setMaxText(text);
    const parsed = parseMoney(text);
    const value = typeof parsed === 'number' ? parsed : null;
    onChange({ ...filters, [kind === 'min' ? 'minPrice' : 'maxPrice']: value });
  }

  function clearPrice() {
    setMinText('');
    setMaxText('');
    onChange({ ...filters, minPrice: null, maxPrice: null });
  }

  function toggleSearch() {
    if (searchOpen) {
      setSearchToggled(false);
      if (filters.query !== '') onChange({ ...filters, query: '' });
    } else {
      setSearchToggled(true);
    }
  }

  function clearAll() {
    setMinText('');
    setMaxText('');
    setPanelOpen(false);
    setSearchToggled(false);
    onClear();
  }

  return (
    <section aria-label="Filtros e ordenação" className="flex flex-col gap-gutter-md mb-8">
      <div className="flex items-start gap-gutter-sm">
        <div className="flex flex-1 min-w-0 flex-wrap items-center gap-gutter-sm">
          {categories.length > 0 && (
            <>
              <button type="button" aria-pressed={filters.category === 'all'} onClick={() => onChange({ ...filters, category: 'all' })} className={filters.category === 'all' ? chipOn : chipOff}>
                Todos
              </button>
              {categories.map((c) => (
                <button key={c.id} type="button" aria-pressed={filters.category === c.id} onClick={() => onChange({ ...filters, category: c.id })} className={filters.category === c.id ? chipOn : chipOff}>
                  {c.name}
                </button>
              ))}
              <span aria-hidden="true" className="hidden sm:block w-px h-6 bg-light-outline-variant mx-1" />
            </>
          )}

          <button
            ref={chipRef}
            type="button"
            aria-expanded={panelOpen}
            aria-controls={panelId}
            onClick={() => (panelOpen ? closePanel(false) : setPanelOpen(true))}
            className={priceOn ? chipTint : chipOff}
          >
            {priceLabel(filters.minPrice, filters.maxPrice)}
            <Icon name="expand_more" className="text-[18px]" />
          </button>

          <button
            type="button"
            aria-pressed={availableOnly}
            onClick={() => onChange({ ...filters, availability: availableOnly ? 'all' : 'available' })}
            className={availableOnly ? chipTint : chipOff}
          >
            {availableOnly && <Icon name="check" className="text-[18px]" />}
            Só disponíveis
          </button>
        </div>

        <button
          type="button"
          onClick={toggleSearch}
          aria-label={searchOpen ? 'Fechar busca' : 'Buscar presente'}
          aria-expanded={searchOpen}
          aria-controls={searchRowId}
          className={`w-10 h-10 shrink-0 rounded-full inline-flex items-center justify-center border transition-colors duration-state-change ${
            searchOpen
              ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary/60'
              : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant/70 hover:bg-light-surface-container'
          }`}
        >
          <Icon name={searchOpen ? 'close' : 'search'} className="text-[20px]" />
        </button>
      </div>

      {panelOpen && (
        <div
          ref={panelRef}
          id={panelId}
          role="group"
          aria-label="Faixa de preço"
          className="w-full max-w-xs bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-lg p-4 shadow-sm"
        >
          <div className="flex items-center gap-gutter-sm">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="gift-min" className="sr-only">Preço mínimo</label>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-body text-body-md text-light-outline pointer-events-none" aria-hidden="true">R$</span>
              <input
                ref={minRef} id="gift-min" type="text" inputMode="decimal" autoComplete="off" value={minText} placeholder="mínimo"
                aria-invalid={minParsed === 'invalid' || rangeInverted} onChange={(e) => setPrice('min', e.target.value)}
                className={`${field.input} pl-10 tabular-nums`}
              />
            </div>
            <span aria-hidden="true" className="text-light-outline">–</span>
            <div className="relative flex-1 min-w-0">
              <label htmlFor="gift-max" className="sr-only">Preço máximo</label>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-body text-body-md text-light-outline pointer-events-none" aria-hidden="true">R$</span>
              <input
                id="gift-max" type="text" inputMode="decimal" autoComplete="off" value={maxText} placeholder="máximo"
                aria-invalid={maxParsed === 'invalid' || rangeInverted} onChange={(e) => setPrice('max', e.target.value)}
                className={`${field.input} pl-10 tabular-nums`}
              />
            </div>
          </div>

          {(minParsed === 'invalid' || maxParsed === 'invalid') && (
            <p role="alert" className={`${field.error} mt-3`}>Use apenas números, por exemplo 150 ou 89,90.</p>
          )}
          {rangeInverted && (
            <p role="alert" className={`${field.error} mt-3`}>O preço mínimo está maior que o máximo.</p>
          )}
          {priceOn && someWithoutPrice && !priceInvalid && (
            <p className={`${field.hint} mt-3`}>Presentes ainda sem preço estimado não aparecem quando há filtro de preço.</p>
          )}

          <div className="mt-3 flex items-center justify-between">
            <button type="button" onClick={clearPrice} className="font-label text-label-md text-light-on-surface-variant hover:underline underline-offset-2">
              Limpar
            </button>
            <button
              type="button" onClick={() => closePanel(true)} disabled={priceInvalid}
              className="font-label text-label-md font-semibold text-light-primary hover:underline underline-offset-2 disabled:opacity-50 disabled:no-underline"
            >
              Pronto
            </button>
          </div>
        </div>
      )}

      {searchOpen && (
        <div id={searchRowId} className="relative">
          <label htmlFor="gift-search" className="sr-only">Buscar presente</label>
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-light-outline pointer-events-none" />
          <input
            ref={searchRef} id="gift-search" type="search" value={filters.query} autoComplete="off" maxLength={80}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Ex.: panela, toalha…" className={`${field.input} pl-10`}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1">
          <p role="status" aria-live="polite" className="font-body text-body-md text-light-on-surface-variant">
            {resultCount === 0 ? 'Nenhum presente' : pluralize(resultCount, 'presente', 'presentes')}
          </p>
          {active && (
            <button type="button" onClick={clearAll} className="font-label text-label-md text-light-primary hover:underline underline-offset-2">
              Limpar filtros
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-1.5 font-body text-body-md text-light-on-surface-variant shrink-0">
          Ordenar:
          <span className="relative inline-flex items-center">
            <select
              value={filters.sort}
              onChange={(e) => onChange({ ...filters, sort: e.target.value as SortKey })}
              className="appearance-none bg-none bg-transparent border-0 pl-0 pr-6 py-1 font-label text-label-md font-semibold text-light-primary cursor-pointer focus:ring-0 focus-visible:underline"
            >
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <Icon name="expand_more" className="absolute right-0 top-1/2 -translate-y-1/2 text-[20px] text-light-primary pointer-events-none" />
          </span>
        </label>
      </div>
    </section>
  );
}
