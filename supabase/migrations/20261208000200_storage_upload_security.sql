-- Restrict object uploads to the user's own project folder.
-- Object names must begin with <project-uuid>/<filename>.
drop policy if exists "Editors can upload stored media" on storage.objects;

create policy "Editors can upload stored media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'project-media'
  and (storage.foldername(name))[1] is not null
  and public.has_project_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','editor']::public.project_role[]
  )
);

create policy "Editors can update stored media objects"
on storage.objects for update to authenticated
using (
  bucket_id = 'project-media'
  and public.has_project_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','editor']::public.project_role[]
  )
)
with check (
  bucket_id = 'project-media'
  and public.has_project_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','editor']::public.project_role[]
  )
);

create policy "Editors can delete stored media objects"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-media'
  and public.has_project_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','editor']::public.project_role[]
  )
);