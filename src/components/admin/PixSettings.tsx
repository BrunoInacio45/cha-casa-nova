import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { toAppError } from '@/lib/errors';
import { getEventSettings, updateEventSettings } from '@/services/settings';
import { uploadImage, validateImageFile } from '@/services/storage';

/** Configuração da chave PIX e do QR Code (upload). Reflete na página pública sem mexer no código. */
export function PixSettings() {
  const { data, loading, error, reload } = useAsync(getEventSettings, []);
  const toast = useToast();
  const [pixKey, setPixKey] = useState('');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data) {
      setPixKey(data.pixKey ?? '');
      setQrUrl(data.pixQrCodeUrl);
    }
  }, [data]);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pickFile(f: File | undefined) {
    if (!f) return;
    const problem = validateImageFile(f);
    if (problem) {
      setFormError(problem);
      return;
    }
    setFormError(null);
    setFile(f);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const key = pixKey.trim();
    if (key.length > 200) return setFormError('A chave PIX deve ter no máximo 200 caracteres.');
    setSaving(true);
    setFormError(null);
    try {
      const finalQr = file ? await uploadImage(file, 'pix') : qrUrl;
      await updateEventSettings({ pixKey: key === '' ? null : key, pixQrCodeUrl: finalQr });
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      toast.success('Configurações do PIX salvas.');
      reload();
    } catch (err) {
      setFormError(toAppError(err, 'Não foi possível salvar as configurações.').message);
    } finally {
      setSaving(false);
    }
  }

  const shownQr = preview ?? qrUrl;

  return (
    <section aria-labelledby="pix-settings-title" className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-6">
      <div className="flex items-center gap-gutter-sm mb-1">
        <span className="w-9 h-9 rounded-md bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center" aria-hidden="true">
          <Icon name="qr_code_2" className="text-[20px]" />
        </span>
        <h2 id="pix-settings-title" className="font-headline text-headline-md text-light-on-surface">PIX do convite</h2>
      </div>
      <p className="font-body text-body-md text-light-on-surface-variant mb-5">
        A chave e o QR Code aparecem na página de presentes. Se deixar em branco, a seção do PIX fica escondida.
      </p>

      {loading && !data ? (
        <p role="status" className="font-body text-body-md text-light-on-surface-variant">Carregando…</p>
      ) : error && !data ? (
        <div className="flex items-center gap-gutter-sm">
          <p role="alert" className={field.error}>{error}</p>
          <button type="button" onClick={reload} className={btn.tonal}>Tentar de novo</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-start">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="pix-key" className={field.label}>Chave PIX</label>
            <input
              id="pix-key" type="text" value={pixKey} onChange={(e) => setPixKey(e.target.value)}
              autoComplete="off" placeholder="E-mail, telefone, CPF ou chave aleatória"
              className={`${field.input} font-mono`}
            />
            <p className={field.hint}>Confira com atenção: é essa chave que os convidados vão copiar.</p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className={field.label}>QR Code</span>
            <div className="flex items-center gap-gutter-md">
              <div className="w-24 h-24 rounded-lg border border-light-outline-variant/60 bg-light-surface-container-low flex items-center justify-center overflow-hidden shrink-0">
                {shownQr ? (
                  <img src={shownQr} alt="Pré-visualização do QR Code" className="w-full h-full object-contain bg-light-surface-container-lowest" />
                ) : (
                  <Icon name="qr_code_2" className="text-[32px] text-light-outline" />
                )}
              </div>
              <div className="flex flex-col items-start gap-gutter-xs">
                <label className="inline-flex items-center gap-gutter-xs px-3.5 py-2 rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md cursor-pointer hover:bg-light-surface-container focus-within:outline focus-within:outline-2 focus-within:outline-light-primary">
                  <Icon name="upload_file" className="text-[18px]" />
                  <span>{file ? file.name : 'Enviar imagem do QR Code'}</span>
                  <input
                    ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only"
                    onChange={(e) => pickFile(e.target.files?.[0])}
                  />
                </label>
                {shownQr && (
                  <button
                    type="button" className="font-label text-label-sm text-light-error hover:underline"
                    onClick={() => { setFile(null); setQrUrl(null); if (fileInput.current) fileInput.current.value = ''; }}
                  >
                    Remover QR Code
                  </button>
                )}
              </div>
            </div>
            <p className={field.hint}>JPG, PNG, WebP ou GIF, até 5 MB.</p>
          </div>

          {formError && <p role="alert" className={`${field.error} md:col-span-2`}>{formError}</p>}
          <div className="md:col-span-2">
            <button type="submit" disabled={saving} className={btn.primary}>{saving ? 'Salvando…' : 'Salvar PIX'}</button>
          </div>
        </form>
      )}
    </section>
  );
}
