import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {getEffectiveEntitlementsForUser} from "@/lib/server/effective-entitlements";
import {canUseResolution} from "@/lib/entitlement-access";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/capability-guard";
import { canUserEditProject } from "@/lib/server-project-access";
import { resolveFfmpegExecutable } from "@/lib/ffmpeg-path";
import { safeErrorResponse } from "@/lib/server/api-error";
import {
  buildFfmpegAssSubtitleFilter,
  buildFfmpegAudiogramFilter,
  buildFfmpegColorMatchFilter,
  buildFfmpegFaceCropFilter,
  buildFfmpegMusicDuckFilter,
  buildFfmpegSubtitleFilter,
  buildFfmpegVoiceChainFilter,
  buildPodcastAssKaraoke,
  buildPodcastSrt,
  formatPodcastAudioExportFilename,
  formatPodcastExportFilename,
  resolvePodcastExportDimensions,
  type ColorMatchAdjustment,
  type PodcastCaptionStyle,
  type PodcastExportAspect,
  type PodcastExportResolution,
  type PodcastKaraokeCue,
  type SpeakerFaceBox
} from "@/lib/podcast-engine";
import {
  buildFfmpegAntiScrollFilter,
  buildFfmpegSplitRetentionFilter,
  type AntiScrollBeat
} from "@/lib/shorts-pro-engine";
import { sourceRangeValid } from "@/lib/production-core";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import {
  createPodcastRenderJob,
  getPodcastRenderJob,
  updatePodcastRenderJob
} from "@/lib/podcast-render-jobs";

export const runtime = "nodejs";
export const maxDuration = 300;

const execFileAsync = promisify(execFile);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_SEGMENTS = 60;
const MAX_TOTAL_DURATION_SEC = 1800;

type ExportSegmentInput = {
  assetId: string;
  startSec: number;
  endSec: number;
  label?: string;
  face?: Pick<SpeakerFaceBox, "cx" | "cy" | "w" | "h"> | null;
  colorMatch?: Pick<ColorMatchAdjustment, "brightness" | "contrast" | "saturation"> | null;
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

function sanitizeColorMatch(
  raw: unknown
): Pick<ColorMatchAdjustment, "brightness" | "contrast" | "saturation"> | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const b = Number(r.brightness);
  const c = Number(r.contrast);
  const s = Number(r.saturation);
  if (!Number.isFinite(b) || !Number.isFinite(c) || !Number.isFinite(s)) return null;
  return {
    brightness: Math.max(-0.25, Math.min(0.25, b)),
    contrast: Math.max(0.75, Math.min(1.35, c)),
    saturation: Math.max(0.75, Math.min(1.35, s))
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
    "-y", "-hide_banner", "-loglevel", "error",
    "-ss", seg.startSec.toFixed(3),
    "-t", duration.toFixed(3),
    "-i", inputPath
  ];

  if (hasAudioFallback) {
    args.push(
      "-f", "lavfi", "-t", duration.toFixed(3),
      "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
      "-map", "0:v:0", "-map", "1:a:0"
    );
  } else {
    args.push("-map", "0:v:0", "-map", "0:a:0");
  }

  args.push(
    "-vf", vf,
    "-af", hasAudioFallback ? "aresample=48000,aformat=channel_layouts=stereo" : af,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
    "-shortest", "-movflags", "+faststart",
    outputPath
  );

  await execFileAsync(ffmpegPath, args, { maxBuffer: 8 * 1024 * 1024, timeout: 120_000 });
}

type RenderJobParams = {
  userId: string;
  projectId: string;
  projectName: string;
  segments: ExportSegmentInput[];
  aspect: PodcastExportAspect;
  resolution: PodcastExportResolution;
  outputFormat: "mp4" | "audiogram" | "mp3" | "wav";
  faceCropMode: "off" | "auto" | "closeup";
  voiceChainEnabled: boolean;
  denoiseEnabled: boolean;
  loudnessTarget: -16 | -14 | -19;
  captionStyle: PodcastCaptionStyle;
  subtitleCues: PodcastKaraokeCue[];
  musicSignedUrl: string | null;
  musicVolume: number;
  musicDuckEnabled: boolean;
  splitWaveLayout: boolean;
  antiScrollBeats: AntiScrollBeat[];
  loopEnd: boolean;
  saveToProject: boolean;
  assetUrlMap: Map<string, { url: string; ext: string }>;
  onProgress?: (patch: { status: "downloading" | "rendering" | "mixing"; phaseLabel: string; currentSegment: number; percent: number }) => void;
};

async function executePodcastRender(
  params: RenderJobParams,
  workDir: string
): Promise<{ outputPath: string; filename: string; contentType: string; sizeBytes: number }> {
  const { path: ffmpegPath } = resolveFfmpegExecutable();
  const total = params.segments.length;

  // 1. Download unique source videos ONCE
  params.onProgress?.({ status: "downloading", phaseLabel: "Downloading source footage…", currentSegment: 0, percent: 8 });
  const localInputPaths = new Map<string, string>();
  let downloaded = 0;
  for (const [assetId, info] of params.assetUrlMap.entries()) {
    const res = await fetch(info.url, { signal: AbortSignal.timeout(90_000) });
    if (!res.ok) throw new Error(`Failed downloading source video (HTTP ${res.status}).`);
    const filePath = path.join(workDir, `src-${assetId}${info.ext}`);
    await fs.writeFile(filePath, Buffer.from(await res.arrayBuffer()));
    localInputPaths.set(assetId, filePath);
    downloaded += 1;
    params.onProgress?.({
      status: "downloading",
      phaseLabel: `Downloaded source ${downloaded}/${params.assetUrlMap.size}`,
      currentSegment: 0,
      percent: 8 + Math.round((downloaded / Math.max(1, params.assetUrlMap.size)) * 12)
    });
  }

  let musicPath: string | null = null;
  if (params.musicSignedUrl) {
    const mRes = await fetch(params.musicSignedUrl, { signal: AbortSignal.timeout(60_000) });
    if (!mRes.ok) throw Error("Could not download selected music.");
    {
      musicPath = path.join(workDir, "music-bed.audio");
      await fs.writeFile(musicPath, Buffer.from(await mRes.arrayBuffer()));
    }
  }

  // 2. Render each segment with face-crop, optional camera color match, and voice mastering
  const af = buildFfmpegVoiceChainFilter({
    enabled: params.voiceChainEnabled,
    loudnessTarget: params.loudnessTarget,
    denoise: params.denoiseEnabled
  });
  const segmentFiles: string[] = [];

  for (let i = 0; i < total; i++) {
    const seg = params.segments[i];
    const inputPath = localInputPaths.get(seg.assetId)!;
    const outPath = path.join(workDir, `seg-${String(i).padStart(3, "0")}.mp4`);
    const baseVf = buildFfmpegFaceCropFilter(seg.face ?? null, params.faceCropMode, params.aspect, params.resolution);
    const eqFilter = buildFfmpegColorMatchFilter(seg.colorMatch);
    const vf = eqFilter ? `${eqFilter},${baseVf}` : baseVf;

    params.onProgress?.({
      status: "rendering",
      phaseLabel: `Rendering segment ${i + 1}/${total}…`,
      currentSegment: i + 1,
      percent: 20 + Math.round((i / Math.max(1, total)) * 55)
    });

    try {
      await renderSegment(ffmpegPath, inputPath, outPath, seg, vf, af, false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/matches no streams|Stream map '0:a:0'/i.test(msg)) {
        await renderSegment(ffmpegPath, inputPath, outPath, seg, vf, af, true);
      } else {
        throw err;
      }
    }
    segmentFiles.push(outPath);
  }

  // 3. Concatenate all segments
  params.onProgress?.({ status: "mixing", phaseLabel: "Assembling master timeline…", currentSegment: total, percent: 78 });
  const concatPath = path.join(workDir, "concat-export.mp4");
  if (segmentFiles.length === 1) {
    await fs.copyFile(segmentFiles[0], concatPath);
  } else {
    const listPath = path.join(workDir, "concat.txt");
    await fs.writeFile(listPath, segmentFiles.map(fp => `file '${escapeConcatPath(fp)}'`).join("\n"), "utf8");
    await execFileAsync(
      ffmpegPath,
      ["-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listPath, "-c", "copy", "-movflags", "+faststart", concatPath],
      { maxBuffer: 8 * 1024 * 1024, timeout: 120_000 }
    );
  }

  // 3b. Mix optional background music bed with sidechaincompress auto-ducking
  let mixedPath = concatPath;
  if (musicPath) {
    params.onProgress?.({ status: "mixing", phaseLabel: "Mixing background music bed with auto-ducking…", currentSegment: total, percent: 84 });
    const duckedPath = path.join(workDir, "mixed-music.mp4");
    const duckFilter = buildFfmpegMusicDuckFilter({
      musicVolume: params.musicVolume,
      duckEnabled: params.musicDuckEnabled
    });
    try {
      await execFileAsync(
        ffmpegPath,
        [
          "-y", "-hide_banner", "-loglevel", "error",
          "-i", concatPath, "-i", musicPath,
          "-filter_complex", duckFilter,
          "-map", "0:v:0", "-map", "[aout]",
          "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
          "-shortest", "-movflags", "+faststart",
          duckedPath
        ],
        { maxBuffer: 8 * 1024 * 1024, timeout: 150_000 }
      );
      mixedPath = duckedPath;
    } catch {
      mixedPath = concatPath;
    }
  }

  // 3c. Audio-only master export (MP3 / WAV)
  if (params.outputFormat === "mp3" || params.outputFormat === "wav") {
    const audioOutPath = path.join(workDir, `podcast-master.${params.outputFormat}`);
    const audioArgs =
      params.outputFormat === "mp3"
        ? ["-y", "-hide_banner", "-loglevel", "error", "-i", mixedPath, "-vn", "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "48000", "-ac", "2", audioOutPath]
        : ["-y", "-hide_banner", "-loglevel", "error", "-i", mixedPath, "-vn", "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2", audioOutPath];
    await execFileAsync(ffmpegPath, audioArgs, { maxBuffer: 8 * 1024 * 1024, timeout: 120_000 });
    const stat = await fs.stat(audioOutPath);
    return {
      outputPath: audioOutPath,
      filename: formatPodcastAudioExportFilename(params.projectName, params.outputFormat, params.loudnessTarget),
      contentType: params.outputFormat === "mp3" ? "audio/mpeg" : "audio/wav",
      sizeBytes: stat.size
    };
  }

  // 3d. Audiogram visualizer MP4 OR 50/50 Dual-Screen Split Retention Stack
  let visualSourcePath = mixedPath;
  if (params.outputFormat === "audiogram") {
    params.onProgress?.({ status: "mixing", phaseLabel: "Generating animated audiogram waveform…", currentSegment: total, percent: 89 });
    const audiogramPath = path.join(workDir, "audiogram-base.mp4");
    const agFilter = buildFfmpegAudiogramFilter(params.aspect, params.resolution);
    await execFileAsync(
      ffmpegPath,
      [
        "-y", "-hide_banner", "-loglevel", "error", "-i", mixedPath,
        "-filter_complex", agFilter,
        "-map", "[vout]", "-map", "0:a:0",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
        "-c:a", "copy", "-shortest", "-movflags", "+faststart",
        audiogramPath
      ],
      { maxBuffer: 8 * 1024 * 1024, timeout: 180_000 }
    );
    visualSourcePath = audiogramPath;
  } else if (params.splitWaveLayout) {
    params.onProgress?.({ status: "mixing", phaseLabel: "Building 50/50 Dual-Screen Split Retention layout…", currentSegment: total, percent: 88 });
    const splitPath = path.join(workDir, "split-retention.mp4");
    const dims = resolvePodcastExportDimensions(params.aspect, params.resolution);
    const splitFilter = buildFfmpegSplitRetentionFilter(dims.width, dims.height);
    try {
      await execFileAsync(
        ffmpegPath,
        [
          "-y", "-hide_banner", "-loglevel", "error", "-i", mixedPath,
          "-filter_complex", splitFilter,
          "-map", "[vout]", "-map", "0:a:0",
          "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
          "-c:a", "copy", "-shortest", "-movflags", "+faststart",
          splitPath
        ],
        { maxBuffer: 8 * 1024 * 1024, timeout: 180_000 }
      );
      visualSourcePath = splitPath;
    } catch {
      visualSourcePath = mixedPath;
    }
  }

  // 3d-2. Anti-Scroll Retention Pattern-Interrupt zooms (+ optional seamless Loop-End micro-fade)
  if (params.outputFormat === "mp4" && (params.antiScrollBeats.length > 0 || params.loopEnd)) {
    const dims = resolvePodcastExportDimensions(params.aspect, params.resolution);
    const zoomVf = buildFfmpegAntiScrollFilter(params.antiScrollBeats, dims.width, dims.height);
    if (zoomVf || params.loopEnd) {
      params.onProgress?.({ status: "mixing", phaseLabel: "Applying Anti-Scroll pattern-interrupt cuts…", currentSegment: total, percent: 91 });
      const fxPath = path.join(workDir, "anti-scroll.mp4");
      const fxArgs = ["-y", "-hide_banner", "-loglevel", "error", "-i", visualSourcePath];
      if (zoomVf) fxArgs.push("-vf", zoomVf);
      if (params.loopEnd) {
        const totalDur = Math.max(1, params.segments.reduce((acc, s) => acc + Math.max(0.25, s.endSec - s.startSec), 0));
        const fadeOutStart = Math.max(0.3, totalDur - 0.18).toFixed(2);
        fxArgs.push("-af", `afade=t=in:st=0:d=0.12,afade=t=out:st=${fadeOutStart}:d=0.18`);
      }
      fxArgs.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-c:a", params.loopEnd ? "aac" : "copy", "-movflags", "+faststart", fxPath);
      try {
        await execFileAsync(ffmpegPath, fxArgs, { maxBuffer: 8 * 1024 * 1024, timeout: 180_000 });
        visualSourcePath = fxPath;
      } catch {
        // Keep base video if dynamic filter isn't supported
      }
    }
  }

  // 3e. Word-level ASS karaoke captions burn-in (fallback to SRT)
  let finalPath = visualSourcePath;
  if (params.captionStyle !== "off" && params.subtitleCues.length > 0) {
    params.onProgress?.({ status: "mixing", phaseLabel: "Burning in word-level karaoke captions…", currentSegment: total, percent: 94 });
    const captionedPath = path.join(workDir, "final-captioned.mp4");
    const hasWordTimings = params.subtitleCues.some(c => c.words && c.words.length > 0);
    try {
      let subFilter: string;
      if (hasWordTimings) {
        const assPath = path.join(workDir, "captions.ass");
        await fs.writeFile(assPath, buildPodcastAssKaraoke(params.subtitleCues, params.captionStyle, params.aspect), "utf8");
        subFilter = buildFfmpegAssSubtitleFilter(assPath);
      } else {
        const srtPath = path.join(workDir, "captions.srt");
        await fs.writeFile(srtPath, buildPodcastSrt(params.subtitleCues), "utf8");
        subFilter = buildFfmpegSubtitleFilter(srtPath, params.captionStyle, params.aspect);
      }
      await execFileAsync(
        ffmpegPath,
        ["-y", "-hide_banner", "-loglevel", "error", "-i", visualSourcePath, "-vf", subFilter, "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-c:a", "copy", "-movflags", "+faststart", captionedPath],
        { maxBuffer: 8 * 1024 * 1024, timeout: 180_000 }
      );
      finalPath = captionedPath;
    } catch {
      finalPath = visualSourcePath;
    }
  }

  const stat = await fs.stat(finalPath);
  const hasFaceLock = params.faceCropMode !== "off" && params.segments.some(s => Boolean(s.face));
  return {
    outputPath: finalPath,
    filename: formatPodcastExportFilename(params.projectName, params.aspect, hasFaceLock),
    contentType: "video/mp4",
    sizeBytes: stat.size
  };
}

// GET /api/podcast/export?jobId=... (status polling or &download=1 stream)
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const url = new URL(request.url);
  const jobId = url.searchParams.get("jobId") ?? "";
  const wantDownload = url.searchParams.get("download") === "1";

  const job = getPodcastRenderJob(jobId);
  if (!job || job.userId !== user.id) {
    return NextResponse.json({ error: "Render job not found or expired." }, { status: 404 });
  }

  const {data: accessible}=await supabase.from("projects").select("id").eq("id",job.projectId).maybeSingle();
  if(!accessible)return NextResponse.json({error:"Render job is unavailable."},{status:404});
  if (wantDownload) {
    if (job.status !== "done" || !job.outputPath || !job.filename) {
      return NextResponse.json({ error: "Render is not finished yet." }, { status: 409 });
    }
    const stat = await fs.stat(job.outputPath).catch(()=>null);
    if(!stat?.isFile())return NextResponse.json({error:"Render file is no longer available. Export again."},{status:410});
    const stream=Readable.toWeb(createReadStream(job.outputPath)) as ReadableStream<Uint8Array>;
    const asciiName = job.filename.replace(/[^\x20-\x7E]/g, "_");
    const contentType = job.contentType || "video/mp4";
    const savedAssetId = job.savedAssetId;
    return new NextResponse(stream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${asciiName}"`,
        "Content-Length": String(stat.size),
        "Cache-Control": "no-store",
        "X-Drix-Export-Filename": asciiName,
        ...(savedAssetId ? { "X-Drix-Saved-Asset-Id": savedAssetId } : {})
      }
    });
  }

  return NextResponse.json(
    {
      jobId: job.id,
      status: job.status,
      phaseLabel: job.phaseLabel,
      currentSegment: job.currentSegment,
      totalSegments: job.totalSegments,
      percent: job.percent,
      filename: job.filename,
      sizeBytes: job.sizeBytes,
      savedAssetId: job.savedAssetId,
      error: job.error
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required to export." }, { status: 401 });


  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON request body required." }, { status: 400 });
  }

  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid body."},{status:400});
  const shortsClipId=typeof body.shortsClipId==="string"?body.shortsClipId:"";
  if(!shortsClipId){const gate=await requireUserCapability(supabase,user.id,"multiCamPodcast","Podcast Studio Export");if(!gate.ok)return gate.response;}
  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!UUID_RE.test(projectId)) return NextResponse.json({ error: "Valid projectId is required." }, { status: 400 });
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Project owner or editor access required." }, { status: 403 });
  }

  const rawSegments = Array.isArray(body.segments) ? body.segments : [];
  if (rawSegments.length === 0 || rawSegments.length > MAX_SEGMENTS) {
    return NextResponse.json({ error: `Provide between 1 and ${MAX_SEGMENTS} segments to export.` }, { status: 400 });
  }

  const segments: ExportSegmentInput[] = [];
  let totalDuration = 0;
  for (const item of rawSegments) {
    if (!item || typeof item !== "object") return NextResponse.json({error:"Invalid segment."},{status:400});
    const rec = item as Record<string, unknown>;
    const assetId = typeof rec.assetId === "string" ? rec.assetId : "";
    const startSec = Number(rec.startSec);
    const endSec = Number(rec.endSec);
    if (!UUID_RE.test(assetId) || !Number.isFinite(startSec) || !Number.isFinite(endSec) || startSec < 0 || endSec <= startSec + 0.2) {
      return NextResponse.json({ error: "Each segment requires a valid assetId and startSec < endSec." }, { status: 400 });
    }
    totalDuration += endSec - startSec;
    segments.push({
      assetId,
      startSec,
      endSec,
      label: typeof rec.label === "string" ? rec.label.slice(0, 60) : undefined,
      face: sanitizeFace(rec.face),
      colorMatch: sanitizeColorMatch(rec.colorMatch)
    });
  }

  if (totalDuration > MAX_TOTAL_DURATION_SEC) {
    return NextResponse.json({ error: `Total export duration exceeds 30-minute limit.` }, { status: 413 });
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
  const isAsync = body.async === true;
  if(shortsClipId&&(isAsync||!UUID_RE.test(shortsClipId)))return NextResponse.json({error:"Invalid Shorts variant request."},{status:400});
  const projectName = typeof body.projectName === "string" ? body.projectName : "Podcast Episode";
  const outputFormat: "mp4" | "audiogram" | "mp3" | "wav" =
    body.outputFormat === "audiogram" ? "audiogram" : body.outputFormat === "mp3" ? "mp3" : body.outputFormat === "wav" ? "wav" : "mp4";
  const captionStyle: PodcastCaptionStyle =
    body.captionStyle === "clean" || body.captionStyle === "bold" || body.captionStyle === "yellow" || body.captionStyle === "red"
      ? body.captionStyle
      : "off";
  const musicAssetId = typeof body.musicAssetId === "string" && UUID_RE.test(body.musicAssetId) ? body.musicAssetId : "";
  const musicVolume = typeof body.musicVolume === "number" && Number.isFinite(body.musicVolume) ? Math.max(0.02, Math.min(0.8, body.musicVolume)) : 0.18;
  const musicDuckEnabled = body.musicDuckEnabled !== false;
  const splitWaveLayout = body.layoutMode === "split-wave";
  const loopEnd = body.loopEnd === true;
  const rawBeats = Array.isArray(body.antiScrollBeats) ? body.antiScrollBeats : [];
  const antiScrollBeats: AntiScrollBeat[] = rawBeats.slice(0, 14).map(b => {
    const rec = (b ?? {}) as Record<string, unknown>;
    return {
      timeSec: Math.max(0.1, Number(rec.timeSec) || 0.5),
      durationSec: Math.max(0.3, Math.min(4, Number(rec.durationSec) || 1.4)),
      zoomFactor: Math.max(1.04, Math.min(1.25, Number(rec.zoomFactor) || 1.12)),
      flash: rec.flash === true,
      reason: typeof rec.reason === "string" ? rec.reason.slice(0, 40) : "Beat"
    };
  });

  const rawCues = Array.isArray(body.subtitleCues) ? body.subtitleCues : [];
  const subtitleCues: PodcastKaraokeCue[] = rawCues
    .slice(0, 600)
    .map(c => {
      const rec = (c ?? {}) as Record<string, unknown>;
      const rawWords = Array.isArray(rec.words) ? rec.words : [];
      const words = rawWords
        .map(w => {
          const wr = (w ?? {}) as Record<string, unknown>;
          return { word: typeof wr.word === "string" ? wr.word.slice(0, 48) : "", start: Number(wr.start) || 0, end: Number(wr.end) || 0 };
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

  const uniqueAssetIds = Array.from(new Set(segments.map(s => s.assetId)));
  const { data: assets, error: assetErr } = await supabase
    .from("media_assets")
    .select("id, project_id, object_path, media_type, duration_ms")
    .eq("project_id", projectId)
    .in("id", uniqueAssetIds);

  if (assetErr || !assets || assets.length !== uniqueAssetIds.length) {
    return NextResponse.json({ error: "One or more camera assets were not found in this project." }, { status: 404 });
  }

  if(segments.some(seg=>{const a=assets.find(a=>a.id===seg.assetId);return !a||a.media_type!=="video"||!sourceRangeValid(seg.startSec,seg.endSec,a.duration_ms);}))return NextResponse.json({error:"One or more camera segments exceed their video source."},{status:400});
  const assetUrlMap = new Map<string, { url: string; ext: string }>();
  for (const a of assets) {
    const { data: signed } = await supabase.storage.from("project-media").createSignedUrl(a.object_path, 900);
    if (!signed?.signedUrl) {
      return NextResponse.json({ error: `Could not sign media asset ${a.id}.` }, { status: 500 });
    }
    assetUrlMap.set(a.id, { url: signed.signedUrl, ext: path.extname(a.object_path) || ".mp4" });
  }

  let musicSignedUrl: string | null = null;
  if (musicAssetId) {
    const { data: mAsset } = await supabase
      .from("media_assets")
      .select("object_path")
      .eq("id", musicAssetId)
      .eq("project_id", projectId)
      .eq("media_type","audio")
      .maybeSingle();
    if (mAsset?.object_path) {
      const { data: mSigned } = await supabase.storage.from("project-media").createSignedUrl(mAsset.object_path, 900);
      musicSignedUrl = mSigned?.signedUrl ?? null;
    }
    if(!musicSignedUrl)return NextResponse.json({error:"Selected music is unavailable in this project."},{status:400});
  }

  const renderParams: RenderJobParams = {
    userId: user.id,
    projectId,
    projectName,
    segments,
    aspect,
    resolution,
    outputFormat,
    faceCropMode,
    voiceChainEnabled,
    denoiseEnabled,
    loudnessTarget,
    captionStyle,
    subtitleCues,
    musicSignedUrl,
    musicVolume,
    musicDuckEnabled,
    splitWaveLayout,
    antiScrollBeats,
    loopEnd,
    saveToProject,
    assetUrlMap
  };

  // Async background queue mode (polled live progress bar, zero HTTP timeouts!)
  if (isAsync) {
    const jobId = crypto.randomUUID();
    const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "drix-pod-job-"));
    try{createPodcastRenderJob({ id: jobId, userId: user.id, projectId, totalSegments: segments.length });}catch{await fs.rm(workDir,{recursive:true,force:true});return NextResponse.json({error:"Local render queue unavailable or full."},{status:503});}
    updatePodcastRenderJob(jobId, { workDir });

    void (async () => {
      try {
        const result = await executePodcastRender(
          {
            ...renderParams,
            onProgress: patch => updatePodcastRenderJob(jobId, patch)
          },
          workDir
        );

        let savedAssetId = "";
        if (saveToProject && result.contentType === "video/mp4") {
          const mp4Buf = await fs.readFile(result.outputPath);
          const objectPath = `${projectId}/${crypto.randomUUID()}-${result.filename.replace(/[^\w.\- ]+/g, "_")}`;
          const { error: upErr } = await supabase.storage.from("project-media").upload(objectPath, mp4Buf, { contentType: "video/mp4", upsert: false });
          if (!upErr) {
            const { data: inserted } = await supabase
              .from("media_assets")
              .insert({
                project_id: projectId,
                uploaded_by: user.id,
                bucket_id: "project-media",
                object_path: objectPath,
                original_filename: result.filename,
                media_type: "video",
                mime_type: "video/mp4",
                size_bytes: mp4Buf.byteLength,
                metadata: { folder: "Podcast Exports", aspect, resolution, faceCropMode }
              })
              .select("id")
              .single();
            savedAssetId = inserted?.id ?? "";
          }
        }

        updatePodcastRenderJob(jobId, {
          status: "done",
          phaseLabel: "Ready to download!",
          percent: 100,
          outputPath: result.outputPath,
          filename: result.filename,
          contentType: result.contentType,
          sizeBytes: result.sizeBytes,
          savedAssetId
        });
      } catch (err) {
        console.error("[DRIX Podcast Export]", err instanceof Error ? err.message : err);
        updatePodcastRenderJob(jobId, {
          status: "error",
          phaseLabel: "Render failed",
          error: "We couldn't complete your export. Your project is still available."
        });
      }
    })();

    return NextResponse.json({ jobId, status: "queued" }, { status: 202 });
  }

  let shortsReservation:{admin:ReturnType<typeof createAdminClient>;id:string;owner:string}|null=null;
  if(shortsClipId){
    const {data:clip}=await supabase.from("short_clips").select("source_asset_id,start_seconds,end_seconds,approval_status").eq("id",shortsClipId).eq("project_id",projectId).maybeSingle();
    if(!clip||clip.approval_status!=="approved"||segments.length>2||totalDuration>185||segments.some(s=>s.assetId!==clip.source_asset_id||s.startSec<clip.start_seconds-.01||s.endSec>clip.end_seconds+.01))return NextResponse.json({error:"Approve the saved Short and keep variants within its source bounds."},{status:400});
    const {data:project}=await supabase.from("projects").select("owner_id").eq("id",projectId).maybeSingle();if(!project)return NextResponse.json({error:"Project unavailable."},{status:404});
    const {entitlements,error}=await getEffectiveEntitlementsForUser(supabase,project.owner_id);if(error||!canUseResolution(entitlements,resolution))return NextResponse.json({error:"Export allowance or resolution unavailable."},{status:403});
    let admin:ReturnType<typeof createAdminClient>;try{admin=createAdminClient();}catch{return NextResponse.json({error:"Usage metering unavailable."},{status:503});}
    const reservation=await admin.rpc("reserve_user_usage",{p_user_id:project.owner_id,p_project_id:projectId,p_metric:"render_seconds",p_quantity:Math.ceil(totalDuration),p_monthly_limit:entitlements.limits.renderMinutesPerMonth*60});
    if(reservation.error||!reservation.data)return NextResponse.json({error:"Render allowance unavailable."},{status:429});
    shortsReservation={admin,id:reservation.data,owner:project.owner_id};
  }
  // Synchronous mode (fast single clips / direct downloads)
  let workDir:string|undefined;
  try {
    workDir=await fs.mkdtemp(path.join(os.tmpdir(), "drix-podcast-export-"));
    const result = await executePodcastRender(renderParams, workDir);
    const fileBuf = await fs.readFile(result.outputPath);
    const asciiFilename = result.filename.replace(/[^\x20-\x7E]/g, "_");
    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "Content-Disposition": `attachment; filename="${asciiFilename}"`,
        "Content-Length": String(fileBuf.byteLength),
        "Cache-Control": "no-store",
        "X-Drix-Export-Filename": asciiFilename
      }
    });
  } catch (err) {
    if(shortsReservation)await shortsReservation.admin.from("usage_records").delete().eq("id",shortsReservation.id).eq("user_id",shortsReservation.owner);
    return safeErrorResponse("RENDER_FAILED", err);
  } finally {
    if(workDir)await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
