/**
 * DRIX Slides Engine — Real Multi-Slide Presentation Data Model & Microsoft PowerPoint (.pptx) Exporter.
 * Exports 100% genuine editable .pptx files (16:9 widescreen) compatible with PowerPoint,
 * Google Slides, Apple Keynote, and LibreOffice Impress.
 */

export type SlideLayoutKind =
  | "title"
  | "agenda"
  | "bullets"
  | "metrics"
  | "comparison"
  | "timeline"
  | "quote"
  | "table"
  | "section"
  | "closing";

export type SlideThemeId =
  | "swiss-paper"
  | "obsidian-ink"
  | "forest-sage"
  | "editorial-cobalt"
  | "warm-linen"
  | "burgundy-wine"
  | "terracotta-sand"
  | "slate-corporate"
  | "pitch-crimson"
  | "midnight-indigo"
  | "chalk-minimal"
  | "newsroom-graphite";

export type SlideCoverVariant =
  | "left-rail"
  | "centered-editorial"
  | "split-block"
  | "oversized-index"
  | "bold-poster";

export type SlideTheme = {
  id: SlideThemeId;
  name: string;
  vibe: string;
  background: string;
  surface: string;
  foreground: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  border: string;
  headingFont: string;
  bodyFont: string;
  pptxHeadingFont: string;
  pptxBodyFont: string;
  defaultCover: SlideCoverVariant;
  dark: boolean;
};

/**
 * 12 Editorial & Agency-Grade Presentation Themes.
 * Every font maps strictly to self-hosted WOFF2 files in /public/fonts/display-fonts.css
 * (Inter, IBM Plex Mono, Bebas Neue, Cormorant Garamond, Montserrat, Oswald,
 *  Playfair Display, Space Grotesk, Syne) so slides render identically online and offline.
 * Palettes use restrained print, architectural & broadcast tones — zero generic AI neon.
 */
export const SLIDE_THEMES: SlideTheme[] = [
  {
    id: "swiss-paper",
    name: "Swiss Archival",
    vibe: "Warm cotton paper · Vermilion ink",
    background: "#f4f1ea",
    surface: "#e8e3d7",
    foreground: "#141311",
    muted: "#5f5a50",
    accent: "#b5241b",
    accentSecondary: "#141311",
    border: "#d1cbbd",
    headingFont: "'Space Grotesk', Inter, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Calibri",
    pptxBodyFont: "Calibri",
    defaultCover: "oversized-index",
    dark: false
  },
  {
    id: "obsidian-ink",
    name: "Obsidian & Brass",
    vibe: "Matte black · Brushed brass",
    background: "#101012",
    surface: "#18181b",
    foreground: "#f4f2ec",
    muted: "#9e9b93",
    accent: "#c5a059",
    accentSecondary: "#e6e2d8",
    border: "#2a2a2f",
    headingFont: "'Playfair Display', Georgia, serif",
    bodyFont: "Montserrat, Inter, sans-serif",
    pptxHeadingFont: "Georgia",
    pptxBodyFont: "Calibri",
    defaultCover: "bold-poster",
    dark: true
  },
  {
    id: "forest-sage",
    name: "British Racing & Ivory",
    vibe: "Parchment cream · Deep pine",
    background: "#f2f1eb",
    surface: "#e4e5dc",
    foreground: "#13201b",
    muted: "#4d5c54",
    accent: "#1e4b3c",
    accentSecondary: "#8c6d3f",
    border: "#c9cfc4",
    headingFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "Montserrat, Inter, sans-serif",
    pptxHeadingFont: "Georgia",
    pptxBodyFont: "Calibri",
    defaultCover: "centered-editorial",
    dark: false
  },
  {
    id: "editorial-cobalt",
    name: "Prussian Editorial",
    vibe: "Crisp rag white · Prussian ink",
    background: "#f6f7f9",
    surface: "#e8ecf2",
    foreground: "#101826",
    muted: "#4f5c70",
    accent: "#1b3a6b",
    accentSecondary: "#9b7b4c",
    border: "#cdd5e0",
    headingFont: "'Playfair Display', Georgia, serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Georgia",
    pptxBodyFont: "Calibri",
    defaultCover: "split-block",
    dark: false
  },
  {
    id: "warm-linen",
    name: "Espresso & Linen",
    vibe: "Sand linen · Roasted umber",
    background: "#f3ece1",
    surface: "#e6dccb",
    foreground: "#1e1712",
    muted: "#65584a",
    accent: "#7a4427",
    accentSecondary: "#2f2721",
    border: "#d0c3ae",
    headingFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Georgia",
    pptxBodyFont: "Georgia",
    defaultCover: "centered-editorial",
    dark: false
  },
  {
    id: "burgundy-wine",
    name: "Oxblood & Alabaster",
    vibe: "Deep merlot · Warm champagne",
    background: "#1c1014",
    surface: "#28171d",
    foreground: "#f6f1ea",
    muted: "#bfa9b0",
    accent: "#d4b483",
    accentSecondary: "#8e2d43",
    border: "#3f262e",
    headingFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "Montserrat, Inter, sans-serif",
    pptxHeadingFont: "Georgia",
    pptxBodyFont: "Calibri",
    defaultCover: "centered-editorial",
    dark: true
  },
  {
    id: "terracotta-sand",
    name: "Terracotta & Clay",
    vibe: "Warm chalk · Burnt sienna",
    background: "#f4ede5",
    surface: "#e6dacd",
    foreground: "#1f1814",
    muted: "#68584d",
    accent: "#9e3f28",
    accentSecondary: "#2d4039",
    border: "#d4c4b4",
    headingFont: "'Space Grotesk', Inter, sans-serif",
    bodyFont: "Montserrat, Inter, sans-serif",
    pptxHeadingFont: "Calibri",
    pptxBodyFont: "Calibri",
    defaultCover: "split-block",
    dark: false
  },
  {
    id: "slate-corporate",
    name: "Architectural Slate",
    vibe: "Graphite slate · Copper accent",
    background: "#121519",
    surface: "#1a1f26",
    foreground: "#f0f2f5",
    muted: "#959eab",
    accent: "#c47d4b",
    accentSecondary: "#d0d5dd",
    border: "#2a313c",
    headingFont: "'Space Grotesk', Inter, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Segoe UI",
    pptxBodyFont: "Calibri",
    defaultCover: "left-rail",
    dark: true
  },
  {
    id: "pitch-crimson",
    name: "Editorial Poster Red",
    vibe: "Deep lacquer crimson · Crisp bone",
    background: "#7f141d",
    surface: "#691018",
    foreground: "#faf7f2",
    muted: "#e6c8ca",
    accent: "#f4ede0",
    accentSecondary: "#1a0b0d",
    border: "#9a2a33",
    headingFont: "'Bebas Neue', Oswald, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Impact",
    pptxBodyFont: "Calibri",
    defaultCover: "bold-poster",
    dark: true
  },
  {
    id: "midnight-indigo",
    name: "Midnight Steel",
    vibe: "Deep petrol navy · Warm silver",
    background: "#0f151d",
    surface: "#161f2a",
    foreground: "#f1f3f5",
    muted: "#929eae",
    accent: "#8fa6bf",
    accentSecondary: "#d2b48c",
    border: "#263241",
    headingFont: "Syne, Inter, sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Segoe UI",
    pptxBodyFont: "Calibri",
    defaultCover: "oversized-index",
    dark: true
  },
  {
    id: "chalk-minimal",
    name: "Gallery Monograph",
    vibe: "Pure bone white · Carbon black",
    background: "#fbfaf7",
    surface: "#f0eee9",
    foreground: "#121212",
    muted: "#5c5b57",
    accent: "#121212",
    accentSecondary: "#8a2320",
    border: "#dfddd6",
    headingFont: "'Playfair Display', Georgia, serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Georgia",
    pptxBodyFont: "Calibri",
    defaultCover: "centered-editorial",
    dark: false
  },
  {
    id: "newsroom-graphite",
    name: "Broadcast Desk",
    vibe: "Carbon charcoal · Signal scarlet",
    background: "#121214",
    surface: "#1b1b1f",
    foreground: "#f5f5f5",
    muted: "#9e9ea5",
    accent: "#d62828",
    accentSecondary: "#d4d4d8",
    border: "#2d2d33",
    headingFont: "Oswald, 'Arial Narrow', sans-serif",
    bodyFont: "Inter, system-ui, sans-serif",
    pptxHeadingFont: "Arial Narrow",
    pptxBodyFont: "Calibri",
    defaultCover: "split-block",
    dark: true
  }
];

export function getSlideTheme(id?: SlideThemeId): SlideTheme {
  return SLIDE_THEMES.find(t => t.id === id) ?? SLIDE_THEMES[0];
}

export type SlideMetricItem = {
  value: string;
  label: string;
  delta?: string;
};

export type SlideTransitionId =
  | "none"
  | "fade"
  | "slide-left"
  | "slide-up"
  | "zoom"
  | "wipe"
  | "curtain"
  | "dissolve";

export const SLIDE_TRANSITIONS: Array<{ id: SlideTransitionId; label: string }> = [
  { id: "fade", label: "Smooth Fade" },
  { id: "slide-left", label: "Push Left" },
  { id: "slide-up", label: "Editorial Rise" },
  { id: "zoom", label: "Cinema Zoom" },
  { id: "wipe", label: "Clean Wipe" },
  { id: "curtain", label: "Split Curtain" },
  { id: "dissolve", label: "Soft Dissolve" },
  { id: "none", label: "Cut (No Transition)" }
];

export type SlideItem = {
  id: string;
  layout: SlideLayoutKind;
  kicker: string;
  title: string;
  subtitle: string;
  transition?: SlideTransitionId;
  photoSrc?: string;
  photoCaption?: string;
  bullets?: string[];
  metrics?: SlideMetricItem[];
  leftHeading?: string;
  leftItems?: string[];
  rightHeading?: string;
  rightItems?: string[];
  tableHeaders?: string[];
  tableRows?: string[][];
  quoteAuthor?: string;
  notes?: string;
};

export type SlideDeck = {
  schemaVersion: 1;
  id: string;
  name: string;
  category: string;
  themeId: SlideThemeId;
  coverVariant?: SlideCoverVariant;
  coverPhotoSrc?: string;
  defaultTransition?: SlideTransitionId;
  author: string;
  updatedAt: string;
  slides: SlideItem[];
};

export const SLIDE_LAYOUT_OPTIONS: Array<{ value: SlideLayoutKind; label: string; desc: string }> = [
  { value: "title", label: "Title Cover", desc: "Opening deck cover with presenter & date" },
  { value: "agenda", label: "Agenda / Contents", desc: "Numbered meeting outline" },
  { value: "bullets", label: "Content & Key Points", desc: "Structured talking points + callout" },
  { value: "metrics", label: "KPI Metrics Grid", desc: "Up to 4 big tabular numbers" },
  { value: "comparison", label: "Two-Column Compare", desc: "Before/After or side-by-side" },
  { value: "timeline", label: "Roadmap / Timeline", desc: "4-stage horizontal milestones" },
  { value: "table", label: "Structured Table", desc: "Clean data matrix table" },
  { value: "quote", label: "Editorial Quote", desc: "Pull-quote with attribution" },
  { value: "section", label: "Section Divider", desc: "Full-bleed chapter break" },
  { value: "closing", label: "Closing / Q&A", desc: "Thank you & contact slide" }
];

export function createBlankSlide(layout: SlideLayoutKind = "bullets", index = 1): SlideItem {
  const id = `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  if (layout === "title") {
    return { id, layout, kicker: "PRESENTATION · 2027", title: "Presentation Title", subtitle: "Clear subtitle summarizing the key narrative", notes: "Opening remarks." };
  }
  if (layout === "agenda") {
    return { id, layout, kicker: "AGENDA", title: "What We Will Cover", subtitle: "Structured 30-minute walkthrough", bullets: ["Context & Objectives", "Core Strategy & Findings", "Execution Roadmap", "Budget & Next Steps"] };
  }
  if (layout === "metrics") {
    return {
      id,
      layout,
      kicker: "KEY METRICS",
      title: "Performance Snapshot",
      subtitle: "Verified quarterly operational figures",
      metrics: [
        { value: "+42%", label: "Annual Growth", delta: "YoY" },
        { value: "18.4K", label: "Active Users", delta: "+3.2K" },
        { value: "99.9%", label: "Service Uptime", delta: "SLA" },
        { value: "4.8×", label: "ROI Multiple", delta: "Q4" }
      ]
    };
  }
  if (layout === "comparison") {
    return {
      id,
      layout,
      kicker: "COMPARISON",
      title: "Current vs. Proposed",
      subtitle: "Direct operational impact summary",
      leftHeading: "Current Approach",
      leftItems: ["Fragmented manual handoffs", "Slow multi-day turnaround", "Inconsistent visual templates"],
      rightHeading: "Proposed System",
      rightItems: ["Unified production workspace", "Same-day approved exports", "Standardized brand controls"]
    };
  }
  if (layout === "timeline") {
    return {
      id,
      layout,
      kicker: "ROADMAP",
      title: "Delivery Timeline",
      subtitle: "Phased execution schedule",
      bullets: ["Q1 · Discovery & Architecture", "Q2 · Core Build & Pilot", "Q3 · Team Rollout & QA", "Q4 · Scale & Optimization"]
    };
  }
  if (layout === "table") {
    return {
      id,
      layout,
      kicker: "SUMMARY MATRIX",
      title: "Key Deliverables",
      subtitle: "Owners, targets and current status",
      tableHeaders: ["Workstream", "Owner", "Timeline", "Status"],
      tableRows: [
        ["Brand Guidelines", "Design Lead", "Week 2", "Approved"],
        ["Production Deck", "Operations", "Week 4", "In Review"],
        ["Launch Campaign", "Marketing", "Week 6", "Scheduled"]
      ]
    };
  }
  if (layout === "quote") {
    return { id, layout, kicker: "INSIGHT", title: "Clarity scales faster than complexity.", subtitle: "", quoteAuthor: "Executive Strategy Review · 2027" };
  }
  if (layout === "section") {
    return { id, layout, kicker: `SECTION 0${Math.min(9, index)}`, title: "Next Chapter", subtitle: "Transition heading for the upcoming section" };
  }
  if (layout === "closing") {
    return { id, layout, kicker: "END OF DECK", title: "Thank You. Questions?", subtitle: "Reach out anytime for follow-up materials.", bullets: ["team@drixstudio.com", "drixstudio.com", "Johannesburg · London"] };
  }
  return {
    id,
    layout: "bullets",
    kicker: `SLIDE 0${Math.min(9, index)}`,
    title: "Key Takeaways",
    subtitle: "Focused executive summary",
    bullets: ["Lead with the single most important decision.", "Support every claim with verified data.", "Assign clear ownership and target dates."]
  };
}

export function validateSlideDeck(value: unknown): value is SlideDeck {
  if (!value || typeof value !== "object") return false;
  const d = value as Record<string, unknown>;
  if (d.schemaVersion !== 1) return false;
  if (typeof d.id !== "string" || typeof d.name !== "string" || typeof d.category !== "string") return false;
  if (!Array.isArray(d.slides) || d.slides.length < 1 || d.slides.length > 80) return false;
  return d.slides.every(s => s && typeof s === "object" && typeof (s as SlideItem).id === "string" && typeof (s as SlideItem).title === "string");
}

export function parseSlideDeckJson(raw: string): SlideDeck {
  if (raw.length > 2_000_000) throw new Error("Presentation file exceeds the 2 MB limit.");
  const parsed: unknown = JSON.parse(raw);
  const candidate = parsed && typeof parsed === "object" && "deck" in parsed ? (parsed as { deck: unknown }).deck : parsed;
  if (!validateSlideDeck(candidate)) throw new Error("This is not a valid DRIX presentation (.drixdeck.json) file.");
  return candidate;
}

/**
 * Exports any SlideDeck as a genuine, editable Microsoft PowerPoint (.pptx) file
 * via the server-side Node.js export route (keeps pptxgenjs & Node built-ins out of browser/Turbopack bundles).
 */
export async function exportDeckToPptx(deck: SlideDeck): Promise<string> {
  const res = await fetch("/api/slides/export-pptx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(deck)
  });
  if (!res.ok) {
    let msg = "Could not export PowerPoint file.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) msg = data.error;
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }
  const safeName = deck.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-presentation";
  const filename = `${safeName}.pptx`;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}
