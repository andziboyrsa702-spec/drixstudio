import {proxyArgs,validProxyDuration} from "./editing-proxy.js";
import {buildShortMotionFilters} from "./shorts-motion.js";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createWriteStream, createReadStream } from "node:fs";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable, Transform } from "node:stream";

type RenderJob = {
  id: string;
  job_type?:string;
  project_id: string;
  input_timeline: unknown;
  output_bucket: "project-exports";
  usage_reservation_id?:string|null;
};

type ClipTransform = {
  scale?: number;
  x?: number;
  y?: number;
  rotation?: number;
  opacity?: number;
  flipH?: boolean;
  fill?:boolean;
  keyframes?:Array<{timeSec:number;cx:number;cy:number;zoom:number}>;
};

type ClipColorGrade = {
  exposure?: number;
  contrast?: number;
  saturation?: number;
  temperature?: number;
  tint?: number;
  highlights?: number;
  shadows?: number;
};

type ClipAudioSettings = {
  volume?: number;
  muted?: boolean;
  denoise?:boolean;
  fadeIn?: number;
  fadeOut?: number;
};

type CaptionCue = {
  start: number;
  end: number;
  speaker?: string;
  text: string;
  words?:Array<{word:string;start:number;end:number}>;
};

type OverlayLayer = {
  assetId: string;
  startTime?: number;
  endTime?: number;
  x?: number;
  y?: number;
  scale?: number;
  opacity?: number;
};

type AudioTrackClip = {
  assetId: string;
  startTime?: number;
  duration?: number;
  trackId?: "A1" | "A2" | "A3";
  volume?: number;
  duckOnSpeech?: boolean;
  loop?:boolean;
  voiceReplacement?:boolean;
  muted?: boolean;
};

type SequenceMeta = {
  aspectRatio?: "16:9" | "9:16" | "4:5" | "1:1";
  fps?: number;
  resolution?: "720p" | "1080p" | "1440p" | "4k";
  normalizeLufs?: boolean;
  splitWave?:boolean;
  loopEnd?:boolean;
  antiScrollBeats?:Array<{timeSec:number;durationSec:number;zoomFactor:number}>;
  captions?: CaptionCue[];
  captionStyle?: {
    fontSize?: number;
    position?: "bottom" | "center" | "top";
    background?: boolean;
    uppercase?: boolean;
    karaoke?:"off"|"yellow"|"red"|"bold"|"underline"|"clean";
  };
  overlays?: OverlayLayer[];
  mosaicBoxes?:Array<{mode:string;x:number;y:number;width:number;height:number;startTime:number;endTime:number}>;
  editorExportVersion?:number;
  shortsExportVersion?:number;
  musicTracks?: AudioTrackClip[];
  trackStates?: {
    v1Visible?: boolean;
    v2Visible?: boolean;
    v3Visible?: boolean;
    a1Muted?: boolean;
    a2Muted?: boolean;
    a3Muted?: boolean;
  };
};

type ClipChromaKey = {
  enabled?: boolean;
  color?: string;
  similarity?: number;
  blend?: number;
};

type TimelineClip = {
  assetId: string;
  trackId: "V1" | "V2" | "V3";
  startTime: number;
  trimStart: number;
  trimEnd: number;
  speed: number;
  transitionIn: "none" | "cross-dissolve" | "dip-to-black";
  transform: ClipTransform;
  chromaKey: ClipChromaKey;
  color: ClipColorGrade;
  audio: ClipAudioSettings;
  sequenceMeta?: SequenceMeta;
};

type MediaAsset = {
  id: string;
  project_id: string;
  bucket_id: string;
  object_path: string;
  media_type: string;
  mime_type: string | null;
  size_bytes: number | null;
};

type Probe = {
  streams: Array<{ codec_type?: string; width?: number; height?: number; duration?: string; nb_frames?:string; start_time?:string }>;
  format?: { duration?: string };
};

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const workerId = process.env.WORKER_ID;
if (!supabaseUrl || !serviceKey || !workerId) {
  throw new Error("SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and WORKER_ID are required.");
}

const workerAttemptId = randomUUID();
const workerLeaseId = workerId.slice(0, 150) + ":" + workerAttemptId;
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
const healthPort = numberEnv("WORKER_HEALTH_PORT", numberEnv("PORT", 8080));
const maxPollBackoffMs = numberEnv("MAX_POLL_BACKOFF_MS", 30_000);
let stopping = false;
let activeJobId: string | null = null;
let lastSuccessfulPollAt = 0;
let lastSuccessfulDbActivityAt = 0;
let lastQueueError: string | null = null;
let lastRecoverySweepAt = 0;

function numberEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function run(command: string, args: string[], timeout = timeoutMs): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), timeout);
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr = (stderr + chunk).slice(-12000);
    });
    child.on("error", error => {
      clearTimeout(timer);
      reject(error);
    });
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

async function downloadAsset(
  asset: MediaAsset,
  directory: string,
  prefix: string,
  allowedTypes: string[]
): Promise<string> {
  if (asset.bucket_id !== "project-media" || !allowedTypes.includes(asset.media_type)) {
    throw new Error(`Unsupported asset type "${asset.media_type}" for ${prefix}.`);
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

  const destination = join(
    directory,
    `${prefix}-${basename(asset.object_path).replace(/[^a-zA-Z0-9._-]/g, "_")}`
  );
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
  const { data, error } = await db
    .from("render_jobs")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", jobId)
    .eq("worker_job_id", workerLeaseId)
    .eq("status", "running")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Could not update render job: ${error.message}`);
  if (!data) throw new Error("Render job lease was lost before the worker update.");
  lastSuccessfulDbActivityAt = Date.now();
}

function parseTimeline(value: unknown): TimelineClip[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) {
    throw new Error("The saved timeline must contain between 1 and 100 clips.");
  }
  let legacyCursor = 0;
  return value.map((item, index) => {
    if (!item || typeof item !== "object") throw new Error(`Clip ${index + 1} is invalid.`);
    const clip = item as Record<string, unknown>;
    if (
      typeof clip.assetId !== "string" ||
      typeof clip.trimStart !== "number" ||
      !Number.isFinite(clip.trimStart) ||
      typeof clip.trimEnd !== "number" ||
      !Number.isFinite(clip.trimEnd) ||
      clip.trimStart < 0 ||
      clip.trimEnd <= clip.trimStart
    ) {
      throw new Error(`Clip ${index + 1} has invalid trim points.`);
    }
    const duration = clip.trimEnd - clip.trimStart;
    if (duration > maxClipSeconds) throw new Error(`Clip ${index + 1} exceeds the maximum clip duration.`);
    const speedRaw = typeof clip.speed === "number" && Number.isFinite(clip.speed) ? clip.speed : 1;
    const speed = clamp(speedRaw, 0.25, 4);
    const startTime = typeof clip.startTime === "number" && Number.isFinite(clip.startTime)
      ? Math.max(0, clip.startTime)
      : legacyCursor;
    legacyCursor = Math.max(legacyCursor, startTime + duration / speed);
    const trackId = clip.trackId === "V2" || clip.trackId === "V3" ? clip.trackId : "V1";
    const transitionRaw =
      clip.transitionIn === "cross-dissolve" || clip.transitionIn === "dip-to-black"
        ? clip.transitionIn
        : "none";
    return {
      assetId: clip.assetId,
      trackId,
      startTime,
      trimStart: clip.trimStart,
      trimEnd: clip.trimEnd,
      speed,
      transitionIn: transitionRaw,
      transform: (clip.transform && typeof clip.transform === "object" ? clip.transform : {}) as ClipTransform,
      chromaKey: (clip.chromaKey && typeof clip.chromaKey === "object" ? clip.chromaKey : {}) as ClipChromaKey,
      color: (clip.color && typeof clip.color === "object" ? clip.color : {}) as ClipColorGrade,
      audio: (clip.audio && typeof clip.audio === "object" ? clip.audio : {}) as ClipAudioSettings,
      sequenceMeta:
        clip.sequenceMeta && typeof clip.sequenceMeta === "object"
          ? (clip.sequenceMeta as SequenceMeta)
          : undefined
    };
  });
}

function resolveDimensions(
  resolution: SequenceMeta["resolution"],
  aspectRatio: SequenceMeta["aspectRatio"]
): { width: number; height: number } {
  const shortSide =
    resolution === "720p" ? 720 : resolution === "1440p" ? 1440 : resolution === "4k" ? 2160 : 1080;
  let w = 1920;
  let h = 1080;
  if (aspectRatio === "9:16") {
    w = shortSide;
    h = Math.round((shortSide * 16) / 9);
  } else if (aspectRatio === "4:5") {
    w = shortSide;
    h = Math.round((shortSide * 5) / 4);
  } else if (aspectRatio === "1:1") {
    w = shortSide;
    h = shortSide;
  } else {
    h = shortSide;
    w = Math.round((shortSide * 16) / 9);
  }
  // libx264 requires even dimensions
  return { width: w - (w % 2), height: h - (h % 2) };
}

function buildAtempoChain(speed: number): string[] {
  const filters: string[] = [];
  let remaining = speed;
  while (remaining > 2.0) {
    filters.push("atempo=2.0");
    remaining /= 2.0;
  }
  while (remaining < 0.5) {
    filters.push("atempo=0.5");
    remaining /= 0.5;
  }
  if (Math.abs(remaining - 1) > 0.001) {
    filters.push(`atempo=${remaining.toFixed(4)}`);
  }
  return filters;
}

function buildClipVideoFilters(
  clip: TimelineClip,
  width: number,
  height: number,
  fps: number,
  clipOutDuration: number
): string {
  const filters: string[] = [];

  // Speed
  if (Math.abs(clip.speed - 1) > 0.001) {
    filters.push(`setpts=PTS/${clip.speed.toFixed(4)}`);
  }

  // Fit source to target frame first, then apply zoom/pan transform
  const scalePct = clamp(clip.transform.scale ?? 100, 25, 250);
  const posX = clamp(clip.transform.x ?? 0, -50, 50);
  const posY = clamp(clip.transform.y ?? 0, -50, 50);
  const rotation = clamp(clip.transform.rotation ?? 0, -180, 180);

  if(clip.transform.fill===true){
    filters.push(...buildShortMotionFilters(clip.transform.keyframes,width,height,fps,clipOutDuration,scalePct,posX,posY));
  } else   if (scalePct > 100) {
    const sw = Math.round((width * scalePct) / 100);
    const sh = Math.round((height * scalePct) / 100);
    const maxOffsetX = Math.max(0, sw - width);
    const maxOffsetY = Math.max(0, sh - height);
    const cropX = Math.round(clamp(maxOffsetX / 2 - (posX / 100) * width, 0, maxOffsetX));
    const cropY = Math.round(clamp(maxOffsetY / 2 - (posY / 100) * height, 0, maxOffsetY));
    filters.push(
      `scale=${sw}:${sh}:force_original_aspect_ratio=increase`,
      `crop=${sw}:${sh}`,
      `crop=${width}:${height}:${cropX}:${cropY}`
    );
  } else {
    const sw = Math.max(2, Math.round((width * scalePct) / 100) & ~1);
    const sh = Math.max(2, Math.round((height * scalePct) / 100) & ~1);
    const padX = `max(0,min(ow-iw,(ow-iw)/2+${(posX / 100) * width}))`;
    const padY = `max(0,min(oh-ih,(oh-ih)/2+${(posY / 100) * height}))`;
    filters.push(
      `scale=${sw}:${sh}:force_original_aspect_ratio=decrease`,
      `pad=${width}:${height}:'${padX}':'${padY}':black`
    );
  }

  if (clip.transform.flipH) {
    filters.push("hflip");
  }
  if (Math.abs(rotation) > 0.1) {
    const rad = (rotation * Math.PI) / 180;
    filters.push(`rotate=${rad.toFixed(4)}:fillcolor=black:ow=${width}:oh=${height}`);
  }

  // Real Color Grading (exposure, contrast, saturation, temperature, tint, highlights, shadows)
  const exposure = clamp(clip.color.exposure ?? 0, -100, 100);
  const contrast = clamp(clip.color.contrast ?? 0, -100, 100);
  const saturation = clamp(clip.color.saturation ?? 0, -100, 100);
  const temperature = clamp(clip.color.temperature ?? 0, -100, 100);
  const tint = clamp(clip.color.tint ?? 0, -100, 100);
  const highlights = clamp(clip.color.highlights ?? 0, -100, 100);
  const shadows = clamp(clip.color.shadows ?? 0, -100, 100);

  if (exposure !== 0 || contrast !== 0 || saturation !== 0) {
    const b = clamp(exposure / 200, -0.5, 0.5).toFixed(3);
    const c = clamp(1 + contrast / 100, 0.2, 2.0).toFixed(3);
    const s = clamp(1 + saturation / 100, 0.0, 2.5).toFixed(3);
    filters.push(`eq=brightness=${b}:contrast=${c}:saturation=${s}`);
  }

  if (temperature !== 0 || tint !== 0 || highlights !== 0 || shadows !== 0) {
    const rm = clamp(temperature / 250, -0.4, 0.4).toFixed(3);
    const bm = clamp(-temperature / 250, -0.4, 0.4).toFixed(3);
    const gm = clamp(tint / 250, -0.4, 0.4).toFixed(3);
    const rs = clamp(shadows / 350, -0.3, 0.3).toFixed(3);
    const rh = clamp(highlights / 350, -0.3, 0.3).toFixed(3);
    filters.push(
      `colorbalance=rm=${rm}:gm=${gm}:bm=${bm}:rs=${rs}:gs=${rs}:bs=${rs}:rh=${rh}:gh=${rh}:bh=${rh}`
    );
  }

  // Chroma key / green screen removal
  if (clip.chromaKey?.enabled) {
    const cleanHex = String(clip.chromaKey.color || "#00b140").replace(/[^0-9a-fA-F]/g, "").slice(0, 6) || "00b140";
    const sim = clamp(clip.chromaKey.similarity ?? 0.22, 0.05, 0.55).toFixed(2);
    const blend = clamp(clip.chromaKey.blend ?? 0.08, 0.0, 0.3).toFixed(2);
    filters.push(`chromakey=0x${cleanHex}:${sim}:${blend}`);
  }

  // Opacity fade / Dip-to-black / Cross-dissolve transition in
  if (clip.transitionIn === "dip-to-black" || clip.transitionIn === "cross-dissolve") {
    const fadeDur = Math.min(0.6, clipOutDuration / 3);
    filters.push(`fade=t=in:st=0:d=${fadeDur.toFixed(2)}`);
  }

  filters.push(`fps=${fps}`, "setsar=1", "format=yuv420p");
  return filters.join(",");
}

function buildClipAudioFilters(clip: TimelineClip, clipOutDuration: number): string {
  const filters: string[] = [];
  if (Math.abs(clip.speed - 1) > 0.001) {
    filters.push(...buildAtempoChain(clip.speed));
  }
  if(clip.audio.denoise===true)filters.push("afftdn=nf=-25");
  const muted = Boolean(clip.audio.muted);
  const vol = muted ? 0 : clamp(clip.audio.volume ?? 1, 0, 2);
  if (Math.abs(vol - 1) > 0.001) {
    filters.push(`volume=${vol.toFixed(3)}`);
  }
  const fadeIn = clamp(clip.audio.fadeIn ?? 0, 0, clipOutDuration / 2);
  const fadeOut = clamp(clip.audio.fadeOut ?? 0, 0, clipOutDuration / 2);
  if (fadeIn > 0.05) {
    filters.push(`afade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
  }
  if (fadeOut > 0.05) {
    const st = Math.max(0, clipOutDuration - fadeOut);
    filters.push(`afade=t=out:st=${st.toFixed(2)}:d=${fadeOut.toFixed(2)}`);
  }
  filters.push("aresample=48000");
  return filters.join(",");
}

function formatAssTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const ticks = Math.round(safe * 100);
  const cs = ticks % 100;
  const total = Math.floor(ticks / 100);
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function buildAssSubtitles(
  captions: CaptionCue[],
  width: number,
  height: number,
  style?: SequenceMeta["captionStyle"]
): string {
  const fontSize = Math.round(((style?.fontSize ?? 18) / 18) * Math.max(28, height * 0.042));
  const alignment = style?.position === "top" ? 8 : style?.position === "center" ? 5 : 2;
  const borderStyle = style?.background === false ? 1 : 3;
  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,DejaVu Sans,${fontSize},&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,-1,0,0,0,100,100,0,0,${borderStyle},2,0,${alignment},40,40,48,1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"
  ];
  const esc=(v:string)=>v.replace(/\\/g,"／").replace(/[{}]/g,"").replace(/\r?\n/g,"\\N");
  const line=(start:number,end:number,text:string)=>`Dialogue: 0,${formatAssTime(start)},${formatAssTime(end)},Default,,0,0,0,,${text}`;
  const events=captions.flatMap(c=>{
    if(typeof c.text!=="string"||!c.text.trim()||c.end<=c.start||style?.karaoke==="off")return [];
    const words=(Array.isArray(c.words)?c.words:[]).filter(w=>typeof w.word==="string"&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.end>w.start&&w.start>=c.start-.1&&w.end<=c.end+.1).slice(0,100);
    const transform=(text:string)=>esc(style?.uppercase?text.toUpperCase():text);
    const mode=style?.karaoke;
    if(!mode||mode==="clean"||!words.length)return [line(c.start,c.end,transform((c.speaker?c.speaker+": ":"")+c.text))];
    const tag=mode==="yellow"?"{\\c&H004DD8FF&}":mode==="red"?"{\\c&H00634DFF&}":mode==="underline"?"{\\u1}":"{\\fscx108\\fscy108}";
    const output:string[]=[];const plain=words.map(w=>transform(w.word)).join(" ");let cursor=c.start;
    for(let i=0;i<words.length;i++){const a=Math.max(cursor,c.start,words[i].start),b=Math.min(c.end,words[i].end);if(a>cursor)output.push(line(cursor,a,plain));if(b>a)output.push(line(a,b,words.map((w,j)=>j===i?tag+transform(w.word)+"{\\r}":transform(w.word)).join(" ")));cursor=Math.max(cursor,b);}
    if(cursor<c.end)output.push(line(cursor,c.end,plain));return output;
  });
  return [...header, ...events, ""].join("\n");
}

async function renderJob(job: RenderJob) {
  const workDir = await mkdtemp(join(process.env.TEMP_DIR || tmpdir(), "drix-render-"));
  let uploadedPath: string | undefined;
  let heartbeatRunning = false;
  const heartbeat = setInterval(() => {
    if (heartbeatRunning) return;
    heartbeatRunning = true;
    void updateJob(job.id, {})
      .catch(error => console.error(JSON.stringify({ event: "render_heartbeat_failed", jobId: job.id, message: error instanceof Error ? error.message : "Unknown error" })))
      .finally(() => { heartbeatRunning = false; });
  }, 60_000);
  heartbeat.unref();
  try {
    let outputFile:string;
    let expectedOutputDuration:number|null=null;
    if(job.job_type==="proxy"){
      const input=Array.isArray(job.input_timeline)?job.input_timeline[0]:null;
      if(!input||!job.usage_reservation_id||typeof input.assetId!=="string"||typeof input.sourcePath!=="string"||!Number.isFinite(input.reservedSeconds)||input.reservedSeconds<=0||input.reservedSeconds>maxTotalSeconds)throw Error("Invalid proxy job.");
      const {data:asset,error}=await db.from("media_assets").select("id,project_id,bucket_id,object_path,media_type,mime_type,size_bytes").eq("id",input.assetId).eq("project_id",job.project_id).maybeSingle();
      if(error||!asset||asset.object_path!==input.sourcePath)throw Error("Proxy source changed or is unavailable.");
      const source=await downloadAsset(asset as MediaAsset,workDir,"proxy-source",["video"]);
      const original=await probe(source);
      const duration=Number(original.format?.duration);
      if(!original.streams.some(s=>s.codec_type==="video")||!Number.isFinite(duration)||duration<=0||duration>input.reservedSeconds+.25||duration>maxTotalSeconds)throw Error("Source exceeds proxy reservation or contains no video.");
      await updateJob(job.id,{progress:15});
      outputFile=join(workDir,"editing-proxy.mp4");
      // Prefer supported host hardware; FFmpeg may choose software. Retry on CPU if necessary.
      try{await run("ffmpeg",proxyArgs(source,outputFile,true));}
      catch{await run("ffmpeg",proxyArgs(source,outputFile,false));}
      const result=await probe(outputFile);
      const originalVideo=original.streams.find(s=>s.codec_type==="video"),proxyVideo=result.streams.find(s=>s.codec_type==="video");
      if(originalVideo?.nb_frames&&proxyVideo?.nb_frames&&Number.isFinite(Number(originalVideo.nb_frames))&&Number(originalVideo.nb_frames)!==Number(proxyVideo.nb_frames))throw Error("Proxy frame count differs from source.");
      if(original.streams.some(s=>s.codec_type==="audio")&&!result.streams.some(s=>s.codec_type==="audio"))throw Error("Proxy audio stream is missing.");
      if(!validProxyDuration(duration,Number(result.format?.duration))||!result.streams.some(s=>s.codec_type==="video"&&(s.width??Infinity)<=960&&(s.height??Infinity)<=960))throw Error("Proxy validation failed; original source retained.");
    }else{
    const clips = parseTimeline(job.input_timeline);
    const meta = clips[0]?.sequenceMeta;
    if(!job.usage_reservation_id||(!meta?.editorExportVersion&&!meta?.shortsExportVersion))throw Error("This job predates the verified export contract. Requeue from the current editor.");
    const { width, height } = resolveDimensions(meta?.resolution, meta?.aspectRatio);
    const fps = [24, 25, 30, 50, 60].includes(meta?.fps ?? 30) ? (meta?.fps as number) : 30;

    const trackStates = meta?.trackStates ?? {};
    const musicTracks = (meta?.musicTracks ?? []).filter(track => track.assetId && !track.muted);
    const videoEnd = clips.reduce(
      (end, clip) => Math.max(end, clip.startTime + (clip.trimEnd - clip.trimStart) / clip.speed),
      0
    );
    const audioEnd = musicTracks.reduce(
      (end, track) => Math.max(end, (track.startTime ?? 0) + (track.duration ?? 0)),
      0
    );
    const totalDuration = Math.max(videoEnd, audioEnd);
    expectedOutputDuration=totalDuration;
    if (totalDuration > maxTotalSeconds) throw new Error("The sequence exceeds the maximum export duration.");

    const overlayLayers=trackStates.v2Visible===false?[]:(meta?.overlays??[]);
    if(overlayLayers.length>12)throw Error("Too many image overlays.");
    const privacy=meta?.mosaicBoxes??[];
    if(privacy.length>40||privacy.some(b=>b.mode!=="solid"||![b.x,b.y,b.width,b.height,b.startTime,b.endTime].every(Number.isFinite)||b.width<=0||b.height<=0||b.width>100||b.height>100||b.x<0||b.x>100||b.y<0||b.y>100||b.startTime<0||b.endTime<=b.startTime))throw Error("Unsupported or invalid privacy cover. Export stopped.");

    const assetIds = [
      ...new Set([
        ...clips.map(clip => clip.assetId),
        ...overlayLayers.map(o=>o.assetId),
        ...musicTracks.map(track => track.assetId)
      ])
    ];

    const { data: assets, error: assetError } = await db
      .from("media_assets")
      .select("id, project_id, bucket_id, object_path, media_type, mime_type, size_bytes")
      .eq("project_id", job.project_id)
      .in("id", assetIds);
    if (assetError || !assets || assets.length !== assetIds.length) {
      throw new Error("One or more source assets are missing or do not belong to this project.");
    }
    const byId = new Map((assets as MediaAsset[]).map(asset => [asset.id, asset]));
    const downloadedCache = new Map<string, string>();
    const intermediateFiles: string[] = [];

    // Pass 1: Render each clip with trim, speed, transform, color grade, transition and audio mix
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];
      const asset = byId.get(clip.assetId);
      if (!asset) throw new Error("A source clip is not available in this project.");

      let source = downloadedCache.get(asset.id);
      if (!source) {
        source = await downloadAsset(asset, workDir, `video-${i}`, ["video"]);
        downloadedCache.set(asset.id, source);
      }

      const sourceProbe = await probe(source);
      const video = sourceProbe.streams.find(stream => stream.codec_type === "video");
      if (!video) throw new Error("A source file does not contain a video stream.");
      const sourceDuration = Number(video.duration || sourceProbe.format?.duration || 0);
      if (sourceDuration > 0 && clip.trimEnd > sourceDuration + 0.5) {
        throw new Error(`Clip ${i + 1} ends beyond the source media duration.`);
      }

      const hasAudio = sourceProbe.streams.some(stream => stream.codec_type === "audio");
      const intermediate = join(workDir, `clip-${i}.mp4`);
      const srcDuration = clip.trimEnd - clip.trimStart;
      const outDuration = srcDuration / clip.speed;

      const vf = buildClipVideoFilters(clip, width, height, fps, outDuration);
      const af = buildClipAudioFilters(clip, outDuration);

      const args = ["-y", "-ss", String(clip.trimStart), "-t", String(srcDuration), "-i", source];
      if (!hasAudio) {
        args.push("-f", "lavfi", "-t", String(outDuration), "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
      }
      args.push(
        "-map", "0:v:0",
        "-map", hasAudio ? "0:a:0" : "1:a:0",
        "-vf", vf,
        "-af", af,
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart",
        intermediate
      );
      await run("ffmpeg", args);
      intermediateFiles.push(intermediate);
      await updateJob(job.id, { progress: Math.min(72, 5 + Math.round(((i + 1) / clips.length) * 65)) });
    }

    // Pass 2: Compose clips at absolute timeline positions across V1/V2/V3 and mix their audio.
    const orderedClips = clips.slice().sort((left, right) => {
      const trackOrder = { V1: 0, V2: 1, V3: 2 };
      return trackOrder[left.trackId] - trackOrder[right.trackId] || left.startTime - right.startTime;
    });
    const orderedIntermediateFiles = orderedClips.map(clip => intermediateFiles[clips.indexOf(clip)]);
    const compositionArgs = [
      "-y",
      "-f", "lavfi", "-i", `color=c=black:s=${width}x${height}:r=${fps}:d=${totalDuration}`,
      "-f", "lavfi", "-t", String(totalDuration), "-i", "anullsrc=channel_layout=stereo:sample_rate=48000"
    ];
    for (const file of orderedIntermediateFiles) compositionArgs.push("-i", file);
    const filterParts: string[] = ["[0:v]format=yuv420p[base0]", `[1:a]atrim=duration=${totalDuration},asetpts=PTS-STARTPTS[base_audio]`];
    let videoChain = "[base0]";
    const audioLabels = ["[base_audio]"];

    for (let i = 0; i < orderedClips.length; i++) {
      const clip = orderedClips[i];
      const inputIndex = i + 2;
      const clipDuration = (clip.trimEnd - clip.trimStart) / clip.speed;
      const start = Math.max(0, clip.startTime);
      const end = Math.min(totalDuration, start + clipDuration);
      const videoLabel = `clip_video_${i}`;
      const nextVideoLabel = `composite_${i + 1}`;
      const audioLabel = `clip_audio_${i}`;
      const delayMs = Math.round(start * 1000);
      const trackVisible = clip.trackId === "V1"
        ? trackStates.v1Visible !== false
        : clip.trackId === "V2" ? trackStates.v2Visible !== false : trackStates.v3Visible !== false;
      if (trackVisible) {
        filterParts.push(
          `[${inputIndex}:v]setpts=PTS-STARTPTS+${start.toFixed(4)}/TB[${videoLabel}]`,
          `${videoChain}[${videoLabel}]overlay=eof_action=pass:shortest=0:enable='between(t,${start.toFixed(4)},${end.toFixed(4)})'[${nextVideoLabel}]`
        );
        videoChain = `[${nextVideoLabel}]`;
      }
      const clipAudioVolume = trackStates.a1Muted ? 0 : 1;
      filterParts.push(
        `[${inputIndex}:a]asetpts=PTS-STARTPTS,volume=${clipAudioVolume.toFixed(3)},adelay=${delayMs}|${delayMs}[${audioLabel}]`
      );
      audioLabels.push(`[${audioLabel}]`);
    }

    const musicInputIndexes: Array<{ track: AudioTrackClip; inputIndex: number }> = [];
    for (const track of musicTracks) {
      const asset = byId.get(track.assetId);
      if (!asset || asset.media_type !== "audio") continue;
      const musicPath = await downloadAsset(asset, workDir, `music-${musicInputIndexes.length}`, ["audio"]);
      if(track.loop!==false)compositionArgs.push("-stream_loop","-1");
      compositionArgs.push("-i",musicPath);
      musicInputIndexes.push({ track, inputIndex: 2 + orderedClips.length + musicInputIndexes.length });
    }

    const duckTracks:string[]=[];const otherTracks:string[]=[];
    for (let i = 0; i < musicInputIndexes.length; i++) {
      const { track, inputIndex } = musicInputIndexes[i];
      const start = clamp(track.startTime ?? 0, 0, totalDuration);
      const duration = clamp(track.duration ?? (totalDuration - start), 0, totalDuration - start);
      if (duration <= 0) continue;
      const trackMuted = track.trackId === "A1"
        ? trackStates.a1Muted
        : (track.trackId ?? "A2") === "A2" ? trackStates.a2Muted : trackStates.a3Muted;
      const volume = trackMuted ? 0 : clamp(track.volume ?? 0.4, 0, 1);
      const delayMs = Math.round(start * 1000);
      const label = `music_audio_${i}`;
      filterParts.push(
        `[${inputIndex}:a]atrim=duration=${duration.toFixed(4)},asetpts=PTS-STARTPTS,volume=${volume.toFixed(3)},adelay=${delayMs}|${delayMs}[${label}]`
      );
      if(track.voiceReplacement)audioLabels.push(`[${label}]`);
      else if(track.duckOnSpeech)duckTracks.push(label);
      else otherTracks.push(`[${label}]`);
    }

    if(duckTracks.length){filterParts.push(`${audioLabels.join("")}amix=inputs=${audioLabels.length}:duration=first:normalize=0[dialogue]`,`[dialogue]asplit=${duckTracks.length+1}[dialogue_out]${duckTracks.map((_,i)=>"[duck_sc_"+i+"]").join("")}`);audioLabels.splice(0,audioLabels.length,"[dialogue_out]");duckTracks.forEach((label,i)=>{const out=`ducked_${i}`;filterParts.push(`[${label}][duck_sc_${i}]sidechaincompress=threshold=0.025:ratio=6:attack=20:release=250[${out}]`);audioLabels.push(`[${out}]`);});}
    audioLabels.push(...otherTracks);
    const loudnormSuffix = (meta?.normalizeLufs ? ",loudnorm=I=-14:TP=-1.5:LRA=11" : "")+(meta?.loopEnd?",afade=t=in:st=0:d=0.12,afade=t=out:st="+Math.max(0,totalDuration-.18).toFixed(3)+":d=0.18":"");
    filterParts.push(`${audioLabels.join("")}amix=inputs=${audioLabels.length}:duration=first:dropout_transition=0:normalize=0${loudnormSuffix}[aout]`);
    const baseMaster = join(workDir, "base-master.mp4");
    compositionArgs.push(
      "-filter_complex", filterParts.join(";"),
      "-map", videoChain,
      "-map", "[aout]",
      "-t", String(totalDuration),
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart",
      baseMaster
    );
    await run("ffmpeg", compositionArgs);
    await updateJob(job.id, { progress: 78 });

    // Pass 3: Apply sequence-level graphics overlay and burned-in captions.
    const hasOverlay=overlayLayers.length>0;
    if(overlayLayers.some(o=>byId.get(o.assetId)?.media_type!=="image"))throw Error("An image overlay source is invalid.");
    const validCaptions = (meta?.captions ?? []).filter(c => c.text?.trim() && c.end > c.start);
    const hasCaptions = validCaptions.length > 0;

    const punches=(Array.isArray(meta?.antiScrollBeats)?meta.antiScrollBeats:[]).slice(0,14).filter(b=>[b.timeSec,b.durationSec,b.zoomFactor].every(Number.isFinite)&&b.timeSec>=0&&b.durationSec>0&&b.durationSec<=4);
    outputFile = baseMaster;
    if (hasOverlay || hasCaptions || meta?.splitWave || punches.length || privacy.length) {
      outputFile = join(workDir, "export.mp4");
      const finalArgs = ["-y", "-i", baseMaster];
      const filterParts: string[] = [];
      let vChain = "[0:v]";
      let nextInput = 1;
      if(punches.length){const z=`1+min(0.22,${punches.map(b=>`between(t,${b.timeSec.toFixed(3)},${(b.timeSec+b.durationSec).toFixed(3)})*${clamp(b.zoomFactor-1,0,.22).toFixed(3)}`).join("+")})`;filterParts.push(`${vChain}scale=w='trunc(${width}*(${z})/2)*2':h='trunc(${height}*(${z})/2)*2':eval=frame,crop=${width}:${height}:(iw-${width})/2:(ih-${height})/2[v_punch]`);vChain="[v_punch]";}
      if(meta?.splitWave){const top=Math.floor(height*.56/2)*2,bottom=height-top;filterParts.push(`${vChain}scale=${width}:${top}:force_original_aspect_ratio=increase,crop=${width}:${top},setsar=1[top]`,`[0:a]showwaves=s=${width}x${bottom}:mode=cline:rate=${fps}:colors=0xff5468|white[wave]`,`[top][wave]vstack=inputs=2[v_split]`);vChain="[v_split]";}
      for(const [i,overlayLayer] of overlayLayers.entries()){
        const logoAsset = byId.get(overlayLayer.assetId)!;
        const logoPath = await downloadAsset(logoAsset, workDir, "logo-"+i, ["image"]);
        finalArgs.push("-i", logoPath);
        const logoIdx = nextInput++;
        const targetLogoW = Math.max(16, Math.round((width * clamp(overlayLayer.scale ?? 16, 5, 80)) / 100));
        const alpha = clamp((overlayLayer.opacity ?? 90) / 100, 0, 1).toFixed(3);
        const posX = clamp(overlayLayer.x ?? 82, 0, 100) / 100;
        const posY = clamp(overlayLayer.y ?? 12, 0, 100) / 100;
        const overlayStart = clamp(overlayLayer.startTime ?? 0, 0, totalDuration);
        const overlayEnd = clamp(overlayLayer.endTime ?? totalDuration, overlayStart, totalDuration);
        filterParts.push(
          `[${logoIdx}:v]scale=${targetLogoW}:-1,format=rgba,colorchannelmixer=aa=${alpha}[logo_rgba_${i}]`,
          `${vChain}[logo_rgba_${i}]overlay=x=(W*${posX.toFixed(3)}-w/2):y=(H*${posY.toFixed(3)}-h/2):format=auto:enable='between(t,${overlayStart.toFixed(4)},${overlayEnd.toFixed(4)})'[v_logo_${i}]`
        );
        vChain = `[v_logo_${i}]`;
      }

      for(const [i,box] of privacy.entries()){
        const x=Math.max(0,Math.floor((box.x-box.width/2)*width/100)),y=Math.max(0,Math.floor((box.y-box.height/2)*height/100));
        const right=Math.min(width,Math.ceil((box.x+box.width/2)*width/100)),bottom=Math.min(height,Math.ceil((box.y+box.height/2)*height/100));
        if(right<=x||bottom<=y)throw Error("Privacy cover falls outside frame.");
        filterParts.push(`${vChain}drawbox=x=${x}:y=${y}:w=${right-x}:h=${bottom-y}:color=black:t=fill:enable='between(t,${box.startTime.toFixed(4)},${box.endTime.toFixed(4)})'[privacy_${i}]`);
        vChain=`[privacy_${i}]`;
      }
      if (hasCaptions) {
        const assPath = join(workDir, "captions.ass");
        await writeFile(assPath, buildAssSubtitles(validCaptions, width, height, meta?.captionStyle), "utf8");
        const escapedAss = assPath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
        filterParts.push(`${vChain}ass='${escapedAss}'[v_cc]`);
        vChain = "[v_cc]";
      }

      finalArgs.push(
        "-filter_complex", filterParts.join(";"),
        "-map", vChain,
        "-map", "0:a:0",
        "-c:v", "libx264",
        "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart",
        outputFile
      );
      await run("ffmpeg", finalArgs);
    }

    }
    await updateJob(job.id, { progress: 90 });

    if(expectedOutputDuration!==null){
      const validation=await probe(outputFile);
      const outputDuration=Number(validation.format?.duration);
      if(!validation.streams.some(s=>s.codec_type==="video"&&Number(s.width)>0&&Number(s.height)>0)||!Number.isFinite(outputDuration)||Math.abs(outputDuration-expectedOutputDuration)>.5)throw Error("Export failed output verification: video stream or timeline duration mismatch.");
    }
    const outputStat = await stat(outputFile);
    if (outputStat.size <= 0 || outputStat.size > maxOutputBytes) {
      throw new Error("The rendered export exceeds the output size limit.");
    }

    const objectPath = `${job.project_id}/${job.job_type==="proxy"?"proxy-":""}${job.id}-${workerAttemptId}.mp4`;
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
      status: "succeeded",
      progress: 100,
      output_path: objectPath,
      output_mime_type: "video/mp4",
      output_size_bytes: outputStat.size,
      error_message: null,
      finished_at: new Date().toISOString()
    });
    console.log(JSON.stringify({ event: "render_succeeded", jobId: job.id, bytes: outputStat.size }));
  } catch (error) {
    if (uploadedPath) {
      await db.storage.from(job.output_bucket).remove([uploadedPath]).catch(() => undefined);
    }
    const safeMessage = error instanceof Error ? error.message.slice(0, 500) : "The export failed unexpectedly.";
    await updateJob(job.id, {
      status: "failed",
      error_message: safeMessage,
      finished_at: new Date().toISOString()
    });
    if(job.usage_reservation_id){const {error:refundError}=await db.from("usage_records").delete().eq("id",job.usage_reservation_id).eq("project_id",job.project_id).eq("metric","render_seconds");if(refundError)console.error("Failed to refund render usage",refundError.message);}
    console.error(JSON.stringify({ event: "render_failed", jobId: job.id, error: safeMessage }));
  } finally {
    clearInterval(heartbeat);
    await rm(workDir, { recursive: true, force: true });
  }
}

async function recoverExpiredJobs() {
  if (Date.now() - lastRecoverySweepAt < 60_000) return;
  lastRecoverySweepAt = Date.now();

  const staleBefore = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data: staleJobs, error } = await db
    .from("render_jobs")
    .select("id, attempt_count, progress, updated_at")
    .eq("status", "running")
    .lt("updated_at", staleBefore)
    .order("updated_at", { ascending: true })
    .limit(25);
  if (error) throw new Error(`Could not inspect expired render leases: ${error.message}`);

  const expiredJobs = (staleJobs ?? []) as Array<{
    id: string;
    attempt_count: number;
    progress: number;
    updated_at: string;
  }>;
  for (const staleJob of expiredJobs) {
    const now = new Date().toISOString();
    const exhausted = staleJob.attempt_count >= 3;
    const { data: recovered, error: recoveryError } = await db
      .from("render_jobs")
      .update({
        status: exhausted ? "failed" : "queued",
        progress: exhausted ? staleJob.progress : 0,
        worker_job_id: null,
        started_at: null,
        finished_at: exhausted ? now : null,
        error_message: exhausted
          ? "The render worker stopped responding after the retry limit."
          : "The previous render worker stopped responding. The job was returned to the queue.",
        updated_at: now
      })
      .eq("id", staleJob.id)
      .eq("status", "running")
      .eq("updated_at", staleJob.updated_at)
      .select("id")
      .maybeSingle();

    if (recoveryError) throw new Error(`Could not recover an expired render job: ${recoveryError.message}`);
    if (recovered) {
      console.warn(JSON.stringify({
        event: exhausted ? "render_job_retry_limit_reached" : "render_job_requeued_after_lease_expiry",
        jobId: staleJob.id,
        attemptCount: staleJob.attempt_count
      }));
    }
  }
}

async function poll() {
  await recoverExpiredJobs();
  if (stopping) return;

  const { data, error } = await db.rpc("claim_render_job", { p_worker_id: workerLeaseId }).maybeSingle();
  if (error) throw new Error(`Queue claim failed: ${error.message}`);
  lastSuccessfulPollAt = Date.now();
  lastSuccessfulDbActivityAt = lastSuccessfulPollAt;
  lastQueueError = null;

  if (data && stopping) {
    const claimed = data as RenderJob & { attempt_count?: number };
    await updateJob(claimed.id, {
      status: "queued",
      progress: 0,
      attempt_count: Math.max(0, (claimed.attempt_count ?? 1) - 1),
      worker_job_id: null,
      started_at: null,
      error_message: "Worker shutdown was requested before rendering began."
    });
    return;
  }

  if (data) {
    const claimed = data as RenderJob;
    activeJobId = claimed.id;
    try {
      await renderJob(claimed);
    } finally {
      activeJobId = null;
    }
  }
}

const healthServer = createServer((request, response) => {
  if (request.method !== "GET" || request.url !== "/healthz") {
    response.writeHead(404, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "Not found" }));
    return;
  }
  const recentPoll = Date.now() - lastSuccessfulPollAt < 120_000;
  const recentWorkerActivity = Date.now() - lastSuccessfulDbActivityAt < 120_000;
  const healthy = !stopping && (activeJobId !== null ? recentWorkerActivity : recentPoll);
  response.writeHead(healthy ? 200 : 503, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  }).end(JSON.stringify({
    status: healthy ? "ok" : "degraded",
    workerId,
    activeJob: activeJobId !== null,
    lastSuccessfulPollAt: new Date(lastSuccessfulPollAt).toISOString(),
    lastSuccessfulDbActivityAt: new Date(lastSuccessfulDbActivityAt).toISOString(),
    lastQueueError
  }));
});

healthServer.listen(healthPort, "0.0.0.0", () => {
  console.log(JSON.stringify({ event: "worker_health_listening", port: healthPort }));
});

function stopWorker(signal: string) {
  if (stopping) return;
  stopping = true;
  console.log(JSON.stringify({ event: "worker_shutdown_requested", signal, activeJobId }));
  healthServer.close();
}

process.on("SIGINT", () => stopWorker("SIGINT"));
process.on("SIGTERM", () => stopWorker("SIGTERM"));

console.log(JSON.stringify({ event: "worker_started", workerId }));
let pollFailures = 0;
while (!stopping) {
  let delay = pollMs;
  try {
    await poll();
    pollFailures = 0;
  } catch (error) {
    pollFailures += 1;
    const message = error instanceof Error ? error.message : "Unknown error";
    lastQueueError = message;
    delay = Math.min(maxPollBackoffMs, pollMs * (2 ** Math.min(pollFailures, 8)));
    console.error(JSON.stringify({
      event: "worker_error",
      message,
      retryInMs: delay,
      consecutiveFailures: pollFailures
    }));
  }
  if (!stopping) await new Promise(resolve => setTimeout(resolve, delay));
}
