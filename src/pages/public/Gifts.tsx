import { useCallback, useEffect, useMemo, useState } from 'react';
import { useGuest } from '@/contexts/GuestContext';
import { useAsync } from '@/hooks/useAsync';
import { listGifts } from '@/services/gifts';
import { GiftCard } from '@/components/public/GiftCard';
import { IdentifyModal } from '@/components/public/IdentifyModal';
import { ReserveModal } from '@/components/public/ReserveModal';
import { StoresModal } from '@/components/public/StoresModal';
import { PixSection } from '@/components/public/PixSection';
import { GiftFiltersBar } from '@/components/public/GiftFiltersBar';
import { applyGiftFilters, DEFAULT_FILTERS, type GiftFilters } from '@/lib/giftFilters';
import { StateMessage } from '@/components/ui/States';
import { EVENT } from '@/config/event';
import type { Gift } from '@/types/domain';

const chip = 'filter-chip px-4 py-2 rounded-full font-label text-label-md transition-colors duration-state-change';
const chipOn = `${chip} bg-light-primary text-light-on-primary`;
const chipOff = `${chip} bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant/70 hover:bg-light-surface-container`;

/** Lista de presentes (grade de cards). Layout do Stitch: lista_de_presentes_presentes.html. */
/** Ordem do protótipo para as categorias padrão; as criadas depois vêm em ordem alfabética. */
const CATEGORY_ORDER = ['Cozinha', 'Banheiro', 'Quarto', 'Lavanderia', 'Sala', 'Outros'];
function byCategoryOrder(a: { name: string }, b: { name: string }): number {
  const ia = CATEGORY_ORDER.indexOf(a.name);
  const ib = CATEGORY_ORDER.indexOf(b.name);
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  return a.name.localeCompare(b.name, 'pt-BR');
}

export function Gifts() {
  const { token, profile, ready, giftsVersion } = useGuest();
  const { data: gifts, loading, error, reload } = useAsync(() => listGifts(token), [token, ready, giftsVersion]);

  const [filters, setFilters] = useState<GiftFilters>(DEFAULT_FILTERS);
  const [pending, setPending] = useState<Gift | null>(null); // clicou em "Vou levar!" e falta se identificar
  const [identifyOpen, setIdentifyOpen] = useState(false);
  const [reserving, setReserving] = useState<Gift | null>(null);
  const [storesFor, setStoresFor] = useState<Gift | null>(null);

  // Recarrega ao voltar o foco para a aba, para refletir presentes escolhidos por outras pessoas.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') reload();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const g of gifts ?? []) seen.set(g.categoryId, g.categoryName);
    return [...seen.entries()].map(([id, name]) => ({ id, name })).sort(byCategoryOrder);
  }, [gifts]);

  // Se a categoria escolhida deixou de existir na lista, volta para "Todos".
  const activeCategory = filters.category !== 'all' && !categories.some((c) => c.id === filters.category) ? 'all' : filters.category;
  const effective = useMemo<GiftFilters>(() => ({ ...filters, category: activeCategory }), [filters, activeCategory]);
  const setCategory = useCallback((id: string) => setFilters((f) => ({ ...f, category: id })), []);
  const clearFilters = useCallback(() => setFilters((f) => ({ ...DEFAULT_FILTERS, sort: f.sort })), []);
  const visible = useMemo(() => applyGiftFilters(gifts ?? [], effective), [gifts, effective]);
  const someWithoutPrice = useMemo(() => (gifts ?? []).some((g) => g.estimatedPrice === null), [gifts]);

  const handleReserve = useCallback(
    (gift: Gift) => {
      if (profile) setReserving(gift);
      else {
        setPending(gift);
        setIdentifyOpen(true);
      }
    },
    [profile],
  );

  const firstLoad = loading && !gifts;

  return (
    <div className="max-w-5xl w-full mx-auto px-page-margin sm:px-gutter-lg py-8 sm:py-12">
      <section className="max-w-2xl mb-8">
        <p className="font-label text-label-md uppercase tracking-widest text-light-primary mb-2">
          {EVENT.couple} · {EVENT.title}
        </p>
        <h1 className="font-display text-display-md-mobile sm:text-display-md text-light-on-surface text-balance mb-3">
          Uma ajudinha para o nosso novo cantinho
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          Separamos algumas sugestões de coisas que vão fazer parte dessa nova fase. Escolha o que mais gostar!
        </p>
      </section>

      {categories.length > 0 && (
        <section aria-label="Filtrar por categoria" className="mb-8">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button type="button" aria-pressed={activeCategory === 'all'} onClick={() => setCategory('all')} className={activeCategory === 'all' ? chipOn : chipOff}>
              Todos
            </button>
            {categories.map((c) => (
              <button key={c.id} type="button" aria-pressed={activeCategory === c.id} onClick={() => setCategory(c.id)} className={activeCategory === c.id ? chipOn : chipOff}>
                {c.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {(gifts ?? []).length > 0 && (
        <GiftFiltersBar
          filters={effective}
          onChange={setFilters}
          onClear={clearFilters}
          resultCount={visible.length}
          someWithoutPrice={someWithoutPrice}
        />
      )}

      <section aria-label="Catálogo de presentes" aria-busy={loading} className="mb-14">
        {firstLoad ? (
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-3 gap-gutter-md sm:gap-gutter-lg" role="status" aria-label="Carregando presentes">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg overflow-hidden animate-pulse-soft">
                <div className="aspect-square bg-light-surface-container-low" />
                <div className="p-4 flex flex-col gap-gutter-sm">
                  <div className="h-4 w-3/4 rounded bg-light-surface-container" />
                  <div className="h-3 w-full rounded bg-light-surface-container-low" />
                  <div className="h-9 w-full rounded-full bg-light-surface-container-low mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : error && !gifts ? (
          <StateMessage icon="error" title="Não conseguimos carregar a lista" action={{ label: 'Tentar de novo', onClick: reload }}>
            {error}
          </StateMessage>
        ) : (gifts ?? []).length === 0 ? (
          <StateMessage icon="redeem" title="A lista ainda está sendo preparada">
            Em breve teremos algumas sugestões por aqui. Volte daqui a pouco!
          </StateMessage>
        ) : visible.length === 0 ? (
          <StateMessage icon="redeem" title="Nenhum presente encontrado" action={{ label: 'Limpar filtros', onClick: () => { clearFilters(); } }}>
            Nenhum presente combina com esses filtros. Tente outra busca ou veja a lista completa.
          </StateMessage>
        ) : (
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-3 gap-gutter-md sm:gap-gutter-lg items-stretch">
            {visible.map((gift) => (
              <GiftCard key={gift.id} gift={gift} onReserve={handleReserve} onShowStores={setStoresFor} />
            ))}
          </div>
        )}
      </section>

      <PixSection />

      <IdentifyModal
        open={identifyOpen}
        title="Antes de reservar"
        description="Informe seu nome e telefone para sabermos quem vai levar esse presente."
        onClose={() => { setIdentifyOpen(false); setPending(null); }}
        onDone={() => {
          setIdentifyOpen(false);
          if (pending) setReserving(pending);
          setPending(null);
        }}
      />
      <ReserveModal gift={reserving} onClose={() => setReserving(null)} onChanged={reload} />
      <StoresModal
        open={storesFor !== null}
        onClose={() => setStoresFor(null)}
        productName={storesFor?.name ?? ''}
        stores={storesFor?.stores ?? []}
      />
    </div>
  );
}
