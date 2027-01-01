// Pure DSP math helpers for authentic recording meters, spectrum analysis, waveforms, and SMPTE timecode.
// Zero fabricated data, zero randomness, zero DOM/Node dependencies.

export type TimecodeFps = 24 | 25 | 29.97 | 30 | 60;

export const TIMECODE_FPS_OPTIONS: ReadonlyArray<TimecodeFps> = [24, 25, 29.97, 30, 60];

export function dbToLinearGain(db: number): number {
  if (!Number.isFinite(db) || db <= -89.5) return 0;
  return Math.pow(10, Math.max(-90, Math.min(12, db)) / 20);
}

export function linearToDb(linear: number): number {
  if (!Number.isFinite(linear) || linear <= 1e-5) return -90;
  return Math.max(-90, 20 * Math.log10(linear));
}

export function formatSmpteTimecode(totalSec: number, fps: TimecodeFps = 30): string {
  const safeSec = Number.isFinite(totalSec) && totalSec > 0 ? totalSec : 0;
  const nominal = fps === 29.97 ? 30 : fps;
  const hh = String(Math.floor(safeSec / 3600)).padStart(2, "0");
  const mm = String(Math.floor((safeSec % 3600) / 60)).padStart(2, "0");
  const ss = String(Math.floor(safeSec % 60)).padStart(2, "0");
  const ff = String(Math.min(nominal - 1, Math.floor((safeSec - Math.floor(safeSec)) * fps))).padStart(2, "0");
  return `${hh}:${mm}:${ss}:${ff}`;
}

/**
 * True Pearson stereo correlation coefficient: Σ(L·R) / sqrt(ΣL² · ΣR²).
 * Returns null when the buffer is empty or effectively silent so the UI never displays fabricated values.
 */
export function computeStereoCorrelation(left: Float32Array, right: Float32Array): number | null {
  const len = Math.min(left.length, right.length);
  if (len === 0) return null;
  let sumLR = 0;
  let sumLL = 0;
  let sumRR = 0;
  for (let i = 0; i < len; i++) {
    const l = Number.isFinite(left[i]) ? left[i] : 0;
    const r = Number.isFinite(right[i]) ? right[i] : 0;
    sumLR += l * r;
    sumLL += l * l;
    sumRR += r * r;
  }
  const denom = Math.sqrt(sumLL * sumRR);
  if (denom < 1e-9) return null;
  return Math.max(-1, Math.min(1, sumLR / denom));
}

/**
 * Maps linear FFT magnitude bins (0..255 from AnalyserNode.getByteFrequencyData) onto
 * logarithmically spaced bands between minHz and maxHz.
 */
export function mapFftToLogBands(
  bins: Uint8Array,
  sampleRate: number,
  bandCount = 48,
  minHz = 20,
  maxHz = 20000
): number[] {
  if (bins.length === 0 || sampleRate <= 0 || bandCount <= 0) {
    return Array.from({ length: Math.max(0, bandCount) }, () => 0);
  }
  const nyquist = sampleRate / 2;
  const clampedMax = Math.min(maxHz, nyquist);
  const clampedMin = Math.max(10, Math.min(minHz, clampedMax - 1));
  const out: number[] = [];

  for (let b = 0; b < bandCount; b++) {
    const fStart = clampedMin * Math.pow(clampedMax / clampedMin, b / bandCount);
    const fEnd = clampedMin * Math.pow(clampedMax / clampedMin, (b + 1) / bandCount);
    const iStart = Math.max(0, Math.min(bins.length - 1, Math.floor((fStart / nyquist) * bins.length)));
    const iEnd = Math.max(iStart, Math.min(bins.length - 1, Math.floor((fEnd / nyquist) * bins.length)));
    let maxVal = 0;
    for (let i = iStart; i <= iEnd; i++) {
      if (bins[i] > maxVal) maxVal = bins[i];
    }
    out.push(maxVal / 255);
  }
  return out;
}

/**
 * Computes real peak-amplitude waveform buckets directly from captured PCM samples.
 */
export function extractWaveformPeaks(left: Float32Array, right: Float32Array, bucketCount = 160): number[] {
  const len = Math.max(left.length, right.length);
  if (len === 0 || bucketCount <= 0) return [];
  const step = Math.max(1, Math.floor(len / bucketCount));
  const peaks: number[] = [];
  for (let b = 0; b < bucketCount; b++) {
    const start = b * step;
    if (start >= len) break;
    const end = Math.min(len, start + step);
    let peak = 0;
    for (let i = start; i < end; i++) {
      const l = i < left.length && Number.isFinite(left[i]) ? Math.abs(left[i]) : 0;
      const r = i < right.length && Number.isFinite(right[i]) ? Math.abs(right[i]) : 0;
      if (l > peak) peak = l;
      if (r > peak) peak = r;
    }
    peaks.push(Math.min(1, peak));
  }
  return peaks;
}

/**
 * Computes effective audible gain factor for a track respecting Mute and Solo states across the console.
 */
export function shouldTrackBeAudible(
  track: { muted: boolean; solo: boolean },
  anyTrackSoloed: boolean
): boolean {
  if (track.muted) return false;
  if (anyTrackSoloed && !track.solo) return false;
  return true;
}

/**
 * Encodes stereo Float32 PCM buffers into a standard 24-bit uncompressed RIFF/WAVE Blob.
 */
export function encodeStereoPcm24Wav(left: Float32Array, right: Float32Array, sampleRate: number): ArrayBuffer {
  const length = Math.min(left.length, right.length);
  const channels = 2;
  const dataBytes = length * channels * 3;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeStr = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 3, true);
  view.setUint16(32, channels * 3, true);
  view.setUint16(34, 24, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    const l = Number.isFinite(left[i]) ? Math.max(-1, Math.min(1, left[i])) : 0;
    const r = Number.isFinite(right[i]) ? Math.max(-1, Math.min(1, right[i])) : 0;
    for (const s of [l, r]) {
      let pcm = Math.round(s * 8388607);
      if (pcm < 0) pcm += 16777216;
      view.setUint8(offset++, pcm & 255);
      view.setUint8(offset++, (pcm >> 8) & 255);
      view.setUint8(offset++, (pcm >> 16) & 255);
    }
  }
  return buffer;
}

export type PcmPacket = {left:Float32Array;right:Float32Array;frame:number};

// A single AudioContext frame axis keeps takes aligned even when an input
// disappears temporarily. Missing samples stay silent instead of shifting time.
export function alignPackets(packets:PcmPacket[],start:number,end:number) {
  const size=Math.max(0,end-start);
  const left=new Float32Array(size),right=new Float32Array(size);
  let written=0;
  for(const packet of packets) {
    const from=Math.max(start,packet.frame),to=Math.min(end,packet.frame+packet.left.length);
    if(from>=to) continue;
    left.set(packet.left.subarray(from-packet.frame,to-packet.frame),from-start);
    right.set(packet.right.subarray(from-packet.frame,to-packet.frame),from-start);
    written+=to-from;
  }
  return {left,right,missing:Math.max(0,size-written)};
}
