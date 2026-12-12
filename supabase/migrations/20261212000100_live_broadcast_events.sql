create table if not exists public.live_broadcast_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 5000),
  event_type text not null check (event_type in ('news', 'sports', 'concert', 'community', 'corporate', 'other')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text not null default 'UTC' check (char_length(timezone) between 1 and 80),
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'cancelled')),
  destinations jsonb not null default '[]'::jsonb
    check (jsonb_typeof(destinations) = 'array' and jsonb_array_length(destinations) <= 6),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint live_broadcast_events_end_after_start check (ends_at is null or ends_at > starts_at)
);

create index if not exists live_broadcast_events_user_start_idx
  on public.live_broadcast_events (user_id, starts_at asc);

create index if not exists live_broadcast_events_user_status_idx
  on public.live_broadcast_events (user_id, status, starts_at asc);

alter table public.live_broadcast_events enable row level security;

create policy "Users can view their own live events"
  on public.live_broadcast_events for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own live events"
  on public.live_broadcast_events for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own live events"
  on public.live_broadcast_events for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own live events"
  on public.live_broadcast_events for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.live_broadcast_events to authenticated;
revoke all on public.live_broadcast_events from anon;
