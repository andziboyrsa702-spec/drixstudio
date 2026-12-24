"use client";

import { useState } from "react";
import {
  AudioWaveform,
  Captions,
  ChevronLeft,
  ChevronRight,
  Crop,
  Diamond,
  Film,
  FlipHorizontal,
  FlipVertical,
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
  DEFAULT_CLIP_ANIMATION,
  DEFAULT_CLIP_CROP,
  DEFAULT_CLIP_MASK,
  type AspectRatio,
  type BlendMode,
  type ClipAnimation,
  type ClipCrop,
  type ClipEffectMotion,
  type ClipEffects,
  type ClipKeyframes,
  type ClipMask,
  type KeyframeEasing,
  type SpeedCurvePreset,
  type TransitionKind
} from "@/lib/types";
import {
  DRIX_ANIMATIONS_COMBO,
  DRIX_ANIMATIONS_IN,
  DRIX_ANIMATIONS_OUT,
  DRIX_BLEND_MODES,
  DRIX_MASKS,
  DRIX_SFX_LIBRARY,
  DRIX_SPEED_CURVES,
  DRIX_STICKERS,
  DRIX_TRANSITIONS,
  DRIX_VIDEO_EFFECTS,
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
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em] text-[#a1a1aa]">
        <span>Transitions ({DRIX_TRANSITIONS.length})</span>
        <span className="text-[10px] font-medium normal-case tracking-normal text-[#f5f5f7]">
          {selectedName ? (transitionIn ?? "None") : "Previewing"}
        </span>
      </div>

      {/* Real-Life Animated A -> B Transition Demonstration Stage */}
      <div className="space-y-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
        <div className="flex items-center justify-between gap-1 text-[10px]">
          <span className="truncate font-semibold text-white">
            {previewDef.label}
          </span>
          <span className="shrink-0 rounded-[2px] bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[9px] font-semibold text-[#ff453a]">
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
        <div className="text-[9.5px] leading-snug text-[#a1a1aa]">{previewDef.desc}</div>

        {/* Interactive Frame-by-Frame Transition Scrub Slider */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <span className="shrink-0 text-[9.5px] text-[#71717a]">Scrub</span>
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
              className="shrink-0 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9px] font-medium text-white hover:border-[#ff3746]/45 cursor-pointer"
            >
              Auto
            </button>
          )}
        </div>

        {hasClips && onPreviewCut && (
          <button
            type="button"
            onClick={onPreviewCut}
            className="flex h-6 w-full items-center justify-center gap-1.5 rounded-[2px] bg-[#d11a2a] text-[10.5px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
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
                ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {selectedName && (
        <div className="space-y-2 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#a1a1aa]">Duration</span>
              <span className="tabular-nums text-[#f5f5f7]">{transitionDuration.toFixed(1)}s</span>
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
            className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-40 cursor-pointer"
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
                  ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-[#ff3746]/45"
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
                <span className="shrink-0 text-[8.5px] font-semibold uppercase text-[#a1a1aa]">
                  {tr.short}
                </span>
              </div>
              <span className="truncate text-[9px] text-[#71717a]">{tr.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── 2. DRIX OPTICAL EFFECTS (24) + PORTRAIT RETOUCH (Color Looks live in DRIX Color) ─
export function DrixEffectsFiltersBin({
  hasSelected,
  effects,
  onUpdateEffects
}: {
  hasSelected: boolean;
  effects?: ClipEffects;
  onUpdateEffects: (patch: ClipEffects) => void;
}) {
  const [subTab, setSubTab] = useState<"effects" | "beauty">("effects");
  const [fxTag, setFxTag] = useState<string>("All");

  const tags = ["All", "Optical", "Film", "Signal", "Lens", "Cinema", "Portrait"];
  const visibleEffects =
    fxTag === "All"
      ? DRIX_VIDEO_EFFECTS
      : DRIX_VIDEO_EFFECTS.filter(e => e.tag === fxTag || e.tag === "Reset");

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="grid grid-cols-2 gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[11px]">
        {(
          [
            { id: "effects", label: `Optics (${DRIX_VIDEO_EFFECTS.length})` },
            { id: "beauty", label: "Portrait Retouch" }
          ] as const
        ).map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-[2px] py-1 font-medium cursor-pointer ${
              subTab === t.id ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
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
                    ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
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
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11]"
                  }`}
                >
                  <span className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#a1a1aa]">
                    {fx.tag}
                  </span>
                  <span className="mt-1 truncate text-[11px] font-medium">{fx.name}</span>
                </button>
              );
            })}
          </div>

          {hasSelected && effects && (
            <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#a1a1aa]">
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
                          ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                          : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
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
                    <span className="text-[#a1a1aa]">{ctrl.label}</span>
                    <span className="tabular-nums text-[#f5f5f7]">{effects[ctrl.key] ?? 0}</span>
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

      {subTab === "beauty" && (
        <div className="space-y-2.5">
          <div className="rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[11px] leading-relaxed text-[#a1a1aa]">
            Portrait diffusion softens skin micro-contrast and balances key-light highlights in real time and export.
          </div>
          {hasSelected && effects ? (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#a1a1aa]">Skin Diffusion</span>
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
                  <span className="text-[#a1a1aa]">Soft Key Glow</span>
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
                  className="h-7 rounded-[3px] border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-white hover:bg-white/[0.06] cursor-pointer"
                >
                  Natural Retouch
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEffects({ ...effects, preset: "None", skinSmooth: 0, glow: 0 })
                  }
                  className="h-7 rounded-[3px] border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[11px] text-[#a1a1aa] hover:text-white cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          ) : (
            <p className="py-4 text-center text-[11px] text-[#a1a1aa]">Select a clip to apply Retouch.</p>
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
    <div className="flex-1 space-y-2.5 overflow-y-auto bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="grid grid-cols-2 gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[11px]">
        <button
          type="button"
          onClick={() => setTab("stickers")}
          className={`rounded-[2px] py-1 font-medium cursor-pointer ${
            tab === "stickers" ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
          }`}
        >
          Overlays ({DRIX_STICKERS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("sfx")}
          className={`rounded-[2px] py-1 font-medium cursor-pointer ${
            tab === "sfx" ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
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
                    ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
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
                className="flex flex-col items-center justify-center gap-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-2.5 text-center hover:border-[#ff3746]/45 hover:bg-white/[0.06] cursor-pointer"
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
                  <span className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
                    <DrixVectorIcon
                      kind={stk.iconKind}
                      className="h-4 w-4"
                      color={stk.textColor || "#f5f6f8"}
                    />
                  </span>
                )}
                <span className="max-w-full truncate text-[10px] font-medium text-[#a1a1aa]">
                  {stk.label}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "sfx" && (
        <div className="space-y-1.5">
          <div className="text-[11px] text-[#a1a1aa]">
            Studio sound effects — preview or drop onto A2/A3 at the playhead.
          </div>
          {DRIX_SFX_LIBRARY.map(sfx => (
            <div
              key={sfx.id}
              className="flex items-center justify-between gap-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-[11px] font-medium text-[#f5f5f7]">{sfx.label}</div>
                <div className="text-[10px] text-[#a1a1aa]">
                  {sfx.category} · <span className="tabular-nums">{sfx.durationSec.toFixed(2)}s</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onPreviewSfx(sfx.id)}
                  title="Preview sound effect"
                  className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.16] hover:text-white cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddSfxToTimeline(sfx.id, sfx.label, sfx.durationSec)}
                  title="Add SFX to timeline at playhead"
                  className="flex h-6 items-center gap-0.5 rounded-[3px] bg-[#d11a2a] px-2 text-[10px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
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

// ── 4. DRIX PRO CLIP CONTROLS (TABBED: MOTION, KEYFRAMES, SPEED, CROP & MASK) ─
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
  penMaskDrawing,
  onUpdateAnimation,
  onUpdateMask,
  onTogglePenMask,
  onClearPenMask,
  onUpdateCrop,
  onAddKeyframeAtPlayhead,
  onDeleteKeyframe,
  onClearKeyframes,
  onApplyMotionPreset,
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
  penMaskDrawing?: boolean;
  onUpdateAnimation: (next: ClipAnimation) => void;
  onUpdateMask: (next: ClipMask) => void;
  onTogglePenMask?: () => void;
  onClearPenMask?: () => void;
  onUpdateCrop: (next: ClipCrop) => void;
  onAddKeyframeAtPlayhead: (easing: KeyframeEasing) => void;
  onDeleteKeyframe: (id: string) => void;
  onClearKeyframes: () => void;
  onApplyMotionPreset?: (preset: { label: string; startScale: number; endScale: number; endX: number; endY: number }) => void;
  onSeekToClipOffset: (sec: number) => void;
  onUpdateTransform: (patch: { flipH?: boolean; flipV?: boolean; blendMode?: BlendMode }) => void;
  onToggleReverse: () => void;
  onSelectSpeedCurve: (curve: SpeedCurvePreset) => void;
}) {
  const [sectionTab, setSectionTab] = useState<"motion" | "keyframes" | "speed" | "mask">("motion");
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
    <div className="space-y-3">
      {/* Compact 4-Section Switcher (eliminates long scrolling wall) */}
      <div className="grid grid-cols-4 gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[10px]">
        {(
          [
            ["motion", "Motion"],
            ["keyframes", `Keys${kfPoints.length ? ` (${kfPoints.length})` : ""}`],
            ["speed", "Speed"],
            ["mask", "Crop & Mask"]
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSectionTab(id)}
            className={`truncate rounded-[2px] py-1 font-medium cursor-pointer ${
              sectionTab === id ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: KEYFRAMES (Unified Multi-Point Diamonds + 1-Click Camera Motion Presets) */}
      {sectionTab === "keyframes" && (
      <div className="space-y-2.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Diamond className="h-3.5 w-3.5 text-[#f5f5f7]" /> Keyframes ({kfPoints.length})
          </span>
          {kfPoints.length > 0 && (
            <button
              type="button"
              onClick={onClearKeyframes}
              className="text-[10px] text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <p className="text-[10.5px] leading-snug text-[#a1a1aa]">
          Position the playhead, adjust Scale, Position, Rotation, or Opacity, then stamp a keyframe.
        </p>
        <div className="flex items-center gap-1.5">
          <select
            value={kfEasing}
            onChange={e => setKfEasing(e.target.value as KeyframeEasing)}
            aria-label="Keyframe easing"
            className="h-7 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white cursor-pointer"
          >
            <option value="ease-in-out">Ease In-Out</option>
            <option value="ease-out">Ease Out</option>
            <option value="ease-in">Ease In</option>
            <option value="linear">Linear</option>
          </select>
          <button
            type="button"
            onClick={() => onAddKeyframeAtPlayhead(kfEasing)}
            className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-[#d11a2a] px-2 text-[11px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
          >
            <Diamond className="h-3 w-3" /> Stamp @ <span className="tabular-nums">{clipElapsedSec.toFixed(1)}s</span>
          </button>
        </div>

        {onApplyMotionPreset && (
          <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
            <div className="text-[10px] font-medium uppercase tracking-wider text-[#a1a1aa]">
              Quick Camera Moves
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: "Smooth Zoom In", startScale: 100, endScale: 118, endX: 0, endY: 0 },
                { label: "Ken Burns Drift", startScale: 108, endScale: 122, endX: 6, endY: -3 },
                { label: "Punch-In Hook", startScale: 100, endScale: 132, endX: 0, endY: -4 },
                { label: "Slow Pull Out", startScale: 120, endScale: 100, endX: 0, endY: 0 }
              ].map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onApplyMotionPreset(p)}
                  className="rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1 text-left text-[10px] text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {kfPoints.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => {
                  const prev = [...kfPoints].reverse().find(pt => pt.time < clipElapsedSec - 0.05);
                  if (prev) onSeekToClipOffset(prev.time);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 text-[10px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = kfPoints.find(pt => pt.time > clipElapsedSec + 0.05);
                  if (next) onSeekToClipOffset(next.time);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 text-[10px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            <div className="max-h-24 space-y-1 overflow-y-auto pr-0.5">
              {kfPoints.map(pt => (
                <div
                  key={pt.id}
                  className="flex items-center justify-between rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1 text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() => onSeekToClipOffset(pt.time)}
                    className="flex items-center gap-1.5 text-left tabular-nums text-[#f5f5f7] hover:text-[#ff453a] cursor-pointer"
                  >
                    <span className="text-[#ff453a]">◆</span>
                    <span>{pt.time.toFixed(2)}s</span>
                    <span className="text-[#a1a1aa]">
                      {Math.round(pt.scale)}% · {Math.round(pt.rotation)}°
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteKeyframe(pt.id)}
                    className="text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* TAB 2: MOTION & BLEND (Flip/Mirror/Blend + Clip Animations In/Out/Combo) */}
      {sectionTab === "motion" && (
      <div className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-white">
            <span>Flip &amp; Blend Mode</span>
            <span className="text-[10px] font-medium text-[#a1a1aa]">{blendMode ?? "Normal"}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateTransform({ flipH: !flipH })}
              className={`flex h-7 items-center justify-center gap-1 rounded-[3px] border text-[11px] font-medium cursor-pointer ${
                flipH
                  ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11]"
              }`}
            >
              <FlipHorizontal className="h-3 w-3" /> Mirror H
            </button>
            <button
              type="button"
              onClick={() => onUpdateTransform({ flipV: !flipV })}
              className={`flex h-7 items-center justify-center gap-1 rounded-[3px] border text-[11px] font-medium cursor-pointer ${
                flipV
                  ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11]"
              }`}
            >
              <FlipVertical className="h-3 w-3" /> Flip V
            </button>
          </div>
          <label className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#a1a1aa]">Blend Mode</span>
            <select
              value={blendMode ?? "normal"}
              onChange={e => onUpdateTransform({ blendMode: e.target.value as BlendMode })}
              className="h-7 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white cursor-pointer"
            >
              {DRIX_BLEND_MODES.map(bm => (
                <option key={bm.id} value={bm.id}>
                  {bm.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Motion Animations (In / Out / Combo) */}
        <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-white">Clip Animation</span>
            <div className="flex gap-1 text-[10px]">
              {(["in", "out", "combo"] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAnimTab(t)}
                  className={`rounded-[3px] px-2 py-0.5 font-medium uppercase cursor-pointer ${
                    animTab === t ? "bg-[#d11a2a] text-white" : "bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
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
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.11]"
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
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.11]"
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
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.11]"
                  }`}
                >
                  {a.label}
                </button>
              ))}
          </div>

          {(animTab === "in" || animTab === "out") && (
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#a1a1aa]">{animTab === "in" ? "In" : "Out"} Duration</span>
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
      </div>
      )}

      {/* TAB 3: SPEED RAMP CURVE & REVERSE PLAYBACK */}
      {sectionTab === "speed" && (
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onToggleReverse}
          className={`flex h-7 w-full items-center justify-center gap-1.5 rounded-[3px] border text-[11px] font-medium cursor-pointer ${
            reversed
              ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
              : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11]"
          }`}
        >
          <Rewind className="h-3 w-3" /> {reversed ? "Reverse Playback Active" : "Reverse Clip Playback"}
        </button>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-white">Speed Ramp Curve</span>
            <span className="text-[10px] font-medium text-[#a1a1aa]">{speedCurve}</span>
          </div>
          <div className="relative h-14 w-full overflow-hidden rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
              <line x1="0" y1="76" x2="100" y2="76" stroke="#282d38" strokeWidth="1" strokeDasharray="3 3" />
              <polyline fill="none" stroke="#e5e9f0" strokeWidth="2.2" points={svgPolyline} />
              <line x1={playProgressPct} y1="0" x2={playProgressPct} y2="100" stroke="#ed1c2b" strokeWidth="1.5" />
            </svg>
            <span className="pointer-events-none absolute right-1.5 top-0.5 tabular-nums text-[9px] text-[#71717a]">
              3.2×
            </span>
            <span className="pointer-events-none absolute bottom-0.5 right-1.5 tabular-nums text-[9px] text-[#71717a]">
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
                    ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.11]"
                }`}
              >
                <div className="truncate text-[10px] font-medium">{sc.label}</div>
                <div className="truncate text-[10px] text-[#a1a1aa]">{sc.badge}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* TAB 4: PRECISION CROP + VIDEO SHAPES + FREEHAND PEN MASK */}
      {sectionTab === "mask" && (
      <div className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Crop className="h-3.5 w-3.5 text-[#a1a1aa]" /> Precision Crop
            </span>
            {(c.top > 0 || c.right > 0 || c.bottom > 0 || c.left > 0) && (
              <button
                type="button"
                onClick={() => onUpdateCrop({ ...DEFAULT_CLIP_CROP })}
                className="text-[10px] text-[#f5f5f7] hover:text-white hover:underline cursor-pointer"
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
                className="truncate rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1 py-1 text-[10px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white cursor-pointer"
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
                  <span className="text-[#a1a1aa]">{label}</span>
                  <span className="tabular-nums text-[#f5f5f7]">{c[edge]}%</span>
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

        {/* Unified Video Mask (8 Shapes + Freehand Pen Polygon Mask) */}
        <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-white">Video &amp; Pen Mask</span>
            <span className="text-[10px] font-medium text-[#a1a1aa]">
              {m.kind === "pen" ? `Pen (${m.customPoints?.length ?? 0} pts)` : m.kind}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {DRIX_MASKS.map(mk => (
              <button
                key={mk.id}
                type="button"
                onClick={() => onUpdateMask({ ...m, kind: mk.id })}
                className={`truncate rounded-[3px] border px-1 py-1 text-[10px] font-medium cursor-pointer ${
                  m.kind === mk.id
                    ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.11]"
                }`}
              >
                {mk.label}
              </button>
            ))}
          </div>
          {onTogglePenMask && onClearPenMask && (
            <div className="flex gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={onTogglePenMask}
                className={`flex-1 rounded-[3px] border py-1 text-[10px] font-semibold cursor-pointer ${
                  penMaskDrawing
                    ? "border-[#ff3746]/45 bg-[#d11a2a] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-[#ff3746]/45"
                }`}
              >
                {penMaskDrawing ? "Done Drawing Pen Mask" : "Draw Freehand Pen Mask"}
              </button>
              {m.kind === "pen" && (
                <button
                  type="button"
                  onClick={onClearPenMask}
                  className="rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1 text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}
          {m.kind !== "none" && m.kind !== "pen" && (
            <div className="space-y-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#a1a1aa]">Mask Size</span>
                  <span className="tabular-nums text-[#f5f5f7]">{m.scale}%</span>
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
                    <span className="text-[#a1a1aa]">Pos X</span>
                    <span className="tabular-nums text-[#f5f5f7]">{m.x}%</span>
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
                    <span className="text-[#a1a1aa]">Pos Y</span>
                    <span className="tabular-nums text-[#f5f5f7]">{m.y}%</span>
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
              <label className="flex items-center justify-between text-[11px] text-[#f5f5f7]">
                <span>Invert Mask</span>
                <input
                  type="checkbox"
                  checked={m.invert}
                  onChange={e => onUpdateMask({ ...m, invert: e.target.checked })}
                  className="accent-[#d11a2a]"
                />
              </label>
            </div>
          )}
        </div>
      </div>
      )}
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
    <div className="space-y-2.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Sliders className="h-3.5 w-3.5 text-[#a1a1aa]" /> 4-Bus Studio Mixer
        </span>
        <button
          type="button"
          onClick={onToggleMasterMute}
          className={`inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
            masterMuted ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:text-white"
          }`}
        >
          {masterMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
          {masterMuted ? "MUTED" : "MASTER"}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-[#f5f5f7]">A1 VID</span>
            <button
              type="button"
              onClick={onToggleA1Mute}
              className={`rounded-[2px] px-1.5 text-[10px] font-bold cursor-pointer ${
                a1Muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"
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
          <div className="text-center tabular-nums text-[10px] text-[#f5f5f7]">{Math.round(a1Volume * 100)}%</div>
        </div>

        <div className="space-y-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-[#f5f5f7]">A2 MUS</span>
            <button
              type="button"
              onClick={onToggleA2Mute}
              className={`rounded-[2px] px-1.5 text-[10px] font-bold cursor-pointer ${
                a2Muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"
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
          <div className="text-center tabular-nums text-[10px] text-[#f5f5f7]">{Math.round(a2Volume * 100)}%</div>
        </div>

        <div className="space-y-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-[#f5f5f7]">A3 SFX</span>
            <button
              type="button"
              onClick={onToggleA3Mute}
              className={`rounded-[2px] px-1.5 text-[10px] font-bold cursor-pointer ${
                a3Muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"
              }`}
            >
              M
            </button>
          </div>
          <div className="flex h-4 items-center justify-center text-[10px] font-medium text-[#a1a1aa]">
            {a3Muted ? "Muted" : "Active"}
          </div>
          <div className="text-center tabular-nums text-[10px] text-[#f5f5f7]">0 dB</div>
        </div>
      </div>
    </div>
  );
}

// ── 6. DRIX STUDIO AUTOMATION SUITE (Dedicated Smart Tools — zero duplicate Audio/Color/Keying) ─
export function DrixAutoSuitePanel({
  hasSelected,
  hasClips,
  analyzingBeats,
  beatCount,
  estimatedBpm,
  analyzingScenes,
  hasCaptions,
  onAutoViralEdit,
  onSplitViralCaptions,
  onAutoBeatDetect,
  onAutoCutToBeats,
  onAutoReframe,
  onAutoSceneSplit,
  onAutoDynamicZoom
}: {
  hasSelected: boolean;
  hasClips: boolean;
  analyzingBeats: boolean;
  beatCount: number;
  estimatedBpm: number;
  analyzingScenes: boolean;
  hasCaptions: boolean;
  onAutoViralEdit: () => void;
  onSplitViralCaptions: () => void;
  onAutoBeatDetect: () => void;
  onAutoCutToBeats: () => void;
  onAutoReframe: (aspect: AspectRatio) => void;
  onAutoSceneSplit: () => void;
  onAutoDynamicZoom: () => void;
}) {
  return (
    <div className="space-y-3 border-b border-white/[0.08] pb-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[12px] font-semibold text-white">Studio Automation</div>
          <p className="mt-0.5 text-[11px] leading-snug text-[#a1a1aa]">
            One-click pacing, beat sync, scene detection, and social reframe.
          </p>
        </div>
        <Sliders className="mt-0.5 h-4 w-4 shrink-0 text-[#a1a1aa]" />
      </div>

      {/* Primary Studio Action */}
      <button
        type="button"
        disabled={!hasClips}
        onClick={onAutoViralEdit}
        className="flex h-9 w-full items-center justify-center gap-2 rounded-[4px] border border-[#ff3746]/45 bg-[#d11a2a] px-3 text-[12px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
      >
        <Sliders className="h-3.5 w-3.5" /> Apply Studio Polish
      </button>

      {/* Focused Automation Actions (Voice FX lives in Audio; Keying lives in Edit; Color lives in Color) */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={!hasClips}
          onClick={onAutoDynamicZoom}
          className="flex items-center gap-2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-2 text-left text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.11] hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-40 cursor-pointer"
        >
          <Film className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />
          <span>Dynamic Zoom</span>
        </button>

        <button
          type="button"
          disabled={!hasSelected || analyzingScenes}
          onClick={onAutoSceneSplit}
          className="flex items-center gap-2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-2 text-left text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.11] hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-40 cursor-pointer"
        >
          <Scissors className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />
          <span>{analyzingScenes ? "Scanning…" : "Scene Split"}</span>
        </button>
      </div>

      {hasCaptions && (
        <button
          type="button"
          onClick={onSplitViralCaptions}
          className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.11] hover:text-white cursor-pointer"
        >
          <Captions className="h-3.5 w-3.5 text-[#a1a1aa]" /> Split Captions into 3-Word Chunks
        </button>
      )}

      {/* Beat Sync */}
      <div className="space-y-2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <AudioWaveform className="h-3.5 w-3.5 text-[#a1a1aa]" /> Beat Sync &amp; Markers
          </span>
          {beatCount > 0 && (
            <span className="tabular-nums text-[10px] text-[#f5f5f7]">
              {beatCount} beats{estimatedBpm ? ` · ~${estimatedBpm} BPM` : ""}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!hasClips || analyzingBeats}
            onClick={onAutoBeatDetect}
            className="h-7 rounded-[3px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-white hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
          >
            {analyzingBeats ? "Detecting…" : "Detect Beats"}
          </button>
          <button
            type="button"
            disabled={!hasSelected || beatCount === 0}
            onClick={onAutoCutToBeats}
            className="h-7 rounded-[3px] bg-[#d11a2a] text-[11px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
          >
            Cut to Beats
          </button>
        </div>
      </div>

      {/* Subject Reframe */}
      <div className="space-y-1.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Crop className="h-3.5 w-3.5 text-[#a1a1aa]" /> Auto Reframe &amp; Blur Fill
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
              className="rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 text-[10px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
