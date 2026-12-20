import assert from "node:assert/strict";
import test from "node:test";
import { buildSocialPostPackage, buildTranscriptHighlights, faceCenterToPanX } from "../shorts-engine.ts";

test("transcript highlight analysis returns ranked, bounded and captioned candidates", () => {
  const segments = [
    {
      id: "1", start: 0, end: 4, speaker: "Host", text: "Have you ever wondered why teams fail?",
      words: [{ word: "Have", start: 0, end: 0.4 }, { word: "you", start: 0.4, end: 0.7 }]
    },
    { id: "2", start: 4.2, end: 9, speaker: "Guest", text: "The truth is, they never agree on the important first step." },
    { id: "3", start: 9.2, end: 14, speaker: "Guest", text: "Because without trust, every decision becomes a problem." },
    { id: "4", start: 14.2, end: 19, speaker: "Host", text: "That is a surprising lesson. What should people remember?" },
    { id: "5", start: 19.2, end: 24, speaker: "Guest", text: "Always start with the reason you are doing the work." },
    { id: "6", start: 24.2, end: 29, speaker: "Guest", text: "Finally, measure the result and learn from it." }
  ];
  const candidates = buildTranscriptHighlights(segments, 30, 8);
  assert.ok(candidates.length > 0);
  assert.ok(candidates.length <= 8);
  assert.ok(candidates.every(candidate => candidate.end > candidate.start));
  assert.ok(candidates.every(candidate => candidate.score >= 0 && candidate.score <= 100));
  assert.ok(candidates.every(candidate => candidate.captions.length > 0));
  assert.ok(candidates.every(candidate => candidate.captions.every(cue => cue.start >= 0 && cue.end > cue.start)));
  // Hook should split cleanly on sentence ending instead of literal \\s
  assert.equal(candidates[0].hook, "Have you ever wondered why teams fail?");
  // Word timings preserved & shifted relative to clip start
  assert.ok(Array.isArray(candidates[0].captions[0].words));
});

test("transcript analysis rejects invalid and empty utterances", () => {
  assert.deepEqual(buildTranscriptHighlights([], 30), []);
  assert.deepEqual(buildTranscriptHighlights([
    { id: "bad", start: 3, end: 2, speaker: "", text: "invalid" },
    { id: "empty", start: 0, end: 2, speaker: "", text: "   " }
  ], 30), []);
});

test("transcript analysis clamps target duration and keeps candidates chronologically ordered", () => {
  const segments = Array.from({ length: 30 }, (_, index) => ({
    id: String(index),
    start: index * 4,
    end: index * 4 + 3,
    speaker: index % 2 ? "Guest" : "Host",
    text: index % 3 === 0
      ? "Here is the important truth. Why does this happen?"
      : "Because the result is surprising and we should remember this lesson."
  }));
  const candidates = buildTranscriptHighlights(segments, 999, 6);
  assert.ok(candidates.length <= 6);
  assert.deepEqual(candidates.map(candidate => candidate.start), [...candidates.map(candidate => candidate.start)].sort((a, b) => a - b));
});

test("buildSocialPostPackage extracts clean hashtags and faceCenterToPanX clamps bounds", () => {
  const pkg = buildSocialPostPackage({
    title: "Trust Lesson",
    hook: "Why great teams win fast.",
    captions: [{ text: "Trust builds speed. Trust creates momentum for every studio creator." }]
  });
  assert.ok(pkg.caption.includes("Why great teams win fast."));
  assert.ok(pkg.hashtags.includes("#trust"));
  assert.ok(pkg.hashtags.includes("#shorts"));
  assert.ok(faceCenterToPanX(0.25) > 0);
  assert.ok(faceCenterToPanX(0.75) < 0);
  assert.equal(faceCenterToPanX(0.5), 0);
});
