-- FASE 1 DE GRUPOS: cada grupo ve solo lo suyo; se entra con un enlace de invitación.
-- Compartido entre grupos: la ficha del bar (nombre, sitio, precios).
-- Opiniones, favoritos, visitas, historias y perfiles: los ve quien comparte algún grupo contigo.
-- Posts y quedadas: solo su grupo.

-- ── Copia de seguridad (esquema privado, fuera de la API) ──
create schema copia_20261220;
revoke all on schema copia_20261220 from public, anon, authenticated;
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('create table copia_20261220.%I as table public.%I', t, t);
  end loop;
end $$;

-- ── Tablas ──
create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 40),
  creado_por uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.grupo_miembros (
  grupo_id uuid not null references public.grupos(id) on delete cascade,
  user_id uuid not null constraint grupo_miembros_user_id_fkey references public.profiles(id) on delete cascade,
  rol text not null default 'miembro' check (rol in ('admin', 'miembro')),
  created_at timestamptz not null default now(),
  primary key (grupo_id, user_id)
);
create index grupo_miembros_user_idx on public.grupo_miembros (user_id);
create table public.grupo_invitaciones (
  codigo text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  grupo_id uuid not null references public.grupos(id) on delete cascade,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);
create index grupo_invitaciones_grupo_idx on public.grupo_invitaciones (grupo_id);
alter table public.grupos enable row level security;
alter table public.grupo_miembros enable row level security;
alter table public.grupo_invitaciones enable row level security;
revoke all on public.grupos, public.grupo_miembros, public.grupo_invitaciones from anon, authenticated;
grant select on public.grupos, public.grupo_miembros, public.grupo_invitaciones to authenticated;
grant update (nombre) on public.grupos to authenticated;
grant all on public.grupos, public.grupo_miembros, public.grupo_invitaciones to service_role;

-- ── Ayudas para los permisos ──
create function public.es_miembro(p_grupo uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.grupo_miembros where grupo_id = p_grupo and user_id = (select auth.uid()));
$$;
create function public.es_admin(p_grupo uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.grupo_miembros where grupo_id = p_grupo and user_id = (select auth.uid()) and rol = 'admin');
$$;
create function public.comparte_grupo(p_user uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select p_user = (select auth.uid()) or exists (
    select 1 from public.grupo_miembros yo join public.grupo_miembros otro using (grupo_id)
    where yo.user_id = (select auth.uid()) and otro.user_id = p_user);
$$;
-- Un bar no se puede borrar si lo usa gente de otros grupos
create function public.bar_usado_por_otros(p_bar uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from (
      select user_id from public.resenas where bar_id = p_bar
      union select user_id from public.posts where bar_id = p_bar
      union select user_id from public.quedadas where bar_id = p_bar
      union select user_id from public.favoritos where bar_id = p_bar
      union select user_id from public.checkins where bar_id = p_bar
      union select user_id from public.bar_fotos where bar_id = p_bar
      union select user_id from public.notas_personales where bar_id = p_bar
    ) u where not public.comparte_grupo(u.user_id));
$$;

-- ── Acciones ──
create function public.crear_grupo(p_nombre text) returns uuid
language plpgsql security definer set search_path to '' as $$
declare v uuid; yo uuid := auth.uid();
begin
  if yo is null then raise exception 'Inicia sesión'; end if;
  if (select count(*) from public.grupos where creado_por = yo) >= 10 then raise exception 'Ya has creado 10 grupos'; end if;
  insert into public.grupos (nombre, creado_por) values (btrim(p_nombre), yo) returning id into v;
  insert into public.grupo_miembros (grupo_id, user_id, rol) values (v, yo, 'admin');
  insert into public.grupo_invitaciones (grupo_id) values (v);
  return v;
end $$;
-- Lo único que se puede saber sin sesión, y solo con el código: nombre y tamaño del grupo
create function public.ver_invitacion(p_codigo text) returns json
language sql stable security definer set search_path to '' as $$
  select json_build_object('grupo_id', g.id, 'nombre', g.nombre,
    'miembros', (select count(*) from public.grupo_miembros m where m.grupo_id = g.id))
  from public.grupo_invitaciones i join public.grupos g on g.id = i.grupo_id
  where i.codigo = lower(btrim(p_codigo)) and i.activa;
$$;
create function public.unirse_a_grupo(p_codigo text) returns uuid
language plpgsql security definer set search_path to '' as $$
declare v uuid; yo uuid := auth.uid();
begin
  if yo is null then raise exception 'Inicia sesión'; end if;
  select grupo_id into v from public.grupo_invitaciones where codigo = lower(btrim(p_codigo)) and activa;
  if v is null then raise exception 'Invitación no válida'; end if;
  insert into public.grupo_miembros (grupo_id, user_id) values (v, yo) on conflict do nothing;
  return v;
end $$;
revoke execute on function public.es_miembro(uuid), public.es_admin(uuid), public.comparte_grupo(uuid), public.bar_usado_por_otros(uuid),
  public.crear_grupo(text), public.ver_invitacion(text), public.unirse_a_grupo(text) from public, anon;
grant execute on function public.es_miembro(uuid), public.es_admin(uuid), public.comparte_grupo(uuid), public.bar_usado_por_otros(uuid),
  public.crear_grupo(text), public.ver_invitacion(text), public.unirse_a_grupo(text) to authenticated;
grant execute on function public.ver_invitacion(text) to anon;

create policy "Ver tus grupos" on public.grupos for select to authenticated using (public.es_miembro(id));
create policy "Renombrar si administras" on public.grupos for update to authenticated using (public.es_admin(id)) with check (public.es_admin(id));
create policy "Ver miembros de tus grupos" on public.grupo_miembros for select to authenticated using (public.es_miembro(grupo_id));
create policy "Ver enlaces de tus grupos" on public.grupo_invitaciones for select to authenticated using (public.es_miembro(grupo_id));

-- ── Todo lo que hay pasa al primer grupo ──
do $$ declare v uuid; begin
  insert into public.grupos (nombre, creado_por) select 'Los de siempre', id from public.profiles where id = '304f8d21-784e-445f-91ed-54d24586bd97' returning id into v;
  if v is null then raise exception 'Falta el perfil que administra el primer grupo'; end if;
  insert into public.grupo_miembros (grupo_id, user_id, rol)
    select v, id, case when id in ('304f8d21-784e-445f-91ed-54d24586bd97', '1d7483e1-a7c4-4e21-8627-610cdb54998c') then 'admin' else 'miembro' end from public.profiles;
  insert into public.grupo_invitaciones (grupo_id) values (v);
  alter table public.posts add column grupo_id uuid references public.grupos(id) on delete cascade;
  alter table public.quedadas add column grupo_id uuid references public.grupos(id) on delete cascade;
  update public.posts set grupo_id = v;
  update public.quedadas set grupo_id = v;
end $$;
alter table public.posts alter column grupo_id set not null;
alter table public.quedadas alter column grupo_id set not null;
create index posts_grupo_idx on public.posts (grupo_id, created_at desc);
create index quedadas_grupo_idx on public.quedadas (grupo_id, scheduled_at);

-- Versiones antiguas de la app no mandan el grupo: se usa el primero de la persona
create function public.grupo_por_defecto() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.grupo_id is null then
    select grupo_id into new.grupo_id from public.grupo_miembros where user_id = new.user_id order by created_at limit 1;
  end if;
  return new;
end $$;
revoke execute on function public.grupo_por_defecto() from public, anon, authenticated;
create trigger posts_grupo_por_defecto before insert on public.posts for each row execute function public.grupo_por_defecto();
create trigger quedadas_grupo_por_defecto before insert on public.quedadas for each row execute function public.grupo_por_defecto();

-- ── La portada deja de estar en la ficha compartida y pasa a ser una foto de quien la subió ──
alter table public.bar_fotos add column es_portada boolean not null default false;
insert into public.bar_fotos (bar_id, user_id, image_url, created_at, es_portada)
  select id, added_by, image_url, created_at, true from public.bares where image_url is not null;
update public.bares set image_url = null where image_url is not null;
create function public.separar_portada() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.bar_fotos (bar_id, user_id, image_url, es_portada) values (new.id, new.added_by, new.image_url, true);
  update public.bares set image_url = null where id = new.id;
  return null;
end $$;
revoke execute on function public.separar_portada() from public, anon, authenticated;
create trigger bares_separar_portada after insert on public.bares for each row when (new.image_url is not null) execute function public.separar_portada();

-- ── Quién ve qué ──
alter policy "Perfiles visibles para todos" on public.profiles using (public.comparte_grupo(id));
alter policy "Reseñas visibles para todos" on public.resenas using (public.comparte_grupo(user_id));
alter policy "Favoritos visibles" on public.favoritos using (public.comparte_grupo(user_id));
alter policy "Checkins visibles" on public.checkins using (public.comparte_grupo(user_id));
alter policy "Historias visibles" on public.historias using (public.comparte_grupo(user_id));
alter policy "Respuestas visibles" on public.historia_respuestas using (public.comparte_grupo(user_id) and exists (select 1 from public.historias h where h.id = historia_id));
alter policy "Comentarios visibles" on public.comentarios using (public.comparte_grupo(user_id) and exists (select 1 from public.resenas r where r.id = resena_id));
alter policy "Likes visibles" on public.likes using (public.comparte_grupo(user_id) and exists (select 1 from public.resenas r where r.id = resena_id));
alter policy "Reacciones visibles" on public.reacciones using (public.comparte_grupo(user_id) and exists (select 1 from public.comentarios c where c.id = comentario_id));
alter policy "Posts visibles" on public.posts using (public.es_miembro(grupo_id));
alter policy "Post likes visibles" on public.post_likes using (exists (select 1 from public.posts p where p.id = post_id));
alter policy "Post comentarios visibles" on public.post_comentarios using (exists (select 1 from public.posts p where p.id = post_id));
alter policy "Etiquetas visibles" on public.post_etiquetas using (exists (select 1 from public.posts p where p.id = post_id));
alter policy "Fotos visibles" on public.bar_fotos using (
  case when post_id is null then public.comparte_grupo(user_id) else exists (select 1 from public.posts p where p.id = post_id) end);
alter policy "Quedadas visibles" on public.quedadas using (public.es_miembro(grupo_id));
alter policy "Asistentes visibles" on public.quedada_asistentes using (exists (select 1 from public.quedadas q where q.id = quedada_id));

-- ── Quién puede escribir ──
alter policy "Crear post" on public.posts with check (auth.uid() = user_id and public.es_miembro(grupo_id));
alter policy "Crear quedada" on public.quedadas with check (auth.uid() = user_id and public.es_miembro(grupo_id));
alter policy "Gestionar asistencia" on public.quedada_asistentes with check (auth.uid() = user_id and exists (select 1 from public.quedadas q where q.id = quedada_id));
alter policy "Gestionar post likes" on public.post_likes with check (auth.uid() = user_id and exists (select 1 from public.posts p where p.id = post_id));
alter policy "Comentar post" on public.post_comentarios with check (auth.uid() = user_id and exists (select 1 from public.posts p where p.id = post_id));
alter policy "Gestionar tus likes" on public.likes with check (auth.uid() = user_id and exists (select 1 from public.resenas r where r.id = resena_id));
alter policy "Añadir comentarios autenticado" on public.comentarios with check (auth.uid() = user_id and exists (select 1 from public.resenas r where r.id = resena_id));
alter policy "Gestionar tus reacciones" on public.reacciones with check (auth.uid() = user_id and exists (select 1 from public.comentarios c where c.id = comentario_id));
alter policy "Responder" on public.historia_respuestas with check (auth.uid() = user_id and exists (select 1 from public.historias h where h.id = historia_id));
alter policy "Etiquetar en tu post" on public.post_etiquetas with check (exists (
  select 1 from public.posts p join public.grupo_miembros m on m.grupo_id = p.grupo_id
  where p.id = post_id and p.user_id = auth.uid() and m.user_id = post_etiquetas.user_id));
alter policy "Crear notificaciones" on public.notificaciones to authenticated with check (from_user_id = auth.uid() and public.comparte_grupo(user_id));
alter policy "Cualquier autenticado puede añadir bares" on public.bares to authenticated with check (added_by = auth.uid());
alter policy "Borrar bar propio" on public.bares to authenticated using (added_by = auth.uid() and not public.bar_usado_por_otros(id));

-- Nadie puede listar las fotos de otros (las suyas siguen abriéndose por su enlace)
alter policy "Imágenes públicas" on storage.objects using (bucket_id = 'bar-images' and owner = auth.uid());

alter publication supabase_realtime add table public.grupo_miembros;
notify pgrst, 'reload schema';
