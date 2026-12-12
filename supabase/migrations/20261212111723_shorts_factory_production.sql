-- Shorts Factory: durable candidate clips, analysis signals, transcript captions and worker linkage.
create table if not exists public.short_clips (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  source_asset_id uuid not null references public.media_assets(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  hook_text text not null default '',
  aspect_ratio text not null default '9:16'
    check (aspect_ratio in ('9:16','4:5','1:1','16:9')),
  start_seconds double precision not null check (start_seconds >= 0),
  end_seconds double precision not null check (end_seconds > start_seconds),
  reframe_config jsonb not null default '{}'::jsonb
    check (jsonb_typeof(reframe_config) = 'object'),
  approval_status text not null default 'pending'
    check (approval_status in ('pending','approved','rejected')),
  analysis_score numeric(5,2) not null default 0
    check (analysis_score between 0 and 100),
  analysis_signals jsonb not null default '[]'::jsonb
    check (jsonb_typeof(analysis_signals) = 'array'),
  caption_segments jsonb not null default '[]'::jsonb
    check (jsonb_typeof(caption_segments) = 'array'),
  render_job_id uuid references public.render_jobs(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists short_clips_project_idx
  on public.short_clips(project_id, created_at desc);
create index if not exists short_clips_source_updated_idx
  on public.short_clips(project_id, source_asset_id, updated_at desc);
create index if not exists short_clips_render_job_idx
  on public.short_clips(render_job_id)
  where render_job_id is not null;

alter table public.short_clips enable row level security;
grant select, insert, update, delete on public.short_clips to authenticated;

create policy "Project members read short clips" on public.short_clips
  for select to authenticated
  using (private.is_project_member(project_id));

create policy "Project editors write short clips" on public.short_clips
  for all to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));
