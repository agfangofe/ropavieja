-- Avisos al autor de un post: comentarios (también al móvil) y me gusta (solo campanita)
alter table public.notificaciones add column if not exists post_id uuid
  constraint notificaciones_post_id_fkey references public.posts(id) on delete cascade;
create index if not exists notificaciones_post_id_idx on public.notificaciones(post_id);

create or replace function public.avisar_autor_post() returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  v_autor uuid;
  v_bar uuid;
  v_tipo text := case tg_table_name when 'post_comentarios' then 'post_comment' else 'post_like' end;
begin
  select user_id, bar_id into v_autor, v_bar from public.posts where id = new.post_id;
  if v_autor is null or v_autor = new.user_id then return new; end if;
  -- Quitar y volver a dar me gusta no repite el aviso
  if v_tipo = 'post_like' and exists (
    select 1 from public.notificaciones
    where type = v_tipo and post_id = new.post_id and from_user_id = new.user_id) then
    return new;
  end if;
  insert into public.notificaciones (user_id, from_user_id, type, bar_id, post_id)
  values (v_autor, new.user_id, v_tipo, v_bar, new.post_id);
  return new;
end $$;
revoke execute on function public.avisar_autor_post() from public, anon, authenticated;

drop trigger if exists on_post_comentario_aviso on public.post_comentarios;
create trigger on_post_comentario_aviso after insert on public.post_comentarios
  for each row execute function public.avisar_autor_post();
drop trigger if exists on_post_like_aviso on public.post_likes;
create trigger on_post_like_aviso after insert on public.post_likes
  for each row execute function public.avisar_autor_post();

-- Los comentarios en posts también mandan push
create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.type in ('new_bar','new_opinion','mention','quedada','post_comment') then
    perform net.http_post(
      url := 'https://jxcehygywtwompblqstv.supabase.co/functions/v1/enviar-push',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  end if;
  return new;
end $$;
