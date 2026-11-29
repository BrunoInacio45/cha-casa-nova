import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { btn } from './styles';

interface Props {
  id: string;
  title: string;
  description?: ReactNode;
  onClose: () => void;
}

/** Cabeçalho padrão dos modais: título, descrição e botão de fechar. */
export function ModalHeader({ id, title, description, onClose }: Props) {
  return (
    <header className="flex items-start justify-between gap-gutter-md">
      <div>
        <h2 id={id} className="font-headline text-title-lg text-light-on-surface">
          {title}
        </h2>
        {description && <div className="font-body text-body-md text-light-on-surface-variant mt-1">{description}</div>}
      </div>
      <button type="button" onClick={onClose} aria-label="Fechar janela" className={btn.icon}>
        <Icon name="close" className="text-[20px]" />
      </button>
    </header>
  );
}
