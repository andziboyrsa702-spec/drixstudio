"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, FileCode2, FileJson2, Image as ImageIcon, Video } from "lucide-react";
import { serializeDrixDocument, type DrixTemplateDocument } from "@/lib/engine/template-document";
import { exportDocumentToSvg } from "@/lib/engine/graphics-renderer";
import {
  detectRenderCapabilities,
  type EngineCapabilities,
  type RenderBackendId,
  type ShaderFxUniforms
} from "@/lib/engine/gpu-wasm-backends";
import { getDrixWasmKernel } from "@/lib/engine/wasm-pixel-ops";

type Props = {
  v2Document: DrixTemplateDocument;
  activeBackend: RenderBackendId;
  fx: ShaderFxUniforms;
  dimensionsLabel: string;
  recordingVideo: boolean;
  recordSecondsLeft: number;
  onExportRaster: (format: "png" | "jpeg") => void;
  onExportVideo: () => void;
  onExportLegacy: () => void;
  onStatus: (message: string) => void;
};

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function StudioExportMenu({
  v2Document,
  activeBackend,
  fx,
  dimensionsLabel,
  recordingVideo,
  recordSecondsLeft,
  onExportRaster,
  onExportVideo,
  onExportLegacy,
  onStatus
}: Props) {
  const [open, setOpen] = useState(false);
  const [caps, setCaps] = useState<EngineCapabilities | null>(null);
  const [wasmReady, setWasmReady] = useState<boolean | null>(null);
  const [ffmpegReady, setFfmpegReady] = useState<boolean | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  useEffect(() => {
    if (!open || caps) return;
    let active = true;
    setCaps(detectRenderCapabilities());
    void getDrixWasmKernel().then(k => {
      if (active) setWasmReady(k.isWasm);
    });
    const controller = new AbortController();
    void fetch("/api/engine/ffmpeg-export", { signal: controller.signal, cache: "no-store" })
      .then(res => (res.ok ? res.json() : null))
      .then((data: { available?: boolean } | null) => {
        if (active) setFfmpegReady(Boolean(data?.available));
      })
      .catch(() => {
        if (active) setFfmpegReady(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [open, caps]);

  const slug = v2Document.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-design";

  const handleSvg = () => {
    const svg = exportDocumentToSvg(v2Document, 0.7);
    triggerDownload(svg, `${slug}.svg`, "image/svg+xml;charset=utf-8");
    onStatus(`Exported vector SVG (${dimensionsLabel}).`);
    setOpen(false);
  };

  const handleV2 = () => {
    const json = serializeDrixDocument({
      ...v2Document,
      sourceMeta: { ...v2Document.sourceMeta, gpuFx: fx }
    });
    triggerDownload(json, `${slug}.drixdoc.json`, "application/json;charset=utf-8");
    onStatus(`Exported .drixdoc.json v2 (${v2Document.layers.length} layers).`);
    setOpen(false);
  };

  const engineDots: Array<{ label: string; ok: boolean | null }> = [
    { label: "WebGPU", ok: caps ? caps.webgpu : null },
    { label: "WebGL2", ok: caps ? caps.webgl2 : null },
    { label: "Canvas", ok: caps ? caps.canvas2d : null },
    { label: "SVG", ok: caps ? caps.svg : null },
    { label: "WASM", ok: wasmReady },
    { label: "FFmpeg", ok: ffmpegReady }
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="inline-flex h-7 items-center gap-1.5 rounded bg-[rgba(18,18,24,0.58)] px-2.5 text-[11.5px] font-medium text-[#f5f5f7] transition hover:bg-white/[0.06] cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 text-[#f5f5f7]" />
        <span>{recordingVideo ? `${recordSecondsLeft}s…` : "Export"}</span>
        <ChevronDown className="h-3 w-3 text-[#a1a1aa]" />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-50 w-64 overflow-hidden rounded-xl border border-white/[0.14] bg-[rgba(20,20,26,0.78)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_22px_54px_rgba(0,0,0,0.62)] backdrop-blur-2xl backdrop-saturate-[180%]">
          <div className="border-b border-white/[0.08] px-3 py-2">
            <div className="text-[11px] font-semibold text-[#f5f5f7]">Export Deliverable</div>
            <div className="font-mono text-[9.5px] text-[#71717a]">{dimensionsLabel} · {v2Document.layers.length} layers</div>
          </div>

          <div className="p-1.5 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onExportRaster("png");
                setOpen(false);
              }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[11.5px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
            >
              <span className="flex items-center gap-2"><ImageIcon className="h-3.5 w-3.5 text-[#a1a1aa]" /> PNG Image</span>
              <span className="font-mono text-[9.5px] text-[#71717a]">Lossless</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onExportRaster("jpeg");
                setOpen(false);
              }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[11.5px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
            >
              <span className="flex items-center gap-2"><ImageIcon className="h-3.5 w-3.5 text-[#a1a1aa]" /> JPG Image</span>
              <span className="font-mono text-[9.5px] text-[#71717a]">94%</span>
            </button>
            <button
              type="button"
              onClick={handleSvg}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[11.5px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
            >
              <span className="flex items-center gap-2"><FileCode2 className="h-3.5 w-3.5 text-[#a1a1aa]" /> Vector SVG</span>
              <span className="font-mono text-[9.5px] text-[#71717a]">SVG 1.1</span>
            </button>
            <button
              type="button"
              disabled={recordingVideo}
              onClick={() => {
                onExportVideo();
                setOpen(false);
              }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[11.5px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-50 cursor-pointer"
            >
              <span className="flex items-center gap-2"><Video className="h-3.5 w-3.5 text-[#ff453a]" /> Motion Video (5s)</span>
              <span className="font-mono text-[9.5px] text-[#71717a]">30 fps</span>
            </button>

            <div className="my-1 border-t border-white/[0.08]" />

            <button
              type="button"
              onClick={handleV2}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[11.5px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
            >
              <span className="flex items-center gap-2"><FileJson2 className="h-3.5 w-3.5 text-[#a1a1aa]" /> Template v2</span>
              <span className="font-mono text-[9.5px] text-[#71717a]">.drixdoc</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onExportLegacy();
                setOpen(false);
              }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[11.5px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2"><FileJson2 className="h-3.5 w-3.5 text-[#71717a]" /> Legacy Package</span>
              <span className="font-mono text-[9.5px] text-[#71717a]">v1</span>
            </button>
          </div>

          <div className="border-t border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-[#71717a]">
              <span>Engine Status</span>
              <span className="text-[#f5f5f7]">Active: {activeBackend}</span>
            </div>
            <div className="grid grid-cols-3 gap-x-2 gap-y-1 font-mono text-[9.5px] text-[#a1a1aa]">
              {engineDots.map(d => (
                <span key={d.label} className="inline-flex items-center gap-1">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      d.ok === true ? "bg-[#30d158]" : d.ok === false ? "bg-white/[0.11]" : "bg-[#ffd60a]"
                    }`}
                  />
                  {d.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
