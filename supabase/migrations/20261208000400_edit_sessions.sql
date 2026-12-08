create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

create table public.edit_sessions (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null unique references public.projects(id) on delete cascade,
 timeline jsonb not null default '[]'::jsonb check(jsonb_typeof(timeline)='array'),
 updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.edit_sessions enable row level security;
create policy "Project members can read edit sessions" on public.edit_sessions
 for select to authenticated using(public.is_project_member(project_id));
create policy "Editors can create edit sessions" on public.edit_sessions
 for insert to authenticated with check(updated_by=(select auth.uid()) and public.has_project_role(project_id,array['owner','editor']::public.project_role[]));
create policy "Editors can update edit sessions" on public.edit_sessions
 for update to authenticated using(public.has_project_role(project_id,array['owner','editor']::public.project_role[]))
 with check(updated_by=(select auth.uid()) and public.has_project_role(project_id,array['owner','editor']::public.project_role[]));
create trigger edit_sessions_set_updated_at before update on public.edit_sessions
 for each row execute function public.set_updated_at();
