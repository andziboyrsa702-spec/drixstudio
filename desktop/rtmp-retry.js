const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000];

function nextRtmpRetryDelay(attempt) {
  const index = Math.max(0, Math.min(RETRY_DELAYS_MS.length - 1, Math.floor(attempt) - 1));
  return RETRY_DELAYS_MS[index];
}

function shouldRetryRtmpDestination({ intentionalStop = false, exitCode = 1, attempt = 0, maxRetries = 4 } = {}) {
  return !intentionalStop && exitCode !== 0 && attempt < maxRetries;
}

function selectRtmpReplayChunks(firstChunk, recentChunks, now = Date.now(), windowMs = 2500, maxBytes = 8 * 1024 * 1024) {
  const selected = [];
  let bytes = 0;
  if (Buffer.isBuffer(firstChunk) && firstChunk.length > 0 && firstChunk.length <= maxBytes) {
    selected.push(firstChunk);
    bytes += firstChunk.length;
  }
  const recent = recentChunks.filter(item =>
    item && Buffer.isBuffer(item.chunk) && Number.isFinite(item.at) &&
    now - item.at <= windowMs && item.chunk.length > 0
  );
  for (let index = recent.length - 1; index >= 0; index--) {
    const chunk = recent[index].chunk;
    if (bytes + chunk.length > maxBytes) continue;
    selected.splice(firstChunk ? 1 : 0, 0, chunk);
    bytes += chunk.length;
  }
  return selected;
}

module.exports = { nextRtmpRetryDelay, shouldRetryRtmpDestination, selectRtmpReplayChunks };
