-- Refund a render reservation exactly once when a job becomes terminally unsuccessful.
create or replace function public.refund_terminal_render_usage()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.usage_reservation_id is not null then
    delete from public.usage_records where id = new.usage_reservation_id
      and project_id = new.project_id and metric = 'render_seconds';
  end if;
  return new;
end;
$$;
revoke all on function public.refund_terminal_render_usage() from public, anon, authenticated;
drop trigger if exists refund_terminal_render_usage on public.render_jobs;
create trigger refund_terminal_render_usage after update of status on public.render_jobs
for each row when (old.status is distinct from new.status and new.status in ('failed','cancelled'))
execute function public.refund_terminal_render_usage();
