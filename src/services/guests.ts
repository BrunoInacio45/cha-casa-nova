import { supabase } from '@/lib/supabase';
import { AppError } from '@/lib/errors';
import type { GuestProfile, Rsvp } from '@/types/domain';
import { asObject, asStringArray, check, statusOf } from './rpc';

/** Cadastra (ou atualiza) nome e telefone do dono do token. */
export async function registerGuest(token: string, fullName: string, phone: string): Promise<GuestProfile> {
  const { data } = check(
    await supabase.rpc('register_guest', { p_token: token, p_full_name: fullName, p_phone: phone }),
    'Não foi possível salvar seus dados.',
  );
  const status = statusOf(data);
  if (status === 'invalid_name') throw new AppError('Informe seu nome completo.', 'invalid_name');
  if (status === 'invalid_phone') throw new AppError('Telefone inválido. Use DDD + número.', 'invalid_phone');
  if (status !== 'ok') throw new AppError('Não foi possível salvar seus dados.', status);
  const guest = asObject(asObject(data).guest);
  return { fullName: String(guest.full_name ?? fullName), phone: String(guest.phone ?? '') };
}

export interface MyProfile {
  guest: GuestProfile | null;
  rsvp: Rsvp | null;
}

/** Perfil e presença do dono do token. Token desconhecido = sem perfil. */
export async function getMyProfile(token: string): Promise<MyProfile> {
  const { data } = check(await supabase.rpc('get_my_profile', { p_token: token }), 'Não foi possível carregar seus dados.');
  const obj = asObject(data);
  const g = obj.guest && typeof obj.guest === 'object' && !Array.isArray(obj.guest) ? obj.guest : null;
  const r = obj.rsvp && typeof obj.rsvp === 'object' && !Array.isArray(obj.rsvp) ? obj.rsvp : null;
  return {
    guest: g ? { fullName: String(g.full_name ?? ''), phone: String(g.phone ?? '') } : null,
    rsvp: r
      ? {
          status: r.status === 'confirmed' ? 'confirmed' : 'canceled',
          companions: asStringArray(r.companions),
        }
      : null,
  };
}
