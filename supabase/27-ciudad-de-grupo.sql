-- Cada grupo tiene su ciudad: quien entra invitado la trae ya puesta y puede cambiar la suya.
-- Hay que aplicarlo antes de publicar la app que la usa; la versión anterior sigue funcionando igual.
alter table public.grupos add column ciudad text check (char_length(ciudad) between 1 and 60);
grant update (ciudad) on public.grupos to authenticated; -- solo quien administra, por la política que ya hay

create or replace function public.ver_invitacion(p_codigo text) returns json
language sql stable security definer set search_path to '' as $$
  select json_build_object('grupo_id', g.id, 'nombre', g.nombre, 'ciudad', g.ciudad,
    'miembros', (select count(*) from public.grupo_miembros m where m.grupo_id = g.id))
  from public.grupo_invitaciones i join public.grupos g on g.id = i.grupo_id
  where i.codigo = lower(btrim(p_codigo)) and i.activa;
$$;
