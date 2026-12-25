"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Download,
  Image as ImageIcon,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  Search,
  Volume2,
  VolumeX
} from "lucide-react";
import {
  DRIX_INTRO_META,
  INTRO_H,
  INTRO_W,
  renderDrixIntroFrame,
  type IntroRenderConfig
} from "@/lib/drix-intros-renderer";
import { startIntroSoundtrack, synthesizeIntroBuffer } from "@/lib/drix-intro-soundtrack";
import { pushExactOverlayToLiveStudio } from "@/lib/send-to-live-studio";

const INTRO_FONTS = [
  "",
  "Anton",
  "Archivo Black",
  "Lora",
  "Montserrat",
  "Poppins",
  "Inter",
  "Space Mono",
  "Syne",
  "Righteous",
  "Italiana",
  "Bodoni Moda",
  "Orbitron",
  "Outfit",
  "Cardo"
] as const;

const TINT_PRESETS: Array<{ label: string; color: string }> = [
  { label: "Original", color: "" },
  { label: "Crimson", color: "#ed1c2b" },
  { label: "Gold", color: "#d4a017" },
  { label: "Cobalt", color: "#1d4ed8" },
  { label: "Emerald", color: "#059669" },
  { label: "Violet", color: "#7c3aed" }
];

type IntroEditState = IntroRenderConfig & {
  speed: number;
  brightness: number;
  contrast: number;
};

function defaultEditFor(index: number): IntroEditState {
  const item = DRIX_INTRO_META[index] ?? DRIX_INTRO_META[0];
  return {
    title: item.title,
    kicker: item.kicker,
    tagline: item.tagline,
    titleFont: "",
    titleColor: "",
    titleScale: 1,
    titleOffsetX: 0,
    titleOffsetY: 0,
    duration: item.defaultDuration ?? 4,
    speed: 1,
    showCurtain: true,
    accentTint: "",
    brightness: 100,
    contrast: 100
  };
}

function storageKeyFor(index: number): string {
  return `drix_intro_edit_v1:${index}`;
}

/**
 * DrixStudio Animated Intro Editor — renders all 10 original animated intros directly
 * on a native <canvas width={1920} height={1080}> (zero iframe, zero X-Frame-Options blocking,
 * instant frame-1 playback, zero flicker, full live editing + Save + PNG + Live Studio + Video export).
 */
export function DrixIntroStudio() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(1.4);

  const [active, setActive] = useState(0);
  const [edit, setEdit] = useState<IntroEditState>(() => defaultEditFor(0));
  const [savedIndices, setSavedIndices] = useState<number[]>([]);
  const [saveBadge, setSaveBadge] = useState<"idle" | "saved">("idle");
  const [query, setQuery] = useState("");
  const [packFilter, setPackFilter] = useState<"all" | "classic" | "multi-act" | "styled-fx">("all");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const soundCtrlRef = useRef<{ stop: () => void } | null>(null);
  const [paused, setPaused] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("Native 1920×1080 60fps canvas — edit title, kicker, tagline, font, color, scale, position, timing or grade live.");

  // Keep latest values in refs so the RAF loop never restarts or flickers
  const activeRef = useRef(active);
  const editRef = useRef(edit);
  const pausedRef = useRef(paused);
  const scrubRef = useRef(scrubTime);
  activeRef.current = active;
  editRef.current = edit;
  pausedRef.current = paused;
  scrubRef.current = scrubTime;

  // Hydrate saved index list on mount
  useEffect(() => {
    try {
      const found: number[] = [];
      for (let i = 0; i < DRIX_INTRO_META.length; i++) {
        if (localStorage.getItem(storageKeyFor(i))) found.push(i);
      }
      setSavedIndices(found);
      const firstRaw = localStorage.getItem(storageKeyFor(0));
      if (firstRaw) {
        setEdit({ ...defaultEditFor(0), ...(JSON.parse(firstRaw) as Partial<IntroEditState>) });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Single rock-solid native Canvas 2D animation loop (starts immediately on mount!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setRenderError("Canvas 2D context is unavailable in this browser.");
      return;
    }

    startRef.current = 0;
    let rafId = 0;
    let alive = true;
    let reportedError = false;

    const sanitize = (raw: IntroEditState): IntroEditState => ({
      ...raw,
      title: typeof raw.title === "string" ? raw.title : DRIX_INTRO_META[0].title,
      kicker: typeof raw.kicker === "string" ? raw.kicker : "",
      tagline: typeof raw.tagline === "string" ? raw.tagline : "",
      titleScale: Number.isFinite(raw.titleScale) && raw.titleScale >= 0.4 ? Math.min(2, raw.titleScale) : 1,
      titleOffsetX: Number.isFinite(raw.titleOffsetX) ? raw.titleOffsetX : 0,
      titleOffsetY: Number.isFinite(raw.titleOffsetY) ? raw.titleOffsetY : 0,
      duration: Number.isFinite(raw.duration) && raw.duration >= 2 ? Math.min(20, raw.duration) : 4,
      speed: Number.isFinite(raw.speed) && raw.speed > 0 ? Math.min(2.5, raw.speed) : 1
    });

    const tick = (now: number) => {
      if (!alive) return;
      try {
        if (startRef.current === 0) {
          // Offset slightly so the hero artwork is visible immediately on frame 1 instead of a black curtain
          startRef.current = now - 1400;
        }
        const cfg = sanitize(editRef.current);
        const dur = cfg.duration;
        const elapsed = Math.max(0, ((now - startRef.current) / 1000) * cfg.speed);
        const t =
          scrubRef.current !== null
            ? Math.max(0, Math.min(dur, scrubRef.current))
            : pausedRef.current
            ? lastTimeRef.current
            : elapsed % dur;
        lastTimeRef.current = t;
        renderDrixIntroFrame(ctx, activeRef.current, Math.max(0, t), cfg);
        if (reportedError) {
          reportedError = false;
          setRenderError(null);
        }
      } catch (err) {
        if (!reportedError) {
          reportedError = true;
          setRenderError(err instanceof Error ? err.message : "Could not draw intro frame.");
        }
      } finally {
        if (alive) rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, []);

  function choose(index: number) {
    setActive(index);
    setScrubTime(null);
    setPaused(false);
    startRef.current = performance.now();
    let next = defaultEditFor(index);
    try {
      const raw = localStorage.getItem(storageKeyFor(index));
      if (raw) {
        next = { ...next, ...(JSON.parse(raw) as Partial<IntroEditState>) };
      }
    } catch {
      // ignore
    }
    setEdit(next);
    setFeedback(`Loaded “${DRIX_INTRO_META[index].name}” intro${savedIndices.includes(index) ? " (saved edits restored)" : ""}.`);
  }

  function updateField<K extends keyof IntroEditState>(key: K, value: IntroEditState[K]) {
    setEdit(prev => ({ ...prev, [key]: value }));
  }

  function handleReplay() {
    setScrubTime(null);
    setPaused(false);
    startRef.current = performance.now();
  }

  function handleSave() {
    try {
      localStorage.setItem(storageKeyFor(active), JSON.stringify(edit));
      setSavedIndices(prev => (prev.includes(active) ? prev : [...prev, active]));
      setSaveBadge("saved");
      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setFeedback(`Saved “${DRIX_INTRO_META[active].name}” intro edits at ${time}.`);
      setTimeout(() => setSaveBadge("idle"), 2200);
    } catch {
      setFeedback("Could not save intro edits (browser storage blocked or full).");
    }
  }

  function handleReset() {
    try {
      localStorage.removeItem(storageKeyFor(active));
      setSavedIndices(prev => prev.filter(i => i !== active));
    } catch {
      // ignore
    }
    setEdit(defaultEditFor(active));
    handleReplay();
    setFeedback(`Restored original “${DRIX_INTRO_META[active].name}” intro design.`);
  }

  function handleExportPngFrame() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${String(active + 1).padStart(2, "0")}-${DRIX_INTRO_META[active].name.toLowerCase()}-frame.png`;
    a.click();
    setFeedback("Saved current 1920 × 1080 PNG frame.");
  }

  function handleSendToLive() {
    const canvas = canvasRef.current;
    const dataUrl = canvas ? canvas.toDataURL("image/png") : undefined;
    pushExactOverlayToLiveStudio(
      {
        id: `drix-intro-${active}`,
        name: `${DRIX_INTRO_META[active].name} Intro — ${edit.title}`,
        dataUrl,
        introScene: {
          index: active,
          config: {
            title: edit.title,
            kicker: edit.kicker,
            tagline: edit.tagline,
            titleFont: edit.titleFont,
            titleColor: edit.titleColor,
            titleScale: edit.titleScale,
            titleOffsetX: edit.titleOffsetX,
            titleOffsetY: edit.titleOffsetY,
            duration: edit.duration,
            showCurtain: edit.showCurtain,
            accentTint: edit.accentTint
          },
          speed: edit.speed
        },
        width: 1920,
        height: 1080,
        transparent: false
      },
      { onNavigate: () => router.push("/live?graphics=1") }
    );
    setFeedback(`Sent live animated “${DRIX_INTRO_META[active].name} Intro” to Live Studio.`);
  }

  // Play optional Web Audio soundtrack matching the active 10s intro style
  useEffect(() => {
    soundCtrlRef.current?.stop();
    soundCtrlRef.current = null;
    const preset = DRIX_INTRO_META[active]?.sound;
    if (!soundEnabled || paused || !preset) return;
    soundCtrlRef.current = startIntroSoundtrack(preset);
    return () => {
      soundCtrlRef.current?.stop();
      soundCtrlRef.current = null;
    };
  }, [active, soundEnabled, paused]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DRIX_INTRO_META.filter(item => {
      if (packFilter !== "all" && (item.pack ?? "classic") !== packFilter) return false;
      return !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [query, packFilter]);

  async function exportSilentVideo() {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      setFeedback("Video export is unavailable in this browser. Try the desktop app or Chromium.");
      return;
    }
    setExporting(true);
    const meta = DRIX_INTRO_META[active];
    const includeAudio = Boolean(meta.sound && soundEnabled);
    const durMs = Math.max(2000, edit.duration * 1000);
    setFeedback(`Rendering 1920 × 1080 · 30 FPS · ${edit.duration}s · ${includeAudio ? "with soundtrack" : "silent"}…`);
    handleReplay();
    let audioCtx: AudioContext | null = null;
    try {
      const stream = canvas.captureStream(30);
      if (includeAudio && meta.sound) {
        try {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtx = new AC();
          const buf = synthesizeIntroBuffer(audioCtx, meta.sound);
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const dest = audioCtx.createMediaStreamDestination();
          src.connect(dest);
          src.start();
          dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
        } catch {
          // continue video-only if audio track fails
        }
      }
      const mime = [
        includeAudio ? "video/webm;codecs=vp9,opus" : "video/mp4",
        includeAudio ? "video/webm;codecs=vp8,opus" : "video/webm;codecs=vp9",
        "video/webm"
      ].find(v => MediaRecorder.isTypeSupported(v)) || "";
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 12_000_000 } : { videoBitsPerSecond: 12_000_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      const stopped = new Promise<void>(resolve => { recorder.onstop = () => resolve(); });
      recorder.start(100);
      await new Promise(resolve => window.setTimeout(resolve, durMs));
      recorder.stop();
      await stopped;
      stream.getTracks().forEach(track => track.stop());
      const type = mime || "video/webm";
      const blob = new Blob(chunks, { type });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${String(active + 1).padStart(2, "0")}-${meta.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-intro.${type.includes("mp4") ? "mp4" : "webm"}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setFeedback(`Exported ${type.includes("mp4") ? "MP4" : "WebM"} · ${edit.duration}s · ${includeAudio ? "with audio" : "silent"} · 1920 × 1080.`);
    } catch {
      setFeedback("The browser could not complete this export. Try the desktop app or a Chromium-based browser.");
    } finally {
      if (audioCtx) void audioCtx.close().catch(() => {});
      setExporting(false);
    }
  }

  const cssFilter =
    edit.brightness === 100 && edit.contrast === 100
      ? undefined
      : `brightness(${edit.brightness}%) contrast(${edit.contrast}%)`;

  return (
    <div className="flex h-[calc(100vh-118px)] min-h-[620px] flex-col gap-2 overflow-hidden text-[#f5f5f7]">
      {/* Matching Compact Top Bar */}
      <div className="glass-panel flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-semibold text-white">
            {String(active + 1).padStart(2, "0")} · {DRIX_INTRO_META[active].name} Intro
          </span>
          <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#a1a1aa]">
            1920 × 1080 · 30 FPS · {edit.duration}s · {DRIX_INTRO_META[active]?.sound ? (soundEnabled ? "Sound ON" : "Sound Ready") : "Silent"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {DRIX_INTRO_META[active]?.sound && (
            <button
              type="button"
              onClick={() => setSoundEnabled(v => !v)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition cursor-pointer ${
                soundEnabled
                  ? "border-[#30d158]/50 bg-[#30d158]/20 text-[#30d158]"
                  : "border-white/[0.1] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.1]"
              }`}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundEnabled ? "Sound ON" : "Sound OFF"}
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition cursor-pointer ${
              saveBadge === "saved"
                ? "border-[#30d158]/50 bg-[#30d158]/20 text-[#30d158]"
                : "border-white/[0.1] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.1]"
            }`}
          >
            {saveBadge === "saved" ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {saveBadge === "saved" ? "Saved" : "Save"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 text-[11px] font-medium text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleExportPngFrame}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5" /> Frame
          </button>
          <button
            type="button"
            onClick={handleSendToLive}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#ff3746]/45 bg-[#d11a2a]/20 px-2.5 text-[11px] font-semibold text-white hover:bg-[#d11a2a]/35 cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5 text-[#ff3746]" /> Send to Live
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void exportSilentVideo()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[11px] font-semibold text-white hover:bg-[#ff3746] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> {exporting ? "Rendering…" : "Export Video"}
          </button>
        </div>
      </div>

      {/* Exact Same 3-Column Canva Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-hidden lg:grid-cols-[276px_minmax(0,1fr)_292px]">
        {/* Left: Intro Library */}
        <aside className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <div className="border-b border-white/[0.08] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search 30 intros…"
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/35 pl-8 pr-2.5 text-xs text-[#f5f5f7] placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {([
                ["all", "All (30)"],
                ["multi-act", "4-Act 10s"],
                ["styled-fx", "FX 10s"],
                ["classic", "Classic"]
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPackFilter(key)}
                  className={`rounded-md px-2 py-1 text-[10px] font-medium cursor-pointer ${
                    packFilter === key ? "bg-white/[0.14] text-white" : "text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {filtered.map(item => (
              <button
                key={item.name}
                type="button"
                onClick={() => choose(item.index)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  active === item.index
                    ? "border-[#ff3746]/55 bg-[#d11a2a]/14 text-white"
                    : "border-white/[0.08] bg-white/[0.025] text-[#c4c4ca] hover:border-white/[0.18] hover:text-white"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 truncate text-[12px] font-semibold">
                    <span>{item.name}</span>
                    {savedIndices.includes(item.index) && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" title="Has saved edits" />
                    )}
                  </div>
                  <div className="truncate text-[10px] text-[#888891]">{item.category}</div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#71717a]">
                  {String(item.index + 1).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Center: Direct Native Canvas Stage + Live Scrubber */}
        <main className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-2 text-[11px]">
            <span className="font-medium text-[#f5f5f7]">Live 16:9 Motion Canvas</span>
            <span className="font-mono text-[10px] text-[#71717a]">
              {paused ? "Paused" : `Playing · ${edit.speed}×`} · {edit.duration}.0s
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-[rgba(6,6,9,0.52)] p-4">
            <div className="relative aspect-video w-full max-w-[920px] overflow-hidden rounded-lg border border-white/[0.12] bg-[#080808] shadow-2xl">
              <canvas
                ref={canvasRef}
                width={INTRO_W}
                height={INTRO_H}
                style={{ filter: cssFilter }}
                className="block h-full w-full"
              />
            </div>
            {renderError && (
              <div role="alert" className="mt-2 rounded-lg border border-[#ff453a]/40 bg-[#ff453a]/10 px-3 py-1.5 text-[11px] text-[#ff453a]">
                Canvas render error: {renderError}
              </div>
            )}
          </div>

          {/* Transport & Scrubber Bar */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/[0.08] bg-white/[0.02] px-4 py-2">
            <button
              type="button"
              onClick={() => {
                const next = !paused;
                setPaused(next);
                if (!next) setScrubTime(null);
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.12] bg-white/[0.06] text-white hover:bg-white/[0.12] cursor-pointer"
              title={paused ? "Play" : "Pause"}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.04] px-2 text-[10px] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Replay
            </button>
            <input
              type="range"
              min={0}
              max={edit.duration}
              step={0.05}
              value={scrubTime ?? 1.8}
              onChange={e => {
                const t = Number(e.target.value);
                setPaused(true);
                setScrubTime(t);
              }}
              aria-label="Timeline scrubber"
              className="h-1.5 min-w-[120px] flex-1 accent-[#ff3746] cursor-pointer"
            />
            <span className="w-12 text-right font-mono text-[10px] text-[#a1a1aa]">
              {(scrubTime ?? 0).toFixed(1)}s
            </span>
          </div>

          <div aria-live="polite" className="shrink-0 border-t border-white/[0.06] px-4 py-1 text-[10.5px] text-[#71717a]">
            {feedback}
          </div>
        </main>

        {/* Right: Full Intro Properties Inspector */}
        <aside className="glass-panel flex h-full min-h-0 flex-col space-y-4 overflow-y-auto rounded-xl p-3.5">
          <div className="space-y-2.5 border-b border-white/[0.08] pb-4">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#ff3746]">
              Text Layers
            </div>
            <label className="block space-y-1 text-[10.5px] text-[#a1a1aa]">
              <span>Top Kicker / Badge</span>
              <input
                value={edit.kicker}
                maxLength={60}
                onChange={e => updateField("kicker", e.target.value)}
                className="h-8 w-full rounded-lg border border-white/[0.1] bg-black/40 px-2.5 text-xs text-white outline-none focus:border-[#ff3746]/55"
              />
            </label>
            <label className="block space-y-1 text-[10.5px] text-[#a1a1aa]">
              <span>Main Title</span>
              <input
                value={edit.title}
                maxLength={60}
                onChange={e => updateField("title", e.target.value)}
                className="h-9 w-full rounded-lg border border-white/[0.1] bg-black/40 px-2.5 text-sm font-semibold text-white outline-none focus:border-[#ff3746]/55"
              />
            </label>
            <label className="block space-y-1 text-[10.5px] text-[#a1a1aa]">
              <span>Tagline / Subtitle</span>
              <input
                value={edit.tagline}
                maxLength={90}
                onChange={e => updateField("tagline", e.target.value)}
                className="h-8 w-full rounded-lg border border-white/[0.1] bg-black/40 px-2.5 text-xs text-white outline-none focus:border-[#ff3746]/55"
              />
            </label>
          </div>

          <div className="space-y-2.5 border-b border-white/[0.08] pb-4">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#71717a]">
              Title Typography &amp; Position
            </div>
            <select
              value={edit.titleFont}
              onChange={e => updateField("titleFont", e.target.value)}
              className="h-8 w-full rounded-lg border border-white/[0.1] bg-black/40 px-2 text-xs text-white outline-none focus:border-[#ff3746]/55"
            >
              {INTRO_FONTS.map(f => (
                <option key={f || "orig"} value={f}>
                  {f || "Original Designer Font"}
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between text-[11px] text-[#a1a1aa]">
              <span>Title Color</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateField("titleColor", "")}
                  className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[9.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
                >
                  Original
                </button>
                <input
                  type="color"
                  value={edit.titleColor || "#ffffff"}
                  onChange={e => updateField("titleColor", e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border border-white/[0.12] bg-transparent p-0"
                />
              </div>
            </div>
            <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
              <span>Scale ({Math.round(edit.titleScale * 100)}%)</span>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={edit.titleScale}
                onChange={e => updateField("titleScale", Number(e.target.value))}
                className="w-full accent-[#ff3746]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                <span>Offset X ({edit.titleOffsetX}px)</span>
                <input
                  type="range"
                  min={-400}
                  max={400}
                  step={10}
                  value={edit.titleOffsetX}
                  onChange={e => updateField("titleOffsetX", Number(e.target.value))}
                  className="w-full accent-[#ff3746]"
                />
              </label>
              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                <span>Offset Y ({edit.titleOffsetY}px)</span>
                <input
                  type="range"
                  min={-300}
                  max={300}
                  step={10}
                  value={edit.titleOffsetY}
                  onChange={e => updateField("titleOffsetY", Number(e.target.value))}
                  className="w-full accent-[#ff3746]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#71717a]">
              Timing &amp; Color Grade
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                <span>Duration</span>
                <select
                  value={edit.duration}
                  onChange={e => updateField("duration", Number(e.target.value))}
                  className="h-7 w-full rounded-md border border-white/[0.1] bg-black/40 px-2 font-mono text-[11px] text-white"
                >
                  {[4, 6, 8, 10, 12, 15].map(s => (
                    <option key={s} value={s}>{s}s</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                <span>Speed</span>
                <select
                  value={edit.speed}
                  onChange={e => updateField("speed", Number(e.target.value))}
                  className="h-7 w-full rounded-md border border-white/[0.1] bg-black/40 px-2 font-mono text-[11px] text-white"
                >
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map(v => (
                    <option key={v} value={v}>{v}×</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="flex items-center justify-between text-[11px] text-[#a1a1aa]">
              <span>Intro Curtain Wipe</span>
              <input
                type="checkbox"
                checked={edit.showCurtain}
                onChange={e => updateField("showCurtain", e.target.checked)}
                className="h-4 w-4 accent-[#ff3746] cursor-pointer"
              />
            </label>
            <div className="space-y-1">
              <span className="text-[10px] text-[#a1a1aa]">Color Grade Tint</span>
              <div className="grid grid-cols-3 gap-1">
                {TINT_PRESETS.map(p => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => updateField("accentTint", p.color)}
                    className={`rounded-md border px-1.5 py-1 text-[10px] cursor-pointer ${
                      edit.accentTint === p.color
                        ? "border-[#ff3746]/55 bg-[#d11a2a]/20 text-white"
                        : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                <span>Brightness ({edit.brightness}%)</span>
                <input
                  type="range"
                  min={60}
                  max={140}
                  value={edit.brightness}
                  onChange={e => updateField("brightness", Number(e.target.value))}
                  className="w-full accent-[#ff3746]"
                />
              </label>
              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                <span>Contrast ({edit.contrast}%)</span>
                <input
                  type="range"
                  min={60}
                  max={150}
                  value={edit.contrast}
                  onChange={e => updateField("contrast", Number(e.target.value))}
                  className="w-full accent-[#ff3746]"
                />
              </label>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
