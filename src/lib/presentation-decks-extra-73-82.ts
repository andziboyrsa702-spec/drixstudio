/**
 * DRIX STUDIO — Presentation Decks 73–82 (Education & School Reports — 10 decks × 10 slides = 100 unique slides)
 *
 * Distinct topics, palettes, font pairings, and custom academic/report layouts.
 * Pure flat print-grade design — zero AI gradients or glows.
 */

import type { PresentationDeck10 } from "./presentation-decks-220.ts";

export const PRESENTATION_DECKS_EXTRA_73_82: PresentationDeck10[] = [
  /* 73. TERM REPORT — Primary & High School Term Report Deck */
  {
    id: "pres-idea-73-school-term-report",
    code: "73",
    name: "School Term Report",
    fullLabel: "73. School Term Report",
    bg: "#f7f4ec",
    accent: "#1d3557",
    fontFamily: "'Bitter'",
    slides: [
      { id: "pres-idea-73-school-term-report-s01", layoutLabel: "Crest Banner Cover", title: "School Term Report — Cover",
        html: `<div class="s" style="background:#1d3557">
<div style="left:0%;top:0%;width:100%;height:3.5%;background:#e63946"></div>
<div style="left:0%;top:3.5%;width:100%;height:1.2%;background:#f1c40f"></div>
<div style="left:6%;top:12%;width:88%;font:1.05cqw/1 'Space Mono';color:#f1c40f;letter-spacing:.24em">[SCHOOL NAME] · TERM 04 · 2026</div>
<div style="left:6%;top:26%;width:78%;font:6.4cqw/1 'Bitter';font-weight:700;color:#f7f4ec">Academic &amp;<br>School Report</div>
<div style="left:6%;top:66%;width:48%;height:1px;background:#f1c40f66"></div>
<div style="left:6%;top:70%;width:64%;font:1.35cqw/1.55 'DM Sans';color:#d0dbe8">Moderated term summary prepared for parents, the School Governing Body &amp; district education office.</div>
<div style="left:6%;top:88%;width:88%;font:.95cqw/1 'Space Mono';color:#9bb1cb">840 LEARNERS · 42 EDUCATORS · GRADES 8 – 12</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s02", layoutLabel: "Report Card Table", title: "Subject Averages",
        html: `<div class="s" style="background:#f7f4ec">
<div style="left:6%;top:7%;width:88%;font:1.05cqw/1 'Space Mono';color:#e63946;letter-spacing:.18em">02 · MODERATED SUBJECT LEDGER</div>
<div style="left:6%;top:12.5%;width:88%;font:3.2cqw/1 'Bitter';font-weight:700;color:#1d3557">Subject Performance &amp; YoY Change</div>
<div style="left:6%;top:25%;width:88%;height:2px;background:#1d3557"></div>
<div style="left:6%;top:27%;width:28%;font:1cqw/1 'Space Mono';color:#4b627a">SUBJECT</div>
<div style="left:36%;top:27%;width:12%;font:1cqw/1 'Space Mono';color:#4b627a">AVG</div>
<div style="left:50%;top:27%;width:26%;font:1cqw/1 'Space Mono';color:#4b627a">PROGRESS VS 100%</div>
<div style="left:79%;top:27%;width:15%;font:1cqw/1 'Space Mono';color:#4b627a;text-align:right">SYMBOL · Δ</div>
<div style="left:6%;top:34%;width:28%;font:1.4cqw/1 'DM Sans';font-weight:700;color:#1d3557">Mathematics</div>
<div style="left:36%;top:34.2%;width:12%;font:1.25cqw/1 'Space Mono';color:#1d3557">74.2%</div>
<div style="left:50%;top:34.5%;width:26%;height:3.2%;background:#e4e0d4"></div>
<div style="left:50%;top:34.5%;width:19.3%;height:3.2%;background:#1d3557"></div>
<div style="left:79%;top:34.2%;width:15%;font:1.2cqw/1 'Space Mono';color:#1e6b52;text-align:right">B+ · +4.1%</div>
<div style="left:6%;top:45%;width:28%;font:1.4cqw/1 'DM Sans';font-weight:700;color:#1d3557">English Home Lang.</div>
<div style="left:36%;top:45.2%;width:12%;font:1.25cqw/1 'Space Mono';color:#1d3557">78.6%</div>
<div style="left:50%;top:45.5%;width:26%;height:3.2%;background:#e4e0d4"></div>
<div style="left:50%;top:45.5%;width:20.4%;height:3.2%;background:#457b9d"></div>
<div style="left:79%;top:45.2%;width:15%;font:1.2cqw/1 'Space Mono';color:#1e6b52;text-align:right">B+ · +2.8%</div>
<div style="left:6%;top:56%;width:28%;font:1.4cqw/1 'DM Sans';font-weight:700;color:#1d3557">Physical Science</div>
<div style="left:36%;top:56.2%;width:12%;font:1.25cqw/1 'Space Mono';color:#1d3557">71.4%</div>
<div style="left:50%;top:56.5%;width:26%;height:3.2%;background:#e4e0d4"></div>
<div style="left:50%;top:56.5%;width:18.6%;height:3.2%;background:#f1c40f"></div>
<div style="left:79%;top:56.2%;width:15%;font:1.2cqw/1 'Space Mono';color:#1e6b52;text-align:right">B  · +5.3%</div>
<div style="left:6%;top:67%;width:28%;font:1.4cqw/1 'DM Sans';font-weight:700;color:#1d3557">Life Sciences</div>
<div style="left:36%;top:67.2%;width:12%;font:1.25cqw/1 'Space Mono';color:#1d3557">81.2%</div>
<div style="left:50%;top:67.5%;width:26%;height:3.2%;background:#e4e0d4"></div>
<div style="left:50%;top:67.5%;width:21.1%;height:3.2%;background:#1e6b52"></div>
<div style="left:79%;top:67.2%;width:15%;font:1.2cqw/1 'Space Mono';color:#1e6b52;text-align:right">A  · +3.0%</div>
<div style="left:6%;top:78%;width:28%;font:1.4cqw/1 'DM Sans';font-weight:700;color:#1d3557">History &amp; Heritage</div>
<div style="left:36%;top:78.2%;width:12%;font:1.25cqw/1 'Space Mono';color:#1d3557">76.9%</div>
<div style="left:50%;top:78.5%;width:26%;height:3.2%;background:#e4e0d4"></div>
<div style="left:50%;top:78.5%;width:20%;height:3.2%;background:#1d3557"></div>
<div style="left:79%;top:78.2%;width:15%;font:1.2cqw/1 'Space Mono';color:#1e6b52;text-align:right">B+ · +1.9%</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s03", layoutLabel: "Attendance Plate", title: "Learner Attendance",
        html: `<div class="s" style="background:#e63946">
<div style="left:6%;top:10%;width:88%;font:1.05cqw/1 'Space Mono';color:#1d3557;letter-spacing:.2em">03 · DAILY ATTENDANCE BY GRADE</div>
<div style="left:6%;top:22%;width:44%;font:12.5cqw/.88 'Bitter';font-weight:700;color:#f7f4ec">96.4%</div>
<div style="left:6%;top:60%;width:42%;font:1.55cqw/1.4 'DM Sans';font-weight:700;color:#f7f4ec">Whole-school average across 840 learners — exceeding the 95% district target.</div>
<div style="left:54%;top:26%;width:40%;font:1.25cqw/1 'Space Mono';color:#f7f4ec">GRADE 12 · 98.2%</div>
<div style="left:54%;top:31%;width:40%;height:3.8%;background:#ffffff33"></div>
<div style="left:54%;top:31%;width:39%;height:3.8%;background:#f1c40f"></div>
<div style="left:54%;top:41%;width:40%;font:1.25cqw/1 'Space Mono';color:#f7f4ec">GRADE 11 · 96.8%</div>
<div style="left:54%;top:46%;width:40%;height:3.8%;background:#ffffff33"></div>
<div style="left:54%;top:46%;width:37.5%;height:3.8%;background:#f7f4ec"></div>
<div style="left:54%;top:56%;width:40%;font:1.25cqw/1 'Space Mono';color:#f7f4ec">GRADE 10 · 95.4%</div>
<div style="left:54%;top:61%;width:40%;height:3.8%;background:#ffffff33"></div>
<div style="left:54%;top:61%;width:35.8%;height:3.8%;background:#f7f4ec"></div>
<div style="left:54%;top:71%;width:40%;font:1.25cqw/1 'Space Mono';color:#f7f4ec">GRADE 09 · 94.9%</div>
<div style="left:54%;top:76%;width:40%;height:3.8%;background:#ffffff33"></div>
<div style="left:54%;top:76%;width:34.5%;height:3.8%;background:#1d3557"></div>
</div>` },
      { id: "pres-idea-73-school-term-report-s04", layoutLabel: "Grade Distribution", title: "Achievement Bands",
        html: `<div class="s" style="background:#ffffff">
<div style="left:6%;top:8%;width:88%;font:1.05cqw/1 'Space Mono';color:#1d3557;letter-spacing:.18em">04 · TERM 4 ACHIEVEMENT DISTRIBUTION</div>
<div style="left:6%;top:13.5%;width:88%;font:3.2cqw/1 'Bitter';font-weight:700;color:#1d3557">Share of Learners per Performance Band</div>
<div style="left:6%;top:80%;width:88%;height:2px;background:#1d3557"></div>
<div style="left:11%;top:42%;width:15%;height:38%;background:#1d3557"></div>
<div style="left:11%;top:35.5%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#1d3557;text-align:center">26%</div>
<div style="left:11%;top:84%;width:15%;font:1.05cqw/1 'Space Mono';color:#1d3557;text-align:center">80–100% (A)</div>
<div style="left:32%;top:28%;width:15%;height:52%;background:#457b9d"></div>
<div style="left:32%;top:21.5%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#457b9d;text-align:center">44%</div>
<div style="left:32%;top:84%;width:15%;font:1.05cqw/1 'Space Mono';color:#1d3557;text-align:center">60–79% (B–C)</div>
<div style="left:53%;top:50%;width:15%;height:30%;background:#f1c40f"></div>
<div style="left:53%;top:43.5%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#997600;text-align:center">22%</div>
<div style="left:53%;top:84%;width:15%;font:1.05cqw/1 'Space Mono';color:#1d3557;text-align:center">40–59% (D–E)</div>
<div style="left:74%;top:68%;width:15%;height:12%;background:#e63946"></div>
<div style="left:74%;top:61.5%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#e63946;text-align:center">8%</div>
<div style="left:74%;top:84%;width:15%;font:1.05cqw/1 'Space Mono';color:#e63946;text-align:center">SUPPORT PLAN</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s05", layoutLabel: "Term Highlights", title: "Key Milestones",
        html: `<div class="s" style="background:#1d3557">
<div style="left:6%;top:9%;width:88%;font:1.05cqw/1 'Space Mono';color:#f1c40f;letter-spacing:.18em">05 · SCHOOL HIGHLIGHTS</div>
<div style="left:6%;top:22%;width:42%;height:30%;background:#264673;border-left:5px solid #f1c40f"></div>
<div style="left:9%;top:27%;width:36%;font:1.8cqw/1 'Bitter';font-weight:700;color:#f7f4ec">Digital Computer Lab</div>
<div style="left:9%;top:36%;width:36%;font:1.2cqw/1.55 'DM Sans';color:#d0dbe8">36 new solar-backed workstations serving Coding &amp; CAT classes daily.</div>
<div style="left:52%;top:22%;width:42%;height:30%;background:#264673;border-left:5px solid #e63946"></div>
<div style="left:55%;top:27%;width:36%;font:1.8cqw/1 'Bitter';font-weight:700;color:#f7f4ec">Regional Choir Champions</div>
<div style="left:55%;top:36%;width:36%;font:1.2cqw/1.55 'DM Sans';color:#d0dbe8">Placed 1st out of 22 competing schools at the provincial arts eisteddfod.</div>
<div style="left:6%;top:57%;width:42%;height:30%;background:#264673;border-left:5px solid #457b9d"></div>
<div style="left:9%;top:62%;width:36%;font:1.8cqw/1 'Bitter';font-weight:700;color:#f7f4ec">Zero Grade 12 Absences</div>
<div style="left:9%;top:71%;width:36%;font:1.2cqw/1.55 'DM Sans';color:#d0dbe8">Every matric candidate sat all final examination papers on schedule.</div>
<div style="left:52%;top:57%;width:42%;height:30%;background:#264673;border-left:5px solid #1e6b52"></div>
<div style="left:55%;top:62%;width:36%;font:1.8cqw/1 'Bitter';font-weight:700;color:#f7f4ec">100% Textbook Recovery</div>
<div style="left:55%;top:71%;width:36%;font:1.2cqw/1.55 'DM Sans';color:#d0dbe8">Full inventory audited and ready for Term 1 distribution in January.</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s06", layoutLabel: "Intervention Impact", title: "Support Classes",
        html: `<div class="s" style="background:#f1c40f">
<div style="left:6%;top:10%;width:88%;font:1.05cqw/1 'Space Mono';color:#1d3557;letter-spacing:.18em">06 · SATURDAY EXTRA-LESSON IMPACT</div>
<div style="left:6%;top:22%;width:52%;font:4.2cqw/1.1 'Bitter';font-weight:700;color:#1d3557">Maths &amp; reading clinics lifted pass rates by +11.6% in Grades 8–10.</div>
<div style="left:62%;top:24%;width:32%;height:56%;background:#1d3557"></div>
<div style="left:66%;top:32%;width:24%;font:1.05cqw/1 'Space Mono';color:#f1c40f">COHORT BEFORE → AFTER</div>
<div style="left:66%;top:43%;width:24%;font:2.6cqw/1 'Space Mono';font-weight:700;color:#f7f4ec">62% → 74%</div>
<div style="left:66%;top:55%;width:24%;font:1.15cqw/1.6 'DM Sans';color:#d0dbe8">148 learners attended ≥8 Saturday sessions during Terms 2–4.</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s07", layoutLabel: "Co-Curricular Split", title: "Sport & Culture",
        html: `<div class="s" style="background:#f7f4ec">
<div style="left:6%;top:10%;width:88%;font:1.05cqw/1 'Space Mono';color:#1d3557;letter-spacing:.18em">07 · CO-CURRICULAR PARTICIPATION</div>
<div style="left:6%;top:24%;width:42%;height:60%;background:#ffffff;border-top:5px solid #1d3557"></div>
<div style="left:10%;top:33%;width:34%;font:2.6cqw/1 'Bitter';font-weight:700;color:#1d3557">Athletics &amp; Soccer</div>
<div style="left:10%;top:46%;width:34%;font:1.35cqw/1.85 'DM Sans';color:#334155">• 420 active learners registered<br>• 14 district athletics medals<br>• U15 squad reached provincial final</div>
<div style="left:52%;top:24%;width:42%;height:60%;background:#ffffff;border-top:5px solid #e63946"></div>
<div style="left:56%;top:33%;width:34%;font:2.6cqw/1 'Bitter';font-weight:700;color:#e63946">Choir &amp; Debate</div>
<div style="left:56%;top:46%;width:34%;font:1.35cqw/1.85 'DM Sans';color:#334155">• 195 learners across 4 clubs<br>• Regional choir champions<br>• Top junior speaker award</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s08", layoutLabel: "School Budget", title: "Fee & Grant Usage",
        html: `<div class="s" style="background:#ffffff">
<div style="left:6%;top:9%;width:88%;font:1.05cqw/1 'Space Mono';color:#1d3557;letter-spacing:.18em">08 · AUDITED SCHOOL BUDGET ALLOCATION</div>
<div style="left:6%;top:15%;width:88%;font:3.2cqw/1 'Bitter';font-weight:700;color:#1d3557">How every tuition rand is invested</div>
<div style="left:6%;top:34%;width:51%;height:16%;background:#1d3557"></div>
<div style="left:58%;top:34%;width:23%;height:16%;background:#457b9d"></div>
<div style="left:82%;top:34%;width:12%;height:16%;background:#f1c40f"></div>
<div style="left:6%;top:55%;width:51%;font:1.15cqw/1 'Space Mono';color:#1d3557">TEACHING, LABS &amp; BOOKS · 58%</div>
<div style="left:58%;top:55%;width:23%;font:1.15cqw/1 'Space Mono';color:#457b9d">FACILITIES · 26%</div>
<div style="left:82%;top:55%;width:12%;font:1.15cqw/1 'Space Mono';color:#997600">SPORT · 16%</div>
<div style="left:6%;top:72%;width:88%;border-top:1px solid #1d355722;padding-top:1.2cqw;font:1.25cqw/1.5 'DM Sans';color:#334155">Full audited financial statements available to all parents through the School Governing Body office.</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s09", layoutLabel: "Next Term Dates", title: "Term 1 Calendar",
        html: `<div class="s" style="background:#f7f4ec">
<div style="left:6%;top:9%;width:88%;font:1.05cqw/1 'Space Mono';color:#e63946;letter-spacing:.18em">09 · KEY DATES — TERM 1 (2027)</div>
<div style="left:6%;top:14.5%;width:88%;font:3.2cqw/1 'Bitter';font-weight:700;color:#1d3557">Opening Quarter Schedule</div>
<div style="left:6%;top:30%;width:88%;height:1px;background:#1d3557"></div>
<div style="left:6%;top:34%;width:18%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#e63946">13 JAN</div>
<div style="left:26%;top:34%;width:68%;font:1.5cqw/1 'DM Sans';font-weight:700;color:#1d3557">Staff Planning &amp; Curriculum Workshop (No Learners)</div>
<div style="left:6%;top:45%;width:88%;height:1px;background:#1d355722"></div>
<div style="left:6%;top:49%;width:18%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#1d3557">15 JAN</div>
<div style="left:26%;top:49%;width:68%;font:1.5cqw/1 'DM Sans';font-weight:700;color:#1d3557">Learners Return · Assembly at 07:30 Sharp</div>
<div style="left:6%;top:60%;width:88%;height:1px;background:#1d355722"></div>
<div style="left:6%;top:64%;width:18%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#1d3557">04 FEB</div>
<div style="left:26%;top:64%;width:68%;font:1.5cqw/1 'DM Sans';font-weight:700;color:#1d3557">Parents' Evening &amp; SGB Annual Meeting (17:30)</div>
<div style="left:6%;top:75%;width:88%;height:1px;background:#1d355722"></div>
<div style="left:6%;top:79%;width:18%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#1e6b52">28 MAR</div>
<div style="left:26%;top:79%;width:68%;font:1.5cqw/1 'DM Sans';font-weight:700;color:#1d3557">Term 1 Progress Reports Issued &amp; School Closes</div>
</div>` },
      { id: "pres-idea-73-school-term-report-s10", layoutLabel: "Principal Note", title: "Principal Sign-Off",
        html: `<div class="s" style="background:#1d3557">
<div style="left:6%;top:24%;width:88%;font:5.4cqw/1.05 'Bitter';font-weight:700;color:#f7f4ec">Proud of every<br><span style="color:#f1c40f">learner this year.</span></div>
<div style="left:6%;top:72%;width:88%;border-top:1px solid #f1c40f55;padding-top:1.2cqw;font:1.15cqw/1 'Space Mono';color:#d0dbe8">[PRINCIPAL NAME] · [ADMIN@SCHOOL.EDU.ZA] · [SCHOOL TELEPHONE]</div>
</div>` }
    ]
  },

  /* 74. MATRIC HONOURS — Grade 12 Results & Awards Deck */
  {
    id: "pres-idea-74-matric-honours",
    code: "74",
    name: "Matric Honours",
    fullLabel: "74. Matric Honours",
    bg: "#101820",
    accent: "#f2aa4c",
    fontFamily: "'Playfair Display'",
    slides: [
      { id: "pres-idea-74-matric-honours-s01", layoutLabel: "Honours Roll Cover", title: "Matric Honours — Cover",
        html: `<div class="s" style="background:#101820"><div style="left:6%;top:8%;width:88%;height:84%;border:1px solid #f2aa4c"></div><div style="left:10%;top:22%;width:80%;font:1.15cqw/1 'Montserrat';color:#f2aa4c;text-align:center;letter-spacing:.34em">CLASS OF 2026 · OFFICIAL RESULTS</div><div style="left:10%;top:32%;width:80%;font:7.6cqw/.94 'Playfair Display';font-style:italic;color:#ffffff;text-align:center">Matric Honours</div><div style="left:10%;top:74%;width:80%;font:1.25cqw/1 'Montserrat';color:#d6d9dc;text-align:center;letter-spacing:.22em">[SCHOOL NAME] · [PROVINCE]</div></div>` },
      { id: "pres-idea-74-matric-honours-s02", layoutLabel: "Pass Rate Hero", title: "Overall Pass Rate",
        html: `<div class="s" style="background:#f2aa4c"><div style="left:6%;top:20%;width:88%;font:16cqw/.88 'Playfair Display';font-weight:600;color:#101820">98.6%</div><div style="left:6%;top:68%;width:72%;font:1.9cqw/1.3 'Montserrat';font-weight:700;color:#101820">142 candidates passed · 84% Bachelor degree endorsement.</div></div>` },
      { id: "pres-idea-74-matric-honours-s03", layoutLabel: "Distinction Count", title: "Subject Distinctions",
        html: `<div class="s" style="background:#101820"><div style="left:6%;top:28%;width:27%;height:48%;border-top:3px solid #f2aa4c"></div><div style="left:6%;top:38%;width:27%;font:5cqw/1 'Playfair Display';color:#f2aa4c">218</div><div style="left:6%;top:60%;width:27%;font:1.2cqw/1 'Montserrat';color:#ffffff">Total A symbols</div><div style="left:36.5%;top:28%;width:27%;height:48%;border-top:3px solid #ffffff"></div><div style="left:36.5%;top:38%;width:27%;font:5cqw/1 'Playfair Display';color:#ffffff">18</div><div style="left:36.5%;top:60%;width:27%;font:1.2cqw/1 'Montserrat';color:#ffffff">7-Distinction scholars</div><div style="left:67%;top:28%;width:27%;height:48%;border-top:3px solid #f2aa4c"></div><div style="left:67%;top:38%;width:27%;font:5cqw/1 'Playfair Display';color:#f2aa4c">100%</div><div style="left:67%;top:60%;width:27%;font:1.2cqw/1 'Montserrat';color:#ffffff">Maths Literacy pass</div></div>` },
      { id: "pres-idea-74-matric-honours-s04", layoutLabel: "Top Achievers", title: "Dux Scholars",
        html: `<div class="s" style="background:#f9f6ef"><div style="left:6%;top:10%;width:88%;font:3.4cqw/1 'Playfair Display';color:#101820">Top 5 Candidates</div><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#101820">01 · [LEARNER NAME] ........ 94.6% · 7 A's<br>02 · [LEARNER NAME] ........ 92.8% · 7 A's<br>03 · [LEARNER NAME] ........ 91.4% · 6 A's<br>04 · [LEARNER NAME] ........ 90.2% · 6 A's<br>05 · [LEARNER NAME] ........ 89.7% · 5 A's</div></div>` },
      { id: "pres-idea-74-matric-honours-s05", layoutLabel: "5-Year Trend", title: "Pass Rate Trajectory",
        html: `<div class="s" style="background:#101820"><div style="left:6%;top:82%;width:88%;height:1px;background:#f2aa4c"></div><div style="left:10%;top:50%;width:12%;height:32%;background:#334155"></div><div style="left:28%;top:44%;width:12%;height:38%;background:#475569"></div><div style="left:46%;top:38%;width:12%;height:44%;background:#64748b"></div><div style="left:64%;top:30%;width:12%;height:52%;background:#ffffff"></div><div style="left:82%;top:22%;width:12%;height:60%;background:#f2aa4c"></div><div style="left:10%;top:86%;width:12%;font:1.1cqw/1 'Space Mono';color:#f2aa4c;text-align:center">2022</div><div style="left:28%;top:86%;width:12%;font:1.1cqw/1 'Space Mono';color:#f2aa4c;text-align:center">2023</div><div style="left:46%;top:86%;width:12%;font:1.1cqw/1 'Space Mono';color:#f2aa4c;text-align:center">2024</div><div style="left:64%;top:86%;width:12%;font:1.1cqw/1 'Space Mono';color:#f2aa4c;text-align:center">2025</div><div style="left:82%;top:86%;width:12%;font:1.1cqw/1 'Space Mono';color:#f2aa4c;text-align:center">2026</div></div>` },
      { id: "pres-idea-74-matric-honours-s06", layoutLabel: "University Destinations", title: "Next Chapter",
        html: `<div class="s" style="background:#f9f6ef"><div style="left:6%;top:26%;width:84%;font:3.4cqw/1.2 'Playfair Display';color:#101820">Graduates placed across engineering, medicine, law, accounting &amp; digital design faculties nationwide.</div></div>` },
      { id: "pres-idea-74-matric-honours-s07", layoutLabel: "Subject Stars", title: "100% Pass Subjects",
        html: `<div class="s" style="background:#101820"><div style="left:6%;top:28%;width:88%;font:1.5cqw/2.1 'Montserrat';color:#f2aa4c">Accounting · Geography · Life Orientation · Visual Arts · Computer Applications Tech</div></div>` },
      { id: "pres-idea-74-matric-honours-s08", layoutLabel: "Teacher Tribute", title: "Educator Dedication",
        html: `<div class="s" style="background:#f2aa4c"><div style="left:6%;top:26%;width:84%;font:3.8cqw/1.2 'Playfair Display';font-style:italic;color:#101820">“Behind every distinction stands a teacher who stayed an hour after the bell.”</div></div>` },
      { id: "pres-idea-74-matric-honours-s09", layoutLabel: "Bursaries Won", title: "Scholarships Awarded",
        html: `<div class="s" style="background:#f9f6ef"><div style="left:6%;top:24%;width:88%;font:4.8cqw/1 'Playfair Display';color:#101820">R3.6M in Bursaries<br><span style="font-size:1.5cqw;font-family:'Montserrat';color:#4b5563">Awarded to 24 Class of 2026 graduates</span></div></div>` },
      { id: "pres-idea-74-matric-honours-s10", layoutLabel: "Congratulations Close", title: "Class of 2026",
        html: `<div class="s" style="background:#101820"><div style="left:6%;top:28%;width:88%;font:6.6cqw/.96 'Playfair Display';font-style:italic;color:#f2aa4c;text-align:center">Go brightly.</div><div style="left:6%;top:68%;width:88%;font:1.15cqw/1 'Montserrat';color:#ffffff;text-align:center;letter-spacing:.26em">CLASS OF 2026 · ALUMNI NETWORK</div></div>` }
    ]
  },

  /* 75. UNIVERSITY FACULTY — Senate & Research Review */
  {
    id: "pres-idea-75-university-senate",
    code: "75",
    name: "University Faculty",
    fullLabel: "75. University Faculty",
    bg: "#f4f1ea",
    accent: "#6b1d2f",
    fontFamily: "'Cardo'",
    slides: [
      { id: "pres-idea-75-university-senate-s01", layoutLabel: "Senate Cover", title: "University Faculty — Cover",
        html: `<div class="s" style="background:#6b1d2f"><div style="left:6%;top:12%;width:88%;font:1.1cqw/1 'Space Mono';color:#e8d8b0;letter-spacing:.26em">FACULTY OF SCIENCE · ANNUAL REVIEW</div><div style="left:6%;top:28%;width:84%;font:6.2cqw/1 'Cardo';font-weight:700;color:#f4f1ea">Research, Teaching<br>&amp; Civic Impact</div><div style="left:6%;top:76%;width:66%;font:1.35cqw/1.4 'Inter';color:#eadce0">Academic Senate briefing · Enrolment, grant outputs &amp; 2030 vision.</div></div>` },
      { id: "pres-idea-75-university-senate-s02", layoutLabel: "Research Output", title: "Peer-Reviewed Units",
        html: `<div class="s" style="background:#f4f1ea"><div style="left:6%;top:20%;width:88%;font:13cqw/.9 'Cardo';font-weight:700;color:#6b1d2f">612</div><div style="left:6%;top:66%;width:70%;font:1.8cqw/1.3 'Inter';color:#2b2124">Accredited journal publications produced by 94 academic staff in 2026.</div></div>` },
      { id: "pres-idea-75-university-senate-s03", layoutLabel: "Enrolment Split", title: "Student Body",
        html: `<div class="s" style="background:#f4f1ea"><div style="left:6%;top:32%;width:52%;height:16%;background:#6b1d2f"></div><div style="left:59%;top:32%;width:22%;height:16%;background:#e8d8b0"></div><div style="left:82%;top:32%;width:12%;height:16%;background:#2b2124"></div><div style="left:6%;top:54%;width:52%;font:1.15cqw/1 'Space Mono';color:#2b2124;text-align:center">UNDERGRAD 68%</div><div style="left:59%;top:54%;width:22%;font:1.15cqw/1 'Space Mono';color:#2b2124;text-align:center">MASTERS 20%</div><div style="left:82%;top:54%;width:12%;font:1.15cqw/1 'Space Mono';color:#2b2124;text-align:center">PHD 12%</div></div>` },
      { id: "pres-idea-75-university-senate-s04", layoutLabel: "Grant Income", title: "External Funding",
        html: `<div class="s" style="background:#2b2124"><div style="left:6%;top:28%;width:88%;font:4.8cqw/1 'Cardo';color:#e8d8b0">R[84.2M] Research Grants<br><span style="font-size:1.4cqw;font-family:'Inter';color:#f4f1ea">+19% increase from NRF &amp; international foundations</span></div></div>` },
      { id: "pres-idea-75-university-senate-s05", layoutLabel: "Degree Throughput", title: "Graduation Rate",
        html: `<div class="s" style="background:#f4f1ea"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#2b2124">BSc COMPUTER SCIENCE ........ 84% ON-TIME<br>BSc BIOTECHNOLOGY ........... 81% ON-TIME<br>MSc DATA SCIENCE ............ 88% COMPLETION<br>PhD NATURAL SCIENCES ........ 42 AWARDED</div></div>` },
      { id: "pres-idea-75-university-senate-s06", layoutLabel: "Lab Upgrades", title: "New Facilities",
        html: `<div class="s" style="background:#6b1d2f"><div style="left:6%;top:26%;width:84%;font:3.4cqw/1.2 'Cardo';color:#f4f1ea">Commissioned cleanroom optics suite &amp; high-performance GPU teaching cluster.</div></div>` },
      { id: "pres-idea-75-university-senate-s07", layoutLabel: "Global Partnerships", title: "Exchange Network",
        html: `<div class="s" style="background:#f4f1ea"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Inter';color:#2b2124">18 active bilateral MoUs spanning Europe, East Africa, Brazil &amp; Japan.</div></div>` },
      { id: "pres-idea-75-university-senate-s08", layoutLabel: "Dean Message", title: "Academic Mandate",
        html: `<div class="s" style="background:#e8d8b0"><div style="left:6%;top:26%;width:84%;font:3.4cqw/1.22 'Cardo';font-style:italic;color:#2b2124">“Curiosity grounded in rigour builds graduates ready for problems we haven't named yet.”</div></div>` },
      { id: "pres-idea-75-university-senate-s09", layoutLabel: "Open Positions", title: "2027 Faculty Calls",
        html: `<div class="s" style="background:#2b2124"><div style="left:6%;top:28%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#f4f1ea">04 · LECTURER POSTS OPEN (CLOSES 30 APR)<br>02 · POSTDOCTORAL FELLOWSHIPS<br>01 · RESEARCH CHAIR IN CLIMATE MODELLING</div></div>` },
      { id: "pres-idea-75-university-senate-s10", layoutLabel: "Senate Close", title: "Office of the Dean",
        html: `<div class="s" style="background:#6b1d2f"><div style="left:6%;top:28%;width:88%;font:5.4cqw/1 'Cardo';color:#f4f1ea">Faculty Senate 2027.</div><div style="left:6%;top:70%;width:88%;font:1.15cqw/1 'Space Mono';color:#e8d8b0">DEAN@UNIVERSITY.AC.ZA · SCIENCE BUILDING</div></div>` }
    ]
  },

  /* 76. STEM SCIENCE FAIR — Student Innovation & Robotics Deck */
  {
    id: "pres-idea-76-stem-fair",
    code: "76",
    name: "STEM Science Fair",
    fullLabel: "76. STEM Science Fair",
    bg: "#eef7ff",
    accent: "#0055ff",
    fontFamily: "'Space Mono'",
    slides: [
      { id: "pres-idea-76-stem-fair-s01", layoutLabel: "Lab Grid Cover", title: "STEM Science Fair — Cover",
        html: `<div class="s" style="background:#eef7ff"><div style="left:6%;top:8%;width:88%;height:84%;border:2px solid #0055ff"></div><div style="left:10%;top:16%;width:80%;font:1.1cqw/1 'Space Mono';color:#0055ff">HYPOTHESIS · METHOD · RESULT // EXP. 042</div><div style="left:10%;top:30%;width:80%;font:5.6cqw/1 'Syne';font-weight:800;color:#0b132b">Solar Water<br><span style="color:#0055ff">Purification</span></div><div style="left:10%;top:74%;width:80%;font:1.25cqw/1 'Space Mono';color:#334155">[STUDENT NAME(S)] · GRADE 11 · [SCHOOL]</div></div>` },
      { id: "pres-idea-76-stem-fair-s02", layoutLabel: "Hypothesis Box", title: "Research Question",
        html: `<div class="s" style="background:#0055ff"><div style="left:8%;top:26%;width:84%;font:3.4cqw/1.22 'Syne';font-weight:700;color:#ffffff">Can a low-cost UV + ceramic gravity filter cut bacterial counts below WHO safe limits in 45 minutes?</div></div>` },
      { id: "pres-idea-76-stem-fair-s03", layoutLabel: "Materials List", title: "Apparatus",
        html: `<div class="s" style="background:#eef7ff"><div style="left:6%;top:24%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#0b132b">01 · 10W Solar Panel &amp; 12V Cell<br>02 · UV-C Quartz Sleeve Tube<br>03 · Activated Carbon + Clay Disc<br>04 · Arduino Turbidity Sensor</div></div>` },
      { id: "pres-idea-76-stem-fair-s04", layoutLabel: "Trial Results", title: "Lab Data Bars",
        html: `<div class="s" style="background:#0b132b"><div style="left:6%;top:82%;width:88%;height:2px;background:#ffffff"></div><div style="left:14%;top:26%;width:16%;height:56%;background:#ff4d6d"></div><div style="left:42%;top:54%;width:16%;height:28%;background:#ffb703"></div><div style="left:70%;top:76%;width:16%;height:6%;background:#00d4aa"></div><div style="left:14%;top:86%;width:16%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">RAW POND</div><div style="left:42%;top:86%;width:16%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">CERAMIC ONLY</div><div style="left:70%;top:86%;width:16%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">UV + CERAMIC</div></div>` },
      { id: "pres-idea-76-stem-fair-s05", layoutLabel: "Cost Plate", title: "Unit Cost",
        html: `<div class="s" style="background:#00d4aa"><div style="left:6%;top:20%;width:88%;font:14cqw/.88 'Syne';font-weight:800;color:#0b132b">R285</div><div style="left:6%;top:66%;width:68%;font:1.8cqw/1.3 'Inter';font-weight:700;color:#0b132b">Total bill of materials for one household-scale purifier unit.</div></div>` },
      { id: "pres-idea-76-stem-fair-s06", layoutLabel: "Variables", title: "Controls & Error",
        html: `<div class="s" style="background:#eef7ff"><div style="left:6%;top:26%;width:42%;font:1.3cqw/2 'Space Mono';color:#0b132b">INDEPENDENT:<br>Exposure time (15–60m)<br>Water turbidity level</div><div style="left:52%;top:26%;width:42%;font:1.3cqw/2 'Space Mono';color:#0055ff">CONTROLLED:<br>Ambient temp (22°C)<br>Identical 1L samples</div></div>` },
      { id: "pres-idea-76-stem-fair-s07", layoutLabel: "Conclusion", title: "Finding",
        html: `<div class="s" style="background:#0055ff"><div style="left:6%;top:26%;width:84%;font:3.4cqw/1.2 'Syne';font-weight:700;color:#ffffff">99.4% reduction achieved in 40 minutes — hypothesis confirmed across 3 repeat trials.</div></div>` },
      { id: "pres-idea-76-stem-fair-s08", layoutLabel: "Next Iteration", title: "Future Improvements",
        html: `<div class="s" style="background:#eef7ff"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Inter';color:#0b132b">• Add automatic solar-charge cutoff<br>• Replace glass tube with shatterproof housing<br>• Field-test with local clinic water tanks</div></div>` },
      { id: "pres-idea-76-stem-fair-s09", layoutLabel: "References", title: "Bibliography",
        html: `<div class="s" style="background:#0b132b"><div style="left:6%;top:28%;width:88%;font:1.25cqw/2 'Space Mono';color:#e2e8f0">[1] WHO Drinking Water Guidelines (4th Ed.)<br>[2] CSIR Rural Water Treatment Handbook<br>[3] IEEE Solar UV-C Efficiency Study (2025)</div></div>` },
      { id: "pres-idea-76-stem-fair-s10", layoutLabel: "QA Close", title: "Judges Q&A",
        html: `<div class="s" style="background:#0055ff"><div style="left:6%;top:26%;width:88%;font:6.4cqw/.96 'Syne';font-weight:800;color:#ffffff">Thank you.<br>Questions?</div><div style="left:6%;top:74%;width:88%;font:1.15cqw/1 'Space Mono';color:#dbeafe">BOOTH #14 · [MENTOR TEACHER] · [SCHOOL]</div></div>` }
    ]
  },

  /* 77. EARLY LEARNING — Preschool & Primary Orientation Deck */
  {
    id: "pres-idea-77-early-learning",
    code: "77",
    name: "Early Learning",
    fullLabel: "77. Early Learning",
    bg: "#fff8ec",
    accent: "#2a9d8f",
    fontFamily: "'Poppins'",
    slides: [
      { id: "pres-idea-77-early-learning-s01", layoutLabel: "Playful Blocks Cover", title: "Early Learning — Cover",
        html: `<div class="s" style="background:#fff8ec"><div style="left:66%;top:18%;width:24%;height:42.6%;background:#e9c46a;border-radius:50%"></div><div style="left:76%;top:48%;width:18%;height:32%;background:#e76f51;border-radius:2cqw"></div><div style="left:6%;top:16%;width:54%;font:1.1cqw/1 'Space Mono';color:#2a9d8f">AGES 3 TO 6 · PARENT WELCOME</div><div style="left:6%;top:28%;width:54%;font:5.8cqw/1.05 'Poppins';font-weight:700;color:#264653">Play, Wonder<br>&amp; First Steps</div></div>` },
      { id: "pres-idea-77-early-learning-s02", layoutLabel: "Daily Rhythm", title: "A Day With Us",
        html: `<div class="s" style="background:#264653"><div style="left:6%;top:24%;width:88%;font:1.4cqw/2.2 'Poppins';color:#fff8ec">07:30 · Warm welcome &amp; sensory free-play<br>09:30 · Story circle &amp; phonics songs<br>11:00 · Garden exploration &amp; healthy lunch<br>13:00 · Quiet rest &amp; creative paint table</div></div>` },
      { id: "pres-idea-77-early-learning-s03", layoutLabel: "Ratio Plate", title: "Safe Attention",
        html: `<div class="s" style="background:#e9c46a"><div style="left:6%;top:22%;width:88%;font:14cqw/.88 'Poppins';font-weight:700;color:#264653">1 : 6</div><div style="left:6%;top:66%;width:68%;font:1.8cqw/1.3 'Poppins';color:#264653">Qualified educator ratio in every toddler and Grade R room.</div></div>` },
      { id: "pres-idea-77-early-learning-s04", layoutLabel: "Learning Pillars", title: "Four Play Zones",
        html: `<div class="s" style="background:#fff8ec"><div style="left:6%;top:26%;width:21%;height:48%;background:#2a9d8f;border-radius:1cqw"></div><div style="left:8%;top:40%;width:17%;font:1.8cqw/1.2 'Poppins';font-weight:700;color:#ffffff;text-align:center">READ &amp;<br>STORY</div><div style="left:28.3%;top:26%;width:21%;height:48%;background:#e9c46a;border-radius:1cqw"></div><div style="left:30.3%;top:40%;width:17%;font:1.8cqw/1.2 'Poppins';font-weight:700;color:#264653;text-align:center">MUSIC &amp;<br>MOVE</div><div style="left:50.6%;top:26%;width:21%;height:48%;background:#e76f51;border-radius:1cqw"></div><div style="left:52.6%;top:40%;width:17%;font:1.8cqw/1.2 'Poppins';font-weight:700;color:#ffffff;text-align:center">MUD &amp;<br>GARDEN</div><div style="left:73%;top:26%;width:21%;height:48%;background:#264653;border-radius:1cqw"></div><div style="left:75%;top:40%;width:17%;font:1.8cqw/1.2 'Poppins';font-weight:700;color:#fff8ec;text-align:center">BUILD &amp;<br>COUNT</div></div>` },
      { id: "pres-idea-77-early-learning-s05", layoutLabel: "Nutrition", title: "Fresh Kitchen",
        html: `<div class="s" style="background:#2a9d8f"><div style="left:6%;top:26%;width:84%;font:3.4cqw/1.2 'Poppins';font-weight:700;color:#fff8ec">Breakfast, warm cooked lunch &amp; afternoon fruit included daily — nut-free campus.</div></div>` },
      { id: "pres-idea-77-early-learning-s06", layoutLabel: "Safety Check", title: "Parent Peace of Mind",
        html: `<div class="s" style="background:#fff8ec"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Poppins';color:#264653">• Biometric gate &amp; verified pickup list<br>• First-aid certified teachers on every shift<br>• Weekly photo updates via family app</div></div>` },
      { id: "pres-idea-77-early-learning-s07", layoutLabel: "Fees", title: "2027 Tuition",
        html: `<div class="s" style="background:#fff8ec"><div style="left:6%;top:28%;width:42%;font:3.4cqw/1 'Poppins';font-weight:700;color:#2a9d8f">Half-Day<br><span style="font-size:1.5cqw;color:#264653">R[2,800] / mo (07:00–13:00)</span></div><div style="left:52%;top:28%;width:42%;font:3.4cqw/1 'Poppins';font-weight:700;color:#e76f51">Full-Day<br><span style="font-size:1.5cqw;color:#264653">R[3,950] / mo (07:00–17:30)</span></div></div>` },
      { id: "pres-idea-77-early-learning-s08", layoutLabel: "Packing List", title: "What to Bring",
        html: `<div class="s" style="background:#e76f51"><div style="left:6%;top:28%;width:88%;font:1.5cqw/2.1 'Poppins';color:#fff8ec">Sun hat · Labelled water bottle · Spare clothes · Favourite nap blanket</div></div>` },
      { id: "pres-idea-77-early-learning-s09", layoutLabel: "Open Day", title: "Visit Our Campus",
        html: `<div class="s" style="background:#fff8ec"><div style="left:6%;top:28%;width:88%;font:3.4cqw/1.2 'Poppins';font-weight:700;color:#264653">Saturday Open Morning · 09:00 – 11:30 · Bring the little ones!</div></div>` },
      { id: "pres-idea-77-early-learning-s10", layoutLabel: "Welcome Close", title: "Enrol Today",
        html: `<div class="s" style="background:#264653"><div style="left:6%;top:26%;width:88%;font:5.8cqw/1 'Poppins';font-weight:700;color:#e9c46a">Welcome to<br><span style="color:#fff8ec">the family.</span></div><div style="left:6%;top:74%;width:88%;font:1.15cqw/1 'Space Mono';color:#fff8ec">HELLO@LITTLEMINDS.CO.ZA · [+27 11 000 0000]</div></div>` }
    ]
  },

  /* 78. VOCATIONAL TRADES — Artisans, Engineering & TVET College Deck */
  {
    id: "pres-idea-78-vocational-tvet",
    code: "78",
    name: "TVET Trades",
    fullLabel: "78. TVET Trades",
    bg: "#1f2421",
    accent: "#f4a261",
    fontFamily: "'Roboto Condensed'",
    slides: [
      { id: "pres-idea-78-vocational-tvet-s01", layoutLabel: "Workshop Cover", title: "TVET Trades — Cover",
        html: `<div class="s" style="background:#1f2421"><div style="left:0%;top:82%;width:100%;height:18%;background:#f4a261"></div><div style="left:6%;top:12%;width:88%;font:1.1cqw/1 'Space Mono';color:#f4a261">ACCREDITED ARTISAN TRAINING · N1–N6</div><div style="left:6%;top:26%;width:84%;font:8.6cqw/.9 'Roboto Condensed';font-weight:700;color:#dce1de">SKILLS THAT<br>BUILD CITIES</div><div style="left:6%;top:88%;width:88%;font:1.25cqw/1 'Space Mono';color:#1f2421">ELECTRICAL · WELDING · SOLAR · DIESEL MECHANICS</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s02", layoutLabel: "Workshop Tracks", title: "Four Trade Schools",
        html: `<div class="s" style="background:#dce1de"><div style="left:6%;top:24%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#1f2421">01 · ELECTRICIAN (RED SEAL) .......... 18 MONTHS<br>02 · BOILERMAKER &amp; WELDING ........... 18 MONTHS<br>03 · SOLAR PV INSTALLER (PVGC) ....... 06 MONTHS<br>04 · AUTOMOTIVE DIAGNOSTICS .......... 24 MONTHS</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s03", layoutLabel: "Employment Rate", title: "Placement Result",
        html: `<div class="s" style="background:#f4a261"><div style="left:6%;top:20%;width:88%;font:15cqw/.88 'Roboto Condensed';font-weight:700;color:#1f2421">86%</div><div style="left:6%;top:66%;width:70%;font:1.9cqw/1.3 'Archivo';font-weight:700;color:#1f2421">Apprentices placed into paid employer contracts inside 6 months of trade test.</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s04", layoutLabel: "Hands-On Split", title: "Workshop First",
        html: `<div class="s" style="background:#1f2421"><div style="left:6%;top:28%;width:42%;font:4.8cqw/1 'Roboto Condensed';font-weight:700;color:#f4a261">70% PRACTICAL<br><span style="font-size:1.3cqw;font-family:'Archivo';color:#dce1de">Live industrial bays &amp; rigs</span></div><div style="left:52%;top:28%;width:42%;font:4.8cqw/1 'Roboto Condensed';font-weight:700;color:#dce1de">30% THEORY<br><span style="font-size:1.3cqw;font-family:'Archivo';color:#9ca3af">Safety codes &amp; blueprints</span></div></div>` },
      { id: "pres-idea-78-vocational-tvet-s05", layoutLabel: "SETA Funded", title: "Stipends & Grants",
        html: `<div class="s" style="background:#2b4137"><div style="left:6%;top:26%;width:84%;font:3.6cqw/1.15 'Roboto Condensed';font-weight:700;color:#dce1de">Fully SETA &amp; NSFAS eligible — toolkits &amp; PPE issued on day one.</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s06", layoutLabel: "Industry Partners", title: "Host Employers",
        html: `<div class="s" style="background:#dce1de"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Archivo';color:#1f2421">34 partner factories, mines &amp; solar EPC contractors host mandatory 6-month logbook rotations.</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s07", layoutLabel: "Safety Standard", title: "Zero Incident Bays",
        html: `<div class="s" style="background:#1f2421"><div style="left:6%;top:28%;width:88%;font:3.8cqw/1.1 'Roboto Condensed';font-weight:700;color:#dce1de">OHS-AUDITED WORKSHOPS · REAL LOCKOUT-TAGOUT PROTOCOL</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s08", layoutLabel: "Intake Dates", title: "Trimester Schedule",
        html: `<div class="s" style="background:#dce1de"><div style="left:6%;top:28%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#1f2421">TRIMESTER 1 · JAN 2027 (OPEN)<br>TRIMESTER 2 · MAY 2027<br>TRIMESTER 3 · SEP 2027</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s09", layoutLabel: "Trade Test Pass", title: "Exam Success",
        html: `<div class="s" style="background:#f4a261"><div style="left:6%;top:26%;width:88%;font:4.2cqw/1.1 'Roboto Condensed';font-weight:700;color:#1f2421">92% FIRST-ATTEMPT NAMB TRADE TEST PASS RATE</div></div>` },
      { id: "pres-idea-78-vocational-tvet-s10", layoutLabel: "Register Close", title: "Apply Now",
        html: `<div class="s" style="background:#1f2421"><div style="left:6%;top:26%;width:88%;font:7.6cqw/.9 'Roboto Condensed';font-weight:700;color:#dce1de">BUILD YOUR<br><span style="color:#f4a261">CAREER.</span></div><div style="left:6%;top:76%;width:88%;font:1.15cqw/1 'Space Mono';color:#f4a261">ADMISSIONS@TRADESCOLLEGE.AC.ZA · [+27 11 000 0000]</div></div>` }
    ]
  },

  /* 79. PUBLIC LIBRARY — Literacy, Archive & Community Report */
  {
    id: "pres-idea-79-public-library",
    code: "79",
    name: "Library & Literacy",
    fullLabel: "79. Library & Literacy",
    bg: "#f3eee3",
    accent: "#2f4f4f",
    fontFamily: "'Lora'",
    slides: [
      { id: "pres-idea-79-public-library-s01", layoutLabel: "Catalogue Card Cover", title: "Library & Literacy — Cover",
        html: `<div class="s" style="background:#f3eee3"><div style="left:8%;top:10%;width:84%;height:80%;border:2px solid #2f4f4f;background:#fffdf8"></div><div style="left:12%;top:22%;width:76%;font:1.1cqw/1 'Space Mono';color:#8f3e2f;letter-spacing:.22em">DEWEY 027.4 · ANNUAL READERS REPORT</div><div style="left:12%;top:32%;width:76%;font:6cqw/1 'Lora';font-style:italic;color:#2f4f4f">Open Books,<br>Open Doors</div><div style="left:12%;top:74%;width:76%;border-top:1px solid #2f4f4f33;padding-top:1cqw;font:1.15cqw/1 'Space Mono';color:#2f4f4f">[CITY LIBRARY TRUST] · 14 BRANCHES</div></div>` },
      { id: "pres-idea-79-public-library-s02", layoutLabel: "Circulation Figure", title: "Annual Checkouts",
        html: `<div class="s" style="background:#2f4f4f"><div style="left:6%;top:20%;width:88%;font:14cqw/.88 'Lora';font-style:italic;color:#f3eee3">418k</div><div style="left:6%;top:66%;width:70%;font:1.8cqw/1.3 'Inter';color:#dce5e5">Books, audiobooks &amp; e-readers borrowed free of charge across all 14 branches.</div></div>` },
      { id: "pres-idea-79-public-library-s03", layoutLabel: "Reading Hours", title: "Programmes",
        html: `<div class="s" style="background:#f3eee3"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Lora';color:#2f4f4f">• Toddler story mornings every Tuesday &amp; Thursday<br>• Homework Wi-Fi desks for 600 students daily<br>• Multilingual book clubs in 5 local languages<br>• Free digital CV &amp; job-application labs</div></div>` },
      { id: "pres-idea-79-public-library-s04", layoutLabel: "Top Borrowed", title: "Collection Mix",
        html: `<div class="s" style="background:#fffdf8"><div style="left:6%;top:32%;width:44%;height:16%;background:#2f4f4f"></div><div style="left:51%;top:32%;width:28%;height:16%;background:#8f3e2f"></div><div style="left:80%;top:32%;width:14%;height:16%;background:#b8a992"></div><div style="left:6%;top:54%;width:44%;font:1.1cqw/1 'Space Mono';color:#2f4f4f;text-align:center">CHILDREN'S 48%</div><div style="left:51%;top:54%;width:28%;font:1.1cqw/1 'Space Mono';color:#2f4f4f;text-align:center">FICTION &amp; BIO 34%</div><div style="left:80%;top:54%;width:14%;font:1.1cqw/1 'Space Mono';color:#2f4f4f;text-align:center">STUDY 18%</div></div>` },
      { id: "pres-idea-79-public-library-s05", layoutLabel: "Digital Lab", title: "Connected Study",
        html: `<div class="s" style="background:#8f3e2f"><div style="left:6%;top:26%;width:84%;font:3.6cqw/1.2 'Lora';color:#fffdf8">92,000 free high-speed study sessions logged by high-school &amp; university learners.</div></div>` },
      { id: "pres-idea-79-public-library-s06", layoutLabel: "Mobile Bus", title: "Rural Outreach",
        html: `<div class="s" style="background:#f3eee3"><div style="left:6%;top:26%;width:84%;font:3.2cqw/1.2 'Lora';color:#2f4f4f">Two mobile book buses visit 26 rural schools every fortnight.</div></div>` },
      { id: "pres-idea-79-public-library-s07", layoutLabel: "Volunteer Hours", title: "Community Effort",
        html: `<div class="s" style="background:#2f4f4f"><div style="left:6%;top:28%;width:88%;font:4.6cqw/1 'Lora';color:#f3eee3">6,400 Volunteer Hours<br><span style="font-size:1.4cqw;font-family:'Inter'">Donated by retired teachers &amp; local youth</span></div></div>` },
      { id: "pres-idea-79-public-library-s08", layoutLabel: "Wish List", title: "2027 Needs",
        html: `<div class="s" style="background:#fffdf8"><div style="left:6%;top:28%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#2f4f4f">2,000 NEW MOTHER-TONGUE CHILDREN'S BOOKS<br>SOLAR INVERTER BACKUP FOR 4 STUDY HALLS<br>20 BRAILLE &amp; LARGE-PRINT READERS</div></div>` },
      { id: "pres-idea-79-public-library-s09", layoutLabel: "Membership", title: "Free Access",
        html: `<div class="s" style="background:#b8a992"><div style="left:6%;top:26%;width:88%;font:4cqw/1.15 'Lora';font-style:italic;color:#1e2929">Every resident qualifies for a free card — bring ID &amp; proof of address.</div></div>` },
      { id: "pres-idea-79-public-library-s10", layoutLabel: "Library Close", title: "Visit & Donate",
        html: `<div class="s" style="background:#2f4f4f"><div style="left:6%;top:26%;width:88%;font:6cqw/1 'Lora';font-style:italic;color:#f3eee3">Keep the pages turning.</div><div style="left:6%;top:72%;width:88%;font:1.15cqw/1 'Space Mono';color:#b8a992">FRIENDS@LIBRARY.ORG.ZA · MON–SAT 08:30–17:30</div></div>` }
    ]
  },

  /* 80. DEBATE & ARTS — School Cultural Week & Festival Deck */
  {
    id: "pres-idea-80-school-arts-week",
    code: "80",
    name: "Arts & Debate Week",
    fullLabel: "80. Arts & Debate Week",
    bg: "#ff6f59",
    accent: "#254441",
    fontFamily: "'Syne'",
    slides: [
      { id: "pres-idea-80-school-arts-week-s01", layoutLabel: "Festival Poster Cover", title: "Arts & Debate Week — Cover",
        html: `<div class="s" style="background:#ff6f59"><div style="left:6%;top:12%;width:88%;font:1.15cqw/1 'Space Mono';color:#254441">CULTURAL FESTIVAL · 2027</div><div style="left:6%;top:24%;width:88%;font:7.6cqw/.92 'Syne';font-weight:800;color:#fff5e4">VOICE,<br>STAGE &amp;<br><span style="color:#254441">CANVAS</span></div></div>` },
      { id: "pres-idea-80-school-arts-week-s02", layoutLabel: "Lineup Days", title: "5-Day Programme",
        html: `<div class="s" style="background:#254441"><div style="left:6%;top:24%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#fff5e4">MON · INTER-SCHOOL DEBATE HEATS<br>TUE · FINE ART &amp; PHOTO GALLERY<br>WED · CHOIR &amp; ORCHESTRA NIGHT<br>THU · ONE-ACT DRAMA FINALS<br>FRI · GALA SHOWCASE &amp; AWARDS</div></div>` },
      { id: "pres-idea-80-school-arts-week-s03", layoutLabel: "Participant Stat", title: "Student Cast",
        html: `<div class="s" style="background:#fff5e4"><div style="left:6%;top:20%;width:88%;font:14cqw/.88 'Syne';font-weight:800;color:#ff6f59">310</div><div style="left:6%;top:66%;width:68%;font:1.8cqw/1.3 'Inter';color:#254441">Student debaters, musicians, actors &amp; visual artists taking the stage.</div></div>` },
      { id: "pres-idea-80-school-arts-week-s04", layoutLabel: "Debate Motion", title: "Final Round Motion",
        html: `<div class="s" style="background:#254441"><div style="left:8%;top:28%;width:84%;font:3.4cqw/1.2 'Syne';font-weight:700;color:#ff6f59">“This House believes schools should dedicate equal funding to arts and STEM.”</div></div>` },
      { id: "pres-idea-80-school-arts-week-s05", layoutLabel: "Judges Panel", title: "Adjudicators",
        html: `<div class="s" style="background:#ff6f59"><div style="left:6%;top:28%;width:88%;font:2.6cqw/1.3 'Syne';font-weight:700;color:#254441">University debate coaches · Local playwright · Regional gallery curator</div></div>` },
      { id: "pres-idea-80-school-arts-week-s06", layoutLabel: "Ticket Info", title: "Audience Passes",
        html: `<div class="s" style="background:#fff5e4"><div style="left:6%;top:28%;width:42%;font:3.4cqw/1 'Syne';font-weight:800;color:#254441">STUDENTS<br><span style="color:#ff6f59">R[30]</span></div><div style="left:52%;top:28%;width:42%;font:3.4cqw/1 'Syne';font-weight:800;color:#254441">PARENTS<br><span style="color:#ff6f59">R[80]</span></div></div>` },
      { id: "pres-idea-80-school-arts-week-s07", layoutLabel: "Venue Guide", title: "Campus Stages",
        html: `<div class="s" style="background:#254441"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Inter';color:#fff5e4">Main Auditorium · Art Atrium · Amphitheatre Courtyard</div></div>` },
      { id: "pres-idea-80-school-arts-week-s08", layoutLabel: "Trophies", title: "Awards",
        html: `<div class="s" style="background:#fff5e4"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#254441">BEST SPEAKER · BEST ENSEMBLE · PEOPLE'S CHOICE ART</div></div>` },
      { id: "pres-idea-80-school-arts-week-s09", layoutLabel: "Refreshments", title: "Parent Guild",
        html: `<div class="s" style="background:#ff6f59"><div style="left:6%;top:28%;width:88%;font:3.2cqw/1.2 'Syne';font-weight:700;color:#fff5e4">Artisan coffee &amp; bake stall nightly from 17:30 — proceeds fund bursaries.</div></div>` },
      { id: "pres-idea-80-school-arts-week-s10", layoutLabel: "Curtain Close", title: "Opening Night",
        html: `<div class="s" style="background:#254441"><div style="left:6%;top:26%;width:88%;font:6.4cqw/.94 'Syne';font-weight:800;color:#fff5e4">CURTAIN<br><span style="color:#ff6f59">UP.</span></div><div style="left:6%;top:74%;width:88%;font:1.15cqw/1 'Space Mono';color:#fff5e4">CULTURE@SCHOOL.EDU.ZA · MAIN HALL</div></div>` }
    ]
  },

  /* 81. ED POLICY — District Literacy & Numeracy Strategy */
  {
    id: "pres-idea-81-education-policy",
    code: "81",
    name: "Education Policy",
    fullLabel: "81. Education Policy",
    bg: "#eef0f2",
    accent: "#145374",
    fontFamily: "'Fira Sans'",
    slides: [
      { id: "pres-idea-81-education-policy-s01", layoutLabel: "Policy Brief Cover", title: "Education Policy — Cover",
        html: `<div class="s" style="background:#145374"><div style="left:6%;top:12%;width:88%;font:1.1cqw/1 'Space Mono';color:#e8c547">DISTRICT BRIEFING · 2027–2030</div><div style="left:6%;top:26%;width:84%;font:6.2cqw/1 'Fira Sans';font-weight:900;color:#eef0f2">Foundational<br>Reading &amp; Maths<br>Turnaround</div></div>` },
      { id: "pres-idea-81-education-policy-s02", layoutLabel: "Target Metric", title: "2030 Benchmark",
        html: `<div class="s" style="background:#e8c547"><div style="left:6%;top:20%;width:88%;font:14cqw/.88 'Fira Sans';font-weight:900;color:#145374">85%</div><div style="left:6%;top:66%;width:72%;font:1.9cqw/1.3 'Inter';font-weight:700;color:#145374">Grade 4 learners reading for meaning in home language by 2030.</div></div>` },
      { id: "pres-idea-81-education-policy-s03", layoutLabel: "Three Priorities", title: "Core Levers",
        html: `<div class="s" style="background:#eef0f2"><div style="left:6%;top:28%;width:27%;height:48%;background:#145374"></div><div style="left:9%;top:38%;width:21%;font:2cqw/1.2 'Fira Sans';font-weight:700;color:#eef0f2">Teacher Coaching</div><div style="left:36.5%;top:28%;width:27%;height:48%;background:#00334e"></div><div style="left:39.5%;top:38%;width:21%;font:2cqw/1.2 'Fira Sans';font-weight:700;color:#e8c547">Structured Books</div><div style="left:67%;top:28%;width:27%;height:48%;background:#e8c547"></div><div style="left:70%;top:38%;width:21%;font:2cqw/1.2 'Fira Sans';font-weight:700;color:#145374">Term Diagnostics</div></div>` },
      { id: "pres-idea-81-education-policy-s04", layoutLabel: "School Reach", title: "District Footprint",
        html: `<div class="s" style="background:#00334e"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#eef0f2">148 PRIMARY SCHOOLS · 92,400 LEARNERS · 2,840 TEACHERS</div></div>` },
      { id: "pres-idea-81-education-policy-s05", layoutLabel: "Budget Split", title: "Funding Allocation",
        html: `<div class="s" style="background:#eef0f2"><div style="left:6%;top:32%;width:48%;height:16%;background:#145374"></div><div style="left:55%;top:32%;width:26%;height:16%;background:#e8c547"></div><div style="left:82%;top:32%;width:12%;height:16%;background:#00334e"></div><div style="left:6%;top:54%;width:48%;font:1.1cqw/1 'Space Mono';color:#145374;text-align:center">COACHES 54%</div><div style="left:55%;top:54%;width:26%;font:1.1cqw/1 'Space Mono';color:#145374;text-align:center">READERS 30%</div><div style="left:82%;top:54%;width:12%;font:1.1cqw/1 'Space Mono';color:#145374;text-align:center">DATA 16%</div></div>` },
      { id: "pres-idea-81-education-policy-s06", layoutLabel: "Evidence Gain", title: "Pilot Uplift",
        html: `<div class="s" style="background:#145374"><div style="left:6%;top:26%;width:84%;font:3.8cqw/1.15 'Fira Sans';font-weight:900;color:#eef0f2">+19 percentage points in Grade 3 oral reading fluency after 24 weeks.</div></div>` },
      { id: "pres-idea-81-education-policy-s07", layoutLabel: "Accountability", title: "Quarterly Reviews",
        html: `<div class="s" style="background:#eef0f2"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Inter';color:#00334e">Open district dashboards published every term tracking book delivery &amp; attendance.</div></div>` },
      { id: "pres-idea-81-education-policy-s08", layoutLabel: "Partners", title: "Coalition",
        html: `<div class="s" style="background:#00334e"><div style="left:6%;top:28%;width:88%;font:2.6cqw/1.3 'Fira Sans';font-weight:700;color:#e8c547">Provincial Dept · Teacher Unions · Parent Committees · Local Foundations</div></div>` },
      { id: "pres-idea-81-education-policy-s09", layoutLabel: "Milestones", title: "Rollout Pace",
        html: `<div class="s" style="background:#eef0f2"><div style="left:6%;top:28%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#145374">2027 · 40 PRIORITY SCHOOLS<br>2028 · 95 SCHOOLS CONNECTED<br>2029 · FULL DISTRICT COVERAGE</div></div>` },
      { id: "pres-idea-81-education-policy-s10", layoutLabel: "Policy Close", title: "Contact Office",
        html: `<div class="s" style="background:#145374"><div style="left:6%;top:26%;width:88%;font:6cqw/.96 'Fira Sans';font-weight:900;color:#eef0f2">Every child<br><span style="color:#e8c547">reading well.</span></div><div style="left:6%;top:74%;width:88%;font:1.15cqw/1 'Space Mono';color:#eef0f2">POLICY@DISTRICTEDU.GOV.ZA</div></div>` }
    ]
  },

  /* 82. ALUMNI ENDOWMENT — Giving Campaign & Scholarship Drive */
  {
    id: "pres-idea-82-alumni-endowment",
    code: "82",
    name: "Alumni Endowment",
    fullLabel: "82. Alumni Endowment",
    bg: "#162a3a",
    accent: "#d1a054",
    fontFamily: "'Cormorant Garamond'",
    slides: [
      { id: "pres-idea-82-alumni-endowment-s01", layoutLabel: "Heritage Crest Cover", title: "Alumni Endowment — Cover",
        html: `<div class="s" style="background:#162a3a"><div style="left:6%;top:9%;width:88%;height:82%;border:1px solid #d1a054"></div><div style="left:12%;top:24%;width:76%;font:1.2cqw/1 'Archivo';color:#d1a054;text-align:center;letter-spacing:.34em">100TH ANNIVERSARY CAMPAIGN</div><div style="left:12%;top:34%;width:76%;font:7.4cqw/.92 'Cormorant Garamond';font-style:italic;color:#f4efe6;text-align:center">Pass the Lantern</div><div style="left:12%;top:74%;width:76%;font:1.2cqw/1 'Archivo';color:#c9d3dc;text-align:center;letter-spacing:.22em">R100M PERPETUAL BURSARY FUND</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s02", layoutLabel: "Progress Bar", title: "Campaign Total",
        html: `<div class="s" style="background:#f4efe6"><div style="left:6%;top:18%;width:88%;font:11cqw/.9 'Cormorant Garamond';font-weight:600;color:#162a3a">R68.4M</div><div style="left:6%;top:54%;width:88%;height:9%;background:#ded5c4"></div><div style="left:6%;top:54%;width:60%;height:9%;background:#d1a054"></div><div style="left:6%;top:68%;width:88%;font:1.2cqw/1 'Space Mono';color:#162a3a">68% PLEDGED TOWARD R100M CENTENARY GOAL</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s03", layoutLabel: "Scholar Stories", title: "Impact So Far",
        html: `<div class="s" style="background:#162a3a"><div style="left:6%;top:26%;width:84%;font:3.8cqw/1.2 'Cormorant Garamond';font-style:italic;color:#f4efe6">“A single bursary changed not just my degree — it lifted my entire family forward.”</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s04", layoutLabel: "Giving Levels", title: "Naming Circles",
        html: `<div class="s" style="background:#f4efe6"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#162a3a">FOUNDER'S CIRCLE .......... R[1,000,000]+<br>CENTENARY FELLOW .......... R[250,000]<br>CLASS LEGACY GIFT ......... R[50,000]<br>MONTHLY PATRON ............ R[500] / MO</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s05", layoutLabel: "Governance", title: "Independent Trust",
        html: `<div class="s" style="background:#d1a054"><div style="left:6%;top:26%;width:84%;font:3.8cqw/1.2 'Cormorant Garamond';font-weight:600;color:#162a3a">Section 18A tax-deductible receipts issued on every contribution.</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s06", layoutLabel: "Alumni Reach", title: "Global Network",
        html: `<div class="s" style="background:#162a3a"><div style="left:6%;top:28%;width:88%;font:4.2cqw/1 'Cormorant Garamond';color:#f4efe6">14,800 living alumni across 38 countries.</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s07", layoutLabel: "Reunion Weekend", title: "Centenary Date",
        html: `<div class="s" style="background:#f4efe6"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Archivo';color:#162a3a">FRI · Campus tours &amp; archive launch<br>SAT · Centenary black-tie dinner<br>SUN · Chapel service &amp; family picnic</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s08", layoutLabel: "Matching Gift", title: "Challenge Grant",
        html: `<div class="s" style="background:#162a3a"><div style="left:6%;top:26%;width:84%;font:3.8cqw/1.2 'Cormorant Garamond';color:#d1a054">Every new monthly pledge in 2027 is matched 1:1 by the Founders Council.</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s09", layoutLabel: "Allocation", title: "Fund Mandate",
        html: `<div class="s" style="background:#f4efe6"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Space Mono';color:#162a3a">TUITION BURSARIES 70% · BOARDING 20% · BOOKS 10%</div></div>` },
      { id: "pres-idea-82-alumni-endowment-s10", layoutLabel: "Pledge Close", title: "Make Your Gift",
        html: `<div class="s" style="background:#162a3a"><div style="left:6%;top:26%;width:88%;font:6.4cqw/.96 'Cormorant Garamond';font-style:italic;color:#f4efe6;text-align:center">Give forward.</div><div style="left:6%;top:70%;width:88%;font:1.15cqw/1 'Archivo';color:#d1a054;text-align:center;letter-spacing:.24em">ALUMNI@SCHOOLTRUST.ORG.ZA</div></div>` }
    ]
  }
];
