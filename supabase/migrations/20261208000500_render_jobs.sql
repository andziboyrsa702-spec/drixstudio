create table public.render_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'queued'
    check (status in ('queued','running','succeeded','failed','cancelled')),
  input_timeline jsonb not null
    check (jsonb_typeof(input_timeline) = 'array'),
  output_bucket text not null default 'project-exports'
    check (output_bucket = 'project-exports'),
  output_path text,
  output_mime_type text,
  output_size_bytes bigint check (output_size_bytes is null or output_size_bytes >= 0),
  progress smallint not null default 0 check (progress between 0 and 100),
  error_message text,
  worker_job_id text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint render_jobs_output_consistency check (
    (status = 'succeeded' and output_path is not null and output_mime_type is not null)
    or status <> 'succeeded'
  )
);

create index render_jobs_project_created_idx
  on public.render_jobs(project_id, created_at desc);
create index render_jobs_queue_idx
  on public.render_jobs(status, created_at)
  where status = 'queued';

alter table public.render_jobs enable row level security;

create policy "Project members can read render jobs"
  on public.render_jobs for select to authenticated
  using (public.is_project_member(project_id));

create policy "Editors can enqueue render jobs"
  on public.render_jobs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'queued'
    and progress = 0
    and output_path is null
    and public.has_project_role(
      project_id,
      array['owner','editor']::public.project_role[]
    )
  );

-- Deliberately no authenticated UPDATE policy: only trusted server-side workers
-- using the service role may claim jobs or write progress/output metadata.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-exports', 'project-exports', false, 2147483648, array['video/mp4'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Project members can read exports"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'project-exports'
    and case
      when (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
      then public.is_project_member(((storage.foldername(name))[1])::uuid)
      else false
    end
  );
