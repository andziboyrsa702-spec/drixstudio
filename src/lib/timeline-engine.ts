export type VideoTrackId = "V1" | "V2" | "V3";
export type TimelineTrackId = VideoTrackId | "A1" | "A2" | "A3";

export type TimelinePlacement = {
  id: string;
  trackId: VideoTrackId;
  startTime: number;
  duration: number;
};

export type TimelineTrackLayout<T extends TimelinePlacement> = {
  trackId: VideoTrackId;
  clips: Array<T & { endTime: number }>;
};

export const VIDEO_TRACKS: readonly VideoTrackId[] = ["V1", "V2", "V3"];
export const AUDIO_TRACKS = ["A1", "A2", "A3"] as const;

export function normalizeTimelinePlacements<T extends Partial<TimelinePlacement> & { id: string; duration: number }>(
  items: T[]
): Array<T & TimelinePlacement> {
  let cursor = 0;
  return items.map(item => {
    const startTime = Number.isFinite(item.startTime) ? Math.max(0, Number(item.startTime)) : cursor;
    const duration = Math.max(0, Number(item.duration) || 0);
    cursor = Math.max(cursor, startTime + duration);
    return {
      ...item,
      trackId: VIDEO_TRACKS.includes(item.trackId as VideoTrackId) ? item.trackId as VideoTrackId : "V1",
      startTime,
      duration
    };
  });
}

export function getTimelineTrackLayout<T extends TimelinePlacement>(
  items: T[]
): TimelineTrackLayout<T>[] {
  return VIDEO_TRACKS.map(trackId => ({
    trackId,
    clips: items
      .filter(item => item.trackId === trackId)
      .slice()
      .sort((a, b) => a.startTime - b.startTime)
      .map(item => ({ ...item, endTime: item.startTime + item.duration }))
  }));
}

/** Returns a clamped transition envelope for a transition of the requested duration. */
export function getTransitionProgress(elapsedSec: number, durationSec = 0.6): number {
  if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) return 0;
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 1;
  return Math.max(0, Math.min(1, elapsedSec / durationSec));
}

export function getTimelineDuration(items: TimelinePlacement[]): number {
  return items.reduce((end, item) => Math.max(end, item.startTime + item.duration), 0);
}

export function snapTimelineTime(
  value: number,
  candidates: number[],
  threshold: number
): number {
  const nearest = candidates.reduce<number | null>((best, point) => {
    if (best === null || Math.abs(point - value) < Math.abs(best - value)) return point;
    return best;
  }, null);
  return nearest !== null && Math.abs(nearest - value) <= threshold ? nearest : value;
}

export function moveTimelinePlacement<T extends TimelinePlacement>(
  items: T[],
  id: string,
  patch: Partial<Pick<TimelinePlacement, "trackId" | "startTime">>,
  snapThreshold = 0
): T[] {
  const moving = items.find(item => item.id === id);
  if (!moving) return items;
  const candidates = items
    .filter(item => item.id !== id && item.trackId === (patch.trackId ?? moving.trackId))
    .flatMap(item => [item.startTime, item.startTime + item.duration]);
  const proposed = Math.max(0, patch.startTime ?? moving.startTime);
  const startTime = snapThreshold > 0
    ? snapTimelineTime(proposed, candidates, snapThreshold)
    : proposed;
  return items.map(item => item.id === id
    ? { ...item, ...patch, startTime }
    : item
  );
}

export function rippleDeletePlacement<T extends TimelinePlacement>(
  items: T[],
  id: string
): T[] {
  const removed = items.find(item => item.id === id);
  if (!removed) return items;
  const cutAt = removed.startTime;
  const shiftBy = removed.duration;
  return items
    .filter(item => item.id !== id)
    .map(item => item.trackId === removed.trackId && item.startTime >= cutAt + shiftBy
      ? { ...item, startTime: item.startTime - shiftBy }
      : item
    );
}


export type AudioTrackId = typeof AUDIO_TRACKS[number];
export type AnyTimelineTrackId = TimelineTrackId;

export type ScheduledTimelineItem = {
  id: string;
  trackId: AnyTimelineTrackId;
  startTime: number;
  duration: number;
  endTime: number;
};

export function resolveTimelineSchedule<T extends {
  id: string;
  trackId?: AnyTimelineTrackId;
  startTime?: number;
  duration: number;
}>(items: T[]): Array<T & ScheduledTimelineItem> {
  return items
    .map((item, index) => {
      const trackId = item.trackId && [...VIDEO_TRACKS, ...AUDIO_TRACKS].includes(item.trackId as never)
        ? item.trackId as AnyTimelineTrackId
        : "V1";
      const startTime = Number.isFinite(item.startTime) ? Math.max(0, Number(item.startTime)) : 0;
      const duration = Math.max(0, Number.isFinite(item.duration) ? item.duration : 0);
      return { ...item, trackId, startTime, duration, endTime: startTime + duration, __order: index };
    })
    .sort((a, b) => a.startTime - b.startTime || a.__order - b.__order)
    .map(({ __order: _order, ...item }) => item as T & ScheduledTimelineItem);
}

export function getActiveTimelineItems<T extends ScheduledTimelineItem>(
  items: T[],
  time: number,
  trackIds?: AnyTimelineTrackId[]
): T[] {
  return items.filter(item =>
    (!trackIds || trackIds.includes(item.trackId)) &&
    time >= item.startTime &&
    time < item.endTime
  );
}

export function getTrackEndTime(items: Array<Pick<ScheduledTimelineItem, "trackId" | "endTime">>, trackId: AnyTimelineTrackId): number {
  return items.reduce((end, item) => item.trackId === trackId ? Math.max(end, item.endTime) : end, 0);
}

export type KeyframeTransform = { x: number; y: number; scale: number };

/** Shared transform interpolation used by preview and export render paths. */
export function interpolateKeyframeTransform(
  start: KeyframeTransform,
  end: KeyframeTransform,
  progress: number
): KeyframeTransform {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  return {
    x: start.x + (end.x - start.x) * p,
    y: start.y + (end.y - start.y) * p,
    scale: start.scale + (end.scale - start.scale) * p
  };
}
