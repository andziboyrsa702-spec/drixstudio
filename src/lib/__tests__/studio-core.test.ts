import assert from "node:assert/strict";
import test from "node:test";
import {
  buildVideoFilterCss,
  DEFAULT_CHROMA_KEY,
  DEFAULT_CLIP_EFFECTS,
  DEFAULT_COLOR_GRADE,
  DEFAULT_KEYFRAMES,
  encodeProjectDescription,
  evaluateSpeedCurve,
  parseProjectDescription
} from "../types.ts";
import { synthesizeSfxWav } from "../sfx-generator.ts";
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
import {
  detectPitchAutocorrelation,
  encodePcmToWav,
  hzToMidi,
  midiToHz,
  midiToNoteName,
  quantizeMidiToScale
} from "../pitch-dsp.ts";
import { encodeWavWithFormat, measureAudioMetrics, measureIntegratedLoudness, measureStereoMeter, measureTruePeak } from "../audio-dsp-engine.ts";
import { evaluateClipMotion, getActiveTimelineItems, getTopmostActiveTimelineItems, getTransitionProgress, quantizeTimelineTime, resolveTimelineSchedule } from "../timeline-engine.ts";
import { framesToSeconds, normalizeFrameRate, quantizeSecondsToFrame, secondsToFrames } from "../frame-clock.ts";
import { applyChromaKeyToRgba } from "../chroma-key.ts";
import { APPROVED_FONT_FAMILIES, resolveApprovedFontFamily } from "../font-policy.ts";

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

test("pitch DSP converts Hz/MIDI/note names and quantizes scales accurately", () => {
  assert.equal(Math.round(hzToMidi(440)), 69);
  assert.ok(Math.abs(midiToHz(69) - 440) < 0.001);
  assert.equal(midiToNoteName(69), "A4");
  assert.equal(midiToNoteName(60), "C4");

  // C#4 (61) quantized to C Major should snap to C4 (60) or D4 (62)
  const snappedMajor = quantizeMidiToScale(61.1, 0, "major");
  assert.equal(snappedMajor, 62);
  // A#4 (70) quantized to A Minor (root 9) -> A4 (69) or B4 (71)
  const snappedMinor = quantizeMidiToScale(69.4, 9, "minor");
  assert.equal(snappedMinor, 69);
  // Chromatic snaps to nearest semitone
  assert.equal(quantizeMidiToScale(60.6, 0, "chromatic"), 61);
});

test("detectPitchAutocorrelation accurately detects a 440 Hz vocal tone", () => {
  const sampleRate = 48000;
  const frame = new Float32Array(2048);
  for (let i = 0; i < frame.length; i++) {
    frame[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sampleRate);
  }
  const detected = detectPitchAutocorrelation(frame, sampleRate);
  assert.ok(detected !== null, "Expected a pitched detection for 440 Hz sine wave");
  assert.ok(Math.abs(detected - 440) < 3, `Expected ~440 Hz, got ${detected}`);

  // Silence should return null
  const silence = new Float32Array(2048);
  assert.equal(detectPitchAutocorrelation(silence, sampleRate), null);
});

test("encodePcmToWav produces valid RIFF/WAVE 16-bit stereo PCM buffer", () => {
  const left = new Float32Array(480);
  const right = new Float32Array(480);
  left[0] = 0.5;
  right[0] = -0.5;
  const wav = encodePcmToWav([left, right], 48000);
  assert.equal(wav.byteLength, 44 + 480 * 2 * 2);
  const bytes = new Uint8Array(wav);
  assert.equal(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]), "RIFF");
  assert.equal(String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]), "WAVE");
  const view = new DataView(wav);
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), 48000);
  assert.equal(view.getUint16(34, true), 16);
});

test("audio DSP engine encodes 24-bit PCM and 32-bit Float WAV at 96 kHz", () => {
  const chL = new Float32Array(256).fill(0.25);
  const chR = new Float32Array(256).fill(-0.25);

  const wav24 = encodeWavWithFormat([chL, chR], 96000, 24);
  assert.equal(wav24.byteLength, 44 + 256 * 2 * 3);
  const v24 = new DataView(wav24);
  assert.equal(v24.getUint16(20, true), 1); // PCM
  assert.equal(v24.getUint32(24, true), 96000);
  assert.equal(v24.getUint16(34, true), 24);

  const wav32 = encodeWavWithFormat([chL, chR], 48000, 32);
  assert.equal(wav32.byteLength, 44 + 256 * 2 * 4);
  const v32 = new DataView(wav32);
  assert.equal(v32.getUint16(20, true), 3); // IEEE Float
  assert.equal(v32.getUint16(34, true), 32);
});

test("stereo console meter reports independent peak and RMS envelopes", () => {
  const left = new Float32Array([0.5, -0.5, 0.25, -0.25]);
  const right = new Float32Array([0.25, -0.25, 0.125, -0.125]);
  const reading = measureStereoMeter(left, right);
  assert.equal(reading.leftPeak, 0.5);
  assert.equal(reading.rightPeak, 0.25);
  assert.ok(Math.abs(reading.leftRms - Math.sqrt(0.15625)) < 1e-6);
  assert.ok(Math.abs(reading.rightRms - Math.sqrt(0.0390625)) < 1e-6);
  assert.deepEqual(
    measureStereoMeter(new Float32Array(0), new Float32Array(0)),
    { leftPeak: 0, rightPeak: 0, leftRms: 0, rightRms: 0 }
  );
});

test("measureAudioMetrics accurately computes LUFS, peak dB, and phase correlation", () => {
  const sig = new Float32Array(1024);
  const inv = new Float32Array(1024);
  for (let i = 0; i < sig.length; i++) {
    sig[i] = 0.5 * Math.sin((2 * Math.PI * 1000 * i) / 48000);
    inv[i] = -sig[i];
  }
  const inPhase = measureAudioMetrics(sig, sig);
  assert.ok(inPhase.phaseCorrelation > 0.99);
  assert.equal(inPhase.clipping, false);
  assert.ok(inPhase.lufs > -12 && inPhase.lufs < -6);

  const outOfPhase = measureAudioMetrics(sig, inv);
  assert.ok(outOfPhase.phaseCorrelation < -0.99);
});


test("timeline schedule preserves gaps and resolves overlapping video layers", () => {
  const schedule = resolveTimelineSchedule([
    { id: "base-a", trackId: "V1" as const, startTime: 0, duration: 4 },
    { id: "overlay-a", trackId: "V2" as const, startTime: 1, duration: 2 },
    { id: "base-b", trackId: "V1" as const, startTime: 5, duration: 3 },
    { id: "top-b", trackId: "V3" as const, startTime: 5.5, duration: 1 }
  ]);

  assert.equal(schedule.find(item => item.id === "base-b")?.startTime, 5);
  assert.deepEqual(
    getActiveTimelineItems(schedule, 2).map(item => item.id).sort(),
    ["base-a", "overlay-a"]
  );
  assert.deepEqual(
    getActiveTimelineItems(schedule, 4.5).map(item => item.id),
    []
  );
  assert.deepEqual(
    getActiveTimelineItems(schedule, 5.75).map(item => item.id).sort(),
    ["base-b", "top-b"]
  );
});


test("transition progress is clamped and handles invalid timing", () => {
  assert.equal(getTransitionProgress(-0.1), 0);
  assert.equal(getTransitionProgress(0), 0);
  assert.equal(getTransitionProgress(0.3), 0.5);
  assert.equal(getTransitionProgress(0.9), 1);
  assert.equal(getTransitionProgress(Number.NaN), 0);
  assert.equal(getTransitionProgress(0.2, 0), 1);
});

test("speed curves, blur effects, and synthesized WAV SFX produce valid values", async () => {
  assert.equal(evaluateSpeedCurve("normal", 0.5), 1);
  assert.ok(evaluateSpeedCurve("montage", 0.1) > evaluateSpeedCurve("montage", 0.5));
  assert.ok(evaluateSpeedCurve("bullet", 0.5) < 0.5);

  const fxFilter = buildVideoFilterCss(DEFAULT_COLOR_GRADE, {
    ...DEFAULT_CLIP_EFFECTS,
    blur: 2.5,
    glow: 40
  });
  assert.ok(fxFilter.includes("blur(2.5px)"));

  const { blob, duration } = synthesizeSfxWav("whoosh");
  assert.ok(duration > 0.5);
  assert.ok(blob.size > 44);
  const head = new TextDecoder().decode(new Uint8Array(await blob.slice(0, 4).arrayBuffer()));
  assert.equal(head, "RIFF");
});


test("timeline clock quantizes sequence time to the project frame grid", () => {
  assert.equal(quantizeTimelineTime(1.001, 30), 1);
  assert.equal(quantizeTimelineTime(1.01, 30), 1);
  assert.equal(quantizeTimelineTime(1.02, 25), 1.04);
  assert.equal(quantizeTimelineTime(0.5 / 24, 24), 1 / 24);
  assert.equal(quantizeTimelineTime(-1, 30), 0);
  assert.equal(quantizeTimelineTime(Number.NaN, 30), 0);
  assert.equal(quantizeTimelineTime(1, 0), 1);
});

test("canvas typography accepts only the four approved font families", () => {
  assert.deepEqual(APPROVED_FONT_FAMILIES, ["SF Pro", "Clash Grotesk", "Poppins", "DM Sans"]);
  assert.equal(resolveApprovedFontFamily("Poppins"), "Poppins");
  assert.equal(resolveApprovedFontFamily("  clash grotesk "), "Clash Grotesk");
  assert.equal(resolveApprovedFontFamily("SF Pro Text"), "SF Pro");
  assert.equal(resolveApprovedFontFamily("Manrope"), "DM Sans");
  assert.equal(resolveApprovedFontFamily(undefined), "DM Sans");
});


test("frame-clock conversions handle common and fractional project rates", () => {
  assert.equal(normalizeFrameRate(0), 30);
  assert.equal(normalizeFrameRate(Number.NaN), 30);
  assert.equal(normalizeFrameRate(300), 240);
  assert.equal(secondsToFrames(1.5, 24), 36);
  assert.equal(framesToSeconds(36, 24), 1.5);
  assert.equal(quantizeSecondsToFrame(1.001, 23.976), 24 / 23.976);
});


test("K-weighted loudness gate and oversampled true-peak meter handle silence and tone", () => {
  const silence = new Float32Array(48000);
  assert.equal(measureIntegratedLoudness([silence], 48000), -70);
  assert.equal(measureTruePeak([silence]), 0);

  const left = new Float32Array(48000);
  const right = new Float32Array(48000);
  for (let i = 0; i < left.length; i++) {
    const sample = 0.5 * Math.sin((2 * Math.PI * 1000 * i) / 48000);
    left[i] = sample;
    right[i] = sample;
  }
  const metrics = measureAudioMetrics(left, right, 48000);
  assert.ok(metrics.lufs > -10 && metrics.lufs < -5, "Expected gated K-weighted loudness for a 1 kHz tone");
  assert.ok(metrics.truePeakDb >= metrics.peakDb - 0.05);
  assert.ok(metrics.truePeakDb < 0);
  assert.equal(metrics.clipping, false);
});


test("chroma key creates a soft alpha matte without replacing keyed RGB values", () => {
  const pixels = new Uint8ClampedArray([
    0, 255, 0, 255,
    0, 245, 0, 255,
    255, 0, 0, 255
  ]);
  applyChromaKeyToRgba(pixels, "#00ff00", 0.22, 0.08);
  assert.equal(pixels[3], 0, "Exact key colour should become transparent");
  assert.ok(pixels[7] < 255, "Near-key colour should receive a softened alpha");
  assert.equal(pixels[11], 255, "Unrelated foreground colour should remain opaque");
  assert.equal(pixels[0], 0, "Keying must preserve source RGB values");
});

test("chroma key safely ignores invalid colours and malformed buffers", () => {
  const invalidColour = new Uint8ClampedArray([1, 2, 3, 255]);
  applyChromaKeyToRgba(invalidColour, "green", 0.2, 0.1);
  assert.deepEqual([...invalidColour], [1, 2, 3, 255]);
  const malformed = new Uint8ClampedArray([1, 2, 3]);
  applyChromaKeyToRgba(malformed, "#00ff00", 0.2, 0.1);
  assert.deepEqual([...malformed], [1, 2, 3]);
});


test("topmost timeline selection resolves one visible clip per video track", () => {
  const schedule = resolveTimelineSchedule([
    { id: "v1-base", trackId: "V1" as const, startTime: 0, duration: 5 },
    { id: "v1-later", trackId: "V1" as const, startTime: 2, duration: 2 },
    { id: "v2-overlay", trackId: "V2" as const, startTime: 1, duration: 4 },
    { id: "v3-top", trackId: "V3" as const, startTime: 3, duration: 2 }
  ]);

  assert.deepEqual(
    getTopmostActiveTimelineItems(schedule, 3.5).map(item => item.id),
    ["v1-later", "v2-overlay", "v3-top"]
  );
  assert.deepEqual(
    getTopmostActiveTimelineItems(schedule, 3.5, ["V1", "V3"]).map(item => item.id),
    ["v1-later", "v3-top"]
  );
  assert.deepEqual(
    getTopmostActiveTimelineItems(schedule, 4.5).map(item => item.id),
    ["v1-base", "v2-overlay", "v3-top"]
  );
  assert.deepEqual(getTopmostActiveTimelineItems(schedule, 8), []);
});


test("shared clip motion interpolation clamps progress and preserves static transforms", () => {
  const transform = { scale: 100, x: -10, y: 4, opacity: 80 };
  const keyframes = { enabled: true, endScale: 150, endX: 30, endY: -6, endOpacity: 20 };
  assert.deepEqual(evaluateClipMotion(transform, keyframes, 0), { scale: 100, x: -10, y: 4, opacity: 80 });
  assert.deepEqual(evaluateClipMotion(transform, keyframes, 0.5), { scale: 125, x: 10, y: -1, opacity: 50 });
  assert.deepEqual(evaluateClipMotion(transform, keyframes, 1), { scale: 150, x: 30, y: -6, opacity: 20 });
  assert.deepEqual(evaluateClipMotion(transform, keyframes, 2), { scale: 150, x: 30, y: -6, opacity: 20 });
  assert.deepEqual(evaluateClipMotion(transform, keyframes, Number.NaN), { scale: 100, x: -10, y: 4, opacity: 80 });
  assert.deepEqual(evaluateClipMotion(transform, { ...keyframes, enabled: false }, 0.5), transform);
});
