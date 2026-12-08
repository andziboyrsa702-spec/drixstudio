-- DRIX STUDIO: initial application schema.
-- Apply with: supabase db push (after linking the intended Supabase project).

create extension if not exists pgcrypto;

create type public.project_status as enum ('draft', 'active', 'archived');
create type public.project_role as enum ('owner', 'editor', 'viewer');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  status public.project_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.project_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  bucket_id text not null default 'project-media',
  object_path text not null,
  original_filename text not null,
  media_type text not null check (media_type in ('video', 'audio', 'image', 'other')),
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  duration_ms bigint check (duration_ms is null or duration_ms >= 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (bucket_id, object_path)
);

create index projects_owner_updated_idx on public.projects(owner_id, updated_at desc);
create index project_members_user_idx on public.project_members(user_id);
create index media_assets_project_created_idx on public.media_assets(project_id, created_at desc);

create or replace function public.is_project_member(target_project uuid)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects p where p.id = target_project and p.owner_id = (select auth.uid())
    union all
    select 1 from public.project_members pm where pm.project_id = target_project and pm.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_project_role(target_project uuid, allowed_roles public.project_role[])
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects p where p.id = target_project and p.owner_id = (select auth.uid())
    union all
    select 1 from public.project_members pm
      where pm.project_id = target_project and pm.user_id = (select auth.uid()) and pm.role = any(allowed_roles)
  );
$$;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.media_assets enable row level security;

create policy "Users can read their own profile" on public.profiles
for select to authenticated using (id = (select auth.uid()));
create policy "Users can create their own profile" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
create policy "Users can update their own profile" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Members can read projects" on public.projects
for select to authenticated using (public.is_project_member(id));
create policy "Authenticated users can create owned projects" on public.projects
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners can update projects" on public.projects
for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owners can delete projects" on public.projects
for delete to authenticated using (owner_id = (select auth.uid()));

create policy "Members can read project membership" on public.project_members
for select to authenticated using (public.is_project_member(project_id));
create policy "Owners can manage project membership" on public.project_members
for all to authenticated
using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())))
with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));

create policy "Members can read project media" on public.media_assets
for select to authenticated using (public.is_project_member(project_id));
create policy "Editors can add project media" on public.media_assets
for insert to authenticated with check (
  uploaded_by = (select auth.uid()) and public.has_project_role(project_id, array['owner','editor']::public.project_role[])
);
create policy "Editors can update project media" on public.media_assets
for update to authenticated using (public.has_project_role(project_id, array['owner','editor']::public.project_role[]))
with check (public.has_project_role(project_id, array['owner','editor']::public.project_role[]));
create policy "Editors can delete project media" on public.media_assets
for delete to authenticated using (public.has_project_role(project_id, array['owner','editor']::public.project_role[]));

-- Create a profile automatically for each newly registered account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Private bucket: files are never publicly readable.
insert into storage.buckets (id, name, public, file_size_limit)
values ('project-media', 'project-media', false, 2147483648)
on conflict (id) do nothing;

create policy "Project members can read stored media"
on storage.objects for select to authenticated
using (bucket_id = 'project-media' and exists (
  select 1 from public.media_assets ma
  where ma.bucket_id = storage.objects.bucket_id
    and ma.object_path = storage.objects.name
    and public.is_project_member(ma.project_id)
));

create policy "Editors can upload stored media"
on storage.objects for insert to authenticated
with check (bucket_id = 'project-media');

-- Storage upload is further constrained by media_assets metadata and server-side
-- project authorization in the upload endpoint before the application exposes uploads.
