/**
 * DRIX Video Broadcast Motion & Real Studio Audio Engine (30 Unique Designs + 30 Unique MP3 Tracks).
 *
 * Every single intro (15) and outro (15) has:
 *   • Its OWN distinct visual composition & motion architecture (30 unique `choreography` IDs — zero repeats!)
 *   • Its OWN dedicated CC BY 4.0 real studio MP3 track (30 unique tracks — zero repeated music!)
 *   • Real local photographic motion plates (`photoSources`: 1–4 unique Wikimedia shots per video)
 *   • Full custom `.mp3`/`.wav`/`.m4a` upload support for user SA music, commentary or voiceovers!
 */

export type VideoSoundtrackId =
  | "none"
  | "custom-upload"
  // 10 Original Real Studio Tracks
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
  // 20 New Thematic Studio Tracks (1 unique track per video across all 30!)
  | "film-exciting-trailer"
  | "church-amazing-grace"
  | "church-agnus-dei"
  | "church-private-reflection"
  | "biz-motivator"
  | "biz-presenterator"
  | "tech-shiny-tech"
  | "tech-live"
  | "news-sting"
  | "sport-heroic-age"
  | "sport-take-a-chance"
  | "sport-eighties-action"
  | "film-at-launch"
  | "film-evening-fall"
  | "school-fresh-air"
  | "school-calmant"
  | "weather-peace-of-mind"
  | "gala-consort-brass"
  | "podcast-district-four"
  | "music-balzan-groove";

export type VideoChoreographyId =
  // 15 Unique Intros
  | "film-3shot-scope"
  | "newsroom-3zone-desk"
  | "polaroid-scrapbook"
  | "street-4cut-montage"
  | "podcast-vu-console"
  | "football-pitch-broadcast"
  | "sanctuary-arch-window"
  | "keynote-swiss-window"
  | "vinyl-sleeve-reveal"
  | "markets-data-wall"
  | "academic-ruled-ledger"
  | "arena-split-versus"
  | "gala-double-monogram"
  | "weather-radar-rings"
  | "club-equalizer-wall"
  // 15 Unique Outros
  | "yt-dual-dark-cards"
  | "yt-editorial-top-bottom"
  | "cinema-left-filmstrip"
  | "podcast-quote-card"
  | "news-world-signoff"
  | "church-stained-benediction"
  | "football-fulltime-board"
  | "keynote-grid-matrix"
  | "course-progress-complete"
  | "music-tracklist-roll"
  | "agency-horizontal-strip"
  | "cinema-fin-iris"
  | "event-triple-polaroids"
  | "tech-spec-endscreen"
  | "doc-right-index-credits";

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
  { id: "sa-anglo-zulu", label: "AngloZulu (SA Heritage)", desc: "SA drums, choir & brass · 118 BPM", bpm: 118, file: "/audio/tracks/sa-anglo-zulu.mp3", category: "South African" },
  { id: "sa-kumasi-groove", label: "Kumasi Groove (African)", desc: "Conga, shaker & marimba · 108 BPM", bpm: 108, file: "/audio/tracks/sa-kumasi-groove.mp3", category: "South African" },
  { id: "afro-house-paradise", label: "Paradise Found (Afro House)", desc: "Tropical / SA house groove · 116 BPM", bpm: 116, file: "/audio/tracks/afro-house-paradise.mp3", category: "South African" },
  { id: "marimba-whimsy", label: "Whimsy Groove (Marimba)", desc: "African percussion & bells · 112 BPM", bpm: 112, file: "/audio/tracks/marimba-whimsy.mp3", category: "African" },
  { id: "film-exciting-trailer", label: "Exciting Trailer (Cinema)", desc: "Snare march & orchestral brass · 120 BPM", bpm: 120, file: "/audio/tracks/film-exciting-trailer.mp3", category: "Film" },
  { id: "film-at-launch", label: "At Launch (Epic Credits)", desc: "Marching snares & brass · 112 BPM", bpm: 112, file: "/audio/tracks/film-at-launch.mp3", category: "Film" },
  { id: "film-evening-fall", label: "Evening Fall (Solo Piano)", desc: "Reflective cinema piano · 76 BPM", bpm: 76, file: "/audio/tracks/film-evening-fall.mp3", category: "Film" },
  { id: "church-amazing-grace", label: "Amazing Grace (Church)", desc: "Pipe organ, piano & clarinet · 78 BPM", bpm: 78, file: "/audio/tracks/church-amazing-grace.mp3", category: "Church" },
  { id: "church-agnus-dei", label: "Agnus Dei X (Sacred Choir)", desc: "Choir & cathedral organ · 72 BPM", bpm: 72, file: "/audio/tracks/church-agnus-dei.mp3", category: "Church" },
  { id: "church-private-reflection", label: "Private Reflection (Choir)", desc: "Solo soprano, choir & harp · 74 BPM", bpm: 74, file: "/audio/tracks/church-private-reflection.mp3", category: "Church" },
  { id: "biz-motivator", label: "Motivator (Corporate)", desc: "Business presentation theme · 120 BPM", bpm: 120, file: "/audio/tracks/biz-motivator.mp3", category: "Business" },
  { id: "biz-presenterator", label: "Presenterator (Commercial)", desc: "Upbeat agency showcase · 118 BPM", bpm: 118, file: "/audio/tracks/biz-presenterator.mp3", category: "Business" },
  { id: "vlog-inspired-real", label: "Inspired (YouTube Vlog)", desc: "Guitar & upbeat beat · 120 BPM", bpm: 120, file: "/audio/tracks/inspired.mp3", category: "Creator" },
  { id: "tech-shiny-tech", label: "Shiny Tech (Showcase)", desc: "Modern tech electronic · 128 BPM", bpm: 128, file: "/audio/tracks/tech-shiny-tech.mp3", category: "Tech" },
  { id: "tech-live", label: "Tech Live (Fast Pulse)", desc: "Energetic review & markets · 126 BPM", bpm: 126, file: "/audio/tracks/tech-live.mp3", category: "Tech" },
  { id: "news-broadcast-real", label: "News Theme (Broadcast)", desc: "Newsroom orchestra & horns · 124 BPM", bpm: 124, file: "/audio/tracks/news-theme.mp3", category: "News" },
  { id: "news-sting", label: "NewsSting (TV Brass)", desc: "Classic TV bulletin sting · 122 BPM", bpm: 122, file: "/audio/tracks/news-sting.mp3", category: "News" },
  { id: "funk-c-funk-real", label: "C-Funk (Bongos & Brass)", desc: "70s funk hype horns · 110 BPM", bpm: 110, file: "/audio/tracks/c-funk.mp3", category: "Sports" },
  { id: "sport-heroic-age", label: "Heroic Age (Stadium)", desc: "Sweeping sports orchestra · 124 BPM", bpm: 124, file: "/audio/tracks/sport-heroic-age.mp3", category: "Sports" },
  { id: "sport-take-a-chance", label: "Take a Chance (Action)", desc: "High-energy horns & drums · 132 BPM", bpm: 132, file: "/audio/tracks/sport-take-a-chance.mp3", category: "Sports" },
  { id: "sport-eighties-action", label: "Eighties Action (Arena)", desc: "Sports team intro synth · 120 BPM", bpm: 120, file: "/audio/tracks/sport-eighties-action.mp3", category: "Events" },
  { id: "school-fresh-air", label: "Fresh Air (Study Keys)", desc: "Warm solo keyboard · 92 BPM", bpm: 92, file: "/audio/tracks/school-fresh-air.mp3", category: "Education" },
  { id: "school-calmant", label: "Calmant (Study Piano)", desc: "Calm arpeggiated piano · 84 BPM", bpm: 84, file: "/audio/tracks/school-calmant.mp3", category: "Education" },
  { id: "weather-peace-of-mind", label: "Peace of Mind (Ambient)", desc: "Atmospheric piano & strings · 80 BPM", bpm: 80, file: "/audio/tracks/weather-peace-of-mind.mp3", category: "Weather" },
  { id: "gala-consort-brass", label: "Consort for Brass (Gala)", desc: "Cathedral brass choir · 96 BPM", bpm: 96, file: "/audio/tracks/gala-consort-brass.mp3", category: "Events" },
  { id: "jazz-bossa-real", label: "Bossa Antigua (Jazz)", desc: "Live guitar, bass & brushes · 96 BPM", bpm: 96, file: "/audio/tracks/bossa-antigua.mp3", category: "Podcast" },
  { id: "podcast-district-four", label: "District Four (Funk)", desc: "Bouncy show sign-off · 118 BPM", bpm: 118, file: "/audio/tracks/podcast-district-four.mp3", category: "Podcast" },
  { id: "house-brain-dance-real", label: "Brain Dance (Deep House)", desc: "Driving 124 BPM club mix", bpm: 124, file: "/audio/tracks/brain-dance.mp3", category: "Music" },
  { id: "music-balzan-groove", label: "Balzan Groove (Fusion)", desc: "Violins, drums & modern groove · 114 BPM", bpm: 114, file: "/audio/tracks/music-balzan-groove.mp3", category: "Music" },
  { id: "chill-outro-real", label: "Groove Grove (Outro)", desc: "Warm YouTube end-screen bed · 88 BPM", bpm: 88, file: "/audio/tracks/groove-grove.mp3", category: "Outro" },
  { id: "custom-upload", label: "Custom Audio / Commentary", desc: "Upload your own MP3, WAV or M4A", bpm: 100, category: "Custom" },
  { id: "none", label: "Silent", desc: "No audio track", bpm: 0, category: "None" }
];

export const VIDEO_CHOREOGRAPHIES: Array<{ id: VideoChoreographyId; label: string }> = [
  { id: "film-3shot-scope", label: "3-Shot 35mm Anamorphic Film" },
  { id: "newsroom-3zone-desk", label: "3-Zone Live TV Newsroom" },
  { id: "polaroid-scrapbook", label: "Tilted Polaroid Contact Sheet" },
  { id: "street-4cut-montage", label: "4-Cut Beat-Synced Street Montage" },
  { id: "podcast-vu-console", label: "Podcast Analog VU Console" },
  { id: "football-pitch-broadcast", label: "Football Tactical Pitch Broadcast" },
  { id: "sanctuary-arch-window", label: "Cathedral Arch Aperture Reveal" },
  { id: "keynote-swiss-window", label: "Expanding Swiss Keynote Window" },
  { id: "vinyl-sleeve-reveal", label: "Rotating Vinyl Sleeve Reveal" },
  { id: "markets-data-wall", label: "Financial Markets Data Wall" },
  { id: "academic-ruled-ledger", label: "Ruled Lecture Notebook Slate" },
  { id: "arena-split-versus", label: "Diagonal Split Arena Matchup" },
  { id: "gala-double-monogram", label: "Awards Gala Double Monogram" },
  { id: "weather-radar-rings", label: "Concentric Weather Radar Sweep" },
  { id: "club-equalizer-wall", label: "48-Band Club Equalizer Wall" },
  { id: "yt-dual-dark-cards", label: "YouTube Dual Video End Screen" },
  { id: "yt-editorial-top-bottom", label: "Asymmetric Editorial End Card" },
  { id: "cinema-left-filmstrip", label: "Split B&W Filmstrip Credits" },
  { id: "podcast-quote-card", label: "Podcast Quote & App Sign-Off" },
  { id: "news-world-signoff", label: "Broadcast World-Grid Sign-Off" },
  { id: "church-stained-benediction", label: "Stained-Glass Blessing Frame" },
  { id: "football-fulltime-board", label: "Full-Time Scoreboard End Slate" },
  { id: "keynote-grid-matrix", label: "3-Column Keynote Contact Matrix" },
  { id: "course-progress-complete", label: "100% Course Ring Wrap-Up" },
  { id: "music-tracklist-roll", label: "Numbered Tracklist Outro Roll" },
  { id: "agency-horizontal-strip", label: "3-Frame Horizontal Reel Strip" },
  { id: "cinema-fin-iris", label: "Circular Shrinking FIN Iris" },
  { id: "event-triple-polaroids", label: "3 Fanned Event Replay Prints" },
  { id: "tech-spec-endscreen", label: "Tech Spec Strip & Dual Cards" },
  { id: "doc-right-index-credits", label: "Index-Numbered Doc Credits" }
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

const easeOutCubic = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
const easeInOutCubic = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

function hexAlpha(hex: string, a: number): string {
  const c = hex.replace("#", "");
  if (c.length !== 6) return `rgba(255,255,255,${a})`;
  return `rgba(${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)},${a})`;
}

function isDarkHex(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length !== 6) return true;
  return (parseInt(c.slice(0, 2), 16) * 0.299 + parseInt(c.slice(2, 4), 16) * 0.587 + parseInt(c.slice(4, 6), 16) * 0.114) < 128;
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number, y: number, w: number, h: number,
  zoom = 1, panX = 0, panY = 0
) {
  if (typeof ctx.drawImage !== "function" || !img.naturalWidth || !img.naturalHeight || w <= 0 || h <= 0) return;
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2 + panX * (dw - w) * 0.35, y + (h - dh) / 2 + panY * (dh - h) * 0.35, dw, dh);
  ctx.restore();
}

function drawVignette(ctx: CanvasRenderingContext2D, W: number, H: number, strength = 0.45) {
  if (typeof ctx.createRadialGradient !== "function") return;
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.24, W / 2, H / 2, W * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function tc(tSec: number): string {
  const s = Math.max(0, Math.floor(tSec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(Math.floor((tSec % 1) * 24)).padStart(2, "0")}`;
}

function resolvePhotos(item: VideoTemplateItem): Array<HTMLImageElement | null> {
  const list = item.photoSources?.length ? item.photoSources : item.photoSrc ? [item.photoSrc] : [];
  return list.map(src => getCachedPhoto(src));
}

/**
 * Renders any of 30 genuinely UNIQUE broadcast video intro & outro compositions!
 * Safe inside Node.js unit-test canvas mocks.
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
  const alpha = Math.min(1, tSec / 0.4) * (p > 0.91 ? Math.max(0, 1 - (p - 0.91) / 0.09) : 1);
  const dark = isDarkHex(item.background);
  const [p0, p1, p2, p3] = (() => {
    const arr = resolvePhotos(item);
    return [arr[0] ?? null, arr[1] ?? arr[0] ?? null, arr[2] ?? arr[0] ?? null, arr[3] ?? arr[1] ?? arr[0] ?? null];
  })();

  const f = item.fontFamily;
  const mono = "'IBM Plex Mono', Consolas, monospace";
  const sans = "Inter, system-ui, sans-serif";
  const bpm = VIDEO_SOUNDTRACKS.find(s => s.id === item.soundtrack)?.bpm || 108;
  const beatDur = 60 / bpm;
  const beatIdx = Math.floor(tSec / beatDur);
  const beat = Math.pow(Math.max(0, Math.cos((tSec / beatDur) * Math.PI * 2)), 4);
  const beats = item.beats?.length ? item.beats : [item.subtitle, item.eyebrow, item.brand];
  const actP = Math.max(0, Math.min(1, (tSec - 2.0) / Math.max(1, dur - 3.2)));
  const activeBeat = beats[Math.min(beats.length - 1, Math.floor(actP * beats.length))] || item.subtitle;

  ctx.save();
  ctx.fillStyle = item.background;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "middle";
  ctx.globalAlpha = alpha;

  switch (item.choreography) {
    // ── 1. 3-SHOT 35MM ANAMORPHIC FILM ────────────────────────────────────
    case "film-3shot-scope": {
      const shotLen = dur / 3;
      const shot = Math.min(2, Math.floor(tSec / shotLen));
      const lp = (tSec - shot * shotLen) / shotLen;
      const dip = Math.min(1, lp * 8) * (lp > 0.88 ? Math.max(0, (1 - lp) / 0.12) : 1);
      const im = [p0, p1, p2][shot];
      if (im) { ctx.save(); ctx.globalAlpha = alpha * dip * 0.72; drawCoverPhoto(ctx, im, 0, 0, W, H, 1.04 + lp * 0.1, (shot - 1) * 0.12, 0); ctx.restore(); drawVignette(ctx, W, H, 0.56); }
      const barH = Math.round(H * 0.125);
      ctx.fillStyle = "#050506"; ctx.fillRect(0, 0, W, barH); ctx.fillRect(0, H - barH, W, barH);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      for (let i = 0; i < 16; i++) { ctx.fillRect(W * 0.03 + i * W * 0.062, 6, 10, 6); ctx.fillRect(W * 0.03 + i * W * 0.062, H - 12, 10, 6); }
      ctx.save(); ctx.globalAlpha = alpha * dip; ctx.textAlign = "center";
      if (shot === 0) {
        ctx.fillStyle = item.accent; ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`; ctx.fillText(`${item.brand.toUpperCase()}  ·  REEL 01`, W / 2, H * 0.45);
        ctx.fillStyle = "#f4f1ea"; ctx.font = `700 ${Math.round(H * 0.056)}px ${f}`; ctx.fillText(item.eyebrow, W / 2, H * 0.54);
      } else if (shot === 1) {
        ctx.fillStyle = "#ffffff"; ctx.font = `700 ${Math.round(H * 0.062)}px ${f}`; ctx.fillText(activeBeat, W / 2, H * 0.5);
      } else {
        ctx.fillStyle = item.accent; ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.36);
        ctx.fillStyle = "#ffffff"; ctx.font = `800 ${Math.round(H * 0.122)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.5);
        ctx.fillStyle = "rgba(244,241,234,0.85)"; ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`; ctx.fillText(item.subtitle, W / 2, H * 0.64);
      }
      ctx.restore();
      break;
    }

    // ── 2. 3-ZONE LIVE TV NEWSROOM ────────────────────────────────────────
    case "newsroom-3zone-desk": {
      const bi = Math.min(2, Math.floor(p * 3));
      const bim = [p0, p1, p2][bi];
      if (bim) { ctx.save(); ctx.globalAlpha = alpha * 0.5; drawCoverPhoto(ctx, bim, 0, 0, W, H, 1.04 + p * 0.08, p * 0.25 - 0.12, 0); ctx.restore(); }
      ctx.fillStyle = hexAlpha(item.background, 0.62); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(6,8,12,0.92)"; ctx.fillRect(0, 0, W, 44);
      ctx.fillStyle = item.accent; ctx.fillRect(0, 0, 114, 44);
      ctx.fillStyle = "#fff"; ctx.font = `800 13px ${mono}`; ctx.textAlign = "center"; ctx.fillText("● LIVE", 57, 22);
      ctx.textAlign = "left"; ctx.fillStyle = "#cfd6e0"; ctx.fillText("JHB 19:00  ·  LDN 17:00  ·  NYC 12:00", 136, 22);
      const plate = easeOutCubic((tSec - 0.4) / 0.7);
      ctx.fillStyle = item.accent; ctx.fillRect(W * 0.06, H * 0.34, 10, H * 0.3 * plate);
      ctx.fillStyle = "rgba(8,10,15,0.84)"; ctx.fillRect(W * 0.06 + 10, H * 0.34, W * 0.72 * plate, H * 0.3);
      ctx.globalAlpha = alpha * plate;
      ctx.fillStyle = item.accent; ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.088, H * 0.395);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(H * 0.098)}px ${f}`; ctx.fillText(item.title, W * 0.088, H * 0.495);
      ctx.fillStyle = "#d1d7e0"; ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`; ctx.fillText(tSec > 3.5 ? activeBeat : item.subtitle, W * 0.088, H * 0.585);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(6,8,12,0.95)"; ctx.fillRect(0, H * 0.86, W, H * 0.08);
      ctx.fillStyle = item.accent; ctx.fillRect(0, H * 0.86, 168, H * 0.08);
      ctx.fillStyle = "#fff"; ctx.font = `800 14px ${mono}`; ctx.textAlign = "center"; ctx.fillText("HEADLINES", 84, H * 0.9);
      ctx.save(); ctx.beginPath(); ctx.rect(180, H * 0.86, W - 196, H * 0.08); ctx.clip();
      ctx.textAlign = "left"; ctx.font = `600 18px ${sans}`;
      ctx.fillText(`${beats.join("   •   ")}   •   ${beats.join("   •   ")}`, W - ((tSec * 96) % (W * 1.4)) - 180, H * 0.9);
      ctx.restore();
      break;
    }

    // ── 3. TILTED POLAROID CONTACT SHEET ──────────────────────────────────
    case "polaroid-scrapbook": {
      ctx.fillStyle = "#ece8df"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(20,18,16,0.06)"; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      [[p0, W * 0.07, H * 0.13, -0.05, 0.2], [p1, W * 0.22, H * 0.34, 0.045, 1.4], [p2, W * 0.1, H * 0.49, -0.025, 2.6]].forEach(([im, x, y, rot, ts], idx) => {
        const tsNum = ts as number;
        if (tSec < tsNum) return;
        const e = easeOutCubic((tSec - tsNum) / 0.6);
        const cw = W * 0.26, ch = cw * 0.68;
        ctx.save(); ctx.translate((x as number) + cw / 2, (y as number) + ch / 2 + (1 - e) * 35);
        if (typeof ctx.rotate === "function") ctx.rotate((rot as number) * e);
        ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(-cw / 2 + 8, -ch / 2 + 12, cw + 18, ch + 38);
        ctx.fillStyle = "#faf8f4"; ctx.fillRect(-cw / 2 - 9, -ch / 2 - 9, cw + 18, ch + 38);
        if (im) drawCoverPhoto(ctx, im as HTMLImageElement, -cw / 2, -ch / 2, cw, ch, 1.04, 0, 0);
        ctx.fillStyle = "#3a3630"; ctx.font = `700 11px ${mono}`; ctx.textAlign = "left";
        ctx.fillText(`FRAME 0${idx + 1}`, -cw / 2, ch / 2 + 15);
        ctx.restore();
      });
      const rx = W * 0.56;
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.fillRect(rx, H * 0.26, 56, 4);
      ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), rx, H * 0.33);
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.088)}px ${f}`; ctx.fillText(item.title, rx, H * 0.46);
      ctx.fillStyle = item.muted; ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`; ctx.fillText(activeBeat, rx, H * 0.6);
      break;
    }

    // ── 4. 4-CUT BEAT-SYNCED STREET MONTAGE ───────────────────────────────
    case "street-4cut-montage": {
      const cut = Math.floor(beatIdx / 2) % 4;
      const im = [p0, p1, p2, p3][cut];
      if (im) { drawCoverPhoto(ctx, im, 0, 0, W, H, 1.05 + beat * 0.03, (cut - 1.5) * 0.14, 0); ctx.fillStyle = "rgba(8,8,10,0.4)"; ctx.fillRect(0, 0, W, H); }
      ctx.fillStyle = item.accent; ctx.fillRect(0, 0, 16, H);
      const words = item.title.split(/\s+/).slice(0, 4);
      const ws = Math.round(H * 0.11);
      ctx.textAlign = "left";
      words.forEach((w, i) => {
        const y = H * 0.26 + i * ws * 1.08;
        ctx.font = `900 ${ws}px ${f}`;
        const tw = typeof ctx.measureText === "function" ? ctx.measureText(w.toUpperCase()).width : ws * w.length * 0.6;
        ctx.fillStyle = i === words.length - 1 ? item.accent : "#0d0d10";
        ctx.fillRect(W * 0.07 - 10, y - ws * 0.54, tw + 22, ws * 0.94);
        ctx.fillStyle = "#fff"; ctx.fillText(w.toUpperCase(), W * 0.07, y - ws * 0.07);
      });
      ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(W - 190, 38, 148, 32);
      ctx.fillStyle = "#fff"; ctx.font = `700 12px ${mono}`; ctx.textAlign = "center"; ctx.fillText(`CUT 0${cut + 1} / 04`, W - 116, 54);
      break;
    }

    // ── 5. PODCAST ANALOG VU CONSOLE ──────────────────────────────────────
    case "podcast-vu-console": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.26; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.04 + p * 0.07, 0, 0); ctx.restore(); }
      ctx.fillStyle = hexAlpha(item.background, 0.74); ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "right"; ctx.fillStyle = hexAlpha(item.foreground, 0.06); ctx.font = `800 ${Math.round(H * 0.44)}px ${f}`; ctx.fillText("ON AIR", W - 32, H * 0.34);
      for (let ch = 0; ch < 2; ch++) {
        const my = H * (0.76 + ch * 0.055);
        const lv = Math.min(1, 0.45 + beat * 0.45 + Math.sin(tSec * (5 + ch)) * 0.14);
        ctx.fillStyle = item.muted; ctx.font = `700 12px ${mono}`; ctx.textAlign = "left"; ctx.fillText(ch === 0 ? "L" : "R", W * 0.07, my + 8);
        for (let i = 0; i < 16; i++) {
          ctx.fillStyle = i / 16 < lv ? (i >= 13 ? "#c91522" : i >= 10 ? "#c47d4b" : "#1f7a4a") : hexAlpha(item.foreground, 0.12);
          ctx.fillRect(W * 0.092 + i * 26, my, 20, 15);
        }
      }
      for (let i = 0; i < 28; i++) {
        const bh = Math.max(8, (0.2 + Math.abs(Math.sin(tSec * 5 + i * 0.45)) * 0.7) * H * 0.15);
        ctx.fillStyle = i % 4 === 0 ? item.accent : hexAlpha(item.foreground, 0.32);
        ctx.fillRect(W * 0.52 + i * ((W * 0.41) / 28), H * 0.79 - bh / 2, 7, bh);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.07, H * 0.26);
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.105)}px ${f}`; ctx.fillText(item.title, W * 0.07, H * 0.4);
      ctx.fillStyle = item.muted; ctx.font = `500 ${Math.round(H * 0.03)}px ${sans}`; ctx.fillText(activeBeat, W * 0.07, H * 0.55);
      break;
    }

    // ── 6. FOOTBALL TACTICAL PITCH BROADCAST ──────────────────────────────
    case "football-pitch-broadcast": {
      const mi = Math.floor(p * 3);
      const mim = [p0, p1, p2][mi];
      if (mim) { ctx.save(); ctx.globalAlpha = alpha * 0.56; drawCoverPhoto(ctx, mim, 0, 0, W, H, 1.04 + p * 0.1 + beat * 0.02, 0, 0); ctx.restore(); }
      ctx.fillStyle = hexAlpha(item.background, 0.54); ctx.fillRect(0, 0, W, H);
      const rx = W - 262, ry = 46, rw = 216, rh = 132, pd = easeOutCubic(Math.min(1, tSec / 1.4));
      ctx.fillStyle = "rgba(8,20,14,0.82)"; ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 1.5; ctx.strokeRect(rx + 8, ry + 8, rw - 16, rh - 16);
      ctx.beginPath(); ctx.moveTo(rx + rw / 2, ry + 8); ctx.lineTo(rx + rw / 2, ry + rh - 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(rx + rw / 2, ry + rh / 2, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = item.accent; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(rx + 42, ry + rh - 34); ctx.lineTo(rx + 42 + 118 * pd, ry + 36); ctx.stroke();
      ctx.fillStyle = "rgba(8,10,12,0.88)"; ctx.fillRect(W * 0.05, 46, 330, 40);
      ctx.fillStyle = item.accent; ctx.fillRect(W * 0.05, 46, 10, 40);
      ctx.fillStyle = "#fff"; ctx.font = `800 14px ${mono}`; ctx.textAlign = "left"; ctx.fillText(item.scoreboard || `${item.brand.toUpperCase()}  00:00`, W * 0.05 + 22, 66);
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent; ctx.font = `700 ${Math.round(H * 0.024)}px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.37);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(H * 0.14)}px ${f}`; ctx.fillText(item.title.toUpperCase(), W / 2, H * 0.51);
      ctx.fillStyle = "rgba(10,12,14,0.9)"; ctx.fillRect(W * 0.05, H * 0.78, W * 0.72, 62);
      ctx.fillStyle = item.accent; ctx.fillRect(W * 0.05, H * 0.78, 10, 62);
      ctx.textAlign = "left"; ctx.fillStyle = item.accent; ctx.font = `800 11px ${mono}`; ctx.fillText("LIVE MATCH COMMENTARY", W * 0.05 + 24, H * 0.78 + 20);
      ctx.fillStyle = "#fff"; ctx.font = `600 19px ${sans}`; ctx.fillText(item.commentatorLine || activeBeat, W * 0.05 + 24, H * 0.78 + 44);
      break;
    }

    // ── 7. CATHEDRAL ARCH APERTURE WINDOW ─────────────────────────────────
    case "sanctuary-arch-window": {
      const aw = W * 0.36, ah = H * 0.74, ax = W * 0.08, ay = H * 0.13;
      if (p0) {
        ctx.save(); ctx.beginPath(); ctx.rect(ax, ay + aw * 0.38, aw, ah - aw * 0.38); ctx.arc(ax + aw / 2, ay + aw * 0.38, aw / 2, Math.PI, 0); ctx.closePath(); ctx.clip();
        drawCoverPhoto(ctx, p0, ax, ay, aw, ah, 1.05 + p * 0.08, 0, -0.04); ctx.restore();
      }
      ctx.strokeStyle = item.accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(ax - 8, ay + aw * 0.38, aw + 16, ah - aw * 0.38 + 8); ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.5, H * 0.3);
      ctx.fillStyle = item.foreground; ctx.font = `700 ${Math.round(H * 0.105)}px ${f}`; ctx.fillText(item.title, W * 0.5, H * 0.45);
      ctx.fillStyle = item.accent; ctx.fillRect(W * 0.5, H * 0.56, 76, 2);
      ctx.fillStyle = item.muted; ctx.font = `500 ${Math.round(H * 0.03)}px ${sans}`; ctx.fillText(activeBeat, W * 0.5, H * 0.64);
      ctx.fillStyle = item.foreground; ctx.font = `700 13px ${mono}`; ctx.fillText(item.brand.toUpperCase(), W * 0.5, H * 0.77);
      break;
    }

    // ── 8. EXPANDING SWISS KEYNOTE WINDOW ─────────────────────────────────
    case "keynote-swiss-window": {
      const wP = easeInOutCubic(Math.min(1, tSec / 1.8));
      if (p0) {
        const iw = W * 0.88 * wP, ih = H * 0.34;
        drawCoverPhoto(ctx, p0, W * 0.06, H * 0.52, iw, ih, 1.04 + p * 0.08, 0, 0);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 ${Math.round(H * 0.022)}px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.06, H * 0.16);
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.105)}px ${f}`; ctx.fillText(item.title, W * 0.06, H * 0.31);
      ctx.fillStyle = item.muted; ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`; ctx.fillText(activeBeat, W * 0.06, H * 0.43);
      ctx.fillStyle = item.accent; ctx.fillRect(W * 0.06, H * 0.9, W * 0.88 * p, 3);
      break;
    }

    // ── 9. ROTATING VINYL SLEEVE REVEAL ───────────────────────────────────
    case "vinyl-sleeve-reveal": {
      const peek = easeOutCubic(Math.min(1, tSec / 1.8));
      const sq = Math.min(W, H) * 0.52, sx = W * 0.1, sy = (H - sq) / 2;
      // Vinyl disc sliding out right
      const vx = sx + sq * (0.55 + 0.38 * peek), vy = sy + sq / 2, vr = sq * 0.46;
      ctx.fillStyle = "#09090b"; ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1.5;
      for (let r = vr * 0.4; r < vr * 0.94; r += 10) { ctx.beginPath(); ctx.arc(vx, vy, r, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = item.accent; ctx.beginPath(); ctx.arc(vx, vy, vr * 0.24, 0, Math.PI * 2); ctx.fill();
      // Record sleeve square
      if (p0) drawCoverPhoto(ctx, p0, sx, sy, sq, sq, 1.05, 0, 0);
      ctx.strokeStyle = item.accent; ctx.lineWidth = 2; ctx.strokeRect(sx, sy, sq, sq);
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.59, H * 0.31);
      ctx.fillStyle = item.foreground; ctx.font = `700 ${Math.round(H * 0.095)}px ${f}`; ctx.fillText(item.title, W * 0.59, H * 0.46);
      ctx.fillStyle = item.muted; ctx.font = `500 ${Math.round(H * 0.028)}px ${sans}`; ctx.fillText(activeBeat, W * 0.59, H * 0.6);
      break;
    }

    // ── 10. FINANCIAL MARKETS DATA WALL ───────────────────────────────────
    case "markets-data-wall": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.32; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.04 + p * 0.08, 0, 0); ctx.restore(); }
      ctx.fillStyle = hexAlpha(item.background, 0.78); ctx.fillRect(0, 0, W, H);
      const quotes = [["JSE TOP 40", "+1.42%"], ["USD / ZAR", "18.14"], ["S&P 500", "+0.88%"], ["BRENT OIL", "$74.20"]];
      quotes.forEach(([sym, val], i) => {
        const bx = W * 0.06 + i * (W * 0.225), by = H * 0.12;
        ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(bx, by, W * 0.2, 74);
        ctx.fillStyle = i % 2 === 0 ? "#1f7a4a" : item.accent; ctx.fillRect(bx, by, W * 0.2, 3);
        ctx.textAlign = "left"; ctx.fillStyle = item.muted; ctx.font = `700 11px ${mono}`; ctx.fillText(sym, bx + 14, by + 24);
        ctx.fillStyle = "#fff"; ctx.font = `700 24px ${mono}`; ctx.fillText(val, bx + 14, by + 50);
      });
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 15px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.06, H * 0.44);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(H * 0.115)}px ${f}`; ctx.fillText(item.title, W * 0.06, H * 0.58);
      ctx.fillStyle = item.muted; ctx.font = `500 22px ${sans}`; ctx.fillText(activeBeat, W * 0.06, H * 0.72);
      break;
    }

    // ── 11. RULED LECTURE NOTEBOOK SLATE ──────────────────────────────────
    case "academic-ruled-ledger": {
      ctx.fillStyle = "#f4f1ea"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(27,58,107,0.12)"; ctx.lineWidth = 1;
      for (let y = 80; y < H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = "#b5382a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W * 0.09, 0); ctx.lineTo(W * 0.09, H); ctx.stroke();
      if (p0) drawCoverPhoto(ctx, p0, W * 0.62, H * 0.14, W * 0.32, H * 0.72, 1.04 + p * 0.06, 0, 0);
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 14px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.12, H * 0.25);
      ctx.fillStyle = "#14181f"; ctx.font = `800 ${Math.round(H * 0.088)}px ${f}`; ctx.fillText(item.title, W * 0.12, H * 0.42);
      ctx.fillStyle = "#4b5563"; ctx.font = `500 22px ${sans}`; ctx.fillText(activeBeat, W * 0.12, H * 0.58);
      ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`; ctx.fillText(`SECTION 0${Math.min(3, Math.floor(p * 3) + 1)}  ·  ${item.brand.toUpperCase()}`, W * 0.12, H * 0.76);
      break;
    }

    // ── 12. DIAGONAL SPLIT ARENA MATCHUP ──────────────────────────────────
    case "arena-split-versus": {
      if (p0) drawCoverPhoto(ctx, p0, 0, 0, W * 0.55, H, 1.05 + p * 0.08, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.moveTo(W * 0.58, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.42, H); ctx.closePath(); ctx.clip();
      if (p1) drawCoverPhoto(ctx, p1, W * 0.35, 0, W * 0.7, H, 1.08 + p * 0.06, 0, 0);
      ctx.fillStyle = hexAlpha(item.background, 0.55); ctx.fillRect(0, 0, W, H);
      ctx.restore();
      ctx.strokeStyle = item.accent; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(W * 0.58, 0); ctx.lineTo(W * 0.42, H); ctx.stroke();
      ctx.fillStyle = "rgba(0,0,0,0.62)"; ctx.fillRect(0, H * 0.3, W, H * 0.36);
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent; ctx.font = `700 16px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.37);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(H * 0.13)}px ${f}`; ctx.fillText(item.title.toUpperCase(), W / 2, H * 0.495);
      ctx.fillStyle = "#e5e5e5"; ctx.font = `600 20px ${sans}`; ctx.fillText(activeBeat, W / 2, H * 0.605);
      break;
    }

    // ── 13. AWARDS GALA DOUBLE MONOGRAM ───────────────────────────────────
    case "gala-double-monogram": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.36; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.04 + p * 0.08, 0, 0); ctx.restore(); }
      ctx.fillStyle = "rgba(18,14,16,0.66)"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = item.accent; ctx.lineWidth = 2; ctx.strokeRect(W * 0.07, H * 0.1, W * 0.86, H * 0.8);
      ctx.strokeStyle = hexAlpha(item.accent, 0.4); ctx.strokeRect(W * 0.082, H * 0.12, W * 0.836, H * 0.76);
      ctx.textAlign = "center";
      ctx.fillStyle = hexAlpha(item.accent, 0.1); ctx.font = `700 ${Math.round(H * 0.56)}px ${f}`; ctx.fillText("27", W / 2, H * 0.52);
      ctx.fillStyle = item.accent; ctx.font = `700 15px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.31);
      ctx.fillStyle = "#faf6ee"; ctx.font = `700 ${Math.round(H * 0.098)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.48);
      ctx.fillStyle = "#d6cec3"; ctx.font = `500 22px ${sans}`; ctx.fillText(activeBeat, W / 2, H * 0.64);
      break;
    }

    // ── 14. CONCENTRIC WEATHER RADAR SWEEP ────────────────────────────────
    case "weather-radar-rings": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.42; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.05 + p * 0.08, 0, 0); ctx.restore(); }
      ctx.fillStyle = hexAlpha(item.background, 0.66); ctx.fillRect(0, 0, W, H);
      const cx = W * 0.74, cy = H * 0.5;
      ctx.strokeStyle = hexAlpha(item.accent, 0.48); ctx.lineWidth = 1.5;
      [70, 140, 210, 280].forEach(r => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });
      const ang = tSec * 1.4;
      ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * 280, cy + Math.sin(ang) * 280); ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#7dd3fc"; ctx.font = `700 14px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.07, H * 0.3);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(H * 0.11)}px ${f}`; ctx.fillText(item.title, W * 0.07, H * 0.46);
      ctx.fillStyle = "#cbd5e1"; ctx.font = `500 22px ${sans}`; ctx.fillText(activeBeat, W * 0.07, H * 0.62);
      break;
    }

    // ── 15. 48-BAND CLUB EQUALIZER WALL ───────────────────────────────────
    case "club-equalizer-wall": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.28; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.06 + beat * 0.03, 0, 0); ctx.restore(); }
      const bars = 48, bw = W / bars;
      for (let i = 0; i < bars; i++) {
        const amp = Math.abs(Math.sin(tSec * 6.5 + i * 0.35) * Math.cos(tSec * 2.4 - i * 0.12));
        const bh = Math.max(16, (amp * 0.65 + beat * 0.32) * H * 0.52);
        ctx.fillStyle = i % 5 === 0 ? hexAlpha(item.accent, 0.72) : "rgba(255,255,255,0.12)";
        ctx.fillRect(i * bw + 2, H - bh, bw - 4, bh);
      }
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent; ctx.font = `700 15px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.26);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(H * 0.115)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.43);
      ctx.fillStyle = "#d4d4d8"; ctx.font = `500 22px ${sans}`; ctx.fillText(activeBeat, W / 2, H * 0.59);
      break;
    }

    // ── 16. YOUTUBE DUAL VIDEO END SCREEN ─────────────────────────────────
    case "yt-dual-dark-cards": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.16; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.05, 0, 0); ctx.restore(); }
      const drawP = easeOutCubic(Math.min(1, tSec / 1.4));
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 15px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.065, H * 0.12);
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.07)}px ${f}`; ctx.fillText(item.title, W * 0.065, H * 0.22);
      const bw = W * 0.305, bh = bw * (9 / 16);
      (item.creditsLines ?? ["Latest Episode", "Full Playlist"]).slice(0, 2).forEach((lbl, idx) => {
        const bx = W * 0.065 + idx * (bw + W * 0.03), by = H * 0.34;
        const sim = idx === 0 ? p1 : p2;
        if (sim) { ctx.save(); ctx.globalAlpha = alpha * 0.65; drawCoverPhoto(ctx, sim, bx, by, bw * drawP, bh, 1.04 + p * 0.06, 0, 0); ctx.restore(); }
        ctx.strokeStyle = idx === 0 ? item.accent : "rgba(255,255,255,0.45)"; ctx.lineWidth = 2.5; ctx.strokeRect(bx, by, bw * drawP, bh);
        ctx.fillStyle = "#fff"; ctx.font = `700 20px ${f}`; ctx.fillText(lbl, bx + 16, by + bh - 24);
      });
      const rx = W * 0.84, ry = H * 0.34 + bh / 2, rr = 84 + beat * 5;
      ctx.strokeStyle = item.accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2 * drawP); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = `800 16px ${mono}`; ctx.fillText("SUBSCRIBE", rx, ry - 8);
      ctx.fillStyle = item.muted; ctx.font = `500 13px ${sans}`; ctx.fillText(item.brand, rx, ry + 18);
      ctx.fillStyle = item.accent; ctx.fillRect(W * 0.065, H * 0.86, W * 0.87 * p, 3);
      break;
    }

    // ── 17. ASYMMETRIC EDITORIAL END CARD ─────────────────────────────────
    case "yt-editorial-top-bottom": {
      if (p1) drawCoverPhoto(ctx, p1, W * 0.06, H * 0.1, W * 0.54, H * 0.52, 1.04 + p * 0.06, 0, 0);
      if (p2) drawCoverPhoto(ctx, p2, W * 0.63, H * 0.1, W * 0.31, H * 0.52, 1.04 + p * 0.06, 0, 0);
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.06, H * 0.7);
      ctx.fillStyle = item.foreground; ctx.font = `700 ${Math.round(H * 0.075)}px ${f}`; ctx.fillText(item.title, W * 0.06, H * 0.81);
      ctx.textAlign = "right"; ctx.fillStyle = item.foreground; ctx.font = `700 14px ${mono}`; ctx.fillText(`SUBSCRIBE · ${item.brand}`, W * 0.94, H * 0.81);
      break;
    }

    // ── 18. SPLIT B&W FILMSTRIP CREDITS ───────────────────────────────────
    case "cinema-left-filmstrip": {
      const sw = W * 0.44;
      if (p0) drawCoverPhoto(ctx, p0, 0, 0, sw, H, 1.06 + p * 0.08, 0, -0.05);
      ctx.fillStyle = "rgba(8,8,10,0.48)"; ctx.fillRect(0, 0, sw, H);
      ctx.fillStyle = item.accent; ctx.fillRect(sw, 0, 3, H);
      const lines = item.creditsLines ?? ["Directed By", "Studio One", "Sound", "DRIX Lab"];
      for (let i = 0; i < lines.length; i += 2) {
        const y = H * 0.9 - p * (H + lines.length * 46) + (i / 2) * 92;
        if (y < -40 || y > H + 40) continue;
        ctx.textAlign = "left"; ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`; ctx.fillText((lines[i] || "").toUpperCase(), sw + 48, y - 16);
        ctx.fillStyle = item.foreground; ctx.font = `700 34px ${f}`; ctx.fillText(lines[i + 1] || "", sw + 48, y + 18);
      }
      break;
    }

    // ── 19. PODCAST QUOTE & APP SIGN-OFF ──────────────────────────────────
    case "podcast-quote-card": {
      ctx.strokeStyle = hexAlpha(item.accent, 0.5); ctx.lineWidth = 2; ctx.strokeRect(W * 0.08, H * 0.14, W * 0.84, H * 0.72);
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.28);
      ctx.fillStyle = item.foreground; ctx.font = `700 ${Math.round(H * 0.085)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.45);
      ctx.fillStyle = item.muted; ctx.font = `500 21px ${sans}`; ctx.fillText(item.subtitle, W / 2, H * 0.6);
      ["SPOTIFY", "APPLE PODCASTS", "YOUTUBE"].forEach((app, i) => {
        const bx = W * 0.22 + i * W * 0.2;
        ctx.fillStyle = hexAlpha(item.accent, 0.18); ctx.fillRect(bx, H * 0.7, W * 0.16, 40);
        ctx.fillStyle = item.foreground; ctx.font = `700 12px ${mono}`; ctx.fillText(app, bx + W * 0.08, H * 0.7 + 20);
      });
      break;
    }

    // ── 20. BROADCAST WORLD-GRID SIGN-OFF ─────────────────────────────────
    case "news-world-signoff": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.4; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.04 + p * 0.06, 0, 0); ctx.restore(); }
      ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1;
      for (let r = 80; r < 520; r += 80) { ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = item.accent; ctx.fillRect(W / 2 - 90, H * 0.3, 180, 34);
      ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = `800 14px ${mono}`; ctx.fillText(item.brand.toUpperCase(), W / 2, H * 0.3 + 17);
      ctx.font = `800 ${Math.round(H * 0.11)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.48);
      ctx.fillStyle = "#cbd5e1"; ctx.font = `500 22px ${sans}`; ctx.fillText(item.subtitle, W / 2, H * 0.63);
      break;
    }

    // ── 21. STAINED-GLASS BLESSING FRAME ──────────────────────────────────
    case "church-stained-benediction": {
      if (p0) {
        const vw = W * 0.28, vh = H * 0.78, vx = W * 0.36, vy = H * 0.11;
        ctx.save(); ctx.globalAlpha = alpha * 0.55; drawCoverPhoto(ctx, p0, vx, vy, vw, vh, 1.06, 0, 0); ctx.restore();
        ctx.strokeStyle = item.accent; ctx.lineWidth = 2.5; ctx.strokeRect(vx, vy, vw, vh);
      }
      ctx.fillStyle = hexAlpha(item.background, 0.72); ctx.fillRect(W * 0.15, H * 0.32, W * 0.7, H * 0.36);
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.4);
      ctx.fillStyle = item.foreground; ctx.font = `700 ${Math.round(H * 0.095)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.51);
      ctx.fillStyle = item.muted; ctx.font = `500 20px ${sans}`; ctx.fillText(item.subtitle, W / 2, H * 0.61);
      break;
    }

    // ── 22. FULL-TIME SCOREBOARD END SLATE ────────────────────────────────
    case "football-fulltime-board": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.45; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.06, 0, 0); ctx.restore(); }
      ctx.fillStyle = "rgba(8,14,10,0.82)"; ctx.fillRect(W * 0.12, H * 0.2, W * 0.76, H * 0.6);
      ctx.fillStyle = item.accent; ctx.fillRect(W * 0.12, H * 0.2, W * 0.76, 10);
      ctx.textAlign = "center";
      ctx.fillStyle = item.accent; ctx.font = `800 16px ${mono}`; ctx.fillText(item.scoreboard || "FULL TIME · POST-MATCH", W / 2, H * 0.32);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(H * 0.12)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.48);
      ctx.fillStyle = "#d1fae5"; ctx.font = `500 20px ${sans}`; ctx.fillText(item.commentatorLine || item.subtitle, W / 2, H * 0.66);
      break;
    }

    // ── 23. 3-COLUMN KEYNOTE CONTACT MATRIX ───────────────────────────────
    case "keynote-grid-matrix": {
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 14px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.06, H * 0.2);
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.11)}px ${f}`; ctx.fillText(item.title, W * 0.06, H * 0.36);
      [["WEB", "apexlabs.io"], ["EMAIL", "team@apexlabs.io"], ["PRESS", item.brand]].forEach(([k, v], i) => {
        const bx = W * 0.06 + i * W * 0.3;
        ctx.fillStyle = hexAlpha(item.foreground, 0.06); ctx.fillRect(bx, H * 0.56, W * 0.26, H * 0.24);
        ctx.fillStyle = item.accent; ctx.fillRect(bx, H * 0.56, W * 0.26, 4);
        ctx.fillStyle = item.muted; ctx.font = `700 12px ${mono}`; ctx.fillText(k, bx + 20, H * 0.64);
        ctx.fillStyle = item.foreground; ctx.font = `700 22px ${f}`; ctx.fillText(v, bx + 20, H * 0.72);
      });
      break;
    }

    // ── 24. 100% COURSE RING WRAP-UP ──────────────────────────────────────
    case "course-progress-complete": {
      const rp = easeOutCubic(Math.min(1, tSec / 2.2));
      ctx.strokeStyle = hexAlpha(item.foreground, 0.15); ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(W * 0.26, H * 0.5, 118, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = item.accent; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(W * 0.26, H * 0.5, 118, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rp); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = item.foreground; ctx.font = `800 44px ${f}`; ctx.fillText(`${Math.round(rp * 100)}%`, W * 0.26, H * 0.5);
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 14px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.45, H * 0.34);
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.088)}px ${f}`; ctx.fillText(item.title, W * 0.45, H * 0.48);
      ctx.fillStyle = item.muted; ctx.font = `500 21px ${sans}`; ctx.fillText(item.subtitle, W * 0.45, H * 0.62);
      break;
    }

    // ── 25. NUMBERED TRACKLIST OUTRO ROLL ─────────────────────────────────
    case "music-tracklist-roll": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.26; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.04, 0, 0); ctx.restore(); }
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W * 0.07, H * 0.16);
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.085)}px ${f}`; ctx.fillText(item.title, W * 0.07, H * 0.28);
      const list = item.creditsLines ?? ["Track 01", "Intro", "Track 02", "Session", "Track 03", "Outro"];
      for (let i = 0; i < Math.min(8, list.length); i += 2) {
        const y = H * 0.44 + (i / 2) * 68;
        ctx.fillStyle = item.accent; ctx.font = `700 16px ${mono}`; ctx.fillText(`0${i / 2 + 1}`, W * 0.07, y);
        ctx.fillStyle = item.foreground; ctx.font = `700 26px ${f}`; ctx.fillText(list[i] || "", W * 0.12, y);
        ctx.textAlign = "right"; ctx.fillStyle = item.muted; ctx.font = `500 18px ${sans}`; ctx.fillText(list[i + 1] || "", W * 0.92, y);
        ctx.textAlign = "left"; ctx.fillStyle = hexAlpha(item.foreground, 0.14); ctx.fillRect(W * 0.07, y + 32, W * 0.85, 1);
      }
      break;
    }

    // ── 26. 3-FRAME HORIZONTAL REEL STRIP ─────────────────────────────────
    case "agency-horizontal-strip": {
      const gap = 22, fw = (W * 0.88 - gap * 2) / 3;
      [p0, p1, p2].forEach((im, i) => {
        if (im) drawCoverPhoto(ctx, im, W * 0.06 + i * (fw + gap), H * 0.1, fw, H * 0.44, 1.04 + p * 0.06, 0, 0);
      });
      ctx.textAlign = "left";
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.095)}px ${f}`; ctx.fillText(item.title, W * 0.06, H * 0.69);
      ctx.fillStyle = item.muted; ctx.font = `500 21px ${sans}`; ctx.fillText(item.subtitle, W * 0.06, H * 0.82);
      ctx.textAlign = "right"; ctx.fillStyle = item.accent; ctx.font = `700 14px ${mono}`; ctx.fillText(item.brand.toUpperCase(), W * 0.94, H * 0.82);
      break;
    }

    // ── 27. CIRCULAR SHRINKING FIN IRIS ───────────────────────────────────
    case "cinema-fin-iris": {
      if (p0) drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.06 + p * 0.08, 0, 0);
      ctx.fillStyle = "rgba(8,8,10,0.58)"; ctx.fillRect(0, 0, W, H);
      const r = Math.max(120, Math.min(W, H) * (0.48 - p * 0.18));
      ctx.strokeStyle = item.accent; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#f4f1ea"; ctx.font = `800 ${Math.round(H * 0.11)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.47);
      ctx.fillStyle = item.accent; ctx.font = `700 14px ${mono}`; ctx.fillText(item.eyebrow.toUpperCase(), W / 2, H * 0.6);
      break;
    }

    // ── 28. 3 FANNED EVENT REPLAY PRINTS ──────────────────────────────────
    case "event-triple-polaroids": {
      [[-0.12, W * 0.12, p1], [0.1, W * 0.58, p2], [0, W * 0.35, p0]].forEach(([rot, x, im]) => {
        ctx.save(); ctx.translate((x as number) + 170, H * 0.34);
        if (typeof ctx.rotate === "function") ctx.rotate(rot as number);
        ctx.fillStyle = "#faf8f4"; ctx.fillRect(-162, -108, 324, 216);
        if (im) drawCoverPhoto(ctx, im as HTMLImageElement, -152, -98, 304, 196, 1.04, 0, 0);
        ctx.restore();
      });
      ctx.textAlign = "center";
      ctx.fillStyle = item.foreground; ctx.font = `800 ${Math.round(H * 0.085)}px ${f}`; ctx.fillText(item.title, W / 2, H * 0.74);
      ctx.fillStyle = item.accent; ctx.font = `700 14px ${mono}`; ctx.fillText(item.subtitle.toUpperCase(), W / 2, H * 0.86);
      break;
    }

    // ── 29. TECH SPEC STRIP & DUAL CARDS ──────────────────────────────────
    case "tech-spec-endscreen": {
      ctx.fillStyle = hexAlpha(item.accent, 0.12); ctx.fillRect(0, 0, W, 62);
      ctx.textAlign = "left"; ctx.fillStyle = item.accent; ctx.font = `700 13px ${mono}`;
      ctx.fillText(`BENCHMARK  ·  ${item.brand.toUpperCase()}  ·  4K 60FPS  ·  ${item.topic.toUpperCase()}`, W * 0.06, 31);
      const cw = W * 0.42, ch = cw * 0.54;
      [p1, p2].forEach((im, i) => {
        const bx = W * 0.06 + i * (cw + W * 0.04), by = H * 0.18;
        if (im) drawCoverPhoto(ctx, im, bx, by, cw, ch, 1.04 + p * 0.06, 0, 0);
        ctx.strokeStyle = i === 0 ? item.accent : item.muted; ctx.lineWidth = 2; ctx.strokeRect(bx, by, cw, ch);
      });
      ctx.fillStyle = item.foreground; ctx.font = `800 44px ${f}`; ctx.fillText(item.title, W * 0.06, H * 0.81);
      ctx.textAlign = "right"; ctx.fillStyle = item.muted; ctx.font = `600 18px ${sans}`; ctx.fillText(item.subtitle, W * 0.94, H * 0.81);
      break;
    }

    // ── 30. INDEX-NUMBERED DOC CREDITS ────────────────────────────────────
    case "doc-right-index-credits": {
      if (p0) { ctx.save(); ctx.globalAlpha = alpha * 0.34; drawCoverPhoto(ctx, p0, 0, 0, W, H, 1.05 + p * 0.08, 0, 0); ctx.restore(); }
      ctx.fillStyle = hexAlpha(item.background, 0.7); ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "left";
      ctx.fillStyle = item.accent; ctx.font = `800 ${Math.round(H * 0.28)}px ${f}`; ctx.fillText("END", W * 0.06, H * 0.34);
      ctx.fillStyle = "#fff"; ctx.font = `800 42px ${f}`; ctx.fillText(item.title, W * 0.06, H * 0.58);
      ctx.fillStyle = item.muted; ctx.font = `500 18px ${sans}`; ctx.fillText(item.subtitle, W * 0.06, H * 0.68);
      const cls = item.creditsLines ?? ["Producer", "Arena", "Director", "Crew"];
      for (let i = 0; i < Math.min(10, cls.length); i += 2) {
        const y = H * 0.24 + (i / 2) * 78;
        ctx.fillStyle = item.accent; ctx.font = `700 12px ${mono}`; ctx.fillText((cls[i] || "").toUpperCase(), W * 0.54, y);
        ctx.fillStyle = "#fff"; ctx.font = `700 28px ${f}`; ctx.fillText(cls[i + 1] || "", W * 0.54, y + 28);
      }
      break;
    }
  }

  // Subtle SMPTE footer on non-credits frames
  if (item.choreography !== "newsroom-3zone-desk" && item.choreography !== "tech-spec-endscreen") {
    ctx.globalAlpha = alpha * 0.55;
    ctx.textAlign = "right";
    ctx.fillStyle = dark ? "#d4d4d8" : item.muted;
    ctx.font = `600 ${Math.max(10, Math.round(H * 0.017))}px ${mono}`;
    ctx.fillText(`TC ${tc(tSec)}  ·  ${item.brand.toUpperCase()}`, W - W * 0.045, H * 0.945);
    ctx.textAlign = "left";
    ctx.fillStyle = hexAlpha(item.foreground, 0.16);
    ctx.fillRect(W * 0.045, H * 0.945, W * 0.12, 2);
    ctx.fillStyle = item.accent;
    ctx.fillRect(W * 0.045, H * 0.945, W * 0.12 * p, 2);
  }
  ctx.restore();
}

export async function playVideoSoundtrack(
  ctx: AudioContext,
  soundtrack: VideoSoundtrackId,
  durationSec: number,
  target?: AudioNode,
  customBuffer?: AudioBuffer | null,
  volume = 0.88,
  onStart?: (src: AudioBufferSourceNode) => void
): Promise<boolean> {
  if (soundtrack === "none") return false;
  const dur = Math.max(2, durationSec);
  let buffer: AudioBuffer | null = null;
  if (soundtrack === "custom-upload") buffer = customBuffer ?? null;
  else {
    const def = VIDEO_SOUNDTRACKS.find(s => s.id === soundtrack);
    if (def?.file) buffer = await loadRealAudioBuffer(ctx, def.file);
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
  const vol = Math.max(0.05, Math.min(1, volume));
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.12);
  gain.gain.setValueAtTime(vol, t0 + Math.max(0.25, dur - 1.6));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.05);
  src.connect(comp); comp.connect(gain); gain.connect(target ?? ctx.destination);
  onStart?.(src);
  src.start(t0); src.stop(t0 + dur + 0.08);
  return true;
}

export function scheduleVideoSoundtrack(ctx: AudioContext, soundtrack: VideoSoundtrackId, durationSec: number, target?: AudioNode) {
  void playVideoSoundtrack(ctx, soundtrack, durationSec, target);
}
