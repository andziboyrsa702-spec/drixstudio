/**
 * DRIX STUDIO — Exact Vector Artboard Catalog
 * Supports flat-vector Swiss Geometric & Editorial Architectural/Data posters & slides
 * using the exact .d (artboard) + <svg> (illustration layer) + .t (positioned typography) model.
 */

export type VectorArtboardCategory = "Corporate" | "Events";
export type VectorArtboardStyle = "Bold Swiss" | "Editorial Data";

export type VectorArtboardText = {
  id: string;
  left: number;
  top: number;
  width: number;
  fontFamily: string;
  fontSize: number;
  color: string;
  fontWeight: number;
  lineHeight?: number;
  letterSpacing?: string;
  textAlign?: "left" | "center" | "right";
  textTransform?: "none" | "uppercase";
  html: string;
};

export type VectorArtboardDesign = {
  id: string;
  name: string;
  category: VectorArtboardCategory;
  style: VectorArtboardStyle;
  formatLabel: string;
  width: number;
  height: number;
  background: string;
  svgInner: string;
  texts: VectorArtboardText[];
  isReference?: boolean;
};

export const VECTOR_ARTBOARD_FONTS = [
  "Archivo Black",
  "DM Sans",
  "Montserrat",
  "Lora",
  "Bitter",
  "Fira Sans",
  "Poppins"
] as const;

export const VECTOR_GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Bitter:wght@100..900&family=DM+Sans:wght@100..1000&family=Fira+Sans:wght@100;300;900&family=Lora:ital,wght@0,400..700;1,400&family=Montserrat:wght@100..900&family=Poppins:wght@300;600&display=swap";

/**
 * 17 EXACT user-provided reference designs — grouped by Corporate & Events.
 * Every color, SVG coordinate, path, font, size, weight, line-height & letter-spacing is verbatim.
 */
const REFERENCE_DESIGNS: VectorArtboardDesign[] = [
  // ── CORPORATE (16:9 WIDESCREEN · 1920×1080) ────────────────────────────
  {
    id: "ref-strategy-update-2027",
    name: "Strategy Update 2027 — Where we go next",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#ffd84d",
    isReference: true,
    svgInner: `<rect x="1150" y="170" width="620" height="740" fill="#14141f" rx="70"/><path d="M1280 760L1420 620L1500 690L1640 450" fill="none" stroke="#ffd84d" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/><path d="M1540 410H1690V560Z" fill="#ffd84d" stroke="none" stroke-width="0" />`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 800, fontFamily: "'DM Sans'", fontSize: 44, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Strategy update 2027" },
      { id: "t2", left: 110, top: 260, width: 1000, fontFamily: "'Archivo Black'", fontSize: 170, color: "#14141f", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Where<br>we go<br>next." },
      { id: "t3", left: 120, top: 900, width: 950, fontFamily: "'DM Sans'", fontSize: 42, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "18 January · 10:00 · Main boardroom" }
    ]
  },
  {
    id: "ref-product-news-app",
    name: "Product News — The new app is here",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#14141f",
    isReference: true,
    svgInner: `<circle cx="1420" cy="540" r="400" fill="#ffd84d" /><rect x="1280" y="260" width="290" height="560" fill="#14141f" rx="56"/><rect x="1302" y="300" width="246" height="470" fill="#ffffff" rx="20"/><rect x="1332" y="350" width="186" height="120" fill="#ffd84d" rx="18"/><rect x="1332" y="495" width="186" height="26" fill="#14141f" rx="13"/><rect x="1332" y="545" width="130" height="26" fill="#c9c9d4" rx="13"/><rect x="1332" y="660" width="186" height="70" fill="#14141f" rx="35"/>`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 800, fontFamily: "'DM Sans'", fontSize: 44, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Product news" },
      { id: "t2", left: 110, top: 270, width: 960, fontFamily: "'Archivo Black'", fontSize: 160, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "The new<br>app is<br>here." },
      { id: "t3", left: 120, top: 860, width: 900, fontFamily: "'DM Sans'", fontSize: 42, color: "#ffffff", fontWeight: 500, lineHeight: 1.35, html: "Faster, simpler and built for your team." }
    ]
  },
  {
    id: "ref-careers-northbridge",
    name: "Careers at Northbridge — Your seat is open",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#2438d8",
    isReference: true,
    svgInner: `<rect x="1080" y="620" width="240" height="460" fill="#ffd84d" rx="30"/><circle cx="1200" cy="400" r="60" fill="#ffd84d" /><path d="M1095 600v-25a105 105 0 0 1 210 0v25Z" fill="#ffd84d" stroke="none" stroke-width="0" /><rect x="1350" y="620" width="240" height="460" fill="#ffffff" rx="30"/><circle cx="1470" cy="400" r="60" fill="#ffffff" /><path d="M1365 600v-25a105 105 0 0 1 210 0v25Z" fill="#ffffff" stroke="none" stroke-width="0" /><rect x="1620" y="620" width="240" height="460" fill="none" rx="30" stroke="#ffd84d" stroke-width="10" stroke-dasharray="30 22"/><path d="M1740 330V470M1670 400H1810" fill="none" stroke="#ffd84d" stroke-width="30" />`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 800, fontFamily: "'DM Sans'", fontSize: 44, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Careers at Northbridge" },
      { id: "t2", left: 110, top: 280, width: 940, fontFamily: "'Archivo Black'", fontSize: 170, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Your<br>seat is<br>open." },
      { id: "t3", left: 120, top: 880, width: 900, fontFamily: "'DM Sans'", fontSize: 42, color: "#ffffff", fontWeight: 700, lineHeight: 1.35, html: "12 roles · Apply by 31 January" }
    ]
  },
  {
    id: "ref-company-announcement-teams",
    name: "Company Announcement — Two teams. One.",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#ffffff",
    isReference: true,
    svgInner: `<rect x="960" y="0" width="960" height="1080" fill="#ffd84d" /><rect x="1100" y="300" width="420" height="420" fill="#14141f" rx="60"/><rect x="1360" y="420" width="420" height="420" fill="#2438d8" rx="60" style="mix-blend-mode:multiply"/>`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 700, fontFamily: "'DM Sans'", fontSize: 44, color: "#2438d8", fontWeight: 700, lineHeight: 1.35, html: "Company announcement" },
      { id: "t2", left: 110, top: 300, width: 800, fontFamily: "'Archivo Black'", fontSize: 150, color: "#14141f", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Two<br>teams.<br>One." },
      { id: "t3", left: 120, top: 840, width: 720, fontFamily: "'DM Sans'", fontSize: 40, color: "#14141f", fontWeight: 500, lineHeight: 1.35, html: "Northbridge and Partner Company join forces from 1 April." }
    ]
  },
  {
    id: "ref-office-news-address",
    name: "Office News — New address. Same us.",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#ff5a36",
    isReference: true,
    svgInner: `<rect x="1080" y="420" width="300" height="660" fill="#14141f" /><rect x="1400" y="230" width="380" height="850" fill="#ffffff" /><rect x="1125" y="480" width="85" height="85" fill="#ffd84d" /><rect x="1125" y="615" width="85" height="85" fill="#ffd84d" /><rect x="1125" y="750" width="85" height="85" fill="#ffd84d" /><rect x="1125" y="885" width="85" height="85" fill="#ffd84d" /><rect x="1250" y="480" width="85" height="85" fill="#ffd84d" /><rect x="1250" y="615" width="85" height="85" fill="#ffd84d" /><rect x="1250" y="750" width="85" height="85" fill="#ffd84d" /><rect x="1250" y="885" width="85" height="85" fill="#ffd84d" /><rect x="1450" y="290" width="70" height="85" fill="#14141f" /><rect x="1450" y="425" width="70" height="85" fill="#14141f" /><rect x="1450" y="560" width="70" height="85" fill="#14141f" /><rect x="1450" y="695" width="70" height="85" fill="#14141f" /><rect x="1450" y="830" width="70" height="85" fill="#14141f" /><rect x="1555" y="290" width="70" height="85" fill="#14141f" /><rect x="1555" y="425" width="70" height="85" fill="#14141f" /><rect x="1555" y="560" width="70" height="85" fill="#14141f" /><rect x="1555" y="695" width="70" height="85" fill="#14141f" /><rect x="1555" y="830" width="70" height="85" fill="#14141f" /><rect x="1660" y="290" width="70" height="85" fill="#14141f" /><rect x="1660" y="425" width="70" height="85" fill="#14141f" /><rect x="1660" y="560" width="70" height="85" fill="#14141f" /><rect x="1660" y="695" width="70" height="85" fill="#14141f" /><rect x="1660" y="830" width="70" height="85" fill="#14141f" />`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 800, fontFamily: "'DM Sans'", fontSize: 44, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Office news" },
      { id: "t2", left: 110, top: 270, width: 930, fontFamily: "'Archivo Black'", fontSize: 160, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "New<br>address.<br>Same us." },
      { id: "t3", left: 120, top: 880, width: 900, fontFamily: "'DM Sans'", fontSize: 42, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "We open on 1 February · 10 Sample Street" }
    ]
  },
  {
    id: "ref-staff-training-monday",
    name: "Staff Training — Learn it. Use it. Monday.",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#ffd84d",
    isReference: true,
    svgInner: `<rect x="1120" y="230" width="660" height="440" fill="#14141f" rx="36"/><rect x="1160" y="270" width="580" height="360" fill="#ffffff" rx="14"/><rect x="1210" y="490" width="90" height="100" fill="#2438d8" /><rect x="1340" y="430" width="90" height="160" fill="#ff5a36" /><rect x="1470" y="360" width="90" height="230" fill="#14141f" /><rect x="1600" y="320" width="90" height="270" fill="#0f6b4f" /><path d="M1020 700H1880L1830 760H1070Z" fill="#14141f" stroke="none" stroke-width="0" />`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 800, fontFamily: "'DM Sans'", fontSize: 44, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Staff training" },
      { id: "t2", left: 110, top: 270, width: 980, fontFamily: "'Archivo Black'", fontSize: 150, color: "#14141f", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Learn it.<br>Use it.<br>Monday." },
      { id: "t3", left: 120, top: 860, width: 1000, fontFamily: "'DM Sans'", fontSize: 42, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Data skills workshop · 26 January · 09:00" },
      { id: "t4", left: 1020, top: 840, width: 860, fontFamily: "'DM Sans'", fontSize: 36, color: "#14141f", fontWeight: 500, lineHeight: 1.35, textAlign: "center", html: "Bring your laptop. Lunch is provided." }
    ]
  },
  {
    id: "ref-annual-results-2026",
    name: "Annual Results 2026 — R2.4 bn",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#14141f",
    isReference: true,
    svgInner: `<rect x="1040" y="700" width="190" height="380" fill="#ffffff" rx="24"/><rect x="1270" y="520" width="190" height="560" fill="#2438d8" rx="24"/><rect x="1500" y="260" width="290" height="820" fill="#ffd84d" rx="24"/>`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 800, fontFamily: "'DM Sans'", fontSize: 44, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Annual results 2026" },
      { id: "t2", left: 110, top: 260, width: 900, fontFamily: "'Archivo Black'", fontSize: 330, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "R2.4<br>bn" },
      { id: "t3", left: 120, top: 940, width: 800, fontFamily: "'DM Sans'", fontSize: 38, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Group revenue (sample figure)" },
      { id: "t4", left: 1500, top: 300, width: 290, fontFamily: "'DM Sans'", fontSize: 70, color: "#14141f", fontWeight: 800, lineHeight: 1.1, textAlign: "center", html: "Best<br>year" }
    ]
  },
  {
    id: "ref-results-quarter-4",
    name: "Results · Quarter 4 — Growth that holds (+18%)",
    category: "Corporate",
    style: "Editorial Data",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#071a30",
    isReference: true,
    svgInner: `<defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5ef2c2"/><stop offset="1" stop-color="#1b9c85"/></linearGradient></defs><rect x="960" y="300" width="860" height="1" fill="#2b4a6b" /><rect x="960" y="450" width="860" height="1" fill="#2b4a6b" /><rect x="960" y="600" width="860" height="1" fill="#2b4a6b" /><rect x="960" y="750" width="860" height="1" fill="#2b4a6b" /><rect x="960" y="900" width="860" height="1" fill="#2b4a6b" /><rect x="1000" y="670" width="100" height="230" fill="#24466b" /><rect x="1150" y="600" width="100" height="300" fill="#24466b" /><rect x="1300" y="560" width="100" height="340" fill="#24466b" /><rect x="1450" y="470" width="100" height="430" fill="#24466b" /><rect x="1600" y="310" width="100" height="590" fill="url(#g2)" /><path d="M1050 600L1200 540L1350 490L1500 390L1650 240" fill="none" stroke="#ffd166" stroke-width="5" /><circle cx="1050" cy="600" r="11" fill="#ffd166" /><circle cx="1200" cy="540" r="11" fill="#ffd166" /><circle cx="1350" cy="490" r="11" fill="#ffd166" /><circle cx="1500" cy="390" r="11" fill="#ffd166" /><circle cx="1650" cy="240" r="11" fill="#ffd166" />`,
    texts: [
      { id: "t1", left: 120, top: 120, width: 800, fontFamily: "'DM Sans'", fontSize: 26, color: "#5ef2c2", fontWeight: 700, letterSpacing: ".24em", textTransform: "uppercase", html: "Results · Quarter 4" },
      { id: "t2", left: 110, top: 200, width: 800, fontFamily: "Montserrat", fontSize: 110, color: "#fff", fontWeight: 800, lineHeight: 1.08, html: "Growth that<br>holds" },
      { id: "t3", left: 114, top: 520, width: 600, fontFamily: "Montserrat", fontSize: 190, color: "#5ef2c2", fontWeight: 200, lineHeight: 1.08, html: "+18%" },
      { id: "t4", left: 120, top: 750, width: 700, fontFamily: "'DM Sans'", fontSize: 34, color: "#b7c9dd", fontWeight: 400, lineHeight: 1.08, html: "Revenue, year on year (sample figure)" },
      { id: "t5", left: 120, top: 920, width: 900, fontFamily: "'DM Sans'", fontSize: 30, color: "#fff", fontWeight: 700, lineHeight: 1.08, html: "Read the full report · northbridge.example" },
      { id: "t6", left: 1000, top: 930, width: 100, fontFamily: "'DM Sans'", fontSize: 26, color: "#b7c9dd", fontWeight: 500, textAlign: "center", html: "Q4" },
      { id: "t7", left: 1150, top: 930, width: 100, fontFamily: "'DM Sans'", fontSize: 26, color: "#b7c9dd", fontWeight: 500, textAlign: "center", html: "Q1" },
      { id: "t8", left: 1300, top: 930, width: 100, fontFamily: "'DM Sans'", fontSize: 26, color: "#b7c9dd", fontWeight: 500, textAlign: "center", html: "Q2" },
      { id: "t9", left: 1450, top: 930, width: 100, fontFamily: "'DM Sans'", fontSize: 26, color: "#b7c9dd", fontWeight: 500, textAlign: "center", html: "Q3" },
      { id: "t10", left: 1600, top: 930, width: 100, fontFamily: "'DM Sans'", fontSize: 26, color: "#b7c9dd", fontWeight: 500, textAlign: "center", html: "Q4" }
    ]
  },

  // ── CORPORATE (A4 PRINT POSTERS · 1240×1754) ───────────────────────────
  {
    id: "ref-big-news-inside",
    name: "Northbridge Group — Big news inside",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#ffd84d",
    isReference: true,
    svgInner: `<rect x="230" y="900" width="210" height="260" fill="#14141f" rx="36"/><path d="M420 900L900 690V1370L420 1160Z" fill="#14141f" stroke="none" stroke-width="0" /><rect x="880" y="650" width="90" height="760" fill="#ffffff" rx="45" stroke="#14141f" stroke-width="14"/><rect x="290" y="1140" width="90" height="240" fill="#14141f" rx="30"/><path d="M1030 830L1150 770M1040 1030H1170M1030 1230L1150 1290" fill="none" stroke="#14141f" stroke-width="34" stroke-linecap="round"/>`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Northbridge Group" },
      { id: "t2", left: 80, top: 180, width: 1100, fontFamily: "'Archivo Black'", fontSize: 150, color: "#14141f", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Big<br>news<br>inside." },
      { id: "t3", left: 90, top: 1520, width: 1060, fontFamily: "'DM Sans'", fontSize: 56, color: "#14141f", fontWeight: 800, lineHeight: 1.35, html: "All will be shared on<br>15 January at 09:00" }
    ]
  },
  {
    id: "ref-staff-notice-flexible",
    name: "Staff Notice — Work gets flexible",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#ffffff",
    isReference: true,
    svgInner: `<rect x="0" y="0" width="1240" height="760" fill="#ffd84d" /><rect x="90" y="860" width="150" height="150" fill="#14141f" rx="34"/><path d="M128 935l28 30l52 -60" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><rect x="90" y="1090" width="150" height="150" fill="#2438d8" rx="34"/><path d="M128 1165l28 30l52 -60" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><rect x="90" y="1320" width="150" height="150" fill="#ff5a36" rx="34"/><path d="M128 1395l28 30l52 -60" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Staff notice" },
      { id: "t2", left: 80, top: 200, width: 1100, fontFamily: "'Archivo Black'", fontSize: 160, color: "#14141f", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Work<br>gets<br>flexible." },
      { id: "t3", left: 290, top: 875, width: 880, fontFamily: "'DM Sans'", fontSize: 44, color: "#14141f", fontWeight: 800, lineHeight: 1.35, html: 'Choose your start time<br><span style="font-weight:400;font-size:34px">Between 07:00 and 09:30</span>' },
      { id: "t4", left: 290, top: 1105, width: 880, fontFamily: "'DM Sans'", fontSize: 44, color: "#14141f", fontWeight: 800, lineHeight: 1.35, html: 'Two days from home<br><span style="font-weight:400;font-size:34px">Agree them with your manager</span>' },
      { id: "t5", left: 290, top: 1335, width: 880, fontFamily: "'DM Sans'", fontSize: 44, color: "#14141f", fontWeight: 800, lineHeight: 1.35, html: 'Starts 1 March<br><span style="font-weight:400;font-size:34px">Read the policy on the intranet</span>' }
    ]
  },
  {
    id: "ref-all-staff-cyber",
    name: "All Staff Briefing — Lock it down",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#ff5a36",
    isReference: true,
    svgInner: `<rect x="330" y="900" width="580" height="480" fill="#14141f" rx="70"/><path d="M440 910V810a180 180 0 0 1 360 0V910" fill="none" stroke="#14141f" stroke-width="90" /><circle cx="620" cy="1080" r="70" fill="#ffd84d" /><rect x="592" y="1110" width="56" height="150" fill="#ffd84d" rx="28"/>`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "All staff briefing" },
      { id: "t2", left: 80, top: 190, width: 1100, fontFamily: "'Archivo Black'", fontSize: 170, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Lock<br>it down." },
      { id: "t3", left: 90, top: 1440, width: 1060, fontFamily: "'DM Sans'", fontSize: 52, color: "#14141f", fontWeight: 800, lineHeight: 1.35, html: 'Cyber security · 28 January · 11:00<br><span style="font-weight:500">Attendance is required for all staff</span>' }
    ]
  },
  {
    id: "ref-kickoff-2027",
    name: "Kick-Off 2027 — Start strong",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#14141f",
    isReference: true,
    svgInner: `<path d="M620 640L1000 1040H780V1460H460V1040H240Z" fill="#ffd84d" stroke="none" stroke-width="0" /><rect x="240" y="1500" width="760" height="26" fill="#ffffff" rx="13"/>`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Kick-off 2027" },
      { id: "t2", left: 80, top: 180, width: 1100, fontFamily: "'Archivo Black'", fontSize: 170, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Start<br>strong." },
      { id: "t3", left: 90, top: 1590, width: 1060, fontFamily: "'DM Sans'", fontSize: 52, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "11 January · 08:30 · Everyone welcome" }
    ]
  },

  // ── EVENTS (A4 PRINT POSTERS · 1240×1754) ──────────────────────────────
  {
    id: "ref-business-conference",
    name: "Business Conference — Talk. Build. Grow.",
    category: "Events",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#14141f",
    isReference: true,
    svgInner: `<rect x="90" y="810" width="720" height="420" fill="#ffd84d" rx="70"/><path d="M240 1220l20 90l90 -90Z" fill="#ffd84d" stroke="none" stroke-width="0" /><rect x="520" y="1140" width="630" height="360" fill="#2438d8" rx="70"/><path d="M940 1490l20 90l90 -90Z" fill="#2438d8" stroke="none" stroke-width="0" /><circle cx="290" cy="1020" r="48" fill="#14141f" /><circle cx="450" cy="1020" r="48" fill="#14141f" /><circle cx="610" cy="1020" r="48" fill="#14141f" /><rect x="620" y="1225" width="430" height="34" fill="#ffffff" rx="17"/><rect x="620" y="1295" width="340" height="34" fill="#ffffff" rx="17"/><rect x="620" y="1365" width="390" height="34" fill="#ffffff" rx="17"/>`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Business conference" },
      { id: "t2", left: 80, top: 190, width: 1120, fontFamily: "'Archivo Black'", fontSize: 190, color: "#ffffff", fontWeight: 400, lineHeight: 0.98, letterSpacing: "-.01em", html: "Talk.<br>Build.<br>Grow." },
      { id: "t3", left: 90, top: 1580, width: 1060, fontFamily: "'DM Sans'", fontSize: 48, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "22 – 23 April · Your Convention Centre" }
    ]
  },
  {
    id: "ref-staff-awards-2027",
    name: "Staff Awards 2027 — Take a bow",
    category: "Events",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#ffd84d",
    isReference: true,
    svgInner: `<rect x="120" y="1100" width="320" height="450" fill="#14141f" rx="24"/><rect x="460" y="880" width="320" height="670" fill="#14141f" rx="24"/><rect x="800" y="1200" width="320" height="350" fill="#14141f" rx="24"/><circle cx="280" cy="900" r="51.0" fill="#14141f" /><path d="M190.75 1070.0v-21.25a89.25 89.25 0 0 1 178.5 0v21.25Z" fill="#14141f" stroke="none" stroke-width="0" /><circle cx="620" cy="680" r="51.0" fill="#2438d8" /><path d="M530.75 850.0v-21.25a89.25 89.25 0 0 1 178.5 0v21.25Z" fill="#2438d8" stroke="none" stroke-width="0" /><circle cx="960" cy="1000" r="51.0" fill="#14141f" /><path d="M870.75 1170.0v-21.25a89.25 89.25 0 0 1 178.5 0v21.25Z" fill="#14141f" stroke="none" stroke-width="0" />`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Staff awards 2027" },
      { id: "t2", left: 80, top: 190, width: 1100, fontFamily: "'Archivo Black'", fontSize: 150, color: "#14141f", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Take a<br>bow." },
      { id: "t3", left: 120, top: 1180, width: 320, fontFamily: "'Archivo Black'", fontSize: 150, color: "#ffd84d", fontWeight: 400, textAlign: "center", html: "2" },
      { id: "t4", left: 460, top: 960, width: 320, fontFamily: "'Archivo Black'", fontSize: 200, color: "#ffd84d", fontWeight: 400, textAlign: "center", html: "1" },
      { id: "t5", left: 800, top: 1270, width: 320, fontFamily: "'Archivo Black'", fontSize: 130, color: "#ffd84d", fontWeight: 400, textAlign: "center", html: "3" },
      { id: "t6", left: 90, top: 1620, width: 1060, fontFamily: "'DM Sans'", fontSize: 48, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "19 March · 18:30 · Nominate by 26 February" }
    ]
  },
  {
    id: "ref-save-the-date-may-27",
    name: "Save the Date — MAY 27",
    category: "Events",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#2438d8",
    isReference: true,
    svgInner: `<rect x="170" y="560" width="900" height="900" fill="#ffffff" rx="60"/><path d="M170 620a60 60 0 0 1 60 -60H1010a60 60 0 0 1 60 60V790H170Z" fill="#ff5a36" stroke="none" stroke-width="0" /><rect x="340" y="500" width="56" height="160" fill="#14141f" rx="28"/><rect x="844" y="500" width="56" height="160" fill="#14141f" rx="28"/><rect x="170" y="1380" width="900" height="80" fill="#ffd84d" />`,
    texts: [
      { id: "t1", left: 80, top: 120, width: 1100, fontFamily: "'Archivo Black'", fontSize: 150, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Save the<br>date." },
      { id: "t2", left: 170, top: 645, width: 900, fontFamily: "'Archivo Black'", fontSize: 90, color: "#ffffff", fontWeight: 400, textAlign: "center", letterSpacing: ".2em", html: "MAY" },
      { id: "t3", left: 170, top: 800, width: 900, fontFamily: "'Archivo Black'", fontSize: 500, color: "#14141f", fontWeight: 400, textAlign: "center", lineHeight: 1.1, html: "27" },
      { id: "t4", left: 90, top: 1540, width: 1060, fontFamily: "'DM Sans'", fontSize: 52, color: "#ffffff", fontWeight: 700, lineHeight: 1.35, html: "Annual General Meeting<br>10:00 · Head office and online" }
    ]
  },
  {
    id: "ref-northbridge-volunteers",
    name: "Northbridge Volunteers — Show up. Give back.",
    category: "Events",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#0f6b4f",
    isReference: true,
    svgInner: `<circle cx="620" cy="1010" r="470" fill="#ffd84d" /><circle cx="380" cy="920" r="60" fill="#14141f" /><path d="M275 1120v-25a105 105 0 0 1 210 0v25Z" fill="#14141f" stroke="none" stroke-width="0" /><circle cx="620" cy="830" r="72.0" fill="#ffffff" /><path d="M494.0 1070.0v-30.0a126.0 126.0 0 0 1 252.0 0v30.0Z" fill="#ffffff" stroke="none" stroke-width="0" /><circle cx="860" cy="920" r="60" fill="#14141f" /><path d="M755 1120v-25a105 105 0 0 1 210 0v25Z" fill="#14141f" stroke="none" stroke-width="0" /><circle cx="500" cy="1120" r="66.0" fill="#ff5a36" /><path d="M384.5 1340.0v-27.500000000000004a115.50000000000001 115.50000000000001 0 0 1 231.00000000000003 0v27.500000000000004Z" fill="#ff5a36" stroke="none" stroke-width="0" /><circle cx="750" cy="1120" r="66.0" fill="#2438d8" /><path d="M634.5 1340.0v-27.500000000000004a115.50000000000001 115.50000000000001 0 0 1 231.00000000000003 0v27.500000000000004Z" fill="#2438d8" stroke="none" stroke-width="0" />`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Northbridge volunteers" },
      { id: "t2", left: 80, top: 180, width: 1100, fontFamily: "'Archivo Black'", fontSize: 150, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Show up.<br>Give back." },
      { id: "t3", left: 90, top: 1560, width: 1060, fontFamily: "'DM Sans'", fontSize: 52, color: "#ffffff", fontWeight: 700, lineHeight: 1.35, html: "Community day · 20 February<br>Sign up with your team lead" }
    ]
  },
  {
    id: "ref-agm-editorial-towers",
    name: "Annual General Meeting — Editorial Architecture",
    category: "Events",
    style: "Editorial Data",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#e8e4dc",
    isReference: true,
    svgInner: `<rect x="560" y="854" width="240" height="900" fill="#1c2a36" /><rect x="594" y="854" width="2" height="900" fill="#9fb3c4" opacity=".35"/><rect x="628" y="854" width="2" height="900" fill="#9fb3c4" opacity=".35"/><rect x="662" y="854" width="2" height="900" fill="#9fb3c4" opacity=".35"/><rect x="696" y="854" width="2" height="900" fill="#9fb3c4" opacity=".35"/><rect x="730" y="854" width="2" height="900" fill="#9fb3c4" opacity=".35"/><rect x="764" y="854" width="2" height="900" fill="#9fb3c4" opacity=".35"/><rect x="560" y="900" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="946" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="992" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1038" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1084" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1130" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1176" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1222" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1268" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1314" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1360" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1406" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1452" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1498" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1544" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1590" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1636" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="560" y="1682" width="240" height="2" fill="#9fb3c4" opacity=".35"/><rect x="820" y="574" width="330" height="1180" fill="#2f4554" /><rect x="854" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="888" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="922" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="956" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="990" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="1024" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="1058" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="1092" y="574" width="2" height="1180" fill="#c6d4de" opacity=".35"/><rect x="820" y="620" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="666" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="712" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="758" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="804" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="850" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="896" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="942" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="988" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1034" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1080" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1126" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1172" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1218" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1264" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1310" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1356" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1402" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1448" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1494" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1540" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1586" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1632" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="820" y="1678" width="330" height="2" fill="#c6d4de" opacity=".35"/><rect x="330" y="1194" width="210" height="560" fill="#8b9aa3" /><rect x="364" y="1194" width="2" height="560" fill="#fff" opacity=".35"/><rect x="398" y="1194" width="2" height="560" fill="#fff" opacity=".35"/><rect x="432" y="1194" width="2" height="560" fill="#fff" opacity=".35"/><rect x="466" y="1194" width="2" height="560" fill="#fff" opacity=".35"/><rect x="500" y="1194" width="2" height="560" fill="#fff" opacity=".35"/><rect x="330" y="1240" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1286" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1332" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1378" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1424" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1470" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1516" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1562" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1608" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1654" width="210" height="2" fill="#fff" opacity=".35"/><rect x="330" y="1700" width="210" height="2" fill="#fff" opacity=".35"/><rect x="0" y="1560" width="1240" height="194" fill="#0f1a23" />`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 900, fontFamily: "'DM Sans'", fontSize: 26, color: "#8a5a2b", fontWeight: 700, letterSpacing: ".24em", textTransform: "uppercase", html: "Northbridge Group" },
      { id: "t2", left: 84, top: 160, width: 1000, fontFamily: "Lora", fontSize: 150, color: "#0f1a23", fontWeight: 400, lineHeight: 1.08, html: "Annual<br>General<br>Meeting" },
      { id: "t3", left: 90, top: 700, width: 330, fontFamily: "'DM Sans'", fontSize: 34, color: "#0f1a23", fontWeight: 400, lineHeight: 1.5, html: "Shareholders are invited to review the year and vote." },
      { id: "t4", left: 90, top: 1600, width: 1000, fontFamily: "'DM Sans'", fontSize: 54, color: "#fff", fontWeight: 700, lineHeight: 1.08, html: "27 May 2027 · 10:00" },
      { id: "t5", left: 90, top: 1680, width: 1000, fontFamily: "'DM Sans'", fontSize: 28, color: "#c6d4de", fontWeight: 400, lineHeight: 1.08, html: "Head office auditorium and online" }
    ]
  }
];

/**
 * 8 brand-new ORIGINAL designs inspired directly by the two reference styles:
 * Style A (Bold Swiss Geometric) & Style B (Editorial Architectural & Data).
 */
const GENERATED_ORIGINAL_DESIGNS: VectorArtboardDesign[] = [
  // ── Style A: Bold Swiss Geometric (4 new) ──────────────────────────────
  {
    id: "gen-swiss-product-roadmap",
    name: "Product Roadmap — Ship what matters",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#0f6b4f",
    svgInner: `<rect x="1080" y="210" width="700" height="170" fill="#ffd84d" rx="36"/><rect x="1150" y="455" width="630" height="170" fill="#ffffff" rx="36"/><rect x="1220" y="700" width="560" height="170" fill="#14141f" rx="36"/><circle cx="1165" cy="295" r="34" fill="#14141f"/><circle cx="1235" cy="540" r="34" fill="#ff5a36"/><circle cx="1305" cy="785" r="34" fill="#ffd84d"/><rect x="1230" y="279" width="380" height="32" fill="#14141f" rx="16"/><rect x="1300" y="524" width="320" height="32" fill="#14141f" rx="16"/><rect x="1370" y="769" width="270" height="32" fill="#ffd84d" rx="16"/>`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 820, fontFamily: "'DM Sans'", fontSize: 44, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Product roadmap 2027" },
      { id: "t2", left: 110, top: 270, width: 920, fontFamily: "'Archivo Black'", fontSize: 160, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Ship<br>what<br>matters." },
      { id: "t3", left: 120, top: 880, width: 920, fontFamily: "'DM Sans'", fontSize: 42, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Q1 Core · Q2 Mobile · Q3 Global" }
    ]
  },
  {
    id: "gen-swiss-town-hall",
    name: "Quarterly Town Hall — Open floor",
    category: "Events",
    style: "Bold Swiss",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#2438d8",
    svgInner: `<rect x="260" y="780" width="720" height="620" fill="#14141f" rx="54"/><rect x="330" y="850" width="580" height="330" fill="#ffd84d" rx="28"/><circle cx="620" cy="1015" r="88" fill="#14141f"/><path d="M590 965L680 1015L590 1065Z" fill="#ffd84d"/><rect x="460" y="1430" width="320" height="38" fill="#ffffff" rx="19"/><rect x="330" y="1235" width="380" height="30" fill="#ffffff" rx="15"/><rect x="330" y="1290" width="240" height="30" fill="#ff5a36" rx="15"/>`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 1000, fontFamily: "'DM Sans'", fontSize: 40, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Quarterly town hall" },
      { id: "t2", left: 80, top: 190, width: 1100, fontFamily: "'Archivo Black'", fontSize: 165, color: "#ffffff", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em", html: "Open<br>floor." },
      { id: "t3", left: 90, top: 1550, width: 1060, fontFamily: "'DM Sans'", fontSize: 48, color: "#ffd84d", fontWeight: 700, lineHeight: 1.35, html: "Live Q&A · 14 March · 12:00<br>Submit questions by Wednesday" }
    ]
  },
  {
    id: "gen-swiss-innovation-day",
    name: "Innovation Lab Day — Build tomorrow",
    category: "Events",
    style: "Bold Swiss",
    formatLabel: "4:5 Social",
    width: 1080,
    height: 1350,
    background: "#ff5a36",
    svgInner: `<circle cx="540" cy="790" r="290" fill="#ffd84d"/><polygon points="540,560 620,760 540,760 540,1020 460,820 540,820" fill="#14141f"/><rect x="110" y="1090" width="860" height="140" fill="#14141f" rx="32"/>`,
    texts: [
      { id: "t1", left: 80, top: 80, width: 920, fontFamily: "'DM Sans'", fontSize: 36, color: "#14141f", fontWeight: 700, lineHeight: 1.35, html: "Innovation lab day" },
      { id: "t2", left: 75, top: 165, width: 940, fontFamily: "'Archivo Black'", fontSize: 136, color: "#ffffff", fontWeight: 400, lineHeight: 0.98, letterSpacing: "-.01em", html: "Build<br>tomorrow." },
      { id: "t3", left: 110, top: 1134, width: 860, fontFamily: "'DM Sans'", fontSize: 42, color: "#ffd84d", fontWeight: 800, textAlign: "center", html: "09 April · Studio Hall A · RSVP" }
    ]
  },
  {
    id: "gen-swiss-milestone-100k",
    name: "Customer Milestone — 100K active teams",
    category: "Corporate",
    style: "Bold Swiss",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#ffffff",
    svgInner: `<rect x="1080" y="0" width="840" height="1080" fill="#14141f"/><circle cx="1500" cy="540" r="280" fill="#ff5a36"/><circle cx="1500" cy="540" r="170" fill="#ffd84d"/><circle cx="1500" cy="540" r="76" fill="#2438d8"/>`,
    texts: [
      { id: "t1", left: 120, top: 130, width: 800, fontFamily: "'DM Sans'", fontSize: 44, color: "#2438d8", fontWeight: 700, lineHeight: 1.35, html: "Milestone reached" },
      { id: "t2", left: 110, top: 270, width: 900, fontFamily: "'Archivo Black'", fontSize: 230, color: "#14141f", fontWeight: 400, lineHeight: 0.98, letterSpacing: "-.02em", html: "100K<br>teams." },
      { id: "t3", left: 120, top: 855, width: 860, fontFamily: "'DM Sans'", fontSize: 42, color: "#14141f", fontWeight: 600, lineHeight: 1.35, html: "Building together across 42 countries." }
    ]
  },

  // ── Style B: Editorial Architectural & Data (4 new) ───────────────────
  {
    id: "gen-ed-investor-outlook",
    name: "Investor Outlook 2027 — Steady horizon",
    category: "Corporate",
    style: "Editorial Data",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#071a30",
    svgInner: `<defs><linearGradient id="invFill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5ef2c2" stop-opacity="0.38"/><stop offset="1" stop-color="#071a30" stop-opacity="0"/></linearGradient></defs><rect x="960" y="250" width="840" height="1" fill="#2b4a6b"/><rect x="960" y="420" width="840" height="1" fill="#2b4a6b"/><rect x="960" y="590" width="840" height="1" fill="#2b4a6b"/><rect x="960" y="760" width="840" height="1" fill="#2b4a6b"/><path d="M980 730 C1140 690, 1260 560, 1420 510 C1560 465, 1660 320, 1780 265 L1780 760 L980 760 Z" fill="url(#invFill)"/><path d="M980 730 C1140 690, 1260 560, 1420 510 C1560 465, 1660 320, 1780 265" fill="none" stroke="#5ef2c2" stroke-width="6"/><circle cx="1780" cy="265" r="12" fill="#ffd166"/>`,
    texts: [
      { id: "t1", left: 120, top: 120, width: 760, fontFamily: "'DM Sans'", fontSize: 26, color: "#ffd166", fontWeight: 700, letterSpacing: ".24em", textTransform: "uppercase", html: "Investor briefing · 2027" },
      { id: "t2", left: 112, top: 200, width: 800, fontFamily: "Lora", fontSize: 112, color: "#ffffff", fontWeight: 500, lineHeight: 1.06, html: "Steady<br>horizon" },
      { id: "t3", left: 116, top: 530, width: 680, fontFamily: "Montserrat", fontSize: 158, color: "#5ef2c2", fontWeight: 200, lineHeight: 1.05, html: "3.4×" },
      { id: "t4", left: 120, top: 750, width: 700, fontFamily: "'DM Sans'", fontSize: 32, color: "#b7c9dd", fontWeight: 400, lineHeight: 1.35, html: "Projected recurring margin expansion" },
      { id: "t5", left: 120, top: 920, width: 820, fontFamily: "'DM Sans'", fontSize: 28, color: "#ffffff", fontWeight: 600, html: "Full deck · investors.northbridge.example" }
    ]
  },
  {
    id: "gen-ed-esg-report",
    name: "ESG Impact Report — Net zero pathway",
    category: "Corporate",
    style: "Editorial Data",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#e8e4dc",
    svgInner: `<rect x="90" y="960" width="1060" height="2" fill="#0f1a23" opacity=".2"/><rect x="90" y="1130" width="1060" height="2" fill="#0f1a23" opacity=".2"/><rect x="90" y="1300" width="1060" height="2" fill="#0f1a23" opacity=".2"/><rect x="130" y="1060" width="180" height="410" fill="#8b9aa3"/><rect x="390" y="940" width="180" height="530" fill="#2f4554"/><rect x="650" y="820" width="180" height="650" fill="#0f6b4f"/><rect x="910" y="690" width="180" height="780" fill="#0f1a23"/><rect x="0" y="1560" width="1240" height="194" fill="#0f6b4f"/>`,
    texts: [
      { id: "t1", left: 90, top: 90, width: 900, fontFamily: "'DM Sans'", fontSize: 26, color: "#0f6b4f", fontWeight: 700, letterSpacing: ".24em", textTransform: "uppercase", html: "Sustainability report" },
      { id: "t2", left: 84, top: 160, width: 1020, fontFamily: "Lora", fontSize: 136, color: "#0f1a23", fontWeight: 400, lineHeight: 1.05, html: "Net Zero<br>Pathway" },
      { id: "t3", left: 90, top: 510, width: 820, fontFamily: "'DM Sans'", fontSize: 34, color: "#2f4554", fontWeight: 400, lineHeight: 1.45, html: "Four-year emissions reduction verified across operations." },
      { id: "t4", left: 90, top: 1600, width: 1040, fontFamily: "'DM Sans'", fontSize: 52, color: "#ffffff", fontWeight: 700, html: "-42% Carbon Intensity by 2028" },
      { id: "t5", left: 90, top: 1678, width: 1040, fontFamily: "'DM Sans'", fontSize: 28, color: "#d6ece3", fontWeight: 400, html: "Annual environmental audit · Sample metrics" }
    ]
  },
  {
    id: "gen-ed-exec-summit",
    name: "Executive Summit — Leadership Forum",
    category: "Events",
    style: "Editorial Data",
    formatLabel: "A4 Poster",
    width: 1240,
    height: 1754,
    background: "#e8e4dc",
    svgInner: `<rect x="90" y="90" width="1060" height="1574" fill="none" stroke="#0f1a23" stroke-width="3" opacity=".35"/><rect x="140" y="920" width="960" height="2" fill="#8a5a2b"/><rect x="140" y="940" width="460" height="390" fill="#1c2a36"/><rect x="640" y="940" width="460" height="390" fill="#2f4554"/><rect x="140" y="1370" width="960" height="220" fill="#0f1a23"/>`,
    texts: [
      { id: "t1", left: 140, top: 160, width: 960, fontFamily: "'DM Sans'", fontSize: 26, color: "#8a5a2b", fontWeight: 700, letterSpacing: ".26em", textTransform: "uppercase", html: "By invitation only" },
      { id: "t2", left: 136, top: 245, width: 960, fontFamily: "Lora", fontSize: 138, color: "#0f1a23", fontWeight: 400, lineHeight: 1.06, html: "Executive<br>Leadership<br>Forum" },
      { id: "t3", left: 185, top: 1020, width: 370, fontFamily: "Lora", fontSize: 48, color: "#e8e4dc", fontWeight: 400, lineHeight: 1.2, html: "Strategy &<br>Capital" },
      { id: "t4", left: 685, top: 1020, width: 370, fontFamily: "Lora", fontSize: 48, color: "#e8e4dc", fontWeight: 400, lineHeight: 1.2, html: "AI &<br>Operations" },
      { id: "t5", left: 190, top: 1425, width: 860, fontFamily: "'DM Sans'", fontSize: 50, color: "#ffffff", fontWeight: 700, html: "12 June 2027 · Sandton" },
      { id: "t6", left: 190, top: 1505, width: 860, fontFamily: "'DM Sans'", fontSize: 28, color: "#c6d4de", fontWeight: 400, html: "Keynotes, roundtable dinner & private briefing" }
    ]
  },
  {
    id: "gen-ed-cashflow-brief",
    name: "Q1 Cashflow Brief — Operating discipline",
    category: "Corporate",
    style: "Editorial Data",
    formatLabel: "16:9 Slide",
    width: 1920,
    height: 1080,
    background: "#0f1a23",
    svgInner: `<rect x="1030" y="210" width="760" height="660" fill="#1c2a36" rx="18"/><rect x="1100" y="650" width="110" height="160" fill="#8b9aa3"/><rect x="1260" y="540" width="110" height="270" fill="#8b9aa3"/><rect x="1420" y="420" width="110" height="390" fill="#c6d4de"/><rect x="1580" y="290" width="110" height="520" fill="#ffd166"/><rect x="1030" y="810" width="760" height="2" fill="#9fb3c4" opacity=".5"/>`,
    texts: [
      { id: "t1", left: 120, top: 120, width: 780, fontFamily: "'DM Sans'", fontSize: 26, color: "#ffd166", fontWeight: 700, letterSpacing: ".24em", textTransform: "uppercase", html: "Treasury · Quarter 1" },
      { id: "t2", left: 112, top: 210, width: 840, fontFamily: "Lora", fontSize: 118, color: "#e8e4dc", fontWeight: 400, lineHeight: 1.06, html: "Operating<br>discipline" },
      { id: "t3", left: 116, top: 530, width: 740, fontFamily: "Montserrat", fontSize: 168, color: "#ffffff", fontWeight: 200, lineHeight: 1.05, html: "R840m" },
      { id: "t4", left: 120, top: 755, width: 740, fontFamily: "'DM Sans'", fontSize: 32, color: "#c6d4de", fontWeight: 400, html: "Free cash flow · Trailing 12 months (sample)" },
      { id: "t5", left: 120, top: 920, width: 840, fontFamily: "'DM Sans'", fontSize: 28, color: "#ffd166", fontWeight: 700, html: "Board pack · Confidential" }
    ]
  }
];

export const VECTOR_ARTBOARD_CATALOG: VectorArtboardDesign[] = [
  ...REFERENCE_DESIGNS,
  ...GENERATED_ORIGINAL_DESIGNS
];

export function extractSvgColors(svgInner: string): string[] {
  const matches = svgInner.match(/#[0-9a-fA-F]{3,6}\b/g) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of matches) {
    const low = raw.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      out.push(low);
    }
  }
  return out;
}

export function replaceSvgColor(svgInner: string, fromHex: string, toHex: string): string {
  const escaped = fromHex.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return svgInner.replace(new RegExp(escaped, "gi"), toHex);
}

/**
 * Exports a VectorArtboardDesign into the EXACT standalone HTML format:
 * <!doctype html>...<div class="d"><svg>...</svg><div class="t">...</div></div>
 */
export function exportVectorArtboardToHtml(design: VectorArtboardDesign): string {
  const textHtml = design.texts
    .map(t => {
      const styleParts = [
        `left:${Math.round(t.left)}px`,
        `top:${Math.round(t.top)}px`,
        `width:${Math.round(t.width)}px`,
        `font-family:${t.fontFamily}`,
        `font-size:${t.fontSize}px`,
        `color:${t.color}`,
        `font-weight:${t.fontWeight}`,
        t.lineHeight ? `line-height:${t.lineHeight}` : "",
        t.letterSpacing ? `letter-spacing:${t.letterSpacing}` : "",
        t.textAlign ? `text-align:${t.textAlign}` : "",
        t.textTransform && t.textTransform !== "none" ? `text-transform:${t.textTransform}` : ""
      ].filter(Boolean);
      return `<div class="t" style="${styleParts.join(";")};">${t.html}</div>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="${VECTOR_GOOGLE_FONTS_URL}">
<style>
*{margin:0;padding:0;box-sizing:border-box}
.d{position:relative;overflow:hidden}
.d>svg{position:absolute;left:0;top:0}
.t{position:absolute;line-height:1.08}
</style>
</head>
<body>
<div class="d" style="width:${design.width}px;height:${design.height}px;background:${design.background}">
<svg width="${design.width}" height="${design.height}" viewBox="0 0 ${design.width} ${design.height}">
${design.svgInner}
</svg>
${textHtml}
</div>
</body>
</html>`;
}
