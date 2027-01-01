/**
 * DRIX STUDIO — DRIX Pro Video Editing Engine
 * Powers 31 transitions, 26 In/Out/Combo clip animations, 24 video effects,
 * 20 color filters, 8 interactive masks, 10 viral karaoke caption presets,
 * 36 creator stickers, 12 real synthesized SFX WAVs, 9 voice effects,
 * and real client-side Auto tools (Auto Beat Sync, Auto Color, Auto Reframe,
 * Auto Viral Caption Chunker, Auto Velocity).
 */

import type {
  BlendMode,
  CameraTrackPoint,
  CaptionCue,
  CaptionWordTiming,
  ClipAnimation,
  ClipAnimationCombo,
  ClipAnimationIn,
  ClipAnimationOut,
  ClipCameraTrack,
  ClipColorGrade,
  ClipCrop,
  ClipEffectMotion,
  ClipEffects,
  ClipKeyframes,
  ClipMask,
  ClipStabilization,
  ClipTransform,
  KeyframeEasing,
  KeyframePoint,
  MaskShapeKind,
  SpeedCurvePreset,
  StabilizationSample,
  StabilizationStrength,
  StickerIconKind,
  StickerLayer,
  TransitionKind,
  VoiceEffectPreset
} from "./types";
import { buildSyntheticReverbImpulse, type RoomReverbPreset } from "./drix-pro-vfx";

// ── 1. 31 CATEGORIZED DRIX TRANSITIONS ───────────────────────────────────
export type TransitionCategory =
  | "Basic"
  | "Camera"
  | "Slide & Wipe"
  | "Glitch & Blur"
  | "Mask & Shape";

export type DrixTransitionDef = {
  id: TransitionKind;
  label: string;
  short: string;
  category: TransitionCategory;
  desc: string;
};

export const DRIX_TRANSITIONS: DrixTransitionDef[] = [
  // Basic / Light
  { id: "none", label: "None (Cut)", short: "CUT", category: "Basic", desc: "Instant hard edit" },
  { id: "cross-dissolve", label: "Mix Dissolve", short: "MIX", category: "Basic", desc: "Smooth frame crossfade" },
  { id: "dip-to-black", label: "Black Fade", short: "BLK", category: "Basic", desc: "Editorial fade through black" },
  { id: "dip-to-white", label: "White Flash", short: "WHT", category: "Basic", desc: "Punchy white flash cut" },
  { id: "burn-flash", label: "Light Leak Flash", short: "LEAK", category: "Basic", desc: "Warm golden exposure flash" },
  { id: "film-burn", label: "Film Burn", short: "BURN", category: "Basic", desc: "35mm orange/amber light burn" },

  // Camera / Motion
  { id: "zoom-in", label: "Pull In", short: "Z-IN", category: "Camera", desc: "Fast dynamic punch-in zoom" },
  { id: "zoom-out", label: "Pull Out", short: "Z-OUT", category: "Camera", desc: "Dramatic zoom-out reveal" },
  { id: "whip-pan-left", label: "Whip Pan Left", short: "WHP-L", category: "Camera", desc: "High-speed swish pan left + blur" },
  { id: "whip-pan-right", label: "Whip Pan Right", short: "WHP-R", category: "Camera", desc: "High-speed swish pan right + blur" },
  { id: "whip-pan-up", label: "Whip Up", short: "WHP-U", category: "Camera", desc: "Vertical speed-whip upwards" },
  { id: "whip-pan-down", label: "Whip Down", short: "WHP-D", category: "Camera", desc: "Vertical speed-whip drop" },
  { id: "spin-cw", label: "Spin CW", short: "SPIN+", category: "Camera", desc: "Clockwise rotational whip entry" },
  { id: "spin-ccw", label: "Spin CCW", short: "SPIN-", category: "Camera", desc: "Counter-clockwise spin reveal" },
  { id: "camera-shake", label: "Shake Impact", short: "SHK", category: "Camera", desc: "Bass-hit kinetic camera jolt" },

  // Slide & Wipe
  { id: "slide-left", label: "Slide Left", short: "SLD-L", category: "Slide & Wipe", desc: "Clean slide entry from right" },
  { id: "slide-right", label: "Slide Right", short: "SLD-R", category: "Slide & Wipe", desc: "Clean slide entry from left" },
  { id: "slide-up", label: "Slide Up", short: "SLD-U", category: "Slide & Wipe", desc: "Slide upward into frame" },
  { id: "slide-down", label: "Slide Down", short: "SLD-D", category: "Slide & Wipe", desc: "Slide downward into frame" },
  { id: "wipe-left", label: "Linear Wipe L", short: "WIP-L", category: "Slide & Wipe", desc: "Razor edge reveal left-to-right" },
  { id: "wipe-right", label: "Linear Wipe R", short: "WIP-R", category: "Slide & Wipe", desc: "Razor edge reveal right-to-left" },
  { id: "split-horizontal", label: "Split Open", short: "SPL-H", category: "Slide & Wipe", desc: "Center horizontal curtain reveal" },
  { id: "split-vertical", label: "Curtain Split", short: "SPL-V", category: "Slide & Wipe", desc: "Vertical twin-door reveal" },

  // Glitch & Blur
  { id: "glitch-rgb", label: "RGB Glitch", short: "GLCH", category: "Glitch & Blur", desc: "Chromatic RGB split impact" },
  { id: "glitch-slice", label: "Digital Slice", short: "SLCE", category: "Glitch & Blur", desc: "Jittered cyberpunk slice entry" },
  { id: "blur-dissolve", label: "Blur Dissolve", short: "BLUR", category: "Glitch & Blur", desc: "Defocus rack-focus transition" },
  { id: "radial-blur", label: "Zoom Blur", short: "ZBLR", category: "Glitch & Blur", desc: "Hyper-zoom speed blur snap" },
  { id: "pixelate-pop", label: "Flash Pop", short: "POP", category: "Glitch & Blur", desc: "Strobe contrast pop entry" },

  // Mask & Shape
  { id: "circle-iris", label: "Circle Iris", short: "IRIS", category: "Mask & Shape", desc: "Circular lens iris reveal" },
  { id: "diamond-wipe", label: "Diamond Reveal", short: "DMND", category: "Mask & Shape", desc: "Expanding diamond geometric wipe" },
  { id: "clock-wipe", label: "Spotlight Wipe", short: "SPOT", category: "Mask & Shape", desc: "Diagonal corner sweep reveal" }
];

export type TransitionFrameState = {
  translateXPct: number;
  translateYPct: number;
  scale: number;
  rotateDeg: number;
  opacity: number;
  blurPx: number;
  flashColor: string | null;
  flashAlpha: number;
  glitchPx: number;
  clipPathCss: string | null;
  /** Normalized progress 0..1 */
  progress: number;
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = Math.max(0, Math.min(1, t));
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function evaluateTransitionState(kind: TransitionKind | undefined, rawProgress: number): TransitionFrameState {
  const p = Math.max(0, Math.min(1, rawProgress));
  const base: TransitionFrameState = {
    translateXPct: 0,
    translateYPct: 0,
    scale: 1,
    rotateDeg: 0,
    opacity: 1,
    blurPx: 0,
    flashColor: null,
    flashAlpha: 0,
    glitchPx: 0,
    clipPathCss: null,
    progress: p
  };
  if (!kind || kind === "none" || p >= 1) return base;

  const e = easeOutCubic(p);
  const inv = 1 - e;

  switch (kind) {
    case "cross-dissolve":
      return { ...base, opacity: e };
    case "dip-to-black":
      return { ...base, opacity: e, flashColor: "#000000", flashAlpha: inv * 0.85 };
    case "dip-to-white":
      return { ...base, flashColor: "#ffffff", flashAlpha: Math.pow(1 - p, 1.5) };
    case "burn-flash":
      return { ...base, scale: 1 + inv * 0.08, flashColor: "#ffcf6e", flashAlpha: Math.sin(p * Math.PI) * 0.88 };
    case "film-burn":
      return { ...base, opacity: Math.min(1, p * 1.4), flashColor: "#ff5c1a", flashAlpha: Math.sin(p * Math.PI) * 0.78 };
    case "zoom-in":
      return { ...base, scale: 0.72 + 0.28 * e, opacity: Math.min(1, p * 2.2), blurPx: inv * 6 };
    case "zoom-out":
      return { ...base, scale: 1.48 - 0.48 * e, opacity: Math.min(1, p * 2.2), blurPx: inv * 6 };
    case "whip-pan-left":
      return { ...base, translateXPct: inv * 100, blurPx: inv * 14 };
    case "whip-pan-right":
      return { ...base, translateXPct: -inv * 100, blurPx: inv * 14 };
    case "whip-pan-up":
      return { ...base, translateYPct: inv * 100, blurPx: inv * 14 };
    case "whip-pan-down":
      return { ...base, translateYPct: -inv * 100, blurPx: inv * 14 };
    case "spin-cw":
      return { ...base, rotateDeg: -inv * 90, scale: 0.65 + 0.35 * e, opacity: Math.min(1, p * 2.4), blurPx: inv * 8 };
    case "spin-ccw":
      return { ...base, rotateDeg: inv * 90, scale: 0.65 + 0.35 * e, opacity: Math.min(1, p * 2.4), blurPx: inv * 8 };
    case "camera-shake": {
      const decay = 1 - p;
      const sx = Math.sin(p * 42) * 5.5 * decay;
      const sy = Math.cos(p * 37) * 4.5 * decay;
      const rot = Math.sin(p * 29) * 3.5 * decay;
      return { ...base, translateXPct: sx, translateYPct: sy, rotateDeg: rot, scale: 1 + decay * 0.14 };
    }
    case "slide-left":
      return { ...base, translateXPct: inv * 100 };
    case "slide-right":
      return { ...base, translateXPct: -inv * 100 };
    case "slide-up":
      return { ...base, translateYPct: inv * 100 };
    case "slide-down":
      return { ...base, translateYPct: -inv * 100 };
    case "wipe-left":
      return { ...base, clipPathCss: `inset(0 ${(inv * 100).toFixed(1)}% 0 0)` };
    case "wipe-right":
      return { ...base, clipPathCss: `inset(0 0 0 ${(inv * 100).toFixed(1)}%)` };
    case "split-horizontal":
      return { ...base, clipPathCss: `inset(${(inv * 50).toFixed(1)}% 0 ${(inv * 50).toFixed(1)}% 0)` };
    case "split-vertical":
      return { ...base, clipPathCss: `inset(0 ${(inv * 50).toFixed(1)}% 0 ${(inv * 50).toFixed(1)}%)` };
    case "glitch-rgb":
      return {
        ...base,
        translateXPct: Math.sin(p * 55) * 4 * (1 - p),
        glitchPx: Math.round((1 - p) * 14),
        scale: 1 + (1 - p) * 0.06
      };
    case "glitch-slice": {
      const band = Math.sin(p * 70) * 8 * (1 - p);
      return {
        ...base,
        translateXPct: band,
        glitchPx: Math.round((1 - p) * 18),
        opacity: p < 0.18 ? 0.55 : 1
      };
    }
    case "blur-dissolve":
      return { ...base, opacity: e, blurPx: inv * 18 };
    case "radial-blur":
      return { ...base, scale: 1.38 - 0.38 * e, blurPx: inv * 16, opacity: Math.min(1, p * 2.5) };
    case "pixelate-pop":
      return {
        ...base,
        scale: 0.88 + 0.12 * easeOutBack(p),
        flashColor: "#ffffff",
        flashAlpha: p < 0.25 ? (1 - p * 4) * 0.65 : 0,
        blurPx: p < 0.35 ? (1 - p / 0.35) * 7 : 0
      };
    case "circle-iris":
      return { ...base, clipPathCss: `circle(${(e * 78).toFixed(1)}% at 50% 50%)` };
    case "diamond-wipe": {
      const d = e * 100;
      return {
        ...base,
        clipPathCss: `polygon(50% ${(50 - d).toFixed(1)}%, ${(50 + d).toFixed(1)}% 50%, 50% ${(50 + d).toFixed(1)}%, ${(50 - d).toFixed(1)}% 50%)`
      };
    }
    case "clock-wipe": {
      const sweep = e * 200;
      return {
        ...base,
        clipPathCss: `polygon(0 0, ${Math.min(100, sweep).toFixed(1)}% 0, ${Math.max(0, sweep - 100).toFixed(1)}% 100%, 0 100%)`
      };
    }
    default:
      return base;
  }
}

export type DualTransitionLayerState = {
  /** Outgoing Clip A transform/opacity/blur/split state while leaving */
  outgoing: {
    translateXPct: number;
    translateYPct: number;
    scale: number;
    rotateDeg: number;
    opacity: number;
    blurPx: number;
    clipPathCss: string | null;
    /** For split-vertical / split-horizontal: render outgoing A as twin parting doors */
    splitDoors: "none" | "vertical" | "horizontal";
    splitOpenPct: number;
  };
  /** Incoming Clip B transform/opacity/blur/clipPath state while entering */
  incoming: TransitionFrameState;
};

/**
 * Evaluates BOTH outgoing Clip A and incoming Clip B simultaneously so transitions
 * perform genuine real-life A -> B cinema compositing (never fading over black).
 */
export function evaluateDualTransitionLayers(
  kind: TransitionKind | undefined,
  rawProgress: number
): DualTransitionLayerState {
  const p = Math.max(0, Math.min(1, rawProgress));
  const incoming = evaluateTransitionState(kind, p);
  const outgoing = {
    translateXPct: 0,
    translateYPct: 0,
    scale: 1,
    rotateDeg: 0,
    opacity: p >= 1 ? 0 : 1,
    blurPx: 0,
    clipPathCss: null as string | null,
    splitDoors: "none" as "none" | "vertical" | "horizontal",
    splitOpenPct: 0
  };
  if (!kind || kind === "none" || p >= 1) {
    return { outgoing: { ...outgoing, opacity: 0 }, incoming };
  }

  const e = easeOutCubic(p);

  switch (kind) {
    case "cross-dissolve":
      outgoing.opacity = 1 - e;
      break;
    case "dip-to-black":
      outgoing.opacity = p < 0.5 ? 1 - p * 2 : 0;
      incoming.opacity = p < 0.5 ? 0 : (p - 0.5) * 2;
      incoming.flashColor = "#000000";
      incoming.flashAlpha = Math.sin(p * Math.PI) * 0.92;
      break;
    case "dip-to-white":
      outgoing.opacity = p < 0.5 ? 1 : 0;
      incoming.opacity = p < 0.5 ? 0 : 1;
      incoming.flashColor = "#ffffff";
      incoming.flashAlpha = Math.sin(p * Math.PI);
      break;
    case "burn-flash":
      outgoing.opacity = p < 0.52 ? 1 : Math.max(0, 1 - (p - 0.52) * 3);
      outgoing.scale = 1 + e * 0.08;
      incoming.opacity = p < 0.42 ? 0 : Math.min(1, (p - 0.42) * 2.2);
      incoming.flashColor = "#ffcf6e";
      incoming.flashAlpha = Math.sin(p * Math.PI) * 0.92;
      break;
    case "film-burn":
      outgoing.opacity = Math.max(0, 1 - e * 1.15);
      incoming.opacity = Math.min(1, e * 1.25);
      incoming.flashColor = "#ff5c1a";
      incoming.flashAlpha = Math.sin(p * Math.PI) * 0.85;
      break;
    case "zoom-in":
      outgoing.scale = 1 + e * 0.45;
      outgoing.opacity = 1 - e;
      outgoing.blurPx = e * 8;
      break;
    case "zoom-out":
      outgoing.scale = 1 - e * 0.28;
      outgoing.opacity = 1 - e;
      outgoing.blurPx = e * 6;
      break;
    case "whip-pan-left":
      outgoing.translateXPct = -e * 100;
      outgoing.blurPx = Math.sin(p * Math.PI) * 14;
      break;
    case "whip-pan-right":
      outgoing.translateXPct = e * 100;
      outgoing.blurPx = Math.sin(p * Math.PI) * 14;
      break;
    case "whip-pan-up":
      outgoing.translateYPct = -e * 100;
      outgoing.blurPx = Math.sin(p * Math.PI) * 14;
      break;
    case "whip-pan-down":
      outgoing.translateYPct = e * 100;
      outgoing.blurPx = Math.sin(p * Math.PI) * 14;
      break;
    case "spin-cw":
      outgoing.rotateDeg = e * 90;
      outgoing.scale = 1 + e * 0.3;
      outgoing.opacity = 1 - e;
      outgoing.blurPx = e * 8;
      break;
    case "spin-ccw":
      outgoing.rotateDeg = -e * 90;
      outgoing.scale = 1 + e * 0.3;
      outgoing.opacity = 1 - e;
      outgoing.blurPx = e * 8;
      break;
    case "camera-shake":
      outgoing.opacity = p < 0.35 ? 1 - p / 0.35 : 0;
      outgoing.translateXPct = -incoming.translateXPct * 0.8;
      outgoing.translateYPct = -incoming.translateYPct * 0.8;
      break;
    case "slide-left":
      outgoing.translateXPct = -e * 100;
      break;
    case "slide-right":
      outgoing.translateXPct = e * 100;
      break;
    case "slide-up":
      outgoing.translateYPct = -e * 100;
      break;
    case "slide-down":
      outgoing.translateYPct = e * 100;
      break;
    case "split-vertical":
      outgoing.splitDoors = "vertical";
      outgoing.splitOpenPct = e * 50;
      incoming.clipPathCss = null;
      incoming.scale = 1.04 - 0.04 * e;
      break;
    case "split-horizontal":
      outgoing.splitDoors = "horizontal";
      outgoing.splitOpenPct = e * 50;
      incoming.clipPathCss = null;
      incoming.scale = 1.04 - 0.04 * e;
      break;
    case "blur-dissolve":
      outgoing.opacity = 1 - e;
      outgoing.blurPx = e * 18;
      break;
    case "radial-blur":
      outgoing.scale = 1 + e * 0.42;
      outgoing.blurPx = e * 16;
      outgoing.opacity = 1 - e;
      break;
    case "glitch-rgb":
    case "glitch-slice":
      outgoing.opacity = p < 0.45 ? 1 - p * 1.4 : 0;
      outgoing.translateXPct = -incoming.translateXPct;
      break;
    case "pixelate-pop":
      outgoing.opacity = p < 0.25 ? 1 - p * 4 : 0;
      outgoing.scale = 1 + p * 0.2;
      break;
    // Wipe & shape masks keep outgoing Clip A crisp underneath while incoming Clip B reveals on top!
    case "wipe-left":
    case "wipe-right":
    case "circle-iris":
    case "diamond-wipe":
    case "clock-wipe":
    default:
      outgoing.opacity = 1;
      break;
  }

  return { outgoing, incoming };
}

export type MonitorStageGeometry = {
  width: number;
  height: number;
  aspectNumeric: number;
};

/**
 * Computes exact pixel dimensions for the Program Monitor stage so it always occupies
 * 100% of the mathematically maximum area inside its container for any aspect ratio or Full Stage mode.
 */
export function computeMonitorStageSize(
  containerWidth: number,
  containerHeight: number,
  aspectRatio: "16:9" | "9:16" | "4:5" | "1:1",
  stageMode: "fit" | "full"
): MonitorStageGeometry {
  const cw = Math.max(120, Math.floor(containerWidth));
  const ch = Math.max(80, Math.floor(containerHeight));
  const targetRatio =
    aspectRatio === "16:9"
      ? 16 / 9
      : aspectRatio === "9:16"
        ? 9 / 16
        : aspectRatio === "4:5"
          ? 4 / 5
          : 1;

  if (stageMode === "full") {
    return { width: cw, height: ch, aspectNumeric: Number((cw / ch).toFixed(4)) };
  }

  const containerRatio = cw / ch;
  if (containerRatio >= targetRatio) {
    const height = ch;
    const width = Math.max(1, Math.min(cw, Math.round(height * targetRatio)));
    return { width, height, aspectNumeric: targetRatio };
  }
  const width = cw;
  const height = Math.max(1, Math.min(ch, Math.round(width / targetRatio)));
  return { width, height, aspectNumeric: targetRatio };
}

/**
 * Encodes mono Float32 PCM samples into a compact 16-bit PCM RIFF/WAVE buffer (default 16 kHz)
 * so giant 1080p/4K videos shrink to ~32 KB/sec for instant, reliable Speech-to-Text uploads.
 */
export function encodeMonoPcm16Wav(samples: Float32Array, sampleRate = 16000): Uint8Array {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

/**
 * Selects an optimal mono PCM sample rate so extracted speech WAV stays under ~7.6 MB
 * (well below Next.js middleware and Whisper limits) while maximizing speech clarity.
 */
export function computeSpeechWavSampleRate(durationSec: number): 16000 | 8000 {
  return durationSec > 235 ? 8000 : 16000;
}

// ── 2. 26 CLIP ANIMATIONS (IN / OUT / COMBO) ───────────────────────────────
export const DRIX_ANIMATIONS_IN: Array<{ id: ClipAnimationIn; label: string }> = [
  { id: "none", label: "None" },
  { id: "fade-in", label: "Fade In" },
  { id: "zoom-in", label: "Zoom In" },
  { id: "zoom-out", label: "Zoom Out" },
  { id: "slide-left", label: "Slide Left" },
  { id: "slide-right", label: "Slide Right" },
  { id: "slide-up", label: "Slide Up" },
  { id: "slide-down", label: "Slide Down" },
  { id: "swing-in", label: "Swing In" },
  { id: "bounce-in", label: "Bounce Pop" },
  { id: "spin-in", label: "Spin In" }
];

export const DRIX_ANIMATIONS_OUT: Array<{ id: ClipAnimationOut; label: string }> = [
  { id: "none", label: "None" },
  { id: "fade-out", label: "Fade Out" },
  { id: "zoom-out", label: "Zoom Out" },
  { id: "slide-left", label: "Slide Left" },
  { id: "slide-right", label: "Slide Right" },
  { id: "slide-up", label: "Slide Up" },
  { id: "slide-down", label: "Slide Down" },
  { id: "spin-out", label: "Spin Out" }
];

export const DRIX_ANIMATIONS_COMBO: Array<{ id: ClipAnimationCombo; label: string }> = [
  { id: "none", label: "None" },
  { id: "pendulum", label: "Pendulum" },
  { id: "wobble", label: "Wobble Beat" },
  { id: "pulse-beat", label: "Pulse Beat" },
  { id: "bounce-loop", label: "Bounce Loop" },
  { id: "zoom-pulse", label: "Zoom Breathe" },
  { id: "float-drift", label: "Float Drift" }
];

export type ClipAnimationState = {
  translateXPct: number;
  translateYPct: number;
  scale: number;
  rotateDeg: number;
  opacity: number;
};

export function evaluateClipAnimationState(
  anim: ClipAnimation | undefined,
  elapsedSec: number,
  clipDurationSec: number
): ClipAnimationState {
  const out: ClipAnimationState = { translateXPct: 0, translateYPct: 0, scale: 1, rotateDeg: 0, opacity: 1 };
  if (!anim) return out;
  const dur = Math.max(0.1, clipDurationSec);
  const t = Math.max(0, Math.min(dur, elapsedSec));

  // In animation
  if (anim.in && anim.in !== "none") {
    const inDur = Math.max(0.15, Math.min(dur, anim.inDuration || 0.5));
    if (t < inDur) {
      const p = t / inDur;
      const e = easeOutCubic(p);
      const inv = 1 - e;
      switch (anim.in) {
        case "fade-in":
          out.opacity *= e;
          break;
        case "zoom-in":
          out.scale *= 0.65 + 0.35 * e;
          out.opacity *= Math.min(1, p * 2);
          break;
        case "zoom-out":
          out.scale *= 1.35 - 0.35 * e;
          out.opacity *= Math.min(1, p * 2);
          break;
        case "slide-left":
          out.translateXPct += inv * 85;
          break;
        case "slide-right":
          out.translateXPct -= inv * 85;
          break;
        case "slide-up":
          out.translateYPct += inv * 85;
          break;
        case "slide-down":
          out.translateYPct -= inv * 85;
          break;
        case "swing-in":
          out.rotateDeg += Math.sin((1 - p) * Math.PI * 1.5) * 18 * (1 - p);
          out.scale *= 0.85 + 0.15 * e;
          break;
        case "bounce-in":
          out.scale *= easeOutBack(p);
          break;
        case "spin-in":
          out.rotateDeg -= inv * 180;
          out.scale *= 0.5 + 0.5 * e;
          out.opacity *= Math.min(1, p * 2);
          break;
      }
    }
  }

  // Out animation
  if (anim.out && anim.out !== "none") {
    const outDur = Math.max(0.15, Math.min(dur, anim.outDuration || 0.5));
    const rem = dur - t;
    if (rem < outDur) {
      const p = 1 - rem / outDur; // 0 -> 1 leaving
      const e = easeOutCubic(p);
      switch (anim.out) {
        case "fade-out":
          out.opacity *= 1 - e;
          break;
        case "zoom-out":
          out.scale *= 1 - 0.38 * e;
          out.opacity *= 1 - e;
          break;
        case "slide-left":
          out.translateXPct -= e * 100;
          break;
        case "slide-right":
          out.translateXPct += e * 100;
          break;
        case "slide-up":
          out.translateYPct -= e * 100;
          break;
        case "slide-down":
          out.translateYPct += e * 100;
          break;
        case "spin-out":
          out.rotateDeg += e * 180;
          out.scale *= 1 - 0.5 * e;
          out.opacity *= 1 - e;
          break;
      }
    }
  }

  // Combo continuous animation
  if (anim.combo && anim.combo !== "none") {
    switch (anim.combo) {
      case "pendulum":
        out.rotateDeg += Math.sin(t * 3.4) * 5.5;
        break;
      case "wobble":
        out.rotateDeg += Math.sin(t * 7.5) * 3.2;
        out.translateXPct += Math.cos(t * 7.5) * 1.4;
        break;
      case "pulse-beat":
        out.scale *= 1 + Math.pow(Math.abs(Math.sin(t * Math.PI * 2)), 4) * 0.08;
        break;
      case "bounce-loop":
        out.translateYPct -= Math.abs(Math.sin(t * Math.PI * 2.2)) * 4.5;
        break;
      case "zoom-pulse":
        out.scale *= 1.04 + Math.sin(t * 2.2) * 0.05;
        break;
      case "float-drift":
        out.translateXPct += Math.sin(t * 1.3) * 2.2;
        out.translateYPct += Math.cos(t * 1.7) * 2.2;
        break;
    }
  }

  return out;
}

// ── 3. 24 PRO OPTICAL & CAMERA EFFECTS + LIVE EFFECT MOTION ───────────────
export type DRIXEffectPreset = {
  name: string;
  tag: "Reset" | "Optical" | "Film" | "Signal" | "Lens" | "Cinema" | "Portrait";
  effects: ClipEffects;
};

export const DRIX_VIDEO_EFFECTS: DRIXEffectPreset[] = [
  { name: "Clear / Bypass", tag: "Reset", effects: { vignette: 0, blur: 0, grain: 0, glow: 0, chromatic: 0, skinSmooth: 0, clarity: 0, fade: 0, filterIntensity: 100, motion: "none", preset: "None" } },
  { name: "Black Pro-Mist 1/4", tag: "Optical", effects: { vignette: 16, blur: 0.3, grain: 8, glow: 46, chromatic: 6, skinSmooth: 12, clarity: 0, fade: 8, filterIntensity: 100, motion: "none", preset: "Black Pro-Mist 1/4" } },
  { name: "Handheld Camera", tag: "Optical", effects: { vignette: 14, blur: 0, grain: 10, glow: 8, chromatic: 8, motion: "shake", preset: "Handheld Camera" } },
  { name: "Shutter Strobe", tag: "Optical", effects: { vignette: 18, blur: 0, grain: 10, glow: 34, chromatic: 14, motion: "strobe", preset: "Shutter Strobe" } },
  { name: "Rhythmic Pulse", tag: "Optical", effects: { vignette: 26, blur: 0, grain: 8, glow: 22, chromatic: 8, motion: "heartbeat", preset: "Rhythmic Pulse" } },
  { name: "Symmetry Split", tag: "Optical", effects: { vignette: 10, blur: 0, grain: 0, glow: 12, chromatic: 16, motion: "mirror-split", preset: "Symmetry Split" } },
  { name: "16mm Archival Film", tag: "Film", effects: { vignette: 42, blur: 0.3, grain: 64, glow: 18, chromatic: 28, fade: 18, motion: "vhs-scan", preset: "16mm Archival Film" } },
  { name: "VHS Tape 1994", tag: "Film", effects: { vignette: 48, blur: 0.6, grain: 82, glow: 18, chromatic: 56, fade: 22, motion: "vhs-scan", preset: "VHS Tape 1994" } },
  { name: "DV Camcorder", tag: "Film", effects: { vignette: 36, blur: 0.4, grain: 56, glow: 14, chromatic: 38, motion: "vhs-scan", preset: "DV Camcorder" } },
  { name: "Warm Stock Print", tag: "Film", effects: { vignette: 32, blur: 0.2, grain: 40, glow: 28, chromatic: 6, fade: 14, motion: "none", preset: "Warm Stock Print" } },
  { name: "Signal Drop Glitch", tag: "Signal", effects: { vignette: 24, blur: 0, grain: 22, glow: 28, chromatic: 74, motion: "glitch-jitter", preset: "Signal Drop Glitch" } },
  { name: "Chromatic Shake", tag: "Signal", effects: { vignette: 22, blur: 0.2, grain: 16, glow: 20, chromatic: 66, motion: "shake", preset: "Chromatic Shake" } },
  { name: "Anamorphic Fringe", tag: "Signal", effects: { vignette: 14, blur: 0, grain: 0, glow: 24, chromatic: 62, motion: "none", preset: "Anamorphic Fringe" } },
  { name: "Broadcast Sharpness", tag: "Signal", effects: { vignette: 12, blur: 0, grain: 6, glow: 8, chromatic: 0, clarity: 42, motion: "none", preset: "Broadcast Sharpness" } },
  { name: "Shallow Depth Blur", tag: "Lens", effects: { vignette: 24, blur: 2.8, grain: 10, glow: 34, chromatic: 0, motion: "none", preset: "Shallow Depth Blur" } },
  { name: "Anamorphic Bloom", tag: "Lens", effects: { vignette: 40, blur: 1.2, grain: 6, glow: 56, chromatic: 6, motion: "none", preset: "Anamorphic Bloom" } },
  { name: "Tilt-Shift Miniature", tag: "Lens", effects: { vignette: 36, blur: 1.2, grain: 0, glow: 16, chromatic: 12, motion: "none", preset: "Tilt-Shift Miniature" } },
  { name: "Wide Lens Vignette", tag: "Lens", effects: { vignette: 76, blur: 0.3, grain: 12, glow: 18, chromatic: 22, motion: "none", preset: "Wide Lens Vignette" } },
  { name: "Cinema Vignette", tag: "Cinema", effects: { vignette: 58, blur: 0, grain: 24, glow: 12, chromatic: 0, motion: "none", preset: "Cinema Vignette" } },
  { name: "35mm Halation", tag: "Cinema", effects: { vignette: 36, blur: 0.2, grain: 32, glow: 68, chromatic: 16, motion: "none", preset: "35mm Halation" } },
  { name: "Noir 35mm", tag: "Cinema", effects: { vignette: 66, blur: 0, grain: 54, glow: 8, chromatic: 0, clarity: 24, motion: "none", preset: "Noir 35mm" } },
  { name: "Cool Tungsten Matte", tag: "Cinema", effects: { vignette: 48, blur: 0.1, grain: 24, glow: 12, chromatic: 12, fade: 26, motion: "none", preset: "Cool Tungsten Matte" } },
  { name: "Portrait Soft Key", tag: "Portrait", effects: { vignette: 16, blur: 0, grain: 0, glow: 32, chromatic: 0, skinSmooth: 50, motion: "none", preset: "Portrait Soft Key" } },
  { name: "Studio Diffusion", tag: "Portrait", effects: { vignette: 12, blur: 0, grain: 0, glow: 46, chromatic: 0, skinSmooth: 74, motion: "none", preset: "Studio Diffusion" } }
];

export function evaluateEffectMotion(
  motion: ClipEffectMotion | undefined,
  timeSec: number
): { dxPct: number; dyPct: number; rotDeg: number; scale: number; flashAlpha: number } {
  if (!motion || motion === "none") return { dxPct: 0, dyPct: 0, rotDeg: 0, scale: 1, flashAlpha: 0 };
  switch (motion) {
    case "shake":
      return {
        dxPct: Math.sin(timeSec * 28) * 1.4,
        dyPct: Math.cos(timeSec * 33) * 1.1,
        rotDeg: Math.sin(timeSec * 22) * 0.9,
        scale: 1.04,
        flashAlpha: 0
      };
    case "strobe":
      return {
        dxPct: 0,
        dyPct: 0,
        rotDeg: 0,
        scale: 1,
        flashAlpha: Math.sin(timeSec * Math.PI * 10) > 0.72 ? 0.34 : 0
      };
    case "heartbeat": {
      const beat = Math.pow(Math.max(0, Math.sin(timeSec * Math.PI * 2.2)), 6);
      return { dxPct: 0, dyPct: 0, rotDeg: 0, scale: 1 + beat * 0.09, flashAlpha: beat * 0.08 };
    }
    case "glitch-jitter": {
      const hit = Math.sin(timeSec * 19) > 0.78 ? 1 : 0;
      return {
        dxPct: hit * Math.sin(timeSec * 97) * 2.8,
        dyPct: hit * Math.cos(timeSec * 83) * 0.8,
        rotDeg: 0,
        scale: 1 + hit * 0.02,
        flashAlpha: 0
      };
    }
    default:
      return { dxPct: 0, dyPct: 0, rotDeg: 0, scale: 1, flashAlpha: 0 };
  }
}

// ── 4. 20 DRIX FILTERS CATALOG ───────────────────────────────────────────
export type DRIXFilterDef = {
  name: string;
  category: "Neutral" | "Cinema" | "Portrait" | "Vintage" | "Vivid" | "Moody" | "B&W";
  swatch: string;
};

export const DRIX_FILTERS: DRIXFilterDef[] = [
  { name: "Rec.709 Neutral", category: "Neutral", swatch: "#6b7280" },
  { name: "Broadcast Crisp", category: "Neutral", swatch: "#60a5fa" },
  { name: "Cinema Warm", category: "Cinema", swatch: "#d97706" },
  { name: "Teal & Orange", category: "Cinema", swatch: "#0d9488" },
  { name: "Bleach Bypass", category: "Cinema", swatch: "#94a3b8" },
  { name: "Desert Sand", category: "Cinema", swatch: "#c2955d" },
  { name: "Kodak Portra", category: "Portrait", swatch: "#c8956c" },
  { name: "Warm Ivory", category: "Portrait", swatch: "#d6c5b3" },
  { name: "Paris Cream", category: "Portrait", swatch: "#e2d4be" },
  { name: "Golden Hour", category: "Portrait", swatch: "#d97706" },
  { name: "Documentary Matte", category: "Vintage", swatch: "#8b7d6b" },
  { name: "Vintage 1978", category: "Vintage", swatch: "#a16207" },
  { name: "Fuji Velvia", category: "Vivid", swatch: "#15803d" },
  { name: "Studio Cobalt", category: "Vivid", swatch: "#2563eb" },
  { name: "Amber Dusk", category: "Vivid", swatch: "#c2410c" },
  { name: "Emerald Forest", category: "Vivid", swatch: "#059669" },
  { name: "Moody Dark", category: "Moody", swatch: "#334155" },
  { name: "Tokyo Night", category: "Moody", swatch: "#3b82f6" },
  { name: "Studio Monochrome", category: "B&W", swatch: "#52525b" },
  { name: "Silver Gelatin", category: "B&W", swatch: "#d4d4d8" },
  { name: "Kodak 2383 Print", category: "Cinema", swatch: "#b45309" },
  { name: "ARRI LogC to 709", category: "Cinema", swatch: "#475569" },
  { name: "Sony S-Log3 Cinema", category: "Cinema", swatch: "#334155" },
  { name: "Fuji Eterna 250D", category: "Vintage", swatch: "#64748b" },
  { name: "Ilford HP5 Noir", category: "B&W", swatch: "#27272a" },
  { name: "Cinestill 800T", category: "Moody", swatch: "#1d4ed8" },
  { name: "Teal Cinema II", category: "Cinema", swatch: "#0f766e" },
  { name: "Warm Documentary", category: "Cinema", swatch: "#92400e" },
  { name: "Broadcast Newsroom", category: "Neutral", swatch: "#2563eb" },
  { name: "High-Key Commercial", category: "Portrait", swatch: "#e2e8f0" },
  { name: "Muted Sage", category: "Moody", swatch: "#4d7c0f" },
  { name: "Deep Espresso", category: "Moody", swatch: "#451a03" }
];

export const DRIX_SPEED_CURVES: Array<{ id: SpeedCurvePreset; label: string; badge: string }> = [
  { id: "normal", label: "Constant", badge: "1.0×" },
  { id: "velocity", label: "Velocity", badge: "DRIX Ramp" },
  { id: "montage", label: "Montage", badge: "Fast-Slow-Fast" },
  { id: "hero", label: "Hero Moment", badge: "Slow Drop" },
  { id: "bullet", label: "Bullet Time", badge: "Ultra Ramp" },
  { id: "jump-cut", label: "Jump Beat", badge: "Pulse" },
  { id: "flash-in", label: "Flash In", badge: "Snap In" },
  { id: "flash-out", label: "Flash Out", badge: "Snap Out" },
  { id: "slow-mo-smooth", label: "Smooth Slow-Mo", badge: "0.48×" }
];

export const DRIX_BLEND_MODES: Array<{ id: BlendMode; label: string }> = [
  { id: "normal", label: "Normal" },
  { id: "screen", label: "Screen" },
  { id: "multiply", label: "Multiply" },
  { id: "overlay", label: "Overlay" },
  { id: "lighten", label: "Lighten" },
  { id: "darken", label: "Darken" },
  { id: "hard-light", label: "Hard Light" },
  { id: "difference", label: "Difference" }
];

// ── 5. 8 DRIX VIDEO MASKS ────────────────────────────────────────────────
export const DRIX_MASKS: Array<{ id: MaskShapeKind; label: string }> = [
  { id: "none", label: "None" },
  { id: "split", label: "Split" },
  { id: "filmstrip", label: "Filmstrip" },
  { id: "circle", label: "Circle" },
  { id: "rectangle", label: "Rectangle" },
  { id: "heart", label: "Heart" },
  { id: "star", label: "Star" },
  { id: "diamond", label: "Diamond" }
];

export function getMaskClipPathCss(mask: ClipMask | undefined): string | undefined {
  if (!mask || mask.kind === "none") return undefined;
  const cx = Math.max(0, Math.min(100, mask.x ?? 50));
  const cy = Math.max(0, Math.min(100, mask.y ?? 50));
  const s = Math.max(10, Math.min(120, mask.scale ?? 75));
  const half = s / 2;

  switch (mask.kind) {
    case "split":
      return mask.invert
        ? `inset(${cy.toFixed(1)}% 0 0 0)`
        : `inset(0 0 ${(100 - cy).toFixed(1)}% 0)`;
    case "filmstrip": {
      const top = Math.max(0, cy - half * 0.55);
      const bottom = Math.max(0, 100 - (cy + half * 0.55));
      return `inset(${top.toFixed(1)}% 0 ${bottom.toFixed(1)}% 0)`;
    }
    case "circle":
      return `circle(${(half * 0.95).toFixed(1)}% at ${cx.toFixed(1)}% ${cy.toFixed(1)}%)`;
    case "rectangle": {
      const top = Math.max(0, cy - half * 0.75);
      const bottom = Math.max(0, 100 - (cy + half * 0.75));
      const left = Math.max(0, cx - half * 0.85);
      const right = Math.max(0, 100 - (cx + half * 0.85));
      return `inset(${top.toFixed(1)}% ${right.toFixed(1)}% ${bottom.toFixed(1)}% ${left.toFixed(1)}% round ${Math.round((mask.feather ?? 0) * 0.5)}px)`;
    }
    case "diamond":
      return `polygon(${cx}% ${Math.max(0, cy - half)}%, ${Math.min(100, cx + half)}% ${cy}%, ${cx}% ${Math.min(100, cy + half)}%, ${Math.max(0, cx - half)}% ${cy}%)`;
    case "star": {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? half : half * 0.42;
        const px = Math.max(0, Math.min(100, cx + Math.cos(angle) * r));
        const py = Math.max(0, Math.min(100, cy + Math.sin(angle) * r));
        pts.push(`${px.toFixed(1)}% ${py.toFixed(1)}%`);
      }
      return `polygon(${pts.join(", ")})`;
    }
    case "heart": {
      const pts: string[] = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(a), 3);
        const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        const px = Math.max(0, Math.min(100, cx + (hx / 18) * half));
        const py = Math.max(0, Math.min(100, cy + (hy / 18) * half));
        pts.push(`${px.toFixed(1)}% ${py.toFixed(1)}%`);
      }
      return `polygon(${pts.join(", ")})`;
    }
    case "pen": {
      const pts = mask.customPoints;
      if (!pts || pts.length < 3) return undefined;
      return `polygon(${pts.map(p => `${p.x.toFixed(1)}% ${p.y.toFixed(1)}%`).join(", ")})`;
    }
    default:
      return undefined;
  }
}

export function applyCanvasMaskPath(
  ctx: CanvasRenderingContext2D,
  mask: ClipMask | undefined,
  width: number,
  height: number
): boolean {
  if (!mask || mask.kind === "none") return false;
  const cx = ((mask.x ?? 50) / 100) * width;
  const cy = ((mask.y ?? 50) / 100) * height;
  const r = (Math.min(width, height) * (mask.scale ?? 75)) / 200;

  ctx.beginPath();
  if (mask.invert) {
    ctx.rect(0, 0, width, height);
  }
  switch (mask.kind) {
    case "split":
      if (mask.invert) ctx.rect(0, cy, width, height - cy);
      else ctx.rect(0, 0, width, cy);
      break;
    case "filmstrip": {
      const h = (height * (mask.scale ?? 75)) / 180;
      ctx.rect(0, cy - h, width, h * 2);
      break;
    }
    case "circle":
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      break;
    case "rectangle": {
      const rw = (width * (mask.scale ?? 75)) / 115;
      const rh = (height * (mask.scale ?? 75)) / 130;
      ctx.rect(cx - rw / 2, cy - rh / 2, rw, rh);
      break;
    }
    case "diamond":
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      break;
    case "star":
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? r : r * 0.42;
        const x = cx + Math.cos(angle) * rad;
        const y = cy + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    case "heart":
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(a), 3);
        const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        const x = cx + (hx / 17) * r;
        const y = cy + (hy / 17) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    case "pen": {
      const pts = mask.customPoints;
      if (!pts || pts.length < 3) return false;
      for (let i = 0; i < pts.length; i++) {
        const px = (pts[i].x / 100) * width;
        const py = (pts[i].y / 100) * height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    default:
      return false;
  }
  ctx.clip(mask.invert ? "evenodd" : "nonzero");
  return true;
}

// ── 6. 204 ART-DIRECTED MULTI-FORMAT DRIX CAPTION TEMPLATES + WORD SYNC ────
export {
  DRIX_CAPTION_ART_EFFECTS,
  DRIX_CAPTION_CATEGORIES,
  DRIX_CAPTION_LAYOUTS,
  DRIX_CAPTION_MOTIONS,
  DRIX_CAPTION_STYLES,
  getCaptionStyleDef,
  type CaptionArtEffect,
  type CaptionHighlightMode,
  type CaptionLayoutMode,
  type CaptionTemplateCategory,
  type CaptionWordMotion,
  type DrixCaptionStyleDef
} from "./drix-caption-templates";

/**
 * Estimates syllable/character-weighted word timings when a cue does not yet
 * carry speech-recognition word timestamps (e.g. manually typed or legacy cues).
 */
export function estimateCaptionWordTimings(
  text: string,
  start: number,
  end: number
): CaptionWordTiming[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const safeStart = Math.max(0, Number.isFinite(start) ? start : 0);
  const totalDur = Math.max(0.12, (Number.isFinite(end) ? end : safeStart + 1) - safeStart);
  const weights = tokens.map(t => {
    const letters = t.replace(/[^a-zA-Z0-9\u00C0-\u024F]/g, "").length;
    const punctBoost = /[.!?]$/.test(t) ? 2.4 : /[,;:]$/.test(t) ? 1.2 : 0;
    return Math.max(2, letters) + punctBoost;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || tokens.length;
  let cursor = safeStart;
  return tokens.map((word, idx) => {
    const dur = (weights[idx] / totalWeight) * totalDur;
    const wStart = cursor;
    const wEnd = idx === tokens.length - 1 ? safeStart + totalDur : cursor + dur;
    cursor = wEnd;
    return {
      word,
      start: Number(wStart.toFixed(3)),
      end: Number(Math.max(wStart + 0.04, wEnd).toFixed(3))
    };
  });
}

export type CaptionActiveWordState = {
  words: string[];
  activeIndex: number;
  /** Progress 0..1 through the active spoken word (powers karaoke sweeps & pop springs). */
  wordProgress: number;
  /** Number of words already spoken (inclusive of active word). */
  spokenCount: number;
  /** True when the speaker is in a brief silence gap between words. */
  inGap: boolean;
};

/**
 * Resolves exact word-level speech synchronization at `currentSec`.
 * Uses real ASR per-word timestamps (`cue.words`) when present; falls back to
 * character-weighted timing on manually authored cues.
 */
export function getActiveCaptionWordState(
  cue: CaptionCue,
  currentSec: number,
  syncOffsetMs = 0
): CaptionActiveWordState {
  const textTokens = cue.text.trim().split(/\s+/).filter(Boolean);
  if (textTokens.length === 0) {
    return { words: [], activeIndex: 0, wordProgress: 0, spokenCount: 0, inGap: false };
  }

  // Slight +18ms perceptual lead so visual word onset matches human audio perception cleanly
  const t = currentSec + (syncOffsetMs || 0) / 1000 + 0.018;

  const hasExactWords =
    Array.isArray(cue.words) &&
    cue.words.length === textTokens.length &&
    cue.words.every(w => Number.isFinite(w.start) && Number.isFinite(w.end));

  const timings = hasExactWords
    ? (cue.words as CaptionWordTiming[])
    : estimateCaptionWordTimings(cue.text, cue.start, cue.end);

  if (timings.length === 1) {
    const w = timings[0];
    const span = Math.max(0.05, w.end - w.start);
    const wordProgress = Math.max(0, Math.min(1, (t - w.start) / span));
    return {
      words: textTokens,
      activeIndex: 0,
      wordProgress,
      spokenCount: t >= w.start ? 1 : 0,
      inGap: false
    };
  }

  // Before first spoken word starts
  if (t <= timings[0].start) {
    return {
      words: textTokens,
      activeIndex: 0,
      wordProgress: 0,
      spokenCount: 1,
      inGap: t < timings[0].start - 0.12
    };
  }

  // Exact match inside a word's [start, end] interval
  for (let i = 0; i < timings.length; i++) {
    const w = timings[i];
    if (t >= w.start && t <= w.end) {
      const span = Math.max(0.04, w.end - w.start);
      const wordProgress = Math.max(0, Math.min(1, (t - w.start) / span));
      return {
        words: textTokens,
        activeIndex: i,
        wordProgress,
        spokenCount: i + 1,
        inGap: false
      };
    }
    // Check if playhead is inside a speech pause between word i and word i+1
    const next = timings[i + 1];
    if (next && t > w.end && t < next.start) {
      const gap = next.start - w.end;
      // Hold on the completed word through a pause, handing off just 25ms before next word hits
      if (next.start - t <= 0.025) {
        return {
          words: textTokens,
          activeIndex: i + 1,
          wordProgress: 0.05,
          spokenCount: i + 2,
          inGap: false
        };
      }
      return {
        words: textTokens,
        activeIndex: i,
        wordProgress: 1,
        spokenCount: i + 1,
        inGap: gap > 0.18
      };
    }
  }

  // Past the last word
  const lastIdx = timings.length - 1;
  return {
    words: textTokens,
    activeIndex: lastIdx,
    wordProgress: 1,
    spokenCount: timings.length,
    inGap: false
  };
}

export function getActiveCaptionWordIndex(
  cue: CaptionCue,
  currentSec: number,
  syncOffsetMs = 0
): number {
  return getActiveCaptionWordState(cue, currentSec, syncOffsetMs).activeIndex;
}

/**
 * Splits long caption cues into punchy 2-4 word DRIX chunks while preserving
 * exact millisecond per-word timestamps and breaking naturally at speech pauses.
 */
export function splitCaptionsIntoViralChunks(cues: CaptionCue[], maxWordsPerCue = 3): CaptionCue[] {
  const limit = Math.max(1, Math.min(8, Math.round(maxWordsPerCue)));
  const result: CaptionCue[] = [];
  for (const cue of cues) {
    const textTokens = cue.text.trim().split(/\s+/).filter(Boolean);
    if (textTokens.length === 0) continue;

    const hasExactWords =
      Array.isArray(cue.words) &&
      cue.words.length === textTokens.length &&
      cue.words.every(w => Number.isFinite(w.start) && Number.isFinite(w.end));

    if (textTokens.length <= limit) {
      result.push(
        hasExactWords
          ? cue
          : { ...cue, words: estimateCaptionWordTimings(cue.text, cue.start, cue.end) }
      );
      continue;
    }

    const timings = hasExactWords
      ? (cue.words as CaptionWordTiming[])
      : estimateCaptionWordTimings(cue.text, cue.start, cue.end);

    const groups: CaptionWordTiming[][] = [];
    let current: CaptionWordTiming[] = [];

    for (let i = 0; i < timings.length; i++) {
      const w = timings[i];
      const prev = current[current.length - 1];
      const naturalPause = hasExactWords && prev && w.start - prev.end > 0.45;
      if (current.length > 0 && (current.length >= limit || naturalPause)) {
        groups.push(current);
        current = [];
      }
      current.push(w);
      if (hasExactWords && /[.!?]$/.test(w.word) && current.length >= 2 && i < timings.length - 1) {
        groups.push(current);
        current = [];
      }
    }
    if (current.length > 0) groups.push(current);

    for (let g = 0; g < groups.length; g++) {
      const chunkWords = groups[g];
      const cStart = chunkWords[0].start;
      const cEnd = Math.max(cStart + 0.12, chunkWords[chunkWords.length - 1].end);
      result.push({
        id: `${cue.id}-chunk-${g}`,
        speaker: cue.speaker,
        start: Number(cStart.toFixed(3)),
        end: Number(cEnd.toFixed(3)),
        text: chunkWords.map(w => w.word).join(" "),
        words: chunkWords
      });
    }
  }
  return result;
}

// ── 7. 36 BROADCAST VECTOR OVERLAYS & STUDIO BADGES (ZERO EMOJIS) ──────────
export type StickerCategory = "Social & CTA" | "Broadcast & REC" | "Motion Callouts" | "Badges & Marks";

export type DrixStickerDef = {
  id: string;
  label: string;
  category: StickerCategory;
  iconKind: StickerIconKind;
  glyph: string;
  badgeText?: string;
  bgColor?: string;
  textColor?: string;
  defaultAnimation: StickerLayer["animation"];
};

export const DRIX_STICKERS: DrixStickerDef[] = [
  // Social & CTA (10) — Crisp broadcast pills with geometric vector icons
  { id: "stk-subscribe", label: "Subscribe", category: "Social & CTA", iconKind: "play", glyph: "", badgeText: "SUBSCRIBE", bgColor: "#c91522", textColor: "#ffffff", defaultAnimation: "pulse" },
  { id: "stk-like", label: "Like", category: "Social & CTA", iconKind: "thumbs-up", glyph: "", badgeText: "LIKE", bgColor: "#171a20", textColor: "#f5f6f8", defaultAnimation: "bounce" },
  { id: "stk-follow", label: "Follow", category: "Social & CTA", iconKind: "plus", glyph: "", badgeText: "FOLLOW", bgColor: "#f5f6f8", textColor: "#101216", defaultAnimation: "pop" },
  { id: "stk-bell", label: "Notifications", category: "Social & CTA", iconKind: "bell", glyph: "", badgeText: "TURN ON", bgColor: "#171a20", textColor: "#f5f6f8", defaultAnimation: "wiggle" },
  { id: "stk-link-bio", label: "Link in Bio", category: "Social & CTA", iconKind: "link", glyph: "", badgeText: "LINK IN BIO", bgColor: "#101216", textColor: "#f5f6f8", defaultAnimation: "pop" },
  { id: "stk-watch-end", label: "Watch Full", category: "Social & CTA", iconKind: "eye", glyph: "", badgeText: "WATCH FULL", bgColor: "#171a20", textColor: "#f5f6f8", defaultAnimation: "pulse" },
  { id: "stk-new-vid", label: "New Episode", category: "Social & CTA", iconKind: "clapper", glyph: "", badgeText: "NEW EPISODE", bgColor: "#c91522", textColor: "#ffffff", defaultAnimation: "pop" },
  { id: "stk-share", label: "Share", category: "Social & CTA", iconKind: "share", glyph: "", badgeText: "SHARE", bgColor: "#171a20", textColor: "#f5f6f8", defaultAnimation: "bounce" },
  { id: "stk-comment", label: "Comment", category: "Social & CTA", iconKind: "message", glyph: "", badgeText: "COMMENT", bgColor: "#171a20", textColor: "#f5f6f8", defaultAnimation: "pop" },
  { id: "stk-verified", label: "Verified", category: "Social & CTA", iconKind: "check-badge", glyph: "", badgeText: "VERIFIED", bgColor: "#1d4ed8", textColor: "#ffffff", defaultAnimation: "pop" },

  // Broadcast & REC (10) — Authentic camera viewfinder & studio bugs
  { id: "stk-rec", label: "REC Indicator", category: "Broadcast & REC", iconKind: "rec-dot", glyph: "", badgeText: "REC", bgColor: "rgba(9,10,13,0.86)", textColor: "#ed1c2b", defaultAnimation: "pulse" },
  { id: "stk-live", label: "ON AIR Bug", category: "Broadcast & REC", iconKind: "radio", glyph: "", badgeText: "ON AIR", bgColor: "#c91522", textColor: "#ffffff", defaultAnimation: "pulse" },
  { id: "stk-play", label: "PLAY Deck", category: "Broadcast & REC", iconKind: "play", glyph: "", badgeText: "PLAY", bgColor: "rgba(9,10,13,0.86)", textColor: "#f5f6f8", defaultAnimation: "none" },
  { id: "stk-pov", label: "CAM A · 24FPS", category: "Broadcast & REC", iconKind: "camera", glyph: "", badgeText: "CAM A · 24FPS", bgColor: "rgba(9,10,13,0.86)", textColor: "#f5f6f8", defaultAnimation: "none" },
  { id: "stk-bts", label: "Behind Scenes", category: "Broadcast & REC", iconKind: "film", glyph: "", badgeText: "BEHIND THE SCENES", bgColor: "#14171d", textColor: "#f5f6f8", defaultAnimation: "none" },
  { id: "stk-part2", label: "Part 02 Tag", category: "Broadcast & REC", iconKind: "fast-forward", glyph: "", badgeText: "PART 02", bgColor: "#14171d", textColor: "#f5f6f8", defaultAnimation: "pop" },
  { id: "stk-sound-on", label: "Sound On", category: "Broadcast & REC", iconKind: "volume", glyph: "", badgeText: "SOUND ON", bgColor: "#14171d", textColor: "#f5f6f8", defaultAnimation: "wiggle" },
  { id: "stk-countdown", label: "Timecode Stamp", category: "Broadcast & REC", iconKind: "clock", glyph: "", badgeText: "00:03:00", bgColor: "#c91522", textColor: "#ffffff", defaultAnimation: "pulse" },
  { id: "stk-4k-uhd", label: "4K UHD Stamp", category: "Broadcast & REC", iconKind: "frame-corners", glyph: "", badgeText: "4K UHD", bgColor: "rgba(9,10,13,0.86)", textColor: "#f5f6f8", defaultAnimation: "none" },
  { id: "stk-mic-live", label: "Studio Audio", category: "Broadcast & REC", iconKind: "mic", glyph: "", badgeText: "STUDIO AUDIO", bgColor: "#14171d", textColor: "#f5f6f8", defaultAnimation: "none" },

  // Motion Callouts (8) — Standalone vector shapes & markers (no emojis)
  { id: "stk-arrow-r", label: "Pointer Right", category: "Motion Callouts", iconKind: "arrow-right", glyph: "", textColor: "#f5f6f8", defaultAnimation: "bounce" },
  { id: "stk-arrow-down", label: "Pointer Down", category: "Motion Callouts", iconKind: "arrow-down", glyph: "", textColor: "#ed1c2b", defaultAnimation: "bounce" },
  { id: "stk-crosshair", label: "Focus Target", category: "Motion Callouts", iconKind: "crosshair", glyph: "", textColor: "#f5f6f8", defaultAnimation: "pulse" },
  { id: "stk-frame-corners", label: "Viewfinder", category: "Motion Callouts", iconKind: "frame-corners", glyph: "", textColor: "#f5f6f8", defaultAnimation: "none" },
  { id: "stk-waveform", label: "Audio Bars", category: "Motion Callouts", iconKind: "waveform", glyph: "", textColor: "#ed1c2b", defaultAnimation: "pulse" },
  { id: "stk-check", label: "Approved Mark", category: "Motion Callouts", iconKind: "check", glyph: "", textColor: "#22c55e", defaultAnimation: "pop" },
  { id: "stk-cross", label: "Reject Mark", category: "Motion Callouts", iconKind: "cross", glyph: "", textColor: "#ed1c2b", defaultAnimation: "wiggle" },
  { id: "stk-star", label: "Rating Star", category: "Motion Callouts", iconKind: "star", glyph: "", textColor: "#e5b84b", defaultAnimation: "spin" },

  // Badges & Marks (8) — Clean broadcast badges
  { id: "stk-sale", label: "New Release", category: "Badges & Marks", iconKind: "tag", glyph: "", badgeText: "NEW RELEASE", bgColor: "#c91522", textColor: "#ffffff", defaultAnimation: "pop" },
  { id: "stk-tip", label: "Studio Note", category: "Badges & Marks", iconKind: "info", glyph: "", badgeText: "STUDIO NOTE", bgColor: "#f5f6f8", textColor: "#101216", defaultAnimation: "pop" },
  { id: "stk-warning", label: "Notice", category: "Badges & Marks", iconKind: "alert", glyph: "", badgeText: "NOTICE", bgColor: "#b45309", textColor: "#ffffff", defaultAnimation: "wiggle" },
  { id: "stk-trophy", label: "Featured", category: "Badges & Marks", iconKind: "award", glyph: "", badgeText: "FEATURED", bgColor: "#14171d", textColor: "#e5b84b", defaultAnimation: "pop" },
  { id: "stk-bookmark", label: "Save Bookmark", category: "Badges & Marks", iconKind: "bookmark", glyph: "", badgeText: "SAVE THIS", bgColor: "#14171d", textColor: "#f5f6f8", defaultAnimation: "pop" },
  { id: "stk-shield", label: "Official Seal", category: "Badges & Marks", iconKind: "shield", glyph: "", badgeText: "OFFICIAL", bgColor: "#14171d", textColor: "#f5f6f8", defaultAnimation: "pop" },
  { id: "stk-chapter", label: "Chapter Tag", category: "Badges & Marks", iconKind: "layers", glyph: "", badgeText: "CHAPTER 01", bgColor: "#14171d", textColor: "#f5f6f8", defaultAnimation: "none" },
  { id: "stk-exclusive", label: "Exclusive", category: "Badges & Marks", iconKind: "diamond", glyph: "", badgeText: "EXCLUSIVE", bgColor: "#c91522", textColor: "#ffffff", defaultAnimation: "pop" }
];

export function resolveStickerIconKind(stickerId?: string, iconKind?: StickerIconKind): StickerIconKind {
  if (iconKind) return iconKind;
  const found = DRIX_STICKERS.find(s => s.id === stickerId);
  return found?.iconKind ?? "play";
}

/** Draws crisp vector broadcast icons onto a 2D Canvas for exported videos (zero emojis). */
export function drawStickerIconToCanvas(
  ctx: CanvasRenderingContext2D,
  kind: StickerIconKind,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  const s = size / 24;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (kind) {
    case "play":
      ctx.beginPath();
      ctx.moveTo(6, 4);
      ctx.lineTo(20, 12);
      ctx.lineTo(6, 20);
      ctx.closePath();
      ctx.fill();
      break;
    case "rec-dot":
      ctx.beginPath();
      ctx.arc(12, 12, 6.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "plus":
      ctx.beginPath();
      ctx.moveTo(12, 5);
      ctx.lineTo(12, 19);
      ctx.moveTo(5, 12);
      ctx.lineTo(19, 12);
      ctx.stroke();
      break;
    case "arrow-right":
      ctx.beginPath();
      ctx.moveTo(4, 12);
      ctx.lineTo(20, 12);
      ctx.moveTo(14, 6);
      ctx.lineTo(20, 12);
      ctx.lineTo(14, 18);
      ctx.stroke();
      break;
    case "arrow-down":
      ctx.beginPath();
      ctx.moveTo(12, 4);
      ctx.lineTo(12, 20);
      ctx.moveTo(6, 14);
      ctx.lineTo(12, 20);
      ctx.lineTo(18, 14);
      ctx.stroke();
      break;
    case "check":
    case "check-badge":
      ctx.beginPath();
      ctx.arc(12, 12, 9.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, 12.4);
      ctx.lineTo(10.8, 15.2);
      ctx.lineTo(16.4, 9.2);
      ctx.stroke();
      break;
    case "cross":
      ctx.beginPath();
      ctx.arc(12, 12, 9.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9, 9);
      ctx.lineTo(15, 15);
      ctx.moveTo(15, 9);
      ctx.lineTo(9, 15);
      ctx.stroke();
      break;
    case "crosshair":
      ctx.beginPath();
      ctx.arc(12, 12, 7, 0, Math.PI * 2);
      ctx.moveTo(12, 2);
      ctx.lineTo(12, 6);
      ctx.moveTo(12, 18);
      ctx.lineTo(12, 22);
      ctx.moveTo(2, 12);
      ctx.lineTo(6, 12);
      ctx.moveTo(18, 12);
      ctx.lineTo(22, 12);
      ctx.stroke();
      break;
    case "frame-corners":
      ctx.beginPath();
      ctx.moveTo(4, 9); ctx.lineTo(4, 4); ctx.lineTo(9, 4);
      ctx.moveTo(20, 9); ctx.lineTo(20, 4); ctx.lineTo(15, 4);
      ctx.moveTo(4, 15); ctx.lineTo(4, 20); ctx.lineTo(9, 20);
      ctx.moveTo(20, 15); ctx.lineTo(20, 20); ctx.lineTo(15, 20);
      ctx.stroke();
      break;
    case "waveform":
      ctx.beginPath();
      ctx.moveTo(4, 10); ctx.lineTo(4, 14);
      ctx.moveTo(8, 7); ctx.lineTo(8, 17);
      ctx.moveTo(12, 4); ctx.lineTo(12, 20);
      ctx.moveTo(16, 7); ctx.lineTo(16, 17);
      ctx.moveTo(20, 10); ctx.lineTo(20, 14);
      ctx.stroke();
      break;
    case "star":
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 9.5 : 4.2;
        const x = 12 + Math.cos(a) * r;
        const y = 12 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case "diamond":
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(21, 12);
      ctx.lineTo(12, 21);
      ctx.lineTo(3, 12);
      ctx.closePath();
      ctx.stroke();
      break;
    case "alert":
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(21, 20);
      ctx.lineTo(3, 20);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12, 9.5);
      ctx.lineTo(12, 14);
      ctx.stroke();
      break;
    case "clock":
      ctx.beginPath();
      ctx.arc(12, 12, 9.2, 0, Math.PI * 2);
      ctx.moveTo(12, 6.5);
      ctx.lineTo(12, 12);
      ctx.lineTo(16, 14);
      ctx.stroke();
      break;
    case "fast-forward":
      ctx.beginPath();
      ctx.moveTo(4, 5); ctx.lineTo(13, 12); ctx.lineTo(4, 19); ctx.closePath();
      ctx.moveTo(12, 5); ctx.lineTo(21, 12); ctx.lineTo(12, 19); ctx.closePath();
      ctx.fill();
      break;
    default:
      // Clean circular geometric studio mark for remaining icon kinds
      ctx.beginPath();
      ctx.arc(12, 12, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, 12, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
}

export function evaluateStickerAnimation(
  anim: StickerLayer["animation"],
  elapsedSec: number
): { scale: number; rotDeg: number; dyPx: number } {
  const t = Math.max(0, elapsedSec);
  switch (anim) {
    case "pop":
      return { scale: t < 0.3 ? easeOutBack(t / 0.3) : 1, rotDeg: 0, dyPx: 0 };
    case "bounce":
      return { scale: 1, rotDeg: 0, dyPx: -Math.abs(Math.sin(t * Math.PI * 2.5)) * 10 };
    case "pulse":
      return { scale: 1 + Math.sin(t * Math.PI * 3) * 0.08, rotDeg: 0, dyPx: 0 };
    case "spin":
      return { scale: 1, rotDeg: (t * 90) % 360, dyPx: 0 };
    case "wiggle":
      return { scale: 1, rotDeg: Math.sin(t * 14) * 9, dyPx: 0 };
    default:
      return { scale: 1, rotDeg: 0, dyPx: 0 };
  }
}

// ── 8. 12 BUILT-IN DRIX SFX (REAL SYNTHESIZED WAV AUDIO) ─────────────────
export type DrixSfxId =
  | "whoosh"
  | "whip-pan"
  | "pop-bubble"
  | "camera-shutter"
  | "bass-drop"
  | "glitch-zap"
  | "ding-bell"
  | "riser-swoosh"
  | "vinyl-scratch"
  | "typewriter"
  | "heartbeat"
  | "cinematic-boom";

export const DRIX_SFX_LIBRARY: Array<{ id: DrixSfxId; label: string; category: string; durationSec: number }> = [
  { id: "whoosh", label: "Transition Whoosh", category: "Transition", durationSec: 0.65 },
  { id: "whip-pan", label: "Fast Whip Swish", category: "Transition", durationSec: 0.38 },
  { id: "pop-bubble", label: "Caption Pop", category: "UI / Text", durationSec: 0.22 },
  { id: "camera-shutter", label: "Camera Shutter", category: "Vlog", durationSec: 0.32 },
  { id: "bass-drop", label: "808 Bass Drop", category: "Impact", durationSec: 1.3 },
  { id: "cinematic-boom", label: "Cinema Boom", category: "Impact", durationSec: 1.6 },
  { id: "glitch-zap", label: "Glitch Zap", category: "Glitch", durationSec: 0.45 },
  { id: "ding-bell", label: "Notification Ding", category: "UI / Text", durationSec: 0.85 },
  { id: "riser-swoosh", label: "Tension Riser", category: "Transition", durationSec: 1.5 },
  { id: "vinyl-scratch", label: "Vinyl Record Stop", category: "Retro", durationSec: 0.72 },
  { id: "typewriter", label: "Typewriter Click", category: "UI / Text", durationSec: 0.16 },
  { id: "heartbeat", label: "Heartbeat Thump", category: "Drama", durationSec: 0.9 }
];

function encodeMonoFloatToWavBytes(samples: Float32Array, sampleRate: number): Uint8Array {
  const numSamples = samples.length;
  const dataBytes = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

/** Procedurally synthesizes real 16-bit PCM WAV bytes for any DRIX SFX preset. */
export function generateDrixSfxWav(sfxId: DrixSfxId, sampleRate = 44100): Uint8Array {
  const meta = DRIX_SFX_LIBRARY.find(s => s.id === sfxId) ?? DRIX_SFX_LIBRARY[0];
  const length = Math.max(1024, Math.round(meta.durationSec * sampleRate));
  const out = new Float32Array(length);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  let lp = 0;
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const p = i / length;
    let val = 0;
    switch (sfxId) {
      case "whoosh": {
        const env = Math.sin(p * Math.PI);
        const cutoff = 0.04 + env * 0.25;
        lp += (rand() - lp) * cutoff;
        val = lp * env * 0.9;
        break;
      }
      case "whip-pan": {
        const env = Math.pow(Math.sin(p * Math.PI), 0.7);
        const freq = 220 + Math.sin(p * Math.PI) * 900;
        lp += (rand() - lp) * 0.32;
        val = (lp * 0.6 + Math.sin(2 * Math.PI * freq * t) * 0.25) * env;
        break;
      }
      case "pop-bubble": {
        const env = Math.exp(-t * 28);
        const freq = 280 + p * 760;
        val = Math.sin(2 * Math.PI * freq * t) * env * 0.85;
        break;
      }
      case "camera-shutter": {
        const click1 = t < 0.03 ? Math.exp(-t * 140) * rand() : 0;
        const click2 = t > 0.09 && t < 0.14 ? Math.exp(-(t - 0.09) * 110) * rand() : 0;
        val = (click1 + click2 * 0.8) * 0.9;
        break;
      }
      case "bass-drop": {
        const env = Math.exp(-t * 2.8);
        const freq = 135 * Math.pow(0.28, p);
        val = Math.tanh(Math.sin(2 * Math.PI * freq * t) * 1.8) * env * 0.9;
        break;
      }
      case "cinematic-boom": {
        const env = Math.exp(-t * 2.1);
        const sub = Math.sin(2 * Math.PI * (68 - p * 34) * t);
        lp += (rand() - lp) * 0.06;
        val = (sub * 0.78 + lp * 0.45 * Math.exp(-t * 5)) * env;
        break;
      }
      case "glitch-zap": {
        const env = Math.exp(-t * 6.5);
        const stepped = Math.floor(p * 18) % 3 === 0 ? 1100 : 340;
        val = (Math.sign(Math.sin(2 * Math.PI * stepped * t)) * 0.35 + rand() * 0.45) * env;
        break;
      }
      case "ding-bell": {
        const env = Math.exp(-t * 4.5);
        val = (Math.sin(2 * Math.PI * 1046.5 * t) * 0.6 + Math.sin(2 * Math.PI * 2093 * t) * 0.3 + Math.sin(2 * Math.PI * 3136 * t) * 0.15) * env;
        break;
      }
      case "riser-swoosh": {
        const env = Math.pow(p, 1.8) * (1 - Math.max(0, (p - 0.92) / 0.08));
        const freq = 140 + Math.pow(p, 2) * 1800;
        lp += (rand() - lp) * (0.04 + p * 0.35);
        val = (lp * 0.55 + Math.sin(2 * Math.PI * freq * t) * 0.35) * env;
        break;
      }
      case "vinyl-scratch": {
        const env = 1 - p * 0.6;
        const freq = 420 * Math.pow(0.12, p);
        val = Math.sin(2 * Math.PI * freq * t + Math.sin(t * 24) * 1.4) * env * 0.72;
        break;
      }
      case "typewriter": {
        const env = Math.exp(-t * 85);
        val = (rand() * 0.7 + Math.sin(2 * Math.PI * 1850 * t) * 0.3) * env;
        break;
      }
      case "heartbeat": {
        const thump1 = t < 0.2 ? Math.sin(2 * Math.PI * 58 * t) * Math.exp(-t * 16) : 0;
        const thump2 = t > 0.28 && t < 0.52 ? Math.sin(2 * Math.PI * 52 * (t - 0.28)) * Math.exp(-(t - 0.28) * 14) * 0.78 : 0;
        val = (thump1 + thump2) * 0.95;
        break;
      }
    }
    out[i] = Math.max(-1, Math.min(1, val));
  }
  return encodeMonoFloatToWavBytes(out, sampleRate);
}

// ── 9. DRIX VOICE EFFECTS & AUDIO ENHANCEMENT ────────────────────────────
export const DRIX_VOICE_EFFECTS: Array<{
  id: VoiceEffectPreset;
  label: string;
  desc: string;
  playbackRateHint?: number;
}> = [
  { id: "none", label: "Natural", desc: "Original voice" },
  { id: "studio-mic", label: "Studio Mic", desc: "Warm broadcast clarity + presence" },
  { id: "podcast-deep", label: "Podcast Pro", desc: "Rich low-end radio voice" },
  { id: "deep-voice", label: "Deep Voice", desc: "Cinematic sub-bass baritone" },
  { id: "chipmunk", label: "Chipmunk", desc: "High-pitched bright toon" },
  { id: "robot", label: "Robot Synth", desc: "Metallic ring-mod resonance" },
  { id: "echo-hall", label: "Echo Hall", desc: "Spacious studio reverb delay" },
  { id: "megaphone", label: "Megaphone", desc: "Focused midrange PA drive" },
  { id: "lo-fi-radio", label: "Lo-Fi Radio", desc: "Vintage narrowband AM warmth" }
];

/** Wires real Web Audio API filters for DRIX Voice Effects + Noise Reduction into an AudioContext graph. */
export function connectVoiceEffectChain(
  audioCtx: AudioContext,
  sourceNode: AudioNode,
  destinationNode: AudioNode,
  preset: VoiceEffectPreset | undefined,
  reduceNoise = false,
  proAudio?: { enhanceSpeech?: boolean; deReverb?: boolean; roomReverb?: RoomReverbPreset }
): void {
  let tail: AudioNode = sourceNode;

  if (reduceNoise || proAudio?.enhanceSpeech) {
    const hp = audioCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = proAudio?.enhanceSpeech ? 85 : 95;
    const lp = audioCtx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = proAudio?.enhanceSpeech ? 13500 : 9500;
    tail.connect(hp);
    hp.connect(lp);
    tail = lp;
  }

  // Adobe-grade Enhance Speech studio vocal chain (mud cut + vocal clarity + air + broadcast compressor)
  if (proAudio?.enhanceSpeech) {
    const mudCut = audioCtx.createBiquadFilter();
    mudCut.type = "peaking";
    mudCut.frequency.value = 280;
    mudCut.Q.value = 1.4;
    mudCut.gain.value = -3.8;

    const clarity = audioCtx.createBiquadFilter();
    clarity.type = "peaking";
    clarity.frequency.value = 3200;
    clarity.Q.value = 1.1;
    clarity.gain.value = 4.2;

    const air = audioCtx.createBiquadFilter();
    air.type = "highshelf";
    air.frequency.value = 10500;
    air.gain.value = 2.6;

    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 10;
    comp.ratio.value = 4.0;
    comp.attack.value = 0.006;
    comp.release.value = 0.14;

    tail.connect(mudCut);
    mudCut.connect(clarity);
    clarity.connect(air);
    air.connect(comp);
    tail = comp;
  }

  // DeReverb room-resonance & boxy tail suppression
  if (proAudio?.deReverb) {
    const boxCut = audioCtx.createBiquadFilter();
    boxCut.type = "peaking";
    boxCut.frequency.value = 520;
    boxCut.Q.value = 1.6;
    boxCut.gain.value = -4.5;

    const roomRoll = audioCtx.createBiquadFilter();
    roomRoll.type = "highshelf";
    roomRoll.frequency.value = 6800;
    roomRoll.gain.value = -2.2;

    const tightComp = audioCtx.createDynamicsCompressor();
    tightComp.threshold.value = -28;
    tightComp.ratio.value = 2.8;
    tightComp.attack.value = 0.002;
    tightComp.release.value = 0.06;

    tail.connect(boxCut);
    boxCut.connect(roomRoll);
    roomRoll.connect(tightComp);
    tail = tightComp;
  }

  // Real Convolution Acoustic Room Reverb (Studio Booth / Plate / Concert Hall / Cathedral)
  if (proAudio?.roomReverb && proAudio.roomReverb !== "none" && typeof audioCtx.createConvolver === "function") {
    const ir = buildSyntheticReverbImpulse(audioCtx, proAudio.roomReverb);
    if (ir) {
      const convolver = audioCtx.createConvolver();
      convolver.buffer = ir;
      const wet = audioCtx.createGain();
      wet.gain.value = proAudio.roomReverb === "studio-booth" ? 0.22 : proAudio.roomReverb === "plate" ? 0.34 : 0.42;
      const dry = audioCtx.createGain();
      dry.gain.value = 0.88;
      const sum = audioCtx.createGain();
      tail.connect(dry);
      dry.connect(sum);
      tail.connect(convolver);
      convolver.connect(wet);
      wet.connect(sum);
      tail = sum;
    }
  }

  switch (preset) {
    case "studio-mic": {
      const low = audioCtx.createBiquadFilter();
      low.type = "lowshelf";
      low.frequency.value = 180;
      low.gain.value = 3.5;
      const presence = audioCtx.createBiquadFilter();
      presence.type = "peaking";
      presence.frequency.value = 3400;
      presence.gain.value = 4.5;
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3.5;
      tail.connect(low);
      low.connect(presence);
      presence.connect(comp);
      comp.connect(destinationNode);
      return;
    }
    case "podcast-deep":
    case "deep-voice": {
      const bass = audioCtx.createBiquadFilter();
      bass.type = "lowshelf";
      bass.frequency.value = preset === "deep-voice" ? 260 : 210;
      bass.gain.value = preset === "deep-voice" ? 11 : 6.5;
      const treble = audioCtx.createBiquadFilter();
      treble.type = "highshelf";
      treble.frequency.value = 3200;
      treble.gain.value = preset === "deep-voice" ? -7 : 2.5;
      tail.connect(bass);
      bass.connect(treble);
      treble.connect(destinationNode);
      return;
    }
    case "chipmunk": {
      const hp = audioCtx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 420;
      const bright = audioCtx.createBiquadFilter();
      bright.type = "highshelf";
      bright.frequency.value = 2600;
      bright.gain.value = 9;
      tail.connect(hp);
      hp.connect(bright);
      bright.connect(destinationNode);
      return;
    }
    case "megaphone":
    case "lo-fi-radio": {
      const bp = audioCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = preset === "megaphone" ? 1550 : 1200;
      bp.Q.value = preset === "megaphone" ? 2.2 : 1.4;
      const gain = audioCtx.createGain();
      gain.gain.value = preset === "megaphone" ? 2.1 : 1.5;
      tail.connect(bp);
      bp.connect(gain);
      gain.connect(destinationNode);
      return;
    }
    case "robot": {
      const bp = audioCtx.createBiquadFilter();
      bp.type = "peaking";
      bp.frequency.value = 900;
      bp.Q.value = 8;
      bp.gain.value = 14;
      const delay = audioCtx.createDelay(0.1);
      delay.delayTime.value = 0.018;
      const fb = audioCtx.createGain();
      fb.gain.value = 0.65;
      tail.connect(bp);
      bp.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      bp.connect(destinationNode);
      delay.connect(destinationNode);
      return;
    }
    case "echo-hall": {
      const delay = audioCtx.createDelay(0.5);
      delay.delayTime.value = 0.24;
      const fb = audioCtx.createGain();
      fb.gain.value = 0.36;
      const wet = audioCtx.createGain();
      wet.gain.value = 0.42;
      tail.connect(destinationNode);
      tail.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(destinationNode);
      return;
    }
    default:
      tail.connect(destinationNode);
  }
}

// ── 10. REAL AUTO TOOLS: BEAT SYNC, AUTO COLOR, AUTO REFRAME ───────────────
export type BeatDetectionResult = {
  beats: number[];
  estimatedBpm: number;
};

/** Real audio energy-flux onset detector for DRIX Auto Beat Sync & Auto Cut to Beat. */
export function detectAudioBeatsFromSamples(
  samples: Float32Array,
  sampleRate: number,
  options?: { sensitivity?: number; minGapSec?: number }
): BeatDetectionResult {
  if (!samples.length || sampleRate <= 0) return { beats: [], estimatedBpm: 0 };
  const sensitivity = Math.max(1.1, Math.min(2.6, options?.sensitivity ?? 1.48));
  const minGapSec = Math.max(0.18, options?.minGapSec ?? 0.32);

  const windowSize = Math.max(256, Math.round(sampleRate * 0.025)); // 25ms frames
  const frameCount = Math.floor(samples.length / windowSize);
  if (frameCount < 4) return { beats: [], estimatedBpm: 0 };

  const energies = new Float32Array(frameCount);
  for (let f = 0; f < frameCount; f++) {
    let sum = 0;
    const base = f * windowSize;
    for (let i = 0; i < windowSize; i++) {
      const s = samples[base + i];
      sum += s * s;
    }
    energies[f] = Math.sqrt(sum / windowSize);
  }

  const beats: number[] = [];
  const historyFrames = 24; // ~0.6s rolling local average
  let lastBeatTime = -minGapSec;

  for (let f = 2; f < frameCount - 1; f++) {
    const start = Math.max(0, f - historyFrames);
    let localSum = 0;
    for (let h = start; h < f; h++) localSum += energies[h];
    const localAvg = localSum / Math.max(1, f - start);
    const e = energies[f];
    const isPeak = e >= energies[f - 1] && e >= energies[f + 1];
    const timeSec = (f * windowSize) / sampleRate;

    if (isPeak && e > 0.025 && e > localAvg * sensitivity && timeSec - lastBeatTime >= minGapSec) {
      beats.push(Number(timeSec.toFixed(2)));
      lastBeatTime = timeSec;
    }
  }

  let estimatedBpm = 0;
  if (beats.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < beats.length; i++) {
      const g = beats[i] - beats[i - 1];
      if (g >= 0.25 && g <= 1.5) gaps.push(g);
    }
    if (gaps.length) {
      gaps.sort((a, b) => a - b);
      const medianGap = gaps[Math.floor(gaps.length / 2)];
      estimatedBpm = Math.round(60 / medianGap);
    }
  }

  return { beats, estimatedBpm };
}

/** Real pixel histogram analyzer for DRIX 1-Click Auto Adjust / Auto Enhance Color. */
export function analyzeAutoColorFromPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number
): ClipColorGrade {
  const pixelCount = Math.max(1, width * height);
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumLuma = 0;
  let sumSat = 0;
  let minL = 255;
  let maxL = 0;

  const stride = Math.max(1, Math.floor(pixelCount / 4096));
  let sampled = 0;
  for (let p = 0; p < pixelCount; p += stride) {
    const i = p * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

    sumR += r;
    sumG += g;
    sumB += b;
    sumLuma += luma;
    sumSat += sat;
    if (luma < minL) minL = luma;
    if (luma > maxL) maxL = luma;
    sampled++;
  }

  const n = Math.max(1, sampled);
  const avgR = sumR / n;
  const avgG = sumG / n;
  const avgB = sumB / n;
  const avgLuma = sumLuma / n;
  const avgSat = sumSat / n;
  const dynamicRange = maxL - minL;

  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
  // Target balanced exposure around luma ~122
  const exposure = clamp((122 - avgLuma) * 0.42, -24, 28);
  // Boost contrast if flat, relax if harsh
  const contrast = clamp((195 - dynamicRange) * 0.22 + 8, -12, 26);
  // Nudge saturation toward vivid creator clarity (~0.36)
  const saturation = clamp((0.36 - avgSat) * 58, -10, 22);
  // Neutralize warm/cool color cast (B vs R imbalance)
  const temperature = clamp((avgB - avgR) * 0.35, -24, 24);
  const tint = clamp(((avgR + avgB) / 2 - avgG) * 0.18, -12, 12);
  const shadows = avgLuma < 105 ? clamp((105 - avgLuma) * 0.35, 0, 22) : 4;
  const highlights = maxL > 240 ? -10 : 6;

  return {
    exposure,
    contrast,
    saturation,
    temperature,
    tint,
    highlights,
    shadows,
    preset: "Auto Enhanced"
  };
}

/** Real visual saliency / edge-energy center-of-mass tracker for DRIX Auto Reframe (9:16 / 4:5 / 1:1). */
export function analyzeAutoReframeFromPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number
): { xPct: number; yPct: number; recommendedScale: number } {
  if (width < 4 || height < 4) return { xPct: 0, yPct: 0, recommendedScale: 100 };
  let weightedX = 0;
  let weightedY = 0;
  let totalWeight = 0;

  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const idx = (y * width + x) * 4;
      const rightIdx = (y * width + x + 1) * 4;
      const downIdx = ((y + 1) * width + x) * 4;
      const l = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      const lr = 0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2];
      const ld = 0.299 * data[downIdx] + 0.587 * data[downIdx + 1] + 0.114 * data[downIdx + 2];
      const edge = Math.abs(l - lr) + Math.abs(l - ld);
      // Slight skin-tone & central weighting to lock onto speakers/subjects
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const skinBoost = r > 90 && g > 40 && b > 20 && r > g && r > b ? 1.8 : 1;
      const w = (edge + 4) * skinBoost;
      weightedX += (x / width) * w;
      weightedY += (y / height) * w;
      totalWeight += w;
    }
  }

  const centerX = totalWeight > 0 ? weightedX / totalWeight : 0.5;
  const centerY = totalWeight > 0 ? weightedY / totalWeight : 0.5;
  // Translate clip opposite to subject offset so subject moves to frame center
  const xPct = Math.max(-28, Math.min(28, Math.round((0.5 - centerX) * 65)));
  const yPct = Math.max(-18, Math.min(18, Math.round((0.5 - centerY) * 45)));
  return { xPct, yPct, recommendedScale: 132 };
}

// ── 11. DRIX PRO MULTI-POINT KEYFRAME ENGINE + CROP + SPEED GRAPH ──────────
function applyEasing(easing: KeyframeEasing | undefined, t: number): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case "ease-in":
      return x * x * x;
    case "ease-out":
      return 1 - Math.pow(1 - x, 3);
    case "ease-in-out":
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    default:
      return x;
  }
}

export type EvaluatedKeyframeTransform = {
  scale: number;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
};

/** Evaluates multi-point timed keyframes (with easing) or legacy Start->End keyframes smoothly. */
export function evaluateKeyframeTrack(
  keyframes: ClipKeyframes | undefined,
  base: ClipTransform,
  elapsedSec: number,
  clipDurationSec: number
): EvaluatedKeyframeTransform {
  const fallback: EvaluatedKeyframeTransform = {
    scale: base.scale ?? 100,
    x: base.x ?? 0,
    y: base.y ?? 0,
    rotation: base.rotation ?? 0,
    opacity: base.opacity ?? 100
  };
  if (!keyframes?.enabled) return fallback;

  const pts = (keyframes.points ?? []).slice().sort((a, b) => a.time - b.time);
  if (pts.length >= 2) {
    if (elapsedSec <= pts[0].time) {
      const first = pts[0];
      return { scale: first.scale, x: first.x, y: first.y, rotation: first.rotation, opacity: first.opacity };
    }
    const last = pts[pts.length - 1];
    if (elapsedSec >= last.time) {
      return { scale: last.scale, x: last.x, y: last.y, rotation: last.rotation, opacity: last.opacity };
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a: KeyframePoint = pts[i];
      const b: KeyframePoint = pts[i + 1];
      if (elapsedSec >= a.time && elapsedSec <= b.time) {
        const span = Math.max(0.001, b.time - a.time);
        const k = applyEasing(b.easing, (elapsedSec - a.time) / span);
        return {
          scale: a.scale + (b.scale - a.scale) * k,
          x: a.x + (b.x - a.x) * k,
          y: a.y + (b.y - a.y) * k,
          rotation: a.rotation + (b.rotation - a.rotation) * k,
          opacity: a.opacity + (b.opacity - a.opacity) * k
        };
      }
    }
  } else if (pts.length === 1) {
    const only = pts[0];
    return { scale: only.scale, x: only.x, y: only.y, rotation: only.rotation, opacity: only.opacity };
  }

  // Legacy Start -> End linear interpolation fallback
  const p = Math.max(0, Math.min(1, elapsedSec / Math.max(0.1, clipDurationSec)));
  return {
    scale: fallback.scale + (keyframes.endScale - fallback.scale) * p,
    x: fallback.x + (keyframes.endX - fallback.x) * p,
    y: fallback.y + (keyframes.endY - fallback.y) * p,
    rotation: fallback.rotation,
    opacity: fallback.opacity
  };
}

export const DRIX_CROP_PRESETS: Array<{ label: string; crop: ClipCrop }> = [
  { label: "Full", crop: { top: 0, right: 0, bottom: 0, left: 0 } },
  { label: "2.39:1 Cinema", crop: { top: 12, right: 0, bottom: 12, left: 0 } },
  { label: "4:3 Classic", crop: { top: 0, right: 12.5, bottom: 0, left: 12.5 } },
  { label: "1:1 Square", crop: { top: 0, right: 22, bottom: 0, left: 22 } },
  { label: "9:16 Center", crop: { top: 0, right: 34, bottom: 0, left: 34 } }
];

export function getCropClipPathCss(crop: ClipCrop | undefined): string | undefined {
  if (!crop) return undefined;
  const top = Math.max(0, Math.min(45, crop.top || 0));
  const right = Math.max(0, Math.min(45, crop.right || 0));
  const bottom = Math.max(0, Math.min(45, crop.bottom || 0));
  const left = Math.max(0, Math.min(45, crop.left || 0));
  if (top === 0 && right === 0 && bottom === 0 && left === 0) return undefined;
  return `inset(${top.toFixed(1)}% ${right.toFixed(1)}% ${bottom.toFixed(1)}% ${left.toFixed(1)}%)`;
}

/** Samples normalized speed-curve coordinates for the live SVG curve visualizer. */
export function sampleSpeedCurvePoints(preset: SpeedCurvePreset, steps = 28): Array<{ x: number; y: number; rate: number }> {
  const n = Math.max(4, steps);
  const evaluate = (p: number): number => {
    switch (preset) {
      case "montage":
        return p < 0.25 ? 2.0 : p < 0.72 ? 0.55 : 2.2;
      case "hero":
        return p < 0.2 ? 1.4 : p < 0.75 ? 0.45 : 1.8;
      case "bullet":
        return p < 0.3 ? 2.4 : p < 0.65 ? 0.35 : 2.0;
      case "jump-cut":
        return p < 0.35 ? 1.6 : p < 0.5 ? 0.6 : p < 0.8 ? 1.8 : 0.75;
      case "flash-in":
        return p < 0.18 ? 2.8 : 1.0;
      case "flash-out":
        return p > 0.82 ? 2.8 : 1.0;
      case "velocity":
        return p < 0.14 ? 3.2 : p < 0.52 ? 0.42 : p < 0.66 ? 2.6 : p < 0.88 ? 0.48 : 2.8;
      case "slow-mo-smooth":
        return p < 0.15 ? 1.0 - p * 3.5 : p > 0.85 ? 0.475 + (p - 0.85) * 3.5 : 0.475;
      default:
        return 1.0;
    }
  };
  const out: Array<{ x: number; y: number; rate: number }> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const rate = evaluate(t);
    const normY = 1 - Math.max(0, Math.min(1, (rate - 0.25) / 3.15));
    out.push({ x: Number((t * 100).toFixed(1)), y: Number((normY * 100).toFixed(1)), rate });
  }
  return out;
}

// ── 13. SPOKEN LANGUAGES & FILLER-WORD CLEANUP FOR AUTO CAPTIONS ───────────
export const CAPTION_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: "auto", label: "Auto detect" },
  { code: "en", label: "English" },
  { code: "zu", label: "isiZulu" },
  { code: "xh", label: "isiXhosa" },
  { code: "af", label: "Afrikaans" },
  { code: "st", label: "Sesotho" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "pt", label: "Portuguese" },
  { code: "sw", label: "Swahili" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "zh", label: "Mandarin Chinese" },
  { code: "de", label: "German" },
  { code: "ja", label: "Japanese" }
];

/** Removes common verbal filler words ("um", "uh", "erm", "ah") while preserving exact per-word cue timing. */
export function cleanCaptionFillerWords(cues: CaptionCue[]): CaptionCue[] {
  const fillerRe = /\b(um+|uh+|erm+|ah+|hmm+)\b[,.!?]*/gi;
  const exactFillerWordRe = /^(um+|uh+|erm+|ah+|hmm+)[,.!?;:\-]*$/i;
  return cues
    .map(cue => {
      if (Array.isArray(cue.words) && cue.words.length > 0) {
        const keptWords = cue.words.filter(w => !exactFillerWordRe.test(w.word.trim()));
        if (keptWords.length === 0) return { ...cue, text: "", words: [] };
        const text = keptWords
          .map(w => w.word)
          .join(" ")
          .replace(/^\s*[,;:\-]+\s*/, "")
          .trim();
        return {
          ...cue,
          start: keptWords[0].start,
          end: Math.max(keptWords[0].start + 0.12, keptWords[keptWords.length - 1].end),
          text,
          words: keptWords
        };
      }
      const cleaned = cue.text
        .replace(fillerRe, " ")
        .replace(/\s{2,}/g, " ")
        .replace(/^\s*[,;:\-]+\s*/, "")
        .trim();
      return { ...cue, text: cleaned };
    })
    .filter(cue => cue.text.length > 0);
}

// ── 14. OPTICAL VIDEO STABILIZATION ENGINE (CLIENT-SIDE FRAME ANALYSIS) ────
export type SampledVideoFrame = {
  time: number;
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
};

function computeLuminanceProjections(rgba: Uint8ClampedArray, w: number, h: number) {
  const rowMean = new Float32Array(h);
  const colMean = new Float32Array(w);
  for (let y = 0; y < h; y++) {
    let rSum = 0;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = (rowOff + x) * 4;
      const lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
      rSum += lum;
      colMean[x] += lum;
    }
    rowMean[y] = rSum / Math.max(1, w);
  }
  for (let x = 0; x < w; x++) colMean[x] /= Math.max(1, h);
  return { rowMean, colMean };
}

function estimateShift1D(prev: Float32Array, curr: Float32Array, maxShift: number): number {
  const n = Math.min(prev.length, curr.length);
  const margin = Math.min(maxShift, Math.floor(n / 4));
  let bestShift = 0;
  let bestErr = Number.POSITIVE_INFINITY;
  for (let s = -margin; s <= margin; s++) {
    let err = 0;
    let count = 0;
    for (let i = margin; i < n - margin; i++) {
      const diff = curr[i + s] - prev[i];
      err += diff * diff;
      count++;
    }
    const mse = count > 0 ? err / count : Number.POSITIVE_INFINITY;
    if (mse < bestErr) {
      bestErr = mse;
      bestShift = s;
    }
  }
  return bestShift;
}

/**
 * Estimates frame-to-frame camera shake via 1D integral projection correlation,
 * computes a Gaussian-smoothed camera path, and outputs inverse counter-shake offsets.
 */
export function analyzeVideoStabilization(
  frames: SampledVideoFrame[],
  strength: StabilizationStrength
): ClipStabilization {
  if (strength === "off" || frames.length < 2) {
    return { enabled: false, strength: "off", zoomScale: 1, maxShakePx: 0, samples: [] };
  }

  const w = Math.max(16, frames[0].width);
  const h = Math.max(16, frames[0].height);
  const maxShiftX = Math.max(3, Math.round(w * 0.1));
  const maxShiftY = Math.max(3, Math.round(h * 0.1));

  const cumX: number[] = [0];
  const cumY: number[] = [0];
  let prevProj = computeLuminanceProjections(frames[0].rgba, w, h);

  for (let i = 1; i < frames.length; i++) {
    const currProj = computeLuminanceProjections(frames[i].rgba, w, h);
    const dx = estimateShift1D(prevProj.colMean, currProj.colMean, maxShiftX);
    const dy = estimateShift1D(prevProj.rowMean, currProj.rowMean, maxShiftY);
    cumX.push(cumX[i - 1] + dx);
    cumY.push(cumY[i - 1] + dy);
    prevProj = currProj;
  }

  const radius = strength === "minimal" ? 2 : strength === "recommended" ? 4 : 7;
  const maxCompPct = strength === "minimal" ? 2.2 : strength === "recommended" ? 4.5 : 7.0;
  const zoomScale = strength === "minimal" ? 1.05 : strength === "recommended" ? 1.1 : 1.15;

  const samples: StabilizationSample[] = [];
  let peakShake = 0;

  for (let i = 0; i < frames.length; i++) {
    let smoothX = 0;
    let smoothY = 0;
    let wSum = 0;
    for (let k = Math.max(0, i - radius); k <= Math.min(frames.length - 1, i + radius); k++) {
      const dist = (k - i) / Math.max(1, radius);
      const wt = Math.exp(-2 * dist * dist);
      smoothX += cumX[k] * wt;
      smoothY += cumY[k] * wt;
      wSum += wt;
    }
    smoothX /= Math.max(1e-6, wSum);
    smoothY /= Math.max(1e-6, wSum);

    const shakeX = cumX[i] - smoothX;
    const shakeY = cumY[i] - smoothY;
    peakShake = Math.max(peakShake, Math.hypot(shakeX, shakeY));

    const compXPct = Math.max(-maxCompPct, Math.min(maxCompPct, (-shakeX / w) * 100));
    const compYPct = Math.max(-maxCompPct, Math.min(maxCompPct, (-shakeY / h) * 100));
    samples.push({
      time: Number(frames[i].time.toFixed(3)),
      dxPct: Number(compXPct.toFixed(2)),
      dyPct: Number(compYPct.toFixed(2))
    });
  }

  return {
    enabled: true,
    strength,
    zoomScale,
    maxShakePx: Number(peakShake.toFixed(1)),
    samples
  };
}

export function evaluateStabilizationOffset(
  stab: ClipStabilization | undefined,
  elapsedSec: number
): { dxPct: number; dyPct: number; scale: number } {
  if (!stab || !stab.enabled || stab.strength === "off" || stab.samples.length === 0) {
    return { dxPct: 0, dyPct: 0, scale: 1 };
  }
  const pts = stab.samples;
  if (elapsedSec <= pts[0].time) {
    return { dxPct: pts[0].dxPct, dyPct: pts[0].dyPct, scale: stab.zoomScale || 1.08 };
  }
  const last = pts[pts.length - 1];
  if (elapsedSec >= last.time) {
    return { dxPct: last.dxPct, dyPct: last.dyPct, scale: stab.zoomScale || 1.08 };
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (elapsedSec >= a.time && elapsedSec <= b.time) {
      const k = (elapsedSec - a.time) / Math.max(0.001, b.time - a.time);
      return {
        dxPct: a.dxPct + (b.dxPct - a.dxPct) * k,
        dyPct: a.dyPct + (b.dyPct - a.dyPct) * k,
        scale: stab.zoomScale || 1.08
      };
    }
  }
  return { dxPct: 0, dyPct: 0, scale: stab.zoomScale || 1.08 };
}

// ── 15. OPTICAL CAMERA / POINT TRACKING ENGINE ─────────────────────────────
export function analyzeCameraTracking(
  frames: SampledVideoFrame[],
  targetXPct: number,
  targetYPct: number
): CameraTrackPoint[] {
  if (frames.length === 0) return [];
  const w = Math.max(16, frames[0].width);
  const h = Math.max(16, frames[0].height);
  const patchR = Math.max(3, Math.round(Math.min(w, h) * 0.1));
  const searchR = Math.max(4, Math.round(Math.min(w, h) * 0.16));

  let cx = Math.max(patchR, Math.min(w - patchR - 1, Math.round((targetXPct / 100) * w)));
  let cy = Math.max(patchR, Math.min(h - patchR - 1, Math.round((targetYPct / 100) * h)));

  const sampleLum = (rgba: Uint8ClampedArray, x: number, y: number) => {
    const idx = (y * w + x) * 4;
    return 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
  };

  const patchSize = (patchR * 2 + 1) * (patchR * 2 + 1);
  const refPatch = new Float32Array(patchSize);
  const fillPatch = (rgba: Uint8ClampedArray, px: number, py: number, out: Float32Array) => {
    let k = 0;
    for (let dy = -patchR; dy <= patchR; dy++) {
      for (let dx = -patchR; dx <= patchR; dx++) {
        out[k++] = sampleLum(rgba, px + dx, py + dy);
      }
    }
  };
  fillPatch(frames[0].rgba, cx, cy, refPatch);

  const points: CameraTrackPoint[] = [
    { time: Number(frames[0].time.toFixed(3)), x: Number(((cx / w) * 100).toFixed(2)), y: Number(((cy / h) * 100).toFixed(2)) }
  ];

  const currPatch = new Float32Array(patchSize);
  for (let f = 1; f < frames.length; f++) {
    const rgba = frames[f].rgba;
    let bestX = cx;
    let bestY = cy;
    let bestSad = Number.POSITIVE_INFINITY;

    const minX = Math.max(patchR, cx - searchR);
    const maxX = Math.min(w - patchR - 1, cx + searchR);
    const minY = Math.max(patchR, cy - searchR);
    const maxY = Math.min(h - patchR - 1, cy + searchR);

    for (let sy = minY; sy <= maxY; sy += 2) {
      for (let sx = minX; sx <= maxX; sx += 2) {
        let sad = 0;
        let k = 0;
        for (let dy = -patchR; dy <= patchR; dy++) {
          for (let dx = -patchR; dx <= patchR; dx++) {
            sad += Math.abs(sampleLum(rgba, sx + dx, sy + dy) - refPatch[k++]);
          }
        }
        const distPenalty = Math.hypot(sx - cx, sy - cy) * 1.2;
        if (sad + distPenalty < bestSad) {
          bestSad = sad + distPenalty;
          bestX = sx;
          bestY = sy;
        }
      }
    }

    cx = Math.round(cx * 0.25 + bestX * 0.75);
    cy = Math.round(cy * 0.25 + bestY * 0.75);
    fillPatch(rgba, cx, cy, currPatch);
    for (let k = 0; k < patchSize; k++) {
      refPatch[k] = refPatch[k] * 0.85 + currPatch[k] * 0.15;
    }

    points.push({
      time: Number(frames[f].time.toFixed(3)),
      x: Number(((cx / w) * 100).toFixed(2)),
      y: Number(((cy / h) * 100).toFixed(2))
    });
  }

  return points;
}

export function evaluateCameraTrackAtTime(
  track: ClipCameraTrack | undefined,
  elapsedSec: number
): { x: number; y: number; lockDxPct: number; lockDyPct: number; lockScale: number } | null {
  if (!track || !track.enabled || track.points.length === 0) return null;
  const pts = track.points;
  let x = pts[0].x;
  let y = pts[0].y;
  if (elapsedSec >= pts[pts.length - 1].time) {
    x = pts[pts.length - 1].x;
    y = pts[pts.length - 1].y;
  } else if (elapsedSec > pts[0].time) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (elapsedSec >= a.time && elapsedSec <= b.time) {
        const k = (elapsedSec - a.time) / Math.max(0.001, b.time - a.time);
        x = a.x + (b.x - a.x) * k;
        y = a.y + (b.y - a.y) * k;
        break;
      }
    }
  }
  const lockDxPct = Math.max(-18, Math.min(18, 50 - x));
  const lockDyPct = Math.max(-18, Math.min(18, 50 - y));
  return { x, y, lockDxPct, lockDyPct, lockScale: 1.18 };
}

// ── 16. DRIX STUDIO AUDIO GENERATOR (SYNTHESIZED BEDS, BEATS & AMBIENCE) ───
export type StudioAudioGenPresetId =
  | "lofi-beat"
  | "broadcast-bed"
  | "cinema-drone"
  | "tech-pulse"
  | "podcast-intro"
  | "sub-impact"
  | "riser-sweep"
  | "ambient-pad"
  | "studio-room"
  | "soft-rain";

export type StudioAudioGenPreset = {
  id: StudioAudioGenPresetId;
  label: string;
  category: "Music Bed" | "Rhythm" | "Cinema" | "Ambience";
  defaultBpm: number;
  defaultDuration: number;
  desc: string;
};

export const DRIX_AUDIO_GENERATOR_PRESETS: StudioAudioGenPreset[] = [
  { id: "lofi-beat", label: "Warm Lo-Fi Groove", category: "Rhythm", defaultBpm: 90, defaultDuration: 8, desc: "Warm electric chords + kick/snare pocket" },
  { id: "broadcast-bed", label: "Broadcast News Bed", category: "Music Bed", defaultBpm: 118, defaultDuration: 8, desc: "Tight newsroom pulse & muted brass bass" },
  { id: "cinema-drone", label: "Cinema Tension Drone", category: "Cinema", defaultBpm: 80, defaultDuration: 8, desc: "Deep dark sub drone & harmonic shimmer" },
  { id: "tech-pulse", label: "Modern Tech Pulse", category: "Rhythm", defaultBpm: 122, defaultDuration: 8, desc: "Driving arpeggiated synth & crisp hats" },
  { id: "podcast-intro", label: "Podcast Intro Chord", category: "Music Bed", defaultBpm: 100, defaultDuration: 6, desc: "Clean electric piano studio bumper" },
  { id: "sub-impact", label: "Sub-Bass Impact Hit", category: "Cinema", defaultBpm: 100, defaultDuration: 3, desc: "Deep theatrical boom & sub tail" },
  { id: "riser-sweep", label: "Cinematic Riser Sweep", category: "Cinema", defaultBpm: 120, defaultDuration: 4, desc: "Filtered build-up sweep for cuts" },
  { id: "ambient-pad", label: "Documentary Pad", category: "Ambience", defaultBpm: 85, defaultDuration: 10, desc: "Smooth warm atmospheric backing pad" },
  { id: "studio-room", label: "Warm Room Tone", category: "Ambience", defaultBpm: 80, defaultDuration: 8, desc: "Subtle natural noise floor for dialogue" },
  { id: "soft-rain", label: "Soft Studio Rain", category: "Ambience", defaultBpm: 80, defaultDuration: 10, desc: "Filtered pink-noise rain ambience" }
];

export function matchAudioPresetFromPrompt(prompt: string): StudioAudioGenPresetId {
  const q = prompt.toLowerCase();
  if (/rain|storm|water|nature/.test(q)) return "soft-rain";
  if (/room|tone|quiet|noise/.test(q)) return "studio-room";
  if (/news|broadcast|headline|report/.test(q)) return "broadcast-bed";
  if (/podcast|intro|bumper|jingle|chord/.test(q)) return "podcast-intro";
  if (/impact|boom|drop|hit|punch/.test(q)) return "sub-impact";
  if (/riser|build|sweep|whoosh|transition/.test(q)) return "riser-sweep";
  if (/drone|dark|tension|thriller|suspense/.test(q)) return "cinema-drone";
  if (/tech|fast|electronic|energetic|upbeat|pulse/.test(q)) return "tech-pulse";
  if (/ambient|pad|calm|doc|soft|chill/.test(q)) return "ambient-pad";
  return "lofi-beat";
}

/** Synthesizes real stereo 16-bit PCM WAV bytes for the Studio Audio Generator. */
export function generateStudioAudioTrackWav(
  presetId: StudioAudioGenPresetId,
  options?: { durationSec?: number; bpm?: number; tone?: "dark" | "neutral" | "bright"; sampleRate?: number }
): Uint8Array {
  const sr = options?.sampleRate ?? 22050;
  const dur = Math.max(2, Math.min(16, options?.durationSec ?? 6));
  const bpm = Math.max(70, Math.min(150, options?.bpm ?? 100));
  const toneMul = options?.tone === "dark" ? 0.85 : options?.tone === "bright" ? 1.15 : 1.0;
  const frames = Math.floor(sr * dur);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);

  const beatSec = 60 / bpm;
  let noiseState = 2463534242;
  const nextNoise = () => {
    noiseState ^= noiseState << 13;
    noiseState ^= noiseState >>> 17;
    noiseState ^= noiseState << 5;
    return ((noiseState >>> 0) / 4294967295) * 2 - 1;
  };
  let lpL = 0;
  let lpR = 0;

  for (let i = 0; i < frames; i++) {
    const t = i / sr;
    const beatPos = (t % beatSec) / beatSec;
    const barBeat = Math.floor(t / beatSec) % 4;
    const fadeIn = Math.min(1, t / 0.12);
    const fadeOut = Math.min(1, (dur - t) / 0.25);
    const env = fadeIn * fadeOut;

    let sL = 0;
    let sR = 0;

    if (presetId === "lofi-beat" || presetId === "podcast-intro") {
      const chords = [
        [220, 261.63, 329.63, 392.0],
        [174.61, 220, 261.63, 329.63],
        [196.0, 246.94, 293.66, 349.23],
        [164.81, 196.0, 246.94, 293.66]
      ];
      const chord = chords[Math.floor(t / (beatSec * 2)) % chords.length];
      const chordEnv = Math.exp(-((t % (beatSec * 2)) / (beatSec * 1.4)));
      for (let c = 0; c < chord.length; c++) {
        const f = chord[c] * toneMul;
        const val = Math.sin(2 * Math.PI * f * t + c * 0.4) * 0.14 * (0.55 + 0.45 * chordEnv);
        sL += val * (c % 2 === 0 ? 1.05 : 0.85);
        sR += val * (c % 2 === 0 ? 0.85 : 1.05);
      }
      if (presetId === "lofi-beat") {
        if (barBeat === 0 || barBeat === 2) {
          const kickT = beatPos * beatSec;
          const kickF = 115 * Math.exp(-kickT * 24) + 46;
          const kick = Math.sin(2 * Math.PI * kickF * kickT) * Math.exp(-kickT * 10) * 0.45;
          sL += kick;
          sR += kick;
        } else {
          const snT = beatPos * beatSec;
          const sn = nextNoise() * Math.exp(-snT * 22) * 0.22;
          sL += sn;
          sR += sn;
        }
      }
    } else if (presetId === "broadcast-bed" || presetId === "tech-pulse") {
      const step = Math.floor((t / beatSec) * 2) % 8;
      const arp = [146.83, 174.61, 220, 261.63, 220, 174.61, 196, 174.61];
      const freq = arp[step] * toneMul;
      const stepT = (t % (beatSec / 2)) / (beatSec / 2);
      const pluck = Math.sin(2 * Math.PI * freq * t) * Math.exp(-stepT * 5.5) * 0.28;
      const sub = Math.sin(2 * Math.PI * (73.42 * toneMul) * t) * 0.25;
      const hat = nextNoise() * Math.exp(-stepT * 24) * (presetId === "tech-pulse" ? 0.16 : 0.08);
      sL = pluck * 1.05 + sub + hat * 0.8;
      sR = pluck * 0.92 + sub + hat * 1.1;
    } else if (presetId === "cinema-drone" || presetId === "ambient-pad") {
      const base = (presetId === "cinema-drone" ? 55 : 130.81) * toneMul;
      const lfo = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.22 * t);
      sL =
        Math.sin(2 * Math.PI * base * t) * 0.3 +
        Math.sin(2 * Math.PI * base * 1.5 * t) * 0.18 * lfo +
        Math.sin(2 * Math.PI * base * 2.005 * t) * 0.12;
      sR =
        Math.sin(2 * Math.PI * base * 0.998 * t) * 0.3 +
        Math.sin(2 * Math.PI * base * 1.503 * t) * 0.18 * (1 - lfo * 0.4) +
        Math.sin(2 * Math.PI * base * 2.0 * t) * 0.12;
    } else if (presetId === "sub-impact") {
      const f = (120 * Math.exp(-t * 5.5) + 34) * toneMul;
      const body = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 1.6) * 0.72;
      const crack = nextNoise() * Math.exp(-t * 28) * 0.28;
      sL = body + crack;
      sR = body + crack * 0.9;
    } else if (presetId === "riser-sweep") {
      const p = t / dur;
      const f = (90 + p * p * 1200) * toneMul;
      const n = nextNoise() * p * 0.35;
      const tone = Math.sin(2 * Math.PI * f * t) * p * 0.35;
      sL = tone + n * 0.9;
      sR = tone + n * 1.1;
    } else {
      const alpha = presetId === "soft-rain" ? 0.14 * toneMul : 0.04;
      const gain = presetId === "soft-rain" ? 0.26 : 0.09;
      lpL += alpha * (nextNoise() - lpL);
      lpR += alpha * (nextNoise() - lpR);
      sL = lpL * gain;
      sR = lpR * gain;
    }

    left[i] = Math.max(-0.95, Math.min(0.95, sL * env));
    right[i] = Math.max(-0.95, Math.min(0.95, sR * env));
  }

  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = frames * numChannels * bytesPerSample;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  let pos = 44;
  for (let i = 0; i < frames; i++) {
    view.setInt16(pos, Math.round(left[i] * 32767), true);
    pos += 2;
    view.setInt16(pos, Math.round(right[i] * 32767), true);
    pos += 2;
  }
  return new Uint8Array(buf);
}

/**
 * Returns true when a sequence is a single unmodified clip with zero visual,
 * caption, audio, trim, speed, or overlay edits — meaning we can save the
 * original video file straight to the user's storage in <0.2s with ZERO rendering.
 */
export function canDirectDownloadOriginalClip(opts: {
  clipCount: number;
  singleClip?: {
    url?: string;
    matteColor?: string;
    trimStart: number;
    trimEnd: number;
    duration: number;
    speed: number;
    reversed?: boolean;
    chromaKey?: {enabled?:boolean};
    keyframes?: {enabled?:boolean};
    transitionIn?: string;
    color?: { preset?: string; exposure?: number; contrast?: number; saturation?: number; temperature?: number };
    effects?: { blur?: number; vignette?: number; grain?: number; glow?: number; chromatic?: number; motion?: string };
    transform?: { scale?: number; x?: number; y?: number; rotation?: number; opacity?: number; flipH?: boolean; flipV?: boolean };
    audio?: { muted?: boolean; volume?: number; voiceEffect?: string;fadeIn?:number;fadeOut?:number };
  };
  captionsCount: number;
  textLayersCount: number;
  overlaysCount: number;
  stickersCount: number;
  shapesCount: number;
  templateOverlaysCount: number;
  musicTracksCount: number;
  letterbox?: string;
  timecodeBurnIn?: boolean;
  mosaicCount?: number;
}): boolean {
  if (opts.clipCount !== 1 || !opts.singleClip) return false;
  const c = opts.singleClip;
  if (!c.url || c.matteColor || c.chromaKey?.enabled || c.keyframes?.enabled) return false;
  if (
    opts.captionsCount > 0 ||
    opts.textLayersCount > 0 ||
    opts.overlaysCount > 0 ||
    opts.stickersCount > 0 ||
    opts.shapesCount > 0 ||
    opts.templateOverlaysCount > 0 ||
    opts.musicTracksCount > 0 ||
    (opts.letterbox && opts.letterbox !== "none") ||
    opts.timecodeBurnIn ||
    (opts.mosaicCount ?? 0) > 0
  ) {
    return false;
  }
  if (c.trimStart > 0.15) return false;
  if (c.duration > 0 && c.trimEnd > 0 && Math.abs(c.trimEnd - c.duration) > 0.25) return false;
  if (Math.abs((c.speed || 1) - 1) > 0.01 || c.reversed) return false;
  if (c.transitionIn && c.transitionIn !== "none") return false;
  if (
    c.color &&
    ((c.color.preset && c.color.preset !== "Original") ||
      Math.abs(c.color.exposure ?? 0) > 0.5 ||
      Math.abs(c.color.contrast ?? 0) > 0.5 ||
      Math.abs(c.color.saturation ?? 0) > 0.5 ||
      Math.abs(c.color.temperature ?? 0) > 0.5)
  ) {
    return false;
  }
  if (
    c.effects &&
    ((c.effects.blur ?? 0) > 0 ||
      (c.effects.vignette ?? 0) > 0 ||
      (c.effects.grain ?? 0) > 0 ||
      (c.effects.glow ?? 0) > 0 ||
      (c.effects.chromatic ?? 0) > 0 ||
      (c.effects.motion && c.effects.motion !== "none"))
  ) {
    return false;
  }
  if (
    c.transform &&
    (Math.abs((c.transform.scale ?? 100) - 100) > 0.5 ||
      Math.abs(c.transform.x ?? 0) > 0.5 ||
      Math.abs(c.transform.y ?? 0) > 0.5 ||
      Math.abs(c.transform.rotation ?? 0) > 0.5 ||
      Math.abs((c.transform.opacity ?? 100) - 100) > 0.5 ||
      c.transform.flipH ||
      c.transform.flipV)
  ) {
    return false;
  }
  if (
    c.audio &&
    (c.audio.muted || (c.audio.fadeIn??0)>0 || (c.audio.fadeOut??0)>0 ||
      Math.abs((c.audio.volume ?? 1) - 1) > 0.05 ||
      (c.audio.voiceEffect && c.audio.voiceEffect !== "none"))
  ) {
    return false;
  }
  return true;
}
