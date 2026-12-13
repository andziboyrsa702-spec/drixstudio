create or replace function private.consume_audio_monitor_invite()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_room uuid;
begin
  if new.role <> 'musician' or new.user_id is distinct from auth.uid() then raise exception 'Only the signed-in musician can join using an invite'; end if;
  if new.invite_id is null or new.invite_token_hash is null then raise exception 'A valid monitor room invite is required'; end if;
  update public.audio_monitor_invites i set uses = i.uses + 1
  from public.audio_monitor_rooms r
  where i.id = new.invite_id and i.room_id = new.room_id and r.id = i.room_id and r.closed_at is null
    and i.token_hash = new.invite_token_hash and i.expires_at > now() and i.revoked_at is null and i.uses < i.max_uses
  returning i.room_id into v_room;
  if v_room is null then raise exception 'Invite is invalid, expired, revoked, exhausted or room is closed'; end if;
  return new;
end;
$$;
create or replace function private.is_valid_audio_monitor_invite(p_invite_id uuid, p_room_id uuid, p_token_hash text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.audio_monitor_invites i join public.audio_monitor_rooms r on r.id = i.room_id
    where i.id = p_invite_id and i.room_id = p_room_id and r.closed_at is null
      and i.token_hash = p_token_hash and i.expires_at > now() and i.revoked_at is null and i.uses <= i.max_uses);
$$;
drop policy if exists "audio monitor members receive private broadcasts" on realtime.messages;
drop policy if exists "audio room owners publish private broadcasts" on realtime.messages;
create policy "audio monitor members receive private broadcasts" on realtime.messages for select to authenticated
using (realtime.topic() ~ '^audio-monitor:[0-9a-fA-F-]{36}$' and exists (
  select 1 from public.audio_monitor_rooms r where r.id = split_part(realtime.topic(), ':', 2)::uuid and r.closed_at is null
  and (r.owner_id = (select auth.uid()) or exists (select 1 from public.audio_monitor_members m where m.room_id = r.id and m.user_id = (select auth.uid())))
));
create policy "audio room owners publish private broadcasts" on realtime.messages for insert to authenticated
with check (realtime.topic() ~ '^audio-monitor:[0-9a-fA-F-]{36}$' and exists (
  select 1 from public.audio_monitor_rooms r where r.id = split_part(realtime.topic(), ':', 2)::uuid and r.owner_id = (select auth.uid()) and r.closed_at is null
));
drop policy if exists "room owner sends monitor commands to members" on public.audio_monitor_commands;
create policy "room owner sends monitor commands to members" on public.audio_monitor_commands for insert to authenticated
with check (created_by = (select auth.uid())
  and exists (select 1 from public.audio_monitor_rooms r where r.id = room_id and r.owner_id = (select auth.uid()) and r.closed_at is null)
  and exists (select 1 from public.audio_monitor_members m where m.room_id = room_id and m.user_id = target_user_id));
