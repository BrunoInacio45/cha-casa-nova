import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { ModalHeader } from '@/components/ui/ModalHeader';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { useGuest } from '@/contexts/GuestContext';
import { toAppError } from '@/lib/errors';
import { maskPhone } from '@/lib/phone';
import { validateFullName, validatePhone } from '@/lib/validation';
import type { GuestProfile } from '@/types/domain';

interface Props {
  open: boolean;
  /**
   * 'device': reserva de presente. Nome e telefone ficam só neste aparelho e NÃO são enviados nem salvos.
   * 'account' (padrão): confirmação de presença. Os dados são salvos para o casal saber quem vem.
   */
  mode?: 'device' | 'account';
  title: string;
  description: string;
  submitLabel?: string;
  onClose: () => void;
  onDone: (profile: GuestProfile) => void;
}

/** Pede nome completo e telefone com DDD (nada de e-mail, senha ou código). */
export function IdentifyModal({ open, mode = 'account', title, description, submitLabel = 'Continuar', onClose, onDone }: Props) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="identify-title">
      <IdentifyForm mode={mode} title={title} description={description} submitLabel={submitLabel} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function IdentifyForm({ mode = 'account', title, description, submitLabel, onClose, onDone }: Omit<Props, 'open'> & { submitLabel: string }) {
  const { profile, deviceProfile, identify, identifyDevice } = useGuest();
  const isDevice = mode === 'device';
  const initial = isDevice ? deviceProfile : (profile ?? deviceProfile);
  const [name, setName] = useState(initial?.fullName ?? '');
  const [phone, setPhone] = useState(initial ? maskPhone(initial.phone) : '');
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const next = { name: validateFullName(name) ?? undefined, phone: validatePhone(phone) ?? undefined };
    if (next.name || next.phone) {
      setErrors(next);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      // Reserva: só guarda no aparelho (sem rede). Presença: salva no servidor.
      onDone(isDevice ? identifyDevice(name, phone) : await identify(name, phone));
    } catch (err) {
      setErrors({ form: toAppError(err, 'Não foi possível salvar seus dados.').message });
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
      <ModalHeader id="identify-title" title={title} description={description} onClose={onClose} />

      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="id-name" className={field.label}>Nome completo</label>
          <input
            id="id-name" type="text" required autoComplete="name" placeholder="Ex.: Ana Clara Souza"
            value={name} onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name} aria-describedby={errors.name ? 'id-name-error' : undefined}
            className={field.input}
          />
          {errors.name && <p id="id-name-error" role="alert" className={field.error}>{errors.name}</p>}
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="id-phone" className={field.label}>Telefone com DDD</label>
          <input
            id="id-phone" type="tel" inputMode="tel" required autoComplete="tel-national" placeholder="(34) 99999-9999"
            maxLength={16} value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))}
            aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'id-phone-error' : undefined}
            className={field.input}
          />
          {errors.phone && <p id="id-phone-error" role="alert" className={field.error}>{errors.phone}</p>}
        </div>
        {errors.form && <p role="alert" className={field.error}>{errors.form}</p>}
        {isDevice && (
          <p
            id="id-device-note"
            className="flex items-start gap-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant/50 px-3.5 py-3 font-body text-body-md text-light-on-surface-variant text-pretty"
          >
            <Icon name="lock" className="text-[18px] mt-0.5 text-light-primary" />
            <span>
              <strong className="font-semibold text-light-on-surface">Seus dados não são salvos.</strong>{' '}
              Essas informações ficam apenas neste aparelho e servem só para controlar o registro dos presentes que você reservar por aqui.
            </span>
          </p>
        )}
      </div>

      <footer className="flex items-center justify-end gap-gutter-sm pt-2">
        <button type="button" onClick={onClose} className={btn.ghost}>Cancelar</button>
        <button type="submit" disabled={submitting} className={btn.primary}>
          {submitting ? (isDevice ? 'Continuando…' : 'Salvando…') : submitLabel}
        </button>
      </footer>
    </form>
  );
}
