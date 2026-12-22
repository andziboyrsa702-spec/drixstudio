-- DRIX STUDIO: Brand Intelligence, Brand Guardian AI, Smart Asset Library & Living Brand Book
-- Additive migration: preserves all existing brand_kits, brand_kit_versions, brand_graphic_templates and media_assets data.

create table if not exists public.brand_collections (
  id uuid primary key default gen_random_uuid(),
  brand_kit_id uuid not null references public.brand_kits(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (brand_kit_id, name)
);

create table if not exists public.brand_asset_profiles (
  asset_id uuid primary key references public.media_assets(id) on delete cascade,
  brand_kit_id uuid references public.brand_kits(id) on delete set null,
  collection_id uuid references public.brand_collections(id) on delete set null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  classification text not null default 'logo'
    check (classification in ('logo','icon','photo','graphic','pattern','texture','mockup','document','other')),
  role text not null default 'logo'
    check (role in ('logo','primary','secondary','reverse','monochrome','icon','pattern','background','packaging','merch','other')),
  tags text[] not null default '{}',
  sha256 text,
  phash text,
  width integer check (width is null or width >= 0),
  height integer check (height is null or height >= 0),
  has_alpha boolean,
  version_group_id uuid,
  version_number integer not null default 1 check (version_number > 0),
  approval_status text not null default 'draft'
    check (approval_status in ('draft','in_review','approved','archived')),
  usage_count integer not null default 0 check (usage_count >= 0),
  last_used_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_asset_usage_events (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.media_assets(id) on delete cascade,
  brand_kit_id uuid references public.brand_kits(id) on delete set null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  surface text not null check (surface in ('live','graphics','podcast','shorts','brand_book','export','guardian')),
  reference_id text,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.brand_guardian_audits (
  id uuid primary key default gen_random_uuid(),
  brand_kit_id uuid not null references public.brand_kits(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  asset_id uuid references public.media_assets(id) on delete set null,
  creative_name text not null check (char_length(creative_name) between 1 and 160),
  creative_type text not null default 'poster'
    check (creative_type in ('poster','ad','thumbnail','social','presentation','other')),
  overall_score integer not null check (overall_score between 0 and 100),
  pillar_scores jsonb not null default '{}'::jsonb check (jsonb_typeof(pillar_scores) = 'object'),
  findings jsonb not null default '[]'::jsonb check (jsonb_typeof(findings) = 'array'),
  corrections jsonb not null default '[]'::jsonb check (jsonb_typeof(corrections) = 'array'),
  measured_metrics jsonb not null default '{}'::jsonb check (jsonb_typeof(measured_metrics) = 'object'),
  provider_meta jsonb not null default '{}'::jsonb check (jsonb_typeof(provider_meta) = 'object'),
  created_at timestamptz not null default now()
);

create table if not exists public.brand_book_publications (
  id uuid primary key default gen_random_uuid(),
  brand_kit_id uuid not null references public.brand_kits(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  share_token_hash text not null unique,
  title text not null check (char_length(title) between 1 and 140),
  version integer not null default 1 check (version > 0),
  include_draft boolean not null default false,
  snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(snapshot) = 'object'),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists brand_collections_kit_idx
  on public.brand_collections(brand_kit_id, sort_order);
create index if not exists brand_asset_profiles_kit_idx
  on public.brand_asset_profiles(brand_kit_id);
create index if not exists brand_asset_profiles_sha256_idx
  on public.brand_asset_profiles(brand_kit_id, sha256) where sha256 is not null;
create index if not exists brand_asset_usage_asset_idx
  on public.brand_asset_usage_events(asset_id, created_at desc);
create index if not exists brand_guardian_audits_kit_idx
  on public.brand_guardian_audits(brand_kit_id, created_at desc);
create index if not exists brand_book_publications_kit_idx
  on public.brand_book_publications(brand_kit_id, created_at desc);

alter table public.brand_collections enable row level security;
alter table public.brand_asset_profiles enable row level security;
alter table public.brand_asset_usage_events enable row level security;
alter table public.brand_guardian_audits enable row level security;
alter table public.brand_book_publications enable row level security;

create policy "Owners manage brand collections" on public.brand_collections
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.brand_kits bk where bk.id = brand_kit_id and bk.owner_id = (select auth.uid()))
  );

create policy "Owners manage brand asset profiles" on public.brand_asset_profiles
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.media_assets ma where ma.id = asset_id)
  );

create policy "Owners manage brand asset usage events" on public.brand_asset_usage_events
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners manage brand guardian audits" on public.brand_guardian_audits
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.brand_kits bk where bk.id = brand_kit_id and bk.owner_id = (select auth.uid()))
  );

create policy "Owners manage brand book publications" on public.brand_book_publications
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.brand_kits bk where bk.id = brand_kit_id and bk.owner_id = (select auth.uid()))
  );

-- Allow project team members (owner/editor/viewer) to read shared brand kits cleanly.
drop policy if exists "Project members read shared brand kits" on public.brand_kits;
create policy "Project members read shared brand kits" on public.brand_kits
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (
      project_id is not null
      and private.has_project_role(project_id, array['owner','editor','viewer']::public.project_role[])
    )
  );

drop trigger if exists set_brand_asset_profiles_updated_at on public.brand_asset_profiles;
create trigger set_brand_asset_profiles_updated_at before update on public.brand_asset_profiles
for each row execute function public.set_brand_library_updated_at();
