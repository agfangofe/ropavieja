-- Las fotos dejan de ser públicas: se abren con un enlace firmado que caduca, y ese enlace solo se le da
-- a quien puede ver la publicación, la historia o el perfil donde sale la foto.

-- Se ejecuta con los permisos de quien pregunta: valen las mismas reglas que ya tiene cada tabla
create function public.se_ve_la_foto(p_ruta text) returns boolean
language sql stable set search_path to '' as $$
  select exists (select 1 from public.bar_fotos where split_part(image_url, '/bar-images/', 2) = p_ruta)
      or exists (select 1 from public.historias where split_part(image_url, '/bar-images/', 2) = p_ruta)
      or exists (select 1 from public.profiles where split_part(avatar_url, '/bar-images/', 2) = p_ruta)
      or exists (select 1 from public.posts where split_part(image_url, '/bar-images/', 2) = p_ruta);
$$;
revoke execute on function public.se_ve_la_foto(text) from public, anon;
grant execute on function public.se_ve_la_foto(text) to authenticated;

alter policy "Imágenes públicas" on storage.objects
  using (bucket_id = 'bar-images' and (owner = (select auth.uid()) or public.se_ve_la_foto(name)));
alter policy "Imágenes públicas" on storage.objects rename to "Ver las fotos de tus grupos";

-- Pasadas las 24 horas, una historia solo la ve quien la subió
alter policy "Historias visibles" on public.historias
  using (public.coincide_en_grupos(user_id, grupos) and (user_id = (select auth.uid()) or expires_at > now()));

-- Último paso, con la app que ya pide los enlaces publicada:
-- update storage.buckets set public = false where id = 'bar-images';
