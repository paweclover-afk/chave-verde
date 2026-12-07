-- Executar uma vez no SQL Editor do Supabase.
-- Bucket privado: acesso somente pela API usando service role e URLs temporárias.
-- Não criar políticas de acesso anônimo para este bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-natal', 'fotos-natal', false, 52428800,
  array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
