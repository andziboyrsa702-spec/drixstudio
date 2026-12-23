import fs from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.resolve("public/templates/photos");
const UA = "DRIXStudioAssetFetcher/1.0 (https://github.com/andziboyrsa702-spec/drixstudio)";

const FREE_LICENSE_RE = /public domain|cc0|cc[- ]by/i;
const BAD_LICENSE_RE = /\bnc\b|non[- ]commercial|\bnd\b|no[- ]deriv/i;
const BAD_FILENAME_RE = /\.(svg|png|gif|tif|tiff)$|logo|icon|coat_of_arms|flag_of|emblem|map|diagram|chart|signature|painting|drawing|cartoon|stamp|poster/i;

// 62 brand-new distinct real-world Wikipedia topics across Football, Church, School,
// News, Business, Weather, Health, Science & Culture (zero duplicates with existing 56!).
const TARGETS = [
  // FOOTBALL (10)
  { file: "topic-fb-pitch.jpg", name: "Football Pitch Floodlights", category: "Football", wiki: "Association football pitch" },
  { file: "topic-fb-corner.jpg", name: "Corner Kick Stadium Action", category: "Football", wiki: "Corner kick" },
  { file: "topic-fb-goalkeeper.jpg", name: "Goalkeeper Diving Save", category: "Football", wiki: "Goalkeeper (association football)" },
  { file: "topic-fb-penalty.jpg", name: "Penalty Kick Moment", category: "Football", wiki: "Penalty kick (association football)" },
  { file: "topic-fb-kickoff.jpg", name: "Match Kick-Off Center Circle", category: "Football", wiki: "Kick-off (association football)" },
  { file: "topic-fb-trophy.jpg", name: "Champions Stadium Final", category: "Football", wiki: "Estadio Azteca" },
  { file: "topic-fb-training.jpg", name: "Football Training Ground", category: "Football", wiki: "Stadio Olimpico" },
  { file: "topic-fb-parc.jpg", name: "Parc des Princes Paris", category: "Football", wiki: "Parc des Princes" },
  { file: "topic-fb-signal.jpg", name: "Signal Iduna Park Dortmund", category: "Football", wiki: "Westfalenstadion" },
  { file: "topic-fb-emirates.jpg", name: "Emirates Stadium London", category: "Football", wiki: "Emirates Stadium" },

  // CHURCH & FAITH (8)
  { file: "topic-ch-cathedral.jpg", name: "Notre-Dame Cathedral Paris", category: "Church", wiki: "Notre-Dame de Paris" },
  { file: "topic-ch-stained.jpg", name: "Cathedral Stained Glass Rose", category: "Church", wiki: "Rose window" },
  { file: "topic-ch-organ.jpg", name: "Grand Sanctuary Pipe Organ", category: "Church", wiki: "Pipe organ" },
  { file: "topic-ch-choir.jpg", name: "Gospel & Cathedral Choir", category: "Church", wiki: "Choir" },
  { file: "topic-ch-westminster.jpg", name: "Westminster Abbey Interior", category: "Church", wiki: "Westminster Abbey" },
  { file: "topic-ch-candles.jpg", name: "Candlelight Prayer Vigil", category: "Church", wiki: "Votive candle" },
  { file: "topic-ch-bible.jpg", name: "Open Scripture Study Book", category: "Church", wiki: "Gutenberg Bible" },
  { file: "topic-ch-chapel.jpg", name: "Gothic Chapel Vaulting", category: "Church", wiki: "Sainte-Chapelle" },

  // SCHOOL & EDUCATION (8)
  { file: "topic-sc-library.jpg", name: "University Historic Library", category: "School", wiki: "Trinity College Library" },
  { file: "topic-sc-oxford.jpg", name: "University Campus Courtyard", category: "School", wiki: "University of Oxford" },
  { file: "topic-sc-graduation.jpg", name: "Graduation Ceremony Caps", category: "School", wiki: "Graduation" },
  { file: "topic-sc-lecture.jpg", name: "University Lecture Hall", category: "School", wiki: "Lecture hall" },
  { file: "topic-sc-chalkboard.jpg", name: "Mathematics Blackboard Class", category: "School", wiki: "Blackboard" },
  { file: "topic-sc-lab.jpg", name: "Chemistry Science Laboratory", category: "School", wiki: "Chemistry" },
  { file: "topic-sc-classroom.jpg", name: "Modern School Classroom", category: "School", wiki: "Classroom" },
  { file: "topic-sc-campus.jpg", name: "Harvard University Yard", category: "School", wiki: "Harvard University" },

  // NEWS & JOURNALISM (10)
  { file: "topic-nw-briefing.jpg", name: "White House Press Briefing", category: "News", wiki: "James S. Brady Press Briefing Room" },
  { file: "topic-nw-parliament.jpg", name: "UK Parliament Chamber", category: "News", wiki: "Palace of Westminster" },
  { file: "topic-nw-un.jpg", name: "United Nations General Hall", category: "News", wiki: "United Nations General Assembly" },
  { file: "topic-nw-newsroom.jpg", name: "Television Broadcast Newsroom", category: "News", wiki: "Newsroom" },
  { file: "topic-nw-printing.jpg", name: "Newspaper Printing Press", category: "News", wiki: "Printing press" },
  { file: "topic-nw-satellite.jpg", name: "Broadcast Satellite Dish", category: "News", wiki: "Satellite dish" },
  { file: "topic-nw-stock.jpg", name: "Stock Exchange Trading Floor", category: "News", wiki: "New York Stock Exchange" },
  { file: "topic-nw-court.jpg", name: "Supreme Court Columns", category: "News", wiki: "Supreme Court of the United States" },
  { file: "topic-nw-ballot.jpg", name: "Election Polling Station", category: "News", wiki: "Polling place" },
  { file: "topic-nw-capetown-parl.jpg", name: "Houses of Parliament Cape Town", category: "News", wiki: "Houses of Parliament, Cape Town" },

  // BUSINESS & INFRASTRUCTURE (8)
  { file: "topic-bz-port.jpg", name: "Container Shipping Terminal", category: "Business", wiki: "Container ship" },
  { file: "topic-bz-wind.jpg", name: "Offshore Wind Turbine Farm", category: "Business", wiki: "Wind farm" },
  { file: "topic-bz-solar.jpg", name: "Utility Solar Power Array", category: "Business", wiki: "Solar farm" },
  { file: "topic-bz-train.jpg", name: "High-Speed Rail Terminal", category: "Business", wiki: "Shinkansen" },
  { file: "topic-bz-plane.jpg", name: "Commercial Jet Takeoff", category: "Business", wiki: "Airbus A350" },
  { file: "topic-bz-office.jpg", name: "Glass Financial Tower", category: "Business", wiki: "Canary Wharf" },
  { file: "topic-bz-bridge.jpg", name: "Golden Gate Bridge Span", category: "Business", wiki: "Golden Gate Bridge" },
  { file: "topic-bz-data.jpg", name: "Modern Cloud Data Center", category: "Business", wiki: "Data center" },

  // WEATHER & ATMOSPHERE (6)
  { file: "topic-wx-lightning.jpg", name: "Thunderstorm Lightning Strike", category: "Weather", wiki: "Lightning" },
  { file: "topic-wx-aurora.jpg", name: "Northern Lights Aurora Sky", category: "Weather", wiki: "Aurora" },
  { file: "topic-wx-rainbow.jpg", name: "Double Rainbow Horizon", category: "Weather", wiki: "Rainbow" },
  { file: "topic-wx-lighthouse.jpg", name: "Coastal Storm Lighthouse", category: "Weather", wiki: "Lighthouse" },
  { file: "topic-wx-supercell.jpg", name: "Supercell Storm Clouds", category: "Weather", wiki: "Supercell" },
  { file: "topic-wx-snow.jpg", name: "Winter Snowfall Mountains", category: "Weather", wiki: "Mont Blanc" },

  // HEALTH, MUSIC & CULTURE (12)
  { file: "topic-hl-hospital.jpg", name: "Modern Surgical Operating Room", category: "Health", wiki: "Operating theater" },
  { file: "topic-hl-microscope.jpg", name: "Clinical Research Microscope", category: "Health", wiki: "Microscope" },
  { file: "topic-hl-dna.jpg", name: "Biomedical Research Lab", category: "Health", wiki: "Biotechnology" },
  { file: "topic-hl-yoga.jpg", name: "Sunrise Wellness Practice", category: "Health", wiki: "Yoga" },
  { file: "topic-ms-piano.jpg", name: "Concert Grand Piano Keys", category: "Music", wiki: "Grand piano" },
  { file: "topic-ms-guitar.jpg", name: "Electric Guitar Live Stage", category: "Music", wiki: "Electric guitar" },
  { file: "topic-ms-drums.jpg", name: "Acoustic Drum Kit Studio", category: "Music", wiki: "Drum kit" },
  { file: "topic-ms-sax.jpg", name: "Live Brass Saxophone Player", category: "Music", wiki: "Saxophone" },
  { file: "topic-cl-museum.jpg", name: "Art Museum Exhibition Hall", category: "Events", wiki: "British Museum" },
  { file: "topic-cl-theatre.jpg", name: "Historic Opera Theatre Hall", category: "Events", wiki: "Teatro alla Scala" },
  { file: "topic-cl-books.jpg", name: "Reading Room Book Stacks", category: "School", wiki: "Library of Congress" },
  { file: "topic-cl-market.jpg", name: "Night Lantern Street Market", category: "Social", wiki: "Night market" }
];

async function fetchWikiLeadImage(title) {
  const url =
    "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1" +
    `&titles=${encodeURIComponent(title)}&prop=pageimages&pithumbsize=1280&pilicense=free`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`Wiki API ${res.status}`);
  const data = await res.json();
  const page = Object.values(data.query?.pages ?? {})[0];
  const thumb = page?.thumbnail;
  const pageImageName = String(page?.pageimage || "");
  if (!thumb?.source || !pageImageName) return null;
  if (BAD_FILENAME_RE.test(pageImageName)) return null;

  let license = "Wikimedia Free License";
  let artist = "";
  const pageImage = `File:${pageImageName}`;
  try {
    const mRes = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(pageImage)}&prop=imageinfo&iiprop=extmetadata|mime`,
      { headers: { "User-Agent": UA } }
    );
    if (mRes.ok) {
      const mData = await mRes.json();
      const mp = Object.values(mData.query?.pages ?? {})[0];
      const info = mp?.imageinfo?.[0];
      if (info?.mime && info.mime !== "image/jpeg") return null;
      const lic = String(info?.extmetadata?.LicenseShortName?.value || "");
      if (lic) {
        if (BAD_LICENSE_RE.test(lic) || !FREE_LICENSE_RE.test(lic)) return null;
        license = lic;
      }
      artist = String(info?.extmetadata?.Artist?.value || "").replace(/<[^>]+>/g, "").trim().slice(0, 120);
    }
  } catch {
    // keep pilicense=free verified lead image
  }

  return {
    url: thumb.source,
    width: thumb.width,
    height: thumb.height,
    orientation: thumb.width >= thumb.height ? "landscape" : "portrait",
    license,
    artist,
    title: pageImage
  };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const creditsPath = path.join(OUT_DIR, "CREDITS.json");
  let credits = [];
  try {
    credits = JSON.parse(await fs.readFile(creditsPath, "utf8"));
  } catch {
    credits = [];
  }

  let added = 0;
  let skipped = 0;
  const usedTitles = new Set(credits.map(c => c.wikimediaTitle));

  for (const t of TARGETS) {
    const dest = path.join(OUT_DIR, t.file);
    try {
      const stat = await fs.stat(dest);
      if (stat.size >= 15_000) continue;
    } catch {
      // fetch below
    }

    try {
      const hit = await fetchWikiLeadImage(t.wiki);
      if (!hit || usedTitles.has(hit.title)) {
        console.warn(`SKIP: ${t.file} (${t.wiki})`);
        skipped++;
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      const imgRes = await fetch(hit.url, { headers: { "User-Agent": UA } });
      if (!imgRes.ok) {
        console.warn(`HTTP ${imgRes.status}: ${t.file}`);
        skipped++;
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      const ct = imgRes.headers.get("content-type") || "";
      if (!ct.includes("jpeg") && !ct.includes("jpg")) {
        console.warn(`SKIP type ${ct}: ${t.file}`);
        skipped++;
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.byteLength < 15_000 || buf.byteLength > 2_200_000) {
        console.warn(`SKIP size ${buf.byteLength}: ${t.file}`);
        skipped++;
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      await fs.writeFile(dest, buf);
      usedTitles.add(hit.title);
      credits = credits.filter(c => c.file !== t.file);
      credits.push({
        file: t.file,
        name: t.name,
        category: t.category,
        orientation: hit.orientation,
        bytes: buf.byteLength,
        wikimediaTitle: hit.title,
        license: hit.license,
        artist: hit.artist
      });
      added++;
      console.log(`OK ${t.file} (${Math.round(buf.byteLength / 1024)} KB) — ${hit.license}`);
    } catch (err) {
      console.warn(`ERR ${t.file}: ${err instanceof Error ? err.message : String(err)}`);
      skipped++;
    }
    await new Promise(r => setTimeout(r, 650));
  }

  await fs.writeFile(creditsPath, JSON.stringify(credits, null, 2), "utf8");
  console.log(`\nDONE: added ${added}, skipped ${skipped}, total credits ${credits.length}`);
}

main();
