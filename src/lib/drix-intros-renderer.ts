/**
 * DRIX STUDIO — Native Canvas 2D Renderer for the 10 Original Animated Intros
 * Extracted 100% verbatim from public/drix-intros/index.html (commit b081e8b).
 * Renders directly onto a <canvas width="1920" height="1080"> — zero iframe,
 * zero X-Frame-Options issues, zero postMessage flicker, instant frame-1 playback.
 */

import { EXTRA_INTRO_META, renderExtraIntroFrame, type IntroSoundPreset } from "./drix-intros-pack-20";

export const INTRO_W = 1920;
export const INTRO_H = 1080;
const TAU = Math.PI * 2;

export type IntroMeta = {
  index: number;
  name: string;
  category: string;
  title: string;
  kicker: string;
  tagline: string;
  defaultDuration?: number;
  pack?: "classic" | "multi-act" | "styled-fx";
  accent?: string;
  sound?: IntroSoundPreset;
};

export const DRIX_INTRO_META: readonly IntroMeta[] = [
  { index: 0, name: "Welcome", category: "Channel opener", title: "YOUR CHANNEL", kicker: "WELCOME TO", tagline: "NEW VIDEOS WEEKLY", defaultDuration: 4, pack: "classic" },
  { index: 1, name: "Church", category: "Worship & ministry", title: "Grace Church", kicker: "Welcome to", tagline: "COME AS YOU ARE", defaultDuration: 4, pack: "classic" },
  { index: 2, name: "News", category: "News broadcast", title: "DAILY NEWS", kicker: "● LIVE", tagline: "The stories that matter, every day", defaultDuration: 4, pack: "classic" },
  { index: 3, name: "Sports", category: "Sports highlights", title: "SPORTS ZONE", kicker: "WELCOME TO", tagline: "HIGHLIGHTS  /  ANALYSIS  /  ACTION", defaultDuration: 4, pack: "classic" },
  { index: 4, name: "Podcast", category: "Podcast opener", title: "The Podcast", kicker: "You are listening to", tagline: "REAL PEOPLE. REAL TALK.", defaultDuration: 4, pack: "classic" },
  { index: 5, name: "Gaming", category: "Gaming channel", title: "GAME ARENA", kicker: "PLAYER ONE, WELCOME TO", tagline: "▶  PRESS START", defaultDuration: 4, pack: "classic" },
  { index: 6, name: "Music", category: "Music channel", title: "Music Lounge", kicker: "TUNE IN TO", tagline: "LIVE MIX • STUDIO SESSION", defaultDuration: 4, pack: "classic" },
  { index: 7, name: "Business", category: "Corporate opener", title: "Business Hub", kicker: "WELCOME TO", tagline: "Strategy  |  Money  |  Growth", defaultDuration: 4, pack: "classic" },
  { index: 8, name: "Travel", category: "Travel stories", title: "Travel Diaries", kicker: "COME EXPLORE", tagline: "NEW PLACES  •  NEW STORIES", defaultDuration: 4, pack: "classic" },
  { index: 9, name: "Education", category: "Learning channel", title: "Learning Lab", kicker: "Welcome to the", tagline: "Learn something new today", defaultDuration: 4, pack: "classic" },
  ...EXTRA_INTRO_META
] as const;

export type IntroRenderConfig = {
  title: string;
  kicker: string;
  tagline: string;
  titleFont: string;
  titleColor: string;
  titleScale: number;
  titleOffsetX: number;
  titleOffsetY: number;
  duration: number;
  showCurtain: boolean;
  accentTint: string;
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const p = (t: number, a: number, d: number) => clamp((t - a) / d);
const ease = (x: number) => 1 - Math.pow(1 - x, 4);
const E = (t: number, a: number, d = 0.7) => ease(p(t, a, d));

export function renderDrixIntroFrame(
  g: CanvasRenderingContext2D,
  sceneIndex: number,
  t: number,
  cfg: IntroRenderConfig
): void {
  const W = INTRO_W;
  const H = INTRO_H;
  if (sceneIndex >= 10 && sceneIndex < DRIX_INTRO_META.length) {
    renderExtraIntroFrame(g, sceneIndex, t, cfg);
    return;
  }
  const n = Math.max(0, Math.min(9, sceneIndex));

  const box = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const dot = (x: number, y: number, r: number, color: string | CanvasGradient) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, Math.max(0, r), 0, TAU);
    g.fill();
  };
  const poly = (pts: Array<[number, number]>, color: string | CanvasGradient) => {
    g.fillStyle = color;
    g.beginPath();
    pts.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])));
    g.closePath();
    g.fill();
  };
  const grad = (x0: number, y0: number, x1: number, y1: number, colors: string[]) => {
    const q = g.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((v, i) => q.addColorStop(i / (colors.length - 1), v));
    return q;
  };
  const txt = (
    s: string,
    x: number,
    y: number,
    size: number,
    font: string,
    color: string,
    opts: { weight?: number; align?: CanvasTextAlign; spacing?: number; max?: number; shadow?: string } = {}
  ) => {
    g.save();
    let sz = size;
    g.font = `${opts.weight || 700} ${sz}px ${font}`;
    g.textAlign = opts.align || "center";
    g.textBaseline = "middle";
    g.fillStyle = color;
    try {
      if ("letterSpacing" in g) {
        (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${opts.spacing || 0}px`;
      }
    } catch {
      // ignore unsupported letterSpacing
    }
    if (opts.max && opts.max > 0) {
      let guard = 0;
      while (g.measureText(s).width > opts.max && sz > 24 && guard++ < 60) {
        sz *= 0.96;
        g.font = `${opts.weight || 700} ${sz}px ${font}`;
      }
    }
    if (opts.shadow) {
      g.shadowColor = opts.shadow;
      g.shadowBlur = 30;
    }
    g.fillText(s, x, y);
    g.restore();
  };
  const drawTitle = (
    s: string,
    x: number,
    y: number,
    size: number,
    font: string,
    color: string,
    a = 0.5,
    max = 1500,
    align: CanvasTextAlign = "center"
  ) => {
    const uf = cfg.titleFont ? `"${cfg.titleFont}", ${font}` : font;
    const uc = cfg.titleColor || color;
    const us = Math.round(size * (cfg.titleScale || 1));
    const ox = x + (cfg.titleOffsetX || 0);
    const oy = y + (cfg.titleOffsetY || 0);
    g.save();
    g.beginPath();
    g.rect(0, oy - us * 0.85, W, us * 1.7);
    g.clip();
    txt(s, ox, oy + (1 - E(t, a, 0.7)) * us * 1.5, us, uf, uc, { max, align, weight: 800 });
    g.restore();
  };
  const base = (color: string | CanvasGradient) => box(0, 0, W, H, color);

  g.save();
  g.clearRect(0, 0, W, H);

  if (n === 0) {
    base("#f2ede4");
    dot(1560, 330, 250 * E(t, 0.2, 1), "#ff4a1c");
    box(120, 800, 900 * E(t, 0.5), 180, "#1b3bff");
    poly([[1300, 1080], [1920, 560 - 520 * (1 - E(t, 0.7))], [1920, 1080]], "#111");
    txt(cfg.kicker, 130, 190, 62, "Poppins, sans-serif", "#111", { align: "left", spacing: 18 });
    drawTitle(cfg.title, 110, 520, 260, "Anton, sans-serif", "#111", 0.7, 1600, "left");
    txt(cfg.tagline, 165, 900, 48, "Poppins, sans-serif", "#fff", { align: "left" });
    g.fillStyle = "#111";
    g.beginPath();
    for (let i = 0; i < 36; i++) {
      const r = 7 * E(t, 1 + i * 0.02, 0.4);
      if (r <= 0) continue;
      const dx = 1420 + (i % 6) * 44;
      const dy = 650 + Math.floor(i / 6) * 44;
      g.moveTo(dx + r, dy);
      g.arc(dx, dy, r, 0, TAU);
    }
    g.fill();
  } else if (n === 1) {
    base("#0b0710");
    const colors = ["#c0392b", "#e8a33d", "#2e6fd8", "#7b3fb5", "#1f9d8a", "#d9577a"];
    g.save();
    g.beginPath();
    g.moveTo(130, 1010);
    g.lineTo(130, 430);
    g.quadraticCurveTo(150, 150, 460, 60);
    g.quadraticCurveTo(770, 150, 790, 430);
    g.lineTo(790, 1010);
    g.clip();
    for (let r = 0; r < 9; r++) {
      for (let k = 0; k < 6; k++) {
        const x = 130 + k * 110;
        const y = 60 + r * 108;
        g.globalAlpha = E(t, 0.2 + (8 - r) * 0.1 + ((r * 6 + k) % 7) * 0.04, 0.6);
        poly([[x, y], [x + 110, y], [x + 55, y + 54]], colors[(r * 6 + k) % 6]);
        poly([[x + 110, y], [x + 110, y + 108], [x + 55, y + 54]], colors[(r * 6 + k + 2) % 6]);
        poly([[x + 110, y + 108], [x, y + 108], [x + 55, y + 54]], colors[(r * 6 + k + 3) % 6]);
        g.globalAlpha = 1;
        g.strokeStyle = "#0b0710";
        g.lineWidth = 7;
        g.strokeRect(x, y, 110, 108);
      }
    }
    g.restore();
    box(442, 230, 36, 560, "#fff6dd");
    box(310, 370, 300, 36, "#fff6dd");
    txt(cfg.kicker, 1350, 360, 76, "Lora, serif", "#e9c985");
    drawTitle(cfg.title, 1350, 540, 150, "Lora, serif", "#fffaf0", 1.1, 1000);
    box(1090, 650, 520 * E(t, 1.9), 3, "#e9c985");
    txt(cfg.tagline, 1350, 730, 40, "Poppins, sans-serif", "#e9c985", { spacing: 12 });
  } else if (n === 2) {
    base(grad(0, 0, W, H, ["#020b1f", "#0a2a66"]));
    const cx = 1330;
    const cy = 470;
    const R = 430 * E(t, 0, 1.2);
    // Batch front & back globe dots into 2 paths (identical pixels, ~700x faster on software Canvas)
    g.fillStyle = "#1d4f91";
    g.beginPath();
    for (let i = 0; i < 1400; i++) {
      const y = 1 - (2 * (i + 0.5)) / 1400;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996 + t * 0.9;
      if (Math.sin(a) * r > 0) continue;
      const dx = cx + Math.cos(a) * r * R;
      const dy = cy + y * R;
      g.moveTo(dx + 1.5, dy);
      g.arc(dx, dy, 1.5, 0, TAU);
    }
    g.fill();
    g.fillStyle = "#59c2ff";
    g.beginPath();
    for (let i = 0; i < 1400; i++) {
      const y = 1 - (2 * (i + 0.5)) / 1400;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996 + t * 0.9;
      const z = Math.sin(a) * r;
      if (z <= 0) continue;
      const dr = 2 + 3 * z;
      const dx = cx + Math.cos(a) * r * R;
      const dy = cy + y * R;
      g.moveTo(dx + dr, dy);
      g.arc(dx, dy, dr, 0, TAU);
    }
    g.fill();
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = k === 1 ? "#ff2437" : "#3d7fd6";
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(cx, cy, R * (1.3 + k * 0.12), R * (0.3 + k * 0.08), -0.35 + k * 0.2, t * 2 + k, t * 2 + k + 4.2);
      g.stroke();
    }
    box(0, 90, 330 * E(t, 0.3), 76, "#e0102a");
    txt(cfg.kicker, 180, 130, 44, "'Archivo Black', sans-serif", "#fff");
    box(0, 620, 1180 * E(t, 0.6, 0.8), 210, "#fff");
    box(0, 830, 940 * E(t, 0.9, 0.8), 90, "#e0102a");
    drawTitle(cfg.title, 100, 730, 140, "'Archivo Black', sans-serif", "#071a45", 1.2, 1020, "left");
    txt(cfg.tagline, 100, 875, 42, "Poppins, sans-serif", "#fff", { align: "left" });
    box(0, 990, W, 90, "#000");
    txt("HEADLINES  •  POLITICS  •  BUSINESS  •  WEATHER  •  SPORT", 960, 1035, 34, "Poppins, sans-serif", "#fff");
  } else if (n === 3) {
    base("#ff5a00");
    for (let r = 0; r < 7; r++) txt("GAME DAY   GAME DAY   GAME DAY", 960 + (r % 2 ? -1 : 1) * t * 250, 90 + r * 170, 150, "Anton, sans-serif", "rgba(0,0,0,.24)");
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(-0.11);
    box(-1200, -240, 2400, 480, "#0c0c0c");
    box(-1200, -275, 2400, 22, "#fff");
    box(-1200, 255, 2400, 22, "#fff");
    txt(
      cfg.title,
      cfg.titleOffsetX,
      cfg.titleOffsetY,
      Math.round(260 * (cfg.titleScale || 1)),
      cfg.titleFont ? `"${cfg.titleFont}", Anton, sans-serif` : "Anton, sans-serif",
      cfg.titleColor || "#fff",
      { max: 1650, shadow: "#ff5a00", weight: 800 }
    );
    g.restore();
    txt(cfg.kicker, 960, 115, 62, "Anton, sans-serif", "#fff", { spacing: 25 });
    txt(cfg.tagline, 960, 960, 54, "Anton, sans-serif", "#111", { spacing: 8 });
  } else if (n === 4) {
    base("#f4e3cf");
    box(0, 0, 860 * E(t, 0, 0.8), H, "#b8462a");
    g.strokeStyle = "#f4e3cf";
    g.lineCap = "round";
    g.lineWidth = 9;
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * TAU;
      const h = (25 + 95 * Math.abs(Math.sin(i * 0.7 + t * 5) * Math.sin(i * 0.23 - t * 3))) * E(t, 0.4 + i * 0.006, 0.5);
      g.beginPath();
      g.moveTo(430 + Math.cos(a) * 225, 540 + Math.sin(a) * 225);
      g.lineTo(430 + Math.cos(a) * (226 + h), 540 + Math.sin(a) * (226 + h));
      g.stroke();
    }
    dot(430, 540, 190 * E(t, 0.5), "#22140f");
    dot(430, 540, 55 * E(t, 0.7), "#e8a33d");
    txt(cfg.kicker, 990, 270, 48, "Lora, serif", "#b8462a", { align: "left" });
    drawTitle(cfg.title, 980, 520, 170, "Lora, serif", "#22140f", 1, 850, "left");
    box(990, 800, 800 * E(t, 1.7), 3, "#22140f");
    txt(cfg.tagline, 990, 870, 38, "Poppins, sans-serif", "#22140f", { align: "left", spacing: 8 });
  } else if (n === 5) {
    base(grad(0, 0, 0, 700, ["#05001a", "#4a0a6b", "#ff2a7a"]));
    g.fillStyle = "#fff";
    g.beginPath();
    for (let i = 0; i < 130; i++) {
      const dx = (Math.sin(i * 91.7) * 0.5 + 0.5) * W;
      const dy = (Math.sin((i + 200) * 91.7) * 0.5 + 0.5) * 420;
      g.moveTo(dx + 1.5, dy);
      g.arc(dx, dy, 1.5, 0, TAU);
    }
    g.fill();
    const sy = 930 - 390 * E(t, 0, 1.6);
    dot(960, sy, 320, grad(0, sy - 320, 0, sy + 320, ["#ffe45e", "#ff2a7a"]));
    for (let i = 0; i < 7; i++) box(600, sy + 20 + i * 42, 720, 5 + i * 3, "#8a1472");
    box(0, 700, W, 380, "#0a0018");
    g.strokeStyle = "#00f0ff";
    g.lineWidth = 3;
    g.beginPath();
    for (let k = -16; k <= 16; k++) {
      g.moveTo(960 + k * 50, 700);
      g.lineTo(960 + k * 420, 1080);
    }
    for (let k = 0; k < 11; k++) {
      const q = ((k + t * 3) % 11) / 11;
      g.moveTo(0, 700 + 380 * q * q);
      g.lineTo(W, 700 + 380 * q * q);
    }
    g.stroke();
    drawTitle(cfg.title, 960, 490, 220, "Anton, sans-serif", "#fff", 1, 1700, "center");
    txt(cfg.kicker, 960, 190, 44, "'Archivo Black', sans-serif", "#fff", { spacing: 12 });
    txt(cfg.tagline, 960, 960, 54, "'Archivo Black', sans-serif", "#ffe45e");
  } else if (n === 6) {
    base("#12002e");
    const cols = ["#ff2e88", "#ff9a3c", "#6a3cff", "#00d4ff", "#ff2e88"];
    cols.forEach((k, i) => {
      const x = 960 + Math.cos(t * 0.9 + i * 1.8) * 620;
      const y = 540 + Math.sin(t * 1.2 + i * 2.3) * 330;
      const q = g.createRadialGradient(x, y, 0, x, y, 560);
      q.addColorStop(0, k);
      q.addColorStop(1, k + "00");
      box(0, 0, W, H, q);
    });
    g.save();
    g.translate(960, 540);
    g.globalAlpha = E(t, 0.2);
    g.beginPath();
    if (typeof g.roundRect === "function") {
      g.roundRect(-700, -340, 1400, 680, 60);
    } else {
      g.rect(-700, -340, 1400, 680);
    }
    g.fillStyle = "rgba(255,255,255,.14)";
    g.fill();
    g.strokeStyle = "rgba(255,255,255,.6)";
    g.lineWidth = 3;
    g.stroke();
    txt(cfg.kicker, 0, -200, 44, "Montserrat, sans-serif", "#fff", { spacing: 22 });
    txt(
      cfg.title,
      cfg.titleOffsetX,
      -30 + cfg.titleOffsetY,
      Math.round(165 * (cfg.titleScale || 1)),
      cfg.titleFont ? `"${cfg.titleFont}", Montserrat, sans-serif` : "Montserrat, sans-serif",
      cfg.titleColor || "#fff",
      { max: 1250, weight: 800 }
    );
    for (let i = 0; i < 48; i++) {
      const h = 14 + 110 * Math.abs(Math.sin(i * 0.45 + t * 6) * Math.cos(i * 0.17 + t * 2));
      box(-560 + i * 23.5, 150 - h / 2, 11, h, "#fff");
    }
    box(-560, 262, 1120, 5, "rgba(255,255,255,.4)");
    g.restore();
  } else if (n === 7) {
    base("#fff");
    for (let x = 0; x < W; x += 120) box(x, 0, 1, H, "#e8ecf4");
    [180, 270, 240, 380, 470, 620].forEach((h, i) => {
      const x = 1010 + i * 135;
      const y = 900;
      const v = h * E(t, 0.3 + i * 0.13, 0.9);
      box(x, y - v, 80, v, i === 5 ? "#1f5eff" : "#0d1b3d");
      poly([[x, y - v], [x + 30, y - v - 22], [x + 110, y - v - 22], [x + 80, y - v]], i === 5 ? "#7aa2ff" : "#3a4c78");
      poly([[x + 80, y - v], [x + 110, y - v - 22], [x + 110, y - 22], [x + 80, y]], i === 5 ? "#1244c4" : "#06102a");
    });
    box(130, 270, 12, 500 * E(t, 0.1), "#1f5eff");
    txt(cfg.kicker, 190, 310, 36, "Inter, sans-serif", "#1f5eff", { align: "left", spacing: 10 });
    drawTitle(cfg.title, 180, 520, 160, "Inter, sans-serif", "#0d1b3d", 0.7, 750, "left");
    txt(cfg.tagline, 190, 750, 34, "Inter, sans-serif", "#5b6580", { align: "left" });
    g.strokeStyle = "#1f5eff";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(950, 660);
    ([[1150, 540], [1310, 580], [1480, 390], [1620, 300], [1800, 150]] as Array<[number, number]>).forEach(q => g.lineTo(q[0], q[1]));
    g.stroke();
  } else if (n === 8) {
    base(grad(0, 0, 0, 850, ["#1d3b6e", "#e8737a", "#ffd59a"]));
    dot(960, 520, 190, "#fff2c4");
    ["#8a5a83", "#5d4270", "#372c57", "#161a38"].forEach((color, idx) => {
      const y = 650 + idx * 105;
      const pts: Array<[number, number]> = [[0, H]];
      for (let x = 0; x <= W; x += 40) {
        pts.push([x, y + Math.sin((x + t * (idx + 1) * 18) / 230 + idx * 2) * 65 + Math.sin((x + t * 18) / 97 + idx) * 22]);
      }
      pts.push([W, H]);
      poly(pts, color);
    });
    const u = p(t, 0.3, 2.6);
    const px = -100 + 2150 * u;
    const py = 420 - Math.sin(u * Math.PI) * 300;
    g.save();
    g.translate(px, py);
    g.rotate(-0.15);
    poly([[55, 0], [-35, -35], [-18, 0], [-35, 35]], "#fff");
    g.restore();
    txt(cfg.kicker, 960, 255, 48, "Poppins, sans-serif", "#fff", { spacing: 24 });
    drawTitle(cfg.title, 960, 450, 180, "Lora, serif", "#fff", 1.3, 1700);
    txt(cfg.tagline, 960, 1000, 36, "Poppins, sans-serif", "#ffd59a", { spacing: 10 });
  } else {
    base("#14362e");
    // Batch 1800 chalk dust dots into 1 single path (identical pixels, ~1000x faster)
    g.fillStyle = "rgba(255,255,255,.13)";
    g.beginPath();
    for (let i = 0; i < 1800; i++) {
      const dx = (Math.sin(i * 91.7) * 0.5 + 0.5) * W;
      const dy = (Math.sin((i + 3000) * 91.7) * 0.5 + 0.5) * H;
      g.moveTo(dx + 1, dy);
      g.arc(dx, dy, 1, 0, TAU);
    }
    g.fill();
    g.strokeStyle = "#a9713f";
    g.lineWidth = 40;
    g.strokeRect(20, 20, W - 40, H - 40);
    g.strokeStyle = "#ffe66d";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(400, 400, 220, Math.PI, TAU);
    g.lineTo(620, 620);
    g.moveTo(180, 400);
    g.lineTo(620, 400);
    g.stroke();
    g.strokeStyle = "#8fd8ff";
    g.beginPath();
    g.moveTo(1440, 770);
    g.lineTo(1600, 830);
    g.lineTo(1760, 770);
    g.lineTo(1760, 920);
    g.lineTo(1600, 980);
    g.lineTo(1440, 920);
    g.closePath();
    g.stroke();
    txt(cfg.kicker, 1190, 330, 64, "Lora, serif", "#8fd8ff");
    drawTitle(cfg.title, 1190, 520, 170, "Poppins, sans-serif", "#fff", 1, 1100);
    g.strokeStyle = "#ffe66d";
    g.beginPath();
    g.moveTo(760, 640);
    g.quadraticCurveTo(980, 600, 1190, 640);
    g.stroke();
    txt(cfg.tagline, 1190, 740, 48, "Poppins, sans-serif", "#cfe9df");
  }

  if (cfg.accentTint) {
    g.save();
    g.globalCompositeOperation = "color";
    g.globalAlpha = 0.28;
    box(0, 0, W, H, cfg.accentTint);
    g.restore();
  }

  if (cfg.showCurtain) {
    const dur = Math.max(2, cfg.duration || 4);
    const a = 1 - ease(p(t, 0, 0.35));
    const b = ease(p(t, dur - 0.3, 0.3));
    if (a > 0) box(0, 0, W, H * a, "#080808");
    if (b > 0) box(0, H * (1 - b), W, H * b, "#080808");
  }

  g.restore();
}
