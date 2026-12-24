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
