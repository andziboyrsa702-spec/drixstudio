"use client";

import { useMemo, useState } from "react";
import { icons, Search, Shapes, Type, Image as ImageIcon, Radio, Plus, Layers3, AlignCenter, Circle } from "lucide-react";
import type { LiveGraphicCustomLayerKind } from "@/lib/live-graphic-template";

type ElementCategory = "All" | "Arrows" | "Media" | "Business" | "People" | "Nature" | "Tech" | "Shapes" | "Education" | "UI";

const CATEGORY_KEYWORDS: Record<Exclude<ElementCategory, "All">, RegExp> = {
  Arrows: /arrow|chevron|corner|move|trending|undo|redo|repeat|shuffle|rotate|refresh|external|download|upload|send|reply/i,
  Media: /video|film|camera|mic|music|radio|tv|disc|play|pause|volume|speaker|headphone|image|photo|podcast|clapper|record|broadcast|signal|aperture/i,
  Business: /briefcase|building|chart|bar|line|pie|dollar|euro|credit|wallet|receipt|percent|target|award|trophy|badge|crown|gem|handshake|store|shopping|bank|coin|scale/i,
  People: /user|users|person|smile|heart|hand|thumbs|accessibility|baby|ghost|skull|eye|ear|brain|activity|stethoscope|pill|footprints/i,
  Nature: /sun|moon|cloud|rain|snow|wind|zap|flame|droplet|tree|leaf|flower|sprout|mountain|waves|globe|compass|map|anchor|feather|bird|fish|paw/i,
  Tech: /cpu|server|database|code|terminal|wifi|bluetooth|usb|battery|monitor|laptop|smartphone|tablet|watch|keyboard|mouse|router|shield|lock|key|qr|barcode|scan|bug|wrench|settings|cog|layers/i,
  Shapes: /circle|square|triangle|hexagon|octagon|pentagon|diamond|star|box|cube|frame|grid|layout|spark|minus|plus|x|slash|dot|disc|pill|bookmark|tag|flag|shield/i,
  Education: /book|graduation|school|pen|pencil|ruler|eraser|highlighter|library|notebook|glasses|microscope|flask|atom|calculator|calendar|clock|timer|alarm|hourglass|file|folder/i,
  UI: /check|info|alert|help|bell|mail|message|chat|phone|home|search|filter|sliders|menu|more|hash|at|link|paperclip|trash|copy|clipboard|edit|pin|maximize|minimize|zoom/i
};

const ALL_ICON_NAMES = Object.keys(icons)
  .filter(k => /^[A-Z]/.test(k) && !k.endsWith("Icon") && k !== "Icon")
  .sort();

const FORMAT_LABEL = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/(\d+)/g, " $1")
    .trim();

/**
 * Serializes the already-rendered SVG element directly from the DOM button into a crisp
 * 512×512 transparent PNG data URL — ZERO react-dom/server import (100% Turbopack-safe).
 */
async function rasterizeSvgElementToPng(svgEl: SVGSVGElement, color: string): Promise<string> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "512");
  clone.setAttribute("height", "512");
  clone.setAttribute("stroke", color);
  clone.setAttribute("stroke-width", "1.75");
  clone.removeAttribute("class");
  clone.removeAttribute("style");

  const svgMarkup = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const blobUrl = URL.createObjectURL(svgBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Icon rasterization failed"));
      el.src = blobUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(img, 0, 0, 512, 512);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

export function DesignElementsBrowser({
  accentColor,
  foregroundColor,
  onAddElement,
  onAddIconLayer
}: {
  accentColor: string;
  foregroundColor: string;
  onAddElement: (
    kind: LiveGraphicCustomLayerKind,
    options?: { imageSrc?: string; imageShape?: "rect" | "rounded" | "circle" | "arch"; name?: string }
  ) => void;
  onAddIconLayer: (pngDataUrl: string, name: string, color: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<ElementCategory>("All");
  const [iconColor, setIconColor] = useState(foregroundColor || "#ffffff");
  const [limit, setLimit] = useState(84);
  const [busyName, setBusyName] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_ICON_NAMES.filter(name => {
      if (cat !== "All" && !CATEGORY_KEYWORDS[cat].test(name)) return false;
      if (!q) return true;
      return name.toLowerCase().includes(q) || FORMAT_LABEL(name).toLowerCase().includes(q);
    });
  }, [query, cat]);

  const visibleIcons = filtered.slice(0, limit);

  async function handlePickIcon(name: string, buttonEl: HTMLButtonElement) {
    const svgEl = buttonEl.querySelector("svg");
    if (!svgEl) return;
    setBusyName(name);
    try {
      const png = await rasterizeSvgElementToPng(svgEl, iconColor);
      if (png) onAddIconLayer(png, FORMAT_LABEL(name), iconColor);
    } finally {
      setBusyName(null);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col space-y-2.5 overflow-y-auto pr-1">
      <div>
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold text-white">Elements &amp; Icons</span>
          <span className="font-mono text-[10px] text-[#a1a1aa]">{ALL_ICON_NAMES.length.toLocaleString()}</span>
        </div>
        <p className="mt-0.5 text-[10px] text-[#a1a1aa]">
          Frames, typography, shapes and {ALL_ICON_NAMES.length.toLocaleString()} crisp vector icons. Click any item to add to canvas.
        </p>
      </div>

      {/* Essential Frames & Building Blocks */}
      <div className="grid grid-cols-2 gap-1.5">
        {(
          [
            ["text", "Text Box", Type, undefined],
            ["image", "Photo Frame", ImageIcon, { imageShape: "rounded" as const, name: "Photo Frame" }],
            ["image", "Circle Frame", Circle, { imageShape: "circle" as const, name: "Circle Portrait" }],
            ["image", "Arch Frame", Shapes, { imageShape: "arch" as const, name: "Arch Photo Frame" }],
            ["live-badge", "LIVE Badge", Radio, undefined],
            ["pill", "Tag Pill", Plus, undefined],
            ["rect", "Card Box", Shapes, undefined],
            ["circle", "Circle Shape", Circle, undefined],
            ["accent-bar", "Accent Spine", Layers3, undefined],
            ["divider", "Hairline Rule", AlignCenter, undefined]
          ] as const
        ).map(([kind, label, Icon, opts]) => (
          <button
            key={label}
            type="button"
            onClick={() => onAddElement(kind, opts)}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2 py-1.5 text-left text-[10px] font-medium text-[#f5f5f7] transition-colors hover:border-white/[0.18] hover:bg-white/[0.08] cursor-pointer"
          >
            <Icon className="h-3.5 w-3.5 shrink-0 text-[#f5f5f7]" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Searchable 1,500+ Vector Icon Library */}
      <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
            Vector Icons ({filtered.length.toLocaleString()})
          </span>
          <label className="inline-flex items-center gap-1 text-[9.5px] text-[#a1a1aa]">
            <span>Color</span>
            <input
              type="color"
              value={iconColor}
              onChange={e => setIconColor(e.target.value)}
              className="h-5 w-6 cursor-pointer rounded border border-white/[0.11] bg-transparent p-0"
            />
          </label>
        </div>

        <div className="flex gap-1">
          {[foregroundColor || "#ffffff", accentColor || "#ed1c2b", "#111111", "#d4d4d8", "#1740b5", "#16a34a"].map(hex => (
            <button
              key={hex}
              type="button"
              onClick={() => setIconColor(hex)}
              title={`Set icon color to ${hex}`}
              className={`h-4 flex-1 rounded-[2px] border cursor-pointer ${iconColor.toLowerCase() === hex.toLowerCase() ? "border-white" : "border-white/[0.08]"}`}
              style={{ background: hex }}
            />
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#71717a]" />
          <input
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setLimit(84);
            }}
            placeholder={`Search ${ALL_ICON_NAMES.length.toLocaleString()} icons…`}
            className="h-7 w-full rounded-lg border border-white/[0.1] bg-white/[0.04] pl-7 pr-2 text-[11px] text-[#f5f5f7] placeholder:text-[#71717a] outline-none focus:border-[#ff3746]/50"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {(["All", "Arrows", "Media", "Business", "People", "Nature", "Tech", "Shapes", "Education", "UI"] as ElementCategory[]).map(c => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCat(c);
                setLimit(84);
              }}
              className={`rounded-md border px-1.5 py-0.5 text-[9px] font-medium transition-colors cursor-pointer ${
                cat === c ? "border-white/[0.2] bg-white/[0.14] text-[#f5f5f7]" : "border-transparent bg-white/[0.04] text-[#a1a1aa] hover:text-[#f5f5f7]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-1">
          {visibleIcons.map(name => {
            const IconComp = (icons as Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>>)[name];
            if (!IconComp) return null;
            return (
              <button
                key={name}
                type="button"
                disabled={busyName === name}
                onClick={e => void handlePickIcon(name, e.currentTarget)}
                title={FORMAT_LABEL(name)}
                className="flex h-10 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.035] text-[#f5f5f7] transition-colors hover:border-white/[0.2] hover:bg-white/[0.09] disabled:opacity-50 cursor-pointer"
              >
                <IconComp className="h-4 w-4" style={{ color: iconColor === "#111111" ? "#e5e5e5" : iconColor }} />
              </button>
            );
          })}
        </div>

        {visibleIcons.length < filtered.length && (
          <button
            type="button"
            onClick={() => setLimit(prev => prev + 120)}
            className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[10.5px] font-medium text-[#f5f5f7] hover:border-white/[0.16] hover:text-white cursor-pointer"
          >
            Load more ({(filtered.length - visibleIcons.length).toLocaleString()} remaining)
          </button>
        )}
      </div>
    </div>
  );
}
