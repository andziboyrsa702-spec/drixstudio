/**
 * DRIX STUDIO — Topic-Aware Presentation Visual & Data Enricher
 *
 * Upgrades all 102 presentation decks (1,020 slides) with rich, topic-matched:
 *  - Crisp flat geometric SVG illustrations (auto-tinted to each slide's palette & contrast)
 *  - Real data visualizations (column + trend line charts, donut radial gauges,
 *    multi-series sparkline area graphs, horizontal progress meters, radar rings)
 *  - Structured KPI stat strips, legend callouts, analytical takeaway panels, and editorial chrome
 *
 * STRICT INVARIANT:
 *  - Slides 1 & 2 of Decks 01–22 are NEVER modified (verbatim preservation contract).
 *  - Deterministic per (deck.code, slideIndex) — zero randomness, zero duplicate output.
 *  - Safe luminance contrast calculation guarantees legible dark/light ink on every slide.
 */

import type { PresentationDeck10, PresentationDeckSlide } from "./presentation-decks-220.ts";

export type TopicFamily =
  | "weather"
  | "sports"
  | "education"
  | "business"
  | "tech"
  | "media"
  | "hospitality"
  | "healthcare"
  | "industrial"
  | "luxury"
  | "legal"
  | "civic";

type DomainCopyPack = {
  label: string;
  barLabels: [string, string, string, string];
  kpis: [string, string, string];
  kpiLabels: [string, string, string];
  lineTitle: string;
  donutLabel: string;
  bullets: [string, string, string];
  source: string;
};

const DOMAIN_PACKS: Record<TopicFamily, DomainCopyPack> = {
  weather: {
    label: "METEOROLOGY DESK",
    barLabels: ["06h", "12h", "18h", "24h"],
    kpis: ["998 hPa", "62 km/h", "78% RH"],
    kpiLabels: ["Sea-Level Pressure", "Peak Gust Speed", "Humidity Index"],
    lineTitle: "BAROMETRIC & THERMAL TREND (24H)",
    donutLabel: "PRECIP. PROB.",
    bullets: [
      "Coastal pressure trough deepens overnight before clearing east",
      "High-resolution radar refreshed every 10 minutes across stations",
      "Regional advisories synced to emergency & marine broadcast channels"
    ],
    source: "SOURCE: REGIONAL WEATHER SERVICE · MODEL RUN 12Z"
  },
  sports: {
    label: "MATCHDAY ANALYTICS",
    barLabels: ["Q1", "Q2", "Q3", "Q4"],
    kpis: ["+18.4%", "92.1%", "14.8k"],
    kpiLabels: ["Pace Differential", "Execution Rate", "Live Attendance"],
    lineTitle: "MOMENTUM & SCORING INDEX",
    donutLabel: "WIN PROB.",
    bullets: [
      "High-intensity press created decisive turnover margin inside half",
      "Set-piece efficiency ranked top-quartile across current tournament",
      "Live broadcast lower-thirds synced to official stadium telemetry"
    ],
    source: "SOURCE: OFFICIAL COMPETITION TELEMETRY & OPTA FEED"
  },
  education: {
    label: "ACADEMIC REPORT",
    barLabels: ["T1", "T2", "T3", "T4"],
    kpis: ["96.2%", "78.4%", "1 : 22"],
    kpiLabels: ["Attendance Rate", "Cohort Mean Score", "Educator Ratio"],
    lineTitle: "TERM-OVER-TERM MASTERY PROGRESSION",
    donutLabel: "PASS TARGET",
    bullets: [
      "Structured reading & maths clinics lifted lower-band learners steadily",
      "Attendance & textbook recovery tracked weekly by grade heads",
      "Term report verified for SGB, parents & district quality office"
    ],
    source: "SOURCE: ACADEMIC ASSESSMENT LEDGER · MODERATED TERM DATA"
  },
  business: {
    label: "EXECUTIVE BRIEFING",
    barLabels: ["Q1", "Q2", "Q3", "Q4"],
    kpis: ["+24.6%", "19.8%", "1.4×"],
    kpiLabels: ["YoY Growth", "EBITDA Margin", "Cash Coverage"],
    lineTitle: "OPERATING PERFORMANCE TRAJECTORY",
    donutLabel: "PLAN ATTAIN.",
    bullets: [
      "Disciplined cost mix protected operating margin through expansion",
      "Priority initiatives assigned explicit owners and Friday checkpoints",
      "Board pack figures reconciled against audited management accounts"
    ],
    source: "SOURCE: MANAGEMENT ACCOUNTS & EXECUTIVE STEERING DECK"
  },
  tech: {
    label: "SYSTEMS & TELEMETRY",
    barLabels: ["W1", "W2", "W3", "W4"],
    kpis: ["99.96%", "38 ms", "0.02%"],
    kpiLabels: ["Core Uptime", "P95 Latency", "Error Rate"],
    lineTitle: "THROUGHPUT & LATENCY PROFILE",
    donutLabel: "SLA HEALTH",
    bullets: [
      "Horizontal edge workers absorb peak traffic with zero cold drops",
      "Automated canary checks halt regressions before general release",
      "Live traces, logs & alerting correlated under unified dashboard"
    ],
    source: "SOURCE: PRODUCTION OBSERVABILITY & SRE METRICS"
  },
  media: {
    label: "AUDIENCE & CREATIVE",
    barLabels: ["WK1", "WK2", "WK3", "WK4"],
    kpis: ["1.8M", "68%", "4.2×"],
    kpiLabels: ["Total Plays", "Avg Completion", "Share Lift"],
    lineTitle: "AUDIENCE RETENTION & STREAM CURVE",
    donutLabel: "ORGANIC REACH",
    bullets: [
      "Hook pacing inside the first 8 seconds drove strong retention lift",
      "Cross-platform cuts adapt flagship story cleanly to vertical feeds",
      "Consistent typographic grid builds unmistakable show recognition"
    ],
    source: "SOURCE: PLATFORM ANALYTICS & BROADCAST REACH REPORT"
  },
  hospitality: {
    label: "GUEST EXPERIENCE",
    barLabels: ["Q1", "Q2", "Q3", "Q4"],
    kpis: ["84%", "4.9 ★", "62%"],
    kpiLabels: ["Avg Occupancy", "Guest Rating", "Direct Booking"],
    lineTitle: "SEASONAL DEMAND & REVPAR INDEX",
    donutLabel: "REPEAT GUEST",
    bullets: [
      "Local seasonal sourcing preserves craft quality & strong margin",
      "Direct digital bookings reduce third-party commission drag",
      "Thoughtful architectural rhythm encourages unhurried stays"
    ],
    source: "SOURCE: PROPERTY MANAGEMENT & GUEST FEEDBACK LOG"
  },
  healthcare: {
    label: "CLINICAL QUALITY",
    barLabels: ["Q1", "Q2", "Q3", "Q4"],
    kpis: ["12 min", "+82 NPS", "99.1%"],
    kpiLabels: ["Median Wait Time", "Patient Trust", "On-Time Results"],
    lineTitle: "PATIENT ACCESS & OUTCOME INDEX",
    donutLabel: "SLA COMPLIANCE",
    bullets: [
      "Calm triage workflow cuts waiting room anxiety for families",
      "In-house rapid diagnostics return verified results same visit",
      "Digital health records keep follow-up care seamless across teams"
    ],
    source: "SOURCE: CLINICAL AUDIT & PATIENT EXPERIENCE SURVEY"
  },
  industrial: {
    label: "OPERATIONS & ASSETS",
    barLabels: ["Q1", "Q2", "Q3", "Q4"],
    kpis: ["98.4%", "−28%", "0.08"],
    kpiLabels: ["Asset Uptime", "Unit Intensity", "Safety LTIFR"],
    lineTitle: "THROUGHPUT & EFFICIENCY BENCHMARK",
    donutLabel: "CAPACITY USE",
    bullets: [
      "Preventive maintenance schedule sustains high plant availability",
      "On-site solar & recovery loops lower operating energy intensity",
      "Zero-harm field protocols audited monthly across active sites"
    ],
    source: "SOURCE: OPERATIONS CONTROL ROOM & SAFETY AUDIT"
  },
  luxury: {
    label: "CURATED EDITION",
    barLabels: ["ED1", "ED2", "ED3", "ED4"],
    kpis: ["250", "94%", "2.6×"],
    kpiLabels: ["Edition Run", "Sell-Through", "Margin Index"],
    lineTitle: "COLLECTOR & ATELIER DEMAND",
    donutLabel: "PROVENANCE",
    bullets: [
      "Numbered small-batch production protects enduring brand equity",
      "Archival raw materials sourced transparently from regional mills",
      "Private client viewing drives high conversion and repeat loyalty"
    ],
    source: "SOURCE: ATELIER ARCHIVE & SHOWROOM LEDGER"
  },
  legal: {
    label: "COUNSEL & GOVERNANCE",
    barLabels: ["PH1", "PH2", "PH3", "PH4"],
    kpis: ["74%", "100%", "14 d"],
    kpiLabels: ["Merits Rating", "Compliance", "Filing Window"],
    lineTitle: "RISK EXPOSURE & PHASED BUDGET",
    donutLabel: "CONTROL SCORE",
    bullets: [
      "Documentary evidence anchored directly to signed contract clauses",
      "Parallel settlement posture preserves commercial optionality",
      "Phased fee cap reviewed at each formal procedural milestone"
    ],
    source: "SOURCE: CHAMBERS CASE FILE · PRIVILEGED SUMMARY"
  },
  civic: {
    label: "IMPACT & STRATEGY",
    barLabels: ["2024", "2025", "2026", "2027"],
    kpis: ["+41%", "88%", "12 Hubs"],
    kpiLabels: ["Annual Reach", "Goal Progress", "Active Sites"],
    lineTitle: "MULTI-YEAR IMPACT MOMENTUM",
    donutLabel: "DELIVERY RATE",
    bullets: [
      "Community-led execution ensures programs stay relevant year round",
      "Transparent public reporting tracks every rand from pledge to impact",
      "Repeatable operating playbook ready to scale into new regions"
    ],
    source: "SOURCE: ANNUAL IMPACT REPORT & INDEPENDENT AUDIT"
  }
};

export function classifyDeckTopic(deck: PresentationDeck10): TopicFamily {
  const hay = `${deck.name} ${deck.id} ${deck.fullLabel}`.toLowerCase();
  if (/storm|radar|weather|coastal|tide|climate/.test(hay)) return "weather";
  if (/rugby|cricket|track|athletic|fight|boxing|court|hoops|basketball|tennis|cycl|golf|racing|motorsport|pitch|sports|football/.test(hay)) return "sports";
  if (/school|term report|matric|university|faculty|stem|science fair|early learning|tvet|trade|library|literacy|debate|arts week|education|alumni|edtech|academy/.test(hay)) return "education";
  if (/board|sales|town hall|agm|shareholder|product strategy|post-mortem|onboarding|procurement|crisis|m&a|integration|cobalt|venture|insurance|actuarial|real estate/.test(hay)) return "business";
  if (/neon|terminal|lavender|gaming|telecom|fiber|observatory|space|periodic|chat|liquid glass/.test(hay)) return "tech";
  if (/cinema|film|vinyl|jazz|radio|rave|polaroid|sticker|magazine|newspaper|ink|acid/.test(hay)) return "media";
  if (/bistro|culinary|coffee|roaster|terracotta|safari|tourism|mountain|boarding|nordic/.test(hay)) return "hospitality";
  if (/pediatric|clinic|dental|vet/.test(hay)) return "healthcare";
  if (/aero|meridian|maritime|cargo|mining|mineral|rail|transit|energy|grid|agri|municipal|budget|brutalist|architect|blueprint|concrete|subway/.test(hay)) return "industrial";
  if (/gala|marble|fashion|lookbook|rose|museum|heritage|quiet minimal|gallery|emerald|botanical|apothecary/.test(hay)) return "luxury";
  if (/legal|chambers/.test(hay)) return "legal";
  return "civic";
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || "").trim().replace(/^#/, "");
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 20,
      parseInt(clean[1] + clean[1], 16) || 20,
      parseInt(clean[2] + clean[2], 16) || 30
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 20,
      parseInt(clean.slice(2, 4), 16) || 20,
      parseInt(clean.slice(4, 6), 16) || 30
    ];
  }
  return [20, 20, 30];
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function parseRootBgHex(html: string, fallback: string): string {
  const m = html.match(/<div\s+class="s"[^>]*style="[^"]*background\s*:\s*(#[0-9a-fA-F]{3,8})/i);
  if (m?.[1]) return m[1];
  return fallback;
}

function isDarkBg(bgHex: string): boolean {
  return getRelativeLuminance(bgHex) < 0.42;
}

function pickSeed(code: string, slideIdx: number): number {
  const n = Number(code) || 17;
  return (n * 31 + (slideIdx + 1) * 17) % 997;
}

function pickBarHeights(seed: number): [number, number, number, number] {
  const a = 28 + (seed % 26);
  const b = 42 + ((seed * 3) % 28);
  const c = 56 + ((seed * 7) % 26);
  const d = 72 + ((seed * 11) % 22);
  return [a, b, c, d];
}

function sanitizeAccent(accent: string, bgHex: string): string {
  const accLum = getRelativeLuminance(accent);
  const bgLum = getRelativeLuminance(bgHex);
  if (Math.abs(accLum - bgLum) < 0.16) {
    return bgLum < 0.42 ? "#f5c542" : "#111827";
  }
  return accent;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Generates a crisp flat geometric vector illustration tailored to the deck's topic.
 * Pure solid strokes & fills — zero gradients or blurs — auto-contrasted to the slide background.
 */
function buildTopicIllustrationSvg(
  topic: TopicFamily,
  accent: string,
  ink: string,
  muted: string,
  leftPct: number,
  topPct: number,
  widthPct: number,
  heightPct: number
): string {
  let shapes = "";
  switch (topic) {
    case "weather":
      shapes = `<circle cx="118" cy="56" r="24" fill="${accent}"/><path d="M52 108h82a20 20 0 0 0 2-40 28 28 0 0 0-53-10 22 22 0 0 0-31 50Z" fill="${ink}" opacity="0.92"/><line x1="68" y1="122" x2="60" y2="146" stroke="${accent}" stroke-width="5" stroke-linecap="round"/><line x1="94" y1="122" x2="86" y2="146" stroke="${ink}" stroke-width="5" stroke-linecap="round" opacity="0.55"/><line x1="120" y1="122" x2="112" y2="146" stroke="${accent}" stroke-width="5" stroke-linecap="round"/><path d="M24 156c24-10 48 10 72 0s48 10 80 0" fill="none" stroke="${muted}" stroke-width="3"/>`;
      break;
    case "sports":
      shapes = `<rect x="20" y="28" width="160" height="104" rx="6" fill="none" stroke="${ink}" stroke-width="4" opacity="0.85"/><line x1="100" y1="28" x2="100" y2="132" stroke="${ink}" stroke-width="3" opacity="0.65"/><circle cx="100" cy="80" r="22" fill="none" stroke="${accent}" stroke-width="5"/><rect x="20" y="56" width="24" height="48" fill="none" stroke="${ink}" stroke-width="3" opacity="0.65"/><rect x="156" y="56" width="24" height="48" fill="none" stroke="${ink}" stroke-width="3" opacity="0.65"/><circle cx="100" cy="80" r="6" fill="${accent}"/><path d="M28 150h144" stroke="${muted}" stroke-width="2" stroke-dasharray="6 6"/>`;
      break;
    case "education":
      shapes = `<polygon points="100,26 174,60 100,94 26,60" fill="${accent}"/><path d="M52 74v34c0 12 22 22 48 22s48-10 48-22V74l-48 22-48-22Z" fill="${ink}" opacity="0.9"/><line x1="166" y1="64" x2="166" y2="116" stroke="${ink}" stroke-width="4"/><circle cx="166" cy="122" r="7" fill="${accent}"/><rect x="44" y="142" width="112" height="8" rx="4" fill="${muted}"/>`;
      break;
    case "business":
      shapes = `<rect x="26" y="96" width="24" height="48" fill="${muted}"/><rect x="64" y="72" width="24" height="72" fill="${ink}" opacity="0.72"/><rect x="102" y="50" width="24" height="94" fill="${ink}"/><rect x="140" y="28" width="24" height="116" fill="${accent}"/><polyline points="38,84 76,60 114,40 152,18" fill="none" stroke="${accent}" stroke-width="4" stroke-linejoin="round"/><circle cx="38" cy="84" r="5" fill="${ink}"/><circle cx="152" cy="18" r="6" fill="${ink}"/>`;
      break;
    case "tech":
      shapes = `<circle cx="100" cy="80" r="54" fill="none" stroke="${muted}" stroke-width="2" stroke-dasharray="6 5"/><circle cx="100" cy="80" r="34" fill="none" stroke="${accent}" stroke-width="4"/><circle cx="100" cy="80" r="14" fill="${accent}"/><line x1="100" y1="14" x2="100" y2="46" stroke="${ink}" stroke-width="3"/><line x1="100" y1="114" x2="100" y2="146" stroke="${ink}" stroke-width="3"/><line x1="34" y1="80" x2="66" y2="80" stroke="${ink}" stroke-width="3"/><line x1="134" y1="80" x2="166" y2="80" stroke="${ink}" stroke-width="3"/><circle cx="100" cy="14" r="5" fill="${ink}"/><circle cx="166" cy="80" r="5" fill="${accent}"/>`;
      break;
    case "media":
      shapes = `<circle cx="76" cy="80" r="52" fill="${ink}"/><circle cx="76" cy="80" r="36" fill="none" stroke="${muted}" stroke-width="2"/><circle cx="76" cy="80" r="19" fill="${accent}"/><circle cx="76" cy="80" r="5" fill="${ink}"/><rect x="140" y="92" width="12" height="38" fill="${accent}"/><rect x="158" y="64" width="12" height="66" fill="${ink}" opacity="0.8"/><rect x="176" y="42" width="12" height="88" fill="${accent}"/>`;
      break;
    case "hospitality":
      shapes = `<path d="M44 148V74a56 56 0 0 1 112 0v74Z" fill="none" stroke="${ink}" stroke-width="5"/><path d="M62 148V80a38 38 0 0 1 76 0v68Z" fill="${accent}" opacity="0.9"/><line x1="28" y1="148" x2="172" y2="148" stroke="${ink}" stroke-width="4"/><circle cx="100" cy="78" r="10" fill="${ink}"/>`;
      break;
    case "healthcare":
      shapes = `<rect x="78" y="22" width="44" height="104" rx="8" fill="${accent}"/><rect x="48" y="52" width="104" height="44" rx="8" fill="${accent}"/><polyline points="20,142 62,142 78,120 96,154 114,128 128,142 180,142" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
      break;
    case "industrial":
      shapes = `<polygon points="22,144 62,144 62,88 102,112 102,88 142,112 142,60 176,60 176,144" fill="${ink}" opacity="0.9"/><rect x="44" y="44" width="42" height="22" fill="${accent}"/><rect x="96" y="34" width="32" height="32" fill="none" stroke="${accent}" stroke-width="4"/><line x1="16" y1="148" x2="184" y2="148" stroke="${accent}" stroke-width="5"/>`;
      break;
    case "luxury":
      shapes = `<polygon points="100,18 158,80 100,142 42,80" fill="none" stroke="${accent}" stroke-width="4"/><polygon points="100,38 138,80 100,122 62,80" fill="${accent}" opacity="0.88"/><circle cx="100" cy="80" r="9" fill="${ink}"/><line x1="20" y1="80" x2="40" y2="80" stroke="${ink}" stroke-width="2"/><line x1="160" y1="80" x2="180" y2="80" stroke="${ink}" stroke-width="2"/>`;
      break;
    case "legal":
      shapes = `<line x1="100" y1="24" x2="100" y2="140" stroke="${ink}" stroke-width="5"/><line x1="38" y1="48" x2="162" y2="48" stroke="${accent}" stroke-width="5"/><polygon points="38,50 22,94 54,94" fill="none" stroke="${ink}" stroke-width="3"/><polygon points="162,50 146,94 178,94" fill="none" stroke="${ink}" stroke-width="3"/><rect x="64" y="138" width="72" height="10" rx="2" fill="${accent}"/>`;
      break;
    default:
      shapes = `<circle cx="100" cy="80" r="50" fill="none" stroke="${ink}" stroke-width="4" opacity="0.75"/><path d="M50 80h100M100 30v100" stroke="${muted}" stroke-width="2"/><circle cx="100" cy="80" r="22" fill="${accent}"/><circle cx="148" cy="44" r="9" fill="${accent}" opacity="0.8"/><rect x="28" y="142" width="144" height="6" rx="3" fill="${muted}"/>`;
  }

  return `<svg data-drix-enrich="1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 164" preserveAspectRatio="xMidYMid meet" style="position:absolute;left:${leftPct}%;top:${topPct}%;width:${widthPct}%;height:${heightPct}%;pointer-events:none">${shapes}</svg>`;
}

/**
 * Generates a real flat SVG vertical bar + trend polyline chart.
 */
function buildColumnTrendChartSvg(
  bars: [number, number, number, number],
  labels: [string, string, string, string],
  accent: string,
  ink: string,
  muted: string,
  leftPct: number,
  topPct: number,
  widthPct: number,
  heightPct: number
): string {
  const maxVal = Math.max(...bars, 100);
  const xs = [36, 98, 160, 222];
  const baseLine = 112;
  const maxH = 82;

  const rects = bars
    .map((v, idx) => {
      const h = Math.round((v / maxVal) * maxH);
      const y = baseLine - h;
      const fill = idx === 3 ? accent : idx === 2 ? ink : muted;
      const op = idx === 2 ? ` opacity="0.82"` : "";
      return `<rect x="${xs[idx]}" y="${y}" width="36" height="${h}" rx="3" fill="${fill}"${op}/><text x="${xs[idx] + 18}" y="${y - 6}" font-family="Space Mono, monospace" font-size="11" font-weight="700" fill="${ink}" text-anchor="middle">${v}%</text><text x="${xs[idx] + 18}" y="130" font-family="Space Mono, monospace" font-size="10" fill="${ink}" opacity="0.72" text-anchor="middle">${labels[idx]}</text>`;
    })
    .join("");

  const points = bars
    .map((v, idx) => {
      const h = Math.round((v / maxVal) * maxH);
      return `${xs[idx] + 18},${baseLine - h - 18}`;
    })
    .join(" ");

  const dots = bars
    .map((v, idx) => {
      const h = Math.round((v / maxVal) * maxH);
      return `<circle cx="${xs[idx] + 18}" cy="${baseLine - h - 18}" r="4.5" fill="${accent}" stroke="${ink}" stroke-width="1.5"/>`;
    })
    .join("");

  return `<svg data-drix-enrich="1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 296 142" preserveAspectRatio="xMidYMid meet" style="position:absolute;left:${leftPct}%;top:${topPct}%;width:${widthPct}%;height:${heightPct}%;pointer-events:none"><line x1="20" y1="30" x2="276" y2="30" stroke="${muted}" stroke-width="1" stroke-dasharray="4 4"/><line x1="20" y1="71" x2="276" y2="71" stroke="${muted}" stroke-width="1" stroke-dasharray="4 4"/><line x1="20" y1="${baseLine}" x2="276" y2="${baseLine}" stroke="${ink}" stroke-width="2" opacity="0.55"/>${rects}<polyline points="${points}" fill="none" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>${dots}</svg>`;
}

/**
 * Generates a crisp flat SVG donut radial gauge with centered percentage.
 */
function buildDonutGaugeSvg(
  pct: number,
  caption: string,
  accent: string,
  ink: string,
  track: string,
  leftPct: number,
  topPct: number,
  widthPct: number,
  heightPct: number
): string {
  const clamped = Math.max(12, Math.min(98, pct));
  const r = 46;
  const c = 2 * Math.PI * r;
  const dash = ((clamped / 100) * c).toFixed(1);
  return `<svg data-drix-enrich="1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 132" preserveAspectRatio="xMidYMid meet" style="position:absolute;left:${leftPct}%;top:${topPct}%;width:${widthPct}%;height:${heightPct}%;pointer-events:none"><circle cx="66" cy="66" r="${r}" fill="none" stroke="${track}" stroke-width="14"/><circle cx="66" cy="66" r="${r}" fill="none" stroke="${accent}" stroke-width="14" stroke-dasharray="${dash} ${c.toFixed(1)}" transform="rotate(-90 66 66)"/><text x="66" y="65" font-family="Space Mono, monospace" font-size="24" font-weight="700" fill="${ink}" text-anchor="middle">${clamped}%</text><text x="66" y="82" font-family="Inter, sans-serif" font-size="8.5" font-weight="700" fill="${ink}" opacity="0.72" text-anchor="middle">${escapeHtml(caption)}</text></svg>`;
}

/**
 * Generates a sleek flat SVG area/line sparkline graph.
 */
function buildSparklineAreaSvg(
  seed: number,
  accent: string,
  ink: string,
  muted: string,
  leftPct: number,
  topPct: number,
  widthPct: number,
  heightPct: number
): string {
  const vals = [
    22 + (seed % 20),
    36 + ((seed * 3) % 24),
    31 + ((seed * 5) % 22),
    58 + ((seed * 7) % 20),
    52 + ((seed * 11) % 24),
    78 + ((seed * 13) % 16)
  ];
  const stepX = 240 / (vals.length - 1);
  const pts = vals.map((v, i) => `${16 + Math.round(i * stepX)},${92 - Math.round(v * 0.72)}`);
  const area = `16,92 ${pts.join(" ")} 256,92`;
  const dots = pts
    .map(p => {
      const [cx, cy] = p.split(",");
      return `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${accent}"/>`;
    })
    .join("");
  return `<svg data-drix-enrich="1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 272 104" preserveAspectRatio="xMidYMid meet" style="position:absolute;left:${leftPct}%;top:${topPct}%;width:${widthPct}%;height:${heightPct}%;pointer-events:none"><line x1="16" y1="92" x2="256" y2="92" stroke="${ink}" stroke-width="1.5" opacity="0.45"/><line x1="16" y1="54" x2="256" y2="54" stroke="${muted}" stroke-width="1" stroke-dasharray="4 4"/><polygon points="${area}" fill="${accent}" opacity="0.16"/><polyline points="${pts.join(" ")}" fill="none" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>${dots}</svg>`;
}

/**
 * Generates clean bottom footer metadata strip (never overlaps standard content above 91%).
 */
function buildFooterChrome(
  deckName: string,
  pack: DomainCopyPack,
  slideIdx: number,
  ink: string,
  accent: string,
  ruleColor: string
): string {
  const num = String(slideIdx + 1).padStart(2, "0");
  return `<div style="left:5%;top:91.5%;width:90%;height:0.25%;background:${ruleColor}"></div><div style="left:5%;top:93.2%;width:58%;font:.92cqw/1 'Space Mono',monospace;color:${ink};opacity:.68;letter-spacing:.12em">${escapeHtml(deckName.toUpperCase())} · ${escapeHtml(pack.source)}</div><div style="left:72%;top:93.2%;width:23%;font:.92cqw/1 'Space Mono',monospace;font-weight:700;color:${accent};text-align:right;letter-spacing:.14em">${escapeHtml(pack.label)} · ${num}/10</div>`;
}

/**
 * Returns true if slide HTML already occupies the lower band (top >= 70% with text/bar).
 */
function detectBottomDensity(html: string): number {
  const matches = [...html.matchAll(/top\s*:\s*([\d.]+)%/gi)];
  let count = 0;
  for (const m of matches) {
    const t = Number(m[1]);
    if (t >= 60 && t < 90) count++;
  }
  return count;
}

function detectMaxDivCount(html: string): number {
  return (html.match(/<div\b/g) || []).length;
}

/**
 * Enriches a single slide HTML safely based on its existing element density,
 * root background luminance, deck topic, and deterministic deck+slide seed.
 */
function enrichSlideHtml(
  deck: PresentationDeck10,
  slide: PresentationDeckSlide,
  slideIdx: number,
  topic: TopicFamily
): string {
  const html = slide.html;
  // Already enriched (idempotent guard)
  if (html.includes("data-drix-enrich=")) return html;

  const closeIdx = html.lastIndexOf("</div>");
  if (closeIdx === -1) return html;

  const bgHex = parseRootBgHex(html, deck.bg);
  const dark = isDarkBg(bgHex);
  const accent = sanitizeAccent(deck.accent, bgHex);
  const ink = dark ? "#f5f5f7" : "#14161a";
  const muted = dark ? "rgba(245,245,247,0.22)" : "rgba(20,22,26,0.16)";
  const track = dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.10)";
  const panelBg = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
  const ruleColor = dark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.18)";

  const pack = DOMAIN_PACKS[topic];
  const seed = pickSeed(deck.code, slideIdx);
  const bars = pickBarHeights(seed);
  const donutPct = 64 + (seed % 31);
  const divCount = detectMaxDivCount(html);
  const bottomItems = detectBottomDensity(html);

  let addition = "";

  if (slideIdx === 0) {
    // Cover slide (only decks 23–102 reach here): add subtle crisp topic emblem in top-right safe corner if sparse
    if (divCount <= 7 && !/left\s*:\s*(6[0-9]|7[0-9]|8[0-9])%/i.test(html)) {
      addition += buildTopicIllustrationSvg(topic, accent, ink, muted, 69, 20, 25, 42);
    }
    if (divCount <= 6) {
      addition += `<div style="left:6%;top:85%;width:88%;height:0.25%;background:${ruleColor}"></div><div style="left:6%;top:87.2%;width:52%;font:.95cqw/1 'Space Mono',monospace;color:${ink};opacity:.72;letter-spacing:.14em">${escapeHtml(pack.label)} · EDITION 2027</div><div style="left:68%;top:87.2%;width:26%;font:.95cqw/1 'Space Mono',monospace;font-weight:700;color:${accent};text-align:right;letter-spacing:.14em">10 SLIDES · ${escapeHtml(deck.code)}</div>`;
    }
  } else if (slideIdx === 9) {
    // Closing slide: add clean topic illustration emblem on right + KPI summary strip if sparse
    if (divCount <= 5) {
      addition += buildTopicIllustrationSvg(topic, accent, ink, muted, 69, 20, 25, 44);
      addition += `<div style="left:6%;top:64%;width:56%;height:19%;background:${panelBg};border-left:4px solid ${accent}"></div>`;
      addition += `<div style="left:8.5%;top:67%;width:51%;font:.95cqw/1 'Space Mono',monospace;color:${accent};letter-spacing:.16em">KEY SUMMARY · ${escapeHtml(pack.label)}</div>`;
      addition += `<div style="left:8.5%;top:72%;width:16%;font:2cqw/1 'Space Mono',monospace;font-weight:700;color:${ink}">${escapeHtml(pack.kpis[0])}</div>`;
      addition += `<div style="left:26%;top:72%;width:16%;font:2cqw/1 'Space Mono',monospace;font-weight:700;color:${ink}">${escapeHtml(pack.kpis[1])}</div>`;
      addition += `<div style="left:43.5%;top:72%;width:16%;font:2cqw/1 'Space Mono',monospace;font-weight:700;color:${accent}">${escapeHtml(pack.kpis[2])}</div>`;
      addition += `<div style="left:8.5%;top:78.5%;width:16%;font:.85cqw/1 'Inter',sans-serif;color:${ink};opacity:.72">${escapeHtml(pack.kpiLabels[0])}</div>`;
      addition += `<div style="left:26%;top:78.5%;width:16%;font:.85cqw/1 'Inter',sans-serif;color:${ink};opacity:.72">${escapeHtml(pack.kpiLabels[1])}</div>`;
      addition += `<div style="left:43.5%;top:78.5%;width:16%;font:.85cqw/1 'Inter',sans-serif;color:${ink};opacity:.72">${escapeHtml(pack.kpiLabels[2])}</div>`;
    }
    addition += buildFooterChrome(deck.name, pack, slideIdx, ink, accent, ruleColor);
  } else if (divCount <= 5 && bottomItems <= 1) {
    // SPARSE INTERIOR SLIDE — transform into rich magazine-density slide with real charts, illustration & takeaways!
    const mode = (slideIdx + Number(deck.code || 0)) % 4;
    if (mode === 0) {
      // Lower analytical strip: Column + trend chart (left) + 3 bullet takeaways (right)
      addition += `<div style="left:5%;top:51%;width:52%;height:37%;background:${panelBg};border-top:3px solid ${accent}"></div>`;
      addition += `<div style="left:7%;top:53.5%;width:48%;font:.92cqw/1 'Space Mono',monospace;font-weight:700;color:${accent};letter-spacing:.14em">${escapeHtml(pack.lineTitle)}</div>`;
      addition += buildColumnTrendChartSvg(bars, pack.barLabels, accent, ink, muted, 6.5, 57, 49, 29);
      addition += `<div style="left:60%;top:51%;width:35%;height:37%;background:${panelBg};border-left:3px solid ${accent}"></div>`;
      addition += `<div style="left:62.5%;top:54%;width:30%;font:.95cqw/1 'Space Mono',monospace;font-weight:700;color:${accent};letter-spacing:.14em">KEY INSIGHTS</div>`;
      addition += `<div style="left:62.5%;top:59.5%;width:30%;font:1.08cqw/1.55 'Inter',sans-serif;color:${ink}">• ${escapeHtml(pack.bullets[0])}<br>• ${escapeHtml(pack.bullets[1])}<br>• ${escapeHtml(pack.bullets[2])}</div>`;
    } else if (mode === 1) {
      // Donut gauge (left) + Sparkline area graph (middle) + Topic illustration (right)
      addition += `<div style="left:5%;top:53%;width:27%;height:35%;background:${panelBg};border-top:3px solid ${accent}"></div>`;
      addition += buildDonutGaugeSvg(donutPct, pack.donutLabel, accent, ink, track, 8.5, 56, 20, 29);
      addition += `<div style="left:34%;top:53%;width:37%;height:35%;background:${panelBg};border-top:3px solid ${ink}"></div>`;
      addition += `<div style="left:36%;top:55.5%;width:33%;font:.9cqw/1 'Space Mono',monospace;font-weight:700;color:${ink};opacity:.8;letter-spacing:.12em">${escapeHtml(pack.lineTitle)}</div>`;
      addition += buildSparklineAreaSvg(seed, accent, ink, muted, 35.5, 59, 34, 27);
      addition += `<div style="left:73%;top:53%;width:22%;height:35%;background:${panelBg};border-top:3px solid ${accent}"></div>`;
      addition += buildTopicIllustrationSvg(topic, accent, ink, muted, 74.5, 56, 19, 29);
    } else if (mode === 2) {
      // 3-KPI Card Strip + wide horizontal mini-meters
      addition += `<div style="left:5%;top:55%;width:28%;height:17%;background:${panelBg};border-left:4px solid ${accent}"></div>`;
      addition += `<div style="left:7.5%;top:57.8%;width:24%;font:2.6cqw/1 'Space Mono',monospace;font-weight:700;color:${ink}">${escapeHtml(pack.kpis[0])}</div>`;
      addition += `<div style="left:7.5%;top:66.5%;width:24%;font:.95cqw/1 'Inter',sans-serif;color:${ink};opacity:.78">${escapeHtml(pack.kpiLabels[0])}</div>`;
      addition += `<div style="left:36%;top:55%;width:28%;height:17%;background:${panelBg};border-left:4px solid ${ink}"></div>`;
      addition += `<div style="left:38.5%;top:57.8%;width:24%;font:2.6cqw/1 'Space Mono',monospace;font-weight:700;color:${accent}">${escapeHtml(pack.kpis[1])}</div>`;
      addition += `<div style="left:38.5%;top:66.5%;width:24%;font:.95cqw/1 'Inter',sans-serif;color:${ink};opacity:.78">${escapeHtml(pack.kpiLabels[1])}</div>`;
      addition += `<div style="left:67%;top:55%;width:28%;height:17%;background:${panelBg};border-left:4px solid ${accent}"></div>`;
      addition += `<div style="left:69.5%;top:57.8%;width:24%;font:2.6cqw/1 'Space Mono',monospace;font-weight:700;color:${ink}">${escapeHtml(pack.kpis[2])}</div>`;
      addition += `<div style="left:69.5%;top:66.5%;width:24%;font:.95cqw/1 'Inter',sans-serif;color:${ink};opacity:.78">${escapeHtml(pack.kpiLabels[2])}</div>`;
      // Lower horizontal comparison bars
      addition += `<div style="left:5%;top:76.5%;width:20%;font:.95cqw/1 'Space Mono',monospace;color:${ink};opacity:.85">${escapeHtml(pack.barLabels[1])} · ${bars[1]}%</div>`;
      addition += `<div style="left:26%;top:76.5%;width:69%;height:2.8%;background:${track}"></div>`;
      addition += `<div style="left:26%;top:76.5%;width:${Math.round(bars[1] * 0.69)}%;height:2.8%;background:${ink};opacity:0.75"></div>`;
      addition += `<div style="left:5%;top:82.5%;width:20%;font:.95cqw/1 'Space Mono',monospace;font-weight:700;color:${accent}">${escapeHtml(pack.barLabels[3])} · ${bars[3]}%</div>`;
      addition += `<div style="left:26%;top:82.5%;width:69%;height:2.8%;background:${track}"></div>`;
      addition += `<div style="left:26%;top:82.5%;width:${Math.round(bars[3] * 0.69)}%;height:2.8%;background:${accent}"></div>`;
    } else {
      // Topic SVG illustration showcase (left) + Structured Executive Notes & Bar Spark (right)
      addition += `<div style="left:5%;top:52%;width:32%;height:36%;background:${panelBg};border:1px solid ${ruleColor}"></div>`;
      addition += buildTopicIllustrationSvg(topic, accent, ink, muted, 7, 55, 28, 30);
      addition += `<div style="left:40%;top:52%;width:55%;height:36%;background:${panelBg};border-top:3px solid ${accent}"></div>`;
      addition += `<div style="left:42.5%;top:55%;width:50%;font:.95cqw/1 'Space Mono',monospace;font-weight:700;color:${accent};letter-spacing:.14em">FIELD EVIDENCE &amp; NEXT STEPS</div>`;
      addition += `<div style="left:42.5%;top:60.5%;width:50%;font:1.12cqw/1.6 'Inter',sans-serif;color:${ink}">01 · ${escapeHtml(pack.bullets[0])}<br>02 · ${escapeHtml(pack.bullets[1])}<br>03 · ${escapeHtml(pack.bullets[2])}</div>`;
    }
    addition += buildFooterChrome(deck.name, pack, slideIdx, ink, accent, ruleColor);
  } else if (divCount <= 9 && bottomItems <= 1) {
    // Medium density slide: clean lower KPI strip + right-edge sparkline/illustration + footer chrome
    addition += `<div style="left:5%;top:79%;width:90%;height:10%;background:${panelBg};border-top:2px solid ${accent}"></div>`;
    addition += `<div style="left:7%;top:81.8%;width:22%;font:1.5cqw/1 'Space Mono',monospace;font-weight:700;color:${ink}">${escapeHtml(pack.kpis[0])} <span style="font-size:.82cqw;opacity:.7">${escapeHtml(pack.kpiLabels[0])}</span></div>`;
    addition += `<div style="left:33%;top:81.8%;width:22%;font:1.5cqw/1 'Space Mono',monospace;font-weight:700;color:${accent}">${escapeHtml(pack.kpis[1])} <span style="font-size:.82cqw;color:${ink};opacity:.7">${escapeHtml(pack.kpiLabels[1])}</span></div>`;
    addition += buildSparklineAreaSvg(seed, accent, ink, muted, 64, 79.4, 28, 9.2);
    addition += buildFooterChrome(deck.name, pack, slideIdx, ink, accent, ruleColor);
  } else {
    // Already rich/dense slide: add subtle footer chrome only (never overcrowd existing craft!)
    addition += buildFooterChrome(deck.name, pack, slideIdx, ink, accent, ruleColor);
  }

  return `${html.slice(0, closeIdx)}${addition}${html.slice(closeIdx)}`;
}

/**
 * Enriches all 102 decks non-destructively.
 * Preserves Slides 1 & 2 of Decks 01–22 100% verbatim!
 */
export function enrichPresentationDecks(decks: PresentationDeck10[]): PresentationDeck10[] {
  return decks.map((deck, deckIdx) => {
    const topic = classifyDeckTopic(deck);
    const isVerbatimPairDeck = deckIdx < 22;
    return {
      ...deck,
      slides: deck.slides.map((slide, slideIdx) => {
        if (isVerbatimPairDeck && (slideIdx === 0 || slideIdx === 1)) {
          return slide; // STRICT verbatim preservation contract
        }
        return {
          ...slide,
          html: enrichSlideHtml(deck, slide, slideIdx, topic)
        };
      })
    };
  });
}
