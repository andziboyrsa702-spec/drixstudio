import type {
  LiveGraphicAnimation,
  LiveGraphicArchetype,
  LiveGraphicAspectRatio,
  LiveGraphicCategory,
  LiveGraphicMood,
  LiveGraphicMotionPreset,
  LiveGraphicStylePreset,
  LiveGraphicTemplate,
  LiveGraphicVariant
} from "./live-graphic-template";
import type { DrixTextEffect, SurfaceTextureKind } from "./drix-fonts-textures";

/**
 * 24 brand-new premium Canva-grade Motion Video & Luxury Events templates.
 * Every template ships with a real-time 60fps motion video backdrop (`motionPreset`)
 * exportable as playable WebM/MP4 directly from the Graphics & Motion Studio.
 * Zero duplicate photos (every card relies on custom 60fps motion + luxury typography).
 */
type PremiumVideoSpec = [
  id: string,
  name: string,
  category: LiveGraphicCategory,
  variant: LiveGraphicVariant,
  archetype: LiveGraphicArchetype,
  aspectRatio: LiveGraphicAspectRatio,
  mood: LiveGraphicMood,
  stylePreset: LiveGraphicStylePreset,
  motionPreset: LiveGraphicMotionPreset,
  badgeText: string,
  eyebrow: string,
  title: string,
  subtitle: string,
  brandLabel: string,
  accent: string,
  accentSecondary: string,
  background: string,
  foreground: string,
  muted: string,
  fontFamily: string,
  bodyFontFamily: string,
  textEffect: DrixTextEffect,
  texture: SurfaceTextureKind,
  textureOpacity: number,
  animation: LiveGraphicAnimation,
  durationMs: number
];

const PREMIUM_SPECS: readonly PremiumVideoSpec[] = [
  // ── LUXURY EVENTS & VIP PASSES (12) ────────────────────────────────────
  ["evx-vip-gold-ticket", "VIP Black & Gold Gala Ticket Pass", "Events", "full-screen", "event-ticket", "16:9", "dark-cinema", "editorial", "golden-bokeh", "VIP ACCESS · 01", "ANNUAL AWARDS EVENING", "The Grand Gala Night", "SAT 18 OCT 2027|SANDTON CONVENTION|BLACK TIE|ROW A · 014", "DRIX EVENTS", "#d4af37", "#f5e6c4", "#090807", "#fef9ee", "#c8bba1", "Cinzel, Georgia, serif", "IBM Plex Mono, monospace", "gold-foil", "film-grain", 18, "fade", 680],
  ["evx-concert-ticket-red", "World Tour Concert Backstage Pass", "Events", "full-screen", "event-ticket", "16:9", "dark-cinema", "sport", "stage-beams", "ALL ACCESS PASS", "ARENA WORLD TOUR 2027", "Midnight Live Encore", "FRI 24 NOV|FNB ARENA|DOORS 18:30|PIT SECTION A", "LIVE NATION PRO", "#ed1c2b", "#f4f4f4", "#070709", "#ffffff", "#d4d4d8", "Anton, Impact, sans-serif", "IBM Plex Mono, monospace", "none", "halftone-dots", 14, "slide-up", 500],
  ["evx-festival-lineup-main", "Summer Festival Headliner Lineup Poster", "Events", "full-screen", "event-festival-lineup", "4:5", "dark-cinema", "sport", "ember-sparks", "3-DAY FESTIVAL", "CAPE TOWN · DEC 2027", "SOLSTICE SOUND", "HEADLINERS: AMAPIANO ORCHESTRA|SOUL COLLECTIVE|NIGHT SYNDICATE|ELECTRIC HORIZON|COASTLINE DJ SET|ACOUSTIC SESSIONS", "SOLSTICE FEST", "#f59e0b", "#ed1c2b", "#090708", "#fffbeb", "#fde68a", "Archivo Black, Impact, sans-serif", "Montserrat, sans-serif", "lift", "film-grain", 22, "zoom", 560],
  ["evx-opera-editorial-gala", "Cannes-Grade Film Premiere Gala", "Events", "full-screen", "event-editorial-gala", "16:9", "dark-cinema", "editorial", "golden-bokeh", "WORLD PREMIERE", "OFFICIAL SELECTION 2027", "Velvet & Shadow", "RED CARPET 19:00|SCREENING 20:30|THE GRAND THEATRE|FORMAL ATTIRE", "CINEMA HOUSE", "#d4af37", "#e5e5e5", "#070607", "#fef9ee", "#c5b9a3", "Cormorant Garamond, Georgia, serif", "Montserrat, sans-serif", "gold-foil", "film-grain", 20, "fade", 720],
  ["evx-wedding-ivory-gala", "Alabaster Luxury Wedding Motion Invite", "Events", "full-screen", "event-editorial-gala", "4:5", "editorial-light", "editorial", "confetti-drift", "SAVE THE DATE", "CELEBRATION OF LOVE", "Amara & Daniel", "14 FEBRUARY 2027|STELLENBOSCH ESTATE|15:30 CEREMONY|RSVP BY DEC 1", "ATELIER INVITE", "#9b6d38", "#2d5a47", "#f6f2ea", "#1c1814", "#645a4f", "Cormorant Garamond, Georgia, serif", "Montserrat, sans-serif", "none", "linen-paper", 22, "fade", 780],
  ["evx-marquee-newyear", "New Year's Eve Live Countdown Video", "Events", "countdown", "event-marquee-countdown", "16:9", "dark-cinema", "broadcast", "confetti-drift", "LIVE COUNTDOWN", "GLOBAL BROADCAST · 2027", "MIDNIGHT CELEBRATION", "Fireworks, live DJ sets & rooftop toast across four cities.", "NYE LIVE", "#d4af37", "#ed1c2b", "#070608", "#fffbeb", "#e5d5b0", "Cinzel, Georgia, serif", "IBM Plex Mono, monospace", "gold-foil", "film-grain", 18, "fade", 620],
  ["evx-tech-summit-pass", "Keynote Tech Summit Delegate Badge", "Events", "full-screen", "event-ticket", "16:9", "dark-cinema", "minimal", "neon-grid", "DELEGATE PASS", "GLOBAL DESIGN & TECH", "FUTURE FORUM 2027", "12–14 MAY|MAIN AUDITORIUM|KEYNOTE HALL A|BADGE #4092", "FORUM LIVE", "#38bdf8", "#f4f4f4", "#06080d", "#f8fafc", "#a5c4df", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "chrome", "dot-matrix", 16, "slide-left", 520],
  ["evx-jazz-lineup-night", "Late-Night Jazz & Vinyl Lineup Bill", "Events", "full-screen", "event-festival-lineup", "16:9", "dark-cinema", "editorial", "film-flicker", "LIVE SESSIONS", "JOHANNESBURG · FRIDAYS", "BLUE NOTE ROOM", "SET I: QUARTET IN F MINOR|SET II: BRASS & KEYS|SET III: MIDNIGHT VINYL|DOORS 19:30|TABLE SERVICE|LIMITED 120 SEATS", "WAX & BRASS", "#d4af37", "#b45309", "#0a0807", "#fef9ee", "#d4c3a3", "Playfair Display, Georgia, serif", "Inter, sans-serif", "none", "film-grain", 30, "fade", 680],
  ["evx-charity-gala-reel", "Black-Tie Charity Auction Motion Reel", "Events", "full-screen", "event-marquee-countdown", "9:16", "dark-cinema", "editorial", "golden-bokeh", "DOORS SOON", "BENEFIT GALA · 2027", "NIGHT OF IMPACT", "Supporting youth arts education & community recording studios.", "FOUNDATION TV", "#d4af37", "#ffffff", "#080706", "#fef9ee", "#cbbca0", "Bodoni Moda, Georgia, serif", "IBM Plex Mono, monospace", "gold-foil", "film-grain", 18, "fade", 700],
  ["evx-fashion-afterparty", "Fashion Week Runway Afterparty Motion", "Events", "full-screen", "event-editorial-gala", "9:16", "dark-cinema", "minimal", "liquid-aurora", "INVITE ONLY", "AUTUMN / WINTER 2027", "ATELIER AFTERHOURS", "22:00 TILL LATE|ROOFTOP PAVILION|DRESS: MONOCHROME|LIST ONLY", "MODE STUDIO", "#f4f4f4", "#ed1c2b", "#060608", "#ffffff", "#b8b8c0", "Bodoni Moda, Georgia, serif", "Montserrat, sans-serif", "none", "film-grain", 20, "fade", 660],
  ["evx-graduation-gala", "Class of 2027 Gala Dinner Pass", "Events", "full-screen", "event-ticket", "4:5", "dark-cinema", "editorial", "confetti-drift", "HONOURS NIGHT", "ANNUAL ALUMNI BALL", "Class of 2027 Gala", "SAT 06 NOV|GREAT HALL|18:00 RECEPTION|TABLE 08", "ACADEMY EVENTS", "#eab308", "#e2e8f0", "#080a0e", "#fefce8", "#cbd5e1", "Cinzel, Georgia, serif", "IBM Plex Mono, monospace", "gold-foil", "linen-paper", 16, "fade", 640],
  ["evx-conference-opener", "Stage Opener Motion Countdown Video", "Events", "countdown", "event-marquee-countdown", "16:9", "dark-cinema", "broadcast", "stage-beams", "STARTING NOW", "MAIN STAGE · HALL 01", "KEYNOTE BEGINS IN", "Take your seats · Livestream feed is live in 4K HDR.", "DRIX STAGE", "#ed1c2b", "#f4f4f4", "#060608", "#ffffff", "#d4d4d8", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", "scanlines", 12, "zoom", 480],

  // ── PREMIUM MOTION VIDEO TEMPLATES ACROSS TOPICS (12) ──────────────────
  ["evx-vid-music-drop", "New Single Release Teaser Video (9:16)", "Music", "full-screen", "event-festival-lineup", "9:16", "dark-cinema", "sport", "pulse-rings", "OUT FRIDAY", "DEBUT STUDIO SINGLE", "MIDNIGHT SIGNAL", "STREAMING ON: SPOTIFY|APPLE MUSIC|YOUTUBE|TIDAL|VINYL PRE-ORDER|PRODUCED AT STUDIO A", "SOUND LAB", "#ed1c2b", "#f4f4f4", "#070709", "#ffffff", "#d4d4d8", "Unbounded, Inter, sans-serif", "IBM Plex Mono, monospace", "lift", "film-grain", 20, "zoom", 480],
  ["evx-vid-football-hype", "Matchday Hype Opener Video (16:9)", "Football", "full-screen", "event-marquee-countdown", "16:9", "dark-cinema", "sport", "ember-sparks", "KICK-OFF LIVE", "EUROPEAN SEMI-FINAL", "DERBY NIGHT BEGINS", "Pre-match build-up, tactical XI & stadium atmosphere.", "PITCH LIVE", "#22c55e", "#facc15", "#060c08", "#ffffff", "#bbf7d0", "Archivo Black, Impact, sans-serif", "IBM Plex Mono, monospace", "none", "halftone-dots", 14, "zoom", 460],
  ["evx-vid-church-conference", "Annual Church Conference Motion Slate", "Church", "church", "event-editorial-gala", "16:9", "dark-cinema", "editorial", "golden-bokeh", "ANNUAL SUMMIT", "THREE DAYS OF WORSHIP", "Built on the Rock", "OCT 10–12|MAIN SANCTUARY|GUEST SPEAKERS|OPEN ADMISSION", "GRACE FELLOWSHIP", "#d4af37", "#f5f5f4", "#080706", "#fef9ee", "#d6c8b0", "Cormorant Garamond, Georgia, serif", "Montserrat, sans-serif", "gold-foil", "film-grain", 20, "fade", 780],
  ["evx-vid-product-launch", "Product Keynote Reveal Motion Video", "Business", "full-screen", "event-marquee-countdown", "16:9", "dark-cinema", "minimal", "liquid-aurora", "LAUNCH EVENT", "SPECIAL PRESENTATION", "MEET THE NEXT ERA", "Live announcement, studio demos & founder Q&A.", "LAUNCH TV", "#f4f4f4", "#38bdf8", "#050608", "#ffffff", "#a3a3a3", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "chrome", "dot-matrix", 14, "fade", 620],
  ["evx-vid-podcast-trailer", "Podcast Season Trailer Video (9:16)", "Podcast", "podcast", "event-ticket", "9:16", "dark-cinema", "editorial", "pulse-rings", "SEASON 04", "NEW EPISODES WEEKLY", "The Creator Table", "TUESDAYS 08:00|VIDEO & AUDIO|4K STUDIO CAM|DRIX FEED", "PODCAST HOUSE", "#f97316", "#f4f4f4", "#090808", "#ffffff", "#fed7aa", "Syne, Inter, sans-serif", "IBM Plex Mono, monospace", "none", "film-grain", 22, "slide-up", 520],
  ["evx-vid-youtube-intro", "Cinema Channel Intro Video (16:9)", "Video", "full-screen", "event-marquee-countdown", "16:9", "dark-cinema", "sport", "film-flicker", "EPISODE INTRO", "4K 24FPS · ANAMORPHIC", "DRIX STUDIO FILM", "Documentaries, tutorials & behind-the-scenes cinema.", "FILM LAB", "#ed1c2b", "#f4f4f4", "#070709", "#ffffff", "#a3a3a3", "Bebas Neue, Impact, sans-serif", "IBM Plex Mono, monospace", "lift", "film-grain", 26, "fade", 560],
  ["evx-vid-social-reel", "Luxury Editorial Story Reel (9:16)", "Social", "full-screen", "event-editorial-gala", "9:16", "dark-cinema", "editorial", "liquid-aurora", "NEW DROP", "LIMITED EDITION · 01", "Form & Silence", "AVAILABLE NOW|WORLDWIDE SHIPPING|NUMBERED RUN|LINK IN BIO", "ATELIER PRESS", "#d4af37", "#f4f4f4", "#08080a", "#faf8f4", "#c4b9a6", "Playfair Display, Georgia, serif", "Montserrat, sans-serif", "gold-foil", "film-grain", 20, "fade", 660],
  ["evx-vid-school-grad", "School Awards Ceremony Motion Intro", "School", "full-screen", "event-festival-lineup", "16:9", "dark-cinema", "editorial", "confetti-drift", "PRIZE NIGHT", "CLASS OF 2027 HONOURS", "EXCELLENCE AWARDS", "CATEGORIES: ACADEMICS|SCIENCE & STEM|PERFORMING ARTS|ATHLETICS|LEADERSHIP|COMMUNITY SERVICE", "ACADEMY LIVE", "#eab308", "#2563eb", "#070911", "#fefce8", "#cbd5e1", "Cinzel, Georgia, serif", "Inter, sans-serif", "gold-foil", "linen-paper", 14, "fade", 660],
  ["evx-vid-news-special", "Breaking Special Coverage Motion Open", "News", "full-screen", "event-marquee-countdown", "16:9", "dark-cinema", "broadcast", "neon-grid", "SPECIAL REPORT", "GLOBAL LIVE DESK", "BREAKING COVERAGE", "Live correspondents, satellite feeds & verified analysis.", "DRIX NEWS 24", "#ed1c2b", "#f4f4f4", "#08090c", "#ffffff", "#d4d4d8", "Oswald, Impact, sans-serif", "IBM Plex Mono, monospace", "none", "scanlines", 12, "slide-left", 460],
  ["evx-vid-weather-alert", "Storm Tracking Live Motion Intro", "Weather", "full-screen", "event-marquee-countdown", "16:9", "dark-cinema", "broadcast", "stage-beams", "STORM WATCH", "METEOROLOGY BRIEFING", "SEVERE WEATHER DESK", "Live radar sweeps, wind vectors & coastal warnings.", "WEATHER 24", "#f59e0b", "#38bdf8", "#06090e", "#fffbeb", "#fde68a", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", "dot-matrix", 14, "fade", 520],
  ["evx-vid-health-summit", "Global Health Forum Motion Opener", "Health", "full-screen", "event-editorial-gala", "16:9", "dark-cinema", "minimal", "pulse-rings", "ANNUAL FORUM", "MEDICAL INNOVATION", "Care at Scale", "NOV 04|CLINICAL PAVILION|LIVE STREAM|CME ACCREDITED", "HEALTH DESK", "#10b981", "#e2e8f0", "#060d0b", "#ecfdf5", "#a7f3d0", "Plus Jakarta Sans, Inter, sans-serif", "IBM Plex Mono, monospace", "none", "dot-matrix", 12, "fade", 600],
  ["evx-vid-corp-keynote", "Executive Town Hall Motion Banner", "Corporate", "full-screen", "event-ticket", "16:9", "dark-cinema", "minimal", "liquid-aurora", "ALL-HANDS LIVE", "2027 STRATEGIC OUTLOOK", "Annual Company Summit", "Q1–Q4 ROADMAP|GLOBAL OFFICES|LIVE Q&A|RECORDED 4K", "CORPORATE TV", "#f4f4f4", "#2563eb", "#07080b", "#ffffff", "#a3a3a3", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", "brushed-metal", 14, "fade", 580]
];

export const PREMIUM_EVENTS_AND_VIDEO_TEMPLATES: LiveGraphicTemplate[] = PREMIUM_SPECS.map(s => {
  const [
    id, name, category, variant, archetype, aspectRatio, mood, stylePreset, motionPreset,
    badgeText, eyebrow, title, subtitle, brandLabel,
    accent, accentSecondary, background, foreground, muted,
    fontFamily, bodyFontFamily, textEffect, texture, textureOpacity, animation, durationMs
  ] = s;
  return {
    schemaVersion: 1,
    id,
    name,
    category,
    variant,
    archetype,
    aspectRatio,
    mood,
    stylePreset,
    motionPreset,
    badgeText,
    eyebrow,
    title,
    subtitle,
    brandLabel,
    accent,
    accentSecondary,
    background,
    foreground,
    muted,
    fontFamily,
    bodyFontFamily,
    textEffect,
    surfaceTexture: texture,
    surfaceTextureOpacity: textureOpacity,
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: variant === "countdown" ? 540 : 540,
    animation,
    animationDurationMs: durationMs
  };
});
