import assert from "node:assert/strict";
import test from "node:test";
import { createBroadcastGraphicsPreset, resolveBroadcastEncoderProfile } from "../live-broadcast-engine.js";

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
