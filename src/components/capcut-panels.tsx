"use client";

import { useState } from "react";
import {
  Activity,
  AudioWaveform,
  Captions,
  ChevronLeft,
  ChevronRight,
  Crop,
  Diamond,
  Film,
  FlipHorizontal,
  FlipVertical,
  Layers,
  Mic,
  Play,
  Plus,
  Rewind,
  Scissors,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  Zap
} from "lucide-react";
import {
  COLOR_PRESETS,
  DEFAULT_CLIP_ANIMATION,
  DEFAULT_CLIP_CROP,
  DEFAULT_CLIP_MASK,
  type AspectRatio,
  type BlendMode,
  type ClipAnimation,
  type ClipColorGrade,
  type ClipCrop,
  type ClipEffectMotion,
  type ClipEffects,
  type ClipKeyframes,
  type ClipMask,
  type KeyframeEasing,
  type SpeedCurvePreset,
  type TransitionKind,
  type VoiceEffectPreset
} from "@/lib/types";
import {
  CAPCUT_ANIMATIONS_COMBO,
  CAPCUT_ANIMATIONS_IN,
  CAPCUT_ANIMATIONS_OUT,
  CAPCUT_BLEND_MODES,
  CAPCUT_FILTERS,
  CAPCUT_MASKS,
  CAPCUT_SFX_LIBRARY,
  CAPCUT_SPEED_CURVES,
  CAPCUT_STICKERS,
  CAPCUT_TRANSITIONS,
  CAPCUT_VIDEO_EFFECTS,
  CAPCUT_VOICE_EFFECTS,
  DRIX_CROP_PRESETS,
  sampleSpeedCurvePoints,
  type CapCutSfxId,
  type CapCutStickerDef,
  type StickerCategory,
  type TransitionCategory
} from "@/lib/capcut-engine";

// ── 1. DRIX TRANSITIONS BIN (31 CATEGORIZED + DURATION + APPLY ALL) ────────
export function CapCutTransitionsBin({
  selectedName,
  transitionIn,
  transitionDuration,
  hasClips,
  onSelectTransition,
  onChangeDuration,
  onApplyToAll
}: {
  selectedName?: string;
  transitionIn?: TransitionKind;
  transitionDuration: number;
  hasClips: boolean;
  onSelectTransition: (kind: TransitionKind) => void;
  onChangeDuration: (sec: number) => void;
  onApplyToAll: (kind: TransitionKind, duration: number) => void;
}) {
  const [cat, setCat] = useState<"All" | TransitionCategory>("All");
  const categories: Array<"All" | TransitionCategory> = [
    "All",
    "Basic",
    "Camera",
    "Slide & Wipe",
    "Glitch & Blur",
    "Mask & Shape"
  ];
  const items =
    cat === "All" ? CAPCUT_TRANSITIONS : CAPCUT_TRANSITIONS.filter(t => t.category === cat);

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#181818] p-2.5">
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
        <span>DRIX Transitions ({CAPCUT_TRANSITIONS.length})</span>
        <span className="font-mono text-[9px] text-[#3b9bff]">
          {selectedName ? (transitionIn ?? "none") : "No clip"}
        </span>
      </div>

      <div className="flex flex-wrap gap-1">
        {categories.map(c => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-[2px] border px-1.5 py-0.5 text-[9.5px] cursor-pointer ${
              cat === c
                ? "border-[#2d8cff] bg-[#1b2938] text-white"
                : "border-[#2a2a2a] bg-[#212121] text-[#8d8d8d] hover:text-white"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {selectedName && (
        <div className="space-y-1.5 rounded-[2px] border border-[#2a2a2a] bg-[#202020] p-2">
          <label className="block space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#969696]">Transition Duration</span>
              <span className="font-mono text-[#e4e4e4]">{transitionDuration.toFixed(1)}s</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={2.0}
              step={0.1}
              value={transitionDuration}
              onChange={e => onChangeDuration(Number(e.target.value))}
              className="studio-slider w-full"
            />
          </label>
          <button
            type="button"
            disabled={!hasClips || !transitionIn}
            onClick={() => onApplyToAll(transitionIn ?? "cross-dissolve", transitionDuration)}
            className="flex h-6 w-full items-center justify-center gap-1 rounded-[2px] border border-[#3a4b62] bg-[#1a2c40] text-[10px] font-medium text-[#b9d9ff] hover:bg-[#233b56] disabled:opacity-40 cursor-pointer"
          >
            <Zap className="h-3 w-3" /> Apply &quot;{transitionIn ?? "none"}&quot; to all clips
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5">
        {items.map(tr => {
          const active = transitionIn === tr.id;
          return (
            <button
              key={tr.id}
              type="button"
              disabled={!selectedName}
              onClick={() => onSelectTransition(tr.id)}
              title={tr.desc}
              className={`flex flex-col justify-between rounded-[2px] border p-2 text-left disabled:opacity-35 cursor-pointer ${
                active
                  ? "border-[#2d8cff] bg-[#1b2938] text-white"
                  : "border-[#2a2a2a] bg-[#212121] text-[#d4d4d4] hover:border-[#444444]"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[8px] uppercase text-[#3b9bff]">{tr.short}</span>
                <Zap className={`h-2.5 w-2.5 ${active ? "text-[#3b9bff]" : "text-[#555]"}`} />
              </div>
              <span className="mt-1 truncate text-[10.5px] font-medium">{tr.label}</span>
              <span className="truncate text-[9px] text-[#7a7a7a]">{tr.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── 2. DRIX EFFECTS (24) + COLOR LOOKS (20) + PORTRAIT RETOUCH BIN ─────────
export function CapCutEffectsFiltersBin({
  hasSelected,
  effects,
  color,
  onUpdateEffects,
  onApplyFilter
}: {
  hasSelected: boolean;
  effects?: ClipEffects;
  color?: ClipColorGrade;
  onUpdateEffects: (patch: ClipEffects) => void;
  onApplyFilter: (presetName: string) => void;
}) {
  const [subTab, setSubTab] = useState<"effects" | "filters" | "beauty">("effects");
  const [fxTag, setFxTag] = useState<string>("All");

  const tags = ["All", "Trending", "Retro", "Glitch", "Lens", "Cinema", "Beauty"];
  const visibleEffects =
    fxTag === "All"
      ? CAPCUT_VIDEO_EFFECTS
      : CAPCUT_VIDEO_EFFECTS.filter(e => e.tag === fxTag || e.tag === "Reset");

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#181818] p-2.5">
      <div className="grid grid-cols-3 gap-1 rounded-[2px] border border-[#2a2a2a] bg-[#151515] p-0.5 text-[10px]">
        {(
          [
            { id: "effects", label: `Optics (${CAPCUT_VIDEO_EFFECTS.length})` },
            { id: "filters", label: `Looks (${CAPCUT_FILTERS.length})` },
            { id: "beauty", label: "Retouch" }
          ] as const
        ).map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-[2px] py-1 font-medium cursor-pointer ${
              subTab === t.id ? "bg-[#2d8cff] text-white" : "text-[#8e8e8e] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "effects" && (
        <>
          <div className="flex flex-wrap gap-1">
            {tags.map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setFxTag(t)}
                className={`rounded-[2px] border px-1.5 py-0.5 text-[9.5px] cursor-pointer ${
                  fxTag === t
                    ? "border-[#2d8cff] bg-[#1b2938] text-white"
                    : "border-[#2a2a2a] bg-[#212121] text-[#8d8d8d] hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {visibleEffects.map(fx => {
              const active = effects?.preset === fx.effects.preset;
              return (
                <button
                  key={fx.name}
                  type="button"
                  disabled={!hasSelected}
                  onClick={() => onUpdateEffects({ ...fx.effects })}
                  className={`flex flex-col justify-between rounded-[2px] border p-2 text-left disabled:opacity-35 cursor-pointer ${
                    active
                      ? "border-[#2d8cff] bg-[#1b2938] text-white"
                      : "border-[#2a2a2a] bg-[#212121] text-[#d4d4d4] hover:border-[#444444]"
                  }`}
                >
                  <span className="font-mono text-[8px] uppercase text-[#3b9bff]">{fx.tag}</span>
                  <span className="mt-1 truncate text-[10.5px] font-medium">{fx.name}</span>
                </button>
              );
            })}
          </div>

          {hasSelected && effects && (
            <div className="space-y-2 border-t border-[#262626] pt-2.5">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
                  DRIX Motion Optics
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ["none", "Still"],
                      ["shake", "Shake"],
                      ["strobe", "Strobe"],
                      ["heartbeat", "Pulse"],
                      ["glitch-jitter", "Glitch"],
                      ["vhs-scan", "VHS"],
                      ["mirror-split", "Mirror"]
                    ] as Array<[ClipEffectMotion, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateEffects({ ...effects, preset: "Custom", motion: id })}
                      className={`rounded-[2px] border py-1 text-[9.5px] cursor-pointer ${
                        (effects.motion ?? "none") === id
                          ? "border-[#2d8cff] bg-[#1b2938] text-white"
                          : "border-[#2c2c2c] bg-[#212121] text-[#9b9b9b] hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {(
                [
                  { key: "clarity", label: "Clarity / Punch", min: 0, max: 100, step: 1 },
                  { key: "fade", label: "Matte Film Fade", min: 0, max: 100, step: 1 },
                  { key: "vignette", label: "Vignette", min: 0, max: 100, step: 1 },
                  { key: "glow", label: "Halation Glow", min: 0, max: 100, step: 1 },
                  { key: "blur", label: "Lens Blur", min: 0, max: 12, step: 0.2 },
                  { key: "grain", label: "35mm Grain", min: 0, max: 100, step: 1 },
                  { key: "chromatic", label: "Chromatic Fringe", min: 0, max: 100, step: 1 }
                ] as const
              ).map(ctrl => (
                <label key={ctrl.key} className="block space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[#969696]">{ctrl.label}</span>
                    <span className="font-mono text-[#dcdcdc]">{effects[ctrl.key] ?? 0}</span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={effects[ctrl.key] ?? 0}
                    onChange={e =>
                      onUpdateEffects({
                        ...effects,
                        preset: "Custom",
                        [ctrl.key]: Number(e.target.value)
                      })
                    }
                    className="studio-slider w-full"
                  />
                </label>
              ))}
            </div>
          )}
        </>
      )}

      {subTab === "filters" && (
        <div className="space-y-2.5">
          {hasSelected && effects && (
            <label className="block space-y-1 rounded-[2px] border border-[#2a2a2a] bg-[#202020] p-2">
              <div className="flex justify-between text-[10px]">
                <span className="text-[#969696]">Look Intensity</span>
                <span className="font-mono text-[#e4e4e4]">{effects.filterIntensity ?? 100}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={effects.filterIntensity ?? 100}
                onChange={e =>
                  onUpdateEffects({ ...effects, filterIntensity: Number(e.target.value) })
                }
                className="studio-slider w-full"
              />
            </label>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            {CAPCUT_FILTERS.map(f => {
              const active = color?.preset === f.name;
              const exists = f.name in COLOR_PRESETS;
              return (
                <button
                  key={f.name}
                  type="button"
                  disabled={!hasSelected || !exists}
                  onClick={() => onApplyFilter(f.name)}
                  className={`flex items-center gap-2 rounded-[2px] border p-1.5 text-left disabled:opacity-35 cursor-pointer ${
                    active
                      ? "border-[#2d8cff] bg-[#1b2938] text-white"
                      : "border-[#2a2a2a] bg-[#212121] text-[#d4d4d4] hover:border-[#444]"
                  }`}
                >
                  <span
                    className="h-6 w-4 shrink-0 rounded-[2px] border border-white/15"
                    style={{ background: f.swatch }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[10px] font-medium">{f.name}</div>
                    <div className="font-mono text-[8px] uppercase text-[#7d8594]">{f.category}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "beauty" && (
        <div className="space-y-2.5">
          <div className="rounded-[2px] border border-[#2a2a2a] bg-[#202020] p-2.5 text-[10.5px] text-[#9aa3b2]">
            DRIX STUDIO Portrait Retouch smooths skin texture, balances midtone glow, and applies
            optical soft focus in real time and export.
          </div>
          {hasSelected && effects ? (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-[#969696]">Skin Diffusion</span>
                  <span className="font-mono text-white">{effects.skinSmooth ?? 0}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={effects.skinSmooth ?? 0}
                  onChange={e =>
                    onUpdateEffects({
                      ...effects,
                      preset: "DRIX Portrait Retouch",
                      skinSmooth: Number(e.target.value)
                    })
                  }
                  className="studio-slider w-full"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-[#969696]">Soft Key Glow</span>
                  <span className="font-mono text-white">{effects.glow}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={effects.glow}
                  onChange={e =>
                    onUpdateEffects({ ...effects, preset: "DRIX Portrait Retouch", glow: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </label>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEffects({ ...effects, preset: "Natural Retouch", skinSmooth: 45, glow: 28 })
                  }
                  className="h-7 rounded-[2px] border border-[#3a4b62] bg-[#1a2c40] text-[10px] font-medium text-white hover:bg-[#233b56] cursor-pointer"
                >
                  Natural Retouch
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEffects({ ...effects, preset: "None", skinSmooth: 0, glow: 0 })
                  }
                  className="h-7 rounded-[2px] border border-[#2f2f2f] bg-[#212121] text-[10px] text-[#bbb] hover:text-white cursor-pointer"
                >
                  Reset Retouch
                </button>
              </div>
            </div>
          ) : (
            <p className="py-4 text-center text-[11px] text-[#777]">Select a clip to apply Retouch.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── 3. DRIX STICKERS (36) + SYNTHESIZED SOUND FX (12) BIN ──────────────────
export function CapCutStickersSfxBin({
  onAddSticker,
  onPreviewSfx,
  onAddSfxToTimeline
}: {
  onAddSticker: (sticker: CapCutStickerDef) => void;
  onPreviewSfx: (sfxId: CapCutSfxId) => void;
  onAddSfxToTimeline: (sfxId: CapCutSfxId, label: string, durationSec: number) => void;
}) {
  const [tab, setTab] = useState<"stickers" | "sfx">("stickers");
  const [cat, setCat] = useState<"All" | StickerCategory>("All");
  const cats: Array<"All" | StickerCategory> = ["All", "Social & CTA", "Reactions", "Vlog & REC", "Badges"];
  const visibleStickers =
    cat === "All" ? CAPCUT_STICKERS : CAPCUT_STICKERS.filter(s => s.category === cat);

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#181818] p-2.5">
      <div className="grid grid-cols-2 gap-1 rounded-[2px] border border-[#2a2a2a] bg-[#151515] p-0.5 text-[10px]">
        <button
          type="button"
          onClick={() => setTab("stickers")}
          className={`rounded-[2px] py-1 font-medium cursor-pointer ${
            tab === "stickers" ? "bg-[#2d8cff] text-white" : "text-[#8e8e8e] hover:text-white"
          }`}
        >
          Stickers ({CAPCUT_STICKERS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("sfx")}
          className={`rounded-[2px] py-1 font-medium cursor-pointer ${
            tab === "sfx" ? "bg-[#2d8cff] text-white" : "text-[#8e8e8e] hover:text-white"
          }`}
        >
          Sound FX ({CAPCUT_SFX_LIBRARY.length})
        </button>
      </div>

      {tab === "stickers" && (
        <>
          <div className="flex flex-wrap gap-1">
            {cats.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`rounded-[2px] border px-1.5 py-0.5 text-[9.5px] cursor-pointer ${
                  cat === c
                    ? "border-[#2d8cff] bg-[#1b2938] text-white"
                    : "border-[#2a2a2a] bg-[#212121] text-[#8d8d8d] hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {visibleStickers.map(stk => (
              <button
                key={stk.id}
                type="button"
                onClick={() => onAddSticker(stk)}
                className="flex flex-col items-center justify-center gap-1 rounded-[2px] border border-[#2a2a2a] bg-[#212121] p-2 text-center hover:border-[#2d8cff] hover:bg-[#1c2633] cursor-pointer"
              >
                {stk.badgeText ? (
                  <span
                    style={{ backgroundColor: stk.bgColor || "#ed1c2b", color: stk.textColor || "#fff" }}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold"
                  >
                    <span>{stk.glyph}</span>
                    <span className="truncate max-w-[68px]">{stk.badgeText}</span>
                  </span>
                ) : (
                  <span className="text-[20px] leading-none">{stk.glyph}</span>
                )}
                <span className="truncate text-[9.5px] text-[#bdbdbd]">{stk.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "sfx" && (
        <div className="space-y-1.5">
          <div className="text-[10px] text-[#8e8e8e]">
            DRIX STUDIO Sound Effects — preview or drop directly onto A2/A3 at playhead.
          </div>
          {CAPCUT_SFX_LIBRARY.map(sfx => (
            <div
              key={sfx.id}
              className="flex items-center justify-between gap-1.5 rounded-[2px] border border-[#2a2a2a] bg-[#212121] px-2 py-1.5"
            >
              <div className="min-w-0">
                <div className="truncate text-[10.5px] font-medium text-[#e5e5e5]">{sfx.label}</div>
                <div className="font-mono text-[8.5px] text-[#7c8594]">
                  {sfx.category} · {sfx.durationSec.toFixed(2)}s
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onPreviewSfx(sfx.id)}
                  title="Preview sound effect"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#353535] bg-[#1a1a1a] text-[#ccc] hover:border-[#2d8cff] hover:text-white cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddSfxToTimeline(sfx.id, sfx.label, sfx.durationSec)}
                  title="Add SFX to timeline at playhead"
                  className="flex h-6 items-center gap-0.5 rounded-[2px] bg-[#2d8cff] px-1.5 text-[9.5px] font-medium text-white hover:bg-[#459aff] cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Add
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── 4. DRIX PRO CLIP CONTROLS (KEYFRAMES, CROP, SPEED GRAPH, ANIMS, MASKS) ─
export function CapCutClipControls({
  animation,
  mask,
  crop,
  keyframes,
  clipElapsedSec,
  clipDurationSec,
  blendMode,
  flipH,
  flipV,
  reversed,
  speedCurve,
  onUpdateAnimation,
  onUpdateMask,
  onUpdateCrop,
  onAddKeyframeAtPlayhead,
  onDeleteKeyframe,
  onClearKeyframes,
  onSeekToClipOffset,
  onUpdateTransform,
  onToggleReverse,
  onSelectSpeedCurve
}: {
  animation?: ClipAnimation;
  mask?: ClipMask;
  crop?: ClipCrop;
  keyframes: ClipKeyframes;
  clipElapsedSec: number;
  clipDurationSec: number;
  blendMode?: BlendMode;
  flipH: boolean;
  flipV: boolean;
  reversed: boolean;
  speedCurve: SpeedCurvePreset;
  onUpdateAnimation: (next: ClipAnimation) => void;
  onUpdateMask: (next: ClipMask) => void;
  onUpdateCrop: (next: ClipCrop) => void;
  onAddKeyframeAtPlayhead: (easing: KeyframeEasing) => void;
  onDeleteKeyframe: (id: string) => void;
  onClearKeyframes: () => void;
  onSeekToClipOffset: (sec: number) => void;
  onUpdateTransform: (patch: { flipH?: boolean; flipV?: boolean; blendMode?: BlendMode }) => void;
  onToggleReverse: () => void;
  onSelectSpeedCurve: (curve: SpeedCurvePreset) => void;
}) {
  const [animTab, setAnimTab] = useState<"in" | "out" | "combo">("in");
  const [kfEasing, setKfEasing] = useState<KeyframeEasing>("ease-in-out");
  const anim: ClipAnimation = { ...DEFAULT_CLIP_ANIMATION, ...animation };
  const m: ClipMask = { ...DEFAULT_CLIP_MASK, ...mask };
  const c: ClipCrop = { ...DEFAULT_CLIP_CROP, ...crop };
  const kfPoints = (keyframes.points ?? []).slice().sort((a, b) => a.time - b.time);
  const curvePts = sampleSpeedCurvePoints(speedCurve, 28);
  const svgPolyline = curvePts.map(pt => `${pt.x},${pt.y}`).join(" ");
  const playProgressPct = Math.max(0, Math.min(100, (clipElapsedSec / Math.max(0.1, clipDurationSec)) * 100));

  return (
    <div className="space-y-3.5 border-t border-[#272e3b] pt-3.5">
      {/* Multi-Point Keyframe Diamond Editor */}
      <div className="space-y-2 rounded-md border border-[#2f394a] bg-[#161c26] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Diamond className="h-3.5 w-3.5 text-[#facc15]" /> Multi-Point Keyframes ({kfPoints.length})
          </span>
          {kfPoints.length > 0 && (
            <button
              type="button"
              onClick={onClearKeyframes}
              className="text-[9.5px] text-[#8a94a6] hover:text-[#ef4444] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <p className="text-[10px] leading-snug text-[#848f9f]">
          Move the playhead, adjust Scale / Position / Rotation / Opacity above, and stamp a keyframe diamond.
        </p>
        <div className="flex items-center gap-1.5">
          <select
            value={kfEasing}
            onChange={e => setKfEasing(e.target.value as KeyframeEasing)}
            aria-label="Keyframe easing"
            className="h-7 rounded border border-[#323b4d] bg-[#10141c] px-1.5 text-[10px] text-white cursor-pointer"
          >
            <option value="ease-in-out">Ease In-Out</option>
            <option value="ease-out">Ease Out</option>
            <option value="ease-in">Ease In</option>
            <option value="linear">Linear</option>
          </select>
          <button
            type="button"
            onClick={() => onAddKeyframeAtPlayhead(kfEasing)}
            className="flex h-7 flex-1 items-center justify-center gap-1 rounded bg-[#2d8cff] px-2 text-[10.5px] font-semibold text-white hover:bg-[#459aff] cursor-pointer"
          >
            <Diamond className="h-3 w-3" /> Add / Update @ {clipElapsedSec.toFixed(1)}s
          </button>
        </div>

        {kfPoints.length > 0 && (
          <div className="space-y-1 pt-1">
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => {
                  const prev = [...kfPoints].reverse().find(pt => pt.time < clipElapsedSec - 0.05);
                  if (prev) onSeekToClipOffset(prev.time);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[#2f3848] bg-[#11161f] py-0.5 text-[9.5px] text-[#c5cdd9] hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-3 w-3" /> Prev ◆
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = kfPoints.find(pt => pt.time > clipElapsedSec + 0.05);
                  if (next) onSeekToClipOffset(next.time);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[#2f3848] bg-[#11161f] py-0.5 text-[9.5px] text-[#c5cdd9] hover:text-white cursor-pointer"
              >
                Next ◆ <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            <div className="max-h-24 space-y-1 overflow-y-auto pr-0.5">
              {kfPoints.map(pt => (
                <div
                  key={pt.id}
                  className="flex items-center justify-between rounded border border-[#2a3342] bg-[#11151d] px-2 py-1 text-[9.5px]"
                >
                  <button
                    type="button"
                    onClick={() => onSeekToClipOffset(pt.time)}
                    className="flex items-center gap-1.5 text-left font-mono text-[#e5ecf6] hover:text-[#3b9bff] cursor-pointer"
                  >
                    <span className="text-[#facc15]">◆</span>
                    <span>{pt.time.toFixed(2)}s</span>
                    <span className="text-[#8692a6]">
                      {Math.round(pt.scale)}% · {Math.round(pt.rotation)}°
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteKeyframe(pt.id)}
                    className="text-[#788292] hover:text-[#ef4444] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick DRIX Clip Actions: Reverse, Mirror, Flip V, Blend Mode */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-medium text-white">
          <span>Clip Actions &amp; Blend</span>
          <span className="font-mono text-[9.5px] text-[#3b9bff]">{blendMode ?? "normal"}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onToggleReverse}
            className={`flex h-7 items-center justify-center gap-1 rounded border text-[10.5px] cursor-pointer ${
              reversed
                ? "border-[#ed1c2b] bg-[#361b20] text-white"
                : "border-[#323a4b] bg-[#1a1f29] text-[#c8cdd6] hover:border-[#4b566d]"
            }`}
          >
            <Rewind className="h-3 w-3" /> {reversed ? "Reversed" : "Reverse"}
          </button>
          <button
            type="button"
            onClick={() => onUpdateTransform({ flipH: !flipH })}
            className={`flex h-7 items-center justify-center gap-1 rounded border text-[10.5px] cursor-pointer ${
              flipH
                ? "border-[#2d8cff] bg-[#1b2938] text-white"
                : "border-[#323a4b] bg-[#1a1f29] text-[#c8cdd6] hover:border-[#4b566d]"
            }`}
          >
            <FlipHorizontal className="h-3 w-3" /> Mirror
          </button>
          <button
            type="button"
            onClick={() => onUpdateTransform({ flipV: !flipV })}
            className={`flex h-7 items-center justify-center gap-1 rounded border text-[10.5px] cursor-pointer ${
              flipV
                ? "border-[#2d8cff] bg-[#1b2938] text-white"
                : "border-[#323a4b] bg-[#1a1f29] text-[#c8cdd6] hover:border-[#4b566d]"
            }`}
          >
            <FlipVertical className="h-3 w-3" /> Flip V
          </button>
        </div>

        <label className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#8a8a8a]">Overlay Blend Mode</span>
          <select
            value={blendMode ?? "normal"}
            onChange={e => onUpdateTransform({ blendMode: e.target.value as BlendMode })}
            className="h-7 rounded border border-[#323a4b] bg-[#11141a] px-2 text-[11px] text-white cursor-pointer"
          >
            {CAPCUT_BLEND_MODES.map(bm => (
              <option key={bm.id} value={bm.id}>
                {bm.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Interactive Crop & Cinema Framing */}
      <div className="space-y-2 border-t border-[#272e3b] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-white">
            <Crop className="h-3 w-3 text-[#38bdf8]" /> Precision Crop &amp; Framing
          </span>
          {(c.top > 0 || c.right > 0 || c.bottom > 0 || c.left > 0) && (
            <button
              type="button"
              onClick={() => onUpdateCrop({ ...DEFAULT_CLIP_CROP })}
              className="text-[9.5px] text-[#3b9bff] hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1">
          {DRIX_CROP_PRESETS.map(p => (
            <button
              key={p.label}
              type="button"
              onClick={() => onUpdateCrop({ ...p.crop })}
              className="truncate rounded border border-[#2c3442] bg-[#181d26] px-1 py-1 text-[9px] text-[#bcc5d4] hover:border-[#2d8cff] hover:text-white cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
          {(
            [
              ["top", "Top"],
              ["bottom", "Bottom"],
              ["left", "Left"],
              ["right", "Right"]
            ] as Array<[keyof ClipCrop, string]>
          ).map(([edge, label]) => (
            <label key={edge} className="block space-y-0.5">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-[#8a93a2]">{label}</span>
                <span className="font-mono text-[#e2e7f0]">{c[edge]}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={45}
                step={0.5}
                value={c[edge]}
                onChange={e => onUpdateCrop({ ...c, [edge]: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>
          ))}
        </div>
      </div>

      {/* DRIX Speed Ramp Curves + Live SVG Curve Visualizer */}
      <div className="space-y-1.5 border-t border-[#272e3b] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-white">Speed Ramp Curve</span>
          <span className="font-mono text-[10px] text-[#3b9bff]">{speedCurve}</span>
        </div>
        <div className="relative h-14 w-full overflow-hidden rounded border border-[#2c3442] bg-[#10141c] p-1">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <line x1="0" y1="76" x2="100" y2="76" stroke="#263042" strokeWidth="1" strokeDasharray="3 3" />
            <polyline fill="none" stroke="#2d8cff" strokeWidth="2.5" points={svgPolyline} />
            <line x1={playProgressPct} y1="0" x2={playProgressPct} y2="100" stroke="#facc15" strokeWidth="1.5" />
          </svg>
          <span className="pointer-events-none absolute right-1.5 top-0.5 font-mono text-[8px] text-[#6d7a90]">
            3.2×
          </span>
          <span className="pointer-events-none absolute bottom-0.5 right-1.5 font-mono text-[8px] text-[#6d7a90]">
            0.3×
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {CAPCUT_SPEED_CURVES.map(sc => (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectSpeedCurve(sc.id)}
              className={`rounded border px-1.5 py-1 text-left cursor-pointer ${
                speedCurve === sc.id
                  ? "border-[#2d8cff] bg-[#1b2938] text-white"
                  : "border-[#2e3645] bg-[#181d26] text-[#aeb6c4] hover:border-[#4b566d]"
              }`}
            >
              <div className="truncate text-[10px] font-medium">{sc.label}</div>
              <div className="truncate font-mono text-[8px] text-[#7c8799]">{sc.badge}</div>
            </button>
          ))}
        </div>
      </div>

      {/* DRIX Motion Animations (In / Out / Combo) */}
      <div className="space-y-2 border-t border-[#272e3b] pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-white">Clip Motion Animation</span>
          <div className="flex gap-1 text-[9.5px]">
            {(["in", "out", "combo"] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setAnimTab(t)}
                className={`rounded px-2 py-0.5 uppercase cursor-pointer ${
                  animTab === t ? "bg-[#2d8cff] text-white" : "bg-[#1a1f29] text-[#8a93a2] hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {animTab === "in" &&
            CAPCUT_ANIMATIONS_IN.map(a => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateAnimation({ ...anim, in: a.id })}
                className={`truncate rounded border px-1.5 py-1 text-[10px] cursor-pointer ${
                  anim.in === a.id
                    ? "border-[#2d8cff] bg-[#1b2938] text-white"
                    : "border-[#2c3442] bg-[#181d26] text-[#b4bcc9] hover:border-[#4b566d]"
                }`}
              >
                {a.label}
              </button>
            ))}
          {animTab === "out" &&
            CAPCUT_ANIMATIONS_OUT.map(a => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateAnimation({ ...anim, out: a.id })}
                className={`truncate rounded border px-1.5 py-1 text-[10px] cursor-pointer ${
                  anim.out === a.id
                    ? "border-[#2d8cff] bg-[#1b2938] text-white"
                    : "border-[#2c3442] bg-[#181d26] text-[#b4bcc9] hover:border-[#4b566d]"
                }`}
              >
                {a.label}
              </button>
            ))}
          {animTab === "combo" &&
            CAPCUT_ANIMATIONS_COMBO.map(a => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateAnimation({ ...anim, combo: a.id })}
                className={`truncate rounded border px-1.5 py-1 text-[10px] cursor-pointer ${
                  anim.combo === a.id
                    ? "border-[#2d8cff] bg-[#1b2938] text-white"
                    : "border-[#2c3442] bg-[#181d26] text-[#b4bcc9] hover:border-[#4b566d]"
                }`}
              >
                {a.label}
              </button>
            ))}
        </div>

        {(animTab === "in" || animTab === "out") && (
          <label className="block space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#8a8a8a]">{animTab === "in" ? "In" : "Out"} Duration</span>
              <span className="font-mono text-white">
                {(animTab === "in" ? anim.inDuration : anim.outDuration).toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={2.0}
              step={0.1}
              value={animTab === "in" ? anim.inDuration : anim.outDuration}
              onChange={e =>
                onUpdateAnimation(
                  animTab === "in"
                    ? { ...anim, inDuration: Number(e.target.value) }
                    : { ...anim, outDuration: Number(e.target.value) }
                )
              }
              className="studio-slider w-full"
            />
          </label>
        )}
      </div>

      {/* DRIX Video Masks (8 Shapes + Scale/Position/Invert) */}
      <div className="space-y-2 border-t border-[#272e3b] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-white">Video Mask</span>
          <span className="font-mono text-[10px] text-[#3b9bff]">{m.kind}</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {CAPCUT_MASKS.map(mk => (
            <button
              key={mk.id}
              type="button"
              onClick={() => onUpdateMask({ ...m, kind: mk.id })}
              className={`truncate rounded border px-1 py-1 text-[9.5px] cursor-pointer ${
                m.kind === mk.id
                  ? "border-[#2d8cff] bg-[#1b2938] text-white"
                  : "border-[#2c3442] bg-[#181d26] text-[#b4bcc9] hover:border-[#4b566d]"
              }`}
            >
              {mk.label}
            </button>
          ))}
        </div>
        {m.kind !== "none" && (
          <div className="space-y-1.5 rounded border border-[#2c3442] bg-[#171c24] p-2">
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-[#8a93a2]">Mask Size</span>
                <span className="font-mono">{m.scale}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={120}
                value={m.scale}
                onChange={e => onUpdateMask({ ...m, scale: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[9.5px]">
                  <span className="text-[#8a93a2]">Pos X</span>
                  <span className="font-mono">{m.x}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={m.x}
                  onChange={e => onUpdateMask({ ...m, x: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[9.5px]">
                  <span className="text-[#8a93a2]">Pos Y</span>
                  <span className="font-mono">{m.y}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={m.y}
                  onChange={e => onUpdateMask({ ...m, y: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>
            </div>
            <label className="flex items-center justify-between text-[10.5px] text-[#c2c9d4]">
              <span>Invert Mask</span>
              <input
                type="checkbox"
                checked={m.invert}
                onChange={e => onUpdateMask({ ...m, invert: e.target.checked })}
                className="accent-[#2d8cff]"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

// ── 5. DRIX STUDIO MULTI-TRACK AUDIO MIXER CONSOLE ─────────────────────────
export function DrixAudioMixerPanel({
  a1Volume,
  a1Muted,
  a2Volume,
  a2Muted,
  a3Muted,
  masterMuted,
  onChangeA1Volume,
  onToggleA1Mute,
  onChangeA2Volume,
  onToggleA2Mute,
  onToggleA3Mute,
  onToggleMasterMute
}: {
  a1Volume: number;
  a1Muted: boolean;
  a2Volume: number;
  a2Muted: boolean;
  a3Muted: boolean;
  masterMuted: boolean;
  onChangeA1Volume: (v: number) => void;
  onToggleA1Mute: () => void;
  onChangeA2Volume: (v: number) => void;
  onToggleA2Mute: () => void;
  onToggleA3Mute: () => void;
  onToggleMasterMute: () => void;
}) {
  return (
    <div className="space-y-2.5 rounded-md border border-[#2c3442] bg-[#161b24] p-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Sliders className="h-3.5 w-3.5 text-[#38bdf8]" /> DRIX 4-Bus Studio Mixer
        </span>
        <button
          type="button"
          onClick={onToggleMasterMute}
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9.5px] font-semibold cursor-pointer ${
            masterMuted ? "bg-[#ed1c2b] text-white" : "bg-[#222a38] text-[#c4ccd8] hover:text-white"
          }`}
        >
          {masterMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
          {masterMuted ? "MASTER MUTED" : "MASTER ON"}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1.5 rounded border border-[#283140] bg-[#11151d] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-mono font-semibold text-[#4ade80]">A1 VID</span>
            <button
              type="button"
              onClick={onToggleA1Mute}
              className={`rounded px-1 text-[8.5px] font-bold cursor-pointer ${
                a1Muted ? "bg-[#ed1c2b] text-white" : "bg-[#242c3a] text-[#9ea8b8]"
              }`}
            >
              M
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            value={Math.round(a1Volume * 100)}
            onChange={e => onChangeA1Volume(Number(e.target.value) / 100)}
            className="studio-slider w-full"
          />
          <div className="text-center font-mono text-[9.5px] text-[#cfd6e3]">{Math.round(a1Volume * 100)}%</div>
        </div>

        <div className="space-y-1.5 rounded border border-[#283140] bg-[#11151d] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-mono font-semibold text-[#38bdf8]">A2 MUS</span>
            <button
              type="button"
              onClick={onToggleA2Mute}
              className={`rounded px-1 text-[8.5px] font-bold cursor-pointer ${
                a2Muted ? "bg-[#ed1c2b] text-white" : "bg-[#242c3a] text-[#9ea8b8]"
              }`}
            >
              M
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(a2Volume * 100)}
            onChange={e => onChangeA2Volume(Number(e.target.value) / 100)}
            className="studio-slider w-full"
          />
          <div className="text-center font-mono text-[9.5px] text-[#cfd6e3]">{Math.round(a2Volume * 100)}%</div>
        </div>

        <div className="space-y-1.5 rounded border border-[#283140] bg-[#11151d] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-mono font-semibold text-[#f59e0b]">A3 SFX</span>
            <button
              type="button"
              onClick={onToggleA3Mute}
              className={`rounded px-1 text-[8.5px] font-bold cursor-pointer ${
                a3Muted ? "bg-[#ed1c2b] text-white" : "bg-[#242c3a] text-[#9ea8b8]"
              }`}
            >
              M
            </button>
          </div>
          <div className="flex h-4 items-center justify-center font-mono text-[9px] text-[#8d97a8]">
            {a3Muted ? "MUTED" : "ACTIVE"}
          </div>
          <div className="text-center font-mono text-[9.5px] text-[#cfd6e3]">0 dB</div>
        </div>
      </div>
    </div>
  );
}

// ── 6. DRIX STUDIO QUICK-EDIT & AUTOMATION SUITE (100% DRIX BRANDED) ───────
export function CapCutAutoSuitePanel({
  hasSelected,
  hasClips,
  transcribing,
  analyzingBeats,
  beatCount,
  estimatedBpm,
  analyzingScenes,
  hasCaptions,
  voiceEffect,
  reduceNoise,
  normalizeLoudness,
  onAutoViralEdit,
  onAutoCaptions,
  onSplitViralCaptions,
  onAutoBeatDetect,
  onAutoCutToBeats,
  onAutoVelocity,
  onAutoReframe,
  onAutoCutout,
  onAutoColorEnhance,
  onAutoSceneSplit,
  onAutoDynamicZoom,
  onAutoVoiceEnhance,
  onSelectVoiceEffect,
  onToggleReduceNoise,
  onToggleNormalize
}: {
  hasSelected: boolean;
  hasClips: boolean;
  transcribing: boolean;
  analyzingBeats: boolean;
  beatCount: number;
  estimatedBpm: number;
  analyzingScenes: boolean;
  hasCaptions: boolean;
  voiceEffect: VoiceEffectPreset;
  reduceNoise: boolean;
  normalizeLoudness: boolean;
  onAutoViralEdit: () => void;
  onAutoCaptions: () => void;
  onSplitViralCaptions: () => void;
  onAutoBeatDetect: () => void;
  onAutoCutToBeats: () => void;
  onAutoVelocity: () => void;
  onAutoReframe: (aspect: AspectRatio) => void;
  onAutoCutout: () => void;
  onAutoColorEnhance: () => void;
  onAutoSceneSplit: () => void;
  onAutoDynamicZoom: () => void;
  onAutoVoiceEnhance: () => void;
  onSelectVoiceEffect: (effect: VoiceEffectPreset) => void;
  onToggleReduceNoise: (val: boolean) => void;
  onToggleNormalize: (val: boolean) => void;
}) {
  return (
    <div className="space-y-3 border-b border-[#272e3b] pb-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[12.5px] font-semibold text-white">DRIX Studio Quick-Edit Suite</div>
          <p className="text-[10.5px] text-[#838d9c]">
            Deterministic studio DSP, pixel analysis &amp; motion presets (undoable with Ctrl+Z).
          </p>
        </div>
        <Sliders className="h-4 w-4 text-[#2d8cff]" />
      </div>

      {/* 1-Click DRIX Studio Polish */}
      <button
        type="button"
        disabled={!hasClips}
        onClick={onAutoViralEdit}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-[#ed1c2b] to-[#2d8cff] px-3 text-[12px] font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-40 cursor-pointer"
      >
        <Zap className="h-4 w-4" /> 1-Click DRIX Studio Polish
      </button>

      {/* Core Production Tools Grid */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={!hasSelected || transcribing}
          onClick={onAutoCaptions}
          className="flex items-center gap-1.5 rounded-md border border-[#323d50] bg-[#1b2230] px-2.5 py-2 text-left text-[11px] font-medium text-white hover:border-[#2d8cff] disabled:opacity-40 cursor-pointer"
        >
          <Captions className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
          <span>{transcribing ? "Transcribing…" : "Auto Captions"}</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected}
          onClick={onAutoCutout}
          className="flex items-center gap-1.5 rounded-md border border-[#323d50] bg-[#1b2230] px-2.5 py-2 text-left text-[11px] font-medium text-white hover:border-[#2d8cff] disabled:opacity-40 cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5 shrink-0 text-[#a855f7]" />
          <span>Subject Cutout</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected}
          onClick={onAutoColorEnhance}
          className="flex items-center gap-1.5 rounded-md border border-[#323d50] bg-[#1b2230] px-2.5 py-2 text-left text-[11px] font-medium text-white hover:border-[#2d8cff] disabled:opacity-40 cursor-pointer"
        >
          <Sliders className="h-3.5 w-3.5 shrink-0 text-[#facc15]" />
          <span>Auto Color Balance</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected}
          onClick={onAutoVelocity}
          className="flex items-center gap-1.5 rounded-md border border-[#323d50] bg-[#1b2230] px-2.5 py-2 text-left text-[11px] font-medium text-white hover:border-[#2d8cff] disabled:opacity-40 cursor-pointer"
        >
          <Activity className="h-3.5 w-3.5 shrink-0 text-[#fb7185]" />
          <span>Velocity Ramp</span>
        </button>

        <button
          type="button"
          disabled={!hasClips}
          onClick={onAutoDynamicZoom}
          className="flex items-center gap-1.5 rounded-md border border-[#323d50] bg-[#1b2230] px-2.5 py-2 text-left text-[11px] font-medium text-white hover:border-[#2d8cff] disabled:opacity-40 cursor-pointer"
        >
          <Film className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
          <span>Dynamic Zoom</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected || analyzingScenes}
          onClick={onAutoSceneSplit}
          className="flex items-center gap-1.5 rounded-md border border-[#323d50] bg-[#1b2230] px-2.5 py-2 text-left text-[11px] font-medium text-white hover:border-[#2d8cff] disabled:opacity-40 cursor-pointer"
        >
          <Scissors className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" />
          <span>{analyzingScenes ? "Scanning…" : "Scene Split"}</span>
        </button>
      </div>

      {hasCaptions && (
        <button
          type="button"
          onClick={onSplitViralCaptions}
          className="flex h-7 w-full items-center justify-center gap-1.5 rounded border border-[#364459] bg-[#172334] text-[10.5px] font-medium text-[#b9d9ff] hover:bg-[#1f314a] cursor-pointer"
        >
          <Captions className="h-3 w-3" /> Split Captions into 3-Word Punch Chunks
        </button>
      )}

      {/* Beat Sync */}
      <div className="space-y-2 rounded-md border border-[#2c3442] bg-[#1a202b] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <AudioWaveform className="h-3.5 w-3.5 text-[#38bdf8]" /> Beat Sync &amp; Markers
          </span>
          {beatCount > 0 && (
            <span className="font-mono text-[9.5px] text-[#4ade80]">
              {beatCount} beats{estimatedBpm ? ` · ~${estimatedBpm} BPM` : ""}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!hasClips || analyzingBeats}
            onClick={onAutoBeatDetect}
            className="h-7 rounded border border-[#3a4b62] bg-[#1d2c3f] text-[10.5px] font-medium text-white hover:bg-[#263b54] disabled:opacity-40 cursor-pointer"
          >
            {analyzingBeats ? "Detecting…" : "Detect Beats"}
          </button>
          <button
            type="button"
            disabled={!hasSelected || beatCount === 0}
            onClick={onAutoCutToBeats}
            className="h-7 rounded bg-[#b83b44] text-[10.5px] font-medium text-white hover:bg-[#ca4a53] disabled:opacity-40 cursor-pointer"
          >
            Cut Clips to Beats
          </button>
        </div>
      </div>

      {/* Subject Reframe */}
      <div className="space-y-1.5 rounded-md border border-[#2c3442] bg-[#1a202b] p-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Crop className="h-3.5 w-3.5 text-[#f59e0b]" /> Auto Reframe (Subject Center + Blur Fill)
        </div>
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              ["9:16", "9:16 Vert"],
              ["4:5", "4:5 Feed"],
              ["1:1", "1:1 Sq"],
              ["16:9", "16:9 Wide"]
            ] as Array<[AspectRatio, string]>
          ).map(([ar, label]) => (
            <button
              key={ar}
              type="button"
              disabled={!hasSelected}
              onClick={() => onAutoReframe(ar)}
              className="rounded border border-[#343f52] bg-[#141923] py-1 text-[9.5px] font-medium text-[#d8dfe9] hover:border-[#2d8cff] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* DRIX Studio Voice FX */}
      <div className="space-y-2 rounded-md border border-[#2c3442] bg-[#1a202b] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Mic className="h-3.5 w-3.5 text-[#34d399]" /> DRIX Studio Voice FX
          </span>
          <button
            type="button"
            disabled={!hasSelected}
            onClick={onAutoVoiceEnhance}
            className="rounded bg-[#1e4633] px-2 py-0.5 text-[9.5px] font-medium text-[#86efac] hover:bg-[#255940] disabled:opacity-40 cursor-pointer"
          >
            Studio Vocal
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {CAPCUT_VOICE_EFFECTS.map(ve => (
            <button
              key={ve.id}
              type="button"
              disabled={!hasSelected}
              onClick={() => onSelectVoiceEffect(ve.id)}
              title={ve.desc}
              className={`truncate rounded border px-1.5 py-1 text-[9.5px] cursor-pointer disabled:opacity-40 ${
                voiceEffect === ve.id
                  ? "border-[#2d8cff] bg-[#1b2938] text-white"
                  : "border-[#2d3645] bg-[#141923] text-[#adb6c4] hover:text-white"
              }`}
            >
              {ve.label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-[#b4bcc9]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={reduceNoise}
              disabled={!hasSelected}
              onChange={e => onToggleReduceNoise(e.target.checked)}
              className="accent-[#2d8cff]"
            />
            <span>Reduce Noise</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={normalizeLoudness}
              disabled={!hasSelected}
              onChange={e => onToggleNormalize(e.target.checked)}
              className="accent-[#2d8cff]"
            />
            <Volume2 className="h-3 w-3 text-[#7f8a9c]" />
            <span>Auto Loudness</span>
          </label>
        </div>
      </div>
    </div>
  );
}
