import { useMemo, useState } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { useToast } from '@/contexts/ToastContext';
import { toAppError } from '@/lib/errors';
import { listAdminProducts, deleteProduct } from '@/services/products';
import { listCategories } from '@/services/categories';
import { AdminPageTitle, TotalPill } from '@/components/admin/AdminLayout';
import { DataTable, td, tdMuted } from '@/components/admin/DataTable';
import { GiftForm } from '@/components/admin/GiftForm';
import { CategoryManager } from '@/components/admin/CategoryManager';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Icon } from '@/components/ui/Icon';
import { formatBRL } from '@/lib/format';
import { btn } from '@/components/ui/styles';
import type { AdminProduct } from '@/types/domain';

/** Cadastro de presentes: formulário à esquerda, tabela à direita (como no Stitch). */
export function AdminGifts() {
  const toast = useToast();
  const products = useAsync(listAdminProducts, []);
  const categories = useAsync(listCategories, []);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);
  const [catsOpen, setCatsOpen] = useState(false);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products.data ?? []) m.set(p.categoryId, (m.get(p.categoryId) ?? 0) + 1);
    return m;
  }, [products.data]);

  function reloadAll() {
    products.reload();
    categories.reload();
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      const outcome = await deleteProduct(toDelete.id);
      toast.success(
        outcome === 'deleted'
          ? 'Presente excluído.'
          : 'Esse presente já tem reservas, então foi ocultado em vez de apagado.',
      );
      if (editing?.id === toDelete.id) setEditing(null);
      setToDelete(null);
      products.reload();
    } catch (e) {
      toast.error(toAppError(e, 'Não foi possível excluir o presente.').message);
      setToDelete(null);
    }
  }

  const list = products.data ?? [];

  return (
    <>
      <AdminPageTitle
        title="Cadastrar presentes"
        subtitle="Adicione itens à lista, organize por categoria e informe onde encontrar."
        aside={products.data && <TotalPill label="Cadastrados:" value={String(list.length)} />}
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-5">
          <GiftForm
            editing={editing}
            categories={categories.data ?? []}
            onSaved={() => { setEditing(null); products.reload(); }}
            onCancelEdit={() => setEditing(null)}
            onManageCategories={() => setCatsOpen(true)}
          />
        </div>
        <div className="lg:col-span-7">
          <DataTable
            columns={['Produto', 'Categoria', 'Preço estimado', 'Lojas', 'Ações']}
            rightAligned={[4]}
            hideOnMobile={[3]}
            heading={{ title: 'Produtos cadastrados', count: list.length === 1 ? '1 item' : `${list.length} itens` }}
            state={{
              loading: products.loading && !products.data,
              error: products.error && !products.data ? products.error : null,
              empty: !!products.data && list.length === 0,
              reload: products.reload,
            }}
            emptyText="Nenhum presente cadastrado ainda. Use o formulário para adicionar o primeiro."
          >
            {list.map((p) => (
              <tr key={p.id} className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change">
                <td className={td}>
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt="" className="w-10 h-10 rounded-sm object-cover shrink-0" loading="lazy" />
                    ) : (
                      <span className="w-10 h-10 rounded-sm bg-light-surface-container flex items-center justify-center shrink-0" aria-hidden="true">
                        <Icon name="image" className="text-[18px] text-light-outline" />
                      </span>
                    )}
                    <span className="font-medium text-light-on-surface">{p.name}</span>
                    {!p.active && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">Oculto</span>
                    )}
                  </div>
                </td>
                <td className={tdMuted}>{p.categoryName}</td>
                <td className={`${tdMuted} tabular-nums whitespace-nowrap`}>{p.estimatedPrice === null ? '—' : formatBRL(p.estimatedPrice)}</td>
                <td className={`${tdMuted} hidden sm:table-cell`}>{p.stores.length === 0 ? '—' : p.stores.length === 1 ? '1 loja' : `${p.stores.length} lojas`}</td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center justify-end gap-1">
                    <button type="button" aria-label={`Editar ${p.name}`} onClick={() => { setEditing(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`${btn.icon} w-8 h-8`}>
                      <Icon name="edit" className="text-[18px]" />
                    </button>
                    <button type="button" aria-label={`Excluir ${p.name}`} onClick={() => setToDelete(p)} className={`${btn.icon} w-8 h-8 text-light-error hover:bg-light-error-container/50`}>
                      <Icon name="delete" className="text-[18px]" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </DataTable>
        </div>
      </div>

      <CategoryManager open={catsOpen} categories={categories.data ?? []} usage={usage} onClose={() => setCatsOpen(false)} onChanged={reloadAll} />

      <ConfirmDialog
        open={!!toDelete}
        danger
        title="Excluir presente?"
        description={
          <>
            <p><strong>{toDelete?.name}</strong> será removido da lista.</p>
            <p className="mt-2">Se alguém já reservou (ou reservou antes) esse presente, ele não é apagado: fica oculto para preservar o histórico da reserva.</p>
          </>
        }
        confirmLabel="Excluir"
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
