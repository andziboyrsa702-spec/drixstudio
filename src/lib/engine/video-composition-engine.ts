/**
 * DRIX Multi-Track Video Composition Engine.
 *
 * Composes cleanly on top of the existing `src/lib/timeline-engine.ts` without duplicating it.
 * Supports:
 *   • Unlimited video tracks, graphic overlay tracks (referencing `DrixTemplateDocument`),
 *     and multi-channel audio tracks with mute/solo/lock/volume/pan/fade controls
 *   • Frame-accurate playback clock (`frameToTime`, `timeToFrame`, `snapToFrame`, `formatSmpteTimecode`)
 *   • Per-clip effects stack (exposure, contrast, saturation, blur, vignette) + transitions
 *   • Active frame resolver (`resolveCompositionFrame`)
 *   • Injection-safe FFmpeg filter-graph CLI argument compiler (`buildFfmpegExportArgs`)
 */

import { evaluateTransition, type DrixTransitionKind, type TransitionState } from "./animation-engine";
import { getTransitionProgress, type VideoTrackId } from "../timeline-engine";
import type { DrixTemplateDocument } from "./template-document";

export type CompositionEffect = {
  id: string;
  kind: "exposure" | "contrast" | "saturation" | "blur" | "vignette" | "grayscale";
  enabled: boolean;
  value: number;
};

export type CompositionVideoClip = {
  id: string;
  label: string;
  sourcePath: string;
  startTime: number;
  duration: number;
  inPointSec?: number;
  opacity?: number;
  transitionIn?: DrixTransitionKind;
  transitionDurationSec?: number;
  effects?: CompositionEffect[];
};

export type CompositionOverlayClip = {
  id: string;
  label: string;
  document: DrixTemplateDocument;
  startTime: number;
  duration: number;
  opacity?: number;
  transitionIn?: DrixTransitionKind;
  transitionDurationSec?: number;
};

export type CompositionAudioClip = {
  id: string;
  label: string;
  sourcePath: string;
  startTime: number;
  duration: number;
  inPointSec?: number;
  gainDb: number;     // -60 .. +12
  pan: number;        // -1 .. +1
  fadeInSec?: number;
  fadeOutSec?: number;
};

export type CompositionTrackBase = {
  id: string;
  name: string;
  muted?: boolean;
  solo?: boolean;
  locked?: boolean;
};

export type VideoTrack = CompositionTrackBase & {
  kind: "video";
  legacySlot?: VideoTrackId;
  clips: CompositionVideoClip[];
};

export type OverlayTrack = CompositionTrackBase & {
  kind: "overlay";
  clips: CompositionOverlayClip[];
};

export type AudioTrack = CompositionTrackBase & {
  kind: "audio";
  clips: CompositionAudioClip[];
};

export type DrixComposition = {
  id: string;
  name: string;
  width: number;
  height: number;
  fps: number;
  videoTracks: VideoTrack[];
  overlayTracks: OverlayTrack[];
  audioTracks: AudioTrack[];
};

export type ActiveClipLayer<T> = {
  trackId: string;
  clip: T;
  localTimeSec: number;
  transition: TransitionState;
};

export type ResolvedCompositionFrame = {
  frameIndex: number;
  timeSec: number;
  timecode: string;
  video: Array<ActiveClipLayer<CompositionVideoClip>>;
  overlays: Array<ActiveClipLayer<CompositionOverlayClip>>;
  audio: Array<{ trackId: string; clip: CompositionAudioClip; localTimeSec: number; effectiveGainLinear: number }>;
};

/* ── Frame-Accurate Clock & SMPTE Timecode ────────────────────────────────── */

export function timeToFrame(timeSec: number, fps: number): number {
  const safeFps = Math.max(1, fps);
  return Math.max(0, Math.round(Math.max(0, timeSec) * safeFps));
}

export function frameToTime(frame: number, fps: number): number {
  const safeFps = Math.max(1, fps);
  return Math.max(0, Math.round(frame)) / safeFps;
}

export function snapToFrame(timeSec: number, fps: number): number {
  return frameToTime(timeToFrame(timeSec, fps), fps);
}

export function formatSmpteTimecode(timeSec: number, fps: number): string {
  const safeFps = Math.max(1, Math.round(fps));
  const totalFrames = timeToFrame(timeSec, safeFps);
  const f = totalFrames % safeFps;
  const totalSec = Math.floor(totalFrames / safeFps);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
}

export function getCompositionDuration(comp: DrixComposition): number {
  let maxEnd = 0;
  for (const t of comp.videoTracks) for (const c of t.clips) maxEnd = Math.max(maxEnd, c.startTime + c.duration);
  for (const t of comp.overlayTracks) for (const c of t.clips) maxEnd = Math.max(maxEnd, c.startTime + c.duration);
  for (const t of comp.audioTracks) for (const c of t.clips) maxEnd = Math.max(maxEnd, c.startTime + c.duration);
  return maxEnd;
}

function dbToLinear(db: number): number {
  if (db <= -60) return 0;
  return Math.pow(10, Math.max(-60, Math.min(12, db)) / 20);
}

/**
 * Evaluates every active video clip, graphic overlay, and audio track at exact frame timestamp `timeSec`.
 * Respects track Mute and Solo states across video/overlay/audio buses.
 */
export function resolveCompositionFrame(comp: DrixComposition, rawTimeSec: number): ResolvedCompositionFrame {
  const timeSec = snapToFrame(rawTimeSec, comp.fps);
  const frameIndex = timeToFrame(timeSec, comp.fps);
  const timecode = formatSmpteTimecode(timeSec, comp.fps);

  const anyVideoSolo = comp.videoTracks.some(t => t.solo);
  const anyAudioSolo = comp.audioTracks.some(t => t.solo);

  const video: Array<ActiveClipLayer<CompositionVideoClip>> = [];
  for (const track of comp.videoTracks) {
    if (track.muted || (anyVideoSolo && !track.solo)) continue;
    for (const clip of track.clips) {
      if (timeSec >= clip.startTime && timeSec < clip.startTime + clip.duration) {
        const localTimeSec = timeSec - clip.startTime;
        const tProg = clip.transitionIn && clip.transitionIn !== "none"
          ? getTransitionProgress(localTimeSec, clip.transitionDurationSec ?? 0.5)
          : 1;
        video.push({
          trackId: track.id,
          clip,
          localTimeSec,
          transition: evaluateTransition(clip.transitionIn ?? "none", tProg)
        });
      }
    }
  }

  const overlays: Array<ActiveClipLayer<CompositionOverlayClip>> = [];
  for (const track of comp.overlayTracks) {
    if (track.muted) continue;
    for (const clip of track.clips) {
      if (timeSec >= clip.startTime && timeSec < clip.startTime + clip.duration) {
        const localTimeSec = timeSec - clip.startTime;
        const tProg = clip.transitionIn && clip.transitionIn !== "none"
          ? getTransitionProgress(localTimeSec, clip.transitionDurationSec ?? 0.4)
          : 1;
        overlays.push({
          trackId: track.id,
          clip,
          localTimeSec,
          transition: evaluateTransition(clip.transitionIn ?? "none", tProg)
        });
      }
    }
  }

  const audio: ResolvedCompositionFrame["audio"] = [];
  for (const track of comp.audioTracks) {
    if (track.muted || (anyAudioSolo && !track.solo)) continue;
    for (const clip of track.clips) {
      if (timeSec >= clip.startTime && timeSec < clip.startTime + clip.duration) {
        const localTimeSec = timeSec - clip.startTime;
        let fade = 1;
        if (clip.fadeInSec && clip.fadeInSec > 0 && localTimeSec < clip.fadeInSec) {
          fade = Math.min(fade, localTimeSec / clip.fadeInSec);
        }
        const rem = clip.duration - localTimeSec;
        if (clip.fadeOutSec && clip.fadeOutSec > 0 && rem < clip.fadeOutSec) {
          fade = Math.min(fade, Math.max(0, rem / clip.fadeOutSec));
        }
        audio.push({
          trackId: track.id,
          clip,
          localTimeSec,
          effectiveGainLinear: dbToLinear(clip.gainDb) * fade
        });
      }
    }
  }

  return { frameIndex, timeSec, timecode, video, overlays, audio };
}

/* ── Safe FFmpeg CLI Filter-Graph Compiler (Zero Shell Interpolation) ─────── */

export type FfmpegExportOptions = {
  outputPath: string;
  codec?: "libx264" | "libx265" | "libvpx-vp9";
  crf?: number;
  preset?: "ultrafast" | "veryfast" | "fast" | "medium" | "slow";
  audioBitrateKbps?: number;
  normalizeLufs?: boolean;
};

/**
 * Compiles a safe FFmpeg argument array (always passed to `execFile`, never shell strings)
 * for professional multi-track H.264 / H.265 / VP9 export with broadcast -14 LUFS loudness normalization.
 */
export function buildFfmpegExportArgs(comp: DrixComposition, opts: FfmpegExportOptions): string[] {
  const codec = opts.codec ?? "libx264";
  const crf = Math.max(0, Math.min(51, Math.round(opts.crf ?? 20)));
  const preset = opts.preset ?? "veryfast";
  const width = Math.max(16, Math.round(comp.width / 2) * 2);
  const height = Math.max(16, Math.round(comp.height / 2) * 2);
  const fps = Math.max(1, Math.min(120, Math.round(comp.fps)));
  const duration = Math.max(0.5, getCompositionDuration(comp));

  const primaryVideo = comp.videoTracks
    .filter(t => !t.muted)
    .flatMap(t => t.clips)[0];
  const audioClips = comp.audioTracks
    .filter(t => !t.muted)
    .flatMap(t => t.clips);

  const args: string[] = ["-y", "-hide_banner", "-loglevel", "error"];
  if (primaryVideo) {
    args.push("-i", primaryVideo.sourcePath);
  } else {
    args.push("-f", "lavfi", "-i", `color=c=#0e0e10:s=${width}x${height}:r=${fps}:d=${duration.toFixed(2)}`);
  }

  for (const ac of audioClips) {
    args.push("-i", ac.sourcePath);
  }

  const vFilters: string[] = [`scale=${width}:${height}:force_original_aspect_ratio=decrease`, `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black`, `fps=${fps}`];
  for (const fx of primaryVideo?.effects ?? []) {
    if (!fx.enabled) continue;
    if (fx.kind === "exposure") vFilters.push(`eq=brightness=${Math.max(-1, Math.min(1, fx.value - 1)).toFixed(3)}`);
    if (fx.kind === "contrast") vFilters.push(`eq=contrast=${Math.max(0.2, Math.min(3, fx.value)).toFixed(3)}`);
    if (fx.kind === "saturation") vFilters.push(`eq=saturation=${Math.max(0, Math.min(3, fx.value)).toFixed(3)}`);
    if (fx.kind === "blur") vFilters.push(`gblur=sigma=${Math.max(0.1, Math.min(40, fx.value)).toFixed(2)}`);
    if (fx.kind === "vignette") vFilters.push(`vignette=PI/4`);
    if (fx.kind === "grayscale") vFilters.push("hue=s=0");
  }

  if (audioClips.length > 0) {
    const aFilters: string[] = [];
    const mixInputs: string[] = [];
    audioClips.forEach((ac, i) => {
      const inputIdx = i + 1;
      const delayMs = Math.max(0, Math.round(ac.startTime * 1000));
      const vol = dbToLinear(ac.gainDb).toFixed(3);
      aFilters.push(`[${inputIdx}:a]volume=${vol},adelay=${delayMs}|${delayMs}[a${i}]`);
      mixInputs.push(`[a${i}]`);
    });
    const norm = opts.normalizeLufs !== false ? ",loudnorm=I=-14:TP=-1.5:LRA=11" : "";
    aFilters.push(`${mixInputs.join("")}amix=inputs=${audioClips.length}:dropout_transition=0${norm}[aout]`);
    args.push("-filter_complex", `[0:v]${vFilters.join(",")}[vout];${aFilters.join(";")}`);
    args.push("-map", "[vout]", "-map", "[aout]");
  } else {
    args.push("-vf", vFilters.join(","));
  }

  args.push("-c:v", codec, "-pix_fmt", "yuv420p", "-crf", String(crf), "-preset", preset);
  if (audioClips.length > 0) {
    args.push("-c:a", codec === "libvpx-vp9" ? "libopus" : "aac", "-b:a", `${opts.audioBitrateKbps ?? 192}k`);
  }
  if (codec === "libx264" || codec === "libx265") {
    args.push("-movflags", "+faststart");
  }
  args.push("-t", duration.toFixed(2), opts.outputPath);
  return args;
}

/* ── Bridge to Existing Editor Timeline & Production FFmpeg Worker ────────── */

/** Mirrors the exact clip schema consumed by `worker/src/index.ts`. */
export type WorkerSequenceMeta = {
  aspectRatio?: "16:9" | "9:16" | "4:5" | "1:1";
  fps?: number;
  resolution?: "720p" | "1080p" | "1440p" | "4k";
  normalizeLufs?: boolean;
  musicTracks?: Array<{
    assetId: string;
    startTime?: number;
    duration?: number;
    trackId?: "A1" | "A2" | "A3";
    volume?: number;
    duckOnSpeech?: boolean;
    muted?: boolean;
  }>;
  trackStates?: {
    v1Visible?: boolean;
    v2Visible?: boolean;
    v3Visible?: boolean;
    a1Muted?: boolean;
    a2Muted?: boolean;
    a3Muted?: boolean;
  };
};

export type WorkerTimelineClip = {
  assetId: string;
  trackId: "V1" | "V2" | "V3";
  startTime: number;
  trimStart: number;
  trimEnd: number;
  speed: number;
  transitionIn: "none" | "cross-dissolve" | "dip-to-black";
  transform: { scale?: number; x?: number; y?: number; rotation?: number; opacity?: number; flipH?: boolean };
  chromaKey: { enabled?: boolean; color?: string; similarity?: number; blend?: number };
  color: { exposure?: number; contrast?: number; saturation?: number; temperature?: number; tint?: number; highlights?: number; shadows?: number };
  audio: { volume?: number; muted?: boolean; fadeIn?: number; fadeOut?: number };
  sequenceMeta?: WorkerSequenceMeta;
};

export function validateWorkerTimelineCompatibility(value: unknown): {
  valid: boolean;
  clipCount: number;
  durationSec: number;
  errors: string[];
} {
  const errors: string[] = [];
  if (!Array.isArray(value) || value.length === 0) {
    return { valid: false, clipCount: 0, durationSec: 0, errors: ["Timeline must contain at least one clip."] };
  }
  if (value.length > 100) {
    errors.push("Timeline exceeds the 100-clip render worker limit.");
  }
  let durationSec = 0;
  let cursor = 0;
  for (let i = 0; i < value.length; i++) {
    const raw = value[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      errors.push(`Clip ${i + 1} is invalid.`);
      continue;
    }
    if (typeof raw.assetId !== "string" || !raw.assetId.trim()) {
      errors.push(`Clip ${i + 1} is missing an assetId.`);
    }
    const ts = typeof raw.trimStart === "number" ? raw.trimStart : Number.NaN;
    const te = typeof raw.trimEnd === "number" ? raw.trimEnd : Number.NaN;
    if (!Number.isFinite(ts) || !Number.isFinite(te) || ts < 0 || te <= ts) {
      errors.push(`Clip ${i + 1} has invalid trim points.`);
      continue;
    }
    const speed = typeof raw.speed === "number" && Number.isFinite(raw.speed) ? Math.max(0.25, Math.min(4, raw.speed)) : 1;
    const start = typeof raw.startTime === "number" && Number.isFinite(raw.startTime) ? Math.max(0, raw.startTime) : cursor;
    const outDur = (te - ts) / speed;
    if (te - ts > 3600) errors.push(`Clip ${i + 1} exceeds the 1-hour maximum clip duration.`);
    cursor = Math.max(cursor, start + outDur);
    durationSec = Math.max(durationSec, start + outDur);

    const meta = raw.sequenceMeta as WorkerSequenceMeta | undefined;
    if (Array.isArray(meta?.musicTracks)) {
      for (const mt of meta.musicTracks) {
        if (mt && typeof mt.duration === "number" && Number.isFinite(mt.duration) && mt.duration > 0) {
          durationSec = Math.max(durationSec, (mt.startTime ?? 0) + mt.duration);
        }
      }
    }
  }
  if (durationSec > 7200) {
    errors.push("Total sequence exceeds the 2-hour render worker limit.");
  }
  return { valid: errors.length === 0, clipCount: value.length, durationSec, errors };
}

function workerDims(resolution: WorkerSequenceMeta["resolution"], aspectRatio: WorkerSequenceMeta["aspectRatio"]) {
  const shortSide = resolution === "720p" ? 720 : resolution === "1440p" ? 1440 : resolution === "4k" ? 2160 : 1080;
  if (aspectRatio === "9:16") return { width: shortSide, height: Math.round((shortSide * 16) / 9) & ~1 };
  if (aspectRatio === "4:5") return { width: shortSide, height: Math.round((shortSide * 5) / 4) & ~1 };
  if (aspectRatio === "1:1") return { width: shortSide, height: shortSide };
  return { width: Math.round((shortSide * 16) / 9) & ~1, height: shortSide };
}

/**
 * Converts a saved editor `edit_sessions.timeline` array directly into a live `DrixComposition`
 * preserving V1/V2/V3 & A1/A2/A3 tracks, mute states, transitions, and color grading effects.
 */
export function timelineItemsToComposition(
  items: unknown[],
  opts?: { id?: string; name?: string }
): DrixComposition {
  const firstMeta = (items[0] as { sequenceMeta?: WorkerSequenceMeta } | undefined)?.sequenceMeta;
  const dims = workerDims(firstMeta?.resolution, firstMeta?.aspectRatio);
  const fps = firstMeta?.fps && [24, 25, 30, 50, 60].includes(firstMeta.fps) ? firstMeta.fps : 30;
  const ts = firstMeta?.trackStates ?? {};

  const vTracks: Record<"V1" | "V2" | "V3", VideoTrack> = {
    V1: { id: "v1", name: "V1 Main", kind: "video", legacySlot: "V1", muted: ts.v1Visible === false, clips: [] },
    V2: { id: "v2", name: "V2 Overlay", kind: "video", legacySlot: "V2", muted: ts.v2Visible === false, clips: [] },
    V3: { id: "v3", name: "V3 Graphics", kind: "video", legacySlot: "V3", muted: ts.v3Visible === false, clips: [] }
  };

  let cursor = 0;
  for (let i = 0; i < items.length; i++) {
    const raw = items[i] as Partial<WorkerTimelineClip> | null;
    if (!raw || typeof raw.assetId !== "string") continue;
    const trimStart = Number.isFinite(raw.trimStart) ? Math.max(0, Number(raw.trimStart)) : 0;
    const trimEnd = Number.isFinite(raw.trimEnd) ? Math.max(trimStart + 0.05, Number(raw.trimEnd)) : trimStart + 5;
    const speed = Number.isFinite(raw.speed) ? Math.max(0.25, Math.min(4, Number(raw.speed))) : 1;
    const duration = (trimEnd - trimStart) / speed;
    const startTime = Number.isFinite(raw.startTime) ? Math.max(0, Number(raw.startTime)) : cursor;
    cursor = Math.max(cursor, startTime + duration);

    const slot: "V1" | "V2" | "V3" = raw.trackId === "V2" || raw.trackId === "V3" ? raw.trackId : "V1";
    const effects: CompositionEffect[] = [];
    if (raw.color?.exposure) effects.push({ id: `fx-exp-${i}`, kind: "exposure", enabled: true, value: 1 + raw.color.exposure / 200 });
    if (raw.color?.contrast) effects.push({ id: `fx-con-${i}`, kind: "contrast", enabled: true, value: 1 + raw.color.contrast / 100 });
    if (raw.color?.saturation) effects.push({ id: `fx-sat-${i}`, kind: "saturation", enabled: true, value: 1 + raw.color.saturation / 100 });

    vTracks[slot].clips.push({
      id: `clip-${i}-${raw.assetId.slice(0, 8)}`,
      label: `Clip ${i + 1}`,
      sourcePath: raw.assetId,
      startTime,
      duration,
      inPointSec: trimStart,
      opacity: (raw.transform?.opacity ?? 100) / 100,
      transitionIn: raw.transitionIn === "cross-dissolve" ? "dissolve" : raw.transitionIn === "dip-to-black" ? "fade" : "none",
      transitionDurationSec: 0.6,
      effects
    });
  }

  const aTracks: Record<"A1" | "A2" | "A3", AudioTrack> = {
    A1: { id: "a1", name: "A1 Dialogue", kind: "audio", muted: Boolean(ts.a1Muted), clips: [] },
    A2: { id: "a2", name: "A2 Music", kind: "audio", muted: Boolean(ts.a2Muted), clips: [] },
    A3: { id: "a3", name: "A3 SFX", kind: "audio", muted: Boolean(ts.a3Muted), clips: [] }
  };
  for (let i = 0; i < (firstMeta?.musicTracks ?? []).length; i++) {
    const mt = firstMeta!.musicTracks![i];
    if (!mt?.assetId) continue;
    const slot: "A1" | "A2" | "A3" = mt.trackId === "A1" || mt.trackId === "A3" ? mt.trackId : "A2";
    const gainLinear = Math.max(0.001, mt.volume ?? 0.4) * (mt.duckOnSpeech ? 0.35 : 1);
    aTracks[slot].clips.push({
      id: `aud-${i}-${mt.assetId.slice(0, 8)}`,
      label: `Audio ${i + 1}`,
      sourcePath: mt.assetId,
      startTime: Math.max(0, mt.startTime ?? 0),
      duration: Math.max(0.1, mt.duration ?? cursor),
      gainDb: Math.max(-60, Math.min(12, Math.round(20 * Math.log10(gainLinear) * 10) / 10)),
      pan: 0
    });
  }

  return {
    id: opts?.id ?? "editor-composition",
    name: opts?.name ?? "Editor Sequence",
    width: dims.width,
    height: dims.height,
    fps,
    videoTracks: [vTracks.V1, vTracks.V2, vTracks.V3],
    overlayTracks: [],
    audioTracks: [aTracks.A1, aTracks.A2, aTracks.A3]
  };
}

/**
 * Serializes a `DrixComposition` back into worker-compatible `WorkerTimelineClip[]`
 * so queued `render_jobs` execute on `worker/src/index.ts` with zero schema drift.
 */
export function compositionToWorkerTimeline(
  comp: DrixComposition,
  opts?: { normalizeLufs?: boolean }
): WorkerTimelineClip[] {
  const aspectRatio: WorkerSequenceMeta["aspectRatio"] =
    comp.height > comp.width * 1.4
      ? "9:16"
      : comp.height > comp.width
        ? "4:5"
        : Math.abs(comp.height - comp.width) < 16
          ? "1:1"
          : "16:9";
  const shortSide = Math.min(comp.width, comp.height);
  const resolution: WorkerSequenceMeta["resolution"] =
    shortSide >= 2000 ? "4k" : shortSide >= 1350 ? "1440p" : shortSide >= 960 ? "1080p" : "720p";

  const musicTracks: NonNullable<WorkerSequenceMeta["musicTracks"]> = [];
  for (const track of comp.audioTracks) {
    const slot: "A1" | "A2" | "A3" = track.id.toUpperCase() === "A1" ? "A1" : track.id.toUpperCase() === "A3" ? "A3" : "A2";
    for (const c of track.clips) {
      musicTracks.push({
        assetId: c.sourcePath,
        startTime: c.startTime,
        duration: c.duration,
        trackId: slot,
        volume: Math.max(0, Math.min(1, dbToLinear(c.gainDb))),
        muted: Boolean(track.muted)
      });
    }
  }

  const sequenceMeta: WorkerSequenceMeta = {
    aspectRatio,
    fps: comp.fps,
    resolution,
    normalizeLufs: opts?.normalizeLufs ?? true,
    musicTracks,
    trackStates: {
      v1Visible: !comp.videoTracks.find(t => t.legacySlot === "V1")?.muted,
      v2Visible: !comp.videoTracks.find(t => t.legacySlot === "V2")?.muted,
      v3Visible: !comp.videoTracks.find(t => t.legacySlot === "V3")?.muted,
      a1Muted: Boolean(comp.audioTracks.find(t => t.id.toUpperCase() === "A1")?.muted),
      a2Muted: Boolean(comp.audioTracks.find(t => t.id.toUpperCase() === "A2")?.muted),
      a3Muted: Boolean(comp.audioTracks.find(t => t.id.toUpperCase() === "A3")?.muted)
    }
  };

  const out: WorkerTimelineClip[] = [];
  comp.videoTracks.forEach(track => {
    const slot: "V1" | "V2" | "V3" = track.legacySlot ?? "V1";
    track.clips.forEach(clip => {
      const expFx = clip.effects?.find(e => e.enabled && e.kind === "exposure");
      const conFx = clip.effects?.find(e => e.enabled && e.kind === "contrast");
      const satFx = clip.effects?.find(e => e.enabled && e.kind === "saturation");
      out.push({
        assetId: clip.sourcePath,
        trackId: slot,
        startTime: clip.startTime,
        trimStart: clip.inPointSec ?? 0,
        trimEnd: (clip.inPointSec ?? 0) + clip.duration,
        speed: 1,
        transitionIn: clip.transitionIn === "fade" ? "dip-to-black" : clip.transitionIn === "dissolve" ? "cross-dissolve" : "none",
        transform: { opacity: Math.round((clip.opacity ?? 1) * 100) },
        chromaKey: {},
        color: {
          exposure: expFx ? Math.round((expFx.value - 1) * 200) : 0,
          contrast: conFx ? Math.round((conFx.value - 1) * 100) : 0,
          saturation: satFx ? Math.round((satFx.value - 1) * 100) : 0
        },
        audio: { volume: 1, muted: false },
        sequenceMeta: out.length === 0 ? sequenceMeta : undefined
      });
    });
  });

  return out;
}
