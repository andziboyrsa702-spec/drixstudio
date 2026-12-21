import type { TranscriptSegment } from "./shorts-engine.ts";

export type AntiScrollIntensity = "off" | "subtle" | "hyper";

export type AntiScrollBeat = {
  timeSec: number;
  durationSec: number;
  zoomFactor: number;
  flash: boolean;
  reason: string;
};

const EMPHASIS_WORDS = [
  "secret", "mistake", "never", "always", "truth", "stop", "why", "crazy",
  "actually", "wait", "proof", "warning", "biggest", "shocking", "problem",
  "lesson", "money", "failed", "billion", "million", "literally", "watch"
];

/**
 * Generates timed retention pattern-interrupt beats (punch-in zooms + micro flashes)
 * aligned to emphasis words and rhythmic pacing windows (every ~3.5–5s).
 */
export function buildAntiScrollBeats(
  durationSec: number,
  captions: ReadonlyArray<Pick<TranscriptSegment, "start" | "end" | "text">>,
  intensity: AntiScrollIntensity
): AntiScrollBeat[] {
  if (intensity === "off" || durationSec < 2) return [];
  const stepSec = intensity === "hyper" ? 3.2 : 4.8;
  const maxZoom = intensity === "hyper" ? 1.18 : 1.11;
  const minGap = intensity === "hyper" ? 2.2 : 3.4;
  const beats: AntiScrollBeat[] = [];

  const pushBeat = (timeSec: number, zoomFactor: number, flash: boolean, reason: string) => {
    const safeTime = Number(Math.max(0.2, Math.min(durationSec - 0.6, timeSec)).toFixed(2));
    if (beats.some(b => Math.abs(b.timeSec - safeTime) < minGap)) return;
    beats.push({
      timeSec: safeTime,
      durationSec: intensity === "hyper" ? 1.4 : 1.8,
      zoomFactor: Number(zoomFactor.toFixed(3)),
      flash,
      reason
    });
  };

  // First: prioritize emphatic spoken moments
  for (const cue of captions) {
    const lower = cue.text.toLowerCase();
    const hit = EMPHASIS_WORDS.find(w => lower.includes(w));
    if (hit || /[!?]/.test(cue.text)) {
      pushBeat(cue.start, maxZoom, intensity === "hyper", hit ? `Emphasis: "${hit}"` : "Energy punctuation");
    }
  }

  // Second: ensure steady retention cadence across the whole Short
  for (let t = stepSec; t < durationSec - 1; t += stepSec) {
    pushBeat(t, maxZoom - 0.02, false, "Pacing reset");
  }

  return beats.sort((a, b) => a.timeSec - b.timeSec).slice(0, 14);
}

/**
 * Generates an FFmpeg dynamic punch-in zoom & crop filter from Anti-Scroll beats.
 * Always keeps output locked to exact even-pixel target dimensions.
 */
export function buildFfmpegAntiScrollFilter(
  beats: ReadonlyArray<AntiScrollBeat>,
  width: number,
  height: number
): string {
  if (beats.length === 0) return "";
  const conditions = beats.map(b => {
    const start = b.timeSec.toFixed(2);
    const end = (b.timeSec + b.durationSec).toFixed(2);
    const extra = Math.max(0.06, b.zoomFactor - 1).toFixed(3);
    return `between(t\\,${start}\\,${end})*${extra}`;
  });
  const zoomExpr = `1+min(0.22\\,${conditions.join("+")})`;
  // Gentle flash on hyper beats via brightness pulse
  const flashBeats = beats.filter(b => b.flash);
  const flashFilter =
    flashBeats.length > 0
      ? `,eq=brightness='${flashBeats
          .map(b => `between(t\\,${b.timeSec.toFixed(2)}\\,${(b.timeSec + 0.14).toFixed(2)})*0.09`)
          .join("+")}'`
      : "";

  return `scale=w='trunc(${width}*(${zoomExpr})/2)*2':h='trunc(${height}*(${zoomExpr})/2)*2':eval=frame:flags=fast_bilinear,crop=${width}:${height}:(iw-${width})/2:(ih-${height})/2${flashFilter}`;
}

/**
 * Builds an FFmpeg filtergraph for 50/50 Dual-Screen Split Retention Shorts:
 * Top 56% = Speaker video framed cleanly, Bottom 44% = Live audio-reactive waveform deck.
 */
export function buildFfmpegSplitRetentionFilter(width: number, height: number): string {
  const topH = Math.floor((height * 0.56) / 2) * 2;
  const botH = height - topH;
  const waveW = Math.floor((width * 0.88) / 2) * 2;
  const waveH = Math.floor((botH * 0.52) / 2) * 2;
  const waveY = Math.round((botH - waveH) / 2);
  return `[0:v]scale=${width}:${topH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${width}:${topH},setsar=1[top];[0:a]showwaves=s=${waveW}x${waveH}:mode=cline:rate=30:colors=0xed1c2b|0xffffff[wave];color=c=#0a0d14:s=${width}x${botH}:r=30[botbg];[botbg][wave]overlay=(W-w)/2:${waveY}:shortest=1[bot];[top][bot]vstack=inputs=2,format=yuv420p[vout]`;
}

/**
 * Transparent 2-second opening hook retention scorer (0..100).
 */
export function scoreOpeningHook(
  hookText: string,
  firstDurationSec: number,
  hasFaceLocked: boolean
): { score: number; notes: string[] } {
  const clean = hookText.trim();
  const wordCount = clean ? clean.split(/\s+/).length : 0;
  const lower = clean.toLowerCase();
  const notes: string[] = [];
  let score = 40;

  if (wordCount >= 4 && wordCount <= 14) {
    score += 18;
    notes.push("Tight scannable hook length");
  } else if (wordCount > 16) {
    score -= 8;
    notes.push("Hook is long — trim to under 12 words");
  } else if (wordCount === 0) {
    score -= 25;
    notes.push("Add an opening hook headline");
  }

  if (/[?]/.test(clean) || /\b(why|how|what|stop|never|secret|mistake|truth)\b/.test(lower)) {
    score += 20;
    notes.push("Curiosity gap / scroll-stopper word");
  }
  if (firstDurationSec > 0 && firstDurationSec <= 3.5) {
    score += 10;
    notes.push("Fast first-line pacing");
  }
  if (hasFaceLocked) {
    score += 12;
    notes.push("Speaker face locked in opening frame");
  } else {
    notes.push("Lock speaker face for stronger retention");
  }

  return { score: Math.max(0, Math.min(100, Math.round(score))), notes };
}

/**
 * Splices a shocking cold-open moment from later in a clip onto 0:00 ahead of the full clip.
 */
export function buildColdOpenSegments(input: {
  assetId: string;
  clipStart: number;
  clipEnd: number;
  hookStart: number;
  hookEnd: number;
  title: string;
  face?: { cx: number; cy: number; w: number; h: number } | null;
}): Array<{
  assetId: string;
  startSec: number;
  endSec: number;
  label: string;
  face?: { cx: number; cy: number; w: number; h: number } | null;
}> {
  const safeHookStart = Math.max(input.clipStart, input.hookStart);
  const safeHookEnd = Math.min(input.clipEnd, Math.max(safeHookStart + 1.5, Math.min(safeHookStart + 4.5, input.hookEnd)));
  return [
    {
      assetId: input.assetId,
      startSec: Number(safeHookStart.toFixed(2)),
      endSec: Number(safeHookEnd.toFixed(2)),
      label: `Cold Open · ${input.title}`,
      face: input.face ?? null
    },
    {
      assetId: input.assetId,
      startSec: Number(input.clipStart.toFixed(2)),
      endSec: Number(input.clipEnd.toFixed(2)),
      label: input.title,
      face: input.face ?? null
    }
  ];
}

export type ShortsSeriesPreset = {
  id: string;
  name: string;
  aspect: "9:16" | "4:5" | "1:1" | "16:9";
  colorPreset: string;
  karaokeStyle: "off" | "clean" | "bold" | "yellow" | "red";
  antiScroll: AntiScrollIntensity;
  splitWave: boolean;
  loopEnd: boolean;
  denoise: boolean;
  duckMusic: boolean;
  captionUpper: boolean;
  captionBg: boolean;
};

export const SHORT_TRANSLATION_LANGUAGES = [
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "pt", label: "Portuguese" },
  { code: "zu", label: "isiZulu" },
  { code: "sw", label: "Swahili" },
  { code: "hi", label: "Hindi" },
  { code: "de", label: "German" },
  { code: "ar", label: "Arabic" }
] as const;
