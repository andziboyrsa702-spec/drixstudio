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

/**
 * Best-effort PNG rasterizer using SVG foreignObject + proper XML serialization.
 * Returns null cleanly if the browser rejects foreignObject (caller falls back to rawHtml overlay — never throws to a blob tab!).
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
  try {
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
    const safeCss = extraCss.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${targetW}" height="${targetH}" viewBox="0 0 ${targetW} ${targetH}"><foreignObject width="100%" height="100%"><style xmlns="http://www.w3.org/1999/xhtml">*{box-sizing:border-box;margin:0;padding:0}${safeCss}</style>${xhtmlStr}</foreignObject></svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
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
    return null;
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
