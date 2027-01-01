"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Layers, RotateCcw, Sliders, Upload } from "lucide-react";
import {
  applyProVfxToCanvas,
  createBuiltInCubeLut,
  DEFAULT_HSL_SECONDARY,
  DEFAULT_PRO_VFX,
  DEFAULT_RGB_CURVES,
  DEFAULT_TRACK_MATTE,
  hasActiveProVfx,
  mergeProVfxWithAdjustments,
  parseCubeLutText,
  PRO_VFX_PRESETS,
  type AdjustmentLayer,
  type ClipProVfx,
  type CurveNodes5,
  type LensFlareStyle,
  type MirrorTileMode,
  type ParticlePresetKind,
  type ProVfxScratchState,
  type RadialBlurMode,
  type RgbCurvesConfig
} from "@/lib/drix-pro-vfx";

type VfxSubTab = "presets" | "distort" | "blur" | "light" | "stylize" | "matte" | "motion";

const BEZIER_PRESETS: Array<{ label: string; value: [number, number, number, number] }> = [
  { label: "Linear", value: [0.25, 0.25, 0.75, 0.75] },
  { label: "Smooth", value: [0.25, 0.1, 0.25, 1.0] },
  { label: "Whip Out", value: [0.16, 1.0, 0.3, 1.0] },
  { label: "Snap In", value: [0.7, 0.0, 0.84, 0.0] },
  { label: "Punch", value: [0.22, 1.25, 0.36, 1.0] }
];

export function ProVfxStudioPanel({
  vfx,
  onChange,
  onReset
}: {
  vfx?: ClipProVfx;
  onChange: (next: ClipProVfx) => void;
  onReset: () => void;
}) {
  const [subTab, setSubTab] = useState<VfxSubTab>("presets");
  const cur: ClipProVfx = { ...DEFAULT_PRO_VFX, ...(vfx ?? {}) };
  const patch = (p: Partial<ClipProVfx>) => onChange({ ...cur, ...p });

  const bezier = cur.bezierEase ?? [0.25, 0.1, 0.25, 1.0];

  return (
    <div className="space-y-2.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Sliders className="h-3.5 w-3.5 text-[#ff453a]" />
          <span>DRIX Pro VFX &amp; Motion</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-2.5 w-2.5" /> Reset VFX
        </button>
      </div>

      {/* Sub-category selector */}
      <div className="flex flex-wrap gap-1">
        {(
          [
            ["presets", "Presets (28)"],
            ["distort", "Distort / 3D"],
            ["blur", "Pro Blur"],
            ["light", "Light & Flare"],
            ["stylize", "Stylize & FX"],
            ["matte", "Track Matte"],
            ["motion", "Bezier Curve"]
          ] as Array<[VfxSubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-medium cursor-pointer transition-colors ${
              subTab === id
                ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. 28 ONE-CLICK PRO VFX PRESETS */}
      {subTab === "presets" && (
        <div className="grid max-h-[210px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
          {PRO_VFX_PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ ...DEFAULT_PRO_VFX, ...p.patch })}
              className="flex flex-col rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5 text-left hover:border-[#ff3746]/45 hover:bg-[rgba(8,8,12,0.68)] cursor-pointer"
            >
              <span className="truncate text-[10px] font-semibold text-[#f5f5f7]">{p.label}</span>
              <span className="text-[8.5px] uppercase tracking-wider text-[#71717a]">{p.category}</span>
            </button>
          ))}
        </div>
      )}

      {/* 2. DISTORT, WARP & BASIC 3D */}
      {subTab === "distort" && (
        <div className="space-y-2 text-[10.5px]">
          <SliderRow
            label="Lens Distortion (Fisheye ↔ De-Warp)"
            value={cur.lensDistortion ?? 0}
            min={-100}
            max={100}
            unit="%"
            onChange={v => patch({ lensDistortion: v })}
          />
          <SliderRow
            label="Wave Warp Amplitude"
            value={cur.waveAmplitude ?? 0}
            min={0}
            max={40}
            unit="px"
            onChange={v => patch({ waveAmplitude: v })}
          />
          {(cur.waveAmplitude ?? 0) > 0 && (
            <div className="grid grid-cols-2 gap-2">
              <SliderRow
                label="Wave Freq"
                value={cur.waveFrequency ?? 6}
                min={1}
                max={20}
                onChange={v => patch({ waveFrequency: v })}
              />
              <SliderRow
                label="Wave Speed"
                value={cur.waveSpeed ?? 3}
                min={0}
                max={10}
                onChange={v => patch({ waveSpeed: v })}
              />
            </div>
          )}
          <SliderRow
            label="Shockwave Ripple"
            value={cur.rippleStrength ?? 0}
            min={0}
            max={40}
            onChange={v => patch({ rippleStrength: v })}
          />
          <SliderRow
            label="Vortex Twirl Angle"
            value={cur.twirlAngle ?? 0}
            min={-360}
            max={360}
            unit="°"
            onChange={v => patch({ twirlAngle: v })}
          />
          <SliderRow
            label="Bulge / Spherize"
            value={cur.bulgeAmount ?? 0}
            min={-100}
            max={100}
            unit="%"
            onChange={v => patch({ bulgeAmount: v })}
          />
          <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-2">
            <SliderRow
              label="3D Tilt X"
              value={cur.tilt3dX ?? 0}
              min={-45}
              max={45}
              unit="°"
              onChange={v => patch({ tilt3dX: v })}
            />
            <SliderRow
              label="3D Tilt Y"
              value={cur.tilt3dY ?? 0}
              min={-45}
              max={45}
              unit="°"
              onChange={v => patch({ tilt3dY: v })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="space-y-1">
              <span className="text-[9.5px] text-[#a1a1aa]">Kaleidoscope</span>
              <select
                value={cur.kaleidoscope ?? 0}
                onChange={e => patch({ kaleidoscope: Number(e.target.value) as 0 | 4 | 6 | 8 | 12 })}
                className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
              >
                <option value={0}>Off</option>
                <option value={4}>4 Segments</option>
                <option value={6}>6 Segments</option>
                <option value={8}>8 Segments</option>
                <option value={12}>12 Segments</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[9.5px] text-[#a1a1aa]">Mirror Tile</span>
              <select
                value={cur.mirrorMode ?? "none"}
                onChange={e => patch({ mirrorMode: e.target.value as MirrorTileMode })}
                className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
              >
                <option value="none">Off</option>
                <option value="horizontal">Horizontal Mirror</option>
                <option value="vertical">Vertical Mirror</option>
                <option value="quad">Quad Mirror</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* 3. PRO BLUR & UNSHARP MASK */}
      {subTab === "blur" && (
        <div className="space-y-2 text-[10.5px]">
          <SliderRow
            label="Directional Motion Blur"
            value={cur.directionalBlur ?? 0}
            min={0}
            max={40}
            unit="px"
            onChange={v => patch({ directionalBlur: v })}
          />
          {(cur.directionalBlur ?? 0) > 0 && (
            <SliderRow
              label="Motion Blur Angle"
              value={cur.directionalBlurAngle ?? 0}
              min={0}
              max={360}
              unit="°"
              onChange={v => patch({ directionalBlurAngle: v })}
            />
          )}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[9.5px] text-[#a1a1aa]">Radial Blur Mode</span>
            <div className="flex gap-1">
              {(["zoom", "spin"] as RadialBlurMode[]).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => patch({ radialBlurMode: m })}
                  className={`rounded border px-2 py-0.5 text-[9px] uppercase cursor-pointer ${
                    (cur.radialBlurMode ?? "zoom") === m
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <SliderRow
            label="Radial / Zoom Blur"
            value={cur.radialBlur ?? 0}
            min={0}
            max={40}
            onChange={v => patch({ radialBlur: v })}
          />
          <SliderRow
            label="Gradient Tilt-Shift Blur"
            value={cur.tiltShiftAmount ?? 0}
            min={0}
            max={100}
            unit="%"
            onChange={v => patch({ tiltShiftAmount: v })}
          />
          {(cur.tiltShiftAmount ?? 0) > 0 && (
            <SliderRow
              label="Focus Band Position Y"
              value={cur.tiltShiftFocusY ?? 50}
              min={10}
              max={90}
              unit="%"
              onChange={v => patch({ tiltShiftFocusY: v })}
            />
          )}
          <SliderRow
            label="Unsharp Mask Sharpen"
            value={cur.unsharpMask ?? 0}
            min={0}
            max={100}
            unit="%"
            onChange={v => patch({ unsharpMask: v })}
          />
        </div>
      )}

      {/* 4. VOLUMETRIC LIGHT RAYS, LIGHT SWEEP & LENS FLARE */}
      {subTab === "light" && (
        <div className="space-y-2 text-[10.5px]">
          <SliderRow
            label="Volumetric God Rays"
            value={cur.lightRays ?? 0}
            min={0}
            max={100}
            unit="%"
            onChange={v => patch({ lightRays: v })}
          />
          {(cur.lightRays ?? 0) > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              <SliderRow label="Ray X" value={cur.lightRaysX ?? 50} min={0} max={100} onChange={v => patch({ lightRaysX: v })} />
              <SliderRow label="Ray Y" value={cur.lightRaysY ?? 22} min={0} max={100} onChange={v => patch({ lightRaysY: v })} />
              <label className="flex flex-col items-end justify-between text-[9.5px] text-[#a1a1aa]">
                <span>Ray Tint</span>
                <input
                  type="color"
                  value={cur.lightRaysColor || "#fff4d6"}
                  onChange={e => patch({ lightRaysColor: e.target.value })}
                  className="h-5 w-8 cursor-pointer border-0 bg-transparent"
                />
              </label>
            </div>
          )}

          <SliderRow
            label="Animated Metallic Light Sweep"
            value={cur.lightSweep ?? 0}
            min={0}
            max={100}
            unit="%"
            onChange={v => patch({ lightSweep: v })}
          />

          <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] text-[#a1a1aa]">Optical Lens Flare</span>
              <div className="flex gap-1">
                {(["anamorphic", "sun", "cinema"] as LensFlareStyle[]).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => patch({ lensFlareStyle: st })}
                    className={`rounded border px-1.5 py-0.5 text-[8.5px] uppercase cursor-pointer ${
                      (cur.lensFlareStyle ?? "anamorphic") === st
                        ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                        : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <SliderRow
              label="Flare Intensity"
              value={cur.lensFlare ?? 0}
              min={0}
              max={100}
              unit="%"
              onChange={v => patch({ lensFlare: v })}
            />
            {(cur.lensFlare ?? 0) > 0 && (
              <div className="grid grid-cols-2 gap-2">
                <SliderRow label="Flare X" value={cur.lensFlareX ?? 72} min={0} max={100} unit="%" onChange={v => patch({ lensFlareX: v })} />
                <SliderRow label="Flare Y" value={cur.lensFlareY ?? 26} min={0} max={100} unit="%" onChange={v => patch({ lensFlareY: v })} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. STYLIZE, ECHO TRAILS, POSTERIZE TIME & PARTICLES */}
      {subTab === "stylize" && (
        <div className="space-y-2 text-[10.5px]">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <SliderRow
                label="Glowing Neon Edges"
                value={cur.glowingEdges ?? 0}
                min={0}
                max={100}
                unit="%"
                onChange={v => patch({ glowingEdges: v })}
              />
            </div>
            <input
              type="color"
              value={cur.glowingEdgesColor || "#38bdf8"}
              onChange={e => patch({ glowingEdgesColor: e.target.value })}
              className="h-6 w-7 cursor-pointer border-0 bg-transparent"
              title="Edge Glow Color"
            />
          </div>
          <SliderRow
            label="Echo Motion Trails (Frames)"
            value={cur.echoFrames ?? 0}
            min={0}
            max={6}
            onChange={v => patch({ echoFrames: v })}
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[9.5px] text-[#a1a1aa]">Posterize Time</span>
              <select
                value={cur.posterizeFps ?? 0}
                onChange={e => patch({ posterizeFps: Number(e.target.value) })}
                className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
              >
                <option value={0}>Off (Full FPS)</option>
                <option value={15}>15 fps</option>
                <option value={12}>12 fps (Anime/Comic)</option>
                <option value={8}>8 fps (Stop-Motion)</option>
                <option value={6}>6 fps (Stutter)</option>
                <option value={4}>4 fps (Heavy Step)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[9.5px] text-[#a1a1aa]">Weather Particles</span>
              <select
                value={cur.particlesKind ?? "none"}
                onChange={e => patch({ particlesKind: e.target.value as ParticlePresetKind })}
                className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
              >
                <option value="none">Off</option>
                <option value="rain">Cinematic Rain</option>
                <option value="snow">Drifting Snow</option>
                <option value="embers">Fire Embers</option>
                <option value="sparks">Hot Sparks</option>
                <option value="dust">Floating Film Dust</option>
              </select>
            </label>
          </div>
          {cur.particlesKind && cur.particlesKind !== "none" && (
            <SliderRow
              label="Particle Density"
              value={cur.particlesDensity ?? 55}
              min={10}
              max={100}
              unit="%"
              onChange={v => patch({ particlesDensity: v })}
            />
          )}
          <SliderRow
            label="Posterize Color Levels (0 = Off)"
            value={cur.posterizeLevels ?? 0}
            min={0}
            max={16}
            onChange={v => patch({ posterizeLevels: v === 1 ? 2 : v })}
          />
          <SliderRow
            label="Halftone Comic Dot Size"
            value={cur.halftoneSize ?? 0}
            min={0}
            max={14}
            unit="px"
            onChange={v => patch({ halftoneSize: v })}
          />
          <SliderRow
            label="3D Silver Emboss"
            value={cur.embossAmount ?? 0}
            min={0}
            max={100}
            unit="%"
            onChange={v => patch({ embossAmount: v })}
          />
        </div>
      )}

      {/* 6. VIDEO-INSIDE-TEXT TRACK MATTE KEY */}
      {subTab === "matte" && (
        <div className="space-y-2 text-[10.5px]">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="font-medium text-white">Enable Video-Inside-Text Track Matte</span>
            <input
              type="checkbox"
              checked={Boolean(cur.trackMatte?.enabled)}
              onChange={e =>
                patch({
                  trackMatte: {
                    ...DEFAULT_TRACK_MATTE,
                    ...(cur.trackMatte ?? {}),
                    enabled: e.target.checked
                  }
                })
              }
              className="accent-[#d11a2a]"
            />
          </label>
          <input
            type="text"
            value={cur.trackMatte?.text ?? DEFAULT_TRACK_MATTE.text}
            onChange={e =>
              patch({
                trackMatte: {
                  ...DEFAULT_TRACK_MATTE,
                  ...(cur.trackMatte ?? {}),
                  enabled: true,
                  text: e.target.value
                }
              })
            }
            placeholder="Title text (e.g. DRIX STUDIO)"
            className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] font-bold text-white"
          />
          <SliderRow
            label="Matte Text Height"
            value={cur.trackMatte?.fontSize ?? 32}
            min={12}
            max={58}
            unit="%"
            onChange={v =>
              patch({
                trackMatte: {
                  ...DEFAULT_TRACK_MATTE,
                  ...(cur.trackMatte ?? {}),
                  enabled: true,
                  fontSize: v
                }
              })
            }
          />
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[#a1a1aa] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(cur.trackMatte?.invert)}
                onChange={e =>
                  patch({
                    trackMatte: {
                      ...DEFAULT_TRACK_MATTE,
                      ...(cur.trackMatte ?? {}),
                      invert: e.target.checked
                    }
                  })
                }
                className="accent-[#d11a2a]"
              />
              <span>Invert Cutout</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[#a1a1aa]">
              <span>Backdrop</span>
              <input
                type="color"
                value={cur.trackMatte?.bgColor || "#000000"}
                onChange={e =>
                  patch({
                    trackMatte: {
                      ...DEFAULT_TRACK_MATTE,
                      ...(cur.trackMatte ?? {}),
                      bgColor: e.target.value
                    }
                  })
                }
                className="h-5 w-7 cursor-pointer border-0 bg-transparent"
              />
            </label>
          </div>
        </div>
      )}

      {/* 7. INTERACTIVE CUBIC-BEZIER VELOCITY / KEYFRAME EASING GRAPH */}
      {subTab === "motion" && (
        <div className="space-y-2 text-[10.5px]">
          <div className="flex items-center justify-between text-[9.5px] text-[#a1a1aa]">
            <span>Keyframe &amp; Velocity Bezier Curve</span>
            <span className="font-mono text-[#f5f5f7]">
              ({bezier.map(n => n.toFixed(2)).join(", ")})
            </span>
          </div>
          <svg viewBox="0 0 160 96" className="h-[92px] w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
            <line x1="16" y1="80" x2="144" y2="16" stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
            <line
              x1="16"
              y1="80"
              x2={16 + bezier[0] * 128}
              y2={80 - bezier[1] * 64}
              stroke="rgba(237,28,43,0.45)"
              strokeWidth="1"
            />
            <line
              x1="144"
              y1="16"
              x2={16 + bezier[2] * 128}
              y2={80 - bezier[3] * 64}
              stroke="rgba(56,189,248,0.45)"
              strokeWidth="1"
            />
            <path
              d={`M 16 80 C ${16 + bezier[0] * 128} ${80 - bezier[1] * 64}, ${16 + bezier[2] * 128} ${80 - bezier[3] * 64}, 144 16`}
              fill="none"
              stroke="#ed1c2b"
              strokeWidth="2.2"
            />
            <circle cx={16 + bezier[0] * 128} cy={80 - bezier[1] * 64} r="4" fill="#ed1c2b" />
            <circle cx={16 + bezier[2] * 128} cy={80 - bezier[3] * 64} r="4" fill="#38bdf8" />
          </svg>
          <div className="flex flex-wrap gap-1">
            {BEZIER_PRESETS.map(bp => (
              <button
                key={bp.label}
                type="button"
                onClick={() => patch({ bezierEase: bp.value })}
                className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9px] text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white cursor-pointer"
              >
                {bp.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <SliderRow label="In Tension X1" value={Math.round(bezier[0] * 100)} min={0} max={100} onChange={v => patch({ bezierEase: [v / 100, bezier[1], bezier[2], bezier[3]] })} />
            <SliderRow label="In Lift Y1" value={Math.round(bezier[1] * 100)} min={0} max={130} onChange={v => patch({ bezierEase: [bezier[0], v / 100, bezier[2], bezier[3]] })} />
            <SliderRow label="Out Tension X2" value={Math.round(bezier[2] * 100)} min={0} max={100} onChange={v => patch({ bezierEase: [bezier[0], bezier[1], v / 100, bezier[3]] })} />
            <SliderRow label="Out Lift Y2" value={Math.round(bezier[3] * 100)} min={0} max={130} onChange={v => patch({ bezierEase: [bezier[0], bezier[1], bezier[2], v / 100] })} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Lumetri Pro Color Panel:
 *  • True 3D `.cube` LUT Trilinear Engine (built-in 3D cinema LUTs + custom .cube upload)
 *  • 5-Point Interactive Master / R / G / B Curves
 *  • HSL Secondary Qualifier + 1-Click Sin-City `Leave Color`
 *  • Two-Tone Tint Map
 */
export function LumetriProColorPanel({
  vfx,
  onChange
}: {
  vfx?: ClipProVfx;
  onChange: (next: ClipProVfx) => void;
}) {
  const [curveChannel, setCurveChannel] = useState<keyof RgbCurvesConfig>("master");
  const cur: ClipProVfx = { ...DEFAULT_PRO_VFX, ...(vfx ?? {}) };
  const curves: RgbCurvesConfig = {
    master: cur.rgbCurves?.master ?? [...DEFAULT_RGB_CURVES.master],
    r: cur.rgbCurves?.r ?? [...DEFAULT_RGB_CURVES.r],
    g: cur.rgbCurves?.g ?? [...DEFAULT_RGB_CURVES.g],
    b: cur.rgbCurves?.b ?? [...DEFAULT_RGB_CURVES.b]
  };
  const hsl = { ...DEFAULT_HSL_SECONDARY, ...(cur.hslSecondary ?? {}) };
  const activeNodes = curves[curveChannel];

  const updateCurveNode = (index: number, val: number) => {
    const nextArr = [...activeNodes] as CurveNodes5;
    nextArr[index] = Math.max(0, Math.min(255, val));
    onChange({
      ...cur,
      rgbCurves: { ...curves, [curveChannel]: nextArr }
    });
  };

  const handleCubeFile = async (file: File) => {
    const txt = await file.text();
    const parsed = parseCubeLutText(txt, file.name.replace(/\.cube$/i, ""));
    if (parsed) {
      onChange({ ...cur, cubeLut: parsed });
    }
  };

  const curveColor =
    curveChannel === "r" ? "#ef4444" : curveChannel === "g" ? "#22c55e" : curveChannel === "b" ? "#38bdf8" : "#ffffff";

  return (
    <div className="space-y-3 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[10.5px]">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Sliders className="h-3.5 w-3.5 text-[#ff453a]" />
          Pro 3D LUT, RGB Curves &amp; HSL
        </span>
      </div>

      {/* 1. TRUE 3D .CUBE LUT ENGINE */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[9.5px] uppercase tracking-wider text-[#a1a1aa]">
            3D .cube LUT {cur.cubeLut ? `· ${cur.cubeLut.name}` : "· Off"}
          </span>
          <div className="flex items-center gap-1">
            <label className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9px] text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer">
              <Upload className="h-2.5 w-2.5" />
              <span>Load .cube</span>
              <input
                type="file"
                accept=".cube"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) void handleCubeFile(f);
                  e.target.value = "";
                }}
              />
            </label>
            {cur.cubeLut && (
              <button
                type="button"
                onClick={() => onChange({ ...cur, cubeLut: null })}
                className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[9px] text-[#a1a1aa] hover:text-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              ["kodak-2383", "Kodak 2383 3D"],
              ["teal-orange", "Teal & Orange 3D"],
              ["bleach-bypass", "Bleach Bypass 3D"],
              ["fuji-eterna", "Fuji Eterna 3D"]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ ...cur, cubeLut: createBuiltInCubeLut(id) })}
              className={`rounded border px-2 py-1 text-[9.5px] font-medium cursor-pointer ${
                cur.cubeLut?.name.toLowerCase().includes(id.split("-")[0])
                  ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. 5-POINT RGB CURVES */}
      <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {(["master", "r", "g", "b"] as Array<keyof RgbCurvesConfig>).map(ch => (
              <button
                key={ch}
                type="button"
                onClick={() => setCurveChannel(ch)}
                className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase cursor-pointer ${
                  curveChannel === ch
                    ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                }`}
              >
                {ch === "master" ? "RGB" : ch.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() =>
                onChange({ ...cur, rgbCurves: { ...curves, master: [0, 44, 128, 212, 255] } })
              }
              className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[8.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              S-Curve
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...cur, rgbCurves: { ...curves, master: [26, 74, 130, 192, 245] } })
              }
              className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[8.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              Matte
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...cur, rgbCurves: { ...DEFAULT_RGB_CURVES } })}
              className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[8.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Live Curve Preview SVG */}
        <svg viewBox="0 0 160 88" className="h-[80px] w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
          <line x1="12" y1="76" x2="148" y2="12" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" />
          <polyline
            fill="none"
            stroke={curveColor}
            strokeWidth="2"
            points={activeNodes
              .map((yVal, i) => `${12 + (i / 4) * 136},${76 - (yVal / 255) * 64}`)
              .join(" ")}
          />
          {activeNodes.map((yVal, i) => (
            <circle
              key={i}
              cx={12 + (i / 4) * 136}
              cy={76 - (yVal / 255) * 64}
              r="3.2"
              fill={curveColor}
            />
          ))}
        </svg>

        <div className="grid grid-cols-5 gap-1 text-center text-[8.5px] text-[#a1a1aa]">
          {["Blk", "Shd", "Mid", "Hi", "Wht"].map((lbl, idx) => (
            <label key={lbl} className="space-y-0.5">
              <span>{lbl}</span>
              <input
                type="range"
                min={0}
                max={255}
                value={activeNodes[idx]}
                onChange={e => updateCurveNode(idx, Number(e.target.value))}
                className="studio-slider w-full"
              />
            </label>
          ))}
        </div>
      </div>

      {/* 3. HSL SECONDARY QUALIFIER & SIN-CITY LEAVE COLOR */}
      <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-1.5 font-medium text-white cursor-pointer">
            <input
              type="checkbox"
              checked={hsl.enabled}
              onChange={e => onChange({ ...cur, hslSecondary: { ...hsl, enabled: e.target.checked } })}
              className="accent-[#d11a2a]"
            />
            <span>HSL Secondary / Leave Color</span>
          </label>
          {hsl.enabled && (
            <label className="inline-flex items-center gap-1 text-[9.5px] text-[#ffd60a] cursor-pointer">
              <input
                type="checkbox"
                checked={hsl.leaveColor}
                onChange={e => onChange({ ...cur, hslSecondary: { ...hsl, leaveColor: e.target.checked } })}
                className="accent-[#d11a2a]"
              />
              <span>Leave Color</span>
            </label>
          )}
        </div>
        {hsl.enabled && (
          <div className="space-y-1.5">
            <div
              className="h-2 w-full rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)"
              }}
            />
            <SliderRow
              label="Target Hue"
              value={hsl.targetHue}
              min={0}
              max={360}
              unit="°"
              onChange={v => onChange({ ...cur, hslSecondary: { ...hsl, targetHue: v } })}
            />
            <SliderRow
              label="Hue Tolerance"
              value={hsl.hueRange}
              min={10}
              max={90}
              unit="°"
              onChange={v => onChange({ ...cur, hslSecondary: { ...hsl, hueRange: v } })}
            />
            <SliderRow
              label="Hue Shift"
              value={hsl.hueShift}
              min={-180}
              max={180}
              unit="°"
              onChange={v => onChange({ ...cur, hslSecondary: { ...hsl, hueShift: v } })}
            />
            <SliderRow
              label="Sat Shift"
              value={hsl.satShift}
              min={-100}
              max={100}
              unit="%"
              onChange={v => onChange({ ...cur, hslSecondary: { ...hsl, satShift: v } })}
            />
          </div>
        )}
      </div>

      {/* 4. TWO-TONE TINT MAP */}
      <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
        <SliderRow
          label="Two-Tone Tint Map"
          value={cur.tintAmount ?? 0}
          min={0}
          max={100}
          unit="%"
          onChange={v => onChange({ ...cur, tintAmount: v })}
        />
        {(cur.tintAmount ?? 0) > 0 && (
          <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#a1a1aa]">
            <label className="inline-flex items-center gap-1.5">
              <span>Map Black</span>
              <input
                type="color"
                value={cur.tintBlackColor || "#090d16"}
                onChange={e => onChange({ ...cur, tintBlackColor: e.target.value })}
                className="h-5 w-7 cursor-pointer border-0 bg-transparent"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>Map White</span>
              <input
                type="color"
                value={cur.tintWhiteColor || "#fde68a"}
                onChange={e => onChange({ ...cur, tintWhiteColor: e.target.value })}
                className="h-5 w-7 cursor-pointer border-0 bg-transparent"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Timeline Adjustment Layers Manager — apply global Color + Pro VFX + 3D LUT
 * across multiple underlying clips simultaneously.
 */
export function AdjustmentLayersPanel({
  layers,
  totalDuration,
  onAdd,
  onUpdate,
  onDelete
}: {
  layers: AdjustmentLayer[];
  totalDuration: number;
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<AdjustmentLayer>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="space-y-2 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[10.5px]">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
          <Layers className="h-3.5 w-3.5 text-[#ff453a]" />
          Adjustment Layers ({layers.length})
        </span>
        <button
          type="button"
          onClick={onAdd}
          className="rounded border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] px-2 py-0.5 text-[9.5px] font-semibold text-white hover:bg-[rgba(209,26,42,0.16)] cursor-pointer"
        >
          + Add Layer
        </button>
      </div>
      {layers.length === 0 ? (
        <p className="text-[9.5px] text-[#71717a]">
          Apply one global grade, 3D LUT, or Pro VFX across multiple timeline clips at once.
        </p>
      ) : (
        <div className="space-y-2">
          {layers.map(layer => (
            <div key={layer.id} className="space-y-1.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
              <div className="flex items-center justify-between gap-1">
                <label className="inline-flex items-center gap-1.5 font-medium text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={layer.enabled}
                    onChange={e => onUpdate(layer.id, { enabled: e.target.checked })}
                    className="accent-[#d11a2a]"
                  />
                  <span>{layer.name}</span>
                </label>
                <button
                  type="button"
                  onClick={() => onDelete(layer.id)}
                  className="text-[9px] text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[9px] text-[#a1a1aa]">
                <label>
                  In (s)
                  <input
                    type="number"
                    min={0}
                    max={Math.max(1, totalDuration)}
                    step={0.5}
                    value={layer.startTime}
                    onChange={e => onUpdate(layer.id, { startTime: Math.max(0, Number(e.target.value)) })}
                    className="mt-0.5 h-6 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
                  />
                </label>
                <label>
                  Out (s)
                  <input
                    type="number"
                    min={0.5}
                    max={Math.max(10, totalDuration + 5)}
                    step={0.5}
                    value={layer.endTime}
                    onChange={e => onUpdate(layer.id, { endTime: Math.max(layer.startTime + 0.5, Number(e.target.value)) })}
                    className="mt-0.5 h-6 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
                  />
                </label>
              </div>
              <SliderRow label="Exposure" value={layer.exposure ?? 0} min={-50} max={50} onChange={v => onUpdate(layer.id, { exposure: v })} />
              <SliderRow label="Contrast" value={layer.contrast ?? 0} min={-50} max={50} onChange={v => onUpdate(layer.id, { contrast: v })} />
              <SliderRow label="Saturation" value={layer.saturation ?? 0} min={-100} max={100} onChange={v => onUpdate(layer.id, { saturation: v })} />
              <div className="flex flex-wrap gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => onUpdate(layer.id, { proVfx: { ...(layer.proVfx ?? {}), cubeLut: createBuiltInCubeLut("kodak-2383") } })}
                  className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[8.5px] text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                >
                  + Kodak 3D LUT
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate(layer.id, { proVfx: { ...(layer.proVfx ?? {}), lightRays: 55 } })}
                  className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[8.5px] text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                >
                  + God Rays
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate(layer.id, { proVfx: { ...(layer.proVfx ?? {}), particlesKind: "dust", particlesDensity: 50 } })}
                  className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[8.5px] text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                >
                  + Film Dust
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Real-Time Live Program Monitor Pro VFX Canvas Overlay.
 * Mounts ONLY when Pro VFX, 3D LUT, RGB Curves, HSL Secondary, Track Matte, or Adjustment Layers
 * are active — keeping standard playback 100% hardware-native while rendering every Adobe-grade
 * effect live in the Program Monitor identically to the final MP4 export.
 */
export function LiveProVfxCanvas({
  videoRef,
  clipVfx,
  adjustmentLayers,
  sequenceTime,
  filterCss,
  transformCss,
  clipPath,
  opacity,
  videoFitMode = "cover", lightPreview=false
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  clipVfx?: ClipProVfx;
  adjustmentLayers?: AdjustmentLayer[];
  sequenceTime: number;
  filterCss: string;
  transformCss: string;
  clipPath?: string;
  opacity: number;
  videoFitMode?: "cover" | "contain";
  lightPreview?:boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scratchRef = useRef<ProVfxScratchState>({});
  const stateRef = useRef({ clipVfx, adjustmentLayers, sequenceTime, filterCss, videoFitMode });
  stateRef.current = { clipVfx, adjustmentLayers, sequenceTime, filterCss, videoFitMode };

  useEffect(() => {
    let raf = 0;
    let lastDraw = 0;

    const tick = (now: number) => {
      raf = window.requestAnimationFrame(tick);
      if (now - lastDraw < 33) return; // smooth 30fps live preview
      lastDraw = now;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;

      const { clipVfx: cv, adjustmentLayers: adjs, sequenceTime: seqT, filterCss: fCss, videoFitMode: fit } =
        stateRef.current;
      const merged = mergeProVfxWithAdjustments(cv, adjs, seqT);
      const hasAdjColor = Boolean(
        adjs?.some(
          a =>
            a.enabled &&
            seqT >= a.startTime &&
            seqT <= a.endTime &&
            (Math.abs(a.exposure ?? 0) > 0.5 ||
              Math.abs(a.contrast ?? 0) > 0.5 ||
              Math.abs(a.saturation ?? 0) > 0.5)
        )
      );
      if (!hasActiveProVfx(merged) && !hasAdjColor) return;

      const rect = canvas.getBoundingClientRect();
      const targetW = Math.min(lightPreview?360:640, Math.max(240, Math.round(rect.width || 640)));
      const targetH = Math.max(180, Math.round((targetW * (rect.height || 360)) / Math.max(1, rect.width || 640)));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, targetW, targetH);

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const scale = fit === "cover" ? Math.max(targetW / vw, targetH / vh) : Math.min(targetW / vw, targetH / vh);
      const dw = vw * scale;
      const dh = vh * scale;

      // Combine clip filter + active adjustment layer exposure/contrast/saturation
      const adjFilters: string[] = [];
      if (adjs) {
        for (const a of adjs) {
          if (!a.enabled || seqT < a.startTime || seqT > a.endTime) continue;
          const b = 1 + (a.exposure ?? 0) / 100;
          const c = 1 + (a.contrast ?? 0) / 100;
          const s = 1 + (a.saturation ?? 0) / 100;
          if (Math.abs(b - 1) > 0.01) adjFilters.push(`brightness(${b.toFixed(2)})`);
          if (Math.abs(c - 1) > 0.01) adjFilters.push(`contrast(${c.toFixed(2)})`);
          if (Math.abs(s - 1) > 0.01) adjFilters.push(`saturate(${s.toFixed(2)})`);
        }
      }
      const combinedFilter = [fCss && fCss !== "none" ? fCss : "", ...adjFilters].filter(Boolean).join(" ") || "none";

      ctx.save();
      ctx.filter = combinedFilter;
      ctx.drawImage(video, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
      ctx.restore();

      if (hasActiveProVfx(merged)) {
        try {
          applyProVfxToCanvas(canvas, ctx, merged, seqT, scratchRef.current);
        } catch {
          // Ignore cross-origin pixel security error if clip isn't blob-cached yet
        }
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [videoRef, lightPreview]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[7] h-full w-full"
      style={{
        opacity,
        transform: transformCss,
        clipPath
      }}
    />
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  unit = "",
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-0.5">
      <div className="flex justify-between text-[9.5px]">
        <span className="text-[#a1a1aa]">{label}</span>
        <span className="tabular-nums text-[#f5f5f7]">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="studio-slider w-full"
      />
    </label>
  );
}
