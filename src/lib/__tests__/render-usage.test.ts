import test from "node:test";
import assert from "node:assert/strict";
import { estimateTimelineRenderSeconds, resolveTimelineResolution } from "../render-usage.js";

test("render usage estimate includes clip offsets and playback speed", () => {
  const timeline = [
    { startTime: 0, trimStart: 2, trimEnd: 12, speed: 2 },
    { startTime: 8, trimStart: 0, trimEnd: 6, speed: 1 }
  ];
  assert.equal(estimateTimelineRenderSeconds(timeline), 14);
});

test("render usage estimate includes longer music track tails", () => {
  const timeline = [{ startTime: 0, trimStart: 0, trimEnd: 10, sequenceMeta: {
    musicTracks: [{ startTime: 2, duration: 18 }]
  } }];
  assert.equal(estimateTimelineRenderSeconds(timeline), 20);
});

test("invalid or empty timelines cannot bypass usage metering", () => {
  assert.equal(estimateTimelineRenderSeconds([]), null);
  assert.equal(estimateTimelineRenderSeconds([{ startTime: 0, trimStart: 3, trimEnd: 1 }]), null);
});

test("timeline resolution chooses the highest sequence output profile", () => {
  assert.equal(resolveTimelineResolution([{ sequenceMeta: { resolution: "1080p" } }, { sequenceMeta: { resolution: "4k" } }]), "4k");
  assert.equal(resolveTimelineResolution([{ sequenceMeta: { resolution: "720p" } }]), "720p");
  assert.equal(resolveTimelineResolution([]), "1080p");
});
