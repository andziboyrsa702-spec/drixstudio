-- DRIX Studio team collaboration, audit, notifications and persistent preferences.
-- Existing project/member data is preserved. All new tables are private to authenticated users via RLS.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.user_preferences enable row level security;
create policy "Users read own preferences" on public.user_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy "Users insert own preferences" on public.user_preferences for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own preferences" on public.user_preferences for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table if not exists public.project_invitations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  invited_email text not null check (char_length(invited_email) between 3 and 320),
  role public.project_role not null check (role in ('editor','viewer')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at),
  check (accepted_at is null or revoked_at is null)
);
create index if not exists project_invitations_project_idx on public.project_invitations(project_id, created_at desc);
create index if not exists project_invitations_email_idx on public.project_invitations(lower(invited_email), expires_at) where accepted_at is null and revoked_at is null;
alter table public.project_invitations enable row level security;
create policy "Project owners manage invitations" on public.project_invitations
for all to authenticated using (
  exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
) with check (
  invited_by = (select auth.uid()) and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
);

create table if not exists public.project_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete restrict,
  time_seconds numeric(12,3) not null default 0 check (time_seconds >= 0),
  body text not null check (char_length(trim(body)) between 1 and 2000),
  status text not null default 'open' check (status in ('open','resolved')),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_reviews_project_created_idx on public.project_reviews(project_id, created_at desc);
alter table public.project_reviews enable row level security;
create policy "Project members read review notes" on public.project_reviews
for select to authenticated using (private.is_project_member(project_id));
create policy "Project members create review notes" on public.project_reviews
for insert to authenticated with check (author_id = (select auth.uid()) and private.is_project_member(project_id));
create policy "Authors and editors update review notes" on public.project_reviews
for update to authenticated using (
  author_id = (select auth.uid()) or private.has_project_role(project_id, array['owner','editor']::public.project_role[])
) with check (
  private.is_project_member(project_id) and (
    author_id = (select auth.uid()) or private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  )
);
create policy "Authors and owners delete review notes" on public.project_reviews
for delete to authenticated using (
  author_id = (select auth.uid()) or private.has_project_role(project_id, array['owner']::public.project_role[])
);

create table if not exists public.project_audit_events (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null check (char_length(event_type) between 1 and 80),
  entity_type text not null check (char_length(entity_type) between 1 and 60),
  entity_id text,
  summary text not null check (char_length(summary) between 1 and 240),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists project_audit_events_project_created_idx on public.project_audit_events(project_id, created_at desc);
alter table public.project_audit_events enable row level security;
create policy "Project members read audit events" on public.project_audit_events
for select to authenticated using (private.is_project_member(project_id));
revoke insert, update, delete on public.project_audit_events from anon, authenticated;

create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  event_type text not null check (char_length(event_type) between 1 and 80),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 500),
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists user_notifications_user_created_idx on public.user_notifications(user_id, created_at desc);
alter table public.user_notifications enable row level security;
create policy "Users read own notifications" on public.user_notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Users mark own notifications read" on public.user_notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke insert, update, delete on public.user_notifications from anon, authenticated;
grant update (read_at) on public.user_notifications to authenticated;

-- Let teammates see only the public-facing profile fields of people who share a project.
drop policy if exists "Project teammates can read member profiles" on public.profiles;
create policy "Project teammates can read member profiles" on public.profiles
for select to authenticated using (
  id = (select auth.uid())
  or exists (
    select 1 from public.project_members pm
    where pm.user_id = profiles.id and private.is_project_member(pm.project_id)
  )
  or exists (
    select 1 from public.projects p
    where p.owner_id = profiles.id and private.is_project_member(p.id)
  )
);

create or replace function public.accept_project_invitation(p_token_hash text)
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
revoke all on function public.accept_project_invitation(text) from public, anon;
grant execute on function public.accept_project_invitation(text) to authenticated;

create or replace function private.record_team_audit_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_project uuid;
  target_actor uuid;
  event_name text;
  entity_name text;
  entity_key text;
  event_summary text;
  event_meta jsonb := '{}'::jsonb;
begin
  target_actor := (select auth.uid());
  if tg_table_name = 'project_members' then
    if tg_op = 'DELETE' then
      target_project := old.project_id; entity_key := old.user_id::text;
      event_name := 'member.removed'; event_summary := 'A collaborator was removed';
    elsif tg_op = 'INSERT' then
      target_project := new.project_id; entity_key := new.user_id::text;
      event_name := 'member.added'; event_summary := 'A collaborator was added';
      event_meta := jsonb_build_object('role', new.role);
    else
      target_project := new.project_id; entity_key := new.user_id::text;
      event_name := 'member.role_changed'; event_summary := 'A collaborator role was changed';
      event_meta := jsonb_build_object('from', old.role, 'to', new.role);
    end if;
    entity_name := 'project_member';
  elsif tg_table_name = 'project_invitations' then
    if tg_op = 'INSERT' then
      target_project := new.project_id; entity_key := new.id::text;
      event_name := 'invitation.created'; event_summary := 'A collaborator invitation was created';
      event_meta := jsonb_build_object('email', new.invited_email, 'role', new.role, 'expires_at', new.expires_at);
    elsif tg_op = 'UPDATE' and old.revoked_at is null and new.revoked_at is not null then
      target_project := new.project_id; entity_key := new.id::text;
      event_name := 'invitation.revoked'; event_summary := 'A collaborator invitation was revoked';
    else
      if tg_op = 'DELETE' then return old; else return new; end if;
    end if;
    entity_name := 'project_invitation';
  elsif tg_table_name = 'render_jobs' then
    if tg_op = 'INSERT' then
      target_project := new.project_id; entity_key := new.id::text;
      event_name := 'render.queued'; event_summary := 'A cloud export was queued';
      event_meta := jsonb_build_object('status', new.status);
    elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
      target_project := new.project_id; entity_key := new.id::text;
      event_name := 'render.status_changed'; event_summary := 'A cloud export status changed';
      event_meta := jsonb_build_object('from', old.status, 'to', new.status, 'progress', new.progress);
    else
      if tg_op = 'DELETE' then return old; else return new; end if;
    end if;
    entity_name := 'render_job';
  elsif tg_table_name = 'project_reviews' then
    if tg_op = 'INSERT' then
      target_project := new.project_id; entity_key := new.id::text;
      event_name := 'review.created'; event_summary := 'A review note was added';
      event_meta := jsonb_build_object('time_seconds', new.time_seconds, 'status', new.status);
    elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
      target_project := new.project_id; entity_key := new.id::text;
      event_name := 'review.status_changed'; event_summary := 'A review note status changed';
      event_meta := jsonb_build_object('from', old.status, 'to', new.status);
    else
      if tg_op = 'DELETE' then return old; else return new; end if;
    end if;
    entity_name := 'review_note';
  else
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  insert into public.project_audit_events(project_id, actor_id, event_type, entity_type, entity_id, summary, metadata)
  values (target_project, target_actor, event_name, entity_name, entity_key, event_summary, event_meta);

  insert into public.user_notifications(user_id, project_id, event_type, title, body, href)
  select distinct recipient_id, target_project, event_name, event_summary,
    case when event_name = 'invitation.created' then 'A new collaborator invitation is pending.'
         when event_name = 'review.created' then 'A teammate added a review note.'
         when event_name = 'render.status_changed' then 'Your cloud export status is now ' || coalesce(event_meta ->> 'to', 'updated') || '.'
         else event_summary end,
    '/team'
  from (
    select pm.user_id as recipient_id from public.project_members pm where pm.project_id = target_project
    union
    select p.owner_id from public.projects p where p.id = target_project
  ) recipients
  where recipient_id is not null and recipient_id <> target_actor
    and case when event_name like 'review.%' then coalesce((select up.preferences ->> 'notifyTeamComments' from public.user_preferences up where up.user_id = recipient_id), 'true') <> 'false'
             when event_name like 'render.%' then coalesce((select up.preferences ->> 'notifyRenderDone' from public.user_preferences up where up.user_id = recipient_id), 'true') <> 'false'
             else true end;

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;
revoke all on function private.record_team_audit_event() from public, anon, authenticated;

drop trigger if exists project_members_team_audit on public.project_members;
create trigger project_members_team_audit after insert or update or delete on public.project_members
for each row execute function private.record_team_audit_event();
drop trigger if exists project_invitations_team_audit on public.project_invitations;
create trigger project_invitations_team_audit after insert or update on public.project_invitations
for each row execute function private.record_team_audit_event();
drop trigger if exists project_reviews_team_audit on public.project_reviews;
create trigger project_reviews_team_audit after insert or update on public.project_reviews
for each row execute function private.record_team_audit_event();
drop trigger if exists render_jobs_team_audit on public.render_jobs;
create trigger render_jobs_team_audit after insert or update on public.render_jobs
for each row execute function private.record_team_audit_event();

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists project_reviews_set_updated_at on public.project_reviews;
create trigger project_reviews_set_updated_at before update on public.project_reviews
for each row execute function private.set_updated_at();
drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at before update on public.user_preferences
for each row execute function private.set_updated_at();

-- Private avatar bucket; each user can only manage objects under their own UUID folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('user-avatars', 'user-avatars', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Users manage own avatar objects" on storage.objects;
create policy "Users manage own avatar objects" on storage.objects
for all to authenticated using (
  bucket_id = 'user-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'user-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.project_reviews;
    alter publication supabase_realtime add table public.user_notifications;
  end if;
exception when duplicate_object then null;
end $$;
