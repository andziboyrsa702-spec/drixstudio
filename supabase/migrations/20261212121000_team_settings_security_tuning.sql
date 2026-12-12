-- Tighten the exposed invitation RPC and remove overlapping profile SELECT policies.
create or replace function private.accept_project_invitation_internal(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.project_invitations%rowtype;
  current_email text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  current_email := lower(coalesce((select auth.jwt() ->> 'email'), ''));
  if current_email = '' or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid invitation';
  end if;

  select * into invitation
  from public.project_invitations
  where token_hash = p_token_hash
    and lower(invited_email) = current_email
    and accepted_at is null
    and revoked_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Invitation is invalid, expired, already used, or belongs to another email address';
  end if;

  update public.project_invitations
  set accepted_at = now(), accepted_by = (select auth.uid())
  where id = invitation.id;

  insert into public.project_members(project_id, user_id, role)
  values (invitation.project_id, (select auth.uid()), invitation.role)
  on conflict (project_id, user_id) do update set role = excluded.role;

  insert into public.project_audit_events(project_id, actor_id, event_type, entity_type, entity_id, summary, metadata)
  values (invitation.project_id, (select auth.uid()), 'invitation.accepted', 'project_invitation', invitation.id::text,
    'A project invitation was accepted', jsonb_build_object('role', invitation.role));

  return invitation.project_id;
end;
$$;
revoke all on function private.accept_project_invitation_internal(text) from public, anon;
grant execute on function private.accept_project_invitation_internal(text) to authenticated;


create or replace function public.accept_project_invitation(p_token_hash text)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.accept_project_invitation_internal(p_token_hash);
$$;
revoke all on function public.accept_project_invitation(text) from public, anon;
grant execute on function public.accept_project_invitation(text) to authenticated;

-- The teammate policy already includes the current user's own profile.
drop policy if exists "Users can read their own profile" on public.profiles;
