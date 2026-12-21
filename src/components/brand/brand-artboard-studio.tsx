"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, ExternalLink, Grid, Maximize2 } from "lucide-react";
import {
  BRAND_ARTBOARD_SPECS,
  buildBrandArtboardSvg,
  getBrandMonogram,
  type BrandArtboardId
} from "@/lib/brand-artboards";
import { normalizeHex, slugifyBrandName, type BrandKit, type BrandLogoAsset } from "@/lib/brand-engine";
import { ensureDRIXFontLoaded } from "@/lib/drix-fonts-textures";

type Props = {
  kit: BrandKit;
  activeLogo: BrandLogoAsset | null;
  onStatus: (msg: string) => void;
};

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BrandArtboardStudio({ kit, activeLogo, onStatus }: Props) {
  const [artboardId, setArtboardId] = useState<BrandArtboardId>("identity-sheet");
  const [showGrid, setShowGrid] = useState(false);
  const [showCropMarks, setShowCropMarks] = useState(true);
  const [zoom, setZoom] = useState<number>(100);
  const [exporting, setExporting] = useState(false);

  const i = kit.identity;
  const primary = normalizeHex(i.primaryColor, "#F4F4F4");
  const accent = normalizeHex(i.accentColor, "#ED1C2B");
  const surface = normalizeHex(i.surfaceColor, "#0E0E0E");
  const text = normalizeHex(i.textColor, "#FFFFFF");
  const monogram = getBrandMonogram(kit.name);
  const headFont = `'${i.typography.heading || "Inter"}', Inter, sans-serif`;
  const bodyFont = `'${i.typography.body || "Inter"}', Inter, sans-serif`;
  const capFont = `'${i.typography.caption || "IBM Plex Mono"}', monospace`;
  const logoUrl = activeLogo?.signedUrl ?? null;

  useEffect(() => {
    ensureDRIXFontLoaded(i.typography.heading);
    ensureDRIXFontLoaded(i.typography.body);
    ensureDRIXFontLoaded(i.typography.caption);
  }, [i.typography.heading, i.typography.body, i.typography.caption]);

  const spec = useMemo(
    () => BRAND_ARTBOARD_SPECS.find((s) => s.id === artboardId) ?? BRAND_ARTBOARD_SPECS[0],
    [artboardId]
  );

  const exportSvg = useMemo(
    () => buildBrandArtboardSvg(artboardId, kit, { showGrid, showCropMarks }),
    [artboardId, kit, showGrid, showCropMarks]
  );

  async function handleExportPng() {
    setExporting(true);
    try {
      const svgBlob = new Blob([exportSvg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not rasterize artboard SVG"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = spec.exportWidth;
      canvas.height = spec.exportHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");
      ctx.drawImage(img, 0, 0, spec.exportWidth, spec.exportHeight);
      const pngBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (pngBlob) {
        downloadBlob(`${slugifyBrandName(kit.name)}-${artboardId}.png`, pngBlob);
        onStatus(`Exported ${spec.label} (${spec.exportWidth}×${spec.exportHeight} PNG).`);
      }
      URL.revokeObjectURL(url);
    } catch (err) {
      onStatus(`PNG export failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setExporting(false);
    }
  }

  function openInGraphicsDesigner() {
    const isSquare = artboardId === "podcast-cover";
    const isVertical = artboardId === "mobile-splash" || artboardId === "editorial-poster";
    const design = {
      id: `brand-art-${crypto.randomUUID()}`,
      name: `${kit.name} — ${spec.label}`,
      category: artboardId === "podcast-cover" ? "Podcast" : artboardId === "broadcast-thumb" ? "News" : "Events",
      variant: artboardId === "podcast-cover" ? "podcast" : "full-screen",
      eyebrow: kit.name.toUpperCase(),
      title: i.lowerThirdTitle || kit.name,
      subtitle: i.lowerThirdSubtitle || kit.description || "Production Identity",
      brandLabel: kit.name.slice(0, 26),
      accent,
      background: surface,
      foreground: text,
      muted: primary,
      aspectRatio: isSquare ? "1:1" : isVertical ? "9:16" : "16:9",
      showLogo: true,
      showEyebrow: true,
      showSubtitle: true,
      titleScale: 100,
      titleY: 540,
      fontFamily: headFont,
      bodyFontFamily: bodyFont
    };
    try {
      localStorage.setItem("drix_graphic_template_handoff_v1", JSON.stringify(design));
      window.location.href = "/templates/graphics";
    } catch {
      onStatus("Could not open artboard in Graphics Designer.");
    }
  }

  const brandMark = (sizeClass = "h-12 w-12", textClass = "text-lg") =>
    logoUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt={kit.name} className={`${sizeClass} object-contain`} />
    ) : (
      <div
        className={`flex ${sizeClass} items-center justify-center rounded font-extrabold ${textClass}`}
        style={{ backgroundColor: accent, color: text, fontFamily: headFont }}
      >
        {monogram}
      </div>
    );

  return (
    <div className="space-y-3">
      {/* Artboard Selector Strip */}
      <div className="flex flex-wrap gap-1.5">
        {BRAND_ARTBOARD_SPECS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setArtboardId(s.id)}
            className={`rounded border px-3 py-1.5 text-left transition-colors ${
              artboardId === s.id
                ? "border-[#525252] bg-[#1a1a1a] text-[#f4f4f4]"
                : "border-[#1d1d1d] bg-[#0e0e0e] text-[#8a8a8a] hover:border-[#2d2d2d] hover:text-[#e5e5e5]"
            }`}
          >
            <div className="text-[11px] font-medium leading-tight">{s.label}</div>
            <div className="font-mono text-[9px] text-[#6e6e6e]">{s.formatLabel}</div>
          </button>
        ))}
      </div>

      {/* Adobe-style Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] ${
              showGrid ? "border-[#525252] bg-[#202020] text-[#f4f4f4]" : "border-[#1d1d1d] bg-[#070707] text-[#8a8a8a]"
            }`}
          >
            <Grid className="h-3 w-3" /> 12-Col Grid
          </button>
          <button
            type="button"
            onClick={() => setShowCropMarks((v) => !v)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] ${
              showCropMarks ? "border-[#525252] bg-[#202020] text-[#f4f4f4]" : "border-[#1d1d1d] bg-[#070707] text-[#8a8a8a]"
            }`}
          >
            <Maximize2 className="h-3 w-3" /> Crop Marks
          </button>
          <div className="ml-1 flex items-center gap-1 border-l border-[#1d1d1d] pl-2">
            {[75, 90, 100].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  zoom === z ? "bg-[#202020] text-[#f4f4f4]" : "text-[#6e6e6e] hover:text-[#d4d4d4]"
                }`}
              >
                {z}%
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={openInGraphicsDesigner}
            className="inline-flex items-center gap-1 rounded border border-[#2d2d2d] bg-[#161616] px-2.5 py-1.5 text-[10px] text-[#f4f4f4] hover:border-[#525252]"
          >
            <ExternalLink className="h-3 w-3" /> Edit in Designer
          </button>
          <button
            type="button"
            onClick={() => {
              downloadBlob(`${slugifyBrandName(kit.name)}-${artboardId}.svg`, new Blob([exportSvg], { type: "image/svg+xml;charset=utf-8" }));
              onStatus(`Downloaded vector SVG for ${spec.label}.`);
            }}
            className="inline-flex items-center gap-1 rounded border border-[#2d2d2d] bg-[#070707] px-2.5 py-1.5 text-[10px] text-[#d4d4d4] hover:border-[#525252]"
          >
            <ArrowDownToLine className="h-3 w-3" /> SVG
          </button>
          <button
            type="button"
            onClick={() => void handleExportPng()}
            disabled={exporting}
            className="inline-flex items-center gap-1 rounded bg-[#c91522] px-3 py-1.5 text-[10px] font-medium text-white hover:bg-[#ed1c2b] disabled:opacity-40"
          >
            <ArrowDownToLine className="h-3 w-3" /> {exporting ? "Rendering…" : `PNG (${spec.exportWidth}×${spec.exportHeight})`}
          </button>
        </div>
      </div>

      {/* Pasteboard Workspace */}
      <div className="overflow-auto rounded-lg border border-[#1d1d1d] bg-[#060606] p-6">
        <div
          className="mx-auto transition-transform duration-150"
          style={{ width: `${zoom}%`, maxWidth: "1100px" }}
        >
          <div className="relative shadow-2xl">
            {/* Crop Marks Overlay */}
            {showCropMarks && (
              <>
                <span className="pointer-events-none absolute -left-3 -top-3 h-3 w-3 border-b border-r border-white/40" />
                <span className="pointer-events-none absolute -right-3 -top-3 h-3 w-3 border-b border-l border-white/40" />
                <span className="pointer-events-none absolute -bottom-3 -left-3 h-3 w-3 border-r border-t border-white/40" />
                <span className="pointer-events-none absolute -bottom-3 -right-3 h-3 w-3 border-l border-t border-white/40" />
              </>
            )}

            {/* 12-Column Swiss Grid Overlay */}
            {showGrid && (
              <div className="pointer-events-none absolute inset-0 z-20 grid grid-cols-12 gap-3 px-6">
                {Array.from({ length: 12 }, (_, idx) => (
                  <div key={idx} className="h-full border-x border-[#ed1c2b]/20 bg-[#ed1c2b]/[0.03]" />
                ))}
              </div>
            )}

            {/* ARTBOARD 1: SWISS IDENTITY SHEET */}
            {artboardId === "identity-sheet" && (
              <div
                className="relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded border border-white/10 p-8 sm:p-12"
                style={{ backgroundColor: surface, color: text }}
              >
                <div className="absolute inset-y-0 left-0 w-2" style={{ backgroundColor: accent }} />
                <div className="flex items-start justify-between gap-6">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: accent, fontFamily: capFont }}>
                      Brand Identity Sheet · v{kit.version}
                    </div>
                    <h2 className="mt-3 text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl" style={{ fontFamily: headFont }}>
                      {kit.name}
                    </h2>
                    <p className="mt-3 max-w-xl text-sm opacity-75" style={{ fontFamily: bodyFont, color: primary }}>
                      {kit.description || "Production-grade identity system across live broadcast, print and digital media."}
                    </p>
                  </div>
                  {brandMark("h-20 w-20 sm:h-24 sm:w-24", "text-3xl")}
                </div>

                <div className="grid gap-6 border-t border-white/15 pt-6 sm:grid-cols-[1.1fr_1fr]">
                  <div>
                    <div className="text-[9px] uppercase tracking-[0.2em] opacity-60" style={{ fontFamily: capFont }}>
                      Type System · {i.typography.heading} / {i.typography.body}
                    </div>
                    <div className="mt-1.5 text-3xl font-bold sm:text-4xl" style={{ fontFamily: headFont }}>
                      Aa Bb Cc 0123456789
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {i.palette.slice(0, 4).map((t, idx) => (
                      <div key={`${idx}-${t.hex}`}>
                        <div className="h-12 rounded-sm border border-white/15" style={{ backgroundColor: t.hex }} />
                        <div className="mt-1 truncate text-[10px] font-semibold" style={{ fontFamily: bodyFont }}>{t.name}</div>
                        <div className="text-[9px] opacity-65" style={{ fontFamily: capFont }}>{t.hex}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ARTBOARD 2: LOGO BLUEPRINT + DO/DON'T MATRIX */}
            {artboardId === "logo-blueprint" && (
              <div className="aspect-video w-full overflow-hidden rounded border border-white/10 bg-[#09090b] p-6 sm:p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: accent }}>
                    Logo Construction & Misuse Guide
                  </div>
                  <div className="font-mono text-[10px] text-[#7a7a7a]">
                    Clear space: {i.clearSpaceRatio ?? 1}x · Min width: {i.minLogoWidthPx ?? 120}px
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-[1.25fr_1fr] items-center my-auto">
                  {/* Clear-Space Blueprint */}
                  <div className="relative flex h-56 items-center justify-center rounded border border-[#1d1d1d] bg-[#050505]">
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-white/10" />
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-white/10" />
                    <div
                      className="relative border border-dashed p-7"
                      style={{ borderColor: accent }}
                    >
                      <span
                        className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9px]"
                        style={{ color: accent }}
                      >
                        {i.clearSpaceRatio ?? 1}× CLEAR SPACE
                      </span>
                      <div className="flex items-center gap-3 border border-white/30 px-6 py-4" style={{ backgroundColor: surface }}>
                        {brandMark("h-12 w-12", "text-xl")}
                        <span className="text-lg font-bold tracking-tight" style={{ color: text, fontFamily: headFont }}>
                          {kit.name}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Visual DO / DON'T Grid */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: "DO · Approved", ok: true, style: {} },
                      { label: "DON'T · Stretch", ok: false, style: { transform: "scaleX(1.38) scaleY(0.72)" } },
                      { label: "DON'T · Tilt", ok: false, style: { transform: "rotate(-11deg)" } },
                      { label: "DON'T · Low contrast", ok: false, style: { opacity: 0.22 } }
                    ].map((ex) => (
                      <div
                        key={ex.label}
                        className={`rounded border p-3 ${ex.ok ? "border-white/25 bg-[#111]" : "border-[#3a1619] bg-[#100909]"}`}
                      >
                        <div className="flex h-16 items-center justify-center overflow-hidden">
                          <div style={ex.style}>{brandMark("h-10 w-10", "text-sm")}</div>
                        </div>
                        <div className="mt-2 border-t border-white/10 pt-1.5 font-mono text-[9px] uppercase text-[#a3a3a3]">
                          {ex.ok ? "✓ " : "× "}
                          {ex.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Minimum size scale */}
                <div className="flex items-end gap-8 border-t border-white/10 pt-4">
                  {[
                    { px: 48, label: "Hero 48px" },
                    { px: 32, label: "UI 32px" },
                    { px: 20, label: "Favicon 20px" }
                  ].map((sz) => (
                    <div key={sz.label} className="flex flex-col items-center gap-1.5">
                      <div
                        className="flex items-center justify-center rounded font-bold"
                        style={{ width: sz.px, height: sz.px, backgroundColor: accent, color: text, fontSize: sz.px * 0.42, fontFamily: headFont }}
                      >
                        {monogram}
                      </div>
                      <span className="font-mono text-[9px] text-[#6e6e6e]">{sz.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ARTBOARD 3: DOUBLE-SIDED BUSINESS CARD */}
            {artboardId === "business-card" && (
              <div className="flex aspect-video w-full flex-col justify-center gap-6 rounded border border-white/10 bg-[#141416] p-8 sm:p-12">
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8a8a]">
                  Print Collateral · Business Card · 90 × 55 mm · 3mm Bleed
                </div>
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Front */}
                  <div
                    className="relative flex aspect-[90/55] flex-col justify-between overflow-hidden rounded border border-white/20 p-6 shadow-2xl"
                    style={{ backgroundColor: surface, color: text }}
                  >
                    <div className="absolute inset-y-0 left-0 w-2" style={{ backgroundColor: accent }} />
                    {brandMark("h-14 w-14", "text-2xl")}
                    <div>
                      <div className="text-lg font-bold tracking-tight" style={{ fontFamily: headFont }}>{kit.name}</div>
                      <div className="mt-0.5 text-[10px] uppercase tracking-[0.18em] opacity-60" style={{ fontFamily: capFont }}>
                        Front · Matte Obsidian Stock
                      </div>
                    </div>
                  </div>
                  {/* Back */}
                  <div
                    className="relative flex aspect-[90/55] flex-col justify-between overflow-hidden rounded border border-black/15 p-6 shadow-2xl"
                    style={{ backgroundColor: primary, color: surface }}
                  >
                    <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: accent }} />
                    <div>
                      <div className="text-lg font-bold" style={{ fontFamily: headFont }}>
                        {i.lowerThirdTitle || "Creative Director"}
                      </div>
                      <div className="text-xs opacity-70" style={{ fontFamily: bodyFont }}>
                        {i.lowerThirdSubtitle || "Production & Brand Systems"}
                      </div>
                    </div>
                    <div className="space-y-1 border-t border-black/15 pt-3 font-mono text-[10px]">
                      <div>studio@{slugifyBrandName(kit.name)}.media</div>
                      <div className="opacity-70">+1 (000) 000-0000</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ARTBOARD 4: BROADCAST THUMBNAIL */}
            {artboardId === "broadcast-thumb" && (
              <div
                className="relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded border border-white/10 p-8 sm:p-12"
                style={{ backgroundColor: surface, color: text }}
              >
                <div className="absolute inset-y-0 left-0 w-2.5" style={{ backgroundColor: accent }} />
                <div className="flex items-center justify-between">
                  <span
                    className="rounded px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.2em]"
                    style={{ backgroundColor: accent, color: text }}
                  >
                    EP. 01 · LIVE
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: primary, opacity: 0.7 }}>
                    16:9 · 1280×720
                  </span>
                </div>
                <div className="my-auto max-w-3xl">
                  <div className="text-4xl font-extrabold leading-[0.95] sm:text-6xl" style={{ fontFamily: headFont }}>
                    {i.lowerThirdTitle || kit.name}
                  </div>
                  <div className="mt-3 text-base sm:text-xl" style={{ fontFamily: bodyFont, color: primary, opacity: 0.85 }}>
                    {i.lowerThirdSubtitle || kit.description}
                  </div>
                  <div className="mt-5 h-1.5 w-44" style={{ backgroundColor: accent }} />
                </div>
                <div className="flex items-end justify-between">
                  <span className="text-xs uppercase tracking-[0.22em]" style={{ fontFamily: capFont, color: primary }}>
                    {kit.name}
                  </span>
                  {brandMark("h-14 w-14", "text-2xl")}
                </div>
              </div>
            )}

            {/* ARTBOARD 5: PODCAST COVER */}
            {artboardId === "podcast-cover" && (
              <div
                className="relative mx-auto flex aspect-square max-w-[460px] flex-col justify-between overflow-hidden rounded border border-white/10 p-8"
                style={{ backgroundColor: surface, color: text }}
              >
                <div
                  className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-2 opacity-20"
                  style={{ borderColor: primary }}
                />
                <div
                  className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full border-2 opacity-40"
                  style={{ borderColor: accent }}
                />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.24em]" style={{ color: accent }}>
                    Podcast Series
                  </span>
                  {brandMark("h-10 w-10", "text-sm")}
                </div>
                <div>
                  <h2 className="text-4xl font-extrabold leading-[0.95]" style={{ fontFamily: headFont }}>
                    {i.lowerThirdTitle || kit.name}
                  </h2>
                  <p className="mt-2 text-sm opacity-80" style={{ fontFamily: bodyFont, color: primary }}>
                    {i.lowerThirdSubtitle || "Weekly conversations on craft & production."}
                  </p>
                  <div className="mt-5 border-t border-white/15 pt-3 font-mono text-[10px] uppercase tracking-[0.2em] opacity-60">
                    {kit.name} · 1400×1400 Cover
                  </div>
                </div>
              </div>
            )}

            {/* ARTBOARD 6: EDITORIAL LAUNCH POSTER */}
            {artboardId === "editorial-poster" && (
              <div
                className="relative mx-auto flex aspect-[4/5] max-w-[420px] flex-col justify-between overflow-hidden rounded border border-white/10 p-7"
                style={{ backgroundColor: surface, color: text }}
              >
                <div className="absolute inset-x-0 top-0 h-2.5" style={{ backgroundColor: accent }} />
                <div className="flex items-center justify-between pt-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                    {kit.name}
                  </span>
                  <span className="font-mono text-[10px] opacity-60">V{kit.version}</span>
                </div>
                <div className="my-auto space-y-4">
                  <h2 className="text-4xl font-extrabold leading-[0.94]" style={{ fontFamily: headFont }}>
                    {i.lowerThirdTitle || kit.name}
                  </h2>
                  <p className="text-sm opacity-80" style={{ fontFamily: bodyFont, color: primary }}>
                    {i.lowerThirdSubtitle || kit.description || "Launch Edition"}
                  </p>
                  <div
                    className="flex h-40 items-center justify-center rounded border"
                    style={{ borderColor: accent, backgroundColor: `${accent}18` }}
                  >
                    {brandMark("h-20 w-20", "text-5xl")}
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-white/15 pt-3 font-mono text-[10px] uppercase opacity-70">
                  <span>{new Date().getFullYear()} Edition</span>
                  <span style={{ color: accent }}>4:5 Print</span>
                </div>
              </div>
            )}

            {/* ARTBOARD 7: MOBILE SPLASH + APP ICON */}
            {artboardId === "mobile-splash" && (
              <div className="flex flex-wrap items-center justify-center gap-10 rounded border border-white/10 bg-[#111113] p-8">
                <div
                  className="relative flex aspect-[9/19] w-[240px] flex-col justify-between overflow-hidden rounded-[34px] border-[6px] border-[#262626] p-6 shadow-2xl"
                  style={{ backgroundColor: surface, color: text }}
                >
                  <div className="mx-auto h-4 w-20 rounded-full bg-black" />
                  <div className="my-auto flex flex-col items-center text-center">
                    {brandMark("h-16 w-16", "text-2xl")}
                    <div className="mt-4 text-xl font-bold" style={{ fontFamily: headFont }}>{kit.name}</div>
                    <div className="mt-1 text-[11px] opacity-70" style={{ fontFamily: bodyFont, color: primary }}>
                      {i.lowerThirdSubtitle || "Production Identity"}
                    </div>
                  </div>
                  <div
                    className="rounded-lg py-2.5 text-center text-xs font-semibold"
                    style={{ backgroundColor: accent, color: text, fontFamily: bodyFont }}
                  >
                    Get Started
                  </div>
                </div>
                <div className="space-y-3 text-center">
                  <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[22px] shadow-xl" style={{ backgroundColor: accent }}>
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt="App icon" className="h-14 w-14 object-contain" />
                    ) : (
                      <span className="text-3xl font-extrabold" style={{ color: text, fontFamily: headFont }}>{monogram}</span>
                    )}
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8a8a8a]">iOS / Android Icon</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
