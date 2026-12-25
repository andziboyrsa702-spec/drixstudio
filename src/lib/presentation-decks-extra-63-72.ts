/**
 * DRIX STUDIO — Presentation Decks 63–72 (Weather & Sports — 10 decks × 10 slides = 100 unique slides)
 *
 * Distinct topics, palettes, font pairings, and custom broadcast/editorial layouts.
 * Pure flat print-grade design — zero AI gradients or glows.
 */

import type { PresentationDeck10 } from "./presentation-decks-220.ts";

export const PRESENTATION_DECKS_EXTRA_63_72: PresentationDeck10[] = [
  /* 63. STORM RADAR — Severe Weather Broadcast & Alert Briefing */
  {
    id: "pres-idea-63-storm-radar",
    code: "63",
    name: "Storm Radar",
    fullLabel: "63. Storm Radar",
    bg: "#0b192c",
    accent: "#ff6b35",
    fontFamily: "'Roboto Condensed'",
    slides: [
      { id: "pres-idea-63-storm-radar-s01", layoutLabel: "Isobar Radar Cover", title: "Storm Radar — Cover",
        html: `<div class="s" style="background:#0b192c">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 720" preserveAspectRatio="xMidYMid slice" style="position:absolute;left:56%;top:0%;width:44%;height:100%;pointer-events:none">
<rect width="560" height="720" fill="#0e223b"/>
<circle cx="320" cy="360" r="240" fill="none" stroke="#38a3d1" stroke-opacity="0.22" stroke-width="1.5"/>
<circle cx="320" cy="360" r="180" fill="none" stroke="#38a3d1" stroke-opacity="0.32" stroke-width="1.5"/>
<circle cx="320" cy="360" r="120" fill="none" stroke="#ff6b35" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="10 8"/>
<circle cx="320" cy="360" r="64" fill="#ff6b35" fill-opacity="0.18" stroke="#ff6b35" stroke-width="2.5"/>
<circle cx="320" cy="360" r="10" fill="#ff6b35"/>
<line x1="80" y1="360" x2="540" y2="360" stroke="#38a3d1" stroke-opacity="0.18" stroke-width="1"/>
<line x1="320" y1="100" x2="320" y2="620" stroke="#38a3d1" stroke-opacity="0.18" stroke-width="1"/>
<text x="320" y="328" font-family="Space Mono,monospace" font-size="14" font-weight="700" fill="#ff6b35" text-anchor="middle">994 hPa</text>
<text x="320" y="405" font-family="Space Mono,monospace" font-size="12" fill="#c9dceb" text-anchor="middle">LOW CENTER</text>
<text x="48" y="676" font-family="Space Mono,monospace" font-size="11" fill="#38a3d1">34.2°S · 18.6°E · SAT 18:00 SAST</text>
</svg>
<div style="left:6%;top:9%;width:44%;font:1.05cqw/1 'Space Mono';color:#ff6b35;letter-spacing:.2em">LEVEL 4 SEVERE ALERT · 18:00 SAST</div>
<div style="left:6%;top:22%;width:48%;font:8.4cqw/.88 'Roboto Condensed';font-weight:700;color:#f1f6fa">STORM<br>TRACKER<br><span style="color:#38a3d1">BRIEFING</span></div>
<div style="left:6%;top:72%;width:44%;height:2px;background:#ff6b35"></div>
<div style="left:6%;top:76%;width:44%;font:1.3cqw/1.5 'Inter';color:#c9dceb">72-hour rainfall, wind gusts &amp; coastal pressure system advisory for [Province].</div>
<div style="left:6%;top:90%;width:44%;font:.95cqw/1 'Space Mono';color:#7fa3c4">REGIONAL WEATHER SERVICE · SYNOPTIC DESK</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s02", layoutLabel: "Alert Severity Strip", title: "Warning Levels",
        html: `<div class="s" style="background:#f1f6fa">
<div style="left:5%;top:7%;width:90%;font:1.05cqw/1 'Space Mono';color:#0b192c;letter-spacing:.18em">02 · MUNICIPAL ALERT STATUS MATRIX</div>
<div style="left:5%;top:12.5%;width:90%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">PROVINCIAL RISK TIERS &amp; RESPONSE TRIGGERS</div>
<div style="left:5%;top:25%;width:21%;height:60%;background:#1e6b52"></div>
<div style="left:7.5%;top:32%;width:16%;font:2.4cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa">LEVEL 1<br>LOW</div>
<div style="left:7.5%;top:49%;width:16%;height:1px;background:#ffffff44"></div>
<div style="left:7.5%;top:53%;width:16%;font:1.15cqw/1.6 'Inter';color:#e2f2eb">Light coastal drizzle (&lt;10 mm).<br>Normal road &amp; sea travel.<br>Standard standby crews.</div>
<div style="left:28%;top:25%;width:21%;height:60%;background:#e09f24"></div>
<div style="left:30.5%;top:32%;width:16%;font:2.4cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">LEVEL 2<br>ADVISORY</div>
<div style="left:30.5%;top:49%;width:16%;height:1px;background:#0b192c44"></div>
<div style="left:30.5%;top:53%;width:16%;font:1.15cqw/1.6 'Inter';color:#0b192c">Gusts 55 km/h.<br>Slippery highway surfaces.<br>Small-boat caution active.</div>
<div style="left:51%;top:25%;width:21%;height:60%;background:#ff6b35"></div>
<div style="left:53.5%;top:32%;width:16%;font:2.4cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa">LEVEL 3<br>WATCH</div>
<div style="left:53.5%;top:49%;width:16%;height:1px;background:#0b192c44"></div>
<div style="left:53.5%;top:53%;width:16%;font:1.15cqw/1.6 'Inter';color:#0b192c">Heavy rain 60–90 mm.<br>Localised street flooding.<br>Stormwater teams deployed.</div>
<div style="left:74%;top:25%;width:21%;height:60%;background:#b81d24"></div>
<div style="left:76.5%;top:32%;width:16%;font:2.4cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa">LEVEL 4<br>SEVERE</div>
<div style="left:76.5%;top:49%;width:16%;height:1px;background:#ffffff44"></div>
<div style="left:76.5%;top:53%;width:16%;font:1.15cqw/1.6 'Inter';color:#f1f6fa">Flash flooding &amp; gale winds.<br>Low bridges closed.<br>Emergency shelters open.</div>
<div style="left:5%;top:90%;width:90%;font:.95cqw/1 'Space Mono';color:#4b627a">CURRENT STATUS: LEVEL 4 ACTIVE FOR COASTAL DISTRICTS · UPDATED 18:00 SAST</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s03", layoutLabel: "7-Day Forecast Strip", title: "Weekly Outlook",
        html: `<div class="s" style="background:#0b192c">
<div style="left:5%;top:7%;width:90%;font:1.05cqw/1 'Space Mono';color:#38a3d1;letter-spacing:.18em">03 · 7-DAY REGIONAL OUTLOOK · [CITY]</div>
<div style="left:5%;top:12.5%;width:90%;font:3.4cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa">DAILY HIGH / LOW &amp; RAINFALL VOLUME</div>
<div style="left:5%;top:26%;width:11.6%;height:58%;background:#b81d24"></div>
<div style="left:5%;top:31%;width:11.6%;font:1.15cqw/1 'Space Mono';color:#f1f6fa;text-align:center">MON</div>
<div style="left:5%;top:44%;width:11.6%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa;text-align:center">17°</div>
<div style="left:5%;top:56%;width:11.6%;font:1cqw/1 'Space Mono';color:#f1f6faa8;text-align:center">LOW 11°</div>
<div style="left:5%;top:70%;width:11.6%;font:1cqw/1 'Space Mono';color:#f1f6fa;text-align:center">85 mm</div>
<div style="left:18.1%;top:26%;width:11.6%;height:58%;background:#ff6b35"></div>
<div style="left:18.1%;top:31%;width:11.6%;font:1.15cqw/1 'Space Mono';color:#0b192c;text-align:center">TUE</div>
<div style="left:18.1%;top:44%;width:11.6%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c;text-align:center">18°</div>
<div style="left:18.1%;top:56%;width:11.6%;font:1cqw/1 'Space Mono';color:#0b192caa;text-align:center">LOW 12°</div>
<div style="left:18.1%;top:70%;width:11.6%;font:1cqw/1 'Space Mono';color:#0b192c;text-align:center">42 mm</div>
<div style="left:31.2%;top:26%;width:11.6%;height:58%;background:#183354"></div>
<div style="left:31.2%;top:31%;width:11.6%;font:1.15cqw/1 'Space Mono';color:#38a3d1;text-align:center">WED</div>
<div style="left:31.2%;top:44%;width:11.6%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa;text-align:center">21°</div>
<div style="left:31.2%;top:56%;width:11.6%;font:1cqw/1 'Space Mono';color:#c9dceb;text-align:center">LOW 13°</div>
<div style="left:31.2%;top:70%;width:11.6%;font:1cqw/1 'Space Mono';color:#38a3d1;text-align:center">12 mm</div>
<div style="left:44.3%;top:26%;width:11.6%;height:58%;background:#183354"></div>
<div style="left:44.3%;top:31%;width:11.6%;font:1.15cqw/1 'Space Mono';color:#38a3d1;text-align:center">THU</div>
<div style="left:44.3%;top:44%;width:11.6%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa;text-align:center">23°</div>
<div style="left:44.3%;top:56%;width:11.6%;font:1cqw/1 'Space Mono';color:#c9dceb;text-align:center">LOW 14°</div>
<div style="left:44.3%;top:70%;width:11.6%;font:1cqw/1 'Space Mono';color:#38a3d1;text-align:center">05 mm</div>
<div style="left:57.4%;top:26%;width:11.6%;height:58%;background:#265078"></div>
<div style="left:57.4%;top:31%;width:11.6%;font:1.15cqw/1 'Space Mono';color:#f1f6fa;text-align:center">FRI</div>
<div style="left:57.4%;top:44%;width:11.6%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa;text-align:center">25°</div>
<div style="left:57.4%;top:56%;width:11.6%;font:1cqw/1 'Space Mono';color:#d9e8f5;text-align:center">LOW 15°</div>
<div style="left:57.4%;top:70%;width:11.6%;font:1cqw/1 'Space Mono';color:#f1f6fa;text-align:center">00 mm</div>
<div style="left:70.5%;top:26%;width:11.6%;height:58%;background:#38a3d1"></div>
<div style="left:70.5%;top:31%;width:11.6%;font:1.15cqw/1 'Space Mono';color:#0b192c;text-align:center">SAT</div>
<div style="left:70.5%;top:44%;width:11.6%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c;text-align:center">27°</div>
<div style="left:70.5%;top:56%;width:11.6%;font:1cqw/1 'Space Mono';color:#0b192c;text-align:center">LOW 16°</div>
<div style="left:70.5%;top:70%;width:11.6%;font:1cqw/1 'Space Mono';color:#0b192c;text-align:center">CLEAR</div>
<div style="left:83.6%;top:26%;width:11.4%;height:58%;background:#38a3d1"></div>
<div style="left:83.6%;top:31%;width:11.4%;font:1.15cqw/1 'Space Mono';color:#0b192c;text-align:center">SUN</div>
<div style="left:83.6%;top:44%;width:11.4%;font:3.2cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c;text-align:center">28°</div>
<div style="left:83.6%;top:56%;width:11.4%;font:1cqw/1 'Space Mono';color:#0b192c;text-align:center">LOW 16°</div>
<div style="left:83.6%;top:70%;width:11.4%;font:1cqw/1 'Space Mono';color:#0b192c;text-align:center">CLEAR</div>
<div style="left:5%;top:90%;width:90%;font:.95cqw/1 'Space Mono';color:#7fa3c4">SYSTEM CLEARS EAST BY LATE TUESDAY · CLEAR WEEKEND WINDOW EXPECTED</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s04", layoutLabel: "Barometric Curve", title: "Central Pressure Drop",
        html: `<div class="s" style="background:#0b192c">
<div style="left:6%;top:8%;width:88%;font:1.05cqw/1 'Space Mono';color:#ff6b35;letter-spacing:.2em">04 · BAROMETRIC PRESSURE TRACE (HPA)</div>
<div style="left:6%;top:15%;width:40%;font:9.2cqw/.88 'Roboto Condensed';font-weight:700;color:#ff6b35">994 hPa</div>
<div style="left:6%;top:34%;width:38%;font:1.35cqw/1.55 'Inter';color:#c9dceb">Sharp −18 hPa drop in 18 hours driving sustained SW winds of 65 km/h with gusts peaking near 92 km/h along exposed headlands.</div>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 270" preserveAspectRatio="xMidYMid meet" style="position:absolute;left:46%;top:18%;width:48%;height:64%;pointer-events:none">
<line x1="56" y1="30" x2="610" y2="30" stroke="#38a3d1" stroke-opacity="0.22" stroke-dasharray="6 6"/>
<line x1="56" y1="115" x2="610" y2="115" stroke="#38a3d1" stroke-opacity="0.22" stroke-dasharray="6 6"/>
<line x1="56" y1="200" x2="610" y2="200" stroke="#38a3d1" stroke-opacity="0.45"/>
<text x="46" y="34" font-family="Space Mono,monospace" font-size="12" fill="#7fa3c4" text-anchor="end">1016</text>
<text x="46" y="119" font-family="Space Mono,monospace" font-size="12" fill="#7fa3c4" text-anchor="end">1004</text>
<text x="46" y="204" font-family="Space Mono,monospace" font-size="12" fill="#7fa3c4" text-anchor="end">992</text>
<polygon points="72,56 176,92 280,152 384,190 488,128 592,70 592,200 72,200" fill="#ff6b35" fill-opacity="0.18"/>
<polyline points="72,56 176,92 280,152 384,190 488,128 592,70" fill="none" stroke="#ff6b35" stroke-width="4" stroke-linejoin="round"/>
<circle cx="384" cy="190" r="8" fill="#ff6b35" stroke="#f1f6fa" stroke-width="2.5"/>
<text x="384" y="172" font-family="Space Mono,monospace" font-size="13" font-weight="700" fill="#ff6b35" text-anchor="middle">994 MIN</text>
<text x="72" y="226" font-family="Space Mono,monospace" font-size="11" fill="#c9dceb" text-anchor="middle">06:00</text>
<text x="176" y="226" font-family="Space Mono,monospace" font-size="11" fill="#c9dceb" text-anchor="middle">12:00</text>
<text x="280" y="226" font-family="Space Mono,monospace" font-size="11" fill="#c9dceb" text-anchor="middle">18:00</text>
<text x="384" y="226" font-family="Space Mono,monospace" font-size="11" fill="#ff6b35" text-anchor="middle">02:00</text>
<text x="488" y="226" font-family="Space Mono,monospace" font-size="11" fill="#c9dceb" text-anchor="middle">08:00</text>
<text x="592" y="226" font-family="Space Mono,monospace" font-size="11" fill="#c9dceb" text-anchor="middle">14:00</text>
</svg>
<div style="left:6%;top:72%;width:36%;height:13%;background:#152c49;border-left:4px solid #38a3d1"></div>
<div style="left:8.5%;top:75%;width:32%;font:1.05cqw/1.5 'Space Mono';color:#f1f6fa">PRESSURE TREND: FALLING RAPIDLY<br>WIND DIRECTION: SW → WSW</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s05", layoutLabel: "Rainfall Gauge Bars", title: "Catchment Totals",
        html: `<div class="s" style="background:#f1f6fa">
<div style="left:6%;top:8%;width:88%;font:1.05cqw/1 'Space Mono';color:#b81d24;letter-spacing:.18em">05 · 24-HOUR RAINFALL ACCUMULATION</div>
<div style="left:6%;top:13.5%;width:88%;font:3.4cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">CATCHMENT GAUGE TOTALS (MM)</div>
<div style="left:6%;top:30%;width:22%;font:1.4cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">COASTAL BELT</div>
<div style="left:30%;top:29%;width:54%;height:7%;background:#d8e3ed"></div>
<div style="left:30%;top:29%;width:48%;height:7%;background:#b81d24"></div>
<div style="left:86%;top:30%;width:8%;font:1.25cqw/1 'Space Mono';font-weight:700;color:#b81d24;text-align:right">112 mm</div>
<div style="left:6%;top:45%;width:22%;font:1.4cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">VALLEY BASIN</div>
<div style="left:30%;top:44%;width:54%;height:7%;background:#d8e3ed"></div>
<div style="left:30%;top:44%;width:36%;height:7%;background:#ff6b35"></div>
<div style="left:86%;top:45%;width:8%;font:1.25cqw/1 'Space Mono';font-weight:700;color:#0b192c;text-align:right">84 mm</div>
<div style="left:6%;top:60%;width:22%;font:1.4cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">NORTHERN HILLS</div>
<div style="left:30%;top:59%;width:54%;height:7%;background:#d8e3ed"></div>
<div style="left:30%;top:59%;width:26%;height:7%;background:#e09f24"></div>
<div style="left:86%;top:60%;width:8%;font:1.25cqw/1 'Space Mono';font-weight:700;color:#0b192c;text-align:right">58 mm</div>
<div style="left:6%;top:75%;width:22%;font:1.4cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">INLAND PLATEAU</div>
<div style="left:30%;top:74%;width:54%;height:7%;background:#d8e3ed"></div>
<div style="left:30%;top:74%;width:15%;height:7%;background:#38a3d1"></div>
<div style="left:86%;top:75%;width:8%;font:1.25cqw/1 'Space Mono';font-weight:700;color:#0b192c;text-align:right">31 mm</div>
<div style="left:30%;top:86%;width:54%;border-top:1px solid #0b192c44;padding-top:.8cqw;font:.95cqw/1 'Space Mono';color:#4b627a">FLOOD THRESHOLD: 75 MM / 24H · DASHED AT COASTAL GAUGES</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s06", layoutLabel: "Hourly Timeline", title: "Peak Impact Window",
        html: `<div class="s" style="background:#0b192c">
<div style="left:6%;top:8%;width:88%;font:1.05cqw/1 'Space Mono';color:#38a3d1;letter-spacing:.18em">06 · OVERNIGHT IMPACT TIMELINE</div>
<div style="left:6%;top:13.5%;width:88%;font:3.4cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa">TRACKING THE SQUALL LINE</div>
<div style="left:6%;top:28%;width:88%;height:13%;background:#152c49;border-left:6px solid #38a3d1"></div>
<div style="left:9%;top:32%;width:12%;font:1.6cqw/1 'Space Mono';font-weight:700;color:#38a3d1">18:00</div>
<div style="left:23%;top:32%;width:48%;font:1.55cqw/1 'Inter';font-weight:600;color:#f1f6fa">Outer rainbands make coastal landfall</div>
<div style="left:74%;top:32.5%;width:17%;font:1.2cqw/1 'Space Mono';color:#c9dceb;text-align:right">GUST 28 km/h</div>
<div style="left:6%;top:43.5%;width:88%;height:13%;background:#152c49;border-left:6px solid #ff6b35"></div>
<div style="left:9%;top:47.5%;width:12%;font:1.6cqw/1 'Space Mono';font-weight:700;color:#ff6b35">22:00</div>
<div style="left:23%;top:47.5%;width:48%;font:1.55cqw/1 'Inter';font-weight:600;color:#f1f6fa">Heavy squall line &amp; lightning peak</div>
<div style="left:74%;top:48%;width:17%;font:1.2cqw/1 'Space Mono';color:#ff6b35;text-align:right">GUST 65 km/h</div>
<div style="left:6%;top:59%;width:88%;height:13%;background:#3a1720;border-left:6px solid #b81d24"></div>
<div style="left:9%;top:63%;width:12%;font:1.6cqw/1 'Space Mono';font-weight:700;color:#ff6b35">02:00</div>
<div style="left:23%;top:63%;width:48%;font:1.55cqw/1 'Inter';font-weight:700;color:#ffffff">Flash-flood risk across low bridges</div>
<div style="left:74%;top:63.5%;width:17%;font:1.2cqw/1 'Space Mono';color:#ffffff;text-align:right">PEAK 92 km/h</div>
<div style="left:6%;top:74.5%;width:88%;height:13%;background:#152c49;border-left:6px solid #1e6b52"></div>
<div style="left:9%;top:78.5%;width:12%;font:1.6cqw/1 'Space Mono';font-weight:700;color:#6fd4b2">07:00</div>
<div style="left:23%;top:78.5%;width:48%;font:1.55cqw/1 'Inter';font-weight:600;color:#f1f6fa">System clears east; bright breaks emerge</div>
<div style="left:74%;top:79%;width:17%;font:1.2cqw/1 'Space Mono';color:#6fd4b2;text-align:right">GUST 22 km/h</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s07", layoutLabel: "Safety Protocol Split", title: "Public Advisory",
        html: `<div class="s" style="background:#f1f6fa">
<div style="left:6%;top:8%;width:88%;font:1.05cqw/1 'Space Mono';color:#0b192c;letter-spacing:.18em">07 · CITIZEN SAFETY GUIDANCE</div>
<div style="left:6%;top:19%;width:42%;height:68%;background:#0b192c"></div>
<div style="left:6%;top:19%;width:42%;height:2%;background:#b81d24"></div>
<div style="left:10%;top:27%;width:34%;font:2.6cqw/1 'Roboto Condensed';font-weight:700;color:#ff6b35">AVOID TONIGHT</div>
<div style="left:10%;top:40%;width:34%;font:1.3cqw/1.95 'Inter';color:#f1f6fa">• Flooded drifts &amp; low-water bridges<br>• Exposed coastal piers &amp; breakwaters<br>• Parking beneath tall mature trees<br>• Unessential night highway travel</div>
<div style="left:52%;top:19%;width:42%;height:68%;background:#1e6b52"></div>
<div style="left:52%;top:19%;width:42%;height:2%;background:#ffffff"></div>
<div style="left:56%;top:27%;width:34%;font:2.6cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa">PREPARE NOW</div>
<div style="left:56%;top:40%;width:34%;font:1.3cqw/1.95 'Inter';color:#f1f6fa">• Charge torches, phones &amp; backup power<br>• Clear gutters &amp; balcony storm drains<br>• Secure loose outdoor furniture<br>• Save municipal emergency line: 10177</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s08", layoutLabel: "Marine Swell Table", title: "Coastal Conditions",
        html: `<div class="s" style="background:#183354">
<div style="left:6%;top:9%;width:88%;font:1.05cqw/1 'Space Mono';color:#38a3d1;letter-spacing:.18em">08 · SEA STATE &amp; TIDE TELEMETRY</div>
<div style="left:6%;top:24%;width:27%;height:56%;background:#0b192c;border-top:5px solid #ff6b35"></div>
<div style="left:9%;top:34%;width:21%;font:4.8cqw/1 'Roboto Condensed';font-weight:700;color:#ff6b35">5.2m</div>
<div style="left:9%;top:55%;width:21%;font:1.25cqw/1.5 'Inter';color:#c9dceb">Peak SW swell height across offshore buoys</div>
<div style="left:36.5%;top:24%;width:27%;height:56%;background:#0b192c;border-top:5px solid #38a3d1"></div>
<div style="left:39.5%;top:34%;width:21%;font:4.8cqw/1 'Roboto Condensed';font-weight:700;color:#38a3d1">15s</div>
<div style="left:39.5%;top:55%;width:21%;font:1.25cqw/1.5 'Inter';color:#c9dceb">Primary wave period pushing strong rip currents</div>
<div style="left:67%;top:24%;width:27%;height:56%;background:#0b192c;border-top:5px solid #f1f6fa"></div>
<div style="left:70%;top:34%;width:21%;font:4.8cqw/1 'Roboto Condensed';font-weight:700;color:#f1f6fa">03:42</div>
<div style="left:70%;top:55%;width:21%;font:1.25cqw/1.5 'Inter';color:#c9dceb">Next spring high tide (2.05m above chart datum)</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s09", layoutLabel: "Station Readings", title: "Regional Temps",
        html: `<div class="s" style="background:#f1f6fa">
<div style="left:6%;top:8%;width:88%;font:1.05cqw/1 'Space Mono';color:#0b192c;letter-spacing:.18em">09 · OBSERVATION STATIONS</div>
<div style="left:6%;top:14%;width:88%;font:3.4cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">PROVINCIAL CITY SNAPSHOT</div>
<div style="left:6%;top:28%;width:88%;height:1px;background:#0b192c"></div>
<div style="left:6%;top:32%;width:28%;font:1.45cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">JOHANNESBURG</div>
<div style="left:36%;top:32.5%;width:16%;font:1.25cqw/1 'Space Mono';color:#0b192c">11° / 21°</div>
<div style="left:55%;top:32.5%;width:39%;font:1.25cqw/1 'Inter';color:#4b627a;text-align:right">Scattered late storms · 14 mm</div>
<div style="left:6%;top:43%;width:88%;height:1px;background:#0b192c22"></div>
<div style="left:6%;top:47%;width:28%;font:1.45cqw/1 'Roboto Condensed';font-weight:700;color:#b81d24">CAPE TOWN</div>
<div style="left:36%;top:47.5%;width:16%;font:1.25cqw/1 'Space Mono';color:#b81d24">13° / 19°</div>
<div style="left:55%;top:47.5%;width:39%;font:1.25cqw/1 'Inter';font-weight:700;color:#b81d24;text-align:right">Gale showers · 85 mm · Level 4</div>
<div style="left:6%;top:58%;width:88%;height:1px;background:#0b192c22"></div>
<div style="left:6%;top:62%;width:28%;font:1.45cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">DURBAN</div>
<div style="left:36%;top:62.5%;width:16%;font:1.25cqw/1 'Space Mono';color:#0b192c">19° / 25°</div>
<div style="left:55%;top:62.5%;width:39%;font:1.25cqw/1 'Inter';color:#4b627a;text-align:right">Humid &amp; windy · 22 mm</div>
<div style="left:6%;top:73%;width:88%;height:1px;background:#0b192c22"></div>
<div style="left:6%;top:77%;width:28%;font:1.45cqw/1 'Roboto Condensed';font-weight:700;color:#0b192c">BLOEMFONTEIN</div>
<div style="left:36%;top:77.5%;width:16%;font:1.25cqw/1 'Space Mono';color:#0b192c">08° / 22°</div>
<div style="left:55%;top:77.5%;width:39%;font:1.25cqw/1 'Inter';color:#4b627a;text-align:right">Clear &amp; crisp breeze · 00 mm</div>
</div>` },
      { id: "pres-idea-63-storm-radar-s10", layoutLabel: "Broadcast Sign-Off", title: "Weather Desk Live",
        html: `<div class="s" style="background:#0b192c">
<div style="left:0%;top:76%;width:100%;height:24%;background:#ff6b35"></div>
<div style="left:6%;top:22%;width:88%;font:7.6cqw/.92 'Roboto Condensed';font-weight:700;color:#f1f6fa">NEXT UPDATE<br><span style="color:#38a3d1">22:00 LIVE.</span></div>
<div style="left:6%;top:84%;width:88%;font:1.2cqw/1 'Space Mono';color:#0b192c">EMERGENCY DESK: 10177 · [WEATHER@NETWORK.CO.ZA] · @LIVEWEATHER</div>
</div>` }
    ]
  },

  /* 64. COASTAL TIDE — Marine Meteorology & Daylight Sun Almanac */
  {
    id: "pres-idea-64-coastal-tide",
    code: "64",
    name: "Coastal Tide",
    fullLabel: "64. Coastal Tide",
    bg: "#e7f1f2",
    accent: "#007a8c",
    fontFamily: "'Outfit'",
    slides: [
      { id: "pres-idea-64-coastal-tide-s01", layoutLabel: "Horizon Bands Cover", title: "Coastal Tide — Almanac",
        html: `<div class="s" style="background:#e7f1f2"><div style="left:0%;top:58%;width:100%;height:14%;background:#6cc4cf"></div><div style="left:0%;top:72%;width:100%;height:14%;background:#007a8c"></div><div style="left:0%;top:86%;width:100%;height:14%;background:#083d4a"></div><div style="left:70%;top:18%;width:18%;height:32%;background:#f2b138;border-radius:50%"></div><div style="left:6%;top:14%;width:58%;font:1.1cqw/1 'Space Mono';color:#007a8c;letter-spacing:.22em">HARBOUR &amp; BEACH FORECAST · [DATE]</div><div style="left:6%;top:25%;width:60%;font:6.8cqw/.96 'Outfit';font-weight:700;color:#083d4a">Sun, Wind<br>&amp; Tide Guide</div></div>` },
      { id: "pres-idea-64-coastal-tide-s02", layoutLabel: "UV & Sun Dial", title: "Solar & UV Index",
        html: `<div class="s" style="background:#083d4a"><div style="left:6%;top:10%;width:88%;font:1.1cqw/1 'Space Mono';color:#6cc4cf">02 · SUN &amp; UV ADVISORY</div><div style="left:6%;top:26%;width:27%;height:52%;background:#f2b138;border-radius:1cqw"></div><div style="left:9%;top:36%;width:21%;font:5.2cqw/1 'Outfit';font-weight:700;color:#083d4a">UV 9</div><div style="left:9%;top:57%;width:21%;font:1.2cqw/1.4 'Inter';color:#083d4a">Very High · SPF 50+</div><div style="left:36.5%;top:26%;width:27%;height:52%;background:#007a8c;border-radius:1cqw"></div><div style="left:39.5%;top:36%;width:21%;font:4cqw/1 'Outfit';font-weight:700;color:#e7f1f2">05:48</div><div style="left:39.5%;top:57%;width:21%;font:1.2cqw/1.4 'Inter';color:#e7f1f2">First light sunrise</div><div style="left:67%;top:26%;width:27%;height:52%;background:#6cc4cf;border-radius:1cqw"></div><div style="left:70%;top:36%;width:21%;font:4cqw/1 'Outfit';font-weight:700;color:#083d4a">19:52</div><div style="left:70%;top:57%;width:21%;font:1.2cqw/1.4 'Inter';color:#083d4a">Sunset golden hour</div></div>` },
      { id: "pres-idea-64-coastal-tide-s03", layoutLabel: "Tide Curve Bars", title: "Tidal Chart",
        html: `<div class="s" style="background:#e7f1f2"><div style="left:6%;top:8%;width:88%;font:3.2cqw/1 'Outfit';font-weight:700;color:#083d4a">24-hour harbour tide height (m)</div><div style="left:6%;top:84%;width:88%;height:2px;background:#083d4a"></div><div style="left:10%;top:64%;width:12%;height:20%;background:#6cc4cf"></div><div style="left:10%;top:57%;width:12%;font:1.2cqw/1 'Space Mono';color:#083d4a;text-align:center">0.4m</div><div style="left:28%;top:28%;width:12%;height:56%;background:#007a8c"></div><div style="left:28%;top:21%;width:12%;font:1.2cqw/1 'Space Mono';color:#007a8c;text-align:center">1.9m HI</div><div style="left:46%;top:66%;width:12%;height:18%;background:#6cc4cf"></div><div style="left:46%;top:59%;width:12%;font:1.2cqw/1 'Space Mono';color:#083d4a;text-align:center">0.3m</div><div style="left:64%;top:32%;width:12%;height:52%;background:#083d4a"></div><div style="left:64%;top:25%;width:12%;font:1.2cqw/1 'Space Mono';color:#083d4a;text-align:center">1.8m HI</div><div style="left:82%;top:62%;width:12%;height:22%;background:#6cc4cf"></div><div style="left:10%;top:87%;width:12%;font:1.05cqw/1 'Space Mono';color:#083d4a;text-align:center">00:30</div><div style="left:28%;top:87%;width:12%;font:1.05cqw/1 'Space Mono';color:#083d4a;text-align:center">06:45</div><div style="left:46%;top:87%;width:12%;font:1.05cqw/1 'Space Mono';color:#083d4a;text-align:center">13:05</div><div style="left:64%;top:87%;width:12%;font:1.05cqw/1 'Space Mono';color:#083d4a;text-align:center">19:20</div><div style="left:82%;top:87%;width:12%;font:1.05cqw/1 'Space Mono';color:#083d4a;text-align:center">23:55</div></div>` },
      { id: "pres-idea-64-coastal-tide-s04", layoutLabel: "Water Temp Plate", title: "Ocean Conditions",
        html: `<div class="s" style="background:#007a8c"><div style="left:6%;top:20%;width:88%;font:14cqw/.88 'Outfit';font-weight:700;color:#e7f1f2">21.5°C</div><div style="left:6%;top:66%;width:68%;font:1.9cqw/1.35 'Inter';color:#e7f1f2">Surface sea temperature · Visibility 8–10m · Light offshore SE breeze at 14 knots.</div></div>` },
      { id: "pres-idea-64-coastal-tide-s05", layoutLabel: "Beach Flag Matrix", title: "Lifeguard Status",
        html: `<div class="s" style="background:#ffffff"><div style="left:6%;top:10%;width:88%;font:3.2cqw/1 'Outfit';font-weight:700;color:#083d4a">Flag ratings along 4 bays</div><div style="left:6%;top:28%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#083d4a">MAIN BAY ........... GREEN · SAFE SWIM<br>NORTH REEF ......... AMBER · MODERATE RIP<br>LAGOON COVE ........ GREEN · FAMILY CALM<br>POINT BREAK ........ RED · EXPERIENCED SURFERS</div></div>` },
      { id: "pres-idea-64-coastal-tide-s06", layoutLabel: "Wind Compass Split", title: "Breeze Shifts",
        html: `<div class="s" style="background:#e7f1f2"><div style="left:6%;top:24%;width:42%;border-top:4px solid #f2b138;padding-top:1.4cqw;font:3.4cqw/1 'Outfit';font-weight:700;color:#083d4a">MORNING · NE<br><span style="font-size:1.3cqw;font-family:'Inter';font-weight:400">09 knots · Glassy water for paddlers</span></div><div style="left:52%;top:24%;width:42%;border-top:4px solid #007a8c;padding-top:1.4cqw;font:3.4cqw/1 'Outfit';font-weight:700;color:#007a8c">AFTERNOON · SE<br><span style="font-size:1.3cqw;font-family:'Inter';font-weight:400;color:#083d4a">18 knots · Prime sailing &amp; kite window</span></div></div>` },
      { id: "pres-idea-64-coastal-tide-s07", layoutLabel: "Air Quality Bar", title: "Coastal Air Index",
        html: `<div class="s" style="background:#083d4a"><div style="left:6%;top:18%;width:84%;font:4.2cqw/1.15 'Outfit';font-weight:700;color:#e7f1f2">AQI 18 — Excellent maritime air quality with low pollen &amp; clean humidity (62%).</div></div>` },
      { id: "pres-idea-64-coastal-tide-s08", layoutLabel: "Small Craft Advisory", title: "Vessel Notice",
        html: `<div class="s" style="background:#f2b138"><div style="left:6%;top:24%;width:84%;font:4cqw/1.15 'Outfit';font-weight:700;color:#083d4a">Small craft caution after 15:30 as gusts touch 26 knots near harbour mouth.</div></div>` },
      { id: "pres-idea-64-coastal-tide-s09", layoutLabel: "Moon Phase Strip", title: "Lunar Tide Driver",
        html: `<div class="s" style="background:#e7f1f2"><div style="left:6%;top:24%;width:88%;font:1.35cqw/2.1 'Space Mono';color:#083d4a">PHASE: WAXING GIBBOUS (82% ILLUMINATED)<br>SPRING TIDE PEAK: FRIDAY 07:12<br>EST. WATER CLARITY: HIGH</div></div>` },
      { id: "pres-idea-64-coastal-tide-s10", layoutLabel: "Almanac Close", title: "Coast Guard Feed",
        html: `<div class="s" style="background:#083d4a"><div style="left:6%;top:26%;width:88%;font:6.4cqw/.96 'Outfit';font-weight:700;color:#6cc4cf">Fair winds &amp;<br><span style="color:#e7f1f2">safe tides.</span></div><div style="left:6%;top:74%;width:88%;font:1.15cqw/1 'Space Mono';color:#f2b138">VHF CH 16 · NSRI EMERGENCY: 082 911</div></div>` }
    ]
  },

  /* 65. SPRINGBOK RUGBY — Test Match & Tournament Broadcast Deck */
  {
    id: "pres-idea-65-rugby-test",
    code: "65",
    name: "Test Match Rugby",
    fullLabel: "65. Test Match Rugby",
    bg: "#0a2f22",
    accent: "#f4b400",
    fontFamily: "'Anton'",
    slides: [
      { id: "pres-idea-65-rugby-test-s01", layoutLabel: "Split Jersey Cover", title: "Test Match Rugby — Cover",
        html: `<div class="s" style="background:#0a2f22">
<div style="left:0%;top:0%;width:100%;height:9%;background:#f4b400"></div>
<div style="left:5%;top:2.4%;width:90%;font:1.9cqw/1 'Anton';color:#0a2f22;letter-spacing:.26em">INTERNATIONAL TEST SERIES · 2027</div>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 500" preserveAspectRatio="xMidYMid meet" style="position:absolute;left:61%;top:16%;width:33%;height:68%;pointer-events:none">
<rect x="20" y="20" width="380" height="460" fill="none" stroke="#f4b400" stroke-opacity="0.35" stroke-width="2"/>
<line x1="20" y1="90" x2="400" y2="90" stroke="#ffffff" stroke-opacity="0.28" stroke-width="2"/>
<line x1="20" y1="250" x2="400" y2="250" stroke="#f4b400" stroke-opacity="0.55" stroke-width="2.5"/>
<line x1="20" y1="410" x2="400" y2="410" stroke="#ffffff" stroke-opacity="0.28" stroke-width="2"/>
<line x1="175" y1="20" x2="175" y2="90" stroke="#f4b400" stroke-width="4"/>
<line x1="245" y1="20" x2="245" y2="90" stroke="#f4b400" stroke-width="4"/>
<line x1="175" y1="54" x2="245" y2="54" stroke="#f4b400" stroke-width="4"/>
<circle cx="210" cy="250" r="32" fill="none" stroke="#f4b400" stroke-opacity="0.45" stroke-width="2"/>
<text x="210" y="458" font-family="Space Mono,monospace" font-size="13" fill="#e6f0ec" text-anchor="middle">TRY ZONE · 22M · HALFWAY</text>
</svg>
<div style="left:5%;top:22%;width:54%;font:11.5cqw/.88 'Anton';color:#ffffff">RUGBY<br><span style="color:#f4b400">MATCHDAY</span></div>
<div style="left:5%;top:76%;width:52%;border-top:2px solid #f4b400;padding-top:1.2cqw;font:1.35cqw/1 'Archivo';font-weight:800;color:#e6f0ec">SAT 14 AUG · 17:05 · [ELLIS PARK / STADIUM]</div>
</div>` },
      { id: "pres-idea-65-rugby-test-s02", layoutLabel: "Pack Weight Plate", title: "Forwards Battle",
        html: `<div class="s" style="background:#f5f2e8">
<div style="left:6%;top:9%;width:88%;font:1.05cqw/1 'Space Mono';color:#0a2f22;letter-spacing:.18em">02 · FORWARD PACK COMPARISON</div>
<div style="left:6%;top:15%;width:88%;font:3.4cqw/1 'Anton';color:#0a2f22">SCRUM &amp; PACK WEIGHT</div>
<div style="left:6%;top:30%;width:42%;height:52%;background:#0a2f22"></div>
<div style="left:10%;top:39%;width:34%;font:1.05cqw/1 'Space Mono';color:#f4b400">HOME PACK (FORWARDS 1–8)</div>
<div style="left:10%;top:46%;width:34%;font:6.4cqw/1 'Anton';color:#f4b400">928 KG</div>
<div style="left:10%;top:65%;width:34%;height:3.6%;background:#1f5c45"></div>
<div style="left:10%;top:65%;width:32%;height:3.6%;background:#f4b400"></div>
<div style="left:10%;top:72%;width:34%;font:1.15cqw/1 'Space Mono';color:#ffffff">94% SCRUM WIN RATE</div>
<div style="left:52%;top:30%;width:42%;height:52%;background:#d8d3c4"></div>
<div style="left:56%;top:39%;width:34%;font:1.05cqw/1 'Space Mono';color:#0a2f22">VISITING PACK (FORWARDS 1–8)</div>
<div style="left:56%;top:46%;width:34%;font:6.4cqw/1 'Anton';color:#0a2f22">896 KG</div>
<div style="left:56%;top:65%;width:34%;height:3.6%;background:#bfb9a6"></div>
<div style="left:56%;top:65%;width:29.5%;height:3.6%;background:#0a2f22"></div>
<div style="left:56%;top:72%;width:34%;font:1.15cqw/1 'Space Mono';color:#0a2f22">88% SCRUM WIN RATE</div>
</div>` },
      { id: "pres-idea-65-rugby-test-s03", layoutLabel: "Head-to-Head Stats", title: "Season Averages",
        html: `<div class="s" style="background:#0a2f22">
<div style="left:6%;top:9%;width:88%;font:1.05cqw/1 'Space Mono';color:#f4b400;letter-spacing:.18em">03 · HEAD-TO-HEAD TEST METRICS</div>
<div style="left:6%;top:24%;width:16%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#f4b400">54%</div>
<div style="left:24%;top:24.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:24%;top:24.5%;width:14%;height:4.2%;background:#f4b400"></div>
<div style="left:50%;top:24.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:50%;top:24.5%;width:12%;height:4.2%;background:#e6f0ec"></div>
<div style="left:78%;top:24%;width:16%;font:1.4cqw/1 'Space Mono';color:#e6f0ec;text-align:right">46%</div>
<div style="left:24%;top:20%;width:52%;font:.95cqw/1 'Space Mono';color:#e6f0ec;text-align:center">POSSESSION</div>
<div style="left:6%;top:42%;width:16%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#f4b400">91%</div>
<div style="left:24%;top:42.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:24%;top:42.5%;width:23.6%;height:4.2%;background:#f4b400"></div>
<div style="left:50%;top:42.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:50%;top:42.5%;width:22.3%;height:4.2%;background:#e6f0ec"></div>
<div style="left:78%;top:42%;width:16%;font:1.4cqw/1 'Space Mono';color:#e6f0ec;text-align:right">86%</div>
<div style="left:24%;top:38%;width:52%;font:.95cqw/1 'Space Mono';color:#e6f0ec;text-align:center">LINEOUT ACCURACY</div>
<div style="left:6%;top:60%;width:16%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#f4b400">89%</div>
<div style="left:24%;top:60.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:24%;top:60.5%;width:23.1%;height:4.2%;background:#f4b400"></div>
<div style="left:50%;top:60.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:50%;top:60.5%;width:21.8%;height:4.2%;background:#e6f0ec"></div>
<div style="left:78%;top:60%;width:16%;font:1.4cqw/1 'Space Mono';color:#e6f0ec;text-align:right">84%</div>
<div style="left:24%;top:56%;width:52%;font:.95cqw/1 'Space Mono';color:#e6f0ec;text-align:center">TACKLE COMPLETION</div>
<div style="left:6%;top:78%;width:16%;font:1.4cqw/1 'Space Mono';font-weight:700;color:#f4b400">31.4</div>
<div style="left:24%;top:78.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:24%;top:78.5%;width:20.4%;height:4.2%;background:#f4b400"></div>
<div style="left:50%;top:78.5%;width:26%;height:4.2%;background:#184a38"></div>
<div style="left:50%;top:78.5%;width:16.1%;height:4.2%;background:#e6f0ec"></div>
<div style="left:78%;top:78%;width:16%;font:1.4cqw/1 'Space Mono';color:#e6f0ec;text-align:right">24.8</div>
<div style="left:24%;top:74%;width:52%;font:.95cqw/1 'Space Mono';color:#e6f0ec;text-align:center">POINTS PER TEST</div>
</div>` },
      { id: "pres-idea-65-rugby-test-s04", layoutLabel: "Match Clock Stat", title: "Defensive Wall",
        html: `<div class="s" style="background:#f4b400"><div style="left:6%;top:10%;width:88%;font:1.05cqw/1 'Space Mono';color:#0a2f22;letter-spacing:.2em">04 · DEFENSIVE INTENSITY</div><div style="left:6%;top:22%;width:88%;font:15cqw/.88 'Anton';color:#0a2f22">184</div><div style="left:6%;top:68%;width:72%;font:2cqw/1.3 'Archivo';font-weight:800;color:#0a2f22">Dominant tackles made across the last three test victories.</div></div>` },
      { id: "pres-idea-65-rugby-test-s05", layoutLabel: "Scoring Timeline", title: "80-Minute Phases",
        html: `<div class="s" style="background:#0a2f22">
<div style="left:6%;top:10%;width:88%;font:1.05cqw/1 'Space Mono';color:#f4b400;letter-spacing:.18em">05 · POINTS SCORED BY MATCH QUARTER</div>
<div style="left:6%;top:28%;width:88%;height:14%;background:#154736"></div>
<div style="left:6%;top:28%;width:24%;height:14%;background:#f4b400"></div>
<div style="left:30%;top:28%;width:22%;height:14%;background:#ffffff"></div>
<div style="left:52%;top:28%;width:20%;height:14%;background:#f4b400"></div>
<div style="left:72%;top:28%;width:22%;height:14%;background:#d84315"></div>
<div style="left:6%;top:47%;width:24%;font:1.2cqw/1.5 'Space Mono';color:#f4b400">0–20 MIN<br>22% PTS</div>
<div style="left:30%;top:47%;width:22%;font:1.2cqw/1.5 'Space Mono';color:#ffffff">20–40 MIN<br>24% PTS</div>
<div style="left:52%;top:47%;width:20%;font:1.2cqw/1.5 'Space Mono';color:#f4b400">40–60 MIN<br>19% PTS</div>
<div style="left:72%;top:47%;width:22%;font:1.2cqw/1.5 'Space Mono';color:#ff9b7d">BOMB SQUAD<br>35% PTS</div>
</div>` },
      { id: "pres-idea-65-rugby-test-s06", layoutLabel: "Fixture Card", title: "Tour Schedule",
        html: `<div class="s" style="background:#f5f2e8">
<div style="left:6%;top:10%;width:88%;font:3.4cqw/1 'Anton';color:#0a2f22">HOME TEST WINDOW</div>
<div style="left:6%;top:28%;width:88%;height:15%;background:#0a2f22;border-left:8px solid #f4b400"></div>
<div style="left:10%;top:33%;width:24%;font:1.5cqw/1 'Anton';color:#f4b400">TEST 01 · SAT 14 AUG</div>
<div style="left:36%;top:33%;width:40%;font:1.6cqw/1 'Anton';color:#ffffff">PRETORIA — LOFTUS VERSFELD</div>
<div style="left:78%;top:33.5%;width:13%;font:1.2cqw/1 'Space Mono';color:#f4b400;text-align:right">17:05</div>
<div style="left:6%;top:47%;width:88%;height:15%;background:#e8e3d5;border-left:8px solid #0a2f22"></div>
<div style="left:10%;top:52%;width:24%;font:1.5cqw/1 'Anton';color:#0a2f22">TEST 02 · SAT 21 AUG</div>
<div style="left:36%;top:52%;width:40%;font:1.6cqw/1 'Anton';color:#0a2f22">CAPE TOWN — DHL STADIUM</div>
<div style="left:78%;top:52.5%;width:13%;font:1.2cqw/1 'Space Mono';color:#0a2f22;text-align:right">17:05</div>
<div style="left:6%;top:66%;width:88%;height:15%;background:#e8e3d5;border-left:8px solid #0a2f22"></div>
<div style="left:10%;top:71%;width:24%;font:1.5cqw/1 'Anton';color:#0a2f22">TEST 03 · SAT 28 AUG</div>
<div style="left:36%;top:71%;width:40%;font:1.6cqw/1 'Anton';color:#0a2f22">DURBAN — KINGS PARK</div>
<div style="left:78%;top:71.5%;width:13%;font:1.2cqw/1 'Space Mono';color:#0a2f22;text-align:right">15:00</div>
</div>` },
      { id: "pres-idea-65-rugby-test-s07", layoutLabel: "Coaching Quote", title: "Captain’s Brief",
        html: `<div class="s" style="background:#0a2f22"><div style="left:8%;top:28%;width:84%;font:4.2cqw/1.15 'Anton';color:#ffffff">“SET-PIECE FIRST.<br><span style="color:#f4b400">NO SHORTCUTS</span> IN THE FINAL TWENTY.”</div><div style="left:8%;top:68%;width:60%;font:1.15cqw/1 'Space Mono';color:#e6f0ec">— [CAPTAIN NAME], TEST MATCH PRESSER</div></div>` },
      { id: "pres-idea-65-rugby-test-s08", layoutLabel: "Key Matchup", title: "Halfback Duel",
        html: `<div class="s" style="background:#f5f2e8">
<div style="left:6%;top:10%;width:88%;font:3.2cqw/1 'Anton';color:#0a2f22">HALFBACK CONTROL DUEL</div>
<div style="left:6%;top:26%;width:42%;height:56%;background:#0a2f22;border-top:6px solid #f4b400"></div>
<div style="left:10%;top:36%;width:34%;font:3.2cqw/1 'Anton';color:#f4b400">NO. 9 · [NAME]</div>
<div style="left:10%;top:50%;width:34%;font:1.3cqw/1.85 'Archivo';color:#ffffff">Box-kick accuracy: 92%<br>Avg ruck delivery: 2.8s<br>14 tactical kicks / test</div>
<div style="left:52%;top:26%;width:42%;height:56%;background:#ffffff;border-top:6px solid #0a2f22"></div>
<div style="left:56%;top:36%;width:34%;font:3.2cqw/1 'Anton';color:#0a2f22">NO. 10 · [NAME]</div>
<div style="left:56%;top:50%;width:34%;font:1.3cqw/1.85 'Archivo';color:#0a2f22">Goal kicking: 88%<br>Territory gain: 410m / test<br>Line-break assists: 2.4</div>
</div>` },
      { id: "pres-idea-65-rugby-test-s09", layoutLabel: "Broadcast Tiers", title: "Stadium Hospitality",
        html: `<div class="s" style="background:#0a2f22">
<div style="left:6%;top:10%;width:88%;font:3.2cqw/1 'Anton';color:#ffffff">STADIUM HOSPITALITY SUITES</div>
<div style="left:6%;top:26%;width:42%;height:54%;background:#f4b400"></div>
<div style="left:10%;top:36%;width:34%;font:2.8cqw/1 'Anton';color:#0a2f22">SUITE BOX · R[00 000]</div>
<div style="left:10%;top:51%;width:34%;font:1.25cqw/1.8 'Archivo';font-weight:700;color:#0a2f22">16 private balcony seats<br>Pre-match dining &amp; bar<br>Dedicated VIP parking bay</div>
<div style="left:52%;top:26%;width:42%;height:54%;border:2px solid #f4b400"></div>
<div style="left:56%;top:36%;width:34%;font:2.8cqw/1 'Anton';color:#ffffff">SIDELINE · R[0 000]</div>
<div style="left:56%;top:51%;width:34%;font:1.25cqw/1.8 'Archivo';color:#e6f0ec">Halfway line reserve seat<br>Hospitality lounge access<br>Official test programme</div>
</div>` },
      { id: "pres-idea-65-rugby-test-s10", layoutLabel: "Kickoff Close", title: "Live Coverage",
        html: `<div class="s" style="background:#0a2f22"><div style="left:6%;top:24%;width:88%;font:9.6cqw/.9 'Anton';color:#f4b400">KICKOFF<br><span style="color:#ffffff">17:05.</span></div><div style="left:6%;top:76%;width:88%;font:1.3cqw/1 'Space Mono';color:#e6f0ec">[TICKETS@UNION.CO.ZA] · GATE OPEN 14:00</div></div>` }
    ]
  },

  /* 66. CRICKET TOURNAMENT — T20 Franchise & Scorecard Presentation */
  {
    id: "pres-idea-66-cricket-t20",
    code: "66",
    name: "Cricket T20",
    fullLabel: "66. Cricket T20",
    bg: "#103a2a",
    accent: "#ff8c00",
    fontFamily: "'Archivo Black'",
    slides: [
      { id: "pres-idea-66-cricket-t20-s01", layoutLabel: "Pitch Strip Cover", title: "Cricket T20 — Cover",
        html: `<div class="s" style="background:#103a2a"><div style="left:68%;top:0%;width:18%;height:100%;background:#d9c29c"></div><div style="left:75.5%;top:12%;width:3%;height:2%;background:#ffffff"></div><div style="left:75.5%;top:86%;width:3%;height:2%;background:#ffffff"></div><div style="left:6%;top:14%;width:56%;font:1.1cqw/1 'Space Mono';color:#ff8c00;letter-spacing:.2em">T20 FRANCHISE SEASON · 2027</div><div style="left:6%;top:28%;width:58%;font:7.4cqw/.92 'Archivo Black';color:#f7f5ee">POWER<br>PLAY<br>SERIES</div><div style="left:6%;top:78%;width:56%;font:1.3cqw/1 'Archivo';color:#d2e6dd">20 overs · 6 cities · Live broadcast scorecard deck</div></div>` },
      { id: "pres-idea-66-cricket-t20-s02", layoutLabel: "Run-Rate Manhattan", title: "Overs Breakdown",
        html: `<div class="s" style="background:#f7f5ee"><div style="left:6%;top:8%;width:88%;font:3.2cqw/1 'Archivo Black';color:#103a2a">RUNS PER PHASE</div><div style="left:6%;top:84%;width:88%;height:2px;background:#103a2a"></div><div style="left:12%;top:46%;width:20%;height:38%;background:#103a2a"></div><div style="left:12%;top:39%;width:20%;font:2cqw/1 'Archivo Black';color:#103a2a;text-align:center">58 / 1</div><div style="left:12%;top:87%;width:20%;font:1.1cqw/1 'Space Mono';color:#103a2a;text-align:center">OV 1–6</div><div style="left:40%;top:34%;width:20%;height:50%;background:#1c664a"></div><div style="left:40%;top:27%;width:20%;font:2cqw/1 'Archivo Black';color:#103a2a;text-align:center">74 / 2</div><div style="left:40%;top:87%;width:20%;font:1.1cqw/1 'Space Mono';color:#103a2a;text-align:center">OV 7–15</div><div style="left:68%;top:24%;width:20%;height:60%;background:#ff8c00"></div><div style="left:68%;top:17%;width:20%;font:2cqw/1 'Archivo Black';color:#ff8c00;text-align:center">62 / 1</div><div style="left:68%;top:87%;width:20%;font:1.1cqw/1 'Space Mono';color:#103a2a;text-align:center">OV 16–20</div></div>` },
      { id: "pres-idea-66-cricket-t20-s03", layoutLabel: "Strike Rate Plate", title: "Top Order Velocity",
        html: `<div class="s" style="background:#ff8c00"><div style="left:6%;top:20%;width:88%;font:14cqw/.88 'Archivo Black';color:#103a2a">154.8</div><div style="left:6%;top:66%;width:70%;font:1.9cqw/1.3 'Archivo';font-weight:800;color:#103a2a">Combined Powerplay strike rate — highest across all six franchises.</div></div>` },
      { id: "pres-idea-66-cricket-t20-s04", layoutLabel: "Standings Table", title: "League Ladder",
        html: `<div class="s" style="background:#103a2a"><div style="left:6%;top:10%;width:88%;font:1.1cqw/1 'Space Mono';color:#ff8c00">04 · GROUP STAGE STANDINGS</div><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#f7f5ee">01 &nbsp;HIGHVELD KINGS ........ 16 PTS · +1.42 NRR<br>02 &nbsp;COASTAL TIGERS ........ 14 PTS · +0.98 NRR<br>03 &nbsp;CAPE STRIKERS ......... 12 PTS · +0.64 NRR<br>04 &nbsp;KAROO HAWKS ........... 10 PTS · +0.18 NRR</div></div>` },
      { id: "pres-idea-66-cricket-t20-s05", layoutLabel: "Bowling Split", title: "Pace vs Spin",
        html: `<div class="s" style="background:#f7f5ee"><div style="left:6%;top:26%;width:42%;border-top:5px solid #103a2a;padding-top:1.3cqw;font:3cqw/1 'Archivo Black';color:#103a2a">7.4 ECON<br><span style="font-size:1.3cqw;font-family:'Archivo';font-weight:400">Seam bowling unit (54 wickets)</span></div><div style="left:52%;top:26%;width:42%;border-top:5px solid #ff8c00;padding-top:1.3cqw;font:3cqw/1 'Archivo Black';color:#ff8c00">6.8 ECON<br><span style="font-size:1.3cqw;font-family:'Archivo';font-weight:400;color:#103a2a">Wrist &amp; finger spin (38 wickets)</span></div></div>` },
      { id: "pres-idea-66-cricket-t20-s06", layoutLabel: "Boundary Counter", title: "Sixes & Fours",
        html: `<div class="s" style="background:#103a2a"><div style="left:6%;top:26%;width:42%;height:48%;background:#ff8c00"></div><div style="left:9%;top:38%;width:36%;font:4.8cqw/1 'Archivo Black';color:#103a2a">118 × 6</div><div style="left:52%;top:26%;width:42%;height:48%;background:#f7f5ee"></div><div style="left:55%;top:38%;width:36%;font:4.8cqw/1 'Archivo Black';color:#103a2a">246 × 4</div></div>` },
      { id: "pres-idea-66-cricket-t20-s07", layoutLabel: "Venue Guide", title: "Final Venue",
        html: `<div class="s" style="background:#d9c29c"><div style="left:6%;top:24%;width:84%;font:3.8cqw/1.15 'Archivo Black';color:#103a2a">True bounce, short square boundary, evening dew factor after 20:00.</div></div>` },
      { id: "pres-idea-66-cricket-t20-s08", layoutLabel: "Squad Spotlight", title: "Players to Watch",
        html: `<div class="s" style="background:#f7f5ee"><div style="left:6%;top:28%;width:27%;height:48%;background:#103a2a"></div><div style="left:9%;top:40%;width:21%;font:1.8cqw/1.2 'Archivo Black';color:#ff8c00">OPENER<br>[NAME]</div><div style="left:36.5%;top:28%;width:27%;height:48%;background:#103a2a"></div><div style="left:39.5%;top:40%;width:21%;font:1.8cqw/1.2 'Archivo Black';color:#f7f5ee">CAPTAIN<br>[NAME]</div><div style="left:67%;top:28%;width:27%;height:48%;background:#103a2a"></div><div style="left:70%;top:40%;width:21%;font:1.8cqw/1.2 'Archivo Black';color:#ff8c00">DEATH BOWL<br>[NAME]</div></div>` },
      { id: "pres-idea-66-cricket-t20-s09", layoutLabel: "Broadcast Partners", title: "Commercial Deck",
        html: `<div class="s" style="background:#103a2a"><div style="left:6%;top:26%;width:88%;font:1.35cqw/2.1 'Archivo';color:#f7f5ee">• Boundary rope LED inventory across 34 matches<br>• Replay &amp; DRS sponsored graphic lockups<br>• Player-of-the-match presentation rights</div></div>` },
      { id: "pres-idea-66-cricket-t20-s10", layoutLabel: "Matchday Close", title: "First Ball",
        html: `<div class="s" style="background:#103a2a"><div style="left:6%;top:24%;width:88%;font:7.6cqw/.92 'Archivo Black';color:#f7f5ee">PLAY<br><span style="color:#ff8c00">BALL.</span></div><div style="left:6%;top:74%;width:88%;font:1.15cqw/1 'Space Mono';color:#d9c29c">TOSS 17:30 · FIRST BALL 18:00 · [STADIUM]</div></div>` }
    ]
  },

  /* 67. TRACK & FIELD — Athletics Championship & Records Deck */
  {
    id: "pres-idea-67-track-athletics",
    code: "67",
    name: "Track & Field",
    fullLabel: "67. Track & Field",
    bg: "#b83b2c",
    accent: "#ffffff",
    fontFamily: "'Bebas Neue'",
    slides: [
      { id: "pres-idea-67-track-athletics-s01", layoutLabel: "Lane Lines Cover", title: "Track & Field — Meet",
        html: `<div class="s" style="background:#b83b2c"><div style="left:0%;top:18%;width:100%;height:1px;background:#ffffff66"></div><div style="left:0%;top:36%;width:100%;height:1px;background:#ffffff66"></div><div style="left:0%;top:54%;width:100%;height:1px;background:#ffffff66"></div><div style="left:0%;top:72%;width:100%;height:1px;background:#ffffff66"></div><div style="left:6%;top:12%;width:88%;font:1.2cqw/1 'Space Mono';color:#ffd84d;letter-spacing:.26em">NATIONAL GRAND PRIX · LANE 04</div><div style="left:6%;top:22%;width:88%;font:13.5cqw/.86 'Bebas Neue';color:#ffffff">SPEED &amp;<br>DISTANCE</div><div style="left:6%;top:80%;width:88%;font:1.4cqw/1 'Archivo';font-weight:700;color:#ffffff">SATURDAY [DATE] · 100M · 400M · RELAY FINALS</div></div>` },
      { id: "pres-idea-67-track-athletics-s02", layoutLabel: "World Mark Plate", title: "Championship Record",
        html: `<div class="s" style="background:#141414"><div style="left:6%;top:12%;width:88%;font:1.1cqw/1 'Space Mono';color:#ffd84d">02 · MEN'S 100M MEET RECORD</div><div style="left:6%;top:22%;width:88%;font:19cqw/.84 'Bebas Neue';color:#ffffff">9.89s</div><div style="left:6%;top:74%;width:68%;font:1.5cqw/1.3 'Archivo';color:#e5e7eb">Wind +0.8 m/s · Electronic timing certified by World Athletics.</div></div>` },
      { id: "pres-idea-67-track-athletics-s03", layoutLabel: "Start List", title: "Final Lane Draw",
        html: `<div class="s" style="background:#ffffff"><div style="left:6%;top:8%;width:88%;font:4.2cqw/1 'Bebas Neue';color:#b83b2c">LANE ASSIGNMENT · 400M FINAL</div><div style="left:6%;top:24%;width:88%;font:1.35cqw/2.1 'Space Mono';color:#141414">L3 · [ATHLETE] (RSA) ........ 44.72 SB<br>L4 · [ATHLETE] (KEN) ........ 44.38 SB<br>L5 · [ATHLETE] (BOT) ........ 44.19 SB<br>L6 · [ATHLETE] (JAM) ........ 44.51 SB</div></div>` },
      { id: "pres-idea-67-track-athletics-s04", layoutLabel: "Split Velocity", title: "Acceleration Profile",
        html: `<div class="s" style="background:#b83b2c"><div style="left:6%;top:82%;width:88%;height:2px;background:#ffffff"></div><div style="left:10%;top:56%;width:16%;height:26%;background:#ffd84d"></div><div style="left:32%;top:36%;width:16%;height:46%;background:#ffffff"></div><div style="left:54%;top:26%;width:16%;height:56%;background:#ffffff"></div><div style="left:76%;top:30%;width:16%;height:52%;background:#141414"></div><div style="left:10%;top:86%;width:16%;font:1.15cqw/1 'Space Mono';color:#ffffff;text-align:center">0–20M</div><div style="left:32%;top:86%;width:16%;font:1.15cqw/1 'Space Mono';color:#ffffff;text-align:center">20–50M</div><div style="left:54%;top:86%;width:16%;font:1.15cqw/1 'Space Mono';color:#ffffff;text-align:center">50–80M</div><div style="left:76%;top:86%;width:16%;font:1.15cqw/1 'Space Mono';color:#ffffff;text-align:center">80–100M</div></div>` },
      { id: "pres-idea-67-track-athletics-s05", layoutLabel: "Field Event Distances", title: "Jumps & Throws",
        html: `<div class="s" style="background:#141414"><div style="left:6%;top:26%;width:27%;height:48%;background:#b83b2c"></div><div style="left:9%;top:38%;width:21%;font:4.8cqw/1 'Bebas Neue';color:#ffffff">8.42M</div><div style="left:9%;top:58%;width:21%;font:1.15cqw/1 'Space Mono';color:#ffd84d">LONG JUMP</div><div style="left:36.5%;top:26%;width:27%;height:48%;background:#262626"></div><div style="left:39.5%;top:38%;width:21%;font:4.8cqw/1 'Bebas Neue';color:#ffffff">86.1M</div><div style="left:39.5%;top:58%;width:21%;font:1.15cqw/1 'Space Mono';color:#ffd84d">JAVELIN</div><div style="left:67%;top:26%;width:27%;height:48%;background:#b83b2c"></div><div style="left:70%;top:38%;width:21%;font:4.8cqw/1 'Bebas Neue';color:#ffffff">2.34M</div><div style="left:70%;top:58%;width:21%;font:1.15cqw/1 'Space Mono';color:#ffd84d">HIGH JUMP</div></div>` },
      { id: "pres-idea-67-track-athletics-s06", layoutLabel: "Event Order", title: "Evening Programme",
        html: `<div class="s" style="background:#ffffff"><div style="left:6%;top:22%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#141414">17:30 · WOMEN'S 100M HURDLES FINAL<br>18:05 · MEN'S 800M SEMI-FINALS<br>18:45 · 4 × 100M RELAY SHOWDOWN<br>19:20 · MEDAL CEREMONY &amp; CLOSING</div></div>` },
      { id: "pres-idea-67-track-athletics-s07", layoutLabel: "Medal Table", title: "Points Standing",
        html: `<div class="s" style="background:#ffd84d"><div style="left:6%;top:24%;width:88%;font:4.8cqw/1.05 'Bebas Neue';color:#141414">14 NATIONAL RECORDS BROKEN<br>IN THE LAST THREE SEASONS.</div></div>` },
      { id: "pres-idea-67-track-athletics-s08", layoutLabel: "Broadcast Split", title: "Track Coverage",
        html: `<div class="s" style="background:#141414"><div style="left:6%;top:28%;width:84%;font:3.8cqw/1.15 'Bebas Neue';color:#ffffff">12TRACK CAMERAS · 1000 FPS PHOTO-FINISH · LIVE SPLIT GRAPHICS</div></div>` },
      { id: "pres-idea-67-track-athletics-s09", layoutLabel: "Prize Purse", title: "Meet Purse",
        html: `<div class="s" style="background:#b83b2c"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Space Mono';color:#ffffff">1ST PLACE .......... USD [10,000]<br>2ND PLACE .......... USD [6,000]<br>3RD PLACE .......... USD [4,000]<br>RECORD BONUS ....... USD [5,000]</div></div>` },
      { id: "pres-idea-67-track-athletics-s10", layoutLabel: "Finish Tape Close", title: "On Your Marks",
        html: `<div class="s" style="background:#141414"><div style="left:6%;top:24%;width:88%;font:11cqw/.88 'Bebas Neue';color:#ffd84d">TO THE<br><span style="color:#ffffff">FINISH.</span></div><div style="left:6%;top:78%;width:88%;font:1.2cqw/1 'Space Mono';color:#b83b2c">INFO@GRANDPRIXATHLETICS.ORG · [STADIUM]</div></div>` }
    ]
  },

  /* 68. BOXING FIGHT NIGHT — Promotion & Pay-Per-View Deck */
  {
    id: "pres-idea-68-fight-night",
    code: "68",
    name: "Fight Night PPV",
    fullLabel: "68. Fight Night PPV",
    bg: "#090909",
    accent: "#d4af37",
    fontFamily: "'Anton'",
    slides: [
      { id: "pres-idea-68-fight-night-s01", layoutLabel: "Title Belt Cover", title: "Fight Night PPV — Cover",
        html: `<div class="s" style="background:#090909"><div style="left:8%;top:8%;width:84%;height:84%;border:2px solid #d4af37"></div><div style="left:10%;top:18%;width:80%;font:1.3cqw/1 'Space Mono';color:#d4af37;text-align:center;letter-spacing:.34em">12 ROUNDS · WORLD TITLE BOUT</div><div style="left:10%;top:30%;width:80%;font:11cqw/.88 'Anton';color:#ffffff;text-align:center">FIGHT<br><span style="color:#d4af37">NIGHT</span></div><div style="left:10%;top:76%;width:80%;font:1.4cqw/1 'Archivo';font-weight:800;color:#ffffff;text-align:center">[FIGHTER A] VS [FIGHTER B] · [ARENA, DATE]</div></div>` },
      { id: "pres-idea-68-fight-night-s02", layoutLabel: "Tale of the Tape", title: "Fighter Comparison",
        html: `<div class="s" style="background:#141414"><div style="left:6%;top:10%;width:88%;font:3.4cqw/1 'Anton';color:#d4af37;text-align:center">TALE OF THE TAPE</div><div style="left:12%;top:30%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:right">28–0 (22 KO)</div><div style="left:41%;top:30%;width:18%;font:1.35cqw/1 'Space Mono';color:#d4af37;text-align:center">RECORD</div><div style="left:60%;top:30%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:left">26–1 (19 KO)</div><div style="left:14%;top:39%;width:72%;height:1px;background:#ffffff22"></div><div style="left:12%;top:43%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:right">188 CM</div><div style="left:41%;top:43%;width:18%;font:1.35cqw/1 'Space Mono';color:#d4af37;text-align:center">HEIGHT</div><div style="left:60%;top:43%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:left">185 CM</div><div style="left:14%;top:52%;width:72%;height:1px;background:#ffffff22"></div><div style="left:12%;top:56%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:right">198 CM</div><div style="left:41%;top:56%;width:18%;font:1.35cqw/1 'Space Mono';color:#d4af37;text-align:center">REACH</div><div style="left:60%;top:56%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:left">192 CM</div><div style="left:14%;top:65%;width:72%;height:1px;background:#ffffff22"></div><div style="left:12%;top:69%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:right">79.2 KG</div><div style="left:41%;top:69%;width:18%;font:1.35cqw/1 'Space Mono';color:#d4af37;text-align:center">WEIGHT</div><div style="left:60%;top:69%;width:28%;font:1.65cqw/1 'Space Mono';color:#ffffff;text-align:left">79.0 KG</div></div>` },
      { id: "pres-idea-68-fight-night-s03", layoutLabel: "KO Ratio Plate", title: "Power Rating",
        html: `<div class="s" style="background:#d4af37"><div style="left:6%;top:20%;width:88%;font:16cqw/.88 'Anton';color:#090909">79%</div><div style="left:6%;top:68%;width:68%;font:2cqw/1.3 'Archivo';font-weight:800;color:#090909">Combined knockout finish rate across 55 professional bouts.</div></div>` },
      { id: "pres-idea-68-fight-night-s04", layoutLabel: "Main Card Lineup", title: "Fight Card",
        html: `<div class="s" style="background:#090909"><div style="left:8%;top:28%;width:30%;font:2cqw/1 'Anton';color:#ffffff;letter-spacing:.06em">MAIN EVENT · 12 RDS</div><div style="left:39%;top:28%;width:53%;font:2cqw/1 'Anton';color:#d4af37;letter-spacing:.06em">— [FIGHTER A] vs [FIGHTER B]</div><div style="left:8%;top:41%;width:84%;height:1px;background:#ffffff22"></div><div style="left:8%;top:46%;width:30%;font:2cqw/1 'Anton';color:#ffffff;letter-spacing:.06em">CO-MAIN · 10 RDS</div><div style="left:39%;top:46%;width:53%;font:2cqw/1 'Anton';color:#ffffff;letter-spacing:.06em">— [FIGHTER C] vs [FIGHTER D]</div><div style="left:8%;top:59%;width:84%;height:1px;background:#ffffff22"></div><div style="left:8%;top:64%;width:30%;font:2cqw/1 'Anton';color:#ffffff;letter-spacing:.06em">UNDERCARD · 8 RDS</div><div style="left:39%;top:64%;width:53%;font:2cqw/1 'Anton';color:#ffffff;letter-spacing:.06em">— [FIGHTER E] vs [FIGHTER F]</div></div>` },
      { id: "pres-idea-68-fight-night-s05", layoutLabel: "Arena Seating", title: "Live Gate",
        html: `<div class="s" style="background:#141414"><div style="left:6%;top:28%;width:42%;border-top:4px solid #d4af37;padding-top:1.3cqw;font:4.2cqw/1 'Anton';color:#ffffff">12,500<br><span style="font-size:1.3cqw;font-family:'Archivo';color:#d4af37">Arena capacity · 88% sold</span></div><div style="left:52%;top:28%;width:42%;border-top:4px solid #ffffff;padding-top:1.3cqw;font:4.2cqw/1 'Anton';color:#ffffff">180K<br><span style="font-size:1.3cqw;font-family:'Archivo';color:#9ca3af">Projected global PPV buys</span></div></div>` },
      { id: "pres-idea-68-fight-night-s06", layoutLabel: "Ring Branding", title: "Canvas & Corner Spots",
        html: `<div class="s" style="background:#090909"><div style="left:16%;top:20%;width:68%;height:60%;border:6px solid #d4af37"></div><div style="left:22%;top:42%;width:56%;font:3.4cqw/1 'Anton';color:#ffffff;text-align:center">CENTER CANVAS<br><span style="color:#d4af37;font-size:1.4cqw">MAIN SPONSOR LOCKUP</span></div></div>` },
      { id: "pres-idea-68-fight-night-s07", layoutLabel: "Fight Week Schedule", title: "Press Tour",
        html: `<div class="s" style="background:#141414"><div style="left:6%;top:26%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#ffffff">THU 12:00 · FINAL PRESS CONFERENCE<br>FRI 15:00 · OFFICIAL WEIGH-IN (PUBLIC)<br>SAT 18:00 · DOORS OPEN · FIRST BELL 19:00<br>SAT 22:00 · MAIN EVENT RING WALK</div></div>` },
      { id: "pres-idea-68-fight-night-s08", layoutLabel: "Broadcast Split", title: "Streaming Reach",
        html: `<div class="s" style="background:#d4af37"><div style="left:6%;top:26%;width:84%;font:4.4cqw/1.05 'Anton';color:#090909">AVAILABLE LIVE IN 64 COUNTRIES<br>ON PPV, CABLE &amp; MOBILE APP.</div></div>` },
      { id: "pres-idea-68-fight-night-s09", layoutLabel: "Ringside Tiers", title: "Tickets",
        html: `<div class="s" style="background:#090909"><div style="left:6%;top:28%;width:27%;height:48%;border:1px solid #d4af37"></div><div style="left:9%;top:40%;width:21%;font:2.6cqw/1 'Anton';color:#d4af37">RINGSIDE<br>R[2,500]</div><div style="left:36.5%;top:28%;width:27%;height:48%;border:1px solid #ffffff44"></div><div style="left:39.5%;top:40%;width:21%;font:2.6cqw/1 'Anton';color:#ffffff">LOWER BOWL<br>R[850]</div><div style="left:67%;top:28%;width:27%;height:48%;border:1px solid #ffffff44"></div><div style="left:70%;top:40%;width:21%;font:2.6cqw/1 'Anton';color:#ffffff">UPPER<br>R[350]</div></div>` },
      { id: "pres-idea-68-fight-night-s10", layoutLabel: "Bell Close", title: "First Bell",
        html: `<div class="s" style="background:#090909"><div style="left:6%;top:24%;width:88%;font:9.6cqw/.88 'Anton';color:#ffffff">ARE YOU<br><span style="color:#d4af37">READY?</span></div><div style="left:6%;top:76%;width:88%;font:1.2cqw/1 'Space Mono';color:#d4af37">PPV@PROMOTIONS.COM · [ARENA, CITY]</div></div>` }
    ]
  },

  /* 69. COURT BASKETBALL — Playoff Analytics & Arena Deck */
  {
    id: "pres-idea-69-court-hoops",
    code: "69",
    name: "Court Playoffs",
    fullLabel: "69. Court Playoffs",
    bg: "#1b2838",
    accent: "#f46036",
    fontFamily: "'Archivo Black'",
    slides: [
      { id: "pres-idea-69-court-hoops-s01", layoutLabel: "Half-Court Cover", title: "Court Playoffs — Cover",
        html: `<div class="s" style="background:#1b2838"><div style="left:66%;top:20%;width:34%;height:60%;border:4px solid #f46036;border-radius:50%"></div><div style="left:6%;top:12%;width:56%;font:1.1cqw/1 'Space Mono';color:#f46036;letter-spacing:.2em">PLAYOFF SERIES · GAME 01</div><div style="left:6%;top:28%;width:58%;font:7.4cqw/.92 'Archivo Black';color:#f7f7f2">HARDWOOD<br>FINALS</div><div style="left:6%;top:76%;width:56%;font:1.3cqw/1 'Inter';color:#c5d4e2">Shot-chart efficiency, pace metrics &amp; arena sponsorship deck</div></div>` },
      { id: "pres-idea-69-court-hoops-s02", layoutLabel: "Four Factors", title: "Box Score Efficiency",
        html: `<div class="s" style="background:#f7f7f2"><div style="left:6%;top:10%;width:88%;font:3.2cqw/1 'Archivo Black';color:#1b2838">THE FOUR FACTORS</div><div style="left:6%;top:30%;width:21%;height:48%;background:#1b2838"></div><div style="left:8%;top:42%;width:17%;font:3cqw/1 'Archivo Black';color:#f46036">57.4%<br><span style="font-size:1.1cqw;color:#f7f7f2">eFG%</span></div><div style="left:28.3%;top:30%;width:21%;height:48%;background:#f46036"></div><div style="left:30.3%;top:42%;width:17%;font:3cqw/1 'Archivo Black';color:#1b2838">11.2%<br><span style="font-size:1.1cqw">TOV%</span></div><div style="left:50.6%;top:30%;width:21%;height:48%;background:#1b2838"></div><div style="left:52.6%;top:42%;width:17%;font:3cqw/1 'Archivo Black';color:#f7f7f2">29.8%<br><span style="font-size:1.1cqw;color:#f46036">ORB%</span></div><div style="left:73%;top:30%;width:21%;height:48%;background:#d8dee6"></div><div style="left:75%;top:42%;width:17%;font:3cqw/1 'Archivo Black';color:#1b2838">0.28<br><span style="font-size:1.1cqw">FT RATE</span></div></div>` },
      { id: "pres-idea-69-court-hoops-s03", layoutLabel: "Quarter Scoring", title: "Point Differential",
        html: `<div class="s" style="background:#f46036"><div style="left:6%;top:22%;width:88%;font:14cqw/.88 'Archivo Black';color:#1b2838">+9.4</div><div style="left:6%;top:66%;width:68%;font:1.9cqw/1.3 'Inter';font-weight:700;color:#f7f7f2">Net rating per 100 possessions — #1 in the Eastern Conference.</div></div>` },
      { id: "pres-idea-69-court-hoops-s04", layoutLabel: "Starting Five", title: "Playoff Rotation",
        html: `<div class="s" style="background:#1b2838"><div style="left:6%;top:24%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#f7f7f2">PG · [PLAYER] ....... 18.4 PPG · 8.6 APG<br>SG · [PLAYER] ....... 22.1 PPG · 41% 3PT<br>SF · [PLAYER] ....... 16.8 PPG · 6.2 RPG<br>PF · [PLAYER] ....... 14.2 PPG · 9.4 RPG<br>C  · [PLAYER] ....... 12.6 PPG · 2.4 BPG</div></div>` },
      { id: "pres-idea-69-court-hoops-s05", layoutLabel: "Shot Zone Mix", title: "Points by Zone",
        html: `<div class="s" style="background:#f7f7f2"><div style="left:6%;top:32%;width:42%;height:16%;background:#f46036"></div><div style="left:49%;top:32%;width:32%;height:16%;background:#1b2838"></div><div style="left:82%;top:32%;width:12%;height:16%;background:#94a3b8"></div><div style="left:6%;top:54%;width:42%;font:1.15cqw/1 'Space Mono';color:#1b2838;text-align:center">PAINT 44%</div><div style="left:49%;top:54%;width:32%;font:1.15cqw/1 'Space Mono';color:#1b2838;text-align:center">3-POINT ARC 38%</div><div style="left:82%;top:54%;width:12%;font:1.0cqw/1 'Space Mono';color:#1b2838;text-align:center">MIDRANGE 18%</div></div>` },
      { id: "pres-idea-69-court-hoops-s06", layoutLabel: "Bracket Path", title: "Best-of-7 Series",
        html: `<div class="s" style="background:#1b2838"><div style="left:6%;top:28%;width:24%;height:20%;background:#f46036"></div><div style="left:36%;top:28%;width:24%;height:20%;border:2px solid #f7f7f2"></div><div style="left:66%;top:28%;width:28%;height:20%;background:#f7f7f2"></div><div style="left:6%;top:54%;width:24%;font:1.2cqw/1 'Space Mono';color:#f7f7f2;text-align:center">GAME 1–2 HOME</div><div style="left:36%;top:54%;width:24%;font:1.2cqw/1 'Space Mono';color:#f7f7f2;text-align:center">GAME 3–4 AWAY</div><div style="left:66%;top:54%;width:28%;font:1.2cqw/1 'Space Mono';color:#f7f7f2;text-align:center">FINALS CLINCH</div></div>` },
      { id: "pres-idea-69-court-hoops-s07", layoutLabel: "Crowd Factor", title: "Home Court Record",
        html: `<div class="s" style="background:#f7f7f2"><div style="left:6%;top:26%;width:88%;font:5.2cqw/1 'Archivo Black';color:#1b2838">34–7 AT HOME.<br><span style="color:#f46036">99% ATTENDANCE.</span></div></div>` },
      { id: "pres-idea-69-court-hoops-s08", layoutLabel: "Broadcast Assets", title: "Court-Side Signage",
        html: `<div class="s" style="background:#1b2838"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Inter';color:#f7f7f2">• Baseline LED ribbon rotation<br>• Timeout huddle sponsor graphic<br>• Halftime shootout fan activation</div></div>` },
      { id: "pres-idea-69-court-hoops-s09", layoutLabel: "Ticket Demand", title: "Playoff Passes",
        html: `<div class="s" style="background:#f46036"><div style="left:6%;top:28%;width:88%;font:4.2cqw/1.1 'Archivo Black';color:#1b2838">SINGLE GAMES FROM R[280]<br>COURTSIDE VIP R[4,200]</div></div>` },
      { id: "pres-idea-69-court-hoops-s10", layoutLabel: "Tip-Off Close", title: "Game On",
        html: `<div class="s" style="background:#1b2838"><div style="left:6%;top:24%;width:88%;font:8.6cqw/.9 'Archivo Black';color:#f7f7f2">TIP<br><span style="color:#f46036">OFF.</span></div><div style="left:6%;top:76%;width:88%;font:1.15cqw/1 'Space Mono';color:#c5d4e2">TICKETS@ARENA.CO.ZA · DOORS 18:00</div></div>` }
    ]
  },

  /* 70. TENNIS OPEN — Grand Slam & Court Schedule Deck */
  {
    id: "pres-idea-70-tennis-open",
    code: "70",
    name: "Tennis Open",
    fullLabel: "70. Tennis Open",
    bg: "#f5f3ec",
    accent: "#1e5631",
    fontFamily: "'Playfair Display'",
    slides: [
      { id: "pres-idea-70-tennis-open-s01", layoutLabel: "Wimbledon Court Cover", title: "Tennis Open — Cover",
        html: `<div class="s" style="background:#1e5631"><div style="left:6%;top:8%;width:88%;height:84%;border:2px solid #ffffff"></div><div style="left:50%;top:8%;width:2px;height:84%;background:#ffffff55"></div><div style="left:10%;top:22%;width:80%;font:1.15cqw/1 'Montserrat';color:#e9f2ec;text-align:center;letter-spacing:.34em">ANNUAL CHAMPIONSHIP · CENTRE COURT</div><div style="left:10%;top:32%;width:80%;font:7.6cqw/.94 'Playfair Display';font-style:italic;color:#ffffff;text-align:center">The Lawn Open</div><div style="left:10%;top:76%;width:80%;font:1.25cqw/1 'Montserrat';color:#d7e9dd;text-align:center;letter-spacing:.2em">[CITY] · [DATES 2027]</div></div>` },
      { id: "pres-idea-70-tennis-open-s02", layoutLabel: "Serve Stats", title: "Match Statistics",
        html: `<div class="s" style="background:#f5f3ec"><div style="left:6%;top:10%;width:88%;font:3.4cqw/1 'Playfair Display';font-weight:600;color:#1e5631">Centre Court Metrics</div><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#1e5631">FIRST SERVE IN ........ 68%<br>FASTEST SERVE ......... 224 KM/H<br>UNFORCED ERRORS ....... 14<br>BREAK POINTS SAVED .... 6 / 7</div></div>` },
      { id: "pres-idea-70-tennis-open-s03", layoutLabel: "Draw Schedule", title: "Order of Play",
        html: `<div class="s" style="background:#1e5631"><div style="left:6%;top:24%;width:88%;font:1.5cqw/2.2 'Playfair Display';color:#ffffff">11:00 · Women's Quarter-Final 01<br>13:30 · Men's Quarter-Final 01<br>16:00 · Mixed Doubles Semi-Final<br>18:30 · Evening Showcase Match</div></div>` },
      { id: "pres-idea-70-tennis-open-s04", layoutLabel: "Surface Spec", title: "Grass Court Care",
        html: `<div class="s" style="background:#4b2e5e"><div style="left:6%;top:22%;width:88%;font:6.2cqw/1 'Playfair Display';font-style:italic;color:#ffffff">Cut precisely to 8mm every morning before first warm-up.</div></div>` },
      { id: "pres-idea-70-tennis-open-s05", layoutLabel: "Prize Breakdown", title: "Purse Distribution",
        html: `<div class="s" style="background:#f5f3ec"><div style="left:6%;top:28%;width:42%;font:4.2cqw/1 'Playfair Display';color:#1e5631">USD 2.4M<br><span style="font-size:1.25cqw;font-family:'Montserrat'">Singles Champion</span></div><div style="left:52%;top:28%;width:42%;font:4.2cqw/1 'Playfair Display';color:#4b2e5e">USD 620K<br><span style="font-size:1.25cqw;font-family:'Montserrat';color:#1e5631">Doubles Team</span></div></div>` },
      { id: "pres-idea-70-tennis-open-s06", layoutLabel: "Ball Kids & Crew", title: "Tournament Scale",
        html: `<div class="s" style="background:#1e5631"><div style="left:6%;top:28%;width:88%;font:1.35cqw/2.1 'Montserrat';color:#ffffff">128 Singles Players · 240 Officials · 68,000 Spectated Visits</div></div>` },
      { id: "pres-idea-70-tennis-open-s07", layoutLabel: "Debenture Lounge", title: "Hospitality",
        html: `<div class="s" style="background:#f5f3ec"><div style="left:6%;top:24%;width:84%;font:3.4cqw/1.2 'Playfair Display';color:#1e5631">Private garden terrace, strawberries &amp; champagne service, and reserved shaded baseline seats.</div></div>` },
      { id: "pres-idea-70-tennis-open-s08", layoutLabel: "Sustainability", title: "Zero Plastic Courts",
        html: `<div class="s" style="background:#1e5631"><div style="left:6%;top:24%;width:88%;font:4.8cqw/1.08 'Playfair Display';font-style:italic;color:#ffffff">100% recycled match balls &amp; refillable glass water stations.</div></div>` },
      { id: "pres-idea-70-tennis-open-s09", layoutLabel: "Global TV", title: "Broadcast Footprint",
        html: `<div class="s" style="background:#4b2e5e"><div style="left:6%;top:24%;width:88%;font:4.4cqw/1.08 'Playfair Display';color:#ffffff">42 broadcasters reaching 110+ territories live in 4K HDR.</div></div>` },
      { id: "pres-idea-70-tennis-open-s10", layoutLabel: "Championship Close", title: "Game, Set, Match",
        html: `<div class="s" style="background:#1e5631"><div style="left:6%;top:26%;width:88%;font:6.4cqw/.96 'Playfair Display';font-style:italic;color:#ffffff;text-align:center">Game, Set, Match.</div><div style="left:6%;top:68%;width:88%;font:1.15cqw/1 'Montserrat';color:#d7e9dd;text-align:center;letter-spacing:.24em">TICKETS@LAWNOPEN.ORG · [CLUB ADDRESS]</div></div>` }
    ]
  },

  /* 71. GRAND CYCLING — Stage Race & Route Profile Deck */
  {
    id: "pres-idea-71-grand-cycling",
    code: "71",
    name: "Stage Cycling",
    fullLabel: "71. Stage Cycling",
    bg: "#ffde00",
    accent: "#111111",
    fontFamily: "'Archivo Black'",
    slides: [
      { id: "pres-idea-71-grand-cycling-s01", layoutLabel: "Yellow Jersey Cover", title: "Stage Cycling — Cover",
        html: `<div class="s" style="background:#ffde00"><div style="left:6%;top:10%;width:88%;font:1.15cqw/1 'Space Mono';color:#111111;letter-spacing:.24em">05 STAGES · 640 KM · 8,400M ELEVATION</div><div style="left:6%;top:24%;width:88%;font:11cqw/.88 'Archivo Black';color:#111111">GRAND<br>TOUR</div><div style="left:0%;top:80%;width:100%;height:20%;background:#111111"></div><div style="left:6%;top:87%;width:88%;font:1.4cqw/1 'Space Mono';color:#ffde00">[REGION] · [DATES 2027] · PRO &amp; AMATEUR PELOTON</div></div>` },
      { id: "pres-idea-71-grand-cycling-s02", layoutLabel: "Elevation Bars", title: "Stage Profile",
        html: `<div class="s" style="background:#111111"><div style="left:6%;top:10%;width:88%;font:1.1cqw/1 'Space Mono';color:#ffde00">02 · DAILY CLIMBING (METRES)</div><div style="left:6%;top:82%;width:88%;height:2px;background:#ffffff"></div><div style="left:10%;top:56%;width:13%;height:26%;background:#ffffff"></div><div style="left:28%;top:42%;width:13%;height:40%;background:#ffde00"></div><div style="left:46%;top:24%;width:13%;height:58%;background:#e63946"></div><div style="left:64%;top:48%;width:13%;height:34%;background:#ffffff"></div><div style="left:82%;top:62%;width:13%;height:20%;background:#ffde00"></div><div style="left:10%;top:86%;width:13%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">STG 1</div><div style="left:28%;top:86%;width:13%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">STG 2</div><div style="left:46%;top:86%;width:13%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">QUEEN</div><div style="left:64%;top:86%;width:13%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">STG 4</div><div style="left:82%;top:86%;width:13%;font:1.1cqw/1 'Space Mono';color:#ffffff;text-align:center">TT FIN</div></div>` },
      { id: "pres-idea-71-grand-cycling-s03", layoutLabel: "Jersey Classification", title: "Leader Jerseys",
        html: `<div class="s" style="background:#ffffff"><div style="left:6%;top:26%;width:27%;height:50%;background:#ffde00"></div><div style="left:9%;top:40%;width:21%;font:2.2cqw/1 'Archivo Black';color:#111111">YELLOW<br>GC LEADER</div><div style="left:36.5%;top:26%;width:27%;height:50%;background:#1e8e3e"></div><div style="left:39.5%;top:40%;width:21%;font:2.2cqw/1 'Archivo Black';color:#ffffff">GREEN<br>SPRINTER</div><div style="left:67%;top:26%;width:27%;height:50%;background:#e63946"></div><div style="left:70%;top:40%;width:21%;font:2.2cqw/1 'Archivo Black';color:#ffffff">CLIMBER<br>KOM</div></div>` },
      { id: "pres-idea-71-grand-cycling-s04", layoutLabel: "Distance Plate", title: "Total Distance",
        html: `<div class="s" style="background:#111111"><div style="left:6%;top:20%;width:88%;font:15cqw/.88 'Archivo Black';color:#ffde00">640 KM</div><div style="left:6%;top:68%;width:72%;font:1.8cqw/1.3 'Inter';color:#ffffff">Closed-road convoy across coastal passes, vineyards &amp; mountain summits.</div></div>` },
      { id: "pres-idea-71-grand-cycling-s05", layoutLabel: "Safety Convoy", title: "Rider Support",
        html: `<div class="s" style="background:#ffde00"><div style="left:6%;top:28%;width:88%;font:3.8cqw/1.1 'Archivo Black';color:#111111">14 Neutral service cars · 24 moto marshals · Trauma helicopter standby.</div></div>` },
      { id: "pres-idea-71-grand-cycling-s06", layoutLabel: "Team Roster", title: "Participating Teams",
        html: `<div class="s" style="background:#111111"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#ffffff">22 PRO TEAMS · 154 RIDERS · 16 NATIONS</div></div>` },
      { id: "pres-idea-71-grand-cycling-s07", layoutLabel: "Feed Zones", title: "Nutrition Stops",
        html: `<div class="s" style="background:#ffffff"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#111111">KM 045 · WATER &amp; ELECTROLYTES<br>KM 092 · SUMMIT FEED ZONE<br>KM 138 · FINAL SPRINT CHECK</div></div>` },
      { id: "pres-idea-71-grand-cycling-s08", layoutLabel: "Fan Villages", title: "Spectator Zones",
        html: `<div class="s" style="background:#ffde00"><div style="left:6%;top:26%;width:88%;font:4cqw/1.1 'Archivo Black';color:#111111">Big screens, coffee roasters &amp; live stage commentary in every finish town.</div></div>` },
      { id: "pres-idea-71-grand-cycling-s09", layoutLabel: "Sponsor Spots", title: "Caravan Branding",
        html: `<div class="s" style="background:#111111"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.1 'Inter';color:#ffffff">• Finish-line arch &amp; kilometre banners<br>• Leader jersey chest &amp; sleeve rights<br>• Daily YouTube highlight pack</div></div>` },
      { id: "pres-idea-71-grand-cycling-s10", layoutLabel: "Rollout Close", title: "Join the Peloton",
        html: `<div class="s" style="background:#ffde00"><div style="left:6%;top:24%;width:88%;font:8.6cqw/.9 'Archivo Black';color:#111111">RIDE THE<br>PASS.</div><div style="left:6%;top:76%;width:88%;font:1.2cqw/1 'Space Mono';color:#111111">RACE@GRANDTOUR.CO.ZA · ENTRIES OPEN</div></div>` }
    ]
  },

  /* 72. GOLF CHAMPIONSHIP — Course Guide & Corporate Day Deck */
  {
    id: "pres-idea-72-golf-club",
    code: "72",
    name: "Golf Championship",
    fullLabel: "72. Golf Championship",
    bg: "#efe8d6",
    accent: "#0e4a33",
    fontFamily: "'DM Serif Display'",
    slides: [
      { id: "pres-idea-72-golf-club-s01", layoutLabel: "Half-Split Cover", title: "Golf Championship — Cover",
        html: `<div class="s" style="background:#0e4a33"><div style="left:54%;top:0%;width:46%;height:100%;background:#efe8d6"></div><div style="left:62%;top:26%;width:30%;height:48%;background:#0e4a33;border-radius:50%"></div><div style="left:62%;top:43%;width:30%;font:4cqw/1 'DM Serif Display';color:#efe8d6;text-align:center">PAR 72</div><div style="left:6%;top:18%;width:44%;font:1.1cqw/1 'Archivo';color:#c9a961;letter-spacing:.26em">ANNUAL CHARITY INVITATIONAL</div><div style="left:6%;top:30%;width:44%;font:6.4cqw/.96 'DM Serif Display';color:#efe8d6">Club<br>Golf Day</div></div>` },
      { id: "pres-idea-72-golf-club-s02", layoutLabel: "Course Scorecard", title: "Front Nine Summary",
        html: `<div class="s" style="background:#efe8d6"><div style="left:6%;top:10%;width:88%;font:3.4cqw/1 'DM Serif Display';color:#0e4a33">Championship Layout</div><div style="left:6%;top:30%;width:88%;font:1.35cqw/2.2 'Space Mono';color:#0e4a33">OUT (HOLES 1–9) .... 3,420M · PAR 36<br>IN (HOLES 10–18) ... 3,510M · PAR 36<br>TOTAL YARDAGE ...... 6,930M · PAR 72</div></div>` },
      { id: "pres-idea-72-golf-club-s03", layoutLabel: "Format Plate", title: "Betterball Stableford",
        html: `<div class="s" style="background:#0e4a33"><div style="left:6%;top:22%;width:88%;font:5.2cqw/1.05 'DM Serif Display';color:#efe8d6">Shotgun start at 11:00.<br><span style="color:#c9a961">28 corporate four-balls.</span></div></div>` },
      { id: "pres-idea-72-golf-club-s04", layoutLabel: "Day Timeline", title: "Player Schedule",
        html: `<div class="s" style="background:#efe8d6"><div style="left:6%;top:24%;width:88%;font:1.4cqw/2.2 'Archivo';font-weight:700;color:#0e4a33">09:30 · Registration, bacon rolls &amp; range warm-up<br>11:00 · Shotgun start across Holes 1–18<br>16:30 · Halfway tally &amp; putting contest<br>18:00 · Prize-giving dinner &amp; charity auction</div></div>` },
      { id: "pres-idea-72-golf-club-s05", layoutLabel: "Entry Packages", title: "Sponsor Holes",
        html: `<div class="s" style="background:#0e4a33"><div style="left:6%;top:28%;width:27%;height:48%;background:#efe8d6"></div><div style="left:9%;top:40%;width:21%;font:2.2cqw/1.1 'DM Serif Display';color:#0e4a33">FOUR-BALL<br>R[6,500]</div><div style="left:36.5%;top:28%;width:27%;height:48%;background:#c9a961"></div><div style="left:39.5%;top:40%;width:21%;font:2.2cqw/1.1 'DM Serif Display';color:#0e4a33">WET HOLE<br>R[12,000]</div><div style="left:67%;top:28%;width:27%;height:48%;border:1px solid #efe8d6"></div><div style="left:70%;top:40%;width:21%;font:2.2cqw/1.1 'DM Serif Display';color:#efe8d6">TITLE<br>R[45,000]</div></div>` },
      { id: "pres-idea-72-golf-club-s06", layoutLabel: "Prizes", title: "Longest Drive & NTP",
        html: `<div class="s" style="background:#efe8d6"><div style="left:6%;top:26%;width:88%;font:3.4cqw/1.2 'DM Serif Display';color:#0e4a33">Nearest the Pin on Holes 4 &amp; 16 · Longest Drive on Hole 18 · Hole-in-One Car Prize.</div></div>` },
      { id: "pres-idea-72-golf-club-s07", layoutLabel: "Charity Target", title: "Beneficiary Fund",
        html: `<div class="s" style="background:#c9a961"><div style="left:6%;top:20%;width:88%;font:12cqw/.9 'DM Serif Display';color:#0e4a33">R250,000</div><div style="left:6%;top:66%;width:68%;font:1.8cqw/1.3 'Archivo';font-weight:700;color:#0e4a33">Target raised for youth sports scholarships in [Town].</div></div>` },
      { id: "pres-idea-72-golf-club-s08", layoutLabel: "Dress Rules", title: "Club Etiquette",
        html: `<div class="s" style="background:#efe8d6"><div style="left:6%;top:28%;width:88%;font:1.35cqw/2.1 'Archivo';color:#0e4a33">• Collared golf shirt &amp; soft-spike shoes required<br>• Carts included (two players per cart)<br>• Pace of play limit: 4h 30m round</div></div>` },
      { id: "pres-idea-72-golf-club-s09", layoutLabel: "Past Winners", title: "Honours Board",
        html: `<div class="s" style="background:#0e4a33"><div style="left:6%;top:28%;width:88%;font:1.4cqw/2.2 'Space Mono';color:#efe8d6">2024 · [COMPANY A] · 94 PTS<br>2025 · [COMPANY B] · 96 PTS<br>2026 · [COMPANY C] · 98 PTS</div></div>` },
      { id: "pres-idea-72-golf-club-s10", layoutLabel: "RSVP Close", title: "Book a Four-Ball",
        html: `<div class="s" style="background:#0e4a33"><div style="left:6%;top:24%;width:88%;font:6.4cqw/.96 'DM Serif Display';font-style:italic;color:#efe8d6">See you on the tee.</div><div style="left:6%;top:72%;width:88%;font:1.15cqw/1 'Space Mono';color:#c9a961">EVENTS@GOLFESTATE.CO.ZA · [+27 11 000 0000]</div></div>` }
    ]
  }
];
