import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { AppError, toAppError } from '@/lib/errors';

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    if (error.status === 400 || /invalid login/i.test(error.message)) {
      throw new AppError('E-mail ou senha incorretos.', 'invalid_credentials');
    }
    throw toAppError(error, 'Não foi possível entrar. Tente novamente.');
  }
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** Pergunta ao banco se o usuário logado é administrador (a segurança real está no RLS). */
export async function checkIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) throw toAppError(error);
  return data === true;
}
