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

const stripHash = (hex: string) => hex.replace(/^#/, "").toUpperCase();

/**
 * Exports any SlideDeck as a genuine, editable Microsoft PowerPoint (.pptx) file.
 * Runs cleanly in the browser and Electron renderer via pptxgenjs.
 */
export async function exportDeckToPptx(deck: SlideDeck): Promise<string> {
  const PptxGenMod = await import("pptxgenjs");
  type PptxConstructor = new () => {
    layout: string;
    title: string;
    author: string;
    subject: string;
    company: string;
    ShapeType: { rect: string; ellipse: string };
    addSlide: () => {
      background: { color: string };
      addNotes: (text: string) => void;
      addShape: (type: string, opts: Record<string, unknown>) => void;
      addText: (text: unknown, opts: Record<string, unknown>) => void;
      addTable: (rows: unknown, opts: Record<string, unknown>) => void;
    };
    writeFile: (opts: { fileName: string }) => Promise<string>;
  };
  const PptxGenJS = (
    (PptxGenMod as { default?: unknown }).default ?? PptxGenMod
  ) as unknown as PptxConstructor;
  const pptx = new PptxGenJS();
  const theme = getSlideTheme(deck.themeId);

  pptx.layout = "LAYOUT_WIDE"; // 13.333 × 7.5 in (16:9)
  pptx.title = deck.name;
  pptx.author = deck.author || "DRIX Studio";
  pptx.subject = deck.category;
  pptx.company = "DRIX Studio";

  const bg = stripHash(theme.background);
  const surf = stripHash(theme.surface);
  const fg = stripHash(theme.foreground);
  const mut = stripHash(theme.muted);
  const acc = stripHash(theme.accent);
  const brd = stripHash(theme.border);
  const hFont = theme.pptxHeadingFont;
  const bFont = theme.pptxBodyFont;
  const coverStyle = deck.coverVariant ?? theme.defaultCover;

  const W = 13.333;
  const H = 7.5;
  const padX = 0.78;

  deck.slides.forEach((slide, idx) => {
    const s = pptx.addSlide();
    s.background = { color: slide.layout === "section" ? acc : bg };
    if (slide.notes?.trim()) s.addNotes(slide.notes.trim());

    const isSection = slide.layout === "section";
    const slideFg = isSection ? "FFFFFF" : fg;
    const slideMut = isSection ? "F2F2F2" : mut;
    const slideAcc = isSection ? "FFFFFF" : acc;

    // Header chrome (except cover & section)
    if (slide.layout !== "title" && !isSection) {
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 0.42, w: 0.42, h: 0.055, fill: { color: acc }, line: { type: "none" } });
      s.addText((slide.kicker || "").toUpperCase(), {
        x: padX + 0.56, y: 0.28, w: 8.5, h: 0.34,
        fontFace: bFont, fontSize: 10, bold: true, color: mut, charSpacing: 1.5
      });
      s.addText(`${String(idx + 1).padStart(2, "0")} / ${String(deck.slides.length).padStart(2, "0")}`, {
        x: W - padX - 1.5, y: 0.28, w: 1.5, h: 0.34,
        fontFace: bFont, fontSize: 10, bold: true, color: mut, align: "right"
      });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 0.72, w: W - padX * 2, h: 0.015, fill: { color: brd }, line: { type: "none" } });
    }

    if (slide.layout === "title") {
      if (coverStyle === "centered-editorial") {
        s.addShape(pptx.ShapeType.rect, { x: 0.45, y: 0.42, w: W - 0.9, h: H - 0.84, fill: { color: bg }, line: { color: brd, width: 1.2 } });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: 1.2, y: 1.85, w: W - 2.4, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: acc, align: "center", charSpacing: 2.5 });
        s.addText(slide.title, { x: 1.2, y: 2.45, w: W - 2.4, h: 2.0, fontFace: hFont, fontSize: 50, bold: true, color: fg, align: "center", valign: "middle" });
        s.addShape(pptx.ShapeType.rect, { x: W / 2 - 0.75, y: 4.55, w: 1.5, h: 0.04, fill: { color: acc }, line: { type: "none" } });
        s.addText(slide.subtitle || "", { x: 1.8, y: 4.82, w: W - 3.6, h: 0.8, fontFace: bFont, fontSize: 18, color: mut, align: "center" });
        s.addText(`${deck.author.toUpperCase()}  ·  ${deck.name.toUpperCase()}`, { x: 1.2, y: 6.3, w: W - 2.4, h: 0.35, fontFace: bFont, fontSize: 10, color: mut, align: "center", charSpacing: 1.8 });
      } else if (coverStyle === "split-block") {
        s.addShape(pptx.ShapeType.rect, { x: W * 0.62, y: 0, w: W * 0.38, h: H, fill: { color: acc }, line: { type: "none" } });
        s.addText("2027", { x: W * 0.64, y: 2.5, w: W * 0.34, h: 2.2, fontFace: hFont, fontSize: 82, bold: true, color: "FFFFFF", align: "center", transparency: 55 });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX, y: 1.5, w: W * 0.52, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: acc, charSpacing: 2 });
        s.addText(slide.title, { x: padX, y: 2.05, w: W * 0.52, h: 2.6, fontFace: hFont, fontSize: 44, bold: true, color: fg, valign: "middle" });
        s.addText(slide.subtitle || "", { x: padX, y: 4.75, w: W * 0.5, h: 1.0, fontFace: bFont, fontSize: 17, color: mut });
        s.addText(`${deck.author}  ·  ${deck.category}`, { x: padX, y: 6.35, w: W * 0.5, h: 0.35, fontFace: bFont, fontSize: 10.5, bold: true, color: mut });
      } else if (coverStyle === "oversized-index") {
        s.addText("01", { x: W - 4.8, y: -0.3, w: 4.5, h: 3.4, fontFace: hFont, fontSize: 190, bold: true, color: fg, align: "right", transparency: 88 });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 0.72, w: 1.2, h: 0.08, fill: { color: acc }, line: { type: "none" } });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX, y: 1.05, w: 8, h: 0.38, fontFace: bFont, fontSize: 11, bold: true, color: acc, charSpacing: 2.2 });
        s.addText(slide.title, { x: padX, y: 2.45, w: 11.2, h: 2.2, fontFace: hFont, fontSize: 52, bold: true, color: fg, valign: "bottom" });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 4.95, w: W - padX * 2, h: 0.02, fill: { color: brd }, line: { type: "none" } });
        s.addText(slide.subtitle || "", { x: padX, y: 5.2, w: 7.8, h: 0.9, fontFace: bFont, fontSize: 18, color: mut });
        s.addText(deck.author, { x: W - padX - 3.6, y: 5.25, w: 3.6, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: fg, align: "right" });
      } else if (coverStyle === "bold-poster") {
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.24, fill: { color: acc }, line: { type: "none" } });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX, y: 1.0, w: 9, h: 0.4, fontFace: bFont, fontSize: 12, bold: true, color: acc, charSpacing: 2.5 });
        s.addText(slide.title.toUpperCase(), { x: padX, y: 1.65, w: W - padX * 2, h: 3.0, fontFace: hFont, fontSize: 54, bold: true, color: fg, valign: "middle" });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: 5.1, w: W - padX * 2, h: 0.05, fill: { color: acc }, line: { type: "none" } });
        s.addText(slide.subtitle || "", { x: padX, y: 5.38, w: 8.6, h: 0.8, fontFace: bFont, fontSize: 18, color: mut });
        s.addText(deck.author.toUpperCase(), { x: W - padX - 3.2, y: 5.45, w: 3.2, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: acc, align: "right" });
      } else {
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.28, h: H, fill: { color: acc }, line: { type: "none" } });
        s.addText((slide.kicker || deck.category).toUpperCase(), { x: padX + 0.2, y: 1.55, w: 10.5, h: 0.4, fontFace: bFont, fontSize: 12, bold: true, color: acc, charSpacing: 2.2 });
        s.addText(slide.title, { x: padX + 0.2, y: 2.1, w: 10.8, h: 2.2, fontFace: hFont, fontSize: 48, bold: true, color: fg, valign: "middle" });
        s.addText(slide.subtitle || "", { x: padX + 0.2, y: 4.35, w: 9.2, h: 0.9, fontFace: bFont, fontSize: 20, color: mut });
        s.addShape(pptx.ShapeType.rect, { x: padX + 0.2, y: 6.18, w: W - padX * 2 - 0.2, h: 0.02, fill: { color: brd }, line: { type: "none" } });
        s.addText(`${deck.author}  ·  ${deck.category}`, { x: padX + 0.2, y: 6.36, w: 7, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: mut });
        s.addText(deck.name, { x: W - padX - 4.5, y: 6.36, w: 4.5, h: 0.4, fontFace: bFont, fontSize: 11, color: mut, align: "right" });
      }
    } else if (isSection) {
      s.addText(String(idx + 1).padStart(2, "0"), {
        x: padX, y: 1.35, w: 5, h: 1.5,
        fontFace: hFont, fontSize: 82, bold: true, color: "FFFFFF", transparency: 65
      });
      s.addText((slide.kicker || "SECTION").toUpperCase(), {
        x: padX, y: 3.1, w: 10, h: 0.4,
        fontFace: bFont, fontSize: 12, bold: true, color: slideMut, charSpacing: 2.4
      });
      s.addText(slide.title, {
        x: padX, y: 3.55, w: 11.2, h: 1.5,
        fontFace: hFont, fontSize: 44, bold: true, color: slideFg
      });
      s.addText(slide.subtitle || "", {
        x: padX, y: 5.05, w: 9.2, h: 0.8,
        fontFace: bFont, fontSize: 18, color: slideMut
      });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 6.2, w: 2.2, h: 0.06, fill: { color: slideAcc }, line: { type: "none" } });
    } else if (slide.layout === "agenda") {
      s.addText(slide.title, { x: padX, y: 1.0, w: 11.2, h: 0.9, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      const items = (slide.bullets ?? []).slice(0, 6);
      items.forEach((item, i) => {
        const y = 2.25 + i * 0.78;
        s.addText(`0${i + 1}`, { x: padX, y, w: 0.8, h: 0.52, fontFace: hFont, fontSize: 18, bold: true, color: acc });
        s.addText(item, { x: padX + 0.9, y, w: 10.6, h: 0.52, fontFace: bFont, fontSize: 20, bold: false, color: fg });
        s.addShape(pptx.ShapeType.rect, { x: padX, y: y + 0.6, w: W - padX * 2, h: 0.015, fill: { color: brd }, line: { type: "none" } });
      });
    } else if (slide.layout === "metrics") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      if (slide.subtitle) s.addText(slide.subtitle, { x: padX, y: 1.72, w: 10.4, h: 0.45, fontFace: bFont, fontSize: 15, color: mut });
      const metrics = (slide.metrics ?? []).slice(0, 4);
      const gap = 0.34;
      const cw = (W - padX * 2 - gap * (Math.max(1, metrics.length) - 1)) / Math.max(1, metrics.length);
      metrics.forEach((m, i) => {
        const x = padX + i * (cw + gap);
        s.addShape(pptx.ShapeType.rect, { x, y: 2.55, w: cw, h: 3.15, fill: { color: surf }, line: { color: brd, width: 1 } });
        s.addShape(pptx.ShapeType.rect, { x, y: 2.55, w: cw, h: 0.075, fill: { color: i === 0 ? acc : brd }, line: { type: "none" } });
        s.addText(m.value, { x: x + 0.25, y: 3.15, w: cw - 0.5, h: 1.0, fontFace: hFont, fontSize: 40, bold: true, color: i === 0 ? acc : fg });
        s.addText(m.label, { x: x + 0.25, y: 4.3, w: cw - 0.5, h: 0.65, fontFace: bFont, fontSize: 15, bold: true, color: fg });
        if (m.delta) s.addText(m.delta, { x: x + 0.25, y: 5.05, w: cw - 0.5, h: 0.35, fontFace: bFont, fontSize: 12, color: mut });
      });
    } else if (slide.layout === "comparison") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      const colW = (W - padX * 2 - 0.5) / 2;
      for (const [colIdx, heading, list, barColor] of [
        [0, slide.leftHeading || "Before", slide.leftItems ?? [], brd],
        [1, slide.rightHeading || "After", slide.rightItems ?? [], acc]
      ] as const) {
        const x = padX + colIdx * (colW + 0.5);
        s.addShape(pptx.ShapeType.rect, { x, y: 2.15, w: colW, h: 4.15, fill: { color: surf }, line: { color: brd, width: 1 } });
        s.addShape(pptx.ShapeType.rect, { x, y: 2.15, w: colW, h: 0.08, fill: { color: barColor }, line: { type: "none" } });
        s.addText(heading.toUpperCase(), { x: x + 0.35, y: 2.48, w: colW - 0.7, h: 0.45, fontFace: bFont, fontSize: 13, bold: true, color: colIdx === 1 ? acc : mut, charSpacing: 1.5 });
        const body = list.map(txt => ({ text: txt, options: { bullet: true, breakLine: true } }));
        s.addText(body, { x: x + 0.35, y: 3.1, w: colW - 0.7, h: 2.9, fontFace: bFont, fontSize: 16, color: fg, lineSpacingMultiple: 1.4 });
      }
    } else if (slide.layout === "timeline") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      const stages = (slide.bullets ?? []).slice(0, 4);
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 3.55, w: W - padX * 2, h: 0.04, fill: { color: brd }, line: { type: "none" } });
      const sw = (W - padX * 2) / Math.max(1, stages.length);
      stages.forEach((st, i) => {
        const x = padX + i * sw;
        s.addShape(pptx.ShapeType.ellipse, { x: x + 0.1, y: 3.38, w: 0.38, h: 0.38, fill: { color: i === 0 ? acc : fg }, line: { type: "none" } });
        s.addText(`PHASE 0${i + 1}`, { x: x + 0.05, y: 2.8, w: sw - 0.25, h: 0.4, fontFace: bFont, fontSize: 11, bold: true, color: acc });
        s.addText(st, { x: x + 0.05, y: 4.05, w: sw - 0.25, h: 1.6, fontFace: bFont, fontSize: 16, bold: true, color: fg });
      });
    } else if (slide.layout === "table") {
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.85, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      const headers = (slide.tableHeaders ?? ["Item", "Owner", "Target", "Status"]).map(text => ({
        text,
        options: { bold: true, color: "FFFFFF", fill: { color: acc }, fontFace: bFont, fontSize: 13 }
      }));
      const rows = (slide.tableRows ?? []).map((r, rIdx) =>
        r.map(cell => ({
          text: cell,
          options: { color: fg, fill: { color: rIdx % 2 === 0 ? bg : surf }, fontFace: bFont, fontSize: 13 }
        }))
      );
      s.addTable([headers, ...rows], {
        x: padX, y: 2.15, w: W - padX * 2,
        rowH: 0.58,
        border: { type: "solid", pt: 0.75, color: brd },
        valign: "middle"
      });
    } else if (slide.layout === "quote") {
      s.addText("“", { x: padX, y: 1.25, w: 1.2, h: 1.2, fontFace: "Georgia", fontSize: 96, bold: true, color: acc });
      s.addText(slide.title, { x: padX, y: 2.45, w: 10.6, h: 2.6, fontFace: hFont, fontSize: 38, bold: true, color: fg, valign: "middle" });
      s.addShape(pptx.ShapeType.rect, { x: padX, y: 5.35, w: 1.2, h: 0.055, fill: { color: acc }, line: { type: "none" } });
      s.addText(slide.quoteAuthor || slide.subtitle || deck.author, {
        x: padX, y: 5.55, w: 9.5, h: 0.5, fontFace: bFont, fontSize: 15, bold: true, color: mut
      });
    } else if (slide.layout === "closing") {
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.16, fill: { color: acc }, line: { type: "none" } });
      s.addText((slide.kicker || "THANK YOU").toUpperCase(), { x: padX, y: 2.1, w: 9, h: 0.4, fontFace: bFont, fontSize: 12, bold: true, color: acc, charSpacing: 2 });
      s.addText(slide.title, { x: padX, y: 2.6, w: 11, h: 1.5, fontFace: hFont, fontSize: 48, bold: true, color: fg });
      s.addText(slide.subtitle || "", { x: padX, y: 4.15, w: 8.6, h: 0.7, fontFace: bFont, fontSize: 18, color: mut });
      (slide.bullets ?? []).slice(0, 4).forEach((line, i) => {
        s.addText(line, { x: padX + i * 3.05, y: 5.65, w: 2.9, h: 0.45, fontFace: bFont, fontSize: 13, bold: true, color: fg });
      });
    } else {
      // Standard bullets layout
      s.addText(slide.title, { x: padX, y: 0.95, w: 11.4, h: 0.9, fontFace: hFont, fontSize: 34, bold: true, color: fg });
      if (slide.subtitle) s.addText(slide.subtitle, { x: padX, y: 1.82, w: 10.2, h: 0.45, fontFace: bFont, fontSize: 15, color: mut });
      const items = (slide.bullets ?? []).map(t => ({ text: t, options: { bullet: true, breakLine: true } }));
      s.addText(items, { x: padX, y: 2.55, w: 7.4, h: 3.9, fontFace: bFont, fontSize: 18, color: fg, lineSpacingMultiple: 1.45 });
      s.addShape(pptx.ShapeType.rect, { x: 8.85, y: 2.55, w: 3.7, h: 3.55, fill: { color: surf }, line: { color: brd, width: 1 } });
      s.addShape(pptx.ShapeType.rect, { x: 8.85, y: 2.55, w: 3.7, h: 0.075, fill: { color: acc }, line: { type: "none" } });
      s.addText("KEY FOCUS", { x: 9.2, y: 2.9, w: 3.0, h: 0.35, fontFace: bFont, fontSize: 10, bold: true, color: acc, charSpacing: 1.5 });
      s.addText(slide.notes || slide.subtitle || deck.name, { x: 9.2, y: 3.35, w: 3.0, h: 2.3, fontFace: bFont, fontSize: 14, color: mut });
    }

    // Footer chrome
    if (slide.layout !== "title" && !isSection) {
      s.addShape(pptx.ShapeType.rect, { x: padX, y: H - 0.56, w: W - padX * 2, h: 0.015, fill: { color: brd }, line: { type: "none" } });
      s.addText(deck.name, { x: padX, y: H - 0.48, w: 8, h: 0.32, fontFace: bFont, fontSize: 9.5, color: mut });
      s.addText(deck.author, { x: W - padX - 4, y: H - 0.48, w: 4, h: 0.32, fontFace: bFont, fontSize: 9.5, color: mut, align: "right" });
    }
  });

  const safeName = deck.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drix-presentation";
  const filename = `${safeName}.pptx`;
  await pptx.writeFile({ fileName: filename });
  return filename;
}
