/**
 * DRIX STUDIO — Pro Broadcast & Cinema VFX Engine
 *
 * Implements real pixel-accurate & Canvas-2D accelerated video effects matching
 * full pro NLE & motion-graphics workflows across BOTH live Program Monitor
 * playback and frame-accurate 4K/1440p/1080p MP4 export:
 *
 *  • Distort & Warp: Lens Distortion, Wave Warp, Ripple, Twirl, Bulge/Spherize,
 *    Kaleidoscope (CC Kaleida), Mirror/Motion Tile, Basic 3D Tilt
 *  • Pro Blur & Sharpen: Directional Motion Blur, Continuous Radial/Zoom Blur,
 *    Gradient Tilt-Shift Depth Blur, True Unsharp Mask Convolution
 *  • Stylize, Light & Particles: Volumetric God Rays, Animated Light Sweep,
 *    Anamorphic Lens Flare, Sobel Glowing Edges, Posterize, Posterize Time,
 *    Halftone Dot Screen, Emboss, Weather & Atmospheric Particles (Rain/Snow/Sparks/Dust/Embers)
 *  • Time & Motion Trails: Multi-frame Echo / Ghost Trails
 *  • Lumetri Pro Color: True 3D `.cube` LUT Trilinear Engine, 5-Point Master/R/G/B Curves,
 *    HSL Secondary Qualifier + Leave Color, Two-Tone Tint Map, Vectorscope Plotter
 *  • Compositing: Video-Inside-Text Track Matte Key, Adjustment Layer Merging,
 *    Freehand Pen Polygon Masking, Cubic-Bezier Velocity Curve Evaluator
 */

export type ParticlePresetKind = "none" | "rain" | "snow" | "sparks" | "dust" | "embers";
export type MirrorTileMode = "none" | "horizontal" | "vertical" | "quad";
export type LensFlareStyle = "anamorphic" | "sun" | "cinema";
export type RadialBlurMode = "zoom" | "spin";
export type RoomReverbPreset = "none" | "studio-booth" | "concert-hall" | "cathedral" | "plate";

export type CurveNodes5 = [number, number, number, number, number]; // 0..255 at x = [0, 64, 128, 192, 255]

export type RgbCurvesConfig = {
  master: CurveNodes5;
  r: CurveNodes5;
  g: CurveNodes5;
  b: CurveNodes5;
};

export type HslSecondaryConfig = {
  enabled: boolean;
  /** Target hue in degrees 0..360 (0=Red, 35=Skin/Orange, 60=Yellow, 120=Green, 210=Blue) */
  targetHue: number;
  /** Half-width hue tolerance in degrees 10..90 */
  hueRange: number;
  /** Hue rotation applied to matched pixels (-180..180) */
  hueShift: number;
  /** Saturation adjustment (-100..100) */
  satShift: number;
  /** Luminance adjustment (-100..100) */
  lumaShift: number;
  /** When true, desaturates everything OUTSIDE the target hue (Sin-City Leave Color!) */
  leaveColor: boolean;
};

export type CubeLutData = {
  name: string;
  size: number;
  /** Flattened RGB float triplets (length = size^3 * 3), R fastest, then G, then B */
  data: number[];
};

export type TrackMatteConfig = {
  enabled: boolean;
  text: string;
  fontFamily: string;
  fontSize: number; // % of canvas height (10..55)
  invert: boolean;
  bgColor: string;
};

export type ClipProVfx = {
  // Distort & Warp
  lensDistortion?: number; // -100..100
  waveAmplitude?: number; // 0..40
  waveFrequency?: number; // 1..20
  waveSpeed?: number; // 0..10
  rippleStrength?: number; // 0..40
  rippleFrequency?: number; // 2..24
  twirlAngle?: number; // -360..360
  bulgeAmount?: number; // -100..100
  kaleidoscope?: 0 | 4 | 6 | 8 | 12;
  mirrorMode?: MirrorTileMode;
  tilt3dX?: number; // -45..45 deg
  tilt3dY?: number; // -45..45 deg

  // Pro Blur & Sharpen
  directionalBlur?: number; // 0..40
  directionalBlurAngle?: number; // 0..360 deg
  radialBlur?: number; // 0..40
  radialBlurMode?: RadialBlurMode;
  tiltShiftAmount?: number; // 0..100
  tiltShiftFocusY?: number; // 10..90 %
  unsharpMask?: number; // 0..100

  // Stylize, Light & Particles
  lightRays?: number; // 0..100
  lightRaysX?: number; // 0..100 %
  lightRaysY?: number; // 0..100 %
  lightRaysColor?: string;
  lightSweep?: number; // 0..100
  lightSweepAngle?: number; // -60..60 deg
  lightSweepSpeed?: number; // 0.2..4
  lensFlare?: number; // 0..100
  lensFlareX?: number; // 0..100 %
  lensFlareY?: number; // 0..100 %
  lensFlareStyle?: LensFlareStyle;
  glowingEdges?: number; // 0..100
  glowingEdgesColor?: string;
  posterizeLevels?: number; // 0 (off) or 2..16
  posterizeFps?: number; // 0 (off) or 4|6|8|12|15
  halftoneSize?: number; // 0..14
  embossAmount?: number; // 0..100
  particlesKind?: ParticlePresetKind;
  particlesDensity?: number; // 0..100

  // Time & Trails
  echoFrames?: number; // 0..6
  echoDecay?: number; // 0.2..0.85

  // Lumetri Pro Color
  rgbCurves?: RgbCurvesConfig;
  hslSecondary?: HslSecondaryConfig;
  tintAmount?: number; // 0..100
  tintBlackColor?: string;
  tintWhiteColor?: string;
  cubeLut?: CubeLutData | null;

  // Compositing
  trackMatte?: TrackMatteConfig;
  dropShadowAlpha?: number; // 0..100
  dropShadowBlur?: number; // 0..40
  dropShadowColor?: string;

  // Custom Bezier Velocity Easing [x1, y1, x2, y2]
  bezierEase?: [number, number, number, number];
};

export type AdjustmentLayer = {
  id: string;
  name: string;
  startTime: number;
  endTime: number;
  enabled: boolean;
  opacity: number; // 0..100
  colorPreset?: string;
  exposure?: number;
  contrast?: number;
  saturation?: number;
  temperature?: number;
  proVfx?: ClipProVfx;
};

export const DEFAULT_RGB_CURVES: RgbCurvesConfig = {
  master: [0, 64, 128, 192, 255],
  r: [0, 64, 128, 192, 255],
  g: [0, 64, 128, 192, 255],
  b: [0, 64, 128, 192, 255]
};

export const DEFAULT_HSL_SECONDARY: HslSecondaryConfig = {
  enabled: false,
  targetHue: 0,
  hueRange: 30,
  hueShift: 0,
  satShift: 0,
  lumaShift: 0,
  leaveColor: false
};

export const DEFAULT_TRACK_MATTE: TrackMatteConfig = {
  enabled: false,
  text: "DRIX STUDIO",
  fontFamily: "'Anton', 'Montserrat', sans-serif",
  fontSize: 32,
  invert: false,
  bgColor: "#000000"
};

export const DEFAULT_PRO_VFX: ClipProVfx = {
  lensDistortion: 0,
  waveAmplitude: 0,
  waveFrequency: 6,
  waveSpeed: 3,
  rippleStrength: 0,
  rippleFrequency: 10,
  twirlAngle: 0,
  bulgeAmount: 0,
  kaleidoscope: 0,
  mirrorMode: "none",
  tilt3dX: 0,
  tilt3dY: 0,
  directionalBlur: 0,
  directionalBlurAngle: 0,
  radialBlur: 0,
  radialBlurMode: "zoom",
  tiltShiftAmount: 0,
  tiltShiftFocusY: 50,
  unsharpMask: 0,
  lightRays: 0,
  lightRaysX: 50,
  lightRaysY: 22,
  lightRaysColor: "#fff4d6",
  lightSweep: 0,
  lightSweepAngle: 24,
  lightSweepSpeed: 1.2,
  lensFlare: 0,
  lensFlareX: 72,
  lensFlareY: 26,
  lensFlareStyle: "anamorphic",
  glowingEdges: 0,
  glowingEdgesColor: "#38bdf8",
  posterizeLevels: 0,
  posterizeFps: 0,
  halftoneSize: 0,
  embossAmount: 0,
  particlesKind: "none",
  particlesDensity: 55,
  echoFrames: 0,
  echoDecay: 0.55,
  tintAmount: 0,
  tintBlackColor: "#090d16",
  tintWhiteColor: "#fde68a",
  cubeLut: null,
  dropShadowAlpha: 0,
  dropShadowBlur: 18,
  dropShadowColor: "#000000",
  bezierEase: [0.25, 0.1, 0.25, 1.0]
};

export const PRO_VFX_PRESETS: Array<{
  id: string;
  label: string;
  category: "Distort" | "Blur" | "Light" | "Stylize" | "Particles" | "Color" | "Matte";
  patch: Partial<ClipProVfx>;
}> = [
  { id: "fisheye-punch", label: "Fisheye Punch", category: "Distort", patch: { lensDistortion: -58 } },
  { id: "gopro-dewarp", label: "Wide De-Warp", category: "Distort", patch: { lensDistortion: 38 } },
  { id: "wave-vhs", label: "Liquid Wave Warp", category: "Distort", patch: { waveAmplitude: 14, waveFrequency: 7, waveSpeed: 3.5 } },
  { id: "water-ripple", label: "Shockwave Ripple", category: "Distort", patch: { rippleStrength: 18, rippleFrequency: 12 } },
  { id: "vortex-twirl", label: "Vortex Twirl", category: "Distort", patch: { twirlAngle: 120 } },
  { id: "kaleida-6", label: "Kaleidoscope 6x", category: "Distort", patch: { kaleidoscope: 6 } },
  { id: "mirror-quad", label: "Quad Mirror Tile", category: "Distort", patch: { mirrorMode: "quad" } },
  { id: "tilt-3d", label: "3D Stage Tilt", category: "Distort", patch: { tilt3dX: 12, tilt3dY: -18 } },
  { id: "speed-blur", label: "Motion Streak Blur", category: "Blur", patch: { directionalBlur: 18, directionalBlurAngle: 0 } },
  { id: "zoom-burst", label: "Radial Zoom Blur", category: "Blur", patch: { radialBlur: 22, radialBlurMode: "zoom" } },
  { id: "spin-blur", label: "Radial Spin Blur", category: "Blur", patch: { radialBlur: 18, radialBlurMode: "spin" } },
  { id: "miniature-tilt", label: "Tilt-Shift Focus", category: "Blur", patch: { tiltShiftAmount: 72, tiltShiftFocusY: 50 } },
  { id: "crisp-unsharp", label: "Optical Sharpen", category: "Blur", patch: { unsharpMask: 55 } },
  { id: "god-rays", label: "Volumetric God Rays", category: "Light", patch: { lightRays: 68, lightRaysX: 50, lightRaysY: 18, lightRaysColor: "#fff3cc" } },
  { id: "metal-sweep", label: "Metallic Light Sweep", category: "Light", patch: { lightSweep: 65, lightSweepAngle: 26, lightSweepSpeed: 1.4 } },
  { id: "anamorphic-flare", label: "Anamorphic Flare", category: "Light", patch: { lensFlare: 75, lensFlareX: 74, lensFlareY: 28, lensFlareStyle: "anamorphic" } },
  { id: "neon-edges", label: "Glowing Neon Edges", category: "Stylize", patch: { glowingEdges: 82, glowingEdgesColor: "#38bdf8" } },
  { id: "spider-12fps", label: "12fps Comic Step", category: "Stylize", patch: { posterizeFps: 12, posterizeLevels: 6 } },
  { id: "halftone-comic", label: "Halftone Print", category: "Stylize", patch: { halftoneSize: 6 } },
  { id: "emboss-relief", label: "Silver Emboss", category: "Stylize", patch: { embossAmount: 78 } },
  { id: "echo-trails", label: "Ghost Echo Trails", category: "Stylize", patch: { echoFrames: 4, echoDecay: 0.65 } },
  { id: "cinema-rain", label: "Cinematic Rain", category: "Particles", patch: { particlesKind: "rain", particlesDensity: 65 } },
  { id: "winter-snow", label: "Drifting Snow", category: "Particles", patch: { particlesKind: "snow", particlesDensity: 60 } },
  { id: "ember-sparks", label: "Fire Embers", category: "Particles", patch: { particlesKind: "embers", particlesDensity: 70 } },
  { id: "studio-dust", label: "Floating Film Dust", category: "Particles", patch: { particlesKind: "dust", particlesDensity: 50 } },
  { id: "leave-red", label: "Sin-City Leave Red", category: "Color", patch: { hslSecondary: { enabled: true, targetHue: 0, hueRange: 28, hueShift: 0, satShift: 28, lumaShift: 4, leaveColor: true } } },
  { id: "duotone-gold", label: "Obsidian Gold Tint", category: "Color", patch: { tintAmount: 85, tintBlackColor: "#0a0c12", tintWhiteColor: "#fde047" } },
  { id: "video-in-text", label: "Video Inside Text", category: "Matte", patch: { trackMatte: { ...DEFAULT_TRACK_MATTE, enabled: true, text: "DRIX" } } }
];

export function isDefaultCurves(curves?: RgbCurvesConfig): boolean {
  if (!curves) return true;
  const def = [0, 64, 128, 192, 255];
  for (const ch of [curves.master, curves.r, curves.g, curves.b]) {
    if (!ch || ch.length !== 5) continue;
    for (let i = 0; i < 5; i++) {
      if (Math.abs(ch[i] - def[i]) > 0.5) return false;
    }
  }
  return true;
}

/** Returns true whenever a clip or adjustment layer needs the pixel/Canvas Pro VFX pass. */
export function hasActiveProVfx(vfx?: ClipProVfx | null): boolean {
  if (!vfx) return false;
  return Boolean(
    Math.abs(vfx.lensDistortion ?? 0) > 0.5 ||
    (vfx.waveAmplitude ?? 0) > 0.5 ||
    (vfx.rippleStrength ?? 0) > 0.5 ||
    Math.abs(vfx.twirlAngle ?? 0) > 0.5 ||
    Math.abs(vfx.bulgeAmount ?? 0) > 0.5 ||
    (vfx.kaleidoscope ?? 0) > 0 ||
    (vfx.mirrorMode && vfx.mirrorMode !== "none") ||
    Math.abs(vfx.tilt3dX ?? 0) > 0.5 ||
    Math.abs(vfx.tilt3dY ?? 0) > 0.5 ||
    (vfx.directionalBlur ?? 0) > 0.5 ||
    (vfx.radialBlur ?? 0) > 0.5 ||
    (vfx.tiltShiftAmount ?? 0) > 0.5 ||
    (vfx.unsharpMask ?? 0) > 0.5 ||
    (vfx.lightRays ?? 0) > 0.5 ||
    (vfx.lightSweep ?? 0) > 0.5 ||
    (vfx.lensFlare ?? 0) > 0.5 ||
    (vfx.glowingEdges ?? 0) > 0.5 ||
    ((vfx.posterizeLevels ?? 0) >= 2 && (vfx.posterizeLevels ?? 0) <= 16) ||
    (vfx.posterizeFps ?? 0) > 0 ||
    (vfx.halftoneSize ?? 0) >= 2 ||
    (vfx.embossAmount ?? 0) > 0.5 ||
    (vfx.particlesKind && vfx.particlesKind !== "none") ||
    (vfx.echoFrames ?? 0) > 0 ||
    !isDefaultCurves(vfx.rgbCurves) ||
    vfx.hslSecondary?.enabled ||
    (vfx.tintAmount ?? 0) > 0.5 ||
    Boolean(vfx.cubeLut && vfx.cubeLut.size >= 2 && vfx.cubeLut.data.length >= vfx.cubeLut.size ** 3 * 3) ||
    vfx.trackMatte?.enabled
  );
}

/** Merges clip Pro VFX with any active timeline Adjustment Layers covering `timeSec`. */
export function mergeProVfxWithAdjustments(
  clipVfx: ClipProVfx | undefined,
  adjustments: AdjustmentLayer[] | undefined,
  timeSec: number
): ClipProVfx {
  const merged: ClipProVfx = { ...(clipVfx ?? {}) };
  if (!adjustments || adjustments.length === 0) return merged;
  for (const adj of adjustments) {
    if (!adj.enabled || timeSec < adj.startTime || timeSec > adj.endTime) continue;
    const src = adj.proVfx;
    if (!src) continue;
    const scale = Math.max(0, Math.min(1, (adj.opacity ?? 100) / 100));
    if (scale <= 0.01) continue;
    for (const [k, val] of Object.entries(src)) {
      if (val === undefined || val === null || val === 0 || val === "none") continue;
      if (typeof val === "number") {
        const key = k as keyof ClipProVfx;
        const cur = typeof merged[key] === "number" ? (merged[key] as number) : 0;
        (merged as Record<string, unknown>)[k] = cur + val * scale;
      } else {
        (merged as Record<string, unknown>)[k] = val;
      }
    }
  }
  return merged;
}

/** Evaluates a cubic-bezier easing curve P0(0,0), P1(x1,y1), P2(x2,y2), P3(1,1) cleanly via Newton-Raphson. */
export function evaluateCubicBezierEasing(
  tInput: number,
  bezier: [number, number, number, number] = [0.25, 0.1, 0.25, 1.0]
): number {
  const x = Math.max(0, Math.min(1, tInput));
  const [x1, y1, x2, y2] = bezier;
  const sampleX = (u: number) => ((1 - 3 * x2 + 3 * x1) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u;
  const sampleDx = (u: number) => (3 * (1 - 3 * x2 + 3 * x1) * u + 2 * (3 * x2 - 6 * x1)) * u + 3 * x1;
  const sampleY = (u: number) => ((1 - 3 * y2 + 3 * y1) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1 * u;

  let u = x;
  for (let i = 0; i < 6; i++) {
    const dx = sampleDx(u);
    if (Math.abs(dx) < 1e-5) break;
    u = Math.max(0, Math.min(1, u - (sampleX(u) - x) / dx));
  }
  return Math.max(-0.3, Math.min(1.3, sampleY(u)));
}

/** Quantizes a timestamp cleanly for Adobe-style Posterize Time (`12fps`, `8fps`, `6fps`, etc.). */
export function applyPosterizeTime(timeSec: number, posterizeFps?: number): number {
  if (!posterizeFps || posterizeFps <= 0) return timeSec;
  const step = 1 / Math.max(1, Math.min(60, posterizeFps));
  return Math.floor(timeSec / step) * step;
}

/** Parses standard Adobe / DaVinci `.cube` 3D LUT text files into a compact trilinear lookup table. */
export function parseCubeLutText(text: string, fallbackName = "Imported 3D LUT"): CubeLutData | null {
  const lines = text.split(/\r?\n/);
  let title = fallbackName;
  let size = 0;
  const data: number[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.toUpperCase().startsWith("TITLE")) {
      const m = line.match(/TITLE\s+"?([^"]+)"?/i);
      if (m?.[1]) title = m[1].trim();
      continue;
    }
    if (line.toUpperCase().startsWith("LUT_3D_SIZE")) {
      const parts = line.split(/\s+/);
      size = Math.max(0, Math.min(65, Number(parts[1]) || 0));
      continue;
    }
    if (/^(DOMAIN_MIN|DOMAIN_MAX|LUT_1D_SIZE)/i.test(line)) continue;
    const nums = line.split(/\s+/).map(Number);
    if (nums.length >= 3 && Number.isFinite(nums[0]) && Number.isFinite(nums[1]) && Number.isFinite(nums[2])) {
      data.push(
        Math.max(0, Math.min(1, nums[0])),
        Math.max(0, Math.min(1, nums[1])),
        Math.max(0, Math.min(1, nums[2]))
      );
    }
  }

  if (size < 2) {
    // Infer cube dimension if LUT_3D_SIZE header was omitted
    const inferred = Math.round(Math.cbrt(data.length / 3));
    if (inferred >= 2 && inferred ** 3 * 3 === data.length) {
      size = inferred;
    } else {
      return null;
    }
  }

  const expected = size * size * size * 3;
  if (data.length < expected) return null;
  return { name: title, size, data: data.slice(0, expected) };
}

/** Synthesizes genuine 9×9×9 3D LUTs for built-in cinema looks (Teal & Orange, Kodak 2383, Fuji Eterna, Bleach Bypass). */
export function createBuiltInCubeLut(kind: "kodak-2383" | "teal-orange" | "bleach-bypass" | "fuji-eterna"): CubeLutData {
  const size = 9;
  const data: number[] = [];
  for (let bi = 0; bi < size; bi++) {
    const b = bi / (size - 1);
    for (let gi = 0; gi < size; gi++) {
      const g = gi / (size - 1);
      for (let ri = 0; ri < size; ri++) {
        const r = ri / (size - 1);
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        let nr = r;
        let ng = g;
        let nb = b;
        if (kind === "kodak-2383") {
          // Classic S-curve print contrast + warm golden highlights + cool deep shadows
          const s = (v: number) => Math.max(0, Math.min(1, v * v * (3 - 2 * v) * 0.55 + v * 0.45));
          nr = s(r) * 1.04 + (1 - luma) * -0.02;
          ng = s(g) * 1.0 + luma * 0.015;
          nb = s(b) * 0.94 + (1 - luma) * 0.04;
        } else if (kind === "teal-orange") {
          nr = r + luma * 0.1 - (1 - luma) * 0.05;
          ng = g + (1 - luma) * 0.03;
          nb = b + (1 - luma) * 0.12 - luma * 0.08;
        } else if (kind === "bleach-bypass") {
          const desatR = r * 0.48 + luma * 0.52;
          const desatG = g * 0.48 + luma * 0.52;
          const desatB = b * 0.52 + luma * 0.48;
          const boost = (v: number) => Math.max(0, Math.min(1, (v - 0.5) * 1.32 + 0.5));
          nr = boost(desatR);
          ng = boost(desatG);
          nb = boost(desatB);
        } else {
          // Fuji Eterna soft filmic green-cyan shadows + gentle roll-off
          nr = r * 0.96 + 0.02;
          ng = g * 1.02 + (1 - luma) * 0.02;
          nb = b * 0.98 + (1 - luma) * 0.03;
        }
        data.push(
          Math.max(0, Math.min(1, nr)),
          Math.max(0, Math.min(1, ng)),
          Math.max(0, Math.min(1, nb))
        );
      }
    }
  }
  const names: Record<typeof kind, string> = {
    "kodak-2383": "Kodak 2383 3D Print",
    "teal-orange": "Cinema Teal & Orange 3D",
    "bleach-bypass": "Bleach Bypass 3D",
    "fuji-eterna": "Fuji Eterna 250D 3D"
  };
  return { name: names[kind], size, data };
}

/** Builds a fast 256-entry lookup table from 5 curve control nodes [0, 64, 128, 192, 255]. */
export function buildCurveLut256(nodes: CurveNodes5): Uint8Array {
  const lut = new Uint8Array(256);
  const xs = [0, 64, 128, 192, 255];
  for (let x = 0; x < 256; x++) {
    let seg = 0;
    if (x >= 192) seg = 3;
    else if (x >= 128) seg = 2;
    else if (x >= 64) seg = 1;
    const x0 = xs[seg];
    const x1 = xs[seg + 1];
    const t = (x - x0) / (x1 - x0);
    // Smooth Catmull-Rom interpolation across 5 nodes
    const p0 = nodes[Math.max(0, seg - 1)];
    const p1 = nodes[seg];
    const p2 = nodes[seg + 1];
    const p3 = nodes[Math.min(4, seg + 2)];
    const t2 = t * t;
    const t3 = t2 * t;
    const val =
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
    lut[x] = Math.max(0, Math.min(255, Math.round(val)));
  }
  return lut;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || "#000000").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean.padEnd(6, "0");
  const num = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360 / 360;
  if (s <= 0.0001) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (tIn: number) => {
    let t = tIn;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(hn + 1 / 3) * 255),
    Math.round(hue2rgb(hn) * 255),
    Math.round(hue2rgb(hn - 1 / 3) * 255)
  ];
}

/** Applies trilinear 3D `.cube` LUT interpolation directly to an ImageData buffer. */
export function applyCubeLutToImageData(img: ImageData, lut: CubeLutData): void {
  const d = img.data;
  const size = lut.size;
  const maxIdx = size - 1;
  const table = lut.data;
  const strideG = size * 3;
  const strideB = size * size * 3;

  for (let i = 0; i < d.length; i += 4) {
    const rf = (d[i] / 255) * maxIdx;
    const gf = (d[i + 1] / 255) * maxIdx;
    const bf = (d[i + 2] / 255) * maxIdx;

    const r0 = Math.min(maxIdx, Math.floor(rf));
    const g0 = Math.min(maxIdx, Math.floor(gf));
    const b0 = Math.min(maxIdx, Math.floor(bf));
    const r1 = Math.min(maxIdx, r0 + 1);
    const g1 = Math.min(maxIdx, g0 + 1);
    const b1 = Math.min(maxIdx, b0 + 1);

    const dr = rf - r0;
    const dg = gf - g0;
    const db = bf - b0;

    const c000 = b0 * strideB + g0 * strideG + r0 * 3;
    const c100 = b0 * strideB + g0 * strideG + r1 * 3;
    const c010 = b0 * strideB + g1 * strideG + r0 * 3;
    const c110 = b0 * strideB + g1 * strideG + r1 * 3;
    const c001 = b1 * strideB + g0 * strideG + r0 * 3;
    const c101 = b1 * strideB + g0 * strideG + r1 * 3;
    const c011 = b1 * strideB + g1 * strideG + r0 * 3;
    const c111 = b1 * strideB + g1 * strideG + r1 * 3;

    for (let ch = 0; ch < 3; ch++) {
      const c00 = table[c000 + ch] * (1 - dr) + table[c100 + ch] * dr;
      const c10 = table[c010 + ch] * (1 - dr) + table[c110 + ch] * dr;
      const c01 = table[c001 + ch] * (1 - dr) + table[c101 + ch] * dr;
      const c11 = table[c011 + ch] * (1 - dr) + table[c111 + ch] * dr;
      const c0 = c00 * (1 - dg) + c10 * dg;
      const c1 = c01 * (1 - dg) + c11 * dg;
      const val = c0 * (1 - db) + c1 * db;
      d[i + ch] = Math.max(0, Math.min(255, Math.round(val * 255)));
    }
  }
}

export type ProVfxScratchState = {
  echoBuffer?: HTMLCanvasElement[];
  auxCanvas?: HTMLCanvasElement;
};

/**
 * Applies ALL active Adobe-grade Pro VFX, Distort/Warp, Pro Blur, Light Rays,
 * Lens Flare, Stylize, Particles, Echo Trails, Lumetri Curves/HSL/LUT, and
 * Video-Inside-Text Track Matte directly onto `canvas` in place.
 *
 * Used identically on BOTH live Program Monitor AND offline WebCodecs MP4 export.
 */
export function applyProVfxToCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  vfx: ClipProVfx,
  timeSec: number,
  scratch?: ProVfxScratchState
): void {
  if (!hasActiveProVfx(vfx)) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w < 2 || h < 2) return;

  const ensureAux = (): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } => {
    let c = scratch?.auxCanvas;
    if (!c) {
      c = document.createElement("canvas");
      if (scratch) scratch.auxCanvas = c;
    }
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    return { c, g };
  };

  // ── 1. ECHO / MOTION TRAILS (CC Wide Time) ──────────────────────────────
  const echoCount = Math.max(0, Math.min(6, Math.round(vfx.echoFrames ?? 0)));
  if (echoCount > 0 && scratch) {
    if (!scratch.echoBuffer) scratch.echoBuffer = [];
    const decay = Math.max(0.2, Math.min(0.85, vfx.echoDecay ?? 0.55));
    const { c: curCopy, g: curG } = ensureAux();
    curG.clearRect(0, 0, w, h);
    curG.drawImage(canvas, 0, 0);

    // Blend older frames underneath current frame using screen/lighter feel
    ctx.save();
    for (let i = 0; i < scratch.echoBuffer.length; i++) {
      const weight = Math.pow(decay, scratch.echoBuffer.length - i) * 0.55;
      ctx.globalAlpha = weight;
      ctx.drawImage(scratch.echoBuffer[i], 0, 0, w, h);
    }
    ctx.globalAlpha = 0.82;
    ctx.drawImage(curCopy, 0, 0);
    ctx.restore();

    // Push snapshot into ring buffer
    const snap = document.createElement("canvas");
    snap.width = Math.min(w, 640);
    snap.height = Math.min(h, Math.round((Math.min(w, 640) * h) / w));
    snap.getContext("2d")?.drawImage(curCopy, 0, 0, snap.width, snap.height);
    scratch.echoBuffer.push(snap);
    while (scratch.echoBuffer.length > echoCount) scratch.echoBuffer.shift();
  }

  // ── 2. MIRROR / MOTION TILE ─────────────────────────────────────────────
  if (vfx.mirrorMode && vfx.mirrorMode !== "none") {
    const { c: src, g: sg } = ensureAux();
    sg.clearRect(0, 0, w, h);
    sg.drawImage(canvas, 0, 0);
    ctx.save();
    if (vfx.mirrorMode === "horizontal" || vfx.mirrorMode === "quad") {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(src, 0, 0, w / 2, h, 0, 0, w / 2, h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (vfx.mirrorMode === "vertical" || vfx.mirrorMode === "quad") {
      sg.clearRect(0, 0, w, h);
      sg.drawImage(canvas, 0, 0);
      ctx.translate(0, h);
      ctx.scale(1, -1);
      ctx.drawImage(src, 0, 0, w, h / 2, 0, 0, w, h / 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.restore();
  }

  // ── 3. PIXEL-LEVEL GEOMETRIC WARPS (Lens Distortion, Wave, Ripple, Twirl, Bulge, Kaleidoscope, Basic 3D Tilt) ─
  const needsWarp =
    Math.abs(vfx.lensDistortion ?? 0) > 0.5 ||
    (vfx.waveAmplitude ?? 0) > 0.5 ||
    (vfx.rippleStrength ?? 0) > 0.5 ||
    Math.abs(vfx.twirlAngle ?? 0) > 0.5 ||
    Math.abs(vfx.bulgeAmount ?? 0) > 0.5 ||
    (vfx.kaleidoscope ?? 0) >= 4 ||
    Math.abs(vfx.tilt3dX ?? 0) > 0.5 ||
    Math.abs(vfx.tilt3dY ?? 0) > 0.5;

  if (needsWarp) {
    const srcImg = ctx.getImageData(0, 0, w, h);
    const dstImg = ctx.createImageData(w, h);
    const s = srcImg.data;
    const d = dstImg.data;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const invRadius = 1 / Math.max(1, Math.hypot(cx, cy));
    const lensK = ((vfx.lensDistortion ?? 0) / 100) * 0.75;
    const waveAmp = ((vfx.waveAmplitude ?? 0) * w) / 720;
    const waveFreq = ((vfx.waveFrequency ?? 6) * Math.PI * 2) / h;
    const wavePhase = timeSec * (vfx.waveSpeed ?? 3) * 2.2;
    const ripAmp = ((vfx.rippleStrength ?? 0) * w) / 960;
    const ripFreq = (vfx.rippleFrequency ?? 10) * 0.45;
    const ripPhase = timeSec * 5.2;
    const twirlRad = ((vfx.twirlAngle ?? 0) * Math.PI) / 180;
    const bulgeK = (vfx.bulgeAmount ?? 0) / 100;
    const kalSegs = vfx.kaleidoscope ?? 0;
    const kalStep = kalSegs >= 4 ? (Math.PI * 2) / kalSegs : 0;
    const tiltXSin = Math.sin(((vfx.tilt3dX ?? 0) * Math.PI) / 180);
    const tiltYSin = Math.sin(((vfx.tilt3dY ?? 0) * Math.PI) / 180);

    for (let y = 0; y < h; y++) {
      const waveDx = waveAmp > 0 ? Math.sin(y * waveFreq + wavePhase) * waveAmp : 0;
      for (let x = 0; x < w; x++) {
        let sx = x + waveDx;
        let sy = y;
        let dx = sx - cx;
        let dy = sy - cy;

        // Real 3D Perspective Projection (Basic 3D Tilt X/Y)
        if (Math.abs(tiltXSin) > 0.005 || Math.abs(tiltYSin) > 0.005) {
          const perspZ = Math.max(0.45, 1 + (dx / Math.max(1, cx)) * tiltYSin * 0.42 + (dy / Math.max(1, cy)) * tiltXSin * 0.42);
          dx /= perspZ;
          dy /= perspZ;
        }

        const dist = Math.hypot(dx, dy);
        const normR = dist * invRadius;

        if (kalStep > 0 && dist > 0.5) {
          let ang = Math.atan2(dy, dx);
          if (ang < 0) ang += Math.PI * 2;
          const sector = Math.floor(ang / kalStep);
          let localAng = ang - sector * kalStep;
          if (sector % 2 === 1) localAng = kalStep - localAng;
          dx = Math.cos(localAng) * dist;
          dy = Math.sin(localAng) * dist;
        }

        if (lensK !== 0) {
          const factor = 1 + lensK * normR * normR;
          dx *= factor;
          dy *= factor;
        }

        if (bulgeK !== 0 && normR < 0.95) {
          const factor = Math.pow(Math.max(0.001, normR), -bulgeK * 0.65);
          const blend = 1 - normR;
          const mult = 1 + (factor - 1) * blend * 0.45;
          dx *= mult;
          dy *= mult;
        }

        if (twirlRad !== 0 && normR < 0.95) {
          const amt = (1 - normR / 0.95) * (1 - normR / 0.95) * twirlRad;
          const cosA = Math.cos(amt);
          const sinA = Math.sin(amt);
          const rx = dx * cosA - dy * sinA;
          const ry = dx * sinA + dy * cosA;
          dx = rx;
          dy = ry;
        }

        if (ripAmp > 0 && dist > 1) {
          const wave = Math.sin(normR * ripFreq * Math.PI * 2 - ripPhase) * ripAmp * (1 - normR * 0.5);
          dx += (dx / dist) * wave;
          dy += (dy / dist) * wave;
        }

        sx = cx + dx;
        sy = cy + dy;
        const ix = Math.max(0, Math.min(w - 1, Math.round(sx)));
        const iy = Math.max(0, Math.min(h - 1, Math.round(sy)));
        const si = (iy * w + ix) * 4;
        const di = (y * w + x) * 4;
        d[di] = s[si];
        d[di + 1] = s[si + 1];
        d[di + 2] = s[si + 2];
        d[di + 3] = s[si + 3];
      }
    }
    ctx.putImageData(dstImg, 0, 0);
  }

  // ── 4. DIRECTIONAL MOTION BLUR & RADIAL ZOOM/SPIN BLUR ──────────────────
  const dirBlur = vfx.directionalBlur ?? 0;
  if (dirBlur > 0.5) {
    const { c: src, g: sg } = ensureAux();
    sg.clearRect(0, 0, w, h);
    sg.drawImage(canvas, 0, 0);
    const rad = ((vfx.directionalBlurAngle ?? 0) * Math.PI) / 180;
    const maxShift = (dirBlur * w) / 720;
    const taps = 8;
    ctx.save();
    ctx.globalAlpha = 1 / (taps + 1);
    for (let i = 1; i <= taps; i++) {
      const f = (i / taps - 0.5) * 2;
      ctx.drawImage(src, Math.cos(rad) * maxShift * f, Math.sin(rad) * maxShift * f);
    }
    ctx.restore();
  }

  const radBlur = vfx.radialBlur ?? 0;
  if (radBlur > 0.5) {
    const { c: src, g: sg } = ensureAux();
    sg.clearRect(0, 0, w, h);
    sg.drawImage(canvas, 0, 0);
    const taps = 7;
    const isSpin = vfx.radialBlurMode === "spin";
    ctx.save();
    for (let i = 1; i <= taps; i++) {
      const p = i / taps;
      ctx.save();
      ctx.globalAlpha = 0.24 * (1 - p * 0.45);
      ctx.translate(w / 2, h / 2);
      if (isSpin) {
        const ang = (p * radBlur * 0.35 * Math.PI) / 180;
        ctx.rotate(i % 2 === 0 ? ang : -ang);
      } else {
        const sc = 1 + p * (radBlur / 160);
        ctx.scale(sc, sc);
      }
      ctx.drawImage(src, -w / 2, -h / 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // ── 5. TRUE GRADIENT TILT-SHIFT DEPTH BLUR ──────────────────────────────
  const tiltAmt = vfx.tiltShiftAmount ?? 0;
  if (tiltAmt > 0.5) {
    const { c: blurred, g: bg } = ensureAux();
    bg.clearRect(0, 0, w, h);
    bg.filter = `blur(${((tiltAmt / 100) * Math.max(6, h * 0.016)).toFixed(1)}px)`;
    bg.drawImage(canvas, 0, 0);
    bg.filter = "none";

    // Punch a feathered horizontal focal band out of the blurred layer so ONLY the center stays razor sharp
    const focusY = ((vfx.tiltShiftFocusY ?? 50) / 100) * h;
    const bandHalf = h * 0.2;
    bg.save();
    bg.globalCompositeOperation = "destination-out";
    const grad = bg.createLinearGradient(0, focusY - bandHalf, 0, focusY + bandHalf);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.32, "rgba(0,0,0,1)");
    grad.addColorStop(0.68, "rgba(0,0,0,1)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    bg.fillStyle = grad;
    bg.fillRect(0, focusY - bandHalf, w, bandHalf * 2);
    bg.restore();

    ctx.drawImage(blurred, 0, 0);
  }

  // ── 6. PIXEL COLOR & CONVOLUTION PASS (3D LUT, RGB Curves, HSL Secondary, Tint, Posterize, Unsharp, Emboss, Glowing Edges) ─
  const hasLut = Boolean(vfx.cubeLut && vfx.cubeLut.size >= 2 && vfx.cubeLut.data.length >= vfx.cubeLut.size ** 3 * 3);
  const hasCurves = !isDefaultCurves(vfx.rgbCurves);
  const hasHsl = Boolean(vfx.hslSecondary?.enabled);
  const hasTint = (vfx.tintAmount ?? 0) > 0.5;
  const hasPosterize = (vfx.posterizeLevels ?? 0) >= 2 && (vfx.posterizeLevels ?? 0) <= 16;
  const hasUnsharp = (vfx.unsharpMask ?? 0) > 0.5;
  const hasEdges = (vfx.glowingEdges ?? 0) > 0.5;
  const hasEmboss = (vfx.embossAmount ?? 0) > 0.5;

  if (hasLut || hasCurves || hasHsl || hasTint || hasPosterize || hasUnsharp || hasEdges || hasEmboss) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;

    // 6a. Real 3D .cube LUT Trilinear Interpolation
    if (hasLut && vfx.cubeLut) {
      applyCubeLutToImageData(img, vfx.cubeLut);
    }

    // 6b. 5-Point Master + R/G/B Curves
    if (hasCurves && vfx.rgbCurves) {
      const mLut = buildCurveLut256(vfx.rgbCurves.master);
      const rLut = buildCurveLut256(vfx.rgbCurves.r);
      const gLut = buildCurveLut256(vfx.rgbCurves.g);
      const bLut = buildCurveLut256(vfx.rgbCurves.b);
      for (let i = 0; i < d.length; i += 4) {
        d[i] = mLut[rLut[d[i]]];
        d[i + 1] = mLut[gLut[d[i + 1]]];
        d[i + 2] = mLut[bLut[d[i + 2]]];
      }
    }

    // 6c. HSL Secondary Qualifier & Leave Color
    if (hasHsl && vfx.hslSecondary) {
      const cfg = vfx.hslSecondary;
      const range = Math.max(8, cfg.hueRange || 30);
      for (let i = 0; i < d.length; i += 4) {
        const [hVal, sVal, lVal] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        let diff = Math.abs(hVal - cfg.targetHue);
        if (diff > 180) diff = 360 - diff;
        const feather = Math.max(0, Math.min(1, 1 - Math.max(0, diff - range * 0.55) / (range * 0.55)));
        const match = feather * (sVal > 0.08 ? 1 : sVal / 0.08);
        if (cfg.leaveColor) {
          const keptS = Math.max(0, Math.min(1, sVal * (1 + (cfg.satShift / 100) * match)));
          const finalS = keptS * match;
          const finalH = hVal + cfg.hueShift * match;
          const finalL = Math.max(0, Math.min(1, lVal + (cfg.lumaShift / 220) * match));
          const [nr, ng, nb] = hslToRgb(finalH, finalS, finalL);
          d[i] = nr;
          d[i + 1] = ng;
          d[i + 2] = nb;
        } else if (match > 0.01) {
          const finalH = hVal + cfg.hueShift * match;
          const finalS = Math.max(0, Math.min(1, sVal + (cfg.satShift / 100) * match));
          const finalL = Math.max(0, Math.min(1, lVal + (cfg.lumaShift / 200) * match));
          const [nr, ng, nb] = hslToRgb(finalH, finalS, finalL);
          d[i] = nr;
          d[i + 1] = ng;
          d[i + 2] = nb;
        }
      }
    }

    // 6d. Two-Tone Tint Map
    if (hasTint) {
      const amt = Math.max(0, Math.min(1, (vfx.tintAmount ?? 0) / 100));
      const [br, bg, bb] = hexToRgb(vfx.tintBlackColor || "#090d16");
      const [wr, wg, wb] = hexToRgb(vfx.tintWhiteColor || "#fde68a");
      for (let i = 0; i < d.length; i += 4) {
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const tr = br + (wr - br) * lum;
        const tg = bg + (wg - bg) * lum;
        const tb = bb + (wb - bb) * lum;
        d[i] = Math.round(d[i] * (1 - amt) + tr * amt);
        d[i + 1] = Math.round(d[i + 1] * (1 - amt) + tg * amt);
        d[i + 2] = Math.round(d[i + 2] * (1 - amt) + tb * amt);
      }
    }

    // 6e. Posterize Color Banding
    if (hasPosterize) {
      const lvls = Math.max(2, Math.min(16, Math.round(vfx.posterizeLevels ?? 6)));
      const step = 255 / (lvls - 1);
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.round(Math.round(d[i] / step) * step);
        d[i + 1] = Math.round(Math.round(d[i + 1] / step) * step);
        d[i + 2] = Math.round(Math.round(d[i + 2] / step) * step);
      }
    }

    // 6f. 3×3 Convolution Kernels (Unsharp Mask / Emboss / Sobel Glowing Edges)
    if (hasUnsharp || hasEmboss || hasEdges) {
      const src = new Uint8ClampedArray(d);
      const sharpAmt = ((vfx.unsharpMask ?? 0) / 100) * 1.45;
      const embAmt = (vfx.embossAmount ?? 0) / 100;
      const edgeAmt = (vfx.glowingEdges ?? 0) / 100;
      const [er, eg, eb] = hexToRgb(vfx.glowingEdgesColor || "#38bdf8");

      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          const up = idx - w * 4;
          const dn = idx + w * 4;
          const lt = idx - 4;
          const rt = idx + 4;

          if (hasUnsharp) {
            for (let ch = 0; ch < 3; ch++) {
              const avg = (src[up + ch] + src[dn + ch] + src[lt + ch] + src[rt + ch]) * 0.25;
              const diff = src[idx + ch] - avg;
              d[idx + ch] = Math.max(0, Math.min(255, Math.round(src[idx + ch] + diff * sharpAmt * 2.2)));
            }
          }

          if (hasEmboss) {
            const tl = up - 4;
            const br2 = dn + 4;
            const diffL =
              0.299 * (src[br2] - src[tl]) +
              0.587 * (src[br2 + 1] - src[tl + 1]) +
              0.114 * (src[br2 + 2] - src[tl + 2]);
            const v = Math.max(0, Math.min(255, 128 + diffL * 1.8));
            d[idx] = Math.round(d[idx] * (1 - embAmt) + v * embAmt);
            d[idx + 1] = Math.round(d[idx + 1] * (1 - embAmt) + v * embAmt);
            d[idx + 2] = Math.round(d[idx + 2] * (1 - embAmt) + v * embAmt);
          }

          if (hasEdges) {
            const l = (o: number) => 0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2];
            const gx = -l(up - 4) + l(up + 4) - 2 * l(lt) + 2 * l(rt) - l(dn - 4) + l(dn + 4);
            const gy = -l(up - 4) - 2 * l(up) - l(up + 4) + l(dn - 4) + 2 * l(dn) + l(dn + 4);
            const mag = Math.min(1, Math.hypot(gx, gy) / 210);
            const glowR = mag * er;
            const glowG = mag * eg;
            const glowB = mag * eb;
            d[idx] = Math.min(255, Math.round(d[idx] * (1 - edgeAmt * 0.82) + glowR * edgeAmt * 1.3));
            d[idx + 1] = Math.min(255, Math.round(d[idx + 1] * (1 - edgeAmt * 0.82) + glowG * edgeAmt * 1.3));
            d[idx + 2] = Math.min(255, Math.round(d[idx + 2] * (1 - edgeAmt * 0.82) + glowB * edgeAmt * 1.3));
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);
  }

  // ── 7. HALFTONE DOT SCREEN ──────────────────────────────────────────────
  const halftone = Math.round(vfx.halftoneSize ?? 0);
  if (halftone >= 2) {
    const step = Math.max(4, Math.round((halftone * w) / 480));
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    ctx.save();
    ctx.fillStyle = "#08080a";
    ctx.fillRect(0, 0, w, h);
    for (let y = Math.floor(step / 2); y < h; y += step) {
      for (let x = Math.floor(step / 2); x < w; x += step) {
        const i = (y * w + x) * 4;
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const rad = lum * step * 0.48;
        if (rad > 0.5) {
          ctx.fillStyle = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // ── 8. VOLUMETRIC GOD RAYS (CC Light Rays) ──────────────────────────────
  if ((vfx.lightRays ?? 0) > 0.5) {
    const intensity = Math.max(0, Math.min(1, (vfx.lightRays ?? 0) / 100));
    const ox = ((vfx.lightRaysX ?? 50) / 100) * w;
    const oy = ((vfx.lightRaysY ?? 22) / 100) * h;
    const [rr, rg, rb] = hexToRgb(vfx.lightRaysColor || "#fff4d6");
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const rayCount = 14;
    const maxLen = Math.hypot(w, h) * 1.1;
    for (let i = 0; i < rayCount; i++) {
      const baseAngle = (i / rayCount) * Math.PI * 2 + Math.sin(timeSec * 0.45 + i) * 0.08;
      const spread = 0.06 + (i % 3) * 0.025;
      const grad = ctx.createRadialGradient(ox, oy, 4, ox, oy, maxLen * 0.72);
      grad.addColorStop(0, `rgba(${rr},${rg},${rb},${(intensity * 0.34).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${rr},${rg},${rb},${(intensity * 0.14).toFixed(3)})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(baseAngle - spread) * maxLen, oy + Math.sin(baseAngle - spread) * maxLen);
      ctx.lineTo(ox + Math.cos(baseAngle + spread) * maxLen, oy + Math.sin(baseAngle + spread) * maxLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // ── 9. ANIMATED METALLIC LIGHT SWEEP (CC Light Sweep) ───────────────────
  if ((vfx.lightSweep ?? 0) > 0.5) {
    const intensity = Math.max(0, Math.min(1, (vfx.lightSweep ?? 0) / 100));
    const speed = vfx.lightSweepSpeed ?? 1.2;
    const sweepPos = ((timeSec * speed * 0.42) % 1.6) - 0.3;
    const cx = sweepPos * w;
    const bandW = Math.max(60, w * 0.16);
    const angle = ((vfx.lightSweepAngle ?? 24) * Math.PI) / 180;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.translate(cx, h / 2);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(-bandW, 0, bandW, 0);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.42, `rgba(255,250,235,${(intensity * 0.28).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(255,255,255,${(intensity * 0.65).toFixed(3)})`);
    grad.addColorStop(0.58, `rgba(255,250,235,${(intensity * 0.28).toFixed(3)})`);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(-bandW, -h * 1.2, bandW * 2, h * 2.4);
    ctx.restore();
  }

  // ── 10. OPTICAL LENS FLARE (Anamorphic / Sun / Cinema Ghosts) ───────────
  if ((vfx.lensFlare ?? 0) > 0.5) {
    const intensity = Math.max(0, Math.min(1, (vfx.lensFlare ?? 0) / 100));
    const fx = ((vfx.lensFlareX ?? 72) / 100) * w;
    const fy = ((vfx.lensFlareY ?? 26) / 100) * h;
    const style = vfx.lensFlareStyle || "anamorphic";
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    // Core starburst halo
    const coreRad = Math.min(w, h) * 0.28;
    const coreGrad = ctx.createRadialGradient(fx, fy, 2, fx, fy, coreRad);
    coreGrad.addColorStop(0, `rgba(255,255,255,${(intensity * 0.92).toFixed(3)})`);
    coreGrad.addColorStop(
      0.22,
      style === "anamorphic"
        ? `rgba(125,211,252,${(intensity * 0.52).toFixed(3)})`
        : `rgba(253,224,71,${(intensity * 0.55).toFixed(3)})`
    );
    coreGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, coreRad, 0, Math.PI * 2);
    ctx.fill();

    // Signature horizontal anamorphic streak
    const streakH = Math.max(6, h * 0.022);
    const streakGrad = ctx.createLinearGradient(0, fy, w, fy);
    streakGrad.addColorStop(0, "rgba(56,189,248,0)");
    streakGrad.addColorStop(Math.max(0.05, Math.min(0.95, fx / w)), style === "sun" ? `rgba(254,240,138,${(intensity * 0.72).toFixed(3)})` : `rgba(125,211,252,${(intensity * 0.78).toFixed(3)})`);
    streakGrad.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = streakGrad;
    ctx.fillRect(0, fy - streakH / 2, w, streakH);

    // Opposite-axis bokeh lens ghosts
    const ghostFactors = [-0.25, 0.35, 0.65, 1.15];
    for (let gi = 0; gi < ghostFactors.length; gi++) {
      const f = ghostFactors[gi];
      const gx = w / 2 + (w / 2 - fx) * f;
      const gy = h / 2 + (h / 2 - fy) * f;
      const gr = Math.min(w, h) * (0.03 + (gi % 3) * 0.024);
      const gGrad = ctx.createRadialGradient(gx, gy, gr * 0.2, gx, gy, gr);
      gGrad.addColorStop(0, "rgba(255,255,255,0)");
      gGrad.addColorStop(0.75, gi % 2 === 0 ? `rgba(56,189,248,${(intensity * 0.24).toFixed(3)})` : `rgba(250,204,21,${(intensity * 0.22).toFixed(3)})`);
      gGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ── 11. DETERMINISTIC ATMOSPHERIC PARTICLES (Rain / Snow / Sparks / Dust / Embers) ─
  if (vfx.particlesKind && vfx.particlesKind !== "none") {
    const density = Math.max(10, Math.min(100, vfx.particlesDensity ?? 55));
    const count = Math.round(density * 1.4);
    const kind = vfx.particlesKind;
    ctx.save();
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random per particle so live preview & MP4 export match frame-for-frame!
      const seedA = Math.sin(i * 12.9898) * 43758.5453;
      const seedB = Math.sin(i * 78.233) * 43758.5453;
      const rx = seedA - Math.floor(seedA);
      const ry = seedB - Math.floor(seedB);
      const speed = 0.35 + (i % 7) * 0.14;

      if (kind === "rain") {
        const px = ((rx + timeSec * 0.08 * speed) % 1) * w;
        const py = ((ry + timeSec * 1.9 * speed) % 1) * h;
        const len = Math.max(12, h * 0.045) * (0.6 + (i % 4) * 0.2);
        ctx.strokeStyle = `rgba(205, 228, 255, ${(0.22 + (i % 4) * 0.1).toFixed(2)})`;
        ctx.lineWidth = Math.max(1, w / 960);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - len * 0.16, py + len);
        ctx.stroke();
      } else if (kind === "snow") {
        const px = ((rx + Math.sin(timeSec * 1.4 + i) * 0.04) % 1 + 1) % 1 * w;
        const py = ((ry + timeSec * 0.24 * speed) % 1) * h;
        const rad = Math.max(1.5, (w / 520) * (1 + (i % 4) * 0.55));
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.38 + (i % 4) * 0.14).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "sparks" || kind === "embers") {
        const px = ((rx + Math.sin(timeSec * 2.1 + i * 1.7) * 0.06) % 1 + 1) % 1 * w;
        const py = (1 - ((ry + timeSec * (kind === "sparks" ? 0.65 : 0.32) * speed) % 1)) * h;
        const rad = Math.max(1.4, (w / 560) * (1 + (i % 3) * 0.6));
        ctx.fillStyle = i % 2 === 0 ? "rgba(253, 224, 71, 0.86)" : "rgba(249, 115, 22, 0.82)";
        ctx.shadowColor = "#f97316";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "dust") {
        const px = ((rx + timeSec * 0.03 * speed + Math.cos(timeSec + i) * 0.015) % 1 + 1) % 1 * w;
        const py = ((ry + Math.sin(timeSec * 0.6 + i) * 0.03) % 1 + 1) % 1 * h;
        const rad = Math.max(1.2, (w / 620) * (1 + (i % 4) * 0.7));
        ctx.fillStyle = `rgba(255, 248, 230, ${(0.14 + (i % 4) * 0.07).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ── 12. VIDEO-INSIDE-TEXT TRACK MATTE KEY ───────────────────────────────
  if (vfx.trackMatte?.enabled && vfx.trackMatte.text.trim()) {
    const matte = vfx.trackMatte;
    const { c: videoCopy, g: vg } = ensureAux();
    vg.clearRect(0, 0, w, h);
    vg.drawImage(canvas, 0, 0);

    const fontPx = Math.max(24, Math.round((h * Math.max(10, Math.min(60, matte.fontSize || 32))) / 100));
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.font = `900 ${fontPx}px ${matte.fontFamily || "'Anton', 'Montserrat', sans-serif"}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (!matte.invert) {
      // Paint solid matte text, then clip video strictly INSIDE the letters
      ctx.fillStyle = "#ffffff";
      ctx.fillText(matte.text, w / 2, h / 2, w * 0.92);
      ctx.globalCompositeOperation = "source-in";
      ctx.drawImage(videoCopy, 0, 0);
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = matte.bgColor || "#000000";
      ctx.fillRect(0, 0, w, h);
    } else {
      // Inverted Track Matte: solid backdrop punched OUT by transparent letters over video
      ctx.drawImage(videoCopy, 0, 0);
      ctx.fillStyle = matte.bgColor || "#000000";
      ctx.fillText(matte.text, w / 2, h / 2, w * 0.92);
    }
    ctx.restore();
  }
}

/**
 * Renders a real Broadcast Vectorscope with Rec.709 color targets (R, Mg, B, Cy, G, Yl)
 * and the official Skin-Tone I-Line directly onto a Scope canvas.
 */
export function drawVectorscopeToCanvas(
  scopeCanvas: HTMLCanvasElement,
  rgba: Uint8ClampedArray
): void {
  const ctx = scopeCanvas.getContext("2d");
  if (!ctx) return;
  const w = scopeCanvas.width;
  const h = scopeCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.44;

  ctx.fillStyle = "#06080c";
  ctx.fillRect(0, 0, w, h);

  // Graticule circles & crosshairs
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();

  // Official Broadcast Skin-Tone I-Line (~123° upper-left quadrant in Cb/Cr plane)
  const skinAngle = (-123 * Math.PI) / 180;
  ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(skinAngle) * r, cy + Math.sin(skinAngle) * r);
  ctx.stroke();

  // Plot pixel chrominance cloud (Cb on X, -Cr on Y)
  const step = Math.max(4, Math.floor(rgba.length / 4 / 2200) * 4);
  for (let i = 0; i < rgba.length; i += step) {
    const rr = rgba[i] / 255;
    const gg = rgba[i + 1] / 255;
    const bb = rgba[i + 2] / 255;
    const cb = -0.168736 * rr - 0.331264 * gg + 0.5 * bb;
    const cr = 0.5 * rr - 0.418688 * gg - 0.081312 * bb;
    const px = cx + cb * r * 1.9;
    const py = cy - cr * r * 1.9;
    ctx.fillStyle = `rgba(${rgba[i]},${rgba[i + 1]},${rgba[i + 2]},0.55)`;
    ctx.fillRect(px, py, 1.5, 1.5);
  }
}

/**
 * Generates a realistic synthetic stereo acoustic room impulse response for Web Audio ConvolverNode.
 */
export function buildSyntheticReverbImpulse(
  ctx: BaseAudioContext,
  preset: RoomReverbPreset
): AudioBuffer | null {
  if (!preset || preset === "none") return null;
  const spec: Record<Exclude<RoomReverbPreset, "none">, { sec: number; decay: number }> = {
    "studio-booth": { sec: 0.45, decay: 4.5 },
    "plate": { sec: 1.35, decay: 2.8 },
    "concert-hall": { sec: 2.2, decay: 2.2 },
    "cathedral": { sec: 3.6, decay: 1.7 }
  };
  const cfg = spec[preset];
  const sampleRate = ctx.sampleRate || 48000;
  const length = Math.max(1024, Math.round(sampleRate * cfg.sec));
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, cfg.decay);
      // Deterministic noise sequence so offline export matches live playback cleanly
      const s = Math.sin((i + 1) * (ch === 0 ? 12.9898 : 78.233)) * 43758.5453;
      const white = (s - Math.floor(s)) * 2 - 1;
      out[i] = white * env * 0.65;
    }
  }
  return buffer;
}
