import { useState } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { useToast } from '@/contexts/ToastContext';
import { toAppError } from '@/lib/errors';
import { cancelRsvpAsAdmin, listAdminRsvps } from '@/services/adminData';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { btn } from '@/components/ui/styles';
import type { AdminRsvpRow } from '@/types/domain';
import { AdminPageTitle, TotalPill } from '@/components/admin/AdminLayout';
import { DataTable, TableMessage, td, tdMuted } from '@/components/admin/DataTable';
import { formatPhone } from '@/lib/phone';
import { formatDateTime, pluralize } from '@/lib/format';

/** Lista de convidados confirmados (dados privados: só o admin enxerga). */
export function AdminGuests() {
  const { data, loading, error, reload } = useAsync(listAdminRsvps, []);
  const total = (data ?? []).reduce((sum, r) => sum + r.totalPeople, 0);
  const toast = useToast();
  const [toRemove, setToRemove] = useState<AdminRsvpRow | null>(null);

  async function confirmRemove() {
    if (!toRemove) return;
    try {
      const outcome = await cancelRsvpAsAdmin(toRemove.rsvpId);
      if (outcome === 'canceled') toast.success('Confirmação removida.');
      else toast.info('Essa confirmação já tinha sido removida.');
      reload();
    } catch (e) {
      toast.error(toAppError(e, 'Não foi possível remover a confirmação.').message);
    }
    setToRemove(null);
  }

  return (
    <>
      <AdminPageTitle
        title="Lista de convidados"
        subtitle="Pessoas que já confirmaram presença no chá de casa nova."
        aside={data && <TotalPill label="Total confirmado:" value={pluralize(total, 'pessoa', 'pessoas')} />}
      />
      <DataTable
        columns={['Responsável pela confirmação', 'Telefone', 'Acompanhantes', 'Total de pessoas', 'Data da confirmação', 'Ações']}
        rightAligned={[5]}
        state={{ loading: loading && !data, error: error && !data ? error : null, empty: !!data && data.length === 0, reload }}
        emptyText="Ninguém confirmou presença ainda."
      >
        {(data ?? []).map((r) => (
          <tr key={r.rsvpId} className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change">
            <td className={`${td} font-medium text-light-on-surface`}>{r.guestName}</td>
            <td className={`${tdMuted} tabular-nums`}>{formatPhone(r.phone)}</td>
            <td className={r.companions.length ? tdMuted : `${td} text-light-outline`}>
              {r.companions.length ? r.companions.join(', ') : '—'}
            </td>
            <td className={`${td} text-light-on-surface tabular-nums`}>{r.totalPeople}</td>
            <td className={`${tdMuted} tabular-nums`}>{formatDateTime(r.confirmedAt)}</td>
            <td className="py-3.5 px-4 text-right">
              <button type="button" aria-label={`Remover confirmação de ${r.guestName}`} onClick={() => setToRemove(r)} className={btn.danger}>
                Remover
              </button>
            </td>
          </tr>
        ))}
      </DataTable>
      <TableMessage />
      <ConfirmDialog
        open={!!toRemove}
        danger
        title="Remover confirmação?"
        description={
          <>
            <p>
              A confirmação de <strong>{toRemove?.guestName}</strong>
              {toRemove && toRemove.companions.length > 0 && ` (${pluralize(toRemove.totalPeople, 'pessoa', 'pessoas')})`} sairá
              da lista e do total.
            </p>
            <p className="mt-2">Se quiser, o convidado pode confirmar de novo pelo site.</p>
          </>
        }
        confirmLabel="Remover"
        onConfirm={confirmRemove}
        onClose={() => setToRemove(null)}
      />
    </>
  );
}
