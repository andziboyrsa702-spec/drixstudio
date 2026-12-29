"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Briefcase,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  Link2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ProjectShareModal } from "@/components/project-share-modal";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeDate } from "@/lib/timecode";
import {
  ALL_PERMISSIONS,
  calculateMemberWorkload,
  WORKSPACE_ROLE_LIST,
  type WorkspacePermission,
} from "@/lib/team-rbac-engine";
import { evaluateSeatUtilization } from "@/lib/billing-intelligence";

type Member = { user_id: string; role: "owner" | "editor" | "viewer"; display_name: string; avatar_url: string | null };
export type TeamProjectItem = { id: string; name: string; isOwner: boolean; updated_at: string; members: Member[] };
type ReviewNote = { id: string; author_id: string; time_seconds: number; body: string; status: "open" | "resolved"; resolved_by: string | null; resolved_at: string | null; created_at: string };
type Invitation = { id: string; invited_email: string; role: "editor" | "viewer"; expires_at: string; accepted_at: string | null; revoked_at: string | null; created_at: string };
type ActivityItem = { id: number; actor_id: string | null; event_type: string; summary: string; created_at: string };
type NotificationItem = { id: string; title: string; body: string; href: string | null; read_at: string | null; created_at: string };
type Assignment = {
  id: string;
  project_id: string;
  assignee_id: string;
  responsibility: string;
  status: "todo" | "in_progress" | "in_review" | "approved" | "blocked";
  priority: "low" | "medium" | "high" | "urgent";
  due_at: string | null;
  review_required: boolean;
  notes: string;
};
type Approval = {
  id: string;
  project_id: string;
  stage: "production" | "creative" | "publishing";
  title: string;
  status: "pending" | "approved" | "changes_requested";
  decision_note: string;
  decided_at: string | null;
  created_at: string;
};
type CustomRole = {
  id: string;
  name: string;
  description: string;
  permissions: WorkspacePermission[];
};

type TeamTab = "overview" | "members" | "invitations" | "roles" | "assignments" | "reviews" | "clients" | "audit";

function formatTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return [Math.floor(value / 3600), Math.floor((value % 3600) / 60), value % 60].map(n => String(n).padStart(2, "0")).join(":");
}

const TABS: ReadonlyArray<{ id: TeamTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "members", label: "Members" },
  { id: "invitations", label: "Invitations" },
  { id: "roles", label: "Roles & Permissions" },
  { id: "assignments", label: "Assignments" },
  { id: "reviews", label: "Reviews & Approvals" },
  { id: "clients", label: "Client Access" },
  { id: "audit", label: "Audit History" },
];

export function TeamWorkspaceClient({
  projects,
  currentUserEmail,
  planName,
  seatLimit,
  activeOwnedSeats,
}: {
  projects: TeamProjectItem[];
  currentUserEmail: string;
  planName: string;
  seatLimit: number;
  activeOwnedSeats: number;
}) {
  const [tab, setTab] = useState<TeamTab>("overview");
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? "");
  const [projectState, setProjectState] = useState(projects);
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [inviteUrl, setInviteUrl] = useState("");
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [customRoles, setCustomRoles] = useState<CustomRole[]>([]);
  const [migrationPending, setMigrationPending] = useState(false);

  // Forms
  const [noteText, setNoteText] = useState("");
  const [noteTime, setNoteTime] = useState("00:00:00");
  const [assignUserId, setAssignUserId] = useState("");
  const [assignResp, setAssignResp] = useState("");
  const [assignPriority, setAssignPriority] = useState<Assignment["priority"]>("medium");
  const [assignDue, setAssignDue] = useState("");
  const [approvalTitle, setApprovalTitle] = useState("");
  const [approvalStage, setApprovalStage] = useState<Approval["stage"]>("creative");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [newRolePerms, setNewRolePerms] = useState<WorkspacePermission[]>(["media.upload"]);

  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedProject = projectState.find(p => p.id === selectedProjectId) ?? projectState[0] ?? null;

  const loadProjectData = useCallback(async (projectId: string) => {
    if (!projectId) return;
    setLoading(true); setError("");
    try {
      const [reviewRes, inviteRes, assignRes, approvalRes, rolesRes] = await Promise.all([
        fetch(`/api/team/reviews?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" }),
        fetch(`/api/team/invitations?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" }),
        fetch(`/api/team/assignments?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" }),
        fetch(`/api/team/approvals?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" }),
        fetch("/api/team/roles", { cache: "no-store" }),
      ]);
      const reviewData = await reviewRes.json();
      if (reviewRes.ok) {
        setNotes(reviewData.notes ?? []);
        setActivity(reviewData.activity ?? []);
        setNotifications(reviewData.notifications ?? []);
      }
      if (inviteRes.ok) {
        const inviteData = await inviteRes.json();
        setInvitations(inviteData.invitations ?? []);
      }
      if (assignRes.ok) {
        const assignData = await assignRes.json();
        setAssignments(assignData.assignments ?? []);
        if (assignData.migrationPending) setMigrationPending(true);
      }
      if (approvalRes.ok) {
        const approvalData = await approvalRes.json();
        setApprovals(approvalData.approvals ?? []);
        if (approvalData.migrationPending) setMigrationPending(true);
      }
      if (rolesRes.ok) {
        const rolesData = await rolesRes.json();
        setCustomRoles(rolesData.customRoles ?? []);
        if (rolesData.migrationPending) setMigrationPending(true);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load team workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjectData(selectedProjectId);
  }, [selectedProjectId, loadProjectData]);

  useEffect(() => {
    if (selectedProject?.members.length && !assignUserId) {
      setAssignUserId(selectedProject.members[0].user_id);
    }
  }, [selectedProject, assignUserId]);

  const pendingInvitesCount = useMemo(
    () => invitations.filter(i => !i.accepted_at && !i.revoked_at && new Date(i.expires_at).getTime() > Date.now()).length,
    [invitations]
  );

  const seatInfo = useMemo(
    () => evaluateSeatUtilization(activeOwnedSeats, pendingInvitesCount, seatLimit),
    [activeOwnedSeats, pendingInvitesCount, seatLimit]
  );

  const filteredMembers = useMemo(() => {
    const members = selectedProject?.members ?? [];
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(m =>
      (m.display_name || "").toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.user_id.toLowerCase().includes(q)
    );
  }, [selectedProject, memberSearch]);

  const selectedMember = (selectedProject?.members ?? []).find(m => m.user_id === selectedMemberId) ?? null;
  const openNotes = useMemo(() => notes.filter(n => n.status === "open").length, [notes]);
  const pendingApprovals = useMemo(() => approvals.filter(a => a.status === "pending").length, [approvals]);

  function memberName(userId: string) {
    return selectedProject?.members.find(m => m.user_id === userId)?.display_name || "Team member";
  }

  async function markNotificationRead(id: string) {
    const supabase = createClient();
    const { error: readError } = await supabase.from("user_notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    if (!readError) {
      setNotifications(prev => prev.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
    }
  }

  async function inviteCollaborator(event: React.FormEvent) {
    event.preventDefault(); if (!selectedProject) return;
    setSaving(true); setError(""); setStatus(""); setInviteUrl("");
    try {
      const res = await fetch("/api/team/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selectedProject.id, email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create invitation.");
      setInvitations(prev => [data.invitation, ...prev]);
      setInviteUrl(data.inviteUrl);
      setInviteEmail("");
      setStatus("Invitation link created. Copy and share it with the invited collaborator.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Invitation failed.");
    } finally { setSaving(false); }
  }

  async function revokeInvitation(id: string) {
    const res = await fetch(`/api/team/invitations?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setInvitations(prev => prev.map(item => item.id === id ? { ...item, revoked_at: new Date().toISOString() } : item));
      setStatus("Invitation revoked.");
    }
  }

  async function updateMemberRole(userId: string, role: "editor" | "viewer") {
    if (!selectedProject) return;
    const supabase = createClient();
    const { error: updateError } = await supabase.from("project_members").update({ role }).eq("project_id", selectedProject.id).eq("user_id", userId);
    if (updateError) { setError(updateError.message); return; }
    setProjectState(prev => prev.map(p => p.id === selectedProject.id ? { ...p, members: p.members.map(m => m.user_id === userId ? { ...m, role } : m) } : p));
    setStatus("Member permissions updated.");
  }

  async function removeMember(userId: string) {
    if (!selectedProject || !window.confirm("Remove this collaborator from the project? Their existing work and project assets will be preserved.")) return;
    const supabase = createClient();
    const { error: removeError } = await supabase.from("project_members").delete().eq("project_id", selectedProject.id).eq("user_id", userId);
    if (removeError) { setError(removeError.message); return; }
    setProjectState(prev => prev.map(p => p.id === selectedProject.id ? { ...p, members: p.members.filter(m => m.user_id !== userId) } : p));
    setSelectedMemberId(null);
    setStatus("Collaborator access removed without deleting any project files.");
  }

  async function addReviewNote(event: React.FormEvent) {
    event.preventDefault(); if (!selectedProject || !noteText.trim()) return;
    const parts = noteTime.split(":").map(Number);
    if (parts.length !== 3 || parts.some(n => !Number.isFinite(n) || n < 0) || parts[1] > 59 || parts[2] > 59) {
      setError("Use HH:MM:SS for the review timestamp.");
      return;
    }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/team/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selectedProject.id, note: noteText.trim(), timeSeconds: parts[0] * 3600 + parts[1] * 60 + parts[2] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save review note.");
      setNotes(prev => [data.note, ...prev]); setNoteText("");
      setStatus("Review note saved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save note."); }
    finally { setSaving(false); }
  }

  async function setNoteStatus(note: ReviewNote) {
    const nextStatus = note.status === "resolved" ? "open" : "resolved";
    const res = await fetch("/api/team/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: note.id, status: nextStatus }) });
    const data = await res.json();
    if (res.ok) setNotes(prev => prev.map(item => item.id === note.id ? { ...item, ...data.note } : item));
  }

  async function deleteNote(id: string) {
    if (!window.confirm("Delete this review note?")) return;
    const res = await fetch(`/api/team/reviews?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setNotes(prev => prev.filter(item => item.id !== id));
  }

  async function createAssignment(event: React.FormEvent) {
    event.preventDefault(); if (!selectedProject || !assignResp.trim() || !assignUserId) return;
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/team/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProject.id,
          assigneeId: assignUserId,
          responsibility: assignResp.trim(),
          priority: assignPriority,
          dueAt: assignDue || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create assignment.");
      setAssignments(prev => [data.assignment, ...prev]);
      setAssignResp(""); setAssignDue("");
      setStatus("Assignment created.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Assignment failed."); }
    finally { setSaving(false); }
  }

  async function updateAssignmentStatus(id: string, nextStatus: Assignment["status"]) {
    const res = await fetch("/api/team/assignments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: nextStatus }) });
    if (res.ok) setAssignments(prev => prev.map(a => a.id === id ? { ...a, status: nextStatus } : a));
  }

  async function createApproval(event: React.FormEvent) {
    event.preventDefault(); if (!selectedProject || !approvalTitle.trim()) return;
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/team/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selectedProject.id, stage: approvalStage, title: approvalTitle.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create approval request.");
      setApprovals(prev => [data.approval, ...prev]);
      setApprovalTitle("");
      setStatus("Approval request submitted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Approval request failed."); }
    finally { setSaving(false); }
  }

  async function decideApproval(id: string, decision: Approval["status"]) {
    const res = await fetch("/api/team/approvals", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: decision }) });
    const data = await res.json();
    if (res.ok) setApprovals(prev => prev.map(a => a.id === id ? { ...a, ...data.approval } : a));
    else setError(data.error || "Could not update approval.");
  }

  async function createCustomRole(event: React.FormEvent) {
    event.preventDefault(); if (!newRoleName.trim()) return;
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/team/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newRoleName.trim(), description: newRoleDesc.trim(), permissions: newRolePerms }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create custom role.");
      setCustomRoles(prev => [...prev, data.role]);
      setNewRoleName(""); setNewRoleDesc("");
      setStatus("Custom role saved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Role creation failed."); }
    finally { setSaving(false); }
  }

  async function deleteCustomRole(id: string) {
    if (!window.confirm("Delete this custom role?")) return;
    const res = await fetch(`/api/team/roles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setCustomRoles(prev => prev.filter(r => r.id !== id));
  }

  const fieldCls = "h-9 rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-[12.5px] text-[#fbf9fc] placeholder:text-[#7f7682] focus:border-[#ff5468]/60 focus:outline-none";

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      {/* Project context & navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] px-5 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_44px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#b3aab6]">Project Scope</span>
          <select
            value={selectedProject?.id ?? ""}
            onChange={e => setSelectedProjectId(e.target.value)}
            className={`${fieldCls} max-w-[260px]`}
          >
            {projectState.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            {projectState.length === 0 && <option value="">No projects yet</option>}
          </select>
          <button
            type="button"
            onClick={() => void loadProjectData(selectedProjectId)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.07] px-3.5 text-[12px] font-medium text-[#fbf9fc] hover:bg-white/[0.13] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          {selectedProject && (
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-4 text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_10px_24px_-6px_rgba(224,32,58,0.6)] hover:brightness-110 cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" /> Share Project
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-[12px]">
          <div className="text-[#b3aab6]">
            <span className="font-mono text-[#fbf9fc]">{seatInfo.totalCommitted}</span> / <span className="font-mono">{seatInfo.seatLimit}</span> seats ({planName})
          </div>
          {seatInfo.status !== "ok" && (
            <Link href="/billing" className="rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-[0_8px_18px_-6px_rgba(224,32,58,0.55)] hover:brightness-110">
              Manage Seats
            </Link>
          )}
        </div>
      </div>

      {/* Module tabs */}
      <nav className="flex w-max max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.10] bg-gradient-to-br from-white/[0.09] via-white/[0.03] to-white/[0.02] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_40px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        {TABS.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-medium transition-all cursor-pointer ${
              tab === item.id
                ? "bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-6px_#e0203a]"
                : "text-[#b3aab6] hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {migrationPending && (
        <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-2.5 text-[12px] text-[#ffd60a]">
          Custom roles, assignments and approval sign-offs are temporarily unavailable. Please try again later.
        </div>
      )}
      {error && <div role="alert" className="rounded-md border border-[#ff3746]/50 bg-[rgba(8,8,12,0.68)] px-4 py-2.5 text-[12px] text-[#ff453a]">{error}</div>}
      {status && <div role="status" className="rounded-md border border-white/[0.09] bg-[rgba(48,209,88,0.16)] px-4 py-2.5 text-[12px] text-[#30d158]">{status}</div>}

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
              <div className="flex items-center gap-2 text-[11.5px] text-[#a1a1aa]"><Users className="h-3.5 w-3.5" /> Project Members</div>
              <div className="mt-2 font-mono text-[24px] font-semibold text-[#f5f5f7]">{selectedProject?.members.length ?? 0}</div>
              <div className="mt-1 text-[11px] text-[#71717a]">{pendingInvitesCount} pending invite{pendingInvitesCount === 1 ? "" : "s"}</div>
            </div>
            <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
              <div className="flex items-center gap-2 text-[11.5px] text-[#a1a1aa]"><Briefcase className="h-3.5 w-3.5" /> Active Assignments</div>
              <div className="mt-2 font-mono text-[24px] font-semibold text-[#f5f5f7]">{assignments.filter(a => a.status !== "approved").length}</div>
              <div className="mt-1 text-[11px] text-[#71717a]">{assignments.filter(a => a.status === "blocked").length} blocked</div>
            </div>
            <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
              <div className="flex items-center gap-2 text-[11.5px] text-[#a1a1aa]"><MessageSquare className="h-3.5 w-3.5" /> Open Reviews</div>
              <div className="mt-2 font-mono text-[24px] font-semibold text-[#f5f5f7]">{openNotes}</div>
              <div className="mt-1 text-[11px] text-[#71717a]">{pendingApprovals} pending sign-off{pendingApprovals === 1 ? "" : "s"}</div>
            </div>
            <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
              <div className="flex items-center gap-2 text-[11.5px] text-[#a1a1aa]"><Activity className="h-3.5 w-3.5" /> Audit Events</div>
              <div className="mt-2 font-mono text-[24px] font-semibold text-[#f5f5f7]">{activity.length}</div>
              <div className="mt-1 text-[11px] text-[#71717a]">Immutable project log</div>
            </div>
          </div>

          <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Seat Allowance & Plan Governance</h3>
                <p className="mt-0.5 text-[12px] text-[#71717a]">{seatInfo.message}</p>
              </div>
              <Link href="/billing" className="inline-flex h-8 items-center rounded-md border border-white/[0.09] px-3 text-[12px] text-[#f5f5f7] hover:border-white/[0.13]">Open Billing →</Link>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-sm bg-[rgba(18,18,24,0.58)]">
              <div className={`h-full ${seatInfo.status === "exceeded" || seatInfo.status === "full" ? "bg-[#d11a2a]" : "bg-white/[0.11]"}`} style={{ width: `${Math.max(3, seatInfo.pct)}%` }} />
            </div>
          </section>

          <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#f5f5f7]">In-App Notifications</h3>
              <span className="font-mono text-[10.5px] text-[#71717a]">{notifications.filter(i => !i.read_at).length} unread</span>
            </div>
            <div className="space-y-2">
              {notifications.slice(0, 6).map(item => (
                <div key={item.id} className={`flex items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 ${item.read_at ? "border-white/[0.09] bg-[rgba(8,8,12,0.68)]" : "border-white/[0.09] bg-[rgba(8,8,12,0.68)]"}`}>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#f5f5f7]">{item.title}</div>
                    <div className="mt-0.5 text-[11.5px] text-[#a1a1aa]">{item.body}</div>
                  </div>
                  {!item.read_at && (
                    <button type="button" onClick={() => void markNotificationRead(item.id)} className="shrink-0 text-[11px] text-[#ff453a] cursor-pointer">Mark read</button>
                  )}
                </div>
              ))}
              {!notifications.length && <p className="text-[12px] text-[#71717a]">No notifications yet.</p>}
            </div>
          </section>
        </div>
      )}

      {/* MEMBERS */}
      {tab === "members" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#71717a]" />
                <input value={memberSearch} onChange={e => setMemberSearch(e.target.value)} placeholder="Search member or role…" className={`${fieldCls} w-full pl-8`} />
              </div>
              <Link href={selectedProject ? `/editor/${selectedProject.id}` : "/projects"} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/[0.09] px-3 text-[12px] text-[#f5f5f7]">
                Open Project <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.09]">
              {filteredMembers.map(member => {
                const wl = calculateMemberWorkload(member.user_id, assignments);
                return (
                  <div
                    key={member.user_id}
                    onClick={() => setSelectedMemberId(member.user_id)}
                    className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors cursor-pointer ${
                      selectedMemberId === member.user_id ? "bg-[rgba(18,18,24,0.58)]" : "hover:bg-[rgba(8,8,12,0.68)]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/[0.09] bg-[rgba(18,18,24,0.58)] text-[11px] font-semibold text-white">
                        {member.avatar_url ? <img src={member.avatar_url} alt="" className="h-full w-full object-cover" /> : (member.display_name || member.user_id).slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-[#f5f5f7]">{member.display_name || "DRIX member"}</div>
                        <div className="truncate font-mono text-[10px] text-[#71717a]">{wl.activeTasks} active task{wl.activeTasks === 1 ? "" : "s"} · {wl.overdueTasks} overdue</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      {selectedProject?.isOwner && member.role !== "owner" ? (
                        <>
                          <select value={member.role} onChange={e => void updateMemberRole(member.user_id, e.target.value as "editor" | "viewer")} className="h-8 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white">
                            <option value="editor">Editor</option>
                            <option value="viewer">Viewer</option>
                          </select>
                          <button type="button" onClick={() => void removeMember(member.user_id)} title="Remove member" className="rounded p-1.5 text-[#71717a] hover:text-[#ff453a] cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                        </>
                      ) : (
                        <span className="rounded border border-white/[0.09] px-2 py-0.5 font-mono text-[10px] uppercase text-[#a1a1aa]">{member.role}</span>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredMembers.length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No matching members.</p>}
            </div>
          </section>

          <aside className="h-fit rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            {selectedMember ? (
              <div className="space-y-3">
                <h3 className="text-[14px] font-semibold text-[#f5f5f7]">{selectedMember.display_name || "Member Profile"}</h3>
                <div className="font-mono text-[10px] text-[#71717a] break-all">{selectedMember.user_id}</div>
                <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[12px] capitalize text-[#f5f5f7]">Project Role: <strong>{selectedMember.role}</strong></div>
                {(() => {
                  const wl = calculateMemberWorkload(selectedMember.user_id, assignments);
                  return (
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5"><div className="font-mono text-[16px] text-white">{wl.activeTasks}</div><div className="text-[10px] text-[#71717a]">Active</div></div>
                      <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5"><div className="font-mono text-[16px] text-white">{wl.inReviewTasks}</div><div className="text-[10px] text-[#71717a]">In Review</div></div>
                      <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5"><div className="font-mono text-[16px] text-white">{wl.blockedTasks}</div><div className="text-[10px] text-[#71717a]">Blocked</div></div>
                      <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5"><div className="font-mono text-[16px] text-white">{wl.overdueTasks}</div><div className="text-[10px] text-[#71717a]">Overdue</div></div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <p className="text-[12px] text-[#71717a]">Select a member from the directory to inspect their workload and permissions.</p>
            )}
          </aside>
        </div>
      )}

      {/* INVITATIONS */}
      {tab === "invitations" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
          {selectedProject?.isOwner ? (
            <form onSubmit={e => void inviteCollaborator(e)} className="grid gap-2 sm:grid-cols-[1fr_140px_auto]">
              <input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="Collaborator email address" className={fieldCls} />
              <select value={inviteRole} onChange={e => setInviteRole(e.target.value as "editor" | "viewer")} className={fieldCls}>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <button disabled={saving} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer">
                <UserPlus className="h-3.5 w-3.5" /> Create Invite Link
              </button>
            </form>
          ) : (
            <p className="text-[12px] text-[#a1a1aa]">Only the project owner can issue or revoke invitations.</p>
          )}
          <p className="text-[11px] text-[#71717a]">Invitations expire in 7 days, enforce seat limits automatically and can be shared via secure link.</p>
          {inviteUrl && (
            <div className="rounded-md border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-3">
              <div className="text-[11.5px] font-medium text-white">Secure invitation link</div>
              <div className="mt-1 break-all font-mono text-[11px] text-[#a1a1aa]">{inviteUrl}</div>
              <button type="button" onClick={() => void navigator.clipboard.writeText(inviteUrl)} className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] text-[#ff453a] cursor-pointer"><Copy className="h-3.5 w-3.5" /> Copy link</button>
            </div>
          )}
          <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.09]">
            {invitations.map(invite => {
              const expired = new Date(invite.expires_at).getTime() < Date.now();
              const label = invite.accepted_at ? "Accepted" : invite.revoked_at ? "Revoked" : expired ? "Expired" : `Pending · ${invite.role}`;
              return (
                <div key={invite.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <div className="text-[12.5px] text-[#f5f5f7]">{invite.invited_email}</div>
                    <div className="text-[11px] text-[#71717a]">{label}</div>
                  </div>
                  {!invite.accepted_at && !invite.revoked_at && !expired && selectedProject?.isOwner && (
                    <button type="button" onClick={() => void revokeInvitation(invite.id)} className="text-[11.5px] text-[#ff453a] cursor-pointer">Revoke</button>
                  )}
                </div>
              );
            })}
            {invitations.length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No invitations recorded for this project.</p>}
          </div>
        </section>
      )}

      {/* ROLES & PERMISSIONS */}
      {tab === "roles" && (
        <div className="space-y-4">
          <section className="overflow-x-auto rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <div className="mb-3 flex items-center gap-2"><Shield className="h-4 w-4 text-[#f5f5f7]" /><h3 className="text-[14px] font-semibold text-[#f5f5f7]">Enterprise Role Permission Matrix</h3></div>
            <table className="w-full min-w-[760px] text-left text-[11.5px]">
              <thead className="border-b border-white/[0.08] text-[#71717a]">
                <tr>
                  <th className="py-2 pr-3 font-medium">Permission</th>
                  {WORKSPACE_ROLE_LIST.map(r => (
                    <th key={r.id} className="px-2 py-2 text-center font-medium">{r.label.split(" ")[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {ALL_PERMISSIONS.map(perm => (
                  <tr key={perm.id}>
                    <td className="py-2 pr-3">
                      <div className="font-medium text-[#f5f5f7]">{perm.label}</div>
                      <div className="text-[10.5px] text-[#71717a]">{perm.group}</div>
                    </td>
                    {WORKSPACE_ROLE_LIST.map(role => {
                      const granted = role.defaultPermissions.includes(perm.id);
                      return (
                        <td key={role.id} className="px-2 py-2 text-center">
                          {granted ? <Check className="mx-auto h-3.5 w-3.5 text-[#f5f5f7]" /> : <span className="text-[#71717a]">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Custom Roles</h3>
            <form onSubmit={e => void createCustomRole(e)} className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <input value={newRoleName} onChange={e => setNewRoleName(e.target.value)} placeholder="Role name (e.g. Colourist)" className={fieldCls} />
                <input value={newRoleDesc} onChange={e => setNewRoleDesc(e.target.value)} placeholder="Short responsibility summary" className={fieldCls} />
              </div>
              <div className="flex flex-wrap gap-2">
                {ALL_PERMISSIONS.map(perm => {
                  const checked = newRolePerms.includes(perm.id);
                  return (
                    <label key={perm.id} className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] cursor-pointer ${checked ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]"}`}>
                      <input type="checkbox" checked={checked} onChange={e => setNewRolePerms(prev => e.target.checked ? [...prev, perm.id] : prev.filter(p => p !== perm.id))} className="accent-[#d11a2a]" />
                      {perm.label}
                    </label>
                  );
                })}
              </div>
              <button disabled={saving || !newRoleName.trim()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white disabled:opacity-40 cursor-pointer">Save Custom Role</button>
            </form>
            {customRoles.length > 0 && (
              <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.09]">
                {customRoles.map(role => (
                  <div key={role.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <div className="text-[12.5px] font-medium text-[#f5f5f7]">{role.name}</div>
                      <div className="text-[11px] text-[#71717a]">{role.description || "Custom role"} · {role.permissions.length} permission{role.permissions.length === 1 ? "" : "s"}</div>
                    </div>
                    <button type="button" onClick={() => void deleteCustomRole(role.id)} className="text-[11.5px] text-[#ff453a] cursor-pointer">Delete</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ASSIGNMENTS */}
      {tab === "assignments" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
          <form onSubmit={e => void createAssignment(e)} className="grid gap-2 md:grid-cols-[1fr_180px_130px_150px_auto]">
            <input value={assignResp} onChange={e => setAssignResp(e.target.value)} placeholder="Deliverable / responsibility…" className={fieldCls} />
            <select value={assignUserId} onChange={e => setAssignUserId(e.target.value)} className={fieldCls}>
              {(selectedProject?.members ?? []).map(m => <option key={m.user_id} value={m.user_id}>{m.display_name || "Member"}</option>)}
            </select>
            <select value={assignPriority} onChange={e => setAssignPriority(e.target.value as Assignment["priority"])} className={fieldCls}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <input type="date" value={assignDue} onChange={e => setAssignDue(e.target.value)} className={fieldCls} />
            <button disabled={saving || !assignResp.trim()} className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white disabled:opacity-40 cursor-pointer"><Plus className="h-3.5 w-3.5" /> Assign</button>
          </form>

          <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.09]">
            {assignments.map(item => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="text-[13px] font-medium text-[#f5f5f7]">{item.responsibility}</div>
                  <div className="text-[11px] text-[#71717a]">{memberName(item.assignee_id)} · Priority: {item.priority}{item.due_at ? ` · Due ${new Date(item.due_at).toLocaleDateString()}` : ""}</div>
                </div>
                <select value={item.status} onChange={e => void updateAssignmentStatus(item.id, e.target.value as Assignment["status"])} className="h-8 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white">
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="in_review">In Review</option>
                  <option value="approved">Approved</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
            ))}
            {assignments.length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No project assignments yet.</p>}
          </div>
        </section>
      )}

      {/* REVIEWS & APPROVALS */}
      {tab === "reviews" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Formal Sign-Off Queue</h3>
            <form onSubmit={e => void createApproval(e)} className="grid gap-2 sm:grid-cols-[1fr_135px_auto]">
              <input value={approvalTitle} onChange={e => setApprovalTitle(e.target.value)} placeholder="Milestone (e.g. Episode 04 Final Master)" className={fieldCls} />
              <select value={approvalStage} onChange={e => setApprovalStage(e.target.value as Approval["stage"])} className={fieldCls}>
                <option value="production">Production</option>
                <option value="creative">Creative</option>
                <option value="publishing">Publishing</option>
              </select>
              <button disabled={saving || !approvalTitle.trim()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white disabled:opacity-40 cursor-pointer">Request</button>
            </form>
            <div className="space-y-2">
              {approvals.map(a => (
                <div key={a.id} className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[12.5px] font-medium text-[#f5f5f7]">{a.title}</div>
                      <div className="text-[10.5px] uppercase text-[#71717a]">{a.stage} · {a.status.replace("_", " ")}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => void decideApproval(a.id, "approved")} className="inline-flex h-7 items-center gap-1 rounded border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-2.5 text-[11px] text-[#30d158] cursor-pointer"><CheckCircle2 className="h-3 w-3" /> Approve</button>
                      <button type="button" onClick={() => void decideApproval(a.id, "changes_requested")} className="h-7 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] text-[#ffd60a] cursor-pointer">Changes</button>
                    </div>
                  </div>
                </div>
              ))}
              {approvals.length === 0 && <p className="py-6 text-center text-[12px] text-[#71717a]">No sign-off requests yet.</p>}
            </div>
          </section>

          <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Timestamped Review Notes</h3>
            <form onSubmit={e => void addReviewNote(e)} className="grid gap-2 sm:grid-cols-[105px_1fr_auto]">
              <input value={noteTime} onChange={e => setNoteTime(e.target.value)} placeholder="00:00:15" className={`${fieldCls} font-mono`} />
              <input value={noteText} onChange={e => setNoteText(e.target.value)} maxLength={2000} placeholder="Add a timestamped note…" className={fieldCls} />
              <button disabled={saving || !selectedProject} className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-[#d11a2a] px-3 text-[12px] text-white disabled:opacity-50 cursor-pointer"><Plus className="h-3.5 w-3.5" /> Add</button>
            </form>
            <div className="max-h-[380px] space-y-2 overflow-y-auto">
              {notes.map(note => (
                <article key={note.id} className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[rgba(18,18,24,0.58)] px-2 py-0.5 font-mono text-[10px] text-white">{formatTime(Number(note.time_seconds))}</span>
                      <span className="text-[10.5px] text-[#71717a]">{formatRelativeDate(note.created_at)}</span>
                    </div>
                    <span className={`font-mono text-[10px] uppercase ${note.status === "resolved" ? "text-emerald-300" : "text-[#ffd60a]"}`}>{note.status}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-[12px] leading-5 text-[#f5f5f7]">{note.body}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <button type="button" onClick={() => void setNoteStatus(note)} className="inline-flex items-center gap-1 text-[11px] text-[#a1a1aa] cursor-pointer"><Check className="h-3 w-3" /> {note.status === "resolved" ? "Reopen" : "Resolve"}</button>
                    <button type="button" onClick={() => void deleteNote(note.id)} className="inline-flex items-center gap-1 text-[11px] text-[#ff453a] cursor-pointer"><X className="h-3 w-3" /> Delete</button>
                  </div>
                </article>
              ))}
              {notes.length === 0 && <p className="py-6 text-center text-[12px] text-[#71717a]">No review notes yet.</p>}
            </div>
          </section>
        </div>
      )}

      {/* CLIENT ACCESS */}
      {tab === "clients" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
          <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Restricted Client & External Collaborator Access</h3>
          <p className="text-[12.5px] text-[#a1a1aa]">Share final video, audio, subtitle and metadata bundles securely without exposing your workspace, billing, team roster or internal projects.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
              <div className="text-[13px] font-medium text-[#f5f5f7]">Project-Scoped Viewers</div>
              <p className="mt-1 text-[11.5px] text-[#71717a]">Invite external stakeholders as <strong>Viewer</strong> on a single project to read reviews and inspect approved deliverables.</p>
              <button type="button" onClick={() => setTab("invitations")} className="mt-3 text-[12px] text-[#f5f5f7] hover:underline cursor-pointer">Issue project invitation →</button>
            </div>
            <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
              <div className="text-[13px] font-medium text-[#f5f5f7]">Expiring Client Delivery Links</div>
              <p className="mt-1 text-[11.5px] text-[#71717a]">Create passwordless expiring delivery packages with approval tracking and companion files inside Delivery Centre.</p>
              <Link href="/delivery" className="mt-3 inline-block text-[12px] text-[#f5f5f7] hover:underline">Open Delivery Centre →</Link>
            </div>
          </div>
        </section>
      )}

      {/* AUDIT HISTORY */}
      {tab === "audit" && (
        <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#a1a1aa]" />
            <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Immutable Project Audit Trail</h3>
            <span className="ml-auto font-mono text-[10px] text-[#71717a]">Append-only · client writes blocked</span>
          </div>
          <div className="divide-y divide-white/[0.08]">
            {activity.map(item => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="text-[12.5px] text-[#f5f5f7]">{item.summary}</div>
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-[#71717a]"><Clock3 className="h-3 w-3" /> {formatRelativeDate(item.created_at)}</div>
              </div>
            ))}
            {activity.length === 0 && <p className="py-6 text-[12px] text-[#71717a]">No audit events recorded for this project yet.</p>}
          </div>
        </section>
      )}

      <p className="text-[10.5px] text-[#71717a]">Signed in as {currentUserEmail}. Removing a member never deletes their projects, timelines or uploaded media.</p>

      {showShareModal && selectedProject && (
        <ProjectShareModal
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
}
