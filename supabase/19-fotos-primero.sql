-- El feed de fotos es la pantalla principal.
-- 1. Una publicación puede llevar varias fotos aunque no sea de ningún bar.
-- 2. Aviso al móvil cuando alguien sube fotos, que se puede quitar en Ajustes.
-- Las quedadas ya no salen en la app, pero sus tablas se quedan como estaban.

alter table public.bar_fotos alter column bar_id drop not null;
alter table public.bar_fotos add constraint bar_fotos_de_bar_o_publicacion check (bar_id is not null or post_id is not null);

alter table public.avisos_silenciados drop constraint avisos_silenciados_tema_check;
alter table public.avisos_silenciados add constraint avisos_silenciados_tema_check
  check (tema in ('fotos','quedadas','bares','opiniones','comentarios','etiquetas'));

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

notify pgrst, 'reload schema';
