-- Permite que cada persona borre su propia cuenta.
-- Los bares son de todos: si quien los añadió se va, el bar se queda sin autor.
alter table public.bares drop constraint if exists bares_added_by_fkey;
alter table public.bares add constraint bares_added_by_fkey
  foreign key (added_by) references public.profiles(id) on delete set null;

-- Borra al usuario que la llama; el resto (perfil, opiniones, posts, grupos...) se va en cascada.
create or replace function public.borrar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sin sesión';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
