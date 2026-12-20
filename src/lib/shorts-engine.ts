export type TranscriptWord = {
  word: string;
  start: number;
  end: number;
};

export type TranscriptSegment = {
  id: string;
  start: number;
  end: number;
  speaker: string;
  text: string;
  words?: TranscriptWord[];
};

export type TranscriptHighlight = {
  id: string;
  title: string;
  hook: string;
  start: number;
  end: number;
  score: number;
  signals: string[];
  captions: TranscriptSegment[];
};

const SIGNAL_TERMS = [
  "because", "here is", "here's", "the truth", "important", "mistake", "why",
  "how to", "secret", "never", "always", "imagine", "remember", "the reason",
  "what happened", "the problem", "the answer", "lesson", "learned", "result",
  "first time", "finally", "but", "however", "actually", "surprising"
];

function words(value: string): string[] {
  return value.toLowerCase().match(/[a-z0-9']+/g) ?? [];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function scoreWindow(segments: TranscriptSegment[]): { score: number; signals: string[] } {
  const text = segments.map(segment => segment.text).join(" ").trim();
  const tokens = words(text);
  const normalized = text.toLowerCase();
  const signals: string[] = [];
  let score = 35;

  const termHits = SIGNAL_TERMS.filter(term => normalized.includes(term));
  if (termHits.length) {
    score += Math.min(22, termHits.length * 6);
    signals.push("Strong language / emphasis");
  }
  if (/[?]/.test(text) || /\b(why|how|what|when|where|who)\b/i.test(text)) {
    score += 10;
    signals.push("Question or curiosity hook");
  }
  if (/[!]/.test(text)) {
    score += 5;
    signals.push("Emphatic delivery");
  }
  const speakerCount = new Set(segments.map(segment => segment.speaker).filter(Boolean)).size;
  if (speakerCount > 1) {
    score += Math.min(12, (speakerCount - 1) * 6);
    signals.push("Speaker interaction");
  }
  // Fixed regex: single \s matches actual whitespace (previously double-escaped \\s!)
  const sentenceEnds = (text.match(/[.!?](?:\s|$)/g) ?? []).length;
  if (sentenceEnds >= 2) {
    score += 7;
    signals.push("Complete thought");
  }
  const duration = Math.max(1, segments[segments.length - 1].end - segments[0].start);
  const wordsPerMinute = (tokens.length / duration) * 60;
  if (wordsPerMinute >= 90 && wordsPerMinute <= 230) {
    score += 8;
    signals.push("Good speech density");
  } else if (wordsPerMinute > 280) {
    score -= 5;
    signals.push("Dense speech");
  }
  if (tokens.length >= 18) score += 5;
  else score -= 12;

  return { score: Math.round(clamp(score, 0, 100)), signals };
}

function makeHook(text: string): string {
  // Fixed regex: single \s matches real whitespace and splits sentences cleanly
  const clean = text.replace(/\s+/g, " ").trim();
  const firstThought = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
  return firstThought.length > 92 ? `${firstThought.slice(0, 89).trimEnd()}…` : firstThought;
}

/**
 * Builds ranked, non-destructive candidate windows from a real transcript.
 * Preserves word-level timings (shifted relative to each clip's start) for karaoke captions.
 */
export function buildTranscriptHighlights(
  source: TranscriptSegment[],
  targetSeconds: number,
  maxCandidates = 12
): TranscriptHighlight[] {
  const target = clamp(Number.isFinite(targetSeconds) ? targetSeconds : 30, 10, 180);
  const segments = source
    .filter(segment =>
      Number.isFinite(segment.start) &&
      Number.isFinite(segment.end) &&
      segment.start >= 0 &&
      segment.end > segment.start &&
      typeof segment.text === "string" &&
      segment.text.trim().length > 0
    )
    .sort((a, b) => a.start - b.start);

  if (!segments.length) return [];

  const candidates: TranscriptHighlight[] = [];
  const stride = Math.max(1, Math.floor(segments.length / Math.max(3, maxCandidates * 2)));

  for (let i = 0; i < segments.length; i += stride) {
    const window: TranscriptSegment[] = [];
    const start = Math.max(0, segments[i].start - 0.65);
    for (let j = i; j < segments.length; j += 1) {
      if (segments[j].end - start > target) break;
      window.push(segments[j]);
    }
    if (!window.length) continue;

    const end = Math.min(window[window.length - 1].end + 0.55, start + target);
    if (end - start < Math.min(8, target * 0.55)) continue;
    const { score, signals } = scoreWindow(window);
    const transcriptText = window.map(segment => segment.text).join(" ");
    const captions = window.map((segment, index) => {
      const shiftedStart = Math.max(0, Number((segment.start - start).toFixed(2)));
      const shiftedEnd = Math.max(shiftedStart + 0.1, Number((Math.min(segment.end, end) - start).toFixed(2)));
      const shiftedWords = Array.isArray(segment.words)
        ? segment.words
            .filter(w => w.end > start && w.start < end)
            .map(w => ({
              word: w.word,
              start: Math.max(0, Number((w.start - start).toFixed(2))),
              end: Math.max(0.05, Number((Math.min(w.end, end) - start).toFixed(2)))
            }))
        : undefined;
      return {
        ...segment,
        id: segment.id || `caption-${i}-${index}`,
        start: shiftedStart,
        end: shiftedEnd,
        ...(shiftedWords && shiftedWords.length > 0 ? { words: shiftedWords } : {})
      };
    }).filter(cue => cue.end > cue.start);

    candidates.push({
      id: `transcript-${Math.round(start * 100)}-${i}`,
      title: `Highlight · ${makeHook(transcriptText).slice(0, 42)}`,
      hook: makeHook(transcriptText),
      start: Number(start.toFixed(2)),
      end: Number(end.toFixed(2)),
      score,
      signals,
      captions
    });
  }

  const ranked = candidates.sort((a, b) => b.score - a.score);
  const selected: TranscriptHighlight[] = [];
  for (const candidate of ranked) {
    const overlaps = selected.some(existing => {
      const intersection = Math.max(0, Math.min(existing.end, candidate.end) - Math.max(existing.start, candidate.start));
      const union = Math.max(existing.end, candidate.end) - Math.min(existing.start, candidate.start);
      return union > 0 && intersection / union > 0.58;
    });
    if (!overlaps) selected.push(candidate);
    if (selected.length >= maxCandidates) break;
  }
  return selected.sort((a, b) => a.start - b.start);
}

const STOP_WORDS = new Set([
  "this", "that", "with", "from", "your", "have", "they", "what", "when", "where", "which",
  "their", "there", "about", "would", "could", "should", "into", "more", "some", "very",
  "just", "like", "know", "really", "actually", "going", "been", "because", "then", "than",
  "here", "will", "them", "these", "those", "does", "were", "only", "also", "ever", "most"
]);

/**
 * Generates a ready-to-paste social post caption and relevant hashtags for TikTok / Reels / YT Shorts.
 */
export function buildSocialPostPackage(input: {
  title: string;
  hook: string;
  captions: ReadonlyArray<Pick<TranscriptSegment, "text">>;
}): { caption: string; hashtags: string[] } {
  const cleanHook = (input.hook || input.title).replace(/\s+/g, " ").trim();
  const bodyText = input.captions.map(c => c.text).join(" ").toLowerCase();
  const freq = new Map<string, number>();
  for (const token of words(bodyText)) {
    const cleaned = token.replace(/[^a-z0-9]/g, "");
    if (cleaned.length < 4 || STOP_WORDS.has(cleaned)) continue;
    freq.set(cleaned, (freq.get(cleaned) ?? 0) + 1);
  }
  const topWords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([w]) => `#${w}`);
  const hashtags = Array.from(new Set([...topWords, "#shorts", "#reels", "#creator"])).slice(0, 6);
  return {
    caption: `${cleanHook}\n\n${hashtags.join(" ")}`,
    hashtags
  };
}

/**
 * Converts a normalized face center X (0..1) into Shorts Factory panX (-40..40%).
 */
export function faceCenterToPanX(cx: number): number {
  const safe = clamp(Number.isFinite(cx) ? cx : 0.5, 0.05, 0.95);
  return Math.round(clamp((0.5 - safe) * 80, -40, 40));
}
