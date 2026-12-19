-- Subir fotos a un bar crea un post normal (con texto, me gusta y comentarios).
-- Al borrar el post se borran también sus fotos del bar.
alter table public.posts add column if not exists bar_id uuid constraint posts_bar_id_fkey references public.bares(id) on delete cascade;
alter table public.bar_fotos add column if not exists post_id uuid constraint bar_fotos_post_id_fkey references public.posts(id) on delete cascade;
create index if not exists bar_fotos_post_id_idx on public.bar_fotos(post_id);
create index if not exists posts_bar_id_idx on public.posts(bar_id);

drop policy if exists "Subir foto autenticado" on public.bar_fotos;
create policy "Subir foto autenticado" on public.bar_fotos for insert
  with check (auth.uid() = user_id and (post_id is null or exists (
    select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid())));

-- Las fotos que ya había pasan a ser un post por persona y bar
with nuevos as (
  insert into public.posts (user_id, bar_id, created_at)
  select user_id, bar_id, max(created_at) from public.bar_fotos where post_id is null group by user_id, bar_id
  returning id, user_id, bar_id
)
update public.bar_fotos f set post_id = n.id from nuevos n
where f.post_id is null and f.user_id = n.user_id and f.bar_id = n.bar_id;
