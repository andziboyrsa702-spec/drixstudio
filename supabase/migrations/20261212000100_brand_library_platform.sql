-- DRIX STUDIO: cloud Brand Library, version history, reusable graphics and approvals.
create table if not exists public.brand_kits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','in_review','approved','archived')),
  identity_data jsonb not null default '{}'::jsonb check (jsonb_typeof(identity_data) = 'object'),
  version integer not null default 1 check (version > 0),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_kit_versions (
  id uuid primary key default gen_random_uuid(),
  brand_kit_id uuid not null references public.brand_kits(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  version integer not null check (version > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  created_at timestamptz not null default now(),
  unique (brand_kit_id, version)
);

create table if not exists public.brand_graphic_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  brand_kit_id uuid references public.brand_kits(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null default 'General' check (char_length(category) between 1 and 40),
  template_data jsonb not null check (jsonb_typeof(template_data) = 'object'),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists brand_kits_owner_updated_idx
  on public.brand_kits(owner_id, updated_at desc);
create index if not exists brand_kit_versions_owner_created_idx
  on public.brand_kit_versions(owner_id, created_at desc);
create index if not exists brand_graphic_templates_owner_updated_idx
  on public.brand_graphic_templates(owner_id, updated_at desc);
create index if not exists brand_graphic_templates_kit_idx
  on public.brand_graphic_templates(brand_kit_id) where brand_kit_id is not null;

alter table public.brand_kits enable row level security;
alter table public.brand_kit_versions enable row level security;
alter table public.brand_graphic_templates enable row level security;

create policy "Owners read brand kits" on public.brand_kits
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners create brand kits" on public.brand_kits
  for insert to authenticated with check (
    owner_id = (select auth.uid())
    and (project_id is null or private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  );
create policy "Owners update brand kits" on public.brand_kits
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (project_id is null or private.has_project_role(project_id, array['owner','editor']::public.project_role[]))
  );
create policy "Owners delete brand kits" on public.brand_kits
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "Owners read brand kit versions" on public.brand_kit_versions
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners create brand kit versions" on public.brand_kit_versions
  for insert to authenticated with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.brand_kits bk where bk.id = brand_kit_id and bk.owner_id = (select auth.uid()))
  );

create policy "Owners manage graphic templates" on public.brand_graphic_templates
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (brand_kit_id is null or exists (
      select 1 from public.brand_kits bk where bk.id = brand_kit_id and bk.owner_id = (select auth.uid())
    ))
  );

create or replace function public.set_brand_library_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

drop trigger if exists set_brand_kits_updated_at on public.brand_kits;
create trigger set_brand_kits_updated_at before update on public.brand_kits
for each row execute function public.set_brand_library_updated_at();
drop trigger if exists set_brand_graphic_templates_updated_at on public.brand_graphic_templates;
create trigger set_brand_graphic_templates_updated_at before update on public.brand_graphic_templates
for each row execute function public.set_brand_library_updated_at();

-- Snapshot the previous identity on each version increment. The client increments
-- version only after a successful explicit save; failed writes never advance it.
create or replace function public.snapshot_brand_kit_version()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.version > old.version then
    insert into public.brand_kit_versions (brand_kit_id, owner_id, version, snapshot)
    values (old.id, old.owner_id, old.version, old.identity_data)
    on conflict (brand_kit_id, version) do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists snapshot_brand_kit_version on public.brand_kits;
create trigger snapshot_brand_kit_version before update on public.brand_kits
for each row execute function public.snapshot_brand_kit_version();
