import type { ReactNode } from 'react';
import { Icon } from './Icon';
import type { IconName } from './icons.generated';
import { btn } from './styles';

interface StateProps {
  icon: IconName;
  title: string;
  children?: ReactNode;
  action?: { label: string; onClick: () => void };
}

/** Estado vazio ou de erro, no estilo do convite. */
export function StateMessage({ icon, title, children, action }: StateProps) {
  return (
    <div className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-xl p-8 text-center flex flex-col items-center gap-gutter-sm">
      <span className="w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 text-light-primary flex items-center justify-center">
        <Icon name={icon} className="text-[20px]" />
      </span>
      <h2 className="font-headline text-title-lg text-light-on-surface">{title}</h2>
      {children && <p className="font-body text-body-md text-light-on-surface-variant max-w-md text-pretty">{children}</p>}
      {action && (
        <button type="button" onClick={action.onClick} className={`${btn.tonal} mt-gutter-xs`}>
          {action.label}
        </button>
      )}
    </div>
  );
}

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-gutter-sm text-light-on-surface-variant font-body text-body-md">
      <span aria-hidden="true" className="w-4 h-4 rounded-full border-2 border-light-outline-variant border-t-light-primary animate-spin" />
      {label}
    </span>
  );
}
