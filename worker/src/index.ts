import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";
import { spawn } from "node:child_process";
import { createWriteStream, createReadStream } from "node:fs";
import { mkdtemp, mkdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable, Transform } from "node:stream";

type RenderJob = {
  id: string;
  project_id: string;
  input_timeline: unknown;
  output_bucket: "project-exports";
};
type TimelineClip = { assetId: string; trimStart: number; trimEnd: number };
type MediaAsset = {
  id: string;
  project_id: string;
  bucket_id: string;
  object_path: string;
  media_type: string;
  mime_type: string | null;
  size_bytes: number | null;
};
type Probe = { streams: Array<{ codec_type?: string; width?: number; height?: number; duration?: string }> ; format?: { duration?: string } };

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const workerId = process.env.WORKER_ID;
if (!supabaseUrl || !serviceKey || !workerId) {
  throw new Error("SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and WORKER_ID are required.");
}

const db = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: WebSocket as never }
});
const pollMs = numberEnv("POLL_INTERVAL_MS", 3000);
const maxClipSeconds = numberEnv("MAX_CLIP_SECONDS", 3600);
const maxTotalSeconds = numberEnv("MAX_TOTAL_SECONDS", 7200);
const maxSourceBytes = numberEnv("MAX_SOURCE_BYTES", 2 * 1024 * 1024 * 1024);
const maxOutputBytes = numberEnv("MAX_OUTPUT_BYTES", 2 * 1024 * 1024 * 1024);
const timeoutMs = numberEnv("FFMPEG_TIMEOUT_MS", 2 * 60 * 60 * 1000);
let stopping = false;

function numberEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function run(command: string, args: string[], timeout = timeoutMs): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), timeout);
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr = (stderr + chunk).slice(-12000);
    });
    child.on("error", error => { clearTimeout(timer); reject(error); });
    child.on("close", code => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else reject(new Error(`${command} exited with code ${code}: ${stderr.slice(-3000)}`));
    });
  });
}

async function probe(file: string): Promise<Probe> {
  const raw = await run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file], 60_000);
  return JSON.parse(raw) as Probe;
}

async function downloadAsset(asset: MediaAsset, directory: string, index: number): Promise<string> {
  if (asset.bucket_id !== "project-media" || asset.media_type !== "video") {
    throw new Error("Only video assets in the project's private media bucket can be exported.");
  }
  if (!asset.object_path || asset.object_path.startsWith("/") || asset.object_path.split("/").includes("..")) {
    throw new Error("A source media path is invalid.");
  }
  const { data: signed, error: signedError } = await db.storage
    .from("project-media")
    .createSignedUrl(asset.object_path, 300);
  if (signedError || !signed?.signedUrl) {
    throw new Error("A source media file could not be accessed.");
  }

  const response = await fetch(signed.signedUrl);
  if (!response.ok || !response.body) {
    throw new Error(`A source media download failed (HTTP ${response.status}).`);
  }

  const declaredSize = Number(response.headers.get("content-length") || 0);
  if (declaredSize > maxSourceBytes || (asset.size_bytes !== null && asset.size_bytes > maxSourceBytes)) {
    throw new Error("A source media file exceeds the worker size limit.");
  }

  const destination = join(directory, `source-${index}-${basename(asset.object_path).replace(/[^a-zA-Z0-9._-]/g, "_")}`);
  let receivedBytes = 0;
  const sizeGuard = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      receivedBytes += chunk.length;
      if (receivedBytes > maxSourceBytes) {
        callback(new Error("A source media file exceeds the worker size limit."));
        return;
      }
      callback(null, chunk);
    }
  });

  await pipeline(
    Readable.from(response.body as unknown as AsyncIterable<Uint8Array>),
    sizeGuard,
    createWriteStream(destination, { flags: "wx" })
  );
  if (receivedBytes === 0) throw new Error("A source media file is empty.");
  return destination;
}

async function updateJob(jobId: string, values: Record<string, unknown>) {
  const { error } = await db.from("render_jobs").update({ ...values, updated_at: new Date().toISOString() }).eq("id", jobId);
  if (error) throw new Error(`Could not update render job: ${error.message}`);
}

function parseTimeline(value: unknown): TimelineClip[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) {
    throw new Error("The saved timeline must contain between 1 and 100 clips.");
  }
  return value.map((item, index) => {
    if (!item || typeof item !== "object") throw new Error(`Clip ${index + 1} is invalid.`);
    const clip = item as Record<string, unknown>;
    if (typeof clip.assetId !== "string" ||
        typeof clip.trimStart !== "number" || !Number.isFinite(clip.trimStart) ||
        typeof clip.trimEnd !== "number" || !Number.isFinite(clip.trimEnd) ||
        clip.trimStart < 0 || clip.trimEnd <= clip.trimStart) {
      throw new Error(`Clip ${index + 1} has invalid trim points.`);
    }
    const duration = clip.trimEnd - clip.trimStart;
    if (duration > maxClipSeconds) throw new Error(`Clip ${index + 1} exceeds the maximum clip duration.`);
    return { assetId: clip.assetId, trimStart: clip.trimStart, trimEnd: clip.trimEnd };
  });
}

async function renderJob(job: RenderJob) {
  const workDir = await mkdtemp(join(process.env.TEMP_DIR || tmpdir(), "drix-render-"));
  let uploadedPath: string | undefined;
  try {
    const clips = parseTimeline(job.input_timeline);
    const totalDuration = clips.reduce((sum, clip) => sum + clip.trimEnd - clip.trimStart, 0);
    if (totalDuration > maxTotalSeconds) throw new Error("The sequence exceeds the maximum export duration.");

    const assetIds = [...new Set(clips.map(clip => clip.assetId))];
    const { data: assets, error: assetError } = await db
      .from("media_assets")
      .select("id, project_id, bucket_id, object_path, media_type, mime_type, size_bytes")
      .eq("project_id", job.project_id)
      .in("id", assetIds);
    if (assetError || !assets || assets.length !== assetIds.length) {
      throw new Error("One or more source clips are missing or do not belong to this project.");
    }
    const byId = new Map((assets as MediaAsset[]).map(asset => [asset.id, asset]));
    const intermediateFiles: string[] = [];

    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];
      const asset = byId.get(clip.assetId);
      if (!asset) throw new Error("A source clip is not available in this project.");
      if (asset.size_bytes !== null && asset.size_bytes > maxSourceBytes) {
        throw new Error("A source media file exceeds the worker size limit.");
      }
      const source = await downloadAsset(asset, workDir, i);
      const sourceProbe = await probe(source);
      const video = sourceProbe.streams.find(stream => stream.codec_type === "video");
      if (!video) throw new Error("A source file does not contain a video stream.");
      const sourceDuration = Number(video.duration || sourceProbe.format?.duration || 0);
      if (sourceDuration > 0 && clip.trimEnd > sourceDuration + 0.25) {
        throw new Error(`Clip ${i + 1} ends beyond the source media duration.`);
      }
      const hasAudio = sourceProbe.streams.some(stream => stream.codec_type === "audio");
      const intermediate = join(workDir, `clip-${i}.mp4`);
      const duration = clip.trimEnd - clip.trimStart;
      const args = ["-y", "-ss", String(clip.trimStart), "-i", source];
      if (!hasAudio) args.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
      args.push(
        "-t", String(duration),
        "-map", "0:v:0",
        "-map", hasAudio ? "0:a:0" : "1:a:0",
        "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,setsar=1,format=yuv420p",
        "-af", "aresample=48000",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart", intermediate
      );
      await run("ffmpeg", args);
      intermediateFiles.push(intermediate);
      await updateJob(job.id, { progress: Math.min(85, 5 + Math.round(((i + 1) / clips.length) * 75)) });
    }

    const concatFile = join(workDir, "concat.txt");
    const concatLines = intermediateFiles.map(file => `file '${file.replace(/'/g, "'\\''")}'`);
    await import("node:fs/promises").then(fs => fs.writeFile(concatFile, concatLines.join("\n"), "utf8"));
    const outputFile = join(workDir, "export.mp4");
    await run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", concatFile, "-c", "copy", "-movflags", "+faststart", outputFile]);
    const outputStat = await stat(outputFile);
    if (outputStat.size <= 0 || outputStat.size > maxOutputBytes) throw new Error("The rendered export exceeds the output size limit.");

    const objectPath = `${job.project_id}/${job.id}.mp4`;
    const uploadUrl = new URL(
      `/storage/v1/object/${job.output_bucket}/${objectPath.split("/").map(encodeURIComponent).join("/")}`,
      supabaseUrl
    );
    const uploadStream = Readable.toWeb(createReadStream(outputFile));
    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": "video/mp4",
        "x-upsert": "true"
      },
      body: uploadStream,
      duplex: "half"
    } as RequestInit & { duplex: "half" });
    if (!uploadResponse.ok) {
      const detail = (await uploadResponse.text()).slice(0, 1000);
      throw new Error(`The rendered MP4 could not be uploaded (HTTP ${uploadResponse.status}): ${detail}`);
    }
    uploadedPath = objectPath;

    await updateJob(job.id, {
      status: "succeeded", progress: 100, output_path: objectPath,
      output_mime_type: "video/mp4", output_size_bytes: outputStat.size,
      error_message: null, finished_at: new Date().toISOString()
    });
    console.log(JSON.stringify({ event: "render_succeeded", jobId: job.id, bytes: outputStat.size }));
  } catch (error) {
    if (uploadedPath) {
      await db.storage.from(job.output_bucket).remove([uploadedPath]).catch(() => undefined);
    }
    const safeMessage = error instanceof Error ? error.message.slice(0, 500) : "The export failed unexpectedly.";
    await updateJob(job.id, {
      status: "failed", error_message: safeMessage,
      finished_at: new Date().toISOString()
    });
    console.error(JSON.stringify({ event: "render_failed", jobId: job.id, error: safeMessage }));
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

async function poll() {
  const { data, error } = await db.rpc("claim_render_job", { p_worker_id: workerId }).maybeSingle();
  if (error) throw new Error(`Queue claim failed: ${error.message}`);
  if (data) await renderJob(data as RenderJob);
}

process.on("SIGINT", () => { stopping = true; });
process.on("SIGTERM", () => { stopping = true; });

console.log(JSON.stringify({ event: "worker_started", workerId }));
while (!stopping) {
  try { await poll(); }
  catch (error) { console.error(JSON.stringify({ event: "worker_error", message: error instanceof Error ? error.message : "Unknown error" })); }
  if (!stopping) await new Promise(resolve => setTimeout(resolve, pollMs));
}
