-- DRIX STUDIO: Publishing Jobs, Scheduler, Thumbnail Studio & Professional Delivery Centre
-- Additive migration: preserves existing social_connections, render_jobs and media_assets data.

-- Extend allowed social platforms (adds twitch, linkedin, x)
alter table public.social_connections drop constraint if exists social_connections_platform_check;
alter table public.social_connections
  add constraint social_connections_platform_check
  check (platform in ('youtube','tiktok','instagram','facebook','twitch','linkedin','x'));

create table if not exists public.publishing_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  export_id uuid references public.render_jobs(id) on delete set null,
  platform text not null check (platform in ('youtube','tiktok','instagram','facebook','twitch','linkedin','x')),
  connection_account_id text,
  connection_account_name text,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 160),
  status text not null default 'draft'
    check (status in ('draft','scheduled','queued','uploading','processing','published','failed','cancelled','dead_letter')),
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  scheduled_for timestamptz,
  timezone text not null default 'UTC',
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  provider_post_id text,
  published_url text,
  provider_response jsonb not null default '{}'::jsonb check (jsonb_typeof(provider_response) = 'object'),
  error_code text,
  error_message text,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  max_attempts integer not null default 3 check (max_attempts between 1 and 10),
  next_retry_at timestamptz,
  locked_at timestamptz,
  locked_by text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, idempotency_key)
);

-- Compatibility when public.publishing_jobs already existed from 20261208001200_production_studio_schema.sql
alter table public.publishing_jobs add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.publishing_jobs add column if not exists export_id uuid references public.render_jobs(id) on delete set null;
alter table public.publishing_jobs add column if not exists connection_account_id text;
alter table public.publishing_jobs add column if not exists connection_account_name text;
alter table public.publishing_jobs add column if not exists idempotency_key text;
alter table public.publishing_jobs add column if not exists progress_percent integer not null default 0;
alter table public.publishing_jobs add column if not exists timezone text not null default 'UTC';
alter table public.publishing_jobs add column if not exists metadata jsonb not null default '{}'::jsonb;
alter table public.publishing_jobs add column if not exists provider_post_id text;
alter table public.publishing_jobs add column if not exists provider_response jsonb not null default '{}'::jsonb;
alter table public.publishing_jobs add column if not exists error_code text;
alter table public.publishing_jobs add column if not exists attempt_count integer not null default 0;
alter table public.publishing_jobs add column if not exists max_attempts integer not null default 3;
alter table public.publishing_jobs add column if not exists next_retry_at timestamptz;
alter table public.publishing_jobs add column if not exists locked_at timestamptz;
alter table public.publishing_jobs add column if not exists locked_by text;
alter table public.publishing_jobs add column if not exists published_at timestamptz;
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'publishing_jobs' and column_name = 'created_by'
  ) then
    execute 'update public.publishing_jobs set owner_id = created_by where owner_id is null';
  end if;
end $$;
create unique index if not exists publishing_jobs_owner_idempotency_uidx on public.publishing_jobs(owner_id, idempotency_key) where owner_id is not null and idempotency_key is not null;

create table if not exists public.publishing_thumbnails (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  export_id uuid references public.render_jobs(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  aspect_ratio text not null default '16:9' check (aspect_ratio in ('16:9','9:16','4:5','1:1')),
  data_url text,
  design_data jsonb not null default '{}'::jsonb check (jsonb_typeof(design_data) = 'object'),
  validated_for text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.delivery_packages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  client_name text not null default '',
  client_email text not null default '',
  version integer not null default 1 check (version > 0),
  status text not null default 'draft'
    check (status in ('draft','sent','in_review','changes_requested','approved','expired','revoked')),
  share_token_hash text unique,
  notes text not null default '',
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.delivery_package_items (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.delivery_packages(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('video','audio','subtitle','thumbnail','metadata','other')),
  label text not null check (char_length(label) between 1 and 140),
  version_label text not null default 'v1',
  filename text not null,
  bucket_id text not null default 'project-media',
  object_path text not null,
  mime_type text,
  size_bytes bigint,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.delivery_events (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.delivery_packages(id) on delete cascade,
  item_id uuid references public.delivery_package_items(id) on delete set null,
  event_type text not null check (event_type in ('viewed','downloaded','approved','changes_requested')),
  actor_note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists publishing_jobs_owner_created_idx
  on public.publishing_jobs(owner_id, created_at desc);
create index if not exists publishing_jobs_due_idx
  on public.publishing_jobs(status, scheduled_for) where status in ('scheduled','queued');
create index if not exists publishing_jobs_retry_idx
  on public.publishing_jobs(status, next_retry_at) where status = 'failed';
create index if not exists delivery_packages_owner_created_idx
  on public.delivery_packages(owner_id, created_at desc);
create index if not exists delivery_package_items_pkg_idx
  on public.delivery_package_items(package_id, sort_order);
create index if not exists delivery_events_pkg_idx
  on public.delivery_events(package_id, created_at desc);

alter table public.publishing_jobs enable row level security;
alter table public.publishing_thumbnails enable row level security;
alter table public.delivery_packages enable row level security;
alter table public.delivery_package_items enable row level security;
alter table public.delivery_events enable row level security;

create policy "Owners manage publishing jobs" on public.publishing_jobs
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners manage publishing thumbnails" on public.publishing_thumbnails
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners manage delivery packages" on public.delivery_packages
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners manage delivery package items" on public.delivery_package_items
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.delivery_packages dp where dp.id = package_id and dp.owner_id = (select auth.uid()))
  );

create policy "Owners read delivery events" on public.delivery_events
  for select to authenticated
  using (
    exists (select 1 from public.delivery_packages dp where dp.id = package_id and dp.owner_id = (select auth.uid()))
  );

-- Reuse existing updated_at helper trigger where present
drop trigger if exists set_publishing_jobs_updated_at on public.publishing_jobs;
create trigger set_publishing_jobs_updated_at before update on public.publishing_jobs
for each row execute function public.set_brand_library_updated_at();
drop trigger if exists set_publishing_thumbnails_updated_at on public.publishing_thumbnails;
create trigger set_publishing_thumbnails_updated_at before update on public.publishing_thumbnails
for each row execute function public.set_brand_library_updated_at();
drop trigger if exists set_delivery_packages_updated_at on public.delivery_packages;
create trigger set_delivery_packages_updated_at before update on public.delivery_packages
for each row execute function public.set_brand_library_updated_at();
