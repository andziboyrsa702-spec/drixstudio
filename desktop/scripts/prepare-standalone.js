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
const publicTarget = path.join(standalone, "public");
if (fs.existsSync(publicSource)) {
  fs.cpSync(publicSource, publicTarget, { recursive: true, force: true });
}

// Copy only public NEXT_PUBLIC_* client vars for packaged SSR runtime (never copy secrets).
const publicEnv = {};
for (const filename of [".env", ".env.local"]) {
  const full = path.join(root, filename);
  if (!fs.existsSync(full)) continue;
  for (const rawLine of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (key === "NEXT_PUBLIC_SUPABASE_URL" || key === "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") {
      publicEnv[key] = val;
    }
  }
}
if (!publicEnv.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL) {
  publicEnv.NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
}
if (!publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
}
fs.writeFileSync(path.join(standalone, "public-env.json"), JSON.stringify(publicEnv, null, 2), "utf8");

// Never bundle private .env files into standalone resources
for (const name of fs.readdirSync(standalone)) {
  if (name.startsWith(".env")) {
    fs.rmSync(path.join(standalone, name), { force: true });
  }
}

const required = ["server.js", "node_modules", ".next"];
for (const item of required) {
  if (!fs.existsSync(path.join(standalone, item))) {
    console.error(`Standalone output is incomplete: missing ${item}`);
    process.exit(1);
  }
}
console.log("Prepared standalone desktop server at " + standalone);
