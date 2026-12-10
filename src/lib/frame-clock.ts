/**
 * Frame-based sequence clock helpers.
 *
 * Keep editing and preview time aligned to the project's frame grid instead of
 * allowing floating-point seconds to accumulate between UI and media layers.
 */

export const DEFAULT_FRAME_RATE = 30;
export const MAX_FRAME_RATE = 240;

export function normalizeFrameRate(frameRate: number): number {
  if (!Number.isFinite(frameRate) || frameRate <= 0) return DEFAULT_FRAME_RATE;
  return Math.min(MAX_FRAME_RATE, Math.max(1, frameRate));
}

export function secondsToFrames(seconds: number, frameRate = DEFAULT_FRAME_RATE): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.round(seconds * normalizeFrameRate(frameRate));
}

export function framesToSeconds(frame: number, frameRate = DEFAULT_FRAME_RATE): number {
  if (!Number.isFinite(frame) || frame <= 0) return 0;
  return Math.round(frame) / normalizeFrameRate(frameRate);
}

export function quantizeSecondsToFrame(seconds: number, frameRate = DEFAULT_FRAME_RATE): number {
  return framesToSeconds(secondsToFrames(seconds, frameRate), frameRate);
}
