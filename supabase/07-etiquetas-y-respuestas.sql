-- Etiquetar a quién iba contigo en un post
create table if not exists public.post_etiquetas (
  post_id uuid not null constraint post_etiquetas_post_id_fkey references public.posts(id) on delete cascade,
  user_id uuid not null constraint post_etiquetas_user_id_fkey references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, user_id)
);
alter table public.post_etiquetas enable row level security;

drop policy if exists "Etiquetas visibles" on public.post_etiquetas;
create policy "Etiquetas visibles" on public.post_etiquetas for select using (true);
drop policy if exists "Etiquetar en tu post" on public.post_etiquetas;
create policy "Etiquetar en tu post" on public.post_etiquetas for insert to authenticated
  with check (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));
drop policy if exists "Quitar etiqueta tuya o de tu post" on public.post_etiquetas;
create policy "Quitar etiqueta tuya o de tu post" on public.post_etiquetas for delete to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'post_etiquetas') then
    alter publication supabase_realtime add table public.post_etiquetas;
  end if;
end $$;

-- Aviso a la persona etiquetada
create or replace function public.avisar_etiqueta() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notificaciones (user_id, from_user_id, type, bar_id, post_id)
  select new.user_id, p.user_id, 'post_tag', p.bar_id, p.id
  from public.posts p where p.id = new.post_id and p.user_id <> new.user_id;
  return new;
end $$;
revoke execute on function public.avisar_etiqueta() from public, anon, authenticated;
drop trigger if exists on_post_etiqueta_aviso on public.post_etiquetas;
create trigger on_post_etiqueta_aviso after insert on public.post_etiquetas
  for each row execute function public.avisar_etiqueta();

-- Al comentar se avisa al autor y también a quien ya comentó o está etiquetado
create or replace function public.avisar_autor_post() returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  v_autor uuid;
  v_bar uuid;
  v_tipo text := case tg_table_name when 'post_comentarios' then 'post_comment' else 'post_like' end;
begin
  select user_id, bar_id into v_autor, v_bar from public.posts where id = new.post_id;
  if v_autor is null then return new; end if;

  if v_tipo = 'post_comment' then
    insert into public.notificaciones (user_id, from_user_id, type, bar_id, post_id)
    select x.user_id, new.user_id, 'post_reply', v_bar, new.post_id
    from (
      select c.user_id from public.post_comentarios c where c.post_id = new.post_id
      union
      select e.user_id from public.post_etiquetas e where e.post_id = new.post_id
    ) x
    where x.user_id <> new.user_id and x.user_id <> v_autor;
  end if;

  if v_autor = new.user_id then return new; end if;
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

create or replace function public.notificar_push() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.type in ('new_bar','new_opinion','mention','quedada','post_comment','post_tag','post_reply') then
    perform net.http_post(
      url := 'https://jxcehygywtwompblqstv.supabase.co/functions/v1/enviar-push',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
