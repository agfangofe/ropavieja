-- En las fotos, en vez de un corazón, 🍺 🤌 😂 🤣 💀. Cada persona puede poner varias, una vez cada una.
-- Los me gusta que ya había pasan a ser 🍺. La lista está también en src/lib/reacciones.js.

alter table public.post_likes add column emoji text not null default '🍺'
  constraint post_likes_emoji_check check (emoji in ('🍺','🤌','😂','🤣','💀'));
alter table public.post_likes drop constraint post_likes_pkey, add constraint post_likes_pkey primary key (post_id, user_id, emoji);

-- El aviso dice qué han puesto (la primera; si luego añaden otras no se repite)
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
  -- Quitar y volver a poner no repite el aviso
  if v_tipo = 'post_like' and exists (
    select 1 from public.notificaciones
    where type = v_tipo and post_id = new.post_id and from_user_id = new.user_id) then
    return new;
  end if;
  insert into public.notificaciones (user_id, from_user_id, type, bar_id, post_id, texto)
  values (v_autor, new.user_id, v_tipo, v_bar, new.post_id, case when v_tipo = 'post_like' then to_jsonb(new) ->> 'emoji' end);
  return new;
end $$;

notify pgrst, 'reload schema';
