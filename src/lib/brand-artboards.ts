import {
  normalizeHex,
  type BrandKit
} from "./brand-engine";

export type BrandPatternKind =
  | "swiss-grid"
  | "diagonal-lines"
  | "dot-matrix"
  | "concentric-rings"
  | "isometric-lattice"
  | "crosshairs"
  | "wave-contours";

export type BrandPatternConfig = {
  kind: BrandPatternKind;
  foregroundHex: string;
  backgroundHex: string;
  cellSize: number;
  strokeWidth: number;
  angleDeg: number;
  opacity: number;
};

export const BRAND_PATTERN_CATALOG: Array<{
  id: BrandPatternKind;
  label: string;
  desc: string;
}> = [
  { id: "swiss-grid", label: "Swiss Grid", desc: "Modular column & row hairlines" },
  { id: "diagonal-lines", label: "Diagonal Hatch", desc: "Broadcast chevron stripes" },
  { id: "dot-matrix", label: "Dot Matrix", desc: "Precision halftone points" },
  { id: "concentric-rings", label: "Signal Rings", desc: "Broadcast & podcast arcs" },
  { id: "isometric-lattice", label: "Isometric", desc: "Architectural diamond mesh" },
  { id: "crosshairs", label: "Registration", desc: "Optical viewfinder markers" },
  { id: "wave-contours", label: "Contour Waves", desc: "Layered horizontal rhythm" }
];

export type CuratedFontPairing = {
  id: string;
  name: string;
  style: string;
  heading: string;
  body: string;
  caption: string;
  weights: string;
  sampleHeadline: string;
};

export const CURATED_FONT_PAIRINGS: CuratedFontPairing[] = [
  {
    id: "editorial-luxury",
    name: "Editorial Luxury",
    style: "Magazine & fashion",
    heading: "Playfair Display",
    body: "Inter",
    caption: "IBM Plex Mono",
    weights: "400, 500, 600, 700, 800",
    sampleHeadline: "Timeless Form."
  },
  {
    id: "high-fashion",
    name: "High Contrast Masthead",
    style: "Vogue / cinema titles",
    heading: "Bodoni Moda",
    body: "DM Sans",
    caption: "IBM Plex Mono",
    weights: "400, 500, 700, 900",
    sampleHeadline: "Modern Authority."
  },
  {
    id: "swiss-broadcast",
    name: "Swiss Broadcast",
    style: "Clean technical identity",
    heading: "Inter",
    body: "Inter",
    caption: "IBM Plex Mono",
    weights: "400, 500, 600, 700",
    sampleHeadline: "Live Precision."
  },
  {
    id: "display-impact",
    name: "Bold Display Impact",
    style: "Sports, YouTube & promos",
    heading: "Anton",
    body: "DM Sans",
    caption: "IBM Plex Mono",
    weights: "400, 500, 700",
    sampleHeadline: "OWN THE FRAME"
  },
  {
    id: "avant-garde",
    name: "Contemporary Studio",
    style: "Design agencies & music",
    heading: "Syne",
    body: "Inter",
    caption: "IBM Plex Mono",
    weights: "400, 500, 600, 700, 800",
    sampleHeadline: "Built to Move."
  },
  {
    id: "heritage-press",
    name: "Heritage Press",
    style: "Podcasts & documentaries",
    heading: "Cormorant Garamond",
    body: "Inter",
    caption: "IBM Plex Mono",
    weights: "400, 500, 600, 700",
    sampleHeadline: "Quiet Craft."
  }
];

export type BrandArtboardId =
  | "identity-sheet"
  | "book-spread"
  | "logo-blueprint"
  | "business-card"
  | "stationery"
  | "apparel"
  | "packaging"
  | "billboard"
  | "website-hero"
  | "presentation-deck"
  | "social-campaign"
  | "broadcast-thumb"
  | "podcast-cover"
  | "editorial-poster"
  | "mobile-splash";

export type BrandArtboardSpec = {
  id: BrandArtboardId;
  label: string;
  formatLabel: string;
  exportWidth: number;
  exportHeight: number;
  desc: string;
};

export const BRAND_ARTBOARD_SPECS: BrandArtboardSpec[] = [
  {
    id: "identity-sheet",
    label: "Identity Sheet",
    formatLabel: "16:9 · 1920×1080",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Swiss split editorial board with photography, ratios & display type."
  },
  {
    id: "book-spread",
    label: "Brand Book Spread",
    formatLabel: "A4×2 · 1920×1080",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "InDesign double-page editorial spread with spine crease & spec sheet."
  },
  {
    id: "logo-blueprint",
    label: "Logo Blueprint",
    formatLabel: "16:9 · 1920×1080",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Illustrator golden-ratio guides, clear-space callouts & DO / DON'T matrix."
  },
  {
    id: "business-card",
    label: "Business Card",
    formatLabel: "90×55mm · 300 DPI",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Matte/ivory/foil dual-sided print mockup with perspective & bleed ticks."
  },
  {
    id: "stationery",
    label: "Stationery Suite",
    formatLabel: "A4 + C6 · 1920×1080",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Executive letterhead, C6 envelope & brand stamp system."
  },
  {
    id: "apparel",
    label: "Merch & Apparel",
    formatLabel: "Lookbook · 1920×1080",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Heavyweight hoodie & studio tee mockup carrying approved mark."
  },
  {
    id: "packaging",
    label: "Packaging",
    formatLabel: "3D Box · 1920×1080",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Rigid matte packaging box & glass bottle label application."
  },
  {
    id: "billboard",
    label: "Outdoor Billboard",
    formatLabel: "16:6 · 1920×1080",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Architectural urban wide-format billboard with night contrast check."
  },
  {
    id: "website-hero",
    label: "Website Hero",
    formatLabel: "1440×900 · Web",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Browser-framed landing page hero, nav bar & primary CTA tokens."
  },
  {
    id: "presentation-deck",
    label: "Pitch Deck",
    formatLabel: "3-Slide · 16:9",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Cohesive Cover / Statement / Metrics slide system preview."
  },
  {
    id: "social-campaign",
    label: "Social Campaign",
    formatLabel: "4:5 · 1:1 · 9:16",
    exportWidth: 1920,
    exportHeight: 1080,
    desc: "Multi-format ad triptych proving cross-channel brand consistency."
  },
  {
    id: "broadcast-thumb",
    label: "Broadcast Frame",
    formatLabel: "16:9 · 1280×720",
    exportWidth: 1280,
    exportHeight: 720,
    desc: "On-air keyframe with studio photography, vignette & lower-third."
  },
  {
    id: "podcast-cover",
    label: "Vinyl & Cover",
    formatLabel: "1:1 · 1400×1400",
    exportWidth: 1400,
    exportHeight: 1400,
    desc: "Editorial square cover sleeve with protruding matte vinyl disc."
  },
  {
    id: "editorial-poster",
    label: "Gallery Poster",
    formatLabel: "4:5 · 1080×1350",
    exportWidth: 1080,
    exportHeight: 1350,
    desc: "Kinfolk/Vogue arched photo frame poster with Swiss typographic footer."
  },
  {
    id: "mobile-splash",
    label: "Mobile & Icon",
    formatLabel: "9:16 · 1080×1920",
    exportWidth: 1080,
    exportHeight: 1920,
    desc: "Titanium phone frame splash screen plus adaptive dark/light app icons."
  }
];

function escapeAttr(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Generates a tileable pure-SVG vector pattern suitable for direct `.svg` export,
 * inline rendering, or CSS `background-image` data URIs.
 */
export function buildBrandPatternSvg(
  config: BrandPatternConfig,
  width = 480,
  height = 320
): string {
  const fg = normalizeHex(config.foregroundHex, "#FFFFFF");
  const bg = normalizeHex(config.backgroundHex, "#0E0E0E");
  const cell = Math.max(16, Math.min(180, Math.round(config.cellSize)));
  const sw = Math.max(0.5, Math.min(8, Number(config.strokeWidth.toFixed(2))));
  const op = Math.max(0.04, Math.min(1, Number(config.opacity.toFixed(2))));
  const angle = ((Math.round(config.angleDeg) % 360) + 360) % 360;
  const patternId = `drix-pat-${config.kind}`;

  let tileContent = "";
  if (config.kind === "swiss-grid") {
    tileContent = `<path d="M ${cell} 0 L 0 0 0 ${cell}" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-opacity="${op}" />`;
  } else if (config.kind === "diagonal-lines") {
    tileContent = `<path d="M -${cell * 0.25} ${cell * 0.25} L ${cell * 0.25} -${cell * 0.25} M 0 ${cell} L ${cell} 0 M ${cell * 0.75} ${cell * 1.25} L ${cell * 1.25} ${cell * 0.75}" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-opacity="${op}" />`;
  } else if (config.kind === "dot-matrix") {
    const r = Math.max(1, sw * 1.15);
    tileContent = `<circle cx="${cell / 2}" cy="${cell / 2}" r="${r.toFixed(2)}" fill="${fg}" fill-opacity="${op}" />`;
  } else if (config.kind === "concentric-rings") {
    const c = cell / 2;
    tileContent = `<circle cx="${c}" cy="${c}" r="${(cell * 0.2).toFixed(2)}" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-opacity="${op}" /><circle cx="${c}" cy="${c}" r="${(cell * 0.42).toFixed(2)}" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-opacity="${(op * 0.72).toFixed(2)}" />`;
  } else if (config.kind === "isometric-lattice") {
    const h = cell / 2;
    tileContent = `<path d="M ${h} 0 L ${cell} ${h} L ${h} ${cell} L 0 ${h} Z" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-opacity="${op}" />`;
  } else if (config.kind === "crosshairs") {
    const c = cell / 2;
    const arm = Math.max(4, cell * 0.14);
    tileContent = `<path d="M ${c - arm} ${c} L ${c + arm} ${c} M ${c} ${c - arm} L ${c} ${c + arm}" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-opacity="${op}" />`;
  } else {
    const h = cell / 2;
    tileContent = `<path d="M 0 ${h} Q ${cell * 0.25} ${h * 0.35} ${h} ${h} T ${cell} ${h}" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-opacity="${op}" />`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <pattern id="${patternId}" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">
      ${tileContent}
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="${bg}" />
  <rect width="100%" height="100%" fill="url(#${patternId})" />
</svg>`;
}

export function patternSvgToCssDataUri(config: BrandPatternConfig): string {
  const svg = buildBrandPatternSvg(config, Math.max(64, config.cellSize * 2), Math.max(64, config.cellSize * 2));
  const encoded = encodeURIComponent(svg.replace(/\s+/g, " ").trim());
  return `url("data:image/svg+xml,${encoded}")`;
}

export function getBrandMonogram(name: string): string {
  const words = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "DX";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Builds a pure-SVG high-res brand artboard suitable for instant SVG download
 * or crisp rasterization to PNG via an offscreen Image + Canvas2D.
 */
export function buildBrandArtboardSvg(
  artboardId: BrandArtboardId,
  kit: BrandKit,
  options?: { showGrid?: boolean; showCropMarks?: boolean }
): string {
  const spec = BRAND_ARTBOARD_SPECS.find((s) => s.id === artboardId) ?? BRAND_ARTBOARD_SPECS[0];
  const W = spec.exportWidth;
  const H = spec.exportHeight;
  const i = kit.identity;
  const primary = normalizeHex(i.primaryColor, "#F4F4F4");
  const accent = normalizeHex(i.accentColor, "#ED1C2B");
  const surface = normalizeHex(i.surfaceColor, "#0E0E0E");
  const text = normalizeHex(i.textColor, "#FFFFFF");
  const headFont = escapeAttr(i.typography.heading || "Inter");
  const bodyFont = escapeAttr(i.typography.body || "Inter");
  const capFont = escapeAttr(i.typography.caption || "IBM Plex Mono");
  const headFontUpper = escapeAttr((i.typography.heading || "Inter").toUpperCase());
  const rawBrandName = kit.name || "DRIX STUDIO";
  const brandName = escapeAttr(rawBrandName);
  const brandNameUpper = escapeAttr(rawBrandName.toUpperCase());
  const title = escapeAttr(i.lowerThirdTitle || rawBrandName);
  const subtitle = escapeAttr(i.lowerThirdSubtitle || "Production Identity");
  const monogram = escapeAttr(getBrandMonogram(kit.name));
  const desc = escapeAttr((kit.description || "Engineered visual identity system.").slice(0, 96));

  let body = `<rect width="${W}" height="${H}" fill="${surface}" />`;

  if (artboardId === "identity-sheet") {
    const swatches = i.palette.slice(0, 6);
    const swW = (W - 192 - (swatches.length - 1) * 16) / Math.max(1, swatches.length);
    const swatchSvg = swatches
      .map((s, idx) => {
        const x = 96 + idx * (swW + 16);
        const hex = normalizeHex(s.hex);
        return `<rect x="${x}" y="700" width="${swW}" height="180" rx="4" fill="${hex}" stroke="rgba(255,255,255,0.16)" stroke-width="2" />
        <text x="${x}" y="916" fill="${text}" font-family="${bodyFont},sans-serif" font-size="22" font-weight="600">${escapeAttr(s.name)}</text>
        <text x="${x}" y="948" fill="${primary}" fill-opacity="0.7" font-family="${capFont},monospace" font-size="18">${hex}</text>`;
      })
      .join("");
    body += `
      <rect x="0" y="0" width="24" height="${H}" fill="${accent}" />
      <text x="96" y="128" fill="${accent}" font-family="${capFont},monospace" font-size="20" letter-spacing="5">BRAND IDENTITY SHEET · V${kit.version}</text>
      <text x="96" y="290" fill="${text}" font-family="${headFont},sans-serif" font-size="126" font-weight="700">${brandName}</text>
      <text x="96" y="364" fill="${primary}" fill-opacity="0.8" font-family="${bodyFont},sans-serif" font-size="32">${desc}</text>
      <line x1="96" y1="430" x2="${W - 96}" y2="430" stroke="${primary}" stroke-opacity="0.2" stroke-width="2" />
      <text x="96" y="510" fill="${primary}" fill-opacity="0.6" font-family="${capFont},monospace" font-size="18" letter-spacing="4">TYPOGRAPHY · ${headFontUpper} / ${bodyFont.toUpperCase()}</text>
      <text x="96" y="610" fill="${text}" font-family="${headFont},sans-serif" font-size="76" font-weight="700">Aa Bb Cc 0123456789</text>
      <rect x="${W - 316}" y="96" width="220" height="220" rx="8" fill="${accent}" />
      <text x="${W - 206}" y="232" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="92" font-weight="800">${monogram}</text>
      ${swatchSvg}`;
  } else if (artboardId === "book-spread") {
    const swatches = i.palette.slice(0, 5);
    const swHtml = swatches
      .map((s, idx) => `<rect x="${1040 + idx * 144}" y="580" width="128" height="168" fill="${normalizeHex(s.hex)}" stroke="rgba(0,0,0,0.12)" stroke-width="1.5" /><text x="${1040 + idx * 144}" y="776" fill="#18181b" font-family="${bodyFont},sans-serif" font-size="16" font-weight="600">${escapeAttr(s.name)}</text><text x="${1040 + idx * 144}" y="800" fill="#52525b" font-family="${capFont},monospace" font-size="13">${normalizeHex(s.hex)}</text>`)
      .join("");
    body += `
      <rect width="${W}" height="${H}" fill="#171719" />
      <rect x="110" y="96" width="850" height="888" fill="${surface}" />
      <rect x="960" y="96" width="850" height="888" fill="#f5f3ef" />
      <rect x="954" y="96" width="12" height="888" fill="rgba(0,0,0,0.28)" />
      <rect x="110" y="96" width="850" height="12" fill="${accent}" />
      <text x="176" y="182" fill="${accent}" font-family="${capFont},monospace" font-size="17" letter-spacing="4">02 · MANIFESTO</text>
      <text x="176" y="340" fill="${text}" font-family="${headFont},sans-serif" font-size="82" font-weight="700">${brandName}</text>
      <text x="176" y="418" fill="${primary}" fill-opacity="0.78" font-family="${bodyFont},sans-serif" font-size="26">${desc}</text>
      <text x="176" y="914" fill="${primary}" fill-opacity="0.55" font-family="${capFont},monospace" font-size="16">BRAND MANUAL · V${kit.version}</text>
      <text x="1040" y="182" fill="#52525b" font-family="${capFont},monospace" font-size="17" letter-spacing="4">03 · VISUAL SPECIFICATION</text>
      <text x="1040" y="294" fill="#111113" font-family="${headFont},sans-serif" font-size="60" font-weight="700">Aa Bb Cc 0123456789</text>
      <line x1="1040" y1="340" x2="1736" y2="340" stroke="rgba(0,0,0,0.16)" stroke-width="1.5" />
      <text x="1040" y="396" fill="#27272a" font-family="${bodyFont},sans-serif" font-size="22">Heading: ${headFont} · Body: ${bodyFont}</text>
      <text x="1040" y="432" fill="#52525b" font-family="${capFont},monospace" font-size="16">Caption: ${capFont} · Weights: ${escapeAttr(i.typography.weights)}</text>
      ${swHtml}
      <text x="1736" y="914" text-anchor="end" fill="#52525b" font-family="${capFont},monospace" font-size="16">PAGE 03</text>`;
  } else if (artboardId === "logo-blueprint") {
    const cx = W / 2;
    const cy = H / 2 - 40;
    const boxW = 460;
    const boxH = 260;
    const clear = 84;
    body += `
      <rect x="0" y="0" width="${W}" height="${H}" fill="#09090b" />
      <text x="96" y="108" fill="${accent}" font-family="${capFont},monospace" font-size="20" letter-spacing="5">LOGO CONSTRUCTION &amp; CLEAR-SPACE BLUEPRINT</text>
      <line x1="0" y1="${cy}" x2="${W}" y2="${cy}" stroke="rgba(255,255,255,0.08)" stroke-width="2" stroke-dasharray="10 10" />
      <line x1="${cx}" y1="140" x2="${cx}" y2="${H - 220}" stroke="rgba(255,255,255,0.08)" stroke-width="2" stroke-dasharray="10 10" />
      <rect x="${cx - boxW / 2 - clear}" y="${cy - boxH / 2 - clear}" width="${boxW + clear * 2}" height="${boxH + clear * 2}" fill="none" stroke="${accent}" stroke-width="2.5" stroke-dasharray="12 8" />
      <rect x="${cx - boxW / 2}" y="${cy - boxH / 2}" width="${boxW}" height="${boxH}" fill="${surface}" stroke="rgba(255,255,255,0.45)" stroke-width="2" />
      <text x="${cx}" y="${cy + 34}" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="112" font-weight="800" letter-spacing="-2">${monogram}</text>
      <text x="${cx}" y="${cy + boxH / 2 - 24}" text-anchor="middle" fill="${primary}" fill-opacity="0.7" font-family="${capFont},monospace" font-size="18" letter-spacing="6">${brandNameUpper}</text>
      <text x="${cx}" y="${cy - boxH / 2 - clear - 20}" text-anchor="middle" fill="${accent}" font-family="${capFont},monospace" font-size="18">MIN CLEAR SPACE · ${i.clearSpaceRatio ?? 1}X</text>
      <text x="96" y="${H - 96}" fill="${text}" font-family="${capFont},monospace" font-size="20">MIN PRINT / DIGITAL WIDTH: ${i.minLogoWidthPx ?? 120}PX</text>
      <text x="${W - 96}" y="${H - 96}" text-anchor="end" fill="${primary}" fill-opacity="0.6" font-family="${capFont},monospace" font-size="18">NEVER STRETCH · NEVER LOW CONTRAST · NEVER TILT</text>`;
  } else if (artboardId === "business-card") {
    body += `
      <rect width="${W}" height="${H}" fill="#141416" />
      <text x="96" y="102" fill="#a3a3a3" font-family="${capFont},monospace" font-size="20" letter-spacing="4">PRINT COLLATERAL · BUSINESS CARD (90 × 55 MM)</text>
      <g transform="translate(150,240)">
        <rect width="760" height="464" rx="10" fill="${surface}" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
        <rect width="16" height="464" fill="${accent}" />
        <text x="58" y="210" fill="${text}" font-family="${headFont},sans-serif" font-size="72" font-weight="800">${monogram}</text>
        <text x="58" y="264" fill="${primary}" fill-opacity="0.78" font-family="${capFont},monospace" font-size="18" letter-spacing="6">${brandNameUpper}</text>
        <text x="58" y="410" fill="${primary}" fill-opacity="0.55" font-family="${capFont},monospace" font-size="15">FRONT · 300 DPI BLEED</text>
      </g>
      <g transform="translate(1010,330)">
        <rect width="760" height="464" rx="10" fill="${primary}" stroke="rgba(0,0,0,0.2)" stroke-width="2" />
        <rect y="0" width="760" height="12" fill="${accent}" />
        <text x="56" y="132" fill="${surface}" font-family="${headFont},sans-serif" font-size="44" font-weight="700">${title}</text>
        <text x="56" y="176" fill="${surface}" fill-opacity="0.7" font-family="${bodyFont},sans-serif" font-size="22">${subtitle}</text>
        <line x1="56" y1="260" x2="704" y2="260" stroke="${surface}" stroke-opacity="0.18" stroke-width="2" />
        <text x="56" y="330" fill="${surface}" font-family="${capFont},monospace" font-size="18">studio@drix.media</text>
        <text x="56" y="366" fill="${surface}" fill-opacity="0.75" font-family="${capFont},monospace" font-size="18">+1 (000) 000-0000</text>
        <text x="56" y="412" fill="${accent}" font-family="${capFont},monospace" font-size="15" letter-spacing="3">${brandNameUpper}</text>
      </g>`;
  } else if (artboardId === "stationery") {
    body += `
      <rect width="${W}" height="${H}" fill="#141416" />
      <text x="96" y="88" fill="#a3a3a3" font-family="${capFont},monospace" font-size="18" letter-spacing="4">STATIONERY SUITE · A4 LETTERHEAD &amp; C6 ENVELOPE</text>
      <rect x="180" y="130" width="600" height="848" fill="#f7f5f0" />
      <rect x="180" y="130" width="600" height="14" fill="${accent}" />
      <text x="232" y="216" fill="${surface}" font-family="${headFont},sans-serif" font-size="38" font-weight="800">${brandName}</text>
      <text x="232" y="252" fill="#52525b" font-family="${capFont},monospace" font-size="13">OFFICIAL CORRESPONDENCE</text>
      <rect x="232" y="340" width="496" height="10" fill="#d4d4d8" />
      <rect x="232" y="368" width="440" height="10" fill="#e4e4e7" />
      <rect x="232" y="396" width="480" height="10" fill="#e4e4e7" />
      <rect x="232" y="424" width="380" height="10" fill="#e4e4e7" />
      <text x="232" y="920" fill="#71717a" font-family="${capFont},monospace" font-size="12">studio@${escapeAttr(brandName.toLowerCase().replace(/[^a-z0-9]+/g, ""))}.media</text>
      <rect x="920" y="420" width="760" height="440" fill="${surface}" stroke="rgba(255,255,255,0.18)" stroke-width="2" />
      <polygon points="920,420 1300,660 1680,420" fill="none" stroke="${accent}" stroke-width="3" />
      <text x="976" y="794" fill="${text}" font-family="${headFont},sans-serif" font-size="32" font-weight="700">${brandName}</text>`;
  } else if (artboardId === "apparel") {
    body += `
      <rect width="${W}" height="${H}" fill="#121214" />
      <text x="96" y="96" fill="#a3a3a3" font-family="${capFont},monospace" font-size="18" letter-spacing="4">BRAND WORLD · APPAREL &amp; MERCHANDISE</text>
      <path d="M 330 250 L 470 210 L 580 210 L 720 250 L 820 450 L 720 500 L 660 390 L 660 880 L 390 880 L 390 390 L 330 500 L 230 450 Z" fill="${surface}" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
      <text x="525" y="460" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="76" font-weight="800">${monogram}</text>
      <text x="525" y="516" text-anchor="middle" fill="${accent}" font-family="${capFont},monospace" font-size="18" letter-spacing="6">${brandNameUpper}</text>
      <path d="M 1110 280 L 1220 245 L 1320 245 L 1430 280 L 1520 430 L 1435 470 L 1390 390 L 1390 840 L 1150 840 L 1150 390 L 1105 470 L 1020 430 Z" fill="${primary}" stroke="rgba(0,0,0,0.2)" stroke-width="2" />
      <rect x="1220" y="400" width="100" height="100" rx="4" fill="${accent}" />
      <text x="1270" y="464" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="40" font-weight="800">${monogram}</text>`;
  } else if (artboardId === "packaging") {
    body += `
      <rect width="${W}" height="${H}" fill="#141416" />
      <text x="96" y="96" fill="#a3a3a3" font-family="${capFont},monospace" font-size="18" letter-spacing="4">BRAND WORLD · PACKAGING &amp; PRODUCT LABEL</text>
      <polygon points="340,340 760,260 1020,340 600,420" fill="${primary}" fill-opacity="0.92" />
      <polygon points="340,340 600,420 600,860 340,780" fill="${surface}" stroke="rgba(255,255,255,0.18)" stroke-width="2" />
      <polygon points="600,420 1020,340 1020,780 600,860" fill="${accent}" />
      <text x="810" y="610" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="96" font-weight="800">${monogram}</text>
      <text x="810" y="676" text-anchor="middle" fill="${text}" fill-opacity="0.88" font-family="${capFont},monospace" font-size="22" letter-spacing="4">${brandNameUpper}</text>
      <rect x="1280" y="290" width="230" height="540" rx="34" fill="#18181b" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
      <rect x="1340" y="210" width="110" height="86" rx="8" fill="#09090b" />
      <rect x="1280" y="450" width="230" height="240" fill="#f5f3ef" />
      <text x="1395" y="556" text-anchor="middle" fill="#111113" font-family="${headFont},sans-serif" font-size="42" font-weight="800">${monogram}</text>
      <text x="1395" y="604" text-anchor="middle" fill="${accent}" font-family="${capFont},monospace" font-size="14" letter-spacing="3">${brandNameUpper}</text>`;
  } else if (artboardId === "billboard") {
    body += `
      <rect width="${W}" height="${H}" fill="#0a0a0c" />
      <rect x="860" y="760" width="200" height="320" fill="#18181b" />
      <rect x="160" y="180" width="1600" height="580" fill="${surface}" stroke="rgba(255,255,255,0.3)" stroke-width="4" />
      <rect x="160" y="180" width="26" height="580" fill="${accent}" />
      <text x="260" y="420" fill="${text}" font-family="${headFont},sans-serif" font-size="120" font-weight="800">${title}</text>
      <text x="260" y="510" fill="${primary}" fill-opacity="0.82" font-family="${bodyFont},sans-serif" font-size="38">${subtitle}</text>
      <rect x="1470" y="340" width="210" height="210" rx="8" fill="${accent}" />
      <text x="1575" y="472" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="84" font-weight="800">${monogram}</text>
      <text x="260" y="694" fill="${accent}" font-family="${capFont},monospace" font-size="22" letter-spacing="6">${brandNameUpper}</text>`;
  } else if (artboardId === "website-hero") {
    body += `
      <rect width="${W}" height="${H}" fill="#141416" />
      <rect x="140" y="100" width="1640" height="880" rx="12" fill="${surface}" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
      <rect x="140" y="100" width="1640" height="52" rx="12" fill="#1b1b1e" />
      <text x="220" y="236" fill="${text}" font-family="${headFont},sans-serif" font-size="28" font-weight="800">${brandName}</text>
      <text x="220" y="480" fill="${text}" font-family="${headFont},sans-serif" font-size="96" font-weight="800">${title}</text>
      <text x="220" y="560" fill="${primary}" fill-opacity="0.78" font-family="${bodyFont},sans-serif" font-size="30">${subtitle}</text>
      <rect x="220" y="628" width="260" height="68" rx="6" fill="${accent}" />
      <text x="350" y="672" text-anchor="middle" fill="${text}" font-family="${bodyFont},sans-serif" font-size="24" font-weight="700">Explore System</text>
      <rect x="1160" y="290" width="540" height="540" rx="8" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="2" />
      <text x="1430" y="596" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="140" font-weight="800">${monogram}</text>`;
  } else if (artboardId === "presentation-deck") {
    body += `
      <rect width="${W}" height="${H}" fill="#121214" />
      <text x="96" y="96" fill="#a3a3a3" font-family="${capFont},monospace" font-size="18" letter-spacing="4">PITCH &amp; KEYNOTE SYSTEM · 3-SLIDE SPREAD</text>
      <rect x="96" y="180" width="544" height="306" fill="${surface}" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
      <rect x="96" y="180" width="12" height="306" fill="${accent}" />
      <text x="136" y="320" fill="${text}" font-family="${headFont},sans-serif" font-size="42" font-weight="800">${brandName}</text>
      <text x="136" y="364" fill="${primary}" fill-opacity="0.75" font-family="${capFont},monospace" font-size="14">01 · COVER SLIDE</text>
      <rect x="688" y="320" width="544" height="306" fill="${accent}" />
      <text x="728" y="458" fill="${text}" font-family="${headFont},sans-serif" font-size="40" font-weight="800">${title}</text>
      <text x="728" y="504" fill="${text}" fill-opacity="0.88" font-family="${capFont},monospace" font-size="14">02 · KEY STATEMENT</text>
      <rect x="1280" y="460" width="544" height="306" fill="#f5f3ef" />
      <text x="1320" y="560" fill="#111113" font-family="${headFont},sans-serif" font-size="64" font-weight="800">98%</text>
      <text x="1320" y="608" fill="#52525b" font-family="${bodyFont},sans-serif" font-size="18">Brand consistency across outputs</text>
      <text x="1320" y="660" fill="${accent}" font-family="${capFont},monospace" font-size="14">03 · METRICS</text>`;
  } else if (artboardId === "social-campaign") {
    body += `
      <rect width="${W}" height="${H}" fill="#121214" />
      <text x="96" y="96" fill="#a3a3a3" font-family="${capFont},monospace" font-size="18" letter-spacing="4">${brandNameUpper} · MULTI-FORMAT SOCIAL CAMPAIGN TRIPTYCH</text>
      <rect x="120" y="200" width="480" height="600" fill="${surface}" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
      <rect x="120" y="200" width="480" height="12" fill="${accent}" />
      <text x="164" y="460" fill="${text}" font-family="${headFont},sans-serif" font-size="54" font-weight="800">${title}</text>
      <text x="164" y="748" fill="${accent}" font-family="${capFont},monospace" font-size="16">4:5 FEED</text>
      <rect x="680" y="260" width="480" height="480" fill="${accent}" />
      <text x="920" y="534" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="120" font-weight="800">${monogram}</text>
      <text x="720" y="704" fill="${text}" fill-opacity="0.9" font-family="${capFont},monospace" font-size="16">1:1 SQUARE</text>
      <rect x="1240" y="160" width="400" height="712" fill="${primary}" />
      <text x="1280" y="440" fill="${surface}" font-family="${headFont},sans-serif" font-size="48" font-weight="800">${title}</text>
      <text x="1280" y="500" fill="${surface}" fill-opacity="0.72" font-family="${bodyFont},sans-serif" font-size="22">${subtitle}</text>
      <text x="1280" y="820" fill="${accent}" font-family="${capFont},monospace" font-size="16">9:16 STORY</text>`;
  } else if (artboardId === "broadcast-thumb") {
    body += `
      <rect x="0" y="0" width="18" height="${H}" fill="${accent}" />
      <rect x="76" y="72" width="150" height="42" rx="4" fill="${accent}" />
      <text x="151" y="100" text-anchor="middle" fill="${text}" font-family="${capFont},monospace" font-size="20" font-weight="700" letter-spacing="3">EP. 01</text>
      <text x="76" y="340" fill="${text}" font-family="${headFont},sans-serif" font-size="94" font-weight="800">${title}</text>
      <text x="76" y="420" fill="${primary}" fill-opacity="0.82" font-family="${bodyFont},sans-serif" font-size="36">${subtitle}</text>
      <line x1="76" y1="484" x2="680" y2="484" stroke="${accent}" stroke-width="6" />
      <text x="76" y="646" fill="${primary}" fill-opacity="0.7" font-family="${capFont},monospace" font-size="22" letter-spacing="5">${brandNameUpper}</text>
      <rect x="${W - 236}" y="${H - 236}" width="160" height="160" rx="12" fill="rgba(255,255,255,0.06)" stroke="${primary}" stroke-opacity="0.25" stroke-width="2" />
      <text x="${W - 156}" y="${H - 134}" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="64" font-weight="800">${monogram}</text>`;
  } else if (artboardId === "podcast-cover") {
    const cx = W / 2;
    const cy = H / 2;
    body += `
      <circle cx="${cx}" cy="${cy}" r="560" fill="none" stroke="${primary}" stroke-opacity="0.1" stroke-width="2" />
      <circle cx="${cx}" cy="${cy}" r="420" fill="none" stroke="${primary}" stroke-opacity="0.14" stroke-width="2" />
      <circle cx="${cx}" cy="${cy}" r="280" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-width="3" />
      <text x="108" y="156" fill="${accent}" font-family="${capFont},monospace" font-size="30" letter-spacing="6">PODCAST SERIES</text>
      <text x="108" y="1090" fill="${text}" font-family="${headFont},sans-serif" font-size="112" font-weight="800">${title}</text>
      <text x="108" y="1166" fill="${primary}" fill-opacity="0.82" font-family="${bodyFont},sans-serif" font-size="40">${subtitle}</text>
      <text x="108" y="1286" fill="${primary}" fill-opacity="0.6" font-family="${capFont},monospace" font-size="28" letter-spacing="5">${brandNameUpper}</text>`;
  } else if (artboardId === "editorial-poster") {
    body += `
      <rect x="0" y="0" width="${W}" height="32" fill="${accent}" />
      <text x="84" y="132" fill="${accent}" font-family="${capFont},monospace" font-size="24" letter-spacing="6">${brandNameUpper}</text>
      <text x="84" y="420" fill="${text}" font-family="${headFont},sans-serif" font-size="118" font-weight="800">${title}</text>
      <line x1="84" y1="504" x2="${W - 84}" y2="504" stroke="${primary}" stroke-opacity="0.25" stroke-width="2" />
      <text x="84" y="590" fill="${primary}" fill-opacity="0.86" font-family="${bodyFont},sans-serif" font-size="40">${subtitle}</text>
      <rect x="84" y="760" width="${W - 168}" height="340" rx="4" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="2" />
      <text x="${W / 2}" y="975" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="172" font-weight="800">${monogram}</text>
      <text x="84" y="${H - 96}" fill="${primary}" fill-opacity="0.68" font-family="${capFont},monospace" font-size="24">EDITION V${kit.version} · ${new Date().getFullYear()}</text>
      <text x="${W - 84}" y="${H - 96}" text-anchor="end" fill="${accent}" font-family="${capFont},monospace" font-size="24">DRIX BRAND</text>`;
  } else {
    body += `
      <rect x="${W / 2 - 140}" y="660" width="280" height="280" rx="64" fill="${accent}" />
      <text x="${W / 2}" y="838" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="120" font-weight="800">${monogram}</text>
      <text x="${W / 2}" y="1060" text-anchor="middle" fill="${text}" font-family="${headFont},sans-serif" font-size="76" font-weight="700">${brandName}</text>
      <text x="${W / 2}" y="1136" text-anchor="middle" fill="${primary}" fill-opacity="0.72" font-family="${bodyFont},sans-serif" font-size="36">${subtitle}</text>
      <rect x="140" y="1620" width="${W - 280}" height="108" rx="14" fill="${accent}" />
      <text x="${W / 2}" y="1688" text-anchor="middle" fill="${text}" font-family="${bodyFont},sans-serif" font-size="36" font-weight="700">Get Started</text>`;
  }

  if (options?.showGrid) {
    const cols = 12;
    const step = W / cols;
    let lines = "";
    for (let c = 1; c < cols; c++) {
      lines += `<line x1="${(c * step).toFixed(1)}" y1="0" x2="${(c * step).toFixed(1)}" y2="${H}" stroke="rgba(237,28,43,0.18)" stroke-width="1" />`;
    }
    body += lines;
  }

  if (options?.showCropMarks) {
    const m = 40;
    const l = 28;
    body += `<g stroke="rgba(255,255,255,0.45)" stroke-width="2" fill="none">
      <path d="M ${m} ${m - l} V ${m} H ${m - l}" />
      <path d="M ${W - m} ${m - l} V ${m} H ${W - m + l}" />
      <path d="M ${m} ${H - m + l} V ${H - m} H ${m - l}" />
      <path d="M ${W - m} ${H - m + l} V ${H - m} H ${W - m + l}" />
    </g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
}
