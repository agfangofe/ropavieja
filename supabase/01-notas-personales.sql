-- PASO 1 de 2 · Nota personal privada de verdad
-- Pegar en Supabase → SQL Editor ANTES de publicar la nueva versión de la app.
-- Crea una tabla aparte donde cada persona solo puede leer y escribir sus propias notas,
-- y copia ahí las notas que ya existían.

create table if not exists public.notas_personales (
  bar_id uuid not null references public.bares(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  nota text not null,
  updated_at timestamptz default now(),
  primary key (bar_id, user_id)
);

alter table public.notas_personales enable row level security;

drop policy if exists "Ver solo tus notas" on public.notas_personales;
create policy "Ver solo tus notas" on public.notas_personales
  for select using (auth.uid() = user_id);

drop policy if exists "Gestionar solo tus notas" on public.notas_personales;
create policy "Gestionar solo tus notas" on public.notas_personales
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Copiar las notas existentes
insert into public.notas_personales (bar_id, user_id, nota)
select bar_id, user_id, nota_personal::text
from public.resenas
where nota_personal is not null and trim(nota_personal::text) <> ''
on conflict (bar_id, user_id) do nothing;
