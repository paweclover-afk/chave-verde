-- Opcional: os buckets também são preparados automaticamente pela API.
-- Armazena um JSON por comentário para preservar publicações simultâneas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memorias-comentarios', 'memorias-comentarios', false, 16384, array['application/json'])
on conflict (id) do update set public = false;

update storage.buckets set public = false, file_size_limit = 52428800,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','image/heif','video/mp4','video/webm','video/quicktime','video/x-m4v']
where id = 'fotos-natal';
