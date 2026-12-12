"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  AudioLines,
  Film,
  LayoutTemplate,
  Mic2,
  Plus,
  Radio,
  Scissors,
  Search,
  Star,
  Trash2,
  Video
} from "lucide-react";
import { createProject } from "@/app/auth/actions";

type TemplateCategory = "Video & Cinema" | "Podcast & Broadcast" | "Shorts & Social" | "Audio & Music" | "Custom";

type StudioTemplate = {
  id: string;
  name: string;
  category: TemplateCategory;
  type: string;
  resolution: "720p" | "1080p" | "1440p" | "4k";
  fps: number;
  aspectRatio: "16:9" | "9:16" | "4:5" | "1:1";
  launch: string;
  description: string;
  tracks: string[];
  isCustom?: boolean;
};

const CUSTOM_TPL_KEY = "drix_custom_templates_v1";
const FAV_TPL_KEY = "drix_fav_templates_v1";

const BUILTIN_TEMPLATES: StudioTemplate[] = [
  {
    id: "yt-4k-cinema",
    name: "YouTube 4K Cinema Production",
    category: "Video & Cinema",
    type: "video",
    resolution: "4k",
    fps: 24,
    aspectRatio: "16:9",
    launch: "editor",
    description: "24 fps 4K UHD widescreen timeline with Rec.709 grading workflow, V2 logo bug, A2 music ducking and captions.",
    tracks: ["V2 Logo", "V1 4K Main", "A1 Dialogue", "A2 Score", "CC Subtitles"]
  },
  {
    id: "multicam-podcast",
    name: "Multi-Cam Studio Podcast",
    category: "Podcast & Broadcast",
    type: "podcast",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "16:9",
    launch: "podcast",
    description: "2–4 camera interview setup with voice-activity auto-switching, per-camera sync offsets, and 48 kHz dialogue leveling.",
    tracks: ["CAM 1 Host", "CAM 2 Guest", "Wide Angle", "A1/A2 Mix"]
  },
  {
    id: "viral-shorts-916",
    name: "Viral Vertical Short / Reel / TikTok",
    category: "Shorts & Social",
    type: "social",
    resolution: "1080p",
    fps: 60,
    aspectRatio: "9:16",
    launch: "shorts",
    description: "60 fps vertical 9:16 canvas with smart subject reframing, audio peak highlight detection, and bold hook captions.",
    tracks: ["9:16 Reframe", "Hook Captions", "Energy Peaks"]
  },
  {
    id: "church-live-broadcast",
    name: "Church & Event Live Broadcast",
    category: "Podcast & Broadcast",
    type: "video",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "16:9",
    launch: "editor",
    description: "Broadcast-ready sermon and conference sequence with lower-third scripture/speaker graphics and broadcast loudness target.",
    tracks: ["V2 Lower-Third", "V1 Program", "A1 Broadcast Bus", "CC"]
  },
  {
    id: "vocal-music-daw",
    name: "Vocal Recording & Auto-Tune Master",
    category: "Audio & Music",
    type: "audio",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "16:9",
    launch: "audio",
    description: "Multitrack DAW session with 6-band EQ, de-esser, Auto-Tune DSP, 3D spatial FX rack, and 24-bit/96 kHz WAV export.",
    tracks: ["Lead Vocal", "Ad-Libs", "Instrumental Bed", "Master Bus"]
  },
  {
    id: "doc-interview-24",
    name: "Documentary & Client Interview",
    category: "Video & Cinema",
    type: "documentary",
    resolution: "4k",
    fps: 24,
    aspectRatio: "16:9",
    launch: "editor",
    description: "Cinema 24 fps narrative cut with color scope calibration, noise cleanup, and SRT/VTT subtitle delivery.",
    tracks: ["V2 B-Roll", "V1 A-Cam", "A1 Lav Mic", "CC SRT"]
  },
  {
    id: "ig-portrait-45",
    name: "Instagram & LinkedIn Portrait (4:5)",
    category: "Shorts & Social",
    type: "social",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "4:5",
    launch: "editor",
    description: "High-retention 4:5 portrait feed format tailored for LinkedIn thought leadership and Instagram carousels.",
    tracks: ["4:5 Frame", "Brand Bug", "Captions"]
  },
  {
    id: "square-promo-11",
    name: "Square Product Launch Promo (1:1)",
    category: "Shorts & Social",
    type: "social",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "1:1",
    launch: "editor",
    description: "Clean 1:1 square commercial sequence for product reveals, ad spots, and multi-platform campaigns.",
    tracks: ["1:1 Main", "V2 Logo", "A2 Soundtrack"]
  },
  {
    id: "podcast-audio-master",
    name: "Audio-Only Podcast Episode Master",
    category: "Audio & Music",
    type: "audio",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "16:9",
    launch: "audio",
    description: "Broadcast -16 LUFS stereo audio pipeline with hum removal, plosive filtering, and multiband voice compression.",
    tracks: ["Host Mic", "Guest Mic", "Intro/Outro Bed"]
  }
];

function LaunchButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-[#2563eb] text-[12px] font-medium text-white hover:bg-[#3b82f6] disabled:opacity-50 cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5" />
      {pending ? "Creating project…" : label}
    </button>
  );
}

export function TemplatesClient() {
  const [category, setCategory] = useState<"All" | "Favorites" | TemplateCategory>("All");
  const [query, setQuery] = useState("");
  const [customTemplates, setCustomTemplates] = useState<StudioTemplate[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);

  // Custom template builder state
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newRes, setNewRes] = useState<StudioTemplate["resolution"]>("1080p");
  const [newFps, setNewFps] = useState(30);
  const [newAspect, setNewAspect] = useState<StudioTemplate["aspectRatio"]>("16:9");
  const [newLaunch, setNewLaunch] = useState("editor");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_TPL_KEY);
      if (raw) setCustomTemplates(JSON.parse(raw) as StudioTemplate[]);
      const favRaw = localStorage.getItem(FAV_TPL_KEY);
      if (favRaw) setFavoriteIds(JSON.parse(favRaw) as string[]);
    } catch {
      // ignore
    }
  }, []);

  function toggleFavorite(id: string) {
    setFavoriteIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAV_TPL_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const allTemplates = useMemo(
    () => [...customTemplates, ...BUILTIN_TEMPLATES],
    [customTemplates]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTemplates.filter(t => {
      if (category === "Favorites" && !favoriteIds.includes(t.id)) return false;
      if (category !== "All" && category !== "Favorites" && t.category !== category) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.aspectRatio.includes(q)
      );
    });
  }, [allTemplates, category, favoriteIds, query]);

  function handleSaveCustomTemplate() {
    if (!newName.trim()) return;
    const item: StudioTemplate = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      category: "Custom",
      type: newAspect === "9:16" ? "social" : newLaunch === "audio" ? "audio" : "video",
      resolution: newRes,
      fps: newFps,
      aspectRatio: newAspect,
      launch: newLaunch,
      description: newDesc.trim() || `Custom ${newRes.toUpperCase()} ${newFps}fps ${newAspect} production preset.`,
      tracks: ["V1 Main", "A1 Audio", "Brand Overlay"],
      isCustom: true
    };
    const next = [item, ...customTemplates];
    setCustomTemplates(next);
    try {
      localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setNewName("");
    setNewDesc("");
    setShowBuilder(false);
    setCategory("All");
  }

  function deleteCustomTemplate(id: string) {
    const next = customTemplates.filter(t => t.id !== id);
    setCustomTemplates(next);
    try {
      localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function iconFor(t: StudioTemplate) {
    if (t.launch === "podcast") return Mic2;
    if (t.launch === "shorts") return Scissors;
    if (t.launch === "audio") return AudioLines;
    if (t.category === "Podcast & Broadcast") return Radio;
    if (t.resolution === "4k") return Film;
    if (t.aspectRatio === "1:1" || t.aspectRatio === "4:5") return LayoutTemplate;
    return Video;
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#35435a] bg-[linear-gradient(115deg,#182438,#171c25_58%,#252035)] p-5">
        <div className="max-w-2xl">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8db5ff]">New · Visual broadcast design</div>
          <h2 className="mt-1 text-lg font-semibold text-white">Build real on-air graphics</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#aab6c8]">Browse designed lower thirds, church titles, sports scoreboards, podcast identities and event openers. Apply a Brand Kit, edit the layers and export clean SVG artwork.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/templates/graphics" className="inline-flex h-9 items-center rounded-lg bg-[#2563eb] px-4 text-xs font-semibold text-white hover:bg-[#3978ed]">Open Graphics Studio</Link>
          <Link href="/brand" className="inline-flex h-9 items-center rounded-lg border border-[#46536a] px-4 text-xs font-medium text-[#e1e8f3] hover:bg-white/5">Manage Brand Kits</Link>
        </div>
      </section>

      {/* Top Filter & Builder Toolbar */}
      <div className="studio-toolbar flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#2c3442] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", "Favorites", "Video & Cinema", "Podcast & Broadcast", "Shorts & Social", "Audio & Music", "Custom"] as const).map(
            cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`h-8 rounded-md px-3 text-[12px] font-medium cursor-pointer ${
                  category === cat
                    ? "bg-[#2563eb] text-white hover:bg-[#3b82f6]"
                    : "text-[#9a9a9a] hover:bg-[#2a3140] hover:text-white"
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e6e6e]" />
            <input
              type="text"
              placeholder="Search templates…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="h-8 w-48 rounded-md border border-[#343d4f] bg-[#11141a] pl-8 pr-2.5 text-[12px] text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowBuilder(v => !v)}
            className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Custom Template
          </button>
        </div>
      </div>

      {/* Custom Template Builder */}
      {showBuilder && (
        <section className="studio-panel space-y-4 rounded-md border border-[#374053] p-5">
          <div className="text-[14px] font-semibold text-white">Save Reusable Production Template</div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <input
              type="text"
              placeholder="Template name (e.g. Weekly Vlog 4K)"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[12.5px] text-white sm:col-span-2"
            />
            <select
              value={newRes}
              onChange={e => setNewRes(e.target.value as StudioTemplate["resolution"])}
              className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
            >
              <option value="1080p">1080p FHD</option>
              <option value="1440p">1440p QHD</option>
              <option value="4k">4K UHD</option>
            </select>
            <select
              value={newFps}
              onChange={e => setNewFps(Number(e.target.value))}
              className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
            >
              <option value={24}>24 fps</option>
              <option value={30}>30 fps</option>
              <option value={60}>60 fps</option>
            </select>
            <select
              value={newAspect}
              onChange={e => setNewAspect(e.target.value as StudioTemplate["aspectRatio"])}
              className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
            >
              <option value="16:9">16:9 Widescreen</option>
              <option value="9:16">9:16 Vertical</option>
              <option value="4:5">4:5 Portrait</option>
              <option value="1:1">1:1 Square</option>
            </select>
            <select
              value={newLaunch}
              onChange={e => setNewLaunch(e.target.value)}
              className="h-9 rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
            >
              <option value="editor">Open Video Editor</option>
              <option value="audio">Open Audio DAW</option>
              <option value="podcast">Open Podcast Studio</option>
              <option value="shorts">Open Shorts Factory</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Short description of workflow…"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              className="h-9 flex-1 rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[12.5px] text-white"
            />
            <button
              type="button"
              onClick={handleSaveCustomTemplate}
              className="h-9 rounded-md bg-[#2563eb] px-4 text-[12.5px] font-medium text-white hover:bg-[#3b82f6] cursor-pointer"
            >
              Save Template
            </button>
          </div>
        </section>
      )}

      {/* Template Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map(tpl => {
          const Icon = iconFor(tpl);
          const ratioBox =
            tpl.aspectRatio === "9:16"
              ? "h-12 w-7"
              : tpl.aspectRatio === "4:5"
                ? "h-11 w-9"
                : tpl.aspectRatio === "1:1"
                  ? "h-10 w-10"
                  : "h-9 w-16";
          return (
            <article
              key={tpl.id}
              className="studio-card flex flex-col justify-between rounded-md p-5 transition-colors hover:border-[#3c3c3c]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#394356] bg-[#252b38] text-white">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[#808080]">{tpl.category}</span>
                      <h2 className="text-[15px] font-semibold text-white">{tpl.name}</h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(tpl.id)}
                      title={favoriteIds.includes(tpl.id) ? "Remove from Favorites" : "Save to Favorites"}
                      className={`rounded p-1 cursor-pointer ${
                        favoriteIds.includes(tpl.id) ? "text-[#f2f2f2]" : "text-[#585858] hover:text-[#b5b5b5]"
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${favoriteIds.includes(tpl.id) ? "fill-current" : ""}`} />
                    </button>
                    <div
                      title={`Aspect Ratio ${tpl.aspectRatio}`}
                      className={`studio-well flex items-center justify-center rounded border border-[#3b4559] font-mono text-[9px] text-[#999] ${ratioBox}`}
                    >
                      {tpl.aspectRatio}
                    </div>
                    {tpl.isCustom && (
                      <button
                        type="button"
                        onClick={() => deleteCustomTemplate(tpl.id)}
                        className="rounded p-1 text-[#757575] hover:text-[#e5484d] cursor-pointer"
                        title="Delete custom template"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-[12.5px] leading-relaxed text-[#8f8f8f]">
                  {tpl.description}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  <span className="rounded border border-[#343d4f] bg-[#1b2028] px-2 py-0.5 font-mono text-[10px] text-[#d4d4d4]">
                    {tpl.resolution.toUpperCase()} · {tpl.fps} FPS
                  </span>
                  {tpl.tracks.map(tr => (
                    <span
                      key={tr}
                      className="rounded border border-[#2c3442] bg-[#202530] px-2 py-0.5 text-[10.5px] text-[#969696]"
                    >
                      {tr}
                    </span>
                  ))}
                </div>
              </div>

              <form action={createProject} className="mt-5 space-y-2 border-t border-[#2a313f] pt-4">
                <input
                  name="name"
                  defaultValue={`${tpl.name} — ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                  required
                  maxLength={120}
                  className="h-8 w-full rounded-md border border-[#323a4b] bg-[#11141a] px-2.5 text-[12px] text-white"
                />
                <input type="hidden" name="description" value={tpl.description} />
                <input type="hidden" name="project_type" value={tpl.type} />
                <input type="hidden" name="resolution" value={tpl.resolution} />
                <input type="hidden" name="fps" value={String(tpl.fps)} />
                <input type="hidden" name="aspect_ratio" value={tpl.aspectRatio} />
                <input type="hidden" name="launch" value={tpl.launch} />
                <LaunchButton label="Use Template & Launch" />
              </form>
            </article>
          );
        })}
      </div>
    </div>
  );
}
