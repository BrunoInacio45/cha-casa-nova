import { supabase } from '@/lib/supabase';
import { AppError, toAppError } from '@/lib/errors';
import type { Category } from '@/types/domain';
import { check } from './rpc';

export async function listCategories(): Promise<Category[]> {
  const { data } = check(
    await supabase.from('categories').select('id, name').order('name'),
    'Não foi possível carregar as categorias.',
  );
  return data ?? [];
}

export async function createCategory(name: string): Promise<void> {
  const { error } = await supabase.from('categories').insert({ name: name.trim() });
  if (error) throw toAppError(error, 'Não foi possível criar a categoria.');
}

export async function renameCategory(id: string, name: string): Promise<void> {
  const { data, error } = await supabase.from('categories').update({ name: name.trim() }).eq('id', id).select('id');
  if (error) throw toAppError(error, 'Não foi possível renomear a categoria.');
  if (!data || data.length === 0) throw new AppError('Você não tem permissão para fazer isso.', 'forbidden');
}

/** O banco bloqueia (FK RESTRICT) a exclusão de categoria com produtos vinculados. */
export async function deleteCategory(id: string): Promise<void> {
  const { data, error } = await supabase.from('categories').delete().eq('id', id).select('id');
  if (error) {
    const e = toAppError(error, 'Não foi possível excluir a categoria.');
    if (e.code === 'in_use') {
      throw new AppError('Esta categoria tem produtos vinculados. Mova ou exclua os produtos antes.', 'in_use');
    }
    throw e;
  }
  if (!data || data.length === 0) throw new AppError('Você não tem permissão para fazer isso.', 'forbidden');
}
