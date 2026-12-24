"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  Box,
  ExternalLink,
  Grid,
  Image as ImageIcon,
  Maximize2,
  Ruler
} from "lucide-react";
import {
  BRAND_ARTBOARD_SPECS,
  buildBrandArtboardSvg,
  getBrandMonogram,
  type BrandArtboardId
} from "@/lib/brand-artboards";
import { normalizeHex, slugifyBrandName, type BrandKit, type BrandLogoAsset } from "@/lib/brand-engine";
import { ensureDRIXFontLoaded } from "@/lib/drix-fonts-textures";
import { STUDIO_TEMPLATE_PHOTOS } from "@/lib/live-graphic-template";

type Props = {
  kit: BrandKit;
  activeLogo: BrandLogoAsset | null;
  onStatus: (msg: string) => void;
};

type CardFinish = "obsidian" | "ivory" | "foil";

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const DEFAULT_PHOTO_BY_ARTBOARD: Partial<Record<BrandArtboardId, string>> = {
  "identity-sheet": "/templates/photos/luxury-travertine.jpg",
  "book-spread": "/templates/photos/editorial-ceramic.jpg",
  "broadcast-thumb": "/templates/photos/creator-cinema.jpg",
  "podcast-cover": "/templates/photos/podcast-studio.jpg",
  "editorial-poster": "/templates/photos/terracotta-arch.jpg",
  "mobile-splash": "/templates/photos/worship-sanctuary.jpg"
};

// Reusable SVG film/paper grain noise texture for authentic Adobe print realism
const GRAIN_BG =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

const RULER_TICKS = Array.from({ length: 13 }, (_, idx) => idx * 100);

export function BrandArtboardStudio({ kit, activeLogo, onStatus }: Props) {
  const [artboardId, setArtboardId] = useState<BrandArtboardId>("identity-sheet");
  const [showRulers, setShowRulers] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showBaseline, setShowBaseline] = useState(false);
  const [showCropMarks, setShowCropMarks] = useState(true);
  const [perspective, setPerspective] = useState(true);
  const [finish, setFinish] = useState<CardFinish>("obsidian");
  const [grainOpacity, setGrainOpacity] = useState(14);
  const [zoom, setZoom] = useState(100);
  const [photoSrc, setPhotoSrc] = useState<string>(DEFAULT_PHOTO_BY_ARTBOARD["identity-sheet"] ?? STUDIO_TEMPLATE_PHOTOS[0].src);
  const [customTitle, setCustomTitle] = useState("");
  const [customSubtitle, setCustomSubtitle] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("+1 (212) 555-0194");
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

  const displayTitle = customTitle.trim() || i.lowerThirdTitle || kit.name;
  const displaySubtitle = customSubtitle.trim() || i.lowerThirdSubtitle || kit.description || "Production Identity";
  const displayEmail = contactEmail.trim() || `studio@${slugifyBrandName(kit.name)}.media`;

  useEffect(() => {
    ensureDRIXFontLoaded(i.typography.heading);
    ensureDRIXFontLoaded(i.typography.body);
    ensureDRIXFontLoaded(i.typography.caption);
  }, [i.typography.heading, i.typography.body, i.typography.caption]);

  function selectArtboard(next: BrandArtboardId) {
    setArtboardId(next);
    const defaultPhoto = DEFAULT_PHOTO_BY_ARTBOARD[next];
    if (defaultPhoto) setPhotoSrc(defaultPhoto);
  }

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
      title: displayTitle,
      subtitle: displaySubtitle,
      brandLabel: kit.name.slice(0, 26),
      accent,
      background: surface,
      foreground: text,
      muted: primary,
      backgroundImageDataUrl: photoSrc,
      backgroundScrimOpacity: 55,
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

  const brandMark = (sizeClass = "h-12 w-12", textClass = "text-lg", invert = false) =>
    logoUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt={kit.name} className={`${sizeClass} object-contain`} />
    ) : (
      <div
        className={`flex ${sizeClass} items-center justify-center rounded-sm font-extrabold ${textClass}`}
        style={{
          backgroundColor: invert ? surface : accent,
          color: invert ? primary : text,
          fontFamily: headFont
        }}
      >
        {monogram}
      </div>
    );

  const grainLayer = grainOpacity > 0 && (
    <div
      className="pointer-events-none absolute inset-0 z-10 mix-blend-overlay"
      style={{ backgroundImage: GRAIN_BG, opacity: grainOpacity / 100 }}
    />
  );

  // Business card finish theme
  const cardFrontBg =
    finish === "ivory" ? "#f4f1ea" : finish === "foil" ? "#0b0b0d" : surface;
  const cardFrontInk = finish === "ivory" ? "#151517" : text;
  const cardBackBg = finish === "ivory" ? surface : finish === "foil" ? "#111113" : "#f4f1ea";
  const cardBackInk = finish === "ivory" ? text : finish === "foil" ? "#f4f1ea" : "#151517";
  const cardAccent = finish === "foil" ? "#d4b483" : accent;

  return (
    <div className="space-y-2.5">
      {/* Artboard Tab Strip */}
      <div className="flex flex-wrap gap-1.5">
        {BRAND_ARTBOARD_SPECS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => selectArtboard(s.id)}
            className={`rounded border px-2.5 py-1.5 text-left transition-colors ${
              artboardId === s.id
                ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.08] hover:text-[#f5f5f7]"
            }`}
          >
            <div className="text-[11px] font-medium leading-tight">{s.label}</div>
            <div className="font-mono text-[9px] text-[#71717a]">{s.formatLabel}</div>
          </button>
        ))}
      </div>

      {/* Adobe-style Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { active: showRulers, toggle: () => setShowRulers((v) => !v), icon: Ruler, label: "Rulers" },
            { active: showGrid, toggle: () => setShowGrid((v) => !v), icon: Grid, label: "12-Col" },
            { active: showCropMarks, toggle: () => setShowCropMarks((v) => !v), icon: Maximize2, label: "Crop" },
            { active: perspective, toggle: () => setPerspective((v) => !v), icon: Box, label: "3D Tilt" }
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                onClick={btn.toggle}
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] ${
                  btn.active ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]"
                }`}
              >
                <Icon className="h-3 w-3" /> {btn.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowBaseline((v) => !v)}
            className={`rounded border px-2 py-1 font-mono text-[10px] ${
              showBaseline ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]"
            }`}
          >
            Baseline
          </button>
          <div className="ml-1 flex items-center gap-0.5 border-l border-white/[0.08] pl-2">
            {[75, 90, 100].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  zoom === z ? "bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]" : "text-[#71717a] hover:text-[#f5f5f7]"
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
            className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5 text-[10px] text-[#f5f5f7] hover:border-white/[0.16]"
          >
            <ExternalLink className="h-3 w-3" /> Edit in Designer
          </button>
          <button
            type="button"
            onClick={() => {
              downloadBlob(`${slugifyBrandName(kit.name)}-${artboardId}.svg`, new Blob([exportSvg], { type: "image/svg+xml;charset=utf-8" }));
              onStatus(`Downloaded vector SVG for ${spec.label}.`);
            }}
            className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[10px] text-[#f5f5f7] hover:border-white/[0.16]"
          >
            <ArrowDownToLine className="h-3 w-3" /> SVG
          </button>
          <button
            type="button"
            onClick={() => void handleExportPng()}
            disabled={exporting}
            className="inline-flex items-center gap-1 rounded bg-[#d11a2a] px-3 py-1.5 text-[10px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40"
          >
            <ArrowDownToLine className="h-3 w-3" /> {exporting ? "Rendering…" : `Export PNG`}
          </button>
        </div>
      </div>

      {/* Main Pasteboard + Adobe Properties Inspector */}
      <div className="grid gap-3 2xl:grid-cols-[minmax(0,1fr)_272px]">
        {/* Pasteboard with Real Illustrator Rulers */}
        <div className="relative overflow-hidden rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
          {showRulers && (
            <div className="flex h-5 items-end border-b border-white/[0.08] bg-[rgba(18,18,24,0.58)] pl-5 font-mono text-[8px] text-[#71717a] select-none">
              <div className="relative flex-1 h-full overflow-hidden">
                {RULER_TICKS.map((t) => (
                  <div
                    key={`tx-${t}`}
                    className="absolute bottom-0 flex h-full flex-col justify-between border-l border-white/[0.11] pl-1 pt-0.5"
                    style={{ left: `${(t / 1200) * 100}%` }}
                  >
                    <span>{t}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex min-h-[520px]">
            {showRulers && (
              <div className="relative w-5 shrink-0 border-r border-white/[0.08] bg-[rgba(18,18,24,0.58)] font-mono text-[7px] text-[#71717a] select-none">
                {[0, 200, 400, 600, 800].map((t) => (
                  <div
                    key={`ty-${t}`}
                    className="absolute left-0 w-full border-t border-white/[0.11] pl-0.5 pt-0.5"
                    style={{ top: `${(t / 900) * 100}%` }}
                  >
                    <span className="[writing-mode:vertical-rl]">{t}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-1 items-center justify-center overflow-auto bg-[radial-gradient(#1f1f22_1px,transparent_1px)] [background-size:20px_20px] p-5 sm:p-8">
              <div
                className="w-full transition-all duration-150"
                style={{ maxWidth: `${Math.round(980 * (zoom / 100))}px` }}
              >
                <div className="relative shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
                  {/* Illustrator Crop / Registration Marks */}
                  {showCropMarks && (
                    <>
                      <span className="pointer-events-none absolute -left-3.5 -top-3.5 h-3.5 w-3.5 border-b border-r border-white/45" />
                      <span className="pointer-events-none absolute -right-3.5 -top-3.5 h-3.5 w-3.5 border-b border-l border-white/45" />
                      <span className="pointer-events-none absolute -bottom-3.5 -left-3.5 h-3.5 w-3.5 border-r border-t border-white/45" />
                      <span className="pointer-events-none absolute -bottom-3.5 -right-3.5 h-3.5 w-3.5 border-l border-t border-white/45" />
                    </>
                  )}

                  {/* 12-Column Swiss Grid Overlay */}
                  {showGrid && (
                    <div className="pointer-events-none absolute inset-0 z-20 grid grid-cols-12 gap-3 px-6">
                      {Array.from({ length: 12 }, (_, idx) => (
                        <div key={idx} className="h-full border-x border-[#ff3746]/45 bg-[#d11a2a]/[0.03]" />
                      ))}
                    </div>
                  )}

                  {/* Baseline Grid Overlay */}
                  {showBaseline && (
                    <div
                      className="pointer-events-none absolute inset-0 z-20"
                      style={{
                        backgroundImage: "linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
                        backgroundSize: "100% 24px"
                      }}
                    />
                  )}

                  {/* 1. SWISS SPLIT IDENTITY SHEET */}
                  {artboardId === "identity-sheet" && (
                    <div
                      className="relative grid aspect-video w-full overflow-hidden rounded-sm border border-white/15 md:grid-cols-[1.18fr_0.82fr]"
                      style={{ backgroundColor: surface, color: text }}
                    >
                      {grainLayer}
                      <div className="relative z-[2] flex flex-col justify-between p-7 sm:p-10">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9px] uppercase tracking-[0.26em]" style={{ color: accent, fontFamily: capFont }}>
                            Identity System · Vol. 0{kit.version}
                          </span>
                          {brandMark("h-9 w-9", "text-sm")}
                        </div>

                        <div className="my-auto py-4">
                          <h2 className="text-4xl font-bold leading-[0.92] tracking-tight sm:text-5xl lg:text-6xl" style={{ fontFamily: headFont }}>
                            {kit.name}
                          </h2>
                          <p className="mt-3 max-w-md text-xs leading-relaxed opacity-75 sm:text-sm" style={{ fontFamily: bodyFont, color: primary }}>
                            {kit.description || "Editorial-grade visual language engineered across broadcast, print and digital environments."}
                          </p>
                          <div className="mt-5 h-[2px] w-24" style={{ backgroundColor: accent }} />
                        </div>

                        <div className="space-y-2 border-t border-white/15 pt-4">
                          <div className="flex h-3 w-full overflow-hidden rounded-[2px]">
                            <div style={{ width: "55%", backgroundColor: surface }} className="border-r border-white/20" />
                            <div style={{ width: "28%", backgroundColor: primary }} />
                            <div style={{ width: "17%", backgroundColor: accent }} />
                          </div>
                          <div className="flex items-center justify-between font-mono text-[9px] uppercase opacity-70" style={{ fontFamily: capFont }}>
                            <span>60% Surface · {surface}</span>
                            <span>30% Ink · {primary}</span>
                            <span>10% Accent · {accent}</span>
                          </div>
                        </div>
                      </div>

                      <div className="relative hidden overflow-hidden border-l border-white/10 md:block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photoSrc} alt="Editorial brand art direction" className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                        <div className="absolute bottom-5 left-5 right-5 rounded-sm border border-white/20 bg-black/55 p-3 backdrop-blur-md">
                          <div className="font-mono text-[8px] uppercase tracking-[0.22em] text-white/60">Type Specimen</div>
                          <div className="mt-1 text-2xl font-bold text-white" style={{ fontFamily: headFont }}>
                            Aa Bb Cc 01–09
                          </div>
                          <div className="mt-0.5 font-mono text-[9px] text-white/70">
                            {i.typography.heading} · {i.typography.body}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. INDESIGN DOUBLE-PAGE BRAND BOOK SPREAD */}
                  {artboardId === "book-spread" && (
                    <div className="relative grid aspect-video w-full overflow-hidden rounded-sm border border-white/15 md:grid-cols-2">
                      {grainLayer}
                      {/* Center Spine Gutter Shadow */}
                      <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-8 -translate-x-1/2 bg-gradient-to-r from-black/0 via-black/45 to-black/0" />

                      {/* Left Page (Dark Manifesto) */}
                      <div className="relative flex flex-col justify-between overflow-hidden p-6 sm:p-9" style={{ backgroundColor: surface, color: text }}>
                        <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: accent }} />
                        <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.24em] opacity-60">
                          <span>02 · Art Direction</span>
                          <span>{kit.name}</span>
                        </div>
                        <div className="relative my-3 h-36 overflow-hidden rounded-[2px] border border-white/10 sm:h-44">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoSrc} alt="Brand book imagery" className="h-full w-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                          <span className="absolute bottom-2 left-2.5 font-mono text-[8px] uppercase tracking-widest text-white/80">
                            Fig. 01 — Visual Tone
                          </span>
                        </div>
                        <div>
                          <h3 className="text-2xl font-bold leading-tight sm:text-3xl" style={{ fontFamily: headFont }}>
                            {displayTitle}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed opacity-75" style={{ fontFamily: bodyFont, color: primary }}>
                            {i.voice.tone}. {kit.description || "Restrained editorial typography paired with disciplined negative space."}
                          </p>
                        </div>
                        <div className="font-mono text-[8px] uppercase tracking-widest opacity-45">Page 02</div>
                      </div>

                      {/* Right Page (Warm Paper Spec Sheet) */}
                      <div className="relative flex flex-col justify-between bg-[#ffd60a] p-6 text-[#71717a] sm:p-9">
                        <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.24em] text-[#71717a]">
                          <span>03 · Specification</span>
                          <span>v{kit.version}.0</span>
                        </div>
                        <div>
                          <div className="text-3xl font-bold leading-none sm:text-4xl" style={{ fontFamily: headFont }}>
                            Aa Bb Cc
                          </div>
                          <div className="mt-2 border-t border-black/15 pt-2 font-mono text-[9px] text-[#71717a]">
                            HEAD: {i.typography.heading.toUpperCase()} · BODY: {i.typography.body.toUpperCase()} · WEIGHTS: {i.typography.weights}
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {i.palette.slice(0, 4).map((t, idx) => (
                            <div key={`${idx}-${t.hex}`}>
                              <div className="h-20 rounded-[2px] border border-black/10" style={{ backgroundColor: t.hex }} />
                              <div className="mt-1 truncate text-[9px] font-semibold">{t.name}</div>
                              <div className="font-mono text-[8px] text-[#71717a]">{t.hex}</div>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between border-t border-black/15 pt-2 font-mono text-[8px] uppercase text-[#71717a]">
                          <span>DRIX Brand Manual</span>
                          <span>Page 03</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 3. ILLUSTRATOR LOGO BLUEPRINT */}
                  {artboardId === "logo-blueprint" && (
                    <div className="relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded-sm border border-white/15 bg-[rgba(8,8,12,0.68)] p-6 sm:p-8">
                      <div
                        className="pointer-events-none absolute inset-0 opacity-30"
                        style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)", backgroundSize: "20px 20px" }}
                      />
                      <div className="relative z-[2] flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.22em]">
                        <span style={{ color: accent }}>Illustrator Construction Grid · {i.clearSpaceRatio ?? 1}× Clear Space</span>
                        <span className="text-[#a1a1aa]">Min Digital: {i.minLogoWidthPx ?? 120}px</span>
                      </div>

                      <div className="relative z-[2] my-auto grid items-center gap-6 md:grid-cols-[1.28fr_1fr]">
                        <div className="relative flex h-60 items-center justify-center rounded-sm border border-white/10 bg-[rgba(8,8,12,0.68)]">
                          {/* Golden-Ratio Construction Circles */}
                          <div className="pointer-events-none absolute h-48 w-48 rounded-full border border-white/[0.08]" />
                          <div className="pointer-events-none absolute h-32 w-32 rounded-full border border-dashed border-white/[0.12]" />
                          <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-white/10" />
                          <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-white/10" />
                          <div className="relative border border-dashed p-7" style={{ borderColor: accent }}>
                            <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[rgba(8,8,12,0.68)] px-1.5 font-mono text-[8px]" style={{ color: accent }}>
                              X = {i.clearSpaceRatio ?? 1}× CAP HEIGHT
                            </span>
                            <div className="flex items-center gap-3 border border-white/35 px-6 py-4 shadow-lg" style={{ backgroundColor: surface }}>
                              {brandMark("h-12 w-12", "text-xl")}
                              <span className="text-xl font-bold tracking-tight" style={{ color: text, fontFamily: headFont }}>
                                {kit.name}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { label: "DO · Approved", ok: true, style: {} },
                            { label: "DON'T · Stretch", ok: false, style: { transform: "scaleX(1.38) scaleY(0.7)" } },
                            { label: "DON'T · Rotate", ok: false, style: { transform: "rotate(-12deg)" } },
                            { label: "DON'T · Fade", ok: false, style: { opacity: 0.22 } }
                          ].map((ex) => (
                            <div key={ex.label} className={`rounded-sm border p-3 ${ex.ok ? "border-white/25 bg-[rgba(8,8,12,0.68)]" : "border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)]"}`}>
                              <div className="flex h-16 items-center justify-center overflow-hidden">
                                <div style={ex.style}>{brandMark("h-10 w-10", "text-sm")}</div>
                              </div>
                              <div className="mt-2 border-t border-white/10 pt-1.5 font-mono text-[8px] uppercase text-[#a1a1aa]">
                                {ex.ok ? "✓ " : "× "}
                                {ex.label}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="relative z-[2] flex items-end justify-between border-t border-white/10 pt-3">
                        <div className="flex items-end gap-6">
                          {[56, 40, 28, 20].map((px) => (
                            <div key={px} className="flex flex-col items-center gap-1">
                              <div
                                className="flex items-center justify-center rounded-[2px] font-bold"
                                style={{ width: px, height: px, backgroundColor: accent, color: text, fontSize: px * 0.42, fontFamily: headFont }}
                              >
                                {monogram}
                              </div>
                              <span className="font-mono text-[8px] text-[#71717a]">{px}px</span>
                            </div>
                          ))}
                        </div>
                        <span className="font-mono text-[8px] uppercase text-[#71717a]">Optical Scale Verification</span>
                      </div>
                    </div>
                  )}

                  {/* 4. REALISTIC DUAL BUSINESS CARD MOCKUP */}
                  {artboardId === "business-card" && (
                    <div className="relative flex aspect-video w-full flex-col justify-center overflow-hidden rounded-sm border border-white/15 bg-[radial-gradient(circle_at_30%_25%,#26262a,#101012_68%)] p-8 sm:p-12">
                      {grainLayer}
                      <div className="relative z-[2] mb-6 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.22em] text-white/50">
                        <span>Print Mockup · 90 × 55 mm · {finish} stock</span>
                        <span>300 DPI · 3mm Bleed</span>
                      </div>
                      <div
                        className="relative z-[2] grid gap-6 md:grid-cols-2"
                        style={perspective ? { perspective: "1200px" } : undefined}
                      >
                        {/* Front */}
                        <div
                          className="relative flex aspect-[90/55] flex-col justify-between overflow-hidden rounded-[3px] border border-white/20 p-6 shadow-[0_28px_60px_rgba(0,0,0,0.65)] transition-transform duration-300"
                          style={{
                            backgroundColor: cardFrontBg,
                            color: cardFrontInk,
                            transform: perspective ? "rotateY(10deg) rotateX(4deg)" : "none"
                          }}
                        >
                          <div className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: cardAccent }} />
                          <div className="flex items-start justify-between">
                            {brandMark("h-12 w-12", "text-xl", finish === "ivory")}
                            <span className="font-mono text-[8px] uppercase tracking-widest opacity-45">01</span>
                          </div>
                          <div>
                            <div className="text-lg font-bold tracking-tight" style={{ fontFamily: headFont }}>{kit.name}</div>
                            <div className="mt-0.5 text-[9px] uppercase tracking-[0.22em] opacity-55" style={{ fontFamily: capFont }}>
                              {finish === "foil" ? "Blind Deboss & Foil" : finish === "ivory" ? "600gsm Cotton Uncoated" : "Matte Obsidian Stock"}
                            </div>
                          </div>
                        </div>
                        {/* Back */}
                        <div
                          className="relative flex aspect-[90/55] flex-col justify-between overflow-hidden rounded-[3px] border border-black/20 p-6 shadow-[0_28px_60px_rgba(0,0,0,0.65)] transition-transform duration-300"
                          style={{
                            backgroundColor: cardBackBg,
                            color: cardBackInk,
                            transform: perspective ? "rotateY(-10deg) rotateX(4deg) translateY(12px)" : "none"
                          }}
                        >
                          <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: cardAccent }} />
                          <div>
                            <div className="text-lg font-bold leading-tight" style={{ fontFamily: headFont }}>{displayTitle}</div>
                            <div className="mt-0.5 text-[11px] opacity-70" style={{ fontFamily: bodyFont }}>{displaySubtitle}</div>
                          </div>
                          <div className="space-y-0.5 border-t border-current/15 pt-2.5 font-mono text-[9px] opacity-85">
                            <div>{displayEmail}</div>
                            <div className="opacity-75">{contactPhone}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4b. STATIONERY SUITE */}
                  {artboardId === "stationery" && (
                    <div className="relative flex aspect-video w-full items-center justify-center gap-8 overflow-hidden rounded-sm border border-white/15 bg-[radial-gradient(circle_at_30%_25%,#242428,#101012_72%)] p-6 sm:p-10">
                      {grainLayer}
                      {/* A4 Letterhead */}
                      <div className="relative z-[2] flex h-[390px] w-[276px] flex-col justify-between overflow-hidden rounded-[2px] bg-[#ffd60a] p-6 text-[#71717a] shadow-[0_28px_60px_rgba(0,0,0,0.72)]">
                        <div className="absolute inset-x-0 top-0 h-2" style={{ backgroundColor: accent }} />
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="text-base font-bold" style={{ fontFamily: headFont }}>{kit.name}</div>
                            <div className="font-mono text-[7px] uppercase tracking-[0.2em] text-[#71717a]">Official Letterhead</div>
                          </div>
                          {brandMark("h-7 w-7", "text-[10px]", true)}
                        </div>
                        <div className="space-y-2 py-4">
                          <div className="h-1.5 w-24 rounded-full bg-black/25" />
                          <div className="h-1 w-full rounded-full bg-black/10" />
                          <div className="h-1 w-11/12 rounded-full bg-black/10" />
                          <div className="h-1 w-full rounded-full bg-black/10" />
                          <div className="h-1 w-4/5 rounded-full bg-black/10" />
                          <div className="pt-3 h-1 w-full rounded-full bg-black/10" />
                          <div className="h-1 w-3/4 rounded-full bg-black/10" />
                        </div>
                        <div className="border-t border-black/15 pt-2 font-mono text-[7px] text-[#71717a]">
                          {displayEmail} · {contactPhone}
                        </div>
                      </div>
                      {/* C6 Envelope */}
                      <div
                        className="relative z-[2] hidden h-[210px] w-[340px] flex-col justify-between overflow-hidden rounded-[2px] border border-white/15 p-6 shadow-[0_28px_60px_rgba(0,0,0,0.78)] sm:flex"
                        style={{ backgroundColor: surface, color: text }}
                      >
                        <div className="absolute inset-x-0 top-0 h-px opacity-60" style={{ backgroundColor: accent }} />
                        <div className="font-mono text-[8px] uppercase tracking-[0.2em]" style={{ color: accent }}>C6 Envelope · Matte Stock</div>
                        <div className="flex items-end justify-between">
                          <div>
                            <div className="text-lg font-bold" style={{ fontFamily: headFont }}>{kit.name}</div>
                            <div className="font-mono text-[8px] opacity-60">{displayEmail}</div>
                          </div>
                          {brandMark("h-9 w-9", "text-xs")}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4c. APPAREL & MERCHANDISE */}
                  {artboardId === "apparel" && (
                    <div className="relative grid aspect-video w-full items-center gap-6 overflow-hidden rounded-sm border border-white/15 bg-[radial-gradient(circle_at_35%_25%,#222226,#0e0e10_72%)] p-8 sm:grid-cols-2">
                      {grainLayer}
                      {/* Heavyweight Hoodie */}
                      <div className="relative z-[2] flex flex-col items-center">
                        <div className="relative flex h-64 w-56 flex-col items-center justify-center rounded-t-[44px] rounded-b-lg border border-white/15 shadow-2xl" style={{ backgroundColor: surface, color: text }}>
                          <div className="absolute top-3 h-7 w-16 rounded-b-full border border-white/15 bg-black/35" />
                          {brandMark("h-14 w-14", "text-2xl")}
                          <div className="mt-2 font-mono text-[9px] uppercase tracking-[0.24em]" style={{ color: accent }}>{kit.name}</div>
                          <div className="absolute bottom-6 h-12 w-32 rounded-t-md border border-white/10 bg-black/15" />
                        </div>
                        <span className="mt-2 font-mono text-[9px] uppercase tracking-widest text-white/55">450gsm Heavy Hoodie</span>
                      </div>
                      {/* Studio Tee */}
                      <div className="relative z-[2] flex flex-col items-center">
                        <div className="relative flex h-64 w-52 flex-col items-center justify-center rounded-t-[36px] rounded-b-md border border-black/15 shadow-2xl" style={{ backgroundColor: primary, color: surface }}>
                          <div className="absolute top-3 h-4 w-14 rounded-b-full border border-black/15 bg-black/5" />
                          <div className="absolute left-7 top-16 flex flex-col items-center">
                            {brandMark("h-10 w-10", "text-sm", true)}
                          </div>
                          <div className="mt-16 text-center font-mono text-[8px] uppercase tracking-[0.22em] opacity-55">
                            Left-Chest Mark
                          </div>
                        </div>
                        <span className="mt-2 font-mono text-[9px] uppercase tracking-widest text-white/55">Organic Cotton Tee</span>
                      </div>
                    </div>
                  )}

                  {/* 4d. PRODUCT PACKAGING */}
                  {artboardId === "packaging" && (
                    <div className="relative flex aspect-video w-full items-center justify-center gap-12 overflow-hidden rounded-sm border border-white/15 bg-[radial-gradient(circle_at_30%_30%,#252529,#0f0f11_72%)] p-8">
                      {grainLayer}
                      {/* Rigid Packaging Box */}
                      <div className="relative z-[2] flex items-end" style={{ perspective: "900px" }}>
                        <div
                          className="flex h-64 w-48 flex-col justify-between rounded-sm border border-white/15 p-5 shadow-2xl"
                          style={{ backgroundColor: surface, color: text, transform: "rotateY(18deg)" }}
                        >
                          <div className="font-mono text-[8px] uppercase tracking-[0.22em]" style={{ color: accent }}>Edition 01</div>
                          <div>{brandMark("h-12 w-12", "text-xl")}</div>
                          <div className="text-sm font-bold" style={{ fontFamily: headFont }}>{kit.name}</div>
                        </div>
                        <div
                          className="-ml-3 flex h-64 w-24 items-center justify-center rounded-sm border border-white/10 shadow-2xl"
                          style={{ backgroundColor: accent, color: text, transform: "rotateY(-28deg)" }}
                        >
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] [writing-mode:vertical-rl]">
                            {kit.name}
                          </span>
                        </div>
                      </div>
                      {/* Bottle Mockup */}
                      <div className="relative z-[2] hidden flex-col items-center sm:flex">
                        <div className="h-8 w-12 rounded-t-sm bg-[rgba(8,8,12,0.68)] border border-white/15" />
                        <div className="relative flex h-56 w-28 items-center justify-center overflow-hidden rounded-t-[26px] rounded-b-lg border border-white/20 bg-[rgba(18,18,24,0.58)] shadow-2xl">
                          <div className="flex w-full flex-col items-center bg-[#ffd60a] py-5 text-[#71717a]">
                            {brandMark("h-9 w-9", "text-xs", true)}
                            <div className="mt-1.5 font-mono text-[7px] uppercase tracking-[0.2em]" style={{ color: accent }}>{kit.name}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4e. OUTDOOR BILLBOARD */}
                  {artboardId === "billboard" && (
                    <div className="relative flex aspect-video w-full flex-col items-center justify-end overflow-hidden rounded-sm border border-white/15 bg-gradient-to-b from-[rgba(8,8,12,0.68)] via-[rgba(8,8,12,0.68)] to-[rgba(18,18,24,0.58)] p-6 sm:p-10">
                      <div className="relative z-[2] w-full max-w-4xl overflow-hidden rounded-[2px] border-4 border-white/[0.08] shadow-[0_32px_90px_rgba(0,0,0,0.9)]" style={{ backgroundColor: surface, color: text }}>
                        <div className="grid aspect-[16/6.5] grid-cols-[1.3fr_0.7fr]">
                          <div className="relative flex flex-col justify-between p-6 sm:p-9">
                            <div className="absolute inset-y-0 left-0 w-2.5" style={{ backgroundColor: accent }} />
                            <div className="font-mono text-[9px] uppercase tracking-[0.26em]" style={{ color: accent }}>{kit.name} · Out-of-Home</div>
                            <div className="text-3xl font-extrabold leading-[0.95] sm:text-5xl" style={{ fontFamily: headFont }}>{displayTitle}</div>
                            <div className="text-xs opacity-75 sm:text-sm" style={{ fontFamily: bodyFont, color: primary }}>{displaySubtitle}</div>
                          </div>
                          <div className="relative overflow-hidden border-l border-white/10">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={photoSrc} alt="Billboard campaign" className="h-full w-full object-cover" />
                            <div className="absolute bottom-3 right-3">{brandMark("h-10 w-10", "text-sm")}</div>
                          </div>
                        </div>
                      </div>
                      <div className="h-16 w-12 bg-gradient-to-b from-[rgba(18,18,24,0.58)] to-[rgba(8,8,12,0.68)]" />
                    </div>
                  )}

                  {/* 4f. WEBSITE HERO */}
                  {artboardId === "website-hero" && (
                    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-sm border border-white/15 bg-[rgba(8,8,12,0.68)] p-5 sm:p-8">
                      <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-white/20 shadow-2xl" style={{ backgroundColor: surface, color: text }}>
                        <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-white/10 bg-[rgba(18,18,24,0.58)] px-3">
                          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                          <span className="ml-3 rounded bg-black/40 px-2 py-0.5 font-mono text-[8px] text-white/55">
                            https://{slugifyBrandName(kit.name)}.media
                          </span>
                        </div>
                        <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-6">
                          <div className="flex items-center gap-2">
                            {brandMark("h-6 w-6", "text-[9px]")}
                            <span className="text-xs font-bold" style={{ fontFamily: headFont }}>{kit.name}</span>
                          </div>
                          <div className="hidden gap-4 text-[10px] opacity-65 sm:flex">
                            <span>Work</span><span>System</span><span>Guidelines</span><span>Press</span>
                          </div>
                        </div>
                        <div className="grid flex-1 items-center gap-6 px-6 py-4 md:grid-cols-[1.15fr_0.85fr]">
                          <div>
                            <div className="font-mono text-[8px] uppercase tracking-[0.22em]" style={{ color: accent }}>Digital Identity</div>
                            <h2 className="mt-2 text-2xl font-extrabold leading-tight sm:text-4xl" style={{ fontFamily: headFont }}>{displayTitle}</h2>
                            <p className="mt-2 text-[11px] opacity-75" style={{ fontFamily: bodyFont, color: primary }}>{displaySubtitle}</p>
                            <div className="mt-4 inline-flex rounded px-4 py-2 text-[11px] font-semibold" style={{ backgroundColor: accent, color: text }}>
                              Explore System
                            </div>
                          </div>
                          <div className="hidden h-full max-h-[210px] overflow-hidden rounded border border-white/15 md:block">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={photoSrc} alt="Website hero visual" className="h-full w-full object-cover" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4g. PITCH DECK 3-SLIDE SPREAD */}
                  {artboardId === "presentation-deck" && (
                    <div className="relative flex aspect-video w-full flex-col justify-center gap-4 overflow-hidden rounded-sm border border-white/15 bg-[rgba(8,8,12,0.68)] p-6 sm:p-8">
                      <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-white/55">Keynote &amp; Pitch System · 3-Slide Cohesion</div>
                      <div className="grid gap-3 md:grid-cols-3">
                        <div className="relative flex aspect-video flex-col justify-between overflow-hidden rounded-sm border border-white/20 p-4 shadow-xl" style={{ backgroundColor: surface, color: text }}>
                          <div className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: accent }} />
                          <span className="font-mono text-[7px] opacity-60">01 · COVER</span>
                          <div className="text-lg font-bold leading-tight" style={{ fontFamily: headFont }}>{kit.name}</div>
                        </div>
                        <div className="flex aspect-video flex-col justify-between rounded-sm p-4 shadow-xl" style={{ backgroundColor: accent, color: text }}>
                          <span className="font-mono text-[7px] opacity-80">02 · STATEMENT</span>
                          <div className="text-base font-extrabold leading-tight" style={{ fontFamily: headFont }}>{displayTitle}</div>
                        </div>
                        <div className="flex aspect-video flex-col justify-between rounded-sm bg-[#ffd60a] p-4 text-[#71717a] shadow-xl">
                          <span className="font-mono text-[7px] text-[#71717a]">03 · IMPACT</span>
                          <div>
                            <div className="text-2xl font-extrabold" style={{ fontFamily: headFont }}>98%</div>
                            <div className="text-[9px] text-[#71717a]">Brand compliance score</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4h. SOCIAL CAMPAIGN TRIPTYCH */}
                  {artboardId === "social-campaign" && (
                    <div className="relative flex aspect-video w-full flex-col justify-center gap-4 overflow-hidden rounded-sm border border-white/15 bg-[rgba(8,8,12,0.68)] p-6 sm:p-8">
                      <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-white/55">Multi-Format Social Campaign · 4:5 · 1:1 · 9:16</div>
                      <div className="flex flex-wrap items-end justify-center gap-5">
                        <div className="relative flex h-56 w-44 flex-col justify-between overflow-hidden rounded-sm border border-white/20 p-4 shadow-2xl" style={{ backgroundColor: surface, color: text }}>
                          <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: accent }} />
                          <span className="font-mono text-[7px] uppercase" style={{ color: accent }}>4:5 Feed</span>
                          <div className="text-base font-extrabold leading-tight" style={{ fontFamily: headFont }}>{displayTitle}</div>
                        </div>
                        <div className="flex h-48 w-48 flex-col items-center justify-between rounded-sm p-4 shadow-2xl" style={{ backgroundColor: accent, color: text }}>
                          <span className="self-start font-mono text-[7px] uppercase opacity-85">1:1 Square</span>
                          <span className="text-4xl font-extrabold" style={{ fontFamily: headFont }}>{monogram}</span>
                          <span className="font-mono text-[8px] uppercase">{kit.name}</span>
                        </div>
                        <div className="relative flex h-64 w-36 flex-col justify-between overflow-hidden rounded-sm p-3.5 shadow-2xl" style={{ backgroundColor: primary, color: surface }}>
                          <span className="font-mono text-[7px] uppercase" style={{ color: accent }}>9:16 Story</span>
                          <div>
                            <div className="text-sm font-extrabold leading-tight" style={{ fontFamily: headFont }}>{displayTitle}</div>
                            <div className="mt-1 text-[8px] opacity-70">{displaySubtitle}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 5. BROADCAST ON-AIR KEYFRAME */}
                  {artboardId === "broadcast-thumb" && (
                    <div className="relative aspect-video w-full overflow-hidden rounded-sm border border-white/15 bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoSrc} alt="Broadcast frame" className="h-full w-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-r from-black/88 via-black/45 to-black/20" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
                      {grainLayer}
                      <div className="absolute inset-y-0 left-0 w-2" style={{ backgroundColor: accent }} />
                      <div className="relative z-[2] flex h-full flex-col justify-between p-7 sm:p-11">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]" style={{ backgroundColor: accent, color: text }}>
                            <span className="h-1.5 w-1.5 rounded-full bg-white" /> LIVE · EP. 01
                          </span>
                          <span className="rounded-sm border border-white/25 bg-black/50 px-2 py-0.5 font-mono text-[9px] text-white/80 backdrop-blur">
                            1080P60 · 16:9
                          </span>
                        </div>
                        <div className="max-w-2xl">
                          <h2 className="text-4xl font-extrabold leading-[0.94] text-white sm:text-6xl" style={{ fontFamily: headFont }}>
                            {displayTitle}
                          </h2>
                          <p className="mt-2.5 text-sm text-white/80 sm:text-lg" style={{ fontFamily: bodyFont }}>
                            {displaySubtitle}
                          </p>
                        </div>
                        <div className="flex items-end justify-between">
                          <div className="flex overflow-hidden rounded-sm shadow-2xl" style={{ backgroundColor: surface }}>
                            <div className="w-1.5" style={{ backgroundColor: accent }} />
                            <div className="px-4 py-2">
                              <div className="text-xs font-bold" style={{ color: text, fontFamily: headFont }}>{kit.name}</div>
                              <div className="font-mono text-[8px] uppercase tracking-widest opacity-70" style={{ color: primary }}>Program Feed</div>
                            </div>
                          </div>
                          {brandMark("h-12 w-12", "text-lg")}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 6. PODCAST COVER + PROTRUDING VINYL DISC */}
                  {artboardId === "podcast-cover" && (
                    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-sm border border-white/15 bg-[radial-gradient(circle_at_35%_40%,#232327,#0d0d0f_72%)] p-8">
                      {grainLayer}
                      <div className="relative z-[2] flex items-center">
                        {/* Square Album Cover Sleeve */}
                        <div className="relative z-10 flex h-72 w-72 flex-col justify-between overflow-hidden rounded-[2px] border border-white/20 shadow-[0_28px_60px_rgba(0,0,0,0.85)] sm:h-80 sm:w-80" style={{ backgroundColor: surface, color: text }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoSrc} alt="Podcast cover art" className="absolute inset-0 h-full w-full object-cover opacity-55" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/45" />
                          <div className="relative z-[2] flex items-center justify-between p-5">
                            <span className="font-mono text-[8px] uppercase tracking-[0.26em]" style={{ color: accent }}>Series · 01</span>
                            {brandMark("h-8 w-8", "text-xs")}
                          </div>
                          <div className="relative z-[2] p-5">
                            <h2 className="text-3xl font-extrabold leading-[0.94] text-white" style={{ fontFamily: headFont }}>
                              {displayTitle}
                            </h2>
                            <p className="mt-1.5 text-[11px] text-white/75" style={{ fontFamily: bodyFont }}>{displaySubtitle}</p>
                            <div className="mt-3 border-t border-white/20 pt-2 font-mono text-[8px] uppercase tracking-[0.22em] text-white/60">
                              {kit.name}
                            </div>
                          </div>
                        </div>

                        {/* Matte Black Vinyl Disc with Grooves */}
                        <div className="-ml-32 hidden h-64 w-64 items-center justify-center rounded-full border border-white/10 bg-[repeating-radial-gradient(circle,#18181b_0px,#18181b_2px,#09090b_3px,#09090b_6px)] shadow-2xl sm:flex sm:h-72 sm:w-72">
                          <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-black/60 shadow-inner" style={{ backgroundColor: accent }}>
                            <div className="h-3 w-3 rounded-full bg-[rgba(8,8,12,0.68)]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 7. KINFOLK / VOGUE GALLERY POSTER */}
                  {artboardId === "editorial-poster" && (
                    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-sm border border-white/15 bg-[rgba(18,18,24,0.58)] p-6">
                      <div
                        className="relative flex h-full max-h-[460px] aspect-[4/5] flex-col justify-between overflow-hidden rounded-[2px] border border-white/15 p-5 shadow-[0_32px_70px_rgba(0,0,0,0.85)]"
                        style={{ backgroundColor: surface, color: text }}
                      >
                        {grainLayer}
                        <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: accent }} />
                        <div className="relative z-[2] flex items-center justify-between pt-1">
                          <span className="font-mono text-[8px] uppercase tracking-[0.26em]" style={{ color: accent }}>{kit.name}</span>
                          <span className="font-mono text-[8px] opacity-60">NO. 0{kit.version}</span>
                        </div>

                        <div className="relative z-[2] mx-auto my-2 h-52 w-full overflow-hidden rounded-t-full border border-white/15">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoSrc} alt="Editorial poster visual" className="h-full w-full object-cover" />
                        </div>

                        <div className="relative z-[2]">
                          <h2 className="text-center text-2xl font-bold leading-none sm:text-3xl" style={{ fontFamily: headFont }}>
                            {displayTitle}
                          </h2>
                          <p className="mt-1.5 text-center text-[10px] opacity-75" style={{ fontFamily: bodyFont, color: primary }}>
                            {displaySubtitle}
                          </p>
                          <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2 font-mono text-[8px] uppercase opacity-60">
                            <span>{new Date().getFullYear()}</span>
                            <span>4:5 Gallery Print</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 8. TITANIUM MOBILE SPLASH + ADAPTIVE APP ICONS */}
                  {artboardId === "mobile-splash" && (
                    <div className="relative flex aspect-video w-full flex-wrap items-center justify-center gap-10 overflow-hidden rounded-sm border border-white/15 bg-[radial-gradient(circle_at_30%_30%,#232327,#0c0c0e_72%)] p-6">
                      {grainLayer}
                      {/* Titanium Phone Frame */}
                      <div className="relative z-[2] flex h-[430px] w-[212px] flex-col justify-between overflow-hidden rounded-[34px] border-[6px] border-white/[0.08] bg-black p-4 shadow-[0_32px_70px_rgba(0,0,0,0.85)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photoSrc} alt="Mobile splash backdrop" className="absolute inset-0 h-full w-full object-cover opacity-35" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/50" />
                        <div className="relative z-[2] mx-auto h-4 w-16 rounded-full bg-black" />
                        <div className="relative z-[2] my-auto flex flex-col items-center text-center">
                          {brandMark("h-14 w-14", "text-2xl")}
                          <div className="mt-3 text-lg font-bold text-white" style={{ fontFamily: headFont }}>{kit.name}</div>
                          <div className="mt-1 text-[10px] text-white/70" style={{ fontFamily: bodyFont }}>{displaySubtitle}</div>
                        </div>
                        <div className="relative z-[2] rounded-lg py-2 text-center text-[11px] font-semibold text-white" style={{ backgroundColor: accent, fontFamily: bodyFont }}>
                          Continue
                        </div>
                      </div>

                      {/* Adaptive Icon Trio */}
                      <div className="relative z-[2] space-y-4">
                        <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/50">Adaptive App Icons</div>
                        <div className="flex gap-3">
                          {[
                            { label: "Accent", bg: accent, fg: text },
                            { label: "Dark", bg: surface, fg: text },
                            { label: "Light", bg: "#f4f1ea", fg: "#141416" }
                          ].map((ic) => (
                            <div key={ic.label} className="text-center">
                              <div
                                className="flex h-16 w-16 items-center justify-center rounded-[18px] border border-white/15 shadow-xl"
                                style={{ backgroundColor: ic.bg, color: ic.fg, fontFamily: headFont }}
                              >
                                <span className="text-xl font-extrabold">{monogram}</span>
                              </div>
                              <div className="mt-1.5 font-mono text-[8px] uppercase text-white/55">{ic.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Adobe-style Properties Inspector */}
        <aside className="space-y-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3.5">
          <div className="border-b border-white/[0.08] pb-2">
            <div className="text-xs font-semibold text-[#f5f5f7]">Properties</div>
            <div className="font-mono text-[9px] text-[#71717a]">{spec.label} · {spec.formatLabel}</div>
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] text-[#a1a1aa]">
              Artboard headline
              <input
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={i.lowerThirdTitle || kit.name}
                className="mt-1 h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none focus:border-white/[0.16]"
              />
            </label>
            <label className="block text-[10px] text-[#a1a1aa]">
              Subtitle / tagline
              <input
                value={customSubtitle}
                onChange={(e) => setCustomSubtitle(e.target.value)}
                placeholder={i.lowerThirdSubtitle || "Production Identity"}
                className="mt-1 h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none focus:border-white/[0.16]"
              />
            </label>
          </div>

          {artboardId === "business-card" && (
            <div className="space-y-2 border-t border-white/[0.08] pt-3">
              <div className="text-[10px] font-medium text-[#f5f5f7]">Print Stock Finish</div>
              <div className="grid grid-cols-3 gap-1">
                {(["obsidian", "ivory", "foil"] as CardFinish[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFinish(f)}
                    className={`rounded border py-1 font-mono text-[9px] uppercase ${
                      finish === f ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <input
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder={displayEmail}
                className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[10px] text-[#f5f5f7] outline-none"
              />
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+1 (000) 000-0000"
                className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[10px] text-[#f5f5f7] outline-none"
              />
            </div>
          )}

          <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
            <label className="block text-[10px] text-[#a1a1aa]">
              Print / Film Grain · {grainOpacity}%
              <input
                type="range"
                min="0"
                max="35"
                value={grainOpacity}
                onChange={(e) => setGrainOpacity(Number(e.target.value))}
                className="mt-1 w-full accent-[#d11a2a]"
              />
            </label>
          </div>

          <div className="space-y-2 border-t border-white/[0.08] pt-3">
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#f5f5f7]">
              <ImageIcon className="h-3 w-3" /> Studio Photography
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {STUDIO_TEMPLATE_PHOTOS.slice(0, 8).map((p) => {
                const selected = photoSrc === p.src;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPhotoSrc(p.src)}
                    className={`overflow-hidden rounded border transition-colors ${
                      selected ? "border-white/[0.16]" : "border-white/[0.08] opacity-75 hover:opacity-100"
                    }`}
                    title={p.name}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt={p.name} className="h-11 w-full object-cover" />
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
