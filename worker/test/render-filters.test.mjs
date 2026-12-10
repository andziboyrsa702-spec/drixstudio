import assert from "node:assert/strict";
import test from "node:test";
import { buildClipCompositeVideoFilters, isVideoClipAudioMuted } from "../dist/render-filters.js";

test("composition keeps chroma-key alpha through the multi-track overlay graph", () => {
  const filters = buildClipCompositeVideoFilters({
    chromaKey: { enabled: true, color: "#00ff00", similarity: 0.3, blend: 0.1 },
    transform: { opacity: 70 },
    transitionIn: "cross-dissolve"
  }, 2.5, 1.2);
  assert.match(filters, /setpts=PTS-STARTPTS\+2\.5000\/TB/);
  assert.match(filters, /format=yuva420p/);
  assert.match(filters, /chromakey=0x00ff00:0\.30:0\.10/);
  assert.match(filters, /fade=t=in:st=0:d=0\.600:alpha=1/);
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
