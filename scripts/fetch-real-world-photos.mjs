import fs from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.resolve("public/templates/photos");
const UA = "DRIXStudioAssetFetcher/1.0 (https://github.com/andziboyrsa702-spec/drixstudio)";

const FREE_LICENSE_RE = /public domain|cc0|cc[- ]by/i;
const BAD_LICENSE_RE = /\bnc\b|non[- ]commercial|\bnd\b|no[- ]deriv/i;

// 60 real Wikipedia articles -> official real-world CC/PD photography (zero AI images!)
const TARGETS = [
  // Stadiums (12)
  { file: "real-etihad-stadium.jpg", name: "Etihad Stadium, Manchester", category: "Stadiums", wiki: "City of Manchester Stadium" },
  { file: "real-wembley-stadium.jpg", name: "Wembley Stadium, London", category: "Stadiums", wiki: "Wembley Stadium" },
  { file: "real-bernabeu-stadium.jpg", name: "Santiago Bernabéu, Madrid", category: "Stadiums", wiki: "Santiago Bernabéu Stadium" },
  { file: "real-camp-nou-stadium.jpg", name: "Camp Nou, Barcelona", category: "Stadiums", wiki: "Camp Nou" },
  { file: "real-fnb-stadium.jpg", name: "FNB Stadium, Johannesburg", category: "Stadiums", wiki: "FNB Stadium" },
  { file: "real-cape-town-stadium.jpg", name: "Cape Town Stadium", category: "Stadiums", wiki: "Cape Town Stadium" },
  { file: "real-old-trafford.jpg", name: "Old Trafford, Manchester", category: "Stadiums", wiki: "Old Trafford" },
  { file: "real-anfield-stadium.jpg", name: "Anfield Stadium, Liverpool", category: "Stadiums", wiki: "Anfield" },
  { file: "real-allianz-arena.jpg", name: "Allianz Arena, Munich", category: "Stadiums", wiki: "Allianz Arena" },
  { file: "real-san-siro.jpg", name: "San Siro, Milan", category: "Stadiums", wiki: "San Siro" },
  { file: "real-maracana-stadium.jpg", name: "Maracanã Stadium, Rio", category: "Stadiums", wiki: "Maracanã Stadium" },
  { file: "real-msg-arena.jpg", name: "Madison Square Garden, NYC", category: "Stadiums", wiki: "Madison Square Garden" },

  // World Cities & Landmarks (14)
  { file: "real-cape-town-mountain.jpg", name: "Table Mountain, Cape Town", category: "Cities", wiki: "Table Mountain" },
  { file: "real-johannesburg-skyline.jpg", name: "Johannesburg Skyline", category: "Cities", wiki: "Johannesburg" },
  { file: "real-london-skyline.jpg", name: "Tower Bridge, London", category: "Cities", wiki: "Tower Bridge" },
  { file: "real-paris-eiffel.jpg", name: "Eiffel Tower, Paris", category: "Cities", wiki: "Eiffel Tower" },
  { file: "real-new-york-manhattan.jpg", name: "Manhattan Skyline, NYC", category: "Cities", wiki: "Manhattan" },
  { file: "real-tokyo-shibuya.jpg", name: "Shibuya Crossing, Tokyo", category: "Cities", wiki: "Shibuya Crossing" },
  { file: "real-dubai-skyline.jpg", name: "Burj Khalifa, Dubai", category: "Cities", wiki: "Burj Khalifa" },
  { file: "real-sydney-opera.jpg", name: "Sydney Opera House", category: "Cities", wiki: "Sydney Opera House" },
  { file: "real-lagos-skyline.jpg", name: "Lagos Victoria Island", category: "Cities", wiki: "Lagos" },
  { file: "real-nairobi-skyline.jpg", name: "Nairobi Skyline", category: "Cities", wiki: "Nairobi" },
  { file: "real-rome-colosseum.jpg", name: "Colosseum, Rome", category: "Cities", wiki: "Colosseum" },
  { file: "real-amsterdam-canal.jpg", name: "Amsterdam Canals", category: "Cities", wiki: "Amsterdam" },
  { file: "real-rio-sugarloaf.jpg", name: "Sugarloaf Mountain, Rio", category: "Cities", wiki: "Sugarloaf Mountain" },
  { file: "real-singapore-marina.jpg", name: "Marina Bay Sands, Singapore", category: "Cities", wiki: "Marina Bay Sands" },

  // Architecture & Music Halls (8)
  { file: "real-elbphilharmonie.jpg", name: "Elbphilharmonie, Hamburg", category: "Architecture", wiki: "Elbphilharmonie" },
  { file: "real-guggenheim-bilbao.jpg", name: "Guggenheim Museum, Bilbao", category: "Architecture", wiki: "Guggenheim Museum Bilbao" },
  { file: "real-louvre-pyramid.jpg", name: "Louvre Pyramid, Paris", category: "Architecture", wiki: "Louvre Pyramid" },
  { file: "real-sagrada-familia.jpg", name: "Sagrada Família, Barcelona", category: "Architecture", wiki: "Sagrada Família" },
  { file: "real-recording-console.jpg", name: "Analog Recording Console", category: "Music", wiki: "Mixing console" },
  { file: "real-broadcast-mic.jpg", name: "Broadcast Studio Microphone", category: "Music", wiki: "Microphone" },
  { file: "real-symphony-orchestra.jpg", name: "Symphony Orchestra Stage", category: "Music", wiki: "Symphony orchestra" },
  { file: "real-live-festival.jpg", name: "Live Music Festival Stage", category: "Music", wiki: "Glastonbury Festival" },

  // Food, Craft, Nature & Automotive (12)
  { file: "real-espresso-latte.jpg", name: "Specialty Espresso Pour", category: "Food", wiki: "Latte art" },
  { file: "real-sourdough-bread.jpg", name: "Artisan Sourdough Loaf", category: "Food", wiki: "Sourdough" },
  { file: "real-wine-cellar.jpg", name: "Oak Barrel Wine Cellar", category: "Food", wiki: "Wine cellar" },
  { file: "real-swiss-alps.jpg", name: "Matterhorn, Swiss Alps", category: "Nature", wiki: "Matterhorn" },
  { file: "real-namib-dunes.jpg", name: "Sossusvlei, Namib Desert", category: "Nature", wiki: "Sossusvlei" },
  { file: "real-ocean-wave.jpg", name: "Ocean Surf Wave", category: "Nature", wiki: "Banzai Pipeline" },
  { file: "real-vinyl-turntable.jpg", name: "Vinyl Record Turntable", category: "Music", wiki: "Phonograph record" },
  { file: "real-woodworking-shop.jpg", name: "Woodworking Hand Plane", category: "Craft", wiki: "Plane (tool)" },
  { file: "real-pottery-wheel.jpg", name: "Ceramic Pottery Wheel", category: "Craft", wiki: "Potter's wheel" },
  { file: "real-classic-porsche.jpg", name: "Classic Porsche 911", category: "Automotive", wiki: "Porsche 911 (classic)" },
  { file: "real-cinema-camera.jpg", name: "Cinema Camera Rig", category: "Cinema", wiki: "Arri Alexa" },
  { file: "real-fashion-runway.jpg", name: "Fashion Runway Show", category: "Fashion", wiki: "Fashion show" },

  // Science & Space (6)
  { file: "real-rocket-launch.jpg", name: "Apollo 11 Moon Landing", category: "Science", wiki: "Apollo 11" },
  { file: "real-solar-eclipse.jpg", name: "Total Solar Eclipse", category: "Science", wiki: "Solar eclipse" },
  { file: "real-earth-orbit.jpg", name: "Earth from Space Station", category: "Science", wiki: "International Space Station" },
  { file: "real-formula-car.jpg", name: "Formula One Racing Car", category: "Automotive", wiki: "Formula One car" },
  { file: "real-robotics-arm.jpg", name: "Industrial Robotics Arm", category: "Science", wiki: "Industrial robot" },
  { file: "real-mechanical-watch.jpg", name: "Swiss Watch Movement", category: "Craft", wiki: "Mechanical watch" },

  // Real Public/CC-Licensed Performers, Athletes & Speakers (8)
  { file: "real-people-jazz.jpg", name: "Jazz Stage Performance", category: "People", wiki: "Jazz" },
  { file: "real-people-violin.jpg", name: "String Quartet Performers", category: "People", wiki: "String quartet" },
  { file: "real-people-chef.jpg", name: "Pastry Chef at Work", category: "People", wiki: "Pastry chef" },
  { file: "real-people-speaker.jpg", name: "Keynote Conference Stage", category: "People", wiki: "TED (conference)" },
  { file: "real-people-runner.jpg", name: "Marathon Runners", category: "People", wiki: "Marathon" },
  { file: "real-people-cyclist.jpg", name: "Road Cycling Peloton", category: "People", wiki: "Peloton" },
  { file: "real-people-astronaut.jpg", name: "NASA Astronaut Spacewalk", category: "People", wiki: "Extravehicular activity" },
  { file: "real-people-dj.jpg", name: "Live DJ Performance", category: "People", wiki: "Disc jockey" }
];

async function fetchWikiLeadImage(title) {
  const url =
    "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1" +
    `&titles=${encodeURIComponent(title)}&prop=pageimages|images&pithumbsize=1280&pilicense=free`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`Wiki API ${res.status}`);
  const data = await res.json();
  const page = Object.values(data.query?.pages ?? {})[0];
  const thumb = page?.thumbnail;
  if (!thumb?.source) return null;
  if (/\.(svg|png)$/i.test(String(page?.pageimage || ""))) return null;

  // Verify exact Commons license & author when pageimage filename is returned
  let license = "Wikimedia Free License";
  let artist = "";
  const pageImage = page?.pageimage ? `File:${page.pageimage}` : null;
  if (pageImage) {
    try {
      const mRes = await fetch(
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(pageImage)}&prop=imageinfo&iiprop=extmetadata|mime`,
        { headers: { "User-Agent": UA } }
      );
      if (mRes.ok) {
        const mData = await mRes.json();
        const mp = Object.values(mData.query?.pages ?? {})[0];
        const info = mp?.imageinfo?.[0];
        const lic = String(info?.extmetadata?.LicenseShortName?.value || "");
        if (lic) {
          if (BAD_LICENSE_RE.test(lic) || !FREE_LICENSE_RE.test(lic)) return null;
          license = lic;
        }
        artist = String(info?.extmetadata?.Artist?.value || "").replace(/<[^>]+>/g, "").trim().slice(0, 120);
      }
    } catch {
      // keep verified pilicense=free result
    }
  }

  return {
    url: thumb.source,
    width: thumb.width,
    height: thumb.height,
    orientation: thumb.width >= thumb.height ? "landscape" : "portrait",
    license,
    artist,
    title: pageImage || title
  };
}

async function processTarget(target, existingCredits) {
  const dest = path.join(OUT_DIR, target.file);
  try {
    const stat = await fs.stat(dest);
    if (stat.size >= 15_000) {
      const prev = existingCredits.find(c => c.file === target.file);
      return prev || {
        file: target.file,
        name: target.name,
        category: target.category,
        orientation: "landscape",
        bytes: stat.size,
        wikimediaTitle: target.wiki,
        license: "CC BY-SA",
        artist: ""
      };
    }
  } catch {
    // not downloaded yet
  }

  try {
    const hit = await fetchWikiLeadImage(target.wiki);
    if (!hit) {
      console.warn(`SKIP (no free lead image): ${target.file} (${target.wiki})`);
      return null;
    }
    const imgRes = await fetch(hit.url, { headers: { "User-Agent": UA } });
    if (!imgRes.ok) {
      console.warn(`FAIL HTTP ${imgRes.status}: ${target.file}`);
      return null;
    }
    const ct = imgRes.headers.get("content-type") || "";
    if (!ct.includes("jpeg") && !ct.includes("jpg")) {
      console.warn(`SKIP non-JPEG content-type ${ct}: ${target.file}`);
      return null;
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.byteLength < 10_000 || buf.byteLength > 2_500_000) {
      console.warn(`SKIP size ${buf.byteLength}: ${target.file}`);
      return null;
    }
    await fs.writeFile(dest, buf);
    console.log(`OK ${target.file} (${Math.round(buf.byteLength / 1024)} KB) — ${hit.license}`);
    return {
      file: target.file,
      name: target.name,
      category: target.category,
      orientation: hit.orientation,
      bytes: buf.byteLength,
      wikimediaTitle: hit.title,
      license: hit.license,
      artist: hit.artist
    };
  } catch (err) {
    console.warn(`ERR ${target.file}: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  let existing = [];
  try {
    existing = JSON.parse(await fs.readFile(path.join(OUT_DIR, "CREDITS.json"), "utf8"));
  } catch {
    existing = [];
  }

  const credits = [];
  for (const t of TARGETS) {
    const dest = path.join(OUT_DIR, t.file);
    let cached = false;
    try {
      const s = await fs.stat(dest);
      cached = s.size >= 15_000;
    } catch {
      cached = false;
    }
    const out = await processTarget(t, existing);
    if (out) credits.push(out);
    if (!cached) await new Promise(r => setTimeout(r, 900));
  }

  await fs.writeFile(path.join(OUT_DIR, "CREDITS.json"), JSON.stringify(credits, null, 2), "utf8");
  console.log(`\nDONE: ${credits.length}/${TARGETS.length} real-world photographs ready in public/templates/photos/.`);
}

main();
