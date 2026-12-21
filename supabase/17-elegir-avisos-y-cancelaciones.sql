-- 1. Avisar a quienes se habían apuntado cuando se cancela una quedada.
-- 2. Que cada persona elija qué avisos le llegan al móvil (en la campanita salen todos).

-- ── Qué avisos ha quitado cada persona. Sin filas = le llegan todos ──
create table public.avisos_silenciados (
  user_id uuid not null references public.profiles(id) on delete cascade,
  tema text not null check (tema in ('quedadas','bares','opiniones','comentarios','etiquetas')),
  primary key (user_id, tema)
);
alter table public.avisos_silenciados enable row level security;
create policy "Gestionar tus avisos" on public.avisos_silenciados for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.avisos_silenciados from anon, authenticated;
grant select, insert, delete on public.avisos_silenciados to authenticated;

-- ── Cancelaciones ──
-- El aviso no enlaza la quedada (se borraría con ella): lleva su nombre y su fecha escritos.
create function public.avisar_cancelacion() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if old.scheduled_at > now() then -- borrar una que ya pasó no es cancelarla
    insert into public.notificaciones (user_id, from_user_id, type, bar_id, texto)
    select a.user_id,
      -- Si se borra al borrar una cuenta o un bar, ya no existen y no se pueden enlazar
      (select p.id from public.profiles p where p.id = auth.uid()),
      'quedada_cancel',
      (select b.id from public.bares b where b.id = old.bar_id),
      '«' || left(btrim(old.title), 150) || '» del ' || to_char(old.scheduled_at at time zone 'Europe/Madrid', 'DD/MM "a las" HH24:MI')
    from public.quedada_asistentes a
    join public.grupo_miembros m on m.grupo_id = old.grupo_id and m.user_id = a.user_id
    join public.profiles d on d.id = a.user_id
    where a.quedada_id = old.id and a.user_id is distinct from auth.uid();
  end if;
  return old;
exception when others then
  raise warning 'avisar_cancelacion: %', sqlerrm; -- un aviso fallido no debe impedir cancelarla
  return old;
end $$;
revoke execute on function public.avisar_cancelacion() from public, anon, authenticated;
create trigger quedadas_avisar_cancelacion before delete on public.quedadas
  for each row execute function public.avisar_cancelacion();

-- Este aviso solo lo crea la base de datos
alter policy "Crear notificaciones" on public.notificaciones
  with check (from_user_id = (select auth.uid()) and public.comparte_grupo(user_id) and texto is null and type not in ('new_user','quedada_cancel'));

-- ── Envío al móvil, respetando lo que ha elegido cada persona ──
create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  v_tema text := case
    when new.type in ('quedada','quedada_join','quedada_cancel') then 'quedadas'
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
