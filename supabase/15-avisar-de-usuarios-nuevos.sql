-- Aviso a quien lleva la app (app_admins) cuando se registra alguien.
-- El nombre se guarda en el aviso porque quien lleva la app no ve perfiles de fuera de sus grupos.
alter table public.notificaciones add column texto text check (char_length(texto) <= 200);

-- Este aviso solo lo crea la base de datos
alter policy "Crear notificaciones" on public.notificaciones
  with check (from_user_id = (select auth.uid()) and public.comparte_grupo(user_id) and texto is null and type <> 'new_user');

create function public.avisar_usuario_nuevo() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notificaciones (user_id, from_user_id, type, texto)
  select user_id, new.id, 'new_user', left(coalesce(nullif(btrim(new.display_name), ''), 'Alguien'), 200)
  from public.app_admins where user_id <> new.id;
  return null;
exception when others then
  raise warning 'avisar_usuario_nuevo: %', sqlerrm; -- un aviso fallido no debe impedir el registro
  return null;
end $$;
revoke execute on function public.avisar_usuario_nuevo() from public, anon, authenticated;
create trigger profiles_avisar_nuevo after insert on public.profiles for each row execute function public.avisar_usuario_nuevo();

create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.type in ('new_bar','new_opinion','mention','quedada','quedada_join','post_comment','post_tag','post_reply','problema','historia_reply','new_user') then
    perform net.http_post(
      url := 'https://jxcehygywtwompblqstv.supabase.co/functions/v1/enviar-push',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
