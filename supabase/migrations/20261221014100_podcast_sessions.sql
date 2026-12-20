-- Cloud persistence for DRIX STUDIO Podcast Studio sessions (cuts, faces, transcript, show notes, camera match)
create table if not exists public.podcast_sessions (
  project_id uuid primary key references public.projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.podcast_sessions enable row level security;

drop policy if exists "podcast_sessions_select_owner" on public.podcast_sessions;
create policy "podcast_sessions_select_owner"
  on public.podcast_sessions
  for select
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = podcast_sessions.project_id
        and p.owner_id = auth.uid()
    )
  );

drop policy if exists "podcast_sessions_upsert_owner" on public.podcast_sessions;
create policy "podcast_sessions_upsert_owner"
  on public.podcast_sessions
  for insert
  with check (owner_id = auth.uid());

drop policy if exists "podcast_sessions_update_owner" on public.podcast_sessions;
create policy "podcast_sessions_update_owner"
  on public.podcast_sessions
  for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "podcast_sessions_delete_owner" on public.podcast_sessions;
create policy "podcast_sessions_delete_owner"
  on public.podcast_sessions
  for delete
  using (owner_id = auth.uid());
