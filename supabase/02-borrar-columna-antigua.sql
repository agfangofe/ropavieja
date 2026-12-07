-- PASO 2 de 2 · Ejecutar SOLO cuando la nueva versión de la app ya esté publicada
-- y hayas comprobado que tu nota personal sigue apareciendo.
-- Borra la columna antigua, que era legible por todo el mundo.

alter table public.resenas drop column if exists nota_personal;
