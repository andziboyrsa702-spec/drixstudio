// Pure domain engine for Podcast Studio Pro:
// 1. Director Engine operating modes (Automatic / Assisted / Manual) with reviewable angle recommendations.
// 2. Non-destructive transcript-editing proposals (fillers, silences, speaker rename, search, quote extraction).
// 3. Episode RSS 2.0 XML builder & strict validator (never claims hosted distribution).

import type { PodcastAudioProfile, PodcastCameraProfile, PodcastCutItem, PodcastSlotNumber } from "./podcast-engine.ts";
import { buildAutoSwitchCuts } from "./podcast-engine.ts";
import type { TranscriptSegment } from "./shorts-engine.ts";

export type DirectorMode = "automatic" | "assisted" | "manual";

export type AngleRecommendation = {
  id: string;
  slot: PodcastSlotNumber;
  label: string;
  startSec: number;
  endSec: number;
  reason: "speaker" | "crosstalk" | "silence" | "reaction";
  confidence: number; // 0..100 heuristic confidence
  status: "pending" | "accepted" | "dismissed";
  note: string;
};

export function generateDirectorRecommendations(
  profiles: ReadonlyArray<PodcastAudioProfile>,
  options: {
    mode: DirectorMode;
    stepSec: number;
    minShotSec: number;
    silenceThreshold: number;
    crosstalkToWide: boolean;
    crosstalkRatio: number;
    wideSlot?: PodcastSlotNumber;
  }
): AngleRecommendation[] {
  if (options.mode === "manual") return [];
  const cuts: PodcastCutItem[] = buildAutoSwitchCuts(profiles, {
    stepSec: options.stepSec,
    minShotSec: options.minShotSec,
    silenceThreshold: options.silenceThreshold,
    crosstalkToWide: options.crosstalkToWide,
    crosstalkRatio: options.crosstalkRatio,
    wideSlot: options.wideSlot,
  });

  return cuts.map((cut, idx) => {
    const duration = Math.max(0.5, cut.end - cut.start);
    const isReaction = cut.reason === "speaker" && duration >= 12 && profiles.length >= 2;
    const confidence =
      cut.reason === "crosstalk" ? 86 : cut.reason === "silence" ? 78 : isReaction ? 72 : 84;
    const note =
      cut.reason === "crosstalk"
        ? "Overlapping speech detected — wide shot preserves context."
        : cut.reason === "silence"
          ? "Shared pause — hold wide framing for visual continuity."
          : isReaction
            ? "Long single-speaker segment — consider a brief reaction cut."
            : `Dominant voice activity on ${cut.label}.`;

    return {
      id: `rec-${idx}-${Math.round(cut.start * 10)}`,
      slot: cut.slot,
      label: cut.label,
      startSec: cut.start,
      endSec: cut.end,
      reason: isReaction ? "reaction" : (cut.reason === "manual" ? "speaker" : cut.reason ?? "speaker"),
      confidence,
      status: options.mode === "automatic" ? "accepted" : "pending",
      note,
    };
  });
}

// 2. Non-destructive transcript-editing proposals

export type TranscriptCutProposal = {
  id: string;
  segmentId: string;
  kind: "filler" | "silence_gap" | "repeat";
  startSec: number;
  endSec: number;
  text: string;
  reason: string;
  accepted: boolean;
};

const FILLER_REGEX = /\b(um+|uh+|er+|ah+|you know|i mean|sort of|kind of)\b/gi;

export function detectTranscriptCutProposals(
  segments: ReadonlyArray<TranscriptSegment>,
  minSilenceGapSec = 1.6
): TranscriptCutProposal[] {
  const ordered = [...segments].filter(s => s.end > s.start).sort((a, b) => a.start - b.start);
  const proposals: TranscriptCutProposal[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const seg = ordered[i];
    const matches = seg.text.match(FILLER_REGEX);
    if (matches && matches.length > 0) {
      proposals.push({
        id: `filler-${seg.id}-${i}`,
        segmentId: seg.id,
        kind: "filler",
        startSec: Number(seg.start.toFixed(2)),
        endSec: Number(seg.end.toFixed(2)),
        text: matches.slice(0, 4).join(", "),
        reason: `Contains ${matches.length} filler phrase${matches.length === 1 ? "" : "s"} — review before trimming.`,
        accepted: false,
      });
    }

    if (i < ordered.length - 1) {
      const gap = ordered[i + 1].start - seg.end;
      if (gap >= minSilenceGapSec) {
        proposals.push({
          id: `gap-${seg.id}-${i}`,
          segmentId: seg.id,
          kind: "silence_gap",
          startSec: Number((seg.end + 0.25).toFixed(2)),
          endSec: Number((ordered[i + 1].start - 0.2).toFixed(2)),
          text: `${gap.toFixed(1)}s pause`,
          reason: `Silence gap of ${gap.toFixed(1)}s between consecutive lines.`,
          accepted: false,
        });
      }
    }
  }

  return proposals.filter(p => p.endSec > p.startSec);
}

export function renameSpeakerInTranscript(
  segments: ReadonlyArray<TranscriptSegment>,
  oldSpeaker: string,
  newSpeaker: string
): TranscriptSegment[] {
  const from = oldSpeaker.trim();
  const to = newSpeaker.trim();
  if (!from || !to) return [...segments];
  return segments.map(s => (s.speaker.trim() === from ? { ...s, speaker: to } : s));
}

export function searchTranscript(
  segments: ReadonlyArray<TranscriptSegment>,
  query: string
): TranscriptSegment[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...segments];
  return segments.filter(
    s => s.text.toLowerCase().includes(q) || s.speaker.toLowerCase().includes(q)
  );
}

export function extractNotableQuotes(
  segments: ReadonlyArray<TranscriptSegment>,
  maxQuotes = 6
): Array<{ id: string; startSec: number; endSec: number; speaker: string; text: string }> {
  return [...segments]
    .filter(s => {
      const wc = s.text.trim().split(/\s+/).length;
      return wc >= 8 && wc <= 36 && /[.!?"]/.test(s.text);
    })
    .sort((a, b) => {
      const score = (t: string) =>
        (t.includes("?") ? 2 : 0) +
        (t.includes("!") ? 1 : 0) +
        (/\b(lesson|truth|never|always|important|remember|problem|secret)\b/i.test(t) ? 3 : 0);
      return score(b.text) - score(a.text);
    })
    .slice(0, maxQuotes)
    .map(s => ({
      id: `quote-${s.id}`,
      startSec: Number(s.start.toFixed(2)),
      endSec: Number(s.end.toFixed(2)),
      speaker: s.speaker || "Speaker",
      text: s.text.trim(),
    }));
}

// 3. Episode RSS 2.0 XML builder & strict validator

export type PodcastEpisodeMetadata = {
  title: string;
  description: string;
  author: string;
  seasonNumber?: number | null;
  episodeNumber?: number | null;
  explicit: boolean;
  durationSec?: number;
  hasArtwork: boolean;
  hasAudioExport: boolean;
  audioUrl?: string;
  showTitle?: string;
  websiteUrl?: string;
};

export function validatePodcastRssMetadata(meta: PodcastEpisodeMetadata): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!meta.title.trim()) issues.push("Episode title is required.");
  if (meta.description.trim().length < 20) issues.push("Episode description should be at least 20 characters.");
  if (!meta.author.trim()) issues.push("Author / host name is required for podcast directories.");
  if (!meta.hasArtwork) issues.push("Show artwork is missing (recommended 3000×3000 px JPG/PNG).");
  if (!meta.hasAudioExport) issues.push("Render or attach a final MP3/WAV master export before publishing to a host.");
  if (!meta.audioUrl) issues.push("Public enclosure URL requires an external podcast host (DRIX Studio does not host public RSS feeds yet).");
  if (!meta.durationSec || meta.durationSec <= 0) issues.push("Episode duration is missing.");
  return { valid: issues.length === 0, issues };
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function buildRssEpisodeItemXml(meta: PodcastEpisodeMetadata): string {
  const secs = Math.max(0, Math.round(meta.durationSec ?? 0));
  const hh = String(Math.floor(secs / 3600)).padStart(2, "0");
  const mm = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  const enclosureUrl = meta.audioUrl?.trim() || "https://YOUR-HOST.example/episode.mp3";
  return [
    `<item>`,
    `  <title>${escapeXml(meta.title.trim() || "Untitled Episode")}</title>`,
    `  <description>${escapeXml(meta.description.trim())}</description>`,
    `  <itunes:author>${escapeXml(meta.author.trim() || "DRIX Studio Creator")}</itunes:author>`,
    meta.seasonNumber ? `  <itunes:season>${Math.floor(meta.seasonNumber)}</itunes:season>` : null,
    meta.episodeNumber ? `  <itunes:episode>${Math.floor(meta.episodeNumber)}</itunes:episode>` : null,
    `  <itunes:explicit>${meta.explicit ? "true" : "false"}</itunes:explicit>`,
    `  <itunes:duration>${hh}:${mm}:${ss}</itunes:duration>`,
    `  <enclosure url="${escapeXml(enclosureUrl)}" length="0" type="audio/mpeg" />`,
    `</item>`,
  ].filter(Boolean).join("\n");
}

export function assignCameraLabels(cameras: ReadonlyArray<PodcastCameraProfile>): string[] {
  return cameras.map(c => c.speakerName.trim() || c.label || `Camera ${c.slot}`);
}
