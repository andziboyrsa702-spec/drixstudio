"use client";

import {
  Download,
  Globe,
  Image as ImageIcon,
  Palette,
  Play,
  Sparkles,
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
        <div className="rounded border border-[#2d384c] bg-[#121720] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-white">2-Second Hook Score</span>
            <span
              className={`rounded px-1.5 py-0.5 tabular-nums text-[10.5px] font-bold ${
                hookScore >= 75
                  ? "bg-[#102b1c] text-[#86efac]"
                  : hookScore >= 50
                    ? "bg-[#2a210a] text-[#fde68a]"
                    : "bg-[#2a1214] text-[#fca5a5]"
              }`}
            >
              {hookScore}/100
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1e2636]">
            <div
              className={`h-full transition-all ${hookScore >= 75 ? "bg-[#22c55e]" : hookScore >= 50 ? "bg-[#f59e0b]" : "bg-[#ef4444]"}`}
              style={{ width: `${hookScore}%` }}
            />
          </div>
          <ul className="space-y-0.5 text-[10px] text-[#94a3b8]">
            {hookNotes.slice(0, 3).map((note, idx) => (
              <li key={idx}>• {note}</li>
            ))}
          </ul>
        </div>

        {/* Retention Engine Controls */}
        <div className="rounded border border-[#2d384c] bg-[#121720] p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Zap className="h-3.5 w-3.5 text-[#facc15]" />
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
                    ? "border-[#facc15] bg-[#2a2408] text-[#fde047]"
                    : "border-[#343d4f] bg-[#171d28] text-[#94a3b8] hover:text-white"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
          {antiScroll !== "off" && (
            <div className="text-[10px] text-[#cbd5e1]">
              {antiScrollBeats.length} punch-in zoom beats scheduled on export
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#dce3ef] pt-0.5">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={splitWave} onChange={e => onToggleSplitWave(e.target.checked)} className="accent-[#ed1c2b]" />
              50/50 Split Wave
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={loopEnd} onChange={e => onToggleLoopEnd(e.target.checked)} className="accent-[#22c55e]" />
              Loop-End Fade
            </label>
          </div>
        </div>

        {/* AI Cold-Open Hook Lab */}
        <button
          type="button"
          disabled={generatingHooks}
          onClick={onGenerateHooks}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-gradient-to-r from-[#2563eb] to-[#c91522] text-[11.5px] font-semibold text-white hover:brightness-110 disabled:opacity-40 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {generatingHooks ? "Scanning Cold-Open Hooks…" : "Generate 3 Cold-Open Hooks"}
        </button>

        {hookVariants.length > 0 ? (
          <div className="space-y-2">
            {hookVariants.map((h, i) => (
              <div key={h.id} className="rounded border border-[#34435d] bg-[#161f2e] p-2.5 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-white">
                    Variant {String.fromCharCode(65 + i)}: {h.headline}
                  </span>
                  <span className="shrink-0 rounded bg-[#102b1c] px-1.5 py-0.5 tabular-nums text-[9.5px] font-bold text-[#86efac]">
                    {h.score}%
                  </span>
                </div>
                <p className="text-[10px] text-[#94a3b8]">{h.why}</p>
                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onPreviewTimestamp(h.sourceStart)}
                    className="inline-flex h-6 items-center gap-1 rounded border border-[#374357] bg-[#1c2536] px-2 tabular-nums text-[10px] text-[#cbd5e1] hover:text-white cursor-pointer"
                  >
                    <Play className="h-2.5 w-2.5" />
                    {formatDuration(h.sourceStart)}–{formatDuration(h.sourceEnd)}
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => onExportHookVariant(h)}
                    className="inline-flex h-6 items-center gap-1 rounded bg-[#1d7a4c] px-2 text-[10px] font-semibold text-white hover:bg-[#22915a] disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-2.5 w-2.5" /> Export Splice MP4
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded border border-dashed border-[#343d4f] bg-[#12161e] p-3 text-center text-[10.5px] text-[#848fa3]">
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
        <div className="rounded border border-[#2d384c] bg-[#121720] p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
            <Globe className="h-3.5 w-3.5 text-[#38bdf8]" />
            Global Multi-Language Pack
          </div>
          <div className="flex gap-1.5">
            <select
              value={selectedLang}
              onChange={e => onSelectLang(e.target.value)}
              aria-label="Target translation language"
              className="h-8 flex-1 rounded border border-[#374053] bg-[#0e1218] px-2 text-[11.5px] text-white"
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
              className="inline-flex h-8 items-center gap-1 rounded bg-[#2563eb] px-3 text-[11px] font-semibold text-white hover:bg-[#3b82f6] disabled:opacity-40 cursor-pointer"
            >
              {translating ? "Translating…" : "Translate"}
            </button>
          </div>
          {translatedPack && (
            <div className="space-y-2 rounded border border-[#2e435f] bg-[#162133] p-2 text-[11px]">
              <div className="font-semibold text-[#93c5fd]">{translatedPack.language} Hook:</div>
              <div className="text-white">{translatedPack.hook}</div>
              {translatedPack.hashtags.length > 0 && (
                <div className="text-[10px] text-[#7dd3fc]">{translatedPack.hashtags.join(" ")}</div>
              )}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={onDownloadTranslatedSrt}
                  className="h-7 rounded border border-[#374357] bg-[#1d2738] text-[10.5px] font-medium text-white cursor-pointer"
                >
                  Download .SRT
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={onExportTranslatedMp4}
                  className="h-7 rounded bg-[#1d7a4c] text-[10.5px] font-semibold text-white hover:bg-[#22915a] disabled:opacity-40 cursor-pointer"
                >
                  Export {translatedPack.language} MP4
                </button>
              </div>
            </div>
          )}
        </div>

        {/* AI Best Cover Thumbnail Picker */}
        <div className="rounded border border-[#2d384c] bg-[#121720] p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
            <ImageIcon className="h-3.5 w-3.5 text-[#f472b6]" />
            AI Best Cover Thumbnail Picker
          </div>
          <p className="text-[10px] text-[#94a3b8]">
            Gemini Vision picks the sharpest, eyes-open reaction frame and generates a 1080×1920 vertical cover with a 3-word headline.
          </p>
          <button
            type="button"
            disabled={pickingCover}
            onClick={onPickAiCover}
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-[#c91522] text-[11.5px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {pickingCover ? "Picking Best Frame…" : "Auto-Pick Viral Cover"}
          </button>

          {coverResult && (
            <div className="space-y-2 rounded border border-[#3c344f] bg-[#1a1624] p-2">
              <div className="relative mx-auto aspect-[9/16] w-36 overflow-hidden rounded border border-white/20 bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverResult.imageDataUrl} alt="Generated viral cover" className="h-full w-full object-cover" />
              </div>
              <div className="text-center text-[10px] text-[#cbd5e1]">{coverResult.reason}</div>
              <button
                type="button"
                onClick={onDownloadCoverPng}
                className="inline-flex h-7 w-full items-center justify-center gap-1 rounded bg-[#2563eb] text-[10.5px] font-semibold text-white cursor-pointer"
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
      <div className="rounded border border-[#2d384c] bg-[#121720] p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
          <Palette className="h-3.5 w-3.5 text-[#a78bfa]" />
          Series Identity DNA Presets
        </div>
        <p className="text-[10px] text-[#94a3b8]">
          Save your show&apos;s exact signature style (aspect, color, karaoke look, Anti-Scroll intensity, split layout, denoiser, ducking) and apply it in 1 click.
        </p>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={e => onPresetNameChange(e.target.value)}
            placeholder="e.g. Daily Podcast Reels"
            className="h-8 flex-1 rounded border border-[#374053] bg-[#0e1218] px-2 text-[11.5px] text-white"
          />
          <button
            type="button"
            onClick={onSaveSeriesPreset}
            className="h-8 rounded bg-[#2563eb] px-3 text-[11px] font-semibold text-white cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>

      {seriesPresets.length > 0 ? (
        <div className="space-y-1.5">
          {seriesPresets.map(p => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded border border-[#2f394c] bg-[#181e29] p-2">
              <button
                type="button"
                onClick={() => onApplySeriesPreset(p)}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="truncate text-[11.5px] font-semibold text-white">{p.name}</div>
                <div className="text-[9.5px] text-[#8a94a6]">
                  {p.aspect} · {p.colorPreset} · {p.karaokeStyle} · Anti-Scroll: {p.antiScroll}
                  {p.splitWave ? " · Split" : ""}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteSeriesPreset(p.id)}
                aria-label={`Delete ${p.name}`}
                className="rounded p-1 text-[#78849a] hover:text-[#ff7b82] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded border border-dashed border-[#343d4f] bg-[#12161e] p-3 text-center text-[10.5px] text-[#848fa3]">
          No series presets saved yet. Tune your look and save it once for consistent branding across every Short.
        </p>
      )}
    </div>
  );
}
