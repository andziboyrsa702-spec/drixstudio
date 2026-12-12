-- DRIX STUDIO: Phase 2-8 production studio schema extension.
-- Additive migration built cleanly on top of migrations 001-011 and private.* RLS helpers.

-- Allow project owners to read newly inserted rows immediately inside INSERT ... RETURNING.
alter policy "Members can read projects" on public.projects
  using (owner_id = (select auth.uid()) or private.is_project_member(id));

-- Expand allowed media types for SVG logos, FLAC/M4A audio and MKV containers.
update storage.buckets
set allowed_mime_types = array[
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-m4v',
  'video/x-matroska',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/flac',
  'audio/ogg',
  'audio/webm',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml'
]
where id = 'project-media';

create table if not exists public.brand_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  primary_color text not null default '#E0A130',
  secondary_color text not null default '#141820',
  font_family text not null default 'Inter',
  logo_asset_id uuid references public.media_assets(id) on delete set null,
  watermark_config jsonb not null default '{}'::jsonb,
  lower_third_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transcripts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  media_asset_id uuid references public.media_assets(id) on delete set null,
  language text not null default 'en',
  segments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.short_clips (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  source_asset_id uuid not null references public.media_assets(id) on delete cascade,
  title text not null,
  hook_text text not null default '',
  aspect_ratio text not null default '9:16' check (aspect_ratio in ('9:16','4:5','1:1','16:9')),
  start_seconds double precision not null check (start_seconds >= 0),
  end_seconds double precision not null check (end_seconds > start_seconds),
  reframe_config jsonb not null default '{}'::jsonb,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  label text not null default 'Autosave snapshot',
  timeline_snapshot jsonb not null check (jsonb_typeof(timeline_snapshot) = 'array'),
  created_at timestamptz not null default now()
);

create table if not exists public.publishing_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  render_job_id uuid references public.render_jobs(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  platform text not null check (platform in ('youtube','tiktok','instagram','facebook','manual')),
  title text not null,
  description text not null default '',
  hashtags text not null default '',
  scheduled_for timestamptz,
  status text not null default 'draft' check (status in ('draft','scheduled','publishing','published','failed')),
  published_url text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan_tier text not null default 'starter' check (plan_tier in ('starter','creator','professional','studio')),
  status text not null default 'active' check (status in ('active','past_due','cancelled','trialing')),
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  metric text not null check (metric in ('render_seconds','transcription_seconds','storage_bytes','short_generated')),
  quantity bigint not null check (quantity >= 0),
  created_at timestamptz not null default now()
);

create index if not exists transcripts_project_idx on public.transcripts(project_id);
create index if not exists short_clips_project_idx on public.short_clips(project_id);
create index if not exists project_versions_project_created_idx on public.project_versions(project_id, created_at desc);
create index if not exists publishing_jobs_project_idx on public.publishing_jobs(project_id, created_at desc);
create index if not exists usage_records_user_created_idx on public.usage_records(user_id, created_at desc);

alter table public.brand_profiles enable row level security;
alter table public.transcripts enable row level security;
alter table public.short_clips enable row level security;
alter table public.project_versions enable row level security;
alter table public.publishing_jobs enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_records enable row level security;

create policy "Users manage own brand profiles" on public.brand_profiles
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Project members read transcripts" on public.transcripts
  for select to authenticated using (private.is_project_member(project_id));
create policy "Project editors write transcripts" on public.transcripts
  for all to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

create policy "Project members read short clips" on public.short_clips
  for select to authenticated using (private.is_project_member(project_id));
create policy "Project editors write short clips" on public.short_clips
  for all to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

create policy "Project members read project versions" on public.project_versions
  for select to authenticated using (private.is_project_member(project_id));
create policy "Project editors create project versions" on public.project_versions
  for insert to authenticated
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

create policy "Project members read publishing jobs" on public.publishing_jobs
  for select to authenticated using (private.is_project_member(project_id));
create policy "Project editors manage publishing jobs" on public.publishing_jobs
  for all to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (created_by = (select auth.uid()) and private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

create policy "Users read own subscription" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Users read own usage records" on public.usage_records
  for select to authenticated using (user_id = (select auth.uid()));


-- Default privileges in this project grant broad table access to anon and
-- authenticated. Keep the API surface explicit; RLS remains the row-level
-- authorization layer for authenticated users.
revoke all on table
  public.brand_profiles,
  public.transcripts,
  public.short_clips,
  public.project_versions,
  public.publishing_jobs,
  public.subscriptions,
  public.usage_records
from anon, authenticated;

grant select, insert, update, delete on table
  public.brand_profiles,
  public.transcripts,
  public.short_clips,
  public.publishing_jobs
to authenticated;

grant select, insert on table public.project_versions to authenticated;
grant select on table public.subscriptions, public.usage_records to authenticated;
