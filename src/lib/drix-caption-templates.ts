import type { CaptionStylePreset } from "./types";
import { DRIX_CAPTION_STYLES_EXTENDED } from "./drix-caption-templates-extended";

export type CaptionTemplateCategory =
  | "Viral Creator"
  | "Stacked & Hero"
  | "Mixed Editorial"
  | "Luxury & Fashion"
  | "Cinema & Film"
  | "Broadcast & News"
  | "Street & Kinetic"
  | "Glass & Minimal"
  | "Dialogue & Social"
  | "Tech & HUD";

export type CaptionLayoutMode =
  | "inline-flow"
  | "stacked-punch"
  | "hero-word"
  | "dual-font-editorial"
  | "magazine-card"
  | "news-chyron"
  | "speech-bubble"
  | "tape-label"
  | "split-ribbon"
  | "letterbox-bar"
  | "vertical-stack"
  | "hud-bracket";

export type CaptionHighlightMode =
  | "color-pop"
  | "pill"
  | "box-invert"
  | "underline"
  | "glow"
  | "progressive"
  | "karaoke-sweep"
  | "outline-fill"
  | "spotlight"
  | "metallic-foil"
  | "kinetic-slant"
  | "typewriter"
  | "blur-focus"
  | "gradient-pill"
  | "double-frame"
  | "brush-stroke";

export type CaptionWordMotion =
  | "pop"
  | "bounce"
  | "elastic-jelly"
  | "zoom-slam"
  | "drop-in"
  | "flip-3d"
  | "wave-float"
  | "lift"
  | "snap"
  | "glow-pulse"
  | "slide-up"
  | "steady";

export type CaptionArtEffect =
  | "none"
  | "comic-3d"
  | "sticker-cutout"
  | "neon-tube"
  | "rgb-glitch"
  | "vhs-retro"
  | "ransom-zine"
  | "fire-ember"
  | "double-shadow-pop"
  | "hollow-echo"
  | "gold-emboss"
  | "chrome-bevel"
  | "paper-note"
  | "glass-prism";

export type DrixCaptionStyleDef = {
  id: CaptionStylePreset;
  label: string;
  desc: string;
  category: CaptionTemplateCategory;
  /** Structural format engine controlling composition, hierarchy & framing */
  layoutMode: CaptionLayoutMode;
  /** Distinct multi-layer visual text art treatment (3D extrusion, die-cut stickers, neon tube, RGB glitch, ransom cutout, etc.) */
  artEffect?: CaptionArtEffect;
  /** Optional rotating multi-color palette cycling across active spoken words */
  colorCycle?: string[];
  /** Marks the 36 most visually distinct Signature Showcase templates shown first in the gallery */
  featured?: boolean;
  /** Expressive sample words tailored to this design's visual identity in the picker */
  previewPhrase?: string[];
  fontFamily: string;
  /** Optional contrasting display / italic serif / script font for active punch word */
  accentFontFamily?: string;
  accentItalic?: boolean;
  /** Optional broadcast/editorial micro-tag (e.g. "LIVE", "EDITORIAL", "REC · 24FPS") */
  badgeLabel?: string;
  /** Optional strip tilt angle in degrees (used by tape-label formats) */
  containerTiltDeg?: number;
  /** Optional active word tilt angle in degrees (used by split-ribbon formats) */
  activeWordTiltDeg?: number;
  fontWeight: number;
  italic?: boolean;
  letterSpacing?: string;
  textColor: string;
  spokenColor?: string;
  upcomingColor?: string;
  highlightColor: string;
  highlightTextColor?: string;
  highlightBgColor?: string;
  /** Optional CSS gradient background for gradient-pill highlight mode */
  gradientBgCss?: string;
  bgColor: string;
  bgBorderColor?: string;
  bgBlurPx?: number;
  bgRadiusPx?: number;
  accentBarColor?: string;
  underlineColor?: string;
  glowColor?: string;
  gradientTextCss?: string;
  shadowCss?: string;
  strokeColor: string;
  strokeWidthPx?: number;
  uppercase: boolean;
  karaoke: boolean;
  highlightMode: CaptionHighlightMode;
  wordMotion: CaptionWordMotion;
  /** Canvas export foil/gradient color stops */
  foilStops?: [string, string, string];
};

export const DRIX_CAPTION_ART_EFFECTS: Array<{ id: CaptionArtEffect; label: string }> = [
  { id: "comic-3d", label: "3D Comic" },
  { id: "sticker-cutout", label: "Die-Cut Sticker" },
  { id: "neon-tube", label: "Neon Tube" },
  { id: "rgb-glitch", label: "RGB Glitch" },
  { id: "vhs-retro", label: "VHS 90s" },
  { id: "ransom-zine", label: "Cutout Zine" },
  { id: "fire-ember", label: "Fire Ember" },
  { id: "double-shadow-pop", label: "Pop Offset" },
  { id: "hollow-echo", label: "Hollow Echo" },
  { id: "gold-emboss", label: "Gold Emboss" },
  { id: "chrome-bevel", label: "Liquid Chrome" },
  { id: "paper-note", label: "Paper Note" },
  { id: "glass-prism", label: "Glass Prism" }
];

export const DRIX_CAPTION_MOTIONS: Array<{ id: CaptionWordMotion; label: string }> = [
  { id: "pop", label: "Pop In" },
  { id: "elastic-jelly", label: "Elastic Jelly" },
  { id: "zoom-slam", label: "Zoom Slam" },
  { id: "drop-in", label: "Gravity Drop" },
  { id: "flip-3d", label: "Flip 3D" },
  { id: "wave-float", label: "Wave Float" },
  { id: "bounce", label: "Bounce" },
  { id: "slide-up", label: "Slide Up" },
  { id: "lift", label: "Editorial Lift" },
  { id: "snap", label: "Broadcast Snap" },
  { id: "glow-pulse", label: "Glow Pulse" },
  { id: "steady", label: "Steady" }
];

export const DRIX_CAPTION_CATEGORIES: CaptionTemplateCategory[] = [
  "Viral Creator",
  "Stacked & Hero",
  "Mixed Editorial",
  "Luxury & Fashion",
  "Cinema & Film",
  "Broadcast & News",
  "Street & Kinetic",
  "Glass & Minimal",
  "Dialogue & Social",
  "Tech & HUD"
];

export const DRIX_CAPTION_LAYOUTS: Array<{ id: CaptionLayoutMode; label: string }> = [
  { id: "inline-flow", label: "Inline" },
  { id: "stacked-punch", label: "2-Tier Stacked" },
  { id: "hero-word", label: "Hero Word" },
  { id: "dual-font-editorial", label: "Mixed Fonts" },
  { id: "magazine-card", label: "Editorial Card" },
  { id: "news-chyron", label: "News Chyron" },
  { id: "speech-bubble", label: "Speech Bubble" },
  { id: "tape-label", label: "Angled Tape" },
  { id: "split-ribbon", label: "Split Ribbon" },
  { id: "letterbox-bar", label: "Cinema Strip" },
  { id: "vertical-stack", label: "Vertical Stack" },
  { id: "hud-bracket", label: "HUD Frame" }
];

const CORE_CAPTION_STYLES: DrixCaptionStyleDef[] = [
  // ── 1. VIRAL CREATOR CORE (10) ───────────────────────────────────────────
  {
    id: "hormozi-pop",
    label: "DRIX Bold Pop",
    desc: "High-retention gold word pop with heavy carbon outline",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Montserrat', sans-serif",
    fontWeight: 900,
    letterSpacing: "0.02em",
    textColor: "#ffffff",
    highlightColor: "#facc15",
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 2.6,
    shadowCss: "0 5px 0 rgba(0,0,0,0.92), 0 10px 22px rgba(0,0,0,0.85)",
    uppercase: true,
    karaoke: true,
    highlightMode: "color-pop",
    wordMotion: "pop"
  },
  {
    id: "mrbeast-punch",
    label: "DRIX Impact Punch",
    desc: "Tall kinetic crimson slam with angled hard shadow",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Anton', 'Bebas Neue', sans-serif",
    fontWeight: 400,
    letterSpacing: "0.04em",
    textColor: "#ffffff",
    highlightColor: "#ed1c2b",
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 2.8,
    shadowCss: "4px 5px 0 #000000, 0 10px 24px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "kinetic-slant",
    wordMotion: "bounce"
  },
  {
    id: "highlight-pill",
    label: "Crimson Badge Pill",
    desc: "Active spoken word locked in a studio crimson pill",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 800,
    letterSpacing: "-0.01em",
    textColor: "#f8fafc",
    upcomingColor: "rgba(248,250,252,0.72)",
    highlightColor: "#ed1c2b",
    highlightTextColor: "#ffffff",
    highlightBgColor: "#ed1c2b",
    bgColor: "rgba(6,6,8,0.76)",
    bgBorderColor: "rgba(255,255,255,0.12)",
    bgBlurPx: 10,
    bgRadiusPx: 10,
    strokeColor: "transparent",
    shadowCss: "0 4px 16px rgba(0,0,0,0.75)",
    uppercase: false,
    karaoke: true,
    highlightMode: "pill",
    wordMotion: "snap"
  },
  {
    id: "comic-bounce",
    label: "Solar Street Pop",
    desc: "Amber street bounce with crisp offset 3D extrusion",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Montserrat', sans-serif",
    fontWeight: 900,
    letterSpacing: "0.02em",
    textColor: "#fffbeb",
    highlightColor: "#f59e0b",
    bgColor: "transparent",
    strokeColor: "#090a0d",
    strokeWidthPx: 2.5,
    shadowCss: "3px 4px 0 #000000, 6px 8px 18px rgba(0,0,0,0.85)",
    uppercase: true,
    karaoke: true,
    highlightMode: "kinetic-slant",
    wordMotion: "bounce"
  },
  {
    id: "emerald-cash",
    label: "Emerald Creator",
    desc: "Money-mint emerald active badge over dark smoked glass",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.01em",
    textColor: "#ecfdf5",
    upcomingColor: "rgba(236,253,245,0.68)",
    highlightColor: "#10b981",
    highlightTextColor: "#02120b",
    highlightBgColor: "#10b981",
    bgColor: "rgba(5,12,9,0.74)",
    bgBorderColor: "rgba(16,185,129,0.32)",
    bgBlurPx: 10,
    bgRadiusPx: 10,
    strokeColor: "transparent",
    shadowCss: "0 4px 18px rgba(0,0,0,0.8)",
    uppercase: true,
    karaoke: true,
    highlightMode: "pill",
    wordMotion: "pop"
  },
  {
    id: "cobalt-pulse",
    label: "Cobalt Viral Sweep",
    desc: "Live left-to-right electric cobalt fill synchronized to syllable",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.02em",
    textColor: "#ffffff",
    spokenColor: "#38bdf8",
    upcomingColor: "rgba(255,255,255,0.52)",
    highlightColor: "#38bdf8",
    bgColor: "transparent",
    strokeColor: "#04111f",
    strokeWidthPx: 2.2,
    glowColor: "rgba(56,189,248,0.55)",
    shadowCss: "0 4px 16px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "karaoke-sweep",
    wordMotion: "lift"
  },
  {
    id: "lime-volt",
    label: "Acid Lime Drop",
    desc: "High-energy acid lime active block with pitch-black ink",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Bricolage Grotesque', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.01em",
    textColor: "#ffffff",
    highlightColor: "#a3e635",
    highlightTextColor: "#060902",
    highlightBgColor: "#a3e635",
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 2.2,
    shadowCss: "0 5px 18px rgba(0,0,0,0.92)",
    uppercase: true,
    karaoke: true,
    highlightMode: "box-invert",
    wordMotion: "bounce"
  },
  {
    id: "solar-flare",
    label: "Solar Sunset Foil",
    desc: "Warm gold-to-tangerine foil glow with progressive cadence",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Poppins', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.02em",
    textColor: "#ffffff",
    spokenColor: "#fff7ed",
    upcomingColor: "rgba(255,255,255,0.48)",
    highlightColor: "#f97316",
    gradientTextCss: "linear-gradient(135deg, #fef08a 0%, #f59e0b 48%, #ea580c 100%)",
    foilStops: ["#fef08a", "#f59e0b", "#ea580c"],
    bgColor: "transparent",
    strokeColor: "#0c0703",
    strokeWidthPx: 2.0,
    glowColor: "rgba(249,115,22,0.45)",
    shadowCss: "0 4px 16px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "metallic-foil",
    wordMotion: "pop"
  },
  {
    id: "hollow-punch",
    label: "Hollow to Solid",
    desc: "Outlined hollow letters snap solid crimson as each word hits",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Archivo Black', sans-serif",
    fontWeight: 400,
    letterSpacing: "0.03em",
    textColor: "#ffffff",
    highlightColor: "#ed1c2b",
    bgColor: "transparent",
    strokeColor: "#ffffff",
    strokeWidthPx: 1.8,
    shadowCss: "0 5px 18px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "outline-fill",
    wordMotion: "snap"
  },
  {
    id: "spotlight-hook",
    label: "Creator Spotlight",
    desc: "Distant ghost words ignite into bright tungsten focus",
    category: "Viral Creator",
    layoutMode: "inline-flow",
    fontFamily: "'Sora', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.01em",
    textColor: "#ffffff",
    spokenColor: "rgba(255,255,255,0.52)",
    upcomingColor: "rgba(255,255,255,0.34)",
    highlightColor: "#fde047",
    bgColor: "rgba(0,0,0,0.46)",
    bgBlurPx: 8,
    bgRadiusPx: 12,
    strokeColor: "transparent",
    glowColor: "rgba(253,224,71,0.5)",
    shadowCss: "0 6px 20px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "spotlight",
    wordMotion: "lift"
  },

  // ── 2. LUXURY & FASHION CORE (9) ─────────────────────────────────────────
  {
    id: "editorial-serif",
    label: "Vogue Champagne",
    desc: "Luxury Cormorant ivory serif with champagne gold accent",
    category: "Luxury & Fashion",
    layoutMode: "inline-flow",
    fontFamily: "'Cormorant Garamond', serif",
    fontWeight: 700,
    letterSpacing: "0.03em",
    textColor: "#fffbeb",
    spokenColor: "#fef3c7",
    upcomingColor: "rgba(255,251,235,0.52)",
    highlightColor: "#f5d08a",
    bgColor: "rgba(10,9,8,0.56)",
    bgBorderColor: "rgba(245,208,138,0.22)",
    bgBlurPx: 10,
    bgRadiusPx: 6,
    strokeColor: "transparent",
    shadowCss: "0 3px 14px rgba(0,0,0,0.85)",
    uppercase: false,
    karaoke: true,
    highlightMode: "progressive",
    wordMotion: "steady"
  },
  {
    id: "gold-foil-serif",
    label: "24K Gold Foil",
    desc: "Brushed metallic gold Playfair serif with warm gallery sheen",
    category: "Luxury & Fashion",
    layoutMode: "inline-flow",
    fontFamily: "'Playfair Display', serif",
    fontWeight: 800,
    letterSpacing: "0.02em",
    textColor: "#fafaf9",
    spokenColor: "#f5f5f4",
    upcomingColor: "rgba(250,250,249,0.62)",
    highlightColor: "#d4af37",
    gradientTextCss: "linear-gradient(125deg, #fef9c3 0%, #eab308 38%, #fde68a 65%, #b45309 100%)",
    foilStops: ["#fef9c3", "#eab308", "#b45309"],
    bgColor: "transparent",
    strokeColor: "transparent",
    glowColor: "rgba(234,179,8,0.4)",
    shadowCss: "0 4px 16px rgba(0,0,0,0.92)",
    uppercase: false,
    karaoke: true,
    highlightMode: "metallic-foil",
    wordMotion: "lift"
  },
  {
    id: "paris-atelier",
    label: "Atelier Ivory",
    desc: "High-fashion Bodoni italic with precision gilded underline",
    category: "Luxury & Fashion",
    layoutMode: "inline-flow",
    fontFamily: "'Bodoni Moda', serif",
    fontWeight: 700,
    italic: true,
    letterSpacing: "0.04em",
    textColor: "#ffffff",
    highlightColor: "#f5d08a",
    underlineColor: "#f5d08a",
    bgColor: "transparent",
    strokeColor: "transparent",
    shadowCss: "0 3px 16px rgba(0,0,0,0.95)",
    uppercase: false,
    karaoke: true,
    highlightMode: "underline",
    wordMotion: "steady"
  },
  {
    id: "milano-italiana",
    label: "Milano Runway",
    desc: "Wide-tracked Milanese serif spotlight on soft obsidian haze",
    category: "Luxury & Fashion",
    layoutMode: "letterbox-bar",
    fontFamily: "'Italiana', 'Cormorant Garamond', serif",
    fontWeight: 400,
    letterSpacing: "0.14em",
    textColor: "#f5f5f4",
    spokenColor: "rgba(245,245,244,0.58)",
    upcomingColor: "rgba(245,245,244,0.34)",
    highlightColor: "#f5d08a",
    bgColor: "rgba(0,0,0,0.48)",
    bgBorderColor: "rgba(245,208,138,0.22)",
    bgBlurPx: 6,
    bgRadiusPx: 0,
    strokeColor: "transparent",
    glowColor: "rgba(245,208,138,0.45)",
    shadowCss: "0 2px 12px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "spotlight",
    wordMotion: "steady"
  },
  {
    id: "obsidian-velvet",
    label: "Obsidian Velvet",
    desc: "Frosted obsidian glass card trimmed with champagne hairline",
    category: "Luxury & Fashion",
    layoutMode: "inline-flow",
    fontFamily: "'Fraunces', serif",
    fontWeight: 700,
    letterSpacing: "0.01em",
    textColor: "#fafaf9",
    spokenColor: "#e7e5e4",
    upcomingColor: "rgba(250,250,249,0.48)",
    highlightColor: "#fbbf24",
    bgColor: "rgba(7,7,8,0.82)",
    bgBorderColor: "rgba(251,191,36,0.34)",
    bgBlurPx: 14,
    bgRadiusPx: 8,
    strokeColor: "transparent",
    shadowCss: "0 8px 28px rgba(0,0,0,0.85)",
    uppercase: false,
    karaoke: true,
    highlightMode: "progressive",
    wordMotion: "lift"
  },
  {
    id: "ivory-press",
    label: "Ivory Magazine",
    desc: "Alabaster fine-print editorial card with espresso ink & crimson rule",
    category: "Luxury & Fashion",
    layoutMode: "magazine-card",
    badgeLabel: "ISSUE",
    fontFamily: "'Libre Baskerville', serif",
    fontWeight: 700,
    letterSpacing: "0.01em",
    textColor: "#18181b",
    highlightColor: "#b91c1c",
    accentBarColor: "#c91522",
    underlineColor: "#c91522",
    bgColor: "rgba(248,244,236,0.95)",
    bgBorderColor: "rgba(24,24,27,0.14)",
    bgRadiusPx: 4,
    strokeColor: "transparent",
    shadowCss: "0 6px 22px rgba(0,0,0,0.45)",
    uppercase: false,
    karaoke: true,
    highlightMode: "underline",
    wordMotion: "steady"
  },
  {
    id: "rose-copper",
    label: "Rose Copper Luxe",
    desc: "Warm brushed copper-champagne metallic sheen on dark velvet",
    category: "Luxury & Fashion",
    layoutMode: "inline-flow",
    fontFamily: "'DM Serif Display', serif",
    fontWeight: 400,
    letterSpacing: "0.02em",
    textColor: "#fdf4ed",
    spokenColor: "#f3e2d5",
    upcomingColor: "rgba(253,244,237,0.52)",
    highlightColor: "#e7b89c",
    gradientTextCss: "linear-gradient(125deg, #fff1e6 0%, #e7b89c 45%, #c27856 100%)",
    foilStops: ["#fff1e6", "#e7b89c", "#c27856"],
    bgColor: "rgba(12,8,7,0.52)",
    bgBlurPx: 8,
    bgRadiusPx: 8,
    strokeColor: "transparent",
    glowColor: "rgba(231,184,156,0.42)",
    shadowCss: "0 4px 16px rgba(0,0,0,0.9)",
    uppercase: false,
    karaoke: true,
    highlightMode: "metallic-foil",
    wordMotion: "glow-pulse"
  },
  {
    id: "imperial-cinzel",
    label: "Imperial Crown",
    desc: "Monumental Cinzel gold sweep filling each spoken syllable",
    category: "Luxury & Fashion",
    layoutMode: "inline-flow",
    fontFamily: "'Cinzel', serif",
    fontWeight: 700,
    letterSpacing: "0.1em",
    textColor: "#ffffff",
    spokenColor: "#f5d08a",
    upcomingColor: "rgba(255,255,255,0.48)",
    highlightColor: "#f5d08a",
    bgColor: "transparent",
    strokeColor: "transparent",
    glowColor: "rgba(245,208,138,0.45)",
    shadowCss: "0 3px 16px rgba(0,0,0,0.95)",
    uppercase: true,
    karaoke: true,
    highlightMode: "karaoke-sweep",
    wordMotion: "steady"
  },
  {
    id: "atelier-italic",
    label: "Signature Italic",
    desc: "Refined editorial italic with soft warm gold active accent",
    category: "Luxury & Fashion",
    layoutMode: "inline-flow",
    fontFamily: "'Instrument Serif', 'Playfair Display', serif",
    fontWeight: 400,
    italic: true,
    letterSpacing: "0.02em",
    textColor: "#ffffff",
    highlightColor: "#fde68a",
    bgColor: "transparent",
    strokeColor: "transparent",
    shadowCss: "0 3px 14px rgba(0,0,0,0.95)",
    uppercase: false,
    karaoke: true,
    highlightMode: "color-pop",
    wordMotion: "lift"
  },

  // ── 3. CINEMA & FILM CORE (8) ────────────────────────────────────────────
  {
    id: "netflix-sub",
    label: "Cinema Master Sub",
    desc: "Authentic theatrical tungsten subtitle with delicate rim shadow",
    category: "Cinema & Film",
    layoutMode: "inline-flow",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 600,
    letterSpacing: "0.01em",
    textColor: "#f8fafc",
    spokenColor: "#ffffff",
    upcomingColor: "rgba(248,250,252,0.75)",
    highlightColor: "#fde047",
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 1.4,
    shadowCss: "0 2px 10px rgba(0,0,0,0.96), 0 0 2px rgba(0,0,0,1)",
    uppercase: false,
    karaoke: false,
    highlightMode: "progressive",
    wordMotion: "steady"
  },
  {
    id: "kodak-35mm",
    label: "Kodak 35mm Amber",
    desc: "Warm 35mm film-stock amber print with gentle spotlight focus",
    category: "Cinema & Film",
    layoutMode: "inline-flow",
    fontFamily: "'Lora', serif",
    fontWeight: 600,
    letterSpacing: "0.02em",
    textColor: "#fef3c7",
    spokenColor: "rgba(254,243,199,0.62)",
    upcomingColor: "rgba(254,243,199,0.42)",
    highlightColor: "#fde68a",
    bgColor: "transparent",
    strokeColor: "#0c0a09",
    strokeWidthPx: 1.3,
    glowColor: "rgba(253,230,138,0.4)",
    shadowCss: "0 3px 14px rgba(0,0,0,0.96)",
    uppercase: false,
    karaoke: true,
    highlightMode: "spotlight",
    wordMotion: "steady"
  },
  {
    id: "anamorphic-bar",
    label: "Anamorphic Widescreen",
    desc: "Wide-tracked 2.39:1 cinema ribbon with crisp silver cadence",
    category: "Cinema & Film",
    layoutMode: "letterbox-bar",
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 600,
    letterSpacing: "0.14em",
    textColor: "#e5e7eb",
    spokenColor: "#ffffff",
    upcomingColor: "rgba(229,231,235,0.44)",
    highlightColor: "#ffffff",
    bgColor: "rgba(0,0,0,0.72)",
    bgBorderColor: "rgba(255,255,255,0.16)",
    bgBlurPx: 6,
    bgRadiusPx: 0,
    strokeColor: "transparent",
    shadowCss: "0 4px 18px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "progressive",
    wordMotion: "steady"
  },
  {
    id: "noir-monochrome",
    label: "Film Noir Silver",
    desc: "Liquid silver-platinum serif sheen for moody cinema edits",
    category: "Cinema & Film",
    layoutMode: "inline-flow",
    fontFamily: "'Cormorant Garamond', serif",
    fontWeight: 700,
    letterSpacing: "0.06em",
    textColor: "#d4d4d8",
    spokenColor: "#e4e4e7",
    upcomingColor: "rgba(212,212,216,0.48)",
    highlightColor: "#f4f4f5",
    gradientTextCss: "linear-gradient(135deg, #ffffff 0%, #d4d4d8 48%, #71717a 100%)",
    foilStops: ["#ffffff", "#d4d4d8", "#71717a"],
    bgColor: "transparent",
    strokeColor: "transparent",
    shadowCss: "0 4px 18px rgba(0,0,0,0.98)",
    uppercase: true,
    karaoke: true,
    highlightMode: "metallic-foil",
    wordMotion: "steady"
  },
  {
    id: "imax-trailer",
    label: "IMAX Trailer Title",
    desc: "Ultra-wide theatrical trailer typography with luminous halo",
    category: "Cinema & Film",
    layoutMode: "inline-flow",
    fontFamily: "'Cinzel', serif",
    fontWeight: 800,
    letterSpacing: "0.2em",
    textColor: "#d1d5db",
    spokenColor: "#e5e7eb",
    upcomingColor: "rgba(209,213,219,0.4)",
    highlightColor: "#ffffff",
    bgColor: "transparent",
    strokeColor: "transparent",
    glowColor: "rgba(255,255,255,0.7)",
    shadowCss: "0 4px 20px rgba(0,0,0,0.98)",
    uppercase: true,
    karaoke: true,
    highlightMode: "glow",
    wordMotion: "lift"
  },
  {
    id: "festival-gold",
    label: "Cannes Subtitle",
    desc: "Classic European festival italic subtitle in warm cinema yellow",
    category: "Cinema & Film",
    layoutMode: "inline-flow",
    fontFamily: "'Spectral', 'Lora', serif",
    fontWeight: 600,
    italic: true,
    letterSpacing: "0.02em",
    textColor: "#fef9c3",
    highlightColor: "#facc15",
    bgColor: "transparent",
    strokeColor: "#0a0a0a",
    strokeWidthPx: 1.4,
    shadowCss: "0 2px 12px rgba(0,0,0,0.96)",
    uppercase: false,
    karaoke: true,
    highlightMode: "color-pop",
    wordMotion: "steady"
  },
  {
    id: "director-cut",
    label: "Director's Slate",
    desc: "Smoked matte glass bar with emerald cue underline",
    category: "Cinema & Film",
    layoutMode: "inline-flow",
    fontFamily: "'Manrope', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.02em",
    textColor: "#f5f5f5",
    highlightColor: "#34d399",
    underlineColor: "#34d399",
    bgColor: "rgba(8,8,10,0.74)",
    bgBorderColor: "rgba(255,255,255,0.14)",
    bgBlurPx: 12,
    bgRadiusPx: 8,
    strokeColor: "transparent",
    shadowCss: "0 6px 22px rgba(0,0,0,0.85)",
    uppercase: false,
    karaoke: true,
    highlightMode: "underline",
    wordMotion: "steady"
  },
  {
    id: "golden-hour",
    label: "Golden Hour Glow",
    desc: "Soft sunlit honey aura blooming gently on each active word",
    category: "Cinema & Film",
    layoutMode: "inline-flow",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.01em",
    textColor: "#fffbeb",
    spokenColor: "#fef3c7",
    upcomingColor: "rgba(255,251,235,0.62)",
    highlightColor: "#fbbf24",
    bgColor: "rgba(18,11,4,0.44)",
    bgBlurPx: 8,
    bgRadiusPx: 10,
    strokeColor: "transparent",
    glowColor: "rgba(251,191,36,0.65)",
    shadowCss: "0 4px 16px rgba(0,0,0,0.9)",
    uppercase: false,
    karaoke: true,
    highlightMode: "glow",
    wordMotion: "glow-pulse"
  },

  // ── 4. BROADCAST & NEWS CORE (8) ─────────────────────────────────────────
  {
    id: "karaoke-neon",
    label: "DRIX Broadcast Slate",
    desc: "Carbon broadcast bar with signature crimson left stripe",
    category: "Broadcast & News",
    layoutMode: "inline-flow",
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textColor: "#f8fafc",
    highlightColor: "#ed1c2b",
    accentBarColor: "#ed1c2b",
    bgColor: "rgba(7,7,9,0.86)",
    bgBorderColor: "rgba(255,255,255,0.12)",
    bgBlurPx: 8,
    bgRadiusPx: 4,
    strokeColor: "transparent",
    glowColor: "rgba(237,28,43,0.4)",
    shadowCss: "0 4px 16px rgba(0,0,0,0.85)",
    uppercase: true,
    karaoke: true,
    highlightMode: "color-pop",
    wordMotion: "snap"
  },
  {
    id: "classic-box",
    label: "Classic Broadcast Box",
    desc: "Crisp opaque studio lower-third box with progressive focus",
    category: "Broadcast & News",
    layoutMode: "inline-flow",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.01em",
    textColor: "#ffffff",
    spokenColor: "#ffffff",
    upcomingColor: "rgba(255,255,255,0.65)",
    highlightColor: "#ffffff",
    bgColor: "rgba(0,0,0,0.88)",
    bgBorderColor: "rgba(255,255,255,0.1)",
    bgRadiusPx: 4,
    strokeColor: "transparent",
    shadowCss: "0 4px 14px rgba(0,0,0,0.75)",
    uppercase: false,
    karaoke: false,
    highlightMode: "progressive",
    wordMotion: "steady"
  },
  {
    id: "breaking-crimson",
    label: "Breaking News Desk",
    desc: "Live crimson anchor chyron with inverted broadcast word blocks",
    category: "Broadcast & News",
    layoutMode: "news-chyron",
    badgeLabel: "NEWS",
    fontFamily: "'Oswald', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.05em",
    textColor: "#ffffff",
    highlightColor: "#c91522",
    highlightTextColor: "#ffffff",
    highlightBgColor: "#c91522",
    accentBarColor: "#ed1c2b",
    bgColor: "rgba(6,6,6,0.92)",
    bgBorderColor: "rgba(237,28,43,0.35)",
    bgRadiusPx: 2,
    strokeColor: "transparent",
    shadowCss: "0 6px 20px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "box-invert",
    wordMotion: "snap"
  },
  {
    id: "headline-ticker",
    label: "Prime Time Ticker",
    desc: "Condensed news ticker ribbon with gold underline tracker",
    category: "Broadcast & News",
    layoutMode: "inline-flow",
    fontFamily: "'Barlow Condensed', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.06em",
    textColor: "#f8fafc",
    highlightColor: "#facc15",
    underlineColor: "#facc15",
    accentBarColor: "#facc15",
    bgColor: "rgba(8,8,10,0.88)",
    bgBorderColor: "rgba(255,255,255,0.1)",
    bgRadiusPx: 3,
    strokeColor: "transparent",
    shadowCss: "0 4px 16px rgba(0,0,0,0.85)",
    uppercase: true,
    karaoke: true,
    highlightMode: "underline",
    wordMotion: "snap"
  },
  {
    id: "sports-arena",
    label: "Arena Live Bug",
    desc: "Tall stadium display with crisp amber inverted word hits",
    category: "Broadcast & News",
    layoutMode: "inline-flow",
    fontFamily: "'Big Shoulders Display', 'Oswald', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.06em",
    textColor: "#ffffff",
    highlightColor: "#f59e0b",
    highlightTextColor: "#050505",
    highlightBgColor: "#f59e0b",
    accentBarColor: "#ed1c2b",
    bgColor: "rgba(5,5,7,0.86)",
    bgBorderColor: "rgba(245,158,11,0.32)",
    bgRadiusPx: 3,
    strokeColor: "transparent",
    shadowCss: "0 6px 22px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "box-invert",
    wordMotion: "pop"
  },
  {
    id: "network-blue",
    label: "World Desk Cobalt",
    desc: "Global newsroom dark-cobalt slate with electric blue pill",
    category: "Broadcast & News",
    layoutMode: "inline-flow",
    fontFamily: "'Antonio', 'Oswald', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textColor: "#f0f9ff",
    highlightColor: "#2563eb",
    highlightTextColor: "#ffffff",
    highlightBgColor: "#2563eb",
    accentBarColor: "#38bdf8",
    bgColor: "rgba(5,12,24,0.88)",
    bgBorderColor: "rgba(56,189,248,0.28)",
    bgBlurPx: 8,
    bgRadiusPx: 4,
    strokeColor: "transparent",
    shadowCss: "0 6px 20px rgba(0,0,0,0.85)",
    uppercase: true,
    karaoke: true,
    highlightMode: "pill",
    wordMotion: "snap"
  },
  {
    id: "market-wire",
    label: "Financial Wire",
    desc: "Terminal-grade carbon market desk with emerald badge lock",
    category: "Broadcast & News",
    layoutMode: "inline-flow",
    fontFamily: "'IBM Plex Mono', monospace",
    fontWeight: 700,
    letterSpacing: "0.03em",
    textColor: "#e5e7eb",
    highlightColor: "#16a34a",
    highlightTextColor: "#ffffff",
    highlightBgColor: "#16a34a",
    accentBarColor: "#22c55e",
    bgColor: "rgba(4,8,6,0.92)",
    bgBorderColor: "rgba(34,197,94,0.28)",
    bgRadiusPx: 3,
    strokeColor: "transparent",
    shadowCss: "0 4px 16px rgba(0,0,0,0.88)",
    uppercase: true,
    karaoke: true,
    highlightMode: "pill",
    wordMotion: "snap"
  },
  {
    id: "anchor-glass",
    label: "Studio Anchor Glass",
    desc: "Frosted graphite studio desk bar with crimson sweep rule",
    category: "Broadcast & News",
    layoutMode: "inline-flow",
    fontFamily: "'Urbanist', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.02em",
    textColor: "#ffffff",
    spokenColor: "#f3f4f6",
    upcomingColor: "rgba(255,255,255,0.62)",
    highlightColor: "#ed1c2b",
    underlineColor: "#ed1c2b",
    bgColor: "rgba(12,12,14,0.72)",
    bgBorderColor: "rgba(255,255,255,0.16)",
    bgBlurPx: 14,
    bgRadiusPx: 8,
    strokeColor: "transparent",
    shadowCss: "0 8px 24px rgba(0,0,0,0.82)",
    uppercase: false,
    karaoke: true,
    highlightMode: "underline",
    wordMotion: "lift"
  },

  // ── 5. GLASS & MINIMAL CORE (7) ──────────────────────────────────────────
  {
    id: "minimal-clean",
    label: "Minimal Air Drop",
    desc: "Weightless floating sans with soft glacier-blue highlight",
    category: "Glass & Minimal",
    layoutMode: "inline-flow",
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 600,
    letterSpacing: "0.01em",
    textColor: "#ffffff",
    spokenColor: "#f8fafc",
    upcomingColor: "rgba(255,255,255,0.55)",
    highlightColor: "#93c5fd",
    bgColor: "transparent",
    strokeColor: "rgba(0,0,0,0.72)",
    strokeWidthPx: 1.2,
    shadowCss: "0 2px 12px rgba(0,0,0,0.92)",
    uppercase: false,
    karaoke: true,
    highlightMode: "progressive",
    wordMotion: "steady"
  },
  {
    id: "frosted-apple",
    label: "Liquid Frosted Glass",
    desc: "Translucent blurred studio pill with crisp spotlight focus",
    category: "Glass & Minimal",
    layoutMode: "inline-flow",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 600,
    letterSpacing: "-0.01em",
    textColor: "#ffffff",
    spokenColor: "rgba(255,255,255,0.62)",
    upcomingColor: "rgba(255,255,255,0.38)",
    highlightColor: "#ffffff",
    bgColor: "rgba(16,16,20,0.58)",
    bgBorderColor: "rgba(255,255,255,0.18)",
    bgBlurPx: 16,
    bgRadiusPx: 999,
    strokeColor: "transparent",
    shadowCss: "0 8px 26px rgba(0,0,0,0.65)",
    uppercase: false,
    karaoke: true,
    highlightMode: "spotlight",
    wordMotion: "steady"
  },
  {
    id: "swiss-grid",
    label: "Swiss Helvetica",
    desc: "Architectural tight grotesque with surgical crimson underline",
    category: "Glass & Minimal",
    layoutMode: "inline-flow",
    fontFamily: "'Manrope', sans-serif",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    textColor: "#ffffff",
    highlightColor: "#ffffff",
    underlineColor: "#ed1c2b",
    bgColor: "transparent",
    strokeColor: "transparent",
    shadowCss: "0 2px 12px rgba(0,0,0,0.95)",
    uppercase: false,
    karaoke: true,
    highlightMode: "underline",
    wordMotion: "steady"
  },
  {
    id: "ceramic-white",
    label: "Ceramic Pill Light",
    desc: "Crisp gallery-white capsule with obsidian ink & crimson pop",
    category: "Glass & Minimal",
    layoutMode: "inline-flow",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontWeight: 700,
    letterSpacing: "-0.01em",
    textColor: "#0a0a0a",
    highlightColor: "#c91522",
    bgColor: "rgba(250,250,250,0.94)",
    bgBorderColor: "rgba(0,0,0,0.08)",
    bgBlurPx: 8,
    bgRadiusPx: 999,
    strokeColor: "transparent",
    shadowCss: "0 8px 24px rgba(0,0,0,0.42)",
    uppercase: false,
    karaoke: true,
    highlightMode: "color-pop",
    wordMotion: "snap"
  },
  {
    id: "whisper-fade",
    label: "Whisper Progressive",
    desc: "Ghostly 35% upcoming text smoothly solidifies as you speak",
    category: "Glass & Minimal",
    layoutMode: "inline-flow",
    fontFamily: "'DM Sans', 'Inter', sans-serif",
    fontWeight: 700,
    letterSpacing: "0em",
    textColor: "#ffffff",
    spokenColor: "#ffffff",
    upcomingColor: "rgba(255,255,255,0.34)",
    highlightColor: "#ffffff",
    bgColor: "transparent",
    strokeColor: "transparent",
    shadowCss: "0 3px 16px rgba(0,0,0,0.95)",
    uppercase: false,
    karaoke: true,
    highlightMode: "progressive",
    wordMotion: "steady"
  },
  {
    id: "nordic-slate",
    label: "Nordic Glacier",
    desc: "Frosted slate capsule with crisp ice-blue syllable sweep",
    category: "Glass & Minimal",
    layoutMode: "inline-flow",
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 600,
    letterSpacing: "0.01em",
    textColor: "#e2e8f0",
    spokenColor: "#38bdf8",
    upcomingColor: "rgba(226,232,240,0.48)",
    highlightColor: "#38bdf8",
    bgColor: "rgba(9,13,20,0.68)",
    bgBorderColor: "rgba(148,163,184,0.22)",
    bgBlurPx: 14,
    bgRadiusPx: 12,
    strokeColor: "transparent",
    shadowCss: "0 6px 22px rgba(0,0,0,0.75)",
    uppercase: false,
    karaoke: true,
    highlightMode: "karaoke-sweep",
    wordMotion: "steady"
  },
  {
    id: "monolith-pure",
    label: "Monolith Carbon",
    desc: "Pure matte #000000 architectural bar with tungsten focus",
    category: "Glass & Minimal",
    layoutMode: "inline-flow",
    fontFamily: "'Urbanist', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textColor: "#f5f5f5",
    spokenColor: "rgba(245,245,245,0.52)",
    upcomingColor: "rgba(245,245,245,0.34)",
    highlightColor: "#ffffff",
    bgColor: "#000000",
    bgBorderColor: "#262626",
    bgRadiusPx: 4,
    strokeColor: "transparent",
    shadowCss: "0 6px 24px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "spotlight",
    wordMotion: "lift"
  },

  // ── 6. STREET & KINETIC CORE (6) ─────────────────────────────────────────
  {
    id: "street-block",
    label: "Streetwear Block",
    desc: "Avant-garde Syne display snapping into solid white blocks",
    category: "Street & Kinetic",
    layoutMode: "inline-flow",
    fontFamily: "'Syne', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.02em",
    textColor: "#ffffff",
    highlightColor: "#ffffff",
    highlightTextColor: "#050505",
    highlightBgColor: "#ffffff",
    bgColor: "rgba(0,0,0,0.58)",
    bgBorderColor: "rgba(255,255,255,0.2)",
    bgRadiusPx: 2,
    strokeColor: "transparent",
    shadowCss: "0 6px 20px rgba(0,0,0,0.92)",
    uppercase: true,
    karaoke: true,
    highlightMode: "box-invert",
    wordMotion: "bounce"
  },
  {
    id: "chrome-slam",
    label: "Liquid Chrome Slam",
    desc: "Wide futuristic brushed liquid-chrome metallic typography",
    category: "Street & Kinetic",
    layoutMode: "inline-flow",
    fontFamily: "'Unbounded', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.02em",
    textColor: "#e5e7eb",
    spokenColor: "#f4f4f5",
    upcomingColor: "rgba(229,231,235,0.48)",
    highlightColor: "#ffffff",
    gradientTextCss: "linear-gradient(180deg, #ffffff 0%, #d4d4d8 42%, #71717a 55%, #f4f4f5 100%)",
    foilStops: ["#ffffff", "#a1a1aa", "#f4f4f5"],
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 2.2,
    shadowCss: "0 5px 18px rgba(0,0,0,0.95)",
    uppercase: true,
    karaoke: true,
    highlightMode: "metallic-foil",
    wordMotion: "pop"
  },
  {
    id: "fire-kinetic",
    label: "Ignition Kinetic",
    desc: "Heavy industrial Russo One with blazing amber-orange kick",
    category: "Street & Kinetic",
    layoutMode: "inline-flow",
    fontFamily: "'Russo One', sans-serif",
    fontWeight: 400,
    letterSpacing: "0.03em",
    textColor: "#ffffff",
    highlightColor: "#f97316",
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 2.6,
    glowColor: "rgba(249,115,22,0.55)",
    shadowCss: "3px 5px 0 #000000, 0 8px 22px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "kinetic-slant",
    wordMotion: "bounce"
  },
  {
    id: "poster-tall",
    label: "Poster Tall Impact",
    desc: "Ultra-tall Teko headline stack with crimson word punches",
    category: "Street & Kinetic",
    layoutMode: "inline-flow",
    fontFamily: "'Teko', 'Bebas Neue', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.05em",
    textColor: "#ffffff",
    highlightColor: "#ed1c2b",
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 2.4,
    shadowCss: "0 4px 0 #000000, 0 10px 22px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "color-pop",
    wordMotion: "pop"
  },
  {
    id: "vapor-outline",
    label: "Hollow Electric",
    desc: "Bold hollow outline display filling solid gold on every beat",
    category: "Street & Kinetic",
    layoutMode: "inline-flow",
    fontFamily: "'Passion One', sans-serif",
    fontWeight: 900,
    letterSpacing: "0.03em",
    textColor: "#ffffff",
    highlightColor: "#facc15",
    bgColor: "transparent",
    strokeColor: "#ffffff",
    strokeWidthPx: 1.9,
    glowColor: "rgba(250,204,21,0.45)",
    shadowCss: "0 5px 20px rgba(0,0,0,0.92)",
    uppercase: true,
    karaoke: true,
    highlightMode: "outline-fill",
    wordMotion: "bounce"
  },
  {
    id: "marker-raw",
    label: "Studio Marker Raw",
    desc: "Energetic hand-drawn brush marker with solar yellow hits",
    category: "Street & Kinetic",
    layoutMode: "inline-flow",
    fontFamily: "'Permanent Marker', cursive",
    fontWeight: 400,
    letterSpacing: "0.02em",
    textColor: "#ffffff",
    highlightColor: "#fde047",
    bgColor: "transparent",
    strokeColor: "#000000",
    strokeWidthPx: 2.2,
    shadowCss: "3px 4px 0 rgba(0,0,0,0.92), 0 8px 18px rgba(0,0,0,0.85)",
    uppercase: true,
    karaoke: true,
    highlightMode: "color-pop",
    wordMotion: "bounce"
  },

  // ── 7. TECH & HUD CORE (6) ───────────────────────────────────────────────
  {
    id: "typewriter-mono",
    label: "Docu Terminal",
    desc: "Live word-by-word typewriter reveal with emerald studio cursor",
    category: "Tech & HUD",
    layoutMode: "inline-flow",
    fontFamily: "'IBM Plex Mono', monospace",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textColor: "#e5e7eb",
    spokenColor: "#f1f5f9",
    highlightColor: "#4ade80",
    bgColor: "rgba(7,10,12,0.88)",
    bgBorderColor: "rgba(74,222,128,0.28)",
    bgRadiusPx: 4,
    strokeColor: "transparent",
    shadowCss: "0 4px 16px rgba(0,0,0,0.88)",
    uppercase: true,
    karaoke: true,
    highlightMode: "typewriter",
    wordMotion: "steady"
  },
  {
    id: "cyber-hud",
    label: "Tactical HUD Cyan",
    desc: "Corner-bracket telemetry HUD frame with luminous cyan readout",
    category: "Tech & HUD",
    layoutMode: "hud-bracket",
    badgeLabel: "HUD · LIVE",
    fontFamily: "'Chakra Petch', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.06em",
    textColor: "#e2e8f0",
    spokenColor: "#f8fafc",
    upcomingColor: "rgba(226,232,240,0.48)",
    highlightColor: "#22d3ee",
    accentBarColor: "#22d3ee",
    bgColor: "rgba(4,12,18,0.82)",
    bgBorderColor: "rgba(34,211,238,0.42)",
    bgBlurPx: 10,
    bgRadiusPx: 2,
    strokeColor: "transparent",
    glowColor: "rgba(34,211,238,0.6)",
    shadowCss: "0 6px 20px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "glow",
    wordMotion: "snap"
  },
  {
    id: "code-cursor",
    label: "Dev Console",
    desc: "JetBrains Mono dark console with amber syntax reveal & cursor",
    category: "Tech & HUD",
    layoutMode: "inline-flow",
    fontFamily: "'JetBrains Mono', 'IBM Plex Mono', monospace",
    fontWeight: 700,
    letterSpacing: "0.01em",
    textColor: "#e4e4e7",
    spokenColor: "#fafafa",
    highlightColor: "#f59e0b",
    bgColor: "rgba(9,9,11,0.9)",
    bgBorderColor: "rgba(245,158,11,0.32)",
    bgRadiusPx: 6,
    strokeColor: "transparent",
    shadowCss: "0 6px 20px rgba(0,0,0,0.85)",
    uppercase: false,
    karaoke: true,
    highlightMode: "typewriter",
    wordMotion: "snap"
  },
  {
    id: "orbital-sci",
    label: "Orbital Telemetry",
    desc: "Geometric Orbitron wide display with ice-cyan karaoke sweep",
    category: "Tech & HUD",
    layoutMode: "inline-flow",
    fontFamily: "'Orbitron', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.1em",
    textColor: "#e0f2fe",
    spokenColor: "#38bdf8",
    upcomingColor: "rgba(224,242,254,0.42)",
    highlightColor: "#38bdf8",
    bgColor: "rgba(4,10,18,0.62)",
    bgBorderColor: "rgba(56,189,248,0.28)",
    bgBlurPx: 10,
    bgRadiusPx: 4,
    strokeColor: "transparent",
    glowColor: "rgba(56,189,248,0.58)",
    shadowCss: "0 4px 18px rgba(0,0,0,0.9)",
    uppercase: true,
    karaoke: true,
    highlightMode: "karaoke-sweep",
    wordMotion: "glow-pulse"
  },
  {
    id: "docu-archive",
    label: "Archive Timecode",
    desc: "Documentary matte black strip with warm archival paper block",
    category: "Tech & HUD",
    layoutMode: "inline-flow",
    fontFamily: "'Space Mono', 'IBM Plex Mono', monospace",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textColor: "#e7e5e4",
    highlightColor: "#fef3c7",
    highlightTextColor: "#141210",
    highlightBgColor: "#fef3c7",
    bgColor: "rgba(10,10,10,0.9)",
    bgBorderColor: "rgba(231,229,228,0.2)",
    bgRadiusPx: 2,
    strokeColor: "transparent",
    shadowCss: "0 4px 16px rgba(0,0,0,0.88)",
    uppercase: true,
    karaoke: true,
    highlightMode: "box-invert",
    wordMotion: "steady"
  },
  {
    id: "handwritten-vlog",
    label: "Creator Journal",
    desc: "Warm expressive handwritten vlog diary with sunset gold rule",
    category: "Tech & HUD",
    layoutMode: "inline-flow",
    fontFamily: "'Caveat', cursive",
    fontWeight: 700,
    letterSpacing: "0.02em",
    textColor: "#fffbeb",
    highlightColor: "#fbbf24",
    underlineColor: "#fbbf24",
    bgColor: "transparent",
    strokeColor: "transparent",
    shadowCss: "0 3px 14px rgba(0,0,0,0.96)",
    uppercase: false,
    karaoke: true,
    highlightMode: "underline",
    wordMotion: "lift"
  }
];

/**
 * 36 Radically Distinct Signature Showcase Treatments.
 * Every featured template pairs a unique art effect, multi-color cycle, kinetic physics,
 * and structural layout so users see unmistakable creative variety immediately on load.
 */
const SIGNATURE_CAPTION_UPGRADES: Record<string, Partial<DrixCaptionStyleDef>> = {
  "hormozi-pop": {
    featured: true,
    label: "Tri-Color 3D Pop",
    desc: "Multi-color gold/mint/sky word cycling with heavy 3D comic extrusion & elastic pop",
    artEffect: "comic-3d",
    colorCycle: ["#facc15", "#22c55e", "#38bdf8"],
    wordMotion: "elastic-jelly",
    previewPhrase: ["STOP", "SCROLLING"]
  },
  "comic-bounce": {
    featured: true,
    label: "Die-Cut Sticker Pop",
    desc: "Physical white vinyl die-cut sticker borders with alternating tilt & tri-color energy",
    artEffect: "sticker-cutout",
    colorCycle: ["#facc15", "#fb923c", "#4ade80"],
    wordMotion: "elastic-jelly",
    previewPhrase: ["WAIT", "FOR IT"]
  },
  "marker-raw": {
    featured: true,
    label: "Ransom Zine Cutout",
    desc: "Magazine collage tiles giving every word its own angled paper & ink cutout badge",
    artEffect: "ransom-zine",
    wordMotion: "drop-in",
    previewPhrase: ["REAL", "TALK"]
  },
  "mrbeast-punch": {
    featured: true,
    label: "Impact Pop Offset",
    desc: "Tall Anton display slamming down with stacked crimson & pitch-black 3D pop shadows",
    artEffect: "double-shadow-pop",
    wordMotion: "zoom-slam",
    previewPhrase: ["NO", "WAY"]
  },
  "fire-kinetic": {
    featured: true,
    label: "Blazing Fire Ember",
    desc: "Molten vertical flame gradient lettering with glowing ember bloom on each beat",
    artEffect: "fire-ember",
    wordMotion: "zoom-slam",
    previewPhrase: ["PURE", "FIRE"]
  },
  "tech-audiowide-neon": {
    featured: true,
    label: "Dual-Layer Neon Tube",
    desc: "Incandescent pure-white glass core radiating a vivid multi-halo cyan neon glow",
    artEffect: "neon-tube",
    wordMotion: "glow-pulse",
    previewPhrase: ["NIGHT", "MODE"]
  },
  "cyber-hud": {
    featured: true,
    label: "RGB Chromatic Glitch",
    desc: "Split cyan & crimson RGB aberration with tactical corner viewfinder brackets",
    artEffect: "rgb-glitch",
    wordMotion: "snap",
    previewPhrase: ["GLITCH", "LIVE"]
  },
  "docu-archive": {
    featured: true,
    label: "VHS 90s Tape",
    desc: "Retro analog scanline CRT overlay with warm phosphor tape bloom & timecode vibe",
    artEffect: "vhs-retro",
    wordMotion: "steady",
    previewPhrase: ["PLAY", "1998"]
  },
  "vapor-outline": {
    featured: true,
    label: "Hollow Ghost Echo",
    desc: "Solid gold active words floating over a crisp trailing hollow outline echo",
    artEffect: "hollow-echo",
    wordMotion: "bounce",
    previewPhrase: ["DROP", "BEAT"]
  },
  "chrome-slam": {
    featured: true,
    label: "Liquid Chrome 3D",
    desc: "Horizon-reflected liquid chrome lettering flipping into view in 3D perspective",
    artEffect: "chrome-bevel",
    wordMotion: "flip-3d",
    previewPhrase: ["NEXT", "LEVEL"]
  },
  "gold-foil-serif": {
    featured: true,
    label: "24K Gold Emboss",
    desc: "Sculpted luxury 24K embossed Playfair gold bevel with warm champagne gleam",
    artEffect: "gold-emboss",
    wordMotion: "lift",
    previewPhrase: ["Pure", "Gold"]
  },
  "handwritten-vlog": {
    featured: true,
    label: "Notebook Paper Note",
    desc: "Warm ruled cream paper sticky card with handwritten ink & yellow highlighter accent",
    artEffect: "paper-note",
    wordMotion: "wave-float",
    previewPhrase: ["My", "Secret"]
  },
  "frosted-apple": {
    featured: true,
    label: "Liquid Glass Prism",
    desc: "Frosted translucent glass capsule with crisp specular top edge & spotlight focus",
    artEffect: "glass-prism",
    wordMotion: "lift",
    previewPhrase: ["Clean", "Focus"]
  },
  "stacked-gold-apex": {
    featured: true,
    label: "2-Tier Stacked 3D",
    desc: "Context words stacked above a giant 3D extruded tri-color punch word below",
    artEffect: "comic-3d",
    colorCycle: ["#facc15", "#38bdf8", "#4ade80"],
    wordMotion: "zoom-slam",
    previewPhrase: ["WATCH", "THIS"]
  },
  "hero-single-crimson": {
    featured: true,
    label: "Single Hero Slam",
    desc: "Oversized single-word centerpiece slamming full-impact on every spoken beat",
    artEffect: "double-shadow-pop",
    wordMotion: "zoom-slam",
    previewPhrase: ["BOOM"]
  },
  "hero-single-gold": {
    featured: true,
    label: "Single Sticker Hero",
    desc: "Giant physical white die-cut sticker popping one high-retention word at a time",
    artEffect: "sticker-cutout",
    colorCycle: ["#facc15", "#4ade80", "#38bdf8"],
    wordMotion: "elastic-jelly",
    previewPhrase: ["WOW"]
  },
  "dual-sans-caveat-gold": {
    featured: true,
    label: "Bold Sans + Script",
    desc: "Geometric uppercase sans colliding with flowing handwritten script on key words",
    wordMotion: "wave-float",
    previewPhrase: ["PURE", "Magic"]
  },
  "dual-bebas-playfair-crimson": {
    featured: true,
    label: "Tall Caps + Luxury Serif",
    desc: "Condensed impact headlines paired with oversized italic Playfair editorial accents",
    artEffect: "double-shadow-pop",
    wordMotion: "flip-3d",
    previewPhrase: ["NEW", "Era"]
  },
  "breaking-crimson": {
    featured: true,
    label: "Breaking News Chyron",
    desc: "Live studio crimson NEWS tag paired with a crisp broadcast anchor ticker strip",
    wordMotion: "snap",
    previewPhrase: ["ON", "AIR"]
  },
  "ivory-press": {
    featured: true,
    label: "Editorial Magazine Card",
    desc: "Alabaster gallery issue card with hairline masthead rule & fine serif ink",
    artEffect: "paper-note",
    wordMotion: "steady",
    previewPhrase: ["Issue", "Zero"]
  },
  "bubble-amber-creator": {
    featured: true,
    label: "Creator Speech Bubble",
    desc: "Floating dialogue bubble with pointer tail, 3D punch ink & elastic comic energy",
    artEffect: "comic-3d",
    wordMotion: "elastic-jelly",
    previewPhrase: ["HOT", "TAKE"]
  },
  "bubble-light-chat": {
    featured: true,
    label: "Social Chat Bubble",
    desc: "Clean modern message bubble with pointer tail & vibrant cobalt active text",
    wordMotion: "pop",
    previewPhrase: ["No", "Way!"]
  },
  "tape-label-amber": {
    featured: true,
    label: "Angled Hazard Tape",
    desc: "Tilted industrial yellow gaffer tape strip with high-contrast carbon slam ink",
    artEffect: "double-shadow-pop",
    wordMotion: "drop-in",
    previewPhrase: ["BIG", "SECRET"]
  },
  "tape-label-crimson": {
    featured: true,
    label: "Angled Crimson Tape",
    desc: "Tilted studio crimson vinyl label strip locking onto high-energy hooks",
    wordMotion: "snap",
    previewPhrase: ["MUST", "SEE"]
  },
  "split-ribbon-gold": {
    featured: true,
    label: "Tilted Sticker Ribbon",
    desc: "Active spoken word kicks into an angled die-cut gold sticker while neighbors stay level",
    artEffect: "sticker-cutout",
    wordMotion: "elastic-jelly",
    previewPhrase: ["LEVEL", "UP"]
  },
  "vertical-tower-gold": {
    featured: true,
    label: "Vertical 9:16 Tower",
    desc: "Centered vertical word tower built for short-form Reels with tri-color 3D drops",
    artEffect: "comic-3d",
    colorCycle: ["#facc15", "#ed1c2b", "#38bdf8"],
    wordMotion: "drop-in",
    previewPhrase: ["NEVER", "STOP"]
  },
  "anamorphic-bar": {
    featured: true,
    label: "2.39:1 Cinema Strip",
    desc: "Full-width theatrical letterbox ribbon framed with ultra-thin silver cinema rules",
    wordMotion: "steady",
    previewPhrase: ["ACT", "ONE"]
  },
  "highlight-pill": {
    featured: true,
    label: "Sliding Crimson Pill",
    desc: "Crisp broadcast crimson pill gliding word-by-word over frosted dark prism glass",
    artEffect: "glass-prism",
    wordMotion: "snap",
    previewPhrase: ["Watch", "Now"]
  },
  "viral-brush-gold": {
    featured: true,
    label: "Highlighter Marker Swipe",
    desc: "Diagonal hand-painted yellow highlighter stroke swiping behind each active word",
    wordMotion: "pop",
    previewPhrase: ["Key", "Point"]
  },
  "viral-blur-emerald": {
    featured: true,
    label: "Cinema Depth Blur",
    desc: "Surrounding words fall softly out of focus while the spoken word snaps razor-sharp",
    artEffect: "glass-prism",
    wordMotion: "lift",
    previewPhrase: ["STAY", "SHARP"]
  },
  "cobalt-pulse": {
    featured: true,
    label: "Neon Karaoke Sweep",
    desc: "Glowing electric-blue neon fill sweeping left-to-right across every syllable",
    artEffect: "neon-tube",
    wordMotion: "wave-float",
    previewPhrase: ["LIVE", "FLOW"]
  },
  "typewriter-mono": {
    featured: true,
    label: "Terminal Phosphor Cursor",
    desc: "Live word-by-word phosphor terminal reveal with scanline texture & blinking cursor",
    artEffect: "vhs-retro",
    wordMotion: "snap",
    previewPhrase: ["RUN", "LIVE"]
  },
  "street-block": {
    featured: true,
    label: "Street Cutout Collage",
    desc: "Avant-garde Syne streetwear cutout blocks slamming dynamically on every word",
    artEffect: "ransom-zine",
    wordMotion: "zoom-slam",
    previewPhrase: ["RAW", "CUT"]
  },
  "kinetic-bungee-3d": {
    featured: true,
    label: "3D Arcade Extrusion",
    desc: "Chunky Bungee 3D arcade lettering flipping in perspective with tri-color pops",
    artEffect: "comic-3d",
    colorCycle: ["#38bdf8", "#facc15", "#ed1c2b"],
    wordMotion: "flip-3d",
    previewPhrase: ["GAME", "OVER"]
  },
  "hollow-punch": {
    featured: true,
    label: "Hollow Echo Crimson",
    desc: "Outlined letters ignite solid crimson with a crisp trailing hollow silhouette echo",
    artEffect: "hollow-echo",
    wordMotion: "zoom-slam",
    previewPhrase: ["FULL", "SEND"]
  },
  "hud-viewfinder-crimson": {
    featured: true,
    label: "Camera REC Viewfinder",
    desc: "Broadcast camera viewfinder brackets with retro scanlines & live REC telemetry",
    artEffect: "vhs-retro",
    wordMotion: "snap",
    previewPhrase: ["REC", "24FPS"]
  }
};

const EXTRA_PREVIEW_PHRASES: string[][] = [
  ["WATCH", "THIS"],
  ["BIG", "MOVE"],
  ["PURE", "CRAFT"],
  ["STAY", "TUNED"],
  ["NEXT", "UP"],
  ["ALL", "IN"],
  ["GAME", "ON"],
  ["MAKE", "IT"],
  ["GO", "LIVE"],
  ["TOP", "TIER"]
];

function enrichCaptionTemplate(base: DrixCaptionStyleDef, idx: number): DrixCaptionStyleDef {
  const sig = SIGNATURE_CAPTION_UPGRADES[base.id];
  if (sig) {
    return {
      ...base,
      ...sig,
      artEffect: sig.artEffect ?? base.artEffect ?? "none"
    };
  }

  // Deterministically enrich the remaining 168 templates so every category feels rich and varied
  let artEffect: CaptionArtEffect = base.artEffect ?? "none";
  let wordMotion: CaptionWordMotion = base.wordMotion;
  let colorCycle: string[] | undefined = base.colorCycle;

  if (artEffect === "none") {
    if (base.highlightMode === "glow" && (base.category === "Tech & HUD" || base.category === "Street & Kinetic")) {
      artEffect = idx % 2 === 0 ? "neon-tube" : "rgb-glitch";
    } else if (base.highlightMode === "metallic-foil") {
      artEffect = base.category === "Luxury & Fashion" ? "gold-emboss" : "chrome-bevel";
    } else if (base.highlightMode === "outline-fill") {
      artEffect = "hollow-echo";
    } else if (base.highlightMode === "kinetic-slant") {
      artEffect = idx % 3 === 0 ? "comic-3d" : idx % 3 === 1 ? "double-shadow-pop" : "fire-ember";
    } else if (base.layoutMode === "split-ribbon") {
      artEffect = idx % 2 === 0 ? "sticker-cutout" : "double-shadow-pop";
    } else if (base.layoutMode === "hud-bracket") {
      artEffect = idx % 2 === 0 ? "rgb-glitch" : "vhs-retro";
    } else if (base.category === "Glass & Minimal" && base.bgBlurPx && base.bgBlurPx >= 8) {
      artEffect = "glass-prism";
    } else if (base.category === "Viral Creator" && idx % 4 === 0) {
      artEffect = "sticker-cutout";
      colorCycle = ["#facc15", "#4ade80", "#38bdf8"];
    } else if (base.category === "Viral Creator" && idx % 4 === 2) {
      artEffect = "comic-3d";
      colorCycle = ["#fde047", "#fb923c", "#ed1c2b"];
    } else if (base.category === "Stacked & Hero" && idx % 3 === 0) {
      artEffect = "comic-3d";
    } else if (base.category === "Dialogue & Social" && base.layoutMode === "magazine-card") {
      artEffect = "paper-note";
    }
  }

  // Upgrade repetitive plain pop/bounce motions into expressive kinetic curves across the catalog
  if (wordMotion === "pop" && idx % 5 === 1) wordMotion = "elastic-jelly";
  else if (wordMotion === "pop" && idx % 5 === 3) wordMotion = "zoom-slam";
  else if (wordMotion === "bounce" && idx % 4 === 1) wordMotion = "drop-in";
  else if (wordMotion === "bounce" && idx % 4 === 3) wordMotion = "flip-3d";
  else if (wordMotion === "lift" && idx % 4 === 2) wordMotion = "wave-float";

  const rawPhrase = EXTRA_PREVIEW_PHRASES[idx % EXTRA_PREVIEW_PHRASES.length];
  const previewPhrase =
    base.layoutMode === "hero-word"
      ? [base.uppercase ? rawPhrase[0] : rawPhrase[0][0] + rawPhrase[0].slice(1).toLowerCase()]
      : base.uppercase
        ? rawPhrase
        : rawPhrase.map(w => w[0] + w.slice(1).toLowerCase());

  return {
    ...base,
    artEffect,
    wordMotion,
    ...(colorCycle ? { colorCycle } : {}),
    previewPhrase
  };
}

/**
 * 204 Art-Directed Multi-Format DRIX STUDIO Auto Caption Templates
 * Spanning 36 Signature Showcases, 10 categories, 12 distinct structural layouts,
 * 14 visual text art effects, 16 highlight engines, 12 kinetic motions, and 50+ studio typefaces.
 */
export const DRIX_CAPTION_STYLES: DrixCaptionStyleDef[] = [
  ...CORE_CAPTION_STYLES,
  ...DRIX_CAPTION_STYLES_EXTENDED
].map((tpl, idx) => enrichCaptionTemplate(tpl, idx));

export function getCaptionStyleDef(preset?: CaptionStylePreset | string): DrixCaptionStyleDef {
  if (!preset) return DRIX_CAPTION_STYLES[0];
  return DRIX_CAPTION_STYLES.find(s => s.id === preset) ?? DRIX_CAPTION_STYLES[0];
}
