import { useState, type ReactNode } from 'react';
import { Modal } from './Modal';
import { ModalHeader } from './ModalHeader';
import { btn } from './styles';

interface Props {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** Ação destrutiva usa o botão vermelho. */
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

/** Confirmação para ações destrutivas, no lugar de alert()/confirm(). */
export function ConfirmDialog({ open, title, description, confirmLabel, danger = false, onConfirm, onClose }: Props) {
  const [busy, setBusy] = useState(false);

  async function run() {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy="confirm-title" className="max-w-sm">
      <div role="alertdialog" aria-describedby="confirm-desc" className="flex flex-col gap-gutter-md">
        <ModalHeader id="confirm-title" title={title} onClose={onClose} />
        <div id="confirm-desc" className="font-body text-body-md text-light-on-surface-variant text-pretty">{description}</div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-2">
          <button type="button" onClick={onClose} className={btn.ghost}>Cancelar</button>
          <button type="button" onClick={run} disabled={busy} className={danger ? btn.dangerSolid : btn.primary}>
            {busy ? 'Aguarde…' : confirmLabel}
          </button>
        </footer>
      </div>
    </Modal>
  );
}
