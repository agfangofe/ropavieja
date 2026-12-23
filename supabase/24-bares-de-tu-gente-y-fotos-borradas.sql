-- 1. Un bar lo cambia quien comparte grupo con quien lo añadió o con alguien que lo usa. Antes, cualquiera con cuenta.

create function public.puedo_cambiar_bar(p_bar uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.bares where id = p_bar and public.comparte_grupo(added_by))
    -- Haberlo puntuado uno mismo no basta: si no, a un desconocido le valdría con ponerle nota
    or exists (
      select 1 from (
        select user_id from public.resenas where bar_id = p_bar
        union select user_id from public.posts where bar_id = p_bar
        union select user_id from public.favoritos where bar_id = p_bar
        union select user_id from public.checkins where bar_id = p_bar
        union select user_id from public.bar_fotos where bar_id = p_bar
      ) u where u.user_id <> (select auth.uid()) and public.comparte_grupo(u.user_id))
    -- Quien lo añadió borró su cuenta y no lo usa nadie más
    or exists (select 1 from public.bares where id = p_bar and added_by is null and not public.bar_usado_por_otros(p_bar));
$$;
revoke execute on function public.puedo_cambiar_bar(uuid) from public, anon;
grant execute on function public.puedo_cambiar_bar(uuid) to authenticated;

alter policy "Cualquiera puede editar bares" on public.bares to authenticated
  using (public.puedo_cambiar_bar(id)) with check (public.puedo_cambiar_bar(id));
alter policy "Cualquiera puede editar bares" on public.bares rename to "Cambiar los bares de tu gente";

-- Y solo su ficha: ni quién lo añadió ni cuándo
revoke update on public.bares from anon, authenticated;
grant update (name, barrio, precio_cana, precio_doble, precio_tercio, precio_vermut, lat, lng) on public.bares to authenticated;

-- Este disparador apunta la última actividad al opinar: ahora lo hace por su cuenta, porque quien opina ya no puede tocar esa columna
create or replace function public.update_bar_activity() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  update public.bares set last_activity_at = now() where id = new.bar_id;
  return new;
end $$;
revoke execute on function public.update_bar_activity() from public, anon, authenticated;

-- 2. Al borrar una foto se borra también el archivo, con su miniatura. Lo hace el móvil de quien la subió
-- (src/lib/fotos.js), justo al borrarla; y una vez al día repasa lo que haya quedado suelto.

-- Mis archivos que ya no usa nadie. Los de hoy no cuentan, que pueden estar a medio publicar, salvo los que se acaban de borrar (p_recientes)
create function public.mis_fotos_sin_uso(p_recientes text[] default '{}') returns setof text
language sql stable security definer set search_path to '' as $$
  select o.name from storage.objects o
  where o.bucket_id = 'bar-images' and o.owner = (select auth.uid())
    and (o.created_at < now() - interval '1 day' or o.name = any (p_recientes))
    and case when o.name like 'mini/%'
      then not exists (select 1 from storage.objects f where f.bucket_id = 'bar-images' and f.name = substr(o.name, 6))
      else not exists (select 1 from public.bar_fotos where strpos(image_url, o.name) > 0)
        and not exists (select 1 from public.historias where strpos(image_url, o.name) > 0)
        and not exists (select 1 from public.posts where strpos(image_url, o.name) > 0)
        and not exists (select 1 from public.profiles where strpos(avatar_url, o.name) > 0)
        and not exists (select 1 from public.bares where strpos(image_url, o.name) > 0)
        and not exists (select 1 from public.resenas where strpos(image_url, o.name) > 0)
      end
  limit 200;
$$;
revoke execute on function public.mis_fotos_sin_uso(text[]) from public, anon;
grant execute on function public.mis_fotos_sin_uso(text[]) to authenticated;

-- Una miniatura es de quien subió la foto, la hiciera quien la hiciera; si la foto ya no está, de quien la hizo
create function public.mini_mia(p_mini text) returns boolean
language sql stable security definer set search_path to '' as $$
  select coalesce(
    (select owner = (select auth.uid()) from storage.objects where bucket_id = 'bar-images' and name = substr(p_mini, 6)),
    exists (select 1 from storage.objects where bucket_id = 'bar-images' and name = p_mini and owner = (select auth.uid())));
$$;
revoke execute on function public.mini_mia(text) from public, anon;
grant execute on function public.mini_mia(text) to authenticated;

-- Para borrar hay que poder ver: las miniaturas de mis fotos, también cuando ya no están publicadas
alter policy "Imágenes públicas" on storage.objects
  using (bucket_id = 'bar-images' and (
    (owner = (select auth.uid()) and (name not like 'mini/%' or created_at > now() - interval '10 minutes'))
    or public.se_ve_la_foto(name)
    or (name like 'mini/%' and public.mini_mia(name))));

alter policy "Borrar imagen propia" on storage.objects
  using (bucket_id = 'bar-images' and case when name like 'mini/%' then public.mini_mia(name) else owner = (select auth.uid()) end);
