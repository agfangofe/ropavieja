-- «¿Algo no va bien?»: cualquiera cuenta un problema y le llega un aviso a quien lleva la app

-- Quién lleva la app (no es lo mismo que administrar un grupo). Para añadir a alguien:
-- insert into public.app_admins select id from public.profiles where display_name = '…';
create table public.app_admins (user_id uuid primary key references public.profiles(id) on delete cascade);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;
grant select on public.app_admins to authenticated;
create policy "Saber si llevas la app" on public.app_admins for select to authenticated using (user_id = (select auth.uid()));
insert into public.app_admins select id from public.profiles where id = '304f8d21-784e-445f-91ed-54d24586bd97';

create function public.lleva_la_app() returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.app_admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.lleva_la_app() from public, anon;
grant execute on function public.lleva_la_app() to authenticated;

create table public.problemas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  nombre text, -- lo pone el trigger: quien lleva la app puede no compartir grupo con esa persona
  texto text not null check (char_length(btrim(texto)) between 3 and 1000),
  captura text check (char_length(captura) <= 200),
  pantalla text check (char_length(pantalla) <= 100),
  navegador text check (char_length(navegador) <= 300),
  ultimo_error text check (char_length(ultimo_error) <= 500),
  resuelto boolean not null default false,
  created_at timestamptz not null default now()
);
create index problemas_user_idx on public.problemas (user_id, created_at);
alter table public.problemas enable row level security;
revoke all on public.problemas from anon, authenticated;
grant select on public.problemas to authenticated;
grant insert (texto, captura, pantalla, navegador, ultimo_error) on public.problemas to authenticated;
grant update (resuelto) on public.problemas to authenticated;
create policy "Contar un problema" on public.problemas for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Leer problemas" on public.problemas for select to authenticated using ((select public.lleva_la_app()));
create policy "Marcar como resuelto" on public.problemas for update to authenticated using ((select public.lleva_la_app())) with check ((select public.lleva_la_app()));

alter table public.notificaciones add column problema_id uuid references public.problemas(id) on delete cascade;
create index notificaciones_problema_idx on public.notificaciones (problema_id);

create function public.preparar_problema() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if (select count(*) from public.problemas where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Demasiados avisos hoy';
  end if;
  select display_name into new.nombre from public.profiles where id = new.user_id;
  return new;
end $$;
create function public.avisar_problema() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notificaciones (user_id, from_user_id, type, problema_id)
  select user_id, new.user_id, 'problema', new.id from public.app_admins;
  return null;
end $$;
revoke execute on function public.preparar_problema(), public.avisar_problema() from public, anon, authenticated;
create trigger problemas_preparar before insert on public.problemas for each row execute function public.preparar_problema();
create trigger problemas_avisar after insert on public.problemas for each row execute function public.avisar_problema();

-- Aviso al móvil: se añade 'problema' a los tipos que lo mandan
create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.type in ('new_bar','new_opinion','mention','quedada','quedada_join','post_comment','post_tag','post_reply','problema') then
    perform net.http_post(
      url := 'https://jxcehygywtwompblqstv.supabase.co/functions/v1/enviar-push',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  end if;
  return new;
end $$;

-- Capturas en un espacio privado: cada cual sube a su carpeta y solo las ve quien lleva la app
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('capturas', 'capturas', false, 8388608, array['image/jpeg','image/png','image/webp','image/heic','image/gif']);
create policy "Subir captura" on storage.objects for insert to authenticated
  with check (bucket_id = 'capturas' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Ver capturas" on storage.objects for select to authenticated
  using (bucket_id = 'capturas' and ((select public.lleva_la_app()) or owner = (select auth.uid())));

notify pgrst, 'reload schema';
