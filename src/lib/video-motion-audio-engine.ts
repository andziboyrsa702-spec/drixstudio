/**
 * DRIX Video Motion & Studio Audio Production Engine.
 * - 10 distinct multi-act broadcast intro/outro motion choreographies engineered for 10–20s runtimes
 * - Real local photographic motion plates (Ken Burns pan/zoom) with subtle editorial tonal scrims
 * - 8 everyday YouTube-style stereo Web Audio tracks featuring:
 *     • Synthesized convolution studio room reverb
 *     • Master bus compression & silky high-shelf warmth EQ
 *     • Punchy kick drums, multi-burst handclaps/snares, swung hi-hats & shakers
 *     • Warm Rhodes electric piano chords, plucked acoustic/marimba hooks & basslines
 *     • Stereo noise risers, whoosh hits, camera shutter clicks & subtle vinyl room warmth
 * - Outputs simultaneously to live speakers AND MediaRecorder so exported .webm/.mp4 files
 *   carry genuine full-length 10–20s stereo audio.
 */

export type VideoSoundtrackId =
  | "none"
  | "lofi-vlog"
  | "upbeat-creator"
  | "podcast-chill"
  | "cinema-trailer"
  | "news-broadcast"
  | "stadium-anthem"
  | "acoustic-indie"
  | "outro-chill";

export type VideoChoreographyId =
  | "shutter-slate"
  | "swiss-wipe"
  | "kinetic-stack"
  | "broadcast-sting"
  | "editorial-iris"
  | "split-curtain"
  | "stripe-pulse"
  | "minimal-cut"
  | "end-screen-dual"
  | "credits-roll";

export type VideoTemplateItem = {
  id: string;
  name: string;
  kind: "intro" | "outro";
  topic: string;
  durationSec: number;
  choreography: VideoChoreographyId;
  soundtrack: VideoSoundtrackId;
  eyebrow: string;
  title: string;
  subtitle: string;
  brand: string;
  background: string;
  foreground: string;
  muted: string;
  accent: string;
  fontFamily: string;
  photoSrc?: string;
  beats?: string[];
  creditsLines?: string[];
};

export const VIDEO_SOUNDTRACKS: Array<{ id: VideoSoundtrackId; label: string; desc: string; bpm: number }> = [
  { id: "lofi-vlog", label: "Lo-Fi Vlog Beat", desc: "84 BPM · Warm Rhodes chords, swung drums & vinyl room", bpm: 84 },
  { id: "upbeat-creator", label: "Upbeat Creator Groove", desc: "112 BPM · Claps, plucked guitar hook & bouncy bass", bpm: 112 },
  { id: "podcast-chill", label: "Podcast Studio Chill", desc: "90 BPM · Boom-bap snare, jazz keys & finger bass", bpm: 90 },
  { id: "cinema-trailer", label: "Cinema Build & Drop", desc: "76 BPM · Whoosh riser, taiko hits & warm brass swell", bpm: 76 },
  { id: "news-broadcast", label: "Broadcast News Pulse", desc: "124 BPM · Tight news bed, bass drive & marimba sting", bpm: 124 },
  { id: "stadium-anthem", label: "Sports Matchday Beat", desc: "128 BPM · Stomping kick, wide claps & brass stabs", bpm: 128 },
  { id: "acoustic-indie", label: "Acoustic Strum & Clap", desc: "98 BPM · Warm plucked arpeggio, shaker & foot stomp", bpm: 98 },
  { id: "outro-chill", label: "End-Screen Chill Outro", desc: "86 BPM · Mellow keys, soft snap groove & warm resolve", bpm: 86 },
  { id: "none", label: "Silent", desc: "No audio track", bpm: 0 }
];

export const VIDEO_CHOREOGRAPHIES: Array<{ id: VideoChoreographyId; label: string }> = [
  { id: "shutter-slate", label: "Cinema Letterbox & Photo Zoom" },
  { id: "swiss-wipe", label: "Editorial Split Wipe & Lower Third" },
  { id: "kinetic-stack", label: "Multi-Beat Kinetic Type Reveal" },
  { id: "broadcast-sting", label: "Newsroom Diagonal Blade Sting" },
  { id: "editorial-iris", label: "Framed Gallery Aperture Reveal" },
  { id: "split-curtain", label: "Dual Curtain Matchday Reveal" },
  { id: "stripe-pulse", label: "Beat-Synced Audio Visualizer" },
  { id: "minimal-cut", label: "Multi-Act Keynote Title Cut" },
  { id: "end-screen-dual", label: "YouTube 20s Dual End Screen" },
  { id: "credits-roll", label: "Cinema Vertical Credits Roll" }
];

// Browser-only cached image loader (safe in Node.js unit tests)
const IMG_CACHE = new Map<string, HTMLImageElement>();
const IMG_LISTENERS = new Set<() => void>();

export function subscribeVideoImages(cb: () => void): () => void {
  IMG_LISTENERS.add(cb);
  return () => IMG_LISTENERS.delete(cb);
}

function getCachedPhoto(src?: string): HTMLImageElement | null {
  if (!src || typeof window === "undefined" || typeof Image === "undefined") return null;
  const cached = IMG_CACHE.get(src);
  if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;
  const img = new Image();
  img.onload = () => {
    IMG_LISTENERS.forEach(fn => {
      try {
        fn();
      } catch {
        // ignore listener errors
      }
    });
  };
  img.src = src;
  IMG_CACHE.set(src, img);
  return null;
}

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function hexAlpha(hex: string, a: number): string {
  const c = hex.replace("#", "");
  if (c.length !== 6) return `rgba(255,255,255,${a})`;
  return `rgba(${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)},${a})`;
}

function isDarkHex(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length !== 6) return true;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 0.299 + g * 0.587 + b * 0.114) < 128;
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
  panX = 0,
  panY = 0
) {
  if (typeof ctx.drawImage !== "function" || !img.naturalWidth || !img.naturalHeight) return;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2 + panX * (dw - w) * 0.35;
  const dy = y + (h - dh) / 2 + panY * (dh - h) * 0.35;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawSoftVignette(ctx: CanvasRenderingContext2D, W: number, H: number, dark: boolean) {
  if (typeof ctx.createRadialGradient !== "function") return;
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, W * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, dark ? "rgba(0,0,0,0.48)" : "rgba(20,16,12,0.16)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function formatTimecode(tSec: number): string {
  const s = Math.max(0, Math.floor(tSec));
  const m = Math.floor(s / 60);
  const f = Math.floor((tSec % 1) * 24);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

/**
 * Draws a single frame (tSec in [0, item.durationSec]) of any of the 10 multi-act
 * broadcast-grade video intro / outro choreographies.
 * Safe in Node.js unit test mocks (guards createRadialGradient / drawImage).
 */
export function drawVideoSequenceFrame(
  ctx: CanvasRenderingContext2D,
  item: VideoTemplateItem,
  W: number,
  H: number,
  tSec: number
) {
  const dur = Math.max(1, item.durationSec);
  const p = Math.max(0, Math.min(1, tSec / dur));
  const fadeIn = Math.min(1, tSec / 0.45);
  const fadeOut = p > 0.9 ? Math.max(0, 1 - (p - 0.9) / 0.1) : 1;
  const masterAlpha = fadeIn * fadeOut;
  const dark = isDarkHex(item.background);
  const photo = getCachedPhoto(item.photoSrc);

  const f = item.fontFamily;
  const mono = "'IBM Plex Mono', Consolas, monospace";
  const sans = "Inter, system-ui, sans-serif";
  const bpm = VIDEO_SOUNDTRACKS.find(s => s.id === item.soundtrack)?.bpm || 96;
  const beatPulse = Math.pow(Math.max(0, Math.cos(tSec * (bpm / 60) * Math.PI * 2)), 4);

  // Active rotating beat caption during long 10–20s holds
  const beatLines = item.beats?.length ? item.beats : [item.subtitle, item.eyebrow, item.brand];
  const actProgress = Math.max(0, Math.min(1, (tSec - 2.6) / Math.max(1, dur - 4.0)));
  const activeBeat = beatLines[Math.min(beatLines.length - 1, Math.floor(actProgress * beatLines.length))] || item.subtitle;

  ctx.save();
  ctx.fillStyle = item.background;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid texture on base surface
  ctx.strokeStyle = hexAlpha(item.foreground, 0.035);
  ctx.lineWidth = 1;
  const gStep = Math.max(80, Math.round(W / 12));
  for (let gx = gStep; gx < W; gx += gStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }

  ctx.textBaseline = "middle";
  ctx.globalAlpha = masterAlpha;

  switch (item.choreography) {
    case "shutter-slate": {
      // Multi-act cinema opening: slow Ken Burns photo + letterbox retract + Act 1 teaser → Act 2 title → Act 3 chapter hold
      if (photo) {
        const z = 1.04 + p * 0.14;
        const px = Math.sin(p * Math.PI) * 0.45 - 0.15;
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.58;
        drawCoverPhoto(ctx, photo, 0, 0, W, H, z, px, -0.05);
        ctx.restore();
        ctx.fillStyle = dark ? "rgba(8,8,10,0.48)" : "rgba(244,240,234,0.62)";
        ctx.fillRect(0, 0, W, H);
        drawSoftVignette(ctx, W, H, dark);
      }

      const open = easeOutCubic(Math.min(1, tSec / 1.8));
      const barH = Math.round(H * (0.46 - 0.345 * open));

      if (tSec < 2.1) {
        // Act 1: Cold open slate stamp
        const a1 = easeOutCubic(tSec / 0.5) * (tSec > 1.7 ? Math.max(0, 1 - (tSec - 1.7) / 0.4) : 1);
        ctx.save();
        ctx.globalAlpha = masterAlpha * a1;
        ctx.textAlign = "center";
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.026)}px ${mono}`;
        ctx.fillText(`${item.brand.toUpperCase()}  ·  PRESENTS`, W / 2, H * 0.5);
        ctx.restore();
      } else {
        // Act 2 & 3: Hero title with smooth settle + rotating chapter strip
        const reveal = easeOutCubic((tSec - 2.1) / 1.1);
        ctx.save();
        ctx.translate(W / 2, H / 2);
        const s = 1.05 - 0.05 * easeOutCubic((tSec - 2.1) / 4);
        ctx.scale(s, s);
        ctx.globalAlpha = masterAlpha * reveal;
        ctx.textAlign = "center";
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
        ctx.fillText(item.eyebrow.toUpperCase(), 0, -H * 0.12);
        ctx.fillStyle = dark ? "#ffffff" : item.foreground;
        ctx.font = `800 ${Math.round(H * 0.118)}px ${f}`;
        ctx.fillText(item.title, 0, 0);
        ctx.fillStyle = item.accent;
        ctx.fillRect(-W * 0.06 * reveal, H * 0.09, W * 0.12 * reveal, 2.5);
        ctx.fillStyle = dark ? "rgba(245,243,238,0.88)" : item.muted;
        ctx.font = `500 ${Math.round(H * 0.03)}px ${sans}`;
        ctx.fillText(tSec > 5.0 ? activeBeat : item.subtitle, 0, H * 0.155);
        ctx.restore();
      }

      // Letterbox cinema mattes
      ctx.fillStyle = "#08080a";
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
      ctx.fillStyle = hexAlpha(item.accent, 0.7);
      ctx.fillRect(0, barH, W, 1.5);
      ctx.fillRect(0, H - barH - 1.5, W, 1.5);
      break;
    }

    case "swiss-wipe": {
      // Architectural split: left photo panel sliding cleanly against Swiss typographic right column
      const splitIn = easeInOutCubic(Math.min(1, tSec / 1.5));
      const photoW = Math.round(W * (0.15 + 0.29 * splitIn));
      if (photo) {
        drawCoverPhoto(ctx, photo, 0, 0, photoW, H, 1.05 + p * 0.12, p * 0.35 - 0.15, 0);
        ctx.fillStyle = hexAlpha(item.accent, 0.22);
        ctx.fillRect(0, 0, photoW, H);
      } else {
        ctx.fillStyle = item.accent;
        ctx.fillRect(0, 0, photoW, H);
      }
      // Sharp vertical seam rule
      ctx.fillStyle = item.accent;
      ctx.fillRect(photoW, 0, 4, H);

      const lx = photoW + W * 0.055;
      const reveal = easeOutCubic((tSec - 0.8) / 1.0);
      ctx.save();
      ctx.globalAlpha = masterAlpha * reveal;
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), lx, H * 0.27);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.088)}px ${f}`;
      ctx.fillText(item.title, lx, H * 0.42 + (1 - reveal) * 26);
      ctx.fillStyle = hexAlpha(item.foreground, 0.2);
      ctx.fillRect(lx, H * 0.53, (W - lx - W * 0.06) * easeOutCubic((tSec - 1.2) / 1.2), 2);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.029)}px ${sans}`;
      ctx.fillText(tSec > 4.2 ? activeBeat : item.subtitle, lx, H * 0.61);

      // Chapter indicator dots on bottom left of right column
      const count = beatLines.length;
      const activeIdx = Math.min(count - 1, Math.floor(actProgress * count));
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = i === activeIdx ? item.accent : hexAlpha(item.foreground, 0.22);
        ctx.fillRect(lx + i * 38, H * 0.72, i === activeIdx ? 28 : 16, 4);
      }
      ctx.restore();

      // Corner brand tag on photo panel
      ctx.fillStyle = "rgba(0,0,0,0.68)";
      ctx.fillRect(W * 0.03, H * 0.06, Math.min(photoW - W * 0.06, 220), 34);
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 14px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillText(item.brand.toUpperCase(), W * 0.042, H * 0.06 + 17);
      break;
    }

    case "kinetic-stack": {
      // Multi-beat masked baseline reveal + subtle tinted photographic plate on right
      if (photo) {
        const px = W * 0.56;
        const pw = W * 0.39;
        const py = H * 0.14;
        const ph = H * 0.66;
        ctx.save();
        ctx.globalAlpha = masterAlpha * easeOutCubic((tSec - 0.3) / 1.2);
        drawCoverPhoto(ctx, photo, px, py, pw, ph, 1.03 + p * 0.1, 0, Math.sin(p * 3) * 0.15);
        ctx.strokeStyle = hexAlpha(item.accent, 0.65);
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, pw, ph);
        ctx.restore();
      }
      const words = item.title.split(/\s+/).filter(Boolean);
      const wordSz = Math.round(H * (words.length > 3 ? 0.088 : 0.118));
      const padX = W * 0.065;
      ctx.textAlign = "left";
      words.slice(0, 4).forEach((w, idx) => {
        const local = easeOutCubic((tSec - 0.35 - idx * 0.32) / 0.65);
        const y = H * 0.25 + idx * wordSz * 0.96;
        ctx.save();
        ctx.beginPath();
        ctx.rect(padX, y - wordSz * 0.62, W * 0.48, wordSz * 1.15);
        ctx.clip();
        ctx.fillStyle = idx === words.length - 1 ? item.accent : item.foreground;
        ctx.font = `900 ${wordSz}px ${f}`;
        ctx.fillText(w.toUpperCase(), padX, y + (1 - local) * wordSz * 0.95);
        ctx.restore();
      });

      const subP = easeOutCubic((tSec - 1.8) / 0.7);
      ctx.globalAlpha = masterAlpha * subP;
      ctx.fillStyle = item.accent;
      ctx.fillRect(padX, H * 0.77, W * 0.06 * subP, 4);
      ctx.fillStyle = item.muted;
      ctx.font = `600 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(tSec > 4.5 ? activeBeat.toUpperCase() : item.eyebrow.toUpperCase(), padX, H * 0.83);
      ctx.fillStyle = item.foreground;
      ctx.font = `500 ${Math.round(H * 0.026)}px ${sans}`;
      ctx.fillText(item.subtitle, padX, H * 0.885);
      break;
    }

    case "broadcast-sting": {
      // Authentic newsroom diagonal blade sting + full photographic bureau backdrop + live ticker bar
      if (photo) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.45;
        drawCoverPhoto(ctx, photo, 0, 0, W, H, 1.03 + p * 0.12, p * 0.4 - 0.2, 0);
        ctx.restore();
        ctx.fillStyle = hexAlpha(item.background, 0.72);
        ctx.fillRect(0, 0, W, H);
      }
      // Opening fast diagonal sweep blade
      const blade = easeOutCubic(Math.min(1, tSec / 1.0));
      if (tSec < 1.8) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * (1 - Math.max(0, (tSec - 1.1) / 0.7));
        ctx.fillStyle = item.accent;
        const bx = -W * 0.25 + blade * W * 1.4;
        ctx.beginPath();
        ctx.moveTo(bx - 160, 0);
        ctx.lineTo(bx + 90, 0);
        ctx.lineTo(bx - 150, H);
        ctx.lineTo(bx - 400, H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const plate = easeOutCubic((tSec - 0.75) / 0.85);
      const px = W * 0.065;
      const py = H * 0.34;
      ctx.fillStyle = item.accent;
      ctx.fillRect(px, py, 10, H * 0.29 * plate);
      ctx.save();
      ctx.globalAlpha = masterAlpha * plate;
      ctx.fillStyle = item.accent;
      ctx.fillRect(px + 26, py, 174, 36);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 16px ${mono}`;
      ctx.textAlign = "center";
      ctx.fillText(item.brand.toUpperCase().slice(0, 12), px + 113, py + 18);
      ctx.textAlign = "left";
      ctx.fillStyle = dark ? "#d8dde6" : item.muted;
      ctx.font = `700 ${Math.round(H * 0.023)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), px + 218, py + 18);
      ctx.fillStyle = dark ? "#ffffff" : item.foreground;
      ctx.font = `800 ${Math.round(H * 0.105)}px ${f}`;
      ctx.fillText(item.title, px + 26, py + H * 0.135);
      ctx.fillStyle = dark ? "#c9d1dc" : item.muted;
      ctx.font = `500 ${Math.round(H * 0.03)}px ${sans}`;
      ctx.fillText(tSec > 4.2 ? activeBeat : item.subtitle, px + 26, py + H * 0.235);
      ctx.restore();

      // Scrolling newsroom lower ticker strip (active during full 10–20s broadcast hold!)
      const ty = H * 0.84;
      ctx.fillStyle = dark ? "rgba(8,10,14,0.9)" : item.foreground;
      ctx.fillRect(0, ty, W, H * 0.075);
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, ty, 168, H * 0.075);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 16px ${mono}`;
      ctx.textAlign = "center";
      ctx.fillText("HEADLINES", 84, ty + H * 0.0375);
      const tickerText = `${item.brand.toUpperCase()}  ·  ${beatLines.join("   •   ")}   •   ${item.subtitle}   •   `;
      ctx.save();
      ctx.beginPath();
      ctx.rect(180, ty, W - 196, H * 0.075);
      ctx.clip();
      ctx.textAlign = "left";
      ctx.fillStyle = dark ? "#f1f3f6" : "#ffffff";
      ctx.font = `600 18px ${sans}`;
      const scrollX = W - ((tSec * 92) % (W * 1.4));
      ctx.fillText(tickerText + tickerText, scrollX - 240, ty + H * 0.0375);
      ctx.restore();
      break;
    }

    case "editorial-iris": {
      // Gallery monograph framing: photo inside expanding framed window with quiet serif typography
      const ap = easeOutCubic(Math.min(1, tSec / 1.9));
      const pad = W * 0.07;
      const frameW = W - pad * 2;
      const frameH = H * 0.78;
      if (photo) {
        const iw = frameW * (0.68 + 0.32 * ap);
        const ih = frameH * (0.68 + 0.32 * ap);
        ctx.save();
        ctx.globalAlpha = masterAlpha * (dark ? 0.5 : 0.32);
        drawCoverPhoto(ctx, photo, (W - iw) / 2, (H - ih) / 2, iw, ih, 1.04 + p * 0.1, 0, -0.05);
        ctx.restore();
      }
      ctx.strokeStyle = hexAlpha(item.accent, 0.85);
      ctx.lineWidth = 1.75;
      const bw = frameW * (0.45 + 0.55 * ap);
      const bh = frameH * (0.45 + 0.55 * ap);
      ctx.strokeRect((W - bw) / 2, (H - bh) / 2, bw, bh);

      ctx.textAlign = "center";
      ctx.globalAlpha = masterAlpha * easeOutCubic((tSec - 0.6) / 1.1);
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.023)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.34);
      ctx.fillStyle = dark ? "#faf7f2" : item.foreground;
      ctx.font = `700 ${Math.round(H * 0.11)}px ${f}`;
      ctx.fillText(item.title, W / 2, H * 0.49);
      ctx.fillStyle = item.accent;
      ctx.fillRect(W / 2 - 48, H * 0.585, 96, 2);
      ctx.fillStyle = dark ? "rgba(250,247,242,0.82)" : item.muted;
      ctx.font = `500 ${Math.round(H * 0.029)}px ${sans}`;
      ctx.fillText(tSec > 5.2 ? activeBeat : item.subtitle, W / 2, H * 0.655);
      ctx.fillStyle = item.foreground;
      ctx.font = `700 14px ${mono}`;
      ctx.fillText(item.brand.toUpperCase(), W / 2, H * 0.82);
      break;
    }

    case "split-curtain": {
      // Matchday / sports broadcast curtain parting to reveal dramatic stadium photo & beat-pulsed rule
      if (photo) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.56;
        drawCoverPhoto(ctx, photo, 0, 0, W, H, 1.06 + p * 0.12 + beatPulse * 0.015, 0, 0);
        ctx.restore();
        ctx.fillStyle = hexAlpha(item.background, 0.56);
        ctx.fillRect(0, 0, W, H);
      }

      const open = easeInOutCubic(Math.min(1, (tSec - 0.35) / 1.5));
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.025)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.33);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(H * 0.135)}px ${f}`;
      ctx.fillText(item.title.toUpperCase(), W / 2, H * 0.49);
      const lineW = W * (0.18 + beatPulse * 0.08);
      ctx.fillStyle = item.accent;
      ctx.fillRect(W / 2 - lineW / 2, H * 0.595, lineW, 4);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = `600 ${Math.round(H * 0.03)}px ${sans}`;
      ctx.fillText(tSec > 4.2 ? activeBeat : item.subtitle, W / 2, H * 0.675);

      const cw = (W / 2) * (1 - open);
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, 0, cw, H);
      ctx.fillRect(W - cw, 0, cw, H);
      break;
    }

    case "stripe-pulse": {
      // Podcast / music studio beat-synced visualizer + circular framed studio photo badge
      if (photo) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.25;
        drawCoverPhoto(ctx, photo, 0, 0, W, H, 1.05 + p * 0.08, 0, 0);
        ctx.restore();
        ctx.fillStyle = hexAlpha(item.background, 0.72);
        ctx.fillRect(0, 0, W, H);
      }

      const bars = 36;
      const bw = (W * 0.74) / bars;
      const startX = W * 0.13;
      const baseY = H * 0.66;
      for (let i = 0; i < bars; i++) {
        const wave = Math.abs(Math.sin(tSec * 5.2 + i * 0.48) * Math.cos(tSec * 2.1 - i * 0.21));
        const amp = 0.22 + wave * 0.62 + beatPulse * 0.26;
        const bh = Math.max(8, amp * H * 0.24 * easeOutCubic(Math.min(1, tSec / 1.0)));
        ctx.fillStyle = i % 4 === 0 ? item.accent : hexAlpha(item.foreground, 0.28);
        ctx.fillRect(startX + i * bw + 2, baseY - bh / 2, Math.max(4, bw - 6), bh);
      }

      ctx.textAlign = "center";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.023)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.21);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.095)}px ${f}`;
      ctx.fillText(item.title, W / 2, H * 0.34);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.029)}px ${sans}`;
      ctx.fillText(tSec > 4.5 ? activeBeat : item.subtitle, W / 2, H * 0.855);
      break;
    }

    case "minimal-cut": {
      // Multi-act keynote opening: Act 1 brand mark → Act 2 editorial photo & eyebrow → Act 3 locked headline & beats
      ctx.textAlign = "center";
      if (tSec < 2.2) {
        const a = easeOutCubic(tSec / 0.5) * (tSec > 1.85 ? Math.max(0, 1 - (tSec - 1.85) / 0.35) : 1);
        ctx.globalAlpha = masterAlpha * a;
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.048)}px ${mono}`;
        ctx.fillText(item.brand.toUpperCase(), W / 2, H / 2);
      } else if (tSec < 4.6) {
        if (photo) {
          ctx.save();
          ctx.globalAlpha = masterAlpha * 0.4;
          drawCoverPhoto(ctx, photo, W * 0.14, H * 0.14, W * 0.72, H * 0.72, 1.0 + (tSec - 2.2) * 0.04, 0, 0);
          ctx.restore();
        }
        ctx.fillStyle = item.foreground;
        ctx.font = `700 ${Math.round(H * 0.068)}px ${f}`;
        ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H / 2);
      } else {
        const settle = easeOutCubic((tSec - 4.6) / 0.7);
        ctx.fillStyle = item.foreground;
        ctx.font = `800 ${Math.round(H * 0.112)}px ${f}`;
        ctx.fillText(item.title, W / 2, H * 0.44 + (1 - settle) * 18);
        ctx.fillStyle = item.accent;
        ctx.fillRect(W / 2 - 72 * settle, H * 0.545, 144 * settle, 3.5);
        ctx.fillStyle = item.muted;
        ctx.font = `500 ${Math.round(H * 0.03)}px ${sans}`;
        ctx.fillText(tSec > 7.5 ? activeBeat : item.subtitle, W / 2, H * 0.635);
      }
      break;
    }

    case "end-screen-dual": {
      // Authentic 15–20s YouTube End Screen: animated video cards + pulsing Subscribe ring + "Next video in..." bar
      if (photo) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.18;
        drawCoverPhoto(ctx, photo, 0, 0, W, H, 1.04 + p * 0.06, 0, 0);
        ctx.restore();
      }
      const drawP = easeOutCubic(Math.min(1, tSec / 1.5));
      const padX = W * 0.065;
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), padX, H * 0.115);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.068)}px ${f}`;
      ctx.fillText(item.title, padX, H * 0.21);

      const slots = (item.creditsLines?.length ? item.creditsLines : ["WATCH NEXT", "FULL PLAYLIST"]).slice(0, 2);
      const bw = W * 0.305;
      const bh = bw * (9 / 16);
      const sy = H * 0.335;
      slots.forEach((lbl, idx) => {
        const bx = padX + idx * (bw + W * 0.028);
        ctx.save();
        ctx.fillStyle = hexAlpha(item.foreground, 0.06);
        ctx.fillRect(bx, sy, bw * drawP, bh);
        if (photo && drawP > 0.45 && idx === 0) {
          ctx.globalAlpha = masterAlpha * 0.35;
          drawCoverPhoto(ctx, photo, bx, sy, bw * drawP, bh, 1.08, 0, 0);
        }
        ctx.restore();
        ctx.strokeStyle = idx === 0 ? item.accent : hexAlpha(item.foreground, 0.38);
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, sy, bw * drawP, bh);
        if (drawP > 0.72) {
          ctx.fillStyle = item.accent;
          ctx.font = `700 13px ${mono}`;
          ctx.fillText(`0${idx + 1} · ${idx === 0 ? "UP NEXT" : "PLAYLIST"}`, bx + 18, sy + 28);
          ctx.fillStyle = item.foreground;
          ctx.font = `700 ${Math.round(H * 0.027)}px ${f}`;
          ctx.fillText(lbl, bx + 18, sy + bh - 26);
        }
      });

      // Pulsing circular Subscribe target on the right
      const rx = W - padX - W * 0.095;
      const ry = sy + bh / 2;
      const rr = Math.min(W, H) * (0.112 + beatPulse * 0.008);
      ctx.strokeStyle = hexAlpha(item.accent, 0.25);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rx, ry, rr + 12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = item.accent;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * drawP);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = item.foreground;
      ctx.font = `800 17px ${mono}`;
      ctx.fillText("SUBSCRIBE", rx, ry - 8);
      ctx.fillStyle = item.muted;
      ctx.font = `500 14px ${sans}`;
      ctx.fillText(item.brand.slice(0, 18), rx, ry + 20);

      // Authentic end-screen countdown bar
      const rem = Math.max(0, Math.ceil(dur - tSec));
      ctx.textAlign = "left";
      ctx.fillStyle = hexAlpha(item.foreground, 0.16);
      ctx.fillRect(padX, H * 0.855, W - padX * 2, 2);
      ctx.fillStyle = item.accent;
      ctx.fillRect(padX, H * 0.855, (W - padX * 2) * p, 3);
      ctx.fillStyle = item.muted;
      ctx.font = `500 18px ${sans}`;
      ctx.fillText(item.subtitle, padX, H * 0.915);
      ctx.textAlign = "right";
      ctx.fillStyle = item.foreground;
      ctx.font = `700 15px ${mono}`;
      ctx.fillText(`NEXT IN ${String(rem).padStart(2, "0")}S`, W - padX, H * 0.915);
      break;
    }

    case "credits-roll": {
      // Smooth two-column cinema end credits paced properly across 15–20 seconds
      if (photo) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.16;
        drawCoverPhoto(ctx, photo, 0, 0, W, H, 1.04 + p * 0.08, 0, 0);
        ctx.restore();
      }
      const lines = item.creditsLines?.length
        ? item.creditsLines
        : ["Directed By", "Studio One", "Director of Photography", "Elena Vasquez", "Sound Design", "DRIX Audio Lab", "Colorist", "Post Suite"];
      const pairs: Array<[string, string]> = [];
      for (let i = 0; i < lines.length; i += 2) {
        pairs.push([lines[i] || "", lines[i + 1] || ""]);
      }
      const totalTravel = H * 1.1 + pairs.length * 98;
      const startY = H * 0.88 - Math.min(1, p / 0.8) * totalTravel * 0.84;
      pairs.forEach(([role, name], idx) => {
        const y = startY + idx * 96;
        if (y < -48 || y > H + 48) return;
        ctx.textAlign = "right";
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.025)}px ${mono}`;
        ctx.fillText(role.toUpperCase(), W / 2 - 30, y);
        ctx.textAlign = "left";
        ctx.fillStyle = item.foreground;
        ctx.font = `700 ${Math.round(H * 0.052)}px ${f}`;
        ctx.fillText(name, W / 2 + 30, y);
      });

      if (p > 0.78) {
        const hold = easeOutCubic((p - 0.78) / 0.12);
        ctx.globalAlpha = masterAlpha * hold;
        ctx.fillStyle = item.background;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = hexAlpha(item.accent, 0.55);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W * 0.12, H * 0.16, W * 0.76, H * 0.68);
        ctx.textAlign = "center";
        ctx.fillStyle = item.foreground;
        ctx.font = `800 ${Math.round(H * 0.09)}px ${f}`;
        ctx.fillText(item.title, W / 2, H * 0.45);
        ctx.fillStyle = item.accent;
        ctx.font = `700 16px ${mono}`;
        ctx.fillText(item.brand.toUpperCase(), W / 2, H * 0.575);
      }
      break;
    }
  }

  // Subtle production timecode stamp + progress hairline on non-outro frames
  if (item.choreography !== "credits-roll" && item.choreography !== "end-screen-dual") {
    ctx.globalAlpha = masterAlpha * 0.6;
    ctx.textAlign = "right";
    ctx.fillStyle = dark ? "#d4d4d8" : item.muted;
    ctx.font = `600 ${Math.max(10, Math.round(H * 0.018))}px ${mono}`;
    ctx.fillText(`TC ${formatTimecode(tSec)}  ·  ${item.brand.toUpperCase()}`, W - W * 0.045, H * 0.945);
    ctx.textAlign = "left";
    ctx.fillStyle = hexAlpha(item.foreground, 0.2);
    ctx.fillRect(W * 0.045, H * 0.945, W * 0.14, 2);
    ctx.fillStyle = item.accent;
    ctx.fillRect(W * 0.045, H * 0.945, W * 0.14 * p, 2);
  }

  ctx.restore();
}

// ── STUDIO WEB AUDIO SYNTHESIS HELPERS (Everyday YouTube Sounds) ─────────────

function createNoiseBuffer(ctx: AudioContext, seconds = 2.0): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish tilt for warmer, natural noise (less harsh hiss)
      b0 = 0.997 * b0 + white * 0.05;
      b1 = 0.985 * b1 + white * 0.09;
      data[i] = Math.max(-1, Math.min(1, b0 + b1 + white * 0.45));
    }
  }
  return buf;
}

function createStudioReverb(ctx: AudioContext, seconds = 1.8, decay = 2.6): ConvolverNode {
  const len = Math.floor(ctx.sampleRate * seconds);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const n = (Math.random() * 2 - 1) * env;
      lp = lp * 0.62 + n * 0.38; // velvet damped room tail
      data[i] = lp;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  return conv;
}

function noteHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Schedules a full 10–20s studio-produced stereo soundtrack designed to sound like
 * everyday YouTube intros & outros — warm Rhodes chords, crisp drum grooves, handclaps,
 * plucked hooks, noise risers/whooshes, finger bass, vinyl warmth & studio room reverb.
 */
export function scheduleVideoSoundtrack(
  ctx: AudioContext,
  soundtrack: VideoSoundtrackId,
  durationSec: number,
  target?: AudioNode
) {
  if (soundtrack === "none") return;

  const t0 = ctx.currentTime + 0.04;
  const dur = Math.max(4, durationSec);

  // Master Bus: Compressor → Warm High-Shelf → Master Gain (smooth fade in/out)
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 18;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.008;
  comp.release.value = 0.16;

  const tilt = ctx.createBiquadFilter();
  tilt.type = "highshelf";
  tilt.frequency.value = 8500;
  tilt.gain.value = -2.5;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t0);
  master.gain.linearRampToValueAtTime(0.78, t0 + 0.08);
  master.gain.setValueAtTime(0.78, t0 + Math.max(0.2, dur - 1.35));
  master.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.04);

  const reverb = createStudioReverb(ctx, soundtrack === "cinema-trailer" ? 2.8 : 1.5, soundtrack === "cinema-trailer" ? 2.2 : 2.9);
  const wetGain = ctx.createGain();
  wetGain.gain.value = soundtrack === "cinema-trailer" || soundtrack === "outro-chill" ? 0.34 : 0.22;

  const dryBus = ctx.createGain();
  dryBus.gain.value = 1.0;

  dryBus.connect(comp);
  dryBus.connect(reverb);
  reverb.connect(wetGain);
  wetGain.connect(comp);
  comp.connect(tilt);
  tilt.connect(master);
  master.connect(target ?? ctx.destination);

  const noiseBuf = createNoiseBuffer(ctx, 2.5);

  const playKick = (time: number, vol = 0.72, startFreq = 158, endFreq = 46, decay = 0.24) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, t0 + time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + time + 0.09);
    g.gain.setValueAtTime(0.0001, t0 + time);
    g.gain.linearRampToValueAtTime(vol, t0 + time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + time + decay);
    osc.connect(g);
    g.connect(dryBus);
    osc.start(t0 + time);
    osc.stop(t0 + time + decay + 0.05);

    // Subtle beater click
    const click = ctx.createBufferSource();
    click.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400;
    bp.Q.value = 2.0;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(vol * 0.16, t0 + time);
    cg.gain.exponentialRampToValueAtTime(0.0001, t0 + time + 0.018);
    click.connect(bp);
    bp.connect(cg);
    cg.connect(dryBus);
    click.start(t0 + time);
    click.stop(t0 + time + 0.03);
  };

  const playClap = (time: number, vol = 0.34, tight = false) => {
    const bursts = tight ? [0, 0.008] : [0, 0.011, 0.022];
    bursts.forEach((off, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1650 + idx * 240;
      bp.Q.value = tight ? 1.8 : 1.1;
      const g = ctx.createGain();
      const tail = idx === bursts.length - 1 ? (tight ? 0.12 : 0.21) : 0.022;
      g.gain.setValueAtTime(0.0001, t0 + time + off);
      g.gain.linearRampToValueAtTime(vol * (idx === bursts.length - 1 ? 1 : 0.6), t0 + time + off + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + time + off + tail);
      src.connect(bp);
      bp.connect(g);
      g.connect(dryBus);
      src.start(t0 + time + off, Math.random() * 1.2);
      src.stop(t0 + time + off + tail + 0.04);
    });
    // Snare body pop
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(215, t0 + time);
    body.frequency.exponentialRampToValueAtTime(118, t0 + time + 0.08);
    bg.gain.setValueAtTime(vol * 0.28, t0 + time);
    bg.gain.exponentialRampToValueAtTime(0.0001, t0 + time + 0.1);
    body.connect(bg);
    bg.connect(dryBus);
    body.start(t0 + time);
    body.stop(t0 + time + 0.12);
  };

  const playHat = (time: number, vol = 0.09, open = false, pan = 0.18) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6800;
    const g = ctx.createGain();
    const dec = open ? 0.22 : 0.048;
    g.gain.setValueAtTime(vol, t0 + time);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + time + dec);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    src.connect(hp);
    hp.connect(g);
    g.connect(p);
    p.connect(dryBus);
    src.start(t0 + time, Math.random());
    src.stop(t0 + time + dec + 0.03);
  };

  const playRhodesChord = (midis: number[], time: number, len: number, vol = 0.11, pan = 0) => {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(2600, t0 + time);
    lp.frequency.exponentialRampToValueAtTime(680, t0 + time + len);
    lp.connect(p);
    p.connect(dryBus);

    midis.forEach((m, i) => {
      const f = noteHz(m);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      o1.type = "sine";
      o2.type = "triangle";
      o1.frequency.value = f;
      o2.frequency.value = f * 2; // gentle bell tine
      o1.detune.value = (i - 1.5) * 3.5;

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.22, t0 + time);
      g2.gain.exponentialRampToValueAtTime(0.005, t0 + time + Math.min(0.45, len * 0.4));

      g.gain.setValueAtTime(0.0001, t0 + time);
      g.gain.linearRampToValueAtTime(vol, t0 + time + 0.014 + i * 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + time + len);

      o1.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(lp);
      o1.start(t0 + time);
      o2.start(t0 + time);
      o1.stop(t0 + time + len + 0.06);
      o2.stop(t0 + time + len + 0.06);
    });
  };

  const playPluck = (midi: number, time: number, len = 0.45, vol = 0.14, pan = 0, bright = 2400) => {
    const f = noteHz(midi);
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f * 1.006, t0 + time);
    osc.frequency.exponentialRampToValueAtTime(f, t0 + time + 0.015);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(bright, t0 + time);
    lp.frequency.exponentialRampToValueAtTime(420, t0 + time + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0 + time);
    g.gain.linearRampToValueAtTime(vol, t0 + time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + time + len);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    osc.connect(lp);
    lp.connect(g);
    g.connect(p);
    p.connect(dryBus);
    osc.start(t0 + time);
    osc.stop(t0 + time + len + 0.04);
  };

  const playBass = (midi: number, time: number, len: number, vol = 0.24) => {
    const f = noteHz(midi);
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = f;
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(340, t0 + time);
    lp.frequency.exponentialRampToValueAtTime(140, t0 + time + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0 + time);
    g.gain.linearRampToValueAtTime(vol, t0 + time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + time + len);
    osc.connect(lp);
    sub.connect(g);
    lp.connect(g);
    g.connect(dryBus);
    osc.start(t0 + time);
    sub.start(t0 + time);
    osc.stop(t0 + time + len + 0.05);
    sub.stop(t0 + time + len + 0.05);
  };

  const playWhoosh = (start: number, len = 1.1, up = true, vol = 0.22) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(up ? 190 : 3200, t0 + start);
    bp.frequency.exponentialRampToValueAtTime(up ? 3800 : 180, t0 + start + len);
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(-0.65, t0 + start);
    p.pan.linearRampToValueAtTime(0.65, t0 + start + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0 + start);
    g.gain.exponentialRampToValueAtTime(vol, t0 + start + len * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + len);
    src.connect(bp);
    bp.connect(g);
    g.connect(p);
    p.connect(dryBus);
    src.start(t0 + start);
    src.stop(t0 + start + len + 0.05);
  };

  const playVinylBed = (vol = 0.014) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 3200;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(bp);
    bp.connect(g);
    g.connect(dryBus);
    src.start(t0);
    src.stop(t0 + dur);
  };

  // ── 8 EVERYDAY YOUTUBE-STYLE SOUNDTRACK ARRANGEMENTS (10–20s ARCS) ────────

  if (soundtrack === "lofi-vlog") {
    playVinylBed(0.016);
    playWhoosh(0.15, 0.9, true, 0.14);
    const b = 60 / 84;
    const chords = [
      [53, 57, 60, 64, 67], // Fmaj9
      [52, 55, 59, 62, 67], // Em7
      [50, 53, 57, 60, 64], // Dm9
      [48, 52, 55, 59, 62]  // Cmaj9
    ];
    const barLen = b * 4;
    const bars = Math.ceil(dur / barLen);
    for (let bar = 0; bar < bars; bar++) {
      const bt = bar * barLen;
      const c = chords[bar % chords.length];
      playRhodesChord(c, bt, Math.min(barLen * 0.98, dur - bt), 0.11, bar % 2 === 0 ? -0.14 : 0.14);
      playBass(c[0] - 12, bt, barLen * 0.48, 0.22);
      if (bt + b * 2 < dur) playBass(c[0] - 12, bt + b * 2, barLen * 0.45, 0.18);
      if (bt < dur - 0.5) {
        playKick(bt, 0.65);
        playKick(bt + b * 2.52, 0.46); // swung offbeat kick
        if (bt + b < dur) playClap(bt + b, 0.26, false);
        if (bt + b * 3 < dur) playClap(bt + b * 3, 0.28, false);
        for (let s = 0; s < 8; s++) {
          const swing = s % 2 === 1 ? b * 0.08 : 0;
          const ht = bt + s * (b * 0.5) + swing;
          if (ht < dur - 0.2) playHat(ht, s % 2 === 0 ? 0.08 : 0.045, s === 6, s % 2 === 0 ? -0.2 : 0.22);
        }
      }
    }
  } else if (soundtrack === "upbeat-creator") {
    playWhoosh(0.05, 0.85, true, 0.22);
    const b = 60 / 112;
    const chords = [
      [60, 64, 67, 71], // Cmaj7
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [55, 59, 62, 67]  // Gadd9
    ];
    const hook = [72, 76, 79, 76, 74, 72, 74, 79];
    const barLen = b * 4;
    const bars = Math.ceil(dur / barLen);
    for (let bar = 0; bar < bars; bar++) {
      const bt = bar * barLen;
      const c = chords[bar % chords.length];
      playRhodesChord(c, bt, barLen * 0.5, 0.085, 0.12);
      for (let q = 0; q < 4; q++) {
        const qt = bt + q * b;
        if (qt > dur - 0.4) break;
        if (bar >= 1 || q >= 2) {
          playKick(qt, 0.68, 165, 48, 0.2);
          if (q === 1 || q === 3) playClap(qt, 0.34, true);
        }
        playHat(qt + b * 0.5, 0.09, q === 3, 0.2);
        playBass(c[0] - 24, qt + b * 0.5, b * 0.4, 0.2);
      }
      // Catchy plucked everyday YouTube hook
      if (bar >= 0) {
        for (let k = 0; k < 8; k++) {
          const kt = bt + k * (b * 0.5);
          if (kt < dur - 0.4 && (k % 3 !== 2)) {
            playPluck(hook[(bar * 2 + k) % hook.length], kt, 0.35, 0.12, k % 2 === 0 ? -0.25 : 0.25, 3200);
          }
        }
      }
    }
  } else if (soundtrack === "podcast-chill") {
    playVinylBed(0.012);
    const b = 60 / 90;
    const chords = [
      [50, 53, 57, 60], // Dm7
      [55, 59, 62, 65], // G7
      [48, 52, 55, 59], // Cmaj7
      [45, 48, 52, 55]  // Am7
    ];
    const barLen = b * 4;
    const bars = Math.ceil(dur / barLen);
    for (let bar = 0; bar < bars; bar++) {
      const bt = bar * barLen;
      const c = chords[bar % chords.length];
      playRhodesChord(c, bt, barLen * 0.9, 0.1, -0.1);
      playBass(c[0] - 12, bt, b * 1.8, 0.24);
      if (bt + b * 2 < dur) playBass(c[2] - 12, bt + b * 2, b * 1.4, 0.18);
      if (bt < dur - 0.5) {
        playKick(bt, 0.62, 140, 44, 0.26);
        if (bt + b * 1.5 < dur) playKick(bt + b * 1.5, 0.35, 130, 46, 0.2);
        if (bt + b < dur) playClap(bt + b, 0.24, false);
        if (bt + b * 3 < dur) playClap(bt + b * 3, 0.24, false);
        for (let s = 0; s < 8; s++) {
          const ht = bt + s * (b * 0.5) + (s % 2 === 1 ? b * 0.06 : 0);
          if (ht < dur - 0.2) playHat(ht, 0.06, false, -0.18);
        }
      }
    }
  } else if (soundtrack === "cinema-trailer") {
    // Slow cinematic build → massive sub drop at ~2.2s → taiko drums & brass swell → piano motif resolve
    playWhoosh(0.1, 2.05, true, 0.32);
    const drop = Math.min(2.2, dur * 0.2);
    playKick(drop, 0.92, 180, 34, 0.95);
    playWhoosh(drop, 1.4, false, 0.18);
    const b = 60 / 76;
    const roots = [38, 34, 36, 41]; // D - Bb - C - F
    for (let t = drop; t < dur - 1.2; t += b * 4) {
      const idx = Math.floor((t - drop) / (b * 4)) % roots.length;
      const r = roots[idx];
      // Warm detuned brass/pad chord
      playRhodesChord([r + 12, r + 19, r + 24, r + 27], t, Math.min(b * 3.9, dur - t), 0.12, 0);
      playBass(r, t, Math.min(b * 3.8, dur - t), 0.28);
      // Taiko tom hits
      playKick(t, 0.78, 128, 38, 0.55);
      if (t + b * 2 < dur - 1.0) playKick(t + b * 2, 0.62, 120, 42, 0.45);
      if (t + b * 3 < dur - 1.0) playClap(t + b * 3, 0.36, false);
      // High reflective piano motif
      playPluck(r + 36, t + b * 0.5, 1.2, 0.1, -0.2, 1900);
      playPluck(r + 31, t + b * 1.5, 1.2, 0.09, 0.2, 1900);
    }
  } else if (soundtrack === "news-broadcast") {
    // Signature BBC/Reuters 4-note marimba news sting + tight driving pulse bed
    playWhoosh(0.0, 0.55, true, 0.18);
    [67, 71, 74, 79].forEach((m, i) => playPluck(m, 0.18 + i * 0.17, 0.55, 0.2, (i - 1.5) * 0.22, 4200));
    const b = 60 / 124;
    const totalBeats = Math.floor((dur - 0.5) / b);
    for (let i = 0; i < totalBeats; i++) {
      const bt = 0.8 + i * b;
      if (bt > dur - 0.6) break;
      const bar = Math.floor(i / 4);
      const chord = bar % 2 === 0 ? [55, 59, 62] : [53, 57, 60];
      if (i % 4 === 0) playRhodesChord(chord, bt, b * 3.2, 0.06, 0);
      playBass(i % 2 === 0 ? chord[0] - 12 : chord[0] - 12 + 7, bt, b * 0.5, 0.22);
      if (i % 2 === 0) playKick(bt, 0.48, 150, 50, 0.14);
      playHat(bt + b * 0.5, 0.075, false, 0.25);
      // Urgent 8th-note marimba tick
      if (i % 4 === 0 || i % 4 === 2) playPluck(chord[2] + 12, bt + b * 0.25, 0.22, 0.07, -0.25, 3600);
    }
    // Crisp ending bulletin button
    [67, 74, 79].forEach(m => playPluck(m, Math.max(1.0, dur - 1.35), 1.2, 0.18, 0, 3800));
  } else if (soundtrack === "stadium-anthem") {
    playWhoosh(0.05, 1.1, true, 0.24);
    const b = 60 / 128;
    const chords = [
      [45, 52, 57, 60], // Am
      [41, 48, 53, 57], // F
      [48, 55, 60, 64], // C
      [43, 50, 55, 59]  // G
    ];
    const beats = Math.floor(dur / b);
    for (let i = 0; i < beats; i++) {
      const bt = i * b;
      if (bt > dur - 0.5) break;
      const bar = Math.floor(i / 4);
      const c = chords[bar % chords.length];
      playKick(bt, 0.84, 175, 44, 0.22);
      if (i % 2 === 1) playClap(bt, 0.44, false); // stomping stadium clap
      playHat(bt + b * 0.5, 0.095, i % 4 === 3, 0.24);
      if (i % 4 === 0) {
        playRhodesChord(c, bt, b * 1.4, 0.14, 0);
        playBass(c[0] - 12, bt, b * 3.6, 0.28);
      }
      if (i % 4 === 2) playRhodesChord(c, bt, b * 0.9, 0.1, 0.15);
    }
  } else if (soundtrack === "acoustic-indie") {
    const b = 60 / 98;
    const arps = [
      [48, 55, 60, 64, 67, 64], // C
      [45, 52, 57, 60, 64, 60], // Am
      [41, 48, 53, 57, 60, 57], // F
      [43, 50, 55, 59, 62, 59]  // G
    ];
    const barLen = b * 4;
    const bars = Math.ceil(dur / barLen);
    for (let bar = 0; bar < bars; bar++) {
      const bt = bar * barLen;
      const notes = arps[bar % arps.length];
      notes.forEach((m, idx) => {
        const nt = bt + idx * (barLen / 6);
        if (nt < dur - 0.4) playPluck(m + 12, nt, 0.72, 0.13, (idx % 2 === 0 ? -1 : 1) * 0.18, 2800);
      });
      if (bt < dur - 0.4) {
        playKick(bt, 0.56, 130, 48, 0.22); // warm stomp kick
        if (bt + b * 2 < dur) playKick(bt + b * 2, 0.48, 128, 48, 0.22);
        if (bt + b < dur) playClap(bt + b, 0.26, true);
        if (bt + b * 3 < dur) playClap(bt + b * 3, 0.28, true);
        for (let s = 0; s < 8; s++) {
          const ht = bt + s * (b * 0.5);
          if (ht < dur - 0.3) playHat(ht, 0.055, false, s % 2 === 0 ? -0.25 : 0.25);
        }
      }
    }
  } else if (soundtrack === "outro-chill") {
    playVinylBed(0.012);
    const b = 60 / 86;
    const chords = [
      [53, 57, 60, 64, 67], // Fmaj9
      [55, 59, 62, 65, 69], // G9
      [52, 55, 59, 62, 67], // Em7
      [48, 52, 55, 59, 64]  // Cmaj9 resolve
    ];
    const barLen = b * 4;
    const bars = Math.ceil(dur / barLen);
    for (let bar = 0; bar < bars; bar++) {
      const bt = bar * barLen;
      const isLast = bar === bars - 1;
      const c = isLast ? chords[3] : chords[bar % chords.length];
      playRhodesChord(c, bt, Math.min(isLast ? barLen : barLen * 0.96, dur - bt), 0.11, 0);
      playBass(c[0] - 12, bt, barLen * 0.85, 0.2);
      if (!isLast && bt < dur - 1.2) {
        playKick(bt, 0.54, 145, 45, 0.24);
        if (bt + b * 2 < dur - 0.8) playClap(bt + b * 2, 0.22, true);
        for (let s = 0; s < 4; s++) {
          const ht = bt + s * b + b * 0.5;
          if (ht < dur - 1.0) playHat(ht, 0.055, false, 0.2);
        }
      }
      if (isLast) {
        // Gentle ending bell chime resolving clean
        [72, 76, 79, 83].forEach((m, i) => playPluck(m, bt + 0.15 + i * 0.18, 2.2, 0.09, (i - 1.5) * 0.2, 2600));
      }
    }
  }
}
