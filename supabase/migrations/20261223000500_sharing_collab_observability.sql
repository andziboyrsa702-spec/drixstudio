-- DRIX STUDIO — Secure Project Sharing, Collaboration Snapshots & Operational Status
-- Strictly additive migration. Preserves all existing tables, RLS policies, and delivery packages.

-- 1. Canva-style Project Share Links (stores SHA-256 token_hash and scrypt password_hash ONLY)
create table if not exists public.project_share_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  label text not null default 'Share link' check (char_length(trim(label)) between 1 and 120),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  access_type text not null default 'client_review' check (
    access_type in ('restricted','workspace','anyone_with_link','client_review','public_preview')
  ),
  permission text not null default 'view' check (
    permission in ('view','comment','review','edit')
  ),
  allowed_emails text[] not null default '{}'::text[],
  password_salt text,
  password_hash text,
  allow_downloads boolean not null default false,
  allow_comments boolean not null default true,
  expires_at timestamptz,
  revoked_at timestamptz,
  last_accessed_at timestamptz,
  access_count integer not null default 0 check (access_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_share_links_project_idx
  on public.project_share_links(project_id, created_at desc);

alter table public.project_share_links enable row level security;
drop policy if exists "Project members read share links" on public.project_share_links;
create policy "Project members read share links"
  on public.project_share_links for select to authenticated
  using (private.is_project_member(project_id));
drop policy if exists "Editors manage share links" on public.project_share_links;
create policy "Editors manage share links"
  on public.project_share_links for all to authenticated
  using (private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  with check (private.has_project_role(project_id, array['owner','editor']::public.project_role[]));

-- 2. Immutable Share Access Audit Events
create table if not exists public.project_share_events (
  id bigint generated always as identity primary key,
  share_link_id uuid references public.project_share_links(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  event_type text not null check (
    event_type in ('created','updated','regenerated','revoked','viewed','password_failed','downloaded','commented','approved','rejected','changes_requested')
  ),
  actor_name text not null default '' check (char_length(actor_name) <= 120),
  actor_email text not null default '' check (char_length(actor_email) <= 320),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists project_share_events_project_idx
  on public.project_share_events(project_id, created_at desc);

alter table public.project_share_events enable row level security;
drop policy if exists "Project members read share events" on public.project_share_events;
create policy "Project members read share events"
  on public.project_share_events for select to authenticated
  using (private.is_project_member(project_id));
revoke insert, update, delete on public.project_share_events from anon, authenticated;

-- 3. Timestamped Client Review Feedback & Approvals linked to share links
create table if not exists public.project_share_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  share_link_id uuid references public.project_share_links(id) on delete set null,
  reviewer_name text not null default 'External Reviewer' check (char_length(trim(reviewer_name)) between 1 and 120),
  reviewer_email text not null default '' check (char_length(reviewer_email) <= 320),
  time_seconds numeric(12,3) not null default 0 check (time_seconds >= 0),
  body text not null check (char_length(trim(body)) between 1 and 2000),
  decision text not null default 'note' check (decision in ('note','approved','changes_requested','rejected')),
  project_version integer not null default 1 check (project_version >= 1),
  created_at timestamptz not null default now()
);
create index if not exists project_share_comments_project_idx
  on public.project_share_comments(project_id, created_at desc);

alter table public.project_share_comments enable row level security;
drop policy if exists "Project members read share comments" on public.project_share_comments;
create policy "Project members read share comments"
  on public.project_share_comments for select to authenticated
  using (private.is_project_member(project_id));
revoke insert, update, delete on public.project_share_comments from anon, authenticated;

-- 4. Lightweight Immutable Project Versions (approval attribution & compare history)
create table if not exists public.project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  label text not null check (char_length(trim(label)) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 600),
  snapshot_hash text not null default '' check (char_length(snapshot_hash) <= 128),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, version_number)
);
-- Compatibility when public.project_versions already existed from 20261208001200_production_studio_schema.sql
alter table public.project_versions add column if not exists version_number integer not null default 1;
alter table public.project_versions add column if not exists summary text not null default '';
alter table public.project_versions add column if not exists snapshot_hash text not null default '';
create unique index if not exists project_versions_project_version_number_uidx on public.project_versions(project_id, version_number);
alter table public.project_versions enable row level security;
drop policy if exists "Project members read versions" on public.project_versions;
create policy "Project members read versions"
  on public.project_versions for select to authenticated
  using (private.is_project_member(project_id));
drop policy if exists "Editors create versions" on public.project_versions;
create policy "Editors create versions"
  on public.project_versions for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  );

-- 5. Operational Incidents & System Status Feed
create table if not exists public.system_incidents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 160),
  severity text not null default 'minor' check (severity in ('info','minor','major','critical')),
  status text not null default 'investigating' check (status in ('investigating','identified','monitoring','resolved')),
  affected_modules jsonb not null default '[]'::jsonb check (jsonb_typeof(affected_modules) = 'array'),
  summary text not null default '' check (char_length(summary) <= 2000),
  started_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.system_incidents enable row level security;
drop policy if exists "Authenticated users read system incidents" on public.system_incidents;
create policy "Authenticated users read system incidents"
  on public.system_incidents for select to authenticated
  using (true);
revoke insert, update, delete on public.system_incidents from anon, authenticated;

drop trigger if exists project_share_links_set_updated_at on public.project_share_links;
create trigger project_share_links_set_updated_at before update on public.project_share_links
  for each row execute function private.set_updated_at();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.project_share_comments;
  end if;
exception when duplicate_object then null;
end $$;
