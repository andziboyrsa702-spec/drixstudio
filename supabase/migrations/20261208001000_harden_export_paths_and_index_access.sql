-- Restrict export reads to canonical project UUID folders before casting.
drop policy if exists "Project members can read exports" on storage.objects;
create policy "Project members can read exports"
on storage.objects for select to authenticated
using (
  bucket_id = 'project-exports'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then public.is_project_member(((storage.foldername(name))[1])::uuid)
    else false
  end
);

-- Keep media metadata paths aligned with their owning project folder.
alter table public.media_assets
  add constraint media_assets_object_path_project_folder_check
  check (
    (storage.foldername(object_path))[1] = project_id::text
    and object_path !~ '(^/|//|(^|/)\.\.(?:/|$))'
  );

-- Index the user-side foreign keys used for joins and account deletion checks.
create index if not exists edit_sessions_updated_by_idx
  on public.edit_sessions(updated_by) where updated_by is not null;
create index if not exists media_assets_uploaded_by_idx
  on public.media_assets(uploaded_by);
create index if not exists render_jobs_created_by_idx
  on public.render_jobs(created_by);

-- Avoid evaluating two permissive SELECT policies for project membership rows.
drop policy if exists "Owners can manage project membership" on public.project_members;
create policy "Owners can add project membership"
on public.project_members for insert to authenticated
with check (exists (
  select 1 from public.projects p
  where p.id = project_id and p.owner_id = (select auth.uid())
));
create policy "Owners can update project membership"
on public.project_members for update to authenticated
using (exists (
  select 1 from public.projects p
  where p.id = project_id and p.owner_id = (select auth.uid())
))
with check (exists (
  select 1 from public.projects p
  where p.id = project_id and p.owner_id = (select auth.uid())
));
create policy "Owners can delete project membership"
on public.project_members for delete to authenticated
using (exists (
  select 1 from public.projects p
  where p.id = project_id and p.owner_id = (select auth.uid())
));

-- Event-trigger functions are invoked by PostgreSQL's event trigger machinery,
-- not exposed as application RPC endpoints.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
