import assert from "node:assert/strict";
import test from "node:test";
import {
  buildVideoFilterCss,
  DEFAULT_COLOR_GRADE,
  encodeProjectDescription,
  parseProjectDescription
} from "../types.ts";
import {
  exportToSRT,
  exportToVTT,
  formatBytes,
  formatDuration,
  formatTimecode
} from "../timecode.ts";
import { getEntitlements } from "../entitlements.ts";

test("encodeProjectDescription and parseProjectDescription round-trip cleanly", () => {
  const encoded = encodeProjectDescription("Season 2 Premiere", {
    type: "podcast",
    resolution: "4k",
    fps: 24,
    aspectRatio: "16:9"
  });
  const parsed = parseProjectDescription(encoded);
  assert.equal(parsed.summary, "Season 2 Premiere");
  assert.equal(parsed.specs.type, "podcast");
  assert.equal(parsed.specs.resolution, "4k");
  assert.equal(parsed.specs.fps, 24);
  assert.equal(parsed.specs.aspectRatio, "16:9");
});

test("parseProjectDescription handles legacy plain-text descriptions safely", () => {
  const parsed = parseProjectDescription("Plain notes without metadata");
  assert.equal(parsed.summary, "Plain notes without metadata");
  assert.equal(parsed.specs.resolution, "1080p");
  assert.equal(parsed.specs.fps, 30);
});

test("SMPTE timecode, duration and byte formatters produce exact outputs", () => {
  assert.equal(formatTimecode(0, 30), "00:00:00:00");
  assert.equal(formatTimecode(65.5, 30), "00:01:05:15");
  assert.equal(formatDuration(125), "02:05");
  assert.equal(formatDuration(3661), "01:01:01");
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2.0 KB");
  assert.equal(formatBytes(5 * 1024 * 1024), "5.0 MB");
});

test("SRT and VTT caption exporters produce standards-compliant output", () => {
  const cues = [
    { id: "2", start: 4.5, end: 8.0, speaker: "Guest", text: "Second line" },
    { id: "1", start: 0.25, end: 3.75, speaker: "Host", text: "Welcome to DRIX" }
  ];
  const srt = exportToSRT(cues);
  assert.match(srt, /1\n00:00:00,250 --> 00:00:03,750\nHost: Welcome to DRIX/);
  assert.match(srt, /2\n00:00:04,500 --> 00:00:08,000\nGuest: Second line/);

  const vtt = exportToVTT(cues);
  assert.ok(vtt.startsWith("WEBVTT\n\n"));
  assert.match(vtt, /00:00:00\.250 --> 00:00:03\.750\n<v Host>Welcome to DRIX/);
});

test("buildVideoFilterCss produces valid CSS filter string", () => {
  const css = buildVideoFilterCss({ ...DEFAULT_COLOR_GRADE, exposure: 10, contrast: 15, saturation: -20 });
  assert.match(css, /brightness\(1\.100\)/);
  assert.match(css, /contrast\(1\.150\)/);
  assert.match(css, /saturate\(0\.800\)/);
});

test("central entitlements return accurate tier limits", () => {
  assert.equal(getEntitlements("starter").limits.maxProjects, 5);
  assert.equal(getEntitlements("professional").limits.maxExportResolution, "4k");
  assert.equal(getEntitlements("studio").limits.teamSeats, 25);
});
