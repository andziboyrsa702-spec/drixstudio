"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  CANVA_FONT_CATEGORIES,
  CANVA_FONTS,
  ensureCanvaFontLoaded,
  fontStackForCanvaFont,
  type CanvaFontCategory
} from "@/lib/canva-fonts-textures";

type CanvaFontPickerProps = {
  value: string;
  onChange: (fontStack: string) => void;
  compact?: boolean;
};

export function CanvaFontPicker({ value, onChange, compact = false }: CanvaFontPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<"All" | CanvaFontCategory>("All");

  const activeName = useMemo(() => {
    const first = (value || "Inter").split(",")[0].trim().replace(/^['"]|['"]$/g, "");
    return first || "Inter";
  }, [value]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CANVA_FONTS.filter(f => {
      if (cat !== "All" && f.category !== cat) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    });
  }, [search, cat]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded border border-[#303846] bg-[#0e1116] px-2.5 text-left text-white hover:border-[#4b566a] cursor-pointer ${
          compact ? "h-7 text-[11px]" : "h-8 text-[11.5px]"
        }`}
      >
        <span className="truncate font-medium" style={{ fontFamily: value }}>
          {activeName}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[9.5px] text-[#7c8698]">
          <span>112</span>
          <ChevronDown className="h-3 w-3" />
        </span>
      </button>

      {open && (
        <div className="mt-1.5 space-y-2 rounded-md border border-[#364052] bg-[#101319] p-2 shadow-2xl">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#6e7786]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search 112 Canva & Adobe fonts…"
              className="h-7 w-full rounded border border-[#2c3442] bg-[#0a0d12] pl-7 pr-2 text-[11px] text-white"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(["All", ...CANVA_FONT_CATEGORIES] as const).map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`rounded px-1.5 py-0.5 text-[9.5px] font-medium cursor-pointer ${
                  cat === c ? "bg-[#c91522] text-white" : "bg-[#1a1f29] text-[#98a3b3] hover:text-white"
                }`}
              >
                {c === "All" ? "All" : c.split(" ")[0]}
              </button>
            ))}
          </div>
          <div className="max-h-52 space-y-0.5 overflow-y-auto pr-1">
            {filtered.map(font => {
              const stack = fontStackForCanvaFont(font);
              const isSelected = activeName.toLowerCase() === font.name.toLowerCase();
              return (
                <button
                  key={font.id}
                  type="button"
                  onMouseEnter={() => ensureCanvaFontLoaded(stack)}
                  onClick={() => {
                    ensureCanvaFontLoaded(stack);
                    onChange(stack);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left transition cursor-pointer ${
                    isSelected
                      ? "bg-[#242c3c] text-white ring-1 ring-[#ed1c2b]"
                      : "text-[#d5dce8] hover:bg-[#1b202b] hover:text-white"
                  }`}
                >
                  <span className="truncate text-[13px]" style={{ fontFamily: stack }}>
                    {font.name}
                  </span>
                  <span className="ml-2 shrink-0 text-[9px] text-[#788394]">
                    {font.offline ? "LOCAL" : font.category.split(" ")[0]}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-4 text-center text-[10.5px] text-[#7c8594]">No matching font.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
