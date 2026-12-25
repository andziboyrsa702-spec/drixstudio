"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Play, RotateCcw } from "lucide-react";

const INTRO_NAMES = ["Welcome", "Church", "News", "Sports", "Podcast", "Gaming", "Music", "Business", "Travel", "Education"];
const TITLES = ["YOUR CHANNEL", "Grace Church", "DAILY NEWS", "SPORTS ZONE", "The Podcast", "GAME ARENA", "Music Lounge", "Business Hub", "Travel Diaries", "Learning Lab"];

export function DrixIntroStudio() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [active, setActive] = useState(0);
  const [title, setTitle] = useState(TITLES[0]);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState("Choose an intro, edit its title and preview the silent animation.");
  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "select", index: active, title }, "*");
  }, [active]);
  function choose(index: number) {
    setActive(index);
    setTitle(TITLES[index]);
    frameRef.current?.contentWindow?.postMessage({ type: "select", index, title: TITLES[index] }, "*");
  }
  function updateTitle(value: string) {
    setTitle(value);
    frameRef.current?.contentWindow?.postMessage({ type: "title", title: value }, "*");
  }
  async function exportSilentVideo() {
    const doc = frameRef.current?.contentDocument;
    const canvas = doc?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      setFeedback("Video export is unavailable in this browser. Preview remains available.");
      return;
    }
    setExporting(true);
    setFeedback("Rendering 1920 × 1080 · 30 FPS · 4 seconds · no audio…");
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
      anchor.download = `${String(active + 1).padStart(2, "0")}-${INTRO_NAMES[active].toLowerCase()}-intro.${type.includes("mp4") ? "mp4" : "webm"}`;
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
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="glass-panel min-w-0 space-y-3 rounded-xl p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><div className="text-sm font-semibold text-white">DrixStudio Intro Collection</div><p className="text-[11px] text-[#a1a1aa]">10 original motion designs · 16:9 · silent</p></div>
            <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-[#a1a1aa]">1920 × 1080 / 30 FPS</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-white/10 bg-black">
            <iframe ref={frameRef} title="DrixStudio animated intro preview" src="/drix-intros/index.html" className="block aspect-video w-full" allow="autoplay" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => frameRef.current?.contentWindow?.postMessage({ type: "select", index: active, title }, "*")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-medium text-white hover:bg-white/10"><RotateCcw className="h-3.5 w-3.5" /> Replay preview</button>
            <button type="button" disabled={exporting} onClick={() => void exportSilentVideo()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#d11a2a] px-3.5 text-xs font-semibold text-white hover:bg-[#ff3746] disabled:opacity-60"><Download className="h-3.5 w-3.5" /> {exporting ? "Rendering…" : "Export silent video"}</button>
          </div>
          <p aria-live="polite" className="rounded-lg border border-white/[0.08] bg-white/[0.035] px-3 py-2 text-[11px] text-[#a1a1aa]">{feedback}</p>
        </section>
        <aside className="glass-panel space-y-3 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Intro settings</div>
          <label className="block space-y-1 text-[11px] text-[#a1a1aa]">Channel / programme title<input value={title} maxLength={48} onChange={e => updateTitle(e.target.value)} className="h-9 w-full rounded border border-white/10 bg-black/40 px-2.5 text-sm text-white outline-none focus:border-[#d11a2a]" /></label>
          <div className="grid grid-cols-2 gap-2">
            {INTRO_NAMES.map((name, index) => <button key={name} type="button" onClick={() => choose(index)} className={`rounded-lg border px-2.5 py-3 text-left transition-colors ${active === index ? "border-[#d11a2a]/70 bg-[#d11a2a]/10 text-white" : "border-white/[0.08] bg-white/[0.025] text-[#c4c4ca] hover:border-white/20"}`}><span className="block font-mono text-[9px] text-[#888891]">{String(index + 1).padStart(2, "0")}</span><span className="mt-1 block text-[11px] font-semibold">{name}</span></button>)}
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.025] p-3 text-[10px] leading-relaxed text-[#8d8d96]"><Play className="mr-1 inline h-3 w-3" /> Silent exports only. No bundled music, licensed tracks or voice audio are added to the rendered intro.</div>
        </aside>
      </div>
    </div>
  );
}
