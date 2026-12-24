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
};

export const SLIDE_THEMES: SlideTheme[] = [
  { id: "swiss-paper", name: "Swiss Paper", background: "#f6f4ef", surface: "#ebe8e0", foreground: "#121210", muted: "#5a5750", accent: "#c91522", accentSecondary: "#121210", border: "#d6d2c8", headingFont: "'Space Grotesk', Inter, sans-serif", bodyFont: "Inter, system-ui, sans-serif", pptxHeadingFont: "Calibri", pptxBodyFont: "Calibri", defaultCover: "oversized-index" },
  { id: "obsidian-ink", name: "Obsidian Studio", background: "#0f0f11", surface: "#17181c", foreground: "#f6f5f2", muted: "#9ea1a8", accent: "#ed1c2b", accentSecondary: "#e5e5e5", border: "#2a2c32", headingFont: "Syne, Inter, sans-serif", bodyFont: "'IBM Plex Mono', monospace", pptxHeadingFont: "Segoe UI", pptxBodyFont: "Consolas", defaultCover: "bold-poster" },
  { id: "forest-sage", name: "Forest & Ivory", background: "#f2f4ee", surface: "#e3e8dc", foreground: "#14221c", muted: "#4d5e54", accent: "#1e4d3b", accentSecondary: "#8a6a33", border: "#cbd3c4", headingFont: "'Cormorant Garamond', Georgia, serif", bodyFont: "Montserrat, Inter, sans-serif", pptxHeadingFont: "Georgia", pptxBodyFont: "Calibri", defaultCover: "centered-editorial" },
  { id: "editorial-cobalt", name: "Editorial Cobalt", background: "#f7f8fb", surface: "#ebeff7", foreground: "#0e1525", muted: "#525f75", accent: "#1740b5", accentSecondary: "#0e1525", border: "#d2dae8", headingFont: "'DM Serif Display', Georgia, serif", bodyFont: "'Plus Jakarta Sans', Inter, sans-serif", pptxHeadingFont: "Georgia", pptxBodyFont: "Calibri", defaultCover: "split-block" },
  { id: "warm-linen", name: "Warm Linen", background: "#f5efe5", surface: "#e9e0d1", foreground: "#1d1814", muted: "#62584b", accent: "#8c5432", accentSecondary: "#2c241e", border: "#d4cab6", headingFont: "'Playfair Display', Georgia, serif", bodyFont: "Lora, Georgia, serif", pptxHeadingFont: "Georgia", pptxBodyFont: "Georgia", defaultCover: "centered-editorial" },
  { id: "burgundy-wine", name: "Burgundy Reserve", background: "#180e11", surface: "#25161b", foreground: "#faf6f2", muted: "#c4adb4", accent: "#c4455d", accentSecondary: "#e2c8a2", border: "#3d262d", headingFont: "'Bodoni Moda', Georgia, serif", bodyFont: "Montserrat, Inter, sans-serif", pptxHeadingFont: "Georgia", pptxBodyFont: "Calibri", defaultCover: "centered-editorial" },
  { id: "terracotta-sand", name: "Terracotta Sand", background: "#f5efe8", surface: "#e8ddd2", foreground: "#1e1612", muted: "#66564c", accent: "#a8442a", accentSecondary: "#3d5245", border: "#d6c8ba", headingFont: "Fraunces, Georgia, serif", bodyFont: "Outfit, Inter, sans-serif", pptxHeadingFont: "Georgia", pptxBodyFont: "Calibri", defaultCover: "split-block" },
  { id: "slate-corporate", name: "Slate Executive", background: "#10151f", surface: "#18202e", foreground: "#f4f6fa", muted: "#9aa8be", accent: "#3b82f6", accentSecondary: "#cbd5e1", border: "#2a364a", headingFont: "'Plus Jakarta Sans', Inter, sans-serif", bodyFont: "'IBM Plex Mono', monospace", pptxHeadingFont: "Segoe UI", pptxBodyFont: "Consolas", defaultCover: "left-rail" },
  { id: "pitch-crimson", name: "Pitch Crimson", background: "#9e1923", surface: "#82121b", foreground: "#ffffff", muted: "#f2d2d5", accent: "#ffffff", accentSecondary: "#1a0b0d", border: "#b9333d", headingFont: "'Archivo Black', Impact, sans-serif", bodyFont: "Inter, system-ui, sans-serif", pptxHeadingFont: "Impact", pptxBodyFont: "Calibri", defaultCover: "bold-poster" },
  { id: "midnight-indigo", name: "Midnight Navy", background: "#0c1220", surface: "#151e33", foreground: "#f4f6fb", muted: "#9aa6bd", accent: "#60a5fa", accentSecondary: "#f8fafc", border: "#24314c", headingFont: "Unbounded, Inter, sans-serif", bodyFont: "'IBM Plex Mono', monospace", pptxHeadingFont: "Segoe UI", pptxBodyFont: "Consolas", defaultCover: "oversized-index" },
  { id: "chalk-minimal", name: "Gallery White", background: "#ffffff", surface: "#f3f2ef", foreground: "#111111", muted: "#5c5c58", accent: "#111111", accentSecondary: "#6e6e68", border: "#e2e1dd", headingFont: "'Instrument Serif', Georgia, serif", bodyFont: "Inter, system-ui, sans-serif", pptxHeadingFont: "Georgia", pptxBodyFont: "Calibri", defaultCover: "centered-editorial" },
  { id: "newsroom-graphite", name: "Newsroom Graphite", background: "#131316", surface: "#1c1c21", foreground: "#f4f4f6", muted: "#a0a0a8", accent: "#d92632", accentSecondary: "#d4d4d8", border: "#2d2d33", headingFont: "Oswald, 'Arial Narrow', sans-serif", bodyFont: "'IBM Plex Mono', monospace", pptxHeadingFont: "Arial Narrow", pptxBodyFont: "Consolas", defaultCover: "split-block" }
];

export function getSlideTheme(id?: SlideThemeId): SlideTheme {
  return SLIDE_THEMES.find(t => t.id === id) ?? SLIDE_THEMES[0];
}

export type SlideMetricItem = {
  value: string;
  label: string;
  delta?: string;
};

export type SlideItem = {
  id: string;
  layout: SlideLayoutKind;
  kicker: string;
  title: string;
  subtitle: string;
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
