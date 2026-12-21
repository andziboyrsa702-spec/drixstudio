import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAntiScrollBeats,
  buildColdOpenSegments,
  buildFfmpegAntiScrollFilter,
  buildFfmpegSplitRetentionFilter,
  scoreOpeningHook
} from "../shorts-pro-engine.ts";

test("buildAntiScrollBeats creates timed retention beats aligned to emphasis words", () => {
  const beats = buildAntiScrollBeats(
    20,
    [
      { start: 1.5, end: 4, text: "Here is the secret mistake everyone makes." },
      { start: 8.5, end: 11, text: "Never ignore this warning!" }
    ],
    "hyper"
  );
  assert.ok(beats.length >= 3);
  assert.ok(beats.every(b => b.timeSec > 0 && b.timeSec < 20 && b.zoomFactor > 1.05));
  assert.ok(beats.some(b => b.flash));
  assert.deepEqual(buildAntiScrollBeats(20, [], "off"), []);
});

test("buildFfmpegAntiScrollFilter and SplitRetention produce valid filter syntax", () => {
  const beats = buildAntiScrollBeats(12, [{ start: 2, end: 4, text: "The truth!" }], "hyper");
  const zoomFilter = buildFfmpegAntiScrollFilter(beats, 1080, 1920);
  assert.ok(zoomFilter.includes("scale=w='trunc(1080*("));
  assert.ok(zoomFilter.includes("crop=1080:1920"));
  assert.equal(buildFfmpegAntiScrollFilter([], 1080, 1920), "");

  const splitFilter = buildFfmpegSplitRetentionFilter(1080, 1920);
  assert.ok(splitFilter.includes("vstack=inputs=2"));
  assert.ok(splitFilter.includes("showwaves="));
});

test("scoreOpeningHook rewards curiosity gaps and face lock", () => {
  const strong = scoreOpeningHook("Why do 90% of creators quit early?", 2.5, true);
  const weak = scoreOpeningHook("", 6, false);
  assert.ok(strong.score >= 85);
  assert.ok(weak.score <= 30);
});

test("buildColdOpenSegments splices bounded cold-open teaser before full clip", () => {
  const segs = buildColdOpenSegments({
    assetId: "asset-1",
    clipStart: 10,
    clipEnd: 50,
    hookStart: 32,
    hookEnd: 40,
    title: "Big Reveal"
  });
  assert.equal(segs.length, 2);
  assert.equal(segs[0].startSec, 32);
  assert.equal(segs[0].endSec, 36.5); // clamped to 4.5s max teaser
  assert.equal(segs[1].startSec, 10);
  assert.equal(segs[1].endSec, 50);
});
