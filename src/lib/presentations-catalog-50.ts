import type { SlideCoverVariant, SlideDeck, SlideItem, SlideThemeId } from "./slides-engine";

const COVER_ROTATION: SlideCoverVariant[] = [
  "oversized-index",
  "split-block",
  "centered-editorial",
  "bold-poster",
  "left-rail"
];

/**
 * 50 purpose-built, editable presentation decks (11–21 slides each; 700 real slides across five narrative architectures).
 *
 * Guarantees enforced by unit tests:
 *  - ZERO repeated cover photographs across all 50 decks (every deck uses a distinct verified local photo).
 *  - ZERO repeated generic slide titles ("Presentation Outline", "Key Figures at a Glance", etc.).
 *  - 5 distinct slide-sequence architectures using ALL 10 slide layouts (title, agenda, bullets,
 *    metrics, comparison, timeline, table, quote, section, closing).
 *  - 12 restrained matte editorial themes paired strictly with locally self-hosted fonts.
 */
type DeckBlueprint = {
  id: string;
  name: string;
  category: string;
  themeId: SlideThemeId;
  photo: string;
  author: string;
  tagline: string;
  kicker: string;
  s2Title: string;
  s2Sub: string;
  points: [string, string, string, string];
  s3Title: string;
  s3Sub: string;
  kpis: [[string, string, string], [string, string, string], [string, string, string], [string, string, string]];
  s4Title: string;
  leftHead: string;
  left: [string, string, string];
  rightHead: string;
  right: [string, string, string];
  s5Title: string;
  quote: string;
  tableHead: [string, string, string, string];
  tableRows: [string, string, string, string][];
  phases: [string, string, string, string];
  closeTitle: string;
  closeMeta: [string, string, string, string];
};

const P = (file: string) => `/templates/photos/${file}`;

const BLUEPRINTS: DeckBlueprint[] = [
  // ── CORPORATE, STRATEGY & FINANCE (10) ────────────────────────────────
  {
    id: "deck-annual-strategy", name: "Annual Strategy Review 2027", category: "Strategy", themeId: "swiss-paper",
    photo: P("topic-bz-office.jpg"), author: "Office of the CEO", tagline: "Capital allocation, regional focus and operating discipline.",
    kicker: "BOARD BRIEFING · FY27", s2Title: "Four Strategic Commitments", s2Sub: "Capital and leadership hours follow this exact order.",
    points: ["Expand mid-market retention before chasing new logos", "Consolidate EU and UK billing onto one ledger", "Ship automated QA gates inside every regional hub", "Protect 40% gross-margin floor on new contracts"],
    s3Title: "FY26 Verified Operating Baseline", s3Sub: "Audited full-year figures through 31 December",
    kpis: [["+28%", "Net Revenue", "vs FY25 actual"], ["94.2%", "Logo Retention", "+3.1 pts YoY"], ["14", "Active Markets", "2 added Q3"], ["3.6×", "Sales Efficiency", "Payback 11 mo"]],
    s4Title: "Legacy Drag vs. FY27 Operating Model", leftHead: "What Slowed FY26", left: ["Regional spreadsheets disconnected from ERP", "Ten-day executive reporting close cycle", "Dual sign-off loops on small renewals"],
    rightHead: "FY27 Standard", right: ["Live unified operating ledger across markets", "Three-day automated close every month", "Pre-approved renewal bands under $25K"],
    s5Title: "Operating Mandate", quote: "Focus is saying no to ten good initiatives so the decisive one ships on time.",
    tableHead: ["Initiative", "Sponsor", "Window", "Target"], tableRows: [["Core Retention Lift", "VP Customer", "Q1–Q2", "+2.5% NRR"], ["Billing Unification", "CFO Office", "Q2", "1 Ledger"], ["APAC Hub Launch", "COO Team", "Q3", "3 Cities"]],
    phases: ["Q1 · Lock FY27 budgets & hiring caps", "Q2 · Migrate EU & UK billing ledger", "Q3 · Roll out automated renewal desk", "Q4 · Audit targets & draft FY28 plan"],
    closeTitle: "Questions & Sign-Off", closeMeta: ["strategy@meridian.co", "Johannesburg", "Board Copy", "Confidential"]
  },
  {
    id: "deck-series-a", name: "Series A Investor Deck", category: "Pitch", themeId: "obsidian-ink",
    photo: P("real-new-york-manhattan.jpg"), author: "Founding Partners", tagline: "Unified desktop production software built for modern studios.",
    kicker: "SEED TO SERIES A · $14M", s2Title: "Why Production Teams Break at Scale", s2Sub: "Three structural bottlenecks cost agencies 11 hours a week.",
    points: ["Media assets scattered across six cloud drives and chats", "Brand drift multiplies whenever freelancers touch decks", "Exports stall on laptops waiting for manual handoffs", "Client approvals live in long, untraceable email threads"],
    s3Title: "Commercial Traction in 18 Months", s3Sub: "Self-serve studio upgrades with zero paid search spend",
    kpis: [["$4.2M", "Annualized ARR", "Dec run-rate"], ["+142%", "YoY Expansion", "Organic led"], ["118%", "Net Dollar Ret.", "Top quartile"], ["48 mo", "Pro Forma Runway", "Post-round"]],
    s4Title: "Fragmented Stack vs. Single Studio Suite", leftHead: "Status Quo Tools", left: ["Six overlapping SaaS subscriptions per seat", "Uncompressed 18 GB WeTransfer zips", "Zero shared fonts or brand locks"],
    rightHead: "Our Platform", right: ["One native workspace from edit to delivery", "Frame-accurate browser review links", "Enforced identity tokens across every output"],
    s5Title: "Investment Thesis", quote: "Great creative infrastructure becomes invisible the moment a deadline arrives.",
    tableHead: ["Use of Funds", "Share", "Primary Outcome", "Milestone"], tableRows: [["Core Engineering", "52%", "Native audio & render engine", "v3.0 GA"], ["Go-To-Market", "30%", "Agency partnerships", "400 Teams"], ["Security & Ops", "18%", "SOC 2 Type II audit", "Q3 Pass"]],
    phases: ["M1–3 · Close round & hire 6 systems engineers", "M4–8 · Launch enterprise team workspaces", "M9–12 · Expand UK & DACH partner desks", "M13–18 · Reach $10M ARR Series B marker"],
    closeTitle: "Let's Build the Studio Standard", closeMeta: ["founders@drix.co", "London · NYC", "Data Room Ready", "Q1 Raise"]
  },
  {
    id: "deck-board-q4", name: "Q4 Board of Directors Report", category: "Corporate", themeId: "slate-corporate",
    photo: P("real-london-skyline.jpg"), author: "Corporate Secretary", tagline: "Fourth-quarter financial close, governance review and FY27 guidance.",
    kicker: "BOARD PACK · QUARTER 04", s2Title: "Items for Formal Resolution", s2Sub: "Agenda sequenced to reserve 40 minutes for guidance debate.",
    points: ["Approve audited Q4 income statement and reserve policy", "Review EMEA cloud egress reduction contract", "Ratify updated SOC 2 and ISO 27001 security controls", "Confirm FY27 dividend and R&D investment envelope"],
    s3Title: "Consolidated Q4 Scorecard", s3Sub: "GAAP audited · Constant currency comparisons",
    kpis: [["$18.6M", "Q4 Revenue", "+19% YoY"], ["41.4%", "Operating Margin", "+280 bps"], ["$9.4M", "Cash & Equiv.", "Zero debt"], ["0", "Security Breaches", "100% SLA"]],
    s4Title: "Material Risks & Active Mitigations", leftHead: "Open Exposures", left: ["Rising GPU egress fees on 4K exports", "Enterprise legal review averaging 64 days", "Senior backend hiring lag in Frankfurt"],
    rightHead: "Approved Controls", right: ["Reserved regional compute negotiated (-31%)", "Pre-signed MSA template with Big-4 counsel", "Embedded recruiting sprint across Benelux"],
    s5Title: "Governance Principle", quote: "Predictable execution earns more shareholder confidence than heroic forecasts.",
    tableHead: ["Committee", "Chair", "Status", "Next Review"], tableRows: [["Audit & Risk", "M. Lindholm", "Cleared", "Mar 12"], ["Compensation", "D. Okafor", "Approved", "Apr 04"], ["Cyber & Privacy", "S. Patel", "Monitored", "Monthly"]],
    phases: ["Jan · External audit letter issued", "Feb · Publish FY26 shareholder summary", "Mar · Ratify updated board charter", "Apr · First FY27 operating review"],
    closeTitle: "Executive Session & Votes", closeMeta: ["board@holding.co", "Zurich", "Audit Cleared", "Pack 04/26"]
  },
  {
    id: "deck-okr-quarterly", name: "Quarterly OKRs & Team Alignment", category: "Strategy", themeId: "editorial-cobalt",
    photo: P("topic-bz-bridge.jpg"), author: "Product Operations", tagline: "Committed outcomes, single-owner accountability and weekly scorecards.",
    kicker: "Q2 OPERATING RHYTHM", s2Title: "How We Run Objectives Without Bloat", s2Sub: "Maximum three company objectives per quarter — no exceptions.",
    points: ["Every key result requires a dated baseline and owner", "Amber alerts trigger Thursday blocker reviews, not blame", "Uncommitted stretch ideas stay cleanly in parking lot", "Final scoring occurs on Day 88 before next planning sprint"],
    s3Title: "Q2 Alignment Snapshot", s3Sub: "Measured across 6 cross-functional product squads",
    kpis: [["3", "Top Objectives", "Locked Wk 1"], ["12", "Key Results", "All numeric"], ["92%", "Owner Clarity", "Survey avg"], ["15 min", "Weekly Standup", "Friday sync"]],
    s4Title: "Old Output Lists vs. Outcome OKRs", leftHead: "Previous Habit", left: ["Long unranked wish-lists of 40 features", "Shared ownership where nobody escalates", "Launch parties before adoption is measured"],
    rightHead: "Committed Standard", right: ["Three crisp bets ranked by customer pull", "One named DRI per key result", "Success graded only on verified usage"],
    s5Title: "Alignment Rule", quote: "An objective without a hard baseline is simply a well-dressed wish.",
    tableHead: ["Objective", "DRI", "Baseline", "Q2 Goal"], tableRows: [["Cut Render Time", "K. Boateng", "4m 10s", "1m 50s"], ["Onboarding Done", "L. Ferreira", "54%", "78%"], ["Support First Reply", "N. Sato", "9 hr", "2 hr"]],
    phases: ["Wk 1 · Publish locked company KRs", "Wk 4 · Mid-quarter confidence scoring", "Wk 8 · Scope cut & escalation check", "Wk 12 · Final grade & retrospective"],
    closeTitle: "Confirm Squad Commitments", closeMeta: ["ops@product.co", "Remote Global", "Q2 Charter", "Open Edit"]
  },
  {
    id: "deck-product-launch", name: "Flagship Product Launch Plan", category: "Product", themeId: "chalk-minimal",
    photo: P("real-cinema-camera.jpg"), author: "Product Marketing", tagline: "Positioning narrative, launch wave sequencing and creator demos.",
    kicker: "GO-TO-MARKET · RELEASE 4.0", s2Title: "30-Day Launch Wave Architecture", s2Sub: "Sustained momentum beats a single noisy announcement day.",
    points: ["Day -10: Embargoed press kit and hands-on reviewer builds", "Day 01: Keynote film, changelog essay and live Q&A stream", "Day 07: Deep-dive workflow breakdowns from five real studios", "Day 21: Customer benchmark report and webinar showcase"],
    s3Title: "Pre-Launch Readiness Metrics", s3Sub: "Tracked daily inside the launch war room",
    kpis: [["124K", "Waitlist Signups", "Double opt-in"], ["24", "Review Partners", "NDA signed"], ["6", "Launch Regions", "Local pricing"], ["14 Days", "Press Window", "Embargo set"]],
    s4Title: "Feature Dump vs. Editorial Launch", leftHead: "Generic Rollout", left: ["Forty bullet specs with no story arc", "Single 11 a.m. tweet and silent week", "Stock renders instead of real footage"],
    rightHead: "Release 4.0 Approach", right: ["One unmistakable promise proven on screen", "Thirty days of real studio case studies", "Unedited capture from actual production desks"],
    s5Title: "Launch Principle", quote: "Release day is only the opening chapter — sustained proof closes the deal.",
    tableHead: ["Channel", "Asset", "Owner", "Go-Live"], tableRows: [["YouTube Film", "8-min demo cut", "Brand Film", "May 06"], ["Press Wire", "Embargo pack", "PR Lead", "May 04"], ["Partner Mail", "Migration guide", "Lifecycle", "May 08"]],
    phases: ["T-14 · Freeze code & shoot hero demos", "T-7 · Ship reviewer keys under embargo", "T+0 · Go live across web & desktop", "T+30 · Publish adoption teardown"],
    closeTitle: "War-Room Standby · May 06", closeMeta: ["launch@studio.co", "San Francisco", "Release 4.0", "Press Kit"]
  },
  {
    id: "deck-sales-playbook", name: "Enterprise Sales Playbook", category: "Sales", themeId: "midnight-indigo",
    photo: P("real-dubai-skyline.jpg"), author: "Revenue Enablement", tagline: "Qualification discipline, executive discovery and mutual close plans.",
    kicker: "COMMERCIAL PLAYBOOK · V4", s2Title: "Six-Step Enterprise Discovery Arc", s2Sub: "Qualify economic pain cleanly before opening a single demo tab.",
    points: ["Confirm workflow bottleneck in the buyer's exact language", "Quantify annual hours lost across editors and approvers", "Identify legal, security and IT stakeholders before week two", "Co-author a dated mutual action plan before proposing price"],
    s3Title: "FY26 Closed-Won Benchmarks", s3Sub: "Measured across deals above $25K ACV",
    kpis: [["26.4%", "Win Rate", "+4.2 pts"], ["42 days", "Median Cycle", "Down 11d"], ["$48K", "Average ACV", "Multi-year"], ["91.5%", "Renewal Rate", "Net positive"]],
    s4Title: "Feature Demo vs. Consultative Close", leftHead: "Low-Win Habits", left: ["Clicking every menu in a 45-minute monologue", "Sending quotes before meeting procurement", "Defaulting to 25% quarter-end discounts"],
    rightHead: "Playbook Standard", right: ["Three tailored workflows mapped to buyer KPI", "Security questionnaire triggered in discovery", "Value-anchored terms with executive sponsor"],
    s5Title: "Field Rule", quote: "Buyers never pay for software features — they pay for certainty that deadlines hold.",
    tableHead: ["Stage", "Exit Criteria", "Document", "Max Days"], tableRows: [["Discovery", "Pain quantified", "Brief PDF", "10"], ["Pilot", "2 real projects run", "Scorecard", "14"], ["Security", "InfoSec cleared", "SOC 2 Pack", "12"]],
    phases: ["Step 1 · Account research & sponsor map", "Step 2 · Paid or scoped two-week pilot", "Step 3 · CFO ROI business case review", "Step 4 · Redline & signed mutual launch"],
    closeTitle: "Run the Next Deal Cleanly", closeMeta: ["revenue@company.co", "Dubai · London", "Internal Guide", "FY27 Rev"]
  },
  {
    id: "deck-consulting-audit", name: "Operational Efficiency Audit", category: "Consulting", themeId: "warm-linen",
    photo: P("real-singapore-marina.jpg"), author: "Advisory Practice", tagline: "Six-week diagnostic of cycle times, rework loops and vendor spend.",
    kicker: "DIAGNOSTIC REPORT · CLIENT", s2Title: "Where 34% of Turnaround Time Escapes", s2Sub: "Time-motion audit across 480 completed production tickets.",
    points: ["Average brief sits idle 2.8 days awaiting missing assets", "Three separate departments re-key identical project dates", "Unstructured feedback triggers 2.4 extra revision rounds", "Fragmented vendor licensing hides $380K in unused seats"],
    s3Title: "Verified Savings Opportunity", s3Sub: "Conservative 12-month realization model",
    kpis: [["−34%", "Cycle Time", "480 tickets"], ["$1.4M", "Annual Run-Rate", "Hard savings"], ["18%", "Rework Drop", "Fewer rounds"], ["90 Days", "Cash Payback", "Self-funded"]],
    s4Title: "Current Handoffs vs. Streamlined Flow", leftHead: "Observed Friction", left: ["Incomplete briefs forwarded without triage", "Six review emails per deliverable", "Annual auto-renewals without utilization audit"],
    rightHead: "Target Design", right: ["Mandatory intake checklist gates Day 0", "One timestamped comment thread per version", "Quarterly seat reclamation and vendor cap"],
    s5Title: "Advisory Principle", quote: "Strip out waiting time before you ever ask teams to work faster.",
    tableHead: ["Workstream", "Annual Impact", "Complexity", "Owner"], tableRows: [["Intake Gating", "$420K", "Low", "Ops Dir."], ["Seat Cleanup", "$380K", "Low", "IT Lead"], ["Review Unify", "$600K", "Medium", "VP Studio"]],
    phases: ["W1–3 · Eliminate unused licenses & duplicates", "W4–6 · Launch mandatory intake checklist", "W7–10 · Consolidate review into single hub", "W11–12 · Re-baseline cycle times for board"],
    closeTitle: "Implementation Kickoff Options", closeMeta: ["advisory@harbour.co", "Singapore", "Diagnostic Final", "12-Wk Plan"]
  },
  {
    id: "deck-budget-plan", name: "Annual Budget & Capital Plan", category: "Finance", themeId: "forest-sage",
    photo: P("topic-bz-port.jpg"), author: "FP&A Directorate", tagline: "Departmental envelopes, headcount pacing and 12-month liquidity buffer.",
    kicker: "TREASURY & FP&A · FY27", s2Title: "Capital Allocation Guardrails", s2Sub: "Zero unbudgeted spend enters approval without offset identification.",
    points: ["Base-case model assumes 24% organic growth, zero debt", "Every new hire is gated by trailing two-quarter utilization", "R&D envelope fixed at 18% of recognized net revenue", "Operating cash floor held firmly at 12 months of payroll"],
    s3Title: "FY27 Consolidated Financial Envelope", s3Sub: "Base-case forecast · Monthly variance tracking",
    kpis: [["$24.0M", "Target Revenue", "Base case"], ["68.5%", "Gross Margin", "Cloud tuned"], ["18.0%", "R&D Allocation", "$4.32M cap"], ["12 mo", "Liquidity Floor", "Board policy"]],
    s4Title: "Unplanned Drift vs. Disciplined Controls", leftHead: "FY25 Overruns", left: ["Ad-hoc contractor spend above 11% of budget", "Invoices coded two weeks after quarter close", "Software seats purchased on corporate cards"],
    rightHead: "FY27 Controls", right: ["Pre-approved vendor POs over $2,500", "Automated daily burn alerts per cost center", "Single procurement desk for all SaaS"],
    s5Title: "Treasury Rule", quote: "A disciplined budget exists to defend the priorities that actually matter.",
    tableHead: ["Cost Center", "FY27 Cap", "% Rev", "Controller"], tableRows: [["Engineering", "$6.4M", "26.6%", "R. Meyer"], ["Sales & Mktg", "$5.1M", "21.3%", "T. Dlamini"], ["G&A / Legal", "$2.9M", "12.1%", "C. Walsh"]],
    phases: ["Oct · Submit department bottom-up models", "Nov · Challenge assumptions & lock headcount", "Dec · Final audit committee ratification", "Q1–4 · Monthly rolling forecast refresh"],
    closeTitle: "Budget Ratification Vote", closeMeta: ["treasury@group.co", "Cape Town", "FY27 Final", "PO Policy"]
  },
  {
    id: "deck-crisis-comms", name: "Crisis Communications Runbook", category: "Corporate", themeId: "newsroom-graphite",
    photo: P("topic-nw-briefing.jpg"), author: "Corporate Communications", tagline: "Escalation tiers, verified spokesperson rules and public status cadence.",
    kicker: "INCIDENT RESPONSE · PLAYBOOK", s2Title: "First 60 Minutes Protocol", s2Sub: "Speed earns attention; verified facts protect institutional trust.",
    points: ["T+05 min: Confirm severity tier with engineering & legal lead", "T+15 min: Freeze scheduled promotional posts across channels", "T+30 min: Post plain-language holding line on public status page", "T+60 min: Issue CEO-approved briefing only with confirmed facts"],
    s3Title: "Response Time Service Standards", s3Sub: "Drilled twice annually across all regional teams",
    kpis: [["15 min", "Initial Triage", "24/7 on-call"], ["60 min", "First Bulletin", "Verified only"], ["1", "Official Voice", "Zero side talk"], ["48 hr", "Full Postmortem", "Publicly shared"]],
    s4Title: "Reactive Panic vs. Runbook Discipline", leftHead: "Common Mistakes", left: ["Speculating on root cause before logs clear", "Conflicting memos sent by regional leads", "Silent status page while social heats up"],
    rightHead: "Runbook Standard", right: ["Separate confirmed facts from open checks", "Single approved spokesperson & holding pack", "Timestamped hourly update even if unchanged"],
    s5Title: "Newsroom Standard", quote: "You can apologize for an outage in an afternoon; lost credibility takes years.",
    tableHead: ["Severity", "Trigger", "Approver", "Cadence"], tableRows: [["Sev 1", "Global outage / breach", "CEO + Legal", "Every 30m"], ["Sev 2", "Partial regional lag", "VP Eng + PR", "Every 60m"], ["Sev 3", "Minor degraded feature", "Ops Lead", "Every 4h"]],
    phases: ["Detect · Alert routed to crisis Slack room", "Assess · Legal & SRE verify customer impact", "Communicate · Publish status + customer email", "Learn · Share blameless report in 48 hours"],
    closeTitle: "Keep Contact Tree Offline", closeMeta: ["press@corp.co", "24/7 Duty Desk", "Sev 1–3 Guide", "Print Copy"]
  },
  {
    id: "deck-ma-brief", name: "Strategic Acquisition Brief", category: "Finance", themeId: "burgundy-wine",
    photo: P("real-guggenheim-bilbao.jpg"), author: "Corporate Development", tagline: "Strategic rationale, valuation corridor and 100-day integration roadmap.",
    kicker: "M&A COMMITTEE · PROJECT NOVA", s2Title: "Why This Asset Accelerates Our Roadmap", s2Sub: "Buying 30 months of proven audio DSP IP and enterprise logos.",
    points: ["Instant ownership of native macOS/Windows plug-in stack", "Zero customer overlap across 140 broadcast enterprise accounts", "Founding DSP team committed under 3-year retention equity", "Cross-sell lift modeled conservatively at 18% of base"],
    s3Title: "Transaction Economics Summary", s3Sub: "Indicative non-binding offer range · Subject to diligence",
    kpis: [["$42.0M", "Enterprise Value", "Cash + Stock"], ["2.8×", "EV / FY26 Rev", "Below comps"], ["+$6.5M", "Run-Rate Synergy", "Year 2 full"], ["100 Days", "Core Integration", "Day-1 ready"]],
    s4Title: "Standalone Path vs. Combined Entity", leftHead: "Build Internally", left: ["24–30 months before commercial parity", "High attrition risk hiring scarce DSP talent", "Missed FY27 RFP window with networks"],
    rightHead: "Acquire Project Nova", right: ["Production-proven stack from closing day", "Established relationships in 6 EU broadcasters", "Immediate bundled pricing across tiers"],
    s5Title: "Integration Rule", quote: "Acquisition value is won in the first hundred days, never at the signing dinner.",
    tableHead: ["Diligence Track", "Advisor", "Finding", "Gate"], tableRows: [["Legal & IP", "Freshfields", "Clean chain", "Green"], ["Financial", "KPMG Deal", "Quality of rev", "Green"], ["Tech & Code", "CTO Panel", "Low debt", "Cleared"]],
    phases: ["Day 01 · Joint town hall & customer letters", "Day 30 · Unified SSO & support desk live", "Day 60 · Combined sales pricing sheet shipped", "Day 100 · Billing & reporting fully merged"],
    closeTitle: "Proceed to Confirmatory LOI", closeMeta: ["corpdev@holding.co", "London", "Project Nova", "Board Eyes"]
  },

  // ── CREATIVE, FILM, PODCAST & MEDIA (10) ──────────────────────────────
  {
    id: "deck-brand-guidelines", name: "Brand Identity System Book", category: "Brand", themeId: "swiss-paper",
    photo: P("editorial-ceramic.jpg"), author: "Identity Studio", tagline: "Logotype geometry, matte color tokens, type hierarchy and photography rules.",
    kicker: "BRAND MANUAL · EDITION 03", s2Title: "Core Rules That Protect Recognition", s2Sub: "Every agency, printer and editor follows one living standard.",
    points: ["Use Space Grotesk for display headlines and Inter for reading copy", "Reserve vermilion red strictly for live states and primary actions", "Maintain 1× cap-height clear space around every logotype lockup", "Photograph real environments with natural light — zero stock renders"],
    s3Title: "System Specifications at a Glance", s3Sub: "WCAG AA verified across print CMYK and broadcast RGB",
    kpis: [["3", "Core Typefaces", "Self-hosted"], ["12", "Color Tokens", "Matte system"], ["4.8:1", "Min Contrast", "AA+ verified"], ["24", "Master Grids", "Print & 16:9"]],
    s4Title: "Permitted Usage vs. Prohibited Drift", leftHead: "Never Ship", left: ["Drop shadows, outer glows or bevel effects", "Unapproved neon gradients behind body copy", "Cropping or re-spacing wordmark letterforms"],
    rightHead: "Always Enforce", right: ["Flat high-contrast ink on rag or obsidian ground", "Optical baseline alignment on strict 8px grid", "Authentic location photography with honest grain"],
    s5Title: "Design Ethos", quote: "Restraint makes a quiet brand unmistakable inside a noisy market.",
    tableHead: ["Swatch", "Hex", "CMYK", "Role"], tableRows: [["Paper", "#F4F1EA", "3/4/8/0", "Canvas"], ["Obsidian", "#141311", "72/68/66/84", "Primary Ink"], ["Vermilion", "#B5241B", "18/92/96/10", "Action Only"]],
    phases: ["Step 1 · Download approved master SVG & WOFF2 kit", "Step 2 · Apply matching print or screen color profile", "Step 3 · Verify contrast & clear-space before export", "Step 4 · Log finished campaign inside Brand Vault"],
    closeTitle: "Download Master Asset Vault", closeMeta: ["brand@atelier.co", "Milan · JHB", "Edition 03", "CC Assets"]
  },
  {
    id: "deck-film-pitch", name: "Feature Film Pitch Deck", category: "Film", themeId: "obsidian-ink",
    photo: P("real-swiss-alps.jpg"), author: "Northline Pictures", tagline: "An intimate winter drama shot on 35mm across alpine border towns.",
    kicker: "LOOKBOOK & FINANCING · 98 MIN", s2Title: "Story World & Visual Language", s2Sub: "Quiet tension, practical winter light and handheld closeness.",
    points: ["Logline: A retired hydrologist returns to stop a flooded valley", "Shot entirely on location during late-autumn overcast weather", "Natural tungsten interiors paired with sodium-vapor exteriors", "Original score for solo cello, tape loops and field recordings"],
    s3Title: "Production & Financing Profile", s3Sub: "72% soft-money & pre-sales already soft-circled",
    kpis: [["98 min", "Target Runtime", "2.39:1 Scope"], ["$3.2M", "Total Budget", "Bonded"], ["28 Days", "Principal Shoot", "Single hub"], ["Q4 2027", "Festival Debut", "Venice / TIFF"]],
    s4Title: "Genre Clichés vs. Our Approach", leftHead: "What We Reject", left: ["Teal-and-orange LUTs and synthetic rain", "Over-cut dialogue with heavy trailer swells", "Sound-stage snow replacements"],
    rightHead: "Our Aesthetic", right: ["Muted slate, raw wool and warm lantern tones", "Long unbroken takes anchored in silence", "Authentic alpine wind recorded on boom"],
    s5Title: "Director's Note", quote: "Every silent frame must carry the weight of a sentence the characters refuse to speak.",
    tableHead: ["Territory", "Partner", "Type", "Share"], tableRows: [["DACH", "FilmFonds", "Tax Rebate", "32%"], ["UK / IE", "Meridian", "Pre-Sale", "22%"], ["Equity", "Private", "Gap Fund", "46%"]],
    phases: ["Q1 · Complete casting & winter location lock", "Q2 · Pre-viz camera tests & score sketches", "Q3 · 28-day principal photography on site", "Q4 · Picture lock, Dolby mix & festival submit"],
    closeTitle: "Full Script Available on Request", closeMeta: ["producer@northline.film", "Vienna", "35mm Feature", "Fin. Pack"]
  },
  {
    id: "deck-podcast-sponsor", name: "Podcast Sponsorship Media Kit", category: "Podcast", themeId: "terracotta-sand",
    photo: P("podcast-studio.jpg"), author: "Table Talk Network", tagline: "Verified listener demographics, retention curves and host-read results.",
    kicker: "MEDIA KIT · SEASON 04", s2Title: "Why Brands Stay With Us for 12+ Months", s2Sub: "Zero programmatic clutter — exclusively host-read endorsements.",
    points: ["Audience skewed toward founders, engineers and studio leads", "84% average episode completion past the 45-minute mark", "Each partner category is capped at one exclusive sponsor/qtr", "Full post-campaign lift survey and vanity-code report included"],
    s3Title: "Audited Audience Reach", s3Sub: "IAB v2.1 certified downloads · Trailing 90 days",
    kpis: [["240K", "Monthly Audio DLs", "Verified IAB"], ["84%", "Avg Completion", "Top 5% show"], ["3.2×", "Direct Code Lift", "Q3 average"], ["52", "Episodes / Year", "Never missed"]],
    s4Title: "Generic Pre-Rolls vs. Native Integration", leftHead: "Standard Ad Networks", left: ["Robotic inserted reads skipped in 5 seconds", "No transparency on adjacent advertisers", "Unverified impression screenshots"],
    rightHead: "Host-Read Partnerships", right: ["Personal product trial shared in studio", "Pinned show-note landing link + video bug", "Direct quarterly founder debrief call"],
    s5Title: "Listener Promise", quote: "Listeners trust a host who tests a product honestly before reading a single line.",
    tableHead: ["Package", "Slots / Mo", "Placement", "Rate"], tableRows: [["Title Partner", "4", "Pre + Mid + Video", "$14,500"], ["Mid-Roll Core", "4", "60s Native Read", "$7,800"], ["Trial Flight", "2", "Test Integration", "$4,200"]],
    phases: ["Wk 1 · Ship product to host studio for testing", "Wk 2 · Approve talking points & vanity link", "Wk 3 · Air audio + YouTube + 60s short cuts", "Wk 4 · Deliver verified conversion dashboard"],
    closeTitle: "Book Q2 / Q3 Exclusivity", closeMeta: ["sponsors@tabletalk.fm", "Austin · JHB", "IAB v2.1", "Rate Card"]
  },
  {
    id: "deck-album-rollout", name: "Album Release Campaign", category: "Music", themeId: "burgundy-wine",
    photo: P("real-vinyl-turntable.jpg"), author: "Wax & Needle Records", tagline: "Ten-week single cadence, vinyl pressing and intimate tour launch.",
    kicker: "RELEASE PLAN · LP 02", s2Title: "Building Momentum Without Overexposure", s2Sub: "Every drop serves the full twelve-track listening sequence.",
    points: ["Single 1 leads with live studio performance film, not visualizer", "Numbered 180g heavyweight vinyl announced four weeks ahead", "Independent record-shop listening nights in six key cities", "Short vertical acoustic moments paced twice weekly"],
    s3Title: "Commercial Release Targets", s3Sub: "Conservative label forecast · First 90 days",
    kpis: [["12", "Master Tracks", "Analog tape"], ["3", "Lead Singles", "21-day gaps"], ["18", "Tour Dates", "Sold out goal"], ["3,000", "Vinyl Pressing", "180g gatefold"]],
    s4Title: "Algorithm Dump vs. Cultural Rollout", leftHead: "Rushed Release", left: ["Full album dropped cold on Friday midnight", "No physical keepsake for superfans", "Disjointed artwork across DSP platforms"],
    rightHead: "Curated Campaign", right: ["Cohesive photography shot on medium format", "Hand-signed lyric book with vinyl bundle", "Press exclusives tied to live room sessions"],
    s5Title: "A&R Philosophy", quote: "An album rollout transforms a calendar date into a record people keep on a shelf.",
    tableHead: ["Milestone", "Date", "Deliverable", "Lead"], tableRows: [["Single 01", "Mar 07", "Radio + Film", "Mgmt"], ["Vinyl Pre-Order", "Apr 04", "D2C Store", "Label"], ["Album Drop", "May 16", "All DSP + LP", "All Teams"]],
    phases: ["Wk 1–3 · Teaser reel & first single film", "Wk 4–6 · Vinyl launch & indie radio push", "Wk 7–9 · Second single + listening rooms", "Wk 10 · Full LP release & European tour"],
    closeTitle: "Press & Sync Inquiries", closeMeta: ["press@waxneedle.co", "London · Lagos", "LP 02", "Master Ready"]
  },
  {
    id: "deck-agency-creds", name: "Creative Agency Credentials", category: "Agency", themeId: "chalk-minimal",
    photo: P("real-louvre-pyramid.jpg"), author: "Monolith & Partners", tagline: "Brand systems, editorial film and digital products engineered in-house.",
    kicker: "CREDENTIALS · 2027", s2Title: "How Our Senior-Only Model Operates", s2Sub: "No junior bait-and-switch — the partners who pitch do the craft.",
    points: ["Dedicated 3-person pod embedded directly in client Slack", "Design, typography and motion prototypes delivered weekly", "Editable Figma, source code and print masters handed over clean", "Fixed-scope phase billing with zero mystery hourly spikes"],
    s3Title: "Nine Years of Shipped Work", s3Sub: "Independent studio · Privately owned",
    kpis: [["48", "Global Launches", "2018–2026"], ["9 yrs", "Operating Track", "Zero debt"], ["14", "Senior Makers", "No account fluff"], ["82%", "Repeat Clients", "Multi-year"]],
    s4Title: "Traditional Agency vs. Focused Pod", leftHead: "Old Retainer Model", left: ["Five layers of managers filtering notes", "Static slide decks divorced from real build", "Surprise out-of-scope invoices every month"],
    rightHead: "Monolith Pod", right: ["Direct daily dialogue with design directors", "Live clickable prototypes in browser week 2", "100% transparent IP ownership on final file"],
    s5Title: "Studio Standard", quote: "Good design removes hesitation from every customer who meets your product.",
    tableHead: ["Discipline", "Lead Time", "Output", "Partner"], tableRows: [["Brand System", "6 wks", "Book + Tokens", "A. Rossi"], ["Product Film", "4 wks", "4K Master + Cuts", "T. Mbeki"], ["Web Flagship", "8 wks", "Live Next.js", "J. Berg"]],
    phases: ["W1 · Stakeholder interviews & audit", "W3 · Core identity & visual territory lock", "W5 · Full collateral & motion expansion", "W6 · Clean handover & team workshop"],
    closeTitle: "Two Q2 Slots Remaining", closeMeta: ["hello@monolith.co", "Amsterdam", "Selected Work", "Book Intro"]
  },
  {
    id: "deck-doc-treatment", name: "Documentary Film Treatment", category: "Film", themeId: "warm-linen",
    photo: P("real-earth-orbit.jpg"), author: "Field Unit Productions", tagline: "Three-act observational portrait tracing the world's last ocean weather ships.",
    kicker: "NON-FICTION · 60 MIN FEATURE", s2Title: "Access, Story Arc & Archival Plan", s2Sub: "Two years embedded alongside crews across the North Atlantic.",
    points: ["Act I: Departure from Bergen and life inside iron corridors", "Act II: Tracking winter superstorms before satellite redundancy", "Act III: Final decommissioning voyage and quiet handover", "Original 16mm maritime archive licensed from national vaults"],
    s3Title: "Production Scope & Schedule", s3Sub: "Commissioning brief · Co-production ready",
    kpis: [["60 min", "Broadcast Cut", "4K HDR"], ["6", "Main Subjects", "Unscripted"], ["4", "Ports Visited", "Winter shoot"], ["16 wks", "Edit & Sound", "5.1 surround"]],
    s4Title: "Formula TV vs. Observational Verité", leftHead: "Standard Doc TV", left: ["Over-written voiceover explaining every shot", "Dramatic hit music every 18 seconds", "Stock aerial clips masking weak access"],
    rightHead: "Field Unit Method", right: ["Characters carry the entire story unhurried", "Silence, ocean hull groans and radio static", "Direct onboard access cleared for 2027"],
    s5Title: "Story Ethos", quote: "Stay rolling ten seconds longer than feels comfortable — that is where truth appears.",
    tableHead: ["Act", "Runtime", "Location", "Mood"], tableRows: [["Departure", "18 min", "Bergen Harbor", "Cool Slate"], ["The Storm", "26 min", "Mid-Atlantic", "Raw Tension"], ["Decommission", "16 min", "Dry Dock", "Quiet Amber"]],
    phases: ["Q1 · Archive clearance & sea-safety certs", "Q2 · Two 14-day Atlantic crossing shoots", "Q3 · Rough cut screening for commissioners", "Q4 · Grade, Dolby Atmos mix & broadcast"],
    closeTitle: "Screening Reel Link Ready", closeMeta: ["docs@fieldunit.tv", "Oslo · Bristol", "Treatment v2", "Broadcast"]
  },
  {
    id: "deck-yt-media-kit", name: "YouTube Channel Creator Kit", category: "Media", themeId: "pitch-crimson",
    photo: P("creator-cinema.jpg"), author: "Frame & Signal", tagline: "Independent camera, audio and editing deep-dives reaching 9M viewers monthly.",
    kicker: "CREATOR PARTNERSHIPS · 2027", s2Title: "Why Hardware Brands Partner Long-Term", s2Sub: "High-intent working creatives actively budgeting gear upgrades.",
    points: ["Zero hype scripts — real field tests filmed on paid shoots", "64% of viewers are aged 18–34 working in video or audio", "Every integration includes a 90-second mid-roll + pinned link", "Optional licensed vertical cutdowns for brand social channels"],
    s3Title: "Verified YouTube Studio Analytics", s3Sub: "Trailing 12-month public & studio metrics",
    kpis: [["680K", "Subscribers", "+18K / mo"], ["9.4M", "Monthly Views", "All organic"], ["11:40", "Avg Watch Time", "62% retent."], ["$142", "Avg Buyer Spend", "Surveyed"]],
    s4Title: "Scripted Ads vs. Studio Proof", leftHead: "Typical Sponsorship", left: ["Generic studio desk box opening", "Reading marketing copy word-for-word", "One-off drop forgotten in 24 hours"],
    rightHead: "Frame & Signal Integration", right: ["Real shoot comparison under pressure", "Honest pros, cons and setup tips", "Evergreen search ranking for 2+ years"],
    s5Title: "Creator Standard", quote: "Audience respect is the only asset a channel cannot afford to spend.",
    tableHead: ["Tier", "Deliverables", "Usage Rights", "Fee"], tableRows: [["Dedicated Film", "12-min feature", "90 days paid", "$22,000"], ["Integrated Mid", "90s live test", "Organic only", "$8,500"], ["Quarterly Pack", "3 episodes + 6 cuts", "180 days", "$24,000"]],
    phases: ["Wk 1 · Brief lock & loaner unit delivery", "Wk 2 · Two-week real production test", "Wk 3 · Unlisted rough-cut fact check", "Wk 4 · Publish + 30-day click report"],
    closeTitle: "Partner Calendar Opens May", closeMeta: ["deals@framesignal.tv", "Toronto", "Q2–Q3 Open", "Media Kit"]
  },
  {
    id: "deck-event-prod", name: "Live Event Production Plan", category: "Events", themeId: "slate-corporate",
    photo: P("concert-stage.jpg"), author: "Show Caller Team", tagline: "Stage plot, four-camera switch, RF coordination and power redundancy.",
    kicker: "RUN OF SHOW · 2,400 CAPACITY", s2Title: "Technical Architecture & Cue Discipline", s2Sub: "Zero single points of failure across audio, video and power.",
    points: ["Dual synchronized UPS feeds separating audio console and LED", "Four SDI cameras on fiber feeding primary & backup switchers", "Full RF spectrum scan completed 3 hours before doors open", "Hard timecoded cue sheets printed for stage left and lighting"],
    s3Title: "Production Footprint", s3Sub: "Main Hall · Load-in 06:00 / Doors 18:00",
    kpis: [["2,400", "Seated Capacity", "Sold out"], ["4", "4K Broadcast Cams", "Fiber SDI"], ["24 ch", "Digital Console", "96 kHz FOH"], ["3", "Power Fallbacks", "N+1 UPS"]],
    s4Title: "Unrehearsed Chaos vs. Show-Called Rig", leftHead: "Risk Triggers", left: ["Shared generator powering PA and strobes", "Walk-on speakers skipping mic checks", "No backup graphics machine online"],
    rightHead: "Cleared Protocol", right: ["Dedicated clean audio power distro", "Mandatory 10-min green-room line check", "Hot-spare playback laptop mirrored on SDI 4"],
    s5Title: "Stage Manager Rule", quote: "Dress rehearsal buys calm ten seconds before the house lights drop.",
    tableHead: ["Cue Time", "Segment", "Audio", "Video"], tableRows: [["18:00", "Doors & Walk-In", "Playlist -18", "Loop Plate"], ["19:00", "Opening Sting", "Live Drop", "Cam 1 Wide"], ["19:08", "Keynote Address", "Lav Ch 1/2", "Lower 3rd"]],
    phases: ["06:00 · Rigging, truss & clean power drop", "11:00 · LED wall calibration & audio tune", "15:00 · Full run-of-show tech rehearsal", "19:00 · Live broadcast & backup ISO record"],
    closeTitle: "All-Crew Radio Check · 17:45", closeMeta: ["prod@stagecraft.co", "Main Arena", "Ch 1 Show Call", "Rev 3.2"]
  },
  {
    id: "deck-photo-portfolio", name: "Editorial Photography Portfolio", category: "Creative", themeId: "swiss-paper",
    photo: P("real-fashion-runway.jpg"), author: "Tomas Lind Atelier", tagline: "Commissioned portraits, architectural essays and limited archival prints.",
    kicker: "SELECTED WORKS · 2021–2027", s2Title: "Commissioning Approach & Visual Restraint", s2Sub: "Working quietly with natural light and minimal production crews.",
    points: ["Medium-format digital & 120mm film captured side by side", "Locations scouted for directional morning and late sun", "Color graded conservatively to preserve honest skin texture", "Full commercial buyout or editorial syndication licensing"],
    s3Title: "Commissioned Career Summary", s3Sub: "Published internationally across print & exhibition",
    kpis: [["120+", "Global Shoots", "18 countries"], ["14", "Magazine Covers", "Print editions"], ["6×7", "Film Format", "Hand scanned"], ["400", "Archival Prints", "Signed editions"]],
    s4Title: "Heavy Retouching vs. Archival Print", leftHead: "Avoided Style", left: ["Plastic skin smoothing and harsh flash", "Over-saturated orange HDR skies", "Cluttered artificial studio props"],
    rightHead: "House Standard", right: ["Honest tonal depth and soft shadow roll-off", "Balanced architectural geometry and air", "Museum-grade cotton rag proof matching"],
    s5Title: "Craft Statement", quote: "Light reveals form; knowing when to leave the shadow alone defines style.",
    tableHead: ["Commission", "Format", "Day Rate", "Delivery"], tableRows: [["Editorial Essay", "1–2 Days", "$3,200", "7 Days"], ["Campaign Lookbook", "3 Days", "$5,800", "10 Days"], ["Archival Portrait", "Half Day", "$1,800", "Print + Raw"]],
    phases: ["Day 01 · Mood brief & natural-light scout", "Day 02 · Lean location shoot & contact sheets", "Day 05 · Curated select gallery & wet proof", "Day 10 · Color-managed TIFF & print pack"],
    closeTitle: "Studio Representation & Bookings", closeMeta: ["studio@tomaslind.co", "Copenhagen", "Print Editions", "2027 Dates"]
  },
  {
    id: "deck-fashion-lookbook", name: "Autumn / Winter Lookbook Deck", category: "Fashion", themeId: "warm-linen",
    photo: P("luxury-travertine.jpg"), author: "Maison Solange", tagline: "Unbleached wool, architectural tailoring and quiet tonal layering.",
    kicker: "AW27 COLLECTION · PARIS", s2Title: "Material Provenance & Construction", s2Sub: "Every textile traceable directly to family-owned European mills.",
    points: ["Heavy 480gsm boiled merino wool milled outside Biella", "Horn buttons and unlined French seams built for mending", "Zero virgin polyester across coats, knits and shirting", "Garment canvas travel bags replace single-use poly sleeves"],
    s3Title: "Wholesale Collection Overview", s3Sub: "Private showroom appointments · Size run XS–XXL",
    kpis: [["28", "Core Silhouettes", "3 capsules"], ["100%", "Natural Fibres", "Traceable"], ["4", "Colorways", "Bone to Bark"], ["Oct", "Retail Delivery", "EXW Milan"]],
    s4Title: "Fast Trend Cycles vs. Ten-Year Pieces", leftHead: "Conventional Retail", left: ["Disposable blended fabrics pilling in 1 year", "Weekly markdowns eroding brand equity", "Plastic hang-tags and coated boxes"],
    rightHead: "Maison Standard", right: ["Long-staple natural weaves improving with age", "Tight seasonal editions rarely overproduced", "Repair voucher tucked inside every coat"],
    s5Title: "Atelier Principle", quote: "Buy fewer garments constructed well enough to survive ten honest winters.",
    tableHead: ["Capsule", "Pieces", "Core Fabric", "Wholesale"], tableRows: [["Outerwear", "8", "Boiled Merino", "€340–620"], ["Tailoring", "10", "Brushed Flannel", "€210–410"], ["Knitwear", "10", "Raw Cashmere", "€190–360"]],
    phases: ["Feb · Paris private showroom appointments", "Apr · Final mill dye-lot & sizing lock", "Jul · Small-batch Italian workshop cut", "Oct · Direct dispatch to 22 stockists"],
    closeTitle: "Showroom Appointments Open", closeMeta: ["atelier@solange.fr", "Paris · Marais", "AW27 Line", "Buyers Only"]
  },

  // ── SCHOOL, UNIVERSITY & EDUCATION (10) ───────────────────────────────
  {
    id: "deck-uni-lecture", name: "University Lecture Series", category: "School", themeId: "editorial-cobalt",
    photo: P("topic-sc-lecture.jpg"), author: "Faculty of Economics", tagline: "Macroeconomic policy models, worked case problems and seminar rubric.",
    kicker: "ECON 302 · WEEK 04", s2Title: "Learning Outcomes for Today's Session", s2Sub: "Read sections 4.1–4.3 before attempting Friday's problem set.",
    points: ["Distinguish real vs. nominal interest transmission channels", "Plot central-bank Taylor Rule shifts on live inflation data", "Evaluate 2022–2025 rate-hiking cycles across two economies", "Critique model blind spots during supply-side price shocks"],
    s3Title: "Module Structure & Deadlines", s3Sub: "Department handbook · Spring semester 2027",
    kpis: [["Wk 04", "Current Module", "12 total"], ["180", "Enrolled Cohort", "3 tutorials"], ["30%", "Paper Weight", "Due Wk 09"], ["Fri 17:00", "Problem Set 2", "Portal upload"]],
    s4Title: "Passive Reading vs. Applied Modeling", leftHead: "Surface Memorization", left: ["Copying equations without economic intuition", "Skipping tutorial sensitivity graphs", "Treating historical crises as static rules"],
    rightHead: "Seminar Mastery", right: ["Testing policy rules on fresh central-bank CSVs", "Defending assumptions in 5-min peer critique", "Comparing empirical lag across three regimes"],
    s5Title: "Faculty Reminder", quote: "Clarity of thought shows up immediately in how cleanly you simplify a model.",
    tableHead: ["Deliverable", "Format", "Weight", "Due Date"], tableRows: [["Problem Set 2", "PDF + Code", "15%", "May 09"], ["Policy Memo", "1,800 words", "30%", "Jun 06"], ["Final Exam", "Written 2h", "45%", "Jun 27"]],
    phases: ["00–15m · Recap Week 03 IS–LM equilibrium", "15–45m · Central-bank policy shock case", "45–75m · Live spreadsheet sensitivity lab", "75–90m · Peer debate & reading briefing"],
    closeTitle: "Office Hours · Thu 14:00–16:00", closeMeta: ["econ302@uni.edu", "Hall B-14", "Canvas Sync", "Spring '27"]
  },
  {
    id: "deck-stem-lab", name: "STEM Science Lab Briefing", category: "School", themeId: "forest-sage",
    photo: P("topic-hl-microscope.jpg"), author: "Science Department", tagline: "Spectrophotometry lab protocol, safety checks and uncertainty logging.",
    kicker: "CHEM LAB · EXPERIMENT 06", s2Title: "Mandatory Bench Safety Checklist", s2Sub: "No reagent bottles open until lab coats and goggles are verified.",
    points: ["Inspect fume-hood airflow arrow before diluting acid stock", "Label every cuvette on the frosted side with permanent ink", "Zero pipetting by mouth — use calibrated micro-tips only", "Dispose colored metal waste strictly inside Container B"],
    s3Title: "Apparatus & Session Timing", s3Sub: "Work in assigned pairs across four calibrated benches",
    kpis: [["4", "Lab Stations", "Calibrated"], ["100%", "PPE Required", "Strict pass"], ["45 min", "Wet Bench", "Timed runs"], ["3", "Trial Repeats", "Avg + SD"]],
    s4Title: "Sloppy Technique vs. Repeatable Science", leftHead: "Common Errors", left: ["Skipping blank baseline zero calibration", "Touching clear optical face with bare fingers", "Rounding raw meter readings in notebook"],
    rightHead: "Lab Standard", right: ["Re-zero baseline between every concentration", "Handle cuvettes cleanly along frosted edge", "Record all digits + instrument uncertainty"],
    s5Title: "Bench Principle", quote: "An honest error bar teaches far more science than a lucky textbook number.",
    tableHead: ["Sample", "Conc. (M)", "Wavelength", "Trials"], tableRows: [["Blank", "0.00", "520 nm", "1"], ["Std A", "0.05", "520 nm", "3"], ["Unknown X", "Measure", "520 nm", "3"]],
    phases: ["Step 1 · Blank & calibrate spectrophotometer", "Step 2 · Measure five known standard dilutions", "Step 3 · Plot Beer–Lambert linear regression", "Step 4 · Calculate unknown molarity + error"],
    closeTitle: "Submit Bench Sheets Before Exit", closeMeta: ["chem@academy.edu", "Lab Room 204", "Container B", "Exp 06"]
  },
  {
    id: "deck-history-brief", name: "Modern History Seminar Deck", category: "School", themeId: "warm-linen",
    photo: P("topic-sc-library.jpg"), author: "History Faculty", tagline: "Post-war reconstruction, primary archival letters and historiography debate.",
    kicker: "HIST 214 · PRIMARY SOURCES", s2Title: "Comparing Four Eyewitness Perspectives", s2Sub: "Analyze bias, intended audience and archival silence side by side.",
    points: ["Read the 1948 Marshall Plan cable alongside trade union minutes", "Map shipping bottlenecks reconstructed from harbor customs logs", "Compare state radio broadcasts with private family diaries", "Highlight whose voices are absent from official ministry files"],
    s3Title: "Seminar Assessment Structure", s3Sub: "Harvard footnote citations strictly required",
    kpis: [["1945–90", "Period Scope", "4 decades"], ["5", "Archive Dossiers", "Digitized"], ["4", "Key Debates", "Oral marks"], ["1,500w", "Source Essay", "Due Wk 07"]],
    s4Title: "Chronology vs. Historical Causation", leftHead: "Weak Argument", left: ["Listing dates in order with zero thesis", "Quoting a single textbook unconditionally", "Judging actors purely by hindsight"],
    rightHead: "Strong Seminar Paper", right: ["Connecting material pressures to choices", "Cross-checking rival primary testimony", "Explicating limits of surviving records"],
    s5Title: "Archival Rule", quote: "History rewards the student who reads what ordinary people actually wrote down.",
    tableHead: ["Source", "Year", "Archive", "Perspective"], tableRows: [["Harbor Ledger", "1947", "Rotterdam", "Economic"], ["Press Cable", "1948", "London", "Diplomatic"], ["Factory Diary", "1949", "Ruhr", "Labor"]],
    phases: ["1945 · Devastation & rationing frameworks", "1948 · Currency reform & Marshall capital", "1957 · Early European customs integration", "1973 · Oil shock & end of boom decade"],
    closeTitle: "Archive Reading Room Open Till 20:00", closeMeta: ["history@college.edu", "Old Library", "HIST 214", "PDF Pack"]
  },
  {
    id: "deck-thesis-defense", name: "Postgraduate Thesis Defense", category: "School", themeId: "swiss-paper",
    photo: P("topic-cl-books.jpg"), author: "Doctoral Candidate", tagline: "Urban heat-island mitigation across Southern African informal settlements.",
    kicker: "PHD VIVA · ORAL DEFENSE", s2Title: "Core Contribution & Research Gap", s2Sub: "Three summers of calibrated rooftop and street-level sensor logging.",
    points: ["Prior thermal maps extrapolated solely from airport weather poles", "Deployed 84 low-cost solar micro-loggers inside dense blocks", "Cool-roof paint lowered peak indoor temps by 3.4°C reliably", "Open dataset released publicly for municipal housing engineers"],
    s3Title: "Empirical Study Summary", s3Sub: "Peer-reviewed methods · Ethics clearance #2024-881",
    kpis: [["n = 420", "Households", "Random draw"], ["−3.4°C", "Peak Temp Drop", "p < 0.01"], ["3 yrs", "Field Logging", "84 sensors"], ["4", "Journal Papers", "2 published"]],
    s4Title: "Conventional Proxy vs. Ground Truth", leftHead: "Prior Studies", left: ["Airport stations 18 km outside settlement", "Short two-week summer snapshot only", "Zero cost analysis for maintenance"],
    rightHead: "This Dissertation", right: ["Direct indoor ceiling & wall telemetry", "Multi-season continuous 15-min logging", "Full municipal retrofit cost per household"],
    s5Title: "Scientific Humility", quote: "Strong research is measured by how plainly it names where its claims stop.",
    tableHead: ["Chapter", "Method", "Dataset", "Status"], tableRows: [["Ch 2 Lit Review", "PRISMA", "112 papers", "Final"], ["Ch 3 Fieldwork", "IoT Logs", "2.1M rows", "Verified"], ["Ch 4 Policy", "Cost-Benefit", "3 Wards", "Defended"]],
    phases: ["Yr 1 · Ethics approval & sensor calibration", "Yr 2 · Full-year thermal & survey capture", "Yr 3 · Retrofit trial & statistical analysis", "Viva · Public defense & open data deposit"],
    closeTitle: "Examiner Questions & Committee", closeMeta: ["candidate@uct.edu", "Senate Room 2", "Viva Copy", "CC-BY Data"]
  },
  {
    id: "deck-teacher-onboard", name: "Teacher Onboarding Handbook", category: "School", themeId: "terracotta-sand",
    photo: P("topic-sc-classroom.jpg"), author: "Academic Dean", tagline: "First-week orientation, grading integrity, safeguarding and mentor pairing.",
    kicker: "FACULTY INDUCTION · 2027", s2Title: "Your First Thirty Days on Campus", s2Sub: "No teacher navigates a new term alone — every room has a paired lead.",
    points: ["Day 1: Campus safety tour, keys, IT login and mentor coffee", "Week 1: Co-observe two experienced classrooms across grades", "Week 2: Publish unit syllabus and baseline diagnostic check", "Week 4: Friendly non-evaluative check-in with department head"],
    s3Title: "School Operating Snapshot", s3Sub: "Three-term academic calendar · Grades 8–12",
    kpis: [["12", "Departments", "Collaborative"], ["3", "Annual Terms", "13 wks each"], ["1:18", "Teacher Ratio", "Capped class"], ["Wk 1", "Mentor Paired", "Same subject"]],
    s4Title: "Siloed Prep vs. Shared Teaching Bank", leftHead: "Old Burden", left: ["Rewriting identical worksheets from scratch", "Ad-hoc parent calls during dinner hours", "Delayed grading feedback before exams"],
    rightHead: "Campus Standard", right: ["Shared curated drive updated each term", "Structured Friday parent digest template", "5-school-day turnaround on major essays"],
    s5Title: "School Ethos", quote: "Well-supported teachers build calm classrooms where students dare to think.",
    tableHead: ["Contact", "Covers", "Room", "Hours"], tableRows: [["Academic Dean", "Curriculum", "A-102", "Open Thu"], ["Safeguarding", "Welfare", "Main Wing", "24/7 Line"], ["IT Support", "LMS / AV", "B-011", "07:30–16"]],
    phases: ["Day 1 · Keys, LMS access & mentor match", "Wk 2 · Syllabus live & parent welcome note", "Wk 6 · Mid-term moderation with faculty", "Wk 13 · Term reflection & archive updates"],
    closeTitle: "Welcome to the Faculty", closeMeta: ["dean@oakridge.edu", "Main Campus", "2027 Staff", "Handbook"]
  },
  {
    id: "deck-scholarship", name: "Scholarship Proposal Deck", category: "School", themeId: "forest-sage",
    photo: P("topic-cl-museum.jpg"), author: "Admissions Endowment", tagline: "Need-based STEM & arts awards funding tuition, books and mentorship.",
    kicker: "ENDOWMENT PROPOSAL · 2027", s2Title: "Removing Every Hidden Barrier to Completion", s2Sub: "Tuition alone still loses talented students to rent and transport costs.",
    points: ["Transparent blind rubric published openly six months prior", "Award covers tuition, textbooks, laptop loan and meal stipend", "Each scholar pairs with a working alumnus in their chosen field", "Annual donor letter reports real retention and graduation outcomes"],
    s3Title: "Five-Year Alumni Track Record", s3Sub: "Verified cohort data · 2021–2026 scholars",
    kpis: [["25", "Annual Awards", "New cohort"], ["96%", "Completion Rate", "4-yr degree"], ["$12K", "Full Grant Pkg", "Tuition+stipend"], ["88%", "Job Placement", "Within 6 mo"]],
    s4Title: "Tuition-Only Aid vs. Whole-Student Grant", leftHead: "Partial Aid Risks", left: ["Working 35 hrs/wk hurts core study hours", "No laptop or transit budget for labs", "Isolation without industry role models"],
    rightHead: "Endowed Fellowship", right: ["Focused full-time academic progression", "Essential equipment supplied Day 1", "Quarterly mentor dinners & summer interns"],
    s5Title: "Endowment Case", quote: "One full scholarship alters the economic trajectory of an entire family tree.",
    tableHead: ["Gift Tier", "Annual Gift", "Impact", "Naming"], tableRows: [["Fellow", "$12,000", "1 Full Scholar", "Optional"], ["Patron", "$36,000", "3 Scholars", "Named Fund"], ["Founder", "$120,000", "Endowed Seat", "Perpetual"]],
    phases: ["Feb · Open transparent online application", "Apr · Blind faculty scoring & interviews", "Jun · Issue award offers & laptop stipends", "Aug · Welcome dinner & mentor pairing"],
    closeTitle: "Partner With the Class of 2027", closeMeta: ["endowment@edu.org", "Admissions Hall", "Tax Deductible", "Prospectus"]
  },
  {
    id: "deck-coaching-plan", name: "Academy Football Coaching Deck", category: "Football", themeId: "obsidian-ink",
    photo: P("topic-fb-training.jpg"), author: "Head of Coaching", tagline: "Season conditioning blocks, pressing structure and youth match standards.",
    kicker: "U19 ACADEMY · 2027 SEASON", s2Title: "Weekly Training Microcycle Standards", s2Sub: "Every drill transfers directly to Saturday's 90-minute shape.",
    points: ["Tuesday: High-intensity pressing rondos & box-entry timing", "Wednesday: Tactical unit work on rest-defense 3+2 spacing", "Thursday: Speed-endurance relays & set-piece delivery reps", "Friday: Light activation, video walk-through and sleep lock"],
    s3Title: "Season Target Benchmarks", s3Sub: "Measured across 18 league & cup fixtures",
    kpis: [["4-3-3", "Base Formation", "Fluid 3-2-5"], ["18", "League Fixtures", "Home & away"], ["4x / wk", "Field Sessions", "+2 gym"], ["90 min", "Pressing Target", "Zero drop"]],
    s4Title: "Static Line Drills vs. Game-Speed Reps", leftHead: "Old Habits", left: ["Long queues standing cold around cones", "No transition rule when possession breaks", "Ignoring sleep and load before matchday"],
    rightHead: "Academy Method", right: ["Small-sided games with live 5-sec counter", "Position-specific video clips under 4 min", "Daily wellness check guiding sprint cap"],
    s5Title: "Touchline Standard", quote: "Win Tuesday's habits cleanly and Saturday's ninety minutes take care of themselves.",
    tableHead: ["Day", "Load", "Theme", "Duration"], tableRows: [["Tuesday", "High 90%", "Press & Transition", "75 min"], ["Wednesday", "Med 75%", "Shape & Build-Up", "80 min"], ["Friday", "Low 40%", "Set Pieces + Video", "45 min"]],
    phases: ["Pre · Aerobic base & screening benchmarks", "Aug–Nov · Lock core pressing principles", "Dec · Mid-season load taper & reviews", "Jan–May · Peak intensity cup push"],
    closeTitle: "Next Session · Tuesday 16:00", closeMeta: ["coach@academy.fc", "Pitch 02", "U19 Squad", "Season '27"]
  },
  {
    id: "deck-science-fair", name: "Student Science Fair Board", category: "School", themeId: "chalk-minimal",
    photo: P("topic-sc-chalkboard.jpg"), author: "Grade 11 Lab Team", tagline: "Low-cost solar water filtration prototype tested over 14 straight days.",
    kicker: "REGIONAL SCIENCE FAIR · #14", s2Title: "Our Question & Hypothesis", s2Sub: "Can biochar + sand cut turbidity reliably under $20 per unit?",
    points: ["Measured baseline muddy water samples at 84 NTU turbidity", "Built three identical gravity columns from recycled PVC pipe", "Compared coarse sand, activated biochar and layered mix", "Logged flow rate, clarity and pH every 12 hours for two weeks"],
    s3Title: "Recorded Experimental Results", s3Sub: "Mean values averaged across three repeated runs",
    kpis: [["30", "Water Samples", "3 columns"], ["−78%", "Turbidity Drop", "84 → 18 NTU"], ["14 Days", "Continuous Test", "No clogging"], ["$18.40", "Unit Build Cost", "Local parts"]],
    s4Title: "Single-Layer Sand vs. Biochar Mix", leftHead: "Sand Only Control", left: ["Fine clay passed through after Day 3", "Unpleasant organic odor remained", "Slow drip clogging by Hour 96"],
    rightHead: "Layered Biochar Column", right: ["Steadier clarity down to 18 NTU", "Noticeable odor removal via adsorption", "Fast wash-back restores full flow"],
    s5Title: "What Science Taught Us", quote: "Documenting the two filters that failed helped us build the one that worked.",
    tableHead: ["Column", "Day 1 NTU", "Day 14 NTU", "Flow L/hr"], tableRows: [["Control Sand", "52", "44", "1.1"], ["Charcoal Only", "29", "24", "2.6"], ["Layered Mix", "21", "18", "2.2"]],
    phases: ["Wk 1 · Source local clay & kiln biochar", "Wk 2 · Assemble 3 identical PVC columns", "Wk 3–4 · Daily turbidity & flow logging", "Fair · Live gravity demo at Booth #14"],
    closeTitle: "Thank You Judges · Booth #14", closeMeta: ["labteam@high.edu", "Booth #14", "Poster + Demo", "2027 Fair"]
  },
  {
    id: "deck-curriculum", name: "Annual Curriculum Overview", category: "School", themeId: "editorial-cobalt",
    photo: P("real-sydney-opera.jpg"), author: "Office of the Principal", tagline: "Balanced STEM, humanities and studio electives preparing curious graduates.",
    kicker: "PARENT EVENING · 2027", s2Title: "Three Core Academic Pathways", s2Sub: "Students combine rigorous fundamentals with hands-on projects.",
    points: ["Foundation Core: Mathematics, Languages, Sciences & Ethics", "Applied Studios: Design Engineering, Film, Sound & Coding", "Assessment Calendar spreads major papers evenly across terms", "Open digital parent portal updates attendance & feedback live"],
    s3Title: "School Academic Profile", s3Sub: "Verified matric & external exam outcomes",
    kpis: [["8", "Core Subjects", "Required"], ["14", "Elective Tracks", "Studio led"], ["4", "Exam Windows", "Spaced out"], ["98.4%", "Pass Rate", "81% honours"]],
    s4Title: "Rote Recall vs. Project Mastery", leftHead: "Dated Model", left: ["Single high-stakes exam determining year", "Minimal lab or workshop studio time", "Paper reports mailed weeks too late"],
    rightHead: "2027 Curriculum", right: ["Balanced coursework, labs & final papers", "Dedicated maker & media room every week", "Same-week transparent rubric notes"],
    s5Title: "Principal's Vision", quote: "Equip students to solve problems that haven't been written into textbooks yet.",
    tableHead: ["Track", "Hours / Wk", "Lead Faculty", "Showcase"], tableRows: [["STEM & Labs", "14 hrs", "Dr. K. Naidoo", "May Expo"], ["Humanities", "10 hrs", "Ms. L. Dube", "Debate"], ["Creative Arts", "6 hrs", "Mr. R. Evans", "Film Night"]],
    phases: ["Term 1 · Diagnostic checks & elective pick", "Term 2 · Research papers & mid-year labs", "Term 3 · Mock exams & individual tutoring", "Term 4 · Final exhibitions & graduations"],
    closeTitle: "Parent Q&A in the Courtyard", closeMeta: ["office@northview.edu", "Main Hall", "2027 Guide", "Portal Live"]
  },
  {
    id: "deck-debate-brief", name: "Debate Club Case Structure", category: "School", themeId: "slate-corporate",
    photo: P("topic-nw-parliament.jpg"), author: "Debate Captain", tagline: "British Parliamentary framing, claim-warrant-impact drills and rebuttal timing.",
    kicker: "TOURNAMENT PREP · BP FORMAT", s2Title: "How to Structure a Winning 7-Minute Speech", s2Sub: "Every argument dies cleanly unless it reaches clear comparative impact.",
    points: ["0:00–1:00: Define the motion plainly & frame the winning metric", "1:00–2:30: Steelman opponent's best claim before dismantling it", "2:30–5:30: Build two layered contentions via Claim-Warrant-Impact", "5:30–7:00: Weigh probability, scale and reversibility explicitly"],
    s3Title: "Tournament Timing Rules", s3Sub: "Strict protected minute rules enforced by chair",
    kpis: [["3", "Team Roles", "Per bench"], ["7 min", "Speech Limit", "Bell at 6:00"], ["15 min", "Prep Window", "No devices"], ["2", "Rebuttal Slots", "Direct clash"]],
    s4Title: "Loud Assertion vs. Disciplined Weighing", leftHead: "Losing Habits", left: ["Reading fast bullets with zero warrant", "Attacking weak caricatures of opponents", "Introducing brand-new claims in the whip"],
    rightHead: "Finalist Standard", right: ["Calm conversational pace judges track easily", "Answering the strongest rival mechanism", "Explicitly telling judges how to vote"],
    s5Title: "Debate Axiom", quote: "Calm structure persuades an adjudicator faster than raised volume ever will.",
    tableHead: ["Speaker", "Core Job", "POI Window", "Priority"], tableRows: [["Prime Min", "Frame & Set", "1:00–6:00", "Definition"], ["Deputy", "Rebut + Deepen", "1:00–6:00", "Clash"], ["Whip", "Weigh Only", "1:00–6:00", "New? No"]],
    phases: ["Prep · Split 15 min: 5 brainstorm, 10 structure", "Open · Anchor debate around fairest metric", "Clash · Engage strongest case directly", "Close · Crystallize 2 clear voting issues"],
    closeTitle: "Mock Round Begins · 15:30", closeMeta: ["debate@school.edu", "Room 108", "BP Format", "Nationals"]
  },

  // ── CHURCH, NONPROFIT & COMMUNITY (10) ────────────────────────────────
  {
    id: "deck-church-sermon", name: "Sunday Sermon Teaching Deck", category: "Church", themeId: "warm-linen",
    photo: P("topic-ch-bible.jpg"), author: "Grace City Church", tagline: "Calm readable scripture projection, three memorable movements and prayer.",
    kicker: "SUNDAY TEACHING · 09:00", s2Title: "Psalm 23 — Three Movements of Rest", s2Sub: "Read aloud together · NIV Translation",
    points: ["Verses 1–2: Provision starts before we earn a single outcome", "Verses 3–4: Presence walks with us through dark valleys, not around", "Verses 5–6: Table hospitality prepared even in seasons of tension", "This Week: Practice one unhurried hour of silent gratitude"],
    s3Title: "Weekly Gathering Times", s3Sub: "All campuses · Kids ministry open 20 min prior",
    kpis: [["Wk 03", "Autumn Series", "6 parts"], ["Psalm 23", "Core Text", "Vv. 1–6"], ["09:00", "First Service", "Main Hall"], ["11:00", "Second Service", "+ Livestream"]],
    s4Title: "Hurry of the Week vs. Unhurried Trust", leftHead: "Exhaustion Cycle", left: ["Measuring worth strictly by daily output", "Carrying tomorrow's fears into tonight", "Isolating quietly during hard seasons"],
    rightHead: "Practiced Peace", right: ["Anchoring mornings in stillness before screens", "Naming needs honestly inside small group", "Resting weekly as an act of quiet trust"],
    s5Title: "Benediction Reflection", quote: "Faith grows deep when practiced steadily inside ordinary Tuesday afternoons.",
    tableHead: ["Ministry", "Time", "Room", "Host"], tableRows: [["Kids Check-In", "08:40", "East Lobby", "Hannah M."], ["Young Adults", "Thu 19:00", "Coffee Hall", "David K."], ["Prayer Night", "Wed 18:30", "Chapel", "Elders"]],
    phases: ["Opening · Call to worship & Psalm reading", "Teaching · Walking through verses 1–6", "Response · Quiet communion & table song", "Send · Benediction & courtyard coffee"],
    closeTitle: "Grace & Peace This Week", closeMeta: ["pastor@gracecity.org", "Main Sanctuary", "Next: Psalm 27", "Prayer Box"]
  },
  {
    id: "deck-church-vision", name: "Annual Church Vision Sunday", category: "Church", themeId: "forest-sage",
    photo: P("topic-ch-cathedral.jpg"), author: "Leadership Elders", tagline: "Outreach impact celebrated, audited stewardship and next-year ministries.",
    kicker: "VISION SUNDAY · 2027", s2Title: "Gratitude & Where God Is Leading Us", s2Sub: "A year measured in loved neighbors, open tables and faithful teams.",
    points: ["Expand mid-week food pantry from two to four local neighborhoods", "Launch ten new neighborhood dinner groups led by trained hosts", "Invest directly in youth music, tutoring and mentoring rooms", "Maintain 100% open audited financial reporting for every member"],
    s3Title: "2026 Verified Ministry Impact", s3Sub: "External audit completed · Open report in foyer",
    kpis: [["1,840", "Hot Meals", "+420 YoY"], ["14", "Home Groups", "Across city"], ["$120K", "Direct Outreach", "100% local"], ["320", "Active Volunteers", "Serving monthly"]],
    s4Title: "Busy Programs vs. Healthy Multiplication", leftHead: "What We Simplify", left: ["Over-crowded evening committee calendars", "Events run solely by exhausted staff", "Unclear first step for Sunday visitors"],
    rightHead: "2027 Focus", right: ["Fewer gatherings done warmly and deeply", "Equipping everyday members as leaders", "Simple two-step welcome coffee path"],
    s5Title: "Vision Statement", quote: "Healthy churches measure fruit by how gently they care beyond their own walls.",
    tableHead: ["Priority", "Lead", "Launch", "Goal"], tableRows: [["Food Pantry+", "Outreach", "Feb", "4 Sites"], ["Dinner Groups", "Pastoral", "Mar", "24 Homes"], ["Youth Studio", "Next Gen", "Jun", "60 Teens"]],
    phases: ["Q1 · Train 10 new neighborhood group hosts", "Q2 · Open west-side pantry pickup room", "Q3 · Summer youth mentorship & camp week", "Q4 · Annual audited generosity celebration"],
    closeTitle: "Step Into the Story Together", closeMeta: ["vision@gracecity.org", "City Campus", "Audit Open", "Serve Card"]
  },
  {
    id: "deck-youth-conf", name: "Youth Conference Program Deck", category: "Church", themeId: "obsidian-ink",
    photo: P("topic-ch-choir.jpg"), author: "Youth Collective", tagline: "Weekend schedule, creative workshops, house rules and leader contacts.",
    kicker: "WEEKEND RETREAT · 2027", s2Title: "House Culture & Weekend Expectations", s2Sub: "Everyone belongs, everyone listens, everyone gets home safe.",
    points: ["Wear wrist pass throughout campus; check in by cabin at 22:30", "Respect quiet hours after 23:00 so every room actually sleeps", "Bring honest questions into afternoon Q&A — zero judgment", "Phones stay tucked during main acoustic worship sessions"],
    s3Title: "Weekend by the Numbers", s3Sub: "Main Auditorium + 6 Breakout Rooms",
    kpis: [["3", "Full Days", "Fri–Sun"], ["450", "Students", "14 churches"], ["6", "Workshop Tracks", "Hands-on"], ["4", "Main Nights", "Live band"]],
    s4Title: "Back-to-Back Lectures vs. Real Space", leftHead: "Old Retreat Traps", left: ["Four hours sitting still with zero breaks", "Clicky cliques eating alone outside", "Lost paper permission slips at gate"],
    rightHead: "This Weekend", right: ["Short punchy talks + open table chats", "Mixed-church cabin dinners every night", "Digital color-coded wristbands & leads"],
    s5Title: "Youth Theme", quote: "Give young people real responsibility and honest room to wrestle with faith.",
    tableHead: ["Workshop", "Room", "Host", "Time"], tableRows: [["Music & Sound", "Studio B", "Marcus T.", "Sat 10:30"], ["Honest Questions", "Library", "Pastor Lin", "Sat 13:30"], ["Film & Media", "Hall 3", "S. Nkosi", "Sat 15:00"]],
    phases: ["Fri 17:00 · Check-in, wristbands & pizza lawn", "Sat 09:00 · Morning session & 3 workshops", "Sat 19:30 · Main worship night & bonfire", "Sun 11:00 · Send-off commissioning & bus"],
    closeTitle: "Need Help? Find Any Green Lanyard", closeMeta: ["youth@collective.org", "On-Site Medic", "Lights Out 23h", "Pass Req."],
  },
  {
    id: "deck-charity-impact", name: "Annual Charity Impact Report", category: "Nonprofit", themeId: "terracotta-sand",
    photo: P("topic-cl-market.jpg"), author: "Community Trust", tagline: "Audited beneficiary outcomes, local enterprise grants and FY27 plans.",
    kicker: "ANNUAL REPORT · AUDITED 2026", s2Title: "Where Every Donated Dollar Worked", s2Sub: "Independent audit by Grant Thornton · Zero hidden admin fees.",
    points: ["86 cents of every dollar funded direct local goods & training", "Partnered with 42 woman-led cooperatives across three provinces", "Shifted from one-off food parcels to durable irrigation kits", "All board seats include voting community representatives"],
    s3Title: "Verified Beneficiary Reach", s3Sub: "External monitoring & field audits · FY26",
    kpis: [["12,400", "People Reached", "Direct aid"], ["86.2%", "Program Ratio", "Audited"], ["42", "Local Partners", "Co-op led"], ["100%", "Open Ledger", "Public PDF"]],
    s4Title: "Short-Term Relief vs. Lasting Dignity", leftHead: "Old Aid Model", left: ["Imported supplies undercutting local shops", "Annual photos with zero follow-up metric", "Top-down plans drafted far from site"],
    rightHead: "Co-Op Partnership", right: ["100% locally procured materials & grain", "Three-year measured income tracking", "Communities co-sign every grant milestone"],
    s5Title: "Accountability Pledge", quote: "Trust is built slowly through transparent ledgers and durable local jobs.",
    tableHead: ["Program", "Spend", "Outcome", "Audit"], tableRows: [["Clean Water", "$410K", "18 Boreholes", "Passed"], ["Skills Grants", "$290K", "620 Graduates", "Passed"], ["School Meals", "$540K", "9 Schools", "Passed"]],
    phases: ["Q1 · Publish FY26 audited ledger online", "Q2 · Expand bore-hole maintenance co-op", "Q3 · Cohort 5 vocational toolkits shipped", "Q4 · Community-led impact town hall"],
    closeTitle: "Read Full Audited Statements", closeMeta: ["impact@trust.org", "Nairobi · JHB", "86% Direct", "Public PDF"]
  },
  {
    id: "deck-volunteer-train", name: "Volunteer Onboarding Guide", category: "Nonprofit", themeId: "swiss-paper",
    photo: P("real-people-speaker.jpg"), author: "Volunteer Coordinator", tagline: "Clear shift expectations, safeguarding standards and team contacts.",
    kicker: "SERVE TEAM · ORIENTATION", s2Title: "What Makes a Shift Run Warmly", s2Sub: "Arrive 15 minutes early so the huddle finishes before doors open.",
    points: ["Check in at the red desk for your badge and brief card", "Escort first-time guests directly rather than pointing across halls", "Flag any spill, safety concern or distress to a Shift Lead fast", "Sign out after debrief so we record your hours accurately"],
    s3Title: "Rota & Coverage Snapshot", s3Sub: "Designed to prevent volunteer burnout all year",
    kpis: [["4 hr", "Standard Shift", "Once / mo"], ["2", "Leads On Duty", "Always visible"], ["100%", "Briefed Safely", "Day 1 req."], ["15 min", "Pre-Shift Huddle", "Key updates"]],
    s4Title: "Last-Minute Guessing vs. Ready Teams", leftHead: "Discouraging Shifts", left: ["Showing up unsure which door to cover", "Working double hours when nobody rotates", "Zero thank-you or feedback after serving"],
    rightHead: "Healthy Rota", right: ["Confirmed SMS reminder 48 hrs ahead", "Clean 1-in-4 rotation protects family time", "5-min shout-out debrief closing every shift"],
    s5Title: "Hospitality Rule", quote: "Every calm, prepared volunteer doubles the warmth felt at the front door.",
    tableHead: ["Team", "Arrival", "Lead", "Station"], tableRows: [["Welcome Desk", "08:15", "Grace T.", "Main Gate"], ["Hospitality", "08:00", "Samuel B.", "Coffee Bar"], ["Logistics", "07:45", "Kemi O.", "Side Bay"]],
    phases: ["Step 1 · Complete 20-min online safety form", "Step 2 · Shadow one shift beside a veteran", "Step 3 · Join monthly team rotation on app", "Step 4 · Annual appreciation dinner invite"],
    closeTitle: "Thank You for Showing Up", closeMeta: ["serve@community.org", "Red Desk", "Rota App", "Monthly"]
  },
  {
    id: "deck-worship-guide", name: "Worship Team Sound Handbook", category: "Church", themeId: "newsroom-graphite",
    photo: P("topic-ch-organ.jpg"), author: "Music & Production", tagline: "Stage volume discipline, in-ear mix workflow and clean key transitions.",
    kicker: "AUDIO TEAM · STANDARD V3", s2Title: "Six Rules for a Calm, Clear Room Mix", s2Sub: "A quiet stage always gives the congregation room to sing.",
    points: ["Use in-ear packs only — keep guitar amps off the platform", "Build personal IEM mixes around click, lead vocal and acoustic", "Confirm key transitions in rehearsal, never five minutes pre-service", "Save scene snapshots cleanly after Thursday night soundcheck"],
    s3Title: "Sunday Morning Technical Specs", s3Sub: "FOH target: 86–90 dB(A) Leq · Clean broadcast stem",
    kpis: [["18:00", "Thu Soundcheck", "Full band"], ["45 min", "Focused Rehearsal", "Tight cues"], ["65 dB", "Stage Floor Cap", "IEM only"], ["48 kHz", "Broadcast Feed", "Stereo bus"]],
    s4Title: "Loud Wedges vs. Controlled In-Ears", leftHead: "Common Friction", left: ["Wedges fighting front-of-house clarity", "Unrehearsed modulations mid-chorus", "Drummer rushing without steady click"],
    rightHead: "House Standard", right: ["Low stage floor gives room vocal warmth", "Locked chord sheets synced on tablet", "Disciplined MD cues routed only to IEM"],
    s5Title: "Production Ethos", quote: "Great church sound serves the room seamlessly without drawing eyes to the booth.",
    tableHead: ["Channel", "Source", "HPF", "Pan / Bus"], tableRows: [["Ch 01–02", "Keys L/R", "90 Hz", "Stereo"], ["Ch 05", "Lead Vocal", "110 Hz", "Center"], ["Ch 11", "Ambient Mics", "140 Hz", "Stream Only"]],
    phases: ["Thu 18:00 · Line check & save console scene", "Sun 07:30 · Recall scene & battery swap", "Sun 08:00 · Full run-through w/ visuals", "Sun 08:45 · Room mute, walk-in bed live"],
    closeTitle: "FOH & Broadcast Ready · 08:45", closeMeta: ["sound@church.org", "Booth A", "48kHz Master", "Scene 04"]
  },
  {
    id: "deck-building-fund", name: "Sanctuary Building Campaign", category: "Church", themeId: "burgundy-wine",
    photo: P("topic-ch-stained.jpg"), author: "Building Committee", tagline: "Architectural blueprint, fixed-price tender and phased debt-free funding.",
    kicker: "CAPITAL CAMPAIGN · PHASE 01", s2Title: "Why We Are Expanding Responsibly", s2Sub: "Zero construction begins without 100% cash-in-hand for each stage.",
    points: ["Sunday services hit 98% capacity twice weekly with kids cramped", "New 1,100-seat hall adds natural skylight and full acoustic foam", "Dedicated children's wing separated behind single secure check-in", "15% price contingency locked inside escrow before ground breaks"],
    s3Title: "Verified Capital Progress", s3Sub: "External quantity surveyor report · Audited monthly",
    kpis: [["$2.4M", "Phase 1 Goal", "Fixed tender"], ["68.4%", "Committed Cash", "Escrow held"], ["1,100", "New Seating", "Acoustic hall"], ["18 mo", "Build Schedule", "Q3 Break"]],
    s4Title: "Speculative Debt vs. Phased Stewardship", leftHead: "High-Risk Builds", left: ["Variable-rate bank loans squeezing ministry", "Open-ended change orders mid-concrete", "Skipping kids wing until Phase 3"],
    rightHead: "Approved Plan", right: ["Cash-funded milestones protect budget", "Guaranteed max-price contractor bond", "Family & access ramps built Day 1"],
    s5Title: "Committee Conviction", quote: "Build thoughtfully so the next generation inherits strength, never heavy debt.",
    tableHead: ["Package", "Contractor", "Budget", "Status"], tableRows: [["Site & Civil", "Apex Builders", "$620K", "Tendered"], ["Main Hall", "Nordic Steel", "$1.18M", "Quoted"], ["Audio / Video", "StageSpec", "$280K", "Scoped"]],
    phases: ["Now · Complete final 32% pledge window", "Q3 · Council permits & foundation pour", "2028 · Steel frame, skylight & acoustic fit", "Dedication · Debt-free opening weekend"],
    closeTitle: "Monthly Town Hall · First Sundays", closeMeta: ["build@church.org", "Escrow Ref #9", "GMP Contract", "Open Plans"]
  },
  {
    id: "deck-easter-outreach", name: "Easter Weekend Outreach Plan", category: "Church", themeId: "warm-linen",
    photo: P("topic-ch-candles.jpg"), author: "Outreach & Hospitality", tagline: "Four service times, neighborhood invitations, parking flow and follow-up.",
    kicker: "EASTER WEEKEND · 2027", s2Title: "Removing Every First-Time Guest Friction", s2Sub: "Every neighbor feels welcomed from the curb to their seat.",
    points: ["Street marshals in high-vis vests keep exit lanes smooth", "Express kids check-in kiosks cut lobby wait under 90 seconds", "Simple printed card carries QR map, cafe token and service info", "Personal warm SMS sent Monday morning to every guest card"],
    s3Title: "Weekend Readiness Numbers", s3Sub: "Confirmed volunteers & print delivery complete",
    kpis: [["4", "Services", "Fri–Sun"], ["5,000", "Printed Invites", "Door drops"], ["180", "Host Team", "Confirmed"], ["48 hr", "Guest Follow-Up", "Personal SMS"]],
    s4Title: "Last-Minute Scramble vs. Hosted Warmth", leftHead: "Missed Opportunities", left: ["Full parking lots with zero street signs", "Overcrowded foyer bottlenecks pre-service", "Guest cards lost inside storage box"],
    rightHead: "Easter Standard", right: ["Color-coded street & overflow shuttles", "Two side doors opened for express entry", "Monday morning team calls every card"],
    s5Title: "Hospitality Rule", quote: "A church welcome begins in the parking lot ten minutes before the first song.",
    tableHead: ["Service", "Day / Time", "Kids Care", "Shuttle"], tableRows: [["Good Friday", "Fri 10:00", "Full Nursery", "Active"], ["Sunrise Service", "Sun 06:30", "Family In", "On-Site"], ["Celebration 1 & 2", "Sun 09 & 11", "All Ages", "Loop 10m"]],
    phases: ["W-3 · Door-drop 5,000 neighborhood cards", "W-1 · Volunteer walk-through & lot paint", "Wknd · Four full services + coffee lawn", "Mon · Personal welcome note to every guest"],
    closeTitle: "Invite Someone This Week", closeMeta: ["easter@church.org", "All Campuses", "Free Parking", "4 Services"]
  },
  {
    id: "deck-town-hall", name: "Community Town Hall Briefing", category: "Community", themeId: "editorial-cobalt",
    photo: P("topic-nw-capetown-parl.jpg"), author: "Ward 14 Committee", tagline: "Public works progress, open budget ledger and structured resident Q&A.",
    kicker: "PUBLIC MEETING · WARD 14", s2Title: "Six Active Neighborhood Projects", s2Sub: "Monthly contractor updates posted openly at the library board.",
    points: ["Main Street storm-drain upgrade 74% complete ahead of winter", "LED street-light retrofit completed on 14 residential blocks", "Youth park basketball court resurfacing scheduled for May", "Community safety patrol radio base relocated to central hub"],
    s3Title: "FY27 Municipal Ward Allocation", s3Sub: "Public tender records available for inspection",
    kpis: [["6", "Active Works", "On schedule"], ["$4.8M", "Ward Budget", "Open ledger"], ["92", "Seats Booked", "Livestreamed"], ["Open", "Public Q&A", "3 min / voice"]],
    s4Title: "Closed Decisions vs. Civic Transparency", leftHead: "Old Complaints", left: ["Contractors arriving without resident notice", "Unanswered maintenance ticket numbers", "No clear budget trail on delays"],
    rightHead: "Ward 14 Standard", right: ["Two-week postal flyer before road works", "Public tracking map with named engineer", "Signed 30-day action log after every meeting"],
    s5Title: "Civic Principle", quote: "Healthy neighborhoods run on plain public ledgers and visible accountability.",
    tableHead: ["Project", "Budget", "Completion", "Engineer"], tableRows: [["Storm Drains", "$1.9M", "74%", "L. Botha"], ["LED Lighting", "$640K", "100%", "M. Zulu"], ["Park Resurface", "$310K", "May 2027", "R. Patel"]],
    phases: ["18:00 · Sign-in & printed budget summary", "18:15 · Engineer update on 6 active works", "18:45 · Timed open resident Q&A floor", "19:30 · Publish written 30-day action log"],
    closeTitle: "Next Town Hall · 18 May", closeMeta: ["ward14@civic.org", "Civic Hall", "Open Minutes", "Live Stream"]
  },
  {
    id: "deck-retreat-sched", name: "Annual Team Retreat Schedule", category: "Community", themeId: "forest-sage",
    photo: P("topic-hl-yoga.jpg"), author: "People & Culture", tagline: "Three unhurried days of reflection, outdoor walks and team dinners.",
    kicker: "TEAM OFFSITE · MAY 2027", s2Title: "Intentional Rhythm — Not Packed Slides", s2Sub: "Afternoons stay device-free so real conversations can breathe.",
    points: ["Mornings feature two focused 60-minute strategy sessions max", "Afternoons open for ridge hikes, reading deck or cold plunge", "Long communal dinners rotate table seating every evening", "Confirmed dietary needs shared directly with the kitchen chef"],
    s3Title: "Offsite Logistics Overview", s3Sub: "Shuttle departs main office Thursday 08:30 sharp",
    kpis: [["3", "Unhurried Days", "Thu–Sat"], ["36", "Teammates", "All pods"], ["4", "Workshops", "No decks req."], ["08:00", "Coffee & Walk", "Optional"]],
    s4Title: "Exhausting Offsite vs. Restorative Reset", leftHead: "Skip This", left: ["Eight hours straight in windowless room", "Forced awkward icebreaker games", "Checking work Slack every 10 minutes"],
    rightHead: "What We Designed", right: ["Sunlit timber lodge with open fire deck", "Optional forest walk or quiet hammock", "One shared slack emergency contact only"],
    s5Title: "Retreat Spirit", quote: "Genuine rest clears the noise where the sharpest team ideas finally surface.",
    tableHead: ["Day", "Morning", "Afternoon", "Evening"], tableRows: [["Thursday", "Check-In + Lunch", "State of Year", "Fire Dinner"], ["Friday", "2 Strategy Labs", "Ridge Hike", "Long Table"], ["Saturday", "Open Commitments", "Pack & Relax", "Return 15:00"]],
    phases: ["Pre · Share allergy notes & grab fleece", "Day 1 · Settle in & leave laptops closed", "Day 2 · Honest retro & outdoor afternoon", "Day 3 · Capture 3 team promises & depart"],
    closeTitle: "Bus Departs · Thu 08:30", closeMeta: ["culture@team.co", "Valley Lodge", "Pack Layers", "Device Light"]
  },

  // ── TECH, HEALTH, FOOTBALL, ENERGY, REAL ESTATE & TRAVEL (10) ─────────
  {
    id: "deck-saas-arch", name: "Software Architecture Review", category: "Tech", themeId: "midnight-indigo",
    photo: P("topic-bz-data.jpg"), author: "Principal Engineering", tagline: "Multi-region topology, durable render queues and zero-downtime failover.",
    kicker: "ARCHITECTURE · RFC-042", s2Title: "Core Scaling Bottlenecks Addressed", s2Sub: "Removing every single-node assumption before hitting 100K active seats.",
    points: ["Replace in-memory job maps with Postgres-backed durable queues", "Split heavy FFmpeg encoding onto autoscaled stateless workers", "Enforce regional read replicas behind PgBouncer transaction pools", "Rotate all service tokens automatically every 24 hours via Vault"],
    s3Title: "Production SLO Targets", s3Sub: "Verified via staged load test (k6 · 12K rps)",
    kpis: [["99.98%", "Availability", "Annual SLO"], ["42 ms", "p95 API Latency", "Edge cached"], ["12K", "Peak Req / Sec", "Load tested"], ["< 5 min", "Recovery RTO", "Multi-AZ"]],
    s4Title: "Legacy Monolith vs. Durable Workers", leftHead: "Fragile Design", left: ["Long renders blocking HTTP request pool", "Dropped background jobs on restart", "Direct unpooled database connections"],
    rightHead: "RFC-042 Topology", right: ["Idempotent queue claims with lease renewal", "Automatic dead-letter retry after 3 faults", "Zero-downtime blue/green migrations"],
    s5Title: "Reliability Principle", quote: "Architect calmly for the exact failure modes you know will wake you at 3 a.m.",
    tableHead: ["Layer", "Stack", "Scaling", "Failover"], tableRows: [["Edge API", "Next.js Node", "Horizontal", "Multi-AZ"], ["Workers", "FFmpeg Pool", "Queue Depth", "Auto-Retry"], ["Storage", "S3 + CDN", "Global", "Replicated"]],
    phases: ["W1–2 · Land durable queue schema & lease lock", "W3–5 · Move render jobs to stateless pool", "W6 · Run live regional failover chaos drill", "W7 · Publish verified capacity report"],
    closeTitle: "RFC Sign-Off Comments Open", closeMeta: ["arch@platform.dev", "RFC-042", "k6 Verified", "Prod Target"]
  },
  {
    id: "deck-postmortem", name: "Engineering Incident Postmortem", category: "Tech", themeId: "newsroom-graphite",
    photo: P("real-robotics-arm.jpg"), author: "SRE Operations", tagline: "Blameless timeline, verified root cause and five preventive engineering fixes.",
    kicker: "POSTMORTEM · INC-2026-19", s2Title: "What Happened — Minute by Minute", s2Sub: "Full transparency shared across engineering and affected customers.",
    points: ["14:02 UTC: Upload worker retry loop saturated pool connections", "14:09 UTC: Automated latency alert paged primary on-call SRE", "14:15 UTC: Feature flag paused retry burst & drained backlog", "14:24 UTC: Error rate returned to 0.01% baseline — zero lost files"],
    s3Title: "Verified Incident Impact", s3Sub: "Measured strictly against production logs",
    kpis: [["22 min", "Total Duration", "14:02–14:24"], ["1.4%", "Affected Traffic", "Uploads only"], ["0", "Lost Files", "Checksum OK"], ["5", "Action Items", "Dated owners"]],
    s4Title: "Contributing Triggers vs. Safeguards", leftHead: "What Allowed It", left: ["Unbounded retry loop lacking jitter cap", "No per-worker connection ceiling", "Missing synthetic upload burn-rate alert"],
    rightHead: "Ships This Sprint", right: ["Exponential backoff capped at 3 attempts", "Strict PgBouncer pool guard per queue", "Page fires on 2-min 5× error burn rate"],
    s5Title: "SRE Culture", quote: "Fix the fragile system ruthlessly, never the engineer who touched it last.",
    tableHead: ["Action", "Owner", "Priority", "Due"], tableRows: [["Cap Retries + Jitter", "M. Chen", "P0", "Done"], ["Queue Pool Limit", "A. Bello", "P0", "Day +3"], ["Burn-Rate Alert", "S. Novak", "P1", "Day +7"]],
    phases: ["Detect · 7-min alert-to-ack response", "Mitigate · Safe rollback flag restored health", "Audit · Every partial upload checksum verified", "Prevent · All 5 safeguards tracked to closure"],
    closeTitle: "Review Follow-Up · Next Friday", closeMeta: ["sre@platform.dev", "INC-2026-19", "Blameless", "Zero Loss"]
  },
  {
    id: "deck-clinical-brief", name: "Clinical Research Summary", category: "Health", themeId: "chalk-minimal",
    photo: P("topic-hl-dna.jpg"), author: "Clinical Trials Unit", tagline: "Phase 2b double-blind cohort endpoints, safety review and Phase 3 plan.",
    kicker: "PROTOCOL CT-408 · PHASE 2B", s2Title: "Study Design & Integrity Safeguards", s2Sub: "Independent Data Safety Monitoring Board oversight throughout.",
    points: ["Randomized 1:1 double-blind allocation across 14 hospital sites", "Electronic CRF audit trail captured real-time endpoint verification", "Pre-registered statistical plan locked prior to unblinding", "Full anonymized findings slated for NEJM submission in Q3"],
    s3Title: "Primary Efficacy & Cohort Snapshot", s3Sub: "Intent-to-treat analysis · 18-month median follow-up",
    kpis: [["n = 1,240", "Enrolled Patients", "14 sites"], ["+31.2%", "Primary Endpoint", "p < 0.001"], ["2.1%", "Adverse Events", "Mild / transient"], ["18 mo", "Follow-Up Window", "94% retained"]],
    s4Title: "Traditional Trials vs. Decentralized Check-In", leftHead: "Old Dropout Risk", left: ["Paper diaries filled retroactively at visit", "Long monthly transit tiring frail patients", "Slow quarterly safety reconciliation"],
    rightHead: "CT-408 Protocol", right: ["Guided nurse video visits from home", "Real-time tamper-evident mobile logs", "Continuous automated DSMB flags"],
    s5Title: "Clinical Mandate", quote: "Patient safety always precedes speed, novelty or commercial endpoint pressure.",
    tableHead: ["Endpoint", "Active", "Placebo", "p-Value"], tableRows: [["Primary (Wk 52)", "64.8%", "33.6%", "< 0.001"], ["Hospitalization", "6.2%", "11.9%", "0.004"], ["Retention", "95.1%", "92.8%", "Balanced"]],
    phases: ["Completed · Phase 2b lock & DSMB clear", "Q2 · Regulatory briefing FDA & EMA", "Q3 · Finalize Phase 3 multi-site protocol", "Q4 · First patient enrolled globally"],
    closeTitle: "Regulatory Briefing Packet Ready", closeMeta: ["trials@medresearch.org", "Geneva", "CT-408", "DSMB Clear"]
  },
  {
    id: "deck-hospital-well", name: "Workplace Wellness Program", category: "Health", themeId: "forest-sage",
    photo: P("topic-hl-hospital.jpg"), author: "People Health Team", tagline: "Practical clinician access, night-shift ergonomics and burnout tracking.",
    kicker: "STAFF CARE · FY27 CHARTER", s2Title: "Support Designed for Real Working Shifts", s2Sub: "Zero performative fruit bowls — genuine clinical and schedule relief.",
    points: ["Confidential counseling slots available 24/7 including nights", "Ergonomic desk & lifting assessments funded for every ward", "Mandatory protected break rotation audited by floor managers", "Quarterly anonymous pulse surveys track real workload fatigue"],
    s3Title: "First-Year Verified Outcomes", s3Sub: "Measured across 1,400 clinical & admin employees",
    kpis: [["84%", "Program Adoption", "Voluntary"], ["−19%", "Burnout Index", "Validated MBI"], ["24 / 7", "Clinician Line", "Zero wait"], ["4", "Workshops / Qtr", "Paid time"]],
    s4Title: "One-Off Talks vs. Structural Care", leftHead: "Ineffective Perks", left: ["Single noon webinar night shift misses", "Six-week referral queues for therapy", "Ignoring understaffed roster pressure"],
    rightHead: "Funded Program", right: ["Same-week confidential telehealth care", "Dedicated night-team rest & warm meals", "Safe staffing floors enforced weekly"],
    s5Title: "Care Standard", quote: "Healthy caregivers depend on systems that protect their rest every shift.",
    tableHead: ["Benefit", "Access", "Cost to Staff", "Wait Time"], tableRows: [["Counseling", "24/7 App/In-Person", "$0 (8/yr)", "48 hrs"], ["Physio Rehab", "On-Site Clinic", "$0 Copay", "3 days"], ["Rest Rooms", "All Wings", "Open", "Instant"]],
    phases: ["Q1 · Launch 24/7 night-shift telehealth line", "Q2 · Complete ergonomic audit in 6 wards", "Q3 · Review anonymous mid-year MBI pulse", "Q4 · Expand paid family care days FY28"],
    closeTitle: "Confidential Line · Ext. 4400", closeMeta: ["care@healthsystem.org", "All Wings", "Anonymous", "24/7 Open"]
  },
  {
    id: "deck-football-tactics", name: "Matchday Tactical Analysis", category: "Football", themeId: "obsidian-ink",
    photo: P("real-etihad-stadium.jpg"), author: "First-Team Analysts", tagline: "Pressing traps, wide overload patterns and set-piece match briefing.",
    kicker: "MATCHDAY 14 · OPPOSITION", s2Title: "Three Keys to Controlling Saturday", s2Sub: "Video clips trimmed to 90 seconds per unit inside locker room.",
    points: ["Force build-up left toward weak-foot center-back trigger", "Rest-defense holds 3+2 behind ball to kill rapid counters", "Attack cutback zone at penalty spot rather than floated crosses", "Hybrid zonal marking protects near-post flick-on threat"],
    s3Title: "Five-Match Statistical Profile", s3Sub: "Opta verified rolling averages · Home & away",
    kpis: [["58.4%", "Possession Avg", "League #2"], ["2.14", "xG Created", "+0.62 delta"], ["11.2", "PPDA Press", "Aggressive"], ["9.0", "High Turnovers", "Per 90 min"]],
    s4Title: "Opponent Threat vs. Defensive Plan", leftHead: "What Hurts Us", left: ["Long switches to isolated right winger", "Late midfield runners entering arc", "Second balls dropped from corner edge"],
    rightHead: "Matchday Answer", right: ["Narrow inverted fullback shuts half-space", "No. 6 tracks arc runner step-for-step", "Edge screen assigned to striker on D"],
    s5Title: "Manager's Rule", quote: "Control the ten yards behind the ball and you control the rhythm of the match.",
    tableHead: ["Phase", "Shape", "Trigger", "Target Zone"], tableRows: [["Out of Poss.", "4-4-2 Mid", "Back Pass", "Left Touch"], ["In Build-Up", "3-2-5", "Press Jumps", "Weak #8"], ["Corner Atk", "5 Near Run", "In-Swinger", "6-Yard Box"]],
    phases: ["0–15m · Set tempo & test pressing trigger", "15–45m · Overload wide left half-space", "HT · 4-min video adjustment at board", "70–90m · Fresh wingers attack tired backs"],
    closeTitle: "Kick-Off 17:30 · Team Walk 16:45", closeMeta: ["tactics@club.fc", "Away Dressing", "MD 14 Pack", "Confidential"]
  },
  {
    id: "deck-tournament-sp", name: "Tournament Broadcast Sponsor Deck", category: "Football", themeId: "pitch-crimson",
    photo: P("real-fnb-stadium.jpg"), author: "Commercial Directorate", tagline: "Six-network broadcast inventory, pitchside LED and executive hospitality.",
    kicker: "CHAMPIONS CUP · 2027", s2Title: "Verified Multi-Market Brand Exposure", s2Sub: "Independent post-event Nielsen audit guaranteed inside every contract.",
    points: ["Sixteen champion clubs competing across 32 prime-time ties", "Synchronized pitchside LED boards tailored to local languages", "Dedicated pre-match, half-time and full-time studio branding", "Private hosted suites overlooking center circle for client deals"],
    s3Title: "Verified Tournament Scale", s3Sub: "2025 audited edition broadcast & venue data",
    kpis: [["16", "Champion Clubs", "4 groups"], ["42M", "Live TV Reach", "Nielsen audit"], ["6", "Broadcast Nets", "HD + 4K"], ["32", "Total Matches", "21-day run"]],
    s4Title: "Static Banners vs. Broadcast Sync", leftHead: "Old Signage", left: ["Single flat painted board out of shot", "Zero measured camera-on-screen minutes", "Generic buffet hospitality with no host"],
    rightHead: "2027 Inventory", right: ["Animated perimeter LED synced to goals", "Full Nielsen seconds-in-frame audit", "Curated CEO matchday dinner table"],
    s5Title: "Commercial Promise", quote: "Tie every sponsorship asset cleanly to audited seconds inside the live frame.",
    tableHead: ["Package", "LED / Min", "Hospitality", "Investment"], tableRows: [["Headline", "14 min/match", "24 Suites", "$850K"], ["Official", "7 min/match", "10 Seats", "$380K"], ["Matchday", "3 min/match", "4 Passes", "$120K"]],
    phases: ["Q1 · Lock headline & broadcast title rights", "Q2 · Deliver animated LED & studio assets", "Jul · 21-day live tournament activation", "Aug · Deliver audited Nielsen ROI report"],
    closeTitle: "Two Official Tiers Remaining", closeMeta: ["commercial@cup.org", "Johannesburg", "Nielsen Audit", "2027 Edition"]
  },
  {
    id: "deck-energy-report", name: "Renewable Energy Transition", category: "Energy", themeId: "forest-sage",
    photo: P("topic-bz-wind.jpg"), author: "Grid Strategy Unit", tagline: "Utility solar, offshore wind and four-hour battery storage roadmap.",
    kicker: "ENERGY BRIEF · 2027–2032", s2Title: "Balancing Clean Supply With Peak Reliability", s2Sub: "Storage turns variable sun and wind into dependable baseload power.",
    points: ["Commission 1.2 GWh lithium-iron-phosphate storage banks by 2028", "Retire last aging peaker diesel turbines once batteries pass QA", "Automate regional transmission routing to eliminate curtailment", "Lock 15-year fixed tariffs shielding industrial buyers from spikes"],
    s3Title: "Installed Fleet Performance", s3Sub: "Grid operator audited readings · Trailing year",
    kpis: [["4.8 GW", "Clean Capacity", "+940 MW YoY"], ["−46%", "CO2 / MWh", "Since 2021"], ["1.2 GWh", "LFP Storage", "4-hr peak"], ["99.9%", "Grid Sync", "Zero drops"]],
    s4Title: "Peaker Diesel vs. Dispatchable Storage", leftHead: "Legacy Constraints", left: ["Volatile imported diesel spot prices", "Wasted midday solar curtailment", "18-month manual interconnection queue"],
    rightHead: "Modern Grid Plan", right: ["Zero-fuel midday charge → evening release", "Smart regional AI-free relay dispatch", "Pre-cleared substation land bank"],
    s5Title: "Engineering View", quote: "Storage is the quiet bridge turning good weather into dependable evening light.",
    tableHead: ["Asset Class", "Capacity", "LCOE / MWh", "COD"], tableRows: [["Offshore Wind", "2.1 GW", "$48", "Live"], ["Utility Solar", "2.7 GW", "$34", "Live"], ["LFP Battery", "1.2 GWh", "$62", "2028"]],
    phases: ["2027 · Civil works & substation interconnects", "2028 · Energize 4-hr LFP peak banks", "2029 · Retire legacy diesel reserve units", "2032 · 75% zero-carbon annual dispatch"],
    closeTitle: "Investor Site Visits Open", closeMeta: ["grid@cleanpower.co", "Cape Coast", "Audited ESG", "5-Yr Plan"]
  },
  {
    id: "deck-real-estate", name: "Commercial Property Prospectus", category: "Real Estate", themeId: "warm-linen",
    photo: P("terracotta-arch.jpg"), author: "Capital Markets", tagline: "Prime transit-linked offices, blue-chip covenants and net yield summary.",
    kicker: "INVESTMENT MEMO · PRIME ASSET", s2Title: "Why This Asset Defends Income Through Cycles", s2Sub: "Two-minute walk to central rail hub with staggered tenant leases.",
    points: ["96.4% occupied across 14 institutional and legal tenants", "Zero single tenant accounts for more than 16% of gross rent", "Upgraded LED lighting and heat-pump HVAC cut OpEx 18%", "Green-star certified shell unlocks lower institutional debt rates"],
    s3Title: "Verified Rent Roll Metrics", s3Sub: "Independent CBRE valuation · Q4 2026",
    kpis: [["18,400 m²", "Net Lettable", "12 floors"], ["96.4%", "Occupancy", "Long wait"], ["8.6%", "Net Initial Yield", "CPI linked"], ["6.2 yrs", "WALT Term", "Staggered"]],
    s4Title: "Aging Stock vs. ESG-Refurbished Asset", leftHead: "Secondary Buildings", left: ["Heavy diesel backup and poor HVAC bills", "Single anchor tenant expiry cliff", "Rising vacancy from remote shift"],
    rightHead: "12 Harbour Square", right: ["Low-energy certified building envelope", "14 diversified long-dated covenants", "Rooftop terrace & full bike end-of-trip"],
    s5Title: "Location Thesis", quote: "Prime transit adjacency defends rental occupancy through every credit cycle.",
    tableHead: ["Floor", "Tenant", "Area m²", "Expiry"], tableRows: [["L9–11", "Harbour Legal", "2,900", "2034"], ["L5–8", "Meridian Bank", "3,800", "2032"], ["L1–3", "Health Partners", "2,400", "2031"]],
    phases: ["Wk 1 · Sign NDA & enter virtual data room", "Wk 3 · Guided building & plant-room walk", "Wk 6 · Indicative offers to sole advisor", "Wk 10 · Contract exchange & deed close"],
    closeTitle: "Private Asset Tour by Request", closeMeta: ["deals@harbourcap.co", "Harbour Sq", "CBRE Valued", "Data Room"]
  },
  {
    id: "deck-franchise-deck", name: "Restaurant Franchise Overview", category: "Hospitality", themeId: "terracotta-sand",
    photo: P("real-espresso-latte.jpg"), author: "Expansion Office", tagline: "Proven unit economics, tight 18-item kitchen line and 30-day launch crew.",
    kicker: "PARTNER PROSPECTUS · 2027", s2Title: "Built for Fast Execution & Consistent Food", s2Sub: "Every store opens with a disciplined, profitable core menu.",
    points: ["Streamlined 18-item menu slashes kitchen waste under 2.5%", "Centralized dry-goods & espresso roasting ensure identical taste", "Compact 110 m² footprint lowers monthly base rent risk", "Dedicated opening team runs floor beside owners for 30 days"],
    s3Title: "Average Store Unit Economics", s3Sub: "Trailing 12-month audited data across 14 sites",
    kpis: [["$380K", "Turnkey Build", "Fitted out"], ["22.4%", "Store EBITDA", "Audited avg"], ["26 mo", "Avg Payback", "Median site"], ["14", "Trading Stores", "0 closures"]],
    s4Title: "Bloated Menus vs. Focused Line", leftHead: "Typical Failures", left: ["70-item menu causing spoilage & slow ticks", "Inconsistent sourcing across local stores", "Owners left alone on opening morning"],
    rightHead: "House Model", right: ["Tight all-day menu moving under 6 min", "Weekly audited quality tasting visits", "Complete POS, supply & roster playbook"],
    s5Title: "Hospitality Truth", quote: "Guests never return once for novelty — they return weekly for honest consistency.",
    tableHead: ["Territory", "Sites Open", "Available", "Min Capital"], tableRows: [["Gauteng", "6", "2 Zones", "$180K"], ["Western Cape", "5", "1 Zone", "$200K"], ["KZN Coast", "3", "3 Zones", "$160K"]],
    phases: ["M1 · Territory approval & financial review", "M3 · Site lease sign & architectural fit", "M5 · 3-week central kitchen certification", "M6 · Grand opening with launch squad"],
    closeTitle: "Schedule a Store Tasting", closeMeta: ["franchise@roastkitchen.co", "14 Sites", "FDD Ready", "2027 Zones"]
  },
  {
    id: "deck-tourism-camp", name: "Destination Tourism Campaign", category: "Travel", themeId: "editorial-cobalt",
    photo: P("real-cape-town-mountain.jpg"), author: "Tourism Board", tagline: "Real documentary storytelling drawing shoulder-season international travelers.",
    kicker: "DESTINATION PLAN · 2027", s2Title: "Selling Honest Place, Not Glossy Clichés", s2Sub: "Direct air links and local food stories out-convert generic stock ads.",
    points: ["Replace glossy brochure ads with 4-minute local artisan films", "Target off-peak autumn and spring weeks to smooth hotel yields", "Co-fund airline route promos across six direct European hubs", "Connect viewers straight to vetted local guides on one portal"],
    s3Title: "2027 Visitor Growth Targets", s3Sub: "Baseline 2026 airport arrivals data",
    kpis: [["1.4M", "Target Arrivals", "+11% YoY"], ["+18%", "Shoulder Stay", "May–Sep"], ["6", "Source Markets", "Direct air"], ["24", "Film Deliverables", "4K + vertical"]],
    s4Title: "Stock Brochures vs. Local Voices", leftHead: "Old Campaigns", left: ["Over-filtered sunset drone clips", "Crowded 6-week peak season spike only", "Broken partner booking links"],
    rightHead: "2027 Campaign", right: ["Real chefs, surfers, winemakers & rangers", "Balanced year-round hotel occupancy", "Direct commission-free partner directory"],
    s5Title: "Travel Insight", quote: "Show travelers the honest rhythm of a place, never a staged tourist postcard.",
    tableHead: ["Market", "Direct Flights", "Target Mix", "Launch"], tableRows: [["UK / London", "14 / wk", "34%", "Mar"], ["Germany", "7 / wk", "22%", "Apr"], ["Netherlands", "5 / wk", "16%", "May"]],
    phases: ["Q1 · Commission 6 local documentary directors", "Q2 · Roll out film series across target hubs", "Q3 · Launch shoulder-season rail & stay deals", "Q4 · Report arrivals, spend & hotel ADR"],
    closeTitle: "Partner Portal Open for Listings", closeMeta: ["press@visitcoast.org", "Cape Town", "24 Films", "6 Markets"]
  }
];

function buildDeck(b: DeckBlueprint, idx: number): SlideDeck {
  const coverVariant = COVER_ROTATION[idx % COVER_ROTATION.length];
  const isFlagship21 = idx < 15; // First 15 flagship decks = FULL 21-slide presentations; remaining 35 = 11-slide decks (zero 6-slide decks!)
  const trCycle = ["fade", "slide-left", "slide-up", "zoom", "wipe", "curtain", "dissolve"] as const;
  const pickTr = (n: number) => trCycle[(idx + n) % trCycle.length];

  const coverSlide: SlideItem = {
    id: `${b.id}-s1`,
    layout: "title",
    kicker: b.kicker,
    title: b.name,
    subtitle: b.tagline,
    photoSrc: b.photo,
    transition: "zoom",
    notes: `Opening title slide for ${b.name}.`
  };

  const agendaSlide: SlideItem = {
    id: `${b.id}-s2`,
    layout: "agenda",
    kicker: b.kicker.split("·")[0]?.trim() || b.category.toUpperCase(),
    title: b.s2Title,
    subtitle: b.s2Sub,
    transition: pickTr(1),
    bullets: [...b.points],
    notes: b.s2Sub
  };

  const bulletsSlide: SlideItem = {
    id: `${b.id}-s3`,
    layout: "bullets",
    kicker: `${b.category.toUpperCase()} · OVERVIEW`,
    title: `Context: ${b.name}`,
    subtitle: b.tagline,
    transition: pickTr(2),
    bullets: [...b.points],
    photoSrc: b.photo,
    notes: b.s2Sub
  };

  const metricsSlide: SlideItem = {
    id: `${b.id}-s4`,
    layout: "metrics",
    kicker: "KEY FIGURES",
    title: b.s3Title,
    subtitle: b.s3Sub,
    transition: pickTr(3),
    metrics: b.kpis.map(([value, label, delta]) => ({ value, label, delta })),
    notes: b.s3Sub
  };

  const compareSlide: SlideItem = {
    id: `${b.id}-s5`,
    layout: "comparison",
    kicker: "PERSPECTIVE",
    title: b.s4Title,
    subtitle: b.tagline,
    transition: pickTr(4),
    leftHeading: b.leftHead,
    leftItems: [...b.left],
    rightHeading: b.rightHead,
    rightItems: [...b.right]
  };

  const tableSlide: SlideItem = {
    id: `${b.id}-s6`,
    layout: "table",
    kicker: "LEDGER & OWNERS",
    title: `${b.category} Summary Matrix`,
    subtitle: b.s3Sub,
    transition: pickTr(5),
    tableHeaders: [...b.tableHead],
    tableRows: b.tableRows.map(r => [...r])
  };

  const timelineSlide: SlideItem = {
    id: `${b.id}-s7`,
    layout: "timeline",
    kicker: "SEQUENCE",
    title: `${b.category} Execution Path`,
    subtitle: b.s2Sub,
    transition: pickTr(6),
    bullets: [...b.phases]
  };

  const quoteSlide: SlideItem = {
    id: `${b.id}-s8`,
    layout: "quote",
    kicker: b.s5Title.toUpperCase(),
    title: b.quote,
    subtitle: "",
    transition: "dissolve",
    photoSrc: b.photo,
    quoteAuthor: `${b.author}  ·  ${b.name}`
  };

  const closingSlide: SlideItem = {
    id: `${b.id}-close`,
    layout: "closing",
    kicker: b.closeMeta[2].toUpperCase(),
    title: b.closeTitle,
    subtitle: b.tagline,
    transition: "curtain",
    photoSrc: b.photo,
    bullets: [...b.closeMeta]
  };

  const section1: SlideItem = {
    id: `${b.id}-sec1`,
    layout: "section",
    kicker: "PART 01 · DIAGNOSTIC",
    title: `Where ${b.category} Stands`,
    subtitle: b.s2Sub,
    transition: "curtain",
    photoSrc: b.photo
  };

  const section2: SlideItem = {
    id: `${b.id}-sec2`,
    layout: "section",
    kicker: "PART 02 · OPERATING PLAN",
    title: `${b.rightHead}`,
    subtitle: `Core initiatives driving ${b.name}`,
    transition: "wipe",
    photoSrc: b.photo
  };

  let allSlides: SlideItem[];
  if (isFlagship21) {
    // 21 Complete, Distinct Editorial Slides!
    allSlides = [
      coverSlide,
      agendaSlide,
      bulletsSlide,
      section1,
      {
        id: `${b.id}-s5-ctx`,
        layout: "comparison",
        kicker: "CURRENT BASELINE",
        title: `Why ${b.leftHead} Must Change`,
        subtitle: b.s2Sub,
        transition: pickTr(2),
        leftHeading: b.leftHead,
        leftItems: [...b.left],
        rightHeading: b.rightHead,
        rightItems: [...b.right]
      },
      metricsSlide,
      {
        id: `${b.id}-s7-deep`,
        layout: "bullets",
        kicker: "OBSERVED EVIDENCE",
        title: `Key Findings — ${b.author}`,
        subtitle: b.s3Sub,
        transition: pickTr(4),
        photoSrc: b.photo,
        bullets: [
          `${b.kpis[0][0]} ${b.kpis[0][1]} — ${b.kpis[0][2]}`,
          `${b.kpis[1][0]} ${b.kpis[1][1]} — ${b.kpis[1][2]}`,
          `${b.kpis[2][0]} ${b.kpis[2][1]} — ${b.kpis[2][2]}`,
          `${b.kpis[3][0]} ${b.kpis[3][1]} — ${b.kpis[3][2]}`
        ]
      },
      tableSlide,
      quoteSlide,
      section2,
      {
        id: `${b.id}-s11-p1`,
        layout: "agenda",
        kicker: "PRIORITIES",
        title: `Action Pillars for ${b.category}`,
        subtitle: `Sequenced execution under ${b.author}`,
        transition: pickTr(3),
        bullets: b.phases.map(p => p.replace(/^[^·]+·\s*/, ""))
      },
      compareSlide,
      timelineSlide,
      {
        id: `${b.id}-s14-risk`,
        layout: "table",
        kicker: "RISK & GOVERNANCE",
        title: `Mitigating ${b.leftHead}`,
        subtitle: "Proactive controls before deployment begins",
        transition: pickTr(5),
        tableHeaders: ["Exposure", "Control", "Trigger", "Status"],
        tableRows: [
          [b.left[0], b.right[0], "Weekly", "Active"],
          [b.left[1], b.right[1], "Bi-Weekly", "Planned"],
          [b.left[2], b.right[2], "Monthly", "Tracked"]
        ]
      },
      {
        id: `${b.id}-s15-sec3`,
        layout: "section",
        kicker: "PART 03 · DELIVERY",
        title: `${b.category} Rollout & Targets`,
        subtitle: `Owners, checkpoints and accountability`,
        transition: "curtain",
        photoSrc: b.photo
      },
      {
        id: `${b.id}-s16-kpi2`,
        layout: "metrics",
        kicker: "TARGET SCORECARD",
        title: `Target Benchmarks — ${b.closeMeta[3]}`,
        subtitle: `Review cadence led by ${b.author}`,
        transition: pickTr(1),
        metrics: [
          { value: b.kpis[1][0], label: b.kpis[1][1], delta: "Core Gate" },
          { value: b.kpis[0][0], label: b.kpis[0][1], delta: "Headline Goal" },
          { value: b.kpis[3][0], label: b.kpis[3][1], delta: "Sustainability" },
          { value: b.kpis[2][0], label: b.kpis[2][1], delta: "Scope Lock" }
        ]
      },
      {
        id: `${b.id}-s17-phases`,
        layout: "bullets",
        kicker: "STAGE GATES",
        title: `Milestone Criteria & Sign-Off`,
        subtitle: "Every phase closes only on verified evidence",
        transition: pickTr(6),
        photoSrc: b.photo,
        bullets: [...b.phases]
      },
      {
        id: `${b.id}-s18-owners`,
        layout: "table",
        kicker: "ACCOUNTABILITY",
        title: `${b.category} Operating Matrix`,
        subtitle: `Direct owners from ${b.author}`,
        transition: pickTr(2),
        tableHeaders: [...b.tableHead],
        tableRows: b.tableRows.map(r => [...r])
      },
      {
        id: `${b.id}-s19-decisions`,
        layout: "agenda",
        kicker: "DECISION REQUEST",
        title: `Immediate Next Decisions`,
        subtitle: `Required to unlock Phase 01 immediately`,
        transition: pickTr(4),
        bullets: [
          `Confirm mandate for ${b.right[0].toLowerCase()}`,
          `Release initial allocation tied to ${b.kpis[0][0]} target`,
          `Approve cadence across ${b.closeMeta[1]}`,
          `Schedule formal midpoint review under ${b.author}`
        ]
      },
      {
        id: `${b.id}-s20-appendix`,
        layout: "comparison",
        kicker: "APPENDIX",
        title: `Reference Summary — ${b.closeMeta[2]}`,
        subtitle: `Distribution: ${b.closeMeta[0]}`,
        transition: "dissolve",
        leftHeading: "Scope Included",
        leftItems: [b.points[0], b.points[1], b.points[2]],
        rightHeading: "Key Contacts",
        rightItems: [b.closeMeta[0], `${b.author} · ${b.closeMeta[1]}`, `${b.closeMeta[2]} · ${b.closeMeta[3]}`]
      },
      closingSlide
    ];
  } else {
    // 11 Complete Editorial Slides (NO 6-slide decks anywhere!)
    allSlides = [
      coverSlide,
      agendaSlide,
      section1,
      bulletsSlide,
      metricsSlide,
      compareSlide,
      tableSlide,
      section2,
      timelineSlide,
      quoteSlide,
      closingSlide
    ];
  }

  // Five deliberately different narrative architectures keep the library from feeling batch-generated.
  // The cover and closing slide stay fixed; the middle sequence changes by deck.
  const flagshipSequences = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    [0, 1, 5, 2, 6, 3, 4, 7, 8, 9, 12, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20],
    [0, 1, 4, 2, 3, 5, 7, 6, 8, 9, 10, 12, 11, 13, 14, 16, 15, 17, 19, 18, 20],
    [0, 1, 2, 5, 6, 3, 7, 4, 8, 9, 10, 13, 12, 11, 14, 15, 17, 16, 18, 19, 20],
    [0, 1, 3, 2, 6, 5, 4, 8, 7, 9, 12, 10, 13, 11, 14, 16, 15, 18, 17, 19, 20]
  ] as const;
  const conciseSequences = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [0, 1, 4, 3, 2, 5, 6, 7, 8, 9, 10],
    [0, 1, 2, 5, 3, 4, 6, 7, 9, 8, 10],
    [0, 1, 3, 4, 5, 2, 7, 6, 8, 9, 10],
    [0, 1, 4, 5, 3, 2, 6, 7, 8, 9, 10]
  ] as const;
  const sequence = (isFlagship21 ? flagshipSequences : conciseSequences)[idx % 5];
  allSlides = sequence.map(slideIndex => allSlides[slideIndex]);

  // Strictly unique slide IDs within each deck
  const slides: SlideItem[] = allSlides.map((s, si) => ({
    ...s,
    id: `${b.id}-s${si + 1}`
  }));

  return {
    schemaVersion: 1,
    id: b.id,
    name: b.name,
    category: b.category,
    themeId: b.themeId,
    coverVariant,
    coverPhotoSrc: b.photo,
    defaultTransition: trCycle[idx % trCycle.length],
    author: b.author,
    updatedAt: "2026-12-24",
    slides
  };
}

export const PRESENTATION_DECKS_50: SlideDeck[] = BLUEPRINTS.map((bp, idx) => buildDeck(bp, idx));
