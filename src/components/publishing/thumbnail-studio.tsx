"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, Download, Upload } from "lucide-react";
import { validateThumbnailDataUrl } from "@/lib/publishing-engine";

type Props = {
  videoUrl: string | null;
  defaultHeadline: string;
  brandAccent?: string;
  activeThumbnail: string | null;
  onSelectThumbnail: (dataUrl: string) => void;
};

export function ThumbnailStudio({
  videoUrl,
  defaultHeadline,
  brandAccent = "#ed1c2b",
  activeThumbnail,
  onSelectThumbnail
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [baseImage, setBaseImage] = useState<string | null>(null);
  const [headline, setHeadline] = useState(defaultHeadline.slice(0, 42));
  const [badge, setBadge] = useState("NEW RELEASE");
  const [accent, setAccent] = useState(brandAccent);
  const [darken, setDarken] = useState(38);
  const [showOverlay, setShowOverlay] = useState(true);
  const [variations, setVariations] = useState<Array<{ id: string; url: string; label: string }>>([]);
  const [status, setStatus] = useState("Capture a frame from your export or upload an image.");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1280;
    const H = 720;
    ctx.fillStyle = "#0a0a0c";
    ctx.fillRect(0, 0, W, H);

    const drawOverlay = () => {
      if (darken > 0) {
        ctx.fillStyle = `rgba(0,0,0,${darken / 100})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (showOverlay) {
        const grad = ctx.createLinearGradient(0, 0, W * 0.65, 0);
        grad.addColorStop(0, "rgba(0,0,0,0.82)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, 14, H);

        if (badge.trim()) {
          ctx.fillStyle = accent;
          ctx.fillRect(64, 150, Math.min(340, Math.max(120, badge.length * 16 + 38)), 44);
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 20px Inter, sans-serif";
          ctx.textBaseline = "middle";
          ctx.fillText(badge.toUpperCase().slice(0, 20), 82, 173);
        }

        const words = (headline || defaultHeadline || "UNTITLED").toUpperCase().split(/\s+/);
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 84px Inter, sans-serif";
        ctx.textBaseline = "top";
        let line = "";
        let y = 230;
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > 760 && line) {
            ctx.fillText(line, 64, y);
            line = w;
            y += 96;
            if (y > 540) break;
          } else {
            line = test;
          }
        }
        if (line && y <= 540) ctx.fillText(line, 64, y);
      }
    };

    if (baseImage) {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.max(W / (img.naturalWidth || 1), H / (img.naturalHeight || 1));
        const dw = (img.naturalWidth || W) * ratio;
        const dh = (img.naturalHeight || H) * ratio;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        drawOverlay();
      };
      img.src = baseImage;
    } else {
      drawOverlay();
    }
  }, [baseImage, headline, badge, accent, darken, showOverlay, defaultHeadline]);

  function captureFromVideo() {
    const v = videoRef.current;
    if (!v || v.readyState < 2) {
      setStatus("Play or scrub the video preview first so a frame is loaded.");
      return;
    }
    const tmp = document.createElement("canvas");
    tmp.width = v.videoWidth || 1280;
    tmp.height = v.videoHeight || 720;
    const ctx = tmp.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, tmp.width, tmp.height);
    try {
      setBaseImage(tmp.toDataURL("image/jpeg", 0.9));
      setStatus("Captured frame from master export.");
    } catch {
      setStatus("Could not capture frame from this video URL.");
    }
  }

  function handleUpload(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBaseImage(reader.result);
        setStatus(`Loaded ${file.name}.`);
      }
    };
    reader.readAsDataURL(file);
  }

  function saveVariation() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const jpegUrl = canvas.toDataURL("image/jpeg", 0.88);
    const check = validateThumbnailDataUrl(jpegUrl, "youtube");
    if (!check.valid) {
      setStatus(check.errors[0]);
      return;
    }
    const next = { id: `thumb-${Date.now()}`, url: jpegUrl, label: `Option ${variations.length + 1}` };
    setVariations((prev) => [next, ...prev].slice(0, 6));
    onSelectThumbnail(jpegUrl);
    setStatus(`Saved ${next.label} (${Math.round(check.estimatedBytes / 1024)} KB · ready for upload).`);
  }

  function downloadCurrent() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/jpeg", 0.92);
    const a = document.createElement("a");
    a.href = url;
    a.download = "release-thumbnail-1280x720.jpg";
    a.click();
  }

  const ytCheck = activeThumbnail ? validateThumbnailDataUrl(activeThumbnail, "youtube") : null;

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-4">
        <div className="overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
          <div className="mb-2.5 flex items-center justify-between text-[12px] text-[#b3aab6]">
            <span className="font-medium text-[#fbf9fc]">16:9 Release Thumbnail Canvas (1280×720)</span>
            <span className="font-mono text-[10px] text-[#d8cedb]">
              {ytCheck?.valid ? `${Math.round(ytCheck.estimatedBytes / 1024)} KB · Validated` : "Not attached yet"}
            </span>
          </div>
          <canvas ref={canvasRef} width={1280} height={720} className="aspect-video w-full rounded-[14px] border border-white/[0.10] bg-black" />
        </div>

        {videoUrl && (
          <div className="rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#fbf9fc]">Frame Source</span>
              <button
                type="button"
                onClick={captureFromVideo}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.08] px-3 text-[11px] font-medium text-[#fbf9fc] hover:bg-white/[0.14] cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-[#ff5468]" /> Capture Current Frame
              </button>
            </div>
            <video ref={videoRef} src={videoUrl} controls crossOrigin="anonymous" className="max-h-[210px] w-full rounded-[14px] bg-black" />
          </div>
        )}

        {variations.length > 0 && (
          <div className="rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <div className="mb-2.5 text-[12px] font-semibold text-[#fbf9fc]">Saved Variations</div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {variations.map((v) => {
                const selected = activeThumbnail === v.url;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelectThumbnail(v.url)}
                    className={`overflow-hidden rounded-[14px] border text-left transition cursor-pointer ${
                      selected ? "border-[#ff5468]/70 ring-1 ring-[#ff5468]/40" : "border-white/[0.10] hover:border-white/[0.22]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.url} alt={v.label} className="aspect-video w-full object-cover" />
                    <div className="flex items-center justify-between bg-black/30 px-2.5 py-1.5 text-[10.5px] text-[#fbf9fc]">
                      <span>{v.label}</span>
                      {selected && <Check className="h-3 w-3 text-[#ff5468]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <aside className="space-y-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        <div className="text-[14px] font-semibold tracking-[-0.015em] text-[#fbf9fc]">Composition Controls</div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.07] text-[11.5px] font-medium text-[#fbf9fc] hover:bg-white/[0.13] cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" /> Upload Base Image
        </button>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />

        <label className="block text-[11px] font-medium text-[#b3aab6]">
          Headline text
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} className="mt-1 h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-xs text-white outline-none focus:border-[#ff5468]/60" />
        </label>
        <label className="block text-[11px] font-medium text-[#b3aab6]">
          Eyebrow badge
          <input value={badge} onChange={(e) => setBadge(e.target.value)} className="mt-1 h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-xs text-white outline-none focus:border-[#ff5468]/60" />
        </label>
        <label className="flex items-center justify-between text-[11px] font-medium text-[#b3aab6]">
          <span>Accent colour</span>
          <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-7 w-12 cursor-pointer border-0 bg-transparent" />
        </label>
        <label className="block text-[11px] font-medium text-[#b3aab6]">
          Backdrop shade · {darken}%
          <input type="range" min="0" max="80" value={darken} onChange={(e) => setDarken(Number(e.target.value))} className="mt-1 w-full accent-[#ff5468]" />
        </label>
        <label className="inline-flex items-center gap-2 text-[11.5px] text-[#fbf9fc] cursor-pointer">
          <input type="checkbox" checked={showOverlay} onChange={(e) => setShowOverlay(e.target.checked)} className="accent-[#ff5468]" />
          <span>Show text &amp; accent overlay</span>
        </label>

        <div className="space-y-2 border-t border-white/[0.09] pt-3">
          <button
            type="button"
            onClick={saveVariation}
            className="h-10 w-full rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_10px_24px_-6px_rgba(224,32,58,0.6)] transition hover:brightness-110 cursor-pointer"
          >
            Use Thumbnail &amp; Save Option
          </button>
          <button
            type="button"
            onClick={downloadCurrent}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] text-[11.5px] font-medium text-[#fbf9fc] hover:bg-white/[0.12] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Download 1280×720 JPG
          </button>
        </div>
        <p className="text-[10.5px] text-[#9a909e]">{status}</p>
      </aside>
    </div>
  );
}
