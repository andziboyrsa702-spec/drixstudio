"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  Sliders,
  Smartphone,
  Sparkles,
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

export function MobileRemoteClient() {
  const [inputCode, setInputCode] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [state, setState] = useState<RemoteState | null>(null);
  const [hostConnected, setHostConnected] = useState(false);
  const [tapMode, setTapMode] = useState<"cut" | "preview">("cut");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const bcRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    try {
      if (typeof BroadcastChannel !== "undefined") {
        bcRef.current = new BroadcastChannel("drix-live-remote");
      }
    } catch {
      bcRef.current = null;
    }
    const params = new URLSearchParams(window.location.search);
    const codeParam = (params.get("code") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    const saved = (() => {
      try {
        return (window.localStorage.getItem("drix-live-remote-code") || "").toUpperCase();
      } catch {
        return "";
      }
    })();
    const initial = codeParam || saved;
    if (initial.length === 6) {
      setInputCode(initial);
      setRoomCode(initial);
    }
    return () => {
      bcRef.current?.close();
    };
  }, []);

  const pollRoom = useCallback(async (code: string) => {
    try {
      const res = await fetch(`/api/live/remote?code=${encodeURIComponent(code)}`, {
        cache: "no-store"
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        state?: RemoteState;
        hostConnected?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.state) {
        setHostConnected(false);
        setError(json.error || "Could not connect to Live Studio room.");
        return;
      }
      setError("");
      setState(json.state);
      setHostConnected(Boolean(json.hostConnected));
    } catch {
      setHostConnected(false);
      setError("Network error reaching DRIX Studio.");
    }
  }, []);

  useEffect(() => {
    if (!roomCode) return;
    void pollRoom(roomCode);
    const timer = setInterval(() => void pollRoom(roomCode), 550);
    return () => clearInterval(timer);
  }, [pollRoom, roomCode]);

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
    if (!roomCode) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && payload.action !== "set-gain") {
      try {
        navigator.vibrate(payload.action === "ftb" ? [25, 20, 25] : 16);
      } catch {
        // ignore
      }
    }
    try {
      bcRef.current?.postMessage({ type: "drix-remote-cmd", code: roomCode, ...payload });
    } catch {
      // ignore
    }
    if (payload.action !== "set-gain") setBusy(true);
    try {
      const res = await fetch("/api/live/remote", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "mobile", code: roomCode, ...payload })
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        state?: RemoteState;
        error?: string;
      };
      if (res.ok && json.ok && json.state) {
        setState(json.state);
        setError("");
      } else if (json.error) {
        setError(json.error);
      }
    } catch {
      setError("Could not send command. Check Wi-Fi connection.");
    } finally {
      if (payload.action !== "set-gain") setBusy(false);
    }
  }

  function handlePairSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = inputCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (cleaned.length !== 6) {
      setError("Enter the 6-character code shown in DRIX Live Studio.");
      return;
    }
    setError("");
    setRoomCode(cleaned);
    try {
      window.localStorage.setItem("drix-live-remote-code", cleaned);
    } catch {
      // ignore
    }
  }

  function handleDisconnect() {
    setRoomCode("");
    setState(null);
    setHostConnected(false);
    setError("");
    try {
      window.localStorage.removeItem("drix-live-remote-code");
    } catch {
      // ignore
    }
  }

  if (!roomCode) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#050505] px-5 py-8 font-sans text-white">
        <div className="w-full max-w-sm space-y-5 rounded-2xl border border-[#242424] bg-[#0b0b0b] p-6 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ed1c2b]/15 text-[#ff5a65]">
              <Smartphone className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">DRIX Switcher Remote</h1>
              <p className="text-xs text-[#9a9a9a]">Live camera switcher &amp; sound console</p>
            </div>
          </div>

          <form onSubmit={handlePairSubmit} className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
                6-Character Pairing Code
              </span>
              <input
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={6}
                value={inputCode}
                onChange={e => setInputCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
                placeholder="ABC123"
                className="h-14 w-full rounded-xl border border-[#303030] bg-black text-center font-sans text-2xl font-bold tracking-[0.26em] text-white placeholder:text-[#404040] focus:border-[#ed1c2b] focus:outline-none"
              />
            </label>
            {error && (
              <p className="rounded-lg border border-[#5a1f25] bg-[#1f0b0e] px-3 py-2 text-xs text-[#fca5a5]">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="h-12 w-full rounded-xl bg-[#ed1c2b] text-sm font-bold text-white shadow-lg shadow-[#ed1c2b]/25 active:scale-[0.99] cursor-pointer"
            >
              Connect Switcher &amp; Sound
            </button>
          </form>

          <p className="text-center text-[11px] leading-relaxed text-[#7c7c7c]">
            On your computer, open <strong>Live Studio → Switcher Remote</strong> to get your pairing code or direct link.
          </p>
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
    <div className="flex min-h-[100dvh] flex-col bg-[#050505] font-sans text-white select-none touch-manipulation pb-8">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[#1f1f1f] bg-[#090909]/95 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {state?.isLive ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ed1c2b] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                <Radio className="h-3 w-3 animate-pulse" /> ON AIR
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#202020] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#b5b5b5]">
                STANDBY
              </span>
            )}
            <span className="text-xs font-medium text-[#9e9e9e]">Room {roomCode}</span>
            {hostConnected ? (
              <Wifi className="h-3.5 w-3.5 text-[#4ade80]" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-[#f59e0b]" />
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-[#bdbdbd]">
            {state?.title || "DRIX STUDIO Live"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDisconnect}
          className="shrink-0 rounded-lg border border-[#2c2c2c] bg-[#141414] px-3 py-1.5 text-[11px] font-semibold text-[#cfcfcf] active:bg-[#222222] cursor-pointer"
        >
          Switch Room
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3.5 px-3.5 pt-3">
        {error && (
          <div className="rounded-xl border border-[#5a1f25] bg-[#1f0b0e] px-3.5 py-2 text-xs text-[#fca5a5]">
            {error}
          </div>
        )}

        {/* PGM / PVW Tally Bar */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className={`rounded-xl border px-3 py-2 ${ftbActive ? "border-[#ef4444] bg-[#2a0a0d] animate-pulse" : "border-[#71383c] bg-[#17090b]"}`}>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#ff7b82]">
              {ftbActive ? "Black (FTB)" : "Program · Live"}
            </div>
            <div className="mt-0.5 text-base font-bold text-white">{activeScene.toUpperCase()}</div>
          </div>
          <div className="rounded-xl border border-[#245e42] bg-[#091b12] px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6ee7b7]">
              Preview · Next
            </div>
            <div className="mt-0.5 text-base font-bold text-white">{pvwScene.toUpperCase()}</div>
          </div>
        </div>

        {/* Switcher Tap Mode */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#222222] bg-[#0c0c0c] p-1">
          <button
            type="button"
            onClick={() => setTapMode("cut")}
            className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tapMode === "cut" ? "bg-[#c91522] text-white" : "text-[#a3a3a3]"
            }`}
          >
            Tap = Switch Live
          </button>
          <button
            type="button"
            onClick={() => setTapMode("preview")}
            className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tapMode === "preview" ? "bg-[#1d7a4c] text-white" : "text-[#a3a3a3]"
            }`}
          >
            Tap = Queue Preview
          </button>
        </div>

        {/* Camera & Scene Switcher Grid */}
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
                    ? Sparkles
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
                className={`flex min-h-[70px] flex-col justify-between rounded-xl border p-3 text-left transition-transform active:scale-[0.97] cursor-pointer ${
                  isPgm
                    ? "border-[#ff3b47] bg-[#2a0c0f] shadow-lg shadow-[#ed1c2b]/20"
                    : isPvw
                      ? "border-[#34d399] bg-[#0a2317]"
                      : "border-[#252525] bg-[#101010] active:bg-[#1a1a1a]"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <Icon className="h-3.5 w-3.5 text-[#a3a3a3]" />
                  {isPgm ? (
                    <span className="rounded bg-[#ed1c2b] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">LIVE</span>
                  ) : isPvw ? (
                    <span className="rounded bg-[#10b981] px-1.5 py-0.5 text-[9px] font-bold uppercase text-black">PVW</span>
                  ) : camActive ? (
                    <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
                  ) : null}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{item.label}</div>
                  <div className="text-[10.5px] text-[#8c8c8c]">{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Transition Controls + TAKE + FTB */}
        <div className="space-y-2.5 rounded-2xl border border-[#222222] bg-[#0b0b0b] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(["cut", "fade", "wipe"] as RemoteTransitionType[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => void sendCommand({ action: "transition", transition: t })}
                  className={`h-9 rounded-lg border px-3 text-xs font-bold uppercase cursor-pointer ${
                    transition === t
                      ? "border-[#f59e0b] bg-[#2a1e07] text-[#fcd34d]"
                      : "border-[#262626] bg-[#121212] text-[#a3a3a3]"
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
              className="h-9 rounded-lg border border-[#2a2a2a] bg-[#121212] px-2.5 text-xs font-medium text-white"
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
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#ed1c2b] text-xs font-extrabold uppercase tracking-wider text-white cursor-pointer"
            >
              <ArrowRightLeft className="h-4 w-4" />
              Cut Take
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendCommand({ action: "take", transition: "fade" })}
              className="h-12 rounded-xl border border-[#3a3a3a] bg-[#171717] px-3.5 text-xs font-bold text-white cursor-pointer"
            >
              Auto Fade
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendCommand({ action: "ftb", ftbActive: !ftbActive })}
              className={`flex h-12 items-center justify-center gap-1 rounded-xl border px-3.5 text-xs font-extrabold uppercase cursor-pointer ${
                ftbActive ? "border-[#ff5a65] bg-[#ed1c2b] text-white animate-pulse" : "border-[#383838] bg-[#141414] text-[#e5e5e5]"
              }`}
            >
              <EyeOff className="h-4 w-4" />
              FTB
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#a3a3a3] cursor-pointer">
            <input
              type="checkbox"
              checked={ftbMuteAudio}
              onChange={e => void sendCommand({ action: "ftb-mute-audio", muted: e.target.checked })}
              className="accent-[#ed1c2b]"
            />
            Mute broadcast audio on Fade to Black (FTB)
          </label>
        </div>

        {/* FULL LIVE SOUND CONTROL SYSTEM (lives on Remote!) */}
        <section className="space-y-2.5 rounded-2xl border border-[#242c3a] bg-[#0a0d12] p-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#e2e8f0]">
              Live Sound Console
            </h2>
            <button
              type="button"
              onClick={() => void sendCommand({ action: "mute-all", muted: !state?.masterMuted })}
              className={`rounded-lg border px-3 py-1 text-[11px] font-bold cursor-pointer ${
                state?.masterMuted
                  ? "border-[#ff5a65] bg-[#ed1c2b] text-white"
                  : "border-[#364152] bg-[#151a24] text-[#e2e8f0]"
              }`}
            >
              {state?.masterMuted ? "Unmute All" : "Mute All"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {/* Master */}
            <div className={`space-y-1.5 rounded-xl border p-2.5 ${state?.masterMuted ? "border-[#71383c] bg-[#241013]" : state?.masterClip ? "border-[#ef4444] bg-[#260b0e]" : "border-[#283142] bg-[#121721]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-master", muted: !state?.masterMuted })}
                  className={`inline-flex items-center gap-1.5 font-bold cursor-pointer ${state?.masterMuted ? "text-[#ff7b82]" : "text-white"}`}
                >
                  {state?.masterMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-[#4ade80]" />}
                  Master
                </button>
                <span className="text-[11px] font-semibold text-[#cbd5e1]">
                  {state?.masterMuted ? "Muted" : `${Math.round((state?.masterGain ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.masterGain ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "master", value: Number(e.target.value) / 100 })}
                className="w-full accent-[#ed1c2b]"
              />
              <div className="flex gap-1">
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#070a0f]"><div className={`h-full transition-[width] duration-75 ${(state?.masterPeakL ?? 0) >= 94 ? "bg-[#ef4444]" : "bg-[#22c55e]"}`} style={{ width: `${state?.masterPeakL ?? 0}%` }} /></div>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#070a0f]"><div className={`h-full transition-[width] duration-75 ${(state?.masterPeakR ?? 0) >= 94 ? "bg-[#ef4444]" : "bg-[#22c55e]"}`} style={{ width: `${state?.masterPeakR ?? 0}%` }} /></div>
              </div>
            </div>

            {/* Mic */}
            <div className={`space-y-1.5 rounded-xl border p-2.5 ${state?.micMuted ? "border-[#71383c] bg-[#241013]" : "border-[#283142] bg-[#121721]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-mic", muted: !state?.micMuted })}
                  className={`inline-flex items-center gap-1.5 font-bold cursor-pointer ${state?.micMuted ? "text-[#ff7b82]" : "text-white"}`}
                >
                  {state?.micMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-[#86efac]" />}
                  Mic
                </button>
                <span className="text-[11px] font-semibold text-[#cbd5e1]">
                  {state?.micMuted ? "Muted" : `${Math.round((state?.micGain ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.micGain ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "mic", value: Number(e.target.value) / 100 })}
                className="w-full accent-[#ed1c2b]"
              />
              <div className="h-1.5 overflow-hidden rounded bg-[#070a0f]"><div className="h-full bg-[#22c55e] transition-[width] duration-75" style={{ width: `${state?.micMuted ? 0 : state?.micPeak ?? 0}%` }} /></div>
            </div>

            {/* X-AIR / DAW */}
            <div className={`space-y-1.5 rounded-xl border p-2.5 ${state?.extAudioMuted ? "border-[#71383c] bg-[#241013]" : "border-[#283142] bg-[#121721]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-ext", muted: !state?.extAudioMuted })}
                  className={`inline-flex items-center gap-1.5 font-bold cursor-pointer ${state?.extAudioMuted ? "text-[#ff7b82]" : "text-white"}`}
                >
                  <Sliders className="h-3.5 w-3.5 text-[#38bdf8]" />
                  X-AIR / DAW
                </button>
                <span className="text-[11px] font-semibold text-[#cbd5e1]">
                  {state?.extAudioMuted ? "Muted" : `${Math.round((state?.extAudioGain ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.extAudioGain ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "ext", value: Number(e.target.value) / 100 })}
                className="w-full accent-[#38bdf8]"
              />
              <div className="flex gap-1">
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#070a0f]"><div className="h-full bg-[#38bdf8] transition-[width] duration-75" style={{ width: `${state?.extAudioMuted ? 0 : state?.extAudioPeakL ?? 0}%` }} /></div>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#070a0f]"><div className="h-full bg-[#38bdf8] transition-[width] duration-75" style={{ width: `${state?.extAudioMuted ? 0 : state?.extAudioPeakR ?? 0}%` }} /></div>
              </div>
            </div>

            {/* MP4 Media */}
            <div className={`space-y-1.5 rounded-xl border p-2.5 ${state?.mediaMuted ? "border-[#71383c] bg-[#241013]" : "border-[#283142] bg-[#121721]"}`}>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => void sendCommand({ action: "mute-media", muted: !state?.mediaMuted })}
                  className={`inline-flex items-center gap-1.5 font-bold cursor-pointer ${state?.mediaMuted ? "text-[#ff7b82]" : "text-white"}`}
                >
                  <Film className="h-3.5 w-3.5 text-[#fde68a]" />
                  MP4 Media
                </button>
                <span className="text-[11px] font-semibold text-[#cbd5e1]">
                  {state?.mediaMuted ? "Muted" : `${Math.round((state?.mediaVolume ?? 1) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round((state?.mediaVolume ?? 1) * 100)}
                onChange={e => void sendCommand({ action: "set-gain", channel: "media", value: Number(e.target.value) / 100 })}
                className="w-full accent-[#f59e0b]"
              />
              <div className="truncate text-[10.5px] font-sans text-[#94a3b8]">
                {state?.activeMediaName || "No media clip playing"}
              </div>
            </div>
          </div>
        </section>

        {/* Uploaded Media Library Triggers (MP4 Videos & Pictures) */}
        {(state?.mediaItems?.length ?? 0) > 0 && (
          <section className="space-y-2 rounded-2xl border border-[#242424] bg-[#0b0b0b] p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#fde68a]">
              <Film className="h-3.5 w-3.5" /> Media Clips &amp; Pictures
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {state!.mediaItems.map(item => {
                const isLive = activeScene === "slate" && state?.activeMediaId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${isLive ? "border-[#ed1c2b] bg-[#241013]" : "border-[#2a2a2a] bg-[#121212]"}`}
                  >
                    <span className="min-w-0 truncate text-xs font-medium text-white">
                      {item.name}
                    </span>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => void sendCommand({ action: "media-preview", mediaId: item.id })}
                        className="rounded-md border border-[#3a3a3a] px-2 py-1 text-[10px] font-semibold text-[#cbd5e1] cursor-pointer"
                      >
                        PVW
                      </button>
                      <button
                        type="button"
                        onClick={() => void sendCommand({ action: "media-live", mediaId: item.id })}
                        className="rounded-md bg-[#c91522] px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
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
