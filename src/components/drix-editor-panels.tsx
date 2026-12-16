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
  VolumeX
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
  DRIX_ANIMATIONS_COMBO,
  DRIX_ANIMATIONS_IN,
  DRIX_ANIMATIONS_OUT,
  DRIX_BLEND_MODES,
  DRIX_FILTERS,
  DRIX_MASKS,
  DRIX_SFX_LIBRARY,
  DRIX_SPEED_CURVES,
  DRIX_STICKERS,
  DRIX_TRANSITIONS,
  DRIX_VIDEO_EFFECTS,
  DRIX_VOICE_EFFECTS,
  DRIX_CROP_PRESETS,
  sampleSpeedCurvePoints,
  type DrixSfxId,
  type DrixStickerDef,
  type StickerCategory,
  type TransitionCategory
} from "@/lib/drix-engine";
import { DrixVectorIcon } from "@/components/drix-vector-graphic";
import { TransitionLivePreview } from "@/components/drix-transition-preview";

// ── 1. DRIX TRANSITIONS BIN (31 CATEGORIZED + REAL-LIFE LIVE A->B PREVIEW STAGE + APPLY ALL) ──
export function DrixTransitionsBin({
  selectedName,
  transitionIn,
  transitionDuration,
  hasClips,
  frameAUrl,
  frameBUrl,
  labelA,
  labelB,
  onSelectTransition,
  onChangeDuration,
  onApplyToAll,
  onPreviewCut
}: {
  selectedName?: string;
  transitionIn?: TransitionKind;
  transitionDuration: number;
  hasClips: boolean;
  frameAUrl?: string | null;
  frameBUrl?: string | null;
  labelA?: string;
  labelB?: string;
  onSelectTransition: (kind: TransitionKind) => void;
  onChangeDuration: (sec: number) => void;
  onApplyToAll: (kind: TransitionKind, duration: number) => void;
  onPreviewCut?: () => void;
}) {
  const [cat, setCat] = useState<"All" | TransitionCategory>("All");
  const [hoveredKind, setHoveredKind] = useState<TransitionKind | null>(null);
  const [manualScrub, setManualScrub] = useState<number | null>(null);
  const categories: Array<"All" | TransitionCategory> = [
    "All",
    "Basic",
    "Camera",
    "Slide & Wipe",
    "Glitch & Blur",
    "Mask & Shape"
  ];
  const items =
    cat === "All" ? DRIX_TRANSITIONS : DRIX_TRANSITIONS.filter(t => t.category === cat);

  const previewKind: TransitionKind =
    hoveredKind ?? (transitionIn && transitionIn !== "none" ? transitionIn : "split-vertical");
  const previewDef = DRIX_TRANSITIONS.find(t => t.id === previewKind) ?? DRIX_TRANSITIONS[1];

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#0a0a0a] p-2.5">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em] text-[#999999]">
        <span>Transitions ({DRIX_TRANSITIONS.length})</span>
        <span className="text-[10px] font-medium normal-case tracking-normal text-[#dcdcdc]">
          {selectedName ? (transitionIn ?? "None") : "Previewing"}
        </span>
      </div>

      {/* Real-Life Animated A -> B Transition Demonstration Stage */}
      <div className="space-y-1.5 rounded-[3px] border border-[#242424] bg-[#060606] p-2">
        <div className="flex items-center justify-between gap-1 text-[10px]">
          <span className="truncate font-semibold text-white">
            {previewDef.label}
          </span>
          <span className="shrink-0 rounded-[2px] bg-[#1a1a1a] px-1.5 py-0.5 text-[9px] font-semibold text-[#ed1c2b]">
            {hoveredKind ? "Hover Preview" : "Active Cut"}
          </span>
        </div>
        <TransitionLivePreview
          kind={previewKind}
          durationSec={transitionDuration}
          frameAUrl={frameAUrl}
          frameBUrl={frameBUrl}
          labelA={labelA}
          labelB={labelB}
          animate={manualScrub === null}
          controlledProgress={manualScrub}
        />
        <div className="text-[9.5px] leading-snug text-[#8a8a8a]">{previewDef.desc}</div>

        {/* Interactive Frame-by-Frame Transition Scrub Slider */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <span className="shrink-0 text-[9.5px] text-[#808080]">Scrub</span>
          <input
            type="range"
            min={0}
            max={100}
            value={manualScrub !== null ? Math.round(manualScrub * 100) : 50}
            onChange={e => setManualScrub(Number(e.target.value) / 100)}
            className="studio-slider flex-1"
            title="Drag to inspect transition frame-by-frame (0% Clip A -> 100% Clip B)"
          />
          {manualScrub !== null && (
            <button
              type="button"
              onClick={() => setManualScrub(null)}
              className="shrink-0 rounded-[2px] border border-[#2a2a2a] bg-[#141414] px-1.5 py-0.5 text-[9px] font-medium text-white hover:border-[#ed1c2b] cursor-pointer"
            >
              Auto
            </button>
          )}
        </div>

        {hasClips && onPreviewCut && (
          <button
            type="button"
            onClick={onPreviewCut}
            className="flex h-6 w-full items-center justify-center gap-1.5 rounded-[2px] bg-[#c91522] text-[10.5px] font-semibold text-white hover:bg-[#ed1c2b] cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" />
            Play Cut Live on Monitor
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        {categories.map(c => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
              cat === c
                ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                : "border-[#222222] bg-[#121212] text-[#969696] hover:border-[#383838] hover:text-white"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {selectedName && (
        <div className="space-y-2 rounded-[3px] border border-[#222222] bg-[#111111] p-2">
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#9e9e9e]">Duration</span>
              <span className="tabular-nums text-[#eaeaea]">{transitionDuration.toFixed(1)}s</span>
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
            className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[3px] border border-[#2c2c2c] bg-[#181818] text-[11px] font-medium text-[#f0f0f0] hover:border-[#ed1c2b] hover:bg-[#222222] disabled:opacity-40 cursor-pointer"
          >
            Apply &quot;{transitionIn ?? "none"}&quot; to all clips
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5">
        {items.map(tr => {
          const active = transitionIn === tr.id;
          const isHover = hoveredKind === tr.id;
          return (
            <button
              key={tr.id}
              type="button"
              disabled={!selectedName}
              onMouseEnter={() => setHoveredKind(tr.id)}
              onMouseLeave={() => setHoveredKind(prev => (prev === tr.id ? null : prev))}
              onClick={() => onSelectTransition(tr.id)}
              title={`${tr.label}: ${tr.desc} — Hover to watch live A → B preview, click to apply`}
              className={`group flex flex-col justify-between overflow-hidden rounded-[3px] border p-1.5 text-left disabled:opacity-35 cursor-pointer ${
                active
                  ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                  : "border-[#222222] bg-[#111111] text-[#e0e0e0] hover:border-[#ed1c2b]/70"
              }`}
            >
              <TransitionLivePreview
                kind={tr.id}
                durationSec={0.85}
                frameAUrl={frameAUrl}
                frameBUrl={frameBUrl}
                compact
                animate={isHover || active}
                className="mb-1.5 border border-white/10"
              />
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-[10.5px] font-medium">{tr.label}</span>
                <span className="shrink-0 text-[8.5px] font-semibold uppercase text-[#8c8c8c]">
                  {tr.short}
                </span>
              </div>
              <span className="truncate text-[9px] text-[#7a7a7a]">{tr.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── 2. DRIX OPTICAL EFFECTS (24) + COLOR LOOKS (20) + PORTRAIT RETOUCH ─────
export function DrixEffectsFiltersBin({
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

  const tags = ["All", "Optical", "Film", "Signal", "Lens", "Cinema", "Portrait"];
  const visibleEffects =
    fxTag === "All"
      ? DRIX_VIDEO_EFFECTS
      : DRIX_VIDEO_EFFECTS.filter(e => e.tag === fxTag || e.tag === "Reset");

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#0a0a0a] p-2.5">
      <div className="grid grid-cols-3 gap-1 rounded-[3px] border border-[#222222] bg-[#060606] p-0.5 text-[11px]">
        {(
          [
            { id: "effects", label: `Optics (${DRIX_VIDEO_EFFECTS.length})` },
            { id: "filters", label: `Looks (${DRIX_FILTERS.length})` },
            { id: "beauty", label: "Retouch" }
          ] as const
        ).map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-[2px] py-1 font-medium cursor-pointer ${
              subTab === t.id ? "bg-[#c91522] text-white" : "text-[#8e8e8e] hover:text-white"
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
                className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                  fxTag === t
                    ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                    : "border-[#222222] bg-[#121212] text-[#969696] hover:text-white"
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
                  className={`flex flex-col justify-between rounded-[3px] border p-2 text-left disabled:opacity-35 cursor-pointer ${
                    active
                      ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                      : "border-[#222222] bg-[#121212] text-[#dce0e8] hover:border-[#424957]"
                  }`}
                >
                  <span className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#838b99]">
                    {fx.tag}
                  </span>
                  <span className="mt-1 truncate text-[11px] font-medium">{fx.name}</span>
                </button>
              );
            })}
          </div>

          {hasSelected && effects && (
            <div className="space-y-2 border-t border-[#1e1e1e] pt-2.5">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#999999]">
                  Camera Motion Optics
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ["none", "Still"],
                      ["shake", "Handheld"],
                      ["strobe", "Strobe"],
                      ["heartbeat", "Pulse"],
                      ["glitch-jitter", "Signal"],
                      ["vhs-scan", "Scanline"],
                      ["mirror-split", "Split"]
                    ] as Array<[ClipEffectMotion, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateEffects({ ...effects, preset: "Custom", motion: id })}
                      className={`rounded-[3px] border py-1 text-[10px] font-medium cursor-pointer ${
                        (effects.motion ?? "none") === id
                          ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                          : "border-[#222222] bg-[#121212] text-[#9c9c9c] hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {(
                [
                  { key: "clarity", label: "Clarity / Detail", min: 0, max: 100, step: 1 },
                  { key: "fade", label: "Matte Film Fade", min: 0, max: 100, step: 1 },
                  { key: "vignette", label: "Vignette", min: 0, max: 100, step: 1 },
                  { key: "glow", label: "Halation Bloom", min: 0, max: 100, step: 1 },
                  { key: "blur", label: "Lens Blur", min: 0, max: 12, step: 0.2 },
                  { key: "grain", label: "35mm Grain", min: 0, max: 100, step: 1 },
                  { key: "chromatic", label: "Chromatic Fringe", min: 0, max: 100, step: 1 }
                ] as const
              ).map(ctrl => (
                <label key={ctrl.key} className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#9e9e9e]">{ctrl.label}</span>
                    <span className="tabular-nums text-[#e8ecf2]">{effects[ctrl.key] ?? 0}</span>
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
            <label className="block space-y-1 rounded-[3px] border border-[#222222] bg-[#111111] p-2.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9e9e9e]">Look Intensity</span>
                <span className="tabular-nums text-[#eef1f6]">{effects.filterIntensity ?? 100}%</span>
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
            {DRIX_FILTERS.map(f => {
              const active = color?.preset === f.name;
              const exists = f.name in COLOR_PRESETS;
              return (
                <button
                  key={f.name}
                  type="button"
                  disabled={!hasSelected || !exists}
                  onClick={() => onApplyFilter(f.name)}
                  className={`flex items-center gap-2 rounded-[3px] border p-2 text-left disabled:opacity-35 cursor-pointer ${
                    active
                      ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                      : "border-[#222222] bg-[#121212] text-[#dce0e8] hover:border-[#424957]"
                  }`}
                >
                  <span
                    className="h-6 w-3.5 shrink-0 rounded-[2px] border border-white/15"
                    style={{ background: f.swatch }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-medium">{f.name}</div>
                    <div className="text-[10px] text-[#7e8796]">{f.category}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "beauty" && (
        <div className="space-y-2.5">
          <div className="rounded-[3px] border border-[#222222] bg-[#111111] p-2.5 text-[11px] leading-relaxed text-[#9e9e9e]">
            Portrait diffusion softens skin micro-contrast and balances key-light highlights in real time and export.
          </div>
          {hasSelected && effects ? (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#9e9e9e]">Skin Diffusion</span>
                  <span className="tabular-nums text-white">{effects.skinSmooth ?? 0}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={effects.skinSmooth ?? 0}
                  onChange={e =>
                    onUpdateEffects({
                      ...effects,
                      preset: "Portrait Diffusion",
                      skinSmooth: Number(e.target.value)
                    })
                  }
                  className="studio-slider w-full"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#9e9e9e]">Soft Key Glow</span>
                  <span className="tabular-nums text-white">{effects.glow}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={effects.glow}
                  onChange={e =>
                    onUpdateEffects({ ...effects, preset: "Portrait Diffusion", glow: Number(e.target.value) })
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
                  className="h-7 rounded-[3px] border border-[#3a4150] bg-[#161616] text-[11px] font-medium text-white hover:bg-[#2c3240] cursor-pointer"
                >
                  Natural Retouch
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEffects({ ...effects, preset: "None", skinSmooth: 0, glow: 0 })
                  }
                  className="h-7 rounded-[3px] border border-[#2d323d] bg-[#1b1e25] text-[11px] text-[#b0b0b0] hover:text-white cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          ) : (
            <p className="py-4 text-center text-[11px] text-[#7e8796]">Select a clip to apply Retouch.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── 3. DRIX VECTOR OVERLAYS (36) + STUDIO SOUND FX (12) BIN ────────────────
export function DrixStickersSfxBin({
  onAddSticker,
  onPreviewSfx,
  onAddSfxToTimeline
}: {
  onAddSticker: (sticker: DrixStickerDef) => void;
  onPreviewSfx: (sfxId: DrixSfxId) => void;
  onAddSfxToTimeline: (sfxId: DrixSfxId, label: string, durationSec: number) => void;
}) {
  const [tab, setTab] = useState<"stickers" | "sfx">("stickers");
  const [cat, setCat] = useState<"All" | StickerCategory>("All");
  const cats: Array<"All" | StickerCategory> = [
    "All",
    "Social & CTA",
    "Broadcast & REC",
    "Motion Callouts",
    "Badges & Marks"
  ];
  const visibleStickers =
    cat === "All" ? DRIX_STICKERS : DRIX_STICKERS.filter(s => s.category === cat);

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#0a0a0a] p-2.5">
      <div className="grid grid-cols-2 gap-1 rounded-[3px] border border-[#222222] bg-[#060606] p-0.5 text-[11px]">
        <button
          type="button"
          onClick={() => setTab("stickers")}
          className={`rounded-[2px] py-1 font-medium cursor-pointer ${
            tab === "stickers" ? "bg-[#c91522] text-white" : "text-[#8e8e8e] hover:text-white"
          }`}
        >
          Overlays ({DRIX_STICKERS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("sfx")}
          className={`rounded-[2px] py-1 font-medium cursor-pointer ${
            tab === "sfx" ? "bg-[#c91522] text-white" : "text-[#8e8e8e] hover:text-white"
          }`}
        >
          Sound FX ({DRIX_SFX_LIBRARY.length})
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
                className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                  cat === c
                    ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                    : "border-[#222222] bg-[#121212] text-[#969696] hover:text-white"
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
                className="flex flex-col items-center justify-center gap-1.5 rounded-[3px] border border-[#222222] bg-[#111111] px-2 py-2.5 text-center hover:border-[#ed1c2b] hover:bg-[#232731] cursor-pointer"
              >
                {stk.badgeText ? (
                  <span
                    style={{
                      backgroundColor: stk.bgColor || "#c91522",
                      color: stk.textColor || "#ffffff"
                    }}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-[3px] border border-white/15 px-2 py-1 text-[10px] font-semibold tracking-[0.04em]"
                  >
                    <DrixVectorIcon
                      kind={stk.iconKind}
                      className="h-3 w-3 shrink-0"
                      color={stk.textColor || "#ffffff"}
                    />
                    <span className="truncate">{stk.badgeText}</span>
                  </span>
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#252525] bg-[#070707]">
                    <DrixVectorIcon
                      kind={stk.iconKind}
                      className="h-4 w-4"
                      color={stk.textColor || "#f5f6f8"}
                    />
                  </span>
                )}
                <span className="max-w-full truncate text-[10px] font-medium text-[#b5bcc9]">
                  {stk.label}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "sfx" && (
        <div className="space-y-1.5">
          <div className="text-[11px] text-[#8e96a5]">
            Studio sound effects — preview or drop onto A2/A3 at the playhead.
          </div>
          {DRIX_SFX_LIBRARY.map(sfx => (
            <div
              key={sfx.id}
              className="flex items-center justify-between gap-1.5 rounded-[3px] border border-[#222222] bg-[#111111] px-2.5 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-[11px] font-medium text-[#eceff4]">{sfx.label}</div>
                <div className="text-[10px] text-[#7e8796]">
                  {sfx.category} · <span className="tabular-nums">{sfx.durationSec.toFixed(2)}s</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onPreviewSfx(sfx.id)}
                  title="Preview sound effect"
                  className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-[#2a2a2a] bg-[#0a0a0a] text-[#c5ccd8] hover:border-[#555e70] hover:text-white cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddSfxToTimeline(sfx.id, sfx.label, sfx.durationSec)}
                  title="Add SFX to timeline at playhead"
                  className="flex h-6 items-center gap-0.5 rounded-[3px] bg-[#c91522] px-2 text-[10px] font-medium text-white hover:bg-[#ed1c2b] cursor-pointer"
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
export function DrixClipControls({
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
    <div className="space-y-3.5 border-t border-[#1e1e1e] pt-3.5">
      {/* Multi-Point Keyframe Diamond Editor */}
      <div className="space-y-2 rounded-[4px] border border-[#222222] bg-[#0b0b0b] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Diamond className="h-3.5 w-3.5 text-[#c8d0dc]" /> Keyframes ({kfPoints.length})
          </span>
          {kfPoints.length > 0 && (
            <button
              type="button"
              onClick={onClearKeyframes}
              className="text-[10px] text-[#8d96a5] hover:text-[#ed1c2b] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <p className="text-[11px] leading-snug text-[#8b93a2]">
          Position the playhead, adjust Scale, Position, Rotation, or Opacity, then stamp a keyframe.
        </p>
        <div className="flex items-center gap-1.5">
          <select
            value={kfEasing}
            onChange={e => setKfEasing(e.target.value as KeyframeEasing)}
            aria-label="Keyframe easing"
            className="h-7 rounded-[3px] border border-[#262626] bg-[#060606] px-2 text-[11px] text-white cursor-pointer"
          >
            <option value="ease-in-out">Ease In-Out</option>
            <option value="ease-out">Ease Out</option>
            <option value="ease-in">Ease In</option>
            <option value="linear">Linear</option>
          </select>
          <button
            type="button"
            onClick={() => onAddKeyframeAtPlayhead(kfEasing)}
            className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-[#c91522] px-2 text-[11px] font-medium text-white hover:bg-[#ed1c2b] cursor-pointer"
          >
            <Diamond className="h-3 w-3" /> Stamp @ <span className="tabular-nums">{clipElapsedSec.toFixed(1)}s</span>
          </button>
        </div>

        {kfPoints.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => {
                  const prev = [...kfPoints].reverse().find(pt => pt.time < clipElapsedSec - 0.05);
                  if (prev) onSeekToClipOffset(prev.time);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-[3px] border border-[#252525] bg-[#060606] py-1 text-[10px] font-medium text-[#cccccc] hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = kfPoints.find(pt => pt.time > clipElapsedSec + 0.05);
                  if (next) onSeekToClipOffset(next.time);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-[3px] border border-[#252525] bg-[#060606] py-1 text-[10px] font-medium text-[#cccccc] hover:text-white cursor-pointer"
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            <div className="max-h-24 space-y-1 overflow-y-auto pr-0.5">
              {kfPoints.map(pt => (
                <div
                  key={pt.id}
                  className="flex items-center justify-between rounded-[3px] border border-[#222222] bg-[#060606] px-2 py-1 text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() => onSeekToClipOffset(pt.time)}
                    className="flex items-center gap-1.5 text-left tabular-nums text-[#e5ecf6] hover:text-[#ed1c2b] cursor-pointer"
                  >
                    <span className="text-[#ed1c2b]">◆</span>
                    <span>{pt.time.toFixed(2)}s</span>
                    <span className="text-[#8891a0]">
                      {Math.round(pt.scale)}% · {Math.round(pt.rotation)}°
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteKeyframe(pt.id)}
                    className="text-[#7e8796] hover:text-[#ed1c2b] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Clip Actions: Reverse, Mirror, Flip V, Blend Mode */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold text-white">
          <span>Clip Actions &amp; Blend</span>
          <span className="text-[10px] font-medium text-[#969696]">{blendMode ?? "Normal"}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onToggleReverse}
            className={`flex h-7 items-center justify-center gap-1 rounded-[3px] border text-[11px] font-medium cursor-pointer ${
              reversed
                ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                : "border-[#252525] bg-[#111111] text-[#c8cdd6] hover:border-[#3a3a3a]"
            }`}
          >
            <Rewind className="h-3 w-3" /> {reversed ? "Reversed" : "Reverse"}
          </button>
          <button
            type="button"
            onClick={() => onUpdateTransform({ flipH: !flipH })}
            className={`flex h-7 items-center justify-center gap-1 rounded-[3px] border text-[11px] font-medium cursor-pointer ${
              flipH
                ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                : "border-[#252525] bg-[#111111] text-[#c8cdd6] hover:border-[#3a3a3a]"
            }`}
          >
            <FlipHorizontal className="h-3 w-3" /> Mirror
          </button>
          <button
            type="button"
            onClick={() => onUpdateTransform({ flipV: !flipV })}
            className={`flex h-7 items-center justify-center gap-1 rounded-[3px] border text-[11px] font-medium cursor-pointer ${
              flipV
                ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                : "border-[#252525] bg-[#111111] text-[#c8cdd6] hover:border-[#3a3a3a]"
            }`}
          >
            <FlipVertical className="h-3 w-3" /> Flip V
          </button>
        </div>

        <label className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#949494]">Blend Mode</span>
          <select
            value={blendMode ?? "normal"}
            onChange={e => onUpdateTransform({ blendMode: e.target.value as BlendMode })}
            className="h-7 rounded-[3px] border border-[#262626] bg-[#060606] px-2 text-[11px] text-white cursor-pointer"
          >
            {DRIX_BLEND_MODES.map(bm => (
              <option key={bm.id} value={bm.id}>
                {bm.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Interactive Crop & Cinema Framing */}
      <div className="space-y-2 border-t border-[#1e1e1e] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Crop className="h-3.5 w-3.5 text-[#bdbdbd]" /> Precision Crop &amp; Framing
          </span>
          {(c.top > 0 || c.right > 0 || c.bottom > 0 || c.left > 0) && (
            <button
              type="button"
              onClick={() => onUpdateCrop({ ...DEFAULT_CLIP_CROP })}
              className="text-[10px] text-[#c8d0dc] hover:text-white hover:underline cursor-pointer"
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
              className="truncate rounded-[3px] border border-[#222222] bg-[#111111] px-1 py-1 text-[10px] font-medium text-[#bcc4d2] hover:border-[#ed1c2b] hover:text-white cursor-pointer"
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
              <div className="flex justify-between text-[10px]">
                <span className="text-[#949494]">{label}</span>
                <span className="tabular-nums text-[#ececec]">{c[edge]}%</span>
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

      {/* Speed Ramp Curves + Live SVG Curve Visualizer */}
      <div className="space-y-1.5 border-t border-[#1e1e1e] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-white">Speed Ramp Curve</span>
          <span className="text-[10px] font-medium text-[#969696]">{speedCurve}</span>
        </div>
        <div className="relative h-14 w-full overflow-hidden rounded-[3px] border border-[#222222] bg-[#0e1015] p-1">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <line x1="0" y1="76" x2="100" y2="76" stroke="#282d38" strokeWidth="1" strokeDasharray="3 3" />
            <polyline fill="none" stroke="#e5e9f0" strokeWidth="2.2" points={svgPolyline} />
            <line x1={playProgressPct} y1="0" x2={playProgressPct} y2="100" stroke="#ed1c2b" strokeWidth="1.5" />
          </svg>
          <span className="pointer-events-none absolute right-1.5 top-0.5 tabular-nums text-[9px] text-[#7c7c7c]">
            3.2×
          </span>
          <span className="pointer-events-none absolute bottom-0.5 right-1.5 tabular-nums text-[9px] text-[#7c7c7c]">
            0.3×
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {DRIX_SPEED_CURVES.map(sc => (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectSpeedCurve(sc.id)}
              className={`rounded-[3px] border px-1.5 py-1 text-left cursor-pointer ${
                speedCurve === sc.id
                  ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                  : "border-[#222222] bg-[#111111] text-[#b5b5b5] hover:border-[#3a3a3a]"
              }`}
            >
              <div className="truncate text-[10px] font-medium">{sc.label}</div>
              <div className="truncate text-[10px] text-[#7d8696]">{sc.badge}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Motion Animations (In / Out / Combo) */}
      <div className="space-y-2 border-t border-[#1e1e1e] pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-white">Clip Motion</span>
          <div className="flex gap-1 text-[10px]">
            {(["in", "out", "combo"] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setAnimTab(t)}
                className={`rounded-[3px] px-2 py-0.5 font-medium uppercase cursor-pointer ${
                  animTab === t ? "bg-[#c91522] text-white" : "bg-[#111111] text-[#8e8e8e] hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {animTab === "in" &&
            DRIX_ANIMATIONS_IN.map(a => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateAnimation({ ...anim, in: a.id })}
                className={`truncate rounded-[3px] border px-1.5 py-1 text-[10px] font-medium cursor-pointer ${
                  anim.in === a.id
                    ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                    : "border-[#222222] bg-[#111111] text-[#b5b5b5] hover:border-[#3a3a3a]"
                }`}
              >
                {a.label}
              </button>
            ))}
          {animTab === "out" &&
            DRIX_ANIMATIONS_OUT.map(a => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateAnimation({ ...anim, out: a.id })}
                className={`truncate rounded-[3px] border px-1.5 py-1 text-[10px] font-medium cursor-pointer ${
                  anim.out === a.id
                    ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                    : "border-[#222222] bg-[#111111] text-[#b5b5b5] hover:border-[#3a3a3a]"
                }`}
              >
                {a.label}
              </button>
            ))}
          {animTab === "combo" &&
            DRIX_ANIMATIONS_COMBO.map(a => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateAnimation({ ...anim, combo: a.id })}
                className={`truncate rounded-[3px] border px-1.5 py-1 text-[10px] font-medium cursor-pointer ${
                  anim.combo === a.id
                    ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                    : "border-[#222222] bg-[#111111] text-[#b5b5b5] hover:border-[#3a3a3a]"
                }`}
              >
                {a.label}
              </button>
            ))}
        </div>

        {(animTab === "in" || animTab === "out") && (
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#949494]">{animTab === "in" ? "In" : "Out"} Duration</span>
              <span className="tabular-nums text-white">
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

      {/* Video Masks (8 Shapes + Scale/Position/Invert) */}
      <div className="space-y-2 border-t border-[#1e1e1e] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-white">Video Mask</span>
          <span className="text-[10px] font-medium text-[#969696]">{m.kind}</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {DRIX_MASKS.map(mk => (
            <button
              key={mk.id}
              type="button"
              onClick={() => onUpdateMask({ ...m, kind: mk.id })}
              className={`truncate rounded-[3px] border px-1 py-1 text-[10px] font-medium cursor-pointer ${
                m.kind === mk.id
                  ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                  : "border-[#222222] bg-[#111111] text-[#b5b5b5] hover:border-[#3a3a3a]"
              }`}
            >
              {mk.label}
            </button>
          ))}
        </div>
        {m.kind !== "none" && (
          <div className="space-y-1.5 rounded-[3px] border border-[#222222] bg-[#0b0b0b] p-2">
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-[#949494]">Mask Size</span>
                <span className="tabular-nums text-[#e8ecf2]">{m.scale}%</span>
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
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#949494]">Pos X</span>
                  <span className="tabular-nums text-[#e8ecf2]">{m.x}%</span>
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
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#949494]">Pos Y</span>
                  <span className="tabular-nums text-[#e8ecf2]">{m.y}%</span>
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
            <label className="flex items-center justify-between text-[11px] text-[#c2c9d4]">
              <span>Invert Mask</span>
              <input
                type="checkbox"
                checked={m.invert}
                onChange={e => onUpdateMask({ ...m, invert: e.target.checked })}
                className="accent-[#ed1c2b]"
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
    <div className="space-y-2.5 rounded-[4px] border border-[#222222] bg-[#0b0b0b] p-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Sliders className="h-3.5 w-3.5 text-[#bdbdbd]" /> 4-Bus Studio Mixer
        </span>
        <button
          type="button"
          onClick={onToggleMasterMute}
          className={`inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
            masterMuted ? "bg-[#c91522] text-white" : "bg-[#1a1a1a] text-[#d2d8e3] hover:text-white"
          }`}
        >
          {masterMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
          {masterMuted ? "MUTED" : "MASTER"}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1.5 rounded-[3px] border border-[#272c36] bg-[#101318] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-[#dcdcdc]">A1 VID</span>
            <button
              type="button"
              onClick={onToggleA1Mute}
              className={`rounded-[2px] px-1.5 text-[10px] font-bold cursor-pointer ${
                a1Muted ? "bg-[#c91522] text-white" : "bg-[#161616] text-[#9ea8b8]"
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
          <div className="text-center tabular-nums text-[10px] text-[#d6d6d6]">{Math.round(a1Volume * 100)}%</div>
        </div>

        <div className="space-y-1.5 rounded-[3px] border border-[#272c36] bg-[#101318] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-[#dcdcdc]">A2 MUS</span>
            <button
              type="button"
              onClick={onToggleA2Mute}
              className={`rounded-[2px] px-1.5 text-[10px] font-bold cursor-pointer ${
                a2Muted ? "bg-[#c91522] text-white" : "bg-[#161616] text-[#9ea8b8]"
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
          <div className="text-center tabular-nums text-[10px] text-[#d6d6d6]">{Math.round(a2Volume * 100)}%</div>
        </div>

        <div className="space-y-1.5 rounded-[3px] border border-[#272c36] bg-[#101318] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-[#dcdcdc]">A3 SFX</span>
            <button
              type="button"
              onClick={onToggleA3Mute}
              className={`rounded-[2px] px-1.5 text-[10px] font-bold cursor-pointer ${
                a3Muted ? "bg-[#c91522] text-white" : "bg-[#161616] text-[#9ea8b8]"
              }`}
            >
              M
            </button>
          </div>
          <div className="flex h-4 items-center justify-center text-[10px] font-medium text-[#8d97a8]">
            {a3Muted ? "Muted" : "Active"}
          </div>
          <div className="text-center tabular-nums text-[10px] text-[#d6d6d6]">0 dB</div>
        </div>
      </div>
    </div>
  );
}

// ── 6. DRIX STUDIO QUICK-EDIT & PRODUCTION SUITE ───────────────────────────
export function DrixAutoSuitePanel({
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
    <div className="space-y-3 border-b border-[#1e1e1e] pb-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[12px] font-semibold text-white">Studio Quick Tools</div>
          <p className="mt-0.5 text-[11px] leading-snug text-[#8a8a8a]">
            Fast pacing, color balance, audio leveling, and caption workflows.
          </p>
        </div>
        <Sliders className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8a8a]" />
      </div>

      {/* Primary Studio Action — solid DRIX broadcast crimson, zero gradients */}
      <button
        type="button"
        disabled={!hasClips}
        onClick={onAutoViralEdit}
        className="flex h-9 w-full items-center justify-center gap-2 rounded-[4px] border border-[#ed1c2b]/40 bg-[#c91522] px-3 text-[12px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
      >
        <Sliders className="h-3.5 w-3.5" /> Apply Studio Polish
      </button>

      {/* Core Production Tools Grid — uniform matte charcoal & broadcast silver icons */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={!hasSelected || transcribing}
          onClick={onAutoCaptions}
          className="flex items-center gap-2 rounded-[4px] border border-[#242424] bg-[#0e0e0e] px-2.5 py-2 text-left text-[11px] font-medium text-[#f0f0f0] hover:border-[#3e3e3e] hover:bg-[#181818] disabled:opacity-40 cursor-pointer"
        >
          <Captions className="h-3.5 w-3.5 shrink-0 text-[#b5b5b5]" />
          <span>{transcribing ? "Transcribing…" : "Auto Captions"}</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected}
          onClick={onAutoCutout}
          className="flex items-center gap-2 rounded-[4px] border border-[#242424] bg-[#0e0e0e] px-2.5 py-2 text-left text-[11px] font-medium text-[#f0f0f0] hover:border-[#3e3e3e] hover:bg-[#181818] disabled:opacity-40 cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5 shrink-0 text-[#b5b5b5]" />
          <span>Subject Cutout</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected}
          onClick={onAutoColorEnhance}
          className="flex items-center gap-2 rounded-[4px] border border-[#242424] bg-[#0e0e0e] px-2.5 py-2 text-left text-[11px] font-medium text-[#f0f0f0] hover:border-[#3e3e3e] hover:bg-[#181818] disabled:opacity-40 cursor-pointer"
        >
          <Sliders className="h-3.5 w-3.5 shrink-0 text-[#b5b5b5]" />
          <span>Auto Color</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected}
          onClick={onAutoVelocity}
          className="flex items-center gap-2 rounded-[4px] border border-[#242424] bg-[#0e0e0e] px-2.5 py-2 text-left text-[11px] font-medium text-[#f0f0f0] hover:border-[#3e3e3e] hover:bg-[#181818] disabled:opacity-40 cursor-pointer"
        >
          <Activity className="h-3.5 w-3.5 shrink-0 text-[#b5b5b5]" />
          <span>Velocity Ramp</span>
        </button>

        <button
          type="button"
          disabled={!hasClips}
          onClick={onAutoDynamicZoom}
          className="flex items-center gap-2 rounded-[4px] border border-[#242424] bg-[#0e0e0e] px-2.5 py-2 text-left text-[11px] font-medium text-[#f0f0f0] hover:border-[#3e3e3e] hover:bg-[#181818] disabled:opacity-40 cursor-pointer"
        >
          <Film className="h-3.5 w-3.5 shrink-0 text-[#b5b5b5]" />
          <span>Dynamic Zoom</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected || analyzingScenes}
          onClick={onAutoSceneSplit}
          className="flex items-center gap-2 rounded-[4px] border border-[#242424] bg-[#0e0e0e] px-2.5 py-2 text-left text-[11px] font-medium text-[#f0f0f0] hover:border-[#3e3e3e] hover:bg-[#181818] disabled:opacity-40 cursor-pointer"
        >
          <Scissors className="h-3.5 w-3.5 shrink-0 text-[#b5b5b5]" />
          <span>{analyzingScenes ? "Scanning…" : "Scene Split"}</span>
        </button>
      </div>

      {hasCaptions && (
        <button
          type="button"
          onClick={onSplitViralCaptions}
          className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[3px] border border-[#282828] bg-[#121212] text-[11px] font-medium text-[#dce2ec] hover:border-[#3e3e3e] hover:text-white cursor-pointer"
        >
          <Captions className="h-3.5 w-3.5 text-[#b5b5b5]" /> Split Captions into 3-Word Chunks
        </button>
      )}

      {/* Beat Sync */}
      <div className="space-y-2 rounded-[4px] border border-[#222222] bg-[#0b0b0b] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <AudioWaveform className="h-3.5 w-3.5 text-[#b5b5b5]" /> Beat Sync &amp; Markers
          </span>
          {beatCount > 0 && (
            <span className="tabular-nums text-[10px] text-[#dcdcdc]">
              {beatCount} beats{estimatedBpm ? ` · ~${estimatedBpm} BPM` : ""}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!hasClips || analyzingBeats}
            onClick={onAutoBeatDetect}
            className="h-7 rounded-[3px] border border-[#2a2a2a] bg-[#20242d] text-[11px] font-medium text-white hover:bg-[#292f3b] disabled:opacity-40 cursor-pointer"
          >
            {analyzingBeats ? "Detecting…" : "Detect Beats"}
          </button>
          <button
            type="button"
            disabled={!hasSelected || beatCount === 0}
            onClick={onAutoCutToBeats}
            className="h-7 rounded-[3px] bg-[#c91522] text-[11px] font-medium text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
          >
            Cut to Beats
          </button>
        </div>
      </div>

      {/* Subject Reframe */}
      <div className="space-y-1.5 rounded-[4px] border border-[#222222] bg-[#0b0b0b] p-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Crop className="h-3.5 w-3.5 text-[#b5b5b5]" /> Auto Reframe &amp; Blur Fill
        </div>
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              ["9:16", "9:16"],
              ["4:5", "4:5"],
              ["1:1", "1:1"],
              ["16:9", "16:9"]
            ] as Array<[AspectRatio, string]>
          ).map(([ar, label]) => (
            <button
              key={ar}
              type="button"
              disabled={!hasSelected}
              onClick={() => onAutoReframe(ar)}
              className="rounded-[3px] border border-[#262626] bg-[#111111] py-1 text-[10px] font-medium text-[#d8dfe9] hover:border-[#ed1c2b] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Studio Voice FX */}
      <div className="space-y-2 rounded-[4px] border border-[#222222] bg-[#0b0b0b] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Mic className="h-3.5 w-3.5 text-[#b5b5b5]" /> Studio Voice FX
          </span>
          <button
            type="button"
            disabled={!hasSelected}
            onClick={onAutoVoiceEnhance}
            className="rounded-[3px] border border-[#3a4150] bg-[#161616] px-2 py-0.5 text-[10px] font-medium text-[#f0f0f0] hover:bg-[#2c3240] disabled:opacity-40 cursor-pointer"
          >
            Broadcast Vocal
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {DRIX_VOICE_EFFECTS.map(ve => (
            <button
              key={ve.id}
              type="button"
              disabled={!hasSelected}
              onClick={() => onSelectVoiceEffect(ve.id)}
              title={ve.desc}
              className={`truncate rounded-[3px] border px-1.5 py-1 text-[10px] font-medium cursor-pointer disabled:opacity-40 ${
                voiceEffect === ve.id
                  ? "border-[#ed1c2b] bg-[#220b0e] text-white"
                  : "border-[#222222] bg-[#111111] text-[#adb6c4] hover:text-white"
              }`}
            >
              {ve.label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-[#b5b5b5]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={reduceNoise}
              disabled={!hasSelected}
              onChange={e => onToggleReduceNoise(e.target.checked)}
              className="accent-[#ed1c2b]"
            />
            <span>Reduce Noise</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={normalizeLoudness}
              disabled={!hasSelected}
              onChange={e => onToggleNormalize(e.target.checked)}
              className="accent-[#ed1c2b]"
            />
            <Volume2 className="h-3 w-3 text-[#8a8a8a]" />
            <span>Auto Level</span>
          </label>
        </div>
      </div>
    </div>
  );
}
