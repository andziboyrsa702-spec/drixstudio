// Multi-resolution AudioBuffer peak/RMS cache & pixel-column canvas renderers
// Matches the Audio Engineering Studio prototype's crisp device-pixel stereo waveform rendering.

const BUCKET_SIZE = 64;

export type ChannelPeakCache = {
  data: Float32Array;
  min: Float32Array;
  max: Float32Array;
  sumSq: Float32Array;
};

const peakCacheMap = new WeakMap<AudioBuffer, ChannelPeakCache[]>();

export function getBufferPeakCaches(buffer: AudioBuffer): ChannelPeakCache[] {
  const cached = peakCacheMap.get(buffer);
  if (cached) return cached;

  const numCh = buffer.numberOfChannels;
  const result: ChannelPeakCache[] = [];

  for (let ch = 0; ch < numCh; ch++) {
    const data = buffer.getChannelData(ch);
    const len = data.length;
    const buckets = Math.max(1, Math.ceil(len / BUCKET_SIZE));
    const min = new Float32Array(buckets);
    const max = new Float32Array(buckets);
    const sumSq = new Float32Array(buckets);

    for (let b = 0; b < buckets; b++) {
      const start = b * BUCKET_SIZE;
      const end = Math.min(len, start + BUCKET_SIZE);
      let lo = 1;
      let hi = -1;
      let sq = 0;
      for (let i = start; i < end; i++) {
        const v = data[i];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
        sq += v * v;
      }
      if (end <= start) {
        lo = 0;
        hi = 0;
      }
      min[b] = lo;
      max[b] = hi;
      sumSq[b] = sq;
    }

    result.push({ data, min, max, sumSq });
  }

  peakCacheMap.set(buffer, result);
  return result;
}

/**
 * Sample [min, max, rms] from a single channel cache over sample range [s0, s1).
 * Uses exact per-sample scan when zoomed in (< 128 samples/px), bucket scan otherwise.
 */
export function sampleChannelPeak(
  cache: ChannelPeakCache,
  rawS0: number,
  rawS1: number
): [number, number, number] {
  const len = cache.data.length;
  if (len === 0) return [0, 0, 0];

  const s0 = Math.max(0, Math.min(len - 1, Math.floor(rawS0)));
  const s1 = Math.max(s0 + 1, Math.min(len, Math.ceil(rawS1)));
  const count = s1 - s0;

  if (count < 128) {
    let lo = 1;
    let hi = -1;
    let sq = 0;
    const d = cache.data;
    for (let i = s0; i < s1; i++) {
      const v = d[i];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
      sq += v * v;
    }
    return [lo, hi, Math.sqrt(sq / count)];
  }

  const b0 = Math.floor(s0 / BUCKET_SIZE);
  const b1 = Math.min(cache.min.length - 1, Math.floor((s1 - 1) / BUCKET_SIZE));
  let lo = 1;
  let hi = -1;
  let sq = 0;
  for (let b = b0; b <= b1; b++) {
    if (cache.min[b] < lo) lo = cache.min[b];
    if (cache.max[b] > hi) hi = cache.max[b];
    sq += cache.sumSq[b];
  }
  const approxSamples = Math.max(1, (b1 - b0 + 1) * BUCKET_SIZE);
  return [lo, hi, Math.sqrt(sq / approxSamples)];
}

/**
 * Draw crisp device-pixel-resolution waveform for a single timeline clip canvas.
 * Automatically splits into stereo L/R rows when buffer has 2+ channels and height allows.
 */
export function drawTimelineClipWaveform(
  ctx: CanvasRenderingContext2D,
  options: {
    buffer: AudioBuffer;
    width: number;
    height: number;
    dpr: number;
    waveColor: string;
    trimStart: number;
    trimEnd: number;
    fadeInSec: number;
    fadeOutSec: number;
    clipGainDb: number;
    muted: boolean;
  }
): void {
  const {
    buffer,
    width,
    height,
    dpr,
    waveColor,
    trimStart,
    trimEnd,
    fadeInSec,
    fadeOutSec,
    clipGainDb,
    muted
  } = options;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  if (width <= 1 || height <= 4) return;

  const caches = getBufferPeakCaches(buffer);
  const sr = buffer.sampleRate;
  const clipLen = Math.max(0.01, trimEnd - trimStart);
  const gainLin = Math.pow(10, clipGainDb / 20);
  const splitStereo = caches.length > 1 && height >= 42;
  const rowCount = splitStereo ? 2 : 1;
  const rowH = height / rowCount;
  const step = 1 / dpr;

  // Faint center hairlines + optional stereo channel separator
  if (splitStereo) {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, Math.round(rowH), width, 1);
  }
  for (let ch = 0; ch < rowCount; ch++) {
    const mid = rowH * ch + rowH / 2;
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(0, mid, width, 0.75);
  }

  // Pixel-column outer peak bars
  ctx.fillStyle = muted ? "rgba(148,148,158,0.42)" : waveColor;
  for (let x = 0; x < width; x += step) {
    const frac0 = x / width;
    const frac1 = (x + step) / width;
    const t0 = trimStart + frac0 * clipLen;
    const t1 = trimStart + frac1 * clipLen;
    const lt = frac0 * clipLen;

    let env = gainLin;
    if (fadeInSec > 0 && lt < fadeInSec) env *= Math.max(0, lt / fadeInSec);
    if (fadeOutSec > 0 && lt > clipLen - fadeOutSec) {
      env *= Math.max(0, (clipLen - lt) / fadeOutSec);
    }

    const s0 = t0 * sr;
    const s1 = t1 * sr;

    for (let ch = 0; ch < rowCount; ch++) {
      const [lo, hi] = sampleChannelPeak(caches[ch], s0, s1);
      const mid = rowH * ch + rowH / 2;
      const amp = rowH / 2 - 2;
      const cLo = Math.max(-1, Math.min(1, lo * env));
      const cHi = Math.max(-1, Math.min(1, hi * env));
      const top = mid - cHi * amp;
      const barH = Math.max(0.8, (cHi - cLo) * amp);
      ctx.fillRect(x, top, step + 0.05, barH);
    }
  }

  // Bright white RMS inner core overlay (signature prototype clarity)
  if (!muted) {
    ctx.fillStyle = "rgba(255,255,255,0.66)";
    for (let x = 0; x < width; x += step) {
      const frac0 = x / width;
      const frac1 = (x + step) / width;
      const t0 = trimStart + frac0 * clipLen;
      const t1 = trimStart + frac1 * clipLen;
      const lt = frac0 * clipLen;

      let env = gainLin;
      if (fadeInSec > 0 && lt < fadeInSec) env *= Math.max(0, lt / fadeInSec);
      if (fadeOutSec > 0 && lt > clipLen - fadeOutSec) {
        env *= Math.max(0, (clipLen - lt) / fadeOutSec);
      }

      const s0 = t0 * sr;
      const s1 = t1 * sr;

      for (let ch = 0; ch < rowCount; ch++) {
        const [, , rms] = sampleChannelPeak(caches[ch], s0, s1);
        const mid = rowH * ch + rowH / 2;
        const amp = rowH / 2 - 2;
        const r = Math.min(1, rms * env) * amp;
        if (r > 0.6) {
          ctx.fillRect(x, mid - r, step + 0.05, r * 2);
        }
      }
    }
  }

  // Quadratic Bézier white fade-in / fade-out lines
  if (fadeInSec > 0.005 || fadeOutSec > 0.005) {
    const fadeInPx = Math.min(width * 0.48, (fadeInSec / clipLen) * width);
    const fadeOutPx = Math.min(width * 0.48, (fadeOutSec / clipLen) * width);
    ctx.save();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (fadeInPx > 1) {
      ctx.moveTo(0, height);
      ctx.quadraticCurveTo(fadeInPx * 0.35, 1, fadeInPx, 1);
    }
    if (fadeOutPx > 1) {
      ctx.moveTo(width - fadeOutPx, 1);
      ctx.quadraticCurveTo(width - fadeOutPx * 0.35, 1, width, height);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Dimmed overlay when muted
  if (muted) {
    ctx.fillStyle = "rgba(13,12,14,0.68)";
    ctx.fillRect(0, 0, width, height);
  }
}

/**
 * Draw crisp multi-track colored pixel-column overview bar waveform.
 */
export function drawOverviewWaveform(
  ctx: CanvasRenderingContext2D,
  options: {
    tracks: Array<{
      buffer: AudioBuffer;
      offset: number;
      trimStart: number;
      trimEnd: number;
      muted: boolean;
      color: string;
      clipGainDb: number;
    }>;
    duration: number;
    width: number;
    height: number;
    dpr: number;
  }
): void {
  const { tracks, duration, width, height, dpr } = options;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // Subtle center line
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(0, height / 2, width, 0.75);

  if (duration <= 0 || tracks.length === 0 || width <= 2) return;

  const step = 1 / dpr;
  const mid = height / 2;
  const amp = height / 2 - 2;

  for (const track of tracks) {
    if (track.muted) continue;
    const caches = getBufferPeakCaches(track.buffer);
    const cache = caches[0];
    const sr = track.buffer.sampleRate;
    const clipLen = Math.max(0.01, track.trimEnd - track.trimStart);
    const gainLin = Math.pow(10, track.clipGainDb / 20);
    const xStart = Math.max(0, (track.offset / duration) * width);
    const xEnd = Math.min(width, ((track.offset + clipLen) / duration) * width);
    if (xEnd <= xStart) continue;

    ctx.fillStyle = track.color;
    ctx.globalAlpha = 0.72;
    for (let x = xStart; x < xEnd; x += step) {
      const t0 = (x / width) * duration - track.offset + track.trimStart;
      const t1 = ((x + step) / width) * duration - track.offset + track.trimStart;
      const [lo, hi] = sampleChannelPeak(cache, t0 * sr, t1 * sr);
      const cLo = Math.max(-1, Math.min(1, lo * gainLin));
      const cHi = Math.max(-1, Math.min(1, hi * gainLin));
      const barH = Math.max(0.8, (cHi - cLo) * amp);
      ctx.fillRect(x, mid - cHi * amp, step + 0.05, barH);
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * Reverse an AudioBuffer in place into a fresh AudioBuffer clone (preserving channel count & rate).
 */
export function reverseAudioBuffer(ctx: AudioContext, source: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(source.numberOfChannels, source.length, source.sampleRate);
  for (let ch = 0; ch < source.numberOfChannels; ch++) {
    const src = source.getChannelData(ch);
    const dst = out.getChannelData(ch);
    const last = src.length - 1;
    for (let i = 0; i < src.length; i++) {
      dst[i] = src[last - i];
    }
  }
  return out;
}

/**
 * Strip low-energy silence chunks (below thresholdDb for >= minSilenceSec) from an AudioBuffer.
 * Returns null if the clip has almost no removable silence or is completely silent.
 */
export function removeSilenceFromBuffer(
  ctx: AudioContext,
  source: AudioBuffer,
  thresholdDb = -40,
  minSilenceSec = 0.25,
  padSec = 0.04
): AudioBuffer | null {
  const sr = source.sampleRate;
  const numCh = source.numberOfChannels;
  const len = source.length;
  const thresh = Math.pow(10, thresholdDb / 20);
  const block = Math.max(64, Math.floor(sr * 0.01));
  const minSilentBlocks = Math.max(1, Math.floor(minSilenceSec / 0.01));
  const padBlocks = Math.max(0, Math.floor(padSec / 0.01));
  const numBlocks = Math.ceil(len / block);
  const keep = new Uint8Array(numBlocks);

  const channels = Array.from({ length: numCh }, (_, c) => source.getChannelData(c));
  const loud = new Uint8Array(numBlocks);
  for (let b = 0; b < numBlocks; b++) {
    const s0 = b * block;
    const s1 = Math.min(len, s0 + block);
    let peak = 0;
    for (let c = 0; c < numCh; c++) {
      const d = channels[c];
      for (let i = s0; i < s1; i++) {
        const a = Math.abs(d[i]);
        if (a > peak) peak = a;
      }
    }
    if (peak >= thresh) loud[b] = 1;
  }

  // Mark loud blocks + padding
  for (let b = 0; b < numBlocks; b++) {
    if (!loud[b]) continue;
    const lo = Math.max(0, b - padBlocks);
    const hi = Math.min(numBlocks - 1, b + padBlocks);
    for (let k = lo; k <= hi; k++) keep[k] = 1;
  }

  // Re-keep short silence gaps shorter than minSilentBlocks
  let runStart = -1;
  for (let b = 0; b <= numBlocks; b++) {
    if (b < numBlocks && keep[b] === 0) {
      if (runStart < 0) runStart = b;
    } else if (runStart >= 0) {
      if (b - runStart < minSilentBlocks) {
        for (let k = runStart; k < b; k++) keep[k] = 1;
      }
      runStart = -1;
    }
  }

  let keptSamples = 0;
  for (let b = 0; b < numBlocks; b++) {
    if (keep[b]) keptSamples += Math.min(block, len - b * block);
  }
  if (keptSamples < Math.floor(sr * 0.05) || keptSamples >= len - block) {
    return null;
  }

  const out = ctx.createBuffer(numCh, keptSamples, sr);
  const dstChannels = Array.from({ length: numCh }, (_, c) => out.getChannelData(c));
  let writePos = 0;
  for (let b = 0; b < numBlocks; b++) {
    if (!keep[b]) continue;
    const s0 = b * block;
    const s1 = Math.min(len, s0 + block);
    const count = s1 - s0;
    for (let c = 0; c < numCh; c++) {
      dstChannels[c].set(channels[c].subarray(s0, s1), writePos);
    }
    writePos += count;
  }
  return out;
}
