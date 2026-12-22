-- Cambiar una quedada sin cancelarla, y avisar a quienes se habían apuntado si cambia el día, la hora o el bar.

-- ── Solo quien la propuso, mientras siga en el grupo, y solo estos campos ──
create policy "Cambiar tu quedada" on public.quedadas for update to authenticated
  using (user_id = (select auth.uid()) and public.es_miembro(grupo_id))
  with check (user_id = (select auth.uid()) and public.es_miembro(grupo_id));
revoke update on public.quedadas from anon, authenticated;
grant update (title, description, bar_id, scheduled_at) on public.quedadas to authenticated;

-- ── Aviso del cambio ──
create function public.avisar_cambio_quedada() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  -- Los avisos anteriores de esta quedada pasan a nombrar el bar nuevo
  if new.bar_id is distinct from old.bar_id then
    update public.notificaciones set bar_id = new.bar_id where quedada_id = new.id;
  end if;
  if new.scheduled_at > now() then -- de una que ya ha pasado no hay nada que avisar
    -- Si se cambia varias veces seguidas, queda solo el último aviso
    delete from public.notificaciones where quedada_id = new.id and type = 'quedada_cambio' and read is not true;
    insert into public.notificaciones (user_id, from_user_id, type, bar_id, quedada_id)
    select a.user_id, new.user_id, 'quedada_cambio', new.bar_id, new.id
    from public.quedada_asistentes a
    join public.grupo_miembros m on m.grupo_id = new.grupo_id and m.user_id = a.user_id
    where a.quedada_id = new.id and a.user_id <> new.user_id;
  end if;
  return null;
exception when others then
  raise warning 'avisar_cambio_quedada: %', sqlerrm; -- un aviso fallido no debe impedir el cambio
  return null;
end $$;
revoke execute on function public.avisar_cambio_quedada() from public, anon, authenticated;
create trigger quedadas_avisar_cambio after update on public.quedadas
  for each row when (new.scheduled_at is distinct from old.scheduled_at or new.bar_id is distinct from old.bar_id)
  execute function public.avisar_cambio_quedada();

-- Este aviso solo lo crea la base de datos
alter policy "Crear notificaciones" on public.notificaciones
  with check (from_user_id = (select auth.uid()) and public.comparte_grupo(user_id) and texto is null and type not in ('new_user','quedada_cancel','quedada_cambio'));

-- ── Envío al móvil: el cambio va con el tema «quedadas» ──
create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  v_tema text := case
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
