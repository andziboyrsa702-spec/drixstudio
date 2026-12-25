import type { PresentationDeck10, PresentationDeckSlide } from "./presentation-decks-220";
import type { FontEmbedRequest } from "./pptx-font-embedder";

const FONT_EMBED_CACHE = new Map<string, Uint8Array | null>();

function resolveCleanFontFamily(htmlEl: HTMLElement, cs: CSSStyleDeclaration): string {
  const inlineRaw = htmlEl.style.fontFamily || "";
  if (inlineRaw) {
    const first = inlineRaw.split(",")[0].replace(/['"]/g, "").trim();
    if (first && !first.startsWith("__")) return first;
  }
  const computedRaw = cs.fontFamily || "Inter";
  const first = computedRaw.split(",")[0].replace(/['"]/g, "").trim();
  return first && !first.startsWith("__") ? first : "Arial";
}

function getVariantKey(bold: boolean, italic: boolean): FontEmbedRequest["variant"] {
  if (bold && italic) return "boldItalic";
  if (bold) return "bold";
  if (italic) return "italic";
  return "regular";
}

async function fetchGoogleTtfBytes(req: FontEmbedRequest): Promise<Uint8Array | null> {
  const cacheKey = `${req.family.toLowerCase()}::${req.weight}::${req.italic ? 1 : 0}`;
  if (FONT_EMBED_CACHE.has(cacheKey)) {
    return FONT_EMBED_CACHE.get(cacheKey) ?? null;
  }
  try {
    const params = new URLSearchParams({
      family: req.family,
      weight: String(req.weight),
      italic: req.italic ? "1" : "0"
    });
    const res = await fetch(`/api/fonts/google-ttf?${params.toString()}`);
    if (!res.ok) {
      FONT_EMBED_CACHE.set(cacheKey, null);
      return null;
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const result = bytes.length >= 256 ? bytes : null;
    FONT_EMBED_CACHE.set(cacheKey, result);
    return result;
  } catch {
    FONT_EMBED_CACHE.set(cacheKey, null);
    return null;
  }
}

export type PptxExportResult = {
  filename: string;
  embeddedFonts: string[];
};

export type ParsedColor = {
  hex: string;
  /** 0 = fully opaque, 100 = fully transparent (pptxgenjs convention). */
  transparency: number;
  isTransparent: boolean;
};

/**
 * Parses CSS hex (#RGB, #RGBA, #RRGGBB, #RRGGBBAA), rgb(), rgba(), or "transparent"
 * into a 6-digit uppercase hex + pptxgenjs transparency percentage (0..100).
 */
export function parseCssColor(color: string | undefined | null, fallbackHex = "14141F"): ParsedColor {
  if (!color) {
    return { hex: fallbackHex, transparency: 0, isTransparent: true };
  }
  const s = color.trim().toLowerCase();
  if (!s || s === "transparent" || s === "none") {
    return { hex: fallbackHex, transparency: 100, isTransparent: true };
  }

  const rgbaMatch = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbaMatch) {
    const r = Math.max(0, Math.min(255, Math.round(Number(rgbaMatch[1]))));
    const g = Math.max(0, Math.min(255, Math.round(Number(rgbaMatch[2]))));
    const b = Math.max(0, Math.min(255, Math.round(Number(rgbaMatch[3]))));
    const a = rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, Number(rgbaMatch[4]))) : 1;
    const hex = [r, g, b].map(n => n.toString(16).padStart(2, "0")).join("").toUpperCase();
    const transparency = Math.round((1 - a) * 100);
    return { hex, transparency, isTransparent: a <= 0.01 };
  }

  const hexMatch = s.match(/#([0-9a-f]{3,8})\b/i);
  if (hexMatch) {
    const raw = hexMatch[1];
    let rHex = "14";
    let gHex = "14";
    let bHex = "1F";
    let a = 1;

    if (raw.length === 3) {
      rHex = raw[0] + raw[0];
      gHex = raw[1] + raw[1];
      bHex = raw[2] + raw[2];
    } else if (raw.length === 4) {
      rHex = raw[0] + raw[0];
      gHex = raw[1] + raw[1];
      bHex = raw[2] + raw[2];
      a = parseInt(raw[3] + raw[3], 16) / 255;
    } else if (raw.length === 6) {
      rHex = raw.slice(0, 2);
      gHex = raw.slice(2, 4);
      bHex = raw.slice(4, 6);
    } else if (raw.length === 8) {
      rHex = raw.slice(0, 2);
      gHex = raw.slice(2, 4);
      bHex = raw.slice(4, 6);
      a = parseInt(raw.slice(6, 8), 16) / 255;
    }

    const transparency = Math.round((1 - a) * 100);
    return {
      hex: `${rHex}${gHex}${bHex}`.toUpperCase(),
      transparency,
      isTransparent: a <= 0.01
    };
  }

  return { hex: fallbackHex, transparency: 0, isTransparent: false };
}

/**
 * Extracts rotation in degrees (0..359) from a CSS inline transform or computed matrix().
 */
export function extractRotationDeg(inlineTransform: string, computedTransform: string): number {
  const rotMatch = inlineTransform.match(/rotate\(\s*(-?[\d.]+)deg\s*\)/i);
  if (rotMatch) {
    const deg = Number(rotMatch[1]);
    if (Number.isFinite(deg)) return ((deg % 360) + 360) % 360;
  }
  const m = computedTransform.match(/matrix\(\s*(-?[\d.eE+-]+)\s*,\s*(-?[\d.eE+-]+)/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (Number.isFinite(a) && Number.isFinite(b)) {
      const deg = Math.round((Math.atan2(b, a) * 180) / Math.PI);
      if (Math.abs(deg) > 0) return ((deg % 360) + 360) % 360;
    }
  }
  return 0;
}

/**
 * Exact widescreen 16:9 conversion: 1280px slide width maps to 13.333in = 960pt.
 * 1px = 960 / 1280 = 0.75pt (previous exporter multiplied by an extra 0.72, shrinking fonts 28%).
 */
export function pxToPptxPt(fontPx: number): number {
  if (!Number.isFinite(fontPx) || fontPx <= 0) return 12;
  return Math.max(7, Math.min(200, Math.round(fontPx * 0.75 * 10) / 10));
}

/**
 * Detects subtle repeating gridline gradients (e.g. Swiss Grid `linear-gradient(90deg,#0002 1px,transparent 1px)`)
 * so they are NOT flattened into a solid rectangle that obscures the slide.
 */
export function isSubtleGridGradient(backgroundValue: string): boolean {
  if (!backgroundValue || !/gradient/i.test(backgroundValue)) return false;
  return /1px/i.test(backgroundValue) && /transparent/i.test(backgroundValue);
}

/**
 * Picks the first visible solid color stop from a CSS gradient string as fallback fill.
 */
export function extractGradientFallbackHex(backgroundValue: string, fallback = "14141F"): string {
  if (!backgroundValue) return fallback;
  const parsed = parseCssColor(backgroundValue, fallback);
  return parsed.hex;
}

function getLayoutBoxInRoot(el: HTMLElement, root: HTMLElement): { x: number; y: number; w: number; h: number } {
  let left = 0;
  let top = 0;
  let cur: HTMLElement | null = el;
  let hops = 0;

  while (cur && cur !== root && hops < 16) {
    left += cur.offsetLeft;
    top += cur.offsetTop;
    const parent = cur.offsetParent as HTMLElement | null;
    if (!parent || !root.contains(parent)) break;
    cur = parent;
    hops++;
  }

  return {
    x: left,
    y: top,
    w: el.offsetWidth,
    h: el.offsetHeight
  };
}

type StyledTextRun = {
  text: string;
  options: {
    color?: string;
    bold?: boolean;
    italic?: boolean;
    transparency?: number;
    breakLine?: boolean;
  };
};

function applyTextTransform(raw: string, transform: string): string {
  if (transform === "uppercase") return raw.toUpperCase();
  if (transform === "lowercase") return raw.toLowerCase();
  return raw;
}

function extractStyledTextRuns(
  el: HTMLElement,
  baseStyle: { color: string; transparency: number; bold: boolean; italic: boolean; textTransform: string }
): StyledTextRun[] {
  const runs: StyledTextRun[] = [];

  const pushText = (
    raw: string,
    style: { color: string; transparency: number; bold: boolean; italic: boolean; textTransform: string }
  ) => {
    if (!raw) return;
    // Preserve intentional non-breaking spaces (&nbsp;) while collapsing template source newlines/indent
    const normalized = raw.replace(/[ \t\r\n]+/g, " ");
    if (!normalized) return;
    const transformed = applyTextTransform(normalized, style.textTransform);
    runs.push({
      text: transformed,
      options: {
        color: style.color,
        bold: style.bold,
        italic: style.italic,
        ...(style.transparency > 0 && style.transparency < 100 ? { transparency: style.transparency } : {})
      }
    });
  };

  const walk = (
    node: Node,
    style: { color: string; transparency: number; bold: boolean; italic: boolean; textTransform: string }
  ) => {
    if (node.nodeType === Node.TEXT_NODE) {
      pushText(node.nodeValue ?? "", style);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const child = node as HTMLElement;
    const tag = child.tagName.toUpperCase();
    if (tag === "BR") {
      // Attach breakLine to previous run or push empty break line
      if (runs.length > 0) {
        runs[runs.length - 1].options.breakLine = true;
      } else {
        runs.push({ text: "", options: { breakLine: true } });
      }
      return;
    }

    const cs = getComputedStyle(child);
    let nextColor = style.color;
    let nextTransp = style.transparency;
    const parsedColor = parseCssColor(cs.color, style.color);
    if (!parsedColor.isTransparent) {
      nextColor = parsedColor.hex;
      nextTransp = parsedColor.transparency;
    } else {
      const stroke = cs.getPropertyValue("-webkit-text-stroke-color") || cs.getPropertyValue("-webkit-text-stroke");
      if (stroke) {
        const strokeParsed = parseCssColor(stroke, style.color);
        if (!strokeParsed.isTransparent) {
          nextColor = strokeParsed.hex;
          nextTransp = strokeParsed.transparency;
        }
      }
    }

    const nextBold =
      tag === "B" || tag === "STRONG" || Number(cs.fontWeight) >= 600 || cs.fontWeight === "bold" || style.bold;
    const nextItalic = tag === "I" || tag === "EM" || cs.fontStyle === "italic" || style.italic;
    const nextTransform = cs.textTransform && cs.textTransform !== "none" ? cs.textTransform : style.textTransform;

    for (const grandChild of Array.from(child.childNodes)) {
      walk(grandChild, {
        color: nextColor,
        transparency: nextTransp,
        bold: nextBold,
        italic: nextItalic,
        textTransform: nextTransform
      });
    }
  };

  for (const child of Array.from(el.childNodes)) {
    walk(child, baseStyle);
  }

  // Trim outer leading/trailing spaces on first/last text run (never drop breakLine flags)
  if (runs.length > 0) {
    runs[0].text = runs[0].text.replace(/^ +/, "");
    runs[runs.length - 1].text = runs[runs.length - 1].text.replace(/ +$/, "");
  }

  return runs.filter(r => r.text.length > 0 || r.options.breakLine);
}

function getAllRunText(runs: StyledTextRun[]): string {
  return runs.map(r => r.text).join("").trim();
}

/**
 * Rasterizes an inline SVG illustration/chart to a crisp 2× PNG data URL for PowerPoint embedding.
 */
async function rasterizeSvgToPngDataUrl(svgEl: SVGSVGElement, targetW: number, targetH: number): Promise<string | null> {
  try {
    const pxW = Math.max(40, Math.round(targetW * 2));
    const pxH = Math.max(40, Math.round(targetH * 2));
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(pxW));
    clone.setAttribute("height", String(pxH));
    clone.removeAttribute("style");
    const serialized = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("SVG load failed"));
        el.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = pxW;
      canvas.height = pxH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, pxW, pxH);
      return canvas.toDataURL("image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

/**
 * Exports any editable 10-slide HTML presentation deck to a real native
 * widescreen PowerPoint (.pptx) file using pptxgenjs, preserving exact background,
 * positioned shapes, circles/arches, hairlines, rotations, fonts, colors, alpha
 * transparency, inline highlights, alignments, and live user edits.
 */
export async function exportHtmlDeckToPptx(
  deck: PresentationDeck10,
  slidesOverride?: PresentationDeckSlide[],
  options?: { embedFonts?: boolean }
): Promise<PptxExportResult> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in (= 960 x 540 pt)
  pptx.title = deck.name;
  pptx.author = "DRIX STUDIO";

  const REF_W = 1280;
  const REF_H = 720;
  const W = 13.333;
  const H = 7.5;
  const slides = slidesOverride ?? deck.slides;
  const usedFonts = new Map<string, FontEmbedRequest>();

  // Ensure loaded webfonts are available before measuring text boxes
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise(resolve => setTimeout(resolve, 600))
      ]);
    } catch {
      // Proceed even if fonts API fails
    }
  }

  // CRITICAL: Use opacity:0 (NOT visibility:hidden!) so CSS layout and text nodes stay active!
  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;left:-12000px;top:0;width:1280px;height:720px;opacity:0;pointer-events:none;z-index:-1;";
  const styleEl = document.createElement("style");
  styleEl.textContent =
    ".s{position:relative;width:1280px;height:720px;overflow:hidden;container-type:inline-size;box-sizing:border-box}.s>div{position:absolute;box-sizing:border-box}.s>svg{position:absolute;pointer-events:none}";
  host.appendChild(styleEl);
  document.body.appendChild(host);

  try {
    for (const sl of slides) {
      const slideHost = document.createElement("div");
      slideHost.style.cssText = "position:relative;width:1280px;height:720px;";
      slideHost.innerHTML = sl.html;
      host.appendChild(slideHost);

      const root = (slideHost.querySelector(".s") as HTMLElement | null) ?? slideHost;
      // Guarantee exact 1280x720 container-query sizing even if template omitted dimensions
      root.style.width = "1280px";
      root.style.height = "720px";

      const csRoot = getComputedStyle(root);
      const rawRootBg = root.style.background || root.style.backgroundColor || csRoot.backgroundColor;
      const rootBgColor = /gradient/i.test(rawRootBg)
        ? extractGradientFallbackHex(rawRootBg, parseCssColor(deck.bg, "14141F").hex)
        : parseCssColor(rawRootBg, parseCssColor(deck.bg, "14141F").hex).hex;

      const pSlide = pptx.addSlide();
      pSlide.background = { color: rootBgColor };

      // Walk direct slide elements in exact DOM paint order (avoids duplicate text inside nested spans/strongs)
      const directLayers = Array.from(root.querySelectorAll(":scope > div, :scope > svg, :scope > p, :scope > h1, :scope > h2, :scope > h3, :scope > h4"));

      for (const el of directLayers) {
        // Rasterize inline SVG charts & vector illustrations at 2× PNG for crisp PowerPoint output
        if (el.tagName.toLowerCase() === "svg") {
          const svgEl = el as SVGSVGElement;
          const svgStyle = svgEl.style;
          const leftPct = parseFloat(svgStyle.left || "0");
          const topPct = parseFloat(svgStyle.top || "0");
          const widthPct = parseFloat(svgStyle.width || "0");
          const heightPct = parseFloat(svgStyle.height || "0");
          const r = svgEl.getBoundingClientRect();
          const sx = Number.isFinite(widthPct) && widthPct > 0 ? (leftPct / 100) * W : ((r.left - root.getBoundingClientRect().left) / REF_W) * W;
          const sy = Number.isFinite(heightPct) && heightPct > 0 ? (topPct / 100) * H : ((r.top - root.getBoundingClientRect().top) / REF_H) * H;
          const sw = Number.isFinite(widthPct) && widthPct > 0 ? (widthPct / 100) * W : (r.width / REF_W) * W;
          const sh = Number.isFinite(heightPct) && heightPct > 0 ? (heightPct / 100) * H : (r.height / REF_H) * H;
          const pxW = (sw / W) * REF_W;
          const pxH = (sh / H) * REF_H;
          if (sw > 0.05 && sh > 0.05) {
            const png = await rasterizeSvgToPngDataUrl(svgEl, pxW, pxH);
            if (png) {
              pSlide.addImage({ data: png, x: sx, y: sy, w: sw, h: sh });
            }
          }
          continue;
        }

        const htmlEl = el as HTMLElement;
        const inlineBg = htmlEl.style.background || "";
        const cs = getComputedStyle(htmlEl);

        if (cs.display === "none" || cs.opacity === "0") continue;

        // Skip subtle CSS gridline overlays so they don't paint a giant solid box
        if (isSubtleGridGradient(inlineBg || cs.backgroundImage)) {
          continue;
        }

        // Measure UN-TRANSFORMED layout box so rotated/skewed shapes don't blow up in scale!
        const box = getLayoutBoxInRoot(htmlEl, root);
        const rawW = box.w;
        const rawH = box.h;
        if (rawW <= 0 && rawH <= 0) continue;

        const x = (box.x / REF_W) * W;
        const y = (box.y / REF_H) * H;
        const w = (Math.max(1, rawW) / REF_W) * W;
        const h = (Math.max(1, rawH) / REF_H) * H;

        const rotateDeg = extractRotationDeg(htmlEl.style.transform || "", cs.transform || "");
        const layerOpacity = Math.max(0, Math.min(1, parseFloat(cs.opacity || "1") || 1));

        // --- Parse Background Fill ---
        const bgSource = cs.backgroundColor;
        let fillParsed = parseCssColor(bgSource, "FFFFFF");
        if (fillParsed.isTransparent && /gradient/i.test(inlineBg || cs.backgroundImage)) {
          const gradHex = extractGradientFallbackHex(inlineBg || cs.backgroundImage, "14141F");
          fillParsed = { hex: gradHex, transparency: 0, isTransparent: false };
        }
        const effectiveFillTransparency = Math.max(
          0,
          Math.min(100, Math.round(100 - (100 - fillParsed.transparency) * layerOpacity))
        );

        // --- Parse Individual Side Borders ---
        const bTopW = cs.borderTopStyle !== "none" ? parseFloat(cs.borderTopWidth || "0") : 0;
        const bRightW = cs.borderRightStyle !== "none" ? parseFloat(cs.borderRightWidth || "0") : 0;
        const bBottomW = cs.borderBottomStyle !== "none" ? parseFloat(cs.borderBottomWidth || "0") : 0;
        const bLeftW = cs.borderLeftStyle !== "none" ? parseFloat(cs.borderLeftWidth || "0") : 0;
        const hasAll4Borders = bTopW >= 0.5 && bRightW >= 0.5 && bBottomW >= 0.5 && bLeftW >= 0.5;
        const hasAnyBorder = bTopW >= 0.5 || bRightW >= 0.5 || bBottomW >= 0.5 || bLeftW >= 0.5;

        // --- Determine Shape Type (rect, ellipse, roundRect) ---
        const inlineBR = (htmlEl.style.borderRadius || "").trim();
        const tlR = parseFloat(cs.borderTopLeftRadius || "0");
        const trR = parseFloat(cs.borderTopRightRadius || "0");
        const blR = parseFloat(cs.borderBottomLeftRadius || "0");
        const brR = parseFloat(cs.borderBottomRightRadius || "0");
        const minSide = Math.max(1, Math.min(rawW, rawH));
        const isCircleOrEllipse =
          inlineBR === "50%" ||
          (tlR >= minSide * 0.45 && trR >= minSide * 0.45 && blR >= minSide * 0.45 && brR >= minSide * 0.45);
        const maxR = Math.max(tlR, trR, blR, brR);
        const isRounded = !isCircleOrEllipse && maxR >= 4;

        // --- Draw Filled Background &/or 4-Sided Border ---
        if (!fillParsed.isTransparent || hasAll4Borders) {
          const shapeType = isCircleOrEllipse
            ? pptx.ShapeType.ellipse
            : isRounded
              ? pptx.ShapeType.roundRect
              : pptx.ShapeType.rect;

          const topBorderColor = parseCssColor(cs.borderTopColor, "111111");
          const borderTransparency = Math.max(
            0,
            Math.min(100, Math.round(100 - (100 - topBorderColor.transparency) * layerOpacity))
          );

          pSlide.addShape(shapeType, {
            x,
            y,
            w,
            h,
            ...(rotateDeg > 0 ? { rotate: rotateDeg } : {}),
            ...(isRounded ? { rectRadius: Math.min(0.45, Math.max(0.04, maxR / minSide)) } : {}),
            fill: fillParsed.isTransparent
              ? { type: "none" }
              : {
                  color: fillParsed.hex,
                  ...(effectiveFillTransparency > 0 ? { transparency: effectiveFillTransparency } : {})
                },
            line: hasAll4Borders
              ? {
                  color: topBorderColor.hex,
                  pt: Math.max(0.75, bTopW * 0.75),
                  ...(borderTransparency > 0 ? { transparency: borderTransparency } : {}),
                  ...(cs.borderTopStyle === "dashed" ? { dashType: "dash" } : {})
                }
              : { type: "none" }
          });
        }

        // --- Draw Single-Side / Partial Border Rules as Exact Thin Bars ---
        if (hasAnyBorder && !hasAll4Borders) {
          if (bTopW >= 0.5) {
            const c = parseCssColor(cs.borderTopColor, "111111");
            const tH = Math.max(0.012, (bTopW / REF_H) * H);
            pSlide.addShape(pptx.ShapeType.rect, {
              x,
              y,
              w,
              h: tH,
              ...(rotateDeg > 0 ? { rotate: rotateDeg } : {}),
              fill: { color: c.hex, ...(c.transparency > 0 ? { transparency: c.transparency } : {}) },
              line: { type: "none" }
            });
          }
          if (bBottomW >= 0.5) {
            const c = parseCssColor(cs.borderBottomColor, "111111");
            const bH = Math.max(0.012, (bBottomW / REF_H) * H);
            pSlide.addShape(pptx.ShapeType.rect, {
              x,
              y: y + h - bH,
              w,
              h: bH,
              ...(rotateDeg > 0 ? { rotate: rotateDeg } : {}),
              fill: { color: c.hex, ...(c.transparency > 0 ? { transparency: c.transparency } : {}) },
              line: { type: "none" }
            });
          }
          if (bLeftW >= 0.5) {
            const c = parseCssColor(cs.borderLeftColor, "111111");
            const lW = Math.max(0.012, (bLeftW / REF_W) * W);
            pSlide.addShape(pptx.ShapeType.rect, {
              x,
              y,
              w: lW,
              h,
              ...(rotateDeg > 0 ? { rotate: rotateDeg } : {}),
              fill: { color: c.hex, ...(c.transparency > 0 ? { transparency: c.transparency } : {}) },
              line: { type: "none" }
            });
          }
          if (bRightW >= 0.5) {
            const c = parseCssColor(cs.borderRightColor, "111111");
            const rW = Math.max(0.012, (bRightW / REF_W) * W);
            pSlide.addShape(pptx.ShapeType.rect, {
              x: x + w - rW,
              y,
              w: rW,
              h,
              ...(rotateDeg > 0 ? { rotate: rotateDeg } : {}),
              fill: { color: c.hex, ...(c.transparency > 0 ? { transparency: c.transparency } : {}) },
              line: { type: "none" }
            });
          }
        }

        // --- Extract & Render Styled Text Runs ---
        const baseTextColor = parseCssColor(cs.color, "FFFFFF");
        let effectiveColorHex = baseTextColor.hex;
        let effectiveTextTransp = baseTextColor.transparency;
        // Handle outlined/hollow titles (`color: transparent; -webkit-text-stroke: 2px #c8ff2e`)
        if (baseTextColor.isTransparent) {
          const stroke = cs.getPropertyValue("-webkit-text-stroke-color") || cs.getPropertyValue("-webkit-text-stroke");
          const strokeParsed = parseCssColor(stroke, "FFFFFF");
          if (!strokeParsed.isTransparent) {
            effectiveColorHex = strokeParsed.hex;
            effectiveTextTransp = strokeParsed.transparency;
          }
        }
        effectiveTextTransp = Math.max(
          0,
          Math.min(100, Math.round(100 - (100 - effectiveTextTransp) * layerOpacity))
        );

        const baseBold = Number(cs.fontWeight) >= 600 || cs.fontWeight === "bold";
        const baseItalic = cs.fontStyle === "italic";
        const runs = extractStyledTextRuns(htmlEl, {
          color: effectiveColorHex,
          transparency: effectiveTextTransp,
          bold: baseBold,
          italic: baseItalic,
          textTransform: cs.textTransform || "none"
        });

        const plainText = getAllRunText(runs);
        if (!plainText) continue;

        const fontPx = parseFloat(cs.fontSize || "24");
        const fontPt = pxToPptxPt(fontPx);
        const fontFamily = resolveCleanFontFamily(htmlEl, cs);
        const variant = getVariantKey(baseBold, baseItalic);
        const weightNum = Number(cs.fontWeight);
        const embedWeight = Number.isFinite(weightNum) && weightNum >= 100
          ? Math.max(100, Math.min(900, Math.round(weightNum / 100) * 100))
          : baseBold
            ? 700
            : 400;
        const fontKey = `${fontFamily.toLowerCase()}::${variant}`;
        if (!usedFonts.has(fontKey)) {
          usedFonts.set(fontKey, {
            family: fontFamily,
            variant,
            weight: embedWeight,
            italic: baseItalic
          });
        }
        const alignRaw = cs.textAlign;
        const align: "left" | "center" | "right" =
          alignRaw === "center" ? "center" : alignRaw === "right" ? "right" : "left";

        const padLeftIn = (parseFloat(cs.paddingLeft || "0") / REF_W) * W;
        const padRightIn = (parseFloat(cs.paddingRight || "0") / REF_W) * W;
        const padTopIn = (parseFloat(cs.paddingTop || "0") / REF_H) * H;
        const padBottomIn = (parseFloat(cs.paddingBottom || "0") / REF_H) * H;

        // Slight horizontal slack avoids PowerPoint wrapping a word early when falling back from Google Fonts
        const txW = Math.max(0.35, w - padLeftIn - padRightIn + 0.08);
        const txX =
          align === "center"
            ? x + padLeftIn - 0.04
            : align === "right"
              ? x + padLeftIn - 0.08
              : x + padLeftIn;
        const minLineHIn = (fontPt * 1.32) / 72;
        const txH = Math.max(minLineHIn, h - padTopIn - padBottomIn + 0.06);
        const txY = y + padTopIn;

        const writingMode = cs.writingMode || cs.getPropertyValue("writing-mode") || "";
        const isVertical = /vertical/i.test(writingMode);

        // Letter spacing conversion (px -> pt)
        const lsPx = parseFloat(cs.letterSpacing || "0");
        const charSpacingPt =
          Number.isFinite(lsPx) && Math.abs(lsPx) >= 0.4 ? Math.max(-2, Math.min(20, Math.round(lsPx * 0.75 * 10) / 10)) : undefined;

        // Line height multiplier
        const lhPx = parseFloat(cs.lineHeight || "0");
        const lineSpacingMultiple =
          Number.isFinite(lhPx) && lhPx > 0 && fontPx > 0
            ? Math.max(0.85, Math.min(2.6, Math.round((lhPx / fontPx) * 100) / 100))
            : undefined;

        pSlide.addText(runs, {
          x: txX,
          y: txY,
          w: txW,
          h: txH,
          fontFace: fontFamily,
          fontSize: fontPt,
          color: effectiveColorHex,
          bold: baseBold,
          italic: baseItalic,
          align,
          valign: "top",
          wrap: true,
          margin: 0,
          ...(rotateDeg > 0 ? { rotate: rotateDeg } : {}),
          ...(isVertical ? { vert: "vert" } : {}),
          ...(charSpacingPt !== undefined ? { charSpacing: charSpacingPt } : {}),
          ...(lineSpacingMultiple !== undefined ? { lineSpacingMultiple } : {})
        });
      }

      slideHost.remove();
    }
  } finally {
    host.remove();
  }

  const filename = `${deck.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-10-slides.pptx`;
  const shouldEmbed = options?.embedFonts !== false;
  let embeddedFonts: string[] = [];

  if (shouldEmbed && usedFonts.size > 0) {
    try {
      const rawBuf = (await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer;
      const { embedFontsIntoPptxBuffer } = await import("./pptx-font-embedder");
      const result = await embedFontsIntoPptxBuffer(
        rawBuf,
        Array.from(usedFonts.values()),
        fetchGoogleTtfBytes
      );
      embeddedFonts = result.embeddedFamilies;
      const blob = new Blob([result.buffer], {
        type: "application/vnd.openxmlformats-officedocument.presentationml.presentation"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return { filename, embeddedFonts };
    } catch {
      // Fallback to unembedded PPTX if font embedding fails
    }
  }

  await pptx.writeFile({ fileName: filename });
  return { filename, embeddedFonts };
}
