import { Link } from 'react-router-dom';
import { EVENT } from '@/config/event';
import { useAsync } from '@/hooks/useAsync';
import { getAdminStats } from '@/services/adminData';
import { Icon } from '@/components/ui/Icon';
import type { IconName } from '@/components/ui/icons.generated';
import { btn, field } from '@/components/ui/styles';
import { PixSettings } from '@/components/admin/PixSettings';

const card = 'bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-6 flex flex-col justify-between gap-gutter-sm';

function Kpi({ title, icon, value, note, loading }: { title: string; icon: IconName; value: number | null; note?: string; loading: boolean }) {
  return (
    <article className={card}>
      <header className="flex items-center justify-between">
        <h2 className="font-label text-label-md text-light-on-surface-variant">{title}</h2>
        <Icon name={icon} className="text-light-primary text-[20px]" />
      </header>
      <div>
        <p className="font-headline text-display-md-mobile text-light-on-surface tabular-nums" aria-busy={loading}>
          {value === null ? '–' : value}
        </p>
        {note && <p className="font-body text-label-sm text-light-outline mt-1">{note}</p>}
      </div>
    </article>
  );
}

const shortcuts: { to: string; icon: IconName; title: string; text: string }[] = [
  { to: '/admin/presentes', icon: 'add_box', title: 'Cadastrar presentes', text: 'Adicione novos itens, fotos, categorias e links de lojas online.' },
  { to: '/admin/convidados', icon: 'group', title: 'Lista de convidados', text: 'Veja quem já confirmou presença, telefones e acompanhantes.' },
  { to: '/admin/lista', icon: 'checklist', title: 'Visualizar lista de presentes', text: 'Confira quais presentes estão disponíveis e quais já foram reservados.' },
];

/** Dashboard: 4 indicadores, 3 atalhos e a configuração do PIX. */
export function Dashboard() {
  const { data, loading, error, reload } = useAsync(getAdminStats, []);

  return (
    <>
      <section className="mb-8">
        <h1 className="font-display text-display-md-mobile sm:text-display-md text-light-on-surface mb-2">Olá, {EVENT.couple}</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant">
          Acompanhe as confirmações de presença e gerencie os presentes do chá de casa nova.
        </p>
      </section>

      {error && (
        <div className="mb-6 flex items-center gap-gutter-sm">
          <p role="alert" className={field.error}>{error}</p>
          <button type="button" onClick={reload} className={btn.tonal}>Tentar de novo</button>
        </div>
      )}

      <section aria-label="Resumo do evento" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md mb-10 items-stretch">
        <Kpi title="Presentes cadastrados" icon="inventory_2" value={data?.totalProducts ?? null} loading={loading} />
        <Kpi title="Presentes reservados" icon="redeem" value={data?.reservedProducts ?? null} loading={loading} />
        <Kpi title="Convidados confirmados" icon="person_check" value={data?.confirmedGuests ?? null} loading={loading} />
        <Kpi title="Total de pessoas" icon="groups" value={data?.totalPeople ?? null} note="Incluindo acompanhantes" loading={loading} />
      </section>

      <section aria-label="Atalhos administrativos" className="mb-10">
        <h2 className="font-headline text-headline-md text-light-on-surface mb-4">O que você quer fazer?</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {shortcuts.map((s) => (
            <Link
              key={s.to} to={s.to}
              className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-6 flex flex-col justify-between gap-gutter-md hover:border-light-primary transition-colors duration-state-change"
            >
              <header className="flex items-center justify-between">
                <span className="w-11 h-11 rounded-md bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                  <Icon name={s.icon} className="text-[22px]" />
                </span>
                <Icon name="arrow_forward" className="text-light-outline text-[20px]" />
              </header>
              <div>
                <h3 className="font-headline text-title-lg text-light-on-surface mb-1">{s.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">{s.text}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <PixSettings />
    </>
  );
}
