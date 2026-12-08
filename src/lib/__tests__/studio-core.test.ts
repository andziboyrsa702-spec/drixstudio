import assert from "node:assert/strict";
import test from "node:test";
import {
  buildVideoFilterCss,
  DEFAULT_CHROMA_KEY,
  DEFAULT_COLOR_GRADE,
  DEFAULT_KEYFRAMES,
  encodeProjectDescription,
  parseProjectDescription
} from "../types.ts";
import {
  exportToSRT,
  exportToVTT,
  formatBytes,
  formatDuration,
  formatTimecode,
  parseSubtitles
} from "../timecode.ts";
import { getEntitlements } from "../entitlements.ts";
import { buildTusEndpoint } from "../tus-upload.ts";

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

test("SRT and VTT export and parseSubtitles round-trip accurately", () => {
  const cues = [
    { id: "2", start: 4.5, end: 8.0, speaker: "Guest", text: "Second line" },
    { id: "1", start: 0.25, end: 3.75, speaker: "Host", text: "Welcome to DRIX" }
  ];
  const srt = exportToSRT(cues);
  assert.match(srt, /1\n00:00:00,250 --> 00:00:03,750\nHost: Welcome to DRIX/);
  const parsedSrt = parseSubtitles(srt);
  assert.equal(parsedSrt.length, 2);
  assert.equal(parsedSrt[0].speaker, "Host");
  assert.equal(parsedSrt[0].text, "Welcome to DRIX");
  assert.equal(parsedSrt[1].start, 4.5);

  const vtt = exportToVTT(cues);
  assert.ok(vtt.startsWith("WEBVTT\n\n"));
  const parsedVtt = parseSubtitles(vtt);
  assert.equal(parsedVtt.length, 2);
  assert.equal(parsedVtt[1].speaker, "Guest");
  assert.equal(parsedVtt[1].text, "Second line");
});

test("buildVideoFilterCss produces valid CSS filter string", () => {
  const css = buildVideoFilterCss({ ...DEFAULT_COLOR_GRADE, exposure: 10, contrast: 15, saturation: -20 });
  assert.match(css, /brightness\(1\.100\)/);
  assert.match(css, /contrast\(1\.150\)/);
  assert.match(css, /saturate\(0\.800\)/);
});

test("chroma-key and keyframe defaults are valid and non-destructive", () => {
  assert.equal(DEFAULT_CHROMA_KEY.enabled, false);
  assert.equal(DEFAULT_CHROMA_KEY.color, "#00b140");
  assert.equal(DEFAULT_KEYFRAMES.enabled, false);
  assert.equal(DEFAULT_KEYFRAMES.endScale, 115);
});

test("TUS resumable upload endpoint builds clean Supabase URL", () => {
  assert.equal(
    buildTusEndpoint("https://example.supabase.co/"),
    "https://example.supabase.co/storage/v1/upload/resumable"
  );
});

test("central entitlements return accurate tier limits", () => {
  assert.equal(getEntitlements("starter").limits.maxProjects, 5);
  assert.equal(getEntitlements("creator").limits.maxExportResolution, "1440p");
  assert.equal(getEntitlements("professional").limits.maxExportResolution, "4k");
  assert.equal(getEntitlements("studio").limits.teamSeats, 25);
});
