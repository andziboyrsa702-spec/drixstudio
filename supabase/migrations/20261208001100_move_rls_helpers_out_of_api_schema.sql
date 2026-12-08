-- Keep SECURITY DEFINER RLS helpers out of the PostgREST-exposed public schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_project_member(target_project uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = target_project and p.owner_id = (select auth.uid())
    union all
    select 1 from public.project_members pm
    where pm.project_id = target_project and pm.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_project_role(target_project uuid, allowed_roles public.project_role[])
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = target_project and p.owner_id = (select auth.uid())
    union all
    select 1 from public.project_members pm
    where pm.project_id = target_project and pm.user_id = (select auth.uid())
      and pm.role = any(allowed_roles)
  );
$$;

revoke all on function private.is_project_member(uuid) from public, anon;
revoke all on function private.has_project_role(uuid, public.project_role[]) from public, anon;
grant execute on function private.is_project_member(uuid) to authenticated;
grant execute on function private.has_project_role(uuid, public.project_role[]) to authenticated;

alter policy "Members can read projects" on public.projects using (private.is_project_member(id));
alter policy "Members can read project membership" on public.project_members using (private.is_project_member(project_id));
alter policy "Members can read project media" on public.media_assets using (private.is_project_member(project_id));
alter policy "Editors can add project media" on public.media_assets with check (uploaded_by = (select auth.uid()) and private.has_project_role(project_id, array['owner','editor']::public.project_role[]));
alter policy "Editors can update project media" on public.media_assets using (private.has_project_role(project_id, array['owner','editor']::public.project_role[])) with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));
alter policy "Editors can delete project media" on public.media_assets using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));
alter policy "Project members can read edit sessions" on public.edit_sessions using (private.is_project_member(project_id));
alter policy "Editors can create edit sessions" on public.edit_sessions with check (updated_by = (select auth.uid()) and private.has_project_role(project_id, array['owner','editor']::public.project_role[]));
alter policy "Editors can update edit sessions" on public.edit_sessions using (private.has_project_role(project_id, array['owner','editor']::public.project_role[])) with check (updated_by = (select auth.uid()) and private.has_project_role(project_id, array['owner','editor']::public.project_role[]));
alter policy "Project members can read render jobs" on public.render_jobs using (private.is_project_member(project_id));
alter policy "Editors can enqueue render jobs" on public.render_jobs with check (created_by = (select auth.uid()) and status = 'queued' and progress = 0 and output_path is null and private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

alter policy "Project members can read stored media" on storage.objects using (
  bucket_id = 'project-media' and exists (
    select 1 from public.media_assets ma
    where ma.bucket_id = storage.objects.bucket_id and ma.object_path = storage.objects.name
      and private.is_project_member(ma.project_id)
  )
);
alter policy "Editors can upload stored media" on storage.objects with check (
  bucket_id = 'project-media' and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.has_project_role(((storage.foldername(name))[1])::uuid, array['owner','editor']::public.project_role[])
    else false end
);
alter policy "Editors can update stored media objects" on storage.objects using (
  bucket_id = 'project-media' and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.has_project_role(((storage.foldername(name))[1])::uuid, array['owner','editor']::public.project_role[])
    else false end
) with check (
  bucket_id = 'project-media' and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.has_project_role(((storage.foldername(name))[1])::uuid, array['owner','editor']::public.project_role[])
    else false end
);
alter policy "Editors can delete stored media objects" on storage.objects using (
  bucket_id = 'project-media' and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.has_project_role(((storage.foldername(name))[1])::uuid, array['owner','editor']::public.project_role[])
    else false end
);
alter policy "Project members can read exports" on storage.objects using (
  bucket_id = 'project-exports' and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.is_project_member(((storage.foldername(name))[1])::uuid)
    else false end
);

drop function public.has_project_role(uuid, public.project_role[]);
drop function public.is_project_member(uuid);
