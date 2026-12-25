"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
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
  Play,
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
import { PRESENTATION_DECKS_50 } from "@/lib/presentations-catalog-50";
import { getSlideTheme } from "@/lib/slides-engine";
import { SlidePreview } from "@/components/slides-studio-client";
import { VIDEO_CATALOG_30 } from "@/lib/video-catalog-30";
import { MiniVideoThumb } from "@/components/video-sequences-studio";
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
import { PRESENTATION_IDEAS_22 } from "@/lib/presentation-ideas-22";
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
  | "outros"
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
  { id: "presentations", label: "Presentation", meta: "22 Ideas + 50 Decks", icon: Presentation, ratioHint: "16:9" },
  { id: "broadcast", label: "Broadcast", meta: "25 Overlays", icon: Tv, ratioHint: "16:9" },
  { id: "church", label: "Church", meta: "10 Exact Designs", icon: Sparkles, ratioHint: "A3/16:9" },
  { id: "sports", label: "Football & Sports", meta: "15 Exact Designs", icon: Trophy, ratioHint: "A3/9:16" },
  { id: "corporate", label: "Corporate", meta: "16 Vector Artboards", icon: LayoutTemplate, ratioHint: "16:9" },
  { id: "events", label: "Events & Awards", meta: "9 Vector Posters", icon: Calendar, ratioHint: "A4" },
  { id: "intros", label: "YouTube Intro", meta: "15 intros · 10–15s", icon: Clapperboard, ratioHint: "16:9" },
  { id: "outros", label: "YouTube Outro", meta: "15 outros · 15–20s", icon: Play, ratioHint: "16:9" },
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
  const libraryCollections = useMemo(() => getMarketplaceCollections(), []);
  const unifiedItems = useMemo(
    () => searchMarketplace(globalQuery, { group: libraryGroup }),
    [globalQuery, libraryGroup]
  );

  // Graphics filters
  const [liveCategory, setLiveCategory] = useState<"All" | "Saved" | LiveGraphicCategory>("All");
  const [liveRatioFilter, setLiveRatioFilter] = useState<"All" | LiveGraphicAspectRatio>("All");
  const [liveMoodFilter, setLiveMoodFilter] = useState<"All" | LiveGraphicMood>("All");
  const [savedLiveTemplates, setSavedLiveTemplates] = useState<LiveGraphicTemplate[]>([]);
  const [hoveredLiveId, setHoveredLiveId] = useState<string | null>(null);
  const [liveFeedback, setLiveFeedback] = useState("");

  // Presentations filter
  const [deckCategory, setDeckCategory] = useState("All");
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

  const deckCategories = useMemo(() => {
    const s = new Set<string>(["All"]);
    PRESENTATION_DECKS_50.forEach(d => s.add(d.category));
    return Array.from(s);
  }, []);

  const q = globalQuery.trim().toLowerCase();

  const filteredDecks = useMemo(
    () =>
      PRESENTATION_DECKS_50.filter(d => {
        if (deckCategory !== "All" && d.category !== deckCategory) return false;
        if (!q) return true;
        return d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q) || d.author.toLowerCase().includes(q);
      }),
    [deckCategory, q]
  );

  const filteredIntros = useMemo(
    () =>
      VIDEO_CATALOG_30.filter(v => {
        if (v.kind !== "intro") return false;
        if (!q) return true;
        return v.name.toLowerCase().includes(q) || v.topic.toLowerCase().includes(q) || v.soundtrack.toLowerCase().includes(q);
      }),
    [q]
  );

  const filteredOutros = useMemo(
    () =>
      VIDEO_CATALOG_30.filter(v => {
        if (v.kind !== "outro") return false;
        if (!q) return true;
        return v.name.toLowerCase().includes(q) || v.topic.toLowerCase().includes(q) || v.soundtrack.toLowerCase().includes(q);
      }),
    [q]
  );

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
    setDeckCategory("All");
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
  const filteredPresIdeas = useMemo(() => {
    return PRESENTATION_IDEAS_22.filter(item => {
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

  return (
    <div className="mx-auto max-w-[1520px] space-y-6">
      {/* ── CANVA-STYLE DESIGN HERO & SEARCH ─────────────────────────── */}
      <section className="glass-panel rounded-2xl px-6 py-7 sm:px-8">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          {destination !== "home" && (
            <button
              type="button"
              onClick={() => openDestination("home")}
              className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 py-1 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.13] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" /> Back to Design Home
            </button>
          )}
          <h1
            className="text-[28px] font-semibold tracking-[-0.025em] text-[#f5f5f7] sm:text-[34px]"
          >
            {destination === "home" ? "What will you design today?" : `${destLabel} Templates`}
          </h1>
          <p className="mt-1.5 text-[13px] text-[#a1a1aa]">
            {destination === "home"
              ? "Choose a format to browse templates and launch its dedicated workspace — presentations, 10–20s video intros & outros, posters and broadcast graphics."
              : destination === "library"
                ? `One unified library (${libraryStats.total} templates) spanning posters, social graphics, presentations, intros, outros, and motion templates.`
                : destination === "presentations"
                ? "50 unique editable slide decks with real photography and matte editorial themes — export directly to PowerPoint (.pptx)."
                : destination === "intros"
                  ? "15 multi-act YouTube & broadcast intros (10–15s) with real photography and everyday stereo soundtracks."
                  : destination === "outros"
                    ? "15 YouTube end screens & cinema credits rolls (15–20s) with embedded stereo audio."
                    : "Click any template to open and customize inside the DRIX Design Canvas."}
          </p>

          <div className="relative mt-5 w-full max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
            <input
              type="text"
              value={globalQuery}
              onChange={e => setGlobalQuery(e.target.value)}
              placeholder={
                destination === "home"
                  ? "Search presentations, YouTube intros, outros, posters, flyers…"
                  : `Search ${destLabel.toLowerCase()}…`
              }
              className="glass-panel h-11 w-full rounded-xl pl-10 pr-4 text-[13.5px] text-[#f5f5f7] placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Format Launcher Row — Canva-style quick format picker */}
        <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-9">
          {FORMAT_TILES.map(tile => {
            const Icon = tile.icon;
            const active = destination === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => openDestination(tile.id)}
                className={`group flex flex-col items-center rounded-xl border px-2.5 py-3.5 text-center transition-all cursor-pointer backdrop-blur-xl ${
                  active
                    ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.14)] text-[#f5f5f7] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                    : "border-white/[0.09] bg-white/[0.035] text-[#f5f5f7] hover:border-white/[0.18] hover:bg-white/[0.07]"
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                    active
                      ? "border-[#ff3746]/55 bg-[#d11a2a] text-white"
                      : "border-white/[0.12] bg-white/[0.06] text-[#f5f5f7] group-hover:border-white/[0.2]"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <span className="mt-2.5 text-[12px] font-semibold leading-tight">{tile.label}</span>
                <span className="mt-0.5 font-mono text-[9.5px] text-[#a1a1aa]">{tile.meta}</span>
              </button>
            );
          })}
        </div>

        {/* Unified Library Strip — Single Entry for ALL 6 Format Groups */}
        <div className="glass-panel mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#a1a1aa]">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#f5f5f7]">
              Unified Library ({libraryStats.total})
            </span>
            <span>·</span>
            <span>{libraryStats.posters} Posters</span>
            <span>·</span>
            <span>{libraryStats.social} Social</span>
            <span>·</span>
            <span>{libraryStats.presentations} Decks</span>
            <span>·</span>
            <span>{libraryStats.intros} Intros</span>
            <span>·</span>
            <span>{libraryStats.outros} Outros</span>
            <span>·</span>
            <span>{libraryStats.motion} Motion</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLibraryGroup("all");
              openDestination("library");
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#ff3746] cursor-pointer"
          >
            Browse Unified Library <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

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
                  ["outros", `Outros (${libraryStats.outros})`],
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
                Events &amp; Awards ({VECTOR_ARTBOARD_CATALOG.filter(v => v.category === "Events").length})
              </button>
            </div>
            <Link
              href="/templates/graphics?mode=vector"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#ff3746]"
            >
              <Pencil className="h-3.5 w-3.5" /> Open Vector Studio
            </Link>
          </div>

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

      {/* ── HOME SHOWCASE: REAL VISUAL ROWS FOR EVERY FORMAT ─────────── */}
      {destination === "home" && (
        <div className="space-y-8">
          {/* Row 0: New Reference Vector Artboards (Corporate & Events) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                  Corporate &amp; Events · Vector Artboards
                </h2>
                <p className="text-[12px] text-[#a1a1aa]">Bold Swiss Geometric &amp; Editorial Data designs — exact editable SVG, typography, HTML &amp; PNG export</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDestination("corporate")}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
                >
                  Corporate ({VECTOR_ARTBOARD_CATALOG.filter(v => v.category === "Corporate").length})
                </button>
                <button
                  type="button"
                  onClick={() => openDestination("events")}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
                >
                  Events ({VECTOR_ARTBOARD_CATALOG.filter(v => v.category === "Events").length}) <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {VECTOR_ARTBOARD_CATALOG.slice(0, 6).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=vector&artboard=${encodeURIComponent(item.id)}`}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="relative flex h-[220px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/35 p-2">
                    <VectorArtboardPreview design={item} className="max-h-full max-w-full rounded-[3px] shadow-xl" />
                    <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                      {item.style}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="truncate text-[13px] font-semibold text-[#f5f5f7]">{item.name}</div>
                    <div className="text-[10.5px] text-[#a1a1aa]">{item.category} · {item.formatLabel}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
          {/* Row 0B: Broadcast Overlays (25), Church (10), Football & Sports (15) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                  Broadcast Overlays · 25 Transparent Graphics
                </h2>
                <p className="text-[12px] text-[#a1a1aa]">News, Football, Corporate, Weather, Podcast &amp; Church — exact 1920×1080 overlays with ?solo browser-source export</p>
              </div>
              <button
                type="button"
                onClick={() => openDestination("broadcast")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
              >
                See all 25 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BROADCAST_OVERLAYS_25.slice(0, 6).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=broadcast&item=${encodeURIComponent(item.id)}`}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="relative overflow-hidden border-b border-white/[0.08]">
                    <BroadcastOverlayPreview item={item} backdrop="field" className="w-full" />
                    <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                      {item.category}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="truncate text-[13px] font-semibold text-[#f5f5f7]">{item.fullLabel}</div>
                    <div className="text-[10.5px] text-[#a1a1aa]">1920×1080 · Transparent overlay</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                  Church (10) · Football &amp; Sports (15)
                </h2>
                <p className="text-[12px] text-[#a1a1aa]">Exact SVG &amp; CSS-variable artboards replacing the legacy Church, Football, Sports &amp; Events templates</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDestination("church")}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
                >
                  Church (10)
                </button>
                <button
                  type="button"
                  onClick={() => openDestination("sports")}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
                >
                  Sports &amp; Events (15) <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CHURCH_DESIGNS_10.slice(0, 3).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=church&item=${encodeURIComponent(item.id)}`}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="relative flex h-[220px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/35 p-2">
                    <ChurchDesignPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-xl" />
                    <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                      Church
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="truncate text-[13px] font-semibold text-[#f5f5f7]">{item.code} · {item.name}</div>
                    <div className="text-[10.5px] text-[#a1a1aa]">{item.formatLabel} · {item.width}×{item.height}</div>
                  </div>
                </Link>
              ))}
              {SPORTS_EVENTS_DESIGNS_15.slice(0, 3).map(item => (
                <Link
                  key={item.id}
                  href={`/templates/graphics?mode=sports&item=${encodeURIComponent(item.id)}`}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="relative flex h-[220px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/35 p-2">
                    <SportsEventPreview item={item} className="max-h-full max-w-full rounded-[3px] shadow-xl" />
                    <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                      {item.subCategory}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="truncate text-[13px] font-semibold text-[#f5f5f7]">{item.code} · {item.name}</div>
                    <div className="text-[10.5px] text-[#a1a1aa]">{item.formatLabel} · {item.width}×{item.height}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Row 1: Presentations (.PPTX + 22 Exact Design Ideas) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                  Presentations · .PPTX
                </h2>
                <p className="text-[12px] text-[#a1a1aa]">50 non-repeating decks with real editorial photography &amp; native PowerPoint export</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/templates/graphics?mode=slides"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-medium text-white hover:border-white/[0.13]"
                >
                  <Plus className="h-3.5 w-3.5" /> Blank Presentation
                </Link>
                <button
                  type="button"
                  onClick={() => openDestination("presentations")}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-semibold text-white hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                >
                  See all 50 <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDecks.slice(0, 6).map(d => {
                const t = getSlideTheme(d.themeId);
                return (
                  <Link
                    key={d.id}
                    href={`/templates/graphics?mode=slides&deck=${encodeURIComponent(d.id)}`}
                    className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.22]"
                  >
                    <div className="overflow-hidden border-b border-white/[0.09]">
                      <SlidePreview deck={d} slide={d.slides[0]} slideIndex={0} totalSlides={d.slides.length} theme={t} compact />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-white group-hover:text-[#f5f5f7]">{d.name}</div>
                        <div className="text-[10.5px] text-[#a1a1aa]">{d.category} · {t.name}</div>
                      </div>
                      <span className="shrink-0 rounded bg-[rgba(18,18,24,0.58)] px-2 py-0.5 font-mono text-[9.5px] text-[#a1a1aa]">
                        {d.slides.length} slides
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Row 2: YouTube Intros & Outros (10–20s w/ Audio) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                  YouTube Intros &amp; Outros (10–20s)
                </h2>
                <p className="text-[12px] text-[#a1a1aa]">Multi-act video openers &amp; end screens with everyday YouTube stereo soundtracks</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDestination("intros")}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-medium text-white hover:border-white/[0.13] cursor-pointer"
                >
                  Intros (15)
                </button>
                <button
                  type="button"
                  onClick={() => openDestination("outros")}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-semibold text-white hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                >
                  Outros (15) <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...filteredIntros.slice(0, 3), ...filteredOutros.slice(0, 3)].map(v => (
                <Link
                  key={v.id}
                  href={`/templates/graphics?mode=videos&video=${encodeURIComponent(v.id)}`}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.22]"
                >
                  <div className="relative overflow-hidden border-b border-white/[0.09]">
                    <MiniVideoThumb item={v} />
                    <span className="absolute left-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                      {v.kind} · {v.durationSec}s
                    </span>
                    <span className="absolute right-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] text-[#f5f5f7]">
                      w/ audio
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-white">{v.name}</div>
                      <div className="text-[10.5px] text-[#a1a1aa]">{v.topic} · {v.soundtrack}</div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[#a1a1aa]">{v.durationSec}s</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Row 3: Posters, Social & Broadcast Graphics */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                  Posters, Social &amp; Broadcast Graphics
                </h2>
                <p className="text-[12px] text-[#a1a1aa]">Drag-to-replace real photography, 1,500+ vector elements &amp; live studio export</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/templates/graphics"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-medium text-white hover:border-white/[0.13]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Open Canvas
                </Link>
                <button
                  type="button"
                  onClick={() => openDestination("posters")}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] font-semibold text-white hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                >
                  Browse all <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {LIVE_GRAPHIC_CATALOG.filter(t => !isLegacyTemplateReplaced({ category: t.category, name: t.name }) && (!q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)))
                .slice(0, 6)
                .map(item => (
                  <Link
                    key={item.id}
                    href={`/templates/graphics?template=${encodeURIComponent(item.id)}`}
                    className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.22]"
                  >
                    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden border-b border-white/[0.09] bg-[rgba(8,8,12,0.68)]">
                      <LiveGraphicCanvas template={item} animated={false} changedAt={0} backdrop={item.archetype === "podcast-dual-frame" ? "alpha" : "stage"} scale={0.35} />
                      <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#f5f5f7]">
                        {item.category} · {item.aspectRatio ?? "16:9"}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5">
                      <div className="truncate text-[13px] font-semibold text-white">{item.name}</div>
                      <div className="truncate text-[10.5px] text-[#a1a1aa]">{item.title}</div>
                    </div>
                  </Link>
                ))}
            </div>
          </section>
        </div>
      )}

      {/* ── PRESENTATIONS DEDICATED GALLERY (50 UNIQUE DECKS) ────────── */}
      {destination === "presentations" && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {deckCategories.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDeckCategory(c)}
                  className={`h-8 rounded-lg border px-3 text-[12px] font-medium transition-colors cursor-pointer ${
                    deckCategory === c ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <Link
              href="/templates/graphics?mode=slides"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#ff3746]"
            >
              <Plus className="h-3.5 w-3.5" /> Start Blank Deck
            </Link>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
                22 Distinct Design Ideas (Cover + Layout Pair)
              </h2>
              <Link
                href="/templates/graphics?mode=presentations"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12]"
              >
                Open Pair Viewer <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPresIdeas.map(pi => (
                <Link
                  key={pi.id}
                  href={`/templates/graphics?mode=presentations&item=${encodeURIComponent(pi.id)}`}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.24]"
                >
                  <div className="overflow-hidden border-b border-white/[0.09]">
                    <PresentationIdeaPreview item={pi} slide="cover" className="w-full" />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <span className="truncate text-[13px] font-semibold text-[#f5f5f7]">{pi.fullLabel}</span>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#a1a1aa]">2 slides</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <h2 className="pt-2 text-[17px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
            50 Multi-Slide Decks (.PPTX Export)
          </h2>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredDecks.map(d => {
              const t = getSlideTheme(d.themeId);
              return (
                <Link
                  key={d.id}
                  href={`/templates/graphics?mode=slides&deck=${encodeURIComponent(d.id)}`}
                  className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.22]"
                >
                  <div className="overflow-hidden border-b border-white/[0.09]">
                    <SlidePreview deck={d} slide={d.slides[0]} slideIndex={0} totalSlides={d.slides.length} theme={t} compact />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[14px] font-semibold text-white">{d.name}</h3>
                        <div className="flex shrink-0 items-center gap-1 pt-1">
                          <span className="h-2.5 w-2.5 rounded-full ring-1 ring-white/20" style={{ background: t.background }} />
                          <span className="h-2.5 w-2.5 rounded-full ring-1 ring-white/20" style={{ background: t.accent }} />
                        </div>
                      </div>
                      <p className="mt-1 line-clamp-1 text-[11.5px] text-[#a1a1aa]">{d.slides[0]?.subtitle}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/[0.09] pt-2.5 text-[10.5px] text-[#a1a1aa]">
                      <span>{d.category} · {t.name}</span>
                      <span className="font-mono">{d.slides.length} slides · .PPTX</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ── YOUTUBE INTROS & OUTROS DEDICATED GALLERY (10–20s w/ Audio) ─ */}
      {(destination === "intros" || destination === "outros") && (
        <div className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openDestination("intros")}
                className={`h-8 rounded-lg border px-3.5 text-[12px] font-semibold transition-colors cursor-pointer ${destination === "intros" ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"}`}
              >
                YouTube Intros (15 · 10–15s)
              </button>
              <button
                type="button"
                onClick={() => openDestination("outros")}
                className={`h-8 rounded-lg border px-3.5 text-[12px] font-semibold transition-colors cursor-pointer ${destination === "outros" ? "border-white/[0.2] bg-white/[0.13] text-[#f5f5f7]" : "border-transparent text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f5f5f7]"}`}
              >
                YouTube Outros (15 · 15–20s)
              </button>
            </div>
            <Link
              href="/templates/graphics?mode=videos"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3.5 text-[12px] font-medium text-white hover:border-[#ff3746]/50"
            >
              Open Video Studio
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {(destination === "intros" ? filteredIntros : filteredOutros).map(v => (
              <Link
                key={v.id}
                href={`/templates/graphics?mode=videos&video=${encodeURIComponent(v.id)}`}
                className="glass-panel group flex flex-col overflow-hidden rounded-xl transition-all hover:border-white/[0.22]"
              >
                <div className="relative overflow-hidden border-b border-white/[0.09]">
                  <MiniVideoThumb item={v} />
                  <span className="absolute left-2.5 top-2.5 rounded bg-black/80 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-white">
                    {v.kind} · {v.durationSec}s
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] text-[#f5f5f7]">
                    Stereo Audio
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-[14px] font-semibold text-white">{v.name}</h3>
                    <p className="mt-1 truncate text-[11.5px] text-[#a1a1aa]">{v.subtitle}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.09] pt-2.5 text-[10.5px] text-[#a1a1aa]">
                    <span>{v.topic} · {v.choreography}</span>
                    <span className="font-mono">{v.soundtrack}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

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
                  <div className={`relative flex w-full items-center justify-center overflow-hidden ${isVertical || isSquare ? "h-[270px] bg-[rgba(8,8,12,0.68)] py-3" : "aspect-video bg-[rgba(8,8,12,0.68)]"}`}>
                    <div
                      className={
                        item.aspectRatio === "9:16"
                          ? "h-full aspect-[9/16] overflow-hidden rounded ring-1 ring-white/10"
                          : item.aspectRatio === "4:5"
                            ? "h-full aspect-[4/5] overflow-hidden rounded ring-1 ring-white/10"
                            : isSquare
                              ? "h-full aspect-square overflow-hidden rounded ring-1 ring-white/10"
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
                  </div>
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
