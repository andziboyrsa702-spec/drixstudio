"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  DRIX_FONT_CATEGORIES,
  DRIX_FONTS,
  ensureDRIXFontLoaded,
  fontStackForDRIXFont,
  subscribeDRIXFonts,
  type DRIXFontCategory
} from "@/lib/drix-fonts-textures";

type DrixFontPickerProps = {
  value: string;
  onChange: (fontStack: string) => void;
  compact?: boolean;
};

export function DrixFontPicker({ value, onChange, compact = false }: DrixFontPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<"All" | DRIXFontCategory>("All");
  const [, setFontTick] = useState(0);

  const activeName = useMemo(() => {
    const first = (value || "Inter").split(",")[0].trim().replace(/^['"]|['"]$/g, "");
    return first || "Inter";
  }, [value]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DRIX_FONTS.filter(f => {
      if (cat !== "All" && f.category !== cat) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    });
  }, [search, cat]);

  // Ensure the active selected font is loaded immediately
  useEffect(() => {
    if (value) ensureDRIXFontLoaded(value);
  }, [value]);

  // Preload visible fonts when the picker opens or category/search changes so previews render consistently
  useEffect(() => {
    if (!open) return;
    const unsubscribe = subscribeDRIXFonts(() => setFontTick(t => t + 1));
    for (const font of filtered.slice(0, 32)) {
      ensureDRIXFontLoaded(fontStackForDRIXFont(font));
    }
    return unsubscribe;
  }, [open, filtered]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-left text-white hover:border-white/[0.11] cursor-pointer ${
          compact ? "h-7 text-[11px]" : "h-8 text-[11.5px]"
        }`}
      >
        <span className="truncate font-medium" style={{ fontFamily: value }}>
          {activeName}
        </span>
        <span className="flex shrink-0 items-center gap-1 tabular-nums text-[10px] text-[#a1a1aa]">
          <span>{DRIX_FONTS.length}</span>
          <ChevronDown className="h-3 w-3" />
        </span>
      </button>

      {open && (
        <div className="mt-1.5 space-y-2 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 shadow-2xl">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#71717a]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search DRIX Studio fonts…"
              className="h-7 w-full rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] pl-7 pr-2 text-[11px] text-white"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(["All", ...DRIX_FONT_CATEGORIES] as const).map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`rounded-[3px] px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                  cat === c ? "bg-[#d11a2a] text-white" : "bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                }`}
              >
                {c === "All" ? "All" : c.split(" ")[0]}
              </button>
            ))}
          </div>
          <div className="max-h-52 space-y-0.5 overflow-y-auto pr-1">
            {filtered.map(font => {
              const stack = fontStackForDRIXFont(font);
              const isSelected = activeName.toLowerCase() === font.name.toLowerCase();
              return (
                <button
                  key={font.id}
                  type="button"
                  onMouseEnter={() => ensureDRIXFontLoaded(stack)}
                  onClick={() => {
                    ensureDRIXFontLoaded(stack);
                    onChange(stack);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-left transition cursor-pointer ${
                    isSelected
                      ? "bg-[rgba(209,26,42,0.16)] text-white ring-1 ring-[#ff3746]/45"
                      : "text-[#f5f5f7] hover:bg-[rgba(8,8,12,0.68)] hover:text-white"
                  }`}
                >
                  <span className="truncate text-[13px]" style={{ fontFamily: stack }}>
                    {font.name}
                  </span>
                  <span className="ml-2 shrink-0 text-[10px] text-[#71717a]">
                    {font.offline ? "Studio" : font.category.split(" ")[0]}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-4 text-center text-[11px] text-[#71717a]">No matching font.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
