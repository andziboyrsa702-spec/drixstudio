"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Link2, Lock, RefreshCw, Shield, X } from "lucide-react";
import {
  SHARE_ACCESS_TYPES,
  SHARE_PERMISSIONS,
  type ShareAccessType,
  type SharePermission,
} from "@/lib/project-sharing-types";

type ShareLinkSummary = {
  id: string;
  label: string;
  accessType: ShareAccessType;
  permission: SharePermission;
  allowedEmails: string[];
  hasPassword: boolean;
  allowDownloads: boolean;
  allowComments: boolean;
  expiresAt: string | null;
  revokedAt: string | null;
  accessCount: number;
};

type ShareComment = {
  id: string;
  reviewer_name: string;
  reviewer_email: string;
  time_seconds: number;
  body: string;
  decision: string;
  project_version: number;
  created_at: string;
};

export function ProjectShareModal({
  projectId,
  projectName,
  onClose,
}: {
  projectId: string;
  projectName: string;
  onClose: () => void;
}) {
  const [links, setLinks] = useState<ShareLinkSummary[]>([]);
  const [comments, setComments] = useState<ShareComment[]>([]);
  const [migrationPending, setMigrationPending] = useState(false);

  const [label, setLabel] = useState("Client Review Link");
  const [accessType, setAccessType] = useState<ShareAccessType>("client_review");
  const [permission, setPermission] = useState<SharePermission>("review");
  const [allowedEmails, setAllowedEmails] = useState("");
  const [password, setPassword] = useState("");
  const [expiresDays, setExpiresDays] = useState(14);
  const [allowDownloads, setAllowDownloads] = useState(false);
  const [allowComments, setAllowComments] = useState(true);

  const [freshUrl, setFreshUrl] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const loadLinks = useCallback(async () => {
    try {
      const res = await fetch(`/api/share?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setLinks(Array.isArray(data.links) ? data.links : []);
        setComments(Array.isArray(data.comments) ? data.comments : []);
        setMigrationPending(Boolean(data.migrationPending));
      }
    } catch {
      // ignore
    }
  }, [projectId]);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  async function createLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setStatus(""); setFreshUrl("");
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          label,
          accessType,
          permission,
          allowedEmails,
          password,
          expiresDays,
          allowDownloads,
          allowComments,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create share link.");
      setFreshUrl(data.shareUrl || "");
      setPassword("");
      setStatus("Secure link created. Copy it now — raw tokens are never stored.");
      void loadLinks();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not create link.");
    } finally { setBusy(false); }
  }

  async function patchLink(id: string, patch: Record<string, unknown>) {
    const res = await fetch("/api/share", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.shareUrl) setFreshUrl(data.shareUrl);
      setStatus(patch.revoke ? "Link revoked immediately." : patch.regenerate ? "Token regenerated. Copy the new link." : "Link updated.");
      void loadLinks();
    }
  }

  const fieldCls = "h-9 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 text-[12px] text-white";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-6 space-y-5">
        <div className="flex items-start justify-between gap-2 border-b border-white/[0.08] pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-[16px] font-semibold text-white"><Link2 className="h-4 w-4 text-[#ff453a]" /> Share &ldquo;{projectName}&rdquo;</h2>
            <p className="mt-0.5 text-[12px] text-[#71717a]">Cryptographic SHA-256 hashed tokens with expiry, revocation, optional password and audit history.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#71717a] hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
        </div>

        {migrationPending && (
          <div className="rounded border border-[#ffd60a]/40 bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11.5px] text-[#ffd60a]">
            Persistent share links are temporarily unavailable. Please try again later.
          </div>
        )}

        {freshUrl && (
          <div className="rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-3 space-y-1.5">
            <div className="text-[11px] font-medium text-white">Copy your one-time link (only the hash is persisted)</div>
            <div className="flex gap-2">
              <input readOnly value={freshUrl} className="h-8 flex-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 font-mono text-[11px] text-[#f5f5f7]" />
              <button type="button" onClick={() => void navigator.clipboard.writeText(freshUrl)} className="inline-flex h-8 items-center gap-1 rounded bg-[#d11a2a] px-3 text-[11.5px] font-medium text-white cursor-pointer"><Copy className="h-3.5 w-3.5" /> Copy</button>
            </div>
          </div>
        )}

        {status && <p role="status" className="text-[12px] text-[#30d158]">{status}</p>}

        <form onSubmit={e => void createLink(e)} className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1"><span className="text-[11px] text-[#a1a1aa]">Link Label</span><input value={label} onChange={e => setLabel(e.target.value)} className={fieldCls} /></label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#a1a1aa]">General Access</span>
              <select value={accessType} onChange={e => setAccessType(e.target.value as ShareAccessType)} className={fieldCls}>
                {SHARE_ACCESS_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#a1a1aa]">Permission</span>
              <select value={permission} disabled={accessType === "public_preview"} onChange={e => setPermission(e.target.value as SharePermission)} className={fieldCls}>
                {SHARE_PERMISSIONS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#a1a1aa]">Expires In (days)</span>
              <input type="number" min={1} max={365} value={expiresDays} onChange={e => setExpiresDays(Number(e.target.value))} className={fieldCls} />
            </label>
            <label className="space-y-1">
              <span className="flex items-center gap-1 text-[11px] text-[#a1a1aa]"><Lock className="h-3 w-3" /> Optional Password</span>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 4 chars (scrypt hashed)" className={fieldCls} />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#a1a1aa]">Restrict Emails (optional, comma-separated)</span>
              <input value={allowedEmails} onChange={e => setAllowedEmails(e.target.value)} placeholder="client@company.com" className={fieldCls} />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4 text-[11.5px] text-[#f5f5f7]">
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={allowComments} onChange={e => setAllowComments(e.target.checked)} className="accent-[#d11a2a]" />Allow comments</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={allowDownloads} onChange={e => setAllowDownloads(e.target.checked)} className="accent-[#d11a2a]" />Allow downloads</label>
            </div>
            <button disabled={busy} className="h-8 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer">
              {busy ? "Creating…" : "Create Secure Link"}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#f5f5f7]"><Shield className="h-3.5 w-3.5" /> Active & Past Links ({links.length})</div>
          <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08]">
            {links.map(l => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[11.5px]">
                <div>
                  <div className="font-medium text-white">{l.label} {l.hasPassword && <span className="ml-1 font-mono text-[9.5px] text-[#ffd60a]">PW</span>}</div>
                  <div className="font-mono text-[10px] text-[#71717a]">
                    {l.accessType} · {l.permission} · {l.accessCount} views{l.revokedAt ? " · REVOKED" : l.expiresAt ? ` · Exp ${new Date(l.expiresAt).toLocaleDateString()}` : ""}
                  </div>
                </div>
                {!l.revokedAt && (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => void patchLink(l.id, { regenerate: true })} className="inline-flex items-center gap-1 text-[#a1a1aa] hover:text-white cursor-pointer"><RefreshCw className="h-3 w-3" /> Regenerate</button>
                    <button type="button" onClick={() => void patchLink(l.id, { revoke: true })} className="text-[#ff453a] hover:underline cursor-pointer">Revoke</button>
                  </div>
                )}
              </div>
            ))}
            {links.length === 0 && <p className="p-4 text-[11.5px] text-[#71717a]">No share links created yet.</p>}
          </div>
        </div>

        {comments.length > 0 && (
          <div className="space-y-2 border-t border-white/[0.08] pt-3">
            <div className="text-[12px] font-medium text-[#f5f5f7]">Recent Client Feedback ({comments.length})</div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto">
              {comments.map(c => (
                <div key={c.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11.5px]">
                  <div className="flex justify-between font-mono text-[10px] text-[#71717a]">
                    <span>{c.reviewer_name} · v{c.project_version} · {c.time_seconds}s</span>
                    <span className="uppercase text-[#f5f5f7]">{c.decision}</span>
                  </div>
                  <p className="mt-1 text-[#f5f5f7]">{c.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
