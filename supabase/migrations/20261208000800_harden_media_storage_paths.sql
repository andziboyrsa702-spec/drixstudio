-- Avoid UUID cast errors for malformed Storage object paths while enforcing
-- project-role checks for every mutation.
drop policy if exists "Editors can upload stored media" on storage.objects;
drop policy if exists "Editors can update stored media objects" on storage.objects;
drop policy if exists "Editors can delete stored media objects" on storage.objects;

create policy "Editors can upload stored media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'project-media'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then public.has_project_role(
      ((storage.foldername(name))[1])::uuid,
      array['owner','editor']::public.project_role[]
    )
    else false
  end
);

create policy "Editors can update stored media objects"
on storage.objects for update to authenticated
using (
  bucket_id = 'project-media'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then public.has_project_role(
      ((storage.foldername(name))[1])::uuid,
      array['owner','editor']::public.project_role[]
    )
    else false
  end
)
with check (
  bucket_id = 'project-media'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then public.has_project_role(
      ((storage.foldername(name))[1])::uuid,
      array['owner','editor']::public.project_role[]
    )
    else false
  end
);

create policy "Editors can delete stored media objects"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-media'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then public.has_project_role(
      ((storage.foldername(name))[1])::uuid,
      array['owner','editor']::public.project_role[]
    )
    else false
  end
);
