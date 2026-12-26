"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Calendar,
  Clapperboard,
  Download,
  Film,
  LayoutTemplate,
  Mic2,
  Pencil,
  Plus,
  Presentation,
  Radio,
  Scissors,
  Search,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Tv,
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
import { PRESENTATION_DECKS_22 } from "@/lib/presentation-decks-220";
const DrixIntroStudio = dynamic(
  () => import("@/components/drix-intro-studio").then(m => m.DrixIntroStudio),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[56vh] w-full items-center justify-center rounded-xl border border-white/[0.08] bg-[#140e10] text-[12.5px] text-[#a3a8b5]">
        Loading YouTube Intro Studio…
      </div>
    )
  }
);
import { VectorArtboardPreview } from "@/components/vector-artboard-studio";
import { VECTOR_ARTBOARD_CATALOG } from "@/lib/vector-artboard-catalog";
import {
  BroadcastOverlayPreview,
  ChurchDesignPreview,
  PresentationIdeaPreview,
  SportsEventPreview
} from "@/components/exact-template-collections-studio";
import { BROADCAST_OVERLAY_CATEGORIES, BROADCAST_OVERLAYS_25, type BroadcastOverlayCategory } from "@/lib/broadcast-overlays-25";
import { CHURCH_DESIGNS_10 } from "@/lib/church-designs-10";
import { SPORTS_EVENTS_DESIGNS_15 } from "@/lib/sports-events-designs-15";
import { EVENT_POSTERS_20 } from "@/lib/event-posters-20";
import { EventPosterPreview } from "@/components/event-posters-studio";
import { isLegacyTemplateReplaced } from "@/lib/template-replacement-policy";
import {
  getMarketplaceCollections,
  getUnifiedLibraryStats,
  searchMarketplace,
  type UnifiedFormatGroup
} from "@/lib/engine/template-marketplace";

type DesignDestination =
  | "home"
  | "library"
  | "presentations"
  | "broadcast"
  | "church"
  | "sports"
  | "intros"
  | "posters"
  | "social"
  | "corporate"
  | "events"
  | "sequences";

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
  { id: "yt-4k-cinema", name: "YouTube 4K Cinema Production", category: "Video & Cinema", type: "video", resolution: "4k", fps: 24, aspectRatio: "16:9", launch: "editor", description: "24 fps 4K UHD widescreen timeline with Rec.709 grading workflow, V2 logo bug, A2 music ducking and captions.", tracks: ["V2 Logo", "V1 4K Main", "A1 Dialogue", "A2 Score"] },
  { id: "multicam-podcast", name: "Multi-Cam Studio Podcast", category: "Podcast & Broadcast", type: "podcast", resolution: "1080p", fps: 30, aspectRatio: "16:9", launch: "podcast", description: "2–4 camera interview setup with voice-activity auto-switching, per-camera sync offsets, and 48 kHz dialogue leveling.", tracks: ["CAM 1 Host", "CAM 2 Guest", "Wide Angle", "A1/A2 Mix"] },
  { id: "viral-shorts-916", name: "Vertical Short / Reel / TikTok", category: "Shorts & Social", type: "social", resolution: "1080p", fps: 60, aspectRatio: "9:16", launch: "shorts", description: "60 fps vertical 9:16 canvas with smart subject reframing, audio peak highlight detection, and bold hook captions.", tracks: ["9:16 Reframe", "Hook Captions", "Energy Peaks"] },
  { id: "church-live-broadcast", name: "Church & Event Live Broadcast", category: "Podcast & Broadcast", type: "video", resolution: "1080p", fps: 30, aspectRatio: "16:9", launch: "editor", description: "Broadcast-ready sermon and conference sequence with lower-third scripture/speaker graphics and loudness target.", tracks: ["V2 Lower-Third", "V1 Program", "A1 Broadcast Bus", "CC"] },
  { id: "vocal-music-daw", name: "Vocal Recording & Mix Master", category: "Audio & Music", type: "audio", resolution: "1080p", fps: 30, aspectRatio: "16:9", launch: "audio", description: "Multitrack DAW session with 7-band EQ, de-esser, pitch processing, 3D spatial FX rack, and 24-bit/96 kHz WAV export.", tracks: ["Lead Vocal", "Ad-Libs", "Instrumental Bed", "Master Bus"] },
  { id: "doc-interview-24", name: "Documentary & Client Interview", category: "Video & Cinema", type: "documentary", resolution: "4k", fps: 24, aspectRatio: "16:9", launch: "editor", description: "Cinema 24 fps narrative cut with color scope calibration, noise cleanup, and SRT/VTT subtitle delivery.", tracks: ["V2 B-Roll", "V1 A-Cam", "A1 Lav Mic", "CC SRT"] },
  { id: "ig-portrait-45", name: "Instagram & LinkedIn Portrait (4:5)", category: "Shorts & Social", type: "social", resolution: "1080p", fps: 30, aspectRatio: "4:5", launch: "editor", description: "4:5 portrait feed format tailored for LinkedIn thought leadership and Instagram carousels.", tracks: ["4:5 Frame", "Brand Bug", "Captions"] },
  { id: "square-promo-11", name: "Square Product Launch Promo (1:1)", category: "Shorts & Social", type: "social", resolution: "1080p", fps: 30, aspectRatio: "1:1", launch: "editor", description: "Clean 1:1 square commercial sequence for product reveals, ad spots, and multi-platform campaigns.", tracks: ["1:1 Main", "V2 Logo", "A2 Soundtrack"] },
  { id: "podcast-audio-master", name: "Audio-Only Podcast Episode Master", category: "Audio & Music", type: "audio", resolution: "1080p", fps: 30, aspectRatio: "16:9", launch: "audio", description: "Broadcast -16 LUFS stereo audio pipeline with hum removal, plosive filtering, and multiband voice compression.", tracks: ["Host Mic", "Guest Mic", "Intro/Outro Bed"] }
];

const FORMAT_TILES: Array<{
  id: Exclude<DesignDestination, "home">;
  label: string;
  meta: string;
  icon: typeof Presentation;
  ratioHint: string;
}> = [
  { id: "presentations", label: "Presentation", meta: "102 Decks × 10 Slides", icon: Presentation, ratioHint: "16:9" },
  { id: "broadcast", label: "Broadcast", meta: "25 Overlays", icon: Tv, ratioHint: "16:9" },
  { id: "church", label: "Church", meta: "10 Exact Designs", icon: Sparkles, ratioHint: "A3/16:9" },
  { id: "sports", label: "Football & Sports", meta: "15 Exact Designs", icon: Trophy, ratioHint: "A3/9:16" },
  { id: "corporate", label: "Corporate", meta: "16 Vector Artboards", icon: LayoutTemplate, ratioHint: "16:9" },
  { id: "events", label: "Events & Posters", meta: "40 Posters + 9 Vector", icon: Calendar, ratioHint: "4:5/A3" },
  { id: "intros", label: "YouTube Intros", meta: "30 Intros · Sound", icon: Clapperboard, ratioHint: "16:9" },
  { id: "social", label: "Social & School", meta: "Feed & Story", icon: Share2, ratioHint: "1:1" }
];

function LaunchButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#d11a2a] text-[12px] font-semibold text-white shadow-lg shadow-[#d11a2a]/20 transition-colors hover:bg-[#ff3746] disabled:opacity-50 cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5" />
      {pending ? "Creating project…" : label}
    </button>
  );
}

export function TemplatesClient() {
  const [destination, setDestination] = useState<DesignDestination>("home");
  const [globalQuery, setGlobalQuery] = useState("");
  const [libraryGroup, setLibraryGroup] = useState<"all" | UnifiedFormatGroup>("all");
  const libraryStats = useMemo(() => getUnifiedLibraryStats(), []);
  const libraryCollections = useMemo(
    () => (destination === "library" ? getMarketplaceCollections() : []),
    [destination]
  );
  const unifiedItems = useMemo(
    () =>
      destination === "library" || globalQuery.trim().length > 0
        ? searchMarketplace(globalQuery, { group: libraryGroup })
        : [],
    [destination, globalQuery, libraryGroup]
  );

  // Graphics filters
  const [liveCategory, setLiveCategory] = useState<"All" | "Saved" | LiveGraphicCategory>("All");
  const [liveRatioFilter, setLiveRatioFilter] = useState<"All" | LiveGraphicAspectRatio>("All");
  const [liveMoodFilter, setLiveMoodFilter] = useState<"All" | LiveGraphicMood>("All");
  const [savedLiveTemplates, setSavedLiveTemplates] = useState<LiveGraphicTemplate[]>([]);
  const [hoveredLiveId, setHoveredLiveId] = useState<string | null>(null);
  const [liveFeedback, setLiveFeedback] = useState("");

  // Presentations filter
  const [broadcastCat, setBroadcastCat] = useState<"All" | BroadcastOverlayCategory>("All");
  const [sportsCat, setSportsCat] = useState<"All" | "Football" | "Events & Sports">("All");

  // Sequence filters
  const [seqCategory, setSeqCategory] = useState<"All" | "Favorites" | TemplateCategory>("All");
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

  const q = globalQuery.trim().toLowerCase();

  const allLiveTemplates = useMemo(
    () => (liveCategory === "Saved" ? savedLiveTemplates : [...savedLiveTemplates, ...LIVE_GRAPHIC_CATALOG]),
    [savedLiveTemplates, liveCategory]
  );

  const filteredLive = useMemo(() => {
    return allLiveTemplates.filter(item => {
      if (liveCategory !== "Saved" && isLegacyTemplateReplaced({ category: item.category, name: item.name })) {
        return false;
      }
      if (destination === "posters" && liveCategory === "All") {
        if (!["Editorial", "School"].includes(item.category)) return false;
      } else if (destination === "social" && liveCategory === "All") {
        if (item.category !== "Social" && item.aspectRatio !== "1:1" && item.aspectRatio !== "9:16") return false;
      } else if (liveCategory !== "All" && liveCategory !== "Saved" && item.category !== liveCategory) {
        return false;
      }
      const itemRatio = item.aspectRatio ?? "16:9";
      if (liveRatioFilter !== "All" && itemRatio !== liveRatioFilter) return false;
      if (liveMoodFilter !== "All" && item.mood !== liveMoodFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        (item.archetype ?? "").toLowerCase().includes(q)
      );
    });
  }, [allLiveTemplates, destination, liveCategory, liveRatioFilter, liveMoodFilter, q]);

  const allTemplates = useMemo(() => [...customTemplates, ...BUILTIN_TEMPLATES], [customTemplates]);
  const filteredSequences = useMemo(
    () =>
      allTemplates.filter(t => {
        if (seqCategory === "Favorites" && !favoriteIds.includes(t.id)) return false;
        if (seqCategory !== "All" && seqCategory !== "Favorites" && t.category !== seqCategory) return false;
        if (!q) return true;
        return t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
      }),
    [allTemplates, seqCategory, favoriteIds, q]
  );

  function openDestination(next: DesignDestination) {
    setDestination(next);
    setLiveCategory("All");
    setLiveRatioFilter("All");
    setLiveMoodFilter("All");
    setLiveFeedback("");
  }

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
    setLiveFeedback(`Downloaded PNG for “${template.name}”.`);
  }

  function toggleFavorite(id: string) {
    setFavoriteIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try { localStorage.setItem(FAV_TPL_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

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
    try { localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(next)); } catch {}
    setNewName("");
    setNewDesc("");
    setShowBuilder(false);
    setSeqCategory("All");
  }

  function deleteCustomTemplate(id: string) {
    const next = customTemplates.filter(t => t.id !== id);
    setCustomTemplates(next);
    try { localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(next)); } catch {}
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

  const isGraphicsView = destination === "posters" || destination === "social";
  const isVectorView = destination === "corporate" || destination === "events";
  const filteredBroadcast = useMemo(() => {
    return BROADCAST_OVERLAYS_25.filter(item => {
      if (broadcastCat !== "All" && item.category !== broadcastCat) return false;
      if (!q) return true;
      return item.fullLabel.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [broadcastCat, q]);
  const filteredChurch = useMemo(() => {
    return CHURCH_DESIGNS_10.filter(item => {
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.code.toLowerCase().includes(q) || item.formatLabel.toLowerCase().includes(q);
    });
  }, [q]);
  const filteredSports = useMemo(() => {
    return SPORTS_EVENTS_DESIGNS_15.filter(item => {
      if (sportsCat !== "All" && item.subCategory !== sportsCat) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.subCategory.toLowerCase().includes(q) || item.code.toLowerCase().includes(q);
    });
  }, [sportsCat, q]);
  const filteredPresDecks = useMemo(() => {
    return PRESENTATION_DECKS_22.filter(item => {
      if (!q) return true;
      return item.fullLabel.toLowerCase().includes(q) || item.name.toLowerCase().includes(q);
    });
  }, [q]);
  const filteredVectorArtboards = useMemo(() => {
    return VECTOR_ARTBOARD_CATALOG.filter(item => {
      if (destination === "corporate" && item.category !== "Corporate") return false;
      if (destination === "events" && item.category !== "Events") return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.style.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [destination, q]);
  const destLabel = FORMAT_TILES.find(t => t.id === destination)?.label ?? "All Formats";
  const heroPoster = EVENT_POSTERS_20[4] ?? EVENT_POSTERS_20[0];
  const corporateCount = VECTOR_ARTBOARD_CATALOG.filter(v => v.category === "Corporate").length;
  const eventsVectorCount = VECTOR_ARTBOARD_CATALOG.filter(v => v.category === "Events").length;
  const categoryPills: Array<{ id: Exclude<DesignDestination, "home">; label: string }> = [
    { id: "presentations", label: `Presentation · ${PRESENTATION_DECKS_22.length}` },
    { id: "broadcast", label: `Broadcast · ${BROADCAST_OVERLAYS_25.length}` },
    { id: "church", label: `Church · ${CHURCH_DESIGNS_10.length}` },
    { id: "sports", label: `Sports · ${SPORTS_EVENTS_DESIGNS_15.length}` },
    { id: "corporate", label: `Corporate · ${corporateCount}` },
    { id: "events", label: `Events · ${EVENT_POSTERS_20.length} + ${eventsVectorCount}` },
    { id: "intros", label: "YouTube Intros · 30" },
    { id: "social", label: "Social & School" }
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-8">
      {/* ── HERO: DRIX HOME C (CRIMSON OBSIDIAN GLASS) ───────────────── */}
      {destination === "home" ? (
        <section className="space-y-5">
          <div className="grid grid-cols-1 items-center gap-8 rounded-[24px] border border-[#47333a] bg-[linear-gradient(110deg,#6d0f1f_0%,#22181b_65%)] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.42)] sm:p-10 lg:grid-cols-[1fr_520px] lg:gap-10">
            <div>
              <h1 className="text-[40px] font-bold leading-[1.05] tracking-[-0.03em] text-[#f3f4f7] sm:text-[52px]">
                What will you
                <br />
                design today?
              </h1>
              <p className="mb-6 mt-3.5 text-[15px] text-[#e8cfd3]">
                {libraryStats.total} templates for stage, screen and print.
              </p>

              <label className="flex h-12 w-full items-center gap-2.5 rounded-[12px] border border-[#47333a] bg-[#22181b]/95 px-4 transition focus-within:border-[#ff4d63]/70">
                <Search className="h-[18px] w-[18px] shrink-0 text-[#a3a8b5]" />
                <input
                  type="text"
                  value={globalQuery}
                  onChange={e => setGlobalQuery(e.target.value)}
                  aria-label="Search templates"
                  placeholder="Search presentations, YouTube intros, posters, flyers…"
                  className="flex-1 bg-transparent text-[14px] text-[#f3f4f7] placeholder:text-[#8f95a3] focus:outline-none"
                />
                {globalQuery && (
                  <button
                    type="button"
                    onClick={() => setGlobalQuery("")}
                    className="rounded px-1.5 py-0.5 text-[11px] text-[#a3a8b5] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </label>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLibraryGroup("all");
                    openDestination("library");
                  }}
                  className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] bg-[#d3112e] px-4 text-[12px] font-bold text-white shadow-[0_8px_22px_rgba(211,17,46,0.35)] transition hover:bg-[#e81c3a] cursor-pointer"
                >
                  Browse Unified Library <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <span className="text-[12.5px] text-[#a3a8b5]">
                  {libraryStats.posters} posters · {libraryStats.social} social · {libraryStats.presentations} decks · {libraryStats.intros} intros · {libraryStats.motion} motion
                </span>
              </div>
            </div>

            {heroPoster && (
              <Link
                href={`/templates/graphics?mode=eventPosters&item=${encodeURIComponent(heroPoster.id)}`}
                prefetch={false}
                title={`Open ${heroPoster.fullLabel}`}
                className="group relative flex h-[280px] items-center justify-center overflow-hidden rounded-[16px] bg-[#c41e2a] shadow-[0_18px_48px_rgba(0,0,0,0.45)] ring-1 ring-white/[0.10] transition hover:ring-white/[0.3] sm:h-[300px]"
              >
                <EventPosterPreview
                  item={heroPoster}
                  className="h-full max-h-full w-auto max-w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                  Edit {heroPoster.name} →
                </span>
              </Link>
            )}
          </div>

          {/* 8-Pill Category Strip */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {categoryPills.map(pill => (
              <button
                key={pill.id}
                type="button"
                onClick={() => openDestination(pill.id)}
                className="inline-flex h-[38px] items-center justify-center truncate rounded-[10px] border border-[#47333a] bg-[#22181b] px-3 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] hover:bg-[#2c1f23] cursor-pointer"
              >
                {pill.label}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-[20px] border border-[#47333a] bg-[linear-gradient(110deg,#4c0e1a_0%,#1b1315_70%)] px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <button
                type="button"
                onClick={() => openDestination("home")}
                className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#47333a] bg-[#22181b] px-3 py-1 text-[11px] font-medium text-[#f3f4f7] hover:border-[#6d5059] cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" /> Back to Design Home
              </button>
              <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[#f3f4f7] sm:text-[34px]">
                {destLabel} Templates
              </h1>
              <p className="mt-1 text-[13px] text-[#e8cfd3]">
                {destination === "library"
                  ? `One unified library (${libraryStats.total} templates) spanning posters, social graphics, presentations, intros, and motion templates.`
                  : destination === "presentations"
                  ? "102 editable 10-slide presentation decks (1,020 slides total) — drag, resize, edit inline & export to PowerPoint (.pptx) with embedded fonts."
                  : destination === "intros"
                    ? "30 animated 16:9 YouTube intros — 10 Classic + 10 4-Act Broadcast (10s) + 10 Styled FX (10s) with optional synthesized soundtracks."
                    : "Click any template to open and customize inside the DRIX Design Canvas."}
              </p>
            </div>
            <label className="flex h-11 w-full items-center gap-2.5 rounded-[12px] border border-[#47333a] bg-[#22181b] px-3.5 md:w-80">
              <Search className="h-4 w-4 shrink-0 text-[#a3a8b5]" />
              <input
                type="text"
                value={globalQuery}
                onChange={e => setGlobalQuery(e.target.value)}
                placeholder={`Search ${destLabel.toLowerCase()}…`}
                className="flex-1 bg-transparent text-[13px] text-[#f3f4f7] placeholder:text-[#8f95a3] focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {categoryPills.map(pill => {
              const active = destination === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => openDestination(pill.id)}
                  className={`inline-flex h-[34px] items-center justify-center rounded-[10px] border px-3 text-[11.5px] font-medium transition cursor-pointer ${
                    active
                      ? "border-[#ff4d63]/60 bg-[#d3112e] text-white"
                      : "border-[#47333a] bg-[#22181b] text-[#d6d9e0] hover:border-[#6d5059] hover:text-white"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Instant Search Results on Home when user types in hero search bar */}
      {destination === "home" && globalQuery.trim().length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-bold tracking-[-0.01em] text-[#f3f4f7]">
                Search results for “{globalQuery.trim()}”
              </h2>
              <p className="text-[12.5px] text-[#a3a8b5]">{unifiedItems.length} matching templates across all formats</p>
            </div>
            <button
              type="button"
              onClick={() => setGlobalQuery("")}
              className="inline-flex h-[36px] items-center rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] hover:border-[#6d5059] cursor-pointer"
            >
              Clear search
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {unifiedItems.slice(0, 24).map(item => (
              <Link
                key={item.id}
                href={item.href}
                prefetch={false}
                className="group block rounded-[16px] border border-[#3a272b] bg-[#1b1315] p-2 pb-3 text-left transition hover:border-[#5a5e6c]"
              >
                <div className="relative aspect-video w-full overflow-hidden rounded-[10px] bg-[#120b0d]">
                  {item.previewImageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewImageSrc}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                      {item.formatGroup}
                    </div>
                  )}
                </div>
                <b className="mx-1 mt-3 block truncate text-[14px] text-[#f3f4f7]">{item.name}</b>
                <span className="mx-1 block truncate text-[12px] text-[#a3a8b5]">
                  {item.category} · {item.aspectRatio}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── UNIFIED LIBRARY (ALL 6 FORMAT GROUPS IN ONE SEARCHABLE INDEX) ─ */}
      {destination === "library" && (
        <div className="space-y-5">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `All (${libraryStats.total})`],
                  ["posters", `Posters (${libraryStats.posters})`],
                  ["social", `Social (${libraryStats.social})`],
                  ["presentations", `Presentations (${libraryStats.presentations})`],
                  ["intros", `Intros (${libraryStats.intros})`],
                  ["motion", `Motion (${libraryStats.motion})`]
                ] as const
              ).map(([groupKey, label]) => (
                <button
                  key={groupKey}
                  type="button"
                  onClick={() => setLibraryGroup(groupKey)}
                  className={`h-8 rounded-lg border px-3 text-[11.5px] font-medium transition-colors cursor-pointer ${
                    libraryGroup === groupKey
                      ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]"
                      : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[10.5px] text-[#a1a1aa]">
              Showing {unifiedItems.length} result{unifiedItems.length === 1 ? "" : "s"}
            </span>
          </div>

          {!globalQuery.trim() && libraryGroup === "all" && (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              {libraryCollections.map(col => (
                <div key={col.id} className="glass-panel rounded-xl p-3.5">
                  <div className="text-[12.5px] font-semibold text-white">{col.title}</div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#a1a1aa]">{col.description}</p>
                  <div className="mt-2 font-mono text-[10px] text-[#a1a1aa]">{col.itemIds.length} curated items</div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {unifiedItems.slice(0, 60).map(item => (
              <Link
                key={item.id}
                href={item.href}
                prefetch={false}
                className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.22]"
              >
                <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.09] bg-[rgba(8,8,12,0.68)]">
                  {item.previewImageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewImageSrc}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                      {item.formatGroup}
                    </div>
                  )}
                  <span className="absolute left-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-white">
                    {item.formatGroup}
                  </span>
                  <span className="absolute right-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] text-[#f5f5f7]">
                    {item.aspectRatio}
                  </span>
                </div>
                <div className="px-3.5 py-2.5">
                  <div className="truncate text-[13px] font-semibold text-white">{item.name}</div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[10.5px] text-[#a1a1aa]">
                    <span className="truncate">{item.category}</span>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#a1a1aa]">{item.metaLabel}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {unifiedItems.length > 60 && (
            <p className="text-center font-mono text-[11px] text-[#a1a1aa]">
              Showing first 60 of {unifiedItems.length} matches — narrow by search or format tab above.
            </p>
          )}
        </div>
      )}

      {/* ── BROADCAST OVERLAYS (25 EXACT TRANSPARENT 1920×1080) ─────── */}
      {destination === "broadcast" && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["All", ...BROADCAST_OVERLAY_CATEGORIES] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBroadcastCat(cat)}
                  className={`h-8 rounded-lg border px-3 text-[12px] font-medium cursor-pointer ${
                    broadcastCat === cat ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Link
              href="/templates/graphics?mode=broadcast"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#ff3746]"
            >
              <Pencil className="h-3.5 w-3.5" /> Open Broadcast Studio
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredBroadcast.map(item => (
              <Link
                key={item.id}
                href={`/templates/graphics?mode=broadcast&item=${encodeURIComponent(item.id)}`}
                className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
              >
                <div className="relative overflow-hidden border-b border-white/[0.08]">
                  <BroadcastOverlayPreview item={item} backdrop="field" className="w-full" />
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                    {item.category}
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] text-[#a1a1aa]">
                    1920×1080 · ?solo
                  </span>
                </div>
                <div className="px-4 py-3">
                  <div className="truncate text-[13.5px] font-semibold text-[#f5f5f7]">{item.fullLabel}</div>
                  <div className="mt-0.5 text-[10.5px] text-[#a1a1aa]">Transparent overlay · Roboto Condensed · Wipe animation</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── CHURCH DESIGNS (10 EXACT SVG ARTBOARDS C01–C10) ──────────── */}
      {destination === "church" && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <span className="text-[12px] text-[#a1a1aa]">
              Showing {filteredChurch.length} of {CHURCH_DESIGNS_10.length} exact Church designs (legacy Church graphics replaced)
            </span>
            <Link
              href="/templates/graphics?mode=church"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#ff3746]"
            >
              <Pencil className="h-3.5 w-3.5" /> Open Church Studio
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredChurch.map(item => (
              <Link
                key={item.id}
                href={`/templates/graphics?mode=church&item=${encodeURIComponent(item.id)}`}
                className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
              >
                <div className="relative flex h-[290px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/35 p-3">
                  <ChurchDesignPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-2xl" />
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                    {item.code}
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] text-[#a1a1aa]">
                    {item.formatLabel}
                  </span>
                </div>
                <div className="px-4 py-3">
                  <div className="truncate text-[13.5px] font-semibold text-[#f5f5f7]">{item.name}</div>
                  <div className="mt-0.5 text-[10.5px] text-[#a1a1aa]">Exact SVG Artboard · {item.width}×{item.height}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── FOOTBALL, SPORTS & EVENTS (15 EXACT DESIGNS S01–S15) ─────── */}
      {destination === "sports" && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["All", "Football", "Events & Sports"] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSportsCat(cat)}
                  className={`h-8 rounded-lg border px-3 text-[12px] font-medium cursor-pointer ${
                    sportsCat === cat ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Link
              href="/templates/graphics?mode=sports"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#ff3746]"
            >
              <Pencil className="h-3.5 w-3.5" /> Open Sports Studio
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSports.map(item => (
              <Link
                key={item.id}
                href={`/templates/graphics?mode=sports&item=${encodeURIComponent(item.id)}`}
                className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
              >
                <div className="relative flex h-[300px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/35 p-3">
                  <SportsEventPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-2xl" />
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                    {item.subCategory}
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] text-[#a1a1aa]">
                    {item.formatLabel}
                  </span>
                </div>
                <div className="px-4 py-3">
                  <div className="truncate text-[13.5px] font-semibold text-[#f5f5f7]">{item.code} · {item.name}</div>
                  <div className="mt-0.5 text-[10.5px] text-[#a1a1aa]">Editable CSS tokens · {item.width}×{item.height}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── CORPORATE & EVENTS VECTOR ARTBOARDS (17 REFERENCE + 8 NEW) ── */}
      {isVectorView && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => openDestination("corporate")}
                className={`h-8 rounded-lg border px-3 text-[12px] font-medium cursor-pointer ${
                  destination === "corporate" ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                }`}
              >
                Corporate ({VECTOR_ARTBOARD_CATALOG.filter(v => v.category === "Corporate").length})
              </button>
              <button
                type="button"
                onClick={() => openDestination("events")}
                className={`h-8 rounded-lg border px-3 text-[12px] font-medium cursor-pointer ${
                  destination === "events" ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                }`}
              >
                Events &amp; Posters ({EVENT_POSTERS_20.length + VECTOR_ARTBOARD_CATALOG.filter(v => v.category === "Events").length})
              </button>
            </div>
            <div className="flex items-center gap-2">
              {destination === "events" && (
                <Link
                  href="/templates/graphics?mode=eventPosters"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#ff3746]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Open Event Posters Editor
                </Link>
              )}
              <Link
                href="/templates/graphics?mode=vector"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-white/[0.12]"
              >
                <Pencil className="h-3.5 w-3.5" /> Open Vector Studio
              </Link>
            </div>
          </div>

          {destination === "events" && (
            <div className="space-y-2.5">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                Event Posters 01–40 (Editable Photos &amp; Text)
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {EVENT_POSTERS_20.filter(item => {
                  if (!q) return true;
                  return item.fullLabel.toLowerCase().includes(q) || item.category.toLowerCase().includes(q) || item.formatLabel.toLowerCase().includes(q);
                }).map(item => (
                  <Link
                    key={item.id}
                    href={`/templates/graphics?mode=eventPosters&item=${encodeURIComponent(item.id)}`}
                    className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                  >
                    <div className="relative flex h-[300px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/35 p-3">
                      <EventPosterPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-2xl" />
                      <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                        {item.category}
                      </span>
                      <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] text-[#a1a1aa]">
                        {item.formatLabel}
                      </span>
                    </div>
                    <div className="px-4 py-3">
                      <div className="truncate text-[13.5px] font-semibold text-[#f5f5f7]">{item.fullLabel}</div>
                      <div className="mt-0.5 text-[10.5px] text-[#a1a1aa]">
                        {item.width}×{item.height} · {item.photoSlotsCount > 0 ? `${item.photoSlotsCount} photo slot${item.photoSlotsCount > 1 ? "s" : ""}` : "Typographic"}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVectorArtboards.map(item => (
              <Link
                key={item.id}
                href={`/templates/graphics?mode=vector&artboard=${encodeURIComponent(item.id)}`}
                className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
              >
                <div className="relative flex h-[280px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/35 p-3">
                  <VectorArtboardPreview design={item} className="max-h-full max-w-full rounded-[3px] shadow-2xl" />
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                    {item.style}
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] text-[#a1a1aa]">
                    {item.formatLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold text-[#f5f5f7]">{item.name}</div>
                    <div className="mt-0.5 text-[10.5px] text-[#a1a1aa]">
                      {item.category} · {item.isReference ? "Reference Design" : "New Original"} · {item.width}×{item.height}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── HOME SHOWCASE: DRIX HOME C ORDER & REAL DESIGNS ─────────── */}
      {destination === "home" && !globalQuery.trim() && (
        <div className="space-y-11 pt-2">
          {/* Row 1: Event posters · 01 to 40 (4 tall portrait cards matching mockup) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.01em] text-[#f3f4f7]">
                  Event posters · 01 to 40
                </h2>
                <p className="text-[13px] text-[#a3a8b5]">Tap any photo slot to drop in your own picture</p>
              </div>
              <button
                type="button"
                onClick={() => openDestination("events")}
                className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] cursor-pointer"
              >
                See all 40 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
              {EVENT_POSTERS_20.slice(0, 4).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=eventPosters&item=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="group block rounded-[16px] border border-[#3a272b] bg-[#1b1315] p-2 pb-3 text-left transition hover:border-[#5a5e6c]"
                >
                  <div className="relative flex h-[330px] items-center justify-center overflow-hidden rounded-[10px] bg-[#120b0d]">
                    <EventPosterPreview
                      item={item}
                      className="max-h-full max-w-full transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <b className="mx-1 mt-3 block truncate text-[14px] text-[#f3f4f7]">{item.name}</b>
                  <span className="mx-1 block text-[12px] text-[#a3a8b5]">{item.formatLabel}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Row 2: Corporate & Events · Vector artboards (3-column wide grid matching mockup) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.01em] text-[#f3f4f7]">
                  Corporate &amp; Events · Vector artboards
                </h2>
                <p className="text-[13px] text-[#a3a8b5]">Editable SVG, HTML and PNG export</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openDestination("corporate")}
                  className="inline-flex h-[38px] items-center gap-1 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] cursor-pointer"
                >
                  Corporate ({corporateCount})
                </button>
                <button
                  type="button"
                  onClick={() => openDestination("events")}
                  className="inline-flex h-[38px] items-center gap-1 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] cursor-pointer"
                >
                  Events ({eventsVectorCount})
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-3">
              {VECTOR_ARTBOARD_CATALOG.slice(0, 6).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=vector&artboard=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="group block rounded-[16px] border border-[#3a272b] bg-[#1b1315] p-2 pb-3 text-left transition hover:border-[#5a5e6c]"
                >
                  <div className="relative flex h-[236px] items-center justify-center overflow-hidden rounded-[10px] bg-[#120b0d]">
                    <VectorArtboardPreview
                      design={item}
                      className="max-h-full max-w-full transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <b className="mx-1 mt-3 block truncate text-[14px] text-[#f3f4f7]">{item.name}</b>
                  <span className="mx-1 block text-[12px] text-[#a3a8b5]">{item.category} · {item.formatLabel}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Row 3: Broadcast Overlays (25) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.01em] text-[#f3f4f7]">
                  Broadcast Overlays · 25 Transparent Graphics
                </h2>
                <p className="text-[13px] text-[#a3a8b5]">News, Football, Corporate, Weather, Podcast &amp; Church — exact 1920×1080 overlays with ?solo browser-source export</p>
              </div>
              <button
                type="button"
                onClick={() => openDestination("broadcast")}
                className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] cursor-pointer"
              >
                See all 25 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-3">
              {BROADCAST_OVERLAYS_25.slice(0, 6).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=broadcast&item=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="group block rounded-[16px] border border-[#3a272b] bg-[#1b1315] p-2 pb-3 text-left transition hover:border-[#5a5e6c]"
                >
                  <div className="relative overflow-hidden rounded-[10px]">
                    <BroadcastOverlayPreview item={item} backdrop="field" className="w-full" />
                  </div>
                  <b className="mx-1 mt-3 block truncate text-[14px] text-[#f3f4f7]">{item.fullLabel}</b>
                  <span className="mx-1 block text-[12px] text-[#a3a8b5]">{item.category} · 1920×1080</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Row 4: Church (10) · Football & Sports (15) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.01em] text-[#f3f4f7]">
                  Church (10) · Football &amp; Sports (15)
                </h2>
                <p className="text-[13px] text-[#a3a8b5]">Exact SVG &amp; CSS-variable artboards for ministry, matchday and live events</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openDestination("church")}
                  className="inline-flex h-[38px] items-center gap-1 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] cursor-pointer"
                >
                  Church (10)
                </button>
                <button
                  type="button"
                  onClick={() => openDestination("sports")}
                  className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] cursor-pointer"
                >
                  Sports &amp; Events (15) <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-3">
              {CHURCH_DESIGNS_10.slice(0, 3).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=church&item=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="group block rounded-[16px] border border-[#3a272b] bg-[#1b1315] p-2 pb-3 text-left transition hover:border-[#5a5e6c]"
                >
                  <div className="relative flex h-[220px] items-center justify-center overflow-hidden rounded-[10px] bg-[#120b0d] p-2">
                    <ChurchDesignPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-xl" />
                  </div>
                  <b className="mx-1 mt-3 block truncate text-[14px] text-[#f3f4f7]">{item.code} · {item.name}</b>
                  <span className="mx-1 block text-[12px] text-[#a3a8b5]">Church · {item.formatLabel}</span>
                </Link>
              ))}
              {SPORTS_EVENTS_DESIGNS_15.slice(0, 3).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=sports&item=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="group block rounded-[16px] border border-[#3a272b] bg-[#1b1315] p-2 pb-3 text-left transition hover:border-[#5a5e6c]"
                >
                  <div className="relative flex h-[220px] items-center justify-center overflow-hidden rounded-[10px] bg-[#120b0d] p-2">
                    <SportsEventPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-xl" />
                  </div>
                  <b className="mx-1 mt-3 block truncate text-[14px] text-[#f3f4f7]">{item.code} · {item.name}</b>
                  <span className="mx-1 block text-[12px] text-[#a3a8b5]">{item.subCategory} · {item.formatLabel}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Row 5: Presentations (102 Decks × 10 Slides) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.01em] text-[#f3f4f7]">
                  Presentations · 102 Decks × 10 Slides
                </h2>
                <p className="text-[13px] text-[#a3a8b5]">Full-screen live slide editor with drag, resize, inline typing &amp; embedded-font .PPTX export</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Link
                  href="/templates/graphics?mode=presentations"
                  className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Open Slide Editor
                </Link>
                <button
                  type="button"
                  onClick={() => openDestination("presentations")}
                  className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-[#47333a] bg-[#22181b] px-3.5 text-[12px] font-medium text-[#f3f4f7] transition hover:border-[#6d5059] cursor-pointer"
                >
                  See all 102 <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-3">
              {filteredPresDecks.slice(0, 6).map(deck => (
                <Link
                  key={deck.id}
                  href={`/templates/graphics?mode=presentations&item=${encodeURIComponent(deck.id)}`}
                  prefetch={false}
                  className="group block rounded-[16px] border border-[#3a272b] bg-[#1b1315] p-2 pb-3 text-left transition hover:border-[#5a5e6c]"
                >
                  <div className="overflow-hidden rounded-[10px]">
                    <PresentationIdeaPreview item={deck} slide="cover" className="w-full" />
                  </div>
                  <b className="mx-1 mt-3 block truncate text-[14px] text-[#f3f4f7]">{deck.fullLabel}</b>
                  <span className="mx-1 block text-[12px] text-[#a3a8b5]">10 slides · .PPTX &amp; HTML export</span>
                </Link>
              ))}
            </div>
          </section>

          {/* DrixStudio animated intro collection */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[#47333a] bg-[linear-gradient(110deg,#3d0f18_0%,#1b1315_70%)] px-6 py-5">
            <div>
              <h2 className="text-[20px] font-bold tracking-[-0.01em] text-[#f3f4f7]">DrixStudio Intro Collection</h2>
              <p className="mt-1 text-[13px] text-[#a3a8b5]">30 animated openers (10 classic + 10 4-act 10s + 10 styled FX 10s) · 1920 × 1080 · live editing &amp; optional soundtrack</p>
            </div>
            <button
              type="button"
              onClick={() => openDestination("intros")}
              className="inline-flex h-[38px] items-center gap-2 rounded-[10px] bg-[#d3112e] px-4 text-[12px] font-bold text-white transition hover:bg-[#e81c3a] cursor-pointer"
            >
              Explore intro templates <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </section>

          {/* Row 3: ALL NEW Posters, Social & Broadcast Graphics (Zero Legacy Posters) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                  Posters, Social &amp; Broadcast Graphics
                </h2>
                <p className="text-[12px] text-[#a1a1aa]">All-new editable SVG/HTML designs across Sports, Church, Events, Social &amp; Broadcast — click any design to edit or Send to Live Studio</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/templates/graphics?mode=broadcast"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-medium text-white hover:border-white/[0.13]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Open Live Editor
                </Link>
                <button
                  type="button"
                  onClick={() => openDestination("broadcast")}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-semibold text-white hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                >
                  Browse all new <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BROADCAST_OVERLAYS_25.slice(6, 8).map(item => (
                <Link
                  key={`home-new-${item.id}`}
                  href={`/templates/graphics?mode=broadcast&item=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="relative overflow-hidden border-b border-white/[0.09]">
                    <BroadcastOverlayPreview item={item} backdrop="field" className="w-full" />
                    <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                      Broadcast · {item.category}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="truncate text-[13px] font-semibold text-white">{item.fullLabel}</div>
                    <div className="truncate text-[10.5px] text-[#a1a1aa]">Transparent 1920×1080 · Send to Live Studio</div>
                  </div>
                </Link>
              ))}
              {SPORTS_EVENTS_DESIGNS_15.slice(3, 5).map(item => (
                <Link
                  key={`home-new-${item.id}`}
                  href={`/templates/graphics?mode=sports&item=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="relative flex h-[220px] items-center justify-center overflow-hidden border-b border-white/[0.09] bg-black/35 p-2">
                    <SportsEventPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-xl" />
                    <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                      {item.subCategory} · {item.formatLabel}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="truncate text-[13px] font-semibold text-white">{item.code} · {item.name}</div>
                    <div className="truncate text-[10.5px] text-[#a1a1aa]">Editable CSS tokens · Send to Live Studio</div>
                  </div>
                </Link>
              ))}
              {CHURCH_DESIGNS_10.slice(3, 5).map(item => (
                <Link
                  key={`home-new-${item.id}`}
                  href={`/templates/graphics?mode=church&item=${encodeURIComponent(item.id)}`}
                  prefetch={false}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="relative flex h-[220px] items-center justify-center overflow-hidden border-b border-white/[0.09] bg-black/35 p-2">
                    <ChurchDesignPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-xl" />
                    <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                      Church · {item.formatLabel}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="truncate text-[13px] font-semibold text-white">{item.code} · {item.name}</div>
                    <div className="truncate text-[10.5px] text-[#a1a1aa]">Editable SVG Artboard · Send to Live Studio</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ── PRESENTATIONS DEDICATED GALLERY (22 DECKS × 10 SLIDES = 220) ── */}
      {destination === "presentations" && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <div className="text-[12px] text-[#a1a1aa]">
              Showing <span className="font-semibold text-white">{filteredPresDecks.length}</span> editable 10-slide decks ({filteredPresDecks.length * 10} slides total) · Legacy presentations removed
            </div>
            <Link
              href="/templates/graphics?mode=presentations"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#ff3746]"
            >
              <Pencil className="h-3.5 w-3.5" /> Open Interactive Editor
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredPresDecks.map(deck => (
              <Link
                key={deck.id}
                href={`/templates/graphics?mode=presentations&item=${encodeURIComponent(deck.id)}`}
                prefetch={false}
                className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
              >
                <div className="grid grid-cols-2 gap-px border-b border-white/[0.09] bg-white/[0.08]">
                  <PresentationIdeaPreview item={deck} slide="cover" className="w-full" />
                  <PresentationIdeaPreview item={deck} slide="content" className="w-full" />
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold text-[#f5f5f7]">{deck.fullLabel}</div>
                    <div className="mt-0.5 text-[10.5px] text-[#a1a1aa]">Click, drag, resize &amp; edit all 10 slides · .PPTX &amp; HTML</div>
                  </div>
                  <span className="shrink-0 rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[9.5px] text-[#a1a1aa]">
                    10 slides
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── DRIXSTUDIO INTRO COLLECTION ─────────────────────────────── */}
      {destination === "intros" && <DrixIntroStudio />}

      {/* ── POSTERS / SOCIAL / NEWS / EVENTS GRAPHICS GALLERY ────────── */}
      {isGraphicsView && (
        <div className="space-y-4">
          <div className="glass-panel space-y-2.5 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Video", "Social", "School", "Saved"] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLiveCategory(cat)}
                    className={`h-8 rounded-lg border px-3 text-[12px] font-medium transition-colors cursor-pointer ${
                      liveCategory === cat ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 rounded-md border border-[rgba(255,255,255,0.11)] bg-[rgba(10,10,14,0.60)] p-0.5">
                {(["All", "16:9", "9:16", "4:5", "1:1"] as const).map(ratio => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setLiveRatioFilter(ratio)}
                    className={`rounded px-2 py-1 font-mono text-[10px] font-medium cursor-pointer ${
                      liveRatioFilter === ratio ? "bg-[rgba(255,255,255,0.07)] text-white" : "text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.09] pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["All", "All Styles"],
                    ["editorial-light", "Editorial Light"],
                    ["photo-poster", "Photo Covers"],
                    ["dark-cinema", "Dark Cinema"],
                    ["broadcast-overlay", "Broadcast Overlays"]
                  ] as const
                ).map(([moodKey, moodLabel]) => (
                  <button
                    key={moodKey}
                    type="button"
                    onClick={() => setLiveMoodFilter(moodKey)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                      liveMoodFilter === moodKey
                        ? "border-[#ff3746]/50 bg-[rgba(18,18,24,0.58)] text-white"
                        : "border-white/[0.09] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:border-white/[0.13] hover:text-white"
                    }`}
                  >
                    {moodLabel}
                  </button>
                ))}
              </div>
              {liveFeedback && <span className="text-[11.5px] text-[#f5f5f7]">{liveFeedback}</span>}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredLive.map(item => {
              const isHovered = hoveredLiveId === item.id;
              const isVertical = item.aspectRatio === "9:16" || item.aspectRatio === "4:5";
              const isSquare = item.aspectRatio === "1:1";
              return (
                <article
                  key={item.id}
                  onMouseEnter={() => setHoveredLiveId(item.id)}
                  onMouseLeave={() => setHoveredLiveId(curr => (curr === item.id ? null : curr))}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.22]"
                >
                  <Link
                    href={`/templates/graphics?template=${encodeURIComponent(item.id)}`}
                    className={`relative flex w-full items-center justify-center overflow-hidden cursor-pointer ${isVertical || isSquare ? "h-[270px] bg-[rgba(8,8,12,0.68)] py-3" : "aspect-video bg-[rgba(8,8,12,0.68)]"}`}
                  >
                    <div
                      className={`pointer-events-none select-none ${
                        item.aspectRatio === "9:16"
                          ? "h-full aspect-[9/16] overflow-hidden rounded ring-1 ring-white/10"
                          : item.aspectRatio === "4:5"
                            ? "h-full aspect-[4/5] overflow-hidden rounded ring-1 ring-white/10"
                            : isSquare
                              ? "h-full aspect-square overflow-hidden rounded ring-1 ring-white/10"
                              : "h-full w-full"
                      }`}
                    >
                      <LiveGraphicCanvas
                        template={item}
                        animated={isHovered}
                        changedAt={isHovered ? Date.now() - 10 : 0}
                        backdrop={item.archetype === "podcast-dual-frame" ? "alpha" : "stage"}
                        scale={isVertical ? 0.36 : 0.38}
                      />
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="text-[14px] font-semibold text-white">{item.name}</h3>
                      <p className="mt-1 truncate text-[11.5px] text-[#a1a1aa]">{item.title} — {item.subtitle}</p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[rgba(255,255,255,0.09)] pt-3">
                      <Link
                        href={`/templates/graphics?template=${encodeURIComponent(item.id)}`}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-[rgba(255,255,255,0.10)] px-3 text-[11.5px] font-semibold text-white hover:bg-[rgba(255,255,255,0.11)]"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Open in Canvas
                      </Link>
                      <button type="button" onClick={() => sendTemplateToLive(item)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#ff3746] cursor-pointer">
                        <Radio className="h-3.5 w-3.5" /> Live
                      </button>
                      <button type="button" onClick={() => downloadTemplatePng(item)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[rgba(255,255,255,0.13)] bg-[rgba(255,255,255,0.06)] text-[#f5f5f7] hover:text-white cursor-pointer" title="Download PNG">
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ── PROJECT & TIMELINE PRESETS ───────────────────────────────── */}
      {destination === "sequences" && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["All", "Favorites", "Video & Cinema", "Podcast & Broadcast", "Shorts & Social", "Audio & Music", "Custom"] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSeqCategory(cat)}
                  className={`h-8 rounded-lg border px-3 text-[12px] font-medium transition-colors cursor-pointer ${
                    seqCategory === cat ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setShowBuilder(v => !v)} className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-white cursor-pointer">
              <Plus className="h-3.5 w-3.5" /> New Custom Preset
            </button>
          </div>

          {showBuilder && (
            <section className="glass-panel space-y-4 rounded-xl p-5">
              <div className="text-[14px] font-semibold text-white">Save Reusable Production Sequence Preset</div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <input type="text" placeholder="Template name" value={newName} onChange={e => setNewName(e.target.value)} className="h-9 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-3 text-[12.5px] text-white sm:col-span-2" />
                <select value={newRes} onChange={e => setNewRes(e.target.value as StudioTemplate["resolution"])} className="h-9 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 text-[12px] text-white">
                  <option value="1080p">1080p FHD</option>
                  <option value="1440p">1440p QHD</option>
                  <option value="4k">4K UHD</option>
                </select>
                <select value={newFps} onChange={e => setNewFps(Number(e.target.value))} className="h-9 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 text-[12px] text-white">
                  <option value={24}>24 fps</option>
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
                <select value={newAspect} onChange={e => setNewAspect(e.target.value as StudioTemplate["aspectRatio"])} className="h-9 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 text-[12px] text-white">
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="4:5">4:5</option>
                  <option value="1:1">1:1</option>
                </select>
                <select value={newLaunch} onChange={e => setNewLaunch(e.target.value)} className="h-9 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 text-[12px] text-white">
                  <option value="editor">Video Editor</option>
                  <option value="audio">Audio DAW</option>
                  <option value="podcast">Podcast Studio</option>
                  <option value="shorts">Shorts Factory</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input type="text" placeholder="Short description…" value={newDesc} onChange={e => setNewDesc(e.target.value)} className="h-9 flex-1 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-3 text-[12.5px] text-white" />
                <button type="button" onClick={handleSaveCustomTemplate} className="h-9 rounded-lg bg-[#d11a2a] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#ff3746] cursor-pointer">
                  Save Preset
                </button>
              </div>
            </section>
          )}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredSequences.map(tpl => {
              const Icon = iconFor(tpl);
              return (
                <article key={tpl.id} className="glass-panel flex flex-col justify-between overflow-hidden rounded-xl">
                  <div className="border-b border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-white">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="text-[10px] font-medium text-[#a1a1aa]">{tpl.category}</div>
                          <h2 className="text-[14px] font-semibold text-white">{tpl.name}</h2>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => toggleFavorite(tpl.id)} className={`rounded p-1 cursor-pointer ${favoriteIds.includes(tpl.id) ? "text-[#ffd60a]" : "text-[#71717a] hover:text-[#f5f5f7]"}`}>
                          <Star className={`h-3.5 w-3.5 ${favoriteIds.includes(tpl.id) ? "fill-current" : ""}`} />
                        </button>
                        {tpl.isCustom && (
                          <button type="button" onClick={() => deleteCustomTemplate(tpl.id)} className="rounded p-1 text-[#71717a] hover:text-[#ff453a] cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <p className="text-[12px] leading-relaxed text-[#a1a1aa]">{tpl.description}</p>
                    <form action={createProject} className="mt-4 space-y-2 border-t border-[rgba(255,255,255,0.09)] pt-3">
                      <input name="name" defaultValue={`${tpl.name} — ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`} required maxLength={120} className="h-8 w-full rounded-md border border-white/[0.13] bg-[rgba(10,10,14,0.60)] px-2.5 text-[12px] text-white" />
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
