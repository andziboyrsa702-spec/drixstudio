-- Recover jobs abandoned by a crashed worker and cap automatic retries.
alter table public.render_jobs
  add column attempt_count smallint not null default 0
  check (attempt_count between 0 and 3);

create or replace function public.claim_render_job(p_worker_id text)
returns setof public.render_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed public.render_jobs;
begin
  if p_worker_id is null or length(trim(p_worker_id)) = 0 or length(p_worker_id) > 200 then
    raise exception 'A valid worker identifier is required';
  end if;

  update public.render_jobs
  set status = 'failed',
      error_message = 'The render worker stopped responding after the retry limit.',
      finished_at = now(),
      updated_at = now()
  where status = 'running'
    and updated_at < now() - interval '3 hours'
    and attempt_count >= 3;

  select * into claimed
  from public.render_jobs
  where status = 'queued'
     or (status = 'running'
         and updated_at < now() - interval '3 hours'
         and attempt_count < 3)
  order by created_at asc
  limit 1
  for update skip locked;

  if not found then
    return;
  end if;

  update public.render_jobs
  set status = 'running',
      progress = 1,
      attempt_count = attempt_count + 1,
      worker_job_id = p_worker_id,
      started_at = now(),
      updated_at = now(),
      error_message = case
        when claimed.status = 'running' then 'An interrupted render is being retried.'
        else null
      end,
      finished_at = null
  where id = claimed.id
  returning * into claimed;

  return next claimed;
end;
$$;

revoke all on function public.claim_render_job(text) from public, anon, authenticated;
grant execute on function public.claim_render_job(text) to service_role;
