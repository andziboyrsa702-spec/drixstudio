-- Enforce the owning project's subscription storage allowance at the Storage RLS boundary.
create or replace function private.can_upload_project_media(
  target_project uuid,
  incoming_bytes bigint
) returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  project_owner uuid;
  plan_tier text;
  plan_status text;
  storage_limit bigint;
  used_bytes bigint;
begin
  if target_project is null or incoming_bytes is null or incoming_bytes <= 0 then
    return false;
  end if;

  select owner_id into project_owner
  from public.projects
  where id = target_project;

  if project_owner is null then
    return false;
  end if;

  select s.plan_tier, s.status into plan_tier, plan_status
  from public.subscriptions s
  where s.user_id = project_owner;

  if plan_status not in ('active','trialing') then
    plan_tier := 'starter';
  end if;

  storage_limit := case plan_tier
    when 'creator' then 107374182400
    when 'professional' then 536870912000
    when 'studio' then 2199023255552
    else 5368709120
  end;

  select coalesce(sum(
    case
      when o.metadata ->> 'size' ~ '^[0-9]+$' then (o.metadata ->> 'size')::bigint
      else 0
    end
  ), 0)::bigint
  into used_bytes
  from storage.objects o
  join public.projects p
    on case
      when (storage.foldername(o.name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      then p.id = ((storage.foldername(o.name))[1])::uuid
      else false
    end
  where o.bucket_id in ('project-media','project-exports')
    and p.owner_id = project_owner;

  return used_bytes + incoming_bytes <= storage_limit;
end;
$$;

revoke all on function private.can_upload_project_media(uuid, bigint) from public, anon;
grant execute on function private.can_upload_project_media(uuid, bigint) to authenticated;

alter policy "Editors can upload stored media" on storage.objects
with check (
  bucket_id = 'project-media'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      and metadata ->> 'size' ~ '^[0-9]+$'
    then
      private.has_project_role(((storage.foldername(name))[1])::uuid, array['owner','editor']::public.project_role[])
      and private.can_upload_project_media(((storage.foldername(name))[1])::uuid, (metadata ->> 'size')::bigint)
    else false
  end
);
