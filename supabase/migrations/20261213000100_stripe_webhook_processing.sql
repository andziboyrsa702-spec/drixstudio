-- Verified Stripe webhook processing and monotonic subscription state.
alter table public.subscriptions
  add column if not exists stripe_event_created bigint not null default 0;

create unique index if not exists subscriptions_stripe_customer_unique
  on public.subscriptions(stripe_customer_id) where stripe_customer_id is not null;
create unique index if not exists subscriptions_stripe_subscription_unique
  on public.subscriptions(stripe_subscription_id) where stripe_subscription_id is not null;

create table if not exists public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  event_created bigint not null,
  status text not null default 'processing' check (status in ('processing','processed','failed')),
  attempts integer not null default 1 check (attempts > 0),
  locked_until timestamptz not null default (now() + interval '5 minutes'),
  processed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

alter table public.stripe_webhook_events enable row level security;
revoke all on table public.stripe_webhook_events from anon, authenticated;
grant all on table public.stripe_webhook_events to service_role;

create or replace function public.claim_stripe_webhook_event(
  p_event_id text,
  p_event_type text,
  p_event_created bigint
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed_event_id text;
begin
  insert into public.stripe_webhook_events(event_id, event_type, event_created, status, attempts, locked_until)
  values (p_event_id, p_event_type, p_event_created, 'processing', 1, now() + interval '5 minutes')
  on conflict (event_id) do update
    set status = 'processing',
        attempts = public.stripe_webhook_events.attempts + 1,
        locked_until = now() + interval '5 minutes',
        last_error = null
    where public.stripe_webhook_events.status <> 'processed'
      and (public.stripe_webhook_events.status <> 'processing'
        or public.stripe_webhook_events.locked_until < now())
  returning event_id into claimed_event_id;

  return claimed_event_id is not null;
end;
$$;

revoke all on function public.claim_stripe_webhook_event(text, text, bigint) from public, anon, authenticated;
grant execute on function public.claim_stripe_webhook_event(text, text, bigint) to service_role;

create or replace function public.apply_stripe_subscription_event(
  p_user_id uuid,
  p_plan_tier text,
  p_status text,
  p_customer_id text,
  p_subscription_id text,
  p_period_end timestamptz,
  p_event_created bigint
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed_rows integer;
begin
  if p_plan_tier not in ('creator', 'professional', 'studio')
     or p_status not in ('active', 'past_due', 'cancelled', 'trialing')
     or p_customer_id is null or p_subscription_id is null then
    raise exception 'Invalid verified subscription state';
  end if;

  insert into public.subscriptions(
    user_id, plan_tier, status, stripe_customer_id, stripe_subscription_id,
    current_period_end, stripe_event_created, updated_at
  ) values (
    p_user_id, p_plan_tier, p_status, p_customer_id, p_subscription_id,
    p_period_end, p_event_created, now()
  )
  on conflict (user_id) do update set
    plan_tier = case when excluded.status in ('past_due', 'cancelled') then 'starter' else excluded.plan_tier end,
    status = excluded.status,
    stripe_customer_id = excluded.stripe_customer_id,
    stripe_subscription_id = excluded.stripe_subscription_id,
    current_period_end = excluded.current_period_end,
    stripe_event_created = excluded.stripe_event_created,
    updated_at = now()
  where public.subscriptions.stripe_event_created <= excluded.stripe_event_created;

  get diagnostics changed_rows = row_count;
  return changed_rows > 0;
end;
$$;

revoke all on function public.apply_stripe_subscription_event(uuid, text, text, text, text, timestamptz, bigint) from public, anon, authenticated;
grant execute on function public.apply_stripe_subscription_event(uuid, text, text, text, text, timestamptz, bigint) to service_role;
