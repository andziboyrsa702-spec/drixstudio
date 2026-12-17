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
  resolveStickerIconKind
} from "./drix-engine";

export type RenderableClip = {
  url: string;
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
  audio: ClipAudioSettings;
};

export type LocalRenderOptions = {
  clips: RenderableClip[];
  aspectRatio: AspectRatio;
  resolution?: "720p" | "1080p" | "1440p" | "4k";
  videoFitMode?: "cover" | "contain";
  a1Muted?: boolean;
  fps: number;
  overlay?: { url: string; layer: OverlayLayer } | null;
  textLayers?: TextLayer[];
  canvasShapes?: CanvasShape[];
  stickers?: StickerLayer[];
  templateOverlays?: VideoTemplateOverlay[];
  canvasBackdrop?: CanvasBackdrop;
  letterbox?: LetterboxKind;
  timecodeBurnIn?: boolean;
  mosaicBoxes?: MosaicBlurBox[];
  music?: { url: string; volume: number; duckOnSpeech: boolean; muted: boolean } | null;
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
  };
  onProgress: (pct: number, label: string) => void;
};

function getCanvasSize(
  aspect: AspectRatio,
  resolution: "720p" | "1080p" | "1440p" | "4k" = "1080p"
): { width: number; height: number } {
  // Cap browser MediaRecorder at 1080p/1440p for smooth hardware encoding without dropped frames
  const shortSide =
    resolution === "720p" ? 720 : resolution === "1440p" || resolution === "4k" ? 1080 : 1080;
  if (aspect === "9:16") {
    const w = resolution === "720p" ? 720 : 1080;
    return { width: w, height: Math.round((w * 16) / 9) };
  }
  if (aspect === "4:5") {
    const h = shortSide;
    return { width: Math.round((h * 4) / 5), height: h };
  }
  if (aspect === "1:1") {
    return { width: shortSide, height: shortSide };
  }
  return { width: Math.round((shortSide * 16) / 9), height: shortSide };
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

function pickSupportedMime(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" }
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "", ext: "webm" };
}

export async function renderSequenceLocally(
  options: LocalRenderOptions
): Promise<{ blob: Blob; url: string; ext: string; mimeType: string }> {
  const {
    clips,
    aspectRatio,
    resolution = "1080p",
    videoFitMode = "cover",
    a1Muted = false,
    fps,
    overlay,
    textLayers = [],
    canvasShapes = [],
    stickers = [],
    templateOverlays = [],
    canvasBackdrop,
    letterbox = "none",
    timecodeBurnIn = false,
    mosaicBoxes = [],
    music,
    captions,
    captionStyle,
    onProgress
  } = options;
  if (!clips.length) throw new Error("Add at least one clip before rendering.");
  if (typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is not supported in this browser.");
  }

  const { width, height } = getCanvasSize(aspectRatio, resolution);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize 2D compositing canvas.");

  // Reusable offscreen surfaces keep optional glow and film-grain work out of
  // the main clip draw path when those effects are disabled.
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = width;
  glowCanvas.height = height;
  const glowCtx = glowCanvas.getContext("2d");
  const keyCanvas = document.createElement("canvas");
  keyCanvas.width = width;
  keyCanvas.height = height;
  const keyCtx = keyCanvas.getContext("2d", { willReadFrequently: true });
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

  onProgress(2, "Preparing compositing pipeline…");
  const logoImg = overlay?.url ? await loadImage(overlay.url) : null;
  const backdropPhotoImg =
    canvasBackdrop?.mode === "photo" && canvasBackdrop.photoUrl
      ? await loadImage(canvasBackdrop.photoUrl)
      : null;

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
    Boolean(clips[0]?.audio.reduceNoise)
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

  const canvasStream = canvas.captureStream(Math.min(60, Math.max(24, fps || 30)));
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);

  const { mimeType, ext } = pickSupportedMime();
  const recorder = new MediaRecorder(combinedStream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 6_000_000,
    audioBitsPerSecond: 192_000
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const totalSeqDuration = (() => {
    let cursor = 0;
    for (const c of clips) {
      const clipStart = typeof c.startTime === "number" && c.startTime > cursor ? c.startTime : cursor;
      const len = Math.max(0.1, (c.trimEnd - c.trimStart) / (c.speed || 1));
      cursor = clipStart + len;
    }
    return Math.max(0.1, cursor);
  })();

  let seqElapsedBase = 0;
  let rafId = 0;
  let activeClip: RenderableClip = clips[0];
  let inGapOrMatte = false;
  let wallPhaseStart = 0;
  let transitionCanvas: HTMLCanvasElement | null = null;
  let clipStartWall = 0;

  const drawFrame = () => {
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

    if (activeClip.matteColor && !inGapOrMatte) {
      ctx.fillStyle = activeClip.matteColor;
      ctx.fillRect(0, 0, width, height);
    } else if (!inGapOrMatte && videoEl.readyState >= 2) {
      const vw = videoEl.videoWidth || width;
      const vh = videoEl.videoHeight || height;

      // DRIX Blur Fill Background Layer
      if (canvasBackdrop?.mode === "blur") {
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
      const clipOutLen = Math.max(0.1, (activeClip.trimEnd - activeClip.trimStart) / (activeClip.speed || 1));
      const elapsedInClip = Math.max(0, (videoEl.currentTime - activeClip.trimStart) / (activeClip.speed || 1));
      const progress = Math.max(0, Math.min(1, elapsedInClip / clipOutLen));
      const transitionProgress = getTransitionProgress(elapsedInClip, activeClip.transitionDuration ?? 0.6);
      const tr = evaluateTransitionState(activeClip.transitionIn, transitionProgress);
      const an = evaluateClipAnimationState(activeClip.animation, elapsedInClip, clipOutLen);
      const mot = evaluateEffectMotion(activeClip.effects?.motion, elapsedInClip);

      // Dynamic Speed Curve modulation during playback/render
      if (activeClip.speedCurve && activeClip.speedCurve !== "normal") {
        const curveRate = Math.max(0.25, Math.min(4, (activeClip.speed || 1) * evaluateSpeedCurve(activeClip.speedCurve, progress)));
        if (Math.abs(videoEl.playbackRate - curveRate) > 0.08) {
          videoEl.playbackRate = curveRate;
        }
      }

      if (transitionCanvas && transitionProgress < 1 && activeClip.transitionIn !== "none") {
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

      // Apply Video Mask, Interactive Crop, or Shape Wipe Transition clipping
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
        // Real alpha-transparent background removal composited cleanly over the replacement backdrop!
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

      // Chromatic fringe + RGB Glitch transition pass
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

      // Transition Flash / Light Leak / Film Burn / Strobe overlay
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

    // Cinematic Vignette Effect
    if (activeClip.effects?.vignette && activeClip.effects.vignette > 0) {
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

    // Soft bloom is composited from a blurred copy of the rendered frame.
    const glowAmount = Math.max(0, Math.min(1, (activeClip.effects?.glow ?? 0) / 100));
    if (glowAmount > 0 && glowCtx) {
      glowCtx.clearRect(0, 0, width, height);
      glowCtx.filter = `blur(${(4 + glowAmount * 18).toFixed(1)}px) brightness(1.65) saturate(1.15)`;
      glowCtx.drawImage(canvas, 0, 0, width, height);
      glowCtx.filter = "none";
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = glowAmount * 0.34;
      ctx.drawImage(glowCanvas, 0, 0);
      ctx.restore();
    }

    // Procedural DRIX Surface Texture Overlay
    if (canvasBackdrop?.texture && canvasBackdrop.texture !== "none") {
      drawSurfaceTextureOverlay(ctx, canvasBackdrop.texture, width, height, canvasBackdrop.textureOpacity ?? 28, canvasBackdrop.color || "#f59e0b");
    }

    // Fine-grain film texture uses a reusable tiled noise surface.
    const grainAmount = Math.max(0, Math.min(1, (activeClip.effects?.grain ?? 0) / 100));
    if (grainAmount > 0 && grainPattern) {
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = grainAmount * 0.32;
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // V2 Transparent PNG Logo Overlay (alpha preserved)
    if (logoImg && overlay?.layer) {
      ctx.save();
      const targetW = (width * (overlay.layer.scale || 16)) / 100;
      const targetH = (logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth)) * targetW;
      const lx = (width * (overlay.layer.x ?? 82)) / 100 - targetW / 2;
      const ly = (height * (overlay.layer.y ?? 12)) / 100 - targetH / 2;
      ctx.globalAlpha = (overlay.layer.opacity ?? 90) / 100;
      ctx.drawImage(logoImg, lx, ly, targetW, targetH);
      ctx.restore();
    }

    // Burned-in Synchronized Captions, DRIX Shapes & Rich Text Layers
    const currentSeqSec =
      inGapOrMatte || activeClip.matteColor || !activeClip.url
        ? seqElapsedBase + Math.max(0, (performance.now() - wallPhaseStart) / 1000)
        : seqElapsedBase + Math.max(0, (videoEl.currentTime - activeClip.trimStart) / (activeClip.speed || 1));

    // DRIX-style Graphic Elements (Badges, Lower-Third Bars, Frames, Dividers)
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

    // Video Template Overlays (100+ DRIX Broadcast & Video Templates baked into export!)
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

    const elapsedForTrack = Math.max(0, (videoEl.currentTime - activeClip.trimStart) / (activeClip.speed || 1));
    const attachedTrack =
      activeClip.cameraTrack?.enabled && activeClip.cameraTrack.mode === "attach-overlay"
        ? evaluateCameraTrackAtTime(activeClip.cameraTrack, elapsedForTrack)
        : null;

    // Rich Animated Text Layers (112 Studio Fonts + 12 Text Effects!)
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
        activeClip.cameraTrack?.attachedItemKind === "text" &&
        activeClip.cameraTrack?.attachedItemId === layer.id;
      const cx = (width * (pinnedText ? attachedTrack.x : layer.x)) / 100;
      const cy = (height * (pinnedText ? attachedTrack.y : layer.y)) / 100 + yShift;
      const pxSize = Math.round(((layer.fontSize || 28) * (layer.scale || 100)) / 100 * (width / 720));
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

    // Vector Broadcast Overlays & Callouts baked into exported frames (zero emojis)
    for (const stk of stickers) {
      if (currentSeqSec < stk.startTime || currentSeqSec > stk.endTime) continue;
      const anim = evaluateStickerAnimation(stk.animation, Math.max(0, currentSeqSec - stk.startTime));
      const pinnedStk =
        attachedTrack &&
        activeClip.cameraTrack?.attachedItemKind === "sticker" &&
        activeClip.cameraTrack?.attachedItemId === stk.id;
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

    // Privacy Mosaic / Blur Boxes baked into exported frames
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
      ctx.filter = `blur(${Math.max(6, box.strength)}px)`;
      ctx.drawImage(canvas, 0, 0);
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

    const captionTime = currentSeqSec + (captionStyle.syncOffsetMs ?? 0) / 1000;
    const cue = captions.find(c => captionTime >= c.start && captionTime <= c.end);
    if (cue && cue.text.trim()) {
      const styleDef = getCaptionStyleDef(captionStyle.preset);
      ensureDRIXFontLoaded(styleDef.fontFamily);
      if (styleDef.accentFontFamily) ensureDRIXFontLoaded(styleDef.accentFontFamily);
      const useKaraoke = captionStyle.karaokeWordHighlight ?? styleDef.karaoke;
      const highlightColor = captionStyle.highlightColor || styleDef.highlightColor;
      const isUpper = captionStyle.uppercase ?? styleDef.uppercase;
      const mode = styleDef.highlightMode;
      const layout = styleDef.layoutMode || "inline-flow";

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
        (captionStyle.background && styleDef.id === "classic-box");
      const resolvedBg =
        styleDef.bgColor !== "transparent" ? styleDef.bgColor : "rgba(0,0,0,0.82)";

      // Helper draws one word at (drawX, drawY) with full 16-mode highlight & font support
      const drawCanvasWord = (
        w: string,
        drawX: number,
        drawY: number,
        wWidth: number,
        wPxSize: number,
        fontStr: string,
        isActive: boolean,
        isSpoken: boolean,
        isUpcoming: boolean
      ) => {
        ctx.save();
        ctx.font = fontStr;
        const cx = drawX + wWidth / 2;
        ctx.translate(cx, drawY);
        if (isActive && mode === "kinetic-slant") {
          ctx.transform(1, 0, -0.1, 1, 0, -2);
          ctx.scale(1.08, 1.08);
        } else if (isActive && layout === "split-ribbon") {
          ctx.rotate(((styleDef.activeWordTiltDeg ?? -2.8) * Math.PI) / 180);
          ctx.scale(1.07, 1.07);
        } else if (isActive && styleDef.wordMotion !== "steady") {
          const boost = styleDef.wordMotion === "pop" || styleDef.wordMotion === "bounce" ? 1.08 : 1.04;
          ctx.scale(boost, boost);
        }
        ctx.translate(-cx, -drawY);

        if ((mode === "spotlight" || mode === "blur-focus") && !isActive) {
          ctx.globalAlpha = isSpoken ? 0.56 : 0.36;
          if (mode === "blur-focus") ctx.filter = "blur(2px)";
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

        if (isActive && styleDef.glowColor) {
          ctx.shadowColor = styleDef.glowColor;
          ctx.shadowBlur = 14;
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
          if (styleDef.strokeColor !== "transparent" && !isPillLike) {
            ctx.lineWidth = Math.max(3, wPxSize * ((styleDef.strokeWidthPx ?? 2) * 0.048));
            ctx.strokeStyle = styleDef.strokeColor;
            ctx.lineJoin = "round";
            ctx.strokeText(w, drawX, drawY);
          }

          if (isActive && mode === "metallic-foil") {
            const stops = styleDef.foilStops ?? ["#ffffff", highlightColor, "#b45309"];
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
            ctx.fillStyle = highlightColor;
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
        drawCanvasWord(heroWord, -hw / 2, 0, hw, heroPx, heroFont, true, false, false);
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
        drawCanvasWord(punchWord, -punchW / 2, topPx * 0.52, punchW, punchPx, punchFont, true, false, false);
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
          drawCanvasWord(w, -ww / 2, wy, ww, wPx, wFont, isActive, wi < safeActiveIdx, wi > safeActiveIdx);
        });
        ctx.restore();
      } else if (useKaraoke && visibleWords.length > 0) {
        const prefixText = isUpper ? speakerPrefix.toUpperCase() : speakerPrefix;
        const prefixW = prefixText ? ctx.measureText(prefixText).width : 0;
        const spaceW = ctx.measureText(" ").width * 1.12;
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

        if (showBg || layout === "news-chyron" || layout === "magazine-card" || layout === "speech-bubble" || layout === "hud-bracket" || layout === "letterbox-bar") {
          ctx.fillStyle = resolvedBg;
          ctx.beginPath();
          ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, boxRad);
          ctx.fill();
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
            const accent = styleDef.accentBarColor || highlightColor;
            ctx.fillStyle = accent;
            ctx.fillRect(-boxW / 2 + boxPadX, -boxH / 2 + 12, 18, 3);
            ctx.font = `700 ${Math.round(pxSize * 0.36)}px 'Inter', sans-serif`;
            ctx.textAlign = "left";
            ctx.fillText(styleDef.badgeLabel || "EDITORIAL", -boxW / 2 + boxPadX + 26, -boxH / 2 + 14);
          } else if (layout === "hud-bracket") {
            const c = styleDef.accentBarColor || highlightColor;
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
          ctx.fillStyle = styleDef.textColor;
          ctx.fillText(prefixText, cursorX, textOffsetY);
          ctx.globalAlpha = 1;
          cursorX += prefixW;
        }

        for (let wi = 0; wi < wordMeta.length; wi++) {
          const item = wordMeta[wi];
          drawCanvasWord(
            item.w,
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
          ctx.fillStyle = highlightColor;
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

    const pct = Math.min(97, Math.round((currentSeqSec / Math.max(0.1, totalSeqDuration)) * 95) + 2);
    if (performance.now() - clipStartWall > 120) {
      clipStartWall = performance.now();
      onProgress(pct, `Baking frames (${pct}%)…`);
    }

    rafId = requestAnimationFrame(drawFrame);
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    recorder.onerror = () => reject(new Error("Local video recording failed."));
  });

  try {
    if (audioCtx.state === "suspended") await audioCtx.resume();
    recorder.start(250);
    if (musicEl) void musicEl.play().catch(() => {});
    rafId = requestAnimationFrame(drawFrame);

    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];
      const clipLenSec = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));

      // Respect any timeline gap before this clip cleanly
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

      // Matte color cards / clips without video URL render cleanly via wall-clock timer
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
            if (videoEl.currentTime >= safeEnd - 0.035) {
              finish();
            }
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
            // High-precision 40ms poll guarantees exact trim-out exit even on very short clips
            pollTimer = window.setInterval(() => {
              if (videoEl.ended || videoEl.currentTime >= safeEnd - 0.035) {
                finish();
              }
            }, 40);
            // Generous wall-clock safety cap so a stalled frame can never freeze the browser forever
            safetyMaxTimer = window.setTimeout(() => {
              finish();
            }, Math.max(4000, Math.round(clipLenSec * 1500) + 3000));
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
            safeEnd =
              clip.trimEnd > clip.trimStart ? Math.min(clip.trimEnd, mediaDur) : mediaDur;
            const targetStart = Math.max(0, Math.min(clip.trimStart, Math.max(0, safeEnd - 0.05)));
            videoEl.playbackRate = Math.max(0.25, Math.min(4, clip.speed || 1));
            clipGain.gain.value =
              a1Muted || clip.audio.muted ? 0 : Math.max(0, Math.min(2, clip.audio.volume ?? 1));

            // CRITICAL FIX: Chrome/Edge do NOT emit 'seeked' when setting currentTime=0 on a clip already at 0!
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
        transitionContext?.drawImage(canvas, 0, 0, width, height);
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
