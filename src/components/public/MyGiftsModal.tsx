import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { ModalHeader } from '@/components/ui/ModalHeader';
import { btn } from '@/components/ui/styles';
import { useGuest } from '@/contexts/GuestContext';
import { useToast } from '@/contexts/ToastContext';
import { toAppError } from '@/lib/errors';
import { isHttpUrl } from '@/lib/validation';
import { cancelReservation } from '@/services/gifts';
import type { MyGift } from '@/types/domain';

/** Presentes reservados por quem está neste navegador, com opção de cancelar (com confirmação). */
export function MyGiftsModal() {
  const { myGiftsOpen, closeMyGifts } = useGuest();
  return (
    <Modal open={myGiftsOpen} onClose={closeMyGifts} labelledBy="my-gifts-title">
      <MyGiftsContent onClose={closeMyGifts} />
    </Modal>
  );
}

function MyGiftsContent({ onClose }: { onClose: () => void }) {
  const { deviceProfile, token, myGifts, refreshMyGifts } = useGuest();
  const toast = useToast();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function cancel(gift: MyGift) {
    if (busyId || !token) return;
    setBusyId(gift.reservationId);
    try {
      // O banco valida o token privado: só o dono consegue cancelar.
      const canceled = await cancelReservation(token, gift.reservationId);
      await refreshMyGifts();
      if (canceled) toast.success('Reserva cancelada. O presente voltou para a lista.');
      else toast.info('Essa reserva já não existe mais.');
    } catch (e) {
      toast.error(toAppError(e, 'Não foi possível cancelar a reserva.').message);
    } finally {
      setBusyId(null);
      setConfirmingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <ModalHeader
        id="my-gifts-title"
        title="Meus presentes"
        description={deviceProfile ? `Presentes reservados por ${deviceProfile.fullName} neste aparelho` : 'Presentes reservados neste aparelho'}
        onClose={onClose}
      />
      <div className="flex flex-col gap-gutter-sm max-h-[60vh] overflow-y-auto">
        {myGifts.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant py-6 text-center">
            Você ainda não reservou nenhum presente.
          </p>
        ) : (
          myGifts.map((gift) => (
            <div key={gift.reservationId} className="flex flex-col gap-gutter-sm p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant/50">
              <div className="flex items-center gap-gutter-sm">
                {gift.imageUrl ? (
                  <img src={gift.imageUrl} alt={gift.name} loading="lazy" className="w-14 h-14 rounded-md object-cover shrink-0" />
                ) : (
                  <div aria-hidden="true" className="w-14 h-14 rounded-md bg-light-surface-container shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-body text-title-md text-light-on-surface">{gift.name}</p>
                  <p className="font-label text-label-sm text-light-on-surface-variant">{gift.categoryName}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                    {gift.stores.filter((s) => isHttpUrl(s.url)).map((s) => (
                      <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" className="font-label text-label-sm text-light-primary underline">
                        {s.store_name}
                        <span className="sr-only"> (abre em nova aba)</span>
                      </a>
                    ))}
                  </div>
                </div>
                {confirmingId !== gift.reservationId && (
                  <button type="button" onClick={() => setConfirmingId(gift.reservationId)} className={btn.danger}>
                    Cancelar
                  </button>
                )}
              </div>
              {confirmingId === gift.reservationId && (
                <div role="alertdialog" aria-label={`Cancelar a reserva de ${gift.name}?`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant/40">
                  <p className="font-body text-body-md text-light-on-surface">Cancelar esta reserva? O presente volta para a lista.</p>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button type="button" onClick={() => setConfirmingId(null)} className={btn.ghost}>Manter</button>
                    <button type="button" onClick={() => cancel(gift)} disabled={busyId === gift.reservationId} className={btn.dangerSolid}>
                      {busyId === gift.reservationId ? 'Cancelando…' : 'Sim, cancelar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
