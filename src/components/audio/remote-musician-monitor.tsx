"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

type Room = { id: string; name: string; owner_id: string };
type Member = { user_id: string; joined_at: string };
export type RemoteMonitorMix = { gainDb: number; pan: number; muted: boolean };
type Props = { onLocalMix: (mix: RemoteMonitorMix) => void };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const toHex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
async function hashSecret(secret: string) {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)));
}

export function RemoteMusicianMonitor({ onLocalMix }: Props) {
  const [userId, setUserId] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [targetUserId, setTargetUserId] = useState("");
  const [roomName, setRoomName] = useState("Main rehearsal");
  const [inviteToken, setInviteToken] = useState("");
  const [joinToken, setJoinToken] = useState("");
  const [gainDb, setGainDb] = useState(0);
  const [pan, setPan] = useState(0);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState("Sign in to create or join a remote monitor room.");
  const [realtimeStatus, setRealtimeStatus] = useState("offline");
  const channelRef = useRef<RealtimeChannel | null>(null);
  const supabase = useMemo(() => {
    try { return createClient(); } catch { return null; }
  }, []);
  const selectedRoom = rooms.find(room => room.id === selectedRoomId);
  const isOwner = !!selectedRoom && selectedRoom.owner_id === userId;

  const loadRooms = useCallback(async (id: string) => {
    if (!supabase) return;
    const own = await supabase.from("audio_monitor_rooms").select("id,name,owner_id").eq("owner_id", id).is("closed_at", null);
    if (own.error) { setStatus(own.error.message); return; }
    const memberships = await supabase.from("audio_monitor_members").select("room_id").eq("user_id", id);
    if (memberships.error) { setStatus(memberships.error.message); return; }
    const memberIds = (memberships.data || []).map(row => row.room_id);
    const joined = memberIds.length ? await supabase.from("audio_monitor_rooms").select("id,name,owner_id").in("id", memberIds).is("closed_at", null) : { data: [], error: null };
    if (joined.error) { setStatus(joined.error.message); return; }
    const combined = [...(own.data || []), ...(joined.data || [])] as Room[];
    const unique = Array.from(new Map(combined.map(room => [room.id, room])).values());
    setRooms(unique);
    setSelectedRoomId(current => current && unique.some(room => room.id === current) ? current : unique[0]?.id || "");
    setStatus(unique.length ? "Remote monitor rooms loaded." : "Create a room or join using a host invitation.");
  }, [supabase]);

  useEffect(() => {
    if (!supabase) { setStatus("DRIX STUDIO Cloud sync is not configured in this build."); return; }
    let alive = true;
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!alive) return;
      if (error || !data.user) { setStatus("Sign in to DRIX Studio to use remote musician monitoring."); return; }
      setUserId(data.user.id);
      void loadRooms(data.user.id);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      const id = session?.user.id || "";
      setUserId(id);
      if (id) void loadRooms(id);
      else { setRooms([]); setSelectedRoomId(""); setStatus("Sign in to use remote musician monitoring."); }
    });
    return () => { alive = false; authListener.subscription.unsubscribe(); };
  }, [supabase, loadRooms]);

  useEffect(() => {
    if (!supabase || !selectedRoomId || !userId) return;
    let alive = true;
    const room = rooms.find(item => item.id === selectedRoomId);
    if (room?.owner_id === userId) {
      void supabase.from("audio_monitor_members").select("user_id,joined_at").eq("room_id", selectedRoomId)
        .then(({ data, error }) => { if (alive) { if (error) setStatus(error.message); else setMembers((data || []) as Member[]); } });
    } else {
      setMembers([]);
    }
    const channel = supabase.channel(`audio-monitor:${selectedRoomId}`, { config: { private: true } })
      .on("broadcast", { event: "monitor_command" }, async ({ payload }) => {
        if (!alive || !payload || payload.targetUserId !== userId || !payload.command) return;
        const command = payload.command as RemoteMonitorMix;
        if (!Number.isFinite(command.gainDb) || !Number.isFinite(command.pan)) return;
        onLocalMix({ gainDb: Math.max(-24, Math.min(6, command.gainDb)), pan: Math.max(-1, Math.min(1, command.pan)), muted: Boolean(command.muted) });
        setStatus("Host monitor settings received and applied to this device's local monitor output.");
        if (typeof payload.commandId === "string") {
          await supabase.from("audio_monitor_commands").update({ acknowledged_at: new Date().toISOString(), applied_at: new Date().toISOString() }).eq("id", payload.commandId);
        }
      })
      .subscribe((state) => { if (alive) setRealtimeStatus(state.toLowerCase()); });
    channelRef.current = channel;
    if (room && room.owner_id !== userId) {
      void supabase.from("audio_monitor_commands").select("id,command").eq("room_id", selectedRoomId)
        .eq("target_user_id", userId).is("acknowledged_at", null).gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }).limit(1)
        .then(async ({ data }) => {
          if (!alive || !data?.[0]) return;
          const row = data[0];
          const command = row.command as RemoteMonitorMix;
          if (!Number.isFinite(command.gainDb) || !Number.isFinite(command.pan)) return;
          onLocalMix({ gainDb: Math.max(-24, Math.min(6, command.gainDb)), pan: Math.max(-1, Math.min(1, command.pan)), muted: Boolean(command.muted) });
          await supabase.from("audio_monitor_commands").update({ acknowledged_at: new Date().toISOString(), applied_at: new Date().toISOString() }).eq("id", row.id);
          setStatus("Latest pending host monitor settings restored.");
        });
    }
    return () => { alive = false; channelRef.current = null; void supabase.removeChannel(channel); };
  }, [supabase, selectedRoomId, userId, rooms, onLocalMix]);

  const createRoom = async () => {
    if (!supabase || !userId) return;
    const name = roomName.trim();
    if (!name) { setStatus("Enter a room name."); return; }
    setStatus("Creating secure monitor room…");
    const { data: room, error } = await supabase.from("audio_monitor_rooms").insert({ owner_id: userId, name }).select("id,name,owner_id").single();
    if (error || !room) { setStatus(error?.message || "Room creation failed."); return; }
    const inviteId = crypto.randomUUID();
    const random = new Uint8Array(32); crypto.getRandomValues(random);
    const secret = toHex(random.buffer);
    const tokenHash = await hashSecret(secret);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const invite = await supabase.from("audio_monitor_invites").insert({
      id: inviteId, room_id: room.id, token_hash: tokenHash, created_by: userId,
      expires_at: expiresAt, max_uses: 8
    });
    if (invite.error) { setStatus(`Room created, but invite creation failed: ${invite.error.message}`); return; }
    const token = `${room.id}.${inviteId}.${secret}`;
    setInviteToken(token);
    setRooms(current => [...current.filter(item => item.id !== room.id), room as Room]);
    setSelectedRoomId(room.id);
    setStatus("Room created. Share this one-time secret invite securely; it expires in 24 hours and allows up to eight joins.");
  };

  const joinRoom = async () => {
    if (!supabase || !userId) return;
    const parts = joinToken.trim().split(".");
    if (parts.length !== 3 || !uuidPattern.test(parts[0]) || !uuidPattern.test(parts[1]) || !/^[0-9a-f]{64}$/i.test(parts[2])) {
      setStatus("Invite format is invalid."); return;
    }
    const [roomId, inviteId, secret] = parts;
    const existing = await supabase.from("audio_monitor_members").select("room_id").eq("room_id", roomId).eq("user_id", userId).maybeSingle();
    if (existing.error) { setStatus(existing.error.message); return; }
    if (!existing.data) {
      const tokenHash = await hashSecret(secret);
      const result = await supabase.from("audio_monitor_members").insert({
        room_id: roomId, user_id: userId, role: "musician", invite_id: inviteId, invite_token_hash: tokenHash
      });
      if (result.error) { setStatus(result.error.message); return; }
    }
    setJoinToken("");
    await loadRooms(userId);
    setSelectedRoomId(roomId);
    setStatus("Joined the monitor room. Your local monitor output can now receive host-approved mix settings.");
  };

  const sendMix = async () => {
    if (!supabase || !selectedRoom || !isOwner || !targetUserId || !channelRef.current) return;
    const command: RemoteMonitorMix = { gainDb, pan, muted };
    const saved = await supabase.from("audio_monitor_commands").insert({
      room_id: selectedRoom.id, target_user_id: targetUserId, created_by: userId, command
    }).select("id").single();
    if (saved.error || !saved.data) { setStatus(saved.error?.message || "Could not save monitor command."); return; }
    const result = await channelRef.current.send({
      type: "broadcast", event: "monitor_command",
      payload: { targetUserId, commandId: saved.data.id, command }
    });
    setStatus(result === "ok" ? "Monitor settings sent to the selected musician." : "Command saved for the musician to receive on reconnect; live delivery was not confirmed.");
  };

  const closeRoom = async () => {
    if (!supabase || !selectedRoom || !isOwner) return;
    const { error } = await supabase.from("audio_monitor_rooms").update({ closed_at: new Date().toISOString() }).eq("id", selectedRoom.id);
    if (error) { setStatus(error.message); return; }
    setRooms(current => current.filter(room => room.id !== selectedRoom.id));
    setSelectedRoomId("");
    setInviteToken("");
    setStatus("Monitor room closed.");
  };

  return <section className="mt-4 space-y-3 rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-4" aria-label="Remote musician monitor control">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="text-[12px] font-semibold tracking-wide text-[#f5f5f7]">DRIX REMOTE MONITOR CONTROL</h3><p className="mt-1 text-[10px] text-[#a1a1aa]">Private, authenticated musician rooms · host-approved personal monitor settings</p></div>
      <span className="rounded border border-white/[0.11] px-2 py-1 text-[9px] text-[#a1a1aa]">REALTIME · {realtimeStatus.toUpperCase()}</span>
    </div>
    {!userId ? <p className="text-[10px] text-[#a1a1aa]">{status}</p> : <>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="space-y-2 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-3">
          <label className="block text-[9px] text-[#a1a1aa]">Create room name<input value={roomName} onChange={event => setRoomName(event.target.value)} maxLength={100} className="mt-1 w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[10px] text-white"/></label>
          <button type="button" onClick={() => void createRoom()} className="rounded border border-white/[0.16] bg-white/[0.05] px-3 py-2 text-[10px] text-white">Create room + invite</button>
          {inviteToken && <div className="space-y-1"><p className="text-[9px] text-[#ffd60a]">Copy this invite now. It is shown only in this session.</p><div className="break-all rounded bg-[rgba(18,18,24,0.58)] p-2 font-mono text-[9px] text-[#f5f5f7]">{inviteToken}</div><button type="button" onClick={() => void navigator.clipboard.writeText(inviteToken).then(() => setStatus("Invite copied."), () => setStatus("Clipboard unavailable; copy the displayed invite manually."))} className="rounded border border-white/[0.11] px-2 py-1 text-[9px] text-[#f5f5f7]">Copy invite</button></div>}
        </div>
        <div className="space-y-2 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-3">
          <label className="block text-[9px] text-[#a1a1aa]">Join using host invite<input value={joinToken} onChange={event => setJoinToken(event.target.value)} placeholder="room-id.invite-id.secret" className="mt-1 w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 font-mono text-[9px] text-white"/></label>
          <button type="button" onClick={() => void joinRoom()} disabled={!joinToken.trim()} className="rounded border border-[#30d158]/35 bg-[rgba(18,18,24,0.58)] px-3 py-2 text-[10px] text-[#30d158] disabled:opacity-40">Join room</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-[9px] text-[#a1a1aa]">Active room<select value={selectedRoomId} onChange={event => setSelectedRoomId(event.target.value)} className="ml-2 min-w-48 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-2 text-[10px] text-white"><option value="">Choose room</option>{rooms.map(room=><option key={room.id} value={room.id}>{room.name} · {room.owner_id===userId?"HOST":"MUSICIAN"}</option>)}</select></label>
        {isOwner && <button type="button" onClick={() => void closeRoom()} className="rounded border border-white/[0.16] bg-[rgba(209,26,42,0.16)] px-2 py-2 text-[9px] text-[#ff453a]">Close room</button>}
      </div>
      {isOwner && selectedRoom && <div className="grid gap-3 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-3 md:grid-cols-2">
        <div><div className="mb-2 text-[10px] font-semibold text-[#f5f5f7]">MUSICIAN ROSTER · {members.length}</div><select value={targetUserId} onChange={event => setTargetUserId(event.target.value)} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[10px] text-white"><option value="">Select musician</option>{members.map(member=><option key={member.user_id} value={member.user_id}>{member.user_id.slice(0,8)}…</option>)}</select></div>
        <div className="space-y-2"><label className="block text-[9px] text-[#a1a1aa]">Monitor level · {gainDb.toFixed(1)} dB<input type="range" min={-24} max={6} step={0.5} value={gainDb} onChange={event=>setGainDb(Number(event.target.value))} className="studio-slider w-full"/></label><label className="block text-[9px] text-[#a1a1aa]">Pan · {pan.toFixed(2)}<input type="range" min={-1} max={1} step={0.01} value={pan} onChange={event=>setPan(Number(event.target.value))} className="studio-slider w-full"/></label><label className="flex items-center gap-2 text-[9px] text-[#a1a1aa]"><input type="checkbox" checked={muted} onChange={event=>setMuted(event.target.checked)}/> Mute musician&apos;s local monitor output</label><button type="button" disabled={!targetUserId} onClick={()=>void sendMix()} className="rounded border border-white/[0.16] bg-white/[0.05] px-3 py-2 text-[10px] text-white disabled:opacity-40">Send approved monitor mix</button></div>
      </div>}
      {selectedRoom && !isOwner && <p className="rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-3 text-[10px] text-[#a1a1aa]">Connected as a musician. The host can adjust your local monitor output. Commands are applied on this device only; they do not control your interface&apos;s analogue headphone amplifier.</p>}
    </>}
    <p className="text-[9px] leading-relaxed text-[#71717a]">{status} · This controls the signed-in musician&apos;s local software monitor output. It does not stream audio over the network or replace a native per-musician hardware cue mix.</p>
  </section>;
}
