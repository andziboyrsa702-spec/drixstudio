-- DRIX STUDIO: cloud-synchronized Live Studio scene presets.
create table if not exists public.live_scene_presets (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  preset jsonb not null check (jsonb_typeof(preset) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists live_scene_presets_owner_updated_idx
  on public.live_scene_presets(owner_id, updated_at desc);
create index if not exists live_scene_presets_project_idx
  on public.live_scene_presets(project_id) where project_id is not null;

alter table public.live_scene_presets enable row level security;

create policy "Users read their own live scene presets"
  on public.live_scene_presets for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Users create their own live scene presets"
  on public.live_scene_presets for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (
      project_id is null
      or private.has_project_role(project_id, array['owner','editor']::public.project_role[])
    )
  );

create policy "Users update their own live scene presets"
  on public.live_scene_presets for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (
      project_id is null
      or private.has_project_role(project_id, array['owner','editor']::public.project_role[])
    )
  );

create policy "Users delete their own live scene presets"
  on public.live_scene_presets for delete to authenticated
  using (owner_id = (select auth.uid()));

create trigger set_live_scene_presets_updated_at
  before update on public.live_scene_presets
  for each row execute function public.set_updated_at();

-- Enable cross-device change notifications through Supabase Realtime.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'live_scene_presets'
  ) then
    alter publication supabase_realtime add table public.live_scene_presets;
  end if;
end
$$;


-- Do not rely on permissive project-wide default grants for this API table.
revoke all on table public.live_scene_presets from anon, authenticated;
grant select, insert, update, delete on table public.live_scene_presets to authenticated;
