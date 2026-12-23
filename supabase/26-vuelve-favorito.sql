-- Vuelve «Favorito» y se deshace «Quiero ir» (supabase/25). Los favoritos no caducan al ir al bar ni avisan a nadie.

drop trigger favoritos_avisar on public.favoritos;
drop trigger resenas_ya_he_ido on public.resenas;
drop trigger checkins_ya_he_ido on public.checkins;
drop trigger posts_ya_he_ido on public.posts;
drop function public.avisar_quiero_ir();
drop function public.ya_he_ido();

delete from public.notificaciones where type = 'quiero_ir';
delete from public.avisos_silenciados where tema = 'quiero';
alter table public.avisos_silenciados drop constraint avisos_silenciados_tema_check;
alter table public.avisos_silenciados add constraint avisos_silenciados_tema_check
  check (tema = any (array['fotos', 'quedadas', 'bares', 'opiniones', 'comentarios', 'etiquetas']));

create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  v_tema text := case
    when new.type = 'new_photo' then 'fotos'
    when new.type in ('quedada','quedada_join','quedada_cancel','quedada_cambio') then 'quedadas'
    when new.type = 'new_bar' then 'bares'
    when new.type = 'new_opinion' then 'opiniones'
    when new.type in ('mention','post_comment','post_reply','historia_reply') then 'comentarios'
    when new.type = 'post_tag' then 'etiquetas'
    when new.type in ('problema','new_user') then 'app' -- para quien lleva la app: no se puede quitar
  end;
begin
  if v_tema is null or exists (
    select 1 from public.avisos_silenciados s where s.user_id = new.user_id and s.tema = v_tema
  ) then
    return new;
  end if;
  perform net.http_post(
    url := 'https://jxcehygywtwompblqstv.supabase.co/functions/v1/enviar-push',
    body := jsonb_build_object('id', new.id),
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
  return new;
end $$;

-- Este aviso solo lo crea la base de datos
alter policy "Crear notificaciones" on public.notificaciones
  with check (from_user_id = (select auth.uid()) and public.comparte_grupo(user_id) and texto is null
    and type <> all (array['new_user', 'quedada_cancel', 'quedada_cambio']));
