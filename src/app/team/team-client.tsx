"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Check, Clock3, Copy, Mail, MessageSquare, Plus, RefreshCw, Shield, Trash2, UserPlus, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeDate } from "@/lib/timecode";

type Member = { user_id: string; role: "owner" | "editor" | "viewer"; display_name: string; avatar_url: string | null };
export type TeamProjectItem = { id: string; name: string; isOwner: boolean; updated_at: string; members: Member[] };
type ReviewNote = { id: string; author_id: string; time_seconds: number; body: string; status: "open" | "resolved"; resolved_by: string | null; resolved_at: string | null; created_at: string };
type Invitation = { id: string; invited_email: string; role: "editor" | "viewer"; expires_at: string; accepted_at: string | null; revoked_at: string | null; created_at: string };
type ActivityItem = { id: number; actor_id: string | null; event_type: string; summary: string; created_at: string };
type NotificationItem = { id: string; title: string; body: string; href: string | null; read_at: string | null; created_at: string };

function formatTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return [Math.floor(value / 3600), Math.floor((value % 3600) / 60), value % 60].map(n => String(n).padStart(2, "0")).join(":");
}

export function TeamWorkspaceClient({ projects, currentUserEmail }: { projects: TeamProjectItem[]; currentUserEmail: string }) {
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? "");
  const [projectState, setProjectState] = useState(projects);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [inviteUrl, setInviteUrl] = useState("");
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [noteText, setNoteText] = useState("");
  const [noteTime, setNoteTime] = useState("00:00:00");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const selectedProject = projectState.find(p => p.id === selectedProjectId) ?? projectState[0] ?? null;

  const loadProjectData = useCallback(async (projectId: string) => {
    if (!projectId) return;
    setLoading(true); setError("");
    try {
      const reviewResponse = await fetch(`/api/team/reviews?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" });
      const reviewData = await reviewResponse.json();
      if (!reviewResponse.ok) throw new Error(reviewData.error || "Could not load team activity.");
      setNotes(reviewData.notes ?? []);
      setActivity(reviewData.activity ?? []);
      setNotifications(reviewData.notifications ?? []);
      const inviteResponse = await fetch(`/api/team/invitations?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" });
      const inviteData = await inviteResponse.json();
      if (inviteResponse.ok) setInvitations(inviteData.invitations ?? []);
      else if (inviteResponse.status !== 403) throw new Error(inviteData.error || "Could not load invitations.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load team workspace.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadProjectData(selectedProjectId); }, [selectedProjectId, loadProjectData]);

  async function markNotificationRead(id: string) {
    const supabase = createClient();
    const { error: readError } = await supabase.from("user_notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    if (readError) { setError("Could not update notification state."); return; }
    setNotifications(prev => prev.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }

  async function inviteCollaborator(event: React.FormEvent) {
    event.preventDefault(); if (!selectedProject) return;
    setSaving(true); setError(""); setStatus(""); setInviteUrl("");
    try {
      const response = await fetch("/api/team/invitations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: selectedProject.id, email: inviteEmail, role: inviteRole }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create invitation.");
      setInvitations(previous => [data.invitation, ...previous]);
      setInviteUrl(data.inviteUrl);
      setInviteEmail("");
      setStatus("Invitation link created. Copy it and send it to the invited person.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Invitation failed."); }
    finally { setSaving(false); }
  }

  async function revokeInvitation(id: string) {
    setError(""); setStatus("");
    const response = await fetch(`/api/team/invitations?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Could not revoke invitation."); return; }
    setInvitations(prev => prev.map(item => item.id === id ? { ...item, revoked_at: new Date().toISOString() } : item));
    setStatus("Invitation revoked.");
  }

  async function updateMemberRole(userId: string, role: "editor" | "viewer") {
    if (!selectedProject) return;
    setError(""); setStatus("");
    const supabase = createClient();
    const { error: updateError } = await supabase.from("project_members").update({ role }).eq("project_id", selectedProject.id).eq("user_id", userId);
    if (updateError) { setError(updateError.message); return; }
    setProjectState(prev => prev.map(p => p.id === selectedProject.id ? { ...p, members: p.members.map(m => m.user_id === userId ? { ...m, role } : m) } : p));
    setStatus("Member permissions updated.");
  }

  async function removeMember(userId: string) {
    if (!selectedProject || !window.confirm("Remove this collaborator from the project?")) return;
    const supabase = createClient();
    const { error: removeError } = await supabase.from("project_members").delete().eq("project_id", selectedProject.id).eq("user_id", userId);
    if (removeError) { setError(removeError.message); return; }
    setProjectState(prev => prev.map(p => p.id === selectedProject.id ? { ...p, members: p.members.filter(m => m.user_id !== userId) } : p));
    setStatus("Collaborator access removed.");
  }

  async function addReviewNote(event: React.FormEvent) {
    event.preventDefault(); if (!selectedProject || !noteText.trim()) return;
    const parts = noteTime.split(":").map(Number);
    if (parts.length !== 3 || parts.some(n => !Number.isFinite(n) || n < 0) || parts[1] > 59 || parts[2] > 59) { setError("Use HH:MM:SS for the review timestamp."); return; }
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/team/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: selectedProject.id, note: noteText.trim(), timeSeconds: parts[0] * 3600 + parts[1] * 60 + parts[2] }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save review note.");
      setNotes(prev => [data.note, ...prev]); setNoteText(""); setStatus("Review note saved for the whole project team.");
      void loadProjectData(selectedProject.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save review note."); }
    finally { setSaving(false); }
  }

  async function setNoteStatus(note: ReviewNote) {
    const nextStatus = note.status === "resolved" ? "open" : "resolved";
    const response = await fetch("/api/team/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: note.id, status: nextStatus }) });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Could not update note."); return; }
    setNotes(prev => prev.map(item => item.id === note.id ? { ...item, ...data.note } : item));
    void loadProjectData(selectedProjectId);
  }

  async function deleteNote(id: string) {
    if (!window.confirm("Delete this review note?")) return;
    const response = await fetch(`/api/team/reviews?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Could not delete note."); return; }
    setNotes(prev => prev.filter(item => item.id !== id));
  }

  const openNotes = useMemo(() => notes.filter(note => note.status === "open").length, [notes]);
  const resolvedNotes = notes.length - openNotes;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4"><div className="flex items-center gap-2 text-xs text-[#9299a6]"><Users className="h-4 w-4"/> Team members</div><div className="mt-2 text-2xl font-semibold text-white">{selectedProject?.members.length ?? 0}</div><div className="mt-1 text-[11px] text-[#737b89]">On selected project</div></div>
        <div className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4"><div className="flex items-center gap-2 text-xs text-[#9299a6]"><MessageSquare className="h-4 w-4"/> Open review notes</div><div className="mt-2 text-2xl font-semibold text-white">{openNotes}</div><div className="mt-1 text-[11px] text-[#737b89]">{resolvedNotes} resolved</div></div>
        <div className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4"><div className="flex items-center gap-2 text-xs text-[#9299a6]"><Activity className="h-4 w-4"/> Recorded activity</div><div className="mt-2 text-2xl font-semibold text-white">{activity.length}</div><div className="mt-1 text-[11px] text-[#737b89]">Latest project events</div></div>
      </div>

      {error && <div role="alert" className="rounded-md border border-[#663333] bg-[#251516] px-4 py-3 text-xs text-[#f2aaaa]">{error}</div>}
      {status && <div role="status" className="rounded-md border border-[#28543d] bg-[#14251c] px-4 py-3 text-xs text-[#9bd7b5]">{status}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#2a313f] bg-[#1b2028] p-4">
        <div><h2 className="text-sm font-semibold text-white">Project workspace</h2><p className="mt-1 text-xs text-[#858d9a]">Manage access, reviews and the team's activity.</p></div>
        <div className="flex items-center gap-2">
          <select value={selectedProject?.id ?? ""} onChange={e => setSelectedProjectId(e.target.value)} className="h-9 max-w-[240px] rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-xs text-white">{projectState.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button type="button" onClick={() => void loadProjectData(selectedProjectId)} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#343d4f] px-3 text-xs text-[#d4d4d4]"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}/> Refresh</button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="space-y-4 rounded-md border border-[#2a313f] bg-[#1b2028] p-5">
          <div className="flex items-center justify-between border-b border-[#2a313f] pb-3"><h3 className="text-sm font-semibold text-white">People & permissions</h3><Shield className="h-4 w-4 text-[#9098a5]"/></div>
          {selectedProject?.isOwner && <form onSubmit={e => void inviteCollaborator(e)} className="space-y-2">
            <div className="grid gap-2 sm:grid-cols-[1fr_110px_auto]">
              <input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="Collaborator email address" className="h-9 min-w-0 rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-xs text-white"/>
              <select value={inviteRole} onChange={e => setInviteRole(e.target.value as "editor" | "viewer")} className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2 text-xs text-white"><option value="editor">Editor</option><option value="viewer">Viewer</option></select>
              <button disabled={saving} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#b83b44] px-3 text-xs font-medium text-white disabled:opacity-50"><UserPlus className="h-3.5 w-3.5"/> Invite</button>
            </div>
            <p className="text-[10.5px] text-[#7e8795]">Invitations expire after 7 days and can only be accepted by the matching email account.</p>
          </form>}
          {inviteUrl && <div className="rounded-md border border-[#3b4658] bg-[#151a22] p-3"><div className="mb-2 text-xs font-medium text-white">Secure invitation link</div><div className="break-all text-[11px] text-[#aeb7c4]">{inviteUrl}</div><button type="button" onClick={() => void navigator.clipboard.writeText(inviteUrl)} className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#d5a1a5]"><Copy className="h-3.5 w-3.5"/> Copy invitation link</button></div>}
          <div className="divide-y divide-[#29303c] rounded-md border border-[#29303c]">
            {selectedProject?.members.map(member => <div key={member.user_id} className="flex items-center justify-between gap-3 px-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#394356] bg-[#252b38] text-xs font-semibold text-white">{member.avatar_url ? <img src={member.avatar_url} alt="" className="h-full w-full object-cover"/> : (member.display_name || member.user_id).slice(0,2).toUpperCase()}</div>
                <div className="min-w-0"><div className="truncate text-xs font-medium text-white">{member.display_name || (member.user_id === selectedProject.members[0]?.user_id ? "Project owner" : "DRIX member")}{member.user_id === selectedProject.members.find(m => m.role === "owner")?.user_id ? " · Owner" : ""}</div><div className="truncate font-mono text-[9px] text-[#77808e]">{member.user_id}</div></div>
              </div>
              {selectedProject.isOwner && member.role !== "owner" ? <div className="flex items-center gap-2"><select value={member.role} onChange={e => void updateMemberRole(member.user_id, e.target.value as "editor" | "viewer")} className="h-8 rounded border border-[#343d4f] bg-[#11141a] px-2 text-[10px] text-white"><option value="editor">Editor</option><option value="viewer">Viewer</option></select><button type="button" onClick={() => void removeMember(member.user_id)} title="Remove member" className="rounded p-1.5 text-[#858d9a] hover:text-red-300"><Trash2 className="h-3.5 w-3.5"/></button></div> : <span className="rounded border border-[#394356] px-2 py-1 text-[10px] uppercase text-[#aab2bf]">{member.role}</span>}
            </div>)}
            {!selectedProject?.members.length && <p className="p-4 text-xs text-[#858d9a]">No members found.</p>}
          </div>
          {selectedProject?.isOwner && invitations.length > 0 && <div className="space-y-2"><div className="text-xs font-semibold text-white">Invitations</div>{invitations.map(invite => <div key={invite.id} className="flex items-center justify-between gap-2 rounded border border-[#2b3442] bg-[#171c24] px-3 py-2"><div className="min-w-0"><div className="truncate text-xs text-white">{invite.invited_email}</div><div className="text-[10px] text-[#818b99]">{invite.accepted_at ? "Accepted" : invite.revoked_at ? "Revoked" : new Date(invite.expires_at).getTime() < Date.now() ? "Expired" : `Pending · ${invite.role}`}</div></div>{!invite.accepted_at && !invite.revoked_at && new Date(invite.expires_at).getTime() > Date.now() && <button type="button" onClick={() => void revokeInvitation(invite.id)} className="text-[10px] text-[#e3a0a0]">Revoke</button>}</div>)}</div>}
          <Link href={selectedProject ? `/editor/${selectedProject.id}` : "/projects"} className="inline-flex items-center rounded border border-[#394356] px-3 py-2 text-xs text-[#d8dce3]">Open project editor →</Link>
        </section>

        <section className="space-y-4 rounded-md border border-[#2a313f] bg-[#1b2028] p-5">
          <div className="flex items-center justify-between border-b border-[#2a313f] pb-3"><h3 className="text-sm font-semibold text-white">Review notes & approvals</h3><span className="text-[10px] text-[#8b94a2]">{notes.length} total</span></div>
          <form onSubmit={e => void addReviewNote(e)} className="grid gap-2 sm:grid-cols-[105px_1fr_auto]">
            <input value={noteTime} onChange={e => setNoteTime(e.target.value)} placeholder="00:00:15" className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2 font-mono text-xs text-white"/>
            <input value={noteText} onChange={e => setNoteText(e.target.value)} maxLength={2000} placeholder="Add a timestamped review note…" className="h-9 min-w-0 rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-xs text-white"/>
            <button disabled={saving || !selectedProject} className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-[#b83b44] px-3 text-xs text-white disabled:opacity-50"><Plus className="h-3.5 w-3.5"/> Add</button>
          </form>
          <div className="max-h-[390px] space-y-2 overflow-y-auto">
            {notes.map(note => <article key={note.id} className="rounded-md border border-[#2b3442] bg-[#171c24] p-3">
              <div className="flex items-start justify-between gap-2"><div className="flex items-center gap-2"><span className="rounded bg-[#293242] px-2 py-1 font-mono text-[10px] text-white">{formatTime(Number(note.time_seconds))}</span><span className="text-[10px] text-[#818b99]">{formatRelativeDate(note.created_at)}</span></div><span className={`text-[10px] uppercase ${note.status === "resolved" ? "text-emerald-300" : "text-amber-200"}`}>{note.status}</span></div>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#e2e5ea]">{note.body}</p>
              <div className="mt-2 flex items-center gap-3"><button type="button" onClick={() => void setNoteStatus(note)} className="inline-flex items-center gap-1 text-[10px] text-[#b8c1ce]"><Check className="h-3 w-3"/>{note.status === "resolved" ? "Reopen" : "Resolve"}</button><button type="button" onClick={() => void deleteNote(note.id)} className="inline-flex items-center gap-1 text-[10px] text-[#d68e91]"><X className="h-3 w-3"/> Delete</button></div>
            </article>)}
            {!notes.length && <p className="py-8 text-center text-xs text-[#818b99]">No shared review notes yet.</p>}
          </div>
        </section>
      </div>

      <section className="rounded-md border border-[#2a313f] bg-[#1b2028] p-5">
        <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold text-white">Your in-app notifications</h3><span className="text-[10px] text-[#7e8795]">{notifications.filter(item => !item.read_at).length} unread</span></div>
        <div className="space-y-2">
          {notifications.slice(0, 8).map(item => <div key={item.id} className={`flex items-start justify-between gap-3 rounded border px-3 py-2.5 ${item.read_at ? "border-[#29303c] bg-[#171c24]" : "border-[#4a3540] bg-[#211b24]"}`}>
            <div className="min-w-0"><div className="text-xs font-medium text-white">{item.title}</div><div className="mt-1 text-[11px] text-[#929aa7]">{item.body}</div><div className="mt-1 text-[10px] text-[#707987]">{formatRelativeDate(item.created_at)}</div></div>
            {!item.read_at && <button type="button" onClick={() => void markNotificationRead(item.id)} className="shrink-0 text-[10px] text-[#e0a2a6]">Mark read</button>}
          </div>)}
          {!notifications.length && <p className="py-3 text-xs text-[#818b99]">No notifications yet. Team review and export events will appear here.</p>}
        </div>
      </section>

      <section className="rounded-md border border-[#2a313f] bg-[#1b2028] p-5">
        <div className="mb-3 flex items-center gap-2"><Activity className="h-4 w-4 text-[#9ca4b1]"/><h3 className="text-sm font-semibold text-white">Project audit trail</h3><span className="ml-auto text-[10px] text-[#7e8795]">Append-only · latest 30 events</span></div>
        <div className="divide-y divide-[#29303c]">
          {activity.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><div className="text-xs text-[#d2d7df]">{item.summary}</div><div className="flex items-center gap-2 text-[10px] text-[#7e8795]"><Clock3 className="h-3 w-3"/>{formatRelativeDate(item.created_at)}</div></div>)}
          {!activity.length && <p className="py-5 text-xs text-[#818b99]">No recorded activity for this project yet.</p>}
        </div>
      </section>
      <p className="text-[10px] text-[#727b89]">Signed in as {currentUserEmail}. Invitations are link-based in this release; automatic email delivery requires an email provider connection.</p>
    </div>
  );
}
