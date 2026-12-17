/**
 * DRIX STUDIO — Pro NLE Engine
 * Real working algorithms for 3-way color wheels, auto white balance, color matching,
 * 5-band parametric EQ + live Web Audio voice FX chain, Ken Burns keyframes,
 * anamorphic letterbox, PIP frames, offline caption alignment & batch tools,
 * timeline gap/montage operations, diagnostics, and portable project backups.
 */

import type {
  CaptionCue,
  CaptionWordTiming,
  ClipColorGrade,
  ClipColorWheels,
  ClipEq5,
  KeyframePoint,
  LetterboxKind,
  PipFrameKind,
  VoiceEffectPreset
} from "./types";
import type { RoomReverbPreset } from "./drix-pro-vfx";
import { connectVoiceEffectChain } from "./drix-engine";

// ── 1. 12 ADDITIONAL PRO CINEMA LUT SWATCHES (TOTAL 32 LOOKS) ──────────────
export const EXTRA_PRO_FILTERS: Array<{
  name: string;
  category: "Cinema" | "Film" | "Broadcast" | "B&W" | "Moody";
  swatch: string;
}> = [
  { name: "Kodak 2383 Print", category: "Film", swatch: "#b45309" },
  { name: "ARRI LogC to 709", category: "Cinema", swatch: "#475569" },
  { name: "Sony S-Log3 Cinema", category: "Cinema", swatch: "#334155" },
  { name: "Fuji Eterna 250D", category: "Film", swatch: "#64748b" },
  { name: "Ilford HP5 Noir", category: "B&W", swatch: "#27272a" },
  { name: "Cinestill 800T", category: "Film", swatch: "#1d4ed8" },
  { name: "Teal Cinema II", category: "Cinema", swatch: "#0f766e" },
  { name: "Warm Documentary", category: "Cinema", swatch: "#92400e" },
  { name: "Broadcast Newsroom", category: "Broadcast", swatch: "#2563eb" },
  { name: "High-Key Commercial", category: "Broadcast", swatch: "#e2e8f0" },
  { name: "Muted Sage", category: "Moody", swatch: "#4d7c0f" },
  { name: "Deep Espresso", category: "Moody", swatch: "#451a03" }
];

// ── 2. 3-WAY LIFT / GAMMA / GAIN COLOR WHEEL MATH ──────────────────────────
export function buildColorWheelFilterCss(wheels: ClipColorWheels | undefined): string {
  if (!wheels) return "";
  const avgLift = (wheels.liftR + wheels.liftG + wheels.liftB) / 3;
  const avgGamma = (wheels.gammaR + wheels.gammaG + wheels.gammaB) / 3;
  const avgGain = (wheels.gainR + wheels.gainG + wheels.gainB) / 3;
  const warmShift = (wheels.gainR + wheels.gammaR - (wheels.gainB + wheels.gammaB)) * 0.5;
  const greenShift = (wheels.gammaG - (wheels.gammaR + wheels.gammaB) / 2) * 0.5;

  const parts: string[] = [];
  const brightness = 1 + avgGain * 0.005 + avgGamma * 0.004 + avgLift * 0.0025;
  const contrast = 1 + (avgGain - avgLift) * 0.005;
  if (Math.abs(brightness - 1) > 0.01) parts.push(`brightness(${Math.max(0.4, Math.min(2.0, brightness)).toFixed(3)})`);
  if (Math.abs(contrast - 1) > 0.01) parts.push(`contrast(${Math.max(0.4, Math.min(2.2, contrast)).toFixed(3)})`);
  if (Math.abs(warmShift) > 1.5) {
    parts.push(`sepia(${Math.min(0.45, Math.abs(warmShift) * 0.006).toFixed(3)})`);
    if (warmShift < 0) {
      parts.push(`hue-rotate(${Math.max(-35, warmShift * 0.7).toFixed(1)}deg)`);
    }
  }
  if (Math.abs(greenShift) > 1.5) {
    parts.push(`hue-rotate(${Math.max(-35, Math.min(35, greenShift * 0.8)).toFixed(1)}deg)`);
  }
  return parts.join(" ");
}

// ── 3. AUTO WHITE BALANCE FROM SAMPLED PIXEL RGB ───────────────────────────
export function computeAutoWhiteBalanceFromRgb(
  r: number,
  g: number,
  b: number,
  current: ClipColorGrade
): ClipColorGrade {
  const avg = Math.max(1, (r + g + b) / 3);
  const tempDelta = Math.round(((b - r) / avg) * 48);
  const tintDelta = Math.round((((r + b) / 2 - g) / avg) * 42);
  return {
    ...current,
    temperature: Math.max(-100, Math.min(100, current.temperature + tempDelta)),
    tint: Math.max(-100, Math.min(100, current.tint + tintDelta)),
    preset: "White Balanced"
  };
}

// ── 4. MATCH COLOR GRADE BETWEEN REFERENCE AND TARGET FRAMES ───────────────
export function computeColorMatchGrade(
  refRgba: Uint8ClampedArray,
  targetRgba: Uint8ClampedArray
): ClipColorGrade {
  const stats = (rgba: Uint8ClampedArray) => {
    let r = 0, g = 0, b = 0, lSum = 0, lSq = 0;
    const n = Math.max(1, Math.floor(rgba.length / 4));
    for (let i = 0; i < rgba.length; i += 4) {
      r += rgba[i];
      g += rgba[i + 1];
      b += rgba[i + 2];
      const l = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
      lSum += l;
      lSq += l * l;
    }
    const meanL = lSum / n;
    const stdL = Math.sqrt(Math.max(1, lSq / n - meanL * meanL));
    return { r: r / n, g: g / n, b: b / n, meanL, stdL };
  };

  const ref = stats(refRgba);
  const tgt = stats(targetRgba);
  const exposure = Math.max(-45, Math.min(45, Math.round(((ref.meanL - tgt.meanL) / 255) * 140)));
  const contrast = Math.max(-40, Math.min(45, Math.round(((ref.stdL - tgt.stdL) / 64) * 48)));
  const refWarm = ref.r - ref.b;
  const tgtWarm = tgt.r - tgt.b;
  const temperature = Math.max(-60, Math.min(60, Math.round((refWarm - tgtWarm) * 0.65)));
  const refTint = ref.g - (ref.r + ref.b) / 2;
  const tgtTint = tgt.g - (tgt.r + tgt.b) / 2;
  const tint = Math.max(-50, Math.min(50, Math.round((refTint - tgtTint) * 0.6)));
  return {
    exposure,
    contrast,
    saturation: Math.max(-25, Math.min(30, Math.round((ref.stdL - tgt.stdL) * 0.25))),
    temperature,
    tint,
    highlights: Math.round(exposure * 0.25),
    shadows: Math.round(-contrast * 0.2),
    preset: "Color Matched"
  };
}

// ── 5. 6 ONE-CLICK KEN BURNS / MOTION KEYFRAME PRESETS ─────────────────────
export type KenBurnsPresetId =
  | "push-in"
  | "pull-out"
  | "pan-left-right"
  | "pan-right-left"
  | "drift-up"
  | "crash-zoom";

export const KEN_BURNS_PRESETS: Array<{ id: KenBurnsPresetId; label: string; desc: string }> = [
  { id: "push-in", label: "Slow Push In", desc: "100% → 118% smooth zoom" },
  { id: "pull-out", label: "Slow Pull Out", desc: "120% → 100% reveal" },
  { id: "pan-left-right", label: "Pan Left → Right", desc: "115% cinematic sweep" },
  { id: "pan-right-left", label: "Pan Right → Left", desc: "115% reverse sweep" },
  { id: "drift-up", label: "Vertical Drift Up", desc: "114% slow tilt up" },
  { id: "crash-zoom", label: "Punch Crash Zoom", desc: "Fast punch into 135%" }
];

export function buildKenBurnsKeyframes(preset: KenBurnsPresetId, clipDurationSec: number): KeyframePoint[] {
  const dur = Math.max(0.5, Number(clipDurationSec.toFixed(2)));
  const mk = (id: string, time: number, scale: number, x: number, y: number, easing: KeyframePoint["easing"]): KeyframePoint => ({
    id,
    time: Number(time.toFixed(2)),
    scale,
    x,
    y,
    rotation: 0,
    opacity: 100,
    easing
  });
  switch (preset) {
    case "push-in":
      return [mk("kb-0", 0, 100, 0, 0, "linear"), mk("kb-1", dur, 118, 0, 0, "ease-in-out")];
    case "pull-out":
      return [mk("kb-0", 0, 120, 0, 0, "linear"), mk("kb-1", dur, 100, 0, 0, "ease-in-out")];
    case "pan-left-right":
      return [mk("kb-0", 0, 116, -6, 0, "linear"), mk("kb-1", dur, 116, 6, 0, "ease-in-out")];
    case "pan-right-left":
      return [mk("kb-0", 0, 116, 6, 0, "linear"), mk("kb-1", dur, 116, -6, 0, "ease-in-out")];
    case "drift-up":
      return [mk("kb-0", 0, 114, 0, 5, "linear"), mk("kb-1", dur, 114, 0, -5, "ease-in-out")];
    case "crash-zoom":
      return [
        mk("kb-0", 0, 100, 0, 0, "linear"),
        mk("kb-1", Math.min(dur * 0.22, 0.45), 135, 0, -2, "ease-out"),
        mk("kb-2", dur, 126, 0, 0, "ease-in-out")
      ];
  }
}

// ── 6. ANAMORPHIC LETTERBOX BARS & PIP SHAPE FRAMES ────────────────────────
export const LETTERBOX_PRESETS: Array<{ id: LetterboxKind; label: string; barPct: number; pillarPct: number }> = [
  { id: "none", label: "Off", barPct: 0, pillarPct: 0 },
  { id: "2.39:1", label: "2.39:1 Scope", barPct: 12.5, pillarPct: 0 },
  { id: "2.00:1", label: "2.00:1 Univisium", barPct: 6.5, pillarPct: 0 },
  { id: "1.85:1", label: "1.85:1 Flat", barPct: 3.5, pillarPct: 0 },
  { id: "4:3", label: "4:3 Pillarbox", barPct: 0, pillarPct: 12.5 }
];

export const PIP_FRAME_PRESETS: Array<{ id: PipFrameKind; label: string }> = [
  { id: "none", label: "Standard" },
  { id: "rounded", label: "Rounded Card" },
  { id: "circle", label: "Circle Cam" },
  { id: "split-left", label: "Split Left" },
  { id: "split-right", label: "Split Right" },
  { id: "split-top", label: "Split Top" },
  { id: "split-bottom", label: "Split Bottom" },
  { id: "broadcast-card", label: "Studio Frame" }
];

export function getPipFrameClipPath(kind: PipFrameKind | undefined): string | undefined {
  switch (kind) {
    case "rounded":
      return "inset(2% round 14px)";
    case "circle":
      return "circle(46% at 50% 50%)";
    case "split-left":
      return "inset(0 50% 0 0)";
    case "split-right":
      return "inset(0 0 0 50%)";
    case "split-top":
      return "inset(0 0 50% 0)";
    case "split-bottom":
      return "inset(50% 0 0 0)";
    case "broadcast-card":
      return "inset(3% round 6px)";
    default:
      return undefined;
  }
}

// ── 7. OFFLINE CAPTION TIMING, SCRIPT ALIGNMENT & BATCH TOOLS ──────────────
/**
 * Builds accurately timed caption cues from detected spoken audio segments.
 * If the user provides a script/transcript, aligns words proportionally across each speech burst;
 * otherwise creates editable timestamped dialogue cues for every detected spoken interval.
 */
function buildWeightedWordTimings(text: string, start: number, end: number): CaptionWordTiming[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const safeStart = Math.max(0, start);
  const totalDur = Math.max(0.15, end - safeStart);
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

export function alignScriptToSpeechSegments(
  segments: Array<{ start: number; end: number }>,
  scriptText?: string,
  maxWordsPerCue = 4
): CaptionCue[] {
  const validSegs = segments
    .filter(s => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end - s.start >= 0.25)
    .sort((a, b) => a.start - b.start);
  if (validSegs.length === 0) return [];

  const cleanScript = (scriptText ?? "").trim();
  const limit = maxWordsPerCue > 0 ? Math.max(1, Math.min(10, maxWordsPerCue)) : 8;

  if (!cleanScript) {
    // Subdivide long speech blocks into natural ~2.4s subtitle phrases
    const cues: CaptionCue[] = [];
    let counter = 1;
    for (const seg of validSegs) {
      const span = seg.end - seg.start;
      const parts = Math.max(1, Math.round(span / 2.4));
      const step = span / parts;
      for (let i = 0; i < parts; i++) {
        const cStart = Number((seg.start + i * step).toFixed(3));
        const cEnd = Number((seg.start + (i + 1) * step).toFixed(3));
        const text = `Dialogue segment ${counter}`;
        cues.push({
          id: `drix-local-${counter}-${Math.round(seg.start * 100)}`,
          start: cStart,
          end: cEnd,
          speaker: "",
          text,
          words: buildWeightedWordTimings(text, cStart, cEnd)
        });
        counter++;
      }
    }
    return cues;
  }

  const words = cleanScript.split(/\s+/).filter(Boolean);
  const totalSpeechSec = validSegs.reduce((acc, s) => acc + (s.end - s.start), 0);
  const cues: CaptionCue[] = [];
  let wordIdx = 0;

  for (let sIdx = 0; sIdx < validSegs.length && wordIdx < words.length; sIdx++) {
    const seg = validSegs[sIdx];
    const segDur = seg.end - seg.start;
    const isLastSeg = sIdx === validSegs.length - 1;
    const share = isLastSeg
      ? words.length - wordIdx
      : Math.max(1, Math.round((segDur / Math.max(0.1, totalSpeechSec)) * words.length));
    const segWords = words.slice(wordIdx, Math.min(words.length, wordIdx + share));
    wordIdx += segWords.length;

    const segTimings = buildWeightedWordTimings(segWords.join(" "), seg.start, seg.end);
    for (let c = 0; c < segTimings.length; c += limit) {
      const chunkWords = segTimings.slice(c, c + limit);
      if (chunkWords.length === 0) continue;
      cues.push({
        id: `drix-align-${sIdx}-${Math.floor(c / limit)}-${Math.round(seg.start * 100)}`,
        start: chunkWords[0].start,
        end: chunkWords[chunkWords.length - 1].end,
        speaker: "",
        text: chunkWords.map(w => w.word).join(" "),
        words: chunkWords
      });
    }
  }
  return cues;
}

export function shiftCaptionsTiming(cues: CaptionCue[], deltaSec: number): CaptionCue[] {
  return cues.map(c => {
    const rawStart = c.start + deltaSec;
    const start = Math.max(0, Number(rawStart.toFixed(3)));
    const actualShift = start - c.start;
    const dur = Math.max(0.2, c.end - c.start);
    const shiftedWords = c.words?.map(w => ({
      ...w,
      start: Math.max(0, Number((w.start + actualShift).toFixed(3))),
      end: Math.max(0.04, Number((w.end + actualShift).toFixed(3)))
    }));
    return {
      ...c,
      start,
      end: Number((start + dur).toFixed(3)),
      ...(shiftedWords ? { words: shiftedWords } : {})
    };
  });
}

export function findReplaceCaptions(cues: CaptionCue[], find: string, replaceWith: string): { cues: CaptionCue[]; count: number } {
  const needle = find.trim();
  if (!needle) return { cues, count: 0 };
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "gi");
  let count = 0;
  const next = cues.map(c => {
    const matches = c.text.match(re);
    if (!matches) return c;
    count += matches.length;
    const replacedText = c.text.replace(re, replaceWith);
    const replacedWords = c.words ? buildWeightedWordTimings(replacedText, c.start, c.end) : undefined;
    return {
      ...c,
      text: replacedText,
      ...(replacedWords ? { words: replacedWords } : {})
    };
  });
  return { cues: next, count };
}

export function mergeShortCaptionCues(cues: CaptionCue[], minDurSec = 1.2): CaptionCue[] {
  if (cues.length <= 1) return cues;
  const sorted = [...cues].sort((a, b) => a.start - b.start);
  const out: CaptionCue[] = [];
  for (const cue of sorted) {
    const prev = out[out.length - 1];
    if (prev && prev.end - prev.start < minDurSec && cue.start - prev.end <= 0.45) {
      const prevWords = prev.words ?? buildWeightedWordTimings(prev.text, prev.start, prev.end);
      const nextWords = cue.words ?? buildWeightedWordTimings(cue.text, cue.start, cue.end);
      prev.end = cue.end;
      prev.text = `${prev.text} ${cue.text}`.trim();
      prev.words = [...prevWords, ...nextWords];
    } else {
      out.push({ ...cue, ...(cue.words ? { words: cue.words.map(w => ({ ...w })) } : {}) });
    }
  }
  return out;
}

export function autoCapitalizeCaptions(cues: CaptionCue[]): CaptionCue[] {
  return cues.map(c => {
    const trimmed = c.text.trim();
    if (!trimmed) return c;
    const capText = trimmed[0].toUpperCase() + trimmed.slice(1);
    const words = c.words?.map((w, idx) =>
      idx === 0 && w.word.length > 0 ? { ...w, word: w.word[0].toUpperCase() + w.word.slice(1) } : w
    );
    return { ...c, text: capText, ...(words ? { words } : {}) };
  });
}

// ── 8. LIVE 5-BAND EQ + PAN + VOICE FX WEB AUDIO GRAPH ─────────────────────
export type LiveVideoAudioRig = {
  ctx: AudioContext;
  source: MediaElementAudioSourceNode;
  eqNodes: BiquadFilterNode[];
  panner: StereoPannerNode;
  gain: GainNode;
  voiceOut: AudioNode;
  apply: (opts: {
    eq5?: ClipEq5;
    pan?: number;
    volume?: number;
    muted?: boolean;
    voiceEffect?: VoiceEffectPreset;
    reduceNoise?: boolean;
    enhanceSpeech?: boolean;
    deReverb?: boolean;
    roomReverb?: RoomReverbPreset;
    normalizeLoudness?: boolean;
  }) => void;
};

export function createLiveVideoAudioRig(videoEl: HTMLVideoElement): LiveVideoAudioRig | null {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const source = ctx.createMediaElementSource(videoEl);

  const freqs = [80, 250, 1000, 4000, 10000];
  const types: BiquadFilterType[] = ["lowshelf", "peaking", "peaking", "peaking", "highshelf"];
  const eqNodes = freqs.map((f, idx) => {
    const node = ctx.createBiquadFilter();
    node.type = types[idx];
    node.frequency.value = f;
    node.Q.value = 1.1;
    node.gain.value = 0;
    return node;
  });

  for (let i = 0; i < eqNodes.length - 1; i++) {
    eqNodes[i].connect(eqNodes[i + 1]);
  }
  source.connect(eqNodes[0]);

  const panner = ctx.createStereoPanner();
  const gain = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.16;

  let voiceIn: GainNode = ctx.createGain();
  eqNodes[eqNodes.length - 1].connect(voiceIn);
  voiceIn.connect(panner);
  panner.connect(gain);
  gain.connect(ctx.destination);

  let currentVoiceSig = "none|0|0";

  return {
    ctx,
    source,
    eqNodes,
    panner,
    gain,
    voiceOut: panner,
    apply(opts) {
      if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
      const now = ctx.currentTime;
      const eq = opts.eq5;
      eqNodes[0].gain.setTargetAtTime(eq?.sub80 ?? 0, now, 0.015);
      eqNodes[1].gain.setTargetAtTime(eq?.warm250 ?? 0, now, 0.015);
      eqNodes[2].gain.setTargetAtTime(eq?.mid1k ?? 0, now, 0.015);
      eqNodes[3].gain.setTargetAtTime(eq?.pres4k ?? 0, now, 0.015);
      eqNodes[4].gain.setTargetAtTime(eq?.air10k ?? 0, now, 0.015);
      panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, opts.pan ?? 0)), now, 0.015);
      const targetGain = opts.muted ? 0 : Math.max(0, Math.min(2, opts.volume ?? 1));
      gain.gain.setTargetAtTime(targetGain, now, 0.015);

      const sig = `${opts.voiceEffect ?? "none"}|${opts.reduceNoise ? 1 : 0}|${opts.normalizeLoudness ? 1 : 0}|${opts.enhanceSpeech ? 1 : 0}|${opts.deReverb ? 1 : 0}|${opts.roomReverb ?? "none"}`;
      if (sig !== currentVoiceSig) {
        currentVoiceSig = sig;
        try {
          eqNodes[eqNodes.length - 1].disconnect();
          voiceIn.disconnect();
          compressor.disconnect();
        } catch {
          // ignore disconnect errors
        }
        voiceIn = ctx.createGain();
        eqNodes[eqNodes.length - 1].connect(voiceIn);
        const targetNode: AudioNode = opts.normalizeLoudness ? compressor : panner;
        if (opts.normalizeLoudness) {
          compressor.connect(panner);
        }
        connectVoiceEffectChain(
          ctx,
          voiceIn,
          targetNode,
          opts.voiceEffect ?? "none",
          Boolean(opts.reduceNoise),
          {
            enhanceSpeech: Boolean(opts.enhanceSpeech),
            deReverb: Boolean(opts.deReverb),
            roomReverb: opts.roomReverb
          }
        );
      }
    }
  };
}

// ── 9. TIMELINE BATCH OPERATIONS & PROJECT DIAGNOSTICS ─────────────────────
export type SimpleTimelineClip = {
  id: string;
  trackId: "V1" | "V2" | "V3";
  startTime: number;
  trimStart: number;
  trimEnd: number;
  duration: number;
  speed: number;
};

export function closeTimelineGaps<T extends SimpleTimelineClip>(clips: T[], track: "V1" | "V2" | "V3" = "V1"): T[] {
  const onTrack = clips.filter(c => c.trackId === track).sort((a, b) => a.startTime - b.startTime);
  const others = clips.filter(c => c.trackId !== track);
  let cursor = 0;
  const packed = onTrack.map(c => {
    const len = Math.max(0.1, ((c.trimEnd > c.trimStart ? c.trimEnd : c.duration || 4) - c.trimStart) / (c.speed || 1));
    const placed = { ...c, startTime: Number(cursor.toFixed(3)) };
    cursor += len;
    return placed;
  });
  return [...packed, ...others];
}

export function equalizeClipDurations<T extends SimpleTimelineClip>(clips: T[], targetSec: number): T[] {
  const sec = Math.max(0.3, Math.min(30, targetSec));
  const v1 = clips.filter(c => c.trackId === "V1").sort((a, b) => a.startTime - b.startTime);
  const others = clips.filter(c => c.trackId !== "V1");
  let cursor = 0;
  const equalized = v1.map(c => {
    const maxEnd = c.duration > 0 ? c.duration : c.trimEnd || sec;
    const newTrimEnd = Math.min(maxEnd, c.trimStart + sec * (c.speed || 1));
    const actualLen = Math.max(0.1, (newTrimEnd - c.trimStart) / (c.speed || 1));
    const placed = {
      ...c,
      startTime: Number(cursor.toFixed(3)),
      trimEnd: Number(newTrimEnd.toFixed(2))
    };
    cursor += actualLen;
    return placed;
  });
  return [...equalized, ...others];
}

export function reverseClipOrder<T extends SimpleTimelineClip>(clips: T[]): T[] {
  const v1 = clips.filter(c => c.trackId === "V1").sort((a, b) => a.startTime - b.startTime).reverse();
  const others = clips.filter(c => c.trackId !== "V1");
  let cursor = 0;
  const placed = v1.map(c => {
    const len = Math.max(0.1, ((c.trimEnd > c.trimStart ? c.trimEnd : c.duration || 4) - c.trimStart) / (c.speed || 1));
    const item = { ...c, startTime: Number(cursor.toFixed(3)) };
    cursor += len;
    return item;
  });
  return [...placed, ...others];
}

export function alignClipsToBeats<T extends SimpleTimelineClip>(clips: T[], beats: number[]): T[] {
  if (beats.length === 0) return clips;
  const sortedBeats = [...beats].sort((a, b) => a - b);
  const v1 = clips.filter(c => c.trackId === "V1").sort((a, b) => a.startTime - b.startTime);
  const others = clips.filter(c => c.trackId !== "V1");
  const aligned = v1.map((c, idx) => {
    const beat = sortedBeats[idx];
    if (beat === undefined) return c;
    const nextBeat = sortedBeats[idx + 1];
    const desiredLen = nextBeat !== undefined ? Math.max(0.25, nextBeat - beat) : Math.max(0.25, (c.trimEnd - c.trimStart) / (c.speed || 1));
    const maxEnd = c.duration > 0 ? c.duration : c.trimEnd || beat + desiredLen;
    const trimEnd = Math.min(maxEnd, c.trimStart + desiredLen * (c.speed || 1));
    return {
      ...c,
      startTime: Number(beat.toFixed(3)),
      trimEnd: Number(Math.max(c.trimStart + 0.1, trimEnd).toFixed(3))
    };
  });
  return [...aligned, ...others];
}

export type ProjectDiagnosticItem = {
  id: string;
  severity: "ok" | "warn";
  title: string;
  detail: string;
};

export function computeProjectDiagnostics(opts: {
  clips: SimpleTimelineClip[];
  captionsCount: number;
  hasCover: boolean;
  resolution: string;
  fps: number;
  hasMutedA1: boolean;
}): ProjectDiagnosticItem[] {
  const items: ProjectDiagnosticItem[] = [];
  const v1 = opts.clips.filter(c => c.trackId === "V1").sort((a, b) => a.startTime - b.startTime);
  items.push({
    id: "clips",
    severity: v1.length > 0 ? "ok" : "warn",
    title: v1.length > 0 ? `${v1.length} V1 video clip(s) ready` : "Timeline has no V1 video clips",
    detail: v1.length > 0 ? "Primary video track populated." : "Add a video from the Media Pool before exporting."
  });

  // Check black gaps on V1
  let gapCount = 0;
  for (let i = 1; i < v1.length; i++) {
    const prevEnd = v1[i - 1].startTime + Math.max(0.1, (v1[i - 1].trimEnd - v1[i - 1].trimStart) / (v1[i - 1].speed || 1));
    if (v1[i].startTime - prevEnd > 0.08) gapCount++;
  }
  items.push({
    id: "gaps",
    severity: gapCount === 0 ? "ok" : "warn",
    title: gapCount === 0 ? "Zero timeline gaps on V1" : `${gapCount} black gap(s) detected on V1`,
    detail: gapCount === 0 ? "Continuous playback across cuts." : "Use Close All Gaps to eliminate blank frames."
  });

  items.push({
    id: "audio",
    severity: opts.hasMutedA1 ? "warn" : "ok",
    title: opts.hasMutedA1 ? "A1 Dialogue track is muted" : "Audio master routing active",
    detail: opts.hasMutedA1 ? "Unmute A1 before final export if dialogue is needed." : "A1/A2/A3 buses routed to Master."
  });

  items.push({
    id: "captions",
    severity: opts.captionsCount > 0 ? "ok" : "warn",
    title: opts.captionsCount > 0 ? `${opts.captionsCount} caption cue(s) synced` : "No captions added yet",
    detail: opts.captionsCount > 0 ? "Captions will burn in cleanly and export to SRT/VTT." : "Open Auto Captions Studio to add synced subtitles."
  });

  items.push({
    id: "cover",
    severity: opts.hasCover ? "ok" : "warn",
    title: opts.hasCover ? "Project cover thumbnail saved" : "No cover thumbnail selected",
    detail: opts.hasCover ? "Ready for publishing thumbnails." : "Click Cover on the V1 track header to pick a frame."
  });

  items.push({
    id: "format",
    severity: "ok",
    title: `Output target: ${opts.resolution.toUpperCase()} @ ${opts.fps}fps`,
    detail: "H.264 / WebM broadcast-ready sequence settings."
  });

  return items;
}

// ── 10. FLEXIBLE TIMELINE DRAG, SWAP, SNAP & MEDIA REPLACE ENGINE ──────────

export function getClipSequenceLength(clip: { trimStart: number; trimEnd: number; duration: number; speed: number }): number {
  const end = clip.trimEnd > clip.trimStart ? clip.trimEnd : clip.duration || 5;
  return Math.max(0.1, (end - clip.trimStart) / Math.max(0.1, clip.speed || 1));
}

/**
 * Computes the safe append start time at the end of a specific video track so newly added
 * clips never accidentally collide or stack at 00:00:00.
 */
export function computeTrackAppendTime(clips: SimpleTimelineClip[], trackId: "V1" | "V2" | "V3" = "V1"): number {
  const onTrack = clips.filter(c => c.trackId === trackId);
  if (onTrack.length === 0) return 0;
  let maxEnd = 0;
  for (const c of onTrack) {
    maxEnd = Math.max(maxEnd, c.startTime + getClipSequenceLength(c));
  }
  return Number(maxEnd.toFixed(3));
}

/**
 * Packs all clips on a track end-to-end with zero overlaps and zero gaps (magnetic mode).
 */
export function packTrackSequentially<T extends SimpleTimelineClip>(
  clips: T[],
  trackId: "V1" | "V2" | "V3" = "V1"
): T[] {
  const onTrack = clips
    .filter(c => c.trackId === trackId)
    .sort((a, b) => a.startTime - b.startTime);
  const others = clips.filter(c => c.trackId !== trackId);
  let cursor = 0;
  const packed = onTrack.map(c => {
    const next = { ...c, startTime: Number(cursor.toFixed(3)) };
    cursor += getClipSequenceLength(c);
    return next;
  });
  return [...packed, ...others];
}

/**
 * Swaps two timeline clips' positions (and tracks if on different tracks!).
 * When both clips sit on the same track, re-packs sequentially cleanly so swapped
 * clips of different durations never overlap each other.
 */
export function swapTimelineClips<T extends SimpleTimelineClip>(
  clips: T[],
  idA: string,
  idB: string
): T[] {
  if (!idA || !idB || idA === idB) return clips;
  const clipA = clips.find(c => c.id === idA);
  const clipB = clips.find(c => c.id === idB);
  if (!clipA || !clipB) return clips;

  if (clipA.trackId === clipB.trackId) {
    const track = clipA.trackId;
    const ordered = clips
      .filter(c => c.trackId === track)
      .sort((a, b) => a.startTime - b.startTime);
    const idxA = ordered.findIndex(c => c.id === idA);
    const idxB = ordered.findIndex(c => c.id === idB);
    if (idxA === -1 || idxB === -1) return clips;
    const swappedOrder = [...ordered];
    const tmp = swappedOrder[idxA];
    swappedOrder[idxA] = swappedOrder[idxB];
    swappedOrder[idxB] = tmp;

    let cursor = Math.min(...ordered.map(c => c.startTime));
    const repack = swappedOrder.map(c => {
      const item = { ...c, startTime: Number(Math.max(0, cursor).toFixed(3)) };
      cursor += getClipSequenceLength(c);
      return item;
    });
    const others = clips.filter(c => c.trackId !== track);
    return [...repack, ...others];
  }

  return clips.map(c => {
    if (c.id === idA) {
      return { ...c, trackId: clipB.trackId, startTime: clipB.startTime };
    }
    if (c.id === idB) {
      return { ...c, trackId: clipA.trackId, startTime: clipA.startTime };
    }
    return c;
  });
}

/**
 * Swaps a clip with its immediate previous (-1) or next (+1) sibling on the same track.
 */
export function reorderClipByDirection<T extends SimpleTimelineClip>(
  clips: T[],
  clipId: string,
  direction: -1 | 1
): T[] {
  const target = clips.find(c => c.id === clipId);
  if (!target) return clips;
  const siblings = clips
    .filter(c => c.trackId === target.trackId)
    .sort((a, b) => a.startTime - b.startTime);
  const idx = siblings.findIndex(c => c.id === clipId);
  const swapIdx = idx + direction;
  if (idx === -1 || swapIdx < 0 || swapIdx >= siblings.length) return clips;
  return swapTimelineClips(clips, clipId, siblings[swapIdx].id);
}

/**
 * Magnetic snap engine: returns the snapped position and the active snap guide line timestamp
 * when dragging a clip near 0s, playhead, markers, or adjacent clip edges.
 */
export function computeMagneticSnap(
  candidateSec: number,
  snapPoints: number[],
  thresholdSec = 0.28
): { snappedSec: number; guideSec: number | null } {
  const clamped = Math.max(0, candidateSec);
  let best = clamped;
  let bestDist = thresholdSec;
  let guideSec: number | null = null;

  for (const pt of snapPoints) {
    if (!Number.isFinite(pt) || pt < 0) continue;
    const dist = Math.abs(clamped - pt);
    if (dist <= bestDist) {
      bestDist = dist;
      best = pt;
      guideSec = pt;
    }
  }
  return {
    snappedSec: Number(Math.max(0, best).toFixed(3)),
    guideSec: guideSec !== null ? Number(guideSec.toFixed(3)) : null
  };
}

/**
 * Non-destructively swaps the source video asset inside an existing timeline clip
 * while keeping its grade, effects, keyframes, speed, transitions, and timeline position.
 */
export function replaceClipMedia<
  T extends SimpleTimelineClip & { assetId: string; name: string; url: string }
>(
  clips: T[],
  clipId: string,
  nextMedia: { assetId: string; name: string; url: string; durationSec?: number }
): T[] {
  return clips.map(c => {
    if (c.id !== clipId) return c;
    const newDur = nextMedia.durationSec && nextMedia.durationSec > 0 ? nextMedia.durationSec : c.duration || 5;
    const prevSpan = Math.max(0.2, (c.trimEnd > c.trimStart ? c.trimEnd : c.duration || 5) - c.trimStart);
    const nextTrimEnd = Number(Math.min(newDur, prevSpan).toFixed(2));
    return {
      ...c,
      assetId: nextMedia.assetId,
      name: nextMedia.name,
      url: nextMedia.url,
      duration: newDur,
      trimStart: 0,
      trimEnd: nextTrimEnd > 0.1 ? nextTrimEnd : Number(newDur.toFixed(2))
    };
  });
}

// ── 11. PRO WORKSTATION TIMELINE ENGINE (RIPPLE, ROLL, SLIP, RATE-STRETCH, RAZOR, MARQUEE, WORK RANGE) ──

/**
 * Slices a per-asset cached filmstrip array proportionally to a clip's [trimStart, trimEnd] window
 * in O(1) memory so splitting or trimming a clip never re-downloads video frames over the network.
 */
export function getAssetFilmstripSlice(
  assetFrames: string[] | undefined,
  trimStart: number,
  trimEnd: number,
  duration: number,
  outputCount = 5
): string[] {
  if (!assetFrames || assetFrames.length === 0) return [];
  const total = duration > 0 ? duration : trimEnd > 0 ? trimEnd : 1;
  const startFrac = Math.max(0, Math.min(1, trimStart / total));
  const endFrac = Math.max(startFrac, Math.min(1, (trimEnd > trimStart ? trimEnd : total) / total));
  const count = Math.max(1, Math.min(12, outputCount));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const frac = startFrac + (endFrac - startFrac) * ((i + 0.5) / count);
    const idx = Math.min(assetFrames.length - 1, Math.max(0, Math.floor(frac * assetFrames.length)));
    out.push(assetFrames[idx]);
  }
  return out;
}

/**
 * Ripple Edit Tool (B): trims a clip's In or Out edge and automatically shifts all downstream
 * clips on the same track by the exact duration delta so gaps never open and clips never collide.
 */
export function rippleTrimClipEdge<T extends SimpleTimelineClip>(
  clips: T[],
  clipId: string,
  edge: "trimStart" | "trimEnd",
  nextTrimValue: number
): T[] {
  const target = clips.find(c => c.id === clipId);
  if (!target) return clips;
  const speed = Math.max(0.1, target.speed || 1);
  const oldLen = getClipSequenceLength(target);
  const maxDur = target.duration > 0 ? target.duration : Math.max(target.trimEnd, nextTrimValue + 10);

  let nextTrimStart = target.trimStart;
  let nextTrimEnd = target.trimEnd > target.trimStart ? target.trimEnd : maxDur;

  if (edge === "trimStart") {
    nextTrimStart = Number(Math.max(0, Math.min(nextTrimEnd - 0.15, nextTrimValue)).toFixed(2));
  } else {
    nextTrimEnd = Number(Math.max(nextTrimStart + 0.15, Math.min(maxDur, nextTrimValue)).toFixed(2));
  }

  const newLen = Math.max(0.1, (nextTrimEnd - nextTrimStart) / speed);
  const deltaSeq = newLen - oldLen;

  return clips.map(c => {
    if (c.id === clipId) {
      return { ...c, trimStart: nextTrimStart, trimEnd: nextTrimEnd };
    }
    if (c.trackId === target.trackId && c.startTime >= target.startTime + oldLen - 0.05) {
      return { ...c, startTime: Number(Math.max(0, c.startTime + deltaSeq).toFixed(3)) };
    }
    return c;
  });
}

/**
 * Rolling Edit Tool (N): moves the shared cut boundary between two adjacent clips on the same track
 * by deltaSec (in sequence seconds), extending one while shortening the other with zero duration drift.
 */
export function rollAdjacentEditPoint<T extends SimpleTimelineClip>(
  clips: T[],
  leftClipId: string,
  rightClipId: string,
  deltaSec: number
): T[] {
  const left = clips.find(c => c.id === leftClipId);
  const right = clips.find(c => c.id === rightClipId);
  if (!left || !right || left.trackId !== right.trackId) return clips;

  const leftSpeed = Math.max(0.1, left.speed || 1);
  const rightSpeed = Math.max(0.1, right.speed || 1);
  const leftMax = left.duration > 0 ? left.duration : left.trimEnd + 30;

  // Compute safe delta bounds so neither clip collapses below 0.15s or exceeds source media
  const maxGrowLeft = (leftMax - left.trimEnd) / leftSpeed;
  const maxShrinkLeft = (left.trimEnd - left.trimStart - 0.15) / leftSpeed;
  const maxGrowRight = right.trimStart / rightSpeed;
  const maxShrinkRight = (right.trimEnd - right.trimStart - 0.15) / rightSpeed;

  const clampedDelta = Math.max(
    -Math.min(maxShrinkLeft, maxGrowRight),
    Math.min(Math.min(maxGrowLeft, maxShrinkRight), deltaSec)
  );
  if (Math.abs(clampedDelta) < 0.005) return clips;

  const nextLeftEnd = Number(Math.min(leftMax, Math.max(left.trimStart + 0.15, left.trimEnd + clampedDelta * leftSpeed)).toFixed(2));
  const nextRightStart = Number(Math.max(0, Math.min(right.trimEnd - 0.15, right.trimStart + clampedDelta * rightSpeed)).toFixed(2));
  const nextRightPos = Number(Math.max(0, right.startTime + clampedDelta).toFixed(3));

  return clips.map(c => {
    if (c.id === leftClipId) return { ...c, trimEnd: nextLeftEnd };
    if (c.id === rightClipId) return { ...c, trimStart: nextRightStart, startTime: nextRightPos };
    return c;
  });
}

/**
 * Slip Tool (Y): slides a clip's [trimStart, trimEnd] source window by deltaSourceSec
 * while keeping its exact timeline startTime and duration completely locked.
 */
export function slipClipSource<T extends SimpleTimelineClip>(
  clip: T,
  deltaSourceSec: number
): T {
  const maxDur = clip.duration > 0 ? clip.duration : clip.trimEnd;
  const span = Math.max(0.1, (clip.trimEnd > clip.trimStart ? clip.trimEnd : maxDur) - clip.trimStart);
  if (maxDur <= span + 0.01) return clip;
  const nextStart = Math.max(0, Math.min(maxDur - span, clip.trimStart + deltaSourceSec));
  return {
    ...clip,
    trimStart: Number(nextStart.toFixed(2)),
    trimEnd: Number((nextStart + span).toFixed(2))
  };
}

/**
 * Rate Stretch Tool (R): adjusts a clip's playback speed (clamped 0.25x..4.0x)
 * so its timeline duration fits targetSequenceLengthSec cleanly.
 */
export function rateStretchClip<T extends SimpleTimelineClip>(
  clip: T,
  targetSequenceLengthSec: number
): T {
  const srcSpan = Math.max(0.15, (clip.trimEnd > clip.trimStart ? clip.trimEnd : clip.duration || 5) - clip.trimStart);
  const safeTarget = Math.max(0.2, targetSequenceLengthSec);
  const nextSpeed = Number(Math.max(0.25, Math.min(4, srcSpan / safeTarget)).toFixed(2));
  return { ...clip, speed: nextSpeed };
}

/**
 * Track Select Forward Tool (A): returns IDs of all clips starting at or after anchorStartTime
 * (optionally constrained to a single video track).
 */
export function selectTrackForward<T extends SimpleTimelineClip>(
  clips: T[],
  anchorStartTime: number,
  trackFilter?: "V1" | "V2" | "V3"
): string[] {
  return clips
    .filter(c => c.startTime >= anchorStartTime - 0.02 && (!trackFilter || c.trackId === trackFilter))
    .sort((a, b) => a.startTime - b.startTime)
    .map(c => c.id);
}

/**
 * Splits a specific clip at an exact sequence timestamp (used by the Razor Blade click tool).
 */
export function splitClipAtTimestamp<T extends SimpleTimelineClip & { name: string }>(
  clips: T[],
  clipId: string,
  sequenceSec: number,
  newClipId: string
): { clips: T[]; splitCreated: boolean } {
  const idx = clips.findIndex(c => c.id === clipId);
  if (idx === -1) return { clips, splitCreated: false };
  const c = clips[idx];
  const speed = Math.max(0.1, c.speed || 1);
  const len = getClipSequenceLength(c);
  if (sequenceSec <= c.startTime + 0.1 || sequenceSec >= c.startTime + len - 0.1) {
    return { clips, splitCreated: false };
  }
  const splitSrc = Number((c.trimStart + (sequenceSec - c.startTime) * speed).toFixed(2));
  const leftPart: T = { ...c, trimEnd: splitSrc };
  const rightPart: T = {
    ...c,
    id: newClipId,
    name: c.name.endsWith(" (B)") ? c.name : `${c.name} (B)`,
    startTime: Number(sequenceSec.toFixed(3)),
    trimStart: splitSrc
  };
  const next = [...clips.slice(0, idx), leftPart, rightPart, ...clips.slice(idx + 1)];
  return { clips: next, splitCreated: true };
}

/**
 * Splits all unlocked clips intersecting sequenceSec across V1, V2, and V3 simultaneously.
 */
export function splitAllClipsAtTimestamp<T extends SimpleTimelineClip & { name: string }>(
  clips: T[],
  sequenceSec: number,
  lockedTracks: Partial<Record<"V1" | "V2" | "V3", boolean>>,
  idFactory: () => string
): { clips: T[]; splitCount: number } {
  const next: T[] = [];
  let splitCount = 0;
  for (const c of clips) {
    const len = getClipSequenceLength(c);
    if (
      !lockedTracks[c.trackId] &&
      sequenceSec > c.startTime + 0.1 &&
      sequenceSec < c.startTime + len - 0.1
    ) {
      const speed = Math.max(0.1, c.speed || 1);
      const splitSrc = Number((c.trimStart + (sequenceSec - c.startTime) * speed).toFixed(2));
      next.push({ ...c, trimEnd: splitSrc });
      next.push({
        ...c,
        id: idFactory(),
        name: c.name.endsWith(" (B)") ? c.name : `${c.name} (B)`,
        startTime: Number(sequenceSec.toFixed(3)),
        trimStart: splitSrc
      });
      splitCount++;
    } else {
      next.push(c);
    }
  }
  return { clips: next, splitCount };
}

/**
 * Moves a multi-selected group of clips horizontally together while preserving relative timing
 * and clamping the earliest selected clip at 0.000s.
 */
export function moveSelectedClipsGroup<T extends SimpleTimelineClip>(
  clips: T[],
  selectedIds: string[],
  deltaSec: number,
  lockedTracks: Partial<Record<"V1" | "V2" | "V3", boolean>> = {}
): T[] {
  const idSet = new Set(selectedIds);
  const movable = clips.filter(c => idSet.has(c.id) && !lockedTracks[c.trackId]);
  if (movable.length === 0) return clips;
  const minStart = Math.min(...movable.map(c => c.startTime));
  const clampedDelta = Math.max(-minStart, deltaSec);
  return clips.map(c =>
    idSet.has(c.id) && !lockedTracks[c.trackId]
      ? { ...c, startTime: Number(Math.max(0, c.startTime + clampedDelta).toFixed(3)) }
      : c
  );
}

/**
 * Lift or Ripple-Extract a Work Area [rangeStart, rangeEnd] out of unlocked clips on V1..V3.
 */
export function extractWorkRange<T extends SimpleTimelineClip & { name: string }>(
  clips: T[],
  rangeStart: number,
  rangeEnd: number,
  ripple: boolean,
  idFactory: () => string
): T[] {
  const start = Math.max(0, Math.min(rangeStart, rangeEnd));
  const end = Math.max(start, Math.max(rangeStart, rangeEnd));
  const span = end - start;
  if (span < 0.08) return clips;

  const out: T[] = [];
  for (const c of clips) {
    const speed = Math.max(0.1, c.speed || 1);
    const len = getClipSequenceLength(c);
    const cEnd = c.startTime + len;

    // Completely before range
    if (cEnd <= start + 0.01) {
      out.push(c);
      continue;
    }
    // Completely after range
    if (c.startTime >= end - 0.01) {
      out.push(ripple ? { ...c, startTime: Number(Math.max(0, c.startTime - span).toFixed(3)) } : c);
      continue;
    }
    // Completely inside range -> remove
    if (c.startTime >= start - 0.01 && cEnd <= end + 0.01) {
      continue;
    }
    // Clip spans across the entire range -> split into left + right segments
    if (c.startTime < start && cEnd > end) {
      const leftTrimEnd = Number((c.trimStart + (start - c.startTime) * speed).toFixed(2));
      const rightTrimStart = Number((c.trimStart + (end - c.startTime) * speed).toFixed(2));
      out.push({ ...c, trimEnd: leftTrimEnd });
      out.push({
        ...c,
        id: idFactory(),
        name: `${c.name} (B)`,
        startTime: Number((ripple ? start : end).toFixed(3)),
        trimStart: rightTrimStart
      });
      continue;
    }
    // Overlaps left side of range -> trim end
    if (c.startTime < start && cEnd > start) {
      const leftTrimEnd = Number((c.trimStart + (start - c.startTime) * speed).toFixed(2));
      out.push({ ...c, trimEnd: Math.max(c.trimStart + 0.1, leftTrimEnd) });
      continue;
    }
    // Overlaps right side of range -> trim start
    if (c.startTime < end && cEnd > end) {
      const rightTrimStart = Number((c.trimStart + (end - c.startTime) * speed).toFixed(2));
      const nextTrimEnd = c.trimEnd > c.trimStart ? c.trimEnd : c.duration || 5;
      if (nextTrimEnd - rightTrimStart > 0.1) {
        out.push({
          ...c,
          startTime: Number((ripple ? start : end).toFixed(3)),
          trimStart: rightTrimStart
        });
      }
    }
  }
  return out;
}
