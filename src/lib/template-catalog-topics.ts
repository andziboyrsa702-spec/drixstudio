import type {
  LiveGraphicAnimation,
  LiveGraphicArchetype,
  LiveGraphicCategory,
  LiveGraphicMood,
  LiveGraphicPhotoFilter,
  LiveGraphicStylePreset,
  LiveGraphicTemplate,
  LiveGraphicVariant
} from "./live-graphic-template";
import type { DrixTextEffect, SurfaceTextureKind } from "./drix-fonts-textures";

/**
 * 46 distinct topic-specific templates covering Football, Church, School, News,
 * Business, Weather, Health, Music, Events & Social — each paired with ONE unique
 * real-world Wikimedia Commons photograph stored locally in /public/templates/photos/topic-*.jpg.
 */
type TopicSpec = [
  id: string,
  name: string,
  category: LiveGraphicCategory,
  variant: LiveGraphicVariant,
  archetype: LiveGraphicArchetype,
  mood: LiveGraphicMood,
  stylePreset: LiveGraphicStylePreset,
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
  photo: string,
  photoMode: "bg" | "feature",
  photoFilter: LiveGraphicPhotoFilter,
  textEffect: DrixTextEffect,
  texture: SurfaceTextureKind,
  textureOpacity: number,
  animation: LiveGraphicAnimation,
  durationMs: number,
  tickerText?: string
];

const T = (slug: string) => `/templates/photos/topic-${slug}.jpg`;

const TOPIC_SPECS: readonly TopicSpec[] = [
  // ── FOOTBALL (8 unique photos) ─────────────────────────────────────────
  ["tp-fb-corner-drama", "Corner Kick Set-Piece Analysis", "Football", "full-screen", "diagonal-split", "photo-poster", "sport", "MATCH ANALYSIS", "DEAD-BALL TACTICS", "NEAR-POST RUNS WIN GAMES", "Zone marking breakdown, delivery angles & xG conversion.", "TOUCHLINE DESK", "#16a34a", "#facc15", "#07100a", "#f8fafc", "#bbf7d0", "Archivo Black, Impact, sans-serif", "IBM Plex Mono, monospace", T("fb-corner"), "feature", "cinematic", "none", "film-grain", 18, "slide-left", 460],
  ["tp-fb-keeper-save", "Goalkeeper Clean-Sheet Feature", "Football", "full-screen", "movie-poster", "dark-cinema", "sport", "GOLDEN GLOVE", "SHOT-STOPPING REPORT", "REFLEXES UNDER PRESSURE", "Late stoppage-time denial that secured three points.", "KEEPER LAB", "#0ea5e9", "#f8fafc", "#060b10", "#ffffff", "#bae6fd", "Oswald, Impact, sans-serif", "Inter, sans-serif", T("fb-goalkeeper"), "bg", "cinematic", "lift", "vignette-heavy", 24, "zoom", 500],
  ["tp-fb-penalty-spot", "Penalty Shootout Tension Card", "Football", "full-screen", "swiss-poster", "dark-cinema", "sport", "12 YARDS OUT", "KNOCKOUT DRAMA", "PENALTY DECISION LIVE", "Spot-kick conversion rates & composure stats from the season.", "PITCH REPORT", "#ed1c2b", "#f4f4f4", "#08080a", "#ffffff", "#d4d4d8", "Bebas Neue, Impact, sans-serif", "IBM Plex Mono, monospace", T("fb-penalty"), "feature", "moody", "none", "halftone-dots", 16, "slide-up", 460],
  ["tp-fb-kickoff-slate", "League Matchday Kick-Off Slate", "Football", "scoreboard", "sports-versus", "dark-cinema", "sport", "KICK-OFF", "WEEKEND FIXTURE LIST", "FIRST WHISTLE LIVE", "Team sheets confirmed · Referee assignments & pitch report.", "FOOTBALL LIVE", "#22c55e", "#f59e0b", "#070f0a", "#ffffff", "#d1fae5", "Russo One, Impact, sans-serif", "IBM Plex Mono, monospace", T("fb-kickoff"), "bg", "cinematic", "none", "film-grain", 20, "fade", 520],
  ["tp-fb-azteca-final", "Estadio Azteca Championship Night", "Football", "full-screen", "magazine-cover", "photo-poster", "editorial", "CLASSIC VENUE", "MEXICO CITY · 87,523 CAP.", "CATHEDRAL OF FINALS", "Historic World Cup venue profiling iconic knockout moments.", "WORLD FOOTBALL", "#16a34a", "#facc15", "#090a08", "#fffbeb", "#d6d3c4", "Cinzel, Georgia, serif", "Montserrat, sans-serif", T("fb-trophy"), "bg", "warm", "gold-foil", "film-grain", 22, "fade", 640],
  ["tp-fb-olimpico-rome", "Stadio Olimpico Derby Preview", "Football", "full-screen", "split-editorial", "dark-cinema", "editorial", "DERBY DAY", "ROMA · SERIE A NIGHT", "City Divided on Matchday", "Form guide, tactical battles & midfield press comparisons.", "CALCIO DESK", "#eab308", "#dc2626", "#0b0909", "#f8fafc", "#d6c8b8", "Playfair Display, Georgia, serif", "Inter, sans-serif", T("fb-training"), "feature", "cinematic", "none", "linen-paper", 16, "fade", 600],
  ["tp-fb-parc-paris", "Parc des Princes European Night", "Football", "full-screen", "circle-spotlight", "dark-cinema", "sport", "PARIS NIGHT", "PARC DES PRINCES · 21:00", "Champions League Preview", "Full tactical briefing ahead of knockout leg in Paris.", "EURO FOOTBALL", "#2563eb", "#ed1c2b", "#060911", "#ffffff", "#bfdbfe", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("fb-parc"), "feature", "vivid", "none", "dot-matrix", 18, "zoom", 480],
  ["tp-fb-dortmund-wall", "Signal Iduna Park Yellow Wall", "Football", "full-screen", "duotone-bold", "photo-poster", "sport", "DORTMUND", "81,365 FANS ROARING", "WALL OF NOISE", "Atmosphere documentary inside Europe's steepest standing terrace.", "TERRACE FILM", "#facc15", "#111111", "#090908", "#ffffff", "#fde047", "Anton, Impact, sans-serif", "Montserrat, sans-serif", T("fb-signal"), "bg", "vivid", "shadow", "halftone-dots", 16, "slide-up", 460],

  // ── CHURCH & FAITH (7 unique photos) ───────────────────────────────────
  ["tp-ch-notre-dame", "Notre-Dame Restoration Sunday", "Church", "church", "worship-cinematic", "dark-cinema", "editorial", "SANCTUARY", "CATHEDRAL SERVICE", "Renewal & Hope", "Choir vespers, reflection & global prayer gathering.", "FAITH DESK", "#d4af37", "#f5f5f4", "#090807", "#fef9ee", "#d6c9b2", "Cormorant Garamond, Georgia, serif", "Inter, sans-serif", T("ch-cathedral"), "bg", "moody", "gold-foil", "film-grain", 24, "fade", 780],
  ["tp-ch-stained-glass", "Stained Glass Scripture Reflection", "Church", "church", "arch-poster", "photo-poster", "editorial", "SUNDAY WORD", "MORNING LITURGY", "Light in the Darkness", "John 1:5 · Guided reflection & responsive prayer reading.", "SANCTUARY PRESS", "#f59e0b", "#38bdf8", "#0a0808", "#fffbeb", "#fde68a", "Cinzel, Georgia, serif", "Lora, Georgia, serif", T("ch-stained"), "feature", "vivid", "none", "sun-flare", 22, "fade", 720],
  ["tp-ch-pipe-organ", "Pipe Organ Evening Recital", "Church", "church", "minimal-border-card", "dark-cinema", "editorial", "EVENSONG", "FRIDAY · 19:00", "Sacred Music Concert", "Bach chorales & choral hymns performed on historic pipe organ.", "PARISH MUSIC", "#eab308", "#f4f4f4", "#090807", "#fefce8", "#cfc3ad", "Playfair Display, Georgia, serif", "Montserrat, sans-serif", T("ch-organ"), "bg", "moody", "gold-foil", "linen-paper", 18, "fade", 740],
  ["tp-ch-gospel-choir", "Gospel Choir Praise Night", "Church", "church", "split-editorial", "photo-poster", "editorial", "WORSHIP NIGHT", "CHOIR & ENSEMBLE LIVE", "Voices Lifted Together", "An evening of contemporary gospel, hymns & community praise.", "GRACE CHAPEL", "#d97706", "#ffffff", "#0b0908", "#fffaf5", "#e2d4c2", "Fraunces, Georgia, serif", "Inter, sans-serif", T("ch-choir"), "feature", "warm", "none", "film-grain", 22, "fade", 680],
  ["tp-ch-westminster", "Westminster Abbey Choral Invite", "Church", "church", "editorial-magazine", "dark-cinema", "editorial", "INVITATION", "ABBEY CONVOCATION", "Service of Remembrance", "Doors open 30 minutes early · Livestream feed available.", "ABBEY DESK", "#d4af37", "#cbd5e1", "#08080a", "#faf8f4", "#c9c0af", "EB Garamond, Georgia, serif", "Montserrat, sans-serif", T("ch-westminster"), "bg", "moody", "none", "vignette-heavy", 26, "fade", 760],
  ["tp-ch-candle-vigil", "Candlelight Prayer Vigil Card", "Church", "church", "story-spotlight", "dark-cinema", "editorial", "PRAYER VIGIL", "WEDNESDAY · 20:00", "Stand Together in Prayer", "Community candlelight gathering for peace & healing.", "HOPE FELLOWSHIP", "#f59e0b", "#fef3c7", "#080706", "#fffbeb", "#e7d5bc", "Cormorant Garamond, Georgia, serif", "Inter, sans-serif", T("ch-candles"), "bg", "warm", "none", "film-grain", 28, "fade", 800],
  ["tp-ch-scripture-study", "Open Scripture Bible Study Card", "Church", "church", "social-quote", "editorial-light", "editorial", "BIBLE STUDY", "MIDWEEK CHAPTER", "Thy word is a lamp unto my feet and a light unto my path.", "Psalm 119:105 · Fellowship Room B", "SANCTUARY STUDY", "#9b6d38", "#3f3a34", "#f5efe6", "#1d1915", "#60564b", "Libre Baskerville, Georgia, serif", "Inter, sans-serif", T("ch-bible"), "feature", "warm", "none", "linen-paper", 26, "fade", 700],

  // ── SCHOOL & EDUCATION (5 unique photos) ───────────────────────────────
  ["tp-sc-library-guide", "University Library Orientation", "School", "full-screen", "split-editorial", "editorial-light", "editorial", "CAMPUS GUIDE", "ACADEMIC YEAR 2027", "Research Starts Here", "Quiet study wings, digital archives & thesis support hours.", "CAMPUS MEDIA", "#1e3a5f", "#c9a227", "#f4f1ea", "#141820", "#4f5866", "Playfair Display, Georgia, serif", "Inter, sans-serif", T("sc-library"), "feature", "warm", "none", "linen-paper", 20, "fade", 640],
  ["tp-sc-lecture-hall", "University Lecture Series Slate", "School", "full-screen", "glass-bento", "dark-cinema", "minimal", "LECTURE 04", "HALL A · 10:00 AM", "Modern Macroeconomics", "Open seminar covering fiscal policy, trade & labour markets.", "SCHOLAR TV", "#2563eb", "#38bdf8", "#070b12", "#f8fafc", "#bfdbfe", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("sc-lecture"), "feature", "cinematic", "none", "dot-matrix", 16, "slide-up", 500],
  ["tp-sc-math-board", "Mathematics Lesson Title Card", "School", "full-screen", "swiss-poster", "dark-cinema", "minimal", "CALCULUS I", "MODULE 03 · STEM", "INTEGRALS & LIMITS", "Step-by-step worked examples for exam revision sessions.", "DRIX ACADEMY", "#10b981", "#f8fafc", "#08100d", "#ecfdf5", "#a7f3d0", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("sc-chalkboard"), "feature", "editorial-bw", "none", "diagonal-grid", 14, "slide-left", 480],
  ["tp-sc-classroom-open", "School Open Day Welcome Banner", "School", "full-screen", "polaroid-collage", "editorial-light", "editorial", "OPEN DAY", "PARENTS & STUDENTS", "Discover Our Classrooms", "Guided campus tours, faculty Q&A & scholarship briefings.", "ST. ANDREW HIGH", "#2d5a47", "#d97706", "#f3f1eb", "#18221d", "#4f5f57", "Fraunces, Georgia, serif", "Inter, sans-serif", T("sc-classroom"), "feature", "warm", "none", "linen-paper", 24, "fade", 660],
  ["tp-sc-reading-stacks", "Book Club & Literature Reading", "School", "full-screen", "arch-poster", "dark-cinema", "editorial", "BOOK CLUB", "AUTUMN READING LIST", "Essays That Shaped History", "Weekly faculty & student roundtable in Main Reading Room.", "LIBRARY PRESS", "#c4944d", "#e5e5e5", "#0b0a09", "#faf8f4", "#c9c1b4", "Cormorant Garamond, Georgia, serif", "Lora, Georgia, serif", T("cl-books"), "feature", "warm", "none", "film-grain", 24, "fade", 720],

  // ── NEWS & PARLIAMENTARY JOURNALISM (5 unique photos) ──────────────────
  ["tp-nw-press-briefing", "Press Briefing Breaking Coverage", "News", "lower-third", "broadcast-desk", "broadcast-overlay", "broadcast", "BREAKING", "PRESS BRIEFING ROOM · LIVE", "Official Policy Statement Underway", "Live Q&A with correspondents · Full transcript follows", "DRIX NEWS 24", "#ed1c2b", "#f4f4f4", "#090b0f", "#ffffff", "#d4d4d8", "Oswald, Impact, sans-serif", "IBM Plex Mono, monospace", T("nw-briefing"), "bg", "cinematic", "none", "none", 0, "slide-left", 460, "LIVE PRESS BRIEFING · FULL POLICY TEXT ONLINE · CORRESPONDENTS STANDING BY"],
  ["tp-nw-uk-parliament", "Parliamentary Debate Desk Report", "News", "full-screen", "split-editorial", "dark-cinema", "editorial", "WESTMINSTER", "PARLIAMENTARY REPORT", "Evening Commons Vote", "Cross-party debate on national infrastructure & fiscal plan.", "CAPITOL WIRE", "#dc2626", "#cbd5e1", "#080b10", "#f8fafc", "#cbd5e1", "Bodoni Moda, Georgia, serif", "Inter, sans-serif", T("nw-parliament"), "feature", "cinematic", "none", "film-grain", 18, "fade", 620],
  ["tp-nw-stock-exchange", "Markets Closing Bell Analysis", "News", "full-screen", "glass-bento", "dark-cinema", "editorial", "MARKETS LIVE", "CLOSING BELL BRIEFING", "Equities Rally Into Close", "Banking, energy & semiconductor movers tracked live.", "FINANCIAL DESK", "#10b981", "#2563eb", "#070b10", "#f8fafc", "#a7f3d0", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("nw-stock"), "feature", "cinematic", "none", "dot-matrix", 14, "slide-up", 480],
  ["tp-nw-election-polls", "Election Polling Station Report", "News", "full-screen", "swiss-poster", "dark-cinema", "broadcast", "ELECTION DAY", "NATIONAL BALLOT WATCH", "POLLS OPEN NATIONWIDE", "Verified turnout figures, observer notes & live precinct counts.", "ELECTION DESK", "#ed1c2b", "#2563eb", "#07090e", "#ffffff", "#cbd5e1", "Bebas Neue, Impact, sans-serif", "IBM Plex Mono, monospace", T("nw-ballot"), "feature", "editorial-bw", "none", "diagonal-grid", 14, "zoom", 500, "ELECTION DESK: VERIFIED PRECINCT UPDATES ONLY · LIVE RESULTS AFTER POLLS CLOSE"],
  ["tp-nw-capetown-parl", "Cape Town Parliament Bureau", "News", "lower-third", "broadcast-desk", "broadcast-overlay", "minimal", "BUREAU LIVE", "PARLIAMENT · CAPE TOWN", "Budget Speech Coverage", "Zandi Ndlovu · Chief Parliamentary Correspondent", "DRIX AFRICA", "#ed1c2b", "#f4f4f4", "#090a0d", "#ffffff", "#d4d4d8", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("nw-capetown-parl"), "bg", "cinematic", "none", "none", 0, "slide-left", 440],

  // ── BUSINESS, ENERGY & INFRASTRUCTURE (7 unique photos) ────────────────
  ["tp-bz-container-port", "Global Supply Chain Trade Brief", "Business", "full-screen", "diagonal-split", "dark-cinema", "editorial", "TRADE REPORT", "MARITIME LOGISTICS", "PORT VOLUMES REBOUND", "Freight indices, shipping lead times & regional port updates.", "TRADE BRIEF", "#0ea5e9", "#f8fafc", "#070b10", "#f8fafc", "#bae6fd", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("bz-port"), "feature", "cinematic", "none", "diagonal-grid", 16, "slide-left", 480],
  ["tp-bz-wind-energy", "Offshore Wind Transition Card", "Business", "full-screen", "minimal-border-card", "dark-cinema", "minimal", "CLEAN ENERGY", "GRID TRANSITION 2027", "Scaling Offshore Capacity", "New turbine arrays adding 4.2 GW clean baseload output.", "ENERGY DESK", "#10b981", "#38bdf8", "#060e0c", "#ecfdf5", "#a7f3d0", "Plus Jakarta Sans, Inter, sans-serif", "IBM Plex Mono, monospace", T("bz-wind"), "bg", "cinematic", "none", "dot-matrix", 14, "fade", 620],
  ["tp-bz-solar-array", "Utility Solar Expansion Report", "Business", "full-screen", "swiss-poster", "editorial-light", "editorial", "SOLAR INDEX", "INFRASTRUCTURE BRIEF", "RECORD UTILITY CAPACITY", "Grid-scale storage pairs lowering peak tariff costs.", "POWER REPORT", "#d97706", "#1e293b", "#f4f2ec", "#14181e", "#4b5563", "Oswald, Impact, sans-serif", "IBM Plex Mono, monospace", T("bz-solar"), "feature", "vivid", "none", "linen-paper", 16, "slide-up", 500],
  ["tp-bz-airbus-a350", "Aviation Route Launch Card", "Business", "full-screen", "movie-poster", "dark-cinema", "editorial", "NEW ROUTE", "INTERNATIONAL AVIATION", "NON-STOP LONG HAUL", "Fleet modernization, fuel efficiency & schedule rollout.", "AERO DESK", "#2563eb", "#e2e8f0", "#06090f", "#f8fafc", "#bfdbfe", "Montserrat, Inter, sans-serif", "IBM Plex Mono, monospace", T("bz-plane"), "bg", "cinematic", "none", "vignette-heavy", 20, "fade", 640],
  ["tp-bz-canary-wharf", "Corporate Quarterly Earnings Deck", "Business", "full-screen", "glass-bento", "dark-cinema", "minimal", "Q4 EARNINGS", "FINANCIAL DISTRICT", "Annual Investor Briefing", "Revenue growth, operating margins & 2027 capital guidance.", "BOARDROOM TV", "#38bdf8", "#f4f4f4", "#07090e", "#f8fafc", "#cbd5e1", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("bz-office"), "feature", "moody", "none", "dot-matrix", 16, "slide-up", 480],
  ["tp-bz-golden-gate", "Urban Infrastructure Keynote", "Business", "full-screen", "arch-poster", "photo-poster", "editorial", "KEYNOTE", "CIVIL ENGINEERING", "Built for Generations", "Seismic retrofits, transit links & coastal resilience.", "CIVIC FORUM", "#dc2626", "#f5f5f4", "#0b0908", "#fffaf5", "#e2cfc5", "DM Serif Display, Georgia, serif", "Inter, sans-serif", T("bz-bridge"), "feature", "warm", "none", "film-grain", 20, "fade", 680],
  ["tp-bz-data-center", "Cloud Infrastructure Brief", "Business", "full-screen", "circle-spotlight", "dark-cinema", "minimal", "CLOUD OPS", "TIER-4 ARCHITECTURE", "Zero-Downtime Backbone", "Redundant cooling, low-latency fibre & regional failover.", "INFRA LAB", "#06b6d4", "#f4f4f4", "#05090d", "#ecfeff", "#a5f3fc", "Space Grotesk, Inter, sans-serif", "IBM Plex Mono, monospace", T("bz-data"), "feature", "cinematic", "none", "scanlines", 14, "fade", 560],

  // ── WEATHER & ATMOSPHERE (6 unique photos) ─────────────────────────────
  ["tp-wx-lightning", "Severe Thunderstorm Alert Card", "Weather", "lower-third", "broadcast-desk", "broadcast-overlay", "broadcast", "WEATHER ALERT", "MET OFFICE WARNING", "Severe Lightning Cell Moving East", "Expect heavy gusts & localized flash flooding until 22:00", "WEATHER 24", "#f59e0b", "#ed1c2b", "#08090c", "#ffffff", "#fde68a", "Oswald, Impact, sans-serif", "IBM Plex Mono, monospace", T("wx-lightning"), "bg", "moody", "none", "none", 0, "slide-left", 420, "WARNING: SEVERE THUNDERSTORM CELL TRACKING 42 KM/H EAST · AVOID LOW-LYING ROADS"],
  ["tp-wx-aurora", "Northern Lights Forecast Slate", "Weather", "full-screen", "story-spotlight", "dark-cinema", "editorial", "KP 7 STORM", "SPACE WEATHER OUTLOOK", "Aurora Visible Tonight", "Clear skies across northern latitudes between 23:00–03:00.", "SKY FORECAST", "#10b981", "#38bdf8", "#04080b", "#ecfdf5", "#a7f3d0", "Cormorant Garamond, Georgia, serif", "IBM Plex Mono, monospace", T("wx-aurora"), "bg", "vivid", "none", "film-grain", 18, "fade", 720],
  ["tp-wx-rainbow", "Weekend Sunshine Outlook Card", "Weather", "full-screen", "minimal-border-card", "photo-poster", "editorial", "OUTLOOK", "FIVE-DAY FORECAST", "Clearing Skies Ahead", "Passing afternoon showers giving way to mild bright mornings.", "LOCAL WEATHER", "#0ea5e9", "#facc15", "#070e14", "#f0f9ff", "#bae6fd", "Fraunces, Georgia, serif", "Inter, sans-serif", T("wx-rainbow"), "bg", "vivid", "none", "linen-paper", 16, "fade", 640],
  ["tp-wx-lighthouse", "Coastal Gale Warning Poster", "Weather", "full-screen", "split-editorial", "dark-cinema", "editorial", "COASTAL WATCH", "MARINE FORECAST", "Gale Force Swells Offshore", "Harbour advisories active · High wave crests through dawn.", "MARINE DESK", "#38bdf8", "#f4f4f4", "#070b10", "#f0f9ff", "#bae6fd", "Playfair Display, Georgia, serif", "IBM Plex Mono, monospace", T("wx-lighthouse"), "feature", "moody", "none", "film-grain", 22, "fade", 680],
  ["tp-wx-supercell", "Storm Chaser Radar Feature", "Weather", "full-screen", "film-strip", "dark-cinema", "editorial", "FIELD REPORT", "ATMOSPHERIC SCIENCE", "INSIDE THE SUPERCELL", "Barometric pressure drops captured on 4K time-lapse rig.", "STORM LAB", "#f97316", "#f4f4f4", "#08080a", "#fff7ed", "#fed7aa", "Bebas Neue, Impact, sans-serif", "IBM Plex Mono, monospace", T("wx-supercell"), "bg", "cinematic", "none", "film-grain", 28, "zoom", 560],
  ["tp-wx-mont-blanc", "Alpine Snow & Ski Report", "Weather", "full-screen", "ribbon-banner", "dark-cinema", "sport", "SNOW REPORT", "MONT BLANC · 3,842M", "Fresh 45 cm Powder", "Visibility excellent above treeline · Avalanche level 2.", "ALPINE DESK", "#38bdf8", "#1e3a8a", "#070b12", "#ffffff", "#bae6fd", "Montserrat, Inter, sans-serif", "IBM Plex Mono, monospace", T("wx-snow"), "bg", "cinematic", "none", "none", 0, "fade", 580],

  // ── HEALTH & WELLNESS (4 unique photos) ────────────────────────────────
  ["tp-hl-surgical-brief", "Medical Breakthrough Briefing", "Health", "full-screen", "split-editorial", "dark-cinema", "minimal", "HEALTH DESK", "CLINICAL INNOVATION", "Precision Surgical Care", "Minimally invasive procedures cutting patient recovery times.", "MEDICAL NEWS", "#10b981", "#e2e8f0", "#070d0c", "#ecfdf5", "#a7f3d0", "Space Grotesk, Inter, sans-serif", "Inter, sans-serif", T("hl-hospital"), "feature", "cinematic", "none", "dot-matrix", 14, "fade", 600],
  ["tp-hl-microscope", "Laboratory Research Spotlight", "Health", "full-screen", "circle-spotlight", "dark-cinema", "editorial", "RESEARCH", "CLINICAL STUDY 2026", "Advances in Diagnostics", "Peer-reviewed microscopy findings published this morning.", "SCIENCE BRIEF", "#06b6d4", "#f4f4f4", "#050b0e", "#ecfeff", "#a5f3fc", "Plus Jakarta Sans, Inter, sans-serif", "IBM Plex Mono, monospace", T("hl-microscope"), "feature", "cinematic", "none", "dot-matrix", 16, "fade", 620],
  ["tp-hl-biotech-lab", "Biotech Innovation Feature", "Health", "full-screen", "glass-bento", "editorial-light", "minimal", "BIOTECH", "GLOBAL HEALTH FORUM", "Next-Gen Therapeutics", "Inside clean-room trials advancing targeted medicine.", "BIO REPORT", "#0f766e", "#1e293b", "#f1f5f4", "#0f172a", "#475569", "Space Grotesk, Inter, sans-serif", "Inter, sans-serif", T("hl-dna"), "feature", "none", "none", "linen-paper", 16, "slide-up", 500],
  ["tp-hl-wellness-yoga", "Sunrise Wellness Session Card", "Health", "full-screen", "arch-poster", "editorial-light", "editorial", "WELLNESS", "SATURDAY · 07:00", "Morning Mobility Flow", "Open-air breathwork & restorative stretching by the park.", "BALANCE STUDIO", "#6e7c68", "#c4623e", "#f5f0e7", "#1e1c18", "#5f5b52", "Cormorant Garamond, Georgia, serif", "Inter, sans-serif", T("hl-yoga"), "feature", "warm", "none", "linen-paper", 24, "fade", 720],

  // ── MUSIC, CULTURE & NIGHT MARKETS (4 unique photos) ───────────────────
  ["tp-ms-grand-piano", "Solo Piano Evening Recital", "Music", "full-screen", "arch-poster", "dark-cinema", "editorial", "RECITAL", "CONCERT HALL · 20:00", "Nocturnes on Grand Piano", "Intimate candlelit programme featuring Chopin & Debussy.", "PIANO SOCIETY", "#d4af37", "#f5f5f4", "#08080a", "#fef9ee", "#c9bfa8", "Playfair Display, Georgia, serif", "Lora, Georgia, serif", T("ms-piano"), "feature", "editorial-bw", "gold-foil", "film-grain", 24, "fade", 740],
  ["tp-cl-art-museum", "Museum Exhibition Opening Night", "Events", "full-screen", "minimal-border-card", "dark-cinema", "editorial", "EXHIBITION", "MAIN GALLERY WING", "Autumn Sculpture Survey", "Members preview Thursday · Audio guide included with entry.", "MUSEUM DESK", "#e5e5e5", "#d4af37", "#0a0a0c", "#f8fafc", "#cbd5e1", "Bodoni Moda, Georgia, serif", "Inter, sans-serif", T("cl-museum"), "bg", "moody", "none", "film-grain", 22, "fade", 720],
  ["tp-cl-opera-house", "Historic Opera Gala Premiere", "Events", "full-screen", "magazine-cover", "dark-cinema", "editorial", "PREMIERE", "LA SCALA SEASON", "An Evening at the Opera", "Full orchestral overture, dress circle gala & broadcast stream.", "OPERA HOUSE", "#d4af37", "#9f1239", "#0a0607", "#fef9ee", "#d4c3b8", "Cinzel, Georgia, serif", "Montserrat, sans-serif", T("cl-theatre"), "bg", "warm", "gold-foil", "vignette-heavy", 24, "fade", 780],
  ["tp-cl-night-market", "Night Lantern Food Market Reel", "Social", "full-screen", "duotone-bold", "photo-poster", "sport", "STREET FOOD", "WEEKEND NIGHT MARKET", "FLAVOURS AFTER DARK", "Handmade noodles, charcoal skewers & glowing lantern alleys.", "CITY GUIDE", "#f97316", "#facc15", "#0c0704", "#fffbeb", "#fde68a", "Anton, Impact, sans-serif", "Inter, sans-serif", T("cl-market"), "bg", "vivid", "none", "film-grain", 20, "slide-up", 480]
];

export const EXTRA_TOPIC_TEMPLATES: LiveGraphicTemplate[] = TOPIC_SPECS.map(s => {
  const [
    id, name, category, variant, archetype, mood, stylePreset,
    badgeText, eyebrow, title, subtitle, brandLabel,
    accent, accentSecondary, background, foreground, muted,
    fontFamily, bodyFontFamily, photo, photoMode, photoFilter,
    textEffect, texture, textureOpacity, animation, durationMs, tickerText
  ] = s;
  return {
    schemaVersion: 1,
    id,
    name,
    category,
    variant,
    archetype,
    mood,
    stylePreset,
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
    ...(photoMode === "bg"
      ? { backgroundImageDataUrl: photo, backgroundScrimOpacity: mood === "broadcast-overlay" ? 68 : 42 }
      : { featureImageDataUrl: photo }),
    photoFilter,
    textEffect,
    surfaceTexture: texture,
    surfaceTextureOpacity: textureOpacity,
    showLogo: true,
    showEyebrow: true,
    showSubtitle: true,
    showTicker: Boolean(tickerText),
    tickerText: tickerText ?? "",
    titleScale: 100,
    titleY: variant === "lower-third" ? 760 : 540,
    animation,
    animationDurationMs: durationMs
  };
});
