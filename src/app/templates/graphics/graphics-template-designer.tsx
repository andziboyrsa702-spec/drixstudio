"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileUp,
  Image as ImageIcon,
  ImagePlus,
  Layers3,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Radio,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  Search,
  Shapes,
  Trash2,
  Undo2,
  Unlock,
  Video,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import {
  DESIGNER_COLOR_PALETTES,
  drawLiveGraphicTemplate,
  getAspectDimensions,
  isVideoTemplate,
  LIVE_GRAPHIC_CATALOG,
  MOTION_VIDEO_PRESETS,
  renderLiveGraphicToPng,
  STUDIO_TEMPLATE_PHOTOS,
  TEMPLATE_FONT_FAMILIES,
  type LiveGraphicAnimation,
  type LiveGraphicArchetype,
  type LiveGraphicAspectRatio,
  type LiveGraphicCategory,
  type LiveGraphicCustomLayer,
  type LiveGraphicCustomLayerKind,
  type LiveGraphicMotionPreset,
  type LiveGraphicPhotoFilter,
  type LiveGraphicStylePreset,
  type LiveGraphicTemplate,
  type LiveGraphicVariant,
  type LiveTextSlot,
  type LiveTextSlotBoundsMap
} from "@/lib/live-graphic-template";
import {
  DRIX_TEXT_EFFECTS,
  SURFACE_TEXTURES,
  type DrixTextEffect,
  type SurfaceTextureKind
} from "@/lib/drix-fonts-textures";
import { removeImageBackgroundToPng } from "@/lib/background-removal";
import { DrixFontPicker } from "@/components/drix-font-picker";
import { LiveGraphicCanvas, type CanvasBackdropMode, type CanvasRenderEngineMode } from "@/components/live-graphic-canvas";
import { DesignElementsBrowser } from "@/components/design-elements-browser";
import type { ExactCollectionKind } from "@/components/exact-template-collections-studio";

const StudioModeLoader = () => (
  <div className="flex h-[68vh] w-full items-center justify-center rounded-xl border border-white/[0.08] bg-[#0b0b10] text-[12px] text-[#a1a1aa]">
    Loading studio workspace…
  </div>
);

const DrixIntroStudio = dynamic(
  () => import("@/components/drix-intro-studio").then(m => m.DrixIntroStudio),
  { ssr: false, loading: StudioModeLoader }
);
const VectorArtboardStudio = dynamic(
  () => import("@/components/vector-artboard-studio").then(m => m.VectorArtboardStudio),
  { ssr: false, loading: StudioModeLoader }
);
const ExactTemplateCollectionsStudio = dynamic(
  () => import("@/components/exact-template-collections-studio").then(m => m.ExactTemplateCollectionsStudio),
  { ssr: false, loading: StudioModeLoader }
);
const EventPostersStudio = dynamic(
  () => import("@/components/event-posters-studio").then(m => m.EventPostersStudio),
  { ssr: false, loading: StudioModeLoader }
);
import { isLegacyTemplateReplaced } from "@/lib/template-replacement-policy";
import { StudioExportMenu } from "@/components/studio-export-menu";
import { StudioViewMenu } from "@/components/studio-view-menu";
import {
  convertDocumentToLiveTemplate,
  convertLiveTemplateToDocument,
  createV2FromUnknown,
  patchDocumentFromLiveTemplate,
  validateDrixDocument,
  type DrixTemplateDocument
} from "@/lib/engine/template-document";
import { DEFAULT_SHADER_FX, type RenderBackendId, type ShaderFxUniforms } from "@/lib/engine/gpu-wasm-backends";

export type CloudBrandKit = {
  id: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: string;
  lowerThirdTitle: string;
  lowerThirdSubtitle: string;
};

export type CloudBrandLogo = {
  id: string;
  name: string;
  url: string;
};

type LeftToolTab = "templates" | "videos" | "photos" | "elements" | "layers" | "brand";

const SAVED_KEY = "drix_graphic_templates_v1";
const SAVED_V2_KEY = "drix_v2_documents_v1";
const BRAND_KEY = "drix_brand_kits_v1";
const LIVE_HANDOFF_KEY = "drix_live_graphic_handoff_v1";
const LIVE_BROADCAST_CHANNEL = "drix-live-graphics";

const FONT_FAMILIES = TEMPLATE_FONT_FAMILIES;

const PHOTO_FILTERS: Array<{ value: LiveGraphicPhotoFilter; label: string }> = [
  { value: "none", label: "Original" },
  { value: "cinematic", label: "Cinematic" },
  { value: "warm", label: "Warm Gold" },
  { value: "editorial-bw", label: "Editorial B&W" },
  { value: "vivid", label: "Vivid" },
  { value: "moody", label: "Moody" }
];

const CATEGORIES: Array<"All" | "Videos" | "Saved" | LiveGraphicCategory> = [
  "All",
  "Intros",
  "Outros",
  "Presentations",
  "Videos",
  "Events",
  "News",
  "Football",
  "Church",
  "School",
  "Business",
  "Sports",
  "Weather",
  "Health",
  "Music",
  "Podcast",
  "Video",
  "Social",
  "Corporate",
  "Saved"
];

const FEATURE_PHOTO_ARCHETYPES = new Set<LiveGraphicArchetype>([
  "split-editorial",
  "arch-poster",
  "polaroid-collage",
  "diagonal-split",
  "kinetic-typography",
  "glass-bento",
  "circle-spotlight",
  "podcast-studio",
  "swiss-poster",
  "podcast-cover"
]);

const ARCHETYPE_OPTIONS: Array<{ value: LiveGraphicArchetype; label: string }> = [
  { value: "video-intro", label: "Video Intro Title Sequence" },
  { value: "video-outro", label: "Video End-Screen Outro" },
  { value: "presentation-slide", label: "Presentation Slide (16:9 Deck)" },
  { value: "event-ticket", label: "Event Ticket / Pass" },
  { value: "event-editorial-gala", label: "Editorial Gala Poster" },
  { value: "event-festival-lineup", label: "Festival & Tour Lineup Poster" },
  { value: "event-marquee-countdown", label: "Stage Countdown Slate" },
  { value: "split-editorial", label: "50-50 Split Editorial" },
  { value: "arch-poster", label: "Kinfolk Arch Photo Frame Poster" },
  { value: "magazine-cover", label: "Vogue / GQ Magazine Masthead Cover" },
  { value: "polaroid-collage", label: "Multi-Polaroid Scrapbook Collage" },
  { value: "duotone-bold", label: "Spotify Bold Duotone Poster" },
  { value: "minimal-border-card", label: "Luxury Gallery Framed Invitation" },
  { value: "diagonal-split", label: "Dynamic 35° Diagonal Photo Split" },
  { value: "kinetic-typography", label: "Kinetic Repeating Typography Poster" },
  { value: "glass-bento", label: "Apple Keynote Bento Grid Slide" },
  { value: "ribbon-banner", label: "Luxury Diagonal Ribbon Banner" },
  { value: "circle-spotlight", label: "Circular Cutout Portrait Spotlight" },
  { value: "film-strip", label: "35mm Cinema Film Strip & Sprockets" },
  { value: "podcast-cover", label: "Podcast Guest Portrait Cover" },
  { value: "story-spotlight", label: "Full-Bleed Editorial Story (9:16 / 4:5)" },
  { value: "movie-poster", label: "Cinema / Festival Dramatic Poster" },
  { value: "swiss-poster", label: "Swiss Modernist Grid Poster" },
  { value: "worship-cinematic", label: "Cinematic Worship & Sanctuary Frame" },
  { value: "worship-lyrics", label: "Worship Lyrics Scrim (ProPresenter)" },
  { value: "youtube-impact", label: "YouTube High-Impact Creator Cover" },
  { value: "broadcast-desk", label: "Broadcast News Desk (Skewed + Clock)" },
  { value: "sports-espn", label: "Sports Pro Scorebug (Dual-Team)" },
  { value: "sports-versus", label: "Matchup VS Stadium Poster (45° Split)" },
  { value: "podcast-studio", label: "Podcast Glass Card + Portrait + EQ" },
  { value: "podcast-dual-frame", label: "Dual-Camera Podcast Frame (Alpha)" },
  { value: "countdown-orbital", label: "Orbital Ring Live Countdown" },
  { value: "editorial-magazine", label: "Editorial Magazine / Chapter Slate" },
  { value: "social-editorial", label: "Frosted Social Promo Card" },
  { value: "social-quote", label: "Editorial Pull-Quote / Scripture Card" },
  { value: "qa-spotlight", label: "Audience Q&A Live Spotlight" },
  { value: "schedule-agenda", label: "3-Slot Live Schedule / Agenda Board" }
];

function normalizeTemplate(raw: Partial<LiveGraphicTemplate>): LiveGraphicTemplate {
  const base = LIVE_GRAPHIC_CATALOG[0];
  return {
    ...base,
    ...raw,
    schemaVersion: 1,
    animation: raw.animation ?? "slide-up",
    animationDurationMs: raw.animationDurationMs ?? 600,
    showTicker: raw.showTicker ?? false,
    tickerText: raw.tickerText ?? "",
    customLayers: Array.isArray(raw.customLayers) ? raw.customLayers : []
  };
}

function makeLayer(
  kind: LiveGraphicCustomLayerKind,
  accent: string,
  foreground: string,
  options?: { imageSrc?: string; imageShape?: "rect" | "rounded" | "circle" | "arch"; name?: string }
): LiveGraphicCustomLayer {
  const id = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  if (kind === "image") {
    const shape = options?.imageShape ?? "rounded";
    const isCircle = shape === "circle";
    const isArch = shape === "arch";
    return {
      id,
      kind,
      name: options?.name || (isCircle ? "Circle Portrait" : isArch ? "Arch Photo Frame" : "Photo Frame"),
      x: 1280,
      y: 220,
      width: isCircle ? 420 : 440,
      height: isCircle ? 420 : isArch ? 560 : 440,
      text: "",
      fontSize: 24,
      fontWeight: 700,
      color: accent,
      background: "#181d26",
      strokeColor: accent,
      strokeWidth: 4,
      imageSrc: options?.imageSrc || "/templates/photos/speaker-portrait.jpg",
      imageShape: shape,
      opacity: 100,
      borderRadius: shape === "rect" ? 0 : 24,
      align: "center",
      visible: true
    };
  }
  if (kind === "circle") {
    return {
      id,
      kind,
      name: "Accent Circle",
      x: 1420,
      y: 120,
      width: 240,
      height: 240,
      text: "",
      fontSize: 24,
      fontWeight: 700,
      color: foreground,
      background: accent,
      strokeColor: "#ffffff",
      strokeWidth: 0,
      opacity: 90,
      borderRadius: 999,
      align: "center",
      visible: true
    };
  }
  if (kind === "live-badge") {
    return {
      id,
      kind,
      name: "LIVE Pulse Badge",
      x: 92,
      y: 62,
      width: 176,
      height: 48,
      text: "LIVE",
      fontSize: 22,
      fontWeight: 800,
      color: "#ffffff",
      background: "#ed1c2b",
      opacity: 100,
      borderRadius: 999,
      align: "center",
      visible: true
    };
  }
  if (kind === "pill") {
    return {
      id,
      kind,
      name: "Tag Pill",
      x: 92,
      y: 126,
      width: 260,
      height: 46,
      text: "EXCLUSIVE",
      fontSize: 20,
      fontWeight: 800,
      color: "#ffffff",
      background: accent,
      opacity: 95,
      borderRadius: 999,
      align: "center",
      visible: true
    };
  }
  if (kind === "rect") {
    return {
      id,
      kind,
      name: "Overlay Card",
      x: 1320,
      y: 740,
      width: 500,
      height: 170,
      text: "",
      fontSize: 24,
      fontWeight: 700,
      color: foreground,
      background: "#0d121a",
      opacity: 88,
      borderRadius: 14,
      align: "left",
      visible: true
    };
  }
  if (kind === "accent-bar") {
    return {
      id,
      kind,
      name: "Accent Bar",
      x: 1320,
      y: 740,
      width: 10,
      height: 170,
      text: "",
      fontSize: 20,
      fontWeight: 700,
      color: accent,
      background: accent,
      opacity: 100,
      borderRadius: 6,
      align: "left",
      visible: true
    };
  }
  if (kind === "divider") {
    return {
      id,
      kind,
      name: "Divider Line",
      x: 660,
      y: 540,
      width: 600,
      height: 4,
      text: "",
      fontSize: 18,
      fontWeight: 600,
      color: accent,
      background: accent,
      opacity: 90,
      borderRadius: 2,
      align: "left",
      visible: true
    };
  }
  return {
    id,
    kind: "text",
    name: "Text Layer",
    x: 660,
    y: 480,
    width: 640,
    height: 76,
    text: "Double-click or edit text",
    fontSize: 44,
    fontWeight: 800,
    color: foreground,
    background: "#000000",
    opacity: 100,
    borderRadius: 0,
    align: "center",
    visible: true
  };
}

export type DesignerInitialParams = {
  mode?: string;
  item?: string;
  deck?: string;
  artboard?: string;
  template?: string;
};

function resolveInitialDesignerState(params?: DesignerInitialParams) {
  const modeParam = params?.mode;
  let mode: "graphics" | "slides" | "videos" | "vector" | "exact" | "eventPosters" = "graphics";
  let exactCollection: ExactCollectionKind = "broadcast";
  let exactItemId: string | undefined = undefined;
  if (modeParam === "videos" || modeParam === "vector" || modeParam === "eventPosters") {
    mode = modeParam;
  } else if (modeParam === "slides") {
    mode = "exact";
    exactCollection = "presentations";
    exactItemId = params?.deck ?? params?.item;
  } else if (
    modeParam === "broadcast" ||
    modeParam === "church" ||
    modeParam === "sports" ||
    modeParam === "presentations" ||
    modeParam === "exact"
  ) {
    mode = "exact";
    exactCollection = modeParam === "exact" ? "presentations" : modeParam;
    exactItemId = params?.item;
  }
  const foundTemplate = params?.template
    ? LIVE_GRAPHIC_CATALOG.find(item => item.id === params.template)
    : undefined;
  return {
    mode,
    exactCollection,
    exactItemId,
    deckId: params?.deck,
    artboardId: params?.artboard,
    template: foundTemplate ? { ...foundTemplate } : LIVE_GRAPHIC_CATALOG[0],
    templateName: foundTemplate?.name
  };
}

export function GraphicsTemplateDesigner({
  cloudBrandKits = [],
  cloudLogos = [],
  initialParams
}: {
  cloudBrandKits?: CloudBrandKit[];
  cloudLogos?: CloudBrandLogo[];
  initialParams?: DesignerInitialParams;
}) {
  const initState = resolveInitialDesignerState(initialParams);
  const [designMode, setDesignMode] = useState<"graphics" | "slides" | "videos" | "vector" | "exact" | "eventPosters">(initState.mode);
  const [initialDeckId, setInitialDeckId] = useState<string | undefined>(initState.deckId);
  const [initialArtboardId, setInitialArtboardId] = useState<string | undefined>(initState.artboardId);
  const [initialExactCollection, setInitialExactCollection] = useState<ExactCollectionKind>(initState.exactCollection);
  const [initialExactItemId, setInitialExactItemId] = useState<string | undefined>(initState.exactItemId);
  const [design, setDesign] = useState<LiveGraphicTemplate>(initState.template);
  const [v2Doc, setV2Doc] = useState<DrixTemplateDocument>(() => convertLiveTemplateToDocument(initState.template));
  const [renderEngine, setRenderEngine] = useState<CanvasRenderEngineMode>("auto");
  const [activeBackend, setActiveBackend] = useState<RenderBackendId>("canvas2d");
  const [gpuFx, setGpuFx] = useState<ShaderFxUniforms>(DEFAULT_SHADER_FX);
  const [saved, setSaved] = useState<LiveGraphicTemplate[]>([]);
  const [localKits, setLocalKits] = useState<CloudBrandKit[]>([]);
  const [activeKitId, setActiveKitId] = useState("");
  const [toolTab, setToolTab] = useState<LeftToolTab>("templates");
  const [category, setCategory] = useState<"All" | "Videos" | "Saved" | LiveGraphicCategory>("All");
  const [search, setSearch] = useState("");
  const [backdrop, setBackdrop] = useState<CanvasBackdropMode>("stage");
  const [safeGuides, setSafeGuides] = useState(false);
  const [showRulers, setShowRulers] = useState(true);
  const [showSwissGrid, setShowSwissGrid] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [canvasZoom, setCanvasZoom] = useState(100);
  const [inspectorTab, setInspectorTab] = useState<"design" | "type" | "motion" | "fx">("design");
  const [previewActive, setPreviewActive] = useState(true);
  const [animNonce, setAnimNonce] = useState(() => Date.now());
  const [autoSyncLive, setAutoSyncLive] = useState(false);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [selectedTextSlot, setSelectedTextSlot] = useState<LiveTextSlot | null>(null);
  const [editingTextSlot, setEditingTextSlot] = useState<LiveTextSlot | null>(null);
  const [textBounds, setTextBounds] = useState<LiveTextSlotBoundsMap>({});
  const lastBoundsKeyRef = useRef("");
  const [snapGuideX, setSnapGuideX] = useState(false);
  const [snapGuideY, setSnapGuideY] = useState(false);
  const [photoDropActive, setPhotoDropActive] = useState(false);
  const [dropTargetLayerId, setDropTargetLayerId] = useState<string | null>(null);
  const [historyPast, setHistoryPast] = useState<LiveGraphicTemplate[]>([]);
  const [historyFuture, setHistoryFuture] = useState<LiveGraphicTemplate[]>([]);
  const [status, setStatus] = useState("Select a live template or drag elements directly on the 1920×1080 canvas.");
  const [logoError, setLogoError] = useState("");
  const [importError, setImportError] = useState("");
  const [removingBg, setRemovingBg] = useState(false);
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [recordSecondsLeft, setRecordSecondsLeft] = useState(0);

  async function runPhotoBgRemoval(target: "feature" | "logo" | "layer") {
    const src =
      target === "logo"
        ? design.logoDataUrl
        : target === "feature"
          ? design.featureImageDataUrl
          : selectedLayer?.imageSrc;
    if (!src) return;
    setRemovingBg(true);
    setStatus("Removing background with smart edge matting…");
    try {
      const cleaned = await removeImageBackgroundToPng(src, { mode: "smart-auto", sensitivity: 0.25, smoothness: 0.12 });
      if (target === "logo") update({ logoDataUrl: cleaned });
      else if (target === "feature") update({ featureImageDataUrl: cleaned });
      else if (selectedLayer) updateLayer(selectedLayer.id, { imageSrc: cleaned });
      setStatus("Background removed cleanly (transparent PNG applied).");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not remove background.");
    } finally {
      setRemovingBg(false);
    }
  }

  const stageRef = useRef<HTMLDivElement>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);

  const allKits = useMemo(() => {
    const map = new Map<string, CloudBrandKit>();
    for (const k of cloudBrandKits) map.set(k.id, k);
    for (const k of localKits) if (!map.has(k.id)) map.set(k.id, k);
    return Array.from(map.values());
  }, [cloudBrandKits, localKits]);

  useEffect(() => {
    if (typeof BroadcastChannel !== "undefined") {
      try {
        broadcastRef.current = new BroadcastChannel(LIVE_BROADCAST_CHANNEL);
      } catch {
        broadcastRef.current = null;
      }
    }
    return () => {
      try {
        broadcastRef.current?.close();
      } catch {
        // ignore
      }
      broadcastRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      const storedV2 = localStorage.getItem(SAVED_V2_KEY);
      const parsedV2List: DrixTemplateDocument[] = storedV2
        ? (JSON.parse(storedV2) as unknown[]).filter(validateDrixDocument)
        : [];
      if (parsedV2List.length > 0) {
        setSaved(parsedV2List.map(convertDocumentToLiveTemplate));
      } else {
        const stored = localStorage.getItem(SAVED_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Array<Partial<LiveGraphicTemplate>>;
          setSaved(parsed.map(normalizeTemplate));
        }
      }
    } catch {
      // ignore corrupt saved templates so URL deep-links always open
    }

    try {
      const brandRaw = localStorage.getItem(BRAND_KEY);
      if (brandRaw) {
        const parsed = JSON.parse(brandRaw) as CloudBrandKit[];
        setLocalKits(parsed);
      }
    } catch {
      // ignore corrupt brand kits
    }

    // Apply URL deep-link query params unconditionally so tapping any design always opens it.
    let openedFromUrl = false;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const modeParam = params.get("mode");
      const itemParam = params.get("item");
      const deckParam = params.get("deck");
      const artboardParam = params.get("artboard");
      const tplId = params.get("template");

      if (modeParam === "videos" || modeParam === "vector" || modeParam === "eventPosters") {
        setDesignMode(modeParam);
        if (itemParam) setInitialExactItemId(itemParam);
        openedFromUrl = true;
      } else if (modeParam === "slides") {
        setDesignMode("exact");
        setInitialExactCollection("presentations");
        if (deckParam ?? itemParam) setInitialExactItemId(deckParam ?? itemParam ?? undefined);
        openedFromUrl = true;
      } else if (
        modeParam === "broadcast" ||
        modeParam === "church" ||
        modeParam === "sports" ||
        modeParam === "presentations" ||
        modeParam === "exact"
      ) {
        setDesignMode("exact");
        setInitialExactCollection(modeParam === "exact" ? "presentations" : modeParam);
        if (itemParam) setInitialExactItemId(itemParam);
        openedFromUrl = true;
      }
      if (deckParam) setInitialDeckId(deckParam);
      if (artboardParam) setInitialArtboardId(artboardParam);
      if (tplId) {
        const found = LIVE_GRAPHIC_CATALOG.find(item => item.id === tplId);
        if (found) {
          setDesign({ ...found });
          setAnimNonce(Date.now());
          setStatus(`Loaded live template: ${found.name}`);
          openedFromUrl = true;
        }
      }
    }

    try {
      const handoffRaw = localStorage.getItem("drix_graphic_template_handoff_v1");
      if (handoffRaw) {
        localStorage.removeItem("drix_graphic_template_handoff_v1");
        if (!openedFromUrl) {
          const handoff = JSON.parse(handoffRaw) as Partial<LiveGraphicTemplate>;
          if (handoff && typeof handoff.title === "string" && typeof handoff.variant === "string") {
            setDesign(normalizeTemplate(handoff));
            setAnimNonce(Date.now());
            setStatus(`Loaded template: ${handoff.name || handoff.title}`);
          }
        }
      }
    } catch {
      // ignore corrupt handoff payload
    }
  }, []);

  const commitChange = useCallback((updater: (current: LiveGraphicTemplate) => LiveGraphicTemplate) => {
    setDesign(current => {
      const next = updater(current);
      setHistoryPast(past => [...past.slice(-24), current]);
      setHistoryFuture([]);
      return next;
    });
  }, []);

  const update = useCallback(
    (patch: Partial<LiveGraphicTemplate>) => {
      commitChange(current => ({ ...current, ...patch }));
    },
    [commitChange]
  );

  // Canva-style atomic single-photo replacement: removes the old photo so each poster always holds ONE picture.
  const replacePosterPhoto = useCallback(
    (src: string, label?: string, mode?: "auto" | "bg" | "feature") => {
      commitChange(current => {
        const useFeature =
          mode === "feature"
            ? true
            : mode === "bg"
              ? false
              : current.featureImageDataUrl
                ? true
                : current.backgroundImageDataUrl
                  ? false
                  : Boolean(current.archetype && FEATURE_PHOTO_ARCHETYPES.has(current.archetype));
        if (useFeature) {
          return {
            ...current,
            featureImageDataUrl: src,
            backgroundImageDataUrl: undefined
          };
        }
        return {
          ...current,
          backgroundImageDataUrl: src,
          featureImageDataUrl: undefined,
          backgroundScrimOpacity: current.backgroundScrimOpacity ?? 38
        };
      });
      setStatus(label ? `Replaced poster photo with ${label}.` : "Replaced poster photo.");
    },
    [commitChange]
  );

  const handleStageDropFile = useCallback(
    (file: File | undefined, targetLayerId?: string) => {
      if (!file) return;
      if (file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name)) {
        if (file.size > 80_000_000) {
          setLogoError("Choose a video file under 80 MB (.mp4, .webm or .mov).");
          return;
        }
        const blobUrl = URL.createObjectURL(file);
        setLogoError("");
        commitChange(current => ({
          ...current,
          backgroundVideoUrl: blobUrl,
          backgroundImageDataUrl: undefined,
          featureImageDataUrl: undefined,
          backgroundScrimOpacity: current.backgroundScrimOpacity ?? 42
        }));
        setStatus(`Loaded looping video background: ${file.name}. Click Export Video to save as playable video.`);
        return;
      }
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2_000_000) {
        setLogoError("Drop a PNG, JPG or WebP image under 2 MB (or an MP4/WebM video under 80 MB).");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const value = typeof reader.result === "string" ? reader.result : "";
        if (!value) return;
        setLogoError("");
        if (targetLayerId) {
          setDesign(curr => ({
            ...curr,
            customLayers: (curr.customLayers ?? []).map(l => (l.id === targetLayerId ? { ...l, imageSrc: value } : l))
          }));
          setStatus(`Replaced photo inside layer with ${file.name}.`);
        } else {
          replacePosterPhoto(value, file.name, "auto");
        }
      };
      reader.onerror = () => setLogoError("Could not read that dropped image.");
      reader.readAsDataURL(file);
    },
    [commitChange, replacePosterPhoto]
  );

  async function exportMotionVideo() {
    if (recordingVideo) return;
    if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
      setStatus("Video export requires MediaRecorder support in your desktop app or browser.");
      return;
    }
    const maxDim = 1280;
    const scaleFactor = Math.min(1, maxDim / Math.max(stageDims.width, stageDims.height));
    const recW = Math.round((stageDims.width * scaleFactor) / 2) * 2;
    const recH = Math.round((stageDims.height * scaleFactor) / 2) * 2;
    const offscreen = document.createElement("canvas");
    offscreen.width = recW;
    offscreen.height = recH;
    const ctx = offscreen.getContext("2d");
    if (!ctx || typeof offscreen.captureStream !== "function") {
      setStatus("Canvas video recording is unavailable in this environment.");
      return;
    }

    const mimeCandidates = ["video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || "";
    const stream = offscreen.captureStream(30);
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 4_500_000 } : { videoBitsPerSecond: 4_500_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const durationMs = 5000;
    const startTs = Date.now();
    setRecordingVideo(true);
    setRecordSecondsLeft(5);
    setStatus("Recording 5-second motion video at 30fps…");

    let rafId = 0;
    const drawFrame = () => {
      const now = Date.now();
      const left = Math.max(0, Math.ceil((durationMs - (now - startTs)) / 1000));
      setRecordSecondsLeft(left);
      ctx.fillStyle = design.background;
      ctx.fillRect(0, 0, recW, recH);
      drawLiveGraphicTemplate(ctx, { active: true, template: design, changedAt: startTs }, recW, recH, now);
      if (now - startTs < durationMs) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    recorder.onstop = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      const isMp4 = mimeType.includes("mp4");
      const ext = isMp4 ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-motion"}-${recW}x${recH}.${ext}`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setRecordingVideo(false);
      setRecordSecondsLeft(0);
      setStatus(`Exported playable ${recW}×${recH} ${ext.toUpperCase()} video (${(blob.size / 1024 / 1024).toFixed(1)} MB).`);
    };

    recorder.start(250);
    drawFrame();
    window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, durationMs + 80);
  }

  const undo = useCallback(() => {
    setHistoryPast(past => {
      if (!past.length) return past;
      const previous = past[past.length - 1];
      setHistoryFuture(future => [design, ...future.slice(0, 24)]);
      setDesign(previous);
      setStatus("Undid last change.");
      return past.slice(0, -1);
    });
  }, [design]);

  const redo = useCallback(() => {
    setHistoryFuture(future => {
      if (!future.length) return future;
      const next = future[0];
      setHistoryPast(past => [...past.slice(-24), design]);
      setDesign(next);
      setStatus("Redid change.");
      return future.slice(1);
    });
  }, [design]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isInput) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (e.key === "Delete" && selectedLayerId && !isInput) {
        e.preventDefault();
        commitChange(curr => ({
          ...curr,
          customLayers: (curr.customLayers ?? []).filter(l => l.id !== selectedLayerId)
        }));
        setSelectedLayerId(null);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && selectedLayerId && !isInput) {
        e.preventDefault();
        const found = (design.customLayers ?? []).find(l => l.id === selectedLayerId);
        if (found) {
          const copy: LiveGraphicCustomLayer = {
            ...found,
            id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            name: `${found.name} Copy`,
            x: found.x + 28,
            y: found.y + 28
          };
          commitChange(curr => ({ ...curr, customLayers: [...(curr.customLayers ?? []), copy] }));
          setSelectedLayerId(copy.id);
          setStatus(`Duplicated ${found.name}.`);
        }
      }
      if (
        selectedLayerId &&
        !isInput &&
        (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowRight")
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 16 : 2;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        setDesign(curr => ({
          ...curr,
          customLayers: (curr.customLayers ?? []).map(l =>
            l.id === selectedLayerId && !l.locked ? { ...l, x: l.x + dx, y: l.y + dy } : l
          )
        }));
      }
      if (e.key === "Escape" && !isInput) {
        setEditingLayerId(null);
        setSelectedLayerId(null);
        setEditingTextSlot(null);
        setSelectedTextSlot(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo, selectedLayerId, commitChange, design.customLayers]);

  const pushLiveUpdate = useCallback((tpl: LiveGraphicTemplate, openWindow: boolean) => {
    const handoff = { template: tpl, nonce: Date.now() };
    try {
      localStorage.setItem(LIVE_HANDOFF_KEY, JSON.stringify(handoff));
      broadcastRef.current?.postMessage(handoff);
      window.dispatchEvent(new CustomEvent("drix-live-graphic-handoff", { detail: handoff }));
      if (openWindow) {
        window.open("/live?graphics=1", "drix-live-studio");
        setStatus("Sent live template to Live Studio. Check Preview and click TAKE TO PGM.");
      }
    } catch {
      setStatus("Could not sync template to Live Studio. Check browser storage space.");
    }
  }, []);

  useEffect(() => {
    setV2Doc(prev => patchDocumentFromLiveTemplate(prev, design));
  }, [design]);

  useEffect(() => {
    if (!autoSyncLive) return;
    const timer = window.setTimeout(() => {
      pushLiveUpdate(design, false);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [design, autoSyncLive, pushLiveUpdate]);

  const layers = design.customLayers ?? [];
  const selectedLayer = layers.find(l => l.id === selectedLayerId) ?? null;

  const updateLayer = useCallback(
    (id: string, patch: Partial<LiveGraphicCustomLayer>) => {
      setDesign(curr => ({
        ...curr,
        customLayers: (curr.customLayers ?? []).map(l => (l.id === id ? { ...l, ...patch } : l))
      }));
    },
    []
  );

  function addElement(
    kind: LiveGraphicCustomLayerKind,
    options?: { imageSrc?: string; imageShape?: "rect" | "rounded" | "circle" | "arch"; name?: string }
  ) {
    const layer = makeLayer(kind, design.accent, design.foreground, options);
    // Center newly added elements inside current canvas dimensions (16:9, 9:16, 4:5, 1:1)
    const centered: LiveGraphicCustomLayer = {
      ...layer,
      x: Math.round(Math.max(40, Math.min(stageDims.width - layer.width - 40, (stageDims.width - layer.width) / 2))),
      y: Math.round(Math.max(40, Math.min(stageDims.height - layer.height - 40, (stageDims.height - layer.height) / 2)))
    };
    commitChange(curr => ({ ...curr, customLayers: [...(curr.customLayers ?? []), centered] }));
    setSelectedLayerId(centered.id);
    setStatus(`Added ${centered.name} — drag, resize, or double-click directly on the canvas.`);
  }

  function duplicateLayer(id: string) {
    const found = layers.find(l => l.id === id);
    if (!found) return;
    const copy: LiveGraphicCustomLayer = {
      ...found,
      id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: `${found.name} Copy`,
      x: Math.min(1820, found.x + 28),
      y: Math.min(980, found.y + 28)
    };
    commitChange(curr => ({ ...curr, customLayers: [...(curr.customLayers ?? []), copy] }));
    setSelectedLayerId(copy.id);
  }

  function deleteLayer(id: string) {
    commitChange(curr => ({
      ...curr,
      customLayers: (curr.customLayers ?? []).filter(l => l.id !== id)
    }));
    if (selectedLayerId === id) setSelectedLayerId(null);
  }

  function reorderLayer(id: string, direction: "up" | "down") {
    const idx = layers.findIndex(l => l.id === id);
    if (idx < 0) return;
    const targetIdx = direction === "up" ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= layers.length) return;
    const next = [...layers];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    commitChange(curr => ({ ...curr, customLayers: next }));
  }

  const stageDims = getAspectDimensions(design.aspectRatio);

  const handleTextBounds = useCallback((next: LiveTextSlotBoundsMap) => {
    const key = (["title", "subtitle", "eyebrow", "brand"] as const)
      .map(slot => {
        const b = next[slot];
        return b ? `${slot}:${Math.round(b.x / 2)},${Math.round(b.y / 2)},${Math.round(b.width / 2)},${Math.round(b.height / 2)}` : "";
      })
      .join("|");
    if (key === lastBoundsKeyRef.current) return;
    lastBoundsKeyRef.current = key;
    setTextBounds(next);
  }, []);

  const TEXT_SLOT_META: Record<LiveTextSlot, { label: string; field: "title" | "subtitle" | "eyebrow" | "brandLabel" }> = {
    title: { label: "Headline", field: "title" },
    subtitle: { label: "Subtitle", field: "subtitle" },
    eyebrow: { label: "Eyebrow", field: "eyebrow" },
    brand: { label: "Brand", field: "brandLabel" }
  };

  function startTextSlotDrag(e: React.PointerEvent, slot: LiveTextSlot) {
    e.stopPropagation();
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origOff = design.textOffsets?.[slot] ?? { x: 0, y: 0 };
    const beforeSnap = design;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = Math.round(((ev.clientX - startClientX) / rect.width) * stageDims.width);
      const dy = Math.round(((ev.clientY - startClientY) / rect.height) * stageDims.height);
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
      const nx = Math.max(-stageDims.width, Math.min(stageDims.width, origOff.x + dx));
      const ny = Math.max(-stageDims.height, Math.min(stageDims.height, origOff.y + dy));
      setDesign(curr => ({
        ...curr,
        textOffsets: { ...(curr.textOffsets ?? {}), [slot]: { x: nx, y: ny } }
      }));
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (moved) {
        setHistoryPast(past => [...past.slice(-24), beforeSnap]);
        setHistoryFuture([]);
        setStatus(`Moved ${TEXT_SLOT_META[slot].label} — double-click to edit text or press Ctrl+Z to undo.`);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startLayerDrag(e: React.PointerEvent, layer: LiveGraphicCustomLayer) {
    if (layer.locked) return;
    e.stopPropagation();
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = layer.x;
    const origY = layer.y;
    const beforeSnap = design;
    let moved = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - startClientX) / Math.max(1, rect.width)) * stageDims.width;
      const dy = ((ev.clientY - startClientY) / Math.max(1, rect.height)) * stageDims.height;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) moved = true;
      let nx = Math.round(Math.max(-stageDims.width * 0.5, Math.min(stageDims.width * 0.96, origX + dx)));
      let ny = Math.round(Math.max(-stageDims.height * 0.5, Math.min(stageDims.height * 0.96, origY + dy)));

      // Magnetic center snap
      const cx = nx + layer.width / 2;
      const cy = ny + layer.height / 2;
      if (Math.abs(cx - stageDims.width / 2) < 22) {
        nx = Math.round(stageDims.width / 2 - layer.width / 2);
        setSnapGuideX(true);
      } else {
        setSnapGuideX(false);
      }
      if (Math.abs(cy - stageDims.height / 2) < 20) {
        ny = Math.round(stageDims.height / 2 - layer.height / 2);
        setSnapGuideY(true);
      } else {
        setSnapGuideY(false);
      }
      updateLayer(layer.id, { x: nx, y: ny });
    };

    const onUp = () => {
      if (moved) {
        setHistoryPast(past => [...past.slice(-24), beforeSnap]);
        setHistoryFuture([]);
      }
      setSnapGuideX(false);
      setSnapGuideY(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startLayerResize(
    e: React.PointerEvent,
    layer: LiveGraphicCustomLayer,
    handle: "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w"
  ) {
    if (layer.locked) return;
    e.stopPropagation();
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = layer.x;
    const origY = layer.y;
    const origW = layer.width;
    const origH = layer.height;
    const beforeSnap = design;
    let moved = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - startClientX) / Math.max(1, rect.width)) * stageDims.width;
      const dy = ((ev.clientY - startClientY) / Math.max(1, rect.height)) * stageDims.height;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) moved = true;
      let nx = origX;
      let ny = origY;
      let nw = origW;
      let nh = origH;

      if (handle.includes("e")) nw = origW + dx;
      if (handle.includes("s")) nh = origH + dy;
      if (handle.includes("w")) {
        const clampedW = Math.max(24, origW - dx);
        nx = origX + (origW - clampedW);
        nw = clampedW;
      }
      if (handle.includes("n")) {
        const clampedH = Math.max(6, origH - dy);
        ny = origY + (origH - clampedH);
        nh = clampedH;
      }

      updateLayer(layer.id, {
        x: Math.round(nx),
        y: Math.round(ny),
        width: Math.round(Math.max(24, nw)),
        height: Math.round(Math.max(6, nh))
      });
    };
    const onUp = () => {
      if (moved) {
        setHistoryPast(past => [...past.slice(-24), beforeSnap]);
        setHistoryFuture([]);
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const visibleTemplates = useMemo(() => {
    const base = category === "Saved" ? saved : [...saved, ...LIVE_GRAPHIC_CATALOG];
    const q = search.trim().toLowerCase();
    return base.filter(item => {
      if (category !== "Saved" && isLegacyTemplateReplaced({ category: item.category, name: item.name, isVideo: isVideoTemplate(item) })) {
        return false;
      }
      if (category === "Videos") {
        if (!isVideoTemplate(item)) return false;
      } else if (category !== "All" && category !== "Saved" && item.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.variant.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q)
      );
    });
  }, [saved, category, search]);

  function applyBrandKit(id: string) {
    const kit = allKits.find(item => item.id === id);
    if (!kit) return;
    setActiveKitId(id);
    update({
      accent: kit.accentColor,
      background: kit.surfaceColor,
      foreground: kit.textColor,
      muted: kit.primaryColor,
      brandLabel: kit.name,
      fontFamily: kit.fontFamily,
      title: design.title || kit.lowerThirdTitle,
      subtitle: design.subtitle || kit.lowerThirdSubtitle
    });
    setStatus(`Applied Brand Kit: ${kit.name}`);
  }

  function saveDesign() {
    const id = design.id.startsWith("custom-") ? design.id : `custom-${Date.now()}`;
    const item: LiveGraphicTemplate = { ...design, id };
    const docToSave: DrixTemplateDocument = {
      ...patchDocumentFromLiveTemplate(v2Doc, item),
      id,
      updatedAt: new Date().toISOString().slice(0, 10),
      sourceMeta: { ...v2Doc.sourceMeta, gpuFx }
    };
    const next = [item, ...saved.filter(entry => entry.id !== item.id)];
    setSaved(next);
    setV2Doc(docToSave);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      const existingV2Raw = localStorage.getItem(SAVED_V2_KEY);
      const existingV2: DrixTemplateDocument[] = existingV2Raw
        ? (JSON.parse(existingV2Raw) as unknown[]).filter(validateDrixDocument)
        : [];
      const nextV2 = [docToSave, ...existingV2.filter(entry => entry.id !== docToSave.id)];
      localStorage.setItem(SAVED_V2_KEY, JSON.stringify(nextV2));
      setDesign(item);
      setStatus(`Saved “${item.name}” as editable v2 template (.drixdoc) in your library.`);
    } catch {
      setStatus("Browser storage is full. Remove an older saved design or use a smaller logo.");
    }
  }

  function deleteSaved(id: string) {
    const next = saved.filter(item => item.id !== id);
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      const existingV2Raw = localStorage.getItem(SAVED_V2_KEY);
      if (existingV2Raw) {
        const filtered = (JSON.parse(existingV2Raw) as unknown[])
          .filter(validateDrixDocument)
          .filter(entry => entry.id !== id);
        localStorage.setItem(SAVED_V2_KEY, JSON.stringify(filtered));
      }
      setStatus("Saved template removed.");
    } catch {
      setStatus("Could not update browser storage.");
    }
  }

  function exportRaster(format: "png" | "jpeg") {
    const isOverlay =
      format === "png" &&
      (backdrop === "alpha" ||
        design.archetype === "broadcast-desk" ||
        design.archetype === "worship-lyrics" ||
        design.archetype === "podcast-studio" ||
        design.archetype === "podcast-dual-frame" ||
        design.archetype === "sports-espn" ||
        design.archetype === "qa-spotlight");
    const dataUrl = renderLiveGraphicToPng(design, stageDims.width, stageDims.height, { transparent: isOverlay, format });
    if (!dataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    const ext = format === "jpeg" ? "jpg" : "png";
    anchor.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-live-graphic"}-${stageDims.width}x${stageDims.height}.${ext}`;
    anchor.click();
    setStatus(`Exported crisp ${stageDims.width}×${stageDims.height} ${ext.toUpperCase()}.`);
  }

  function uploadCustomPhotoForTarget(file: File | undefined, target: "bg" | "feature" | "layer" | "replace-layer") {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 1_400_000) {
      setLogoError("Choose a PNG, JPG or WebP image under 1.4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      if (!value) return;
      setLogoError("");
      if (target === "bg") {
        replacePosterPhoto(value, file.name, "bg");
      } else if (target === "feature") {
        replacePosterPhoto(value, file.name, "feature");
      } else if (target === "replace-layer" && selectedLayerId) {
        updateLayer(selectedLayerId, { imageSrc: value });
        setStatus("Updated photo inside selected layer.");
      } else {
        addElement("image", { imageSrc: value, imageShape: "rounded", name: file.name.slice(0, 28) });
      }
    };
    reader.onerror = () => setLogoError("Could not read that image.");
    reader.readAsDataURL(file);
  }

  function exportTemplatePackage() {
    const packageData = { format: "drix-studio-graphic-template", version: 1, template: design };
    const blob = new Blob([JSON.stringify(packageData, null, 2)], { type: "application/vnd.drix.graphic-template+json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-template"}.drixgraphic.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus("Exported editable .drixgraphic.json package (layers, brand, motion & logo).");
  }

  async function importTemplatePackage(file?: File) {
    if (!file) return;
    try {
      const { document: importedDoc, sourceVersion } = createV2FromUnknown(await file.text());
      const liveCompat = normalizeTemplate(convertDocumentToLiveTemplate(importedDoc));
      setV2Doc(importedDoc);
      setDesign(liveCompat);
      if (importedDoc.sourceMeta?.gpuFx) {
        setGpuFx(importedDoc.sourceMeta.gpuFx);
      }
      if (sourceVersion === 2) {
        setRenderEngine("v2");
      }
      setSelectedLayerId(null);
      setImportError("");
      setAnimNonce(Date.now());
      setStatus(
        sourceVersion === 2
          ? `Imported native v2 document: ${importedDoc.name} (${importedDoc.layers.length} layers, V2 Render active).`
          : `Upgraded legacy template to v2: ${importedDoc.name}.`
      );
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Could not import this template package.");
    }
  }

  function uploadLogo(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 700 * 1024) {
      setLogoError("Choose a PNG, JPG or WebP image under 700 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      update({ logoDataUrl: value, showLogo: true });
      setLogoError("");
      setStatus("Logo placed on canvas.");
    };
    reader.onerror = () => setLogoError("Could not read that image.");
    reader.readAsDataURL(file);
  }

  function uploadBackgroundPhoto(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 1_300_000) {
      setLogoError("Choose a PNG, JPG or WebP background image under 1.3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      replacePosterPhoto(value, file.name, "bg");
      setLogoError("");
    };
    reader.onerror = () => setLogoError("Could not read that background image.");
    reader.readAsDataURL(file);
  }

  function startCountdown(minutes: number) {
    update({
      variant: "countdown",
      archetype: "countdown-orbital",
      liveCountdownEndMs: Date.now() + minutes * 60 * 1000,
      liveCountdownTotalSec: minutes * 60,
      title: `${String(minutes).padStart(2, "0")}:00`
    });
    setStatus(`Live ${minutes}-minute orbital countdown running.`);
  }

  function adjustScore(side: "home" | "away", delta: number) {
    const nextHome = Math.max(0, (design.homeScore ?? 0) + (side === "home" ? delta : 0));
    const nextAway = Math.max(0, (design.awayScore ?? 0) + (side === "away" ? delta : 0));
    const homeName = design.homeTeam || "HOME";
    const awayName = design.awayTeam || "AWAY";
    update({
      homeTeam: homeName,
      awayTeam: awayName,
      homeScore: nextHome,
      awayScore: nextAway,
      title: `${homeName}  ${nextHome} — ${nextAway}  ${awayName}`
    });
  }

  return (
    <div className="w-full space-y-2">
      {/* ── A. UNIFIED SINGLE 44px LIQUID GLASS APPLICATION BAR ── */}
      <header className="glass-panel flex h-11 items-center justify-between gap-2 rounded-xl px-2.5">
        {/* Left: Back · Workflow Switcher · Inline Document Title */}
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/templates"
            title="Back to Design Home"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[#a1a1aa] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45"
          >
            <ArrowLeft className="h-[15px] w-[15px]" />
          </Link>

          <div className="h-4 w-px shrink-0 bg-white/[0.1]" />

          <div className="flex shrink-0 items-center rounded-lg bg-white/[0.04] p-0.5 ring-1 ring-white/[0.09]">
            {(
              [
                ["graphics", "Graphics"],
                ["vector", "Vector"],
                ["exact", "Collections"],
                ["eventPosters", "Events"],
                ["slides", "Slides"],
                ["videos", "Video"]
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDesignMode(mode)}
                className={`h-6 rounded-md px-2.5 text-[11px] font-medium tracking-[0.01em] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45 ${designMode === mode
                  ? "bg-white/[0.14] text-[#f5f5f7]"
                  : "text-[#a1a1aa] hover:text-[#f5f5f7]"
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          {designMode === "graphics" && (
            <>
              <div className="hidden h-4 w-px shrink-0 bg-white/[0.1] sm:block" />
              <div className="hidden min-w-0 items-center gap-1.5 sm:flex">
                <input
                  value={design.name}
                  onChange={e => update({ name: e.target.value })}
                  aria-label="Document name"
                  title="Rename document"
                  className="h-7 w-40 truncate rounded-[4px] border border-transparent bg-transparent px-1.5 text-[12px] font-medium text-[#f5f5f7] transition-colors duration-150 hover:border-white/[0.08] focus:border-white/[0.11] focus:bg-[rgba(8,8,12,0.68)] focus:outline-none lg:w-52"
                />
                <span
                  title={historyPast.length > 0 ? "Unsaved edits" : "Document ready"}
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-200 ${historyPast.length > 0 ? "bg-[#ffd60a]" : "bg-white/[0.06]"
                    }`}
                />
              </div>
            </>
          )}
        </div>

        {/* Center: History · Canvas Format */}
        {designMode === "graphics" && (
          <div className="hidden shrink-0 items-center gap-1 md:flex">
            <button
              type="button"
              onClick={undo}
              disabled={!historyPast.length}
              title="Undo (Ctrl+Z)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-[#a1a1aa] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45"
            >
              <Undo2 className="h-[14px] w-[14px]" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!historyFuture.length}
              title="Redo (Ctrl+Shift+Z)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-[#a1a1aa] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45"
            >
              <Redo2 className="h-[14px] w-[14px]" />
            </button>
            <div className="mx-1.5 h-4 w-px bg-white/[0.1]" />
            <select
              aria-label="Canvas aspect ratio"
              title="Canvas dimensions & aspect ratio"
              value={design.aspectRatio ?? "16:9"}
              onChange={e => update({ aspectRatio: e.target.value as LiveGraphicAspectRatio })}
              className="h-7 rounded-[4px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2 font-mono text-[10px] font-medium tabular-nums text-[#f5f5f7] transition-colors duration-150 hover:border-white/[0.11] focus:border-white/[0.16] focus:outline-none cursor-pointer"
            >
              <option value="16:9">16:9 · 1920×1080</option>
              <option value="9:16">9:16 · 1080×1920</option>
              <option value="4:5">4:5 · 1080×1350</option>
              <option value="1:1">1:1 · 1080×1080</option>
            </select>
          </div>
        )}

        {/* Right: File Actions · Export · Push Live */}
        {designMode === "graphics" && (
          <div className="flex shrink-0 items-center gap-1">
            <label
              title="Import .drixdoc.json or .drixgraphic.json"
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[4px] px-2 text-[11px] font-medium text-[#a1a1aa] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
            >
              <FileUp className="h-[14px] w-[14px]" />
              <span className="hidden lg:inline">Import</span>
              <input
                type="file"
                accept=".drixdoc.json,.drixgraphic.json,.json,application/json"
                className="hidden"
                onChange={event => {
                  void importTemplatePackage(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            <button
              type="button"
              onClick={saveDesign}
              title="Save v2 template to library"
              className="inline-flex h-7 items-center gap-1.5 rounded-[4px] px-2 text-[11px] font-medium text-[#f5f5f7] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45"
            >
              <Save className="h-[14px] w-[14px]" />
              <span className="hidden sm:inline">Save</span>
            </button>
            <div className="mx-1 h-4 w-px bg-white/[0.1]" />
            <StudioExportMenu
              v2Document={v2Doc}
              activeBackend={activeBackend}
              fx={gpuFx}
              dimensionsLabel={`${stageDims.width}×${stageDims.height}`}
              recordingVideo={recordingVideo}
              recordSecondsLeft={recordSecondsLeft}
              onExportRaster={exportRaster}
              onExportVideo={() => void exportMotionVideo()}
              onExportLegacy={exportTemplatePackage}
              onStatus={setStatus}
            />
            <button
              type="button"
              onClick={() => pushLiveUpdate(design, true)}
              title="Send current graphic to Live Studio preview"
              className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3 text-[11px] font-semibold tracking-[0.01em] text-white transition-colors duration-150 hover:bg-[#ff3746] cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/60"
            >
              <Radio className="h-3 w-3" />
              <span>Push Live</span>
            </button>
          </div>
        )}
      </header>

      {designMode === "exact" ? (
        <ExactTemplateCollectionsStudio
          initialCollection={initialExactCollection}
          initialItemId={initialExactItemId}
          onNavigateMode={setDesignMode}
        />
      ) : designMode === "eventPosters" ? (
        <EventPostersStudio initialItemId={initialExactItemId} />
      ) : designMode === "vector" ? (
        <VectorArtboardStudio initialArtboardId={initialArtboardId} />
      ) : designMode === "slides" ? (
        <ExactTemplateCollectionsStudio
          initialCollection="presentations"
          initialItemId={initialDeckId ?? initialExactItemId}
          onNavigateMode={setDesignMode}
        />
      ) : designMode === "videos" ? (
        <DrixIntroStudio />
      ) : (
        <>
          {importError && (
            <div role="alert" className="rounded-md border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] px-3 py-1.5 text-[11.5px] text-[#ff453a]">
              {importError}
            </div>
          )}

          {/* ── B / C / D. MAIN 3-ZONE PROFESSIONAL CREATIVE WORKSPACE ── */}
          <div
            className={`grid items-stretch gap-2 ${leftOpen && rightOpen
              ? "xl:grid-cols-[296px_minmax(0,1fr)_272px]"
              : leftOpen && !rightOpen
                ? "xl:grid-cols-[296px_minmax(0,1fr)]"
                : !leftOpen && rightOpen
                  ? "xl:grid-cols-[minmax(0,1fr)_272px]"
                  : "xl:grid-cols-[minmax(0,1fr)]"
              }`}
          >
            {/* B. Left Resource Rail + Collapsible Panel */}
            {leftOpen && (
              <aside className="glass-panel flex h-[calc(100vh-118px)] min-h-[620px] overflow-hidden rounded-xl">
                {/* Slim 50px Grouped Icon Rail */}
                <nav aria-label="Workspace resources" className="flex w-[50px] shrink-0 flex-col items-center border-r border-white/[0.08] bg-white/[0.025] py-2">
                  <div className="flex w-full flex-col items-center gap-1">
                    {(
                      [
                        ["templates", "Templates", LayoutGrid],
                        ["videos", "Video & Motion", Video],
                        ["photos", "Photos & Grade", ImageIcon],
                        ["elements", "Vector Elements", Shapes]
                      ] as const
                    ).map(([id, label, Icon]) => {
                      const isActive = toolTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setToolTab(id)}
                          title={label}
                          aria-label={label}
                          aria-pressed={isActive}
                          className={`relative flex h-9 w-9 items-center justify-center rounded-[5px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45 ${isActive
                            ? "bg-[rgba(18,18,24,0.58)] text-white"
                            : "text-[#71717a] hover:bg-white/[0.08] hover:text-[#f5f5f7]"
                            }`}
                        >
                          {isActive && <span className="absolute -left-[7px] top-2 bottom-2 w-[2px] rounded-r bg-[#d11a2a]" />}
                          <Icon className="h-[16px] w-[16px]" strokeWidth={1.75} />
                        </button>
                      );
                    })}
                  </div>

                  <div className="my-2.5 h-px w-5 bg-[rgba(18,18,24,0.58)]" />

                  <div className="flex w-full flex-col items-center gap-1">
                    {(
                      [
                        ["layers", "Layers Stack", Layers3],
                        ["brand", "Brand Identity", Palette]
                      ] as const
                    ).map(([id, label, Icon]) => {
                      const isActive = toolTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setToolTab(id)}
                          title={label}
                          aria-label={label}
                          aria-pressed={isActive}
                          className={`relative flex h-9 w-9 items-center justify-center rounded-[5px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45 ${isActive
                            ? "bg-[rgba(18,18,24,0.58)] text-white"
                            : "text-[#71717a] hover:bg-white/[0.08] hover:text-[#f5f5f7]"
                            }`}
                        >
                          {isActive && <span className="absolute -left-[7px] top-2 bottom-2 w-[2px] rounded-r bg-[#d11a2a]" />}
                          <Icon className="h-[16px] w-[16px]" strokeWidth={1.75} />
                        </button>
                      );
                    })}
                  </div>
                </nav>

                {/* Drawer Content */}
                <div className="flex min-w-0 flex-1 flex-col p-2.5">
                  {toolTab === "templates" && (
                    <div className="flex min-h-0 flex-1 flex-col space-y-2">
                      <div className="flex items-center justify-between px-0.5">
                        <span className="text-[11px] font-semibold tracking-[0.02em] text-[#f5f5f7]">Templates</span>
                        <span className="font-mono text-[10px] tabular-nums text-[#71717a]">{visibleTemplates.length}</span>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
                        <input
                          value={search}
                          onChange={e => setSearch(e.target.value)}
                          placeholder="Filter templates…"
                          className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] pl-7 pr-7 text-[11px] text-[#f5f5f7] placeholder:text-[#71717a] transition-colors duration-150 focus:border-white/[0.16] focus:outline-none"
                        />
                        {search && (
                          <button
                            type="button"
                            onClick={() => setSearch("")}
                            aria-label="Clear search"
                            className="absolute right-1.5 top-1/2 inline-flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded text-[#71717a] hover:text-white cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <div className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {CATEGORIES.map(item => {
                          const active = category === item;
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setCategory(item)}
                              className={`shrink-0 rounded-[4px] px-2 py-1 text-[10px] font-medium transition-colors duration-150 cursor-pointer ${active
                                ? "bg-white/[0.06] text-white"
                                : "text-[#a1a1aa] hover:bg-white/[0.08] hover:text-[#f5f5f7]"
                                }`}
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
                        {visibleTemplates.map(item => {
                          const isSelected = design.id === item.id;
                          const kindLabel =
                            item.category === "Intros"
                              ? "Intro"
                              : item.category === "Outros"
                                ? "Outro"
                                : item.category === "Presentations"
                                  ? "Slide"
                                  : isVideoTemplate(item)
                                    ? "Motion"
                                    : null;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setDesign({ ...item, customLayers: item.customLayers ? [...item.customLayers] : [] });
                                setSelectedLayerId(null);
                                setSelectedTextSlot(null);
                                setPreviewActive(true);
                                setAnimNonce(Date.now());
                                setStatus(`Loaded ${item.name}`);
                              }}
                              className={`group w-full overflow-hidden rounded-[5px] border text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff3746]/45 ${isSelected
                                ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)]"
                                : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] hover:border-white/[0.11] hover:bg-white/[0.08]"
                                }`}
                            >
                              <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[rgba(8,8,12,0.68)]">
                                <div className="h-full w-full transition-transform duration-200 group-hover:scale-[1.02]">
                                  <LiveGraphicCanvas
                                    template={item}
                                    scale={0.22}
                                    backdrop={item.archetype === "podcast-dual-frame" ? "alpha" : "stage"}
                                  />
                                </div>
                                {isSelected && (
                                  <span className="absolute right-1.5 top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#d11a2a] text-white">
                                    <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                                  </span>
                                )}
                                {kindLabel && (
                                  <span className="absolute left-1.5 top-1.5 rounded-[3px] bg-black/75 px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.06em] text-[#f5f5f7]">
                                    {kindLabel}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                                <div className="min-w-0">
                                  <div className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.name}</div>
                                  <div className="truncate text-[9.5px] text-[#71717a]">{item.category}</div>
                                </div>
                                <span className="shrink-0 font-mono text-[9px] tabular-nums text-[#71717a]">
                                  {item.id.startsWith("custom-") ? "SAVED" : item.aspectRatio ?? "16:9"}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                        {visibleTemplates.length === 0 && (
                          <div className="py-10 text-center text-[11px] text-[#71717a]">
                            No templates match your filter.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {toolTab === "videos" && (
                    <div className="flex min-h-0 flex-1 flex-col space-y-3 overflow-y-auto pr-1">
                      <div>
                        <div className="text-[12px] font-semibold text-white">Motion &amp; Video Studio</div>
                        <p className="mt-0.5 text-[10.5px] text-[#a1a1aa]">
                          Add a looping MP4/WebM video file or apply a real-time 60fps motion backdrop to any template, then click <strong>Export Video</strong>.
                        </p>
                      </div>

                      <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-white/[0.11] bg-[rgba(18,18,24,0.58)] py-4 text-center text-[11px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45">
                        <Video className="h-5 w-5 text-[#ff453a]" />
                        <span>Upload MP4 / WebM / MOV</span>
                        <span className="text-[9.5px] font-normal text-[#a1a1aa]">Or drag a video straight onto the poster</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                          className="hidden"
                          onChange={e => {
                            handleStageDropFile(e.target.files?.[0]);
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>

                      {design.backgroundVideoUrl && (
                        <button
                          type="button"
                          onClick={() => update({ backgroundVideoUrl: undefined })}
                          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-[10.5px] font-medium text-[#ff453a] hover:bg-white/[0.08] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove Active Video File
                        </button>
                      )}

                      <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                          60fps Motion Backdrops (1-Click)
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {MOTION_VIDEO_PRESETS.map(mp => (
                            <button
                              key={mp.value}
                              type="button"
                              onClick={() => {
                                update({ motionPreset: mp.value as LiveGraphicMotionPreset });
                                setStatus(`Applied motion video style: ${mp.label}`);
                              }}
                              className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-left transition cursor-pointer ${(design.motionPreset ?? "none") === mp.value
                                ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-white"
                                : "border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:border-white/[0.11]"
                                }`}
                            >
                              <div>
                                <div className="text-[11px] font-semibold">{mp.label}</div>
                                <div className="text-[9.5px] text-[#a1a1aa]">{mp.desc}</div>
                              </div>
                              {mp.value !== "none" && <Play className="h-3 w-3 shrink-0 text-[#ff453a]" />}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={recordingVideo}
                        onClick={() => void exportMotionVideo()}
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded bg-[#d11a2a] text-[11.5px] font-semibold text-white hover:bg-[#ff3746] disabled:opacity-60 cursor-pointer"
                      >
                        <Video className="h-3.5 w-3.5" />
                        {recordingVideo ? `Recording ${recordSecondsLeft}s…` : "Export 5s Video (30fps)"}
                      </button>
                    </div>
                  )}

                  {toolTab === "photos" && (
                    <div className="flex min-h-0 flex-1 flex-col space-y-3 overflow-y-auto pr-1">
                      <div>
                        <div className="text-[12px] font-semibold text-white">Studio Photos &amp; Grading</div>
                        <p className="mt-0.5 text-[10.5px] text-[#a1a1aa]">
                          Drag any photo straight onto the poster—or click a photo—to replace the existing image instantly.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-[rgba(255,255,255,0.16)] bg-[rgba(24,24,30,0.58)] py-2 text-[10px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45">
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>Replace Photo</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={e => {
                              handleStageDropFile(e.target.files?.[0]);
                              e.currentTarget.value = "";
                            }}
                          />
                        </label>
                        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-[rgba(255,255,255,0.16)] bg-[rgba(24,24,30,0.58)] py-2 text-[10px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45">
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>Add Layer</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={e => {
                              uploadCustomPhotoForTarget(e.target.files?.[0], "layer");
                              e.currentTarget.value = "";
                            }}
                          />
                        </label>
                      </div>

                      {/* Live Photo Color Grading & Adjustments */}
                      <div className="space-y-2 rounded-md border border-[var(--hairline-strong)] bg-[var(--rail)] p-2.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Photo Look</div>
                        <div className="grid grid-cols-3 gap-1">
                          {PHOTO_FILTERS.map(f => (
                            <button
                              key={f.value}
                              type="button"
                              onClick={() => update({ photoFilter: f.value })}
                              className={`rounded px-1.5 py-1 text-[9.5px] font-medium cursor-pointer ${(design.photoFilter ?? "none") === f.value
                                ? "bg-[#d11a2a] text-white"
                                : "bg-[rgba(255,255,255,0.06)] text-[#a1a1aa] hover:text-white"
                                }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                        <label className="block text-[10px] text-[#a1a1aa]">
                          Scrim / Tint · {design.backgroundScrimOpacity ?? 40}%
                          <input
                            type="range"
                            min={0}
                            max={90}
                            value={design.backgroundScrimOpacity ?? 40}
                            onChange={e => update({ backgroundScrimOpacity: Number(e.target.value) })}
                            className="w-full accent-[#d11a2a]"
                          />
                        </label>
                        <label className="block text-[10px] text-[#a1a1aa]">
                          Brightness · {design.photoBrightness ?? 100}%
                          <input
                            type="range"
                            min={60}
                            max={140}
                            value={design.photoBrightness ?? 100}
                            onChange={e => update({ photoBrightness: Number(e.target.value) })}
                            className="w-full accent-[#d11a2a]"
                          />
                        </label>
                        <label className="block text-[10px] text-[#a1a1aa]">
                          Contrast · {design.photoContrast ?? 100}%
                          <input
                            type="range"
                            min={70}
                            max={145}
                            value={design.photoContrast ?? 100}
                            onChange={e => update({ photoContrast: Number(e.target.value) })}
                            className="w-full accent-[#d11a2a]"
                          />
                        </label>
                        <label className="block text-[10px] text-[#a1a1aa]">
                          Soft Focus Blur · {design.photoBlur ?? 0}px
                          <input
                            type="range"
                            min={0}
                            max={16}
                            value={design.photoBlur ?? 0}
                            onChange={e => update({ photoBlur: Number(e.target.value) })}
                            className="w-full accent-[#d11a2a]"
                          />
                        </label>
                      </div>

                      {/* Curated Studio Photography Grid (Draggable Canva-style Photo Replacement!) */}
                      <div className="grid grid-cols-2 gap-2">
                        {STUDIO_TEMPLATE_PHOTOS.map(photo => (
                          <div
                            key={photo.id}
                            draggable
                            onDragStart={e => {
                              e.dataTransfer.setData("application/x-drix-photo", JSON.stringify({ src: photo.src, name: photo.name }));
                              e.dataTransfer.setData("text/plain", photo.src);
                              e.dataTransfer.effectAllowed = "copy";
                            }}
                            className="group overflow-hidden rounded-md border border-[rgba(255,255,255,0.10)] bg-[rgba(18,18,24,0.58)] transition hover:border-[#ff3746]/45 cursor-grab active:cursor-grabbing"
                          >
                            <button
                              type="button"
                              onClick={() => replacePosterPhoto(photo.src, photo.name, "auto")}
                              title={`Click or drag to replace poster photo with ${photo.name}`}
                              className="relative block h-20 w-full overflow-hidden bg-[rgba(8,8,12,0.68)] cursor-grab active:cursor-grabbing"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={photo.src} alt={photo.name} draggable={false} className="h-full w-full object-cover transition group-hover:scale-105" />
                              <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-white opacity-0 transition group-hover:opacity-100">
                                Replace Poster Photo
                              </span>
                            </button>
                            <div className="p-1.5">
                              <div className="truncate text-[9.5px] font-medium text-[#f5f5f7]">{photo.name}</div>
                              <div className="mt-1 flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => replacePosterPhoto(photo.src, photo.name, "bg")}
                                  className="flex-1 rounded bg-white/[0.06] py-0.5 text-[8.5px] font-semibold text-white hover:bg-white/[0.06] cursor-pointer"
                                >
                                  BG
                                </button>
                                <button
                                  type="button"
                                  onClick={() => replacePosterPhoto(photo.src, photo.name, "feature")}
                                  className="flex-1 rounded bg-white/[0.06] py-0.5 text-[8.5px] font-semibold text-white hover:bg-white/[0.06] cursor-pointer"
                                >
                                  Frame
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addElement("image", { imageSrc: photo.src, imageShape: "rounded", name: photo.name })}
                                  className="rounded bg-[#d11a2a] px-1.5 py-0.5 text-[8.5px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                                  title="Add as extra draggable photo layer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {toolTab === "elements" && (
                    <DesignElementsBrowser
                      accentColor={design.accent}
                      foregroundColor={design.foreground}
                      onAddElement={addElement}
                      onAddIconLayer={(pngDataUrl, name) => {
                        const id = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                        const size = Math.round(Math.min(stageDims.width, stageDims.height) * 0.16);
                        const newLayer: LiveGraphicCustomLayer = {
                          id,
                          kind: "image",
                          name: `${name} Icon`,
                          x: Math.round((stageDims.width - size) / 2),
                          y: Math.round((stageDims.height - size) / 2),
                          width: size,
                          height: size,
                          text: "",
                          fontSize: 24,
                          fontWeight: 700,
                          color: design.foreground,
                          background: "#000000",
                          strokeWidth: 0,
                          imageSrc: pngDataUrl,
                          imageShape: "rect",
                          opacity: 100,
                          borderRadius: 0,
                          align: "center",
                          visible: true
                        };
                        commitChange(curr => ({ ...curr, customLayers: [...(curr.customLayers ?? []), newLayer] }));
                        setSelectedLayerId(id);
                        setStatus(`Added vector icon: ${name}. Drag or resize anywhere on the canvas.`);
                      }}
                    />
                  )}

                  {toolTab === "layers" && (
                    <div className="flex min-h-0 flex-1 flex-col space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-white">Layer Stack</span>
                        <span className="font-mono text-[10px] text-[#a1a1aa]">{layers.length} custom</span>
                      </div>
                      <div className="space-y-1.5 overflow-y-auto">
                        {[...layers].reverse().map(layer => (
                          <div
                            key={layer.id}
                            onClick={() => setSelectedLayerId(layer.id)}
                            className={`flex items-center justify-between gap-1.5 rounded border px-2 py-1.5 text-[11px] cursor-pointer ${selectedLayerId === layer.id
                              ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-white"
                              : "border-[rgba(255,255,255,0.10)] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:border-white/[0.11]"
                              }`}
                          >
                            <span className="truncate font-medium">{layer.name}</span>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                onClick={e => { e.stopPropagation(); updateLayer(layer.id, { visible: !layer.visible }); }}
                                title={layer.visible ? "Hide layer" : "Show layer"}
                                className="p-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                              >
                                {layer.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={e => { e.stopPropagation(); updateLayer(layer.id, { locked: !layer.locked }); }}
                                title={layer.locked ? "Unlock" : "Lock"}
                                className="p-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                              >
                                {layer.locked ? <Lock className="h-3 w-3 text-[#ffd60a]" /> : <Unlock className="h-3 w-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={e => { e.stopPropagation(); reorderLayer(layer.id, "up"); }}
                                title="Bring forward"
                                className="p-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => { e.stopPropagation(); reorderLayer(layer.id, "down"); }}
                                title="Send backward"
                                className="p-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => { e.stopPropagation(); duplicateLayer(layer.id); }}
                                title="Duplicate"
                                className="p-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => { e.stopPropagation(); deleteLayer(layer.id); }}
                                title="Delete"
                                className="p-1 text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                        {layers.length === 0 && (
                          <div className="rounded border border-dashed border-white/[0.11] p-4 text-center text-[11px] text-[#a1a1aa]">
                            No custom layers yet. Open <strong>Elements</strong> to add draggable text, badges, or cards.
                          </div>
                        )}
                      </div>

                      <div className="mt-auto border-t border-white/[0.08] pt-3">
                        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                          Base Broadcast Layers
                        </div>
                        <div className="space-y-1.5 text-[11px] text-[#f5f5f7]">
                          {(
                            [
                              ["showLogo", "Brand Logo / Bug"],
                              ["showEyebrow", "Eyebrow / Tagline"],
                              ["showSubtitle", "Subtitle / Meta"],
                              ["showTicker", "Scrolling News Ticker"]
                            ] as const
                          ).map(([key, label]) => (
                            <label key={key} className="flex items-center justify-between">
                              <span>{label}</span>
                              <input
                                type="checkbox"
                                checked={design[key]}
                                onChange={e => update({ [key]: e.target.checked })}
                                className="accent-[#d11a2a]"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {toolTab === "brand" && (
                    <div className="space-y-3 overflow-y-auto">
                      <div>
                        <div className="text-[12px] font-semibold text-white">Brand Kits &amp; Logos</div>
                        <p className="mt-0.5 text-[10.5px] text-[#a1a1aa]">
                          Apply saved brand palettes or drop your Brand Library logos directly on air.
                        </p>
                      </div>

                      <label className="block space-y-1 text-[10.5px] text-[#a1a1aa]">
                        <span>Saved Brand Kit</span>
                        <select
                          value={activeKitId}
                          onChange={e => applyBrandKit(e.target.value)}
                          className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
                        >
                          <option value="">Choose a Brand Kit…</option>
                          {allKits.map(kit => (
                            <option key={kit.id} value={kit.id}>
                              {kit.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-[rgba(255,255,255,0.16)] bg-[rgba(24,24,30,0.58)] p-2.5 text-[11px] text-[#f5f5f7] hover:border-[#ff3746]/45">
                        <ImagePlus className="h-4 w-4 shrink-0" />
                        <span>Upload logo (PNG/JPG/WebP)</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={e => uploadLogo(e.target.files?.[0])}
                        />
                      </label>
                      {logoError && <p className="text-[10.5px] text-[#ff453a]">{logoError}</p>}
                      {design.logoDataUrl && (
                        <button
                          type="button"
                          onClick={() => update({ logoDataUrl: undefined })}
                          className="text-[10.5px] text-[#ff453a] hover:underline cursor-pointer"
                        >
                          Remove active logo from template
                        </button>
                      )}

                      <div className="space-y-2 border-t border-white/[0.08] pt-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                          Designer Color Palettes (1-Click)
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {DESIGNER_COLOR_PALETTES.map(pal => (
                            <button
                              key={pal.id}
                              type="button"
                              onClick={() => {
                                update({
                                  accent: pal.accent,
                                  accentSecondary: pal.accentSecondary,
                                  background: pal.background,
                                  foreground: pal.foreground,
                                  muted: pal.muted
                                });
                                setStatus(`Applied palette: ${pal.name}`);
                              }}
                              className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-1.5 text-left hover:border-[#ff3746]/45 cursor-pointer"
                            >
                              <div className="flex h-3.5 overflow-hidden rounded-[2px]">
                                <span className="flex-1" style={{ background: pal.background }} />
                                <span className="flex-1" style={{ background: pal.accent }} />
                                <span className="flex-1" style={{ background: pal.accentSecondary }} />
                                <span className="flex-1" style={{ background: pal.foreground }} />
                              </div>
                              <div className="mt-1 truncate text-[9.5px] font-medium text-[#f5f5f7]">{pal.name}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-white/[0.08] pt-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                          Background Photo &amp; Scrim
                        </div>
                        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-[rgba(255,255,255,0.16)] bg-[rgba(24,24,30,0.58)] p-2 text-[10.5px] text-[#f5f5f7] hover:border-[#ff3746]/45">
                          <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                          <span>Upload background photo</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={e => uploadBackgroundPhoto(e.target.files?.[0])}
                          />
                        </label>
                        {design.backgroundImageDataUrl && (
                          <div className="space-y-1.5">
                            <label className="block text-[10px] text-[#a1a1aa]">
                              Dark scrim · {design.backgroundScrimOpacity ?? 52}%
                              <input
                                type="range"
                                min={0}
                                max={90}
                                value={design.backgroundScrimOpacity ?? 52}
                                onChange={e => update({ backgroundScrimOpacity: Number(e.target.value) })}
                                className="w-full accent-[#d11a2a]"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => update({ backgroundImageDataUrl: undefined })}
                              className="text-[10px] text-[#ff453a] hover:underline cursor-pointer"
                            >
                              Remove background photo
                            </button>
                          </div>
                        )}
                      </div>

                      {cloudLogos.length > 0 && (
                        <div className="space-y-2 border-t border-white/[0.08] pt-3">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                            Your Brand Library Vault ({cloudLogos.length})
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {cloudLogos.map(logo => (
                              <div
                                key={logo.id}
                                draggable
                                onDragStart={e => {
                                  e.dataTransfer.setData("application/x-drix-photo", JSON.stringify({ src: logo.url, name: logo.name }));
                                  e.dataTransfer.setData("text/plain", logo.url);
                                  e.dataTransfer.effectAllowed = "copy";
                                }}
                                className={`overflow-hidden rounded border p-1.5 text-left cursor-grab active:cursor-grabbing ${design.logoDataUrl === logo.url
                                  ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)]"
                                  : "border-white/[0.11] bg-[rgba(18,18,24,0.58)] hover:border-[#ff3746]/45"
                                  }`}
                              >
                                <div className="checkerboard flex h-12 items-center justify-center rounded p-1">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={logo.url} alt={logo.name} draggable={false} className="max-h-full max-w-full object-contain" />
                                </div>
                                <div className="mt-1 truncate text-[9.5px] text-[#f5f5f7]">{logo.name}</div>
                                <div className="mt-1 flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      update({ logoDataUrl: logo.url, showLogo: true });
                                      setStatus(`Applied logo: ${logo.name}`);
                                    }}
                                    className="flex-1 rounded bg-white/[0.10] py-0.5 text-[9px] text-white hover:bg-white/[0.18] cursor-pointer"
                                  >
                                    Logo
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => replacePosterPhoto(logo.url, logo.name, "auto")}
                                    className="flex-1 rounded bg-white/[0.06] py-0.5 text-[9px] text-[#f5f5f7] hover:bg-white/[0.14] hover:text-white cursor-pointer"
                                  >
                                    Photo
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <Link href="/brand" className="block pt-1 text-[11px] font-medium text-[#ff453a] hover:underline">
                        Manage Brand Library &amp; Kits ↗
                      </Link>
                    </div>
                  )}
                </div>
              </aside>
            )}

            {/* C. Maximum-Space Liquid Glass Framed Creative Canvas */}
            <section className="glass-panel relative flex h-[calc(100vh-118px)] min-h-[620px] min-w-0 flex-col overflow-hidden rounded-xl">
              {showRulers && (
                <div className="flex h-4 shrink-0 items-end border-b border-white/[0.08] bg-[rgba(18,18,24,0.58)] pl-4 font-mono text-[8px] text-[#71717a] select-none">
                  <div className="relative h-full flex-1 overflow-hidden">
                    {[0, 200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800].map(px => (
                      <div
                        key={`rx-${px}`}
                        className="absolute bottom-0 h-full border-l border-white/[0.11] pl-0.5 pt-0.5 leading-none"
                        style={{ left: `${(px / stageDims.width) * 100}%` }}
                      >
                        {px}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex min-h-0 flex-1">
                {showRulers && (
                  <div className="relative w-4 shrink-0 border-r border-white/[0.08] bg-[rgba(18,18,24,0.58)] font-mono text-[7px] text-[#71717a] select-none">
                    {[0, 200, 400, 600, 800, 1000].map(px => (
                      <div
                        key={`ry-${px}`}
                        className="absolute left-0 w-full border-t border-white/[0.11] pt-0.5"
                        style={{ top: `${Math.min(96, (px / stageDims.height) * 100)}%` }}
                      >
                        <span className="[writing-mode:vertical-rl]">{px}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div
                  onWheel={e => {
                    if (!e.ctrlKey && !e.metaKey) return;
                    e.preventDefault();
                    setCanvasZoom(z => Math.max(50, Math.min(180, z + (e.deltaY < 0 ? 10 : -10))));
                  }}
                  className="flex flex-1 items-center justify-center overflow-auto bg-[rgba(18,18,24,0.58)] p-5 pb-14 sm:p-7 sm:pb-14"
                >
                  <div
                    ref={stageRef}
                    onPointerDown={() => {
                      setSelectedLayerId(null);
                      setEditingLayerId(null);
                    }}
                    onDragOver={e => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "copy";
                      if (!photoDropActive) setPhotoDropActive(true);
                    }}
                    onDragLeave={e => {
                      if (e.currentTarget === e.target) {
                        setPhotoDropActive(false);
                        setDropTargetLayerId(null);
                      }
                    }}
                    onDrop={e => {
                      e.preventDefault();
                      setPhotoDropActive(false);
                      setDropTargetLayerId(null);
                      const file = e.dataTransfer.files?.[0];
                      if (file && (file.type.startsWith("image/") || file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name))) {
                        handleStageDropFile(file);
                        return;
                      }
                      const raw = e.dataTransfer.getData("application/x-drix-photo");
                      if (raw) {
                        try {
                          const parsed = JSON.parse(raw) as { src?: string; name?: string };
                          if (parsed.src) replacePosterPhoto(parsed.src, parsed.name, "auto");
                        } catch {
                          // ignore malformed payload
                        }
                        return;
                      }
                      const plain = e.dataTransfer.getData("text/plain");
                      if (plain && (plain.startsWith("/templates/photos/") || plain.startsWith("data:image/"))) {
                        replacePosterPhoto(plain, undefined, "auto");
                      }
                    }}
                    style={{
                      aspectRatio: `${stageDims.width} / ${stageDims.height}`,
                      width: `${canvasZoom}%`
                    }}
                    className={`group relative m-auto shrink-0 overflow-visible rounded-[2px] border bg-[rgba(8,8,12,0.68)] shadow-[0_28px_80px_rgba(0,0,0,0.82)] select-none transition ${photoDropActive ? "border-[#ff3746]/45 ring-4 ring-[#ff3746]/45" : "border-white/[0.08]"
                      } ${design.aspectRatio === "9:16"
                        ? "max-w-[440px]"
                        : design.aspectRatio === "4:5"
                          ? "max-w-[580px]"
                          : design.aspectRatio === "1:1"
                            ? "max-w-[680px]"
                            : "min-w-[420px]"
                      }`}
                  >
                    {photoDropActive && (
                      <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center rounded-[2px] bg-[rgba(8,8,12,0.68)] backdrop-blur-[2px]">
                        <div className="flex flex-col items-center gap-1.5 rounded-lg border-2 border-dashed border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-6 py-4 text-center shadow-2xl">
                          <ImagePlus className="h-6 w-6 text-[#ff453a]" />
                          <span className="text-[13px] font-semibold text-white">Drop photo to replace poster image</span>
                          <span className="text-[10.5px] text-[#a1a1aa]">The previous photo will be removed automatically</span>
                        </div>
                      </div>
                    )}
                    <div
                      onPointerDown={e => e.stopPropagation()}
                      className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-md border border-white/20 bg-[rgba(8,8,12,0.68)] px-2 py-1 shadow-xl opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-medium text-white hover:bg-[#ff3746]">
                        <ImagePlus className="h-3 w-3" />
                        <span>{design.backgroundImageDataUrl || design.featureImageDataUrl ? "Replace Photo" : "Add Photo"}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={e => {
                            handleStageDropFile(e.target.files?.[0]);
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>
                      {(design.backgroundImageDataUrl || design.featureImageDataUrl) && (
                        <button
                          type="button"
                          onClick={() => update({ backgroundImageDataUrl: undefined, featureImageDataUrl: undefined })}
                          className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] text-[#f5f5f7] hover:bg-white/[0.08] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Remove Photo</span>
                        </button>
                      )}
                    </div>
                    <LiveGraphicCanvas
                      template={design}
                      v2Document={v2Doc}
                      renderEngine={renderEngine}
                      fx={gpuFx}
                      enableGpuPipeline
                      onBackendChange={setActiveBackend}
                      onTextBounds={handleTextBounds}
                      animated
                      active={previewActive}
                      changedAt={animNonce}
                      backdrop={backdrop}
                      safeGuides={safeGuides}
                      width={stageDims.width}
                      height={stageDims.height}
                    />

                    {/* Always-Unlocked Direct-Manipulation Handles for Authentic Template Text */}
                    {(["title", "subtitle", "eyebrow", "brand"] as const).map(slot => {
                      const box = textBounds[slot];
                      if (!box) return null;
                      const meta = TEXT_SLOT_META[slot];
                      const value = design[meta.field] ?? "";
                      if (!value.trim()) return null;
                      const isSelected = selectedTextSlot === slot;
                      const isEditing = editingTextSlot === slot;
                      const hasOffset = Boolean(design.textOffsets?.[slot]?.x || design.textOffsets?.[slot]?.y);

                      return (
                        <div
                          key={`slot-${slot}`}
                          onPointerDown={e => {
                            setSelectedLayerId(null);
                            setSelectedTextSlot(slot);
                            if (!isEditing) startTextSlotDrag(e, slot);
                          }}
                          onDoubleClick={e => {
                            e.stopPropagation();
                            setSelectedLayerId(null);
                            setSelectedTextSlot(slot);
                            setEditingTextSlot(slot);
                          }}
                          title={`Drag to move ${meta.label} · Double-click to edit text`}
                          style={{
                            left: `${(box.x / stageDims.width) * 100}%`,
                            top: `${(box.y / stageDims.height) * 100}%`,
                            width: `${(box.width / stageDims.width) * 100}%`,
                            height: `${(box.height / stageDims.height) * 100}%`
                          }}
                          className={`absolute z-20 cursor-move rounded-[2px] transition-colors ${isSelected
                            ? "border border-[#ff3746]/45 bg-[#d11a2a]/[0.05]"
                            : "border border-transparent hover:border-white/55 hover:bg-white/[0.04]"
                            }`}
                        >
                          {(isSelected || isEditing) && (
                            <div
                              onPointerDown={e => e.stopPropagation()}
                              className="absolute -top-7 left-0 flex items-center gap-1 whitespace-nowrap rounded border border-white/[0.08] bg-[#0b0b0e]/95 px-2 py-0.5 font-mono text-[9.5px] text-white shadow-lg"
                            >
                              <span className="font-semibold text-[#f5f5f7]">{meta.label}</span>
                              {slot === "title" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => update({ titleScale: Math.max(55, (design.titleScale ?? 100) - 8) })}
                                    className="rounded px-1 text-[#f5f5f7] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                                    title="Decrease headline size"
                                  >
                                    A-
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => update({ titleScale: Math.min(180, (design.titleScale ?? 100) + 8) })}
                                    className="rounded px-1 text-[#f5f5f7] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                                    title="Increase headline size"
                                  >
                                    A+
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setEditingTextSlot(slot)}
                                className="rounded px-1 text-[#f5f5f7] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                              >
                                Edit
                              </button>
                              {hasOffset && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    commitChange(curr => {
                                      const nextOff = { ...(curr.textOffsets ?? {}) };
                                      delete nextOff[slot];
                                      return { ...curr, textOffsets: nextOff };
                                    })
                                  }
                                  className="rounded px-1 text-[#ff453a] hover:bg-white/[0.08] cursor-pointer"
                                  title="Reset text back to default position"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                          )}
                          {isEditing && (
                            <input
                              autoFocus
                              type="text"
                              value={value}
                              onChange={e => update({ [meta.field]: e.target.value } as Partial<LiveGraphicTemplate>)}
                              onBlur={() => setEditingTextSlot(null)}
                              onKeyDown={e => {
                                if (e.key === "Enter" || e.key === "Escape") {
                                  setEditingTextSlot(null);
                                }
                              }}
                              className="h-full w-full rounded-[2px] border border-[#ff3746]/45 bg-[#0b0b0e]/92 px-2 text-[13px] font-semibold text-white outline-none"
                            />
                          )}
                        </div>
                      );
                    })}

                    {showSwissGrid && (
                      <div className="pointer-events-none absolute inset-0 z-20 grid grid-cols-12 gap-2 px-4">
                        {Array.from({ length: 12 }, (_, idx) => (
                          <div key={idx} className="h-full border-x border-[#ff3746]/45 bg-[#d11a2a]/[0.025]" />
                        ))}
                      </div>
                    )}

                    {/* Magnetic Center Guides */}
                    {snapGuideX && (
                      <div className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-px -translate-x-1/2 bg-[#d11a2a]" />
                    )}
                    {snapGuideY && (
                      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 h-px -translate-y-1/2 bg-[#d11a2a]" />
                    )}

                    {/* Direct Manipulation Handles & Double-Click Inline Editing for Custom Canvas Layers */}
                    {layers.map(layer => {
                      if (!layer.visible) return null;
                      const isSelected = selectedLayerId === layer.id;
                      const isEditing = editingLayerId === layer.id;
                      const canInlineEdit = layer.kind === "text" || layer.kind === "pill" || layer.kind === "live-badge";
                      return (
                        <div
                          key={layer.id}
                          onPointerDown={e => {
                            setSelectedLayerId(layer.id);
                            if (!isEditing) startLayerDrag(e, layer);
                          }}
                          onDoubleClick={e => {
                            if (!canInlineEdit || layer.locked) return;
                            e.stopPropagation();
                            setSelectedLayerId(layer.id);
                            setEditingLayerId(layer.id);
                          }}
                          onDragOver={e => {
                            if (layer.kind !== "image" || layer.locked) return;
                            e.preventDefault();
                            e.stopPropagation();
                            setDropTargetLayerId(layer.id);
                          }}
                          onDrop={e => {
                            if (layer.kind !== "image" || layer.locked) return;
                            e.preventDefault();
                            e.stopPropagation();
                            setPhotoDropActive(false);
                            setDropTargetLayerId(null);
                            const file = e.dataTransfer.files?.[0];
                            if (file && file.type.startsWith("image/")) {
                              handleStageDropFile(file, layer.id);
                              return;
                            }
                            const raw = e.dataTransfer.getData("application/x-drix-photo");
                            if (raw) {
                              try {
                                const parsed = JSON.parse(raw) as { src?: string; name?: string };
                                if (parsed.src) {
                                  commitChange(curr => ({
                                    ...curr,
                                    customLayers: (curr.customLayers ?? []).map(l => (l.id === layer.id ? { ...l, imageSrc: parsed.src } : l))
                                  }));
                                  setStatus(`Replaced photo in ${layer.name}.`);
                                }
                              } catch {
                                // ignore
                              }
                            }
                          }}
                          style={{
                            left: `${(layer.x / stageDims.width) * 100}%`,
                            top: `${(layer.y / stageDims.height) * 100}%`,
                            width: `${(layer.width / stageDims.width) * 100}%`,
                            height: `${(layer.height / stageDims.height) * 100}%`
                          }}
                          className={`absolute z-20 ${layer.locked ? "cursor-not-allowed" : "cursor-move"} ${dropTargetLayerId === layer.id
                            ? "ring-4 ring-[#ff3746]/45 bg-[#d11a2a]/15"
                            : isSelected
                              ? "ring-2 ring-white bg-white/[0.04]"
                              : "hover:ring-1 hover:ring-white/50"
                            }`}
                        >
                          {isEditing && canInlineEdit && (
                            <textarea
                              autoFocus
                              value={layer.text}
                              maxLength={240}
                              onPointerDown={e => e.stopPropagation()}
                              onChange={e => updateLayer(layer.id, { text: e.target.value })}
                              onBlur={() => setEditingLayerId(null)}
                              onKeyDown={e => {
                                if (e.key === "Escape") setEditingLayerId(null);
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  setEditingLayerId(null);
                                }
                              }}
                              style={{ textAlign: layer.align, fontWeight: layer.fontWeight }}
                              className="h-full w-full resize-none bg-[rgba(8,8,12,0.68)] px-2 py-1 text-[14px] leading-snug text-white outline-none ring-2 ring-[#ff3746]/45"
                            />
                          )}
                          {isSelected && (
                            <>
                              <div className="absolute -top-8 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 shadow-xl whitespace-nowrap">
                                <span className="mr-1 max-w-[100px] truncate font-mono text-[8.5px] uppercase text-[#a1a1aa]">
                                  {layer.name}
                                </span>
                                <button
                                  type="button"
                                  onPointerDown={e => e.stopPropagation()}
                                  onClick={() => updateLayer(layer.id, { x: Math.round(stageDims.width / 2 - layer.width / 2) })}
                                  title="Center horizontally"
                                  className="p-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"
                                >
                                  <AlignCenter className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onPointerDown={e => e.stopPropagation()}
                                  onClick={() => updateLayer(layer.id, { y: Math.round(stageDims.height / 2 - layer.height / 2) })}
                                  title="Center vertically"
                                  className="p-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"
                                >
                                  <AlignVerticalJustifyCenter className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onPointerDown={e => e.stopPropagation()}
                                  onClick={() => updateLayer(layer.id, { locked: !layer.locked })}
                                  title={layer.locked ? "Unlock layer" : "Lock layer"}
                                  className="p-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"
                                >
                                  {layer.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                                </button>
                                <button
                                  type="button"
                                  onPointerDown={e => e.stopPropagation()}
                                  onClick={() => duplicateLayer(layer.id)}
                                  title="Duplicate (Ctrl+D)"
                                  className="p-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onPointerDown={e => e.stopPropagation()}
                                  onClick={() => deleteLayer(layer.id)}
                                  title="Delete"
                                  className="p-0.5 text-[#f5f5f7] hover:text-[#ff453a] cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                              {!layer.locked && (
                                <>
                                  {([
                                    ["nw", "-top-1.5 -left-1.5 cursor-nwse-resize"],
                                    ["n", "-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize"],
                                    ["ne", "-top-1.5 -right-1.5 cursor-nesw-resize"],
                                    ["e", "top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize"],
                                    ["se", "-bottom-1.5 -right-1.5 cursor-nwse-resize"],
                                    ["s", "-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize"],
                                    ["sw", "-bottom-1.5 -left-1.5 cursor-nesw-resize"],
                                    ["w", "top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize"]
                                  ] as const).map(([handle, posClass]) => (
                                    <div
                                      key={handle}
                                      onPointerDown={e => startLayerResize(e, layer, handle)}
                                      title="Drag to resize"
                                      className={`absolute h-2.5 w-2.5 rounded-[1px] border border-white/[0.08] bg-white shadow ${posClass}`}
                                    />
                                  ))}
                                </>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Live Operator Dock (Countdown Timer or Sports Scorebug controls when applicable) */}
              {design.variant === "countdown" && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-4 py-2.5 pb-12">
                  <div>
                    <div className="text-[12px] font-semibold text-white">Live Countdown Operator</div>
                    <div className="text-[10.5px] text-[#a1a1aa]">
                      Timer ticks live on this canvas and stays synchronized when pushed to Live Studio.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[3, 5, 10, 15].map(mins => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => startCountdown(mins)}
                        className="rounded bg-[#d11a2a] px-3 py-1.5 font-mono text-[11px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                      >
                        Start {mins}:00
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => update({ liveCountdownEndMs: undefined, title: "05:00" })}
                      className="inline-flex items-center gap-1 rounded border border-[rgba(255,255,255,0.14)] bg-[rgba(255,255,255,0.07)] px-2.5 py-1.5 text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                </div>
              )}

              {(design.variant === "scoreboard" || design.archetype === "sports-versus" || design.archetype === "podcast-dual-frame") && (
                <div className="grid gap-3 border-t border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3 pb-12 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Home Team</div>
                    <input
                      value={design.homeTeam ?? "HOME"}
                      maxLength={24}
                      onChange={e => update({ homeTeam: e.target.value })}
                      className="h-8 w-full rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 text-[12px] font-semibold text-white"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustScore("home", -1)}
                        className="h-7 flex-1 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-xs font-bold text-white hover:bg-white/[0.06] cursor-pointer"
                      >
                        −1
                      </button>
                      <span className="w-10 text-center font-mono text-[15px] font-bold text-white">
                        {design.homeScore ?? 0}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustScore("home", 1)}
                        className="h-7 flex-1 rounded bg-[#d11a2a] text-xs font-bold text-white hover:bg-[#ff3746] cursor-pointer"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Match Clock</div>
                    <input
                      value={design.matchClock ?? "45:00"}
                      maxLength={24}
                      onChange={e => update({ matchClock: e.target.value })}
                      className="h-8 w-full rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[12px] text-white"
                    />
                    <div className="text-[10px] text-[#a1a1aa]">
                      Enable <strong>Live Auto-Sync</strong> to update scores live on air instantly.
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Away Team</div>
                    <input
                      value={design.awayTeam ?? "AWAY"}
                      maxLength={24}
                      onChange={e => update({ awayTeam: e.target.value })}
                      className="h-8 w-full rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 text-[12px] font-semibold text-white"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustScore("away", -1)}
                        className="h-7 flex-1 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-xs font-bold text-white hover:bg-white/[0.06] cursor-pointer"
                      >
                        −1
                      </button>
                      <span className="w-10 text-center font-mono text-[15px] font-bold text-white">
                        {design.awayScore ?? 0}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustScore("away", 1)}
                        className="h-7 flex-1 rounded bg-[#d11a2a] text-xs font-bold text-white hover:bg-[#ff3746] cursor-pointer"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {/* Compact Floating Liquid Glass Canvas HUD Pill */}
              <div className="pointer-events-auto absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/[0.14] bg-[rgba(22,22,28,0.68)] px-2 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl backdrop-saturate-[180%]">
                <button
                  type="button"
                  onClick={() => setLeftOpen(v => !v)}
                  title={leftOpen ? "Hide left panel" : "Show left panel"}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  {leftOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const expanding = leftOpen || rightOpen;
                    setLeftOpen(!expanding);
                    setRightOpen(!expanding);
                  }}
                  title={leftOpen || rightOpen ? "Focus canvas" : "Show panels"}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  {leftOpen || rightOpen ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => setRightOpen(v => !v)}
                  title={rightOpen ? "Hide inspector" : "Show inspector"}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  {rightOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
                </button>

                <div className="mx-1 h-3.5 w-px bg-white/[0.06]" />

                <button
                  type="button"
                  onClick={() => setCanvasZoom(z => Math.max(50, z - 15))}
                  title="Zoom out"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasZoom(z => (z === 100 ? 92 : 100))}
                  title="Toggle Fit / 100% zoom"
                  className="min-w-[42px] rounded px-1.5 font-mono text-[10px] tabular-nums text-[#f5f5f7] transition-colors duration-150 hover:bg-white/[0.08] cursor-pointer"
                >
                  {canvasZoom}%
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasZoom(z => Math.min(180, z + 15))}
                  title="Zoom in"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>

                <div className="mx-1 h-3.5 w-px bg-white/[0.06]" />

                <StudioViewMenu
                  backdrop={backdrop}
                  onBackdropChange={setBackdrop}
                  showRulers={showRulers}
                  onToggleRulers={() => setShowRulers(v => !v)}
                  safeGuides={safeGuides}
                  onToggleSafeGuides={() => setSafeGuides(v => !v)}
                  showSwissGrid={showSwissGrid}
                  onToggleSwissGrid={() => setShowSwissGrid(v => !v)}
                  autoSyncLive={autoSyncLive}
                  onToggleAutoSyncLive={() => {
                    setAutoSyncLive(v => {
                      const next = !v;
                      if (next) pushLiveUpdate(design, false);
                      return next;
                    });
                  }}
                  renderEngine={renderEngine}
                  onRenderEngineChange={setRenderEngine}
                />

                <button
                  type="button"
                  onClick={() => {
                    const next = !previewActive;
                    setPreviewActive(next);
                    setAnimNonce(Date.now());
                  }}
                  title={previewActive ? "Preview animate out" : "Preview animate in"}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#f5f5f7] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  {previewActive ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                </button>
              </div>

              {/* Whisper Status Indicator */}
              {status && (
                <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden max-w-[240px] truncate rounded bg-[rgba(8,8,12,0.68)] px-2 py-0.5 text-[10px] text-[#a1a1aa] backdrop-blur-sm 2xl:block">
                  {status}
                </div>
              )}
            </section>

            {/* D. Right Contextual Properties Inspector */}
            {rightOpen && (
              <aside className="glass-panel flex h-[calc(100vh-118px)] min-h-[620px] flex-col overflow-hidden rounded-xl">
                <div className="flex-1 space-y-4 overflow-y-auto p-3.5">
                  {selectedTextSlot ? (
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                        <div>
                          <div className="text-[12px] font-semibold text-white">{TEXT_SLOT_META[selectedTextSlot].label}</div>
                          <div className="text-[10px] text-[#71717a]">Template text · drag to move</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTextSlot(null);
                            setEditingTextSlot(null);
                          }}
                          className="rounded px-2 py-1 text-[10px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                      <label className="block space-y-1 text-[10.5px] text-[#a1a1aa]">
                        Content
                        <textarea
                          rows={2}
                          value={design[TEXT_SLOT_META[selectedTextSlot].field] ?? ""}
                          onChange={e => update({ [TEXT_SLOT_META[selectedTextSlot].field]: e.target.value } as Partial<LiveGraphicTemplate>)}
                          className="w-full resize-none rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-[12px] text-white focus:border-white/[0.16] focus:outline-none"
                        />
                      </label>
                      {selectedTextSlot === "title" && (
                        <>
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Font
                            <DrixFontPicker
                              compact
                              value={design.fontFamily ?? FONT_FAMILIES[0].value}
                              onChange={fontStack => update({ fontFamily: fontStack })}
                            />
                          </label>
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Size Scale · {design.titleScale}%
                            <input
                              type="range"
                              min={60}
                              max={160}
                              value={design.titleScale}
                              onChange={e => update({ titleScale: Number(e.target.value) })}
                              className="w-full accent-[#d11a2a]"
                            />
                          </label>
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Text Effect
                            <select
                              value={design.textEffect ?? "none"}
                              onChange={e => update({ textEffect: e.target.value as DrixTextEffect })}
                              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                            >
                              {DRIX_TEXT_EFFECTS.map(ef => (
                                <option key={ef.id} value={ef.id}>{ef.label}</option>
                              ))}
                            </select>
                          </label>
                        </>
                      )}
                      <div className="grid grid-cols-2 gap-2 font-mono text-[10px] text-[#a1a1aa]">
                        <label className="space-y-1">
                          Offset X
                          <input
                            type="number"
                            value={design.textOffsets?.[selectedTextSlot]?.x ?? 0}
                            onChange={e =>
                              update({
                                textOffsets: {
                                  ...(design.textOffsets ?? {}),
                                  [selectedTextSlot]: { x: Number(e.target.value), y: design.textOffsets?.[selectedTextSlot]?.y ?? 0 }
                                }
                              })
                            }
                            className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-white"
                          />
                        </label>
                        <label className="space-y-1">
                          Offset Y
                          <input
                            type="number"
                            value={design.textOffsets?.[selectedTextSlot]?.y ?? 0}
                            onChange={e =>
                              update({
                                textOffsets: {
                                  ...(design.textOffsets ?? {}),
                                  [selectedTextSlot]: { x: design.textOffsets?.[selectedTextSlot]?.x ?? 0, y: Number(e.target.value) }
                                }
                              })
                            }
                            className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-white"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          commitChange(curr => {
                            const nextOff = { ...(curr.textOffsets ?? {}) };
                            delete nextOff[selectedTextSlot];
                            return { ...curr, textOffsets: nextOff };
                          })
                        }
                        className="inline-flex h-8 w-full items-center justify-center rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
                      >
                        Reset Position
                      </button>
                    </div>
                  ) : selectedLayer ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                        <div>
                          <div className="text-[11.5px] font-semibold text-[#f5f5f7]">Layer</div>
                          <div className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-[#71717a]">{selectedLayer.kind}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedLayerId(null)}
                          className="rounded-[4px] px-2 py-1 text-[10px] text-[#a1a1aa] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                      <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                        Name
                        <input
                          value={selectedLayer.name}
                          onChange={e => updateLayer(selectedLayer.id, { name: e.target.value })}
                          className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white transition-colors duration-150 focus:border-white/[0.16] focus:outline-none"
                        />
                      </label>
                      {(selectedLayer.kind === "text" || selectedLayer.kind === "pill" || selectedLayer.kind === "live-badge") && (
                        <>
                          <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                            Text
                            <input
                              value={selectedLayer.text}
                              maxLength={240}
                              onChange={e => updateLayer(selectedLayer.id, { text: e.target.value })}
                              className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white transition-colors duration-150 focus:border-white/[0.16] focus:outline-none"
                            />
                          </label>
                          <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                            Font
                            <DrixFontPicker
                              compact
                              value={selectedLayer.fontFamily ?? design.fontFamily ?? FONT_FAMILIES[0].value}
                              onChange={fontStack => updateLayer(selectedLayer.id, { fontFamily: fontStack })}
                            />
                          </label>
                          <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                            Text Effect
                            <select
                              value={selectedLayer.textEffect ?? "none"}
                              onChange={e => updateLayer(selectedLayer.id, { textEffect: e.target.value as DrixTextEffect })}
                              className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white focus:border-white/[0.16] focus:outline-none"
                            >
                              {DRIX_TEXT_EFFECTS.map(ef => (
                                <option key={ef.id} value={ef.id}>{ef.label}</option>
                              ))}
                            </select>
                          </label>
                          <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                            <div className="flex justify-between">
                              <span>Font Size</span>
                              <span className="font-mono tabular-nums text-[#f5f5f7]">{selectedLayer.fontSize}px</span>
                            </div>
                            <input
                              type="range"
                              min={14}
                              max={140}
                              value={selectedLayer.fontSize}
                              onChange={e => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })}
                              className="h-1 w-full accent-[#d11a2a] cursor-pointer"
                            />
                          </label>
                          <div className="flex items-center gap-4 pt-0.5 text-[10.5px] text-[#f5f5f7]">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(selectedLayer.uppercase)}
                                onChange={e => updateLayer(selectedLayer.id, { uppercase: e.target.checked })}
                                className="accent-[#d11a2a]"
                              />
                              Uppercase
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(selectedLayer.shadow)}
                                onChange={e => updateLayer(selectedLayer.id, { shadow: e.target.checked })}
                                className="accent-[#d11a2a]"
                              />
                              Shadow
                            </label>
                          </div>
                        </>
                      )}
                      {selectedLayer.kind === "image" && (
                        <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
                          <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#71717a]">Image Frame</div>
                          <div className="grid grid-cols-4 gap-1 rounded-[4px] bg-[rgba(8,8,12,0.68)] p-0.5">
                            {(["rounded", "circle", "arch", "rect"] as const).map(shape => (
                              <button
                                key={shape}
                                type="button"
                                onClick={() => updateLayer(selectedLayer.id, { imageShape: shape })}
                                className={`rounded-[3px] py-1 text-[9.5px] font-medium capitalize transition-colors duration-150 cursor-pointer ${(selectedLayer.imageShape ?? "rounded") === shape
                                  ? "bg-white/[0.06] text-white"
                                  : "text-[#a1a1aa] hover:text-white"
                                  }`}
                              >
                                {shape}
                              </button>
                            ))}
                          </div>
                          <label className="flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-dashed border-white/[0.11] bg-[rgba(8,8,12,0.68)] text-[10.5px] text-[#f5f5f7] transition-colors duration-150 hover:border-white/[0.16] hover:text-white">
                            <ImagePlus className="h-3.5 w-3.5" />
                            <span>Replace Image</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={e => {
                                uploadCustomPhotoForTarget(e.target.files?.[0], "replace-layer");
                                e.currentTarget.value = "";
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={removingBg || !selectedLayer.imageSrc}
                            onClick={() => void runPhotoBgRemoval("layer")}
                            className="inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[10.5px] font-medium text-[#f5f5f7] transition-colors duration-150 hover:bg-white/[0.08] disabled:opacity-40 cursor-pointer"
                          >
                            <Scissors className="h-3 w-3" />
                            {removingBg ? "Removing…" : "Remove Background"}
                          </button>
                          <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                            <div className="flex justify-between">
                              <span>Border</span>
                              <span className="font-mono tabular-nums text-[#f5f5f7]">{selectedLayer.strokeWidth ?? 0}px</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={16}
                              value={selectedLayer.strokeWidth ?? 0}
                              onChange={e => updateLayer(selectedLayer.id, { strokeWidth: Number(e.target.value) })}
                              className="h-1 w-full accent-[#d11a2a] cursor-pointer"
                            />
                          </label>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-2.5">
                        <label className="space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                          {selectedLayer.kind === "text" ? "Text Color" : "Accent"}
                          <input
                            type="color"
                            value={selectedLayer.color}
                            onChange={e => updateLayer(selectedLayer.id, { color: e.target.value })}
                            className="h-7 w-full cursor-pointer rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5"
                          />
                        </label>
                        <label className="space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                          Fill
                          <input
                            type="color"
                            value={selectedLayer.background}
                            onChange={e => updateLayer(selectedLayer.id, { background: e.target.value })}
                            className="h-7 w-full cursor-pointer rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5"
                          />
                        </label>
                      </div>
                      <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                        <div className="flex justify-between">
                          <span>Opacity</span>
                          <span className="font-mono tabular-nums text-[#f5f5f7]">{selectedLayer.opacity}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={selectedLayer.opacity}
                          onChange={e => updateLayer(selectedLayer.id, { opacity: Number(e.target.value) })}
                          className="h-1 w-full accent-[#d11a2a] cursor-pointer"
                        />
                      </label>
                      {selectedLayer.kind !== "text" && (
                        <label className="block space-y-1 text-[10px] font-medium text-[#a1a1aa]">
                          <div className="flex justify-between">
                            <span>Corner Radius</span>
                            <span className="font-mono tabular-nums text-[#f5f5f7]">{Math.min(60, selectedLayer.borderRadius)}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={60}
                            value={Math.min(60, selectedLayer.borderRadius)}
                            onChange={e => updateLayer(selectedLayer.id, { borderRadius: Number(e.target.value) })}
                            className="h-1 w-full accent-[#d11a2a] cursor-pointer"
                          />
                        </label>
                      )}
                      <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
                        <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#71717a]">Transform</div>
                        <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] tabular-nums text-[#a1a1aa]">
                          <label className="space-y-1">
                            X
                            <input
                              type="number"
                              value={selectedLayer.x}
                              onChange={e => updateLayer(selectedLayer.id, { x: Number(e.target.value) })}
                              className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-white focus:border-white/[0.16] focus:outline-none"
                            />
                          </label>
                          <label className="space-y-1">
                            Y
                            <input
                              type="number"
                              value={selectedLayer.y}
                              onChange={e => updateLayer(selectedLayer.id, { y: Number(e.target.value) })}
                              className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-white focus:border-white/[0.16] focus:outline-none"
                            />
                          </label>
                          <label className="space-y-1">
                            W
                            <input
                              type="number"
                              value={selectedLayer.width}
                              onChange={e => updateLayer(selectedLayer.id, { width: Math.max(8, Number(e.target.value)) })}
                              className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-white focus:border-white/[0.16] focus:outline-none"
                            />
                          </label>
                          <label className="space-y-1">
                            H
                            <input
                              type="number"
                              value={selectedLayer.height}
                              onChange={e => updateLayer(selectedLayer.id, { height: Math.max(2, Number(e.target.value)) })}
                              className="h-7 w-full rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-white focus:border-white/[0.16] focus:outline-none"
                            />
                          </label>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteLayer(selectedLayer.id)}
                        className="inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-[4px] border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-[10.5px] font-medium text-[#ff453a] transition-colors duration-150 hover:bg-white/[0.08] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" /> Delete Layer
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {/* Precision Underline Tab Bar: Design | Type | Motion | FX */}
                      <div className="grid grid-cols-4 border-b border-white/[0.08]">
                        {(
                          [
                            ["design", "Design"],
                            ["type", "Type"],
                            ["motion", "Motion"],
                            ["fx", "FX"]
                          ] as const
                        ).map(([tab, label]) => {
                          const active = inspectorTab === tab;
                          return (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => setInspectorTab(tab)}
                              className={`relative h-8 text-[11px] font-medium tracking-[0.02em] transition-colors duration-150 cursor-pointer focus-visible:outline-none ${active ? "text-white" : "text-[#71717a] hover:text-[#f5f5f7]"
                                }`}
                            >
                              {label}
                              {active && (
                                <span className="absolute bottom-[-1px] left-2 right-2 h-[2px] rounded-t bg-[#d11a2a]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {inspectorTab === "design" && (
                        <div className="space-y-3.5">
                          <div className="grid grid-cols-2 gap-2">
                            <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                              Format
                              <select
                                value={design.variant}
                                onChange={e => update({ variant: e.target.value as LiveGraphicVariant })}
                                className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                              >
                                <option value="lower-third">Lower Third</option>
                                <option value="full-screen">Full-Screen</option>
                                <option value="scoreboard">Scoreboard</option>
                                <option value="podcast">Podcast</option>
                                <option value="church">Worship</option>
                                <option value="countdown">Countdown</option>
                              </select>
                            </label>
                            <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                              Style
                              <select
                                value={design.stylePreset ?? "broadcast"}
                                onChange={e => update({ stylePreset: e.target.value as LiveGraphicStylePreset })}
                                className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                              >
                                <option value="broadcast">Broadcast</option>
                                <option value="editorial">Editorial</option>
                                <option value="glass">Glass</option>
                                <option value="minimal">Minimal</option>
                                <option value="sport">Sport</option>
                              </select>
                            </label>
                          </div>

                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Layout Engine
                            <select
                              value={design.archetype ?? "broadcast-desk"}
                              onChange={e => update({ archetype: e.target.value as LiveGraphicArchetype })}
                              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                            >
                              {ARCHETYPE_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          </label>

                          <div className="space-y-2 border-t border-white/[0.08] pt-3">
                            <div className="text-[10px] font-medium uppercase tracking-wider text-[#71717a]">Text Content</div>
                            <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                              Headline
                              <input
                                value={design.title}
                                maxLength={80}
                                onChange={e => update({ title: e.target.value })}
                                className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[12px] font-medium text-white"
                              />
                            </label>
                            <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                              Subtitle
                              <input
                                value={design.subtitle}
                                maxLength={120}
                                onChange={e => update({ subtitle: e.target.value })}
                                className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
                              />
                            </label>
                            <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                              Eyebrow
                              <input
                                value={design.eyebrow}
                                maxLength={64}
                                onChange={e => update({ eyebrow: e.target.value })}
                                className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
                              />
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                                Badge
                                <input
                                  value={design.badgeText ?? ""}
                                  maxLength={24}
                                  placeholder="LIVE"
                                  onChange={e => update({ badgeText: e.target.value })}
                                  className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                                />
                              </label>
                              <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                                Brand
                                <input
                                  value={design.brandLabel}
                                  maxLength={26}
                                  onChange={e => update({ brandLabel: e.target.value })}
                                  className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                                />
                              </label>
                            </div>
                          </div>

                          <div className="space-y-2 border-t border-white/[0.08] pt-3">
                            <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#71717a]">Colors</div>
                            <div className="space-y-1.5">
                              {(
                                [
                                  ["accent", "Accent"],
                                  ["accentSecondary", "Secondary"],
                                  ["background", "Background"],
                                  ["foreground", "Headline"],
                                  ["muted", "Muted"]
                                ] as const
                              ).map(([key, label]) => {
                                const val = key === "accentSecondary" ? (design.accentSecondary ?? "#2d8cff") : design[key];
                                return (
                                  <label key={key} className="flex items-center justify-between gap-2 text-[10.5px] text-[#a1a1aa]">
                                    <span>{label}</span>
                                    <div className="flex items-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5">
                                      <input
                                        type="color"
                                        value={val}
                                        onChange={e => update({ [key]: e.target.value })}
                                        className="h-4 w-4 cursor-pointer rounded-[2px] border-0 bg-transparent p-0"
                                      />
                                      <span className="w-[56px] font-mono text-[9.5px] uppercase tabular-nums text-[#f5f5f7]">
                                        {val.slice(0, 7)}
                                      </span>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          <div className="space-y-2 border-t border-white/[0.08] pt-3">
                            <label className="flex items-center justify-between text-[11px] text-[#f5f5f7] cursor-pointer">
                              <span>Scrolling Ticker</span>
                              <input
                                type="checkbox"
                                checked={design.showTicker}
                                onChange={e => update({ showTicker: e.target.checked })}
                                className="accent-[#d11a2a]"
                              />
                            </label>
                            {design.showTicker && (
                              <input
                                value={design.tickerText}
                                maxLength={240}
                                placeholder="Breaking ticker updates…"
                                onChange={e => update({ tickerText: e.target.value })}
                                className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
                              />
                            )}
                          </div>
                        </div>
                      )}

                      {inspectorTab === "type" && (
                        <div className="space-y-3.5">
                          <div className="text-[10px] font-medium uppercase tracking-wider text-[#71717a]">Headline Typography</div>
                          <DrixFontPicker
                            value={design.fontFamily ?? FONT_FAMILIES[0].value}
                            onChange={fontStack => update({ fontFamily: fontStack })}
                          />
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Text Effect
                            <select
                              value={design.textEffect ?? "none"}
                              onChange={e => update({ textEffect: e.target.value as DrixTextEffect })}
                              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                            >
                              {DRIX_TEXT_EFFECTS.map(ef => (
                                <option key={ef.id} value={ef.id}>{ef.label} — {ef.desc}</option>
                              ))}
                            </select>
                          </label>
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Title Scale · {design.titleScale}%
                            <input
                              type="range"
                              min={65}
                              max={145}
                              value={design.titleScale}
                              onChange={e => update({ titleScale: Number(e.target.value) })}
                              className="w-full accent-[#d11a2a]"
                            />
                          </label>
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Vertical Anchor · {design.titleY}
                            <input
                              type="range"
                              min={320}
                              max={820}
                              value={design.titleY}
                              onChange={e => update({ titleY: Number(e.target.value) })}
                              className="w-full accent-[#d11a2a]"
                            />
                          </label>
                          <p className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[10.5px] leading-relaxed text-[#a1a1aa]">
                            Tip: Drag Headline, Subtitle, Eyebrow, or Brand directly on the canvas — double-click any text to edit inline.
                          </p>
                        </div>
                      )}

                      {inspectorTab === "motion" && (
                        <div className="space-y-3.5">
                          <div className="text-[10px] font-medium uppercase tracking-wider text-[#71717a]">Transition &amp; Timing</div>
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Entrance / Exit
                            <select
                              value={design.animation}
                              onChange={e => {
                                update({ animation: e.target.value as LiveGraphicAnimation });
                                setPreviewActive(true);
                                setAnimNonce(Date.now());
                              }}
                              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
                            >
                              <option value="none">Instant Cut</option>
                              <option value="fade">Dissolve</option>
                              <option value="slide-up">Slide Up</option>
                              <option value="slide-left">Slide Left</option>
                              <option value="zoom">Scale Zoom</option>
                            </select>
                          </label>
                          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                            Duration · {design.animationDurationMs} ms
                            <input
                              type="range"
                              min={150}
                              max={2500}
                              step={50}
                              value={design.animationDurationMs}
                              onChange={e => update({ animationDurationMs: Number(e.target.value) })}
                              className="w-full accent-[#d11a2a]"
                            />
                          </label>
                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewActive(true);
                                setAnimNonce(Date.now());
                              }}
                              className="inline-flex h-8 items-center justify-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-white hover:bg-white/[0.08] cursor-pointer"
                            >
                              <Play className="h-3 w-3" /> Play In
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewActive(false);
                                setAnimNonce(Date.now());
                              }}
                              className="inline-flex h-8 items-center justify-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                            >
                              <Pause className="h-3 w-3" /> Play Out
                            </button>
                          </div>
                        </div>
                      )}

                      {inspectorTab === "fx" && (
                        <div className="space-y-3.5">
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-medium uppercase tracking-wider text-[#71717a]">GPU Color FX</span>
                              <span className="font-mono text-[9.5px] uppercase text-[#a1a1aa]">{activeBackend}</span>
                            </div>
                            {(
                              [
                                ["exposure", "Exposure", 0.5, 1.8, 0.02],
                                ["contrast", "Contrast", 0.6, 1.8, 0.02],
                                ["saturation", "Saturation", 0, 2.0, 0.02],
                                ["vignette", "Vignette", 0, 0.85, 0.02]
                              ] as const
                            ).map(([key, label, min, max, step]) => (
                              <label key={key} className="block space-y-1.5 text-[10px] font-medium text-[#a1a1aa]">
                                <div className="flex justify-between">
                                  <span>{label}</span>
                                  <span className="font-mono tabular-nums text-[#f5f5f7]">{gpuFx[key].toFixed(2)}</span>
                                </div>
                                <input
                                  type="range"
                                  min={min}
                                  max={max}
                                  step={step}
                                  value={gpuFx[key]}
                                  onChange={e => setGpuFx({ ...gpuFx, [key]: Number(e.target.value) })}
                                  className="h-1 w-full accent-[#d11a2a] cursor-pointer"
                                />
                              </label>
                            ))}
                            <button
                              type="button"
                              onClick={() => setGpuFx(DEFAULT_SHADER_FX)}
                              className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[10.5px] text-[#f5f5f7] hover:text-white cursor-pointer"
                            >
                              Reset GPU FX
                            </button>
                          </div>

                          <div className="space-y-2 border-t border-white/[0.08] pt-3">
                            <div className="text-[10px] font-medium uppercase tracking-wider text-[#71717a]">Surface Texture</div>
                            <select
                              value={design.surfaceTexture ?? "none"}
                              onChange={e => update({ surfaceTexture: e.target.value as SurfaceTextureKind })}
                              className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                            >
                              {SURFACE_TEXTURES.map(tex => (
                                <option key={tex.id} value={tex.id}>{tex.label}</option>
                              ))}
                            </select>
                            {design.surfaceTexture && design.surfaceTexture !== "none" && (
                              <label className="block text-[10px] text-[#a1a1aa]">
                                Intensity · {design.surfaceTextureOpacity ?? 32}%
                                <input
                                  type="range"
                                  min={5}
                                  max={85}
                                  value={design.surfaceTextureOpacity ?? 32}
                                  onChange={e => update({ surfaceTextureOpacity: Number(e.target.value) })}
                                  className="w-full accent-[#d11a2a]"
                                />
                              </label>
                            )}
                            {(design.featureImageDataUrl || design.logoDataUrl) && (
                              <div className="flex gap-1.5 pt-1">
                                {design.featureImageDataUrl && (
                                  <button
                                    type="button"
                                    disabled={removingBg}
                                    onClick={() => void runPhotoBgRemoval("feature")}
                                    className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[10px] text-[#f5f5f7] hover:text-white disabled:opacity-45 cursor-pointer"
                                  >
                                    <Scissors className="h-3 w-3" /> Cutout BG
                                  </button>
                                )}
                                {design.logoDataUrl && (
                                  <button
                                    type="button"
                                    disabled={removingBg}
                                    onClick={() => void runPhotoBgRemoval("logo")}
                                    className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[10px] text-[#f5f5f7] hover:text-white disabled:opacity-45 cursor-pointer"
                                  >
                                    <Scissors className="h-3 w-3" /> Logo BG
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="space-y-2 border-t border-white/[0.08] pt-3">
                            <div className="text-[10px] font-medium uppercase tracking-wider text-[#71717a]">Render Engine</div>
                            <div className="grid grid-cols-2 gap-1 rounded bg-[rgba(8,8,12,0.68)] p-0.5">
                              {(
                                [
                                  ["auto", "Studio"],
                                  ["v2", "V2 Engine"]
                                ] as const
                              ).map(([mode, label]) => (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => setRenderEngine(mode)}
                                  className={`h-7 rounded text-[10.5px] font-medium cursor-pointer ${renderEngine === mode ? "bg-white/[0.06] text-white" : "text-[#a1a1aa] hover:text-white"
                                    }`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {design.id.startsWith("custom-") && (
                        <button
                          type="button"
                          onClick={() => deleteSaved(design.id)}
                          className="inline-flex items-center gap-1.5 border-t border-white/[0.08] pt-3 text-[11px] text-[#ff453a] hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete Saved Template
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </aside>
            )}
          </div>
        </>
      )}
    </div>
  );
}
