import type { ReactNode } from 'react';
import { btn, field } from '@/components/ui/styles';

export const td = 'py-3.5 px-4 font-body text-body-md';
export const tdMuted = `${td} text-light-on-surface-variant`;
const th = 'py-3.5 px-4 font-label text-label-md text-light-on-surface-variant';

interface TableState {
  loading: boolean;
  error: string | null;
  empty: boolean;
  reload: () => void;
}

interface Props {
  columns: string[];
  state: TableState;
  emptyText: string;
  children: ReactNode;
  /** Colunas alinhadas à direita (índices). */
  rightAligned?: number[];
  /** Colunas escondidas no celular (índices); as células correspondentes precisam de `hidden sm:table-cell`. */
  hideOnMobile?: number[];
  /** Cabeçalho opcional do cartão (título + contagem), como no Stitch. */
  heading?: { title: string; count: string };
}

/** Tabela simples do painel (estilo do Stitch) com estados de carregamento, erro e vazio. */
export function DataTable({ columns, state, emptyText, children, rightAligned = [], hideOnMobile = [], heading }: Props) {
  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg overflow-hidden">
      {heading && (
        <header className="flex items-center justify-between px-6 py-4">
          <h2 className="font-headline text-title-lg text-light-on-surface">{heading.title}</h2>
          <span className="font-label text-label-md text-light-outline">{heading.count}</span>
        </header>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low">
              {columns.map((c, i) => (
                <th key={c} scope="col" className={`${th} ${rightAligned.includes(i) ? 'text-right' : ''} ${hideOnMobile.includes(i) ? 'hidden sm:table-cell' : ''}`}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40">{state.loading || state.error || state.empty ? null : children}</tbody>
        </table>
      </div>
      {state.loading && <p role="status" className="p-6 font-body text-body-md text-light-on-surface-variant">Carregando…</p>}
      {state.error && (
        <div className="p-6 flex items-center gap-gutter-sm flex-wrap">
          <p role="alert" className={field.error}>{state.error}</p>
          <button type="button" onClick={state.reload} className={btn.tonal}>Tentar de novo</button>
        </div>
      )}
      {state.empty && <p className="p-6 font-body text-body-md text-light-on-surface-variant">{emptyText}</p>}
    </section>
  );
}

/** Espaço reservado para mensagens fora da tabela (mantido simples). */
export function TableMessage() {
  return null;
}
