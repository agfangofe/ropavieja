-- Un bar solo lo borra quien lo añadió, y solo si no lo ha usado nadie más. Antes bastaba con que no lo usara otro grupo,
-- y al borrarlo desaparecían también las opiniones y las publicaciones de sus amigos.
-- La app anterior sigue funcionando: si no se puede borrar, ya lo dice.
create function public.bar_usado_por_alguien_mas(p_bar uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from (
      select user_id from public.resenas where bar_id = p_bar
      union select c.user_id from public.comentarios c join public.resenas r on r.id = c.resena_id where r.bar_id = p_bar
      union select user_id from public.posts where bar_id = p_bar
      union select user_id from public.historias where bar_id = p_bar
      union select user_id from public.quedadas where bar_id = p_bar
      union select user_id from public.favoritos where bar_id = p_bar
      union select user_id from public.checkins where bar_id = p_bar
      union select user_id from public.bar_fotos where bar_id = p_bar
      union select user_id from public.notas_personales where bar_id = p_bar
    ) u where u.user_id is distinct from (select auth.uid()));
$$;
revoke execute on function public.bar_usado_por_alguien_mas(uuid) from public, anon;
grant execute on function public.bar_usado_por_alguien_mas(uuid) to authenticated;

alter policy "Borrar bar propio" on public.bares
  using (added_by = (select auth.uid()) and not public.bar_usado_por_alguien_mas(id));
