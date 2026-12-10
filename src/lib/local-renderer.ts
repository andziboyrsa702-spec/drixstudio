import {
  buildVideoFilterCss,
  type AspectRatio,
  type CaptionCue,
  type ClipAudioSettings,
  type ClipChromaKey,
  type ClipColorGrade,
  type ClipKeyframes,
  type ClipTransform,
  type OverlayLayer
} from "./types";
import { getTransitionProgress } from "./timeline-engine";

export type RenderableClip = {
  url: string;
  trimStart: number;
  trimEnd: number;
  speed: number;
  transitionIn: "none" | "cross-dissolve" | "dip-to-black";
  transform: ClipTransform;
  chromaKey?: ClipChromaKey;
  keyframes?: ClipKeyframes;
  color: ClipColorGrade;
  audio: ClipAudioSettings;
};

export type LocalRenderOptions = {
  clips: RenderableClip[];
  aspectRatio: AspectRatio;
  fps: number;
  overlay?: { url: string; layer: OverlayLayer } | null;
  music?: { url: string; volume: number; duckOnSpeech: boolean; muted: boolean } | null;
  captions: CaptionCue[];
  captionStyle: {
    fontSize: number;
    position: "bottom" | "center" | "top";
    background: boolean;
    uppercase: boolean;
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
  const { clips, aspectRatio, fps, overlay, music, captions, captionStyle, onProgress } = options;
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

  onProgress(2, "Preparing compositing pipeline…");
  const logoImg = overlay?.url ? await loadImage(overlay.url) : null;

  const videoEl = document.createElement("video");
  videoEl.crossOrigin = "anonymous";
  videoEl.playsInline = true;
  videoEl.muted = false;

  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();

  const videoSource = audioCtx.createMediaElementSource(videoEl);
  const clipGain = audioCtx.createGain();
  videoSource.connect(clipGain).connect(dest);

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
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    if (videoEl.readyState >= 2) {
      const vw = videoEl.videoWidth || width;
      const vh = videoEl.videoHeight || height;
      const baseScale = Math.min(width / vw, height / vh);
      const clipOutLen = Math.max(0.1, (activeClip.trimEnd - activeClip.trimStart) / (activeClip.speed || 1));
      const elapsedInClip = Math.max(0, (videoEl.currentTime - activeClip.trimStart) / (activeClip.speed || 1));
      const progress = Math.max(0, Math.min(1, elapsedInClip / clipOutLen));
      const transitionProgress = getTransitionProgress(elapsedInClip);

      // A cross-dissolve blends the incoming moving picture over the outgoing clip's final frame.
      // Dip-to-black remains a distinct fade from black.
      if (activeClip.transitionIn === "cross-dissolve" && transitionCanvas && transitionProgress < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - transitionProgress;
        ctx.drawImage(transitionCanvas, 0, 0, width, height);
        ctx.restore();
      }

      const kf = activeClip.keyframes;
      const effScale = kf?.enabled
        ? activeClip.transform.scale + (kf.endScale - activeClip.transform.scale) * progress
        : activeClip.transform.scale || 100;
      const effX = kf?.enabled
        ? activeClip.transform.x + (kf.endX - activeClip.transform.x) * progress
        : activeClip.transform.x || 0;
      const effY = kf?.enabled
        ? activeClip.transform.y + (kf.endY - activeClip.transform.y) * progress
        : activeClip.transform.y || 0;

      const userScale = effScale / 100;
      const drawW = vw * baseScale * userScale;
      const drawH = vh * baseScale * userScale;

      let fadeAlpha = (activeClip.transform.opacity ?? 100) / 100;
      if (activeClip.transitionIn === "dip-to-black") {
        fadeAlpha *= transitionProgress;
      } else if (activeClip.transitionIn === "cross-dissolve" && transitionCanvas) {
        fadeAlpha *= transitionProgress;
      }

      ctx.globalAlpha = fadeAlpha;
      ctx.filter = buildVideoFilterCss(activeClip.color);
      ctx.translate(width / 2 + (effX / 100) * width, height / 2 + (effY / 100) * height);
      ctx.rotate(((activeClip.transform.rotation || 0) * Math.PI) / 180);
      if (activeClip.transform.flipH) ctx.scale(-1, 1);
      ctx.drawImage(videoEl, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();

    // Real pixel-level Chroma Key removal (green/blue screen)
    if (activeClip.chromaKey?.enabled) {
      const hex = activeClip.chromaKey.color.replace("#", "");
      const kr = parseInt(hex.slice(0, 2) || "00", 16);
      const kg = parseInt(hex.slice(2, 4) || "b1", 16);
      const kb = parseInt(hex.slice(4, 6) || "40", 16);
      const maxDist = Math.max(15, (activeClip.chromaKey.similarity ?? 0.22) * 255);
      const imgData = ctx.getImageData(0, 0, width, height);
      const px = imgData.data;
      for (let i = 0; i < px.length; i += 4) {
        const dr = px[i] - kr;
        const dg = px[i + 1] - kg;
        const db = px[i + 2] - kb;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist < maxDist) {
          px[i] = 16;
          px[i + 1] = 16;
          px[i + 2] = 18;
        }
      }
      ctx.putImageData(imgData, 0, 0);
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

    // Burned-in Synchronized Captions
    const currentSeqSec =
      seqElapsedBase + Math.max(0, (videoEl.currentTime - activeClip.trimStart) / (activeClip.speed || 1));
    const cue = captions.find(c => currentSeqSec >= c.start && currentSeqSec <= c.end);
    if (cue && cue.text.trim()) {
      ctx.save();
      const pxSize = Math.round(((captionStyle.fontSize || 18) / 18) * Math.max(24, height * 0.038));
      ctx.font = `600 ${pxSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = (cue.speaker ? `${cue.speaker}: ` : "") + cue.text;
      const text = captionStyle.uppercase ? label.toUpperCase() : label;
      const metrics = ctx.measureText(text);
      const padX = 18;
      const padY = 10;
      const boxW = Math.min(width - 48, metrics.width + padX * 2);
      const boxH = pxSize + padY * 2;
      const yPos =
        captionStyle.position === "top"
          ? height * 0.1
          : captionStyle.position === "center"
            ? height * 0.5
            : height * 0.88;

      if (captionStyle.background) {
        ctx.fillStyle = "rgba(0,0,0,0.78)";
        ctx.fillRect(width / 2 - boxW / 2, yPos - boxH / 2, boxW, boxH);
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillText(text, width / 2, yPos, width - 64);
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

      if (i < clips.length - 1 && clips[i + 1].transitionIn === "cross-dissolve") {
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
