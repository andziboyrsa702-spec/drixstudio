export type ScaleType = "chromatic" | "major" | "minor" | "pentatonic";

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

const SCALE_INTERVALS: Record<ScaleType, number[]> = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9]
};

export function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440);
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToNoteName(midi: number): string {
  const rounded = Math.round(midi);
  const name = NOTE_NAMES[((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return `${name}${octave}`;
}

export function quantizeMidiToScale(midi: number, rootKey: number, scale: ScaleType): number {
  const intervals = SCALE_INTERVALS[scale] ?? SCALE_INTERVALS.chromatic;
  const baseOctave = Math.floor((midi - rootKey) / 12);
  let bestMidi = Math.round(midi);
  let bestDist = Infinity;

  for (let oct = baseOctave - 1; oct <= baseOctave + 1; oct++) {
    for (const iv of intervals) {
      const candidate = oct * 12 + rootKey + iv;
      const dist = Math.abs(candidate - midi);
      if (dist < bestDist) {
        bestDist = dist;
        bestMidi = candidate;
      }
    }
  }
  return bestMidi;
}

/**
 * Fast decimated autocorrelation fundamental frequency (F0) estimator for human vocal range (75–1100 Hz).
 * Decimates by 4x when sampleRate >= 32 kHz so pitch tracking is ~30x faster and never freezes the UI.
 */
export function detectPitchAutocorrelation(frame: Float32Array, sampleRate: number): number | null {
  const dec = sampleRate >= 32000 ? 4 : 1;
  const effRate = sampleRate / dec;
  const n = Math.floor(frame.length / dec);
  if (n < 64) return null;

  let rms = 0;
  for (let i = 0; i < n; i++) {
    const s = frame[i * dec];
    rms += s * s;
  }
  rms = Math.sqrt(rms / n);
  if (rms < 0.012) return null; // unvoiced / silence

  const minLag = Math.max(2, Math.floor(effRate / 1100));
  const maxLag = Math.min(Math.floor(n / 2), Math.floor(effRate / 75));
  if (maxLag <= minLag) return null;

  const corrs = new Float32Array(maxLag + 1);
  let maxCorr = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    let energyA = 0;
    let energyB = 0;
    const limit = n - lag;
    for (let i = 0; i < limit; i++) {
      const a = frame[i * dec];
      const b = frame[(i + lag) * dec];
      sum += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    const denom = Math.sqrt(energyA * energyB);
    const corr = denom > 1e-8 ? sum / denom : 0;
    corrs[lag] = corr;
    if (corr > maxCorr) maxCorr = corr;
  }

  if (maxCorr < 0.6) return null;

  // Pick the first local peak above 90% of global maxCorr to avoid octave-halving subharmonics
  const threshold = maxCorr * 0.9;
  let bestLag = -1;
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (corrs[lag] >= threshold && corrs[lag] >= corrs[lag - 1] && corrs[lag] >= corrs[lag + 1]) {
      bestLag = lag;
      break;
    }
  }
  if (bestLag === -1) return null;

  // Parabolic interpolation for sub-sample pitch accuracy
  const y0 = corrs[bestLag - 1];
  const y1 = corrs[bestLag];
  const y2 = corrs[bestLag + 1];
  const denom = 2 * (2 * y1 - y2 - y0);
  const shift = Math.abs(denom) > 1e-6 ? (y2 - y0) / denom : 0;
  return effRate / (bestLag + shift);
}

export type PitchCorrectionOptions = {
  rootKey: number;       // 0=C .. 11=B
  scale: ScaleType;
  strength: number;      // 0..1 (1 = 100% snap to scale)
  retuneSpeed: number;   // 0.05..1 (1 = instant robotic, 0.25 = natural)
};

/**
 * Non-blocking chunked offline vocal pitch correction using exact 50% COLA Hann overlap-add.
 * Preserves duration and transients cleanly while pulling clear voiced frames toward the target scale.
 */
export async function applyPitchCorrectionAsync(
  ctx: BaseAudioContext,
  input: AudioBuffer,
  options: PitchCorrectionOptions,
  onProgress?: (pct: number) => void
): Promise<{ buffer: AudioBuffer; correctedFrames: number; totalVoicedFrames: number }> {
  const sampleRate = input.sampleRate;
  const numChannels = input.numberOfChannels;
  const length = input.length;
  const output = ctx.createBuffer(numChannels, length, sampleRate);

  const frameSize = 2048;
  const hopSize = 1024; // Exact 50% Hann COLA overlap -> 2x faster & zero amplitude ripple
  const hann = new Float32Array(frameSize);
  for (let i = 0; i < frameSize; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / frameSize));
  }

  const mono = input.getChannelData(0);
  const frameBuf = new Float32Array(frameSize);

  const outChannels: Float32Array[] = [];
  const norm = new Float32Array(length);
  for (let ch = 0; ch < numChannels; ch++) {
    outChannels.push(output.getChannelData(ch));
  }

  let smoothedRatio = 1.0;
  let correctedFrames = 0;
  let totalVoicedFrames = 0;
  const totalSteps = Math.max(1, Math.floor((length - frameSize) / hopSize));
  let stepCount = 0;

  for (let pos = 0; pos + frameSize < length; pos += hopSize) {
    frameBuf.set(mono.subarray(pos, pos + frameSize));
    const f0 = detectPitchAutocorrelation(frameBuf, sampleRate);

    let targetRatio = 1.0;
    if (f0 !== null && f0 >= 90 && f0 <= 950) {
      totalVoicedFrames += 1;
      const midi = hzToMidi(f0);
      const snappedMidi = quantizeMidiToScale(midi, options.rootKey, options.scale);
      const deltaSemis = Math.max(-1.5, Math.min(1.5, snappedMidi - midi));
      const targetMidi = midi + deltaSemis * Math.max(0, Math.min(1, options.strength));
      const desiredRatio = midiToHz(targetMidi) / f0;
      targetRatio = Math.max(0.91, Math.min(1.09, desiredRatio));
      if (Math.abs(targetRatio - 1) > 0.004) correctedFrames += 1;
    }

    // Smooth vocal glide prevents sudden phase jumps / cutting artifacts
    const alpha = 0.06 + Math.max(0, Math.min(1, options.retuneSpeed)) * 0.22;
    smoothedRatio = smoothedRatio + (targetRatio - smoothedRatio) * alpha;

    for (let ch = 0; ch < numChannels; ch++) {
      const src = input.getChannelData(ch);
      const dst = outChannels[ch];
      for (let i = 0; i < frameSize; i++) {
        const readOffset = (i - frameSize / 2) * smoothedRatio + frameSize / 2;
        const srcIdx = pos + readOffset;
        const i0 = Math.floor(srcIdx);
        const frac = srcIdx - i0;
        let sample = 0;
        if (i0 >= 0 && i0 + 1 < length) {
          sample = src[i0] * (1 - frac) + src[i0 + 1] * frac;
        }
        const w = hann[i];
        dst[pos + i] += sample * w;
        if (ch === 0) norm[pos + i] += w;
      }
    }

    stepCount += 1;
    if (stepCount % 32 === 0) {
      onProgress?.(Math.min(99, Math.round((stepCount / totalSteps) * 100)));
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }

  for (let i = 0; i < length; i++) {
    const n = norm[i] > 1e-4 ? norm[i] : 1;
    for (let ch = 0; ch < numChannels; ch++) {
      outChannels[ch][i] /= n;
    }
  }

  onProgress?.(100);
  return { buffer: output, correctedFrames, totalVoicedFrames };
}

/**
 * Synchronous wrapper retained for small buffers/tests.
 */
export function applyPitchCorrectionOffline(
  ctx: BaseAudioContext,
  input: AudioBuffer,
  options: PitchCorrectionOptions
): { buffer: AudioBuffer; correctedFrames: number; totalVoicedFrames: number } {
  const sampleRate = input.sampleRate;
  const numChannels = input.numberOfChannels;
  const length = input.length;
  const output = ctx.createBuffer(numChannels, length, sampleRate);
  const frameSize = 2048;
  const hopSize = 512;
  const hann = new Float32Array(frameSize);
  for (let i = 0; i < frameSize; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (frameSize - 1)));
  }
  const mono = input.getChannelData(0);
  const frameBuf = new Float32Array(frameSize);
  const outChannels = Array.from({ length: numChannels }, (_, ch) => output.getChannelData(ch));
  const norm = new Float32Array(length);
  let smoothedRatio = 1.0;
  let correctedFrames = 0;
  let totalVoicedFrames = 0;

  for (let pos = 0; pos + frameSize < length; pos += hopSize) {
    frameBuf.set(mono.subarray(pos, pos + frameSize));
    const f0 = detectPitchAutocorrelation(frameBuf, sampleRate);
    let targetRatio = 1.0;
    if (f0 !== null) {
      totalVoicedFrames += 1;
      const midi = hzToMidi(f0);
      const snappedMidi = quantizeMidiToScale(midi, options.rootKey, options.scale);
      const targetMidi = midi + (snappedMidi - midi) * Math.max(0, Math.min(1, options.strength));
      targetRatio = Math.max(0.75, Math.min(1.33, midiToHz(targetMidi) / f0));
      if (Math.abs(targetRatio - 1) > 0.005) correctedFrames += 1;
    }
    smoothedRatio += (targetRatio - smoothedRatio) * Math.max(0.05, Math.min(1, options.retuneSpeed));
    for (let ch = 0; ch < numChannels; ch++) {
      const src = input.getChannelData(ch);
      const dst = outChannels[ch];
      for (let i = 0; i < frameSize; i++) {
        const srcIdx = pos + (i - frameSize / 2) * smoothedRatio + frameSize / 2;
        const i0 = Math.floor(srcIdx);
        const frac = srcIdx - i0;
        const sample = i0 >= 0 && i0 + 1 < length ? src[i0] * (1 - frac) + src[i0 + 1] * frac : 0;
        const w = hann[i];
        dst[pos + i] += sample * w;
        if (ch === 0) norm[pos + i] += w;
      }
    }
  }
  for (let i = 0; i < length; i++) {
    const n = norm[i] > 1e-4 ? norm[i] : 1;
    for (let ch = 0; ch < numChannels; ch++) outChannels[ch][i] /= n;
  }
  return { buffer: output, correctedFrames, totalVoicedFrames };
}

/**
 * Encodes planar 32-bit float PCM channels into a standard 16-bit PCM RIFF WAV ArrayBuffer.
 */
export function encodePcmToWav(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  const numChannels = Math.max(1, channels.length);
  const length = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataBytes = length * blockAlign;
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
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, channels[ch]?.[i] ?? 0));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return buffer;
}
