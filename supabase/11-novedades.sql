-- Última versión de «Novedades» que ha visto cada persona (ver src/lib/novedades.js)
alter table public.profiles add column novedades_vistas smallint not null default 0;

notify pgrst, 'reload schema';
