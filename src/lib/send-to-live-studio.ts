/**
 * DRIX STUDIO — Exact HTML/SVG → Live Studio Handoff
 * Rasterizes any exact template DOM node (Broadcast Overlay, Church, Sports & Events,
 * Vector Artboard, or Presentation Slide) cleanly to a crisp PNG data URL and pushes it
 * straight into Live Studio's Custom Template Deck (Preview → TAKE TO PGM → RTMP/NDI/Recording).
 */

export const EXACT_LIVE_OVERLAY_KEY = "drix_exact_live_overlay_v1";
export const LIVE_GRAPHICS_CHANNEL = "drix-live-graphics";

export type ExactLiveOverlayPayload = {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  transparent: boolean;
  nonce: number;
};

/**
 * Renders a self-contained HTML fragment (with optional CSS + Google Fonts inline note)
 * into a 1920×1080 (or natural aspect) PNG data URL using an SVG foreignObject canvas pass.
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
}): Promise<string> {
  const { width, height, innerHtml, background = "transparent", extraCss = "", transparent = false, containerClass = "", containerStyle = "" } = opts;

  const targetW = width >= 600 ? width : 1920;
  const targetH = height >= 400 ? height : 1080;

  // Strip live editor metadata before rasterizing
  const cleanedInner = innerHtml
    .replace(/\sdata-drix-eid="[^"]*"/g, "")
    .replace(/\scontenteditable="[^"]*"/g, "");

  const bgCss = transparent ? "background:transparent;" : `background:${background};`;
  const xhtml = `<div xmlns="http://www.w3.org/1999/xhtml" class="${containerClass}" style="position:relative;width:${targetW}px;height:${targetH}px;overflow:hidden;box-sizing:border-box;${bgCss}${containerStyle}">${cleanedInner}</div>`;
  const styleBlock = `<style xmlns="http://www.w3.org/1999/xhtml">*{box-sizing:border-box;margin:0;padding:0}${extraCss}</style>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${targetW}" height="${targetH}" viewBox="0 0 ${targetW} ${targetH}"><foreignObject width="100%" height="100%">${styleBlock}${xhtml}</foreignObject></svg>`;
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not rasterize template overlay."));
      img.src = url;
    });

    const outW = 1920;
    const outH = 1080;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.clearRect(0, 0, outW, outH);

    // Fit cleanly inside 1920×1080 preserving original aspect ratio
    const scale = Math.min(outW / targetW, outH / targetH);
    const drawW = targetW * scale;
    const drawH = targetH * scale;
    const dx = (outW - drawW) / 2;
    const dy = (outH - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);

    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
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

export function pushExactOverlayToLiveStudio(payload: Omit<ExactLiveOverlayPayload, "nonce">, openWindow = true): void {
  const full: ExactLiveOverlayPayload = { ...payload, nonce: Date.now() };
  try {
    localStorage.setItem(EXACT_LIVE_OVERLAY_KEY, JSON.stringify(full));
  } catch {
    // ignore quota errors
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
    if (openWindow) {
      window.open("/live?graphics=1", "drix-live-studio");
    }
  }
}
