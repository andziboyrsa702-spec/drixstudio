-- Immutable project-scoped audio revisions. Original media remains in project-media
-- so the existing storage quota policy applies. No public bucket or service key.
create table if not exists public.audio_session_revisions (
  id uuid primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  manifest jsonb not null check (jsonb_typeof(manifest) = 'object' and pg_column_size(manifest) <= 4194304),
  created_at timestamptz not null default now()
);
create index if not exists audio_session_revisions_project_idx on public.audio_session_revisions (project_id,created_at desc,id desc);
alter table public.audio_session_revisions enable row level security;
revoke all on public.audio_session_revisions from public,anon,authenticated;
grant select,insert on public.audio_session_revisions to authenticated;
grant all on public.audio_session_revisions to service_role;
drop policy if exists "Project members can read audio revisions" on public.audio_session_revisions;
create policy "Project members can read audio revisions" on public.audio_session_revisions
for select to authenticated using (private.is_project_member(project_id));
drop policy if exists "Editors can create audio revisions" on public.audio_session_revisions;
create policy "Editors can create audio revisions" on public.audio_session_revisions
for insert to authenticated with check (
  created_by=(select auth.uid()) and
  private.has_project_role(project_id,array['owner','editor']::public.project_role[])
);

-- Only revision assets and legacy audio-session files are added to the existing
-- project-media read rules. The first folder is always the authorized project.
drop policy if exists "Project members can read audio session objects" on storage.objects;
create policy "Project members can read audio session objects" on storage.objects
for select to authenticated using (
  bucket_id='project-media' and
  (storage.foldername(name))[2] in ('audio-sessions','audio-sessions-v2') and
  case when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.is_project_member(((storage.foldername(name))[1])::uuid) else false end
);
-- Existing permissive editor policies must not allow changing a committed revision's
-- source objects. Allow cleanup of incomplete uploads only, never overwrite.
drop policy if exists "Audio revision objects are immutable" on storage.objects;
create policy "Audio revision objects are immutable" on storage.objects as restrictive
for update to authenticated using (
  bucket_id <> 'project-media' or coalesce((storage.foldername(name))[2],'') <> 'audio-sessions-v2'
) with check (
  bucket_id <> 'project-media' or coalesce((storage.foldername(name))[2],'') <> 'audio-sessions-v2'
);
drop policy if exists "Committed audio revision objects cannot be deleted" on storage.objects;
create policy "Committed audio revision objects cannot be deleted" on storage.objects as restrictive
for delete to authenticated using (
  bucket_id <> 'project-media' or coalesce((storage.foldername(name))[2],'') <> 'audio-sessions-v2'
  or not exists (
    select 1 from public.audio_session_revisions r
    where r.project_id::text=(storage.foldername(name))[1]
      and r.id::text=(storage.foldername(name))[3]
  )
);
