"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, MessageSquare, Plus, Trash2, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeDate } from "@/lib/timecode";

export type TeamProjectItem = {
  id: string;
  name: string;
  isOwner: boolean;
  updated_at: string;
  members: Array<{ user_id: string; role: "owner" | "editor" | "viewer" }>;
};

type ReviewNote = {
  id: string;
  projectId: string;
  timecode: string;
  author: string;
  note: string;
  approved: boolean;
  createdAt: string;
};

const NOTES_STORAGE_KEY = "drix_studio_review_notes_v1";

export function TeamWorkspaceClient({
  projects,
  currentUserEmail
}: {
  projects: TeamProjectItem[];
  currentUserEmail: string;
}) {
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? "");
  const [memberUserId, setMemberUserId] = useState("");
  const [memberRole, setMemberRole] = useState<"editor" | "viewer">("editor");
  const [memberStatus, setMemberStatus] = useState("");
  const [memberError, setMemberError] = useState("");
  const [projectState, setProjectState] = useState<TeamProjectItem[]>(projects);

  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const [noteText, setNoteText] = useState("");
  const [noteTimecode, setNoteTimecode] = useState("00:00:00");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTES_STORAGE_KEY);
      if (saved) setNotes(JSON.parse(saved) as ReviewNote[]);
    } catch {
      // ignore
    }
  }, []);

  const selectedProject =
    projectState.find(p => p.id === selectedProjectId) ?? projectState[0] ?? null;

  async function addCollaborator(e: React.FormEvent) {
    e.preventDefault();
    setMemberError("");
    setMemberStatus("");
    if (!selectedProject || !selectedProject.isOwner) {
      setMemberError("Only the project owner can add members.");
      return;
    }
    const uid = memberUserId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uid)) {
      setMemberError("Enter a valid Supabase User UUID for the collaborator.");
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from("project_members").upsert(
      { project_id: selectedProject.id, user_id: uid, role: memberRole },
      { onConflict: "project_id,user_id" }
    );
    if (error) {
      setMemberError(error.message);
      return;
    }
    setProjectState(prev =>
      prev.map(p =>
        p.id === selectedProject.id
          ? {
              ...p,
              members: [
                ...p.members.filter(m => m.user_id !== uid),
                { user_id: uid, role: memberRole }
              ]
            }
          : p
      )
    );
    setMemberUserId("");
    setMemberStatus(`Granted ${memberRole} access to ${uid.slice(0, 8)}…`);
  }

  async function removeCollaborator(projectId: string, uid: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("project_members")
      .delete()
      .eq("project_id", projectId)
      .eq("user_id", uid);
    if (error) {
      setMemberError(error.message);
      return;
    }
    setProjectState(prev =>
      prev.map(p =>
        p.id === projectId ? { ...p, members: p.members.filter(m => m.user_id !== uid) } : p
      )
    );
    setMemberStatus("Removed collaborator access.");
  }

  function addReviewNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject || !noteText.trim()) return;
    const item: ReviewNote = {
      id: crypto.randomUUID(),
      projectId: selectedProject.id,
      timecode: noteTimecode.trim() || "00:00:00",
      author: currentUserEmail,
      note: noteText.trim(),
      approved: false,
      createdAt: new Date().toISOString()
    };
    const next = [item, ...notes];
    setNotes(next);
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    setNoteText("");
  }

  function toggleApprove(id: string) {
    const next = notes.map(n => (n.id === id ? { ...n, approved: !n.approved } : n));
    setNotes(next);
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
  }

  function deleteNote(id: string) {
    const next = notes.filter(n => n.id !== id);
    setNotes(next);
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
  }

  const projectNotes = notes.filter(n => n.projectId === selectedProject?.id);

  return (
    <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
      {/* Left: Project Access & Collaborator Invites */}
      <section className="rounded-md border border-[#2a313f] bg-[#1b2028] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#272e3b] pb-3">
          <h2 className="text-[14px] font-medium text-white">Project access & collaborators</h2>
          <select
            value={selectedProject?.id ?? ""}
            onChange={e => setSelectedProjectId(e.target.value)}
            className="h-8 rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
          >
            {projectState.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {selectedProject ? (
          <>
            {selectedProject.isOwner && (
              <form onSubmit={e => void addCollaborator(e)} className="grid gap-2 sm:grid-cols-[1fr_110px_auto]">
                <input
                  value={memberUserId}
                  onChange={e => setMemberUserId(e.target.value)}
                  placeholder="Collaborator Supabase User UUID"
                  className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-3 font-mono text-[11.5px] text-white focus:border-[#555555] focus:outline-none"
                />
                <select
                  value={memberRole}
                  onChange={e => setMemberRole(e.target.value as "editor" | "viewer")}
                  className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#2563eb] px-3.5 text-[12px] font-medium text-white hover:bg-[#3b82f6] cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Grant
                </button>
              </form>
            )}

            {memberError && (
              <div className="rounded-md border border-[#4a2020] bg-[#1a1010] px-3 py-2 text-[12px] text-[#f0a5a5]">
                {memberError}
              </div>
            )}
            {memberStatus && (
              <div className="rounded-md border border-[#1f4230] bg-[#0e1f16] px-3 py-2 text-[12px] text-[#8fd9b2]">
                {memberStatus}
              </div>
            )}

            <div className="divide-y divide-[#1e1e1e] rounded-lg border border-[#2a313f] bg-[#1f242e]">
              <div className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]">
                <div>
                  <div className="font-medium text-white">{currentUserEmail}</div>
                  <div className="text-[11px] text-[#757575]">
                    Updated {formatRelativeDate(selectedProject.updated_at)}
                  </div>
                </div>
                <span className="rounded border border-[#333333] bg-[#202020] px-2 py-0.5 font-mono text-[10px] uppercase text-white">
                  {selectedProject.isOwner ? "OWNER" : "MEMBER"}
                </span>
              </div>

              {selectedProject.members.map(m => (
                <div
                  key={m.user_id}
                  className="flex items-center justify-between px-3.5 py-2.5 text-[12px]"
                >
                  <span className="font-mono text-[#cccccc]">{m.user_id}</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-[#394356] bg-[#252b38] px-2 py-0.5 font-mono text-[10px] uppercase text-[#a1a1a1]">
                      {m.role}
                    </span>
                    {selectedProject.isOwner && (
                      <button
                        type="button"
                        onClick={() => void removeCollaborator(selectedProject.id, m.user_id)}
                        className="text-[#707070] hover:text-[#e56b6f] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Link
              href={`/editor/${selectedProject.id}`}
              className="inline-flex h-8 items-center rounded-md border border-[#394356] bg-[#222834] px-3 text-[12px] text-[#dedede] hover:border-[#4a4a4a]"
            >
              Open {selectedProject.name} in Video Editor →
            </Link>
          </>
        ) : (
          <p className="text-[12.5px] text-[#7a7a7a]">Create a project to manage collaborators.</p>
        )}
      </section>

      {/* Right: Timestamped Review Notes & Approval Workflow */}
      <section className="rounded-md border border-[#2a313f] bg-[#1b2028] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#272e3b] pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#a1a1a1]" />
            <h2 className="text-[14px] font-medium text-white">
              Review notes & approvals ({projectNotes.length})
            </h2>
          </div>
          <span className="font-mono text-[10.5px] text-[#8a8a8a]">
            {projectNotes.filter(n => n.approved).length} resolved
          </span>
        </div>

        <form onSubmit={addReviewNote} className="grid gap-2 sm:grid-cols-[95px_1fr_auto]">
          <input
            value={noteTimecode}
            onChange={e => setNoteTimecode(e.target.value)}
            placeholder="00:01:15"
            className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 font-mono text-[11.5px] text-white"
          />
          <input
            value={noteText}
            onChange={e => setNoteText(e.target.value)}
            placeholder="Add frame-accurate edit note or approval sign-off…"
            className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[12.5px] text-white focus:border-[#555555] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!selectedProject}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-[#2563eb] px-3 text-[12px] font-medium text-white hover:bg-[#3b82f6] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </form>

        <div className="space-y-2 max-h-[340px] overflow-y-auto">
          {projectNotes.length > 0 ? (
            projectNotes.map(item => (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-3 rounded-md border p-3 text-[12.5px] ${
                  item.approved
                    ? "border-[#1f4230] bg-[#101c15]"
                    : "border-[#2c3442] bg-[#202530]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#2c3444] px-1.5 py-0.5 font-mono text-[10.5px] text-white">
                      {item.timecode}
                    </span>
                    <span className="text-[11px] text-[#7a7a7a]">{item.author}</span>
                  </div>
                  <p className={`mt-1.5 ${item.approved ? "text-[#9ecab9] line-through" : "text-[#ececec]"}`}>
                    {item.note}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleApprove(item.id)}
                    title={item.approved ? "Reopen note" : "Mark approved"}
                    className={`rounded p-1 cursor-pointer ${
                      item.approved
                        ? "bg-[#1f4230] text-[#4ec98c]"
                        : "text-[#7a7a7a] hover:text-white"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(item.id)}
                    className="rounded p-1 text-[#707070] hover:text-[#e56b6f] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="py-6 text-center text-[12px] text-[#757575]">
              No review notes logged for this project yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
