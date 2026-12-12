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
