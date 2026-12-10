/** Deterministic RTMP retry policy shared by the publisher and regression tests. */
export const RTMP_MAX_RECONNECT_ATTEMPTS = 6;
export function getRtmpReconnectDelayMs(attempt: number): number | null {
  if (!Number.isInteger(attempt) || attempt < 1 || attempt > RTMP_MAX_RECONNECT_ATTEMPTS) return null;
  return Math.min(30_000, 1_000 * (2 ** (attempt - 1)));
}
