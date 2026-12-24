"use client";

import { useEffect, useState } from "react";
import { Cpu, Download, FileCode2, FileJson2 } from "lucide-react";
import { convertLiveTemplateToDocument, serializeDrixDocument } from "@/lib/engine/template-document";
import { exportDocumentToSvg } from "@/lib/engine/graphics-renderer";
import { detectRenderCapabilities, type EngineCapabilities } from "@/lib/engine/gpu-wasm-backends";
import { getDrixWasmKernel } from "@/lib/engine/wasm-pixel-ops";
import type { LiveGraphicAspectRatio, LiveGraphicTemplate } from "@/lib/live-graphic-template";

type Props = {
  design: LiveGraphicTemplate;
  onSelectAspectRatio: (ratio: LiveGraphicAspectRatio) => void;
  onStatus: (message: string) => void;
};

const RATIOS: Array<{ id: LiveGraphicAspectRatio; label: string }> = [
  { id: "16:9", label: "16:9" },
  { id: "9:16", label: "9:16" },
  { id: "4:5", label: "4:5" },
  { id: "1:1", label: "1:1" }
];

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

export function EngineCapabilitiesBar({ design, onSelectAspectRatio, onStatus }: Props) {
  const [caps, setCaps] = useState<EngineCapabilities | null>(null);
  const [wasmReady, setWasmReady] = useState<boolean | null>(null);
  const [ffmpegReady, setFfmpegReady] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    setCaps(detectRenderCapabilities());

    void getDrixWasmKernel().then(kernel => {
      if (active) setWasmReady(kernel.isWasm);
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
  }, []);

  const handleExportSvg = () => {
    const doc = convertLiveTemplateToDocument(design);
    const svg = exportDocumentToSvg(doc, 0.7);
    const safeName = design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-graphic";
    triggerDownload(svg, `${safeName}.svg`, "image/svg+xml;charset=utf-8");
    onStatus(`Exported vector SVG (${doc.dimensions.width}×${doc.dimensions.height}).`);
  };

  const handleExportDrixDoc = () => {
    const doc = convertLiveTemplateToDocument(design);
    const json = serializeDrixDocument(doc);
    const safeName = design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-graphic";
    triggerDownload(json, `${safeName}.drixdoc.json`, "application/json;charset=utf-8");
    onStatus(`Exported .drixdoc.json v2 template (${doc.layers.length} layers, constraints & keyframes).`);
  };

  const badges: Array<{ label: string; ok: boolean | null; hint: string }> = [
    { label: "WebGPU", ok: caps ? caps.webgpu : null, hint: caps?.webgpu ? "Hardware GPU compositor available" : "Fallback to WebGL2 / Canvas 2D" },
    { label: "WebGL2", ok: caps ? caps.webgl2 : null, hint: caps?.webgl2 ? "GLSL shader FX & 3D tilt ready" : "Not reported by current browser" },
    { label: "Canvas 2D", ok: caps ? caps.canvas2d : null, hint: "2D layered rendering active" },
    { label: "SVG", ok: caps ? caps.svg : null, hint: "Vector SVG 1.1 export ready" },
    { label: "WASM", ok: wasmReady, hint: wasmReady ? "Native WebAssembly pixel kernel active" : "JavaScript fallback active" },
    { label: "FFmpeg", ok: ffmpegReady, hint: ffmpegReady ? "Server H.264 MP4 & -14 LUFS encoder ready" : "Browser recording available" }
  ];

  const activeRatio: LiveGraphicAspectRatio = design.aspectRatio ?? "16:9";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1d1d1d] bg-[#0b0b0c] px-3 py-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#737373]">
          <Cpu className="h-3 w-3 text-[#a3a3a3]" />
          Engine
        </span>
        {badges.map(b => (
          <span
            key={b.label}
            title={b.hint}
            className="inline-flex items-center gap-1.5 rounded border border-[#232326] bg-[#131316] px-2 py-0.5 font-mono text-[10px] text-[#d4d4d8]"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                b.ok === true ? "bg-[#22c55e]" : b.ok === false ? "bg-[#52525b]" : "bg-[#eab308]"
              }`}
            />
            {b.label}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-0.5 rounded border border-[#232326] bg-[#121215] p-0.5">
          {RATIOS.map(r => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                onSelectAspectRatio(r.id);
                onStatus(`Switched layout ratio to ${r.label} variant.`);
              }}
              className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium transition cursor-pointer ${
                activeRatio === r.id
                  ? "bg-[#c91522] text-white"
                  : "text-[#9ca3af] hover:bg-[#1d1d22] hover:text-white"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportSvg}
          className="inline-flex h-7 items-center gap-1 rounded border border-[#2d2d32] bg-[#16161a] px-2.5 text-[11px] font-medium text-[#e4e4e7] hover:border-[#52525b] hover:text-white cursor-pointer"
        >
          <FileCode2 className="h-3 w-3" />
          SVG
        </button>

        <button
          type="button"
          onClick={handleExportDrixDoc}
          className="inline-flex h-7 items-center gap-1 rounded border border-[#2d2d32] bg-[#16161a] px-2.5 text-[11px] font-medium text-[#e4e4e7] hover:border-[#52525b] hover:text-white cursor-pointer"
        >
          <FileJson2 className="h-3 w-3" />
          .drixdoc
          <Download className="h-2.5 w-2.5 text-[#71717a]" />
        </button>
      </div>
    </div>
  );
}
