"use client";

import { useMemo, useState } from "react";
import { ArrowDownToLine, Check, Copy, Grid3X3 } from "lucide-react";
import {
  BRAND_PATTERN_CATALOG,
  buildBrandPatternSvg,
  patternSvgToCssDataUri,
  type BrandPatternConfig,
  type BrandPatternKind
} from "@/lib/brand-artboards";
import { normalizeHex, slugifyBrandName, type BrandKit } from "@/lib/brand-engine";

type Props = {
  kit: BrandKit;
  onCopy: (value: string, label?: string) => void;
  copyState: string;
};

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BrandPatternStudio({ kit, onCopy, copyState }: Props) {
  const [kind, setKind] = useState<BrandPatternKind>("swiss-grid");
  const [fg, setFg] = useState(kit.identity.accentColor);
  const [bg, setBg] = useState(kit.identity.surfaceColor);
  const [cellSize, setCellSize] = useState(48);
  const [strokeWidth, setStrokeWidth] = useState(1.2);
  const [angleDeg, setAngleDeg] = useState(0);
  const [opacity, setOpacity] = useState(0.45);
  const [exporting, setExporting] = useState(false);

  const config: BrandPatternConfig = useMemo(
    () => ({
      kind,
      foregroundHex: normalizeHex(fg, kit.identity.accentColor),
      backgroundHex: normalizeHex(bg, kit.identity.surfaceColor),
      cellSize,
      strokeWidth,
      angleDeg,
      opacity
    }),
    [kind, fg, bg, cellSize, strokeWidth, angleDeg, opacity, kit.identity.accentColor, kit.identity.surfaceColor]
  );

  const previewSvg = useMemo(() => buildBrandPatternSvg(config, 960, 540), [config]);
  const tileSvg = useMemo(() => buildBrandPatternSvg(config, 160, 160), [config]);
  const exportSvg = useMemo(() => buildBrandPatternSvg(config, 1920, 1080), [config]);
  const cssUri = useMemo(() => `background-image: ${patternSvgToCssDataUri(config)};`, [config]);

  const previewUrl = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(previewSvg)}`, [previewSvg]);
  const tileUrl = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(tileSvg)}`, [tileSvg]);

  async function downloadPng() {
    setExporting(true);
    try {
      const svgBlob = new Blob([exportSvg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Pattern render failed"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1920, 1080);
        const pngBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
        if (pngBlob) downloadBlob(`${slugifyBrandName(kit.name)}-${kind}-1080p.png`, pngBlob);
      }
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 xl:grid-cols-[310px_minmax(0,1fr)]">
        {/* Controls Panel */}
        <section className="space-y-3 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-4">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f4f4f4]">
              <Grid3X3 className="h-3.5 w-3.5" /> Pattern Generator
            </h3>
            <span className="font-mono text-[9px] uppercase text-[#6e6e6e]">Vector SVG</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {BRAND_PATTERN_CATALOG.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setKind(item.id)}
                className={`rounded border px-2 py-1.5 text-left text-[10px] transition-colors ${
                  kind === item.id
                    ? "border-[#525252] bg-[#1e1e1e] font-medium text-[#f4f4f4]"
                    : "border-[#1d1d1d] bg-[#070707] text-[#8a8a8a] hover:text-[#f4f4f4]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 border-t border-[#1d1d1d] pt-3">
            <div className="text-[10px] text-[#8a8a8a]">Stroke colour (from kit)</div>
            <div className="flex flex-wrap gap-1.5">
              {kit.identity.palette.slice(0, 6).map((t, idx) => (
                <button
                  key={`${idx}-${t.hex}`}
                  type="button"
                  onClick={() => setFg(t.hex)}
                  className={`h-6 w-6 rounded border ${normalizeHex(fg) === normalizeHex(t.hex) ? "border-white" : "border-white/20"}`}
                  style={{ backgroundColor: t.hex }}
                  title={`Stroke: ${t.name} (${t.hex})`}
                />
              ))}
            </div>
            <div className="text-[10px] text-[#8a8a8a]">Surface colour</div>
            <div className="flex flex-wrap gap-1.5">
              {kit.identity.palette.slice(0, 6).map((t, idx) => (
                <button
                  key={`bg-${idx}-${t.hex}`}
                  type="button"
                  onClick={() => setBg(t.hex)}
                  className={`h-6 w-6 rounded border ${normalizeHex(bg) === normalizeHex(t.hex) ? "border-white" : "border-white/20"}`}
                  style={{ backgroundColor: t.hex }}
                  title={`Surface: ${t.name} (${t.hex})`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#1d1d1d] pt-3">
            <label className="block text-[10px] text-[#8a8a8a]">
              Cell scale · {cellSize}px
              <input type="range" min="18" max="140" value={cellSize} onChange={(e) => setCellSize(Number(e.target.value))} className="mt-1 w-full accent-[#ed1c2b]" />
            </label>
            <label className="block text-[10px] text-[#8a8a8a]">
              Stroke weight · {strokeWidth.toFixed(1)}px
              <input type="range" min="0.5" max="5" step="0.1" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="mt-1 w-full accent-[#ed1c2b]" />
            </label>
            <label className="block text-[10px] text-[#8a8a8a]">
              Rotation · {angleDeg}°
              <input type="range" min="0" max="180" step="5" value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="mt-1 w-full accent-[#ed1c2b]" />
            </label>
            <label className="block text-[10px] text-[#8a8a8a]">
              Opacity · {Math.round(opacity * 100)}%
              <input type="range" min="0.08" max="1" step="0.02" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="mt-1 w-full accent-[#ed1c2b]" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1.5 border-t border-[#1d1d1d] pt-3">
            <button
              type="button"
              onClick={() => onCopy(exportSvg, "SVG pattern")}
              className="inline-flex items-center justify-center gap-1 rounded border border-[#2d2d2d] bg-[#161616] py-1.5 text-[10px] text-[#f4f4f4] hover:border-[#525252]"
            >
              {copyState === exportSvg ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              Copy SVG
            </button>
            <button
              type="button"
              onClick={() => onCopy(cssUri, "CSS background URI")}
              className="inline-flex items-center justify-center gap-1 rounded border border-[#2d2d2d] bg-[#161616] py-1.5 text-[10px] text-[#f4f4f4] hover:border-[#525252]"
            >
              {copyState === cssUri ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              Copy CSS
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(`${slugifyBrandName(kit.name)}-${kind}.svg`, new Blob([exportSvg], { type: "image/svg+xml;charset=utf-8" }))}
              className="inline-flex items-center justify-center gap-1 rounded border border-[#2d2d2d] bg-[#070707] py-1.5 text-[10px] text-[#d4d4d4] hover:border-[#525252]"
            >
              <ArrowDownToLine className="h-3 w-3" /> .SVG
            </button>
            <button
              type="button"
              onClick={() => void downloadPng()}
              disabled={exporting}
              className="inline-flex items-center justify-center gap-1 rounded bg-[#c91522] py-1.5 text-[10px] font-medium text-white hover:bg-[#ed1c2b] disabled:opacity-40"
            >
              <ArrowDownToLine className="h-3 w-3" /> {exporting ? "…" : "1080p PNG"}
            </button>
          </div>
        </section>

        {/* Live Artboard Preview */}
        <section className="space-y-3 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[#f4f4f4]">Live Repeat Artboard</div>
              <div className="font-mono text-[10px] text-[#6e6e6e]">
                {BRAND_PATTERN_CATALOG.find((p) => p.id === kind)?.desc} · tileable 1920×1080 vector output
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 overflow-hidden rounded border border-[#2d2d2d]" title="Seamless repeat tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tileUrl} alt="Seamless tile preview" className="h-full w-full object-cover" />
              </div>
              <span className="font-mono text-[9px] uppercase text-[#6e6e6e]">Tile</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded border border-[#242424] bg-[#050505]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt={`${kind} brand pattern`} className="aspect-video w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div
                className="rounded border border-white/15 px-6 py-4 text-center backdrop-blur-sm"
                style={{ backgroundColor: `${normalizeHex(bg)}CC`, color: kit.identity.textColor }}
              >
                <div className="font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: fg }}>
                  GRAPHIC MOTIF · {kind.toUpperCase()}
                </div>
                <div className="mt-1 text-lg font-bold" style={{ fontFamily: `'${kit.identity.typography.heading}', Inter, sans-serif` }}>
                  {kit.name}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
