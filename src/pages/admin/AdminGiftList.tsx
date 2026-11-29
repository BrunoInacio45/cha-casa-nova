import { useAsync } from '@/hooks/useAsync';
import { listAdminGiftStatus } from '@/services/adminData';
import { AdminPageTitle, TotalPill } from '@/components/admin/AdminLayout';
import { DataTable, td, tdMuted } from '@/components/admin/DataTable';
import type { AdminGiftRow } from '@/types/domain';

const badge = 'inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-sm';
const STATUS: Record<AdminGiftRow['status'], { label: string; cls: string }> = {
  available: { label: 'Disponível', cls: 'bg-light-secondary-container text-light-on-secondary-container' },
  reserved: { label: 'Reservado', cls: 'bg-light-tertiary-container text-light-on-tertiary-container' },
  hidden: { label: 'Oculto', cls: 'bg-light-surface-container text-light-on-surface-variant' },
};

/** Status de cada presente. Reservas são anônimas: o painel mostra que está reservado, nunca por quem. */
export function AdminGiftList() {
  const { data, loading, error, reload } = useAsync(listAdminGiftStatus, []);
  const reserved = (data ?? []).filter((r) => r.status === 'reserved').length;

  return (
    <>
      <AdminPageTitle
        title="Visualizar lista de presentes"
        subtitle="Acompanhe quais presentes estão disponíveis e quais já foram reservados."
        aside={data && <TotalPill label="Reservados:" value={`${reserved} de ${data.length}`} />}
      />
      <DataTable
        columns={['Nome do produto', 'Categoria', 'Status']}
        state={{ loading: loading && !data, error: error && !data ? error : null, empty: !!data && data.length === 0, reload }}
        emptyText="Nenhum presente cadastrado ainda."
      >
        {(data ?? []).map((r) => (
          <tr key={r.productId} className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change">
            <td className={`${td} font-medium text-light-on-surface`}>{r.productName}</td>
            <td className={tdMuted}>{r.categoryName}</td>
            <td className="py-3.5 px-4">
              <span className={`${badge} ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
              {r.status === 'reserved' && !r.active && (
                <span className={`${badge} ml-1.5 bg-light-surface-container text-light-on-surface-variant`}>Oculto</span>
              )}
            </td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
