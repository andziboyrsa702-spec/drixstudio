import assert from "node:assert/strict";
import { test } from "node:test";
import {
  breakCaptionLines,
  defaultFramingProfiles,
  detectCaptionCollisions,
  evaluateEditorialMoment,
  interpolateFaceTrack,
  PLATFORM_SAFE_ZONES,
} from "../shorts-editorial-engine.ts";

test("evaluateEditorialMoment scores Q&A, speaker turns and complete thoughts cleanly", () => {
  const result = evaluateEditorialMoment([
    { id: "1", start: 0, end: 3.5, speaker: "Host", text: "Why do most creators lose viewers in three seconds?" },
    { id: "2", start: 3.6, end: 11.2, speaker: "Guest", text: "Because the opening fails to state the problem clearly. That is the lesson that changed everything." },
  ]);
  assert.equal(result.qaExchangeDetected, true);
  assert.equal(result.speakerTurns, 1);
  assert.equal(result.completeThought, true);
  assert.ok(result.score >= 70);
  assert.ok(result.reasons.length >= 3);
});

test("interpolateFaceTrack smoothly follows keyframes and handles hard speaker switches", () => {
  const kf = [
    { timeSec: 0, cx: 0.25, cy: 0.35, zoom: 120, speaker: "Host", source: "detected" as const },
    { timeSec: 2, cx: 0.75, cy: 0.4, zoom: 140, speaker: "Host", source: "manual" as const },
  ];
  const mid = interpolateFaceTrack(kf, 1);
  assert.ok(Math.abs(mid.cx - 0.5) < 0.01);
  assert.ok(Math.abs(mid.zoom - 130) < 0.5);

  const fastSwitch = interpolateFaceTrack(
    [
      { timeSec: 0, cx: 0.2, cy: 0.35, zoom: 120, speaker: "Host", source: "detected" },
      { timeSec: 0.4, cx: 0.8, cy: 0.35, zoom: 125, speaker: "Guest", source: "detected" },
    ],
    0.1
  );
  assert.equal(fastSwitch.cx, 0.2);
  assert.equal(fastSwitch.speaker, "Host");
});

test("defaultFramingProfiles exposes all four aspect ratios", () => {
  const profiles = defaultFramingProfiles();
  assert.equal(profiles["9:16"].aspect, "9:16");
  assert.equal(profiles["4:5"].aspect, "4:5");
  assert.equal(profiles["1:1"].aspect, "1:1");
  assert.equal(profiles["16:9"].aspect, "16:9");
});

test("breakCaptionLines wraps cleanly and detectCaptionCollisions catches overlaps", () => {
  const lines = breakCaptionLines("Great storytelling keeps every viewer engaged from the very first frame.", 24, 2);
  assert.equal(lines.length, 2);
  assert.ok(lines[0].length <= 24);

  const collisions = detectCaptionCollisions([
    { id: "a", start: 0, end: 2.5, text: "First caption line" },
    { id: "b", start: 2.0, end: 4.0, text: "Overlapping caption" },
  ]);
  assert.equal(collisions.length, 1);
  assert.equal(collisions[0].severity, "error");
  assert.equal(collisions[0].overlapSec, 0.5);
  assert.ok(PLATFORM_SAFE_ZONES.tiktok.bottomPct > 0);
});
