-- Trusted workers claim queued jobs atomically. The service-role key is the only
-- credential allowed to execute this SECURITY DEFINER function.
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

  select * into claimed
  from public.render_jobs
  where status = 'queued'
  order by created_at asc
  limit 1
  for update skip locked;

  if not found then
    return;
  end if;

  update public.render_jobs
  set status = 'running',
      progress = 1,
      worker_job_id = p_worker_id,
      started_at = now(),
      updated_at = now(),
      error_message = null
  where id = claimed.id
  returning * into claimed;

  return next claimed;
end;
$$;

revoke all on function public.claim_render_job(text) from public, anon, authenticated;
grant execute on function public.claim_render_job(text) to service_role;
