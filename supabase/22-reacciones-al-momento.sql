-- Las reacciones de los demás salen al momento, como ya hacían los comentarios (la app ya las escuchaba, pero la tabla no avisaba)
alter publication supabase_realtime add table public.post_likes;
