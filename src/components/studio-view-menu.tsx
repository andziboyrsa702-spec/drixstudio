"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Eye } from "lucide-react";
import type { CanvasBackdropMode, CanvasRenderEngineMode } from "@/components/live-graphic-canvas";

type Props = {
  backdrop: CanvasBackdropMode;
  onBackdropChange: (mode: CanvasBackdropMode) => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  safeGuides: boolean;
  onToggleSafeGuides: () => void;
  showSwissGrid: boolean;
  onToggleSwissGrid: () => void;
  autoSyncLive: boolean;
  onToggleAutoSyncLive: () => void;
  renderEngine: CanvasRenderEngineMode;
  onRenderEngineChange: (mode: CanvasRenderEngineMode) => void;
};

export function StudioViewMenu({
  backdrop,
  onBackdropChange,
  showRulers,
  onToggleRulers,
  safeGuides,
  onToggleSafeGuides,
  showSwissGrid,
  onToggleSwissGrid,
  autoSyncLive,
  onToggleAutoSyncLive,
  renderEngine,
  onRenderEngineChange
}: Props) {
  const [open, setOpen] = useState(false);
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`inline-flex h-6 items-center gap-1 rounded px-2 text-[10.5px] font-medium transition cursor-pointer ${
          open ? "bg-white/[0.06] text-white" : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
        }`}
        title="Canvas guides, rulers, backdrop & sync"
      >
        <Eye className="h-3 w-3" />
        <span>View</span>
      </button>

      {open && (
        <div className="absolute bottom-8 left-0 z-50 w-52 overflow-hidden rounded-xl border border-white/[0.14] bg-[rgba(20,20,26,0.78)] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_22px_54px_rgba(0,0,0,0.68)] backdrop-blur-2xl backdrop-saturate-[180%]">
          <div className="px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#71717a]">Overlays</div>
          {(
            [
              ["Rulers", showRulers, onToggleRulers],
              ["Safe Guides", safeGuides, onToggleSafeGuides],
              ["12-Column Grid", showSwissGrid, onToggleSwissGrid],
              ["Live Auto-Sync", autoSyncLive, onToggleAutoSyncLive]
            ] as const
          ).map(([label, checked, toggle]) => (
            <button
              key={label}
              type="button"
              onClick={toggle}
              className="flex w-full items-center justify-between rounded px-2 py-1.5 text-[11px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
            >
              <span>{label}</span>
              {checked && <Check className="h-3.5 w-3.5 text-[#ff453a]" />}
            </button>
          ))}

          <div className="my-1 border-t border-white/[0.08]" />
          <div className="px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#71717a]">Backdrop</div>
          <div className="grid grid-cols-2 gap-1 px-1 pb-1">
            {(
              [
                ["stage", "Stage"],
                ["alpha", "Alpha"],
                ["studio", "Studio"],
                ["dark", "Dark"]
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onBackdropChange(mode)}
                className={`rounded px-2 py-1 text-[10.5px] font-medium cursor-pointer ${
                  backdrop === mode ? "bg-white/[0.06] text-white" : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="my-1 border-t border-white/[0.08]" />
          <div className="px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#71717a]">Renderer</div>
          <div className="grid grid-cols-2 gap-1 px-1 pb-0.5">
            {(
              [
                ["auto", "Studio"],
                ["v2", "V2 Engine"]
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onRenderEngineChange(mode)}
                className={`rounded px-2 py-1 text-[10.5px] font-medium cursor-pointer ${
                  renderEngine === mode ? "bg-white/[0.06] text-white" : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
