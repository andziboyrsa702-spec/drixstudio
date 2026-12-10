import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { buildAnimatedTransformFilters, buildClipCompositeVideoFilters, isVideoClipAudioMuted } from "../dist/render-filters.js";

test("composition keeps chroma-key alpha through the multi-track overlay graph", () => {
  const filters = buildClipCompositeVideoFilters({
    chromaKey: { enabled: true, color: "#00ff00", similarity: 0.3, blend: 0.1 },
    transform: { opacity: 70 },
    transitionIn: "cross-dissolve"
  }, 2.5, 1.2);
  assert.match(filters, /setpts=PTS-STARTPTS\+2\.5000\/TB/);
  assert.match(filters, /format=yuva420p/);
  assert.match(filters, /chromakey=0x00ff00:0\.30:0\.10/);
  assert.match(filters, /fade=t=in:st=0:d=0.400:alpha=1/);
  assert.ok(filters.indexOf("fade=") < filters.indexOf("setpts="), "clip-local alpha fade must run before absolute timeline timestamp shift");
  assert.match(filters, /lut=a='val\*0\.700'/);
});

test("composition validates key colour and clamps opacity and key controls", () => {
  const filters = buildClipCompositeVideoFilters({
    chromaKey: { enabled: true, color: "not-a-hex", similarity: 8, blend: -2 },
    transform: { opacity: -20 },
    transitionIn: "cross-dissolve"
  }, Number.NaN, 0.3);
  assert.match(filters, /setpts=PTS-STARTPTS\+0\.0000\/TB/);
  assert.match(filters, /chromakey=0x00b140:0\.55:0\.00/);
  assert.match(filters, /fade=t=in:st=0:d=0\.100:alpha=1/);
  assert.match(filters, /lut=a='val\*0\.000'/);
});

test("dip-to-black and no-transition clips do not receive cross-dissolve alpha fades", () => {
  const dip = buildClipCompositeVideoFilters({ transitionIn: "dip-to-black" }, 0, 1.5);
  const none = buildClipCompositeVideoFilters({ transitionIn: "none" }, 0, 1.5);
  assert.doesNotMatch(dip, /fade=/);
  assert.doesNotMatch(none, /fade=/);
});

test("video clip audio follows its matching A1, A2 or A3 mute control", () => {
  const states = { a1Muted: true, a2Muted: false, a3Muted: true };
  assert.equal(isVideoClipAudioMuted("V1", states), true);
  assert.equal(isVideoClipAudioMuted("V2", states), false);
  assert.equal(isVideoClipAudioMuted("V3", states), true);
  assert.equal(isVideoClipAudioMuted("V3", {}), false);
});


test("animated transform builds frame-evaluated scale and position expressions", () => {
  const filters = buildAnimatedTransformFilters({
    transform: { scale: 100, x: -10, y: 5 },
    keyframes: { enabled: true, endScale: 150, endX: 20, endY: -5 }
  }, 1920, 1080, 30, 4);
  assert.ok(filters);
  assert.equal(filters[0], "fps=30.0000");
  assert.match(filters[1], /scale=1920:1080:force_original_aspect_ratio=decrease/);
  assert.match(filters[3], /scale=w='/);
  assert.match(filters[3], /eval=frame/);
  assert.match(filters[4], /pad=w='max\(iw/);
  assert.match(filters[5], /crop=1920:1080/);
  assert.match(filters[3], /n\//);
});

test("disabled or missing keyframes preserve the static transform path", () => {
  assert.equal(buildAnimatedTransformFilters({ transform: { scale: 100 } }, 1920, 1080, 30, 4), null);
  assert.equal(buildAnimatedTransformFilters({
    transform: { scale: 100 },
    keyframes: { enabled: false, endScale: 160 }
  }, 1920, 1080, 30, 4), null);
});

test("animated transform clamps unsafe values and protects duration/fps bounds", () => {
  const filters = buildAnimatedTransformFilters({
    transform: { scale: 0, x: 100, y: -100 },
    keyframes: { enabled: true, endScale: 999, endX: -999, endY: 999 }
  }, 1, 1, 0, 0);
  assert.ok(filters);
  assert.equal(filters[0], "fps=1.0000");
  assert.match(filters[1], /scale=2:2/);
  assert.match(filters[3], /eval=frame/);
});


test("animated transform filters render through FFmpeg for zoom-in and zoom-out ranges", () => {
  const scenarios = [
    { startScale: 100, endScale: 150, startX: -10, endX: 20, startY: 5, endY: -5 },
    { startScale: 150, endScale: 50, startX: 20, endX: -20, startY: -5, endY: 5 },
    { startScale: 50, endScale: 150, startX: -20, endX: 20, startY: 5, endY: -5 }
  ];

  for (const scenario of scenarios) {
    const filters = buildAnimatedTransformFilters({
      transform: { scale: scenario.startScale, x: scenario.startX, y: scenario.startY },
      keyframes: {
        enabled: true,
        endScale: scenario.endScale,
        endX: scenario.endX,
        endY: scenario.endY
      }
    }, 320, 180, 30, 1);
    assert.ok(filters);
    const result = spawnSync("ffmpeg", [
      "-hide_banner", "-loglevel", "error",
      "-f", "lavfi", "-i", "testsrc2=size=320x180:rate=30:duration=1",
      "-vf", filters.join(","),
      "-frames:v", "30",
      "-f", "null", "-"
    ], { encoding: "utf8" });

    assert.equal(result.error, undefined, result.error?.message);
    assert.equal(result.status, 0, result.stderr || `FFmpeg failed for ${scenario.startScale}% -> ${scenario.endScale}%`);
  }
});


test("animated opacity is evaluated per frame in the final composition stage", () => {
  const filters = buildClipCompositeVideoFilters({
    transform: { opacity: 80 },
    keyframes: { enabled: true, endOpacity: 20 },
    fps: 30
  }, 0, 1);
  assert.match(filters, /geq=lum='lum\\(X,Y\\)':cb='cb\\(X,Y\\)':cr='cr\\(X,Y\\)':a='alpha\\(X,Y\\)\\*\\(0\\.8000\\+\\(-0\\.6000\\)\\*min\\(1\\\\,max\\(0\\\\,N\\/30\\)\\)\\)'/);
  assert.ok(filters.indexOf("geq=") < filters.indexOf("setpts="));
});

test("animated opacity composition filter renders through FFmpeg", () => {
  const filters = buildClipCompositeVideoFilters({
    transform: { opacity: 100 },
    keyframes: { enabled: true, endOpacity: 0 },
    fps: 30
  }, 0, 1);
  const result = spawnSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error",
    "-f", "lavfi", "-i", "color=c=red:s=64x64:r=30:d=1",
    "-vf", filters,
    "-frames:v", "30",
    "-f", "null", "-"
  ], { encoding: "utf8" });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || "FFmpeg failed to render animated opacity");
});
