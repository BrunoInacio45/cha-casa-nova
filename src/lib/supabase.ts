import { createClient } from '@supabase/supabase-js';
import { env } from '@/config/env';
import type { Database } from '@/types/database';

/**
 * Cliente único do Supabase. Usa SOMENTE a chave pública (publishable/anon):
 * o que cada pessoa pode fazer é decidido pelo RLS e pelas funções do banco.
 * Sem configuração, usa valores neutros só para o módulo carregar; a aplicação
 * mostra a tela de configuração (veja App.tsx) antes de qualquer chamada.
 */
export const supabase = createClient<Database>(
  env.isConfigured ? env.supabaseUrl : 'http://localhost:54321',
  env.isConfigured ? env.supabaseKey : 'sem-configuracao',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } },
);
