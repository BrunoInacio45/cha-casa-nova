import type { Json } from '@/types/database';
import { AppError, toAppError } from '@/lib/errors';

/** Lê o campo "status" do retorno jsonb das funções do banco. */
export function statusOf(data: Json | null): string {
  if (data && typeof data === 'object' && !Array.isArray(data) && typeof data.status === 'string') {
    return data.status;
  }
  throw new AppError('Resposta inesperada do servidor.', 'bad_response');
}

export function asObject(data: Json | null | undefined): Record<string, Json | undefined> {
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export function asStringArray(data: Json | undefined): string[] {
  return Array.isArray(data) ? data.filter((x): x is string => typeof x === 'string') : [];
}

/** Lança um AppError amigável se a chamada ao Supabase falhou. */
export function check<T extends { error: unknown }>(result: T, fallback?: string): T {
  if (result.error) throw toAppError(result.error, fallback);
  return result;
}
