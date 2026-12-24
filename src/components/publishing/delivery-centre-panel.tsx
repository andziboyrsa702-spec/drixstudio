"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2, Package, Trash2 } from "lucide-react";
import { formatBytes } from "@/lib/timecode";

type ExportOption = {
  id: string;
  projectId: string;
  projectName: string;
  sizeBytes: number | null;
};

type DeliveryPkg = {
  id: string;
  title: string;
  client_name: string;
  status: string;
  version: number;
  expires_at: string | null;
  revoked_at: string | null;
  downloads?: number;
  views?: number;
  lastClientNote?: string;
  delivery_package_items?: Array<{ id: string; label: string; filename: string; size_bytes: number | null }>;
};

export function DeliveryCentrePanel({ exportsList }: { exportsList: ExportOption[] }) {
  const [packages, setPackages] = useState<DeliveryPkg[]>([]);
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [expiresDays, setExpiresDays] = useState(14);
  const [selectedIds, setSelectedIds] = useState<string[]>(exportsList[0] ? [exportsList[0].id] : []);
  const [creating, setCreating] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  async function loadPackages() {
    const res = await fetch("/api/delivery");
    const json = (await res.json().catch(() => ({}))) as { packages?: DeliveryPkg[] };
    if (Array.isArray(json.packages)) setPackages(json.packages);
  }

  useEffect(() => {
    void loadPackages();
  }, []);

  async function createPackage() {
    if (!title.trim()) {
      setStatusMsg("Enter a delivery package title.");
      return;
    }
    setCreating(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/delivery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          clientName,
          clientEmail,
          notes,
          expiresDays,
          exportIds: selectedIds
        })
      });
      const json = (await res.json().catch(() => ({}))) as { sharePath?: string; error?: string };
      if (!res.ok || !json.sharePath) {
        setStatusMsg(json.error || "Could not create delivery package.");
        return;
      }
      setShareUrl(`${window.location.origin}${json.sharePath}`);
      setTitle("");
      setNotes("");
      setStatusMsg("Created expiring client delivery portal.");
      await loadPackages();
    } finally {
      setCreating(false);
    }
  }

  async function revokePackage(id: string) {
    const res = await fetch("/api/delivery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "revoke" })
    });
    if (res.ok) {
      setStatusMsg("Delivery link revoked.");
      await loadPackages();
    }
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
      <section className="space-y-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#f5f5f7]">
          <Package className="h-4 w-4" /> Create Client Delivery
        </div>
        <label className="block text-[10px] text-[#a1a1aa]">
          Package title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Final Master Delivery v1" className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-white outline-none" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[10px] text-[#a1a1aa]">
            Client name
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-white outline-none" />
          </label>
          <label className="block text-[10px] text-[#a1a1aa]">
            Expiry (days)
            <input type="number" min="1" max="365" value={expiresDays} onChange={(e) => setExpiresDays(Number(e.target.value))} className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-xs text-white outline-none" />
          </label>
        </div>
        <label className="block text-[10px] text-[#a1a1aa]">
          Client email (optional)
          <input value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} type="email" className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-white outline-none" />
        </label>
        <label className="block text-[10px] text-[#a1a1aa]">
          Delivery notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Specs, broadcast clearance or review instructions…" className="mt-1 min-h-16 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-white outline-none" />
        </label>

        <div>
          <div className="mb-1 text-[10px] text-[#a1a1aa]">Include master exports</div>
          <div className="max-h-36 space-y-1 overflow-y-auto rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
            {exportsList.map((exp) => {
              const checked = selectedIds.includes(exp.id);
              return (
                <label key={exp.id} className="flex items-center justify-between gap-2 text-[11px] text-[#f5f5f7] cursor-pointer">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(exp.id) ? prev.filter((x) => x !== exp.id) : [...prev, exp.id]
                        )
                      }
                      className="accent-[#d11a2a]"
                    />
                    <span className="truncate">{exp.projectName}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[9px] text-[#71717a]">{formatBytes(exp.sizeBytes ?? 0)}</span>
                </label>
              );
            })}
            {!exportsList.length && <div className="text-[10px] text-[#71717a]">No completed exports yet.</div>}
          </div>
        </div>

        <button
          type="button"
          disabled={creating}
          onClick={() => void createPackage()}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-[#d11a2a] text-[11px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer"
        >
          <Link2 className="h-3.5 w-3.5" /> {creating ? "Preparing package…" : "Create & Generate Share Link"}
        </button>

        {shareUrl && (
          <div className="flex items-center justify-between gap-2 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-2">
            <span className="truncate font-mono text-[10px] text-[#f5f5f7]">{shareUrl}</span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(shareUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              }}
              className="shrink-0 rounded border border-white/[0.11] px-2 py-0.5 text-[10px] text-white cursor-pointer"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
        )}
        {statusMsg && <p className="text-[10.5px] text-[#a1a1aa]">{statusMsg}</p>}
      </section>

      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
        <div className="border-b border-white/[0.08] px-4 py-3 text-xs font-semibold text-[#f5f5f7]">
          Active &amp; Archived Deliveries ({packages.length})
        </div>
        {packages.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#71717a]">No delivery packages created yet.</div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {packages.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#f5f5f7]">{p.title}</span>
                    <span className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#a1a1aa]">
                      {p.status}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-[#71717a]">
                    {p.client_name && <span>{p.client_name}</span>}
                    <span>{p.delivery_package_items?.length ?? 0} file(s)</span>
                    <span>{p.downloads ?? 0} downloads</span>
                    {p.expires_at && <span>Expires {new Date(p.expires_at).toLocaleDateString()}</span>}
                  </div>
                  {p.lastClientNote && (
                    <div className="mt-1 text-[10.5px] text-[#f5f5f7]">Client note: {p.lastClientNote}</div>
                  )}
                </div>
                {!p.revoked_at && (
                  <button
                    type="button"
                    onClick={() => void revokePackage(p.id)}
                    className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] px-2 text-[10px] text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
