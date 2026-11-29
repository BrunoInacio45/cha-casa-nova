import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GuestProvider } from '@/contexts/GuestContext';
import { clearToken } from '@/lib/guestToken';
import { clearDeviceProfile } from '@/lib/deviceProfile';
import { IdentifyModal } from './IdentifyModal';

const registerGuest = vi.fn();
vi.mock('@/services/guests', () => ({
  registerGuest: (...a: unknown[]) => registerGuest(...a),
  getMyProfile: vi.fn().mockResolvedValue({ guest: null, rsvp: null }),
}));
vi.mock('@/services/gifts', () => ({ listMyGifts: vi.fn().mockResolvedValue([]) }));
vi.mock('@/services/rsvp', () => ({ saveRsvp: vi.fn(), cancelRsvp: vi.fn() }));

function setup(mode?: 'device' | 'account') {
  const onDone = vi.fn();
  render(
    <GuestProvider>
      <IdentifyModal open mode={mode} title="Antes de continuar" description="Descrição" onClose={() => {}} onDone={onDone} />
    </GuestProvider>,
  );
  return onDone;
}

function fill() {
  fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Ana Clara Souza' } });
  fireEvent.change(screen.getByLabelText('Telefone com DDD'), { target: { value: '34999991111' } });
  fireEvent.click(screen.getByRole('button', { name: /continuar|salvar/i }));
}

describe('IdentifyModal', () => {
  beforeEach(() => {
    localStorage.clear();
    clearToken();
    clearDeviceProfile();
    registerGuest.mockReset();
    registerGuest.mockResolvedValue({ fullName: 'Ana Clara Souza', phone: '34999991111' });
  });
  afterEach(cleanup);

  it('reserva (device): mostra o aviso, não chama o servidor e guarda só no aparelho', async () => {
    const onDone = setup('device');
    expect(screen.getByText(/seus dados não são salvos/i)).toBeTruthy();
    expect(screen.getByText(/ficam apenas neste aparelho/i)).toBeTruthy();
    fill();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith({ fullName: 'Ana Clara Souza', phone: '34999991111' }));
    expect(registerGuest).not.toHaveBeenCalled();
    expect(localStorage.getItem('bw_casanova_device_profile_v1')).toContain('Ana Clara Souza');
    expect(localStorage.getItem('bw_casanova_token_v1')).toBeTruthy();
  });

  it('presença (account): sem o aviso e salva no servidor', async () => {
    const onDone = setup();
    expect(screen.queryByText(/seus dados não são salvos/i)).toBeNull();
    fill();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(registerGuest).toHaveBeenCalledTimes(1);
  });

  it('valida nome e telefone antes de guardar', () => {
    const onDone = setup('device');
    fireEvent.click(screen.getByRole('button', { name: /continuar/i }));
    expect(onDone).not.toHaveBeenCalled();
    expect(localStorage.getItem('bw_casanova_device_profile_v1')).toBeNull();
  });
});
