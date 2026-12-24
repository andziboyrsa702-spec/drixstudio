"use client";

import { useEffect, useState } from "react";
import { Cpu, Download, FileCode2, FileJson2, SlidersHorizontal } from "lucide-react";
import { serializeDrixDocument, type DrixTemplateDocument } from "@/lib/engine/template-document";
import { exportDocumentToSvg } from "@/lib/engine/graphics-renderer";
import {
  DEFAULT_SHADER_FX,
  detectRenderCapabilities,
  type EngineCapabilities,
  type RenderBackendId,
  type ShaderFxUniforms
} from "@/lib/engine/gpu-wasm-backends";
import { getDrixWasmKernel } from "@/lib/engine/wasm-pixel-ops";
import type { CanvasRenderEngineMode } from "@/components/live-graphic-canvas";
import type { LiveGraphicAspectRatio } from "@/lib/live-graphic-template";

type Props = {
  v2Document: DrixTemplateDocument;
  renderEngine: CanvasRenderEngineMode;
  onRenderEngineChange: (mode: CanvasRenderEngineMode) => void;
  activeBackend: RenderBackendId;
  fx: ShaderFxUniforms;
  onFxChange: (next: ShaderFxUniforms) => void;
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

export function EngineCapabilitiesBar({
  v2Document,
  renderEngine,
  onRenderEngineChange,
  activeBackend,
  fx,
  onFxChange,
  onSelectAspectRatio,
  onStatus
}: Props) {
  const [caps, setCaps] = useState<EngineCapabilities | null>(null);
  const [wasmReady, setWasmReady] = useState<boolean | null>(null);
  const [ffmpegReady, setFfmpegReady] = useState<boolean | null>(null);
  const [showFx, setShowFx] = useState(false);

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
    const svg = exportDocumentToSvg(v2Document, 0.7);
    const safeName = v2Document.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-graphic";
    triggerDownload(svg, `${safeName}.svg`, "image/svg+xml;charset=utf-8");
    onStatus(`Exported vector SVG from live v2 document (${v2Document.dimensions.width}×${v2Document.dimensions.height}).`);
  };

  const handleExportDrixDoc = () => {
    const json = serializeDrixDocument({
      ...v2Document,
      sourceMeta: { ...v2Document.sourceMeta, gpuFx: fx }
    });
    const safeName = v2Document.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-graphic";
    triggerDownload(json, `${safeName}.drixdoc.json`, "application/json;charset=utf-8");
    onStatus(`Exported editable .drixdoc.json v2 (${v2Document.layers.length} layers, constraints & GPU FX).`);
  };

  const badges: Array<{ label: string; ok: boolean | null; active?: boolean; hint: string }> = [
    { label: "WebGPU", ok: caps ? caps.webgpu : null, active: activeBackend === "webgpu", hint: caps?.webgpu ? "Hardware WebGPU compositor available" : "Fallback to WebGL2 / Canvas 2D" },
    { label: "WebGL2", ok: caps ? caps.webgl2 : null, active: activeBackend === "webgl2" || activeBackend === "webgl", hint: caps?.webgl2 ? "GLSL shader FX & 3D tilt ready" : "Not reported by current browser" },
    { label: "Canvas 2D", ok: caps ? caps.canvas2d : null, active: activeBackend === "canvas2d", hint: "2D layered rendering active" },
    { label: "SVG", ok: caps ? caps.svg : null, hint: "Vector SVG 1.1 export ready" },
    { label: "WASM", ok: wasmReady, hint: wasmReady ? "Native WebAssembly pixel kernel active" : "JavaScript fallback active" },
    { label: "FFmpeg", ok: ffmpegReady, hint: ffmpegReady ? "Server H.264 MP4 & -14 LUFS encoder ready" : "Browser recording available" }
  ];

  const activeRatio = (["16:9", "9:16", "4:5", "1:1"].includes(v2Document.dimensions.aspectRatio)
    ? v2Document.dimensions.aspectRatio
    : "16:9") as LiveGraphicAspectRatio;

  return (
    <div className="space-y-1.5 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
            <Cpu className="h-3 w-3 text-[#a1a1aa]" />
            v2 · {v2Document.layers.length}L
          </span>
          {badges.map(b => (
            <span
              key={b.label}
              title={b.hint}
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] ${
                b.active
                  ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-white"
                  : "border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  b.ok === true ? "bg-[#30d158]" : b.ok === false ? "bg-white/[0.11]" : "bg-[#ffd60a]"
                }`}
              />
              {b.label}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Renderer Switch: Auto (Broadcast Templates + GPU) vs Live v2 Document Renderer */}
          <div className="flex items-center gap-0.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5">
            {(
              [
                ["auto", "Studio"],
                ["v2", "V2 Render"]
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  onRenderEngineChange(mode);
                  onStatus(
                    mode === "v2"
                      ? "Rendering directly from editable v2 DrixTemplateDocument."
                      : "Switched to Studio renderer with broadcast archetype support."
                  );
                }}
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium transition cursor-pointer ${
                  renderEngine === mode
                    ? "bg-[rgba(18,18,24,0.58)] text-white"
                    : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowFx(v => !v)}
            className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[10.5px] font-medium cursor-pointer ${
              showFx
                ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-white"
                : "border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:border-white/[0.16]"
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            GPU FX
          </button>

          <div className="flex items-center gap-0.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5">
            {RATIOS.map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectAspectRatio(r.id);
                  onStatus(`Resized v2 document to ${r.label} using layer constraints.`);
                }}
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium transition cursor-pointer ${
                  activeRatio === r.id
                    ? "bg-[#d11a2a] text-white"
                    : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.16] hover:text-white cursor-pointer"
          >
            <FileCode2 className="h-3 w-3" />
            SVG
          </button>

          <button
            type="button"
            onClick={handleExportDrixDoc}
            className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.16] hover:text-white cursor-pointer"
          >
            <FileJson2 className="h-3 w-3" />
            .drixdoc
            <Download className="h-2.5 w-2.5 text-[#71717a]" />
          </button>
        </div>
      </div>

      {showFx && (
        <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.08] pt-2 pb-0.5">
          {(
            [
              ["exposure", "Exposure", 0.5, 1.8, 0.02],
              ["contrast", "Contrast", 0.6, 1.8, 0.02],
              ["saturation", "Saturation", 0, 2.0, 0.02],
              ["vignette", "Vignette", 0, 0.85, 0.02]
            ] as const
          ).map(([key, label, min, max, step]) => (
            <label key={key} className="flex items-center gap-2 font-mono text-[10px] text-[#a1a1aa]">
              <span className="w-16">{label}</span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={fx[key]}
                onChange={e => onFxChange({ ...fx, [key]: Number(e.target.value) })}
                className="h-1 w-24 accent-[#d11a2a] cursor-pointer"
              />
              <span className="w-9 text-right text-[#f5f5f7]">{fx[key].toFixed(2)}</span>
            </label>
          ))}
          <button
            type="button"
            onClick={() => onFxChange(DEFAULT_SHADER_FX)}
            className="ml-auto rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-0.5 font-mono text-[10px] text-[#f5f5f7] hover:text-white cursor-pointer"
          >
            Reset FX
          </button>
        </div>
      )}
    </div>
  );
}
