-- Avisos de quedadas con fecha, y aviso a quien la propone cuando alguien se apunta
alter table public.notificaciones add column if not exists quedada_id uuid
  constraint notificaciones_quedada_id_fkey references public.quedadas(id) on delete cascade;

create or replace function public.avisar_asistencia() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notificaciones (user_id, from_user_id, type, bar_id, quedada_id)
  select q.user_id, new.user_id, 'quedada_join', q.bar_id, q.id
  from public.quedadas q
  where q.id = new.quedada_id and q.user_id <> new.user_id
    -- Desapuntarse y volver a apuntarse no repite el aviso
    and not exists (select 1 from public.notificaciones n
      where n.type = 'quedada_join' and n.quedada_id = q.id and n.from_user_id = new.user_id);
  return new;
end $$;
revoke execute on function public.avisar_asistencia() from public, anon, authenticated;
drop trigger if exists on_quedada_asistente_aviso on public.quedada_asistentes;
create trigger on_quedada_asistente_aviso after insert on public.quedada_asistentes
  for each row execute function public.avisar_asistencia();

create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.type in ('new_bar','new_opinion','mention','quedada','quedada_join','post_comment','post_tag','post_reply') then
    perform net.http_post(
      url := 'https://jxcehygywtwompblqstv.supabase.co/functions/v1/enviar-push',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  end if;
  return new;
end $$;

-- Los datos solo se pueden leer con la sesión iniciada
alter policy "Reseñas visibles para todos" on public.resenas to authenticated;
alter policy "Favoritos visibles" on public.favoritos to authenticated;
alter policy "Checkins visibles" on public.checkins to authenticated;
alter policy "Comentarios visibles" on public.comentarios to authenticated;
alter policy "Likes visibles" on public.likes to authenticated;
alter policy "Reacciones visibles" on public.reacciones to authenticated;
alter policy "Fotos visibles" on public.bar_fotos to authenticated;
alter policy "Historias visibles" on public.historias to authenticated;
alter policy "Posts visibles" on public.posts to authenticated;
alter policy "Post likes visibles" on public.post_likes to authenticated;
alter policy "Post comentarios visibles" on public.post_comentarios to authenticated;
alter policy "Quedadas visibles" on public.quedadas to authenticated;
alter policy "Respuestas visibles" on public.historia_respuestas to authenticated;
alter policy "Asistentes visibles" on public.quedada_asistentes to authenticated;
alter policy "Perfiles visibles para todos" on public.profiles to authenticated;
alter policy "Bares visibles para todos" on public.bares to authenticated;
alter policy "Etiquetas visibles" on public.post_etiquetas to authenticated;
-- Impide listar las imágenes sin sesión (las fotos siguen abriéndose por su enlace)
alter policy "Imágenes públicas" on storage.objects to authenticated;

notify pgrst, 'reload schema';
