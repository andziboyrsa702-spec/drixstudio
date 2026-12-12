const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const standalone = path.join(root, ".next", "standalone");
const staticSource = path.join(root, ".next", "static");
const publicSource = path.join(root, "public");
const serverEntry = path.join(standalone, "server.js");

if (!fs.existsSync(serverEntry)) {
  console.error("Standalone Next.js output is missing. Run npm run build before desktop:prepare.");
  process.exit(1);
}

const staticTarget = path.join(standalone, ".next", "static");
fs.mkdirSync(path.dirname(staticTarget), { recursive: true });
if (fs.existsSync(staticSource)) {
  fs.cpSync(staticSource, staticTarget, { recursive: true, force: true });
}
if (fs.existsSync(publicSource)) {
  fs.cpSync(publicSource, path.join(standalone, "public"), { recursive: true, force: true });
}

const required = ["server.js", "node_modules", ".next"];
for (const item of required) {
  if (!fs.existsSync(path.join(standalone, item))) {
    console.error(`Standalone output is incomplete: missing ${item}`);
    process.exit(1);
  }
}
console.log("Prepared standalone desktop server at " + standalone);
