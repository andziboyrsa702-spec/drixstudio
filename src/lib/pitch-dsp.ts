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
 * Autocorrelation fundamental frequency (F0) estimator for human vocal range (75–1100 Hz).
 */
export function detectPitchAutocorrelation(frame: Float32Array, sampleRate: number): number | null {
  const n = frame.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += frame[i] * frame[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.012) return null; // unvoiced / silence

  const minLag = Math.max(2, Math.floor(sampleRate / 1100));
  const maxLag = Math.min(Math.floor(n / 2), Math.floor(sampleRate / 75));
  if (maxLag <= minLag) return null;

  let bestLag = -1;
  let bestCorr = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    let energyA = 0;
    let energyB = 0;
    const limit = n - lag;
    for (let i = 0; i < limit; i++) {
      const a = frame[i];
      const b = frame[i + lag];
      sum += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    const denom = Math.sqrt(energyA * energyB);
    const corr = denom > 1e-8 ? sum / denom : 0;
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  if (bestLag === -1 || bestCorr < 0.62) return null;
  return sampleRate / bestLag;
}

export type PitchCorrectionOptions = {
  rootKey: number;       // 0=C .. 11=B
  scale: ScaleType;
  strength: number;      // 0..1 (1 = 100% snap to scale)
  retuneSpeed: number;   // 0.05..1 (1 = instant robotic, 0.25 = natural)
};

/**
 * Non-destructive offline vocal pitch correction using Hann-windowed overlap-add resampling.
 * Preserves duration while pulling each voiced frame toward the nearest target scale note.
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

  const outChannels: Float32Array[] = [];
  const norm = new Float32Array(length);
  for (let ch = 0; ch < numChannels; ch++) {
    outChannels.push(output.getChannelData(ch));
  }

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
      const desiredRatio = midiToHz(targetMidi) / f0;
      targetRatio = Math.max(0.75, Math.min(1.33, desiredRatio));
      if (Math.abs(targetRatio - 1) > 0.005) correctedFrames += 1;
    }

    const alpha = Math.max(0.05, Math.min(1, options.retuneSpeed));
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
  }

  for (let i = 0; i < length; i++) {
    const n = norm[i] > 1e-4 ? norm[i] : 1;
    for (let ch = 0; ch < numChannels; ch++) {
      outChannels[ch][i] /= n;
    }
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
