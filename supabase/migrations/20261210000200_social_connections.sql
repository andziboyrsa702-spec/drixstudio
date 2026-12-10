create table public.social_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('youtube','tiktok','instagram','facebook')),
  provider_account_id text not null,
  account_name text not null,
  token_ciphertext text not null,
  token_iv text not null,
  token_tag text not null,
  scopes text[] not null default '{}',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, platform, provider_account_id)
);

create index social_connections_user_platform_idx
  on public.social_connections(user_id, platform);

alter table public.social_connections enable row level security;
-- Intentionally no authenticated policies: token material is only accessible
-- through trusted server routes using the service-role client.

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.social_connections to service_role;
