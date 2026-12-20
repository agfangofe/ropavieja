-- FASE 3 DE GRUPOS: salir, expulsar y anular enlaces

create function public.renovar_invitacion(p_grupo uuid) returns text
language plpgsql security definer set search_path to '' as $$
declare v text;
begin
  if not public.es_admin(p_grupo) then raise exception 'Solo quien administra el grupo'; end if;
  update public.grupo_invitaciones set activa = false where grupo_id = p_grupo and activa;
  insert into public.grupo_invitaciones (grupo_id) values (p_grupo) returning codigo into v;
  return v;
end $$;

-- Quitar a alguien de un grupo: deja de ir a sus quedadas futuras. Sus posts se quedan.
create function public.quitar_miembro(p_grupo uuid, p_user uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  delete from public.quedada_asistentes a using public.quedadas q
    where q.id = a.quedada_id and q.grupo_id = p_grupo and q.scheduled_at > now() and a.user_id = p_user;
  delete from public.grupo_miembros where grupo_id = p_grupo and user_id = p_user;
end $$;

create function public.expulsar_de_grupo(p_grupo uuid, p_user uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if not public.es_admin(p_grupo) then raise exception 'Solo quien administra el grupo'; end if;
  if p_user = auth.uid() then raise exception 'Para irte, usa salir del grupo'; end if;
  perform public.quitar_miembro(p_grupo, p_user);
  perform public.renovar_invitacion(p_grupo); -- con el enlace antiguo podría volver a entrar
end $$;

-- Si se va quien administra, pasa a administrar quien lleve más tiempo. Si no queda nadie, se borra el grupo.
create function public.salir_de_grupo(p_grupo uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if not public.es_miembro(p_grupo) then raise exception 'No estás en ese grupo'; end if;
  perform 1 from public.grupos where id = p_grupo for update; -- de uno en uno
  perform public.quitar_miembro(p_grupo, auth.uid());
  if not exists (select 1 from public.grupo_miembros where grupo_id = p_grupo) then
    delete from public.grupos where id = p_grupo;
  elsif not exists (select 1 from public.grupo_miembros where grupo_id = p_grupo and rol = 'admin') then
    update public.grupo_miembros set rol = 'admin' where grupo_id = p_grupo
      and user_id = (select user_id from public.grupo_miembros where grupo_id = p_grupo order by created_at, user_id limit 1);
  end if;
end $$;

revoke execute on function public.renovar_invitacion(uuid), public.quitar_miembro(uuid, uuid), public.expulsar_de_grupo(uuid, uuid), public.salir_de_grupo(uuid) from public, anon, authenticated;
grant execute on function public.renovar_invitacion(uuid), public.expulsar_de_grupo(uuid, uuid), public.salir_de_grupo(uuid) to authenticated;

-- Lo que dejó alguien que ya no está lo puede borrar quien administra
alter policy "Borrar tu post" on public.posts to authenticated using (auth.uid() = user_id or (public.es_admin(grupo_id)
  and not exists (select 1 from public.grupo_miembros m where m.grupo_id = posts.grupo_id and m.user_id = posts.user_id)));
alter policy "Borrar quedada" on public.quedadas to authenticated using (auth.uid() = user_id or (public.es_admin(grupo_id)
  and not exists (select 1 from public.grupo_miembros m where m.grupo_id = quedadas.grupo_id and m.user_id = quedadas.user_id)));

-- Quien ya no está en el grupo deja de recibir avisos de él
create or replace function public.avisar_autor_post() returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  v_autor uuid;
  v_bar uuid;
  v_grupo uuid;
  v_tipo text := case tg_table_name when 'post_comentarios' then 'post_comment' else 'post_like' end;
begin
  select user_id, bar_id, grupo_id into v_autor, v_bar, v_grupo from public.posts where id = new.post_id;
  if v_autor is null then return new; end if;

  if v_tipo = 'post_comment' then
    insert into public.notificaciones (user_id, from_user_id, type, bar_id, post_id)
    select x.user_id, new.user_id, 'post_reply', v_bar, new.post_id
    from (
      select c.user_id from public.post_comentarios c where c.post_id = new.post_id
      union
      select e.user_id from public.post_etiquetas e where e.post_id = new.post_id
    ) x join public.grupo_miembros m on m.grupo_id = v_grupo and m.user_id = x.user_id
    where x.user_id <> new.user_id and x.user_id <> v_autor;
  end if;

  if v_autor = new.user_id then return new; end if;
  if not exists (select 1 from public.grupo_miembros where grupo_id = v_grupo and user_id = v_autor) then return new; end if;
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

create or replace function public.avisar_asistencia() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notificaciones (user_id, from_user_id, type, bar_id, quedada_id)
  select q.user_id, new.user_id, 'quedada_join', q.bar_id, q.id
  from public.quedadas q join public.grupo_miembros m on m.grupo_id = q.grupo_id and m.user_id = q.user_id
  where q.id = new.quedada_id and q.user_id <> new.user_id
    -- Desapuntarse y volver a apuntarse no repite el aviso
    and not exists (select 1 from public.notificaciones n
      where n.type = 'quedada_join' and n.quedada_id = q.id and n.from_user_id = new.user_id);
  return new;
end $$;

notify pgrst, 'reload schema';
