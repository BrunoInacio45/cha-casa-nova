import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Listener = (event: string, session: unknown) => void;
const h = vi.hoisted(() => ({ listener: null as null | ((event: string, session: unknown) => void), checkIsAdmin: vi.fn() }));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1', email: 'admin@teste.dev' } } } }),
      onAuthStateChange: (cb: Listener) => {
        h.listener = cb;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    },
  },
}));
vi.mock('@/services/auth', () => ({
  checkIsAdmin: h.checkIsAdmin,
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

import { AuthProvider, useAuth } from './AuthContext';
import { ToastProvider } from './ToastContext';

let mounts = 0;
/** Imita o painel: só existe quando status === 'admin' e guarda o que a pessoa digitou. */
function Panel() {
  const { status } = useAuth();
  if (status !== 'admin') return <p>status: {status}</p>;
  return <Form />;
}
function Form() {
  const [text, setText] = useState('');
  useEffect(() => {
    mounts += 1; // conta montagens reais (não renderizações)
  }, []);
  return <input aria-label="nome" value={text} onChange={(e) => setText(e.target.value)} />;
}
const session = (id: string) => ({ user: { id, email: `${id}@teste.dev` } });

async function renderAdmin() {
  render(
    <ToastProvider>
      <AuthProvider>
        <Panel />
      </AuthProvider>
    </ToastProvider>,
  );
  return screen.findByLabelText('nome');
}

describe('AuthProvider: voltar para a aba do navegador', () => {
  beforeEach(() => {
    mounts = 0;
    h.listener = null;
    h.checkIsAdmin.mockReset().mockResolvedValue(true);
  });

  it('SIGNED_IN reemitido com sessão nova do MESMO usuário não derruba o painel nem refaz a checagem', async () => {
    const input = await renderAdmin();
    await userEvent.type(input, 'Jogo de panelas');
    expect(mounts).toBe(1);

    // O Supabase faz isto sempre que a aba volta a ficar visível.
    for (let i = 0; i < 3; i++) {
      await act(async () => h.listener?.('SIGNED_IN', session('u1')));
      await act(async () => h.listener?.('TOKEN_REFRESHED', session('u1')));
    }

    expect(screen.getByLabelText('nome')).toBe(input); // mesmo elemento: não foi remontado
    expect(screen.getByLabelText('nome')).toHaveValue('Jogo de panelas'); // nada digitado foi perdido
    expect(screen.queryByText(/status: loading/)).toBeNull();
    expect(h.checkIsAdmin).toHaveBeenCalledTimes(1);
    expect(mounts).toBe(1);
  });

  it('outro usuário entrando refaz a checagem de admin', async () => {
    await renderAdmin();
    h.checkIsAdmin.mockResolvedValue(false);
    await act(async () => h.listener?.('SIGNED_IN', session('u2')));
    expect(await screen.findByText('status: forbidden')).toBeInTheDocument();
    expect(h.checkIsAdmin).toHaveBeenCalledTimes(2);
  });

  it('SIGNED_OUT volta para anônimo', async () => {
    await renderAdmin();
    await act(async () => h.listener?.('SIGNED_OUT', null));
    expect(await screen.findByText('status: anonymous')).toBeInTheDocument();
  });
});
