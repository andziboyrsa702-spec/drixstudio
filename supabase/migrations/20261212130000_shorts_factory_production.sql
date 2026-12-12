-- Shorts Factory production persistence and render linkage.
-- short_clips already has project membership RLS; these columns extend its saved edit data.
alter table public.short_clips
  add column if not exists analysis_score numeric(5,2) not null default 0
    check (analysis_score between 0 and 100),
  add column if not exists analysis_signals jsonb not null default '[]'::jsonb
    check (jsonb_typeof(analysis_signals) = 'array'),
  add column if not exists caption_segments jsonb not null default '[]'::jsonb
    check (jsonb_typeof(caption_segments) = 'array'),
  add column if not exists render_job_id uuid references public.render_jobs(id) on delete set null;

create index if not exists short_clips_source_updated_idx
  on public.short_clips(project_id, source_asset_id, updated_at desc);

create index if not exists short_clips_render_job_idx
  on public.short_clips(render_job_id)
  where render_job_id is not null;
