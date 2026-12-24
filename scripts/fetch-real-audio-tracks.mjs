import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ffmpegPath = require("ffmpeg-static");

const OUT_DIR = path.resolve("public/audio/tracks");
const TMP_DIR = path.resolve("tmp_audio_dl");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

// 10 genuine CC BY 4.0 studio-recorded tracks (Kevin MacLeod / Incompetech)
// Trimmed cleanly to 22-second stereo 128kbps MP3s with smooth fade-in / fade-out
// so the full offline pack stays tiny (~3.4 MB) and loads instantaneously!
const TRACKS = [
  {
    id: "sa-anglo-zulu",
    filename: "sa-anglo-zulu.mp3",
    title: "AngloZulu (SA Heritage & Stadium)",
    artist: "Kevin MacLeod",
    genre: "South African Percussion, Choir & Brass",
    mood: "SA / Football Stadium",
    bpm: 118,
    startSec: 12,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/AngloZulu.mp3"
  },
  {
    id: "sa-kumasi-groove",
    filename: "sa-kumasi-groove.mp3",
    title: "Kumasi Groove (African Drums & Marimba)",
    artist: "Kevin MacLeod",
    genre: "African Percussion Ensemble & Marimba",
    mood: "SA / Afro Groove",
    bpm: 108,
    startSec: 8,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Kumasi%20Groove.mp3"
  },
  {
    id: "afro-house-paradise",
    filename: "afro-house-paradise.mp3",
    title: "Paradise Found (Afro / Tropical House)",
    artist: "Kevin MacLeod",
    genre: "Tropical / Afro-House Drums & Steel Synth",
    mood: "SA House / Creator Vlog",
    bpm: 116,
    startSec: 14,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Paradise%20Found.mp3"
  },
  {
    id: "marimba-whimsy",
    filename: "marimba-whimsy.mp3",
    title: "Whimsy Groove (African Marimba & Tumba)",
    artist: "Kevin MacLeod",
    genre: "Conga, Bells & Marimba Ensemble",
    mood: "Travel / Lifestyle / Kids",
    bpm: 112,
    startSec: 6,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Whimsy%20Groove.mp3"
  },
  {
    id: "news-broadcast-real",
    filename: "news-theme.mp3",
    title: "Broadcast Newsroom Orchestra",
    artist: "Kevin MacLeod",
    genre: "Orchestral Horns & Broadcast Pulse",
    mood: "News & Live Desk",
    bpm: 124,
    startSec: 0,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/News%20Theme.mp3"
  },
  {
    id: "jazz-bossa-real",
    filename: "bossa-antigua.mp3",
    title: "Bossa Antigua (Live Jazz Guitar)",
    artist: "Kevin MacLeod",
    genre: "Recorded Guitar, Upright Bass & Drums",
    mood: "Podcast & Lounge",
    bpm: 96,
    startSec: 4,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Bossa%20Antigua.mp3"
  },
  {
    id: "vlog-inspired-real",
    filename: "inspired.mp3",
    title: "Inspired (YouTube Vlog Guitar)",
    artist: "Kevin MacLeod",
    genre: "Upbeat Acoustic/Electric Guitar & Beat",
    mood: "Everyday YouTube Intro",
    bpm: 120,
    startSec: 10,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Inspired.mp3"
  },
  {
    id: "funk-c-funk-real",
    filename: "c-funk.mp3",
    title: "C-Funk (Live Bongos & Brass)",
    artist: "Kevin MacLeod",
    genre: "70s Funk Guitar, Bongos & Horn Section",
    mood: "Sports / Hype / Football",
    bpm: 110,
    startSec: 4,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/C-Funk.mp3"
  },
  {
    id: "house-brain-dance-real",
    filename: "brain-dance.mp3",
    title: "Brain Dance (124 BPM Deep House)",
    artist: "Kevin MacLeod",
    genre: "Driving Club & Tech House",
    mood: "DJ Mix / Tech / Fashion",
    bpm: 124,
    startSec: 16,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Brain%20Dance.mp3"
  },
  {
    id: "chill-outro-real",
    filename: "groove-grove.mp3",
    title: "Groove Grove (Chill End-Screen)",
    artist: "Kevin MacLeod",
    genre: "Warm Downtempo Groove & Woodblock",
    mood: "YouTube 20s Outro",
    bpm: 88,
    startSec: 8,
    url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Groove%20Grove.mp3"
  }
];

async function run() {
  const credits = [];
  for (const track of TRACKS) {
    const tmpFile = path.join(TMP_DIR, `raw-${track.filename}`);
    const outFile = path.join(OUT_DIR, track.filename);
    try {
      const res = await fetch(track.url, {
        headers: { "User-Agent": "DRIX-Studio-Asset-Builder/1.0" }
      });
      if (!res.ok) {
        console.log(`SKIP ${track.filename}: HTTP ${res.status}`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(tmpFile, buf);

      // Trim to crisp 22s stereo 128kbps MP3 with loudnorm + smooth 0.15s in / 2.2s out fades
      execFileSync(ffmpegPath, [
        "-y",
        "-ss", String(track.startSec),
        "-t", "22",
        "-i", tmpFile,
        "-vn",
        "-ar", "44100",
        "-ac", "2",
        "-b:a", "128k",
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.15,afade=t=out:st=19.8:d=2.2",
        outFile
      ], { stdio: "ignore" });

      const sizeKb = Math.round(fs.statSync(outFile).size / 1024);
      console.log(`OK ${track.filename} (${sizeKb} KB, 22s master)`);
      credits.push({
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
      });
    } catch (err) {
      console.log(`ERR ${track.filename}:`, err instanceof Error ? err.message : err);
    } finally {
      try { fs.unlinkSync(tmpFile); } catch {}
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, "CREDITS.json"), JSON.stringify(credits, null, 2));
  try { fs.rmSync(TMP_DIR, { recursive: true, force: true }); } catch {}
  console.log(`\nDONE: ${credits.length}/${TRACKS.length} real 22s mastered stereo MP3 tracks saved.`);
}

void run();
