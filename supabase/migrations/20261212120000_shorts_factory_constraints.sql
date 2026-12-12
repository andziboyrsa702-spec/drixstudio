-- Enforce source ownership and clip duration at the database boundary.
create unique index if not exists media_assets_id_project_unique
  on public.media_assets(id, project_id);

alter table public.short_clips
  drop constraint if exists short_clips_source_asset_id_fkey;

alter table public.short_clips
  add constraint short_clips_source_project_asset_fkey
  foreign key (source_asset_id, project_id)
  references public.media_assets(id, project_id)
  on delete cascade;

alter table public.short_clips
  add constraint short_clips_duration_limit
  check (end_seconds - start_seconds <= 180);
