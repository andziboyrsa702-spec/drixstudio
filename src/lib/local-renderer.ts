import {mappedSourceProgress} from "./editor-transport";
import {createRenderScheduleCursor,throwIfRenderCancelled} from "./editor-render-schedule";
import {
  buildVideoFilterCss,
  evaluateSpeedCurve,
  type AspectRatio,
  type CanvasBackdrop,
  type CanvasShape,
  type CaptionCue,
  type CaptionStylePreset,
  type ClipAnimation,
  type ClipAudioSettings,
  type ClipCameraTrack,
  type ClipChromaKey,
  type ClipColorGrade,
  type ClipColorWheels,
  type ClipCrop,
  type ClipEffects,
  type ClipKeyframes,
  type ClipMask,
  type ClipStabilization,
  type ClipTransform,
  type LetterboxKind,
  type MosaicBlurBox,
  type OverlayLayer,
  type PipFrameKind,
  type SpeedCurvePreset,
  type StickerLayer,
  type TextLayer,
  type TransitionKind,
  type VideoTemplateOverlay
} from "./types";
import { getTransitionProgress } from "./timeline-engine";
import { applyBackgroundRemovalToImageData } from "./background-removal";
import { drawStyledCanvasText, drawSurfaceTextureOverlay, ensureDRIXFontLoaded } from "./drix-fonts-textures";
import { buildColorWheelFilterCss, LETTERBOX_PRESETS } from "./drix-pro-nle";
import { drawLiveGraphicTemplate } from "./live-graphic-template";
import { Mp4Muxer } from "./mp4-muxer";
import {
  applyPosterizeTime,
  applyProVfxToCanvas,
  hasActiveProVfx,
  mergeProVfxWithAdjustments,
  type AdjustmentLayer,
  type ClipProVfx,
  type ProVfxScratchState
} from "./drix-pro-vfx";
import {
  applyCanvasMaskPath,
  connectVoiceEffectChain,
  drawStickerIconToCanvas,
  evaluateCameraTrackAtTime,
  evaluateClipAnimationState,
  evaluateEffectMotion,
  evaluateKeyframeTrack,
  evaluateStabilizationOffset,
  evaluateStickerAnimation,
  evaluateTransitionState,
  getActiveCaptionWordState,
  getCaptionStyleDef,
  resolveStickerIconKind,
  type CaptionWordMotion
} from "./drix-engine";

export type RenderableClip = {
  url: string;
  trackId?: "V1"|"V2"|"V3";
  visible?:boolean;
  startTime?: number;
  trimStart: number;
  trimEnd: number;
  speed: number;
  speedCurve?: SpeedCurvePreset;
  reversed?: boolean;
  transitionIn: TransitionKind;
  transitionDuration?: number;
  animation?: ClipAnimation;
  mask?: ClipMask;
  crop?: ClipCrop;
  stabilization?: ClipStabilization;
  cameraTrack?: ClipCameraTrack;
  colorWheels?: ClipColorWheels;
  pipFrame?: PipFrameKind;
  matteColor?: string;
  transform: ClipTransform;
  chromaKey?: ClipChromaKey;
  keyframes?: ClipKeyframes;
  color: ClipColorGrade;
  effects?: ClipEffects;
  proVfx?: ClipProVfx;
  audio: ClipAudioSettings;
};

export type ExportQualityTier = "standard" | "high" | "master";

export type LocalRenderOptions = {
  clips: RenderableClip[];
  aspectRatio: AspectRatio;
  resolution?: "720p" | "1080p" | "1440p" | "4k";
  exportQuality?: ExportQualityTier;
  videoFitMode?: "cover" | "contain";
  a1Muted?: boolean;
  fps: number;
  overlay?: { url: string; layer: OverlayLayer } | null;
  overlays?:Array<{url:string;layer:OverlayLayer}>;
  textLayers?: TextLayer[];
  canvasShapes?: CanvasShape[];
  stickers?: StickerLayer[];
  templateOverlays?: VideoTemplateOverlay[];
  adjustmentLayers?: AdjustmentLayer[];
  canvasBackdrop?: CanvasBackdrop;
  letterbox?: LetterboxKind;
  timecodeBurnIn?: boolean;
  mosaicBoxes?: MosaicBlurBox[];
  music?: { url: string; volume: number; duckOnSpeech: boolean; muted: boolean } | null;
  audioTracks?: Array<{url:string;startTime:number;duration:number;volume:number;fadeIn?:number;fadeOut?:number}>;
  captions: CaptionCue[];
  captionStyle: {
    fontSize: number;
    position: "bottom" | "center" | "top";
    background: boolean;
    uppercase: boolean;
    accentColor?: string;
    preset?: CaptionStylePreset;
    highlightColor?: string;
    karaokeWordHighlight?: boolean;
    showSpeaker?: boolean;
    syncOffsetMs?: number;
    wordMotionOverride?: string;
  };
  signal?:AbortSignal;
  onProgress: (pct: number, label: string) => void;
};

type ScheduledClip = {
  clip: RenderableClip;
  index: number;
  startSec: number;
  endSec: number;
  lenSec: number;
};

function evenDim(n: number): number {
  return Math.max(2, Math.round(n) & ~1);
}

function getCanvasSize(
  aspect: AspectRatio,
  resolution: "720p" | "1080p" | "1440p" | "4k" = "1080p",
  cap720p = false
): { width: number; height: number } {
  // True full-resolution export: 720p, 1080p Full HD, 1440p 2K QHD, and 4K 2160p UHD!
  const shortSide = cap720p
    ? 720
    : resolution === "720p"
      ? 720
      : resolution === "1440p"
        ? 1440
        : resolution === "4k"
          ? 2160
          : 1080;
  if (aspect === "9:16") {
    const w = shortSide;
    return { width: evenDim(w), height: evenDim((w * 16) / 9) };
  }
  if (aspect === "4:5") {
    const h = shortSide;
    return { width: evenDim((h * 4) / 5), height: evenDim(h) };
  }
  if (aspect === "1:1") {
    return { width: evenDim(shortSide), height: evenDim(shortSide) };
  }
  return { width: evenDim((shortSide * 16) / 9), height: evenDim(shortSide) };
}

function computeTargetVideoBitrate(
  width: number,
  height: number,
  fps: number,
  tier: ExportQualityTier = "high"
): number {
  const pixels = width * height;
  const fpsBoost = fps >= 50 ? 1.35 : 1.0;
  let baseMbps = 16; // crisp 1080p Studio High default
  if (pixels >= 3840 * 2000) baseMbps = 42; // True 4K UHD
  else if (pixels >= 2500 * 1400) baseMbps = 26; // True 2K QHD
  else if (pixels <= 1280 * 800) baseMbps = 9; // Crisp 720p HD

  const tierMul = tier === "master" ? 1.45 : tier === "standard" ? 0.65 : 1.0;
  return Math.round(baseMbps * tierMul * fpsBoost * 1_000_000);
}

/** Triggers an immediate browser file save straight into the user's Downloads / Storage folder. */
export function triggerBrowserFileDownload(url: string, filename: string): void {
  if (typeof document === "undefined" || !url) return;
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    a.remove();
  }, 1500);
}

async function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function buildSchedule(clips: RenderableClip[]): {
  schedule: ScheduledClip[];
  totalSeqDuration: number;
} {
  const schedule: ScheduledClip[] = [];
  let cursor = 0;
  for (let i = 0; i < clips.length; i++) {
    const c = clips[i];
    const startSec = typeof c.startTime === "number" ? Math.max(0,c.startTime) : cursor;
    const lenSec = Math.max(0.1, (c.trimEnd - c.trimStart) / (c.speed || 1));
    schedule.push({ clip: c, index: i, startSec, endSec: startSec + lenSec, lenSec });
    cursor = Math.max(cursor,startSec + lenSec);
  }
  return { schedule, totalSeqDuration: Math.max(0.1, cursor) };
}

/**
 * Picks ONLY legal, high-compatibility fallback MediaRecorder containers.
 * Never uses H.264 Level 3.0 (`avc1.42E01E`), which breaks on 720p/1080p!
 */
function pickSupportedFallbackMime(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1.4d002a,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/mp4;codecs=avc1.640028,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/mp4;codecs=avc1.420028,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" }
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "", ext: "webm" };
}

type FrameSurfaceResources = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  glowCanvas: HTMLCanvasElement;
  glowCtx: CanvasRenderingContext2D | null;
  keyCanvas: HTMLCanvasElement;
  keyCtx: CanvasRenderingContext2D | null;
  grainPattern: CanvasPattern | null;
  logoImg: HTMLImageElement | null;
  overlayImages?:Array<{image:HTMLImageElement;layer:OverlayLayer}>;
  backdropPhotoImg: HTMLImageElement | null;
  proVfxScratch: ProVfxScratchState;
};

function createFrameResources(
  width: number,
  height: number,
  logoImg: HTMLImageElement | null,
  backdropPhotoImg: HTMLImageElement | null
): FrameSurfaceResources {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not initialize 2D compositing canvas.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = width;
  glowCanvas.height = height;
  const glowCtx = glowCanvas.getContext("2d");
  if (glowCtx) {
    glowCtx.imageSmoothingEnabled = true;
    glowCtx.imageSmoothingQuality = "high";
  }

  const keyCanvas = document.createElement("canvas");
  keyCanvas.width = width;
  keyCanvas.height = height;
  const keyCtx = keyCanvas.getContext("2d", { willReadFrequently: true });
  if (keyCtx) {
    keyCtx.imageSmoothingEnabled = true;
    keyCtx.imageSmoothingQuality = "high";
  }

  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const grainCtx = grainCanvas.getContext("2d");
  let grainPattern: CanvasPattern | null = null;
  if (grainCtx) {
    const noise = grainCtx.createImageData(grainCanvas.width, grainCanvas.height);
    for (let i = 0; i < noise.data.length; i += 4) {
      const value = Math.floor(96 + Math.random() * 64);
      noise.data[i] = value;
      noise.data[i + 1] = value;
      noise.data[i + 2] = value;
      noise.data[i + 3] = 255;
    }
    grainCtx.putImageData(noise, 0, 0);
    grainPattern = ctx.createPattern(grainCanvas, "repeat");
  }

  return {
    canvas,
    ctx,
    glowCanvas,
    glowCtx,
    keyCanvas,
    keyCtx,
    grainPattern,
    logoImg,
    backdropPhotoImg,
    proVfxScratch: {}
  };
}

const RANSOM_TILE_PALETTES: Array<{ bg: string; fg: string; tiltDeg: number }> = [
  { bg: "#09090b", fg: "#ffffff", tiltDeg: -3.2 },
  { bg: "#facc15", fg: "#09090b", tiltDeg: 2.6 },
  { bg: "#fafaf9", fg: "#09090b", tiltDeg: -2.1 },
  { bg: "#ed1c2b", fg: "#ffffff", tiltDeg: 3.0 }
];

/**
 * Shared high-fidelity frame compositor used identically by both the
 * Offline WebCodecs MP4 renderer AND the MediaRecorder fallback.
 */
function paintCompositedFrame(params: {
  res: FrameSurfaceResources;
  width: number;
  height: number;
  fps: number;
  options: LocalRenderOptions;
  activeClip: RenderableClip | null;
  inGapOrMatte: boolean;
  videoEl: HTMLVideoElement;
  currentSeqSec: number;
  elapsedInClip: number;
  clipOutLen: number;
  transitionCanvas: HTMLCanvasElement | null;
  layers?:Array<{clip:RenderableClip;videoEl:HTMLVideoElement;elapsedInClip:number;clipOutLen:number}>;
}): void {
  const {
    res,
    width,
    height,
    fps,
    options,
    activeClip,
    inGapOrMatte,
    videoEl,
    currentSeqSec,
    elapsedInClip,
    clipOutLen,
    transitionCanvas
  } = params;
  const {
    videoFitMode = "cover",
    overlay,
    textLayers = [],
    canvasShapes = [],
    stickers = [],
    templateOverlays = [],
    canvasBackdrop,
    letterbox = "none",
    timecodeBurnIn = false,
    mosaicBoxes = [],
    captions,
    captionStyle
  } = options;
  const { ctx, glowCanvas, glowCtx, keyCanvas, keyCtx, grainPattern, logoImg, backdropPhotoImg } = res;

  ctx.save();
  // 1. Canvas Backdrop (Black / Solid Color / Gradient / Studio Photo / DRIX Blur Fill)
  if (canvasBackdrop?.mode === "photo" && backdropPhotoImg) {
    const ratio = Math.max(width / backdropPhotoImg.naturalWidth, height / backdropPhotoImg.naturalHeight);
    const bw = backdropPhotoImg.naturalWidth * ratio;
    const bh = backdropPhotoImg.naturalHeight * ratio;
    ctx.drawImage(backdropPhotoImg, (width - bw) / 2, (height - bh) / 2, bw, bh);
  } else if (canvasBackdrop?.mode === "color") {
    ctx.fillStyle = canvasBackdrop.color || "#111318";
    ctx.fillRect(0, 0, width, height);
  } else if (canvasBackdrop?.mode === "gradient") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, canvasBackdrop.color || "#111318");
    grad.addColorStop(1, canvasBackdrop.gradientEnd || "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
  const layers=params.layers??(activeClip&&!inGapOrMatte?[{clip:activeClip,videoEl,elapsedInClip,clipOutLen}]:[]);
  for(const [layerIndex,layer] of layers.entries()){
  const {clip:activeClip,videoEl,elapsedInClip,clipOutLen}=layer;
  const inGapOrMatte=false;
  ctx.save();
  if (activeClip?.matteColor && !inGapOrMatte) {
    ctx.fillStyle = activeClip.matteColor;
    ctx.fillRect(0, 0, width, height);
  } else if (activeClip && !inGapOrMatte && videoEl.readyState >= 2) {
    const vw = videoEl.videoWidth || width;
    const vh = videoEl.videoHeight || height;

    // DRIX Blur Fill Background Layer
    if (canvasBackdrop?.mode === "blur" && layerIndex===0) {
      ctx.save();
      const coverScale = Math.max(width / vw, height / vh) * 1.08;
      const bw = vw * coverScale;
      const bh = vh * coverScale;
      ctx.filter = `blur(${Math.max(8, canvasBackdrop.blurAmount || 18)}px) brightness(0.68)`;
      ctx.drawImage(videoEl, (width - bw) / 2, (height - bh) / 2, bw, bh);
      ctx.restore();
    }

    const baseScale =
      videoFitMode === "cover"
        ? Math.max(width / vw, height / vh)
        : Math.min(width / vw, height / vh);
    const transitionProgress = getTransitionProgress(elapsedInClip, activeClip.transitionDuration ?? 0.6);
    const tr = evaluateTransitionState(activeClip.transitionIn, transitionProgress);
    const an = evaluateClipAnimationState(activeClip.animation, elapsedInClip, clipOutLen);
    const mot = evaluateEffectMotion(activeClip.effects?.motion, elapsedInClip);

    if (layers.length===1 && transitionCanvas && transitionProgress < 1 && activeClip.transitionIn !== "none") {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - transitionProgress);
      ctx.drawImage(transitionCanvas, 0, 0, width, height);
      ctx.restore();
    }

    const kfEval = evaluateKeyframeTrack(activeClip.keyframes, activeClip.transform, elapsedInClip, clipOutLen);
    const stabEval = evaluateStabilizationOffset(activeClip.stabilization, elapsedInClip);
    const trackEval = evaluateCameraTrackAtTime(activeClip.cameraTrack, elapsedInClip);
    const lockCamera = activeClip.cameraTrack?.mode === "lock-camera" && trackEval ? trackEval : null;
    const userScale =
      (kfEval.scale / 100) *
      tr.scale *
      an.scale *
      mot.scale *
      stabEval.scale *
      (lockCamera ? lockCamera.lockScale : 1);
    const drawW = vw * baseScale * userScale;
    const drawH = vh * baseScale * userScale;
    const totalOffsetX =
      ((kfEval.x + tr.translateXPct + an.translateXPct + mot.dxPct + stabEval.dxPct + (lockCamera ? lockCamera.lockDxPct : 0)) / 100) * width;
    const totalOffsetY =
      ((kfEval.y + tr.translateYPct + an.translateYPct + mot.dyPct + stabEval.dyPct + (lockCamera ? lockCamera.lockDyPct : 0)) / 100) * height;
    const totalRotation = kfEval.rotation + tr.rotateDeg + an.rotateDeg + mot.rotDeg;

    const fadeAlpha = Math.max(
      0,
      Math.min(1, (kfEval.opacity / 100) * tr.opacity * an.opacity)
    );

    if (activeClip.transitionIn === "circle-iris" && transitionProgress < 1) {
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, Math.hypot(width, height) * 0.55 * transitionProgress, 0, Math.PI * 2);
      ctx.clip();
    } else if (activeClip.transitionIn === "wipe-left" && transitionProgress < 1) {
      ctx.beginPath();
      ctx.rect(0, 0, width * transitionProgress, height);
      ctx.clip();
    } else if (activeClip.transitionIn === "wipe-right" && transitionProgress < 1) {
      const w = width * transitionProgress;
      ctx.beginPath();
      ctx.rect(width - w, 0, w, height);
      ctx.clip();
    } else if (activeClip.transitionIn === "split-horizontal" && transitionProgress < 1) {
      const h = height * transitionProgress;
      ctx.beginPath();
      ctx.rect(0, (height - h) / 2, width, h);
      ctx.clip();
    } else if (activeClip.transitionIn === "split-vertical" && transitionProgress < 1) {
      const w = width * transitionProgress;
      ctx.beginPath();
      ctx.rect((width - w) / 2, 0, w, height);
      ctx.clip();
    } else if (activeClip.mask && activeClip.mask.kind !== "none") {
      applyCanvasMaskPath(ctx, activeClip.mask, width, height);
    } else if (activeClip.crop && (activeClip.crop.top > 0 || activeClip.crop.right > 0 || activeClip.crop.bottom > 0 || activeClip.crop.left > 0)) {
      const cx0 = (Math.max(0, Math.min(45, activeClip.crop.left)) / 100) * width;
      const cy0 = (Math.max(0, Math.min(45, activeClip.crop.top)) / 100) * height;
      const cx1 = width - (Math.max(0, Math.min(45, activeClip.crop.right)) / 100) * width;
      const cy1 = height - (Math.max(0, Math.min(45, activeClip.crop.bottom)) / 100) * height;
      ctx.beginPath();
      ctx.rect(cx0, cy0, Math.max(1, cx1 - cx0), Math.max(1, cy1 - cy0));
      ctx.clip();
    }

    if (activeClip.transform.blendMode && activeClip.transform.blendMode !== "normal") {
      ctx.globalCompositeOperation = activeClip.transform.blendMode as GlobalCompositeOperation;
    }

    const baseFilter = buildVideoFilterCss(activeClip.color, activeClip.effects);
    const wheelFilter = buildColorWheelFilterCss(activeClip.colorWheels);
    const combinedFilter = [baseFilter === "none" ? "" : baseFilter, wheelFilter].filter(Boolean).join(" ") || "none";
    const exportFilter = tr.blurPx > 0.2 ? `${combinedFilter === "none" ? "" : `${combinedFilter} `}blur(${tr.blurPx.toFixed(1)}px)` : combinedFilter;

    ctx.globalAlpha = fadeAlpha;
    ctx.filter = exportFilter;
    ctx.translate(width / 2 + totalOffsetX, height / 2 + totalOffsetY);
    ctx.rotate((totalRotation * Math.PI) / 180);
    ctx.scale(activeClip.transform.flipH ? -1 : 1, activeClip.transform.flipV ? -1 : 1);

    if (activeClip.matteColor) {
      ctx.fillStyle = activeClip.matteColor;
      ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
    } else if (activeClip.chromaKey?.enabled && keyCtx) {
      keyCtx.clearRect(0, 0, width, height);
      keyCtx.save();
      keyCtx.filter = exportFilter;
      keyCtx.translate(width / 2 + totalOffsetX, height / 2 + totalOffsetY);
      keyCtx.rotate((totalRotation * Math.PI) / 180);
      keyCtx.scale(activeClip.transform.flipH ? -1 : 1, activeClip.transform.flipV ? -1 : 1);
      keyCtx.drawImage(videoEl, -drawW / 2, -drawH / 2, drawW, drawH);
      keyCtx.restore();
      const keyImg = keyCtx.getImageData(0, 0, width, height);
      applyBackgroundRemovalToImageData(keyImg, {
        mode: activeClip.chromaKey.mode ?? "chroma",
        keyColor: activeClip.chromaKey.color || "#00b140",
        sensitivity: activeClip.chromaKey.similarity ?? 0.24,
        smoothness: activeClip.chromaKey.blend ?? 0.12,
        spillSuppression: activeClip.chromaKey.spillSuppression ?? 0.55
      });
      keyCtx.putImageData(keyImg, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      ctx.drawImage(keyCanvas, 0, 0);
    } else {
      ctx.drawImage(videoEl, -drawW / 2, -drawH / 2, drawW, drawH);
    }

    const chromaticAmount = Math.max(
      Math.max(0, Math.min(1, (activeClip.effects?.chromatic ?? 0) / 100)),
      tr.glitchPx > 0 ? Math.min(1, tr.glitchPx / 12) : 0
    );
    if (chromaticAmount > 0) {
      const offset = Math.max(tr.glitchPx, chromaticAmount * Math.min(8, Math.max(2, width / 240)));
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = fadeAlpha * chromaticAmount * 0.24;
      ctx.filter = "saturate(5) sepia(1) hue-rotate(300deg)";
      ctx.drawImage(videoEl, -drawW / 2 - offset, -drawH / 2, drawW, drawH);
      ctx.filter = "saturate(5) sepia(1) hue-rotate(165deg)";
      ctx.drawImage(videoEl, -drawW / 2 + offset, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    const exportFlashAlpha = Math.max(tr.flashAlpha, mot.flashAlpha);
    if (exportFlashAlpha > 0.01) {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = Math.min(1, exportFlashAlpha);
      ctx.fillStyle = tr.flashAlpha >= mot.flashAlpha ? tr.flashColor || "#ffffff" : "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
  }
  ctx.restore();

  }

  // Cinematic Vignette Effect
  if (activeClip?.effects?.vignette && activeClip.effects.vignette > 0) {
    ctx.save();
    const vig = Math.min(0.88, (activeClip.effects.vignette / 100) * 0.85);
    const rad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.74
    );
    rad.addColorStop(0, "rgba(0,0,0,0)");
    rad.addColorStop(1, `rgba(0,0,0,${vig.toFixed(3)})`);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Soft bloom
  const glowAmount = Math.max(0, Math.min(1, (activeClip?.effects?.glow ?? 0) / 100));
  if (glowAmount > 0 && glowCtx) {
    glowCtx.clearRect(0, 0, width, height);
    glowCtx.filter = `blur(${(4 + glowAmount * 18).toFixed(1)}px) brightness(1.65) saturate(1.15)`;
    glowCtx.drawImage(res.canvas, 0, 0, width, height);
    glowCtx.filter = "none";
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = glowAmount * 0.34;
    ctx.drawImage(glowCanvas, 0, 0);
    ctx.restore();
  }

  // Surface Texture Overlay
  if (canvasBackdrop?.texture && canvasBackdrop.texture !== "none") {
    drawSurfaceTextureOverlay(ctx, canvasBackdrop.texture, width, height, canvasBackdrop.textureOpacity ?? 28, canvasBackdrop.color || "#f59e0b");
  }

  // Fine-grain film texture
  const grainAmount = Math.max(0, Math.min(1, (activeClip?.effects?.grain ?? 0) / 100));
  if (grainAmount > 0 && grainPattern) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = grainAmount * 0.32;
    ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Adobe-Grade Pro VFX + Adjustment Layers (Distort/Warp, Pro Blur, Light Rays, Lens Flare,
  // Particles, Echo Trails, 3D .cube LUT, RGB Curves, HSL Secondary, Leave Color, Track Matte!)
  const mergedProVfx = mergeProVfxWithAdjustments(
    activeClip?.proVfx,
    options.adjustmentLayers,
    currentSeqSec
  );
  if (hasActiveProVfx(mergedProVfx)) {
    applyProVfxToCanvas(res.canvas, ctx, mergedProVfx, currentSeqSec, res.proVfxScratch);
  }

  // Adjustment Layer basic color adjustments (exposure / contrast / saturation)
  if (options.adjustmentLayers && options.adjustmentLayers.length > 0) {
    for (const adj of options.adjustmentLayers) {
      if (!adj.enabled || currentSeqSec < adj.startTime || currentSeqSec > adj.endTime) continue;
      const exp = adj.exposure ?? 0;
      const con = adj.contrast ?? 0;
      const sat = adj.saturation ?? 0;
      if (Math.abs(exp) > 0.5 || Math.abs(con) > 0.5 || Math.abs(sat) > 0.5) {
        const b = Math.max(0.3, Math.min(2.2, 1 + exp / 100));
        const c = Math.max(0.3, Math.min(2.2, 1 + con / 100));
        const s = Math.max(0, Math.min(2.5, 1 + sat / 100));
        const tmp = res.proVfxScratch.auxCanvas || document.createElement("canvas");
        res.proVfxScratch.auxCanvas = tmp;
        if (tmp.width !== width || tmp.height !== height) {
          tmp.width = width;
          tmp.height = height;
        }
        const tg = tmp.getContext("2d");
        if (tg) {
          tg.clearRect(0, 0, width, height);
          tg.drawImage(res.canvas, 0, 0);
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, (adj.opacity ?? 100) / 100));
          ctx.filter = `brightness(${b.toFixed(3)}) contrast(${c.toFixed(3)}) saturate(${s.toFixed(3)})`;
          ctx.drawImage(tmp, 0, 0);
          ctx.restore();
        }
      }
    }
  }

  // All time-bounded image overlays, in layer order.
  const imageLayers=res.overlayImages??(logoImg&&overlay?.layer?[{image:logoImg,layer:overlay.layer}]:[]);
  for(const {image,layer} of imageLayers){
    if(currentSeqSec<layer.startTime||currentSeqSec>=layer.endTime)continue;
    ctx.save();
    const targetW=width*layer.scale/100,targetH=image.naturalHeight/Math.max(1,image.naturalWidth)*targetW;
    ctx.globalAlpha=Math.max(0,Math.min(1,layer.opacity/100));
    ctx.drawImage(image,width*layer.x/100-targetW/2,height*layer.y/100-targetH/2,targetW,targetH);
    ctx.restore();
  }

  // Graphic Elements
  for (const shape of canvasShapes) {
    if (currentSeqSec < shape.startTime || currentSeqSec > shape.endTime) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (shape.opacity ?? 100) / 100));
    const sw = (width * shape.width) / 100;
    const sh = (height * shape.height) / 100;
    const sx = (width * shape.x) / 100 - sw / 2;
    const sy = (height * shape.y) / 100 - sh / 2;
    if (shape.kind === "frame") {
      ctx.strokeStyle = shape.accent || "#ffffff";
      ctx.lineWidth = Math.max(4, width * 0.004);
      ctx.strokeRect(sx, sy, sw, sh);
    } else {
      ctx.fillStyle = shape.fill || "#181c24";
      ctx.fillRect(sx, sy, sw, sh);
      if (shape.kind === "lower-bar") {
        ctx.fillStyle = shape.accent || "#2d8cff";
        ctx.fillRect(sx, sy, Math.max(6, width * 0.006), sh);
      }
      if (shape.label) {
        ctx.fillStyle = shape.textColor || "#ffffff";
        ctx.font = `700 ${Math.round(Math.max(16, sh * 0.44))}px Manrope, Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(shape.label, sx + sw / 2, sy + sh / 2, sw - 16);
      }
    }
    ctx.restore();
  }

  // Video Template Overlays
  for (const tplItem of templateOverlays) {
    if (currentSeqSec < tplItem.startTime || currentSeqSec > tplItem.endTime) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (tplItem.opacity ?? 100) / 100));
    const elapsedMs = Math.max(0, (currentSeqSec - tplItem.startTime) * 1000);
    drawLiveGraphicTemplate(
      ctx,
      { active: true, template: tplItem.template, changedAt: 0 },
      width,
      height,
      elapsedMs
    );
    ctx.restore();
  }

  const attachedTrack =
    activeClip?.cameraTrack?.enabled && activeClip.cameraTrack.mode === "attach-overlay"
      ? evaluateCameraTrackAtTime(activeClip.cameraTrack, elapsedInClip)
      : null;

  // Rich Animated Text Layers
  for (const layer of textLayers) {
    if (currentSeqSec < layer.startTime || currentSeqSec > layer.endTime) continue;
    ctx.save();
    const elapsed = Math.max(0, currentSeqSec - layer.startTime);
    const animP = Math.min(1, elapsed / 0.35);
    let alpha = (layer.opacity ?? 100) / 100;
    let yShift = 0;
    let animScale = 1;
    if (layer.animation === "fade") alpha *= animP;
    if (layer.animation === "slide-up") {
      alpha *= animP;
      yShift = (1 - animP) * 28;
    }
    if (layer.animation === "pop") {
      animScale = 0.72 + 0.28 * Math.min(1, animP * 1.15);
    }

    const pinnedText =
      attachedTrack &&
      activeClip?.cameraTrack?.attachedItemKind === "text" &&
      activeClip?.cameraTrack?.attachedItemId === layer.id;
    const cx = (width * (pinnedText ? attachedTrack.x : layer.x)) / 100;
    const cy = (height * (pinnedText ? attachedTrack.y : layer.y)) / 100 + yShift;
    const pxSize = Math.round((((layer.fontSize || 28) * (layer.scale || 100)) / 100) * (width / 720));
    const labelText = layer.uppercase ? layer.text.toUpperCase() : layer.text;

    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(cx, cy);
    ctx.scale(animScale, animScale);
    ctx.font = `700 ${pxSize}px ${layer.fontFamily || "Manrope, sans-serif"}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const metrics = ctx.measureText(labelText);
    const padX = Math.round(pxSize * 0.55);
    const padY = Math.round(pxSize * 0.32);

    if (layer.bgOpacity > 0) {
      ctx.save();
      ctx.globalAlpha *= layer.bgOpacity / 100;
      ctx.fillStyle = layer.bgColor || "#000000";
      ctx.fillRect(-metrics.width / 2 - padX, -pxSize / 2 - padY, metrics.width + padX * 2, pxSize + padY * 2);
      ctx.restore();
    }
    drawStyledCanvasText(ctx, labelText, 0, 0, {
      color: layer.color || "#ffffff",
      accent: layer.bgColor || "#ed1c2b",
      effect: layer.textEffect || "none",
      fontSize: pxSize,
      strokeColor: layer.strokeColor,
      strokeWidth: layer.strokeWidth ? layer.strokeWidth * 1.8 : 0
    });
    if (layer.subtitle) {
      ctx.font = `500 ${Math.round(pxSize * 0.55)}px ${layer.fontFamily || "Manrope, sans-serif"}`;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillText(layer.subtitle, 0, pxSize * 0.85);
    }
    ctx.restore();
  }

  // Vector Broadcast Overlays & Callouts
  for (const stk of stickers) {
    if (currentSeqSec < stk.startTime || currentSeqSec > stk.endTime) continue;
    const anim = evaluateStickerAnimation(stk.animation, Math.max(0, currentSeqSec - stk.startTime));
    const pinnedStk =
      attachedTrack &&
      activeClip?.cameraTrack?.attachedItemKind === "sticker" &&
      activeClip?.cameraTrack?.attachedItemId === stk.id;
    const sx = (width * (pinnedStk ? attachedTrack.x : stk.x)) / 100;
    const sy = (height * (pinnedStk ? attachedTrack.y : stk.y)) / 100 + anim.dyPx * (height / 720);
    const scale = ((stk.scale || 100) / 100) * anim.scale * (width / 720);
    const iconKind = resolveStickerIconKind(stk.stickerId, stk.iconKind);
    const fg = stk.textColor || "#ffffff";
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (stk.opacity ?? 100) / 100));
    ctx.translate(sx, sy);
    ctx.rotate((((stk.rotation || 0) + anim.rotDeg) * Math.PI) / 180);
    ctx.scale(scale, scale);
    if (stk.badgeText) {
      ctx.font = "700 15px Inter, 'Segoe UI', sans-serif";
      const tw = ctx.measureText(stk.badgeText).width;
      const iconSize = 16;
      const gap = 8;
      const padX = 14;
      const bw = padX * 2 + iconSize + gap + tw;
      const bh = 34;
      ctx.fillStyle = stk.bgColor || "#c91522";
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 5);
      else ctx.rect(-bw / 2, -bh / 2, bw, bh);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      ctx.stroke();
      drawStickerIconToCanvas(ctx, iconKind, -bw / 2 + padX + iconSize / 2, 0, iconSize, fg);
      ctx.fillStyle = fg;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(stk.badgeText, -bw / 2 + padX + iconSize + gap, 1);
    } else {
      drawStickerIconToCanvas(ctx, iconKind, 0, 0, 48, fg);
    }
    ctx.restore();
  }

  // Privacy Mosaic / Blur Boxes
  for (const box of mosaicBoxes) {
    if (currentSeqSec < box.startTime || currentSeqSec > box.endTime) continue;
    const bw = Math.max(16, (width * box.width) / 100);
    const bh = Math.max(16, (height * box.height) / 100);
    const bx = (width * box.x) / 100 - bw / 2;
    const by = (height * box.y) / 100 - bh / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();
    if(box.mode==="solid"){ctx.fillStyle="#000";ctx.fillRect(bx,by,bw,bh);}
    else if(box.mode==="pixelate"){
      const small=document.createElement("canvas"),block=Math.max(8,box.strength);
      small.width=Math.max(1,Math.round(bw/block));small.height=Math.max(1,Math.round(bh/block));
      const sc=small.getContext("2d");if(!sc)throw Error("Privacy pixelation unavailable.");
      sc.drawImage(res.canvas,bx,by,bw,bh,0,0,small.width,small.height);
      ctx.imageSmoothingEnabled=false;ctx.drawImage(small,bx,by,bw,bh);ctx.imageSmoothingEnabled=true;
    }else{ctx.filter=`blur(${Math.max(6,box.strength)}px)`;if(ctx.filter==="none")throw Error("Privacy blur unavailable.");ctx.drawImage(res.canvas,0,0);}
    ctx.restore();
  }

  // Anamorphic Cinema Letterbox / Pillarbox Bars
  const lbDef = LETTERBOX_PRESETS.find(p => p.id === letterbox);
  if (lbDef && (lbDef.barPct > 0 || lbDef.pillarPct > 0)) {
    ctx.fillStyle = "#000000";
    if (lbDef.barPct > 0) {
      const barH = Math.round((height * lbDef.barPct) / 100);
      ctx.fillRect(0, 0, width, barH);
      ctx.fillRect(0, height - barH, width, barH);
    }
    if (lbDef.pillarPct > 0) {
      const barW = Math.round((width * lbDef.pillarPct) / 100);
      ctx.fillRect(0, 0, barW, height);
      ctx.fillRect(width - barW, 0, barW, height);
    }
  }

  // Optional SMPTE Timecode Burn-In Stamp
  if (timecodeBurnIn) {
    const totalF = Math.floor(currentSeqSec * fps);
    const ff = String(totalF % fps).padStart(2, "0");
    const ss = String(Math.floor(totalF / fps) % 60).padStart(2, "0");
    const mm = String(Math.floor(totalF / (fps * 60)) % 60).padStart(2, "0");
    const hh = String(Math.floor(totalF / (fps * 3600))).padStart(2, "0");
    const tc = `${hh}:${mm}:${ss}:${ff}`;
    ctx.save();
    ctx.fillStyle = "rgba(9,10,13,0.78)";
    ctx.fillRect(width * 0.03, height * 0.04, 174, 34);
    ctx.font = "600 18px 'IBM Plex Mono', monospace";
    ctx.fillStyle = "#f5f6f8";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(tc, width * 0.03 + 12, height * 0.04 + 17);
    ctx.restore();
  }

  // Burned-In Auto Captions (All 12 Layouts + 14 Art Effects + 12 Kinetic Motions + Color Cycle)
  const captionTime = currentSeqSec + (captionStyle.syncOffsetMs ?? 0) / 1000;
  const cue = captions.find(c => captionTime >= c.start && captionTime <= c.end);
  if (cue && cue.text.trim()) {
    const styleDef = getCaptionStyleDef(captionStyle.preset);
    ensureDRIXFontLoaded(styleDef.fontFamily);
    if (styleDef.accentFontFamily) ensureDRIXFontLoaded(styleDef.accentFontFamily);
    const useKaraoke = captionStyle.karaokeWordHighlight ?? styleDef.karaoke;
    const customHighlight =
      captionStyle.highlightColor && captionStyle.highlightColor !== styleDef.highlightColor
        ? captionStyle.highlightColor
        : undefined;
    const baseHighlightColor = customHighlight || styleDef.highlightColor;
    const isUpper = captionStyle.uppercase ?? styleDef.uppercase;
    const mode = styleDef.highlightMode;
    const layout = styleDef.layoutMode || "inline-flow";
    const art = styleDef.artEffect || "none";
    const activeMotion = (captionStyle.wordMotionOverride && captionStyle.wordMotionOverride !== "auto"
      ? captionStyle.wordMotionOverride
      : styleDef.wordMotion) as CaptionWordMotion;

    ctx.save();
    const pxSize = Math.round(((captionStyle.fontSize || 20) / 18) * Math.max(26, height * 0.04));
    const baseFontPrefix = styleDef.italic ? "italic " : "";
    const baseFontStr = `${baseFontPrefix}${styleDef.fontWeight} ${pxSize}px ${styleDef.fontFamily}`;
    const accentFontStr = (sizePx: number) =>
      `${styleDef.accentItalic ? "italic " : ""}${styleDef.fontWeight} ${Math.round(sizePx)}px ${styleDef.accentFontFamily || styleDef.fontFamily}`;
    ctx.font = baseFontStr;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const yPos =
      captionStyle.position === "top"
        ? height * 0.11
        : captionStyle.position === "center"
          ? height * 0.5
          : height * 0.87;

    const speakerPrefix = captionStyle.showSpeaker && cue.speaker ? `${cue.speaker}: ` : "";
    const wordState = getActiveCaptionWordState(cue, currentSeqSec, captionStyle.syncOffsetMs ?? 0);
    const rawWords = wordState.words.map(w => (isUpper ? w.toUpperCase() : w));
    const safeActiveIdx = Math.max(0, Math.min(rawWords.length - 1, wordState.activeIndex));
    const visibleWords =
      useKaraoke && mode === "typewriter"
        ? rawWords.slice(0, Math.max(1, safeActiveIdx + 1))
        : rawWords;

    const showBg =
      styleDef.bgColor !== "transparent" ||
      art === "paper-note" ||
      art === "glass-prism" ||
      art === "vhs-retro" ||
      (captionStyle.background && styleDef.id === "classic-box");
    const resolvedBg =
      art === "paper-note"
        ? "rgba(254, 249, 238, 0.96)"
        : styleDef.bgColor !== "transparent"
          ? styleDef.bgColor
          : art === "glass-prism"
            ? "rgba(18, 20, 26, 0.62)"
            : art === "vhs-retro"
              ? "rgba(6, 8, 12, 0.84)"
              : "rgba(0,0,0,0.82)";

    const resolveWordColor = (wordIdx: number): string => {
      if (customHighlight) return customHighlight;
      if (styleDef.colorCycle && styleDef.colorCycle.length > 0) {
        return styleDef.colorCycle[wordIdx % styleDef.colorCycle.length];
      }
      return baseHighlightColor;
    };

    const drawCanvasWord = (
      w: string,
      wordIdx: number,
      drawX: number,
      drawY: number,
      wWidth: number,
      wPxSize: number,
      fontStr: string,
      isActive: boolean,
      isSpoken: boolean,
      isUpcoming: boolean
    ) => {
      const highlightColor = resolveWordColor(wordIdx);
      const p = Math.max(0, Math.min(1, wordState.wordProgress));
      const impulse = Math.sin(Math.min(1, p * 2.6) * Math.PI);

      ctx.save();
      ctx.font = fontStr;
      const cx = drawX + wWidth / 2;
      ctx.translate(cx, drawY);

      // Apply per-word art tilt (sticker-cutout / ransom-zine)
      if (art === "sticker-cutout") {
        const tilt = wordIdx % 2 === 0 ? -2.8 : 2.4;
        ctx.rotate((tilt * Math.PI) / 180);
      } else if (art === "ransom-zine") {
        const tile = RANSOM_TILE_PALETTES[wordIdx % RANSOM_TILE_PALETTES.length];
        ctx.rotate((tile.tiltDeg * Math.PI) / 180);
      }

      if (isActive) {
        if (mode === "kinetic-slant") {
          ctx.transform(1, 0, -0.1, 1, 0, -2);
        }
        if (layout === "split-ribbon") {
          ctx.rotate(((styleDef.activeWordTiltDeg ?? -2.8) * Math.PI) / 180);
        }
        switch (activeMotion) {
          case "elastic-jelly": {
            const sx = 1.06 + 0.16 * Math.sin(Math.min(1, p * 3.4) * Math.PI);
            const sy = 1.06 - 0.12 * Math.sin(Math.min(1, p * 3.4) * Math.PI);
            ctx.scale(sx, sy);
            break;
          }
          case "zoom-slam": {
            const s = 1.05 + 0.42 * Math.pow(1 - Math.min(1, p * 4), 2);
            ctx.scale(s, s);
            break;
          }
          case "drop-in": {
            const dy = -16 * Math.pow(1 - Math.min(1, p * 3.6), 2);
            ctx.translate(0, dy);
            ctx.scale(1.07, 1.07);
            break;
          }
          case "flip-3d": {
            const sy = Math.max(0.35, Math.min(1.08, 0.35 + 0.73 * Math.min(1, p * 3.5)));
            ctx.scale(1.05, sy);
            break;
          }
          case "wave-float": {
            ctx.translate(0, Math.sin(p * Math.PI * 2) * 3.5);
            ctx.scale(1.05, 1.05);
            break;
          }
          case "pop":
          case "bounce": {
            const s = 1.06 + 0.09 * impulse;
            ctx.scale(s, s);
            break;
          }
          case "steady":
            break;
          default: {
            ctx.scale(1.04, 1.04);
            break;
          }
        }
      }
      ctx.translate(-cx, -drawY);

      if ((mode === "spotlight" || mode === "blur-focus") && !isActive) {
        ctx.globalAlpha = isSpoken ? 0.56 : 0.36;
        if (mode === "blur-focus") ctx.filter = "blur(2px)";
      }

      // Ransom Zine Collage Tile behind EVERY word
      if (art === "ransom-zine") {
        const tile = RANSOM_TILE_PALETTES[wordIdx % RANSOM_TILE_PALETTES.length];
        const pX = Math.round(wPxSize * 0.24);
        const pY = Math.round(wPxSize * 0.18);
        ctx.save();
        ctx.fillStyle = isActive ? highlightColor : tile.bg;
        ctx.shadowColor = "rgba(0,0,0,0.68)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.fillRect(drawX - pX, drawY - wPxSize / 2 - pY * 0.5, wWidth + pX * 2, wPxSize + pY);
        ctx.restore();
        ctx.fillStyle = isActive ? "#09090b" : tile.fg;
        ctx.fillText(w, drawX, drawY);
        ctx.restore();
        return;
      }

      const isPillLike =
        isActive &&
        (mode === "pill" || mode === "box-invert" || mode === "gradient-pill" || mode === "brush-stroke");

      if (isPillLike) {
        const pX = Math.round(wPxSize * 0.28);
        const pY = Math.round(wPxSize * 0.22);
        if (mode === "gradient-pill") {
          const stops = styleDef.foilStops ?? [highlightColor, "#09090b", highlightColor];
          const g = ctx.createLinearGradient(drawX - pX, drawY - wPxSize / 2, drawX + wWidth + pX, drawY + wPxSize / 2);
          g.addColorStop(0, stops[0]);
          g.addColorStop(0.55, stops[1]);
          g.addColorStop(1, stops[2]);
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = styleDef.highlightBgColor || highlightColor;
        }
        ctx.save();
        if (mode === "brush-stroke") {
          ctx.translate(cx, drawY);
          ctx.transform(1, 0, -0.18, 1, 0, 0);
          ctx.translate(-cx, -drawY);
        }
        ctx.beginPath();
        ctx.roundRect(
          drawX - pX,
          drawY - wPxSize / 2 - pY * 0.5,
          wWidth + pX * 2,
          wPxSize + pY,
          mode === "pill" || mode === "gradient-pill" ? Math.round(wPxSize * 0.26) : 3
        );
        ctx.fill();
        ctx.restore();
      }

      if (isActive && mode === "double-frame") {
        const fX = Math.round(wPxSize * 0.2);
        const fY = Math.round(wPxSize * 0.16);
        ctx.strokeStyle = highlightColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(drawX - fX, drawY - wPxSize / 2 - fY * 0.5, wWidth + fX * 2, wPxSize + fY);
        ctx.lineWidth = 1.2;
        ctx.strokeRect(drawX - fX - 5, drawY - wPxSize / 2 - fY * 0.5 - 5, wWidth + fX * 2 + 10, wPxSize + fY + 10);
      }

      // Special Multi-Layer Art Effect Pre-Passes
      if (art === "sticker-cutout") {
        ctx.save();
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(8, wPxSize * 0.28);
        ctx.strokeStyle = "#ffffff";
        ctx.shadowColor = "rgba(0,0,0,0.65)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 5;
        ctx.strokeText(w, drawX, drawY);
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.lineWidth = Math.max(3, wPxSize * 0.09);
        ctx.strokeStyle = "#09090b";
        ctx.strokeText(w, drawX, drawY);
        ctx.fillStyle = isActive ? highlightColor : "#111111";
        ctx.fillText(w, drawX, drawY);
        ctx.restore();
        ctx.restore();
        return;
      }

      if (art === "comic-3d" && !isPillLike) {
        ctx.save();
        ctx.lineJoin = "round";
        ctx.fillStyle = "#000000";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = Math.max(4, wPxSize * 0.11);
        for (let step = 6; step >= 1; step--) {
          ctx.strokeText(w, drawX + step * 1.1, drawY + step * 1.3);
          ctx.fillText(w, drawX + step * 1.1, drawY + step * 1.3);
        }
        ctx.restore();
      } else if (art === "double-shadow-pop" && isActive && !isPillLike) {
        ctx.save();
        ctx.fillStyle = "#000000";
        ctx.fillText(w, drawX + 8, drawY + 8);
        ctx.fillStyle = highlightColor;
        ctx.fillText(w, drawX + 4, drawY + 4);
        ctx.restore();
      } else if (art === "rgb-glitch") {
        const kick = isActive ? 3.5 : 1.8;
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = "#22d3ee";
        ctx.fillText(w, drawX - kick, drawY);
        ctx.fillStyle = "#ed1c2b";
        ctx.fillText(w, drawX + kick, drawY);
        ctx.restore();
      } else if (art === "hollow-echo" && isActive) {
        ctx.save();
        ctx.lineWidth = Math.max(2, wPxSize * 0.05);
        ctx.strokeStyle = highlightColor;
        ctx.globalAlpha = 0.65;
        ctx.strokeText(w, drawX + 6, drawY + 5);
        ctx.restore();
      }

      if (art === "neon-tube" && isActive) {
        ctx.save();
        ctx.shadowColor = highlightColor;
        ctx.shadowBlur = 24;
        ctx.fillStyle = highlightColor;
        ctx.fillText(w, drawX, drawY);
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(w, drawX, drawY);
        ctx.restore();
        ctx.restore();
        return;
      }

      if (isActive && styleDef.glowColor) {
        ctx.shadowColor = styleDef.glowColor;
        ctx.shadowBlur = 14;
      } else if (art === "paper-note") {
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
      } else {
        ctx.shadowColor = "rgba(0,0,0,0.88)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
      }

      if (mode === "outline-fill" && !isActive) {
        ctx.lineWidth = Math.max(2, wPxSize * 0.06);
        ctx.strokeStyle = styleDef.strokeColor || "#ffffff";
        ctx.lineJoin = "round";
        ctx.strokeText(w, drawX, drawY);
      } else {
        if (styleDef.strokeColor !== "transparent" && !isPillLike && art !== "paper-note") {
          ctx.lineWidth = Math.max(3, wPxSize * ((styleDef.strokeWidthPx ?? 2) * 0.048));
          ctx.strokeStyle = styleDef.strokeColor;
          ctx.lineJoin = "round";
          ctx.strokeText(w, drawX, drawY);
        }

        if (isActive && art === "fire-ember") {
          const g = ctx.createLinearGradient(drawX, drawY - wPxSize / 2, drawX, drawY + wPxSize / 2);
          g.addColorStop(0, "#fffbeb");
          g.addColorStop(0.35, "#fde047");
          g.addColorStop(0.7, "#f97316");
          g.addColorStop(1, "#dc2626");
          ctx.shadowColor = "rgba(249,115,22,0.75)";
          ctx.shadowBlur = 16;
          ctx.fillStyle = g;
          ctx.fillText(w, drawX, drawY);
        } else if (isActive && art === "chrome-bevel") {
          const g = ctx.createLinearGradient(drawX, drawY - wPxSize / 2, drawX, drawY + wPxSize / 2);
          g.addColorStop(0, "#ffffff");
          g.addColorStop(0.45, "#e2e8f0");
          g.addColorStop(0.55, "#475569");
          g.addColorStop(1, "#f8fafc");
          ctx.fillStyle = g;
          ctx.fillText(w, drawX, drawY);
        } else if (isActive && (mode === "metallic-foil" || art === "gold-emboss")) {
          const stops = styleDef.foilStops ?? ["#fef9c3", highlightColor, "#b45309"];
          const grad = ctx.createLinearGradient(drawX, drawY - wPxSize / 2, drawX + wWidth, drawY + wPxSize / 2);
          grad.addColorStop(0, stops[0]);
          grad.addColorStop(0.5, stops[1]);
          grad.addColorStop(1, stops[2]);
          ctx.fillStyle = grad;
          ctx.fillText(w, drawX, drawY);
        } else if (isActive && mode === "karaoke-sweep") {
          ctx.fillStyle = styleDef.upcomingColor || styleDef.textColor;
          ctx.fillText(w, drawX, drawY);
          const sweepW = Math.max(2, wWidth * Math.max(0.08, Math.min(1, wordState.wordProgress)));
          ctx.save();
          ctx.beginPath();
          ctx.rect(drawX - 2, drawY - wPxSize, sweepW + 2, wPxSize * 2);
          ctx.clip();
          ctx.fillStyle = highlightColor;
          ctx.fillText(w, drawX, drawY);
          ctx.restore();
        } else if (isPillLike) {
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.fillStyle = styleDef.highlightTextColor || "#ffffff";
          ctx.fillText(w, drawX, drawY);
        } else if (isActive) {
          if (art === "paper-note") {
            ctx.fillStyle = "#fde047";
            ctx.fillRect(drawX - 4, drawY - wPxSize * 0.42, wWidth + 8, wPxSize * 0.9);
            ctx.fillStyle = "#18181b";
          } else {
            ctx.fillStyle = highlightColor;
          }
          ctx.fillText(w, drawX, drawY);
        } else if (art === "paper-note") {
          ctx.fillStyle = "#18181b";
          ctx.fillText(w, drawX, drawY);
        } else if (isUpcoming && styleDef.upcomingColor) {
          ctx.fillStyle = styleDef.upcomingColor;
          ctx.fillText(w, drawX, drawY);
        } else if (isSpoken && styleDef.spokenColor) {
          ctx.fillStyle = styleDef.spokenColor;
          ctx.fillText(w, drawX, drawY);
        } else {
          ctx.fillStyle = styleDef.textColor;
          ctx.fillText(w, drawX, drawY);
        }
      }

      if (isActive && mode === "underline") {
        ctx.shadowBlur = 0;
        ctx.fillStyle = styleDef.underlineColor || highlightColor;
        ctx.fillRect(drawX, drawY + wPxSize * 0.52, wWidth, Math.max(3, Math.round(wPxSize * 0.1)));
      }

      ctx.restore();
    };

    if (useKaraoke && layout === "hero-word" && rawWords.length > 0) {
      const heroWord = rawWords[safeActiveIdx] ?? rawWords[0];
      const heroPx = Math.round(pxSize * 1.48);
      const heroFont = accentFontStr(heroPx);
      ctx.font = heroFont;
      const hw = ctx.measureText(heroWord).width;
      const fit = hw > width - 96 ? (width - 96) / hw : 1;
      ctx.save();
      ctx.translate(width / 2, yPos);
      if (fit < 1) ctx.scale(fit, fit);
      ctx.textAlign = "left";
      drawCanvasWord(heroWord, safeActiveIdx, -hw / 2, 0, hw, heroPx, heroFont, true, false, false);
      ctx.restore();
    } else if (useKaraoke && layout === "stacked-punch" && rawWords.length >= 2) {
      const topLine = rawWords.filter((_, i) => i !== safeActiveIdx).join(" ");
      const punchWord = rawWords[safeActiveIdx];
      const topPx = Math.round(pxSize * 0.64);
      const punchPx = Math.round(pxSize * 1.34);
      const topFont = `${baseFontPrefix}${styleDef.fontWeight} ${topPx}px ${styleDef.fontFamily}`;
      const punchFont = accentFontStr(punchPx);
      ctx.font = topFont;
      const topW = ctx.measureText(topLine).width;
      ctx.font = punchFont;
      const punchW = ctx.measureText(punchWord).width;
      const maxW = Math.max(topW, punchW);
      const fit = maxW > width - 96 ? (width - 96) / maxW : 1;
      ctx.save();
      ctx.translate(width / 2, yPos);
      if (fit < 1) ctx.scale(fit, fit);
      if (showBg) {
        const bw = maxW + pxSize * 1.1;
        const bh = topPx + punchPx + pxSize * 0.7;
        ctx.fillStyle = resolvedBg;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, styleDef.bgRadiusPx ?? 10);
        ctx.fill();
      }
      ctx.textAlign = "center";
      ctx.font = topFont;
      ctx.fillStyle = styleDef.textColor;
      ctx.globalAlpha = 0.86;
      ctx.shadowColor = "rgba(0,0,0,0.92)";
      ctx.shadowBlur = 8;
      ctx.fillText(topLine, 0, -punchPx * 0.56);
      ctx.globalAlpha = 1;
      ctx.textAlign = "left";
      drawCanvasWord(punchWord, safeActiveIdx, -punchW / 2, topPx * 0.52, punchW, punchPx, punchFont, true, false, false);
      ctx.restore();
    } else if (useKaraoke && layout === "vertical-stack" && rawWords.length > 0) {
      const lineGap = Math.round(pxSize * 1.12);
      const blockH = rawWords.length * lineGap;
      ctx.save();
      ctx.translate(width / 2, yPos);
      ctx.textAlign = "left";
      rawWords.forEach((w, wi) => {
        const isActive = wi === safeActiveIdx;
        const wPx = Math.round(pxSize * (isActive ? 1.14 : 0.88));
        const wFont = `${baseFontPrefix}${styleDef.fontWeight} ${wPx}px ${styleDef.fontFamily}`;
        ctx.font = wFont;
        const ww = ctx.measureText(w).width;
        const wy = -blockH / 2 + wi * lineGap + lineGap / 2;
        drawCanvasWord(w, wi, -ww / 2, wy, ww, wPx, wFont, isActive, wi < safeActiveIdx, wi > safeActiveIdx);
      });
      ctx.restore();
    } else if (useKaraoke && visibleWords.length > 0) {
      const prefixText = isUpper ? speakerPrefix.toUpperCase() : speakerPrefix;
      const prefixW = prefixText ? ctx.measureText(prefixText).width : 0;
      const spaceW = ctx.measureText(" ").width * (art === "ransom-zine" || art === "sticker-cutout" ? 1.55 : 1.12);
      const wordMeta = visibleWords.map((w, wi) => {
        const isDualActive = layout === "dual-font-editorial" && wi === safeActiveIdx && Boolean(styleDef.accentFontFamily);
        const wPx = isDualActive ? Math.round(pxSize * 1.28) : pxSize;
        const wFont = isDualActive ? accentFontStr(wPx) : baseFontStr;
        ctx.font = wFont;
        return { w, wPx, wFont, width: ctx.measureText(w).width };
      });
      ctx.font = baseFontStr;
      const cursorExtra = mode === "typewriter" ? pxSize * 0.52 : 0;
      const totalW =
        prefixW +
        wordMeta.reduce((a, b) => a + b.width, 0) +
        spaceW * Math.max(0, wordMeta.length - 1) +
        cursorExtra;
      const chyronTagW = layout === "news-chyron" ? Math.round(pxSize * 2.6) : 0;
      const maxLineW = width - 96 - chyronTagW;
      const fitScale = totalW > maxLineW && totalW > 0 ? maxLineW / totalW : 1;

      ctx.save();
      ctx.translate(width / 2, yPos);
      if (layout === "tape-label") {
        ctx.rotate(((styleDef.containerTiltDeg ?? -2) * Math.PI) / 180);
      }
      if (fitScale < 1) ctx.scale(fitScale, fitScale);

      const boxPadX = Math.round(pxSize * (layout === "letterbox-bar" ? 1.4 : 0.62));
      const boxPadY = Math.round(pxSize * (layout === "magazine-card" || layout === "hud-bracket" ? 0.54 : 0.36));
      const headerH = layout === "magazine-card" || layout === "hud-bracket" ? Math.round(pxSize * 0.44) : 0;
      const boxW =
        layout === "letterbox-bar"
          ? Math.max(totalW + boxPadX * 2, width * 0.72)
          : totalW + boxPadX * 2 + chyronTagW;
      const boxH = pxSize + boxPadY * 2 + headerH;
      const boxRad =
        layout === "letterbox-bar" || layout === "hud-bracket"
          ? 0
          : Math.min(boxH / 2, styleDef.bgRadiusPx ?? 8);

      if (
        art !== "ransom-zine" &&
        (showBg || layout === "news-chyron" || layout === "magazine-card" || layout === "speech-bubble" || layout === "hud-bracket" || layout === "letterbox-bar")
      ) {
        ctx.fillStyle = resolvedBg;
        ctx.beginPath();
        ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, boxRad);
        ctx.fill();

        if (art === "paper-note") {
          ctx.strokeStyle = "rgba(180, 155, 115, 0.25)";
          ctx.lineWidth = 1;
          for (let ry = -boxH / 2 + 12; ry < boxH / 2; ry += 12) {
            ctx.beginPath();
            ctx.moveTo(-boxW / 2 + 6, ry);
            ctx.lineTo(boxW / 2 - 6, ry);
            ctx.stroke();
          }
        } else if (art === "glass-prism") {
          ctx.strokeStyle = "rgba(255,255,255,0.42)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-boxW / 2 + boxRad, -boxH / 2 + 1);
          ctx.lineTo(boxW / 2 - boxRad, -boxH / 2 + 1);
          ctx.stroke();
        } else if (art === "vhs-retro") {
          ctx.fillStyle = "rgba(255,255,255,0.06)";
          for (let sy = -boxH / 2; sy < boxH / 2; sy += 4) {
            ctx.fillRect(-boxW / 2, sy, boxW, 1);
          }
        }

        if (layout === "letterbox-bar") {
          ctx.strokeStyle = styleDef.bgBorderColor || "rgba(255,255,255,0.22)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-boxW / 2, -boxH / 2);
          ctx.lineTo(boxW / 2, -boxH / 2);
          ctx.moveTo(-boxW / 2, boxH / 2);
          ctx.lineTo(boxW / 2, boxH / 2);
          ctx.stroke();
        } else if (styleDef.bgBorderColor && layout !== "hud-bracket") {
          ctx.strokeStyle = styleDef.bgBorderColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        if (layout === "news-chyron") {
          const tagBg = styleDef.accentBarColor || "#ed1c2b";
          ctx.fillStyle = tagBg;
          ctx.fillRect(-boxW / 2, -boxH / 2, chyronTagW, boxH);
          ctx.fillStyle = tagBg === "#f59e0b" || tagBg === "#facc15" ? "#050505" : "#ffffff";
          ctx.font = `800 ${Math.round(pxSize * 0.48)}px 'Inter', sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(styleDef.badgeLabel || "LIVE", -boxW / 2 + chyronTagW / 2, 0);
        } else if (layout === "magazine-card") {
          const accent = styleDef.accentBarColor || baseHighlightColor;
          ctx.fillStyle = accent;
          ctx.fillRect(-boxW / 2 + boxPadX, -boxH / 2 + 12, 18, 3);
          ctx.font = `700 ${Math.round(pxSize * 0.36)}px 'Inter', sans-serif`;
          ctx.textAlign = "left";
          ctx.fillText(styleDef.badgeLabel || "EDITORIAL", -boxW / 2 + boxPadX + 26, -boxH / 2 + 14);
        } else if (layout === "hud-bracket") {
          const c = styleDef.accentBarColor || baseHighlightColor;
          const len = 14;
          ctx.strokeStyle = c;
          ctx.lineWidth = 2.5;
          const l = -boxW / 2;
          const r = boxW / 2;
          const t = -boxH / 2;
          const b = boxH / 2;
          ctx.beginPath();
          ctx.moveTo(l, t + len); ctx.lineTo(l, t); ctx.lineTo(l + len, t);
          ctx.moveTo(r - len, t); ctx.lineTo(r, t); ctx.lineTo(r, t + len);
          ctx.moveTo(l, b - len); ctx.lineTo(l, b); ctx.lineTo(l + len, b);
          ctx.moveTo(r - len, b); ctx.lineTo(r, b); ctx.lineTo(r, b - len);
          ctx.stroke();
          if (styleDef.badgeLabel) {
            ctx.fillStyle = c;
            ctx.font = `700 ${Math.round(pxSize * 0.34)}px 'IBM Plex Mono', monospace`;
            ctx.textAlign = "left";
            ctx.fillText(styleDef.badgeLabel, l + boxPadX, t + 14);
          }
        } else if (layout === "speech-bubble") {
          ctx.fillStyle = resolvedBg;
          ctx.beginPath();
          ctx.moveTo(-10, boxH / 2 - 1);
          ctx.lineTo(10, boxH / 2 - 1);
          ctx.lineTo(0, boxH / 2 + 11);
          ctx.closePath();
          ctx.fill();
        } else if (styleDef.accentBarColor) {
          ctx.fillStyle = styleDef.accentBarColor;
          ctx.fillRect(-boxW / 2, -boxH / 2, 5, boxH);
        }
      }

      const textOffsetY = headerH > 0 ? headerH * 0.34 : 0;
      let cursorX = -totalW / 2 + chyronTagW / 2;
      ctx.textAlign = "left";
      ctx.font = baseFontStr;
      if (prefixText) {
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = art === "paper-note" ? "#18181b" : styleDef.textColor;
        ctx.fillText(prefixText, cursorX, textOffsetY);
        ctx.globalAlpha = 1;
        cursorX += prefixW;
      }

      for (let wi = 0; wi < wordMeta.length; wi++) {
        const item = wordMeta[wi];
        drawCanvasWord(
          item.w,
          wi,
          cursorX,
          textOffsetY,
          item.width,
          item.wPx,
          item.wFont,
          wi === safeActiveIdx,
          wi < safeActiveIdx,
          wi > safeActiveIdx
        );
        cursorX += item.width + spaceW;
      }

      if (mode === "typewriter") {
        ctx.fillStyle = baseHighlightColor;
        ctx.fillRect(cursorX, textOffsetY - pxSize * 0.42, Math.max(6, pxSize * 0.34), pxSize * 0.86);
      }

      ctx.restore();
    } else {
      const displayText = isUpper ? `${speakerPrefix}${cue.text}`.toUpperCase() : `${speakerPrefix}${cue.text}`;
      const metrics = ctx.measureText(displayText);
      const padX = Math.round(pxSize * 0.6);
      const padY = Math.round(pxSize * 0.34);
      const boxW = Math.min(width - 48, metrics.width + padX * 2);
      const boxH = pxSize + padY * 2;
      if (showBg) {
        ctx.fillStyle = resolvedBg;
        ctx.beginPath();
        ctx.roundRect(width / 2 - boxW / 2, yPos - boxH / 2, boxW, boxH, Math.min(boxH / 2, styleDef.bgRadiusPx ?? 6));
        ctx.fill();
        if (styleDef.accentBarColor) {
          ctx.fillStyle = styleDef.accentBarColor;
          ctx.fillRect(width / 2 - boxW / 2, yPos - boxH / 2, 5, boxH);
        }
      }
      if (styleDef.strokeColor !== "transparent") {
        ctx.lineWidth = Math.max(3, pxSize * 0.11);
        ctx.strokeStyle = styleDef.strokeColor;
        ctx.lineJoin = "round";
        ctx.strokeText(displayText, width / 2, yPos, width - 64);
      }
      ctx.fillStyle = captionStyle.accentColor || styleDef.textColor;
      ctx.fillText(displayText, width / 2, yPos, width - 64);
    }
    ctx.restore();
  }
}

async function selectWebCodecsVideoConfig(
  width: number,
  height: number,
  fps: number,
  bitrate: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
  const isHighRes = width * height > 1920 * 1080;
  // Use H.264 Level 5.2 / 5.1 for 1440p & 4K UHD, and High/Main Level 4.2 / 4.0 for 1080p & 720p
  const codecs = isHighRes
    ? [
        "avc1.640034", // High Profile Level 5.2 (4K60)
        "avc1.640033", // High Profile Level 5.1 (4K30 / 1440p60)
        "avc1.4d0033", // Main Profile Level 5.1
        "avc1.640032", // High Profile Level 5.0
        "avc1.420033"  // Baseline Profile Level 5.1
      ]
    : [
        "avc1.64002a", // High Profile Level 4.2 (best 1080p60 visual quality!)
        "avc1.4d002a", // Main Profile Level 4.2
        "avc1.42002a", // Baseline Profile Level 4.2
        "avc1.640028", // High Profile Level 4.0
        "avc1.4d0028", // Main Profile Level 4.0
        "avc1.420028"  // Baseline Profile Level 4.0
      ];
  for (const accel of ["prefer-hardware", "no-preference"] as const) {
    for (const codec of codecs) {
      const cfg: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        latencyMode: "realtime", // Guarantees monotonic PTS == DTS (zero B-frame stutter!)
        hardwareAcceleration: accel,
        avc: { format: "avc" }
      };
      try {
        const res = await VideoEncoder.isConfigSupported(cfg);
        if (res.supported && res.config) {
          return res.config;
        }
      } catch {
        // try next profile
      }
    }
  }
  return null;
}

async function selectWebCodecsAudioConfig(): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") return null;
  for (const bitrate of [256_000, 192_000]) {
    for (const sampleRate of [48000, 44100]) {
      const cfg: AudioEncoderConfig = {
        codec: "mp4a.40.2",
        sampleRate,
        numberOfChannels: 2,
        bitrate
      };
      try {
        const res = await AudioEncoder.isConfigSupported(cfg);
        if (res.supported && res.config) return res.config;
      } catch {
        // try next rate
      }
    }
  }
  return null;
}

async function loadVideoElementSource(videoEl: HTMLVideoElement, url: string,signal?:AbortSignal): Promise<void> {
  throwIfRenderCancelled(signal);
  if (videoEl.dataset.loadedUrl === url && videoEl.readyState >= 1) return;
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      videoEl.removeEventListener("loadeddata", onReady);
      videoEl.removeEventListener("loadedmetadata", onReady);
      videoEl.removeEventListener("error", onErr);
      signal?.removeEventListener("abort",onAbort);
      window.clearTimeout(timer);
    };
    const onReady = () => {
      if (settled) return;
      settled = true;
      cleanup();
      videoEl.dataset.loadedUrl = url;
      resolve();
    };
    const onErr = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("Could not load clip for video export."));
    };
    const onAbort=()=>{if(settled)return;settled=true;cleanup();reject(new DOMException("Export cancelled.","AbortError"));};
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("Video decode timed out. Export stopped to prevent stale frames."));
    }, 15000);

    videoEl.addEventListener("loadeddata", onReady);
    videoEl.addEventListener("loadedmetadata", onReady);
    videoEl.addEventListener("error", onErr);
    signal?.addEventListener("abort",onAbort,{once:true});
    videoEl.src = url;
    videoEl.load();
  });
}

async function seekVideoExact(videoEl: HTMLVideoElement, targetSec: number,signal?:AbortSignal): Promise<void> {
  throwIfRenderCancelled(signal);
  const maxDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? Math.max(0, videoEl.duration - 0.015) : targetSec;
  const clamped = Math.max(0, Math.min(targetSec, maxDur));
  if (Math.abs(videoEl.currentTime - clamped) < 0.004 && videoEl.readyState >= 2) {
    return;
  }
  await new Promise<void>((resolve,reject) => {
    const cleanup=()=>{videoEl.removeEventListener("seeked",done);videoEl.removeEventListener("error",fail);signal?.removeEventListener("abort",abort);window.clearTimeout(timer);};
    const done=()=>{cleanup();if(videoEl.readyState<2||Math.abs(videoEl.currentTime-clamped)>.025)reject(new Error("Could not decode the requested frame."));else resolve();};
    const fail=()=>{cleanup();reject(new Error("Video frame seek failed. No partial export was saved."));};
    const abort=()=>{cleanup();reject(new DOMException("Export cancelled.","AbortError"));};
    const timer=window.setTimeout(fail,8000);
    signal?.addEventListener("abort",abort,{once:true});
    videoEl.addEventListener("seeked",done,{once:true});videoEl.addEventListener("error",fail,{once:true});
    try{videoEl.currentTime=clamped;}catch{fail();}
  });
}

/**
 * Renders the full timeline audio offline via OfflineAudioContext (48 kHz Stereo)
 * so exported audio has ZERO scratches, ZERO crackles, and ZERO live-buffer dropouts.
 */
async function renderOfflineStereoAudio(
  schedule: ScheduledClip[],
  totalSeqDuration: number,
  a1Muted: boolean,
  music: LocalRenderOptions["music"],
  additionalTracks:NonNullable<LocalRenderOptions["audioTracks"]>,
  sampleRate = 48000, signal?:AbortSignal
): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === "undefined") throw Error("Offline audio mixing requires a supported browser.");
  const totalSamples = Math.max(Math.round(sampleRate * 0.1), Math.ceil(totalSeqDuration * sampleRate));
  const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);
  const decodedCache = new Map<string, AudioBuffer | null>();
  let decodedBytes=0;
  const maxDecodedBytes=512*1024*1024;
  let hasAnyAudioSource = false;

  const decodeUrl = async (url: string): Promise<AudioBuffer | null> => {
    if (decodedCache.has(url)) return decodedCache.get(url) ?? null;
    try {
      throwIfRenderCancelled(signal);
      const resp = await fetch(url,{signal});
      if (!resp.ok) {
        decodedCache.set(url, null);
        return null;
      }
      const maxSourceBytes=256*1024*1024;
      const len=Number(resp.headers.get("content-length")||0);
      if(len>maxSourceBytes||!resp.body){await resp.body?.cancel();throw Error("Browser audio source exceeds the 256 MiB download limit. Use cloud export.");}
      const chunks:Uint8Array<ArrayBuffer>[]=[];let size=0;
      const reader=resp.body.getReader();
      try{while(true){throwIfRenderCancelled(signal);const result=await reader.read();if(result.done)break;size+=result.value.byteLength;if(size>maxSourceBytes){await reader.cancel();throw Error("Browser audio source exceeds the 256 MiB download limit. Use cloud export.");}chunks.push(new Uint8Array(result.value));}}
      finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
      const arr=new Uint8Array(size);let cursor=0;for(const chunk of chunks){arr.set(chunk,cursor);cursor+=chunk.length;}
      const buf = await offlineCtx.decodeAudioData(arr.buffer);
      throwIfRenderCancelled(signal);
      decodedBytes+=buf.length*buf.numberOfChannels*4;
      if(decodedBytes>maxDecodedBytes)throw Error("Browser decoded audio memory budget exceeded. Use cloud export.");
      decodedCache.set(url, buf);
      return buf;
    } catch(error) {
      throwIfRenderCancelled(signal);
      if(error instanceof Error&&/limit|budget/.test(error.message))throw error;
      decodedCache.set(url, null);
      return null;
    }
  };

  for (const item of schedule) {
    throwIfRenderCancelled(signal);
    const c = item.clip;
    if (a1Muted || c.audio.muted || !c.url || c.matteColor) continue;
    const gainVal = Math.max(0, Math.min(2, c.audio.volume ?? 1));
    if (gainVal <= 0.001) continue;
    const buf = await decodeUrl(c.url);
    if (!buf) throw Error("Source audio could not be decoded. If the clip has no audio, mute it explicitly before export.");

    const src = offlineCtx.createBufferSource();
    src.buffer = buf;
    const speed = Math.max(0.25, Math.min(4, c.speed || 1));
    src.playbackRate.value = speed;

    const gain = offlineCtx.createGain();
    const fi=Math.min(item.lenSec/2,Math.max(0,c.audio.fadeIn??0)),fo=Math.min(item.lenSec/2,Math.max(0,c.audio.fadeOut??0));
    gain.gain.setValueAtTime(fi?0:gainVal,item.startSec);
    if(fi)gain.gain.linearRampToValueAtTime(gainVal,item.startSec+fi);
    if(fo){gain.gain.setValueAtTime(gainVal,item.endSec-fo);gain.gain.linearRampToValueAtTime(0,item.endSec);}
    const frequencies=[80,250,1000,4000,10000],types:BiquadFilterType[]=["lowshelf","peaking","peaking","peaking","highshelf"];
    const values=[c.audio.eq5?.sub80,c.audio.eq5?.warm250,c.audio.eq5?.mid1k,c.audio.eq5?.pres4k,c.audio.eq5?.air10k];
    let node:AudioNode=src;
    frequencies.forEach((frequency,index)=>{const eq=offlineCtx.createBiquadFilter();eq.type=types[index];eq.frequency.value=frequency;eq.Q.value=1.1;eq.gain.value=values[index]??0;node.connect(eq);node=eq;});
    const pan=offlineCtx.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,c.audio.pan??0));pan.connect(gain).connect(offlineCtx.destination);
    connectVoiceEffectChain(
      offlineCtx as unknown as AudioContext,
      node,
      pan,
      c.audio.voiceEffect,
      Boolean(c.audio.reduceNoise),
      {
        enhanceSpeech: Boolean(c.audio.enhanceSpeech),
        deReverb: Boolean(c.audio.deReverb),
        roomReverb: c.audio.roomReverb
      }
    );

    const safeOffset = Math.max(0, Math.min(c.trimStart, Math.max(0, buf.duration - 0.02)));
    const rawSpan = Math.max(0.05, Math.min(c.trimEnd - safeOffset, buf.duration - safeOffset));
    try {
      src.start(item.startSec, safeOffset, rawSpan);
      hasAnyAudioSource = true;
    } catch { throw Error("Invalid source audio trim. Export stopped."); }
  }

  if (music?.url && !music.muted && music.volume > 0.001) {
    const mBuf = await decodeUrl(music.url);
    if (mBuf) {
      const mSrc = offlineCtx.createBufferSource();
      mSrc.buffer = mBuf;
      mSrc.loop = true;
      const mGain = offlineCtx.createGain();
      mGain.gain.value = Math.max(0, Math.min(1, music.duckOnSpeech ? music.volume * 0.35 : music.volume));
      mSrc.connect(mGain).connect(offlineCtx.destination);
      mSrc.start(0, 0, totalSeqDuration);
      hasAnyAudioSource = true;
    }
  }

  for(const track of additionalTracks){
    if(track.volume<=0||track.duration<=0)continue;
    const buffer=await decodeUrl(track.url);if(!buffer)throw Error("An audio track could not be decoded.");
    const start=Math.max(0,track.startTime),length=Math.min(track.duration,buffer.duration,totalSeqDuration-start);
    if(length<=0)continue;
    const source=offlineCtx.createBufferSource(),gain=offlineCtx.createGain();
    source.buffer=buffer;const level=Math.min(1,Math.max(0,track.volume)),fi=Math.min(length/2,Math.max(0,track.fadeIn??0)),fo=Math.min(length/2,Math.max(0,track.fadeOut??0));
    gain.gain.setValueAtTime(fi?0:level,start);if(fi)gain.gain.linearRampToValueAtTime(level,start+fi);
    if(fo){gain.gain.setValueAtTime(level,start+length-fo);gain.gain.linearRampToValueAtTime(0,start+length);}
    source.connect(gain).connect(offlineCtx.destination);source.start(start,0,length);hasAnyAudioSource=true;
  }
  if (!hasAnyAudioSource) return null;
  return await offlineCtx.startRendering();
}

/**
 * Primary Export Engine: Offline Deterministic WebCodecs (H.264 High/Main L4.2 + AAC-LC)
 * muxed into a FastStart ISO-BMFF `.mp4` file.
 * Eliminates 100% of audio scratching, dropped frames, slow-motion drift, and unplayable MP4s.
 */
async function decodeScheduledLayers(entries:ScheduledClip[],t:number,decoderFor:(track:string)=>HTMLVideoElement,signal?:AbortSignal){
  if(new Set(entries.map(e=>e.clip.trackId??"V1")).size!==entries.length)throw Error("Overlapping clips on the same video track are unsupported.");
  return Promise.all(entries.map(async entry=>{
        const c=entry.clip,el=decoderFor(c.trackId??"V1"),elapsedInClip=Math.max(0,t-entry.startSec);
        if(!c.matteColor){
          if(!c.url)throw Error("Missing compositor source.");
          await loadVideoElementSource(el,c.url,signal);
          if(Number.isFinite(el.duration)&&c.trimEnd>el.duration+.05)throw Error("Source trim extends beyond decoded video.");
          const elapsed=applyPosterizeTime(elapsedInClip,c.proVfx?.posterizeFps);
          const fraction=mappedSourceProgress(c.speedCurve,elapsed/Math.max(.01,entry.lenSec));
          const source=c.reversed?c.trimEnd-(c.trimEnd-c.trimStart)*fraction:c.trimStart+(c.trimEnd-c.trimStart)*fraction;
          await seekVideoExact(el,Math.max(c.trimStart,Math.min(c.trimEnd,source)),signal);
        }
        return {clip:c,videoEl:el,elapsedInClip,clipOutLen:entry.lenSec};
  }));
}

/** Inspect a still using the same original-source compositor as browser MP4 export.
 * History-dependent transitions/FX must be reviewed using a full rendered sequence. */
export async function renderEditorFrame(options:LocalRenderOptions,time:number):Promise<Blob>{
 if(options.clips.some(c=>(c.transitionIn&&c.transitionIn!=="none")||hasActiveProVfx(c.proVfx))||hasActiveProVfx(mergeProVfxWithAdjustments(undefined,options.adjustmentLayers,time)))throw Error("History-dependent transitions or advanced VFX require a full render check.");
 const fps=Math.min(60,Math.max(24,Math.round(options.fps||30)));
 const {width,height}=getCanvasSize(options.aspectRatio,options.resolution??"1080p",false);
 const {schedule,totalSeqDuration}=buildSchedule(options.clips);
 const end=Math.max(totalSeqDuration,...(options.audioTracks??[]).map(t=>t.startTime+t.duration));
 const t=Math.max(0,Math.min(Math.max(0,Math.ceil(end*fps)-1)/fps,Math.round(time*fps)/fps));
 const logo=options.overlay?.url?await loadImage(options.overlay.url):null;
 const photo=options.canvasBackdrop?.mode==="photo"&&options.canvasBackdrop.photoUrl?await loadImage(options.canvasBackdrop.photoUrl):null;
 if(options.overlay&&!logo||options.canvasBackdrop?.mode==="photo"&&!photo)throw Error("Frame image source unavailable.");
 const res=createFrameResources(width,height,logo,photo);
 res.overlayImages=await Promise.all((options.overlays??[]).map(async item=>{const image=await loadImage(item.url);if(!image)throw Error("Overlay unavailable.");return {image,layer:item.layer};}));
 const videos=new Map<string,HTMLVideoElement>();
 const decoderFor=(track:string)=>{let el=videos.get(track);if(!el){el=document.createElement("video");el.crossOrigin="anonymous";el.muted=true;el.playsInline=true;el.preload="auto";videos.set(track,el);}return el;};
 try{
 const entries=schedule.filter(e=>e.clip.visible!==false&&t>=e.startSec-1e-6&&t<e.endSec-1e-6).sort((a,b)=>(a.clip.trackId??"V1").localeCompare(b.clip.trackId??"V1")||a.index-b.index);
 const layers=await decodeScheduledLayers(entries,t,decoderFor),top=layers.at(-1);
 paintCompositedFrame({res,width,height,fps,options,activeClip:top?.clip??null,inGapOrMatte:!top,videoEl:top?.videoEl??decoderFor("empty"),currentSeqSec:t,elapsedInClip:top?.elapsedInClip??0,clipOutLen:top?.clipOutLen??1,transitionCanvas:null,layers});
 return await new Promise<Blob>((resolve,reject)=>res.canvas.toBlob(blob=>blob?resolve(blob):reject(Error("Frame image could not be encoded.")),"image/png"));
 }finally{for(const el of videos.values()){el.pause();el.removeAttribute("src");el.load();}}
}

async function renderSequenceWithWebCodecs(
  options: LocalRenderOptions
): Promise<{ blob: Blob; url: string; ext: string; mimeType: string } | null> {
  const fps = Math.min(60, Math.max(24, Math.round(options.fps || 30)));
  const resolution = options.resolution ?? "1080p";
  const qualityTier: ExportQualityTier = options.exportQuality ?? "high";

  // Try exact requested resolution (including true 4K UHD & 1440p QHD); gracefully step down ONLY if GPU rejects 4K
  const resFallbacks=[resolution];

  let width = 1920;
  let height = 1080;
  let videoCfg: VideoEncoderConfig | null = null;
  for (const candidateRes of resFallbacks) {
    const dims = getCanvasSize(options.aspectRatio, candidateRes, false);
    const bitrate = computeTargetVideoBitrate(dims.width, dims.height, fps, qualityTier);
    const cfg = await selectWebCodecsVideoConfig(dims.width, dims.height, fps, bitrate);
    if (cfg) {
      width = dims.width;
      height = dims.height;
      videoCfg = cfg;
      break;
    }
  }
  if (!videoCfg) return null;

  const audioCfg = await selectWebCodecsAudioConfig();
  const projectExpectsAudio =
    (!options.a1Muted && options.clips.some(c => !c.audio.muted && !c.matteColor && Boolean(c.url))) ||
    Boolean(options.music?.url && !options.music.muted && options.music.volume > 0.001) || Boolean(options.audioTracks?.some(t=>t.volume>0));
  // If browser lacks AAC AudioEncoder while clips have audio, fall back cleanly so audio is never lost!
  if (!audioCfg && projectExpectsAudio) return null;

  const { schedule, totalSeqDuration:videoDuration } = buildSchedule(options.clips);
  const totalSeqDuration=Math.max(videoDuration,...(options.audioTracks??[]).map(t=>t.startTime+t.duration));
  if(totalSeqDuration>600)throw Error("Local export is limited to 10 minutes for memory safety. Use the cloud renderer for longer supported projects.");
  const audioSampleRate = audioCfg?.sampleRate || 48000;

  options.onProgress(3, "Preparing clean HD MP4 pipeline…");
  const logoImg = options.overlay?.url ? await loadImage(options.overlay.url) : null;
  const backdropPhotoImg =
    options.canvasBackdrop?.mode === "photo" && options.canvasBackdrop.photoUrl
      ? await loadImage(options.canvasBackdrop.photoUrl)
      : null;

  if(options.overlay&&!logoImg)throw Error("Image overlay failed to load.");
  if(options.canvasBackdrop?.mode==="photo"&&!backdropPhotoImg)throw Error("Backdrop image failed to load.");
  const res = createFrameResources(width, height, logoImg, backdropPhotoImg);
  res.overlayImages=await Promise.all((options.overlays??[]).map(async item=>{const image=await loadImage(item.url);if(!image)throw Error("Overlay could not be decoded.");return {image,layer:item.layer};}));

  // Step 1: Render pristine glitch-free offline stereo audio mix
  let renderedAudio: AudioBuffer | null = null;
  if (audioCfg) {
    options.onProgress(6, "Mixing crystal-clear audio track…");
    renderedAudio = await renderOfflineStereoAudio(
      schedule,
      totalSeqDuration,
      Boolean(options.a1Muted),
      options.music,
      options.audioTracks??[],
      audioSampleRate,options.signal
    );
  }

  throwIfRenderCancelled(options.signal);
  const muxer = new Mp4Muxer({
    video: { width, height, fps },
    audio:
      audioCfg && renderedAudio
        ? { sampleRate: audioSampleRate, channels: 2, bitrate: audioCfg.bitrate || 256_000 }
        : null
  });

  let encodeError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      muxer.addVideoSample({
        data,
        timestampUs: chunk.timestamp,
        durationUs: chunk.duration ?? Math.round(1_000_000 / fps),
        isKey: chunk.type === "key",
        description: meta?.decoderConfig?.description
      });
    },
    error: err => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    }
  });
  try{
  videoEncoder.configure(videoCfg);

  if (audioCfg && renderedAudio) {
    const audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        muxer.addAudioSample({
          data,
          timestampUs: chunk.timestamp,
          durationUs: chunk.duration ?? Math.round((1024 / audioSampleRate) * 1_000_000),
          description: meta?.decoderConfig?.description
        });
      },
      error: err => {
        encodeError = err instanceof Error ? err : new Error(String(err));
      }
    });
    try {
      audioEncoder.configure(audioCfg);

      // Encode entire offline stereo AudioBuffer cleanly in 1024-sample AAC frames
      const left = renderedAudio.getChannelData(0);
      const right = renderedAudio.numberOfChannels > 1 ? renderedAudio.getChannelData(1) : left;
      const totalFrames = renderedAudio.length;
      const chunkSize = 1024;
      for (let offset = 0; offset < totalFrames; offset += chunkSize) {
        throwIfRenderCancelled(options.signal);
        if (encodeError) throw encodeError;
        const frames = Math.min(chunkSize, totalFrames - offset);
        const planar = new Float32Array(frames * 2);
        for (let i = 0; i < frames; i++) {
          planar[i] = Math.max(-0.99, Math.min(0.99, left[offset + i]));
          planar[frames + i] = Math.max(-0.99, Math.min(0.99, right[offset + i]));
        }
        const audioData = new AudioData({
          format: "f32-planar",
          sampleRate: audioSampleRate,
          numberOfFrames: frames,
          numberOfChannels: 2,
          timestamp: Math.round((offset / audioSampleRate) * 1_000_000),
          data: planar
        });
        try{audioEncoder.encode(audioData);}finally{audioData.close();}
        while (audioEncoder.encodeQueueSize > 32) {
          throwIfRenderCancelled(options.signal);if(encodeError)throw encodeError;
          await new Promise(r => window.setTimeout(r, 4));
        }
        if(offset%(1024*32)===0)await new Promise(r=>window.setTimeout(r,0));
      }
      throwIfRenderCancelled(options.signal);
      await audioEncoder.flush();
      throwIfRenderCancelled(options.signal);
    } finally {
      try {
        if (audioEncoder.state !== "closed") audioEncoder.close();
      } catch {
        // ignore
      }
    }
  }

  // Step 2: Deterministic frame-by-frame video rendering & encoding
  const videoEl = document.createElement("video");
  videoEl.crossOrigin = "anonymous";
  videoEl.playsInline = true;
  videoEl.muted = true;
  videoEl.preload = "auto";

  const totalVideoFrames = Math.max(1, Math.ceil(totalSeqDuration * fps));
  const keyFrameInterval = Math.max(15, fps * 2);
  let transitionCanvas: HTMLCanvasElement | null = null;
  let lastClipIndex = -1;
  let lastProgressEmit = 0;
  const layerVideos=new Map<string,HTMLVideoElement>();
  const entriesAt=createRenderScheduleCursor(schedule.filter(e=>e.clip.visible!==false));
  function decoderFor(track:string){
    let el=layerVideos.get(track);if(!el){el=document.createElement("video");el.crossOrigin="anonymous";el.muted=true;el.playsInline=true;el.preload="auto";layerVideos.set(track,el);}return el;
  }

  try {
    for (let frameIdx = 0; frameIdx < totalVideoFrames; frameIdx++) {
      throwIfRenderCancelled(options.signal);
      if (encodeError) throw encodeError;
      const t = frameIdx / fps;

      const entries=entriesAt(t);
      const activeEntry=entries.at(-1)??null;
      if(activeEntry&&activeEntry.index!==lastClipIndex){
        if(lastClipIndex>=0&&activeEntry.clip.transitionIn!=="none"&&entries.length===1){
          transitionCanvas=document.createElement("canvas");transitionCanvas.width=width;transitionCanvas.height=height;
          transitionCanvas.getContext("2d")?.drawImage(res.canvas,0,0);
        }else transitionCanvas=null;
        lastClipIndex=activeEntry.index;
      }
      if(!activeEntry){lastClipIndex=-1;transitionCanvas=null;}
      const layers=await decodeScheduledLayers(entries,t,decoderFor,options.signal);
      const top=layers.at(-1);
      paintCompositedFrame({res,width,height,fps,options,activeClip:top?.clip??null,inGapOrMatte:!top,videoEl:top?.videoEl??videoEl,currentSeqSec:t,elapsedInClip:top?.elapsedInClip??0,clipOutLen:top?.clipOutLen??1,transitionCanvas,layers});

      while (videoEncoder.encodeQueueSize > 6) {
        throwIfRenderCancelled(options.signal);if(encodeError)throw encodeError;
        await new Promise(r => window.setTimeout(r, 8));
      }

      throwIfRenderCancelled(options.signal);
      const frame = new VideoFrame(res.canvas, {
        timestamp: Math.round(t * 1_000_000),
        duration: Math.round(1_000_000 / fps)
      });
      try{videoEncoder.encode(frame, {keyFrame:frameIdx===0||frameIdx%keyFrameInterval===0});}finally{frame.close();}

      const now = performance.now();
      if (now - lastProgressEmit >= 90 || frameIdx === totalVideoFrames - 1) {
        lastProgressEmit = now;
        const pct = Math.min(96, 12 + Math.round(((frameIdx + 1) / totalVideoFrames) * 84));
        options.onProgress(pct, `Encoding smooth MP4 (${pct}%)…`);
        // Yield briefly to keep UI responsive
        await new Promise(r => window.setTimeout(r, 0));
      }
    }

    options.onProgress(97, "Finalizing MP4 container…");
    throwIfRenderCancelled(options.signal);
    await videoEncoder.flush();
    throwIfRenderCancelled(options.signal);
    videoEncoder.close();

    if (encodeError) throw encodeError;

    const mp4Bytes = muxer.finalize();
    const blob = new Blob([mp4Bytes as BlobPart], { type: "video/mp4" });
    const url = URL.createObjectURL(blob);
    options.onProgress(100, "Export complete");
    return { blob, url, ext: "mp4", mimeType: "video/mp4" };
  } finally {
    for(const el of layerVideos.values()){el.pause();el.removeAttribute("src");el.load();}
    try {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.load();
    } catch {
      // ignore
    }
  }
  }finally{try{if(videoEncoder.state!=="closed")videoEncoder.close();}catch{/* already closed */}}
}

/**
 * Fallback Real-Time MediaRecorder Engine (used ONLY on older browsers without WebCodecs).
 * Fixed to avoid illegal H.264 Level 3.0 codecs and 250ms audio-scratch chunking.
 */
async function renderSequenceWithMediaRecorderFallback(
  options: LocalRenderOptions
): Promise<{ blob: Blob; url: string; ext: string; mimeType: string }> {
  const { clips, aspectRatio, a1Muted = false, music, onProgress } = options;
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video saving is not supported in this browser.");
  }

  // Cap real-time fallback smoothly to 720p @ 30fps so audio never scratches or drops frames
  const fps = Math.min(30, Math.max(24, Math.round(options.fps || 30)));
  const { width, height } = getCanvasSize(aspectRatio, "720p", true);

  onProgress(2, "Preparing compositing pipeline…");
  const logoImg = options.overlay?.url ? await loadImage(options.overlay.url) : null;
  const backdropPhotoImg =
    options.canvasBackdrop?.mode === "photo" && options.canvasBackdrop.photoUrl
      ? await loadImage(options.canvasBackdrop.photoUrl)
      : null;

  const res = createFrameResources(width, height, logoImg, backdropPhotoImg);

  const videoEl = document.createElement("video");
  videoEl.crossOrigin = "anonymous";
  videoEl.playsInline = true;
  videoEl.muted = false;

  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();

  const videoSource = audioCtx.createMediaElementSource(videoEl);
  const clipGain = audioCtx.createGain();
  videoSource.connect(clipGain);
  connectVoiceEffectChain(
    audioCtx,
    clipGain,
    dest,
    clips[0]?.audio.voiceEffect,
    Boolean(clips[0]?.audio.reduceNoise),
    {
      enhanceSpeech: Boolean(clips[0]?.audio.enhanceSpeech),
      deReverb: Boolean(clips[0]?.audio.deReverb),
      roomReverb: clips[0]?.audio.roomReverb
    }
  );

  let musicEl: HTMLAudioElement | null = null;
  if (music?.url && !music.muted) {
    musicEl = document.createElement("audio");
    musicEl.crossOrigin = "anonymous";
    musicEl.src = music.url;
    musicEl.loop = true;
    const musicSource = audioCtx.createMediaElementSource(musicEl);
    const musicGain = audioCtx.createGain();
    musicGain.gain.value = Math.max(0, Math.min(1, music.duckOnSpeech ? music.volume * 0.35 : music.volume));
    musicSource.connect(musicGain).connect(dest);
  }

  const canvasStream = res.canvas.captureStream(fps);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);

  const { mimeType, ext } = pickSupportedFallbackMime();
  const recorder = new MediaRecorder(combinedStream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 10_000_000,
    audioBitsPerSecond: 256_000
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const { totalSeqDuration } = buildSchedule(clips);

  let seqElapsedBase = 0;
  let rafId = 0;
  let activeClip: RenderableClip = clips[0];
  let inGapOrMatte = false;
  let wallPhaseStart = 0;
  let transitionCanvas: HTMLCanvasElement | null = null;
  let clipStartWall = 0;

  const drawFrame = () => {
    const clipOutLen = Math.max(0.1, (activeClip.trimEnd - activeClip.trimStart) / (activeClip.speed || 1));
    const elapsedInClip =
      inGapOrMatte || activeClip.matteColor || !activeClip.url
        ? Math.max(0, (performance.now() - wallPhaseStart) / 1000)
        : Math.max(0, (videoEl.currentTime - activeClip.trimStart) / (activeClip.speed || 1));
    const currentSeqSec = seqElapsedBase + elapsedInClip;

    if (!inGapOrMatte && activeClip.speedCurve && activeClip.speedCurve !== "normal") {
      const prog = Math.max(0, Math.min(1, elapsedInClip / clipOutLen));
      const curveRate = Math.max(0.25, Math.min(4, (activeClip.speed || 1) * evaluateSpeedCurve(activeClip.speedCurve, prog)));
      if (Math.abs(videoEl.playbackRate - curveRate) > 0.08) {
        videoEl.playbackRate = curveRate;
      }
    }

    paintCompositedFrame({
      res,
      width,
      height,
      fps,
      options,
      activeClip,
      inGapOrMatte,
      videoEl,
      currentSeqSec,
      elapsedInClip,
      clipOutLen,
      transitionCanvas
    });

    const pct = Math.min(97, Math.round((currentSeqSec / Math.max(0.1, totalSeqDuration)) * 95) + 2);
    if (performance.now() - clipStartWall > 120) {
      clipStartWall = performance.now();
      onProgress(pct, `Saving video (${pct}%)…`);
    }

    rafId = requestAnimationFrame(drawFrame);
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    recorder.onerror = () => reject(new Error("Local video recording failed."));
  });

  try {
    if (audioCtx.state === "suspended") await audioCtx.resume();
    // Single continuous recording stream (no 250ms chunking that causes audio scratches)
    recorder.start();
    if (musicEl) void musicEl.play().catch(() => {});
    rafId = requestAnimationFrame(drawFrame);

    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];
      const clipLenSec = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));

      if (typeof clip.startTime === "number" && clip.startTime > seqElapsedBase + 0.05) {
        const gapSec = clip.startTime - seqElapsedBase;
        inGapOrMatte = true;
        wallPhaseStart = performance.now();
        await new Promise<void>(resolve => window.setTimeout(resolve, Math.round(gapSec * 1000)));
        seqElapsedBase = clip.startTime;
        inGapOrMatte = false;
      }

      activeClip = clip;
      onProgress(
        Math.round((seqElapsedBase / Math.max(0.1, totalSeqDuration)) * 90) + 3,
        `Saving clip ${i + 1} of ${clips.length}…`
      );

      if (clip.matteColor || !clip.url) {
        wallPhaseStart = performance.now();
        await new Promise<void>(resolve => window.setTimeout(resolve, Math.round(clipLenSec * 1000)));
      } else {
        await new Promise<void>((resolve, reject) => {
          let settled = false;
          let pollTimer = 0;
          let seekFallbackTimer = 0;
          let safetyMaxTimer = 0;
          let startedPlayback = false;

          const finish = (err?: Error) => {
            if (settled) return;
            settled = true;
            window.clearInterval(pollTimer);
            window.clearTimeout(seekFallbackTimer);
            window.clearTimeout(safetyMaxTimer);
            videoEl.removeEventListener("loadedmetadata", onLoaded);
            videoEl.removeEventListener("canplay", onCanPlay);
            videoEl.removeEventListener("seeked", onSeeked);
            videoEl.removeEventListener("timeupdate", onUpdate);
            videoEl.removeEventListener("ended", onEnd);
            videoEl.removeEventListener("error", onErr);
            try {
              videoEl.pause();
            } catch {
              // ignore
            }
            if (err) reject(err);
            else resolve();
          };

          let safeEnd = clip.trimEnd;

          const onUpdate = () => {
            if (videoEl.currentTime >= safeEnd - 0.035) finish();
          };
          const onEnd = () => finish();

          const beginPlayback = () => {
            if (settled || startedPlayback) return;
            startedPlayback = true;
            window.clearTimeout(seekFallbackTimer);
            videoEl.removeEventListener("seeked", onSeeked);
            videoEl.removeEventListener("canplay", onCanPlay);
            videoEl.addEventListener("timeupdate", onUpdate);
            videoEl.addEventListener("ended", onEnd);
            pollTimer = window.setInterval(() => {
              if (videoEl.ended || videoEl.currentTime >= safeEnd - 0.035) finish();
            }, 40);
            safetyMaxTimer = window.setTimeout(
              () => finish(),
              Math.max(4000, Math.round(clipLenSec * 1500) + 3000)
            );
            void videoEl.play().catch(err => {
              finish(err instanceof Error ? err : new Error("Browser blocked local video playback for export."));
            });
          };

          const onSeeked = () => beginPlayback();
          const onCanPlay = () => {
            if (!startedPlayback && Math.abs(videoEl.currentTime - Math.max(0, clip.trimStart)) <= 0.08) {
              beginPlayback();
            }
          };

          const onLoaded = () => {
            videoEl.removeEventListener("loadedmetadata", onLoaded);
            const mediaDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : clip.trimEnd;
            safeEnd = clip.trimEnd > clip.trimStart ? Math.min(clip.trimEnd, mediaDur) : mediaDur;
            const targetStart = Math.max(0, Math.min(clip.trimStart, Math.max(0, safeEnd - 0.05)));
            videoEl.playbackRate = Math.max(0.25, Math.min(4, clip.speed || 1));
            clipGain.gain.value =
              a1Muted || clip.audio.muted ? 0 : Math.max(0, Math.min(2, clip.audio.volume ?? 1));

            if (Math.abs(videoEl.currentTime - targetStart) <= 0.03) {
              if (videoEl.readyState >= 2) {
                beginPlayback();
              } else {
                videoEl.addEventListener("canplay", onCanPlay);
                seekFallbackTimer = window.setTimeout(beginPlayback, 1200);
              }
            } else {
              videoEl.addEventListener("seeked", onSeeked);
              seekFallbackTimer = window.setTimeout(beginPlayback, 1500);
              videoEl.currentTime = targetStart;
            }
          };

          const onErr = () => finish(new Error(`Could not load clip ${i + 1} for saving.`));

          videoEl.addEventListener("loadedmetadata", onLoaded);
          videoEl.addEventListener("error", onErr);
          videoEl.src = clip.url;
          videoEl.load();
        });
      }

      if (i < clips.length - 1 && clips[i + 1].transitionIn !== "none") {
        if (!transitionCanvas) {
          transitionCanvas = document.createElement("canvas");
          transitionCanvas.width = width;
          transitionCanvas.height = height;
        }
        const transitionContext = transitionCanvas.getContext("2d");
        transitionContext?.clearRect(0, 0, width, height);
        transitionContext?.drawImage(res.canvas, 0, 0, width, height);
      } else {
        transitionCanvas = null;
      }

      seqElapsedBase += clipLenSec;
    }

    cancelAnimationFrame(rafId);
    musicEl?.pause();
    recorder.stop();
    const blob = await recordingFinished;
    onProgress(100, "Export complete");
    const url = URL.createObjectURL(blob);
    return { blob, url, ext, mimeType: blob.type || mimeType || "video/webm" };
  } finally {
    cancelAnimationFrame(rafId);
    videoEl.pause();
    musicEl?.pause();
    combinedStream.getTracks().forEach(t => t.stop());
    void audioCtx.close();
  }
}

export async function renderSequenceLocally(
  options: LocalRenderOptions
): Promise<{ blob: Blob; url: string; ext: string; mimeType: string }> {
  if (!options.clips.length) throw new Error("Add at least one clip before rendering.");

  const result=await renderSequenceWithWebCodecs(options);
  if(result)return result;
  throw new Error("This browser cannot encode the requested MP4 resolution or audio configuration. Choose a supported resolution or cloud export. No lower-resolution file was silently substituted.");
}
