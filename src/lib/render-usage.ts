import type { Resolution, SavedTimelineItem } from "./types";

const RESOLUTION_ORDER: Resolution[] = ["720p", "1080p", "1440p", "4k"];

export function estimateTimelineRenderSeconds(value: unknown): number | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  let endOfSequence = 0;

  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const clip = entry as Partial<SavedTimelineItem> & Record<string, unknown>;
    const start = typeof clip.startTime === "number" && Number.isFinite(clip.startTime) ? Math.max(0, clip.startTime) : 0;
    const trimStart = typeof clip.trimStart === "number" ? clip.trimStart : Number.NaN;
    const trimEnd = typeof clip.trimEnd === "number" ? clip.trimEnd : Number.NaN;
    const speed = typeof clip.speed === "number" && Number.isFinite(clip.speed) && clip.speed > 0 ? clip.speed : 1;
    if (Number.isFinite(trimStart) && Number.isFinite(trimEnd) && trimEnd > trimStart) {
      endOfSequence = Math.max(endOfSequence, start + (trimEnd - trimStart) / speed);
    }

    const meta = clip.sequenceMeta;
    if (meta && Array.isArray(meta.musicTracks)) {
      for (const track of meta.musicTracks) {
        if (!track || typeof track.startTime !== "number" || typeof track.duration !== "number") continue;
        if (Number.isFinite(track.startTime) && Number.isFinite(track.duration) && track.duration > 0) {
          endOfSequence = Math.max(endOfSequence, track.startTime + track.duration);
        }
      }
    }
  }

  return endOfSequence > 0 ? Math.ceil(endOfSequence) : null;
}

export function resolveTimelineResolution(value: unknown): Resolution {
  if (!Array.isArray(value)) return "1080p";
  let selected: Resolution = "720p";
  let foundResolution = false;
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const meta = (entry as { sequenceMeta?: { resolution?: unknown } }).sequenceMeta;
    const resolution = meta?.resolution;
    if (typeof resolution === "string" && RESOLUTION_ORDER.includes(resolution as Resolution)) {
      if (!foundResolution || RESOLUTION_ORDER.indexOf(resolution as Resolution) > RESOLUTION_ORDER.indexOf(selected)) {
        selected = resolution as Resolution;
      }
      foundResolution = true;
    }
  }
  return foundResolution ? selected : "1080p";
}
