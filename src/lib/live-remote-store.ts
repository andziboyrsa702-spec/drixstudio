import crypto from "node:crypto";
import os from "node:os";

export type RemoteSceneMode =
  | "cam1"
  | "cam2"
  | "cam3"
  | "cam4"
  | "cam5"
  | "cam6"
  | "net"
  | "split2"
  | "quad4"
  | "screen_pip"
  | "slate";

export type RemoteTransitionType = "cut" | "fade" | "wipe";

export type RemoteMediaItemSummary = {
  id: string;
  name: string;
  kind: "video" | "image";
};

export type RemoteStudioSnapshot = {
  scene: RemoteSceneMode;
  previewScene: RemoteSceneMode;
  transition: RemoteTransitionType;
  transitionDurationMs: number;
  ftbActive: boolean;
  ftbMuteAudio: boolean;
  isLive: boolean;
  isRecording: boolean;
  micMuted: boolean;
  micGain: number;
  micPeak: number;
  masterMuted: boolean;
  masterGain: number;
  masterPeakL: number;
  masterPeakR: number;
  masterClip: boolean;
  extAudioMuted: boolean;
  extAudioGain: number;
  extAudioPeakL: number;
  extAudioPeakR: number;
  extAudioLive: boolean;
  extAudioLabel: string;
  mediaMuted: boolean;
  mediaVolume: number;
  activeMediaId: string | null;
  activeMediaName: string;
  mediaItems: RemoteMediaItemSummary[];
  visibleCamCount: number;
  title: string;
  slateMode: string;
  camLive: boolean[];
  updatedAt: number;
};

export type RemoteCommand = {
  seq: number;
  action:
    | "cut"
    | "preview"
    | "take"
    | "ftb"
    | "ftb-mute-audio"
    | "transition"
    | "duration"
    | "mute-mic"
    | "mute-master"
    | "mute-ext"
    | "mute-media"
    | "mute-all"
    | "set-gain"
    | "media-live"
    | "media-preview";
  scene?: RemoteSceneMode;
  transition?: RemoteTransitionType;
  durationMs?: number;
  ftbActive?: boolean;
  muted?: boolean;
  channel?: "master" | "mic" | "ext" | "media";
  value?: number;
  mediaId?: string;
  at: number;
};

type RemoteRoom = {
  code: string;
  hostSecret: string;
  userId: string;
  state: RemoteStudioSnapshot;
  commands: RemoteCommand[];
  nextSeq: number;
  createdAt: number;
  lastHostSeenAt: number;
  lastMobileSeenAt: number;
};

const VALID_SCENES = new Set<RemoteSceneMode>([
  "cam1",
  "cam2",
  "cam3",
  "cam4",
  "cam5",
  "cam6",
  "net",
  "split2",
  "quad4",
  "screen_pip",
  "slate"
]);

const VALID_TRANSITIONS = new Set<RemoteTransitionType>(["cut", "fade", "wipe"]);

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const globalStore = globalThis as unknown as {
  __drixLiveRemoteRooms?: Map<string, RemoteRoom>;
  __drixLiveRemoteJanitor?: ReturnType<typeof setInterval>;
};

function getRoomMap(): Map<string, RemoteRoom> {
  if (!globalStore.__drixLiveRemoteRooms) {
    globalStore.__drixLiveRemoteRooms = new Map<string, RemoteRoom>();
  }
  if (!globalStore.__drixLiveRemoteJanitor) {
    globalStore.__drixLiveRemoteJanitor = setInterval(() => {
      const now = Date.now();
      for (const [code, room] of globalStore.__drixLiveRemoteRooms ?? []) {
        if (now - room.lastHostSeenAt > 6 * 60 * 60 * 1000) {
          globalStore.__drixLiveRemoteRooms?.delete(code);
        }
      }
    }, 60_000);
    if (typeof globalStore.__drixLiveRemoteJanitor.unref === "function") {
      globalStore.__drixLiveRemoteJanitor.unref();
    }
  }
  return globalStore.__drixLiveRemoteRooms;
}

export function normalizeRemoteCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

function generateRoomCode(): string {
  const map = getRoomMap();
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = "";
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    if (!map.has(code)) return code;
  }
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

function defaultSnapshot(): RemoteStudioSnapshot {
  return {
    scene: "cam1",
    previewScene: "cam2",
    transition: "cut",
    transitionDurationMs: 350,
    ftbActive: false,
    ftbMuteAudio: false,
    isLive: false,
    isRecording: false,
    micMuted: false,
    micGain: 1,
    micPeak: 0,
    masterMuted: false,
    masterGain: 1,
    masterPeakL: 0,
    masterPeakR: 0,
    masterClip: false,
    extAudioMuted: false,
    extAudioGain: 1,
    extAudioPeakL: 0,
    extAudioPeakR: 0,
    extAudioLive: false,
    extAudioLabel: "",
    mediaMuted: false,
    mediaVolume: 1,
    activeMediaId: null,
    activeMediaName: "",
    mediaItems: [],
    visibleCamCount: 4,
    title: "DRIX STUDIO Live",
    slateMode: "starting",
    camLive: [false, false, false, false, false, false],
    updatedAt: Date.now()
  };
}

export function createOrReuseRemoteRoom(
  userId: string,
  initialState?: Partial<RemoteStudioSnapshot>
): { code: string; hostSecret: string; state: RemoteStudioSnapshot } {
  const map = getRoomMap();
  const now = Date.now();
  for (const room of map.values()) {
    if (room.userId === userId) {
      room.lastHostSeenAt = now;
      if (initialState) {
        room.state = mergeSnapshot(room.state, initialState);
      }
      return { code: room.code, hostSecret: room.hostSecret, state: room.state };
    }
  }

  const code = generateRoomCode();
  const hostSecret = crypto.randomBytes(24).toString("hex");
  const room: RemoteRoom = {
    code,
    hostSecret,
    userId,
    state: mergeSnapshot(defaultSnapshot(), initialState),
    commands: [],
    nextSeq: 1,
    createdAt: now,
    lastHostSeenAt: now,
    lastMobileSeenAt: 0
  };
  map.set(code, room);
  return { code, hostSecret, state: room.state };
}

function clampNum(v: unknown, fallback: number, min = 0, max = 2): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
}

function mergeSnapshot(
  current: RemoteStudioSnapshot,
  patch?: Partial<RemoteStudioSnapshot>
): RemoteStudioSnapshot {
  if (!patch) return current;
  return {
    scene: patch.scene && VALID_SCENES.has(patch.scene) ? patch.scene : current.scene,
    previewScene:
      patch.previewScene && VALID_SCENES.has(patch.previewScene)
        ? patch.previewScene
        : current.previewScene,
    transition:
      patch.transition && VALID_TRANSITIONS.has(patch.transition)
        ? patch.transition
        : current.transition,
    transitionDurationMs:
      typeof patch.transitionDurationMs === "number" && Number.isFinite(patch.transitionDurationMs)
        ? Math.max(100, Math.min(2000, Math.round(patch.transitionDurationMs)))
        : current.transitionDurationMs,
    ftbActive: typeof patch.ftbActive === "boolean" ? patch.ftbActive : current.ftbActive,
    ftbMuteAudio: typeof patch.ftbMuteAudio === "boolean" ? patch.ftbMuteAudio : current.ftbMuteAudio,
    isLive: typeof patch.isLive === "boolean" ? patch.isLive : current.isLive,
    isRecording: typeof patch.isRecording === "boolean" ? patch.isRecording : current.isRecording,
    micMuted: typeof patch.micMuted === "boolean" ? patch.micMuted : current.micMuted,
    micGain: clampNum(patch.micGain, current.micGain, 0, 2),
    micPeak: clampNum(patch.micPeak, current.micPeak, 0, 100),
    masterMuted: typeof patch.masterMuted === "boolean" ? patch.masterMuted : current.masterMuted,
    masterGain: clampNum(patch.masterGain, current.masterGain, 0, 2),
    masterPeakL: clampNum(patch.masterPeakL, current.masterPeakL, 0, 100),
    masterPeakR: clampNum(patch.masterPeakR, current.masterPeakR, 0, 100),
    masterClip: typeof patch.masterClip === "boolean" ? patch.masterClip : current.masterClip,
    extAudioMuted: typeof patch.extAudioMuted === "boolean" ? patch.extAudioMuted : current.extAudioMuted,
    extAudioGain: clampNum(patch.extAudioGain, current.extAudioGain, 0, 2),
    extAudioPeakL: clampNum(patch.extAudioPeakL, current.extAudioPeakL, 0, 100),
    extAudioPeakR: clampNum(patch.extAudioPeakR, current.extAudioPeakR, 0, 100),
    extAudioLive: typeof patch.extAudioLive === "boolean" ? patch.extAudioLive : current.extAudioLive,
    extAudioLabel: typeof patch.extAudioLabel === "string" ? patch.extAudioLabel.slice(0, 80) : current.extAudioLabel,
    mediaMuted: typeof patch.mediaMuted === "boolean" ? patch.mediaMuted : current.mediaMuted,
    mediaVolume: clampNum(patch.mediaVolume, current.mediaVolume, 0, 2),
    activeMediaId: typeof patch.activeMediaId === "string" || patch.activeMediaId === null ? patch.activeMediaId : current.activeMediaId,
    activeMediaName: typeof patch.activeMediaName === "string" ? patch.activeMediaName.slice(0, 80) : current.activeMediaName,
    mediaItems: Array.isArray(patch.mediaItems)
      ? patch.mediaItems
          .slice(0, 30)
          .filter(m => m && typeof m.id === "string" && typeof m.name === "string" && (m.kind === "video" || m.kind === "image"))
          .map(m => ({ id: m.id.slice(0, 80), name: m.name.slice(0, 80), kind: m.kind }))
      : current.mediaItems,
    visibleCamCount: clampNum(patch.visibleCamCount, current.visibleCamCount, 4, 6),
    title: typeof patch.title === "string" ? patch.title.slice(0, 100) : current.title,
    slateMode: typeof patch.slateMode === "string" ? patch.slateMode.slice(0, 32) : current.slateMode,
    camLive:
      Array.isArray(patch.camLive) && patch.camLive.length >= 4
        ? patch.camLive.slice(0, 8).map(Boolean)
        : current.camLive,
    updatedAt: Date.now()
  };
}

function verifySecret(expected: string, provided: string): boolean {
  if (!expected || !provided || expected.length !== provided.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(provided, "utf8"));
  } catch {
    return false;
  }
}

export function syncRemoteHostState(
  rawCode: string,
  hostSecret: string,
  patch?: Partial<RemoteStudioSnapshot>
): {
  ok: boolean;
  state?: RemoteStudioSnapshot;
  commands?: RemoteCommand[];
  mobileConnected?: boolean;
  error?: string;
} {
  const code = normalizeRemoteCode(rawCode);
  const room = getRoomMap().get(code);
  if (!room || !verifySecret(room.hostSecret, hostSecret)) {
    return { ok: false, error: "Remote pairing session expired." };
  }
  const now = Date.now();
  room.lastHostSeenAt = now;
  if (patch) room.state = mergeSnapshot(room.state, patch);
  const commands = room.commands;
  room.commands = [];
  return {
    ok: true,
    state: room.state,
    commands,
    mobileConnected: now - room.lastMobileSeenAt < 8_000
  };
}

export function getRemoteRoomForMobile(rawCode: string): {
  ok: boolean;
  code?: string;
  state?: RemoteStudioSnapshot;
  hostConnected?: boolean;
  error?: string;
} {
  const code = normalizeRemoteCode(rawCode);
  const room = getRoomMap().get(code);
  if (!room) {
    return { ok: false, error: "Room code not found. Open Mobile Remote in DRIX Live Studio to get a fresh code." };
  }
  const now = Date.now();
  room.lastMobileSeenAt = now;
  return {
    ok: true,
    code: room.code,
    state: room.state,
    hostConnected: now - room.lastHostSeenAt < 8_000
  };
}

export function enqueueRemoteMobileCommand(
  rawCode: string,
  payload: {
    action?: string;
    scene?: string;
    transition?: string;
    durationMs?: number;
    ftbActive?: boolean;
    muted?: boolean;
    channel?: string;
    value?: number;
    mediaId?: string;
  }
): { ok: boolean; state?: RemoteStudioSnapshot; error?: string } {
  const code = normalizeRemoteCode(rawCode);
  const room = getRoomMap().get(code);
  if (!room) {
    return { ok: false, error: "Room code not found." };
  }
  const action = payload.action;
  const allowedActions = new Set<RemoteCommand["action"]>([
    "cut",
    "preview",
    "take",
    "ftb",
    "ftb-mute-audio",
    "transition",
    "duration",
    "mute-mic",
    "mute-master",
    "mute-ext",
    "mute-media",
    "mute-all",
    "set-gain",
    "media-live",
    "media-preview"
  ]);
  if (!action || !allowedActions.has(action as RemoteCommand["action"])) {
    return { ok: false, error: "Unsupported remote action." };
  }

  const cmd: RemoteCommand = {
    seq: room.nextSeq++,
    action: action as RemoteCommand["action"],
    at: Date.now()
  };

  if (action === "cut" || action === "preview") {
    if (!payload.scene || !VALID_SCENES.has(payload.scene as RemoteSceneMode)) {
      return { ok: false, error: "Invalid scene." };
    }
    cmd.scene = payload.scene as RemoteSceneMode;
  }
  if (payload.transition && VALID_TRANSITIONS.has(payload.transition as RemoteTransitionType)) {
    cmd.transition = payload.transition as RemoteTransitionType;
  }
  if (action === "duration" && typeof payload.durationMs === "number" && Number.isFinite(payload.durationMs)) {
    cmd.durationMs = Math.max(100, Math.min(2000, Math.round(payload.durationMs)));
  }
  if (action === "ftb") {
    cmd.ftbActive = typeof payload.ftbActive === "boolean" ? payload.ftbActive : !room.state.ftbActive;
  }
  if (action === "ftb-mute-audio") {
    cmd.muted = typeof payload.muted === "boolean" ? payload.muted : !room.state.ftbMuteAudio;
  }
  if (action === "mute-mic") {
    cmd.muted = typeof payload.muted === "boolean" ? payload.muted : !room.state.micMuted;
  }
  if (action === "mute-master") {
    cmd.muted = typeof payload.muted === "boolean" ? payload.muted : !room.state.masterMuted;
  }
  if (action === "mute-ext") {
    cmd.muted = typeof payload.muted === "boolean" ? payload.muted : !room.state.extAudioMuted;
  }
  if (action === "mute-media") {
    cmd.muted = typeof payload.muted === "boolean" ? payload.muted : !room.state.mediaMuted;
  }
  if (action === "mute-all") {
    cmd.muted = typeof payload.muted === "boolean" ? payload.muted : !room.state.masterMuted;
  }
  if (action === "set-gain") {
    if (payload.channel !== "master" && payload.channel !== "mic" && payload.channel !== "ext" && payload.channel !== "media") {
      return { ok: false, error: "Invalid audio channel." };
    }
    cmd.channel = payload.channel;
    cmd.value = clampNum(payload.value, 1, 0, 2);
  }
  if (action === "media-live" || action === "media-preview") {
    if (!payload.mediaId) return { ok: false, error: "Missing mediaId." };
    cmd.mediaId = String(payload.mediaId).slice(0, 80);
  }

  // Optimistic update so remote UI responds instantaneously
  if (action === "cut" && cmd.scene) {
    room.state = { ...room.state, scene: cmd.scene, updatedAt: cmd.at };
  } else if (action === "preview" && cmd.scene) {
    room.state = { ...room.state, previewScene: cmd.scene, updatedAt: cmd.at };
  } else if (action === "take") {
    room.state = { ...room.state, scene: room.state.previewScene, previewScene: room.state.scene, updatedAt: cmd.at };
  } else if (action === "ftb") {
    room.state = { ...room.state, ftbActive: Boolean(cmd.ftbActive), updatedAt: cmd.at };
  } else if (action === "ftb-mute-audio") {
    room.state = { ...room.state, ftbMuteAudio: Boolean(cmd.muted), updatedAt: cmd.at };
  } else if (action === "transition" && cmd.transition) {
    room.state = { ...room.state, transition: cmd.transition, updatedAt: cmd.at };
  } else if (action === "duration" && cmd.durationMs) {
    room.state = { ...room.state, transitionDurationMs: cmd.durationMs, updatedAt: cmd.at };
  } else if (action === "mute-mic") {
    room.state = { ...room.state, micMuted: Boolean(cmd.muted), updatedAt: cmd.at };
  } else if (action === "mute-master") {
    room.state = { ...room.state, masterMuted: Boolean(cmd.muted), updatedAt: cmd.at };
  } else if (action === "mute-ext") {
    room.state = { ...room.state, extAudioMuted: Boolean(cmd.muted), updatedAt: cmd.at };
  } else if (action === "mute-media") {
    room.state = { ...room.state, mediaMuted: Boolean(cmd.muted), updatedAt: cmd.at };
  } else if (action === "mute-all") {
    const m = Boolean(cmd.muted);
    room.state = { ...room.state, masterMuted: m, micMuted: m, extAudioMuted: m, mediaMuted: m, updatedAt: cmd.at };
  } else if (action === "set-gain" && cmd.channel && typeof cmd.value === "number") {
    if (cmd.channel === "master") room.state = { ...room.state, masterGain: cmd.value, updatedAt: cmd.at };
    else if (cmd.channel === "mic") room.state = { ...room.state, micGain: cmd.value, updatedAt: cmd.at };
    else if (cmd.channel === "ext") room.state = { ...room.state, extAudioGain: cmd.value, updatedAt: cmd.at };
    else if (cmd.channel === "media") room.state = { ...room.state, mediaVolume: cmd.value, updatedAt: cmd.at };
  } else if (action === "media-live" && cmd.mediaId) {
    const found = room.state.mediaItems.find(m => m.id === cmd.mediaId);
    room.state = { ...room.state, scene: "slate", activeMediaId: cmd.mediaId, activeMediaName: found?.name || "", updatedAt: cmd.at };
  } else if (action === "media-preview" && cmd.mediaId) {
    const found = room.state.mediaItems.find(m => m.id === cmd.mediaId);
    room.state = { ...room.state, previewScene: "slate", activeMediaId: cmd.mediaId, activeMediaName: found?.name || "", updatedAt: cmd.at };
  }

  room.commands.push(cmd);
  if (room.commands.length > 50) room.commands.shift();
  room.lastMobileSeenAt = cmd.at;
  return { ok: true, state: room.state };
}

export function closeRemoteRoom(rawCode: string, hostSecret: string): boolean {
  const code = normalizeRemoteCode(rawCode);
  const map = getRoomMap();
  const room = map.get(code);
  if (!room || !verifySecret(room.hostSecret, hostSecret)) return false;
  map.delete(code);
  return true;
}

export function getLanRemoteUrls(code: string, protocol: string, port?: string): string[] {
  const urls: string[] = [];
  const safeProto = protocol.startsWith("https") ? "https" : "http";
  const portPart = port ? `:${port}` : "";
  try {
    const nets = os.networkInterfaces();
    for (const entries of Object.values(nets)) {
      for (const info of entries ?? []) {
        if (info.family === "IPv4" && !info.internal) {
          urls.push(`${safeProto}://${info.address}${portPart}/live/remote?code=${encodeURIComponent(code)}`);
        }
      }
    }
  } catch {
    // ignore on restricted runtimes
  }
  return urls.slice(0, 3);
}
