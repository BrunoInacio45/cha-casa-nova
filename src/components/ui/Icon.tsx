import { ICON_PATHS, type IconName } from './icons.generated';

interface IconProps {
  name: IconName;
  /** Tamanho via classe de texto (ex.: "text-[20px]"), como no Stitch. */
  className?: string;
}

/**
 * Ícone Material Symbols embutido (SVG). Decorativo: oculto para leitores de tela.
 * O tamanho segue o font-size (1em), preservando as classes do protótipo.
 */
export function Icon({ name, className = '' }: IconProps) {
  return (
    <svg
      viewBox="0 -960 960 960"
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={`inline-block shrink-0 align-middle ${className}`}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
