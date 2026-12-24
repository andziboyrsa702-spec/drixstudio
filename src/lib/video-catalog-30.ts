import type { VideoTemplateItem } from "./video-motion-audio-engine";

const P = (file: string) => `/templates/photos/${file}`;

/**
 * 30 Distinct Studio-Engineered Video Intros & Outros (10–20 seconds each!)
 *   • Multi-shot photo sequences (`photoSources`: 3–4 real Wikimedia plates per video)
 *   • Real recorded CC BY 4.0 studio MP3 soundtracks (South African percussion & choir,
 *     African marimba, Afro/Tropical House, Newsroom Orchestra, Live Jazz, Funk Horns,
 *     YouTube Guitar, Deep House, Chill Outro) + custom audio/commentary upload support!
 *   • Football broadcast graphics with live scoreboard ribbon & commentator lower-thirds!
 */
export const VIDEO_CATALOG_30: VideoTemplateItem[] = [
  // ── 15 DISTINCT VIDEO INTROS (10s – 15s) ───────────────────────────────
  {
    id: "vid-in-01-cinema", name: "Anamorphic 3-Shot Film Intro", kind: "intro", topic: "Film", durationSec: 15,
    choreography: "shutter-slate", soundtrack: "sa-anglo-zulu",
    eyebrow: "AN ORIGINAL PRODUCTION", title: "NORTHERN LIGHTS", subtitle: "Directed by Thabo Nkosi · 35mm Anamorphic", brand: "STUDIO ONE",
    background: "#0e0e10", foreground: "#f4f1ea", muted: "#a6a29a", accent: "#b5382a", fontFamily: "'Playfair Display', Georgia, serif",
    photoSrc: P("topic-wx-aurora.jpg"),
    photoSources: [P("topic-wx-aurora.jpg"), P("real-swiss-alps.jpg"), P("real-earth-orbit.jpg")],
    beats: ["Shot on Location · 24fps", "Original Score · Studio A", "Cinema Release · 2027"]
  },
  {
    id: "vid-in-02-news", name: "Evening Newsroom Live Studio", kind: "intro", topic: "News", durationSec: 12,
    choreography: "broadcast-sting", soundtrack: "news-broadcast-real",
    eyebrow: "19:00 NATIONAL DESK", title: "EVENING REPORT", subtitle: "Verified headlines & live bureau coverage", brand: "DRIX 24",
    background: "#0d1117", foreground: "#f5f7fa", muted: "#a7b1be", accent: "#c91522", fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    photoSrc: P("topic-nw-briefing.jpg"),
    photoSources: [P("topic-nw-briefing.jpg"), P("topic-nw-parliament.jpg"), P("topic-nw-capetown-parl.jpg")],
    beats: ["Live Bureau Reports from Six Cities", "Markets, Policy & Weather Outlook", "Anchored Tonight at 19:00 CAT"]
  },
  {
    id: "vid-in-03-vlog", name: "Cape Town Polaroid Vlog Opener", kind: "intro", topic: "Vlog", durationSec: 14,
    choreography: "swiss-wipe", soundtrack: "afro-house-paradise",
    eyebrow: "WEEKEND DIARY · EP 14", title: "Cape Town Mornings", subtitle: "Espresso, coastal walks & film cameras", brand: "KAI FILMS",
    background: "#f4f1ea", foreground: "#171512", muted: "#5f594e", accent: "#8c4a2f", fontFamily: "'Space Grotesk', Inter, sans-serif",
    photoSrc: P("real-espresso-latte.jpg"),
    photoSources: [P("real-espresso-latte.jpg"), P("real-cape-town-mountain.jpg"), P("real-ocean-wave.jpg")],
    beats: ["06:30 · Sea Point Promenade", "First Espresso & Contact Sheets", "New Vlogs Every Sunday"]
  },
  {
    id: "vid-in-04-sa-street", name: "SA Street Culture 4-Cut Montage", kind: "intro", topic: "Culture", durationSec: 13,
    choreography: "kinetic-stack", soundtrack: "sa-kumasi-groove",
    eyebrow: "JOHANNESBURG · 2027", title: "Sound Of The City", subtitle: "Music, architecture & street stories", brand: "MZANSI CUT",
    background: "#101012", foreground: "#f7f7f5", muted: "#a0a0a6", accent: "#c91522", fontFamily: "'Bebas Neue', Oswald, sans-serif",
    photoSrc: P("real-johannesburg-skyline.jpg"),
    photoSources: [P("real-johannesburg-skyline.jpg"), P("real-fnb-stadium.jpg"), P("real-people-dj.jpg"), P("real-lagos-skyline.jpg")],
    beats: ["Part I · Johannesburg Sound", "Part II · Live Culture", "Part III · New Voices"]
  },
  {
    id: "vid-in-05-podcast", name: "Podcast Studio VU Opener", kind: "intro", topic: "Podcast", durationSec: 15,
    choreography: "stripe-pulse", soundtrack: "jazz-bossa-real",
    eyebrow: "SEASON 03 · EPISODE 18", title: "The Creator Table", subtitle: "Unscripted studio conversations every Friday", brand: "TABLE TALK",
    background: "#141210", foreground: "#f6f2ea", muted: "#a79f93", accent: "#c47d4b", fontFamily: "'Playfair Display', Georgia, serif",
    photoSrc: P("real-broadcast-mic.jpg"),
    photoSources: [P("real-broadcast-mic.jpg"), P("podcast-studio.jpg"), P("real-recording-console.jpg")],
    beats: ["Recorded Live in Studio A", "Audio · YouTube · Apple Podcasts", "Hosted by Nandi & David"]
  },
  {
    id: "vid-in-06-football", name: "SA Football Matchday Broadcast", kind: "intro", topic: "Football", durationSec: 14,
    choreography: "split-curtain", soundtrack: "sa-anglo-zulu",
    eyebrow: "MATCHDAY 14 · FNB STADIUM", title: "FRIDAY FOOTBALL", subtitle: "Line-ups, tactics & live stadium coverage", brand: "PITCH TV",
    background: "#0c1510", foreground: "#f4f7f5", muted: "#a4b6ac", accent: "#1f6f43", fontFamily: "'Bebas Neue', Oswald, sans-serif",
    photoSrc: P("real-fnb-stadium.jpg"),
    photoSources: [P("real-fnb-stadium.jpg"), P("topic-fb-kickoff.jpg"), P("topic-fb-penalty.jpg")],
    scoreboard: "LIVE  ·  FNB STADIUM  00:00",
    commentatorLine: "Welcome to Soccer City — 90,000 fans packed in for tonight's clash!",
    beats: ["Pre-Match Tactical Board", "Live Touchline Commentary", "Full-Time Reaction & Ratings"]
  },
  {
    id: "vid-in-07-church", name: "Sunday Sanctuary Worship Opener", kind: "intro", topic: "Church", durationSec: 14,
    choreography: "editorial-iris", soundtrack: "marimba-whimsy",
    eyebrow: "SUNDAY GATHERING · 09:00", title: "Grace & Peace", subtitle: "Welcome to this morning's worship service", brand: "GRACE CHURCH",
    background: "#f4f0e6", foreground: "#1b1814", muted: "#625c51", accent: "#284b3e", fontFamily: "'Cormorant Garamond', Georgia, serif",
    photoSrc: P("worship-sanctuary.jpg"),
    photoSources: [P("worship-sanctuary.jpg"), P("topic-ch-choir.jpg"), P("topic-ch-stained.jpg")],
    beats: ["Service Times · 09:00 & 11:00", "Scripture Series · Psalm 23", "Kids Check-In Open in Lobby"]
  },
  {
    id: "vid-in-08-keynote", name: "Minimal 3-Act Keynote Opener", kind: "intro", topic: "Business", durationSec: 13,
    choreography: "minimal-cut", soundtrack: "vlog-inspired-real",
    eyebrow: "ANNUAL KEYNOTE · 2027", title: "Built to Last.", subtitle: "Product roadmap & live studio demos", brand: "APEX LABS",
    background: "#fbfaf7", foreground: "#121212", muted: "#5a5955", accent: "#121212", fontFamily: "'Space Grotesk', Inter, sans-serif",
    photoSrc: P("real-louvre-pyramid.jpg"),
    photoSources: [P("real-louvre-pyramid.jpg"), P("real-guggenheim-bilbao.jpg"), P("topic-bz-office.jpg")],
    beats: ["Four New Production Tools", "Live Unedited Stage Demos", "Available Today Across Desktop"]
  },
  {
    id: "vid-in-09-acoustic", name: "Live Studio Session Film Opener", kind: "intro", topic: "Music", durationSec: 15,
    choreography: "shutter-slate", soundtrack: "jazz-bossa-real",
    eyebrow: "STUDIO A · ONE TAKE", title: "Quiet Hours", subtitle: "Live acoustic session recorded to stereo tape", brand: "WAX & TAPE",
    background: "#161210", foreground: "#f5efe6", muted: "#a99e91", accent: "#b55d37", fontFamily: "'Cormorant Garamond', Georgia, serif",
    photoSrc: P("topic-ms-piano.jpg"),
    photoSources: [P("topic-ms-piano.jpg"), P("real-vinyl-turntable.jpg"), P("real-people-violin.jpg")],
    beats: ["Recorded Live · Zero Overdubs", "Featuring Zandi M. & Samir K.", "Full Session · Four Songs"]
  },
  {
    id: "vid-in-10-markets", name: "Financial Markets Live Open", kind: "intro", topic: "Business", durationSec: 10,
    choreography: "broadcast-sting", soundtrack: "news-broadcast-real",
    eyebrow: "OPENING BELL · 09:00 CAT", title: "MARKET WIRE", subtitle: "JSE, global equities, FX & commodities", brand: "WIRE DESK",
    background: "#0f141c", foreground: "#f3f5f8", muted: "#98a6b8", accent: "#27539c", fontFamily: "'Space Grotesk', Inter, sans-serif",
    photoSrc: P("topic-nw-stock.jpg"),
    photoSources: [P("topic-nw-stock.jpg"), P("real-dubai-skyline.jpg"), P("real-singapore-marina.jpg")],
    beats: ["JSE Top 40 & Global Futures", "FX Movers · ZAR / USD / EUR", "Opening Bell Desk Analysis"]
  },
  {
    id: "vid-in-11-school", name: "University Course Polaroid Intro", kind: "intro", topic: "School", durationSec: 12,
    choreography: "swiss-wipe", soundtrack: "vlog-inspired-real",
    eyebrow: "MODULE 03 · LESSON 02", title: "Core Principles", subtitle: "Clear frameworks for practical study", brand: "ACADEMY",
    background: "#f3f1eb", foreground: "#14181f", muted: "#5b626d", accent: "#1b3a6b", fontFamily: "'Montserrat', Inter, sans-serif",
    photoSrc: P("topic-sc-library.jpg"),
    photoSources: [P("topic-sc-library.jpg"), P("topic-sc-lecture.jpg"), P("topic-sc-chalkboard.jpg")],
    beats: ["01 · Core Theory Review", "02 · Worked Case Examples", "03 · Practice Sheet & Quiz"]
  },
  {
    id: "vid-in-12-sports", name: "Championship Hype Montage", kind: "intro", topic: "Sports", durationSec: 12,
    choreography: "kinetic-stack", soundtrack: "funk-c-funk-real",
    eyebrow: "FINAL ROUND LIVE", title: "Built For Pressure", subtitle: "Championship night broadcast coverage", brand: "ARENA LIVE",
    background: "#101012", foreground: "#f7f7f5", muted: "#a0a0a6", accent: "#c91522", fontFamily: "'Bebas Neue', Oswald, sans-serif",
    photoSrc: P("arena-basketball.jpg"),
    photoSources: [P("arena-basketball.jpg"), P("real-people-runner.jpg"), P("real-people-cyclist.jpg"), P("real-msg-arena.jpg")],
    beats: ["Live From Center Court", "Expert Pre-Game Breakdown", "Tip-Off Coming Up Next"]
  },
  {
    id: "vid-in-13-gala", name: "Awards Gala Crossfade Opener", kind: "intro", topic: "Events", durationSec: 14,
    choreography: "editorial-iris", soundtrack: "sa-anglo-zulu",
    eyebrow: "ANNUAL HONOURS · 2027", title: "Evening of Excellence", subtitle: "Live from the Symphony Hall", brand: "GALA PRO",
    background: "#151214", foreground: "#faf6f0", muted: "#b5aaa4", accent: "#c5a059", fontFamily: "'Playfair Display', Georgia, serif",
    photoSrc: P("real-symphony-orchestra.jpg"),
    photoSources: [P("real-symphony-orchestra.jpg"), P("real-elbphilharmonie.jpg"), P("real-sydney-opera.jpg")],
    beats: ["Live Orchestra Prelude", "Twelve Award Categories", "Keynote Address & Toast"]
  },
  {
    id: "vid-in-14-weather", name: "Weather Radar Live Sting", kind: "intro", topic: "Weather", durationSec: 10,
    choreography: "broadcast-sting", soundtrack: "news-broadcast-real",
    eyebrow: "FIVE-DAY OUTLOOK", title: "WEATHER DESK", subtitle: "Coastal winds, fronts & regional forecast", brand: "SKY 24",
    background: "#0d131a", foreground: "#f4f7fa", muted: "#9bb0c4", accent: "#3d6b99", fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    photoSrc: P("topic-wx-lightning.jpg"),
    photoSources: [P("topic-wx-lightning.jpg"), P("topic-wx-supercell.jpg"), P("topic-wx-lighthouse.jpg")],
    beats: ["Live Satellite Front Tracking", "Coastal Wind & Tide Advisory", "Weekend Temperature Outlook"]
  },
  {
    id: "vid-in-15-dj", name: "House & DJ Mix Radio Intro", kind: "intro", topic: "Music", durationSec: 14,
    choreography: "stripe-pulse", soundtrack: "house-brain-dance-real",
    eyebrow: "FRIDAY LATE MIX · 124 BPM", title: "Afterhours Radio", subtitle: "Deep house grooves & live vinyl sets", brand: "CLUB FM",
    background: "#111013", foreground: "#f4f2ee", muted: "#9e9aa3", accent: "#b84338", fontFamily: "Syne, Inter, sans-serif",
    photoSrc: P("real-people-dj.jpg"),
    photoSources: [P("real-people-dj.jpg"), P("concert-stage.jpg"), P("real-live-festival.jpg")],
    beats: ["All-Vinyl Two-Hour Session", "Live Studio Broadcast", "Tracklist Pinned in Notes"]
  },

  // ── 15 DISTINCT VIDEO OUTROS (15s – 20s) ───────────────────────────────
  {
    id: "vid-out-01-yt-dark", name: "YouTube End Screen (Dark Matte)", kind: "outro", topic: "YouTube", durationSec: 20,
    choreography: "end-screen-dual", soundtrack: "chill-outro-real",
    eyebrow: "THANKS FOR WATCHING", title: "Keep Watching", subtitle: "New videos every Tuesday & Friday · Tap Subscribe", brand: "@DRIXSTUDIO",
    background: "#101012", foreground: "#f5f4f0", muted: "#9e9b95", accent: "#c91522", fontFamily: "'Space Grotesk', Inter, sans-serif",
    photoSrc: P("real-paris-eiffel.jpg"),
    photoSources: [P("real-paris-eiffel.jpg"), P("real-new-york-manhattan.jpg"), P("real-tokyo-shibuya.jpg")],
    creditsLines: ["Latest Episode", "Full Playlist"]
  },
  {
    id: "vid-out-02-yt-paper", name: "Editorial End Screen (Warm Paper)", kind: "outro", topic: "YouTube", durationSec: 20,
    choreography: "end-screen-dual", soundtrack: "afro-house-paradise",
    eyebrow: "BEFORE YOU GO", title: "Watch Another", subtitle: "Explore full documentaries & studio essays below", brand: "@DRIXJOURNAL",
    background: "#f4f0e8", foreground: "#181512", muted: "#625c53", accent: "#9e3f28", fontFamily: "'Playfair Display', Georgia, serif",
    photoSrc: P("real-sourdough-bread.jpg"),
    photoSources: [P("real-sourdough-bread.jpg"), P("real-wine-cellar.jpg"), P("real-woodworking-shop.jpg")],
    creditsLines: ["Featured Film", "Behind the Scenes"]
  },
  {
    id: "vid-out-03-credits", name: "Split-Screen Festival Credits", kind: "outro", topic: "Film", durationSec: 20,
    choreography: "credits-roll", soundtrack: "sa-anglo-zulu",
    eyebrow: "END CREDITS", title: "STUDIO ONE", subtitle: "Filmed on location · 24fps", brand: "ORIGINAL FILM",
    background: "#0d0d0f", foreground: "#f5f4f0", muted: "#9b9993", accent: "#c5a059", fontFamily: "'Cormorant Garamond', Georgia, serif",
    photoSrc: P("real-elbphilharmonie.jpg"),
    photoSources: [P("real-elbphilharmonie.jpg"), P("real-cinema-camera.jpg")],
    creditsLines: ["Directed By", "Thabo Nkosi", "Director of Photography", "Elena Vasquez", "Editor", "Samira Patel", "Sound & Mix", "Studio A Lab", "Color Grading", "DRIX Post", "Executive Producer", "Studio One"]
  },
  {
    id: "vid-out-04-pod", name: "Podcast Audio-Bar Sign-Off", kind: "outro", topic: "Podcast", durationSec: 16,
    choreography: "stripe-pulse", soundtrack: "jazz-bossa-real",
    eyebrow: "END OF EPISODE", title: "Subscribe & Rate", subtitle: "Spotify · Apple Podcasts · YouTube", brand: "@TABLETALK",
    background: "#151210", foreground: "#f7f2ea", muted: "#a69c90", accent: "#c47d4b", fontFamily: "'Playfair Display', Georgia, serif",
    photoSrc: P("real-recording-console.jpg"),
    beats: ["Leave a Five-Star Review", "Full Transcript in Show Notes", "Back Next Friday at 08:00"]
  },
  {
    id: "vid-out-05-news", name: "Newsroom Evening Sign-Off", kind: "outro", topic: "News", durationSec: 15,
    choreography: "broadcast-sting", soundtrack: "news-broadcast-real",
    eyebrow: "END OF BULLETIN", title: "STAY INFORMED", subtitle: "Continuous updates 24/7 at drixnews.com", brand: "DRIX 24",
    background: "#0c1016", foreground: "#f7f8fa", muted: "#a6b0bd", accent: "#c91522", fontFamily: "Oswald, 'Arial Narrow', sans-serif",
    photoSrc: P("real-london-skyline.jpg"),
    photoSources: [P("real-london-skyline.jpg"), P("topic-nw-briefing.jpg"), P("topic-nw-stock.jpg")],
    beats: ["Next Live Bulletin at 22:00", "Read Full Reports Online", "Good Night from the Desk"]
  },
  {
    id: "vid-out-06-church", name: "Church Benediction End Card", kind: "outro", topic: "Church", durationSec: 18,
    choreography: "editorial-iris", soundtrack: "marimba-whimsy",
    eyebrow: "THANK YOU FOR JOINING US", title: "Go in Peace", subtitle: "We look forward to seeing you next Sunday", brand: "GRACE CHURCH",
    background: "#f4efe5", foreground: "#191714", muted: "#5c574d", accent: "#284b3e", fontFamily: "'Cormorant Garamond', Georgia, serif",
    photoSrc: P("topic-ch-westminster.jpg"),
    photoSources: [P("topic-ch-westminster.jpg"), P("topic-ch-candles.jpg")],
    beats: ["Prayer Team Available After Service", "Mid-Week Groups Meet Wednesday", "Grace & Peace to Your Home"]
  },
  {
    id: "vid-out-07-football", name: "Matchday Full-Time Wrap Outro", kind: "outro", topic: "Football", durationSec: 16,
    choreography: "split-curtain", soundtrack: "funk-c-funk-real",
    eyebrow: "FULL TIME · POST-MATCH", title: "NEXT FIXTURE", subtitle: "Full highlights & tactical analysis streaming now", brand: "PITCH TV",
    background: "#0c1410", foreground: "#f8fafc", muted: "#a3b8ac", accent: "#1f6f43", fontFamily: "'Bebas Neue', Oswald, sans-serif",
    photoSrc: P("real-anfield-stadium.jpg"),
    photoSources: [P("real-anfield-stadium.jpg"), P("topic-fb-goalkeeper.jpg"), P("topic-fb-trophy.jpg")],
    scoreboard: "FULL TIME  ·  HIGHLIGHTS NEXT",
    commentatorLine: "What a night of football — stay tuned for post-match manager interviews!",
    beats: ["Post-Match Manager Press Conference", "Player Ratings & Shot Maps", "Next Live Tie · Wednesday 20:00"]
  },
  {
    id: "vid-out-08-keynote", name: "Keynote Closing Thank You", kind: "outro", topic: "Business", durationSec: 15,
    choreography: "minimal-cut", soundtrack: "chill-outro-real",
    eyebrow: "END OF PRESENTATION", title: "Thank You.", subtitle: "team@apexlabs.io  ·  apexlabs.io", brand: "APEX LABS",
    background: "#faf9f6", foreground: "#121212", muted: "#5c5c58", accent: "#1b3a6b", fontFamily: "'Space Grotesk', Inter, sans-serif",
    photoSrc: P("topic-bz-solar.jpg"),
    beats: ["Full Deck Download Below", "Open Q&A Begins Now", "team@apexlabs.io"]
  },
  {
    id: "vid-out-09-school", name: "Course Lesson Wrap-Up Screen", kind: "outro", topic: "School", durationSec: 20,
    choreography: "end-screen-dual", soundtrack: "vlog-inspired-real",
    eyebrow: "LESSON COMPLETE", title: "Continue Learning", subtitle: "Download exercises & move to the next module", brand: "ACADEMY",
    background: "#f5f3ee", foreground: "#14181f", muted: "#5a626e", accent: "#1b3a6b", fontFamily: "'Montserrat', Inter, sans-serif",
    photoSrc: P("topic-sc-classroom.jpg"),
    photoSources: [P("topic-sc-classroom.jpg"), P("topic-cl-books.jpg"), P("topic-sc-library.jpg")],
    creditsLines: ["Next Lesson", "Course Workbook"]
  },
  {
    id: "vid-out-10-music", name: "Acoustic Session Credits Roll", kind: "outro", topic: "Music", durationSec: 20,
    choreography: "credits-roll", soundtrack: "sa-kumasi-groove",
    eyebrow: "SESSION CREDITS", title: "WAX & TAPE", subtitle: "Recorded live in Johannesburg", brand: "PRESSING CO",
    background: "#141110", foreground: "#f5efe6", muted: "#a89d91", accent: "#b55d37", fontFamily: "'Cormorant Garamond', Georgia, serif",
    photoSrc: P("real-people-violin.jpg"),
    photoSources: [P("real-people-violin.jpg"), P("real-vinyl-turntable.jpg")],
    creditsLines: ["Vocals & Guitar", "Zandi M.", "Keys & Rhodes", "Samir K.", "Engineer", "Studio A", "Tape Transfer", "Analog Room", "Produced By", "Pressing Co"]
  },
  {
    id: "vid-out-11-agency", name: "Agency Reel Polaroid Outro", kind: "outro", topic: "Agency", durationSec: 15,
    choreography: "swiss-wipe", soundtrack: "afro-house-paradise",
    eyebrow: "BOOKINGS · 2027", title: "Work With Us", subtitle: "hello@monostudio.co · London / JHB", brand: "MONO",
    background: "#eceae4", foreground: "#121212", muted: "#585650", accent: "#121212", fontFamily: "Syne, Inter, sans-serif",
    photoSrc: P("real-pottery-wheel.jpg"),
    photoSources: [P("real-pottery-wheel.jpg"), P("editorial-ceramic.jpg"), P("luxury-travertine.jpg")],
    beats: ["Brand Identity & Editorial Film", "Two Q2 Project Slots Open", "hello@monostudio.co"]
  },
  {
    id: "vid-out-12-shutter", name: "Film Shutter Final Slate", kind: "outro", topic: "Film", durationSec: 16,
    choreography: "shutter-slate", soundtrack: "chill-outro-real",
    eyebrow: "FIN · 2027", title: "UNTIL NEXT TIME", subtitle: "Full cut available on demand", brand: "CINEMA CO",
    background: "#0f0f11", foreground: "#f5f4f0", muted: "#9a9892", accent: "#c5a059", fontFamily: "'Playfair Display', Georgia, serif",
    photoSrc: P("real-rome-colosseum.jpg"),
    photoSources: [P("real-rome-colosseum.jpg"), P("real-rio-sugarloaf.jpg"), P("real-cape-town-stadium.jpg")],
    beats: ["Thank You for Watching", "Soundtrack Available Everywhere", "Subscribe for Chapter Two"]
  },
  {
    id: "vid-out-13-events", name: "Live Event Replay End Screen", kind: "outro", topic: "Events", durationSec: 18,
    choreography: "end-screen-dual", soundtrack: "house-brain-dance-real",
    eyebrow: "STREAM CONCLUDED", title: "Watch the Replay", subtitle: "Thank you for attending live · Gallery online", brand: "GALA PRO",
    background: "#131114", foreground: "#faf6f0", muted: "#aea5a0", accent: "#b84359", fontFamily: "'Playfair Display', Georgia, serif",
    photoSrc: P("real-live-festival.jpg"),
    photoSources: [P("real-live-festival.jpg"), P("concert-stage.jpg"), P("real-people-speaker.jpg")],
    creditsLines: ["Full Replay", "Highlights Reel"]
  },
  {
    id: "vid-out-14-tech", name: "Tech Channel Next-Watch End", kind: "outro", topic: "Tech", durationSec: 20,
    choreography: "end-screen-dual", soundtrack: "vlog-inspired-real",
    eyebrow: "END OF REVIEW", title: "Up Next on Lab", subtitle: "Full benchmarks & files linked in description", brand: "@BENCHLAB",
    background: "#f6f7f9", foreground: "#111318", muted: "#5a626e", accent: "#1b3a6b", fontFamily: "'Space Grotesk', Inter, sans-serif",
    photoSrc: P("real-mechanical-watch.jpg"),
    photoSources: [P("real-mechanical-watch.jpg"), P("real-robotics-arm.jpg"), P("topic-bz-data.jpg")],
    creditsLines: ["Audio Test", "Camera Shootout"]
  },
  {
    id: "vid-out-15-sport-roll", name: "Broadcast Documentary Credits", kind: "outro", topic: "Sports", durationSec: 18,
    choreography: "credits-roll", soundtrack: "funk-c-funk-real",
    eyebrow: "PRODUCTION CREDITS", title: "PITCH FILMS", subtitle: "All rights reserved · 2027", brand: "ARENA LIVE",
    background: "#0e1210", foreground: "#f8fafc", muted: "#a3b8ac", accent: "#1f6f43", fontFamily: "'Bebas Neue', Oswald, sans-serif",
    photoSrc: P("real-maracana-stadium.jpg"),
    photoSources: [P("real-maracana-stadium.jpg"), P("real-bernabeu-stadium.jpg")],
    creditsLines: ["Executive Producer", "Arena Live", "Lead Analyst", "K. Mokoena", "Camera Crew", "Unit A & B", "Broadcast Mix", "DRIX Audio", "Archive", "Match Vault"]
  }
];
