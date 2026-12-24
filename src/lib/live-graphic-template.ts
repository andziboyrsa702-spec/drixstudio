import {
  drawStyledCanvasText,
  drawSurfaceTextureOverlay,
  ensureDRIXFontLoaded,
  type DrixTextEffect,
  type SurfaceTextureKind
} from "./drix-fonts-textures";
import { EXTRA_64_TEMPLATES } from "./template-catalog-100";
import { EXTRA_100_TEMPLATES } from "./template-catalog-extra-100";
import { EXTRA_TOPIC_TEMPLATES } from "./template-catalog-topics";
import { PREMIUM_EVENTS_AND_VIDEO_TEMPLATES } from "./template-catalog-premium-events";
import { DESIGN_SUITE_TEMPLATES } from "./template-catalog-design-suite";
import { REAL_WORLD_TEMPLATE_PHOTOS } from "./real-world-photos";

export type LiveGraphicAnimation = "none" | "fade" | "slide-up" | "slide-left" | "zoom";
export type LiveGraphicVariant = "lower-third" | "full-screen" | "scoreboard" | "podcast" | "church" | "countdown";
export type LiveGraphicCategory =
  | "Intros"
  | "Outros"
  | "Presentations"
  | "Video"
  | "Church"
  | "Football"
  | "School"
  | "News"
  | "Business"
  | "Sports"
  | "Podcast"
  | "Weather"
  | "Health"
  | "Music"
  | "Corporate"
  | "Events"
  | "Social";
export type LiveGraphicStylePreset = "broadcast" | "editorial" | "glass" | "minimal" | "sport";
export type LiveGraphicAspectRatio = "16:9" | "9:16" | "4:5" | "1:1";
export type LiveGraphicPhotoFilter = "none" | "cinematic" | "warm" | "editorial-bw" | "vivid" | "moody";
export type LiveGraphicMood = "editorial-light" | "dark-cinema" | "broadcast-overlay" | "photo-poster";
export type LiveGraphicMotionPreset =
  | "none"
  | "stage-beams"
  | "golden-bokeh"
  | "cinema-pan"
  | "neon-grid"
  | "liquid-aurora"
  | "ember-sparks"
  | "film-flicker"
  | "confetti-drift"
  | "pulse-rings";

export const MOTION_VIDEO_PRESETS: Array<{ value: LiveGraphicMotionPreset; label: string; desc: string }> = [
  { value: "none", label: "Static", desc: "Still poster frame" },
  { value: "stage-beams", label: "Stage Beams", desc: "Sweeping concert spotlights" },
  { value: "golden-bokeh", label: "Golden Bokeh", desc: "Luxury gala floating lights" },
  { value: "cinema-pan", label: "Cinema Pan", desc: "Slow dramatic drift & pulse" },
  { value: "neon-grid", label: "Horizon Grid", desc: "Animated perspective grid" },
  { value: "liquid-aurora", label: "Liquid Aurora", desc: "Silky atmospheric color drift" },
  { value: "ember-sparks", label: "Rising Embers", desc: "Live stadium & stage sparks" },
  { value: "film-flicker", label: "35mm Film", desc: "Projector grain & leak sweep" },
  { value: "confetti-drift", label: "Foil Confetti", desc: "Awards & gala celebration" },
  { value: "pulse-rings", label: "Pulse Rings", desc: "Concentric rhythmic wave rings" }
];

export function isVideoTemplate(t: LiveGraphicTemplate): boolean {
  return Boolean(t.backgroundVideoUrl || (t.motionPreset && t.motionPreset !== "none"));
}

export type LiveGraphicArchetype =
  | "broadcast-desk"
  | "editorial-magazine"
  | "sports-espn"
  | "sports-versus"
  | "worship-cinematic"
  | "worship-lyrics"
  | "podcast-studio"
  | "podcast-dual-frame"
  | "countdown-orbital"
  | "social-editorial"
  | "social-quote"
  | "qa-spotlight"
  | "schedule-agenda"
  | "youtube-impact"
  | "split-editorial"
  | "arch-poster"
  | "podcast-cover"
  | "swiss-poster"
  | "story-spotlight"
  | "movie-poster"
  | "magazine-cover"
  | "polaroid-collage"
  | "duotone-bold"
  | "minimal-border-card"
  | "diagonal-split"
  | "kinetic-typography"
  | "glass-bento"
  | "ribbon-banner"
  | "circle-spotlight"
  | "film-strip"
  | "event-ticket"
  | "event-editorial-gala"
  | "event-festival-lineup"
  | "event-marquee-countdown"
  | "video-intro"
  | "video-outro"
  | "presentation-slide";

export type LiveGraphicCustomLayerKind =
  | "text"
  | "image"
  | "pill"
  | "rect"
  | "circle"
  | "accent-bar"
  | "divider"
  | "live-badge";

export type LiveGraphicCustomLayer = {
  id: string;
  kind: LiveGraphicCustomLayerKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  fontSize: number;
  fontWeight: number;
  fontFamily?: string;
  color: string;
  background: string;
  strokeColor?: string;
  strokeWidth?: number;
  shadow?: boolean;
  uppercase?: boolean;
  textEffect?: DrixTextEffect;
  imageSrc?: string;
  imageShape?: "rect" | "rounded" | "circle" | "arch";
  opacity: number;
  borderRadius: number;
  align: "left" | "center" | "right";
  visible: boolean;
  locked?: boolean;
};

export type LiveTextSlot = "title" | "subtitle" | "eyebrow" | "brand";
export type LiveTextOffset = { x: number; y: number };
export type LiveTextBounds = { x: number; y: number; width: number; height: number };
export type LiveTextSlotBoundsMap = Partial<Record<LiveTextSlot, LiveTextBounds>>;

export type LiveGraphicTemplate = {
  schemaVersion: 1;
  id: string;
  name: string;
  category: LiveGraphicCategory;
  variant: LiveGraphicVariant;
  mood?: LiveGraphicMood;
  eyebrow: string;
  title: string;
  subtitle: string;
  brandLabel: string;
  accent: string;
  accentSecondary?: string;
  background: string;
  foreground: string;
  muted: string;
  showLogo: boolean;
  showEyebrow: boolean;
  showSubtitle: boolean;
  showTicker: boolean;
  tickerText: string;
  titleScale: number;
  titleY: number;
  logoDataUrl?: string;
  backgroundImageDataUrl?: string;
  featureImageDataUrl?: string;
  backgroundVideoUrl?: string;
  motionPreset?: LiveGraphicMotionPreset;
  backgroundScrimOpacity?: number;
  photoFilter?: LiveGraphicPhotoFilter;
  photoBrightness?: number;
  photoContrast?: number;
  photoBlur?: number;
  fontFamily?: string;
  bodyFontFamily?: string;
  textEffect?: DrixTextEffect;
  surfaceTexture?: SurfaceTextureKind;
  surfaceTextureOpacity?: number;
  animation: LiveGraphicAnimation;
  animationDurationMs: number;
  aspectRatio?: LiveGraphicAspectRatio;
  stylePreset?: LiveGraphicStylePreset;
  archetype?: LiveGraphicArchetype;
  badgeText?: string;
  liveCountdownEndMs?: number;
  liveCountdownTotalSec?: number;
  homeTeam?: string;
  awayTeam?: string;
  homeScore?: number;
  awayScore?: number;
  matchClock?: string;
  freeformMode?: boolean;
  textOffsets?: Partial<Record<LiveTextSlot, LiveTextOffset>>;
  customLayers?: LiveGraphicCustomLayer[];
};

export type LiveGraphicCommand = {
  active: boolean;
  template: LiveGraphicTemplate;
  changedAt: number;
};

export type DesignerColorPalette = {
  id: string;
  name: string;
  accent: string;
  accentSecondary: string;
  background: string;
  foreground: string;
  muted: string;
};

export type StudioTemplatePhoto = {
  id: string;
  name: string;
  category: string;
  src: string;
  orientation: "landscape" | "portrait";
};

export type TemplateFontOption = {
  id: string;
  label: string;
  value: string;
  cssVar?: string;
  fallback: string;
  styleNote: string;
};

/** Curated self-hosted Google Display & Editorial fonts loaded via next/font/google in RootLayout */
export const TEMPLATE_FONT_FAMILIES: TemplateFontOption[] = [
  { id: "playfair", label: "Playfair Display (Luxury Serif)", value: "Playfair Display, Georgia, serif", cssVar: "--font-playfair", fallback: "Georgia, 'Times New Roman', serif", styleNote: "Vogue · Editorial · Gala" },
  { id: "cormorant", label: "Cormorant Garamond (Fine Art)", value: "Cormorant Garamond, Georgia, serif", cssVar: "--font-cormorant", fallback: "Georgia, 'Times New Roman', serif", styleNote: "Worship · Kinfolk · Quotes" },
  { id: "bebas", label: "Bebas Neue (Impact Condensed)", value: "Bebas Neue, Impact, sans-serif", cssVar: "--font-bebas", fallback: "Impact, 'Arial Narrow', sans-serif", styleNote: "Sports · YouTube · Posters" },
  { id: "oswald", label: "Oswald (Broadcast Pro)", value: "Oswald, 'Arial Narrow', sans-serif", cssVar: "--font-oswald", fallback: "'Arial Narrow', Arial, sans-serif", styleNote: "News · Scorebugs · Headlines" },
  { id: "syne", label: "Syne (Creative Display)", value: "Syne, Inter, sans-serif", cssVar: "--font-syne", fallback: "Inter, 'Segoe UI', sans-serif", styleNote: "Podcast · Music · Modern" },
  { id: "montserrat", label: "Montserrat (Agency Sans)", value: "Montserrat, Inter, sans-serif", cssVar: "--font-montserrat", fallback: "Inter, 'Segoe UI', sans-serif", styleNote: "Corporate · Brand · Social" },
  { id: "space", label: "Space Grotesk (Tech Modern)", value: "Space Grotesk, Inter, sans-serif", cssVar: "--font-space", fallback: "Inter, 'Segoe UI', sans-serif", styleNote: "Keynote · Tech · Esports" },
  { id: "inter", label: "Inter / Helvetica Pro", value: "Inter, system-ui, sans-serif", fallback: "Inter, system-ui, Arial, sans-serif", styleNote: "Clean · Broadcast · UI" },
  { id: "ibm-mono", label: "IBM Plex Mono (Studio Clock)", value: "IBM Plex Mono, Consolas, monospace", cssVar: "--font-ibm-mono", fallback: "Consolas, monospace", styleNote: "Timecode · Stats · Clocks" }
];

/** Built-in curated high-resolution studio photography library (local zero-latency assets in /public/templates/photos) */
export const STUDIO_TEMPLATE_PHOTOS: StudioTemplatePhoto[] = [
  { id: "luxury-travertine", name: "Sunlit Travertine & Olive", category: "Editorial", src: "/templates/photos/luxury-travertine.jpg", orientation: "landscape" },
  { id: "editorial-ceramic", name: "Kinfolk Ceramic & Plinth", category: "Editorial", src: "/templates/photos/editorial-ceramic.jpg", orientation: "portrait" },
  { id: "terracotta-arch", name: "Terracotta Studio Arch", category: "Social", src: "/templates/photos/terracotta-arch.jpg", orientation: "portrait" },
  { id: "speaker-portrait", name: "Studio Host Portrait", category: "Podcast", src: "/templates/photos/speaker-portrait.jpg", orientation: "portrait" },
  { id: "podcast-studio", name: "Walnut Broadcast Mic Desk", category: "Podcast", src: "/templates/photos/podcast-studio.jpg", orientation: "landscape" },
  { id: "worship-sanctuary", name: "Golden Sanctuary Light", category: "Church", src: "/templates/photos/worship-sanctuary.jpg", orientation: "landscape" },
  { id: "stadium-lights", name: "Night Stadium Floodlights", category: "Sports", src: "/templates/photos/stadium-lights.jpg", orientation: "landscape" },
  { id: "arena-basketball", name: "Championship Hardwood Arena", category: "Sports", src: "/templates/photos/arena-basketball.jpg", orientation: "landscape" },
  { id: "concert-stage", name: "Festival Main Stage Beams", category: "Events", src: "/templates/photos/concert-stage.jpg", orientation: "landscape" },
  { id: "creator-cinema", name: "Cinema Camera Studio Desk", category: "Social", src: "/templates/photos/creator-cinema.jpg", orientation: "landscape" },
  ...REAL_WORLD_TEMPLATE_PHOTOS
];

export const DESIGNER_COLOR_PALETTES: DesignerColorPalette[] = [
  { id: "kinfolk-ivory", name: "Kinfolk Linen & Ink", accent: "#b85d3b", accentSecondary: "#6e7c68", background: "#f5f0e7", foreground: "#1b1815", muted: "#5c544b" },
  { id: "vogue-cream", name: "Vogue Sand & Espresso", accent: "#8c5a3c", accentSecondary: "#2c241e", background: "#f7f3ec", foreground: "#1c1714", muted: "#685c52" },
  { id: "sage-editorial", name: "Botanical Sage & Cream", accent: "#2d5a47", accentSecondary: "#c4944d", background: "#eff2ec", foreground: "#14221c", muted: "#4d6157" },
  { id: "swiss-cobalt", name: "Swiss Paper & Cobalt", accent: "#1d4ed8", accentSecondary: "#e11d48", background: "#f4f5f7", foreground: "#0e1320", muted: "#4b5563" },
  { id: "obsidian-gold", name: "Sanctuary Obsidian Gold", accent: "#d8b163", accentSecondary: "#8a6227", background: "#0e0f14", foreground: "#fffbf2", muted: "#d2cab8" },
  { id: "signal-crimson", name: "Signal Broadcast Red", accent: "#ed1c2b", accentSecondary: "#2d8cff", background: "#0b0e14", foreground: "#ffffff", muted: "#b7c1d1" },
  { id: "studio-terracotta", name: "Warm Podcast Amber", accent: "#f97316", accentSecondary: "#fbbf24", background: "#141013", foreground: "#ffffff", muted: "#d5c6be" },
  { id: "emerald-pitch", name: "Stadium Emerald & Gold", accent: "#10b981", accentSecondary: "#f59e0b", background: "#071310", foreground: "#ffffff", muted: "#b5d6c9" },
  { id: "midnight-cobalt", name: "Midnight Network Blue", accent: "#2563eb", accentSecondary: "#06b6d4", background: "#08101e", foreground: "#f8fafc", muted: "#9db4d2" },
  { id: "velvet-burgundy", name: "Velvet Wine & Champagne", accent: "#e5c07b", accentSecondary: "#b84a62", background: "#1c0e14", foreground: "#fdf7ef", muted: "#d8c4c9" },
  { id: "arena-electric", name: "Arena Electric Hyper", accent: "#f43f5e", accentSecondary: "#3b82f6", background: "#0c0a16", foreground: "#ffffff", muted: "#c7c3dc" },
  { id: "monochrome-pro", name: "Apple Studio Graphite", accent: "#ffffff", accentSecondary: "#64748b", background: "#0c0d10", foreground: "#f8fafc", muted: "#9aa3b2" }
];

export function getAspectDimensions(ratio?: LiveGraphicAspectRatio): { width: number; height: number } {
  if (ratio === "9:16") return { width: 1080, height: 1920 };
  if (ratio === "4:5") return { width: 1080, height: 1350 };
  if (ratio === "1:1") return { width: 1080, height: 1080 };
  return { width: 1920, height: 1080 };
}

const animations = new Set<LiveGraphicAnimation>(["none", "fade", "slide-up", "slide-left", "zoom"]);
const variants = new Set<LiveGraphicVariant>(["lower-third", "full-screen", "scoreboard", "podcast", "church", "countdown"]);
const categories = new Set<LiveGraphicCategory>([
  "Intros",
  "Outros",
  "Presentations",
  "Video",
  "Church",
  "Football",
  "School",
  "News",
  "Business",
  "Sports",
  "Podcast",
  "Weather",
  "Health",
  "Music",
  "Corporate",
  "Events",
  "Social"
]);
const stylePresets = new Set<LiveGraphicStylePreset>(["broadcast", "editorial", "glass", "minimal", "sport"]);
const aspectRatios = new Set<LiveGraphicAspectRatio>(["16:9", "9:16", "4:5", "1:1"]);
const photoFilters = new Set<LiveGraphicPhotoFilter>(["none", "cinematic", "warm", "editorial-bw", "vivid", "moody"]);
const moods = new Set<LiveGraphicMood>(["editorial-light", "dark-cinema", "broadcast-overlay", "photo-poster"]);
const textEffects = new Set<DrixTextEffect>(["none", "lift", "shadow", "hollow", "splice", "echo", "glitch", "neon", "gold-foil", "chrome", "sunset-gradient", "pill"]);
const surfaceTextures = new Set<SurfaceTextureKind>(["none", "film-grain", "linen-paper", "halftone-dots", "brushed-metal", "marble-veins", "diagonal-grid", "dot-matrix", "scanlines", "vignette-heavy", "sun-flare", "watercolor-wash"]);
const archetypes = new Set<LiveGraphicArchetype>([
  "broadcast-desk",
  "editorial-magazine",
  "sports-espn",
  "sports-versus",
  "worship-cinematic",
  "worship-lyrics",
  "podcast-studio",
  "podcast-dual-frame",
  "countdown-orbital",
  "social-editorial",
  "social-quote",
  "qa-spotlight",
  "schedule-agenda",
  "youtube-impact",
  "split-editorial",
  "arch-poster",
  "podcast-cover",
  "swiss-poster",
  "story-spotlight",
  "movie-poster",
  "magazine-cover",
  "polaroid-collage",
  "duotone-bold",
  "minimal-border-card",
  "diagonal-split",
  "kinetic-typography",
  "glass-bento",
  "ribbon-banner",
  "circle-spotlight",
  "film-strip",
  "event-ticket",
  "event-editorial-gala",
  "event-festival-lineup",
  "event-marquee-countdown",
  "video-intro",
  "video-outro",
  "presentation-slide"
]);
const motionPresets = new Set<LiveGraphicMotionPreset>([
  "none",
  "stage-beams",
  "golden-bokeh",
  "cinema-pan",
  "neon-grid",
  "liquid-aurora",
  "ember-sparks",
  "film-flicker",
  "confetti-drift",
  "pulse-rings"
]);

function isSafeVideoSrc(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.length <= 2_000 &&
    (/^blob:/i.test(value) || /^\/templates\/videos\/[a-z0-9-]+\.(mp4|webm)$/i.test(value))
  );
}
const layerKinds = new Set<LiveGraphicCustomLayerKind>(["text", "image", "pill", "rect", "circle", "accent-bar", "divider", "live-badge"]);
const layerAligns = new Set<"left" | "center" | "right">(["left", "center", "right"]);
const imageShapes = new Set(["rect", "rounded", "circle", "arch"]);
const hex = /^#[0-9a-f]{6}$/i;

function isSafeImageSrc(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.length <= 1_800_000 &&
    (/^data:image\/(png|jpeg|webp);base64,/i.test(value) ||
      /^https:\/\//i.test(value) ||
      /^\/templates\/photos\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(value))
  );
}

function isValidCustomLayer(value: unknown): value is LiveGraphicCustomLayer {
  if (!value || typeof value !== "object") return false;
  const layer = value as Record<string, unknown>;
  if (typeof layer.id !== "string" || !layer.id || layer.id.length > 80) return false;
  if (!layerKinds.has(layer.kind as LiveGraphicCustomLayerKind)) return false;
  if (typeof layer.name !== "string" || layer.name.length > 80) return false;
  if (typeof layer.x !== "number" || !Number.isFinite(layer.x) || layer.x < -400 || layer.x > 2320) return false;
  if (typeof layer.y !== "number" || !Number.isFinite(layer.y) || layer.y < -400 || layer.y > 2320) return false;
  if (typeof layer.width !== "number" || !Number.isFinite(layer.width) || layer.width < 4 || layer.width > 1920) return false;
  if (typeof layer.height !== "number" || !Number.isFinite(layer.height) || layer.height < 2 || layer.height > 1920) return false;
  if (typeof layer.text !== "string" || layer.text.length > 260) return false;
  if (typeof layer.fontSize !== "number" || !Number.isFinite(layer.fontSize) || layer.fontSize < 10 || layer.fontSize > 260) return false;
  if (typeof layer.fontWeight !== "number" || !Number.isFinite(layer.fontWeight) || layer.fontWeight < 300 || layer.fontWeight > 900) return false;
  if (typeof layer.fontFamily !== "undefined" && (typeof layer.fontFamily !== "string" || layer.fontFamily.length > 120)) return false;
  if (typeof layer.color !== "string" || !hex.test(layer.color)) return false;
  if (typeof layer.background !== "string" || !hex.test(layer.background)) return false;
  if (typeof layer.strokeColor !== "undefined" && (typeof layer.strokeColor !== "string" || !hex.test(layer.strokeColor))) return false;
  if (typeof layer.strokeWidth !== "undefined" && (typeof layer.strokeWidth !== "number" || layer.strokeWidth < 0 || layer.strokeWidth > 24)) return false;
  if (typeof layer.shadow !== "undefined" && typeof layer.shadow !== "boolean") return false;
  if (typeof layer.uppercase !== "undefined" && typeof layer.uppercase !== "boolean") return false;
  if (typeof layer.imageSrc !== "undefined" && !isSafeImageSrc(layer.imageSrc)) return false;
  if (typeof layer.imageShape !== "undefined" && !imageShapes.has(layer.imageShape as string)) return false;
  if (typeof layer.opacity !== "number" || !Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 100) return false;
  if (typeof layer.borderRadius !== "number" || !Number.isFinite(layer.borderRadius) || layer.borderRadius < 0 || layer.borderRadius > 999) return false;
  if (!layerAligns.has(layer.align as "left" | "center" | "right")) return false;
  if (typeof layer.visible !== "boolean") return false;
  if (typeof layer.locked !== "undefined" && typeof layer.locked !== "boolean") return false;
  return true;
}

export function validateLiveGraphicTemplate(value: unknown): value is LiveGraphicTemplate {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const strings = ["id", "name", "eyebrow", "title", "subtitle", "brandLabel", "accent", "background", "foreground", "muted"];
  if (item.schemaVersion !== 1 || strings.some(key => typeof item[key] !== "string")) return false;
  if (!variants.has(item.variant as LiveGraphicVariant) || !categories.has(item.category as LiveGraphicCategory)) return false;
  if (!animations.has(item.animation as LiveGraphicAnimation)) return false;
  if (![item.accent, item.background, item.foreground, item.muted].every(color => typeof color === "string" && hex.test(color))) return false;
  if (typeof item.accentSecondary !== "undefined" && (typeof item.accentSecondary !== "string" || !hex.test(item.accentSecondary))) return false;
  if (typeof item.mood !== "undefined" && !moods.has(item.mood as LiveGraphicMood)) return false;
  if (typeof item.showLogo !== "boolean" || typeof item.showEyebrow !== "boolean" || typeof item.showSubtitle !== "boolean" || typeof item.showTicker !== "boolean") return false;
  if (typeof item.tickerText !== "string" || item.tickerText.length > 260) return false;
  if (typeof item.titleScale !== "number" || item.titleScale < 50 || item.titleScale > 150) return false;
  if (typeof item.titleY !== "number" || item.titleY < 250 || item.titleY > 1500) return false;
  if (typeof item.animationDurationMs !== "number" || item.animationDurationMs < 150 || item.animationDurationMs > 5000) return false;
  if (typeof item.fontFamily !== "undefined" && (typeof item.fontFamily !== "string" || item.fontFamily.length > 120)) return false;
  if (typeof item.bodyFontFamily !== "undefined" && (typeof item.bodyFontFamily !== "string" || item.bodyFontFamily.length > 120)) return false;
  if (typeof item.textEffect !== "undefined" && !textEffects.has(item.textEffect as DrixTextEffect)) return false;
  if (typeof item.surfaceTexture !== "undefined" && !surfaceTextures.has(item.surfaceTexture as SurfaceTextureKind)) return false;
  if (typeof item.surfaceTextureOpacity !== "undefined" && (typeof item.surfaceTextureOpacity !== "number" || item.surfaceTextureOpacity < 0 || item.surfaceTextureOpacity > 100)) return false;
  if (typeof item.logoDataUrl !== "undefined" && (!isSafeImageSrc(item.logoDataUrl) || (item.logoDataUrl as string).length > 950_000)) return false;
  if (typeof item.backgroundImageDataUrl !== "undefined" && !isSafeImageSrc(item.backgroundImageDataUrl)) return false;
  if (typeof item.featureImageDataUrl !== "undefined" && !isSafeImageSrc(item.featureImageDataUrl)) return false;
  if (typeof item.backgroundVideoUrl !== "undefined" && !isSafeVideoSrc(item.backgroundVideoUrl)) return false;
  if (typeof item.motionPreset !== "undefined" && !motionPresets.has(item.motionPreset as LiveGraphicMotionPreset)) return false;
  if (typeof item.backgroundScrimOpacity !== "undefined" && (typeof item.backgroundScrimOpacity !== "number" || item.backgroundScrimOpacity < 0 || item.backgroundScrimOpacity > 95)) return false;
  if (typeof item.photoFilter !== "undefined" && !photoFilters.has(item.photoFilter as LiveGraphicPhotoFilter)) return false;
  if (typeof item.photoBrightness !== "undefined" && (typeof item.photoBrightness !== "number" || item.photoBrightness < 40 || item.photoBrightness > 160)) return false;
  if (typeof item.photoContrast !== "undefined" && (typeof item.photoContrast !== "number" || item.photoContrast < 40 || item.photoContrast > 160)) return false;
  if (typeof item.photoBlur !== "undefined" && (typeof item.photoBlur !== "number" || item.photoBlur < 0 || item.photoBlur > 24)) return false;
  if (typeof item.aspectRatio !== "undefined" && !aspectRatios.has(item.aspectRatio as LiveGraphicAspectRatio)) return false;
  if (typeof item.stylePreset !== "undefined" && !stylePresets.has(item.stylePreset as LiveGraphicStylePreset)) return false;
  if (typeof item.archetype !== "undefined" && !archetypes.has(item.archetype as LiveGraphicArchetype)) return false;
  if (typeof item.badgeText !== "undefined" && (typeof item.badgeText !== "string" || item.badgeText.length > 36)) return false;
  if (typeof item.liveCountdownEndMs !== "undefined" && (typeof item.liveCountdownEndMs !== "number" || !Number.isFinite(item.liveCountdownEndMs))) return false;
  if (typeof item.liveCountdownTotalSec !== "undefined" && (typeof item.liveCountdownTotalSec !== "number" || item.liveCountdownTotalSec < 5 || item.liveCountdownTotalSec > 86400)) return false;
  if (typeof item.homeTeam !== "undefined" && (typeof item.homeTeam !== "string" || item.homeTeam.length > 40)) return false;
  if (typeof item.awayTeam !== "undefined" && (typeof item.awayTeam !== "string" || item.awayTeam.length > 40)) return false;
  if (typeof item.homeScore !== "undefined" && (typeof item.homeScore !== "number" || !Number.isFinite(item.homeScore) || item.homeScore < 0 || item.homeScore > 999)) return false;
  if (typeof item.awayScore !== "undefined" && (typeof item.awayScore !== "number" || !Number.isFinite(item.awayScore) || item.awayScore < 0 || item.awayScore > 999)) return false;
  if (typeof item.matchClock !== "undefined" && (typeof item.matchClock !== "string" || item.matchClock.length > 32)) return false;
  if (typeof item.freeformMode !== "undefined" && typeof item.freeformMode !== "boolean") return false;
  if (typeof item.customLayers !== "undefined") {
    if (!Array.isArray(item.customLayers) || item.customLayers.length > 32) return false;
    if (!item.customLayers.every(isValidCustomLayer)) return false;
  }
  return true;
}

export function parseLiveGraphicTemplate(source: string): LiveGraphicTemplate {
  if (source.length > 1_200_000) throw new Error("Template package exceeds the 1.2 MB safety limit.");
  const parsed: unknown = JSON.parse(source);
  const candidate = parsed && typeof parsed === "object" && "template" in parsed
    ? (parsed as { template: unknown }).template
    : parsed;
  if (!validateLiveGraphicTemplate(candidate)) throw new Error("This is not a supported DRIX Studio graphics template package.");
  return candidate;
}

/** 100 Art-Directed DRIX Pro & DRIX Essential Graphics Live & Video Templates */
const CORE_36_TEMPLATES: LiveGraphicTemplate[] = [
  // ── FLAGSHIP SHOWCASE ROW (Diverse Light Luxury, Photo Cover, Worship, Sports, Podcast, YouTube) ──
  {
    schemaVersion: 1,
    id: "editorial-kinfolk-split",
    name: "Kinfolk Sunlit Editorial Launch",
    category: "Corporate",
    variant: "full-screen",
    archetype: "split-editorial",
    mood: "editorial-light",
    stylePreset: "editorial",
    badgeText: "NEW COLLECTION",
    eyebrow: "SPRING STUDIO JOURNAL · ISSUE 04",
    title: "Crafted for Modern Storytellers",
    subtitle: "Minimalist visual identity, warm acoustic spaces, and timeless broadcast production.",
    brandLabel: "ATELIER DRIX",
    accent: "#b85d3b",
    accentSecondary: "#6e7c68",
    background: "#f5f0e7",
    foreground: "#1b1815",
    muted: "#5f574e",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    featureImageDataUrl: "/templates/photos/editorial-ceramic.jpg",
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 700
  },
  {
    schemaVersion: 1,
    id: "podcast-guest-portrait-cover",
    name: "Executive Podcast Guest Cover (Portrait Frame)",
    category: "Podcast",
    variant: "podcast",
    archetype: "podcast-cover",
    mood: "photo-poster",
    stylePreset: "editorial",
    badgeText: "EPISODE 048",
    eyebrow: "THE CREATIVE LEADERSHIP PODCAST",
    title: "BUILDING MEDIA THAT LASTS",
    subtitle: "Featuring Marcus Ndlovu  ·  Executive Producer & Founder",
    brandLabel: "THE DRIX SHOW",
    accent: "#f59e0b",
    accentSecondary: "#ea580c",
    background: "#0f0d0c",
    foreground: "#fffaf2",
    muted: "#d7cbbd",
    fontFamily: "Syne, Inter, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/podcast-studio.jpg",
    featureImageDataUrl: "/templates/photos/speaker-portrait.jpg",
    backgroundScrimOpacity: 58,
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "NEW EPISODES EVERY THURSDAY ON YOUTUBE, SPOTIFY & APPLE PODCASTS",
    titleScale: 98,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 620
  },
  {
    schemaVersion: 1,
    id: "church-worship",
    name: "Sunday Worship Sanctuary Welcome",
    category: "Church",
    variant: "church",
    archetype: "worship-cinematic",
    mood: "photo-poster",
    stylePreset: "editorial",
    badgeText: "SUNDAY EXPERIENCE",
    eyebrow: "WELCOME HOME · LIVE WORSHIP",
    title: "GRACE & PRESENCE",
    subtitle: "09:00 & 11:00 Services  ·  In-Person & Livestream Worldwide",
    brandLabel: "GRACE CATHEDRAL",
    accent: "#e2be76",
    accentSecondary: "#9b7332",
    background: "#120f0b",
    foreground: "#fffaf0",
    muted: "#e2d6c3",
    fontFamily: "Cormorant Garamond, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/worship-sanctuary.jpg",
    backgroundScrimOpacity: 44,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "WELCOME TO SUNDAY WORSHIP · PRAYER ROOM OPEN · MIDWEEK ENCOUNTER WEDNESDAY 19:00",
    titleScale: 108,
    titleY: 520,
    animation: "fade",
    animationDurationMs: 900
  },
  {
    schemaVersion: 1,
    id: "sports-matchup-vs",
    name: "Champions Night Stadium Matchday Poster",
    category: "Sports",
    variant: "full-screen",
    archetype: "sports-versus",
    mood: "photo-poster",
    stylePreset: "sport",
    badgeText: "LIVE TONIGHT",
    eyebrow: "CHAMPIONSHIP FINAL · LIVE BROADCAST",
    title: "CITY UTD VS ROVERS",
    subtitle: "SATURDAY 20:00 CAT  ·  NATIONAL ARENA  ·  4K HDR FEED",
    brandLabel: "DRIX SPORTS",
    accent: "#ef4444",
    accentSecondary: "#2563eb",
    background: "#070b12",
    foreground: "#ffffff",
    muted: "#dce5f2",
    fontFamily: "Bebas Neue, Impact, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/stadium-lights.jpg",
    backgroundScrimOpacity: 48,
    photoFilter: "vivid",
    homeTeam: "CITY UNITED",
    awayTeam: "METRO ROVERS",
    homeScore: 0,
    awayScore: 0,
    matchClock: "KICKOFF 20:00",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 108,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 500
  },
  {
    schemaVersion: 1,
    id: "social-youtube-impact",
    name: "YouTube Cinema Filmmaker Cover",
    category: "Social",
    variant: "full-screen",
    archetype: "youtube-impact",
    mood: "photo-poster",
    stylePreset: "sport",
    badgeText: "4K STUDIO GUIDE",
    eyebrow: "COMPLETE WORKFLOW BREAKDOWN",
    title: "EDIT LIKE A PRO IN 10 MINS",
    subtitle: "Color Grading · Broadcast Vocals · Multi-Cam Switching",
    brandLabel: "DRIX CREATORS",
    accent: "#f59e0b",
    accentSecondary: "#ed1c2b",
    background: "#0a0b10",
    foreground: "#ffffff",
    muted: "#e2e6ed",
    fontFamily: "Bebas Neue, Impact, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/creator-cinema.jpg",
    backgroundScrimOpacity: 28,
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 108,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 450
  },
  {
    schemaVersion: 1,
    id: "social-arch-terracotta-reel",
    name: "Sunlit Terracotta Vertical Story (9:16)",
    category: "Social",
    variant: "full-screen",
    archetype: "story-spotlight",
    aspectRatio: "9:16",
    mood: "editorial-light",
    stylePreset: "editorial",
    badgeText: "NEW DROP",
    eyebrow: "CREATIVE STUDIO · SEASON 04",
    title: "The Art of Quiet Luxury",
    subtitle: "Swipe up to explore our latest editorial film & sound design kit",
    brandLabel: "@ATELIERDRIX",
    accent: "#9c4727",
    accentSecondary: "#c98b5b",
    background: "#e7d4c0",
    foreground: "#231914",
    muted: "#584438",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/terracotta-arch.jpg",
    backgroundScrimOpacity: 16,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 104,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 560
  },

  // ── NEWS & BROADCAST (5) ────────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "news-prime",
    name: "Prime Breaking News Desk Lower-Third",
    category: "News",
    variant: "lower-third",
    archetype: "broadcast-desk",
    mood: "broadcast-overlay",
    stylePreset: "broadcast",
    badgeText: "BREAKING",
    eyebrow: "LIVE STUDIO REPORT · JOHANNESBURG",
    title: "Central Bank Announces Historic Rate Cut",
    subtitle: "Thabo Mokoena  ·  Chief Economics Correspondent",
    brandLabel: "DRIX NEWS 24",
    accent: "#ed1c2b",
    accentSecondary: "#2563eb",
    background: "#0b0f17",
    foreground: "#ffffff",
    muted: "#c2ccd9",
    fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    bodyFontFamily: "Inter, system-ui, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "BREAKING: MARKETS RALLY ON RATE DECISION  ·  LIVE PRESS BRIEFING AT 14:00 CAT  ·  FULL ANALYSIS ON DRIX NEWS 24",
    titleScale: 102,
    titleY: 755,
    animation: "slide-left",
    animationDurationMs: 520
  },
  {
    schemaVersion: 1,
    id: "news-markets-desk",
    name: "Global Markets & Financial Desk",
    category: "News",
    variant: "lower-third",
    archetype: "broadcast-desk",
    mood: "broadcast-overlay",
    stylePreset: "editorial",
    badgeText: "MARKETS",
    eyebrow: "WALL STREET & JSE CLOSING BELL",
    title: "Tech Index Surges 2.4% on AI Demand",
    subtitle: "Nomsa Dlamini  ·  Markets Desk Live",
    brandLabel: "DRIX FINANCE",
    accent: "#2563eb",
    accentSecondary: "#10b981",
    background: "#07101f",
    foreground: "#f8fafc",
    muted: "#9bb3d1",
    fontFamily: "Space Grotesk, Inter, sans-serif",
    bodyFontFamily: "Inter, system-ui, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "NASDAQ +2.41% ▲  ·  S&P 500 +1.18% ▲  ·  JSE TOP 40 +0.92% ▲  ·  GOLD $2,540 ▲  ·  USD/ZAR 17.64",
    titleScale: 96,
    titleY: 755,
    animation: "slide-up",
    animationDurationMs: 560
  },
  {
    schemaVersion: 1,
    id: "news-special-report",
    name: "Swiss Special Report Opener",
    category: "News",
    variant: "full-screen",
    archetype: "swiss-poster",
    mood: "dark-cinema",
    stylePreset: "broadcast",
    badgeText: "SPECIAL REPORT",
    eyebrow: "DEVELOPING STORY · LIVE NETWORK COVERAGE",
    title: "ELECTION NIGHT LIVE",
    subtitle: "Real-time results, regional projections & studio panel analysis",
    brandLabel: "DRIX NETWORK",
    accent: "#dc2626",
    accentSecondary: "#2563eb",
    background: "#0b0d14",
    foreground: "#ffffff",
    muted: "#c6ceda",
    fontFamily: "Bebas Neue, Impact, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    featureImageDataUrl: "/templates/photos/speaker-portrait.jpg",
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "POLLS CLOSING ACROSS KEY PROVINCES  ·  LIVE RESULTS DESK STANDING BY  ·  DRIX NETWORK COVERAGE",
    titleScale: 108,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "news-field-reporter",
    name: "Live Field Correspondent Tag",
    category: "News",
    variant: "lower-third",
    archetype: "broadcast-desk",
    mood: "broadcast-overlay",
    stylePreset: "minimal",
    badgeText: "LIVE VIA SAT",
    eyebrow: "CAPE TOWN PARLIAMENT · ON LOCATION",
    title: "Sipho Khumalo",
    subtitle: "Senior Political Correspondent · Live Reaction",
    brandLabel: "DRIX LIVE",
    accent: "#0ea5e9",
    accentSecondary: "#38bdf8",
    background: "#0a111a",
    foreground: "#ffffff",
    muted: "#adc3d9",
    fontFamily: "Montserrat, Inter, sans-serif",
    bodyFontFamily: "Inter, system-ui, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 765,
    animation: "slide-left",
    animationDurationMs: 480
  },
  {
    schemaVersion: 1,
    id: "news-rundown-slate",
    name: "Evening News Headlines Rundown",
    category: "News",
    variant: "full-screen",
    archetype: "schedule-agenda",
    mood: "dark-cinema",
    stylePreset: "broadcast",
    badgeText: "TONIGHT AT 19:00",
    eyebrow: "DRIX EVENING EDITION · TOP STORIES",
    title: "TONIGHT'S HEADLINES",
    subtitle: "19:00|National Infrastructure Summit|19:15|Tech Innovation Report|19:30|Premier League Highlights",
    brandLabel: "DRIX NEWS",
    accent: "#ed1c2b",
    accentSecondary: "#2563eb",
    background: "#0b0e15",
    foreground: "#ffffff",
    muted: "#b5bfd0",
    fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    bodyFontFamily: "Inter, system-ui, sans-serif",
    backgroundImageDataUrl: "/templates/photos/creator-cinema.jpg",
    backgroundScrimOpacity: 74,
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "COMING UP ON THE EVENING EDITION  ·  SEND YOUR REPORTS TO NEWS@DRIXSTUDIO.COM",
    titleScale: 100,
    titleY: 420,
    animation: "fade",
    animationDurationMs: 650
  },

  // ── CHURCH & MINISTRY (5 more) ──────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "church-arch-sunday-flyer",
    name: "Sunday Gathering Travertine Arch Poster (4:5)",
    category: "Church",
    variant: "church",
    archetype: "arch-poster",
    aspectRatio: "4:5",
    mood: "editorial-light",
    stylePreset: "editorial",
    badgeText: "THIS SUNDAY · 09:00",
    eyebrow: "NEW SERMON SERIES",
    title: "Walk in the Light",
    subtitle: "Grace Cathedral Sanctuary  ·  Live Worship & Teaching",
    brandLabel: "GRACE CHURCH",
    accent: "#9b6d38",
    accentSecondary: "#6f5d47",
    background: "#f4efe6",
    foreground: "#1d1813",
    muted: "#62574a",
    fontFamily: "Cormorant Garamond, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/luxury-travertine.jpg",
    featureImageDataUrl: "/templates/photos/worship-sanctuary.jpg",
    backgroundScrimOpacity: 14,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 106,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 800
  },
  {
    schemaVersion: 1,
    id: "church-lyrics-pro",
    name: "Live Worship Lyrics Plate (ProPresenter Style)",
    category: "Church",
    variant: "lower-third",
    archetype: "worship-lyrics",
    mood: "broadcast-overlay",
    stylePreset: "minimal",
    badgeText: "WORSHIP",
    eyebrow: "GREAT ARE YOU LORD · BRIDGE",
    title: "It's Your breath in our lungs",
    subtitle: "So we pour out our praise, we pour out our praise",
    brandLabel: "WORSHIP LIVE",
    accent: "#e2be76",
    accentSecondary: "#ffffff",
    background: "#090a0f",
    foreground: "#ffffff",
    muted: "#e2dccf",
    fontFamily: "Montserrat, Inter, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    showLogo: false,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 820,
    animation: "fade",
    animationDurationMs: 420
  },
  {
    schemaVersion: 1,
    id: "church-scripture",
    name: "Sunlit Travertine Scripture Verse Card",
    category: "Church",
    variant: "full-screen",
    archetype: "social-quote",
    mood: "editorial-light",
    stylePreset: "editorial",
    badgeText: "PSALM 23:1–3",
    eyebrow: "SUNDAY SCRIPTURE MEDITATION",
    title: "The Lord is my shepherd; I lack nothing. He refreshes my soul.",
    subtitle: "PSALM 23:1–3  ·  GRACE CATHEDRAL",
    brandLabel: "SUNDAY MESSAGE",
    accent: "#9b6d38",
    accentSecondary: "#6e7c68",
    background: "#f5f0e7",
    foreground: "#1e1915",
    muted: "#5f564c",
    fontFamily: "Cormorant Garamond, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/luxury-travertine.jpg",
    backgroundScrimOpacity: 16,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 102,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 850
  },
  {
    schemaVersion: 1,
    id: "church-pastor-lower",
    name: "Pastor & Speaker Gold Nameplate",
    category: "Church",
    variant: "lower-third",
    archetype: "podcast-studio",
    mood: "broadcast-overlay",
    stylePreset: "glass",
    badgeText: "SERMON",
    eyebrow: "SENIOR PASTOR · SUNDAY TEACHING",
    title: "Pastor David Ndlovu",
    subtitle: "Series: Unshakeable Faith — Part 4",
    brandLabel: "NEW LIFE CHURCH",
    accent: "#dfb970",
    accentSecondary: "#926e2d",
    background: "#101116",
    foreground: "#fffdf7",
    muted: "#cec5b4",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 98,
    titleY: 760,
    animation: "slide-up",
    animationDurationMs: 650
  },
  {
    schemaVersion: 1,
    id: "church-order-service",
    name: "Sunday Service Order & Announcements",
    category: "Church",
    variant: "full-screen",
    archetype: "schedule-agenda",
    mood: "photo-poster",
    stylePreset: "editorial",
    badgeText: "THIS WEEK",
    eyebrow: "CHURCH LIFE & UPCOMING GATHERINGS",
    title: "WEEKLY SCHEDULE",
    subtitle: "SUN 09:00|Family Worship & Kids Church|WED 19:00|Prayer & Bible Study Night|FRI 18:30|Youth Encounter Live",
    brandLabel: "GRACE FELLOWSHIP",
    accent: "#e2be76",
    accentSecondary: "#34d399",
    background: "#0f1117",
    foreground: "#fffaf0",
    muted: "#cfc7b7",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/worship-sanctuary.jpg",
    backgroundScrimOpacity: 66,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 96,
    titleY: 420,
    animation: "fade",
    animationDurationMs: 700
  },

  // ── SPORTS & ESPORTS (5) ────────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "sports-live",
    name: "Premier Football Pro Scorebug",
    category: "Sports",
    variant: "scoreboard",
    archetype: "sports-espn",
    mood: "broadcast-overlay",
    stylePreset: "sport",
    badgeText: "LIVE",
    eyebrow: "PREMIER DIVISION · MATCHDAY 24",
    title: "CITY UTD  2 — 1  ROVERS",
    subtitle: "2ND HALF · STADIUM ARENA",
    brandLabel: "DRIX SPORTS",
    accent: "#10b981",
    accentSecondary: "#2563eb",
    background: "#09111a",
    foreground: "#ffffff",
    muted: "#bfd0df",
    fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    homeTeam: "CITY UTD",
    awayTeam: "ROVERS",
    homeScore: 2,
    awayScore: 1,
    matchClock: "72:18",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "FULL-TIME: ATHLETIC 3-0 METRO  ·  UP NEXT: DERBY CLASH AT 20:00",
    titleScale: 100,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 420
  },
  {
    schemaVersion: 1,
    id: "sports-basketball-finals-poster",
    name: "Hardwood Basketball Finals Hype Poster",
    category: "Sports",
    variant: "full-screen",
    archetype: "movie-poster",
    mood: "photo-poster",
    stylePreset: "sport",
    badgeText: "GAME 7 TONIGHT",
    eyebrow: "CHAMPIONSHIP FINALS · LIVE ON DRIX ARENA",
    title: "CROWN THE CHAMPION",
    subtitle: "LIONS VS TITANS  ·  TIP-OFF 20:30 CAT  ·  COURTSIDE 4K",
    brandLabel: "HOOPS LIVE",
    accent: "#f97316",
    accentSecondary: "#f59e0b",
    background: "#120c0a",
    foreground: "#ffffff",
    muted: "#ebd8c8",
    fontFamily: "Bebas Neue, Impact, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/arena-basketball.jpg",
    backgroundScrimOpacity: 36,
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 112,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 480
  },
  {
    schemaVersion: 1,
    id: "sports-basketball-bug",
    name: "Arena Basketball Live Scoreboard",
    category: "Sports",
    variant: "scoreboard",
    archetype: "sports-espn",
    mood: "broadcast-overlay",
    stylePreset: "sport",
    badgeText: "Q4 · BONUS",
    eyebrow: "CHAMPIONSHIP FINALS · GAME 5",
    title: "LIONS  98 — 95  TITANS",
    subtitle: "4TH QUARTER · SHOT CLOCK 14",
    brandLabel: "HOOPS LIVE",
    accent: "#f97316",
    accentSecondary: "#6366f1",
    background: "#120c0a",
    foreground: "#ffffff",
    muted: "#dfd0c2",
    fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    homeTeam: "LIONS",
    awayTeam: "TITANS",
    homeScore: 98,
    awayScore: 95,
    matchClock: "Q4 · 02:14",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "LEADERS: M. KING 31 PTS · J. COLE 14 AST · NEXT TIMEOUT IN 60 SECONDS",
    titleScale: 100,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 400
  },
  {
    schemaVersion: 1,
    id: "sports-player-stat",
    name: "Player Stat & MVP Spotlight Bar",
    category: "Sports",
    variant: "lower-third",
    archetype: "broadcast-desk",
    mood: "broadcast-overlay",
    stylePreset: "sport",
    badgeText: "MAN OF THE MATCH",
    eyebrow: "FORWARD · #10 · CITY UNITED",
    title: "Kabelo Sithole",
    subtitle: "2 Goals  ·  1 Assist  ·  94% Pass Accuracy  ·  11.4 km Covered",
    brandLabel: "DRIX SPORTS",
    accent: "#22c55e",
    accentSecondary: "#0ea5e9",
    background: "#08140f",
    foreground: "#ffffff",
    muted: "#b8d7c5",
    fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 104,
    titleY: 755,
    animation: "slide-left",
    animationDurationMs: 440
  },
  {
    schemaVersion: 1,
    id: "sports-esports-match",
    name: "Esports Pro Arena Match Bar",
    category: "Sports",
    variant: "scoreboard",
    archetype: "sports-espn",
    mood: "broadcast-overlay",
    stylePreset: "sport",
    badgeText: "BO5 · MAP 3",
    eyebrow: "PRO SERIES GRAND FINALS",
    title: "NOVA  2 — 1  APEX",
    subtitle: "ROUND 19 · LIVE ARENA FEED",
    brandLabel: "DRIX ESPORTS",
    accent: "#c91522",
    accentSecondary: "#06b6d4",
    background: "#0c0916",
    foreground: "#ffffff",
    muted: "#d2c7e3",
    fontFamily: "Space Grotesk, Inter, sans-serif",
    homeTeam: "NOVA",
    awayTeam: "APEX",
    homeScore: 2,
    awayScore: 1,
    matchClock: "MAP 3 · 1:42",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 420
  },

  // ── PODCAST & TALK SHOWS (5 more) ───────────────────────────────────────
  {
    schemaVersion: 1,
    id: "podcast-guest",
    name: "Podcast Guest Glass Card + Live EQ",
    category: "Podcast",
    variant: "podcast",
    archetype: "podcast-studio",
    mood: "broadcast-overlay",
    stylePreset: "glass",
    badgeText: "EP. 048",
    eyebrow: "THE CREATOR CONVERSATION",
    title: "Alex Morgan",
    subtitle: "Founder & Executive Producer  ·  @alexmorgan",
    brandLabel: "THE DRIX PODCAST",
    accent: "#ff6b4a",
    accentSecondary: "#f59e0b",
    background: "#131017",
    foreground: "#ffffff",
    muted: "#d5c8c2",
    fontFamily: "Syne, Inter, sans-serif",
    featureImageDataUrl: "/templates/photos/speaker-portrait.jpg",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "SUBSCRIBE ON YOUTUBE & SPOTIFY · DROP YOUR QUESTIONS IN LIVE CHAT",
    titleScale: 100,
    titleY: 750,
    animation: "slide-up",
    animationDurationMs: 580
  },
  {
    schemaVersion: 1,
    id: "podcast-dual-cam-frame",
    name: "Dual-Camera Podcast Frame (Alpha Cam Windows)",
    category: "Podcast",
    variant: "podcast",
    archetype: "podcast-dual-frame",
    mood: "broadcast-overlay",
    stylePreset: "glass",
    badgeText: "LIVE STUDIO",
    eyebrow: "HOST CAM  |  GUEST CAM",
    title: "THE DRIX SHOW · EPISODE 48",
    subtitle: "How Top Creators Build Media Empires",
    brandLabel: "DRIX PODCAST",
    accent: "#ed1c2b",
    accentSecondary: "#3b82f6",
    background: "#0d1017",
    foreground: "#ffffff",
    muted: "#b9c3d4",
    fontFamily: "Montserrat, Inter, sans-serif",
    homeTeam: "HOST · LISA",
    awayTeam: "GUEST · ALEX",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 96,
    titleY: 840,
    animation: "fade",
    animationDurationMs: 600
  },
  {
    schemaVersion: 1,
    id: "podcast-qa-banner",
    name: "Audience Q&A Live Question Spotlight",
    category: "Podcast",
    variant: "lower-third",
    archetype: "qa-spotlight",
    mood: "broadcast-overlay",
    stylePreset: "glass",
    badgeText: "VIEWER Q&A",
    eyebrow: "@LERATO_MEDIA · YOUTUBE LIVE CHAT",
    title: "What microphone chain do you use for warm broadcast vocals?",
    subtitle: "Ask live with #DRIXPodcast · Answered in Studio A",
    brandLabel: "LIVE Q&A",
    accent: "#38bdf8",
    accentSecondary: "#818cf8",
    background: "#0b121d",
    foreground: "#ffffff",
    muted: "#bdd4e6",
    fontFamily: "Montserrat, Inter, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 92,
    titleY: 740,
    animation: "slide-up",
    animationDurationMs: 520
  },
  {
    schemaVersion: 1,
    id: "podcast-chapter-slate",
    name: "Walnut Studio Podcast Chapter Slate",
    category: "Podcast",
    variant: "full-screen",
    archetype: "editorial-magazine",
    mood: "photo-poster",
    stylePreset: "editorial",
    badgeText: "CHAPTER 02",
    eyebrow: "THE DRIX SHOW  ·  SEASON 4",
    title: "BUILDING INDEPENDENT MEDIA",
    subtitle: "Multi-cam lighting, vocal mastering & growing an audience that cares",
    brandLabel: "DRIX PODCAST",
    accent: "#f59e0b",
    accentSecondary: "#ef4444",
    background: "#120f0c",
    foreground: "#ffffff",
    muted: "#ddd0be",
    fontFamily: "Syne, Inter, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/podcast-studio.jpg",
    backgroundScrimOpacity: 36,
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 92,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 700
  },
  {
    schemaVersion: 1,
    id: "podcast-square-cover",
    name: "Square Podcast Episode Cover (1:1 Spotify)",
    category: "Podcast",
    variant: "podcast",
    archetype: "podcast-cover",
    aspectRatio: "1:1",
    mood: "photo-poster",
    stylePreset: "editorial",
    badgeText: "NEW EPISODE",
    eyebrow: "SEASON 4 · EPISODE 48",
    title: "THE ART OF SOUND",
    subtitle: "Marcus Ndlovu  ·  DRIX Originals",
    brandLabel: "DRIX PODCAST",
    accent: "#f97316",
    accentSecondary: "#fbbf24",
    background: "#110e0d",
    foreground: "#ffffff",
    muted: "#dfd2c7",
    fontFamily: "Bebas Neue, Impact, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/podcast-studio.jpg",
    featureImageDataUrl: "/templates/photos/speaker-portrait.jpg",
    backgroundScrimOpacity: 52,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 106,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 650
  },

  // ── CORPORATE & KEYNOTES (4 more) ───────────────────────────────────────
  {
    schemaVersion: 1,
    id: "corporate-swiss-summit",
    name: "Swiss Paper & Cobalt Executive Summit",
    category: "Corporate",
    variant: "full-screen",
    archetype: "swiss-poster",
    mood: "editorial-light",
    stylePreset: "minimal",
    badgeText: "KEYNOTE 2026",
    eyebrow: "ANNUAL DESIGN & ENGINEERING SUMMIT",
    title: "DESIGNING WHAT'S NEXT",
    subtitle: "Product Craft · Global Infrastructure · Creative Freedom",
    brandLabel: "DRIX SUMMIT",
    accent: "#1d4ed8",
    accentSecondary: "#e11d48",
    background: "#f4f5f7",
    foreground: "#0e1320",
    muted: "#4b5563",
    fontFamily: "Space Grotesk, Inter, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    featureImageDataUrl: "/templates/photos/creator-cinema.jpg",
    photoFilter: "editorial-bw",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 700
  },
  {
    schemaVersion: 1,
    id: "corporate-agenda-board",
    name: "Conference 3-Slot Live Agenda Board",
    category: "Corporate",
    variant: "full-screen",
    archetype: "schedule-agenda",
    mood: "editorial-light",
    stylePreset: "minimal",
    badgeText: "LIVE AGENDA",
    eyebrow: "MAIN AUDITORIUM · DAY ONE",
    title: "TODAY'S SESSIONS",
    subtitle: "09:30|Opening Keynote & Live Demo|11:00|Engineering Panel Q&A|13:30|Creator Studio Showcase",
    brandLabel: "DRIX SUMMIT",
    accent: "#1d4ed8",
    accentSecondary: "#0f766e",
    background: "#f5f3ee",
    foreground: "#12151d",
    muted: "#545d6d",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/luxury-travertine.jpg",
    backgroundScrimOpacity: 24,
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 96,
    titleY: 420,
    animation: "slide-up",
    animationDurationMs: 650
  },
  {
    schemaVersion: 1,
    id: "corporate-speaker-lower",
    name: "Executive Speaker Nameplate Lower-Third",
    category: "Corporate",
    variant: "lower-third",
    archetype: "podcast-studio",
    mood: "broadcast-overlay",
    stylePreset: "minimal",
    badgeText: "KEYNOTE",
    eyebrow: "CHIEF PRODUCT OFFICER",
    title: "Naledi Khumalo",
    subtitle: "Q4 Architecture Roadmap & Live Studio Preview",
    brandLabel: "TOWN HALL LIVE",
    accent: "#3b82f6",
    accentSecondary: "#06b6d4",
    background: "#0c121e",
    foreground: "#f8fafc",
    muted: "#aebed4",
    fontFamily: "Montserrat, Inter, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 98,
    titleY: 755,
    animation: "slide-left",
    animationDurationMs: 520
  },
  {
    schemaVersion: 1,
    id: "corporate-cta-bar",
    name: "Product Launch & Offer Callout Bar",
    category: "Corporate",
    variant: "lower-third",
    archetype: "broadcast-desk",
    mood: "broadcast-overlay",
    stylePreset: "broadcast",
    badgeText: "LAUNCHING NOW",
    eyebrow: "AVAILABLE TODAY · DRIXSTUDIO.COM",
    title: "DRIX STUDIO Desktop Pro",
    subtitle: "Download for Windows · Full Video, DAW Audio & Live Suite",
    brandLabel: "DRIX STUDIO",
    accent: "#ed1c2b",
    accentSecondary: "#f97316",
    background: "#0f1014",
    foreground: "#ffffff",
    muted: "#c6cbd4",
    fontFamily: "Space Grotesk, Inter, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "DOWNLOAD AT DRIXSTUDIO.COM  ·  NON-LINEAR VIDEO EDITOR  ·  MULTITRACK DAW  ·  LIVE MULTICAM BROADCAST",
    titleScale: 96,
    titleY: 755,
    animation: "slide-up",
    animationDurationMs: 540
  },

  // ── EVENTS & MUSIC (5) ──────────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "event-festival-poster",
    name: "Live Music Festival Main Stage Poster",
    category: "Events",
    variant: "full-screen",
    archetype: "movie-poster",
    mood: "photo-poster",
    stylePreset: "sport",
    badgeText: "LIVE STREAM",
    eyebrow: "CAPE TOWN ARENA · MAIN STAGE",
    title: "MIDNIGHT SOUND FESTIVAL",
    subtitle: "12 ARTISTS  ·  4K DOLBY AUDIO  ·  SATURDAY 19:00 CAT",
    brandLabel: "FESTIVAL LIVE",
    accent: "#f43f5e",
    accentSecondary: "#f59e0b",
    background: "#0b0710",
    foreground: "#ffffff",
    muted: "#e2d4e6",
    fontFamily: "Bebas Neue, Impact, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/concert-stage.jpg",
    backgroundScrimOpacity: 34,
    photoFilter: "vivid",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 112,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "event-countdown",
    name: "Orbital Ring Concert Countdown",
    category: "Events",
    variant: "countdown",
    archetype: "countdown-orbital",
    mood: "photo-poster",
    stylePreset: "broadcast",
    badgeText: "STARTING SOON",
    eyebrow: "WE GO LIVE IN",
    title: "05:00",
    subtitle: "Grab your headphones · 48 kHz live broadcast begins shortly",
    brandLabel: "DRIX LIVE",
    accent: "#f43f5e",
    accentSecondary: "#f59e0b",
    background: "#0a0c10",
    foreground: "#ffffff",
    muted: "#d2d7e0",
    fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    backgroundImageDataUrl: "/templates/photos/concert-stage.jpg",
    backgroundScrimOpacity: 62,
    liveCountdownTotalSec: 300,
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "WELCOME TO THE LIVESTREAM  ·  SAY HELLO IN CHAT  ·  STREAM STARTING IN MOMENTS",
    titleScale: 100,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 620
  },
  {
    schemaVersion: 1,
    id: "event-ivory-gala",
    name: "Awards & Gala Luxury Travertine Slate",
    category: "Events",
    variant: "full-screen",
    archetype: "arch-poster",
    mood: "editorial-light",
    stylePreset: "editorial",
    badgeText: "AWARDS 2026",
    eyebrow: "ANNUAL CREATIVE EXCELLENCE GALA",
    title: "Best Production Studio",
    subtitle: "Presented Live from Sandton Convention Hall  ·  Black Tie",
    brandLabel: "CREATIVE AWARDS",
    accent: "#9b6d38",
    accentSecondary: "#b91c1c",
    background: "#f4f0e8",
    foreground: "#191512",
    muted: "#5f554b",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/luxury-travertine.jpg",
    featureImageDataUrl: "/templates/photos/editorial-ceramic.jpg",
    backgroundScrimOpacity: 12,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 800
  },
  {
    schemaVersion: 1,
    id: "concert-title",
    name: "Festival Main Stage Artist Lower-Third",
    category: "Events",
    variant: "lower-third",
    archetype: "podcast-studio",
    mood: "broadcast-overlay",
    stylePreset: "sport",
    badgeText: "ON STAGE",
    eyebrow: "MAIN STAGE · LIVE PERFORMANCE",
    title: "THE MIDNIGHT COLLECTIVE",
    subtitle: "Cape Town Arena  ·  48 kHz Live Console Mix",
    brandLabel: "FESTIVAL LIVE",
    accent: "#c91522",
    accentSecondary: "#8b5cf6",
    background: "#140b18",
    foreground: "#ffffff",
    muted: "#e2c8dc",
    fontFamily: "Syne, Inter, sans-serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 755,
    animation: "slide-left",
    animationDurationMs: 480
  },
  {
    schemaVersion: 1,
    id: "event-closing-slate",
    name: "Cinematic Broadcast Ending & Replay Slate",
    category: "Events",
    variant: "church",
    archetype: "worship-cinematic",
    mood: "dark-cinema",
    stylePreset: "minimal",
    badgeText: "THANK YOU",
    eyebrow: "END OF BROADCAST",
    title: "SEE YOU NEXT TIME",
    subtitle: "Full 4K replay available now · Follow @drixstudio",
    brandLabel: "DRIX STUDIO",
    accent: "#e2be76",
    accentSecondary: "#ed1c2b",
    background: "#0a0c10",
    foreground: "#ffffff",
    muted: "#c9cfd9",
    fontFamily: "Cormorant Garamond, Georgia, serif",
    backgroundImageDataUrl: "/templates/photos/concert-stage.jpg",
    backgroundScrimOpacity: 62,
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 104,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 850
  },

  // ── SOCIAL & CREATORS (6 more — 16:9, 9:16, 4:5, 1:1!) ─────────────────
  {
    schemaVersion: 1,
    id: "social-45-portrait-creator",
    name: "Instagram 4:5 Creator Portrait Feature",
    category: "Social",
    variant: "full-screen",
    archetype: "story-spotlight",
    aspectRatio: "4:5",
    mood: "photo-poster",
    stylePreset: "editorial",
    badgeText: "CREATOR SERIES",
    eyebrow: "BEHIND THE MICROPHONE · EP 12",
    title: "Sound That Commands Attention",
    subtitle: "How modern creators turn home studios into broadcast stages",
    brandLabel: "@DRIXSTUDIO",
    accent: "#f59e0b",
    accentSecondary: "#ea580c",
    background: "#0e1014",
    foreground: "#ffffff",
    muted: "#e2d9cd",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/speaker-portrait.jpg",
    backgroundScrimOpacity: 24,
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 104,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "social-vertical-reel-concert",
    name: "Vertical 9:16 Live Event Reel Promo",
    category: "Social",
    variant: "full-screen",
    archetype: "story-spotlight",
    aspectRatio: "9:16",
    mood: "photo-poster",
    stylePreset: "sport",
    badgeText: "LIVE REEL",
    eyebrow: "THIS FRIDAY · 20:00 CAT",
    title: "FEEL THE LIVE ENERGY",
    subtitle: "Tickets & 4K livestream passes available now · Link in bio",
    brandLabel: "DRIX LIVE",
    accent: "#f43f5e",
    accentSecondary: "#f59e0b",
    background: "#0c0a12",
    foreground: "#ffffff",
    muted: "#e5d7e3",
    fontFamily: "Bebas Neue, Impact, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/concert-stage.jpg",
    backgroundScrimOpacity: 26,
    photoFilter: "vivid",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 112,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 500
  },
  {
    schemaVersion: 1,
    id: "social-45-kinfolk-split",
    name: "Instagram 4:5 Minimalist Brand Split",
    category: "Social",
    variant: "full-screen",
    archetype: "split-editorial",
    aspectRatio: "4:5",
    mood: "editorial-light",
    stylePreset: "editorial",
    badgeText: "STUDIO NOTE",
    eyebrow: "DESIGN PRINCIPLES · 01",
    title: "Less Noise, More Presence",
    subtitle: "Intentional lighting, warm color grading, and honest sound design.",
    brandLabel: "DRIX JOURNAL",
    accent: "#b85d3b",
    accentSecondary: "#2d5a47",
    background: "#f5f0e7",
    foreground: "#1a1714",
    muted: "#5f564c",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    featureImageDataUrl: "/templates/photos/terracotta-arch.jpg",
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 650
  },
  {
    schemaVersion: 1,
    id: "social-square-quote",
    name: "Square 1:1 Travertine Editorial Quote",
    category: "Social",
    variant: "full-screen",
    archetype: "social-quote",
    aspectRatio: "1:1",
    mood: "editorial-light",
    stylePreset: "editorial",
    badgeText: "DAILY CRAFT",
    eyebrow: "STUDIO PHILOSOPHY",
    title: "Great sound makes good video feel unforgettable.",
    subtitle: "DRIX Audio Engineering Lab",
    brandLabel: "DRIX STUDIO",
    accent: "#9c4727",
    accentSecondary: "#6e7c68",
    background: "#f4efe6",
    foreground: "#1b1815",
    muted: "#5e564c",
    fontFamily: "Cormorant Garamond, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/luxury-travertine.jpg",
    backgroundScrimOpacity: 14,
    photoFilter: "warm",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 520,
    animation: "fade",
    animationDurationMs: 650
  },
  {
    schemaVersion: 1,
    id: "social-promo-card",
    name: "Widescreen Documentary Episode Promo",
    category: "Social",
    variant: "full-screen",
    archetype: "social-editorial",
    mood: "photo-poster",
    stylePreset: "glass",
    badgeText: "NEW RELEASE",
    eyebrow: "STREAMING NOW IN 4K HDR",
    title: "BEHIND THE STUDIO",
    subtitle: "Watch the full documentary episode · Available on YouTube & DRIX",
    brandLabel: "WATCH NOW",
    accent: "#2563eb",
    accentSecondary: "#06b6d4",
    background: "#090f1d",
    foreground: "#ffffff",
    muted: "#c6d6ec",
    fontFamily: "Syne, Inter, sans-serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    backgroundImageDataUrl: "/templates/photos/creator-cinema.jpg",
    backgroundScrimOpacity: 44,
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 98,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "social-916-podcast-clip",
    name: "Vertical 9:16 Podcast Clip Cover",
    category: "Social",
    variant: "podcast",
    archetype: "arch-poster",
    aspectRatio: "9:16",
    mood: "dark-cinema",
    stylePreset: "editorial",
    badgeText: "CLIP · EP. 48",
    eyebrow: "THE DRIX SHOW",
    title: "Why Quality Wins Every Time",
    subtitle: "Full episode streaming now on YouTube & Spotify",
    brandLabel: "@DRIXSHOW",
    accent: "#e2be76",
    accentSecondary: "#f97316",
    background: "#121012",
    foreground: "#fffaf2",
    muted: "#d2c7bc",
    fontFamily: "Playfair Display, Georgia, serif",
    bodyFontFamily: "Montserrat, Inter, sans-serif",
    featureImageDataUrl: "/templates/photos/speaker-portrait.jpg",
    photoFilter: "cinematic",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 102,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 520
  }
];

function inferTopicCategory(tpl: LiveGraphicTemplate): LiveGraphicCategory {
  if (tpl.id.startsWith("tp-")) return tpl.category;
  const text = `${tpl.id} ${tpl.name} ${tpl.title}`.toLowerCase();
  if (tpl.category === "Sports" && /stadium|etihad|wembley|bernabeu|camp-nou|fnb|old-trafford|anfield|allianz|san-siro|maracana|football|matchday|derby|premier|cup final|kickoff/.test(text)) {
    return "Football";
  }
  if (/news|breaking|markets|election|parliament|bulletin|briefing|press|correspondent|headline|investigative|debate/.test(text) && tpl.category === "News") {
    return "News";
  }
  if (/weather|eclipse|alps|matterhorn|storm|radar|snow|aurora/.test(text) && (tpl.category === "News" || tpl.category === "Events" || tpl.category === "Video")) {
    return "Weather";
  }
  if (/music|vinyl|orchestra|symphony|dj |festival|recital|violin|quartet|elbphilharmonie|glastonbury|console/.test(text) && (tpl.category === "Events" || tpl.category === "Social")) {
    return "Music";
  }
  if (/summit|markets|earnings|investor|trade|finance|corporate|keynote|forum|strategy|economic/.test(text) && tpl.category === "Corporate") {
    return "Business";
  }
  if (/school|university|academy|course|tutorial|masterclass|lesson|education|campus|workshop|study/.test(text) && (tpl.category === "Corporate" || tpl.category === "Events" || tpl.category === "Video")) {
    return "School";
  }
  if (/meditation|breathwork|health|wellness|clinic|hospital|medical/.test(text) && (tpl.category === "Social" || tpl.category === "Corporate")) {
    return "Health";
  }
  return tpl.category;
}

/**
 * Guarantees two strict catalog invariants across all 250+ templates:
 * 1. Each template owns AT MOST ONE picture (never both backgroundImageDataUrl & featureImageDataUrl).
 * 2. ZERO repeated pictures across the entire LIVE_GRAPHIC_CATALOG (each real-world photo appears once).
 * Priority order ensures the 46 new topic photos + 56 real-world photos + 10 studio photos all keep
 * their exact best-matched hero template, while excess entries render cleanly as photo-free designs.
 */
// Upgrades legacy Events templates into luxury ticket / gala / lineup / marquee motion designs
const EVENT_UPGRADE_MAP: Record<string, Partial<LiveGraphicTemplate>> = {
  "event-countdown": { archetype: "event-marquee-countdown", motionPreset: "stage-beams", accent: "#d4af37", accentSecondary: "#ed1c2b", textEffect: "gold-foil" },
  "event-ivory-gala": { archetype: "event-editorial-gala", motionPreset: "golden-bokeh", textEffect: "gold-foil", subtitle: "24 OCT 2027|GRAND BALLROOM|BLACK TIE|VIP INVITE" },
  "event-closing-slate": { archetype: "event-marquee-countdown", motionPreset: "film-flicker", badgeText: "REPLAY AVAILABLE", title: "THANK YOU FOR WATCHING" },
  "event-album-polaroid": { archetype: "event-ticket", motionPreset: "pulse-rings", badgeText: "LISTENING PASS", subtitle: "FRI 21:00|STUDIO A ROOFTOP|180G VINYL|RSVP ONLY" },
  "event-tour-schedule": { archetype: "event-festival-lineup", motionPreset: "ember-sparks", badgeText: "WORLD TOUR" },
  "event-vip-ribbon": { archetype: "event-ticket", motionPreset: "confetti-drift", badgeText: "VIP RED CARPET", accent: "#d4af37", textEffect: "gold-foil" },
  "x100-city-paris": { archetype: "event-editorial-gala", motionPreset: "golden-bokeh", subtitle: "CHAMP DE MARS|EVENING GALA|PARIS 2027|BLACK TIE" },
  "x100-arch-guggenheim": { archetype: "event-editorial-gala", motionPreset: "cinema-pan", subtitle: "MAIN GALLERY|EXHIBITION|BILBAO SPAIN|OPEN DAILY" },
  "x100-arch-louvre": { archetype: "event-editorial-gala", motionPreset: "golden-bokeh", subtitle: "NOCTURNE|GLASS COURTYARD|19:00–23:00|MEMBERS ONLY" },
  "x100-arch-elb-schedule": { archetype: "event-festival-lineup", motionPreset: "pulse-rings", badgeText: "SEASON 2027", subtitle: "FRI: SYMPHONY NO. 9|SAT: LATE NIGHT JAZZ|SUN: CHAMBER STRINGS|HALL A|HAMBURG|TICKETS OPEN" },
  "x100-arch-louvre-countdown": { archetype: "event-marquee-countdown", motionPreset: "golden-bokeh", textEffect: "gold-foil" },
  "x100-food-wine-barrels": { archetype: "event-editorial-gala", motionPreset: "cinema-pan", subtitle: "BARREL VAULT|FIVE VINTAGES|PRIVATE TABLE|EST. 1892" },
  "x100-food-cellar-invite": { archetype: "event-ticket", motionPreset: "golden-bokeh", badgeText: "CELLAR PASS", subtitle: "SAT 18:30|FRENCH OAK VAULT|24 SEATS ONLY|SOMMELIER HOSTED" },
  "x100-nat-runner-promo": { archetype: "event-festival-lineup", motionPreset: "ember-sparks", badgeText: "RACE DAY", subtitle: "21.1 KM COASTAL|06:30 GUN START|CHIP TIMING|PACER GROUPS|FINISHER MEDAL|ENTRIES OPEN" },
  "x100-nat-table-mtn-run": { archetype: "event-ticket", motionPreset: "stage-beams", badgeText: "RACE BIB · 35K", subtitle: "SAT 05:30|TABLE MOUNTAIN|35 KM TRAIL|START GATE A" },
  "x100-auto-porsche-auction": { archetype: "event-ticket", motionPreset: "film-flicker", badgeText: "LOT #018", subtitle: "HERITAGE AUCTION|1973 911 COUPE|MATCHING NUMBERS|RESERVE MET" },
  "x100-fash-runway-show": { archetype: "event-editorial-gala", motionPreset: "cinema-pan", subtitle: "AW 2027|CATWALK LIVE|FRONT ROW|PRESS INVITE" },
  "x100-craft-clay-menu": { archetype: "event-festival-lineup", motionPreset: "golden-bokeh", badgeText: "OPEN STUDIO", subtitle: "SAT 09:00: WHEEL THROWING|SAT 13:00: TRIMMING LAB|SUN 10:00: GLAZING|KILN FIRING|ALL MATERIALS|SMALL GROUP" },
  "x100-glob-paris-save": { archetype: "event-editorial-gala", motionPreset: "confetti-drift", badgeText: "SAVE THE DATE", subtitle: "18 OCT 2027|EIFFEL PAVILION|CHARITY GALA|FORMAL ATTIRE" },
  "x100-glob-sydney-live": { archetype: "event-marquee-countdown", motionPreset: "liquid-aurora", badgeText: "LIVE STREAM" },
  "tp-cl-art-museum": { archetype: "event-editorial-gala", motionPreset: "cinema-pan", subtitle: "MAIN WING|SCULPTURE SURVEY|PREVIEW NIGHT|RSVP REQUIRED" },
  "tp-cl-opera-house": { archetype: "event-editorial-gala", motionPreset: "golden-bokeh", subtitle: "LA SCALA|DRESS CIRCLE|OVERTURE 20:00|GALA PREMIERE" }
};

function buildDeduplicatedCatalog(all: LiveGraphicTemplate[]): LiveGraphicTemplate[] {
  // Strip cheesy glowing/gold-foil AI effects across the catalog for restrained editorial craft
  const byPriority = [
    ...all.filter(t => t.id.startsWith("ds-")),
    ...all.filter(t => t.id.startsWith("evx-")),
    ...all.filter(t => t.id.startsWith("tp-")),
    ...all.filter(t => t.id.startsWith("x100-")),
    ...all.filter(t => !t.id.startsWith("ds-") && !t.id.startsWith("evx-") && !t.id.startsWith("tp-") && !t.id.startsWith("x100-"))
  ];
  const claimedPhotos = new Set<string>();
  const resolved = new Map<string, LiveGraphicTemplate>();

  for (const raw of byPriority) {
    const upgrade = EVENT_UPGRADE_MAP[raw.id];
    const base = upgrade ? { ...raw, ...upgrade } : raw;
    // Remove AI-looking neon/glitch/gold-foil defaults globally — clean editorial ink wins every time
    const cleanedEffect: DrixTextEffect =
      base.textEffect === "neon" || base.textEffect === "glitch" || base.textEffect === "sunset-gradient"
        ? "none"
        : base.textEffect === "gold-foil"
          ? "none"
          : (base.textEffect ?? "none");
    // Replace loud bokeh/confetti/aurora defaults with restrained cinema/film/static motion
    const cleanedMotion: LiveGraphicMotionPreset | undefined =
      base.motionPreset === "golden-bokeh" || base.motionPreset === "confetti-drift" || base.motionPreset === "liquid-aurora" || base.motionPreset === "neon-grid"
        ? (base.id.startsWith("ds-") ? base.motionPreset : "cinema-pan")
        : base.motionPreset;
    const merged: LiveGraphicTemplate = {
      ...base,
      textEffect: cleanedEffect,
      motionPreset: cleanedMotion
    };
    const category = inferTopicCategory(merged);
    const primaryBg = merged.backgroundImageDataUrl;
    const primaryFeat = merged.featureImageDataUrl;
    // Choose the single intended photo slot (feature frame wins for framed layouts; otherwise bg)
    const candidate = primaryFeat || primaryBg;
    if (candidate && !claimedPhotos.has(candidate)) {
      claimedPhotos.add(candidate);
      resolved.set(merged.id, {
        ...merged,
        category,
        backgroundImageDataUrl: primaryFeat ? undefined : primaryBg,
        featureImageDataUrl: primaryFeat ? primaryFeat : undefined
      });
    } else {
      // Strip duplicate/excess photo so ZERO images repeat across the catalog
      resolved.set(merged.id, {
        ...merged,
        category,
        backgroundImageDataUrl: undefined,
        featureImageDataUrl: undefined
      });
    }
  }

  // Place brand-new Intros, Outros & Presentations up front, followed by redesigned Events, News & unique real-world templates
  return [
    ...all.filter(t => t.id.startsWith("ds-")).map(t => resolved.get(t.id)!),
    ...all.filter(t => t.id.startsWith("evx-")).map(t => resolved.get(t.id)!),
    ...all.filter(t => !t.id.startsWith("ds-") && !t.id.startsWith("evx-") && t.category === "News").map(t => resolved.get(t.id)!),
    ...all.filter(t => !t.id.startsWith("ds-") && !t.id.startsWith("evx-") && t.category !== "News" && t.id.startsWith("tp-")).map(t => resolved.get(t.id)!),
    ...all.filter(t => !t.id.startsWith("ds-") && !t.id.startsWith("evx-") && t.category !== "News" && !t.id.startsWith("tp-")).map(t => resolved.get(t.id)!)
  ];
}

export const LIVE_GRAPHIC_CATALOG: LiveGraphicTemplate[] = buildDeduplicatedCatalog([
  ...CORE_36_TEMPLATES,
  ...EXTRA_64_TEMPLATES,
  ...EXTRA_100_TEMPLATES,
  ...EXTRA_TOPIC_TEMPLATES,
  ...PREMIUM_EVENTS_AND_VIDEO_TEMPLATES,
  ...DESIGN_SUITE_TEMPLATES
]);

// ── IMAGE CACHE WITH LIVE REPAINT SUBSCRIPTION ─────────────────────────────
const imageCache = new Map<string, HTMLImageElement>();
const imageListeners = new Set<() => void>();
let imageNotifyRaf = 0;

export function subscribeTemplateImages(listener: () => void): () => void {
  imageListeners.add(listener);
  return () => {
    imageListeners.delete(listener);
  };
}

function notifyImagesReady() {
  if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
    imageListeners.forEach(fn => {
      try {
        fn();
      } catch {
        // ignore listener errors
      }
    });
    return;
  }
  if (imageNotifyRaf) return;
  imageNotifyRaf = window.requestAnimationFrame(() => {
    imageNotifyRaf = 0;
    imageListeners.forEach(fn => {
      try {
        fn();
      } catch {
        // ignore listener errors
      }
    });
  });
}

function getCachedImage(src: string): HTMLImageElement | null {
  let image = imageCache.get(src);
  if (!image && typeof Image !== "undefined") {
    image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => notifyImagesReady();
    image.src = src;
    imageCache.set(src, image);
  }
  return image && image.complete && image.naturalWidth > 0 ? image : null;
}

// ── REAL HTML5 VIDEO CACHE (LOOPED 60FPS VIDEO POSTER BACKGROUNDS) ─────────
const videoCache = new Map<string, HTMLVideoElement>();

function getCachedVideo(src: string): HTMLVideoElement | null {
  if (typeof document === "undefined") return null;
  let video = videoCache.get(src);
  if (!video) {
    video = document.createElement("video");
    video.src = src;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.preload = "auto";
    void video.play().catch(() => {
      // autoplay may be deferred until user interaction
    });
    videoCache.set(src, video);
  } else if (video.paused && video.readyState >= 2) {
    void video.play().catch(() => {
      // ignore
    });
  }
  return video.readyState >= 2 && video.videoWidth > 0 ? video : null;
}

function drawVideoCoverInRect(
  ctx: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  width: number,
  height: number,
  filterStr = "none",
  scrimOpacity = 42,
  tintColor = "#08090c"
): boolean {
  if (!src) return false;
  const video = getCachedVideo(src);
  if (!video) return false;
  const ratio = Math.max(width / video.videoWidth, height / video.videoHeight);
  const w = video.videoWidth * ratio;
  const h = video.videoHeight * ratio;
  const dx = x + (width - w) / 2;
  const dy = y + (height - h) / 2;
  ctx.save();
  if ("filter" in ctx && filterStr !== "none") ctx.filter = filterStr;
  ctx.drawImage(video, dx, dy, w, h);
  ctx.restore();
  if (scrimOpacity > 0) {
    ctx.fillStyle = hexToRgba(tintColor, Math.max(0, Math.min(0.95, scrimOpacity / 100)));
    ctx.fillRect(x, y, width, height);
  }
  return true;
}

/**
 * 9 real-time 60fps procedural cinema motion-video backdrops.
 * Scales seamlessly to 16:9 / 9:16 / 4:5 / 1:1, works 100% offline in Electron,
 * and records directly to playable WebM/MP4 via canvas.captureStream + MediaRecorder.
 */
function drawMotionVideoLayer(
  ctx: CanvasRenderingContext2D,
  preset: LiveGraphicMotionPreset | undefined,
  W: number,
  H: number,
  accent: string,
  secondary: string,
  now: number
) {
  if (!preset || preset === "none") return;
  const t = now / 1000;
  ctx.save();

  if (preset === "stage-beams") {
    for (let i = 0; i < 4; i++) {
      const originX = (i + 0.5) * (W / 4);
      const sway = Math.sin(t * (0.55 + i * 0.14) + i * 1.4) * W * 0.22;
      const col = i % 2 === 0 ? accent : secondary;
      if (typeof ctx.createLinearGradient === "function") {
        const g = ctx.createLinearGradient(originX, -40, originX + sway, H * 0.92);
        g.addColorStop(0, hexToRgba(col, 0.34));
        g.addColorStop(0.65, hexToRgba(col, 0.08));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = hexToRgba(col, 0.14);
      }
      ctx.beginPath();
      ctx.moveTo(originX - 24, -20);
      ctx.lineTo(originX + 24, -20);
      ctx.lineTo(originX + sway + 190, H);
      ctx.lineTo(originX + sway - 190, H);
      ctx.closePath?.();
      ctx.fill();
    }
  } else if (preset === "golden-bokeh") {
    for (let i = 0; i < 18; i++) {
      const px = ((i * 197 + Math.sin(t * 0.35 + i) * 65 + t * (12 + (i % 4) * 5)) % (W + 160)) - 80;
      const py = ((i * 151 - t * (16 + (i % 5) * 6)) % (H + 160) + (H + 160)) % (H + 160) - 80;
      const r = 18 + (i % 5) * 20;
      const alpha = 0.05 + 0.08 * (0.5 + 0.5 * Math.sin(t * 1.4 + i));
      if (typeof ctx.createRadialGradient === "function") {
        const bg = ctx.createRadialGradient(px, py, 2, px, py, r);
        bg.addColorStop(0, hexToRgba(i % 3 === 0 ? "#ffffff" : accent, alpha * 1.4));
        bg.addColorStop(0.65, hexToRgba(accent, alpha * 0.45));
        bg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = bg;
      } else {
        ctx.fillStyle = hexToRgba(accent, alpha);
      }
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (preset === "neon-grid") {
    const horizon = H * 0.56;
    const scroll = (t * 48) % 64;
    ctx.strokeStyle = hexToRgba(accent, 0.24);
    ctx.lineWidth = 1.5;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 28, horizon);
      ctx.lineTo(W / 2 + i * 220, H);
      ctx.stroke();
    }
    for (let j = 0; j < 9; j++) {
      const p = ((j * 64 + scroll) / (64 * 9));
      const y = horizon + Math.pow(p, 1.85) * (H - horizon);
      ctx.strokeStyle = hexToRgba(secondary, 0.08 + p * 0.28);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.fillStyle = hexToRgba(accent, 0.45);
    ctx.fillRect(0, horizon - 1, W, 2.5);
  } else if (preset === "liquid-aurora") {
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.28 + i * 0.22) + Math.sin(t * (0.4 + i * 0.12) + i) * W * 0.16;
      const cy = H * (0.35 + Math.cos(t * 0.35 + i * 2.1) * 0.2);
      const r = Math.max(W, H) * (0.38 + i * 0.06);
      if (typeof ctx.createRadialGradient === "function") {
        const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
        g.addColorStop(0, hexToRgba(i === 1 ? secondary : accent, 0.26));
        g.addColorStop(0.55, hexToRgba(i === 0 ? accent : secondary, 0.09));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }
  } else if (preset === "ember-sparks") {
    for (let i = 0; i < 28; i++) {
      const life = ((t * (0.32 + (i % 5) * 0.07) + i * 0.17) % 1);
      const x = ((i * 137) % W) + Math.sin(t * 2.1 + i) * 32;
      const y = H - life * (H + 80);
      const r = 2 + (i % 3) * 1.6;
      ctx.fillStyle = hexToRgba(i % 2 === 0 ? accent : "#ffffff", (1 - life) * 0.72);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (preset === "confetti-drift") {
    for (let i = 0; i < 30; i++) {
      const y = ((i * 89 + t * (55 + (i % 4) * 20)) % (H + 60)) - 30;
      const x = ((i * 173) % W) + Math.sin(t * 1.7 + i * 0.9) * 38;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * (1.2 + (i % 3) * 0.6) + i);
      ctx.fillStyle = hexToRgba(i % 3 === 0 ? "#ffffff" : i % 2 === 0 ? accent : secondary, 0.48);
      ctx.fillRect(-7, -3, 14, 6);
      ctx.restore();
    }
  } else if (preset === "pulse-rings") {
    for (let i = 0; i < 4; i++) {
      const p = ((t * 0.35 + i * 0.25) % 1);
      const r = Math.min(W, H) * (0.14 + p * 0.56);
      ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, (1 - p) * 0.32);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (preset === "film-flicker") {
    const leakX = ((t * 120) % (W + 400)) - 200;
    if (typeof ctx.createLinearGradient === "function") {
      const leak = ctx.createLinearGradient(leakX - 180, 0, leakX + 180, H);
      leak.addColorStop(0, "rgba(0,0,0,0)");
      leak.addColorStop(0.5, hexToRgba(accent, 0.12 + 0.05 * Math.sin(t * 11)));
      leak.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = leak;
      ctx.fillRect(0, 0, W, H);
    }
  } else if (preset === "cinema-pan") {
    const sweep = Math.sin(t * 0.45) * 0.5 + 0.5;
    if (typeof ctx.createRadialGradient === "function") {
      const glow = ctx.createRadialGradient(W * (0.25 + sweep * 0.5), H * 0.38, 20, W * (0.25 + sweep * 0.5), H * 0.38, Math.max(W, H) * 0.62);
      glow.addColorStop(0, hexToRgba(accent, 0.2));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }
  }

  ctx.restore();
}

// ── SELF-HOSTED NEXT/FONT CSS VARIABLE RESOLVER FOR 2D CANVAS ──────────────
const resolvedFontCache = new Map<string, string>();

export function resolveCanvasFont(fontFamily?: string): string {
  const input = (fontFamily || "Inter, system-ui, sans-serif").trim();
  if (typeof window === "undefined" || typeof document === "undefined") return input;
  const cached = resolvedFontCache.get(input);
  if (cached) return cached;

  const lower = input.toLowerCase();
  const match = TEMPLATE_FONT_FAMILIES.find(
    f =>
      f.cssVar &&
      (lower.includes(f.id) ||
        lower.includes(f.value.split(",")[0].trim().toLowerCase()))
  );
  if (match?.cssVar) {
    try {
      const computed = getComputedStyle(document.documentElement).getPropertyValue(match.cssVar).trim();
      if (computed) {
        const stack = `${computed}, ${match.fallback}`;
        resolvedFontCache.set(input, stack);
        return stack;
      }
    } catch {
      // fall through
    }
  }
  return input;
}

function buildCanvasPhotoFilter(template: LiveGraphicTemplate): string {
  const parts: string[] = [];
  const bright = template.photoBrightness ?? 100;
  const contrast = template.photoContrast ?? 100;
  const blur = template.photoBlur ?? 0;

  if (template.photoFilter === "cinematic") {
    parts.push(`contrast(${Math.round(contrast * 1.08)}%)`, `saturate(94%)`, `brightness(${Math.round(bright * 0.96)}%)`);
  } else if (template.photoFilter === "warm") {
    parts.push(`sepia(14%)`, `saturate(108%)`, `brightness(${Math.round(bright * 1.02)}%)`, `contrast(${contrast}%)`);
  } else if (template.photoFilter === "editorial-bw") {
    parts.push(`grayscale(100%)`, `contrast(${Math.round(contrast * 1.18)}%)`, `brightness(${bright}%)`);
  } else if (template.photoFilter === "vivid") {
    parts.push(`saturate(128%)`, `contrast(${Math.round(contrast * 1.08)}%)`, `brightness(${bright}%)`);
  } else if (template.photoFilter === "moody") {
    parts.push(`brightness(${Math.round(bright * 0.84)}%)`, `contrast(${Math.round(contrast * 1.14)}%)`, `saturate(86%)`);
  } else {
    if (bright !== 100) parts.push(`brightness(${bright}%)`);
    if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
  }
  if (blur > 0) parts.push(`blur(${blur}px)`);
  return parts.length ? parts.join(" ") : "none";
}

function isLightHex(hexColor: string): boolean {
  const clean = hexColor.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 148;
}

function drawLogo(ctx: CanvasRenderingContext2D, dataUrl: string, x: number, y: number, width: number, height: number) {
  const image = getCachedImage(dataUrl);
  if (image) {
    const ratio = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * ratio;
    const h = image.naturalHeight * ratio;
    ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
  }
}

function drawArchitecturalPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.save();
  if (typeof ctx.createLinearGradient === "function") {
    const grad = ctx.createLinearGradient(x, y, x + width, y + height);
    grad.addColorStop(0, "rgba(255,255,255,0.08)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.02)");
    grad.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.04)";
  }
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.lineWidth = 1;
  const step = Math.max(40, Math.round(Math.min(width, height) / 7));
  for (let gx = x + step; gx < x + width; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + height);
    ctx.stroke();
  }
  ctx.restore();
}

function drawImageCoverInRect(
  ctx: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  width: number,
  height: number,
  filterStr = "none",
  focalY = 0.5
): boolean {
  if (!src) {
    drawArchitecturalPanel(ctx, x, y, width, height);
    return false;
  }
  const image = getCachedImage(src);
  if (!image) return false;
  const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * ratio;
  const h = image.naturalHeight * ratio;
  const dx = x + (width - w) / 2;
  const dy = y + (height - h) * focalY;
  ctx.save();
  if ("filter" in ctx && filterStr !== "none") {
    ctx.filter = filterStr;
  }
  ctx.drawImage(image, dx, dy, w, h);
  ctx.restore();
  return true;
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  src: string,
  width: number,
  height: number,
  scrimOpacity: number,
  tintColor: string,
  filterStr = "none"
) {
  if (!src) return false;
  const drawn = drawImageCoverInRect(ctx, src, 0, 0, width, height, filterStr, 0.45);
  if (!drawn) return false;
  if (scrimOpacity > 0) {
    ctx.fillStyle = hexToRgba(tintColor, Math.max(0, Math.min(0.95, scrimOpacity / 100)));
    ctx.fillRect(0, 0, width, height);
  }
  return true;
}

function drawArchPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = Math.min(w / 2, h * 0.48);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + w / 2, y + r, r, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath?.();
}

function fittedText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number) {
  let result = value.slice(0, 180);
  while (result.length > 1 && ctx.measureText(result).width > maxWidth) result = result.slice(0, -2) + "…";
  return result;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(" ");
        lines.push(fittedText(ctx, rest, maxWidth));
        return lines;
      }
    }
  }
  lines.push(fittedText(ctx, current, maxWidth));
  return lines;
}

function easeOut(value: number) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, value)), 3);
}

function hexToRgba(hexColor: string, alpha: number) {
  const clean = hexColor.replace("#", "");
  if (clean.length !== 6) return `rgba(10,14,22,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function drawSlantedBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, skew = 16) {
  ctx.beginPath();
  ctx.moveTo(x + skew, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - skew, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath?.();
}

function fillAmbientBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  bg: string,
  accent: string,
  secondary: string,
  template: LiveGraphicTemplate,
  now = Date.now()
) {
  const filterStr = buildCanvasPhotoFilter(template);
  if (
    template.backgroundVideoUrl &&
    drawVideoCoverInRect(ctx, template.backgroundVideoUrl, 0, 0, W, H, filterStr, template.backgroundScrimOpacity ?? 45, bg)
  ) {
    drawMotionVideoLayer(ctx, template.motionPreset, W, H, accent, secondary, now);
    return;
  }
  if (
    template.backgroundImageDataUrl &&
    drawCoverPhoto(ctx, template.backgroundImageDataUrl, W, H, template.backgroundScrimOpacity ?? 45, bg, filterStr)
  ) {
    drawMotionVideoLayer(ctx, template.motionPreset, W, H, accent, secondary, now);
    return;
  }
  // Confident solid museum/editorial matte surface — NO cheesy neon radial blobs!
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const light = isLightHex(bg);
  if (typeof ctx.createRadialGradient === "function") {
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.18, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vig.addColorStop(0, light ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.025)");
    vig.addColorStop(1, light ? "rgba(20,16,12,0.045)" : "rgba(0,0,0,0.34)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }
  drawMotionVideoLayer(ctx, template.motionPreset, W, H, accent, secondary, now);
}

function drawGlassPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  bg: string,
  alpha = 0.92
) {
  const light = isLightHex(bg);
  ctx.save();
  drawRoundedRect(ctx, x, y + 10, w, h, radius);
  ctx.fillStyle = light ? "rgba(25,20,15,0.12)" : "rgba(0,0,0,0.42)";
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = hexToRgba(bg, alpha);
  ctx.fill();

  if (typeof ctx.createLinearGradient === "function") {
    const sheen = ctx.createLinearGradient(x, y, x, y + h);
    sheen.addColorStop(0, light ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.11)");
    sheen.addColorStop(0.28, "rgba(255,255,255,0.02)");
    sheen.addColorStop(1, light ? "rgba(0,0,0,0.03)" : "rgba(0,0,0,0.18)");
    drawRoundedRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = sheen;
    ctx.fill();
  }

  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = light ? "rgba(30,24,18,0.12)" : "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function resolveArchetype(template: LiveGraphicTemplate): LiveGraphicArchetype {
  if (template.archetype) return template.archetype;
  if (template.variant === "scoreboard") return "sports-espn";
  if (template.variant === "countdown") return "countdown-orbital";
  if (template.variant === "church") return "worship-cinematic";
  if (template.variant === "podcast") return "podcast-studio";
  if (template.variant === "full-screen") return "editorial-magazine";
  return "broadcast-desk";
}

export function formatCountdownRemaining(endMs: number | undefined, now: number, fallback: string): string {
  if (!endMs || !Number.isFinite(endMs)) return fallback;
  const remainingSec = Math.max(0, Math.ceil((endMs - now) / 1000));
  const hrs = Math.floor(remainingSec / 3600);
  const mins = Math.floor((remainingSec % 3600) / 60);
  const secs = remainingSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function drawCustomLayers(ctx: CanvasRenderingContext2D, template: LiveGraphicTemplate, now: number) {
  if (!template.customLayers?.length) return;
  const defaultFont = resolveCanvasFont(template.fontFamily);
  for (const layer of template.customLayers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, Math.min(1, layer.opacity / 100));
    const layerFont = layer.fontFamily ? resolveCanvasFont(layer.fontFamily) : defaultFont;

    if (layer.kind === "image" && layer.imageSrc) {
      ctx.save();
      const shape = layer.imageShape ?? "rounded";
      if (shape === "circle") {
        const r = Math.min(layer.width, layer.height) / 2;
        ctx.beginPath();
        ctx.arc(layer.x + layer.width / 2, layer.y + layer.height / 2, r, 0, Math.PI * 2);
        ctx.clip();
      } else if (shape === "arch") {
        drawArchPath(ctx, layer.x, layer.y, layer.width, layer.height);
        ctx.clip();
      } else {
        drawRoundedRect(ctx, layer.x, layer.y, layer.width, layer.height, shape === "rect" ? 0 : layer.borderRadius || 16);
        ctx.clip();
      }
      const drawn = drawImageCoverInRect(ctx, layer.imageSrc, layer.x, layer.y, layer.width, layer.height, "none", 0.35);
      if (!drawn) {
        ctx.fillStyle = layer.background;
        ctx.fillRect(layer.x, layer.y, layer.width, layer.height);
      }
      ctx.restore();

      if (layer.strokeWidth && layer.strokeWidth > 0) {
        ctx.save();
        ctx.strokeStyle = layer.strokeColor || layer.color;
        ctx.lineWidth = layer.strokeWidth;
        if (shape === "circle") {
          ctx.beginPath();
          ctx.arc(layer.x + layer.width / 2, layer.y + layer.height / 2, Math.min(layer.width, layer.height) / 2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (shape === "arch") {
          drawArchPath(ctx, layer.x, layer.y, layer.width, layer.height);
          ctx.stroke();
        } else {
          drawRoundedRect(ctx, layer.x, layer.y, layer.width, layer.height, shape === "rect" ? 0 : layer.borderRadius || 16);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (layer.kind === "circle") {
      const r = Math.min(layer.width, layer.height) / 2;
      ctx.beginPath();
      ctx.arc(layer.x + layer.width / 2, layer.y + layer.height / 2, r, 0, Math.PI * 2);
      ctx.fillStyle = layer.background;
      ctx.fill();
      if (layer.strokeWidth && layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.strokeColor || layer.color;
        ctx.lineWidth = layer.strokeWidth;
        ctx.stroke();
      }
    } else if (layer.kind === "rect" || layer.kind === "accent-bar") {
      drawRoundedRect(ctx, layer.x, layer.y, layer.width, layer.height, layer.borderRadius);
      ctx.fillStyle = layer.background;
      ctx.fill();
      if (layer.strokeWidth && layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.strokeColor || layer.color;
        ctx.lineWidth = layer.strokeWidth;
        ctx.stroke();
      }
    } else if (layer.kind === "divider") {
      ctx.fillStyle = layer.color;
      ctx.fillRect(layer.x, layer.y, layer.width, Math.max(2, layer.height));
    } else if (layer.kind === "pill" || layer.kind === "live-badge") {
      drawRoundedRect(ctx, layer.x, layer.y, layer.width, layer.height, layer.borderRadius || 999);
      ctx.fillStyle = layer.background;
      ctx.fill();
      if (layer.kind === "live-badge") {
        const pulse = 0.55 + 0.45 * Math.sin(now / 260);
        ctx.save();
        ctx.globalAlpha *= pulse;
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.arc(layer.x + 22, layer.y + layer.height / 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = layer.color;
      ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${layerFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const textOffsetX = layer.kind === "live-badge" ? 10 : 0;
      const txt = layer.uppercase ? layer.text.toUpperCase() : layer.text;
      ctx.fillText(fittedText(ctx, txt, Math.max(20, layer.width - 28)), layer.x + layer.width / 2 + textOffsetX, layer.y + layer.height / 2);
    } else if (layer.kind === "text") {
      ensureDRIXFontLoaded(layer.fontFamily);
      ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${layerFont}`;
      ctx.textAlign = layer.align;
      ctx.textBaseline = "middle";
      const anchorX = layer.align === "center" ? layer.x + layer.width / 2 : layer.align === "right" ? layer.x + layer.width : layer.x;
      const txt = fittedText(ctx, layer.uppercase ? layer.text.toUpperCase() : layer.text, layer.width);
      drawStyledCanvasText(ctx, txt, anchorX, layer.y + layer.height / 2, {
        color: layer.color,
        accent: template.accent,
        effect: layer.textEffect || (layer.shadow ? "lift" : "none"),
        fontSize: layer.fontSize,
        strokeColor: layer.strokeColor,
        strokeWidth: layer.strokeWidth
      });
    }

    ctx.restore();
  }
}

/** Draws an art-directed live template onto a 2D canvas. Returns true while on-air or animating out. */
export function drawLiveGraphicTemplate(
  ctx: CanvasRenderingContext2D,
  command: LiveGraphicCommand,
  width: number,
  height: number,
  now = Date.now(),
  options?: { onTextBounds?: (bounds: LiveTextSlotBoundsMap) => void }
): boolean {
  const { template } = command;
  const duration = template.animation === "none" ? 0 : template.animationDurationMs;
  const elapsed = Math.max(0, now - command.changedAt);
  const progress = duration === 0 ? 1 : easeOut(elapsed / duration);
  const exiting = !command.active;
  if (exiting && (duration === 0 || elapsed >= duration)) return false;

  const enterProgress = exiting ? 1 - progress : progress;
  const opacity = template.animation === "fade" ? enterProgress : 1;
  const offset = template.animation === "slide-up" ? (1 - enterProgress) * height * 0.12
    : template.animation === "slide-left" ? -(1 - enterProgress) * width * 0.12 : 0;
  const scale = template.animation === "zoom" ? 0.88 + enterProgress * 0.12 : 1;

  const designDims = getAspectDimensions(template.aspectRatio);
  const W = designDims.width;
  const H = designDims.height;
  const sx = width / W;
  const sy = height / H;
  ensureDRIXFontLoaded(template.fontFamily);
  ensureDRIXFontLoaded(template.bodyFontFamily);
  const fontFamily = resolveCanvasFont(template.fontFamily || "Inter, system-ui, sans-serif");
  const sansFont = resolveCanvasFont(template.bodyFontFamily || "Montserrat, Inter, sans-serif");
  const monoFont = resolveCanvasFont("IBM Plex Mono, Consolas, monospace");
  const secondary = template.accentSecondary || "#2d8cff";
  const archetype = resolveArchetype(template);
  const filterStr = buildCanvasPhotoFilter(template);
  const lightTheme = isLightHex(template.background);

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(width / 2 + (template.animation === "slide-left" ? offset : 0), height / 2 + (template.animation === "slide-up" ? offset : 0));
  ctx.scale(scale, scale);
  ctx.translate(-width / 2, -height / 2);
  ctx.scale(sx, sy);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  // ── Direct Manipulation Text Offset & Bounds Interceptor (ALL 316 Templates!) ──
  // Preserves 100% pixel-identical preview while making Headline, Subtitle, Eyebrow & Brand
  // ALWAYS unlocked, draggable, and inline-editable directly on the authentic template canvas.
  const origFillText = typeof ctx.fillText === "function" ? ctx.fillText.bind(ctx) : undefined;
  const origStrokeText = typeof ctx.strokeText === "function" ? ctx.strokeText.bind(ctx) : undefined;
  const textOffsets = template.textOffsets;
  const recordBounds = Boolean(options?.onTextBounds);
  const collectedBounds: LiveTextSlotBoundsMap = {};
  const matchCandidates: Array<{ slot: LiveTextSlot; norm: string }> = (
    [
      { slot: "title" as const, raw: template.title },
      { slot: "subtitle" as const, raw: template.subtitle },
      { slot: "eyebrow" as const, raw: template.eyebrow },
      { slot: "brand" as const, raw: template.brandLabel }
    ]
  )
    .map(c => ({ slot: c.slot, norm: (c.raw || "").trim().toUpperCase().replace(/\s+/g, " ") }))
    .filter(c => c.norm.length >= 2)
    .sort((a, b) => b.norm.length - a.norm.length);

  const matchSlot = (drawnRaw: string): LiveTextSlot | null => {
    const clean = String(drawnRaw || "").trim().toUpperCase().replace(/\s+/g, " ").replace(/…$/, "");
    if (clean.length < 2) return null;
    for (const cand of matchCandidates) {
      if (cand.norm === clean) return cand.slot;
      if (clean.length >= 4 && (cand.norm.startsWith(clean) || cand.norm.includes(clean))) return cand.slot;
      if (cand.norm.length >= 6 && clean.startsWith(cand.norm)) return cand.slot;
    }
    return null;
  };

  const trackAndOffset = (text: string, x: number, y: number): { dx: number; dy: number } => {
    const slot = matchSlot(text);
    if (!slot) return { dx: 0, dy: 0 };
    const off = textOffsets?.[slot];
    const dx = off && Number.isFinite(off.x) ? off.x : 0;
    const dy = off && Number.isFinite(off.y) ? off.y : 0;

    if (recordBounds) {
      const m = ctx.measureText(text);
      const fontMatch = String(ctx.font || "").match(/(\d+(?:\.\d+)?)px/);
      const fontPx = fontMatch ? Number(fontMatch[1]) : 36;
      const boxH = Math.max(24, fontPx * 1.18);
      const boxW = Math.max(40, m.width);
      const align = ctx.textAlign;
      let left = x + dx;
      if (align === "center") left -= boxW / 2;
      else if (align === "right" || align === "end") left -= boxW;
      const top = y + dy - boxH / 2;
      const prev = collectedBounds[slot];
      if (!prev) {
        collectedBounds[slot] = { x: left, y: top, width: boxW, height: boxH };
      } else {
        const minX = Math.min(prev.x, left);
        const minY = Math.min(prev.y, top);
        const maxX = Math.max(prev.x + prev.width, left + boxW);
        const maxY = Math.max(prev.y + prev.height, top + boxH);
        collectedBounds[slot] = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
      }
    }
    return { dx, dy };
  };

  if (origFillText) {
    ctx.fillText = (text: string, x: number, y: number, maxWidth?: number) => {
      const { dx, dy } = trackAndOffset(text, x, y);
      if (maxWidth !== undefined) origFillText(text, x + dx, y + dy, maxWidth);
      else origFillText(text, x + dx, y + dy);
    };
  }
  if (origStrokeText) {
    ctx.strokeText = (text: string, x: number, y: number, maxWidth?: number) => {
      const slot = matchSlot(text);
      const off = slot ? textOffsets?.[slot] : undefined;
      const dx = off && Number.isFinite(off.x) ? off.x : 0;
      const dy = off && Number.isFinite(off.y) ? off.y : 0;
      if (maxWidth !== undefined) origStrokeText(text, x + dx, y + dy, maxWidth);
      else origStrokeText(text, x + dx, y + dy);
    };
  }

  try {

  // ── 0. FREEFORM UNLOCKED LAYER MODE (100% draggable / editable Adobe canvas) ──
  if (template.freeformMode) {
    if (template.backgroundVideoUrl) {
      drawVideoCoverInRect(ctx, template.backgroundVideoUrl, 0, 0, W, H, filterStr, template.backgroundScrimOpacity ?? 45, template.background);
    } else if (template.variant !== "lower-third" || template.backgroundImageDataUrl) {
      ctx.fillStyle = template.background;
      ctx.fillRect(0, 0, W, H);
    }
    if (template.backgroundImageDataUrl && !template.backgroundVideoUrl) {
      drawImageCoverInRect(ctx, template.backgroundImageDataUrl, 0, 0, W, H, filterStr, 0.5);
      const scrim = Math.max(0, Math.min(95, template.backgroundScrimOpacity ?? 45)) / 100;
      if (scrim > 0) {
        ctx.fillStyle = `rgba(0,0,0,${scrim})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
    drawMotionVideoLayer(ctx, template.motionPreset, W, H, template.accent, secondary, now);
    if (template.surfaceTexture && template.surfaceTexture !== "none") {
      drawSurfaceTextureOverlay(ctx, template.surfaceTexture, W, H, template.surfaceTextureOpacity ?? 32, template.accent);
    }
    drawCustomLayers(ctx, template, now);
    ctx.restore();
    return true;
  }

  // ── 1. PREMIUM INTERNATIONAL BROADCAST NEWS DESK (BBC / Reuters / Bloomberg / Field) ──
  if (archetype === "broadcast-desk") {
    const preset = template.stylePreset ?? "broadcast";
    const cardX = 76;
    const cardW = Math.min(W - 152, preset === "minimal" ? 1120 : 1440);
    const cardH = preset === "minimal" ? 148 : 196;
    const cardY = Math.max(460, Math.min(H - (template.showTicker ? cardH + 74 : cardH + 56), template.titleY));
    const badge = (template.badgeText || "LIVE").toUpperCase().slice(0, 18);
    const d = new Date(now);
    const clockStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
    const pulse = 0.45 + 0.55 * Math.sin(now / 260);

    if (preset === "minimal") {
      // Reuters / Documentary Field Correspondent Strap — ultra-clean architectural lower-third
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 6);
      ctx.fillStyle = hexToRgba(template.background, 0.9);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Precision vertical accent spine
      ctx.fillStyle = template.accent;
      ctx.fillRect(cardX, cardY, 6, cardH);

      // Top micro pill + bureau
      drawRoundedRect(ctx, cardX + 28, cardY + 20, Math.min(200, Math.max(122, badge.length * 12 + 44)), 28, 4);
      ctx.fillStyle = hexToRgba(template.accent, 0.2);
      ctx.fill();
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.fillStyle = template.accent;
      ctx.beginPath();
      ctx.arc(cardX + 44, cardY + 34, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 13px ${monoFont}`;
      ctx.fillText(badge, cardX + 58, cardY + 34);

      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `600 17px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), cardW - 280), cardX + Math.min(242, Math.max(168, badge.length * 12 + 88)), cardY + 34);
      }

      ctx.fillStyle = template.foreground;
      ctx.font = `700 ${Math.round((48 * template.titleScale) / 100)}px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.title, cardW - 180), cardX + 28, cardY + 84);

      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `400 22px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.subtitle, cardW - 180), cardX + 28, cardY + 124);
      }

      // Live bureau clock right-aligned
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.52)";
      ctx.font = `600 15px ${monoFont}`;
      ctx.fillText(clockStr, cardX + cardW - 24, cardY + 34);
      ctx.textAlign = "left";
    } else if (preset === "editorial") {
      // Bloomberg / Financial Times Markets Desk — razor-sharp obsidian plate + index strip
      const topBarH = 40;
      ctx.fillStyle = hexToRgba(template.background, 0.95);
      ctx.fillRect(cardX, cardY, cardW, cardH);

      // Top hairline rule + secondary accent segment
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(cardX, cardY, cardW, topBarH);
      ctx.fillStyle = template.accent;
      ctx.fillRect(cardX, cardY, 280, 3);
      ctx.fillStyle = secondary;
      ctx.fillRect(cardX + 280, cardY, cardW - 280, 2);

      // Left badge block inside header strip
      ctx.fillStyle = template.accent;
      ctx.fillRect(cardX, cardY + 3, 166, topBarH - 3);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 14px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.fillText(badge, cardX + 83, cardY + 21);
      ctx.textAlign = "left";

      if (template.showEyebrow) {
        ctx.fillStyle = "#dce6f2";
        ctx.font = `700 15px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), cardW - 420), cardX + 186, cardY + 21);
      }

      // Live tabular market clock + live dot right side of top strip
      ctx.fillStyle = secondary;
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.beginPath();
      ctx.arc(cardX + cardW - 134, cardY + 21, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.textAlign = "right";
      ctx.fillStyle = "#b8c8db";
      ctx.font = `600 15px ${monoFont}`;
      ctx.fillText(`CAT ${clockStr}`, cardX + cardW - 22, cardY + 21);
      ctx.textAlign = "left";

      // Main headline area
      ctx.fillStyle = template.foreground;
      ctx.font = `700 ${Math.round((56 * template.titleScale) / 100)}px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.title, cardW - 210), cardX + 30, cardY + 98);

      // Thin divider + analyst credit
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(cardX + 30, cardY + 138, cardW - 60, 1);
      if (template.showSubtitle) {
        ctx.fillStyle = secondary;
        ctx.fillRect(cardX + 30, cardY + 157, 10, 18);
        ctx.fillStyle = template.muted;
        ctx.font = `500 22px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.subtitle, cardW - 220), cardX + 52, cardY + 166);
      }

      // Right-edge desk stamp box
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(cardX + cardW - 150, cardY + topBarH, 150, cardH - topBarH);
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(cardX + cardW - 150, cardY + topBarH, 1, cardH - topBarH);
      ctx.textAlign = "center";
      ctx.fillStyle = template.muted;
      ctx.font = `600 12px ${monoFont}`;
      ctx.fillText("LIVE DESK", cardX + cardW - 75, cardY + 90);
      ctx.fillStyle = secondary;
      ctx.font = `700 26px ${monoFont}`;
      ctx.fillText("HD 24", cardX + cardW - 75, cardY + 124);
      ctx.textAlign = "left";
    } else {
      // BBC World / Reuters / CNN International Architectural Breaking News Desk
      const railW = 176;
      const topH = 44;

      // Crisp obsidian main plate with subtle frame stroke
      ctx.fillStyle = "rgba(9, 11, 15, 0.96)";
      ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(cardX, cardY, cardW, cardH);

      // Full-height left crimson masthead block
      ctx.fillStyle = template.accent;
      ctx.fillRect(cardX, cardY, railW, cardH);
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.fillRect(cardX, cardY + cardH - 42, railW, 42);

      // Pulsing LIVE dot inside masthead block
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cardX + 34, cardY + 46, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${monoFont}`;
      ctx.fillText("LIVE", cardX + 50, cardY + 46);
      ctx.font = `800 20px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(fittedText(ctx, badge, railW - 22), cardX + railW / 2, cardY + 100);
      ctx.font = `700 14px ${monoFont}`;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillText(clockStr, cardX + railW / 2, cardY + cardH - 21);
      ctx.textAlign = "left";

      // Top metadata header band inside right content zone
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(cardX + railW, cardY, cardW - railW, topH);
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(cardX + railW, cardY + topH, cardW - railW, 1);

      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.fillRect(cardX + railW + 24, cardY + 16, 4, 14);
        ctx.fillStyle = "#f4f4f4";
        ctx.font = `700 16px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), cardW - railW - 220), cardX + railW + 38, cardY + 23);
      }

      // Network edition tag top-right
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.58)";
      ctx.font = `600 13px ${monoFont}`;
      ctx.fillText(template.brandLabel.toUpperCase().slice(0, 18), cardX + cardW - 24, cardY + 23);
      ctx.textAlign = "left";

      // Crisp bold headline row
      ctx.fillStyle = template.foreground;
      ctx.font = `800 ${Math.round((58 * template.titleScale) / 100)}px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.title, cardW - railW - 60), cardX + railW + 28, cardY + 104);

      // Subtle footer hairline + reporter/source strap
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(cardX + railW + 28, cardY + 144, cardW - railW - 56, 1);
      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `500 22px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.subtitle, cardW - railW - 60), cardX + railW + 28, cardY + 170);
      }
    }
  }

  // ── 2. DRIX / VOGUE 50/50 SPLIT-SCREEN EDITORIAL ──────────────────────
  else if (archetype === "split-editorial") {
    const isPortrait = H > W;
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, W, H);

    const photoSrc = template.featureImageDataUrl || template.backgroundImageDataUrl || "";
    if (isPortrait) {
      // Top 50% crisp editorial photo, bottom 50% luxury paper/editorial typography
      const photoH = Math.round(H * 0.5);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, photoH);
      ctx.clip();
      drawImageCoverInRect(ctx, photoSrc, 0, 0, W, photoH, filterStr, 0.42);
      ctx.restore();

      // Thin architectural brass/accent hairline separating photo & editorial block
      ctx.fillStyle = template.accent;
      ctx.fillRect(0, photoH, W, 6);

      const pad = 76;
      const bodyTop = photoH + 74;
      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, pad, bodyTop, 250, 42, 999);
        ctx.fillStyle = hexToRgba(template.accent, 0.14);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(template.accent, 0.55);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = template.accent;
        ctx.font = `700 16px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), pad + 125, bodyTop + 21);
        ctx.textAlign = "left";
      }

      if (template.showEyebrow) {
        ctx.fillStyle = template.muted;
        ctx.font = `700 20px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - pad * 2), pad, bodyTop + 82);
      }

      const headSz = Math.round((78 * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 ${headSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, W - pad * 2, 3);
      lines.forEach((line, i) => ctx.fillText(line, pad, bodyTop + 162 + i * (headSz * 1.12)));

      if (template.showSubtitle) {
        const subY = bodyTop + 162 + lines.length * (headSz * 1.12) + 26;
        ctx.fillStyle = template.muted;
        ctx.font = `400 28px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, W - pad * 2, 3);
        subLines.forEach((line, i) => ctx.fillText(line, pad, subY + i * 40));
      }

      // Bottom editorial colophon rule + CTA
      ctx.fillStyle = hexToRgba(template.foreground, 0.14);
      ctx.fillRect(pad, H - 118, W - pad * 2, 1.5);
      drawRoundedRect(ctx, pad, H - 92, 260, 50, 999);
      ctx.fillStyle = template.foreground;
      ctx.fill();
      ctx.fillStyle = template.background;
      ctx.font = `700 17px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.brandLabel.toUpperCase().slice(0, 20), pad + 130, H - 67);
      ctx.textAlign = "left";
    } else {
      // Landscape 16:9 / 1:1 — Left editorial panel (54%), Right full-bleed framed photograph (46%)
      const splitX = Math.round(W * 0.54);
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, W - splitX, H);
      ctx.clip();
      drawImageCoverInRect(ctx, photoSrc, splitX, 0, W - splitX, H, filterStr, 0.45);
      ctx.restore();

      // Subtle architectural frame inset inside the editorial half
      ctx.strokeStyle = hexToRgba(template.foreground, 0.12);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(52, 52, splitX - 104, H - 104);

      const padX = 104;
      const maxTextW = splitX - 180;

      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, padX, 118, 240, 42, 999);
        ctx.fillStyle = hexToRgba(template.accent, 0.14);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(template.accent, 0.5);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = template.accent;
        ctx.font = `700 16px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), padX + 120, 139);
        ctx.textAlign = "left";
      }

      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 21px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), maxTextW), padX, 224);
      }

      const headSz = Math.round(((W < 1200 ? 64 : 88) * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 ${headSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, maxTextW, 3);
      lines.forEach((line, i) => ctx.fillText(line, padX, 342 + i * (headSz * 1.12)));

      const ruleY = 342 + lines.length * (headSz * 1.12) + 22;
      ctx.fillStyle = template.accent;
      ctx.fillRect(padX, ruleY, 128, 4);

      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `400 28px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, maxTextW, 3);
        subLines.forEach((line, i) => ctx.fillText(line, padX, ruleY + 52 + i * 42));
      }

      // Signature bottom CTA pill
      drawRoundedRect(ctx, padX, H - 168, 290, 58, 999);
      ctx.fillStyle = template.foreground;
      ctx.fill();
      ctx.fillStyle = template.background;
      ctx.font = `700 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.brandLabel.toUpperCase().slice(0, 22), padX + 145, H - 139);
      ctx.textAlign = "left";

      // Floating architectural caption card overlapping the seam (classic DRIX Pro / Vogue touch!)
      drawGlassPlate(ctx, splitX - 36, H - 164, 340, 96, 12, template.background, 0.94);
      ctx.fillStyle = template.accent;
      ctx.fillRect(splitX - 36, H - 164, 6, 96);
      ctx.fillStyle = template.muted;
      ctx.font = `700 14px ${sansFont}`;
      ctx.fillText("CURATED EDITION", splitX - 10, H - 130);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 22px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.brandLabel, 290), splitX - 10, H - 96);
    }
  }

  // ── 3. KINFOLK / DRIX PRO ARCH PHOTO FRAME POSTER ─────────────────────
  else if (archetype === "arch-poster") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);
    const isPortrait = H > W;
    const photoSrc = template.featureImageDataUrl || template.backgroundImageDataUrl || "";

    if (isPortrait) {
      // Classic luxury arched window centered on upper-middle canvas with serif masthead & footer
      const frameMargin = 48;
      ctx.strokeStyle = hexToRgba(template.accent, 0.45);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(frameMargin, frameMargin, W - frameMargin * 2, H - frameMargin * 2);

      ctx.textAlign = "center";
      if (template.badgeText?.trim()) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 20px ${sansFont}`;
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 26), W / 2, 110);
      }

      // Centered Architectural Arch Photo Window
      const archW = Math.round(W * 0.64);
      const archH = Math.round(H * 0.48);
      const archX = Math.round((W - archW) / 2);
      const archY = 166;

      // Subtle double offset arch line (luxury print stationery look)
      ctx.save();
      drawArchPath(ctx, archX - 14, archY - 14, archW + 28, archH + 28);
      ctx.strokeStyle = hexToRgba(template.accent, 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      drawArchPath(ctx, archX, archY, archW, archH);
      ctx.clip();
      drawImageCoverInRect(ctx, photoSrc, archX, archY, archW, archH, filterStr, 0.3);
      ctx.restore();

      const textStart = archY + archH + 86;
      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 22px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 180), W / 2, textStart);
      }

      const titleSz = Math.round((84 * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 ${titleSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, W - 180, 2);
      lines.forEach((line, i) => ctx.fillText(line, W / 2, textStart + 82 + i * (titleSz * 1.1)));

      if (template.showSubtitle) {
        const subY = textStart + 82 + lines.length * (titleSz * 1.1) + 28;
        ctx.fillStyle = template.muted;
        ctx.font = `500 26px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, W - 200, 2);
        subLines.forEach((line, i) => ctx.fillText(line, W / 2, subY + i * 38));
      }

      // Bottom ornamental gold/accent divider & brand label
      ctx.fillStyle = template.accent;
      ctx.fillRect(W / 2 - 80, H - 122, 160, 3);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 20px ${sansFont}`;
      ctx.fillText(template.brandLabel.toUpperCase(), W / 2, H - 86);
      ctx.textAlign = "left";
    } else {
      // Landscape 16:9 / 1:1 Arch Poster: Right arched photo portal + Left luxury serif layout
      const frameMargin = 48;
      ctx.strokeStyle = hexToRgba(template.accent, 0.42);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(frameMargin, frameMargin, W - frameMargin * 2, H - frameMargin * 2);

      const archW = Math.round(W * 0.34);
      const archH = Math.round(H * 0.76);
      const archX = W - archW - 116;
      const archY = Math.round((H - archH) / 2);

      ctx.save();
      drawArchPath(ctx, archX - 16, archY - 16, archW + 32, archH + 32);
      ctx.strokeStyle = hexToRgba(template.accent, 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      drawArchPath(ctx, archX, archY, archW, archH);
      ctx.clip();
      drawImageCoverInRect(ctx, photoSrc, archX, archY, archW, archH, filterStr, 0.35);
      ctx.restore();

      const leftX = 116;
      const leftMaxW = archX - leftX - 84;
      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, leftX, 140, 250, 44, 999);
        ctx.fillStyle = hexToRgba(template.accent, 0.16);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(template.accent, 0.6);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = template.accent;
        ctx.font = `700 17px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), leftX + 125, 162);
        ctx.textAlign = "left";
      }

      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 24px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), leftMaxW), leftX, 258);
      }

      const titleSz = Math.round((96 * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 ${titleSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, leftMaxW, 3);
      lines.forEach((line, i) => ctx.fillText(line, leftX, 382 + i * (titleSz * 1.1)));

      const ruleY = 382 + lines.length * (titleSz * 1.1) + 28;
      ctx.fillStyle = template.accent;
      ctx.fillRect(leftX, ruleY, 140, 4);

      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `400 30px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, leftMaxW, 2);
        subLines.forEach((line, i) => ctx.fillText(line, leftX, ruleY + 56 + i * 44));
      }
    }
  }

  // ── 4. PODCAST GUEST PORTRAIT COVER (Spotify / Apple Podcasts / YouTube) ──
  else if (archetype === "podcast-cover") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Directional left dark vignette so typography is ultra-legible while right studio texture glows
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, hexToRgba(template.background, 0.88));
      grad.addColorStop(0.55, hexToRgba(template.background, 0.56));
      grad.addColorStop(1, hexToRgba(template.background, 0.28));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    const portraitSrc = template.featureImageDataUrl || template.backgroundImageDataUrl || "";
    const isSquare = Math.abs(W - H) < 80;

    if (isSquare) {
      // 1:1 Spotify / Apple Podcast Cover Art layout
      const portSize = 440;
      const px = W - portSize - 72;
      const py = 72;
      ctx.save();
      drawRoundedRect(ctx, px, py, portSize, portSize, 28);
      ctx.clip();
      drawImageCoverInRect(ctx, portraitSrc, px, py, portSize, portSize, filterStr, 0.2);
      ctx.restore();
      drawRoundedRect(ctx, px, py, portSize, portSize, 28);
      ctx.strokeStyle = hexToRgba(template.accent, 0.85);
      ctx.lineWidth = 4;
      ctx.stroke();

      // Episode pill top-left
      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, 72, 72, 230, 48, 999);
        ctx.fillStyle = template.accent;
        ctx.fill();
        ctx.fillStyle = "#0e0c0a";
        ctx.font = `800 18px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), 187, 96);
        ctx.textAlign = "left";
      }

      // Live audio waveform bars on left-middle
      for (let i = 0; i < 18; i++) {
        const wave = 0.25 + 0.75 * Math.abs(Math.sin(now / 190 + i * 0.55));
        const bh = Math.max(10, Math.round(wave * 66));
        drawRoundedRect(ctx, 72 + i * 16, 280 - bh / 2, 8, bh, 4);
        ctx.fillStyle = i % 3 === 0 ? template.accent : "rgba(255,255,255,0.65)";
        ctx.fill();
      }

      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 24px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 144), 72, 586);
      }
      const headSz = Math.round((102 * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `800 ${headSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, W - 144, 2);
      lines.forEach((line, i) => ctx.fillText(line, 72, 686 + i * (headSz * 1.04)));

      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `500 28px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.subtitle, W - 144), 72, H - 110);
      }
    } else {
      // 16:9 Widescreen Podcast Guest Portrait Feature Cover
      const portW = 540;
      const portH = 680;
      const portX = W - portW - 110;
      const portY = Math.round((H - portH) / 2);

      // Decorative layered accent offset frame behind guest portrait
      drawRoundedRect(ctx, portX + 20, portY + 20, portW, portH, 28);
      ctx.fillStyle = hexToRgba(template.accent, 0.22);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(template.accent, 0.65);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Clipped Guest Portrait
      ctx.save();
      drawRoundedRect(ctx, portX, portY, portW, portH, 28);
      ctx.clip();
      drawImageCoverInRect(ctx, portraitSrc, portX, portY, portW, portH, filterStr, 0.22);
      ctx.restore();
      drawRoundedRect(ctx, portX, portY, portW, portH, 28);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Floating live audio EQ pill at bottom of portrait
      drawGlassPlate(ctx, portX + 24, portY + portH - 86, portW - 48, 62, 14, "#0f0d0c", 0.88);
      for (let i = 0; i < 24; i++) {
        const wave = 0.25 + 0.75 * Math.abs(Math.sin(now / 180 + i * 0.55) * Math.cos(now / 340 - i * 0.25));
        const bh = Math.max(8, Math.round(wave * 34));
        drawRoundedRect(ctx, portX + 54 + i * 18, portY + portH - 55 - bh / 2, 7, bh, 4);
        ctx.fillStyle = i % 4 === 0 ? template.accent : "rgba(255,255,255,0.72)";
        ctx.fill();
      }

      // Left editorial column
      const lx = 112;
      const maxW = portX - lx - 72;

      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, lx, 168, 224, 46, 999);
        ctx.fillStyle = template.accent;
        ctx.fill();
        ctx.fillStyle = "#110e0c";
        ctx.font = `800 18px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), lx + 112, 191);
        ctx.textAlign = "left";
      }

      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 24px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), maxW), lx, 282);
      }

      const headSz = Math.round((88 * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `800 ${headSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, maxW, 3);
      lines.forEach((line, i) => ctx.fillText(line, lx, 396 + i * (headSz * 1.12)));

      const subY = 396 + lines.length * (headSz * 1.12) + 34;
      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `500 30px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, maxW, 2);
        subLines.forEach((line, i) => ctx.fillText(line, lx, subY + i * 44));
      }

      // Platform streaming strip
      ctx.fillStyle = hexToRgba(template.foreground, 0.16);
      ctx.fillRect(lx, H - 156, 460, 1.5);
      ctx.fillStyle = template.muted;
      ctx.font = `700 17px ${sansFont}`;
      ctx.fillText("YOUTUBE  ·  SPOTIFY  ·  APPLE PODCASTS", lx, H - 120);
    }
  }

  // ── 5. SWISS BRUTALIST / DRIX EXPRESS MODERNIST POSTER ────────────────
  else if (archetype === "swiss-poster") {
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, W, H);

    // Architectural Swiss grid lines
    ctx.strokeStyle = hexToRgba(template.foreground, 0.12);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.beginPath();
    ctx.moveTo(56, 176);
    ctx.lineTo(W - 56, 176);
    ctx.moveTo(56, H - 176);
    ctx.lineTo(W - 56, H - 176);
    ctx.moveTo(W * 0.62, 176);
    ctx.lineTo(W * 0.62, H - 176);
    ctx.stroke();

    // Top Swiss masthead strip
    ctx.fillStyle = template.accent;
    ctx.fillRect(56, 56, 260, 120);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 22px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText((template.badgeText || "EDITION 01").toUpperCase().slice(0, 16), 186, 116);
    ctx.textAlign = "left";

    if (template.showEyebrow) {
      ctx.fillStyle = template.foreground;
      ctx.font = `700 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 620), 356, 116);
    }

    // Left massive Swiss display typography
    const headSz = Math.round(((W < 1200 ? 84 : 114) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), W * 0.62 - 148, 3);
    lines.forEach((line, i) => ctx.fillText(line, 100, 326 + i * (headSz * 1.06)));

    // Right column framed duotone / B&W photograph
    const photoX = Math.round(W * 0.62) + 32;
    const photoY = 208;
    const photoW = W - photoX - 88;
    const photoH = H - 416;
    const photoSrc = template.featureImageDataUrl || template.backgroundImageDataUrl || "";
    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    drawImageCoverInRect(ctx, photoSrc, photoX, photoY, photoW, photoH, filterStr, 0.35);
    ctx.restore();

    // Bottom Swiss footer bar
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 28px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W * 0.62 - 120), 100, H - 116);
    }
    ctx.fillStyle = secondary;
    ctx.fillRect(W - 320, H - 146, 232, 60);
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 18px ${monoFont}`;
    ctx.textAlign = "center";
    ctx.fillText("LIVE · 2026", W - 204, H - 116);
    ctx.textAlign = "left";
  }

  // ── 6. VERTICAL 9:16 & 4:5 FULL-BLEED EDITORIAL STORY SPOTLIGHT ────────
  else if (archetype === "story-spotlight") {
    const photoSrc = template.backgroundImageDataUrl || template.featureImageDataUrl || "";
    if (!drawCoverPhoto(ctx, photoSrc, W, H, template.backgroundScrimOpacity ?? 18, template.background, filterStr)) {
      fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);
    }

    // Silky editorial bottom-up vignette so upper photography stays luminous & crisp
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(0, H * 0.36, 0, H);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.55, hexToRgba(template.background, lightTheme ? 0.55 : 0.62));
      grad.addColorStop(1, hexToRgba(template.background, lightTheme ? 0.94 : 0.96));
      ctx.fillStyle = grad;
      ctx.fillRect(0, H * 0.36, W, H * 0.64);
    }

    // Top Instagram/TikTok-style sleek progress hairline bars
    const segW = (W - 144) / 3;
    for (let i = 0; i < 3; i++) {
      drawRoundedRect(ctx, 64 + i * (segW + 8), 52, segW, 4, 2);
      ctx.fillStyle = i === 0 ? template.foreground : hexToRgba(template.foreground, 0.3);
      ctx.fill();
    }

    // Top pill badge
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 64, 96, 224, 46, 999);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), 176, 119);
      ctx.textAlign = "left";
    }

    // Bottom editorial stack
    const baseBottom = H - 150;
    const headSz = Math.round(((H > 1500 ? 104 : 88) * template.titleScale) / 100);
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W - 140, 3);
    const titleBlockH = lines.length * (headSz * 1.08);
    const titleStartY = baseBottom - 160 - titleBlockH;

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 140), 70, titleStartY - 46);
    }

    ctx.font = `800 ${headSz}px ${fontFamily}`;
    lines.forEach((line, i) => {
      const ly = titleStartY + i * (headSz * 1.08);
      if (!lightTheme) {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillText(line, 73, ly + 4);
      }
      ctx.fillStyle = template.foreground;
      ctx.fillText(line, 70, ly);
    });

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 30px ${sansFont}`;
      const subLines = wrapLines(ctx, template.subtitle, W - 140, 2);
      subLines.forEach((line, i) => ctx.fillText(line, 70, titleStartY + titleBlockH + 22 + i * 42));
    }

    // Tactile frosted bottom CTA bar
    drawRoundedRect(ctx, 70, H - 118, W - 140, 68, 999);
    ctx.fillStyle = template.foreground;
    ctx.fill();
    ctx.fillStyle = template.background;
    ctx.font = `700 22px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText(template.brandLabel.toUpperCase().slice(0, 26), W / 2, H - 84);
    ctx.textAlign = "left";
  }

  // ── 7. CINEMA / NETFLIX / CONCERT DRAMATIC MOVIE POSTER ────────────────
  else if (archetype === "movie-poster") {
    const photoSrc = template.backgroundImageDataUrl || template.featureImageDataUrl || "";
    if (!drawCoverPhoto(ctx, photoSrc, W, H, template.backgroundScrimOpacity ?? 30, template.background, filterStr)) {
      fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);
    }

    if (typeof ctx.createLinearGradient === "function") {
      const topFade = ctx.createLinearGradient(0, 0, 0, H * 0.35);
      topFade.addColorStop(0, hexToRgba(template.background, 0.72));
      topFade.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = topFade;
      ctx.fillRect(0, 0, W, H * 0.35);

      const botFade = ctx.createLinearGradient(0, H * 0.38, 0, H);
      botFade.addColorStop(0, "rgba(0,0,0,0)");
      botFade.addColorStop(0.55, hexToRgba(template.background, 0.7));
      botFade.addColorStop(1, hexToRgba(template.background, 0.96));
      ctx.fillStyle = botFade;
      ctx.fillRect(0, H * 0.38, W, H * 0.62);
    }

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, W / 2 - 140, 82, 280, 44, 6);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), W / 2, 104);
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 260), W / 2, H * 0.56);
    }

    const heroSz = Math.round(((W < 1200 ? 110 : 148) * template.titleScale) / 100);
    ctx.font = `800 ${heroSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), W - 220, 2);
    lines.forEach((line, i) => {
      const ly = H * 0.68 + i * (heroSz * 1.0);
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillText(line, W / 2 + 4, ly + 8);
      ctx.fillStyle = template.foreground;
      ctx.fillText(line, W / 2, ly);
    });

    // Cinema accent rule
    ctx.fillStyle = template.accent;
    ctx.fillRect(W / 2 - 160, H - 168, 320, 4);

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle.toUpperCase(), W - 220), W / 2, H - 118);
    }
    ctx.textAlign = "left";
  }

  // ── 8. EDITORIAL MAGAZINE / CHAPTER SLATE ──────────────────────────────
  else if (archetype === "editorial-magazine") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Directional left fade when using a studio photograph so right side shines
    if (template.backgroundImageDataUrl && typeof ctx.createLinearGradient === "function") {
      const fade = ctx.createLinearGradient(0, 0, W * 0.72, 0);
      fade.addColorStop(0, hexToRgba(template.background, 0.88));
      fade.addColorStop(0.65, hexToRgba(template.background, 0.45));
      fade.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.strokeStyle = hexToRgba(template.foreground, 0.14);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    drawRoundedRect(ctx, 118, H * 0.22, 9, H * 0.54, 5);
    ctx.fillStyle = template.accent;
    ctx.fill();

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 168, H * 0.24, 240, 44, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.18);
      ctx.fill();
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = template.accent;
      ctx.font = `800 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), 288, H * 0.24 + 22);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W * 0.62), 168, H * 0.34);
    }

    const headlineSize = Math.round(((W < 1200 ? 78 : 96) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${headlineSize}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W * 0.6, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, 168, H * 0.46 + idx * (headlineSize * 1.12));
    });

    const subY = H * 0.46 + lines.length * (headlineSize * 1.12) + 34;
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 34px ${sansFont}`;
      const subLines = wrapLines(ctx, template.subtitle, W * 0.56, 2);
      subLines.forEach((line, idx) => ctx.fillText(line, 168, subY + idx * 46));
    }

    ctx.fillStyle = template.accent;
    ctx.fillRect(168, H - 140, 260, 5);
    ctx.fillStyle = secondary;
    ctx.fillRect(436, H - 140, 100, 5);
  }

  // ── 9. SPORTS ESPN PRO SCOREBUG ────────────────────────────────────────
  else if (archetype === "sports-espn") {
    const home = (template.homeTeam || "HOME").toUpperCase().slice(0, 14);
    const away = (template.awayTeam || "AWAY").toUpperCase().slice(0, 14);
    const homeScore = template.homeScore ?? 0;
    const awayScore = template.awayScore ?? 0;
    const boxW = 1320;
    const boxH = 148;
    const boxX = (W - boxW) / 2;
    const boxY = 58;

    drawGlassPlate(ctx, boxX, boxY, boxW, boxH, 14, template.background, 0.95);

    drawRoundedRect(ctx, boxX + 24, boxY - 22, 420, 34, 6);
    ctx.fillStyle = "#121824";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = template.muted;
    ctx.font = `700 16px ${sansFont}`;
    ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 390), boxX + 40, boxY - 5);

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, boxX + boxW - 210, boxY - 22, 186, 34, 6);
      ctx.fillStyle = "#ed1c2b";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 16px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 14), boxX + boxW - 117, boxY - 5);
      ctx.textAlign = "left";
    }

    ctx.fillStyle = template.accent;
    ctx.fillRect(boxX, boxY, 16, boxH);
    drawRoundedRect(ctx, boxX + 34, boxY + 34, 78, 78, 16);
    ctx.fillStyle = hexToRgba(template.accent, 0.22);
    ctx.fill();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 32px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText(home.slice(0, 2), boxX + 73, boxY + 75);

    ctx.textAlign = "left";
    ctx.fillStyle = template.foreground;
    ctx.font = `800 40px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, home, 280), boxX + 132, boxY + 75);

    drawSlantedBar(ctx, boxX + 430, boxY + 24, 122, 98, 10);
    ctx.fillStyle = template.accent;
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 54px ${monoFont}`;
    ctx.fillText(String(homeScore), boxX + 491, boxY + 75);

    drawRoundedRect(ctx, boxX + 568, boxY + 32, 184, 52, 8);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 26px ${monoFont}`;
    ctx.fillText((template.matchClock || "45:00").slice(0, 12), boxX + 660, boxY + 59);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `700 15px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle.toUpperCase(), 240), boxX + 660, boxY + 114);
    }

    drawSlantedBar(ctx, boxX + 768, boxY + 24, 122, 98, 10);
    ctx.fillStyle = secondary;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 54px ${monoFont}`;
    ctx.fillText(String(awayScore), boxX + 829, boxY + 75);

    ctx.textAlign = "right";
    ctx.fillStyle = template.foreground;
    ctx.font = `800 40px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, away, 280), boxX + boxW - 132, boxY + 75);

    drawRoundedRect(ctx, boxX + boxW - 112, boxY + 34, 78, 78, 16);
    ctx.fillStyle = hexToRgba(secondary, 0.22);
    ctx.fill();
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 32px ${fontFamily}`;
    ctx.fillText(away.slice(0, 2), boxX + boxW - 73, boxY + 75);
    ctx.fillStyle = secondary;
    ctx.fillRect(boxX + boxW - 16, boxY, 16, boxH);
    ctx.textAlign = "left";
  }

  // ── 10. SPORTS VERSUS MATCHUP PROMO (Stadium Photo + 45° Team Wash) ────
  else if (archetype === "sports-versus") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.56, 0);
    ctx.lineTo(W * 0.44, H);
    ctx.lineTo(0, H);
    ctx.closePath?.();
    ctx.fillStyle = hexToRgba(template.accent, 0.28);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W * 0.56, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(W * 0.44, H);
    ctx.closePath?.();
    ctx.fillStyle = hexToRgba(secondary, 0.28);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W * 0.56, 0);
    ctx.lineTo(W * 0.44, H);
    ctx.stroke();

    ctx.fillStyle = "#0a0d14";
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 62px ${fontFamily}`;
    ctx.fillText("VS", W / 2, H / 2 + 3);

    if (template.showEyebrow) {
      drawRoundedRect(ctx, W / 2 - 300, 88, 600, 52, 999);
      ctx.fillStyle = "rgba(10,13,20,0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.24)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 540), W / 2, 114);
    }

    const home = (template.homeTeam || "TEAM A").toUpperCase();
    const away = (template.awayTeam || "TEAM B").toUpperCase();
    const teamSz = Math.round((106 * template.titleScale) / 100);
    ctx.fillStyle = template.accent;
    ctx.fillRect(128, H / 2 - 110, 140, 10);
    ctx.textAlign = "left";
    ctx.font = `800 ${teamSz}px ${fontFamily}`;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillText(fittedText(ctx, home, W * 0.36), 132, H / 2 - 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(fittedText(ctx, home, W * 0.36), 128, H / 2 - 18);

    ctx.fillStyle = secondary;
    ctx.fillRect(W - 268, H / 2 - 110, 140, 10);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillText(fittedText(ctx, away, W * 0.36), W - 124, H / 2 - 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(fittedText(ctx, away, W * 0.36), W - 128, H / 2 - 18);

    if (template.showSubtitle) {
      drawGlassPlate(ctx, W / 2 - 480, H - 178, 960, 82, 12, "#0a0e16", 0.9);
      ctx.textAlign = "center";
      ctx.fillStyle = template.foreground;
      ctx.font = `700 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 900), W / 2, H - 137);
    }
    ctx.textAlign = "left";
  }

  // ── 11. CINEMATIC WORSHIP / SANCTUARY (Sunlit Cathedral + Serif) ───────
  else if (archetype === "worship-cinematic") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Warm cinematic radial vignette keeping center golden light visible
    if (typeof ctx.createRadialGradient === "function") {
      const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.18, W / 2, H / 2, W * 0.68);
      vig.addColorStop(0, "rgba(0,0,0,0.12)");
      vig.addColorStop(1, "rgba(0,0,0,0.72)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle floating golden dust motes
    for (let i = 0; i < 12; i++) {
      const px = ((i * 183 + now * 0.007 * ((i % 3) + 1)) % (W + 120)) - 60;
      const py = ((i * 127 + Math.sin(now / 1700 + i) * 28) % H + H) % H;
      const r = 6 + (i % 3) * 8;
      ctx.fillStyle = hexToRgba(template.accent, 0.08 + (i % 3) * 0.03);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate double-hairline editorial sanctuary border (NO heavy dark card hiding the cathedral!)
    ctx.strokeStyle = hexToRgba(template.accent, 0.55);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(84, 84, W - 168, H - 168);
    ctx.strokeStyle = hexToRgba(template.accent, 0.22);
    ctx.strokeRect(98, 98, W - 196, H - 196);

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, W / 2 - 165, 224, 330, 42, 999);
      ctx.fillStyle = "rgba(15,12,8,0.62)";
      ctx.fill();
      ctx.strokeStyle = hexToRgba(template.accent, 0.75);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = template.accent;
      ctx.font = `700 17px ${sansFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 24), W / 2, 245);
    }

    // Ornamental diamond divider
    ctx.strokeStyle = hexToRgba(template.accent, 0.85);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 260, 314);
    ctx.lineTo(W / 2 - 20, 314);
    ctx.moveTo(W / 2 + 20, 314);
    ctx.lineTo(W / 2 + 260, 314);
    ctx.stroke();
    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.moveTo(W / 2, 305);
    ctx.lineTo(W / 2 + 9, 314);
    ctx.lineTo(W / 2, 323);
    ctx.lineTo(W / 2 - 9, 314);
    ctx.closePath?.();
    ctx.fill();

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 25px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 360), W / 2, 386);
    }

    const titleSz = Math.round((118 * template.titleScale) / 100);
    ctx.font = `700 ${titleSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W - 320, 2);
    lines.forEach((line, i) => {
      const ly = template.titleY + i * (titleSz * 1.08);
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.fillText(line, W / 2 + 3, ly + 6);
      ctx.fillStyle = template.foreground;
      ctx.fillText(line, W / 2, ly);
    });

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 30px ${sansFont}`;
      const subY = template.titleY + lines.length * (titleSz * 1.08) + 32;
      const subLines = wrapLines(ctx, template.subtitle, W - 400, 2);
      subLines.forEach((line, i) => ctx.fillText(line, W / 2, subY + i * 44));
    }
    ctx.textAlign = "left";
  }

  // ── 12. WORSHIP LYRICS LOWER-THIRD ─────────────────────────────────────
  else if (archetype === "worship-lyrics") {
    if (typeof ctx.createLinearGradient === "function") {
      const scrim = ctx.createLinearGradient(0, H * 0.62, 0, H);
      scrim.addColorStop(0, "rgba(0,0,0,0)");
      scrim.addColorStop(0.45, hexToRgba(template.background, 0.68));
      scrim.addColorStop(1, hexToRgba(template.background, 0.94));
      ctx.fillStyle = scrim;
      ctx.fillRect(0, H * 0.62, W, H * 0.38);
    } else {
      ctx.fillStyle = hexToRgba(template.background, 0.85);
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    }

    ctx.textAlign = "center";
    if (template.showEyebrow) {
      drawRoundedRect(ctx, W / 2 - 220, H - 266, 440, 34, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.2);
      ctx.fill();
      ctx.fillStyle = template.accent;
      ctx.font = `700 17px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 400), W / 2, H - 249);
    }

    const lyricSz = Math.round((62 * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `700 ${lyricSz}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, W - 220), W / 2, H - 178);

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 38px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - 220), W / 2, H - 110);
    }

    ctx.fillStyle = template.accent;
    ctx.fillRect(W / 2 - 140, H - 56, 280, 4);
    ctx.textAlign = "left";
  }

  // ── 13. PODCAST STUDIO GLASS CARD + PORTRAIT AVATAR + LIVE EQ ──────────
  else if (archetype === "podcast-studio") {
    const cardX = 88;
    const cardY = Math.max(520, Math.min(H - 270, template.titleY));
    const cardW = 1280;
    const cardH = 216;

    drawGlassPlate(ctx, cardX, cardY, cardW, cardH, 20, template.background, 0.92);

    const cx = cardX + 114;
    const cy = cardY + cardH / 2;
    if (template.featureImageDataUrl) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 68, 0, Math.PI * 2);
      ctx.clip();
      drawImageCoverInRect(ctx, template.featureImageDataUrl, cx - 68, cy - 68, 136, 136, filterStr, 0.22);
      ctx.restore();
    } else {
      ctx.fillStyle = hexToRgba(template.accent, 0.22);
      ctx.beginPath();
      ctx.arc(cx, cy, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = template.foreground;
      ctx.font = `800 50px ${fontFamily}`;
      ctx.fillText((template.title.trim().slice(0, 1) || "D").toUpperCase(), cx, cy + 2);
      ctx.textAlign = "left";
    }
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.stroke();

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, cardX + 216, cardY - 20, 148, 36, 999);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 16px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 14), cardX + 290, cardY - 2);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 21px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 760), cardX + 216, cardY + 58);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${(56 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, 760), cardX + 216, cardY + 118);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 760), cardX + 216, cardY + 170);
    }

    const eqStartX = cardX + cardW - 224;
    const eqBaseY = cardY + cardH / 2;
    for (let i = 0; i < 14; i++) {
      const wave = 0.25 + 0.75 * Math.abs(Math.sin(now / 180 + i * 0.65) * Math.cos(now / 320 - i * 0.35));
      const barH = Math.max(12, Math.round(wave * 88));
      drawRoundedRect(ctx, eqStartX + i * 13, eqBaseY - barH / 2, 7, barH, 4);
      ctx.fillStyle = i % 3 === 0 ? template.accent : hexToRgba(template.foreground, 0.55);
      ctx.fill();
    }
  }

  // ── 14. DUAL-CAMERA PODCAST STUDIO FRAME (Transparent Cutouts) ─────────
  else if (archetype === "podcast-dual-frame") {
    ctx.fillStyle = hexToRgba(template.background, 0.94);
    ctx.fillRect(0, 0, W, 118);
    ctx.fillRect(0, H - 156, W, 156);
    ctx.fillRect(0, 118, 48, H - 274);
    ctx.fillRect(W - 48, 118, 48, H - 274);
    ctx.fillRect(W / 2 - 14, 118, 28, H - 274);

    const camW = W / 2 - 62;
    const camH = H - 274;
    ctx.strokeStyle = hexToRgba(template.accent, 0.85);
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 118, camW, camH);
    ctx.strokeStyle = hexToRgba(secondary, 0.85);
    ctx.strokeRect(W / 2 + 14, 118, camW, camH);

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 48, 36, 156, 44, 999);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 14), 126, 59);
      ctx.textAlign = "left";
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `800 32px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, 960), 226, 59);

    drawGlassPlate(ctx, 48, H - 134, 420, 92, 12, "#141924", 0.96);
    ctx.fillStyle = template.accent;
    ctx.fillRect(48, H - 134, 8, 92);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 28px ${sansFont}`;
    ctx.fillText(fittedText(ctx, template.homeTeam || "HOST", 370), 76, H - 96);
    ctx.fillStyle = template.muted;
    ctx.font = `600 18px ${sansFont}`;
    ctx.fillText("STUDIO CAM A", 76, H - 64);

    drawGlassPlate(ctx, W / 2 + 14, H - 134, 420, 92, 12, "#141924", 0.96);
    ctx.fillStyle = secondary;
    ctx.fillRect(W / 2 + 14, H - 134, 8, 92);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 28px ${sansFont}`;
    ctx.fillText(fittedText(ctx, template.awayTeam || "GUEST", 370), W / 2 + 42, H - 96);
    ctx.fillStyle = template.muted;
    ctx.font = `600 18px ${sansFont}`;
    ctx.fillText("STUDIO CAM B", W / 2 + 42, H - 64);

    if (template.showSubtitle) {
      ctx.textAlign = "right";
      ctx.fillStyle = template.muted;
      ctx.font = `600 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 460), W - 56, H - 88);
      ctx.textAlign = "left";
    }
  }

  // ── 15. ORBITAL RING LIVESTREAM COUNTDOWN ──────────────────────────────
  else if (archetype === "countdown-orbital") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    const cx = W / 2;
    const cy = H / 2 - 14;
    const ringR = Math.min(W, H) * 0.31;

    ctx.strokeStyle = hexToRgba(template.foreground, 0.14);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    let sweepFraction = ((now / 1000) % 60) / 60;
    if (template.liveCountdownEndMs && template.liveCountdownTotalSec) {
      const remSec = Math.max(0, (template.liveCountdownEndMs - now) / 1000);
      sweepFraction = Math.max(0.02, Math.min(1, remSec / template.liveCountdownTotalSec));
    }
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sweepFraction);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(secondary, 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR - 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, cx - 150, cy - ringR - 72, 300, 44, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.24);
      ctx.fill();
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 22), cx, cy - ringR - 50);
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 28px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 620), cx, cy - 122);
    }

    const clockDisplay = formatCountdownRemaining(template.liveCountdownEndMs, now, template.title);
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${Math.round((186 * template.titleScale) / 100)}px ${monoFont}`;
    ctx.fillText(fittedText(ctx, clockDisplay, ringR * 1.9), cx, cy + 8);

    ctx.fillStyle = template.accent;
    ctx.fillRect(cx - 110, cy + 114, 220, 5);

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 30px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - 260), cx, cy + ringR + 68);
    }
    ctx.textAlign = "left";
  }

  // ── 16. SOCIAL EDITORIAL PROMO CARD ────────────────────────────────────
  else if (archetype === "social-editorial") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    const pad = Math.round(W * 0.065);
    const cardW = W > 1400 ? Math.round(W * 0.56) : W - pad * 2;
    const cardH = H - pad * 2;
    drawGlassPlate(ctx, pad, pad, cardW, cardH, 28, template.background, 0.84);

    ctx.fillStyle = template.accent;
    ctx.fillRect(pad + 52, pad + 56, 110, 8);
    ctx.fillStyle = secondary;
    ctx.fillRect(pad + 172, pad + 56, 46, 8);

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, pad + 52, pad + 96, 240, 46, 999);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), pad + 172, pad + 120);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 ${W < 1200 ? 26 : 26}px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), cardW - 104), pad + 52, pad + 194);
    }

    const headSz = Math.round(((W < 1200 ? 82 : 84) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, cardW - 104, 3);
    lines.forEach((line, i) => ctx.fillText(line, pad + 52, H * 0.42 + i * (headSz * 1.1)));

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 ${W < 1200 ? 30 : 30}px ${sansFont}`;
      const subY = H * 0.42 + lines.length * (headSz * 1.1) + 38;
      const subLines = wrapLines(ctx, template.subtitle, cardW - 104, 2);
      subLines.forEach((line, i) => ctx.fillText(line, pad + 52, subY + i * 44));
    }

    drawRoundedRect(ctx, pad + 52, H - pad - 118, 320, 64, 999);
    ctx.fillStyle = template.accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 20px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText(template.brandLabel.toUpperCase().slice(0, 22), pad + 212, H - pad - 86);
    ctx.textAlign = "left";
  }

  // ── 17. VIRAL PULL-QUOTE / SCRIPTURE CARD (Light Travertine or Dark) ───
  else if (archetype === "social-quote") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    const pad = Math.round(W * 0.08);
    // Editorial double-hairline architectural frame (transparent so travertine/botanical shadows shine!)
    ctx.strokeStyle = hexToRgba(template.foreground, lightTheme ? 0.22 : 0.2);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    ctx.fillStyle = hexToRgba(template.accent, lightTheme ? 0.28 : 0.34);
    ctx.font = `700 240px ${fontFamily}`;
    ctx.fillText("“", pad + 48, pad + 178);

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, W - pad - 246, pad + 44, 196, 38, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.14);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(template.accent, 0.5);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = template.accent;
      ctx.font = `700 15px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), W - pad - 148, pad + 63);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - pad * 2 - 300), pad + 64, pad + 64);
    }

    const qSize = Math.round(((W < 1200 ? 68 : 82) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `700 ${qSize}px ${fontFamily}`;
    const qLines = wrapLines(ctx, `“${template.title}”`, W - pad * 2 - 140, 4);
    const startY = H * 0.45 - (qLines.length - 1) * qSize * 0.45;
    qLines.forEach((line, i) => ctx.fillText(line, pad + 68, startY + i * (qSize * 1.18)));

    const footY = H - pad - 104;
    ctx.fillStyle = template.accent;
    ctx.fillRect(pad + 68, footY - 24, 6, 52);
    if (template.showSubtitle) {
      ctx.fillStyle = template.foreground;
      ctx.font = `600 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - pad * 2 - 180), pad + 96, footY + 2);
    }
  }

  // ── 18. AUDIENCE Q&A SPOTLIGHT OVERLAY ─────────────────────────────────
  else if (archetype === "qa-spotlight") {
    const cardW = 1360;
    const cardH = 248;
    const cardX = (W - cardW) / 2;
    const cardY = Math.max(460, Math.min(H - 290, template.titleY));

    drawGlassPlate(ctx, cardX, cardY, cardW, cardH, 22, template.background, 0.93);
    ctx.fillStyle = template.accent;
    ctx.fillRect(cardX + 36, cardY, 260, 6);

    drawRoundedRect(ctx, cardX + 36, cardY - 24, 220, 44, 999);
    ctx.fillStyle = template.accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 18px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText((template.badgeText || "VIEWER Q&A").toUpperCase().slice(0, 18), cardX + 146, cardY - 2);
    ctx.textAlign = "left";

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, cardW - 320), cardX + 276, cardY + 38);
    }

    const qSz = Math.round((44 * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `700 ${qSz}px ${fontFamily}`;
    const qLines = wrapLines(ctx, template.title, cardW - 96, 2);
    qLines.forEach((line, i) => ctx.fillText(line, cardX + 48, cardY + 108 + i * (qSz * 1.18)));

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, cardW - 96), cardX + 48, cardY + cardH - 36);
    }
  }

  // ── 19. LIVE SCHEDULE / 3-SLOT AGENDA BOARD ────────────────────────────
  else if (archetype === "schedule-agenda") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 110, 112, 240, 44, 999);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 17px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), 230, 134);
      ctx.textAlign = "left";
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 1100), 110, 204);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${Math.round((82 * template.titleScale) / 100)}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, 1260), 110, 286);

    const parts = template.subtitle.split("|").map(s => s.trim()).filter(Boolean);
    const items: Array<{ time: string; label: string }> = [];
    for (let i = 0; i < parts.length; i += 2) {
      if (parts[i + 1]) items.push({ time: parts[i], label: parts[i + 1] });
      else items.push({ time: `0${items.length + 1}`, label: parts[i] });
    }
    if (!items.length) {
      items.push({ time: "09:00", label: "Opening Session" }, { time: "10:30", label: "Main Presentation" }, { time: "12:00", label: "Live Q&A" });
    }

    items.slice(0, 4).forEach((row, idx) => {
      const y = 386 + idx * 146;
      const isFirst = idx === 0;
      const cardBg = lightTheme ? "#ffffff" : isFirst ? "#171f2e" : template.background;
      drawGlassPlate(ctx, 110, y, W - 220, 120, 16, cardBg, lightTheme ? 0.92 : 0.88);
      ctx.fillStyle = isFirst ? template.accent : hexToRgba(secondary, 0.78);
      ctx.fillRect(110, y, 10, 120);

      drawRoundedRect(ctx, 152, y + 32, 210, 56, 10);
      ctx.fillStyle = isFirst ? template.accent : lightTheme ? "rgba(15,20,30,0.08)" : "rgba(255,255,255,0.09)";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = isFirst ? "#ffffff" : template.foreground;
      ctx.font = `800 24px ${monoFont}`;
      ctx.fillText(row.time.slice(0, 12), 257, y + 60);

      ctx.textAlign = "left";
      ctx.fillStyle = template.foreground;
      ctx.font = `700 36px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, row.label, W - 640), 394, y + 60);

      if (isFirst) {
        drawRoundedRect(ctx, W - 290, y + 40, 146, 40, 999);
        ctx.fillStyle = hexToRgba(template.accent, 0.18);
        ctx.fill();
        ctx.fillStyle = template.accent;
        ctx.font = `800 16px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText("UP NEXT", W - 217, y + 60);
        ctx.textAlign = "left";
      }
    });
  }

  // ── 20. YOUTUBE / CREATOR HIGH-IMPACT COVER (Camera Shines on Right!) ──
  else if (archetype === "youtube-impact") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Directional left dark gradient so the cinema camera on the right remains bright & razor-sharp
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(0, 0, W * 0.68, 0);
      grad.addColorStop(0, "rgba(7,8,12,0.92)");
      grad.addColorStop(0.62, "rgba(7,8,12,0.58)");
      grad.addColorStop(1, "rgba(7,8,12,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    if (template.badgeText?.trim()) {
      drawSlantedBar(ctx, 108, 152, 324, 58, 16);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#100d0a";
      ctx.font = `900 24px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), 270, 182);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.muted;
      ctx.font = `700 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W * 0.56), 112, 260);
    }

    const bigSz = Math.round((148 * template.titleScale) / 100);
    ctx.font = `800 ${bigSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), W * 0.54, 3);
    lines.forEach((line, i) => {
      const ly = 398 + i * (bigSz * 0.96);
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillText(line, 118, ly + 8);
      ctx.fillStyle = i === 1 ? template.accent : template.foreground;
      ctx.fillText(line, 112, ly);
    });

    if (template.showSubtitle) {
      drawGlassPlate(ctx, 112, H - 196, Math.min(W * 0.56, 1020), 82, 12, "#0d1119", 0.88);
      ctx.fillStyle = template.accent;
      ctx.fillRect(112, H - 196, 10, 82);
      ctx.fillStyle = template.foreground;
      ctx.font = `600 28px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 960), 146, H - 155);
    }
  }

  // ── 21. VOGUE / GQ / TIME MAGAZINE MASTHEAD COVER ──────────────────────
  else if (archetype === "magazine-cover") {
    const photoSrc = template.backgroundImageDataUrl || template.featureImageDataUrl || "";
    if (!drawCoverPhoto(ctx, photoSrc, W, H, template.backgroundScrimOpacity ?? 22, template.background, filterStr)) {
      fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);
    }

    // Subtle top & bottom editorial readability wash
    if (typeof ctx.createLinearGradient === "function") {
      const topW = ctx.createLinearGradient(0, 0, 0, H * 0.34);
      topW.addColorStop(0, hexToRgba(template.background, 0.78));
      topW.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = topW;
      ctx.fillRect(0, 0, W, H * 0.34);

      const botW = ctx.createLinearGradient(0, H * 0.52, 0, H);
      botW.addColorStop(0, "rgba(0,0,0,0)");
      botW.addColorStop(1, hexToRgba(template.background, 0.92));
      ctx.fillStyle = botW;
      ctx.fillRect(0, H * 0.52, W, H * 0.48);
    }

    // Giant edge-to-edge Magazine Masthead across top
    ctx.textAlign = "center";
    const mastSz = Math.round(W * (W < 1200 ? 0.145 : 0.105));
    ctx.font = `800 ${mastSz}px ${fontFamily}`;
    drawStyledCanvasText(ctx, template.brandLabel.toUpperCase().slice(0, 14), W / 2, mastSz * 0.74, {
      color: template.foreground,
      accent: template.accent,
      effect: template.textEffect || "lift",
      fontSize: mastSz
    });
    ctx.fillStyle = hexToRgba(template.foreground, 0.5);
    ctx.fillRect(68, mastSz * 1.24, W - 136, 2);

    // Left cover story callout + Right issue tag
    ctx.textAlign = "left";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 68, mastSz * 1.38, 224, 40, 4);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 17px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), 180, mastSz * 1.38 + 20);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 160), 68, H * 0.68);
    }

    const headSz = Math.round(((W < 1200 ? 84 : 104) * template.titleScale) / 100);
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W - 340, 2);
    lines.forEach((line, i) => {
      drawStyledCanvasText(ctx, line, 68, H * 0.77 + i * (headSz * 1.06), {
        color: template.foreground,
        accent: template.accent,
        effect: template.textEffect || "lift",
        fontSize: headSz
      });
    });

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - 360), 68, H - 72);
    }

    // Authentic magazine barcode box bottom-right
    const bcX = W - 210;
    const bcY = H - 140;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bcX, bcY, 142, 82);
    ctx.fillStyle = "#111111";
    for (let b = 0; b < 24; b++) {
      const bw = b % 3 === 0 ? 4 : 2;
      ctx.fillRect(bcX + 12 + b * 5, bcY + 10, bw, 50);
    }
    ctx.font = `700 12px ${monoFont}`;
    ctx.textAlign = "center";
    ctx.fillText("2026 · VOL 04", bcX + 71, bcY + 72);
    ctx.textAlign = "left";
  }

  // ── 22. DRIX MULTI-POLAROID / SCRAPBOOK COLLAGE ───────────────────────
  else if (archetype === "polaroid-collage") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);
    // Strictly ONE photo per poster: primary polaroid shows the single image; secondary overlapping card is a crisp editorial stamp note.
    const singlePhoto = template.featureImageDataUrl || template.backgroundImageDataUrl || "";

    const drawNoteCard = (cx: number, cy: number, pw: number, ph: number, rotDeg: number, heading: string, caption: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rotDeg * Math.PI) / 180);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(-pw / 2 + 12, -ph / 2 + 16, pw, ph);
      ctx.fillStyle = template.accent;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(-pw / 2 + 22, -ph / 2 + 22, pw - 44, ph - 102);
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-pw / 2 + 22, -ph / 2 + 22, pw - 44, ph - 102);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 30px ${fontFamily}`;
      const noteLines = wrapLines(ctx, heading.toUpperCase(), pw - 76, 3);
      noteLines.forEach((l, i) => ctx.fillText(l, 0, -40 + i * 40));
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = `600 19px ${monoFont}`;
      ctx.fillText(fittedText(ctx, caption.toUpperCase(), pw - 52), 0, ph / 2 - 42);
      ctx.restore();
    };

    const drawPolaroid = (cx: number, cy: number, pw: number, ph: number, rotDeg: number, src: string, caption: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rotDeg * Math.PI) / 180);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(-pw / 2 + 12, -ph / 2 + 16, pw, ph);
      ctx.fillStyle = "#fcfaf6";
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      const pad = 22;
      const imgH = ph - 102;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-pw / 2 + pad, -ph / 2 + pad, pw - pad * 2, imgH);
      ctx.clip();
      drawImageCoverInRect(ctx, src, -pw / 2 + pad, -ph / 2 + pad, pw - pad * 2, imgH, filterStr, 0.35);
      ctx.restore();
      ctx.fillStyle = hexToRgba(template.accent, 0.42);
      ctx.fillRect(-52, -ph / 2 - 14, 104, 28);
      ctx.fillStyle = "#26211c";
      ctx.font = `600 22px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(fittedText(ctx, caption, pw - 44), 0, ph / 2 - 36);
      ctx.restore();
    };

    if (H > W) {
      drawNoteCard(W * 0.66, H * 0.44, 410, 490, 5, template.eyebrow || template.brandLabel, template.brandLabel);
      drawPolaroid(W * 0.36, H * 0.33, 470, 560, -6, singlePhoto, template.badgeText || "EDITION 01");
      ctx.textAlign = "center";
      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 24px ${sansFont}`;
        ctx.fillText(template.eyebrow.toUpperCase(), W / 2, H * 0.72);
      }
      const tSz = Math.round((84 * template.titleScale) / 100);
      ctx.font = `700 ${tSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, W - 160, 2);
      lines.forEach((l, i) => drawStyledCanvasText(ctx, l, W / 2, H * 0.79 + i * (tSz * 1.08), {
        color: template.foreground, accent: template.accent, effect: template.textEffect || "none", fontSize: tSz
      }));
      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `500 28px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.subtitle, W - 180), W / 2, H - 90);
      }
      ctx.textAlign = "left";
    } else {
      drawNoteCard(W * 0.82, H * 0.57, 390, 460, 6, template.eyebrow || template.brandLabel, template.brandLabel);
      drawPolaroid(W * 0.65, H * 0.46, 460, 540, -5, singlePhoto, template.badgeText || "FRAME 01");
      const lx = 104;
      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, lx, 168, 224, 42, 999);
        ctx.fillStyle = template.accent;
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 17px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), lx + 112, 189);
        ctx.textAlign = "left";
      }
      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 24px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W * 0.44), lx, 272);
      }
      const tSz = Math.round((92 * template.titleScale) / 100);
      ctx.font = `700 ${tSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, W * 0.44, 3);
      lines.forEach((l, i) => drawStyledCanvasText(ctx, l, lx, 386 + i * (tSz * 1.12), {
        color: template.foreground, accent: template.accent, effect: template.textEffect || "none", fontSize: tSz
      }));
      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `500 28px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, W * 0.44, 2);
        subLines.forEach((l, i) => ctx.fillText(l, lx, H - 200 + i * 40));
      }
    }
  }

  // ── 23. SPOTIFY / DRIX BOLD DUOTONE COLOR-BLOCK ───────────────────────
  else if (archetype === "duotone-bold") {
    const photoSrc = template.backgroundImageDataUrl || template.featureImageDataUrl || "";
    if (!drawCoverPhoto(ctx, photoSrc, W, H, 0, template.background, "grayscale(100%) contrast(128%)")) {
      ctx.fillStyle = template.background;
      ctx.fillRect(0, 0, W, H);
    }

    // Rich duotone diagonal multiply/wash
    if (typeof ctx.createLinearGradient === "function") {
      const duo = ctx.createLinearGradient(0, 0, W, H);
      duo.addColorStop(0, hexToRgba(template.accent, 0.78));
      duo.addColorStop(1, hexToRgba(secondary, 0.84));
      ctx.fillStyle = duo;
      ctx.fillRect(0, 0, W, H);
    }

    // Giant graphic circle accent
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W * 0.84, H * 0.24, Math.min(W, H) * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    // Solid brutalist contrasting title block bottom-left
    const pad = 84;
    if (template.badgeText?.trim()) {
      ctx.fillStyle = "#0b0d12";
      ctx.fillRect(pad, pad, 264, 52);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 20px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), pad + 132, pad + 26);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - pad * 2), pad, H * 0.42);
    }

    const bigSz = Math.round(((W < 1200 ? 112 : 136) * template.titleScale) / 100);
    ctx.font = `900 ${bigSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), W - pad * 2, 3);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, pad, H * 0.54 + i * (bigSz * 0.98), {
      color: "#ffffff", accent: "#0b0d12", effect: template.textEffect || "shadow", fontSize: bigSz
    }));

    if (template.showSubtitle) {
      ctx.fillStyle = "rgba(10,12,18,0.88)";
      ctx.fillRect(pad, H - 144, Math.min(W - pad * 2, 860), 68);
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 800), pad + 28, H - 110);
    }
  }

  // ── 24. LUXURY MINIMALIST GALLERY / INVITATION CARD (Upgraded Architecture) ──
  else if (archetype === "minimal-border-card") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);

    const m = Math.round(Math.min(W, H) * 0.08);
    // Subtle oversized watermark behind typography
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = hexToRgba(template.foreground, 0.035);
    ctx.font = `900 ${Math.round(Math.min(W, H) * 0.42)}px ${fontFamily}`;
    ctx.fillText((template.brandLabel.split(/\s+/)[0] || "2027").toUpperCase().slice(0, 5), W / 2, H / 2 + 20);
    ctx.restore();

    // Double architectural mat frame + corner registration brackets
    ctx.strokeStyle = hexToRgba(template.foreground, 0.24);
    ctx.lineWidth = 1;
    ctx.strokeRect(m, m, W - m * 2, H - m * 2);
    ctx.strokeStyle = hexToRgba(template.accent, 0.72);
    ctx.lineWidth = 2;
    ctx.strokeRect(m + 18, m + 18, W - (m + 18) * 2, H - (m + 18) * 2);
    const bk = 28;
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 3.5;
    for (const [bx, by, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(bx, by + sy * bk);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + sx * bk, by);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, W / 2 - 150, m + 62, 300, 38, 4);
      ctx.fillStyle = hexToRgba(template.accent, 0.16);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(template.accent, 0.65);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = template.accent;
      ctx.font = `700 17px ${monoFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 22), W / 2, m + 81);
    }

    // Diamond ornament divider
    ctx.strokeStyle = hexToRgba(template.accent, 0.6);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 140, m + 128);
    ctx.lineTo(W / 2 - 14, m + 128);
    ctx.moveTo(W / 2 + 14, m + 128);
    ctx.lineTo(W / 2 + 140, m + 128);
    ctx.stroke();
    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.moveTo(W / 2, m + 119);
    ctx.lineTo(W / 2 + 8, m + 128);
    ctx.lineTo(W / 2, m + 137);
    ctx.lineTo(W / 2 - 8, m + 128);
    ctx.closePath?.();
    ctx.fill();

    if (template.showEyebrow) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - m * 2 - 140), W / 2, H * 0.37);
    }

    const sz = Math.round(((W < 1200 ? 86 : 108) * template.titleScale) / 100);
    ctx.font = `700 ${sz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W - m * 2 - 140, 3);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, W / 2, H * 0.49 + i * (sz * 1.12), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "none", fontSize: sz
    }));

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 27px ${sansFont}`;
      const subLines = wrapLines(ctx, template.subtitle, W - m * 2 - 180, 2);
      subLines.forEach((l, i) => ctx.fillText(l, W / 2, H * 0.72 + i * 40));
    }

    ctx.fillStyle = hexToRgba(template.accent, 0.55);
    ctx.fillRect(W / 2 - 140, H - m - 96, 280, 1.5);
    ctx.fillStyle = template.foreground;
    ctx.font = `700 18px ${monoFont}`;
    ctx.fillText(template.brandLabel.toUpperCase(), W / 2, H - m - 58);
    ctx.textAlign = "left";
  }

  // ── 25. DYNAMIC 35° DIAGONAL PHOTO-VS-COLOR SPLIT ──────────────────────
  else if (archetype === "diagonal-split") {
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, W, H);
    const photoSrc = template.featureImageDataUrl || template.backgroundImageDataUrl || "";

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W * 0.46, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(W * 0.3, H);
    ctx.closePath?.();
    ctx.clip();
    drawImageCoverInRect(ctx, photoSrc, W * 0.25, 0, W * 0.75, H, filterStr, 0.4);
    ctx.restore();

    // Bold diagonal accent stripe along the seam
    ctx.beginPath();
    ctx.moveTo(W * 0.45, 0);
    ctx.lineTo(W * 0.475, 0);
    ctx.lineTo(W * 0.315, H);
    ctx.lineTo(W * 0.29, H);
    ctx.closePath?.();
    ctx.fillStyle = template.accent;
    ctx.fill();

    const lx = 86;
    const maxW = Math.round(W * 0.38);
    if (template.badgeText?.trim()) {
      drawSlantedBar(ctx, lx, 142, 240, 48, 12);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), lx + 120, 166);
      ctx.textAlign = "left";
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), maxW), lx, 252);
    }
    const sz = Math.round(((W < 1200 ? 78 : 108) * template.titleScale) / 100);
    ctx.font = `900 ${sz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), maxW, 3);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, lx, 376 + i * (sz * 1.04), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "none", fontSize: sz
    }));
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 26px ${sansFont}`;
      const subLines = wrapLines(ctx, template.subtitle, maxW, 3);
      subLines.forEach((l, i) => ctx.fillText(l, lx, H - 220 + i * 38));
    }
  }

  // ── 26. KINETIC REPEATING TYPOGRAPHY POSTER (DRIX / DRIX Style) ─────
  else if (archetype === "kinetic-typography") {
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, W, H);

    // Repeating oversized hollow/ghost wallpaper rows
    const word = (template.title.split(/\s+/)[0] || "DRIX").toUpperCase();
    const bgSz = Math.round(W * 0.145);
    ctx.font = `900 ${bgSz}px ${fontFamily}`;
    ctx.textAlign = "center";
    for (let row = 0; row < 6; row++) {
      const yPos = 110 + row * (H / 5.5);
      ctx.save();
      ctx.strokeStyle = hexToRgba(row % 2 === 0 ? template.accent : template.foreground, 0.18);
      ctx.lineWidth = 2.5;
      ctx.strokeText?.(`${word} · ${word} · ${word}`, W / 2, yPos);
      ctx.restore();
    }

    // Center focal framed card with photo or typography
    const cw = Math.round(W * 0.72);
    const ch = Math.round(H * 0.62);
    const cx = Math.round((W - cw) / 2);
    const cy = Math.round((H - ch) / 2);
    drawGlassPlate(ctx, cx, cy, cw, ch, 26, template.background, 0.92);

    if (template.featureImageDataUrl) {
      ctx.save();
      drawRoundedRect(ctx, cx + 28, cy + 28, cw - 56, ch * 0.48, 18);
      ctx.clip();
      drawImageCoverInRect(ctx, template.featureImageDataUrl, cx + 28, cy + 28, cw - 56, ch * 0.48, filterStr, 0.35);
      ctx.restore();
    }

    const textBase = template.featureImageDataUrl ? cy + ch * 0.64 : cy + ch * 0.34;
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, W / 2 - 120, cy - 22, 240, 44, 999);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), W / 2, cy);
    }

    const sz = Math.round(((W < 1200 ? 74 : 88) * template.titleScale) / 100);
    ctx.font = `900 ${sz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), cw - 96, 2);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, W / 2, textBase + i * (sz * 1.05), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "splice", fontSize: sz
    }));

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, cw - 96), W / 2, cy + ch - 48);
    }
    ctx.textAlign = "left";
  }

  // ── 27. APPLE KEYNOTE / MODERN GLASS BENTO GRID ────────────────────────
  else if (archetype === "glass-bento") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);
    const pad = 64;
    const gap = 28;
    const leftW = Math.round((W - pad * 2 - gap) * 0.56);
    const rightW = W - pad * 2 - gap - leftW;
    const topH = Math.round((H - pad * 2 - gap) * 0.58);
    const botH = H - pad * 2 - gap - topH;

    // Tile 1 (Left Full Height): Hero Title & CTA Bento Card
    drawGlassPlate(ctx, pad, pad, leftW, H - pad * 2, 28, lightTheme ? "#ffffff" : "#121620", lightTheme ? 0.94 : 0.88);
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, pad + 48, pad + 52, 230, 44, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.16);
      ctx.fill();
      ctx.fillStyle = template.accent;
      ctx.font = `800 17px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), pad + 163, pad + 74);
      ctx.textAlign = "left";
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), leftW - 96), pad + 48, pad + 148);
    }
    const sz = Math.round(((W < 1200 ? 64 : 84) * template.titleScale) / 100);
    ctx.font = `800 ${sz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, leftW - 96, 3);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, pad + 48, pad + 262 + i * (sz * 1.12), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "none", fontSize: sz
    }));
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 28px ${sansFont}`;
      const subLines = wrapLines(ctx, template.subtitle, leftW - 96, 3);
      subLines.forEach((l, i) => ctx.fillText(l, pad + 48, H - pad - 184 + i * 40));
    }

    // Tile 2 (Top Right): Framed Studio Photograph
    const rx = pad + leftW + gap;
    const photoSrc = template.featureImageDataUrl || template.backgroundImageDataUrl || "";
    ctx.save();
    drawRoundedRect(ctx, rx, pad, rightW, topH, 28);
    ctx.clip();
    drawImageCoverInRect(ctx, photoSrc, rx, pad, rightW, topH, filterStr, 0.35);
    ctx.restore();
    drawRoundedRect(ctx, rx, pad, rightW, topH, 28);
    ctx.strokeStyle = hexToRgba(template.foreground, 0.16);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tile 3 (Bottom Right): Bold Accent Feature Stat / Highlight Bento Card
    const by = pad + topH + gap;
    drawRoundedRect(ctx, rx, by, rightW, botH, 28);
    ctx.fillStyle = template.accent;
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = `700 18px ${sansFont}`;
    ctx.fillText("DRIX STUDIO EDITION", rx + 40, by + 56);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 58px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.brandLabel.toUpperCase(), rightW - 80), rx + 40, by + botH / 2 + 12);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = `600 20px ${monoFont}`;
    ctx.fillText("4K · 60 FPS · STUDIO READY", rx + 40, by + botH - 46);
  }

  // ── 28. LUXURY DIAGONAL RIBBON BANNER POSTER ───────────────────────────
  else if (archetype === "ribbon-banner") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    const drawRibbon = (yCenter: number, angleDeg: number, bg: string, fg: string, text: string) => {
      ctx.save();
      ctx.translate(W / 2, yCenter);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.fillStyle = bg;
      ctx.fillRect(-W, -34, W * 2, 68);
      ctx.fillStyle = fg;
      ctx.font = `800 24px ${sansFont}`;
      ctx.textAlign = "center";
      const strip = `${text}   ★   ${text}   ★   ${text}   ★   ${text}`;
      ctx.fillText(strip, 0, 2);
      ctx.restore();
    };

    drawRibbon(112, -2.2, template.accent, "#ffffff", (template.badgeText || template.brandLabel).toUpperCase());
    drawRibbon(H - 112, 2.2, secondary, "#ffffff", (template.eyebrow || template.brandLabel).toUpperCase());

    ctx.textAlign = "center";
    const sz = Math.round(((W < 1200 ? 88 : 114) * template.titleScale) / 100);
    ctx.font = `900 ${sz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), W - 220, 2);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, W / 2, H * 0.45 + i * (sz * 1.08), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "lift", fontSize: sz
    }));
    if (template.showSubtitle) {
      drawGlassPlate(ctx, W / 2 - 420, H * 0.67, 840, 74, 999, template.background, 0.86);
      ctx.fillStyle = template.foreground;
      ctx.font = `600 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 780), W / 2, H * 0.67 + 37);
    }
    ctx.textAlign = "left";
  }

  // ── 29. CIRCULAR CUTOUT PORTRAIT & ORBITAL RINGS SPOTLIGHT ─────────────
  else if (archetype === "circle-spotlight") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);
    const isPortrait = H > W;
    const photoSrc = template.featureImageDataUrl || template.backgroundImageDataUrl || "";

    const circleR = isPortrait ? Math.round(W * 0.31) : Math.round(H * 0.34);
    const cx = isPortrait ? W / 2 : W * 0.72;
    const cy = isPortrait ? H * 0.32 : H * 0.5;

    // Concentric architectural rings
    ctx.strokeStyle = hexToRgba(template.accent, 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, circleR + 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(secondary, 0.5);
    ctx.beginPath();
    ctx.arc(cx, cy, circleR + 20, -Math.PI * 0.7, Math.PI * 0.45);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, circleR, 0, Math.PI * 2);
    ctx.clip();
    drawImageCoverInRect(ctx, photoSrc, cx - circleR, cy - circleR, circleR * 2, circleR * 2, filterStr, 0.22);
    ctx.restore();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, circleR, 0, Math.PI * 2);
    ctx.stroke();

    if (isPortrait) {
      ctx.textAlign = "center";
      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, W / 2 - 130, cy + circleR + 58, 260, 44, 999);
        ctx.fillStyle = template.accent;
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 18px ${sansFont}`;
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), W / 2, cy + circleR + 80);
      }
      const sz = Math.round((84 * template.titleScale) / 100);
      ctx.font = `800 ${sz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, W - 160, 3);
      lines.forEach((l, i) => drawStyledCanvasText(ctx, l, W / 2, cy + circleR + 178 + i * (sz * 1.08), {
        color: template.foreground, accent: template.accent, effect: template.textEffect || "none", fontSize: sz
      }));
      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `500 28px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.subtitle, W - 160), W / 2, H - 96);
      }
      ctx.textAlign = "left";
    } else {
      const lx = 104;
      const maxW = Math.round(W * 0.46);
      if (template.badgeText?.trim()) {
        drawRoundedRect(ctx, lx, 166, 230, 44, 999);
        ctx.fillStyle = template.accent;
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 18px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), lx + 115, 188);
        ctx.textAlign = "left";
      }
      if (template.showEyebrow) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 24px ${sansFont}`;
        ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), maxW), lx, 272);
      }
      const sz = Math.round((94 * template.titleScale) / 100);
      ctx.font = `800 ${sz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, maxW, 3);
      lines.forEach((l, i) => drawStyledCanvasText(ctx, l, lx, 384 + i * (sz * 1.1), {
        color: template.foreground, accent: template.accent, effect: template.textEffect || "none", fontSize: sz
      }));
      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `500 28px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, maxW, 2);
        subLines.forEach((l, i) => ctx.fillText(l, lx, H - 196 + i * 42));
      }
    }
  }

  // ── 30. 35MM CINEMA FILM STRIP & DOCUMENTARY SPROCKET FRAME ────────────
  else if (archetype === "film-strip") {
    ctx.fillStyle = "#08090c";
    ctx.fillRect(0, 0, W, H);
    const barH = 92;
    const photoSrc = template.backgroundImageDataUrl || template.featureImageDataUrl || "";

    ctx.save();
    ctx.beginPath();
    ctx.rect(54, barH, W - 108, H - barH * 2);
    ctx.clip();
    drawImageCoverInRect(ctx, photoSrc, 54, barH, W - 108, H - barH * 2, filterStr, 0.42);
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(0, H * 0.44, 0, H - barH);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(6,7,10,0.92)");
      ctx.fillStyle = grad;
      ctx.fillRect(54, H * 0.44, W - 108, H - barH - H * 0.44);
    }
    ctx.restore();

    // Top & bottom 35mm film sprocket perforations
    ctx.fillStyle = "#181c24";
    for (let sxPos = 54; sxPos < W - 70; sxPos += 84) {
      drawRoundedRect(ctx, sxPos, 24, 44, 34, 6);
      ctx.fill();
      drawRoundedRect(ctx, sxPos, H - 58, 44, 34, 6);
      ctx.fill();
    }

    // Film stock code stamps
    ctx.fillStyle = "#e8a848";
    ctx.font = `700 16px ${monoFont}`;
    ctx.fillText(`KODAK 5219 · 35A · ${template.brandLabel.toUpperCase()}`, 76, 76);
    ctx.textAlign = "right";
    ctx.fillText("24 FPS · REC 709 · TC 01:00:00:00", W - 76, H - 72);
    ctx.textAlign = "left";

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 22px ${monoFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 200), 104, H - 300);
    }
    const sz = Math.round(((W < 1200 ? 74 : 92) * template.titleScale) / 100);
    ctx.font = `800 ${sz}px ${fontFamily}`;
    drawStyledCanvasText(ctx, fittedText(ctx, template.title, W - 200), 104, H - 220, {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "lift", fontSize: sz
    });
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 28px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - 200), 104, H - 142);
    }
  }

  // ── 31. LUXURY PERFORATED VIP EVENT TICKET / PASS ──────────────────────
  else if (archetype === "event-ticket") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);
    const isPortrait = H > W;
    const padX = Math.round(W * 0.08);
    const padY = Math.round(H * (isPortrait ? 0.14 : 0.16));
    const tw = W - padX * 2;
    const th = H - padY * 2;
    const notchR = 28;
    const stubRatio = isPortrait ? 0.74 : 0.72;
    const parts = template.subtitle.split("|").map(s => s.trim()).filter(Boolean);
    const photoSrc = template.featureImageDataUrl || "";

    // Drop shadow behind perforated ticket silhouette
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    drawRoundedRect(ctx, padX, padY, tw, th, 20);
    ctx.fillStyle = lightTheme ? "#fdfaf4" : "#0e0e11";
    ctx.fill();
    ctx.restore();

    // Metallic accent border frame
    drawRoundedRect(ctx, padX, padY, tw, th, 20);
    ctx.strokeStyle = hexToRgba(template.accent, 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
    drawRoundedRect(ctx, padX + 12, padY + 12, tw - 24, th - 24, 14);
    ctx.strokeStyle = hexToRgba(template.accent, 0.25);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Dashed perforation tear-line + side notches
    ctx.save();
    ctx.strokeStyle = hexToRgba(template.accent, 0.65);
    ctx.lineWidth = 2;
    ctx.setLineDash?.([10, 8]);
    if (isPortrait) {
      const splitY = padY + th * stubRatio;
      ctx.beginPath();
      ctx.moveTo(padX + notchR, splitY);
      ctx.lineTo(padX + tw - notchR, splitY);
      ctx.stroke();
      ctx.setLineDash?.([]);
      ctx.fillStyle = template.background;
      ctx.beginPath();
      ctx.arc(padX, splitY, notchR, 0, Math.PI * 2);
      ctx.arc(padX + tw, splitY, notchR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(template.accent, 0.75);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(padX, splitY, notchR, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(padX + tw, splitY, notchR, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.stroke();
    } else {
      const splitX = padX + tw * stubRatio;
      ctx.beginPath();
      ctx.moveTo(splitX, padY + notchR);
      ctx.lineTo(splitX, padY + th - notchR);
      ctx.stroke();
      ctx.setLineDash?.([]);
      ctx.fillStyle = template.background;
      ctx.beginPath();
      ctx.arc(splitX, padY, notchR, 0, Math.PI * 2);
      ctx.arc(splitX, padY + th, notchR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(template.accent, 0.75);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(splitX, padY, notchR, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(splitX, padY + th, notchR, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Left/Top ticket main face
    const mainW = isPortrait ? tw - 110 : tw * stubRatio - 110;
    const lx = padX + 56;
    const topY = padY + 62;
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, lx, topY, Math.min(280, Math.max(180, template.badgeText.length * 14 + 44)), 38, 4);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = isLightHex(template.accent) ? "#0a0a0c" : "#ffffff";
      ctx.font = `800 15px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), lx + Math.min(280, Math.max(180, template.badgeText.length * 14 + 44)) / 2, topY + 19);
      ctx.textAlign = "left";
    }
    ctx.fillStyle = template.muted;
    ctx.font = `600 16px ${monoFont}`;
    ctx.fillText("ADMIT ONE  ·  VERIFIED PASS", lx, topY + 68);

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), mainW), lx, topY + 114);
    }

    const headSz = Math.round(((isPortrait ? 78 : 88) * template.titleScale) / 100);
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, mainW, 2);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, lx, topY + 216 + i * (headSz * 1.06), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "gold-foil", fontSize: headSz
    }));

    // Structured ticket details grid (4 metadata cells parsed from "|")
    const gridY = isPortrait ? padY + th * stubRatio - 180 : padY + th - 148;
    const cols = isPortrait ? 2 : 4;
    const cellW = mainW / cols;
    const labels = ["DATE", "VENUE", "DRESS / DOORS", "ACCESS"];
    parts.slice(0, 4).forEach((val, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = lx + col * cellW;
      const cy = gridY + row * 72;
      ctx.fillStyle = template.accent;
      ctx.font = `700 12px ${monoFont}`;
      ctx.fillText(labels[idx] || "INFO", cx, cy);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 19px ${sansFont}`;
      ctx.fillText(fittedText(ctx, val, cellW - 18), cx, cy + 28);
    });

    // Right / Bottom Stub with Barcode + Optional Single Photo
    if (!isPortrait) {
      const stubX = padX + tw * stubRatio + 38;
      const stubW = tw * (1 - stubRatio) - 76;
      if (photoSrc) {
        ctx.save();
        drawRoundedRect(ctx, stubX, padY + 46, stubW, th * 0.44, 12);
        ctx.clip();
        drawImageCoverInRect(ctx, photoSrc, stubX, padY + 46, stubW, th * 0.44, filterStr, 0.35);
        ctx.restore();
      } else {
        ctx.textAlign = "center";
        ctx.fillStyle = hexToRgba(template.accent, 0.14);
        drawRoundedRect(ctx, stubX, padY + 46, stubW, th * 0.44, 12);
        ctx.fill();
        ctx.fillStyle = template.accent;
        ctx.font = `800 58px ${fontFamily}`;
        ctx.fillText("VIP", stubX + stubW / 2, padY + 46 + th * 0.22 - 12);
        ctx.font = `600 15px ${monoFont}`;
        ctx.fillStyle = template.muted;
        ctx.fillText("NO. 00428", stubX + stubW / 2, padY + 46 + th * 0.22 + 34);
        ctx.textAlign = "left";
      }
      // Authentic Barcode strip
      const bcY = padY + th - 180;
      ctx.fillStyle = "#ffffff";
      drawRoundedRect(ctx, stubX, bcY, stubW, 92, 6);
      ctx.fill();
      ctx.fillStyle = "#0a0a0c";
      for (let b = 0; b < 32; b++) {
        const bw = b % 4 === 0 ? 5 : b % 3 === 0 ? 3 : 2;
        const bx = stubX + 18 + b * ((stubW - 36) / 32);
        ctx.fillRect(bx, bcY + 12, bw, 50);
      }
      ctx.textAlign = "center";
      ctx.font = `700 13px ${monoFont}`;
      ctx.fillText(template.brandLabel.toUpperCase().slice(0, 20), stubX + stubW / 2, bcY + 78);
      ctx.textAlign = "left";
    } else {
      const bcY = padY + th * stubRatio + 68;
      ctx.fillStyle = "#ffffff";
      drawRoundedRect(ctx, lx, bcY, tw - 112, 108, 8);
      ctx.fill();
      ctx.fillStyle = "#0a0a0c";
      for (let b = 0; b < 42; b++) {
        const bw = b % 4 === 0 ? 6 : b % 3 === 0 ? 4 : 2;
        const bx = lx + 24 + b * ((tw - 160) / 42);
        ctx.fillRect(bx, bcY + 16, bw, 58);
      }
      ctx.textAlign = "center";
      ctx.font = `700 14px ${monoFont}`;
      ctx.fillText(`${template.brandLabel.toUpperCase()}  ·  NO. 00428`, W / 2, bcY + 90);
      ctx.textAlign = "left";
    }
  }

  // ── 32. CANNES / MET GALA EDITORIAL EVENT POSTER ───────────────────────
  else if (archetype === "event-editorial-gala") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);
    const isPortrait = H > W;
    const photoSrc = template.featureImageDataUrl || "";
    const parts = template.subtitle.split("|").map(s => s.trim()).filter(Boolean);

    // Architectural outer frame + corner crosshairs
    const m = 54;
    ctx.strokeStyle = hexToRgba(template.accent, 0.34);
    ctx.lineWidth = 1;
    ctx.strokeRect(m, m, W - m * 2, H - m * 2);
    ctx.fillStyle = template.accent;
    ctx.fillRect(m, m, 96, 4);
    ctx.fillRect(W - m - 96, H - m - 4, 96, 4);

    // Giant faded editorial year/edition watermark
    ctx.save();
    ctx.fillStyle = hexToRgba(template.foreground, 0.04);
    ctx.font = `900 ${Math.round(Math.min(W, H) * 0.44)}px ${fontFamily}`;
    ctx.textAlign = "right";
    ctx.fillText("2027", W - m - 24, H * 0.44);
    ctx.restore();

    if (photoSrc && !isPortrait) {
      const px = Math.round(W * 0.56);
      const py = 112;
      const pw = Math.round(W * 0.36);
      const ph = H - 270;
      ctx.strokeStyle = hexToRgba(template.accent, 0.7);
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 14, py + 14, pw, ph);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      drawImageCoverInRect(ctx, photoSrc, px, py, pw, ph, filterStr, 0.35);
      ctx.restore();
    } else if (photoSrc && isPortrait) {
      const px = 96;
      const py = 176;
      const pw = W - 192;
      const ph = Math.round(H * 0.38);
      ctx.strokeStyle = hexToRgba(template.accent, 0.7);
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 12, py + 12, pw, ph);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      drawImageCoverInRect(ctx, photoSrc, px, py, pw, ph, filterStr, 0.35);
      ctx.restore();
    }

    const lx = 96;
    const textMaxW = isPortrait ? W - 192 : photoSrc ? Math.round(W * 0.46) : W - 240;
    const startY = isPortrait ? (photoSrc ? H * 0.56 : 240) : 200;

    if (template.badgeText?.trim()) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 18px ${monoFont}`;
      ctx.fillText(`◆  ${template.badgeText.toUpperCase()}`, lx, startY);
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 21px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), textMaxW), lx, startY + 52);
    }

    const sz = Math.round(((isPortrait ? 88 : 108) * template.titleScale) / 100);
    ctx.font = `700 ${sz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, textMaxW, 3);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, lx, startY + 156 + i * (sz * 1.08), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "gold-foil", fontSize: sz
    }));

    // Bottom horizontal luxury event specification strip
    const footY = H - m - 96;
    ctx.fillStyle = hexToRgba(template.foreground, 0.16);
    ctx.fillRect(lx, footY - 18, W - lx * 2, 1);
    const cols = Math.min(4, Math.max(1, parts.length));
    const colW = (W - lx * 2) / cols;
    parts.slice(0, 4).forEach((val, idx) => {
      const cx = lx + idx * colW;
      ctx.fillStyle = template.accent;
      ctx.font = `700 12px ${monoFont}`;
      ctx.fillText(`0${idx + 1}`, cx, footY + 12);
      ctx.fillStyle = template.foreground;
      ctx.font = `600 20px ${sansFont}`;
      ctx.fillText(fittedText(ctx, val, colW - 22), cx, footY + 42);
    });
  }

  // ── 33. COACHELLA / GLASTONBURY FESTIVAL & TOUR LINEUP POSTER ──────────
  else if (archetype === "event-festival-lineup") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);
    const isPortrait = H > W;
    const rawItems = template.subtitle.split("|").map(s => s.trim()).filter(Boolean);
    const acts = rawItems.length ? rawItems : ["HEADLINER ACT", "SPECIAL GUEST", "OPENING ENSEMBLE", "LIVE DJ SET"];

    // Bold poster outer frame
    ctx.strokeStyle = hexToRgba(template.accent, 0.75);
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, W / 2 - 170, 96, 340, 44, 4);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = isLightHex(template.accent) ? "#0a0a0c" : "#ffffff";
      ctx.font = `800 18px ${monoFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 22), W / 2, 118);
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.muted;
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 180), W / 2, 184);
    }

    const headSz = Math.round(((isPortrait ? 96 : 124) * template.titleScale) / 100);
    ctx.font = `900 ${headSz}px ${fontFamily}`;
    drawStyledCanvasText(ctx, fittedText(ctx, template.title.toUpperCase(), W - 160), W / 2, isPortrait ? 290 : 284, {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "lift", fontSize: headSz
    });

    ctx.fillStyle = template.accent;
    ctx.fillRect(W / 2 - 220, isPortrait ? 360 : 356, 440, 4);

    // Multi-tier lineup grid
    const gridTop = isPortrait ? 430 : 420;
    const cols = isPortrait ? 1 : 2;
    const rows = Math.ceil(acts.slice(0, 6).length / cols);
    const cellW = (W - 220) / cols;
    const rowH = isPortrait ? 112 : 118;
    acts.slice(0, 6).forEach((act, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = cols === 1 ? W / 2 : 110 + cellW * col + cellW / 2;
      const cy = gridTop + row * rowH + 40;
      const actSz = idx === 0 ? 44 : 34;
      ctx.fillStyle = idx === 0 ? template.accent : template.foreground;
      ctx.font = `800 ${actSz}px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, act.toUpperCase(), cellW - 44), cx, cy);
      if (row < rows - 1 || cols === 1) {
        ctx.fillStyle = hexToRgba(template.foreground, 0.14);
        ctx.fillRect(cx - cellW * 0.34, cy + 34, cellW * 0.68, 1);
      }
    });

    // Bottom ticket strip
    ctx.fillStyle = template.accent;
    ctx.fillRect(48, H - 122, W - 96, 74);
    ctx.fillStyle = isLightHex(template.accent) ? "#0a0a0c" : "#ffffff";
    ctx.font = `800 22px ${monoFont}`;
    ctx.fillText(`${template.brandLabel.toUpperCase()}  ·  TICKETS & PASSES AVAILABLE  ·  2027`, W / 2, H - 85);
    ctx.textAlign = "left";
  }

  // ── 34. ANIMATED STAGE MARQUEE VIDEO COUNTDOWN SLATE ───────────────────
  else if (archetype === "event-marquee-countdown") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);
    const isPortrait = H > W;
    const cx = W / 2;

    // Animated outer glowing bezel
    ctx.strokeStyle = hexToRgba(template.accent, 0.45);
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      const pulse = 0.5 + 0.5 * Math.sin(now / 260);
      drawRoundedRect(ctx, cx - 165, isPortrait ? 180 : 124, 330, 44, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.2);
      ctx.fill();
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.fillStyle = template.accent;
      ctx.beginPath();
      ctx.arc(cx - 126, (isPortrait ? 180 : 124) + 22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 16px ${monoFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), cx + 10, (isPortrait ? 180 : 124) + 22);
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 200), cx, isPortrait ? 290 : 226);
    }

    const headSz = Math.round(((isPortrait ? 78 : 96) * template.titleScale) / 100);
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), W - 200, 2);
    lines.forEach((l, i) => drawStyledCanvasText(ctx, l, cx, (isPortrait ? 390 : 326) + i * (headSz * 1.06), {
      color: template.foreground, accent: template.accent, effect: template.textEffect || "gold-foil", fontSize: headSz
    }));

    // Live 4-box flip-clock countdown tiles (DAYS / HRS / MIN / SEC)
    const remainingSec = template.liveCountdownEndMs
      ? Math.max(0, Math.floor((template.liveCountdownEndMs - now) / 1000))
      : Math.max(0, 3600 * 14 + 2700 - Math.floor((now / 1000) % 2700));
    const vals = [
      String(Math.floor(remainingSec / 86400)).padStart(2, "0"),
      String(Math.floor((remainingSec % 86400) / 3600)).padStart(2, "0"),
      String(Math.floor((remainingSec % 3600) / 60)).padStart(2, "0"),
      String(remainingSec % 60).padStart(2, "0")
    ];
    const unitLabels = ["DAYS", "HOURS", "MINS", "SECS"];
    const boxW = isPortrait ? 176 : 210;
    const boxH = isPortrait ? 156 : 186;
    const gap = isPortrait ? 22 : 34;
    const rowW = boxW * 4 + gap * 3;
    const startX = cx - rowW / 2;
    const tileY = isPortrait ? H * 0.54 : H * 0.52;
    vals.forEach((v, idx) => {
      const bx = startX + idx * (boxW + gap);
      drawGlassPlate(ctx, bx, tileY, boxW, boxH, 16, "#0b0b0e", 0.92);
      ctx.fillStyle = template.accent;
      ctx.fillRect(bx, tileY, boxW, 5);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(bx + 12, tileY + boxH / 2, boxW - 24, 1);
      ctx.fillStyle = template.foreground;
      ctx.font = `800 ${isPortrait ? 68 : 82}px ${monoFont}`;
      ctx.fillText(v, bx + boxW / 2, tileY + boxH / 2 - 6);
      ctx.fillStyle = template.muted;
      ctx.font = `700 13px ${monoFont}`;
      ctx.fillText(unitLabels[idx], bx + boxW / 2, tileY + boxH - 26);
    });

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - 220), cx, H - (isPortrait ? 180 : 128));
    }
    ctx.textAlign = "left";
  }

  // ── 35. VIDEO INTRO TITLE SEQUENCE (Netflix / BBC / Vox / A24 Grade) ──
  else if (archetype === "video-intro") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);
    const isPortrait = H > W;
    const padX = Math.round(W * 0.085);
    const padY = Math.round(H * 0.09);
    const tLoop = ((now - command.changedAt) % 5000) / 5000;
    const wipe = Math.min(1, tLoop * 3.2);

    // Subtle cinema safe frame ticks (4 minimalist corners)
    ctx.strokeStyle = hexToRgba(template.foreground, 0.22);
    ctx.lineWidth = 1.5;
    const tk = 22;
    for (const [cx, cy, sx, sy] of [[padX, padY, 1, 1], [W - padX, padY, -1, 1], [padX, H - padY, 1, -1], [W - padX, H - padY, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * tk);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * tk, cy);
      ctx.stroke();
    }

    // Top metadata hairline row
    ctx.fillStyle = template.muted;
    ctx.font = `600 16px ${monoFont}`;
    ctx.fillText((template.badgeText || "INTRO").toUpperCase(), padX + 34, padY + 4);
    ctx.textAlign = "right";
    const sec = Math.floor(tLoop * 5);
    const frm = Math.floor(((tLoop * 5) % 1) * 24);
    ctx.fillText(`00:00:0${sec}:${String(frm).padStart(2, "0")}  ·  24 FPS`, W - padX - 34, padY + 4);
    ctx.textAlign = "left";

    // Left-aligned precision Swiss title lockup + animated wipe rule
    const midY = H * (isPortrait ? 0.44 : 0.47);
    ctx.fillStyle = template.accent;
    ctx.fillRect(padX, midY - 122, Math.max(24, (W - padX * 2) * 0.14 * wipe), 4);

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 ${isPortrait ? 20 : 21}px ${monoFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - padX * 2), padX, midY - 78);
    }

    const headSz = Math.round(((isPortrait ? 86 : 118) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W - padX * 2 - 40, 2);
    lines.forEach((l, i) => ctx.fillText(l, padX, midY + 14 + i * (headSz * 1.04)));

    if (template.showSubtitle) {
      const subY = midY + 14 + lines.length * (headSz * 1.04) + 22;
      ctx.fillStyle = template.muted;
      ctx.font = `500 ${isPortrait ? 26 : 28}px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - padX * 2), padX, subY);
    }

    // Bottom horizontal sequence progress bar
    ctx.fillStyle = hexToRgba(template.foreground, 0.14);
    ctx.fillRect(padX, H - padY, W - padX * 2, 2);
    ctx.fillStyle = template.accent;
    ctx.fillRect(padX, H - padY - 1, (W - padX * 2) * tLoop, 3.5);
  }

  // ── 36. AUTHENTIC YOUTUBE / BROADCAST END-SCREEN VIDEO OUTRO ───────────
  else if (archetype === "video-outro") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);
    const isPortrait = H > W;
    const padX = Math.round(W * 0.065);
    const parts = template.subtitle.split("|").map(s => s.trim()).filter(Boolean);
    const slot1Label = parts[0] || "WATCH NEXT";
    const slot2Label = parts[1] || "LATEST EPISODE";
    const footerLine = parts[2] || "Subscribe for weekly releases";

    // Top minimal header
    ctx.fillStyle = template.accent;
    ctx.fillRect(padX, 72, 48, 4);
    if (template.showEyebrow) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 18px ${monoFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - padX * 2), padX, 108);
    }
    const headSz = Math.round(((isPortrait ? 64 : 74) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${headSz}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, W - padX * 2), padX, isPortrait ? 190 : 186);

    if (isPortrait) {
      const boxW = W - padX * 2;
      const boxH = 380;
      for (const [idx, label] of [slot1Label, slot2Label].entries()) {
        const by = 290 + idx * (boxH + 46);
        ctx.fillStyle = hexToRgba(template.foreground, lightTheme ? 0.05 : 0.06);
        drawRoundedRect(ctx, padX, by, boxW, boxH, 10);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(template.foreground, 0.25);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = template.accent;
        ctx.font = `700 15px ${monoFont}`;
        ctx.fillText(`0${idx + 1} · VIDEO SLOT`, padX + 28, by + 40);
        ctx.fillStyle = template.foreground;
        ctx.font = `700 32px ${fontFamily}`;
        ctx.fillText(fittedText(ctx, label, boxW - 56), padX + 28, by + boxH - 42);
      }
      // Circular subscribe slot
      const cy = 1230;
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, cy, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = template.foreground;
      ctx.font = `700 18px ${monoFont}`;
      ctx.fillText("SUBSCRIBE", W / 2, cy);
      ctx.fillStyle = template.muted;
      ctx.font = `500 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, footerLine, W - padX * 2), W / 2, cy + 148);
      ctx.textAlign = "left";
    } else {
      // Authentic 16:9 YouTube End Screen grid: 2 crisp 16:9 video frames + 1 circular Subscribe button
      const boxW = 540;
      const boxH = 304;
      const rowY = 304;
      for (const [idx, label] of [slot1Label, slot2Label].entries()) {
        const bx = padX + idx * (boxW + 44);
        ctx.fillStyle = hexToRgba(template.foreground, lightTheme ? 0.04 : 0.05);
        drawRoundedRect(ctx, bx, rowY, boxW, boxH, 8);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(template.foreground, 0.26);
        ctx.lineWidth = 2;
        ctx.stroke();
        // Minimal play triangle inside frame
        const px = bx + boxW / 2;
        const py = rowY + boxH / 2 - 10;
        ctx.strokeStyle = hexToRgba(template.foreground, 0.55);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 14, py - 20);
        ctx.lineTo(px + 22, py);
        ctx.lineTo(px - 14, py + 20);
        ctx.closePath?.();
        ctx.stroke();
        ctx.fillStyle = template.accent;
        ctx.font = `700 13px ${monoFont}`;
        ctx.fillText(`SLOT 0${idx + 1}`, bx + 24, rowY + 32);
        ctx.fillStyle = template.foreground;
        ctx.font = `700 24px ${fontFamily}`;
        ctx.fillText(fittedText(ctx, label, boxW - 48), bx + 24, rowY + boxH - 30);
      }

      // Right circular Subscribe channel avatar placeholder
      const subX = W - padX - 185;
      const subY = rowY + boxH / 2;
      ctx.fillStyle = hexToRgba(template.accent, 0.12);
      ctx.beginPath();
      ctx.arc(subX, subY, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = template.foreground;
      ctx.font = `800 20px ${monoFont}`;
      ctx.fillText("SUBSCRIBE", subX, subY - 8);
      ctx.fillStyle = template.muted;
      ctx.font = `600 15px ${sansFont}`;
      ctx.fillText(template.brandLabel.toUpperCase().slice(0, 18), subX, subY + 24);
      ctx.textAlign = "left";
    }

    // Bottom clean editorial footer bar
    ctx.fillStyle = hexToRgba(template.foreground, 0.14);
    ctx.fillRect(padX, H - 108, W - padX * 2, 1);
    ctx.fillStyle = template.muted;
    ctx.font = `500 20px ${sansFont}`;
    ctx.fillText(fittedText(ctx, footerLine, W - padX * 2 - 260), padX, H - 64);
    ctx.textAlign = "right";
    ctx.fillStyle = template.accent;
    ctx.font = `700 18px ${monoFont}`;
    ctx.fillText(template.brandLabel.toUpperCase().slice(0, 22), W - padX, H - 64);
    ctx.textAlign = "left";
  }

  // ── 37. APPLE KEYNOTE / MCKINSEY / PENTAGRAM PRESENTATION SLIDE ────────
  else if (archetype === "presentation-slide") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template, now);
    const padX = 112;
    const parts = template.subtitle.split("|").map(s => s.trim()).filter(Boolean);
    const isMultiPoint = parts.length >= 2;

    // Top crisp slide header bar + page index
    ctx.fillStyle = template.accent;
    ctx.fillRect(padX, 82, 40, 4);
    if (template.showEyebrow) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 17px ${monoFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - padX * 2 - 200), padX + 58, 84);
    }
    ctx.textAlign = "right";
    ctx.fillStyle = template.muted;
    ctx.font = `600 16px ${monoFont}`;
    ctx.fillText((template.badgeText || "SLIDE 01").toUpperCase(), W - padX, 84);
    ctx.textAlign = "left";
    ctx.fillStyle = hexToRgba(template.foreground, 0.14);
    ctx.fillRect(padX, 118, W - padX * 2, 1);

    if (isMultiPoint) {
      // Structured multi-column / KPI / agenda presentation slide
      const headSz = Math.round((78 * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `800 ${headSz}px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.title, W - padX * 2), padX, 232);

      const cols = Math.min(4, parts.length);
      const isVerticalList = parts.length === 4 && parts[0].length > 22;
      if (isVerticalList) {
        parts.forEach((line, idx) => {
          const ry = 360 + idx * 126;
          ctx.fillStyle = hexToRgba(template.foreground, 0.12);
          ctx.fillRect(padX, ry + 78, W - padX * 2, 1);
          ctx.fillStyle = template.accent;
          ctx.font = `700 22px ${monoFont}`;
          ctx.fillText(`0${idx + 1}`, padX, ry + 26);
          ctx.fillStyle = template.foreground;
          ctx.font = `600 36px ${sansFont}`;
          ctx.fillText(fittedText(ctx, line, W - padX * 2 - 90), padX + 86, ry + 26);
        });
      } else {
        const gap = 36;
        const colW = (W - padX * 2 - gap * (cols - 1)) / cols;
        parts.slice(0, 4).forEach((item, idx) => {
          const cx = padX + idx * (colW + gap);
          const cy = 380;
          ctx.fillStyle = hexToRgba(template.foreground, lightTheme ? 0.04 : 0.055);
          ctx.fillRect(cx, cy, colW, 380);
          ctx.fillStyle = idx === 0 ? template.accent : hexToRgba(template.foreground, 0.3);
          ctx.fillRect(cx, cy, colW, 5);
          ctx.fillStyle = template.accent;
          ctx.font = `700 18px ${monoFont}`;
          ctx.fillText(`0${idx + 1}`, cx + 32, cy + 56);
          ctx.fillStyle = template.foreground;
          ctx.font = `700 32px ${fontFamily}`;
          const lines = wrapLines(ctx, item, colW - 64, 4);
          lines.forEach((l, li) => ctx.fillText(l, cx + 32, cy + 148 + li * 44));
        });
      }
    } else {
      // Generous Apple Keynote Hero Title Slide
      const headSz = Math.round((112 * template.titleScale) / 100);
      ctx.fillStyle = template.foreground;
      ctx.font = `800 ${headSz}px ${fontFamily}`;
      const lines = wrapLines(ctx, template.title, W - padX * 2 - 80, 2);
      lines.forEach((l, i) => ctx.fillText(l, padX, 430 + i * (headSz * 1.06)));

      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `400 34px ${sansFont}`;
        const subLines = wrapLines(ctx, template.subtitle, W * 0.68, 2);
        subLines.forEach((l, i) => ctx.fillText(l, padX, 430 + lines.length * (headSz * 1.06) + 46 + i * 48));
      }
    }

    // Minimalist slide deck footer
    ctx.fillStyle = hexToRgba(template.foreground, 0.14);
    ctx.fillRect(padX, H - 96, W - padX * 2, 1);
    ctx.fillStyle = template.muted;
    ctx.font = `600 15px ${monoFont}`;
    ctx.fillText(template.brandLabel.toUpperCase(), padX, H - 56);
    ctx.textAlign = "right";
    ctx.fillText("16:9 PRESENTATION", W - padX, H - 56);
    ctx.textAlign = "left";
  }

  // Procedural Surface & Film Texture Overlay (Linen, Film Grain, Halftone, Sun Flare, etc.)
  if (template.surfaceTexture && template.surfaceTexture !== "none") {
    drawSurfaceTextureOverlay(ctx, template.surfaceTexture, W, H, template.surfaceTextureOpacity ?? 32, template.accent);
  }

  // Render custom DRIX draggable layers on top
  drawCustomLayers(ctx, template, now);

  // Scrolling News/Broadcast Ticker Bar — crisp international newsroom style
  if (template.showTicker && template.tickerText.trim()) {
    const tickerH = 48;
    const tickerY = H - tickerH;
    ctx.fillStyle = "rgba(8,10,14,0.97)";
    ctx.fillRect(0, tickerY, W, tickerH);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(0, tickerY, W, 1);
    ctx.fillStyle = template.accent;
    ctx.fillRect(0, tickerY, 206, tickerH);
    const tPulse = 0.45 + 0.55 * Math.sin(now / 260);
    ctx.save();
    ctx.globalAlpha *= tPulse;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(24, tickerY + tickerH / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 14px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.fillText((template.badgeText || "UPDATES").toUpperCase().slice(0, 12), 38, tickerY + tickerH / 2);
    ctx.font = `600 17px ${sansFont}`;
    ctx.fillStyle = "#f4f4f4";
    const tickerText = template.tickerText.trim().slice(0, 260) + "    |    ";
    const cycleWidth = Math.max(180, ctx.measureText(tickerText).width);
    const tickerOffset = (now / 40) % cycleWidth;
    ctx.save();
    ctx.beginPath();
    ctx.rect(214, tickerY, W - 214, tickerH);
    ctx.clip();
    for (let x = 224 - tickerOffset; x < W; x += cycleWidth) ctx.fillText(tickerText, x, tickerY + tickerH / 2);
    ctx.restore();
  }

  // Brand Logo / Network Bug (Top-Right) — subtle & tasteful, skips story-spotlight where CTA already carries brand
  if (template.showLogo && archetype !== "story-spotlight") {
    if (template.logoDataUrl) {
      drawLogo(ctx, template.logoDataUrl, W - 360, 46, 286, 104);
    } else if (archetype !== "split-editorial" && archetype !== "arch-poster") {
      const label = template.brandLabel.toUpperCase().slice(0, 26);
      ctx.font = `700 20px ${sansFont}`;
      const tw = Math.min(320, ctx.measureText(label).width);
      drawRoundedRect(ctx, W - tw - 104, 48, tw + 52, 44, 8);
      ctx.fillStyle = hexToRgba(template.background, lightTheme ? 0.88 : 0.78);
      ctx.fill();
      ctx.fillStyle = template.accent;
      ctx.fillRect(W - tw - 104, 48, 6, 44);
      ctx.fillStyle = template.foreground;
      ctx.fillText(label, W - tw - 82, 70);
    }
  }

  } finally {
    if (origFillText) ctx.fillText = origFillText;
    if (origStrokeText) ctx.strokeText = origStrokeText;
    if (options?.onTextBounds) {
      options.onTextBounds(collectedBounds);
    }
    ctx.restore();
  }
  return true;
}

/** Exports any LiveGraphicTemplate as a high-res PNG or JPEG matching its aspect ratio. */
export function renderLiveGraphicToPng(
  template: LiveGraphicTemplate,
  width?: number,
  height?: number,
  options?: { transparent?: boolean; now?: number; format?: "png" | "jpeg" }
): string {
  const dims = getAspectDimensions(template.aspectRatio);
  const outW = width ?? dims.width;
  const outH = height ?? dims.height;
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const isJpeg = options?.format === "jpeg";
  if (isJpeg || !options?.transparent) {
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, outW, outH);
  }
  const now = options?.now ?? Date.now();
  drawLiveGraphicTemplate(
    ctx,
    { active: true, template: { ...template, animation: "none" }, changedAt: now - 10_000 },
    outW,
    outH,
    now
  );
  return isJpeg ? canvas.toDataURL("image/jpeg", 0.94) : canvas.toDataURL("image/png");
}
