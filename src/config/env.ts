/** Leitura e validação das variáveis de ambiente (veja .env.example). */
const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

/** Chaves administrativas (service_role / secret) NUNCA podem ir para o navegador. */
export function looksLikeSecretKey(value: string): boolean {
  if (value.startsWith('sb_secret_')) return true;
  const parts = value.split('.');
  if (parts.length === 3) {
    try {
      const b64 = (parts[1] ?? '').replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
      return payload?.role === 'service_role';
    } catch {
      return false;
    }
  }
  return false;
}

const secretKeyDetected = key !== '' && looksLikeSecretKey(key);

export const env = {
  supabaseUrl: url,
  supabaseKey: secretKeyDetected ? '' : key,
  secretKeyDetected,
  isConfigured: url !== '' && key !== '' && !secretKeyDetected,
};
