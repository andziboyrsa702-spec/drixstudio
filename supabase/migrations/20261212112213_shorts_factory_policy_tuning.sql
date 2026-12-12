-- Keep the SELECT policy singular; avoid an overlapping FOR ALL policy.
drop policy if exists "Project editors write short clips" on public.short_clips;

create policy "Project editors insert short clips" on public.short_clips
  for insert to authenticated
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

create policy "Project editors update short clips" on public.short_clips
  for update to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

create policy "Project editors delete short clips" on public.short_clips
  for delete to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));
