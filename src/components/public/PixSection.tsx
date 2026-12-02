import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/contexts/ToastContext';
import { isHttpUrl } from '@/lib/validation';
import type { EventSettings } from '@/types/domain';

const SECTION_ID = 'pix';

/** Chave e QR Code utilizáveis; null quando não há nada de PIX para mostrar. */
function pixData(settings: EventSettings | null) {
  const pixKey = settings?.pixKey ?? null;
  const qr = settings?.pixQrCodeUrl && isHttpUrl(settings.pixQrCodeUrl) ? settings.pixQrCodeUrl : null;
  return pixKey || qr ? { pixKey, qr } : null;
}

/** Atalho discreto do topo da lista até a seção do PIX, para quem não quer rolar tudo. */
export function PixShortcut({ settings }: { settings: EventSettings | null }) {
  if (!pixData(settings)) return null;

  function goToPix() {
    const section = document.getElementById(SECTION_ID);
    if (!section) return;
    // A rolagem suave (ou não, com movimento reduzido) vem do scroll-behavior no CSS.
    section.scrollIntoView({ block: 'start' });
    section.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={goToPix}
      className="group mt-3 py-1 inline-flex flex-wrap items-center gap-x-1.5 text-left font-body text-body-md text-light-on-surface-variant"
    >
      <Icon name="qr_code_2" className="text-[18px] text-light-primary" />
      <span>Prefere só mandar um PIX?</span>
      <span className="inline-flex items-center gap-0.5 font-semibold text-light-primary underline underline-offset-4 decoration-light-primary/40 group-hover:decoration-light-primary">
        Ir direto
        <Icon name="arrow_forward" className="text-[16px] rotate-90" />
      </span>
    </button>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback para navegadores sem a API de área de transferência.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      return document.execCommand('copy');
    } finally {
      document.body.removeChild(area);
    }
  }
}

/** PIX informativo. Chave e QR Code vêm do painel administrativo (nada fixo no código). */
export function PixSection({ settings }: { settings: EventSettings | null }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pix = pixData(settings);
  // Sem chave nem QR Code cadastrados, a seção não aparece.
  if (!pix) return null;
  const { pixKey, qr } = pix;

  async function copy() {
    if (!pixKey) return;
    if (await copyText(pixKey)) {
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2200);
    } else {
      toast.error('Não foi possível copiar. Selecione a chave e copie manualmente.');
    }
  }

  return (
    <section
      id={SECTION_ID}
      tabIndex={-1}
      aria-labelledby="pix-title"
      className="scroll-mt-20 bg-light-surface-container-low border border-light-outline-variant/60 rounded-xl p-6 sm:p-8 max-w-2xl mx-auto text-center"
    >
      <div className="w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 text-light-primary flex items-center justify-center mx-auto mb-3">
        <Icon name="qr_code_2" className="text-[20px]" />
      </div>
      <h2 id="pix-title" className="font-headline text-headline-md text-light-on-surface mb-2">
        Prefere nos presentear com um PIX?
      </h2>
      <p className="font-body text-body-md text-light-on-surface-variant mb-5 text-pretty">
        Se preferir contribuir com qualquer valor para nossa casa nova, nossa chave está logo abaixo.
      </p>

      {pixKey && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-gutter-sm">
          <div className="w-full sm:w-auto px-4 py-2.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/70 font-mono text-mono-md text-light-on-surface select-all break-all">
            {pixKey}
          </div>
          <button
            type="button"
            onClick={copy}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-xs px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
          >
            <Icon name={copied ? 'check' : 'content_copy'} className="text-[18px]" />
            <span>{copied ? 'Chave copiada!' : 'Copiar chave PIX'}</span>
          </button>
          <span role="status" className="sr-only">{copied ? 'Chave PIX copiada' : ''}</span>
        </div>
      )}

      {qr && (
        <div className={`mx-auto w-44 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 p-3 ${pixKey ? 'mt-6' : ''}`}>
          <img src={qr} alt="QR Code do PIX" loading="lazy" className="w-full h-auto" />
        </div>
      )}
    </section>
  );
}
