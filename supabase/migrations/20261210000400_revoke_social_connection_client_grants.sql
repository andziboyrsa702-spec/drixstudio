revoke all on table public.social_connections from anon, authenticated;
grant select, insert, update, delete on table public.social_connections to service_role;
