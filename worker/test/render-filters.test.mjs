import assert from "node:assert/strict";
import test from "node:test";
import { buildClipCompositeVideoFilters } from "../dist/render-filters.js";

test("composition keeps chroma-key alpha through the multi-track overlay graph", () => {
  const filters = buildClipCompositeVideoFilters({
    chromaKey: { enabled: true, color: "#00ff00", similarity: 0.3, blend: 0.1 },
    transform: { opacity: 70 }
  }, 2.5);
  assert.match(filters, /setpts=PTS-STARTPTS\+2\.5000\/TB/);
  assert.match(filters, /format=yuva420p/);
  assert.match(filters, /chromakey=0x00ff00:0\.30:0\.10/);
  assert.match(filters, /lut=a='val\*0\.700'/);
});

test("composition validates key colour and clamps opacity and key controls", () => {
  const filters = buildClipCompositeVideoFilters({
    chromaKey: { enabled: true, color: "not-a-hex", similarity: 8, blend: -2 },
    transform: { opacity: -20 }
  }, Number.NaN);
  assert.match(filters, /setpts=PTS-STARTPTS\+0\.0000\/TB/);
  assert.match(filters, /chromakey=0x00b140:0\.55:0\.00/);
  assert.match(filters, /lut=a='val\*0\.000'/);
});
