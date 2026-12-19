-- Precios de doble y vermut, además del de la caña. Todos opcionales.
alter table public.bares
  add column if not exists precio_doble text,
  add column if not exists precio_vermut text;
