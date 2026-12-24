import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import crypto from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import { resolveFfmpegExecutable } from "./ffmpeg-path";
import {
  resolveBroadcastEncoderProfile,
  type BroadcastEncoderPreset,
  type BroadcastEncoderProfile
} from "./live-broadcast-engine";
import { isBareRtmpServerUrl } from "./social-platforms";

export type VideoEncoderId =
  | "h264_nvenc"
  | "h264_amf"
  | "h264_qsv"
  | "h264_videotoolbox"
  | "libx264";

export type EncodingMode = "single" | "tee" | "multi";

export function getVideoEncoderLabel(encoder: VideoEncoderId): string {
  switch (encoder) {
    case "h264_nvenc":
      return "NVENC (GPU)";
    case "h264_amf":
      return "AMF (GPU)";
    case "h264_qsv":
      return "QSV (GPU)";
    case "h264_videotoolbox":
      return "VideoToolbox (GPU)";
    default:
      return "x264 (CPU)";
  }
}

export function pickPreferredHardwareEncoders(platform: NodeJS.Platform = process.platform): VideoEncoderId[] {
  if (platform === "darwin") return ["h264_videotoolbox"];
  return ["h264_nvenc", "h264_amf", "h264_qsv"];
}

export function escapeTeeOptionValue(value: string): string {
  return value.replace(/([\\:|[\]])/g, "\\$1");
}

export type TeeOutputTarget = {
  url: string;
  app?: string;
  tcUrl?: string;
};

export function buildTeeMuxerOutput(targets: TeeOutputTarget[]): string {
  return targets
    .map(target => {
      const opts = [
        "f=flv",
        "flvflags=no_duration_filesize",
        "onfail=ignore",
        "rtmp_buffer=0"
      ];
      if (target.app) opts.push(`rtmp_app=${escapeTeeOptionValue(target.app)}`);
      if (target.tcUrl) opts.push(`rtmp_tcurl=${escapeTeeOptionValue(target.tcUrl)}`);
      return `[${opts.join(":")}]${escapeTeeOptionValue(target.url)}`;
    })
    .join("|");
}

export function buildVideoEncoderArgs(
  encoder: VideoEncoderId,
  profile: BroadcastEncoderProfile,
  gop: string
): string[] {
  const base = ["-vf", `scale=${profile.width}:${profile.height}:flags=lanczos`];
  switch (encoder) {
    case "h264_nvenc":
      return [
        ...base,
        "-c:v", "h264_nvenc",
        "-preset", "p3",
        "-tune", "ll",
        "-rc", "cbr",
        "-zerolatency", "1",
        "-bf", "0",
        "-profile:v", "high",
        "-pix_fmt", "yuv420p",
        "-r", String(profile.fps),
        "-g", gop,
        "-b:v", profile.videoBitrate,
        "-maxrate", profile.maxVideoBitrate,
        "-bufsize", profile.bufferSize
      ];
    case "h264_amf":
      return [
        ...base,
        "-c:v", "h264_amf",
        "-quality", "speed",
        "-usage", "ultralowlatency",
        "-rc", "cbr",
        "-profile:v", "high",
        "-pix_fmt", "yuv420p",
        "-r", String(profile.fps),
        "-g", gop,
        "-b:v", profile.videoBitrate,
        "-maxrate", profile.maxVideoBitrate,
        "-bufsize", profile.bufferSize
      ];
    case "h264_qsv":
      return [
        ...base,
        "-c:v", "h264_qsv",
        "-preset", "veryfast",
        "-bf", "0",
        "-profile:v", "high",
        "-pix_fmt", "nv12",
        "-r", String(profile.fps),
        "-g", gop,
        "-b:v", profile.videoBitrate,
        "-maxrate", profile.maxVideoBitrate,
        "-bufsize", profile.bufferSize
      ];
    case "h264_videotoolbox":
      return [
        ...base,
        "-c:v", "h264_videotoolbox",
        "-realtime", "1",
        "-allow_sw", "0",
        "-profile:v", "high",
        "-pix_fmt", "yuv420p",
        "-r", String(profile.fps),
        "-g", gop,
        "-b:v", profile.videoBitrate,
        "-maxrate", profile.maxVideoBitrate,
        "-bufsize", profile.bufferSize
      ];
    default:
      return [
        ...base,
        "-c:v", "libx264",
        "-preset", "superfast",
        "-tune", "zerolatency",
        "-x264-params", "repeat-headers=1:scenecut=0:rc-lookahead=0:sync-lookahead=0:bframes=0",
        "-profile:v", "high",
        "-pix_fmt", "yuv420p",
        "-r", String(profile.fps),
        "-g", gop,
        "-keyint_min", gop,
        "-sc_threshold", "0",
        "-b:v", profile.videoBitrate,
        "-maxrate", profile.maxVideoBitrate,
        "-bufsize", profile.bufferSize
      ];
  }
}

export type RelayDestinationState =
  | "connecting"
  | "publishing"
  | "backpressure"
  | "transport-error"
  | "error"
  | "stopped";

export type RelayDestinationSnapshot = {
  id: string;
  state: RelayDestinationState;
  detail: string;
  frames: number;
  fps: number;
  bitrateKbps: number;
  bytesWritten: number;
};

export type RelaySessionSnapshot = {
  sessionId: string;
  active: boolean;
  preset: BroadcastEncoderPreset;
  width: number;
  height: number;
  targetFps: number;
  targetBitrateKbps: number;
  uptimeSec: number;
  ffmpegSource: "env" | "bundled" | "system";
  encoder: VideoEncoderId;
  encoderLabel: string;
  encodingMode: EncodingMode;
  droppedChunks: number;
  destinations: RelayDestinationSnapshot[];
};

type DestinationRuntime = {
  id: string;
  url: string;
  child: ChildProcess | null;
  closeTunnel: (() => void) | null;
  tunnelConnected: boolean;
  tunnelError: string;
  errTail: string;
  exited: boolean;
  exitCode: number | null;
  closePromise: Promise<void>;
  resolveClose: () => void;
  state: RelayDestinationState;
  detail: string;
  frames: number;
  fps: number;
  bitrateKbps: number;
  bytesWritten: number;
  droppedChunks: number;
  writeBlocked: boolean;
  intentionalStop: boolean;
};

type RelaySession = {
  id: string;
  userId: string;
  ingestToken: string;
  preset: BroadcastEncoderPreset;
  profile: BroadcastEncoderProfile;
  ffmpegSource: "env" | "bundled" | "system";
  encoder: VideoEncoderId;
  encodingMode: EncodingMode;
  startedAt: number;
  lastChunkAt: number;
  destinations: Map<string, DestinationRuntime>;
  sharedChild?: ChildProcess | null;
};

type EndedRelayRecord = {
  ingestToken: string;
  userId: string;
  error: string;
  endedAt: number;
};

const globalStore = globalThis as unknown as {
  __drixRtmpRelaySessions?: Map<string, RelaySession>;
  __drixRtmpRelayEnded?: Map<string, EndedRelayRecord>;
  __drixRtmpRelayJanitor?: ReturnType<typeof setInterval>;
  __drixDetectedVideoEncoders?: Map<string, VideoEncoderId>;
};

export function detectBestVideoEncoder(ffmpegPath: string): VideoEncoderId {
  if (!globalStore.__drixDetectedVideoEncoders) {
    globalStore.__drixDetectedVideoEncoders = new Map();
  }
  const cached = globalStore.__drixDetectedVideoEncoders.get(ffmpegPath);
  if (cached) return cached;

  let listed = "";
  try {
    const res = spawnSync(ffmpegPath, ["-hide_banner", "-encoders"], {
      encoding: "utf8",
      timeout: 3000,
      windowsHide: true
    });
    listed = `${res.stdout || ""}\n${res.stderr || ""}`;
  } catch {
    globalStore.__drixDetectedVideoEncoders.set(ffmpegPath, "libx264");
    return "libx264";
  }

  for (const candidate of pickPreferredHardwareEncoders()) {
    if (!new RegExp(`\\b${candidate}\\b`).test(listed)) continue;
    // Probe with a single null frame so compiled-in encoders without actual GPU hardware never break Go Live.
    try {
      const probe = spawnSync(
        ffmpegPath,
        [
          "-hide_banner",
          "-loglevel", "error",
          "-f", "lavfi",
          "-i", "color=c=black:s=256x256:r=30:d=0.1",
          "-frames:v", "1",
          "-c:v", candidate,
          "-f", "null",
          "-"
        ],
        {
          encoding: "utf8",
          timeout: 3000,
          windowsHide: true
        }
      );
      if (probe.status === 0) {
        globalStore.__drixDetectedVideoEncoders.set(ffmpegPath, candidate);
        return candidate;
      }
    } catch {
      // keep probing fallback
    }
  }

  globalStore.__drixDetectedVideoEncoders.set(ffmpegPath, "libx264");
  return "libx264";
}

function getEndedMap(): Map<string, EndedRelayRecord> {
  if (!globalStore.__drixRtmpRelayEnded) {
    globalStore.__drixRtmpRelayEnded = new Map<string, EndedRelayRecord>();
  }
  return globalStore.__drixRtmpRelayEnded;
}

function recordEndedSession(session: RelaySession, error: string): void {
  const ended = getEndedMap();
  ended.set(session.id, {
    ingestToken: session.ingestToken,
    userId: session.userId,
    error,
    endedAt: Date.now()
  });
  if (ended.size > 50) {
    const oldestKey = ended.keys().next().value;
    if (oldestKey) ended.delete(oldestKey);
  }
}

function timingSafeTokenMatch(expected: string, provided: string): boolean {
  if (!expected || !provided || expected.length !== provided.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(provided, "utf8"));
  } catch {
    return false;
  }
}

export function verifyRtmpRelayToken(
  sessionId: string,
  token: string
): { userId: string; endedError?: string } | null {
  if (!sessionId || !token) return null;
  const session = getSessionMap().get(sessionId);
  if (session && timingSafeTokenMatch(session.ingestToken, token)) {
    return { userId: session.userId };
  }
  const ended = getEndedMap().get(sessionId);
  if (ended && timingSafeTokenMatch(ended.ingestToken, token)) {
    return { userId: ended.userId, endedError: ended.error };
  }
  return null;
}

function getSessionMap(): Map<string, RelaySession> {
  if (!globalStore.__drixRtmpRelaySessions) {
    globalStore.__drixRtmpRelaySessions = new Map<string, RelaySession>();
  }
  if (!globalStore.__drixRtmpRelayJanitor) {
    globalStore.__drixRtmpRelayJanitor = setInterval(() => {
      const now = Date.now();
      for (const [sid, session] of globalStore.__drixRtmpRelaySessions ?? []) {
        // Automatically reclaim stale sessions if browser tab closes without calling DELETE
        if (now - session.lastChunkAt > 45_000) {
          stopRtmpRelaySession(sid, session.userId);
        }
      }
      for (const [sid, rec] of globalStore.__drixRtmpRelayEnded ?? []) {
        if (now - rec.endedAt > 60_000) {
          globalStore.__drixRtmpRelayEnded?.delete(sid);
        }
      }
    }, 15_000);
    if (typeof globalStore.__drixRtmpRelayJanitor.unref === "function") {
      globalStore.__drixRtmpRelayJanitor.unref();
    }
  }
  return globalStore.__drixRtmpRelaySessions;
}

export function validateRtmpTargetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (!/^rtmps?:\/\//i.test(trimmed)) return false;
  if (/[\s\r\n]/.test(trimmed)) return false;
  return true;
}

export type ParsedRtmpsTarget = {
  host: string;
  port: number;
  pathAndQuery: string;
  app: string;
  tcUrl: string;
};

/**
 * Parses an rtmps:// URL so Node.js can terminate TLS 1.2/1.3 using OpenSSL (with SNI + system CA),
 * bypassing Windows ffmpeg-static GnuTLS "Error in the pull function / I/O error" handshakes on
 * YouTube, Facebook, Instagram, Twitch, and TikTok ingest servers.
 */
export function parseRtmpsTargetUrl(rawUrl: string): ParsedRtmpsTarget | null {
  const trimmed = rawUrl.trim();
  if (!/^rtmps:\/\//i.test(trimmed)) return null;
  try {
    const explicitPortMatch = trimmed.match(/^rtmps:\/\/[^/?#]+:(\d+)(?=[/?#]|$)/i);
    const parsed = new URL(trimmed.replace(/^rtmps:\/\//i, "https://"));
    if (!parsed.hostname) return null;
    const explicitPort = explicitPortMatch?.[1] || parsed.port;
    const port = explicitPort ? Number(explicitPort) : 443;
    const pathname = parsed.pathname || "/";
    const segments = pathname.split("/").filter(Boolean);
    const app = segments.length >= 2 ? segments.slice(0, -1).join("/") : segments[0] || "";
    const hostPort = explicitPort ? `${parsed.hostname}:${explicitPort}` : parsed.hostname;
    const tcUrl = app ? `rtmps://${hostPort}/${app}` : `rtmps://${hostPort}`;
    return {
      host: parsed.hostname,
      port,
      pathAndQuery: `${pathname}${parsed.search}`,
      app,
      tcUrl
    };
  } catch {
    return null;
  }
}

export function diagnoseRtmpFailure(input: {
  errTail?: string;
  tunnelError?: string;
  tunnelConnected?: boolean;
  exitCode?: number | null;
}): string {
  const cleanedLines = (input.errTail || "")
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(
      l =>
        l &&
        !/^(frame|fps|stream_|bitrate|total_size|out_time|dup_frames|drop_frames|speed|progress)=/.test(l)
    );
  const joined = cleanedLines.join(" | ");

  if (input.tunnelError) {
    return `Could not reach streaming server: ${input.tunnelError}`;
  }

  const serverErrorMatch = cleanedLines.find(l => /server error:|netstream\.|publish\.badname|unauthorized|forbidden|403|401/i.test(l));
  if (serverErrorMatch) {
    return `Streaming server rejected the broadcast: ${serverErrorMatch.slice(0, 160)}`;
  }

  if (input.tunnelConnected && /error opening output|i\/o error|end of file|connection reset|broken pipe/i.test(joined)) {
    return "Streaming server rejected the stream key or closed the channel. Double-check your Stream Key (or reconnect your account) and make sure Live is enabled on your channel.";
  }

  const informativeLines = cleanedLines.filter(
    l => !/^conversion failed!?$/i.test(l) && !/^error opening output files?:/i.test(l)
  );
  const openingFileLine = cleanedLines.find(l => /error opening output file\s+rtmps?:\/\//i.test(l));
  const missingKeyMatch = openingFileLine?.match(/(rtmps?:\/\/\S+?)\.?$/i);
  if (missingKeyMatch && isBareRtmpServerUrl(missingKeyMatch[1])) {
    return `Missing Stream Key: "${missingKeyMatch[1]}" is only the Server URL. Reconnect with your Stream Key (or append /<your-stream-key> to the custom URL).`;
  }
  const specificErr = [...informativeLines]
    .reverse()
    .find(l => /error|failed|refused|reset|denied|rejected|timed out|invalid|unrecognized|no such|broken pipe|i\/o error|eof/i.test(l));
  const fallbackErr = specificErr || informativeLines[informativeLines.length - 1] || cleanedLines[cleanedLines.length - 1];
  if (fallbackErr) {
    return `Stream disconnected: ${fallbackErr.slice(0, 160)}`;
  }

  return `Stream disconnected (code ${input.exitCode ?? "unknown"}). Check your stream key or internet connection.`;
}

type RtmpsTunnelHandle = {
  localRtmpUrl: string;
  app: string;
  tcUrl: string;
  close: () => void;
};

function openRtmpsTlsTunnel(
  parsed: ParsedRtmpsTarget,
  callbacks: { onSecureConnect: () => void; onError: (msg: string) => void }
): Promise<RtmpsTunnelHandle> {
  return new Promise((resolve, reject) => {
    const sockets = new Set<net.Socket>();
    const server = net.createServer(clientSock => {
      sockets.add(clientSock);
      clientSock.setNoDelay(true);
      // Pause plaintext RTMP reads until upstream TLS handshake succeeds
      clientSock.pause();

      const upstream = tls.connect({
        host: parsed.host,
        port: parsed.port,
        ...(net.isIP(parsed.host) ? {} : { servername: parsed.host }),
        rejectUnauthorized: true
      });
      sockets.add(upstream);
      upstream.setNoDelay(true);
      upstream.setKeepAlive(true, 10_000);

      const connectTimer = setTimeout(() => {
        if (!upstream.destroyed) {
          callbacks.onError(`Timed out connecting to ${parsed.host}:${parsed.port} over TLS.`);
          upstream.destroy();
          clientSock.destroy();
        }
      }, 15_000);

      upstream.once("secureConnect", () => {
        clearTimeout(connectTimer);
        callbacks.onSecureConnect();
        if (!clientSock.destroyed && !upstream.destroyed) {
          clientSock.pipe(upstream);
          upstream.pipe(clientSock);
          clientSock.resume();
        }
      });

      upstream.on("error", err => {
        clearTimeout(connectTimer);
        callbacks.onError(err.message || `TLS connection to ${parsed.host}:${parsed.port} failed.`);
        clientSock.destroy();
      });

      clientSock.on("error", () => {
        clearTimeout(connectTimer);
        upstream.destroy();
      });

      const cleanupPair = () => {
        clearTimeout(connectTimer);
        sockets.delete(clientSock);
        sockets.delete(upstream);
        if (!clientSock.destroyed) clientSock.destroy();
        if (!upstream.destroyed) upstream.destroy();
      };
      clientSock.once("close", cleanupPair);
      upstream.once("close", cleanupPair);
    });

    server.once("error", err => {
      reject(err);
    });

    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        server.close();
        reject(new Error("Could not bind local RTMPS TLS tunnel port."));
        return;
      }
      let closed = false;
      resolve({
        localRtmpUrl: `rtmp://127.0.0.1:${addr.port}${parsed.pathAndQuery}`,
        app: parsed.app,
        tcUrl: parsed.tcUrl,
        close: () => {
          if (closed) return;
          closed = true;
          for (const s of sockets) {
            try {
              s.destroy();
            } catch {
              // ignore
            }
          }
          sockets.clear();
          try {
            server.close();
          } catch {
            // ignore
          }
        }
      });
    });
  });
}

export function buildRtmpFfmpegArgs(
  profile: BroadcastEncoderProfile,
  rtmpUrl: string,
  hasAudioTrack: boolean,
  rtmpOverrides?: { app?: string; tcUrl?: string },
  encoder: VideoEncoderId = "libx264"
): string[] {
  const gop = String(profile.fps * (profile.keyframeInterval || 1));
  const args: string[] = [
    "-hide_banner",
    "-loglevel", "warning",
    "-progress", "pipe:2",
    "-stats_period", "1",
    "-fflags", "+nobuffer+genpts+discardcorrupt",
    "-flags", "low_delay",
    "-analyzeduration", "2000000",
    "-probesize", "2097152",
    "-thread_queue_size", "1024",
    "-f", "matroska",
    "-i", "pipe:0"
  ];

  // Guarantee valid stereo 48kHz AAC audio even when user hasn't connected a mic yet
  // (YouTube Live, Twitch, Facebook, and Instagram stall or reject video-only RTMP!)
  // Pace anullsrc at 1x realtime (-re) and exit cleanly when video pipe ends (-shortest).
  if (!hasAudioTrack) {
    args.push("-re", "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
    args.push("-map", "0:v:0", "-map", "1:a:0");
    args.push("-shortest");
  } else {
    args.push("-map", "0:v:0", "-map", "0:a:0?");
  }

  args.push(
    ...buildVideoEncoderArgs(encoder, profile, gop),
    "-c:a", "aac",
    "-b:a", profile.audioBitrate,
    "-ar", "48000",
    "-ac", "2",
    "-max_muxing_queue_size", "1024",
    "-flush_packets", "1",
    "-rtmp_buffer", "0",
    "-flvflags", "no_duration_filesize"
  );

  if (rtmpOverrides?.app) {
    args.push("-rtmp_app", rtmpOverrides.app);
  }
  if (rtmpOverrides?.tcUrl) {
    args.push("-rtmp_tcurl", rtmpOverrides.tcUrl);
  }

  args.push("-f", "flv", rtmpUrl);

  return args;
}

/**
 * Single-encode multi-destination FFmpeg arguments using the `tee` muxer.
 * Encodes video + audio once (saving ~2-3x CPU/GPU) and fans out to up to 3 RTMP destinations.
 */
export function buildRtmpFfmpegTeeArgs(
  profile: BroadcastEncoderProfile,
  targets: TeeOutputTarget[],
  hasAudioTrack: boolean,
  encoder: VideoEncoderId = "libx264"
): string[] {
  const gop = String(profile.fps * (profile.keyframeInterval || 1));
  const args: string[] = [
    "-hide_banner",
    "-loglevel", "warning",
    "-progress", "pipe:2",
    "-stats_period", "1",
    "-fflags", "+nobuffer+genpts+discardcorrupt",
    "-flags", "low_delay",
    "-analyzeduration", "2000000",
    "-probesize", "2097152",
    "-thread_queue_size", "1024",
    "-f", "matroska",
    "-i", "pipe:0"
  ];

  if (!hasAudioTrack) {
    args.push("-re", "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
    args.push("-map", "0:v:0", "-map", "1:a:0");
    args.push("-shortest");
  } else {
    args.push("-map", "0:v:0", "-map", "0:a:0?");
  }

  args.push(
    ...buildVideoEncoderArgs(encoder, profile, gop),
    "-c:a", "aac",
    "-b:a", profile.audioBitrate,
    "-ar", "48000",
    "-ac", "2",
    "-flags", "+global_header",
    "-max_muxing_queue_size", "1024",
    "-flush_packets", "1",
    "-f", "tee",
    buildTeeMuxerOutput(targets)
  );

  return args;
}

function parseProgressLine(dest: DestinationRuntime, text: string): void {
  const frameMatch = text.match(/frame=\s*(\d+)/);
  if (frameMatch) {
    dest.frames = Number(frameMatch[1]) || dest.frames;
    if (dest.frames > 0 && dest.state === "connecting") {
      dest.state = "publishing";
      dest.detail = "Live broadcast active — sending video & audio.";
    }
  }
  const fpsMatch = text.match(/fps=\s*([\d.]+)/);
  if (fpsMatch) {
    dest.fps = Math.round(Number(fpsMatch[1]) || 0);
  }
  const bitrateMatch = text.match(/bitrate=\s*([\d.]+)\s*kbits\/s/i);
  if (bitrateMatch) {
    dest.bitrateKbps = Math.round(Number(bitrateMatch[1]) || 0);
  }
}

function parseBitrateToKbps(bitrate: string): number {
  const m = bitrate.trim().match(/^([\d.]+)\s*([kKmM])?$/);
  if (!m) return 4500;
  const n = Number(m[1]) || 0;
  return m[2]?.toLowerCase() === "m" ? Math.round(n * 1000) : Math.round(n);
}

function snapshotSession(session: RelaySession): RelaySessionSnapshot {
  const destinations: RelayDestinationSnapshot[] = [];
  let anyAlive = false;
  let droppedChunks = 0;
  for (const d of session.destinations.values()) {
    if (d.state === "connecting" || d.state === "publishing" || d.state === "backpressure") {
      anyAlive = true;
    }
    droppedChunks = Math.max(droppedChunks, d.droppedChunks);
    destinations.push({
      id: d.id,
      state: d.state,
      detail: d.detail,
      frames: d.frames,
      fps: d.fps,
      bitrateKbps: d.bitrateKbps,
      bytesWritten: d.bytesWritten
    });
  }
  return {
    sessionId: session.id,
    active: anyAlive,
    preset: session.preset,
    width: session.profile.width,
    height: session.profile.height,
    targetFps: session.profile.fps,
    targetBitrateKbps: parseBitrateToKbps(session.profile.videoBitrate),
    uptimeSec: Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000)),
    ffmpegSource: session.ffmpegSource,
    encoder: session.encoder,
    encoderLabel: getVideoEncoderLabel(session.encoder),
    encodingMode: session.encodingMode,
    droppedChunks,
    destinations
  };
}

export async function startRtmpRelaySession(options: {
  userId: string;
  destinations: Array<{ id: string; url: string }>;
  preset?: BroadcastEncoderPreset;
  hasAudioTrack?: boolean;
}): Promise<{
  ok: boolean;
  session?: RelaySessionSnapshot;
  ingestToken?: string;
  started: string[];
  failed: Array<{ id: string; error: string }>;
  error?: string;
}> {
  const cleanTargets = options.destinations
    .slice(0, 3)
    .filter(d => d && typeof d.id === "string" && validateRtmpTargetUrl(d.url));

  if (cleanTargets.length === 0) {
    return {
      ok: false,
      started: [],
      failed: [],
      error: "At least one valid rtmp:// or rtmps:// stream destination is required."
    };
  }

  const missingKeyTarget = cleanTargets.find(d => isBareRtmpServerUrl(d.url));
  if (missingKeyTarget) {
    return {
      ok: false,
      started: [],
      failed: [
        {
          id: missingKeyTarget.id,
          error: `Missing Stream Key: "${missingKeyTarget.url.trim()}" is only the Server URL. Disconnect and reconnect with your Stream Key (or append /<your-stream-key>).`
        }
      ],
      error: `Missing Stream Key: "${missingKeyTarget.url.trim()}" is only the Server URL. Disconnect and reconnect with your Stream Key (or append /<your-stream-key>).`
    };
  }

  // Stop any existing relay belonging to this user so they never double-stream accidentally
  const map = getSessionMap();
  for (const [existingId, existing] of map) {
    if (existing.userId === options.userId) {
      stopRtmpRelaySession(existingId, options.userId);
    }
  }

  const profile = resolveBroadcastEncoderProfile(options.preset ?? "fullhd-1080p30");
  const ffmpeg = resolveFfmpegExecutable();
  const encoder = detectBestVideoEncoder(ffmpeg.path);
  const sessionId = crypto.randomUUID();
  const ingestToken = crypto.randomBytes(24).toString("hex");
  const now = Date.now();
  const session: RelaySession = {
    id: sessionId,
    userId: options.userId,
    ingestToken,
    preset: profile.id,
    profile,
    ffmpegSource: ffmpeg.source,
    encoder,
    encodingMode: cleanTargets.length >= 2 ? "tee" : "single",
    startedAt: now,
    lastChunkAt: now,
    destinations: new Map()
  };

  const started: string[] = [];
  const failed: Array<{ id: string; error: string }> = [];

  // 1. Prepare DestinationRuntime objects & OpenSSL TLS tunnels for rtmps:// targets
  const preparedTargets: Array<{
    runtime: DestinationRuntime;
    ffmpegTargetUrl: string;
    rtmpOverrides?: { app?: string; tcUrl?: string };
  }> = [];

  await Promise.all(
    cleanTargets.map(async target => {
      let resolveClose = () => {};
      const closePromise = new Promise<void>(resolve => {
        resolveClose = resolve;
      });
      const runtime: DestinationRuntime = {
        id: target.id,
        url: target.url.trim(),
        child: null,
        closeTunnel: null,
        tunnelConnected: false,
        tunnelError: "",
        errTail: "",
        exited: false,
        exitCode: null,
        closePromise,
        resolveClose,
        state: "connecting",
        detail: "Connecting to live broadcast server…",
        frames: 0,
        fps: 0,
        bitrateKbps: 0,
        bytesWritten: 0,
        droppedChunks: 0,
        writeBlocked: false,
        intentionalStop: false
      };
      session.destinations.set(target.id, runtime);

      let ffmpegTargetUrl = runtime.url;
      let rtmpOverrides: { app?: string; tcUrl?: string } | undefined;
      const rtmpsParsed = parseRtmpsTargetUrl(runtime.url);
      if (rtmpsParsed) {
        try {
          const tunnel = await openRtmpsTlsTunnel(rtmpsParsed, {
            onSecureConnect: () => {
              runtime.tunnelConnected = true;
            },
            onError: msg => {
              runtime.tunnelError = msg;
            }
          });
          runtime.closeTunnel = tunnel.close;
          ffmpegTargetUrl = tunnel.localRtmpUrl;
          rtmpOverrides = { app: tunnel.app, tcUrl: tunnel.tcUrl };
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : "Could not initialize TLS tunnel.";
          runtime.exited = true;
          runtime.state = "error";
          runtime.detail = errMsg;
          runtime.resolveClose();
          failed.push({ id: target.id, error: errMsg });
          return;
        }
      }
      preparedTargets.push({ runtime, ffmpegTargetUrl, rtmpOverrides });
    })
  );

  // 2. When streaming to 2+ destinations, encode ONCE and fan out via FFmpeg tee muxer.
  let teeStarted = false;
  if (preparedTargets.length >= 2) {
    const teeTargets: TeeOutputTarget[] = preparedTargets.map(item => ({
      url: item.ffmpegTargetUrl,
      app: item.rtmpOverrides?.app,
      tcUrl: item.rtmpOverrides?.tcUrl
    }));
    const teeArgs = buildRtmpFfmpegTeeArgs(
      profile,
      teeTargets,
      options.hasAudioTrack !== false,
      encoder
    );

    teeStarted = await new Promise<boolean>(resolve => {
      let settled = false;
      const finish = (ok: boolean, errMsg?: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (ok) {
          preparedTargets.forEach(t => started.push(t.runtime.id));
        } else {
          console.warn("[DRIX RTMP Relay] tee single-encode failed to start, falling back to per-destination:", errMsg);
        }
        resolve(ok);
      };

      const timeout = setTimeout(() => {
        try {
          session.sharedChild?.kill("SIGTERM");
        } catch {
          // ignore
        }
        finish(false, "tee encoder timed out starting FFmpeg.");
      }, 10_000);

      try {
        const child = spawn(ffmpeg.path, teeArgs, {
          windowsHide: true,
          stdio: ["pipe", "ignore", "pipe"]
        });
        session.sharedChild = child;
        for (const item of preparedTargets) {
          item.runtime.child = child;
        }

        child.once("spawn", () => {
          finish(true);
        });

        child.once("error", err => {
          finish(false, err.message || "Failed to launch tee encoder.");
        });

        child.stdin?.on("error", err => {
          for (const { runtime } of preparedTargets) {
            if (runtime.intentionalStop || runtime.exited || runtime.state === "error") continue;
            runtime.state = "transport-error";
            if (runtime.tunnelError || runtime.errTail.trim()) {
              runtime.detail = diagnoseRtmpFailure({
                errTail: runtime.errTail,
                tunnelError: runtime.tunnelError,
                tunnelConnected: runtime.tunnelConnected,
                exitCode: runtime.exitCode
              });
            } else {
              const rawMsg = err.message || "Stream input pipe interrupted.";
              runtime.detail = /\b(EPIPE|EOF)\b/i.test(rawMsg)
                ? "Live encoder pipe closed before completing handshake."
                : rawMsg;
            }
          }
        });

        child.stderr?.setEncoding("utf8");
        child.stderr?.on("data", chunk => {
          const text = String(chunk);
          for (const { runtime } of preparedTargets) {
            parseProgressLine(runtime, text);
            runtime.errTail = (runtime.errTail + text).slice(-3000);
            if (/connection refused|timed out|could not connect|403|401|server returned 4|server error|netstream\.|error opening output|broken pipe/i.test(text)) {
              runtime.detail = diagnoseRtmpFailure({
                errTail: runtime.errTail,
                tunnelError: runtime.tunnelError,
                tunnelConnected: runtime.tunnelConnected,
                exitCode: runtime.exitCode
              });
            }
          }
        });

        child.once("close", code => {
          session.sharedChild = null;
          for (const { runtime } of preparedTargets) {
            if (runtime.child === child) runtime.child = null;
            runtime.exited = true;
            runtime.exitCode = code;
            runtime.closeTunnel?.();
            runtime.closeTunnel = null;
            if (runtime.intentionalStop || code === 0) {
              runtime.state = "stopped";
              runtime.detail = "Stream stopped cleanly.";
            } else {
              runtime.state = "error";
              runtime.detail = diagnoseRtmpFailure({
                errTail: runtime.errTail,
                tunnelError: runtime.tunnelError,
                tunnelConnected: runtime.tunnelConnected,
                exitCode: code
              });
              const endedRec = getEndedMap().get(session.id);
              if (endedRec) endedRec.error = runtime.detail;
            }
            runtime.resolveClose();
          }
          if (!settled) finish(false, preparedTargets[0]?.runtime.detail);
        });
      } catch (err) {
        finish(false, err instanceof Error ? err.message : "Could not launch tee FFmpeg.");
      }
    });
  }

  // 3. Single destination OR graceful fallback if tee failed to launch
  if (!teeStarted) {
    session.encodingMode = preparedTargets.length >= 2 ? "multi" : "single";
    session.sharedChild = null;
    await Promise.all(
      preparedTargets.map(
        ({ runtime, ffmpegTargetUrl, rtmpOverrides }) =>
          new Promise<void>(resolve => {
            const args = buildRtmpFfmpegArgs(
              profile,
              ffmpegTargetUrl,
              options.hasAudioTrack !== false,
              rtmpOverrides,
              encoder
            );
            let settled = false;
            const finish = (ok: boolean, errMsg?: string) => {
              if (settled) return;
              settled = true;
              clearTimeout(timeout);
              if (ok) {
                started.push(runtime.id);
              } else {
                runtime.closeTunnel?.();
                runtime.closeTunnel = null;
                runtime.exited = true;
                runtime.state = "error";
                runtime.detail = errMsg || "Could not start live broadcast encoder.";
                runtime.resolveClose();
                failed.push({ id: runtime.id, error: runtime.detail });
              }
              resolve();
            };

            const timeout = setTimeout(() => {
              try {
                runtime.child?.kill("SIGTERM");
              } catch {
                // ignore
              }
              finish(false, "Live encoder timed out starting FFmpeg.");
            }, 10_000);

            try {
              const child = spawn(ffmpeg.path, args, {
                windowsHide: true,
                stdio: ["pipe", "ignore", "pipe"]
              });
              runtime.child = child;

              child.once("spawn", () => {
                finish(true);
              });

              child.once("error", err => {
                const code = (err as NodeJS.ErrnoException).code;
                const friendly =
                  code === "ENOENT"
                    ? "Live streaming encoder (FFmpeg) was not found. Please install FFmpeg or restart DRIX STUDIO."
                    : err.message || "Failed to launch live broadcast encoder.";
                finish(false, friendly);
              });

              child.stdin?.on("error", err => {
                if (runtime.intentionalStop || runtime.exited || runtime.state === "error") return;
                runtime.state = "transport-error";
                if (runtime.tunnelError || runtime.errTail.trim()) {
                  runtime.detail = diagnoseRtmpFailure({
                    errTail: runtime.errTail,
                    tunnelError: runtime.tunnelError,
                    tunnelConnected: runtime.tunnelConnected,
                    exitCode: runtime.exitCode
                  });
                } else {
                  const rawMsg = err.message || "Stream input pipe interrupted.";
                  runtime.detail = /\b(EPIPE|EOF)\b/i.test(rawMsg)
                    ? "Live encoder pipe closed before completing handshake."
                    : rawMsg;
                }
              });

              child.stderr?.setEncoding("utf8");
              child.stderr?.on("data", chunk => {
                const text = String(chunk);
                parseProgressLine(runtime, text);
                runtime.errTail = (runtime.errTail + text).slice(-3000);
                if (/connection refused|timed out|could not connect|403|401|server returned 4|server error|netstream\.|error opening output|broken pipe/i.test(text)) {
                  runtime.detail = diagnoseRtmpFailure({
                    errTail: runtime.errTail,
                    tunnelError: runtime.tunnelError,
                    tunnelConnected: runtime.tunnelConnected,
                    exitCode: runtime.exitCode
                  });
                }
              });

              child.once("close", code => {
                if (runtime.child === child) runtime.child = null;
                runtime.exited = true;
                runtime.exitCode = code;
                runtime.closeTunnel?.();
                runtime.closeTunnel = null;
                if (runtime.intentionalStop || code === 0) {
                  runtime.state = "stopped";
                  runtime.detail = "Stream stopped cleanly.";
                } else {
                  runtime.state = "error";
                  runtime.detail = diagnoseRtmpFailure({
                    errTail: runtime.errTail,
                    tunnelError: runtime.tunnelError,
                    tunnelConnected: runtime.tunnelConnected,
                    exitCode: code
                  });
                  console.warn(`[DRIX RTMP Relay] Destination ${runtime.id} disconnected:`, runtime.detail);
                  const endedRec = getEndedMap().get(session.id);
                  if (endedRec) {
                    endedRec.error = runtime.detail;
                  }
                }
                runtime.resolveClose();
                if (!settled) finish(false, runtime.detail);
              });
            } catch (err) {
              finish(false, err instanceof Error ? err.message : "Could not launch FFmpeg.");
            }
          })
      )
    );
  }

  if (started.length === 0) {
    return {
      ok: false,
      started: [],
      failed,
      error: failed[0]?.error || "Could not start live broadcast encoder."
    };
  }

  map.set(sessionId, session);
  return {
    ok: true,
    session: snapshotSession(session),
    ingestToken,
    started,
    failed
  };
}

function pickSessionFailureError(session: RelaySession, fallbackDetail = ""): string {
  for (const dest of session.destinations.values()) {
    if (dest.tunnelError || dest.errTail.trim()) {
      return diagnoseRtmpFailure({
        errTail: dest.errTail,
        tunnelError: dest.tunnelError,
        tunnelConnected: dest.tunnelConnected,
        exitCode: dest.exitCode
      });
    }
    if (
      dest.detail &&
      dest.detail !== "Connecting to live broadcast server…" &&
      !/\b(EPIPE|EOF)\b/i.test(dest.detail)
    ) {
      return dest.detail;
    }
  }
  return (
    fallbackDetail ||
    "All live stream destinations disconnected. Check your stream key or internet connection."
  );
}

export function writeRtmpRelayChunk(
  sessionId: string,
  userId: string,
  chunk: Uint8Array
): { ok: boolean; session?: RelaySessionSnapshot; error?: string } {
  const session = getSessionMap().get(sessionId);
  if (!session || session.userId !== userId) {
    const ended = getEndedMap().get(sessionId);
    if (ended && ended.userId === userId) {
      return { ok: false, error: ended.error };
    }
    return { ok: false, error: "Live stream session not found or already stopped." };
  }
  session.lastChunkAt = Date.now();
  const buf = Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);

  let anyWritable = false;
  let lastErrorDetail = "";
  const writtenChildren = new Set<ChildProcess>();
  for (const dest of session.destinations.values()) {
    const child = dest.child;
    if (!child?.stdin?.writable || dest.exited) {
      if (dest.detail && !lastErrorDetail) lastErrorDetail = dest.detail;
      continue;
    }
    anyWritable = true;
    // In single-encode tee mode, multiple destinations share one FFmpeg child stdin — write once!
    if (writtenChildren.has(child)) {
      dest.bytesWritten += buf.byteLength;
      continue;
    }
    if (child.stdin.writableLength > 10 * 1024 * 1024) {
      dest.state = "backpressure";
      dest.droppedChunks += 1;
      dest.detail = "Upload bandwidth congested — dropping frame burst to stay live.";
      writtenChildren.add(child);
      continue;
    }
    writtenChildren.add(child);
    try {
      const ok = child.stdin.write(buf);
      dest.bytesWritten += buf.byteLength;
      if (!ok && !dest.writeBlocked) {
        dest.writeBlocked = true;
        child.stdin.once("drain", () => {
          dest.writeBlocked = false;
          if (dest.state === "backpressure") dest.state = "publishing";
        });
      }
    } catch (err) {
      dest.state = "transport-error";
      dest.detail = err instanceof Error ? err.message : "Write error";
      lastErrorDetail = dest.detail;
    }
  }

  const snap = snapshotSession(session);
  if (!anyWritable) {
    const errMsg = pickSessionFailureError(session, lastErrorDetail);
    recordEndedSession(session, errMsg);
    getSessionMap().delete(sessionId);
    return { ok: false, session: snap, error: errMsg };
  }

  return { ok: true, session: snap };
}

/**
 * Async variant used by PUT /api/live/rtmp: if all FFmpeg destinations just died on this chunk,
 * waits briefly (up to 300ms) for FFmpeg stderr + close to flush so the client immediately gets
 * the real RTMP / TLS / stream-key error instead of a racing EPIPE or "Connecting..." message.
 */
export async function writeRtmpRelayChunkAsync(
  sessionId: string,
  userId: string,
  chunk: Uint8Array
): Promise<{ ok: boolean; session?: RelaySessionSnapshot; error?: string }> {
  const session = getSessionMap().get(sessionId);
  if (!session || session.userId !== userId) {
    const ended = getEndedMap().get(sessionId);
    if (ended && ended.userId === userId) {
      return { ok: false, error: ended.error };
    }
    return { ok: false, error: "Live stream session not found or already stopped." };
  }

  const anyCurrentlyWritable = Array.from(session.destinations.values()).some(
    dest => Boolean(dest.child?.stdin?.writable) && !dest.exited
  );
  if (!anyCurrentlyWritable) {
    const pendingCloses = Array.from(session.destinations.values())
      .filter(dest => !dest.exited)
      .map(dest => dest.closePromise);
    if (pendingCloses.length > 0) {
      await Promise.race([
        Promise.all(pendingCloses),
        new Promise<void>(resolve => setTimeout(resolve, 300))
      ]);
    }
  }

  return writeRtmpRelayChunk(sessionId, userId, chunk);
}

export function getRtmpRelayStatus(sessionId: string, userId: string): RelaySessionSnapshot | null {
  const session = getSessionMap().get(sessionId);
  if (!session || session.userId !== userId) return null;
  return snapshotSession(session);
}

export function stopRtmpRelaySession(sessionId: string, userId: string): boolean {
  const map = getSessionMap();
  const session = map.get(sessionId);
  if (!session || session.userId !== userId) return false;
  map.delete(sessionId);
  recordEndedSession(session, "Live broadcast stopped cleanly.");

  const stoppedChildren = new Set<ChildProcess>();
  for (const dest of session.destinations.values()) {
    dest.intentionalStop = true;
    dest.state = "stopped";
    const child = dest.child;
    if (!child) {
      dest.closeTunnel?.();
      dest.closeTunnel = null;
      continue;
    }
    if (stoppedChildren.has(child)) {
      setTimeout(() => {
        dest.closeTunnel?.();
        dest.closeTunnel = null;
      }, 1500);
      continue;
    }
    stoppedChildren.add(child);
    try {
      child.stdin?.end();
      setTimeout(() => {
        try {
          if (child.exitCode === null) child.kill("SIGTERM");
        } catch {
          // ignore
        }
        dest.closeTunnel?.();
        dest.closeTunnel = null;
      }, 1500);
    } catch {
      try {
        child.kill("SIGTERM");
      } catch {
        // ignore
      }
      dest.closeTunnel?.();
      dest.closeTunnel = null;
    }
  }
  return true;
}
