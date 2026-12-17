import { spawn, type ChildProcess } from "node:child_process";
import crypto from "node:crypto";
import { resolveFfmpegExecutable } from "./ffmpeg-path";
import {
  resolveBroadcastEncoderProfile,
  type BroadcastEncoderPreset,
  type BroadcastEncoderProfile
} from "./live-broadcast-engine";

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
  uptimeSec: number;
  ffmpegSource: "env" | "bundled" | "system";
  destinations: RelayDestinationSnapshot[];
};

type DestinationRuntime = {
  id: string;
  url: string;
  child: ChildProcess | null;
  state: RelayDestinationState;
  detail: string;
  frames: number;
  fps: number;
  bitrateKbps: number;
  bytesWritten: number;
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
  startedAt: number;
  lastChunkAt: number;
  destinations: Map<string, DestinationRuntime>;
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
};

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

export function buildRtmpFfmpegArgs(
  profile: BroadcastEncoderProfile,
  rtmpUrl: string,
  hasAudioTrack: boolean
): string[] {
  const gop = String(profile.fps * (profile.keyframeInterval || 2));
  const args: string[] = [
    "-hide_banner",
    "-loglevel", "warning",
    "-progress", "pipe:2",
    "-stats_period", "1",
    "-fflags", "+genpts+discardcorrupt",
    "-analyzeduration", "2000000",
    "-probesize", "2000000",
    "-thread_queue_size", "512",
    "-f", "matroska",
    "-i", "pipe:0"
  ];

  // Guarantee valid stereo 48kHz AAC audio even when user hasn't connected a mic yet
  // (YouTube Live, Twitch, Facebook, and Instagram stall or reject video-only RTMP!)
  if (!hasAudioTrack) {
    args.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
    args.push("-map", "0:v:0", "-map", "1:a:0");
  } else {
    args.push("-map", "0:v:0", "-map", "0:a:0?");
  }

  args.push(
    "-vf", `scale=${profile.width}:${profile.height}:flags=lanczos`,
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-tune", "zerolatency",
    "-profile:v", "high",
    "-pix_fmt", "yuv420p",
    "-r", String(profile.fps),
    "-g", gop,
    "-keyint_min", gop,
    "-sc_threshold", "0",
    "-b:v", profile.videoBitrate,
    "-maxrate", profile.maxVideoBitrate,
    "-bufsize", profile.bufferSize,
    "-c:a", "aac",
    "-b:a", profile.audioBitrate,
    "-ar", "48000",
    "-ac", "2",
    "-max_muxing_queue_size", "1024",
    "-flvflags", "no_duration_filesize",
    "-rtmp_live", "live",
    "-f", "flv",
    rtmpUrl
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

function snapshotSession(session: RelaySession): RelaySessionSnapshot {
  const destinations: RelayDestinationSnapshot[] = [];
  let anyAlive = false;
  for (const d of session.destinations.values()) {
    if (d.state === "connecting" || d.state === "publishing" || d.state === "backpressure") {
      anyAlive = true;
    }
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
    uptimeSec: Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000)),
    ffmpegSource: session.ffmpegSource,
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

  // Stop any existing relay belonging to this user so they never double-stream accidentally
  const map = getSessionMap();
  for (const [existingId, existing] of map) {
    if (existing.userId === options.userId) {
      stopRtmpRelaySession(existingId, options.userId);
    }
  }

  const profile = resolveBroadcastEncoderProfile(options.preset ?? "fullhd-1080p30");
  const ffmpeg = resolveFfmpegExecutable();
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
    startedAt: now,
    lastChunkAt: now,
    destinations: new Map()
  };

  const started: string[] = [];
  const failed: Array<{ id: string; error: string }> = [];

  await Promise.all(
    cleanTargets.map(
      target =>
        new Promise<void>(resolve => {
          const runtime: DestinationRuntime = {
            id: target.id,
            url: target.url.trim(),
            child: null,
            state: "connecting",
            detail: "Connecting to live broadcast server…",
            frames: 0,
            fps: 0,
            bitrateKbps: 0,
            bytesWritten: 0,
            writeBlocked: false,
            intentionalStop: false
          };
          session.destinations.set(target.id, runtime);

          const args = buildRtmpFfmpegArgs(profile, runtime.url, options.hasAudioTrack !== false);
          let settled = false;
          const finish = (ok: boolean, errMsg?: string) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            if (ok) {
              started.push(target.id);
            } else {
              runtime.state = "error";
              runtime.detail = errMsg || "Could not start live broadcast encoder.";
              failed.push({ id: target.id, error: runtime.detail });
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
              if (!runtime.intentionalStop) {
                runtime.state = "transport-error";
                runtime.detail = err.message || "Stream input pipe interrupted.";
              }
            });

            child.stderr?.setEncoding("utf8");
            let errTail = "";
            child.stderr?.on("data", chunk => {
              const text = String(chunk);
              parseProgressLine(runtime, text);
              errTail = (errTail + text).slice(-1200);
              if (/connection refused|timed out|could not connect|403|401|server returned 4|error opening output|broken pipe/i.test(text)) {
                runtime.detail = text.trim().split(/\r?\n/).pop()?.slice(0, 180) || runtime.detail;
              }
            });

            child.once("close", code => {
              if (runtime.child === child) runtime.child = null;
              if (runtime.intentionalStop || code === 0) {
                runtime.state = "stopped";
                runtime.detail = "Stream stopped cleanly.";
              } else {
                runtime.state = "error";
                const lastErr = errTail
                  .split(/\r?\n/)
                  .map(l => l.trim())
                  .filter(l => l && !/^(frame|fps|stream_|bitrate|total_size|out_time|dup_frames|drop_frames|speed|progress)=/.test(l))
                  .pop();
                runtime.detail = lastErr
                  ? `Stream disconnected: ${lastErr.slice(0, 160)}`
                  : `Stream disconnected (code ${code ?? "unknown"}). Check your stream key or internet connection.`;
              }
              if (!settled) finish(false, runtime.detail);
            });
          } catch (err) {
            finish(false, err instanceof Error ? err.message : "Could not launch FFmpeg.");
          }
        })
    )
  );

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
  for (const dest of session.destinations.values()) {
    const child = dest.child;
    if (!child?.stdin?.writable) {
      if (dest.detail && !lastErrorDetail) lastErrorDetail = dest.detail;
      continue;
    }
    anyWritable = true;
    if (child.stdin.writableLength > 10 * 1024 * 1024) {
      dest.state = "backpressure";
      dest.detail = "Upload bandwidth congested — dropping frame burst to stay live.";
      continue;
    }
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
    const errMsg = lastErrorDetail || "All live stream destinations disconnected. Check your stream key or internet connection.";
    recordEndedSession(session, errMsg);
    getSessionMap().delete(sessionId);
    return { ok: false, session: snap, error: errMsg };
  }

  return { ok: true, session: snap };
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

  for (const dest of session.destinations.values()) {
    dest.intentionalStop = true;
    dest.state = "stopped";
    const child = dest.child;
    if (!child) continue;
    try {
      child.stdin?.end();
      setTimeout(() => {
        try {
          if (child.exitCode === null) child.kill("SIGTERM");
        } catch {
          // ignore
        }
      }, 3000);
    } catch {
      try {
        child.kill("SIGTERM");
      } catch {
        // ignore
      }
    }
  }
  return true;
}
