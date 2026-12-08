-- Keep RLS helper functions callable by signed-in users, but not anonymous/public callers.
revoke all on function public.is_project_member(uuid) from public, anon;
revoke all on function public.has_project_role(uuid, public.project_role[]) from public, anon;
grant execute on function public.is_project_member(uuid) to authenticated;
grant execute on function public.has_project_role(uuid, public.project_role[]) to authenticated;

-- This function is invoked by the auth.users trigger, not exposed as an RPC endpoint.
revoke all on function public.handle_new_user() from public, anon, authenticated;
