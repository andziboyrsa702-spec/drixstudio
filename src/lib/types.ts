import type { DrixTextEffect, SurfaceTextureKind } from "./drix-fonts-textures";
import type { LiveGraphicTemplate } from "./live-graphic-template";
import type { AdjustmentLayer, ClipProVfx, RoomReverbPreset } from "./drix-pro-vfx";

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

export type BlendMode =
  | "normal"
  | "screen"
  | "multiply"
  | "overlay"
  | "lighten"
  | "darken"
  | "hard-light"
  | "difference";

export type ClipTransform = {
  scale: number;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
  flipH: boolean;
  flipV?: boolean;
  blendMode?: BlendMode;
};

export type ClipAnimationIn =
  | "none"
  | "fade-in"
  | "zoom-in"
  | "zoom-out"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "slide-down"
  | "swing-in"
  | "bounce-in"
  | "spin-in";

export type ClipAnimationOut =
  | "none"
  | "fade-out"
  | "zoom-out"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "slide-down"
  | "spin-out";

export type ClipAnimationCombo =
  | "none"
  | "pendulum"
  | "wobble"
  | "pulse-beat"
  | "bounce-loop"
  | "zoom-pulse"
  | "float-drift";

export type ClipAnimation = {
  in: ClipAnimationIn;
  out: ClipAnimationOut;
  combo: ClipAnimationCombo;
  inDuration: number;  // 0.2..2.0s
  outDuration: number; // 0.2..2.0s
};

export const DEFAULT_CLIP_ANIMATION: ClipAnimation = {
  in: "none",
  out: "none",
  combo: "none",
  inDuration: 0.5,
  outDuration: 0.5
};

export type MaskShapeKind =
  | "none"
  | "split"
  | "filmstrip"
  | "circle"
  | "rectangle"
  | "heart"
  | "star"
  | "diamond"
  | "pen";

export type ClipMask = {
  kind: MaskShapeKind;
  x: number;        // 0..100
  y: number;        // 0..100
  scale: number;    // 15..120
  rotation: number; // -180..180
  feather: number;  // 0..50
  invert: boolean;
  /** Optional freehand Pen tool polygon/bezier vertices in 0..100% frame coordinates */
  customPoints?: Array<{ x: number; y: number }>;
};

export const DEFAULT_CLIP_MASK: ClipMask = {
  kind: "none",
  x: 50,
  y: 50,
  scale: 75,
  rotation: 0,
  feather: 0,
  invert: false
};

export type VoiceEffectPreset =
  | "none"
  | "studio-mic"
  | "podcast-deep"
  | "chipmunk"
  | "deep-voice"
  | "robot"
  | "echo-hall"
  | "megaphone"
  | "lo-fi-radio";

export type CoreCaptionStylePreset =
  | "classic-box"
  | "hormozi-pop"
  | "mrbeast-punch"
  | "karaoke-neon"
  | "highlight-pill"
  | "minimal-clean"
  | "netflix-sub"
  | "comic-bounce"
  | "editorial-serif"
  | "typewriter-mono"
  | "emerald-cash"
  | "cobalt-pulse"
  | "lime-volt"
  | "solar-flare"
  | "hollow-punch"
  | "spotlight-hook"
  | "gold-foil-serif"
  | "paris-atelier"
  | "milano-italiana"
  | "obsidian-velvet"
  | "ivory-press"
  | "rose-copper"
  | "imperial-cinzel"
  | "atelier-italic"
  | "kodak-35mm"
  | "anamorphic-bar"
  | "noir-monochrome"
  | "imax-trailer"
  | "festival-gold"
  | "director-cut"
  | "golden-hour"
  | "breaking-crimson"
  | "headline-ticker"
  | "sports-arena"
  | "network-blue"
  | "market-wire"
  | "anchor-glass"
  | "frosted-apple"
  | "swiss-grid"
  | "ceramic-white"
  | "whisper-fade"
  | "nordic-slate"
  | "monolith-pure"
  | "street-block"
  | "chrome-slam"
  | "fire-kinetic"
  | "poster-tall"
  | "vapor-outline"
  | "marker-raw"
  | "cyber-hud"
  | "code-cursor"
  | "orbital-sci"
  | "docu-archive"
  | "handwritten-vlog";

export type CaptionStylePreset = CoreCaptionStylePreset | (string & {});

export type StickerIconKind =
  | "play"
  | "thumbs-up"
  | "plus"
  | "bell"
  | "link"
  | "eye"
  | "clapper"
  | "share"
  | "message"
  | "check-badge"
  | "rec-dot"
  | "radio"
  | "camera"
  | "film"
  | "fast-forward"
  | "volume"
  | "clock"
  | "arrow-right"
  | "arrow-down"
  | "check"
  | "cross"
  | "tag"
  | "info"
  | "alert"
  | "award"
  | "crosshair"
  | "waveform"
  | "star"
  | "bookmark"
  | "mic"
  | "frame-corners"
  | "diamond"
  | "layers"
  | "shield";

export type StickerLayer = {
  id: string;
  stickerId: string;
  label: string;
  glyph: string;
  iconKind?: StickerIconKind;
  badgeText?: string;
  bgColor?: string;
  textColor?: string;
  x: number;        // 0..100
  y: number;        // 0..100
  scale: number;    // 30..250
  rotation: number; // -180..180
  opacity: number;  // 0..100
  animation: "none" | "pop" | "bounce" | "pulse" | "spin" | "wiggle";
  startTime: number;
  endTime: number;
};

export type ClipChromaKey = {
  enabled: boolean;
  mode?: "chroma" | "smart-auto" | "luma";
  color: string;             // hex e.g. #00b140
  similarity: number;        // 0.05..0.65
  blend: number;             // 0.0..0.35 (edge feather smoothness)
  spillSuppression?: number; // 0..1
};

export type KeyframeEasing = "linear" | "ease-in" | "ease-out" | "ease-in-out";

export type KeyframePoint = {
  id: string;
  /** Time offset in seconds from the start of the clip on the timeline */
  time: number;
  scale: number;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
  easing: KeyframeEasing;
};

export type ClipKeyframes = {
  enabled: boolean;
  endScale: number;
  endX: number;
  endY: number;
  points?: KeyframePoint[];
};

export type ClipCrop = {
  top: number;    // 0..45 %
  right: number;  // 0..45 %
  bottom: number; // 0..45 %
  left: number;   // 0..45 %
};

export const DEFAULT_CLIP_CROP: ClipCrop = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0
};

export type StabilizationStrength = "off" | "minimal" | "recommended" | "most-stable";

export type StabilizationSample = {
  time: number;
  dxPct: number;
  dyPct: number;
};

export type ClipStabilization = {
  enabled: boolean;
  strength: StabilizationStrength;
  zoomScale: number; // e.g. 1.04..1.16 to hide stabilized edge borders
  maxShakePx?: number;
  samples: StabilizationSample[];
};

export type CameraTrackPoint = {
  time: number;
  x: number; // 0..100 % in frame
  y: number; // 0..100 % in frame
};

export type ClipCameraTrack = {
  enabled: boolean;
  mode: "lock-camera" | "attach-overlay";
  targetX: number; // 0..100
  targetY: number; // 0..100
  attachedItemKind?: "text" | "sticker";
  attachedItemId?: string;
  points: CameraTrackPoint[];
};

export type ProjectCoverMeta = {
  dataUrl?: string;
  timeSec?: number;
  title?: string;
};

export type TimelineVersionSnapshot = {
  id: string;
  label: string;
  createdAt: string;
  clipCount: number;
  document?:SavedTimelineItem[];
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

export type ClipEq5 = {
  sub80: number;     // -12..+12 dB
  warm250: number;   // -12..+12 dB
  mid1k: number;     // -12..+12 dB
  pres4k: number;    // -12..+12 dB
  air10k: number;    // -12..+12 dB
};

export const DEFAULT_CLIP_EQ5: ClipEq5 = {
  sub80: 0,
  warm250: 0,
  mid1k: 0,
  pres4k: 0,
  air10k: 0
};

export type ClipColorWheels = {
  liftR: number;   // -50..50
  liftG: number;
  liftB: number;
  gammaR: number;  // -50..50
  gammaG: number;
  gammaB: number;
  gainR: number;   // -50..50
  gainG: number;
  gainB: number;
};

export const DEFAULT_COLOR_WHEELS: ClipColorWheels = {
  liftR: 0,
  liftG: 0,
  liftB: 0,
  gammaR: 0,
  gammaG: 0,
  gammaB: 0,
  gainR: 0,
  gainG: 0,
  gainB: 0
};

export type PipFrameKind =
  | "none"
  | "rounded"
  | "circle"
  | "split-left"
  | "split-right"
  | "split-top"
  | "split-bottom"
  | "broadcast-card";

export type LetterboxKind = "none" | "2.39:1" | "2.00:1" | "1.85:1" | "4:3";

export type MosaicBlurBox = {
  id: string;
  label: string;
  x: number; // 0..100 % center
  y: number; // 0..100 % center
  width: number; // 5..80 %
  height: number; // 5..80 %
  strength: number; // 6..32 px
  mode: "blur" | "pixelate" | "solid";
  startTime: number;
  endTime: number;
};

export type ClipAudioSettings = {
  volume: number;      // 0 to 2 (1 = 0 dB)
  pan: number;         // -1 to 1
  muted: boolean;
  fadeIn: number;      // seconds
  fadeOut: number;     // seconds
  voiceEffect?: VoiceEffectPreset;
  reduceNoise?: boolean;
  enhanceSpeech?: boolean;
  deReverb?: boolean;
  roomReverb?: RoomReverbPreset;
  normalizeLoudness?: boolean;
  keepPitch?: boolean;
  pitchSemitones?: number; // -12..12
  eq5?: ClipEq5;
};

export type CaptionWordTiming = {
  word: string;
  start: number;
  end: number;
};

export type CaptionCue = {
  id: string;
  start: number;
  end: number;
  speaker: string;
  text: string;
  /** Exact per-word timestamps from speech recognition (seconds, sequence time). */
  words?: CaptionWordTiming[];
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

export type ClipLabelColor =
  | "graphite"
  | "crimson"
  | "amber"
  | "emerald"
  | "teal"
  | "steel"
  | "sand"
  | "rose";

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
  fadeIn?: number;
  fadeOut?: number;
  labelColor?: ClipLabelColor;
};

export type TransitionKind =
  | "none"
  | "cross-dissolve"
  | "dip-to-black"
  | "dip-to-white"
  | "burn-flash"
  | "film-burn"
  | "zoom-in"
  | "zoom-out"
  | "whip-pan-left"
  | "whip-pan-right"
  | "whip-pan-up"
  | "whip-pan-down"
  | "spin-cw"
  | "spin-ccw"
  | "camera-shake"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "slide-down"
  | "wipe-left"
  | "wipe-right"
  | "split-horizontal"
  | "split-vertical"
  | "glitch-rgb"
  | "glitch-slice"
  | "blur-dissolve"
  | "radial-blur"
  | "pixelate-pop"
  | "circle-iris"
  | "diamond-wipe"
  | "clock-wipe";

export type SpeedCurvePreset =
  | "normal"
  | "montage"
  | "hero"
  | "bullet"
  | "jump-cut"
  | "flash-in"
  | "flash-out"
  | "velocity"
  | "slow-mo-smooth";

export type ClipEffectMotion =
  | "none"
  | "shake"
  | "strobe"
  | "heartbeat"
  | "glitch-jitter"
  | "vhs-scan"
  | "mirror-split";

export type ClipEffects = {
  vignette: number;   // 0..100
  blur: number;       // 0..16 px
  grain: number;      // 0..100
  glow: number;       // 0..100
  chromatic: number;  // 0..100
  clarity?: number;   // 0..100 crisp contrast micro-boost
  fade?: number;      // 0..100 matte cinema black lift
  skinSmooth?: number; // 0..100 portrait retouch
  filterIntensity?: number; // 0..100
  motion?: ClipEffectMotion;
  preset: string;
};

export const DEFAULT_CLIP_EFFECTS: ClipEffects = {
  vignette: 0,
  blur: 0,
  grain: 0,
  glow: 0,
  chromatic: 0,
  clarity: 0,
  fade: 0,
  skinSmooth: 0,
  filterIntensity: 100,
  motion: "none",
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
  color: "#000000",
  gradientEnd: "#141414",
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
  textEffect?: DrixTextEffect;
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
  videoFitMode?: "cover"|"contain";
  reviewNotes?: Array<{id:string;time:number;text:string;author:string;resolved:boolean}>;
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
    preset?: CaptionStylePreset;
    highlightColor?: string;
    karaokeWordHighlight?: boolean;
    showSpeaker?: boolean;
    syncOffsetMs?: number;
    wordMotionOverride?: string;
  };
  markers?: TimelineMarker[];
  overlays?: OverlayLayer[];
  textLayers?: TextLayer[];
  canvasShapes?: CanvasShape[];
  stickers?: StickerLayer[];
  templateOverlays?: VideoTemplateOverlay[];
  canvasBackdrop?: CanvasBackdrop;
  cover?: ProjectCoverMeta;
  letterbox?: LetterboxKind;
  timecodeBurnIn?: boolean;
  mosaicBoxes?: MosaicBlurBox[];
  adjustmentLayers?: AdjustmentLayer[];
  exportQuality?: "standard" | "high" | "master";
  musicTracks?: AudioTrackClip[];
  trackStates?: {
    v1Visible?: boolean;
    v2Visible?: boolean;
    v3Visible?: boolean;
    a1Muted?: boolean;
    a2Muted?: boolean;
    a3Muted?: boolean;
    a1Solo?:boolean; a2Solo?:boolean; a3Solo?:boolean; ccVisible?:boolean; g1Visible?:boolean;
    v1Locked?:boolean;v2Locked?:boolean;v3Locked?:boolean;g1Locked?:boolean;
  };
  versions?: TimelineVersionSnapshot[];
};

export type SavedTimelineItem = {
  id?:string;
  sourceDuration?:number;
  assetId: string;
  trackId?: "V1" | "V2" | "V3";
  startTime?: number;
  trimStart: number;
  trimEnd: number;
  label?: string;
  speed?: number;
  speedCurve?: SpeedCurvePreset;
  reversed?: boolean;
  transitionIn?: TransitionKind;
  transitionDuration?: number;
  animation?: Partial<ClipAnimation>;
  mask?: Partial<ClipMask>;
  crop?: Partial<ClipCrop>;
  stabilization?: ClipStabilization;
  cameraTrack?: ClipCameraTrack;
  colorWheels?: ClipColorWheels;
  pipFrame?: PipFrameKind;
  isAdjustmentLayer?: boolean;
  matteColor?: string;
  labelColor?: ClipLabelColor;
  disabled?: boolean;
  transform?: Partial<ClipTransform>;
  chromaKey?: Partial<ClipChromaKey>;
  keyframes?: Partial<ClipKeyframes>;
  color?: Partial<ClipColorGrade>;
  effects?: Partial<ClipEffects>;
  proVfx?: ClipProVfx;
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
  "Studio Monochrome": { exposure: 2, contrast: 22, saturation: -100, temperature: 0, tint: 0, highlights: 6, shadows: -6 },
  "Teal & Orange": { exposure: 2, contrast: 20, saturation: 18, temperature: 16, tint: -14, highlights: 10, shadows: -12 },
  "Kodak Portra": { exposure: 6, contrast: 4, saturation: 10, temperature: 14, tint: 6, highlights: -8, shadows: 12 },
  "Fuji Velvia": { exposure: 3, contrast: 18, saturation: 30, temperature: -4, tint: 4, highlights: 8, shadows: -6 },
  "Studio Cobalt": { exposure: -2, contrast: 22, saturation: 18, temperature: -24, tint: 6, highlights: 12, shadows: -14 },
  "Golden Hour": { exposure: 8, contrast: 10, saturation: 20, temperature: 32, tint: 4, highlights: 12, shadows: 10 },
  "Moody Dark": { exposure: -14, contrast: 24, saturation: -18, temperature: -10, tint: -4, highlights: -16, shadows: -20 },
  "Warm Ivory": { exposure: 10, contrast: -8, saturation: 6, temperature: 8, tint: 4, highlights: 8, shadows: 16 },
  "Vintage 1978": { exposure: -2, contrast: -6, saturation: -20, temperature: 24, tint: 10, highlights: -14, shadows: 16 },
  "Tokyo Night": { exposure: -8, contrast: 26, saturation: 22, temperature: -30, tint: 14, highlights: 16, shadows: -14 },
  "Paris Cream": { exposure: 10, contrast: -4, saturation: -8, temperature: 12, tint: 4, highlights: -4, shadows: 14 },
  "Desert Sand": { exposure: 5, contrast: 12, saturation: -10, temperature: 28, tint: -6, highlights: 6, shadows: 6 },
  "Emerald Forest": { exposure: -4, contrast: 16, saturation: 14, temperature: -14, tint: -22, highlights: -4, shadows: -8 },
  "Silver Gelatin": { exposure: 0, contrast: 36, saturation: -100, temperature: 0, tint: 0, highlights: 14, shadows: -14 },
  "Amber Dusk": { exposure: 6, contrast: 14, saturation: 22, temperature: 32, tint: 6, highlights: 12, shadows: 4 },
  "Bleach Bypass": { exposure: -4, contrast: 34, saturation: -46, temperature: -6, tint: -4, highlights: 18, shadows: -16 },
  "Kodak 2383 Print": { exposure: 2, contrast: 24, saturation: 14, temperature: 10, tint: -8, highlights: 8, shadows: -12 },
  "ARRI LogC to 709": { exposure: 5, contrast: 18, saturation: 12, temperature: 2, tint: 0, highlights: -4, shadows: 10 },
  "Sony S-Log3 Cinema": { exposure: 4, contrast: 22, saturation: 16, temperature: -2, tint: -4, highlights: 6, shadows: 4 },
  "Fuji Eterna 250D": { exposure: 2, contrast: -4, saturation: -10, temperature: 6, tint: -6, highlights: -10, shadows: 16 },
  "Ilford HP5 Noir": { exposure: -2, contrast: 42, saturation: -100, temperature: 0, tint: 0, highlights: 10, shadows: -18 },
  "Cinestill 800T": { exposure: -6, contrast: 20, saturation: 16, temperature: -24, tint: -6, highlights: 18, shadows: -10 },
  "Teal Cinema II": { exposure: 0, contrast: 26, saturation: 12, temperature: -16, tint: -18, highlights: 8, shadows: -14 },
  "Warm Documentary": { exposure: 3, contrast: 8, saturation: -6, temperature: 16, tint: 2, highlights: -8, shadows: 12 },
  "Broadcast Newsroom": { exposure: 8, contrast: 14, saturation: 8, temperature: -6, tint: 0, highlights: 6, shadows: 6 },
  "High-Key Commercial": { exposure: 16, contrast: 8, saturation: 10, temperature: 6, tint: 2, highlights: 14, shadows: 20 },
  "Muted Sage": { exposure: -2, contrast: 4, saturation: -24, temperature: -6, tint: -14, highlights: -10, shadows: 12 },
  "Deep Espresso": { exposure: -10, contrast: 20, saturation: -16, temperature: 20, tint: 4, highlights: -12, shadows: -16 }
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
    case "flash-out":
      return p > 0.82 ? 2.8 : 1.0;
    case "velocity":
      // Signature DRIX edit velocity ramp: snappy beat burst -> silky 0.4x slow-mo -> beat burst
      return p < 0.14 ? 3.2 : p < 0.52 ? 0.42 : p < 0.66 ? 2.6 : p < 0.88 ? 0.48 : 2.8;
    case "slow-mo-smooth":
      return p < 0.15 ? 1.0 - p * 3.5 : p > 0.85 ? 0.475 + (p - 0.85) * 3.5 : 0.475;
    default:
      return 1.0;
  }
}

export function buildVideoFilterCss(grade: ClipColorGrade, effects?: ClipEffects): string {
  const intensity = Math.max(0, Math.min(1, (effects?.filterIntensity ?? 100) / 100));
  const skinSoft = effects?.skinSmooth ? Math.max(0, Math.min(1, effects.skinSmooth / 100)) : 0;
  const clarity = effects?.clarity ? Math.max(0, Math.min(1, effects.clarity / 100)) : 0;
  const fade = effects?.fade ? Math.max(0, Math.min(1, effects.fade / 100)) : 0;
  const glowBoost = effects?.glow ? effects.glow * 0.0025 : 0;
  const brightness = Math.max(
    0.2,
    1 + ((grade.exposure / 100 + grade.highlights * 0.0015 + grade.shadows * 0.0015) * intensity) + glowBoost + skinSoft * 0.06 + fade * 0.08
  );
  const contrast = Math.max(
    0.2,
    1 + (grade.contrast / 100) * intensity + (effects?.glow ? effects.glow * 0.0015 : 0) - skinSoft * 0.08 + clarity * 0.22 - fade * 0.2
  );
  const saturate = Math.max(
    0,
    1 + (grade.saturation / 100) * intensity + (effects?.chromatic ? effects.chromatic * 0.004 : 0) + skinSoft * 0.05 + clarity * 0.1 - fade * 0.18
  );
  const sepia = grade.temperature > 0 ? Math.min(0.45, (grade.temperature / 100) * 0.4 * intensity) : 0;
  const hueRotate = ((grade.temperature < 0 ? grade.temperature * 0.25 : 0) + grade.tint * 0.35) * intensity;
  const blurPx = (effects?.blur ? Math.max(0, effects.blur) : 0) + skinSoft * 0.55;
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
