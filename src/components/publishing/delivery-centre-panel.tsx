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
      <section className="space-y-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        <div className="flex items-center gap-2 text-[14px] font-semibold tracking-[-0.015em] text-[#fbf9fc]">
          <Package className="h-4 w-4 text-[#ff5468]" /> Create Client Delivery
        </div>
        <label className="block text-[11px] font-medium text-[#b3aab6]">
          Package title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Final Master Delivery v1" className="mt-1 h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-xs text-white placeholder:text-[#7f7682] outline-none focus:border-[#ff5468]/60" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[11px] font-medium text-[#b3aab6]">
            Client name
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} className="mt-1 h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-xs text-white outline-none focus:border-[#ff5468]/60" />
          </label>
          <label className="block text-[11px] font-medium text-[#b3aab6]">
            Expiry (days)
            <input type="number" min="1" max="365" value={expiresDays} onChange={(e) => setExpiresDays(Number(e.target.value))} className="mt-1 h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 font-mono text-xs text-white outline-none focus:border-[#ff5468]/60" />
          </label>
        </div>
        <label className="block text-[11px] font-medium text-[#b3aab6]">
          Client email (optional)
          <input value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} type="email" className="mt-1 h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-xs text-white outline-none focus:border-[#ff5468]/60" />
        </label>
        <label className="block text-[11px] font-medium text-[#b3aab6]">
          Delivery notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Specs, broadcast clearance or review instructions…" className="mt-1 min-h-16 w-full rounded-[12px] border border-white/[0.11] bg-black/30 p-3 text-xs text-white placeholder:text-[#7f7682] outline-none focus:border-[#ff5468]/60" />
        </label>

        <div>
          <div className="mb-1 text-[11px] font-medium text-[#b3aab6]">Include master exports</div>
          <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-[14px] border border-white/[0.10] bg-black/30 p-2.5">
            {exportsList.map((exp) => {
              const checked = selectedIds.includes(exp.id);
              return (
                <label key={exp.id} className="flex items-center justify-between gap-2 text-[11px] text-[#fbf9fc] cursor-pointer">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(exp.id) ? prev.filter((x) => x !== exp.id) : [...prev, exp.id]
                        )
                      }
                      className="accent-[#ff5468]"
                    />
                    <span className="truncate">{exp.projectName}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[9.5px] text-[#9a909e]">{formatBytes(exp.sizeBytes ?? 0)}</span>
                </label>
              );
            })}
            {!exportsList.length && <div className="text-[10.5px] text-[#7f7682]">No completed exports yet.</div>}
          </div>
        </div>

        <button
          type="button"
          disabled={creating}
          onClick={() => void createPackage()}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_10px_24px_-6px_rgba(224,32,58,0.6)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
        >
          <Link2 className="h-3.5 w-3.5" /> {creating ? "Preparing package…" : "Create & Generate Share Link"}
        </button>

        {shareUrl && (
          <div className="flex items-center justify-between gap-2 rounded-[12px] border border-white/[0.11] bg-black/30 px-3 py-2">
            <span className="truncate font-mono text-[10px] text-[#fbf9fc]">{shareUrl}</span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(shareUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              }}
              className="shrink-0 rounded-full border border-white/[0.14] bg-white/[0.08] px-2.5 py-1 text-[10px] text-white hover:bg-white/[0.14] cursor-pointer"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
        )}
        {statusMsg && <p className="text-[11px] text-[#b3aab6]">{statusMsg}</p>}
      </section>

      <section className="overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        <div className="border-b border-white/[0.09] px-5 py-3.5 text-[14px] font-semibold tracking-[-0.015em] text-[#fbf9fc]">
          Active &amp; Archived Deliveries ({packages.length})
        </div>
        {packages.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#9a909e]">No delivery packages created yet.</div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {packages.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-white/[0.03]">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] font-medium text-[#fbf9fc]">{p.title}</span>
                    <span className="rounded-full border border-white/[0.12] bg-white/[0.07] px-2 py-0.5 font-mono text-[9px] uppercase text-[#d8cedb]">
                      {p.status}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-[#9a909e]">
                    {p.client_name && <span>{p.client_name}</span>}
                    <span>{p.delivery_package_items?.length ?? 0} file(s)</span>
                    <span>{p.downloads ?? 0} downloads</span>
                    {p.expires_at && <span>Expires {new Date(p.expires_at).toLocaleDateString()}</span>}
                  </div>
                  {p.lastClientNote && (
                    <div className="mt-1 text-[11px] text-[#fbf9fc]">Client note: {p.lastClientNote}</div>
                  )}
                </div>
                {!p.revoked_at && (
                  <button
                    type="button"
                    onClick={() => void revokePackage(p.id)}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.05] px-3 text-[10.5px] text-[#b3aab6] hover:bg-white/[0.10] hover:text-[#ff5468] cursor-pointer"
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
