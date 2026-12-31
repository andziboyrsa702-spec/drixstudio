import type { CaptionCue } from "./types";

export function formatTimecode(seconds: number, fps = 30): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalFrames = Math.floor(safe * fps);
  const frames = totalFrames % fps;
  const totalSeconds = Math.floor(totalFrames / fps);
  const secs = totalSeconds % 60;
  const mins = Math.floor(totalSeconds / 60) % 60;
  const hrs = Math.floor(totalSeconds / 3600);
  return [
    String(hrs).padStart(2, "0"),
    String(mins).padStart(2, "0"),
    String(secs).padStart(2, "0"),
    String(frames).padStart(2, "0")
  ].join(":");
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatSrtTimestamp(seconds: number, separator: "," | "."): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const ticks = Math.round(safe * 1000);
  const ms = ticks % 1000;
  const totalSec = Math.floor(ticks / 1000);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60) % 60;
  const h = Math.floor(totalSec / 3600);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}${separator}${String(ms).padStart(3, "0")}`;
}

export function exportToSRT(cues: CaptionCue[]): string {
  return [...cues]
    .sort((a, b) => a.start - b.start)
    .map((cue, idx) => {
      const prefix = cue.speaker ? `${cue.speaker}: ` : "";
      return `${idx + 1}\n${formatSrtTimestamp(cue.start, ",")} --> ${formatSrtTimestamp(cue.end, ",")}\n${prefix}${cue.text}`;
    })
    .join("\n\n");
}

export function exportToVTT(cues: CaptionCue[]): string {
  const body = [...cues]
    .sort((a, b) => a.start - b.start)
    .map(cue => {
      const prefix = cue.speaker ? `<v ${cue.speaker}>` : "";
      return `${formatSrtTimestamp(cue.start, ".")} --> ${formatSrtTimestamp(cue.end, ".")}\n${prefix}${cue.text}`;
    })
    .join("\n\n");
  return `WEBVTT\n\n${body}`;
}

function parseTimestampToSeconds(raw: string): number {
  const clean = raw.trim().replace(",", ".");
  const parts = clean.split(":").map(Number);
  if (parts.some(n => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] ?? 0;
}

export function parseSubtitles(content: string): CaptionCue[] {
  const normalized = content.replace(/\r\n/g, "\n").replace(/^WEBVTT[^\n]*\n+/, "").trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\n{2,}/);
  const cues: CaptionCue[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex(l => l.includes("-->"));
    if (timeIdx === -1) continue;
    const [startRaw, endRaw] = lines[timeIdx].split("-->");
    const start = Number(parseTimestampToSeconds(startRaw).toFixed(3));
    const end = Number(parseTimestampToSeconds((endRaw || "").trim().split(/\s+/)[0] || "0").toFixed(3));
    if (end <= start) continue;

    let text = lines.slice(timeIdx + 1).join(" ").trim();
    let speaker = "";
    const vTag = text.match(/^<v\s+([^>]+)>([\s\S]*)$/);
    if (vTag) {
      speaker = vTag[1].trim();
      text = vTag[2].replace(/<\/v>/g, "").trim();
    } else {
      const colonMatch = text.match(/^([A-Za-z0-9 _.-]{1,28}):\s+(.+)$/);
      if (colonMatch) {
        speaker = colonMatch[1].trim();
        text = colonMatch[2].trim();
      }
    }
    if (!text) continue;
    cues.push({ id: `imp-${cues.length}-${start}`, start, end, speaker, text });
  }
  return cues;
}
