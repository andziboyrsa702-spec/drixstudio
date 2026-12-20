import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";
import { resolveFfmpegExecutable } from "@/lib/ffmpeg-path";
import {
  buildFfmpegAssSubtitleFilter,
  buildFfmpegAudiogramFilter,
  buildFfmpegFaceCropFilter,
  buildFfmpegSubtitleFilter,
  buildFfmpegVoiceChainFilter,
  buildPodcastAssKaraoke,
  buildPodcastSrt,
  formatPodcastAudioExportFilename,
  formatPodcastExportFilename,
  type PodcastCaptionStyle,
  type PodcastExportAspect,
  type PodcastExportResolution,
  type PodcastKaraokeCue,
  type SpeakerFaceBox
} from "@/lib/podcast-engine";

export const runtime = "nodejs";
export const maxDuration = 300;

const execFileAsync = promisify(execFile);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_SEGMENTS = 60;
const MAX_TOTAL_DURATION_SEC = 1800; // 30 minutes per server render

type ExportSegmentInput = {
  assetId: string;
  startSec: number;
  endSec: number;
  label?: string;
  face?: Pick<SpeakerFaceBox, "cx" | "cy" | "w" | "h"> | null;
};

function sanitizeFace(raw: unknown): Pick<SpeakerFaceBox, "cx" | "cy" | "w" | "h"> | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, fb: number) => {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fb;
  };
  return {
    cx: num(r.cx, 0.5),
    cy: num(r.cy, 0.36),
    w: Math.max(0.06, Math.min(0.9, num(r.w, 0.18))),
    h: Math.max(0.08, Math.min(0.9, num(r.h, 0.26)))
  };
}

function escapeConcatPath(filePath: string): string {
  return filePath.replace(/\\/g, "/").replace(/'/g, "'\\''");
}

async function renderSegment(
  ffmpegPath: string,
  inputPath: string,
  outputPath: string,
  seg: ExportSegmentInput,
  vf: string,
  af: string,
  hasAudioFallback = false
): Promise<void> {
  const duration = Math.max(0.25, Number((seg.endSec - seg.startSec).toFixed(3)));
  const args: string[] = [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-ss",
    seg.startSec.toFixed(3),
    "-t",
    duration.toFixed(3),
    "-i",
    inputPath
  ];

  if (hasAudioFallback) {
    args.push(
      "-f",
      "lavfi",
      "-t",
      duration.toFixed(3),
      "-i",
      "anullsrc=channel_layout=stereo:sample_rate=48000",
      "-map",
      "0:v:0",
      "-map",
      "1:a:0"
    );
  } else {
    args.push("-map", "0:v:0", "-map", "0:a:0");
  }

  args.push(
    "-vf",
    vf,
    "-af",
    hasAudioFallback ? "aresample=48000,aformat=channel_layouts=stereo" : af,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "21",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-shortest",
    "-movflags",
    "+faststart",
    outputPath
  );

  await execFileAsync(ffmpegPath, args, { maxBuffer: 8 * 1024 * 1024, timeout: 120_000 });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to export MP4." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON request body required." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!UUID_RE.test(projectId)) {
    return NextResponse.json({ error: "Valid projectId is required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Project owner or editor access required." }, { status: 403 });
  }

  const rawSegments = Array.isArray(body.segments) ? body.segments : [];
  if (rawSegments.length === 0 || rawSegments.length > MAX_SEGMENTS) {
    return NextResponse.json(
      { error: `Provide between 1 and ${MAX_SEGMENTS} segments to export.` },
      { status: 400 }
    );
  }

  const segments: ExportSegmentInput[] = [];
  let totalDuration = 0;
  for (const item of rawSegments) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const assetId = typeof rec.assetId === "string" ? rec.assetId : "";
    const startSec = typeof rec.startSec === "number" ? rec.startSec : Number(rec.startSec);
    const endSec = typeof rec.endSec === "number" ? rec.endSec : Number(rec.endSec);
    if (!UUID_RE.test(assetId) || !Number.isFinite(startSec) || !Number.isFinite(endSec) || startSec < 0 || endSec <= startSec + 0.2) {
      return NextResponse.json({ error: "Each segment requires a valid assetId and startSec < endSec." }, { status: 400 });
    }
    totalDuration += endSec - startSec;
    segments.push({
      assetId,
      startSec,
      endSec,
      label: typeof rec.label === "string" ? rec.label.slice(0, 60) : undefined,
      face: sanitizeFace(rec.face)
    });
  }

  if (segments.length === 0) {
    return NextResponse.json({ error: "No valid segments to export." }, { status: 400 });
  }
  if (totalDuration > MAX_TOTAL_DURATION_SEC) {
    return NextResponse.json(
      { error: `Total export duration (${Math.round(totalDuration)}s) exceeds the 30-minute server limit.` },
      { status: 413 }
    );
  }

  const aspect: PodcastExportAspect = body.aspect === "9:16" ? "9:16" : "16:9";
  const resolution: PodcastExportResolution = body.resolution === "720p" ? "720p" : "1080p";
  const faceCropMode: "off" | "auto" | "closeup" =
    body.faceCropMode === "closeup" ? "closeup" : body.faceCropMode === "auto" ? "auto" : "off";
  const voiceChainEnabled = body.voiceChainEnabled === true;
  const denoiseEnabled = body.denoiseEnabled === true;
  const loudnessTarget: -16 | -14 | -19 =
    body.loudnessTarget === -14 ? -14 : body.loudnessTarget === -19 ? -19 : -16;
  const saveToProject = body.saveToProject === true;
  const projectName = typeof body.projectName === "string" ? body.projectName : "Podcast Episode";
  const outputFormat: "mp4" | "audiogram" | "mp3" | "wav" =
    body.outputFormat === "audiogram"
      ? "audiogram"
      : body.outputFormat === "mp3"
        ? "mp3"
        : body.outputFormat === "wav"
          ? "wav"
          : "mp4";
  const captionStyle: PodcastCaptionStyle =
    body.captionStyle === "clean" ||
    body.captionStyle === "bold" ||
    body.captionStyle === "yellow" ||
    body.captionStyle === "red"
      ? body.captionStyle
      : "off";
  const rawCues = Array.isArray(body.subtitleCues) ? body.subtitleCues : [];
  const subtitleCues: PodcastKaraokeCue[] = rawCues
    .slice(0, 600)
    .map(c => {
      const rec = (c ?? {}) as Record<string, unknown>;
      const rawWords = Array.isArray(rec.words) ? rec.words : [];
      const words = rawWords
        .map(w => {
          const wr = (w ?? {}) as Record<string, unknown>;
          return {
            word: typeof wr.word === "string" ? wr.word.slice(0, 48) : "",
            start: Number(wr.start) || 0,
            end: Number(wr.end) || 0
          };
        })
        .filter(w => w.word.length > 0 && w.end > w.start);
      return {
        start: Number(rec.start) || 0,
        end: Number(rec.end) || 0,
        text: typeof rec.text === "string" ? rec.text.slice(0, 180) : "",
        speaker: typeof rec.speaker === "string" ? rec.speaker.slice(0, 32) : undefined,
        ...(words.length > 0 ? { words } : {})
      };
    })
    .filter(c => c.text.trim().length > 0 && c.end > c.start);

  // Verify every unique assetId belongs to this exact project
  const uniqueAssetIds = Array.from(new Set(segments.map(s => s.assetId)));
  const { data: assets, error: assetErr } = await supabase
    .from("media_assets")
    .select("id, project_id, object_path, media_type")
    .eq("project_id", projectId)
    .in("id", uniqueAssetIds);

  if (assetErr || !assets || assets.length !== uniqueAssetIds.length) {
    return NextResponse.json(
      { error: "One or more camera video assets were not found in this project." },
      { status: 404 }
    );
  }

  const { path: ffmpegPath } = resolveFfmpegExecutable();
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "drix-podcast-export-"));

  try {
    // 1. Download each unique source video ONCE into temp workspace
    const localInputPaths = new Map<string, string>();
    for (const asset of assets) {
      const { data: signed, error: signErr } = await supabase.storage
        .from("project-media")
        .createSignedUrl(asset.object_path, 900);
      if (signErr || !signed?.signedUrl) {
        throw new Error(`Could not sign media asset ${asset.id}.`);
      }
      const res = await fetch(signed.signedUrl, { signal: AbortSignal.timeout(90_000) });
      if (!res.ok) {
        throw new Error(`Failed downloading source video (HTTP ${res.status}).`);
      }
      const ext = path.extname(asset.object_path) || ".mp4";
      const filePath = path.join(workDir, `src-${asset.id}${ext}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await fs.writeFile(filePath, buf);
      localInputPaths.set(asset.id, filePath);
    }

    // 2. Render each segment with exact FFmpeg face-crop + Lanczos scale + Broadcast Voice Chain (+ optional afftdn denoiser)
    const af = buildFfmpegVoiceChainFilter({ enabled: voiceChainEnabled, loudnessTarget, denoise: denoiseEnabled });
    const segmentFiles: string[] = [];

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const inputPath = localInputPaths.get(seg.assetId)!;
      const outPath = path.join(workDir, `seg-${String(i).padStart(3, "0")}.mp4`);
      const vf = buildFfmpegFaceCropFilter(seg.face ?? null, faceCropMode, aspect, resolution);

      try {
        await renderSegment(ffmpegPath, inputPath, outPath, seg, vf, af, false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        // Fallback if this angle has no embedded audio stream
        if (/matches no streams|Stream map '0:a:0'/i.test(msg)) {
          await renderSegment(ffmpegPath, inputPath, outPath, seg, vf, af, true);
        } else {
          throw err;
        }
      }
      segmentFiles.push(outPath);
    }

    // 3. Concatenate all face-cropped segments cleanly into one faststart MP4
    const concatPath = path.join(workDir, "concat-export.mp4");
    if (segmentFiles.length === 1) {
      await fs.copyFile(segmentFiles[0], concatPath);
    } else {
      const listPath = path.join(workDir, "concat.txt");
      const listBody = segmentFiles.map(fp => `file '${escapeConcatPath(fp)}'`).join("\n");
      await fs.writeFile(listPath, listBody, "utf8");
      await execFileAsync(
        ffmpegPath,
        [
          "-y",
          "-hide_banner",
          "-loglevel",
          "error",
          "-f",
          "concat",
          "-safe",
          "0",
          "-i",
          listPath,
          "-c",
          "copy",
          "-movflags",
          "+faststart",
          concatPath
        ],
        { maxBuffer: 8 * 1024 * 1024, timeout: 120_000 }
      );
    }

    // 3b. Audio-only podcast master export (Spotify / Apple Podcasts ready MP3 or WAV)
    if (outputFormat === "mp3" || outputFormat === "wav") {
      const audioOutPath = path.join(workDir, `podcast-master.${outputFormat}`);
      const audioArgs =
        outputFormat === "mp3"
          ? [
              "-y", "-hide_banner", "-loglevel", "error", "-i", concatPath,
              "-vn", "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "48000", "-ac", "2",
              audioOutPath
            ]
          : [
              "-y", "-hide_banner", "-loglevel", "error", "-i", concatPath,
              "-vn", "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2",
              audioOutPath
            ];
      await execFileAsync(ffmpegPath, audioArgs, { maxBuffer: 8 * 1024 * 1024, timeout: 120_000 });
      const audioBuf = await fs.readFile(audioOutPath);
      const audioFilename = formatPodcastAudioExportFilename(projectName, outputFormat, loudnessTarget);
      const asciiAudioName = audioFilename.replace(/[^\x20-\x7E]/g, "_");
      return new NextResponse(audioBuf, {
        status: 200,
        headers: {
          "Content-Type": outputFormat === "mp3" ? "audio/mpeg" : "audio/wav",
          "Content-Disposition": `attachment; filename="${asciiAudioName}"`,
          "Content-Length": String(audioBuf.byteLength),
          "Cache-Control": "no-store",
          "X-Drix-Export-Filename": asciiAudioName
        }
      });
    }

    // 3b. Animated Audiogram MP4 export (waveform visualizer over broadcast canvas)
    let visualSourcePath = concatPath;
    if (outputFormat === "audiogram") {
      const audiogramPath = path.join(workDir, "audiogram-base.mp4");
      const agFilter = buildFfmpegAudiogramFilter(aspect, resolution);
      await execFileAsync(
        ffmpegPath,
        [
          "-y", "-hide_banner", "-loglevel", "error", "-i", concatPath,
          "-filter_complex", agFilter,
          "-map", "[vout]", "-map", "0:a:0",
          "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
          "-c:a", "copy", "-shortest", "-movflags", "+faststart",
          audiogramPath
        ],
        { maxBuffer: 8 * 1024 * 1024, timeout: 180_000 }
      );
      visualSourcePath = audiogramPath;
    }

    // 3c. Optional burned-in word-level ASS karaoke captions (falls back cleanly to SRT)
    let finalPath = visualSourcePath;
    if (captionStyle !== "off" && subtitleCues.length > 0) {
      const captionedPath = path.join(workDir, "final-captioned.mp4");
      const hasWordTimings = subtitleCues.some(c => c.words && c.words.length > 0);
      try {
        let subFilter: string;
        if (hasWordTimings) {
          const assPath = path.join(workDir, "captions.ass");
          await fs.writeFile(assPath, buildPodcastAssKaraoke(subtitleCues, captionStyle, aspect), "utf8");
          subFilter = buildFfmpegAssSubtitleFilter(assPath);
        } else {
          const srtPath = path.join(workDir, "captions.srt");
          await fs.writeFile(srtPath, buildPodcastSrt(subtitleCues), "utf8");
          subFilter = buildFfmpegSubtitleFilter(srtPath, captionStyle, aspect);
        }
        await execFileAsync(
          ffmpegPath,
          [
            "-y", "-hide_banner", "-loglevel", "error", "-i", visualSourcePath,
            "-vf", subFilter,
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
            "-c:a", "copy", "-movflags", "+faststart",
            captionedPath
          ],
          { maxBuffer: 8 * 1024 * 1024, timeout: 180_000 }
        );
        finalPath = captionedPath;
      } catch {
        finalPath = visualSourcePath;
      }
    }

    const mp4Buffer = await fs.readFile(finalPath);
    const hasFaceLock = faceCropMode !== "off" && segments.some(s => Boolean(s.face));
    const exportFilename = formatPodcastExportFilename(projectName, aspect, hasFaceLock);

    // 4. Optional save directly back to project Media Library
    let savedAssetId = "";
    if (saveToProject) {
      const objectPath = `${projectId}/${crypto.randomUUID()}-${exportFilename.replace(/[^\w.\- ]+/g, "_")}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, mp4Buffer, { contentType: "video/mp4", upsert: false });
      if (!upErr) {
        const { data: inserted } = await supabase
          .from("media_assets")
          .insert({
            project_id: projectId,
            uploaded_by: user.id,
            bucket_id: "project-media",
            object_path: objectPath,
            original_filename: exportFilename,
            media_type: "video",
            mime_type: "video/mp4",
            size_bytes: mp4Buffer.byteLength,
            metadata: { folder: "Podcast Exports", aspect, resolution, faceCropMode }
          })
          .select("id")
          .single();
        savedAssetId = inserted?.id ?? "";
      }
    }

    const asciiFilename = exportFilename.replace(/[^\x20-\x7E]/g, "_");
    return new NextResponse(mp4Buffer, {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${asciiFilename}"`,
        "Content-Length": String(mp4Buffer.byteLength),
        "Cache-Control": "no-store",
        "X-Drix-Export-Filename": asciiFilename,
        ...(savedAssetId ? { "X-Drix-Saved-Asset-Id": savedAssetId } : {})
      }
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server-side MP4 render failed." },
      { status: 500 }
    );
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
