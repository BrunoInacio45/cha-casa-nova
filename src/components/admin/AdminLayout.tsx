import { Link, NavLink, Outlet } from 'react-router-dom';
import { EVENT } from '@/config/event';
import { useAuth } from '@/contexts/AuthContext';
import { Icon } from '@/components/ui/Icon';

const items = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/presentes', label: 'Cadastrar presentes', end: false },
  { to: '/admin/convidados', label: 'Lista de convidados', end: false },
  { to: '/admin/lista', label: 'Visualizar lista', end: false },
];

const desktopBase = 'px-3.5 py-1.5 rounded-full font-label text-label-md';
const mobileBase = 'px-3 py-1.5 rounded-full font-label text-label-sm whitespace-nowrap';

/** Cabeçalho do painel (igual ao Stitch) + botão Sair. */
export function AdminLayout() {
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant/50">
        <div className="max-w-6xl mx-auto px-page-margin sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Link to="/admin" className="font-headline text-title-md text-light-on-surface whitespace-nowrap">{EVENT.couple}</Link>
            <span className="hidden sm:inline px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
              Painel do casal
            </span>
          </div>
          <nav aria-label="Navegação administrativa" className="hidden md:flex items-center gap-gutter-xs">
            {items.map((i) => (
              <NavLink
                key={i.to} to={i.to} end={i.end}
                className={({ isActive }) =>
                  `${desktopBase} ${isActive ? 'bg-light-secondary-container text-light-on-secondary-container' : 'text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-state-change'}`
                }
              >
                {i.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-gutter-xs">
            <Link
              to="/"
              className="inline-flex items-center gap-1 whitespace-nowrap px-3.5 py-1.5 rounded-full border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container font-label text-label-md transition-colors duration-state-change"
            >
              <Icon name="open_in_new" className="text-[16px]" />
              <span>Ver convite</span>
            </Link>
            <button
              type="button" onClick={() => void signOut()}
              className="inline-flex items-center gap-1 whitespace-nowrap px-3.5 py-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container font-label text-label-md transition-colors duration-state-change"
            >
              <Icon name="logout" className="text-[16px]" />
              <span>Sair</span>
            </button>
          </div>
        </div>
        <nav aria-label="Navegação administrativa mobile" className="md:hidden border-t border-light-outline-variant/40 px-page-margin py-2 flex items-center gap-gutter-xs overflow-x-auto">
          {items.map((i) => (
            <NavLink
              key={i.to} to={i.to} end={i.end}
              className={({ isActive }) =>
                `${mobileBase} ${isActive ? 'bg-light-secondary-container text-light-on-secondary-container' : 'text-light-on-surface-variant'}`
              }
            >
              {i.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin sm:px-gutter-lg py-8 sm:py-12">
        <Outlet />
      </main>
    </div>
  );
}

export function AdminPageTitle({ title, subtitle, aside }: { title: string; subtitle: string; aside?: React.ReactNode }) {
  return (
    <section className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
      <div>
        <h1 className="font-display text-display-md-mobile sm:text-display-md text-light-on-surface mb-2">{title}</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant">{subtitle}</p>
      </div>
      {aside}
    </section>
  );
}

export function TotalPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="inline-flex items-center gap-gutter-md px-4 py-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60">
      <span className="font-label text-label-md text-light-on-surface-variant">{label}</span>
      <span className="font-headline text-title-lg text-light-primary tabular-nums">{value}</span>
    </div>
  );
}
