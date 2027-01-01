"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRightLeft,
  Camera,
  EyeOff,
  Film,
  Grid2x2,
  Mic,
  MicOff,
  MonitorPlay,
  Radio,
  ShieldCheck,
  Sliders,
  Smartphone,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff
} from "lucide-react";

type RemoteSceneMode =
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

type RemoteTransitionType = "cut" | "fade" | "wipe";
type ApprovalStatus = "pending" | "approved" | "revoked";

type RemoteMediaItem = {
  id: string;
  name: string;
  kind: "video" | "image";
};

type RemoteState = {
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
  mediaItems: RemoteMediaItem[];
  visibleCamCount: number;
  title: string;
  slateMode: string;
  camLive: boolean[];
  updatedAt: number;
};

type StoredSession = {
  roomId: string;
  deviceToken: string;
};

const STORAGE_KEY = "drix-live-remote-session-v2";

const REMOTE_SCENES: ReadonlyArray<{
  id: RemoteSceneMode;
  label: string;
  sub: string;
  camIndex?: number;
}> = [
  { id: "cam1", label: "CAM 1", sub: "Camera 1", camIndex: 0 },
  { id: "cam2", label: "CAM 2", sub: "Camera 2", camIndex: 1 },
  { id: "cam3", label: "CAM 3", sub: "Camera 3", camIndex: 2 },
  { id: "cam4", label: "CAM 4", sub: "Camera 4", camIndex: 3 },
  { id: "cam5", label: "CAM 5", sub: "Camera 5", camIndex: 4 },
  { id: "cam6", label: "CAM 6", sub: "Camera 6", camIndex: 5 },
  { id: "split2", label: "2-UP", sub: "Split 2 Cams" },
  { id: "quad4", label: "4-QUAD", sub: "All 4 Cams" },
  { id: "screen_pip", label: "SCR + PIP", sub: "Screen Share" },
  { id: "slate", label: "MEDIA", sub: "Videos & Slides" }
];

function cleanPairingCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

function guessDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Mobile Controller";
  const ua = navigator.userAgent || "";
  if (/iPhone/i.test(ua)) return "iPhone Controller";
  if (/iPad/i.test(ua)) return "iPad Controller";
  if (/Android/i.test(ua)) return "Android Controller";
  return "Browser Controller";
}

function saveSession(session: StoredSession | null) {
  try {
    if (session) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem("drix-live-remote-code");
    }
  } catch {
    // ignore storage errors in private mode
  }
}

export function MobileRemoteClient() {
  const [inputCode, setInputCode] = useState("");
  const [codeFromQr, setCodeFromQr] = useState(false);
  const [deviceLabel, setDeviceLabel] = useState("Mobile Controller");
  const [session, setSession] = useState<StoredSession | null>(null);
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus | null>(null);
  const [operatorRole,setOperatorRole]=useState("observer");
  const [state, setState] = useState<RemoteState | null>(null);
  const [hostConnected, setHostConnected] = useState(false);
  const [tapMode, setTapMode] = useState<"cut" | "preview">("cut");
  const [error, setError] = useState("");
  const [pairing, setPairing] = useState(false);
  const [busy, setBusy] = useState(false);


  useEffect(() => {
    setDeviceLabel(guessDeviceLabel());
    const params = new URLSearchParams(window.location.search);
    const codeParam = cleanPairingCode(params.get("code") || "");
    if (codeParam) {
      setInputCode(codeParam);
      setCodeFromQr(true);
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredSession>;
        if (typeof parsed.roomId === "string" && typeof parsed.deviceToken === "string" && !codeParam) {
          setSession({ roomId: parsed.roomId, deviceToken: parsed.deviceToken });
          setApprovalStatus("pending");
        }
      }
    } catch {
      // ignore corrupted session
    }


  }, []);

  const clearSession = useCallback((message = "") => {
    setSession(null);
    setApprovalStatus(null);
    setState(null);
    setHostConnected(false);
    setError(message);
    saveSession(null);
  }, []);

  const pollRoom = useCallback(async (active: StoredSession) => {
    try {
      const res = await fetch(`/api/live/remote?roomId=${encodeURIComponent(active.roomId)}`, {
        cache: "no-store",
        headers: {
          "x-drix-device-token": active.deviceToken
        }
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        approvalStatus?: ApprovalStatus;
        operatorRole?:string;
        state?: RemoteState;
        hostConnected?: boolean;
        error?: string;
      };
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        if (json.approvalStatus === "revoked") {
          clearSession("Access for this device was revoked by the Live Studio host.");
          return;
        }
        clearSession(json.error || "Pairing expired. Enter a new code from Live Studio.");
        return;
      }
      if (!res.ok || !json.ok) {
        setHostConnected(false);
        setError(json.error || "Could not connect to Live Studio session.");
        return;
      }
      setError("");
      setHostConnected(Boolean(json.hostConnected));
      const nextStatus = json.approvalStatus ?? "pending";
      setApprovalStatus(nextStatus);
      setOperatorRole(json.operatorRole??"full");
      if (nextStatus === "approved" && json.state) {
        setState(json.state);
      }
    } catch {
      setHostConnected(false);
      setError("Network error reaching DRIX Studio.");
    }
  }, [clearSession]);

  useEffect(() => {
    if (!session) return;
    void pollRoom(session);
    const timer = setInterval(() => void pollRoom(session), 550);
    return () => clearInterval(timer);
  }, [pollRoom, session]);

  async function sendCommand(payload: {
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
  }) {
    if (!session || approvalStatus !== "approved") return;
    const audio=["mute-mic","mute-master","mute-ext","mute-media","mute-all","set-gain","ftb-mute-audio"].includes(payload.action);
    if(operatorRole==="observer"||(operatorRole==="director"&&audio)||(operatorRole==="audio"&&!audio)){setError("Your "+operatorRole+" role does not permit this control.");return;}
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && payload.action !== "set-gain") {
      try {
        navigator.vibrate(payload.action === "ftb" ? [25, 20, 25] : 16);
      } catch {
        // ignore
      }
    }
    if (payload.action !== "set-gain") setBusy(true);
    try {
      const res = await fetch("/api/live/remote", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-drix-device-token": session.deviceToken
        },
        body: JSON.stringify({ role: "mobile", roomId: session.roomId, ...payload })
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        state?: RemoteState;
        error?: string;
      };
      if (res.status === 401 || (res.status === 403 && !json.error?.includes("Operator role"))) {
        clearSession(json.error || "Device access expired or revoked.");
        return;
      }
      if (res.ok && json.ok && json.state) {
        setState(json.state);
        setError("");
      } else if (json.error) {
        setError(json.error);
      }
    } catch {
      setError("Could not send command. Check your local network connection.");
    } finally {
      if (payload.action !== "set-gain") setBusy(false);
    }
  }

  async function handlePairSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = cleanPairingCode(inputCode);
    if (cleaned.length !== 8) {
      setError("Enter the 8-character pairing code shown in DRIX Live Studio.");
      return;
    }
    setPairing(true);
    setError("");
    try {
      const res = await fetch("/api/live/remote", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "mobile",
          action: "pair",
          code: cleaned,
          deviceLabel
        })
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        roomId?: string;
        deviceToken?: string;
        approvalStatus?: ApprovalStatus;
        operatorRole?:string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.roomId || !json.deviceToken) {
        setError(json.error || "Pairing code could not be verified.");
        return;
      }
      const nextSession = { roomId: json.roomId, deviceToken: json.deviceToken };
      saveSession(nextSession);
      setSession(nextSession);
      setApprovalStatus(json.approvalStatus ?? "pending");
      setInputCode("");
    } catch {
      setError("Network error while pairing with Live Studio.");
    } finally {
      setPairing(false);
    }
  }

  if (!session) {
    return (
      <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-5 py-8 font-sans text-[var(--ink-primary)]">
        <div className="glass-panel w-full max-w-sm space-y-5 rounded-xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-[var(--accent)]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-[family-name:var(--font-drix-display)] text-lg font-semibold tracking-tight text-white">
                DRIX Switcher Remote
              </h1>
              <p className="text-xs text-[var(--ink-secondary)]">
                One-time paired camera switcher &amp; sound console
              </p>
            </div>
          </div>

          <form onSubmit={e => void handlePairSubmit(e)} className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                8-Character Pairing Code
              </span>
              <input
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={9}
                value={inputCode}
                onChange={e => {
                  setInputCode(cleanPairingCode(e.target.value));
                  setCodeFromQr(false);
                }}
                placeholder="ABCDEFGH"
                className="h-14 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--canvas)] text-center font-mono text-2xl font-bold tracking-[0.2em] text-white placeholder:text-[#71717a] focus:border-[var(--accent)] focus:outline-none"
              />
              {codeFromQr && inputCode.length === 8 && (
                <p className="text-center text-[11px] font-medium text-[#6ee7a0]">
                  Code filled from QR scan — tap Request Host Approval below.
                </p>
              )}
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                Device Name
              </span>
              <input
                type="text"
                maxLength={48}
                value={deviceLabel}
                onChange={e => setDeviceLabel(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--canvas)] px-3 text-xs text-white focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            {error && (
              <p className="rounded-lg border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] px-3 py-2 text-xs text-[#ff453a]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pairing}
              className="h-11 w-full rounded-lg bg-[var(--accent-solid)] text-sm font-semibold text-white hover:bg-[var(--accent)] disabled:opacity-50 cursor-pointer"
            >
              {pairing ? "Pairing…" : "Request Host Approval"}
            </button>
          </form>

          <p className="text-center text-[11px] leading-relaxed text-[var(--ink-muted)]">
            Codes expire after 10 minutes and can be used once. Approve this device inside{" "}
            <strong className="text-[var(--ink-secondary)]">Live Studio → Switcher Remote</strong>.
          </p>
        </div>
      </div>
    );
  }

  if (approvalStatus !== "approved") {
    return (
      <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-5 py-8 font-sans text-[var(--ink-primary)]">
        <div className="glass-panel w-full max-w-sm space-y-4 rounded-xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-[var(--accent)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-[family-name:var(--font-drix-display)] text-lg font-semibold text-white">
              Waiting for Host Approval
            </h1>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              On your desktop, open <strong className="text-white">Live Studio → Switcher Remote</strong> and click{" "}
              <strong className="text-white">Approve</strong> for <strong className="text-white">{deviceLabel}</strong>.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--elevated)] px-3 py-1 text-[11px] text-[var(--ink-secondary)]">
            {hostConnected ? (
              <Wifi className="h-3.5 w-3.5 text-[#30d158]" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-[#ffd60a]" />
            )}
            {hostConnected ? "Connected to Live Studio host" : "Waiting for host signal…"}
          </div>
          {error && (
            <p className="rounded-lg border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] px-3 py-2 text-xs text-[#ff453a]">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={() => clearSession("")}
            className="h-9 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--elevated)] text-xs font-medium text-[var(--ink-secondary)] hover:text-white cursor-pointer"
          >
            Cancel &amp; Use New Code
          </button>
        </div>
      </div>
    );
  }

  const activeScene = state?.scene ?? "cam1";
  const pvwScene = state?.previewScene ?? "cam2";
  const ftbActive = Boolean(state?.ftbActive);
  const ftbMuteAudio = Boolean(state?.ftbMuteAudio);
  const transition = state?.transition ?? "cut";
  const transitionDurationMs = state?.transitionDurationMs ?? 350;
  const visibleCamCount = Math.max(4, Math.min(6, Math.round(state?.visibleCamCount ?? 4)));
  const scenesToShow = REMOTE_SCENES.filter(s => s.camIndex === undefined || s.camIndex < visibleCamCount);

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col font-sans text-[var(--ink-primary)] select-none touch-manipulation pb-8">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--rail)]/95 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {state?.isLive ? (
              <span className="inline-flex items-center gap-1 rounded bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <Radio className="h-3 w-3 animate-pulse" /> ON AIR
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded bg-[var(--elevated)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                STANDBY
              </span>
            )}
            <span className="text-xs font-medium text-[var(--ink-secondary)]">Paired · {operatorRole}</span>
            {hostConnected ? (
              <Wifi className="h-3.5 w-3.5 text-[#30d158]" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-[#ffd60a]" />
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">
            {state?.title || "DRIX STUDIO Live"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => clearSession("")}
          className="shrink-0 rounded-md border border-[var(--hairline-strong)] bg-[var(--elevated)] px-3 py-1.5 text-[11px] font-semibold text-[var(--ink-primary)] active:bg-[var(--hover)] cursor-pointer"
        >
          Disconnect
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3.5 px-3.5 pt-3">
        {error && (
          <div className="rounded-lg border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] px-3.5 py-2 text-xs text-[#ff453a]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div className={`rounded-lg border px-3 py-2 ${ftbActive ? "border-[var(--accent)] bg-[rgba(209,26,42,0.16)] animate-pulse" : "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)]"}`}>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#ff453a]">
              {ftbActive ? "Black (FTB)" : "Program · Live"}
            </div>
            <div className="mt-0.5 font-[family-name:var(--font-drix-display)] text-base font-bold text-white">
              {activeScene.toUpperCase()}
            </div>
          </div>
          <div className="rounded-lg border border-[#30d158]/35 bg-[rgba(48,209,88,0.14)] px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#30d158]">
              Preview · Next
            </div>
            <div className="mt-0.5 font-[family-name:var(--font-drix-display)] text-base font-bold text-white">
              {pvwScene.toUpperCase()}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => setTapMode("cut")}
            className={`h-9 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              tapMode === "cut" ? "bg-[var(--accent-solid)] text-white" : "text-[var(--ink-secondary)]"
            }`}
          >
            Tap = Switch Live
          </button>
          <button
            type="button"
            onClick={() => setTapMode("preview")}
            className={`h-9 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              tapMode === "preview" ? "bg-[rgba(48,209,88,0.14)] text-white" : "text-[var(--ink-secondary)]"
            }`}
          >
            Tap = Queue Preview
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {scenesToShow.map(item => {
            const isPgm = activeScene === item.id;
            const isPvw = pvwScene === item.id;
            const camActive = item.camIndex !== undefined ? Boolean(state?.camLive[item.camIndex]) : false;
            const Icon =
              item.camIndex !== undefined
                ? Camera
                : item.id === "quad4" || item.id === "split2"
                  ? Grid2x2
                  : item.id === "slate"
                    ? Sliders
                    : MonitorPlay;

            return (
              <button
                key={item.id}
                type="button"
                disabled={busy}
                onClick={() =>
                  void sendCommand({
                    action: tapMode === "cut" ? "cut" : "preview",
                    scene: item.id,
                    transition: tapMode === "cut" ? transition : undefined
                  })
                }
                className={`flex min-h-[70px] flex-col justify-between rounded-lg border p-3 text-left transition-transform active:scale-[0.97] cursor-pointer ${
                  isPgm
                    ? "border-[var(--accent)] bg-[rgba(209,26,42,0.16)]"
                    : isPvw
                      ? "border-[#30d158]/35 bg-[rgba(48,209,88,0.14)]"
                      : "border-[var(--hairline-strong)] bg-[var(--surface)] active:bg-[var(--elevated)]"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <Icon className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  {isPgm ? (
                    <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">LIVE</span>
                  ) : isPvw ? (
                    <span className="rounded bg-[#30d158] px-1.5 py-0.5 text-[9px] font-bold uppercase text-black">PVW</span>
                  ) : camActive ? (
                    <span className="h-2 w-2 rounded-full bg-[#30d158]" />
                  ) : null}
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{item.label}</div>
                  <div className="text-[10.5px] text-[var(--ink-muted)]">{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(["cut", "fade", "wipe"] as RemoteTransitionType[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => void sendCommand({ action: "transition", transition: t })}
                  className={`h-9 rounded-md border px-3 text-xs font-semibold uppercase cursor-pointer ${
                    transition === t
                      ? "border-[#ffd60a]/40 bg-[rgba(255,214,10,0.14)] text-[#ffd60a]"
                      : "border-[var(--hairline-strong)] bg-[var(--elevated)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <select
              value={transitionDurationMs}
              onChange={e => void sendCommand({ action: "duration", durationMs: Number(e.target.value) })}
              aria-label="Transition duration"
              className="h-9 rounded-md border border-[var(--hairline-strong)] bg-[var(--elevated)] px-2.5 font-mono text-xs text-white"
            >
              <option value={150}>150ms</option>
              <option value={350}>350ms</option>
              <option value={600}>600ms</option>
              <option value={1000}>1.0s</option>
              <option value={1500}>1.5s</option>
            </select>
          </div>

          <div className="grid grid-cols-[1fr_auto_auto] gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendCommand({ action: "take", transition: "cut" })}
              className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--accent-solid)] text-xs font-bold uppercase tracking-wider text-white hover:bg-[var(--accent)] cursor-pointer"
            >
              <ArrowRightLeft className="h-4 w-4" />
              Cut Take
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendCommand({ action: "take", transition: "fade" })}
              className="h-12 rounded-lg border border-[var(--hairline-strong)] bg-[var(--elevated)] px-3.5 text-xs font-semibold text-white cursor-pointer"
            >
              Auto Fade
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendCommand({ action: "ftb", ftbActive: !ftbActive })}
              className={`flex h-12 items-center justify-center gap-1 rounded-lg border px-3.5 text-xs font-bold uppercase cursor-pointer ${
                ftbActive ? "border-[#ff3746]/45 bg-[var(--accent)] text-white animate-pulse" : "border-[var(--hairline-strong)] bg-[var(--elevated)] text-[var(--ink-primary)]"
              }`}
            >
              <EyeOff className="h-4 w-4" />
              FTB
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={ftbMuteAudio}
              onChange={e => void sendCommand({ action: "ftb-mute-audio", muted: e.target.checked })}
              className="accent-[var(--accent)]"
            />
            Mute broadcast audio on Fade to Black (FTB)
          </label>
        </div>

        <section className="space-y-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-drix-display)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
              Live Sound Console
            </h2>
            <button
              type="button"
              onClick={() => void sendCommand({ action: "mute-all", muted: !state?.masterMuted })}
              className={`rounded-md border px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                state?.masterMuted
                  ? "border-[#ff3746]/45 bg-[var(--accent)] text-white"
                  : "border-[var(--hairline-strong)] bg-[var(--elevated)] text-[var(--ink-primary)]"
              }`}
            >
              {state?.masterMuted ? "Unmute All" : "Mute All"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {/* Master */}
            <div className={`space-y-1.5 rounded-lg border p-2.5 ${state?.masterMuted ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)]" : state?.masterClip ? "border-[var(--accent)] bg-[rgba(209,26,42,0.16)]" : "border-[var(--hairline-strong)] bg-[var(--elevated)]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-master", muted: !state?.masterMuted })}
                  className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${state?.masterMuted ? "text-[#ff453a]" : "text-white"}`}
                >
                  {state?.masterMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-[#30d158]" />}
                  Master
                </button>
                <span className="font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                  {state?.masterMuted ? "Muted" : `${Math.round((state?.masterGain ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.masterGain ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "master", value: Number(e.target.value) / 100 })}
                className="w-full accent-[var(--accent)]"
              />
              <div className="flex gap-1">
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[var(--canvas)]"><div className={`h-full transition-[width] duration-75 ${(state?.masterPeakL ?? 0) >= 94 ? "bg-[var(--accent)]" : "bg-[#30d158]"}`} style={{ width: `${state?.masterPeakL ?? 0}%` }} /></div>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[var(--canvas)]"><div className={`h-full transition-[width] duration-75 ${(state?.masterPeakR ?? 0) >= 94 ? "bg-[var(--accent)]" : "bg-[#30d158]"}`} style={{ width: `${state?.masterPeakR ?? 0}%` }} /></div>
              </div>
            </div>

            {/* Mic */}
            <div className={`space-y-1.5 rounded-lg border p-2.5 ${state?.micMuted ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)]" : "border-[var(--hairline-strong)] bg-[var(--elevated)]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-mic", muted: !state?.micMuted })}
                  className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${state?.micMuted ? "text-[#ff453a]" : "text-white"}`}
                >
                  {state?.micMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-[#30d158]" />}
                  Mic
                </button>
                <span className="font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                  {state?.micMuted ? "Muted" : `${Math.round((state?.micGain ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.micGain ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "mic", value: Number(e.target.value) / 100 })}
                className="w-full accent-[var(--accent)]"
              />
              <div className="h-1.5 overflow-hidden rounded bg-[var(--canvas)]"><div className="h-full bg-[#30d158] transition-[width] duration-75" style={{ width: `${state?.micMuted ? 0 : state?.micPeak ?? 0}%` }} /></div>
            </div>

            {/* X-AIR / DAW */}
            <div className={`space-y-1.5 rounded-lg border p-2.5 ${state?.extAudioMuted ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)]" : "border-[var(--hairline-strong)] bg-[var(--elevated)]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-ext", muted: !state?.extAudioMuted })}
                  className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${state?.extAudioMuted ? "text-[#ff453a]" : "text-white"}`}
                >
                  <Sliders className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  X-AIR / DAW
                </button>
                <span className="font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                  {state?.extAudioMuted ? "Muted" : `${Math.round((state?.extAudioGain ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.extAudioGain ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "ext", value: Number(e.target.value) / 100 })}
                className="w-full accent-[var(--accent)]"
              />
              <div className="flex gap-1">
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[var(--canvas)]"><div className="h-full bg-[#30d158] transition-[width] duration-75" style={{ width: `${state?.extAudioMuted ? 0 : state?.extAudioPeakL ?? 0}%` }} /></div>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[var(--canvas)]"><div className="h-full bg-[#30d158] transition-[width] duration-75" style={{ width: `${state?.extAudioMuted ? 0 : state?.extAudioPeakR ?? 0}%` }} /></div>
              </div>
            </div>

            {/* MP4 Media */}
            <div className={`space-y-1.5 rounded-lg border p-2.5 ${state?.mediaMuted ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)]" : "border-[var(--hairline-strong)] bg-[var(--elevated)]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-media", muted: !state?.mediaMuted })}
                  className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${state?.mediaMuted ? "text-[#ff453a]" : "text-white"}`}
                >
                  <Film className="h-3.5 w-3.5 text-[#ffd60a]" />
                  MP4 Media
                </button>
                <span className="font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                  {state?.mediaMuted ? "Muted" : `${Math.round((state?.mediaVolume ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.mediaVolume ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "media", value: Number(e.target.value) / 100 })}
                className="w-full accent-[#ffd60a]"
              />
              <div className="truncate text-[10.5px] font-sans text-[var(--ink-muted)]">
                {state?.activeMediaName || "No media clip playing"}
              </div>
            </div>
          </div>
        </section>

        {(state?.mediaItems?.length ?? 0) > 0 && (
          <section className="space-y-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <Film className="h-3.5 w-3.5" /> Media Clips &amp; Pictures
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {state!.mediaItems.map(item => {
                const isLive = activeScene === "slate" && state?.activeMediaId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${isLive ? "border-[var(--accent)] bg-[rgba(209,26,42,0.16)]" : "border-[var(--hairline-strong)] bg-[var(--elevated)]"}`}
                  >
                    <span className="min-w-0 truncate text-xs font-medium text-white">
                      {item.name}
                    </span>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => void sendCommand({ action: "media-preview", mediaId: item.id })}
                        className="rounded border border-[var(--hairline-strong)] px-2 py-1 text-[10px] font-semibold text-[var(--ink-secondary)] cursor-pointer"
                      >
                        PVW
                      </button>
                      <button
                        type="button"
                        onClick={() => void sendCommand({ action: "media-live", mediaId: item.id })}
                        className="rounded bg-[var(--accent-solid)] px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                      >
                        {isLive ? "ON AIR" : "LIVE"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
