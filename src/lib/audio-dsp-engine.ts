/**
 * DRIX STUDIO — Professional Audio DSP & Mastering Engine
 * Pure TypeScript Web Audio + offline PCM signal processing utilities.
 */

import { analyzeStereoPcm } from "./audio-engine-pro";

export type WavBitDepth = 16 | 24 | 32;
export type ExportSampleRate = 44100 | 48000 | 96000;

export type FxModuleType =
  | "reverb"
  | "convolution"
  | "delay"
  | "echo"
  | "chorus"
  | "flanger"
  | "phaser"
  | "saturation"
  | "distortion"
  | "exciter"
  | "stereo_width"
  | "spatial_3d"
  | "spectral_orbit"
  | "vibrato"
  | "micro_pitch"
  | "tremolo"
  | "transient";

export type FxSlot = {
  id: string;
  type: FxModuleType;
  label: string;
  enabled: boolean;
  mix: number;       // 0..1
  param1: number;    // primary control (normalized 0..1 or unit-specific)
  param2: number;    // secondary control (0..1)
  param3?: number;   // tertiary control (e.g. 3D azimuth -180..180 or width 0..200)
  routingMode?: "serial" | "parallel";
  parallelMix?: number;
};

export type FxModulationRoute = {
  id: string;
  enabled: boolean;
  source: "lfo" | "envelope" | "audio";
  targetSlotId: string;
  targetParam: "mix" | "rate" | "depth" | "time" | "feedback";
  amount: number;
  rateHz: number;
  attackMs: number;
  decayMs: number;
  releaseMs: number;
};

export type EqBandConfig = {
  id: string;
  label: string;
  type: BiquadFilterType;
  freq: number;
  gain: number;
  q: number;
  enabled: boolean;
  slope?: 12 | 24 | 36;
};

/** Preserve older saved sessions while adding any EQ bands introduced by newer versions. */

/** RBJ cookbook biquad response used to draw the same cascaded EQ shape as the audio filters. */
function eqBiquadMagnitudeDb(band: EqBandConfig, frequencyHz: number, sampleRate = 48000): number {
  const f = Math.max(10, Math.min(sampleRate * 0.49, band.freq));
  const q = Math.max(0.3, Math.min(8, band.q || 0.707));
  const w = 2 * Math.PI * frequencyHz / sampleRate;
  const w0 = 2 * Math.PI * f / sampleRate;
  const cos = Math.cos(w0), sin = Math.sin(w0);
  const A = Math.pow(10, Math.max(-24, Math.min(24, band.gain)) / 40);
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (band.type === "peaking") {
    const alpha = sin / (2 * q);
    b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A;
    a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A;
  } else if (band.type === "lowpass" || band.type === "highpass") {
    const alpha = sin / (2 * Math.max(0.1, band.q || 0.707));
    if (band.type === "lowpass") {
      b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2;
    } else {
      b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2;
    }
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  } else {
    const shelfSlope = 1;
    const alpha = sin / 2 * Math.sqrt((A + 1 / A) * (1 / shelfSlope - 1) + 2);
    const beta = 2 * Math.sqrt(A) * alpha;
    if (band.type === "lowshelf") {
      b0 = A * ((A + 1) - (A - 1) * cos + beta);
      b1 = 2 * A * ((A - 1) - (A + 1) * cos);
      b2 = A * ((A + 1) - (A - 1) * cos - beta);
      a0 = (A + 1) + (A - 1) * cos + beta;
      a1 = -2 * ((A - 1) + (A + 1) * cos);
      a2 = (A + 1) + (A - 1) * cos - beta;
    } else {
      b0 = A * ((A + 1) + (A - 1) * cos + beta);
      b1 = -2 * A * ((A - 1) + (A + 1) * cos);
      b2 = A * ((A + 1) + (A - 1) * cos - beta);
      a0 = (A + 1) - (A - 1) * cos + beta;
      a1 = 2 * ((A - 1) - (A + 1) * cos);
      a2 = (A + 1) - (A - 1) * cos - beta;
    }
  }
  const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const numerator = Math.hypot(b0 + b1 * c1 + b2 * c2, -b1 * s1 - b2 * s2);
  const denominator = Math.hypot(a0 + a1 * c1 + a2 * c2, -a1 * s1 - a2 * s2);
  return 20 * Math.log10(Math.max(1e-9, numerator / Math.max(1e-9, denominator)));
}

/** Returns the summed logarithmic-frequency response path for the enabled EQ bands. */
export function buildEqResponsePath(
  bands: EqBandConfig[],
  bypass = false,
  soloBandId: string | null = null,
  width = 960,
  height = 250
): string {
  const active = bypass ? [] : bands.filter(b => b.enabled && (!soloBandId || b.id === soloBandId));
  const points = 192;
  const commands: string[] = [];
  for (let i = 0; i <= points; i++) {
    const xNorm = i / points;
    const frequency = 20 * Math.pow(1000, xNorm);
    let db = 0;
    for (const band of active) {
      const stageDb = eqBiquadMagnitudeDb(band, frequency);
      const stages = band.type === "highpass" || band.type === "lowpass"
        ? Math.max(1, Math.min(3, Math.round((band.slope ?? 12) / 12)))
        : 1;
      db += stageDb * stages;
    }
    const y = ((15 - Math.max(-15, Math.min(15, db))) / 30) * height;
    commands.push(`${i === 0 ? "M" : "L"} ${(xNorm * width).toFixed(2)} ${y.toFixed(2)}`);
  }
  return commands.join(" ");
}

export function normalizeEqBands(bands: EqBandConfig[]): EqBandConfig[] {
  const normalized = bands.map(band => ({ ...band }));
  for (const defaultBand of DEFAULT_EQ_BANDS) {
    if (!normalized.some(band => band.id === defaultBand.id)) normalized.push({ ...defaultBand });
  }
  return normalized;
}

export const DEFAULT_EQ_BANDS: EqBandConfig[] = [
  { id: "hpf", label: "HPF", type: "highpass", freq: 80, gain: 0, q: 0.71, enabled: false, slope: 12 },
  { id: "low_shelf", label: "Low Shelf", type: "lowshelf", freq: 140, gain: 0, q: 0.71, enabled: false },
  { id: "low_mid", label: "Low-Mid", type: "peaking", freq: 420, gain: 0, q: 1.2, enabled: false },
  { id: "presence", label: "Presence", type: "peaking", freq: 2800, gain: 0, q: 1.1, enabled: false },
  { id: "air", label: "High Shelf", type: "highshelf", freq: 10000, gain: 0, q: 0.71, enabled: false },
  { id: "high_mid", label: "High-Mid", type: "peaking", freq: 6500, gain: 0, q: 1.1, enabled: false },
  { id: "lpf", label: "LPF", type: "lowpass", freq: 18500, gain: 0, q: 0.71, enabled: false }
];

export const EQ_PRESETS: Record<string, { label: string; bands: EqBandConfig[] }> = {
  flat: {
    label: "Flat Neutral",
    bands: DEFAULT_EQ_BANDS.map(b => ({ ...b }))
  },
  podcast: {
    label: "Podcast Broadcast",
    bands: [
      { id: "hpf", label: "HPF", type: "highpass", freq: 85, gain: 0, q: 0.71, enabled: true },
      { id: "low_shelf", label: "Low Shelf", type: "lowshelf", freq: 135, gain: 2.2, q: 0.71, enabled: true },
      { id: "low_mid", label: "Low-Mid", type: "peaking", freq: 360, gain: -2.8, q: 1.4, enabled: true },
      { id: "presence", label: "Presence", type: "peaking", freq: 3200, gain: 2.6, q: 1.1, enabled: true },
      { id: "air", label: "High Shelf", type: "highshelf", freq: 10500, gain: 1.8, q: 0.71, enabled: true },
      { id: "high_mid", label: "High-Mid", type: "peaking", freq: 6500, gain: 0, q: 1.1, enabled: false },
      { id: "lpf", label: "LPF", type: "lowpass", freq: 18000, gain: 0, q: 0.71, enabled: false }
    ]
  },
  interview: {
    label: "Interview Clarity",
    bands: [
      { id: "hpf", label: "HPF", type: "highpass", freq: 100, gain: 0, q: 0.71, enabled: true },
      { id: "low_shelf", label: "Low Shelf", type: "lowshelf", freq: 150, gain: -1.0, q: 0.71, enabled: true },
      { id: "low_mid", label: "Low-Mid", type: "peaking", freq: 450, gain: -3.2, q: 1.5, enabled: true },
      { id: "presence", label: "Presence", type: "peaking", freq: 2600, gain: 3.4, q: 1.0, enabled: true },
      { id: "air", label: "High Shelf", type: "highshelf", freq: 9500, gain: 1.5, q: 0.71, enabled: true },
      { id: "high_mid", label: "High-Mid", type: "peaking", freq: 6500, gain: 0, q: 1.1, enabled: false },
      { id: "lpf", label: "LPF", type: "lowpass", freq: 16500, gain: 0, q: 0.71, enabled: true }
    ]
  },
  narration: {
    label: "Cinema Narration",
    bands: [
      { id: "hpf", label: "HPF", type: "highpass", freq: 65, gain: 0, q: 0.71, enabled: true },
      { id: "low_shelf", label: "Low Shelf", type: "lowshelf", freq: 120, gain: 3.0, q: 0.71, enabled: true },
      { id: "low_mid", label: "Low-Mid", type: "peaking", freq: 310, gain: -1.8, q: 1.3, enabled: true },
      { id: "presence", label: "Presence", type: "peaking", freq: 2400, gain: 1.8, q: 1.0, enabled: true },
      { id: "air", label: "High Shelf", type: "highshelf", freq: 11500, gain: 2.4, q: 0.71, enabled: true },
      { id: "high_mid", label: "High-Mid", type: "peaking", freq: 6500, gain: 0, q: 1.1, enabled: false },
      { id: "lpf", label: "LPF", type: "lowpass", freq: 19000, gain: 0, q: 0.71, enabled: false }
    ]
  },
  vocal_lead: {
    label: "Singing Lead Vocal",
    bands: [
      { id: "hpf", label: "HPF", type: "highpass", freq: 95, gain: 0, q: 0.71, enabled: true },
      { id: "low_shelf", label: "Low Shelf", type: "lowshelf", freq: 160, gain: -1.2, q: 0.71, enabled: true },
      { id: "low_mid", label: "Low-Mid", type: "peaking", freq: 480, gain: -2.5, q: 1.6, enabled: true },
      { id: "presence", label: "Presence", type: "peaking", freq: 3800, gain: 3.5, q: 1.2, enabled: true },
      { id: "air", label: "High Shelf", type: "highshelf", freq: 12000, gain: 3.8, q: 0.71, enabled: true },
      { id: "high_mid", label: "High-Mid", type: "peaking", freq: 6500, gain: 0, q: 1.1, enabled: false },
      { id: "lpf", label: "LPF", type: "lowpass", freq: 19500, gain: 0, q: 0.71, enabled: false }
    ]
  },
  music_master: {
    label: "Music Production Master",
    bands: [
      { id: "hpf", label: "HPF", type: "highpass", freq: 32, gain: 0, q: 0.71, enabled: true },
      { id: "low_shelf", label: "Low Shelf", type: "lowshelf", freq: 90, gain: 2.0, q: 0.71, enabled: true },
      { id: "low_mid", label: "Low-Mid", type: "peaking", freq: 320, gain: -1.2, q: 1.1, enabled: true },
      { id: "presence", label: "Presence", type: "peaking", freq: 3000, gain: 1.4, q: 0.9, enabled: true },
      { id: "air", label: "High Shelf", type: "highshelf", freq: 11000, gain: 2.2, q: 0.71, enabled: true },
      { id: "high_mid", label: "High-Mid", type: "peaking", freq: 6500, gain: 0, q: 1.1, enabled: false },
      { id: "lpf", label: "LPF", type: "lowpass", freq: 20000, gain: 0, q: 0.71, enabled: false }
    ]
  }
};

export const DEFAULT_FX_RACK: FxSlot[] = [
  { id: "fx-sat", type: "saturation", label: "Analog Saturation", enabled: false, mix: 0.35, param1: 0.3, param2: 0.5 },
  { id: "fx-exc", type: "exciter", label: "Harmonic Exciter", enabled: false, mix: 0.3, param1: 0.45, param2: 0.6 },
  { id: "fx-chorus", type: "chorus", label: "Stereo Chorus", enabled: false, mix: 0.25, param1: 0.35, param2: 0.4 },
  { id: "fx-flanger", type: "flanger", label: "Jet Flanger", enabled: false, mix: 0.25, param1: 0.25, param2: 0.45 },
  { id: "fx-phaser", type: "phaser", label: "4-Stage Phaser", enabled: false, mix: 0.3, param1: 0.3, param2: 0.5 },
  { id: "fx-trem", type: "tremolo", label: "Optical Tremolo", enabled: false, mix: 0.35, param1: 0.4, param2: 0.5 },
  { id: "fx-width", type: "stereo_width", label: "Stereo Imager", enabled: false, mix: 1, param1: 0.5, param2: 0.5, param3: 100 },
  { id: "fx-spatial", type: "spatial_3d", label: "3D Sound Direction", enabled: false, mix: 1, param1: 0.5, param2: 0.5, param3: 0 },
  { id: "fx-orbit", type: "spectral_orbit", label: "Spectral Orbit Engine", enabled: false, mix: 0.35, param1: 0.28, param2: 0.55, param3: 110 },
  { id: "fx-vibrato", type: "vibrato", label: "Pitch Motion Vibrato", enabled: false, mix: 0.2, param1: 0.25, param2: 0.3 },
  { id: "fx-micro-pitch", type: "micro_pitch", label: "Micro Pitch Dimension", enabled: false, mix: 0.22, param1: 0.3, param2: 0.35 },
  { id: "fx-transient", type: "transient", label: "Intelligent Transient Designer", enabled: false, mix: 1, param1: 0.625, param2: 0.5 },
  { id: "fx-delay", type: "delay", label: "Studio Delay / Echo", enabled: false, mix: 0.22, param1: 0.32, param2: 0.38 },
  { id: "fx-reverb", type: "reverb", label: "Convolution Reverb", enabled: false, mix: 0.2, param1: 0.45, param2: 0.5 }
];

/**
 * Generates a realistic stereo exponential decay impulse response for convolution reverb.
 */
export function buildImpulseResponse(
  ctx: BaseAudioContext,
  durationSec = 1.8,
  decay = 2.6,
  damping = 0.4
): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sr * Math.max(0.2, Math.min(6, durationSec))));
  const impulse = ctx.createBuffer(2, length, sr);
  let seed = 0x4d524958; // Identical room response on replay and bounce.
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    const dampCoeff = Math.max(0.05, Math.min(0.95, 1 - damping * 0.8));
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const white = seed / 2147483648 - 1;
      lp = lp + dampCoeff * (white - lp);
      data[i] = lp * env;
    }
  }
  return impulse;
}

/**
 * Generates an asymmetric tube/tape soft-clipping transfer curve for WaveShaperNode.
 */
export function buildSaturationCurve(drive: number, hardClip = false): Float32Array<ArrayBuffer> {
  const n = 2048;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const k = 1 + Math.max(0, Math.min(1, drive)) * (hardClip ? 48 : 18);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    if (hardClip) {
      curve[i] = Math.max(-0.92, Math.min(0.92, Math.tanh(x * k * 0.6)));
    } else {
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
  }
  return curve;
}

/**
 * Computes approximate K-weighted LUFS, True-Peak dBFS, and Stereo Phase Correlation (-1..+1).
 */
export function measureAudioMetrics(
  left: Float32Array,
  right?: Float32Array,
  sampleRate = 48000
): {
  lufs: number; peakDb: number; truePeakDb: number; momentaryLufs: number;
  shortTermLufs: number; rmsDb: number; phaseCorrelation: number; clipping: boolean;
} {
  const r = right && right.length === left.length ? right : left;
  const result = analyzeStereoPcm(left, r, sampleRate);
  return {
    lufs: result.lufs, peakDb: result.samplePeakDb, truePeakDb: result.truePeakDb,
    momentaryLufs: result.momentaryLufs, shortTermLufs: result.shortTermLufs,
    rmsDb: result.rmsDb, phaseCorrelation: result.phaseCorrelation, clipping: result.clipping
  };
}

export function measureStereoMeter(
  left: Float32Array,
  right: Float32Array
): { leftPeak: number; rightPeak: number; leftRms: number; rightRms: number } {
  const length = Math.min(left.length, right.length);
  if (length === 0) return { leftPeak: 0, rightPeak: 0, leftRms: 0, rightRms: 0 };
  let leftPeak = 0;
  let rightPeak = 0;
  let leftSum = 0;
  let rightSum = 0;
  for (let i = 0; i < length; i++) {
    const l = Number.isFinite(left[i]) ? left[i] : 0;
    const r = Number.isFinite(right[i]) ? right[i] : 0;
    leftPeak = Math.max(leftPeak, Math.abs(l));
    rightPeak = Math.max(rightPeak, Math.abs(r));
    leftSum += l * l;
    rightSum += r * r;
  }
  return {
    leftPeak: Math.min(1, leftPeak),
    rightPeak: Math.min(1, rightPeak),
    leftRms: Math.min(1, Math.sqrt(leftSum / length)),
    rightRms: Math.min(1, Math.sqrt(rightSum / length))
  };
}

/**
 * Encodes planar float PCM channels into 16-bit PCM, 24-bit PCM, or 32-bit IEEE Float WAV.
 */
export function encodeWavWithFormat(
  channels: Float32Array[],
  sampleRate: number,
  bitDepth: WavBitDepth = 24
): ArrayBuffer {
  const numChannels = Math.max(1, channels.length);
  const length = channels[0]?.length ?? 0;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataBytes = length * blockAlign;
  const audioFormat = bitDepth === 32 ? 3 : 1; // 3 = IEEE Float, 1 = PCM

  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, audioFormat, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = channels[ch]?.[i] ?? 0;
      // Float WAV carries headroom above 0 dBFS for subsequent mastering.
      const s = !Number.isFinite(sample) ? 0 : bitDepth === 32 ? sample : Math.max(-1, Math.min(1, sample));
      if (bitDepth === 16) {
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      } else if (bitDepth === 24) {
        const val = Math.round(s < 0 ? s * 0x800000 : s * 0x7fffff);
        view.setUint8(offset, val & 0xff);
        view.setUint8(offset + 1, (val >> 8) & 0xff);
        view.setUint8(offset + 2, (val >> 16) & 0xff);
        offset += 3;
      } else {
        view.setFloat32(offset, s, true);
        offset += 4;
      }
    }
  }

  return buffer;
}

export type PitchMotionSettings = {
  rateHz: number;
  depthSeconds: number;
  baseDelaySeconds: number;
  mix: number;
};

export function getPitchMotionSettings(slot: FxSlot): PitchMotionSettings {
  const rate = Math.max(0, Math.min(1, slot.param1));
  const depth = Math.max(0, Math.min(1, slot.param2));
  const isMicroPitch = slot.type === "micro_pitch";
  const depthSeconds = isMicroPitch ? 0.002 + depth * 0.014 : 0.001 + depth * 0.009;
  return {
    rateHz: isMicroPitch ? 0.08 + rate * 0.92 : 0.2 + rate * 7.8,
    depthSeconds,
    baseDelaySeconds: depthSeconds + (isMicroPitch ? 0.022 : 0.014),
    mix: Math.max(0, Math.min(1, slot.mix))
  };
}

/**
 * Connects a chain of enabled FX modules between inputNode and outputNode on any BaseAudioContext
 * (works identically for live AudioContext playback AND OfflineAudioContext WAV mastering!).
 */
export function buildFxChain(
  ctx: BaseAudioContext,
  input: AudioNode,
  slots: FxSlot[],
  startTime = 0,
  modulationRoutes: FxModulationRoute[] = [],
  transientWorkletReady = false
): AudioNode {
  let current: AudioNode = input;
  const modulationTargets = new Map<string, AudioParam>();

  for (const slot of slots) {
    if (!slot.enabled) continue;
    const chainInput = current;
    let slotMixTarget: AudioParam | undefined;
    let slotRateTarget: AudioParam | undefined;
    let slotDepthTarget: AudioParam | undefined;
    let slotTimeTarget: AudioParam | undefined;
    let slotFeedbackTarget: AudioParam | undefined;

    if (slot.type === "saturation" || slot.type === "distortion") {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      const sum = ctx.createGain();
      slotMixTarget = wet.gain;
      shaper.curve = buildSaturationCurve(slot.param1, slot.type === "distortion");
      shaper.oversample = "2x";
      dry.gain.value = 1 - slot.mix * 0.65;
      wet.gain.value = slot.mix * 0.85;
      current.connect(dry);
      current.connect(shaper);
      shaper.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    } else if (slot.type === "exciter") {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 2800 + slot.param2 * 4500;
      const shaper = ctx.createWaveShaper();
      shaper.curve = buildSaturationCurve(slot.param1 * 0.7, false);
      const sum = ctx.createGain();
      slotMixTarget = wet.gain;
      dry.gain.value = 1;
      wet.gain.value = slot.mix * 0.65;
      current.connect(dry);
      current.connect(hp);
      hp.connect(shaper);
      shaper.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    } else if (slot.type === "chorus" || slot.type === "flanger") {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const delay = ctx.createDelay(0.1);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const fb = ctx.createGain();
      const sum = ctx.createGain();
      slotMixTarget = wet.gain;
      slotRateTarget = lfo.frequency;
      slotDepthTarget = lfoGain.gain;

      const isFlanger = slot.type === "flanger";
      delay.delayTime.value = isFlanger ? 0.004 : 0.018;
      lfo.frequency.value = isFlanger ? 0.2 + slot.param1 * 2.5 : 0.4 + slot.param1 * 3.5;
      lfoGain.gain.value = isFlanger ? 0.0025 * slot.param2 : 0.006 * slot.param2;
      fb.gain.value = isFlanger ? Math.min(0.75, slot.param2 * 0.65) : 0.15;

      lfo.connect(lfoGain);
      lfoGain.connect(delay.delayTime);
      lfo.start(startTime);

      dry.gain.value = 1 - slot.mix * 0.4;
      wet.gain.value = slot.mix;

      current.connect(dry);
      current.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    } else if (slot.type === "phaser") {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const sum = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      slotMixTarget = wet.gain;
      slotRateTarget = lfo.frequency;
      slotDepthTarget = lfoGain.gain;
      lfo.frequency.value = 0.2 + slot.param1 * 3.0;
      lfoGain.gain.value = 400 + slot.param2 * 1400;
      lfo.start(startTime);

      let stage: AudioNode = current;
      const freqs = [380, 760, 1400, 2600];
      lfo.connect(lfoGain);
      for (const f of freqs) {
        const ap = ctx.createBiquadFilter();
        ap.type = "allpass";
        ap.frequency.value = f;
        ap.Q.value = 1.6;
        lfoGain.connect(ap.frequency);
        stage.connect(ap);
        stage = ap;
      }
      dry.gain.value = 1 - slot.mix * 0.4;
      wet.gain.value = slot.mix * 0.9;
      current.connect(dry);
      stage.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    } else if (slot.type === "vibrato") {
      // Pitch Motion Vibrato: modulated delay creates continuous, controllable pitch movement.
      const settings = getPitchMotionSettings(slot);
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const delay = ctx.createDelay(0.06);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      const sum = ctx.createGain();
      slotMixTarget = wet.gain;
      slotRateTarget = lfo.frequency;
      slotDepthTarget = depth.gain;
      slotTimeTarget = delay.delayTime;
      dry.gain.value = 1 - settings.mix;
      wet.gain.value = settings.mix;
      delay.delayTime.value = settings.baseDelaySeconds;
      lfo.type = "sine";
      lfo.frequency.value = settings.rateHz;
      depth.gain.value = settings.depthSeconds;
      lfo.connect(depth);
      depth.connect(delay.delayTime);
      lfo.start(startTime);
      current.connect(dry);
      current.connect(delay);
      delay.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    } else if (slot.type === "micro_pitch") {
      // Micro Pitch Dimension: two counter-modulated delay voices create a stereo detuned halo.
      const settings = getPitchMotionSettings(slot);
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const sum = ctx.createGain();
      const leftDelay = ctx.createDelay(0.08);
      const rightDelay = ctx.createDelay(0.08);
      const leftLfo = ctx.createOscillator();
      const rightLfo = ctx.createOscillator();
      const leftDepth = ctx.createGain();
      const rightDepth = ctx.createGain();
      const leftPan = ctx.createStereoPanner();
      const rightPan = ctx.createStereoPanner();
      const leftVoice = ctx.createGain();
      const rightVoice = ctx.createGain();
      slotMixTarget = leftVoice.gain;
      slotRateTarget = leftLfo.frequency;
      slotDepthTarget = leftDepth.gain;
      slotTimeTarget = leftDelay.delayTime;
      dry.gain.value = 1 - settings.mix * 0.65;
      wet.gain.value = 1;
      leftVoice.gain.value = settings.mix * 0.5;
      rightVoice.gain.value = settings.mix * 0.5;
      leftDelay.delayTime.value = settings.baseDelaySeconds;
      rightDelay.delayTime.value = settings.baseDelaySeconds;
      leftLfo.type = "sine";
      rightLfo.type = "sine";
      leftLfo.frequency.value = settings.rateHz;
      rightLfo.frequency.value = settings.rateHz * 1.013;
      leftDepth.gain.value = settings.depthSeconds;
      rightDepth.gain.value = -settings.depthSeconds;
      leftPan.pan.value = -0.82;
      rightPan.pan.value = 0.82;
      leftLfo.connect(leftDepth);
      rightLfo.connect(rightDepth);
      leftDepth.connect(leftDelay.delayTime);
      rightDepth.connect(rightDelay.delayTime);
      leftLfo.start(startTime);
      rightLfo.start(startTime);
      current.connect(dry);
      current.connect(leftDelay);
      current.connect(rightDelay);
      leftDelay.connect(leftPan);
      rightDelay.connect(rightPan);
      leftPan.connect(leftVoice);
      rightPan.connect(rightVoice);
      leftVoice.connect(wet);
      rightVoice.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    } else if (slot.type === "tremolo") {
      const modGain = ctx.createGain();
      const lfo = ctx.createOscillator();
      const depthGain = ctx.createGain();
      const depth = Math.max(0, Math.min(0.85, slot.mix * slot.param2));
      slotMixTarget = modGain.gain;
      slotRateTarget = lfo.frequency;
      slotDepthTarget = depthGain.gain;
      modGain.gain.value = 1 - depth * 0.5;
      lfo.frequency.value = 1 + slot.param1 * 11;
      depthGain.gain.value = depth * 0.5;
      lfo.connect(depthGain);
      depthGain.connect(modGain.gain);
      lfo.start(startTime);
      current.connect(modGain);
      current = modGain;
    } else if (slot.type === "stereo_width") {
      // Mid-Side Stereo Width Processor (0% = Mono, 100% = Normal, 200% = Wide)
      const targetWidth = Math.max(0, Math.min(2, (slot.param3 ?? 100) / 100));
      const width = 1 + (targetWidth - 1) * Math.max(0, Math.min(1, slot.mix));
      if (Math.abs(width - 1) > 0.02) {
        const splitter = ctx.createChannelSplitter(2);
        const merger = ctx.createChannelMerger(2);
        const midGainL = ctx.createGain();
        const midGainR = ctx.createGain();
        const sideGainPos = ctx.createGain();
        const sideGainNeg = ctx.createGain();
        midGainL.gain.value = 0.5 * (1 + width);
        midGainR.gain.value = 0.5 * (1 + width);
        sideGainPos.gain.value = 0.5 * (1 - width);
        sideGainNeg.gain.value = 0.5 * (1 - width);

        current.connect(splitter);
        splitter.connect(midGainL, 0);
        splitter.connect(sideGainNeg, 1);
        splitter.connect(midGainR, 1);
        splitter.connect(sideGainPos, 0);

        midGainL.connect(merger, 0, 0);
        sideGainNeg.connect(merger, 0, 0);
        midGainR.connect(merger, 0, 1);
        sideGainPos.connect(merger, 0, 1);
        current = merger;
      }
    } else if (slot.type === "spectral_orbit") {
      // DRIX Spectral Orbit: low/mid/high bands travel on independent HRTF paths.
      // This is not a conventional stereo widener: each band has its own orbit,
      // phase offset, distance and modulation rate.
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const sum = ctx.createGain();
      slotMixTarget = wet.gain;
      dry.gain.value = 1 - slot.mix * 0.55;
      wet.gain.value = slot.mix;
      current.connect(dry);
      const bands = [
        { type: "lowpass" as BiquadFilterType, freq: 240, rate: 0.11, phase: 0, radius: 1.8 },
        { type: "bandpass" as BiquadFilterType, freq: 1500, rate: 0.17, phase: 2.1, radius: 2.8 },
        { type: "highpass" as BiquadFilterType, freq: 5200, rate: 0.23, phase: 4.2, radius: 3.8 }
      ];
      for (const band of bands) {
        const filter = ctx.createBiquadFilter();
        filter.type = band.type;
        filter.frequency.value = band.freq;
        filter.Q.value = band.type === "bandpass" ? 0.8 : 0.707;
        const panner = ctx.createPanner();
        panner.panningModel = "HRTF";
        panner.distanceModel = "inverse";
        panner.refDistance = 1;
        panner.maxDistance = 12;
        panner.rolloffFactor = 0.25 + slot.param2 * 0.7;
        const orbitRate = band.rate * (0.35 + slot.param1 * 3.2);
        const orbitDepth = (0.25 + slot.param2 * 3.2) * Math.max(0.1, (slot.param3 ?? 110) / 110);
        const xLfo = ctx.createOscillator();
        const zLfo = ctx.createOscillator();
        const xDepth = ctx.createGain();
        const zDepth = ctx.createGain();
        const xBias = ctx.createConstantSource();
        const zBias = ctx.createConstantSource();
        xLfo.type = "sine"; zLfo.type = "sine";
        xLfo.frequency.value = orbitRate;
        zLfo.frequency.value = orbitRate * 0.73;
        slotRateTarget = xLfo.frequency;
        slotDepthTarget = xDepth.gain;
        xDepth.gain.value = orbitDepth;
        zDepth.gain.value = orbitDepth * 0.55;
        xBias.offset.value = Math.sin(band.phase) * band.radius;
        zBias.offset.value = -Math.cos(band.phase) * band.radius;
        xLfo.connect(xDepth); xDepth.connect(panner.positionX); xBias.connect(panner.positionX);
        zLfo.connect(zDepth); zDepth.connect(panner.positionZ); zBias.connect(panner.positionZ);
        xLfo.start(startTime); zLfo.start(startTime); xBias.start(startTime); zBias.start(startTime);
        current.connect(filter); filter.connect(panner); panner.connect(wet);
      }
      dry.connect(sum); wet.connect(sum);
      current = sum;
    } else if (slot.type === "spatial_3d") {
      // HRTF 3D direction with a real dry/wet blend.
      if (typeof ctx.createPanner === "function") {
        const dry = ctx.createGain();
        const wet = ctx.createGain();
        const sum = ctx.createGain();
        const panner = ctx.createPanner();
        slotMixTarget = wet.gain;
        panner.panningModel = "HRTF";
        panner.distanceModel = "inverse";
        const azRad = ((slot.param3 ?? 0) * Math.PI) / 180;
        const radius = 1 + slot.param2 * 4;
        const elev = (slot.param1 - 0.5) * 2.5;
        panner.positionX.value = Math.sin(azRad) * radius;
        panner.positionY.value = elev;
        panner.positionZ.value = -Math.cos(azRad) * radius;
        const mix = Math.max(0, Math.min(1, slot.mix));
        dry.gain.value = 1 - mix;
        wet.gain.value = mix;
        current.connect(dry);
        current.connect(panner);
        panner.connect(wet);
        dry.connect(sum);
        wet.connect(sum);
        current = sum;
      }
    } else if (slot.type === "transient" && transientWorkletReady && typeof AudioWorkletNode !== "undefined") {
      const processor = new AudioWorkletNode(ctx as AudioContext, "drix-live-dsp", {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: {
          transient: {
            enabled: true,
            attackDb: (slot.param1 * 24) - 12,
            sustainDb: (slot.param2 * 24) - 12,
            attackMs: 2,
            releaseMs: 120,
            mix: Math.max(0, Math.min(1, slot.mix)),
            parallelMix: slot.routingMode === "parallel"
              ? Math.max(0, Math.min(1, slot.parallelMix ?? 0.5))
              : 1
          }
        }
      });
      current.connect(processor);
      current = processor;
    } else if (slot.type === "delay" || slot.type === "echo") {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const delay = ctx.createDelay(2.0);
      const fb = ctx.createGain();
      const tone = ctx.createBiquadFilter();
      const sum = ctx.createGain();
      slotMixTarget = wet.gain;
      slotTimeTarget = delay.delayTime;
      slotFeedbackTarget = fb.gain;

      delay.delayTime.value = Math.max(0.04, 0.05 + slot.param1 * 0.75);
      fb.gain.value = Math.min(0.82, slot.param2 * 0.75);
      tone.type = "lowpass";
      tone.frequency.value = 5500;

      dry.gain.value = 1;
      wet.gain.value = slot.mix;

      current.connect(dry);
      current.connect(delay);
      delay.connect(tone);
      tone.connect(fb);
      fb.connect(delay);
      tone.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    } else if (slot.type === "reverb" || slot.type === "convolution") {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const conv = ctx.createConvolver();
      const sum = ctx.createGain();
      slotMixTarget = wet.gain;
      conv.buffer = buildImpulseResponse(ctx, 0.6 + slot.param1 * 3.4, 2.2, slot.param2);
      dry.gain.value = 1 - slot.mix * 0.35;
      wet.gain.value = slot.mix * 0.95;
      current.connect(dry);
      current.connect(conv);
      conv.connect(wet);
      dry.connect(sum);
      wet.connect(sum);
      current = sum;
    }
    if (slot.routingMode === "parallel" && current !== chainInput) {
      const blend = ctx.createGain();
      const dryBranch = ctx.createGain();
      const processedBranch = ctx.createGain();
      const parallelMix = Math.max(0, Math.min(1, slot.parallelMix ?? 0.5));
      dryBranch.gain.value = 1 - parallelMix;
      processedBranch.gain.value = parallelMix;
      chainInput.connect(dryBranch);
      current.connect(processedBranch);
      dryBranch.connect(blend);
      processedBranch.connect(blend);
      current = blend;
    }
    if (slotMixTarget) modulationTargets.set(`${slot.id}:mix`, slotMixTarget);
    if (slotRateTarget) modulationTargets.set(`${slot.id}:rate`, slotRateTarget);
    if (slotDepthTarget) modulationTargets.set(`${slot.id}:depth`, slotDepthTarget);
    if (slotTimeTarget) modulationTargets.set(`${slot.id}:time`, slotTimeTarget);
    if (slotFeedbackTarget) modulationTargets.set(`${slot.id}:feedback`, slotFeedbackTarget);
  }

  for (const route of modulationRoutes) {
    if (!route.enabled) continue;
    const target = modulationTargets.get(`${route.targetSlotId}:${route.targetParam}`);
    if (!target) continue;
    const depth = ctx.createGain();
    const routeScale = route.targetParam === "rate" ? 0.25 : route.targetParam === "time" ? 0.005 : route.targetParam === "depth" ? 0.0015 : route.targetParam === "feedback" ? 0.1 : 0.08;
    depth.gain.value = Math.max(0, Math.min(1, route.amount)) * routeScale;
    if (route.source === "lfo") {
      const oscillator = ctx.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = Math.max(0.05, Math.min(20, route.rateHz));
      oscillator.connect(depth);
      depth.connect(target);
      oscillator.start(startTime);
    } else if (route.source === "envelope") {
      const envelope = ctx.createConstantSource();
      const attackEnd = startTime + Math.max(0.1, route.attackMs) / 1000;
      const decayEnd = attackEnd + Math.max(0.1, route.decayMs) / 1000;
      envelope.offset.setValueAtTime(0, startTime);
      envelope.offset.linearRampToValueAtTime(1, attackEnd);
      envelope.offset.setTargetAtTime(0, decayEnd, Math.max(0.005, route.releaseMs / 1000));
      envelope.connect(depth);
      depth.connect(target);
      envelope.start(startTime);
    } else {
      input.connect(depth);
      depth.connect(target);
    }
  }

  return current;
}
