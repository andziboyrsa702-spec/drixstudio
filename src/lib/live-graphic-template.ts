export type LiveGraphicAnimation = "none" | "fade" | "slide-up" | "slide-left" | "zoom";
export type LiveGraphicVariant = "lower-third" | "full-screen" | "scoreboard" | "podcast" | "church" | "countdown";
export type LiveGraphicCategory = "Church" | "News" | "Sports" | "Podcast" | "Corporate" | "Events" | "Social";
export type LiveGraphicStylePreset = "broadcast" | "editorial" | "glass" | "minimal" | "sport";
export type LiveGraphicAspectRatio = "16:9" | "9:16" | "4:5" | "1:1";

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
  | "youtube-impact";

export type LiveGraphicCustomLayerKind =
  | "text"
  | "pill"
  | "rect"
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
  color: string;
  background: string;
  opacity: number;
  borderRadius: number;
  align: "left" | "center" | "right";
  visible: boolean;
  locked?: boolean;
};

export type LiveGraphicTemplate = {
  schemaVersion: 1;
  id: string;
  name: string;
  category: LiveGraphicCategory;
  variant: LiveGraphicVariant;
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
  backgroundScrimOpacity?: number;
  fontFamily?: string;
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

export const DESIGNER_COLOR_PALETTES: DesignerColorPalette[] = [
  { id: "signal-crimson", name: "Signal Broadcast", accent: "#ed1c2b", accentSecondary: "#2d8cff", background: "#0b0e14", foreground: "#ffffff", muted: "#b7c1d1" },
  { id: "obsidian-gold", name: "Obsidian & Gold", accent: "#d8b163", accentSecondary: "#8a6227", background: "#0e0f14", foreground: "#fffbf2", muted: "#d2cab8" },
  { id: "midnight-cobalt", name: "Midnight Network", accent: "#2563eb", accentSecondary: "#06b6d4", background: "#08101e", foreground: "#f8fafc", muted: "#9db4d2" },
  { id: "emerald-pitch", name: "Stadium Emerald", accent: "#10b981", accentSecondary: "#f59e0b", background: "#071310", foreground: "#ffffff", muted: "#b5d6c9" },
  { id: "studio-terracotta", name: "Warm Podcast", accent: "#f97316", accentSecondary: "#fbbf24", background: "#141013", foreground: "#ffffff", muted: "#d5c6be" },
  { id: "arctic-editorial", name: "Swiss Ivory & Ink", accent: "#e11d48", accentSecondary: "#0f172a", background: "#f4f1ea", foreground: "#111318", muted: "#4b5563" },
  { id: "arena-electric", name: "Arena Hyper", accent: "#f43f5e", accentSecondary: "#3b82f6", background: "#0c0a16", foreground: "#ffffff", muted: "#c7c3dc" },
  { id: "forest-luxury", name: "Emerald Velvet", accent: "#d4af37", accentSecondary: "#34d399", background: "#0a1612", foreground: "#faf8f2", muted: "#b7c9c0" },
  { id: "cinema-amber", name: "Cinema Teal & Amber", accent: "#f59e0b", accentSecondary: "#0ea5e9", background: "#0c1317", foreground: "#f8fafc", muted: "#aebfc9" },
  { id: "monochrome-pro", name: "Apple Graphite", accent: "#ffffff", accentSecondary: "#64748b", background: "#0c0d10", foreground: "#f8fafc", muted: "#9aa3b2" }
];

export function getAspectDimensions(ratio?: LiveGraphicAspectRatio): { width: number; height: number } {
  if (ratio === "9:16") return { width: 1080, height: 1920 };
  if (ratio === "4:5") return { width: 1080, height: 1350 };
  if (ratio === "1:1") return { width: 1080, height: 1080 };
  return { width: 1920, height: 1080 };
}

const animations = new Set<LiveGraphicAnimation>(["none", "fade", "slide-up", "slide-left", "zoom"]);
const variants = new Set<LiveGraphicVariant>(["lower-third", "full-screen", "scoreboard", "podcast", "church", "countdown"]);
const categories = new Set<LiveGraphicCategory>(["Church", "News", "Sports", "Podcast", "Corporate", "Events", "Social"]);
const stylePresets = new Set<LiveGraphicStylePreset>(["broadcast", "editorial", "glass", "minimal", "sport"]);
const aspectRatios = new Set<LiveGraphicAspectRatio>(["16:9", "9:16", "4:5", "1:1"]);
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
  "youtube-impact"
]);
const layerKinds = new Set<LiveGraphicCustomLayerKind>(["text", "pill", "rect", "accent-bar", "divider", "live-badge"]);
const layerAligns = new Set<"left" | "center" | "right">(["left", "center", "right"]);
const hex = /^#[0-9a-f]{6}$/i;

function isSafeImageSrc(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.length <= 1_800_000 &&
    (/^data:image\/(png|jpeg|webp);base64,/i.test(value) || /^https:\/\//i.test(value))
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
  if (typeof layer.color !== "string" || !hex.test(layer.color)) return false;
  if (typeof layer.background !== "string" || !hex.test(layer.background)) return false;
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
  if (typeof item.showLogo !== "boolean" || typeof item.showEyebrow !== "boolean" || typeof item.showSubtitle !== "boolean" || typeof item.showTicker !== "boolean") return false;
  if (typeof item.tickerText !== "string" || item.tickerText.length > 260) return false;
  if (typeof item.titleScale !== "number" || item.titleScale < 50 || item.titleScale > 150) return false;
  if (typeof item.titleY !== "number" || item.titleY < 250 || item.titleY > 1500) return false;
  if (typeof item.animationDurationMs !== "number" || item.animationDurationMs < 150 || item.animationDurationMs > 5000) return false;
  if (typeof item.fontFamily !== "undefined" && (typeof item.fontFamily !== "string" || item.fontFamily.length > 120)) return false;
  if (typeof item.logoDataUrl !== "undefined" && (!isSafeImageSrc(item.logoDataUrl) || (item.logoDataUrl as string).length > 950_000)) return false;
  if (typeof item.backgroundImageDataUrl !== "undefined" && !isSafeImageSrc(item.backgroundImageDataUrl)) return false;
  if (typeof item.backgroundScrimOpacity !== "undefined" && (typeof item.backgroundScrimOpacity !== "number" || item.backgroundScrimOpacity < 0 || item.backgroundScrimOpacity > 95)) return false;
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

/** 32 Art-Directed Studio Broadcast, Worship, Sports, Podcast, Corporate, Event & Social Live Templates */
export const LIVE_GRAPHIC_CATALOG: LiveGraphicTemplate[] = [
  // ── NEWS & BROADCAST (5) ────────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "news-prime",
    name: "Prime Breaking News Desk",
    category: "News",
    variant: "lower-third",
    archetype: "broadcast-desk",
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
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "BREAKING: MARKETS RALLY ON RATE DECISION  ·  LIVE PRESS BRIEFING AT 14:00 CAT  ·  FULL ANALYSIS ON DRIX NEWS 24",
    titleScale: 100,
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
    name: "Special Report Full-Screen Opener",
    category: "News",
    variant: "full-screen",
    archetype: "editorial-magazine",
    stylePreset: "broadcast",
    badgeText: "SPECIAL REPORT",
    eyebrow: "DEVELOPING STORY · LIVE NETWORK COVERAGE",
    title: "ELECTION NIGHT LIVE",
    subtitle: "Real-time results, regional projections & studio panel analysis",
    brandLabel: "DRIX NETWORK",
    accent: "#dc2626",
    accentSecondary: "#1d4ed8",
    background: "#0b0d14",
    foreground: "#ffffff",
    muted: "#c6ceda",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "POLLS CLOSING ACROSS KEY PROVINCES  ·  LIVE RESULTS DESK STANDING BY  ·  DRIX NETWORK COVERAGE",
    titleScale: 100,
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
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 102,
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
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "COMING UP ON THE EVENING EDITION  ·  SEND YOUR REPORTS TO NEWS@DRIXSTUDIO.COM",
    titleScale: 96,
    titleY: 420,
    animation: "fade",
    animationDurationMs: 650
  },

  // ── CHURCH & MINISTRY (5) ───────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "church-worship",
    name: "Sunday Worship Cinematic Welcome",
    category: "Church",
    variant: "church",
    archetype: "worship-cinematic",
    stylePreset: "editorial",
    badgeText: "SUNDAY EXPERIENCE",
    eyebrow: "WELCOME HOME · LIVE WORSHIP",
    title: "GRACE & PRESENCE",
    subtitle: "09:00 & 11:00 Services  ·  In-Person & Livestream Worldwide",
    brandLabel: "GRACE CATHEDRAL",
    accent: "#d8b163",
    accentSecondary: "#8f6929",
    background: "#0d0e14",
    foreground: "#fffaf0",
    muted: "#d5cbb9",
    fontFamily: "Georgia, 'Times New Roman', serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "WELCOME TO SUNDAY WORSHIP · PRAYER ROOM OPEN · MIDWEEK ENCOUNTER WEDNESDAY 19:00",
    titleScale: 100,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 900
  },
  {
    schemaVersion: 1,
    id: "church-lyrics-pro",
    name: "Live Worship Lyrics Plate (ProPresenter Style)",
    category: "Church",
    variant: "lower-third",
    archetype: "worship-lyrics",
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
    fontFamily: "Inter, system-ui, sans-serif",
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
    name: "Scripture & Sermon Gold Frame",
    category: "Church",
    variant: "full-screen",
    archetype: "worship-cinematic",
    stylePreset: "editorial",
    badgeText: "PSALM 23:1–3",
    eyebrow: "TODAY'S SCRIPTURE READING",
    title: "The Lord Is My Shepherd",
    subtitle: "He refreshes my soul. He guides me along the right paths for His name's sake.",
    brandLabel: "SUNDAY MESSAGE",
    accent: "#d4ab5f",
    accentSecondary: "#9b7332",
    background: "#13100b",
    foreground: "#fffaf0",
    muted: "#d9ceba",
    fontFamily: "Georgia, 'Times New Roman', serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 94,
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
    stylePreset: "editorial",
    badgeText: "THIS WEEK",
    eyebrow: "CHURCH LIFE & UPCOMING GATHERINGS",
    title: "WEEKLY SCHEDULE",
    subtitle: "SUN 09:00|Family Worship & Kids Church|WED 19:00|Prayer & Bible Study Night|FRI 18:30|Youth Encounter Live",
    brandLabel: "GRACE FELLOWSHIP",
    accent: "#d8b163",
    accentSecondary: "#34d399",
    background: "#0f1117",
    foreground: "#fffaf0",
    muted: "#cfc7b7",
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
    id: "sports-basketball-bug",
    name: "Arena Basketball Finals Scoreboard",
    category: "Sports",
    variant: "scoreboard",
    archetype: "sports-espn",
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
    id: "sports-matchup-vs",
    name: "Championship Matchup VS Promo Slate",
    category: "Sports",
    variant: "full-screen",
    archetype: "sports-versus",
    stylePreset: "sport",
    badgeText: "LIVE TONIGHT",
    eyebrow: "CUP FINAL · LIVE BROADCAST",
    title: "CITY UTD VS ROVERS",
    subtitle: "SATURDAY 20:00 CAT  ·  NATIONAL STADIUM",
    brandLabel: "DRIX SPORTS",
    accent: "#ef4444",
    accentSecondary: "#2563eb",
    background: "#090b12",
    foreground: "#ffffff",
    muted: "#cbd5e1",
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
    titleScale: 100,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 500
  },
  {
    schemaVersion: 1,
    id: "sports-player-stat",
    name: "Player Stat & MVP Spotlight Bar",
    category: "Sports",
    variant: "lower-third",
    archetype: "broadcast-desk",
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
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 102,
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
    stylePreset: "sport",
    badgeText: "BO5 · MAP 3",
    eyebrow: "PRO SERIES GRAND FINALS",
    title: "NOVA  2 — 1  APEX",
    subtitle: "ROUND 19 · LIVE ARENA FEED",
    brandLabel: "DRIX ESPORTS",
    accent: "#ec4899",
    accentSecondary: "#06b6d4",
    background: "#0c0916",
    foreground: "#ffffff",
    muted: "#d2c7e3",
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

  // ── PODCAST & TALK SHOWS (5) ────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "podcast-guest",
    name: "Podcast Guest Glass Card + Live EQ",
    category: "Podcast",
    variant: "podcast",
    archetype: "podcast-studio",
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
    name: "Editorial Podcast Chapter Divider",
    category: "Podcast",
    variant: "full-screen",
    archetype: "editorial-magazine",
    stylePreset: "editorial",
    badgeText: "CHAPTER 02",
    eyebrow: "THE DRIX SHOW  ·  SEASON 4",
    title: "BUILDING INDEPENDENT MEDIA",
    subtitle: "Multi-cam lighting, vocal mastering & growing an audience that cares",
    brandLabel: "DRIX PODCAST",
    accent: "#f59e0b",
    accentSecondary: "#ef4444",
    background: "#12100c",
    foreground: "#ffffff",
    muted: "#d6cbb8",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 94,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 700
  },
  {
    schemaVersion: 1,
    id: "podcast-pull-quote",
    name: "Viral Podcast Pull-Quote Card",
    category: "Podcast",
    variant: "full-screen",
    archetype: "social-quote",
    stylePreset: "editorial",
    badgeText: "HIGHLIGHT",
    eyebrow: "EPISODE 48 · KEY TAKEAWAY",
    title: "Consistency beats equipment every single week.",
    subtitle: "Alex Morgan  ·  Founder & Creative Director",
    brandLabel: "THE DRIX SHOW",
    accent: "#f97316",
    accentSecondary: "#fbbf24",
    background: "#121014",
    foreground: "#ffffff",
    muted: "#cfc4bd",
    fontFamily: "Georgia, 'Times New Roman', serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 92,
    titleY: 520,
    animation: "fade",
    animationDurationMs: 700
  },

  // ── CORPORATE & KEYNOTES (4) ────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "corporate-keynote",
    name: "Executive Keynote Magazine Opener",
    category: "Corporate",
    variant: "full-screen",
    archetype: "editorial-magazine",
    stylePreset: "minimal",
    badgeText: "KEYNOTE 2026",
    eyebrow: "ANNUAL LEADERSHIP SUMMIT",
    title: "DESIGNING WHAT'S NEXT",
    subtitle: "Product Craft · Global Infrastructure · Creative Freedom",
    brandLabel: "DRIX SUMMIT",
    accent: "#3b82f6",
    accentSecondary: "#06b6d4",
    background: "#0a0f1a",
    foreground: "#ffffff",
    muted: "#b5c5dc",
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
    stylePreset: "minimal",
    badgeText: "LIVE AGENDA",
    eyebrow: "MAIN AUDITORIUM · DAY ONE",
    title: "TODAY'S SESSIONS",
    subtitle: "09:30|Opening Keynote & Live Demo|11:00|Engineering Panel Q&A|13:30|Creator Studio Showcase",
    brandLabel: "DRIX SUMMIT",
    accent: "#3b82f6",
    accentSecondary: "#10b981",
    background: "#0b0f18",
    foreground: "#ffffff",
    muted: "#b2c0d4",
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
    name: "Swiss Editorial Speaker Lower-Third",
    category: "Corporate",
    variant: "lower-third",
    archetype: "podcast-studio",
    stylePreset: "minimal",
    badgeText: "KEYNOTE",
    eyebrow: "CHIEF PRODUCT OFFICER",
    title: "Naledi Khumalo",
    subtitle: "Q4 Architecture Roadmap & Live Studio Preview",
    brandLabel: "TOWN HALL LIVE",
    accent: "#60a5fa",
    accentSecondary: "#3b82f6",
    background: "#0c121e",
    foreground: "#f8fafc",
    muted: "#aebed4",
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

  // ── EVENTS & MUSIC (4) ──────────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "event-countdown",
    name: "Orbital Ring Starting Soon Countdown",
    category: "Events",
    variant: "countdown",
    archetype: "countdown-orbital",
    stylePreset: "broadcast",
    badgeText: "STARTING SOON",
    eyebrow: "WE GO LIVE IN",
    title: "05:00",
    subtitle: "Grab your headphones · Broadcast begins shortly",
    brandLabel: "DRIX LIVE",
    accent: "#ed1c2b",
    accentSecondary: "#3b82f6",
    background: "#0a0c10",
    foreground: "#ffffff",
    muted: "#c5cbd6",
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
    id: "concert-title",
    name: "Festival Main Stage Artist Overlay",
    category: "Events",
    variant: "lower-third",
    archetype: "podcast-studio",
    stylePreset: "sport",
    badgeText: "ON STAGE",
    eyebrow: "MAIN STAGE · LIVE PERFORMANCE",
    title: "THE MIDNIGHT COLLECTIVE",
    subtitle: "Cape Town Arena  ·  48 kHz Live Console Mix",
    brandLabel: "FESTIVAL LIVE",
    accent: "#ec4899",
    accentSecondary: "#8b5cf6",
    background: "#140b18",
    foreground: "#ffffff",
    muted: "#e2c8dc",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 102,
    titleY: 755,
    animation: "slide-left",
    animationDurationMs: 480
  },
  {
    schemaVersion: 1,
    id: "event-ivory-gala",
    name: "Awards & Gala Luxury Ivory Slate",
    category: "Events",
    variant: "full-screen",
    archetype: "editorial-magazine",
    stylePreset: "editorial",
    badgeText: "AWARDS 2026",
    eyebrow: "ANNUAL CREATIVE EXCELLENCE GALA",
    title: "BEST PRODUCTION STUDIO",
    subtitle: "Presented Live from Sandton Convention Hall",
    brandLabel: "CREATIVE AWARDS",
    accent: "#b91c1c",
    accentSecondary: "#d97706",
    background: "#f4f1ea",
    foreground: "#121318",
    muted: "#4b5563",
    fontFamily: "Georgia, 'Times New Roman', serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 96,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 800
  },
  {
    schemaVersion: 1,
    id: "event-closing-slate",
    name: "Broadcast Ending & Replay Slate",
    category: "Events",
    variant: "church",
    archetype: "worship-cinematic",
    stylePreset: "minimal",
    badgeText: "THANK YOU",
    eyebrow: "END OF BROADCAST",
    title: "SEE YOU NEXT TIME",
    subtitle: "Full 4K replay available now · Follow @drixstudio",
    brandLabel: "DRIX STUDIO",
    accent: "#ed1c2b",
    accentSecondary: "#2563eb",
    background: "#0a0c10",
    foreground: "#ffffff",
    muted: "#b8c0cd",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 96,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 850
  },

  // ── SOCIAL & CREATORS (4) ───────────────────────────────────────────────
  {
    schemaVersion: 1,
    id: "social-youtube-impact",
    name: "YouTube High-Impact Intro / Thumbnail",
    category: "Social",
    variant: "full-screen",
    archetype: "youtube-impact",
    stylePreset: "sport",
    badgeText: "4K STUDIO GUIDE",
    eyebrow: "COMPLETE WORKFLOW BREAKDOWN",
    title: "EDIT LIKE A PRO IN 10 MINS",
    subtitle: "Color Grading · Vocal Mastering · Live Broadcast Switching",
    brandLabel: "DRIX CREATORS",
    accent: "#ed1c2b",
    accentSecondary: "#f59e0b",
    background: "#0a0b10",
    foreground: "#ffffff",
    muted: "#d1d5db",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 104,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 450
  },
  {
    schemaVersion: 1,
    id: "social-promo-card",
    name: "Creator Product & Episode Promo Card",
    category: "Social",
    variant: "full-screen",
    archetype: "social-editorial",
    stylePreset: "glass",
    badgeText: "NEW RELEASE",
    eyebrow: "STREAMING NOW ON ALL PLATFORMS",
    title: "BEHIND THE STUDIO",
    subtitle: "Watch the full documentary episode · Link in bio",
    brandLabel: "DRIX ORIGINALS",
    accent: "#2563eb",
    accentSecondary: "#06b6d4",
    background: "#090f1d",
    foreground: "#ffffff",
    muted: "#b6c7df",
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
    id: "social-vertical-reel",
    name: "Vertical 9:16 Live Reel & TikTok Frame",
    category: "Social",
    variant: "full-screen",
    archetype: "social-editorial",
    aspectRatio: "9:16",
    stylePreset: "glass",
    badgeText: "LIVE REEL",
    eyebrow: "CREATOR TIPS · PART 1",
    title: "STUDIO SOUND IN 60 SECONDS",
    subtitle: "Save this EQ & compression chain for your next vocal",
    brandLabel: "@DRIXSTUDIO",
    accent: "#ed1c2b",
    accentSecondary: "#f97316",
    background: "#0c0d12",
    foreground: "#ffffff",
    muted: "#c6cdd9",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 96,
    titleY: 540,
    animation: "slide-up",
    animationDurationMs: 500
  },
  {
    schemaVersion: 1,
    id: "social-square-quote",
    name: "Square 1:1 Editorial Quote Post",
    category: "Social",
    variant: "full-screen",
    archetype: "social-quote",
    aspectRatio: "1:1",
    stylePreset: "editorial",
    badgeText: "DAILY CRAFT",
    eyebrow: "STUDIO PHILOSOPHY",
    title: "Great sound makes good video feel cinematic.",
    subtitle: "DRIX Audio Engineering Lab",
    brandLabel: "DRIX STUDIO",
    accent: "#d8b163",
    accentSecondary: "#ed1c2b",
    background: "#101218",
    foreground: "#fffaf0",
    muted: "#cfc8ba",
    fontFamily: "Georgia, 'Times New Roman', serif",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 92,
    titleY: 520,
    animation: "fade",
    animationDurationMs: 650
  }
];

const imageCache = new Map<string, HTMLImageElement>();

function getCachedImage(src: string): HTMLImageElement | null {
  let image = imageCache.get(src);
  if (!image && typeof Image !== "undefined") {
    image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => { /* next compositor frame paints decoded asset */ };
    image.src = src;
    imageCache.set(src, image);
  }
  return image && image.complete && image.naturalWidth > 0 ? image : null;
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

function drawCoverPhoto(ctx: CanvasRenderingContext2D, src: string, width: number, height: number, scrimOpacity: number, tintColor: string) {
  const image = getCachedImage(src);
  if (!image) return false;
  const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * ratio;
  const h = image.naturalHeight * ratio;
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  ctx.fillStyle = hexToRgba(tintColor, Math.max(0, Math.min(0.95, scrimOpacity / 100)));
  ctx.fillRect(0, 0, width, height);
  return true;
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
  template: LiveGraphicTemplate
) {
  if (template.backgroundImageDataUrl && drawCoverPhoto(ctx, template.backgroundImageDataUrl, W, H, template.backgroundScrimOpacity ?? 55, bg)) {
    return;
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  if (typeof ctx.createRadialGradient === "function") {
    const g1 = ctx.createRadialGradient(W * 0.84, H * 0.16, 20, W * 0.84, H * 0.16, Math.max(W, H) * 0.56);
    g1.addColorStop(0, hexToRgba(accent, 0.24));
    g1.addColorStop(1, hexToRgba(accent, 0));
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.14, H * 0.88, 20, W * 0.14, H * 0.88, Math.max(W, H) * 0.52);
    g2.addColorStop(0, hexToRgba(secondary, 0.2));
    g2.addColorStop(1, hexToRgba(secondary, 0));
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }
  // Subtle architectural grid texture
  ctx.strokeStyle = hexToRgba(template.foreground, 0.035);
  ctx.lineWidth = 1;
  const step = 96;
  for (let x = step; x < W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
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
  ctx.save();
  // Soft drop shadow layer
  drawRoundedRect(ctx, x, y + 10, w, h, radius);
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = hexToRgba(bg, alpha);
  ctx.fill();

  // Top specular rim highlight (signature Apple / broadcast glass finish)
  if (typeof ctx.createLinearGradient === "function") {
    const sheen = ctx.createLinearGradient(x, y, x, y + h);
    sheen.addColorStop(0, "rgba(255,255,255,0.11)");
    sheen.addColorStop(0.28, "rgba(255,255,255,0.02)");
    sheen.addColorStop(1, "rgba(0,0,0,0.18)");
    drawRoundedRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = sheen;
    ctx.fill();
  }

  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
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
  const fontFamily = template.fontFamily || "Inter, Arial, sans-serif";
  for (const layer of template.customLayers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, Math.min(1, layer.opacity / 100));

    if (layer.kind === "rect" || layer.kind === "accent-bar") {
      drawRoundedRect(ctx, layer.x, layer.y, layer.width, layer.height, layer.borderRadius);
      ctx.fillStyle = layer.background;
      ctx.fill();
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
      ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const textOffsetX = layer.kind === "live-badge" ? 10 : 0;
      ctx.fillText(fittedText(ctx, layer.text, Math.max(20, layer.width - 28)), layer.x + layer.width / 2 + textOffsetX, layer.y + layer.height / 2);
    } else if (layer.kind === "text") {
      ctx.fillStyle = layer.color;
      ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${fontFamily}`;
      ctx.textAlign = layer.align;
      ctx.textBaseline = "middle";
      const anchorX = layer.align === "center" ? layer.x + layer.width / 2 : layer.align === "right" ? layer.x + layer.width : layer.x;
      ctx.fillText(fittedText(ctx, layer.text, layer.width), anchorX, layer.y + layer.height / 2);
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
  now = Date.now()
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
  const fontFamily = template.fontFamily || "Inter, Arial, sans-serif";
  const sansFont = "Inter, system-ui, Arial, sans-serif";
  const secondary = template.accentSecondary || "#2d8cff";
  const archetype = resolveArchetype(template);

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(width / 2 + (template.animation === "slide-left" ? offset : 0), height / 2 + (template.animation === "slide-up" ? offset : 0));
  ctx.scale(scale, scale);
  ctx.translate(-width / 2, -height / 2);
  ctx.scale(sx, sy);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  // ── 1. BROADCAST DESK LOWER THIRD (CNN / BBC / Sky News Pro) ───────────
  if (archetype === "broadcast-desk") {
    const cardX = 88;
    const cardY = Math.max(520, Math.min(H - 280, template.titleY));
    const cardW = Math.min(W - 176, 1340);
    const cardH = 212;

    drawGlassPlate(ctx, cardX, cardY, cardW, cardH, 10, template.background, 0.94);

    // Dual-layer left geometric accent wedge
    drawSlantedBar(ctx, cardX - 4, cardY, 26, cardH, 10);
    ctx.fillStyle = template.accent;
    ctx.fill();
    drawSlantedBar(ctx, cardX + 18, cardY + 22, 8, cardH - 44, 6);
    ctx.fillStyle = hexToRgba(secondary, 0.85);
    ctx.fill();

    // Top skewed status ribbon + live pulsing dot + clock
    const badge = (template.badgeText || "LIVE").toUpperCase().slice(0, 18);
    drawSlantedBar(ctx, cardX + 36, cardY - 26, 214, 42, 12);
    ctx.fillStyle = template.accent;
    ctx.fill();
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    ctx.save();
    ctx.globalAlpha *= pulse;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cardX + 64, cardY - 5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 18px ${sansFont}`;
    ctx.fillText(badge, cardX + 82, cardY - 4);

    // Live UTC/Local studio clock capsule next to badge
    const d = new Date(now);
    const clockStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
    drawSlantedBar(ctx, cardX + 256, cardY - 26, 136, 42, 12);
    ctx.fillStyle = "rgba(18,24,36,0.95)";
    ctx.fill();
    ctx.fillStyle = "#d4deec";
    ctx.font = `700 17px 'IBM Plex Mono', monospace`;
    ctx.textAlign = "center";
    ctx.fillText(clockStr, cardX + 324, cardY - 4);
    ctx.textAlign = "left";

    // Content rows
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), cardW - 120), cardX + 52, cardY + 54);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${(56 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, cardW - 110), cardX + 52, cardY + 114);

    // Subtle bottom sub-bar separator
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(cardX + 52, cardY + 154, cardW - 96, 1.5);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 25px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, cardW - 120), cardX + 52, cardY + 182);
    }
  }

  // ── 2. EDITORIAL MAGAZINE / KEYNOTE (Apple / Vogue / Swiss Pro) ────────
  else if (archetype === "editorial-magazine") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Architectural framing hairlines
    ctx.strokeStyle = hexToRgba(template.foreground, 0.12);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    // Ghost oversized watermark typography in background
    ctx.save();
    ctx.fillStyle = hexToRgba(template.foreground, 0.045);
    ctx.font = `900 ${Math.round(W * 0.145)}px ${fontFamily}`;
    ctx.fillText(template.brandLabel.toUpperCase().slice(0, 12), 96, H * 0.8);
    ctx.restore();

    // Left vertical editorial spine
    drawRoundedRect(ctx, 118, H * 0.22, 10, H * 0.56, 5);
    ctx.fillStyle = template.accent;
    ctx.fill();

    // Top badge index pill
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 168, H * 0.24, 240, 44, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.16);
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
      ctx.font = `800 28px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 320), 168, H * 0.34);
    }

    // Multi-line bold editorial headline
    const headlineSize = Math.round(((W < 1200 ? 78 : 102) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${headlineSize}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W - 340, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, 168, H * 0.46 + idx * (headlineSize * 1.12));
    });

    const subY = H * 0.46 + lines.length * (headlineSize * 1.12) + 34;
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 36px ${sansFont}`;
      const subLines = wrapLines(ctx, template.subtitle, W - 360, 2);
      subLines.forEach((line, idx) => ctx.fillText(line, 168, subY + idx * 48));
    }

    // Dual-tone bottom rule
    ctx.fillStyle = template.accent;
    ctx.fillRect(168, H - 140, 320, 5);
    ctx.fillStyle = secondary;
    ctx.fillRect(496, H - 140, 120, 5);
  }

  // ── 3. SPORTS ESPN PRO SCOREBUG (Dual-Team Colors + Crests + Clock) ────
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

    // Top league ribbon
    drawRoundedRect(ctx, boxX + 24, boxY - 22, 420, 34, 6);
    ctx.fillStyle = "#121824";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = template.muted;
    ctx.font = `700 16px ${sansFont}`;
    ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 390), boxX + 40, boxY - 5);

    // Top-right LIVE badge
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

    // Left Home Team Color Stripe & Crest Badge
    ctx.fillStyle = template.accent;
    ctx.fillRect(boxX, boxY, 16, boxH);
    drawRoundedRect(ctx, boxX + 34, boxY + 34, 78, 78, 16);
    ctx.fillStyle = hexToRgba(template.accent, 0.22);
    ctx.fill();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 30px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText(home.slice(0, 2), boxX + 73, boxY + 75);

    // Home Team Name
    ctx.textAlign = "left";
    ctx.fillStyle = template.foreground;
    ctx.font = `900 38px ${sansFont}`;
    ctx.fillText(fittedText(ctx, home, 280), boxX + 132, boxY + 75);

    // Home Score Tile
    drawSlantedBar(ctx, boxX + 430, boxY + 24, 122, 98, 10);
    ctx.fillStyle = template.accent;
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 54px 'IBM Plex Mono', ${sansFont}`;
    ctx.fillText(String(homeScore), boxX + 491, boxY + 75);

    // Center Match Clock Pill
    drawRoundedRect(ctx, boxX + 568, boxY + 32, 184, 52, 8);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 26px 'IBM Plex Mono', monospace`;
    ctx.fillText((template.matchClock || "45:00").slice(0, 12), boxX + 660, boxY + 59);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `700 15px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle.toUpperCase(), 240), boxX + 660, boxY + 114);
    }

    // Away Score Tile
    drawSlantedBar(ctx, boxX + 768, boxY + 24, 122, 98, 10);
    ctx.fillStyle = secondary;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 54px 'IBM Plex Mono', ${sansFont}`;
    ctx.fillText(String(awayScore), boxX + 829, boxY + 75);

    // Away Team Name
    ctx.textAlign = "right";
    ctx.fillStyle = template.foreground;
    ctx.font = `900 38px ${sansFont}`;
    ctx.fillText(fittedText(ctx, away, 280), boxX + boxW - 132, boxY + 75);

    // Right Away Crest & Color Stripe
    drawRoundedRect(ctx, boxX + boxW - 112, boxY + 34, 78, 78, 16);
    ctx.fillStyle = hexToRgba(secondary, 0.22);
    ctx.fill();
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 30px ${sansFont}`;
    ctx.fillText(away.slice(0, 2), boxX + boxW - 73, boxY + 75);
    ctx.fillStyle = secondary;
    ctx.fillRect(boxX + boxW - 16, boxY, 16, boxH);
    ctx.textAlign = "left";
  }

  // ── 4. SPORTS VERSUS MATCHUP PROMO (45° Kinetic Split) ─────────────────
  else if (archetype === "sports-versus") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Left diagonal team slash
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.56, 0);
    ctx.lineTo(W * 0.44, H);
    ctx.lineTo(0, H);
    ctx.closePath?.();
    ctx.fillStyle = hexToRgba(template.accent, 0.22);
    ctx.fill();

    // Right diagonal team slash
    ctx.beginPath();
    ctx.moveTo(W * 0.56, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(W * 0.44, H);
    ctx.closePath?.();
    ctx.fillStyle = hexToRgba(secondary, 0.22);
    ctx.fill();

    // Diagonal lightning separator line
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W * 0.56, 0);
    ctx.lineTo(W * 0.44, H);
    ctx.stroke();

    // Center VS crest badge
    ctx.fillStyle = "#0a0d14";
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 54px ${sansFont}`;
    ctx.fillText("VS", W / 2, H / 2 + 2);

    // Top event pill
    if (template.showEyebrow) {
      drawRoundedRect(ctx, W / 2 - 280, 92, 560, 50, 999);
      ctx.fillStyle = "rgba(10,13,20,0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 520), W / 2, 118);
    }

    const home = (template.homeTeam || "TEAM A").toUpperCase();
    const away = (template.awayTeam || "TEAM B").toUpperCase();
    // Home team block (Left)
    ctx.fillStyle = template.accent;
    ctx.fillRect(140, H / 2 - 96, 120, 8);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${(78 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, home, W * 0.36), 140, H / 2 - 20);

    // Away team block (Right)
    ctx.fillStyle = secondary;
    ctx.fillRect(W - 260, H / 2 - 96, 120, 8);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${(78 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, away, W * 0.36), W - 140, H / 2 - 20);

    // Bottom venue / kickoff glass bar
    if (template.showSubtitle) {
      drawGlassPlate(ctx, W / 2 - 460, H - 178, 920, 80, 12, "#0a0e16", 0.9);
      ctx.textAlign = "center";
      ctx.fillStyle = template.foreground;
      ctx.font = `700 28px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 860), W / 2, H - 138);
    }
    ctx.textAlign = "left";
  }

  // ── 5. CINEMATIC WORSHIP / SERMON (Volumetric Gold Glow + Bokeh) ───────
  else if (archetype === "worship-cinematic") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Gentle floating golden bokeh particles (animated smoothly via `now`)
    for (let i = 0; i < 14; i++) {
      const px = ((i * 173 + now * 0.008 * (i % 3 + 1)) % (W + 120)) - 60;
      const py = ((i * 119 + Math.sin(now / 1600 + i) * 32) % H + H) % H;
      const r = 10 + (i % 4) * 14;
      ctx.fillStyle = hexToRgba(template.accent, 0.05 + (i % 3) * 0.025);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle frosted sanctuary frame
    drawGlassPlate(ctx, 160, 175, W - 320, H - 350, 22, template.background, 0.62);

    // Ornamental top rule with center diamond
    ctx.strokeStyle = hexToRgba(template.accent, 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 340, 285);
    ctx.lineTo(W / 2 - 24, 285);
    ctx.moveTo(W / 2 + 24, 285);
    ctx.lineTo(W / 2 + 340, 285);
    ctx.stroke();
    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.moveTo(W / 2, 275);
    ctx.lineTo(W / 2 + 10, 285);
    ctx.lineTo(W / 2, 295);
    ctx.lineTo(W / 2 - 10, 285);
    ctx.closePath?.();
    ctx.fill();

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, W / 2 - 150, 322, 300, 38, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.16);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(template.accent, 0.65);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = template.accent;
      ctx.font = `700 18px ${sansFont}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 24), W / 2, 341);
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 440), W / 2, 412);
    }

    const titleSz = Math.round((86 * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${titleSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, W - 440, 2);
    lines.forEach((line, i) => ctx.fillText(line, W / 2, template.titleY + i * (titleSz * 1.15)));

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 32px ${sansFont}`;
      const subY = template.titleY + lines.length * (titleSz * 1.15) + 28;
      const subLines = wrapLines(ctx, template.subtitle, W - 480, 2);
      subLines.forEach((line, i) => ctx.fillText(line, W / 2, subY + i * 44));
    }

    // Bottom ornamental hairline
    ctx.strokeStyle = hexToRgba(template.accent, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 340, H - 245);
    ctx.lineTo(W / 2 + 340, H - 245);
    ctx.stroke();
    ctx.textAlign = "left";
  }

  // ── 6. WORSHIP LYRICS LOWER-THIRD (ProPresenter Transparent Scrim) ─────
  else if (archetype === "worship-lyrics") {
    // Bottom cinematic transparent-to-dark gradient scrim so camera remains 100% clear above!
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
    ctx.font = `800 ${lyricSz}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, W - 220), W / 2, H - 178);

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 40px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - 220), W / 2, H - 110);
    }

    // Centered gold hairline accent
    ctx.fillStyle = template.accent;
    ctx.fillRect(W / 2 - 140, H - 56, 280, 4);
    ctx.textAlign = "left";
  }

  // ── 7. PODCAST STUDIO GLASS CARD + ANIMATED LIVE EQ VISUALIZER ─────────
  else if (archetype === "podcast-studio") {
    const cardX = 88;
    const cardY = Math.max(520, Math.min(H - 270, template.titleY));
    const cardW = 1280;
    const cardH = 216;

    drawGlassPlate(ctx, cardX, cardY, cardW, cardH, 20, template.background, 0.9);

    // Glowing speaker monogram ring on left
    const cx = cardX + 114;
    const cy = cardY + cardH / 2;
    ctx.fillStyle = hexToRgba(template.accent, 0.22);
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = template.foreground;
    ctx.font = `900 50px ${fontFamily}`;
    ctx.fillText((template.title.trim().slice(0, 1) || "D").toUpperCase(), cx, cy + 2);
    ctx.textAlign = "left";

    // Episode / Role badge pill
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
      ctx.font = `800 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 760), cardX + 216, cardY + 58);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${(56 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, 760), cardX + 216, cardY + 118);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 25px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 760), cardX + 216, cardY + 170);
    }

    // Real-time animated 14-bar broadcast audio EQ spectrum on right side of card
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

  // ── 8. DUAL-CAMERA PODCAST STUDIO FRAME (Transparent Camera Cutouts!) ──
  else if (archetype === "podcast-dual-frame") {
    // Top & bottom branded studio bars while keeping the 2 camera windows 100% transparent!
    ctx.fillStyle = hexToRgba(template.background, 0.94);
    ctx.fillRect(0, 0, W, 118);
    ctx.fillRect(0, H - 156, W, 156);
    ctx.fillRect(0, 118, 48, H - 274);
    ctx.fillRect(W - 48, 118, 48, H - 274);
    ctx.fillRect(W / 2 - 14, 118, 28, H - 274);

    // Sleek camera window frames
    const camW = W / 2 - 62;
    const camH = H - 274;
    ctx.strokeStyle = hexToRgba(template.accent, 0.85);
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 118, camW, camH);
    ctx.strokeStyle = hexToRgba(secondary, 0.85);
    ctx.strokeRect(W / 2 + 14, 118, camW, camH);

    // Top show title & LIVE badge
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

    // Host & Guest integrated nameplates inside bottom studio bar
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

    // Topic pill at bottom-right
    if (template.showSubtitle) {
      ctx.textAlign = "right";
      ctx.fillStyle = template.muted;
      ctx.font = `600 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 460), W - 56, H - 88);
      ctx.textAlign = "left";
    }
  }

  // ── 9. ORBITAL RING LIVESTREAM COUNTDOWN ───────────────────────────────
  else if (archetype === "countdown-orbital") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    const cx = W / 2;
    const cy = H / 2 - 14;
    const ringR = Math.min(W, H) * 0.31;

    // Outer faint radar track + 60 second ticks
    ctx.strokeStyle = hexToRgba(template.foreground, 0.1);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Active animated sweeping arc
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

    // Inner subtle ring
    ctx.strokeStyle = hexToRgba(secondary, 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR - 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, cx - 150, cy - ringR - 72, 300, 44, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.2);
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
    ctx.font = `900 ${Math.round((186 * template.titleScale) / 100)}px 'IBM Plex Mono', ${sansFont}`;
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

  // ── 10. SOCIAL EDITORIAL PROMO CARD (Supports 16:9, 9:16, 4:5, 1:1!) ───
  else if (archetype === "social-editorial") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    const pad = Math.round(W * 0.08);
    const cardW = W - pad * 2;
    const cardH = H - pad * 2;
    drawGlassPlate(ctx, pad, pad, cardW, cardH, 28, template.background, 0.78);

    // Top accent bar inside card
    ctx.fillStyle = template.accent;
    ctx.fillRect(pad + 48, pad + 52, 110, 8);
    ctx.fillStyle = secondary;
    ctx.fillRect(pad + 168, pad + 52, 46, 8);

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, pad + 48, pad + 92, 240, 46, 999);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), pad + 168, pad + 116);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 ${W < 1200 ? 28 : 30}px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), cardW - 96), pad + 48, pad + 190);
    }

    const headSz = Math.round(((W < 1200 ? 84 : 96) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${headSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title, cardW - 96, 3);
    lines.forEach((line, i) => ctx.fillText(line, pad + 48, H * 0.42 + i * (headSz * 1.1)));

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `500 ${W < 1200 ? 32 : 36}px ${sansFont}`;
      const subY = H * 0.42 + lines.length * (headSz * 1.1) + 42;
      const subLines = wrapLines(ctx, template.subtitle, cardW - 96, 2);
      subLines.forEach((line, i) => ctx.fillText(line, pad + 48, subY + i * 48));
    }

    // Bottom CTA pill inside social card
    drawRoundedRect(ctx, pad + 48, H - pad - 118, 360, 66, 14);
    ctx.fillStyle = template.accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 22px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText(template.brandLabel.toUpperCase().slice(0, 22), pad + 228, H - pad - 85);
    ctx.textAlign = "left";
  }

  // ── 11. VIRAL PULL-QUOTE CARD (Podcast / Leadership / Scripture) ───────
  else if (archetype === "social-quote") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    const pad = Math.round(W * 0.085);
    drawGlassPlate(ctx, pad, pad, W - pad * 2, H - pad * 2, 26, template.background, 0.72);

    // Sculptural oversized quotation mark
    ctx.fillStyle = hexToRgba(template.accent, 0.32);
    ctx.font = `900 260px Georgia, serif`;
    ctx.fillText("“", pad + 56, pad + 186);

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 24px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - pad * 2 - 140), pad + 72, pad + 92);
    }

    const qSize = Math.round(((W < 1200 ? 64 : 78) * template.titleScale) / 100);
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${qSize}px ${fontFamily}`;
    const qLines = wrapLines(ctx, `“${template.title}”`, W - pad * 2 - 160, 4);
    const startY = H * 0.44 - ((qLines.length - 1) * qSize * 0.45);
    qLines.forEach((line, i) => ctx.fillText(line, pad + 76, startY + i * (qSize * 1.2)));

    // Author attribution footer with vertical accent bar
    const footY = H - pad - 116;
    ctx.fillStyle = template.accent;
    ctx.fillRect(pad + 76, footY - 26, 7, 56);
    if (template.showSubtitle) {
      ctx.fillStyle = template.foreground;
      ctx.font = `700 30px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, W - pad * 2 - 200), pad + 104, footY + 2);
    }
  }

  // ── 12. AUDIENCE Q&A SPOTLIGHT OVERLAY ─────────────────────────────────
  else if (archetype === "qa-spotlight") {
    const cardW = 1360;
    const cardH = 248;
    const cardX = (W - cardW) / 2;
    const cardY = Math.max(460, Math.min(H - 290, template.titleY));

    drawGlassPlate(ctx, cardX, cardY, cardW, cardH, 22, template.background, 0.93);

    // Top accent bar
    ctx.fillStyle = template.accent;
    ctx.fillRect(cardX + 36, cardY, 260, 6);

    // Viewer Q&A Badge pill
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
    ctx.font = `800 ${qSz}px ${fontFamily}`;
    const qLines = wrapLines(ctx, template.title, cardW - 96, 2);
    qLines.forEach((line, i) => ctx.fillText(line, cardX + 48, cardY + 108 + i * (qSz * 1.18)));

    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `600 22px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, cardW - 96), cardX + 48, cardY + cardH - 36);
    }
  }

  // ── 13. LIVE SCHEDULE / 3-SLOT AGENDA BOARD ────────────────────────────
  else if (archetype === "schedule-agenda") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Left Header Column
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 110, 120, 240, 44, 8);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 18px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 20), 230, 142);
      ctx.textAlign = "left";
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 26px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), 1100), 110, 214);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${Math.round((78 * template.titleScale) / 100)}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, 1260), 110, 294);

    // Parse pipe-separated agenda rows ("09:30|Opening Keynote|11:00|Panel Q&A|13:30|Showcase")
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
      const y = 390 + idx * 144;
      const isFirst = idx === 0;
      drawGlassPlate(ctx, 110, y, W - 220, 118, 16, isFirst ? "#171f2e" : template.background, 0.9);
      ctx.fillStyle = isFirst ? template.accent : hexToRgba(secondary, 0.75);
      ctx.fillRect(110, y, 12, 118);

      drawRoundedRect(ctx, 152, y + 32, 210, 54, 10);
      ctx.fillStyle = isFirst ? template.accent : "rgba(255,255,255,0.08)";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 24px 'IBM Plex Mono', monospace`;
      ctx.fillText(row.time.slice(0, 12), 257, y + 60);

      ctx.textAlign = "left";
      ctx.fillStyle = template.foreground;
      ctx.font = `800 36px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, row.label, W - 640), 394, y + 60);

      if (isFirst) {
        drawRoundedRect(ctx, W - 290, y + 38, 146, 40, 999);
        ctx.fillStyle = hexToRgba(template.accent, 0.24);
        ctx.fill();
        ctx.fillStyle = template.accent;
        ctx.font = `800 16px ${sansFont}`;
        ctx.textAlign = "center";
        ctx.fillText("UP NEXT", W - 217, y + 58);
        ctx.textAlign = "left";
      }
    });
  }

  // ── 14. YOUTUBE / CREATOR HIGH-IMPACT COVER ────────────────────────────
  else if (archetype === "youtube-impact") {
    fillAmbientBackdrop(ctx, W, H, template.background, template.accent, secondary, template);

    // Bold diagonal kinetic ribbon across right half
    ctx.beginPath();
    ctx.moveTo(W * 0.62, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(W * 0.48, H);
    ctx.closePath?.();
    ctx.fillStyle = hexToRgba(template.accent, 0.18);
    ctx.fill();

    // Accent slanted badge
    if (template.badgeText?.trim()) {
      drawSlantedBar(ctx, 112, 168, 320, 58, 16);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 26px ${sansFont}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), 272, 198);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = secondary;
      ctx.font = `800 30px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.eyebrow.toUpperCase(), W - 240), 116, 276);
    }

    // Ultra-bold stacked display headline with dark backing shadow
    const bigSz = Math.round((118 * template.titleScale) / 100);
    ctx.font = `900 ${bigSz}px ${fontFamily}`;
    const lines = wrapLines(ctx, template.title.toUpperCase(), W - 260, 2);
    lines.forEach((line, i) => {
      const ly = 410 + i * (bigSz * 1.12);
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillText(line, 122, ly + 8);
      ctx.fillStyle = i === 1 ? template.accent : template.foreground;
      ctx.fillText(line, 116, ly);
    });

    if (template.showSubtitle) {
      drawGlassPlate(ctx, 116, H - 220, Math.min(W - 232, 1140), 86, 14, "#0d1119", 0.9);
      ctx.fillStyle = template.accent;
      ctx.fillRect(116, H - 220, 10, 86);
      ctx.fillStyle = template.foreground;
      ctx.font = `700 30px ${sansFont}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 1080), 152, H - 177);
    }
  }

  // Render custom Canva/Adobe draggable layers on top
  drawCustomLayers(ctx, template, now);

  // Scrolling News/Broadcast Ticker Bar
  if (template.showTicker && template.tickerText.trim()) {
    const tickerY = H - 46;
    ctx.fillStyle = "rgba(7,11,17,0.96)";
    ctx.fillRect(0, tickerY, W, 46);
    ctx.fillStyle = template.accent;
    ctx.fillRect(0, tickerY, 178, 46);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 16px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText((template.badgeText || "UPDATES").toUpperCase().slice(0, 12), 89, tickerY + 23);
    ctx.textAlign = "left";
    ctx.font = `600 18px ${sansFont}`;
    const tickerText = template.tickerText.trim().slice(0, 260) + "   •   ";
    const cycleWidth = Math.max(180, ctx.measureText(tickerText).width);
    const tickerOffset = (now / 38) % cycleWidth;
    ctx.save();
    ctx.beginPath();
    ctx.rect(186, tickerY, W - 186, 46);
    ctx.clip();
    for (let x = 194 - tickerOffset; x < W; x += cycleWidth) ctx.fillText(tickerText, x, tickerY + 23);
    ctx.restore();
  }

  // Brand Logo / Network Bug (Top-Right)
  if (template.showLogo) {
    if (template.logoDataUrl) {
      drawLogo(ctx, template.logoDataUrl, W - 360, 46, 286, 104);
    } else {
      const label = template.brandLabel.toUpperCase().slice(0, 26);
      ctx.font = `800 24px ${sansFont}`;
      const tw = Math.min(340, ctx.measureText(label).width);
      drawRoundedRect(ctx, W - tw - 108, 48, tw + 56, 48, 8);
      ctx.fillStyle = hexToRgba(template.background, 0.78);
      ctx.fill();
      ctx.fillStyle = template.accent;
      ctx.fillRect(W - tw - 108, 48, 7, 48);
      ctx.fillStyle = template.foreground;
      ctx.fillText(label, W - tw - 84, 73);
    }
  }

  ctx.restore();
  return true;
}

/** Exports any LiveGraphicTemplate as a high-res PNG matching its aspect ratio (transparent alpha or opaque). */
export function renderLiveGraphicToPng(
  template: LiveGraphicTemplate,
  width?: number,
  height?: number,
  options?: { transparent?: boolean; now?: number }
): string {
  const dims = getAspectDimensions(template.aspectRatio);
  const outW = width ?? dims.width;
  const outH = height ?? dims.height;
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  if (!options?.transparent) {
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
  return canvas.toDataURL("image/png");
}
