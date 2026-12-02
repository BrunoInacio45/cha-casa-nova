import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  listAdminGiftStatus: vi.fn(),
  listAdminRsvps: vi.fn(),
  cancelReservationAsAdmin: vi.fn(),
  cancelRsvpAsAdmin: vi.fn(),
}));
vi.mock('@/services/adminData', () => h);

import { ToastProvider } from '@/contexts/ToastContext';
import { AdminGiftList } from './AdminGiftList';
import { AdminGuests } from './AdminGuests';

const gift = (productId: string, productName: string, status: 'available' | 'reserved') => ({
  productId, productName, categoryName: 'Cozinha', active: true, status,
});
const rsvp = { rsvpId: 'r1', guestName: 'Ana Souza', phone: '34999990000', companions: ['Léo'], totalPeople: 2, confirmedAt: '2026-11-30T12:00:00Z' };

beforeEach(() => {
  vi.resetAllMocks();
  h.listAdminGiftStatus.mockResolvedValue([gift('p1', 'Panela', 'reserved'), gift('p2', 'Manta', 'available')]);
  h.listAdminRsvps.mockResolvedValue([rsvp]);
  h.cancelReservationAsAdmin.mockResolvedValue('canceled');
  h.cancelRsvpAsAdmin.mockResolvedValue('canceled');
});

describe('remoção de reserva (/admin/lista)', () => {
  it('só oferece o botão em presentes reservados e remove após confirmar', async () => {
    const user = userEvent.setup();
    render(<ToastProvider><AdminGiftList /></ToastProvider>);

    await user.click(await screen.findByRole('button', { name: 'Remover reserva de Panela' }));
    expect(screen.queryByRole('button', { name: 'Remover reserva de Manta' })).toBeNull();
    expect(h.cancelReservationAsAdmin).not.toHaveBeenCalled();

    await user.click(within(screen.getByRole('alertdialog', { hidden: true })).getByRole('button', { name: 'Remover', hidden: true }));
    expect(h.cancelReservationAsAdmin).toHaveBeenCalledWith('p1');
    expect(await screen.findByText('Reserva removida.')).toBeTruthy();
    expect(h.listAdminGiftStatus).toHaveBeenCalledTimes(2);
  });
});

describe('remoção de confirmação (/admin/convidados)', () => {
  it('cancelar o diálogo não remove nada', async () => {
    const user = userEvent.setup();
    render(<ToastProvider><AdminGuests /></ToastProvider>);

    await user.click(await screen.findByRole('button', { name: 'Remover confirmação de Ana Souza' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar', hidden: true }));
    expect(h.cancelRsvpAsAdmin).not.toHaveBeenCalled();
  });

  it('remove após confirmar e recarrega a lista', async () => {
    const user = userEvent.setup();
    render(<ToastProvider><AdminGuests /></ToastProvider>);

    await user.click(await screen.findByRole('button', { name: 'Remover confirmação de Ana Souza' }));
    await user.click(within(screen.getByRole('alertdialog', { hidden: true })).getByRole('button', { name: 'Remover', hidden: true }));
    expect(h.cancelRsvpAsAdmin).toHaveBeenCalledWith('r1');
    expect(await screen.findByText('Confirmação removida.')).toBeTruthy();
    expect(h.listAdminRsvps).toHaveBeenCalledTimes(2);
  });
});
