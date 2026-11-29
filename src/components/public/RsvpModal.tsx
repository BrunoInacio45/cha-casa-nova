import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { ModalHeader } from '@/components/ui/ModalHeader';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { useGuest } from '@/contexts/GuestContext';
import { useToast } from '@/contexts/ToastContext';
import { toAppError } from '@/lib/errors';
import { cleanText, validateCompanionName } from '@/lib/validation';
import { pluralize } from '@/lib/format';

const MAX_COMPANIONS = 10;

interface Props {
  open: boolean;
  onClose: () => void;
  /** Abre a janela de nome e telefone para corrigir os dados informados. */
  onEditData: () => void;
}

type View = 'summary' | 'form' | 'success' | 'cancel';

export function RsvpModal({ open, onClose, onEditData }: Props) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="rsvp-title">
      <RsvpContent onClose={onClose} onEditData={onEditData} />
    </Modal>
  );
}

function RsvpContent({ onClose, onEditData }: Omit<Props, 'open'>) {
  const { profile, rsvp, saveRsvp, cancelRsvp } = useGuest();
  const toast = useToast();
  const confirmed = rsvp?.status === 'confirmed';
  const [view, setView] = useState<View>(confirmed ? 'summary' : 'form');
  const [editing] = useState(confirmed);
  const [companions, setCompanions] = useState<string[]>(confirmed ? (rsvp?.companions ?? []) : []);
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstName = profile?.fullName.split(' ')[0] ?? '';

  function addCompanion() {
    if (draft.trim() === '') return;
    const problem = validateCompanionName(draft);
    if (problem) return setDraftError(problem);
    if (companions.length >= MAX_COMPANIONS) return setDraftError(`O limite é de ${MAX_COMPANIONS} acompanhantes.`);
    setCompanions((prev) => [...prev, cleanText(draft)]);
    setDraft('');
    setDraftError(null);
  }

  function onDraftKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCompanion();
    }
  }

  async function confirm() {
    if (submitting) return;
    // O nome que ficou digitado e não foi adicionado também entra, para ninguém perder.
    let list = companions;
    if (draft.trim() !== '') {
      const problem = validateCompanionName(draft);
      if (problem) return setDraftError(problem);
      list = [...companions, cleanText(draft)].slice(0, MAX_COMPANIONS);
    }
    setSubmitting(true);
    setError(null);
    try {
      await saveRsvp(list);
      setCompanions(list);
      setDraft('');
      setView('success');
    } catch (e) {
      setError(toAppError(e, 'Não foi possível salvar sua confirmação.').message);
    } finally {
      setSubmitting(false);
    }
  }

  async function cancel() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await cancelRsvp();
      toast.success('Confirmação cancelada.');
      onClose();
    } catch (e) {
      setError(toAppError(e, 'Não foi possível cancelar sua confirmação.').message);
      setSubmitting(false);
    }
  }

  if (view === 'success') {
    return (
      <div className="flex flex-col items-center text-center gap-gutter-md py-4">
        <h2 id="rsvp-title" className="sr-only">{editing ? 'Presença atualizada' : 'Presença confirmada'}</h2>
        <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-primary flex items-center justify-center">
          <Icon name="celebration" className="text-[24px]" />
        </div>
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface mb-2">
            {editing ? 'Presença atualizada!' : 'Presença confirmada!'}
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {editing
              ? 'Tudo certo! Atualizamos a sua confirmação.'
              : 'Que alegria saber que você estará com a gente! Já estamos ansiosos para comemorar!'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-gutter-sm w-full pt-2">
          <Link to="/presentes" onClick={onClose} className={`${btn.primary} flex-1 text-center`}>
            Ver lista de presentes
          </Link>
          <button type="button" onClick={onClose} className={`${btn.ghost} bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container`}>
            Fechar
          </button>
        </div>
      </div>
    );
  }

  if (view === 'summary') {
    const total = 1 + (rsvp?.companions.length ?? 0);
    return (
      <div className="flex flex-col gap-gutter-md">
        <ModalHeader
          id="rsvp-title"
          title="Sua presença está confirmada"
          description={<>Olá, <span className="font-semibold text-light-on-surface">{firstName}</span>! {pluralize(total, 'pessoa confirmada', 'pessoas confirmadas')}.</>}
          onClose={onClose}
        />
        <div className="flex flex-col gap-gutter-xs">
          <p className={field.label}>Acompanhantes</p>
          {rsvp && rsvp.companions.length > 0 ? (
            <ul className="flex flex-wrap gap-gutter-xs">
              {rsvp.companions.map((c, i) => (
                <li key={`${c}-${i}`} className="px-3.5 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">{c}</li>
              ))}
            </ul>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">Você vai sozinho(a).</p>
          )}
        </div>
        <footer className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-gutter-sm pt-2">
          <button type="button" onClick={() => setView('cancel')} className={`${btn.ghost} text-light-error hover:bg-light-error-container/60`}>
            Cancelar confirmação
          </button>
          <button type="button" onClick={() => setView('form')} className={btn.primary}>Alterar</button>
        </footer>
      </div>
    );
  }

  if (view === 'cancel') {
    return (
      <div className="flex flex-col gap-gutter-md">
        <ModalHeader
          id="rsvp-title"
          title="Cancelar confirmação?"
          description="Poxa, vamos sentir sua falta! Se mudar de ideia, é só confirmar de novo."
          onClose={onClose}
        />
        {error && <p role="alert" className={field.error}>{error}</p>}
        <footer className="flex items-center justify-end gap-gutter-sm pt-2">
          <button type="button" onClick={() => setView('summary')} className={btn.ghost}>Voltar</button>
          <button type="button" onClick={cancel} disabled={submitting} className={btn.dangerSolid}>
            {submitting ? 'Cancelando…' : 'Sim, cancelar'}
          </button>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <ModalHeader
        id="rsvp-title"
        title={editing ? 'Alterar presença' : 'Confirmar presença'}
        description={
          <>
            Olá, <span className="font-semibold text-light-on-surface">{firstName}</span>! Vai levar acompanhantes?{' '}
            <button type="button" onClick={onEditData} className="underline text-light-primary">Alterar meus dados</button>
          </>
        }
        onClose={onClose}
      />

      <div className="flex flex-col gap-gutter-sm">
        <label htmlFor="companion-input" className={field.label}>Acompanhantes (opcional)</label>
        <div className="flex items-center gap-gutter-sm">
          <input
            id="companion-input" type="text" autoComplete="off" placeholder="Nome do acompanhante" value={draft}
            onChange={(e) => { setDraft(e.target.value); setDraftError(null); }} onKeyDown={onDraftKey}
            aria-invalid={!!draftError} aria-describedby={draftError ? 'companion-error' : undefined}
            className={`flex-1 ${field.input} py-2`}
          />
          <button type="button" onClick={addCompanion} className={`${btn.tonal} py-2 shrink-0`}>Adicionar</button>
        </div>
        {draftError && <p id="companion-error" role="alert" className={field.error}>{draftError}</p>}
        {companions.length > 0 && (
          <ul aria-label="Acompanhantes adicionados" className="flex flex-wrap gap-gutter-xs mt-1">
            {companions.map((c, i) => (
              <li key={`${c}-${i}`} className="inline-flex items-center gap-gutter-xs pl-3.5 pr-2 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                <span>{c}</span>
                <button
                  type="button" aria-label={`Remover ${c}`}
                  onClick={() => setCompanions((prev) => prev.filter((_, idx) => idx !== i))}
                  className="w-5 h-5 rounded-full inline-flex items-center justify-center hover:bg-light-on-secondary-container/10"
                >
                  <Icon name="close" className="text-[14px]" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p role="alert" className={field.error}>{error}</p>}

      <footer className="flex items-center justify-end gap-gutter-sm pt-2">
        <button type="button" onClick={editing ? () => setView('summary') : onClose} className={btn.ghost}>
          {editing ? 'Voltar' : 'Cancelar'}
        </button>
        <button type="button" onClick={confirm} disabled={submitting} className={btn.primary}>
          {submitting ? 'Salvando…' : editing ? 'Salvar alterações' : 'Confirmar presença'}
        </button>
      </footer>
    </div>
  );
}
