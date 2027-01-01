import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";
import { resolveFfmpegExecutable } from "@/lib/ffmpeg-path";
import { safeErrorResponse } from "@/lib/server/api-error";

export const runtime = "nodejs";
export const maxDuration = 180;

const execFileAsync = promisify(execFile);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Extracts a lightweight 16 kHz mono 48 kbps MP3 from huge podcast videos using FFmpeg
 * so Groq Whisper (24.5 MB cap) can transcribe up to ~2-hour episodes reliably.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const assetId = typeof body.assetId === "string" ? body.assetId : "";
  if (!UUID_RE.test(projectId) || !UUID_RE.test(assetId)) {
    return NextResponse.json({ error: "Valid projectId and assetId required." }, { status: 400 });
  }

  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Project edit access required." }, { status: 403 });
  }

  const { data: asset, error: assetErr } = await supabase
    .from("media_assets")
    .select("id, project_id, object_path, original_filename")
    .eq("id", assetId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (assetErr || !asset) {
    return NextResponse.json({ error: "Media asset not found in this project." }, { status: 404 });
  }

  const ranged = body.startSeconds !== undefined || body.durationSeconds !== undefined;
  const start = body.startSeconds;
  const length = body.durationSeconds;
  if (ranged && (typeof start !== "number" || !Number.isFinite(start) || start < 0 || start >= 7200 ||
      typeof length !== "number" || !Number.isFinite(length) || length <= 0 || length > 600 || start + length > 7201)) {
    return NextResponse.json({ error: "Invalid audio extraction range." }, { status: 400 });
  }
  const { path: ffmpegPath } = resolveFfmpegExecutable();
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "drix-pod-audio-"));

  try {
    const { data: signed, error: signErr } = await supabase.storage
      .from("project-media")
      .createSignedUrl(asset.object_path, 600);
    if (signErr || !signed?.signedUrl) {
      throw new Error("Could not sign source media URL.");
    }

    const outPath = path.join(workDir, "extracted.mp3");
    // Seek directly on the private, server-signed source. This avoids loading an entire
    // multi-gigabyte recording into the API process for every transcription segment.
    const rangeArgs = ranged ? ["-ss", String(start)] : [];
    const limitArgs = ranged ? ["-t", String(length)] : [];
    // 16 kHz mono 32-48 kbps MP3: ~18 MB per hour, crystal clear for Whisper STT
    await execFileAsync(
      ffmpegPath,
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-rw_timeout", "60000000",
        ...rangeArgs,
        "-i",
        signed.signedUrl,
        ...limitArgs,
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "32k",
        outPath
      ],
      { maxBuffer: 8 * 1024 * 1024, timeout: 120_000 }
    );

    const mp3Buf = await fs.readFile(outPath);
    return new NextResponse(mp3Buf, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(mp3Buf.byteLength),
        "Cache-Control": "no-store",
        "X-Drix-Extracted-Name": "podcast-audio.mp3"
      }
    });
  } catch (err) {
    return safeErrorResponse("RENDER_FAILED", err);
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
