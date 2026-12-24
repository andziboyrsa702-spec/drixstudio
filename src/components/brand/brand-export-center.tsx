"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Check, Copy, FileCode2, FileJson, FileText, Printer, Radio } from "lucide-react";
import {
  exportBrandBroadcastConfigJson,
  exportBrandCssVariables,
  exportBrandHtmlSpecSheet,
  exportBrandScss,
  exportBrandTailwindV4Theme,
  exportBrandTypeScriptTokens,
  exportBrandW3cDtcgJson,
  slugifyBrandName,
  type BrandKit,
  type BrandLogoAsset
} from "@/lib/brand-engine";

type ExportFormatId = "css" | "tailwind" | "scss" | "dtcg" | "ts" | "broadcast" | "drix" | "html";

type Props = {
  kit: BrandKit;
  assets: BrandLogoAsset[];
  onCopy: (value: string, label?: string) => void;
  copyState: string;
  onSyncBridge: () => void;
};

const FORMAT_LIST: Array<{
  id: ExportFormatId;
  label: string;
  ext: string;
  mime: string;
  desc: string;
  kind: "code" | "json" | "doc";
}> = [
  { id: "css", label: "CSS Variables", ext: "brand-tokens.css", mime: "text/css", desc: "Custom properties with tonal ramp & type scale", kind: "code" },
  { id: "tailwind", label: "Tailwind v4 @theme", ext: "brand-theme.css", mime: "text/css", desc: "Direct @theme inline drop-in for Tailwind v4", kind: "code" },
  { id: "scss", label: "SCSS Variables", ext: "_brand-tokens.scss", mime: "text/x-scss", desc: "Sass variables plus palette & type maps", kind: "code" },
  { id: "dtcg", label: "W3C Design Tokens", ext: "brand.tokens.json", mime: "application/json", desc: "Standard DTCG JSON ($value / $type)", kind: "json" },
  { id: "ts", label: "TypeScript Module", ext: "brandTokens.ts", mime: "text/typescript", desc: "Strictly typed const token object", kind: "code" },
  { id: "broadcast", label: "Broadcast Config", ext: "broadcast-identity.json", mime: "application/json", desc: "Safe-zone, lower-third & watermark JSON", kind: "json" },
  { id: "drix", label: "DRIX Brand Package", ext: ".drixbrand.json", mime: "application/json", desc: "Full portable brand kit & asset manifest", kind: "json" },
  { id: "html", label: "HTML Brand Book", ext: "-brand-book.html", mime: "text/html", desc: "Self-contained printable specification sheet", kind: "doc" }
];

function triggerDownload(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BrandExportCenter({ kit, assets, onCopy, copyState, onSyncBridge }: Props) {
  const [format, setFormat] = useState<ExportFormatId>("css");

  const linkedAssets = useMemo(
    () =>
      assets
        .filter((a) => a.metadata?.brand_kit_id === kit.id || kit.identity.logoVariants.some((v) => v.assetId === a.id))
        .map((a) => ({ name: a.original_filename, mimeType: a.mime_type, project: a.projectName })),
    [assets, kit.id, kit.identity.logoVariants]
  );

  const outputs = useMemo<Record<ExportFormatId, string>>(() => {
    const slug = slugifyBrandName(kit.name);
    return {
      css: exportBrandCssVariables(kit),
      tailwind: exportBrandTailwindV4Theme(kit),
      scss: exportBrandScss(kit),
      dtcg: exportBrandW3cDtcgJson(kit),
      ts: exportBrandTypeScriptTokens(kit),
      broadcast: exportBrandBroadcastConfigJson(kit),
      drix: JSON.stringify(
        {
          format: "drix-brand-identity",
          schemaVersion: 2,
          exportedAt: new Date().toISOString(),
          slug,
          brand: kit,
          assets: linkedAssets
        },
        null,
        2
      ),
      html: exportBrandHtmlSpecSheet(kit, linkedAssets)
    };
  }, [kit, linkedAssets]);

  const activeMeta = FORMAT_LIST.find((f) => f.id === format) ?? FORMAT_LIST[0];
  const activeContent = outputs[format];
  const fileName =
    activeMeta.id === "drix" || activeMeta.id === "html"
      ? `${slugifyBrandName(kit.name)}${activeMeta.ext}`
      : activeMeta.ext;

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {FORMAT_LIST.map((item) => {
          const Icon = item.kind === "json" ? FileJson : item.kind === "doc" ? FileText : FileCode2;
          const active = item.id === format;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFormat(item.id)}
              className={`rounded-lg border p-3 text-left transition-colors ${
                active
                  ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)]"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] hover:border-white/[0.08]"
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className={`h-4 w-4 ${active ? "text-[#f5f5f7]" : "text-[#71717a]"}`} />
                <span className="font-mono text-[9px] uppercase text-[#71717a]">{item.ext.split(".").pop()}</span>
              </div>
              <div className="mt-2.5 text-xs font-semibold text-[#f5f5f7]">{item.label}</div>
              <p className="mt-0.5 text-[10px] leading-snug text-[#71717a]">{item.desc}</p>
            </button>
          );
        })}
      </div>

      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <div>
            <div className="text-xs font-semibold text-[#f5f5f7]">{activeMeta.label}</div>
            <div className="font-mono text-[10px] text-[#71717a]">{fileName} · {activeContent.length.toLocaleString()} bytes</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onCopy(activeContent, activeMeta.label)}
              className="inline-flex items-center gap-1.5 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5 text-[11px] text-[#f5f5f7] hover:border-white/[0.11]"
            >
              {copyState === activeContent ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copyState === activeContent ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(fileName, activeContent, activeMeta.mime)}
              className="inline-flex items-center gap-1.5 rounded bg-[#d11a2a] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#d11a2a]"
            >
              <ArrowDownToLine className="h-3 w-3" /> Download
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11px] text-[#f5f5f7] hover:border-white/[0.11]"
            >
              <Printer className="h-3 w-3" /> Print / PDF
            </button>
          </div>
        </div>

        {format === "html" ? (
          <div className="mt-3 overflow-hidden rounded border border-white/[0.08] bg-white">
            <iframe
              title={`${kit.name} brand book preview`}
              srcDoc={activeContent}
              sandbox=""
              className="h-[460px] w-full"
            />
          </div>
        ) : (
          <pre className="mt-3 max-h-[420px] overflow-auto rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3.5 font-mono text-[11px] leading-relaxed text-[#f5f5f7]">
            {activeContent}
          </pre>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex items-start gap-2.5">
          <Radio className="mt-0.5 h-4 w-4 text-[#a1a1aa]" />
          <div>
            <div className="text-xs font-semibold text-[#f5f5f7]">Cross-Studio Token Bridge</div>
            <p className="mt-0.5 text-[11px] text-[#71717a]">
              Mirrors this identity to <code className="font-mono text-[#a1a1aa]">drix_brand_kits_v1</code> for instant pickup in Graphics Designer and Live Studio.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSyncBridge}
            className="rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-3 py-1.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.11]"
          >
            Sync to studios
          </button>
          <Link href="/templates/graphics" className="rounded border border-white/[0.08] px-2.5 py-1.5 text-[11px] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white">
            Graphics Studio ↗
          </Link>
          <Link href="/live" className="rounded border border-white/[0.08] px-2.5 py-1.5 text-[11px] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white">
            Live Studio ↗
          </Link>
        </div>
      </section>
    </div>
  );
}
