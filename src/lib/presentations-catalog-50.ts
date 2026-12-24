import type { SlideCoverVariant, SlideDeck, SlideItem, SlideThemeId } from "./slides-engine";

const COVER_ROTATION: SlideCoverVariant[] = [
  "oversized-index",
  "split-block",
  "centered-editorial",
  "bold-poster",
  "left-rail"
];

/**
 * 50 Complete, Distinct Multi-Slide Presentation Decks (6 tailored slides per deck = 300 real slides!).
 * Each deck exports natively as an editable Microsoft PowerPoint (.pptx) file via pptxgenjs.
 * Covers 12 restrained editorial themes and real-world domains: Strategy, Pitch, Creative,
 * Media, School, University, Church, Football, Sports, Tech, Health, Real Estate, Food & Nonprofit.
 */
type DeckSeed = [
  id: string,
  name: string,
  category: string,
  themeId: SlideThemeId,
  author: string,
  tagline: string,
  agenda: [string, string, string, string],
  kpis: [[string, string], [string, string], [string, string], [string, string]],
  left: [string, string, string],
  right: [string, string, string],
  quote: string,
  contact: string
];

const SEEDS: readonly DeckSeed[] = [
  // CORPORATE, STRATEGY & PITCH (10)
  ["deck-annual-strategy", "Annual Strategy Review 2027", "Strategy", "swiss-paper", "Executive Office", "Operating priorities, market positioning & capital plan.", ["Macro Context", "Strategic Pillars", "Resource Plan", "2027 Targets"], [["+28%", "Net Growth"], ["94%", "Retention"], ["14", "Markets"], ["3.6×", "Efficiency"]], ["Fragmented regional tools", "Slow quarterly reporting", "Manual approval chains"], ["Unified global playbook", "Real-time operating view", "Automated sign-off flow"], "Focus is saying no to ten good ideas so one great idea wins.", "strategy@company.com"],
  ["deck-series-a", "Series A Investor Pitch Deck", "Pitch", "obsidian-ink", "Founding Team", "Category-defining creative production software for teams.", ["Problem & Timing", "Product Proof", "Unit Economics", "Use of Funds"], [["$4.2M", "ARR"], ["+142%", "YoY Growth"], ["118%", "Net Dollar Ret."], ["48 mo", "Runway Post"]], ["6 disconnected creative apps", "Large file email chaos", "Zero brand consistency"], ["1 desktop studio suite", "Instant client review links", "Shared brand governance"], "Great infrastructure becomes invisible the moment teams rely on it.", "investors@company.com"],
  ["deck-board-q4", "Q4 Board of Directors Report", "Corporate", "slate-corporate", "Board Secretary", "Verified financial performance, risks & governance updates.", ["Q4 Highlights", "Financial Results", "Risk Register", "2027 Guidance"], [["$18.6M", "Revenue"], ["41%", "Operating Margin"], ["$9.4M", "Cash Position"], ["0", "Security Incidents"]], ["Higher cloud egress cost", "Longer enterprise cycles", "Hiring lag in EU"], ["Reserved compute tier", "Dedicated solutions team", "Regional talent pipeline"], "Consistent execution builds more trust than ambitious forecasts.", "board@company.com"],
  ["deck-okr-quarterly", "Quarterly OKRs & Alignment", "Strategy", "editorial-cobalt", "Product Ops", "Shared company objectives & measurable key results.", ["Company Goals", "Team Commitments", "Dependencies", "Check-in Cadence"], [["3", "Core Objectives"], ["12", "Key Results"], ["92%", "Owner Clarity"], ["Weekly", "Scorecards"]], ["Unranked feature backlog", "Unclear launch owners", "Late QA handoffs"], ["Committed top-3 scope", "Single accountable DRI", "Continuous release checks"], "An objective without a number is only a wish.", "ops@company.com"],
  ["deck-product-launch", "Flagship Product Launch Plan", "Product", "chalk-minimal", "Product Marketing", "Go-to-market narrative, channels & launch-day runbook.", ["Positioning", "Launch Channels", "Press & Creators", "Post-Launch Metrics"], [["120K", "Waitlist"], ["24", "Launch Partners"], ["6", "Key Markets"], ["14 Days", "Rollout Window"]], ["Feature-heavy jargon", "One-day announcement spike", "Generic ad copy"], ["Clear outcome storytelling", "30-day momentum wave", "Real customer demos"], "Launch day is the starting line, not the finish line.", "launch@company.com"],
  ["deck-sales-playbook", "Enterprise Sales Playbook", "Sales", "midnight-indigo", "Revenue Team", "Discovery framework, objection handling & close criteria.", ["ICP Definition", "Discovery Script", "Value Proof", "Deal Execution"], [["26%", "Win Rate"], ["42 days", "Avg Cycle"], ["$48K", "Median ACV"], ["91%", "Renewal Rate"]], ["Pitching features first", "Unqualified demo calls", "Discount-led closes"], ["Problem-first discovery", "Mutual action plans", "ROI-anchored proposals"], "Customers buy confidence that their problem will stay solved.", "sales@company.com"],
  ["deck-consulting-audit", "Operational Efficiency Audit", "Consulting", "warm-linen", "Advisory Group", "Diagnostic findings across cost, workflow & turnaround.", ["Audit Scope", "Bottleneck Findings", "Recommendations", "Savings Impact"], [["−34%", "Turnaround"], ["$1.4M", "Annual Savings"], ["18%", "Rework Reduction"], ["90 Days", "Payback"]], ["Duplicate review loops", "Undefined SLA targets", "Manual spreadsheet entry"], ["Single source of truth", "Clear stage-gate SLAs", "Automated audit trail"], "Remove friction before adding speed.", "advisory@firm.com"],
  ["deck-budget-plan", "Annual Budget & Cost Plan", "Finance", "forest-sage", "Finance Lead", "Department allocations, headcount & cash-flow buffer.", ["Revenue Model", "Department Caps", "CapEx Plan", "Scenario Matrix"], [["$24.0M", "Target Rev"], ["68%", "Gross Margin"], ["18%", "R&D Share"], ["12 mo", "Cash Buffer"]], ["Unforecasted vendor spend", "Manual invoice approval", "Ad-hoc tool licenses"], ["Quarterly PO controls", "Automated variance alerts", "Consolidated seats"], "A strong budget protects the priorities you care about most.", "finance@company.com"],
  ["deck-crisis-comms", "Crisis Communications Runbook", "Corporate", "newsroom-graphite", "Comms Lead", "Incident response roles, approval gates & public statements.", ["Escalation Tiers", "Spokesperson Protocol", "Channel Templates", "Post-Incident Review"], [["15 min", "First Triage"], ["60 min", "Status Update"], ["1", "Official Voice"], ["48 hr", "Postmortem"]], ["Ad-hoc social replies", "Unverified root causes", "Conflicting internal memos"], ["Pre-approved holding lines", "Verified facts only", "Unified status page"], "Speed matters, but accuracy keeps credibility intact.", "press@company.com"],
  ["deck-ma-brief", "Strategic Acquisition Brief", "Finance", "burgundy-wine", "Corp Dev", "Synergy thesis, valuation range & 100-day integration plan.", ["Strategic Fit", "Financial Profile", "Integration Risk", "Closing Timeline"], [["$42M", "Est. Value"], ["2.8×", "Rev Multiple"], ["+$6.5M", "Synergies"], ["100 Days", "Integration"]], ["Separate billing systems", "Cultural misalignment", "Customer churn risk"], ["Phased platform migration", "Joint leadership charter", "Dedicated retention plan"], "Integration begins the day the letter of intent is signed.", "corpdev@company.com"],

  // CREATIVE, MEDIA & DESIGN (10)
  ["deck-brand-guidelines", "Brand Identity System Book", "Brand", "swiss-paper", "Design Studio", "Logo usage, typography scale, color tokens & tone of voice.", ["Brand Principles", "Logo Rules", "Color & Type", "Application Specs"], [["3", "Font Families"], ["12", "Core Tokens"], ["100%", "WCAG AA"], ["24", "Layouts"]], ["Stretch or distort marks", "Use unapproved gradients", "Overcrowd margins"], ["Maintain clear space", "Use matte brand palette", "Respect grid alignment"], "Consistency turns isolated assets into a recognizable identity.", "brand@studio.co"],
  ["deck-film-pitch", "Feature Film Pitch Deck", "Film", "obsidian-ink", "Director & Producer", "Logline, visual tone, cast comps & production schedule.", ["Logline & Premise", "World & Tone", "Production Plan", "Distribution Path"], [["98 min", "Runtime"], ["$3.2M", "Budget"], ["28 Days", "Shoot"], ["Q4 2027", "Festival"]], ["Generic action framing", "Rushed studio lighting", "Flat digital score"], ["Anamorphic natural light", "Practical locations", "Live chamber soundtrack"], "Every frame should carry emotion before a single word is spoken.", "producer@films.co"],
  ["deck-podcast-sponsor", "Podcast Sponsorship Media Kit", "Podcast", "terracotta-sand", "Show Producer", "Audience demographics, download velocity & ad slots.", ["Show Overview", "Listener Profile", "Ad Formats", "Campaign Results"], [["240K", "Monthly DLs"], ["84%", "Completion"], ["3.2×", "Promo Lift"], ["52", "Episodes/Yr"]], ["Generic pre-roll reads", "Unmeasured placements", "Short one-off tests"], ["Host-read native stories", "Trackable vanity URLs", "Multi-episode arcs"], "Listeners trust hosts who speak in their own honest voice.", "sponsors@podcast.co"],
  ["deck-album-rollout", "Music Album Release Strategy", "Music", "burgundy-wine", "Label Team", "Single cadence, visuals, touring & press rollout calendar.", ["Creative Vision", "Single Schedule", "Live & Touring", "Press Targets"], [["12", "Tracks"], ["3", "Lead Singles"], ["18", "Tour Cities"], ["180g", "Vinyl Run"]], ["Dropping all songs cold", "Zero physical edition", "No backstage content"], ["Layered 10-week build", "Numbered vinyl pressing", "Intimate acoustic sessions"], "An album rollout turns a release date into a cultural moment.", "label@music.co"],
  ["deck-agency-creds", "Creative Agency Credentials", "Agency", "chalk-minimal", "Managing Partner", "Capabilities, selected client work & engagement model.", ["Who We Are", "Core Disciplines", "Selected Clients", "How We Work"], [["48", "Launches"], ["9 yrs", "Operating"], ["14", "Specialists"], ["82%", "Repeat Work"]], ["Bloated retainer layers", "Slow committee design", "Unusable handoff files"], ["Senior hands-on teams", "Weekly live reviews", "Editable source kits"], "Good design simplifies decisions for every customer who sees it.", "hello@agency.co"],
  ["deck-doc-treatment", "Documentary Film Treatment", "Film", "warm-linen", "Documentary Unit", "Story arc, interview subjects, archival plan & locations.", ["Thesis & Hook", "Act Structure", "Access & Subjects", "Post Schedule"], [["60 min", "Feature"], ["6", "Key Voices"], ["4", "Countries"], ["16 wks", "Post-Prod"]], ["Scripted talking heads", "Over-edited stock B-roll", "Rushed final mix"], ["Observational verité", "Original archival scans", "Spatial cinema audio"], "Listen longer than feels comfortable; that is where the truth lives.", "docs@studio.co"],
  ["deck-yt-media-kit", "YouTube Channel Creator Kit", "Media", "pitch-crimson", "Creator Studio", "Channel metrics, viewer demographics & sponsorship tiers.", ["Channel Focus", "Audience Reach", "Integration Tiers", "Brand Partners"], [["680K", "Subscribers"], ["9.4M", "Monthly Views"], ["11:40", "Avg Watch"], ["64%", "Ages 18–34"]], ["Unscripted mid-rolls", "Mismatched sponsors", "Single-platform links"], ["Seamless editorial demos", "Long-term category fit", "Cross-channel cutdowns"], "Audience respect is the only asset worth protecting.", "deals@creator.co"],
  ["deck-event-prod", "Live Event Production Plan", "Events", "slate-corporate", "Show Caller", "Stage plot, run-of-show, AV crew list & safety checklist.", ["Venue Overview", "Run of Show", "AV & Broadcast", "Contingency Plan"], [["2,400", "Attendees"], ["4", "Live Cameras"], ["24 ch", "Audio Console"], ["3", "Backup Paths"]], ["Single power feed", "Unchecked cue timing", "No spare mic packs"], ["Redundant UPS power", "Frame-accurate cues", "Full RF spectrum scan"], "Rehearsal eliminates surprises before the doors ever open.", "prod@events.co"],
  ["deck-photo-portfolio", "Editorial Photography Portfolio", "Creative", "swiss-paper", "Lead Photographer", "Commissioned campaigns, portrait series & print editions.", ["Selected Series", "Editorial Clients", "Studio Setup", "Booking Rates"], [["120+", "Shoots"], ["14", "Covers"], ["Medium", "Format"], ["Global", "Travel"]], ["Over-processed filters", "Harsh flat flash", "Crowded compositions"], ["Natural directional light", "True film color grade", "Intentional framing"], "Light defines shape; restraint defines style.", "studio@photo.co"],
  ["deck-fashion-lookbook", "Autumn / Winter Lookbook Deck", "Fashion", "warm-linen", "Atelier Director", "Collection silhouettes, fabric sourcing & retail calendar.", ["Collection Story", "Key Looks", "Materials & Mill", "Showroom Dates"], [["28", "Silhouettes"], ["100%", "Natural Fibres"], ["4", "Colorways"], ["Oct", "Delivery"]], ["Trend-driven synthetics", "Disposable packaging", "Unfitted tailoring"], ["Heritage wool & linen", "Garment canvas bags", "Architectural drape"], "Buy fewer garments constructed to last ten winters.", "atelier@fashion.co"],

  // SCHOOL, UNIVERSITY & EDUCATION (10)
  ["deck-uni-lecture", "University Lecture Series", "School", "editorial-cobalt", "Faculty Chair", "Core theory, worked examples, readings & exam rubric.", ["Learning Goals", "Core Concept", "Worked Example", "Assignment Due"], [["Wk 04", "Module"], ["180", "Students"], ["3", "Readings"], ["Fri 17:00", "Submission"]], ["Passive slide reading", "Dense text paragraphs", "Unclear grading rubric"], ["Active problem solving", "Clean visual diagrams", "Published rubric criteria"], "Clarity of thought shows up immediately in clarity of explanation.", "faculty@university.edu"],
  ["deck-stem-lab", "STEM Science Lab Briefing", "School", "forest-sage", "Science Dept", "Hypothesis, apparatus setup, safety rules & data sheet.", ["Lab Objective", "Safety Checklist", "Method Steps", "Results Template"], [["4", "Stations"], ["100%", "PPE Required"], ["45 min", "Procedure"], ["3", "Trial Runs"]], ["Skipped control variable", "Unlabeled glassware", "Estimated readings"], ["Calibrated baseline first", "Clear hazard labels", "Logged raw measurements"], "A careful error check teaches more than a lucky result.", "stem@school.edu"],
  ["deck-history-brief", "Modern History Seminar Deck", "School", "warm-linen", "Humanities", "Primary sources, chronology, perspectives & essay prompt.", ["Historical Context", "Key Timeline", "Primary Sources", "Seminar Debate"], [["1945–90", "Era"], ["5", "Key Events"], ["4", "Documents"], ["1,500w", "Essay Target"]], ["Single textbook view", "Memorizing bare dates", "Ignoring primary texts"], ["Multiple eyewitness views", "Cause-and-effect arcs", "Direct source citations"], "History rewards readers who compare what people actually wrote.", "history@school.edu"],
  ["deck-thesis-defense", "Postgraduate Thesis Defense", "School", "swiss-paper", "Research Candidate", "Research question, methodology, findings & limitations.", ["Research Gap", "Methodology", "Key Findings", "Conclusions"], [["n = 420", "Sample Size"], ["p < 0.01", "Significance"], ["3 yrs", "Fieldwork"], ["4", "Chapters"]], ["Small convenience sample", "Uncontrolled confounders", "Overclaimed causality"], ["Stratified random sample", "Pre-registered analysis", "Honest scope boundaries"], "Strong research is defined by how clearly it names its limits.", "research@uni.edu"],
  ["deck-teacher-onboard", "Teacher Onboarding Handbook", "School", "terracotta-sand", "Academic Dean", "Term calendar, grading policies, tech tools & mentorship.", ["Welcome & Values", "First Week Plan", "Assessment Policy", "Support Contacts"], [["12", "Departments"], ["3", "Terms"], ["1:18", "Teacher Ratio"], ["Wk 1", "Mentor Pair"]], ["Isolated prep silos", "Delayed parent updates", "Unclear escalation path"], ["Shared lesson bank", "Weekly progress digest", "Open dean office hours"], "Supported teachers build classrooms where students thrive.", "hr@school.edu"],
  ["deck-scholarship", "Scholarship Proposal Deck", "School", "forest-sage", "Admissions Board", "Fund goals, selection criteria, budget & student outcomes.", ["Program Mission", "Eligibility Rules", "Annual Budget", "Alumni Impact"], [["25", "Awards/Yr"], ["96%", "Graduation"], ["$12K", "Avg Grant"], ["88%", "Placement"]], ["Opaque selection criteria", "Tuition-only support", "No mentorship track"], ["Published scoring rubric", "Books + housing stipend", "Paired industry mentor"], "One scholarship often changes the trajectory of an entire family.", "grants@edu.org"],
  ["deck-coaching-plan", "School Sports Coaching Deck", "Football", "obsidian-ink", "Head Coach", "Season conditioning, formation shape & fixture schedule.", ["Season Objectives", "Tactical Shape", "Training Microcycle", "Match Standards"], [["4-3-3", "Base Shape"], ["18", "Fixtures"], ["4x/wk", "Training"], ["90 min", "Intensity"]], ["Static line drills", "Poor defensive transition", "No recovery day"], ["Small-sided pressing", "Compact rest defense", "Structured load tapering"], "Win the training week and Saturday takes care of itself.", "coach@academy.edu"],
  ["deck-science-fair", "Student Science Fair Board", "School", "chalk-minimal", "Lab Team", "Question, experiment design, charts & real-world use.", ["Our Question", "Experiment Setup", "Data Collected", "What We Learned"], [["30", "Samples"], ["+22%", "Efficiency"], ["14 Days", "Trial"], ["$18", "Prototype"]], ["Unmeasured guesses", "One-trial conclusion", "Hidden failures"], ["Repeatable measurements", "Averaged three runs", "Documented revisions"], "Testing an idea honestly is the heart of real science.", "fair@school.edu"],
  ["deck-curriculum", "Annual Curriculum Overview", "School", "editorial-cobalt", "Principal", "Core subjects, electives, exams & parent partnership.", ["Academic Vision", "Subject Pathways", "Assessment Dates", "Parent Portal"], [["8", "Core Subjects"], ["14", "Electives"], ["4", "Exam Windows"], ["98%", "Pass Rate"]], ["Outdated rote syllabus", "Minimal lab hours", "Paper-only reports"], ["Project-based mastery", "Hands-on studio time", "Live digital progress"], "Prepare students for problems that do not exist yet.", "office@school.edu"],
  ["deck-debate-brief", "Debate Club Case Structure", "School", "slate-corporate", "Debate Captain", "Motion framing, contentions, rebuttals & closing whip.", ["Motion Framing", "Core Contentions", "Anticipated Clash", "Weighing Impact"], [["3", "Speakers"], ["7 min", "Per Speech"], ["2", "Rebuttals"], ["45 min", "Prep Time"]], ["Assertion without proof", "Ignoring opponent clash", "Rushed final summary"], ["Claim–Warrant–Impact", "Direct steelman refutation", "Clear comparative frame"], "Calm structure persuades faster than raised volume.", "debate@school.edu"],

  // CHURCH, NONPROFIT & COMMUNITY (10)
  ["deck-church-sermon", "Sunday Sermon Teaching Deck", "Church", "warm-linen", "Senior Pastor", "Scripture reading, three core points & weekly application.", ["Opening Scripture", "Historical Context", "Key Applications", "Prayer Focus"], [["Wk 03", "Series"], ["Psalm 23", "Passage"], ["09:00", "Service"], ["11:00", "Second"]], ["Reading notes verbatim", "Dense verse walls", "No Monday takeaway"], ["Short memorable points", "Generous screen spacing", "Practical weekly step"], "Faith grows steady when practiced in ordinary moments.", "pastor@church.org"],
  ["deck-church-vision", "Annual Church Vision Sunday", "Church", "forest-sage", "Leadership Team", "Year in review, outreach impact, ministries & goals ahead.", ["Gratitude & Stories", "Outreach Numbers", "Next Year Focus", "How to Serve"], [["1,840", "Meals Served"], ["14", "Small Groups"], ["$120K", "Outreach"], ["320", "Volunteers"]], ["Low volunteer clarity", "Overloaded events", "Unclear next steps"], ["Simple serving pathways", "Focused core gatherings", "Transparent stewardship"], "Healthy churches multiply care beyond their own walls.", "vision@church.org"],
  ["deck-youth-conf", "Youth Conference Program Deck", "Church", "obsidian-ink", "Youth Ministry", "Session times, worship nights, workshops & house rules.", ["Welcome & Theme", "Weekend Schedule", "Workshop Tracks", "Group Leaders"], [["3", "Days"], ["450", "Students"], ["6", "Workshops"], ["4", "Main Sessions"]], ["Back-to-back lectures", "Unplanned free time", "Lost check-in lists"], ["Interactive panels", "Small-group debriefs", "Color-coded check-ins"], "Give young people real responsibility and room to ask honest questions.", "youth@church.org"],
  ["deck-charity-impact", "Annual Charity Impact Report", "Nonprofit", "terracotta-sand", "Executive Director", "Verified beneficiary reach, audited financials & stories.", ["Community Need", "Programs Delivered", "Financial Breakdown", "2027 Expansion"], [["12,400", "People Reached"], ["86%", "Program Spend"], ["42", "Local Partners"], ["100%", "Audited"]], ["Opaque overhead costs", "One-off relief drops", "Zero local ownership"], ["Published audited ledger", "Long-term skills training", "Community-led boards"], "Trust is earned through transparent numbers and lasting outcomes.", "impact@charity.org"],
  ["deck-volunteer-train", "Volunteer Onboarding Guide", "Nonprofit", "swiss-paper", "Coordinator", "Roles, safeguarding, shift check-in & emergency contacts.", ["Our Mission", "Shift Expectations", "Safety Protocol", "Team Contacts"], [["4 hr", "Avg Shift"], ["2", "Lead Contacts"], ["100%", "Briefed"], ["Weekly", "Rota"]], ["Last-minute schedules", "No role briefing", "Unclear safety lead"], ["Confirmed weekly rota", "15-min pre-shift huddle", "Visible team leads"], "Every prepared volunteer doubles the warmth of a welcome.", "serve@org.org"],
  ["deck-worship-guide", "Worship Team Sound Handbook", "Church", "newsroom-graphite", "Music Director", "Rehearsal flow, in-ear mixes, stage volume & transitions.", ["Call Time & Flow", "In-Ear Mix Setup", "Stage Acoustics", "Key Changes"], [["18:00", "Soundcheck"], ["45 min", "Rehearsal"], ["65 dB", "Stage Floor"], ["48 kHz", "Broadcast"]], ["Loud stage wedges", "Unplanned transitions", "Late lyric cues"], ["Disciplined IEM mixes", "Count-in click & cues", "Locked chord sheets"], "Great church audio serves the congregation without calling attention to itself.", "worship@church.org"],
  ["deck-building-fund", "Sanctuary Building Campaign", "Church", "burgundy-wine", "Building Committee", "Architectural plans, funding phases & giving milestones.", ["Why Expand", "Phase Blueprint", "Funding Progress", "Pledge Timeline"], [["$2.4M", "Phase 1 Goal"], ["68%", "Committed"], ["1,100", "Seats"], ["18 mo", "Build Time"]], ["Scope creep mid-build", "Underfunded contingency", "Unclear updates"], ["Fixed-price tender", "15% reserve buffer", "Monthly town-hall reports"], "Build responsibly so the next generation inherits strength, not debt.", "build@church.org"],
  ["deck-easter-outreach", "Easter Weekend Outreach Plan", "Church", "warm-linen", "Outreach Lead", "Service schedule, invite cards, parking & follow-up.", ["Service Times", "Invite Strategy", "Guest Experience", "Follow-Up Plan"], [["4", "Services"], ["5,000", "Invite Cards"], ["180", "Hosts"], ["48 hr", "Follow-Up"]], ["Confusing parking signage", "Overcrowded lobbies", "Missed guest follow-up"], ["Clear street marshals", "Express family check-in", "Warm personal SMS note"], "Hospitality starts in the parking lot long before the first song.", "easter@church.org"],
  ["deck-town-hall", "Community Town Hall Briefing", "Community", "editorial-cobalt", "Civic Chair", "Neighborhood projects, budget votes & open resident Q&A.", ["Minutes & Updates", "Project Status", "Budget Overview", "Resident Q&A"], [["6", "Active Works"], ["$4.8M", "Ward Budget"], ["92", "Attendees"], ["Open", "Public Input"]], ["Unpublished tender docs", "Short speaking time", "Missed follow-ups"], ["Open public ledger", "Structured Q&A queue", "30-day action log"], "Strong neighborhoods run on transparent public accountability.", "ward@civic.org"],
  ["deck-retreat-sched", "Annual Team Retreat Schedule", "Community", "forest-sage", "Retreat Host", "Travel logistics, workshop sessions, meals & reflection.", ["Venue & Travel", "Day 1 Sessions", "Day 2 Outdoors", "Packing List"], [["3", "Days"], ["36", "Guests"], ["4", "Workshops"], ["08:00", "Breakfast"]], ["Packed non-stop agenda", "Late dinner service", "Unclear room keys"], ["Unrushed afternoon breaks", "Confirmed dietary list", "Pre-assigned cabins"], "Rest creates space for the best conversations to happen.", "retreat@org.org"],

  // TECH, HEALTH, FOOTBALL, REAL ESTATE & HOSPITALITY (10)
  ["deck-saas-arch", "Software Architecture Review", "Tech", "midnight-indigo", "Principal Engineer", "Service topology, scaling limits, security & disaster recovery.", ["System Diagram", "Load Profile", "Security Posture", "DR Runbook"], [["99.98%", "Uptime"], ["42 ms", "p95 Latency"], ["12K", "Req / Sec"], ["< 5 min", "RTO"]], ["Single region DB", "In-memory job queues", "Manual secret rotation"], ["Multi-AZ failover", "Durable worker queue", "Automated key rotation"], "Design for the failure modes you know will happen at 3 a.m.", "eng@company.com"],
  ["deck-postmortem", "Engineering Incident Postmortem", "Tech", "newsroom-graphite", "SRE Lead", "Blameless timeline, root cause, customer impact & actions.", ["Incident Summary", "Minute-by-Minute", "Root Cause", "Preventive Actions"], [["22 min", "Duration"], ["1.4%", "Traffic Hit"], ["0", "Data Loss"], ["5", "Action Items"]], ["Missing retry cap", "Delayed alert paging", "Manual rollback step"], ["Bounded backoff policy", "SLO burn-rate paging", "One-click rollback"], "Fix the system, not the person who touched it last.", "sre@company.com"],
  ["deck-clinical-brief", "Clinical Research Summary", "Health", "chalk-minimal", "Research Lead", "Trial cohort, endpoints, adverse events & next phase.", ["Study Design", "Patient Cohort", "Primary Endpoints", "Phase 3 Plan"], [["n = 1,240", "Enrolled"], ["+31%", "Efficacy"], ["Low", "Adverse Rate"], ["18 mo", "Follow-Up"]], ["High dropout rate", "Unblinded review", "Slow paper CRFs"], ["Mobile check-in care", "Independent DSMB", "Real-time eCRF audit"], "Patient safety precedes every secondary research objective.", "trials@health.org"],
  ["deck-hospital-well", "Workplace Wellness Program", "Health", "forest-sage", "Wellness Lead", "Mental health access, shift ergonomics & quarterly targets.", ["Program Goals", "Core Benefits", "Participation", "Next Steps"], [["84%", "Adoption"], ["−19%", "Burnout Score"], ["24/7", "Support Line"], ["4", "Workshops/Qtr"]], ["One-off seminar days", "Long waitlist times", "No night-shift slot"], ["Ongoing coaching access", "Same-week appointments", "24/7 recorded library"], "Sustainable care keeps teams healthy across every shift.", "care@clinic.org"],
  ["deck-football-tactics", "Matchday Tactical Analysis", "Football", "obsidian-ink", "Tactical Analyst", "Pressing triggers, build-up lanes, set-pieces & opposition.", ["Formation Matchup", "Build-Up Patterns", "Set-Piece Threats", "Game Plan"], [["58%", "Possession"], ["2.14", "xG Created"], ["11.2", "PPDA Press"], ["9", "High Turnovers"]], ["Exposed wide channels", "Late box arrivals", "Ball-watching corners"], ["Rest-defense 3+2", "Cutback zone runs", "Hybrid zonal marking"], "Control the space behind the ball to dominate the match.", "tactics@club.fc"],
  ["deck-tournament-sp", "Football Tournament Sponsor Deck", "Football", "pitch-crimson", "Commercial Dir.", "Broadcast reach, stadium branding & hospitality suites.", ["Event Scale", "TV & Digital Reach", "Asset Packages", "Hospitality"], [["16", "Clubs"], ["42M", "Global Reach"], ["6", "Broadcast Nets"], ["32", "Matches"]], ["Static logo boards", "Untracked exposure", "Generic VIP passes"], ["LED pitchside sync", "Verified Nielsen audit", "Hosted executive suites"], "Tie every sponsorship asset to measurable matchday reach.", "commercial@cup.org"],
  ["deck-energy-report", "Renewable Energy Transition", "Energy", "forest-sage", "Grid Strategy", "Solar + wind capacity, battery storage & carbon savings.", ["Demand Forecast", "Generation Mix", "Storage Assets", "Policy Roadmap"], [["4.8 GW", "Installed"], ["−46%", "CO2 / MWh"], ["1.2 GWh", "Battery Cap."], ["99.9%", "Grid Sync"]], ["Peak diesel reliance", "Interconnection delays", "Curtailment waste"], ["4-hour LFP storage", "Fast-track permits", "Smart regional dispatch"], "Storage turns intermittent weather into reliable baseload power.", "grid@energy.co"],
  ["deck-real-estate", "Commercial Property Prospectus", "Real Estate", "warm-linen", "Capital Markets", "Location overview, tenant roster, yield & capex outlook.", ["Asset Highlights", "Location & Transit", "Rent Roll", "Return Profile"], [["18,400 m²", "GLA"], ["96.4%", "Occupancy"], ["8.6%", "Net Yield"], ["6.2 yrs", "WALT"]], ["Aging HVAC plant", "Short lease rollover", "Manual metering"], ["LED & heat-pump upgrade", "Staggered renewals", "Smart tenant sub-metering"], "Prime transit access defends occupancy through every cycle.", "deals@property.co"],
  ["deck-franchise-deck", "Restaurant Franchise Overview", "Hospitality", "terracotta-sand", "Expansion Lead", "Unit economics, build-out specs, training & territory map.", ["Brand Story", "Unit Economics", "Store Support", "Next Steps"], [["$380K", "Build Cost"], ["22%", "EBITDA"], ["26 mo", "Payback"], ["14", "Open Stores"]], ["Complex kitchen menu", "Inconsistent sourcing", "Weak opening launch"], ["Streamlined 18-item line", "Centralized dry goods", "30-day launch team"], "Repeat guests come back for consistency every single visit.", "franchise@kitchen.co"],
  ["deck-tourism-camp", "Destination Tourism Campaign", "Travel", "editorial-cobalt", "Tourism Board", "Target markets, film assets, airline links & KPIs.", ["Destination Appeal", "Target Travelers", "Campaign Assets", "Booking Goals"], [["1.4M", "Target Visits"], ["+18%", "Avg Stay"], ["6", "Source Markets"], ["24", "Film Deliverables"]], ["Stock brochure photos", "Single peak season", "Fragmented booking links"], ["Real local documentaries", "Shoulder-season offers", "Direct partner portal"], "Show travelers the honest rhythm of a place, not a cliché.", "press@tourism.org"]
];

function buildDeck(seed: DeckSeed, deckIdx: number): SlideDeck {
  const [id, name, category, themeId, author, tagline, agenda, kpis, left, right, quote, contact] = seed;
  const coverVariant = COVER_ROTATION[deckIdx % COVER_ROTATION.length];
  const slides: SlideItem[] = [
    {
      id: `${id}-s1`,
      layout: "title",
      kicker: `${category.toUpperCase()}  ·  2027`,
      title: name,
      subtitle: tagline,
      notes: `Opening cover slide for ${name}.`
    },
    {
      id: `${id}-s2`,
      layout: "agenda",
      kicker: "AGENDA",
      title: "Presentation Outline",
      subtitle: "Key sections covered in this deck",
      bullets: [...agenda],
      notes: "Walk through each section briefly to set expectations."
    },
    {
      id: `${id}-s3`,
      layout: "metrics",
      kicker: "PERFORMANCE",
      title: "Key Figures at a Glance",
      subtitle: "Headline numbers driving today's discussion",
      metrics: kpis.map(([value, label], i) => ({ value, label, delta: i === 0 ? "Primary KPI" : "Verified" })),
      notes: "Pause on the headline metric before opening Q&A."
    },
    {
      id: `${id}-s4`,
      layout: "comparison",
      kicker: "SHIFT",
      title: "Challenges vs. Recommended Path",
      subtitle: "Clear contrast between current state and target state",
      leftHeading: "Current Reality",
      leftItems: [...left],
      rightHeading: "Target State",
      rightItems: [...right]
    },
    {
      id: `${id}-s5`,
      layout: "quote",
      kicker: "KEY PRINCIPLE",
      title: quote,
      subtitle: "",
      quoteAuthor: `${author}  ·  ${name}`
    },
    {
      id: `${id}-s6`,
      layout: "closing",
      kicker: "NEXT STEPS",
      title: "Thank You. Questions?",
      subtitle: tagline,
      bullets: [contact, "drixstudio.com", `${category} Deck`, "2027 Edition"]
    }
  ];

  return {
    schemaVersion: 1,
    id,
    name,
    category,
    themeId,
    coverVariant,
    author,
    updatedAt: "2026-12-24",
    slides
  };
}

export const PRESENTATION_DECKS_50: SlideDeck[] = SEEDS.map((s, idx) => buildDeck(s, idx));
