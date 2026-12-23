-- DRIX STUDIO — Shorts Factory & Podcast Studio Professional Expansion
-- Strictly additive migration. Preserves all existing tables, projects, clips, and worker contracts.

-- 1. Fix podcast_sessions RLS for project collaborators + add optimistic concurrency version
alter table public.podcast_sessions
  add column if not exists version integer not null default 1 check (version >= 1),
  add column if not exists updated_by uuid references auth.users(id) on delete set null;

drop policy if exists "podcast_sessions_select_owner" on public.podcast_sessions;
drop policy if exists "podcast_sessions_upsert_owner" on public.podcast_sessions;
drop policy if exists "podcast_sessions_update_owner" on public.podcast_sessions;
drop policy if exists "podcast_sessions_delete_owner" on public.podcast_sessions;

drop policy if exists "Project members read podcast sessions" on public.podcast_sessions;
create policy "Project members read podcast sessions"
  on public.podcast_sessions for select to authenticated
  using (private.is_project_member(project_id));

drop policy if exists "Project editors insert podcast sessions" on public.podcast_sessions;
create policy "Project editors insert podcast sessions"
  on public.podcast_sessions for insert to authenticated
  with check (
    private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  );

drop policy if exists "Project editors update podcast sessions" on public.podcast_sessions;
create policy "Project editors update podcast sessions"
  on public.podcast_sessions for update to authenticated
  using (
    private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  )
  with check (
    private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  );

drop policy if exists "Project owners delete podcast sessions" on public.podcast_sessions;
create policy "Project owners delete podcast sessions"
  on public.podcast_sessions for delete to authenticated
  using (
    private.has_project_role(project_id, array['owner']::public.project_role[])
  );

-- 2. Tag durable render jobs with job_type so video, short, batch & podcast share one queue
alter table public.render_jobs
  add column if not exists job_type text not null default 'video'
    check (job_type in ('video','short','short_batch','podcast'));

create index if not exists render_jobs_project_type_idx
  on public.render_jobs(project_id, job_type, created_at desc);

-- 3. Persistent Short Series Presets (shared across project / workspace)
create table if not exists public.shorts_series_presets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  aspect_ratio text not null default '9:16' check (aspect_ratio in ('9:16','4:5','1:1','16:9')),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  is_shared boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shorts_series_presets_owner_idx
  on public.shorts_series_presets(owner_id, updated_at desc);
create index if not exists shorts_series_presets_project_idx
  on public.shorts_series_presets(project_id, updated_at desc)
  where project_id is not null;

alter table public.shorts_series_presets enable row level security;
drop policy if exists "Read accessible shorts series presets" on public.shorts_series_presets;
create policy "Read accessible shorts series presets"
  on public.shorts_series_presets for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (project_id is not null and is_shared and private.is_project_member(project_id))
  );
drop policy if exists "Write own or project shorts series presets" on public.shorts_series_presets;
create policy "Write own or project shorts series presets"
  on public.shorts_series_presets for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (project_id is null or private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  );
drop policy if exists "Update own shorts series presets" on public.shorts_series_presets;
create policy "Update own shorts series presets"
  on public.shorts_series_presets for update to authenticated
  using (
    owner_id = (select auth.uid())
    or (project_id is not null and private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  )
  with check (
    owner_id = (select auth.uid())
    or (project_id is not null and private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  );
drop policy if exists "Delete own shorts series presets" on public.shorts_series_presets;
create policy "Delete own shorts series presets"
  on public.shorts_series_presets for delete to authenticated
  using (owner_id = (select auth.uid()));

-- 4. Persistent Batch Production Queue linking multiple Shorts to durable render_jobs
create table if not exists public.shorts_batch_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  series_id uuid references public.shorts_series_presets(id) on delete set null,
  name text not null check (char_length(trim(name)) between 1 and 120),
  status text not null default 'queued'
    check (status in ('queued','running','partial','succeeded','failed','cancelled')),
  clip_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(clip_ids) = 'array'),
  render_job_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(render_job_ids) = 'array'),
  shared_style jsonb not null default '{}'::jsonb check (jsonb_typeof(shared_style) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shorts_batch_jobs_project_idx
  on public.shorts_batch_jobs(project_id, created_at desc);

alter table public.shorts_batch_jobs enable row level security;
drop policy if exists "Project members read shorts batches" on public.shorts_batch_jobs;
create policy "Project members read shorts batches"
  on public.shorts_batch_jobs for select to authenticated
  using (private.is_project_member(project_id));
drop policy if exists "Project editors manage shorts batches" on public.shorts_batch_jobs;
create policy "Project editors manage shorts batches"
  on public.shorts_batch_jobs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  );
drop policy if exists "Project editors update shorts batches" on public.shorts_batch_jobs;
create policy "Project editors update shorts batches"
  on public.shorts_batch_jobs for update to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

-- 5. Episode Production Metadata (guests, season/episode, chapters, RSS validation)
create table if not exists public.podcast_episodes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects(id) on delete cascade,
  title text not null default 'Untitled Episode' check (char_length(trim(title)) between 1 and 180),
  description text not null default '' check (char_length(description) <= 4000),
  season_number integer check (season_number is null or season_number >= 1),
  episode_number integer check (episode_number is null or episode_number >= 1),
  author text not null default '' check (char_length(author) <= 120),
  artwork_asset_id uuid references public.media_assets(id) on delete set null,
  intro_asset_id uuid references public.media_assets(id) on delete set null,
  outro_asset_id uuid references public.media_assets(id) on delete set null,
  guests jsonb not null default '[]'::jsonb check (jsonb_typeof(guests) = 'array'),
  chapters jsonb not null default '[]'::jsonb check (jsonb_typeof(chapters) = 'array'),
  quotes jsonb not null default '[]'::jsonb check (jsonb_typeof(quotes) = 'array'),
  show_notes text not null default '' check (char_length(show_notes) <= 16000),
  explicit boolean not null default false,
  rss_valid boolean not null default false,
  rss_issues jsonb not null default '[]'::jsonb check (jsonb_typeof(rss_issues) = 'array'),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.podcast_episodes enable row level security;
drop policy if exists "Project members read podcast episodes" on public.podcast_episodes;
create policy "Project members read podcast episodes"
  on public.podcast_episodes for select to authenticated
  using (private.is_project_member(project_id));
drop policy if exists "Project editors write podcast episodes" on public.podcast_episodes;
create policy "Project editors write podcast episodes"
  on public.podcast_episodes for all to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

-- 6. Direct Podcast-to-Shorts Handoff Lineage (no duplicate uploads or transcription)
create table if not exists public.podcast_to_shorts_handoffs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  source_asset_id uuid not null references public.media_assets(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  short_clip_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(short_clip_ids) = 'array'),
  reused_transcript boolean not null default true,
  moment_count integer not null default 0 check (moment_count >= 0),
  created_at timestamptz not null default now()
);
create index if not exists podcast_handoffs_project_idx
  on public.podcast_to_shorts_handoffs(project_id, created_at desc);

alter table public.podcast_to_shorts_handoffs enable row level security;
drop policy if exists "Project members read podcast handoffs" on public.podcast_to_shorts_handoffs;
create policy "Project members read podcast handoffs"
  on public.podcast_to_shorts_handoffs for select to authenticated
  using (private.is_project_member(project_id));
drop policy if exists "Project editors create podcast handoffs" on public.podcast_to_shorts_handoffs;
create policy "Project editors create podcast handoffs"
  on public.podcast_to_shorts_handoffs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  );

-- updated_at triggers using existing private.set_updated_at()
drop trigger if exists shorts_series_presets_set_updated_at on public.shorts_series_presets;
create trigger shorts_series_presets_set_updated_at before update on public.shorts_series_presets
  for each row execute function private.set_updated_at();
drop trigger if exists shorts_batch_jobs_set_updated_at on public.shorts_batch_jobs;
create trigger shorts_batch_jobs_set_updated_at before update on public.shorts_batch_jobs
  for each row execute function private.set_updated_at();
drop trigger if exists podcast_episodes_set_updated_at on public.podcast_episodes;
create trigger podcast_episodes_set_updated_at before update on public.podcast_episodes
  for each row execute function private.set_updated_at();
