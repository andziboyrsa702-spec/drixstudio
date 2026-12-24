import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ffmpegPath = require("ffmpeg-static");

const OUT_DIR = path.resolve("public/audio/tracks");
const TMP_DIR = path.resolve("tmp_audio_dl_2");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const NEW_TRACKS = [
  { id: "film-exciting-trailer", filename: "film-exciting-trailer.mp3", title: "Exciting Trailer", artist: "Kevin MacLeod", genre: "Film Trailer Brass & Snare", mood: "Cinema", bpm: 120, startSec: 4, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Exciting%20Trailer.mp3" },
  { id: "church-amazing-grace", filename: "church-amazing-grace.mp3", title: "Amazing Grace", artist: "Kevin MacLeod", genre: "Pipe Organ, Piano & Clarinet", mood: "Church / Worship", bpm: 78, startSec: 6, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Amazing%20Grace%202011.mp3" },
  { id: "church-agnus-dei", filename: "church-agnus-dei.mp3", title: "Agnus Dei X", artist: "Kevin MacLeod", genre: "Sacred Choir & Pipe Organ", mood: "Church / Benediction", bpm: 72, startSec: 12, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Agnus%20Dei%20X.mp3" },
  { id: "church-private-reflection", filename: "church-private-reflection.mp3", title: "Private Reflection", artist: "Kevin MacLeod", genre: "Solo Soprano, Choir & Harp", mood: "Quiet Session", bpm: 74, startSec: 8, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Private%20Reflection.mp3" },
  { id: "biz-motivator", filename: "biz-motivator.mp3", title: "Motivator", artist: "Kevin MacLeod", genre: "Corporate Presentation Groove", mood: "Business / Keynote", bpm: 120, startSec: 8, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Motivator.mp3" },
  { id: "biz-presenterator", filename: "biz-presenterator.mp3", title: "Presenterator", artist: "Kevin MacLeod", genre: "Commercial Agency Theme", mood: "Business / Agency", bpm: 118, startSec: 4, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Presenterator.mp3" },
  { id: "tech-shiny-tech", filename: "tech-shiny-tech.mp3", title: "Shiny Tech", artist: "Kevin MacLeod", genre: "Modern Tech Electronic", mood: "Tech / Review", bpm: 128, startSec: 6, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Shiny%20Tech.mp3" },
  { id: "tech-live", filename: "tech-live.mp3", title: "Tech Live", artist: "Kevin MacLeod", genre: "Fast Electronic Pulse", mood: "Markets / Tech", bpm: 126, startSec: 8, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Tech%20Live.mp3" },
  { id: "news-sting", filename: "news-sting.mp3", title: "NewsSting", artist: "Kevin MacLeod", genre: "TV News Intro Brass & Drums", mood: "Broadcast News", bpm: 122, startSec: 0, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/NewsSting.mp3" },
  { id: "sport-heroic-age", filename: "sport-heroic-age.mp3", title: "Heroic Age", artist: "Kevin MacLeod", genre: "Epic Stadium Orchestra & Brass", mood: "Sports / Finals", bpm: 124, startSec: 12, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Heroic%20Age.mp3" },
  { id: "sport-take-a-chance", filename: "sport-take-a-chance.mp3", title: "Take a Chance", artist: "Kevin MacLeod", genre: "High-Energy Horns & Drums", mood: "Football / Action", bpm: 132, startSec: 6, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Take%20a%20Chance.mp3" },
  { id: "sport-eighties-action", filename: "sport-eighties-action.mp3", title: "Eighties Action", artist: "Kevin MacLeod", genre: "Arena Sports Intro Synth & Drums", mood: "Live Events", bpm: 120, startSec: 6, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Eighties%20Action.mp3" },
  { id: "film-at-launch", filename: "film-at-launch.mp3", title: "At Launch", artist: "Kevin MacLeod", genre: "Marching Snare & Cinematic Brass", mood: "Film Credits", bpm: 112, startSec: 10, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/At%20Launch.mp3" },
  { id: "film-evening-fall", filename: "film-evening-fall.mp3", title: "Evening Fall (Piano)", artist: "Kevin MacLeod", genre: "Reflective Contemporary Piano", mood: "Film Outro", bpm: 76, startSec: 6, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Evening%20Fall%20-%20Piano.mp3" },
  { id: "school-fresh-air", filename: "school-fresh-air.mp3", title: "Fresh Air", artist: "Kevin MacLeod", genre: "Warm Solo Keyboard Study", mood: "Education / School", bpm: 92, startSec: 6, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Fresh%20Air.mp3" },
  { id: "school-calmant", filename: "school-calmant.mp3", title: "Calmant", artist: "Kevin MacLeod", genre: "Calm Arpeggiated Piano", mood: "Course Wrap-Up", bpm: 84, startSec: 8, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Calmant.mp3" },
  { id: "weather-peace-of-mind", filename: "weather-peace-of-mind.mp3", title: "Peace of Mind", artist: "Kevin MacLeod", genre: "Atmospheric Piano & String Drone", mood: "Weather / Horizon", bpm: 80, startSec: 10, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Peace%20of%20Mind.mp3" },
  { id: "gala-consort-brass", filename: "gala-consort-brass.mp3", title: "Consort for Brass", artist: "Kevin MacLeod", genre: "Cathedral Brass Choir", mood: "Awards Gala", bpm: 96, startSec: 4, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Consort%20for%20Brass.mp3" },
  { id: "podcast-district-four", filename: "podcast-district-four.mp3", title: "District Four", artist: "Kevin MacLeod", genre: "Bouncy Funk Groove", mood: "Podcast Sign-Off", bpm: 118, startSec: 6, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/District%20Four.mp3" },
  { id: "music-balzan-groove", filename: "music-balzan-groove.mp3", title: "Balzan Groove", artist: "Kevin MacLeod", genre: "Violins, Percussion & Modern Groove", mood: "Music Session", bpm: 114, startSec: 10, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Balzan%20Groove.mp3" }
];

async function fetchOne(track) {
  const outFile = path.join(OUT_DIR, track.filename);
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 100_000) {
    console.log(`EXISTS ${track.filename}`);
    return { ...track, file: `/audio/tracks/${track.filename}`, durationSec: 22, license: "CC BY 4.0", source: "https://incompetech.com/music/royalty-free/" };
  }
  const tmpFile = path.join(TMP_DIR, `raw-${track.filename}`);
  try {
    const res = await fetch(track.url, { headers: { "User-Agent": "DRIX-Studio-Asset-Builder/1.0" } });
    if (!res.ok) {
      console.log(`SKIP ${track.filename}: HTTP ${res.status}`);
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(tmpFile, buf);
    execFileSync(ffmpegPath, [
      "-y",
      "-stream_loop", "-1",
      "-ss", String(track.startSec),
      "-t", "22",
      "-i", tmpFile,
      "-vn",
      "-ar", "44100",
      "-ac", "2",
      "-b:a", "112k",
      "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.15,afade=t=out:st=19.8:d=2.2",
      outFile
    ], { stdio: "ignore" });
    const kb = Math.round(fs.statSync(outFile).size / 1024);
    console.log(`OK ${track.filename} (${kb} KB)`);
    return {
      id: track.id,
      file: `/audio/tracks/${track.filename}`,
      title: track.title,
      artist: track.artist,
      genre: track.genre,
      mood: track.mood,
      bpm: track.bpm,
      durationSec: 22,
      license: "Creative Commons: By Attribution 4.0 (http://creativecommons.org/licenses/by/4.0/)",
      source: "https://incompetech.com/music/royalty-free/"
    };
  } catch (err) {
    console.log(`ERR ${track.filename}:`, err instanceof Error ? err.message : err);
    return null;
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
  }
}

async function run() {
  const existingPath = path.join(OUT_DIR, "CREDITS.json");
  const existing = fs.existsSync(existingPath) ? JSON.parse(fs.readFileSync(existingPath, "utf8")) : [];
  const results = [];
  const concurrency = 4;
  for (let i = 0; i < NEW_TRACKS.length; i += concurrency) {
    const chunk = NEW_TRACKS.slice(i, i + concurrency);
    const out = await Promise.all(chunk.map(fetchOne));
    for (const item of out) if (item) results.push(item);
  }
  const mergedMap = new Map();
  for (const item of [...existing, ...results]) mergedMap.set(item.id, item);
  const merged = Array.from(mergedMap.values());
  fs.writeFileSync(existingPath, JSON.stringify(merged, null, 2));
  try { fs.rmSync(TMP_DIR, { recursive: true, force: true }); } catch {}
  console.log(`\nTOTAL CREDITS TRACKS: ${merged.length}`);
}

void run();
