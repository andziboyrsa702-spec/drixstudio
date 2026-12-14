const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const desktopDir = __dirname;
const packageJson = JSON.parse(fs.readFileSync(path.join(desktopDir, "package.json"), "utf8"));
const mainSource = fs.readFileSync(path.join(desktopDir, "main.js"), "utf8");

test("Electron package includes every local runtime module required by main.js", () => {
  const requiredModules = [...mainSource.matchAll(/require\(["']\.\/([^"']+)["']\)/g)]
    .map(match => match[1] + (path.extname(match[1]) ? "" : ".js"));

  for (const moduleFile of requiredModules) {
    assert.ok(
      packageJson.build.files.includes(moduleFile),
      `Electron build.files must include ${moduleFile}`
    );
    assert.ok(
      fs.existsSync(path.join(desktopDir, moduleFile)),
      `Required runtime module ${moduleFile} must exist`
    );
  }
});


test("automatic main-branch desktop release publishes an NSIS installer for electron-updater", () => {
  const workflow = fs.readFileSync(path.join(desktopDir, "..", ".github", "workflows", "desktop-release.yml"), "utf8");
  assert.match(packageJson.scripts["dist:win-release"], /electron-builder --win nsis --x64 --publish always/);
  assert.match(workflow, /workflow_run:/);
  assert.match(workflow, /Ensure this is still the latest main commit/);
  assert.match(workflow, /steps\.current\.outputs\.is_current/);
  assert.match(workflow, /head_branch == 'main'/);
  assert.match(workflow, /conclusion == 'success'/);
  assert.match(workflow, /GH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
  assert.match(workflow, /npm --prefix desktop run dist:win-release/);
  assert.match(workflow, /1000 \+ \[int\]\$env:GITHUB_RUN_NUMBER/);
  assert.ok(workflow.includes("git tag -a $tag"));
  assert.ok(workflow.includes("git push origin $tag"));
  assert.ok(workflow.includes("Release tag $tag already points to a different commit"));
});
