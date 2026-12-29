/**
 * DRIX STUDIO — Freeform Poster Elements, Presets & Decorative SVG Library
 * Powers Phase 1 (Blank canvas presets), Phase 2 (Gradient/metallic text & background presets),
 * and Phase 3 (Insertable editable SVG ornaments, frames, patterns, and editorial props).
 */

import type { EventPosterFormat } from "@/lib/event-posters-20";

export type BlankPosterFormatPreset = {
  id: string;
  label: string;
  formatLabel: EventPosterFormat;
  width: number;
  height: number;
  desc: string;
};

export const BLANK_POSTER_FORMATS: BlankPosterFormatPreset[] = [
  { id: "4-5-editorial", label: "4:5 Editorial Poster", formatLabel: "4:5", width: 800, height: 1000, desc: "Magazine, birthday & wedding" },
  { id: "4-5-social", label: "4:5 Social Flyer", formatLabel: "4:5", width: 1080, height: 1350, desc: "Instagram & Facebook feed" },
  { id: "a3-print", label: "A3 Print Poster", formatLabel: "A3", width: 1240, height: 1754, desc: "High-res gala & event print" },
  { id: "9-16-story", label: "9:16 Story / Reel", formatLabel: "9:16", width: 1080, height: 1920, desc: "WhatsApp, TikTok & IG Story" },
  { id: "1-1-square", label: "1:1 Square Post", formatLabel: "1:1", width: 1080, height: 1080, desc: "Albums, promos & square ads" },
  { id: "16-9-landscape", label: "16:9 Landscape", formatLabel: "16:9", width: 1920, height: 1080, desc: "YouTube thumbnail & screens" }
];

export type BackgroundPreset = {
  id: string;
  label: string;
  value: string;
};

export const POSTER_BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: "cream", label: "Editorial Cream", value: "#e9e2d6" },
  { id: "obsidian", label: "Obsidian Black", value: "#0b0b0c" },
  { id: "gold-night", label: "Noir Gold", value: "#060504" },
  { id: "emerald", label: "Emerald Radial", value: "radial-gradient(ellipse at 50% 30%,#1f6b55,#062a21 52%,#01100c)" },
  { id: "cyber-blue", label: "Cyber Blue", value: "radial-gradient(circle at 50% 38%,#2f5bff,#0a1570 55%,#02041f)" },
  { id: "burgundy", label: "Burgundy Wine", value: "linear-gradient(160deg,#6b1530,#1c030b)" },
  { id: "pastel-aura", label: "Pastel Aura", value: "radial-gradient(circle at 15% 20%,#ffb3d9 0,transparent 38%),radial-gradient(circle at 85% 30%,#a9c8ff 0,transparent 42%),radial-gradient(circle at 40% 90%,#ffd9a0 0,transparent 45%),#e7dcff" },
  { id: "terracotta", label: "Terracotta", value: "#a9482b" },
  { id: "poster-yellow", label: "Bold Yellow", value: "#f5d000" },
  { id: "kraft", label: "Kraft Paper", value: "#b98f62" },
  { id: "midnight", label: "Celestial Navy", value: "#0a1030" },
  { id: "crimson", label: "DRIX Crimson", value: "linear-gradient(155deg,#a31227,#24060d)" }
];

export type TextGradientPreset = {
  id: string;
  label: string;
  css: string;
};

export const TEXT_GRADIENT_PRESETS: TextGradientPreset[] = [
  { id: "liquid-gold", label: "Liquid Gold", css: "linear-gradient(115deg,#8a5f17,#fff0b5 25%,#c79534 45%,#fff6c8 65%,#9a6a1c 85%,#f1d27a)" },
  { id: "rose-gold", label: "Rose Gold", css: "linear-gradient(100deg,#b9825a,#ffe4c8,#c8906a,#fff0e0)" },
  { id: "chrome", label: "Chrome Silver", css: "linear-gradient(180deg,#ffffff 0%,#b9d0ff 38%,#2b3f8f 52%,#e9f1ff 68%,#8aa4e8 100%)" },
  { id: "crimson-velvet", label: "Crimson Editorial", css: "linear-gradient(135deg,#ff6b7d 0%,#c4122f 50%,#4f0815 100%)" },
  { id: "neon-duo", label: "Neon Cyber", css: "linear-gradient(90deg,#ff4fb0,#7df9ff)" },
  { id: "sunset", label: "Sunset Flame", css: "linear-gradient(135deg,#ffe259,#ffa751 45%,#ff3b5c 100%)" },
  { id: "emerald-mint", label: "Emerald Luxe", css: "linear-gradient(135deg,#d8ffd8,#34d399 45%,#065f46 100%)" },
  { id: "obsidian-ink", label: "Soft Ink", css: "linear-gradient(180deg,#2d2926,#0b0b0c)" }
];

export type PosterPatternFill = {
  id: string;
  label: string;
  css: string;
};

export const POSTER_PATTERN_PRESETS: PosterPatternFill[] = [
  { id: "halftone", label: "Halftone Dots", css: "radial-gradient(rgba(0,0,0,0.28) 22%,transparent 24%) 0 0 / 18px 18px" },
  { id: "barcode", label: "Barcode Strip", css: "repeating-linear-gradient(90deg,#111 0 3px,transparent 3px 6px,#111 6px 7px,transparent 7px 11px)" },
  { id: "kraft-stripes", label: "Kraft Texture", css: "repeating-linear-gradient(12deg,rgba(255,255,255,0.08) 0 3px,transparent 3px 11px)" },
  { id: "graph-grid", label: "Editorial Grid", css: "linear-gradient(rgba(255,255,255,0.08) 1px,transparent 1px) 0 0 / 40px 40px,linear-gradient(90deg,rgba(255,255,255,0.08) 1px,transparent 1px) 0 0 / 40px 40px" },
  { id: "diag-stripes", label: "Diagonal Stripes", css: "repeating-linear-gradient(-45deg,rgba(255,255,255,0.12) 0 12px,transparent 12px 24px)" }
];

export type TextEffectStylePreset = {
  id: string;
  label: string;
  textShadow: string;
};

export const TEXT_SHADOW_PRESETS: TextEffectStylePreset[] = [
  { id: "none", label: "None", textShadow: "none" },
  { id: "soft", label: "Editorial Soft", textShadow: "0 14px 34px rgba(0,0,0,0.65)" },
  { id: "legible", label: "Caption Pop", textShadow: "0 2px 12px rgba(0,0,0,0.9)" },
  { id: "neon-pink", label: "Neon Pink", textShadow: "0 0 18px #ff0a8a, 0 0 36px #ff0a8a" },
  { id: "neon-cyan", label: "Neon Cyan", textShadow: "0 0 18px #00d5ff, 0 0 34px #00d5ff" },
  { id: "comic-hard", label: "Hard Comic", textShadow: "8px 8px 0 #111111" },
  { id: "retro-offset", label: "Retro Gold", textShadow: "5px 5px 0 #f2b134" }
];

export const BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "soft-light",
  "hard-light",
  "color-dodge",
  "difference",
  "luminosity"
] as const;

export type BlendModeOption = (typeof BLEND_MODES)[number];

export const CLIP_SHAPE_PRESETS = [
  { id: "none", label: "None", css: "none" },
  { id: "circle", label: "Circle", css: "circle(50% at 50% 50%)" },
  { id: "diamond", label: "Diamond", css: "polygon(50% 0%,100% 50%,50% 100%,0% 50%)" },
  { id: "diag-right", label: "Diagonal Slash", css: "polygon(16% 0%,100% 0%,84% 100%,0% 100%)" },
  { id: "spotlight", label: "Spotlight Cone", css: "polygon(42% 0%,58% 0%,100% 100%,0% 100%)" },
  { id: "hexagon", label: "Hexagon", css: "polygon(25% 4%,75% 4%,100% 50%,75% 96%,25% 96%,0% 50%)" }
] as const;

export const MASK_FADE_PRESETS = [
  { id: "none", label: "None", css: "none" },
  { id: "bottom", label: "Bottom Fade", css: "linear-gradient(#000 68%, transparent 98%)" },
  { id: "top", label: "Top Fade", css: "linear-gradient(transparent 2%, #000 32%)" },
  { id: "radial", label: "Radial Vignette", css: "radial-gradient(ellipse 56% 56% at 50% 48%, #000 58%, transparent 100%)" },
  { id: "edges", label: "Soft Edges", css: "radial-gradient(circle at 50% 50%, #000 45%, transparent 100%)" }
] as const;

export type PosterElementCategory = "Luxury" | "Effects" | "Botanical & Sky" | "Retro & Comic" | "Editorial";

export type PosterElementDef = {
  id: string;
  name: string;
  category: PosterElementCategory;
  previewBg: string;
  /** Generates exact inline-styled HTML centered cleanly inside the target canvas size */
  buildHtml: (canvasW: number, canvasH: number, uid: string) => string;
  /** Miniature SVG/HTML preview markup for the Elements browser */
  previewHtml: string;
};

let uidCounter = 1;
export function nextElementUid(prefix = "el"): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

function buildStarfieldPaths(): string {
  const pts: Array<[number, number, number]> = [
    [60, 80, 2], [180, 140, 1.5], [290, 50, 3], [420, 120, 1.5], [560, 70, 2.5], [700, 160, 2],
    [120, 260, 2], [240, 310, 1.5], [380, 240, 2.5], [510, 290, 1.5], [640, 220, 3], [740, 320, 1.5],
    [80, 440, 3], [210, 490, 1.5], [340, 410, 2], [490, 460, 2.5], [620, 400, 1.5], [760, 480, 2],
    [140, 620, 2], [280, 670, 3], [430, 590, 1.5], [570, 650, 2], [690, 580, 2.5], [90, 790, 1.5],
    [220, 840, 2], [360, 780, 3], [520, 850, 1.5], [660, 790, 2], [740, 910, 2.5], [160, 940, 2]
  ];
  return pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff1c9"/>`).join("");
}

function buildSunburstSvgPaths(): string {
  const rays: string[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i * 10 * Math.PI) / 180;
    const x2 = Math.round(400 + Math.cos(a) * 620);
    const y2 = Math.round(400 + Math.sin(a) * 620);
    const sw = i % 2 === 0 ? 1.5 : 3;
    rays.push(`<path d="M400 400L${x2} ${y2}" stroke="#c9a24b" stroke-width="${sw}" opacity=".45"/>`);
  }
  return rays.join("");
}

const FLORAL_PATH_MARKUP = `<path d="M0 0Q130 20 260 150" stroke="#7f9378" stroke-width="3" fill="none"/><ellipse cx="0" cy="-22" rx="30" ry="11" transform="rotate(-35 0 -22)" fill="#7f9378"/><ellipse cx="17" cy="36" rx="30" ry="11" transform="rotate(35 17 36)" fill="#a7b59b"/><ellipse cx="34" cy="7" rx="30" ry="11" transform="rotate(-35 34 7)" fill="#7f9378"/><circle cx="34" cy="29" r="17" fill="#e7b7ab"/><circle cx="34" cy="29" r="6" fill="#b98a3e"/><ellipse cx="51" cy="66" rx="30" ry="11" transform="rotate(35 51 66)" fill="#a7b59b"/><ellipse cx="68" cy="36" rx="30" ry="11" transform="rotate(-35 68 36)" fill="#7f9378"/><ellipse cx="102" cy="62" rx="30" ry="11" transform="rotate(-35 102 62)" fill="#7f9378"/><ellipse cx="119" cy="118" rx="30" ry="11" transform="rotate(35 119 118)" fill="#a7b59b"/><circle cx="119" cy="96" r="17" fill="#e7b7ab"/><circle cx="119" cy="96" r="6" fill="#b98a3e"/><ellipse cx="153" cy="139" rx="30" ry="11" transform="rotate(35 153 139)" fill="#a7b59b"/><ellipse cx="204" cy="117" rx="30" ry="11" transform="rotate(-35 204 117)" fill="#7f9378"/><circle cx="204" cy="139" r="17" fill="#e7b7ab"/><circle cx="204" cy="139" r="6" fill="#b98a3e"/><ellipse cx="255" cy="171" rx="30" ry="11" transform="rotate(35 255 171)" fill="#a7b59b"/>`;

export const POSTER_ELEMENTS_LIBRARY: PosterElementDef[] = [
  {
    id: "sunburst-rays",
    name: "Art Deco Sunburst",
    category: "Luxury",
    previewBg: "#0b0b0c",
    previewHtml: `<svg viewBox="0 0 800 800" width="100%" height="100%">${buildSunburstSvgPaths()}<circle cx="400" cy="400" r="150" fill="#171410" stroke="#e3c173" stroke-width="10"/></svg>`,
    buildHtml: (w, h) => {
      const size = Math.round(Math.min(w, h) * 0.92);
      const l = Math.round((w - size) / 2);
      const t = Math.round((h - size) / 2);
      return `<div data-svg-layer="true" style="position:absolute;left:${l}px;top:${t}px;width:${size}px;height:${size}px;overflow:hidden;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid meet">${buildSunburstSvgPaths()}<circle cx="400" cy="400" r="210" fill="none" stroke="#e3c173" stroke-width="6"/><circle cx="400" cy="400" r="236" fill="none" stroke="#e3c173" stroke-width="2"/></svg></div>`;
    }
  },
  {
    id: "double-gold-frame",
    name: "Double Gold Frame",
    category: "Luxury",
    previewBg: "#0f1f1a",
    previewHtml: `<svg viewBox="0 0 100 120" width="100%" height="100%"><rect x="10" y="10" width="80" height="100" fill="none" stroke="#e3c173" stroke-width="2.5"/><rect x="16" y="16" width="68" height="88" fill="none" stroke="#e3c173" stroke-width="1.2"/></svg>`,
    buildHtml: (w, h) => {
      const pad = Math.round(Math.min(w, h) * 0.05);
      return `<div data-svg-layer="true" style="position:absolute;left:${pad}px;top:${pad}px;width:${w - pad * 2}px;height:${h - pad * 2}px;box-sizing:border-box;border:3px solid #e3c173;box-shadow:inset 0 0 0 12px transparent,inset 0 0 0 14px #e3c173;background:transparent;"></div>`;
    }
  },
  {
    id: "royal-arch-frame",
    name: "Royal Wedding Arch",
    category: "Luxury",
    previewBg: "#06291f",
    previewHtml: `<svg viewBox="0 0 800 1000" width="100%" height="100%"><g fill="none" stroke="#d8b36a"><path d="M110 940V330C110 190 250 170 400 60C550 170 690 190 690 330V940Z" stroke-width="14"/><path d="M150 905V350C150 230 270 210 400 115C530 210 650 230 650 350V905Z" stroke-width="6"/></g></svg>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.82);
      const eh = Math.round(h * 0.88);
      return `<div data-svg-layer="true" style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:${Math.round((h - eh) / 2)}px;width:${ew}px;height:${eh}px;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 800 1000" preserveAspectRatio="none"><g fill="none" stroke="#d8b36a"><path d="M40 960V320C40 180 220 150 400 40C580 150 760 180 760 320V960Z" stroke-width="6"/><path d="M68 932V334C68 210 235 182 400 80C565 182 732 210 732 334V932Z" stroke-width="2.5"/></g></svg></div>`;
    }
  },
  {
    id: "gold-ribbon",
    name: "Liquid Gold Ribbon",
    category: "Luxury",
    previewBg: "#060504",
    previewHtml: `<svg viewBox="0 0 800 400" width="100%" height="100%"><defs><linearGradient id="pv-gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d4710"/><stop offset=".35" stop-color="#ffe9a6"/><stop offset=".6" stop-color="#a97a22"/><stop offset="1" stop-color="#fff4c4"/></linearGradient></defs><path d="M-20 220C180 80 340 320 520 190S720 60 840 180" fill="none" stroke="url(#pv-gold)" stroke-width="38"/><path d="M-20 270C180 130 340 370 520 240S720 110 840 230" fill="none" stroke="url(#pv-gold)" stroke-width="10" opacity=".8"/></svg>`,
    buildHtml: (w, h, uid) => {
      const eh = Math.round(h * 0.34);
      const t = Math.round(h * 0.56);
      const gid = `gold-${uid}`;
      return `<div data-svg-layer="true" style="position:absolute;left:0px;top:${t}px;width:${w}px;height:${eh}px;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 800 320" preserveAspectRatio="none"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#6d4710"/><stop offset=".3" stop-color="#ffe9a6"/><stop offset=".55" stop-color="#a97a22"/><stop offset=".8" stop-color="#fff4c4"/><stop offset="1" stop-color="#7a5214"/></linearGradient></defs><path d="M-50 170C150 20 300 300 500 170S750 20 870 150" fill="none" stroke="url(#${gid})" stroke-width="40"/><path d="M-50 218C150 68 300 348 500 218S750 68 870 198" fill="none" stroke="url(#${gid})" stroke-width="10" opacity=".8"/><path d="M-50 250C150 100 300 380 500 250S750 100 870 230" fill="none" stroke="url(#${gid})" stroke-width="3" opacity=".55"/></svg></div>`;
    }
  },
  {
    id: "gold-pedestal",
    name: "Gold Stage Pedestal",
    category: "Luxury",
    previewBg: "#062a21",
    previewHtml: `<svg viewBox="0 0 200 100" width="100%" height="100%"><ellipse cx="100" cy="60" rx="80" ry="24" fill="#c79534"/><ellipse cx="100" cy="48" rx="80" ry="24" fill="#1f6b55" stroke="#f3dc9d" stroke-width="3"/></svg>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.62);
      const eh = Math.round(ew * 0.24);
      return `<div data-svg-layer="true" style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:${Math.round(h * 0.72)}px;width:${ew}px;height:${eh}px;border-radius:50%;background:radial-gradient(#2c5a4a,#0b2b22);border:3px solid #f3dc9d;box-shadow:0 18px 0 0 #a97a22,0 28px 40px rgba(0,0,0,0.55);"></div>`;
    }
  },
  {
    id: "spotlight-cone",
    name: "Spotlight Beam",
    category: "Effects",
    previewBg: "#062a21",
    previewHtml: `<div style="width:100%;height:100%;background:linear-gradient(rgba(255,240,200,0.55),transparent);clip-path:polygon(40% 0,60% 0,100% 100%,0 100%)"></div>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.65);
      const eh = Math.round(h * 0.8);
      return `<div style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:0px;width:${ew}px;height:${eh}px;background:linear-gradient(rgba(255,240,200,0.28),transparent);clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);filter:blur(12px);"></div>`;
    }
  },
  {
    id: "glow-orb",
    name: "Aura Glow Orb",
    category: "Effects",
    previewBg: "#1a0b2e",
    previewHtml: `<div style="width:54px;height:54px;margin:auto;border-radius:50%;background:linear-gradient(145deg,#fff,#ff7ab8);box-shadow:0 0 22px #ff7ab8"></div>`,
    buildHtml: (w, h) => {
      const s = Math.round(Math.min(w, h) * 0.28);
      return `<div style="position:absolute;left:${Math.round((w - s) / 2)}px;top:${Math.round((h - s) / 2)}px;width:${s}px;height:${s}px;border-radius:50%;background:linear-gradient(145deg,#ffffff,#9d7bff);box-shadow:0 20px 50px rgba(157,123,255,0.45);"></div>`;
    }
  },
  {
    id: "glass-card",
    name: "Frosted Glass Card",
    category: "Effects",
    previewBg: "linear-gradient(135deg,#ff9ed2,#7b8cff)",
    previewHtml: `<div style="width:82%;height:62%;margin:auto;border-radius:12px;background:rgba(255,255,255,0.42);backdrop-filter:blur(10px);border:2px solid rgba(255,255,255,0.85)"></div>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.8);
      const eh = Math.round(h * 0.28);
      return `<div style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:${Math.round(h * 0.64)}px;width:${ew}px;height:${eh}px;box-sizing:border-box;border-radius:36px;background:rgba(255,255,255,0.36);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border:2px solid rgba(255,255,255,0.78);box-shadow:0 26px 56px rgba(40,18,80,0.22);"></div>`;
    }
  },
  {
    id: "cyber-orbits",
    name: "Cyber Orbit Rings",
    category: "Effects",
    previewBg: "#0a1570",
    previewHtml: `<svg viewBox="0 0 200 140" width="100%" height="100%"><ellipse cx="100" cy="70" rx="52" ry="18" fill="none" stroke="#9db8ff" stroke-width="2" transform="rotate(-18 100 70)"/><ellipse cx="100" cy="70" rx="72" ry="26" fill="none" stroke="#9db8ff" stroke-width="1.5" opacity=".7" transform="rotate(-18 100 70)"/><ellipse cx="100" cy="70" rx="90" ry="34" fill="none" stroke="#9db8ff" stroke-width="1" opacity=".45" transform="rotate(-18 100 70)"/></svg>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.95);
      const eh = Math.round(h * 0.5);
      return `<div data-svg-layer="true" style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:${Math.round((h - eh) / 2)}px;width:${ew}px;height:${eh}px;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid meet"><ellipse cx="400" cy="210" rx="200" ry="60" fill="none" stroke="#9db8ff" stroke-width="2" opacity=".6" transform="rotate(-16 400 210)"/><ellipse cx="400" cy="210" rx="260" ry="82" fill="none" stroke="#9db8ff" stroke-width="1.6" opacity=".48" transform="rotate(-16 400 210)"/><ellipse cx="400" cy="210" rx="320" ry="104" fill="none" stroke="#9db8ff" stroke-width="1.5" opacity=".36" transform="rotate(-16 400 210)"/><ellipse cx="400" cy="210" rx="380" ry="126" fill="none" stroke="#9db8ff" stroke-width="1.2" opacity=".24" transform="rotate(-16 400 210)"/></svg></div>`;
    }
  },
  {
    id: "floral-corner",
    name: "Botanical Floral Corner",
    category: "Botanical & Sky",
    previewBg: "#fbf7ef",
    previewHtml: `<svg viewBox="0 0 280 210" width="100%" height="100%"><g transform="translate(15 20) scale(0.85)">${FLORAL_PATH_MARKUP}</g></svg>`,
    buildHtml: (w) => {
      const s = Math.round(w * 0.36);
      return `<div data-svg-layer="true" style="position:absolute;left:20px;top:20px;width:${s}px;height:${Math.round(s * 0.78)}px;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 300 220"><g transform="translate(20 35)">${FLORAL_PATH_MARKUP}</g></svg></div>`;
    }
  },
  {
    id: "starfield-sky",
    name: "Starry Celestial Sky",
    category: "Botanical & Sky",
    previewBg: "#0a1030",
    previewHtml: `<svg viewBox="0 0 800 1000" width="100%" height="100%">${buildStarfieldPaths()}</svg>`,
    buildHtml: (w, h) => `<div data-svg-layer="true" style="position:absolute;left:0px;top:0px;width:${w}px;height:${h}px;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">${buildStarfieldPaths()}</svg></div>`
  },
  {
    id: "crescent-moon",
    name: "Celestial Gold Moon",
    category: "Botanical & Sky",
    previewBg: "#0a1030",
    previewHtml: `<svg viewBox="0 0 160 160" width="100%" height="100%"><path d="M88 26a56 56 0 1 0 46 86a44 44 0 1 1-46-86Z" fill="#e8c77d"/></svg>`,
    buildHtml: (w) => {
      const s = Math.round(w * 0.2);
      return `<div data-svg-layer="true" style="position:absolute;left:${Math.round(w * 0.7)}px;top:${Math.round(w * 0.08)}px;width:${s}px;height:${s}px;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 160 160"><path d="M88 26a56 56 0 1 0 46 86a44 44 0 1 1-46-86Z" fill="#e8c77d"/></svg></div>`;
    }
  },
  {
    id: "retro-rainbow",
    name: "Retro Rainbow Arch",
    category: "Retro & Comic",
    previewBg: "#f4e6c8",
    previewHtml: `<svg viewBox="0 0 200 140" width="100%" height="100%"><circle cx="100" cy="130" r="95" fill="#7a2e1d"/><circle cx="100" cy="130" r="80" fill="#c4452d"/><circle cx="100" cy="130" r="65" fill="#e8772e"/><circle cx="100" cy="130" r="50" fill="#f2b134"/><circle cx="100" cy="130" r="35" fill="#2f7f79"/></svg>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.92);
      const eh = Math.round(h * 0.56);
      return `<div data-svg-layer="true" style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:${Math.round(h * 0.14)}px;width:${ew}px;height:${eh}px;overflow:hidden;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 800 500" preserveAspectRatio="xMidYMax slice"><circle cx="400" cy="500" r="390" fill="#7a2e1d"/><circle cx="400" cy="500" r="340" fill="#c4452d"/><circle cx="400" cy="500" r="290" fill="#e8772e"/><circle cx="400" cy="500" r="240" fill="#f2b134"/><circle cx="400" cy="500" r="190" fill="#2f7f79"/></svg></div>`;
    }
  },
  {
    id: "comic-starburst",
    name: "Pop Art Starburst",
    category: "Retro & Comic",
    previewBg: "#21b0e8",
    previewHtml: `<svg viewBox="0 0 200 200" width="100%" height="100%"><polygon points="100,8 122,58 175,32 148,82 195,100 148,118 175,168 122,142 100,192 78,142 25,168 52,118 5,100 52,82 25,32 78,58" fill="#ffe21f" stroke="#111" stroke-width="5"/></svg>`,
    buildHtml: (w, h) => {
      const s = Math.round(Math.min(w, h) * 0.72);
      return `<div data-svg-layer="true" style="position:absolute;left:${Math.round((w - s) / 2)}px;top:${Math.round((h - s) / 2)}px;width:${s}px;height:${s}px;"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 200 200"><polygon points="100,8 122,58 175,32 148,82 195,100 148,118 175,168 122,142 100,192 78,142 25,168 52,118 5,100 52,82 25,32 78,58" fill="#ffe21f" stroke="#111" stroke-width="4"/></svg></div>`;
    }
  },
  {
    id: "tape-strip",
    name: "Masking Tape",
    category: "Editorial",
    previewBg: "#b98f62",
    previewHtml: `<div style="width:72%;height:20px;margin:auto;background:rgba(240,225,160,0.82);transform:rotate(-4deg)"></div>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.22);
      const eh = Math.round(ew * 0.27);
      return `<div style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:${Math.round(h * 0.14)}px;width:${ew}px;height:${eh}px;background:rgba(240,225,160,0.78);transform:rotate(-4deg);box-shadow:0 4px 10px rgba(0,0,0,0.18);"></div>`;
    }
  },
  {
    id: "sticky-note",
    name: "Sticky Note",
    category: "Editorial",
    previewBg: "#b98f62",
    previewHtml: `<div style="width:46px;height:46px;margin:auto;background:#ffe45c;transform:rotate(7deg);box-shadow:0 6px 12px rgba(0,0,0,0.3)"></div>`,
    buildHtml: (w, h) => {
      const s = Math.round(w * 0.28);
      return `<div style="position:absolute;left:${Math.round(w * 0.6)}px;top:${Math.round(h * 0.56)}px;width:${s}px;height:${s}px;background:#ffe45c;transform:rotate(7deg);box-shadow:0 14px 24px rgba(0,0,0,0.28);"></div>`;
    }
  },
  {
    id: "barcode",
    name: "Magazine Barcode",
    category: "Editorial",
    previewBg: "#e9e2d6",
    previewHtml: `<div style="width:78%;height:30px;margin:auto;background:repeating-linear-gradient(90deg,#111 0 2px,transparent 2px 5px,#111 5px 6px,transparent 6px 9px)"></div>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.2);
      const eh = Math.round(ew * 0.5);
      return `<div style="position:absolute;left:${Math.round(w * 0.74)}px;top:${Math.round(h * 0.87)}px;width:${ew}px;height:${eh}px;box-sizing:border-box;background:repeating-linear-gradient(90deg,#111 0 3px,transparent 3px 6px,#111 6px 7px,transparent 7px 11px);"></div>`;
    }
  },
  {
    id: "polaroid-frame",
    name: "Polaroid Photo Card",
    category: "Editorial",
    previewBg: "#b98f62",
    previewHtml: `<div style="width:44px;height:54px;margin:auto;background:#fbf8f0;padding:4px 4px 14px;transform:rotate(-5deg);box-shadow:0 8px 16px rgba(0,0,0,0.35)"><div style="width:100%;height:100%;background:#6e6259"></div></div>`,
    buildHtml: (w, h) => {
      const ew = Math.round(w * 0.58);
      const eh = Math.round(ew * 1.18);
      return `<div data-picture-slot style="position:absolute;left:${Math.round((w - ew) / 2)}px;top:${Math.round(h * 0.18)}px;width:${ew}px;height:${eh}px;box-sizing:border-box;background:#fbf8f0;border:20px solid #fbf8f0;border-bottom:84px solid #fbf8f0;box-shadow:0 22px 40px rgba(0,0,0,0.35);transform:rotate(-4deg);display:flex;align-items:center;justify-content:center;font:20px 'Space Mono',monospace;color:#555;overflow:hidden;">Drop photo</div>`;
    }
  }
];
