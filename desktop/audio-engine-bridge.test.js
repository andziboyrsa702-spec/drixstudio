"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { resolveAudioEnginePath, createAudioEngineBridge } = require("./audio-engine-bridge");

test("resolves platform-specific native audio engine executable", () => {
  const win = resolveAudioEnginePath({ app: { isPackaged: false }, isPackaged: false });
  assert.equal(path.basename(win), process.platform === "win32" ? "DRIX-Audio-Engine.exe" : "DRIX-Audio-Engine");
  assert.ok(win.includes(path.join("native", "audio-engine", "bin")));
});

test("reports missing native binary without breaking the desktop app", async () => {
  const bridge = createAudioEngineBridge({ app: { isPackaged: false } });
  const result = await bridge.start();
  assert.equal(result.ok, false);
  assert.equal(result.unavailable, true);
  assert.match(result.error, /not installed/i);
  assert.deepEqual(bridge.getStatus(), { running: false, ready: false });
});
