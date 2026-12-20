-- RENDIMIENTO: índices para las claves ajenas y reglas de acceso que calculan auth.uid() una sola vez por consulta.
-- No cambia quién ve o escribe qué: solo cómo se evalúa.

-- ── Índices que faltaban ──
do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tabla, c.conname, string_agg(quote_ident(a.attname), ', ' order by k.ord) as cols
    from pg_constraint c
    join lateral unnest(c.conkey) with ordinality k(attnum, ord) on true
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid
          and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] = c.conkey)
    group by c.conrelid, c.conname
  loop
    execute format('create index if not exists %I on %s (%s)', left(r.conname, 55) || '_idx', r.tabla, r.cols);
  end loop;
end $$;

-- ── auth.uid() → (select auth.uid()) en las reglas ──
do $$
declare
  p record; q text; w text; sql text;
begin
  for p in select * from pg_policies where schemaname = 'public' loop
    q := p.qual; w := p.with_check;
    -- proteger las que ya están envueltas, cambiar el resto y restaurar
    q := replace(replace(replace(q, 'SELECT auth.uid()', '§'), 'auth.uid()', '( SELECT auth.uid())'), '§', 'SELECT auth.uid()');
    w := replace(replace(replace(w, 'SELECT auth.uid()', '§'), 'auth.uid()', '( SELECT auth.uid())'), '§', 'SELECT auth.uid()');
    if q is distinct from p.qual or w is distinct from p.with_check then
      sql := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
      if q is not null then sql := sql || format(' using (%s)', q); end if;
      if w is not null then sql := sql || format(' with check (%s)', w); end if;
      execute sql;
    end if;
  end loop;
end $$;
