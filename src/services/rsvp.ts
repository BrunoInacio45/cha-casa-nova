import { supabase } from '@/lib/supabase';
import { AppError } from '@/lib/errors';
import type { Rsvp } from '@/types/domain';
import { asObject, asStringArray, check, statusOf } from './rpc';

export async function saveRsvp(token: string, companions: string[]): Promise<Rsvp> {
  const { data } = check(
    await supabase.rpc('save_rsvp', { p_token: token, p_companions: companions }),
    'Não foi possível salvar sua confirmação.',
  );
  const status = statusOf(data);
  if (status === 'too_many_companions') throw new AppError('O limite é de 10 acompanhantes.', status);
  if (status === 'invalid_companion') throw new AppError('Confira o nome dos acompanhantes.', status);
  if (status === 'guest_not_found') throw new AppError('Informe seu nome e telefone antes de confirmar.', status);
  if (status !== 'ok') throw new AppError('Não foi possível salvar sua confirmação.', status);
  return { status: 'confirmed', companions: asStringArray(asObject(asObject(data).rsvp).companions) };
}

export async function cancelRsvp(token: string): Promise<void> {
  const { data } = check(await supabase.rpc('cancel_rsvp', { p_token: token }), 'Não foi possível cancelar sua confirmação.');
  const status = statusOf(data);
  if (status !== 'canceled' && status !== 'not_found') {
    throw new AppError('Não foi possível cancelar sua confirmação.', status);
  }
}
