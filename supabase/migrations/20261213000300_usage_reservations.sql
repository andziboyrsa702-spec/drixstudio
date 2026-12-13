-- Atomic monthly render-usage reservation for authenticated server routes.
create or replace function public.reserve_user_usage(
  p_user_id uuid,
  p_project_id uuid,
  p_metric text,
  p_quantity bigint,
  p_monthly_limit bigint
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_usage bigint;
  reserved_id uuid;
  month_start timestamptz;
begin
  if p_user_id is null or p_project_id is null
     or p_metric not in ('render_seconds','transcription_seconds','storage_bytes','short_generated')
     or p_quantity <= 0 or p_monthly_limit < 0 then
    raise exception 'Invalid usage reservation';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_user_id::text), hashtext(p_metric));
  month_start := date_trunc('month', now() at time zone 'utc') at time zone 'utc';

  select coalesce(sum(quantity), 0)::bigint
    into current_usage
    from public.usage_records
    where user_id = p_user_id
      and metric = p_metric
      and created_at >= month_start;

  if current_usage + p_quantity > p_monthly_limit then
    return null;
  end if;

  insert into public.usage_records(user_id, project_id, metric, quantity)
  values (p_user_id, p_project_id, p_metric, p_quantity)
  returning id into reserved_id;

  return reserved_id;
end;
$$;

revoke all on function public.reserve_user_usage(uuid, uuid, text, bigint, bigint) from public, anon, authenticated;
grant execute on function public.reserve_user_usage(uuid, uuid, text, bigint, bigint) to service_role;
