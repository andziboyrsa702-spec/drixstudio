"use client";

import { useEffect, useState } from "react";
import { ArrowDownToLine, BookOpen, Check, Copy, Link2, Printer, Trash2 } from "lucide-react";
import {
  buildContrastMatrix,
  buildTypeScale,
  exportBrandHtmlSpecSheet,
  formatCmyk,
  formatHsl,
  generateTonalScale,
  normalizeHex,
  slugifyBrandName,
  type BrandKit,
  type BrandLogoAsset
} from "@/lib/brand-engine";
import { buildGradientCss } from "@/lib/brand-intelligence";

type Publication = {
  id: string;
  title: string;
  version: number;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

type Props = {
  kit: BrandKit;
  assets: BrandLogoAsset[];
  onStatus: (msg: string) => void;
};

export function BrandBookPanel({ kit, assets, onStatus }: Props) {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [newShareUrl, setNewShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const i = kit.identity;
  const matrix = buildContrastMatrix(i.palette);
  const typeScale = buildTypeScale(i.typography.baseSizePx ?? 16, i.typography.scaleRatio ?? 1.25);
  const accentScale = generateTonalScale(i.accentColor);
  const primaryLogo = assets.find((a) => a.id === i.logoVariants[0]?.assetId) ?? null;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/brand/book?kitId=${encodeURIComponent(kit.id)}`)
      .then((res) => res.json())
      .then((json: { publications?: Publication[] }) => {
        if (!cancelled && Array.isArray(json.publications)) setPublications(json.publications);
      })
      .catch(() => {
        /* ignore unmigrated */
      });
    return () => {
      cancelled = true;
    };
  }, [kit.id]);

  async function publishShareLink() {
    setPublishing(true);
    try {
      const res = await fetch("/api/brand/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandKitId: kit.id, expiresDays: 30 })
      });
      const json = (await res.json()) as { sharePath?: string; publication?: Publication; error?: string };
      if (!res.ok || !json.sharePath) {
        onStatus(json.error || "Could not create share link.");
        return;
      }
      const fullUrl = `${window.location.origin}${json.sharePath}`;
      setNewShareUrl(fullUrl);
      if (json.publication) setPublications((prev) => [json.publication!, ...prev]);
      onStatus("Published expiring read-only Living Brand Book link.");
    } finally {
      setPublishing(false);
    }
  }

  async function revokeLink(id: string) {
    const res = await fetch(`/api/brand/book?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setPublications((prev) => prev.map((p) => (p.id === id ? { ...p, revoked_at: new Date().toISOString() } : p)));
      onStatus("Revoked Brand Book share link.");
    }
  }

  function downloadHtml() {
    const html = exportBrandHtmlSpecSheet(
      kit,
      assets.filter((a) => a.metadata?.brand_kit_id === kit.id).map((a) => ({
        name: a.original_filename,
        mimeType: a.mime_type,
        project: a.projectName
      }))
    );
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugifyBrandName(kit.name)}-living-brand-book.html`;
    a.click();
    URL.revokeObjectURL(url);
    onStatus("Downloaded standalone Living Brand Book HTML.");
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="brand-no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-4 py-3">
        <div>
          <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5f5f7]">
            <BookOpen className="h-4 w-4" /> Living Brand Book
          </h3>
          <p className="mt-0.5 text-[11px] text-[#71717a]">
            Always synchronized to {kit.name} v{kit.version}. Print directly to PDF or publish a revocable read-only share link.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadHtml}
            className="inline-flex h-8 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-[#f5f5f7] cursor-pointer"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" /> HTML
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-8 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] text-[#f5f5f7] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
          <button
            type="button"
            disabled={publishing}
            onClick={() => void publishShareLink()}
            className="inline-flex h-8 items-center gap-1 rounded bg-[#d11a2a] px-3 text-[11px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" /> {publishing ? "Publishing…" : "Publish Share Link"}
          </button>
        </div>
      </div>

      {newShareUrl && (
        <div className="brand-no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-3.5 py-2.5 text-[11px]">
          <span className="truncate font-mono text-[#f5f5f7]">{newShareUrl}</span>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(newShareUrl);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 text-[10px] text-white cursor-pointer"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "Copied" : "Copy Link"}
          </button>
        </div>
      )}

      {/* Interactive Live Book Preview (White Editorial Paper) */}
      <article className="mx-auto max-w-4xl rounded-lg border border-white/[0.16] bg-white p-8 text-[#71717a] shadow-2xl sm:p-12">
        <header className="border-b border-white/[0.16] pb-8">
          <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#71717a]">
            DRIX Living Brand Book · v{kit.version} · {kit.status.toUpperCase()}
          </div>
          <div className="mt-4 flex items-center justify-between gap-6">
            <div>
              <h1 className="text-4xl font-bold tracking-tight" style={{ fontFamily: `'${i.typography.heading}', Inter, sans-serif` }}>
                {kit.name}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-[#71717a]">
                {kit.description || "Central creative identity manual synchronized with approved production tokens."}
              </p>
            </div>
            {primaryLogo?.signedUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={primaryLogo.signedUrl} alt={kit.name} className="max-h-16 max-w-[140px] object-contain" />
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-4 font-mono text-[10px] uppercase text-[#71717a]">
            <span>{i.palette.length} Colour Tokens</span>
            <span>{i.gradients?.length ?? 0} Approved Gradients</span>
            <span>WCAG AA {matrix.passingAaPairs}/{matrix.totalDistinctPairs}</span>
          </div>
        </header>

        {i.positioning && (
          <section className="border-b border-white/[0.16] py-8">
            <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#71717a]">01 · Brand Positioning &amp; Voice</div>
            <p className="mt-3 text-lg font-medium text-[#71717a]">{i.positioning.elevatorPitch}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded border border-white/[0.16] p-3.5">
                <div className="font-mono text-[9px] uppercase text-[#71717a]">Mission</div>
                <p className="mt-1 text-xs text-[#71717a]">{i.positioning.mission}</p>
              </div>
              <div className="rounded border border-white/[0.16] p-3.5">
                <div className="font-mono text-[9px] uppercase text-[#71717a]">Archetype &amp; Tone</div>
                <p className="mt-1 text-xs text-[#71717a]">{i.positioning.archetype} — {i.voice.tone}</p>
              </div>
            </div>
          </section>
        )}

        <section className="border-b border-white/[0.16] py-8">
          <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#71717a]">02 · Colour System &amp; Gradients</div>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {i.palette.map((c, idx) => (
              <div key={`${idx}-${c.name}`} className="overflow-hidden rounded border border-white/[0.16]">
                <div className="h-20" style={{ backgroundColor: normalizeHex(c.hex) }} />
                <div className="p-2.5">
                  <div className="text-xs font-semibold">{c.name}</div>
                  <div className="font-mono text-[10px] text-[#71717a]">{normalizeHex(c.hex)}</div>
                  <div className="font-mono text-[9px] text-[#71717a]">{formatHsl(c.hex)}</div>
                  <div className="font-mono text-[9px] text-[#71717a]">{formatCmyk(c.hex)}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-6 gap-1 sm:grid-cols-11">
            {accentScale.map((stop) => (
              <div key={stop.step}>
                <div className="h-8 rounded-sm border border-black/10" style={{ backgroundColor: stop.hex }} />
                <div className="mt-1 font-mono text-[8px] text-[#71717a]">{stop.step}</div>
              </div>
            ))}
          </div>
          {(i.gradients?.length ?? 0) > 0 && (
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {i.gradients!.map((g) => (
                <div key={g.id} className="overflow-hidden rounded border border-white/[0.16]">
                  <div className="h-16" style={{ backgroundImage: buildGradientCss(g) }} />
                  <div className="p-2.5">
                    <div className="text-xs font-semibold">{g.name}</div>
                    <div className="font-mono text-[9px] text-[#71717a]">{g.usage}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border-b border-white/[0.16] py-8">
          <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#71717a]">03 · Typography Hierarchy</div>
          <div className="mt-4 divide-y divide-white/[0.16]">
            {typeScale.map((s) => (
              <div key={s.role} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:gap-5">
                <span className="w-28 shrink-0 font-mono text-[10px] text-[#71717a]">{s.label} · {s.px}px</span>
                <span style={{ fontSize: `${Math.min(s.px, 34)}px`, lineHeight: s.lineHeight, fontWeight: s.weight }}>
                  {s.sample}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="pt-8">
          <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#71717a]">04 · Logo &amp; Usage Rules</div>
          <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-[#71717a]">{i.guidelines}</p>
        </section>
      </article>

      {/* Published Share Links */}
      {publications.length > 0 && (
        <section className="brand-no-print rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
          <h4 className="text-xs font-semibold text-[#f5f5f7]">Published Share Links</h4>
          <div className="mt-2 space-y-1.5">
            {publications.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11px]">
                <div>
                  <span className="font-medium text-[#f5f5f7]">{p.title}</span>
                  <span className="ml-2 font-mono text-[9px] text-[#71717a]">
                    {p.revoked_at ? "Revoked" : p.expires_at ? `Expires ${new Date(p.expires_at).toLocaleDateString()}` : "Active"}
                  </span>
                </div>
                {!p.revoked_at && (
                  <button
                    type="button"
                    onClick={() => void revokeLink(p.id)}
                    className="inline-flex items-center gap-1 rounded border border-white/[0.08] px-2 py-1 text-[10px] text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
