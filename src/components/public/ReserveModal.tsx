import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { ModalHeader } from '@/components/ui/ModalHeader';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { useGuest } from '@/contexts/GuestContext';
import { toAppError } from '@/lib/errors';
import { reserveGift } from '@/services/gifts';
import type { Gift } from '@/types/domain';

interface Props {
  gift: Gift | null;
  onClose: () => void;
  /** Chamado após qualquer tentativa que mude o catálogo (sucesso ou conflito). */
  onChanged: () => void;
}

type View = 'confirm' | 'success' | 'taken' | 'unavailable';

export function ReserveModal({ gift, onClose, onChanged }: Props) {
  return (
    <Modal open={gift !== null} onClose={onClose} labelledBy="reserve-title">
      {gift && <ReserveContent gift={gift} onClose={onClose} onChanged={onChanged} />}
    </Modal>
  );
}

function ReserveContent({ gift, onClose, onChanged }: { gift: Gift; onClose: () => void; onChanged: () => void }) {
  const { token, refreshMyGifts } = useGuest();
  const [view, setView] = useState<View>('confirm');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (submitting || !token) return;
    setSubmitting(true);
    setError(null);
    try {
      // A decisão final é do banco: ele reverifica a disponibilidade de forma atômica.
      const result = await reserveGift(token, gift.id);
      if (result === 'reserved' || result === 'already_yours') {
        await refreshMyGifts();
        setView('success');
      } else if (result === 'already_reserved') {
        onChanged();
        setView('taken');
      } else {
        onChanged();
        setView('unavailable');
      }
    } catch (e) {
      setError(toAppError(e, 'Não foi possível reservar o presente.').message);
    } finally {
      setSubmitting(false);
    }
  }

  if (view === 'success') {
    return (
      <div className="flex flex-col items-center text-center gap-gutter-md py-3">
        <h2 id="reserve-title" className="sr-only">Presente reservado</h2>
        <div className="w-12 h-12 rounded-full bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
          <Icon name="favorite_fill" className="text-[24px]" />
        </div>
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface mb-2">Tudo certo!</h3>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Combinado! Esse presente já está reservado por você. Obrigado pelo carinho! ❤️
          </p>
        </div>
        <button type="button" onClick={onClose} className={`${btn.primary} w-full`}>Continuar vendo a lista</button>
      </div>
    );
  }

  if (view === 'taken' || view === 'unavailable') {
    return (
      <div className="flex flex-col items-center text-center gap-gutter-md py-3">
        <h2 id="reserve-title" className="sr-only">Presente indisponível</h2>
        <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-primary flex items-center justify-center">
          <Icon name="redeem" className="text-[24px]" />
        </div>
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface mb-2">
            {view === 'taken' ? 'Ops, foi por pouco!' : 'Este presente não está mais disponível'}
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {view === 'taken'
              ? 'Alguém acabou de escolher este presente. Que tal dar uma olhada nas outras sugestões?'
              : 'Ele saiu da lista. Que tal dar uma olhada nas outras sugestões?'}
          </p>
        </div>
        <button type="button" onClick={onClose} className={`${btn.primary} w-full`}>Ver outros presentes</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <ModalHeader
        id="reserve-title"
        title="Reservar presente"
        description={<>Você está reservando <strong className="text-light-on-surface">{gift.name}</strong>.</>}
        onClose={onClose}
      />
      {error && <p role="alert" className={field.error}>{error}</p>}
      <footer className="flex items-center justify-end gap-gutter-sm pt-2">
        <button type="button" onClick={onClose} className={btn.ghost}>Voltar</button>
        <button type="button" onClick={confirm} disabled={submitting} className={btn.primary}>
          {submitting ? 'Reservando…' : 'Confirmar reserva'}
        </button>
      </footer>
    </div>
  );
}
