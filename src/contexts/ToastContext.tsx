import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const ICON = { success: 'check_circle', error: 'error', info: 'info' } as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const region = useRef<HTMLDivElement>(null);

  const push = useCallback((kind: ToastKind, message: string) => {
    const id = nextId.current++;
    setItems((prev) => [...prev.slice(-2), { id, kind, message }]);
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), kind === 'error' ? 6000 : 3800);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    }),
    [push],
  );

  // O aviso usa a camada superior do navegador (popover) para aparecer inclusive sobre modais abertos.
  useEffect(() => {
    const el = region.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!el || typeof el.showPopover !== 'function') return;
    try {
      if (items.length > 0) {
        el.hidePopover?.();
        el.showPopover();
      } else {
        el.hidePopover?.();
      }
    } catch {
      /* navegadores sem suporte seguem sem a camada superior */
    }
  }, [items]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        ref={region}
        // @ts-expect-error atributo "popover" ainda não consta nos tipos do React 18
        popover="manual"
        aria-live="polite"
        className="fixed inset-x-0 bottom-0 top-auto m-0 flex w-full flex-col items-center gap-gutter-sm border-0 bg-transparent p-page-margin pointer-events-none overflow-visible"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-md items-center gap-gutter-sm rounded-lg bg-light-inverse-surface px-4 py-3 text-light-inverse-on-surface shadow-lg font-body text-body-md animate-fade-up"
          >
            <Icon name={ICON[t.kind]} className={`text-[20px] ${t.kind === 'error' ? 'text-light-error-container' : 'text-light-inverse-primary'}`} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast fora do ToastProvider');
  return ctx;
}
