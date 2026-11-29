import { supabase } from '@/lib/supabase';
import { AppError, toAppError } from '@/lib/errors';
import type { AdminProduct, ProductInput } from '@/types/domain';
import { check } from './rpc';

/** Lista todos os produtos (inclusive inativos) com categoria e links. Só admin enxerga os inativos. */
export async function listAdminProducts(): Promise<AdminProduct[]> {
  const [products, categories, links] = await Promise.all([
    supabase.from('products').select('*').order('created_at'),
    supabase.from('categories').select('id, name'),
    supabase.from('store_links').select('product_id, store_name, url, position').order('position'),
  ]);
  check(products, 'Não foi possível carregar os produtos.');
  check(categories, 'Não foi possível carregar os produtos.');
  check(links, 'Não foi possível carregar os produtos.');

  const categoryName = new Map((categories.data ?? []).map((c) => [c.id, c.name]));
  return (products.data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    categoryId: p.category_id,
    categoryName: categoryName.get(p.category_id) ?? '',
    imageUrl: p.image_url,
    active: p.active,
    estimatedPrice: p.estimated_price === null || p.estimated_price === undefined ? null : Number(p.estimated_price),
    stores: (links.data ?? [])
      .filter((l) => l.product_id === p.id)
      .map((l) => ({ storeName: l.store_name, url: l.url })),
  }));
}

/** Produto + links de lojas gravados na mesma transação (função admin_save_product). */
export async function saveProduct(input: ProductInput): Promise<string> {
  const { data, error } = await supabase.rpc('admin_save_product', {
    p_id: input.id,
    p_name: input.name,
    p_description: input.description,
    p_category_id: input.categoryId,
    p_image_url: input.imageUrl,
    p_active: input.active,
    p_stores: input.stores.map((s) => ({ store_name: s.storeName, url: s.url })),
    p_estimated_price: input.estimatedPrice,
  });
  if (error) throw toAppError(error, 'Não foi possível salvar o presente.');
  if (!data) throw new AppError('Não foi possível salvar o presente.', 'unknown');
  return data;
}

export type DeleteOutcome = 'deleted' | 'archived';

/** Sem histórico de reservas: apaga. Com histórico: arquiva (oculta) e preserva as reservas. */
export async function deleteProduct(id: string): Promise<DeleteOutcome> {
  const { data, error } = await supabase.rpc('admin_delete_product', { p_id: id });
  if (error) throw toAppError(error, 'Não foi possível excluir o presente.');
  if (data === 'deleted' || data === 'archived') return data;
  throw new AppError('Presente não encontrado.', 'not_found');
}
