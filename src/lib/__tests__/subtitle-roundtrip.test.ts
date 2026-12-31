import assert from "node:assert/strict";
import test from "node:test";
import { exportToSRT, exportToVTT, parseSubtitles } from "../timecode.ts";
import { buildPodcastSrt, buildPodcastVtt } from "../podcast-engine.ts";

const cues = [{ id: "1", speaker: "", text: "Hello", start: 59.9998, end: 3599.9998 }];

test("editor and podcast subtitles carry rounded milliseconds into minutes and hours", () => {
  for (const render of [exportToSRT, buildPodcastSrt]) {
    assert.ok(render(cues).includes("00:01:00,000 --> 01:00:00,000"));
  }
  for (const render of [exportToVTT, buildPodcastVtt]) {
    assert.ok(render(cues).includes("00:01:00.000 --> 01:00:00.000"));
  }
});

test("import preserves millisecond precision for short cues", () => {
  for (const render of [exportToSRT, exportToVTT]) {
    const input = [{ ...cues[0], start: 1.001, end: 1.004 }];
    const parsed = parseSubtitles(render(input));
    assert.equal(parsed.length, 1);
    assert.equal(render(parsed), render(input));
  }
});
