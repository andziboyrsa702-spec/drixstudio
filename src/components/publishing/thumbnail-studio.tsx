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
      <div className="space-y-3">
        <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[#a1a1aa]">
            <span>16:9 Release Thumbnail Canvas (1280×720)</span>
            <span className="font-mono text-[10px]">
              {ytCheck?.valid ? `${Math.round(ytCheck.estimatedBytes / 1024)} KB · Validated` : "Not attached yet"}
            </span>
          </div>
          <canvas ref={canvasRef} width={1280} height={720} className="aspect-video w-full rounded border border-white/[0.08] bg-black" />
        </div>

        {videoUrl && (
          <div className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#f5f5f7]">Frame Source</span>
              <button
                type="button"
                onClick={captureFromVideo}
                className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 text-[10.5px] text-[#f5f5f7] cursor-pointer"
              >
                <Camera className="h-3 w-3" /> Capture Current Frame
              </button>
            </div>
            <video ref={videoRef} src={videoUrl} controls crossOrigin="anonymous" className="max-h-[210px] w-full rounded bg-black" />
          </div>
        )}

        {variations.length > 0 && (
          <div className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="mb-2 text-[11px] font-medium text-[#f5f5f7]">Saved Variations</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {variations.map((v) => {
                const selected = activeThumbnail === v.url;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelectThumbnail(v.url)}
                    className={`overflow-hidden rounded border text-left cursor-pointer ${
                      selected ? "border-white/[0.16]" : "border-white/[0.08]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.url} alt={v.label} className="aspect-video w-full object-cover" />
                    <div className="flex items-center justify-between px-2 py-1 text-[10px] text-[#f5f5f7]">
                      <span>{v.label}</span>
                      {selected && <Check className="h-3 w-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <aside className="space-y-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="text-xs font-semibold text-[#f5f5f7]">Composition Controls</div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[11px] text-[#f5f5f7] cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" /> Upload Base Image
        </button>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />

        <label className="block text-[10px] text-[#a1a1aa]">
          Headline text
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-white outline-none" />
        </label>
        <label className="block text-[10px] text-[#a1a1aa]">
          Eyebrow badge
          <input value={badge} onChange={(e) => setBadge(e.target.value)} className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-white outline-none" />
        </label>
        <label className="flex items-center justify-between text-[10px] text-[#a1a1aa]">
          <span>Accent colour</span>
          <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-7 w-12 cursor-pointer border-0 bg-transparent" />
        </label>
        <label className="block text-[10px] text-[#a1a1aa]">
          Backdrop shade · {darken}%
          <input type="range" min="0" max="80" value={darken} onChange={(e) => setDarken(Number(e.target.value))} className="mt-1 w-full accent-[#d11a2a]" />
        </label>
        <label className="inline-flex items-center gap-2 text-[11px] text-[#f5f5f7] cursor-pointer">
          <input type="checkbox" checked={showOverlay} onChange={(e) => setShowOverlay(e.target.checked)} className="accent-[#d11a2a]" />
          <span>Show text &amp; accent overlay</span>
        </label>

        <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
          <button
            type="button"
            onClick={saveVariation}
            className="h-8 w-full rounded bg-[#d11a2a] text-[11px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
          >
            Use Thumbnail &amp; Save Option
          </button>
          <button
            type="button"
            onClick={downloadCurrent}
            className="inline-flex h-8 w-full items-center justify-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[11px] text-[#f5f5f7] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Download 1280×720 JPG
          </button>
        </div>
        <p className="text-[10px] text-[#71717a]">{status}</p>
      </aside>
    </div>
  );
}
