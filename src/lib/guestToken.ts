/**
 * Token de identificação privada do convidado.
 * - 32 bytes aleatórios do navegador (crypto), em base64url (43 caracteres).
 * - Guardado só no navegador. O banco guarda apenas o hash (sha256).
 * - Quem perde o armazenamento do navegador perde o acesso aos próprios registros.
 */
const STORAGE_KEY = 'bw_casanova_token_v1';
let memoryToken: string | null = null; // fallback se o localStorage estiver bloqueado

export function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isValidToken(token: string | null | undefined): token is string {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{32,128}$/.test(token);
}

export function getStoredToken(): string | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isValidToken(stored)) return stored;
  } catch {
    /* localStorage indisponível */
  }
  return isValidToken(memoryToken) ? memoryToken : null;
}

export function getOrCreateToken(): string {
  const existing = getStoredToken();
  if (existing) return existing;
  const token = generateToken();
  memoryToken = token;
  try {
    localStorage.setItem(STORAGE_KEY, token);
  } catch {
    /* segue com o token em memória */
  }
  return token;
}

export function clearToken(): void {
  memoryToken = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignora */
  }
}
