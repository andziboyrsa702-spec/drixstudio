const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const appPackage = require(path.join(root, "desktop", "package.json"));
const rootPackage = require(path.join(root, "package.json"));
const nextConfig = fs.readFileSync(path.join(root, "next.config.ts"), "utf8");
const main = fs.readFileSync(path.join(root, "desktop", "main.js"), "utf8");

test("Next.js is configured to produce a standalone production server", () => {
  assert.match(nextConfig, /output:\s*"standalone"/);
  assert.equal(rootPackage.scripts["desktop:prepare"], "node desktop/scripts/prepare-standalone.js");
});

test("Electron package includes the standalone server and static assets", () => {
  const resources = appPackage.build.extraResources;
  assert.ok(resources.some(item => item.from === "../.next/standalone" && item.to === "app-server"));
  assert.ok(resources.some(item => item.from === "../.next/static" && item.to === "app-server/.next/static"));
  assert.ok(resources.some(item => item.from === "../public" && item.to === "app-server/public"));
  assert.match(main, /process\.resourcesPath, "app-server", "server\.js"/);
});

test("packaged runtime does not depend on the checked-out source repository", () => {
  assert.match(main, /if \(app\.isPackaged\)[\s\S]*?process\.resourcesPath/);
  assert.match(main, /ELECTRON_RUN_AS_NODE: "1"/);
});

test("updater is bundled as a runtime dependency and GitHub is the update provider", () => {
  assert.ok(appPackage.dependencies["electron-updater"]);
  assert.ok(appPackage.build.publish.some(provider => provider.provider === "github"));
});

test("standalone preparation script and all packaged main-process modules exist", () => {
  assert.ok(fs.existsSync(path.join(root, "desktop", "scripts", "prepare-standalone.js")));
  for (const match of main.matchAll(/require\(["']\.\/([^"']+)["']\)/g)) {
    const file = match[1] + (path.extname(match[1]) ? "" : ".js");
    assert.ok(fs.existsSync(path.join(root, "desktop", file)), file);
    assert.ok(appPackage.build.files.includes(file), file);
  }
});
