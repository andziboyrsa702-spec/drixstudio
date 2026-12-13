create table if not exists public.audio_monitor_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create table if not exists public.audio_monitor_members (
  room_id uuid not null references public.audio_monitor_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'musician' check (role in ('musician')),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create table if not exists public.audio_monitor_invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.audio_monitor_rooms(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid not null references auth.users(id),
  expires_at timestamptz not null,
  max_uses integer not null default 1 check (max_uses between 1 and 20),
  uses integer not null default 0 check (uses >= 0 and uses <= max_uses),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.audio_monitor_commands (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.audio_monitor_rooms(id) on delete cascade,
  target_user_id uuid not null references auth.users(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  command jsonb not null check (jsonb_typeof(command) = 'object'),
  acknowledged_at timestamptz,
  applied_at timestamptz,
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  created_at timestamptz not null default now()
);
create index if not exists audio_monitor_members_user_idx on public.audio_monitor_members(user_id, room_id);
create index if not exists audio_monitor_commands_target_idx on public.audio_monitor_commands(target_user_id, created_at desc);
alter table public.audio_monitor_rooms enable row level security;
alter table public.audio_monitor_members enable row level security;
alter table public.audio_monitor_invites enable row level security;
alter table public.audio_monitor_commands enable row level security;
grant select, insert, update, delete on public.audio_monitor_rooms to authenticated;
grant select on public.audio_monitor_members to authenticated;
grant select, insert, update, delete on public.audio_monitor_invites to authenticated;
grant select, insert on public.audio_monitor_commands to authenticated;
grant update (acknowledged_at, applied_at) on public.audio_monitor_commands to authenticated;
create policy "audio room owner and members can read room" on public.audio_monitor_rooms for select to authenticated
using (owner_id = (select auth.uid()) or exists (select 1 from public.audio_monitor_members m where m.room_id = id and m.user_id = (select auth.uid())));
create policy "authenticated users create own audio rooms" on public.audio_monitor_rooms for insert to authenticated
with check (owner_id = (select auth.uid()));
create policy "room owners update their audio rooms" on public.audio_monitor_rooms for update to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "room owners delete their audio rooms" on public.audio_monitor_rooms for delete to authenticated
using (owner_id = (select auth.uid()));
create policy "members see own membership and room owner sees roster" on public.audio_monitor_members for select to authenticated
using (user_id = (select auth.uid()) or exists (select 1 from public.audio_monitor_rooms r where r.id = room_id and r.owner_id = (select auth.uid())));
create policy "room owners manage invites" on public.audio_monitor_invites for all to authenticated
using (exists (select 1 from public.audio_monitor_rooms r where r.id = room_id and r.owner_id = (select auth.uid())))
with check (created_by = (select auth.uid()) and exists (select 1 from public.audio_monitor_rooms r where r.id = room_id and r.owner_id = (select auth.uid())));
create policy "room owners and targeted musician read monitor commands" on public.audio_monitor_commands for select to authenticated
using (target_user_id = (select auth.uid()) or exists (select 1 from public.audio_monitor_rooms r where r.id = room_id and r.owner_id = (select auth.uid())));
create policy "room owner sends monitor commands to members" on public.audio_monitor_commands for insert to authenticated
with check (created_by = (select auth.uid()) and exists (select 1 from public.audio_monitor_rooms r where r.id = room_id and r.owner_id = (select auth.uid())) and exists (select 1 from public.audio_monitor_members m where m.room_id = room_id and m.user_id = target_user_id));
create policy "musician acknowledges own monitor commands" on public.audio_monitor_commands for update to authenticated
using (target_user_id = (select auth.uid())) with check (target_user_id = (select auth.uid()));
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create or replace function private.join_audio_monitor_room(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_room uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_token is null or length(p_token) < 32 or length(p_token) > 256 then raise exception 'Invalid invite token'; end if;
  select i.room_id into v_room from public.audio_monitor_invites i join public.audio_monitor_rooms r on r.id = i.room_id
  where i.token_hash = encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
    and i.expires_at > now() and i.revoked_at is null and i.uses < i.max_uses and r.closed_at is null for update of i;
  if v_room is null then raise exception 'Invite is invalid, expired, revoked or already used'; end if;
  insert into public.audio_monitor_members(room_id, user_id, role) values (v_room, v_user, 'musician') on conflict (room_id, user_id) do nothing;
  update public.audio_monitor_invites set uses = uses + 1 where token_hash = encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');
  return v_room;
end;
$$;
revoke all on function private.join_audio_monitor_room(text) from public, anon;
grant execute on function private.join_audio_monitor_room(text) to authenticated;
drop policy if exists "audio monitor members receive private broadcasts" on realtime.messages;
create policy "audio monitor members receive private broadcasts" on realtime.messages for select to authenticated
using (realtime.topic() ~ '^audio-monitor:[0-9a-fA-F-]{36}$' and exists (select 1 from public.audio_monitor_rooms r where r.id = split_part(realtime.topic(), ':', 2)::uuid and (r.owner_id = (select auth.uid()) or exists (select 1 from public.audio_monitor_members m where m.room_id = r.id and m.user_id = (select auth.uid())))));
drop policy if exists "audio monitor members publish private broadcasts" on realtime.messages;
create policy "audio monitor members publish private broadcasts" on realtime.messages for insert to authenticated
with check (realtime.topic() ~ '^audio-monitor:[0-9a-fA-F-]{36}$' and exists (select 1 from public.audio_monitor_rooms r where r.id = split_part(realtime.topic(), ':', 2)::uuid and (r.owner_id = (select auth.uid()) or exists (select 1 from public.audio_monitor_members m where m.room_id = r.id and m.user_id = (select auth.uid())))));
