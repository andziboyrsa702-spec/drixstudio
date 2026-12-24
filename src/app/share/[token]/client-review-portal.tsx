"use client";

import { useState } from "react";
import { CheckCircle2, Download, Lock, MessageSquare, XCircle } from "lucide-react";
import { formatBytes } from "@/lib/timecode";

type AssetItem = { id: string; name: string; mediaType: string; sizeBytes: number | null; previewUrl: string | null };
type CommentItem = { id: string; reviewer_name: string; time_seconds: number; body: string; decision: string; project_version: number; created_at: string };
type VersionItem = { version_number: number; label: string; summary: string; created_at: string };

export function ClientReviewPortal({
  token,
  projectName,
  label,
  requiresPassword,
  requiresEmail,
}: {
  token: string;
  projectName: string;
  label: string;
  requiresPassword: boolean;
  requiresEmail: boolean;
}) {
  const [unlocked, setUnlocked] = useState(!requiresPassword && !requiresEmail);
  const [password, setPassword] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerEmail, setReviewerEmail] = useState("");
  const [gateError, setGateError] = useState("");
  const [busy, setBusy] = useState(false);

  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [perms, setPerms] = useState({ canDownload: false, canComment: false, canApprove: false });
  const [note, setNote] = useState("");
  const [timeSec, setTimeSec] = useState("0");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  async function unlockPortal(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setGateError("");
    try {
      const res = await fetch(`/api/share/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unlock", password, reviewerName, reviewerEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.reason === "password_required") throw new Error("Incorrect or missing link password.");
        if (data.reason === "email_restricted") throw new Error("This link is restricted to named email addresses.");
        throw new Error(data.error || "Access denied.");
      }
      setAssets(data.assets ?? []);
      setComments(data.comments ?? []);
      setVersions(data.versions ?? []);
      setPerms(data.permissions ?? { canDownload: false, canComment: false, canApprove: false });
      setUnlocked(true);
    } catch (err) {
      setGateError(err instanceof Error ? err.message : "Could not open review link.");
    } finally { setBusy(false); }
  }

  async function submitDecision(decision: "note" | "approved" | "changes_requested" | "rejected") {
    if (!note.trim()) { setFeedbackMsg("Add a short note explaining your comment or decision."); return; }
    setBusy(true); setFeedbackMsg("");
    try {
      const res = await fetch(`/api/share/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "comment",
          decision,
          body: note.trim(),
          timeSeconds: Number(timeSec) || 0,
          projectVersion: versions[0]?.version_number ?? 1,
          password,
          reviewerName: reviewerName || "Client Reviewer",
          reviewerEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit review.");
      setComments(prev => [data.comment, ...prev]);
      setNote("");
      setFeedbackMsg(decision === "note" ? "Comment added." : `Decision recorded: ${decision.replace("_", " ")}.`);
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : "Submission failed.");
    } finally { setBusy(false); }
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-7 space-y-4">
        <div className="flex items-center gap-2 text-[15px] font-semibold text-white"><Lock className="h-4 w-4 text-[#ff453a]" /> Protected Review Link</div>
        <p className="text-[12.5px] text-[#a1a1aa]">{projectName} — {label}</p>
        <form onSubmit={e => void unlockPortal(e)} className="space-y-3">
          <input value={reviewerName} onChange={e => setReviewerName(e.target.value)} placeholder="Your name" className="h-9 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 text-[12.5px] text-white" />
          {requiresEmail && <input type="email" required value={reviewerEmail} onChange={e => setReviewerEmail(e.target.value)} placeholder="Invited email address" className="h-9 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 text-[12.5px] text-white" />}
          {requiresPassword && <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Link password" className="h-9 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 text-[12.5px] text-white" />}
          {gateError && <p role="alert" className="text-[12px] text-[#ff453a]">{gateError}</p>}
          <button disabled={busy} className="h-9 w-full rounded bg-[#d11a2a] text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">{busy ? "Verifying…" : "Open Review Portal"}</button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-6 py-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#71717a]">DRIX Studio · Client Review Portal</div>
        <h1 className="mt-1.5 text-2xl font-semibold text-white">{projectName}</h1>
        <p className="mt-0.5 text-[12.5px] text-[#a1a1aa]">{label}</p>
        {assets.length === 0 && (
          <button type="button" onClick={() => void unlockPortal()} className="mt-3 h-8 rounded bg-[#d11a2a] px-4 text-[12px] font-medium text-white cursor-pointer">
            Load Preview Assets
          </button>
        )}
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="space-y-3">
          {assets.map(a => (
            <div key={a.id} className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-medium text-white">{a.name}</div>
                  <div className="font-mono text-[10.5px] text-[#71717a]">{a.mediaType} · {formatBytes(a.sizeBytes ?? 0)}</div>
                </div>
                {perms.canDownload && a.previewUrl && (
                  <a href={a.previewUrl} download={a.name} className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.11] px-2.5 text-[11px] text-white"><Download className="h-3 w-3" /> Download</a>
                )}
              </div>
              {a.previewUrl && a.mediaType === "video" && (
                <video src={a.previewUrl} controls controlsList={perms.canDownload ? undefined : "nodownload"} className="w-full rounded bg-black" />
              )}
              {a.previewUrl && a.mediaType === "audio" && (
                <audio src={a.previewUrl} controls controlsList={perms.canDownload ? undefined : "nodownload"} className="w-full" />
              )}
              {a.previewUrl && a.mediaType === "image" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.previewUrl} alt={a.name} className="max-h-96 rounded object-contain bg-black" />
              )}
            </div>
          ))}
        </section>

        <aside className="space-y-4">
          {(perms.canComment || perms.canApprove) && (
            <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-white"><MessageSquare className="h-4 w-4" /> Review & Sign-Off</div>
              <input value={reviewerName} onChange={e => setReviewerName(e.target.value)} placeholder="Your name" className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[12px] text-white" />
              <input type="number" min={0} value={timeSec} onChange={e => setTimeSec(e.target.value)} placeholder="Timestamp (seconds)" className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 font-mono text-[12px] text-white" />
              <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Leave feedback, change requests or approval note…" className="w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[12px] text-white" />
              <div className="flex flex-wrap gap-1.5">
                {perms.canComment && <button type="button" disabled={busy} onClick={() => void submitDecision("note")} className="h-8 flex-1 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-white cursor-pointer">Comment</button>}
                {perms.canApprove && (
                  <>
                    <button type="button" disabled={busy} onClick={() => void submitDecision("approved")} className="inline-flex h-8 items-center gap-1 rounded border border-[#30d158]/35 bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-[#30d158] cursor-pointer"><CheckCircle2 className="h-3 w-3" /> Approve</button>
                    <button type="button" disabled={busy} onClick={() => void submitDecision("changes_requested")} className="h-8 rounded border border-[#ffd60a]/40 bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] text-[#ffd60a] cursor-pointer">Changes</button>
                    <button type="button" disabled={busy} onClick={() => void submitDecision("rejected")} className="inline-flex h-8 items-center gap-1 rounded border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-[#ff453a] cursor-pointer"><XCircle className="h-3 w-3" /> Reject</button>
                  </>
                )}
              </div>
              {feedbackMsg && <p className="text-[11px] text-[#30d158]">{feedbackMsg}</p>}
            </div>
          )}

          <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
            <div className="text-[12.5px] font-semibold text-white">Review History ({comments.length})</div>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {comments.map(c => (
                <div key={c.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[11.5px]">
                  <div className="flex justify-between font-mono text-[10px] text-[#71717a]"><span>{c.reviewer_name} · {c.time_seconds}s</span><span className="uppercase text-[#f5f5f7]">{c.decision}</span></div>
                  <p className="mt-1 text-[#f5f5f7]">{c.body}</p>
                </div>
              ))}
              {comments.length === 0 && <p className="text-[11px] text-[#71717a]">No feedback recorded yet.</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
