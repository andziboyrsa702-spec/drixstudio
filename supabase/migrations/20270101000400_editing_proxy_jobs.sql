-- Background proxies use the existing leased render queue and private output bucket.
alter table public.render_jobs drop constraint if exists render_jobs_job_type_check;
alter table public.render_jobs add constraint render_jobs_job_type_check
 check (job_type in ('video','short','short_batch','podcast','proxy'));
create unique index if not exists render_jobs_active_proxy_source
 on public.render_jobs (project_id, (input_timeline->0->>'assetId'), (md5(input_timeline->0->>'sourcePath')))
 where job_type='proxy' and status in ('queued','running','succeeded');
