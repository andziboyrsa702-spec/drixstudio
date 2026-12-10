-- Enable realtime row events for shared project timelines.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'edit_sessions'
     ) then
    alter publication supabase_realtime add table public.edit_sessions;
  end if;
end
$$;
