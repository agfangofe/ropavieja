-- «Quiero ir», en lugar de «Favorito». Se guarda en la misma tabla (favoritos): cada fila es alguien que quiere ir a un bar.

-- 1. Avisa a la gente de mis grupos que también quiere ir a ese bar. Marcar y desmarcar no repite el aviso
create function public.avisar_quiero_ir() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notificaciones (user_id, from_user_id, type, bar_id)
  select f.user_id, new.user_id, 'quiero_ir', new.bar_id
  from public.favoritos f
  where f.bar_id = new.bar_id and f.user_id <> new.user_id
    and exists (select 1 from public.grupo_miembros yo join public.grupo_miembros otro using (grupo_id)
      where yo.user_id = new.user_id and otro.user_id = f.user_id)
    and not exists (select 1 from public.notificaciones n
      where n.user_id = f.user_id and n.from_user_id = new.user_id and n.type = 'quiero_ir' and n.bar_id = new.bar_id
        and n.created_at > now() - interval '30 days');
  return null;
end $$;
revoke execute on function public.avisar_quiero_ir() from public, anon, authenticated;
create trigger favoritos_avisar after insert on public.favoritos for each row execute function public.avisar_quiero_ir();

-- 2. Al ir (puntuar el bar, marcar «Estuve aquí» o publicar una foto allí), deja de estar pendiente
create function public.ya_he_ido() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  delete from public.favoritos where bar_id = new.bar_id and user_id = new.user_id;
  return null;
end $$;
revoke execute on function public.ya_he_ido() from public, anon, authenticated;
create trigger resenas_ya_he_ido after insert on public.resenas for each row execute function public.ya_he_ido();
create trigger checkins_ya_he_ido after insert or update on public.checkins for each row execute function public.ya_he_ido();
create trigger posts_ya_he_ido after insert on public.posts for each row when (new.bar_id is not null) execute function public.ya_he_ido();

-- Lo mismo con los favoritos de antes: si ya habían ido, no son un pendiente
delete from public.favoritos f
where exists (select 1 from public.resenas r where r.bar_id = f.bar_id and r.user_id = f.user_id)
   or exists (select 1 from public.checkins c where c.bar_id = f.bar_id and c.user_id = f.user_id);

-- 3. Se puede silenciar aparte, como los demás
alter table public.avisos_silenciados drop constraint avisos_silenciados_tema_check;
alter table public.avisos_silenciados add constraint avisos_silenciados_tema_check
  check (tema = any (array['fotos', 'quedadas', 'bares', 'opiniones', 'comentarios', 'etiquetas', 'quiero']));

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
    when new.type = 'quiero_ir' then 'quiero'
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
    and type <> all (array['new_user', 'quedada_cancel', 'quedada_cambio', 'quiero_ir']));
