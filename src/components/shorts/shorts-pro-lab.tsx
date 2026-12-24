"use client";

import {
  Download,
  Globe,
  Image as ImageIcon,
  Palette,
  Play,
  SlidersHorizontal,
  Trash2,
  Zap
} from "lucide-react";
import {
  SHORT_TRANSLATION_LANGUAGES,
  type AntiScrollBeat,
  type AntiScrollIntensity,
  type ShortsSeriesPreset
} from "@/lib/shorts-pro-engine";
import { formatDuration } from "@/lib/timecode";

export type HookVariant = {
  id: string;
  headline: string;
  sourceStart: number;
  sourceEnd: number;
  score: number;
  why: string;
};

export type TranslatedPack = {
  language: string;
  hook: string;
  captions: Array<{ id: string; start: number; end: number; speaker: string; text: string }>;
  hashtags: string[];
};

export type CoverPickResult = {
  imageDataUrl: string;
  headline: string;
  reason: string;
  timeSec: number;
};

export function ShortsProLabPanel({
  mode,
  hookScore,
  hookNotes,
  hookVariants,
  generatingHooks,
  onGenerateHooks,
  onPreviewTimestamp,
  onExportHookVariant,
  antiScroll,
  antiScrollBeats,
  onAntiScrollChange,
  splitWave,
  onToggleSplitWave,
  loopEnd,
  onToggleLoopEnd,
  selectedLang,
  onSelectLang,
  translating,
  translatedPack,
  onTranslateClip,
  onExportTranslatedMp4,
  onDownloadTranslatedSrt,
  pickingCover,
  coverResult,
  onPickAiCover,
  onDownloadCoverPng,
  seriesPresets,
  presetName,
  onPresetNameChange,
  onSaveSeriesPreset,
  onApplySeriesPreset,
  onDeleteSeriesPreset,
  exporting
}: {
  mode: "hooks" | "global" | "brand";
  hookScore: number;
  hookNotes: string[];
  hookVariants: HookVariant[];
  generatingHooks: boolean;
  onGenerateHooks: () => void;
  onPreviewTimestamp: (sec: number) => void;
  onExportHookVariant: (hook: HookVariant) => void;
  antiScroll: AntiScrollIntensity;
  antiScrollBeats: AntiScrollBeat[];
  onAntiScrollChange: (next: AntiScrollIntensity) => void;
  splitWave: boolean;
  onToggleSplitWave: (next: boolean) => void;
  loopEnd: boolean;
  onToggleLoopEnd: (next: boolean) => void;
  selectedLang: string;
  onSelectLang: (lang: string) => void;
  translating: boolean;
  translatedPack: TranslatedPack | null;
  onTranslateClip: () => void;
  onExportTranslatedMp4: () => void;
  onDownloadTranslatedSrt: () => void;
  pickingCover: boolean;
  coverResult: CoverPickResult | null;
  onPickAiCover: () => void;
  onDownloadCoverPng: () => void;
  seriesPresets: ShortsSeriesPreset[];
  presetName: string;
  onPresetNameChange: (name: string) => void;
  onSaveSeriesPreset: () => void;
  onApplySeriesPreset: (preset: ShortsSeriesPreset) => void;
  onDeleteSeriesPreset: (id: string) => void;
  exporting: boolean;
}) {
  if (mode === "hooks") {
    return (
      <div className="space-y-3">
        {/* Live 2-Second Hook Retention Meter */}
        <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-white">2-Second Hook Score</span>
            <span
              className={`rounded px-1.5 py-0.5 tabular-nums text-[10.5px] font-bold ${
                hookScore >= 75
                  ? "bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                  : hookScore >= 50
                    ? "bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                    : "bg-[rgba(18,18,24,0.58)] text-[#ff453a]"
              }`}
            >
              {hookScore}/100
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
            <div
              className={`h-full transition-all ${hookScore >= 75 ? "bg-white/[0.11]" : hookScore >= 50 ? "bg-white/[0.11]" : "bg-[#d11a2a]"}`}
              style={{ width: `${hookScore}%` }}
            />
          </div>
          <ul className="space-y-0.5 text-[10px] text-[#a1a1aa]">
            {hookNotes.slice(0, 3).map((note, idx) => (
              <li key={idx}>• {note}</li>
            ))}
          </ul>
        </div>

        {/* Retention Engine Controls */}
        <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Zap className="h-3.5 w-3.5 text-[#f5f5f7]" />
            Anti-Scroll Pattern-Interrupts
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(["off", "subtle", "hyper"] as const).map(level => (
              <button
                key={level}
                type="button"
                onClick={() => onAntiScrollChange(level)}
                className={`h-7 rounded border text-[10.5px] font-semibold uppercase cursor-pointer ${
                  antiScroll === level
                    ? "border-white/[0.16] bg-white/[0.06] text-white"
                    : "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:text-white"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
          {antiScroll !== "off" && (
            <div className="text-[10px] text-[#f5f5f7]">
              {antiScrollBeats.length} punch-in zoom beats scheduled on export
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#f5f5f7] pt-0.5">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={splitWave} onChange={e => onToggleSplitWave(e.target.checked)} className="accent-[#d11a2a]" />
              50/50 Split Wave
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={loopEnd} onChange={e => onToggleLoopEnd(e.target.checked)} className="accent-[#a1a1aa]" />
              Loop-End Fade
            </label>
          </div>
        </div>

        {/* AI Cold-Open Hook Lab */}
          <button
            type="button"
            disabled={generatingHooks}
            onClick={onGenerateHooks}
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-[rgba(18,18,24,0.58)] border border-white/[0.08] text-[11.5px] font-semibold text-white hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-40 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {generatingHooks ? "Scanning Opening Hooks…" : "Suggest 3 Opening Hooks"}
          </button>

        {hookVariants.length > 0 ? (
          <div className="space-y-2">
            {hookVariants.map((h, i) => (
              <div key={h.id} className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-white">
                    Variant {String.fromCharCode(65 + i)}: {h.headline}
                  </span>
                  <span className="shrink-0 rounded bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 tabular-nums text-[9.5px] font-bold text-[#f5f5f7]">
                    {h.score}%
                  </span>
                </div>
                <p className="text-[10px] text-[#a1a1aa]">{h.why}</p>
                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onPreviewTimestamp(h.sourceStart)}
                    className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.11] bg-white/[0.05] px-2 tabular-nums text-[10px] text-[#f5f5f7] hover:text-white cursor-pointer"
                  >
                    <Play className="h-2.5 w-2.5" />
                    {formatDuration(h.sourceStart)}–{formatDuration(h.sourceEnd)}
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => onExportHookVariant(h)}
                    className="inline-flex h-6 items-center gap-1 rounded bg-white/[0.06] px-2 text-[10px] font-semibold text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-2.5 w-2.5" /> Export Splice MP4
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded border border-dashed border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-3 text-center text-[10.5px] text-[#a1a1aa]">
            Generates 3 alternative cold-open teasers that physically splice the best 3s moment onto <strong>0:00</strong> before your Short plays.
          </p>
        )}
      </div>
    );
  }

  if (mode === "global") {
    return (
      <div className="space-y-3">
        {/* Multi-Language Instant Translation Pack */}
        <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
            <Globe className="h-3.5 w-3.5 text-[#a1a1aa]" />
            Global Multi-Language Pack
          </div>
          <div className="flex gap-1.5">
            <select
              value={selectedLang}
              onChange={e => onSelectLang(e.target.value)}
              aria-label="Target translation language"
              className="h-8 flex-1 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
            >
              {SHORT_TRANSLATION_LANGUAGES.map(l => (
                <option key={l.code} value={l.label}>
                  {l.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={translating}
              onClick={onTranslateClip}
              className="inline-flex h-8 items-center gap-1 rounded bg-white/[0.06] px-3 text-[11px] font-semibold text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
            >
              {translating ? "Translating…" : "Translate"}
            </button>
          </div>
          {translatedPack && (
            <div className="space-y-2 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px]">
              <div className="font-semibold text-[#f5f5f7]">{translatedPack.language} Hook:</div>
              <div className="text-white">{translatedPack.hook}</div>
              {translatedPack.hashtags.length > 0 && (
                <div className="text-[10px] text-[#a1a1aa]">{translatedPack.hashtags.join(" ")}</div>
              )}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={onDownloadTranslatedSrt}
                  className="h-7 rounded border border-white/[0.11] bg-white/[0.05] text-[10.5px] font-medium text-white cursor-pointer"
                >
                  Download .SRT
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={onExportTranslatedMp4}
                  className="h-7 rounded bg-white/[0.06] text-[10.5px] font-semibold text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
                >
                  Export {translatedPack.language} MP4
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Cover Frame Picker */}
        <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
            <ImageIcon className="h-3.5 w-3.5 text-[#a1a1aa]" />
            Cover Frame Picker
          </div>
          <p className="text-[10px] text-[#a1a1aa]">
            Selects the sharpest, eyes-open reaction frame and composes a 1080×1920 vertical cover with a 3-word headline.
          </p>
          <button
            type="button"
            disabled={pickingCover}
            onClick={onPickAiCover}
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-[#d11a2a] text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {pickingCover ? "Selecting Best Frame…" : "Select Best Cover Frame"}
          </button>

          {coverResult && (
            <div className="space-y-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
              <div className="relative mx-auto aspect-[9/16] w-36 overflow-hidden rounded border border-white/20 bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverResult.imageDataUrl} alt="Selected vertical cover" className="h-full w-full object-cover" />
              </div>
              <div className="text-center text-[10px] text-[#f5f5f7]">{coverResult.reason}</div>
              <button
                type="button"
                onClick={onDownloadCoverPng}
                className="inline-flex h-7 w-full items-center justify-center gap-1 rounded bg-white/[0.06] text-[10.5px] font-semibold text-white cursor-pointer"
              >
                <Download className="h-3 w-3" /> Download 1080×1920 Cover PNG
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Series Identity DNA Presets
  return (
    <div className="space-y-3">
      <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
          <Palette className="h-3.5 w-3.5 text-[#a1a1aa]" />
          Series Identity DNA Presets
        </div>
        <p className="text-[10px] text-[#a1a1aa]">
          Save your show&apos;s exact signature style (aspect, color, karaoke look, Anti-Scroll intensity, split layout, denoiser, ducking) and apply it in 1 click.
        </p>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={e => onPresetNameChange(e.target.value)}
            placeholder="e.g. Daily Podcast Reels"
            className="h-8 flex-1 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
          />
          <button
            type="button"
            onClick={onSaveSeriesPreset}
            className="h-8 rounded bg-white/[0.06] px-3 text-[11px] font-semibold text-white cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>

      {seriesPresets.length > 0 ? (
        <div className="space-y-1.5">
          {seriesPresets.map(p => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2">
              <button
                type="button"
                onClick={() => onApplySeriesPreset(p)}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="truncate text-[11.5px] font-semibold text-white">{p.name}</div>
                <div className="text-[9.5px] text-[#a1a1aa]">
                  {p.aspect} · {p.colorPreset} · {p.karaokeStyle} · Anti-Scroll: {p.antiScroll}
                  {p.splitWave ? " · Split" : ""}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteSeriesPreset(p.id)}
                aria-label={`Delete ${p.name}`}
                className="rounded p-1 text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded border border-dashed border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-3 text-center text-[10.5px] text-[#a1a1aa]">
          No series presets saved yet. Tune your look and save it once for consistent branding across every Short.
        </p>
      )}
    </div>
  );
}
