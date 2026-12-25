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

/**
 * Pure Canvas 2D renderer for positioned broadcast overlay HTML (`<div style="left:...;top:...;...">`).
 * Zero SVG foreignObject, zero canvas tainting, works identically in Chrome, Edge, Safari, Firefox & Electron.
 */
export function renderExactHtmlBoxesToCanvas(
  ctx: CanvasRenderingContext2D,
  rawHtml: string,
  targetW = 1920,
  targetH = 1080,
  opts?: { sourceWidth?: number; sourceHeight?: number; background?: string; transparent?: boolean }
): boolean {
  if (typeof DOMParser === "undefined" || !rawHtml?.trim()) return false;
  const srcW = opts?.sourceWidth && opts.sourceWidth >= 200 ? opts.sourceWidth : 1920;
  const srcH = opts?.sourceHeight && opts.sourceHeight >= 200 ? opts.sourceHeight : 1080;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<!DOCTYPE html><body>${rawHtml}</body>`, "text/html");
    const divs = Array.from(doc.body.querySelectorAll("div")).filter(el => {
      const st = el.getAttribute("style") || "";
      return /left\s*:|top\s*:/i.test(st);
    });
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

    let drawn = 0;
    for (const el of divs) {
      const s = el.style;
      const x = parsePxValue(s.left, 0);
      const y = parsePxValue(s.top, 0);
      const w = parsePxValue(s.width, 0);
      const h = parsePxValue(s.height, 0);
      if (w <= 0 || h <= 0) continue;

      // Background fill (transparent safe for camera overlays)
      const bg = (s.backgroundColor || s.background || "").trim();
      const radius = parsePxValue(s.borderRadius, 0);
      if (bg && bg !== "transparent" && bg !== "none") {
        ctx.save();
        if (s.opacity) ctx.globalAlpha = Math.max(0, Math.min(1, Number.parseFloat(s.opacity) || 1));
        ctx.fillStyle = bg;
        if (radius > 0 && typeof ctx.roundRect === "function") {
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, radius);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, w, h);
        }
        ctx.restore();
      }

      // Per-side broadcast accent borders
      if (s.borderTop) drawBorderSide(ctx, s.borderTop, x, y, x + w, y);
      if (s.borderBottom) drawBorderSide(ctx, s.borderBottom, x, y + h - parsePxValue(s.borderBottom, 0), x + w, y + h);
      if (s.borderLeft) drawBorderSide(ctx, s.borderLeft, x, y, x, y + h);
      if (s.borderRight) drawBorderSide(ctx, s.borderRight, x + w - parsePxValue(s.borderRight, 0), y, x + w, y + h);

      // Build inline text runs (supports plain text + <b> accent highlight tags used by Football/News/Weather overlays)
      const runs: Array<{ text: string; bold: boolean; color: string; gapLeft: number }> = [];
      const baseColor = (s.color || "#ffffff").trim();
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

      const hasText = runs.some(r => r.text.trim().length > 0);
      if (hasText) {
        const fontSize = parsePxValue(s.fontSize, 28);
        const fontWeight = s.fontWeight || "700";
        const fontFamily = s.fontFamily || "'Roboto Condensed', 'Arial Narrow', Arial, sans-serif";
        const pad = parsePaddingBox(s.padding, s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();

        ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        const totalWidth = runs.reduce((acc, r) => acc + r.gapLeft + ctx.measureText(r.text).width, 0);
        const justify = (s.justifyContent || s.textAlign || "flex-start").toLowerCase();
        let drawX = x + pad.left;
        if (justify === "center") drawX = x + (w - totalWidth) / 2;
        else if (justify === "flex-end" || justify === "right" || justify === "end") drawX = x + w - pad.right - totalWidth;

        const alignItems = (s.alignItems || "center").toLowerCase();
        let drawY = y + h / 2;
        ctx.textBaseline = "middle";
        if (alignItems === "flex-start" || alignItems === "top") {
          ctx.textBaseline = "top";
          drawY = y + pad.top;
        } else if (alignItems === "flex-end" || alignItems === "bottom") {
          ctx.textBaseline = "bottom";
          drawY = y + h - pad.bottom;
        }
        ctx.textAlign = "left";

        for (const r of runs) {
          drawX += r.gapLeft;
          ctx.fillStyle = r.color;
          ctx.fillText(r.text, drawX, drawY);
          drawX += ctx.measureText(r.text).width;
        }
        ctx.restore();
      }
      drawn++;
    }

    ctx.restore();
    return drawn > 0;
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
