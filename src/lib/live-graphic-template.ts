export type LiveGraphicAnimation = "none" | "fade" | "slide-up" | "slide-left" | "zoom";
export type LiveGraphicVariant = "lower-third" | "full-screen" | "scoreboard" | "podcast" | "church" | "countdown";
export type LiveGraphicCategory = "Church" | "News" | "Sports" | "Podcast" | "Corporate" | "Events";
export type LiveGraphicStylePreset = "broadcast" | "editorial" | "glass" | "minimal" | "sport";
export type LiveGraphicAspectRatio = "16:9" | "9:16" | "4:5" | "1:1";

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
  fontFamily?: string;
  animation: LiveGraphicAnimation;
  animationDurationMs: number;
  aspectRatio?: LiveGraphicAspectRatio;
  stylePreset?: LiveGraphicStylePreset;
  badgeText?: string;
  liveCountdownEndMs?: number;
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

const animations = new Set<LiveGraphicAnimation>(["none", "fade", "slide-up", "slide-left", "zoom"]);
const variants = new Set<LiveGraphicVariant>(["lower-third", "full-screen", "scoreboard", "podcast", "church", "countdown"]);
const categories = new Set<LiveGraphicCategory>(["Church", "News", "Sports", "Podcast", "Corporate", "Events"]);
const stylePresets = new Set<LiveGraphicStylePreset>(["broadcast", "editorial", "glass", "minimal", "sport"]);
const aspectRatios = new Set<LiveGraphicAspectRatio>(["16:9", "9:16", "4:5", "1:1"]);
const layerKinds = new Set<LiveGraphicCustomLayerKind>(["text", "pill", "rect", "accent-bar", "divider", "live-badge"]);
const layerAligns = new Set<"left" | "center" | "right">(["left", "center", "right"]);
const hex = /^#[0-9a-f]{6}$/i;

function isValidCustomLayer(value: unknown): value is LiveGraphicCustomLayer {
  if (!value || typeof value !== "object") return false;
  const layer = value as Record<string, unknown>;
  if (typeof layer.id !== "string" || !layer.id || layer.id.length > 80) return false;
  if (!layerKinds.has(layer.kind as LiveGraphicCustomLayerKind)) return false;
  if (typeof layer.name !== "string" || layer.name.length > 80) return false;
  if (typeof layer.x !== "number" || !Number.isFinite(layer.x) || layer.x < -400 || layer.x > 2320) return false;
  if (typeof layer.y !== "number" || !Number.isFinite(layer.y) || layer.y < -400 || layer.y > 1480) return false;
  if (typeof layer.width !== "number" || !Number.isFinite(layer.width) || layer.width < 4 || layer.width > 1920) return false;
  if (typeof layer.height !== "number" || !Number.isFinite(layer.height) || layer.height < 2 || layer.height > 1080) return false;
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
  if (typeof item.showLogo !== "boolean" || typeof item.showEyebrow !== "boolean" || typeof item.showSubtitle !== "boolean" || typeof item.showTicker !== "boolean") return false;
  if (typeof item.tickerText !== "string" || item.tickerText.length > 240) return false;
  if (typeof item.titleScale !== "number" || item.titleScale < 50 || item.titleScale > 150) return false;
  if (typeof item.titleY !== "number" || item.titleY < 250 || item.titleY > 950) return false;
  if (typeof item.animationDurationMs !== "number" || item.animationDurationMs < 150 || item.animationDurationMs > 5000) return false;
  if (typeof item.fontFamily !== "undefined" && (typeof item.fontFamily !== "string" || item.fontFamily.length > 120)) return false;
  if (
    typeof item.logoDataUrl !== "undefined" &&
    (typeof item.logoDataUrl !== "string" ||
      item.logoDataUrl.length > 950_000 ||
      (!/^data:image\/(png|jpeg|webp);base64,/i.test(item.logoDataUrl) && !/^https:\/\//i.test(item.logoDataUrl)))
  ) {
    return false;
  }
  if (typeof item.aspectRatio !== "undefined" && !aspectRatios.has(item.aspectRatio as LiveGraphicAspectRatio)) return false;
  if (typeof item.stylePreset !== "undefined" && !stylePresets.has(item.stylePreset as LiveGraphicStylePreset)) return false;
  if (typeof item.badgeText !== "undefined" && (typeof item.badgeText !== "string" || item.badgeText.length > 32)) return false;
  if (typeof item.liveCountdownEndMs !== "undefined" && (typeof item.liveCountdownEndMs !== "number" || !Number.isFinite(item.liveCountdownEndMs))) return false;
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

export const LIVE_GRAPHIC_CATALOG: LiveGraphicTemplate[] = [
  {
    schemaVersion: 1,
    id: "news-prime",
    name: "Prime Breaking News Lower Third",
    category: "News",
    variant: "lower-third",
    stylePreset: "broadcast",
    badgeText: "LIVE",
    eyebrow: "BREAKING NEWS",
    title: "Major Market Announcement Live",
    subtitle: "Thabo Mokoena  ·  Johannesburg Bureau",
    brandLabel: "DRIX NEWS",
    accent: "#ed1c2b",
    background: "#0d121a",
    foreground: "#ffffff",
    muted: "#c3ccd8",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "BREAKING: LIVE STUDIO COVERAGE  ·  MARKETS UPDATE AT THE TOP OF THE HOUR  ·  FOLLOW FOR REAL-TIME REPORTS",
    titleScale: 100,
    titleY: 760,
    animation: "slide-left",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "news-finance-desk",
    name: "Business & Markets Desk Slate",
    category: "News",
    variant: "lower-third",
    stylePreset: "editorial",
    badgeText: "MARKETS",
    eyebrow: "ECONOMIC BRIEFING · LIVE",
    title: "Global Tech Earnings Surge 18%",
    subtitle: "Senior Markets Correspondent · Studio B",
    brandLabel: "DRIX BUSINESS",
    accent: "#2d8cff",
    background: "#0b1322",
    foreground: "#f8fafc",
    muted: "#9fb5d1",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "NASDAQ +1.8%  ·  S&P 500 +1.1%  ·  FTSE +0.7%  ·  GOLD $2,480  ·  BRENT CRUDE $78.40",
    titleScale: 96,
    titleY: 760,
    animation: "slide-up",
    animationDurationMs: 600
  },
  {
    schemaVersion: 1,
    id: "news-alert-banner",
    name: "Urgent Broadcast Special Report",
    category: "News",
    variant: "full-screen",
    stylePreset: "broadcast",
    badgeText: "SPECIAL REPORT",
    eyebrow: "DEVELOPING STORY · LIVE COVERAGE",
    title: "SPECIAL BROADCAST REPORT",
    subtitle: "Live correspondents standing by across all major regions",
    brandLabel: "DRIX NETWORK",
    accent: "#e53935",
    background: "#12090c",
    foreground: "#ffffff",
    muted: "#d8c5c8",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "SPECIAL REPORT IN PROGRESS  ·  STAY TUNED FOR OFFICIAL BRIEFING  ·  DRIX LIVE NEWSROOM",
    titleScale: 95,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 500
  },
  {
    schemaVersion: 1,
    id: "church-worship",
    name: "Sunday Worship Welcome Slate",
    category: "Church",
    variant: "church",
    stylePreset: "editorial",
    eyebrow: "SUNDAY WORSHIP EXPERIENCE",
    title: "WELCOME TO WORSHIP",
    subtitle: "A place of faith, grace and community · 09:00 & 11:00",
    brandLabel: "GRACE FELLOWSHIP",
    accent: "#d8b268",
    background: "#11131a",
    foreground: "#fffaf0",
    muted: "#d5cfc3",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "WELCOME HOME · PRAYER REQUESTS OPEN IN LIVE CHAT · MIDWEEK SERVICE WEDNESDAY 19:00",
    titleScale: 100,
    titleY: 560,
    animation: "fade",
    animationDurationMs: 850
  },
  {
    schemaVersion: 1,
    id: "church-scripture",
    name: "Scripture & Sermon Verse Slide",
    category: "Church",
    variant: "full-screen",
    stylePreset: "editorial",
    eyebrow: "TODAY'S SCRIPTURE  ·  PSALM 23:1–3",
    title: "THE LORD IS MY SHEPHERD",
    subtitle: "He restores my soul and leads me in paths of righteousness.",
    brandLabel: "SUNDAY MESSAGE",
    accent: "#cfa462",
    background: "#16130e",
    foreground: "#fffaf0",
    muted: "#d9ceba",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 92,
    titleY: 540,
    animation: "fade",
    animationDurationMs: 800
  },
  {
    schemaVersion: 1,
    id: "church-pastor-lower",
    name: "Pastor & Speaker Nameplate",
    category: "Church",
    variant: "lower-third",
    stylePreset: "minimal",
    eyebrow: "LEAD PASTOR · SUNDAY TEACHING",
    title: "Pastor David Ndlovu",
    subtitle: "Series: Walking in Purpose — Part 3",
    brandLabel: "NEW LIFE CHURCH",
    accent: "#dfb970",
    background: "#121318",
    foreground: "#fffdf7",
    muted: "#cbc4b6",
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
    id: "sports-live",
    name: "Live Football Scorebug Pro",
    category: "Sports",
    variant: "scoreboard",
    stylePreset: "sport",
    badgeText: "LIVE",
    eyebrow: "PREMIER LEAGUE · MATCHDAY 24",
    title: "CITY UNITED  2 — 1  ROVERS",
    subtitle: "2ND HALF  ·  72:18  ·  STADIUM ARENA",
    brandLabel: "DRIX SPORTS",
    accent: "#1ec8a5",
    background: "#0c141d",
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
    animationDurationMs: 450
  },
  {
    schemaVersion: 1,
    id: "sports-basketball-bug",
    name: "Arena Basketball Live Scoreboard",
    category: "Sports",
    variant: "scoreboard",
    stylePreset: "sport",
    badgeText: "Q4",
    eyebrow: "CHAMPIONSHIP FINALS · GAME 5",
    title: "LIONS  98 — 95  TITANS",
    subtitle: "4TH QUARTER  ·  02:14 REMAINING",
    brandLabel: "HOOPS LIVE",
    accent: "#f97316",
    background: "#150e0a",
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
    tickerText: "PLAYOFF LEADERS: M. KING 31 PTS · J. COLE 14 AST · NEXT TIMEOUT IN 60 SECONDS",
    titleScale: 100,
    titleY: 540,
    animation: "zoom",
    animationDurationMs: 400
  },
  {
    schemaVersion: 1,
    id: "sports-player-stat",
    name: "Player Spotlight & Stat Lower Third",
    category: "Sports",
    variant: "lower-third",
    stylePreset: "sport",
    badgeText: "MVP",
    eyebrow: "STRIKER · #10 · PLAYER OF THE MATCH",
    title: "Kabelo Sithole",
    subtitle: "2 Goals  ·  1 Assist  ·  94% Pass Accuracy",
    brandLabel: "DRIX SPORTS",
    accent: "#22c55e",
    background: "#0a1510",
    foreground: "#ffffff",
    muted: "#b8d7c5",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 102,
    titleY: 760,
    animation: "slide-left",
    animationDurationMs: 450
  },
  {
    schemaVersion: 1,
    id: "podcast-guest",
    name: "Podcast Guest Introduction Card",
    category: "Podcast",
    variant: "podcast",
    stylePreset: "glass",
    badgeText: "EP 48",
    eyebrow: "THE CREATOR CONVERSATION",
    title: "Alex Morgan",
    subtitle: "Founder & Executive Producer · @alexmorgan",
    brandLabel: "THE DRIX PODCAST",
    accent: "#ff6b4a",
    background: "#151218",
    foreground: "#ffffff",
    muted: "#d2c8c5",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "SUBSCRIBE ON YOUTUBE & SPOTIFY  ·  DROP YOUR QUESTIONS IN LIVE CHAT",
    titleScale: 100,
    titleY: 760,
    animation: "slide-up",
    animationDurationMs: 600
  },
  {
    schemaVersion: 1,
    id: "podcast-qa-banner",
    name: "Audience Q&A Live Question Plate",
    category: "Podcast",
    variant: "lower-third",
    stylePreset: "glass",
    badgeText: "Q&A",
    eyebrow: "VIEWER QUESTION · @LERATO_MEDIA",
    title: "How do you mix vocals for live podcasts?",
    subtitle: "Answered live in Studio A · Use #DRIXLive to ask",
    brandLabel: "LIVE Q&A",
    accent: "#38bdf8",
    background: "#0c141d",
    foreground: "#ffffff",
    muted: "#bdd4e6",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 90,
    titleY: 760,
    animation: "slide-up",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "podcast-chapter-slate",
    name: "Podcast Episode Chapter Divider",
    category: "Podcast",
    variant: "full-screen",
    stylePreset: "editorial",
    badgeText: "CHAPTER 02",
    eyebrow: "THE DRIX SHOW  ·  SEASON 4",
    title: "BUILDING INDEPENDENT MEDIA",
    subtitle: "Cameras, microphones, sound engineering & scaling a studio",
    brandLabel: "DRIX PODCAST",
    accent: "#f59e0b",
    background: "#13110d",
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
    id: "corporate-keynote",
    name: "Executive Keynote Opener",
    category: "Corporate",
    variant: "full-screen",
    stylePreset: "minimal",
    badgeText: "KEYNOTE",
    eyebrow: "ANNUAL LEADERSHIP SUMMIT 2026",
    title: "BUILDING WHAT'S NEXT",
    subtitle: "Product Strategy · Design Craft · Global Scale",
    brandLabel: "DRIX SUMMIT",
    accent: "#3b82f6",
    background: "#0d1320",
    foreground: "#ffffff",
    muted: "#b9c8de",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 550,
    animation: "fade",
    animationDurationMs: 700
  },
  {
    schemaVersion: 1,
    id: "corporate-speaker-lower",
    name: "Webinar & Town Hall Speaker Bar",
    category: "Corporate",
    variant: "lower-third",
    stylePreset: "minimal",
    eyebrow: "CHIEF PRODUCT OFFICER",
    title: "Naledi Khumalo",
    subtitle: "Q4 Product Roadmap & Live Architecture Demo",
    brandLabel: "TOWN HALL LIVE",
    accent: "#60a5fa",
    background: "#0f1522",
    foreground: "#f8fafc",
    muted: "#aebed4",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 98,
    titleY: 760,
    animation: "slide-left",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "corporate-cta-bar",
    name: "Product Launch & QR Offer Strip",
    category: "Corporate",
    variant: "lower-third",
    stylePreset: "broadcast",
    badgeText: "LAUNCH",
    eyebrow: "AVAILABLE TODAY · DRIXSTUDIO.COM",
    title: "DRIX STUDIO Desktop 2.0",
    subtitle: "Download the Windows installer · Free Creator trial open now",
    brandLabel: "PRODUCT LAUNCH",
    accent: "#ed1c2b",
    background: "#101014",
    foreground: "#ffffff",
    muted: "#c6cbd4",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "DOWNLOAD NOW AT DRIXSTUDIO.COM  ·  VIDEO EDITING  ·  DAW AUDIO ENGINEERING  ·  LIVE MULTICAM BROADCAST",
    titleScale: 96,
    titleY: 760,
    animation: "slide-up",
    animationDurationMs: 550
  },
  {
    schemaVersion: 1,
    id: "event-countdown",
    name: "Live Stream Starting Soon Countdown",
    category: "Events",
    variant: "countdown",
    stylePreset: "broadcast",
    badgeText: "STARTING SOON",
    eyebrow: "WE GO LIVE IN",
    title: "05:00",
    subtitle: "Check your audio · Stream begins shortly",
    brandLabel: "DRIX LIVE",
    accent: "#ed1c2b",
    background: "#0c0d11",
    foreground: "#ffffff",
    muted: "#c5cbd6",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: true,
    tickerText: "WELCOME TO THE LIVESTREAM  ·  SAY HELLO IN CHAT  ·  WE GO LIVE IN MOMENTS",
    titleScale: 100,
    titleY: 550,
    animation: "zoom",
    animationDurationMs: 650
  },
  {
    schemaVersion: 1,
    id: "concert-title",
    name: "Festival & Music Stage Artist Title",
    category: "Events",
    variant: "lower-third",
    stylePreset: "sport",
    badgeText: "ON STAGE",
    eyebrow: "MAIN STAGE · LIVE SET",
    title: "THE MIDNIGHT COLLECTIVE",
    subtitle: "Performing Live from Cape Town Arena · 48 kHz Stereo Mix",
    brandLabel: "FESTIVAL LIVE",
    accent: "#ec4899",
    background: "#170e19",
    foreground: "#ffffff",
    muted: "#e2c8dc",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 104,
    titleY: 760,
    animation: "slide-left",
    animationDurationMs: 500
  },
  {
    schemaVersion: 1,
    id: "event-closing-slate",
    name: "Broadcast Ending & Thank You Slate",
    category: "Events",
    variant: "church",
    stylePreset: "minimal",
    eyebrow: "THANKS FOR WATCHING",
    title: "SEE YOU NEXT TIME",
    subtitle: "Replay available immediately · Follow @drixstudio for upcoming shows",
    brandLabel: "DRIX STUDIO",
    accent: "#ed1c2b",
    background: "#0b0d12",
    foreground: "#ffffff",
    muted: "#b8c0cd",
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 96,
    titleY: 550,
    animation: "fade",
    animationDurationMs: 900
  }
];

const logoCache = new Map<string, HTMLImageElement>();

function drawLogo(ctx: CanvasRenderingContext2D, dataUrl: string, x: number, y: number, width: number, height: number) {
  let image = logoCache.get(dataUrl);
  if (!image && typeof Image !== "undefined") {
    image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => { /* next compositor frame paints the decoded asset */ };
    image.src = dataUrl;
    logoCache.set(dataUrl, image);
  }
  if (image && image.complete && image.naturalWidth > 0) {
    const ratio = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * ratio;
    const h = image.naturalHeight * ratio;
    ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
  }
}

function fittedText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number) {
  let result = value.slice(0, 180);
  while (result.length > 1 && ctx.measureText(result).width > maxWidth) result = result.slice(0, -2) + "…";
  return result;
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

/** Draws a designed template into a transparent broadcast overlay. Returns true while the graphic is on-air or animating out. */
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
  const sx = width / 1920;
  const sy = height / 1080;
  const lower = template.variant === "lower-third" || template.variant === "podcast";
  const fontFamily = template.fontFamily || "Inter, Arial, sans-serif";
  const preset = template.stylePreset || "broadcast";

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(width / 2 + offset, height / 2 + (template.animation === "slide-up" ? offset : 0));
  ctx.scale(scale, scale);
  ctx.translate(-width / 2, -height / 2);
  ctx.scale(sx, sy);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `600 28px ${fontFamily}`;

  if (template.variant === "full-screen") {
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, 1920, 1080);
    // Subtle corner geometric accents
    ctx.fillStyle = hexToRgba(template.accent, 0.1);
    ctx.beginPath();
    ctx.arc(1680, 180, 420, 0, Math.PI * 2);
    ctx.fill();

    // Accent bar
    drawRoundedRect(ctx, 130, 270, 12, 520, 6);
    ctx.fillStyle = template.accent;
    ctx.fill();

    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 205, 316, 220, 44, 6);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 20px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 18), 315, 338);
      ctx.textAlign = "left";
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 30px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 1500), 205, 420);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${(94 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, 1520), 205, template.titleY || 560);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 38px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 1440), 205, (template.titleY || 560) + 92);
    }
    ctx.fillStyle = template.accent;
    ctx.fillRect(205, (template.titleY || 560) + 156, 635, 5);
  } else if (template.variant === "scoreboard") {
    const hasStructuredScore = Boolean(template.homeTeam || template.awayTeam || typeof template.homeScore === "number");
    const boxX = 360;
    const boxY = 64;
    const boxW = 1200;
    const boxH = hasStructuredScore ? 196 : 230;
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, preset === "minimal" ? 6 : 16);
    ctx.fillStyle = hexToRgba(template.background, 0.94);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = template.accent;
    ctx.fillRect(boxX, boxY, boxW, 8);

    if (hasStructuredScore) {
      // Top competition strip
      ctx.textAlign = "center";
      ctx.fillStyle = template.accent;
      ctx.font = `800 22px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 960), 960, boxY + 42);

      // Home team block
      ctx.textAlign = "right";
      ctx.fillStyle = template.foreground;
      ctx.font = `800 42px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, (template.homeTeam || "HOME").toUpperCase(), 340), 790, boxY + 112);

      // Score boxes
      drawRoundedRect(ctx, 816, boxY + 74, 118, 76, 10);
      ctx.fillStyle = template.accent;
      ctx.fill();
      drawRoundedRect(ctx, 986, boxY + 74, 118, 76, 10);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fill();

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 50px ${fontFamily}`;
      ctx.fillText(String(template.homeScore ?? 0), 875, boxY + 114);
      ctx.fillText(String(template.awayScore ?? 0), 1045, boxY + 114);
      ctx.fillStyle = template.muted;
      ctx.font = `800 32px ${fontFamily}`;
      ctx.fillText("—", 960, boxY + 112);

      // Away team block
      ctx.textAlign = "left";
      ctx.fillStyle = template.foreground;
      ctx.font = `800 42px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, (template.awayTeam || "AWAY").toUpperCase(), 340), 1130, boxY + 112);

      // Match clock / subtitle strip
      ctx.textAlign = "center";
      ctx.fillStyle = template.muted;
      ctx.font = `700 22px ${fontFamily}`;
      const clockLine = template.matchClock ? `${template.matchClock}  ·  ${template.subtitle}` : template.subtitle;
      if (template.showSubtitle) ctx.fillText(fittedText(ctx, clockLine, 1080), 960, boxY + 170);
      ctx.textAlign = "left";
    } else {
      ctx.textAlign = "center";
      ctx.fillStyle = template.accent;
      ctx.font = `800 28px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 880), 960, 142);
      ctx.fillStyle = template.foreground;
      ctx.font = `900 ${(54 * template.titleScale) / 100}px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.title, 880), 960, 220);
      if (template.showSubtitle) {
        ctx.fillStyle = template.muted;
        ctx.font = `400 25px ${fontFamily}`;
        ctx.fillText(fittedText(ctx, template.subtitle, 880), 960, 265);
      }
      ctx.textAlign = "left";
    }
  } else if (template.variant === "countdown") {
    // Semi-opaque full backdrop for starting-soon slates
    ctx.fillStyle = hexToRgba(template.background, 0.92);
    ctx.fillRect(0, 0, 1920, 1080);

    ctx.textAlign = "center";
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, 830, template.titleY - 268, 260, 44, 999);
      ctx.fillStyle = hexToRgba(template.accent, 0.22);
      ctx.fill();
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = template.accent;
      ctx.font = `800 18px ${fontFamily}`;
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 22), 960, template.titleY - 246);
    }
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 34px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 1500), 960, template.titleY - 175);
    }
    const clockDisplay = formatCountdownRemaining(template.liveCountdownEndMs, now, template.title);
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${(240 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, clockDisplay, 1500), 960, template.titleY);
    ctx.fillStyle = template.accent;
    ctx.fillRect(760, template.titleY + 86, 400, 7);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 34px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 1400), 960, template.titleY + 152);
    }
    ctx.textAlign = "left";
  } else if (template.variant === "church") {
    ctx.fillStyle = hexToRgba(template.background, 0.88);
    ctx.fillRect(0, 0, 1920, 1080);

    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(500, 320);
    ctx.lineTo(1420, 320);
    ctx.stroke();
    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 28px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(fittedText(ctx, template.eyebrow, 900), 960, 395);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `800 ${(86 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText(fittedText(ctx, template.title, 1350), 960, template.titleY);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 34px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 1300), 960, template.titleY + 82);
    }
    ctx.beginPath();
    ctx.moveTo(500, 760);
    ctx.lineTo(1420, 760);
    ctx.stroke();
    ctx.textAlign = "left";
  } else if (lower) {
    const cardX = 92;
    const cardY = Math.max(540, Math.min(820, template.titleY));
    const cardW = 1180;
    const cardH = 216;
    const radius = preset === "glass" ? 20 : preset === "minimal" ? 6 : 12;

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.fillStyle = hexToRgba(template.background, preset === "glass" ? 0.86 : 0.94);
    ctx.fill();
    ctx.strokeStyle = preset === "glass" ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left accent spine
    ctx.fillStyle = template.accent;
    ctx.fillRect(cardX, cardY, 12, cardH);

    // Optional live / topic badge pill on top-left corner of lower-third
    if (template.badgeText?.trim()) {
      drawRoundedRect(ctx, cardX + 26, cardY - 22, 146, 36, 6);
      ctx.fillStyle = template.accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 17px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(template.badgeText.toUpperCase().slice(0, 14), cardX + 99, cardY - 4);
      ctx.textAlign = "left";
    }

    const textX = template.variant === "podcast" ? cardX + 240 : cardX + 56;
    if (template.variant === "podcast") {
      ctx.save();
      ctx.fillStyle = hexToRgba(template.accent, 0.22);
      ctx.beginPath();
      ctx.arc(cardX + 130, cardY + cardH / 2, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cardX + 130, cardY + cardH / 2, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = template.foreground;
      ctx.font = `800 54px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText((template.title.trim().slice(0, 1) || "D").toUpperCase(), cardX + 130, cardY + cardH / 2 + 2);
      ctx.restore();
    }

    if (template.showEyebrow) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 24px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.eyebrow, 980), textX, cardY + 62);
    }
    ctx.fillStyle = template.foreground;
    ctx.font = `900 ${(56 * template.titleScale) / 100}px ${fontFamily}`;
    ctx.fillText(fittedText(ctx, template.title, 980), textX, cardY + 124);
    if (template.showSubtitle) {
      ctx.fillStyle = template.muted;
      ctx.font = `400 26px ${fontFamily}`;
      ctx.fillText(fittedText(ctx, template.subtitle, 980), textX, cardY + 174);
    }
  }

  // Render any custom Canva/Adobe draggable layers on top of the base design
  drawCustomLayers(ctx, template, now);

  if (template.showTicker && template.tickerText.trim()) {
    const y = 1036;
    ctx.fillStyle = "rgba(7,11,17,0.96)";
    ctx.fillRect(0, y, 1920, 44);
    ctx.fillStyle = template.accent;
    ctx.fillRect(0, y, 168, 44);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 16px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText((template.badgeText || "UPDATES").toUpperCase().slice(0, 12), 84, y + 22);
    ctx.textAlign = "left";
    ctx.font = `600 18px ${fontFamily}`;
    const tickerText = template.tickerText.trim().slice(0, 240) + "   •   ";
    const cycleWidth = Math.max(180, ctx.measureText(tickerText).width);
    const tickerOffset = (now / 38) % cycleWidth;
    ctx.save();
    ctx.beginPath();
    ctx.rect(176, y, 1744, 44);
    ctx.clip();
    for (let x = 184 - tickerOffset; x < 1920; x += cycleWidth) ctx.fillText(tickerText, x, y + 22);
    ctx.restore();
  }

  if (template.showLogo) {
    if (template.logoDataUrl) drawLogo(ctx, template.logoDataUrl, 1530, 56, 290, 108);
    else {
      ctx.fillStyle = template.accent;
      ctx.fillRect(1510, 62, 8, 44);
      ctx.fillStyle = template.foreground;
      ctx.font = `800 30px ${fontFamily}`;
      ctx.fillText(template.brandLabel.toUpperCase().slice(0, 26), 1534, 84);
    }
  }
  ctx.restore();
  return true;
}

/** Exports any LiveGraphicTemplate as a 1920×1080 PNG (transparent alpha key or opaque). */
export function renderLiveGraphicToPng(
  template: LiveGraphicTemplate,
  width = 1920,
  height = 1080,
  options?: { transparent?: boolean; now?: number }
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  if (!options?.transparent) {
    ctx.fillStyle = template.background;
    ctx.fillRect(0, 0, width, height);
  }
  const now = options?.now ?? Date.now();
  drawLiveGraphicTemplate(ctx, { active: true, template: { ...template, animation: "none" }, changedAt: now - 10_000 }, width, height, now);
  return canvas.toDataURL("image/png");
}
