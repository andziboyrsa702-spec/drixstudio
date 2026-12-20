import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyAudioInputDevice,
  createBroadcastGraphicsPreset,
  createVdoNinjaPair,
  isPreferredExternalAudioLabel,
  normalizeWebCameraUrl,
  resolveBroadcastEncoderProfile
} from "../live-broadcast-engine.js";

test("encoder profiles are explicit and bounded", () => {
  assert.equal(resolveBroadcastEncoderProfile("fullhd-1080p60").fps, 60);
  assert.equal(resolveBroadcastEncoderProfile("fullhd-1080p60").width, 1920);
  assert.equal(resolveBroadcastEncoderProfile("fullhd-1080p60").captureBitrate, 12_000_000);
  assert.equal(resolveBroadcastEncoderProfile("untrusted-value").id, "hd-720p30");
  assert.equal(resolveBroadcastEncoderProfile("toString").id, "hd-720p30");
});

test("graphics presets provide distinct production layouts", () => {
  const news = createBroadcastGraphicsPreset("news");
  const sports = createBroadcastGraphicsPreset("sports");
  assert.equal(news.ticker, true);
  assert.equal(sports.scoreboard, true);
  assert.notEqual(news.accent, sports.accent);
});

test("audio device classifier detects X-AIR, X32, REAPER, virtual loopback, and interfaces", () => {
  assert.equal(classifyAudioInputDevice("BEHRINGER X-AIR XR18 (1-2)"), "X-AIR / Mixer");
  assert.equal(classifyAudioInputDevice("X32 USB Card"), "X-AIR / Mixer");
  assert.equal(classifyAudioInputDevice("ReaRoute ASIO (x64)"), "REAPER / DAW");
  assert.equal(classifyAudioInputDevice("CABLE Output (VB-Audio Virtual Cable)"), "Virtual / Loopback");
  assert.equal(classifyAudioInputDevice("Voicemeeter Out B1"), "Virtual / Loopback");
  assert.equal(classifyAudioInputDevice("Focusrite Scarlett 2i2 USB"), "Audio Interface");
  assert.equal(classifyAudioInputDevice("Realtek Built-in Microphone Array"), "Microphone");
  assert.equal(isPreferredExternalAudioLabel("BEHRINGER X-AIR XR18"), true);
  assert.equal(isPreferredExternalAudioLabel("ReaRoute ASIO"), true);
  assert.equal(isPreferredExternalAudioLabel("Integrated Microphone"), false);
});

test("VDO.Ninja & web camera URL normalizer strips transparent, upgrades obs.ninja, and warns on push links", () => {
  const vdo = normalizeWebCameraUrl("https://obs.ninja/?view=cam123&transparent=1");
  assert.equal(vdo.ok, true);
  if (vdo.ok) {
    assert.equal(vdo.kind, "vdo-ninja");
    assert.ok(vdo.embedUrl.startsWith("https://vdo.ninja/"));
    assert.ok(!vdo.embedUrl.includes("transparent"), "Must strip transparent param that breaks Chromium compositing");
    assert.ok(vdo.embedUrl.includes("cleanoutput=1"));
    assert.ok(vdo.embedUrl.includes("autoplay=1"));
    assert.equal(vdo.warning, undefined);
  }
  const push = normalizeWebCameraUrl("https://vdo.ninja/?push=abc123");
  assert.equal(push.ok, true);
  if (push.ok) {
    assert.match(push.warning || "", /sender/i);
  }
  const mjpeg = normalizeWebCameraUrl("http://192.168.1.50:4747/video");
  assert.equal(mjpeg.ok, true);
  if (mjpeg.ok) assert.equal(mjpeg.kind, "mjpeg");
  assert.equal(normalizeWebCameraUrl("ftp://invalid").ok, false);

  const pair = createVdoNinjaPair("stage1");
  assert.ok(pair.pushUrl.includes("push=stage1"));
  assert.ok(pair.viewUrl.includes("view=stage1"));
  assert.ok(!pair.viewUrl.includes("transparent"));
});
