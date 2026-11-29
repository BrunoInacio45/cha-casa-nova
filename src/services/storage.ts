import { supabase } from '@/lib/supabase';
import { AppError, toAppError } from '@/lib/errors';

const BUCKET = 'gift-images';
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

/** Valida o arquivo antes de enviar. Retorna a mensagem de erro ou null. */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED.includes(file.type)) return 'Use uma imagem JPG, PNG, WebP ou GIF.';
  if (file.size > MAX_BYTES) return 'A imagem deve ter no máximo 5 MB.';
  return null;
}

/** Envia a imagem ao Storage (somente admin) e devolve a URL pública. */
export async function uploadImage(file: File, folder: 'products' | 'pix'): Promise<string> {
  const invalid = validateImageFile(file);
  if (invalid) throw new AppError(invalid, 'invalid_file');
  const path = `${folder}/${crypto.randomUUID()}.${EXT[file.type]}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw toAppError(error, 'Falha no envio da imagem. Tente novamente.');
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
