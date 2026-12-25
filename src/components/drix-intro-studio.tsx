"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Play, RotateCcw, Search } from "lucide-react";

const INTRO_ITEMS = [
  { name: "Welcome", category: "Channel opener", title: "YOUR CHANNEL" },
  { name: "Church", category: "Worship & ministry", title: "Grace Church" },
  { name: "News", category: "News broadcast", title: "DAILY NEWS" },
  { name: "Sports", category: "Sports highlights", title: "SPORTS ZONE" },
  { name: "Podcast", category: "Podcast opener", title: "The Podcast" },
  { name: "Gaming", category: "Gaming channel", title: "GAME ARENA" },
  { name: "Music", category: "Music channel", title: "Music Lounge" },
  { name: "Business", category: "Corporate opener", title: "Business Hub" },
  { name: "Travel", category: "Travel stories", title: "Travel Diaries" },
  { name: "Education", category: "Learning channel", title: "Learning Lab" }
] as const;

/**
 * DrixStudio Animated Intro Studio — shares the exact same locked-height
 * 3-column Apple Liquid Glass Canva workspace as Graphics, Vector & Presentations.
 */
export function DrixIntroStudio() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [active, setActive] = useState(0);
  const [title, setTitle] = useState<string>(INTRO_ITEMS[0].title);
  const [query, setQuery] = useState("");
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState("Choose an intro, edit its title and preview the silent 1080p animation.");

  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "select", index: active, title }, "*");
  }, [active, title]);

  function choose(index: number) {
    setActive(index);
    setTitle(INTRO_ITEMS[index].title);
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
    setFeedback("Rendering 1920 × 1080 · 30 FPS · 4 seconds · silent…");
    try {
      const stream = canvas.captureStream(30);
      const mime = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find(v => MediaRecorder.isTypeSupported(v)) || "";
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 12_000_000 } : { videoBitsPerSecond: 12_000_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      const stopped = new Promise<void>(resolve => { recorder.onstop = () => resolve(); });
      recorder.start(100);
      await new Promise(resolve => window.setTimeout(resolve, 4000));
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
      setFeedback(`Exported ${type.includes("mp4") ? "MP4" : "WebM"} · silent · 1920 × 1080 · 30 FPS.`);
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
            1920 × 1080 · 30 FPS · 4s · Silent
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => frameRef.current?.contentWindow?.postMessage({ type: "select", index: active, title }, "*")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 text-[11px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Replay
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
                  <div className="truncate text-[12px] font-semibold">{item.name}</div>
                  <div className="truncate text-[10px] text-[#888891]">{item.category}</div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#71717a]">
                  {String(item.index + 1).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Center: Full-Height Preview Stage */}
        <main className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-2 text-[11px]">
            <span className="font-medium text-[#f5f5f7]">Live 16:9 Canvas Preview</span>
            <span className="font-mono text-[10px] text-[#71717a]">4.0s loop · Silent</span>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[rgba(6,6,9,0.52)] p-4">
            <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
              <iframe
                ref={frameRef}
                title="DrixStudio animated intro preview"
                src="/drix-intros/index.html"
                onLoad={() => frameRef.current?.contentWindow?.postMessage({ type: "select", index: active, title }, "*")}
                className="aspect-video max-h-full w-auto max-w-full rounded-lg border border-white/[0.12] bg-black shadow-2xl"
                allow="autoplay"
              />
            </div>
          </div>
          <div aria-live="polite" className="shrink-0 border-t border-white/[0.06] px-4 py-1 text-[10.5px] text-[#71717a]">
            {feedback}
          </div>
        </main>

        {/* Right: Intro Properties Inspector */}
        <aside className="glass-panel flex h-full min-h-0 flex-col space-y-4 overflow-y-auto rounded-xl p-3.5">
          <div className="space-y-2 border-b border-white/[0.08] pb-4">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#ff3746]">
              Selected · {INTRO_ITEMS[active].name}
            </div>
            <label className="block space-y-1.5 text-[11px] text-[#a1a1aa]">
              <span>Channel / Programme Title</span>
              <input
                value={title}
                maxLength={48}
                onChange={e => setTitle(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/[0.1] bg-black/40 px-2.5 text-sm text-white outline-none focus:border-[#ff3746]/55"
              />
            </label>
          </div>

          <div className="space-y-2 text-[11px]">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#71717a]">
              Export Spec
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 space-y-1.5 text-[#a1a1aa]">
              <div className="flex justify-between"><span>Resolution</span><span className="font-mono text-[#f5f5f7]">1920 × 1080</span></div>
              <div className="flex justify-between"><span>Frame Rate</span><span className="font-mono text-[#f5f5f7]">30 FPS</span></div>
              <div className="flex justify-between"><span>Duration</span><span className="font-mono text-[#f5f5f7]">4.0 sec</span></div>
              <div className="flex justify-between"><span>Audio</span><span className="font-mono text-[#f5f5f7]">Silent</span></div>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 text-[11px] leading-relaxed text-[#8d8d96]">
            <Play className="mr-1.5 inline h-3 w-3 text-[#a1a1aa]" />
            Edit the title live, replay to preview, and export directly to MP4 or WebM with zero bundled audio.
          </div>
        </aside>
      </div>
    </div>
  );
}
