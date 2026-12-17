"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { LayoutGrid, Search, Sparkles } from "lucide-react";
import type { CaptionCue, CaptionStylePreset } from "@/lib/types";
import {
  DRIX_CAPTION_CATEGORIES,
  DRIX_CAPTION_LAYOUTS,
  DRIX_CAPTION_STYLES,
  getActiveCaptionWordState,
  getCaptionStyleDef,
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
  isKineticSlant: boolean,
  extraTiltDeg?: number
): string | undefined {
  const p = Math.max(0, Math.min(1, wordProgress));
  const impulse = Math.sin(Math.min(1, p * 2.6) * Math.PI);
  const slant = isKineticSlant ? " skewX(-6deg)" : "";
  const tilt = extraTiltDeg ? ` rotate(${extraTiltDeg}deg)` : "";

  switch (motion) {
    case "pop": {
      const s = 1.07 + 0.08 * impulse;
      return `scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "bounce": {
      const s = 1.06 + 0.1 * impulse;
      const ty = -(1.5 + 3.5 * impulse);
      return `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "lift": {
      const ty = -(1.5 + 2.0 * Math.sin(p * Math.PI));
      const s = 1.03 + 0.03 * impulse;
      return `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "snap": {
      const s = 1.04 + 0.04 * (1 - Math.min(1, p * 3));
      return `scale(${s.toFixed(3)})${slant}${tilt}`;
    }
    case "slide-up": {
      const ty = 4 * (1 - Math.min(1, p * 3.5));
      return `translateY(${ty.toFixed(1)}px)${slant}${tilt}`;
    }
    case "glow-pulse": {
      const s = 1.03 + 0.03 * impulse;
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
};

/**
 * Multi-Format Live Caption Renderer supporting all 12 structural layout engines
 * and all 16 highlight modes identically on Program Monitor & Gallery Previews.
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
  const layout = styleDef.layoutMode || "inline-flow";
  const strokeScale = compact ? 0.56 : 1;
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

  const renderStyledWord = (
    word: string,
    wi: number,
    opts?: { forceActive?: boolean; scaleMul?: number; useAccentFont?: boolean }
  ) => {
    const isActive = opts?.forceActive ?? (useKaraoke && wi === activeIndex);
    const isSpoken = useKaraoke && wi < activeIndex;
    const isUpcoming = useKaraoke && wi > activeIndex;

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
        wordStyle.fontSize = compact ? "1.22em" : "1.3em";
        wordStyle.lineHeight = 1.02;
      }
    }

    if (isUpcoming && styleDef.upcomingColor) {
      wordStyle.color = styleDef.upcomingColor;
    } else if (isSpoken && styleDef.spokenColor) {
      wordStyle.color = styleDef.spokenColor;
    }

    if (mode === "spotlight" && !isActive && useKaraoke) {
      wordStyle.opacity = isSpoken ? 0.56 : 0.36;
    }

    if (mode === "blur-focus" && !isActive && useKaraoke) {
      wordStyle.opacity = isSpoken ? 0.54 : 0.4;
      wordStyle.filter = `blur(${compact ? 0.65 : 1.35}px)`;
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
      if (
        styleDef.glowColor &&
        (mode === "glow" || mode === "spotlight" || mode === "kinetic-slant" || mode === "color-pop" || mode === "blur-focus")
      ) {
        wordStyle.filter = `drop-shadow(0 0 ${compact ? 6 : 12}px ${styleDef.glowColor})`;
      }
    }

    if (isActive) {
      const tx = computeActiveWordTransform(
        styleDef.wordMotion,
        wordProgress,
        mode === "kinetic-slant",
        layout === "split-ribbon" ? styleDef.activeWordTiltDeg ?? -2.8 : undefined
      );
      if (tx) wordStyle.transform = tx;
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
    color: styleDef.textColor,
    textTransform: uppercase ? "uppercase" : "none",
    lineHeight: compact ? 1.16 : 1.18
  };

  const safeActiveIdx = Math.max(0, Math.min(words.length - 1, activeIndex));

  // ── LAYOUT 1: HERO WORD (Single Oversized Active Spoken Word) ─────────────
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
          scaleMul: compact ? 1.3 : 1.52,
          useAccentFont: Boolean(styleDef.accentFontFamily)
        })}
      </div>
    );
  }

  // ── LAYOUT 2: STACKED PUNCH (2-Tier Hierarchy: Context Top + Giant Punch Bottom) ─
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
          padding: showBg ? (compact ? "3px 8px" : "0.24em 0.64em") : "0 4px"
        }}
      >
        <div
          className="flex flex-wrap items-center justify-center gap-x-[0.34em] opacity-85"
          style={{
            fontSize: compact ? "0.68em" : "0.62em",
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
            scaleMul: compact ? 1.18 : 1.38,
            useAccentFont: Boolean(styleDef.accentFontFamily)
          })}
        </div>
      </div>
    );
  }

  // ── LAYOUT 3: VERTICAL STACK (Centered Vertical Word Tower) ───────────────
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
          padding: showBg ? (compact ? "3px 10px" : "0.28em 0.7em") : "0 4px"
        }}
      >
        {words.slice(0, compact ? 2 : words.length).map((word, wi) =>
          renderStyledWord(word, wi, {
            scaleMul: wi === safeActiveIdx ? (compact ? 1.08 : 1.16) : 0.88
          })
        )}
      </div>
    );
  }

  // Shared visible words list for typewriter vs full strip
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
    </>
  );

  // ── LAYOUT 4: NEWS CHYRON (Solid Colored Status Tag + High-Contrast Strip) ─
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
          boxShadow: "0 8px 26px rgba(0,0,0,0.72)"
        }}
      >
        <span
          className="flex shrink-0 items-center justify-center font-sans font-extrabold uppercase tracking-[0.12em] text-white"
          style={{
            backgroundColor: tagBg,
            color: tagBg === "#f59e0b" || tagBg === "#facc15" ? "#050505" : "#ffffff",
            fontSize: compact ? "7px" : "0.52em",
            padding: compact ? "0 5px" : "0 0.7em"
          }}
        >
          {styleDef.badgeLabel || "LIVE"}
        </span>
        <span
          className="inline-flex flex-wrap items-center justify-center gap-x-[0.34em] gap-y-[0.12em]"
          style={{ padding: compact ? "3px 7px" : "0.24em 0.62em" }}
        >
          {wordsFragment}
        </span>
      </div>
    );
  }

  // ── LAYOUT 5: MAGAZINE EDITORIAL CARD (Eyebrow Micro-Header + Hairline Rule) ─
  if (layout === "magazine-card") {
    const accent = styleDef.accentBarColor || highlightColor;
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
          padding: compact ? "3px 8px" : "0.34em 0.72em",
          boxShadow: "0 10px 30px rgba(0,0,0,0.68)"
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

  // ── LAYOUT 6: SPEECH BUBBLE (Floating Dialogue Card + Pointer Tail) ───────
  if (layout === "speech-bubble") {
    return (
      <div className="relative inline-flex max-w-full flex-col items-center">
        <span
          className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-[0.34em] gap-y-[0.12em]"
          style={{
            ...baseTypographyStyle,
            backgroundColor: resolvedBg,
            border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
            borderRadius: `${compact ? 11 : styleDef.bgRadiusPx ?? 18}px`,
            backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
            WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
            padding: compact ? "3px 9px" : "0.28em 0.74em",
            boxShadow: styleDef.shadowCss || "0 10px 28px rgba(0,0,0,0.68)"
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

  // ── LAYOUT 7: HUD BRACKET (4 Glowing L-Corner Viewfinder Brackets + Tag) ──
  if (layout === "hud-bracket") {
    const cornerColor = styleDef.accentBarColor || highlightColor;
    const cornerLen = compact ? "6px" : "11px";
    const cornerThick = compact ? "1.5px" : "2px";
    return (
      <div
        className="relative inline-flex max-w-full flex-col items-center"
        style={{
          ...baseTypographyStyle,
          backgroundColor: resolvedBg,
          backdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          WebkitBackdropFilter: styleDef.bgBlurPx ? `blur(${compact ? 6 : styleDef.bgBlurPx}px)` : undefined,
          padding: compact ? "4px 9px" : "0.34em 0.85em",
          boxShadow: "0 8px 26px rgba(0,0,0,0.75)"
        }}
      >
        {/* 4 Precision Viewfinder L-Corners */}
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

  // ── LAYOUT 8: LETTERBOX BAR (Wide Theatrical Cinema Strip w/ Top & Bottom Rules) ─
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
          padding: compact ? "3px 8px" : "0.28em 1.2em",
          boxShadow: "0 8px 26px rgba(0,0,0,0.65)"
        }}
      >
        {wordsFragment}
      </span>
    );
  }

  // ── LAYOUTS 9–12: INLINE-FLOW, DUAL-FONT-EDITORIAL, TAPE-LABEL, SPLIT-RIBBON ─
  const containerStyle: CSSProperties = {
    ...baseTypographyStyle,
    backgroundColor: resolvedBg,
    border: styleDef.bgBorderColor ? `1px solid ${styleDef.bgBorderColor}` : undefined,
    borderLeft: styleDef.accentBarColor
      ? `${compact ? 2.5 : 4}px solid ${styleDef.accentBarColor}`
      : styleDef.bgBorderColor
        ? `1px solid ${styleDef.bgBorderColor}`
        : undefined,
    borderRadius: `${Math.min(compact ? 8 : 999, styleDef.bgRadiusPx ?? 6)}px`,
    backdropFilter: styleDef.bgBlurPx
      ? `blur(${compact ? Math.min(8, styleDef.bgBlurPx) : styleDef.bgBlurPx}px)`
      : undefined,
    WebkitBackdropFilter: styleDef.bgBlurPx
      ? `blur(${compact ? Math.min(8, styleDef.bgBlurPx) : styleDef.bgBlurPx}px)`
      : undefined,
    padding: showBg
      ? compact
        ? "3px 8px"
        : "0.24em 0.62em"
      : compact
        ? "1px 4px"
        : "0.1em 0.35em",
    boxShadow: showBg && styleDef.shadowCss ? styleDef.shadowCss : undefined,
    transform:
      layout === "tape-label"
        ? `rotate(${styleDef.containerTiltDeg ?? -2}deg)`
        : undefined
  };

  return (
    <span
      className="inline-flex max-w-full flex-wrap items-baseline justify-center gap-x-[0.34em] gap-y-[0.14em]"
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
      />
    </div>
  );
}

const PREVIEW_DEMO_WORDS = ["THIS", "LOOKS", "SO", "CLEAN"];
const PREVIEW_DEMO_WORDS_MIXED = ["This", "looks", "so", "clean"];

/**
 * Interactive 204-Template Multi-Format Studio Picker with Category tabs,
 * Layout Format filters (12 formats), instant keyword search, smooth chunked
 * scroll rendering, and a live animated word-by-word preview hero stage.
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
  const [layoutFilter, setLayoutFilter] = useState<"All" | CaptionLayoutMode>("All");
  const [search, setSearch] = useState("");
  const [hoveredId, setHoveredId] = useState<CaptionStylePreset | null>(null);
  const [visibleCount, setVisibleCount] = useState(48);
  const [animClockMs, setAnimClockMs] = useState(0);
  const [, setFontTick] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let lastEmit = 0;
    const start = performance.now();
    const step = (now: number) => {
      if (now - lastEmit >= 48) {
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
      if (layoutFilter !== "All" && cs.layoutMode !== layoutFilter) return false;
      if (!q) return true;
      return (
        cs.label.toLowerCase().includes(q) ||
        cs.desc.toLowerCase().includes(q) ||
        cs.category.toLowerCase().includes(q) ||
        cs.layoutMode.toLowerCase().includes(q) ||
        cs.fontFamily.toLowerCase().includes(q) ||
        (cs.accentFontFamily?.toLowerCase().includes(q) ?? false) ||
        cs.highlightMode.toLowerCase().includes(q)
      );
    });
  }, [category, layoutFilter, search]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(48);
    if (gridRef.current) gridRef.current.scrollTop = 0;
  }, [category, layoutFilter, search]);

  const visibleItems = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  // Preload fonts smoothly for visible cards
  useEffect(() => {
    for (const cs of visibleItems.slice(0, 32)) {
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

  const wordSlotMs = 420;
  const totalCycleMs = Math.max(1, sampleTokens.length) * wordSlotMs;
  const cyclePos = animClockMs % totalCycleMs;
  const liveWordIdx = Math.min(sampleTokens.length - 1, Math.floor(cyclePos / wordSlotMs));
  const liveWordProgress = (cyclePos % wordSlotMs) / wordSlotMs;

  const isModal = variant === "modal";
  const layoutLabel =
    DRIX_CAPTION_LAYOUTS.find(l => l.id === previewDef.layoutMode)?.label || previewDef.layoutMode;

  return (
    <div className="space-y-2.5">
      {/* Live Animated Multi-Format Hero Stage */}
      <div className="relative overflow-hidden rounded-[6px] border border-[#242424] bg-black">
        <div
          className="relative flex flex-col items-center justify-center px-3 text-center"
          style={{
            height: isModal ? "112px" : "88px",
            background:
              "radial-gradient(ellipse at 50% 35%, #242428 0%, #101013 58%, #040405 100%)"
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-1.5 flex items-center justify-between px-2.5 text-[9px] uppercase tracking-wider text-[#8c8c8c]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#e5e5e5]">
              <Sparkles className="h-2.5 w-2.5 text-[#ed1c2b]" />
              {previewDef.label}
            </span>
            <span className="rounded bg-black/70 px-1.5 py-0.5 text-[8.5px] text-[#b0b0b0]">
              {layoutLabel} · {previewDef.highlightMode}
            </span>
          </div>
          <div className="mt-3.5">
            <DrixCaptionWordStrip
              styleDef={previewDef}
              words={sampleTokens}
              activeIndex={liveWordIdx}
              wordProgress={liveWordProgress}
              useKaraoke={true}
              uppercase={previewDef.uppercase}
              fontSizePx={isModal ? 20 : 14.5}
              backgroundEnabled={previewDef.bgColor !== "transparent"}
              compact={!isModal}
            />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#181818] bg-[#070707] px-2.5 py-1 text-[9.5px] text-[#8d8d8d]">
          <span className="truncate">{previewDef.desc}</span>
          <span className="ml-2 shrink-0 font-mono text-[8.5px] text-[#a3a3a3]">
            {previewDef.fontFamily.split(",")[0].replace(/['"]/g, "")}
            {previewDef.accentFontFamily
              ? ` + ${previewDef.accentFontFamily.split(",")[0].replace(/['"]/g, "")}`
              : ""}
          </span>
        </div>
      </div>

      {/* Search + Category Filter + Layout Format Filter */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#737373]" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={`Search ${DRIX_CAPTION_STYLES.length} designs (stacked, hero, bubble, tape, chyron, serif, gold…)`}
            className="h-7 w-full rounded-[4px] border border-[#242424] bg-[#050505] pl-7 pr-2.5 text-[10.5px] text-white placeholder:text-[#666666] focus:border-[#ed1c2b] focus:outline-none"
          />
        </div>

        {/* 10 Style Categories */}
        <div className="flex flex-wrap gap-1">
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
            Any Format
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

      {/* Scrollable 204-Template Multi-Format Card Grid */}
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
        className={`grid gap-1.5 overflow-y-auto pr-0.5 ${
          isModal ? "max-h-[320px] grid-cols-2 sm:grid-cols-3" : "max-h-[310px] grid-cols-2"
        }`}
      >
        {visibleItems.map(cs => {
          const isSelected = selectedPreset === cs.id;
          const isHovered = hoveredId === cs.id;
          const cardWords =
            cs.layoutMode === "stacked-punch" || cs.layoutMode === "hero-word"
              ? cs.uppercase
                ? ["THIS", "POPS"]
                : ["This", "Pops"]
              : cs.uppercase
                ? ["LIVE", "SYNC"]
                : ["Live", "Sync"];
          const cardActiveIdx = isSelected || isHovered ? liveWordIdx % 2 : 1;
          const cardProg = isSelected || isHovered ? liveWordProgress : 0.72;
          const isLightCard =
            cs.bgColor.includes("250,") ||
            cs.bgColor.includes("255,255,255,0.9") ||
            cs.bgColor.includes("248,244") ||
            cs.bgColor.includes("246,241") ||
            cs.bgColor === "#fafaf9" ||
            cs.bgColor === "#e7d8c1";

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
              className={`group flex flex-col justify-between overflow-hidden rounded-[5px] border p-1.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? "border-[#ed1c2b] bg-[#1a0a0d]"
                  : "border-[#1f1f1f] bg-[#080808] hover:border-[#3f3f46] hover:bg-[#101010]"
              }`}
            >
              <div
                className="flex h-14 w-full items-center justify-center overflow-hidden rounded-[3px] px-1 text-center"
                style={{
                  background: isLightCard
                    ? "linear-gradient(180deg, #1b1b1f 0%, #0d0d10 100%)"
                    : "radial-gradient(circle at 50% 45%, #1d1d22 0%, #09090b 100%)"
                }}
              >
                <DrixCaptionWordStrip
                  styleDef={cs}
                  words={cardWords}
                  activeIndex={cardActiveIdx}
                  wordProgress={cardProg}
                  useKaraoke={true}
                  uppercase={cs.uppercase}
                  fontSizePx={isModal ? 12 : 11}
                  backgroundEnabled={cs.bgColor !== "transparent"}
                  compact={true}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                <div className="min-w-0">
                  <div className="truncate text-[10px] font-semibold text-[#e8e8e8] group-hover:text-white">
                    {cs.label}
                  </div>
                  <div className="truncate text-[8px] text-[#787878]">
                    {DRIX_CAPTION_LAYOUTS.find(l => l.id === cs.layoutMode)?.label}
                  </div>
                </div>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                  style={{ backgroundColor: cs.highlightColor }}
                />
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
