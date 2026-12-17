import fs from "node:fs";
import path from "node:path";

/**
 * Resolves a working FFmpeg executable path cleanly across Windows, macOS, and Linux:
 * 1. Explicit FFMPEG_PATH environment override
 * 2. Bundled `ffmpeg-static` binary inside node_modules (zero manual user setup!)
 * 3. System `ffmpeg` on PATH
 */
export function resolveFfmpegExecutable(): { path: string; source: "env" | "bundled" | "system" } {
  const envPath = (process.env.FFMPEG_PATH || "").trim();
  if (envPath && fs.existsSync(envPath)) {
    return { path: envPath, source: "env" };
  }

  const exeName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  const candidatePaths = [
    path.join(process.cwd(), "node_modules", "ffmpeg-static", exeName),
    path.join(process.cwd(), "..", "node_modules", "ffmpeg-static", exeName)
  ];

  for (const candidate of candidatePaths) {
    if (fs.existsSync(candidate)) {
      return { path: candidate, source: "bundled" };
    }
  }

  try {
    // Dynamic runtime require avoids bundler inlining of native binary paths
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const staticPath = require("ffmpeg-static") as unknown;
    if (typeof staticPath === "string" && fs.existsSync(staticPath)) {
      return { path: staticPath, source: "bundled" };
    }
  } catch {
    // fall through to system PATH
  }

  return { path: "ffmpeg", source: "system" };
}
