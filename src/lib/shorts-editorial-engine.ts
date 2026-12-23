// Pure domain engine for Shorts Factory:
// 1. Context-aware editorial intelligence (never claims guaranteed virality).
// 2. Continuous keyframed face-track interpolation & per-aspect framing profiles.
// 3. Caption Studio safe-zones, smart line breaking, speaker styles & collision detection.

import type { TranscriptSegment } from "./shorts-engine.ts";

export type AspectRatioId = "9:16" | "4:5" | "1:1" | "16:9";
export type SocialPlatformTarget = "tiktok" | "reels" | "youtube_shorts";

export type EditorialBreakdown = {
  score: number; // 0..100 editorial value (not a virality guarantee)
  openingStrength: number;
  closingCompleteness: number;
  qaExchangeDetected: boolean;
  speakerTurns: number;
  completeThought: boolean;
  wordCount: number;
  durationSec: number;
  reasons: string[];
};

const STRONG_OPENERS = [
  "here is", "here's", "the truth", "the problem", "most people", "nobody talks",
  "why do", "how do", "stop doing", "listen to", "the reason", "i learned",
  "biggest mistake", "what happened", "imagine if", "in reality", "actually",
];

const STRONG_CLOSERS = [
  "that's why", "the result", "bottom line", "so remember", "lesson is",
  "changed everything", "and that is", "which means", "takeaway", "never forget",
];

export function evaluateEditorialMoment(segments: TranscriptSegment[]): EditorialBreakdown {
  const ordered = segments
    .filter(s => s && typeof s.text === "string" && s.text.trim().length > 0 && s.end > s.start)
    .sort((a, b) => a.start - b.start);

  if (ordered.length === 0) {
    return {
      score: 0,
      openingStrength: 0,
      closingCompleteness: 0,
      qaExchangeDetected: false,
      speakerTurns: 0,
      completeThought: false,
      wordCount: 0,
      durationSec: 0,
      reasons: ["No spoken transcript segments in this window."],
    };
  }

  const fullText = ordered.map(s => s.text.trim()).join(" ");
  const lower = fullText.toLowerCase();
  const words = fullText.match(/[a-zA-Z0-9']+/g) ?? [];
  const durationSec = Math.max(0.5, ordered[ordered.length - 1].end - ordered[0].start);
  const firstText = ordered[0].text.trim().toLowerCase();
  const lastText = ordered[ordered.length - 1].text.trim();
  const lastLower = lastText.toLowerCase();

  let openingStrength = 40;
  if (STRONG_OPENERS.some(p => firstText.includes(p))) openingStrength += 32;
  if (firstText.includes("?") || /\b(why|how|what)\b/.test(firstText)) openingStrength += 22;
  if (/^(um|uh|so yeah|and then|like)\b/i.test(firstText)) openingStrength -= 20;
  openingStrength = Math.max(0, Math.min(100, openingStrength));

  let closingCompleteness = 35;
  const endsWithTerminal = /[.!?]["')]?$/.test(lastText);
  if (endsWithTerminal) closingCompleteness += 35;
  if (STRONG_CLOSERS.some(p => lastLower.includes(p))) closingCompleteness += 25;
  if (/\b(and|but|or|because|so|that|which)$/i.test(lastLower)) closingCompleteness -= 25;
  closingCompleteness = Math.max(0, Math.min(100, closingCompleteness));

  let speakerTurns = 0;
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1].speaker?.trim();
    const cur = ordered[i].speaker?.trim();
    if (prev && cur && prev !== cur) speakerTurns += 1;
  }

  // Q&A detection: a question segment followed by a non-empty answer segment
  let qaExchangeDetected = false;
  for (let i = 0; i < ordered.length - 1; i++) {
    if (ordered[i].text.includes("?") && ordered[i + 1].text.trim().split(/\s+/).length >= 4) {
      qaExchangeDetected = true;
      break;
    }
  }

  const completeThought = endsWithTerminal && words.length >= 16;
  const reasons: string[] = [];
  if (openingStrength >= 68) reasons.push("Strong opening line frames the topic immediately");
  else if (openingStrength < 40) reasons.push("Weak opening phrase — consider trimming the lead-in");
  if (qaExchangeDetected) reasons.push("Self-contained question-and-answer exchange");
  if (speakerTurns > 0) reasons.push(`${speakerTurns} speaker turn${speakerTurns === 1 ? "" : "s"} add conversational pacing`);
  if (completeThought) reasons.push("Concludes on a complete sentence");
  else reasons.push("Extend slightly to finish the final sentence cleanly");
  if (lower.includes("because") || lower.includes("lesson") || lower.includes("mistake")) {
    reasons.push("Contains an explanatory or insight statement");
  }

  const wpm = (words.length / durationSec) * 60;
  let paceBonus = 0;
  if (wpm >= 100 && wpm <= 215) {
    paceBonus = 10;
    reasons.push("Balanced speaking cadence");
  } else if (wpm > 260) {
    paceBonus = -6;
    reasons.push("Fast delivery — verify caption readability");
  }

  const rawScore =
    openingStrength * 0.32 +
    closingCompleteness * 0.28 +
    (qaExchangeDetected ? 14 : 0) +
    Math.min(12, speakerTurns * 6) +
    (completeThought ? 10 : 0) +
    paceBonus;

  return {
    score: Math.max(0, Math.min(100, Math.round(rawScore))),
    openingStrength,
    closingCompleteness,
    qaExchangeDetected,
    speakerTurns,
    completeThought,
    wordCount: words.length,
    durationSec: Number(durationSec.toFixed(2)),
    reasons,
  };
}

// 2. Continuous keyframed face-track interpolation & per-aspect framing profiles

export type FaceTrackKeyframe = {
  timeSec: number;
  cx: number; // normalized 0..1
  cy: number; // normalized 0..1
  zoom: number; // 100..250
  speaker?: string;
  source: "detected" | "manual";
};

export type AspectFramingProfile = {
  aspect: AspectRatioId;
  panX: number; // -50..50
  panY: number; // -50..50
  zoom: number; // 100..250
};

export function normalizeFaceKeyframes(frames: FaceTrackKeyframe[]): FaceTrackKeyframe[] {
  return [...frames]
    .filter(f => Number.isFinite(f.timeSec) && f.timeSec >= 0)
    .map(f => ({
      ...f,
      timeSec: Number(f.timeSec.toFixed(3)),
      cx: Math.max(0.05, Math.min(0.95, Number.isFinite(f.cx) ? f.cx : 0.5)),
      cy: Math.max(0.05, Math.min(0.95, Number.isFinite(f.cy) ? f.cy : 0.38)),
      zoom: Math.max(100, Math.min(250, Number.isFinite(f.zoom) ? f.zoom : 120)),
    }))
    .sort((a, b) => a.timeSec - b.timeSec);
}

/**
 * Smoothly interpolates face-tracking position and zoom at any playback time (cosine ease).
 */
export function interpolateFaceTrack(
  frames: FaceTrackKeyframe[],
  timeSec: number
): { cx: number; cy: number; zoom: number; panX: number; panY: number; speaker: string | null } {
  const sorted = normalizeFaceKeyframes(frames);
  if (sorted.length === 0) {
    return { cx: 0.5, cy: 0.38, zoom: 120, panX: 0, panY: 0, speaker: null };
  }
  const t = Math.max(0, timeSec);
  if (t <= sorted[0].timeSec || sorted.length === 1) {
    const f = sorted[0];
    return {
      cx: f.cx,
      cy: f.cy,
      zoom: f.zoom,
      panX: Math.round((0.5 - f.cx) * 80),
      panY: Math.round((0.42 - f.cy) * 60),
      speaker: f.speaker ?? null,
    };
  }
  const last = sorted[sorted.length - 1];
  if (t >= last.timeSec) {
    return {
      cx: last.cx,
      cy: last.cy,
      zoom: last.zoom,
      panX: Math.round((0.5 - last.cx) * 80),
      panY: Math.round((0.42 - last.cy) * 60),
      speaker: last.speaker ?? null,
    };
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (t >= a.timeSec && t <= b.timeSec) {
      const span = Math.max(0.001, b.timeSec - a.timeSec);
      const raw = (t - a.timeSec) / span;
      // Smooth cosine easing prevents robotic linear jumps
      const eased = 0.5 - Math.cos(raw * Math.PI) * 0.5;
      // Hard cut if speaker changed sharply over a short gap
      const hardSwitch = a.speaker && b.speaker && a.speaker !== b.speaker && span < 0.6;
      const cx = hardSwitch ? (raw < 0.5 ? a.cx : b.cx) : a.cx + (b.cx - a.cx) * eased;
      const cy = hardSwitch ? (raw < 0.5 ? a.cy : b.cy) : a.cy + (b.cy - a.cy) * eased;
      const zoom = hardSwitch ? (raw < 0.5 ? a.zoom : b.zoom) : a.zoom + (b.zoom - a.zoom) * eased;
      return {
        cx: Number(cx.toFixed(4)),
        cy: Number(cy.toFixed(4)),
        zoom: Number(zoom.toFixed(1)),
        panX: Math.round((0.5 - cx) * 80),
        panY: Math.round((0.42 - cy) * 60),
        speaker: (raw < 0.5 ? a.speaker : b.speaker) ?? null,
      };
    }
  }

  return { cx: 0.5, cy: 0.38, zoom: 120, panX: 0, panY: 0, speaker: null };
}

export function defaultFramingProfiles(): Record<AspectRatioId, AspectFramingProfile> {
  return {
    "9:16": { aspect: "9:16", panX: 0, panY: 0, zoom: 125 },
    "4:5": { aspect: "4:5", panX: 0, panY: 0, zoom: 112 },
    "1:1": { aspect: "1:1", panX: 0, panY: 0, zoom: 108 },
    "16:9": { aspect: "16:9", panX: 0, panY: 0, zoom: 100 },
  };
}

// 3. Caption Studio: Safe zones, line breaking, speaker styles & collision detection

export type SafeZoneBounds = {
  platform: SocialPlatformTarget;
  topPct: number;
  bottomPct: number;
  rightPct: number;
  leftPct: number;
  label: string;
};

export const PLATFORM_SAFE_ZONES: Record<SocialPlatformTarget, SafeZoneBounds> = {
  tiktok: { platform: "tiktok", topPct: 12, bottomPct: 24, rightPct: 16, leftPct: 6, label: "TikTok UI" },
  reels: { platform: "reels", topPct: 14, bottomPct: 22, rightPct: 14, leftPct: 6, label: "Instagram Reels UI" },
  youtube_shorts: { platform: "youtube_shorts", topPct: 10, bottomPct: 20, rightPct: 14, leftPct: 6, label: "YouTube Shorts UI" },
};

export function breakCaptionLines(text: string, maxCharsPerLine = 26, maxLines = 2): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const limit = Math.max(10, Math.min(48, Math.floor(maxCharsPerLine)));
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= limit) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) {
    const used = lines.join(" ").split(" ").filter(Boolean).length;
    const remainder = words.slice(used).join(" ");
    lines.push(remainder || current);
  }
  return lines.slice(0, maxLines);
}

export type CaptionCollision = {
  cueAId: string;
  cueBId: string;
  overlapSec: number;
  severity: "warning" | "error";
  message: string;
};

export function detectCaptionCollisions(cues: ReadonlyArray<Pick<TranscriptSegment, "id" | "start" | "end" | "text">>): CaptionCollision[] {
  const sorted = [...cues].sort((a, b) => a.start - b.start);
  const issues: CaptionCollision[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (a.end > b.start + 0.02) {
      const overlap = Number((a.end - b.start).toFixed(2));
      issues.push({
        cueAId: a.id,
        cueBId: b.id,
        overlapSec: overlap,
        severity: overlap >= 0.35 ? "error" : "warning",
        message: `Overlaps by ${overlap.toFixed(2)}s between "${a.text.slice(0, 20)}" and "${b.text.slice(0, 20)}"`,
      });
    }
  }
  return issues;
}

export function resolveSpeakerCaptionAccent(speaker: string, index: number): string {
  // Neutral cinema palette — no rainbow neon hues
  const palette = ["#f4f4f4", "#d6be85", "#9bd7b5", "#f2a2a4", "#b8c7d9"];
  if (!speaker.trim()) return palette[0];
  let hash = index;
  for (let i = 0; i < speaker.length; i++) hash = (hash + speaker.charCodeAt(i)) % palette.length;
  return palette[Math.abs(hash) % palette.length];
}
