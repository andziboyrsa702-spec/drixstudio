"use client";

import React, { useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  ImagePlus,
  Italic,
  Loader2,
  RotateCcw,
  Scissors,
  Trash2
} from "lucide-react";
import {
  BLEND_MODES,
  CLIP_SHAPE_PRESETS,
  MASK_FADE_PRESETS,
  POSTER_BACKGROUND_PRESETS,
  POSTER_PATTERN_PRESETS,
  TEXT_GRADIENT_PRESETS,
  TEXT_SHADOW_PRESETS
} from "@/lib/poster-elements-library";
import {
  buildPhotoFilterCss,
  setRotateInTransform,
  toHexColor,
  type ParsedLayer,
  type ParsedPhotoFilters
} from "@/lib/poster-style-utils";

export const ALL_POSTER_FONTS = [
  "Anton",
  "Bodoni Moda",
  "Playfair Display",
  "Bebas Neue",
  "DM Serif Display",
  "Syne",
  "Italiana",
  "Caveat",
  "Archivo Black",
  "Archivo",
  "Cormorant Garamond",
  "Space Mono",
  "Cinzel",
  "Shrikhand",
  "Monoton",
  "Bangers",
  "Pinyon Script",
  "Marcellus",
  "Great Vibes",
  "Monsieur La Doulaise",
  "Tenor Sans",
  "Unbounded",
  "Fraunces",
  "Inter",
  "Montserrat",
  "DM Sans"
] as const;

type Props = {
  selected: ParsedLayer | null;
  activeBg: string;
  onChangeBg: (bg: string, commit?: boolean) => void;
  onMutate: (idx: number, mutator: (el: HTMLElement) => void, commit?: boolean) => void;
  onReorder: (idx: number, action: "up" | "down" | "front" | "back") => void;
  onDuplicate: (idx: number) => void;
  onDelete: (idx: number) => void;
  onUploadPhoto: (idx: number) => void;
  onRemoveBg: (idx: number, tolerance: number, softness: number) => Promise<void>;
  onRestoreOrigPhoto: (idx: number) => void;
  removingBg: boolean;
  onRecolorSvg: (idx: number, color: string) => void;
  onClearSelection: () => void;
};

const INPUT_CLS =
  "h-8 w-full rounded-[10px] border border-white/[0.11] bg-black/35 px-2.5 text-[11.5px] text-[#fbf9fc] outline-none focus:border-[#ff5468]/60";
const LABEL_CLS = "space-y-1 text-[10.5px] font-medium text-[#b3aab6]";

export function PosterInspectorPanel({
  selected,
  activeBg,
  onChangeBg,
  onMutate,
  onReorder,
  onDuplicate,
  onDelete,
  onUploadPhoto,
  onRemoveBg,
  onRestoreOrigPhoto,
  removingBg,
  onRecolorSvg,
  onClearSelection
}: Props) {
  const [cutoutTol, setCutoutTol] = useState(34);
  const [cutoutSoft, setCutoutSoft] = useState(14);
  const [linkCorners, setLinkCorners] = useState(true);
  const [gradStart, setGradStart] = useState("#fff0b5");
  const [gradEnd, setGradEnd] = useState("#c79534");
  const [svgColor, setSvgColor] = useState("#e3c173");

  const updateFilter = (patch: Partial<ParsedPhotoFilters>, commit = false) => {
    if (!selected) return;
    const next: ParsedPhotoFilters = { ...selected.filters, ...patch };
    onMutate(
      selected.idx,
      el => {
        el.style.filter = buildPhotoFilterCss(next, el.style.filter || "");
      },
      commit
    );
  };

  return (
    <div className="space-y-4">
      {/* Canvas Background Controls (always visible at top or when nothing selected) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b3aab6]">Canvas Background</span>
          <input
            aria-label="Canvas background color"
            type="color"
            value={toHexColor(activeBg, "#111111")}
            onChange={e => onChangeBg(e.target.value, false)}
            onBlur={e => onChangeBg(e.target.value, true)}
            className="h-6 w-8 cursor-pointer rounded-md border border-white/[0.14] bg-transparent"
          />
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {POSTER_BACKGROUND_PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              title={p.label}
              onClick={() => onChangeBg(p.value, true)}
              className="h-6 w-full rounded-[7px] border border-white/[0.16] transition hover:scale-105 hover:border-white cursor-pointer"
              style={{ background: p.value }}
            />
          ))}
        </div>
      </div>

      {!selected ? (
        <div className="rounded-[14px] border border-white/[0.08] bg-black/25 p-3 text-[11.5px] leading-relaxed text-[#b3aab6]">
          Click any text, photo, shape, or SVG on the canvas to edit rotation, gradients, blend modes, glass blur, masks, filters, or remove backgrounds.
        </div>
      ) : (
        <div className="space-y-3.5 border-t border-white/[0.09] pt-3">
          {/* Header & Layer Quick Actions */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#ff5468]">{selected.kind} layer</div>
              <div className="truncate text-[12.5px] font-semibold text-white">{selected.label}</div>
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-full border border-white/[0.10] px-2.5 py-1 text-[10px] text-[#b3aab6] hover:text-white cursor-pointer"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1">
            <button type="button" onClick={() => onReorder(selected.idx, "up")} title="Bring Forward" className="flex h-7 items-center justify-center rounded-[8px] border border-white/[0.10] bg-white/[0.05] text-[#d8cedb] hover:bg-white/[0.12] cursor-pointer"><ArrowUp className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => onReorder(selected.idx, "down")} title="Send Backward" className="flex h-7 items-center justify-center rounded-[8px] border border-white/[0.10] bg-white/[0.05] text-[#d8cedb] hover:bg-white/[0.12] cursor-pointer"><ArrowDown className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => onDuplicate(selected.idx)} title="Duplicate (Ctrl+D)" className="flex h-7 items-center justify-center rounded-[8px] border border-white/[0.10] bg-white/[0.05] text-[#d8cedb] hover:bg-white/[0.12] cursor-pointer"><Copy className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => onDelete(selected.idx)} title="Delete (Del)" className="flex h-7 items-center justify-center rounded-[8px] border border-[#ff5468]/30 bg-[#ff5468]/10 text-[#ff8a97] hover:bg-[#ff5468]/25 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>

          {/* Transform: Position, Size, Rotation, Opacity, Blend */}
          <div className="space-y-2 rounded-[14px] border border-white/[0.08] bg-black/25 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#b3aab6]">Transform &amp; Blend</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ["X", selected.left, (v: number, el: HTMLElement) => { el.style.left = `${v}px`; }],
                  ["Y", selected.top, (v: number, el: HTMLElement) => { el.style.top = `${v}px`; }],
                  ["W", selected.width, (v: number, el: HTMLElement) => { el.style.width = `${Math.max(10, v)}px`; }],
                  ["H", selected.height, (v: number, el: HTMLElement) => { el.style.height = `${Math.max(10, v)}px`; }]
                ] as const
              ).map(([lbl, val, apply]) => (
                <label key={lbl} className="space-y-0.5 text-[9.5px] text-[#9a909e]">
                  {lbl}
                  <input
                    type="number"
                    value={Math.round(val)}
                    onChange={e => onMutate(selected.idx, el => apply(Number(e.target.value) || 0, el), true)}
                    className="h-7 w-full rounded-[7px] border border-white/[0.10] bg-black/40 px-1.5 font-mono text-[10.5px] text-white outline-none"
                  />
                </label>
              ))}
            </div>
            <label className="block space-y-1 text-[10px] text-[#b3aab6]">
              <div className="flex justify-between">
                <span>Rotate</span>
                <span className="font-mono text-white">{selected.rotate}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={selected.rotate}
                onChange={e => {
                  const deg = Number(e.target.value);
                  onMutate(selected.idx, el => { el.style.transform = setRotateInTransform(el.style.transform || "", deg); }, false);
                }}
                onPointerUp={e => {
                  const deg = Number((e.target as HTMLInputElement).value);
                  onMutate(selected.idx, el => { el.style.transform = setRotateInTransform(el.style.transform || "", deg); }, true);
                }}
                className="w-full accent-[#ff5468]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10px] text-[#b3aab6]">
                <div className="flex justify-between">
                  <span>Opacity</span>
                  <span className="font-mono text-white">{selected.opacity}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={selected.opacity}
                  onChange={e => {
                    const op = Number(e.target.value) / 100;
                    onMutate(selected.idx, el => { el.style.opacity = String(op); }, true);
                  }}
                  className="w-full accent-[#ff5468]"
                />
              </label>
              <label className="space-y-1 text-[10px] text-[#b3aab6]">
                <span>Blend Mode</span>
                <select
                  value={selected.blendMode}
                  onChange={e => onMutate(selected.idx, el => { el.style.mixBlendMode = e.target.value; }, true)}
                  className="h-7 w-full rounded-[7px] border border-white/[0.10] bg-black/45 px-1.5 text-[10.5px] text-white outline-none"
                >
                  {BLEND_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
            </div>
          </div>

          {/* PHOTO CONTROLS + CLIENT-SIDE BACKGROUND REMOVAL */}
          {selected.kind === "photo" && (
            <div className="space-y-2.5 rounded-[14px] border border-white/[0.08] bg-black/25 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7ee2a8]">Photo &amp; Cutout</div>
              <button
                type="button"
                onClick={() => onUploadPhoto(selected.idx)}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-[#3fbf74] bg-[#12241a]/80 text-[11.5px] font-medium text-[#7ee2a8] hover:bg-[#193324] cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5" /> {selected.hasPhoto ? "Replace Photo" : "Upload Photo"}
              </button>

              {selected.hasPhoto && (
                <>
                  <div className="space-y-2 rounded-[10px] border border-white/[0.08] bg-black/30 p-2">
                    <div className="flex items-center justify-between text-[10px] text-[#d8cedb]">
                      <span className="font-semibold">Background Removal</span>
                      {selected.hasOrigPhoto && (
                        <button
                          type="button"
                          onClick={() => onRestoreOrigPhoto(selected.idx)}
                          className="inline-flex items-center gap-1 text-[9.5px] text-[#b3aab6] hover:text-white cursor-pointer"
                        >
                          <RotateCcw className="h-2.5 w-2.5" /> Restore
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[9.5px] text-[#9a909e]">
                        Tolerance {cutoutTol}
                        <input type="range" min={8} max={100} value={cutoutTol} onChange={e => setCutoutTol(Number(e.target.value))} className="w-full accent-[#ff5468]" />
                      </label>
                      <label className="text-[9.5px] text-[#9a909e]">
                        Softness {cutoutSoft}
                        <input type="range" min={0} max={32} value={cutoutSoft} onChange={e => setCutoutSoft(Number(e.target.value))} className="w-full accent-[#ff5468]" />
                      </label>
                    </div>
                    <button
                      type="button"
                      disabled={removingBg}
                      onClick={() => void onRemoveBg(selected.idx, cutoutTol, cutoutSoft)}
                      className="flex h-8 w-full items-center justify-center gap-1.5 rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-[11px] font-semibold text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      {removingBg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Scissors className="h-3.5 w-3.5" />}
                      {removingBg ? "Cutting out…" : "Remove Background"}
                    </button>
                    <p className="text-[9.5px] leading-snug text-[#9a909e]">
                      Runs locally on edge-matched backdrops (solid/studio walls). Transparent PNGs also drop in directly.
                    </p>
                  </div>

                  {/* Focal Point */}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[9.5px] text-[#b3aab6]">
                      Crop X ({Math.round(selected.objectPosX)}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={selected.objectPosX}
                        onChange={e => {
                          const x = Number(e.target.value);
                          onMutate(selected.idx, el => {
                            const im = el.querySelector("img") as HTMLImageElement | null;
                            if (im) im.style.objectPosition = `${x}% ${selected.objectPosY}%`;
                          }, true);
                        }}
                        className="w-full accent-[#ff5468]"
                      />
                    </label>
                    <label className="text-[9.5px] text-[#b3aab6]">
                      Crop Y ({Math.round(selected.objectPosY)}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={selected.objectPosY}
                        onChange={e => {
                          const y = Number(e.target.value);
                          onMutate(selected.idx, el => {
                            const im = el.querySelector("img") as HTMLImageElement | null;
                            if (im) im.style.objectPosition = `${selected.objectPosX}% ${y}%`;
                          }, true);
                        }}
                        className="w-full accent-[#ff5468]"
                      />
                    </label>
                  </div>
                </>
              )}

              {/* Photo Filters */}
              <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#b3aab6]">Photo Filters</div>
                {(
                  [
                    ["grayscale", "Grayscale", 0, 100, "%"],
                    ["contrast", "Contrast", 50, 200, "%"],
                    ["brightness", "Brightness", 50, 200, "%"],
                    ["sepia", "Sepia", 0, 100, "%"],
                    ["saturate", "Saturate", 0, 250, "%"],
                    ["blur", "Blur", 0, 20, "px"]
                  ] as const
                ).map(([key, lbl, min, max, unit]) => (
                  <label key={key} className="block text-[9.5px] text-[#b3aab6]">
                    <div className="flex justify-between">
                      <span>{lbl}</span>
                      <span className="font-mono text-white">{selected.filters[key]}{unit}</span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={selected.filters[key]}
                      onChange={e => updateFilter({ [key]: Number(e.target.value) }, true)}
                      className="w-full accent-[#ff5468]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* TYPOGRAPHY CONTROLS */}
          {selected.kind === "text" && (
            <div className="space-y-2.5 rounded-[14px] border border-white/[0.08] bg-black/25 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#ff5468]">Typography</div>
              <select
                value={selected.fontFamily}
                onChange={e => onMutate(selected.idx, el => { el.style.fontFamily = `'${e.target.value}', sans-serif`; }, true)}
                className={INPUT_CLS}
              >
                {ALL_POSTER_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
              <div className="grid grid-cols-3 gap-1.5">
                <label className={LABEL_CLS}>
                  Size
                  <input
                    type="number"
                    min={10}
                    max={800}
                    value={Math.round(selected.fontSize)}
                    onChange={e => onMutate(selected.idx, el => { el.style.fontSize = `${Number(e.target.value) || 40}px`; }, true)}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </label>
                <label className={LABEL_CLS}>
                  Track
                  <input
                    type="number"
                    min={-20}
                    max={60}
                    value={Math.round(selected.letterSpacing)}
                    onChange={e => onMutate(selected.idx, el => { el.style.letterSpacing = `${Number(e.target.value) || 0}px`; }, true)}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </label>
                <label className={LABEL_CLS}>
                  Line
                  <input
                    type="number"
                    step="0.05"
                    min={0.6}
                    max={3}
                    value={selected.lineHeight}
                    onChange={e => onMutate(selected.idx, el => { el.style.lineHeight = String(Number(e.target.value) || 1.1); }, true)}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </label>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([align, Icon]) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => onMutate(selected.idx, el => { el.style.textAlign = align; }, true)}
                    className={`flex h-7 items-center justify-center rounded-[8px] border cursor-pointer ${
                      selected.textAlign === align ? "border-[#ff5468]/60 bg-[#c4122f]/25 text-white" : "border-white/[0.10] bg-white/[0.04] text-[#b3aab6]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
                <button
                  type="button"
                  title="Italic"
                  onClick={() => onMutate(selected.idx, el => { el.style.fontStyle = selected.fontStyle === "italic" ? "normal" : "italic"; }, true)}
                  className={`flex h-7 items-center justify-center rounded-[8px] border cursor-pointer ${
                    selected.fontStyle === "italic" ? "border-[#ff5468]/60 bg-[#c4122f]/25 text-white" : "border-white/[0.10] bg-white/[0.04] text-[#b3aab6]"
                  }`}
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Uppercase"
                  onClick={() => onMutate(selected.idx, el => { el.style.textTransform = selected.uppercase ? "none" : "uppercase"; }, true)}
                  className={`col-span-2 flex h-7 items-center justify-center rounded-[8px] border text-[10px] font-semibold cursor-pointer ${
                    selected.uppercase ? "border-[#ff5468]/60 bg-[#c4122f]/25 text-white" : "border-white/[0.10] bg-white/[0.04] text-[#b3aab6]"
                  }`}
                >
                  AA
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className={LABEL_CLS}>
                  Weight
                  <select
                    value={selected.fontWeight}
                    onChange={e => onMutate(selected.idx, el => { el.style.fontWeight = e.target.value; }, true)}
                    className={INPUT_CLS}
                  >
                    {["300", "400", "500", "600", "700", "800", "900"].map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </label>
                <label className={LABEL_CLS}>
                  Solid Color
                  <input
                    type="color"
                    value={toHexColor(selected.color, "#ffffff")}
                    onChange={e =>
                      onMutate(selected.idx, el => {
                        el.style.background = "none";
                        el.style.setProperty("-webkit-background-clip", "border-box");
                        el.style.setProperty("background-clip", "border-box");
                        el.style.color = e.target.value;
                      }, true)
                    }
                    className="h-8 w-full cursor-pointer rounded-[10px] border border-white/[0.12] bg-transparent"
                  />
                </label>
              </div>

              {/* Metallic / Gradient Text Fill */}
              <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#b3aab6]">Gradient / Metallic Text</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {TEXT_GRADIENT_PRESETS.map(g => (
                    <button
                      key={g.id}
                      type="button"
                      title={g.label}
                      onClick={() =>
                        onMutate(selected.idx, el => {
                          el.style.color = "transparent";
                          el.style.background = g.css;
                          el.style.setProperty("-webkit-background-clip", "text");
                          el.style.setProperty("background-clip", "text");
                        }, true)
                      }
                      className="h-6 rounded-[7px] border border-white/[0.18] transition hover:scale-105 cursor-pointer"
                      style={{ background: g.css }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <input type="color" value={gradStart} onChange={e => setGradStart(e.target.value)} className="h-6 w-8 cursor-pointer rounded border border-white/[0.12] bg-transparent" />
                  <input type="color" value={gradEnd} onChange={e => setGradEnd(e.target.value)} className="h-6 w-8 cursor-pointer rounded border border-white/[0.12] bg-transparent" />
                  <button
                    type="button"
                    onClick={() =>
                      onMutate(selected.idx, el => {
                        el.style.color = "transparent";
                        el.style.background = `linear-gradient(120deg,${gradStart},${gradEnd})`;
                        el.style.setProperty("-webkit-background-clip", "text");
                        el.style.setProperty("background-clip", "text");
                      }, true)
                    }
                    className="h-6 flex-1 rounded-full border border-white/[0.12] bg-white/[0.07] text-[10px] font-medium text-white hover:bg-white/[0.14] cursor-pointer"
                  >
                    Apply Gradient
                  </button>
                </div>
              </div>

              {/* Text Outline & Shadow/Glow */}
              <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-2">
                <label className={LABEL_CLS}>
                  Stroke ({selected.strokeWidth}px)
                  <input
                    type="range"
                    min={0}
                    max={12}
                    value={selected.strokeWidth}
                    onChange={e => {
                      const w = Number(e.target.value);
                      onMutate(selected.idx, el => {
                        el.style.setProperty("-webkit-text-stroke", w > 0 ? `${w}px ${selected.strokeColor}` : "0px transparent");
                      }, true);
                    }}
                    className="w-full accent-[#ff5468]"
                  />
                </label>
                <label className={LABEL_CLS}>
                  Stroke Color
                  <input
                    type="color"
                    value={toHexColor(selected.strokeColor, "#0b0b0b")}
                    onChange={e => {
                      const c = e.target.value;
                      onMutate(selected.idx, el => {
                        el.style.setProperty("-webkit-text-stroke", `${Math.max(1, selected.strokeWidth)}px ${c}`);
                      }, true);
                    }}
                    className="h-7 w-full cursor-pointer rounded-[8px] border border-white/[0.12] bg-transparent"
                  />
                </label>
              </div>
              <label className={LABEL_CLS}>
                Shadow / Neon Glow
                <select
                  value={TEXT_SHADOW_PRESETS.find(p => p.textShadow === selected.textShadow)?.id ?? "none"}
                  onChange={e => {
                    const preset = TEXT_SHADOW_PRESETS.find(p => p.id === e.target.value);
                    onMutate(selected.idx, el => { el.style.textShadow = preset ? preset.textShadow : "none"; }, true);
                  }}
                  className={INPUT_CLS}
                >
                  {TEXT_SHADOW_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </label>
            </div>
          )}

          {/* SVG RECOLOR */}
          {selected.kind === "svg" && (
            <div className="space-y-2 rounded-[14px] border border-white/[0.08] bg-black/25 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#e3c173]">SVG Ornament Color</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={svgColor}
                  onChange={e => setSvgColor(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded-[8px] border border-white/[0.14] bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => onRecolorSvg(selected.idx, svgColor)}
                  className="h-8 flex-1 rounded-full border border-white/[0.14] bg-white/[0.08] text-[11px] font-medium text-white hover:bg-white/[0.15] cursor-pointer"
                >
                  Recolor Vector
                </button>
              </div>
            </div>
          )}

          {/* SHAPE, FRAME, BORDER, RADIUS, GLASS BLUR, MASK & CLIP */}
          {selected.kind !== "text" && (
            <div className="space-y-2.5 rounded-[14px] border border-white/[0.08] bg-black/25 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#b3aab6]">Fill, Border, Glass &amp; Mask</div>
              {selected.kind === "shape" && (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#b3aab6]">Fill</span>
                    <input
                      type="color"
                      value={toHexColor(selected.bg, "#d6af52")}
                      onChange={e => onMutate(selected.idx, el => { el.style.background = e.target.value; }, true)}
                      className="h-7 flex-1 cursor-pointer rounded-[8px] border border-white/[0.12] bg-transparent"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {POSTER_PATTERN_PRESETS.map(pt => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onMutate(selected.idx, el => { el.style.background = pt.css; }, true)}
                        className="rounded-full border border-white/[0.11] bg-white/[0.05] px-2 py-0.5 text-[9.5px] text-[#d8cedb] hover:bg-white/[0.12] cursor-pointer"
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Per-corner radius */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9.5px] text-[#b3aab6]">
                  <span>Corner Radius (Arches / Pills)</span>
                  <button type="button" onClick={() => setLinkCorners(v => !v)} className="text-[#ff8a97] cursor-pointer">
                    {linkCorners ? "Linked" : "Split"}
                  </button>
                </div>
                {linkCorners ? (
                  <input
                    type="range"
                    min={0}
                    max={400}
                    value={selected.radiusTL}
                    onChange={e => {
                      const r = Number(e.target.value);
                      onMutate(selected.idx, el => { el.style.borderRadius = `${r}px`; }, true);
                    }}
                    className="w-full accent-[#ff5468]"
                  />
                ) : (
                  <div className="grid grid-cols-4 gap-1">
                    {(["TL", "TR", "BR", "BL"] as const).map((corner, i) => {
                      const val = [selected.radiusTL, selected.radiusTR, selected.radiusBR, selected.radiusBL][i];
                      return (
                        <input
                          key={corner}
                          aria-label={`Radius ${corner}`}
                          type="number"
                          min={0}
                          max={600}
                          value={Math.round(val)}
                          onChange={e => {
                            const v = Number(e.target.value) || 0;
                            const next = [selected.radiusTL, selected.radiusTR, selected.radiusBR, selected.radiusBL];
                            next[i] = v;
                            onMutate(selected.idx, el => {
                              el.style.borderRadius = `${next[0]}px ${next[1]}px ${next[2]}px ${next[3]}px`;
                            }, true);
                          }}
                          className="h-7 w-full rounded-[7px] border border-white/[0.10] bg-black/40 px-1.5 font-mono text-[10px] text-white outline-none"
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Border */}
              <div className="grid grid-cols-3 gap-1.5">
                <label className={LABEL_CLS}>
                  Border
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={selected.borderWidth}
                    onChange={e => {
                      const bw = Number(e.target.value) || 0;
                      onMutate(selected.idx, el => {
                        el.style.border = bw > 0 ? `${bw}px ${selected.borderStyle === "none" ? "solid" : selected.borderStyle} ${selected.borderColor}` : "none";
                      }, true);
                    }}
                    className={`${INPUT_CLS} h-7 font-mono`}
                  />
                </label>
                <label className={LABEL_CLS}>
                  Style
                  <select
                    value={selected.borderStyle}
                    onChange={e => {
                      const bs = e.target.value;
                      onMutate(selected.idx, el => {
                        el.style.border = bs === "none" ? "none" : `${Math.max(2, selected.borderWidth)}px ${bs} ${selected.borderColor}`;
                      }, true);
                    }}
                    className={`${INPUT_CLS} h-7 px-1`}
                  >
                    <option value="none">None</option>
                    <option value="solid">Solid</option>
                    <option value="dashed">Dashed</option>
                    <option value="double">Double</option>
                  </select>
                </label>
                <label className={LABEL_CLS}>
                  Color
                  <input
                    type="color"
                    value={toHexColor(selected.borderColor, "#ffffff")}
                    onChange={e => onMutate(selected.idx, el => { el.style.borderColor = e.target.value; }, true)}
                    className="h-7 w-full cursor-pointer rounded-[8px] border border-white/[0.12] bg-transparent"
                  />
                </label>
              </div>

              {/* Glassmorphism blur */}
              <label className="block text-[9.5px] text-[#b3aab6]">
                <div className="flex justify-between">
                  <span>Glass Blur (Frost)</span>
                  <span className="font-mono text-white">{selected.glassBlur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={selected.glassBlur}
                  onChange={e => {
                    const b = Number(e.target.value);
                    onMutate(selected.idx, el => {
                      el.style.setProperty("backdrop-filter", b > 0 ? `blur(${b}px)` : "none");
                      el.style.setProperty("-webkit-backdrop-filter", b > 0 ? `blur(${b}px)` : "none");
                    }, true);
                  }}
                  className="w-full accent-[#ff5468]"
                />
              </label>

              {/* Clip Shape & Fade Mask */}
              <div className="grid grid-cols-2 gap-1.5">
                <label className={LABEL_CLS}>
                  Clip Shape
                  <select
                    value={CLIP_SHAPE_PRESETS.find(c => c.css === selected.clipPath)?.id ?? "none"}
                    onChange={e => {
                      const preset = CLIP_SHAPE_PRESETS.find(c => c.id === e.target.value);
                      onMutate(selected.idx, el => { el.style.clipPath = preset ? preset.css : "none"; }, true);
                    }}
                    className={`${INPUT_CLS} h-7 px-1`}
                  >
                    {CLIP_SHAPE_PRESETS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </label>
                <label className={LABEL_CLS}>
                  Fade Mask
                  <select
                    value={MASK_FADE_PRESETS.find(m => m.css === selected.maskImage)?.id ?? "none"}
                    onChange={e => {
                      const preset = MASK_FADE_PRESETS.find(m => m.id === e.target.value);
                      onMutate(selected.idx, el => {
                        el.style.setProperty("-webkit-mask-image", preset ? preset.css : "none");
                        el.style.setProperty("mask-image", preset ? preset.css : "none");
                      }, true);
                    }}
                    className={`${INPUT_CLS} h-7 px-1`}
                  >
                    {MASK_FADE_PRESETS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </label>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
