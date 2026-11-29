-- =============================================================================
-- Migração 4/4: Storage (fotos dos produtos e QR Code do PIX)
-- =============================================================================
-- Bucket público: qualquer pessoa LÊ o arquivo pela URL pública.
-- Somente o administrador envia, troca ou remove arquivos.
-- SVG não é aceito (evita script embutido em imagem).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gift-images', 'gift-images', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "gift-images: admin envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'gift-images' and public.is_admin());

create policy "gift-images: admin lista" on storage.objects
  for select to authenticated
  using (bucket_id = 'gift-images' and public.is_admin());

create policy "gift-images: admin atualiza" on storage.objects
  for update to authenticated
  using (bucket_id = 'gift-images' and public.is_admin())
  with check (bucket_id = 'gift-images' and public.is_admin());

create policy "gift-images: admin remove" on storage.objects
  for delete to authenticated
  using (bucket_id = 'gift-images' and public.is_admin());
