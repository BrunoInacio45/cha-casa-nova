import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { checkIsAdmin, signIn as signInService, signOut as signOutService } from '@/services/auth';
import { useToast } from './ToastContext';

/**
 * Estado da sessão administrativa.
 * "forbidden" = tem login no Supabase mas não está na tabela admins.
 * Isto é só experiência de uso: quem protege os dados são as políticas RLS do banco.
 */
type AuthStatus = 'loading' | 'anonymous' | 'admin' | 'forbidden';

interface AuthContextValue {
  status: AuthStatus;
  email: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const wasAdmin = useRef(false);
  const signingOut = useRef(false);
  // O Supabase reemite a sessão ao voltar para a aba: só a troca de usuário refaz a checagem.
  const userId = session?.user.id ?? null;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoaded(true);
    });
    // Não chamar o Supabase de dentro deste callback (risco de travar): só guarda a sessão.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'SIGNED_OUT' && wasAdmin.current && !signingOut.current) {
        toast.error('Sua sessão administrativa expirou. Entre novamente.');
      }
    });
    return () => data.subscription.unsubscribe();
  }, [toast]);

  useEffect(() => {
    if (!sessionLoaded) return;
    if (!userId) {
      wasAdmin.current = false;
      setStatus('anonymous');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    checkIsAdmin()
      .then((isAdmin) => {
        if (cancelled) return;
        wasAdmin.current = isAdmin;
        setStatus(isAdmin ? 'admin' : 'forbidden');
      })
      .catch(() => {
        if (!cancelled) setStatus('forbidden');
      });
    return () => {
      cancelled = true;
    };
  }, [userId, sessionLoaded]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      email: session?.user.email ?? null,
      signIn: signInService,
      signOut: async () => {
        signingOut.current = true;
        try {
          await signOutService();
        } finally {
          signingOut.current = false;
        }
      },
    }),
    [status, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}
