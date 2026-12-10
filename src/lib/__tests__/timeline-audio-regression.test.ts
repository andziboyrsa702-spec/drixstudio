import assert from "node:assert/strict";
import testCase from "node:test";
import { processSidechainCompression } from "../sidechain-dsp.js";
import {
  getActiveTimelineItems,
  getTimelineDuration,
  interpolateKeyframeTransform,
  moveTimelinePlacement,
  normalizeTimelinePlacements,
  resolveTimelineSchedule,
  rippleDeletePlacement,
  snapTimelineTime
} from "../timeline-engine.js";

testCase("timeline normalization clamps invalid positions and preserves intentional gaps", () => {
  const result = normalizeTimelinePlacements([
    { id: "a", trackId: "V1" as const, startTime: -2, duration: 3 },
    { id: "b", trackId: "V2" as const, startTime: 8, duration: 2 },
    { id: "c", duration: 1 }
  ]);
  assert.deepEqual(result.map(item => [item.trackId, item.startTime, item.duration]), [
    ["V1", 0, 3], ["V2", 8, 2], ["V1", 10, 1]
  ]);
});

testCase("timeline move snaps to nearest edge without mutating the original list", () => {
  const items = [
    { id: "a", trackId: "V1" as const, startTime: 0, duration: 4 },
    { id: "b", trackId: "V1" as const, startTime: 8, duration: 2 }
  ];
  const moved = moveTimelinePlacement(items, "b", { startTime: 4.12 }, 0.2);
  assert.equal(moved[1].startTime, 4);
  assert.equal(items[1].startTime, 8);
  assert.equal(snapTimelineTime(5, [0, 4.9, 8], 0.2), 4.9);
});

testCase("ripple delete shifts only later clips on the deleted clip's track", () => {
  const items = [
    { id: "cut", trackId: "V1" as const, startTime: 2, duration: 3 },
    { id: "later", trackId: "V1" as const, startTime: 8, duration: 2 },
    { id: "overlay", trackId: "V2" as const, startTime: 8, duration: 2 }
  ];
  const result = rippleDeletePlacement(items, "cut");
  assert.equal(result.find(item => item.id === "later")?.startTime, 5);
  assert.equal(result.find(item => item.id === "overlay")?.startTime, 8);
  assert.equal(getTimelineDuration(result), 10);
});

testCase("schedule uses half-open clip intervals and keeps simultaneous layers", () => {
  const schedule = resolveTimelineSchedule([
    { id: "base", trackId: "V1" as const, startTime: 0, duration: 5 },
    { id: "overlay", trackId: "V2" as const, startTime: 2, duration: 2 }
  ]);
  assert.deepEqual(getActiveTimelineItems(schedule, 2).map(item => item.id), ["base", "overlay"]);
  assert.deepEqual(getActiveTimelineItems(schedule, 4).map(item => item.id), ["base"]);
  assert.deepEqual(getActiveTimelineItems(schedule, 5), []);
});

testCase("sidechain compression ducks program audio from an external key signal", () => {
  const sampleRate = 48000;
  const length = 4800;
  const program = { left: new Float32Array(length).fill(0.5), right: new Float32Array(length).fill(0.5), sampleRate };
  const key = { left: new Float32Array(length), right: new Float32Array(length), sampleRate };
  key.left.fill(1, 1200, 3600);
  key.right.fill(1, 1200, 3600);
  const output = processSidechainCompression(program, key, {
    thresholdDb: -24, ratio: 8, attackMs: 1, releaseMs: 20, kneeDb: 0
  });
  const before = Math.abs(output.left[600]);
  const during = Math.abs(output.left[2400]);
  const after = Math.abs(output.left[4500]);
  assert.ok(during < before * 0.4, `expected ducking: before=${before}, during=${during}`);
  assert.ok(after > during);
  assert.equal(output.right[2400], output.left[2400]);
  assert.equal(program.left[2400], 0.5, "program buffer must remain unchanged");
});

testCase("sidechain processing remains finite for malformed samples and bounded settings", () => {
  const program = { left: new Float32Array([0.5, Number.NaN, 0.25]), right: new Float32Array([0.5, 0.2, 0.25]), sampleRate: 44100 };
  const key = { left: new Float32Array([0, 1, 0]), right: new Float32Array([0, 1, 0]), sampleRate: 44100 };
  const output = processSidechainCompression(program, key, {
    thresholdDb: Number.NaN, ratio: 100, attackMs: -1, releaseMs: 0
  });
  assert.ok([...output.left, ...output.right].every(Number.isFinite));
});

testCase("keyframe transform interpolation clamps progress and matches preview/export math", () => {
  const start = { x: 0, y: -10, scale: 100 };
  const end = { x: 40, y: 30, scale: 150 };
  assert.deepEqual(interpolateKeyframeTransform(start, end, 0), start);
  assert.deepEqual(interpolateKeyframeTransform(start, end, 0.5), { x: 20, y: 10, scale: 125 });
  assert.deepEqual(interpolateKeyframeTransform(start, end, 2), end);
  assert.deepEqual(interpolateKeyframeTransform(start, end, Number.NaN), start);
});
