-- Miniaturas: cada foto «bars/x.jpg» puede tener una versión pequeña en «mini/bars/x.jpg», para listas y caras.
-- Son igual de privadas que la foto: las ve quien puede verla, y solo las puede hacer quien puede verla.

create or replace function public.se_ve_la_foto(p_ruta text) returns boolean
language sql stable set search_path to '' as $$
  with foto as (select regexp_replace(p_ruta, '^mini/', '') as ruta)
  select exists (select 1 from public.bar_fotos, foto where split_part(image_url, '/bar-images/', 2) = ruta)
      or exists (select 1 from public.historias, foto where split_part(image_url, '/bar-images/', 2) = ruta)
      or exists (select 1 from public.profiles, foto where split_part(avatar_url, '/bar-images/', 2) = ruta)
      or exists (select 1 from public.posts, foto where split_part(image_url, '/bar-images/', 2) = ruta);
$$;

-- ¿Existe (y la veo) la foto de la que sale esta miniatura? p_mia: ¿y es mía? Va en una función, con los permisos de
-- quien pregunta, porque una regla de storage.objects no puede consultar esa misma tabla directamente
create function public.foto_de_mini(p_mini text, p_mia boolean) returns boolean
language sql stable set search_path to '' as $$
  select exists (select 1 from storage.objects
    where bucket_id = 'bar-images' and name = substr(p_mini, 6) and (not p_mia or owner = (select auth.uid())));
$$;
revoke execute on function public.foto_de_mini(text, boolean) from public, anon;
grant execute on function public.foto_de_mini(text, boolean) to authenticated;

-- Haber hecho la miniatura de la foto de otro no da derecho a seguir viéndola (los minutos son para poder subirla)
alter policy "Imágenes públicas" on storage.objects
  using (bucket_id = 'bar-images' and (
    (owner = (select auth.uid()) and (name not like 'mini/%' or created_at > now() - interval '10 minutes'))
    or public.se_ve_la_foto(name)));

-- Una miniatura solo se sube si se ve la foto de la que sale. No se pueden sustituir: no hay regla para cambiar archivos
alter policy "Subir imagen autenticado" on storage.objects
  with check (bucket_id = 'bar-images' and (select auth.uid()) is not null and (
    name not like 'mini/%' or public.foto_de_mini(name, false)));

-- Quien borra su foto borra también la miniatura, la hiciera quien la hiciera
alter policy "Borrar imagen propia" on storage.objects
  using (bucket_id = 'bar-images' and (
    owner = (select auth.uid())
    or (name like 'mini/%' and public.foto_de_mini(name, true))));
