/**
 * DRIX Video Broadcast Motion & Real Studio Audio Engine.
 *
 * 10 genuinely distinct multi-scene broadcast packages (10–20s runtimes):
 *   1. shutter-slate   → A24 / Criterion 3-shot 35mm film sequence w/ sprocket mattes
 *   2. swiss-wipe      → Contact-sheet tilted polaroid desk montage + Swiss grid reveal
 *   3. kinetic-stack   → Beat-synced 4-cut full-bleed montage w/ condensed headline blocks
 *   4. broadcast-sting → 3-zone live TV newsroom (world clocks, LIVE bug, diagonal wipe, ticker)
 *   5. editorial-iris  → Warm sunlit double-exposure crossfade + double-hairline gallery frame
 *   6. split-curtain   → Football matchday TV broadcast (live pitch diagram, scoreboard & commentator card)
 *   7. stripe-pulse    → Podcast video monitor (analog stereo VU peak meters + waveform + ghost ep#)
 *   8. minimal-cut     → Clean architectural keynote chapter sequence
 *   9. end-screen-dual → Authentic 20s YouTube dual end screen (2 live preview frames + Subscribe ring)
 *  10. credits-roll    → Split-screen film festival credits (B&W drifting filmstrip + cast/crew roll)
 *
 * Real recorded CC BY 4.0 studio MP3 tracks in /public/audio/tracks/ (South African percussion &
 * choir, African marimba, Afro/Tropical House, Broadcast Newsroom Orchestra, Live Jazz Guitar,
 * YouTube Guitar, Funk Horns & Bongos, Deep House, Chill End-Screen) + custom user audio upload!
 */

export type VideoSoundtrackId =
  | "none"
  | "sa-anglo-zulu"
  | "sa-kumasi-groove"
  | "afro-house-paradise"
  | "marimba-whimsy"
  | "news-broadcast-real"
  | "jazz-bossa-real"
  | "vlog-inspired-real"
  | "funk-c-funk-real"
  | "house-brain-dance-real"
  | "chill-outro-real"
  | "custom-upload";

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
  photoSources?: string[];
  commentatorLine?: string;
  scoreboard?: string;
  beats?: string[];
  creditsLines?: string[];
};

export const VIDEO_SOUNDTRACKS: Array<{
  id: VideoSoundtrackId;
  label: string;
  desc: string;
  bpm: number;
  file?: string;
  category: string;
}> = [
  { id: "sa-anglo-zulu", label: "SA Heritage Percussion & Choir", desc: "Real studio SA drums, choir & brass · 118 BPM", bpm: 118, file: "/audio/tracks/sa-anglo-zulu.mp3", category: "South African" },
  { id: "sa-kumasi-groove", label: "African Drums & Marimba", desc: "Live conga, shaker & marimba groove · 108 BPM", bpm: 108, file: "/audio/tracks/sa-kumasi-groove.mp3", category: "South African" },
  { id: "afro-house-paradise", label: "Afro / Tropical House", desc: "Warm SA house drums & steel synth · 116 BPM", bpm: 116, file: "/audio/tracks/afro-house-paradise.mp3", category: "South African" },
  { id: "marimba-whimsy", label: "Bright Marimba & Tumba", desc: "Lively African percussion ensemble · 112 BPM", bpm: 112, file: "/audio/tracks/marimba-whimsy.mp3", category: "African" },
  { id: "funk-c-funk-real", label: "Live Funk Bongos & Brass", desc: "Recorded horns, bongos & hype bass · 110 BPM", bpm: 110, file: "/audio/tracks/c-funk.mp3", category: "Sports / Hype" },
  { id: "news-broadcast-real", label: "TV Newsroom Orchestra", desc: "Real bold broadcast horns & pulse · 124 BPM", bpm: 124, file: "/audio/tracks/news-theme.mp3", category: "Broadcast" },
  { id: "vlog-inspired-real", label: "YouTube Vlog Guitar Beat", desc: "Recorded upbeat guitar & groove · 120 BPM", bpm: 120, file: "/audio/tracks/inspired.mp3", category: "Creator" },
  { id: "jazz-bossa-real", label: "Live Jazz Guitar & Bass", desc: "Recorded upright bass, guitar & brushes · 96 BPM", bpm: 96, file: "/audio/tracks/bossa-antigua.mp3", category: "Podcast" },
  { id: "house-brain-dance-real", label: "Deep House 124 BPM", desc: "Driving club & tech house mix · 124 BPM", bpm: 124, file: "/audio/tracks/brain-dance.mp3", category: "DJ / Tech" },
  { id: "chill-outro-real", label: "Chill End-Screen Groove", desc: "Warm downtempo YouTube outro bed · 88 BPM", bpm: 88, file: "/audio/tracks/groove-grove.mp3", category: "Outro" },
  { id: "custom-upload", label: "Custom Audio / Commentary", desc: "Upload your own MP3, WAV or M4A (SA music / commentary)", bpm: 100, category: "Custom" },
  { id: "none", label: "Silent", desc: "No audio track", bpm: 0, category: "None" }
];

export const VIDEO_CHOREOGRAPHIES: Array<{ id: VideoChoreographyId; label: string }> = [
  { id: "shutter-slate", label: "3-Shot 35mm Film Sequence" },
  { id: "swiss-wipe", label: "Polaroid Contact-Sheet Desk" },
  { id: "kinetic-stack", label: "4-Cut Beat-Synced Montage" },
  { id: "broadcast-sting", label: "3-Zone Live TV Newsroom" },
  { id: "editorial-iris", label: "Warm Crossfade Gallery Frame" },
  { id: "split-curtain", label: "Football Broadcast & Pitch Radar" },
  { id: "stripe-pulse", label: "Podcast Monitor & Stereo VU" },
  { id: "minimal-cut", label: "Multi-Act Architectural Keynote" },
  { id: "end-screen-dual", label: "YouTube 20s Dual End Screen" },
  { id: "credits-roll", label: "Split-Screen Festival Credits" }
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
      try { fn(); } catch {}
    });
  };
  img.src = src;
  IMG_CACHE.set(src, img);
  return null;
}

// Browser-only cached decoded AudioBuffer map for instant MP3 playback
const AUDIO_CACHE = new Map<string, AudioBuffer>();

async function loadRealAudioBuffer(ctx: AudioContext, fileUrl: string): Promise<AudioBuffer | null> {
  if (AUDIO_CACHE.has(fileUrl)) return AUDIO_CACHE.get(fileUrl) ?? null;
  try {
    const res = await fetch(fileUrl);
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    AUDIO_CACHE.set(fileUrl, decoded);
    return decoded;
  } catch {
    return null;
  }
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

function drawVignette(ctx: CanvasRenderingContext2D, W: number, H: number, strength = 0.45) {
  if (typeof ctx.createRadialGradient !== "function") return;
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function formatTimecode(tSec: number): string {
  const s = Math.max(0, Math.floor(tSec));
  const m = Math.floor(s / 60);
  const f = Math.floor((tSec % 1) * 24);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

function resolvePhotos(item: VideoTemplateItem): Array<HTMLImageElement | null> {
  const list = item.photoSources?.length
    ? item.photoSources
    : item.photoSrc
      ? [item.photoSrc]
      : [];
  return list.map(src => getCachedPhoto(src));
}

/**
 * Draws a single frame of any of the 10 genuinely distinct multi-scene broadcast choreographies.
 * Safe inside Node.js unit test mocks.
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
  const fadeIn = Math.min(1, tSec / 0.4);
  const fadeOut = p > 0.91 ? Math.max(0, 1 - (p - 0.91) / 0.09) : 1;
  const masterAlpha = fadeIn * fadeOut;
  const dark = isDarkHex(item.background);
  const photos = resolvePhotos(item);
  const p0 = photos[0] ?? null;
  const p1 = photos[1] ?? p0;
  const p2 = photos[2] ?? p0;
  const p3 = photos[3] ?? p1 ?? p0;

  const f = item.fontFamily;
  const mono = "'IBM Plex Mono', Consolas, monospace";
  const sans = "Inter, system-ui, sans-serif";
  const bpm = VIDEO_SOUNDTRACKS.find(s => s.id === item.soundtrack)?.bpm || 108;
  const beatDur = 60 / bpm;
  const beatIdx = Math.floor(tSec / beatDur);
  const beatPulse = Math.pow(Math.max(0, Math.cos((tSec / beatDur) * Math.PI * 2)), 4);

  const beatLines = item.beats?.length ? item.beats : [item.subtitle, item.eyebrow, item.brand];
  const actProgress = Math.max(0, Math.min(1, (tSec - 2.4) / Math.max(1, dur - 3.6)));
  const activeBeat = beatLines[Math.min(beatLines.length - 1, Math.floor(actProgress * beatLines.length))] || item.subtitle;

  ctx.save();
  ctx.fillStyle = item.background;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "middle";
  ctx.globalAlpha = masterAlpha;

  switch (item.choreography) {
    case "shutter-slate": {
      // A24 / Criterion 3-SHOT 35mm FILM SEQUENCE with smooth dips to black & sprocket mattes
      const shotLen = dur / 3;
      const shot = Math.min(2, Math.floor(tSec / shotLen));
      const localT = tSec - shot * shotLen;
      const localP = localT / shotLen;
      const dip = Math.min(1, localT / 0.45) * (localP > 0.88 ? Math.max(0, 1 - (localP - 0.88) / 0.12) : 1);
      const activePhoto = shot === 0 ? p0 : shot === 1 ? p1 : p2;

      if (activePhoto) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * dip * 0.72;
        drawCoverPhoto(ctx, activePhoto, 0, 0, W, H, 1.04 + localP * 0.1, (shot - 1) * 0.12 + localP * 0.16, 0);
        ctx.restore();
        drawVignette(ctx, W, H, 0.56);
      }
      ctx.fillStyle = "rgba(8,8,10,0.34)";
      ctx.fillRect(0, 0, W, H);

      // Authentic 2.39:1 cinema letterbox bars + delicate 35mm film sprocket strip ticks
      const barH = Math.round(H * 0.125);
      ctx.fillStyle = "#050506";
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(W * 0.03 + i * (W * 0.062), 6, 10, 6);
        ctx.fillRect(W * 0.03 + i * (W * 0.062), H - 12, 10, 6);
      }

      ctx.save();
      ctx.globalAlpha = masterAlpha * dip;
      ctx.textAlign = "center";
      if (shot === 0) {
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`;
        ctx.fillText(`${item.brand.toUpperCase()}  ·  REEL 01`, W / 2, H * 0.45);
        ctx.fillStyle = "#f4f1ea";
        ctx.font = `600 ${Math.round(H * 0.05)}px ${f}`;
        ctx.fillText(item.eyebrow, W / 2, H * 0.54);
      } else if (shot === 1) {
        ctx.fillStyle = "rgba(244,241,234,0.8)";
        ctx.font = `700 ${Math.round(H * 0.02)}px ${mono}`;
        ctx.fillText("FEATURING", W / 2, H * 0.44);
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 ${Math.round(H * 0.062)}px ${f}`;
        ctx.fillText(activeBeat, W / 2, H * 0.535);
      } else {
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
        ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.36);
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${Math.round(H * 0.125)}px ${f}`;
        ctx.fillText(item.title, W / 2, H * 0.495);
        ctx.fillStyle = item.accent;
        ctx.fillRect(W / 2 - 58, H * 0.59, 116, 2);
        ctx.fillStyle = "rgba(244,241,234,0.88)";
        ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`;
        ctx.fillText(item.subtitle, W / 2, H * 0.65);
      }
      ctx.restore();
      break;
    }

    case "swiss-wipe": {
      // Polaroid Contact-Sheet Desk: 3 real physical prints dropping onto matte desk w/ soft shadow + camera blink!
      const deskBg = dark ? "#141416" : "#ece8df";
      ctx.fillStyle = deskBg;
      ctx.fillRect(0, 0, W, H);
      // Subtle paper desk rule grid
      ctx.strokeStyle = dark ? "rgba(255,255,255,0.04)" : "rgba(20,18,16,0.055)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }

      const cards: Array<{ img: HTMLImageElement | null; x: number; y: number; rot: number; tStart: number; tag: string }> = [
        { img: p0, x: W * 0.08, y: H * 0.14, rot: -0.05, tStart: 0.25, tag: "01" },
        { img: p1, x: W * 0.23, y: H * 0.34, rot: 0.045, tStart: 1.5, tag: "02" },
        { img: p2, x: W * 0.11, y: H * 0.48, rot: -0.025, tStart: 2.75, tag: "03" }
      ];
      cards.forEach(cd => {
        if (tSec < cd.tStart) return;
        const enter = easeOutCubic((tSec - cd.tStart) / 0.65);
        const cw = W * 0.26;
        const ch = cw * 0.68;
        ctx.save();
        ctx.translate(cd.x + cw / 2, cd.y + ch / 2 + (1 - enter) * 40);
        if (typeof ctx.rotate === "function") ctx.rotate(cd.rot * enter);
        ctx.globalAlpha = masterAlpha * enter;
        // Soft physical paper drop shadow
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(-cw / 2 + 8, -ch / 2 + 12, cw + 18, ch + 40);
        // Thick archival print border
        ctx.fillStyle = "#faf8f4";
        ctx.fillRect(-cw / 2 - 9, -ch / 2 - 9, cw + 18, ch + 40);
        if (cd.img) {
          drawCoverPhoto(ctx, cd.img, -cw / 2, -ch / 2, cw, ch, 1.03 + p * 0.05, 0, 0);
        } else {
          ctx.fillStyle = item.accent;
          ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
        }
        ctx.fillStyle = "#3a3630";
        ctx.font = `700 11px ${mono}`;
        ctx.textAlign = "left";
        ctx.fillText(`FRAME ${cd.tag}  ·  ${item.brand.toUpperCase()}`, -cw / 2, ch / 2 + 16);
        ctx.restore();
      });

      // Right Swiss Editorial Column
      const rx = W * 0.56;
      const rev = easeOutCubic((tSec - 0.9) / 0.9);
      ctx.save();
      ctx.globalAlpha = masterAlpha * rev;
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent;
      ctx.fillRect(rx, H * 0.24, 56 * rev, 4);
      ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), rx, H * 0.31);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.088)}px ${f}`;
      ctx.fillText(item.title, rx, H * 0.44);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`;
      ctx.fillText(tSec > 4.6 ? activeBeat : item.subtitle, rx, H * 0.58);
      ctx.fillStyle = hexAlpha(item.foreground, 0.16);
      ctx.fillRect(rx, H * 0.67, W * 0.36, 1.5);
      ctx.fillStyle = item.foreground;
      ctx.font = `700 13px ${mono}`;
      ctx.fillText(`${item.brand.toUpperCase()}   ·   ${item.topic.toUpperCase()}`, rx, H * 0.725);
      ctx.restore();

      // Subtle camera shutter blink on print #2 & #3
      for (const st of [1.5, 2.75]) {
        const dt = tSec - st;
        if (dt >= 0 && dt < 0.12) {
          ctx.fillStyle = `rgba(255,255,255,${(1 - dt / 0.12) * 0.42})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
      break;
    }

    case "kinetic-stack": {
      // 4-Cut Beat-Synced Street / SA Culture Montage switching photos cleanly on every 2nd musical beat!
      const cutGroup = Math.floor(beatIdx / 2) % 4;
      const montageImg = [p0, p1, p2, p3][cutGroup];
      if (montageImg) {
        const localFrac = (tSec % (beatDur * 2)) / (beatDur * 2);
        drawCoverPhoto(ctx, montageImg, 0, 0, W, H, 1.04 + localFrac * 0.08 + beatPulse * 0.02, (cutGroup - 1.5) * 0.15, 0);
        ctx.fillStyle = dark ? "rgba(8,8,10,0.44)" : "rgba(244,241,234,0.34)";
        ctx.fillRect(0, 0, W, H);
        drawVignette(ctx, W, H, 0.48);
      }

      // Vertical editorial accent ribbon sliding left
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, 0, 14, H);

      const words = item.title.split(/\s+/).filter(Boolean).slice(0, 4);
      const wordSz = Math.round(H * (words.length > 3 ? 0.095 : 0.125));
      const padX = W * 0.07;
      ctx.textAlign = "left";
      words.forEach((w, idx) => {
        const show = easeOutCubic((tSec - idx * 0.35) / 0.45);
        const y = H * 0.28 + idx * wordSz * 1.05;
        ctx.save();
        ctx.globalAlpha = masterAlpha * show;
        ctx.font = `900 ${wordSz}px ${f}`;
        const tw = typeof ctx.measureText === "function" ? ctx.measureText(w.toUpperCase()).width : wordSz * w.length * 0.6;
        // Bold matte highlight block behind each word (Vox / Vice editorial cut!)
        ctx.fillStyle = idx === words.length - 1 ? item.accent : "#0d0d10";
        ctx.fillRect(padX - 10, y - wordSz * 0.56, tw * show + 22, wordSz * 0.96);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(w.toUpperCase(), padX, y - wordSz * 0.08);
        ctx.restore();
      });

      // Rotating cut counter & beat pill
      ctx.fillStyle = "rgba(0,0,0,0.78)";
      ctx.fillRect(W - 210, H * 0.06, 152, 34);
      ctx.fillStyle = item.accent;
      ctx.fillRect(W - 210, H * 0.06, 8, 34);
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 13px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillText(`CUT 0${cutGroup + 1} / 04`, W - 190, H * 0.06 + 17);

      ctx.fillStyle = "rgba(0,0,0,0.82)";
      ctx.fillRect(padX - 10, H * 0.81, Math.min(W * 0.72, 680), 48);
      ctx.fillStyle = "#f4f1ea";
      ctx.font = `600 19px ${sans}`;
      ctx.fillText(`${item.eyebrow.toUpperCase()}  ·  ${tSec > 4 ? activeBeat : item.subtitle}`, padX + 8, H * 0.81 + 24);
      break;
    }

    case "broadcast-sting": {
      // Authentic 3-Zone Live TV Newsroom Studio (World Clocks + LIVE Bug + Multi-Bureau BG + Ticker)
      const bureauIdx = Math.min(2, Math.floor(p * 3));
      const bureauImg = [p0, p1, p2][bureauIdx];
      if (bureauImg) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.52;
        drawCoverPhoto(ctx, bureauImg, 0, 0, W, H, 1.04 + p * 0.08, p * 0.3 - 0.15, 0);
        ctx.restore();
      }
      ctx.fillStyle = hexAlpha(item.background, 0.62);
      ctx.fillRect(0, 0, W, H);

      // Top Live World-Clock Bar
      ctx.fillStyle = "rgba(6,8,12,0.9)";
      ctx.fillRect(0, 0, W, 44);
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, 0, 118, 44);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 14px ${mono}`;
      ctx.textAlign = "center";
      ctx.fillText("● LIVE", 59, 22);
      ctx.textAlign = "left";
      ctx.fillStyle = "#cfd6e0";
      ctx.font = `600 13px ${mono}`;
      ctx.fillText("JHB 19:00   ·   LDN 17:00   ·   NYC 12:00   ·   DXB 21:00", 142, 22);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`${item.brand.toUpperCase()}  ·  HD FEED`, W - 26, 22);

      // Fast diagonal sweep sting during opening
      if (tSec < 1.5) {
        const blade = easeOutCubic(tSec / 0.85);
        ctx.save();
        ctx.globalAlpha = masterAlpha * (1 - Math.max(0, (tSec - 0.9) / 0.6));
        ctx.fillStyle = item.accent;
        const bx = -W * 0.2 + blade * W * 1.35;
        ctx.beginPath();
        ctx.moveTo(bx - 160, 0); ctx.lineTo(bx + 100, 0); ctx.lineTo(bx - 140, H); ctx.lineTo(bx - 400, H);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // Anchor Title Plate
      const plate = easeOutCubic((tSec - 0.6) / 0.75);
      const px = W * 0.06;
      const py = H * 0.34;
      ctx.fillStyle = item.accent;
      ctx.fillRect(px, py, 10, H * 0.3 * plate);
      ctx.save();
      ctx.globalAlpha = masterAlpha * plate;
      ctx.fillStyle = "rgba(8,10,15,0.82)";
      ctx.fillRect(px + 10, py, W * 0.74, H * 0.3);
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillText(item.eyebrow.toUpperCase(), px + 36, py + H * 0.055);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(H * 0.098)}px ${f}`;
      ctx.fillText(item.title, px + 36, py + H * 0.155);
      ctx.fillStyle = "#d1d7e0";
      ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`;
      ctx.fillText(tSec > 3.8 ? activeBeat : item.subtitle, px + 36, py + H * 0.245);
      ctx.restore();

      // Scrolling Newsroom Ticker Strip
      const ty = H * 0.855;
      ctx.fillStyle = "rgba(6,8,12,0.95)";
      ctx.fillRect(0, ty, W, H * 0.085);
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, ty, 178, H * 0.085);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 15px ${mono}`;
      ctx.textAlign = "center";
      ctx.fillText("BREAKING", 89, ty + H * 0.0425);
      const tStr = `${item.brand.toUpperCase()}  •  ${beatLines.join("   •   ")}   •   ${item.subtitle}   •   `;
      ctx.save();
      ctx.beginPath(); ctx.rect(190, ty, W - 206, H * 0.085); ctx.clip();
      ctx.textAlign = "left";
      ctx.fillStyle = "#f4f6f9";
      ctx.font = `600 18px ${sans}`;
      const scrollX = W - ((tSec * 98) % (W * 1.45));
      ctx.fillText(tStr + tStr, scrollX - 200, ty + H * 0.0425);
      ctx.restore();
      break;
    }

    case "editorial-iris": {
      // Warm double-exposure sanctuary/gala crossfade with soft tungsten optical flare + double-hairline frame
      const blend = 0.5 + 0.5 * Math.sin(p * Math.PI * 1.5 - Math.PI / 2);
      if (p0) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * (dark ? 0.5 : 0.34) * (1 - blend * 0.45);
        drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.03 + p * 0.1, 0, -0.04);
        ctx.restore();
      }
      if (p1 && p1 !== p0) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * (dark ? 0.48 : 0.32) * blend;
        drawCoverPhoto(ctx, p1, 0, 0, W, H, 1.06 + (1 - p) * 0.08, 0.05, 0);
        ctx.restore();
      }
      // Soft organic warm light wash (no neon!)
      if (typeof ctx.createRadialGradient === "function") {
        const lg = ctx.createRadialGradient(W * (0.28 + p * 0.44), H * 0.2, 20, W * 0.5, H * 0.5, W * 0.65);
        lg.addColorStop(0, dark ? "rgba(218,185,126,0.18)" : "rgba(255,244,220,0.32)");
        lg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, W, H);
      }

      const ap = easeOutCubic(Math.min(1, tSec / 1.8));
      const pad = W * 0.065;
      ctx.strokeStyle = hexAlpha(item.accent, 0.85);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad, H * 0.095, W - pad * 2, H * 0.81);
      ctx.strokeStyle = hexAlpha(item.accent, 0.35);
      ctx.strokeRect(pad + 12, H * 0.095 + 12, W - (pad + 12) * 2, H * 0.81 - 24);

      ctx.textAlign = "center";
      ctx.globalAlpha = masterAlpha * ap;
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.33);
      ctx.fillStyle = dark ? "#faf6ee" : item.foreground;
      ctx.font = `700 ${Math.round(H * 0.112)}px ${f}`;
      ctx.fillText(item.title, W / 2, H * 0.49);
      ctx.fillStyle = item.accent;
      ctx.fillRect(W / 2 - 48, H * 0.585, 96, 2);
      ctx.fillStyle = dark ? "rgba(250,246,238,0.85)" : item.muted;
      ctx.font = `500 ${Math.round(H * 0.03)}px ${sans}`;
      ctx.fillText(tSec > 4.6 ? activeBeat : item.subtitle, W / 2, H * 0.655);
      ctx.fillStyle = dark ? "#e8e2d6" : item.foreground;
      ctx.font = `700 13px ${mono}`;
      ctx.fillText(item.brand.toUpperCase(), W / 2, H * 0.82);
      break;
    }

    case "split-curtain": {
      // Football Matchday TV Broadcast Package: Stadium Montage + Animated Tactical Pitch Radar + Commentator Card!
      const mImg = Math.floor(p * 3) === 0 ? p0 : Math.floor(p * 3) === 1 ? p1 : p2;
      if (mImg) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.58;
        drawCoverPhoto(ctx, mImg, 0, 0, W, H, 1.04 + p * 0.12 + beatPulse * 0.015, 0, 0);
        ctx.restore();
      }
      ctx.fillStyle = hexAlpha(item.background, 0.55);
      ctx.fillRect(0, 0, W, H);
      drawVignette(ctx, W, H, 0.5);

      // Animated Tactical Pitch Line Drawing (top-right corner broadcast graphic)
      const pd = easeOutCubic(Math.min(1, (tSec - 0.5) / 1.4));
      const rx = W - 265;
      const ry = 48;
      const rw = 216;
      const rh = 132;
      ctx.save();
      ctx.globalAlpha = masterAlpha * 0.9 * pd;
      ctx.fillStyle = "rgba(8,20,14,0.74)";
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rx + 8, ry + 8, rw - 16, rh - 16);
      ctx.beginPath(); ctx.moveTo(rx + rw / 2, ry + 8); ctx.lineTo(rx + rw / 2, ry + rh - 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(rx + rw / 2, ry + rh / 2, 18, 0, Math.PI * 2); ctx.stroke();
      // Animated pressing run arrow
      ctx.strokeStyle = item.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rx + 42, ry + rh - 34);
      ctx.lineTo(rx + 42 + 120 * pd, ry + 36 + (1 - pd) * 40);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 10px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillText("TACTICAL CAM · LIVE", rx + 12, ry + rh - 16);
      ctx.restore();

      // Top-Left Matchday Scoreboard Ribbon
      const sb = item.scoreboard || `${item.brand.toUpperCase()}   00:00`;
      ctx.fillStyle = "rgba(8,10,12,0.88)";
      ctx.fillRect(W * 0.05, 48, 320, 42);
      ctx.fillStyle = item.accent;
      ctx.fillRect(W * 0.05, 48, 10, 42);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 15px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillText(sb, W * 0.05 + 24, 69);

      // Center Monumental Title
      const open = easeInOutCubic(Math.min(1, (tSec - 0.2) / 1.1));
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.37);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(H * 0.14)}px ${f}`;
      ctx.fillText(item.title.toUpperCase(), W / 2, H * 0.51);

      // Broadcast Commentator Lower-Third Card
      const com = item.commentatorLine || `${activeBeat}`;
      const ltW = Math.min(W * 0.72, 760) * open;
      const ltX = W * 0.05;
      const ltY = H * 0.785;
      ctx.fillStyle = "rgba(10,12,14,0.88)";
      ctx.fillRect(ltX, ltY, ltW, 64);
      ctx.fillStyle = item.accent;
      ctx.fillRect(ltX, ltY, 10, 64);
      if (open > 0.65) {
        ctx.textAlign = "left";
        ctx.fillStyle = item.accent;
        ctx.font = `800 12px ${mono}`;
        ctx.fillText("LIVE MATCH COMMENTARY", ltX + 26, ltY + 21);
        ctx.fillStyle = "#ffffff";
        ctx.font = `600 20px ${sans}`;
        ctx.fillText(com, ltX + 26, ltY + 45);
      }
      // Dual opening curtain wipe
      const cw = (W / 2) * (1 - open);
      ctx.fillStyle = item.accent;
      ctx.fillRect(0, 0, cw, H);
      ctx.fillRect(W - cw, 0, cw, H);
      break;
    }

    case "stripe-pulse": {
      // Podcast Video Studio Monitor: Live Analog Stereo VU Meters + Circular Studio Badge + Ghost Ep#
      if (p0) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.28;
        drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.04 + p * 0.07, 0, 0);
        ctx.restore();
      }
      ctx.fillStyle = hexAlpha(item.background, 0.74);
      ctx.fillRect(0, 0, W, H);

      // Monumental Ghost Watermark
      ctx.textAlign = "right";
      ctx.fillStyle = hexAlpha(item.foreground, 0.05);
      ctx.font = `800 ${Math.round(H * 0.48)}px ${f}`;
      ctx.fillText("ON AIR", W - 36, H * 0.34);

      // Live Stereo Analog LED VU Peak Meters (Left & Right channels!)
      const ledCount = 16;
      for (let ch = 0; ch < 2; ch++) {
        const my = H * (0.76 + ch * 0.052);
        const mx = W * 0.07;
        const level = Math.min(1, 0.48 + beatPulse * 0.42 + Math.sin(tSec * (5.2 + ch * 1.4)) * 0.14);
        ctx.fillStyle = item.muted;
        ctx.font = `700 12px ${mono}`;
        ctx.textAlign = "left";
        ctx.fillText(ch === 0 ? "L" : "R", mx, my + 8);
        for (let i = 0; i < ledCount; i++) {
          const lit = i / ledCount < level;
          const color = i >= 13 ? "#c91522" : i >= 10 ? "#c47d4b" : "#1f7a4a";
          ctx.fillStyle = lit ? color : hexAlpha(item.foreground, 0.12);
          ctx.fillRect(mx + 22 + i * 26, my, 20, 16);
        }
      }

      // Main Waveform Analyzer
      const bars = 32;
      const bw = (W * 0.46) / bars;
      const wx = W * 0.48;
      const wy = H * 0.785;
      for (let i = 0; i < bars; i++) {
        const wave = Math.abs(Math.sin(tSec * 5.6 + i * 0.46) * Math.cos(tSec * 2.2 - i * 0.18));
        const bh = Math.max(8, (0.2 + wave * 0.65 + beatPulse * 0.25) * H * 0.16);
        ctx.fillStyle = i % 4 === 0 ? item.accent : hexAlpha(item.foreground, 0.34);
        ctx.fillRect(wx + i * bw + 2, wy - bh / 2, Math.max(3, bw - 5), bh);
      }

      // Episode Title Block
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent;
      ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`;
      ctx.fillText(item.eyebrow.toUpperCase(), W * 0.07, H * 0.25);
      ctx.fillStyle = item.foreground;
      ctx.font = `800 ${Math.round(H * 0.105)}px ${f}`;
      ctx.fillText(item.title, W * 0.07, H * 0.39);
      ctx.fillStyle = item.muted;
      ctx.font = `500 ${Math.round(H * 0.032)}px ${sans}`;
      ctx.fillText(tSec > 4.2 ? activeBeat : item.subtitle, W * 0.07, H * 0.54);
      ctx.fillStyle = item.accent;
      ctx.fillRect(W * 0.07, H * 0.63, W * 0.86, 1.5);
      break;
    }

    case "minimal-cut": {
      // Multi-Act Architectural Keynote: Act 1 Brand Mark → Act 2 Expanding Photo Window → Act 3 Locked Title & Chapters
      ctx.textAlign = "center";
      if (tSec < 2.2) {
        const a = easeOutCubic(tSec / 0.5) * (tSec > 1.8 ? Math.max(0, 1 - (tSec - 1.8) / 0.4) : 1);
        ctx.globalAlpha = masterAlpha * a;
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.044)}px ${mono}`;
        ctx.fillText(item.brand.toUpperCase(), W / 2, H / 2);
      } else if (tSec < 4.8) {
        const wP = easeInOutCubic((tSec - 2.2) / 1.0);
        if (p0) {
          drawCoverPhoto(ctx, p0, W * (0.5 - 0.38 * wP), H * 0.15, W * 0.76 * wP, H * 0.7, 1.03, 0, 0);
        }
        ctx.fillStyle = dark ? "rgba(0,0,0,0.42)" : "rgba(255,255,255,0.45)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = item.foreground;
        ctx.font = `700 ${Math.round(H * 0.068)}px ${f}`;
        ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H / 2);
      } else {
        const settle = easeOutCubic((tSec - 4.8) / 0.7);
        ctx.fillStyle = item.foreground;
        ctx.font = `800 ${Math.round(H * 0.115)}px ${f}`;
        ctx.fillText(item.title, W / 2, H * 0.42 + (1 - settle) * 18);
        ctx.fillStyle = item.accent;
        ctx.fillRect(W / 2 - 72 * settle, H * 0.525, 144 * settle, 3.5);
        ctx.fillStyle = item.muted;
        ctx.font = `500 ${Math.round(H * 0.03)}px ${sans}`;
        ctx.fillText(tSec > 7.5 ? activeBeat : item.subtitle, W / 2, H * 0.61);

        // Chapter indicator pips
        const total = beatLines.length;
        const curr = Math.min(total - 1, Math.floor(actProgress * total));
        for (let i = 0; i < total; i++) {
          ctx.fillStyle = i === curr ? item.accent : hexAlpha(item.foreground, 0.22);
          ctx.fillRect(W / 2 - (total * 28) / 2 + i * 28, H * 0.73, i === curr ? 20 : 10, 4);
        }
      }
      break;
    }

    case "end-screen-dual": {
      // Authentic 20s YouTube End Screen: 2 Live Ken-Burns Preview Video Slots + Subscribe Ring + Bell/Like Strip
      if (p0) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.16;
        drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.05 + p * 0.05, 0, 0);
        ctx.restore();
      }
      const drawP = easeOutCubic(Math.min(1, tSec / 1.4));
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
        const slotImg = idx === 0 ? p1 : p2;
        ctx.save();
        ctx.fillStyle = hexAlpha(item.foreground, 0.07);
        ctx.fillRect(bx, sy, bw * drawP, bh);
        if (slotImg && drawP > 0.35) {
          ctx.globalAlpha = masterAlpha * 0.55;
          drawCoverPhoto(ctx, slotImg, bx, sy, bw * drawP, bh, 1.04 + p * 0.08, idx === 0 ? 0.1 : -0.1, 0);
          ctx.globalAlpha = masterAlpha * 0.45;
          ctx.fillStyle = "#000000";
          ctx.fillRect(bx, sy, bw * drawP, bh);
        }
        ctx.restore();
        ctx.strokeStyle = idx === 0 ? item.accent : hexAlpha(item.foreground, 0.48);
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, sy, bw * drawP, bh);
        if (drawP > 0.72) {
          ctx.fillStyle = item.accent;
          ctx.fillRect(bx + 16, sy + 16, 108, 22);
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 11px ${mono}`;
          ctx.fillText(idx === 0 ? "UP NEXT" : "PLAYLIST", bx + 26, sy + 27);
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 ${Math.round(H * 0.027)}px ${f}`;
          ctx.fillText(lbl, bx + 18, sy + bh - 24);
        }
      });

      const rx = W - padX - W * 0.095;
      const ry = sy + bh / 2;
      const rr = Math.min(W, H) * (0.112 + beatPulse * 0.008);
      ctx.strokeStyle = hexAlpha(item.accent, 0.28);
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(rx, ry, rr + 13, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = item.accent;
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * drawP); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = item.foreground;
      ctx.font = `800 17px ${mono}`;
      ctx.fillText("SUBSCRIBE", rx, ry - 8);
      ctx.fillStyle = item.muted;
      ctx.font = `500 13px ${sans}`;
      ctx.fillText(item.brand.slice(0, 18), rx, ry + 20);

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
      ctx.fillText(`NEXT VIDEO IN ${String(rem).padStart(2, "0")}S`, W - padX, H * 0.915);
      break;
    }

    case "credits-roll": {
      // Split-Screen Festival Credits: Left silent drifting B&W filmstrip plate, Right silky upward roll
      const splitW = W * 0.44;
      const stripImg = Math.floor(p * 2) === 0 ? p0 : p1;
      if (stripImg) {
        ctx.save();
        ctx.globalAlpha = masterAlpha * 0.72;
        drawCoverPhoto(ctx, stripImg, 0, 0, splitW, H, 1.06 + p * 0.1, 0, -0.06);
        ctx.restore();
      }
      ctx.fillStyle = "rgba(10,10,12,0.48)";
      ctx.fillRect(0, 0, splitW, H);
      ctx.fillStyle = item.accent;
      ctx.fillRect(splitW, 0, 3, H);
      ctx.textAlign = "left";
      ctx.fillStyle = "#f4f1ea";
      ctx.font = `700 13px ${mono}`;
      ctx.fillText(`${item.brand.toUpperCase()}  ·  REEL END`, 32, H - 36);

      const lines = item.creditsLines?.length
        ? item.creditsLines
        : ["Directed By", "Studio One", "Cinematography", "Elena Vasquez", "Sound & Mix", "DRIX Audio Lab", "Colorist", "Post Suite"];
      const pairs: Array<[string, string]> = [];
      for (let i = 0; i < lines.length; i += 2) {
        pairs.push([lines[i] || "", lines[i + 1] || ""]);
      }
      const rx = splitW + 52;
      const totalTravel = H * 1.15 + pairs.length * 98;
      const startY = H * 0.88 - Math.min(1, p / 0.82) * totalTravel * 0.84;
      pairs.forEach(([role, name], idx) => {
        const y = startY + idx * 96;
        if (y < -48 || y > H + 48) return;
        ctx.textAlign = "left";
        ctx.fillStyle = item.accent;
        ctx.font = `700 ${Math.round(H * 0.02)}px ${mono}`;
        ctx.fillText(role.toUpperCase(), rx, y - 16);
        ctx.fillStyle = item.foreground;
        ctx.font = `700 ${Math.round(H * 0.048)}px ${f}`;
        ctx.fillText(name, rx, y + 18);
      });

      if (p > 0.78) {
        const hold = easeOutCubic((p - 0.78) / 0.14);
        ctx.globalAlpha = masterAlpha * hold;
        ctx.fillStyle = item.background;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = hexAlpha(item.accent, 0.55);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W * 0.14, H * 0.18, W * 0.72, H * 0.64);
        ctx.textAlign = "center";
        ctx.fillStyle = item.foreground;
        ctx.font = `800 ${Math.round(H * 0.09)}px ${f}`;
        ctx.fillText(item.title, W / 2, H * 0.45);
        ctx.fillStyle = item.accent;
        ctx.font = `700 15px ${mono}`;
        ctx.fillText(item.brand.toUpperCase(), W / 2, H * 0.57);
      }
      break;
    }
  }

  // Crisp subtle timecode stamp bottom-right on all non-outro templates
  if (item.choreography !== "credits-roll" && item.choreography !== "end-screen-dual" && item.choreography !== "broadcast-sting") {
    ctx.globalAlpha = masterAlpha * 0.62;
    ctx.textAlign = "right";
    ctx.fillStyle = dark ? "#d4d4d8" : item.muted;
    ctx.font = `600 ${Math.max(10, Math.round(H * 0.017))}px ${mono}`;
    ctx.fillText(`TC ${formatTimecode(tSec)}  ·  ${item.brand.toUpperCase()}`, W - W * 0.045, H * 0.945);
    ctx.textAlign = "left";
    ctx.fillStyle = hexAlpha(item.foreground, 0.18);
    ctx.fillRect(W * 0.045, H * 0.945, W * 0.12, 2);
    ctx.fillStyle = item.accent;
    ctx.fillRect(W * 0.045, H * 0.945, W * 0.12 * p, 2);
  }

  ctx.restore();
}

/**
 * Plays real recorded CC BY 4.0 studio MP3 audio (SA Percussion & Choir, African Marimba,
 * Afro/Tropical House, Broadcast News Orchestra, Live Jazz Guitar, YouTube Guitar, Funk Horns,
 * Deep House, Chill Outro) OR any user-uploaded custom AudioBuffer (commentary / SA track).
 * Connects cleanly to both live speakers AND MediaRecorder export destinations.
 */
export async function playVideoSoundtrack(
  ctx: AudioContext,
  soundtrack: VideoSoundtrackId,
  durationSec: number,
  target?: AudioNode,
  customBuffer?: AudioBuffer | null,
  volume = 0.88
): Promise<boolean> {
  if (soundtrack === "none") return false;
  const dur = Math.max(2, durationSec);

  let buffer: AudioBuffer | null = null;
  if (soundtrack === "custom-upload") {
    buffer = customBuffer ?? null;
  } else {
    const def = VIDEO_SOUNDTRACKS.find(s => s.id === soundtrack);
    if (def?.file) {
      buffer = await loadRealAudioBuffer(ctx, def.file);
    }
  }

  if (!buffer) return false;

  const t0 = ctx.currentTime + 0.03;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = buffer.duration < dur;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.ratio.value = 3;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(Math.max(0.05, Math.min(1, volume)), t0 + 0.12);
  gain.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)), t0 + Math.max(0.25, dur - 1.6));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.05);

  src.connect(comp);
  comp.connect(gain);
  gain.connect(target ?? ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.08);
  return true;
}

/** Backwards-compatible synchronous wrapper for any legacy callers. */
export function scheduleVideoSoundtrack(
  ctx: AudioContext,
  soundtrack: VideoSoundtrackId,
  durationSec: number,
  target?: AudioNode
) {
  void playVideoSoundtrack(ctx, soundtrack, durationSec, target);
}
