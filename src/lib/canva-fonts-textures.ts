/**
 * DRIX STUDIO — Canva & Adobe Typography, Text Effects & Surface Textures Engine
 * Provides 112 curated Google/Canva/Adobe display fonts (8 offline self-hosted + 104 on-demand),
 * 12 real Canva/Adobe text effects, and 12 procedural surface/overlay textures for both
 * 2D Canvas rendering (Live Templates & Video Export) and live DOM preview.
 */

export type CanvaFontCategory =
  | "Editorial Serif"
  | "Bold Display"
  | "Modern Sans"
  | "Script & Hand"
  | "Condensed & News"
  | "Luxury & Classic"
  | "Tech & Mono";

export type CanvaFontDef = {
  id: string;
  name: string;
  category: CanvaFontCategory;
  fallback: "serif" | "sans-serif" | "monospace" | "cursive";
  weights?: string;
  offline?: boolean;
};

export type CanvaTextEffect =
  | "none"
  | "lift"
  | "shadow"
  | "hollow"
  | "splice"
  | "echo"
  | "glitch"
  | "neon"
  | "gold-foil"
  | "chrome"
  | "sunset-gradient"
  | "pill";

export type SurfaceTextureKind =
  | "none"
  | "film-grain"
  | "linen-paper"
  | "halftone-dots"
  | "brushed-metal"
  | "marble-veins"
  | "diagonal-grid"
  | "dot-matrix"
  | "scanlines"
  | "vignette-heavy"
  | "sun-flare"
  | "watercolor-wash";

export const CANVA_FONT_CATEGORIES: CanvaFontCategory[] = [
  "Editorial Serif",
  "Bold Display",
  "Modern Sans",
  "Script & Hand",
  "Condensed & News",
  "Luxury & Classic",
  "Tech & Mono"
];

/** 112 Real Curated Canva / Adobe Studio Typefaces */
export const CANVA_FONTS: CanvaFontDef[] = [
  // ── Editorial Serif (18) ────────────────────────────────────────────────
  { id: "playfair-display", name: "Playfair Display", category: "Editorial Serif", fallback: "serif", weights: "600;700;800", offline: true },
  { id: "cormorant-garamond", name: "Cormorant Garamond", category: "Editorial Serif", fallback: "serif", weights: "500;600;700", offline: true },
  { id: "bodoni-moda", name: "Bodoni Moda", category: "Editorial Serif", fallback: "serif", weights: "500;700;900" },
  { id: "dm-serif-display", name: "DM Serif Display", category: "Editorial Serif", fallback: "serif", weights: "400" },
  { id: "fraunces", name: "Fraunces", category: "Editorial Serif", fallback: "serif", weights: "500;700;900" },
  { id: "libre-baskerville", name: "Libre Baskerville", category: "Editorial Serif", fallback: "serif", weights: "400;700" },
  { id: "lora", name: "Lora", category: "Editorial Serif", fallback: "serif", weights: "500;600;700" },
  { id: "merriweather", name: "Merriweather", category: "Editorial Serif", fallback: "serif", weights: "400;700;900" },
  { id: "prata", name: "Prata", category: "Editorial Serif", fallback: "serif", weights: "400" },
  { id: "abril-fatface", name: "Abril Fatface", category: "Editorial Serif", fallback: "serif", weights: "400" },
  { id: "yeseva-one", name: "Yeseva One", category: "Editorial Serif", fallback: "serif", weights: "400" },
  { id: "rozha-one", name: "Rozha One", category: "Editorial Serif", fallback: "serif", weights: "400" },
  { id: "spectral", name: "Spectral", category: "Editorial Serif", fallback: "serif", weights: "500;700" },
  { id: "crimson-pro", name: "Crimson Pro", category: "Editorial Serif", fallback: "serif", weights: "500;700" },
  { id: "eb-garamond", name: "EB Garamond", category: "Editorial Serif", fallback: "serif", weights: "500;700" },
  { id: "instrument-serif", name: "Instrument Serif", category: "Editorial Serif", fallback: "serif", weights: "400" },
  { id: "bitter", name: "Bitter", category: "Editorial Serif", fallback: "serif", weights: "500;700;800" },
  { id: "vollkorn", name: "Vollkorn", category: "Editorial Serif", fallback: "serif", weights: "500;700;800" },

  // ── Bold Display (18) ───────────────────────────────────────────────────
  { id: "syne", name: "Syne", category: "Bold Display", fallback: "sans-serif", weights: "600;700;800", offline: true },
  { id: "anton", name: "Anton", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "archivo-black", name: "Archivo Black", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "unbounded", name: "Unbounded", category: "Bold Display", fallback: "sans-serif", weights: "600;800" },
  { id: "bricolage-grotesque", name: "Bricolage Grotesque", category: "Bold Display", fallback: "sans-serif", weights: "600;800" },
  { id: "righteous", name: "Righteous", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "russo-one", name: "Russo One", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "bungee", name: "Bungee", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "black-ops-one", name: "Black Ops One", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "ultra", name: "Ultra", category: "Bold Display", fallback: "serif", weights: "400" },
  { id: "monoton", name: "Monoton", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "titan-one", name: "Titan One", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "krona-one", name: "Krona One", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "rubik-mono-one", name: "Rubik Mono One", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "alfa-slab-one", name: "Alfa Slab One", category: "Bold Display", fallback: "serif", weights: "400" },
  { id: "passion-one", name: "Passion One", category: "Bold Display", fallback: "sans-serif", weights: "700;900" },
  { id: "bowlby-one-sc", name: "Bowlby One SC", category: "Bold Display", fallback: "sans-serif", weights: "400" },
  { id: "dela-gothic-one", name: "Dela Gothic One", category: "Bold Display", fallback: "sans-serif", weights: "400" },

  // ── Modern Sans (22) ────────────────────────────────────────────────────
  { id: "montserrat", name: "Montserrat", category: "Modern Sans", fallback: "sans-serif", weights: "500;600;700;800", offline: true },
  { id: "space-grotesk", name: "Space Grotesk", category: "Modern Sans", fallback: "sans-serif", weights: "500;600;700", offline: true },
  { id: "inter", name: "Inter", category: "Modern Sans", fallback: "sans-serif", weights: "500;600;700;800", offline: true },
  { id: "plus-jakarta-sans", name: "Plus Jakarta Sans", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "outfit", name: "Outfit", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "dm-sans", name: "DM Sans", category: "Modern Sans", fallback: "sans-serif", weights: "500;700" },
  { id: "sora", name: "Sora", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "urbanist", name: "Urbanist", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "manrope", name: "Manrope", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "poppins", name: "Poppins", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "raleway", name: "Raleway", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "josefin-sans", name: "Josefin Sans", category: "Modern Sans", fallback: "sans-serif", weights: "500;700" },
  { id: "work-sans", name: "Work Sans", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "rubik", name: "Rubik", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "quicksand", name: "Quicksand", category: "Modern Sans", fallback: "sans-serif", weights: "500;700" },
  { id: "nunito", name: "Nunito", category: "Modern Sans", fallback: "sans-serif", weights: "600;800" },
  { id: "jost", name: "Jost", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "figtree", name: "Figtree", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "lexend", name: "Lexend", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "epilogue", name: "Epilogue", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },
  { id: "red-hat-display", name: "Red Hat Display", category: "Modern Sans", fallback: "sans-serif", weights: "600;800" },
  { id: "albert-sans", name: "Albert Sans", category: "Modern Sans", fallback: "sans-serif", weights: "500;700;800" },

  // ── Script & Hand (18) ──────────────────────────────────────────────────
  { id: "great-vibes", name: "Great Vibes", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "pacifico", name: "Pacifico", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "dancing-script", name: "Dancing Script", category: "Script & Hand", fallback: "cursive", weights: "600;700" },
  { id: "satisfy", name: "Satisfy", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "sacramento", name: "Sacramento", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "alex-brush", name: "Alex Brush", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "allura", name: "Allura", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "parisienne", name: "Parisienne", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "caveat", name: "Caveat", category: "Script & Hand", fallback: "cursive", weights: "600;700" },
  { id: "kaushan-script", name: "Kaushan Script", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "permanent-marker", name: "Permanent Marker", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "yellowtail", name: "Yellowtail", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "cookie", name: "Cookie", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "lobster", name: "Lobster", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "courgette", name: "Courgette", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "shadows-into-light", name: "Shadows Into Light", category: "Script & Hand", fallback: "cursive", weights: "400" },
  { id: "amatic-sc", name: "Amatic SC", category: "Script & Hand", fallback: "cursive", weights: "700" },
  { id: "rock-salt", name: "Rock Salt", category: "Script & Hand", fallback: "cursive", weights: "400" },

  // ── Condensed & News (12) ───────────────────────────────────────────────
  { id: "bebas-neue", name: "Bebas Neue", category: "Condensed & News", fallback: "sans-serif", weights: "400", offline: true },
  { id: "oswald", name: "Oswald", category: "Condensed & News", fallback: "sans-serif", weights: "500;600;700", offline: true },
  { id: "teko", name: "Teko", category: "Condensed & News", fallback: "sans-serif", weights: "500;700" },
  { id: "barlow-condensed", name: "Barlow Condensed", category: "Condensed & News", fallback: "sans-serif", weights: "600;700;800" },
  { id: "antonio", name: "Antonio", category: "Condensed & News", fallback: "sans-serif", weights: "600;700" },
  { id: "league-gothic", name: "League Gothic", category: "Condensed & News", fallback: "sans-serif", weights: "400" },
  { id: "staatliches", name: "Staatliches", category: "Condensed & News", fallback: "sans-serif", weights: "400" },
  { id: "fjalla-one", name: "Fjalla One", category: "Condensed & News", fallback: "sans-serif", weights: "400" },
  { id: "big-shoulders-display", name: "Big Shoulders Display", category: "Condensed & News", fallback: "sans-serif", weights: "700;900" },
  { id: "saira-condensed", name: "Saira Condensed", category: "Condensed & News", fallback: "sans-serif", weights: "600;800" },
  { id: "yanone-kaffeesatz", name: "Yanone Kaffeesatz", category: "Condensed & News", fallback: "sans-serif", weights: "600;700" },
  { id: "bench-nine", name: "BenchNine", category: "Condensed & News", fallback: "sans-serif", weights: "700" },

  // ── Luxury & Classic (12) ───────────────────────────────────────────────
  { id: "cinzel", name: "Cinzel", category: "Luxury & Classic", fallback: "serif", weights: "600;700;800" },
  { id: "cinzel-decorative", name: "Cinzel Decorative", category: "Luxury & Classic", fallback: "serif", weights: "700;900" },
  { id: "marcellus", name: "Marcellus", category: "Luxury & Classic", fallback: "serif", weights: "400" },
  { id: "tenor-sans", name: "Tenor Sans", category: "Luxury & Classic", fallback: "sans-serif", weights: "400" },
  { id: "poiret-one", name: "Poiret One", category: "Luxury & Classic", fallback: "sans-serif", weights: "400" },
  { id: "italiana", name: "Italiana", category: "Luxury & Classic", fallback: "serif", weights: "400" },
  { id: "gilda-display", name: "Gilda Display", category: "Luxury & Classic", fallback: "serif", weights: "400" },
  { id: "julius-sans-one", name: "Julius Sans One", category: "Luxury & Classic", fallback: "sans-serif", weights: "400" },
  { id: "forum", name: "Forum", category: "Luxury & Classic", fallback: "serif", weights: "400" },
  { id: "philosopher", name: "Philosopher", category: "Luxury & Classic", fallback: "serif", weights: "700" },
  { id: "alegreya", name: "Alegreya", category: "Luxury & Classic", fallback: "serif", weights: "600;800" },
  { id: "cardo", name: "Cardo", category: "Luxury & Classic", fallback: "serif", weights: "400;700" },

  // ── Tech & Mono (12) ────────────────────────────────────────────────────
  { id: "ibm-plex-mono", name: "IBM Plex Mono", category: "Tech & Mono", fallback: "monospace", weights: "500;600;700", offline: true },
  { id: "jetbrains-mono", name: "JetBrains Mono", category: "Tech & Mono", fallback: "monospace", weights: "500;700" },
  { id: "space-mono", name: "Space Mono", category: "Tech & Mono", fallback: "monospace", weights: "400;700" },
  { id: "fira-code", name: "Fira Code", category: "Tech & Mono", fallback: "monospace", weights: "500;700" },
  { id: "source-code-pro", name: "Source Code Pro", category: "Tech & Mono", fallback: "monospace", weights: "500;700" },
  { id: "share-tech-mono", name: "Share Tech Mono", category: "Tech & Mono", fallback: "monospace", weights: "400" },
  { id: "orbitron", name: "Orbitron", category: "Tech & Mono", fallback: "sans-serif", weights: "600;800" },
  { id: "audiowide", name: "Audiowide", category: "Tech & Mono", fallback: "sans-serif", weights: "400" },
  { id: "chakra-petch", name: "Chakra Petch", category: "Tech & Mono", fallback: "sans-serif", weights: "600;700" },
  { id: "rajdhani", name: "Rajdhani", category: "Tech & Mono", fallback: "sans-serif", weights: "600;700" },
  { id: "exo-2", name: "Exo 2", category: "Tech & Mono", fallback: "sans-serif", weights: "600;800" },
  { id: "syncopate", name: "Syncopate", category: "Tech & Mono", fallback: "sans-serif", weights: "700" }
];

export const CANVA_TEXT_EFFECTS: Array<{ id: CanvaTextEffect; label: string; desc: string }> = [
  { id: "none", label: "Clean", desc: "Pure crisp typography" },
  { id: "lift", label: "Lift", desc: "Soft floating shadow" },
  { id: "shadow", label: "Drop Shadow", desc: "Directional studio shadow" },
  { id: "hollow", label: "Hollow", desc: "Crisp outlined strokes only" },
  { id: "splice", label: "Splice", desc: "Outline + offset color fill" },
  { id: "echo", label: "Echo", desc: "Layered triple trail" },
  { id: "glitch", label: "Glitch RGB", desc: "Cyan & crimson offset" },
  { id: "neon", label: "Neon Glow", desc: "Luminous studio halo" },
  { id: "gold-foil", label: "Gold Foil", desc: "Brushed metallic gold" },
  { id: "chrome", label: "Liquid Chrome", desc: "Silver metallic sheen" },
  { id: "sunset-gradient", label: "Sunset Gradient", desc: "Warm editorial gradient" },
  { id: "pill", label: "Highlight Pill", desc: "Rounded accent backdrop" }
];

export const SURFACE_TEXTURES: Array<{ id: SurfaceTextureKind; label: string; desc: string }> = [
  { id: "none", label: "None (Clean)", desc: "No surface overlay" },
  { id: "film-grain", label: "35mm Film Grain", desc: "Analog cinema texture" },
  { id: "linen-paper", label: "Fine Linen Paper", desc: "Editorial print weave" },
  { id: "halftone-dots", label: "Magazine Halftone", desc: "Classic print dots" },
  { id: "brushed-metal", label: "Brushed Anodized", desc: "Studio hardware grain" },
  { id: "marble-veins", label: "Travertine Veins", desc: "Subtle stone lines" },
  { id: "diagonal-grid", label: "Swiss Drafting", desc: "Architectural diagonals" },
  { id: "dot-matrix", label: "Bauhaus Dot Grid", desc: "Precision tech matrix" },
  { id: "scanlines", label: "Broadcast Scanlines", desc: "Retro CRT / DV lines" },
  { id: "vignette-heavy", label: "Cinema Vignette", desc: "Deep optical edge falloff" },
  { id: "sun-flare", label: "Golden Light Leak", desc: "Warm diagonal sunbeam" },
  { id: "watercolor-wash", label: "Organic Wash", desc: "Soft pigment atmosphere" }
];

export function fontStackForCanvaFont(font: CanvaFontDef): string {
  return `'${font.name}', ${font.fallback}`;
}

// ── ON-DEMAND RUNTIME GOOGLE FONT LOADER (ZERO BUILD-TIME DEPENDENCY) ──────
const loadedFontFamilies = new Set<string>();
const fontReadyCallbacks = new Set<() => void>();
let fontNotifyRaf = 0;

export function subscribeCanvaFonts(cb: () => void): () => void {
  fontReadyCallbacks.add(cb);
  return () => {
    fontReadyCallbacks.delete(cb);
  };
}

function notifyFontLoaded() {
  if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
    fontReadyCallbacks.forEach(fn => {
      try {
        fn();
      } catch {
        // ignore
      }
    });
    return;
  }
  if (fontNotifyRaf) return;
  fontNotifyRaf = window.requestAnimationFrame(() => {
    fontNotifyRaf = 0;
    fontReadyCallbacks.forEach(fn => {
      try {
        fn();
      } catch {
        // ignore
      }
    });
  });
}

/** Dynamically injects Google Fonts CSS for any of the 112 Canva/Adobe fonts on first use. */
export function ensureCanvaFontLoaded(fontFamily?: string) {
  if (!fontFamily || typeof document === "undefined") return;
  const primary = fontFamily.split(",")[0].trim().replace(/^['"]|['"]$/g, "");
  if (!primary || primary === "Inter" || primary === "system-ui" || primary === "Arial" || primary === "Georgia") return;

  const def = CANVA_FONTS.find(f => f.name.toLowerCase() === primary.toLowerCase());
  const key = (def?.name || primary).toLowerCase();
  if (loadedFontFamilies.has(key)) return;
  loadedFontFamilies.add(key);

  if (def?.offline) {
    if (document.fonts && typeof document.fonts.load === "function") {
      void document.fonts.load(`700 48px "${def.name}"`).then(notifyFontLoaded).catch(() => {});
    }
    return;
  }

  const familyName = def?.name || primary;
  const weights = def?.weights || "400;600;700";
  const encoded = encodeURIComponent(familyName).replace(/%20/g, "+");
  const href = `https://fonts.googleapis.com/css2?family=${encoded}:wght@${weights}&display=swap`;

  const existing = document.querySelector(`link[data-drix-font="${key}"]`);
  if (!existing) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.drixFont = key;
    link.onload = () => {
      if (document.fonts && typeof document.fonts.load === "function") {
        void Promise.all([
          document.fonts.load(`400 48px "${familyName}"`).catch(() => []),
          document.fonts.load(`700 48px "${familyName}"`).catch(() => [])
        ]).then(notifyFontLoaded);
      } else {
        notifyFontLoaded();
      }
    };
    document.head.appendChild(link);
  }
}

// ── REAL 2D CANVAS TEXT EFFECT RENDERER ────────────────────────────────────
export function drawStyledCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    color: string;
    accent?: string;
    effect?: CanvaTextEffect;
    fontSize: number;
    strokeColor?: string;
    strokeWidth?: number;
  }
) {
  const effect = options.effect || "none";
  const accent = options.accent || "#ed1c2b";
  const sz = Math.max(12, options.fontSize);

  ctx.save();

  if (effect === "pill") {
    const metrics = ctx.measureText(text);
    const padX = Math.round(sz * 0.48);
    const padY = Math.round(sz * 0.24);
    const rx = ctx.textAlign === "center" ? x - metrics.width / 2 - padX : ctx.textAlign === "right" ? x - metrics.width - padX : x - padX;
    const ry = y - sz * 0.56 - padY * 0.4;
    const rw = metrics.width + padX * 2;
    const rh = sz * 1.12 + padY * 0.8;
    ctx.fillStyle = accent;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(rx, ry, rw, rh, 14);
    else ctx.rect(rx, ry, rw, rh);
    ctx.fill();
    ctx.fillStyle = options.color;
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }

  if (effect === "echo") {
    const step = Math.max(4, Math.round(sz * 0.08));
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = accent;
    ctx.fillText(text, x + step * 2, y + step * 2);
    ctx.globalAlpha = 0.52;
    ctx.fillText(text, x + step, y + step);
    ctx.globalAlpha = 1;
    ctx.fillStyle = options.color;
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }

  if (effect === "glitch") {
    const shift = Math.max(3, Math.round(sz * 0.055));
    ctx.fillStyle = "rgba(0, 232, 255, 0.85)";
    ctx.fillText(text, x - shift, y);
    ctx.fillStyle = "rgba(255, 28, 92, 0.85)";
    ctx.fillText(text, x + shift, y);
    ctx.fillStyle = options.color;
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }

  if (effect === "hollow") {
    ctx.strokeStyle = options.color;
    ctx.lineWidth = Math.max(2, Math.round(sz * 0.045));
    ctx.strokeText?.(text, x, y);
    ctx.restore();
    return;
  }

  if (effect === "splice") {
    const off = Math.max(3, Math.round(sz * 0.06));
    ctx.fillStyle = accent;
    ctx.fillText(text, x + off, y + off);
    ctx.strokeStyle = options.color;
    ctx.lineWidth = Math.max(2, Math.round(sz * 0.04));
    ctx.strokeText?.(text, x, y);
    ctx.restore();
    return;
  }

  if (effect === "neon") {
    ctx.shadowColor = accent;
    ctx.shadowBlur = Math.round(sz * 0.42);
    ctx.fillStyle = accent;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = Math.round(sz * 0.18);
    ctx.fillStyle = options.color;
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }

  if (effect === "lift" || effect === "shadow") {
    ctx.shadowColor = effect === "lift" ? "rgba(0,0,0,0.48)" : "rgba(0,0,0,0.68)";
    ctx.shadowBlur = effect === "lift" ? Math.round(sz * 0.28) : Math.round(sz * 0.08);
    ctx.shadowOffsetX = effect === "shadow" ? Math.round(sz * 0.06) : 0;
    ctx.shadowOffsetY = effect === "shadow" ? Math.round(sz * 0.07) : Math.round(sz * 0.04);
  }

  if (effect === "gold-foil" || effect === "chrome" || effect === "sunset-gradient") {
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(x, y - sz * 0.55, x, y + sz * 0.55);
      if (effect === "gold-foil") {
        grad.addColorStop(0, "#fff2c2");
        grad.addColorStop(0.32, "#e5b858");
        grad.addColorStop(0.62, "#9f6d1e");
        grad.addColorStop(1, "#f7dc92");
      } else if (effect === "chrome") {
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.42, "#c6d0df");
        grad.addColorStop(0.54, "#586274");
        grad.addColorStop(1, "#edf2f8");
      } else {
        grad.addColorStop(0, "#fde047");
        grad.addColorStop(0.5, "#fb7185");
        grad.addColorStop(1, accent);
      }
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = options.color;
    }
    if (options.strokeWidth && options.strokeWidth > 0) {
      ctx.strokeStyle = options.strokeColor || "#000000";
      ctx.lineWidth = options.strokeWidth;
      ctx.strokeText?.(text, x, y);
    }
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }

  if (options.strokeWidth && options.strokeWidth > 0) {
    ctx.strokeStyle = options.strokeColor || "#000000";
    ctx.lineWidth = options.strokeWidth;
    ctx.strokeText?.(text, x, y);
  }
  ctx.fillStyle = options.color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** CSS styling helper for DOM preview of the exact same 12 Canva/Adobe text effects */
export function buildCssForTextEffect(
  effect: CanvaTextEffect | undefined,
  color: string,
  accent: string
): React.CSSProperties {
  if (!effect || effect === "none") return { color };
  if (effect === "lift") return { color, textShadow: "0 6px 20px rgba(0,0,0,0.62)" };
  if (effect === "shadow") return { color, textShadow: "4px 5px 0px rgba(0,0,0,0.7)" };
  if (effect === "hollow") return { color: "transparent", WebkitTextStroke: `1.5px ${color}` };
  if (effect === "splice") return { color: "transparent", WebkitTextStroke: `1.5px ${color}`, textShadow: `3px 3px 0 ${accent}` };
  if (effect === "echo") return { color, textShadow: `3px 3px 0 ${accent}88, 6px 6px 0 ${accent}44` };
  if (effect === "glitch") return { color, textShadow: "-2.5px 0 rgba(0,232,255,0.9), 2.5px 0 rgba(255,28,92,0.9)" };
  if (effect === "neon") return { color, textShadow: `0 0 8px ${accent}, 0 0 22px ${accent}` };
  if (effect === "gold-foil") {
    return {
      backgroundImage: "linear-gradient(180deg, #fff2c2 0%, #e5b858 36%, #9f6d1e 64%, #f7dc92 100%)",
      WebkitBackgroundClip: "text",
      color: "transparent"
    };
  }
  if (effect === "chrome") {
    return {
      backgroundImage: "linear-gradient(180deg, #ffffff 0%, #c6d0df 42%, #586274 56%, #edf2f8 100%)",
      WebkitBackgroundClip: "text",
      color: "transparent"
    };
  }
  if (effect === "sunset-gradient") {
    return {
      backgroundImage: `linear-gradient(180deg, #fde047 0%, #fb7185 50%, ${accent} 100%)`,
      WebkitBackgroundClip: "text",
      color: "transparent"
    };
  }
  if (effect === "pill") {
    return { color, backgroundColor: accent, padding: "4px 14px", borderRadius: "10px" };
  }
  return { color };
}

// ── REAL PROCEDURAL SURFACE & OVERLAY TEXTURES (60FPS CACHED PATTERNS) ─────
const patternCache = new Map<string, HTMLCanvasElement>();

function getTextureTile(kind: SurfaceTextureKind): HTMLCanvasElement | null {
  if (typeof document === "undefined" || kind === "none") return null;
  const cached = patternCache.get(kind);
  if (cached) return cached;

  const tile = document.createElement("canvas");
  tile.width = 160;
  tile.height = 160;
  const tctx = tile.getContext("2d");
  if (!tctx) return null;

  if (kind === "film-grain") {
    const img = tctx.createImageData(160, 160);
    let seed = 1337;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed % 140) + 60;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 90;
    }
    tctx.putImageData(img, 0, 0);
  } else if (kind === "linen-paper") {
    tctx.strokeStyle = "rgba(180,165,145,0.22)";
    tctx.lineWidth = 1;
    for (let i = 0; i < 160; i += 6) {
      tctx.beginPath();
      tctx.moveTo(0, i);
      tctx.lineTo(160, i);
      tctx.moveTo(i, 0);
      tctx.lineTo(i, 160);
      tctx.stroke();
    }
  } else if (kind === "halftone-dots") {
    tctx.fillStyle = "rgba(255,255,255,0.24)";
    for (let y = 6; y < 160; y += 12) {
      for (let x = (y % 24 === 6 ? 6 : 12); x < 160; x += 12) {
        tctx.beginPath();
        tctx.arc(x, y, 2.2, 0, Math.PI * 2);
        tctx.fill();
      }
    }
  } else if (kind === "brushed-metal") {
    for (let y = 0; y < 160; y += 2) {
      const a = 0.04 + ((y * 17) % 10) * 0.014;
      tctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      tctx.fillRect(0, y, 160, 1);
    }
  } else if (kind === "marble-veins") {
    tctx.strokeStyle = "rgba(210,195,175,0.22)";
    tctx.lineWidth = 1.4;
    for (let k = 0; k < 5; k++) {
      tctx.beginPath();
      tctx.moveTo(0, 20 + k * 32);
      tctx.bezierCurveTo(50, 5 + k * 30, 110, 48 + k * 25, 160, 20 + k * 32);
      tctx.stroke();
    }
  } else if (kind === "diagonal-grid") {
    tctx.strokeStyle = "rgba(255,255,255,0.16)";
    tctx.lineWidth = 1;
    for (let i = -160; i < 320; i += 24) {
      tctx.beginPath();
      tctx.moveTo(i, 0);
      tctx.lineTo(i + 160, 160);
      tctx.stroke();
    }
  } else if (kind === "dot-matrix") {
    tctx.fillStyle = "rgba(255,255,255,0.25)";
    for (let y = 10; y < 160; y += 20) {
      for (let x = 10; x < 160; x += 20) {
        tctx.beginPath();
        tctx.arc(x, y, 1.6, 0, Math.PI * 2);
        tctx.fill();
      }
    }
  } else if (kind === "scanlines") {
    tctx.fillStyle = "rgba(0,0,0,0.34)";
    for (let y = 0; y < 160; y += 4) {
      tctx.fillRect(0, y, 160, 1.5);
    }
  }

  patternCache.set(kind, tile);
  return tile;
}

/** Draws a procedural Canva/Adobe surface texture overlay onto any 2D canvas. */
export function drawSurfaceTextureOverlay(
  ctx: CanvasRenderingContext2D,
  kind: SurfaceTextureKind | undefined,
  width: number,
  height: number,
  opacityPct = 35,
  accent = "#f59e0b"
) {
  if (!kind || kind === "none" || opacityPct <= 0) return;
  const alpha = Math.max(0, Math.min(1, opacityPct / 100));
  ctx.save();

  if (kind === "vignette-heavy") {
    if (typeof ctx.createRadialGradient === "function") {
      const grad = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.22, width / 2, height / 2, Math.max(width, height) * 0.72);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, alpha * 0.95).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    return;
  }

  if (kind === "sun-flare") {
    if (typeof ctx.createRadialGradient === "function") {
      const g = ctx.createRadialGradient(width * 0.85, height * 0.12, 10, width * 0.85, height * 0.12, Math.max(width, height) * 0.68);
      g.addColorStop(0, `rgba(255, 224, 160, ${(alpha * 0.65).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(255, 166, 77, ${(alpha * 0.25).toFixed(3)})`);
      g.addColorStop(1, "rgba(255, 166, 77, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    return;
  }

  if (kind === "watercolor-wash") {
    if (typeof ctx.createRadialGradient === "function") {
      const clean = accent.replace("#", "");
      const r = parseInt(clean.slice(0, 2) || "d8", 16);
      const g = parseInt(clean.slice(2, 4) || "9b", 16);
      const b = parseInt(clean.slice(4, 6) || "63", 16);
      const w1 = ctx.createRadialGradient(width * 0.18, height * 0.22, 20, width * 0.18, height * 0.22, width * 0.45);
      w1.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.35).toFixed(3)})`);
      w1.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = w1;
      ctx.fillRect(0, 0, width, height);

      const w2 = ctx.createRadialGradient(width * 0.82, height * 0.8, 20, width * 0.82, height * 0.8, width * 0.45);
      w2.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.28).toFixed(3)})`);
      w2.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = w2;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    return;
  }

  const tile = getTextureTile(kind);
  if (tile && typeof ctx.createPattern === "function") {
    const pattern = ctx.createPattern(tile, "repeat");
    if (pattern) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
    }
  }
  ctx.restore();
}
