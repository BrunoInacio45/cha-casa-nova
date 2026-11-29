import { supabase } from '@/lib/supabase';
import { AppError } from '@/lib/errors';
import type { EventSettings } from '@/types/domain';
import { check } from './rpc';

export async function getEventSettings(): Promise<EventSettings> {
  const { data } = check(
    await supabase.from('event_settings').select('pix_key, pix_qr_code_url').eq('id', 1).maybeSingle(),
    'Não foi possível carregar as configurações do PIX.',
  );
  return { pixKey: data?.pix_key ?? null, pixQrCodeUrl: data?.pix_qr_code_url ?? null };
}

/** Somente o administrador consegue gravar (RLS). */
export async function updateEventSettings(values: EventSettings): Promise<void> {
  const { data } = check(
    await supabase
      .from('event_settings')
      .update({ pix_key: values.pixKey, pix_qr_code_url: values.pixQrCodeUrl })
      .eq('id', 1)
      .select('id'),
    'Não foi possível salvar as configurações do PIX.',
  );
  // O RLS filtra silenciosamente quem não é admin: nenhuma linha alterada = sem permissão.
  if (!data || data.length === 0) throw new AppError('Você não tem permissão para fazer isso.', 'forbidden');
}
