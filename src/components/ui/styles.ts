/** Classes dos botões e campos, copiadas do protótipo Stitch. */
const base = 'inline-flex items-center justify-center gap-gutter-sm font-label transition-colors duration-state-change disabled:cursor-not-allowed';

export const btn = {
  /** Botão principal grande (hero). */
  hero: `${base} w-full sm:w-auto px-7 py-3.5 rounded-full bg-light-primary text-light-on-primary text-label-lg hover:bg-light-primary-container disabled:opacity-60`,
  /** Botão secundário grande, com borda. */
  heroOutline: `${base} w-full sm:w-auto px-6 py-3.5 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant text-label-lg hover:bg-light-surface-container`,
  /** Ação principal dentro de modais e formulários. */
  primary: `${base} px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary text-label-lg hover:bg-light-primary-container disabled:opacity-60`,
  /** Cancelar/Voltar em modais. */
  ghost: `${base} px-4 py-2.5 rounded-full text-light-on-surface-variant text-label-lg hover:bg-light-surface-container`,
  /** Secundário tonal (areia/sálvia). */
  tonal: `${base} px-5 py-2.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md hover:bg-light-surface-variant`,
  /** Secundário neutro (ex.: "Onde encontrar?"). */
  soft: `${base} w-full py-2 px-3 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-label-md hover:bg-light-surface-container`,
  /** Ação destrutiva pequena. */
  danger: `${base} px-3 py-1.5 rounded-full bg-light-error-container text-light-on-error-container text-label-sm shrink-0 hover:opacity-90`,
  /** Ação destrutiva de confirmação (modal). */
  dangerSolid: `${base} px-6 py-2.5 rounded-full bg-light-error text-light-on-error text-label-lg hover:opacity-90 disabled:opacity-60`,
  /** Botão só com ícone. */
  icon: 'w-9 h-9 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container shrink-0 transition-colors duration-state-change',
} as const;

export const field = {
  label: 'font-label text-label-md text-light-on-surface',
  input:
    'w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-light-primary',
  error: 'font-body text-body-md text-light-error',
  hint: 'font-body text-label-md text-light-on-surface-variant',
} as const;
