-- DRIX STUDIO — Platform Administration, Campaigns, 7-Day Free Trial Engine,
-- Transactional Outbox Notifications, Feature Controls & Enterprise Security Audit.
-- Strictly additive migration. Reuses existing auth.users, subscriptions, user_notifications,
-- project_reviews and project_share_comments without duplicating billing or auth systems.

-- 1. Platform Administrator Registry (COMPLETELY SEPARATE from workspace/project roles)
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (
    role in (
      'platform_owner','security_admin','platform_admin',
      'campaign_manager','customer_support','finance_admin','read_only_auditor'
    )
  ),
  mfa_required boolean not null default true,
  granted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.platform_admins enable row level security;
revoke all on table public.platform_admins from anon, authenticated;
grant select on table public.platform_admins to authenticated;
drop policy if exists "Platform admins read own row" on public.platform_admins;
create policy "Platform admins read own row"
  on public.platform_admins for select to authenticated
  using (user_id = (select auth.uid()) and revoked_at is null);

create or replace function private.is_active_platform_admin(required_roles text[] default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins pa
    where pa.user_id = (select auth.uid())
      and pa.revoked_at is null
      and (required_roles is null or pa.role = any(required_roles))
  );
$$;
revoke all on function private.is_active_platform_admin(text[]) from public, anon;
grant execute on function private.is_active_platform_admin(text[]) to authenticated;

-- 2. Account Suspension Status (additive on separate table to avoid altering auth.users)
create table if not exists public.platform_account_controls (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active','suspended')),
  reason text not null default '' check (char_length(reason) <= 500),
  updated_by uuid references auth.users(id) on delete set null,
  suspended_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.platform_account_controls enable row level security;
revoke all on table public.platform_account_controls from anon, authenticated;
grant all on table public.platform_account_controls to service_role;

-- 3. Campaigns (7-day trials, custom trials, offers, discounts, announcements, launches, maintenance)
create table if not exists public.platform_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 140),
  description text not null default '' check (char_length(description) <= 1000),
  campaign_type text not null check (
    campaign_type in (
      'trial_7d','trial_custom','limited_offer','discount',
      'feature_announcement','product_launch','educational','maintenance','promo_offer'
    )
  ),
  status text not null default 'draft' check (
    status in ('draft','scheduled','active','paused','completed','cancelled')
  ),
  headline text not null check (char_length(trim(headline)) between 2 and 160),
  body text not null default '' check (char_length(body) <= 4000),
  image_url text not null default '' check (char_length(image_url) <= 500),
  cta_label text not null default 'View Offer' check (char_length(cta_label) <= 60),
  cta_href text not null default '/billing' check (char_length(cta_href) <= 240),
  target_audience text not null default 'all_free' check (
    target_audience in ('all_users','all_free','starter_only','specific_users','returning_users')
  ),
  target_user_ids uuid[] not null default '{}'::uuid[],
  trial_plan_tier text check (trial_plan_tier is null or trial_plan_tier in ('creator','professional','studio')),
  trial_duration_days integer not null default 7 check (trial_duration_days between 1 and 30),
  allow_repeat_activation boolean not null default false,
  max_activations integer check (max_activations is null or max_activations > 0),
  activation_count integer not null default 0 check (activation_count >= 0),
  requires_payment_method boolean not null default false,
  renewal_disclosure text not null default 'No automatic charge occurs when this trial ends.',
  display_frequency text not null default 'once_per_session' check (
    display_frequency in ('once','once_per_session','daily','always')
  ),
  delivery_method text not null default 'in_app_and_widget' check (
    delivery_method in ('in_app','widget','in_app_and_widget')
  ),
  timezone text not null default 'UTC' check (char_length(timezone) between 1 and 64),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index if not exists platform_campaigns_status_idx
  on public.platform_campaigns(status, starts_at, ends_at);

alter table public.platform_campaigns enable row level security;
revoke all on table public.platform_campaigns from anon, authenticated;
grant select on table public.platform_campaigns to authenticated;
grant all on table public.platform_campaigns to service_role;
drop policy if exists "Authenticated users read active campaigns" on public.platform_campaigns;
create policy "Authenticated users read active campaigns"
  on public.platform_campaigns for select to authenticated
  using (
    (status = 'active' and starts_at <= now() and (ends_at is null or ends_at > now()))
    or private.is_active_platform_admin(null)
  );

-- 4. Trial Activations (server-authoritative; prevents duplicate activation!)
create table if not exists public.trial_activations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.platform_campaigns(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_tier text not null check (plan_tier in ('creator','professional','studio')),
  status text not null default 'active' check (status in ('active','expired','cancelled','revoked','converted')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  converted_at timestamptz,
  cancelled_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, campaign_id)
);
create index if not exists trial_activations_user_status_idx
  on public.trial_activations(user_id, status, expires_at);

alter table public.trial_activations enable row level security;
revoke all on table public.trial_activations from anon, authenticated;
grant select on table public.trial_activations to authenticated;
grant all on table public.trial_activations to service_role;
drop policy if exists "Users read own trial activations" on public.trial_activations;
create policy "Users read own trial activations"
  on public.trial_activations for select to authenticated
  using (user_id = (select auth.uid()) or private.is_active_platform_admin(null));

-- 5. Campaign Impressions / Interactions (distinct from sent/delivered/activated!)
create table if not exists public.campaign_interactions (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.platform_campaigns(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  interaction_type text not null check (
    interaction_type in ('widget_impression','notification_open','cta_click','dismissed')
  ),
  created_at timestamptz not null default now()
);
create index if not exists campaign_interactions_campaign_idx
  on public.campaign_interactions(campaign_id, interaction_type, created_at desc);

alter table public.campaign_interactions enable row level security;
revoke all on table public.campaign_interactions from anon, authenticated;
grant insert on table public.campaign_interactions to authenticated;
grant select on table public.campaign_interactions to authenticated;
grant all on table public.campaign_interactions to service_role;
drop policy if exists "Users record own campaign interactions" on public.campaign_interactions;
create policy "Users record own campaign interactions"
  on public.campaign_interactions for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "Admins read campaign interactions" on public.campaign_interactions;
create policy "Admins read campaign interactions"
  on public.campaign_interactions for select to authenticated
  using (private.is_active_platform_admin(null));

-- 6. Extend existing user_notifications additively (NO duplicate notification table!)
alter table public.user_notifications
  add column if not exists campaign_id uuid references public.platform_campaigns(id) on delete set null,
  add column if not exists notification_type text not null default 'account' check (
    notification_type in (
      'promotional','product_announcement','security_alert','account',
      'billing','maintenance','feature_release','service_update'
    )
  ),
  add column if not exists idempotency_key text,
  add column if not exists dismissed_at timestamptz,
  add column if not exists expires_at timestamptz;

create unique index if not exists user_notifications_idempotency_unique
  on public.user_notifications(user_id, idempotency_key)
  where idempotency_key is not null;

-- 7. Transactional Outbox for reliable scheduled / idempotent notification delivery
create table if not exists public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.platform_campaigns(id) on delete set null,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  notification_type text not null check (
    notification_type in (
      'promotional','product_announcement','security_alert','account',
      'billing','maintenance','feature_release','service_update'
    )
  ),
  title text not null check (char_length(trim(title)) between 1 and 160),
  body text not null default '' check (char_length(body) <= 500),
  href text,
  idempotency_key text not null unique,
  scheduled_for timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','processing','delivered','failed','withdrawn')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notification_outbox_pending_idx
  on public.notification_outbox(status, scheduled_for)
  where status in ('pending','failed');

alter table public.notification_outbox enable row level security;
revoke all on table public.notification_outbox from anon, authenticated;
grant all on table public.notification_outbox to service_role;

-- 8. Persistent Platform Feature Flags
create table if not exists public.platform_feature_flags (
  key text primary key check (key ~ '^[a-z0-9_.-]{2,80}$'),
  label text not null check (char_length(trim(label)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 400),
  enabled boolean not null default false,
  rollout_pct integer not null default 100 check (rollout_pct between 0 and 100),
  min_plan_tier text check (min_plan_tier is null or min_plan_tier in ('starter','creator','professional','studio')),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.platform_feature_flags enable row level security;
revoke all on table public.platform_feature_flags from anon, authenticated;
grant select on table public.platform_feature_flags to authenticated;
grant all on table public.platform_feature_flags to service_role;
drop policy if exists "Authenticated users read feature flags" on public.platform_feature_flags;
create policy "Authenticated users read feature flags"
  on public.platform_feature_flags for select to authenticated
  using (true);

-- 9. Append-Only Security Events & Platform Administrator Audit Log
create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  event_type text not null check (char_length(event_type) between 2 and 80),
  severity text not null default 'info' check (severity in ('info','warning','high','critical')),
  actor_id uuid references auth.users(id) on delete set null,
  target_type text not null default '' check (char_length(target_type) <= 60),
  target_id text not null default '' check (char_length(target_id) <= 120),
  summary text not null check (char_length(summary) between 1 and 280),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists security_events_created_idx on public.security_events(created_at desc);
alter table public.security_events enable row level security;
revoke all on table public.security_events from anon, authenticated;
grant all on table public.security_events to service_role;

create table if not exists public.admin_audit_events (
  id bigint generated always as identity primary key,
  correlation_id uuid not null default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (char_length(actor_role) between 2 and 60),
  action text not null check (char_length(action) between 2 and 100),
  target_resource text not null check (char_length(target_resource) between 1 and 160),
  outcome text not null check (outcome in ('succeeded','denied','failed')),
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_events_created_idx on public.admin_audit_events(created_at desc);
alter table public.admin_audit_events enable row level security;
-- Append-only: NO client INSERT, UPDATE, or DELETE for anyone (including ordinary admins!)
revoke all on table public.admin_audit_events from anon, authenticated;
grant all on table public.admin_audit_events to service_role;

-- updated_at triggers
drop trigger if exists platform_admins_set_updated_at on public.platform_admins;
create trigger platform_admins_set_updated_at before update on public.platform_admins
  for each row execute function private.set_updated_at();
drop trigger if exists platform_campaigns_set_updated_at on public.platform_campaigns;
create trigger platform_campaigns_set_updated_at before update on public.platform_campaigns
  for each row execute function private.set_updated_at();
drop trigger if exists platform_feature_flags_set_updated_at on public.platform_feature_flags;
create trigger platform_feature_flags_set_updated_at before update on public.platform_feature_flags
  for each row execute function private.set_updated_at();
drop trigger if exists platform_account_controls_set_updated_at on public.platform_account_controls;
create trigger platform_account_controls_set_updated_at before update on public.platform_account_controls
  for each row execute function private.set_updated_at();
