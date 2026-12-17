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

function getCanvasSize(aspect: AspectRatio): { width: number; height: number } {
  if (aspect === "9:16") return { width: 720, height: 1280 };
  if (aspect === "4:5") return { width: 864, height: 1080 };
  if (aspect === "1:1") return { width: 1080, height: 1080 };
  return { width: 1280, height: 720 };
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

  const { width, height } = getCanvasSize(aspectRatio);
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

  const totalSeqDuration = clips.reduce(
    (sum, c) => sum + Math.max(0.1, (c.trimEnd - c.trimStart) / (c.speed || 1)),
    0
  );

  let seqElapsedBase = 0;
  let rafId = 0;
  let activeClip: RenderableClip = clips[0];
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

    if (videoEl.readyState >= 2) {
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

      const baseScale = Math.min(width / vw, height / vh);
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
      seqElapsedBase + Math.max(0, (videoEl.currentTime - activeClip.trimStart) / (activeClip.speed || 1));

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
      const useKaraoke = captionStyle.karaokeWordHighlight ?? styleDef.karaoke;
      const highlightColor = captionStyle.highlightColor || styleDef.highlightColor;
      const isUpper = captionStyle.uppercase ?? styleDef.uppercase;
      const mode = styleDef.highlightMode;

      ctx.save();
      const pxSize = Math.round(((captionStyle.fontSize || 20) / 18) * Math.max(26, height * 0.04));
      const fontStylePrefix = styleDef.italic ? "italic " : "";
      ctx.font = `${fontStylePrefix}${styleDef.fontWeight} ${pxSize}px ${styleDef.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const yPos =
        captionStyle.position === "top"
          ? height * 0.1
          : captionStyle.position === "center"
            ? height * 0.5
            : height * 0.88;

      const speakerPrefix = captionStyle.showSpeaker && cue.speaker ? `${cue.speaker}: ` : "";
      const wordState = getActiveCaptionWordState(cue, currentSeqSec, captionStyle.syncOffsetMs ?? 0);
      const rawWords = wordState.words.map(w => (isUpper ? w.toUpperCase() : w));
      const visibleWords =
        useKaraoke && mode === "typewriter"
          ? rawWords.slice(0, Math.max(1, wordState.activeIndex + 1))
          : rawWords;

      const showBg =
        styleDef.bgColor !== "transparent" ||
        (captionStyle.background && styleDef.id === "classic-box");
      const resolvedBg =
        styleDef.bgColor !== "transparent" ? styleDef.bgColor : "rgba(0,0,0,0.82)";

      if (useKaraoke && visibleWords.length > 0) {
        const prefixText = isUpper ? speakerPrefix.toUpperCase() : speakerPrefix;
        const prefixW = prefixText ? ctx.measureText(prefixText).width : 0;
        const spaceW = ctx.measureText(" ").width * 1.12;
        const wordWidths = visibleWords.map(w => ctx.measureText(w).width);
        const cursorExtra = mode === "typewriter" ? pxSize * 0.52 : 0;
        const totalW =
          prefixW +
          wordWidths.reduce((a, b) => a + b, 0) +
          spaceW * Math.max(0, visibleWords.length - 1) +
          cursorExtra;
        const maxLineW = width - 84;
        const fitScale = totalW > maxLineW && totalW > 0 ? maxLineW / totalW : 1;

        ctx.save();
        ctx.translate(width / 2, yPos);
        if (fitScale < 1) ctx.scale(fitScale, fitScale);

        const boxPadX = Math.round(pxSize * 0.58);
        const boxPadY = Math.round(pxSize * 0.36);
        const boxW = totalW + boxPadX * 2;
        const boxH = pxSize + boxPadY * 2;
        const boxRad = Math.min(boxH / 2, styleDef.bgRadiusPx ?? 8);

        if (showBg) {
          ctx.fillStyle = resolvedBg;
          ctx.beginPath();
          ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, boxRad);
          ctx.fill();
          if (styleDef.bgBorderColor) {
            ctx.strokeStyle = styleDef.bgBorderColor;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          if (styleDef.accentBarColor) {
            ctx.fillStyle = styleDef.accentBarColor;
            ctx.fillRect(-boxW / 2, -boxH / 2, 5, boxH);
          }
        }

        let cursorX = -totalW / 2;
        ctx.textAlign = "left";
        if (prefixText) {
          ctx.globalAlpha = 0.78;
          ctx.fillStyle = styleDef.textColor;
          ctx.fillText(prefixText, cursorX, 0);
          ctx.globalAlpha = 1;
          cursorX += prefixW;
        }

        for (let wi = 0; wi < visibleWords.length; wi++) {
          const w = visibleWords[wi];
          const wWidth = wordWidths[wi];
          const isActive = wi === wordState.activeIndex;
          const isSpoken = wi < wordState.activeIndex;
          const isUpcoming = wi > wordState.activeIndex;

          ctx.save();
          const cx = cursorX + wWidth / 2;
          ctx.translate(cx, 0);
          if (isActive && mode === "kinetic-slant") {
            ctx.transform(1, 0, -0.1, 1, 0, -2);
            ctx.scale(1.08, 1.08);
          } else if (isActive && styleDef.wordMotion !== "steady") {
            const boost = styleDef.wordMotion === "pop" || styleDef.wordMotion === "bounce" ? 1.08 : 1.04;
            ctx.scale(boost, boost);
          }
          ctx.translate(-cx, 0);

          if (mode === "spotlight" && !isActive) {
            ctx.globalAlpha = isSpoken ? 0.56 : 0.36;
          }

          if (isActive && (mode === "pill" || mode === "box-invert")) {
            const pX = Math.round(pxSize * 0.24);
            const pY = Math.round(pxSize * 0.22);
            ctx.fillStyle = styleDef.highlightBgColor || highlightColor;
            ctx.beginPath();
            ctx.roundRect(
              cursorX - pX,
              -pxSize / 2 - pY * 0.5,
              wWidth + pX * 2,
              pxSize + pY,
              mode === "pill" ? Math.round(pxSize * 0.24) : 3
            );
            ctx.fill();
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
            ctx.lineWidth = Math.max(2, pxSize * 0.06);
            ctx.strokeStyle = styleDef.strokeColor || "#ffffff";
            ctx.lineJoin = "round";
            ctx.strokeText(w, cursorX, 0);
          } else {
            if (styleDef.strokeColor !== "transparent" && !(isActive && (mode === "pill" || mode === "box-invert"))) {
              ctx.lineWidth = Math.max(3, pxSize * ((styleDef.strokeWidthPx ?? 2) * 0.048));
              ctx.strokeStyle = styleDef.strokeColor;
              ctx.lineJoin = "round";
              ctx.strokeText(w, cursorX, 0);
            }

            if (isActive && mode === "metallic-foil") {
              const stops = styleDef.foilStops ?? ["#ffffff", highlightColor, "#b45309"];
              const grad = ctx.createLinearGradient(cursorX, -pxSize / 2, cursorX + wWidth, pxSize / 2);
              grad.addColorStop(0, stops[0]);
              grad.addColorStop(0.5, stops[1]);
              grad.addColorStop(1, stops[2]);
              ctx.fillStyle = grad;
              ctx.fillText(w, cursorX, 0);
            } else if (isActive && mode === "karaoke-sweep") {
              ctx.fillStyle = styleDef.upcomingColor || styleDef.textColor;
              ctx.fillText(w, cursorX, 0);
              const sweepW = Math.max(2, wWidth * Math.max(0.08, Math.min(1, wordState.wordProgress)));
              ctx.save();
              ctx.beginPath();
              ctx.rect(cursorX - 2, -pxSize, sweepW + 2, pxSize * 2);
              ctx.clip();
              ctx.fillStyle = highlightColor;
              ctx.fillText(w, cursorX, 0);
              ctx.restore();
            } else if (isActive && (mode === "pill" || mode === "box-invert")) {
              ctx.shadowBlur = 0;
              ctx.shadowOffsetY = 0;
              ctx.fillStyle = styleDef.highlightTextColor || "#ffffff";
              ctx.fillText(w, cursorX, 0);
            } else if (isActive) {
              ctx.fillStyle = highlightColor;
              ctx.fillText(w, cursorX, 0);
            } else if (isUpcoming && styleDef.upcomingColor) {
              ctx.fillStyle = styleDef.upcomingColor;
              ctx.fillText(w, cursorX, 0);
            } else if (isSpoken && styleDef.spokenColor) {
              ctx.fillStyle = styleDef.spokenColor;
              ctx.fillText(w, cursorX, 0);
            } else {
              ctx.fillStyle = styleDef.textColor;
              ctx.fillText(w, cursorX, 0);
            }
          }

          if (isActive && mode === "underline") {
            ctx.shadowBlur = 0;
            ctx.fillStyle = styleDef.underlineColor || highlightColor;
            ctx.fillRect(cursorX, pxSize * 0.52, wWidth, Math.max(3, Math.round(pxSize * 0.1)));
          }

          ctx.restore();
          cursorX += wWidth + spaceW;
        }

        if (mode === "typewriter") {
          ctx.fillStyle = highlightColor;
          ctx.fillRect(cursorX, -pxSize * 0.42, Math.max(6, pxSize * 0.34), pxSize * 0.86);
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
      activeClip = clip;
      onProgress(
        Math.round((seqElapsedBase / Math.max(0.1, totalSeqDuration)) * 90) + 3,
        `Rendering clip ${i + 1} of ${clips.length}…`
      );

      await new Promise<void>((resolve, reject) => {
        videoEl.src = clip.url;
        videoEl.load();
        const onLoaded = () => {
          videoEl.removeEventListener("loadedmetadata", onLoaded);
          const safeEnd =
            clip.trimEnd > clip.trimStart ? Math.min(clip.trimEnd, videoEl.duration || clip.trimEnd) : videoEl.duration;
          videoEl.currentTime = Math.min(clip.trimStart, safeEnd);
          videoEl.playbackRate = Math.max(0.25, Math.min(4, clip.speed || 1));
          clipGain.gain.value = clip.audio.muted ? 0 : Math.max(0, Math.min(2, clip.audio.volume ?? 1));

          const onSeeked = () => {
            videoEl.removeEventListener("seeked", onSeeked);
            const onUpdate = () => {
              if (videoEl.currentTime >= safeEnd - 0.04) {
                cleanup();
                resolve();
              }
            };
            const onEnd = () => {
              cleanup();
              resolve();
            };
            const cleanup = () => {
              videoEl.pause();
              videoEl.removeEventListener("timeupdate", onUpdate);
              videoEl.removeEventListener("ended", onEnd);
            };
            videoEl.addEventListener("timeupdate", onUpdate);
            videoEl.addEventListener("ended", onEnd);
            void videoEl.play().catch(reject);
          };
          videoEl.addEventListener("seeked", onSeeked);
        };
        const onErr = () => reject(new Error(`Could not load clip ${i + 1} for local rendering.`));
        videoEl.addEventListener("loadedmetadata", onLoaded);
        videoEl.addEventListener("error", onErr, { once: true });
      });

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

      seqElapsedBase += Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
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
