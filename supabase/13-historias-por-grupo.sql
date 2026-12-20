-- Cada historia sale solo en los grupos que se elijan, y las respuestas las leen solo quien responde y quien la subió

alter table public.historias add column grupos uuid[];
update public.historias h set grupos = coalesce((select array_agg(m.grupo_id) from public.grupo_miembros m where m.user_id = h.user_id), '{}');
alter table public.historias alter column grupos set not null;

-- Versiones antiguas de la app no mandan grupos: sale en todos los de la persona, como antes
create function public.historia_grupos_por_defecto() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.grupos is null then
    select coalesce(array_agg(grupo_id), '{}') into new.grupos from public.grupo_miembros where user_id = new.user_id;
  end if;
  return new;
end $$;
create trigger historias_grupos_por_defecto before insert on public.historias for each row execute function public.historia_grupos_por_defecto();

-- ¿Estoy en todos estos grupos? (al publicar)
create function public.es_miembro_de_todos(p_grupos uuid[]) returns boolean
language sql stable security definer set search_path to '' as $$
  select cardinality(p_grupos) between 1 and 20 and not exists (
    select 1 from unnest(p_grupos) g where not exists (
      select 1 from public.grupo_miembros m where m.grupo_id = g and m.user_id = (select auth.uid())));
$$;
-- ¿Estamos quien la subió y yo en alguno de los grupos donde salió?
create function public.coincide_en_grupos(p_autor uuid, p_grupos uuid[]) returns boolean
language sql stable security definer set search_path to '' as $$
  select p_autor = (select auth.uid()) or exists (
    select 1 from public.grupo_miembros yo join public.grupo_miembros otro using (grupo_id)
    where yo.user_id = (select auth.uid()) and otro.user_id = p_autor and grupo_id = any (p_grupos));
$$;
revoke execute on function public.historia_grupos_por_defecto() from public, anon, authenticated;
revoke execute on function public.es_miembro_de_todos(uuid[]), public.coincide_en_grupos(uuid, uuid[]) from public, anon;
grant execute on function public.es_miembro_de_todos(uuid[]), public.coincide_en_grupos(uuid, uuid[]) to authenticated;

alter policy "Historias visibles" on public.historias using (public.coincide_en_grupos(user_id, grupos));
alter policy "Crear historia autenticado" on public.historias to authenticated with check ((select auth.uid()) = user_id and public.es_miembro_de_todos(grupos));
alter policy "Respuestas visibles" on public.historia_respuestas using (user_id = (select auth.uid())
  or exists (select 1 from public.historias h where h.id = historia_id and h.user_id = (select auth.uid())));
alter table public.historia_respuestas add constraint historia_respuestas_largo
  check (char_length(text) <= 500 and char_length(emoji) <= 16 and (btrim(text) <> '' or emoji is not null));

-- El aviso lo crea la base de datos y lleva a la respuesta
alter table public.notificaciones add column respuesta_id uuid references public.historia_respuestas(id) on delete cascade;
create index notificaciones_respuesta_idx on public.notificaciones (respuesta_id);
create function public.avisar_respuesta_historia() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notificaciones (user_id, from_user_id, type, respuesta_id)
  select h.user_id, new.user_id, 'historia_reply', new.id from public.historias h
  where h.id = new.historia_id and h.user_id <> new.user_id
    -- Varios emojis seguidos a la misma historia son un solo aviso
    and (new.text is not null or not exists (
      select 1 from public.historia_respuestas r where r.historia_id = new.historia_id and r.user_id = new.user_id and r.id <> new.id));
  return null;
end $$;
revoke execute on function public.avisar_respuesta_historia() from public, anon, authenticated;
create trigger historia_respuestas_avisar after insert on public.historia_respuestas for each row execute function public.avisar_respuesta_historia();

create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.type in ('new_bar','new_opinion','mention','quedada','quedada_join','post_comment','post_tag','post_reply','problema','historia_reply') then
    perform net.http_post(
      url := 'https://jxcehygywtwompblqstv.supabase.co/functions/v1/enviar-push',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
