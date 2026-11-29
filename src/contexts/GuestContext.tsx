import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { clearToken, getOrCreateToken, getStoredToken } from '@/lib/guestToken';
import { cancelRsvp as cancelRsvpService, saveRsvp as saveRsvpService } from '@/services/rsvp';
import { getMyProfile, registerGuest } from '@/services/guests';
import { listMyGifts } from '@/services/gifts';
import type { GuestProfile, MyGift, Rsvp } from '@/types/domain';

interface GuestContextValue {
  /** false enquanto confere, no servidor, a identificação guardada neste navegador. */
  ready: boolean;
  /** Token privado deste navegador (null se a pessoa ainda não se identificou). */
  token: string | null;
  profile: GuestProfile | null;
  rsvp: Rsvp | null;
  myGifts: MyGift[];
  /** Muda a cada atualização de "Meus presentes": a lista pública recarrega com ela. */
  giftsVersion: number;
  myGiftsOpen: boolean;
  openMyGifts: () => void;
  closeMyGifts: () => void;
  identify: (fullName: string, phone: string) => Promise<GuestProfile>;
  refreshMyGifts: () => Promise<void>;
  saveRsvp: (companions: string[]) => Promise<void>;
  cancelRsvp: () => Promise<void>;
}

const GuestContext = createContext<GuestContextValue | null>(null);

export function GuestProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [profile, setProfile] = useState<GuestProfile | null>(null);
  const [rsvp, setRsvp] = useState<Rsvp | null>(null);
  const [myGifts, setMyGifts] = useState<MyGift[]>([]);
  const [giftsVersion, setGiftsVersion] = useState(0);
  const [myGiftsOpen, setMyGiftsOpen] = useState(false);

  // Ao abrir o site, confere no servidor quem é o dono do token guardado.
  useEffect(() => {
    const stored = getStoredToken();
    if (!stored) {
      setReady(true);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [me, gifts] = await Promise.all([getMyProfile(stored), listMyGifts(stored)]);
        if (cancelled) return;
        if (!me.guest) {
          // O servidor não conhece este token (ex.: banco recriado): recomeça sem identificação.
          clearToken();
          setToken(null);
        } else {
          setProfile(me.guest);
          setRsvp(me.rsvp);
          setMyGifts(gifts);
        }
      } catch {
        /* sem conexão: mantém o token e tenta de novo na próxima ação */
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshMyGifts = useCallback(async () => {
    const current = getStoredToken();
    if (current) setMyGifts(await listMyGifts(current));
    setGiftsVersion((v) => v + 1);
  }, []);

  const identify = useCallback(async (fullName: string, phone: string) => {
    const current = getOrCreateToken();
    const saved = await registerGuest(current, fullName, phone);
    setToken(current);
    setProfile(saved);
    return saved;
  }, []);

  const saveRsvp = useCallback(async (companions: string[]) => {
    const current = getStoredToken();
    if (!current) throw new Error('Sem identificação.');
    setRsvp(await saveRsvpService(current, companions));
  }, []);

  const cancelRsvp = useCallback(async () => {
    const current = getStoredToken();
    if (!current) throw new Error('Sem identificação.');
    await cancelRsvpService(current);
    setRsvp((prev) => (prev ? { ...prev, status: 'canceled' } : prev));
  }, []);

  const value = useMemo<GuestContextValue>(
    () => ({
      ready, token, profile, rsvp, myGifts, giftsVersion, myGiftsOpen,
      openMyGifts: () => setMyGiftsOpen(true),
      closeMyGifts: () => setMyGiftsOpen(false),
      identify, refreshMyGifts, saveRsvp, cancelRsvp,
    }),
    [ready, token, profile, rsvp, myGifts, giftsVersion, myGiftsOpen, identify, refreshMyGifts, saveRsvp, cancelRsvp],
  );

  return <GuestContext.Provider value={value}>{children}</GuestContext.Provider>;
}

export function useGuest(): GuestContextValue {
  const ctx = useContext(GuestContext);
  if (!ctx) throw new Error('useGuest fora do GuestProvider');
  return ctx;
}
