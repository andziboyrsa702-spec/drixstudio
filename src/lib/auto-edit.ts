export type SilenceAnalysisResult = {
  duration: number;
  keptSegments: Array<{ start: number; end: number }>;
  removedPauses: Array<{ start: number; end: number; duration: number }>;
  timeSavedSeconds: number;
  waveformPeaks: number[];
};

export async function analyzeClipAudio(
  mediaUrl: string,
  options?: {
    thresholdDb?: number;
    minSilenceSec?: number;
    paddingSec?: number;
    waveformBins?: number;
    signal?:AbortSignal;
    maxBytes?:number;
  }
): Promise<SilenceAnalysisResult> {
  const thresholdDb = options?.thresholdDb ?? -34;
  const minSilenceSec = options?.minSilenceSec ?? 0.7;
  const paddingSec = options?.paddingSec ?? 0.14;
  const waveformBins = options?.waveformBins ?? 80;

  const res = await fetch(mediaUrl,{signal:options?.signal});
  if (!res.ok) throw new Error(`Audio fetch failed (HTTP ${res.status})`);
  let ab:ArrayBuffer;
  if(options?.maxBytes){
    const cap=options.maxBytes;
    if(Number(res.headers.get("content-length")||0)>cap){await res.body?.cancel();throw Error("Waveform source exceeds preview budget.");}
    const reader=res.body?.getReader();if(!reader)throw Error("Waveform source is unavailable.");
    const chunks:Uint8Array<ArrayBuffer>[]=[];let total=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>cap){await reader.cancel();throw Error("Waveform source exceeds preview budget.");}chunks.push(new Uint8Array(value));}}
    finally{reader.releaseLock();}
    ab=await new Blob(chunks).arrayBuffer();
  }else ab=await res.arrayBuffer();
  options?.signal?.throwIfAborted();

  const ctx = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(ab);
  } finally {
    await ctx.close();
  }

  options?.signal?.throwIfAborted();
  const samples = decoded.getChannelData(0);
  const sr = decoded.sampleRate;
  const duration = decoded.duration;

  // Build normalized real waveform peaks for timeline display
  const binSize = Math.max(1, Math.floor(samples.length / waveformBins));
  const rawPeaks: number[] = [];
  for (let b = 0; b < waveformBins; b++) {
    const startIdx = b * binSize;
    const endIdx = Math.min(samples.length, startIdx + binSize);
    let maxVal = 0;
    const stride = Math.max(1, Math.floor((endIdx - startIdx) / 256));
    for (let i = startIdx; i < endIdx; i += stride) {
      const v = Math.abs(samples[i]);
      if (v > maxVal) maxVal = v;
    }
    rawPeaks.push(maxVal);
  }
  const peakMax = Math.max(...rawPeaks, 0.001);
  const waveformPeaks = rawPeaks.map(v => Math.max(6, Math.round((v / peakMax) * 100)));

  // Detect pauses using 50ms RMS windows
  const winSec = 0.05;
  const winSamples = Math.max(1, Math.floor(sr * winSec));
  const thresholdLinear = Math.pow(10, thresholdDb / 20);
  const silentFlags: boolean[] = [];

  for (let offset = 0; offset < samples.length; offset += winSamples) {
    const end = Math.min(samples.length, offset + winSamples);
    let sumSq = 0;
    for (let i = offset; i < end; i++) sumSq += samples[i] * samples[i];
    const rms = Math.sqrt(sumSq / Math.max(1, end - offset));
    silentFlags.push(rms < thresholdLinear);
  }

  const removedPauses: Array<{ start: number; end: number; duration: number }> = [];
  let runStart = -1;
  for (let i = 0; i <= silentFlags.length; i++) {
    const isSilent = i < silentFlags.length ? silentFlags[i] : false;
    if (isSilent && runStart === -1) {
      runStart = i;
    } else if (!isSilent && runStart !== -1) {
      const startSec = runStart * winSec;
      const endSec = Math.min(duration, i * winSec);
      const len = endSec - startSec;
      if (len >= minSilenceSec) {
        const trimStart = Math.min(endSec, startSec + paddingSec);
        const trimEnd = Math.max(trimStart, endSec - paddingSec);
        if (trimEnd - trimStart >= 0.25) {
          removedPauses.push({
            start: Number(trimStart.toFixed(2)),
            end: Number(trimEnd.toFixed(2)),
            duration: Number((trimEnd - trimStart).toFixed(2))
          });
        }
      }
      runStart = -1;
    }
  }

  // Invert pauses into kept segments
  const keptSegments: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  for (const pause of removedPauses) {
    if (pause.start - cursor >= 0.2) {
      keptSegments.push({ start: Number(cursor.toFixed(2)), end: Number(pause.start.toFixed(2)) });
    }
    cursor = pause.end;
  }
  if (duration - cursor >= 0.2) {
    keptSegments.push({ start: Number(cursor.toFixed(2)), end: Number(duration.toFixed(2)) });
  }

  const timeSavedSeconds = Number(
    removedPauses.reduce((acc, p) => acc + p.duration, 0).toFixed(2)
  );

  return {
    duration,
    keptSegments: keptSegments.length ? keptSegments : [{ start: 0, end: Number(duration.toFixed(2)) }],
    removedPauses,
    timeSavedSeconds,
    waveformPeaks
  };
}
