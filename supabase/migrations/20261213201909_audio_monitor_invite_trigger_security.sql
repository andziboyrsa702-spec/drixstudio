drop function if exists public.join_audio_monitor_room(text);
drop function if exists private.join_audio_monitor_room(text);
alter table public.audio_monitor_members add column if not exists invite_id uuid references public.audio_monitor_invites(id) on delete set null, add column if not exists invite_token_hash text;
create or replace function private.consume_audio_monitor_invite()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_room uuid;
begin
  if new.role <> 'musician' or new.user_id is distinct from auth.uid() then raise exception 'Only the signed-in musician can join using an invite'; end if;
  if new.invite_id is null or new.invite_token_hash is null then raise exception 'A valid monitor room invite is required'; end if;
  update public.audio_monitor_invites set uses = uses + 1
  where id = new.invite_id and room_id = new.room_id and token_hash = new.invite_token_hash
    and expires_at > now() and revoked_at is null and uses < max_uses
  returning room_id into v_room;
  if v_room is null then raise exception 'Invite is invalid, expired, revoked or already used'; end if;
  return new;
end;
$$;
revoke all on function private.consume_audio_monitor_invite() from public, anon, authenticated;
drop trigger if exists consume_audio_monitor_invite_before_member_insert on public.audio_monitor_members;
create trigger consume_audio_monitor_invite_before_member_insert before insert on public.audio_monitor_members for each row execute function private.consume_audio_monitor_invite();
grant insert on public.audio_monitor_members to authenticated;
drop policy if exists "musicians join audio rooms with a valid invite" on public.audio_monitor_members;
create policy "musicians join audio rooms with a valid invite" on public.audio_monitor_members for insert to authenticated
with check (user_id = (select auth.uid()) and role = 'musician' and invite_id is not null and invite_token_hash is not null and exists (select 1 from public.audio_monitor_invites i where i.id = invite_id and i.room_id = room_id and i.token_hash = invite_token_hash and i.expires_at > now() and i.revoked_at is null and i.uses <= i.max_uses));
