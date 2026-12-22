export type BrandStatus = "draft" | "in_review" | "approved" | "archived";

export type WatermarkPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export type BrandPaletteToken = {
  name: string;
  hex: string;
  role: string;
};

export type BrandGradientStop = {
  hex: string;
  position: number;
};

export type BrandGradient = {
  id: string;
  name: string;
  type: "linear" | "radial";
  angle: number;
  stops: BrandGradientStop[];
  usage: string;
};

export type BrandMessagingPillar = {
  title: string;
  summary: string;
};

export type BrandVoiceExample = {
  doText: string;
  dontText: string;
  context: string;
};

export type BrandPositioning = {
  mission: string;
  vision: string;
  archetype: string;
  elevatorPitch: string;
  audience: string;
  pillars: BrandMessagingPillar[];
};

export type BrandLogoVariant = {
  name: string;
  usage: string;
  assetId?: string;
};

export type BrandIdentity = {
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: string;
  lowerThirdTitle: string;
  lowerThirdSubtitle: string;
  watermarkPosition: WatermarkPosition;
  watermarkOpacity: number;
  watermarkScale?: number;
  lowerThirdStyle?: "bar" | "pill" | "minimal";
  palette: BrandPaletteToken[];
  typography: {
    heading: string;
    body: string;
    caption: string;
    weights: string;
    baseSizePx?: number;
    scaleRatio?: number;
  };
  voice: {
    tone: string;
    keywords: string;
    avoid: string;
  };
  imagery: {
    direction: string;
    treatment: string;
  };
  patterns: string;
  guidelines: string;
  logoVariants: BrandLogoVariant[];
  clearSpaceRatio?: number;
  minLogoWidthPx?: number;
  gradients?: BrandGradient[];
  positioning?: BrandPositioning;
  voiceExamples?: BrandVoiceExample[];
};

export type BrandKit = {
  id: string;
  name: string;
  description: string;
  status: BrandStatus;
  version: number;
  project_id: string | null;
  identity: BrandIdentity;
  review_note: string;
  updated_at?: string | null;
};

export type BrandAssetRole =
  | "all"
  | "primary"
  | "reverse"
  | "monochrome"
  | "icon"
  | "pattern"
  | "background"
  | "logo";

export type BrandLogoAsset = {
  id: string;
  project_id: string;
  projectName: string;
  original_filename: string;
  mime_type: string | null;
  size_bytes: number | null;
  signedUrl: string | null;
  metadata?: Record<string, unknown>;
};

export type BrandGraphicTemplate = {
  id: string;
  name: string;
  category: string;
  template_data: Record<string, unknown>;
  is_favorite: boolean;
  brand_kit_id: string | null;
};

export type BrandVersion = {
  id: string;
  brand_kit_id: string;
  version: number;
  snapshot: Record<string, unknown>;
  created_at: string;
};

export type FontOption = {
  label: string;
  value: string;
  note: string;
};

export const BRAND_FONT_OPTIONS: FontOption[] = [
  { label: "Inter", value: "'Inter', \"Segoe UI\", -apple-system, BlinkMacSystemFont, sans-serif", note: "Neutral broadcast UI & headlines" },
  { label: "IBM Plex Mono", value: "'IBM Plex Mono', Consolas, monospace", note: "Tabular data, codes & technical overlays" },
  { label: "San Francisco", value: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif', note: "Native Apple system sans" },
  { label: "Clash Grotesk", value: '"Clash Grotesk", "Inter", sans-serif', note: "Expressive display headlines" },
  { label: "Poppins", value: '"Poppins", "Inter", sans-serif', note: "Geometric rounded sans" },
  { label: "DM Sans", value: '"DM Sans", "Inter", sans-serif', note: "Low-contrast body & captions" }
];

export const TYPE_SCALE_RATIOS = [
  { label: "Major Second", ratio: 1.125 },
  { label: "Minor Third", ratio: 1.2 },
  { label: "Major Third", ratio: 1.25 },
  { label: "Perfect Fourth", ratio: 1.333 },
  { label: "Augmented Fourth", ratio: 1.414 }
] as const;

export const DEFAULT_BRAND_IDENTITY: BrandIdentity = {
  primaryColor: "#F4F4F4",
  accentColor: "#ED1C2B",
  surfaceColor: "#0E0E0E",
  textColor: "#FFFFFF",
  fontFamily: BRAND_FONT_OPTIONS[0].value,
  lowerThirdTitle: "DRIX STUDIO",
  lowerThirdSubtitle: "Executive Production",
  watermarkPosition: "top-right",
  watermarkOpacity: 85,
  watermarkScale: 100,
  lowerThirdStyle: "bar",
  palette: [
    { name: "Primary", hex: "#F4F4F4", role: "primary" },
    { name: "Accent", hex: "#ED1C2B", role: "accent" },
    { name: "Surface", hex: "#0E0E0E", role: "surface" },
    { name: "Text", hex: "#FFFFFF", role: "text" }
  ],
  typography: {
    heading: "Inter",
    body: "Inter",
    caption: "IBM Plex Mono",
    weights: "400, 500, 600, 700",
    baseSizePx: 16,
    scaleRatio: 1.25
  },
  voice: {
    tone: "Confident, clear, human",
    keywords: "Precise, modern, purposeful",
    avoid: "Unclear jargon, exaggerated claims"
  },
  imagery: {
    direction: "Cinematic, authentic, intentional",
    treatment: "Natural contrast; preserve realistic skin tones and brand colour accuracy"
  },
  patterns: "Use restrained geometry, consistent spacing and purposeful negative space.",
  guidelines:
    "Protect clear space around logos. Never stretch, recolour or place marks on low-contrast backgrounds. Use approved colour and typography tokens.",
  logoVariants: [
    { name: "Primary", usage: "Default identity on light or neutral backgrounds" },
    { name: "Reverse", usage: "White mark on dark backgrounds" },
    { name: "Monochrome", usage: "Single-colour production and watermark use" },
    { name: "Icon", usage: "Compact avatar, app and corner bug" }
  ],
  clearSpaceRatio: 1,
  minLogoWidthPx: 120,
  gradients: [
    {
      id: "grad-obsidian",
      name: "Obsidian Depth",
      type: "linear",
      angle: 135,
      stops: [
        { hex: "#161618", position: 0 },
        { hex: "#050506", position: 100 }
      ],
      usage: "Broadcast backgrounds, cards & presentations"
    },
    {
      id: "grad-signal",
      name: "Signal Accent",
      type: "linear",
      angle: 90,
      stops: [
        { hex: "#ED1C2B", position: 0 },
        { hex: "#9E0E18", position: 100 }
      ],
      usage: "Primary emphasis strips & keyframe highlights"
    }
  ],
  positioning: {
    mission: "Deliver disciplined, unmistakable creative systems across every production surface.",
    vision: "Become the trusted visual standard in our category.",
    archetype: "Creator / Precision Craft",
    elevatorPitch: "We unite editorial design clarity with broadcast-grade reliability.",
    audience: "Directors, producers, designers and modern creative teams",
    pillars: [
      { title: "Precision Craft", summary: "Every line, type pairing and contrast ratio is deliberate." },
      { title: "Consistent Identity", summary: "One source of truth spanning print, web, social and live broadcast." },
      { title: "Direct Clarity", summary: "Confident messaging stripped of filler or exaggeration." }
    ]
  },
  voiceExamples: [
    { context: "Headline", doText: "Built for live precision.", dontText: "The world's most revolutionary game-changing solution ever!" },
    { context: "Product Note", doText: "Saved v4 with verified WCAG AA contrast.", dontText: "Magic auto-perfected your epic brand colors!" }
  ]
};

export function brandStatusLabel(status: BrandStatus): string {
  if (status === "in_review") return "In review";
  if (status === "approved") return "Approved";
  if (status === "archived") return "Archived";
  return "Draft";
}

export function slugifyBrandName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "brand-identity";
}

export function normalizeHex(hex: string, fallback = "#000000"): string {
  const trimmed = String(hex ?? "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(trimmed)) {
    const expanded = trimmed
      .split("")
      .map((c) => c + c)
      .join("");
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-f]{6}$/i.test(trimmed)) {
    return `#${trimmed.toUpperCase()}`;
  }
  return fallback.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHslParts(hex: string): { h: number; s: number; l: number } {
  const { r: rr, g: gg, b: bb } = hexToRgb(hex);
  const r = rr / 255;
  const g = gg / 255;
  const b = bb / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / d) % 6;
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return { h: Math.round(h) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hh < 60) [r1, g1, b1] = [c, x, 0];
  else if (hh < 120) [r1, g1, b1] = [x, c, 0];
  else if (hh < 180) [r1, g1, b1] = [0, c, x];
  else if (hh < 240) [r1, g1, b1] = [0, x, c];
  else if (hh < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
}

export function formatHsl(hex: string): string {
  const { h, s, l } = rgbToHslParts(hex);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function rgbToCmykParts(hex: string): { c: number; m: number; y: number; k: number } {
  const { r, g, b } = hexToRgb(hex);
  const k = 1 - Math.max(r, g, b) / 255;
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - r / 255 - k) / (1 - k)) * 100),
    m: Math.round(((1 - g / 255 - k) / (1 - k)) * 100),
    y: Math.round(((1 - b / 255 - k) / (1 - k)) * 100),
    k: Math.round(k * 100)
  };
}

export function formatCmyk(hex: string): string {
  const { c, m, y, k } = rgbToCmykParts(hex);
  return `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`;
}

function srgbToLinear(channel: number): number {
  const n = channel / 255;
  return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
}

function linearToSrgb(val: number): number {
  const clamped = Math.max(0, Math.min(1, val));
  const s = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  return (Math.max(lumA, lumB) + 0.05) / (Math.min(lumA, lumB) + 0.05);
}

export type WcagGrade = "AAA" | "AA" | "AA Large" | "Fail";

export function wcagGrade(ratio: number): WcagGrade {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}

export type ContrastMatrixCell = {
  fgName: string;
  fgHex: string;
  bgName: string;
  bgHex: string;
  ratio: number;
  grade: WcagGrade;
  sameToken: boolean;
};

export type ContrastMatrixResult = {
  rows: ContrastMatrixCell[][];
  passingAaPairs: number;
  passingAaaPairs: number;
  totalDistinctPairs: number;
};

export function buildContrastMatrix(palette: BrandPaletteToken[]): ContrastMatrixResult {
  const rows: ContrastMatrixCell[][] = [];
  let passingAaPairs = 0;
  let passingAaaPairs = 0;
  let totalDistinctPairs = 0;

  for (let i = 0; i < palette.length; i++) {
    const bg = palette[i];
    const row: ContrastMatrixCell[] = [];
    for (let j = 0; j < palette.length; j++) {
      const fg = palette[j];
      const sameToken = i === j;
      const ratio = contrastRatio(fg.hex, bg.hex);
      const grade = wcagGrade(ratio);
      if (!sameToken) {
        totalDistinctPairs += 1;
        if (ratio >= 4.5) passingAaPairs += 1;
        if (ratio >= 7) passingAaaPairs += 1;
      }
      row.push({
        fgName: fg.name,
        fgHex: normalizeHex(fg.hex),
        bgName: bg.name,
        bgHex: normalizeHex(bg.hex),
        ratio,
        grade,
        sameToken
      });
    }
    rows.push(row);
  }

  return { rows, passingAaPairs, passingAaaPairs, totalDistinctPairs };
}

export type TonalStop = {
  step: 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;
  hex: string;
  contrastVsWhite: number;
  contrastVsBlack: number;
};

const TONAL_TARGETS: Array<{ step: TonalStop["step"]; l: number; sMul: number }> = [
  { step: 50, l: 96, sMul: 0.72 },
  { step: 100, l: 91, sMul: 0.8 },
  { step: 200, l: 82, sMul: 0.88 },
  { step: 300, l: 71, sMul: 0.94 },
  { step: 400, l: 59, sMul: 0.98 },
  { step: 500, l: 48, sMul: 1 },
  { step: 600, l: 38, sMul: 1 },
  { step: 700, l: 29, sMul: 0.96 },
  { step: 800, l: 21, sMul: 0.9 },
  { step: 900, l: 14, sMul: 0.82 },
  { step: 950, l: 8, sMul: 0.72 }
];

export function generateTonalScale(baseHex: string): TonalStop[] {
  const { h, s } = rgbToHslParts(baseHex);
  return TONAL_TARGETS.map(({ step, l, sMul }) => {
    const hex = hslToHex(h, Math.min(100, Math.round(s * sMul)), l);
    return {
      step,
      hex,
      contrastVsWhite: contrastRatio(hex, "#FFFFFF"),
      contrastVsBlack: contrastRatio(hex, "#000000")
    };
  });
}

export type HarmonyMode =
  | "monochromatic"
  | "analogous"
  | "complementary"
  | "triadic"
  | "split-complementary";

export function generateColorHarmonies(
  baseHex: string,
  mode: HarmonyMode
): { label: string; hex: string }[] {
  const normalized = normalizeHex(baseHex);
  const { h, s, l } = rgbToHslParts(normalized);
  const clampedL = Math.max(18, Math.min(82, l));

  if (mode === "monochromatic") {
    return [
      { label: "Deep", hex: hslToHex(h, Math.max(8, Math.round(s * 0.85)), Math.max(10, clampedL - 30)) },
      { label: "Shadow", hex: hslToHex(h, s, Math.max(16, clampedL - 15)) },
      { label: "Base", hex: normalized },
      { label: "Tint", hex: hslToHex(h, Math.max(6, Math.round(s * 0.85)), Math.min(88, clampedL + 16)) },
      { label: "Mist", hex: hslToHex(h, Math.max(4, Math.round(s * 0.55)), Math.min(95, clampedL + 30)) }
    ];
  }
  if (mode === "analogous") {
    return [
      { label: "-60°", hex: hslToHex(h - 60, s, clampedL) },
      { label: "-30°", hex: hslToHex(h - 30, s, clampedL) },
      { label: "Base", hex: normalized },
      { label: "+30°", hex: hslToHex(h + 30, s, clampedL) },
      { label: "+60°", hex: hslToHex(h + 60, s, clampedL) }
    ];
  }
  if (mode === "complementary") {
    return [
      { label: "Base Deep", hex: hslToHex(h, s, Math.max(15, clampedL - 16)) },
      { label: "Base", hex: normalized },
      { label: "Base Light", hex: hslToHex(h, Math.max(8, Math.round(s * 0.75)), Math.min(90, clampedL + 20)) },
      { label: "Complement", hex: hslToHex(h + 180, s, clampedL) },
      { label: "Comp Deep", hex: hslToHex(h + 180, s, Math.max(15, clampedL - 18)) }
    ];
  }
  if (mode === "triadic") {
    return [
      { label: "Base", hex: normalized },
      { label: "+120°", hex: hslToHex(h + 120, s, clampedL) },
      { label: "+240°", hex: hslToHex(h + 240, s, clampedL) }
    ];
  }
  return [
    { label: "Base", hex: normalized },
    { label: "+150°", hex: hslToHex(h + 150, s, clampedL) },
    { label: "+210°", hex: hslToHex(h + 210, s, clampedL) }
  ];
}

export type ColorBlindnessMode = "normal" | "protanopia" | "deuteranopia" | "tritanopia";

// Linearized sRGB simulation matrices (Vienot 1999)
const CVD_MATRICES: Record<Exclude<ColorBlindnessMode, "normal">, number[][]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998]
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881]
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039]
  ]
};

export function simulateColorBlindness(hex: string, mode: ColorBlindnessMode): string {
  const normalized = normalizeHex(hex);
  if (mode === "normal") return normalized;
  const { r, g, b } = hexToRgb(normalized);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const m = CVD_MATRICES[mode];
  return rgbToHex(
    linearToSrgb(m[0][0] * lr + m[0][1] * lg + m[0][2] * lb),
    linearToSrgb(m[1][0] * lr + m[1][1] * lg + m[1][2] * lb),
    linearToSrgb(m[2][0] * lr + m[2][1] * lg + m[2][2] * lb)
  );
}

/**
 * Deterministic dominant color extraction from raw RGBA pixel buffer.
 * Uses 4-bit-per-channel quantized buckets plus perceptual distance merging
 * so results are stable and zero-latency without external APIs.
 */
export function extractDominantColorsFromRgba(
  pixels: ArrayLike<number>,
  count = 5,
  maxSamples = 8000
): string[] {
  const targetCount = Math.max(1, Math.min(12, Math.round(count)));
  const totalPixels = Math.floor(pixels.length / 4);
  if (totalPixels <= 0) return [];

  const stride = Math.max(1, Math.floor(totalPixels / maxSamples));
  const buckets = new Map<string, { r: number; g: number; b: number; weight: number }>();

  for (let i = 0; i < totalPixels; i += stride) {
    const offset = i * 4;
    const a = pixels[offset + 3];
    if (a < 128) continue;
    const r = pixels[offset];
    const g = pixels[offset + 1];
    const b = pixels[offset + 2];
    const qr = Math.floor(r / 24);
    const qg = Math.floor(g / 24);
    const qb = Math.floor(b / 24);
    const key = `${qr}-${qg}-${qb}`;
    const existing = buckets.get(key);
    // Slightly boost saturated colors so brand accents are preserved over huge neutral backgrounds
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const satBoost = maxC === 0 ? 1 : 1 + ((maxC - minC) / maxC) * 1.1;
    if (existing) {
      existing.r += r * satBoost;
      existing.g += g * satBoost;
      existing.b += b * satBoost;
      existing.weight += satBoost;
    } else {
      buckets.set(key, { r: r * satBoost, g: g * satBoost, b: b * satBoost, weight: satBoost });
    }
  }

  const sorted = [...buckets.values()]
    .map((entry) => ({
      r: entry.r / entry.weight,
      g: entry.g / entry.weight,
      b: entry.b / entry.weight,
      weight: entry.weight
    }))
    .sort((x, y) => y.weight - x.weight);

  const picked: Array<{ r: number; g: number; b: number; hex: string }> = [];
  const minDistSq = 36 * 36;

  for (const candidate of sorted) {
    const tooClose = picked.some((p) => {
      const dr = p.r - candidate.r;
      const dg = p.g - candidate.g;
      const db = p.b - candidate.b;
      return dr * dr + dg * dg + db * db < minDistSq;
    });
    if (!tooClose) {
      picked.push({
        r: candidate.r,
        g: candidate.g,
        b: candidate.b,
        hex: rgbToHex(candidate.r, candidate.g, candidate.b)
      });
    }
    if (picked.length >= targetCount) break;
  }

  return picked.map((p) => p.hex);
}

export type TypeScaleStep = {
  role: "display" | "h1" | "h2" | "h3" | "body" | "caption" | "micro";
  label: string;
  px: number;
  rem: number;
  lineHeight: number;
  letterSpacingEm: number;
  weight: number;
  sample: string;
};

export function buildTypeScale(basePx = 16, ratio = 1.25): TypeScaleStep[] {
  const safeBase = Math.max(12, Math.min(24, Number.isFinite(basePx) ? basePx : 16));
  const safeRatio = Math.max(1.05, Math.min(1.618, Number.isFinite(ratio) ? ratio : 1.25));
  const stepPx = (power: number) => Math.round(safeBase * Math.pow(safeRatio, power) * 10) / 10;

  return [
    {
      role: "display",
      label: "Display",
      px: stepPx(4),
      rem: Number((stepPx(4) / 16).toFixed(3)),
      lineHeight: 1.05,
      letterSpacingEm: -0.028,
      weight: 700,
      sample: "Live Broadcast System"
    },
    {
      role: "h1",
      label: "Heading 1",
      px: stepPx(3),
      rem: Number((stepPx(3) / 16).toFixed(3)),
      lineHeight: 1.12,
      letterSpacingEm: -0.02,
      weight: 700,
      sample: "Identity & Visual Standards"
    },
    {
      role: "h2",
      label: "Heading 2",
      px: stepPx(2),
      rem: Number((stepPx(2) / 16).toFixed(3)),
      lineHeight: 1.2,
      letterSpacingEm: -0.015,
      weight: 600,
      sample: "Primary Broadcast Lower-Third"
    },
    {
      role: "h3",
      label: "Heading 3",
      px: stepPx(1),
      rem: Number((stepPx(1) / 16).toFixed(3)),
      lineHeight: 1.3,
      letterSpacingEm: -0.008,
      weight: 600,
      sample: "Episode Summary & Guest Title"
    },
    {
      role: "body",
      label: "Body",
      px: stepPx(0),
      rem: Number((stepPx(0) / 16).toFixed(3)),
      lineHeight: 1.5,
      letterSpacingEm: 0,
      weight: 400,
      sample: "Consistent visual systems keep every camera feed, slide, caption and clip unmistakable."
    },
    {
      role: "caption",
      label: "Caption",
      px: stepPx(-0.8),
      rem: Number((stepPx(-0.8) / 16).toFixed(3)),
      lineHeight: 1.4,
      letterSpacingEm: 0.04,
      weight: 500,
      sample: "LIVE FEED · 1080P60 · REC 00:14:22:08"
    },
    {
      role: "micro",
      label: "Micro",
      px: Math.max(10, stepPx(-1.5)),
      rem: Number((Math.max(10, stepPx(-1.5)) / 16).toFixed(3)),
      lineHeight: 1.3,
      letterSpacingEm: 0.08,
      weight: 600,
      sample: "PROGRAM SAFE ZONE · 16:9"
    }
  ];
}

export function resolveFontStack(labelOrValue: string): string {
  const raw = String(labelOrValue ?? "").trim();
  if (!raw) return BRAND_FONT_OPTIONS[0].value;
  const match = BRAND_FONT_OPTIONS.find(
    (opt) => opt.label.toLowerCase() === raw.toLowerCase() || opt.value === raw
  );
  if (match) return match.value;
  if (raw.includes(",") || raw.startsWith("'") || raw.startsWith('"')) return raw;
  return `'${raw}', 'Inter', sans-serif`;
}

export function normalizeBrandIdentity(raw: Partial<BrandIdentity> | null | undefined): BrandIdentity {
  const source = raw ?? {};
  const primaryColor = normalizeHex(source.primaryColor ?? DEFAULT_BRAND_IDENTITY.primaryColor, DEFAULT_BRAND_IDENTITY.primaryColor);
  const accentColor = normalizeHex(source.accentColor ?? DEFAULT_BRAND_IDENTITY.accentColor, DEFAULT_BRAND_IDENTITY.accentColor);
  const surfaceColor = normalizeHex(source.surfaceColor ?? DEFAULT_BRAND_IDENTITY.surfaceColor, DEFAULT_BRAND_IDENTITY.surfaceColor);
  const textColor = normalizeHex(source.textColor ?? DEFAULT_BRAND_IDENTITY.textColor, DEFAULT_BRAND_IDENTITY.textColor);
  const palette = Array.isArray(source.palette) && source.palette.length
    ? source.palette.map((p) => ({
        name: String(p?.name ?? "Token"),
        hex: normalizeHex(p?.hex ?? "#FFFFFF", "#FFFFFF"),
        role: String(p?.role ?? "support")
      }))
    : [
        { name: "Primary", hex: primaryColor, role: "primary" },
        { name: "Accent", hex: accentColor, role: "accent" },
        { name: "Surface", hex: surfaceColor, role: "surface" },
        { name: "Text", hex: textColor, role: "text" }
      ];

  return {
    ...DEFAULT_BRAND_IDENTITY,
    ...source,
    primaryColor,
    accentColor,
    surfaceColor,
    textColor,
    watermarkOpacity:
      typeof source.watermarkOpacity === "number"
        ? Math.max(10, Math.min(100, Math.round(source.watermarkOpacity)))
        : DEFAULT_BRAND_IDENTITY.watermarkOpacity,
    watermarkScale:
      typeof source.watermarkScale === "number"
        ? Math.max(50, Math.min(200, Math.round(source.watermarkScale)))
        : DEFAULT_BRAND_IDENTITY.watermarkScale,
    lowerThirdStyle:
      source.lowerThirdStyle === "pill" || source.lowerThirdStyle === "minimal" || source.lowerThirdStyle === "bar"
        ? source.lowerThirdStyle
        : "bar",
    palette,
    typography: {
      ...DEFAULT_BRAND_IDENTITY.typography,
      ...(source.typography ?? {})
    },
    voice: {
      ...DEFAULT_BRAND_IDENTITY.voice,
      ...(source.voice ?? {})
    },
    imagery: {
      ...DEFAULT_BRAND_IDENTITY.imagery,
      ...(source.imagery ?? {})
    },
    logoVariants:
      Array.isArray(source.logoVariants) && source.logoVariants.length
        ? source.logoVariants.map((v) => ({
            name: String(v?.name ?? "Variant"),
            usage: String(v?.usage ?? ""),
            ...(v?.assetId ? { assetId: String(v.assetId) } : {})
          }))
        : DEFAULT_BRAND_IDENTITY.logoVariants
  };
}

export type LogoReadinessCheck = {
  label: string;
  pass: boolean;
  detail: string;
};

export type LogoReadinessReport = {
  score: number;
  status: "ready" | "warning" | "issue";
  aspectRatioLabel: string;
  checks: LogoReadinessCheck[];
};

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function auditLogoReadiness(input: {
  width: number;
  height: number;
  mimeType: string | null;
  sizeBytes: number | null;
}): LogoReadinessReport {
  const width = Math.max(0, Math.round(input.width));
  const height = Math.max(0, Math.round(input.height));
  const mime = (input.mimeType ?? "").toLowerCase();
  const size = input.sizeBytes ?? 0;

  let aspectRatioLabel = "Unknown";
  if (width > 0 && height > 0) {
    const div = gcd(width, height);
    const rw = width / div;
    const rh = height / div;
    aspectRatioLabel = rw <= 32 && rh <= 32 ? `${rw}:${rh}` : `${(width / height).toFixed(2)}:1`;
  }

  const supportsAlpha = mime === "image/png" || mime === "image/webp" || mime === "image/svg+xml";
  const highRes = width >= 512 || height >= 512;
  const reasonableSize = size > 0 && size <= 5 * 1024 * 1024;
  const safeRatio = width > 0 && height > 0 && width / height <= 6 && height / width <= 4;

  const checks: LogoReadinessCheck[] = [
    {
      label: "Broadcast resolution (≥ 512 px)",
      pass: highRes,
      detail: width > 0 ? `${width} × ${height} px` : "Dimensions unavailable"
    },
    {
      label: "Alpha transparency format",
      pass: supportsAlpha,
      detail: supportsAlpha
        ? `${mime.replace("image/", "").toUpperCase()} supports clean overlays`
        : "JPEG has no alpha channel — overlays may show a solid box"
    },
    {
      label: "File weight (≤ 5 MB)",
      pass: reasonableSize,
      detail: size > 0 ? `${(size / 1024).toFixed(0)} KB` : "Unknown size"
    },
    {
      label: "Safe overlay proportion",
      pass: safeRatio,
      detail: aspectRatioLabel
    }
  ];

  const passed = checks.filter((c) => c.pass).length;
  const score = Math.round((passed / checks.length) * 100);
  const status: LogoReadinessReport["status"] =
    passed === checks.length ? "ready" : passed >= 2 ? "warning" : "issue";

  return { score, status, aspectRatioLabel, checks };
}

export type BrandDiffEntry = {
  category: "Colour" | "Palette" | "Typography" | "Broadcast" | "Identity" | "Guidelines" | "Logos";
  field: string;
  before: string;
  after: string;
  isColor?: boolean;
};

export function diffBrandSnapshots(
  prevRaw: Partial<BrandIdentity> | Record<string, unknown>,
  nextRaw: Partial<BrandIdentity> | Record<string, unknown>
): BrandDiffEntry[] {
  const prev = normalizeBrandIdentity(prevRaw as Partial<BrandIdentity>);
  const next = normalizeBrandIdentity(nextRaw as Partial<BrandIdentity>);
  const diffs: BrandDiffEntry[] = [];

  const colorFields: Array<[keyof Pick<BrandIdentity, "primaryColor" | "accentColor" | "surfaceColor" | "textColor">, string]> = [
    ["primaryColor", "Primary"],
    ["accentColor", "Accent"],
    ["surfaceColor", "Surface"],
    ["textColor", "Text"]
  ];
  for (const [key, label] of colorFields) {
    if (prev[key] !== next[key]) {
      diffs.push({ category: "Colour", field: label, before: prev[key], after: next[key], isColor: true });
    }
  }

  if (prev.palette.length !== next.palette.length) {
    diffs.push({
      category: "Palette",
      field: "Token count",
      before: `${prev.palette.length} tokens`,
      after: `${next.palette.length} tokens`
    });
  } else {
    for (let idx = 0; idx < next.palette.length; idx++) {
      const a = prev.palette[idx];
      const b = next.palette[idx];
      if (!a || a.hex !== b.hex || a.name !== b.name || a.role !== b.role) {
        diffs.push({
          category: "Palette",
          field: b.name || `Token ${idx + 1}`,
          before: a ? `${a.name} (${a.hex})` : "—",
          after: `${b.name} (${b.hex})`,
          isColor: true
        });
      }
    }
  }

  const typeKeys: Array<keyof BrandIdentity["typography"]> = ["heading", "body", "caption", "weights", "baseSizePx", "scaleRatio"];
  for (const key of typeKeys) {
    if (String(prev.typography[key] ?? "") !== String(next.typography[key] ?? "")) {
      diffs.push({
        category: "Typography",
        field: key,
        before: String(prev.typography[key] ?? "—"),
        after: String(next.typography[key] ?? "—")
      });
    }
  }

  const broadcastFields: Array<[keyof BrandIdentity, string]> = [
    ["lowerThirdTitle", "Lower-third title"],
    ["lowerThirdSubtitle", "Lower-third subtitle"],
    ["watermarkPosition", "Watermark position"],
    ["watermarkOpacity", "Watermark opacity"],
    ["watermarkScale", "Watermark scale"],
    ["lowerThirdStyle", "Lower-third style"]
  ];
  for (const [key, label] of broadcastFields) {
    if (String(prev[key] ?? "") !== String(next[key] ?? "")) {
      diffs.push({
        category: "Broadcast",
        field: label,
        before: String(prev[key] ?? "—"),
        after: String(next[key] ?? "—")
      });
    }
  }

  if (prev.voice.tone !== next.voice.tone) {
    diffs.push({ category: "Identity", field: "Voice tone", before: prev.voice.tone, after: next.voice.tone });
  }
  if (prev.voice.keywords !== next.voice.keywords) {
    diffs.push({ category: "Identity", field: "Keywords", before: prev.voice.keywords, after: next.voice.keywords });
  }
  if (prev.guidelines !== next.guidelines) {
    diffs.push({ category: "Guidelines", field: "Logo & layout rules", before: prev.guidelines.slice(0, 60), after: next.guidelines.slice(0, 60) });
  }
  if (prev.patterns !== next.patterns) {
    diffs.push({ category: "Guidelines", field: "Graphic motifs", before: prev.patterns.slice(0, 60), after: next.patterns.slice(0, 60) });
  }

  const prevLinked = prev.logoVariants.map((v) => `${v.name}:${v.assetId ?? ""}`).join("|");
  const nextLinked = next.logoVariants.map((v) => `${v.name}:${v.assetId ?? ""}`).join("|");
  if (prevLinked !== nextLinked) {
    diffs.push({
      category: "Logos",
      field: "Logo variant bindings",
      before: `${prev.logoVariants.filter((v) => v.assetId).length} linked`,
      after: `${next.logoVariants.filter((v) => v.assetId).length} linked`
    });
  }

  return diffs;
}

export type BrandHealthResult = {
  score: number;
  checks: { label: string; pass: boolean; section: string }[];
};

export function computeBrandHealthScore(
  kit: BrandKit,
  linkedAssetCount: number,
  templateCount: number
): BrandHealthResult {
  const i = kit.identity;
  const ratio = contrastRatio(i.textColor, i.surfaceColor);
  const checks = [
    { label: "Brand description documented", pass: kit.description.trim().length >= 10, section: "overview" },
    { label: "Text / surface contrast meets WCAG AA (≥ 4.5:1)", pass: ratio >= 4.5, section: "colours" },
    { label: "At least 1 logo asset linked to a variant", pass: linkedAssetCount >= 1 || i.logoVariants.some((v) => Boolean(v.assetId)), section: "logos" },
    { label: "Brand voice & keywords defined", pass: i.voice.tone.trim().length > 0 && i.voice.keywords.trim().length > 0, section: "identity" },
    { label: "Usage guidelines written", pass: i.guidelines.trim().length >= 40, section: "guidelines" },
    { label: "Broadcast lower-third configured", pass: i.lowerThirdTitle.trim().length > 0, section: "broadcast" },
    { label: "At least 1 reusable graphic template created", pass: templateCount >= 1, section: "templates" },
    { label: "Identity approved for production", pass: kit.status === "approved", section: "governance" }
  ];
  const passed = checks.filter((c) => c.pass).length;
  return { score: Math.round((passed / checks.length) * 100), checks };
}

function escapeHtml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tokenSlug(name: string): string {
  return slugifyBrandName(name);
}

export function exportBrandCssVariables(kit: BrandKit, basePx?: number, scaleRatio?: number): string {
  const i = kit.identity;
  const scale = buildTypeScale(basePx ?? i.typography.baseSizePx ?? 16, scaleRatio ?? i.typography.scaleRatio ?? 1.25);
  const accentScale = generateTonalScale(i.accentColor);
  const lines: string[] = [
    `/* ${kit.name} — DRIX Brand Tokens (v${kit.version}) */`,
    ":root {",
    `  --brand-primary: ${i.primaryColor};`,
    `  --brand-accent: ${i.accentColor};`,
    `  --brand-surface: ${i.surfaceColor};`,
    `  --brand-text: ${i.textColor};`
  ];
  for (const token of i.palette) {
    lines.push(`  --brand-palette-${tokenSlug(token.name)}: ${normalizeHex(token.hex)};`);
  }
  for (const stop of accentScale) {
    lines.push(`  --brand-accent-${stop.step}: ${stop.hex};`);
  }
  lines.push(`  --brand-font-heading: ${resolveFontStack(i.typography.heading)};`);
  lines.push(`  --brand-font-body: ${resolveFontStack(i.typography.body)};`);
  lines.push(`  --brand-font-caption: ${resolveFontStack(i.typography.caption)};`);
  for (const step of scale) {
    lines.push(`  --brand-text-${step.role}: ${step.rem}rem; /* ${step.px}px */`);
    lines.push(`  --brand-leading-${step.role}: ${step.lineHeight};`);
  }
  lines.push(`  --brand-watermark-opacity: ${(i.watermarkOpacity / 100).toFixed(2)};`);
  lines.push("}");
  return `${lines.join("\n")}\n`;
}

export function exportBrandTailwindV4Theme(kit: BrandKit, basePx?: number, scaleRatio?: number): string {
  const i = kit.identity;
  const scale = buildTypeScale(basePx ?? i.typography.baseSizePx ?? 16, scaleRatio ?? i.typography.scaleRatio ?? 1.25);
  const accentScale = generateTonalScale(i.accentColor);
  const lines: string[] = [
    `/* ${kit.name} — Tailwind v4 @theme block (v${kit.version}) */`,
    "@theme inline {",
    `  --color-brand-primary: ${i.primaryColor};`,
    `  --color-brand-accent: ${i.accentColor};`,
    `  --color-brand-surface: ${i.surfaceColor};`,
    `  --color-brand-text: ${i.textColor};`
  ];
  for (const token of i.palette) {
    lines.push(`  --color-brand-${tokenSlug(token.name)}: ${normalizeHex(token.hex)};`);
  }
  for (const stop of accentScale) {
    lines.push(`  --color-brand-accent-${stop.step}: ${stop.hex};`);
  }
  lines.push(`  --font-brand-heading: ${resolveFontStack(i.typography.heading)};`);
  lines.push(`  --font-brand-body: ${resolveFontStack(i.typography.body)};`);
  lines.push(`  --font-brand-caption: ${resolveFontStack(i.typography.caption)};`);
  for (const step of scale) {
    lines.push(`  --text-brand-${step.role}: ${step.rem}rem;`);
  }
  lines.push("}");
  return `${lines.join("\n")}\n`;
}

export function exportBrandScss(kit: BrandKit, basePx?: number, scaleRatio?: number): string {
  const i = kit.identity;
  const scale = buildTypeScale(basePx ?? i.typography.baseSizePx ?? 16, scaleRatio ?? i.typography.scaleRatio ?? 1.25);
  const lines: string[] = [
    `// ${kit.name} — SCSS Brand Tokens (v${kit.version})`,
    `$brand-primary: ${i.primaryColor};`,
    `$brand-accent: ${i.accentColor};`,
    `$brand-surface: ${i.surfaceColor};`,
    `$brand-text: ${i.textColor};`,
    `$brand-font-heading: ${resolveFontStack(i.typography.heading)};`,
    `$brand-font-body: ${resolveFontStack(i.typography.body)};`,
    `$brand-font-caption: ${resolveFontStack(i.typography.caption)};`,
    "",
    "$brand-palette: ("
  ];
  for (const token of i.palette) {
    lines.push(`  "${tokenSlug(token.name)}": ${normalizeHex(token.hex)},`);
  }
  lines.push(");");
  lines.push("");
  lines.push("$brand-type-scale: (");
  for (const step of scale) {
    lines.push(`  "${step.role}": ${step.px}px,`);
  }
  lines.push(");");
  return `${lines.join("\n")}\n`;
}

export function exportBrandW3cDtcgJson(kit: BrandKit, basePx?: number, scaleRatio?: number): string {
  const i = kit.identity;
  const scale = buildTypeScale(basePx ?? i.typography.baseSizePx ?? 16, scaleRatio ?? i.typography.scaleRatio ?? 1.25);
  const accentScale = generateTonalScale(i.accentColor);
  const paletteGroup: Record<string, unknown> = {};
  for (const token of i.palette) {
    paletteGroup[tokenSlug(token.name)] = {
      $value: normalizeHex(token.hex),
      $type: "color",
      $description: `${token.name} (${token.role})`
    };
  }
  const accentScaleGroup: Record<string, unknown> = {};
  for (const stop of accentScale) {
    accentScaleGroup[String(stop.step)] = {
      $value: stop.hex,
      $type: "color"
    };
  }
  const typeGroup: Record<string, unknown> = {};
  for (const step of scale) {
    typeGroup[step.role] = {
      $value: `${step.rem}rem`,
      $type: "dimension",
      $description: `${step.px}px / line-height ${step.lineHeight} / weight ${step.weight}`
    };
  }

  return JSON.stringify(
    {
      $description: `${kit.name} — W3C Design Tokens (v${kit.version})`,
      color: {
        primary: { $value: i.primaryColor, $type: "color" },
        accent: { $value: i.accentColor, $type: "color" },
        surface: { $value: i.surfaceColor, $type: "color" },
        text: { $value: i.textColor, $type: "color" },
        palette: paletteGroup,
        accentScale: accentScaleGroup
      },
      fontFamily: {
        heading: { $value: i.typography.heading, $type: "fontFamily" },
        body: { $value: i.typography.body, $type: "fontFamily" },
        caption: { $value: i.typography.caption, $type: "fontFamily" }
      },
      fontSize: typeGroup
    },
    null,
    2
  );
}

export function exportBrandTypeScriptTokens(kit: BrandKit, basePx?: number, scaleRatio?: number): string {
  const i = kit.identity;
  const scale = buildTypeScale(basePx ?? i.typography.baseSizePx ?? 16, scaleRatio ?? i.typography.scaleRatio ?? 1.25);
  const payload = {
    name: kit.name,
    version: kit.version,
    status: kit.status,
    colors: {
      primary: i.primaryColor,
      accent: i.accentColor,
      surface: i.surfaceColor,
      text: i.textColor,
      palette: i.palette.map((t) => ({ name: t.name, role: t.role, hex: normalizeHex(t.hex) }))
    },
    typography: {
      heading: i.typography.heading,
      body: i.typography.body,
      caption: i.typography.caption,
      weights: i.typography.weights,
      scale: Object.fromEntries(scale.map((s) => [s.role, { px: s.px, rem: s.rem, lineHeight: s.lineHeight, weight: s.weight }]))
    },
    broadcast: {
      lowerThirdTitle: i.lowerThirdTitle,
      lowerThirdSubtitle: i.lowerThirdSubtitle,
      lowerThirdStyle: i.lowerThirdStyle ?? "bar",
      watermarkPosition: i.watermarkPosition,
      watermarkOpacity: i.watermarkOpacity,
      watermarkScale: i.watermarkScale ?? 100
    }
  };
  return `// ${kit.name} — Generated by DRIX Brand Studio (v${kit.version})\nexport const brandTokens = ${JSON.stringify(payload, null, 2)} as const;\n\nexport type BrandTokens = typeof brandTokens;\n`;
}

export function exportBrandBroadcastConfigJson(kit: BrandKit): string {
  const i = kit.identity;
  return JSON.stringify(
    {
      schema: "drix-broadcast-identity/v1",
      brand: kit.name,
      version: kit.version,
      safeZones: {
        actionSafePercent: 5,
        titleSafePercent: 10
      },
      lowerThird: {
        title: i.lowerThirdTitle,
        subtitle: i.lowerThirdSubtitle,
        style: i.lowerThirdStyle ?? "bar",
        backgroundHex: i.surfaceColor,
        accentHex: i.accentColor,
        titleHex: i.textColor,
        subtitleHex: i.primaryColor,
        fontFamily: i.typography.heading
      },
      watermark: {
        position: i.watermarkPosition,
        opacity: Number((i.watermarkOpacity / 100).toFixed(2)),
        scalePercent: i.watermarkScale ?? 100
      }
    },
    null,
    2
  );
}

export function exportBrandHtmlSpecSheet(
  kit: BrandKit,
  assets: Array<{ name: string; mimeType: string | null; project: string }> = [],
  basePx?: number,
  scaleRatio?: number
): string {
  const i = kit.identity;
  const scale = buildTypeScale(basePx ?? i.typography.baseSizePx ?? 16, scaleRatio ?? i.typography.scaleRatio ?? 1.25);
  const accentScale = generateTonalScale(i.accentColor);
  const matrix = buildContrastMatrix(i.palette);

  const swatchCards = i.palette
    .map(
      (t) => `<div style="border:1px solid #d4d4d8;border-radius:6px;overflow:hidden;background:#fff;">
        <div style="height:84px;background:${escapeHtml(normalizeHex(t.hex))};"></div>
        <div style="padding:10px;">
          <div style="font-weight:600;font-size:13px;">${escapeHtml(t.name)}</div>
          <div style="font-size:11px;color:#52525b;text-transform:uppercase;margin-top:2px;">${escapeHtml(t.role)}</div>
          <div style="font-family:monospace;font-size:11px;margin-top:6px;">${escapeHtml(normalizeHex(t.hex))}</div>
          <div style="font-family:monospace;font-size:10px;color:#52525b;">${escapeHtml(formatHsl(t.hex))}</div>
          <div style="font-family:monospace;font-size:10px;color:#52525b;">${escapeHtml(formatCmyk(t.hex))}</div>
        </div>
      </div>`
    )
    .join("");

  const scaleStrip = accentScale
    .map(
      (s) => `<div style="flex:1;min-width:54px;">
        <div style="height:44px;background:${s.hex};border-radius:4px;border:1px solid rgba(0,0,0,0.08);"></div>
        <div style="font-size:10px;font-weight:600;margin-top:4px;">${s.step}</div>
        <div style="font-family:monospace;font-size:9px;color:#52525b;">${s.hex}</div>
      </div>`
    )
    .join("");

  const typeRows = scale
    .map(
      (s) => `<div style="padding:14px 0;border-bottom:1px solid #e4e4e7;display:flex;justify-content:space-between;align-items:baseline;gap:16px;">
        <div style="min-width:110px;font-family:monospace;font-size:11px;color:#52525b;">${escapeHtml(s.label)} · ${s.px}px</div>
        <div style="flex:1;font-size:${Math.min(s.px, 40)}px;line-height:${s.lineHeight};font-weight:${s.weight};">${escapeHtml(s.sample)}</div>
      </div>`
    )
    .join("");

  const assetRows = assets.length
    ? assets
        .map(
          (a) => `<tr><td style="padding:8px;border-bottom:1px solid #e4e4e7;">${escapeHtml(a.name)}</td><td style="padding:8px;border-bottom:1px solid #e4e4e7;">${escapeHtml(a.mimeType ?? "image")}</td><td style="padding:8px;border-bottom:1px solid #e4e4e7;">${escapeHtml(a.project)}</td></tr>`
        )
        .join("")
    : `<tr><td colspan="3" style="padding:8px;color:#71717a;">No brand-linked files recorded yet.</td></tr>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(kit.name)} — Brand Specification</title>
<style>
  body { margin:0; font-family:Inter,-apple-system,Segoe UI,sans-serif; color:#111; background:#f4f4f5; }
  .page { max-width:960px; margin:24px auto; background:#fff; padding:48px; border:1px solid #e4e4e7; }
  h1 { font-size:32px; margin:0; letter-spacing:-0.02em; }
  h2 { font-size:18px; margin:36px 0 12px; padding-bottom:6px; border-bottom:1px solid #e4e4e7; }
  .meta { font-family:monospace; font-size:12px; color:#52525b; margin-top:8px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:12px; }
  .strip { display:flex; gap:6px; flex-wrap:wrap; }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th { text-align:left; padding:8px; background:#f4f4f5; border-bottom:1px solid #d4d4d8; }
  @media print { body { background:#fff; } .page { margin:0; border:0; padding:24px; } }
</style>
</head>
<body>
  <article class="page">
    <header>
      <div style="font-family:monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#52525b;">DRIX Brand Specification</div>
      <h1>${escapeHtml(kit.name)}</h1>
      <p style="margin:8px 0 0;color:#3f3f46;font-size:14px;">${escapeHtml(kit.description || "Production brand identity guidelines.")}</p>
      <div class="meta">Version ${kit.version} · Status: ${escapeHtml(brandStatusLabel(kit.status))} · WCAG AA passing pairs: ${matrix.passingAaPairs}/${matrix.totalDistinctPairs}</div>
    </header>

    <h2>Colour System</h2>
    <div class="grid">${swatchCards}</div>

    <h3 style="font-size:13px;margin:20px 0 8px;">Accent Tonal Scale (50–950)</h3>
    <div class="strip">${scaleStrip}</div>

    <h2>Typography Scale</h2>
    <p style="font-size:12px;color:#52525b;">Heading: ${escapeHtml(i.typography.heading)} · Body: ${escapeHtml(i.typography.body)} · Caption: ${escapeHtml(i.typography.caption)} · Weights: ${escapeHtml(i.typography.weights)}</p>
    ${typeRows}

    <h2>Broadcast Lower-Third & Watermark</h2>
    <p style="font-size:13px;">Title: <strong>${escapeHtml(i.lowerThirdTitle)}</strong> · Subtitle: ${escapeHtml(i.lowerThirdSubtitle)} · Style: ${escapeHtml(i.lowerThirdStyle ?? "bar")} · Watermark: ${escapeHtml(i.watermarkPosition)} at ${i.watermarkOpacity}% opacity (${i.watermarkScale ?? 100}% scale)</p>

    <h2>Voice, Imagery & Rules</h2>
    <p style="font-size:13px;"><strong>Tone:</strong> ${escapeHtml(i.voice.tone)}</p>
    <p style="font-size:13px;"><strong>Keywords:</strong> ${escapeHtml(i.voice.keywords)}</p>
    <p style="font-size:13px;"><strong>Avoid:</strong> ${escapeHtml(i.voice.avoid)}</p>
    <p style="font-size:13px;"><strong>Imagery direction:</strong> ${escapeHtml(i.imagery.direction)}</p>
    <p style="font-size:13px;"><strong>Image treatment:</strong> ${escapeHtml(i.imagery.treatment)}</p>
    <p style="font-size:13px;"><strong>Graphic motifs:</strong> ${escapeHtml(i.patterns)}</p>
    <p style="font-size:13px;white-space:pre-wrap;">${escapeHtml(i.guidelines)}</p>

    <h2>Asset Manifest</h2>
    <table><thead><tr><th>Filename</th><th>Format</th><th>Project</th></tr></thead><tbody>${assetRows}</tbody></table>
  </article>
</body>
</html>`;
}
