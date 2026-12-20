import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";
import { resolveFfmpegExecutable } from "@/lib/ffmpeg-path";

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

  const { path: ffmpegPath } = resolveFfmpegExecutable();
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "drix-pod-audio-"));

  try {
    const { data: signed, error: signErr } = await supabase.storage
      .from("project-media")
      .createSignedUrl(asset.object_path, 600);
    if (signErr || !signed?.signedUrl) {
      throw new Error("Could not sign source media URL.");
    }

    const res = await fetch(signed.signedUrl, { signal: AbortSignal.timeout(90_000) });
    if (!res.ok) throw new Error(`Failed downloading source video (HTTP ${res.status}).`);

    const ext = path.extname(asset.object_path) || ".mp4";
    const inputPath = path.join(workDir, `source${ext}`);
    const outPath = path.join(workDir, "extracted.mp3");
    await fs.writeFile(inputPath, Buffer.from(await res.arrayBuffer()));

    // 16 kHz mono 32-48 kbps MP3: ~18 MB per hour, crystal clear for Whisper STT
    await execFileAsync(
      ffmpegPath,
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        inputPath,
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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Audio extraction failed." },
      { status: 500 }
    );
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
