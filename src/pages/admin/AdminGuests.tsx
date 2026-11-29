import { useAsync } from '@/hooks/useAsync';
import { listAdminRsvps } from '@/services/adminData';
import { AdminPageTitle, TotalPill } from '@/components/admin/AdminLayout';
import { DataTable, TableMessage, td, tdMuted } from '@/components/admin/DataTable';
import { formatPhone } from '@/lib/phone';
import { formatDateTime, pluralize } from '@/lib/format';

/** Lista de convidados confirmados (dados privados: só o admin enxerga). */
export function AdminGuests() {
  const { data, loading, error, reload } = useAsync(listAdminRsvps, []);
  const total = (data ?? []).reduce((sum, r) => sum + r.totalPeople, 0);

  return (
    <>
      <AdminPageTitle
        title="Lista de convidados"
        subtitle="Pessoas que já confirmaram presença no chá de casa nova."
        aside={data && <TotalPill label="Total confirmado:" value={pluralize(total, 'pessoa', 'pessoas')} />}
      />
      <DataTable
        columns={['Responsável pela confirmação', 'Telefone', 'Acompanhantes', 'Total de pessoas', 'Data da confirmação']}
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
          </tr>
        ))}
      </DataTable>
      <TableMessage />
    </>
  );
}
