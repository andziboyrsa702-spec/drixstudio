/**
 * DRIX STUDIO — Pro DSP analysis and offline processing primitives.
 * Deterministic PCM helpers shared by metering, mastering and render pipelines.
 */

export type StereoPcm = { left: Float32Array; right: Float32Array; sampleRate: number };
export type LoudnessResult = { integratedLufs: number; momentaryLufs: number; shortTermLufs: number; gatedBlocks: number };
export type ProAudioMetrics = {
  lufs: number; momentaryLufs: number; shortTermLufs: number;
  samplePeakDb: number; truePeakDb: number; rmsDb: number;
  phaseCorrelation: number; clipping: boolean;
};

const EPS = 1e-12;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const db = (v: number) => 20 * Math.log10(Math.max(EPS, v));
const amp = (v: number) => Math.pow(10, v / 20);

type BiquadCoefficients = { b0: number; b1: number; b2: number; a1: number; a2: number };
function biquadCoefficients(type: "highpass" | "lowpass" | "bandpass" | "highshelf" | "peaking", sampleRate: number, frequency: number, q: number, gainDb = 0): BiquadCoefficients {
  const f = clamp(frequency, 10, sampleRate * 0.475);
  const w = 2 * Math.PI * f / sampleRate;
  const c = Math.cos(w), s = Math.sin(w), alpha = s / (2 * Math.max(0.05, q));
  const A = Math.pow(10, gainDb / 40);
  let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
  if (type === "highpass") {
    b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0;
    a0 = 1 + alpha; a1 = -2 * c; a2 = 1 - alpha;
  } else if (type === "lowpass") {
    b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0;
    a0 = 1 + alpha; a1 = -2 * c; a2 = 1 - alpha;
  } else if (type === "bandpass") {
    b0 = alpha; b1 = 0; b2 = -alpha;
    a0 = 1 + alpha; a1 = -2 * c; a2 = 1 - alpha;
  } else if (type === "highshelf") {
    const beta = 2 * Math.sqrt(A) * alpha;
    b0 = A * ((A + 1) + (A - 1) * c + beta);
    b1 = -2 * A * ((A - 1) + (A + 1) * c);
    b2 = A * ((A + 1) + (A - 1) * c - beta);
    a0 = (A + 1) - (A - 1) * c + beta;
    a1 = 2 * ((A - 1) - (A + 1) * c);
    a2 = (A + 1) - (A - 1) * c - beta;
  } else {
    b0 = 1 + alpha * A; b1 = -2 * c; b2 = 1 - alpha * A;
    a0 = 1 + alpha / A; a1 = -2 * c; a2 = 1 - alpha / A;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

export function runBiquad(input: Float32Array, coefficients: BiquadCoefficients): Float32Array {
  const output = new Float32Array(input.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const { b0, b1, b2, a1, a2 } = coefficients;
  for (let i = 0; i < input.length; i++) {
    const x = Number.isFinite(input[i]) ? input[i] : 0;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    output[i] = Number.isFinite(y) ? y : 0;
    x2 = x1; x1 = x; y2 = y1; y1 = output[i];
  }
  return output;
}

function kWeight(channel: Float32Array, sampleRate: number): Float32Array {
  // ITU-R BS.1770 K-weighting: +4 dB high shelf near 1.68 kHz followed by 38 Hz RLB high-pass.
  const shelf = runBiquad(channel, biquadCoefficients("highshelf", sampleRate, 1681.974, 0.7072, 3.9998));
  const hp = biquadCoefficients("highpass", sampleRate, 38.135, 0.5003);
  return runBiquad(shelf, hp);
}

function blockEnergy(left: Float32Array, right: Float32Array, start: number, size: number): number {
  let sum = 0;
  const end = Math.min(left.length, start + size);
  for (let i = start; i < end; i++) sum += left[i] * left[i] + right[i] * right[i];
  return sum / Math.max(1, end - start);
}
function energyToLufs(energy: number): number { return energy > EPS ? -0.691 + 10 * Math.log10(energy) : -Infinity; }

export function measureIntegratedLufs(left: Float32Array, right: Float32Array, sampleRate: number): LoudnessResult {
  const length = Math.min(left.length, right.length);
  if (!length || sampleRate <= 0) return { integratedLufs: -70, momentaryLufs: -70, shortTermLufs: -70, gatedBlocks: 0 };
  const l = kWeight(left.subarray(0, length), sampleRate);
  const r = kWeight(right.subarray(0, length), sampleRate);
  const blockSize = Math.max(1, Math.round(sampleRate * 0.4));
  const hop = Math.max(1, Math.round(blockSize * 0.25));
  const energies: number[] = [];
  for (let start = 0; start + blockSize <= length; start += hop) energies.push(blockEnergy(l, r, start, blockSize));
  if (!energies.length) energies.push(blockEnergy(l, r, 0, length));
  const absoluteGate = Math.pow(10, (-70 + 0.691) / 10);
  const absolute = energies.filter(e => e >= absoluteGate);
  if (!absolute.length) return { integratedLufs: -70, momentaryLufs: -70, shortTermLufs: -70, gatedBlocks: 0 };
  const preliminary = absolute.reduce((a, b) => a + b, 0) / absolute.length;
  const relativeGate = preliminary * 0.1; // -10 LU relative gate
  const gated = absolute.filter(e => e >= relativeGate);
  const integrated = gated.length ? gated.reduce((a, b) => a + b, 0) / gated.length : 0;
  const momentarySize = Math.min(length, Math.max(1, Math.round(sampleRate * 0.4)));
  const shortSize = Math.min(length, Math.max(1, Math.round(sampleRate * 3)));
  return {
    integratedLufs: clamp(energyToLufs(integrated), -70, 0),
    momentaryLufs: clamp(energyToLufs(blockEnergy(l, r, Math.max(0, length - momentarySize), momentarySize)), -70, 0),
    shortTermLufs: clamp(energyToLufs(blockEnergy(l, r, Math.max(0, length - shortSize), shortSize)), -70, 0),
    gatedBlocks: gated.length
  };
}

/** Four-times cubic interpolation catches inter-sample overs that sample-peak meters miss. */
export function estimateTruePeakDb(left: Float32Array, right: Float32Array, oversample = 4): number {
  const factor = Math.max(2, Math.min(8, Math.floor(oversample)));
  let peak = 0;
  const channels = [left, right];
  for (const data of channels) {
    for (let i = 0; i < data.length; i++) {
      const xm1 = data[Math.max(0, i - 1)] ?? 0;
      const x0 = data[i] ?? 0;
      const x1 = data[Math.min(data.length - 1, i + 1)] ?? 0;
      const x2 = data[Math.min(data.length - 1, i + 2)] ?? 0;
      peak = Math.max(peak, Math.abs(x0));
      for (let phase = 1; phase < factor; phase++) {
        const t = phase / factor;
        const a = -0.5 * xm1 + 1.5 * x0 - 1.5 * x1 + 0.5 * x2;
        const b = xm1 - 2.5 * x0 + 2 * x1 - 0.5 * x2;
        const c = -0.5 * xm1 + 0.5 * x1;
        peak = Math.max(peak, Math.abs(((a * t + b) * t + c) * t + x0));
      }
    }
  }
  return peak > EPS ? db(peak) : -70;
}

export function analyzeStereoPcm(left: Float32Array, right: Float32Array, sampleRate: number): ProAudioMetrics {
  const n = Math.min(left.length, right.length);
  if (!n) return { lufs: -70, momentaryLufs: -70, shortTermLufs: -70, samplePeakDb: -70, truePeakDb: -70, rmsDb: -70, phaseCorrelation: 1, clipping: false };
  let sum = 0, peak = 0, dot = 0, ll = 0, rr = 0, clipping = false;
  for (let i = 0; i < n; i++) {
    const l = Number.isFinite(left[i]) ? left[i] : 0;
    const r = Number.isFinite(right[i]) ? right[i] : 0;
    sum += 0.5 * (l * l + r * r);
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    dot += l * r; ll += l * l; rr += r * r;
    if (Math.abs(l) >= 0.999 || Math.abs(r) >= 0.999) clipping = true;
  }
  const rms = Math.sqrt(sum / n);
  const loudness = measureIntegratedLufs(left.subarray(0, n), right.subarray(0, n), sampleRate);
  const denom = Math.sqrt(ll * rr);
  return {
    lufs: loudness.integratedLufs, momentaryLufs: loudness.momentaryLufs, shortTermLufs: loudness.shortTermLufs,
    samplePeakDb: peak > EPS ? db(peak) : -70, truePeakDb: estimateTruePeakDb(left.subarray(0, n), right.subarray(0, n)),
    rmsDb: rms > EPS ? db(rms) : -70,
    phaseCorrelation: denom > EPS ? clamp(dot / denom, -1, 1) : 1, clipping
  };
}

export type ProDynamicsSettings = {
  thresholdDb: number; ratio: number; attackMs: number; releaseMs: number; kneeDb: number; makeupDb?: number;
  gateThresholdDb?: number; gateRangeDb?: number; deEsserFrequency?: number; deEsserReductionDb?: number; deEsserThresholdDb?: number;
  limiterCeilingDb?: number;
};
function compressorGainDb(levelDb: number, threshold: number, ratio: number, knee: number): number {
  const over = levelDb - threshold;
  if (knee > 0 && over > -knee / 2 && over < knee / 2) {
    const x = over + knee / 2;
    return (1 / ratio - 1) * x * x / (2 * knee);
  }
  return over > 0 ? (1 / ratio - 1) * over : 0;
}

/** Offline, linked-stereo dynamics: soft-knee compressor, expander gate, dynamic sibilance control with linked detection. */
export function processStereoDynamics(pcm: StereoPcm, settings: ProDynamicsSettings): StereoPcm {
  const { left, right, sampleRate } = pcm;
  const n = Math.min(left.length, right.length);
  const outL = new Float32Array(n), outR = new Float32Array(n);
  const attack = Math.exp(-1 / (sampleRate * Math.max(0.0001, settings.attackMs / 1000)));
  const release = Math.exp(-1 / (sampleRate * Math.max(0.001, settings.releaseMs / 1000)));
  const threshold = clamp(settings.thresholdDb, -60, 0), ratio = clamp(settings.ratio, 1, 20);
  const gate = settings.gateThresholdDb;
  const gateFloor = clamp(settings.gateRangeDb ?? -48, -96, 0);
  const ess = settings.deEsserReductionDb ?? 0;
  const essFreq = clamp(settings.deEsserFrequency ?? 6500, 2000, sampleRate * 0.45);
  const essL = runBiquad(left.subarray(0, n), biquadCoefficients("peaking", sampleRate, essFreq, 1.2, 0));
  const essR = runBiquad(right.subarray(0, n), biquadCoefficients("peaking", sampleRate, essFreq, 1.2, 0));
  const essHigh = biquadCoefficients("highpass", sampleRate, essFreq * 0.72, 0.8);
  const essLow = biquadCoefficients("lowpass", sampleRate, Math.min(sampleRate * 0.45, essFreq * 1.45), 0.8);
  const essBandL = runBiquad(runBiquad(left.subarray(0, n), essHigh), essLow);
  const essBandR = runBiquad(runBiquad(right.subarray(0, n), essHigh), essLow);
  const makeup = amp(settings.makeupDb ?? 0);
  const essThreshold = settings.deEsserThresholdDb ?? -28;
  let envelope = 0;
  for (let i = 0; i < n; i++) {
    const l = left[i], r = right[i];
    const detector = Math.max(Math.abs(l), Math.abs(r));
    const coeff = detector > envelope ? attack : release;
    envelope = coeff * envelope + (1 - coeff) * detector;
    const level = envelope > EPS ? db(envelope) : -120;
    let gainDb = compressorGainDb(level, threshold, ratio, clamp(settings.kneeDb, 0, 30));
    if (gate !== undefined && level < gate) gainDb += Math.max(gateFloor, (gateFloor * (gate - level) / 18));
    const essLevel = Math.max(Math.abs(essBandL[i]), Math.abs(essBandR[i]));
    const essMix = ess > 0 ? clamp((db(essLevel) - essThreshold) / 18, 0, 1) * ess : 0;
    const gain = amp(clamp(gainDb, -96, 18)) * makeup;
    const essGain = amp(-essMix);
    outL[i] = (l - essBandL[i] + essBandL[i] * essGain) * gain;
    outR[i] = (r - essBandR[i] + essBandR[i] * essGain) * gain;
  }
  return { left: outL, right: outR, sampleRate };
}


export type DynamicEqBand = {
  frequency: number;
  q?: number;
  enabled?: boolean;
};
export type DynamicEqSettings = {
  thresholdDb: number;
  rangeDb: number;
  attackMs: number;
  releaseMs: number;
};

/**
 * Linked-stereo dynamic EQ. A band-pass detector follows the selected frequency
 * region and applies smoothed, bounded downward gain only to that region.
 * This is deterministic offline PCM processing; it does not claim live hardware DSP.
 */
export function processStereoDynamicEq(pcm: StereoPcm, bands: DynamicEqBand[], settings: DynamicEqSettings): StereoPcm {
  let left = pcm.left.slice();
  let right = pcm.right.slice();
  const threshold = clamp(settings.thresholdDb, -60, 0);
  const range = clamp(Math.abs(settings.rangeDb), 0, 18);
  const attack = Math.exp(-1 / (pcm.sampleRate * clamp(settings.attackMs, 0.1, 200) / 1000));
  const release = Math.exp(-1 / (pcm.sampleRate * clamp(settings.releaseMs, 5, 2000) / 1000));
  for (const band of bands) {
    if (band.enabled === false) continue;
    const detectorCoefficients = biquadCoefficients("bandpass", pcm.sampleRate, band.frequency, band.q ?? 1);
    const detectorL = runBiquad(left, detectorCoefficients);
    const detectorR = runBiquad(right, detectorCoefficients);
    const outL = new Float32Array(left.length);
    const outR = new Float32Array(right.length);
    let envelope = 0;
    let gain = 1;
    for (let i = 0; i < left.length; i++) {
      const detector = Math.max(Math.abs(detectorL[i]), Math.abs(detectorR[i]));
      const envCoeff = detector > envelope ? attack : release;
      envelope = envCoeff * envelope + (1 - envCoeff) * detector;
      const levelDb = envelope > EPS ? db(envelope) : -120;
      const activity = clamp((levelDb - threshold) / 18, 0, 1);
      const targetGain = amp(-activity * range);
      const gainCoeff = targetGain < gain ? attack : release;
      gain = gainCoeff * gain + (1 - gainCoeff) * targetGain;
      outL[i] = left[i] + detectorL[i] * (gain - 1);
      outR[i] = right[i] + detectorR[i] * (gain - 1);
    }
    left = outL;
    right = outR;
  }
  return { left, right, sampleRate: pcm.sampleRate };
}

export type TransientDesignerSettings = {
  attackDb: number;
  sustainDb: number;
  attackMs: number;
  releaseMs: number;
};

/**
 * Envelope-following transient shaper. A fast peak envelope is compared with
 * a slower body envelope; attack and sustain gains are then blended per sample.
 */
export function processStereoTransientDesigner(pcm: StereoPcm, settings: TransientDesignerSettings): StereoPcm {
  const n = Math.min(pcm.left.length, pcm.right.length);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const fastAttack = Math.exp(-1 / (pcm.sampleRate * clamp(settings.attackMs, 0.1, 50) / 1000));
  const fastRelease = Math.exp(-1 / (pcm.sampleRate * clamp(settings.releaseMs, 10, 1500) / 1000));
  const bodyAttack = Math.exp(-1 / (pcm.sampleRate * 0.025));
  const bodyRelease = Math.exp(-1 / (pcm.sampleRate * 0.18));
  const attackDb = clamp(settings.attackDb, -12, 12);
  const sustainDb = clamp(settings.sustainDb, -12, 12);
  let fastEnvelope = 0;
  let bodyEnvelope = 0;
  for (let i = 0; i < n; i++) {
    const l = Number.isFinite(pcm.left[i]) ? pcm.left[i] : 0;
    const r = Number.isFinite(pcm.right[i]) ? pcm.right[i] : 0;
    const detector = Math.max(Math.abs(l), Math.abs(r));
    const fastCoeff = detector > fastEnvelope ? fastAttack : fastRelease;
    const bodyCoeff = detector > bodyEnvelope ? bodyAttack : bodyRelease;
    fastEnvelope = fastCoeff * fastEnvelope + (1 - fastCoeff) * detector;
    bodyEnvelope = bodyCoeff * bodyEnvelope + (1 - bodyCoeff) * detector;
    const transientShare = clamp((fastEnvelope - bodyEnvelope * 0.85) / Math.max(EPS, fastEnvelope), 0, 1);
    const gainDb = attackDb * transientShare + sustainDb * (1 - transientShare);
    const gain = amp(gainDb);
    left[i] = l * gain;
    right[i] = r * gain;
  }
  return { left, right, sampleRate: pcm.sampleRate };
}

export type ProEqBand = { type: "highpass" | "lowpass" | "peaking" | "highshelf"; frequency: number; gainDb?: number; q?: number; slopeDbOct?: 12 | 24 | 36; enabled?: boolean };
export function processStereoEq(pcm: StereoPcm, bands: ProEqBand[]): StereoPcm {
  let left: Float32Array<ArrayBufferLike> = pcm.left.slice();
  let right: Float32Array<ArrayBufferLike> = pcm.right.slice();
  for (const band of bands) {
    if (band.enabled === false) continue;
    const stages = band.type === "highpass" || band.type === "lowpass" ? Math.max(1, Math.min(3, Math.round((band.slopeDbOct ?? 12) / 12))) : 1;
    for (let stage = 0; stage < stages; stage++) {
      const c = biquadCoefficients(band.type, pcm.sampleRate, band.frequency, band.q ?? 0.707, band.gainDb ?? 0);
      left = runBiquad(left, c); right = runBiquad(right, c);
    }
  }
  return { left, right, sampleRate: pcm.sampleRate };
}

/** Transparent offline peak limiter with look-ahead gain envelope and release smoothing. */
export function limitStereoPcm(pcm: StereoPcm, ceilingDb = -1, lookAheadMs = 5, releaseMs = 80): StereoPcm {
  const n = Math.min(pcm.left.length, pcm.right.length);
  const look = Math.max(1, Math.round(pcm.sampleRate * clamp(lookAheadMs, 1, 20) / 1000));
  const release = Math.exp(-1 / (pcm.sampleRate * Math.max(0.005, releaseMs / 1000)));
  const ceiling = amp(clamp(ceilingDb, -12, 0));
  // Monotonic deque computes each forward look-ahead maximum in O(n).
  const peakAhead = new Float32Array(n);
  const deque = new Int32Array(n);
  let head = 0, tail = 0;
  for (let i = n - 1; i >= 0; i--) {
    const current = Math.max(Math.abs(pcm.left[i]), Math.abs(pcm.right[i]));
    while (tail > head) {
      const last = deque[tail - 1];
      const lastPeak = Math.max(Math.abs(pcm.left[last]), Math.abs(pcm.right[last]));
      if (lastPeak > current) break;
      tail--;
    }
    deque[tail++] = i;
    while (tail > head && deque[head] >= i + look) head++;
    const peakIndex = deque[head];
    peakAhead[i] = Math.max(Math.abs(pcm.left[peakIndex]), Math.abs(pcm.right[peakIndex]));
  }
  const l = new Float32Array(n), r = new Float32Array(n);
  let gain = 1;
  for (let i = 0; i < n; i++) {
    const target = peakAhead[i] > ceiling ? ceiling / peakAhead[i] : 1;
    gain = target < gain ? target : release * gain + (1 - release) * target;
    l[i] = pcm.left[i] * gain; r[i] = pcm.right[i] * gain;
  }
  // Inter-sample overs are corrected after the look-ahead sample limiter.
  const measuredTruePeak = estimateTruePeakDb(l, r, 4);
  const truePeakTrim = measuredTruePeak > ceilingDb ? amp(ceilingDb - measuredTruePeak) : 1;
  if (truePeakTrim < 1) {
    for (let i = 0; i < n; i++) { l[i] *= truePeakTrim; r[i] *= truePeakTrim; }
  }
  return { left: l, right: r, sampleRate: pcm.sampleRate };
}

/** Apply a safe, bounded gain change toward an integrated LUFS target before final peak limiting. */
export function normalizeToLufs(pcm: StereoPcm, targetLufs: number, ceilingDb = -1): StereoPcm {
  const measured = measureIntegratedLufs(pcm.left, pcm.right, pcm.sampleRate).integratedLufs;
  if (!Number.isFinite(measured) || measured <= -70) return pcm;
  const gainDb = clamp(targetLufs - measured, -18, 18);
  const gain = amp(gainDb);
  const scaled: StereoPcm = {
    left: Float32Array.from(pcm.left, x => x * gain),
    right: Float32Array.from(pcm.right, x => x * gain),
    sampleRate: pcm.sampleRate
  };
  return limitStereoPcm(scaled, ceilingDb);
}

/** Convert a stereo AudioBuffer to a target sample rate using OfflineAudioContext. */
export async function resampleAudioBuffer(input: AudioBuffer, targetRate: number): Promise<AudioBuffer> {
  if (input.sampleRate === targetRate) return input;
  const length = Math.max(1, Math.ceil(input.duration * targetRate));
  const offline = new OfflineAudioContext(input.numberOfChannels, length, targetRate);
  const source = offline.createBufferSource(); source.buffer = input; source.connect(offline.destination); source.start(0);
  return offline.startRendering();
}
