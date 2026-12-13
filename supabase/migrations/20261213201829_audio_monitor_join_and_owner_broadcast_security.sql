drop function if exists private.join_audio_monitor_room(text);
create or replace function public.join_audio_monitor_room(p_token text)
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
revoke all on function public.join_audio_monitor_room(text) from public, anon;
grant execute on function public.join_audio_monitor_room(text) to authenticated;
drop policy if exists "audio monitor members publish private broadcasts" on realtime.messages;
create policy "audio room owners publish private broadcasts" on realtime.messages for insert to authenticated
with check (realtime.topic() ~ '^audio-monitor:[0-9a-fA-F-]{36}$' and exists (select 1 from public.audio_monitor_rooms r where r.id = split_part(realtime.topic(), ':', 2)::uuid and r.owner_id = (select auth.uid())));
