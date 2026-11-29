/**
 * Nome e telefone informados ao reservar um presente.
 * Ficam SÓ neste aparelho (localStorage): nunca são enviados nem salvos no servidor.
 * Servem apenas para identificar o registro das reservas feitas daqui.
 */
import type { GuestProfile } from '@/types/domain';

const STORAGE_KEY = 'bw_casanova_device_profile_v1';
let memoryProfile: GuestProfile | null = null; // fallback se o localStorage estiver bloqueado

function isProfile(value: unknown): value is GuestProfile {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.fullName === 'string' && typeof v.phone === 'string' && v.fullName.length > 0;
}

export function getDeviceProfile(): GuestProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isProfile(parsed)) return { fullName: parsed.fullName, phone: parsed.phone };
    }
  } catch {
    /* localStorage indisponível ou conteúdo inválido */
  }
  return memoryProfile;
}

export function saveDeviceProfile(profile: GuestProfile): void {
  memoryProfile = { fullName: profile.fullName, phone: profile.phone };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryProfile));
  } catch {
    /* segue com o perfil em memória */
  }
}

export function clearDeviceProfile(): void {
  memoryProfile = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignora */
  }
}
