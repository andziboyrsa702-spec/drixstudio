import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveFfmpegExecutable } from "@/lib/ffmpeg-path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);
const MAX_UPLOAD_BYTES = 120 * 1024 * 1024; // 120 MB safety ceiling

/**
 * GET /api/engine/ffmpeg-export
 * Reports real verified server-side FFmpeg availability using product-safe labels only
 * (never exposes internal filesystem paths or environment variable names).
 */
export async function GET() {
  const ffmpeg = resolveFfmpegExecutable();
  try {
    await execFileAsync(ffmpeg.path, ["-version"], { timeout: 5000 });
    return NextResponse.json({
      available: true,
      codecSupport: ["libx264", "aac", "loudnorm"],
      maxUploadMb: 120
    });
  } catch {
    return NextResponse.json({
      available: false,
      codecSupport: [],
      maxUploadMb: 120
    });
  }
}

/**
 * POST /api/engine/ffmpeg-export
 * Accepts an uploaded video Blob (e.g. WebM from MediaRecorder), transcodes it cleanly
 * via FFmpeg to broadcast-ready H.264 MP4 (`yuv420p`, `+faststart`, `aac` 192k, `-14 LUFS`),
 * and streams the MP4 back while wiping temp files unconditionally in `finally`.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to export MP4 video files." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload payload." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No source video file was provided." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Video file must be between 1 byte and 120 MB." }, { status: 413 });
  }

  const allowedTypes = ["video/webm", "video/mp4", "video/quicktime", "application/octet-stream"];
  if (file.type && !allowedTypes.some(t => file.type.toLowerCase().startsWith(t))) {
    return NextResponse.json({ error: "Unsupported video file format." }, { status: 415 });
  }

  const rawWidth = Number(formData.get("width") ?? 1920);
  const rawHeight = Number(formData.get("height") ?? 1080);
  const rawFps = Number(formData.get("fps") ?? 30);
  const width = Math.max(320, Math.min(3840, Math.round((Number.isFinite(rawWidth) ? rawWidth : 1920) / 2) * 2));
  const height = Math.max(240, Math.min(2160, Math.round((Number.isFinite(rawHeight) ? rawHeight : 1080) / 2) * 2));
  const fps = Math.max(15, Math.min(60, Math.round(Number.isFinite(rawFps) ? rawFps : 30)));
  const safeBaseName = String(formData.get("name") ?? "drix-export")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-|-$/g, "") || "drix-export";

  const ffmpeg = resolveFfmpegExecutable();
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "drix-mp4-"));
  const inputPath = path.join(tmpDir, "source.bin");
  const outputPath = path.join(tmpDir, "output.mp4");

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(inputPath, buffer);

    const args = [
      "-y",
      "-hide_banner",
      "-loglevel", "error",
      "-i", inputPath,
      "-vf", `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black,fps=${fps}`,
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-preset", "veryfast",
      "-crf", "20",
      "-c:a", "aac",
      "-b:a", "192k",
      "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
      "-movflags", "+faststart",
      outputPath
    ];

    await execFileAsync(ffmpeg.path, args, { timeout: 120_000 });
    const mp4 = await fs.readFile(outputPath);

    return new NextResponse(new Uint8Array(mp4), {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${safeBaseName}.mp4"`,
        "Cache-Control": "no-store"
      }
    });
  } catch {
    return NextResponse.json(
      { error: "We couldn't convert this video to MP4 right now. Your original recording is unchanged." },
      { status: 500 }
    );
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
