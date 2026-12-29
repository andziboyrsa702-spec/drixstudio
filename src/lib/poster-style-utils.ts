/**
 * DRIX STUDIO — Inline CSS Parser & Mutator Helpers for the Freeform Poster Builder
 * Keeps all layer styles standard inline CSS so Preview, PNG Export, Standalone HTML,
 * and Live Studio rasterization remain 100% pixel-identical.
 */

export type LayerKind = "photo" | "text" | "svg" | "shape";

export type ParsedPhotoFilters = {
  grayscale: number; // 0–100
  contrast: number; // 50–200
  brightness: number; // 50–200
  sepia: number; // 0–100
  saturate: number; // 0–250
  blur: number; // 0–20 px
};

export type ParsedLayer = {
  idx: number;
  kind: LayerKind;
  label: string;
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
  rotate: number;
  opacity: number;
  blendMode: string;
  visible: boolean;
  locked: boolean;
  // Typography
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  uppercase: boolean;
  letterSpacing: number;
  lineHeight: number;
  textAlign: "left" | "center" | "right";
  color: string;
  isGradientText: boolean;
  textGradient: string;
  strokeWidth: number;
  strokeColor: string;
  textShadow: string;
  // Box / Shape / Border
  bg: string;
  borderWidth: number;
  borderStyle: "solid" | "dashed" | "double" | "none";
  borderColor: string;
  radiusTL: number;
  radiusTR: number;
  radiusBR: number;
  radiusBL: number;
  boxShadow: string;
  glassBlur: number;
  clipPath: string;
  maskImage: string;
  // Photo
  hasPhoto: boolean;
  photoSrc: string;
  hasOrigPhoto: boolean;
  objectPosX: number;
  objectPosY: number;
  filters: ParsedPhotoFilters;
};

export const DEFAULT_PHOTO_FILTERS: ParsedPhotoFilters = {
  grayscale: 0,
  contrast: 100,
  brightness: 100,
  sepia: 0,
  saturate: 100,
  blur: 0
};

export function toHexColor(val: string | undefined | null, fallback = "#111111"): string {
  if (!val) return fallback;
  const s = val.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  const rgb = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    return (
      "#" +
      [rgb[1], rgb[2], rgb[3]]
        .map(n => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0"))
        .join("")
    );
  }
  return fallback;
}

export function parseRotateDeg(transform: string): number {
  const m = transform.match(/rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)/i);
  return m ? Math.round(Number(m[1])) : 0;
}

export function setRotateInTransform(transform: string, deg: number): string {
  const cleaned = transform.replace(/rotate\(\s*-?\d+(?:\.\d+)?deg\s*\)/gi, "").trim();
  if (deg === 0) return cleaned;
  return `${cleaned} rotate(${deg}deg)`.trim();
}

export function parseTextStroke(el: HTMLElement): { width: number; color: string } {
  const raw =
    el.style.getPropertyValue("-webkit-text-stroke") ||
    el.getAttribute("style")?.match(/-webkit-text-stroke\s*:\s*([^;]+)/i)?.[1] ||
    "";
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)px\s+(.+)$/i);
  if (!m) return { width: 0, color: "#0b0b0b" };
  return { width: Number(m[1]) || 0, color: m[2].trim() };
}

export function parseGlassBlur(el: HTMLElement): number {
  const raw =
    el.style.getPropertyValue("backdrop-filter") ||
    el.style.getPropertyValue("-webkit-backdrop-filter") ||
    "";
  const m = raw.match(/blur\(\s*(\d+(?:\.\d+)?)px\s*\)/i);
  return m ? Number(m[1]) : 0;
}

export function parsePhotoFilters(filterStr: string): ParsedPhotoFilters {
  const f: ParsedPhotoFilters = { ...DEFAULT_PHOTO_FILTERS };
  if (!filterStr) return f;
  const g = filterStr.match(/grayscale\(\s*(\d+(?:\.\d+)?)(%?)\s*\)/i);
  if (g) f.grayscale = Math.round(Number(g[1]) * (g[2] === "%" ? 1 : 100));
  const c = filterStr.match(/contrast\(\s*(\d+(?:\.\d+)?)(%?)\s*\)/i);
  if (c) f.contrast = Math.round(Number(c[1]) * (c[2] === "%" ? 1 : 100));
  const b = filterStr.match(/brightness\(\s*(\d+(?:\.\d+)?)(%?)\s*\)/i);
  if (b) f.brightness = Math.round(Number(b[1]) * (b[2] === "%" ? 1 : 100));
  const sp = filterStr.match(/sepia\(\s*(\d+(?:\.\d+)?)(%?)\s*\)/i);
  if (sp) f.sepia = Math.round(Number(sp[1]) * (sp[2] === "%" ? 1 : 100));
  const st = filterStr.match(/saturate\(\s*(\d+(?:\.\d+)?)(%?)\s*\)/i);
  if (st) f.saturate = Math.round(Number(st[1]) * (st[2] === "%" ? 1 : 100));
  const bl = filterStr.match(/blur\(\s*(\d+(?:\.\d+)?)px\s*\)/i);
  if (bl) f.blur = Number(bl[1]);
  return f;
}

export function buildPhotoFilterCss(f: ParsedPhotoFilters, existingFilter = ""): string {
  // Preserve any non-standard drop-shadow(...) filters attached to the layer
  const shadows = existingFilter.match(/drop-shadow\([^()]*(?:\([^()]*\)[^()]*)*\)/gi) ?? [];
  const parts: string[] = [];
  if (f.grayscale > 0) parts.push(`grayscale(${Math.round(f.grayscale)}%)`);
  if (f.contrast !== 100) parts.push(`contrast(${Math.round(f.contrast)}%)`);
  if (f.brightness !== 100) parts.push(`brightness(${Math.round(f.brightness)}%)`);
  if (f.sepia > 0) parts.push(`sepia(${Math.round(f.sepia)}%)`);
  if (f.saturate !== 100) parts.push(`saturate(${Math.round(f.saturate)}%)`);
  if (f.blur > 0) parts.push(`blur(${f.blur}px)`);
  return [...parts, ...shadows].join(" ").trim();
}

function parseRadiusCorners(el: HTMLElement): [number, number, number, number] {
  const s = el.style;
  const tl = Number.parseFloat(s.borderTopLeftRadius) || 0;
  const tr = Number.parseFloat(s.borderTopRightRadius) || 0;
  const br = Number.parseFloat(s.borderBottomRightRadius) || 0;
  const bl = Number.parseFloat(s.borderBottomLeftRadius) || 0;
  if (tl || tr || br || bl) return [tl, tr, br, bl];
  const raw = s.borderRadius.trim();
  if (!raw) return [0, 0, 0, 0];
  if (raw.includes("%")) return [50, 50, 50, 50];
  const nums = raw.split(/\s+/).map(n => Number.parseFloat(n) || 0);
  if (nums.length === 1) return [nums[0], nums[0], nums[0], nums[0]];
  if (nums.length === 2) return [nums[0], nums[1], nums[0], nums[1]];
  if (nums.length === 3) return [nums[0], nums[1], nums[2], nums[1]];
  return [nums[0], nums[1], nums[2], nums[3]];
}

export function parsePosterLayers(html: string): ParsedLayer[] {
  if (typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const children = Array.from(doc.body.children) as HTMLElement[];

  return children.map((el, idx) => {
    const s = el.style;
    const isPhoto = el.hasAttribute("data-picture-slot");
    const hasSvg = el.tagName.toLowerCase() === "svg" || el.hasAttribute("data-svg-layer") || Boolean(el.querySelector("svg"));
    const plain = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    const kind: LayerKind = isPhoto ? "photo" : hasSvg && !plain ? "svg" : plain ? "text" : "shape";

    const label = isPhoto
      ? `Photo${plain ? ` · ${plain}` : ""}`
      : hasSvg && !plain
      ? "SVG Ornament"
      : plain
      ? plain.length > 22
        ? `${plain.slice(0, 22)}…`
        : plain
      : `Shape ${idx + 1}`;

    const img = el.querySelector("img") as HTMLImageElement | null;
    const stroke = parseTextStroke(el);
    const [radiusTL, radiusTR, radiusBR, radiusBL] = parseRadiusCorners(el);
    const bgClip =
      s.getPropertyValue("background-clip") || s.getPropertyValue("-webkit-background-clip") || "";
    const isGradientText = kind === "text" && bgClip.includes("text");
    const posStr = img?.style.objectPosition || "50% 50%";
    const posParts = posStr.split(/\s+/);
    const objectPosX = Number.parseFloat(posParts[0]) || 50;
    const objectPosY = Number.parseFloat(posParts[1]) || 50;

    const borderRaw = s.border || "";
    const bw = Number.parseFloat(s.borderWidth) || Number.parseFloat(borderRaw.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? "0") || 0;
    const bs = (s.borderStyle || borderRaw.match(/\b(solid|dashed|double|dotted)\b/i)?.[1] || "none").toLowerCase();
    const borderStyle: ParsedLayer["borderStyle"] =
      bs === "solid" || bs === "dashed" || bs === "double" ? bs : "none";

    const fs = Number.parseFloat(s.fontSize) || 40;
    const lhRaw = s.lineHeight;
    const lineHeight = lhRaw
      ? lhRaw.endsWith("px")
        ? Math.round((Number.parseFloat(lhRaw) / Math.max(1, fs)) * 100) / 100
        : Number.parseFloat(lhRaw) || 1.1
      : 1.1;

    return {
      idx,
      kind,
      label,
      text: el.innerHTML
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<img[^>]*>/gi, "")
        .replace(/&amp;/g, "&"),
      left: Number.parseFloat(s.left) || 0,
      top: Number.parseFloat(s.top) || 0,
      width: Number.parseFloat(s.width) || 0,
      height: Number.parseFloat(s.height) || 0,
      rotate: parseRotateDeg(s.transform || ""),
      opacity: s.opacity !== "" ? Math.round(Number.parseFloat(s.opacity) * 100) : 100,
      blendMode: s.mixBlendMode || "normal",
      visible: s.display !== "none" && el.getAttribute("data-hidden") !== "true",
      locked: el.getAttribute("data-locked") === "true",
      fontFamily: (s.fontFamily || "Archivo").replace(/['"]/g, "").split(",")[0].trim(),
      fontSize: fs,
      fontWeight: s.fontWeight || "400",
      fontStyle: s.fontStyle || "normal",
      uppercase: s.textTransform === "uppercase",
      letterSpacing: Number.parseFloat(s.letterSpacing) || 0,
      lineHeight,
      textAlign: s.textAlign === "center" || s.textAlign === "right" ? s.textAlign : "left",
      color: isGradientText ? "#f4dfa6" : s.color || "#ffffff",
      isGradientText,
      textGradient: isGradientText ? s.background || s.backgroundImage || "" : "",
      strokeWidth: stroke.width,
      strokeColor: stroke.color,
      textShadow: s.textShadow || "none",
      bg: s.background || s.backgroundColor || "transparent",
      borderWidth: bw,
      borderStyle,
      borderColor: s.borderColor || borderRaw.match(/(#[0-9a-f]{3,8}|rgba?\([^)]+\))/i)?.[1] || "#ffffff",
      radiusTL,
      radiusTR,
      radiusBR,
      radiusBL,
      boxShadow: s.boxShadow || "none",
      glassBlur: parseGlassBlur(el),
      clipPath: s.clipPath || "none",
      maskImage: s.getPropertyValue("-webkit-mask-image") || s.getPropertyValue("mask-image") || "none",
      hasPhoto: Boolean(img),
      photoSrc: img?.getAttribute("src") || "",
      hasOrigPhoto: Boolean(el.getAttribute("data-orig-src")),
      objectPosX,
      objectPosY,
      filters: parsePhotoFilters(s.filter || "")
    };
  });
}

export function mutatePosterLayer(html: string, idx: number, mutator: (el: HTMLElement) => void): string {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const target = doc.body.children[idx] as HTMLElement | undefined;
  if (!target) return html;
  mutator(target);
  return doc.body.innerHTML;
}

export function reorderPosterLayer(
  html: string,
  fromIdx: number,
  action: "up" | "down" | "front" | "back"
): { html: string; nextIdx: number } {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const children = Array.from(doc.body.children) as HTMLElement[];
  const node = children[fromIdx];
  if (!node) return { html, nextIdx: fromIdx };
  let targetIdx = fromIdx;
  if (action === "up") targetIdx = Math.min(children.length - 1, fromIdx + 1);
  if (action === "down") targetIdx = Math.max(0, fromIdx - 1);
  if (action === "front") targetIdx = children.length - 1;
  if (action === "back") targetIdx = 0;
  if (targetIdx === fromIdx) return { html, nextIdx: fromIdx };

  children.splice(fromIdx, 1);
  children.splice(targetIdx, 0, node);
  doc.body.innerHTML = "";
  children.forEach(c => doc.body.appendChild(c));
  return { html: doc.body.innerHTML, nextIdx: targetIdx };
}

export function duplicatePosterLayer(html: string, idx: number): { html: string; nextIdx: number } {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const node = doc.body.children[idx] as HTMLElement | undefined;
  if (!node) return { html, nextIdx: idx };
  const clone = node.cloneNode(true) as HTMLElement;
  clone.style.left = `${(Number.parseFloat(clone.style.left) || 0) + 24}px`;
  clone.style.top = `${(Number.parseFloat(clone.style.top) || 0) + 24}px`;
  doc.body.appendChild(clone);
  return { html: doc.body.innerHTML, nextIdx: doc.body.children.length - 1 };
}

export function deletePosterLayer(html: string, idx: number): string {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const node = doc.body.children[idx];
  if (!node) return html;
  node.remove();
  return doc.body.innerHTML;
}

export function appendPosterLayer(html: string, fragmentHtml: string): { html: string; nextIdx: number } {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const temp = new DOMParser().parseFromString(`<!DOCTYPE html><body>${fragmentHtml}</body>`, "text/html");
  Array.from(temp.body.children).forEach(child => {
    doc.body.appendChild(doc.importNode(child, true));
  });
  return { html: doc.body.innerHTML, nextIdx: doc.body.children.length - 1 };
}

export function recolorSvgLayer(el: HTMLElement, newColor: string): void {
  const svgs = el.tagName.toLowerCase() === "svg" ? [el] : Array.from(el.querySelectorAll("svg"));
  svgs.forEach(svg => {
    svg.querySelectorAll("path,circle,ellipse,rect,polygon,line").forEach(shape => {
      const stroke = shape.getAttribute("stroke");
      const fill = shape.getAttribute("fill");
      if (stroke && stroke !== "none" && !stroke.startsWith("url(")) {
        shape.setAttribute("stroke", newColor);
      }
      if (fill && fill !== "none" && !fill.startsWith("url(") && !shape.hasAttribute("data-keep-fill")) {
        shape.setAttribute("fill", newColor);
      }
    });
  });
  if (el.style.borderColor && el.style.borderColor !== "transparent") {
    el.style.borderColor = newColor;
  }
}
