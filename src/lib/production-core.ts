/** Shared production contracts. All timestamps are project seconds, not playback wall time. */
export const PROJECT_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export type StudioModule = "editor" | "audio" | "live" | "podcast" | "shorts" | "media";
export function studioProjectHref(module: StudioModule, projectId: string): string {
  if (!PROJECT_ID_RE.test(projectId)) throw Error("Invalid project ID.");
  const id = encodeURIComponent(projectId);
  return module === "editor" ? "/editor/" + id : "/" + module + "?project=" + id;
}
export function selectProjectId(projects: readonly {id:string}[], requested?: string): string {
  return projects.find(p => p.id === requested)?.id ?? projects[0]?.id ?? "";
}
export function scopedDraftKey(base: string, userId: string, projectId?: string): string {
  if (!PROJECT_ID_RE.test(userId)) throw Error("Invalid studio user.");
  if (projectId && !PROJECT_ID_RE.test(projectId)) throw Error("Invalid project.");
  return base + "." + userId + "." + (projectId || "unassigned");
}
/** Avoid accumulation of rounded floating frame durations when converting absolute timeline positions. */
export function projectFrame(seconds: number, fps: number): number {
  if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(fps) || fps <= 0 || fps > 240) throw Error("Invalid project time.");
  const frame = Math.round(seconds * fps);
  if (!Number.isSafeInteger(frame)) throw Error("Project frame out of range.");
  return frame;
}
export function sampleAtFrame(frame: number, fps: number, sampleRate = 48000): number {
  if (!Number.isSafeInteger(frame) || frame < 0 || !Number.isFinite(fps) || fps <= 0 || !Number.isSafeInteger(sampleRate) || sampleRate <= 0) throw Error("Invalid clock format.");
  const sample = Math.round(frame * sampleRate / fps);
  if (!Number.isSafeInteger(sample)) throw Error("Sample position out of range.");
  return sample;
}
export function sourceRangeValid(start: number, end: number, durationMs?: number | null, maxSeconds = Infinity): boolean {
  return Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start &&
    end - start <= maxSeconds && (durationMs == null || durationMs <= 0 || end <= durationMs / 1000 + .05);
}
export function recordingFormat(mime: string): { mime: string; extension: string } {
  const type = mime.toLowerCase().split(";")[0].trim();
  if (type === "video/webm") return {mime:type, extension:"webm"};
  if (type === "video/mp4") return {mime:type, extension:"mp4"};
  throw Error("Unsupported recording container. Keep the original recovery file.");
}
/** Explicit capability states; unknown does not mean supported. */
export type CapabilityStatus = "available" | "requires-setup" | "unavailable" | "experimental";
