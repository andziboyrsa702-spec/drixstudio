import type { CanvaTextEffect, SurfaceTextureKind } from "./canva-fonts-textures";
import type { LiveGraphicTemplate } from "./live-graphic-template";

export type ProjectType =
  | "podcast"
  | "video"
  | "social"
  | "audio"
  | "interview"
  | "documentary"
  | "custom";

export type AspectRatio = "16:9" | "9:16" | "1:1" | "4:5";
export type Resolution = "720p" | "1080p" | "1440p" | "4k";
export type FrameRate = 24 | 25 | 30 | 50 | 60;

export type ProjectSpecs = {
  type: ProjectType;
  resolution: Resolution;
  fps: FrameRate;
  aspectRatio: AspectRatio;
};

export const DEFAULT_PROJECT_SPECS: ProjectSpecs = {
  type: "video",
  resolution: "1080p",
  fps: 30,
  aspectRatio: "16:9"
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  podcast: "Podcast Production",
  video: "Standard Video",
  social: "Social / Short-Form",
  audio: "Audio Production",
  interview: "Interview Edit",
  documentary: "Documentary",
  custom: "Custom Sequence"
};

export const RESOLUTION_DIMENSIONS: Record<Resolution, { width: number; height: number; label: string }> = {
  "720p": { width: 1280, height: 720, label: "1280 × 720 (HD)" },
  "1080p": { width: 1920, height: 1080, label: "1920 × 1080 (Full HD)" },
  "1440p": { width: 2560, height: 1440, label: "2560 × 1440 (QHD)" },
  "4k": { width: 3840, height: 2160, label: "3840 × 2160 (4K UHD)" }
};

const SPECS_MARKER = "\n__DRIX_SPECS__:";

export function encodeProjectDescription(summary: string, specs: ProjectSpecs): string {
  const cleanSummary = summary.trim().slice(0, 340);
  const payload = JSON.stringify({
    type: specs.type,
    resolution: specs.resolution,
    fps: specs.fps,
    aspectRatio: specs.aspectRatio
  });
  return cleanSummary ? `${cleanSummary}${SPECS_MARKER}${payload}` : `${SPECS_MARKER.trimStart()}${payload}`;
}

export function parseProjectDescription(raw: string | null | undefined): {
  summary: string;
  specs: ProjectSpecs;
} {
  if (!raw) return { summary: "", specs: DEFAULT_PROJECT_SPECS };
  const idx = raw.indexOf("__DRIX_SPECS__:");
  if (idx === -1) return { summary: raw.trim(), specs: DEFAULT_PROJECT_SPECS };
  const summary = raw.slice(0, idx).trim();
  const jsonText = raw.slice(idx + "__DRIX_SPECS__:".length).trim();
  try {
    const parsed = JSON.parse(jsonText) as Partial<ProjectSpecs>;
    return {
      summary,
      specs: {
        type: parsed.type && parsed.type in PROJECT_TYPE_LABELS ? parsed.type : DEFAULT_PROJECT_SPECS.type,
        resolution: parsed.resolution && parsed.resolution in RESOLUTION_DIMENSIONS ? parsed.resolution : DEFAULT_PROJECT_SPECS.resolution,
        fps: parsed.fps && [24, 25, 30, 50, 60].includes(parsed.fps) ? parsed.fps : DEFAULT_PROJECT_SPECS.fps,
        aspectRatio: parsed.aspectRatio && ["16:9", "9:16", "1:1", "4:5"].includes(parsed.aspectRatio) ? parsed.aspectRatio : DEFAULT_PROJECT_SPECS.aspectRatio
      }
    };
  } catch {
    return { summary, specs: DEFAULT_PROJECT_SPECS };
  }
}

export type ClipTransform = {
  scale: number;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
  flipH: boolean;
};

export type ClipChromaKey = {
  enabled: boolean;
  mode?: "chroma" | "smart-auto";
  color: string;             // hex e.g. #00b140
  similarity: number;        // 0.05..0.65
  blend: number;             // 0.0..0.35 (edge feather smoothness)
  spillSuppression?: number; // 0..1
};

export type ClipKeyframes = {
  enabled: boolean;
  endScale: number;
  endX: number;
  endY: number;
};

export type TimelineVersionSnapshot = {
  id: string;
  label: string;
  createdAt: string;
  clipCount: number;
  clips: Array<{ assetId: string; trimStart: number; trimEnd: number; label?: string }>;
};

export type ClipColorGrade = {
  exposure: number;    // -100 to 100
  contrast: number;    // -100 to 100
  saturation: number;  // -100 to 100
  temperature: number; // -100 to 100
  tint: number;        // -100 to 100
  highlights: number;  // -100 to 100
  shadows: number;     // -100 to 100
  preset: string;
};

export type ClipAudioSettings = {
  volume: number;      // 0 to 2 (1 = 0 dB)
  pan: number;         // -1 to 1
  muted: boolean;
  fadeIn: number;      // seconds
  fadeOut: number;     // seconds
};

export type CaptionCue = {
  id: string;
  start: number;
  end: number;
  speaker: string;
  text: string;
};

export type TimelineMarker = {
  id: string;
  time: number;
  label: string;
  color: "amber" | "red" | "blue" | "teal";
};

export type OverlayLayer = {
  assetId: string;
  name: string;
  x: number;       // percent 0..100
  y: number;       // percent 0..100
  scale: number;   // percent 5..80
  opacity: number; // 0..100
  startTime: number;
  endTime: number;
};

export type AudioTrackClip = {
  id: string;
  assetId: string;
  name: string;
  trackId?: "A1" | "A2" | "A3";
  startTime: number;
  duration: number;
  volume: number;
  duckOnSpeech: boolean;
  muted: boolean;
};

export type TransitionKind =
  | "none"
  | "cross-dissolve"
  | "dip-to-black"
  | "dip-to-white"
  | "slide-left"
  | "zoom-in";

export type SpeedCurvePreset =
  | "normal"
  | "montage"
  | "hero"
  | "bullet"
  | "jump-cut"
  | "flash-in";

export type ClipEffects = {
  vignette: number;   // 0..100
  blur: number;       // 0..16 px
  grain: number;      // 0..100
  glow: number;       // 0..100
  chromatic: number;  // 0..100
  preset: string;
};

export const DEFAULT_CLIP_EFFECTS: ClipEffects = {
  vignette: 0,
  blur: 0,
  grain: 0,
  glow: 0,
  chromatic: 0,
  preset: "None"
};

export type CanvasBackdrop = {
  mode: "black" | "blur" | "color" | "gradient" | "photo";
  color: string;
  gradientEnd: string;
  blurAmount: number; // 8..32 px
  photoUrl?: string;
  texture?: SurfaceTextureKind;
  textureOpacity?: number;
};

export const DEFAULT_CANVAS_BACKDROP: CanvasBackdrop = {
  mode: "black",
  color: "#111318",
  gradientEnd: "#1e293b",
  blurAmount: 18,
  photoUrl: "/templates/photos/podcast-studio.jpg",
  texture: "none",
  textureOpacity: 28
};

export type TextLayer = {
  id: string;
  text: string;
  subtitle?: string;
  style: "title" | "lower-third" | "pill" | "outline" | "minimal" | "callout";
  x: number;          // percent 0..100
  y: number;          // percent 0..100
  scale: number;      // percent 50..220
  fontSize: number;   // px (preview scale)
  fontFamily: string;
  textEffect?: CanvaTextEffect;
  uppercase?: boolean;
  color: string;
  bgColor: string;
  bgOpacity: number;  // 0..100
  strokeColor: string;
  strokeWidth: number; // 0..6
  animation: "none" | "fade" | "pop" | "slide-up";
  startTime: number;
  endTime: number;
  opacity: number;    // 0..100
};

export type VideoTemplateOverlay = {
  id: string;
  template: LiveGraphicTemplate;
  startTime: number;
  endTime: number;
  opacity: number; // 10..100
};

export type CanvasShape = {
  id: string;
  kind: "badge-live" | "badge-sub" | "lower-bar" | "frame" | "divider" | "pill";
  label: string;
  x: number;          // percent 0..100
  y: number;          // percent 0..100
  width: number;      // percent 8..96
  height: number;     // percent 4..90
  fill: string;
  accent: string;
  textColor: string;
  opacity: number;    // 0..100
  borderRadius: number;
  startTime: number;
  endTime: number;
};

export type SequenceMeta = {
  aspectRatio?: AspectRatio;
  fps?: FrameRate;
  resolution?: Resolution;
  captions?: CaptionCue[];
  captionStyle?: {
    fontSize: number;
    position: "bottom" | "center" | "top";
    background: boolean;
    uppercase: boolean;
    accentColor: string;
  };
  markers?: TimelineMarker[];
  overlays?: OverlayLayer[];
  textLayers?: TextLayer[];
  canvasShapes?: CanvasShape[];
  templateOverlays?: VideoTemplateOverlay[];
  canvasBackdrop?: CanvasBackdrop;
  musicTracks?: AudioTrackClip[];
  trackStates?: {
    v1Visible?: boolean;
    v2Visible?: boolean;
    v3Visible?: boolean;
    a1Muted?: boolean;
    a2Muted?: boolean;
    a3Muted?: boolean;
  };
  versions?: TimelineVersionSnapshot[];
};

export type SavedTimelineItem = {
  assetId: string;
  trackId?: "V1" | "V2" | "V3";
  startTime?: number;
  trimStart: number;
  trimEnd: number;
  label?: string;
  speed?: number;
  speedCurve?: SpeedCurvePreset;
  transitionIn?: TransitionKind;
  transform?: Partial<ClipTransform>;
  chromaKey?: Partial<ClipChromaKey>;
  keyframes?: Partial<ClipKeyframes>;
  color?: Partial<ClipColorGrade>;
  effects?: Partial<ClipEffects>;
  audio?: Partial<ClipAudioSettings>;
  sequenceMeta?: SequenceMeta;
};

export const DEFAULT_CHROMA_KEY: ClipChromaKey = {
  enabled: false,
  color: "#00b140",
  similarity: 0.22,
  blend: 0.08
};

export const DEFAULT_KEYFRAMES: ClipKeyframes = {
  enabled: false,
  endScale: 115,
  endX: 0,
  endY: 0
};

export const DEFAULT_TRANSFORM: ClipTransform = {
  scale: 100,
  x: 0,
  y: 0,
  rotation: 0,
  opacity: 100,
  flipH: false
};

export const DEFAULT_COLOR_GRADE: ClipColorGrade = {
  exposure: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  highlights: 0,
  shadows: 0,
  preset: "Rec.709 Neutral"
};

export const DEFAULT_CLIP_AUDIO: ClipAudioSettings = {
  volume: 1,
  pan: 0,
  muted: false,
  fadeIn: 0,
  fadeOut: 0
};

export const COLOR_PRESETS: Record<string, Omit<ClipColorGrade, "preset">> = {
  "Rec.709 Neutral": { exposure: 0, contrast: 0, saturation: 0, temperature: 0, tint: 0, highlights: 0, shadows: 0 },
  "Cinema Warm": { exposure: 4, contrast: 14, saturation: 8, temperature: 18, tint: -2, highlights: -6, shadows: 8 },
  "Broadcast Crisp": { exposure: 6, contrast: 12, saturation: 6, temperature: -4, tint: 0, highlights: 4, shadows: 4 },
  "Documentary Matte": { exposure: -4, contrast: -8, saturation: -14, temperature: 6, tint: 2, highlights: -12, shadows: 14 },
  "Studio Monochrome": { exposure: 2, contrast: 22, saturation: -100, temperature: 0, tint: 0, highlights: 6, shadows: -6 }
};

export function evaluateSpeedCurve(preset: SpeedCurvePreset | undefined, progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  switch (preset) {
    case "montage":
      // Fast intro -> slow middle -> fast outro
      return p < 0.25 ? 2.0 : p < 0.72 ? 0.55 : 2.2;
    case "hero":
      // Normal -> dramatic slow-mo drop -> quick recovery
      return p < 0.2 ? 1.4 : p < 0.75 ? 0.45 : 1.8;
    case "bullet":
      // Fast ramp up -> ultra slow freeze peak -> fast exit
      return p < 0.3 ? 2.4 : p < 0.65 ? 0.35 : 2.0;
    case "jump-cut":
      return p < 0.35 ? 1.6 : p < 0.5 ? 0.6 : p < 0.8 ? 1.8 : 0.75;
    case "flash-in":
      return p < 0.18 ? 2.8 : 1.0;
    default:
      return 1.0;
  }
}

export function buildVideoFilterCss(grade: ClipColorGrade, effects?: ClipEffects): string {
  const glowBoost = effects?.glow ? effects.glow * 0.0025 : 0;
  const brightness = Math.max(
    0.2,
    1 + grade.exposure / 100 + grade.highlights * 0.0015 + grade.shadows * 0.0015 + glowBoost
  );
  const contrast = Math.max(0.2, 1 + grade.contrast / 100 + (effects?.glow ? effects.glow * 0.0015 : 0));
  const saturate = Math.max(0, 1 + grade.saturation / 100 + (effects?.chromatic ? effects.chromatic * 0.004 : 0));
  const sepia = grade.temperature > 0 ? Math.min(0.45, (grade.temperature / 100) * 0.4) : 0;
  const hueRotate = (grade.temperature < 0 ? grade.temperature * 0.25 : 0) + grade.tint * 0.35;
  const blurPx = effects?.blur ? Math.max(0, effects.blur) : 0;
  const blurPart = blurPx > 0 ? ` blur(${blurPx.toFixed(1)}px)` : "";
  return `brightness(${brightness.toFixed(3)}) contrast(${contrast.toFixed(3)}) saturate(${saturate.toFixed(3)}) sepia(${sepia.toFixed(3)}) hue-rotate(${hueRotate.toFixed(1)}deg)${blurPart}`;
}

export type MediaAssetRow = {
  id: string;
  project_id: string;
  object_path: string;
  original_filename: string;
  media_type: "video" | "audio" | "image" | "other";
  mime_type: string | null;
  size_bytes: number | null;
  duration_ms?: number | null;
  created_at: string;
};
