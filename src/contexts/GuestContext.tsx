import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getOrCreateToken, getStoredToken } from '@/lib/guestToken';
import { getDeviceProfile, saveDeviceProfile } from '@/lib/deviceProfile';
import { normalizePhone } from '@/lib/phone';
import { cancelRsvp as cancelRsvpService, saveRsvp as saveRsvpService } from '@/services/rsvp';
import { getMyProfile, registerGuest } from '@/services/guests';
import { listMyGifts } from '@/services/gifts';
import type { GuestProfile, MyGift, Rsvp } from '@/types/domain';

interface GuestContextValue {
  /** false enquanto confere, no servidor, a identificação guardada neste navegador. */
  ready: boolean;
  /** Token privado deste navegador (null se a pessoa ainda não se identificou). */
  token: string | null;
  /** Cadastro de quem confirmou presença (único dado pessoal guardado no servidor). */
  profile: GuestProfile | null;
  /**
   * Nome e telefone usados para identificar, NESTE aparelho, as reservas de presentes.
   * Ficam só no navegador (nunca vão para o servidor). Cai para o cadastro da presença, se houver.
   */
  deviceProfile: GuestProfile | null;
  rsvp: Rsvp | null;
  myGifts: MyGift[];
  /** Muda a cada atualização de "Meus presentes": a lista pública recarrega com ela. */
  giftsVersion: number;
  myGiftsOpen: boolean;
  openMyGifts: () => void;
  closeMyGifts: () => void;
  /** Cadastra no servidor (confirmação de presença). */
  identify: (fullName: string, phone: string) => Promise<GuestProfile>;
  /** Guarda nome/telefone só neste aparelho (reservas de presentes): não chama o servidor. */
  identifyDevice: (fullName: string, phone: string) => GuestProfile;
  refreshMyGifts: () => Promise<void>;
  saveRsvp: (companions: string[]) => Promise<void>;
  cancelRsvp: () => Promise<void>;
}

const GuestContext = createContext<GuestContextValue | null>(null);

export function GuestProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [profile, setProfile] = useState<GuestProfile | null>(null);
  const [localProfile, setLocalProfile] = useState<GuestProfile | null>(() => getDeviceProfile());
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
        // Quem só reservou presentes não tem cadastro no servidor (reservas são anônimas): o token
        // continua valendo, só não há perfil/presença para mostrar.
        setProfile(me.guest);
        setRsvp(me.rsvp);
        setMyGifts(gifts);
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

  const identifyDevice = useCallback((fullName: string, phone: string) => {
    const saved: GuestProfile = { fullName: fullName.trim().replace(/\s+/g, ' '), phone: normalizePhone(phone) };
    const current = getOrCreateToken();
    saveDeviceProfile(saved);
    setToken(current);
    setLocalProfile(saved);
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
      ready, token, profile, deviceProfile: localProfile ?? profile, rsvp, myGifts, giftsVersion, myGiftsOpen,
      openMyGifts: () => setMyGiftsOpen(true),
      closeMyGifts: () => setMyGiftsOpen(false),
      identify, identifyDevice, refreshMyGifts, saveRsvp, cancelRsvp,
    }),
    [ready, token, profile, localProfile, rsvp, myGifts, giftsVersion, myGiftsOpen, identify, identifyDevice, refreshMyGifts, saveRsvp, cancelRsvp],
  );

  return <GuestContext.Provider value={value}>{children}</GuestContext.Provider>;
}

export function useGuest(): GuestContextValue {
  const ctx = useContext(GuestContext);
  if (!ctx) throw new Error('useGuest fora do GuestProvider');
  return ctx;
}
