"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Search, Sparkles } from "lucide-react";
import type { CaptionCue, CaptionStylePreset } from "@/lib/types";
import {
  DRIX_CAPTION_CATEGORIES,
  DRIX_CAPTION_STYLES,
  getActiveCaptionWordState,
  getCaptionStyleDef,
  type CaptionTemplateCategory,
  type CaptionWordMotion,
  type DrixCaptionStyleDef
} from "@/lib/drix-engine";
import { ensureDRIXFontLoaded, subscribeDRIXFonts } from "@/lib/drix-fonts-textures";

function buildOutlineTextShadow(
  strokeColor: string,
  strokeWidthPx: number,
  extraShadow?: string
): string | undefined {
  const parts: string[] = [];
  if (strokeColor && strokeColor !== "transparent" && strokeWidthPx > 0) {
    const r = Math.max(1, Math.min(4, strokeWidthPx));
    const offsets: Array<[number, number]> = [
      [-r, -r],
      [r, -r],
      [-r, r],
      [r, r],
      [0, -r],
      [0, r],
      [-r, 0],
      [r, 0]
    ];
    for (const [dx, dy] of offsets) {
      parts.push(`${dx.toFixed(1)}px ${dy.toFixed(1)}px 0 ${strokeColor}`);
    }
  }
  if (extraShadow) parts.push(extraShadow);
  return parts.length > 0 ? parts.join(", ") : undefined;
}

function computeActiveWordTransform(
  motion: CaptionWordMotion,
  wordProgress: number,
  isKineticSlant: boolean
): string | undefined {
  // Smooth onset impulse peaking near word onset (~0.18 progress) and settling crisply
  const p = Math.max(0, Math.min(1, wordProgress));
  const impulse = Math.sin(Math.min(1, p * 2.6) * Math.PI);
  const slant = isKineticSlant ? " skewX(-6deg)" : "";

  switch (motion) {
    case "pop": {
      const s = 1.07 + 0.08 * impulse;
      return `scale(${s.toFixed(3)})${slant}`;
    }
    case "bounce": {
      const s = 1.06 + 0.1 * impulse;
      const ty = -(1.5 + 3.5 * impulse);
      return `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})${slant}`;
    }
    case "lift": {
      const ty = -(1.5 + 2.0 * Math.sin(p * Math.PI));
      const s = 1.03 + 0.03 * impulse;
      return `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})${slant}`;
    }
    case "snap": {
      const s = 1.04 + 0.04 * (1 - Math.min(1, p * 3));
      return `scale(${s.toFixed(3)})${slant}`;
    }
    case "slide-up": {
      const ty = 4 * (1 - Math.min(1, p * 3.5));
      return `translateY(${ty.toFixed(1)}px)${slant}`;
    }
    case "glow-pulse": {
      const s = 1.03 + 0.03 * impulse;
      return `scale(${s.toFixed(3)})${slant}`;
    }
    case "steady":
    default:
      return isKineticSlant ? "skewX(-5deg) scale(1.04)" : undefined;
  }
}

export type CaptionOverlayStyleConfig = {
  fontSize: number;
  position: "bottom" | "center" | "top";
  background: boolean;
  uppercase: boolean;
  accentColor?: string;
  preset: CaptionStylePreset;
  highlightColor?: string;
  karaokeWordHighlight?: boolean;
  showSpeaker?: boolean;
  syncOffsetMs?: number;
};

/**
 * Core visual word-renderer used identically by BOTH the Program Monitor overlay
 * and the Live Animated Template Gallery previews.
 */
export function DrixCaptionWordStrip({
  styleDef,
  words,
  activeIndex,
  wordProgress,
  useKaraoke,
  uppercase,
  fontSizePx,
  highlightOverride,
  backgroundEnabled,
  speakerLabel,
  compact = false
}: {
  styleDef: DrixCaptionStyleDef;
  words: string[];
  activeIndex: number;
  wordProgress: number;
  useKaraoke: boolean;
  uppercase: boolean;
  fontSizePx: number;
  highlightOverride?: string;
  backgroundEnabled?: boolean;
  speakerLabel?: string;
  compact?: boolean;
}) {
  const highlightColor = highlightOverride || styleDef.highlightColor;
  const mode = styleDef.highlightMode;
  const strokeScale = compact ? 0.58 : 1;
  const baseStrokeW = (styleDef.strokeWidthPx ?? 0) * strokeScale;
  const baseShadow = buildOutlineTextShadow(
    mode === "outline-fill" ? "transparent" : styleDef.strokeColor,
    baseStrokeW,
    styleDef.shadowCss
  );

  const showBg =
    styleDef.bgColor !== "transparent" ||
    (backgroundEnabled && styleDef.id === "classic-box");
  const resolvedBg =
    styleDef.bgColor !== "transparent"
      ? styleDef.bgColor
      : showBg
        ? "rgba(0,0,0,0.84)"
        : "transparent";

  const containerStyle: CSSProperties = {
    fontSize: `${fontSizePx}px`,
    fontFamily: styleDef.fontFamily,
    fontWeight: styleDef.fontWeight,
    fontStyle: styleDef.italic ? "italic" : "normal",
    letterSpacing: styleDef.letterSpacing || "0.01em",
    color: styleDef.textColor,
    backgroundColor: resolvedBg,
    border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
    borderLeft: styleDef.accentBarColor
      ? `${compact ? 2.5 : 4}px solid ${styleDef.accentBarColor}`
      : styleDef.bgBorderColor
        ? `1px solid ${styleDef.bgBorderColor}`
        : undefined,
    borderRadius: `${Math.min(compact ? 8 : 999, styleDef.bgRadiusPx ?? 6)}px`,
    backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? Math.min(8, styleDef.bgBlurPx) : styleDef.bgBlurPx}px)` : undefined,
    WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? Math.min(8, styleDef.bgBlurPx) : styleDef.bgBlurPx}px)` : undefined,
    padding: showBg
      ? compact
        ? "3px 8px"
        : "0.24em 0.62em"
      : compact
        ? "1px 4px"
        : "0.1em 0.35em",
    boxShadow: showBg && styleDef.shadowCss ? "0 8px 28px rgba(0,0,0,0.55)" : undefined,
    textTransform: uppercase ? "uppercase" : "none",
    lineHeight: compact ? 1.18 : 1.2
  };

  // For typewriter mode, only show words up to the currently spoken word
  const visibleWords =
    useKaraoke && mode === "typewriter"
      ? words.slice(0, Math.max(1, activeIndex + 1))
      : words;

  return (
    <span
      className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-[0.34em] gap-y-[0.14em]"
      style={containerStyle}
    >
      {speakerLabel && (
        <span className="mr-1 text-[0.72em] font-semibold tracking-wider opacity-75">
          {speakerLabel}:
        </span>
      )}

      {useKaraoke && visibleWords.length > 0 ? (
        <>
          {visibleWords.map((word, wi) => {
            const isActive = wi === activeIndex;
            const isSpoken = wi < activeIndex;
            const isUpcoming = wi > activeIndex;

            const wordStyle: CSSProperties = {
              display: "inline-block",
              position: "relative",
              transition: "color 75ms ease-out, opacity 95ms ease-out, transform 85ms cubic-bezier(0.22, 1, 0.36, 1)",
              textShadow: baseShadow
            };

            // Dim upcoming/surrounding words based on template mode
            if (isUpcoming && styleDef.upcomingColor) {
              wordStyle.color = styleDef.upcomingColor;
            } else if (isSpoken && styleDef.spokenColor) {
              wordStyle.color = styleDef.spokenColor;
            }

            if (mode === "spotlight" && !isActive) {
              wordStyle.opacity = isSpoken ? 0.56 : 0.36;
            }

            if (mode === "outline-fill") {
              if (!isActive) {
                wordStyle.color = "transparent";
                wordStyle.WebkitTextStroke = `${Math.max(1, (styleDef.strokeWidthPx ?? 1.8) * strokeScale)}px ${styleDef.strokeColor || "#ffffff"}`;
                wordStyle.textShadow = "0 4px 14px rgba(0,0,0,0.75)";
              } else {
                wordStyle.color = highlightColor;
                wordStyle.WebkitTextStroke = `${Math.max(0.6, 0.9 * strokeScale)}px #000000`;
                wordStyle.textShadow = buildOutlineTextShadow("#000000", 1.4 * strokeScale, styleDef.shadowCss);
                if (styleDef.glowColor) {
                  wordStyle.filter = `drop-shadow(0 0 ${compact ? 5 : 10}px ${styleDef.glowColor})`;
                }
              }
            } else if (mode === "pill" && isActive) {
              wordStyle.backgroundColor = styleDef.highlightBgColor || highlightColor;
              wordStyle.color = styleDef.highlightTextColor || "#ffffff";
              wordStyle.borderRadius = compact ? "4px" : "0.24em";
              wordStyle.padding = compact ? "0 5px" : "0.04em 0.28em";
              wordStyle.textShadow = "none";
              wordStyle.boxShadow = `0 3px 14px rgba(0,0,0,0.5)`;
            } else if (mode === "box-invert" && isActive) {
              wordStyle.backgroundColor = styleDef.highlightBgColor || highlightColor;
              wordStyle.color = styleDef.highlightTextColor || "#050505";
              wordStyle.borderRadius = "2px";
              wordStyle.padding = compact ? "0 4px" : "0.03em 0.24em";
              wordStyle.textShadow = "none";
              wordStyle.boxShadow = "0 4px 16px rgba(0,0,0,0.65)";
            } else if (mode === "underline" && isActive) {
              wordStyle.color = highlightColor;
              wordStyle.paddingBottom = compact ? "1px" : "0.06em";
              wordStyle.borderBottom = `${compact ? 2 : 3}px solid ${styleDef.underlineColor || highlightColor}`;
            } else if (mode === "karaoke-sweep") {
              if (isActive) {
                const pct = Math.max(8, Math.min(100, Math.round(wordProgress * 100)));
                const unfilled = styleDef.upcomingColor || styleDef.textColor;
                wordStyle.backgroundImage = `linear-gradient(90deg, ${highlightColor} 0%, ${highlightColor} ${pct}%, ${unfilled} ${Math.min(100, pct + 4)}%, ${unfilled} 100%)`;
                wordStyle.WebkitBackgroundClip = "text";
                wordStyle.backgroundClip = "text";
                wordStyle.color = "transparent";
                wordStyle.WebkitTextFillColor = "transparent";
                wordStyle.textShadow = "none";
                wordStyle.filter = styleDef.glowColor
                  ? `drop-shadow(0 2px 6px rgba(0,0,0,0.9)) drop-shadow(0 0 ${compact ? 5 : 10}px ${styleDef.glowColor})`
                  : "drop-shadow(0 2px 8px rgba(0,0,0,0.92))";
              } else if (isSpoken) {
                wordStyle.color = styleDef.spokenColor || highlightColor;
              }
            } else if (mode === "metallic-foil" && isActive) {
              wordStyle.backgroundImage =
                styleDef.gradientTextCss ||
                `linear-gradient(125deg, #ffffff 0%, ${highlightColor} 55%, #b45309 100%)`;
              wordStyle.WebkitBackgroundClip = "text";
              wordStyle.backgroundClip = "text";
              wordStyle.color = "transparent";
              wordStyle.WebkitTextFillColor = "transparent";
              wordStyle.textShadow = "none";
              wordStyle.filter = styleDef.glowColor
                ? `drop-shadow(0 3px 8px rgba(0,0,0,0.92)) drop-shadow(0 0 ${compact ? 5 : 10}px ${styleDef.glowColor})`
                : "drop-shadow(0 3px 8px rgba(0,0,0,0.95))";
            } else if (isActive) {
              wordStyle.color = highlightColor;
              if (styleDef.glowColor && (mode === "glow" || mode === "spotlight" || mode === "kinetic-slant" || mode === "color-pop")) {
                wordStyle.filter = `drop-shadow(0 0 ${compact ? 6 : 12}px ${styleDef.glowColor})`;
              }
            }

            if (isActive) {
              const tx = computeActiveWordTransform(
                styleDef.wordMotion,
                wordProgress,
                mode === "kinetic-slant"
              );
              if (tx) wordStyle.transform = tx;
            }

            return (
              <span key={`${word}-${wi}`} style={wordStyle}>
                {word}
              </span>
            );
          })}
          {mode === "typewriter" && (
            <span
              aria-hidden="true"
              className="inline-block align-middle"
              style={{
                width: compact ? "5px" : "0.38em",
                height: compact ? "11px" : "0.92em",
                backgroundColor: highlightColor,
                borderRadius: "1px",
                opacity: wordProgress % 0.5 < 0.34 ? 1 : 0.25,
                boxShadow: `0 0 8px ${highlightColor}`
              }}
            />
          )}
        </>
      ) : (
        <span style={{ textShadow: baseShadow }}>{words.join(" ")}</span>
      )}
    </span>
  );
}

/**
 * Live Program Monitor Auto Caption Overlay.
 * Locks onto exact per-word speech timings (`cue.words`) at full playback cadence.
 */
export function DrixCaptionStageOverlay({
  cue,
  currentSec,
  captionStyle
}: {
  cue: CaptionCue;
  currentSec: number;
  captionStyle: CaptionOverlayStyleConfig;
}) {
  const styleDef = useMemo(() => getCaptionStyleDef(captionStyle.preset), [captionStyle.preset]);
  const [, setFontTick] = useState(0);

  useEffect(() => {
    ensureDRIXFontLoaded(styleDef.fontFamily);
    return subscribeDRIXFonts(() => setFontTick(t => t + 1));
  }, [styleDef.fontFamily]);

  const wordState = useMemo(
    () => getActiveCaptionWordState(cue, currentSec, captionStyle.syncOffsetMs ?? 0),
    [cue, currentSec, captionStyle.syncOffsetMs]
  );

  if (wordState.words.length === 0) return null;

  const useKaraoke = captionStyle.karaokeWordHighlight ?? styleDef.karaoke;
  const uppercase = captionStyle.uppercase ?? styleDef.uppercase;
  const highlightOverride =
    captionStyle.highlightColor && captionStyle.highlightColor !== styleDef.highlightColor
      ? captionStyle.highlightColor
      : undefined;

  return (
    <div
      className={`pointer-events-none absolute inset-x-6 z-25 flex justify-center text-center ${
        captionStyle.position === "top"
          ? "top-6"
          : captionStyle.position === "center"
            ? "top-1/2 -translate-y-1/2"
            : "bottom-6"
      }`}
    >
      <DrixCaptionWordStrip
        styleDef={styleDef}
        words={wordState.words}
        activeIndex={wordState.activeIndex}
        wordProgress={wordState.wordProgress}
        useKaraoke={useKaraoke}
        uppercase={uppercase}
        fontSizePx={captionStyle.fontSize}
        highlightOverride={highlightOverride}
        backgroundEnabled={captionStyle.background}
        speakerLabel={captionStyle.showSpeaker && cue.speaker ? cue.speaker : undefined}
      />
    </div>
  );
}

const PREVIEW_DEMO_WORDS = ["THIS", "LOOKS", "SO", "CLEAN"];
const PREVIEW_DEMO_WORDS_MIXED = ["This", "looks", "so", "clean"];

/**
 * Interactive 54-Template Studio Picker with category tabs, live animated
 * word-by-word preview stage, instant search, and on-demand studio font loading.
 */
export function DrixCaptionTemplateGallery({
  selectedPreset,
  onSelectPreset,
  variant = "modal",
  sampleText
}: {
  selectedPreset: CaptionStylePreset;
  onSelectPreset: (def: DrixCaptionStyleDef) => void;
  variant?: "modal" | "inspector";
  sampleText?: string;
}) {
  const [category, setCategory] = useState<"All" | CaptionTemplateCategory>("All");
  const [search, setSearch] = useState("");
  const [hoveredId, setHoveredId] = useState<CaptionStylePreset | null>(null);
  const [animClockMs, setAnimClockMs] = useState(0);
  const [, setFontTick] = useState(0);

  // Smooth live speech cadence simulator (420ms per spoken word) for hero preview & active cards
  useEffect(() => {
    let raf = 0;
    let lastEmit = 0;
    const start = performance.now();
    const step = (now: number) => {
      if (now - lastEmit >= 45) {
        lastEmit = now;
        setAnimClockMs(now - start);
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => subscribeDRIXFonts(() => setFontTick(t => t + 1)), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DRIX_CAPTION_STYLES.filter(cs => {
      if (category !== "All" && cs.category !== category) return false;
      if (!q) return true;
      return (
        cs.label.toLowerCase().includes(q) ||
        cs.desc.toLowerCase().includes(q) ||
        cs.category.toLowerCase().includes(q) ||
        cs.fontFamily.toLowerCase().includes(q) ||
        cs.highlightMode.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  // Preload fonts for currently visible templates cleanly in small batch
  useEffect(() => {
    for (const cs of filtered.slice(0, 24)) {
      ensureDRIXFontLoaded(cs.fontFamily);
    }
  }, [filtered]);

  const previewDef = useMemo(
    () => getCaptionStyleDef(hoveredId ?? selectedPreset),
    [hoveredId, selectedPreset]
  );

  useEffect(() => {
    ensureDRIXFontLoaded(previewDef.fontFamily);
  }, [previewDef.fontFamily]);

  const sampleTokens = useMemo(() => {
    const raw = (sampleText ?? "").trim();
    if (raw) {
      const parts = raw.split(/\s+/).filter(Boolean).slice(0, 4);
      if (parts.length >= 2) return parts;
    }
    return previewDef.uppercase ? PREVIEW_DEMO_WORDS : PREVIEW_DEMO_WORDS_MIXED;
  }, [sampleText, previewDef.uppercase]);

  const wordSlotMs = 420;
  const totalCycleMs = Math.max(1, sampleTokens.length) * wordSlotMs;
  const cyclePos = animClockMs % totalCycleMs;
  const liveWordIdx = Math.min(sampleTokens.length - 1, Math.floor(cyclePos / wordSlotMs));
  const liveWordProgress = (cyclePos % wordSlotMs) / wordSlotMs;

  const isModal = variant === "modal";

  return (
    <div className="space-y-2.5">
      {/* Live Animated Hero Preview Stage */}
      <div className="relative overflow-hidden rounded-[6px] border border-[#242424] bg-black">
        <div
          className="relative flex flex-col items-center justify-center px-3 text-center"
          style={{
            height: isModal ? "96px" : "76px",
            background:
              "radial-gradient(ellipse at 50% 35%, #232326 0%, #101012 58%, #040405 100%)"
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-1.5 flex items-center justify-between px-2.5 text-[9px] uppercase tracking-wider text-[#8c8c8c]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#d4d4d4]">
              <Sparkles className="h-2.5 w-2.5 text-[#ed1c2b]" />
              {previewDef.label}
            </span>
            <span className="rounded bg-black/65 px-1.5 py-0.5 text-[8.5px] text-[#a3a3a3]">
              {previewDef.category} · {previewDef.highlightMode}
            </span>
          </div>
          <div className="mt-3">
            <DrixCaptionWordStrip
              styleDef={previewDef}
              words={sampleTokens}
              activeIndex={liveWordIdx}
              wordProgress={liveWordProgress}
              useKaraoke={true}
              uppercase={previewDef.uppercase}
              fontSizePx={isModal ? 21 : 15}
              backgroundEnabled={previewDef.bgColor !== "transparent"}
              compact={!isModal}
            />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#181818] bg-[#070707] px-2.5 py-1 text-[9.5px] text-[#8d8d8d]">
          <span className="truncate">{previewDef.desc}</span>
          <span className="ml-2 shrink-0 font-mono text-[8.5px] text-[#a3a3a3]">
            {previewDef.fontFamily.split(",")[0].replace(/['"]/g, "")}
          </span>
        </div>
      </div>

      {/* Search + Category Filter Bar */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#737373]" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={`Search ${DRIX_CAPTION_STYLES.length} templates (gold, glass, serif, sweep, news…)`}
            className="h-7 w-full rounded-[4px] border border-[#242424] bg-[#050505] pl-7 pr-2.5 text-[10.5px] text-white placeholder:text-[#666666] focus:border-[#ed1c2b] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setCategory("All")}
            className={`rounded-[3px] border px-2 py-0.5 text-[9.5px] font-medium cursor-pointer transition-colors ${
              category === "All"
                ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                : "border-[#222222] bg-[#0a0a0a] text-[#969696] hover:border-[#3a3a3a] hover:text-white"
            }`}
          >
            All ({DRIX_CAPTION_STYLES.length})
          </button>
          {DRIX_CAPTION_CATEGORIES.map(cat => {
            const count = DRIX_CAPTION_STYLES.filter(s => s.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-[3px] border px-2 py-0.5 text-[9.5px] font-medium cursor-pointer transition-colors ${
                  active
                    ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                    : "border-[#222222] bg-[#0a0a0a] text-[#969696] hover:border-[#3a3a3a] hover:text-white"
                }`}
              >
                {cat.split(" ")[0]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable 54-Template Visual Card Grid */}
      <div
        className={`grid gap-1.5 overflow-y-auto pr-0.5 ${
          isModal ? "max-h-[300px] grid-cols-2 sm:grid-cols-3" : "max-h-[290px] grid-cols-2"
        }`}
      >
        {filtered.map(cs => {
          const isSelected = selectedPreset === cs.id;
          const isHovered = hoveredId === cs.id;
          const cardWords = cs.uppercase ? ["LIVE", "SYNC"] : ["Live", "Sync"];
          const cardActiveIdx = isSelected || isHovered ? liveWordIdx % 2 : 1;
          const cardProg = isSelected || isHovered ? liveWordProgress : 0.72;

          return (
            <button
              key={cs.id}
              type="button"
              onMouseEnter={() => {
                setHoveredId(cs.id);
                ensureDRIXFontLoaded(cs.fontFamily);
              }}
              onMouseLeave={() => setHoveredId(prev => (prev === cs.id ? null : prev))}
              onClick={() => onSelectPreset(cs)}
              className={`group flex flex-col justify-between overflow-hidden rounded-[5px] border p-1.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? "border-[#ed1c2b] bg-[#1a0a0d]"
                  : "border-[#1f1f1f] bg-[#080808] hover:border-[#3f3f46] hover:bg-[#101010]"
              }`}
            >
              <div
                className="flex h-11 w-full items-center justify-center overflow-hidden rounded-[3px] px-1 text-center"
                style={{
                  background:
                    cs.bgColor.includes("250,250,250") || cs.bgColor.includes("248,244,236")
                      ? "linear-gradient(180deg, #1a1a1d 0%, #0d0d10 100%)"
                      : "radial-gradient(circle at 50% 45%, #1d1d21 0%, #09090b 100%)"
                }}
              >
                <DrixCaptionWordStrip
                  styleDef={cs}
                  words={cardWords}
                  activeIndex={cardActiveIdx}
                  wordProgress={cardProg}
                  useKaraoke={true}
                  uppercase={cs.uppercase}
                  fontSizePx={isModal ? 12.5 : 11.5}
                  backgroundEnabled={cs.bgColor !== "transparent"}
                  compact={true}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                <span className="truncate text-[10px] font-semibold text-[#e8e8e8] group-hover:text-white">
                  {cs.label}
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                  style={{ backgroundColor: cs.highlightColor }}
                />
              </div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full rounded-[4px] border border-[#1f1f1f] bg-[#070707] py-6 text-center text-[11px] text-[#7a7a7a]">
            No caption templates match &ldquo;{search}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
