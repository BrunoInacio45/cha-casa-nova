import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** id do título (h2), para acessibilidade. */
  labelledBy: string;
  children: ReactNode;
  className?: string;
}

/**
 * Modal sobre o <dialog> nativo, como no Stitch: foco preso, Esc fecha,
 * clique no fundo fecha e o foco volta ao elemento que abriu.
 * O conteúdo só existe enquanto aberto, então formulários começam limpos.
 */
export function Modal({ open, onClose, labelledBy, children, className = '' }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={() => {
        document.body.style.overflow = '';
        onCloseRef.current();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current();
      }}
      className={`w-[calc(100%-2rem)] max-w-md rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 p-0 text-light-on-surface shadow-lg m-auto ${className}`}
    >
      {open && <div className="p-6">{children}</div>}
    </dialog>
  );
}
