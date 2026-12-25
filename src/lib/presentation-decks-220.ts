/**
 * DRIX STUDIO — 102 Distinct 10-Slide Presentation Decks (1,020 unique slides total)
 * Decks 01–22 preserve Slide 1 (Cover) and Slide 2 (Layout 2) 100% verbatim from the user's designs.
 * Decks 23–32 add 10 brand-new original 10-slide presentation themes.
 * Decks 33–42 add 10 editorial, flat print-grade 10-slide themes in the user's design grammar.
 * Decks 43–62 add 20 advanced industry-specific 10-slide decks with distinct layouts and visual systems.
 * Decks 63–102 add 40 more decks: Weather, Sports, Education/School Reports, Business Meetings & Civic/Science.
 */

import { PRESENTATION_DECKS_EXTRA_10 } from "./presentation-decks-extra-10.ts";
import { PRESENTATION_DECKS_EXTRA_43_52 } from "./presentation-decks-extra-43-52.ts";
import { PRESENTATION_DECKS_EXTRA_53_62 } from "./presentation-decks-extra-53-62.ts";
import { PRESENTATION_DECKS_EXTRA_63_72 } from "./presentation-decks-extra-63-72.ts";
import { PRESENTATION_DECKS_EXTRA_73_82 } from "./presentation-decks-extra-73-82.ts";
import { PRESENTATION_DECKS_EXTRA_83_92 } from "./presentation-decks-extra-83-92.ts";
import { PRESENTATION_DECKS_EXTRA_93_102 } from "./presentation-decks-extra-93-102.ts";
import { enrichPresentationDecks } from "./presentation-topic-enricher.ts";

export type PresentationDeckSlide = {
  id: string;
  layoutLabel: string;
  title: string;
  html: string;
};

export type PresentationDeck10 = {
  id: string;
  code: string;
  name: string;
  fullLabel: string;
  bg: string;
  accent: string;
  fontFamily: string;
  slides: PresentationDeckSlide[];
};

export const PRESENTATION_DECKS_22: PresentationDeck10[] = enrichPresentationDecks([
  {
    "id": "pres-idea-01-swiss-grid",
    "code": "01",
    "name": "Swiss Grid",
    "fullLabel": "01. Swiss Grid",
    "bg": "#f2f0eb",
    "accent": "#e3261a",
    "fontFamily": "'Archivo Black'",
    "slides": [
      {
        "id": "pres-idea-01-swiss-grid-s01",
        "layoutLabel": "Cover",
        "title": "Swiss Grid — Cover",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#0002 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:62.5%;top:0%;width:25%;height:50%;background:#e3261a\"></div><div style=\"left:6%;top:56%;width:90%;font:12cqw/1.05 'Archivo Black';color:#111;letter-spacing:-.04em\">vision®</div><div style=\"left:6%;top:86%;width:40%;font:2cqw/1.05 'Inter';color:#111;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s02",
        "layoutLabel": "Layout 2",
        "title": "Swiss Grid — Content",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:6%;top:20%;width:20%;height:62%;border-top:.8cqw solid #e3261a\"></div><div style=\"left:6%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">1</div><div style=\"left:6%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Context</div><div style=\"left:29%;top:20%;width:20%;height:62%;border-top:.8cqw solid #111\"></div><div style=\"left:29%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">2</div><div style=\"left:29%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Opportunity</div><div style=\"left:52%;top:20%;width:20%;height:62%;border-top:.8cqw solid #111\"></div><div style=\"left:52%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">3</div><div style=\"left:52%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Plan</div><div style=\"left:75%;top:20%;width:20%;height:62%;border-top:.8cqw solid #111\"></div><div style=\"left:75%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">4</div><div style=\"left:75%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s03",
        "layoutLabel": "Grid Index",
        "title": "Index & Structure",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#00000018 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:6.25%;top:5%;width:50%;font:1.25cqw/1 'Inter';font-weight:700;color:#e3261a;letter-spacing:.18em;text-transform:uppercase\">SWISS INDEX</div><div style=\"left:87.5%;top:5%;width:6.25%;font:1.25cqw/1 'Inter';font-weight:700;color:#111;text-align:right\">03</div><div style=\"left:0%;top:18%;width:12.5%;height:82%;background:#e3261a\"></div><div style=\"left:18.75%;top:22%;width:75%;font:6.8cqw/.95 'Archivo Black';color:#111\">FOUR<br>MODULES.</div><div style=\"left:18.75%;top:66%;width:17%;height:22%;border-top:.7cqw solid #111\"></div><div style=\"left:18.75%;top:70%;width:17%;font:3.4cqw/1 'Archivo Black';color:#e3261a\">01</div><div style=\"left:18.75%;top:80%;width:17%;font:1.5cqw/1.2 'Inter';font-weight:700;color:#111\">Situation</div><div style=\"left:37.5%;top:66%;width:17%;height:22%;border-top:.7cqw solid #111\"></div><div style=\"left:37.5%;top:70%;width:17%;font:3.4cqw/1 'Archivo Black';color:#e3261a\">02</div><div style=\"left:37.5%;top:80%;width:17%;font:1.5cqw/1.2 'Inter';font-weight:700;color:#111\">System</div><div style=\"left:56.25%;top:66%;width:17%;height:22%;border-top:.7cqw solid #111\"></div><div style=\"left:56.25%;top:70%;width:17%;font:3.4cqw/1 'Archivo Black';color:#e3261a\">03</div><div style=\"left:56.25%;top:80%;width:17%;font:1.5cqw/1.2 'Inter';font-weight:700;color:#111\">Proof</div><div style=\"left:75%;top:66%;width:17%;height:22%;border-top:.7cqw solid #111\"></div><div style=\"left:75%;top:70%;width:17%;font:3.4cqw/1 'Archivo Black';color:#e3261a\">04</div><div style=\"left:75%;top:80%;width:17%;font:1.5cqw/1.2 'Inter';font-weight:700;color:#111\">Action</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s04",
        "layoutLabel": "Asymmetric Block",
        "title": "Core Thesis",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#00000018 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:6.25%;top:5%;width:50%;font:1.25cqw/1 'Inter';font-weight:700;color:#e3261a;letter-spacing:.18em;text-transform:uppercase\">THESIS</div><div style=\"left:87.5%;top:5%;width:6.25%;font:1.25cqw/1 'Inter';font-weight:700;color:#111;text-align:right\">04</div><div style=\"left:62.5%;top:0%;width:37.5%;height:100%;background:#111\"></div><div style=\"left:6.25%;top:28%;width:50%;font:5.2cqw/1.02 'Archivo Black';color:#111\">Clarity<br>is a strict<br>grid.</div><div style=\"left:68.75%;top:32%;width:25%;font:1.65cqw/1.55 'Inter';color:#f2f0eb\">Every typographic decision serves hierarchy, alignment and instant comprehension.</div><div style=\"left:68.75%;top:66%;width:12.5%;height:18%;background:#e3261a\"></div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s05",
        "layoutLabel": "Data Bars",
        "title": "Performance",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#00000018 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:6.25%;top:5%;width:50%;font:1.25cqw/1 'Inter';font-weight:700;color:#e3261a;letter-spacing:.18em;text-transform:uppercase\">METRICS</div><div style=\"left:87.5%;top:5%;width:6.25%;font:1.25cqw/1 'Inter';font-weight:700;color:#111;text-align:right\">05</div><div style=\"left:6.25%;top:16%;width:60%;font:4.2cqw/1 'Archivo Black';color:#111\">Quarterly lift</div><div style=\"left:12.5%;top:70.64%;width:12.5%;height:17.36%;background:#111\"></div><div style=\"left:12.5%;top:63.64%;width:12.5%;font:2.2cqw/1 'Archivo Black';color:#111;text-align:center\">28%</div><div style=\"left:12.5%;top:90%;width:12.5%;font:1.3cqw/1 'Inter';font-weight:700;color:#111;text-align:center\">Q1</div><div style=\"left:31.25%;top:60.72%;width:12.5%;height:27.28%;background:#111\"></div><div style=\"left:31.25%;top:53.72%;width:12.5%;font:2.2cqw/1 'Archivo Black';color:#111;text-align:center\">44%</div><div style=\"left:31.25%;top:90%;width:12.5%;font:1.3cqw/1 'Inter';font-weight:700;color:#111;text-align:center\">Q2</div><div style=\"left:50%;top:49.56%;width:12.5%;height:38.44%;background:#111\"></div><div style=\"left:50%;top:42.56%;width:12.5%;font:2.2cqw/1 'Archivo Black';color:#111;text-align:center\">62%</div><div style=\"left:50%;top:90%;width:12.5%;font:1.3cqw/1 'Inter';font-weight:700;color:#111;text-align:center\">Q3</div><div style=\"left:68.75%;top:37.160000000000004%;width:12.5%;height:50.839999999999996%;background:#e3261a\"></div><div style=\"left:68.75%;top:30.160000000000004%;width:12.5%;font:2.2cqw/1 'Archivo Black';color:#e3261a;text-align:center\">82%</div><div style=\"left:68.75%;top:90%;width:12.5%;font:1.3cqw/1 'Inter';font-weight:700;color:#111;text-align:center\">Q4</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s06",
        "layoutLabel": "Ruled Table",
        "title": "Deliverables Matrix",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#00000018 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:6.25%;top:5%;width:50%;font:1.25cqw/1 'Inter';font-weight:700;color:#e3261a;letter-spacing:.18em;text-transform:uppercase\">MATRIX</div><div style=\"left:87.5%;top:5%;width:6.25%;font:1.25cqw/1 'Inter';font-weight:700;color:#111;text-align:right\">06</div><div style=\"left:6.25%;top:15%;width:75%;font:3.8cqw/1 'Archivo Black';color:#111\">Ownership matrix</div><div style=\"left:6.25%;top:34%;width:87.5%;height:12%;border-top:.25cqw solid #111\"></div><div style=\"left:6.25%;top:37.5%;width:25%;font:1.8cqw/1 'Archivo Black';color:#111\">Brand</div><div style=\"left:37.5%;top:37.5%;width:30%;font:1.6cqw/1 'Inter';color:#333\">System v2</div><div style=\"left:75%;top:37.5%;width:18.75%;font:1.4cqw/1 'Inter';font-weight:700;color:#e3261a;text-align:right;text-transform:uppercase\">Done</div><div style=\"left:6.25%;top:47%;width:87.5%;height:12%;border-top:.25cqw solid #111\"></div><div style=\"left:6.25%;top:50.5%;width:25%;font:1.8cqw/1 'Archivo Black';color:#111\">Product</div><div style=\"left:37.5%;top:50.5%;width:30%;font:1.6cqw/1 'Inter';color:#333\">Core UI</div><div style=\"left:75%;top:50.5%;width:18.75%;font:1.4cqw/1 'Inter';font-weight:700;color:#111;text-align:right;text-transform:uppercase\">Active</div><div style=\"left:6.25%;top:60%;width:87.5%;height:12%;border-top:.25cqw solid #111\"></div><div style=\"left:6.25%;top:63.5%;width:25%;font:1.8cqw/1 'Archivo Black';color:#111\">Campaign</div><div style=\"left:37.5%;top:63.5%;width:30%;font:1.6cqw/1 'Inter';color:#333\">Rollout</div><div style=\"left:75%;top:63.5%;width:18.75%;font:1.4cqw/1 'Inter';font-weight:700;color:#111;text-align:right;text-transform:uppercase\">Next</div><div style=\"left:6.25%;top:73%;width:87.5%;height:12%;border-top:.25cqw solid #111\"></div><div style=\"left:6.25%;top:76.5%;width:25%;font:1.8cqw/1 'Archivo Black';color:#111\">Report</div><div style=\"left:37.5%;top:76.5%;width:30%;font:1.6cqw/1 'Inter';color:#333\">Board PDF</div><div style=\"left:75%;top:76.5%;width:18.75%;font:1.4cqw/1 'Inter';font-weight:700;color:#111;text-align:right;text-transform:uppercase\">Q4</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s07",
        "layoutLabel": "Big Figure",
        "title": "Headline Stat",
        "html": "<div class=\"s\" style=\"background:#e3261a\"><div style=\"left:6.25%;top:8%;width:50%;font:1.3cqw/1 'Inter';font-weight:700;color:#fff;letter-spacing:.22em\">07 · BENCHMARK</div><div style=\"left:6.25%;top:22%;width:88%;font:18cqw/.88 'Archivo Black';color:#111\">94%</div><div style=\"left:6.25%;top:72%;width:60%;font:2.6cqw/1.2 'Inter';font-weight:700;color:#fff\">On-time campaign delivery across every regional studio.</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s08",
        "layoutLabel": "Two Column",
        "title": "Before / After",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#00000018 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:6.25%;top:5%;width:50%;font:1.25cqw/1 'Inter';font-weight:700;color:#e3261a;letter-spacing:.18em;text-transform:uppercase\">CONTRAST</div><div style=\"left:87.5%;top:5%;width:6.25%;font:1.25cqw/1 'Inter';font-weight:700;color:#111;text-align:right\">08</div><div style=\"left:6.25%;top:24%;width:37.5%;height:62%;background:#111\"></div><div style=\"left:9%;top:30%;width:32%;font:2.2cqw/1 'Archivo Black';color:#e3261a\">BEFORE</div><div style=\"left:9%;top:42%;width:32%;font:1.55cqw/1.75 'Inter';color:#f2f0eb\">Ad-hoc slides<br>Mixed typefaces<br>Slow reviews</div><div style=\"left:50%;top:24%;width:43.75%;height:62%;border:.5cqw solid #111;background:#fff\"></div><div style=\"left:53.5%;top:30%;width:36%;font:2.2cqw/1 'Archivo Black';color:#111\">AFTER</div><div style=\"left:53.5%;top:42%;width:36%;font:1.55cqw/1.75 'Inter';color:#111\">Strict modular grid<br>Unified type scale<br>Instant publishing</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s09",
        "layoutLabel": "Statement",
        "title": "Swiss Principle",
        "html": "<div class=\"s\" style=\"background:#111\"><div style=\"left:6.25%;top:5%;width:50%;font:1.25cqw/1 'Inter';font-weight:700;color:#e3261a;letter-spacing:.18em;text-transform:uppercase\">PRINCIPLE</div><div style=\"left:87.5%;top:5%;width:6.25%;font:1.25cqw/1 'Inter';font-weight:700;color:#111;text-align:right\">09</div><div style=\"left:6.25%;top:28%;width:12.5%;height:1.8%;background:#e3261a\"></div><div style=\"left:6.25%;top:34%;width:80%;font:4.6cqw/1.08 'Archivo Black';color:#f2f0eb\">Form follows structure. Less ornament. More signal.</div><div style=\"left:6.25%;top:76%;width:50%;font:1.4cqw/1 'Inter';color:#e3261a;letter-spacing:.2em;text-transform:uppercase\">SWISS GRID · EDITION 01</div></div>"
      },
      {
        "id": "pres-idea-01-swiss-grid-s10",
        "layoutLabel": "Closing Grid",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#00000018 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:6.25%;top:5%;width:50%;font:1.25cqw/1 'Inter';font-weight:700;color:#e3261a;letter-spacing:.18em;text-transform:uppercase\">ACTION</div><div style=\"left:87.5%;top:5%;width:6.25%;font:1.25cqw/1 'Inter';font-weight:700;color:#111;text-align:right\">10</div><div style=\"left:0%;top:70%;width:100%;height:30%;background:#111\"></div><div style=\"left:6.25%;top:22%;width:80%;font:7.6cqw/.96 'Archivo Black';color:#111\">Ship it<br>Monday.</div><div style=\"left:6.25%;top:78%;width:50%;font:1.55cqw/1.5 'Inter';color:#f2f0eb\">01 Approve grid · 02 Assign owners · 03 Publish final deck</div><div style=\"left:75%;top:76%;width:18.75%;height:14%;background:#e3261a\"></div><div style=\"left:75%;top:80.5%;width:18.75%;font:1.6cqw/1 'Archivo Black';color:#fff;text-align:center\">BEGIN →</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-02-magazine-masthead",
    "code": "02",
    "name": "Magazine Masthead",
    "fullLabel": "02. Magazine Masthead",
    "bg": "#ebe4d2",
    "accent": "#8a5a2b",
    "fontFamily": "'Bodoni Moda'",
    "slides": [
      {
        "id": "pres-idea-02-magazine-masthead-s01",
        "layoutLabel": "Cover",
        "title": "Magazine Masthead — Cover",
        "html": "<div class=\"s\" style=\"background:#1f3a2e\"><div style=\"left:0%;top:3%;width:100%;font:19cqw/1.05 'Bodoni Moda';color:#efe6d0;text-align:center\">ATELIER</div><div style=\"left:30%;top:34%;width:40%;height:66%;background:linear-gradient(#c9a66b,#7d5a32);border-radius:20cqw 20cqw 0 0\"></div><div style=\"left:5%;top:48%;width:22%;font:3cqw/1.05 'Bodoni Moda';color:#efe6d0;font-style:italic\">The future<br>of [topic]</div><div style=\"left:74%;top:88%;width:22%;font:1.8cqw/1.05 'Inter';color:#efe6d0;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s02",
        "layoutLabel": "Layout 2",
        "title": "Magazine Masthead — Content",
        "html": "<div class=\"s\" style=\"background:#ebe4d2\"><div style=\"left:6%;top:6%;width:88%;font:2cqw/1.05 'Inter';color:#1f3a2e;text-transform:uppercase;letter-spacing:.3em;\">CONTENTS</div><div style=\"left:6%;top:18%;width:40%;font:30cqw/1.05 'Bodoni Moda';color:#8a5a2b;\">01</div><div style=\"left:52%;top:18%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Context</div><div style=\"left:52%;top:36%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Opportunity</div><div style=\"left:52%;top:54%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Plan</div><div style=\"left:52%;top:72%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Next steps</div><div style=\"left:0%;top:88%;width:100%;height:12%;background:#1f3a2e\"></div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s03",
        "layoutLabel": "Editorial Opener",
        "title": "Feature Story",
        "html": "<div class=\"s\" style=\"background:#ebe4d2\"><div style=\"left:6%;top:5%;width:88%;font:1.15cqw/1 'Inter';letter-spacing:.34em;color:#1f3a2e;text-transform:uppercase\">ISSUE 04 &nbsp;·&nbsp; FEATURE ESSAY &nbsp;·&nbsp; PAGE 03</div><div style=\"left:6%;top:10%;width:88%;height:.2%;background:#1f3a2e\"></div><div style=\"left:6%;top:18%;width:42%;font:12cqw/.9 'Bodoni Moda';color:#8a5a2b\">01</div><div style=\"left:6%;top:48%;width:42%;font:4.2cqw/1.06 'Bodoni Moda';color:#1f3a2e\">The Quiet Return of Timeless Craft</div><div style=\"left:54%;top:20%;width:40%;font:1.65cqw/1.7 'Inter';color:#3e392f\">In an era defined by velocity, enduring publications earn attention through proportion, calm pacing and deliberate editorial voice. Every spread invites the reader to pause.</div><div style=\"left:54%;top:66%;width:40%;height:22%;background:#1f3a2e\"></div><div style=\"left:57%;top:72%;width:34%;font:2.1cqw/1.25 'Bodoni Moda';color:#ebe4d2;font-style:italic\">“Design should age like linen, not trends.”</div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s04",
        "layoutLabel": "Double Spread",
        "title": "Photo & Column",
        "html": "<div class=\"s\" style=\"background:#1f3a2e\"><div style=\"left:0%;top:0%;width:48%;height:100%;background:linear-gradient(155deg,#c9a66b,#6f4c28)\"></div><div style=\"left:54%;top:14%;width:40%;font:1.2cqw/1 'Inter';letter-spacing:.28em;color:#c9a66b;text-transform:uppercase\">THE CHAPTER · 04</div><div style=\"left:54%;top:24%;width:40%;font:4.6cqw/1.06 'Bodoni Moda';color:#ebe4d2\">Texture,<br>Light &amp;<br>Balance.</div><div style=\"left:54%;top:64%;width:38%;font:1.5cqw/1.65 'Inter';color:#d7d0be\">Warm mineral palettes paired with classical high-contrast serifs establish immediate authority across print and screen.</div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s05",
        "layoutLabel": "Drop Cap Essay",
        "title": "Essay Column",
        "html": "<div class=\"s\" style=\"background:#ebe4d2\"><div style=\"left:6%;top:6%;width:88%;font:1.15cqw/1 'Inter';letter-spacing:.3em;color:#8a5a2b;text-transform:uppercase\">MONOGRAPH · 05</div><div style=\"left:6%;top:11%;width:88%;height:.15%;background:#1f3a2e55\"></div><div style=\"left:8%;top:20%;width:14%;font:14cqw/.85 'Bodoni Moda';color:#1f3a2e\">A</div><div style=\"left:21%;top:23%;width:30%;font:1.55cqw/1.75 'Inter';color:#2d2a23\">well-edited issue reads like a conversation with an expert. By limiting each spread to one dominant thought, clarity replaces clutter.</div><div style=\"left:56%;top:23%;width:36%;font:1.55cqw/1.75 'Inter';color:#2d2a23\">Our editorial architecture blends classical proportions with modern digital reach — ready for keynote projection or archival print.</div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s06",
        "layoutLabel": "Masthead Band",
        "title": "Issue Figures",
        "html": "<div class=\"s\" style=\"background:#ebe4d2\"><div style=\"left:0%;top:0%;width:100%;height:30%;background:#1f3a2e\"></div><div style=\"left:0%;top:7%;width:100%;font:8.5cqw/1 'Bodoni Moda';color:#ebe4d2;text-align:center\">BY THE NUMBERS</div><div style=\"left:8%;top:46%;width:24%;font:6.5cqw/1 'Bodoni Moda';color:#8a5a2b;text-align:center\">42K</div><div style=\"left:8%;top:68%;width:24%;font:1.3cqw/1.3 'Inter';letter-spacing:.2em;color:#1f3a2e;text-align:center;text-transform:uppercase\">Monthly Readers</div><div style=\"left:38%;top:46%;width:24%;font:6.5cqw/1 'Bodoni Moda';color:#8a5a2b;text-align:center\">18</div><div style=\"left:38%;top:68%;width:24%;font:1.3cqw/1.3 'Inter';letter-spacing:.2em;color:#1f3a2e;text-align:center;text-transform:uppercase\">Featured Studios</div><div style=\"left:68%;top:46%;width:24%;font:6.5cqw/1 'Bodoni Moda';color:#8a5a2b;text-align:center\">9.4</div><div style=\"left:68%;top:68%;width:24%;font:1.3cqw/1.3 'Inter';letter-spacing:.2em;color:#1f3a2e;text-align:center;text-transform:uppercase\">Print Rating</div><div style=\"left:8%;top:80%;width:84%;height:.15%;background:#1f3a2e44\"></div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s07",
        "layoutLabel": "Arch Gallery",
        "title": "Featured Works",
        "html": "<div class=\"s\" style=\"background:#f4eee0\"><div style=\"left:0%;top:7%;width:100%;font:3.4cqw/1 'Bodoni Moda';color:#1f3a2e;text-align:center\">Selected Editions · 07</div><div style=\"left:12%;top:24%;width:20%;height:52%;background:#1f3a2e;border-radius:12cqw 12cqw 0 0\"></div><div style=\"left:12%;top:80%;width:20%;font:1.8cqw/1 'Bodoni Moda';color:#1f3a2e;text-align:center\">Autumn</div><div style=\"left:40%;top:24%;width:20%;height:52%;background:#8a5a2b;border-radius:12cqw 12cqw 0 0\"></div><div style=\"left:40%;top:80%;width:20%;font:1.8cqw/1 'Bodoni Moda';color:#1f3a2e;text-align:center\">Winter</div><div style=\"left:68%;top:24%;width:20%;height:52%;background:#c9a66b;border-radius:12cqw 12cqw 0 0\"></div><div style=\"left:68%;top:80%;width:20%;font:1.8cqw/1 'Bodoni Moda';color:#1f3a2e;text-align:center\">Spring</div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s08",
        "layoutLabel": "Contributor Bio",
        "title": "Editorial Note",
        "html": "<div class=\"s\" style=\"background:#ebe4d2\"><div style=\"left:8%;top:18%;width:28%;height:64%;background:#1f3a2e;border-radius:16cqw 16cqw 0 0\"></div><div style=\"left:44%;top:22%;width:48%;font:1.2cqw/1 'Inter';letter-spacing:.28em;color:#8a5a2b;text-transform:uppercase\">EDITOR'S NOTE · 08</div><div style=\"left:44%;top:31%;width:48%;font:3.8cqw/1.15 'Bodoni Moda';color:#1f3a2e\">Craft begins with patience and sharp editing.</div><div style=\"left:44%;top:56%;width:46%;font:1.5cqw/1.7 'Inter';color:#3f3a30\">Elena Mokoena · Editor-in-Chief<br>Published in Johannesburg &amp; London.</div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s09",
        "layoutLabel": "Full Quote",
        "title": "Pull Quote",
        "html": "<div class=\"s\" style=\"background:#8a5a2b\"><div style=\"left:10%;top:24%;width:80%;font:4.4cqw/1.22 'Bodoni Moda';color:#ebe4d2;font-style:italic;text-align:center\">“Luxury is never volume. It is precision, proportion and room to breathe.”</div><div style=\"left:44%;top:66%;width:12%;height:.25%;background:#ebe4d2\"></div><div style=\"left:20%;top:72%;width:60%;font:1.3cqw/1 'Inter';letter-spacing:.28em;color:#ebe4d2;text-align:center;text-transform:uppercase\">ATELIER · PAGE 09</div></div>"
      },
      {
        "id": "pres-idea-02-magazine-masthead-s10",
        "layoutLabel": "Back Cover",
        "title": "Colophon",
        "html": "<div class=\"s\" style=\"background:#1f3a2e\"><div style=\"left:6%;top:8%;width:88%;height:84%;border:1px solid #c9a66b88\"></div><div style=\"left:0%;top:28%;width:100%;font:11cqw/1 'Bodoni Moda';color:#ebe4d2;text-align:center\">FIN.</div><div style=\"left:0%;top:58%;width:100%;font:1.4cqw/1.5 'Inter';letter-spacing:.26em;color:#c9a66b;text-align:center;text-transform:uppercase\">NEXT ISSUE · SPRING 2027<br>EDITORIAL@ATELIER.EXAMPLE</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-03-neon-interface",
    "code": "03",
    "name": "Neon Interface",
    "fullLabel": "03. Neon Interface",
    "bg": "#05060a",
    "accent": "#00ffff",
    "fontFamily": "'Orbitron'",
    "slides": [
      {
        "id": "pres-idea-03-neon-interface-s01",
        "layoutLabel": "Cover",
        "title": "Neon Interface — Cover",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:45%;width:100%;height:55%;background:linear-gradient(#0ff5 1px,transparent 1px),linear-gradient(90deg,#0ff5 1px,transparent 1px);background-size:5cqw 4cqw;transform:perspective(30cqw) rotateX(40deg);transform-origin:bottom\"></div><div style=\"left:0%;top:18%;width:100%;font:9cqw/1.05 'Orbitron';color:#fff;text-align:center;text-shadow:0 0 2cqw #0ff\">LAUNCH//26</div><div style=\"left:0%;top:36%;width:100%;font:2cqw/1.05 'Space Mono';color:#0ff;text-align:center\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s02",
        "layoutLabel": "Layout 2",
        "title": "Neon Interface — Content",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:6%;top:14%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Context</span></div><div style=\"left:52%;top:14%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Opportunity</span></div><div style=\"left:6%;top:54%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Plan</span></div><div style=\"left:52%;top:54%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Next steps</span></div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s03",
        "layoutLabel": "HUD Terminal",
        "title": "Boot Sequence",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 03_BOOT_SEQUENCE</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:6%;top:18%;width:88%;height:70%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff3 inset;background:#070c14cc\"></div><div style=\"left:10%;top:25%;width:78%;font:2.2cqw/1.9 'Space Mono';color:#8cf6ff\">&gt; Loading module: <span style='color:#fff'>CORE_STRATEGY</span><br>&gt; Signal strength: <span style='color:#ff2ea6'>99.4%</span><br>&gt; Active nodes: <span style='color:#fff'>14 regions synced</span><br>&gt; Target latency: <span style='color:#0ff'>&lt; 18ms</span><br>&gt; Status: <span style='color:#30d158'>READY FOR LAUNCH</span></div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s04",
        "layoutLabel": "Dual Gauges",
        "title": "Telemetry",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 04_TELEMETRY</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:6%;top:22%;width:42%;height:60%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff33 inset;background:#070c14cc\"></div><div style=\"left:9%;top:28%;width:36%;font:1.4cqw/1 'Space Mono';color:#0ff\">THROUGHPUT</div><div style=\"left:9%;top:42%;width:36%;font:5.2cqw/1 'Orbitron';color:#fff\">9.8 GB/s</div><div style=\"left:9%;top:68%;width:36%;height:3%;background:#1b2838\"></div><div style=\"left:9%;top:68%;width:31%;height:3%;background:#0ff\"></div><div style=\"left:52%;top:22%;width:42%;height:60%;border:1px solid #ff2ea6;box-shadow:0 0 2cqw #ff2ea633 inset;background:#070c14cc\"></div><div style=\"left:55%;top:28%;width:36%;font:1.4cqw/1 'Space Mono';color:#ff2ea6\">UPTIME</div><div style=\"left:55%;top:42%;width:36%;font:5.2cqw/1 'Orbitron';color:#fff\">99.98%</div><div style=\"left:55%;top:68%;width:36%;height:3%;background:#1b2838\"></div><div style=\"left:55%;top:68%;width:31%;height:3%;background:#ff2ea6\"></div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s05",
        "layoutLabel": "Signal Matrix",
        "title": "Node Grid",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 05_NETWORK_NODES</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:6%;top:22%;width:27%;height:27%;border:1px solid #0ff;background:#08101ccc\"></div><div style=\"left:8.5%;top:28%;width:22%;font:2.6cqw/1 'Orbitron';color:#fff\">AUTH</div><div style=\"left:8.5%;top:39%;width:22%;font:1.25cqw/1 'Space Mono';color:#0ff\">ONLINE · 01</div><div style=\"left:36.5%;top:22%;width:27%;height:27%;border:1px solid #ff2ea6;background:#08101ccc\"></div><div style=\"left:39%;top:28%;width:22%;font:2.6cqw/1 'Orbitron';color:#fff\">SYNC</div><div style=\"left:39%;top:39%;width:22%;font:1.25cqw/1 'Space Mono';color:#ff2ea6\">ONLINE · 02</div><div style=\"left:67%;top:22%;width:27%;height:27%;border:1px solid #0ff;background:#08101ccc\"></div><div style=\"left:69.5%;top:28%;width:22%;font:2.6cqw/1 'Orbitron';color:#fff\">CDN</div><div style=\"left:69.5%;top:39%;width:22%;font:1.25cqw/1 'Space Mono';color:#0ff\">ONLINE · 03</div><div style=\"left:6%;top:55%;width:27%;height:27%;border:1px solid #ff2ea6;background:#08101ccc\"></div><div style=\"left:8.5%;top:61%;width:22%;font:2.6cqw/1 'Orbitron';color:#fff\">AI</div><div style=\"left:8.5%;top:72%;width:22%;font:1.25cqw/1 'Space Mono';color:#ff2ea6\">ONLINE · 04</div><div style=\"left:36.5%;top:55%;width:27%;height:27%;border:1px solid #0ff;background:#08101ccc\"></div><div style=\"left:39%;top:61%;width:22%;font:2.6cqw/1 'Orbitron';color:#fff\">RENDER</div><div style=\"left:39%;top:72%;width:22%;font:1.25cqw/1 'Space Mono';color:#0ff\">ONLINE · 05</div><div style=\"left:67%;top:55%;width:27%;height:27%;border:1px solid #ff2ea6;background:#08101ccc\"></div><div style=\"left:69.5%;top:61%;width:22%;font:2.6cqw/1 'Orbitron';color:#fff\">EXPORT</div><div style=\"left:69.5%;top:72%;width:22%;font:1.25cqw/1 'Space Mono';color:#ff2ea6\">ONLINE · 06</div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s06",
        "layoutLabel": "Scanline Split",
        "title": "Architecture",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 06_PIPELINE</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:6%;top:24%;width:40%;font:4.2cqw/1.08 'Orbitron';color:#0ff\">REAL-TIME<br>ENGINE</div><div style=\"left:6%;top:54%;width:38%;font:1.5cqw/1.7 'Space Mono';color:#c9e8ff\">Zero bottlenecks across ingest, processing and multi-destination delivery.</div><div style=\"left:52%;top:22%;width:42%;height:60%;border:1px dashed #ff2ea6;background:#0a0b16cc\"></div><div style=\"left:56%;top:30%;width:34%;font:1.65cqw/2.1 'Space Mono';color:#fff\">[01] CAPTURE 4K<br>[02] GPU GRADE<br>[03] ENCODE NVENC<br>[04] BROADCAST</div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s07",
        "layoutLabel": "Waveform",
        "title": "Frequency Peak",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 07_SIGNAL_WAVE</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:6%;top:57%;width:2.2%;height:14%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:9.7%;top:46.02356819245615%;width:2.2%;height:35.952863615087686%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:13.4%;top:38.28464543870986%;width:2.2%;height:51.43070912258029%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:17.1%;top:36.0658344024677%;width:2.2%;height:55.86833119506459%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:20.8%;top:40.02157551978861%;width:2.2%;height:47.95684896042278%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:24.5%;top:48.985119166901036%;width:2.2%;height:30.02976166619793%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:28.200000000000003%;top:53.68734042299178%;width:2.2%;height:20.625319154016445%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:31.900000000000002%;top:43.33687212163148%;width:2.2%;height:41.32625575673704%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:35.6%;top:37.01635644832016%;width:2.2%;height:53.96728710335968%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:39.300000000000004%;top:36.590035542561765%;width:2.2%;height:54.81992891487647%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:43%;top:42.18365316302177%;width:2.2%;height:43.63269367395646%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:46.7%;top:52.14736644571278%;width:2.2%;height:23.70526710857444%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:50.400000000000006%;top:50.45763136621905%;width:2.2%;height:27.084737267561906%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:54.1%;top:40.99230706041037%;width:2.2%;height:46.01538587917927%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:57.800000000000004%;top:36.24846708858299%;width:2.2%;height:55.50306582283402%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:61.5%;top:37.62531158497386%;width:2.2%;height:52.74937683005229%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:65.2%;top:44.71673894927301%;width:2.2%;height:38.56652210145399%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:68.9%;top:55.431125901819804%;width:2.2%;height:17.137748196360388%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:72.60000000000001%;top:47.391746230718255%;width:2.2%;height:33.2165075385635%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:76.3%;top:39.048581996853045%;width:2.2%;height:49.90283600629392%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:80%;top:36.00020566243523%;width:2.2%;height:55.999588675129544%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:83.7%;top:39.14573874118631%;width:2.2%;height:49.70852251762739%;background:#ff2ea6;box-shadow:0 0 1cqw #ff2ea6\"></div><div style=\"left:87.4%;top:47.557403244773404%;width:2.2%;height:32.88519351045319%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:91.10000000000001%;top:55.24582931268673%;width:2.2%;height:17.508341374626543%;background:#0ff;box-shadow:0 0 1cqw #0ff\"></div><div style=\"left:6%;top:82%;width:88%;font:1.3cqw/1 'Space Mono';color:#8cf6ff;text-align:center\">PEAK SIGNAL RESPONSE · 14.2 GHz</div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s08",
        "layoutLabel": "Protocol List",
        "title": "Security Stack",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 08_SECURITY</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:6%;top:20%;width:88%;height:13%;border-left:.6cqw solid #0ff;background:#0b1220cc\"></div><div style=\"left:9%;top:23.5%;width:22%;font:2cqw/1 'Orbitron';color:#fff\">ENC-256</div><div style=\"left:34%;top:24%;width:56%;font:1.5cqw/1 'Space Mono';color:#9dc4d8\">End-to-end payload encryption</div><div style=\"left:6%;top:37%;width:88%;height:13%;border-left:.6cqw solid #ff2ea6;background:#0b1220cc\"></div><div style=\"left:9%;top:40.5%;width:22%;font:2cqw/1 'Orbitron';color:#fff\">MFA-TOTP</div><div style=\"left:34%;top:41%;width:56%;font:1.5cqw/1 'Space Mono';color:#9dc4d8\">Hardware & authenticator gate</div><div style=\"left:6%;top:54%;width:88%;height:13%;border-left:.6cqw solid #0ff;background:#0b1220cc\"></div><div style=\"left:9%;top:57.5%;width:22%;font:2cqw/1 'Orbitron';color:#fff\">AUDIT-LOG</div><div style=\"left:34%;top:58%;width:56%;font:1.5cqw/1 'Space Mono';color:#9dc4d8\">Immutable operator event stream</div><div style=\"left:6%;top:71%;width:88%;height:13%;border-left:.6cqw solid #ff2ea6;background:#0b1220cc\"></div><div style=\"left:9%;top:74.5%;width:22%;font:2cqw/1 'Orbitron';color:#fff\">ZERO-TRUST</div><div style=\"left:34%;top:75%;width:56%;font:1.5cqw/1 'Space Mono';color:#9dc4d8\">Per-route scoped access keys</div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s09",
        "layoutLabel": "Alert Quote",
        "title": "Core Directive",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 09_DIRECTIVE</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:10%;top:26%;width:80%;height:48%;border:1px solid #ff2ea6;box-shadow:0 0 3cqw #ff2ea644 inset;background:#0a0614cc\"></div><div style=\"left:14%;top:36%;width:72%;font:3.4cqw/1.25 'Orbitron';color:#fff;text-align:center\">“SPEED IS A FEATURE.<br><span style='color:#0ff'>RELIABILITY</span> IS THE PRODUCT.”</div></div>"
      },
      {
        "id": "pres-idea-03-neon-interface-s10",
        "layoutLabel": "Shutdown",
        "title": "Command Closing",
        "html": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#00ffff14 1px,transparent 1px),linear-gradient(90deg,#00ffff14 1px,transparent 1px);background-size:5cqw 5cqw\"></div><div style=\"left:4%;top:4%;width:92%;height:6%;border:1px solid #0ff5;background:#0a0f18cc\"></div><div style=\"left:6%;top:5.6%;width:60%;font:1.3cqw/1 'Space Mono';color:#0ff\">SYS://DRIX_OS &gt; 10_EXECUTE</div><div style=\"left:72%;top:5.6%;width:22%;font:1.2cqw/1 'Space Mono';color:#ff2ea6;text-align:right\">● LIVE</div><div style=\"left:0%;top:34%;width:100%;font:6.5cqw/1 'Orbitron';color:#0ff;text-shadow:0 0 2cqw #0ff;text-align:center\">DEPLOY NOW</div><div style=\"left:0%;top:58%;width:100%;font:1.5cqw/1.5 'Space Mono';color:#ff2ea6;text-align:center\">&gt; READY · PRESS ENTER TO INITIATE</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-04-liquid-glass",
    "code": "04",
    "name": "Liquid Glass",
    "fullLabel": "04. Liquid Glass",
    "bg": "#4a2fbd",
    "accent": "#38d9f5",
    "fontFamily": "'Outfit'",
    "slides": [
      {
        "id": "pres-idea-04-liquid-glass-s01",
        "layoutLabel": "Cover",
        "title": "Liquid Glass — Cover",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:5%;top:-10%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:55%;top:40%;width:40%;height:70%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:14%;top:18%;width:72%;height:64%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:14%;top:34%;width:72%;font:7cqw/1.05 'Outfit';color:#fff;text-align:center\">Product Story</div><div style=\"left:14%;top:64%;width:72%;font:2cqw/1.05 'Outfit';color:#fff;text-align:center\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s02",
        "layoutLabel": "Layout 2",
        "title": "Liquid Glass — Content",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:5%;top:-10%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:55%;top:40%;width:40%;height:70%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:5.0%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:5.0%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">01</div><div style=\"left:5.0%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Context</div><div style=\"left:28.5%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:28.5%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">02</div><div style=\"left:28.5%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:52.0%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">03</div><div style=\"left:52.0%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Plan</div><div style=\"left:75.5%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:75.5%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">04</div><div style=\"left:75.5%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s03",
        "layoutLabel": "Glass Trio",
        "title": "Three Bubbles",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:7%;top:8%;width:60%;font:3.6cqw/1 'Outfit';font-weight:700;color:#fff\">Overview · 03</div><div style=\"left:7%;top:26%;width:26%;height:54%;border-radius:3cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:10%;top:34%;width:20%;font:3.4cqw/1 'Outfit';font-weight:700;color:#fff\">01</div><div style=\"left:10%;top:48%;width:20%;font:2.2cqw/1 'Outfit';font-weight:700;color:#fff\">Vision</div><div style=\"left:10%;top:58%;width:20%;font:1.45cqw/1.45 'Inter';color:#f3efff\">Crystal-clear direction for product and audience.</div><div style=\"left:37%;top:32%;width:26%;height:54%;border-radius:3cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:40%;top:40%;width:20%;font:3.4cqw/1 'Outfit';font-weight:700;color:#fff\">02</div><div style=\"left:40%;top:54%;width:20%;font:2.2cqw/1 'Outfit';font-weight:700;color:#fff\">Experience</div><div style=\"left:40%;top:64%;width:20%;font:1.45cqw/1.45 'Inter';color:#f3efff\">Soft depth, effortless flow, zero visual noise.</div><div style=\"left:67%;top:26%;width:26%;height:54%;border-radius:3cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:70%;top:34%;width:20%;font:3.4cqw/1 'Outfit';font-weight:700;color:#fff\">03</div><div style=\"left:70%;top:48%;width:20%;font:2.2cqw/1 'Outfit';font-weight:700;color:#fff\">Growth</div><div style=\"left:70%;top:58%;width:20%;font:1.45cqw/1.45 'Inter';color:#f3efff\">Compounding adoption driven by delight.</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s04",
        "layoutLabel": "Hero Pill",
        "title": "Central Insight",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:10%;top:18%;width:80%;height:64%;border-radius:4cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:16%;top:30%;width:68%;font:4.2cqw/1.15 'Outfit';font-weight:700;color:#fff;text-align:center\">Interfaces should feel weightless, luminous and deeply human.</div><div style=\"left:38%;top:64%;width:24%;height:9%;border-radius:99px;background:#fff\"></div><div style=\"left:38%;top:66.5%;width:24%;font:1.5cqw/1 'Outfit';font-weight:700;color:#4a2fbd;text-align:center\">SLIDE 04 / 10</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s05",
        "layoutLabel": "Metric Pills",
        "title": "Key Figures",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:7%;top:9%;width:60%;font:3.5cqw/1 'Outfit';font-weight:700;color:#fff\">Momentum · 05</div><div style=\"left:10%;top:24%;width:80%;height:19%;border-radius:99px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:16%;top:28.5%;width:28%;font:4.2cqw/1 'Outfit';font-weight:700;color:#fff\">4.9★</div><div style=\"left:46%;top:30.5%;width:38%;font:2cqw/1 'Inter';color:#f5efff\">User rating</div><div style=\"left:10%;top:48%;width:80%;height:19%;border-radius:99px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:16%;top:52.5%;width:28%;font:4.2cqw/1 'Outfit';font-weight:700;color:#fff\">+162%</div><div style=\"left:46%;top:54.5%;width:38%;font:2cqw/1 'Inter';color:#f5efff\">Active teams</div><div style=\"left:10%;top:72%;width:80%;height:19%;border-radius:99px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:16%;top:76.5%;width:28%;font:4.2cqw/1 'Outfit';font-weight:700;color:#fff\">12 min</div><div style=\"left:46%;top:78.5%;width:38%;font:2cqw/1 'Inter';color:#f5efff\">Avg onboarding</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s06",
        "layoutLabel": "Frosted Split",
        "title": "Product Focus",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:6%;top:12%;width:42%;height:76%;border-radius:3.5cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:10%;top:22%;width:34%;font:3.8cqw/1.08 'Outfit';font-weight:700;color:#fff\">Designed for modern creators</div><div style=\"left:10%;top:54%;width:34%;font:1.5cqw/1.6 'Inter';color:#f4eeff\">Adaptive translucency keeps every control legible against vibrant imagery and live media.</div><div style=\"left:52%;top:18%;width:42%;height:30%;border-radius:2.5cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:52%;top:52%;width:42%;height:30%;border-radius:2.5cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:56%;top:27%;width:34%;font:2cqw/1.3 'Outfit';font-weight:600;color:#fff\">Instant live previews</div><div style=\"left:56%;top:61%;width:34%;font:2cqw/1.3 'Outfit';font-weight:600;color:#fff\">Effortless team sharing</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s07",
        "layoutLabel": "Step Arc",
        "title": "Journey",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:0%;top:8%;width:100%;font:3.4cqw/1 'Outfit';font-weight:700;color:#fff;text-align:center\">Customer Flow · 07</div><div style=\"left:7%;top:34%;width:19%;height:30%;border-radius:50%;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:7%;top:45%;width:19%;font:2.4cqw/1 'Outfit';font-weight:700;color:#fff;text-align:center\">Spark</div><div style=\"left:29.5%;top:46%;width:19%;height:30%;border-radius:50%;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:29.5%;top:57%;width:19%;font:2.4cqw/1 'Outfit';font-weight:700;color:#fff;text-align:center\">Draft</div><div style=\"left:52%;top:34%;width:19%;height:30%;border-radius:50%;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:52%;top:45%;width:19%;font:2.4cqw/1 'Outfit';font-weight:700;color:#fff;text-align:center\">Polish</div><div style=\"left:74.5%;top:46%;width:19%;height:30%;border-radius:50%;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:74.5%;top:57%;width:19%;font:2.4cqw/1 'Outfit';font-weight:700;color:#fff;text-align:center\">Share</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s08",
        "layoutLabel": "Layered Stack",
        "title": "Priorities",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:10%;top:16%;width:80%;height:14%;border-radius:2cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:14%;top:35%;width:72%;height:14%;border-radius:2cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:18%;top:54%;width:64%;height:14%;border-radius:2cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:22%;top:73%;width:56%;height:14%;border-radius:2cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:14%;top:20%;width:72%;font:2cqw/1 'Outfit';font-weight:600;color:#fff\">01 · Simplify first-time onboarding</div><div style=\"left:18%;top:39%;width:64%;font:2cqw/1 'Outfit';font-weight:600;color:#fff\">02 · Launch collaborative spaces</div><div style=\"left:22%;top:58%;width:56%;font:2cqw/1 'Outfit';font-weight:600;color:#fff\">03 · Scale mobile previews</div><div style=\"left:26%;top:77%;width:48%;font:2cqw/1 'Outfit';font-weight:600;color:#fff\">04 · Expand global reach</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s09",
        "layoutLabel": "Ambient Quote",
        "title": "Manifesto",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:12%;top:20%;width:76%;height:60%;border-radius:4cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:18%;top:34%;width:64%;font:3.4cqw/1.28 'Outfit';font-weight:600;color:#fff;text-align:center\">“Software feels magical when every pixel moves with calm purpose.”</div><div style=\"left:20%;top:66%;width:60%;font:1.3cqw/1 'Inter';letter-spacing:.24em;color:#fff;text-align:center;text-transform:uppercase\">LIQUID GLASS · 09</div></div>"
      },
      {
        "id": "pres-idea-04-liquid-glass-s10",
        "layoutLabel": "Closing Orb",
        "title": "Thank You",
        "html": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:4%;top:-14%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:56%;top:38%;width:42%;height:72%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:24%;top:18%;width:52%;height:64%;border-radius:4cqw;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.34);backdrop-filter:blur(18px);box-shadow:0 1.4cqw 4cqw rgba(15,8,45,0.28)\"></div><div style=\"left:24%;top:36%;width:52%;font:6cqw/1 'Outfit';font-weight:700;color:#fff;text-align:center\">Let's build.</div><div style=\"left:24%;top:58%;width:52%;font:1.55cqw/1.5 'Inter';color:#f4efff;text-align:center\">Questions · hello@studio.example</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-05-neo-brutalist",
    "code": "05",
    "name": "Neo Brutalist",
    "fullLabel": "05. Neo Brutalist",
    "bg": "#ffde3b",
    "accent": "#ff5c8a",
    "fontFamily": "'Archivo Black'",
    "slides": [
      {
        "id": "pres-idea-05-neo-brutalist-s01",
        "layoutLabel": "Cover",
        "title": "Neo Brutalist — Cover",
        "html": "<div class=\"s\" style=\"background:#ffde3b\"><div style=\"left:6%;top:10%;width:70%;height:56%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#fff;transform:rotate(-2deg)\"></div><div style=\"left:10%;top:19%;width:66%;font:9cqw/1.05 'Archivo Black';color:#000;\">BIG BOLD<br>IDEAS</div><div style=\"left:70%;top:52%;width:22%;height:36%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;border-radius:50%;background:#ff5c8a\"></div><div style=\"left:6%;top:82%;width:50%;font:2.6cqw/1.05 'Space Mono';color:#000;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s02",
        "layoutLabel": "Layout 2",
        "title": "Neo Brutalist — Content",
        "html": "<div class=\"s\" style=\"background:#ffde3b\"><div style=\"left:8%;top:8%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#fff\"></div><div style=\"left:11%;top:12%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Context</div><div style=\"left:12%;top:30%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#ff5c8a\"></div><div style=\"left:15%;top:34%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Opportunity</div><div style=\"left:16%;top:52%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#5ce1e6\"></div><div style=\"left:19%;top:56%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Plan</div><div style=\"left:20%;top:74%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#b6ff6e\"></div><div style=\"left:23%;top:78%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s03",
        "layoutLabel": "Sticky Cards",
        "title": "Big Points",
        "html": "<div class=\"s\" style=\"background:#ffde3b\"><div style=\"left:6%;top:12%;width:42%;height:34%;background:#fff;transform:rotate(-2deg);border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:10%;top:21%;width:34%;font:3cqw/1.05 'Archivo Black';color:#000\">01. MOVE FAST</div><div style=\"left:52%;top:16%;width:42%;height:34%;background:#ff5c8a;transform:rotate(2deg);border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:56%;top:25%;width:34%;font:3cqw/1.05 'Archivo Black';color:#000\">02. STAY LOUD</div><div style=\"left:24%;top:56%;width:52%;height:30%;background:#4dd6ff;transform:rotate(-1deg);border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:28%;top:65%;width:44%;font:3.2cqw/1.05 'Archivo Black';color:#000;text-align:center\">03. SHIP REAL WORK</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s04",
        "layoutLabel": "Poster Banner",
        "title": "Manifesto",
        "html": "<div class=\"s\" style=\"background:#fff\"><div style=\"left:5%;top:8%;width:90%;height:84%;background:#ffde3b;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:5%;top:8%;width:90%;height:14%;background:#000\"></div><div style=\"left:9%;top:12%;width:80%;font:2.2cqw/1 'Archivo Black';color:#ffde3b\">BREAKING RULE · 04 / 10</div><div style=\"left:9%;top:32%;width:82%;font:6.8cqw/.98 'Archivo Black';color:#000\">BORING<br>NEVER<br>WINS.</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s05",
        "layoutLabel": "Chunky Stats",
        "title": "Numbers",
        "html": "<div class=\"s\" style=\"background:#4dd6ff\"><div style=\"left:6%;top:7%;width:88%;font:4.2cqw/1 'Archivo Black';color:#000\">HARD NUMBERS →</div><div style=\"left:6%;top:26%;width:26%;height:54%;background:#ffde3b;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:6%;top:42%;width:26%;font:6.4cqw/1 'Archivo Black';color:#000;text-align:center\">88%</div><div style=\"left:37%;top:26%;width:26%;height:54%;background:#ff5c8a;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:37%;top:42%;width:26%;font:6.4cqw/1 'Archivo Black';color:#000;text-align:center\">4×</div><div style=\"left:68%;top:26%;width:26%;height:54%;background:#fff;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:68%;top:42%;width:26%;font:6.4cqw/1 'Archivo Black';color:#000;text-align:center\">$0</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s06",
        "layoutLabel": "Checker Split",
        "title": "Comparison",
        "html": "<div class=\"s\" style=\"background:#ff5c8a\"><div style=\"left:6%;top:14%;width:42%;height:72%;background:#fff;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:10%;top:22%;width:34%;font:3cqw/1 'Archivo Black';color:#000\">MEH ❌</div><div style=\"left:10%;top:38%;width:34%;font:1.8cqw/1.75 'Inter';font-weight:700;color:#000\">Generic templates<br>Safe gray boxes<br>Forgettable pitch</div><div style=\"left:52%;top:14%;width:42%;height:72%;background:#ffde3b;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:56%;top:22%;width:34%;font:3cqw/1 'Archivo Black';color:#000\">BOOM ✓</div><div style=\"left:56%;top:38%;width:34%;font:1.8cqw/1.75 'Inter';font-weight:700;color:#000\">Bold visual punch<br>Zero-BS hierarchy<br>Instant recall</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s07",
        "layoutLabel": "Tape Timeline",
        "title": "Roadmap",
        "html": "<div class=\"s\" style=\"background:#ffde3b\"><div style=\"left:6%;top:8%;width:80%;font:4cqw/1 'Archivo Black';color:#000\">THE PLAN · 07</div><div style=\"left:6%;top:30%;width:20%;height:36%;background:#ff5c8a;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:6%;top:38%;width:20%;font:3.2cqw/1 'Archivo Black';color:#000;text-align:center\">WK 1</div><div style=\"left:8%;top:52%;width:16%;font:1.35cqw/1.2 'Inter';font-weight:700;color:#000;text-align:center\">Kickoff</div><div style=\"left:28.8%;top:42%;width:20%;height:36%;background:#fff;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:28.8%;top:50%;width:20%;font:3.2cqw/1 'Archivo Black';color:#000;text-align:center\">WK 2</div><div style=\"left:30.8%;top:64%;width:16%;font:1.35cqw/1.2 'Inter';font-weight:700;color:#000;text-align:center\">Build</div><div style=\"left:51.6%;top:30%;width:20%;height:36%;background:#ff5c8a;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:51.6%;top:38%;width:20%;font:3.2cqw/1 'Archivo Black';color:#000;text-align:center\">WK 3</div><div style=\"left:53.6%;top:52%;width:16%;font:1.35cqw/1.2 'Inter';font-weight:700;color:#000;text-align:center\">Test</div><div style=\"left:74.4%;top:42%;width:20%;height:36%;background:#fff;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:74.4%;top:50%;width:20%;font:3.2cqw/1 'Archivo Black';color:#000;text-align:center\">WK 4</div><div style=\"left:76.4%;top:64%;width:16%;font:1.35cqw/1.2 'Inter';font-weight:700;color:#000;text-align:center\">Launch</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s08",
        "layoutLabel": "Checklist Slab",
        "title": "Action Items",
        "html": "<div class=\"s\" style=\"background:#fff\"><div style=\"left:10%;top:12%;width:80%;height:76%;background:#ffde3b;border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:15%;top:20%;width:70%;font:3.6cqw/1 'Archivo Black';color:#000\">DO THIS NEXT</div><div style=\"left:15%;top:36%;width:70%;font:2.2cqw/1.9 'Inter';font-weight:800;color:#000\">■ Lock final creative direction<br>■ Approve launch budget<br>■ Publish everywhere Friday</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s09",
        "layoutLabel": "Loud Quote",
        "title": "Punchline",
        "html": "<div class=\"s\" style=\"background:#000\"><div style=\"left:8%;top:18%;width:84%;height:64%;background:#ff5c8a;transform:rotate(-1.2deg);border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:13%;top:31%;width:74%;font:4cqw/1.15 'Archivo Black';color:#000;text-align:center\">“IF THEY DON'T REMEMBER IT, IT DIDN'T WORK.”</div></div>"
      },
      {
        "id": "pres-idea-05-neo-brutalist-s10",
        "layoutLabel": "Final Stamp",
        "title": "Closing",
        "html": "<div class=\"s\" style=\"background:#ffde3b\"><div style=\"left:16%;top:20%;width:68%;height:60%;background:#fff;transform:rotate(1.5deg);border:.6cqw solid #000;box-shadow:1cqw 1cqw 0 #000\"></div><div style=\"left:20%;top:34%;width:60%;font:7cqw/1 'Archivo Black';color:#000;text-align:center\">LET'S GO!</div><div style=\"left:34%;top:62%;width:32%;height:11%;background:#000\"></div><div style=\"left:34%;top:65%;width:32%;font:1.6cqw/1 'Archivo Black';color:#ffde3b;text-align:center\">QUESTIONS?</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-06-quiet-minimal",
    "code": "06",
    "name": "Quiet Minimal",
    "fullLabel": "06. Quiet Minimal",
    "bg": "#ebe5da",
    "accent": "#b7372f",
    "fontFamily": "'Shippori Mincho'",
    "slides": [
      {
        "id": "pres-idea-06-quiet-minimal-s01",
        "layoutLabel": "Cover",
        "title": "Quiet Minimal — Cover",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:58%;top:14%;width:28%;height:50%;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:14%;width:6%;font:3.2cqw/1.05 'Shippori Mincho';color:#222;writing-mode:vertical-rl;letter-spacing:.4em\">静かな力</div><div style=\"left:10%;top:74%;width:60%;font:5cqw/1.05 'Shippori Mincho';color:#222;\">Quiet Strength</div><div style=\"left:10%;top:86%;width:40%;font:1.6cqw/1.05 'Inter';color:#222;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s02",
        "layoutLabel": "Layout 2",
        "title": "Quiet Minimal — Content",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:10%;top:50%;width:80%;height:0.3%;background:#222\"></div><div style=\"left:12%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Context</div><div style=\"left:35%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:33%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Opportunity</div><div style=\"left:58%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:56%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Plan</div><div style=\"left:81%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:79%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Next steps</div><div style=\"left:10%;top:16%;width:60%;font:4cqw/1.05 'Shippori Mincho';color:#222;\">The path</div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s03",
        "layoutLabel": "Quiet Index",
        "title": "Agenda",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:12%;width:30%;font:1.15cqw/1 'Inter';letter-spacing:.3em;color:#666\">03 · INDEX</div><div style=\"left:10%;top:50%;width:80%;height:.2%;background:#22222244\"></div><div style=\"left:10%;top:42%;width:18%;font:1.8cqw/1 'Shippori Mincho';color:#222222\">Presence</div><div style=\"left:10%;top:49%;width:1.4cqw;height:1.4cqw;border-radius:50%;background:#222222\"></div><div style=\"left:30%;top:42%;width:18%;font:1.8cqw/1 'Shippori Mincho';color:#222222\">Balance</div><div style=\"left:30%;top:49%;width:1.4cqw;height:1.4cqw;border-radius:50%;background:#222222\"></div><div style=\"left:50%;top:42%;width:18%;font:1.8cqw/1 'Shippori Mincho';color:#222222\">Form</div><div style=\"left:50%;top:49%;width:1.4cqw;height:1.4cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:70%;top:42%;width:18%;font:1.8cqw/1 'Shippori Mincho';color:#222222\">Stillness</div><div style=\"left:70%;top:49%;width:1.4cqw;height:1.4cqw;border-radius:50%;background:#222222\"></div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s04",
        "layoutLabel": "Red Sun",
        "title": "Core Focus",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:60%;top:20%;width:28%;height:50%;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:28%;width:42%;font:4.2cqw/1.12 'Shippori Mincho';color:#222222\">Simplicity is the highest discipline.</div><div style=\"left:10%;top:68%;width:42%;font:1.4cqw/1.6 'Inter';color:#666\">Slide 04 · Quiet Minimal</div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s05",
        "layoutLabel": "Vertical Word",
        "title": "Philosophy",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:12%;top:16%;width:6%;font:3.2cqw/1.2 'Shippori Mincho';color:#222222;writing-mode:vertical-rl;letter-spacing:.2em\">静けさと調和</div><div style=\"left:30%;top:32%;width:58%;font:3cqw/1.3 'Shippori Mincho';color:#222222\">Empty space is not absence. It gives every idea room to speak.</div><div style=\"left:30%;top:64%;width:12%;height:.25%;background:#b7372f\"></div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s06",
        "layoutLabel": "Hairline Stats",
        "title": "Figures",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:34%;width:24%;font:5.2cqw/1 'Shippori Mincho';color:#222222\">92%</div><div style=\"left:10%;top:53%;width:16%;height:.2%;background:#22222244\"></div><div style=\"left:10%;top:57%;width:24%;font:1.25cqw/1 'Inter';letter-spacing:.24em;color:#666;text-transform:uppercase\">Clarity</div><div style=\"left:38%;top:34%;width:24%;font:5.2cqw/1 'Shippori Mincho';color:#b7372f\">3.4s</div><div style=\"left:38%;top:53%;width:16%;height:.2%;background:#22222244\"></div><div style=\"left:38%;top:57%;width:24%;font:1.25cqw/1 'Inter';letter-spacing:.24em;color:#666;text-transform:uppercase\">Recall</div><div style=\"left:66%;top:34%;width:24%;font:5.2cqw/1 'Shippori Mincho';color:#222222\">01</div><div style=\"left:66%;top:53%;width:16%;height:.2%;background:#22222244\"></div><div style=\"left:66%;top:57%;width:24%;font:1.25cqw/1 'Inter';letter-spacing:.24em;color:#666;text-transform:uppercase\">Focus</div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s07",
        "layoutLabel": "Horizon Line",
        "title": "Timeline",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:14%;width:50%;font:2.6cqw/1 'Shippori Mincho';color:#222222\">Four calm seasons</div><div style=\"left:10%;top:56%;width:80%;height:.2%;background:#222222\"></div><div style=\"left:10%;top:46%;width:18%;font:1.6cqw/1 'Shippori Mincho';color:#b7372f\">Spring</div><div style=\"left:30%;top:46%;width:18%;font:1.6cqw/1 'Shippori Mincho';color:#222222\">Summer</div><div style=\"left:50%;top:46%;width:18%;font:1.6cqw/1 'Shippori Mincho';color:#222222\">Autumn</div><div style=\"left:70%;top:46%;width:18%;font:1.6cqw/1 'Shippori Mincho';color:#222222\">Winter</div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s08",
        "layoutLabel": "Offset Duo",
        "title": "Comparison",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:26%;width:34%;font:1.4cqw/1.8 'Inter';color:#666\"><b style='color:#222222'>Noise</b><br>Too many boxes<br>Competing colors<br>Hurried hierarchy</div><div style=\"left:49%;top:26%;width:.15%;height:46%;background:#22222233\"></div><div style=\"left:55%;top:36%;width:35%;font:1.4cqw/1.8 'Inter';color:#222222\"><b style='color:#b7372f'>Calm</b><br>One deliberate idea<br>Generous whitespace<br>Effortless focus</div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s09",
        "layoutLabel": "Enso Quote",
        "title": "Reflection",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:38%;top:18%;width:24%;height:42%;border-radius:50%;border:1.2cqw solid #b7372f33\"></div><div style=\"left:18%;top:36%;width:64%;font:2.8cqw/1.38 'Shippori Mincho';color:#222222;text-align:center\">“Perfection is reached when nothing more can be removed.”</div></div>"
      },
      {
        "id": "pres-idea-06-quiet-minimal-s10",
        "layoutLabel": "Silent End",
        "title": "Closing",
        "html": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:90%;top:8%;width:3cqw;height:3cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:47.5%;top:36%;width:5cqw;height:5cqw;border-radius:50%;background:#b7372f\"></div><div style=\"left:0%;top:54%;width:100%;font:2.8cqw/1 'Shippori Mincho';color:#222222;text-align:center\">Thank you.</div><div style=\"left:0%;top:66%;width:100%;font:1.2cqw/1 'Inter';letter-spacing:.3em;color:#666;text-align:center\">END OF PRESENTATION</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-07-retro-sunset",
    "code": "07",
    "name": "Retro Sunset",
    "fullLabel": "07. Retro Sunset",
    "bg": "#2b1055",
    "accent": "#ffd34e",
    "fontFamily": "'Righteous'",
    "slides": [
      {
        "id": "pres-idea-07-retro-sunset-s01",
        "layoutLabel": "Cover",
        "title": "Retro Sunset — Cover",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:28%;top:8%;width:44%;height:78%;border-radius:50%;background:linear-gradient(#ffd34e,#ff4e7a)\"></div><div style=\"left:20%;top:52%;width:60%;height:1.0%;background:#2b1055\"></div><div style=\"left:20%;top:58%;width:60%;height:1.6%;background:#2b1055\"></div><div style=\"left:20%;top:64%;width:60%;height:2.2%;background:#2b1055\"></div><div style=\"left:20%;top:70%;width:60%;height:2.8%;background:#2b1055\"></div><div style=\"left:20%;top:76%;width:60%;height:3.4%;background:#2b1055\"></div><div style=\"left:20%;top:82%;width:60%;height:4.0%;background:#2b1055\"></div><div style=\"left:0%;top:60%;width:100%;font:11cqw/1.05 'Monoton';color:#fff;text-align:center\">Golden Era</div><div style=\"left:0%;top:88%;width:100%;font:2cqw/1.05 'Inter';color:#ffd34e;text-align:center\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s02",
        "layoutLabel": "Layout 2",
        "title": "Retro Sunset — Content",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:0%;top:0%;width:100%;height:25%;background:#ffd34e\"></div><div style=\"left:8%;top:8%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 1 · Context</div><div style=\"left:0%;top:25%;width:100%;height:25%;background:#ff9f5a\"></div><div style=\"left:8%;top:33%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 2 · Opportunity</div><div style=\"left:0%;top:50%;width:100%;height:25%;background:#ff6f70\"></div><div style=\"left:8%;top:58%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 3 · Plan</div><div style=\"left:0%;top:75%;width:100%;height:25%;background:#e66aa8\"></div><div style=\"left:8%;top:83%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 4 · Next steps</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s03",
        "layoutLabel": "Sunset Bands",
        "title": "Tracklist",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:0%;top:0%;width:100%;height:18%;background:#ffd34e\"></div><div style=\"left:7%;top:5.5%;width:80%;font:3.4cqw/1 'Righteous';color:#2b1055\">SIDE A · 03</div><div style=\"left:7%;top:28%;width:86%;height:12%;background:linear-gradient(90deg,#ff4e7a33,transparent);border-left:.7cqw solid #ffd34e\"></div><div style=\"left:10%;top:31%;width:70%;font:2.2cqw/1 'Righteous';color:#fff\">01 &nbsp; Opening Horizon</div><div style=\"left:7%;top:44%;width:86%;height:12%;background:linear-gradient(90deg,#ff4e7a33,transparent);border-left:.7cqw solid #ffd34e\"></div><div style=\"left:10%;top:47%;width:70%;font:2.2cqw/1 'Righteous';color:#fff\">02 &nbsp; Core Momentum</div><div style=\"left:7%;top:60%;width:86%;height:12%;background:linear-gradient(90deg,#ff4e7a33,transparent);border-left:.7cqw solid #ffd34e\"></div><div style=\"left:10%;top:63%;width:70%;font:2.2cqw/1 'Righteous';color:#fff\">03 &nbsp; Visual Identity</div><div style=\"left:7%;top:76%;width:86%;height:12%;background:linear-gradient(90deg,#ff4e7a33,transparent);border-left:.7cqw solid #ffd34e\"></div><div style=\"left:10%;top:79%;width:70%;font:2.2cqw/1 'Righteous';color:#fff\">04 &nbsp; Final Encore</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s04",
        "layoutLabel": "Striped Sun",
        "title": "Headline",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:60%;top:14%;width:30%;height:54%;border-radius:50%;background:linear-gradient(#ffd34e,#ff4e7a)\"></div><div style=\"left:56%;top:42%;width:38%;height:1.4%;background:#2b1055\"></div><div style=\"left:56%;top:49%;width:38%;height:1.4%;background:#2b1055\"></div><div style=\"left:8%;top:28%;width:46%;font:4.6cqw/1.05 'Righteous';color:#ffd34e\">Chasing<br>the next<br>horizon.</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s05",
        "layoutLabel": "Neon Horizon",
        "title": "Metrics",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:0%;top:62%;width:100%;height:38%;background:linear-gradient(#ff4e7a33,#2b1055)\"></div><div style=\"left:8%;top:28%;width:24%;font:5.8cqw/1 'Righteous';color:#ffd34e;text-align:center\">80s</div><div style=\"left:8%;top:50%;width:24%;font:1.5cqw/1 'Outfit';color:#fff;text-align:center;letter-spacing:.2em\">Timeless</div><div style=\"left:38%;top:28%;width:24%;font:5.8cqw/1 'Righteous';color:#ff4e7a;text-align:center\">3.2×</div><div style=\"left:38%;top:50%;width:24%;font:1.5cqw/1 'Outfit';color:#fff;text-align:center;letter-spacing:.2em\">Reach</div><div style=\"left:68%;top:28%;width:24%;font:5.8cqw/1 'Righteous';color:#ffd34e;text-align:center\">99%</div><div style=\"left:68%;top:50%;width:24%;font:1.5cqw/1 'Outfit';color:#fff;text-align:center;letter-spacing:.2em\">Vibe</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s06",
        "layoutLabel": "Split Cass",
        "title": "Side A / B",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:6%;top:16%;width:42%;height:68%;background:#ff4e7a;border-radius:2cqw\"></div><div style=\"left:10%;top:26%;width:34%;font:3.4cqw/1 'Righteous';color:#2b1055\">SIDE A</div><div style=\"left:10%;top:44%;width:34%;font:1.7cqw/1.7 'Outfit';color:#fff\">Bold story<br>Warm energy<br>Instant hook</div><div style=\"left:52%;top:16%;width:42%;height:68%;background:#ffd34e;border-radius:2cqw\"></div><div style=\"left:56%;top:26%;width:34%;font:3.4cqw/1 'Righteous';color:#2b1055\">SIDE B</div><div style=\"left:56%;top:44%;width:34%;font:1.7cqw/1.7 'Outfit';color:#2b1055\">Clear execution<br>Live rollout<br>Big finish</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s07",
        "layoutLabel": "Synth Steps",
        "title": "Timeline",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:7%;top:10%;width:80%;font:3.4cqw/1 'Righteous';color:#ffd34e\">Roadmap · 07</div><div style=\"left:7%;top:34%;width:19%;height:48%;background:linear-gradient(#ffd34e,#ff4e7a);border-radius:1.4cqw 1.4cqw 0 0\"></div><div style=\"left:7%;top:26%;width:19%;font:1.8cqw/1 'Righteous';color:#fff;text-align:center\">19:00</div><div style=\"left:29%;top:42%;width:19%;height:40%;background:linear-gradient(#ffd34e,#ff4e7a);border-radius:1.4cqw 1.4cqw 0 0\"></div><div style=\"left:29%;top:34%;width:19%;font:1.8cqw/1 'Righteous';color:#fff;text-align:center\">20:00</div><div style=\"left:51%;top:50%;width:19%;height:32%;background:linear-gradient(#ffd34e,#ff4e7a);border-radius:1.4cqw 1.4cqw 0 0\"></div><div style=\"left:51%;top:42%;width:19%;font:1.8cqw/1 'Righteous';color:#fff;text-align:center\">21:00</div><div style=\"left:73%;top:58%;width:19%;height:24%;background:linear-gradient(#ffd34e,#ff4e7a);border-radius:1.4cqw 1.4cqw 0 0\"></div><div style=\"left:73%;top:50%;width:19%;font:1.8cqw/1 'Righteous';color:#fff;text-align:center\">22:00</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s08",
        "layoutLabel": "Gradient Bars",
        "title": "Highlights",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:8%;top:20%;width:82%;height:14%;border-radius:99px;background:linear-gradient(90deg,#ffd34e,#ff4e7a)\"></div><div style=\"left:12%;top:24.5%;width:50%;font:2.2cqw/1 'Righteous';color:#2b1055\">CREATIVE</div><div style=\"left:8%;top:42%;width:68%;height:14%;border-radius:99px;background:linear-gradient(90deg,#ffd34e,#ff4e7a)\"></div><div style=\"left:12%;top:46.5%;width:50%;font:2.2cqw/1 'Righteous';color:#2b1055\">AUDIO</div><div style=\"left:8%;top:64%;width:54%;height:14%;border-radius:99px;background:linear-gradient(90deg,#ffd34e,#ff4e7a)\"></div><div style=\"left:12%;top:68.5%;width:50%;font:2.2cqw/1 'Righteous';color:#2b1055\">MOTION</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s09",
        "layoutLabel": "Dusk Quote",
        "title": "Statement",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:12%;top:28%;width:76%;font:4cqw/1.2 'Righteous';color:#ffd34e;text-align:center\">“Make every frame feel like golden hour.”</div></div>"
      },
      {
        "id": "pres-idea-07-retro-sunset-s10",
        "layoutLabel": "Fade Out",
        "title": "Closing",
        "html": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:34%;top:12%;width:32%;height:56%;border-radius:50%;background:linear-gradient(#ffd34e,#ff4e7a)\"></div><div style=\"left:0%;top:42%;width:100%;font:5.2cqw/1 'Righteous';color:#2b1055;text-align:center\">GOODNIGHT</div><div style=\"left:0%;top:78%;width:100%;font:1.4cqw/1 'Outfit';letter-spacing:.26em;color:#ffd34e;text-align:center\">RETRO SUNSET · SLIDE 10</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-08-blueprint",
    "code": "08",
    "name": "Blueprint",
    "fullLabel": "08. Blueprint",
    "bg": "#0d4a8f",
    "accent": "#ffd166",
    "fontFamily": "'Space Mono'",
    "slides": [
      {
        "id": "pres-idea-08-blueprint-s01",
        "layoutLabel": "Cover",
        "title": "Blueprint — Cover",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:56%;top:12%;width:36%;height:64%;border:2px dashed #fff;border-radius:50%;\"></div><div style=\"left:64%;top:26%;width:20%;height:36%;border:2px solid #fff;transform:rotate(45deg)\"></div><div style=\"left:6%;top:34%;width:55%;font:6cqw/1.05 'Space Mono';color:#fff;\">SYSTEM<br>DESIGN</div><div style=\"left:6%;top:84%;width:50%;font:2cqw/1.05 'Space Mono';color:#fff;\">REV. 25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s02",
        "layoutLabel": "Layout 2",
        "title": "Blueprint — Content",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:5%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:5%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Context</div><div style=\"left:23.5%;top:46%;width:6%;font:3cqw/1.05 'Inter';color:#fff;\">→</div><div style=\"left:29%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:29%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Opportunity</div><div style=\"left:47.5%;top:46%;width:6%;font:3cqw/1.05 'Inter';color:#fff;\">→</div><div style=\"left:53%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:53%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Plan</div><div style=\"left:71.5%;top:46%;width:6%;font:3cqw/1.05 'Inter';color:#fff;\">→</div><div style=\"left:77%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:77%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s03",
        "layoutLabel": "CAD Sheet",
        "title": "Drawing Index",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:4%;top:6%;width:92%;height:88%;border:1.5px solid #fff8\"></div><div style=\"left:7%;top:11%;width:50%;font:2.2cqw/1 'Space Mono';color:#ffd166\">SHEET 03 · SPECIFICATION</div><div style=\"left:4%;top:76%;width:92%;height:.2%;background:#fff8\"></div><div style=\"left:7%;top:26%;width:19%;height:42%;border:1px dashed #fff7\"></div><div style=\"left:9%;top:32%;width:15%;font:1.4cqw/1 'Space Mono';color:#ffd166\">A-01</div><div style=\"left:9%;top:50%;width:15%;font:1.8cqw/1 'Space Mono';color:#fff\">FLOORPLAN</div><div style=\"left:29%;top:26%;width:19%;height:42%;border:1px dashed #fff7\"></div><div style=\"left:31%;top:32%;width:15%;font:1.4cqw/1 'Space Mono';color:#ffd166\">A-02</div><div style=\"left:31%;top:50%;width:15%;font:1.8cqw/1 'Space Mono';color:#fff\">SECTION</div><div style=\"left:51%;top:26%;width:19%;height:42%;border:1px dashed #fff7\"></div><div style=\"left:53%;top:32%;width:15%;font:1.4cqw/1 'Space Mono';color:#ffd166\">A-03</div><div style=\"left:53%;top:50%;width:15%;font:1.8cqw/1 'Space Mono';color:#fff\">ELEVATION</div><div style=\"left:73%;top:26%;width:19%;height:42%;border:1px dashed #fff7\"></div><div style=\"left:75%;top:32%;width:15%;font:1.4cqw/1 'Space Mono';color:#ffd166\">A-04</div><div style=\"left:75%;top:50%;width:15%;font:1.8cqw/1 'Space Mono';color:#fff\">DETAIL</div><div style=\"left:7%;top:82%;width:50%;font:1.2cqw/1 'Space Mono';color:#b8d6f7\">SCALE 1:100 · REV 2027.1</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s04",
        "layoutLabel": "Crosshair",
        "title": "Target Spec",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:50%;top:10%;width:.2%;height:80%;background:#fff5\"></div><div style=\"left:10%;top:50%;width:80%;height:.2%;background:#fff5\"></div><div style=\"left:36%;top:25%;width:28%;height:50%;border:2px solid #ffd166;border-radius:50%\"></div><div style=\"left:8%;top:12%;width:32%;font:1.5cqw/1.5 'Space Mono';color:#fff\">TOLERANCE ±0.2mm<br>LOAD: 480 kN</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s05",
        "layoutLabel": "Dim Chart",
        "title": "Dimensions",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:7%;top:10%;width:70%;font:2.4cqw/1 'Space Mono';color:#ffd166\">05 · MEASUREMENTS</div><div style=\"left:8%;top:32%;width:24%;height:42%;border:1.5px solid #fff\"></div><div style=\"left:8%;top:44%;width:24%;font:3.8cqw/1 'Space Mono';color:#ffd166;text-align:center\">1200</div><div style=\"left:8%;top:62%;width:24%;font:1.2cqw/1 'Space Mono';color:#fff;text-align:center\">WIDTH</div><div style=\"left:37%;top:32%;width:24%;height:42%;border:1.5px solid #fff\"></div><div style=\"left:37%;top:44%;width:24%;font:3.8cqw/1 'Space Mono';color:#ffd166;text-align:center\">720</div><div style=\"left:37%;top:62%;width:24%;font:1.2cqw/1 'Space Mono';color:#fff;text-align:center\">HEIGHT</div><div style=\"left:66%;top:32%;width:24%;height:42%;border:1.5px solid #fff\"></div><div style=\"left:66%;top:44%;width:24%;font:3.8cqw/1 'Space Mono';color:#ffd166;text-align:center\">48</div><div style=\"left:66%;top:62%;width:24%;font:1.2cqw/1 'Space Mono';color:#fff;text-align:center\">MODULES</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s06",
        "layoutLabel": "Isometric",
        "title": "System Parts",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:7%;top:10%;width:60%;font:2.4cqw/1 'Space Mono';color:#fff\">06 · COMPONENT TREE</div><div style=\"left:10%;top:30%;width:22%;height:20%;border:1.5px solid #ffd166\"></div><div style=\"left:39%;top:30%;width:22%;height:20%;border:1.5px solid #fff\"></div><div style=\"left:68%;top:30%;width:22%;height:20%;border:1.5px solid #fff\"></div><div style=\"left:32%;top:40%;width:7%;height:.3%;background:#ffd166\"></div><div style=\"left:61%;top:40%;width:7%;height:.3%;background:#fff\"></div><div style=\"left:10%;top:38%;width:22%;font:1.4cqw/1 'Space Mono';color:#ffd166;text-align:center\">INPUT</div><div style=\"left:39%;top:38%;width:22%;font:1.4cqw/1 'Space Mono';color:#fff;text-align:center\">CORE</div><div style=\"left:68%;top:38%;width:22%;font:1.4cqw/1 'Space Mono';color:#fff;text-align:center\">OUTPUT</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s07",
        "layoutLabel": "Ruler Axis",
        "title": "Schedule",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:8%;top:48%;width:84%;height:.35%;background:#ffd166\"></div><div style=\"left:10%;top:43%;width:.3%;height:10%;background:#fff\"></div><div style=\"left:7%;top:32%;width:10%;font:1.6cqw/1 'Space Mono';color:#ffd166;text-align:center\">M1</div><div style=\"left:5%;top:58%;width:14%;font:1.1cqw/1 'Space Mono';color:#fff;text-align:center\">PHASE 01</div><div style=\"left:29%;top:43%;width:.3%;height:10%;background:#fff\"></div><div style=\"left:26%;top:32%;width:10%;font:1.6cqw/1 'Space Mono';color:#ffd166;text-align:center\">M2</div><div style=\"left:24%;top:58%;width:14%;font:1.1cqw/1 'Space Mono';color:#fff;text-align:center\">PHASE 02</div><div style=\"left:48%;top:43%;width:.3%;height:10%;background:#fff\"></div><div style=\"left:45%;top:32%;width:10%;font:1.6cqw/1 'Space Mono';color:#ffd166;text-align:center\">M3</div><div style=\"left:43%;top:58%;width:14%;font:1.1cqw/1 'Space Mono';color:#fff;text-align:center\">PHASE 03</div><div style=\"left:67%;top:43%;width:.3%;height:10%;background:#fff\"></div><div style=\"left:64%;top:32%;width:10%;font:1.6cqw/1 'Space Mono';color:#ffd166;text-align:center\">M4</div><div style=\"left:62%;top:58%;width:14%;font:1.1cqw/1 'Space Mono';color:#fff;text-align:center\">PHASE 04</div><div style=\"left:86%;top:43%;width:.3%;height:10%;background:#fff\"></div><div style=\"left:83%;top:32%;width:10%;font:1.6cqw/1 'Space Mono';color:#ffd166;text-align:center\">M5</div><div style=\"left:81%;top:58%;width:14%;font:1.1cqw/1 'Space Mono';color:#fff;text-align:center\">PHASE 05</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s08",
        "layoutLabel": "Checklist",
        "title": "QA Sign-Off",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:7%;top:11%;width:60%;font:2.4cqw/1 'Space Mono';color:#ffd166\">08 · INSPECTION LOG</div><div style=\"left:8%;top:26%;width:3cqw;height:3cqw;border:1.5px solid #ffd166\"></div><div style=\"left:13%;top:27%;width:70%;font:1.8cqw/1 'Space Mono';color:#fff\">STRUCTURAL CHECK &nbsp; [OK]</div><div style=\"left:8%;top:40%;width:3cqw;height:3cqw;border:1.5px solid #ffd166\"></div><div style=\"left:13%;top:41%;width:70%;font:1.8cqw/1 'Space Mono';color:#fff\">TYPE HIERARCHY &nbsp; [OK]</div><div style=\"left:8%;top:54%;width:3cqw;height:3cqw;border:1.5px solid #ffd166\"></div><div style=\"left:13%;top:55%;width:70%;font:1.8cqw/1 'Space Mono';color:#fff\">EXPORT PRECISION &nbsp; [OK]</div><div style=\"left:8%;top:68%;width:3cqw;height:3cqw;border:1.5px solid #ffd166\"></div><div style=\"left:13%;top:69%;width:70%;font:1.8cqw/1 'Space Mono';color:#fff\">CLIENT SIGN-OFF &nbsp; [OK]</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s09",
        "layoutLabel": "Note Block",
        "title": "Engineering Note",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:10%;top:22%;width:80%;height:56%;border:1.5px solid #fff\"></div><div style=\"left:16%;top:36%;width:68%;font:2.6cqw/1.4 'Space Mono';color:#fff;text-align:center\">“Measure twice. Ship once.<br>Precision builds lasting trust.”</div></div>"
      },
      {
        "id": "pres-idea-08-blueprint-s10",
        "layoutLabel": "Title Block",
        "title": "Approved",
        "html": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:6%;top:10%;width:88%;height:80%;border:2px solid #fff\"></div><div style=\"left:56%;top:62%;width:38%;height:28%;border-top:2px solid #fff;border-left:2px solid #fff\"></div><div style=\"left:10%;top:30%;width:50%;font:5.2cqw/1 'Space Mono';color:#ffd166\">APPROVED.</div><div style=\"left:60%;top:70%;width:30%;font:1.25cqw/1.6 'Space Mono';color:#fff\">DOC: BLUEPRINT-10<br>STATUS: ISSUED</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-09-black-marble",
    "code": "09",
    "name": "Black Marble",
    "fullLabel": "09. Black Marble",
    "bg": "radial-gradient(at 30% 20%,#333,#050505 65%)",
    "accent": "#cfa94f",
    "fontFamily": "'Italiana'",
    "slides": [
      {
        "id": "pres-idea-09-black-marble-s01",
        "layoutLabel": "Cover",
        "title": "Black Marble — Cover",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 60%)\"><div style=\"left:-10%;top:48%;width:130%;height:0.25%;background:#cfa94f;transform:rotate(-14deg)\"></div><div style=\"left:-10%;top:58%;width:130%;height:0.15%;background:#cfa94f;transform:rotate(-9deg)\"></div><div style=\"left:0%;top:26%;width:100%;font:8cqw/1.05 'Italiana';color:#e9cf8a;text-align:center\">Maison Noir</div><div style=\"left:0%;top:74%;width:100%;font:1.6cqw/1.05 'Inter';color:#e9cf8a;text-align:center;text-transform:uppercase;letter-spacing:.3em;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s02",
        "layoutLabel": "Layout 2",
        "title": "Black Marble — Content",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 60%)\"><div style=\"left:50%;top:8%;width:0.15%;height:84%;background:#cfa94f\"></div><div style=\"left:8%;top:12%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:right\">Context</div><div style=\"left:49.3%;top:14.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div><div style=\"left:56%;top:33%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:left\">Opportunity</div><div style=\"left:49.3%;top:35.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div><div style=\"left:8%;top:54%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:right\">Plan</div><div style=\"left:49.3%;top:56.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div><div style=\"left:56%;top:75%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:left\">Next steps</div><div style=\"left:49.3%;top:77.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s03",
        "layoutLabel": "Signature 03",
        "title": "Black Marble Overview",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Italiana';color:#f5efe0\">Black Marble · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #cfa94f;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Italiana';color:#cfa94f\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Italiana';color:#f5efe0\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #f5efe0;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Italiana';color:#cfa94f\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Italiana';color:#f5efe0\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #cfa94f;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Italiana';color:#cfa94f\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Italiana';color:#f5efe0\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #f5efe0;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Italiana';color:#cfa94f\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Italiana';color:#f5efe0\">Action</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s04",
        "layoutLabel": "Signature 04",
        "title": "Black Marble Focus",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#cfa94f;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Italiana';color:#111\">Black Marble<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#f5efe0\">Built directly inside the Black Marble design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s05",
        "layoutLabel": "Signature 05",
        "title": "Black Marble Metrics",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #cfa94f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Italiana';color:#cfa94f;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#f5efe0;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #cfa94f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Italiana';color:#cfa94f;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#f5efe0;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #cfa94f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Italiana';color:#cfa94f;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#f5efe0;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s06",
        "layoutLabel": "Signature 06",
        "title": "Black Marble Story",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Italiana';color:#f5efe0\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#f5efe0\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#b8aa8a\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s07",
        "layoutLabel": "Signature 07",
        "title": "Black Marble Timeline",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Italiana';color:#f5efe0\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #cfa94f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Italiana';color:#cfa94f\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5efe0\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f5efe0;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Italiana';color:#cfa94f\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5efe0\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #cfa94f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Italiana';color:#cfa94f\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5efe0\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f5efe0;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Italiana';color:#cfa94f\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5efe0\">Grow</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s08",
        "layoutLabel": "Signature 08",
        "title": "Black Marble Matrix",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Italiana';color:#f5efe0\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #b8aa8a\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Italiana';color:#b8aa8a\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#b8aa8a\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#cfa94f\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Italiana';color:#111\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#111\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s09",
        "layoutLabel": "Signature 09",
        "title": "Black Marble Quote",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Italiana';color:#f5efe0;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#cfa94f\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#b8aa8a;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Black Marble · 09</div></div>"
      },
      {
        "id": "pres-idea-09-black-marble-s10",
        "layoutLabel": "Signature 10",
        "title": "Black Marble Closing",
        "html": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 65%)\"><div style=\"left:-10%;top:48%;width:130%;height:.2%;background:#cfa94f66;transform:rotate(-11deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#cfa94f\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Italiana';color:#cfa94f;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#f5efe0;text-align:center\">Black Marble · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-10-paper-collage",
    "code": "10",
    "name": "Paper Collage",
    "fullLabel": "10. Paper Collage",
    "bg": "#f4eee2",
    "accent": "#d95d39",
    "fontFamily": "'Syne'",
    "slides": [
      {
        "id": "pres-idea-10-paper-collage-s01",
        "layoutLabel": "Cover",
        "title": "Paper Collage — Cover",
        "html": "<div class=\"s\" style=\"background:#d9cbb3\"><div style=\"left:8%;top:8%;width:46%;height:70%;background:#2f5d8c;transform:rotate(-5deg)\"></div><div style=\"left:42%;top:20%;width:48%;height:66%;background:#e8743b;clip-path:polygon(0 8%,30% 0,55% 6%,100% 2%,94% 100%,6% 92%)\"></div><div style=\"left:20%;top:34%;width:62%;height:30%;background:#fffdf5;transform:rotate(2deg);box-shadow:0 1cqw 2cqw #0004\"></div><div style=\"left:24%;top:40%;width:58%;font:7cqw/1.05 'Caveat';color:#222;\">Make it real</div><div style=\"left:24%;top:55%;width:50%;font:2cqw/1.05 'Space Mono';color:#222;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s02",
        "layoutLabel": "Layout 2",
        "title": "Paper Collage — Content",
        "html": "<div class=\"s\" style=\"background:#d9cbb3\"><div style=\"left:5.0%;top:18%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(-4deg)\"></div><div style=\"left:6.0%;top:48%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Context</div><div style=\"left:11.0%;top:15%;width:9%;height:6%;background:#e8743baa\"></div><div style=\"left:28.5%;top:32%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(3deg)\"></div><div style=\"left:29.5%;top:62%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Opportunity</div><div style=\"left:34.5%;top:29%;width:9%;height:6%;background:#e8743baa\"></div><div style=\"left:52.0%;top:18%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(-2deg)\"></div><div style=\"left:53.0%;top:48%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Plan</div><div style=\"left:58.0%;top:15%;width:9%;height:6%;background:#e8743baa\"></div><div style=\"left:75.5%;top:32%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(5deg)\"></div><div style=\"left:76.5%;top:62%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Next steps</div><div style=\"left:81.5%;top:29%;width:9%;height:6%;background:#e8743baa\"></div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s03",
        "layoutLabel": "Signature 03",
        "title": "Paper Collage Overview",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Syne';color:#1f1c18\">Paper Collage · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #d95d39;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Syne';color:#d95d39\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Syne';color:#1f1c18\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #2a6f97;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Syne';color:#d95d39\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Syne';color:#1f1c18\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #d95d39;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Syne';color:#d95d39\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Syne';color:#1f1c18\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #2a6f97;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Syne';color:#d95d39\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Syne';color:#1f1c18\">Action</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s04",
        "layoutLabel": "Signature 04",
        "title": "Paper Collage Focus",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#d95d39;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Syne';color:#fff\">Paper Collage<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#1f1c18\">Built directly inside the Paper Collage design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s05",
        "layoutLabel": "Signature 05",
        "title": "Paper Collage Metrics",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #d95d39;background:rgba(128,128,128,0.08);transform:rotate(-2deg)\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Syne';color:#d95d39;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#1f1c18;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #d95d39;background:rgba(128,128,128,0.08);transform:rotate(2deg)\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Syne';color:#d95d39;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#1f1c18;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #d95d39;background:rgba(128,128,128,0.08);transform:rotate(-2deg)\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Syne';color:#d95d39;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#1f1c18;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s06",
        "layoutLabel": "Signature 06",
        "title": "Paper Collage Story",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Syne';color:#1f1c18\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#1f1c18\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#5c5347\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s07",
        "layoutLabel": "Signature 07",
        "title": "Paper Collage Timeline",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Syne';color:#1f1c18\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #d95d39;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Syne';color:#d95d39\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1f1c18\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #2a6f97;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Syne';color:#d95d39\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1f1c18\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #d95d39;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Syne';color:#d95d39\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1f1c18\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #2a6f97;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Syne';color:#d95d39\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1f1c18\">Grow</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s08",
        "layoutLabel": "Signature 08",
        "title": "Paper Collage Matrix",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Syne';color:#1f1c18\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #5c5347\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Syne';color:#5c5347\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#5c5347\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#d95d39\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Syne';color:#fff\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#fff\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s09",
        "layoutLabel": "Signature 09",
        "title": "Paper Collage Quote",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Syne';color:#1f1c18;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#d95d39\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#5c5347;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Paper Collage · 09</div></div>"
      },
      {
        "id": "pres-idea-10-paper-collage-s10",
        "layoutLabel": "Signature 10",
        "title": "Paper Collage Closing",
        "html": "<div class=\"s\" style=\"background:#f4eee2\"><div style=\"left:80%;top:-6%;width:22%;height:28%;background:#d95d3926;transform:rotate(14deg)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d95d39\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Syne';color:#d95d39;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#1f1c18;text-align:center\">Paper Collage · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-11-vinyl-sleeve",
    "code": "11",
    "name": "Vinyl Sleeve",
    "fullLabel": "11. Vinyl Sleeve",
    "bg": "#181412",
    "accent": "#e07a5f",
    "fontFamily": "'Righteous'",
    "slides": [
      {
        "id": "pres-idea-11-vinyl-sleeve-s01",
        "layoutLabel": "Cover",
        "title": "Vinyl Sleeve — Cover",
        "html": "<div class=\"s\" style=\"background:#e9dfc8\"><div style=\"left:42%;top:6%;width:50%;height:89%;border-radius:50%;background:repeating-radial-gradient(#111 0 .5cqw,#333 .5cqw .7cqw)\"></div><div style=\"left:61%;top:39%;width:12%;height:21%;border-radius:50%;background:#d9432f\"></div><div style=\"left:6%;top:6%;width:50%;height:80%;background:#d9432f\"></div><div style=\"left:9%;top:14%;width:44%;font:7cqw/1.05 'Syne';color:#fff;\">Side<br>One</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Syne';color:#181818;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s02",
        "layoutLabel": "Layout 2",
        "title": "Vinyl Sleeve — Content",
        "html": "<div class=\"s\" style=\"background:#e9dfc8\"><div style=\"left:6%;top:8%;width:60%;font:5cqw/1.05 'Syne';color:#181818;\">Track list</div><div style=\"left:6%;top:28%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A1 &nbsp; Context <span style=\"float:right\">02:30</span></div><div style=\"left:6%;top:43%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A2 &nbsp; Opportunity <span style=\"float:right\">03:30</span></div><div style=\"left:6%;top:58%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A3 &nbsp; Plan <span style=\"float:right\">04:30</span></div><div style=\"left:6%;top:73%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A4 &nbsp; Next steps <span style=\"float:right\">05:30</span></div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s03",
        "layoutLabel": "Signature 03",
        "title": "Vinyl Sleeve Overview",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Righteous';color:#f6efe4\">Vinyl Sleeve · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #e07a5f;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Righteous';color:#e07a5f\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f6efe4\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #f2cc8f;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Righteous';color:#e07a5f\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f6efe4\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #e07a5f;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Righteous';color:#e07a5f\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f6efe4\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #f2cc8f;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Righteous';color:#e07a5f\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f6efe4\">Action</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s04",
        "layoutLabel": "Signature 04",
        "title": "Vinyl Sleeve Focus",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#e07a5f;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Righteous';color:#181412\">Vinyl Sleeve<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Outfit';color:#f6efe4\">Built directly inside the Vinyl Sleeve design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s05",
        "layoutLabel": "Signature 05",
        "title": "Vinyl Sleeve Metrics",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #e07a5f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Righteous';color:#e07a5f;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Outfit';color:#f6efe4;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #e07a5f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Righteous';color:#e07a5f;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Outfit';color:#f6efe4;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #e07a5f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Righteous';color:#e07a5f;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Outfit';color:#f6efe4;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s06",
        "layoutLabel": "Signature 06",
        "title": "Vinyl Sleeve Story",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Righteous';color:#f6efe4\">Side B · Deep Cut</div><div style=\"left:8%;top:28%;width:26%;height:46%;border-radius:50%;border:2cqw solid #222;background:radial-gradient(circle,#e07a5f 0 18%,#111 19% 100%)\"></div><div style=\"left:42%;top:32%;width:50%;font:1.9cqw/2 'Outfit';color:#f6efe4\">B1 · Opening motif<br>B2 · Harmonic shift<br>B3 · Full arrangement<br>B4 · Closing reprise</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s07",
        "layoutLabel": "Signature 07",
        "title": "Vinyl Sleeve Timeline",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Righteous';color:#f6efe4\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #e07a5f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Righteous';color:#e07a5f\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#f6efe4\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f2cc8f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Righteous';color:#e07a5f\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#f6efe4\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #e07a5f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Righteous';color:#e07a5f\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#f6efe4\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f2cc8f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Righteous';color:#e07a5f\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#f6efe4\">Grow</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s08",
        "layoutLabel": "Signature 08",
        "title": "Vinyl Sleeve Matrix",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Righteous';color:#f6efe4\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #bfb2a3\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Righteous';color:#bfb2a3\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Outfit';color:#bfb2a3\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#e07a5f\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Righteous';color:#181412\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Outfit';color:#181412\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s09",
        "layoutLabel": "Signature 09",
        "title": "Vinyl Sleeve Quote",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Righteous';color:#f6efe4;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#e07a5f\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Outfit';color:#bfb2a3;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Vinyl Sleeve · 09</div></div>"
      },
      {
        "id": "pres-idea-11-vinyl-sleeve-s10",
        "layoutLabel": "Signature 10",
        "title": "Vinyl Sleeve Closing",
        "html": "<div class=\"s\" style=\"background:#181412\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Righteous';color:#e07a5f;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Outfit';color:#f6efe4;text-align:center\">Vinyl Sleeve · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-12-boarding-pass",
    "code": "12",
    "name": "Boarding Pass",
    "fullLabel": "12. Boarding Pass",
    "bg": "#e8eef2",
    "accent": "#d62828",
    "fontFamily": "'Space Mono'",
    "slides": [
      {
        "id": "pres-idea-12-boarding-pass-s01",
        "layoutLabel": "Cover",
        "title": "Boarding Pass — Cover",
        "html": "<div class=\"s\" style=\"background:#1d3557\"><div style=\"left:8%;top:18%;width:84%;height:62%;background:#fff;border-radius:2cqw\"></div><div style=\"left:68%;top:18%;width:0.3%;height:62%;border-left:3px dashed #1d3557\"></div><div style=\"left:12%;top:28%;width:54%;font:2cqw/1.05 'Space Mono';color:#e63946;\">FLIGHT 2027</div><div style=\"left:12%;top:44%;width:54%;font:8cqw/1.05 'Archivo Black';color:#1d3557;\">NOW → NEXT</div><div style=\"left:72%;top:40%;width:18%;font:6cqw/1.05 'Archivo Black';color:#1d3557;\">A1</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Space Mono';color:#fff;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s02",
        "layoutLabel": "Layout 2",
        "title": "Boarding Pass — Content",
        "html": "<div class=\"s\" style=\"background:#1d3557\"><div style=\"left:6%;top:8%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:14%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 1</div><div style=\"left:42%;top:14%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Context</div><div style=\"left:6%;top:30%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:36%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 2</div><div style=\"left:42%;top:36%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Opportunity</div><div style=\"left:6%;top:52%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:58%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 3</div><div style=\"left:42%;top:58%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Plan</div><div style=\"left:6%;top:74%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:80%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 4</div><div style=\"left:42%;top:80%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s03",
        "layoutLabel": "Signature 03",
        "title": "Boarding Pass Overview",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Space Mono';color:#14213d\">Boarding Pass · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #d62828;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Space Mono';color:#d62828\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#14213d\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #14213d;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Space Mono';color:#d62828\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#14213d\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #d62828;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Space Mono';color:#d62828\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#14213d\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #14213d;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Space Mono';color:#d62828\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#14213d\">Action</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s04",
        "layoutLabel": "Signature 04",
        "title": "Boarding Pass Focus",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#d62828;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Space Mono';color:#fff\">Boarding Pass<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#14213d\">Built directly inside the Boarding Pass design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s05",
        "layoutLabel": "Signature 05",
        "title": "Boarding Pass Metrics",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #d62828;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Space Mono';color:#d62828;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#14213d;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #d62828;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Space Mono';color:#d62828;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#14213d;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #d62828;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Space Mono';color:#d62828;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#14213d;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s06",
        "layoutLabel": "Signature 06",
        "title": "Boarding Pass Story",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Space Mono';color:#14213d\">Flight Manifest</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#14213d\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#526072\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s07",
        "layoutLabel": "Signature 07",
        "title": "Boarding Pass Timeline",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Space Mono';color:#14213d\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #d62828;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Space Mono';color:#d62828\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#14213d\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #14213d;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Space Mono';color:#d62828\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#14213d\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #d62828;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Space Mono';color:#d62828\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#14213d\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #14213d;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Space Mono';color:#d62828\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#14213d\">Grow</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s08",
        "layoutLabel": "Signature 08",
        "title": "Boarding Pass Matrix",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Space Mono';color:#14213d\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #526072\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Space Mono';color:#526072\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#526072\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#d62828\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Space Mono';color:#fff\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#fff\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s09",
        "layoutLabel": "Signature 09",
        "title": "Boarding Pass Quote",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Space Mono';color:#14213d;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#d62828\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#526072;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Boarding Pass · 09</div></div>"
      },
      {
        "id": "pres-idea-12-boarding-pass-s10",
        "layoutLabel": "Signature 10",
        "title": "Boarding Pass Closing",
        "html": "<div class=\"s\" style=\"background:#e8eef2\"><div style=\"left:0%;top:0%;width:100%;height:6%;background:#14213d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d62828\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Space Mono';color:#d62828;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#14213d;text-align:center\">Boarding Pass · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-13-newspaper",
    "code": "13",
    "name": "Newspaper",
    "fullLabel": "13. Newspaper",
    "bg": "#f3efe6",
    "accent": "#9e2a2b",
    "fontFamily": "'Bodoni Moda'",
    "slides": [
      {
        "id": "pres-idea-13-newspaper-s01",
        "layoutLabel": "Cover",
        "title": "Newspaper — Cover",
        "html": "<div class=\"s\" style=\"background:#efece3\"><div style=\"left:0%;top:5%;width:100%;font:10cqw/1.05 'Bodoni Moda';color:#111;text-align:center;border-bottom:.6cqw double #111;padding-bottom:1cqw\">The Daily Brief</div><div style=\"left:6%;top:34%;width:58%;font:8cqw/1.05 'Bodoni Moda';color:#111;font-weight:900\">Everything changes today</div><div style=\"left:68%;top:32%;width:26%;height:50%;background:repeating-linear-gradient(45deg,#111 0 2px,#bbb 2px 6px)\"></div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Bodoni Moda';color:#111;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s02",
        "layoutLabel": "Layout 2",
        "title": "Newspaper — Content",
        "html": "<div class=\"s\" style=\"background:#efece3\"><div style=\"left:4.0%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:6.0%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Context</div><div style=\"left:6.0%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div><div style=\"left:27.5%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:29.5%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Opportunity</div><div style=\"left:29.5%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div><div style=\"left:51.0%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:53.0%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Plan</div><div style=\"left:53.0%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div><div style=\"left:74.5%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:76.5%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Next steps</div><div style=\"left:76.5%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s03",
        "layoutLabel": "Signature 03",
        "title": "Newspaper Overview",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Bodoni Moda';color:#111111\">Newspaper · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #9e2a2b;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#9e2a2b\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#111111\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #111;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#9e2a2b\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#111111\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #9e2a2b;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#9e2a2b\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#111111\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #111;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#9e2a2b\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#111111\">Action</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s04",
        "layoutLabel": "Signature 04",
        "title": "Newspaper Focus",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#9e2a2b;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Bodoni Moda';color:#fff\">Newspaper<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#111111\">Built directly inside the Newspaper design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s05",
        "layoutLabel": "Signature 05",
        "title": "Newspaper Metrics",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #9e2a2b;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Bodoni Moda';color:#9e2a2b;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#111111;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #9e2a2b;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Bodoni Moda';color:#9e2a2b;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#111111;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #9e2a2b;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Bodoni Moda';color:#9e2a2b;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#111111;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s06",
        "layoutLabel": "Signature 06",
        "title": "Newspaper Story",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Bodoni Moda';color:#111111\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#111111\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#4f4a41\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s07",
        "layoutLabel": "Signature 07",
        "title": "Newspaper Timeline",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Bodoni Moda';color:#111111\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #9e2a2b;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#9e2a2b\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#111111\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #111;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#9e2a2b\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#111111\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #9e2a2b;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#9e2a2b\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#111111\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #111;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#9e2a2b\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#111111\">Grow</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s08",
        "layoutLabel": "Signature 08",
        "title": "Newspaper Matrix",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Bodoni Moda';color:#111111\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #4f4a41\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Bodoni Moda';color:#4f4a41\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#4f4a41\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#9e2a2b\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Bodoni Moda';color:#fff\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#fff\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s09",
        "layoutLabel": "Signature 09",
        "title": "Newspaper Quote",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Bodoni Moda';color:#111111;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#9e2a2b\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#4f4a41;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Newspaper · 09</div></div>"
      },
      {
        "id": "pres-idea-13-newspaper-s10",
        "layoutLabel": "Signature 10",
        "title": "Newspaper Closing",
        "html": "<div class=\"s\" style=\"background:#f3efe6\"><div style=\"left:5%;top:8%;width:90%;height:.35%;background:#111\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#9e2a2b\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Bodoni Moda';color:#9e2a2b;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#111111;text-align:center\">Newspaper · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-14-gallery-wall",
    "code": "14",
    "name": "Gallery Wall",
    "fullLabel": "14. Gallery Wall",
    "bg": "#d8d5cf",
    "accent": "#e07a5f",
    "fontFamily": "'Bodoni Moda'",
    "slides": [
      {
        "id": "pres-idea-14-gallery-wall-s01",
        "layoutLabel": "Cover",
        "title": "Gallery Wall — Cover",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:34%;top:8%;width:32%;height:62%;background:#fff;border:1.2cqw solid #222;box-shadow:0 2cqw 3cqw #0005\"></div><div style=\"left:40%;top:18%;width:20%;height:40%;background:linear-gradient(160deg,#e07a5f,#3d405b)\"></div><div style=\"left:0%;top:77%;width:100%;font:5cqw/1.05 'Italiana';color:#222;text-align:center\">The Exhibition</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Italiana';color:#222;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s02",
        "layoutLabel": "Layout 2",
        "title": "Gallery Wall — Content",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:5.0%;top:18%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:8.0%;top:24%;width:15%;height:32%;background:#e07a5f\"></div><div style=\"left:5.0%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Context</div><div style=\"left:28.5%;top:28%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:31.5%;top:34%;width:15%;height:32%;background:#3d405b\"></div><div style=\"left:28.5%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:18%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:55.0%;top:24%;width:15%;height:32%;background:#81b29a\"></div><div style=\"left:52.0%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Plan</div><div style=\"left:75.5%;top:28%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:78.5%;top:34%;width:15%;height:32%;background:#f2cc8f\"></div><div style=\"left:75.5%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s03",
        "layoutLabel": "Signature 03",
        "title": "Gallery Wall Overview",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Bodoni Moda';color:#1a1a1a\">Gallery Wall · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #e07a5f;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#e07a5f\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#1a1a1a\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #222;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#e07a5f\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#1a1a1a\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #e07a5f;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#e07a5f\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#1a1a1a\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #222;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Bodoni Moda';color:#e07a5f\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Bodoni Moda';color:#1a1a1a\">Action</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s04",
        "layoutLabel": "Signature 04",
        "title": "Gallery Wall Focus",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#e07a5f;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Bodoni Moda';color:#fff\">Gallery Wall<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#1a1a1a\">Built directly inside the Gallery Wall design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s05",
        "layoutLabel": "Signature 05",
        "title": "Gallery Wall Metrics",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #e07a5f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Bodoni Moda';color:#e07a5f;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#1a1a1a;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #e07a5f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Bodoni Moda';color:#e07a5f;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#1a1a1a;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #e07a5f;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Bodoni Moda';color:#e07a5f;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#1a1a1a;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s06",
        "layoutLabel": "Signature 06",
        "title": "Gallery Wall Story",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Bodoni Moda';color:#1a1a1a\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#1a1a1a\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#575550\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s07",
        "layoutLabel": "Signature 07",
        "title": "Gallery Wall Timeline",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Bodoni Moda';color:#1a1a1a\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #e07a5f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#e07a5f\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1a1a1a\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #222;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#e07a5f\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1a1a1a\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #e07a5f;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#e07a5f\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1a1a1a\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #222;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Bodoni Moda';color:#e07a5f\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#1a1a1a\">Grow</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s08",
        "layoutLabel": "Signature 08",
        "title": "Gallery Wall Matrix",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Bodoni Moda';color:#1a1a1a\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #575550\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Bodoni Moda';color:#575550\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#575550\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#e07a5f\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Bodoni Moda';color:#fff\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#fff\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s09",
        "layoutLabel": "Signature 09",
        "title": "Gallery Wall Quote",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Bodoni Moda';color:#1a1a1a;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#e07a5f\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#575550;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Gallery Wall · 09</div></div>"
      },
      {
        "id": "pres-idea-14-gallery-wall-s10",
        "layoutLabel": "Signature 10",
        "title": "Gallery Wall Closing",
        "html": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:0%;top:94%;width:100%;height:6%;background:#bbb6ad\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e07a5f\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Bodoni Moda';color:#e07a5f;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#1a1a1a;text-align:center\">Gallery Wall · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-15-mountain-layers",
    "code": "15",
    "name": "Mountain Layers",
    "fullLabel": "15. Mountain Layers",
    "bg": "#f7d9b5",
    "accent": "#c9707a",
    "fontFamily": "'Outfit'",
    "slides": [
      {
        "id": "pres-idea-15-mountain-layers-s01",
        "layoutLabel": "Cover",
        "title": "Mountain Layers — Cover",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:68%;top:10%;width:14%;height:25%;border-radius:50%;background:#fff6\"></div><div style=\"left:0%;top:40%;width:100%;height:60%;background:#c9707a;clip-path:polygon(0 60%,25% 10%,45% 45%,70% 0,100% 50%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:55%;width:100%;height:45%;background:#7a4a75;clip-path:polygon(0 60%,25% 10%,45% 45%,70% 0,100% 50%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:70%;width:100%;height:30%;background:#2e2a52;clip-path:polygon(0 60%,25% 10%,45% 45%,70% 0,100% 50%,100% 100%,0 100%)\"></div><div style=\"left:6%;top:12%;width:60%;font:7cqw/1.05 'Outfit';color:#2e2a52;\">Reach higher</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Outfit';color:#fff;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s02",
        "layoutLabel": "Layout 2",
        "title": "Mountain Layers — Content",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:5.0%;top:70%;width:21%;height:30%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:6.0%;top:75%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Context</div><div style=\"left:28.5%;top:53%;width:21%;height:47%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:29.5%;top:58%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:36%;width:21%;height:64%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:53.0%;top:41%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Plan</div><div style=\"left:75.5%;top:19%;width:21%;height:81%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:76.5%;top:24%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Next steps</div><div style=\"left:6%;top:8%;width:60%;font:5cqw/1.05 'Outfit';color:#2e2a52;\">The climb</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s03",
        "layoutLabel": "Signature 03",
        "title": "Mountain Layers Overview",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Outfit';color:#2e2a52\">Mountain Layers · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #c9707a;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Outfit';color:#c9707a\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Outfit';color:#2e2a52\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #2e2a52;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Outfit';color:#c9707a\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Outfit';color:#2e2a52\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #c9707a;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Outfit';color:#c9707a\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Outfit';color:#2e2a52\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #2e2a52;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Outfit';color:#c9707a\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Outfit';color:#2e2a52\">Action</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s04",
        "layoutLabel": "Signature 04",
        "title": "Mountain Layers Focus",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#c9707a;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Outfit';color:#fff\">Mountain Layers<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Outfit';color:#2e2a52\">Built directly inside the Mountain Layers design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s05",
        "layoutLabel": "Signature 05",
        "title": "Mountain Layers Metrics",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #c9707a;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Outfit';color:#c9707a;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Outfit';color:#2e2a52;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #c9707a;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Outfit';color:#c9707a;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Outfit';color:#2e2a52;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #c9707a;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Outfit';color:#c9707a;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Outfit';color:#2e2a52;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s06",
        "layoutLabel": "Signature 06",
        "title": "Mountain Layers Story",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Outfit';color:#2e2a52\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Outfit';color:#2e2a52\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Outfit';color:#655d78\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s07",
        "layoutLabel": "Signature 07",
        "title": "Mountain Layers Timeline",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Outfit';color:#2e2a52\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #c9707a;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Outfit';color:#c9707a\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#2e2a52\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #2e2a52;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Outfit';color:#c9707a\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#2e2a52\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #c9707a;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Outfit';color:#c9707a\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#2e2a52\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #2e2a52;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Outfit';color:#c9707a\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#2e2a52\">Grow</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s08",
        "layoutLabel": "Signature 08",
        "title": "Mountain Layers Matrix",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Outfit';color:#2e2a52\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #655d78\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Outfit';color:#655d78\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Outfit';color:#655d78\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#c9707a\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Outfit';color:#fff\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Outfit';color:#fff\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s09",
        "layoutLabel": "Signature 09",
        "title": "Mountain Layers Quote",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Outfit';color:#2e2a52;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#c9707a\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Outfit';color:#655d78;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Mountain Layers · 09</div></div>"
      },
      {
        "id": "pres-idea-15-mountain-layers-s10",
        "layoutLabel": "Signature 10",
        "title": "Mountain Layers Closing",
        "html": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:0%;top:74%;width:100%;height:26%;background:#2e2a5228;clip-path:polygon(0 65%,25% 15%,50% 50%,75% 8%,100% 60%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#c9707a\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Outfit';color:#c9707a;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Outfit';color:#2e2a52;text-align:center\">Mountain Layers · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-16-chat-thread",
    "code": "16",
    "name": "Chat Thread",
    "fullLabel": "16. Chat Thread",
    "bg": "#ece8ff",
    "accent": "#6c4cff",
    "fontFamily": "'Outfit'",
    "slides": [
      {
        "id": "pres-idea-16-chat-thread-s01",
        "layoutLabel": "Cover",
        "title": "Chat Thread — Cover",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:8%;top:14%;width:56%;height:22%;background:#fff;border-radius:4cqw 4cqw 4cqw 0\"></div><div style=\"left:12%;top:20%;width:50%;font:4.5cqw/1.05 'Outfit';color:#222;\">Got a big idea?</div><div style=\"left:36%;top:46%;width:56%;height:28%;background:#6c4cf1;border-radius:4cqw 4cqw 0 4cqw\"></div><div style=\"left:40%;top:53%;width:50%;font:5cqw/1.05 'Outfit';color:#fff;\">Yes. Let me show you.</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Outfit';color:#333;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s02",
        "layoutLabel": "Layout 2",
        "title": "Chat Thread — Content",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:8%;top:8%;width:44%;height:16%;background:#fff;border-radius:4cqw\"></div><div style=\"left:12%;top:13%;width:36%;font:3cqw/1.05 'Outfit';color:#222;\">Context</div><div style=\"left:48%;top:30%;width:44%;height:16%;background:#6c4cf1;border-radius:4cqw\"></div><div style=\"left:52%;top:35%;width:36%;font:3cqw/1.05 'Outfit';color:#fff;\">Opportunity</div><div style=\"left:8%;top:52%;width:44%;height:16%;background:#fff;border-radius:4cqw\"></div><div style=\"left:12%;top:57%;width:36%;font:3cqw/1.05 'Outfit';color:#222;\">Plan</div><div style=\"left:48%;top:74%;width:44%;height:16%;background:#6c4cf1;border-radius:4cqw\"></div><div style=\"left:52%;top:79%;width:36%;font:3cqw/1.05 'Outfit';color:#fff;\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s03",
        "layoutLabel": "Signature 03",
        "title": "Chat Thread Overview",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Outfit';color:#222222\">Chat Thread · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #6c4cff;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Outfit';color:#6c4cff\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Outfit';color:#222222\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #222;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Outfit';color:#6c4cff\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Outfit';color:#222222\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #6c4cff;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Outfit';color:#6c4cff\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Outfit';color:#222222\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #222;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Outfit';color:#6c4cff\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Outfit';color:#222222\">Action</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s04",
        "layoutLabel": "Signature 04",
        "title": "Chat Thread Focus",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:8%;top:0%;width:44%;height:100%;background:#6c4cff;\"></div><div style=\"left:12%;top:30%;width:32%;font:4.2cqw/1.08 'Outfit';color:#fff\">Chat Thread<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#222222\">Built directly inside the Chat Thread design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s05",
        "layoutLabel": "Signature 05",
        "title": "Chat Thread Metrics",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #6c4cff;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Outfit';color:#6c4cff;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#222222;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #6c4cff;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Outfit';color:#6c4cff;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#222222;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #6c4cff;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Outfit';color:#6c4cff;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#222222;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s06",
        "layoutLabel": "Signature 06",
        "title": "Chat Thread Story",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Outfit';color:#222222\">Deep Dive · 06</div><div style=\"left:8%;top:28%;width:52%;height:18%;background:#fff;border-radius:3cqw 3cqw 3cqw 0\"></div><div style=\"left:12%;top:34%;width:44%;font:1.8cqw/1.2 'Inter';color:#222\">What makes this deck stand out?</div><div style=\"left:38%;top:54%;width:54%;height:20%;background:#6c4cff;border-radius:3cqw 3cqw 0 3cqw\"></div><div style=\"left:42%;top:60%;width:46%;font:1.8cqw/1.2 'Inter';color:#fff\">Every slide follows its own story &amp; style.</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s07",
        "layoutLabel": "Signature 07",
        "title": "Chat Thread Timeline",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Outfit';color:#222222\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #6c4cff;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Outfit';color:#6c4cff\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#222222\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #222;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Outfit';color:#6c4cff\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#222222\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #6c4cff;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Outfit';color:#6c4cff\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#222222\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #222;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Outfit';color:#6c4cff\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#222222\">Grow</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s08",
        "layoutLabel": "Signature 08",
        "title": "Chat Thread Matrix",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Outfit';color:#222222\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #5a5570\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Outfit';color:#5a5570\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#5a5570\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#6c4cff\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Outfit';color:#fff\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#fff\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s09",
        "layoutLabel": "Signature 09",
        "title": "Chat Thread Quote",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Outfit';color:#222222;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#6c4cff\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#5a5570;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Chat Thread · 09</div></div>"
      },
      {
        "id": "pres-idea-16-chat-thread-s10",
        "layoutLabel": "Signature 10",
        "title": "Chat Thread Closing",
        "html": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6c4cff\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Outfit';color:#6c4cff;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#222222;text-align:center\">Chat Thread · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-17-periodic-table",
    "code": "17",
    "name": "Periodic Table",
    "fullLabel": "17. Periodic Table",
    "bg": "#101418",
    "accent": "#7ee081",
    "fontFamily": "'Space Mono'",
    "slides": [
      {
        "id": "pres-idea-17-periodic-table-s01",
        "layoutLabel": "Cover",
        "title": "Periodic Table — Cover",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:8%;top:14%;width:30%;height:56%;border:.5cqw solid #7ee081\"></div><div style=\"left:11%;top:18%;width:10%;font:3cqw/1.05 'Space Mono';color:#7ee081;\">01</div><div style=\"left:11%;top:32%;width:26%;font:13cqw/1.05 'Archivo Black';color:#7ee081;\">Id</div><div style=\"left:46%;top:30%;width:50%;font:6cqw/1.05 'Space Mono';color:#fff;\">The elements of [topic]</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Space Mono';color:#9aa;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s02",
        "layoutLabel": "Layout 2",
        "title": "Periodic Table — Content",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:5.0%;top:28%;width:21%;height:44%;background:#7ee081\"></div><div style=\"left:7.0%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">1</div><div style=\"left:5.0%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Co</div><div style=\"left:5.0%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Context</div><div style=\"left:28.5%;top:28%;width:21%;height:44%;background:#ffb454\"></div><div style=\"left:30.5%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">2</div><div style=\"left:28.5%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Op</div><div style=\"left:28.5%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:28%;width:21%;height:44%;background:#6ec6ff\"></div><div style=\"left:54.0%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">3</div><div style=\"left:52.0%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Pl</div><div style=\"left:52.0%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Plan</div><div style=\"left:75.5%;top:28%;width:21%;height:44%;background:#ff7a9c\"></div><div style=\"left:77.5%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">4</div><div style=\"left:75.5%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Ne</div><div style=\"left:75.5%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s03",
        "layoutLabel": "Signature 03",
        "title": "Periodic Table Overview",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Space Mono';color:#eef4f0\">Periodic Table · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #7ee081;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Space Mono';color:#7ee081\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#eef4f0\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #f7b267;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Space Mono';color:#7ee081\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#eef4f0\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #7ee081;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Space Mono';color:#7ee081\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#eef4f0\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #f7b267;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Space Mono';color:#7ee081\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Space Mono';color:#eef4f0\">Action</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s04",
        "layoutLabel": "Signature 04",
        "title": "Periodic Table Focus",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#7ee081;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Space Mono';color:#101418\">Periodic Table<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#eef4f0\">Built directly inside the Periodic Table design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s05",
        "layoutLabel": "Signature 05",
        "title": "Periodic Table Metrics",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #7ee081;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Space Mono';color:#7ee081;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#eef4f0;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #7ee081;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Space Mono';color:#7ee081;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#eef4f0;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #7ee081;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Space Mono';color:#7ee081;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#eef4f0;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s06",
        "layoutLabel": "Signature 06",
        "title": "Periodic Table Story",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Space Mono';color:#eef4f0\">Deep Dive · 06</div><div style=\"left:8%;top:30%;width:18%;height:44%;border:.4cqw solid #7ee081\"></div><div style=\"left:10%;top:34%;width:10%;font:1.4cqw/1 'Space Mono';color:#7ee081\">01</div><div style=\"left:8%;top:44%;width:18%;font:4.8cqw/1 'Space Mono';color:#eef4f0;text-align:center\">St</div><div style=\"left:29.5%;top:30%;width:18%;height:44%;border:.4cqw solid #7ee081\"></div><div style=\"left:31.5%;top:34%;width:10%;font:1.4cqw/1 'Space Mono';color:#7ee081\">02</div><div style=\"left:29.5%;top:44%;width:18%;font:4.8cqw/1 'Space Mono';color:#eef4f0;text-align:center\">Dr</div><div style=\"left:51%;top:30%;width:18%;height:44%;border:.4cqw solid #7ee081\"></div><div style=\"left:53%;top:34%;width:10%;font:1.4cqw/1 'Space Mono';color:#7ee081\">03</div><div style=\"left:51%;top:44%;width:18%;font:4.8cqw/1 'Space Mono';color:#eef4f0;text-align:center\">Cr</div><div style=\"left:72.5%;top:30%;width:18%;height:44%;border:.4cqw solid #7ee081\"></div><div style=\"left:74.5%;top:34%;width:10%;font:1.4cqw/1 'Space Mono';color:#7ee081\">04</div><div style=\"left:72.5%;top:44%;width:18%;font:4.8cqw/1 'Space Mono';color:#eef4f0;text-align:center\">Ex</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s07",
        "layoutLabel": "Signature 07",
        "title": "Periodic Table Timeline",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Space Mono';color:#eef4f0\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #7ee081;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Space Mono';color:#7ee081\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#eef4f0\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f7b267;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Space Mono';color:#7ee081\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#eef4f0\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #7ee081;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Space Mono';color:#7ee081\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#eef4f0\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f7b267;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Space Mono';color:#7ee081\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#eef4f0\">Grow</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s08",
        "layoutLabel": "Signature 08",
        "title": "Periodic Table Matrix",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Space Mono';color:#eef4f0\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #8ea39a\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Space Mono';color:#8ea39a\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#8ea39a\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#7ee081\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Space Mono';color:#101418\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#101418\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s09",
        "layoutLabel": "Signature 09",
        "title": "Periodic Table Quote",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Space Mono';color:#eef4f0;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#7ee081\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#8ea39a;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Periodic Table · 09</div></div>"
      },
      {
        "id": "pres-idea-17-periodic-table-s10",
        "layoutLabel": "Signature 10",
        "title": "Periodic Table Closing",
        "html": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7ee081\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Space Mono';color:#7ee081;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#eef4f0;text-align:center\">Periodic Table · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-18-film-strip",
    "code": "18",
    "name": "Film Strip",
    "fullLabel": "18. Film Strip",
    "bg": "#0b0b0b",
    "accent": "#ffcc33",
    "fontFamily": "'Righteous'",
    "slides": [
      {
        "id": "pres-idea-18-film-strip-s01",
        "layoutLabel": "Cover",
        "title": "Film Strip — Cover",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:4%;width:100%;height:6%;background:repeating-linear-gradient(90deg,#eee 0 3cqw,transparent 3cqw 6cqw)\"></div><div style=\"left:0%;top:80%;width:100%;height:6%;background:repeating-linear-gradient(90deg,#eee 0 3cqw,transparent 3cqw 6cqw)\"></div><div style=\"left:0%;top:30%;width:100%;font:10cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">NOW SHOWING</div><div style=\"left:0%;top:58%;width:100%;font:3cqw/1.05 'Righteous';color:#fff;text-align:center\">A [Company] production</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Righteous';color:#ccc;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s02",
        "layoutLabel": "Layout 2",
        "title": "Film Strip — Content",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:3.0%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:3.0%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 1<br>Context</div><div style=\"left:27.3%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:27.3%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 2<br>Opportunity</div><div style=\"left:51.6%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:51.6%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 3<br>Plan</div><div style=\"left:75.9%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:75.9%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 4<br>Next steps</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s03",
        "layoutLabel": "Signature 03",
        "title": "Film Strip Overview",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Righteous';color:#f5f5f5\">Film Strip · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #ffcc33;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Righteous';color:#ffcc33\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f5f5f5\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #eee;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Righteous';color:#ffcc33\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f5f5f5\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #ffcc33;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Righteous';color:#ffcc33\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f5f5f5\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #eee;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Righteous';color:#ffcc33\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Righteous';color:#f5f5f5\">Action</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s04",
        "layoutLabel": "Signature 04",
        "title": "Film Strip Focus",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:0%;top:14%;width:44%;height:72%;background:#ffcc33;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Righteous';color:#0b0b0b\">Film Strip<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#f5f5f5\">Built directly inside the Film Strip design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s05",
        "layoutLabel": "Signature 05",
        "title": "Film Strip Metrics",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #ffcc33;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Righteous';color:#ffcc33;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#f5f5f5;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #ffcc33;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Righteous';color:#ffcc33;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#f5f5f5;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #ffcc33;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Righteous';color:#ffcc33;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#f5f5f5;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s06",
        "layoutLabel": "Signature 06",
        "title": "Film Strip Story",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Righteous';color:#f5f5f5\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#f5f5f5\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#aaaaaa\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s07",
        "layoutLabel": "Signature 07",
        "title": "Film Strip Timeline",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Righteous';color:#f5f5f5\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #ffcc33;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Righteous';color:#ffcc33\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5f5f5\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #eee;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Righteous';color:#ffcc33\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5f5f5\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #ffcc33;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Righteous';color:#ffcc33\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5f5f5\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #eee;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Righteous';color:#ffcc33\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f5f5f5\">Grow</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s08",
        "layoutLabel": "Signature 08",
        "title": "Film Strip Matrix",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Righteous';color:#f5f5f5\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #aaaaaa\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Righteous';color:#aaaaaa\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#aaaaaa\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#ffcc33\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Righteous';color:#0b0b0b\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#0b0b0b\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s09",
        "layoutLabel": "Signature 09",
        "title": "Film Strip Quote",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Righteous';color:#f5f5f5;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#ffcc33\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#aaaaaa;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Film Strip · 09</div></div>"
      },
      {
        "id": "pres-idea-18-film-strip-s10",
        "layoutLabel": "Signature 10",
        "title": "Film Strip Closing",
        "html": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:2%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:93.5%;width:100%;height:4.5%;background:repeating-linear-gradient(90deg,#eee 0 2.6cqw,transparent 2.6cqw 5.2cqw)\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffcc33\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Righteous';color:#ffcc33;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#f5f5f5;text-align:center\">Film Strip · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-19-subway-map",
    "code": "19",
    "name": "Subway Map",
    "fullLabel": "19. Subway Map",
    "bg": "#fafafa",
    "accent": "#0057b8",
    "fontFamily": "'Syne'",
    "slides": [
      {
        "id": "pres-idea-19-subway-map-s01",
        "layoutLabel": "Cover",
        "title": "Subway Map — Cover",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:62%;width:60%;height:2.5%;background:#e4002b\"></div><div style=\"left:55%;top:35%;width:2%;height:28%;background:#e4002b\"></div><div style=\"left:55%;top:35%;width:45%;height:2.5%;background:#e4002b\"></div><div style=\"left:15%;top:60.5%;width:3%;height:5.4%;border-radius:50%;background:#fff;border:.6cqw solid #222\"></div><div style=\"left:54.5%;top:60.5%;width:3%;height:5.4%;border-radius:50%;background:#fff;border:.6cqw solid #222\"></div><div style=\"left:80%;top:33.5%;width:3%;height:5.4%;border-radius:50%;background:#fff;border:.6cqw solid #222\"></div><div style=\"left:6%;top:12%;width:80%;font:7cqw/1.05 'Archivo Black';color:#222;\">Route to 2027</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Inter';color:#222;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s02",
        "layoutLabel": "Layout 2",
        "title": "Subway Map — Content",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:14%;top:10%;width:1.4%;height:80%;background:#0057b8\"></div><div style=\"left:12.6%;top:12%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:13%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Context</div><div style=\"left:12.6%;top:34%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:35%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Opportunity</div><div style=\"left:12.6%;top:56%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:57%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Plan</div><div style=\"left:12.6%;top:78%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:79%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s03",
        "layoutLabel": "Signature 03",
        "title": "Subway Map Overview",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Syne';color:#141414\">Subway Map · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #0057b8;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Syne';color:#0057b8\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Syne';color:#141414\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #e4002b;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Syne';color:#0057b8\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Syne';color:#141414\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #0057b8;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Syne';color:#0057b8\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Syne';color:#141414\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #e4002b;background:#ffffffcc;border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Syne';color:#0057b8\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Syne';color:#141414\">Action</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s04",
        "layoutLabel": "Signature 04",
        "title": "Subway Map Focus",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#0057b8;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Syne';color:#fff\">Subway Map<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#141414\">Built directly inside the Subway Map design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s05",
        "layoutLabel": "Signature 05",
        "title": "Subway Map Metrics",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #0057b8;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Syne';color:#0057b8;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#141414;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #0057b8;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Syne';color:#0057b8;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#141414;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #0057b8;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Syne';color:#0057b8;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#141414;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s06",
        "layoutLabel": "Signature 06",
        "title": "Subway Map Story",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Syne';color:#141414\">Central Route</div><div style=\"left:8%;top:50%;width:84%;height:1.8%;background:#0057b8\"></div><div style=\"left:24%;top:50%;width:52%;height:1.8%;background:#e4002b\"></div><div style=\"left:12%;top:46%;width:3.8cqw;height:3.8cqw;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:7%;top:60%;width:14%;font:1.4cqw/1 'Syne';color:#141414;text-align:center\">Start</div><div style=\"left:34%;top:46%;width:3.8cqw;height:3.8cqw;border-radius:50%;background:#fff;border:.7cqw solid #e4002b\"></div><div style=\"left:29%;top:60%;width:14%;font:1.4cqw/1 'Syne';color:#141414;text-align:center\">Build</div><div style=\"left:58%;top:46%;width:3.8cqw;height:3.8cqw;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:53%;top:60%;width:14%;font:1.4cqw/1 'Syne';color:#141414;text-align:center\">Test</div><div style=\"left:82%;top:46%;width:3.8cqw;height:3.8cqw;border-radius:50%;background:#fff;border:.7cqw solid #e4002b\"></div><div style=\"left:77%;top:60%;width:14%;font:1.4cqw/1 'Syne';color:#141414;text-align:center\">Live</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s07",
        "layoutLabel": "Signature 07",
        "title": "Subway Map Timeline",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Syne';color:#141414\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #0057b8;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Syne';color:#0057b8\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#141414\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #e4002b;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Syne';color:#0057b8\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#141414\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #0057b8;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Syne';color:#0057b8\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#141414\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #e4002b;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Syne';color:#0057b8\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#141414\">Grow</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s08",
        "layoutLabel": "Signature 08",
        "title": "Subway Map Matrix",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Syne';color:#141414\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #555\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Syne';color:#555\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#555\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#0057b8\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Syne';color:#fff\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#fff\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s09",
        "layoutLabel": "Signature 09",
        "title": "Subway Map Quote",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Syne';color:#141414;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#0057b8\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#555;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Subway Map · 09</div></div>"
      },
      {
        "id": "pres-idea-19-subway-map-s10",
        "layoutLabel": "Signature 10",
        "title": "Subway Map Closing",
        "html": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0057b8\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Syne';color:#0057b8;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#141414;text-align:center\">Subway Map · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-20-polaroid-desk",
    "code": "20",
    "name": "Polaroid Desk",
    "fullLabel": "20. Polaroid Desk",
    "bg": "#7b5a43",
    "accent": "#fb8500",
    "fontFamily": "'Caveat'",
    "slides": [
      {
        "id": "pres-idea-20-polaroid-desk-s01",
        "layoutLabel": "Cover",
        "title": "Polaroid Desk — Cover",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:12%;top:8%;width:36%;height:74%;background:#fff;transform:rotate(-7deg)\"></div><div style=\"left:15%;top:13%;width:30%;height:52%;background:linear-gradient(#8ecae6,#fb8500)\"></div><div style=\"left:15%;top:69%;width:30%;font:3.4cqw/1.05 'Caveat';color:#222;\">summer plans</div><div style=\"left:54%;top:34%;width:42%;font:6.5cqw/1.05 'Caveat';color:#fff;\">Our story so far</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Caveat';color:#fff;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s02",
        "layoutLabel": "Layout 2",
        "title": "Polaroid Desk — Content",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:8%;top:6%;width:38%;height:40%;background:#fff;transform:rotate(3deg)\"></div><div style=\"left:10%;top:10%;width:34%;height:24%;background:#8ecae6\"></div><div style=\"left:8%;top:37%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Context</div><div style=\"left:54%;top:6%;width:38%;height:40%;background:#fff;transform:rotate(-4deg)\"></div><div style=\"left:56%;top:10%;width:34%;height:24%;background:#ffb703\"></div><div style=\"left:54%;top:37%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Opportunity</div><div style=\"left:8%;top:52%;width:38%;height:40%;background:#fff;transform:rotate(-2deg)\"></div><div style=\"left:10%;top:56%;width:34%;height:24%;background:#90be6d\"></div><div style=\"left:8%;top:83%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Plan</div><div style=\"left:54%;top:52%;width:38%;height:40%;background:#fff;transform:rotate(5deg)\"></div><div style=\"left:56%;top:56%;width:34%;height:24%;background:#f4a5ae\"></div><div style=\"left:54%;top:83%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s03",
        "layoutLabel": "Signature 03",
        "title": "Polaroid Desk Overview",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Caveat';color:#ffffff\">Polaroid Desk · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #fb8500;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Caveat';color:#fb8500\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Caveat';color:#ffffff\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #fff;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Caveat';color:#fb8500\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Caveat';color:#ffffff\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #fb8500;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Caveat';color:#fb8500\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Caveat';color:#ffffff\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #fff;background:rgba(255,255,255,0.06);border-radius:0.6cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Caveat';color:#fb8500\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Caveat';color:#ffffff\">Action</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s04",
        "layoutLabel": "Signature 04",
        "title": "Polaroid Desk Focus",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#fb8500;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Caveat';color:#111\">Polaroid Desk<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#ffffff\">Built directly inside the Polaroid Desk design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s05",
        "layoutLabel": "Signature 05",
        "title": "Polaroid Desk Metrics",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:1cqw solid #fff;background:#fff;box-shadow:0 1cqw 2cqw #0004;transform:rotate(-2deg)\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Caveat';color:#222;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#444;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:1cqw solid #fff;background:#fff;box-shadow:0 1cqw 2cqw #0004;transform:rotate(2deg)\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Caveat';color:#222;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#444;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:1cqw solid #fff;background:#fff;box-shadow:0 1cqw 2cqw #0004;transform:rotate(-2deg)\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Caveat';color:#222;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#444;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s06",
        "layoutLabel": "Signature 06",
        "title": "Polaroid Desk Story",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Caveat';color:#ffffff\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#ffffff\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#f2e5d7\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s07",
        "layoutLabel": "Signature 07",
        "title": "Polaroid Desk Timeline",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Caveat';color:#ffffff\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #fb8500;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Caveat';color:#fb8500\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#ffffff\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #fff;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Caveat';color:#fb8500\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#ffffff\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #fb8500;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Caveat';color:#fb8500\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#ffffff\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #fff;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Caveat';color:#fb8500\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#ffffff\">Grow</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s08",
        "layoutLabel": "Signature 08",
        "title": "Polaroid Desk Matrix",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Caveat';color:#ffffff\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #f2e5d7\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Caveat';color:#f2e5d7\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#f2e5d7\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#fb8500\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Caveat';color:#111\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#111\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s09",
        "layoutLabel": "Signature 09",
        "title": "Polaroid Desk Quote",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Caveat';color:#ffffff;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#fb8500\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#f2e5d7;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Polaroid Desk · 09</div></div>"
      },
      {
        "id": "pres-idea-20-polaroid-desk-s10",
        "layoutLabel": "Signature 10",
        "title": "Polaroid Desk Closing",
        "html": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#fb8500\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Caveat';color:#fb8500;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#ffffff;text-align:center\">Polaroid Desk · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-21-sticker-pop",
    "code": "21",
    "name": "Sticker Pop",
    "fullLabel": "21. Sticker Pop",
    "bg": "#ff7ab6",
    "accent": "#ffe14d",
    "fontFamily": "'Righteous'",
    "slides": [
      {
        "id": "pres-idea-21-sticker-pop-s01",
        "layoutLabel": "Cover",
        "title": "Sticker Pop — Cover",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:6%;top:8%;width:24%;height:42%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:70%;top:48%;width:24%;height:42%;background:#4dd6ff;transform:rotate(20deg)\"></div><div style=\"left:0%;top:32%;width:100%;font:11cqw/1.05 'Righteous';color:#fff;text-align:center;text-shadow:.8cqw .8cqw 0 #111\">HELLO<br>FUTURE</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Righteous';color:#111;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s02",
        "layoutLabel": "Layout 2",
        "title": "Sticker Pop — Content",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:8%;top:12%;width:20%;height:35%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:8%;top:27%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Context</div><div style=\"left:30%;top:46%;width:20%;height:35%;border-radius:50%;background:#4dd6ff\"></div><div style=\"left:30%;top:61%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Opportunity</div><div style=\"left:52%;top:12%;width:20%;height:35%;border-radius:50%;background:#b6ff6e\"></div><div style=\"left:52%;top:27%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Plan</div><div style=\"left:74%;top:46%;width:20%;height:35%;border-radius:50%;background:#fff\"></div><div style=\"left:74%;top:61%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s03",
        "layoutLabel": "Signature 03",
        "title": "Sticker Pop Overview",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Righteous';color:#111111\">Sticker Pop · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #ffe14d;background:#ffffffcc;border-radius:2.4cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Righteous';color:#ffe14d\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Righteous';color:#111111\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #4dd6ff;background:#ffffffcc;border-radius:2.4cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Righteous';color:#ffe14d\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Righteous';color:#111111\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #ffe14d;background:#ffffffcc;border-radius:2.4cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Righteous';color:#ffe14d\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Righteous';color:#111111\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #4dd6ff;background:#ffffffcc;border-radius:2.4cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Righteous';color:#ffe14d\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Righteous';color:#111111\">Action</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s04",
        "layoutLabel": "Signature 04",
        "title": "Sticker Pop Focus",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#ffe14d;\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Righteous';color:#111\">Sticker Pop<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Outfit';color:#111111\">Built directly inside the Sticker Pop design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s05",
        "layoutLabel": "Signature 05",
        "title": "Sticker Pop Metrics",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #ffe14d;background:rgba(128,128,128,0.08);transform:rotate(-2deg)\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Righteous';color:#ffe14d;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Outfit';color:#111111;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #ffe14d;background:rgba(128,128,128,0.08);transform:rotate(2deg)\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Righteous';color:#ffe14d;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Outfit';color:#111111;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #ffe14d;background:rgba(128,128,128,0.08);transform:rotate(-2deg)\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Righteous';color:#ffe14d;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Outfit';color:#111111;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s06",
        "layoutLabel": "Signature 06",
        "title": "Sticker Pop Story",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Righteous';color:#111111\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Outfit';color:#111111\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Outfit';color:#222\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s07",
        "layoutLabel": "Signature 07",
        "title": "Sticker Pop Timeline",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Righteous';color:#111111\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #ffe14d;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Righteous';color:#ffe14d\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#111111\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #4dd6ff;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Righteous';color:#ffe14d\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#111111\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #ffe14d;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Righteous';color:#ffe14d\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#111111\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #4dd6ff;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Righteous';color:#ffe14d\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Outfit';color:#111111\">Grow</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s08",
        "layoutLabel": "Signature 08",
        "title": "Sticker Pop Matrix",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Righteous';color:#111111\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #222\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Righteous';color:#222\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Outfit';color:#222\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#ffe14d\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Righteous';color:#111\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Outfit';color:#111\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s09",
        "layoutLabel": "Signature 09",
        "title": "Sticker Pop Quote",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Righteous';color:#111111;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#ffe14d\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Outfit';color:#222;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Sticker Pop · 09</div></div>"
      },
      {
        "id": "pres-idea-21-sticker-pop-s10",
        "layoutLabel": "Signature 10",
        "title": "Sticker Pop Closing",
        "html": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:85%;top:5%;width:10%;height:18%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffe14d\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Righteous';color:#ffe14d;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Outfit';color:#111111;text-align:center\">Sticker Pop · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-22-zen-waves",
    "code": "22",
    "name": "Zen Waves",
    "fullLabel": "22. Zen Waves",
    "bg": "#10293f",
    "accent": "#7fb4c8",
    "fontFamily": "'Shippori Mincho'",
    "slides": [
      {
        "id": "pres-idea-22-zen-waves-s01",
        "layoutLabel": "Cover",
        "title": "Zen Waves — Cover",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:55%;width:100%;height:45%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c8 2.2cqw 2.5cqw,transparent 2.7cqw 4cqw,#7fb4c8 4.2cqw 4.5cqw,transparent 4.7cqw);background-size:12cqw 6cqw\"></div><div style=\"left:0%;top:20%;width:100%;font:8cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Still Water</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Shippori Mincho';color:#dfe8ee;\">25 December 2026</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s02",
        "layoutLabel": "Layout 2",
        "title": "Zen Waves — Content",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:8%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:8%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Context</div><div style=\"left:30%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:30%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Opportunity</div><div style=\"left:52%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:52%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Plan</div><div style=\"left:74%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:74%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Next steps</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s03",
        "layoutLabel": "Signature 03",
        "title": "Zen Waves Overview",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:7%;top:10%;width:70%;font:3.8cqw/1.08 'Shippori Mincho';color:#f4efe2\">Zen Waves · Agenda</div><div style=\"left:7%;top:30%;width:40%;height:22%;border:.25cqw solid #7fb4c8;background:rgba(255,255,255,0.06);border-radius:2.4cqw\"></div><div style=\"left:10%;top:35%;width:12%;font:3.2cqw/1 'Shippori Mincho';color:#7fb4c8\">01</div><div style=\"left:22%;top:36.5%;width:22%;font:2.2cqw/1 'Shippori Mincho';color:#f4efe2\">Context</div><div style=\"left:51%;top:30%;width:40%;height:22%;border:.25cqw solid #f4efe2;background:rgba(255,255,255,0.06);border-radius:2.4cqw\"></div><div style=\"left:54%;top:35%;width:12%;font:3.2cqw/1 'Shippori Mincho';color:#7fb4c8\">02</div><div style=\"left:66%;top:36.5%;width:22%;font:2.2cqw/1 'Shippori Mincho';color:#f4efe2\">Idea</div><div style=\"left:7%;top:58%;width:40%;height:22%;border:.25cqw solid #7fb4c8;background:rgba(255,255,255,0.06);border-radius:2.4cqw\"></div><div style=\"left:10%;top:63%;width:12%;font:3.2cqw/1 'Shippori Mincho';color:#7fb4c8\">03</div><div style=\"left:22%;top:64.5%;width:22%;font:2.2cqw/1 'Shippori Mincho';color:#f4efe2\">Proof</div><div style=\"left:51%;top:58%;width:40%;height:22%;border:.25cqw solid #f4efe2;background:rgba(255,255,255,0.06);border-radius:2.4cqw\"></div><div style=\"left:54%;top:63%;width:12%;font:3.2cqw/1 'Shippori Mincho';color:#7fb4c8\">04</div><div style=\"left:66%;top:64.5%;width:22%;font:2.2cqw/1 'Shippori Mincho';color:#f4efe2\">Action</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s04",
        "layoutLabel": "Signature 04",
        "title": "Zen Waves Focus",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:0%;top:0%;width:44%;height:100%;background:#7fb4c8;border-radius:0 50% 50% 0\"></div><div style=\"left:6%;top:30%;width:32%;font:4.2cqw/1.08 'Shippori Mincho';color:#10293f\">Zen Waves<br>in practice</div><div style=\"left:52%;top:32%;width:40%;font:1.7cqw/1.68 'Inter';color:#f4efe2\">Built directly inside the Zen Waves design language so every slide looks cohesive, distinctive and ready to present.</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s05",
        "layoutLabel": "Signature 05",
        "title": "Zen Waves Metrics",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:8%;top:28%;width:24%;height:50%;border:.3cqw solid #7fb4c8;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:8%;top:40%;width:24%;font:4.8cqw/1 'Shippori Mincho';color:#7fb4c8;text-align:center\">96%</div><div style=\"left:8%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#f4efe2;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Alignment</div><div style=\"left:38%;top:20%;width:24%;height:50%;border:.3cqw solid #7fb4c8;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:38%;top:32%;width:24%;font:4.8cqw/1 'Shippori Mincho';color:#7fb4c8;text-align:center\">3.1×</div><div style=\"left:38%;top:52%;width:24%;font:1.4cqw/1 'Inter';color:#f4efe2;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Output</div><div style=\"left:68%;top:28%;width:24%;height:50%;border:.3cqw solid #7fb4c8;background:rgba(128,128,128,0.08);transform:none\"></div><div style=\"left:68%;top:40%;width:24%;font:4.8cqw/1 'Shippori Mincho';color:#7fb4c8;text-align:center\">10</div><div style=\"left:68%;top:60%;width:24%;font:1.4cqw/1 'Inter';color:#f4efe2;text-align:center;text-transform:uppercase;letter-spacing:.16em\">Unique Slides</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s06",
        "layoutLabel": "Signature 06",
        "title": "Zen Waves Story",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:7%;top:11%;width:84%;font:3.4cqw/1 'Shippori Mincho';color:#f4efe2\">Deep Dive · 06</div><div style=\"left:7%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#f4efe2\">• Distinctive visual grammar<br>• Editable on canvas<br>• Instant .PPTX export</div><div style=\"left:52%;top:30%;width:40%;font:1.8cqw/1.65 'Inter';color:#b8d2dc\">• Zero repeated templates<br>• Consistent typography<br>• Ready for live screens</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s07",
        "layoutLabel": "Signature 07",
        "title": "Zen Waves Timeline",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:7%;top:10%;width:70%;font:3.2cqw/1 'Shippori Mincho';color:#f4efe2\">Milestones · 07</div><div style=\"left:7%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #7fb4c8;background:rgba(128,128,128,0.08)\"></div><div style=\"left:9%;top:40%;width:15%;font:1.6cqw/1 'Shippori Mincho';color:#7fb4c8\">PHASE 1</div><div style=\"left:9%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f4efe2\">Research</div><div style=\"left:29.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f4efe2;background:rgba(128,128,128,0.08)\"></div><div style=\"left:31.5%;top:48%;width:15%;font:1.6cqw/1 'Shippori Mincho';color:#7fb4c8\">PHASE 2</div><div style=\"left:31.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f4efe2\">Design</div><div style=\"left:52%;top:34%;width:19.5%;height:40%;border-top:.7cqw solid #7fb4c8;background:rgba(128,128,128,0.08)\"></div><div style=\"left:54%;top:40%;width:15%;font:1.6cqw/1 'Shippori Mincho';color:#7fb4c8\">PHASE 3</div><div style=\"left:54%;top:52%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f4efe2\">Launch</div><div style=\"left:74.5%;top:42%;width:19.5%;height:40%;border-top:.7cqw solid #f4efe2;background:rgba(128,128,128,0.08)\"></div><div style=\"left:76.5%;top:48%;width:15%;font:1.6cqw/1 'Shippori Mincho';color:#7fb4c8\">PHASE 4</div><div style=\"left:76.5%;top:60%;width:15.5%;font:1.3cqw/1.4 'Inter';color:#f4efe2\">Grow</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s08",
        "layoutLabel": "Signature 08",
        "title": "Zen Waves Matrix",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:7%;top:10%;width:80%;font:3.2cqw/1 'Shippori Mincho';color:#f4efe2\">Old vs New · 08</div><div style=\"left:7%;top:28%;width:40%;height:54%;border:.25cqw dashed #b8d2dc\"></div><div style=\"left:11%;top:36%;width:32%;font:2.2cqw/1 'Shippori Mincho';color:#b8d2dc\">BEFORE</div><div style=\"left:11%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#b8d2dc\">Cluttered layouts<br>Repeated styling<br>Manual reformatting</div><div style=\"left:53%;top:28%;width:40%;height:54%;background:#7fb4c8\"></div><div style=\"left:57%;top:36%;width:32%;font:2.2cqw/1 'Shippori Mincho';color:#10293f\">NOW</div><div style=\"left:57%;top:48%;width:32%;font:1.6cqw/1.8 'Inter';color:#10293f\">Unique visual identity<br>10 bespoke slides<br>One-click export</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s09",
        "layoutLabel": "Signature 09",
        "title": "Zen Waves Quote",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Shippori Mincho';color:#f4efe2;text-align:center\">“Great presentations speak with one unmistakable voice.”</div><div style=\"left:42%;top:64%;width:16%;height:.5%;background:#7fb4c8\"></div><div style=\"left:20%;top:70%;width:60%;font:1.3cqw/1 'Inter';color:#b8d2dc;text-align:center;letter-spacing:.22em;text-transform:uppercase\">Zen Waves · 09</div></div>"
      },
      {
        "id": "pres-idea-22-zen-waves-s10",
        "layoutLabel": "Signature 10",
        "title": "Zen Waves Closing",
        "html": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:72%;width:100%;height:28%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c855 2.2cqw 2.4cqw,transparent 2.6cqw 4.2cqw,#7fb4c855 4.4cqw 4.6cqw,transparent 4.8cqw);background-size:14cqw 10cqw\"></div><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7fb4c8\"></div><div style=\"left:0%;top:34%;width:100%;font:6.2cqw/1 'Shippori Mincho';color:#7fb4c8;text-align:center\">Thank you.</div><div style=\"left:0%;top:58%;width:100%;font:1.6cqw/1.5 'Inter';color:#f4efe2;text-align:center\">Zen Waves · Questions &amp; Next Steps</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-23-desert-terracotta",
    "code": "23",
    "name": "Desert Terracotta",
    "fullLabel": "23. Desert Terracotta",
    "bg": "#f4e5d3",
    "accent": "#b84a2c",
    "fontFamily": "'Lora'",
    "slides": [
      {
        "id": "pres-idea-23-desert-terracotta-s01",
        "layoutLabel": "Cover",
        "title": "Desert Terracotta — Cover",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:58%;top:0%;width:42%;height:100%;background:#b84a2c\"></div><div style=\"left:48%;top:22%;width:24%;height:56%;border-radius:16cqw 16cqw 0 0;background:#d99259\"></div><div style=\"left:7%;top:12%;width:42%;font:1.3cqw/1 'DM Sans';font-weight:700;letter-spacing:.26em;color:#b84a2c;text-transform:uppercase\">EARTH COLLECTION · 2027</div><div style=\"left:7%;top:28%;width:42%;font:6.4cqw/1.02 'Lora';font-weight:700;color:#2a1812\">Warm<br>Modern<br>Stories.</div><div style=\"left:7%;top:78%;width:42%;font:1.6cqw/1.4 'DM Sans';color:#704d3e\">Architecture, hospitality &amp; brand decks.</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s02",
        "layoutLabel": "Layout 2",
        "title": "Desert Terracotta — Overview",
        "html": "<div class=\"s\" style=\"background:#2a1812\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#d99259\"></div><div style=\"left:7%;top:12%;width:40%;font:1.25cqw/1 'DM Sans';letter-spacing:.26em;color:#d99259;text-transform:uppercase\">CHAPTER 01</div><div style=\"left:7%;top:22%;width:38%;font:4.2cqw/1.1 'Lora';color:#f4e5d3\">Grounded in craft &amp; warm light.</div><div style=\"left:52%;top:24%;width:40%;height:16%;border-bottom:1px solid #d9925966\"></div><div style=\"left:52%;top:27%;width:10%;font:3.2cqw/1 'Lora';color:#d99259\">01</div><div style=\"left:64%;top:29%;width:28%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#f4e5d3\">Origin</div><div style=\"left:52%;top:45%;width:40%;height:16%;border-bottom:1px solid #d9925966\"></div><div style=\"left:52%;top:48%;width:10%;font:3.2cqw/1 'Lora';color:#d99259\">02</div><div style=\"left:64%;top:50%;width:28%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#f4e5d3\">Material</div><div style=\"left:52%;top:66%;width:40%;height:16%;border-bottom:1px solid #d9925966\"></div><div style=\"left:52%;top:69%;width:10%;font:3.2cqw/1 'Lora';color:#d99259\">03</div><div style=\"left:64%;top:71%;width:28%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#f4e5d3\">Horizon</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#b84a2c\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Lora';color:#2a1812\">Desert Terracotta · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #b84a2c55\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Lora';color:#b84a2c\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#2a1812\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #b84a2c55\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Lora';color:#b84a2c\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#2a1812\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #b84a2c55\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Lora';color:#b84a2c\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#2a1812\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #b84a2c55\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Lora';color:#b84a2c\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#2a1812\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Lora';color:#2a1812\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #b84a2c;border-radius:10cqw 10cqw 0 0\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Lora';color:#b84a2c\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Lora';color:#2a1812\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'DM Sans';color:#704d3e\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#b84a2c;border-top:.7cqw solid #b84a2c;border-radius:10cqw 10cqw 0 0\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Lora';color:#fff8f1\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Lora';color:#fff8f1\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'DM Sans';color:#fff8f1\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #b84a2c;border-radius:10cqw 10cqw 0 0\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Lora';color:#b84a2c\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Lora';color:#2a1812\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'DM Sans';color:#704d3e\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#b84a2c\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'DM Sans';font-weight:700;letter-spacing:.26em;color:#fff8f1;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Lora';color:#fff8f1\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'DM Sans';color:#fff8f1\">Faster concept-to-publish turnaround powered by Desert Terracotta.</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#b84a2c\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Lora';color:#2a1812\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'DM Sans';color:#704d3e\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Lora';color:#fff8f1\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Lora';color:#2a1812\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#b84a2c\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84a2c;border:.4cqw solid #f4e5d3\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Lora';color:#b84a2c;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#2a1812;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84a2c;border:.4cqw solid #f4e5d3\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Lora';color:#b84a2c;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#2a1812;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84a2c;border:.4cqw solid #f4e5d3\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Lora';color:#b84a2c;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#2a1812;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84a2c;border:.4cqw solid #f4e5d3\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Lora';color:#b84a2c;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#2a1812;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #704d3e\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Lora';color:#704d3e\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'DM Sans';color:#704d3e\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#b84a2c\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Lora';color:#fff8f1\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'DM Sans';color:#fff8f1\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Lora';color:#2a1812;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#b84a2c\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'DM Sans';letter-spacing:.26em;color:#704d3e;text-align:center;text-transform:uppercase\">Desert Terracotta · 09</div></div>"
      },
      {
        "id": "pres-idea-23-desert-terracotta-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#f4e5d3\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#b84a2c\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Lora';color:#2a1812\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'DM Sans';color:#704d3e\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'DM Sans';font-weight:700;color:#fff8f1\">Desert Terracotta · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-24-midnight-emerald",
    "code": "24",
    "name": "Midnight Emerald",
    "fullLabel": "24. Midnight Emerald",
    "bg": "#071c17",
    "accent": "#e6c87d",
    "fontFamily": "'Cardo'",
    "slides": [
      {
        "id": "pres-idea-24-midnight-emerald-s01",
        "layoutLabel": "Cover",
        "title": "Midnight Emerald — Cover",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:5%;top:7%;width:90%;height:86%;border:1px solid #e6c87d66\"></div><div style=\"left:6.5%;top:9.5%;width:87%;height:81%;border:1px solid #e6c87d2e\"></div><div style=\"left:0%;top:24%;width:100%;font:1.25cqw/1 'Inter';letter-spacing:.34em;color:#e6c87d;text-align:center;text-transform:uppercase\">PRIVATE BRIEFING</div><div style=\"left:12%;top:34%;width:76%;font:7.4cqw/1.02 'Cardo';color:#f2ece0;text-align:center\">Enduring<br>Value.</div><div style=\"left:43%;top:69%;width:14%;height:.3%;background:#e6c87d\"></div><div style=\"left:0%;top:75%;width:100%;font:1.35cqw/1 'Inter';letter-spacing:.22em;color:#9bb8ad;text-align:center\">2027 ANNUAL OUTLOOK</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s02",
        "layoutLabel": "Layout 2",
        "title": "Midnight Emerald — Overview",
        "html": "<div class=\"s\" style=\"background:#0b2620\"><div style=\"left:8%;top:12%;width:84%;font:1.2cqw/1 'Inter';letter-spacing:.28em;color:#e6c87d;text-transform:uppercase\">EXECUTIVE SUMMARY · 02</div><div style=\"left:8%;top:18%;width:84%;height:.18%;background:#e6c87d55\"></div><div style=\"left:8%;top:28%;width:40%;font:3.8cqw/1.15 'Cardo';color:#f2ece0\">Measured growth built on disciplined capital.</div><div style=\"left:54%;top:30%;width:38%;font:1.6cqw/1.75 'Inter';color:#c5dbd2\">Strategic reserves, recurring partnerships and resilient operating margins anchor our five-year horizon.</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e6c87d\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Cardo';color:#f2ece0\">Midnight Emerald · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #e6c87d55\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Cardo';color:#e6c87d\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#f2ece0\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #e6c87d55\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Cardo';color:#e6c87d\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#f2ece0\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #e6c87d55\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Cardo';color:#e6c87d\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#f2ece0\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #e6c87d55\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Cardo';color:#e6c87d\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#f2ece0\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Cardo';color:#f2ece0\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #e6c87d;border-radius:0.5cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Cardo';color:#e6c87d\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Cardo';color:#f2ece0\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#9bb8ad\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#e6c87d;border-top:.7cqw solid #e6c87d;border-radius:0.5cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Cardo';color:#071c17\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Cardo';color:#071c17\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#071c17\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #e6c87d;border-radius:0.5cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Cardo';color:#e6c87d\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Cardo';color:#f2ece0\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#9bb8ad\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#e6c87d\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Inter';font-weight:700;letter-spacing:.26em;color:#071c17;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Cardo';color:#071c17\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Inter';color:#071c17\">Faster concept-to-publish turnaround powered by Midnight Emerald.</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#e6c87d\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Cardo';color:#f2ece0\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Inter';color:#9bb8ad\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Cardo';color:#071c17\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Cardo';color:#f2ece0\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#e6c87d\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e6c87d;border:.4cqw solid #071c17\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Cardo';color:#e6c87d;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#f2ece0;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e6c87d;border:.4cqw solid #071c17\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Cardo';color:#e6c87d;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#f2ece0;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e6c87d;border:.4cqw solid #071c17\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Cardo';color:#e6c87d;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#f2ece0;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e6c87d;border:.4cqw solid #071c17\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Cardo';color:#e6c87d;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#f2ece0;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #9bb8ad\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Cardo';color:#9bb8ad\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#9bb8ad\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#e6c87d\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Cardo';color:#071c17\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#071c17\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Cardo';color:#f2ece0;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#e6c87d\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Inter';letter-spacing:.26em;color:#9bb8ad;text-align:center;text-transform:uppercase\">Midnight Emerald · 09</div></div>"
      },
      {
        "id": "pres-idea-24-midnight-emerald-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#071c17\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#e6c87d\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Cardo';color:#f2ece0\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Inter';color:#9bb8ad\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Inter';font-weight:700;color:#071c17\">Midnight Emerald · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-25-carbon-racing",
    "code": "25",
    "name": "Carbon Racing",
    "fullLabel": "25. Carbon Racing",
    "bg": "#0d0e11",
    "accent": "#e11d2f",
    "fontFamily": "'Anton'",
    "slides": [
      {
        "id": "pres-idea-25-carbon-racing-s01",
        "layoutLabel": "Cover",
        "title": "Carbon Racing — Cover",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:repeating-linear-gradient(-45deg,transparent 0 28px,rgba(255,255,255,0.03) 28px 30px)\"></div><div style=\"left:72%;top:0%;width:16%;height:100%;background:#e11d2f;transform:skewX(-12deg)\"></div><div style=\"left:7%;top:14%;width:60%;font:1.4cqw/1 'Space Mono';color:#e11d2f;letter-spacing:.2em\">SECTOR 01 // TELEMETRY</div><div style=\"left:7%;top:26%;width:64%;font:8.6cqw/.92 'Anton';color:#f5f5f5;text-transform:uppercase\">BUILT<br>FOR<br>SPEED.</div><div style=\"left:7%;top:80%;width:58%;font:1.5cqw/1 'Space Mono';color:#9a9ea8\">LAP 01 · FULL THROTTLE LAUNCH DECK</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s02",
        "layoutLabel": "Layout 2",
        "title": "Carbon Racing — Overview",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:0%;top:0%;width:100%;height:2%;background:#e11d2f\"></div><div style=\"left:7%;top:10%;width:60%;font:3.4cqw/1 'Anton';color:#fff;text-transform:uppercase\">PERFORMANCE BENCHMARKS</div><div style=\"left:7%;top:32%;width:26%;height:44%;border-left:.7cqw solid #e11d2f;background:#16181e\"></div><div style=\"left:10%;top:43%;width:22%;font:4.2cqw/1 'Anton';color:#fff\">0.8s</div><div style=\"left:10%;top:62%;width:22%;font:1.3cqw/1 'Space Mono';color:#e11d2f\">RESPONSE</div><div style=\"left:37%;top:32%;width:26%;height:44%;border-left:.7cqw solid #fff;background:#16181e\"></div><div style=\"left:40%;top:43%;width:22%;font:4.2cqw/1 'Anton';color:#fff\">120 FPS</div><div style=\"left:40%;top:62%;width:22%;font:1.3cqw/1 'Space Mono';color:#e11d2f\">FRAME PACE</div><div style=\"left:67%;top:32%;width:26%;height:44%;border-left:.7cqw solid #e11d2f;background:#16181e\"></div><div style=\"left:70%;top:43%;width:22%;font:4.2cqw/1 'Anton';color:#fff\">99.9%</div><div style=\"left:70%;top:62%;width:22%;font:1.3cqw/1 'Space Mono';color:#e11d2f\">PRECISION</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#e11d2f\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Anton';color:#f5f5f5\">Carbon Racing · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #e11d2f55\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Anton';color:#e11d2f\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#f5f5f5\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #e11d2f55\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Anton';color:#e11d2f\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#f5f5f5\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #e11d2f55\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Anton';color:#e11d2f\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#f5f5f5\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #e11d2f55\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Anton';color:#e11d2f\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#f5f5f5\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Anton';color:#f5f5f5\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #e11d2f;border-radius:0.5cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Anton';color:#e11d2f\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Anton';color:#f5f5f5\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Space Mono';color:#9a9ea8\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#e11d2f;border-top:.7cqw solid #e11d2f;border-radius:0.5cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Anton';color:#ffffff\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Anton';color:#ffffff\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Space Mono';color:#ffffff\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #e11d2f;border-radius:0.5cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Anton';color:#e11d2f\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Anton';color:#f5f5f5\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Space Mono';color:#9a9ea8\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#e11d2f\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Space Mono';font-weight:700;letter-spacing:.26em;color:#ffffff;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Anton';color:#ffffff\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Space Mono';color:#ffffff\">Faster concept-to-publish turnaround powered by Carbon Racing.</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#e11d2f\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Anton';color:#f5f5f5\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Space Mono';color:#9a9ea8\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Anton';color:#ffffff\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Anton';color:#f5f5f5\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#e11d2f\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e11d2f;border:.4cqw solid #0d0e11\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Anton';color:#e11d2f;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#f5f5f5;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e11d2f;border:.4cqw solid #0d0e11\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Anton';color:#e11d2f;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#f5f5f5;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e11d2f;border:.4cqw solid #0d0e11\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Anton';color:#e11d2f;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#f5f5f5;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#e11d2f;border:.4cqw solid #0d0e11\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Anton';color:#e11d2f;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#f5f5f5;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #9a9ea8\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Anton';color:#9a9ea8\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Space Mono';color:#9a9ea8\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#e11d2f\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Anton';color:#ffffff\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Space Mono';color:#ffffff\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Anton';color:#f5f5f5;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#e11d2f\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Space Mono';letter-spacing:.26em;color:#9a9ea8;text-align:center;text-transform:uppercase\">Carbon Racing · 09</div></div>"
      },
      {
        "id": "pres-idea-25-carbon-racing-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#0d0e11\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#e11d2f\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Anton';color:#f5f5f5\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Space Mono';color:#9a9ea8\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Space Mono';font-weight:700;color:#ffffff\">Carbon Racing · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-26-lavender-lab",
    "code": "26",
    "name": "Soft Lavender Lab",
    "fullLabel": "26. Soft Lavender Lab",
    "bg": "#f0edfa",
    "accent": "#7c3aed",
    "fontFamily": "'Outfit'",
    "slides": [
      {
        "id": "pres-idea-26-lavender-lab-s01",
        "layoutLabel": "Cover",
        "title": "Soft Lavender Lab — Cover",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:56%;top:14%;width:36%;height:64%;border-radius:4cqw;background:linear-gradient(155deg,#7c3aed,#c084fc)\"></div><div style=\"left:62%;top:28%;width:24%;height:36%;border-radius:50%;background:rgba(255,255,255,0.22)\"></div><div style=\"left:7%;top:14%;width:44%;font:1.25cqw/1 'Inter';font-weight:700;letter-spacing:.22em;color:#7c3aed;text-transform:uppercase\">RESEARCH REPORT</div><div style=\"left:7%;top:27%;width:46%;font:5.8cqw/1.02 'Outfit';font-weight:700;color:#2e165c\">Ideas<br>shaped by<br>evidence.</div><div style=\"left:7%;top:74%;width:44%;font:1.55cqw/1.5 'Inter';color:#685591\">Product science, UX studies &amp; quarterly findings.</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s02",
        "layoutLabel": "Layout 2",
        "title": "Soft Lavender Lab — Overview",
        "html": "<div class=\"s\" style=\"background:#ffffff\"><div style=\"left:7%;top:10%;width:60%;font:3.2cqw/1 'Outfit';font-weight:700;color:#2e165c\">Study Highlights</div><div style=\"left:7%;top:28%;width:26%;height:50%;border-radius:2.4cqw;background:#f0edfa\"></div><div style=\"left:10%;top:46%;width:20%;font:2.4cqw/1 'Outfit';font-weight:700;color:#2e165c;text-align:center\">Hypothesis</div><div style=\"left:37%;top:28%;width:26%;height:50%;border-radius:2.4cqw;background:#e4dcff\"></div><div style=\"left:40%;top:46%;width:20%;font:2.4cqw/1 'Outfit';font-weight:700;color:#2e165c;text-align:center\">Experiment</div><div style=\"left:67%;top:28%;width:26%;height:50%;border-radius:2.4cqw;background:#7c3aed\"></div><div style=\"left:70%;top:46%;width:20%;font:2.4cqw/1 'Outfit';font-weight:700;color:#fff;text-align:center\">Validation</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#7c3aed\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Outfit';color:#2e165c\">Soft Lavender Lab · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #7c3aed55\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Outfit';color:#7c3aed\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#2e165c\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #7c3aed55\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Outfit';color:#7c3aed\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#2e165c\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #7c3aed55\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Outfit';color:#7c3aed\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#2e165c\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #7c3aed55\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Outfit';color:#7c3aed\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#2e165c\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Outfit';color:#2e165c\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #7c3aed;border-radius:2.4cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Outfit';color:#7c3aed\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Outfit';color:#2e165c\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#685591\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#7c3aed;border-top:.7cqw solid #7c3aed;border-radius:2.4cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Outfit';color:#ffffff\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Outfit';color:#ffffff\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#ffffff\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #7c3aed;border-radius:2.4cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Outfit';color:#7c3aed\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Outfit';color:#2e165c\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#685591\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#7c3aed\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Inter';font-weight:700;letter-spacing:.26em;color:#ffffff;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Outfit';color:#ffffff\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Inter';color:#ffffff\">Faster concept-to-publish turnaround powered by Soft Lavender Lab.</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#7c3aed\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Outfit';color:#2e165c\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Inter';color:#685591\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Outfit';color:#ffffff\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Outfit';color:#2e165c\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#7c3aed\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#7c3aed;border:.4cqw solid #f0edfa\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Outfit';color:#7c3aed;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#2e165c;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#7c3aed;border:.4cqw solid #f0edfa\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Outfit';color:#7c3aed;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#2e165c;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#7c3aed;border:.4cqw solid #f0edfa\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Outfit';color:#7c3aed;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#2e165c;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#7c3aed;border:.4cqw solid #f0edfa\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Outfit';color:#7c3aed;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#2e165c;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #685591\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Outfit';color:#685591\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#685591\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#7c3aed\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Outfit';color:#ffffff\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#ffffff\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Outfit';color:#2e165c;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#7c3aed\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Inter';letter-spacing:.26em;color:#685591;text-align:center;text-transform:uppercase\">Soft Lavender Lab · 09</div></div>"
      },
      {
        "id": "pres-idea-26-lavender-lab-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#f0edfa\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#7c3aed\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Outfit';color:#2e165c\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Inter';color:#685591\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Inter';font-weight:700;color:#ffffff\">Soft Lavender Lab · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-27-nordic-timber",
    "code": "27",
    "name": "Nordic Timber",
    "fullLabel": "27. Nordic Timber",
    "bg": "#f4f1ea",
    "accent": "#b87a42",
    "fontFamily": "'Shippori Mincho'",
    "slides": [
      {
        "id": "pres-idea-27-nordic-timber-s01",
        "layoutLabel": "Cover",
        "title": "Nordic Timber — Cover",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:0%;top:64%;width:100%;height:36%;background:#24362d\"></div><div style=\"left:72%;top:12%;width:20%;height:52%;background:#b87a42\"></div><div style=\"left:8%;top:18%;width:58%;font:1.2cqw/1 'DM Sans';font-weight:700;letter-spacing:.26em;color:#b87a42;text-transform:uppercase\">NORDIC STUDIO</div><div style=\"left:8%;top:28%;width:58%;font:5.2cqw/1.08 'Shippori Mincho';color:#24362d\">Simple lines.<br>Honest materials.</div><div style=\"left:8%;top:76%;width:60%;font:1.8cqw/1.4 'DM Sans';color:#f4f1ea\">Annual Design &amp; Architecture Review · 2027</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s02",
        "layoutLabel": "Layout 2",
        "title": "Nordic Timber — Overview",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:8%;top:16%;width:2.5%;height:68%;background:#b87a42\"></div><div style=\"left:15%;top:18%;width:72%;font:4cqw/1.15 'Shippori Mincho';color:#24362d\">Crafted for calm daily living.</div><div style=\"left:15%;top:44%;width:70%;font:1.65cqw/1.75 'DM Sans';color:#4b5a52\">Natural oak tones paired with deep pine create clarity without cold sterility. Built for architecture, sustainability and lifestyle brands.</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#b87a42\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Shippori Mincho';color:#24362d\">Nordic Timber · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #b87a4255\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Shippori Mincho';color:#b87a42\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#24362d\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #b87a4255\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Shippori Mincho';color:#b87a42\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#24362d\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #b87a4255\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Shippori Mincho';color:#b87a42\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#24362d\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #b87a4255\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Shippori Mincho';color:#b87a42\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'DM Sans';font-weight:600;color:#24362d\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Shippori Mincho';color:#24362d\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #b87a42;border-radius:0.5cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Shippori Mincho';color:#b87a42\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Shippori Mincho';color:#24362d\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'DM Sans';color:#5e6e65\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#b87a42;border-top:.7cqw solid #b87a42;border-radius:0.5cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Shippori Mincho';color:#f4f1ea\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Shippori Mincho';color:#f4f1ea\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'DM Sans';color:#f4f1ea\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #b87a42;border-radius:0.5cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Shippori Mincho';color:#b87a42\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Shippori Mincho';color:#24362d\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'DM Sans';color:#5e6e65\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#b87a42\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'DM Sans';font-weight:700;letter-spacing:.26em;color:#f4f1ea;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Shippori Mincho';color:#f4f1ea\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'DM Sans';color:#f4f1ea\">Faster concept-to-publish turnaround powered by Nordic Timber.</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#b87a42\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Shippori Mincho';color:#24362d\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'DM Sans';color:#5e6e65\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Shippori Mincho';color:#f4f1ea\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Shippori Mincho';color:#24362d\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#b87a42\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b87a42;border:.4cqw solid #f4f1ea\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Shippori Mincho';color:#b87a42;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#24362d;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b87a42;border:.4cqw solid #f4f1ea\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Shippori Mincho';color:#b87a42;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#24362d;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b87a42;border:.4cqw solid #f4f1ea\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Shippori Mincho';color:#b87a42;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#24362d;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b87a42;border:.4cqw solid #f4f1ea\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Shippori Mincho';color:#b87a42;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'DM Sans';font-weight:700;color:#24362d;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #5e6e65\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Shippori Mincho';color:#5e6e65\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'DM Sans';color:#5e6e65\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#b87a42\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Shippori Mincho';color:#f4f1ea\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'DM Sans';color:#f4f1ea\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Shippori Mincho';color:#24362d;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#b87a42\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'DM Sans';letter-spacing:.26em;color:#5e6e65;text-align:center;text-transform:uppercase\">Nordic Timber · 09</div></div>"
      },
      {
        "id": "pres-idea-27-nordic-timber-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#f4f1ea\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#b87a42\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Shippori Mincho';color:#24362d\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'DM Sans';color:#5e6e65\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'DM Sans';font-weight:700;color:#f4f1ea\">Nordic Timber · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-28-solar-keynote",
    "code": "28",
    "name": "Solar Keynote",
    "fullLabel": "28. Solar Keynote",
    "bg": "#08080a",
    "accent": "#ffbf00",
    "fontFamily": "'Archivo Black'",
    "slides": [
      {
        "id": "pres-idea-28-solar-keynote-s01",
        "layoutLabel": "Cover",
        "title": "Solar Keynote — Cover",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:58%;top:10%;width:36%;height:64%;border-radius:50%;background:radial-gradient(circle,#ffbf00,#ff8800 55%,transparent 72%)\"></div><div style=\"left:7%;top:14%;width:50%;font:1.3cqw/1 'Inter';font-weight:700;letter-spacing:.26em;color:#ffbf00;text-transform:uppercase\">KEYNOTE 2027</div><div style=\"left:7%;top:28%;width:62%;font:7.4cqw/.96 'Archivo Black';color:#fff\">One Big<br>Launch.</div><div style=\"left:7%;top:76%;width:52%;font:1.7cqw/1.4 'Inter';color:#a1a1aa\">Built for high-impact stage screens &amp; live streams.</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s02",
        "layoutLabel": "Layout 2",
        "title": "Solar Keynote — Overview",
        "html": "<div class=\"s\" style=\"background:#ffbf00\"><div style=\"left:7%;top:14%;width:86%;font:1.3cqw/1 'Inter';font-weight:800;letter-spacing:.26em;color:#08080a;text-transform:uppercase\">KEYNOTE MOMENT · 02</div><div style=\"left:7%;top:28%;width:84%;font:8cqw/.95 'Archivo Black';color:#08080a\">10× faster<br>from start<br>to stage.</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ffbf00\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Archivo Black';color:#ffffff\">Solar Keynote · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #ffbf0055\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Archivo Black';color:#ffbf00\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#ffffff\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #ffbf0055\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Archivo Black';color:#ffbf00\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#ffffff\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #ffbf0055\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Archivo Black';color:#ffbf00\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#ffffff\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #ffbf0055\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Archivo Black';color:#ffbf00\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#ffffff\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Archivo Black';color:#ffffff\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #ffbf00;border-radius:0.5cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Archivo Black';color:#ffbf00\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Archivo Black';color:#ffffff\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#a1a1aa\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#ffbf00;border-top:.7cqw solid #ffbf00;border-radius:0.5cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Archivo Black';color:#08080a\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Archivo Black';color:#08080a\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#08080a\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #ffbf00;border-radius:0.5cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Archivo Black';color:#ffbf00\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Archivo Black';color:#ffffff\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#a1a1aa\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#ffbf00\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Inter';font-weight:700;letter-spacing:.26em;color:#08080a;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Archivo Black';color:#08080a\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Inter';color:#08080a\">Faster concept-to-publish turnaround powered by Solar Keynote.</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#ffbf00\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Archivo Black';color:#ffffff\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Inter';color:#a1a1aa\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Archivo Black';color:#08080a\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Archivo Black';color:#ffffff\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#ffbf00\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ffbf00;border:.4cqw solid #08080a\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Archivo Black';color:#ffbf00;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#ffffff;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ffbf00;border:.4cqw solid #08080a\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Archivo Black';color:#ffbf00;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#ffffff;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ffbf00;border:.4cqw solid #08080a\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Archivo Black';color:#ffbf00;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#ffffff;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ffbf00;border:.4cqw solid #08080a\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Archivo Black';color:#ffbf00;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#ffffff;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #a1a1aa\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Archivo Black';color:#a1a1aa\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#a1a1aa\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#ffbf00\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Archivo Black';color:#08080a\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#08080a\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Archivo Black';color:#ffffff;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#ffbf00\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Inter';letter-spacing:.26em;color:#a1a1aa;text-align:center;text-transform:uppercase\">Solar Keynote · 09</div></div>"
      },
      {
        "id": "pres-idea-28-solar-keynote-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#08080a\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#ffbf00\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Archivo Black';color:#ffffff\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Inter';color:#a1a1aa\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Inter';font-weight:700;color:#08080a\">Solar Keynote · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-29-ocean-monograph",
    "code": "29",
    "name": "Ocean Monograph",
    "fullLabel": "29. Ocean Monograph",
    "bg": "#062038",
    "accent": "#6de0d2",
    "fontFamily": "'Italiana'",
    "slides": [
      {
        "id": "pres-idea-29-ocean-monograph-s01",
        "layoutLabel": "Cover",
        "title": "Ocean Monograph — Cover",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:0%;top:62%;width:100%;height:38%;background:radial-gradient(ellipse at 50% 0%,#165070,#062038 72%)\"></div><div style=\"left:0%;top:61.6%;width:100%;height:.45%;background:#6de0d2\"></div><div style=\"left:0%;top:22%;width:100%;font:1.3cqw/1 'Outfit';letter-spacing:.34em;color:#6de0d2;text-align:center;text-transform:uppercase\">COASTAL SERIES</div><div style=\"left:0%;top:32%;width:100%;font:8.6cqw/1 'Italiana';color:#eef7f8;text-align:center\">Blue Horizon</div><div style=\"left:0%;top:76%;width:100%;font:1.5cqw/1 'Outfit';color:#8eb9c9;text-align:center\">Strategy &amp; Sustainability Report</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s02",
        "layoutLabel": "Layout 2",
        "title": "Ocean Monograph — Overview",
        "html": "<div class=\"s\" style=\"background:#0a2b49\"><div style=\"left:8%;top:14%;width:84%;font:4.2cqw/1.1 'Italiana';color:#6de0d2\">Three currents shaping tomorrow</div><div style=\"left:8%;top:42%;width:25%;height:38%;border-top:2px solid #6de0d2\"></div><div style=\"left:8%;top:48%;width:25%;font:1.25cqw/1 'Outfit';letter-spacing:.2em;color:#8eb9c9\">Tide 01</div><div style=\"left:8%;top:58%;width:25%;font:2.6cqw/1.1 'Italiana';color:#eef7f8\">Clean Energy</div><div style=\"left:37%;top:42%;width:25%;height:38%;border-top:2px solid #6de0d2\"></div><div style=\"left:37%;top:48%;width:25%;font:1.25cqw/1 'Outfit';letter-spacing:.2em;color:#8eb9c9\">Tide 02</div><div style=\"left:37%;top:58%;width:25%;font:2.6cqw/1.1 'Italiana';color:#eef7f8\">Global Logistics</div><div style=\"left:66%;top:42%;width:25%;height:38%;border-top:2px solid #6de0d2\"></div><div style=\"left:66%;top:48%;width:25%;font:1.25cqw/1 'Outfit';letter-spacing:.2em;color:#8eb9c9\">Tide 03</div><div style=\"left:66%;top:58%;width:25%;font:2.6cqw/1.1 'Italiana';color:#eef7f8\">Resilient Coasts</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#6de0d2\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Italiana';color:#eef7f8\">Ocean Monograph · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #6de0d255\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Italiana';color:#6de0d2\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Outfit';font-weight:600;color:#eef7f8\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #6de0d255\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Italiana';color:#6de0d2\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Outfit';font-weight:600;color:#eef7f8\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #6de0d255\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Italiana';color:#6de0d2\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Outfit';font-weight:600;color:#eef7f8\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #6de0d255\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Italiana';color:#6de0d2\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Outfit';font-weight:600;color:#eef7f8\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Italiana';color:#eef7f8\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #6de0d2;border-radius:0.5cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Italiana';color:#6de0d2\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Italiana';color:#eef7f8\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Outfit';color:#8eb9c9\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#6de0d2;border-top:.7cqw solid #6de0d2;border-radius:0.5cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Italiana';color:#062038\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Italiana';color:#062038\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Outfit';color:#062038\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #6de0d2;border-radius:0.5cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Italiana';color:#6de0d2\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Italiana';color:#eef7f8\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Outfit';color:#8eb9c9\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#6de0d2\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Outfit';font-weight:700;letter-spacing:.26em;color:#062038;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Italiana';color:#062038\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Outfit';color:#062038\">Faster concept-to-publish turnaround powered by Ocean Monograph.</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#6de0d2\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Italiana';color:#eef7f8\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Outfit';color:#8eb9c9\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Italiana';color:#062038\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Italiana';color:#eef7f8\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#6de0d2\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#6de0d2;border:.4cqw solid #062038\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Italiana';color:#6de0d2;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Outfit';font-weight:700;color:#eef7f8;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#6de0d2;border:.4cqw solid #062038\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Italiana';color:#6de0d2;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Outfit';font-weight:700;color:#eef7f8;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#6de0d2;border:.4cqw solid #062038\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Italiana';color:#6de0d2;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Outfit';font-weight:700;color:#eef7f8;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#6de0d2;border:.4cqw solid #062038\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Italiana';color:#6de0d2;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Outfit';font-weight:700;color:#eef7f8;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #8eb9c9\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Italiana';color:#8eb9c9\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Outfit';color:#8eb9c9\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#6de0d2\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Italiana';color:#062038\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Outfit';color:#062038\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Italiana';color:#eef7f8;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#6de0d2\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Outfit';letter-spacing:.26em;color:#8eb9c9;text-align:center;text-transform:uppercase\">Ocean Monograph · 09</div></div>"
      },
      {
        "id": "pres-idea-29-ocean-monograph-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#062038\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#6de0d2\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Italiana';color:#eef7f8\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Outfit';color:#8eb9c9\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Outfit';font-weight:700;color:#062038\">Ocean Monograph · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-30-concrete-brutal",
    "code": "30",
    "name": "Concrete Brutal",
    "fullLabel": "30. Concrete Brutal",
    "bg": "#d6d6d2",
    "accent": "#ff5b00",
    "fontFamily": "'Fira Sans'",
    "slides": [
      {
        "id": "pres-idea-30-concrete-brutal-s01",
        "layoutLabel": "Cover",
        "title": "Concrete Brutal — Cover",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:0%;top:0%;width:100%;height:14%;background:#1b1c1f\"></div><div style=\"left:6%;top:5%;width:50%;font:1.4cqw/1 'Space Mono';color:#ff5b00\">BLOCK // 30 — INDUSTRIAL</div><div style=\"left:62%;top:26%;width:32%;height:58%;background:#ff5b00\"></div><div style=\"left:6%;top:28%;width:52%;font:6.6cqw/.96 'Fira Sans';font-weight:900;color:#1b1c1f\">RAW<br>SYSTEMS<br>REPORT.</div><div style=\"left:6%;top:78%;width:50%;font:1.4cqw/1 'Space Mono';color:#1b1c1f\">REV 04 · ISSUED 2027</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s02",
        "layoutLabel": "Layout 2",
        "title": "Concrete Brutal — Overview",
        "html": "<div class=\"s\" style=\"background:#1b1c1f\"><div style=\"left:6%;top:10%;width:80%;font:3.4cqw/1 'Fira Sans';font-weight:900;color:#d6d6d2\">SPECIFICATION OVERVIEW</div><div style=\"left:6%;top:24%;width:88%;height:1%;background:#ff5b00\"></div><div style=\"left:6%;top:34%;width:88%;height:14%;background:#26282e;border-left:.9cqw solid #ff5b00\"></div><div style=\"left:9%;top:38%;width:22%;font:1.6cqw/1 'Space Mono';color:#ff5b00\">PHASE A</div><div style=\"left:34%;top:37.5%;width:54%;font:2.4cqw/1 'Fira Sans';font-weight:900;color:#fff\">SITE SURVEY</div><div style=\"left:6%;top:53%;width:88%;height:14%;background:#26282e;border-left:.9cqw solid #ff5b00\"></div><div style=\"left:9%;top:57%;width:22%;font:1.6cqw/1 'Space Mono';color:#ff5b00\">PHASE B</div><div style=\"left:34%;top:56.5%;width:54%;font:2.4cqw/1 'Fira Sans';font-weight:900;color:#fff\">CORE BUILD</div><div style=\"left:6%;top:72%;width:88%;height:14%;background:#26282e;border-left:.9cqw solid #ff5b00\"></div><div style=\"left:9%;top:76%;width:22%;font:1.6cqw/1 'Space Mono';color:#ff5b00\">PHASE C</div><div style=\"left:34%;top:75.5%;width:54%;font:2.4cqw/1 'Fira Sans';font-weight:900;color:#fff\">COMMISSION</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#ff5b00\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Fira Sans';color:#1b1c1f\">Concrete Brutal · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #ff5b0055\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Fira Sans';color:#ff5b00\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#1b1c1f\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #ff5b0055\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Fira Sans';color:#ff5b00\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#1b1c1f\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #ff5b0055\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Fira Sans';color:#ff5b00\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#1b1c1f\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #ff5b0055\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Fira Sans';color:#ff5b00\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Space Mono';font-weight:600;color:#1b1c1f\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Fira Sans';color:#1b1c1f\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #ff5b00;border-radius:0.5cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Fira Sans';color:#ff5b00\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Fira Sans';color:#1b1c1f\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Space Mono';color:#4e5057\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#ff5b00;border-top:.7cqw solid #ff5b00;border-radius:0.5cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Fira Sans';color:#ffffff\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Fira Sans';color:#ffffff\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Space Mono';color:#ffffff\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #ff5b00;border-radius:0.5cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Fira Sans';color:#ff5b00\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Fira Sans';color:#1b1c1f\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Space Mono';color:#4e5057\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#ff5b00\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Space Mono';font-weight:700;letter-spacing:.26em;color:#ffffff;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Fira Sans';color:#ffffff\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Space Mono';color:#ffffff\">Faster concept-to-publish turnaround powered by Concrete Brutal.</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#ff5b00\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Fira Sans';color:#1b1c1f\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Space Mono';color:#4e5057\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Fira Sans';color:#ffffff\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Fira Sans';color:#1b1c1f\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#ff5b00\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ff5b00;border:.4cqw solid #d6d6d2\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Fira Sans';color:#ff5b00;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#1b1c1f;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ff5b00;border:.4cqw solid #d6d6d2\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Fira Sans';color:#ff5b00;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#1b1c1f;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ff5b00;border:.4cqw solid #d6d6d2\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Fira Sans';color:#ff5b00;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#1b1c1f;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#ff5b00;border:.4cqw solid #d6d6d2\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Fira Sans';color:#ff5b00;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Space Mono';font-weight:700;color:#1b1c1f;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #4e5057\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Fira Sans';color:#4e5057\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Space Mono';color:#4e5057\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#ff5b00\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Fira Sans';color:#ffffff\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Space Mono';color:#ffffff\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Fira Sans';color:#1b1c1f;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#ff5b00\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Space Mono';letter-spacing:.26em;color:#4e5057;text-align:center;text-transform:uppercase\">Concrete Brutal · 09</div></div>"
      },
      {
        "id": "pres-idea-30-concrete-brutal-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#d6d6d2\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#ff5b00\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Fira Sans';color:#1b1c1f\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Space Mono';color:#4e5057\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Space Mono';font-weight:700;color:#ffffff\">Concrete Brutal · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-31-rose-editorial",
    "code": "31",
    "name": "Rose Editorial",
    "fullLabel": "31. Rose Editorial",
    "bg": "#faf1f2",
    "accent": "#b84463",
    "fontFamily": "'Bodoni Moda'",
    "slides": [
      {
        "id": "pres-idea-31-rose-editorial-s01",
        "layoutLabel": "Cover",
        "title": "Rose Editorial — Cover",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:52%;top:8%;width:40%;height:84%;background:#5c1328\"></div><div style=\"left:44%;top:20%;width:30%;height:60%;background:#d9a4a8\"></div><div style=\"left:7%;top:16%;width:36%;font:1.2cqw/1 'Lora';letter-spacing:.26em;color:#b84463;text-transform:uppercase\">MAISON EDITION</div><div style=\"left:7%;top:30%;width:38%;font:5.4cqw/1.05 'Bodoni Moda';color:#5c1328\">Graceful<br>Impact.</div><div style=\"left:7%;top:74%;width:35%;font:1.5cqw/1.5 'Lora';font-style:italic;color:#8f5164\">Beauty, fashion &amp; brand lookbooks.</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s02",
        "layoutLabel": "Layout 2",
        "title": "Rose Editorial — Overview",
        "html": "<div class=\"s\" style=\"background:#5c1328\"><div style=\"left:0%;top:18%;width:100%;font:1.25cqw/1 'Lora';letter-spacing:.3em;color:#d9a4a8;text-align:center;text-transform:uppercase\">SIGNATURE STATEMENT</div><div style=\"left:14%;top:32%;width:72%;font:4.2cqw/1.2 'Bodoni Moda';font-style:italic;color:#faf1f2;text-align:center\">“Refinement speaks softly and lingers longest.”</div><div style=\"left:44%;top:70%;width:12%;height:.25%;background:#d9a4a8\"></div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#b84463\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Bodoni Moda';color:#5c1328\">Rose Editorial · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #b8446355\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Bodoni Moda';color:#b84463\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Lora';font-weight:600;color:#5c1328\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #b8446355\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Bodoni Moda';color:#b84463\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Lora';font-weight:600;color:#5c1328\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #b8446355\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Bodoni Moda';color:#b84463\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Lora';font-weight:600;color:#5c1328\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #b8446355\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Bodoni Moda';color:#b84463\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Lora';font-weight:600;color:#5c1328\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Bodoni Moda';color:#5c1328\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #b84463;border-radius:0.5cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Bodoni Moda';color:#b84463\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Bodoni Moda';color:#5c1328\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Lora';color:#8f5164\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#b84463;border-top:.7cqw solid #b84463;border-radius:0.5cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Bodoni Moda';color:#fff8f9\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Bodoni Moda';color:#fff8f9\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Lora';color:#fff8f9\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #b84463;border-radius:0.5cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Bodoni Moda';color:#b84463\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Bodoni Moda';color:#5c1328\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Lora';color:#8f5164\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#b84463\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Lora';font-weight:700;letter-spacing:.26em;color:#fff8f9;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Bodoni Moda';color:#fff8f9\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Lora';color:#fff8f9\">Faster concept-to-publish turnaround powered by Rose Editorial.</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#b84463\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Bodoni Moda';color:#5c1328\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Lora';color:#8f5164\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Bodoni Moda';color:#fff8f9\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Bodoni Moda';color:#5c1328\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#b84463\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84463;border:.4cqw solid #faf1f2\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Bodoni Moda';color:#b84463;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Lora';font-weight:700;color:#5c1328;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84463;border:.4cqw solid #faf1f2\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Bodoni Moda';color:#b84463;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Lora';font-weight:700;color:#5c1328;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84463;border:.4cqw solid #faf1f2\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Bodoni Moda';color:#b84463;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Lora';font-weight:700;color:#5c1328;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#b84463;border:.4cqw solid #faf1f2\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Bodoni Moda';color:#b84463;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Lora';font-weight:700;color:#5c1328;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #8f5164\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Bodoni Moda';color:#8f5164\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Lora';color:#8f5164\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#b84463\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Bodoni Moda';color:#fff8f9\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Lora';color:#fff8f9\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Bodoni Moda';color:#5c1328;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#b84463\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Lora';letter-spacing:.26em;color:#8f5164;text-align:center;text-transform:uppercase\">Rose Editorial · 09</div></div>"
      },
      {
        "id": "pres-idea-31-rose-editorial-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#faf1f2\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#b84463\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Bodoni Moda';color:#5c1328\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Lora';color:#8f5164\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Lora';font-weight:700;color:#fff8f9\">Rose Editorial · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  {
    "id": "pres-idea-32-electric-citrus",
    "code": "32",
    "name": "Electric Citrus",
    "fullLabel": "32. Electric Citrus",
    "bg": "#d9f94e",
    "accent": "#0d0d10",
    "fontFamily": "'Syne'",
    "slides": [
      {
        "id": "pres-idea-32-electric-citrus-s01",
        "layoutLabel": "Cover",
        "title": "Electric Citrus — Cover",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:60%;top:16%;width:32%;height:56%;border-radius:50%;background:#0d0d10\"></div><div style=\"left:60%;top:35%;width:32%;font:5.8cqw/1 'Syne';font-weight:800;color:#d9f94e;text-align:center\">2027</div><div style=\"left:7%;top:14%;width:50%;font:1.3cqw/1 'Inter';font-weight:800;letter-spacing:.22em;color:#0d0d10;text-transform:uppercase\">NEXT WAVE DECK</div><div style=\"left:7%;top:28%;width:52%;font:6.4cqw/.98 'Syne';font-weight:800;color:#0d0d10\">Fresh.<br>Fast.<br>Fearless.</div><div style=\"left:7%;top:78%;width:50%;font:1.6cqw/1.4 'Inter';font-weight:600;color:#0d0d10\">Built for creator brands &amp; bold startups.</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s02",
        "layoutLabel": "Layout 2",
        "title": "Electric Citrus — Overview",
        "html": "<div class=\"s\" style=\"background:#0d0d10\"><div style=\"left:7%;top:10%;width:80%;font:4cqw/1 'Syne';font-weight:800;color:#d9f94e\">Three sparks.</div><div style=\"left:7%;top:34%;width:26%;height:46%;border-radius:2cqw;background:#d9f94e\"></div><div style=\"left:9%;top:45%;width:22%;font:4.2cqw/1 'Syne';font-weight:800;color:#0d0d10\">+240%</div><div style=\"left:9%;top:64%;width:22%;font:1.4cqw/1 'Inter';font-weight:600;color:#0d0d10\">Creator Reach</div><div style=\"left:37%;top:34%;width:26%;height:46%;border-radius:2cqw;background:#1c1c22\"></div><div style=\"left:39%;top:45%;width:22%;font:4.2cqw/1 'Syne';font-weight:800;color:#d9f94e\">14s</div><div style=\"left:39%;top:64%;width:22%;font:1.4cqw/1 'Inter';font-weight:600;color:#fff\">Avg Clip Hook</div><div style=\"left:67%;top:34%;width:26%;height:46%;border-radius:2cqw;background:#1c1c22\"></div><div style=\"left:69%;top:45%;width:22%;font:4.2cqw/1 'Syne';font-weight:800;color:#d9f94e\">100%</div><div style=\"left:69%;top:64%;width:22%;font:1.4cqw/1 'Inter';font-weight:600;color:#fff\">Editable</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s03",
        "layoutLabel": "Agenda",
        "title": "Deck Roadmap",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:0%;top:0%;width:100%;height:1.4%;background:#0d0d10\"></div><div style=\"left:7%;top:9%;width:60%;font:3.4cqw/1.08 'Syne';color:#0d0d10\">Electric Citrus · Agenda</div><div style=\"left:7%;top:28%;width:86%;height:12.5%;border-bottom:1.5px solid #0d0d1055\"></div><div style=\"left:7%;top:31%;width:10%;font:3cqw/1 'Syne';color:#0d0d10\">01</div><div style=\"left:20%;top:32.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#0d0d10\">Vision & Context</div><div style=\"left:7%;top:44%;width:86%;height:12.5%;border-bottom:1.5px solid #0d0d1055\"></div><div style=\"left:7%;top:47%;width:10%;font:3cqw/1 'Syne';color:#0d0d10\">02</div><div style=\"left:20%;top:48.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#0d0d10\">Core Opportunities</div><div style=\"left:7%;top:60%;width:86%;height:12.5%;border-bottom:1.5px solid #0d0d1055\"></div><div style=\"left:7%;top:63%;width:10%;font:3cqw/1 'Syne';color:#0d0d10\">03</div><div style=\"left:20%;top:64.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#0d0d10\">Execution Plan</div><div style=\"left:7%;top:76%;width:86%;height:12.5%;border-bottom:1.5px solid #0d0d1055\"></div><div style=\"left:7%;top:79%;width:10%;font:3cqw/1 'Syne';color:#0d0d10\">04</div><div style=\"left:20%;top:80.5%;width:70%;font:2.2cqw/1 'Inter';font-weight:600;color:#0d0d10\">Target Metrics</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s04",
        "layoutLabel": "Pillars",
        "title": "Three Priorities",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:7%;top:9%;width:70%;font:3.4cqw/1.08 'Syne';color:#0d0d10\">Three focus pillars</div><div style=\"left:7%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #0d0d10;border-radius:2.4cqw\"></div><div style=\"left:10%;top:39%;width:20%;font:3.6cqw/1 'Syne';color:#0d0d10\">01</div><div style=\"left:10%;top:53%;width:20%;font:2.2cqw/1 'Syne';color:#0d0d10\">Clarity</div><div style=\"left:10%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#3a3f28\">Remove complexity so teams move with focus.</div><div style=\"left:37%;top:30%;width:26%;height:54%;background:#0d0d10;border-top:.7cqw solid #0d0d10;border-radius:2.4cqw\"></div><div style=\"left:40%;top:39%;width:20%;font:3.6cqw/1 'Syne';color:#d9f94e\">02</div><div style=\"left:40%;top:53%;width:20%;font:2.2cqw/1 'Syne';color:#d9f94e\">Craft</div><div style=\"left:40%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#d9f94e\">Elevate every touchpoint to flagship standard.</div><div style=\"left:67%;top:30%;width:26%;height:54%;background:rgba(128,128,128,0.1);border-top:.7cqw solid #0d0d10;border-radius:2.4cqw\"></div><div style=\"left:70%;top:39%;width:20%;font:3.6cqw/1 'Syne';color:#0d0d10\">03</div><div style=\"left:70%;top:53%;width:20%;font:2.2cqw/1 'Syne';color:#0d0d10\">Momentum</div><div style=\"left:70%;top:64%;width:20%;font:1.38cqw/1.45 'Inter';color:#3a3f28\">Compound wins through tight weekly feedback.</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s05",
        "layoutLabel": "Big Metric",
        "title": "Headline Number",
        "html": "<div class=\"s\" style=\"background:#0d0d10\"><div style=\"left:7%;top:14%;width:60%;font:1.3cqw/1 'Inter';font-weight:700;letter-spacing:.26em;color:#d9f94e;text-transform:uppercase\">IMPACT · 05</div><div style=\"left:7%;top:28%;width:86%;font:15cqw/.92 'Syne';color:#d9f94e\">3.4×</div><div style=\"left:7%;top:72%;width:68%;font:2.4cqw/1.25 'Inter';color:#d9f94e\">Faster concept-to-publish turnaround powered by Electric Citrus.</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s06",
        "layoutLabel": "Split Story",
        "title": "Deep Dive",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:52%;top:0%;width:48%;height:100%;background:#0d0d10\"></div><div style=\"left:7%;top:18%;width:40%;font:3.8cqw/1.1 'Syne';color:#0d0d10\">Why this direction wins</div><div style=\"left:7%;top:48%;width:38%;font:1.58cqw/1.7 'Inter';color:#3a3f28\">• Unmistakable visual voice<br>• Zero repetitive layouts<br>• Editable right on canvas<br>• Instant .PPTX export</div><div style=\"left:58%;top:32%;width:36%;font:3.4cqw/1.2 'Syne';color:#d9f94e\">One theme.<br>Ten distinct stories.</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s07",
        "layoutLabel": "Timeline",
        "title": "Milestones",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:7%;top:10%;width:70%;font:3.4cqw/1 'Syne';color:#0d0d10\">Four-phase rollout</div><div style=\"left:8%;top:50%;width:84%;height:.5%;background:#0d0d10\"></div><div style=\"left:12%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#0d0d10;border:.4cqw solid #d9f94e\"></div><div style=\"left:6%;top:32%;width:15%;font:2.8cqw/1 'Syne';color:#0d0d10;text-align:center\">Q1</div><div style=\"left:6%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#0d0d10;text-align:center\">Align</div><div style=\"left:34%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#0d0d10;border:.4cqw solid #d9f94e\"></div><div style=\"left:28%;top:32%;width:15%;font:2.8cqw/1 'Syne';color:#0d0d10;text-align:center\">Q2</div><div style=\"left:28%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#0d0d10;text-align:center\">Build</div><div style=\"left:56%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#0d0d10;border:.4cqw solid #d9f94e\"></div><div style=\"left:50%;top:32%;width:15%;font:2.8cqw/1 'Syne';color:#0d0d10;text-align:center\">Q3</div><div style=\"left:50%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#0d0d10;text-align:center\">Launch</div><div style=\"left:78%;top:47%;width:3cqw;height:3cqw;border-radius:50%;background:#0d0d10;border:.4cqw solid #d9f94e\"></div><div style=\"left:72%;top:32%;width:15%;font:2.8cqw/1 'Syne';color:#0d0d10;text-align:center\">Q4</div><div style=\"left:72%;top:60%;width:15%;font:1.9cqw/1 'Inter';font-weight:700;color:#0d0d10;text-align:center\">Scale</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s08",
        "layoutLabel": "Comparison",
        "title": "Before & After",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:7%;top:22%;width:40%;height:62%;border:2px dashed #3a3f28\"></div><div style=\"left:11%;top:30%;width:32%;font:2.4cqw/1 'Syne';color:#3a3f28\">Before</div><div style=\"left:11%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#3a3f28\">Generic decks<br>Slow manual edits<br>Weak contrast</div><div style=\"left:53%;top:22%;width:40%;height:62%;background:#0d0d10\"></div><div style=\"left:57%;top:30%;width:32%;font:2.4cqw/1 'Syne';color:#d9f94e\">After</div><div style=\"left:57%;top:44%;width:32%;font:1.6cqw/1.85 'Inter';color:#d9f94e\">Bespoke direction<br>Direct drag &amp; edit<br>Sharp hierarchy</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s09",
        "layoutLabel": "Quote",
        "title": "Key Takeaway",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:12%;top:28%;width:76%;font:3.8cqw/1.25 'Syne';color:#0d0d10;text-align:center\">“Great presentations feel effortless because every detail was deliberate.”</div><div style=\"left:43%;top:66%;width:14%;height:.45%;background:#0d0d10\"></div><div style=\"left:20%;top:72%;width:60%;font:1.25cqw/1 'Inter';letter-spacing:.26em;color:#3a3f28;text-align:center;text-transform:uppercase\">Electric Citrus · 09</div></div>"
      },
      {
        "id": "pres-idea-32-electric-citrus-s10",
        "layoutLabel": "Closing",
        "title": "Next Steps",
        "html": "<div class=\"s\" style=\"background:#d9f94e\"><div style=\"left:0%;top:76%;width:100%;height:24%;background:#0d0d10\"></div><div style=\"left:7%;top:26%;width:86%;font:6.6cqw/1 'Syne';color:#0d0d10\">Thank you.</div><div style=\"left:7%;top:50%;width:68%;font:1.85cqw/1.5 'Inter';color:#3a3f28\">Confirm scope · Assign owners · Kick off Phase 1</div><div style=\"left:7%;top:84%;width:86%;font:1.5cqw/1 'Inter';font-weight:700;color:#d9f94e\">Electric Citrus · QUESTIONS & FEEDBACK · drixstudio.drixelsa.co.za</div></div>"
      }
    ]
  },
  ...PRESENTATION_DECKS_EXTRA_10,
  ...PRESENTATION_DECKS_EXTRA_43_52,
  ...PRESENTATION_DECKS_EXTRA_53_62,
  ...PRESENTATION_DECKS_EXTRA_63_72,
  ...PRESENTATION_DECKS_EXTRA_73_82,
  ...PRESENTATION_DECKS_EXTRA_83_92,
  ...PRESENTATION_DECKS_EXTRA_93_102
]);

export const PRESENTATION_DECKS_GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Anton&family=Archivo:wght@400;700;800&family=Archivo+Black&family=Bebas+Neue&family=Bitter:wght@400;700&family=Bodoni+Moda&family=Cardo:ital@0;1&family=Caveat&family=Cormorant+Garamond:ital,wght@0,600;1,500&family=DM+Sans:wght@400;600;700&family=DM+Serif+Display:ital@0;1&family=Fira+Sans:wght@400;700;900&family=Inter:wght@400;500;600;700;800&family=Italiana&family=Lora:ital,wght@0,400..700;1,400&family=Montserrat:wght@400;600;700&family=Orbitron&family=Outfit:wght@400;600;700&family=Playfair+Display:ital,wght@0,600;1,600&family=Poppins:wght@400;600;700&family=Righteous&family=Roboto+Condensed:wght@400;700&family=Shippori+Mincho&family=Space+Mono&family=Syne:wght@400..800&display=swap";

export function buildPresentationDeckStandaloneHtml(
  deck: PresentationDeck10,
  slidesOverride?: PresentationDeckSlide[]
): string {
  const slides = slidesOverride ?? deck.slides;
  const safeTitle = deck.fullLabel.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle} · 10-Slide Presentation</title>
<link rel="stylesheet" href="${PRESENTATION_DECKS_GOOGLE_FONTS_URL}">
<style>
*{box-sizing:border-box}
body{margin:0;padding:24px;background:#0e0e12;color:#f5f5f7;font-family:Inter,sans-serif}
.deck{max-width:1280px;margin:0 auto;display:grid;gap:24px}
.slide-wrap{display:flex;flex-direction:column;gap:8px}
.meta{font-size:12px;color:#a1a1aa;letter-spacing:.12em;text-transform:uppercase}
.s{position:relative;aspect-ratio:16/9;overflow:hidden;container-type:inline-size;border-radius:10px;width:100%}
.s>div{position:absolute;box-sizing:border-box}
.s>svg{position:absolute;pointer-events:none}
@media print{body{background:#fff;padding:0}.meta{display:none}.slide-wrap{page-break-after:always;gap:0}.s{border-radius:0}}
</style>
</head>
<body>
<div class="deck">
${slides.map((sl, i) => `<div class="slide-wrap"><div class="meta">Slide ${String(i + 1).padStart(2, "0")} · ${sl.layoutLabel}</div>${sl.html}</div>`).join("\n")}
</div>
</body>
</html>`;
}
