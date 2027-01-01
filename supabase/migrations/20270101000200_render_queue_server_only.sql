-- All render creation routes authenticate project edit access, check entitlement
-- and reserve usage before inserting with the service role.
drop policy if exists "Editors can enqueue render jobs" on public.render_jobs;
revoke insert on public.render_jobs from anon, authenticated;
