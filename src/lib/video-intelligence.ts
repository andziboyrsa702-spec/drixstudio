export type VideoFrameSample = {
  time: number;
  meanLuma: number;
  contrast: number;
  clippedPercent: number;
  sceneChange: number;
};

export type VideoSceneAnalysis = {
  duration: number;
  cuts: number[];
  samples: VideoFrameSample[];
  threshold: number;
  sampleInterval: number;
};

function waitForEvent(video: HTMLVideoElement, eventName: "loadedmetadata" | "seeked"): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error(eventName === "seeked" ? "Video frame seek timed out." : "Video metadata timed out."));
    }, 12000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener(eventName, onReady);
      video.removeEventListener("error", onError);
    };
    const onReady = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("The browser could not decode this video. Check its format and media permissions."));
    };
    video.addEventListener(eventName, onReady, { once: true });
    video.addEventListener("error", onError, { once: true });
  });
}

function frameMetrics(data: Uint8ClampedArray): { histogram: number[]; meanLuma: number; contrast: number; clippedPercent: number } {
  const histogram = Array.from({ length: 16 }, () => 0);
  let sum = 0;
  let sumSquares = 0;
  let clipped = 0;
  let pixels = 0;
  for (let i = 0; i < data.length; i += 4) {
    const luma = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    histogram[Math.min(15, Math.floor(luma * 16))] += 1;
    sum += luma;
    sumSquares += luma * luma;
    if (luma <= 0.015 || luma >= 0.985) clipped += 1;
    pixels += 1;
  }
  const meanLuma = pixels ? sum / pixels : 0;
  const variance = pixels ? Math.max(0, sumSquares / pixels - meanLuma * meanLuma) : 0;
  return {
    histogram: histogram.map(value => pixels ? value / pixels : 0),
    meanLuma,
    contrast: Math.sqrt(variance),
    clippedPercent: pixels ? (clipped / pixels) * 100 : 0
  };
}

function histogramDistance(left: number[], right: number[]): number {
  let overlap = 0;
  for (let i = 0; i < left.length; i += 1) overlap += Math.sqrt(left[i] * right[i]);
  return Math.max(0, Math.min(1, 1 - overlap));
}

/**
 * Browser-side editorial scene-change screening. It samples downscaled frames and
 * compares luminance histograms; it is an assistive cut detector, not semantic AI.
 */
export async function detectVideoScenes(
  url: string,
  options: { sampleInterval?: number; threshold?: number; minSceneDuration?: number } = {}
): Promise<VideoSceneAnalysis> {
  let sampleInterval = Math.max(0.25, Math.min(2, options.sampleInterval ?? 0.5));
  const threshold = Math.max(0.15, Math.min(0.85, options.threshold ?? 0.42));
  const minSceneDuration = Math.max(0.5, options.minSceneDuration ?? 1.2);
  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = url;
  try {
    const metadataReady = waitForEvent(video, "loadedmetadata");
    video.load();
    await metadataReady;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    if (duration < 0.5 || video.videoWidth < 2 || video.videoHeight < 2) {
      throw new Error("This clip is too short or has no readable video frames.");
    }
    // Bound work on long-form footage so analysis does not seek through thousands of frames.
    sampleInterval = Math.max(sampleInterval, duration / 1800);
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = Math.max(16, Math.round(64 * video.videoHeight / video.videoWidth));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Frame analysis is unavailable in this browser.");
    const samples: VideoFrameSample[] = [];
    const cuts: number[] = [];
    let previousHistogram: number[] | null = null;
    let lastCut = 0;
    for (let time = 0.1; time < duration - 0.05; time += sampleInterval) {
      const frameReady = waitForEvent(video, "seeked");
      video.currentTime = time;
      await frameReady;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const metrics = frameMetrics(context.getImageData(0, 0, canvas.width, canvas.height).data);
      const sceneChange = previousHistogram ? histogramDistance(previousHistogram, metrics.histogram) : 0;
      samples.push({
        time: Number(time.toFixed(3)),
        meanLuma: metrics.meanLuma,
        contrast: metrics.contrast,
        clippedPercent: metrics.clippedPercent,
        sceneChange
      });
      if (previousHistogram && sceneChange >= threshold && time - lastCut >= minSceneDuration) {
        cuts.push(Number(time.toFixed(2)));
        lastCut = time;
      }
      previousHistogram = metrics.histogram;
    }
    return { duration, cuts, samples, threshold, sampleInterval };
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
}
