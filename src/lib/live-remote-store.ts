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

export type RemoteDeviceApprovalStatus = "pending" | "approved" | "revoked";

export type RemoteOperatorRole = "director"|"audio"|"observer"|"full";
export function remoteRoleAllows(role:RemoteOperatorRole,action:string){
  if(role==="full")return true;
  if(role==="director")return ["cut","preview","take","ftb","transition","duration","media-live","media-preview"].includes(action);
  if(role==="audio")return ["mute-mic","mute-master","mute-ext","mute-media","mute-all","set-gain","ftb-mute-audio"].includes(action);
  return false;
}
export type PublicRemoteDevice = {
  operatorRole?:RemoteOperatorRole;
  id: string;
  label: string;
  status: RemoteDeviceApprovalStatus;
  requestedAt: number;
  lastSeenAt: number;
};

type RemoteDeviceRecord = PublicRemoteDevice & {
  tokenHash: string;
};

type RemoteRoom = {
  roomId: string;
  code: string;
  codeExpiresAt: number;
  codeConsumed: boolean;
  failedCodeAttempts: number;
  hostSecretHash: string;
  userId: string;
  state: RemoteStudioSnapshot;
  commands: RemoteCommand[];
  devices: Map<string, RemoteDeviceRecord>;
  nextSeq: number;
  createdAt: number;
  lastHostSeenAt: number;
  lastMobileSeenAt: number;
};

type AttemptBucket = {
  count: number;
  windowStart: number;
  lockedUntil: number;
};

export const PAIRING_CODE_LENGTH = 8;
export const PAIRING_CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const ROOM_IDLE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const MAX_FAILED_CODE_ATTEMPTS_PER_ROOM = 5;
export const MAX_FAILED_PAIR_ATTEMPTS_PER_CLIENT = 8;
export const PAIR_ATTEMPT_WINDOW_MS = 5 * 60 * 1000;
export const PAIR_CLIENT_LOCKOUT_MS = 10 * 60 * 1000;
const MAX_DEVICES_PER_ROOM = 8;
const HOST_PRESENCE_TTL_MS = 8_000;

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
  __drixLiveRemoteRoomsV2?: Map<string, RemoteRoom>;
  __drixLiveRemoteCodeIndex?: Map<string, string>;
  __drixLiveRemotePairAttempts?: Map<string, AttemptBucket>;
  __drixLiveRemoteJanitorV2?: ReturnType<typeof setInterval>;
};

function getRoomMap(): Map<string, RemoteRoom> {
  if (!globalStore.__drixLiveRemoteRoomsV2) {
    globalStore.__drixLiveRemoteRoomsV2 = new Map<string, RemoteRoom>();
  }
  if (!globalStore.__drixLiveRemoteCodeIndex) {
    globalStore.__drixLiveRemoteCodeIndex = new Map<string, string>();
  }
  if (!globalStore.__drixLiveRemotePairAttempts) {
    globalStore.__drixLiveRemotePairAttempts = new Map<string, AttemptBucket>();
  }
  if (!globalStore.__drixLiveRemoteJanitorV2) {
    globalStore.__drixLiveRemoteJanitorV2 = setInterval(() => {
      const now = Date.now();
      const rooms = globalStore.__drixLiveRemoteRoomsV2;
      const codes = globalStore.__drixLiveRemoteCodeIndex;
      const attempts = globalStore.__drixLiveRemotePairAttempts;
      if (rooms && codes) {
        for (const [roomId, room] of rooms) {
          if (now - room.lastHostSeenAt > ROOM_IDLE_TTL_MS) {
            codes.delete(room.code);
            rooms.delete(roomId);
          } else if (room.code && (room.codeConsumed || room.codeExpiresAt <= now)) {
            codes.delete(room.code);
          }
        }
      }
      if (attempts) {
        for (const [key, bucket] of attempts) {
          if (now > bucket.lockedUntil && now - bucket.windowStart > PAIR_ATTEMPT_WINDOW_MS) {
            attempts.delete(key);
          }
        }
      }
    }, 60_000);
    if (typeof globalStore.__drixLiveRemoteJanitorV2.unref === "function") {
      globalStore.__drixLiveRemoteJanitorV2.unref();
    }
  }
  return globalStore.__drixLiveRemoteRoomsV2;
}

function getCodeIndex(): Map<string, string> {
  getRoomMap();
  return globalStore.__drixLiveRemoteCodeIndex!;
}

function getAttemptBuckets(): Map<string, AttemptBucket> {
  getRoomMap();
  return globalStore.__drixLiveRemotePairAttempts!;
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function safeHashEqual(expectedHex: string, providedPlain: string): boolean {
  if (!expectedHex || !providedPlain) return false;
  try {
    const providedHex = sha256Hex(providedPlain);
    return crypto.timingSafeEqual(Buffer.from(expectedHex, "hex"), Buffer.from(providedHex, "hex"));
  } catch {
    return false;
  }
}

export function normalizeRemoteCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, PAIRING_CODE_LENGTH);
}

export function formatRemoteCodeDisplay(code: string): string {
  const clean = normalizeRemoteCode(code);
  if (clean.length === 8) return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  return clean;
}

function generatePairingCode(): string {
  const index = getCodeIndex();
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = "";
    const bytes = crypto.randomBytes(PAIRING_CODE_LENGTH);
    for (let i = 0; i < PAIRING_CODE_LENGTH; i++) {
      code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    if (!index.has(code)) return code;
  }
  return crypto.randomBytes(4).toString("hex").toUpperCase();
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

function listPublicDevices(room: RemoteRoom): PublicRemoteDevice[] {
  return Array.from(room.devices.values())
    .sort((a, b) => b.requestedAt - a.requestedAt)
    .map(d => ({
      id: d.id,
      label: d.label,
      status: d.status,
      operatorRole:d.operatorRole,
      requestedAt: d.requestedAt,
      lastSeenAt: d.lastSeenAt
    }));
}

function rotateRoomCodeInternal(room: RemoteRoom, now: number): string {
  const index = getCodeIndex();
  if (room.code) index.delete(room.code);
  const nextCode = generatePairingCode();
  room.code = nextCode;
  room.codeExpiresAt = now + PAIRING_CODE_TTL_MS;
  room.codeConsumed = false;
  room.failedCodeAttempts = 0;
  index.set(nextCode, room.roomId);
  return nextCode;
}

export function createOrReuseRemoteRoom(
  userId: string,
  initialState?: Partial<RemoteStudioSnapshot>,
  now = Date.now()
): {
  roomId: string;
  code: string;
  codeExpiresAt: number;
  hostSecret: string;
  state: RemoteStudioSnapshot;
  devices: PublicRemoteDevice[];
} {
  const rooms = getRoomMap();
  for (const room of rooms.values()) {
    if (room.userId === userId) {
      room.lastHostSeenAt = now;
      if (initialState) {
        room.state = mergeSnapshot(room.state, initialState);
      }
      // Rotate hostSecret on explicit session open so stale host tabs lose authority
      const hostSecret = crypto.randomBytes(32).toString("base64url");
      room.hostSecretHash = sha256Hex(hostSecret);
      if (room.codeConsumed || room.codeExpiresAt <= now) {
        rotateRoomCodeInternal(room, now);
      }
      return {
        roomId: room.roomId,
        code: room.code,
        codeExpiresAt: room.codeExpiresAt,
        hostSecret,
        state: room.state,
        devices: listPublicDevices(room)
      };
    }
  }

  const roomId = crypto.randomUUID();
  const hostSecret = crypto.randomBytes(32).toString("base64url");
  const room: RemoteRoom = {
    roomId,
    code: "",
    codeExpiresAt: 0,
    codeConsumed: false,
    failedCodeAttempts: 0,
    hostSecretHash: sha256Hex(hostSecret),
    userId,
    state: mergeSnapshot(defaultSnapshot(), initialState),
    commands: [],
    devices: new Map(),
    nextSeq: 1,
    createdAt: now,
    lastHostSeenAt: now,
    lastMobileSeenAt: 0
  };
  rotateRoomCodeInternal(room, now);
  rooms.set(roomId, room);
  return {
    roomId,
    code: room.code,
    codeExpiresAt: room.codeExpiresAt,
    hostSecret,
    state: room.state,
    devices: []
  };
}

function resolveRoomByHost(roomIdOrCode: string, hostSecret: string): RemoteRoom | null {
  const rooms = getRoomMap();
  const direct = rooms.get(roomIdOrCode);
  if (direct && safeHashEqual(direct.hostSecretHash, hostSecret)) return direct;
  const byCodeId = getCodeIndex().get(normalizeRemoteCode(roomIdOrCode));
  if (byCodeId) {
    const found = rooms.get(byCodeId);
    if (found && safeHashEqual(found.hostSecretHash, hostSecret)) return found;
  }
  return null;
}

export function rotateRemotePairingCode(
  roomId: string,
  hostSecret: string,
  now = Date.now()
): { ok: boolean; code?: string; codeExpiresAt?: number; error?: string } {
  const room = resolveRoomByHost(roomId, hostSecret);
  if (!room) return { ok: false, error: "Remote session expired." };
  room.lastHostSeenAt = now;
  const code = rotateRoomCodeInternal(room, now);
  return { ok: true, code, codeExpiresAt: room.codeExpiresAt };
}

export function setRemoteDeviceApproval(
  roomId: string,
  hostSecret: string,
  deviceId: string,
  decision: "approved" | "revoked",
  now = Date.now(), operatorRole:RemoteOperatorRole="full"
): { ok: boolean; devices?: PublicRemoteDevice[]; error?: string } {
  const room = resolveRoomByHost(roomId, hostSecret);
  if (!room) return { ok: false, error: "Remote session expired." };
  const device = room.devices.get(deviceId);
  if (!device) return { ok: false, error: "Device request not found." };
  if(!["director","audio","observer","full"].includes(operatorRole))return {ok:false,error:"Invalid operator role."};
  device.status = decision;
  if(decision==="approved")device.operatorRole=operatorRole;
  room.lastHostSeenAt = now;
  return { ok: true, devices: listPublicDevices(room) };
}

export function syncRemoteHostState(
  roomId: string,
  hostSecret: string,
  patch?: Partial<RemoteStudioSnapshot>,
  now = Date.now()
): {
  ok: boolean;
  code?: string;
  codeExpiresAt?: number;
  codeConsumed?: boolean;
  state?: RemoteStudioSnapshot;
  commands?: RemoteCommand[];
  devices?: PublicRemoteDevice[];
  mobileConnected?: boolean;
  error?: string;
} {
  const room = resolveRoomByHost(roomId, hostSecret);
  if (!room) {
    return { ok: false, error: "Remote pairing session expired." };
  }
  room.lastHostSeenAt = now;
  if (patch) room.state = mergeSnapshot(room.state, patch);
  const commands = room.commands;
  room.commands = [];
  const approvedConnected = Array.from(room.devices.values()).some(
    d => d.status === "approved" && now - d.lastSeenAt < HOST_PRESENCE_TTL_MS
  );
  return {
    ok: true,
    code: room.codeConsumed ? "" : room.code,
    codeExpiresAt: room.codeExpiresAt,
    codeConsumed: room.codeConsumed,
    state: room.state,
    commands,
    devices: listPublicDevices(room),
    mobileConnected: approvedConnected
  };
}

function checkAndRecordClientFailure(clientKey: string, now: number): { locked: boolean } {
  const buckets = getAttemptBuckets();
  let bucket = buckets.get(clientKey);
  if (!bucket || (now > bucket.lockedUntil && now - bucket.windowStart > PAIR_ATTEMPT_WINDOW_MS)) {
    bucket = { count: 0, windowStart: now, lockedUntil: 0 };
    buckets.set(clientKey, bucket);
  }
  if (bucket.lockedUntil > now) return { locked: true };
  bucket.count += 1;
  if (bucket.count >= MAX_FAILED_PAIR_ATTEMPTS_PER_CLIENT) {
    bucket.lockedUntil = now + PAIR_CLIENT_LOCKOUT_MS;
    return { locked: true };
  }
  return { locked: false };
}

function isClientLocked(clientKey: string, now: number): boolean {
  const bucket = getAttemptBuckets().get(clientKey);
  return Boolean(bucket && bucket.lockedUntil > now);
}

function clearClientFailures(clientKey: string): void {
  getAttemptBuckets().delete(clientKey);
}

export function pairRemoteDeviceWithCode(
  rawCode: string,
  clientKey: string,
  deviceLabel = "Mobile Controller",
  now = Date.now()
): {
  ok: boolean;
  status?: number;
  roomId?: string;
  deviceId?: string;
  deviceToken?: string;
  approvalStatus?: RemoteDeviceApprovalStatus;
  error?: string;
} {
  if (isClientLocked(clientKey, now)) {
    return {
      ok: false,
      status: 429,
      error: "Too many pairing attempts. Wait 10 minutes before trying again."
    };
  }

  const code = normalizeRemoteCode(rawCode);
  if (code.length !== PAIRING_CODE_LENGTH) {
    const { locked } = checkAndRecordClientFailure(clientKey, now);
    return {
      ok: false,
      status: locked ? 429 : 400,
      error: locked
        ? "Too many pairing attempts. Wait 10 minutes before trying again."
        : "Enter the 8-character pairing code shown in DRIX Live Studio."
    };
  }

  const index = getCodeIndex();
  const roomId = index.get(code);
  const room = roomId ? getRoomMap().get(roomId) : undefined;
  if (!room || room.code !== code || room.codeConsumed || room.codeExpiresAt <= now) {
    if (room && room.code === code && room.codeExpiresAt <= now) {
      index.delete(code);
    }
    const { locked } = checkAndRecordClientFailure(clientKey, now);
    return {
      ok: false,
      status: locked ? 429 : 404,
      error: locked
        ? "Too many pairing attempts. Wait 10 minutes before trying again."
        : "Pairing code is invalid, already used, or expired. Generate a fresh code in Live Studio."
    };
  }

  if (now - room.lastHostSeenAt > ROOM_IDLE_TTL_MS) {
    index.delete(code);
    return { ok: false, status: 404, error: "Remote session is no longer active." };
  }

  // Enforce max device count (evict oldest revoked first)
  if (room.devices.size >= MAX_DEVICES_PER_ROOM) {
    const revoked = Array.from(room.devices.values()).find(d => d.status === "revoked");
    if (revoked) {
      room.devices.delete(revoked.id);
    } else {
      return {
        ok: false,
        status: 429,
        error: "Device limit reached for this Live Studio session. Revoke an unused device first."
      };
    }
  }

  // Consume pairing code immediately (strict one-time use)
  room.codeConsumed = true;
  index.delete(code);
  clearClientFailures(clientKey);

  const deviceId = crypto.randomUUID();
  const deviceToken = crypto.randomBytes(32).toString("base64url");
  const cleanLabel = String(deviceLabel || "Mobile Controller")
    .replace(/[^\w\s.\-()]/g, "")
    .trim()
    .slice(0, 48) || "Mobile Controller";

  room.devices.set(deviceId, {
    id: deviceId,
    label: cleanLabel,
    status: "pending",
    requestedAt: now,
    lastSeenAt: now,
    tokenHash: sha256Hex(deviceToken)
  });

  return {
    ok: true,
    roomId: room.roomId,
    deviceId,
    deviceToken,
    approvalStatus: "pending"
  };
}

function resolveAuthorizedDevice(
  roomId: string,
  deviceToken: string
): { room: RemoteRoom; device: RemoteDeviceRecord } | { error: string; status: number } {
  const room = getRoomMap().get(roomId);
  if (!room || !deviceToken) {
    return { error: "Remote session not found or pairing expired.", status: 404 };
  }
  for (const device of room.devices.values()) {
    if (safeHashEqual(device.tokenHash, deviceToken)) {
      return { room, device };
    }
  }
  return { error: "Device is not paired with this Live Studio session.", status: 401 };
}

export function getRemoteRoomForDevice(
  roomId: string,
  deviceToken: string,
  now = Date.now()
): {
  ok: boolean;
  status?: number;
  roomId?: string;
  approvalStatus?: RemoteDeviceApprovalStatus;
  operatorRole?:RemoteOperatorRole;
  state?: RemoteStudioSnapshot;
  hostConnected?: boolean;
  error?: string;
} {
  const resolved = resolveAuthorizedDevice(roomId, deviceToken);
  if ("error" in resolved) {
    return { ok: false, status: resolved.status, error: resolved.error };
  }
  const { room, device } = resolved;
  if (device.status === "revoked") {
    return {
      ok: false,
      status: 403,
      approvalStatus: "revoked",
      error: "Access for this device was revoked by the Live Studio host."
    };
  }
  device.lastSeenAt = now;
  const hostConnected = now - room.lastHostSeenAt < HOST_PRESENCE_TTL_MS;
  if (device.status !== "approved") {
    return {
      ok: true,
      roomId: room.roomId,
      approvalStatus: "pending",
      hostConnected
    };
  }
  room.lastMobileSeenAt = now;
  return {
    ok: true,
    roomId: room.roomId,
    approvalStatus: "approved",
    operatorRole:device.operatorRole??"full",
    state: room.state,
    hostConnected
  };
}

export function enqueueRemoteMobileCommand(
  roomId: string,
  deviceToken: string,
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
  },
  now = Date.now()
): { ok: boolean; status?: number; state?: RemoteStudioSnapshot; error?: string } {
  const resolved = resolveAuthorizedDevice(roomId, deviceToken);
  if ("error" in resolved) {
    return { ok: false, status: resolved.status, error: resolved.error };
  }
  const { room, device } = resolved;
  if (device.status !== "approved") {
    return {
      ok: false,
      status: 403,
      error:
        device.status === "revoked"
          ? "Access for this device was revoked by the Live Studio host."
          : "Waiting for host approval in DRIX Live Studio."
    };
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
    return { ok: false, status: 400, error: "Unsupported remote action." };
  }

  if(!remoteRoleAllows(device.operatorRole??"full",action))return {ok:false,status:403,error:"Operator role does not permit this action."};
  const cmd: RemoteCommand = {
    seq: room.nextSeq++,
    action: action as RemoteCommand["action"],
    at: now
  };

  if (action === "cut" || action === "preview") {
    if (!payload.scene || !VALID_SCENES.has(payload.scene as RemoteSceneMode)) {
      return { ok: false, status: 400, error: "Invalid scene." };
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
      return { ok: false, status: 400, error: "Invalid audio channel." };
    }
    cmd.channel = payload.channel;
    cmd.value = clampNum(payload.value, 1, 0, 2);
  }
  if (action === "media-live" || action === "media-preview") {
    if (!payload.mediaId) return { ok: false, status: 400, error: "Missing mediaId." };
    cmd.mediaId = String(payload.mediaId).slice(0, 80);
  }

  // Optimistic update so approved remote UI responds instantaneously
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
  device.lastSeenAt = cmd.at;
  room.lastMobileSeenAt = cmd.at;
  return { ok: true, state: room.state };
}

export function closeRemoteRoom(roomId: string, hostSecret: string): boolean {
  const room = resolveRoomByHost(roomId, hostSecret);
  if (!room) return false;
  getCodeIndex().delete(room.code);
  getRoomMap().delete(room.roomId);
  return true;
}

export function resetRemoteStoreForTests(): void {
  globalStore.__drixLiveRemoteRoomsV2?.clear();
  globalStore.__drixLiveRemoteCodeIndex?.clear();
  globalStore.__drixLiveRemotePairAttempts?.clear();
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
