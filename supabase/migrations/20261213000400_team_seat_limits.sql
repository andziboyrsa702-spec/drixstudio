-- Enforce the project owner's subscription seat allowance atomically on invitation acceptance.
create or replace function public.accept_project_invitation(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.project_invitations%rowtype;
  current_email text;
  project_owner uuid;
  seat_limit integer;
  current_seats integer;
  pending_seats integer;
  already_member boolean;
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

  select owner_id into project_owner
  from public.projects
  where id = invitation.project_id
  for update;

  if project_owner is null then
    raise exception 'Project no longer exists';
  end if;

  perform pg_advisory_xact_lock(hashtext(invitation.project_id::text), hashtext('project_team_seats'));

  select case
    when s.status in ('active','trialing') and s.plan_tier = 'creator' then 2
    when s.status in ('active','trialing') and s.plan_tier = 'professional' then 5
    when s.status in ('active','trialing') and s.plan_tier = 'studio' then 25
    else 1
  end
  into seat_limit
  from (select plan_tier, status from public.subscriptions where user_id = project_owner) s;

  if seat_limit is null then seat_limit := 1; end if;

  select exists (
    select 1 from public.project_members
    where project_id = invitation.project_id and user_id = (select auth.uid())
  ) into already_member;

  select count(*)::integer into current_seats
  from (
    select user_id from public.project_members where project_id = invitation.project_id
    union
    select project_owner
  ) seats;

  select count(*)::integer into pending_seats
  from public.project_invitations
  where project_id = invitation.project_id
    and id <> invitation.id
    and accepted_at is null
    and revoked_at is null
    and expires_at > now();

  if not already_member and current_seats + pending_seats + 1 > seat_limit then
    raise exception 'The project owner has reached the team-seat limit for the current plan';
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

revoke all on function public.accept_project_invitation(text) from public, anon;
grant execute on function public.accept_project_invitation(text) to authenticated;
