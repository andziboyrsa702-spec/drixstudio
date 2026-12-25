import type { IntroRenderConfig } from "./drix-intros-renderer";

const W = 1920;
const H = 1080;
const PI = Math.PI;
const TAU = PI * 2;

export type IntroSoundPreset = {
  bpm: number;
  root: number;
  chord: readonly number[];
  waveKind: "sine" | "soft" | "square";
  drums: boolean;
  hits: readonly number[];
};

export type ExtraIntroMeta = {
  index: number;
  name: string;
  category: string;
  title: string;
  kicker: string;
  tagline: string;
  defaultDuration: number;
  pack: "multi-act" | "styled-fx";
  accent: string;
  sound?: IntroSoundPreset;
};

export const EXTRA_INTRO_META: readonly ExtraIntroMeta[] = [
  // Pack A (10–19): 10-second Multi-Act Broadcast YouTube Intros (welcome-intros.html)
  { index: 10, name: "Grace Church 4-Act", category: "Multi-Act · Church", title: "Grace Community Church", kicker: "WELCOME TO", tagline: "Faith. Family. Hope.", defaultDuration: 10, pack: "multi-act", accent: "#e8b45a", sound: { bpm: 60, root: 220, chord: [0, 4, 7, 12], waveKind: "soft", drums: false, hits: [2.0, 3.5, 7.3] } },
  { index: 11, name: "Living Hope 4-Act", category: "Multi-Act · Church", title: "Living Hope Church", kicker: "WELCOME TO", tagline: "You belong here", defaultDuration: 10, pack: "multi-act", accent: "#ff9c6b", sound: { bpm: 68, root: 196, chord: [0, 4, 7, 11], waveKind: "soft", drums: false, hits: [2.4, 4.9, 7.3] } },
  { index: 12, name: "Metro News 4-Act", category: "Multi-Act · News", title: "METRO NEWS DESK", kicker: "WELCOME TO", tagline: "The stories that matter", defaultDuration: 10, pack: "multi-act", accent: "#e0243a", sound: { bpm: 120, root: 196, chord: [0, 7, 12, 7], waveKind: "square", drums: true, hits: [1.0, 2.4, 4.9, 7.3] } },
  { index: 13, name: "City Report 4-Act", category: "Multi-Act · News", title: "CITY REPORT", kicker: "WELCOME TO", tagline: "Your community, covered", defaultDuration: 10, pack: "multi-act", accent: "#1fc7b6", sound: { bpm: 118, root: 220, chord: [0, 3, 7, 10], waveKind: "sine", drums: true, hits: [2.4, 4.9, 7.3] } },
  { index: 14, name: "Match Zone 4-Act", category: "Multi-Act · Sports", title: "MATCH ZONE", kicker: "WELCOME TO", tagline: "Football without limits", defaultDuration: 10, pack: "multi-act", accent: "#b6f23a", sound: { bpm: 138, root: 110, chord: [0, 3, 7, 10], waveKind: "square", drums: true, hits: [1.28, 2.4, 4.9, 7.3] } },
  { index: 15, name: "Full Speed 4-Act", category: "Multi-Act · Sports", title: "FULL SPEED SPORTS", kicker: "WELCOME TO", tagline: "Every game. Every angle.", defaultDuration: 10, pack: "multi-act", accent: "#ff6a1f", sound: { bpm: 140, root: 123.5, chord: [0, 3, 7, 10], waveKind: "square", drums: true, hits: [1.2, 2.4, 4.9, 7.3] } },
  { index: 16, name: "Open Mic 4-Act", category: "Multi-Act · Podcast", title: "THE OPEN MIC", kicker: "WELCOME TO", tagline: "A podcast about real life", defaultDuration: 10, pack: "multi-act", accent: "#b57bff", sound: { bpm: 85, root: 174.6, chord: [0, 3, 7, 10], waveKind: "soft", drums: true, hits: [2.4, 4.9, 7.3] } },
  { index: 17, name: "Deep Talk 4-Act", category: "Multi-Act · Podcast", title: "DEEP TALK", kicker: "WELCOME TO", tagline: "Conversations that stay with you", defaultDuration: 10, pack: "multi-act", accent: "#5ad1ff", sound: { bpm: 82, root: 164.8, chord: [0, 4, 7, 11], waveKind: "soft", drums: true, hits: [2.4, 4.9, 7.3] } },
  { index: 18, name: "Life in Frames 4-Act", category: "Multi-Act · Vlog", title: "LIFE IN FRAMES", kicker: "WELCOME TO", tagline: "Vlogs, stories and more", defaultDuration: 10, pack: "multi-act", accent: "#ff4f7b", sound: { bpm: 102, root: 220, chord: [0, 4, 7, 9], waveKind: "soft", drums: true, hits: [2.4, 4.9, 7.3] } },
  { index: 19, name: "Creator Hub 4-Act", category: "Multi-Act · Tech", title: "CREATOR HUB", kicker: "WELCOME TO", tagline: "Make something today", defaultDuration: 10, pack: "multi-act", accent: "#ffb02e", sound: { bpm: 112, root: 261.6, chord: [0, 4, 7, 11], waveKind: "sine", drums: true, hits: [2.4, 4.9, 7.3] } },

  // Pack B (20–29): 10-second Styled FX Channel Intros (intros.py)
  { index: 20, name: "Church: Golden Light", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "WELCOME TO OUR CHURCH CHANNEL", tagline: "Sermons every Sunday", defaultDuration: 10, pack: "styled-fx", accent: "#be8c32", sound: { bpm: 60, root: 220, chord: [0, 4, 7, 12], waveKind: "soft", drums: false, hits: [2.0, 3.5] } },
  { index: 21, name: "News: Broadcast", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "BREAKING: WELCOME TO", tagline: "WELCOME TO MY YOUTUBE CHANNEL  •  FRESH STORIES EVERY WEEK  •  SUBSCRIBE FOR UPDATES  •  ", defaultDuration: 10, pack: "styled-fx", accent: "#c81020", sound: { bpm: 120, root: 196, chord: [0, 7, 12, 7], waveKind: "square", drums: true, hits: [1.0, 2.1] } },
  { index: 22, name: "Sports: Impact Slam", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "WELCOME TO", tagline: "THE GAME", defaultDuration: 10, pack: "styled-fx", accent: "#beff00", sound: { bpm: 140, root: 110, chord: [0, 3, 7, 10], waveKind: "square", drums: true, hits: [1.28, 2.28, 3.48] } },
  { index: 23, name: "Podcast: Audio Ring", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "WELCOME TO", tagline: "THE PODCAST", defaultDuration: 10, pack: "styled-fx", accent: "#ff5ac8", sound: { bpm: 85, root: 174.6, chord: [0, 3, 7, 10], waveKind: "soft", drums: true, hits: [1.6] } },
  { index: 24, name: "Gaming: Synthwave", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "WELCOME, PLAYER!", tagline: "PRESS SUBSCRIBE TO START", defaultDuration: 10, pack: "styled-fx", accent: "#ff008c", sound: { bpm: 128, root: 146.8, chord: [0, 3, 7, 12], waveKind: "square", drums: true, hits: [1.0, 2.0] } },
  { index: 25, name: "Cinema: Star Warp", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "WELCOME TO", tagline: "EVERY STORY BEGINS HERE", defaultDuration: 10, pack: "styled-fx", accent: "#78b4ff", sound: { bpm: 70, root: 98, chord: [0, 7, 12, 15], waveKind: "soft", drums: false, hits: [3.0] } },
  { index: 26, name: "Tech: Swiss Kinetic", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "WELCOME", tagline: "TO TECH", defaultDuration: 10, pack: "styled-fx", accent: "#1446ff", sound: { bpm: 110, root: 261.6, chord: [0, 4, 7, 11], waveKind: "sine", drums: true, hits: [1.2] } },
  { index: 27, name: "Travel: Sunrise", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "Welcome to the journey", tagline: "Explore with us", defaultDuration: 10, pack: "styled-fx", accent: "#e6503c", sound: { bpm: 100, root: 220, chord: [0, 4, 7, 9], waveKind: "soft", drums: true, hits: [3.3] } },
  { index: 28, name: "Kids: Bouncy Fun", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "WELCOME TO", tagline: "LEARNING FUN!", defaultDuration: 10, pack: "styled-fx", accent: "#ff4b6e", sound: { bpm: 125, root: 293.7, chord: [0, 4, 7, 4], waveKind: "sine", drums: true, hits: [0.5, 1.5, 3.0] } },
  { index: 29, name: "Vlog: Neon Brick", category: "Styled FX · 10s", title: "MY CHANNEL", kicker: "welcome to my", tagline: "YOUTUBE CHANNEL", defaultDuration: 10, pack: "styled-fx", accent: "#ff28a0", sound: { bpm: 90, root: 164.8, chord: [0, 3, 7, 10], waveKind: "soft", drums: true, hits: [1.2, 2.2, 3.4] } }
] as const;

const MULTI_ACT_SUBLINES = [
  "Sermons every Sunday",
  "Worship and teaching weekly",
  "Daily news updates",
  "New reports every weekday",
  "Highlights every weekend",
  "New videos twice a week",
  "New episodes on Mondays",
  "New episodes on Fridays",
  "New videos every week",
  "Tutorials every week"
];

const MULTI_ACT_TOPICS: readonly (readonly [string, string, string])[] = [
  ["SUNDAY SERMONS", "WORSHIP", "PRAYER"],
  ["WORSHIP", "BIBLE TEACHING", "COMMUNITY"],
  ["BREAKING NEWS", "INTERVIEWS", "WEATHER"],
  ["LOCAL STORIES", "BUSINESS", "SPORT"],
  ["HIGHLIGHTS", "MATCH PREVIEWS", "FAN TALK"],
  ["RESULTS", "ATHLETE STORIES", "ANALYSIS"],
  ["REAL STORIES", "GUESTS", "Q & A"],
  ["BIG QUESTIONS", "LONG TALKS", "LIVE EPISODES"],
  ["DAILY VLOGS", "TRAVEL", "BEHIND THE SCENES"],
  ["TUTORIALS", "REVIEWS", "CHALLENGES"]
];

// Deterministic pseudo-random particles (seeded once — zero flicker!)
const DOTS: Array<[number, number, number]> = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: 260 }, () => [rnd(), rnd(), rnd()]);
})();

const cl = (v: number) => Math.max(0, Math.min(1, v));
const p = (t: number, a: number, d: number) => cl((t - a) / d);
const out4 = (v: number) => 1 - Math.pow(1 - v, 4);
const out3 = (v: number) => 1 - Math.pow(1 - v, 3);
const io4 = (v: number) => (v < 0.5 ? 8 * v * v * v * v : 1 - Math.pow(-2 * v + 2, 4) / 2);
const back = (v: number) => 1 + 2.7 * Math.pow(v - 1, 3) + 1.7 * Math.pow(v - 1, 2);
const M = (a: number, b: number, k: number) => a + (b - a) * k;

function makeHelpers(x: CanvasRenderingContext2D) {
  const R = (a: number, b: number, w: number, h: number, f: string | CanvasGradient) => {
    x.fillStyle = f;
    x.fillRect(a, b, w, h);
  };
  const C = (a: number, b: number, r: number, f: string | null, s?: string, l = 2) => {
    x.beginPath();
    x.arc(a, b, Math.max(0, r), 0, TAU);
    if (f) { x.fillStyle = f; x.fill(); }
    if (s) { x.strokeStyle = s; x.lineWidth = l; x.stroke(); }
  };
  const L = (pts: Array<[number, number]>, s: string, l: number) => {
    x.beginPath();
    pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
    x.strokeStyle = s;
    x.lineWidth = l;
    x.lineCap = "round";
    x.lineJoin = "round";
    x.stroke();
  };
  const poly = (pts: Array<[number, number]>, f: string) => {
    x.beginPath();
    pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
    x.closePath();
    x.fillStyle = f;
    x.fill();
  };
  const rr = (a: number, b: number, w: number, h: number, r: number, f: string) => {
    x.beginPath();
    if (typeof x.roundRect === "function") x.roundRect(a, b, w, h, r);
    else x.rect(a, b, w, h);
    x.fillStyle = f;
    x.fill();
  };
  const grad = (c1: string, c2: string) => {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    R(0, 0, W, H, g);
  };
  const glow = (a: number, b: number, r: number, c: string, al = 1) => {
    const g = x.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.save();
    x.globalAlpha = al;
    R(0, 0, W, H, g);
    x.restore();
  };
  const T = (
    s: string,
    a: number,
    b: number,
    size: number,
    font: string,
    col: string,
    o: { a?: number; w?: number; ls?: number; max?: number; al?: CanvasTextAlign; stroke?: number; scol?: string; glowColor?: string; glowBlur?: number; angle?: number; scale?: number } = {}
  ) => {
    if ((o.a ?? 1) <= 0.01 || (o.scale ?? 1) <= 0.02) return;
    x.save();
    x.globalAlpha *= o.a ?? 1;
    let sz = size;
    x.font = `${o.w || 400} ${sz}px "${font}", sans-serif`;
    const max = o.max || 1700;
    const wd = x.measureText(s).width;
    if (wd > max) {
      sz *= max / wd;
      x.font = `${o.w || 400} ${sz}px "${font}", sans-serif`;
    }
    try {
      if ("letterSpacing" in x) {
        (x as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(o.ls || 0) * (sz / size)}px`;
      }
    } catch {
      // ignore unsupported
    }
    x.translate(a, b);
    if (o.angle) x.rotate((o.angle * PI) / 180);
    if (o.scale && o.scale !== 1) x.scale(o.scale, o.scale);
    x.textAlign = o.al || "center";
    x.textBaseline = "middle";
    if (o.glowColor) {
      x.shadowColor = o.glowColor;
      x.shadowBlur = o.glowBlur ?? 24;
    }
    if (o.stroke && o.stroke > 0) {
      x.strokeStyle = o.scol || "#000000";
      x.lineWidth = o.stroke * 2;
      x.lineJoin = "round";
      x.strokeText(s, 0, 0);
    }
    x.fillStyle = col;
    x.fillText(s, 0, 0);
    x.restore();
  };
  const subscribePill = (t: number, bg: string, fg = "#fff", y = 940, start = 7.0) => {
    const k = p(t, start, 0.6);
    if (k <= 0) return;
    const pressed = t > start + 1.5;
    const bump = 1 - 0.12 * Math.sin(PI * p(t, start + 1.4, 0.3));
    x.save();
    x.translate(960, y + (1 - back(k)) * 220);
    x.scale(bump, bump);
    rr(-240, -56, 480, 112, 56, pressed ? "#5a5a5a" : bg);
    T(pressed ? "SUBSCRIBED" : "SUBSCRIBE", 0, 2, 46, "Archivo Black", fg, { w: 900, ls: 2 });
    x.restore();
  };
  return { R, C, L, poly, rr, grad, glow, T, subscribePill };
}

function renderMultiAct(x: CanvasRenderingContext2D, idx: number, t: number, cfg: IntroRenderConfig) {
  const { R, C, L, poly, rr, grad, glow, T } = makeHelpers(x);
  const meta = EXTRA_INTRO_META[idx];
  const ac = cfg.accentTint || meta.accent;
  const n = cfg.title || meta.title;
  const tag = cfg.tagline || meta.tagline;
  const line = MULTI_ACT_SUBLINES[idx] || "New videos every week";
  const fontOverride = cfg.titleFont || undefined;
  const colOverride = cfg.titleColor || "#ffffff";
  const tx = cfg.titleOffsetX || 0;
  const ty = cfg.titleOffsetY || 0;
  const tScale = cfg.titleScale || 1;

  const drawBG = () => {
    switch (idx) {
      case 0:
        grad("#1a0f08", "#070403");
        glow(960, 560, 800, "#e8a243", 0.7);
        for (let i = 9; i >= 0; i--) {
          const z = ((i + t * 0.9) % 10) / 10;
          const s = 0.12 + z * z * 2.2;
          const w = 520 * s, top = 560 - 520 * s, bot = 560 + 520 * s;
          x.beginPath();
          x.moveTo(960 - w, bot);
          x.lineTo(960 - w, top + w);
          x.arc(960, top + w, w, PI, 0);
          x.lineTo(960 + w, bot);
          x.strokeStyle = `rgba(255,214,150,${(1 - z) * 0.1 + z * 0.35})`;
          x.lineWidth = 3 + z * 26;
          x.stroke();
        }
        glow(960, 520, 620, "rgba(10,5,2,.85)");
        break;
      case 1:
        grad("#2a2a63", "#ff9c6b");
        C(960, 860 - 260 * out4(p(t, 0, 3)), 190, "#ffe9c2");
        glow(960, 620, 700, "#ffd49a", 0.6);
        ([["#8a4f6d", 760, 0.5], ["#59345a", 860, 1], ["#241635", 960, 1.8]] as const).forEach(([c, y, v], i) => {
          const o = -t * 40 * v;
          const pts: Array<[number, number]> = [[0, 1080]];
          for (let a = 0; a <= 1920; a += 48) pts.push([a, y + Math.sin((a - o) / (230 + i * 60) + i * 2) * 70]);
          pts.push([1920, 1080]);
          poly(pts, c);
        });
        {
          const k = out4(p(t, 0.3, 1.4));
          R(1592, M(1100, 640, k), 24, 330, "#241635");
          R(1530, M(1180, 720, k), 148, 24, "#241635");
        }
        break;
      case 2:
        grad("#0a1730", "#02060f");
        x.save();
        x.translate(1380, 540);
        {
          const r = 520 * out4(p(t, 0, 1.2));
          C(0, 0, r, "#0d2247", "#4d86d6", 3);
          for (let i = 0; i < 9; i++) {
            const a = ((i * PI) / 9 + t * 0.35) % PI;
            x.beginPath();
            x.ellipse(0, 0, Math.abs(Math.cos(a)) * r, r, 0, 0, TAU);
            x.strokeStyle = "rgba(120,175,255,.4)";
            x.lineWidth = 2;
            x.stroke();
          }
          for (let j = -3; j <= 3; j++) {
            const y = (r * j) / 4;
            x.beginPath();
            x.ellipse(0, y, Math.sqrt(Math.max(0, r * r - y * y)), r * 0.07, 0, 0, TAU);
            x.stroke();
          }
        }
        x.restore();
        for (let i = 0; i < 3; i++) R(0, 150 + i * 34, (560 - i * 140) * io4(p(t, 0.1 + i * 0.1, 0.9)), 14, ac);
        R(0, 930, W, 90, ac);
        T("LIVE  •  LOCAL  •  NATIONAL  •  BUSINESS  •  SPORT  •  WEATHER", 1920 - t * 260, 977, 38, "DM Sans", "#fff", { al: "left", w: 800, max: 3000 });
        break;
      case 3:
        R(0, 0, W, H, "#06171a");
        x.fillStyle = "rgba(31,199,182,0.42)";
        for (let i = 0; i < 48; i += 2) {
          for (let j = 0; j < 27; j += 2) {
            const d = Math.hypot(i - 34, j - 13), w = Math.sin(d * 0.7 - t * 5);
            if (Math.sin(i * 0.37) * Math.cos(j * 0.51) + Math.sin((i + j) * 0.19) > 0.15) {
              x.beginPath();
              x.arc(i * 40 + 20, j * 40 + 20, 5 + Math.max(0, w) * 6, 0, TAU);
              x.fill();
            }
          }
        }
        ([[0, 300, "#0b3b40"], [1, 110, ac]] as const).forEach(([i, w, c]) => {
          const k = io4(p(t, i * 0.2, 1));
          poly([[M(1920, 1250 + i * 420, k), 0], [M(1920, 1250 + i * 420, k) + w, 0], [M(1920, 900 + i * 420, k) + w, 1080], [M(1920, 900 + i * 420, k), 1080]], c);
        });
        break;
      case 4:
        grad("#04140b", "#0a3a20");
        {
          const hz = 520;
          const pr = (u: number, v: number): [number, number] => {
            const s = 1 / (1 + v * 3);
            return [960 + u * 1500 * s, hz + 620 * s];
          };
          for (let i = 0; i < 10; i++) {
            const v0 = (((i - t * 0.6) % 10) + 10) % 10 / 10;
            const v1 = v0 + 0.1;
            if (i % 2) poly([pr(-1, v0), pr(1, v0), pr(1, v1), pr(-1, v1)], "#0f5a30");
          }
          [-1, -0.5, 0, 0.5, 1].forEach(u => L([pr(u, 0), pr(u, 1)], "rgba(255,255,255,.35)", 3));
          ([[150, 160], [1770, 160]] as const).forEach(([a, b]) => {
            glow(a, b, 520, "#eaffd0", 0.45 * p(t, 0.2, 0.6));
            for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) C(a - 60 + i * 40, b - 30 + j * 34, 12, "#fff");
          });
          const by = 880 - Math.abs(Math.sin(t * 3.4)) * 150;
          const bx = M(-100, 1620, out4(p(t, 0.2, 2)));
          x.save();
          x.translate(bx, by);
          x.rotate(t * 4 * (1 - p(t, 1.5, 1)));
          C(0, 0, 80, "#fff", "#111", 5);
          for (let i = 0; i < 5; i++) {
            const a = (i * TAU) / 5 - PI / 2;
            C(Math.cos(a) * 58, Math.sin(a) * 58, 17, "#111");
          }
          C(0, 0, 25, "#111");
          x.restore();
        }
        break;
      case 5:
        R(0, 0, W, H, "#0d0d10");
        x.save();
        x.translate(960, 540);
        x.rotate(-0.12);
        x.font = '900 200px "Montserrat", sans-serif';
        x.textBaseline = "middle";
        x.lineWidth = 2;
        x.strokeStyle = "rgba(255,106,31,.35)";
        for (let i = 0; i < 7; i++) {
          const off = (t * (i % 2 ? 420 : -420)) % 900;
          for (let m = -3; m < 4; m++) x.strokeText("SPORT", m * 900 + off - 450, (i - 3) * 210);
        }
        x.restore();
        for (let i = 0; i < 26; i++) {
          const y = (i * 137) % 1080;
          const len = 200 + ((i * 97) % 500);
          const a = ((t * (1500 + ((i * 211) % 1400)) + i * 310) % 2900) - 500;
          R(a, y, len, 4 + (i % 4) * 3, i % 3 ? "rgba(255,106,31,.75)" : "rgba(255,255,255,.6)");
        }
        {
          const k = io4(p(t, 0.2, 0.8));
          poly([[0, 0], [520 * k, 0], [240 * k, 1080], [0, 1080]], ac);
        }
        break;
      case 6:
        R(0, 0, W, H, "#0e0718");
        glow(960, 540, 900, "#6b2bbd", 0.55);
        x.save();
        x.translate(960, 540);
        for (let i = 0; i < 96; i++) {
          const a = (i / 96) * TAU + t * 0.15;
          const h = 20 + 170 * Math.abs(Math.sin(i * 0.31 + t * 6) * Math.sin(i * 0.13 - t * 2.3));
          const r = 420 * out4(p(t, 0, 0.9));
          x.save();
          x.rotate(a);
          rr(r, -6, h, 12, 6, `hsl(${265 + 50 * Math.sin(a)},95%,68%)`);
          x.restore();
        }
        C(0, 0, 400 * out4(p(t, 0.1, 0.9)), "rgba(14,7,24,.82)", ac, 4);
        x.restore();
        break;
      case 7:
        grad("#04131f", "#020409");
        for (let j = 0; j < 9; j++) {
          const pts: Array<[number, number]> = [];
          for (let a = 0; a <= 1920; a += 32) {
            const env = Math.exp(-Math.pow(a - 960, 2) / 900000);
            pts.push([a, 790 + j * 12 + Math.sin(a / 150 + t * 2.4 + j * 0.5) * 90 * env + Math.sin(a / 61 - t * 3.1 + j) * 34 * env]);
          }
          L(pts, `hsla(${190 + j * 9},90%,62%,${0.85 - j * 0.07})`, 3);
        }
        glow(960, 200, 700, "#12507a", 0.5);
        break;
      case 8:
        R(0, 0, W, H, "#15080f");
        x.save();
        x.translate(960, 540);
        x.rotate(-0.14);
        {
          const cols = ["#ff4f7b", "#ffb02e", "#5b5bd6", "#14a38b", "#f2f2f2", "#c93c8f"];
          for (let r = -3; r <= 3; r++) {
            for (let c = -4; c <= 4; c++) {
              const off = (t * (r % 2 ? 90 : -90)) % 390;
              const a = c * 390 + off - 170, b = r * 230 - 100;
              const col = cols[((r + 3) * 4 + c + 4) % 6];
              x.globalAlpha = 0.55 * p(t, (r + 3) * 0.05 + (c + 4) * 0.03, 0.5);
              rr(a, b, 350, 197, 20, col);
              poly([[a + 152, b + 68], [a + 210, b + 98], [a + 152, b + 128]], "#fff");
            }
          }
        }
        x.restore();
        x.globalAlpha = 1;
        glow(960, 540, 900, "rgba(21,8,15,.95)");
        break;
      default:
        R(0, 0, W, H, "#1b1026");
        ([["#ffb02e", 420, 300, 330], ["#ff5a5f", 1540, 780, 380], ["#7b4dff", 1500, 230, 250], ["#00c2a8", 360, 850, 270]] as const).forEach(([c, a, b, r], i) => {
          x.beginPath();
          const k = out4(p(t, i * 0.1, 1));
          for (let m = 0; m <= 60; m++) {
            const q = (m / 60) * TAU;
            const rad = r * k * (1 + 0.12 * Math.sin(q * 3 + t * 2 + i) + 0.07 * Math.sin(q * 5 - t * 3));
            const px = a + Math.cos(q) * rad, py = b + Math.sin(q) * rad;
            if (m) x.lineTo(px, py); else x.moveTo(px, py);
          }
          x.fillStyle = c;
          x.fill();
        });
        R(0, 0, W, H, "rgba(27,16,38,.45)");
        break;
    }
  };

  const drawScene = () => {
    drawBG();
    if (t < 2.4) {
      R(0, 0, W, H, "rgba(5,5,9,.68)");
      ([["WELCOME", 0.1, 330, 230], ["TO MY", 0.55, 520, 130], ["YOUTUBE", 0.95, 720, 230], ["CHANNEL", 1.35, 920, 170]] as const).forEach(([w, at, y, size], j) => {
        const k = p(t, at, 0.32);
        if (k <= 0) return;
        const z = 1 + 2.2 * (1 - out4(k));
        x.save();
        x.translate(960, y - 60);
        x.scale(z, z);
        if (j === 2) {
          x.font = `${size}px "Anton", sans-serif`;
          const wd = x.measureText(w).width;
          rr(-wd / 2 - 40, -size * 0.58, (wd + 80) * out4(p(t, at + 0.1, 0.3)), size * 1.14, 18, "#e0243a");
        }
        T(w, 0, 0, size, "Anton", j === 1 ? ac : "#fff", { a: cl(k * 2), ls: 6 });
        x.restore();
      });
      for (let j = 0; j < 14; j++) {
        const y = (j * 83) % 1080;
        const px = ((t * (1700 + j * 90) + j * 400) % 2800) - 500;
        R(j % 2 ? px : 1920 - px, y, 160 + j * 14, 5, `${ac}88`);
      }
    } else if (t < 4.9) {
      const lt = t - 1.9;
      const z = 1 + 0.04 * p(lt, 0, 4);
      x.save();
      x.translate(960, 540);
      x.scale(z, z);
      x.translate(-960, -540);
      x.shadowColor = "rgba(0,0,0,.6)";
      x.shadowBlur = 30;
      const w = out4(p(lt, 0.5, 0.8));
      T(cfg.kicker || "WELCOME TO", 960, (idx === 4 || idx === 5 ? 335 : 370) - (1 - w) * 40, 56, "DM Sans", "#fff", { a: w, w: 700, ls: M(60, 22, w) });
      const serif = idx < 2;
      const f = fontOverride || (serif ? "Lora" : idx === 4 || idx === 5 ? "Anton" : "Montserrat");
      const wt = serif ? 700 : f === "Anton" ? 400 : 900;
      const sz = (f === "Anton" ? 200 : 150) * tScale;
      T(n, 960 + tx, 520 + ty + (1 - back(p(lt, 0.85, 0.55))) * 90, sz, f, colOverride, { a: cl(p(lt, 0.85, 0.35)), w: wt, max: 1400 });
      const u = io4(p(lt, 1.6, 0.7));
      rr(960 - 260 * u, 625, 520 * u, 9, 4, ac);
      T(tag, 960, 700, 46, "DM Sans", "#fff", { a: p(lt, 2, 0.6), w: 600, max: 1000 });
      x.restore();
    } else if (t < 7.3) {
      const lt = t - 4.9;
      R(0, 0, W, H, "rgba(6,6,11,.66)");
      T("ON THIS CHANNEL", 960, 130, 52, "DM Sans", "#fff", { a: p(lt, 0, 0.3), w: 800, ls: 18 });
      rr(960 - 200 * out4(p(lt, 0.1, 0.5)), 185, 400 * out4(p(lt, 0.1, 0.5)), 10, 5, ac);
      MULTI_ACT_TOPICS[idx].forEach((s, j) => {
        const k = back(p(lt, 0.15 + j * 0.28, 0.55));
        const lift = Math.sin(lt * 3 + j * 2) * 10;
        const a = 150 + j * 560, y = 290 + (1 - k) * 900 + lift;
        x.save();
        x.shadowColor = "rgba(0,0,0,.55)";
        x.shadowBlur = 45;
        rr(a, y, 500, 600, 34, "#15161f");
        x.shadowBlur = 0;
        rr(a, y, 500, 600, 34, `${ac}26`);
        rr(a, y, 500, 16, 8, ac);
        const cx = a + 250, cy = y + 230, r = 115 + 8 * Math.sin(lt * 6 + j);
        C(cx, cy, r + 32 * p((lt + j * 0.3) % 1, 0, 1), null, `${ac}55`, 5);
        C(cx, cy, r, ac);
        if (j === 0) poly([[cx - 32, cy - 55], [cx + 62, cy], [cx - 32, cy + 55]], "#0c0c12");
        else if (j === 1) {
          for (let q = 0; q < 5; q++) {
            const hh = 40 + 90 * Math.abs(Math.sin(lt * 7 + q * 1.3));
            rr(cx - 66 + q * 30, cy - hh / 2, 16, hh, 8, "#0c0c12");
          }
        } else {
          C(cx - 30, cy - 22, 30, "#0c0c12");
          C(cx + 38, cy - 10, 24, "#0c0c12");
          rr(cx - 78, cy + 18, 96, 52, 26, "#0c0c12");
          rr(cx + 8, cy + 24, 70, 44, 22, "#0c0c12");
        }
        T(s, cx, y + 450, 52, "Montserrat", "#fff", { w: 900, max: 440 });
        T(`0${j + 1}`, cx, y + 535, 34, "DM Sans", ac, { w: 800, ls: 8 });
        x.restore();
      });
    } else {
      const lt = t - 3.8;
      R(0, 0, W, H, "rgba(6,6,10,.62)");
      [0, 1, 2].forEach(j => {
        const k = back(p(lt, 3.9 + j * 0.13, 0.6));
        const a = 330 + j * 430, y = 150 + (1 - k) * -500;
        x.save();
        x.shadowColor = "rgba(0,0,0,.5)";
        x.shadowBlur = 40;
        rr(a, y, 400, 225, 24, ["#232634", "#2b2233", "#1f2d33"][j]);
        x.shadowBlur = 0;
        rr(a, y, 400, 225, 24, `${ac}55`);
        C(a + 200, y + 112, 44, "rgba(255,255,255,.92)");
        poly([[a + 186, y + 90], [a + 222, y + 112], [a + 186, y + 134]], "#111");
        rr(a + 24, y + 195, 352, 9, 4, "rgba(255,255,255,.3)");
        rr(a + 24, y + 195, 352 * [0.7, 0.45, 0.2][j], 9, 4, ac);
        x.restore();
      });
      T(n, 960, 500, 84, fontOverride || (idx < 2 ? "Lora" : "Montserrat"), colOverride, { a: p(lt, 4.2, 0.4), w: idx < 2 ? 700 : 900, max: 1500 });
      T(line, 960, 590, 44, "DM Sans", "#fff", { a: p(lt, 4.35, 0.4), w: 500 });
      const k = back(p(lt, 4.3, 0.6));
      const done = lt >= 5.1;
      const press = lt > 5 && lt < 5.18 ? 0.94 : 1;
      x.save();
      x.translate(900, 760);
      x.scale(k * press, k * press);
      rr(-240, -65, 480, 130, 65, done ? "#e9e9ee" : "#e0243a");
      T(done ? "SUBSCRIBED" : "SUBSCRIBE", 0, 4, 52, "Montserrat", done ? "#15151a" : "#fff", { w: 900, ls: 3 });
      x.restore();
      x.save();
      x.translate(1220, 760);
      x.scale(k, k);
      C(0, 0, 65, "#fff");
      x.rotate(done ? Math.sin((lt - 5.1) * 30) * 0.35 * Math.max(0, 1 - (lt - 5.1) * 1.6) : 0);
      x.fillStyle = "#15151a";
      x.beginPath();
      x.moveTo(-30, 20);
      x.quadraticCurveTo(-24, 12, -24, -6);
      x.arc(0, -6, 24, PI, 0);
      x.quadraticCurveTo(24, 12, 30, 20);
      x.closePath();
      x.fill();
      C(0, 28, 8, "#15151a");
      C(0, -32, 6, "#15151a");
      x.restore();
      if (lt > 4.4) {
        const m = io4(p(lt, 4.4, 0.65));
        const px = M(1500, 1010, m), py = M(1100, 790, m);
        x.save();
        x.translate(px, py);
        x.scale(press, press);
        poly([[0, 0], [0, 74], [19, 57], [32, 88], [47, 81], [34, 52], [60, 50]], "#fff");
        L([[0, 0], [0, 74], [19, 57], [32, 88], [47, 81], [34, 52], [60, 50], [0, 0]], "#111", 4);
        x.restore();
      }
      const r = p(lt, 5.05, 0.45);
      if (r > 0 && r < 1) {
        x.save();
        x.globalAlpha = 1 - r;
        C(1010, 790, 30 + r * 130, null, "#fff", 6);
        x.restore();
      }
    }
  };

  let z = 1, sx = 0, sy = 0;
  for (const hit of [0.42, 0.87, 1.27, 1.67, 3.05, 5.05, 8.9]) {
    const d = t - hit;
    if (d > 0 && d < 0.25) {
      const f = 1 - d / 0.25;
      z += 0.035 * f;
      sx = Math.sin(d * 90) * 14 * f;
      sy = Math.cos(d * 70) * 10 * f;
    }
  }
  R(0, 0, W, H, "#000");
  x.save();
  x.translate(960 + sx, 540 + sy);
  x.scale(z, z);
  x.translate(-960, -540);
  drawScene();
  x.restore();

  // Slanted wipes between acts
  [2.4, 4.9, 7.3].forEach((cut, c) => {
    const q = (t - cut + 0.22) / 0.44;
    if (q > 0 && q < 1) {
      [ac, "#ffffff", (c + idx) % 2 ? "#111118" : ac].forEach((col, j) => {
        const e = io4(cl(q * 1.16 - j * 0.08));
        const off = -2600 + e * 5200;
        poly([[off + 300, 0], [off + 2600, 0], [off + 2300, 1080], [off, 1080]], col);
      });
    }
  });
  R(0, 1068, 1920 * cl(t / 10), 12, ac);
  const fade = p(t, 9.7, 0.3);
  if (fade > 0) {
    x.save();
    x.globalAlpha = fade;
    R(0, 0, W, H, "#000");
    x.restore();
  }
}

function renderStyledFx(x: CanvasRenderingContext2D, idx: number, t: number, cfg: IntroRenderConfig) {
  const { R, C, L, poly, rr, T, subscribePill } = makeHelpers(x);
  const meta = EXTRA_INTRO_META[10 + idx];
  const ch = cfg.title || meta.title;
  const kicker = cfg.kicker || meta.kicker;
  const tagline = cfg.tagline || meta.tagline;
  const ac = cfg.accentTint || meta.accent;
  const fCustom = cfg.titleFont || undefined;
  const cCustom = cfg.titleColor || "#ffffff";
  const tx = cfg.titleOffsetX || 0;
  const ty = cfg.titleOffsetY || 0;
  const tScale = cfg.titleScale || 1;
  // Original intros.py coordinates are 1280×720 — scale crisply to 1920×1080!
  const SX = 1.5;

  x.save();
  x.scale(SX, SX);
  const LW = 1280;
  const LH = 720;

  switch (idx) {
    case 0: // Church: golden light
      {
        const g = x.createLinearGradient(0, 0, 0, LH);
        g.addColorStop(0, "rgb(12,8,30)");
        g.addColorStop(1, "rgb(120,70,30)");
        x.fillStyle = g; x.fillRect(0, 0, LW, LH);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU + t * 0.12;
          poly([[640, 250], [640 + 1400 * Math.cos(a), 250 + 1400 * Math.sin(a)], [640 + 1400 * Math.cos(a + 0.12), 250 + 1400 * Math.sin(a + 0.12)]], "rgba(255,210,120,0.09)");
        }
        const k = out3(p(t, 0.5, 2));
        x.save();
        x.shadowColor = "rgba(255,215,130,0.9)";
        x.shadowBlur = 32;
        R(630, 250 - 170 * k, 20, 270 * k, "#ffd782");
        R(640 - 75 * k, 150, 150 * k, 20, "#ffd782");
        x.restore();
        x.fillStyle = "rgba(255,215,130,0.55)";
        for (let i = 0; i < 90; i++) {
          const [dx, dy, dz] = DOTS[i];
          const yy = (((dy * LH - t * (15 + 40 * dz)) % LH) + LH) % LH;
          x.beginPath();
          x.arc(dx * LW, yy, 1 + 2 * dz, 0, TAU);
          x.fill();
        }
        T(kicker, 640, 430, 42, "Cardo", "#ffebbe", { ls: 4, a: p(t, 2, 1.5), max: 1120 });
        T(ch, 640 + tx, 525 + ty + 30 * (1 - out3(p(t, 3.5, 1.5))), 96 * tScale, fCustom || "Cardo", cCustom, { ls: 6, a: p(t, 3.5, 1.5), max: 1120, glowColor: "rgba(255,215,130,0.5)", glowBlur: 24 });
        const ksub = p(t, 7, 0.6);
        if (ksub > 0) {
          const pr = t > 8.5;
          rr(640 - 170, 640 + (1 - back(ksub)) * 160 - 38, 340, 76, 38, pr ? "#5a5a5a" : ac);
          T(pr ? "SUBSCRIBED" : "SUBSCRIBE", 640, 640 + (1 - back(ksub)) * 160, 32, "Archivo Black", "#fff");
        }
      }
      break;
    case 1: // News: broadcast globe
      {
        const g = x.createLinearGradient(0, 0, 0, LH);
        g.addColorStop(0, "rgb(4,20,55)"); g.addColorStop(1, "rgb(2,6,20)");
        x.fillStyle = g; x.fillRect(0, 0, LW, LH);
        x.strokeStyle = "rgb(30,90,170)"; x.lineWidth = 2;
        for (let i = -5; i <= 5; i++) {
          const y = 300 + i * 48, r = Math.sqrt(Math.max(0, 270 * 270 - i * 48 * (i * 48)));
          x.beginPath(); x.ellipse(640, y, r, r * 0.12, 0, 0, TAU); x.stroke();
        }
        for (let i = 0; i < 10; i++) {
          const r = Math.abs(270 * Math.sin((i / 10) * PI + t * 0.6));
          x.beginPath(); x.ellipse(640, 300, r, 270, 0, 0, TAU); x.stroke();
        }
        const k1 = out3(p(t, 1, 0.5)), k2 = out3(p(t, 1.3, 0.5));
        R(0, 200, LW * k1, 130, ac);
        R(LW - LW * k2, 335, LW * k2, 120, "#f5f5f8");
        T(kicker, 640 - 900 * (1 - out3(p(t, 1.6, 0.6))), 265, 76, "Anton", "#fff", { max: 1180 });
        T(`${ch} NEWS`, 640 + tx + 900 * (1 - out3(p(t, 2.1, 0.6))), 395 + ty, 82 * tScale, fCustom || "Anton", cfg.titleColor || "#081946", { max: 1180 });
        R(0, 505, LW, 60, "#ffc400");
        T(tagline, LW - ((t * 190) % 2400), 535, 30, "Archivo Black", "#0a0a0a", { al: "left", max: 3200 });
        if (Math.floor(t * 2) % 2 === 0) C(72, 67, 12, "#ff2828");
        T("LIVE", 140, 67, 34, "Archivo Black", "#fff");
        const ksub = p(t, 7, 0.6);
        if (ksub > 0) {
          const pr = t > 8.5;
          rr(640 - 170, 640 + (1 - back(ksub)) * 160 - 38, 340, 76, 38, pr ? "#5a5a5a" : "#e11e28");
          T(pr ? "SUBSCRIBED" : "SUBSCRIBE", 640, 640 + (1 - back(ksub)) * 160, 32, "Archivo Black", "#fff");
        }
      }
      break;
    case 2: // Sports: impact slam
      {
        let ox = 0, oy = 0;
        for (const st of [1.28, 2.28, 3.48]) {
          const a = 1 - p(t, st, 0.35);
          if (t >= st && a > 0) { ox += 16 * a * Math.sin(t * 90); oy += 12 * a * Math.cos(t * 70); }
        }
        x.save();
        x.translate(ox, oy);
        R(0, 0, LW, LH, "rgb(12,12,12)");
        const off = (t * 420) % 240;
        for (let bx = -960; bx < LW + 480; bx += 240) {
          poly([[bx + off, LH], [bx + off + 300, 0], [bx + off + 390, 0], [bx + off + 90, LH]], "rgb(34,34,34)");
        }
        const k = out3(p(t, 0.2, 0.5));
        poly([[0, 0], [520 * k, 0], [300 * k, LH], [0, LH]], ac);
        poly([[LW, 0], [LW - 300 * k, 0], [LW - 520 * k, LH], [LW, LH]], "rgb(255,70,0)");
        x.strokeStyle = "#ffffff"; x.lineWidth = 2;
        for (let i = 0; i < 60; i++) {
          const [dx, dy, dz] = DOTS[i];
          const xx = ((dx * LW + t * (900 + 1400 * dz)) % (LW + 300)) - 150;
          x.beginPath(); x.moveTo(xx, dy * LH); x.lineTo(xx + 60 + 100 * dz, dy * LH); x.stroke();
        }
        ([
          [kicker, 1.0, 200, 112, false],
          [tagline, 2.0, 345, 168, false],
          [ch, 3.2, 500, 108 * tScale, true]
        ] as const).forEach(([word, st, y, sz, isMain]) => {
          const kw = p(t, st, 0.28);
          if (kw > 0) {
            T(word, 640 + (isMain ? tx : 0), y + (isMain ? ty : 0), sz, isMain && fCustom ? fCustom : "Anton", isMain ? cCustom : "#fff", { stroke: 7, scol: "#000", scale: M(3.2, 1, out3(kw)), a: kw, angle: 4, max: 1120 });
          }
        });
        x.restore();
      }
      break;
    case 3: // Podcast: audio ring
      {
        const g = x.createLinearGradient(0, 0, 0, LH);
        g.addColorStop(0, "rgb(25,6,45)"); g.addColorStop(1, "rgb(5,3,15)");
        x.fillStyle = g; x.fillRect(0, 0, LW, LH);
        for (let i = 0; i < 100; i++) {
          const a = (i / 100) * TAU;
          const amp = 12 + 75 * Math.abs(Math.sin(i * 0.7 + t * 7) * Math.sin(i * 0.23 - t * 3)) * p(t, 0.3, 1);
          const col = `rgb(${Math.floor(150 + 105 * Math.sin(a) ** 2)},50,${Math.floor(255 - 80 * Math.sin(a) ** 2)})`;
          L([[340 + 150 * Math.cos(a), 330 + 150 * Math.sin(a)], [340 + (150 + amp) * Math.cos(a), 330 + (150 + amp) * Math.sin(a)]], col, 5);
        }
        rr(305, 245, 70, 120, 35, "#f0ebff");
        x.beginPath(); x.arc(340, 338, 60, 0, PI); x.strokeStyle = "#f0ebff"; x.lineWidth = 10; x.stroke();
        L([[340, 400], [340, 434]], "#f0ebff", 10);
        ([
          [kicker, 1, 220, 48, "#bea0ff", false],
          [tagline, 1.6, 320, 92, "#fff", false],
          [ch, 2.6, 420, 50 * tScale, cfg.titleColor || ac, true]
        ] as const).forEach(([word, st, y, sz, col, isMain]) => {
          const kw = out3(p(t, st, 0.9));
          T(word, 905 + (isMain ? tx : 0) + 250 * (1 - kw), y + (isMain ? ty : 0), sz, isMain && fCustom ? fCustom : "Inter", col, { w: 900, a: kw, max: 650 });
        });
      }
      break;
    case 4: // Gaming: synthwave + glitch
      {
        const g = x.createLinearGradient(0, 0, 0, LH);
        g.addColorStop(0, "rgb(15,0,40)"); g.addColorStop(1, "rgb(90,0,90)");
        x.fillStyle = g; x.fillRect(0, 0, LW, LH);
        const sg = x.createLinearGradient(0, 110, 0, 490);
        sg.addColorStop(0, "#ffdc28"); sg.addColorStop(1, "#ff2878");
        C(640, 300, 190, null);
        x.save(); x.beginPath(); x.arc(640, 300, 190, 0, TAU); x.fillStyle = sg; x.fill(); x.restore();
        for (let i = 0; i < 8; i++) R(420, 310 + i * 22, 440, 3 + i, "#120026");
        R(0, 420, LW, LH - 420, "rgb(8,0,22)");
        x.strokeStyle = "#00e6ff"; x.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
          const z = ((i + t * 2.5) % 14) / 14;
          const y = 420 + 300 * z * z;
          x.beginPath(); x.moveTo(0, y); x.lineTo(LW, y); x.stroke();
        }
        for (let i = -14; i <= 14; i++) {
          x.beginPath(); x.moveTo(640 + i * 30, 420); x.lineTo(640 + i * 230, LH); x.stroke();
        }
        const glitch = t % 2.2 < 0.2 || t < 0.45;
        const gx = glitch ? Math.sin(t * 140) * 18 : 0;
        T(kicker, 640, 120, 56, "Archivo Black", "#00fff0", { stroke: 4, scale: back(p(t, 1, 0.8)) });
        if (glitch) {
          T(ch, 640 + tx + gx, 310 + ty, 155 * tScale, fCustom || "Anton", "rgba(0,255,255,0.65)", { scale: back(p(t, 2, 0.8)), max: 1120 });
          T(ch, 640 + tx - gx, 310 + ty, 155 * tScale, fCustom || "Anton", "rgba(255,0,140,0.65)", { scale: back(p(t, 2, 0.8)), max: 1120 });
        }
        T(ch, 640 + tx, 310 + ty, 155 * tScale, fCustom || "Anton", cCustom, { stroke: 8, scol: ac, scale: back(p(t, 2, 0.8)), max: 1120 });
        T(tagline, 640, 480, 32, "Space Mono", "#ffe600", { w: 700, stroke: 3, a: p(t, 4, 0.3) * (Math.floor(t * 3) % 4 !== 0 ? 1 : 0) });
      }
      break;
    case 5: // Cinematic: star warp
      {
        R(0, 0, LW, LH, "#000");
        const speed = 0.09 + 0.8 * Math.sin(PI * p(t, 0, 3.4)) ** 2;
        for (const [dx0, dy0, dz] of DOTS) {
          const pv = (dz + t * 0.16 + p(t, 1, 2.2) * 1.4) % 1;
          const dx = (dx0 - 0.5) * 260, dy = (dy0 - 0.5) * 260;
          const a = 1 / (1.02 - pv), b = 1 / (1.02 - Math.max(0, pv - speed * 0.12));
          const c = Math.floor(60 + 195 * pv);
          L([[640 + dx * b, 360 + dy * b], [640 + dx * a, 360 + dy * a]], `rgb(${c},${c},255)`, 1 + pv * 2);
        }
        const kf = p(t, 3, 0.25) * (1 - p(t, 3.25, 1.2));
        if (kf > 0.01) R(0, 355 - 140 * kf, LW, 10 + 280 * kf, `rgba(120,180,255,${kf})`);
        const z = 1 + 0.12 * p(t, 3, 7);
        T(kicker, 640, 260, 42, "Cardo", "#aac8ff", { ls: 18, a: p(t, 3.2, 1) });
        T(ch, 640 + tx, 360 + ty, 120 * tScale, fCustom || "Cardo", cfg.titleColor || "#fff5e1", { ls: 10, a: p(t, 3.2, 0.8), scale: z, max: 1000 });
        T(tagline, 640, 460, 28, "Cardo", "#c8c8d2", { ls: 10, a: p(t, 5, 1.5) });
        const bar = 70 * out3(p(t, 0, 1));
        R(0, 0, LW, bar, "#000"); R(0, LH - bar, LW, bar, "#000");
      }
      break;
    case 6: // Tech: Swiss kinetic
      {
        R(0, 0, LW, LH, "#f0eee8");
        x.strokeStyle = "#dad8d2"; x.lineWidth = 1;
        for (let gx = 0; gx < LW; gx += 80) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, LH); x.stroke(); }
        for (let gy = 0; gy < LH; gy += 80) { x.beginPath(); x.moveTo(0, gy); x.lineTo(LW, gy); x.stroke(); }
        C(1020, 220, Math.max(0, 230 * back(p(t, 0.3, 0.9))), ac);
        x.save();
        x.translate(1000, 500);
        const sqs = back(p(t, 0.8, 0.9));
        x.scale(sqs, sqs);
        x.rotate((t * 45 * PI) / 180);
        R(-130, -130, 260, 260, "#ff5028");
        x.restore();
        ([
          [kicker, 130, "#0f0f0f", 0],
          [tagline, 130, "#0f0f0f", 1],
          [ch, 90 * tScale, cfg.titleColor || ac, 2]
        ] as const).forEach(([word, sz, col, i]) => {
          const rise = out3(p(t, 1.2 + i * 0.45, 0.7));
          const y = 180 + i * 140;
          x.save();
          x.beginPath(); x.rect(60, y - 75, 820, 150); x.clip();
          T(word, 80 + (i === 2 ? tx : 0), y + 150 * (1 - rise) + (i === 2 ? ty : 0), sz, i === 2 && fCustom ? fCustom : "Inter", col, { w: 900, al: "left", max: 780 });
          x.restore();
        });
        R(80, 545, 700 * out3(p(t, 3, 1.5)), 12, "#0f0f0f");
      }
      break;
    case 7: // Travel: paper-cut sunrise + airplane
      {
        const g = x.createLinearGradient(0, 0, 0, LH);
        g.addColorStop(0, "rgb(255,130,100)"); g.addColorStop(1, "rgb(255,220,150)");
        x.fillStyle = g; x.fillRect(0, 0, LW, LH);
        C(640, M(640, 270, out3(p(t, 0, 4))), 120, "#fff5c8");
        ([
          ["rgb(190,100,130)", 430, 90, 20],
          ["rgb(120,70,120)", 510, 80, 55],
          ["rgb(55,45,95)", 590, 60, 120],
          ["rgb(22,30,60)", 660, 40, 230]
        ] as const).forEach(([col, base, amp, spd], m) => {
          const pts: Array<[number, number]> = [];
          for (let px = 0; px <= LW + 24; px += 24) {
            pts.push([px, base + amp * Math.sin((px + t * spd) / 170 + m * 2) * Math.sin((px + t * spd) / 410 + m) + 220 * (1 - out3(p(t, m * 0.2, 1.2)))]);
          }
          pts.push([LW, LH], [0, LH]);
          poly(pts, col);
        });
        const px = M(-100, LW + 200, p(t, 1, 6));
        const py = 150 - 60 * Math.sin(p(t, 1, 6) * PI);
        for (let i = 1; i < 24; i++) C(px - i * 28, py + i * 2 + 4, 4, "#fff");
        poly([[px + 60, py], [px - 30, py - 12], [px - 55, py - 45], [px - 50, py], [px - 30, py + 12]], "#fff");
        poly([[px + 15, py], [px - 25, py + 55], [px - 12, py]], "#fff");
        T(kicker, 640, 250, 68, "Lora", "rgb(80,30,70)", { a: p(t, 2, 1) });
        T(ch, 640 + tx, 370 + ty, 96 * tScale, fCustom || "Archivo Black", cCustom, { stroke: 5, scol: "rgb(80,30,70)", scale: back(p(t, 3.3, 0.9)), max: 1120 });
      }
      break;
    case 8: // Kids: bouncy confetti
      {
        const COLS = ["#ff4b6e", "#ffa000", "#28be6e", "#1e8cff", "#a050e6"];
        const PASTEL = ["#ffccd7", "#c3e6ff", "#cdf0c8", "#e4d2ff"];
        R(0, 0, LW, LH, "#fff4d6");
        ([[100, 90], [1190, 130], [130, 620], [1150, 600]] as const).forEach(([cx, cy], i) => {
          C(cx, cy, 170 + 25 * Math.sin(t * 2 + i), PASTEL[i]);
        });
        if (t > 3) {
          for (let i = 0; i < 100; i++) {
            const [dx, dy, dz] = DOTS[i];
            const yy = -40 + (t - 3) * (130 + 250 * dz) - dy * 500;
            const xx = dx * LW + 30 * Math.sin(t * 4 + i);
            R(xx, yy, 12, 6 + 12 * Math.abs(Math.sin(t * 6 + i)), COLS[i % 5]);
          }
        }
        const bouncy = (word: string, y: number, sz: number, start: number) => {
          const chars = [...word];
          const step = Math.min(sz * 0.72, 1100 / Math.max(1, chars.length));
          let curX = 640 - (step * chars.length) / 2 + step / 2;
          chars.forEach((c, i) => {
            const k = p(t, start + i * 0.08, 0.6);
            if (c !== " " && k > 0) {
              T(c, curX, y - 400 * (1 - back(k)) + 8 * Math.sin(t * 5 + i), sz, fCustom || "Archivo Black", COLS[i % 5], { stroke: 7, scol: "#fff", angle: 6 * Math.sin(t * 3 + i) });
            }
            curX += step;
          });
        };
        bouncy(kicker, 190, 92, 0.5);
        bouncy(tagline, 340, 112, 1.5);
        bouncy(ch, 490 + ty, 84 * tScale, 3.0);
      }
      break;
    default: // Vlog: neon sign on brick wall
      {
        R(0, 0, LW, LH, "rgb(22,12,12)");
        for (let row = 0; row < 18; row++) {
          for (let col = -1; col < 12; col++) {
            const bx = col * 130 + (row % 2) * 65;
            const d = ((row * 17 + col * 13) % 15) - 7;
            R(bx + 3, row * 42 + 3, 123, 35, `rgb(${55 + d},${27 + d},${24 + d})`);
          }
        }
        const on = (start: number) => {
          const k = t - start;
          return k > 1 || (k > 0 && Math.floor(k * 17) % 3 !== 1);
        };
        if (on(0.5)) {
          x.save();
          x.shadowColor = "#00dcff"; x.shadowBlur = 28;
          x.strokeStyle = "#00dcff"; x.lineWidth = 10;
          x.beginPath();
          if (typeof x.roundRect === "function") x.roundRect(190, 110, 900, 450, 60);
          else x.rect(190, 110, 900, 450);
          x.stroke();
          x.restore();
        }
        if (on(1.2)) T(kicker, 640, 210, 74, "Lora", "#fffac8", { glowColor: "#fffac8", glowBlur: 24 });
        if (on(2.2)) T(tagline, 640, 330, 78, "Archivo Black", ac, { glowColor: ac, glowBlur: 28, max: 840 });
        if (on(3.4)) T(ch, 640 + tx, 455 + ty, 64 * tScale, fCustom || "Archivo Black", cfg.titleColor || "#3cffb4", { glowColor: "#3cffb4", glowBlur: 28, max: 800 });
      }
      break;
  }

  x.restore();
  subscribePill(t, idx === 0 ? "#be8c32" : idx === 3 ? "#9632e6" : idx === 4 ? "#ff008c" : idx === 5 ? "#28468c" : idx === 6 ? "#0f0f0f" : "#e11e28", "#fff", 940, 7.0);

  // Soft fade in/out matching intros.py
  const fade = Math.min(1, t / 0.3, (10 - t) / 0.4);
  if (fade < 1) {
    x.save();
    x.fillStyle = `rgba(0,0,0,${(1 - Math.max(0, fade)).toFixed(3)})`;
    x.fillRect(0, 0, W, H);
    x.restore();
  }
}

export function renderExtraIntroFrame(
  ctx: CanvasRenderingContext2D,
  sceneIndex: number,
  t: number,
  cfg: IntroRenderConfig
): void {
  const safeT = Math.max(0, t % 10);
  if (sceneIndex >= 10 && sceneIndex <= 19) {
    renderMultiAct(ctx, sceneIndex - 10, safeT, cfg);
  } else if (sceneIndex >= 20 && sceneIndex <= 29) {
    renderStyledFx(ctx, sceneIndex - 20, safeT, cfg);
  }
}
