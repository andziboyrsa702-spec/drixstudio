-- DRIX STUDIO — Platform Settings Control Centre, Enterprise Team & Billing Governance
-- Strictly additive migration. Preserves all existing tables, RLS policies, RPCs, and Stripe webhook handlers.

-- 1. Workspaces / Organisations
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  description text not null default '' check (char_length(description) <= 500),
  default_timezone text not null default 'Africa/Johannesburg' check (char_length(default_timezone) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists workspaces_owner_idx on public.workspaces(owner_id);

-- 2. Custom workspace roles (allowlisted granular permissions validated server-side)
create table if not exists public.workspace_custom_roles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 240),
  permissions jsonb not null default '[]'::jsonb check (jsonb_typeof(permissions) = 'array'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);
create index if not exists workspace_custom_roles_workspace_idx on public.workspace_custom_roles(workspace_id);

-- 3. Workspace members (enterprise roles + availability/workload)
create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (
    role in (
      'owner','admin','producer','creative_director','editor',
      'audio_engineer','publisher','reviewer','client','viewer'
    )
  ),
  custom_role_id uuid references public.workspace_custom_roles(id) on delete set null,
  job_title text not null default '' check (char_length(job_title) <= 80),
  availability_status text not null default 'available' check (availability_status in ('available','busy','away')),
  capacity_hours_week integer not null default 40 check (capacity_hours_week between 0 and 80),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index if not exists workspace_members_user_idx on public.workspace_members(user_id);

-- Helper functions for workspace RLS (private schema)
create or replace function private.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = target_workspace and w.owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace and wm.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_workspace_member(uuid) from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated;

create or replace function private.is_workspace_admin(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = target_workspace and w.owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace
      and wm.user_id = (select auth.uid())
      and wm.role in ('owner','admin')
  );
$$;
revoke all on function private.is_workspace_admin(uuid) from public, anon;
grant execute on function private.is_workspace_admin(uuid) to authenticated;

alter table public.workspaces enable row level security;
drop policy if exists "Workspace members read workspace" on public.workspaces;
create policy "Workspace members read workspace" on public.workspaces
  for select to authenticated using (private.is_workspace_member(id));
drop policy if exists "Owners create workspaces" on public.workspaces;
create policy "Owners create workspaces" on public.workspaces
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "Admins update workspaces" on public.workspaces;
create policy "Admins update workspaces" on public.workspaces
  for update to authenticated using (private.is_workspace_admin(id)) with check (private.is_workspace_admin(id));
drop policy if exists "Owners delete workspaces" on public.workspaces;
create policy "Owners delete workspaces" on public.workspaces
  for delete to authenticated using (owner_id = (select auth.uid()));

alter table public.workspace_custom_roles enable row level security;
drop policy if exists "Workspace members read custom roles" on public.workspace_custom_roles;
create policy "Workspace members read custom roles" on public.workspace_custom_roles
  for select to authenticated using (private.is_workspace_member(workspace_id));
drop policy if exists "Workspace admins manage custom roles" on public.workspace_custom_roles;
create policy "Workspace admins manage custom roles" on public.workspace_custom_roles
  for all to authenticated using (private.is_workspace_admin(workspace_id)) with check (private.is_workspace_admin(workspace_id));

alter table public.workspace_members enable row level security;
drop policy if exists "Workspace members read roster" on public.workspace_members;
create policy "Workspace members read roster" on public.workspace_members
  for select to authenticated using (private.is_workspace_member(workspace_id));
drop policy if exists "Workspace admins manage roster" on public.workspace_members;
create policy "Workspace admins manage roster" on public.workspace_members
  for all to authenticated using (private.is_workspace_admin(workspace_id)) with check (private.is_workspace_admin(workspace_id));

-- 4. Workspace settings (defaults + enforcement flag)
create table if not exists public.workspace_settings (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  enforce_defaults boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.workspace_settings enable row level security;
drop policy if exists "Workspace members read settings" on public.workspace_settings;
create policy "Workspace members read settings" on public.workspace_settings
  for select to authenticated using (private.is_workspace_member(workspace_id));
drop policy if exists "Workspace admins manage settings" on public.workspace_settings;
create policy "Workspace admins manage settings" on public.workspace_settings
  for all to authenticated using (private.is_workspace_admin(workspace_id)) with check (private.is_workspace_admin(workspace_id));

-- 5. User reusable settings profiles
create table if not exists public.user_settings_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  version integer not null default 1 check (version >= 1),
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);
create index if not exists user_settings_profiles_user_idx on public.user_settings_profiles(user_id, updated_at desc);
alter table public.user_settings_profiles enable row level security;
drop policy if exists "Users manage own settings profiles" on public.user_settings_profiles;
create policy "Users manage own settings profiles" on public.user_settings_profiles
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 6. Project assignments (responsibilities, deadlines, priority, review flag)
create table if not exists public.project_assignments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  assignee_id uuid not null references auth.users(id) on delete cascade,
  responsibility text not null check (char_length(trim(responsibility)) between 1 and 120),
  status text not null default 'todo' check (status in ('todo','in_progress','in_review','approved','blocked')),
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  due_at timestamptz,
  review_required boolean not null default true,
  notes text not null default '' check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_assignments_project_idx on public.project_assignments(project_id, status, due_at);
create index if not exists project_assignments_assignee_idx on public.project_assignments(assignee_id, status);
alter table public.project_assignments enable row level security;
drop policy if exists "Project members read assignments" on public.project_assignments;
create policy "Project members read assignments" on public.project_assignments
  for select to authenticated using (private.is_project_member(project_id));
drop policy if exists "Owners and editors manage assignments" on public.project_assignments;
create policy "Owners and editors manage assignments" on public.project_assignments
  for insert to authenticated with check (
    private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  );
drop policy if exists "Editors and assignees update assignments" on public.project_assignments;
create policy "Editors and assignees update assignments" on public.project_assignments
  for update to authenticated using (
    assignee_id = (select auth.uid())
    or private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  ) with check (
    private.is_project_member(project_id)
  );
drop policy if exists "Owners delete assignments" on public.project_assignments;
create policy "Owners delete assignments" on public.project_assignments
  for delete to authenticated using (
    private.has_project_role(project_id, array['owner']::public.project_role[])
  );

-- 7. Structured approval workflows (production, creative, publishing sign-off)
create table if not exists public.project_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  stage text not null check (stage in ('production','creative','publishing')),
  title text not null check (char_length(trim(title)) between 1 and 160),
  status text not null default 'pending' check (status in ('pending','approved','changes_requested')),
  requested_by uuid references auth.users(id) on delete set null,
  approver_id uuid references auth.users(id) on delete set null,
  decision_note text not null default '' check (char_length(decision_note) <= 1000),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_approvals_project_idx on public.project_approvals(project_id, status, created_at desc);
alter table public.project_approvals enable row level security;
drop policy if exists "Project members read approvals" on public.project_approvals;
create policy "Project members read approvals" on public.project_approvals
  for select to authenticated using (private.is_project_member(project_id));
drop policy if exists "Editors request approvals" on public.project_approvals;
create policy "Editors request approvals" on public.project_approvals
  for insert to authenticated with check (
    requested_by = (select auth.uid())
    and private.has_project_role(project_id, array['owner','editor']::public.project_role[])
  );
drop policy if exists "Owners and approvers decide approvals" on public.project_approvals;
create policy "Owners and approvers decide approvals" on public.project_approvals
  for update to authenticated using (
    approver_id = (select auth.uid())
    or private.has_project_role(project_id, array['owner']::public.project_role[])
  ) with check (
    private.is_project_member(project_id)
  );

-- 8. Workspace governance audit log (immutable from client)
create table if not exists public.workspace_audit_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('settings','team','roles','security','billing')),
  event_type text not null check (char_length(event_type) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 240),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists workspace_audit_events_ws_idx on public.workspace_audit_events(workspace_id, created_at desc);
alter table public.workspace_audit_events enable row level security;
drop policy if exists "Workspace admins read audit events" on public.workspace_audit_events;
create policy "Workspace admins read audit events" on public.workspace_audit_events
  for select to authenticated using (private.is_workspace_admin(workspace_id));
revoke insert, update, delete on public.workspace_audit_events from anon, authenticated;

-- 9. Billing organisation & tax details (never stores payment credentials)
create table if not exists public.billing_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete set null,
  company_name text not null default '' check (char_length(company_name) <= 120),
  billing_email text not null default '' check (char_length(billing_email) <= 320),
  tax_id text not null default '' check (char_length(tax_id) <= 80),
  country_code text not null default 'ZA' check (char_length(country_code) between 2 and 3),
  address_line1 text not null default '' check (char_length(address_line1) <= 160),
  city text not null default '' check (char_length(city) <= 80),
  postal_code text not null default '' check (char_length(postal_code) <= 32),
  currency_preference text not null default 'USD' check (currency_preference in ('USD','ZAR')),
  monthly_alert_pct integer not null default 80 check (monthly_alert_pct between 10 and 100),
  storage_alert_pct integer not null default 85 check (storage_alert_pct between 10 and 100),
  updated_at timestamptz not null default now()
);
alter table public.billing_profiles enable row level security;
drop policy if exists "Users manage own billing profile" on public.billing_profiles;
create policy "Users manage own billing profile" on public.billing_profiles
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Attach updated_at triggers using existing private.set_updated_at()
drop trigger if exists workspaces_set_updated_at on public.workspaces;
create trigger workspaces_set_updated_at before update on public.workspaces
  for each row execute function private.set_updated_at();
drop trigger if exists workspace_custom_roles_set_updated_at on public.workspace_custom_roles;
create trigger workspace_custom_roles_set_updated_at before update on public.workspace_custom_roles
  for each row execute function private.set_updated_at();
drop trigger if exists workspace_members_set_updated_at on public.workspace_members;
create trigger workspace_members_set_updated_at before update on public.workspace_members
  for each row execute function private.set_updated_at();
drop trigger if exists workspace_settings_set_updated_at on public.workspace_settings;
create trigger workspace_settings_set_updated_at before update on public.workspace_settings
  for each row execute function private.set_updated_at();
drop trigger if exists user_settings_profiles_set_updated_at on public.user_settings_profiles;
create trigger user_settings_profiles_set_updated_at before update on public.user_settings_profiles
  for each row execute function private.set_updated_at();
drop trigger if exists project_assignments_set_updated_at on public.project_assignments;
create trigger project_assignments_set_updated_at before update on public.project_assignments
  for each row execute function private.set_updated_at();
drop trigger if exists project_approvals_set_updated_at on public.project_approvals;
create trigger project_approvals_set_updated_at before update on public.project_approvals
  for each row execute function private.set_updated_at();
drop trigger if exists billing_profiles_set_updated_at on public.billing_profiles;
create trigger billing_profiles_set_updated_at before update on public.billing_profiles
  for each row execute function private.set_updated_at();
