import assert from "node:assert/strict";
import test from "node:test";
import {
  computeStereoCorrelation,
  dbToLinearGain,
  encodeStereoPcm24Wav,
  extractWaveformPeaks,
  formatSmpteTimecode,
  mapFftToLogBands,
  shouldTrackBeAudible,
} from "../audio-recording-math.ts";

test("computeStereoCorrelation returns accurate Pearson correlation and null for silence", () => {
  const silent = new Float32Array(256);
  assert.equal(computeStereoCorrelation(silent, silent), null);

  const tone = Float32Array.from({ length: 512 }, (_, i) => Math.sin((i / 512) * Math.PI * 16));
  const inverted = tone.map(v => -v);
  assert.ok(Math.abs((computeStereoCorrelation(tone, tone) ?? 0) - 1) < 1e-6);
  assert.ok(Math.abs((computeStereoCorrelation(tone, inverted) ?? 0) + 1) < 1e-6);

  const cosTone = Float32Array.from({ length: 512 }, (_, i) => Math.cos((i / 512) * Math.PI * 16));
  assert.ok(Math.abs(computeStereoCorrelation(tone, cosTone) ?? 1) < 0.05);
});

test("mapFftToLogBands produces logarithmic spacing from 20 Hz to 20 kHz", () => {
  const bins = new Uint8Array(1024);
  // Strong energy around ~1 kHz (at 48 kHz sampleRate, bin ~43)
  bins[42] = 255;
  bins[43] = 240;
  const bands = mapFftToLogBands(bins, 48000, 48, 20, 20000);
  assert.equal(bands.length, 48);
  const peakIdx = bands.indexOf(Math.max(...bands));
  assert.ok(peakIdx >= 20 && peakIdx <= 32, `Expected ~1kHz in middle-upper log band, got ${peakIdx}`);
  assert.equal(bands[0], 0);
});

test("formatSmpteTimecode honors project frame rates", () => {
  assert.equal(formatSmpteTimecode(61.5, 24), "00:01:01:12");
  assert.equal(formatSmpteTimecode(61.5, 25), "00:01:01:12");
  assert.equal(formatSmpteTimecode(61.5, 30), "00:01:01:15");
  assert.equal(formatSmpteTimecode(61.5, 60), "00:01:01:30");
});

test("extractWaveformPeaks and shouldTrackBeAudible match real audio semantics", () => {
  const left = Float32Array.from([0, 0.5, -0.8, 0.2]);
  const right = Float32Array.from([0, 0.2, 0.1, -0.9]);
  const peaks = extractWaveformPeaks(left, right, 2);
  assert.deepEqual(peaks.length, 2);
  assert.ok(Math.abs(peaks[0] - 0.5) < 1e-5);
  assert.ok(Math.abs(peaks[1] - 0.9) < 1e-5);

  assert.equal(shouldTrackBeAudible({ muted: false, solo: false }, false), true);
  assert.equal(shouldTrackBeAudible({ muted: true, solo: true }, true), false);
  assert.equal(shouldTrackBeAudible({ muted: false, solo: false }, true), false);
  assert.equal(shouldTrackBeAudible({ muted: false, solo: true }, true), true);
});

test("dbToLinearGain and encodeStereoPcm24Wav produce valid unity and RIFF headers", () => {
  assert.equal(dbToLinearGain(-90), 0);
  assert.ok(Math.abs(dbToLinearGain(0) - 1) < 1e-6);
  const wav = encodeStereoPcm24Wav(new Float32Array([0, 0.25]), new Float32Array([0, -0.25]), 48000);
  const bytes = new Uint8Array(wav);
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), "RIFF");
  assert.equal(String.fromCharCode(...bytes.slice(8, 12)), "WAVE");
  assert.equal(wav.byteLength, 44 + 2 * 2 * 3);
});
