"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { LayoutGrid, Search, Sparkles, Wand2 } from "lucide-react";
import type { CaptionCue, CaptionStylePreset } from "@/lib/types";
import {
  DRIX_CAPTION_ART_EFFECTS,
  DRIX_CAPTION_CATEGORIES,
  DRIX_CAPTION_LAYOUTS,
  DRIX_CAPTION_STYLES,
  getActiveCaptionWordState,
  getCaptionStyleDef,
  type CaptionArtEffect,
  type CaptionLayoutMode,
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
    const r = Math.max(1, Math.min(4.2, strokeWidthPx));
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

function buildComic3DShadow(strokeWidthPx: number, compact: boolean): string {
  const r = Math.max(1.2, strokeWidthPx);
  const outline = buildOutlineTextShadow("#000000", r) || "";
  const steps = compact ? 4 : 6;
  const extrude: string[] = [];
  for (let i = 1; i <= steps; i++) {
    extrude.push(`${(i * 0.9).toFixed(1)}px ${(i * 1.15).toFixed(1)}px 0 #000000`);
  }
  extrude.push(`0 ${compact ? 6 : 12}px ${compact ? 12 : 22}px rgba(0,0,0,0.85)`);
  return [outline, ...extrude].filter(Boolean).join(", ");
}

function buildStickerCutoutShadow(compact: boolean): string {
  const r = compact ? 2.4 : 4.2;
  const parts: string[] = [];
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const dx = Math.cos(rad) * r;
    const dy = Math.sin(rad) * r;
    parts.push(`${dx.toFixed(1)}px ${dy.toFixed(1)}px 0 #ffffff`);
  }
  parts.push(`0 ${compact ? 4 : 8}px ${compact ? 10 : 18}px rgba(0,0,0,0.78)`);
  return parts.join(", ");
}

const RANSOM_TILES: Array<{ bg: string; fg: string; tiltDeg: number; font?: string }> = [
  { bg: "#09090b", fg: "#ffffff", tiltDeg: -3.4 },
  { bg: "#facc15", fg: "#09090b", tiltDeg: 2.8 },
  { bg: "#fafaf9", fg: "#09090b", tiltDeg: -2.2 },
  { bg: "#ed1c2b", fg: "#ffffff", tiltDeg: 3.2 }
];

function computeActiveWordTransform(
  motion: CaptionWordMotion,
  wordProgress: number,
  isKineticSlant: boolean,
  extraTiltDeg?: number
): string | undefined {
  const p = Math.max(0, Math.min(1, wordProgress));
  const impulse = Math.sin(Math.min(1, p * 2.6) * Math.PI);
  const slant = isKineticSlant ? " skewX(-6deg)" : "";
  const tilt = extraTiltDeg ? ` rotate(${extraTiltDeg}deg)` : "";

  switch (motion) {
    case "elastic-jelly": {
      const wave = Math.sin(Math.min(1, p * 3.4) * Math.PI);
      const sx = 1.05 + 0.18 * wave;
      const sy = 1.05 - 0.13 * wave;
      const ty = -(1.5 + 3.0 * wave);
      return `translateY(${ty.toFixed(1)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})${slant}${tilt}`;
    }
    case "zoom-slam": {
      const decay = Math.pow(1 - Math.min(1, p * 4.2), 2);
      const s = 1.05 + 0.42 * decay;
      return `scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "drop-in": {
      const decay = Math.pow(1 - Math.min(1, p * 3.8), 2);
      const ty = -13 * decay + 1.5 * impulse;
      const s = 1.05 + 0.05 * impulse;
      return `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "flip-3d": {
      const decay = Math.pow(1 - Math.min(1, p * 3.6), 2);
      const rx = 68 * decay;
      return `perspective(260px) rotateX(${rx.toFixed(1)}deg) scale(1.06)${slant}${tilt}`;
    }
    case "wave-float": {
      const ty = Math.sin(p * Math.PI * 2) * 3.5;
      const rot = Math.sin(p * Math.PI * 2) * 2.2 + (extraTiltDeg ?? 0);
      return `translateY(${ty.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(1.06)${slant}`;
    }
    case "pop": {
      const s = 1.07 + 0.09 * impulse;
      return `scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "bounce": {
      const s = 1.06 + 0.1 * impulse;
      const ty = -(1.5 + 3.8 * impulse);
      return `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "lift": {
      const ty = -(1.5 + 2.2 * Math.sin(p * Math.PI));
      const s = 1.03 + 0.03 * impulse;
      return `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "snap": {
      const s = 1.04 + 0.05 * (1 - Math.min(1, p * 3));
      return `scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "slide-up": {
      const ty = 5 * (1 - Math.min(1, p * 3.5));
      return `translateY(${ty.toFixed(1)}px)${slant}${tilt}`;
    }
    case "glow-pulse": {
      const s = 1.04 + 0.04 * impulse;
      return `scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "steady":
    default:
      if (isKineticSlant || extraTiltDeg) {
        return `${isKineticSlant ? "skewX(-5deg) scale(1.04)" : "scale(1.03)"}${tilt}`.trim();
      }
      return undefined;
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
  wordMotionOverride?: string;
};

/**
 * Multi-Format Live Caption Renderer supporting all 12 structural layout engines,
 * 14 visual text art effects, multi-color word cycling, 16 highlight modes, and 12 kinetic physics
 * identically on Program Monitor & Gallery Previews.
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
  wordMotionOverride,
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
  wordMotionOverride?: string;
  compact?: boolean;
}) {
  const baseHighlightColor = highlightOverride || styleDef.highlightColor;
  const mode = styleDef.highlightMode;
  const layout = styleDef.layoutMode || "inline-flow";
  const art: CaptionArtEffect = styleDef.artEffect || "none";
  const activeMotion = (
    wordMotionOverride && wordMotionOverride !== "auto" ? wordMotionOverride : styleDef.wordMotion
  ) as CaptionWordMotion;

  const strokeScale = compact ? 0.62 : 1;
  const baseStrokeW = (styleDef.strokeWidthPx ?? 0) * strokeScale;
  const baseShadow =
    art === "comic-3d"
      ? buildComic3DShadow(Math.max(1.4, baseStrokeW || 2.2), compact)
      : art === "sticker-cutout"
        ? buildStickerCutoutShadow(compact)
        : art === "paper-note"
          ? "none"
          : buildOutlineTextShadow(
              mode === "outline-fill" ? "transparent" : styleDef.strokeColor,
              baseStrokeW,
              styleDef.shadowCss
            );

  const showBg =
    art !== "ransom-zine" &&
    (styleDef.bgColor !== "transparent" ||
      art === "paper-note" ||
      art === "glass-prism" ||
      art === "vhs-retro" ||
      (backgroundEnabled && styleDef.id === "classic-box"));

  const resolvedBg =
    art === "paper-note"
      ? "rgba(254, 249, 238, 0.96)"
      : styleDef.bgColor !== "transparent"
        ? styleDef.bgColor
        : art === "glass-prism"
          ? "rgba(18, 20, 26, 0.58)"
          : art === "vhs-retro"
            ? "rgba(6, 8, 12, 0.84)"
            : showBg
              ? "rgba(0,0,0,0.84)"
              : "transparent";

  const resolveWordColor = (wi: number): string => {
    if (highlightOverride) return highlightOverride;
    if (styleDef.colorCycle && styleDef.colorCycle.length > 0) {
      return styleDef.colorCycle[wi % styleDef.colorCycle.length];
    }
    return baseHighlightColor;
  };

  const renderStyledWord = (
    word: string,
    wi: number,
    opts?: { forceActive?: boolean; scaleMul?: number; useAccentFont?: boolean }
  ) => {
    const isActive = opts?.forceActive ?? (useKaraoke && wi === activeIndex);
    const isSpoken = useKaraoke && wi < activeIndex;
    const isUpcoming = useKaraoke && wi > activeIndex;
    const highlightColor = resolveWordColor(wi);

    // ── ART EFFECT: RANSOM ZINE CUTOUT (Every word is its own angled magazine tile!) ──
    if (art === "ransom-zine") {
      const tile = RANSOM_TILES[wi % RANSOM_TILES.length];
      const tx = isActive
        ? computeActiveWordTransform(activeMotion, wordProgress, false, tile.tiltDeg)
        : `rotate(${tile.tiltDeg}deg)`;
      return (
        <span
          key={`${word}-${wi}`}
          style={{
            display: "inline-block",
            position: "relative",
            backgroundColor: isActive ? highlightColor : tile.bg,
            color: isActive ? "#09090b" : tile.fg,
            padding: compact ? "1px 5px" : "0.06em 0.28em",
            borderRadius: "2px",
            border: isActive ? "1.5px solid #09090b" : "1px solid rgba(255,255,255,0.16)",
            boxShadow: compact ? "2px 3px 0 rgba(0,0,0,0.85)" : "3px 4px 0 rgba(0,0,0,0.92)",
            textShadow: "none",
            transform: tx,
            fontSize: opts?.scaleMul ? `${opts.scaleMul.toFixed(2)}em` : undefined,
            zIndex: isActive ? 3 : 1,
            transition: "transform 80ms cubic-bezier(0.22, 1, 0.36, 1), background-color 80ms ease-out"
          }}
        >
          {word}
        </span>
      );
    }

    const wordStyle: CSSProperties = {
      display: "inline-block",
      position: "relative",
      transition:
        "color 75ms ease-out, opacity 95ms ease-out, filter 95ms ease-out, transform 85ms cubic-bezier(0.22, 1, 0.36, 1)",
      textShadow: baseShadow
    };

    if (opts?.scaleMul && opts.scaleMul !== 1) {
      wordStyle.fontSize = `${opts.scaleMul.toFixed(2)}em`;
      wordStyle.lineHeight = 1.05;
    }

    if ((opts?.useAccentFont || (layout === "dual-font-editorial" && isActive)) && styleDef.accentFontFamily) {
      wordStyle.fontFamily = styleDef.accentFontFamily;
      if (styleDef.accentItalic) wordStyle.fontStyle = "italic";
      if (!opts?.scaleMul) {
        wordStyle.fontSize = compact ? "1.22em" : "1.32em";
        wordStyle.lineHeight = 1.02;
      }
    }

    if (art === "paper-note") {
      wordStyle.color = "#18181b";
      wordStyle.textShadow = "none";
    } else if (isUpcoming && styleDef.upcomingColor) {
      wordStyle.color = styleDef.upcomingColor;
    } else if (isSpoken && styleDef.spokenColor) {
      wordStyle.color = styleDef.spokenColor;
    }

    if (mode === "spotlight" && !isActive && useKaraoke) {
      wordStyle.opacity = isSpoken ? 0.56 : 0.36;
    }

    if (mode === "blur-focus" && !isActive && useKaraoke) {
      wordStyle.opacity = isSpoken ? 0.54 : 0.4;
      wordStyle.filter = `blur(${compact ? 0.85 : 1.65}px)`;
    }

    // ── ART EFFECT: DIE-CUT VINYL STICKER ──
    if (art === "sticker-cutout") {
      const baseTilt = wi % 2 === 0 ? -3.0 : 2.6;
      wordStyle.color = isActive ? highlightColor : "#121216";
      wordStyle.WebkitTextStroke = `${compact ? 0.7 : 1.2}px #09090b`;
      wordStyle.textShadow = buildStickerCutoutShadow(compact);
      wordStyle.padding = compact ? "0 2px" : "0 0.08em";
      wordStyle.transform = isActive
        ? computeActiveWordTransform(activeMotion, wordProgress, false, baseTilt)
        : `rotate(${baseTilt}deg)`;
      wordStyle.zIndex = isActive ? 3 : 1;
      return (
        <span key={`${word}-${wi}`} style={wordStyle}>
          {word}
        </span>
      );
    }

    // ── ART EFFECT: DUAL-LAYER NEON TUBE ──
    if (art === "neon-tube" && isActive && mode !== "karaoke-sweep") {
      wordStyle.color = "#ffffff";
      wordStyle.textShadow = `0 0 4px #ffffff, 0 0 ${compact ? 8 : 14}px ${highlightColor}, 0 0 ${compact ? 16 : 28}px ${highlightColor}, 0 0 ${compact ? 24 : 42}px ${highlightColor}`;
    } else if (art === "rgb-glitch") {
      const kick = isActive ? (compact ? 2.2 : 3.4) : compact ? 1.1 : 1.8;
      wordStyle.color = isActive ? "#ffffff" : styleDef.textColor;
      wordStyle.textShadow = `${-kick}px 0 0 #22d3ee, ${kick}px 0 0 #ed1c2b, 0 3px 12px rgba(0,0,0,0.9)`;
    } else if (art === "fire-ember" && isActive) {
      wordStyle.backgroundImage = "linear-gradient(180deg, #fffbeb 0%, #fde047 34%, #f97316 68%, #dc2626 100%)";
      wordStyle.WebkitBackgroundClip = "text";
      wordStyle.backgroundClip = "text";
      wordStyle.color = "transparent";
      wordStyle.WebkitTextFillColor = "transparent";
      wordStyle.textShadow = "none";
      wordStyle.filter = `drop-shadow(0 2px 2px #000000) drop-shadow(0 0 ${compact ? 7 : 14}px rgba(249,115,22,0.85))`;
    } else if (art === "chrome-bevel" && isActive) {
      wordStyle.backgroundImage = "linear-gradient(180deg, #ffffff 0%, #e2e8f0 44%, #475569 54%, #f8fafc 100%)";
      wordStyle.WebkitBackgroundClip = "text";
      wordStyle.backgroundClip = "text";
      wordStyle.color = "transparent";
      wordStyle.WebkitTextFillColor = "transparent";
      wordStyle.textShadow = "none";
      wordStyle.filter = `drop-shadow(0 ${compact ? 2 : 3}px 0 #000000) drop-shadow(0 4px 10px rgba(0,0,0,0.9))`;
    } else if (art === "gold-emboss" && isActive) {
      wordStyle.backgroundImage = "linear-gradient(180deg, #fef9c3 0%, #facc15 44%, #ca8a04 72%, #fef08a 100%)";
      wordStyle.WebkitBackgroundClip = "text";
      wordStyle.backgroundClip = "text";
      wordStyle.color = "transparent";
      wordStyle.WebkitTextFillColor = "transparent";
      wordStyle.textShadow = "none";
      wordStyle.filter = `drop-shadow(0 ${compact ? 2 : 3}px 0 #1c1303) drop-shadow(0 0 ${compact ? 6 : 12}px rgba(234,179,8,0.65))`;
    } else if (art === "double-shadow-pop" && isActive && mode !== "pill" && mode !== "box-invert") {
      wordStyle.color = "#ffffff";
      const d1 = compact ? 2.5 : 4;
      const d2 = compact ? 5 : 8;
      wordStyle.textShadow = `${buildOutlineTextShadow("#000000", compact ? 1.2 : 2) || ""}, ${d1}px ${d1}px 0 ${highlightColor}, ${d2}px ${d2}px 0 #000000`;
    } else if (art === "paper-note" && isActive) {
      wordStyle.backgroundImage = "linear-gradient(104deg, transparent 2%, #fde047 6%, #fde047 94%, transparent 98%)";
      wordStyle.color = "#18181b";
      wordStyle.padding = compact ? "0 4px" : "0.02em 0.22em";
      wordStyle.borderRadius = "2px";
      wordStyle.textShadow = "none";
    } else if (mode === "outline-fill") {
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
      wordStyle.borderRadius = compact ? "4px" : "0.26em";
      wordStyle.padding = compact ? "0 5px" : "0.04em 0.3em";
      wordStyle.textShadow = "none";
      wordStyle.boxShadow = "0 3px 14px rgba(0,0,0,0.52)";
      wordStyle.zIndex = 2;
    } else if (mode === "gradient-pill" && isActive) {
      wordStyle.backgroundImage =
        styleDef.gradientBgCss ||
        `linear-gradient(135deg, ${highlightColor} 0%, #09090b 100%)`;
      wordStyle.color = styleDef.highlightTextColor || "#ffffff";
      wordStyle.borderRadius = compact ? "4px" : "0.28em";
      wordStyle.padding = compact ? "0 6px" : "0.05em 0.34em";
      wordStyle.textShadow = "none";
      wordStyle.boxShadow = "0 4px 18px rgba(0,0,0,0.6)";
      wordStyle.zIndex = 2;
    } else if (mode === "box-invert" && isActive) {
      wordStyle.backgroundColor = styleDef.highlightBgColor || highlightColor;
      wordStyle.color = styleDef.highlightTextColor || "#050505";
      wordStyle.borderRadius = "2px";
      wordStyle.padding = compact ? "0 4px" : "0.03em 0.25em";
      wordStyle.textShadow = "none";
      wordStyle.boxShadow = "0 4px 16px rgba(0,0,0,0.68)";
      wordStyle.zIndex = 2;
    } else if (mode === "brush-stroke" && isActive) {
      const brushBg = styleDef.highlightBgColor || highlightColor;
      wordStyle.backgroundImage = `linear-gradient(102deg, transparent 2%, ${brushBg} 6%, ${brushBg} 94%, transparent 98%)`;
      wordStyle.color = styleDef.highlightTextColor || "#09090b";
      wordStyle.padding = compact ? "0 6px" : "0.02em 0.32em";
      wordStyle.borderRadius = "2px";
      wordStyle.textShadow = "none";
      wordStyle.zIndex = 2;
    } else if (mode === "double-frame" && isActive) {
      wordStyle.color = highlightColor;
      wordStyle.border = `${compact ? 1 : 1.5}px solid ${highlightColor}`;
      wordStyle.outline = `${compact ? 1 : 1}px solid ${highlightColor}`;
      wordStyle.outlineOffset = compact ? "1.5px" : "3px";
      wordStyle.borderRadius = "2px";
      wordStyle.padding = compact ? "0 4px" : "0.02em 0.24em";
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
        wordStyle.filter =
          art === "neon-tube" || styleDef.glowColor
            ? `drop-shadow(0 2px 5px rgba(0,0,0,0.9)) drop-shadow(0 0 ${compact ? 7 : 14}px ${styleDef.glowColor || highlightColor})`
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
      if (
        styleDef.glowColor &&
        (mode === "glow" || mode === "spotlight" || mode === "kinetic-slant" || mode === "color-pop" || mode === "blur-focus")
      ) {
        wordStyle.filter = `drop-shadow(0 0 ${compact ? 6 : 12}px ${styleDef.glowColor})`;
      }
    }

    if (isActive) {
      const tx = computeActiveWordTransform(
        activeMotion,
        wordProgress,
        mode === "kinetic-slant",
        layout === "split-ribbon" ? styleDef.activeWordTiltDeg ?? -2.8 : undefined
      );
      if (tx) {
        wordStyle.transform = tx;
        // Reserve slight breathing room so scaled active words never collide with adjacent words
        wordStyle.marginLeft = compact ? "0.06em" : "0.1em";
        wordStyle.marginRight = compact ? "0.06em" : "0.1em";
      }
    }

    // ── ART EFFECT: HOLLOW GHOST ECHO LAYER ──
    if (art === "hollow-echo" && isActive) {
      return (
        <span key={`${word}-${wi}`} style={{ ...wordStyle, position: "relative" }}>
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              left: compact ? "3px" : "5px",
              top: compact ? "2.5px" : "4px",
              color: "transparent",
              WebkitTextStroke: `${compact ? 1 : 1.6}px ${highlightColor}`,
              textShadow: "none",
              opacity: 0.65,
              pointerEvents: "none",
              zIndex: 0
            }}
          >
            {word}
          </span>
          <span style={{ position: "relative", zIndex: 1 }}>{word}</span>
        </span>
      );
    }

    return (
      <span key={`${word}-${wi}`} style={wordStyle}>
        {word}
      </span>
    );
  };

  const baseTypographyStyle: CSSProperties = {
    fontSize: `${fontSizePx}px`,
    fontFamily: styleDef.fontFamily,
    fontWeight: styleDef.fontWeight,
    fontStyle: styleDef.italic ? "italic" : "normal",
    letterSpacing: styleDef.letterSpacing || "0.01em",
    color: art === "paper-note" ? "#18181b" : styleDef.textColor,
    textTransform: uppercase ? "uppercase" : "none",
    lineHeight: compact ? 1.15 : 1.18
  };

  // Surface textures for container-level art effects (paper-note, glass-prism, vhs-retro)
  const containerArtStyles: CSSProperties =
    art === "paper-note"
      ? {
          backgroundImage:
            "repeating-linear-gradient(180deg, transparent 0px, transparent 13px, rgba(180,155,115,0.22) 13px, rgba(180,155,115,0.22) 14px)",
          border: "1px solid rgba(160, 138, 102, 0.45)",
          boxShadow: "0 8px 22px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.9)"
        }
      : art === "glass-prism"
        ? {
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 48%, rgba(0,0,0,0.12) 100%)",
            border: "1px solid rgba(255,255,255,0.28)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.48), 0 10px 28px rgba(0,0,0,0.68)"
          }
        : art === "vhs-retro"
          ? {
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.85)"
            }
          : {};

  const safeActiveIdx = Math.max(0, Math.min(words.length - 1, activeIndex));

  // ── LAYOUT 1: HERO WORD ───────────────────────────────────────────────────
  if (layout === "hero-word" && words.length > 0) {
    const activeWord = words[safeActiveIdx] ?? words[0];
    const prevWord = safeActiveIdx > 0 ? words[safeActiveIdx - 1] : null;
    return (
      <div
        className="inline-flex flex-col items-center justify-center"
        style={baseTypographyStyle}
      >
        {prevWord && !compact && (
          <span
            className="mb-0.5 text-[0.42em] tracking-[0.14em] opacity-45"
            style={{ color: styleDef.textColor, textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}
          >
            {prevWord}
          </span>
        )}
        {renderStyledWord(activeWord, safeActiveIdx, {
          forceActive: true,
          scaleMul: compact ? 1.24 : 1.52,
          useAccentFont: Boolean(styleDef.accentFontFamily)
        })}
      </div>
    );
  }

  // ── LAYOUT 2: STACKED PUNCH ───────────────────────────────────────────────
  if (layout === "stacked-punch" && words.length >= 2) {
    const topWords = words.filter((_, i) => i !== safeActiveIdx);
    const punchWord = words[safeActiveIdx];
    return (
      <div
        className="inline-flex flex-col items-center justify-center"
        style={{
          ...baseTypographyStyle,
          backgroundColor: showBg ? resolvedBg : "transparent",
          border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
          borderRadius: `${Math.min(compact ? 8 : 16, styleDef.bgRadiusPx ?? 8)}px`,
          backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          padding: showBg ? (compact ? "3px 8px" : "0.24em 0.64em") : "0 4px",
          ...containerArtStyles
        }}
      >
        <div
          className="flex flex-wrap items-center justify-center gap-x-[0.34em] opacity-85"
          style={{
            fontSize: compact ? "0.66em" : "0.62em",
            letterSpacing: "0.1em",
            textShadow: "0 2px 8px rgba(0,0,0,0.95)"
          }}
        >
          {topWords.map((w, i) => (
            <span key={`${w}-top-${i}`}>{w}</span>
          ))}
        </div>
        <div className={compact ? "mt-0.5" : "mt-1"}>
          {renderStyledWord(punchWord, safeActiveIdx, {
            forceActive: true,
            scaleMul: compact ? 1.14 : 1.38,
            useAccentFont: Boolean(styleDef.accentFontFamily)
          })}
        </div>
      </div>
    );
  }

  // ── LAYOUT 3: VERTICAL STACK ──────────────────────────────────────────────
  if (layout === "vertical-stack" && words.length > 0) {
    return (
      <div
        className="inline-flex flex-col items-center justify-center gap-y-[0.06em]"
        style={{
          ...baseTypographyStyle,
          backgroundColor: showBg ? resolvedBg : "transparent",
          border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
          borderRadius: `${Math.min(compact ? 8 : 16, styleDef.bgRadiusPx ?? 10)}px`,
          backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          padding: showBg ? (compact ? "3px 10px" : "0.28em 0.7em") : "0 4px",
          ...containerArtStyles
        }}
      >
        {words.slice(0, compact ? 2 : words.length).map((word, wi) =>
          renderStyledWord(word, wi, {
            scaleMul: wi === safeActiveIdx ? (compact ? 1.06 : 1.16) : 0.86
          })
        )}
      </div>
    );
  }

  const visibleWords =
    useKaraoke && mode === "typewriter"
      ? words.slice(0, Math.max(1, safeActiveIdx + 1))
      : words;

  const wordsFragment = (
    <>
      {speakerLabel && (
        <span className="mr-1 text-[0.72em] font-semibold tracking-wider opacity-75">
          {speakerLabel}:
        </span>
      )}
      {useKaraoke && visibleWords.length > 0 ? (
        <>
          {visibleWords.map((word, wi) => renderStyledWord(word, wi))}
          {mode === "typewriter" && (
            <span
              aria-hidden="true"
              className="inline-block align-middle"
              style={{
                width: compact ? "5px" : "0.38em",
                height: compact ? "10px" : "0.92em",
                backgroundColor: baseHighlightColor,
                borderRadius: "1px",
                opacity: wordProgress % 0.5 < 0.34 ? 1 : 0.25,
                boxShadow: `0 0 8px ${baseHighlightColor}`
              }}
            />
          )}
        </>
      ) : (
        <span style={{ textShadow: baseShadow }}>{words.join(" ")}</span>
      )}
    </>
  );

  // ── LAYOUT 4: NEWS CHYRON ─────────────────────────────────────────────────
  if (layout === "news-chyron") {
    const tagBg = styleDef.accentBarColor || "#ed1c2b";
    return (
      <div
        className="inline-flex max-w-full items-stretch overflow-hidden"
        style={{
          ...baseTypographyStyle,
          backgroundColor: resolvedBg,
          border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
          borderRadius: `${styleDef.bgRadiusPx ?? 3}px`,
          backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          boxShadow: "0 8px 26px rgba(0,0,0,0.72)",
          ...containerArtStyles
        }}
      >
        <span
          className="flex shrink-0 items-center justify-center font-sans font-extrabold uppercase tracking-[0.12em] text-white"
          style={{
            backgroundColor: tagBg,
            color: tagBg === "#f59e0b" || tagBg === "#facc15" ? "#050505" : "#ffffff",
            fontSize: compact ? "7.5px" : "0.52em",
            padding: compact ? "0 6px" : "0 0.7em"
          }}
        >
          {styleDef.badgeLabel || "LIVE"}
        </span>
        <span
          className="inline-flex flex-wrap items-center justify-center gap-x-[0.34em] gap-y-[0.12em]"
          style={{ padding: compact ? "3px 8px" : "0.24em 0.62em" }}
        >
          {wordsFragment}
        </span>
      </div>
    );
  }

  // ── LAYOUT 5: MAGAZINE EDITORIAL CARD ─────────────────────────────────────
  if (layout === "magazine-card") {
    const accent = styleDef.accentBarColor || baseHighlightColor;
    return (
      <div
        className="inline-flex max-w-full flex-col items-start text-left"
        style={{
          ...baseTypographyStyle,
          backgroundColor: resolvedBg,
          border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
          borderRadius: `${Math.min(compact ? 6 : 14, styleDef.bgRadiusPx ?? 4)}px`,
          backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          padding: compact ? "4px 9px" : "0.34em 0.72em",
          boxShadow: "0 10px 30px rgba(0,0,0,0.68)",
          ...containerArtStyles
        }}
      >
        <div
          className="mb-[0.18em] flex w-full items-center gap-1.5 border-b pb-[0.14em]"
          style={{ borderColor: styleDef.bgBorderColor || "rgba(255,255,255,0.16)" }}
        >
          <span
            className="inline-block shrink-0"
            style={{
              width: compact ? "8px" : "14px",
              height: compact ? "2px" : "2.5px",
              backgroundColor: accent
            }}
          />
          <span
            className="font-sans font-bold uppercase tracking-[0.18em]"
            style={{
              fontSize: compact ? "6.5px" : "0.42em",
              color: accent
            }}
          >
            {styleDef.badgeLabel || "EDITORIAL"}
          </span>
        </div>
        <span className="inline-flex flex-wrap items-center gap-x-[0.34em] gap-y-[0.12em]">
          {wordsFragment}
        </span>
      </div>
    );
  }

  // ── LAYOUT 6: SPEECH BUBBLE ───────────────────────────────────────────────
  if (layout === "speech-bubble") {
    return (
      <div className="relative inline-flex max-w-full flex-col items-center">
        <span
          className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-[0.34em] gap-y-[0.12em]"
          style={{
            ...baseTypographyStyle,
            backgroundColor: resolvedBg,
            border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
            borderRadius: `${compact ? 12 : styleDef.bgRadiusPx ?? 18}px`,
            backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
            WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
            padding: compact ? "4px 10px" : "0.28em 0.74em",
            boxShadow: styleDef.shadowCss || "0 10px 28px rgba(0,0,0,0.68)",
            ...containerArtStyles
          }}
        >
          {wordsFragment}
        </span>
        <span
          aria-hidden="true"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${compact ? 5 : 8}px solid transparent`,
            borderRight: `${compact ? 5 : 8}px solid transparent`,
            borderTop: `${compact ? 5 : 8}px solid ${resolvedBg}`,
            marginTop: "-1px"
          }}
        />
      </div>
    );
  }

  // ── LAYOUT 7: HUD BRACKET ─────────────────────────────────────────────────
  if (layout === "hud-bracket") {
    const cornerColor = styleDef.accentBarColor || baseHighlightColor;
    const cornerLen = compact ? "7px" : "11px";
    const cornerThick = compact ? "1.5px" : "2px";
    return (
      <div
        className="relative inline-flex max-w-full flex-col items-center"
        style={{
          ...baseTypographyStyle,
          backgroundColor: resolvedBg,
          backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          padding: compact ? "4px 10px" : "0.34em 0.85em",
          boxShadow: "0 8px 26px rgba(0,0,0,0.75)",
          ...containerArtStyles
        }}
      >
        <span aria-hidden="true" style={{ position: "absolute", top: 0, left: 0, width: cornerLen, height: cornerLen, borderTop: `${cornerThick} solid ${cornerColor}`, borderLeft: `${cornerThick} solid ${cornerColor}` }} />
        <span aria-hidden="true" style={{ position: "absolute", top: 0, right: 0, width: cornerLen, height: cornerLen, borderTop: `${cornerThick} solid ${cornerColor}`, borderRight: `${cornerThick} solid ${cornerColor}` }} />
        <span aria-hidden="true" style={{ position: "absolute", bottom: 0, left: 0, width: cornerLen, height: cornerLen, borderBottom: `${cornerThick} solid ${cornerColor}`, borderLeft: `${cornerThick} solid ${cornerColor}` }} />
        <span aria-hidden="true" style={{ position: "absolute", bottom: 0, right: 0, width: cornerLen, height: cornerLen, borderBottom: `${cornerThick} solid ${cornerColor}`, borderRight: `${cornerThick} solid ${cornerColor}` }} />

        {!compact && styleDef.badgeLabel && (
          <span
            className="mb-1 self-start font-mono text-[0.38em] font-bold uppercase tracking-[0.2em]"
            style={{ color: cornerColor }}
          >
            {styleDef.badgeLabel}
          </span>
        )}
        <span className="inline-flex flex-wrap items-center justify-center gap-x-[0.34em] gap-y-[0.12em]">
          {wordsFragment}
        </span>
      </div>
    );
  }

  // ── LAYOUT 8: LETTERBOX BAR ───────────────────────────────────────────────
  if (layout === "letterbox-bar") {
    const rule = styleDef.bgBorderColor || "rgba(255,255,255,0.22)";
    return (
      <span
        className="inline-flex flex-wrap items-center justify-center gap-x-[0.38em] gap-y-[0.12em]"
        style={{
          ...baseTypographyStyle,
          minWidth: compact ? "92%" : "68%",
          maxWidth: "100%",
          backgroundColor: resolvedBg,
          borderTop: `1px solid ${rule}`,
          borderBottom: `1px solid ${rule}`,
          backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          padding: compact ? "4px 8px" : "0.28em 1.2em",
          boxShadow: "0 8px 26px rgba(0,0,0,0.65)",
          ...containerArtStyles
        }}
      >
        {wordsFragment}
      </span>
    );
  }

  // ── LAYOUTS 9–12: INLINE-FLOW, DUAL-FONT, TAPE-LABEL, SPLIT-RIBBON ────────
  const containerStyle: CSSProperties = {
    ...baseTypographyStyle,
    backgroundColor: showBg ? resolvedBg : "transparent",
    border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
    borderLeft: styleDef.accentBarColor
      ? `${compact ? 2.5 : 4}px solid ${styleDef.accentBarColor}`
      : styleDef.bgBorderColor
        ? `1px solid ${styleDef.bgBorderColor}`
        : undefined,
    borderRadius: `${Math.min(compact ? 9 : 999, styleDef.bgRadiusPx ?? 6)}px`,
    backdropFilter:
      styleDef.bgBlurPx || art === "glass-prism"
        ? `blur(${compact ? Math.min(8, styleDef.bgBlurPx ?? 10) : styleDef.bgBlurPx ?? 14}px)`
        : undefined,
    WebkitBackdropFilter:
      styleDef.bgBlurPx || art === "glass-prism"
        ? `blur(${compact ? Math.min(8, styleDef.bgBlurPx ?? 10) : styleDef.bgBlurPx ?? 14}px)`
        : undefined,
    padding: showBg
      ? compact
        ? "4px 9px"
        : "0.24em 0.66em"
      : compact
        ? "2px 5px"
        : "0.1em 0.35em",
    boxShadow: showBg && styleDef.shadowCss ? styleDef.shadowCss : undefined,
    transform:
      layout === "tape-label"
        ? `rotate(${styleDef.containerTiltDeg ?? -2}deg)`
        : undefined,
    ...containerArtStyles
  };

  return (
    <span
      className={`inline-flex max-w-full flex-wrap items-baseline justify-center ${
        art === "ransom-zine" || art === "sticker-cutout"
          ? "gap-x-[0.52em] gap-y-[0.22em]"
          : "gap-x-[0.44em] gap-y-[0.16em]"
      }`}
      style={containerStyle}
    >
      {wordsFragment}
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
    if (styleDef.accentFontFamily) ensureDRIXFontLoaded(styleDef.accentFontFamily);
    return subscribeDRIXFonts(() => setFontTick(t => t + 1));
  }, [styleDef.fontFamily, styleDef.accentFontFamily]);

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
        wordMotionOverride={captionStyle.wordMotionOverride}
      />
    </div>
  );
}

const PREVIEW_DEMO_WORDS = ["STOP", "SCROLLING", "WATCH", "THIS"];
const PREVIEW_DEMO_WORDS_MIXED = ["Stop", "scrolling", "watch", "this"];

/**
 * Interactive 204-Template Studio Caption Picker.
 * Opens directly onto 36 radically unique Signature Showcases (each with its own
 * text art effect, multi-color cycle, structural layout, and kinetic physics),
 * plus full access to all 204 templates by category, art effect, layout, or search.
 */
export function DrixCaptionTemplateGallery({
  selectedPreset,
  onSelectPreset,
  variant = "modal",
  sampleText,
  wordMotionOverride
}: {
  selectedPreset: CaptionStylePreset;
  onSelectPreset: (def: DrixCaptionStyleDef) => void;
  variant?: "modal" | "inspector";
  sampleText?: string;
  wordMotionOverride?: string;
}) {
  const [category, setCategory] = useState<"Signature" | "All" | CaptionTemplateCategory>("Signature");
  const [artFilter, setArtFilter] = useState<"All" | CaptionArtEffect>("All");
  const [layoutFilter, setLayoutFilter] = useState<"All" | CaptionLayoutMode>("All");
  const [search, setSearch] = useState("");
  const [hoveredId, setHoveredId] = useState<CaptionStylePreset | null>(null);
  const [visibleCount, setVisibleCount] = useState(48);
  const [animClockMs, setAnimClockMs] = useState(0);
  const [, setFontTick] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  const signatureCount = useMemo(
    () => DRIX_CAPTION_STYLES.filter(s => s.featured).length,
    []
  );

  useEffect(() => {
    let raf = 0;
    let lastEmit = 0;
    const start = performance.now();
    const step = (now: number) => {
      if (now - lastEmit >= 44) {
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
    // If user types a search query or picks a specific art/layout filter while on Signature, search the full 204 catalog automatically!
    const effectiveCategory =
      category === "Signature" && (q || artFilter !== "All" || layoutFilter !== "All")
        ? "All"
        : category;

    return DRIX_CAPTION_STYLES.filter(cs => {
      if (effectiveCategory === "Signature" && !cs.featured) return false;
      if (effectiveCategory !== "Signature" && effectiveCategory !== "All" && cs.category !== effectiveCategory) {
        return false;
      }
      if (artFilter !== "All" && (cs.artEffect || "none") !== artFilter) return false;
      if (layoutFilter !== "All" && cs.layoutMode !== layoutFilter) return false;
      if (!q) return true;
      return (
        cs.label.toLowerCase().includes(q) ||
        cs.desc.toLowerCase().includes(q) ||
        cs.category.toLowerCase().includes(q) ||
        cs.layoutMode.toLowerCase().includes(q) ||
        (cs.artEffect?.toLowerCase().includes(q) ?? false) ||
        cs.fontFamily.toLowerCase().includes(q) ||
        (cs.accentFontFamily?.toLowerCase().includes(q) ?? false) ||
        cs.highlightMode.toLowerCase().includes(q) ||
        cs.wordMotion.toLowerCase().includes(q)
      );
    });
  }, [category, artFilter, layoutFilter, search]);

  useEffect(() => {
    setVisibleCount(48);
    if (gridRef.current) gridRef.current.scrollTop = 0;
  }, [category, artFilter, layoutFilter, search]);

  const visibleItems = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  useEffect(() => {
    for (const cs of visibleItems.slice(0, 36)) {
      ensureDRIXFontLoaded(cs.fontFamily);
      if (cs.accentFontFamily) ensureDRIXFontLoaded(cs.accentFontFamily);
    }
  }, [visibleItems]);

  const previewDef = useMemo(
    () => getCaptionStyleDef(hoveredId ?? selectedPreset),
    [hoveredId, selectedPreset]
  );

  useEffect(() => {
    ensureDRIXFontLoaded(previewDef.fontFamily);
    if (previewDef.accentFontFamily) ensureDRIXFontLoaded(previewDef.accentFontFamily);
  }, [previewDef.fontFamily, previewDef.accentFontFamily]);

  const sampleTokens = useMemo(() => {
    const raw = (sampleText ?? "").trim();
    if (raw) {
      const parts = raw.split(/\s+/).filter(Boolean).slice(0, 4);
      if (parts.length >= 2) return parts;
    }
    return previewDef.uppercase ? PREVIEW_DEMO_WORDS : PREVIEW_DEMO_WORDS_MIXED;
  }, [sampleText, previewDef.uppercase]);

  const wordSlotMs = 430;
  const totalCycleMs = Math.max(1, sampleTokens.length) * wordSlotMs;
  const cyclePos = animClockMs % totalCycleMs;
  const liveWordIdx = Math.min(sampleTokens.length - 1, Math.floor(cyclePos / wordSlotMs));
  const liveWordProgress = (cyclePos % wordSlotMs) / wordSlotMs;

  const isModal = variant === "modal";
  const layoutLabel =
    DRIX_CAPTION_LAYOUTS.find(l => l.id === previewDef.layoutMode)?.label || previewDef.layoutMode;
  const artLabel =
    previewDef.artEffect && previewDef.artEffect !== "none"
      ? DRIX_CAPTION_ART_EFFECTS.find(a => a.id === previewDef.artEffect)?.label
      : null;

  return (
    <div className="space-y-2.5">
      {/* Live Animated Multi-Format Hero Stage */}
      <div className="relative overflow-hidden rounded-[6px] border border-[#242424] bg-black">
        <div
          className="relative flex flex-col items-center justify-center px-3 text-center"
          style={{
            height: isModal ? "122px" : "96px",
            background:
              "radial-gradient(ellipse at 50% 35%, #26262c 0%, #101014 58%, #040405 100%)"
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-1.5 flex items-center justify-between px-2.5 text-[9px] uppercase tracking-wider text-[#8c8c8c]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#f2f2f2]">
              <Sparkles className="h-2.5 w-2.5 text-[#ed1c2b]" />
              {previewDef.label}
            </span>
            <span className="rounded bg-black/75 px-1.5 py-0.5 text-[8.5px] text-[#c4c4c4]">
              {artLabel ? `${artLabel} · ` : ""}
              {layoutLabel} · {previewDef.wordMotion}
            </span>
          </div>
          <div className="mt-4">
            <DrixCaptionWordStrip
              styleDef={previewDef}
              words={sampleTokens}
              activeIndex={liveWordIdx}
              wordProgress={liveWordProgress}
              useKaraoke={true}
              uppercase={previewDef.uppercase}
              fontSizePx={isModal ? 22 : 16}
              backgroundEnabled={previewDef.bgColor !== "transparent"}
              wordMotionOverride={wordMotionOverride}
              compact={!isModal}
            />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#181818] bg-[#070707] px-2.5 py-1 text-[9.5px] text-[#969696]">
          <span className="truncate">{previewDef.desc}</span>
          <span className="ml-2 shrink-0 font-mono text-[8.5px] text-[#a3a3a3]">
            {previewDef.fontFamily.split(",")[0].replace(/['"]/g, "")}
            {previewDef.accentFontFamily
              ? ` + ${previewDef.accentFontFamily.split(",")[0].replace(/['"]/g, "")}`
              : ""}
          </span>
        </div>
      </div>

      {/* Search + Signature / Category Tabs + Art Effects + Layout Filters */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#737373]" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={`Search ${DRIX_CAPTION_STYLES.length} unique styles (sticker, 3D, neon, glitch, VHS, zine, fire, bubble…)`}
            className="h-7 w-full rounded-[4px] border border-[#242424] bg-[#050505] pl-7 pr-2.5 text-[10.5px] text-white placeholder:text-[#666666] focus:border-[#ed1c2b] focus:outline-none"
          />
        </div>

        {/* Featured Signature Tab + All + 10 Categories */}
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => {
              setCategory("Signature");
              setArtFilter("All");
              setLayoutFilter("All");
            }}
            className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 text-[9px] font-semibold cursor-pointer transition-colors ${
              category === "Signature" && artFilter === "All" && layoutFilter === "All"
                ? "border-[#ed1c2b] bg-[#2a0b10] text-white"
                : "border-[#2a2a2a] bg-[#0d0d0d] text-[#d4d4d4] hover:border-[#ed1c2b] hover:text-white"
            }`}
          >
            <Sparkles className="h-2.5 w-2.5 text-[#ed1c2b]" />
            Signature ({signatureCount})
          </button>
          <button
            type="button"
            onClick={() => setCategory("All")}
            className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-medium cursor-pointer transition-colors ${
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
                className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-medium cursor-pointer transition-colors ${
                  active
                    ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                    : "border-[#222222] bg-[#0a0a0a] text-[#969696] hover:border-[#3a3a3a] hover:text-white"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Text Art Effect Filter Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <Wand2 className="h-3 w-3 shrink-0 text-[#ed1c2b]" />
          <button
            type="button"
            onClick={() => setArtFilter("All")}
            className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[8.5px] font-medium cursor-pointer ${
              artFilter === "All"
                ? "border-[#525252] bg-[#1e1e1e] text-white"
                : "border-[#1b1b1b] bg-[#060606] text-[#858585] hover:text-[#e5e5e5]"
            }`}
          >
            All Effects
          </button>
          {DRIX_CAPTION_ART_EFFECTS.map(eff => (
            <button
              key={eff.id}
              type="button"
              onClick={() => setArtFilter(eff.id)}
              className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[8.5px] font-medium cursor-pointer ${
                artFilter === eff.id
                  ? "border-[#ed1c2b] bg-[#220a0e] text-white"
                  : "border-[#1b1b1b] bg-[#060606] text-[#858585] hover:text-[#e5e5e5]"
              }`}
            >
              {eff.label}
            </button>
          ))}
        </div>

        {/* 12 Structural Format Filters */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <LayoutGrid className="h-3 w-3 shrink-0 text-[#737373]" />
          <button
            type="button"
            onClick={() => setLayoutFilter("All")}
            className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[8.5px] font-medium cursor-pointer ${
              layoutFilter === "All"
                ? "border-[#525252] bg-[#1e1e1e] text-white"
                : "border-[#1b1b1b] bg-[#060606] text-[#7f7f7f] hover:text-[#d4d4d4]"
            }`}
          >
            Any Layout
          </button>
          {DRIX_CAPTION_LAYOUTS.map(lay => (
            <button
              key={lay.id}
              type="button"
              onClick={() => setLayoutFilter(lay.id)}
              className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[8.5px] font-medium cursor-pointer ${
                layoutFilter === lay.id
                  ? "border-[#ed1c2b] bg-[#1f0a0d] text-white"
                  : "border-[#1b1b1b] bg-[#060606] text-[#7f7f7f] hover:text-[#d4d4d4]"
              }`}
            >
              {lay.label}
            </button>
          ))}
        </div>
      </div>

      {/* High-Impact Visual Card Grid */}
      <div
        ref={gridRef}
        onScroll={e => {
          const el = e.currentTarget;
          if (
            visibleCount < filtered.length &&
            el.scrollHeight - el.scrollTop - el.clientHeight < 180
          ) {
            setVisibleCount(c => Math.min(filtered.length, c + 48));
          }
        }}
        className={`grid gap-2 overflow-y-auto pr-0.5 ${
          isModal ? "max-h-[340px] grid-cols-2 sm:grid-cols-3" : "max-h-[330px] grid-cols-2"
        }`}
      >
        {visibleItems.map(cs => {
          const isSelected = selectedPreset === cs.id;
          const isHovered = hoveredId === cs.id;
          const cardWords =
            cs.previewPhrase && cs.previewPhrase.length > 0
              ? cs.previewPhrase
              : cs.layoutMode === "hero-word"
                ? [cs.uppercase ? "BOOM" : "Boom"]
                : cs.uppercase
                  ? ["WATCH", "THIS"]
                  : ["Watch", "This"];
          const cardActiveIdx =
            cardWords.length <= 1
              ? 0
              : isSelected || isHovered
                ? liveWordIdx % cardWords.length
                : cardWords.length - 1;
          const cardProg = isSelected || isHovered ? liveWordProgress : 0.72;
          const isLightCard =
            cs.artEffect === "paper-note" ||
            cs.bgColor.includes("250,") ||
            cs.bgColor.includes("255,255,255,0.9") ||
            cs.bgColor.includes("248,244") ||
            cs.bgColor.includes("246,241") ||
            cs.bgColor === "#fafaf9" ||
            cs.bgColor === "#e7d8c1";

          const cardArtTag =
            cs.artEffect && cs.artEffect !== "none"
              ? DRIX_CAPTION_ART_EFFECTS.find(a => a.id === cs.artEffect)?.label
              : DRIX_CAPTION_LAYOUTS.find(l => l.id === cs.layoutMode)?.label;

          return (
            <button
              key={cs.id}
              type="button"
              onMouseEnter={() => {
                setHoveredId(cs.id);
                ensureDRIXFontLoaded(cs.fontFamily);
                if (cs.accentFontFamily) ensureDRIXFontLoaded(cs.accentFontFamily);
              }}
              onMouseLeave={() => setHoveredId(prev => (prev === cs.id ? null : prev))}
              onClick={() => onSelectPreset(cs)}
              className={`group flex flex-col justify-between overflow-hidden rounded-[6px] border p-1.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? "border-[#ed1c2b] bg-[#1a0a0d]"
                  : "border-[#222222] bg-[#080808] hover:border-[#44444a] hover:bg-[#111113]"
              }`}
            >
              <div
                className={`flex w-full items-center justify-center overflow-hidden rounded-[4px] px-1.5 text-center ${
                  isModal ? "h-[74px]" : "h-[64px]"
                }`}
                style={{
                  background: isLightCard
                    ? "linear-gradient(180deg, #1f1f24 0%, #0e0e12 100%)"
                    : "radial-gradient(circle at 50% 45%, #23232a 0%, #09090b 100%)"
                }}
              >
                <DrixCaptionWordStrip
                  styleDef={cs}
                  words={cardWords}
                  activeIndex={cardActiveIdx}
                  wordProgress={cardProg}
                  useKaraoke={true}
                  uppercase={cs.uppercase}
                  fontSizePx={isModal ? 15 : 13.5}
                  backgroundEnabled={cs.bgColor !== "transparent"}
                  compact={true}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                <div className="min-w-0">
                  <div className="truncate text-[10.5px] font-semibold text-[#ececec] group-hover:text-white">
                    {cs.label}
                  </div>
                  <div className="truncate text-[8.5px] text-[#888888]">
                    {cardArtTag}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  {cs.colorCycle && cs.colorCycle.length > 1 ? (
                    cs.colorCycle.slice(0, 3).map((hex, ci) => (
                      <span
                        key={`${cs.id}-sw-${ci}`}
                        className="h-2 w-2 rounded-full border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))
                  ) : (
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/25"
                      style={{ backgroundColor: cs.highlightColor }}
                    />
                  )}
                </div>
              </div>
            </button>
          );
        })}

        {visibleCount < filtered.length && (
          <div className="col-span-full flex items-center justify-between rounded-[4px] border border-[#1f1f1f] bg-[#0a0a0a] px-2.5 py-1.5 text-[10px] text-[#9c9c9c]">
            <span>
              Showing {visibleItems.length} of {filtered.length} designs
            </span>
            <button
              type="button"
              onClick={() => setVisibleCount(filtered.length)}
              className="rounded border border-[#2c2c2c] bg-[#141414] px-2 py-0.5 text-[9.5px] font-medium text-white hover:border-[#ed1c2b] cursor-pointer"
            >
              Show all {filtered.length}
            </button>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="col-span-full rounded-[4px] border border-[#1f1f1f] bg-[#070707] py-6 text-center text-[11px] text-[#7a7a7a]">
            No caption designs match those filters.
          </div>
        )}
      </div>
    </div>
  );
}
