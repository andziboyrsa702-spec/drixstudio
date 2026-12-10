import assert from "node:assert/strict";
import test from "node:test";
import { getRtmpReconnectDelayMs, RTMP_MAX_RECONNECT_ATTEMPTS } from "../live-reconnect.js";

test("RTMP reconnect uses capped exponential backoff and stops after six attempts", () => {
  assert.deepEqual(
    Array.from({ length: RTMP_MAX_RECONNECT_ATTEMPTS }, (_, index) => getRtmpReconnectDelayMs(index + 1)),
    [1000, 2000, 4000, 8000, 16000, 30000]
  );
  assert.equal(getRtmpReconnectDelayMs(0), null);
  assert.equal(getRtmpReconnectDelayMs(7), null);
  assert.equal(getRtmpReconnectDelayMs(1.5), null);
});
