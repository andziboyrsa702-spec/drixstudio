-- Run against a disposable Supabase project with:
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/security_rls_verification.sql
-- This is a catalog-level deployment check. It does not replace authenticated
-- two-user behavioural tests against the live API.

do $$
declare
  table_name text;
  relation regclass;
  required_tables text[] := array[
    'profiles',
    'projects',
    'project_members',
    'media_assets',
    'edit_sessions',
    'render_jobs',
    'live_broadcast_events'
  ];
begin
  foreach table_name in array required_tables loop
    relation := to_regclass('public.' || table_name);
    if relation is null then
      raise exception 'Required public table public.% is missing', table_name;
    end if;

    if not exists (
      select 1 from pg_class c
      where c.oid = relation and c.relrowsecurity
    ) then
      raise exception 'RLS is not enabled on public.%', table_name;
    end if;

    if not exists (
      select 1 from pg_policies p
      where p.schemaname = 'public' and p.tablename = table_name
        and ('authenticated' = any(p.roles) or 'public' = any(p.roles))
    ) then
      raise exception 'No authenticated/public policy exists for public.%', table_name;
    end if;
  end loop;

  -- Service-role-backed social connections must not expose direct client
  -- policies. Admin API queries still require explicit user_id predicates.
  relation := to_regclass('public.social_connections');
  if relation is not null then
    if not exists (
      select 1 from pg_class c
      where c.oid = relation and c.relrowsecurity
    ) then
      raise exception 'RLS is not enabled on public.social_connections';
    end if;

    if exists (
      select 1 from pg_policies p
      where p.schemaname = 'public'
        and p.tablename = 'social_connections'
        and (
          'anon' = any(p.roles)
          or 'authenticated' = any(p.roles)
          or 'public' = any(p.roles)
        )
    ) then
      raise exception 'social_connections has a client-accessible RLS policy';
    end if;
  end if;
end
$$;

-- Ensure anonymous users cannot bypass RLS with table-level grants.
do $$
declare
  table_name text;
  relation regclass;
begin
  foreach table_name in array array[
    'profiles','projects','project_members','media_assets',
    'edit_sessions','render_jobs','live_broadcast_events'
  ] loop
    relation := to_regclass('public.' || table_name);
    if has_table_privilege('anon', relation, 'SELECT')
       or has_table_privilege('anon', relation, 'INSERT')
       or has_table_privilege('anon', relation, 'UPDATE')
       or has_table_privilege('anon', relation, 'DELETE') then
      raise exception 'anon has direct table privileges on public.%', table_name;
    end if;
  end loop;
end
$$;

select 'Supabase RLS catalog verification passed' as result;
