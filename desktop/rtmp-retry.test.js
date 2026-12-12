const test = require("node:test");
const assert = require("node:assert/strict");
const {
  nextRtmpRetryDelay,
  shouldRetryRtmpDestination,
  selectRtmpReplayChunks
} = require("./rtmp-retry.js");

test("RTMP reconnect backoff is bounded and exponential", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(nextRtmpRetryDelay), [1000, 2000, 4000, 8000, 8000]);
});

test("intentional stops and clean exits never retry", () => {
  assert.equal(shouldRetryRtmpDestination({ intentionalStop: true, exitCode: 1, attempt: 0 }), false);
  assert.equal(shouldRetryRtmpDestination({ exitCode: 0, attempt: 0 }), false);
});

test("unexpected exits retry only up to the configured limit", () => {
  assert.equal(shouldRetryRtmpDestination({ exitCode: 1, attempt: 0, maxRetries: 4 }), true);
  assert.equal(shouldRetryRtmpDestination({ exitCode: 1, attempt: 3, maxRetries: 4 }), true);
  assert.equal(shouldRetryRtmpDestination({ exitCode: 1, attempt: 4, maxRetries: 4 }), false);
});

test("reconnect replay is time-bounded and memory-bounded", () => {
  const first = Buffer.from("header");
  const chunks = [
    { at: 7000, chunk: Buffer.from("old") },
    { at: 9900, chunk: Buffer.from("recent-a") },
    { at: 9950, chunk: Buffer.from("recent-b") }
  ];
  const selected = selectRtmpReplayChunks(first, chunks, 10000, 2000, 64);
  assert.deepEqual(selected.map(chunk => chunk.toString()), ["header", "recent-a", "recent-b"]);
  assert.deepEqual(selectRtmpReplayChunks(first, chunks, 10000, 2000, 10).map(x => x.toString()), ["header"]);
});
