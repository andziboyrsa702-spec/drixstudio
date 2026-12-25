"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Search
} from "lucide-react";
import { pushExactOverlayToLiveStudio } from "@/lib/send-to-live-studio";

const INTRO_ITEMS = [
  { name: "Welcome", category: "Channel opener", title: "YOUR CHANNEL", kicker: "WELCOME TO", tagline: "NEW VIDEOS WEEKLY" },
  { name: "Church", category: "Worship & ministry", title: "Grace Church", kicker: "Welcome to", tagline: "COME AS YOU ARE" },
  { name: "News", category: "News broadcast", title: "DAILY NEWS", kicker: "● LIVE", tagline: "The stories that matter, every day" },
  { name: "Sports", category: "Sports highlights", title: "SPORTS ZONE", kicker: "WELCOME TO", tagline: "HIGHLIGHTS  /  ANALYSIS  /  ACTION" },
  { name: "Podcast", category: "Podcast opener", title: "The Podcast", kicker: "You are listening to", tagline: "REAL PEOPLE. REAL TALK." },
  { name: "Gaming", category: "Gaming channel", title: "GAME ARENA", kicker: "PLAYER ONE, WELCOME TO", tagline: "▶  PRESS START" },
  { name: "Music", category: "Music channel", title: "Music Lounge", kicker: "TUNE IN TO", tagline: "LIVE MIX • STUDIO SESSION" },
  { name: "Business", category: "Corporate opener", title: "Business Hub", kicker: "WELCOME TO", tagline: "Strategy  |  Money  |  Growth" },
  { name: "Travel", category: "Travel stories", title: "Travel Diaries", kicker: "COME EXPLORE", tagline: "NEW PLACES  •  NEW STORIES" },
  { name: "Education", category: "Learning channel", title: "Learning Lab", kicker: "Welcome to the", tagline: "Learn something new today" }
] as const;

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

type IntroEditState = {
  title: string;
  kicker: string;
  tagline: string;
  titleFont: string;
  titleColor: string;
  titleScale: number;
  titleOffsetX: number;
  titleOffsetY: number;
  duration: number;
  speed: number;
  showCurtain: boolean;
  accentTint: string;
  brightness: number;
  contrast: number;
};

function defaultEditFor(index: number): IntroEditState {
  const item = INTRO_ITEMS[index] ?? INTRO_ITEMS[0];
  return {
    title: item.title,
    kicker: item.kicker,
    tagline: item.tagline,
    titleFont: "",
    titleColor: "",
    titleScale: 1,
    titleOffsetX: 0,
    titleOffsetY: 0,
    duration: 4,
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
 * DrixStudio Animated Intro Editor — preserves 100% of all 10 original canvas animations
 * while providing full live editing (titles, kicker, tagline, font, color, scale, X/Y offset,
 * duration, speed, scrubber, tint/grade, per-intro Save, PNG frame, silent video & Send to Live).
 */
export function DrixIntroStudio() {
  const router = useRouter();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [active, setActive] = useState(0);
  const [edit, setEdit] = useState<IntroEditState>(() => defaultEditFor(0));
  const [savedIndices, setSavedIndices] = useState<number[]>([]);
  const [saveBadge, setSaveBadge] = useState<"idle" | "saved">("idle");
  const [query, setQuery] = useState("");
  const [paused, setPaused] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState("Edit title, kicker, tagline, typography, position, timing or grade — all 10 original animations stay 100% intact.");

  // Hydrate saved index list on mount
  useEffect(() => {
    try {
      const found: number[] = [];
      for (let i = 0; i < INTRO_ITEMS.length; i++) {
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

  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 800, h: 450 });

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const w = Math.min(r.width, (r.height * 16) / 9);
      const h = (w * 9) / 16;
      setFrameSize({ w: Math.max(240, Math.floor(w)), h: Math.max(135, Math.floor(h)) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pushToFrame = useCallback(
    (index: number, state: IntroEditState, opts?: { restart?: boolean; paused?: boolean; scrubTime?: number | null }) => {
      frameRef.current?.contentWindow?.postMessage(
        {
          type: "update",
          index,
          title: state.title,
          kicker: state.kicker,
          tagline: state.tagline,
          titleFont: state.titleFont,
          titleColor: state.titleColor,
          titleScale: state.titleScale,
          titleOffsetX: state.titleOffsetX,
          titleOffsetY: state.titleOffsetY,
          duration: state.duration,
          speed: state.speed,
          showCurtain: state.showCurtain,
          accentTint: state.accentTint,
          brightness: state.brightness,
          contrast: state.contrast,
          paused: opts?.paused ?? paused,
          scrubTime: opts?.scrubTime !== undefined ? opts.scrubTime : scrubTime,
          restart: Boolean(opts?.restart)
        },
        "*"
      );
    },
    [paused, scrubTime]
  );

  useEffect(() => {
    pushToFrame(active, edit);
  }, [active, edit, pushToFrame]);

  function choose(index: number) {
    setActive(index);
    setScrubTime(null);
    setPaused(false);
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
    pushToFrame(index, next, { restart: true, paused: false, scrubTime: null });
    setFeedback(`Loaded “${INTRO_ITEMS[index].name}” intro${savedIndices.includes(index) ? " (saved edits restored)" : ""}.`);
  }

  function updateField<K extends keyof IntroEditState>(key: K, value: IntroEditState[K]) {
    setEdit(prev => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    try {
      localStorage.setItem(storageKeyFor(active), JSON.stringify(edit));
      setSavedIndices(prev => (prev.includes(active) ? prev : [...prev, active]));
      setSaveBadge("saved");
      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setFeedback(`Saved “${INTRO_ITEMS[active].name}” intro edits at ${time}.`);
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
    const fresh = defaultEditFor(active);
    setEdit(fresh);
    setScrubTime(null);
    setPaused(false);
    pushToFrame(active, fresh, { restart: true, paused: false, scrubTime: null });
    setFeedback(`Restored original “${INTRO_ITEMS[active].name}” intro design.`);
  }

  function handleExportPngFrame() {
    const canvas = frameRef.current?.contentDocument?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) {
      setFeedback("Preview canvas not ready yet.");
      return;
    }
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${String(active + 1).padStart(2, "0")}-${INTRO_ITEMS[active].name.toLowerCase()}-frame.png`;
    a.click();
    setFeedback("Saved current 1920 × 1080 PNG frame.");
  }

  function handleSendToLive() {
    const canvas = frameRef.current?.contentDocument?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) {
      setFeedback("Preview canvas not ready yet.");
      return;
    }
    const dataUrl = canvas.toDataURL("image/png");
    pushExactOverlayToLiveStudio(
      {
        id: `drix-intro-${active}`,
        name: `${INTRO_ITEMS[active].name} Intro — ${edit.title}`,
        dataUrl,
        width: 1920,
        height: 1080,
        transparent: false
      },
      { onNavigate: () => router.push("/live?graphics=1") }
    );
    setFeedback(`Sent “${INTRO_ITEMS[active].name} Intro” frame to Live Studio.`);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTRO_ITEMS.map((item, index) => ({ ...item, index })).filter(
      item => !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [query]);

  async function exportSilentVideo() {
    const doc = frameRef.current?.contentDocument;
    const canvas = doc?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      setFeedback("Video export is unavailable in this browser. Preview remains available.");
      return;
    }
    setExporting(true);
    const durMs = Math.max(2000, edit.duration * 1000);
    setFeedback(`Rendering 1920 × 1080 · 30 FPS · ${edit.duration}s · silent…`);
    // Restart cleanly from 0s before recording
    setScrubTime(null);
    setPaused(false);
    pushToFrame(active, edit, { restart: true, paused: false, scrubTime: null });
    try {
      const stream = canvas.captureStream(30);
      const mime = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find(v => MediaRecorder.isTypeSupported(v)) || "";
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
      anchor.download = `${String(active + 1).padStart(2, "0")}-${INTRO_ITEMS[active].name.toLowerCase()}-intro.${type.includes("mp4") ? "mp4" : "webm"}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setFeedback(`Exported ${type.includes("mp4") ? "MP4" : "WebM"} · ${edit.duration}s · silent · 1920 × 1080 · 30 FPS.`);
    } catch {
      setFeedback("The browser could not complete this export. Try the desktop app or a Chromium-based browser.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-118px)] min-h-[620px] flex-col gap-2 overflow-hidden text-[#f5f5f7]">
      {/* Matching Compact Top Bar */}
      <div className="glass-panel flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-semibold text-white">
            {String(active + 1).padStart(2, "0")} · {INTRO_ITEMS[active].name} Intro
          </span>
          <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#a1a1aa]">
            1920 × 1080 · 30 FPS · {edit.duration}s · Silent
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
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
                placeholder="Search intros…"
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/35 pl-8 pr-2.5 text-xs text-[#f5f5f7] placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none"
              />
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

        {/* Center: Full-Height Stage + Live Timeline Scrubber */}
        <main className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-2 text-[11px]">
            <span className="font-medium text-[#f5f5f7]">Live 16:9 Motion Canvas</span>
            <span className="font-mono text-[10px] text-[#71717a]">
              {paused ? "Paused" : `Playing · ${edit.speed}×`} · {edit.duration}.0s
            </span>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[rgba(6,6,9,0.52)] p-4">
            <div ref={stageWrapRef} className="flex h-full w-full items-center justify-center overflow-hidden">
              <div
                className="relative shrink-0 overflow-hidden rounded-lg border border-white/[0.12] bg-black shadow-2xl"
                style={{ width: frameSize.w, height: frameSize.h }}
              >
                <iframe
                  ref={frameRef}
                  title="DrixStudio animated intro preview"
                  src="/drix-intros/index.html"
                  onLoad={() => pushToFrame(active, edit, { restart: true })}
                  className="block h-full w-full border-0 bg-black"
                  allow="autoplay"
                />
              </div>
            </div>
          </div>

          {/* Transport & Scrubber Bar */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/[0.08] bg-white/[0.02] px-4 py-2">
            <button
              type="button"
              onClick={() => {
                const next = !paused;
                setPaused(next);
                if (!next) setScrubTime(null);
                pushToFrame(active, edit, { paused: next, scrubTime: next ? scrubTime : null });
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.12] bg-white/[0.06] text-white hover:bg-white/[0.12] cursor-pointer"
              title={paused ? "Play" : "Pause"}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setScrubTime(null);
                setPaused(false);
                pushToFrame(active, edit, { restart: true, paused: false, scrubTime: null });
              }}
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
                pushToFrame(active, edit, { paused: true, scrubTime: t });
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
          {/* Copy & Text */}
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

          {/* Typography & Placement */}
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

          {/* Timing & Color Grade */}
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
