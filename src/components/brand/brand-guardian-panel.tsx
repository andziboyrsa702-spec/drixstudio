"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  History,
  ShieldAlert,
  ShieldCheck,
  Upload
} from "lucide-react";
import { extractDominantColorsFromRgba, type BrandKit } from "@/lib/brand-engine";
import type { GuardianFinding, NearestColorMatch } from "@/lib/brand-intelligence";

type CreativeType = "poster" | "ad" | "thumbnail" | "social" | "presentation" | "other";

type AuditRecord = {
  id: string;
  creative_name: string;
  creative_type: CreativeType;
  overall_score: number;
  pillar_scores: { colour: number; contrast: number; voice: number; asset: number; layout: number };
  findings: GuardianFinding[];
  corrections: Array<{ label: string; fromHex?: string; toHex?: string; action: string }>;
  measured_metrics?: {
    width?: number;
    height?: number;
    colorMatches?: NearestColorMatch[];
  };
  provider_meta?: {
    usedVision?: boolean;
    model?: string;
    note?: string;
    logoDetected?: boolean | null;
    logoVariationAssessment?: string;
    typographyAssessment?: string;
  };
  created_at: string;
};

type Props = {
  kit: BrandKit;
  onStatus: (msg: string) => void;
};

export function BrandGuardianPanel({ kit, onStatus }: Props) {
  const [creativeType, setCreativeType] = useState<CreativeType>("poster");
  const [copyText, setCopyText] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [imageDims, setImageDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [activeAudit, setActiveAudit] = useState<AuditRecord | null>(null);
  const [history, setHistory] = useState<AuditRecord[]>([]);
  const [showBoxes, setShowBoxes] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/brand/guardian?kitId=${encodeURIComponent(kit.id)}`)
      .then((res) => res.json())
      .then((json: { audits?: AuditRecord[] }) => {
        if (!cancelled && Array.isArray(json.audits)) setHistory(json.audits);
      })
      .catch(() => {
        /* ignore offline/unmigrated */
      });
    return () => {
      cancelled = true;
    };
  }, [kit.id]);

  async function runAudit(file: File) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024) {
      setError("Upload a PNG, JPEG or WebP creative under 12 MB.");
      return;
    }
    setError("");
    setAnalyzing(true);
    setFileName(file.name);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });
      setPreviewUrl(dataUrl);

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image could not be decoded."));
        img.src = dataUrl;
      });
      const naturalW = img.naturalWidth || 0;
      const naturalH = img.naturalHeight || 0;
      setImageDims({ w: naturalW, h: naturalH });

      // Sample dominant colors locally via Canvas2D
      const maxSampleDim = 120;
      const scale = Math.min(1, maxSampleDim / Math.max(naturalW || 1, naturalH || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((naturalW || 1) * scale));
      canvas.height = Math.max(1, Math.round((naturalH || 1) * scale));
      const ctx = canvas.getContext("2d");
      let extractedHexes: string[] = [];
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        extractedHexes = extractDominantColorsFromRgba(
          ctx.getImageData(0, 0, canvas.width, canvas.height).data,
          6
        );
      }

      // Send scaled JPEG to server Vision API to stay well under payload caps
      const vScale = Math.min(1, 1024 / Math.max(naturalW || 1, naturalH || 1));
      const vCanvas = document.createElement("canvas");
      vCanvas.width = Math.max(1, Math.round((naturalW || 1) * vScale));
      vCanvas.height = Math.max(1, Math.round((naturalH || 1) * vScale));
      const vCtx = vCanvas.getContext("2d");
      let visionDataUrl = dataUrl;
      if (vCtx) {
        vCtx.drawImage(img, 0, 0, vCanvas.width, vCanvas.height);
        visionDataUrl = vCanvas.toDataURL("image/jpeg", 0.82);
      }

      const res = await fetch("/api/brand/guardian", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kitId: kit.id,
          creativeName: file.name,
          creativeType,
          extractedHexes,
          width: naturalW,
          height: naturalH,
          mimeType: file.type,
          copyText,
          imageDataUrl: visionDataUrl
        })
      });

      const json = (await res.json()) as { audit?: AuditRecord; error?: string; persisted?: boolean };
      if (!res.ok || !json.audit) {
        throw new Error(json.error || "Brand Guardian analysis failed.");
      }

      setActiveAudit(json.audit);
      setHistory((prev) => [json.audit!, ...prev].slice(0, 20));
      onStatus(
        `Brand Guardian scored "${file.name}" ${json.audit.overall_score}/100${json.persisted ? " (saved)" : ""}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze creative.");
    } finally {
      setAnalyzing(false);
    }
  }

  function downloadReport() {
    if (!activeAudit) return;
    const blob = new Blob([JSON.stringify(activeAudit, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `brand-guardian-${activeAudit.creative_name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function openFixInDesigner() {
    if (!activeAudit) return;
    const design = {
      id: `guardian-fix-${crypto.randomUUID()}`,
      name: `Guardian Fix — ${activeAudit.creative_name}`,
      category: creativeType === "thumbnail" ? "News" : "Events",
      variant: "full-screen",
      eyebrow: kit.name.toUpperCase(),
      title: kit.identity.lowerThirdTitle || kit.name,
      subtitle: kit.identity.lowerThirdSubtitle || "Approved brand tokens applied",
      brandLabel: kit.name.slice(0, 26),
      accent: kit.identity.accentColor,
      background: kit.identity.surfaceColor,
      foreground: kit.identity.textColor,
      muted: kit.identity.primaryColor,
      showLogo: true,
      showEyebrow: true,
      showSubtitle: true,
      titleScale: 100,
      titleY: 540,
      aspectRatio: creativeType === "thumbnail" || creativeType === "presentation" ? "16:9" : "4:5",
      fontFamily: kit.identity.fontFamily
    };
    try {
      localStorage.setItem("drix_graphic_template_handoff_v1", JSON.stringify(design));
      window.location.href = "/templates/graphics";
    } catch {
      onStatus("Could not open Graphics Designer handoff.");
    }
  }

  const bboxFindings = (activeAudit?.findings ?? []).filter((f) => f.bbox);

  return (
    <div className="space-y-3">
      {/* Upload & Parameters */}
      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5f5f7]">
              <ShieldCheck className="h-4 w-4" /> Consistency Review
            </h3>
            <p className="mt-0.5 text-[11px] text-[#71717a]">
              Upload any poster, ad, social graphic, slide or thumbnail to verify colour accuracy, contrast, resolution, framing and voice alignment.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={creativeType}
              onChange={(e) => setCreativeType(e.target.value as CreativeType)}
              className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none [color-scheme:dark]"
            >
              <option value="poster">Type: Poster</option>
              <option value="thumbnail">Type: Video Thumbnail</option>
              <option value="social">Type: Social Graphic</option>
              <option value="ad">Type: Advertisement</option>
              <option value="presentation">Type: Presentation Slide</option>
              <option value="other">Type: Other</option>
            </select>
            <button
              type="button"
              disabled={analyzing}
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-3 text-[11px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" /> {analyzing ? "Reviewing brand consistency…" : "Upload & Review"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void runAudit(f);
                e.currentTarget.value = "";
              }}
            />
          </div>
        </div>

        <label className="mt-3 block text-[10px] text-[#a1a1aa]">
          Optional headline / caption copy from the creative (checked against tone, keywords &amp; avoid list)
          <textarea
            value={copyText}
            onChange={(e) => setCopyText(e.target.value)}
            placeholder="Paste headline or ad copy to evaluate voice compliance…"
            className="mt-1 min-h-14 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-[11px] text-[#f5f5f7] outline-none focus:border-white/[0.16]"
          />
        </label>

        {error && (
          <div role="alert" className="mt-2 rounded border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11px] text-[#ff453a]">
            {error}
          </div>
        )}
      </section>

      {/* Active Audit Workspace */}
      {activeAudit && (
        <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_380px]">
          <section className="space-y-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#f5f5f7]">{activeAudit.creative_name || fileName}</div>
                <div className="font-mono text-[10px] text-[#71717a]">
                  {imageDims.w > 0 ? `${imageDims.w}×${imageDims.h} px · ` : ""}
                  {activeAudit.provider_meta?.usedVision ? "Visual & Metric Review" : "Measured Colour & Rule Review"}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {bboxFindings.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowBoxes((v) => !v)}
                    className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1 font-mono text-[10px] text-[#f5f5f7] cursor-pointer"
                  >
                    {showBoxes ? "Hide Overlays" : "Show Overlays"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={downloadReport}
                  className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 text-[10px] text-[#f5f5f7] cursor-pointer"
                >
                  <Download className="h-3 w-3" /> Report JSON
                </button>
                <button
                  type="button"
                  onClick={openFixInDesigner}
                  className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1 text-[10px] text-[#f5f5f7] hover:border-white/[0.16] cursor-pointer"
                >
                  <ExternalLink className="h-3 w-3" /> Open Fix in Designer
                </button>
              </div>
            </div>

            {previewUrl && (
              <div className="relative flex justify-center overflow-hidden rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                <div className="relative inline-block max-h-[420px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt={activeAudit.creative_name} className="max-h-[400px] w-auto object-contain" />
                  {showBoxes &&
                    bboxFindings.map((f) => (
                      <div
                        key={f.id}
                        title={`${f.title}: ${f.suggestion}`}
                        style={{
                          left: `${(f.bbox?.x ?? 0) * 100}%`,
                          top: `${(f.bbox?.y ?? 0) * 100}%`,
                          width: `${(f.bbox?.w ?? 0.1) * 100}%`,
                          height: `${(f.bbox?.h ?? 0.1) * 100}%`
                        }}
                        className={`pointer-events-none absolute border-2 ${
                          f.severity === "critical" ? "border-[#ff3746]/45 bg-[#d11a2a]/10" : f.severity === "warning" ? "border-white/75 bg-white/10" : "border-white/40"
                        }`}
                      >
                        <span className="absolute -top-4 left-0 whitespace-nowrap bg-[rgba(8,8,12,0.68)] px-1 font-mono text-[8px] uppercase text-white">
                          {f.pillar}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Color ΔE Snap Comparison */}
            {(activeAudit.measured_metrics?.colorMatches?.length ?? 0) > 0 && (
              <div>
                <div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-[#71717a]">
                  Sampled Colour Accuracy (CIE76 ΔE vs Approved Tokens)
                </div>
                <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {activeAudit.measured_metrics!.colorMatches!.map((m, idx) => (
                    <div key={`${m.inputHex}-${idx}`} className="flex items-center gap-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
                      <div className="flex h-8 w-12 shrink-0 overflow-hidden rounded-sm border border-white/15">
                        <div className="flex-1" style={{ backgroundColor: m.inputHex }} title="Sampled" />
                        <div className="flex-1" style={{ backgroundColor: m.nearestHex }} title={`Nearest: ${m.nearestName}`} />
                      </div>
                      <div className="min-w-0 flex-1 font-mono text-[9px]">
                        <div className="truncate text-[#f5f5f7]">{m.inputHex} → {m.nearestHex}</div>
                        <div className="text-[#71717a]">ΔE {m.deltaE} · {m.severity}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Score & Findings Inspector */}
          <aside className="space-y-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#71717a]">Compliance Score</div>
                <div className="mt-0.5 text-3xl font-bold text-[#f5f5f7]">
                  {activeAudit.overall_score}<span className="text-sm font-normal text-[#71717a]">/100</span>
                </div>
              </div>
              <span className={`rounded border px-2 py-1 font-mono text-[10px] uppercase ${activeAudit.overall_score >= 80 ? "border-white/25 text-[#f5f5f7]" : "border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] text-[#ff453a]"}`}>
                {activeAudit.overall_score >= 85 ? "On Brand" : activeAudit.overall_score >= 65 ? "Needs Review" : "Off Brand"}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1 font-mono text-[9px]">
              {Object.entries(activeAudit.pillar_scores).map(([k, v]) => (
                <div key={k} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1.5 text-center">
                  <div className="uppercase text-[#71717a]">{k}</div>
                  <div className="mt-0.5 text-xs font-semibold text-[#f5f5f7]">{v}</div>
                </div>
              ))}
            </div>

            {activeAudit.provider_meta?.note && (
              <p className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-[10px] leading-snug text-[#a1a1aa]">
                {activeAudit.provider_meta.note}
              </p>
            )}

            <div className="max-h-[340px] space-y-2 overflow-y-auto pr-0.5">
              {activeAudit.findings.map((f) => {
                const Icon = f.severity === "pass" ? CheckCircle2 : f.severity === "critical" ? ShieldAlert : AlertTriangle;
                return (
                  <div key={f.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[10.5px]">
                    <div className="flex items-start gap-2">
                      <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${f.severity === "critical" ? "text-[#ff453a]" : f.severity === "pass" ? "text-[#f5f5f7]" : "text-[#a1a1aa]"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#f5f5f7]">{f.title}</span>
                          <span className="font-mono text-[8.5px] uppercase text-[#71717a]">{f.source}</span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-[#a1a1aa]">{f.detail}</p>
                        <p className="mt-1 text-[10px] text-[#f5f5f7]">Fix: {f.suggestion}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Audit History */}
      {history.length > 0 && (
        <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#f5f5f7]">
            <History className="h-3.5 w-3.5" /> Recent Audits
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
            {history.slice(0, 8).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveAudit(item)}
                className="flex items-center justify-between rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-2 text-left hover:border-white/[0.11] cursor-pointer"
              >
                <div className="min-w-0 pr-2">
                  <div className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.creative_name}</div>
                  <div className="font-mono text-[9px] uppercase text-[#71717a]">{item.creative_type}</div>
                </div>
                <span className="font-mono text-xs font-bold text-[#f5f5f7]">{item.overall_score}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
