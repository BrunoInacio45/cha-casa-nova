import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { EVENT } from '@/config/event';
import { useGuest } from '@/contexts/GuestContext';
import { Icon } from '@/components/ui/Icon';
import { MyGiftsModal } from './MyGiftsModal';

const navLink = 'px-3 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change';
const navActive = `${navLink} bg-light-secondary-container text-light-on-secondary-container`;
const navIdle = `${navLink} text-light-on-surface-variant hover:bg-light-surface-container`;

/** Cabeçalho, rodapé e "Meus presentes" compartilhados pelas páginas públicas. */
export function PublicLayout() {
  const { deviceProfile, myGifts, openMyGifts, ready } = useGuest();
  const location = useLocation();
  const navigate = useNavigate();

  // Compatível com o link do Stitch: /presentes?meus-presentes=1 abre a janela direto.
  useEffect(() => {
    if (!ready || !deviceProfile) return;
    const params = new URLSearchParams(location.search);
    if (params.get('meus-presentes') === '1') {
      openMyGifts();
      params.delete('meus-presentes');
      navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
    }
  }, [ready, deviceProfile, location.search, location.pathname, navigate, openMyGifts]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-light-surface/95 border-b border-light-outline-variant/40">
        <div className="max-w-5xl mx-auto px-page-margin sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-sm">
          <Link to="/" className="font-headline text-title-md text-light-on-surface tracking-tight flex items-center gap-gutter-xs">
            <span>{EVENT.couple}</span>
          </Link>
          <nav aria-label="Navegação principal" className="flex items-center gap-gutter-sm sm:gap-gutter-md">
            <NavLink to="/" end className={({ isActive }) => (isActive ? navActive : navIdle)}>
              Início
            </NavLink>
            <NavLink to="/presentes" className={({ isActive }) => (isActive ? navActive : navIdle)}>
              Lista de presentes
            </NavLink>
            {deviceProfile && (
              <button
                type="button"
                onClick={openMyGifts}
                className="px-3 py-1.5 rounded-full border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container font-label text-label-md transition-colors duration-state-change inline-flex items-center gap-1"
              >
                <span>Meus presentes</span>
                <span
                  aria-label={`${myGifts.length} ${myGifts.length === 1 ? 'presente' : 'presentes'}`}
                  className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums"
                >
                  {myGifts.length}
                </span>
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-light-outline-variant/40 bg-light-surface-container-low/50 py-6">
        <div className="max-w-5xl mx-auto px-page-margin sm:px-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-light-on-surface-variant">
          <p className="font-body text-body-md">
            {EVENT.couple} · {EVENT.title} · {EVENT.dateShort}
          </p>
          <Link
            to="/admin"
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change inline-flex items-center gap-1"
          >
            <Icon name="lock" className="text-[16px]" />
            <span>Área do casal</span>
          </Link>
        </div>
      </footer>

      <MyGiftsModal />
    </div>
  );
}
