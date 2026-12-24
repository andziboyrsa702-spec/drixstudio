import type { VideoTemplateItem } from "./video-motion-audio-engine";

/**
 * 30 Distinct Studio-Engineered Video Intros & Outros WITH Synchronized Stereo Audio.
 * (15 Intros + 15 Outros) rotating cleanly across ALL 10 distinct broadcast motion
 * choreographies and ALL 8 synthesized Web Audio soundtracks — ZERO repeating style!
 */
export const VIDEO_CATALOG_30: VideoTemplateItem[] = [
  // ── 15 DISTINCT VIDEO INTROS ───────────────────────────────────────────
  {
    id: "vid-in-01-cinema", name: "Anamorphic Film Title Intro", kind: "intro", topic: "Film", durationSec: 5,
    choreography: "shutter-slate", soundtrack: "cinema-hit",
    eyebrow: "AN ORIGINAL PRODUCTION", title: "NORTHERN LIGHTS", subtitle: "Directed by Thabo Nkosi · 24fps", brand: "STUDIO ONE",
    background: "#0d0d0f", foreground: "#f5f4f0", muted: "#9a9892", accent: "#c94a38", fontFamily: "Playfair Display, Georgia, serif"
  },
  {
    id: "vid-in-02-news", name: "Evening Newsroom Sting", kind: "intro", topic: "News", durationSec: 4,
    choreography: "broadcast-sting", soundtrack: "news-sting",
    eyebrow: "19:00 NATIONAL DESK", title: "EVENING REPORT", subtitle: "Breaking headlines & live field bureaus", brand: "DRIX 24",
    background: "#0b0f14", foreground: "#ffffff", muted: "#a6b0bd", accent: "#d91e2a", fontFamily: "Oswald, Impact, sans-serif"
  },
  {
    id: "vid-in-03-swiss", name: "Editorial Magazine Wipe Intro", kind: "intro", topic: "Editorial", durationSec: 5,
    choreography: "swiss-wipe", soundtrack: "minimal-chime",
    eyebrow: "ISSUE 04 · 2027", title: "Modern Craft", subtitle: "Conversations on design, architecture & sound", brand: "MONO",
    background: "#f5f2eb", foreground: "#141210", muted: "#5c574e", accent: "#b84a32", fontFamily: "Space Grotesk, Inter, sans-serif"
  },
  {
    id: "vid-in-04-vox", name: "Kinetic Documentary Explainer", kind: "intro", topic: "Education", durationSec: 5,
    choreography: "kinetic-stack", soundtrack: "minimal-chime",
    eyebrow: "EXPLAINED IN 8 MINUTES", title: "How Modern Cities Scale", subtitle: "Infrastructure, transit & design", brand: "BRIEF",
    background: "#f8f9fa", foreground: "#111317", muted: "#555d69", accent: "#1740b5", fontFamily: "Archivo Black, Impact, sans-serif"
  },
  {
    id: "vid-in-05-podcast", name: "Podcast Audio-Bar Opener", kind: "intro", topic: "Podcast", durationSec: 5,
    choreography: "stripe-pulse", soundtrack: "podcast-groove",
    eyebrow: "SEASON 03 · EPISODE 18", title: "The Creator Table", subtitle: "Weekly unscripted studio conversations", brand: "TABLE TALK",
    background: "#141210", foreground: "#f6f2ea", muted: "#a49b8f", accent: "#d97706", fontFamily: "Fraunces, Georgia, serif"
  },
  {
    id: "vid-in-06-football", name: "Football Matchday Drive Intro", kind: "intro", topic: "Football", durationSec: 5,
    choreography: "split-curtain", soundtrack: "stadium-drive",
    eyebrow: "MATCHDAY 14 · LIVE", title: "FRIDAY FOOTBALL", subtitle: "Line-ups, tactics & live pitch commentary", brand: "PITCH TV",
    background: "#0c1410", foreground: "#f8fafc", muted: "#a3b8ac", accent: "#16a34a", fontFamily: "Archivo Black, Impact, sans-serif"
  },
  {
    id: "vid-in-07-church", name: "Sunday Sanctuary Opener", kind: "intro", topic: "Church", durationSec: 6,
    choreography: "editorial-iris", soundtrack: "sanctuary-pad",
    eyebrow: "SUNDAY GATHERING · 09:00", title: "Grace & Peace", subtitle: "Welcome to this morning's worship service", brand: "GRACE CHURCH",
    background: "#f5f1e8", foreground: "#1a1814", muted: "#5f5a50", accent: "#2d4c3e", fontFamily: "Cormorant Garamond, Georgia, serif"
  },
  {
    id: "vid-in-08-keynote", name: "Minimal 3-Beat Keynote Opener", kind: "intro", topic: "Business", durationSec: 5,
    choreography: "minimal-cut", soundtrack: "minimal-chime",
    eyebrow: "ANNUAL KEYNOTE · 2027", title: "Built to Last.", subtitle: "Product vision & roadmap briefing", brand: "APEX LABS",
    background: "#ffffff", foreground: "#111111", muted: "#5c5c58", accent: "#111111", fontFamily: "Inter, system-ui, sans-serif"
  },
  {
    id: "vid-in-09-acoustic", name: "Live Acoustic Session Opener", kind: "intro", topic: "Music", durationSec: 5,
    choreography: "shutter-slate", soundtrack: "acoustic-warm",
    eyebrow: "STUDIO A · ONE TAKE", title: "Quiet Hours", subtitle: "Recorded direct to stereo tape", brand: "WAX CO",
    background: "#161210", foreground: "#f6f0e6", muted: "#a89c8e", accent: "#b85c34", fontFamily: "EB Garamond, Georgia, serif"
  },
  {
    id: "vid-in-10-markets", name: "Financial Markets Cold Open", kind: "intro", topic: "Business", durationSec: 4,
    choreography: "swiss-wipe", soundtrack: "news-sting",
    eyebrow: "OPENING BELL · 09:00 CAT", title: "Market Wire", subtitle: "Equities, FX & commodities tracked live", brand: "WIRE",
    background: "#0d121a", foreground: "#f8fafc", muted: "#9aa8bc", accent: "#2563eb", fontFamily: "Space Grotesk, Inter, sans-serif"
  },
  {
    id: "vid-in-11-school", name: "University Course Intro", kind: "intro", topic: "School", durationSec: 5,
    choreography: "minimal-cut", soundtrack: "acoustic-warm",
    eyebrow: "MODULE 03 · LESSON 02", title: "Core Principles", subtitle: "Clear foundations for applied work", brand: "ACADEMY",
    background: "#f4f2ec", foreground: "#14181f", muted: "#5a626e", accent: "#1e3a5f", fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
  },
  {
    id: "vid-in-12-sports", name: "Champions Hype Curtain Reveal", kind: "intro", topic: "Sports", durationSec: 5,
    choreography: "kinetic-stack", soundtrack: "stadium-drive",
    eyebrow: "FINAL ROUND LIVE", title: "Built For Pressure", subtitle: "Championship broadcast coverage", brand: "ARENA",
    background: "#111113", foreground: "#ffffff", muted: "#a0a0a6", accent: "#ed1c2b", fontFamily: "Anton, Impact, sans-serif"
  },
  {
    id: "vid-in-13-gala", name: "Awards Gala Iris Opener", kind: "intro", topic: "Events", durationSec: 6,
    choreography: "editorial-iris", soundtrack: "cinema-hit",
    eyebrow: "ANNUAL HONOURS · 2027", title: "Evening of Excellence", subtitle: "Live from the Grand Hall", brand: "GALA PRO",
    background: "#151214", foreground: "#faf6f0", muted: "#b3a9a4", accent: "#8c5432", fontFamily: "Playfair Display, Georgia, serif"
  },
  {
    id: "vid-in-14-weather", name: "Weather Radar Sting Intro", kind: "intro", topic: "Weather", durationSec: 4,
    choreography: "broadcast-sting", soundtrack: "news-sting",
    eyebrow: "FIVE-DAY OUTLOOK", title: "WEATHER DESK", subtitle: "Live coastal & regional forecast", brand: "SKY 24",
    background: "#0a1016", foreground: "#f8fafc", muted: "#9bb3c9", accent: "#0ea5e9", fontFamily: "Space Grotesk, Inter, sans-serif"
  },
  {
    id: "vid-in-15-vinyl", name: "Radio & DJ Mix Intro", kind: "intro", topic: "Music", durationSec: 5,
    choreography: "stripe-pulse", soundtrack: "podcast-groove",
    eyebrow: "FRIDAY LATE MIX · 122 BPM", title: "Afterhours Radio", subtitle: "Deep grooves & live vinyl cuts", brand: "CLUB FM",
    background: "#101012", foreground: "#f4f4f4", muted: "#9a9aa0", accent: "#ed1c2b", fontFamily: "Syne, Inter, sans-serif"
  },

  // ── 15 DISTINCT VIDEO OUTROS ───────────────────────────────────────────
  {
    id: "vid-out-01-yt-dark", name: "YouTube End Screen (Dark Matte)", kind: "outro", topic: "YouTube", durationSec: 6,
    choreography: "end-screen-dual", soundtrack: "outro-resolve",
    eyebrow: "THANKS FOR WATCHING", title: "Keep Watching", subtitle: "New videos every Tuesday & Friday · Subscribe below", brand: "@DRIXSTUDIO",
    background: "#101012", foreground: "#f6f6f6", muted: "#9c9ca4", accent: "#ed1c2b", fontFamily: "Space Grotesk, Inter, sans-serif",
    creditsLines: ["Latest Episode", "Full Playlist"]
  },
  {
    id: "vid-out-02-yt-paper", name: "Editorial End Screen (Warm Paper)", kind: "outro", topic: "YouTube", durationSec: 6,
    choreography: "end-screen-dual", soundtrack: "acoustic-warm",
    eyebrow: "BEFORE YOU GO", title: "Watch Another", subtitle: "Explore full documentaries & studio essays", brand: "@DRIXJOURNAL",
    background: "#f4f0e8", foreground: "#181512", muted: "#625c53", accent: "#b84a32", fontFamily: "Playfair Display, Georgia, serif",
    creditsLines: ["Featured Film", "Behind the Scenes"]
  },
  {
    id: "vid-out-03-credits", name: "Cinema Vertical Credits Roll", kind: "outro", topic: "Film", durationSec: 7,
    choreography: "credits-roll", soundtrack: "cinema-hit",
    eyebrow: "END CREDITS", title: "STUDIO ONE", subtitle: "Filmed on location · 24fps", brand: "ORIGINAL FILM",
    background: "#0c0c0e", foreground: "#f5f4f0", muted: "#9a9892", accent: "#c94a38", fontFamily: "Cormorant Garamond, Georgia, serif",
    creditsLines: ["Directed By", "Thabo Nkosi", "Director of Photography", "Elena Vasquez", "Sound & Mix", "Studio A Lab", "Color Grading", "DRIX Post", "Produced By", "Studio One"]
  },
  {
    id: "vid-out-04-pod", name: "Podcast Audio-Bar Sign-Off", kind: "outro", topic: "Podcast", durationSec: 5,
    choreography: "stripe-pulse", soundtrack: "podcast-groove",
    eyebrow: "END OF EPISODE", title: "Subscribe & Rate", subtitle: "Spotify · Apple Podcasts · YouTube", brand: "@TABLETALK",
    background: "#151210", foreground: "#f7f2ea", muted: "#a69c90", accent: "#d97706", fontFamily: "Fraunces, Georgia, serif"
  },
  {
    id: "vid-out-05-news", name: "Newsroom Evening Sign-Off", kind: "outro", topic: "News", durationSec: 5,
    choreography: "broadcast-sting", soundtrack: "news-sting",
    eyebrow: "END OF BULLETIN", title: "STAY INFORMED", subtitle: "Full updates 24/7 at drixnews.com", brand: "DRIX 24",
    background: "#0b0f14", foreground: "#ffffff", muted: "#a6b0bd", accent: "#d91e2a", fontFamily: "Oswald, Impact, sans-serif"
  },
  {
    id: "vid-out-06-church", name: "Church Benediction End Card", kind: "outro", topic: "Church", durationSec: 6,
    choreography: "editorial-iris", soundtrack: "sanctuary-pad",
    eyebrow: "THANK YOU FOR JOINING US", title: "Go in Peace", subtitle: "We look forward to seeing you next Sunday", brand: "GRACE CHURCH",
    background: "#f5f1e8", foreground: "#191714", muted: "#5c574d", accent: "#2d4c3e", fontFamily: "Cormorant Garamond, Georgia, serif"
  },
  {
    id: "vid-out-07-football", name: "Matchday Full-Time Wrap Outro", kind: "outro", topic: "Football", durationSec: 5,
    choreography: "split-curtain", soundtrack: "stadium-drive",
    eyebrow: "FULL TIME · POST-MATCH", title: "NEXT FIXTURE", subtitle: "Highlights & tactical reaction streaming now", brand: "PITCH TV",
    background: "#0c1410", foreground: "#f8fafc", muted: "#a3b8ac", accent: "#16a34a", fontFamily: "Archivo Black, Impact, sans-serif"
  },
  {
    id: "vid-out-08-keynote", name: "Keynote Closing Thank You", kind: "outro", topic: "Business", durationSec: 5,
    choreography: "minimal-cut", soundtrack: "minimal-chime",
    eyebrow: "END OF PRESENTATION", title: "Thank You.", subtitle: "team@apexlabs.io  ·  apexlabs.io", brand: "APEX LABS",
    background: "#ffffff", foreground: "#111111", muted: "#5c5c58", accent: "#1740b5", fontFamily: "Inter, system-ui, sans-serif"
  },
  {
    id: "vid-out-09-school", name: "Course Lesson Wrap-Up Screen", kind: "outro", topic: "School", durationSec: 6,
    choreography: "end-screen-dual", soundtrack: "outro-resolve",
    eyebrow: "LESSON COMPLETE", title: "Continue Learning", subtitle: "Download exercises & move to the next module", brand: "ACADEMY",
    background: "#f6f4ef", foreground: "#14181f", muted: "#5a626e", accent: "#1e3a5f", fontFamily: "Plus Jakarta Sans, Inter, sans-serif",
    creditsLines: ["Next Lesson", "Course Workbook"]
  },
  {
    id: "vid-out-10-music", name: "Acoustic Session Credits Roll", kind: "outro", topic: "Music", durationSec: 7,
    choreography: "credits-roll", soundtrack: "acoustic-warm",
    eyebrow: "SESSION CREDITS", title: "WAX & TAPE", subtitle: "Recorded live in Johannesburg", brand: "PRESSING CO",
    background: "#141110", foreground: "#f5efe6", muted: "#a89d91", accent: "#c25e33", fontFamily: "EB Garamond, Georgia, serif",
    creditsLines: ["Vocals & Guitar", "Zandi M.", "Keys & Rhodes", "Samir K.", "Engineer", "Studio A", "Mastered By", "Analog Room"]
  },
  {
    id: "vid-out-11-agency", name: "Agency Reel Contact Wipe", kind: "outro", topic: "Agency", durationSec: 5,
    choreography: "swiss-wipe", soundtrack: "minimal-chime",
    eyebrow: "BOOKINGS · 2027", title: "Work With Us", subtitle: "hello@monostudio.co · London / JHB", brand: "MONO",
    background: "#eceae4", foreground: "#111111", muted: "#585650", accent: "#111111", fontFamily: "Syne, Inter, sans-serif"
  },
  {
    id: "vid-out-12-shutter", name: "Film Shutter Final Slate", kind: "outro", topic: "Film", durationSec: 5,
    choreography: "shutter-slate", soundtrack: "outro-resolve",
    eyebrow: "FIN · 2027", title: "UNTIL NEXT TIME", subtitle: "Full cut available on demand", brand: "CINEMA CO",
    background: "#0e0e10", foreground: "#f5f4f0", muted: "#9a9892", accent: "#8c5432", fontFamily: "Playfair Display, Georgia, serif"
  },
  {
    id: "vid-out-13-events", name: "Live Event Replay End Screen", kind: "outro", topic: "Events", durationSec: 6,
    choreography: "end-screen-dual", soundtrack: "outro-resolve",
    eyebrow: "STREAM CONCLUDED", title: "Watch the Replay", subtitle: "Thank you for attending live · Photos online", brand: "GALA PRO",
    background: "#131114", foreground: "#faf6f0", muted: "#aea5a0", accent: "#b84359", fontFamily: "Playfair Display, Georgia, serif",
    creditsLines: ["Full Replay", "Keynote Highlights"]
  },
  {
    id: "vid-out-14-tech", name: "Tech Channel Next-Watch End", kind: "outro", topic: "Tech", durationSec: 6,
    choreography: "end-screen-dual", soundtrack: "minimal-chime",
    eyebrow: "END OF REVIEW", title: "Up Next on Lab", subtitle: "Full benchmarks & specs linked in description", brand: "@BENCHLAB",
    background: "#f7f8fa", foreground: "#111318", muted: "#5a626e", accent: "#1740b5", fontFamily: "Space Grotesk, Inter, sans-serif",
    creditsLines: ["Audio Test", "Camera Shootout"]
  },
  {
    id: "vid-out-15-sport-roll", name: "Broadcast Documentary Credits", kind: "outro", topic: "Sports", durationSec: 7,
    choreography: "credits-roll", soundtrack: "stadium-drive",
    eyebrow: "PRODUCTION CREDITS", title: "PITCH FILMS", subtitle: "All rights reserved · 2027", brand: "ARENA LIVE",
    background: "#0e1210", foreground: "#f8fafc", muted: "#a3b8ac", accent: "#16a34a", fontFamily: "Archivo Black, Impact, sans-serif",
    creditsLines: ["Executive Producer", "Arena Live", "Lead Analyst", "K. Mokoena", "Camera Crew", "Unit A & B", "Broadcast Mix", "DRIX Audio"]
  }
];
