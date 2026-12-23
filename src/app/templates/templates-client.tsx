"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  AudioLines,
  Download,
  Film,
  LayoutTemplate,
  Mic2,
  Pencil,
  Plus,
  Radio,
  Scissors,
  Search,
  Star,
  Trash2,
  Video
} from "lucide-react";
import { createProject } from "@/app/auth/actions";
import {
  LIVE_GRAPHIC_CATALOG,
  renderLiveGraphicToPng,
  type LiveGraphicAspectRatio,
  type LiveGraphicCategory,
  type LiveGraphicMood,
  type LiveGraphicTemplate
} from "@/lib/live-graphic-template";
import { LiveGraphicCanvas } from "@/components/live-graphic-canvas";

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
const SAVED_LIVE_KEY = "drix_graphic_templates_v1";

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
    name: "Vertical Short / Reel / TikTok",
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
    description: "Multitrack DAW session with 7-band EQ, de-esser, Auto-Tune DSP, 3D spatial FX rack, and 24-bit/96 kHz WAV export.",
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
      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-[#c91522] text-[12px] font-medium text-white hover:bg-[#ed1c2b] disabled:opacity-50 cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5" />
      {pending ? "Creating project…" : label}
    </button>
  );
}

export function TemplatesClient() {
  const [viewMode, setViewMode] = useState<"live-graphics" | "sequences">("live-graphics");
  const [liveCategory, setLiveCategory] = useState<"All" | "Saved" | LiveGraphicCategory>("All");
  const [liveRatioFilter, setLiveRatioFilter] = useState<"All" | LiveGraphicAspectRatio>("All");
  const [liveMoodFilter, setLiveMoodFilter] = useState<"All" | LiveGraphicMood>("All");
  const [liveSearch, setLiveSearch] = useState("");
  const [savedLiveTemplates, setSavedLiveTemplates] = useState<LiveGraphicTemplate[]>([]);
  const [hoveredLiveId, setHoveredLiveId] = useState<string | null>(null);
  const [liveFeedback, setLiveFeedback] = useState("");

  const [category, setCategory] = useState<"All" | "Favorites" | TemplateCategory>("All");
  const [query, setQuery] = useState("");
  const [customTemplates, setCustomTemplates] = useState<StudioTemplate[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);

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
      const savedLiveRaw = localStorage.getItem(SAVED_LIVE_KEY);
      if (savedLiveRaw) setSavedLiveTemplates(JSON.parse(savedLiveRaw) as LiveGraphicTemplate[]);
    } catch {
      // ignore
    }
  }, []);

  const allLiveTemplates = useMemo(
    () => (liveCategory === "Saved" ? savedLiveTemplates : [...savedLiveTemplates, ...LIVE_GRAPHIC_CATALOG]),
    [savedLiveTemplates, liveCategory]
  );

  const filteredLive = useMemo(() => {
    const q = liveSearch.trim().toLowerCase();
    return allLiveTemplates.filter(item => {
      if (liveCategory !== "All" && liveCategory !== "Saved" && item.category !== liveCategory) return false;
      const itemRatio = item.aspectRatio ?? "16:9";
      if (liveRatioFilter !== "All" && itemRatio !== liveRatioFilter) return false;
      if (liveMoodFilter !== "All" && item.mood !== liveMoodFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.variant.toLowerCase().includes(q) ||
        (item.archetype ?? "").toLowerCase().includes(q) ||
        (item.fontFamily ?? "").toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q)
      );
    });
  }, [allLiveTemplates, liveCategory, liveRatioFilter, liveMoodFilter, liveSearch]);

  function sendTemplateToLive(template: LiveGraphicTemplate) {
    const handoff = { template, nonce: Date.now() };
    try {
      localStorage.setItem("drix_live_graphic_handoff_v1", JSON.stringify(handoff));
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel("drix-live-graphics");
        ch.postMessage(handoff);
        ch.close();
      }
      window.open("/live?graphics=1", "drix-live-studio");
      setLiveFeedback(`Sent “${template.name}” to Live Studio Preview.`);
    } catch {
      setLiveFeedback("Could not send template to Live Studio.");
    }
  }

  function downloadTemplatePng(template: LiveGraphicTemplate) {
    const transparent =
      template.archetype === "broadcast-desk" ||
      template.archetype === "worship-lyrics" ||
      template.archetype === "podcast-studio" ||
      template.archetype === "podcast-dual-frame" ||
      template.archetype === "sports-espn" ||
      template.archetype === "qa-spotlight";
    const dataUrl = renderLiveGraphicToPng(template, undefined, undefined, { transparent });
    if (!dataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = `${template.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    anchor.click();
    setLiveFeedback(`Downloaded crisp PNG for “${template.name}”.`);
  }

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

  const allTemplates = useMemo(() => [...customTemplates, ...BUILTIN_TEMPLATES], [customTemplates]);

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
    <div className="mx-auto max-w-[1520px] space-y-5">
      {/* Studio Mode Switcher Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#2a303c] bg-[#14171d] p-5">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#ed1c2b]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ed1c2b]" />
            DRIX LIVE GRAPHICS &amp; MOTION TEMPLATES
          </div>
          <h2 className="mt-1.5 text-[19px] font-semibold tracking-tight text-white">
            Editable live templates — design on canvas, push straight to Live Studio
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[#96a0b0]">
            Hover any broadcast template to preview live motion, customize layers directly on a 1920×1080 DRIX STUDIO canvas, export transparent 1080p PNGs, or send directly on air.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/templates/graphics"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#c91522] px-4 text-[12px] font-semibold text-white hover:bg-[#ed1c2b]"
          >
            <Pencil className="h-3.5 w-3.5" /> Open Live Canvas Studio
          </Link>
          <Link
            href="/brand"
            className="inline-flex h-9 items-center rounded-md border border-[#363e4d] bg-[#1a1f28] px-4 text-[12px] font-medium text-[#dce3ee] hover:bg-[#232936]"
          >
            Brand Kits &amp; Logos
          </Link>
        </div>
      </section>

      {/* Primary View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252b35] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("live-graphics")}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-[12.5px] font-semibold cursor-pointer ${
              viewMode === "live-graphics"
                ? "bg-[var(--elevated)] text-white ring-1 ring-[var(--hairline-strong)]"
                : "text-[#8e98a8] hover:bg-[#1a1f28] hover:text-white"
            }`}
          >
            <Radio className="h-3.5 w-3.5 text-[#ed1c2b]" />
            Live Broadcast &amp; Motion Templates
            <span className="rounded bg-[#11141a] px-1.5 py-0.5 font-mono text-[10px] text-[#cfd7e3]">
              {LIVE_GRAPHIC_CATALOG.length + savedLiveTemplates.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("sequences")}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-[12.5px] font-semibold cursor-pointer ${
              viewMode === "sequences"
                ? "bg-[var(--elevated)] text-white ring-1 ring-[var(--hairline-strong)]"
                : "text-[#8e98a8] hover:bg-[#1a1f28] hover:text-white"
            }`}
          >
            <Film className="h-3.5 w-3.5 text-[#3b9bff]" />
            Project &amp; Timeline Presets
            <span className="rounded bg-[#11141a] px-1.5 py-0.5 font-mono text-[10px] text-[#cfd7e3]">
              {allTemplates.length}
            </span>
          </button>
        </div>
        {liveFeedback && <span className="text-[11.5px] text-[#9fc0ff]">{liveFeedback}</span>}
      </div>

      {/* VIEW 1: LIVE GRAPHICS & MOTION TEMPLATE GALLERY */}
      {viewMode === "live-graphics" && (
        <div className="space-y-4">
          <div className="studio-toolbar space-y-2.5 rounded-md border border-[#282e39] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Video", "Social", "Podcast", "Church", "Sports", "News", "Corporate", "Events", "Saved"] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLiveCategory(cat)}
                    className={`h-8 rounded-md px-3 text-[12px] font-medium cursor-pointer ${
                      liveCategory === cat
                        ? "bg-[#c91522] text-white"
                        : "text-[#9ca6b6] hover:bg-[#232936] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-md border border-[#2d3544] bg-[#0f1218] p-0.5">
                  {(["All", "16:9", "9:16", "4:5", "1:1"] as const).map(ratio => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setLiveRatioFilter(ratio)}
                      className={`rounded px-2 py-1 font-mono text-[10px] font-medium cursor-pointer ${
                        liveRatioFilter === ratio ? "bg-[#242c3b] text-white" : "text-[#848f9f] hover:text-white"
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7786]" />
                  <input
                    type="text"
                    placeholder="Search 100+ live & video templates…"
                    value={liveSearch}
                    onChange={e => setLiveSearch(e.target.value)}
                    className="h-8 w-60 rounded-md border border-[#323a49] bg-[#0f1218] pl-8 pr-2.5 text-[12px] text-white"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#222833] pt-2">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#6e7888]">Style:</span>
              {(
                [
                  ["All", "All Styles"],
                  ["editorial-light", "Editorial Light & Luxury"],
                  ["photo-poster", "Photo Covers & Posters"],
                  ["dark-cinema", "Dark Cinema"],
                  ["broadcast-overlay", "Broadcast Overlays (Alpha)"]
                ] as const
              ).map(([moodKey, moodLabel]) => (
                <button
                  key={moodKey}
                  type="button"
                  onClick={() => setLiveMoodFilter(moodKey)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                    liveMoodFilter === moodKey
                      ? "border-[#ed1c2b] bg-[#2a171b] text-white"
                      : "border-[#2a313e] bg-[#13171f] text-[#95a0b1] hover:border-[#414b5e] hover:text-white"
                  }`}
                >
                  {moodLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredLive.map(item => {
              const isHovered = hoveredLiveId === item.id;
              const isVertical = item.aspectRatio === "9:16" || item.aspectRatio === "4:5";
              const isSquare = item.aspectRatio === "1:1";
              const fontLabel = (item.fontFamily || "Inter").split(",")[0].replace(/['"]/g, "");
              return (
                <article
                  key={item.id}
                  onMouseEnter={() => setHoveredLiveId(item.id)}
                  onMouseLeave={() => setHoveredLiveId(curr => (curr === item.id ? null : curr))}
                  className="group flex flex-col overflow-hidden rounded-lg border border-[#2a303c] bg-[#141820] transition hover:border-[#556178] hover:shadow-xl"
                >
                  {/* Real Art-Directed Live Canvas Showcase */}
                  <div
                    className={`relative flex w-full items-center justify-center overflow-hidden ${
                      isVertical || isSquare ? "h-[270px] bg-[#0c0e13] py-3" : "aspect-video bg-[#0a0c10]"
                    }`}
                  >
                    <div
                      className={
                        item.aspectRatio === "9:16"
                          ? "h-full aspect-[9/16] overflow-hidden rounded shadow-2xl ring-1 ring-white/10"
                          : item.aspectRatio === "4:5"
                            ? "h-full aspect-[4/5] overflow-hidden rounded shadow-2xl ring-1 ring-white/10"
                            : isSquare
                              ? "h-full aspect-square overflow-hidden rounded shadow-2xl ring-1 ring-white/10"
                              : "h-full w-full"
                      }
                    >
                      <LiveGraphicCanvas
                        template={item}
                        animated={isHovered}
                        changedAt={isHovered ? Date.now() - 10 : 0}
                        backdrop={item.archetype === "podcast-dual-frame" ? "alpha" : "stage"}
                        scale={isVertical ? 0.36 : 0.38}
                      />
                    </div>
                    <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
                      <span className="rounded bg-black/75 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#e5eaf2] backdrop-blur-sm">
                        {item.category}
                      </span>
                      <span className="rounded bg-black/75 px-2 py-0.5 font-mono text-[9.5px] uppercase text-[#a7b2c3] backdrop-blur-sm">
                        {item.aspectRatio ?? "16:9"}
                      </span>
                    </div>
                    <span className="pointer-events-none absolute right-2.5 top-2.5 rounded bg-black/75 px-2 py-0.5 font-mono text-[9px] text-[#cfd7e3] backdrop-blur-sm">
                      {fontLabel}
                    </span>
                  </div>

                  {/* Metadata + Color Swatches + Instant Actions */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[14px] font-semibold text-white">{item.name}</h3>
                        <div className="flex shrink-0 items-center gap-1 pt-0.5" title="Template palette">
                          <span className="h-3 w-3 rounded-full ring-1 ring-white/20" style={{ background: item.background }} />
                          <span className="h-3 w-3 rounded-full ring-1 ring-white/20" style={{ background: item.accent }} />
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-white/20"
                            style={{ background: item.accentSecondary || item.foreground }}
                          />
                        </div>
                      </div>
                      <p className="mt-1 truncate text-[11.5px] text-[#8d97a7]">
                        {item.title} — {item.subtitle}
                      </p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#252b36] pt-3">
                      <Link
                        href={`/templates/graphics?template=${encodeURIComponent(item.id)}`}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#242b38] px-3 text-[11.5px] font-semibold text-white hover:bg-[#313a4b]"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Customize in Studio
                      </Link>
                      <button
                        type="button"
                        onClick={() => sendTemplateToLive(item)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#c91522] px-3 text-[11.5px] font-semibold text-white hover:bg-[#ed1c2b] cursor-pointer"
                        title="Send directly to Live Studio Preview"
                      >
                        <Radio className="h-3.5 w-3.5" /> Live
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadTemplatePng(item)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#343d4d] bg-[#1a1f28] text-[#cfd7e3] hover:text-white cursor-pointer"
                        title="Download high-res PNG"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {filteredLive.length === 0 && (
            <div className="rounded-lg border border-dashed border-[#303746] p-10 text-center text-[12.5px] text-[#848e9e]">
              No live templates match your filter. Open the{" "}
              <Link href="/templates/graphics" className="text-[#9fc0ff] underline">
                Live Canvas Studio
              </Link>{" "}
              to build and save your own.
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: PROJECT & SEQUENCE TEMPLATES */}
      {viewMode === "sequences" && (
        <div className="space-y-4">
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
                        ? "bg-[#c91522] text-white"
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
                  placeholder="Search sequences…"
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
                <Plus className="h-3.5 w-3.5" /> New Custom Preset
              </button>
            </div>
          </div>

          {showBuilder && (
            <section className="studio-panel space-y-4 rounded-md border border-[#374053] p-5">
              <div className="text-[14px] font-semibold text-white">Save Reusable Production Sequence Preset</div>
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
                  className="h-9 rounded-md bg-[#c91522] px-4 text-[12.5px] font-medium text-white hover:bg-[#ed1c2b] cursor-pointer"
                >
                  Save Preset
                </button>
              </div>
            </section>
          )}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(tpl => {
              const Icon = iconFor(tpl);
              return (
                <article
                  key={tpl.id}
                  className="studio-card flex flex-col justify-between overflow-hidden rounded-lg border border-[#2b3240] bg-[#151920] transition-colors hover:border-[#495468]"
                >
                  {/* Visual Sequence Composition Schematic */}
                  <div className="border-b border-[#222222] bg-[#0b0b0c] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-[#333c4d] bg-[#1a202a] text-white">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="text-[10px] font-medium text-[#8690a0]">{tpl.category}</div>
                          <h2 className="text-[14px] font-semibold text-white">{tpl.name}</h2>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(tpl.id)}
                          title={favoriteIds.includes(tpl.id) ? "Remove from Favorites" : "Save to Favorites"}
                          className={`rounded p-1 cursor-pointer ${
                            favoriteIds.includes(tpl.id) ? "text-[#f59e0b]" : "text-[#586070] hover:text-[#cfd7e3]"
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${favoriteIds.includes(tpl.id) ? "fill-current" : ""}`} />
                        </button>
                        {tpl.isCustom && (
                          <button
                            type="button"
                            onClick={() => deleteCustomTemplate(tpl.id)}
                            className="rounded p-1 text-[#757575] hover:text-[#ed1c2b] cursor-pointer"
                            title="Delete custom template"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Visual mini timeline track lanes */}
                    <div className="mt-3 space-y-1 rounded border border-[#232934] bg-[#0a0d12] p-2">
                      <div className="flex items-center justify-between font-mono text-[9px] text-[#7c8798]">
                        <span>{tpl.resolution.toUpperCase()} · {tpl.fps} FPS</span>
                        <span>{tpl.aspectRatio}</span>
                      </div>
                      {tpl.tracks.slice(0, 4).map((track, idx) => (
                        <div key={track} className="flex items-center gap-1.5">
                          <span className="w-20 truncate font-mono text-[8.5px] text-[#8892a2]">{track}</span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-[2px] bg-[#151a22]">
                            <div
                              className="h-full rounded-[2px]"
                              style={{
                                width: `${65 + ((idx * 17) % 32)}%`,
                                marginLeft: `${(idx * 7) % 16}%`,
                                background:
                                  idx === 0
                                    ? "#2d8cff"
                                    : idx === 1
                                      ? "#22a06b"
                                      : idx === 2
                                        ? "#c98b2e"
                                        : "#8c5ee3"
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <p className="text-[12px] leading-relaxed text-[#949eaf]">{tpl.description}</p>
                    <form action={createProject} className="mt-4 space-y-2 border-t border-[#252b36] pt-3">
                      <input
                        name="name"
                        defaultValue={`${tpl.name} — ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                        required
                        maxLength={120}
                        className="h-8 w-full rounded-md border border-[#323a4b] bg-[#0f1218] px-2.5 text-[12px] text-white"
                      />
                      <input type="hidden" name="description" value={tpl.description} />
                      <input type="hidden" name="project_type" value={tpl.type} />
                      <input type="hidden" name="resolution" value={tpl.resolution} />
                      <input type="hidden" name="fps" value={String(tpl.fps)} />
                      <input type="hidden" name="aspect_ratio" value={tpl.aspectRatio} />
                      <input type="hidden" name="launch" value={tpl.launch} />
                      <LaunchButton label="Use Template & Launch" />
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
