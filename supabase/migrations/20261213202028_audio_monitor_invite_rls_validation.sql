create or replace function private.is_valid_audio_monitor_invite(p_invite_id uuid, p_room_id uuid, p_token_hash text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.audio_monitor_invites i where i.id = p_invite_id and i.room_id = p_room_id and i.token_hash = p_token_hash and i.expires_at > now() and i.revoked_at is null and i.uses <= i.max_uses);
$$;
revoke all on function private.is_valid_audio_monitor_invite(uuid, uuid, text) from public, anon;
grant execute on function private.is_valid_audio_monitor_invite(uuid, uuid, text) to authenticated;
drop policy if exists "musicians join audio rooms with a valid invite" on public.audio_monitor_members;
create policy "musicians join audio rooms with a valid invite" on public.audio_monitor_members for insert to authenticated
with check (user_id = (select auth.uid()) and role = 'musician' and private.is_valid_audio_monitor_invite(invite_id, room_id, invite_token_hash));
