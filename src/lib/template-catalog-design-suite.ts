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
import type { SurfaceTextureKind } from "./drix-fonts-textures";

/**
 * 36 Human-Grade, Non-AI Editorial Templates:
 * - 12 Video Intros (Netflix / BBC / Vox / A24 title sequences)
 * - 12 Video Outros (Authentic YouTube End Screens, Credits & Sign-offs)
 * - 12 Presentations (Apple Keynote / Pentagram / McKinsey 16:9 slides)
 *
 * Restraint first: confident matte surfaces (warm paper, studio white, charcoal,
 * forest, cobalt, terracotta), crisp hairline grids, strong typography, zero neon blobs.
 */
type DesignSpec = [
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
  texture: SurfaceTextureKind,
  textureOpacity: number,
  animation: LiveGraphicAnimation,
  durationMs: number
];

const DESIGN_SUITE_SPECS: readonly DesignSpec[] = [
  // ── 12 VIDEO INTROS (Clean Broadcast & Cinema Title Sequences) ─────────
  ["ds-intro-doc-linen", "Documentary Opening Title Card", "Intros", "full-screen", "video-intro", "16:9", "editorial-light", "editorial", "cinema-pan", "CHAPTER 01", "A DRIX ORIGINAL FILM", "THE QUIET ARCHITECTURE", "Directed by Thabo Nkosi · 24fps", "STUDIO ONE", "#b84a32", "#1e1b18", "#f4f1ea", "#141210", "#5f584f", "Playfair Display, Georgia, serif", "IBM Plex Mono, monospace", "linen-paper", 16, "fade", 720],
  ["ds-intro-yt-clean", "Minimal YouTube Channel Intro", "Intros", "full-screen", "video-intro", "16:9", "dark-cinema", "minimal", "film-flicker", "EPISODE 42", "WEEKLY PRODUCTION LOG", "BUILD BETTER FILMS", "Sound, pacing & color grading notes", "DRIX LAB", "#ed1c2b", "#f4f4f4", "#111111", "#f6f6f4", "#9a9a98", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "film-grain", 12, "slide-up", 520],
  ["ds-intro-podcast-cold", "Podcast Video Cold Open", "Intros", "podcast", "video-intro", "16:9", "dark-cinema", "editorial", "none", "SEASON 03", "LONG-FORM CONVERSATION", "NOTES ON CRAFT", "Recorded live in Johannesburg", "TABLE TALK", "#e5e5e5", "#c95a38", "#141414", "#f5f4f0", "#9c9a92", "Fraunces, Georgia, serif", "Inter, sans-serif", "film-grain", 10, "fade", 620],
  ["ds-intro-news-open", "Newsroom Broadcast Cold Open", "Intros", "full-screen", "video-intro", "16:9", "broadcast-overlay", "broadcast", "none", "19:00 EDITION", "NATIONAL DESK · LIVE", "EVENING REPORT", "Headlines, markets & field bureaus", "DRIX 24", "#d91e2a", "#111111", "#0c0e11", "#ffffff", "#a3aab4", "Oswald, Impact, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-left", 440],
  ["ds-intro-tech-keynote", "Tech Review Opener Sequence", "Intros", "full-screen", "video-intro", "16:9", "editorial-light", "minimal", "none", "REVIEW 019", "HARDWARE & WORKFLOW", "STUDIO MONITOR TEST", "30 days of daily editing benchmarks", "BENCH LAB", "#1740b5", "#0f172a", "#f8f9fa", "#101318", "#555d69", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-up", 460],
  ["ds-intro-church-sun", "Sunday Service Opening Title", "Intros", "church", "video-intro", "16:9", "editorial-light", "editorial", "none", "SUNDAY 09:00", "GRACE FELLOWSHIP", "Walking in Patience", "Autumn Teaching Series · Week 03", "SANCTUARY", "#2d4c3e", "#8f6b32", "#f5f1e8", "#191714", "#5c574d", "Cormorant Garamond, Georgia, serif", "Inter, sans-serif", "linen-paper", 14, "fade", 780],
  ["ds-intro-football-show", "Matchday Show Cold Open", "Intros", "full-screen", "video-intro", "16:9", "dark-cinema", "sport", "none", "MATCHDAY 14", "PRE-MATCH STUDIO", "FRIDAY NIGHT FOOTBALL", "Line-ups, tactics & pitch report", "PITCH DESK", "#16a34a", "#f4f4f4", "#0e1210", "#f8fafc", "#a3b5ab", "Archivo Black, Impact, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-left", 420],
  ["ds-intro-agency-reel", "Creative Agency Showreel Opener", "Intros", "full-screen", "video-intro", "16:9", "editorial-light", "editorial", "none", "REEL 2027", "IDENTITY & MOTION", "SELECTED WORKS", "Design, film & sonic systems", "MONO STUDIO", "#111111", "#b84a32", "#eceae4", "#111111", "#575550", "Syne, Inter, sans-serif", "IBM Plex Mono, monospace", "linen-paper", 12, "fade", 620],
  ["ds-intro-school-course", "Course & Lecture Module Intro", "Intros", "full-screen", "video-intro", "16:9", "editorial-light", "minimal", "none", "MODULE 02", "FOUNDATIONS SERIES", "Sound Design Basics", "Lesson 04 · Recording Clean Room Tone", "ACADEMY", "#1f3a52", "#c85a32", "#f7f5f0", "#16191d", "#5c646d", "Plus Jakarta Sans, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-up", 500],
  ["ds-intro-music-session", "Live Acoustic Session Title", "Intros", "full-screen", "video-intro", "16:9", "dark-cinema", "editorial", "film-flicker", "TAPE 07", "STUDIO A · ONE TAKE", "AFTER MIDNIGHT", "Recorded straight to 2-inch analog", "PRESSING CO", "#c25e33", "#e8e2d5", "#151210", "#f5efe6", "#a89d91", "EB Garamond, Georgia, serif", "IBM Plex Mono, monospace", "film-grain", 18, "fade", 740],
  ["ds-intro-business-brief", "Executive Briefing Opening Card", "Intros", "full-screen", "video-intro", "16:9", "dark-cinema", "minimal", "none", "Q4 REPORT", "MARKET OUTLOOK", "ANNUAL BRIEFING", "Regional growth & capital allocation", "WIRE DESK", "#16a34a", "#e5e7eb", "#0e1116", "#f8fafc", "#98a2b0", "Inter, system-ui, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 540],
  ["ds-intro-vertical-reel", "Vertical 9:16 Series Intro Card", "Intros", "full-screen", "video-intro", "9:16", "editorial-light", "editorial", "none", "PART 01 / 04", "SHORT SERIES", "How Great Cuts Work", "Editing rhythm explained in 60 seconds", "DRIX EDITS", "#d41e2a", "#141414", "#f3f0e9", "#121212", "#5e5a53", "DM Serif Display, Georgia, serif", "IBM Plex Mono, monospace", "linen-paper", 14, "slide-up", 480],

  // ── 12 VIDEO OUTROS (Authentic End Screens & Credits) ──────────────────
  ["ds-outro-yt-classic", "YouTube End Screen (2 Slots + Sub)", "Outros", "full-screen", "video-outro", "16:9", "dark-cinema", "minimal", "none", "UP NEXT", "THANKS FOR WATCHING", "Keep Watching", "Latest Episode|Full Playlist|Subscribe for weekly releases", "@DRIXSTUDIO", "#ed1c2b", "#f4f4f4", "#101012", "#f6f6f6", "#9a9a9e", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 580],
  ["ds-outro-yt-linen", "Editorial Warm End Screen (Light)", "Outros", "full-screen", "video-outro", "16:9", "editorial-light", "editorial", "none", "NEXT STORY", "BEFORE YOU GO", "Watch Another", "Featured Film|Behind the Scenes|Subscribe & turn on alerts", "@DRIXJOURNAL", "#b84a32", "#1a1816", "#f4f0e8", "#161412", "#625c53", "Playfair Display, Georgia, serif", "Inter, sans-serif", "linen-paper", 12, "fade", 640],
  ["ds-outro-podcast", "Podcast Subscribe & Next Episode", "Outros", "podcast", "video-outro", "16:9", "dark-cinema", "editorial", "none", "FULL SHOW", "NEW EPISODES TUESDAYS", "Listen Next", "Episode 41|Full Archive|Spotify · Apple · YouTube", "@TABLETALKPOD", "#d97706", "#f4f4f4", "#141210", "#f8f4ee", "#a69c90", "Fraunces, Georgia, serif", "IBM Plex Mono, monospace", "film-grain", 10, "fade", 620],
  ["ds-outro-doc-credits", "Documentary Credits & Thank You", "Outros", "full-screen", "video-outro", "16:9", "dark-cinema", "editorial", "film-flicker", "CREDITS", "DRIX ORIGINAL PRODUCTION", "Thank You", "Director's Cut|Soundtrack Session|Written & Edited in Studio A", "STUDIO ONE", "#e5e5e5", "#b84a32", "#0f0f0f", "#f5f4f0", "#95938d", "Cormorant Garamond, Georgia, serif", "IBM Plex Mono, monospace", "film-grain", 16, "fade", 780],
  ["ds-outro-news-signoff", "News Broadcast Evening Sign-Off", "Outros", "full-screen", "video-outro", "16:9", "broadcast-overlay", "broadcast", "none", "SIGN-OFF", "DRIX NEWS 24 · NETWORK", "Stay Informed", "Top Headlines|Special Report|Full updates online 24/7", "DRIXNEWS.COM", "#d91e2a", "#f4f4f4", "#0c0f14", "#ffffff", "#a3aab4", "Oswald, Impact, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 520],
  ["ds-outro-church-bless", "Church Livestream Closing Card", "Outros", "church", "video-outro", "16:9", "editorial-light", "editorial", "none", "SEE YOU SUNDAY", "GRACE FELLOWSHIP", "Go in Peace", "Last Week's Sermon|Worship Replay|Prayer requests open online", "GRACECHURCH", "#2d4c3e", "#8f6b32", "#f5f2eb", "#191714", "#5c574d", "Cormorant Garamond, Georgia, serif", "Inter, sans-serif", "linen-paper", 12, "fade", 740],
  ["ds-outro-football-wrap", "Matchday Post-Game Outro", "Outros", "full-screen", "video-outro", "16:9", "dark-cinema", "sport", "none", "FULL TIME", "POST-MATCH COVERAGE", "Next Fixture", "Match Highlights|Tactical Breakdown|Follow live commentary", "PITCH DESK", "#16a34a", "#f4f4f4", "#0e1210", "#f8fafc", "#a3b5ab", "Archivo Black, Impact, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-up", 460],
  ["ds-outro-tech-next", "Tech Review Next-Watch End Card", "Outros", "full-screen", "video-outro", "16:9", "editorial-light", "minimal", "none", "MORE TESTS", "END OF REVIEW", "Watch Next", "Audio Test|Camera Shootout|Full specs linked below", "@BENCHLAB", "#1740b5", "#111318", "#f7f8fa", "#111318", "#59606c", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 500],
  ["ds-outro-agency-end", "Agency Reel Contact End Card", "Outros", "full-screen", "video-outro", "16:9", "editorial-light", "editorial", "none", "INQUIRIES", "BOOKINGS 2027", "Work With Us", "Case Study 01|Case Study 02|hello@monostudio.co", "MONO STUDIO", "#111111", "#b84a32", "#eeece6", "#111111", "#5a5853", "Syne, Inter, sans-serif", "IBM Plex Mono, monospace", "linen-paper", 10, "fade", 620],
  ["ds-outro-school-end", "Course Lesson Wrap-Up Screen", "Outros", "full-screen", "video-outro", "16:9", "editorial-light", "minimal", "none", "NEXT LESSON", "LESSON COMPLETE", "Continue Learning", "Lesson 05: EQ|Exercise Files|Download workbook below", "ACADEMY", "#1f3a52", "#c85a32", "#f6f4ef", "#16191d", "#5c646d", "Plus Jakarta Sans, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 520],
  ["ds-outro-music-end", "Music Session Credits Outro", "Outros", "full-screen", "video-outro", "16:9", "dark-cinema", "editorial", "none", "LISTEN FULL", "RECORDED LIVE IN STUDIO A", "More Sessions", "Session 06|Vinyl Drop|Stream on all platforms", "@PRESSINGCO", "#c25e33", "#e8e2d5", "#141110", "#f5efe6", "#a89d91", "EB Garamond, Georgia, serif", "IBM Plex Mono, monospace", "film-grain", 14, "fade", 680],
  ["ds-outro-vertical-916", "Vertical 9:16 Social Follow Outro", "Outros", "full-screen", "video-outro", "9:16", "dark-cinema", "minimal", "none", "FOLLOW FOR MORE", "END OF REEL", "See Part Two", "Previous Reel|Full Tutorial|Save & share this clip", "@DRIXSTUDIO", "#ed1c2b", "#f4f4f4", "#111111", "#f6f6f6", "#9a9a9e", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-up", 460],

  // ── 12 PRESENTATIONS (Apple Keynote / Pentagram / McKinsey 16:9 Slides) ──
  ["ds-deck-title-light", "Executive Keynote Title Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "editorial-light", "editorial", "none", "SLIDE 01", "ANNUAL STRATEGY DECK · 2027", "Building Durable Growth", "Operations, brand architecture & product priorities for the year ahead.", "DRIX EXECUTIVE", "#111111", "#b84a32", "#f6f4ef", "#121212", "#5d5a54", "Space Grotesk, Inter, sans-serif", "Inter, sans-serif", "none", 0, "fade", 480],
  ["ds-deck-title-dark", "Dark Studio Pitch Deck Cover", "Presentations", "full-screen", "presentation-slide", "16:9", "dark-cinema", "minimal", "none", "SLIDE 01", "INVESTOR PRESENTATION · 2027", "Series A Overview", "Market opportunity, product velocity & capital plan.", "BOARDROOM", "#ed1c2b", "#f4f4f4", "#111111", "#f5f5f3", "#9a9a98", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 480],
  ["ds-deck-metric-kpi", "Big Metric KPI Highlight Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "editorial-light", "broadcast", "none", "SLIDE 04", "ANNUAL PERFORMANCE SUMMARY", "+142% Revenue", "38% Gross Margin|4.2× Retention|18.4k Active Teams|99.95% Uptime", "FINANCE DECK", "#1740b5", "#111111", "#fafaf8", "#101215", "#5a606a", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-up", 460],
  ["ds-deck-two-col", "Two-Column Comparison Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "editorial-light", "editorial", "none", "SLIDE 06", "BEFORE VS AFTER WORKFLOW", "Operational Shift", "Legacy: 6 tools & manual exports|Unified: 1 desktop suite|Cut turnaround by 64%|Zero duplicated handoffs", "PRODUCT OPS", "#14261f", "#b84a32", "#f4f1ea", "#151412", "#5d5850", "Plus Jakarta Sans, Inter, sans-serif", "Inter, sans-serif", "none", 0, "fade", 480],
  ["ds-deck-agenda", "Deck Agenda & Contents Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "editorial-light", "minimal", "none", "SLIDE 02", "MEETING OUTLINE · 45 MIN", "Today's Agenda", "01 Executive Summary|02 Product Roadmap|03 Financial Model|04 Open Discussion", "BOARD DECK", "#b84a32", "#111111", "#f7f5f0", "#141414", "#5d5a54", "Playfair Display, Georgia, serif", "IBM Plex Mono, monospace", "none", 0, "fade", 480],
  ["ds-deck-chapter-red", "Bold Section Chapter Divider", "Presentations", "full-screen", "presentation-slide", "16:9", "dark-cinema", "sport", "none", "SECTION 02", "CHAPTER TRANSITION", "Product Strategy", "Priorities for desktop reliability, studio workflows & delivery.", "KEYNOTE", "#f4f4f4", "#111111", "#b8232c", "#ffffff", "#f2d2d4", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "slide-left", 420],
  ["ds-deck-chapter-sage", "Botanical Editorial Divider Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "editorial-light", "editorial", "none", "SECTION 03", "BRAND & DESIGN SYSTEM", "Visual Standards", "Typography rules, color restraint & print/digital guidelines.", "BRAND BOOK", "#2d4c3e", "#8f6b32", "#e8ebe4", "#151b18", "#4d5952", "Cormorant Garamond, Georgia, serif", "Inter, sans-serif", "linen-paper", 12, "fade", 560],
  ["ds-deck-roadmap", "Quarterly Product Roadmap Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "dark-cinema", "broadcast", "none", "SLIDE 09", "DELIVERY SCHEDULE · 2027", "Quarterly Roadmap", "Q1 Core Engine|Q2 Studio Sync|Q3 Mobile Companion|Q4 Enterprise Scale", "ENGINEERING", "#38bdf8", "#f4f4f4", "#12161e", "#f8fafc", "#97a3b6", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 480],
  ["ds-deck-quote", "Executive Pull-Quote Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "editorial-light", "editorial", "none", "SLIDE 07", "CUSTOMER PERSPECTIVE", "Clarity Scales Faster Than Complexity", "“Replacing four separate apps with one consistent workspace transformed our weekly broadcast turnaround.”", "CASE STUDY", "#111111", "#b84a32", "#f5f1e8", "#151412", "#59544c", "Playfair Display, Georgia, serif", "Inter, sans-serif", "linen-paper", 12, "fade", 560],
  ["ds-deck-market", "Market Sizing Summary Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "dark-cinema", "minimal", "none", "SLIDE 05", "ADDRESSABLE OPPORTUNITY", "$4.8B Core Market", "Creator Teams 42%|Agencies 28%|Broadcasters 19%|Schools 11%", "STRATEGY", "#16a34a", "#f4f4f4", "#111413", "#f8fafc", "#9bb0a4", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 480],
  ["ds-deck-case-study", "Client Case Study Summary", "Presentations", "full-screen", "presentation-slide", "16:9", "editorial-light", "minimal", "none", "SLIDE 11", "REAL WORLD OUTCOME", "50% Faster Delivery", "Challenge: Slow review loops|Approach: Live template suite|Result: Same-day turnaround|Next: Full rollout", "CLIENT DECK", "#1740b5", "#111111", "#f8f8f6", "#111317", "#5a6069", "Plus Jakarta Sans, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 480],
  ["ds-deck-closing", "Closing Q&A & Contact Slide", "Presentations", "full-screen", "presentation-slide", "16:9", "dark-cinema", "editorial", "none", "SLIDE 12", "END OF PRESENTATION", "Thank You. Questions?", "team@drixstudio.com|drixstudio.com|Johannesburg · London|Deck Version 2.4", "DRIX STUDIO", "#ed1c2b", "#f4f4f4", "#111111", "#f6f6f4", "#9c9c9a", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", "none", 0, "fade", 520]
];

export const DESIGN_SUITE_TEMPLATES: LiveGraphicTemplate[] = DESIGN_SUITE_SPECS.map(s => {
  const [
    id, name, category, variant, archetype, aspectRatio, mood, stylePreset, motionPreset,
    badgeText, eyebrow, title, subtitle, brandLabel,
    accent, accentSecondary, background, foreground, muted,
    fontFamily, bodyFontFamily, texture, textureOpacity, animation, durationMs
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
    textEffect: "none",
    surfaceTexture: texture,
    surfaceTextureOpacity: textureOpacity,
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: false,
    tickerText: "",
    titleScale: 100,
    titleY: 540,
    animation,
    animationDurationMs: durationMs
  };
});
