const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const mainSource = fs.readFileSync(path.join(__dirname, "main.js"), "utf8");

test("screen capture requires a visible source choice", () => {
  assert.match(mainSource, /dialog\.showMessageBox\(mainWindow/);
  assert.match(mainSource, /Choose what to share/);
  assert.match(mainSource, /buttons: \[\.\.\.labels, "Cancel"\]/);
  assert.match(mainSource, /if \(!selectedSource\)\s*\{\s*callback\(\{\}\)/);
});

test("screen capture never silently selects the first enumerated source", () => {
  assert.doesNotMatch(mainSource, /callback\(sources\[0\]/);
  assert.doesNotMatch(mainSource, /video:\s*sources\[0\]/);
});

test("loopback audio is only requested when the renderer asks for audio", () => {
  assert.match(mainSource, /request\?\.audioRequested\s*\?/);
});
