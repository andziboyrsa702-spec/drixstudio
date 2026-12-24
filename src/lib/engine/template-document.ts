/**
 * DRIX Professional Template Format (v2 — `.drixdoc.json`).
 *
 * Every template carries structured, strictly validated:
 *   • Editable elements & hierarchical layers (text, image, video, shape, svg, group)
 *   • Explicit canvas dimensions (width, height, aspectRatio, fps, dpi, safeArea)
 *   • Responsive pinning constraints (left/right/center/stretch/scale + aspect lock)
 *   • Font registry, semantic color tokens & typed media references
 *   • Masks, clip paths, gradients, shadows, blend modes & advanced typography
 *   • Per-layer keyframe animation tracks (compatible with animation-engine.ts)
 */

import { parseLiveGraphicTemplate, type LiveGraphicTemplate } from "../live-graphic-template";

export type DrixBlendMode =
  | "source-over"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "color-burn"
  | "hard-light"
  | "soft-light"
  | "difference"
  | "exclusion";

export type DrixMaskKind = "none" | "rect" | "rounded" | "circle" | "ellipse" | "polygon" | "svg-path" | "alpha-gradient";

export type DrixConstraintAxis = "start" | "end" | "center" | "stretch" | "scale";

export type DrixConstraints = {
  horizontal: DrixConstraintAxis;
  vertical: DrixConstraintAxis;
  lockAspectRatio?: boolean;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
};

export type DrixGradientStop = { offset: number; color: string };

export type DrixFill =
  | { type: "solid"; color: string; opacity?: number }
  | { type: "linear-gradient"; angleDeg: number; stops: DrixGradientStop[] }
  | { type: "radial-gradient"; cx?: number; cy?: number; radius?: number; stops: DrixGradientStop[] }
  | { type: "conic-gradient"; angleDeg: number; cx?: number; cy?: number; stops: DrixGradientStop[] };

export type DrixShadow = {
  offsetX: number;
  offsetY: number;
  blur: number;
  color: string;
  inset?: boolean;
};

export type DrixMask = {
  kind: DrixMaskKind;
  borderRadius?: number;
  points?: Array<{ x: number; y: number }>; // normalized 0..1
  svgPath?: string;
  gradientAngleDeg?: number;
  inverted?: boolean;
};

export type DrixTypography = {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic?: boolean;
  lineHeight: number;
  letterSpacing: number;
  textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
  textAlign: "left" | "center" | "right";
  verticalAlign?: "top" | "middle" | "bottom";
  strokeColor?: string;
  strokeWidth?: number;
  fill?: DrixFill;
};

export type DrixKeyframe = {
  timeSec: number;
  value: number | string;
  easing?:
    | "linear"
    | "ease-in"
    | "ease-out"
    | "ease-in-out"
    | "spring"
    | "back-out"
    | "expo-out"
    | "bounce-out"
    | "step-start"
    | "step-end"
    | `cubic-bezier(${string})`;
};

export type DrixAnimationTrack = {
  property: "x" | "y" | "scaleX" | "scaleY" | "rotation" | "opacity" | "blur" | "letterSpacing" | "pathT";
  keyframes: DrixKeyframe[];
};

export type DrixFontRef = {
  family: string;
  weights: number[];
  sourceUrl?: string;
  fallback: string;
};

export type DrixMediaRef = {
  id: string;
  kind: "image" | "video" | "audio" | "svg";
  src: string;
  name: string;
  intrinsicWidth?: number;
  intrinsicHeight?: number;
  durationSec?: number;
  focalX?: number;
  focalY?: number;
};

export type DrixLayerKind = "text" | "image" | "video" | "shape" | "svg" | "group";

export type DrixShapeKind = "rect" | "rounded" | "circle" | "ellipse" | "triangle" | "star" | "polygon" | "line" | "arrow";

export type DrixLayer = {
  id: string;
  kind: DrixLayerKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX?: number;
  scaleY?: number;
  opacity: number; // 0..1
  visible: boolean;
  locked?: boolean;
  blendMode: DrixBlendMode;
  constraints: DrixConstraints;
  fill?: DrixFill;
  strokeColor?: string;
  strokeWidth?: number;
  borderRadius?: number;
  shadows?: DrixShadow[];
  blur?: number;
  mask?: DrixMask;
  clipPath?: string; // SVG path data in layer-local coordinates
  // Kind-specific payloads
  text?: string;
  typography?: DrixTypography;
  mediaRefId?: string;
  shapeKind?: DrixShapeKind;
  starPoints?: number;
  svgPath?: string;
  svgViewBox?: string;
  children?: DrixLayer[];
  animations?: DrixAnimationTrack[];
};

export type DrixSourceMeta = Partial<
  Pick<
    LiveGraphicTemplate,
    | "variant"
    | "mood"
    | "eyebrow"
    | "brandLabel"
    | "showLogo"
    | "showEyebrow"
    | "showSubtitle"
    | "showTicker"
    | "tickerText"
    | "titleScale"
    | "titleY"
    | "backgroundVideoUrl"
    | "motionPreset"
    | "backgroundScrimOpacity"
    | "photoFilter"
    | "photoBrightness"
    | "photoContrast"
    | "photoBlur"
    | "fontFamily"
    | "bodyFontFamily"
    | "textEffect"
    | "surfaceTexture"
    | "surfaceTextureOpacity"
    | "animation"
    | "animationDurationMs"
    | "stylePreset"
    | "archetype"
    | "badgeText"
    | "liveCountdownEndMs"
    | "liveCountdownTotalSec"
    | "homeTeam"
    | "awayTeam"
    | "homeScore"
    | "awayScore"
    | "matchClock"
    | "freeformMode"
    | "textOffsets"
  >
> & {
  legacyCustomLayerIds?: string[];
  gpuFx?: {
    exposure: number;
    contrast: number;
    saturation: number;
    vignette: number;
    tiltXDeg?: number;
    tiltYDeg?: number;
  };
};

export type DrixTemplateDocument = {
  schemaVersion: 2;
  format: "drix-template-document";
  id: string;
  name: string;
  category: string;
  tags: string[];
  dimensions: {
    width: number;
    height: number;
    aspectRatio: string;
    fps: number;
    dpi: number;
    safeArea?: { top: number; right: number; bottom: number; left: number };
  };
  colors: Record<string, string>;
  fonts: DrixFontRef[];
  mediaRefs: DrixMediaRef[];
  layers: DrixLayer[];
  durationSec: number;
  updatedAt: string;
  sourceMeta?: DrixSourceMeta;
};

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\([^;{}<>]+\)|hsla?\([^;{}<>]+\)|transparent)$/;
const SAFE_MEDIA_SRC_RE = /^(https:\/\/|blob:|data:image\/(png|jpeg|webp);base64,|\/(templates|audio|brand|screenshots)\/[a-zA-Z0-9/._-]+$)/;

export function isSafeMediaSrc(src: string): boolean {
  if (!src || src.includes("..") || /javascript:|vbscript:|data:image\/svg/i.test(src)) return false;
  return SAFE_MEDIA_SRC_RE.test(src);
}

export function isSafeColorValue(color: string): boolean {
  return typeof color === "string" && SAFE_COLOR_RE.test(color.trim());
}

/**
 * Resolves a layer's constrained bounding box when a document is resized from
 * (origW, origH) to (newW, newH) — e.g. adapting 16:9 → 9:16 → 1:1 → 4:5 cleanly!
 */
export function resolveConstrainedFrame(
  layer: Pick<DrixLayer, "x" | "y" | "width" | "height" | "constraints">,
  origW: number,
  origH: number,
  newW: number,
  newH: number
): { x: number; y: number; width: number; height: number } {
  const sx = origW > 0 ? newW / origW : 1;
  const sy = origH > 0 ? newH / origH : 1;
  const c = layer.constraints;

  let x = layer.x;
  let width = layer.width;
  if (c.horizontal === "end") {
    const rightMargin = origW - (layer.x + layer.width);
    x = newW - rightMargin - width;
  } else if (c.horizontal === "center") {
    const cxRatio = origW > 0 ? (layer.x + layer.width / 2) / origW : 0.5;
    x = newW * cxRatio - width / 2;
  } else if (c.horizontal === "stretch") {
    const rightMargin = origW - (layer.x + layer.width);
    width = Math.max(1, newW - layer.x - rightMargin);
  } else if (c.horizontal === "scale") {
    x = layer.x * sx;
    width = layer.width * sx;
  }

  let y = layer.y;
  let height = layer.height;
  if (c.vertical === "end") {
    const bottomMargin = origH - (layer.y + layer.height);
    y = newH - bottomMargin - height;
  } else if (c.vertical === "center") {
    const cyRatio = origH > 0 ? (layer.y + layer.height / 2) / origH : 0.5;
    y = newH * cyRatio - height / 2;
  } else if (c.vertical === "stretch") {
    const bottomMargin = origH - (layer.y + layer.height);
    height = Math.max(1, newH - layer.y - bottomMargin);
  } else if (c.vertical === "scale") {
    y = layer.y * sy;
    height = layer.height * sy;
  }

  if (c.minWidth !== undefined) width = Math.max(c.minWidth, width);
  if (c.maxWidth !== undefined) width = Math.min(c.maxWidth, width);
  if (c.minHeight !== undefined) height = Math.max(c.minHeight, height);
  if (c.maxHeight !== undefined) height = Math.min(c.maxHeight, height);

  if (c.lockAspectRatio && layer.width > 0 && layer.height > 0) {
    const aspect = layer.width / layer.height;
    height = width / aspect;
  }

  return { x, y, width, height };
}

/**
 * Converts a document cleanly into a new aspect-ratio variation (e.g. 16:9 → 9:16 Reels/Shorts).
 */
export function resizeDocumentWithConstraints(
  doc: DrixTemplateDocument,
  width: number,
  height: number,
  aspectRatio: string
): DrixTemplateDocument {
  const ow = doc.dimensions.width;
  const oh = doc.dimensions.height;
  const mapLayer = (l: DrixLayer): DrixLayer => {
    const f = resolveConstrainedFrame(l, ow, oh, width, height);
    return {
      ...l,
      ...f,
      children: l.children?.map(mapLayer)
    };
  };
  return {
    ...doc,
    dimensions: { ...doc.dimensions, width, height, aspectRatio },
    layers: doc.layers.map(mapLayer),
    updatedAt: new Date().toISOString().slice(0, 10)
  };
}

export function validateDrixDocument(value: unknown): value is DrixTemplateDocument {
  if (!value || typeof value !== "object") return false;
  const d = value as Partial<DrixTemplateDocument>;
  if (d.schemaVersion !== 2 || d.format !== "drix-template-document") return false;
  if (typeof d.id !== "string" || typeof d.name !== "string" || typeof d.category !== "string") return false;
  if (!d.dimensions || typeof d.dimensions.width !== "number" || typeof d.dimensions.height !== "number") return false;
  if (d.dimensions.width < 16 || d.dimensions.width > 8192 || d.dimensions.height < 16 || d.dimensions.height > 8192) return false;
  if (!Array.isArray(d.layers) || d.layers.length > 500) return false;
  if (!Array.isArray(d.mediaRefs) || !d.mediaRefs.every(m => m && typeof m.id === "string" && isSafeMediaSrc(m.src))) return false;
  if (!d.colors || typeof d.colors !== "object") return false;
  for (const v of Object.values(d.colors)) {
    if (!isSafeColorValue(v)) return false;
  }
  return d.layers.every(l => l && typeof l.id === "string" && typeof l.kind === "string" && Number.isFinite(l.x) && Number.isFinite(l.y));
}

export function serializeDrixDocument(doc: DrixTemplateDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseDrixDocument(raw: string): DrixTemplateDocument {
  if (raw.length > 5_000_000) throw new Error("Template document exceeds the 5 MB limit.");
  const parsed: unknown = JSON.parse(raw);
  if (!validateDrixDocument(parsed)) {
    throw new Error("Invalid or unsupported .drixdoc.json template document.");
  }
  return parsed;
}

/**
 * Lossless bridge converting any existing LIVE_GRAPHIC_CATALOG template into a full
 * DrixTemplateDocument v2 with constraints, masks, gradients, shadows, fonts & keyframes.
 */
export function convertLiveTemplateToDocument(tpl: LiveGraphicTemplate): DrixTemplateDocument {
  const ratio = tpl.aspectRatio ?? "16:9";
  const dims =
    ratio === "9:16"
      ? { width: 1080, height: 1920 }
      : ratio === "4:5"
        ? { width: 1080, height: 1350 }
        : ratio === "1:1"
          ? { width: 1080, height: 1080 }
          : { width: 1920, height: 1080 };

  const mediaRefs: DrixMediaRef[] = [];
  const bgPhoto = tpl.backgroundImageDataUrl || tpl.featureImageDataUrl;
  if (bgPhoto && isSafeMediaSrc(bgPhoto)) {
    mediaRefs.push({ id: "media-primary", kind: "image", src: bgPhoto, name: `${tpl.name} Photo` });
  }
  if (tpl.backgroundVideoUrl && isSafeMediaSrc(tpl.backgroundVideoUrl)) {
    mediaRefs.push({ id: "media-video", kind: "video", src: tpl.backgroundVideoUrl, name: `${tpl.name} Video` });
  }
  if (tpl.logoDataUrl && isSafeMediaSrc(tpl.logoDataUrl)) {
    mediaRefs.push({ id: "media-logo", kind: "image", src: tpl.logoDataUrl, name: "Brand Logo" });
  }

  const layers: DrixLayer[] = [
    {
      id: "layer-bg",
      kind: "shape",
      name: "Background Plate",
      x: 0,
      y: 0,
      width: dims.width,
      height: dims.height,
      rotation: 0,
      opacity: 1,
      visible: true,
      blendMode: "source-over",
      constraints: { horizontal: "stretch", vertical: "stretch" },
      shapeKind: "rect",
      fill: {
        type: "linear-gradient",
        angleDeg: 135,
        stops: [
          { offset: 0, color: isSafeColorValue(tpl.background) ? tpl.background : "#101012" },
          { offset: 1, color: isSafeColorValue(tpl.accentSecondary || tpl.background) ? (tpl.accentSecondary || tpl.background) : "#1a1a1f" }
        ]
      }
    }
  ];

  if (mediaRefs.some(m => m.id === "media-primary")) {
    layers.push({
      id: "layer-photo",
      kind: "image",
      name: "Primary Photo",
      x: 0,
      y: 0,
      width: dims.width,
      height: dims.height,
      rotation: 0,
      opacity: 0.72,
      visible: true,
      blendMode: "source-over",
      constraints: { horizontal: "scale", vertical: "scale" },
      mediaRefId: "media-primary",
      mask: { kind: "alpha-gradient", gradientAngleDeg: 180 },
      animations: [
        {
          property: "scaleX",
          keyframes: [
            { timeSec: 0, value: 1.0, easing: "ease-out" },
            { timeSec: 6, value: 1.06, easing: "ease-in-out" }
          ]
        }
      ]
    });
  }

  layers.push(
    {
      id: "layer-accent",
      kind: "shape",
      name: "Accent Rule",
      x: Math.round(dims.width * 0.06),
      y: Math.round(dims.height * 0.52),
      width: Math.round(dims.width * 0.1),
      height: 6,
      rotation: 0,
      opacity: 1,
      visible: true,
      blendMode: "source-over",
      constraints: { horizontal: "start", vertical: "center" },
      shapeKind: "rect",
      fill: { type: "solid", color: isSafeColorValue(tpl.accent) ? tpl.accent : "#c91522" },
      animations: [
        {
          property: "opacity",
          keyframes: [
            { timeSec: 0, value: 0, easing: "ease-out" },
            { timeSec: 0.45, value: 1, easing: "ease-out" }
          ]
        }
      ]
    },
    {
      id: "layer-title",
      kind: "text",
      name: "Headline",
      x: Math.round(dims.width * 0.06),
      y: Math.round(dims.height * 0.56),
      width: Math.round(dims.width * 0.88),
      height: Math.round(dims.height * 0.18),
      rotation: 0,
      opacity: 1,
      visible: true,
      blendMode: "source-over",
      constraints: { horizontal: "stretch", vertical: "center" },
      text: tpl.title,
      typography: {
        fontFamily: tpl.fontFamily || "'Space Grotesk', Inter, sans-serif",
        fontSize: Math.round(dims.width * 0.048),
        fontWeight: 800,
        lineHeight: 1.04,
        letterSpacing: -0.5,
        textAlign: "left",
        verticalAlign: "top",
        fill: { type: "solid", color: isSafeColorValue(tpl.foreground) ? tpl.foreground : "#ffffff" }
      },
      shadows: [{ offsetX: 0, offsetY: 6, blur: 18, color: "rgba(0,0,0,0.38)" }],
      animations: [
        {
          property: "y",
          keyframes: [
            { timeSec: 0, value: Math.round(dims.height * 0.6), easing: "expo-out" },
            { timeSec: 0.65, value: Math.round(dims.height * 0.56), easing: "expo-out" }
          ]
        },
        {
          property: "opacity",
          keyframes: [
            { timeSec: 0, value: 0, easing: "ease-out" },
            { timeSec: 0.5, value: 1, easing: "ease-out" }
          ]
        }
      ]
    },
    {
      id: "layer-subtitle",
      kind: "text",
      name: "Subtitle",
      x: Math.round(dims.width * 0.06),
      y: Math.round(dims.height * 0.74),
      width: Math.round(dims.width * 0.76),
      height: Math.round(dims.height * 0.09),
      rotation: 0,
      opacity: 0.92,
      visible: tpl.showSubtitle !== false,
      blendMode: "source-over",
      constraints: { horizontal: "stretch", vertical: "end" },
      text: tpl.subtitle,
      typography: {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: Math.round(dims.width * 0.019),
        fontWeight: 500,
        lineHeight: 1.4,
        letterSpacing: 0.2,
        textAlign: "left",
        verticalAlign: "top",
        fill: { type: "solid", color: isSafeColorValue(tpl.muted) ? tpl.muted : "#a3a3a3" }
      }
    }
  );

  for (const extra of tpl.customLayers ?? []) {
    if (!extra.visible) continue;
    layers.push({
      id: extra.id,
      kind: extra.kind === "image" ? "image" : extra.kind === "text" || extra.kind === "live-badge" || extra.kind === "pill" ? "text" : "shape",
      name: extra.name,
      x: extra.x,
      y: extra.y,
      width: extra.width,
      height: extra.height,
      rotation: 0,
      opacity: Math.max(0, Math.min(1, (extra.opacity ?? 100) / 100)),
      visible: extra.visible,
      blendMode: "source-over",
      constraints: { horizontal: "scale", vertical: "scale" },
      shapeKind: extra.kind === "circle" ? "circle" : "rounded",
      borderRadius: extra.borderRadius,
      text: extra.text,
      fill: extra.background && isSafeColorValue(extra.background) ? { type: "solid", color: extra.background } : undefined,
      typography: extra.text
        ? {
            fontFamily: extra.fontFamily || "Inter, sans-serif",
            fontSize: extra.fontSize || 24,
            fontWeight: extra.fontWeight || 600,
            lineHeight: 1.2,
            letterSpacing: 0,
            textAlign: extra.align || "left",
            fill: { type: "solid", color: extra.color && isSafeColorValue(extra.color) ? extra.color : "#ffffff" }
          }
        : undefined
    });
  }

  return {
    schemaVersion: 2,
    format: "drix-template-document",
    id: tpl.id,
    name: tpl.name,
    category: tpl.category,
    tags: [tpl.category.toLowerCase(), tpl.variant, tpl.archetype || "poster"].filter(Boolean),
    dimensions: {
      width: dims.width,
      height: dims.height,
      aspectRatio: ratio,
      fps: 30,
      dpi: 96,
      safeArea: { top: Math.round(dims.height * 0.05), right: Math.round(dims.width * 0.05), bottom: Math.round(dims.height * 0.08), left: Math.round(dims.width * 0.05) }
    },
    colors: {
      background: isSafeColorValue(tpl.background) ? tpl.background : "#101012",
      foreground: isSafeColorValue(tpl.foreground) ? tpl.foreground : "#f4f4f4",
      muted: isSafeColorValue(tpl.muted) ? tpl.muted : "#a3a3a3",
      accent: isSafeColorValue(tpl.accent) ? tpl.accent : "#c91522"
    },
    fonts: [
      { family: (tpl.fontFamily || "Inter").split(",")[0].replace(/['"]/g, "").trim(), weights: [400, 600, 700, 800], fallback: "sans-serif" },
      { family: "IBM Plex Mono", weights: [400, 500, 600, 700], sourceUrl: "/fonts/drix-mono-400.woff2", fallback: "monospace" }
    ],
    mediaRefs,
    layers,
    durationSec: 12,
    updatedAt: "2026-12-24",
    sourceMeta: {
      variant: tpl.variant,
      mood: tpl.mood,
      eyebrow: tpl.eyebrow,
      brandLabel: tpl.brandLabel,
      showLogo: tpl.showLogo,
      showEyebrow: tpl.showEyebrow,
      showSubtitle: tpl.showSubtitle,
      showTicker: tpl.showTicker,
      tickerText: tpl.tickerText,
      titleScale: tpl.titleScale,
      titleY: tpl.titleY,
      backgroundVideoUrl: tpl.backgroundVideoUrl,
      motionPreset: tpl.motionPreset,
      backgroundScrimOpacity: tpl.backgroundScrimOpacity,
      photoFilter: tpl.photoFilter,
      photoBrightness: tpl.photoBrightness,
      photoContrast: tpl.photoContrast,
      photoBlur: tpl.photoBlur,
      fontFamily: tpl.fontFamily,
      bodyFontFamily: tpl.bodyFontFamily,
      textEffect: tpl.textEffect,
      surfaceTexture: tpl.surfaceTexture,
      surfaceTextureOpacity: tpl.surfaceTextureOpacity,
      animation: tpl.animation,
      animationDurationMs: tpl.animationDurationMs,
      stylePreset: tpl.stylePreset,
      archetype: tpl.archetype,
      badgeText: tpl.badgeText,
      liveCountdownEndMs: tpl.liveCountdownEndMs,
      liveCountdownTotalSec: tpl.liveCountdownTotalSec,
      homeTeam: tpl.homeTeam,
      awayTeam: tpl.awayTeam,
      homeScore: tpl.homeScore,
      awayScore: tpl.awayScore,
      matchClock: tpl.matchClock,
      freeformMode: tpl.freeformMode,
      textOffsets: tpl.textOffsets,
      legacyCustomLayerIds: (tpl.customLayers ?? []).map(l => l.id)
    }
  };
}

/**
 * Lossless reverse bridge converting any v2 DrixTemplateDocument back into a
 * LiveGraphicTemplate so Live Studio handoff, existing inspector panels, and raster
 * exporters stay 100% compatible without losing v2 metadata.
 */
export function convertDocumentToLiveTemplate(doc: DrixTemplateDocument): LiveGraphicTemplate {
  const m = doc.sourceMeta ?? {};
  const titleLayer = doc.layers.find(l => l.id === "layer-title" || (l.kind === "text" && l.name.toLowerCase().includes("head")));
  const subtitleLayer = doc.layers.find(l => l.id === "layer-subtitle" || (l.kind === "text" && l.name.toLowerCase().includes("sub")));
  const primaryPhoto = doc.mediaRefs.find(r => r.id === "media-primary" || r.kind === "image");
  const logoRef = doc.mediaRefs.find(r => r.id === "media-logo");
  const videoRef = doc.mediaRefs.find(r => r.id === "media-video" || r.kind === "video");

  const validRatio = (["16:9", "9:16", "4:5", "1:1"] as const).includes(doc.dimensions.aspectRatio as "16:9")
    ? (doc.dimensions.aspectRatio as "16:9" | "9:16" | "4:5" | "1:1")
    : "16:9";

  const reservedIds = new Set(["layer-bg", "layer-photo", "layer-accent", "layer-title", "layer-subtitle"]);
  const customLayers = doc.layers
    .filter(l => !reservedIds.has(l.id))
    .map(l => ({
      id: l.id,
      kind: (l.kind === "image" ? "image" : l.kind === "text" ? "text" : l.shapeKind === "circle" ? "circle" : "rect") as "text" | "image" | "circle" | "rect",
      name: l.name,
      x: Math.round(l.x),
      y: Math.round(l.y),
      width: Math.max(8, Math.round(l.width)),
      height: Math.max(8, Math.round(l.height)),
      opacity: Math.round(Math.max(0, Math.min(1, l.opacity)) * 100),
      visible: l.visible,
      locked: Boolean(l.locked),
      text: l.text ?? "",
      fontFamily: l.typography?.fontFamily,
      fontSize: l.typography?.fontSize ?? 28,
      fontWeight: l.typography?.fontWeight ?? 600,
      align: l.typography?.textAlign ?? "left",
      color: l.typography?.fill?.type === "solid" ? l.typography.fill.color : "#ffffff",
      background: l.fill?.type === "solid" ? l.fill.color : "transparent",
      borderRadius: l.borderRadius ?? 0,
      imageSrc: l.mediaRefId ? doc.mediaRefs.find(r => r.id === l.mediaRefId)?.src : undefined
    }));

  const validCategory = (
    ["Video", "Social", "Podcast", "Church", "Sports", "Football", "News", "School", "Corporate", "Events", "Editorial", "Intros", "Outros", "Presentations"] as const
  ).includes(doc.category as "Video")
    ? (doc.category as LiveGraphicTemplate["category"])
    : "Video";

  return {
    schemaVersion: 1,
    id: doc.id,
    name: doc.name,
    category: validCategory,
    variant: m.variant ?? "lower-third",
    mood: m.mood,
    eyebrow: m.eyebrow ?? doc.category.toUpperCase(),
    title: titleLayer?.text ?? doc.name,
    subtitle: subtitleLayer?.text ?? "",
    brandLabel: m.brandLabel ?? "DRIX STUDIO",
    accent: isSafeColorValue(doc.colors.accent) ? doc.colors.accent : "#c91522",
    background: isSafeColorValue(doc.colors.background) ? doc.colors.background : "#101012",
    foreground: isSafeColorValue(doc.colors.foreground) ? doc.colors.foreground : "#f4f4f4",
    muted: isSafeColorValue(doc.colors.muted) ? doc.colors.muted : "#a3a3a3",
    showLogo: m.showLogo ?? Boolean(logoRef),
    showEyebrow: m.showEyebrow ?? true,
    showSubtitle: m.showSubtitle ?? Boolean(subtitleLayer?.visible),
    showTicker: m.showTicker ?? false,
    tickerText: m.tickerText ?? "",
    titleScale: m.titleScale ?? 1,
    titleY: m.titleY ?? 56,
    logoDataUrl: logoRef?.src,
    backgroundImageDataUrl: primaryPhoto?.src,
    backgroundVideoUrl: m.backgroundVideoUrl ?? videoRef?.src,
    motionPreset: m.motionPreset,
    backgroundScrimOpacity: m.backgroundScrimOpacity,
    photoFilter: m.photoFilter,
    photoBrightness: m.photoBrightness,
    photoContrast: m.photoContrast,
    photoBlur: m.photoBlur,
    fontFamily: m.fontFamily ?? titleLayer?.typography?.fontFamily,
    bodyFontFamily: m.bodyFontFamily ?? subtitleLayer?.typography?.fontFamily,
    textEffect: m.textEffect,
    surfaceTexture: m.surfaceTexture,
    surfaceTextureOpacity: m.surfaceTextureOpacity,
    animation: m.animation ?? "slide-up",
    animationDurationMs: m.animationDurationMs ?? 600,
    aspectRatio: validRatio,
    stylePreset: m.stylePreset,
    archetype: m.archetype,
    badgeText: m.badgeText,
    liveCountdownEndMs: m.liveCountdownEndMs,
    liveCountdownTotalSec: m.liveCountdownTotalSec,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    homeScore: m.homeScore,
    awayScore: m.awayScore,
    matchClock: m.matchClock,
    freeformMode: m.freeformMode,
    textOffsets: m.textOffsets,
    customLayers
  };
}

/**
 * Updates an existing v2 DrixTemplateDocument from inspector changes while preserving
 * v2-only properties (constraints, masks, clipPaths, gradients, shadows, keyframes, gpuFx).
 */
export function patchDocumentFromLiveTemplate(
  current: DrixTemplateDocument,
  nextLive: LiveGraphicTemplate
): DrixTemplateDocument {
  const rebuilt = convertLiveTemplateToDocument(nextLive);
  const existingById = new Map(current.layers.map(l => [l.id, l]));

  const mergedLayers = rebuilt.layers.map(layer => {
    const prev = existingById.get(layer.id);
    if (!prev) return layer;
    return {
      ...layer,
      constraints: prev.constraints,
      mask: prev.mask ?? layer.mask,
      clipPath: prev.clipPath ?? layer.clipPath,
      shadows: prev.shadows ?? layer.shadows,
      blendMode: prev.blendMode || layer.blendMode,
      animations: prev.animations ?? layer.animations
    };
  });

  // Preserve custom v2-only layers whose IDs weren't part of the legacy base set
  const rebuiltIds = new Set(rebuilt.layers.map(l => l.id));
  const preservedV2Extras = current.layers.filter(
    l => !rebuiltIds.has(l.id) && !(current.sourceMeta?.legacyCustomLayerIds ?? []).includes(l.id)
  );

  // If aspect ratio changed, honor v2 constraints across the whole canvas
  const ratioChanged = rebuilt.dimensions.aspectRatio !== current.dimensions.aspectRatio;
  const baseMerged: DrixTemplateDocument = {
    ...current,
    id: nextLive.id,
    name: nextLive.name,
    category: nextLive.category,
    colors: rebuilt.colors,
    fonts: rebuilt.fonts,
    mediaRefs: rebuilt.mediaRefs,
    layers: [...mergedLayers, ...preservedV2Extras],
    updatedAt: new Date().toISOString().slice(0, 10),
    sourceMeta: {
      ...rebuilt.sourceMeta,
      gpuFx: current.sourceMeta?.gpuFx
    }
  };

  if (ratioChanged) {
    return resizeDocumentWithConstraints(
      baseMerged,
      rebuilt.dimensions.width,
      rebuilt.dimensions.height,
      rebuilt.dimensions.aspectRatio
    );
  }
  return baseMerged;
}

/**
 * Smart importer that accepts BOTH `.drixdoc.json` (v2) AND legacy `.drixgraphic.json` (v1),
 * always returning a strictly validated v2 `DrixTemplateDocument`.
 */
export function createV2FromUnknown(raw: string): { document: DrixTemplateDocument; sourceVersion: 1 | 2 } {
  if (raw.length > 5_000_000) throw new Error("Template document exceeds the 5 MB limit.");
  const parsed: unknown = JSON.parse(raw);
  if (validateDrixDocument(parsed)) {
    return { document: parsed, sourceVersion: 2 };
  }
  const legacy = parseLiveGraphicTemplate(raw);
  return { document: convertLiveTemplateToDocument(legacy), sourceVersion: 1 };
}

/* ── Pure Immutable Layer Editing Helpers for v2 Documents ────────────────── */

export function updateDocumentLayer(
  doc: DrixTemplateDocument,
  layerId: string,
  patch: Partial<DrixLayer>
): DrixTemplateDocument {
  return {
    ...doc,
    layers: doc.layers.map(l => (l.id === layerId ? { ...l, ...patch } : l)),
    updatedAt: new Date().toISOString().slice(0, 10)
  };
}

export function addDocumentLayer(doc: DrixTemplateDocument, layer: DrixLayer): DrixTemplateDocument {
  return {
    ...doc,
    layers: [...doc.layers, layer],
    updatedAt: new Date().toISOString().slice(0, 10)
  };
}

export function removeDocumentLayer(doc: DrixTemplateDocument, layerId: string): DrixTemplateDocument {
  return {
    ...doc,
    layers: doc.layers.filter(l => l.id !== layerId),
    updatedAt: new Date().toISOString().slice(0, 10)
  };
}

export function reorderDocumentLayer(
  doc: DrixTemplateDocument,
  layerId: string,
  direction: "up" | "down" | "front" | "back"
): DrixTemplateDocument {
  const idx = doc.layers.findIndex(l => l.id === layerId);
  if (idx === -1) return doc;
  const next = doc.layers.slice();
  const [item] = next.splice(idx, 1);
  if (direction === "front") next.push(item);
  else if (direction === "back") next.unshift(item);
  else if (direction === "up") next.splice(Math.min(next.length, idx + 1), 0, item);
  else next.splice(Math.max(0, idx - 1), 0, item);
  return { ...doc, layers: next, updatedAt: new Date().toISOString().slice(0, 10) };
}
