export type PodcastSlotNumber = 1 | 2 | 3 | 4;

export type PodcastCameraProfile = {
  slot: PodcastSlotNumber;
  label: string;
  speakerName: string;
  speakerRole: string;
  assetId: string;
  syncOffsetMs: number;
  color: string;
};

export type PodcastCutItem = {
  id: string;
  slot: PodcastSlotNumber;
  assetId: string;
  label: string;
  start: number;
  end: number;
  auto?: boolean;
  reason?: "speaker" | "crosstalk" | "silence" | "manual";
};

export type PodcastAudioProfile = {
  slot: PodcastSlotNumber;
  assetId: string;
  label: string;
  syncOffsetMs: number;
  duration: number;
  rms: number[];
};

export type AutoSwitchOptions = {
  stepSec: number;
  minShotSec: number;
  silenceThreshold: number;
  crosstalkToWide: boolean;
  crosstalkRatio: number;
  wideSlot?: PodcastSlotNumber;
};

/**
 * Picks the best secondary camera for 2-Up Split and PiP layouts.
 * Never duplicates the active camera when another assigned camera exists.
 */
export function getSecondaryCameraSlot(
  cameras: ReadonlyArray<Pick<PodcastCameraProfile, "slot" | "assetId">>,
  activeSlot: PodcastSlotNumber
): PodcastSlotNumber {
  const otherAssigned = cameras.find(c => c.slot !== activeSlot && Boolean(c.assetId));
  if (otherAssigned) return otherAssigned.slot;
  const activeAssigned = cameras.find(c => c.slot === activeSlot && Boolean(c.assetId));
  if (activeAssigned) return activeAssigned.slot;
  return cameras.find(c => c.slot !== activeSlot)?.slot ?? activeSlot;
}

/**
 * Builds clean, contiguous, non-overlapping camera switch cuts from sub-second RMS energy profiles.
 * Applies exact millisecond sync offsets, silence gating, minimum-shot hysteresis, and optional
 * wide-shot switching during crosstalk or shared silence.
 */
export function buildAutoSwitchCuts(
  profiles: ReadonlyArray<PodcastAudioProfile>,
  options: AutoSwitchOptions,
  makeId: () => string = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
): PodcastCutItem[] {
  if (profiles.length === 0) return [];
  const stepSec = Math.max(0.1, options.stepSec);
  const minShotSec = Math.max(0.5, options.minShotSec);
  const silenceThreshold = Math.max(0, options.silenceThreshold);
  const crosstalkRatio = Math.min(1, Math.max(0.3, options.crosstalkRatio));
  const maxSteps = Math.max(...profiles.map(p => p.rms.length));
  const totalDur = Math.max(...profiles.map(p => p.duration));
  if (maxSteps === 0 || totalDur <= 0) return [];

  const bySlot = new Map<PodcastSlotNumber, PodcastAudioProfile>();
  for (const p of profiles) bySlot.set(p.slot, p);
  const wideProfile = options.wideSlot ? bySlot.get(options.wideSlot) ?? null : null;

  const sampleAt = (profile: PodcastAudioProfile, sec: number): number => {
    const shiftedSec = sec + profile.syncOffsetMs / 1000;
    const bin = Math.round(shiftedSec / stepSec);
    if (bin < 0 || bin >= profile.rms.length) return 0;
    return profile.rms[bin] ?? 0;
  };

  let current: PodcastAudioProfile = profiles[0];
  let currentReason: PodcastCutItem["reason"] = "speaker";
  let segStart = 0;
  const generated: PodcastCutItem[] = [];

  for (let step = 0; step < maxSteps; step++) {
    const sec = Number((step * stepSec).toFixed(2));
    const scored = profiles
      .filter(p => !options.crosstalkToWide || !wideProfile || p.slot !== wideProfile.slot)
      .map(p => ({ profile: p, energy: sampleAt(p, sec) }))
      .sort((a, b) => b.energy - a.energy);

    const best = scored[0] ?? { profile: profiles[0], energy: 0 };
    const runnerUp = scored[1] ?? null;

    let target = best.profile;
    let reason: PodcastCutItem["reason"] = "speaker";

    if (best.energy < silenceThreshold) {
      if (wideProfile && options.crosstalkToWide) {
        target = wideProfile;
        reason = "silence";
      } else {
        // Hold current camera during short pauses instead of cutting randomly
        target = current;
        reason = currentReason;
      }
    } else if (
      wideProfile &&
      options.crosstalkToWide &&
      runnerUp &&
      runnerUp.energy >= silenceThreshold &&
      runnerUp.energy >= best.energy * crosstalkRatio
    ) {
      target = wideProfile;
      reason = "crosstalk";
    }

    if (target.slot !== current.slot && sec - segStart >= minShotSec) {
      generated.push({
        id: makeId(),
        slot: current.slot,
        assetId: current.assetId,
        label: current.label,
        start: Number(segStart.toFixed(2)),
        end: sec,
        auto: true,
        reason: currentReason
      });
      current = target;
      currentReason = reason;
      segStart = sec;
    }
  }

  if (totalDur - segStart >= 0.4) {
    generated.push({
      id: makeId(),
      slot: current.slot,
      assetId: current.assetId,
      label: current.label,
      start: Number(segStart.toFixed(2)),
      end: Number(totalDur.toFixed(2)),
      auto: true,
      reason: currentReason
    });
  }

  return generated;
}

/**
 * Normalizes cuts so timestamps are ordered, non-negative, non-inverted, and never overlap.
 */
export function normalizeCutList(cuts: ReadonlyArray<PodcastCutItem>, minDurationSec = 0.25): PodcastCutItem[] {
  const sorted = [...cuts]
    .filter(c => Number.isFinite(c.start) && Number.isFinite(c.end))
    .map(c => {
      const start = Math.max(0, Number(c.start.toFixed(2)));
      const end = Math.max(start + minDurationSec, Number(c.end.toFixed(2)));
      return { ...c, start, end };
    })
    .sort((a, b) => a.start - b.start);

  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].end > sorted[i + 1].start) {
      const nextEnd = Math.max(sorted[i].start + minDurationSec, sorted[i + 1].start);
      sorted[i] = { ...sorted[i], end: Number(nextEnd.toFixed(2)) };
    }
  }
  return sorted;
}

/**
 * Computes proportional segment positions (%) for the visual multicam timeline strip.
 */
export function computeTimelineSegments(
  cuts: ReadonlyArray<PodcastCutItem>,
  totalDurationSec: number
): Array<PodcastCutItem & { leftPct: number; widthPct: number }> {
  const maxCutEnd = cuts.reduce((acc, c) => Math.max(acc, c.end), 0);
  const total = Math.max(1, totalDurationSec, maxCutEnd);
  return normalizeCutList(cuts).map(cut => ({
    ...cut,
    leftPct: Math.min(100, Math.max(0, (cut.start / total) * 100)),
    widthPct: Math.min(100, Math.max(0.5, ((cut.end - cut.start) / total) * 100))
  }));
}

function formatChapterTimestamp(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Generates copy-ready YouTube / podcast show-note chapters from the cut list.
 * YouTube requires 00:00 as the first chapter and at least 10s between entries.
 */
export function formatYouTubeChapters(
  cuts: ReadonlyArray<PodcastCutItem>,
  cameras: ReadonlyArray<Pick<PodcastCameraProfile, "slot" | "speakerName" | "label">>,
  minGapSec = 10
): string {
  const normalized = normalizeCutList(cuts);
  if (normalized.length === 0) return "";
  const camMap = new Map(cameras.map(c => [c.slot, c]));
  const lines: string[] = [];
  let lastSec = -minGapSec;

  for (let i = 0; i < normalized.length; i++) {
    const cut = normalized[i];
    const startSec = i === 0 ? 0 : cut.start;
    if (i > 0 && startSec - lastSec < minGapSec) continue;
    const cam = camMap.get(cut.slot);
    const title =
      cut.reason === "crosstalk"
        ? "Discussion (Wide)"
        : cam?.speakerName?.trim() || cam?.label || cut.label;
    lines.push(`${formatChapterTimestamp(startSec)} ${title}`);
    lastSec = startSec;
  }

  return lines.join("\n");
}

/**
 * Builds a friendly human-readable podcast recording filename without raw ISO timestamps.
 */
export function formatPodcastRecordingName(date: Date = new Date(), ext = "webm"): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `Podcast Recording ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}-${pad(date.getMinutes())}.${ext}`;
}

export type SpeakerFaceBox = {
  id: string;
  label: string;
  /** Normalized 0..1 face center X */
  cx: number;
  /** Normalized 0..1 face center Y */
  cy: number;
  /** Normalized 0..1 face width */
  w: number;
  /** Normalized 0..1 face height */
  h: number;
  /** Likelihood 0..1 that this speaker is talking in the sampled frame */
  speakingScore: number;
  /** Optional sampled timestamp in seconds */
  timeSec?: number;
  /** Optional frame index */
  frameIndex?: number;
  /** Associated camera slot if multi-cam */
  slot?: PodcastSlotNumber;
};

export type FaceCropRect = {
  /** Normalized 0..1 crop box in source frame */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Scale multiplier for CSS transform preview */
  scale: number;
  /** Transform origin / object position X (0..100%) */
  originX: number;
  /** Transform origin / object position Y (0..100%) */
  originY: number;
};

/**
 * Computes a clean broadcast face-focus crop around ONLY the speaking person's face.
 * Places the eyes slightly above center (~38% headroom rule) and clamps tightly so
 * CSS/Canvas rendering never reveals blank black borders outside the source video.
 */
export function computeFaceFramingCrop(
  face: Pick<SpeakerFaceBox, "cx" | "cy" | "w" | "h">,
  mode: "auto" | "closeup" = "auto",
  targetAspect: "16:9" | "9:16" = "16:9"
): FaceCropRect {
  const cx = Math.max(0.05, Math.min(0.95, face.cx));
  const cy = Math.max(0.05, Math.min(0.95, face.cy));
  const fh = Math.max(0.08, Math.min(0.85, face.h));
  const fw = Math.max(0.06, Math.min(0.85, face.w));

  // Head-and-shoulders framing targets face height ~36% (auto) or ~50% (closeup) of frame height
  const desiredFaceHeightRatio = mode === "closeup" ? 0.5 : 0.36;
  const rawZoomFromHeight = desiredFaceHeightRatio / fh;
  const rawZoomFromWidth = (mode === "closeup" ? 0.38 : 0.28) / fw;
  const baseScale = targetAspect === "9:16"
    ? Math.max(1.35, Math.min(3.2, Math.max(rawZoomFromHeight, rawZoomFromWidth)))
    : Math.max(1.25, Math.min(2.8, Math.min(rawZoomFromHeight, rawZoomFromWidth * 1.25)));

  const cropH = Math.min(1, 1 / baseScale);
  const cropW = targetAspect === "9:16"
    ? Math.min(1, cropH * (9 / 16) * (16 / 9)) // relative to 16:9 source
    : Math.min(1, 1 / baseScale);

  // Rule-of-thirds eye line: push crop center slightly below face center for natural headroom
  const targetCenterY = cy + cropH * 0.1;
  const x = Math.max(0, Math.min(1 - cropW, cx - cropW / 2));
  const y = Math.max(0, Math.min(1 - cropH, targetCenterY - cropH / 2));

  const clampedCx = x + cropW / 2;
  const clampedCy = y + cropH / 2;

  return {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    w: Number(cropW.toFixed(4)),
    h: Number(cropH.toFixed(4)),
    scale: Number(baseScale.toFixed(3)),
    originX: Number((clampedCx * 100).toFixed(2)),
    originY: Number((clampedCy * 100).toFixed(2))
  };
}

/**
 * Picks the face to focus on at a given timestamp from AI Vision detections.
 * Groups detections by label/horizontal zone and chooses the highest speakingScore.
 */
export function selectActiveSpeakerFace(
  faces: ReadonlyArray<SpeakerFaceBox>,
  playheadSec: number
): SpeakerFaceBox | null {
  if (faces.length === 0) return null;
  const timed = faces.filter(f => typeof f.timeSec === "number");
  if (timed.length === 0) {
    return [...faces].sort((a, b) => b.speakingScore - a.speakingScore)[0] ?? null;
  }
  // Find nearest sampled timestamp window
  let bestDelta = Infinity;
  let nearestTime = timed[0].timeSec ?? 0;
  for (const f of timed) {
    const delta = Math.abs((f.timeSec ?? 0) - playheadSec);
    if (delta < bestDelta) {
      bestDelta = delta;
      nearestTime = f.timeSec ?? 0;
    }
  }
  const atWindow = timed.filter(f => Math.abs((f.timeSec ?? 0) - nearestTime) < 0.75);
  return [...atWindow].sort((a, b) => b.speakingScore - a.speakingScore)[0] ?? faces[0] ?? null;
}

export type PodcastSkipRange = {
  id: string;
  start: number;
  end: number;
  reason: "filler" | "dead-air" | "manual";
  text?: string;
};

export type TranscriptWordLite = {
  word: string;
  start: number;
  end: number;
};

const SINGLE_FILLERS = new Set(["um", "uh", "umm", "uhh", "erm", "er", "ah", "hmm", "hm"]);
const TWO_WORD_FILLERS = new Set(["you know", "sort of", "kind of", "i mean"]);

/**
 * Detects spoken filler words and dead-air silences from word-level transcript timings.
 */
export function detectFillerWordsAndPauses(
  words: ReadonlyArray<TranscriptWordLite>,
  pauseThresholdSec = 0.85,
  makeId: () => string = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
): PodcastSkipRange[] {
  if (words.length === 0) return [];
  const skips: PodcastSkipRange[] = [];
  const sorted = [...words].sort((a, b) => a.start - b.start);
  const cleanWord = (w: string) => w.toLowerCase().replace(/[^a-z']/g, "");

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    const token = cleanWord(cur.word);
    const next = sorted[i + 1];

    // Check two-word filler phrases first
    if (next) {
      const pair = `${token} ${cleanWord(next.word)}`;
      if (TWO_WORD_FILLERS.has(pair) && next.end > cur.start) {
        skips.push({
          id: makeId(),
          start: Number(Math.max(0, cur.start).toFixed(2)),
          end: Number(next.end.toFixed(2)),
          reason: "filler",
          text: `${cur.word} ${next.word}`
        });
        i += 1;
        continue;
      }
    }

    if (SINGLE_FILLERS.has(token)) {
      skips.push({
        id: makeId(),
        start: Number(Math.max(0, cur.start).toFixed(2)),
        end: Number(Math.max(cur.start + 0.12, cur.end).toFixed(2)),
        reason: "filler",
        text: cur.word
      });
    }

    // Dead air pause between consecutive words (keep 0.18s natural breath margin on each side)
    if (next) {
      const gap = next.start - cur.end;
      if (gap >= pauseThresholdSec) {
        const trimStart = cur.end + 0.16;
        const trimEnd = next.start - 0.16;
        if (trimEnd - trimStart >= 0.25) {
          skips.push({
            id: makeId(),
            start: Number(trimStart.toFixed(2)),
            end: Number(trimEnd.toFixed(2)),
            reason: "dead-air",
            text: `${gap.toFixed(1)}s pause`
          });
        }
      }
    }
  }

  return skips.sort((a, b) => a.start - b.start);
}

/**
 * Subtracts skip ranges (fillers/pauses) from a segment list to produce tight jump-cut ranges.
 */
export function applySkipRangesToCuts(
  cuts: ReadonlyArray<PodcastCutItem>,
  skips: ReadonlyArray<PodcastSkipRange>,
  minKeepSec = 0.25
): PodcastCutItem[] {
  if (skips.length === 0) return [...cuts];
  const sortedSkips = [...skips].sort((a, b) => a.start - b.start);
  const out: PodcastCutItem[] = [];

  for (const cut of normalizeCutList(cuts)) {
    let cursor = cut.start;
    for (const skip of sortedSkips) {
      if (skip.end <= cursor) continue;
      if (skip.start >= cut.end) break;
      if (skip.start - cursor >= minKeepSec) {
        out.push({
          ...cut,
          id: `${cut.id}-${Math.round(cursor * 10)}`,
          start: Number(cursor.toFixed(2)),
          end: Number(Math.min(cut.end, skip.start).toFixed(2))
        });
      }
      cursor = Math.max(cursor, skip.end);
    }
    if (cut.end - cursor >= minKeepSec) {
      out.push({
        ...cut,
        id: `${cut.id}-tail`,
        start: Number(cursor.toFixed(2)),
        end: Number(cut.end.toFixed(2))
      });
    }
  }
  return out;
}

/**
 * Estimates millisecond sync lag between two camera audio RMS envelopes using
 * normalized cross-correlation (like clap/room-audio alignment).
 * Positive result means `target` starts ahead of `reference` by that many ms.
 */
export function estimateCrossCamSyncOffsetMs(
  referenceRms: ReadonlyArray<number>,
  targetRms: ReadonlyArray<number>,
  stepSec = 0.05,
  maxLagSec = 8
): { offsetMs: number; confidence: number } {
  const nRef = referenceRms.length;
  const nTgt = targetRms.length;
  if (nRef < 4 || nTgt < 4) return { offsetMs: 0, confidence: 0 };

  const mean = (arr: ReadonlyArray<number>) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const muRef = mean(referenceRms);
  const muTgt = mean(targetRms);
  const maxLag = Math.min(Math.round(maxLagSec / stepSec), Math.floor(Math.min(nRef, nTgt) * 0.6));

  let bestLag = 0;
  let bestCorr = -1;

  for (let lag = -maxLag; lag <= maxLag; lag++) {
    let num = 0;
    let dRef = 0;
    let dTgt = 0;
    let count = 0;
    for (let i = 0; i < nRef; i++) {
      const j = i + lag;
      if (j < 0 || j >= nTgt) continue;
      const a = referenceRms[i] - muRef;
      const b = targetRms[j] - muTgt;
      num += a * b;
      dRef += a * a;
      dTgt += b * b;
      count++;
    }
    if (count < 4 || dRef <= 1e-12 || dTgt <= 1e-12) continue;
    const corr = num / Math.sqrt(dRef * dTgt);
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  return {
    offsetMs: Math.round(bestLag * stepSec * 1000),
    confidence: Math.max(0, Math.min(1, Number(bestCorr.toFixed(2))))
  };
}

export type PodcastExportAspect = "16:9" | "9:16";
export type PodcastExportResolution = "720p" | "1080p";

export function resolvePodcastExportDimensions(
  aspect: PodcastExportAspect,
  resolution: PodcastExportResolution
): { width: number; height: number } {
  if (aspect === "9:16") {
    return resolution === "1080p" ? { width: 1080, height: 1920 } : { width: 720, height: 1280 };
  }
  return resolution === "1080p" ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
}

/**
 * Generates an FFmpeg video filter chain that crops strictly around the active speaker's face
 * (rounded to even pixels for H.264 yuv420p) and scales cleanly to target output dimensions.
 */
export function buildFfmpegFaceCropFilter(
  face: Pick<SpeakerFaceBox, "cx" | "cy" | "w" | "h"> | null,
  mode: "off" | "auto" | "closeup",
  aspect: PodcastExportAspect,
  resolution: PodcastExportResolution
): string {
  const { width, height } = resolvePodcastExportDimensions(aspect, resolution);

  if (!face || mode === "off") {
    if (aspect === "9:16") {
      // Center-crop to vertical 9:16 cleanly without stretching
      return `scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${width}:${height},setsar=1,fps=30,format=yuv420p`;
    }
    return `scale=${width}:${height}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30,format=yuv420p`;
  }

  const crop = computeFaceFramingCrop(face, mode, aspect);
  // Ensure crop expressions stay safely inside [0, iw] / [0, ih] and always produce even pixel counts
  const wExpr = `trunc(min(iw\\,max(64\\,iw*${crop.w.toFixed(4)}))/2)*2`;
  const hExpr = `trunc(min(ih\\,max(64\\,ih*${crop.h.toFixed(4)}))/2)*2`;
  const xExpr = `trunc(max(0\\,min(iw-(${wExpr})\\,iw*${crop.x.toFixed(4)}))/2)*2`;
  const yExpr = `trunc(max(0\\,min(ih-(${hExpr})\\,ih*${crop.y.toFixed(4)}))/2)*2`;

  return `crop=w='${wExpr}':h='${hExpr}':x='${xExpr}':y='${yExpr}',scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${width}:${height},setsar=1,fps=30,format=yuv420p`;
}

/**
 * Generates an FFmpeg broadcast podcast mastering audio filter chain.
 */
export function buildFfmpegVoiceChainFilter(options: {
  enabled: boolean;
  loudnessTarget: -16 | -14 | -19;
  denoise?: boolean;
}): string {
  const denoiseFilter = options.denoise ? "afftdn=nf=-25," : "";
  if (!options.enabled && !options.denoise) {
    return "aresample=48000,aformat=channel_layouts=stereo";
  }
  if (!options.enabled && options.denoise) {
    return `${denoiseFilter}aresample=48000,aformat=channel_layouts=stereo`;
  }
  const lufs = options.loudnessTarget;
  return `${denoiseFilter}highpass=f=80,equalizer=f=3500:t=q:w=1.1:g=2.5,acompressor=threshold=-18dB:ratio=4:attack=8:release=140:knee=6,loudnorm=I=${lufs}:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo`;
}

/**
 * Builds a clean human-readable filename for server-side face-cropped MP4 exports.
 */
export function formatPodcastExportFilename(
  projectName: string,
  aspect: PodcastExportAspect,
  faceLocked: boolean,
  date: Date = new Date()
): string {
  const safeBase = projectName.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, " ").slice(0, 40) || "Podcast Episode";
  const aspectTag = aspect === "9:16" ? "9x16" : "16x9";
  const faceTag = faceLocked ? "Face Focus" : "Master";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${safeBase} - ${aspectTag} ${faceTag} ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}-${pad(date.getMinutes())}.mp4`;
}

export function formatPodcastAudioExportFilename(
  projectName: string,
  ext: "mp3" | "wav",
  loudnessTarget: -16 | -14 | -19,
  date: Date = new Date()
): string {
  const safeBase = projectName.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, " ").slice(0, 40) || "Podcast Episode";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${safeBase} - Master ${loudnessTarget}LUFS ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}-${pad(date.getMinutes())}.${ext}`;
}

/**
 * Splits the cut overlapping `splitTimeSec` into two clean contiguous cuts.
 */
export function splitCutAtTime(
  cuts: ReadonlyArray<PodcastCutItem>,
  splitTimeSec: number,
  minPieceSec = 0.25,
  makeId: () => string = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
): PodcastCutItem[] {
  const normalized = normalizeCutList(cuts);
  const out: PodcastCutItem[] = [];
  for (const cut of normalized) {
    if (splitTimeSec > cut.start + minPieceSec && splitTimeSec < cut.end - minPieceSec) {
      out.push({
        ...cut,
        end: Number(splitTimeSec.toFixed(2))
      });
      out.push({
        ...cut,
        id: makeId(),
        start: Number(splitTimeSec.toFixed(2)),
        auto: false,
        reason: "manual"
      });
    } else {
      out.push(cut);
    }
  }
  return out;
}

/**
 * Computes talk-time breakdown (seconds and percentage) per camera/speaker across the cut list.
 */
export function computeSpeakerTalkTime(
  cuts: ReadonlyArray<PodcastCutItem>,
  cameras: ReadonlyArray<Pick<PodcastCameraProfile, "slot" | "speakerName" | "label" | "color">>
): Array<{ slot: PodcastSlotNumber; name: string; color: string; seconds: number; pct: number }> {
  const normalized = normalizeCutList(cuts);
  const totals = new Map<PodcastSlotNumber, number>();
  let totalSec = 0;
  for (const cut of normalized) {
    const dur = Math.max(0, cut.end - cut.start);
    totals.set(cut.slot, (totals.get(cut.slot) ?? 0) + dur);
    totalSec += dur;
  }
  if (totalSec <= 0) return [];
  return Array.from(totals.entries())
    .map(([slot, seconds]) => {
      const cam = cameras.find(c => c.slot === slot);
      return {
        slot,
        name: cam?.speakerName?.trim() || cam?.label || `CAM ${slot}`,
        color: cam?.color || "#64748b",
        seconds: Number(seconds.toFixed(1)),
        pct: Math.round((seconds / totalSec) * 100)
      };
    })
    .sort((a, b) => b.seconds - a.seconds);
}

function toSrtTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const ticks = Math.round(safe * 1000);
  const ms = ticks % 1000;
  const total = Math.floor(ticks / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function toVttTimestamp(sec: number): string {
  return toSrtTimestamp(sec).replace(",", ".");
}

export type PodcastSubtitleCue = {
  start: number;
  end: number;
  text: string;
  speaker?: string;
};

/**
 * Formats transcript cues as valid SRT subtitle content.
 */
export function buildPodcastSrt(cues: ReadonlyArray<PodcastSubtitleCue>): string {
  return cues
    .filter(c => c.text.trim().length > 0 && c.end > c.start)
    .map((cue, idx) => {
      const prefix = cue.speaker?.trim() ? `${cue.speaker.trim()}: ` : "";
      return `${idx + 1}\n${toSrtTimestamp(cue.start)} --> ${toSrtTimestamp(cue.end)}\n${prefix}${cue.text.trim()}`;
    })
    .join("\n\n");
}

/**
 * Formats transcript cues as valid WebVTT subtitle content.
 */
export function buildPodcastVtt(cues: ReadonlyArray<PodcastSubtitleCue>): string {
  const body = cues
    .filter(c => c.text.trim().length > 0 && c.end > c.start)
    .map(cue => {
      const prefix = cue.speaker?.trim() ? `${cue.speaker.trim()}: ` : "";
      return `${toVttTimestamp(cue.start)} --> ${toVttTimestamp(cue.end)}\n${prefix}${cue.text.trim()}`;
    })
    .join("\n\n");
  return `WEBVTT\n\n${body}`;
}

/**
 * Downsamples an AudioBuffer or RMS array into normalized 0..1 waveform bars for canvas rendering.
 */
export function downsampleWaveformPeaks(rms: ReadonlyArray<number>, barCount = 160): number[] {
  if (rms.length === 0 || barCount <= 0) return [];
  const out: number[] = [];
  const chunk = rms.length / barCount;
  let maxVal = 0;
  for (let i = 0; i < barCount; i++) {
    const start = Math.floor(i * chunk);
    const end = Math.max(start + 1, Math.min(rms.length, Math.floor((i + 1) * chunk)));
    let peak = 0;
    for (let j = start; j < end; j++) {
      if (rms[j] > peak) peak = rms[j];
    }
    if (peak > maxVal) maxVal = peak;
    out.push(peak);
  }
  const scale = maxVal > 1e-6 ? 1 / maxVal : 1;
  return out.map(v => Number(Math.max(0.04, Math.min(1, v * scale)).toFixed(3)));
}

/**
 * Builds an FFmpeg subtitle burn-in filter escaping Windows/POSIX paths safely.
 */
export function buildFfmpegSubtitleFilter(
  srtPath: string,
  style: "clean" | "bold" | "yellow" | "red",
  aspect: PodcastExportAspect
): string {
  // FFmpeg libass filter expects forward slashes and escaped ':' on Windows drive letters
  const escaped = srtPath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
  const fontSize = aspect === "9:16" ? (style === "bold" || style === "red" ? 18 : 15) : style === "bold" || style === "red" ? 22 : 18;
  const marginV = aspect === "9:16" ? 42 : 28;
  const primary = style === "yellow" ? "&H0000EAFF" : style === "red" ? "&H003838FF" : "&H00FFFFFF";
  const outline = style === "clean" ? 2 : 3;
  const forceStyle = `FontName=Arial,FontSize=${fontSize},PrimaryColour=${primary},OutlineColour=&H00000000,BorderStyle=1,Outline=${outline},Shadow=1,Alignment=2,MarginV=${marginV},Bold=${style === "clean" ? 0 : 1}`;
  return `subtitles='${escaped}':force_style='${forceStyle}'`;
}

function toAssTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const ticks = Math.round(safe * 100);
  const cs = ticks % 100;
  const total = Math.floor(ticks / 100);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeAssText(text: string): string {
  return text.replace(/[{}]/g, "").replace(/\r?\n/g, "\\N").trim();
}

export type PodcastKaraokeCue = PodcastSubtitleCue & {
  words?: ReadonlyArray<TranscriptWordLite>;
};

export type PodcastCaptionStyle = "off" | "clean" | "bold" | "yellow" | "red";

/**
 * Generates real word-level ASS karaoke subtitles where each spoken word highlights
 * progressively in sync with `cue.words` (Opus/CapCut style).
 */
export function buildPodcastAssKaraoke(
  cues: ReadonlyArray<PodcastKaraokeCue>,
  style: Exclude<PodcastCaptionStyle, "off">,
  aspect: PodcastExportAspect
): string {
  const { width, height } = aspect === "9:16" ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
  const fontSize = aspect === "9:16" ? (style === "clean" ? 56 : 68) : style === "clean" ? 48 : 58;
  const marginV = aspect === "9:16" ? 260 : 95;
  const activeColor =
    style === "yellow" ? "&H0000E6FF" : style === "red" ? "&H002B1CED" : style === "bold" ? "&H004ADE80" : "&H00FFFFFF";
  const baseColor = style === "clean" ? "&H00E5E7EB" : "&H00FFFFFF";
  const outlineWidth = style === "clean" ? 3 : 5;
  const bold = style === "clean" ? 0 : -1;

  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,Arial,${fontSize},${activeColor},${baseColor},&H00000000,&H80000000,${bold},0,0,0,100,100,0,0,1,${outlineWidth},2,2,60,60,${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"
  ];

  const lines = cues
    .filter(c => c.text.trim().length > 0 && c.end > c.start)
    .map(cue => {
      const start = toAssTimestamp(cue.start);
      const end = toAssTimestamp(cue.end);
      const words = cue.words && cue.words.length > 0 ? cue.words : null;
      let body: string;
      if (words) {
        body = words
          .map(w => {
            const durCs = Math.max(8, Math.round((w.end - w.start) * 100));
            const token = escapeAssText(w.word);
            return `{\\kf${durCs}}${style === "yellow" || style === "red" ? token.toUpperCase() : token}`;
          })
          .join(" ");
      } else {
        const plain = escapeAssText(cue.text);
        body = style === "yellow" || style === "red" ? plain.toUpperCase() : plain;
      }
      return `Dialogue: 0,${start},${end},Default,${escapeAssText(cue.speaker || "")},0,0,0,,${body}`;
    });

  return header.concat(lines).join("\n");
}

/**
 * Builds an FFmpeg ASS burn-in filter escaping Windows/POSIX paths safely.
 */
export function buildFfmpegAssSubtitleFilter(assPath: string): string {
  const escaped = assPath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
  return `ass='${escaped}'`;
}

/**
 * Splits a single wide-angle podcast camera into contiguous speaker-face cuts using
 * AI Vision sampled timestamps and per-face speakingScore values.
 */
export function buildAutoSplitWideShotCuts(
  assetId: string,
  slot: PodcastSlotNumber,
  baseLabel: string,
  totalDurationSec: number,
  faces: ReadonlyArray<SpeakerFaceBox>,
  minShotSec = 2,
  makeId: () => string = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
): Array<PodcastCutItem & { face: SpeakerFaceBox }> {
  if (!assetId || totalDurationSec <= 0 || faces.length === 0) return [];
  const timedTimes = Array.from(
    new Set(faces.filter(f => typeof f.timeSec === "number").map(f => Number((f.timeSec ?? 0).toFixed(2))))
  ).sort((a, b) => a - b);

  if (timedTimes.length === 0) {
    const best = [...faces].sort((a, b) => b.speakingScore - a.speakingScore)[0];
    return [{
      id: makeId(),
      slot,
      assetId,
      label: `${baseLabel} · ${best.label}`,
      start: 0,
      end: Number(totalDurationSec.toFixed(2)),
      auto: true,
      reason: "speaker",
      face: best
    }];
  }

  const out: Array<PodcastCutItem & { face: SpeakerFaceBox }> = [];
  for (let i = 0; i < timedTimes.length; i++) {
    const winStart = i === 0 ? 0 : timedTimes[i];
    const winEnd = i === timedTimes.length - 1 ? totalDurationSec : timedTimes[i + 1];
    if (winEnd - winStart < Math.min(0.5, minShotSec) && out.length > 0) {
      out[out.length - 1] = { ...out[out.length - 1], end: Number(winEnd.toFixed(2)) };
      continue;
    }
    const candidates = faces.filter(f => Math.abs((f.timeSec ?? 0) - timedTimes[i]) < 0.75);
    const active = [...candidates].sort((a, b) => b.speakingScore - a.speakingScore)[0] ?? faces[0];

    const prev = out[out.length - 1];
    if (prev && prev.face.label === active.label) {
      out[out.length - 1] = { ...prev, end: Number(winEnd.toFixed(2)) };
    } else {
      out.push({
        id: makeId(),
        slot,
        assetId,
        label: `${baseLabel} · ${active.label}`,
        start: Number(winStart.toFixed(2)),
        end: Number(winEnd.toFixed(2)),
        auto: true,
        reason: "speaker",
        face: active
      });
    }
  }
  return out;
}

/**
 * Descript-style text editing: removes a spoken cue range directly from the video cut list.
 */
export function removeCueRangeFromCuts(
  cuts: ReadonlyArray<PodcastCutItem>,
  cueStart: number,
  cueEnd: number
): PodcastCutItem[] {
  if (cueEnd <= cueStart) return [...cuts];
  return applySkipRangesToCuts(
    cuts,
    [{ id: `txt-del-${Math.round(cueStart * 10)}`, start: cueStart, end: cueEnd, reason: "manual" }],
    0.2
  );
}

/**
 * Builds an FFmpeg complex filter rendering an animated broadcast audiogram MP4
 * (waveform + clean dark canvas).
 */
export function buildFfmpegAudiogramFilter(
  aspect: PodcastExportAspect,
  resolution: PodcastExportResolution
): string {
  const { width, height } = resolvePodcastExportDimensions(aspect, resolution);
  const waveW = Math.round(width * 0.86);
  const waveH = Math.round(height * (aspect === "9:16" ? 0.24 : 0.34));
  const waveY = Math.round(height * (aspect === "9:16" ? 0.36 : 0.33));
  return `[0:a]showwaves=s=${waveW}x${waveH}:mode=cline:rate=30:colors=0xed1c2b|0xffffff[wave];color=c=#0b0f17:s=${width}x${height}:r=30[bg];[bg][wave]overlay=(W-w)/2:${waveY}:shortest=1,format=yuv420p[vout]`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Generates a valid Podcast RSS 2.0 XML feed compatible with Spotify & Apple Podcasts.
 */
export function buildPodcastRssXml(meta: {
  title: string;
  description: string;
  author: string;
  siteUrl: string;
  episodes: ReadonlyArray<{
    title: string;
    description: string;
    audioUrl: string;
    durationSec: number;
    publishedAt?: Date;
  }>;
}): string {
  const items = meta.episodes
    .map(ep => {
      const pub = (ep.publishedAt ?? new Date()).toUTCString();
      const dur = Math.max(1, Math.round(ep.durationSec));
      return [
        "    <item>",
        `      <title>${escapeXml(ep.title)}</title>`,
        `      <description>${escapeXml(ep.description)}</description>`,
        `      <enclosure url="${escapeXml(ep.audioUrl)}" type="audio/mpeg" length="0" />`,
        `      <pubDate>${pub}</pubDate>`,
        `      <itunes:duration>${dur}</itunes:duration>`,
        "    </item>"
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">',
    "  <channel>",
    `    <title>${escapeXml(meta.title)}</title>`,
    `    <description>${escapeXml(meta.description)}</description>`,
    `    <link>${escapeXml(meta.siteUrl)}</link>`,
    `    <itunes:author>${escapeXml(meta.author)}</itunes:author>`,
    "    <language>en-us</language>",
    items,
    "  </channel>",
    "</rss>"
  ].join("\n");
}

export type CameraColorStats = {
  /** Normalized 0..1 average luminance */
  meanLuma: number;
  /** Normalized 0..1 contrast (std dev of luminance) */
  contrast: number;
  /** Normalized 0..1 average saturation */
  saturation: number;
};

export type ColorMatchAdjustment = {
  /** FFmpeg eq brightness (-0.25..0.25) */
  brightness: number;
  /** FFmpeg eq contrast (0.75..1.35) */
  contrast: number;
  /** FFmpeg eq saturation (0.75..1.35) */
  saturation: number;
  /** CSS filter string for live Studio preview */
  cssFilter: string;
};

/**
 * Computes bounded exposure, contrast, and saturation adjustments to match a target
 * camera (e.g. phone/webcam) to a reference camera (e.g. DSLR).
 */
export function computeColorMatchAdjustment(
  reference: CameraColorStats,
  target: CameraColorStats
): ColorMatchAdjustment {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const brightness = Number(clamp((reference.meanLuma - target.meanLuma) * 0.85, -0.22, 0.22).toFixed(3));
  const contrastRatio = target.contrast > 0.02 ? reference.contrast / target.contrast : 1;
  const contrast = Number(clamp(contrastRatio, 0.78, 1.32).toFixed(3));
  const satRatio = target.saturation > 0.02 ? reference.saturation / target.saturation : 1;
  const saturation = Number(clamp(satRatio, 0.78, 1.32).toFixed(3));
  const cssBright = Number((1 + brightness).toFixed(3));
  return {
    brightness,
    contrast,
    saturation,
    cssFilter: `brightness(${cssBright}) contrast(${contrast}) saturate(${saturation})`
  };
}

/**
 * Generates an FFmpeg `eq` color matching filter (empty string if adjustment is negligible).
 */
export function buildFfmpegColorMatchFilter(
  adj: Pick<ColorMatchAdjustment, "brightness" | "contrast" | "saturation"> | null | undefined
): string {
  if (!adj) return "";
  if (
    Math.abs(adj.brightness) < 0.01 &&
    Math.abs(adj.contrast - 1) < 0.02 &&
    Math.abs(adj.saturation - 1) < 0.02
  ) {
    return "";
  }
  return `eq=brightness=${adj.brightness.toFixed(3)}:contrast=${adj.contrast.toFixed(3)}:saturation=${adj.saturation.toFixed(3)}`;
}

/**
 * Generates an FFmpeg complex audio filter that loops a background music bed and
 * automatically ducks it underneath speech using `sidechaincompress`.
 */
export function buildFfmpegMusicDuckFilter(options: {
  musicVolume: number;
  duckEnabled: boolean;
  duckRatio?: number;
  duckThreshold?: number;
}): string {
  const vol = Math.max(0.02, Math.min(0.8, options.musicVolume));
  if (!options.duckEnabled) {
    return `[1:a]aloop=loop=-1:size=2e+09,volume=${vol.toFixed(2)},aresample=48000,aformat=channel_layouts=stereo[bg];[0:a]aresample=48000,aformat=channel_layouts=stereo[vox];[vox][bg]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]`;
  }
  const ratio = Math.max(2, Math.min(16, options.duckRatio ?? 8));
  const threshold = Math.max(0.005, Math.min(0.25, options.duckThreshold ?? 0.03));
  return `[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[vox_main][vox_sc];[1:a]aloop=loop=-1:size=2e+09,volume=${vol.toFixed(2)},aresample=48000,aformat=channel_layouts=stereo[music_raw];[music_raw][vox_sc]sidechaincompress=threshold=${threshold}:ratio=${ratio}:attack=25:release=350[music_duck];[vox_main][music_duck]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]`;
}

