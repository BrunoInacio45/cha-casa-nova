import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EVENT } from '@/config/event';
import { useGuest } from '@/contexts/GuestContext';
import { Icon } from '@/components/ui/Icon';
import { btn } from '@/components/ui/styles';
import { IdentifyModal } from '@/components/public/IdentifyModal';
import { RsvpModal } from '@/components/public/RsvpModal';
import { pluralize } from '@/lib/format';

/** Página inicial: o convite. Layout e textos seguem o protótipo do Stitch (convite_in_cio.html). */
export function Home() {
  const { profile, rsvp } = useGuest();
  const [identifyOpen, setIdentifyOpen] = useState(false);
  const [editingData, setEditingData] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);

  const confirmed = rsvp?.status === 'confirmed';
  const totalPeople = confirmed ? 1 + (rsvp?.companions.length ?? 0) : 0;

  function handleRsvpClick() {
    if (profile) setRsvpOpen(true);
    else setIdentifyOpen(true);
  }

  return (
    <>
      {/* Primeira dobra */}
      <section className="max-w-3xl mx-auto px-page-margin sm:px-gutter-lg pt-12 pb-10 sm:pt-20 sm:pb-14 text-center animate-fade-up relative">
        <div className="flex justify-center mb-5" aria-hidden="true">
          <svg width="72" height="24" viewBox="0 0 72 24" fill="none" className="text-light-primary">
            <path d="M4 16C12 6 20 6 28 14C36 22 44 4 52 12C58 18 64 10 68 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="36" cy="5" r="2.5" fill="currentColor" opacity="0.6" />
          </svg>
        </div>

        <p className="font-label text-label-md uppercase tracking-widest text-light-primary mb-3">{EVENT.title}</p>

        <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface tracking-tight mb-4 uppercase">
          {EVENT.couple}
        </h1>

        <p className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface text-balance mb-4">
          Um novo capítulo, uma casa cheia de histórias.
        </p>

        <p className="font-body text-body-lg text-light-on-surface-variant max-w-xl mx-auto text-pretty mb-8">
          Temos um novo cantinho e queremos celebrar esse momento com pessoas especiais. E você faz parte dessa história!
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-gutter-sm">
          <button type="button" onClick={handleRsvpClick} className={btn.hero}>
            <Icon name={confirmed ? 'check_circle' : 'celebration'} className="text-[18px]" />
            <span>{confirmed ? 'Minha confirmação' : 'Confirmar presença'}</span>
          </button>

          <Link to="/presentes" className={btn.heroOutline}>
            <span>Explorar lista de presentes</span>
          </Link>
        </div>

        {confirmed && profile && (
          <div role="status" className="mt-6 inline-flex items-center gap-gutter-xs px-4 py-2 rounded-full bg-light-secondary-container/70 text-light-on-secondary-container font-body text-body-md">
            <Icon name="check_circle" className="text-[18px] text-light-primary" />
            <span>
              Presença confirmada para {profile.fullName} ({pluralize(totalPeople, 'pessoa', 'pessoas')})
            </span>
          </div>
        )}
      </section>

      <div className="max-w-3xl mx-auto px-page-margin sm:px-gutter-lg">
        <div className="h-px bg-light-outline-variant/40" />
      </div>

      {/* Quando e onde */}
      <section className="max-w-3xl mx-auto px-page-margin sm:px-gutter-lg py-10 sm:py-14" aria-labelledby="when-where">
        <div className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-gutter-md mb-6">
            <div>
              <h2 id="when-where" className="font-headline text-headline-md text-light-on-surface">Quando e onde</h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-balance">Anota na agenda para não perder nada</p>
            </div>
            <span className="w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 flex items-center justify-center text-light-primary shrink-0" aria-hidden="true">
              <Icon name="event" className="text-[20px]" />
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md mb-6">
            <div className="bg-light-surface-container-lowest rounded-lg p-4 border border-light-outline-variant/40 flex items-start gap-gutter-sm">
              <Icon name="calendar_today" className="text-light-primary text-[20px] mt-0.5 shrink-0" />
              <div>
                <p className="font-label text-label-md text-light-outline">Data e horário</p>
                <p className="font-body text-title-md text-light-on-surface mt-0.5">{EVENT.dateLong}</p>
                <p className="font-body text-body-md text-light-on-surface-variant">{EVENT.timeLabel}</p>
              </div>
            </div>

            <div className="bg-light-surface-container-lowest rounded-lg p-4 border border-light-outline-variant/40 flex items-start gap-gutter-sm">
              <Icon name="location_on" className="text-light-primary text-[20px] mt-0.5 shrink-0" />
              <div>
                <p className="font-label text-label-md text-light-outline">Local</p>
                <p className="font-body text-title-md text-light-on-surface mt-0.5">{EVENT.venue.name}</p>
                <p className="font-body text-body-md text-light-on-surface-variant">{EVENT.venue.street}</p>
                <p className="font-body text-body-md text-light-on-surface-variant">{EVENT.venue.city}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-4 border-t border-light-outline-variant/40">
            <div className="flex items-center gap-gutter-sm text-light-on-surface-variant">
              <Icon name="local_bar" className="text-light-tertiary text-[20px] shrink-0" />
              <p className="font-body text-body-md text-pretty">{EVENT.drinksMessage}</p>
            </div>

            <a
              href={EVENT.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md hover:bg-light-surface-variant transition-colors duration-state-change shrink-0"
            >
              <Icon name="map" className="text-[18px]" />
              <span>Abrir no Google Maps</span>
              <span className="sr-only">(abre em nova aba)</span>
            </a>
          </div>
        </div>
      </section>

      {/* Chamada para a lista de presentes */}
      <section className="max-w-3xl mx-auto px-page-margin sm:px-gutter-lg pb-14 sm:pb-20">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-6 sm:p-10 text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-full bg-light-secondary-container/70 text-light-primary flex items-center justify-center mb-4" aria-hidden="true">
            <Icon name="redeem" className="text-[22px]" />
          </div>

          <h2 className="font-headline text-headline-md text-light-on-surface mb-3 text-balance">
            Sua presença é o nosso maior presente.
          </h2>

          <p className="font-body text-body-lg text-light-on-surface-variant max-w-lg text-pretty mb-7">
            Mas, se quiser nos presentear também, preparamos uma listinha com algumas sugestões. Fique à vontade para conhecer!
          </p>

          <Link
            to="/presentes"
            className="inline-flex items-center justify-center gap-gutter-sm px-7 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
          >
            <span>Explorar lista de presentes</span>
            <Icon name="arrow_forward" className="text-[18px]" />
          </Link>
        </div>
      </section>

      <IdentifyModal
        open={identifyOpen}
        title={editingData ? 'Seus dados' : 'Antes de continuar'}
        description={editingData ? 'Atualize seu nome e telefone.' : 'Preencha seu nome e telefone para confirmarmos sua presença.'}
        submitLabel={editingData ? 'Salvar' : 'Continuar'}
        onClose={() => { setIdentifyOpen(false); setEditingData(false); }}
        onDone={() => { setIdentifyOpen(false); setEditingData(false); setRsvpOpen(true); }}
      />
      <RsvpModal
        open={rsvpOpen}
        onClose={() => setRsvpOpen(false)}
        onEditData={() => { setRsvpOpen(false); setEditingData(true); setIdentifyOpen(true); }}
      />
    </>
  );
}
