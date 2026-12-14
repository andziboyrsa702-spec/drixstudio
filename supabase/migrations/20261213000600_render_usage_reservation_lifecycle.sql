-- Link render-usage reservations to queued jobs so failed renders can refund usage.
alter table public.render_jobs
  add column if not exists usage_reservation_id uuid
  references public.usage_records(id) on delete set null;

create index if not exists render_jobs_usage_reservation_idx
  on public.render_jobs(usage_reservation_id)
  where usage_reservation_id is not null;
