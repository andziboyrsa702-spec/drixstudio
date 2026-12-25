/**
 * DRIX STUDIO — Exact HTML/SVG → Live Studio Handoff
 * Sends any edited Broadcast Overlay, Church Design, Sports & Events Poster,
 * Vector Artboard, or Presentation Slide straight into Live Studio's Custom Template Deck
 * WITHOUT opening external blob tabs or popup windows.
 */

import type { IntroRenderConfig } from "./drix-intros-renderer";

export const EXACT_LIVE_OVERLAY_KEY = "drix_exact_live_overlay_v1";
export const LIVE_GRAPHICS_CHANNEL = "drix-live-graphics";

export type ExactLiveIntroScene = {
  index: number;
  config: IntroRenderConfig;
  speed?: number;
};

export type ExactLiveOverlayPayload = {
  id: string;
  name: string;
  dataUrl?: string;
  rawHtml?: string;
  extraCss?: string;
  background?: string;
  introScene?: ExactLiveIntroScene;
  width: number;
  height: number;
  transparent: boolean;
  nonce: number;
};

function parsePxValue(val: string, fallback = 0): number {
  const n = Number.parseFloat(val);
  return Number.isFinite(n) ? n : fallback;
}

function parsePaddingBox(paddingStr: string, paddingTopStr: string, paddingRightStr: string, paddingBottomStr: string, paddingLeftStr: string) {
  const parts = paddingStr.trim().split(/\s+/).filter(Boolean).map(p => parsePxValue(p, 0));
  let top = 0;
  let right = 0;
  let bottom = 0;
  let left = 0;
  if (parts.length === 1) { top = right = bottom = left = parts[0]; }
  else if (parts.length === 2) { top = bottom = parts[0]; right = left = parts[1]; }
  else if (parts.length === 3) { top = parts[0]; right = left = parts[1]; bottom = parts[2]; }
  else if (parts.length >= 4) { [top, right, bottom, left] = parts; }
  if (paddingTopStr) top = parsePxValue(paddingTopStr, top);
  if (paddingRightStr) right = parsePxValue(paddingRightStr, right);
  if (paddingBottomStr) bottom = parsePxValue(paddingBottomStr, bottom);
  if (paddingLeftStr) left = parsePxValue(paddingLeftStr, left);
  return { top, right, bottom, left };
}

function drawBorderSide(
  ctx: CanvasRenderingContext2D,
  borderDecl: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const m = borderDecl.trim().match(/^([\d.]+)px\s+\w+\s+(.+)$/i);
  if (!m) return;
  const w = Number.parseFloat(m[1]);
  const color = m[2].trim();
  if (!Number.isFinite(w) || w <= 0 || color === "transparent") return;
  ctx.save();
  ctx.fillStyle = color;
  if (x1 === x2) {
    ctx.fillRect(x1, y1, w, y2 - y1);
  } else {
    ctx.fillRect(x1, y1, x2 - x1, w);
  }
  ctx.restore();
}

export type BroadcastOverlaySlotKind = "clock" | "wallclock" | "score" | "ticker" | "text";

export type BroadcastOverlaySlot = {
  index: number;
  label: string;
  text: string;
  kind: BroadcastOverlaySlotKind;
  left: number;
  top: number;
  width: number;
  height: number;
  background: string;
  color: string;
};

export function formatMatchClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function parseMatchClockToSeconds(text: string): number | null {
  const m = text.trim().match(/^(\d{1,3}):([0-5]\d)$/);
  if (!m) return null;
  const mins = Number(m[1]);
  const secs = Number(m[2]);
  if (!Number.isFinite(mins) || !Number.isFinite(secs)) return null;
  return mins * 60 + secs;
}

export function formatLocalWallClock(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/**
 * Classifies every text element inside a broadcast overlay HTML fragment into editable slots
 * (match clock `MM:SS`, wall clock `HH:MM`, score digit, scrolling ticker, or normal text).
 */
export function parseBroadcastOverlaySlots(rawHtml: string): BroadcastOverlaySlot[] {
  if (typeof DOMParser === "undefined" || !rawHtml?.trim()) return [];
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<!DOCTYPE html><body>${rawHtml}</body>`, "text/html");
    const divs = Array.from(doc.body.querySelectorAll("div")).filter(el => {
      const st = el.getAttribute("style") || "";
      return /left\s*:|top\s*:/i.test(st);
    });
    const slots: BroadcastOverlaySlot[] = [];
    divs.forEach((el, index) => {
      const rawText = (el.textContent ?? "").replace(/\u2003/g, "  ").trim();
      if (!rawText) return;
      const s = el.style;
      const left = parsePxValue(s.left, 0);
      const top = parsePxValue(s.top, 0);
      const width = parsePxValue(s.width, 0);
      const height = parsePxValue(s.height, 0);
      const background = (s.backgroundColor || s.background || "transparent").trim();
      const color = (s.color || "#ffffff").trim();

      let kind: BroadcastOverlaySlotKind = "text";
      let label = `Text ${slots.length + 1}`;
      if (width >= 900 && top >= 980 && (rawText.includes("■") || rawText.includes("•") || rawText.includes("|"))) {
        kind = "ticker";
        label = "Ticker";
      } else if (width <= 180 && height <= 80 && /^\d{1,2}:[0-5]\d$/.test(rawText)) {
        // Top-right small clock under [NET] is a wall clock (e.g. 19:00); sports bug (left < 1200) is a live match clock (e.g. 67:12).
        if (left >= 1500 && top <= 200) {
          kind = "wallclock";
          label = "Live Time";
        } else {
          kind = "clock";
          label = "Match Clock";
        }
      } else if (width <= 120 && height <= 90 && /^\d{1,2}$/.test(rawText) && top <= 200) {
        kind = "score";
        const scoreCount = slots.filter(sl => sl.kind === "score").length;
        label = scoreCount === 0 ? "Home Score" : scoreCount === 1 ? "Away Score" : `Score ${scoreCount + 1}`;
      } else {
        const preview = rawText.replace(/\s+/g, " ").slice(0, 18);
        label = preview.length < rawText.length ? `${preview}…` : preview;
      }

      slots.push({
        index,
        label,
        text: el.textContent ?? "",
        kind,
        left,
        top,
        width,
        height,
        background,
        color
      });
    });
    return slots;
  } catch {
    return [];
  }
}

export function isDynamicBroadcastOverlay(rawHtml?: string | null): boolean {
  if (!rawHtml) return false;
  return parseBroadcastOverlaySlots(rawHtml).some(
    s => s.kind === "clock" || s.kind === "wallclock" || s.kind === "ticker"
  );
}

function drawFullBorder(
  ctx: CanvasRenderingContext2D,
  borderDecl: string,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  const m = borderDecl.trim().match(/^([\d.]+)px\s+\w+\s+(.+)$/i);
  if (!m) return;
  const bw = Number.parseFloat(m[1]);
  const color = m[2].trim();
  if (!Number.isFinite(bw) || bw <= 0 || color === "transparent") return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = bw;
  if (radius > 0 && typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x + bw / 2, y + bw / 2, w - bw, h - bw, radius);
    ctx.stroke();
  } else {
    ctx.strokeRect(x + bw / 2, y + bw / 2, w - bw, h - bw);
  }
  ctx.restore();
}

export type LiveOverlayRenderOptions = {
  sourceWidth?: number;
  sourceHeight?: number;
  background?: string;
  transparent?: boolean;
  /** Per-element text overrides keyed by `div` index inside `rawHtml` */
  textOverrides?: Record<number, string>;
  /** Override text for any detected match clock (`MM:SS`) */
  matchClockText?: string;
  /** Override text for any detected wall clock (`HH:MM`) */
  wallClockText?: string;
  /** Horizontal scroll offset (px) for detected ticker bars */
  tickerOffsetPx?: number;
  /** Broadcast left-to-right wipe animation progress (0..1) */
  wipeProgress?: number;
};

type ParsedOverlayRun = { text: string; bold: boolean; color: string; gapLeft: number };

type ParsedOverlayDiv = {
  idx: number;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  opacity: number | null;
  radius: number;
  border: string;
  borderTop: string;
  borderBottom: string;
  borderLeft: string;
  borderRight: string;
  color: string;
  fontSize: number;
  fontWeight: string;
  fontFamily: string;
  lineHeightMult: number;
  pad: { top: number; right: number; bottom: number; left: number };
  justify: string;
  alignItems: string;
  originalPlain: string;
  hasBoldChild: boolean;
  boldColor: string;
  isTickerBar: boolean;
  isWallClock: boolean;
  isMatchClock: boolean;
  runs: ParsedOverlayRun[];
};

const PARSED_OVERLAY_CACHE = new Map<string, ParsedOverlayDiv[]>();

function getParsedOverlayDivs(rawHtml: string): ParsedOverlayDiv[] {
  const hit = PARSED_OVERLAY_CACHE.get(rawHtml);
  if (hit) return hit;

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<!DOCTYPE html><body>${rawHtml}</body>`, "text/html");
  const divs = Array.from(doc.body.querySelectorAll("div")).filter(el => {
    const st = el.getAttribute("style") || "";
    return /left\s*:|top\s*:/i.test(st);
  });

  const parsed: ParsedOverlayDiv[] = [];
  for (let idx = 0; idx < divs.length; idx++) {
    const el = divs[idx];
    const s = el.style;
    const x = parsePxValue(s.left, 0);
    const y = parsePxValue(s.top, 0);
    const w = parsePxValue(s.width, 0);
    const h = parsePxValue(s.height, 0);
    if (w <= 0 || h <= 0) continue;

    const baseColor = (s.color || "#ffffff").trim();
    const originalPlain = (el.textContent ?? "").trim();
    const isTickerBar = w >= 900 && y >= 980 && (originalPlain.includes("■") || originalPlain.includes("•") || originalPlain.includes("|"));
    const isWallClock = w <= 180 && h <= 80 && /^\d{1,2}:[0-5]\d$/.test(originalPlain) && x >= 1500 && y <= 200;
    const isMatchClock = w <= 180 && h <= 80 && /^\d{1,2}:[0-5]\d$/.test(originalPlain) && !isWallClock;

    const boldEl = el.querySelector("b, strong") as HTMLElement | null;
    const runs: ParsedOverlayRun[] = [];
    el.childNodes.forEach(node => {
      if (node.nodeType === 3) {
        const text = node.textContent ?? "";
        if (text) runs.push({ text, bold: false, color: baseColor, gapLeft: 0 });
      } else if (node.nodeType === 1) {
        const child = node as HTMLElement;
        const tag = child.tagName.toLowerCase();
        const text = child.textContent ?? "";
        if (!text) return;
        if (tag === "b" || tag === "strong") {
          const c = (child.style.color || "#d6ff3f").trim();
          runs.push({ text, bold: true, color: c, gapLeft: parsePxValue(child.style.marginLeft, 16) });
        } else {
          runs.push({ text, bold: false, color: child.style.color || baseColor, gapLeft: 0 });
        }
      }
    });

    parsed.push({
      idx,
      x,
      y,
      w,
      h,
      bg: (s.backgroundColor || s.background || "").trim(),
      opacity: s.opacity ? Math.max(0, Math.min(1, Number.parseFloat(s.opacity) || 1)) : null,
      radius: parsePxValue(s.borderRadius, 0),
      border: s.border || "",
      borderTop: s.borderTop || "",
      borderBottom: s.borderBottom || "",
      borderLeft: s.borderLeft || "",
      borderRight: s.borderRight || "",
      color: baseColor,
      fontSize: parsePxValue(s.fontSize, 28),
      fontWeight: s.fontWeight || "700",
      fontFamily: s.fontFamily || "'Roboto Condensed', 'Arial Narrow', Arial, sans-serif",
      lineHeightMult: s.lineHeight ? parsePxValue(s.lineHeight, 1.25) : 1.22,
      pad: parsePaddingBox(s.padding, s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft),
      justify: (s.justifyContent || s.textAlign || "flex-start").toLowerCase(),
      alignItems: (s.alignItems || "center").toLowerCase(),
      originalPlain,
      hasBoldChild: Boolean(boldEl),
      boldColor: (boldEl?.style.color || "#d6ff3f").trim(),
      isTickerBar,
      isWallClock,
      isMatchClock,
      runs
    });
  }

  if (PARSED_OVERLAY_CACHE.size >= 16) {
    const oldest = PARSED_OVERLAY_CACHE.keys().next().value;
    if (oldest) PARSED_OVERLAY_CACHE.delete(oldest);
  }
  PARSED_OVERLAY_CACHE.set(rawHtml, parsed);
  return parsed;
}

/**
 * Pure Canvas 2D renderer for positioned broadcast overlay HTML (`<div style="left:...;top:...;...">`).
 * Caches parsed DOM once per overlay for smooth 60 FPS live clocks, scrolling tickers,
 * multi-line text, full borders, `<b>` highlights, live text overrides, and wipe-in animations.
 */
export function renderExactHtmlBoxesToCanvas(
  ctx: CanvasRenderingContext2D,
  rawHtml: string,
  targetW = 1920,
  targetH = 1080,
  opts?: LiveOverlayRenderOptions
): boolean {
  if (typeof DOMParser === "undefined" || !rawHtml?.trim()) return false;
  const srcW = opts?.sourceWidth && opts.sourceWidth >= 200 ? opts.sourceWidth : 1920;
  const srcH = opts?.sourceHeight && opts.sourceHeight >= 200 ? opts.sourceHeight : 1080;

  try {
    const divs = getParsedOverlayDivs(rawHtml);
    if (divs.length === 0) return false;

    const scale = Math.min(targetW / srcW, targetH / srcH);
    const ox = (targetW - srcW * scale) / 2;
    const oy = (targetH - srcH * scale) / 2;

    ctx.save();
    if (!opts?.transparent && opts?.background && opts.background !== "transparent") {
      ctx.fillStyle = opts.background;
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Authentic TV left-to-right wipe-in when taking overlay to Program
    const wipe = opts?.wipeProgress;
    const hasWipe = typeof wipe === "number" && wipe < 0.999;
    const clampedWipe = hasWipe ? Math.max(0.001, Math.min(1, wipe)) : 1;

    for (let i = 0; i < divs.length; i++) {
      const d = divs[i];
      ctx.save();
      if (hasWipe) {
        const localProgress = Math.max(0, Math.min(1, clampedWipe * 1.15 - i * 0.02));
        if (localProgress <= 0.001) {
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.rect(d.x - 2, d.y - 2, (d.w + 4) * localProgress, d.h + 4);
        ctx.clip();
      }

      if (d.bg && d.bg !== "transparent" && d.bg !== "none") {
        ctx.save();
        if (d.opacity !== null) ctx.globalAlpha = d.opacity;
        ctx.fillStyle = d.bg;
        if (d.radius > 0 && typeof ctx.roundRect === "function") {
          ctx.beginPath();
          ctx.roundRect(d.x, d.y, d.w, d.h, d.radius);
          ctx.fill();
        } else {
          ctx.fillRect(d.x, d.y, d.w, d.h);
        }
        ctx.restore();
      }

      if (d.border) drawFullBorder(ctx, d.border, d.x, d.y, d.w, d.h, d.radius);
      if (d.borderTop) drawBorderSide(ctx, d.borderTop, d.x, d.y, d.x + d.w, d.y);
      if (d.borderBottom) drawBorderSide(ctx, d.borderBottom, d.x, d.y + d.h - parsePxValue(d.borderBottom, 0), d.x + d.w, d.y + d.h);
      if (d.borderLeft) drawBorderSide(ctx, d.borderLeft, d.x, d.y, d.x, d.y + d.h);
      if (d.borderRight) drawBorderSide(ctx, d.borderRight, d.x + d.w - parsePxValue(d.borderRight, 0), d.y, d.x + d.w, d.y + d.h);

      const overrideText = opts?.textOverrides?.[d.idx];
      let effectiveOverride: string | undefined = overrideText !== undefined ? overrideText : undefined;
      if (effectiveOverride === undefined) {
        if (d.isMatchClock && opts?.matchClockText) effectiveOverride = opts.matchClockText;
        else if (d.isWallClock && opts?.wallClockText) effectiveOverride = opts.wallClockText;
      }

      let runs: ParsedOverlayRun[];
      if (effectiveOverride !== undefined) {
        const boldMatch = d.hasBoldChild ? effectiveOverride.match(/^(.*\s)(\d+['’+0-9]*)$/) : null;
        if (boldMatch) {
          runs = [
            { text: boldMatch[1], bold: false, color: d.color, gapLeft: 0 },
            { text: boldMatch[2], bold: true, color: d.boldColor, gapLeft: 10 }
          ];
        } else {
          runs = [{ text: effectiveOverride, bold: false, color: d.color, gapLeft: 0 }];
        }
      } else {
        runs = d.runs;
      }

      const fullText = runs.map(r => r.text).join("");
      if (fullText.trim().length > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(d.x, d.y, d.w, d.h);
        ctx.clip();

        ctx.font = `${d.fontWeight} ${d.fontSize}px ${d.fontFamily}`;

        if (d.isTickerBar && typeof opts?.tickerOffsetPx === "number") {
          const tickerUnit = `${fullText.trim()}    ■    `;
          const unitWidth = Math.max(120, ctx.measureText(tickerUnit).width);
          const offset = ((opts.tickerOffsetPx % unitWidth) + unitWidth) % unitWidth;
          ctx.fillStyle = d.color;
          ctx.textBaseline = "middle";
          ctx.textAlign = "left";
          for (let tx = d.x + d.pad.left - offset; tx < d.x + d.w + unitWidth; tx += unitWidth) {
            ctx.fillText(tickerUnit, tx, d.y + d.h / 2);
          }
        } else if (fullText.includes("\n")) {
          const lines = fullText.split("\n");
          const step = d.fontSize * (d.lineHeightMult > 3 ? d.lineHeightMult / d.fontSize : d.lineHeightMult);
          const blockH = lines.length * step;
          let startY = d.y + (d.h - blockH) / 2 + step / 2;
          if (d.alignItems === "flex-start" || d.alignItems === "top") startY = d.y + d.pad.top + step / 2;
          else if (d.alignItems === "flex-end" || d.alignItems === "bottom") startY = d.y + d.h - d.pad.bottom - blockH + step / 2;
          ctx.fillStyle = d.color;
          ctx.textBaseline = "middle";
          ctx.textAlign = "left";
          for (let li = 0; li < lines.length; li++) {
            const line = lines[li];
            const lw = ctx.measureText(line).width;
            let lx = d.x + d.pad.left;
            if (d.justify === "center") lx = d.x + (d.w - lw) / 2;
            else if (d.justify === "flex-end" || d.justify === "right" || d.justify === "end") lx = d.x + d.w - d.pad.right - lw;
            ctx.fillText(line, lx, startY + li * step);
          }
        } else {
          const totalWidth = runs.reduce((acc, r) => acc + r.gapLeft + ctx.measureText(r.text).width, 0);
          let drawX = d.x + d.pad.left;
          if (d.justify === "center") drawX = d.x + (d.w - totalWidth) / 2;
          else if (d.justify === "flex-end" || d.justify === "right" || d.justify === "end") drawX = d.x + d.w - d.pad.right - totalWidth;

          let drawY = d.y + d.h / 2;
          ctx.textBaseline = "middle";
          if (d.alignItems === "flex-start" || d.alignItems === "top") {
            ctx.textBaseline = "top";
            drawY = d.y + d.pad.top;
          } else if (d.alignItems === "flex-end" || d.alignItems === "bottom") {
            ctx.textBaseline = "bottom";
            drawY = d.y + d.h - d.pad.bottom;
          }
          ctx.textAlign = "left";

          for (const r of runs) {
            drawX += r.gapLeft;
            ctx.fillStyle = r.color;
            ctx.fillText(r.text, drawX, drawY);
            drawX += ctx.measureText(r.text).width;
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    ctx.restore();
    return divs.length > 0;
  } catch {
    return false;
  }
}

/**
 * Rasterizes HTML/SVG designs to a 1920×1080 PNG data URL.
 * Broadcast overlays (`drix-bo-stage`) render natively in Canvas 2D for instant, guaranteed transparency.
 * Other HTML layouts try SVG foreignObject (with fixed CDATA CSS) and fall back to Canvas 2D boxes.
 */
export async function rasterizeExactHtmlToPngDataUrl(opts: {
  innerHtml: string;
  width: number;
  height: number;
  background?: string;
  extraCss?: string;
  transparent?: boolean;
  containerClass?: string;
  containerStyle?: string;
}): Promise<string | null> {
  const {
    width,
    height,
    innerHtml,
    background = "transparent",
    extraCss = "",
    transparent = false,
    containerClass = "",
    containerStyle = ""
  } = opts;

  const targetW = width >= 600 ? width : 1920;
  const targetH = height >= 400 ? height : 1080;

  // Guaranteed zero-taint native Canvas 2D path for all 25 Broadcast Overlays
  if (containerClass === "drix-bo-stage") {
    try {
      await document.fonts?.ready;
      const canvas = document.createElement("canvas");
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.clearRect(0, 0, 1920, 1080);
      const ok = renderExactHtmlBoxesToCanvas(ctx, innerHtml, 1920, 1080, {
        sourceWidth: targetW,
        sourceHeight: targetH,
        background,
        transparent: true
      });
      return ok ? canvas.toDataURL("image/png") : null;
    } catch {
      return null;
    }
  }

  try {
    // Parse & re-serialize as strict XHTML so entities like &nbsp; or unclosed tags never break foreignObject
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<!DOCTYPE html><body>${innerHtml}</body>`, "text/html");
    doc.body.querySelectorAll("[data-drix-eid]").forEach(el => {
      el.removeAttribute("data-drix-eid");
      el.removeAttribute("contenteditable");
    });

    const serializer = new XMLSerializer();
    const rootDiv = doc.createElement("div");
    rootDiv.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
    if (containerClass) rootDiv.setAttribute("class", containerClass);
    rootDiv.setAttribute(
      "style",
      `position:relative;width:${targetW}px;height:${targetH}px;overflow:hidden;box-sizing:border-box;background:${transparent ? "transparent" : background};${containerStyle}`
    );
    while (doc.body.firstChild) {
      rootDiv.appendChild(doc.body.firstChild);
    }

    const xhtmlStr = serializer.serializeToString(rootDiv);
    const cdataCss = extraCss.replaceAll("]]>", "]]]]><![CDATA[>");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${targetW}" height="${targetH}" viewBox="0 0 ${targetW} ${targetH}"><foreignObject width="100%" height="100%"><style xmlns="http://www.w3.org/1999/xhtml"><![CDATA[*{box-sizing:border-box;margin:0;padding:0}${cdataCss}]]></style>${xhtmlStr}</foreignObject></svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("foreignObject failed"));
        img.src = url;
      });

      const outW = 1920;
      const outH = 1080;
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.clearRect(0, 0, outW, outH);

      const scale = Math.min(outW / targetW, outH / targetH);
      const drawW = targetW * scale;
      const drawH = targetH * scale;
      ctx.drawImage(img, (outW - drawW) / 2, (outH - drawH) / 2, drawW, drawH);
      return canvas.toDataURL("image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    // Fallback to native Canvas 2D box rendering if foreignObject rejects
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.clearRect(0, 0, 1920, 1080);
      const ok = renderExactHtmlBoxesToCanvas(ctx, innerHtml, 1920, 1080, {
        sourceWidth: targetW,
        sourceHeight: targetH,
        background,
        transparent
      });
      return ok ? canvas.toDataURL("image/png") : null;
    } catch {
      return null;
    }
  }
}

/** Rasterizes a pure Vector Artboard SVG + text blocks cleanly without foreignObject tainting. */
export async function rasterizeVectorArtboardToPngDataUrl(design: {
  width: number;
  height: number;
  background: string;
  svgInner: string;
  texts: Array<{
    left: number;
    top: number;
    width: number;
    fontFamily: string;
    fontSize: number;
    color: string;
    fontWeight: number;
    lineHeight?: number;
    textAlign?: "left" | "center" | "right";
    textTransform?: "none" | "uppercase";
    html: string;
  }>;
}): Promise<string> {
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${design.width}" height="${design.height}" viewBox="0 0 ${design.width} ${design.height}"><rect width="${design.width}" height="${design.height}" fill="${design.background}"/>${design.svgInner}</svg>`;
  const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not render vector artboard."));
      img.src = url;
    });

    const scale = Math.min(1920 / design.width, 1080 / design.height);
    const dw = design.width * scale;
    const dh = design.height * scale;
    const ox = (1920 - dw) / 2;
    const oy = (1080 - dh) / 2;

    ctx.clearRect(0, 0, 1920, 1080);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, design.width, design.height);

    await document.fonts?.ready;
    for (const t of design.texts) {
      const fam = t.fontFamily.replace(/['"]/g, "");
      ctx.font = `${t.fontWeight} ${t.fontSize}px "${fam}", sans-serif`;
      ctx.fillStyle = t.color;
      ctx.textBaseline = "top";
      ctx.textAlign = t.textAlign ?? "left";
      const x = t.textAlign === "center" ? t.left + t.width / 2 : t.textAlign === "right" ? t.left + t.width : t.left;
      const lines = t.html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").split("\n");
      const step = t.fontSize * (t.lineHeight ?? 1.08);
      lines.forEach((line, i) => {
        ctx.fillText(t.textTransform === "uppercase" ? line.toUpperCase() : line, x, t.top + i * step);
      });
    }
    ctx.restore();
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function pushExactOverlayToLiveStudio(
  payload: Omit<ExactLiveOverlayPayload, "nonce">,
  opts?: { onNavigate?: () => void }
): boolean {
  const full: ExactLiveOverlayPayload = { ...payload, nonce: Date.now() };
  let persisted = false;
  try {
    localStorage.setItem(EXACT_LIVE_OVERLAY_KEY, JSON.stringify(full));
    persisted = true;
  } catch {
    // Retry without dataUrl if image pushed past quota — rawHtml still transfers crisply!
    if (full.rawHtml) {
      try {
        const slim = { ...full, dataUrl: undefined };
        localStorage.setItem(EXACT_LIVE_OVERLAY_KEY, JSON.stringify(slim));
        persisted = true;
      } catch {
        persisted = false;
      }
    }
  }
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(LIVE_GRAPHICS_CHANNEL);
      ch.postMessage({ kind: "exact-overlay", overlay: full });
      ch.close();
    }
  } catch {
    // ignore channel errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("drix-exact-live-overlay", { detail: full }));
    if (opts?.onNavigate) {
      opts.onNavigate();
    }
  }
  return persisted;
}
