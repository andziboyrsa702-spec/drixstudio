"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Copy,
  Download,
  FileDown,
  Maximize2,
  Minimize2,
  Plus,
  Presentation,
  Radio,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Trophy,
  Tv,
  Type,
  Undo2,
  X
} from "lucide-react";
import {
  BROADCAST_OVERLAY_CATEGORIES,
  BROADCAST_OVERLAYS_25,
  buildBroadcastOverlayStandaloneHtml,
  type BroadcastOverlayCategory,
  type BroadcastOverlayItem
} from "@/lib/broadcast-overlays-25";
import {
  buildChurchDesignStandaloneHtml,
  CHURCH_DESIGNS_10,
  type ChurchDesignItem
} from "@/lib/church-designs-10";
import {
  buildSportsEventStandaloneHtml,
  SPORTS_EVENTS_DESIGNS_15,
  SPORTS_EVENTS_SCOPED_CSS,
  type SportsEventDesignItem,
  type SportsEventVars
} from "@/lib/sports-events-designs-15";
import {
  buildPresentationDeckStandaloneHtml,
  PRESENTATION_DECKS_22,
  type PresentationDeck10,
  type PresentationDeckSlide
} from "@/lib/presentation-decks-220";
import { PRESENTATION_IDEAS_SCOPED_CSS, type PresentationIdeaItem } from "@/lib/presentation-ideas-22";
import { exportHtmlDeckToPptx } from "@/lib/presentation-pptx-export";
import { pushExactOverlayToLiveStudio, rasterizeExactHtmlToPngDataUrl } from "@/lib/send-to-live-studio";
import { DRIX_ALL_TEMPLATE_GOOGLE_FONTS_URL } from "@/lib/template-replacement-policy";

export type ExactCollectionKind = "broadcast" | "church" | "sports" | "presentations";

const SAVED_EDITS_KEY = "drix_exact_collections_edits_v2";

const EDITOR_FONTS = [
  "Inter",
  "DM Sans",
  "Montserrat",
  "Archivo",
  "Archivo Black",
  "Anton",
  "Bebas Neue",
  "Roboto Condensed",
  "Playfair Display",
  "Cormorant Garamond",
  "DM Serif Display",
  "Cardo",
  "Lora",
  "Bitter",
  "Fira Sans",
  "Poppins",
  "Bodoni Moda",
  "Orbitron",
  "Space Mono",
  "Outfit",
  "Shippori Mincho",
  "Monoton",
  "Righteous",
  "Italiana",
  "Caveat",
  "Syne"
] as const;

const BROADCAST_SCOPED_CSS = `
.drix-bo-stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;font-family:'Roboto Condensed','Arial Narrow',sans-serif}
.drix-bo-stage div{position:absolute;box-sizing:border-box;display:flex;align-items:center;white-space:pre}
.drix-bo-stage.animate div{animation:drixBoWipe .45s ease-out both}
.drix-bo-stage b{margin-left:16px;color:#d6ff3f}
@keyframes drixBoWipe{from{clip-path:inset(0 100% 0 0)}}
@media (prefers-reduced-motion:reduce){.drix-bo-stage.animate div{animation:none}}
`;

const CHURCH_SCOPED_CSS = `
.drix-ch-art{position:relative;overflow:hidden;font-family:'DM Sans',sans-serif;box-sizing:border-box}
.drix-ch-art *{box-sizing:border-box}
.drix-ch-art svg{position:absolute;left:0;top:0}
.drix-ch-art .t{position:absolute;line-height:1.05;white-space:nowrap}
`;

function scopeSvgFragmentIds(html: string, scopePrefix: string): string {
  const idMatches = [...html.matchAll(/\bid="([^"]+)"/g)];
  if (idMatches.length === 0) return html;
  let out = html;
  const seen = new Set<string>();
  for (const m of idMatches) {
    const oldId = m[1];
    if (seen.has(oldId) || oldId.startsWith("dS")) continue;
    seen.add(oldId);
    const nextId = `${scopePrefix}_${oldId}`;
    out = out.replaceAll(`id="${oldId}"`, `id="${nextId}"`);
    out = out.replaceAll(`url(#${oldId})`, `url(#${nextId})`);
    out = out.replaceAll(`href="#${oldId}"`, `href="#${nextId}"`);
  }
  return out;
}

function downloadFile(filename: string, contents: string, mime = "text/html;charset=utf-8") {
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function toHexColor(val: string | undefined | null, fallback = "#14141f"): string {
  if (!val) return fallback;
  const s = val.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  const rgb = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    return (
      "#" +
      [rgb[1], rgb[2], rgb[3]]
        .map(n => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0"))
        .join("")
    );
  }
  return fallback;
}

function useScaledBox(width: number, height: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.2);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setScale(Math.min(r.width / width, r.height / height));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);

  return { ref, scale };
}

function ensureFontsAndStyles() {
  if (typeof document === "undefined") return;
  const fontId = "drix-all-template-fonts";
  if (!document.getElementById(fontId)) {
    const link = document.createElement("link");
    link.id = fontId;
    link.rel = "stylesheet";
    link.href = DRIX_ALL_TEMPLATE_GOOGLE_FONTS_URL;
    document.head.appendChild(link);
  }
  const styleId = "drix-exact-collections-css";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `${BROADCAST_SCOPED_CSS}\n${CHURCH_SCOPED_CSS}\n${SPORTS_EVENTS_SCOPED_CSS}\n${PRESENTATION_IDEAS_SCOPED_CSS}`;
    document.head.appendChild(style);
  }
}

export function BroadcastOverlayPreview({
  item,
  stageHtmlOverride,
  backdrop = "field",
  animateKey = 0,
  className = ""
}: {
  item: BroadcastOverlayItem;
  stageHtmlOverride?: string;
  backdrop?: "alpha" | "field" | "dark";
  animateKey?: number;
  className?: string;
}) {
  const { ref, scale } = useScaledBox(item.width, item.height);
  useEffect(ensureFontsAndStyles, []);

  const bgStyle: React.CSSProperties =
    backdrop === "alpha"
      ? {
          backgroundImage:
            "linear-gradient(45deg, rgba(255,255,255,0.08) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.08) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.08) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.08) 75%)",
          backgroundSize: "16px 16px",
          backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
          backgroundColor: "#141418"
        }
      : backdrop === "dark"
      ? { background: "#0d0d11" }
      : { background: "linear-gradient(#5d6875 0 55%, #39533f 55%)" };

  return (
    <div ref={ref} className={`pointer-events-none select-none relative overflow-hidden ${className}`} style={{ aspectRatio: "16 / 9", ...bgStyle }}>
      <div
        key={animateKey}
        className={`drix-bo-stage${animateKey > 0 ? " animate" : ""}`}
        style={{ transform: `scale(${scale})` }}
        dangerouslySetInnerHTML={{ __html: stageHtmlOverride ?? item.stageHtml }}
      />
    </div>
  );
}

export function ChurchDesignPreview({
  item,
  backgroundOverride,
  innerHtmlOverride,
  className = ""
}: {
  item: ChurchDesignItem;
  backgroundOverride?: string;
  innerHtmlOverride?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const { ref, scale } = useScaledBox(item.width, item.height);
  useEffect(ensureFontsAndStyles, []);

  const scopedHtml = useMemo(
    () => scopeSvgFragmentIds(innerHtmlOverride ?? item.innerHtml, `ch_${uid}`),
    [innerHtmlOverride, item.innerHtml, uid]
  );

  return (
    <div
      ref={ref}
      className={`pointer-events-none select-none relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ aspectRatio: `${item.width} / ${item.height}` }}
    >
      <div
        className="drix-ch-art shrink-0"
        style={{
          width: item.width,
          height: item.height,
          background: backgroundOverride ?? item.background,
          transform: `scale(${scale})`,
          transformOrigin: "center center"
        }}
        dangerouslySetInnerHTML={{ __html: scopedHtml }}
      />
    </div>
  );
}

export function SportsEventPreview({
  item,
  varsOverride,
  innerHtmlOverride,
  className = ""
}: {
  item: SportsEventDesignItem;
  varsOverride?: SportsEventVars;
  innerHtmlOverride?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const { ref, scale } = useScaledBox(item.width, item.height);
  useEffect(ensureFontsAndStyles, []);

  const vars = varsOverride ?? item.vars;
  const scopedHtml = useMemo(
    () => scopeSvgFragmentIds(innerHtmlOverride ?? item.innerHtml, `se_${uid}`),
    [innerHtmlOverride, item.innerHtml, uid]
  );

  const cssVars = {
    width: item.width,
    height: item.height,
    transform: `scale(${scale})`,
    transformOrigin: "center center",
    "--bg": vars.bg,
    "--ink": vars.ink,
    "--ac": vars.ac,
    "--on": vars.on
  } as React.CSSProperties;

  return (
    <div
      ref={ref}
      className={`drix-se-root pointer-events-none select-none relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ aspectRatio: `${item.width} / ${item.height}` }}
    >
      <div
        id={item.domId}
        className="d shrink-0"
        style={cssVars}
        dangerouslySetInnerHTML={{ __html: scopedHtml }}
      />
    </div>
  );
}

export function PresentationIdeaPreview({
  item,
  slide = "cover",
  slideHtmlOverride,
  className = ""
}: {
  item: PresentationIdeaItem | PresentationDeck10;
  slide?: "cover" | "content";
  slideHtmlOverride?: string;
  className?: string;
}) {
  useEffect(ensureFontsAndStyles, []);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / 1280);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const html =
    slideHtmlOverride ??
    ("slides" in item
      ? slide === "cover"
        ? item.slides[0]?.html
        : item.slides[1]?.html
      : slide === "cover"
      ? item.coverSlideHtml
      : item.contentSlideHtml);
  return (
    <div
      ref={wrapRef}
      className={`drix-pi-slide pointer-events-none select-none relative overflow-hidden ${className}`}
      style={{ aspectRatio: "16 / 9" }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1280,
          height: 720,
          transform: `scale(${scale})`,
          transformOrigin: "0 0"
        }}
        dangerouslySetInnerHTML={{ __html: html || "" }}
      />
    </div>
  );
}

/** Stamps stable editor IDs on every selectable child node inside a live HTML artboard. */
function isSvgTag(tag: string): boolean {
  return ["rect", "circle", "ellipse", "path", "polygon", "polyline", "line", "text"].includes(tag);
}

function stampEditableIds(root: HTMLElement) {
  let idx = 1;
  const nodes = root.querySelectorAll("div, span, b, p, h1, h2, h3, h4, rect, circle, ellipse, path, polygon, polyline, line, text");
  nodes.forEach(el => {
    const tag = el.tagName.toLowerCase();
    // Skip root .s container itself for presentations
    if (el === root || el.classList.contains("s") || el.classList.contains("art")) return;
    if (!el.getAttribute("data-drix-eid")) {
      el.setAttribute("data-drix-eid", `e${idx++}`);
    }
    const htmlEl = el as HTMLElement;
    if (!isSvgTag(tag)) {
      htmlEl.style.cursor = "pointer";
    } else {
      el.setAttribute("style", `${el.getAttribute("style") ?? ""};cursor:pointer;pointer-events:all`.replace(/^;/, ""));
    }
  });
}

function stripEditorAttrs(root: HTMLElement): string {
  const clone = root.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("[data-drix-eid]").forEach(el => {
    el.removeAttribute("data-drix-eid");
    el.removeAttribute("contenteditable");
    const st = el.getAttribute("style");
    if (st) {
      const cleaned = st
        .replace(/cursor\s*:\s*[^;]+;?/gi, "")
        .replace(/outline\s*:\s*[^;]+;?/gi, "")
        .replace(/pointer-events\s*:\s*all;?/gi, "")
        .trim();
      if (cleaned) el.setAttribute("style", cleaned);
      else el.removeAttribute("style");
    }
  });
  return clone.innerHTML;
}

type SelectedElementSnapshot = {
  eid: string;
  tag: string;
  isSvg: boolean;
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  bgColor: string;
  transparentBg: boolean;
  textAlign: "left" | "center" | "right";
  textTransform: "none" | "uppercase";
  letterSpacing: string;
  lineHeight: string;
  borderRadius: number;
  borderColor: string;
  borderWidth: number;
  opacity: number;
  svgFill: string;
  svgStroke: string;
  svgStrokeWidth: number;
  rotateDeg: number;
};

type OverlayRect = { x: number; y: number; w: number; h: number };

type SavedEditsBundle = {
  broadcast: Record<string, string>;
  church: Record<string, { bg: string; html: string }>;
  sports: Record<string, { vars: SportsEventVars; html: string }>;
  decks: Record<string, PresentationDeckSlide[]>;
};

const EMPTY_SAVED: SavedEditsBundle = { broadcast: {}, church: {}, sports: {}, decks: {} };

export function ExactTemplateCollectionsStudio({
  initialCollection = "presentations",
  initialItemId
}: {
  initialCollection?: ExactCollectionKind;
  initialItemId?: string;
}) {
  const router = useRouter();
  useEffect(ensureFontsAndStyles, []);

  const [collection, setCollection] = useState<ExactCollectionKind>(initialCollection);
  const [query, setQuery] = useState("");
  const [broadcastCat, setBroadcastCat] = useState<"All" | BroadcastOverlayCategory>("All");
  const [sportsCat, setSportsCat] = useState<"All" | "Football" | "Events & Sports">("All");
  const [backdrop, setBackdrop] = useState<"alpha" | "field" | "dark">("alpha");
  const [saveFeedback, setSaveFeedback] = useState<"idle" | "saved" | "error">("idle");
  const [showNewPosterModal, setShowNewPosterModal] = useState(false);
  const [newPosterName, setNewPosterName] = useState("New Custom Poster");
  const [newPosterFormat, setNewPosterFormat] = useState("1240x1754");
  const [newPosterStyle, setNewPosterStyle] = useState<"blank" | "swiss" | "sports" | "church" | "broadcast">("swiss");
  const [newPosterBg, setNewPosterBg] = useState("#14141f");
  const [newPosterAccent, setNewPosterAccent] = useState("#ffd84d");
  const [customPosters, setCustomPosters] = useState<ChurchDesignItem[]>([]);
  const [animateKey, setAnimateKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [sendingLive, setSendingLive] = useState(false);
  const [presentMode, setPresentMode] = useState(false);
  const [status, setStatus] = useState("Click any element on the canvas to select, drag, resize or edit. Double-click text to type directly.");

  const [selectedBroadcastId, setSelectedBroadcastId] = useState<string>(() =>
    initialCollection === "broadcast" && initialItemId && BROADCAST_OVERLAYS_25.some(x => x.id === initialItemId)
      ? initialItemId
      : BROADCAST_OVERLAYS_25[0].id
  );
  const [selectedChurchId, setSelectedChurchId] = useState<string>(() =>
    initialCollection === "church" && initialItemId && CHURCH_DESIGNS_10.some(x => x.id === initialItemId)
      ? initialItemId
      : CHURCH_DESIGNS_10[0].id
  );
  const [selectedSportsId, setSelectedSportsId] = useState<string>(() =>
    initialCollection === "sports" && initialItemId && SPORTS_EVENTS_DESIGNS_15.some(x => x.id === initialItemId)
      ? initialItemId
      : SPORTS_EVENTS_DESIGNS_15[0].id
  );
  const [selectedDeckId, setSelectedDeckId] = useState<string>(() =>
    initialCollection === "presentations" && initialItemId && PRESENTATION_DECKS_22.some(x => x.id === initialItemId)
      ? initialItemId
      : PRESENTATION_DECKS_22[0].id
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // Persisted edits + undo/redo stacks
  const [savedBundle, setSavedBundle] = useState<SavedEditsBundle>(EMPTY_SAVED);
  const [past, setPast] = useState<Array<{ key: string; html: string }>>([]);
  const [future, setFuture] = useState<Array<{ key: string; html: string }>>([]);

  // Live canvas DOM editing state
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const artRootRef = useRef<HTMLDivElement>(null);
  const [selectedEid, setSelectedEid] = useState<string | null>(null);
  const [selectedSnap, setSelectedSnap] = useState<SelectedElementSnapshot | null>(null);
  const [overlayRect, setOverlayRect] = useState<OverlayRect | null>(null);
  const [editingInline, setEditingInline] = useState(false);

  // Hydrate saved edits from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_EDITS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedEditsBundle>;
        setSavedBundle({
          broadcast: parsed.broadcast ?? {},
          church: parsed.church ?? {},
          sports: parsed.sports ?? {},
          decks: parsed.decks ?? {}
        });
      }
      const rawCustom = localStorage.getItem("drix_custom_exact_posters_v1");
      if (rawCustom) {
        const parsedCustom = JSON.parse(rawCustom) as ChurchDesignItem[];
        if (Array.isArray(parsedCustom)) setCustomPosters(parsedCustom);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    setCollection(initialCollection);
    if (!initialItemId) return;
    if (initialCollection === "broadcast" && BROADCAST_OVERLAYS_25.some(x => x.id === initialItemId)) {
      setSelectedBroadcastId(initialItemId);
    } else if (initialCollection === "church" && CHURCH_DESIGNS_10.some(x => x.id === initialItemId)) {
      setSelectedChurchId(initialItemId);
    } else if (initialCollection === "sports" && SPORTS_EVENTS_DESIGNS_15.some(x => x.id === initialItemId)) {
      setSelectedSportsId(initialItemId);
    } else if (initialCollection === "presentations" && PRESENTATION_DECKS_22.some(x => x.id === initialItemId)) {
      setSelectedDeckId(initialItemId);
      setActiveSlideIdx(0);
    }
    setSelectedEid(null);
    setSelectedSnap(null);
    setOverlayRect(null);
  }, [initialCollection, initialItemId]);

  const activeBroadcast = useMemo(
    () => BROADCAST_OVERLAYS_25.find(x => x.id === selectedBroadcastId) ?? BROADCAST_OVERLAYS_25[0],
    [selectedBroadcastId]
  );
  const allChurchAndCustom = useMemo(() => [...customPosters, ...CHURCH_DESIGNS_10], [customPosters]);
  const activeChurch = useMemo(
    () => allChurchAndCustom.find(x => x.id === selectedChurchId) ?? allChurchAndCustom[0],
    [allChurchAndCustom, selectedChurchId]
  );
  const activeSports = useMemo(
    () => SPORTS_EVENTS_DESIGNS_15.find(x => x.id === selectedSportsId) ?? SPORTS_EVENTS_DESIGNS_15[0],
    [selectedSportsId]
  );
  const activeDeck = useMemo(
    () => PRESENTATION_DECKS_22.find(x => x.id === selectedDeckId) ?? PRESENTATION_DECKS_22[0],
    [selectedDeckId]
  );

  const activeDeckSlides = useMemo(
    () => savedBundle.decks[activeDeck.id] ?? activeDeck.slides,
    [savedBundle.decks, activeDeck]
  );
  const safeSlideIdx = Math.min(Math.max(0, activeSlideIdx), Math.max(0, activeDeckSlides.length - 1));
  const activeSlide = activeDeckSlides[safeSlideIdx] ?? activeDeck.slides[0];

  const artWidth =
    collection === "broadcast"
      ? 1920
      : collection === "church"
      ? activeChurch.width
      : collection === "sports"
      ? activeSports.width
      : 1280;
  const artHeight =
    collection === "broadcast"
      ? 1080
      : collection === "church"
      ? activeChurch.height
      : collection === "sports"
      ? activeSports.height
      : 720;

  const { ref: canvasFitRef, scale: canvasScale } = useScaledBox(artWidth, artHeight);

  const currentChurchBg = savedBundle.church[activeChurch.id]?.bg ?? activeChurch.background;
  const currentSportsVars = savedBundle.sports[activeSports.id]?.vars ?? activeSports.vars;

  const activeHtml = useMemo(() => {
    if (collection === "broadcast") return savedBundle.broadcast[activeBroadcast.id] ?? activeBroadcast.stageHtml;
    if (collection === "church") return savedBundle.church[activeChurch.id]?.html ?? activeChurch.innerHtml;
    if (collection === "sports") return savedBundle.sports[activeSports.id]?.html ?? activeSports.innerHtml;
    return activeSlide.html;
  }, [collection, savedBundle, activeBroadcast, activeChurch, activeSports, activeSlide]);

  const activeEditKey = `${collection}:${
    collection === "broadcast"
      ? activeBroadcast.id
      : collection === "church"
      ? activeChurch.id
      : collection === "sports"
      ? activeSports.id
      : `${activeDeck.id}:${safeSlideIdx}`
  }`;

  const saveItemToStorage = useCallback((kind: ExactCollectionKind, id: string, value: unknown): boolean => {
    try {
      const itemKey = `drix_exact_v3:${kind}:${id}`;
      localStorage.setItem(itemKey, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }, []);

  const persistBundle = useCallback((next: SavedEditsBundle) => {
    setSavedBundle(next);
    try {
      // Write per-item keys so one large poster/deck never wipes or overflows the whole library
      let ok = true;
      for (const [id, html] of Object.entries(next.broadcast)) {
        if (!saveItemToStorage("broadcast", id, html)) ok = false;
      }
      for (const [id, val] of Object.entries(next.church)) {
        if (!saveItemToStorage("church", id, val)) ok = false;
      }
      for (const [id, val] of Object.entries(next.sports)) {
        if (!saveItemToStorage("sports", id, val)) ok = false;
      }
      for (const [id, slides] of Object.entries(next.decks)) {
        if (!saveItemToStorage("presentations", id, slides)) ok = false;
      }
      // Best-effort legacy index mirror
      try {
        localStorage.setItem(SAVED_EDITS_KEY, JSON.stringify(next));
      } catch {
        // per-item keys already persisted safely
      }
      return ok;
    } catch {
      return false;
    }
  }, [saveItemToStorage]);

  // Hydrate per-item v3 saves cleanly on mount (merges over v2 bundle if present)
  useEffect(() => {
    try {
      const loaded: SavedEditsBundle = { broadcast: {}, church: {}, sports: {}, decks: {} };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("drix_exact_v3:")) continue;
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const rest = k.slice("drix_exact_v3:".length);
        const sep = rest.indexOf(":");
        if (sep < 0) continue;
        const kind = rest.slice(0, sep) as ExactCollectionKind;
        const id = rest.slice(sep + 1);
        const parsed = JSON.parse(raw);
        if (kind === "broadcast" && typeof parsed === "string") loaded.broadcast[id] = parsed;
        else if (kind === "church" && parsed) loaded.church[id] = parsed;
        else if (kind === "sports" && parsed) loaded.sports[id] = parsed;
        else if (kind === "presentations" && Array.isArray(parsed)) loaded.decks[id] = parsed;
      }
      if (
        Object.keys(loaded.broadcast).length ||
        Object.keys(loaded.church).length ||
        Object.keys(loaded.sports).length ||
        Object.keys(loaded.decks).length
      ) {
        setSavedBundle(prev => ({
          broadcast: { ...prev.broadcast, ...loaded.broadcast },
          church: { ...prev.church, ...loaded.church },
          sports: { ...prev.sports, ...loaded.sports },
          decks: { ...prev.decks, ...loaded.decks }
        }));
      }
    } catch {
      // ignore hydration errors
    }
  }, []);

  const commitActiveHtml = useCallback(
    (nextHtml: string, pushHistory = true) => {
      if (pushHistory) {
        setPast(p => [...p.slice(-30), { key: activeEditKey, html: activeHtml }]);
        setFuture([]);
      }
      setSavedBundle(prev => {
        const next: SavedEditsBundle = {
          broadcast: prev.broadcast,
          church: prev.church,
          sports: prev.sports,
          decks: prev.decks
        };
        if (collection === "broadcast") {
          next.broadcast = { ...prev.broadcast, [activeBroadcast.id]: nextHtml };
          saveItemToStorage("broadcast", activeBroadcast.id, nextHtml);
        } else if (collection === "church") {
          const cur = prev.church[activeChurch.id] ?? { bg: activeChurch.background, html: activeChurch.innerHtml };
          const updated = { ...cur, html: nextHtml };
          next.church = { ...prev.church, [activeChurch.id]: updated };
          saveItemToStorage("church", activeChurch.id, updated);
        } else if (collection === "sports") {
          const cur = prev.sports[activeSports.id] ?? { vars: activeSports.vars, html: activeSports.innerHtml };
          const updated = { ...cur, html: nextHtml };
          next.sports = { ...prev.sports, [activeSports.id]: updated };
          saveItemToStorage("sports", activeSports.id, updated);
        } else {
          const curSlides = [...(prev.decks[activeDeck.id] ?? activeDeck.slides)];
          curSlides[safeSlideIdx] = { ...curSlides[safeSlideIdx], html: nextHtml };
          next.decks = { ...prev.decks, [activeDeck.id]: curSlides };
          saveItemToStorage("presentations", activeDeck.id, curSlides);
        }
        return next;
      });
    },
    [activeEditKey, activeHtml, collection, activeBroadcast, activeChurch, activeSports, activeDeck, safeSlideIdx, saveItemToStorage]
  );

  // Locate actual editable root inside our mounted canvas (for presentations it's .s!)
  const getEditableRoot = useCallback((): HTMLElement | null => {
    const outer = artRootRef.current;
    if (!outer) return null;
    if (collection === "presentations") {
      return (outer.querySelector(".s") as HTMLElement | null) ?? outer;
    }
    return outer;
  }, [collection]);

  // Synchronize live innerHTML cleanly into artRootRef whenever active item/slide/history changes
  const skipNextHydrateRef = useRef(false);
  useEffect(() => {
    const outer = artRootRef.current;
    if (!outer) return;
    if (skipNextHydrateRef.current) {
      skipNextHydrateRef.current = false;
      return;
    }
    outer.innerHTML = activeHtml;
    const root = getEditableRoot();
    if (root) {
      stampEditableIds(root);
      if (collection === "presentations") {
        // Ensure outer container doesn't block .s resizing
        root.style.width = "100%";
        root.style.height = "100%";
      }
    }
  }, [activeEditKey, activeHtml, collection, getEditableRoot]);

  const measureElementOverlay = useCallback(
    (eid: string | null) => {
      if (!eid || !stageWrapRef.current || !artRootRef.current) {
        setOverlayRect(null);
        return;
      }
      const el = artRootRef.current.querySelector(`[data-drix-eid="${eid}"]`);
      if (!el) {
        setOverlayRect(null);
        return;
      }
      const wrapR = stageWrapRef.current.getBoundingClientRect();
      const elR = el.getBoundingClientRect();
      setOverlayRect({
        x: elR.left - wrapR.left,
        y: elR.top - wrapR.top,
        w: elR.width,
        h: elR.height
      });
    },
    []
  );

  const readSnapshot = useCallback((el: Element): SelectedElementSnapshot => {
    const tag = el.tagName.toLowerCase();
    const isSvg = isSvgTag(tag);
    const cs = getComputedStyle(el);
    const htmlEl = el as HTMLElement;
    const tf = el.getAttribute("style")?.match(/rotate\((-?[\d.]+)deg\)/i);
    const bg = cs.backgroundColor;
    const transparentBg = !bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)" || /,\s*0\)$/.test(bg);
    const ff = (cs.fontFamily || "Inter").split(",")[0].replace(/['"]/g, "").trim();
    const rawAlign = cs.textAlign;
    return {
      eid: el.getAttribute("data-drix-eid") || "",
      tag,
      isSvg,
      text: isSvg ? el.textContent || "" : (htmlEl.innerText || "").replace(/\r/g, ""),
      fontFamily: ff,
      fontSize: Math.round(parseFloat(cs.fontSize || "24")) || 24,
      fontWeight: Number(cs.fontWeight) || 400,
      color: toHexColor(cs.color, "#ffffff"),
      bgColor: toHexColor(bg, "#14141f"),
      transparentBg,
      textAlign: rawAlign === "center" ? "center" : rawAlign === "right" ? "right" : "left",
      textTransform: cs.textTransform === "uppercase" ? "uppercase" : "none",
      letterSpacing: cs.letterSpacing === "normal" ? "" : cs.letterSpacing,
      lineHeight: cs.lineHeight === "normal" ? "" : cs.lineHeight,
      borderRadius: Math.round(parseFloat(cs.borderTopLeftRadius || "0")) || 0,
      borderColor: toHexColor(cs.borderTopColor, "#ffffff"),
      borderWidth: Math.round(parseFloat(cs.borderTopWidth || "0")) || 0,
      opacity: Math.round((parseFloat(cs.opacity || "1") || 1) * 100),
      svgFill: toHexColor(el.getAttribute("fill") || cs.fill, "#ffd84d"),
      svgStroke: toHexColor(el.getAttribute("stroke") || cs.stroke, "#14141f"),
      svgStrokeWidth: parseFloat(el.getAttribute("stroke-width") || "0") || 0,
      rotateDeg: tf ? Number(tf[1]) || 0 : 0
    };
  }, []);

  const syncDomToState = useCallback(
    (pushHistory = true) => {
      const outer = artRootRef.current;
      if (!outer) return;
      skipNextHydrateRef.current = true;
      const cleaned = stripEditorAttrs(outer);
      commitActiveHtml(cleaned, pushHistory);
    },
    [commitActiveHtml]
  );

  // Refresh selection overlay on window resize / scale change
  useEffect(() => {
    measureElementOverlay(selectedEid);
  }, [selectedEid, canvasScale, measureElementOverlay]);

  const selectElement = useCallback(
    (el: Element | null) => {
      if (!el) {
        setSelectedEid(null);
        setSelectedSnap(null);
        setOverlayRect(null);
        setEditingInline(false);
        return;
      }
      const eid = el.getAttribute("data-drix-eid");
      if (!eid) return;
      setSelectedEid(eid);
      setSelectedSnap(readSnapshot(el));
      measureElementOverlay(eid);
    },
    [measureElementOverlay, readSnapshot]
  );

  const applyElementMutation = useCallback(
    (fn: (el: Element) => void, pushHistory = true) => {
      if (!selectedEid || !artRootRef.current) return;
      const el = artRootRef.current.querySelector(`[data-drix-eid="${selectedEid}"]`);
      if (!el) return;
      fn(el);
      setSelectedSnap(readSnapshot(el));
      measureElementOverlay(selectedEid);
      syncDomToState(pushHistory);
    },
    [selectedEid, readSnapshot, measureElementOverlay, syncDomToState]
  );

  // Pointer drag-to-move ANY element (HTML or SVG!) directly on the canvas
  function handleCanvasPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (editingInline) return;
    const target = e.target as Element | null;
    if (!target) return;
    const picked = target.closest("[data-drix-eid]");
    if (!picked || !artRootRef.current?.contains(picked)) {
      selectElement(null);
      return;
    }
    e.stopPropagation();
    selectElement(picked);

    const eid = picked.getAttribute("data-drix-eid")!;
    const tag = picked.tagName.toLowerCase();
    const isSvg = isSvgTag(tag);
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const effScale = collection === "presentations" ? (artRootRef.current.getBoundingClientRect().width / 1280) : Math.max(0.05, canvasScale);
    const htmlEl = picked as HTMLElement;
    const parentEl = htmlEl.offsetParent as HTMLElement | null;
    const cs = !isSvg ? getComputedStyle(htmlEl) : null;
    const isPercentLeft = !isSvg && htmlEl.style.left.endsWith("%");
    const isPercentTop = !isSvg && htmlEl.style.top.endsWith("%");
    const initLeftPx = !isSvg ? parseFloat(cs?.left || "0") || 0 : 0;
    const initTopPx = !isSvg ? parseFloat(cs?.top || "0") || 0 : 0;
    const parentW = parentEl?.clientWidth || artWidth;
    const parentH = parentEl?.clientHeight || artHeight;

    const prevTf = isSvg ? picked.getAttribute("transform") || "" : htmlEl.style.transform || "";
    const prevSvgTrans = prevTf.match(/translate\(\s*(-?[\d.]+)[,\s]+(-?[\d.]+)\s*\)/);
    const initSvgX = prevSvgTrans ? Number(prevSvgTrans[1]) : 0;
    const initSvgY = prevSvgTrans ? Number(prevSvgTrans[2]) : 0;
    const prevHtmlTrans = prevTf.match(/translate\(\s*(-?[\d.]+)px[,\s]+(-?[\d.]+)px\s*\)/);
    const initTx = prevHtmlTrans ? Number(prevHtmlTrans[1]) : 0;
    const initTy = prevHtmlTrans ? Number(prevHtmlTrans[2]) : 0;
    const isAbsolute = !isSvg && cs?.position === "absolute";

    const onMove = (ev: PointerEvent) => {
      const dxScreen = ev.clientX - startX;
      const dyScreen = ev.clientY - startY;
      if (Math.hypot(dxScreen, dyScreen) < 3 && !moved) return;
      moved = true;
      const dx = dxScreen / effScale;
      const dy = dyScreen / effScale;

      if (isSvg) {
        const rest = prevTf.replace(/translate\([^)]*\)/g, "").trim();
        picked.setAttribute(
          "transform",
          `translate(${(initSvgX + dx).toFixed(1)} ${(initSvgY + dy).toFixed(1)})${rest ? " " + rest : ""}`
        );
      } else if (isAbsolute && parentEl) {
        if (isPercentLeft) {
          htmlEl.style.left = `${(((initLeftPx + dx) / parentW) * 100).toFixed(2)}%`;
        } else {
          htmlEl.style.left = `${Math.round(initLeftPx + dx)}px`;
        }
        if (isPercentTop) {
          htmlEl.style.top = `${(((initTopPx + dy) / parentH) * 100).toFixed(2)}%`;
        } else {
          htmlEl.style.top = `${Math.round(initTopPx + dy)}px`;
        }
      } else {
        const rest = prevTf.replace(/translate\([^)]*\)/g, "").trim();
        htmlEl.style.transform = `translate(${Math.round(initTx + dx)}px, ${Math.round(initTy + dy)}px)${rest ? " " + rest : ""}`;
      }
      measureElementOverlay(eid);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (moved) {
        setSelectedSnap(readSnapshot(picked));
        syncDomToState(true);
        setStatus("Moved element — press Ctrl+Z to undo.");
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  // Corner resize handle drag for HTML elements
  function handleResizeStart(e: React.PointerEvent) {
    e.stopPropagation();
    if (!selectedEid || !artRootRef.current) return;
    const el = artRootRef.current.querySelector(`[data-drix-eid="${selectedEid}"]`) as HTMLElement | null;
    if (!el || isSvgTag(el.tagName.toLowerCase())) return;
    const effScale = collection === "presentations" ? (artRootRef.current.getBoundingClientRect().width / 1280) : Math.max(0.05, canvasScale);
    const parentW = (el.offsetParent as HTMLElement | null)?.clientWidth || artWidth;
    const parentH = (el.offsetParent as HTMLElement | null)?.clientHeight || artHeight;
    const isPctW = el.style.width.endsWith("%");
    const isPctH = el.style.height.endsWith("%");
    const startRect = el.getBoundingClientRect();
    const startW = startRect.width / effScale;
    const startH = startRect.height / effScale;
    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (ev: PointerEvent) => {
      const nw = Math.max(20, startW + (ev.clientX - startX) / effScale);
      const nh = Math.max(16, startH + (ev.clientY - startY) / effScale);
      el.style.width = isPctW ? `${((nw / parentW) * 100).toFixed(2)}%` : `${Math.round(nw)}px`;
      el.style.height = isPctH ? `${((nh / parentH) * 100).toFixed(2)}%` : `${Math.round(nh)}px`;
      measureElementOverlay(selectedEid);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setSelectedSnap(readSnapshot(el));
      syncDomToState(true);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  // Double-click ANY text directly on the canvas to edit inline
  function handleCanvasDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
    const target = e.target as Element | null;
    const picked = target?.closest("[data-drix-eid]") as HTMLElement | null;
    if (!picked || isSvgTag(picked.tagName.toLowerCase())) return;
    if (picked.querySelector("div")) return;
    e.stopPropagation();
    selectElement(picked);
    setEditingInline(true);
    picked.contentEditable = "true";
    picked.focus();
    const finish = () => {
      picked.contentEditable = "false";
      setEditingInline(false);
      setSelectedSnap(readSnapshot(picked));
      measureElementOverlay(picked.getAttribute("data-drix-eid"));
      syncDomToState(true);
      picked.removeEventListener("blur", finish);
    };
    picked.addEventListener("blur", finish);
  }

  // Add new editable elements directly onto ANY design or slide
  function handleAddElement(kind: "text" | "box" | "circle") {
    const root = getEditableRoot();
    if (!root) return;
    const newEl = document.createElement("div");
    const eid = `e_new_${Date.now().toString(36)}`;
    newEl.setAttribute("data-drix-eid", eid);

    if (collection === "presentations") {
      if (kind === "text") {
        newEl.style.cssText = "left:20%;top:40%;width:48%;font:3.2cqw/1.15 'Inter',sans-serif;font-weight:700;color:#ffffff;cursor:pointer;";
        newEl.textContent = "Double-click to edit text";
      } else if (kind === "box") {
        newEl.style.cssText = "left:35%;top:35%;width:24%;height:22%;background:#d11a2a;border-radius:1cqw;cursor:pointer;";
      } else {
        newEl.style.cssText = "left:42%;top:34%;width:16%;height:28%;background:#ffd84d;border-radius:50%;cursor:pointer;";
      }
    } else {
      const cx = Math.round(artWidth * 0.28);
      const cy = Math.round(artHeight * 0.36);
      if (kind === "text") {
        newEl.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${Math.round(artWidth * 0.45)}px;font-family:'Montserrat',sans-serif;font-size:${Math.round(artWidth * 0.042)}px;font-weight:800;color:#ffffff;line-height:1.1;cursor:pointer;`;
        newEl.textContent = "New editable text";
      } else if (kind === "box") {
        newEl.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${Math.round(artWidth * 0.28)}px;height:${Math.round(artHeight * 0.16)}px;background:#d11a2a;border-radius:18px;cursor:pointer;`;
      } else {
        const d = Math.round(Math.min(artWidth, artHeight) * 0.22);
        newEl.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${d}px;height:${d}px;background:#ffd84d;border-radius:999px;cursor:pointer;`;
      }
    }
    root.appendChild(newEl);
    syncDomToState(true);
    setTimeout(() => selectElement(newEl), 20);
    setStatus(`Added ${kind} — drag, resize, or customize in the inspector.`);
  }

  function handleDuplicateSelected() {
    if (!selectedEid || !artRootRef.current) return;
    const el = artRootRef.current.querySelector(`[data-drix-eid="${selectedEid}"]`);
    if (!el || !el.parentElement) return;
    const clone = el.cloneNode(true) as Element;
    const newEid = `e_dup_${Date.now().toString(36)}`;
    clone.setAttribute("data-drix-eid", newEid);
    if (isSvgTag(clone.tagName.toLowerCase())) {
      clone.setAttribute("transform", `${clone.getAttribute("transform") ?? ""} translate(24 24)`.trim());
    } else {
      const h = clone as HTMLElement;
      h.style.transform = `${h.style.transform ?? ""} translate(28px, 28px)`.trim();
    }
    el.parentElement.appendChild(clone);
    syncDomToState(true);
    setTimeout(() => selectElement(clone), 20);
    setStatus("Duplicated element.");
  }

  function handleDeleteSelected() {
    if (!selectedEid || !artRootRef.current) return;
    const el = artRootRef.current.querySelector(`[data-drix-eid="${selectedEid}"]`);
    if (!el) return;
    el.remove();
    selectElement(null);
    syncDomToState(true);
    setStatus("Deleted element (Ctrl+Z to undo).");
  }

  function handleZOrder(dir: "front" | "back") {
    if (!selectedEid || !artRootRef.current) return;
    const el = artRootRef.current.querySelector(`[data-drix-eid="${selectedEid}"]`);
    if (!el || !el.parentElement) return;
    if (dir === "front") el.parentElement.appendChild(el);
    else el.parentElement.prepend(el);
    syncDomToState(true);
    measureElementOverlay(selectedEid);
  }

  const handleUndo = useCallback(() => {
    const last = [...past].reverse().find(h => h.key === activeEditKey);
    if (!last) return;
    setPast(p => {
      const idx = p.map(x => x.key).lastIndexOf(activeEditKey);
      return idx >= 0 ? p.slice(0, idx) : p;
    });
    setFuture(f => [...f, { key: activeEditKey, html: activeHtml }]);
    commitActiveHtml(last.html, false);
    selectElement(null);
    setStatus("Undid last change.");
  }, [past, activeEditKey, activeHtml, commitActiveHtml, selectElement]);

  const handleRedo = useCallback(() => {
    const next = [...future].reverse().find(h => h.key === activeEditKey);
    if (!next) return;
    setFuture(f => {
      const idx = f.map(x => x.key).lastIndexOf(activeEditKey);
      return idx >= 0 ? f.slice(0, idx) : f;
    });
    setPast(p => [...p, { key: activeEditKey, html: activeHtml }]);
    commitActiveHtml(next.html, false);
    selectElement(null);
    setStatus("Redid change.");
  }, [future, activeEditKey, activeHtml, commitActiveHtml, selectElement]);

  // Keyboard shortcuts (Ctrl+Z / Ctrl+Shift+Z / Delete / Escape / Slideshow arrows)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (presentMode) {
        if (e.key === "Escape") setPresentMode(false);
        if (e.key === "ArrowRight" || e.key === " ") {
          setActiveSlideIdx(i => Math.min(activeDeckSlides.length - 1, i + 1));
        }
        if (e.key === "ArrowLeft") {
          setActiveSlideIdx(i => Math.max(0, i - 1));
        }
        return;
      }
      const inInput = ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault();
        handleRedo();
      } else if (!inInput && !editingInline && (e.key === "Delete" || e.key === "Backspace") && selectedEid) {
        e.preventDefault();
        handleDeleteSelected();
      } else if (e.key === "Escape" && selectedEid && !editingInline) {
        selectElement(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Slide Deck management
  function handleSlideAction(action: "add" | "duplicate" | "delete" | "left" | "right") {
    const slides = [...activeDeckSlides];
    if (action === "add") {
      const templateSlide = slides[Math.min(2, slides.length - 1)] ?? slides[0];
      const next: PresentationDeckSlide = {
        id: `${activeDeck.id}-custom-${Date.now()}`,
        layoutLabel: `Slide ${slides.length + 1}`,
        title: "New Editable Slide",
        html: templateSlide.html
      };
      slides.splice(safeSlideIdx + 1, 0, next);
      setActiveSlideIdx(safeSlideIdx + 1);
    } else if (action === "duplicate") {
      const copy: PresentationDeckSlide = {
        ...activeSlide,
        id: `${activeDeck.id}-dup-${Date.now()}`,
        layoutLabel: `${activeSlide.layoutLabel} Copy`
      };
      slides.splice(safeSlideIdx + 1, 0, copy);
      setActiveSlideIdx(safeSlideIdx + 1);
    } else if (action === "delete" && slides.length > 1) {
      slides.splice(safeSlideIdx, 1);
      setActiveSlideIdx(Math.max(0, safeSlideIdx - 1));
    } else if (action === "left" && safeSlideIdx > 0) {
      [slides[safeSlideIdx - 1], slides[safeSlideIdx]] = [slides[safeSlideIdx], slides[safeSlideIdx - 1]];
      setActiveSlideIdx(safeSlideIdx - 1);
    } else if (action === "right" && safeSlideIdx < slides.length - 1) {
      [slides[safeSlideIdx + 1], slides[safeSlideIdx]] = [slides[safeSlideIdx], slides[safeSlideIdx + 1]];
      setActiveSlideIdx(safeSlideIdx + 1);
    }
    persistBundle({ ...savedBundle, decks: { ...savedBundle.decks, [activeDeck.id]: slides } });
    selectElement(null);
    setStatus(`Updated deck (${slides.length} slides).`);
  }

  function handleResetActive() {
    const next: SavedEditsBundle = {
      broadcast: { ...savedBundle.broadcast },
      church: { ...savedBundle.church },
      sports: { ...savedBundle.sports },
      decks: { ...savedBundle.decks }
    };
    if (collection === "broadcast") delete next.broadcast[activeBroadcast.id];
    else if (collection === "church") delete next.church[activeChurch.id];
    else if (collection === "sports") delete next.sports[activeSports.id];
    else delete next.decks[activeDeck.id];
    persistBundle(next);
    selectElement(null);
    setStatus("Restored original verbatim template.");
  }

  function getExportHtml(solo = false): string {
    if (collection === "broadcast") {
      return buildBroadcastOverlayStandaloneHtml(activeBroadcast, activeHtml, { solo });
    }
    if (collection === "church") {
      return buildChurchDesignStandaloneHtml(activeChurch, { background: currentChurchBg, innerHtml: activeHtml });
    }
    if (collection === "sports") {
      return buildSportsEventStandaloneHtml(activeSports, { vars: currentSportsVars, innerHtml: activeHtml });
    }
    return buildPresentationDeckStandaloneHtml(activeDeck, activeDeckSlides);
  }

  function handleExportHtml(solo = false) {
    const slug =
      collection === "broadcast"
        ? activeBroadcast.id
        : collection === "church"
        ? activeChurch.id
        : collection === "sports"
        ? activeSports.id
        : `${activeDeck.id}-10-slides`;
    downloadFile(`${slug}${solo ? "-solo" : ""}.html`, getExportHtml(solo));
    setStatus(`Exported ${slug}${solo ? "-solo" : ""}.html`);
  }

  async function handleExportPptx() {
    if (exportingPptx) return;
    setExportingPptx(true);
    setStatus("Building PowerPoint (.pptx) with embedded studio fonts…");
    try {
      const { filename, embeddedFonts } = await exportHtmlDeckToPptx(activeDeck, activeDeckSlides);
      if (embeddedFonts.length > 0) {
        setStatus(`Exported ${filename} (${activeDeckSlides.length} slides · embedded ${embeddedFonts.join(", ")}).`);
      } else {
        setStatus(`Exported ${filename} (${activeDeckSlides.length} slides).`);
      }
    } catch {
      setStatus("Could not generate .pptx file.");
    } finally {
      setExportingPptx(false);
    }
  }

  async function handleCopyHtml() {
    try {
      await navigator.clipboard.writeText(getExportHtml(false));
      setCopied(true);
      setStatus("Copied exact HTML to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatus("Clipboard copy blocked by browser.");
    }
  }

  async function handlePushOverlayToLive() {
    if (sendingLive) return;
    setSendingLive(true);
    setStatus("Preparing overlay and opening Live Studio…");
    try {
      const name =
        collection === "broadcast"
          ? activeBroadcast.fullLabel
          : collection === "church"
          ? `${activeChurch.code} · ${activeChurch.name}`
          : collection === "sports"
          ? `${activeSports.code} · ${activeSports.name}`
          : `${activeDeck.name} · Slide ${safeSlideIdx + 1}`;
      const id =
        collection === "broadcast"
          ? activeBroadcast.id
          : collection === "church"
          ? activeChurch.id
          : collection === "sports"
          ? activeSports.id
          : `${activeDeck.id}-s${safeSlideIdx + 1}`;
      const extraCss =
        collection === "broadcast"
          ? ".drix-bo-stage div{position:absolute;box-sizing:border-box;display:flex;align-items:center;white-space:pre;font-family:'Roboto Condensed','Arial Narrow',sans-serif}.drix-bo-stage b{margin-left:16px;color:#d6ff3f}"
          : collection === "church"
          ? ".drix-ch-art{font-family:'DM Sans',sans-serif}.drix-ch-art svg{position:absolute;left:0;top:0}.drix-ch-art .t{position:absolute;line-height:1.05;white-space:nowrap}"
          : collection === "sports"
          ? SPORTS_EVENTS_SCOPED_CSS.replaceAll(".drix-se-root ", "")
          : ".s{position:relative;width:1280px;height:720px;overflow:hidden;container-type:inline-size}.s>div{position:absolute;box-sizing:border-box}.s>svg{position:absolute;pointer-events:none}";
      const isTransparent = collection === "broadcast" || (collection === "church" && currentChurchBg === "transparent");
      const bg = isTransparent
        ? "transparent"
        : collection === "church"
        ? currentChurchBg
        : collection === "sports"
        ? currentSportsVars.bg
        : activeDeck.bg;

      const dataUrl = await rasterizeExactHtmlToPngDataUrl({
        innerHtml: activeHtml,
        width: artWidth,
        height: artHeight,
        background: bg,
        extraCss,
        transparent: isTransparent,
        containerClass: collection === "broadcast" ? "drix-bo-stage" : collection === "church" ? "drix-ch-art" : collection === "sports" ? "d" : "",
        containerStyle:
          collection === "sports"
            ? `--bg:${currentSportsVars.bg};--ink:${currentSportsVars.ink};--ac:${currentSportsVars.ac};--on:${currentSportsVars.on};font-family:Montserrat,sans-serif;color:${currentSportsVars.ink};text-align:center;`
            : ""
      });

      pushExactOverlayToLiveStudio(
        {
          id,
          name,
          dataUrl: dataUrl ?? undefined,
          rawHtml: activeHtml,
          extraCss,
          background: bg,
          width: 1920,
          height: 1080,
          transparent: isTransparent
        },
        {
          onNavigate: () => router.push("/live?graphics=1")
        }
      );
      setStatus(`Sent “${name}” to Live Studio Preview. Click TAKE TO PGM.`);
    } catch {
      setStatus("Could not send design to Live Studio.");
    } finally {
      setSendingLive(false);
    }
  }

  const q = query.trim().toLowerCase();
  const filteredBroadcast = useMemo(
    () =>
      BROADCAST_OVERLAYS_25.filter(item => {
        if (broadcastCat !== "All" && item.category !== broadcastCat) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q) || item.code.toLowerCase().includes(q);
      }),
    [broadcastCat, q]
  );
  const filteredChurch = useMemo(
    () =>
      allChurchAndCustom.filter(
        item => !q || item.name.toLowerCase().includes(q) || item.formatLabel.toLowerCase().includes(q) || item.code.toLowerCase().includes(q)
      ),
    [allChurchAndCustom, q]
  );
  const filteredSports = useMemo(
    () =>
      SPORTS_EVENTS_DESIGNS_15.filter(item => {
        if (sportsCat !== "All" && item.subCategory !== sportsCat) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.subCategory.toLowerCase().includes(q) || item.code.toLowerCase().includes(q);
      }),
    [sportsCat, q]
  );
  const filteredDecks = useMemo(
    () => PRESENTATION_DECKS_22.filter(item => !q || item.fullLabel.toLowerCase().includes(q) || item.name.toLowerCase().includes(q)),
    [q]
  );

  const tabs: Array<{ id: ExactCollectionKind; label: string; count: string; icon: typeof Tv }> = [
    { id: "presentations", label: "Presentations", count: `${PRESENTATION_DECKS_22.length}×10`, icon: Presentation },
    { id: "broadcast", label: "Broadcast", count: "25", icon: Tv },
    { id: "church", label: "Church", count: "10", icon: Sparkles },
    { id: "sports", label: "Sports & Events", count: "15", icon: Trophy }
  ];

  const activeTitle =
    collection === "broadcast"
      ? `${activeBroadcast.fullLabel} · ${activeBroadcast.category}`
      : collection === "church"
      ? `${activeChurch.code} · ${activeChurch.name} (${activeChurch.formatLabel})`
      : collection === "sports"
      ? `${activeSports.code} · ${activeSports.name} (${activeSports.formatLabel})`
      : `${activeDeck.fullLabel} · Slide ${safeSlideIdx + 1} / ${activeDeckSlides.length} (${activeSlide.layoutLabel})`;

  const bgPreviewStyle: React.CSSProperties =
    collection === "broadcast"
      ? backdrop === "alpha"
        ? {
            backgroundImage:
              "linear-gradient(45deg, rgba(255,255,255,0.08) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.08) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.08) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.08) 75%)",
            backgroundSize: "16px 16px",
            backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
            backgroundColor: "#141418"
          }
        : backdrop === "dark"
        ? { background: "#0d0d11" }
        : { background: "linear-gradient(#5d6875 0 55%, #39533f 55%)" }
      : collection === "church"
      ? { background: currentChurchBg }
      : collection === "sports"
      ? ({
          "--bg": currentSportsVars.bg,
          "--ink": currentSportsVars.ink,
          "--ac": currentSportsVars.ac,
          "--on": currentSportsVars.on
        } as React.CSSProperties)
      : {};

  function handleCreateNewPoster() {
    const [w, h] = newPosterFormat.split("x").map(Number);
    const id = `custom-${Date.now().toString(36)}`;
    const bg = newPosterStyle === "broadcast" ? "transparent" : newPosterBg;
    const ac = newPosterAccent;
    const fg = newPosterStyle === "broadcast" || bg === "#14141f" || bg === "#0b0f18" ? "#ffffff" : "#14141f";
    const fmtMap: Record<string, string> = {
      "1240x1754": "A4 Portrait",
      "1754x1240": "A4 Landscape",
      "1080x1350": "Portrait 4:5",
      "1080x1920": "Story 9:16",
      "1080x1080": "Square 1:1",
      "1920x1080": newPosterStyle === "broadcast" ? "Broadcast Overlay" : "Screen 16:9",
      "1200x628": "Wide 1.91:1"
    };
    const starterHtml =
      newPosterStyle === "blank"
        ? `<div class="t" style="left:${Math.round(w * 0.08)}px;top:${Math.round(h * 0.14)}px;width:${Math.round(w * 0.84)}px;font-family:'Archivo Black';font-size:${Math.round(Math.min(w, h) * 0.08)}px;color:${fg};white-space:normal">Your Headline Here</div>`
        : newPosterStyle === "swiss"
        ? `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="${Math.round(w * 0.56)}" y="0" width="${Math.round(w * 0.44)}" height="${h}" fill="${ac}"/><circle cx="${Math.round(w * 0.72)}" cy="${Math.round(h * 0.52)}" r="${Math.round(Math.min(w, h) * 0.2)}" fill="${fg}"/></svg><div class="t" style="left:${Math.round(w * 0.07)}px;top:${Math.round(h * 0.08)}px;font-family:'DM Sans';font-size:${Math.round(w * 0.032)}px;font-weight:700;color:${ac};letter-spacing:.12em;text-transform:uppercase">NEW POSTER</div><div class="t" style="left:${Math.round(w * 0.07)}px;top:${Math.round(h * 0.2)}px;width:${Math.round(w * 0.48)}px;font-family:'Archivo Black';font-size:${Math.round(w * 0.1)}px;color:${fg};line-height:.96;white-space:normal">Bold<br>Title<br>Here.</div><div class="t" style="left:${Math.round(w * 0.07)}px;top:${Math.round(h * 0.82)}px;font-family:'DM Sans';font-size:${Math.round(w * 0.032)}px;font-weight:700;color:${fg}">Date · Time · Venue</div>`
        : newPosterStyle === "sports"
        ? `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="0" y="${Math.round(h * 0.78)}" width="${w}" height="${Math.round(h * 0.22)}" fill="${ac}"/><polygon points="0,${Math.round(h * 0.62)} ${w},${Math.round(h * 0.48)} ${w},${Math.round(h * 0.78)} 0,${Math.round(h * 0.78)}" fill="${ac}" opacity="0.2"/></svg><div class="t" style="left:${Math.round(w * 0.08)}px;top:${Math.round(h * 0.08)}px;font-family:'Montserrat';font-size:${Math.round(w * 0.028)}px;font-weight:800;letter-spacing:.28em;color:${ac}">MATCHDAY</div><div class="t" style="left:${Math.round(w * 0.08)}px;top:${Math.round(h * 0.22)}px;width:${Math.round(w * 0.84)}px;font-family:'Anton';font-size:${Math.round(w * 0.14)}px;color:${fg};line-height:.95;white-space:normal">TEAM A<br>VS<br>TEAM B</div><div class="t" style="left:${Math.round(w * 0.08)}px;top:${Math.round(h * 0.86)}px;font-family:'Montserrat';font-size:${Math.round(w * 0.038)}px;font-weight:800;color:#14141f">SATURDAY · 15:00 · STADIUM</div>`
        : newPosterStyle === "church"
        ? `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="M${Math.round(w * 0.18)} ${h}V${Math.round(h * 0.38)}Q${Math.round(w * 0.18)} ${Math.round(h * 0.14)} ${Math.round(w * 0.5)} ${Math.round(h * 0.1)}Q${Math.round(w * 0.82)} ${Math.round(h * 0.14)} ${Math.round(w * 0.82)} ${Math.round(h * 0.38)}V${h}Z" fill="none" stroke="${ac}" stroke-width="6"/></svg><div class="t" style="left:0;top:${Math.round(h * 0.26)}px;width:${w}px;text-align:center;font-family:'DM Sans';font-size:${Math.round(w * 0.026)}px;font-weight:700;letter-spacing:.3em;color:${ac}">SUNDAY SERVICE</div><div class="t" style="left:${Math.round(w * 0.1)}px;top:${Math.round(h * 0.36)}px;width:${Math.round(w * 0.8)}px;text-align:center;font-family:'Cardo';font-size:${Math.round(w * 0.11)}px;color:${fg};line-height:1.05;white-space:normal">Grace &amp;<br>Renewal</div><div class="t" style="left:0;top:${Math.round(h * 0.82)}px;width:${w}px;text-align:center;font-family:'DM Sans';font-size:${Math.round(w * 0.03)}px;font-weight:600;color:${fg}">09:00 &amp; 11:00 · All Welcome</div>`
        : `<div style="position:absolute;left:96px;top:820px;width:240px;height:46px;background:${ac};color:#14141f;font-family:'Roboto Condensed',sans-serif;font-weight:700;font-size:28px;display:flex;align-items:center;padding:0 20px">LIVE</div><div style="position:absolute;left:96px;top:866px;width:1280px;height:86px;background:#ffffff;color:#14141f;font-family:'Roboto Condensed',sans-serif;font-weight:700;font-size:48px;display:flex;align-items:center;padding:0 24px">Your broadcast headline goes here</div><div style="position:absolute;left:96px;top:952px;width:1280px;height:48px;background:#14141f;color:#ffffff;font-family:'Roboto Condensed',sans-serif;font-weight:700;font-size:28px;display:flex;align-items:center;padding:0 24px">Subtitle or location details</div>`;

    const created: ChurchDesignItem = {
      id,
      code: "NEW",
      name: newPosterName.trim() || "Custom Design",
      formatLabel: fmtMap[newPosterFormat] || `${w}×${h}`,
      width: w,
      height: h,
      background: bg,
      innerHtml: starterHtml
    };
    const nextList = [created, ...customPosters];
    setCustomPosters(nextList);
    try {
      localStorage.setItem("drix_custom_exact_posters_v1", JSON.stringify(nextList));
    } catch {
      // ignore storage errors
    }
    setCollection("church");
    setSelectedChurchId(id);
    setShowNewPosterModal(false);
    setStatus(`Created “${created.name}” (${created.width}×${created.height}) — click, drag or edit any layer.`);
  }

  return (
    <div className="flex h-[calc(100vh-118px)] min-h-[620px] flex-col gap-2 overflow-hidden text-[#f5f5f7]">
      {/* Top Toolbar */}
      <div className="glass-panel flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map(t => {
            const Icon = t.icon;
            const active = collection === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setCollection(t.id);
                  setQuery("");
                  selectElement(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? "border-[#ff3746]/45 bg-[#d11a2a]/20 text-white"
                    : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa] hover:border-white/[0.16] hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                <span className="font-mono text-[10px] text-[#71717a]">{t.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!past.some(h => h.key === activeEditKey)}
            title="Undo (Ctrl+Z)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!future.some(h => h.key === activeEditKey)}
            title="Redo (Ctrl+Shift+Z)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              // Explicitly flush current live DOM before saving so even mid-edit clicks save cleanly!
              const outer = artRootRef.current;
              const liveHtml = outer ? stripEditorAttrs(outer) : activeHtml;
              let ok = false;
              let label = "";
              if (collection === "broadcast") {
                ok = saveItemToStorage("broadcast", activeBroadcast.id, liveHtml);
                label = activeBroadcast.fullLabel;
              } else if (collection === "church") {
                const payload = { bg: currentChurchBg, html: liveHtml };
                ok = saveItemToStorage("church", activeChurch.id, payload);
                label = activeChurch.name;
              } else if (collection === "sports") {
                const payload = { vars: currentSportsVars, html: liveHtml };
                ok = saveItemToStorage("sports", activeSports.id, payload);
                label = activeSports.name;
              } else {
                const slides = [...activeDeckSlides];
                slides[safeSlideIdx] = { ...slides[safeSlideIdx], html: liveHtml };
                ok = saveItemToStorage("presentations", activeDeck.id, slides);
                label = `${activeDeck.name} (${slides.length} slides)`;
              }
              if (ok) {
                commitActiveHtml(liveHtml, false);
                setSaveFeedback("saved");
                const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                setStatus(`Saved “${label}” at ${time}. Safe across reloads.`);
                setTimeout(() => setSaveFeedback("idle"), 2400);
              } else {
                // Backup download so work is never lost even if browser storage is full/blocked
                setSaveFeedback("error");
                downloadFile(
                  `${activeEditKey.replace(/[^a-z0-9_-]+/gi, "-")}.drixdesign.json`,
                  JSON.stringify({ key: activeEditKey, label, html: liveHtml, background: currentChurchBg, vars: currentSportsVars }, null, 2),
                  "application/json"
                );
                setStatus("Browser storage was full/blocked — downloaded a .drixdesign.json backup instead.");
                setTimeout(() => setSaveFeedback("idle"), 3500);
              }
            }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition cursor-pointer ${
              saveFeedback === "saved"
                ? "border-[#30d158]/50 bg-[#30d158]/20 text-[#30d158]"
                : saveFeedback === "error"
                ? "border-[#ffd60a]/50 bg-[#ffd60a]/20 text-[#ffd60a]"
                : "border-white/[0.08] bg-white/[0.03] text-[#f5f5f7] hover:border-white/[0.16]"
            }`}
          >
            {saveFeedback === "saved" ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {saveFeedback === "saved" ? "Saved" : saveFeedback === "error" ? "Backed up" : "Save"}
          </button>
          <button
            type="button"
            onClick={handleResetActive}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#a1a1aa] hover:border-white/[0.16] hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleCopyHtml}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.16] cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#30d158]" /> : <Copy className="h-3.5 w-3.5" />}
            Copy
          </button>
          {collection === "presentations" && (
            <>
              <button
                type="button"
                onClick={() => setPresentMode(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.16] cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Present
              </button>
              <button
                type="button"
                onClick={handleExportPptx}
                disabled={exportingPptx}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.07] px-2.5 text-[11px] font-semibold text-white hover:bg-white/[0.12] disabled:opacity-50 cursor-pointer"
              >
                <FileDown className="h-3.5 w-3.5" />
                {exportingPptx ? "Exporting…" : "Export .PPTX"}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowNewPosterModal(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.06] px-2.5 text-[11px] font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Poster
          </button>
          <button
            type="button"
            disabled={sendingLive}
            onClick={() => void handlePushOverlayToLive()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#ff3746]/45 bg-[#d11a2a]/20 px-2.5 text-[11px] font-semibold text-white hover:bg-[#d11a2a]/35 disabled:opacity-50 cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5 text-[#ff3746]" />
            {sendingLive ? "Sending…" : "Send to Live"}
          </button>
          {collection === "broadcast" && (
            <button
              type="button"
              onClick={() => handleExportHtml(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.16] cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              ?solo
            </button>
          )}
          <button
            type="button"
            onClick={() => handleExportHtml(false)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3 text-[11px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            HTML
          </button>
        </div>
      </div>

      {/* Main 3-column Editor — matches Graphics, Vector & Video workspaces */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-hidden lg:grid-cols-[276px_minmax(0,1fr)_292px]">
        {/* Left Browser */}
        <aside className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <div className="space-y-2 border-b border-white/[0.08] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={`Search ${collection}…`}
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/35 pl-8 pr-2.5 text-xs text-[#f5f5f7] placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none"
              />
            </div>

            {collection === "broadcast" && (
              <div className="flex flex-wrap gap-1">
                {(["All", ...BROADCAST_OVERLAY_CATEGORIES] as const).map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setBroadcastCat(c)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                      broadcastCat === c ? "bg-[#d11a2a] text-white" : "border border-white/[0.06] bg-white/[0.03] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {collection === "sports" && (
              <div className="flex flex-wrap gap-1">
                {(["All", "Football", "Events & Sports"] as const).map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSportsCat(c)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                      sportsCat === c ? "bg-[#d11a2a] text-white" : "border border-white/[0.06] bg-white/[0.03] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5">
            {collection === "presentations" &&
              filteredDecks.map(deck => {
                const selected = deck.id === activeDeck.id;
                const firstSlide = (savedBundle.decks[deck.id] ?? deck.slides)[0];
                return (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => {
                      setSelectedDeckId(deck.id);
                      setActiveSlideIdx(0);
                      selectElement(null);
                    }}
                    className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition cursor-pointer ${
                      selected ? "border-[#ff3746]/55 bg-[#d11a2a]/12" : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                    }`}
                  >
                    <PresentationIdeaPreview item={deck} slideHtmlOverride={firstSlide?.html} className="w-full rounded-lg" />
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{deck.fullLabel}</span>
                      <span className="shrink-0 font-mono text-[9.5px] text-[#71717a]">{(savedBundle.decks[deck.id] ?? deck.slides).length} sl</span>
                    </div>
                  </button>
                );
              })}

            {collection === "broadcast" &&
              filteredBroadcast.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedBroadcastId(item.id);
                    setAnimateKey(k => k + 1);
                    selectElement(null);
                  }}
                  className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition cursor-pointer ${
                    item.id === activeBroadcast.id ? "border-[#ff3746]/55 bg-[#d11a2a]/12" : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                  }`}
                >
                  <BroadcastOverlayPreview item={item} stageHtmlOverride={savedBundle.broadcast[item.id]} backdrop="field" className="w-full rounded-lg" />
                  <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                    <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.fullLabel}</span>
                    <span className="shrink-0 text-[10px] text-[#71717a]">{item.category}</span>
                  </div>
                </button>
              ))}

            {collection === "church" &&
              filteredChurch.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedChurchId(item.id);
                    selectElement(null);
                  }}
                  className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition cursor-pointer ${
                    item.id === activeChurch.id ? "border-[#ff3746]/55 bg-[#d11a2a]/12" : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                  }`}
                >
                  <ChurchDesignPreview
                    item={item}
                    backgroundOverride={savedBundle.church[item.id]?.bg}
                    innerHtmlOverride={savedBundle.church[item.id]?.html}
                    className="max-h-32 w-full rounded-lg bg-black/30"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                    <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.code} · {item.name}</span>
                    <span className="shrink-0 text-[10px] text-[#71717a]">{item.formatLabel}</span>
                  </div>
                </button>
              ))}

            {collection === "sports" &&
              filteredSports.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSportsId(item.id);
                    selectElement(null);
                  }}
                  className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition cursor-pointer ${
                    item.id === activeSports.id ? "border-[#ff3746]/55 bg-[#d11a2a]/12" : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                  }`}
                >
                  <SportsEventPreview
                    item={item}
                    varsOverride={savedBundle.sports[item.id]?.vars}
                    innerHtmlOverride={savedBundle.sports[item.id]?.html}
                    className="max-h-32 w-full rounded-lg bg-black/30"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                    <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.code} · {item.name}</span>
                    <span className="shrink-0 text-[10px] text-[#71717a]">{item.subCategory}</span>
                  </div>
                </button>
              ))}
          </div>
        </aside>

        {/* Center Interactive WYSIWYG Canvas */}
        <main className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          {/* Canvas Sub-Toolbar: Add Elements + Backdrop */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2 text-[11px]">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-medium text-[#f5f5f7]">{activeTitle}</span>
              <span className="hidden h-3.5 w-px bg-white/[0.1] sm:inline-block" />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleAddElement("text")}
                  className="inline-flex h-6 items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.04] px-2 text-[10.5px] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                >
                  <Type className="h-3 w-3" /> Text
                </button>
                <button
                  type="button"
                  onClick={() => handleAddElement("box")}
                  className="inline-flex h-6 items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.04] px-2 text-[10.5px] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                >
                  <Square className="h-3 w-3" /> Box
                </button>
                <button
                  type="button"
                  onClick={() => handleAddElement("circle")}
                  className="inline-flex h-6 items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.04] px-2 text-[10.5px] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                >
                  <Circle className="h-3 w-3" /> Circle
                </button>
              </div>
            </div>

            {collection === "broadcast" && (
              <div className="flex items-center gap-1">
                {(["field", "alpha", "dark"] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setBackdrop(mode)}
                    className={`rounded-md px-2 py-0.5 text-[10px] capitalize cursor-pointer ${
                      backdrop === mode ? "bg-white/15 text-white" : "text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    if (collection === "broadcast") {
                      setBackdrop("alpha");
                      setStatus("Background cleared — transparent area shows your Live Studio camera.");
                    } else if (collection === "church") {
                      const cur = savedBundle.church[activeChurch.id] ?? { bg: activeChurch.background, html: activeChurch.innerHtml };
                      persistBundle({
                        ...savedBundle,
                        church: { ...savedBundle.church, [activeChurch.id]: { ...cur, bg: "transparent" } }
                      });
                      setStatus("Background cleared to transparent for Live Studio overlay.");
                    }
                  }}
                  className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                >
                  Clear BG
                </button>
                <button
                  type="button"
                  onClick={() => setAnimateKey(k => k + 1)}
                  className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                >
                  Replay
                </button>
              </div>
            )}
          </div>

          {/* Interactive Stage */}
          <div
            ref={stageWrapRef}
            onPointerDown={handleCanvasPointerDown}
            onDoubleClick={handleCanvasDoubleClick}
            className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[rgba(6,6,9,0.52)] p-3 sm:p-4 select-none"
          >
            <div
              ref={canvasFitRef}
              className="relative flex h-full w-full items-center justify-center overflow-hidden"
            >
              {collection === "presentations" ? (
                <div
                  className="drix-pi-slide relative shrink-0 overflow-hidden rounded-lg border border-white/[0.12] shadow-2xl"
                  style={{
                    width: Math.max(160, 1280 * canvasScale),
                    height: Math.max(90, 720 * canvasScale)
                  }}
                >
                  <div
                    ref={artRootRef}
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: 1280,
                      height: 720,
                      transform: `scale(${canvasScale})`,
                      transformOrigin: "0 0"
                    }}
                  />
                </div>
              ) : (
                <div
                  className="relative shrink-0 overflow-hidden rounded-md border border-white/[0.12] shadow-2xl"
                  style={{
                    width: Math.max(100, artWidth * canvasScale),
                    height: Math.max(100, artHeight * canvasScale),
                    ...bgPreviewStyle
                  }}
                >
                  <div
                    ref={artRootRef}
                    id={collection === "sports" ? activeSports.domId : undefined}
                    className={
                      collection === "broadcast"
                        ? `drix-bo-stage${animateKey > 0 ? " animate" : ""}`
                        : collection === "church"
                        ? "drix-ch-art"
                        : "drix-se-root d"
                    }
                    style={{
                      width: artWidth,
                      height: artHeight,
                      transform: `scale(${canvasScale})`,
                      transformOrigin: "0 0",
                      ...(collection === "church" ? { background: currentChurchBg } : {}),
                      ...(collection === "sports"
                        ? ({
                            "--bg": currentSportsVars.bg,
                            "--ink": currentSportsVars.ink,
                            "--ac": currentSportsVars.ac,
                            "--on": currentSportsVars.on
                          } as React.CSSProperties)
                        : {})
                    }}
                  />
                </div>
              )}
            </div>

            {/* Live Selection Outline + Corner Resize Handle */}
            {overlayRect && selectedSnap && !editingInline && (
              <div
                style={{
                  position: "absolute",
                  left: overlayRect.x,
                  top: overlayRect.y,
                  width: overlayRect.w,
                  height: overlayRect.h,
                  border: "2px solid #ff3746",
                  pointerEvents: "none",
                  borderRadius: 2
                }}
              >
                <span className="absolute -top-5 left-0 rounded bg-[#d11a2a] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-white">
                  {selectedSnap.tag}
                </span>
                {!selectedSnap.isSvg && (
                  <button
                    type="button"
                    aria-label="Resize element"
                    onPointerDown={handleResizeStart}
                    style={{ pointerEvents: "auto" }}
                    className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-[#ff3746]"
                  />
                )}
              </div>
            )}
          </div>

          {/* 10-Slide Deck Filmstrip (Presentations Only) */}
          {collection === "presentations" && (
            <div className="border-t border-white/[0.08] bg-white/[0.02] px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-mono uppercase tracking-[0.14em] text-[#a1a1aa]">
                  {activeDeck.name} · {activeDeckSlides.length} Slides
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSlideAction("left")}
                    disabled={safeSlideIdx === 0}
                    title="Move slide left"
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/[0.08] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSlideAction("right")}
                    disabled={safeSlideIdx >= activeDeckSlides.length - 1}
                    title="Move slide right"
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/[0.08] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSlideAction("duplicate")}
                    className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.08] px-2 text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                  >
                    <Copy className="h-3 w-3" /> Dup
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSlideAction("add")}
                    className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.08] px-2 text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Slide
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSlideAction("delete")}
                    disabled={activeDeckSlides.length <= 1}
                    className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.08] px-2 text-[#ff453a] hover:bg-[#ff453a]/10 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {activeDeckSlides.map((sl, idx) => (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => {
                      setActiveSlideIdx(idx);
                      selectElement(null);
                    }}
                    className={`w-28 shrink-0 overflow-hidden rounded-lg border p-1 transition cursor-pointer ${
                      idx === safeSlideIdx
                        ? "border-[#ff3746] bg-[#d11a2a]/15"
                        : "border-white/[0.08] bg-white/[0.03] hover:border-white/[0.2]"
                    }`}
                  >
                    <PresentationIdeaPreview item={activeDeck} slideHtmlOverride={sl.html} className="w-full rounded" />
                    <div className="mt-1 flex items-center justify-between px-0.5 text-[9px] text-[#a1a1aa]">
                      <span className="font-mono font-semibold">{String(idx + 1).padStart(2, "0")}</span>
                      <span className="truncate">{sl.layoutLabel}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-white/[0.06] px-4 py-1 text-[10.5px] text-[#71717a]">{status}</div>
        </main>

        {/* Right Full Properties Inspector */}
        <aside className="glass-panel flex h-full min-h-0 flex-col overflow-y-auto rounded-xl p-3.5">
          {selectedSnap ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                <div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#ff3746]">
                    Selected · &lt;{selectedSnap.tag}&gt;
                  </div>
                  <div className="text-[10.5px] text-[#71717a]">Drag on canvas or edit below</div>
                </div>
                <button
                  type="button"
                  onClick={() => selectElement(null)}
                  className="rounded p-1 text-[#71717a] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Layer Actions */}
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={handleDuplicateSelected}
                  className="flex h-7 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03] text-[10px] text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                  title="Duplicate"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZOrder("front")}
                  className="flex h-7 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03] text-[10px] text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                  title="Bring to front"
                >
                  <ArrowLeft className="h-3 w-3 rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZOrder("back")}
                  className="flex h-7 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03] text-[10px] text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                  title="Send to back"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="flex h-7 items-center justify-center rounded-md border border-[#ff453a]/35 bg-[#ff453a]/10 text-[10px] text-[#ff453a] hover:bg-[#ff453a]/20 cursor-pointer"
                  title="Delete element"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              {/* Text Editor */}
              {(!selectedSnap.isSvg || selectedSnap.tag === "text") && (
                <div className="space-y-2 border-b border-white/[0.08] pb-3.5">
                  <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#71717a]">
                    Text Content
                  </label>
                  <textarea
                    rows={3}
                    value={selectedSnap.text}
                    onChange={e =>
                      applyElementMutation(el => {
                        if (selectedSnap.isSvg) {
                          el.textContent = e.target.value;
                        } else {
                          (el as HTMLElement).innerText = e.target.value;
                        }
                      })
                    }
                    className="w-full rounded-lg border border-white/[0.08] bg-black/40 p-2 text-xs text-white focus:border-[#ff3746]/50 focus:outline-none"
                  />

                  {!selectedSnap.isSvg && (
                    <>
                      <select
                        value={EDITOR_FONTS.includes(selectedSnap.fontFamily as (typeof EDITOR_FONTS)[number]) ? selectedSnap.fontFamily : "Inter"}
                        onChange={e =>
                          applyElementMutation(el => {
                            (el as HTMLElement).style.fontFamily = `'${e.target.value}', sans-serif`;
                          })
                        }
                        className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/40 px-2 text-xs text-white focus:border-[#ff3746]/50 focus:outline-none"
                      >
                        {EDITOR_FONTS.map(f => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                          <span>Size (px)</span>
                          <input
                            type="number"
                            min={6}
                            max={420}
                            value={selectedSnap.fontSize}
                            onChange={e =>
                              applyElementMutation(el => {
                                const h = el as HTMLElement;
                                const px = Number(e.target.value) || 24;
                                h.style.fontSize =
                                  collection === "presentations" ? `${((px / 1280) * 100).toFixed(2)}cqw` : `${px}px`;
                              })
                            }
                            className="h-7 w-full rounded-md border border-white/[0.08] bg-black/40 px-2 font-mono text-[11px] text-white"
                          />
                        </label>
                        <label className="space-y-1 text-[10px] text-[#a1a1aa]">
                          <span>Weight</span>
                          <select
                            value={selectedSnap.fontWeight}
                            onChange={e =>
                              applyElementMutation(el => {
                                (el as HTMLElement).style.fontWeight = e.target.value;
                              })
                            }
                            className="h-7 w-full rounded-md border border-white/[0.08] bg-black/40 px-2 font-mono text-[11px] text-white"
                          >
                            {[300, 400, 500, 600, 700, 800, 900].map(w => (
                              <option key={w} value={w}>
                                {w}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="flex items-center gap-1">
                        {(["left", "center", "right"] as const).map(al => {
                          const Icon = al === "left" ? AlignLeft : al === "center" ? AlignCenter : AlignRight;
                          return (
                            <button
                              key={al}
                              type="button"
                              onClick={() =>
                                applyElementMutation(el => {
                                  (el as HTMLElement).style.textAlign = al;
                                })
                              }
                              className={`flex h-7 flex-1 items-center justify-center rounded-md border cursor-pointer ${
                                selectedSnap.textAlign === al
                                  ? "border-[#ff3746]/50 bg-[#d11a2a]/20 text-white"
                                  : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa]"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() =>
                            applyElementMutation(el => {
                              const h = el as HTMLElement;
                              h.style.textTransform = selectedSnap.textTransform === "uppercase" ? "none" : "uppercase";
                            })
                          }
                          className={`flex h-7 flex-1 items-center justify-center rounded-md border text-[10px] font-bold cursor-pointer ${
                            selectedSnap.textTransform === "uppercase"
                              ? "border-[#ff3746]/50 bg-[#d11a2a]/20 text-white"
                              : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa]"
                          }`}
                        >
                          AA
                        </button>
                      </div>

                      <label className="flex items-center justify-between text-[11px] text-[#a1a1aa]">
                        <span>Text Color</span>
                        <input
                          type="color"
                          value={selectedSnap.color}
                          onChange={e =>
                            applyElementMutation(el => {
                              (el as HTMLElement).style.color = e.target.value;
                            })
                          }
                          className="h-6 w-8 cursor-pointer rounded border border-white/[0.12] bg-transparent"
                        />
                      </label>
                    </>
                  )}
                </div>
              )}

              {/* SVG Shape Controls */}
              {selectedSnap.isSvg ? (
                <div className="space-y-2.5 border-b border-white/[0.08] pb-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#71717a]">SVG Shape</div>
                  <label className="flex items-center justify-between text-[11px] text-[#a1a1aa]">
                    <span>Fill Color</span>
                    <input
                      type="color"
                      value={selectedSnap.svgFill}
                      onChange={e => applyElementMutation(el => el.setAttribute("fill", e.target.value))}
                      className="h-6 w-8 cursor-pointer rounded border border-white/[0.12] bg-transparent"
                    />
                  </label>
                  <label className="flex items-center justify-between text-[11px] text-[#a1a1aa]">
                    <span>Stroke Color</span>
                    <input
                      type="color"
                      value={selectedSnap.svgStroke}
                      onChange={e => applyElementMutation(el => el.setAttribute("stroke", e.target.value))}
                      className="h-6 w-8 cursor-pointer rounded border border-white/[0.12] bg-transparent"
                    />
                  </label>
                  <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                    <span>Stroke Width ({selectedSnap.svgStrokeWidth}px)</span>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={selectedSnap.svgStrokeWidth}
                      onChange={e => applyElementMutation(el => el.setAttribute("stroke-width", e.target.value))}
                      className="w-full accent-[#ff3746]"
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-2.5 border-b border-white/[0.08] pb-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#71717a]">Box &amp; Surface</div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#a1a1aa]">
                    <span>Background</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          applyElementMutation(el => {
                            (el as HTMLElement).style.background = "transparent";
                          })
                        }
                        className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[9.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
                      >
                        None
                      </button>
                      <input
                        type="color"
                        value={selectedSnap.bgColor}
                        onChange={e =>
                          applyElementMutation(el => {
                            (el as HTMLElement).style.background = e.target.value;
                          })
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-white/[0.12] bg-transparent"
                      />
                    </div>
                  </div>
                  <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                    <span>Corner Radius ({selectedSnap.borderRadius}px)</span>
                    <input
                      type="range"
                      min={0}
                      max={160}
                      value={selectedSnap.borderRadius}
                      onChange={e =>
                        applyElementMutation(el => {
                          (el as HTMLElement).style.borderRadius = `${e.target.value}px`;
                        })
                      }
                      className="w-full accent-[#ff3746]"
                    />
                  </label>
                  <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                    <span>Border Width ({selectedSnap.borderWidth}px)</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={24}
                        value={selectedSnap.borderWidth}
                        onChange={e =>
                          applyElementMutation(el => {
                            const w = Number(e.target.value);
                            (el as HTMLElement).style.border = w > 0 ? `${w}px solid ${selectedSnap.borderColor}` : "none";
                          })
                        }
                        className="flex-1 accent-[#ff3746]"
                      />
                      <input
                        type="color"
                        value={selectedSnap.borderColor}
                        onChange={e =>
                          applyElementMutation(el => {
                            (el as HTMLElement).style.borderColor = e.target.value;
                          })
                        }
                        className="h-5 w-6 cursor-pointer rounded border border-white/[0.12] bg-transparent"
                      />
                    </div>
                  </label>
                </div>
              )}

              {/* Opacity & Rotation */}
              <div className="space-y-2.5">
                <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                  <span>Opacity ({selectedSnap.opacity}%)</span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={selectedSnap.opacity}
                    onChange={e =>
                      applyElementMutation(el => {
                        (el as HTMLElement).style.opacity = String(Number(e.target.value) / 100);
                      })
                    }
                    className="w-full accent-[#ff3746]"
                  />
                </label>
                {!selectedSnap.isSvg && (
                  <label className="block space-y-1 text-[10px] text-[#a1a1aa]">
                    <span>Rotation ({selectedSnap.rotateDeg}°)</span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedSnap.rotateDeg}
                      onChange={e =>
                        applyElementMutation(el => {
                          const h = el as HTMLElement;
                          const rest = (h.style.transform || "").replace(/rotate\([^)]*\)/g, "").trim();
                          h.style.transform = `${rest} rotate(${e.target.value}deg)`.trim();
                        })
                      }
                      className="w-full accent-[#ff3746]"
                    />
                  </label>
                )}
              </div>
            </div>
          ) : (
            /* When nothing is selected: show canvas background / theme token editor + quick guide */
            <div className="space-y-4">
              {collection === "sports" && (
                <div className="space-y-2.5 border-b border-white/[0.08] pb-4">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717a]">
                    Theme Tokens
                  </h3>
                  {(
                    [
                      ["bg", "Background"],
                      ["ink", "Primary Ink"],
                      ["ac", "Accent"],
                      ["on", "Text on Accent"]
                    ] as Array<[keyof SportsEventVars, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-2 text-[11px] text-[#a1a1aa]">
                      <span>{label}</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={toHexColor(currentSportsVars[key], "#14141f")}
                          onChange={e => {
                            const cur = savedBundle.sports[activeSports.id] ?? { vars: activeSports.vars, html: activeSports.innerHtml };
                            persistBundle({
                              ...savedBundle,
                              sports: { ...savedBundle.sports, [activeSports.id]: { ...cur, vars: { ...cur.vars, [key]: e.target.value } } }
                            });
                          }}
                          className="h-6 w-7 cursor-pointer rounded border border-white/[0.12] bg-transparent p-0"
                        />
                        <span className="w-16 font-mono text-[10px] text-[#f5f5f7]">{currentSportsVars[key]}</span>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {collection === "church" && (
                <div className="space-y-2 border-b border-white/[0.08] pb-4">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717a]">
                    Canvas Background
                  </h3>
                  <input
                    value={currentChurchBg}
                    onChange={e => {
                      const cur = savedBundle.church[activeChurch.id] ?? { bg: activeChurch.background, html: activeChurch.innerHtml };
                      persistBundle({
                        ...savedBundle,
                        church: { ...savedBundle.church, [activeChurch.id]: { ...cur, bg: e.target.value } }
                      });
                    }}
                    className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/35 px-2.5 font-mono text-[10px] text-[#f5f5f7] focus:border-[#ff3746]/50 focus:outline-none"
                  />
                </div>
              )}

              <div className="glass-panel space-y-2 rounded-xl p-3.5 text-[11.5px] leading-relaxed text-[#a1a1aa]">
                <div className="text-xs font-semibold text-white">Full Live Editor</div>
                <p>Click <strong className="text-white">any element</strong> on the canvas — text, headline, card, badge, pill, bar or SVG shape — to edit everything:</p>
                <ul className="list-disc space-y-1 pl-4 text-[11px]">
                  <li><strong className="text-[#f5f5f7]">Drag</strong> directly to reposition</li>
                  <li><strong className="text-[#f5f5f7]">Double-click text</strong> to type inline</li>
                  <li><strong className="text-[#f5f5f7]">Drag corner handle</strong> to resize</li>
                  <li>Change fonts, colors, fill, stroke, radius, opacity &amp; rotation</li>
                  <li>Add new Text, Box or Circle layers</li>
                  <li>Press <code className="font-mono text-[#f5f5f7]">Ctrl+Z</code> / <code className="font-mono text-[#f5f5f7]">Del</code></li>
                </ul>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Fullscreen Slideshow Modal */}
      {presentMode && collection === "presentations" && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4 backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between text-xs text-[#a1a1aa]">
            <span className="font-semibold text-white">
              {activeDeck.name} — Slide {safeSlideIdx + 1} of {activeDeckSlides.length} ({activeSlide.layoutLabel})
            </span>
            <button
              type="button"
              onClick={() => setPresentMode(false)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.06] px-3 text-white hover:bg-white/[0.12] cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" /> Exit (Esc)
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center">
            <PresentationIdeaPreview
              item={activeDeck}
              slideHtmlOverride={activeSlide.html}
              className="max-h-[82vh] w-full max-w-[1400px] rounded-xl border border-white/[0.12] shadow-2xl"
            />
          </div>
          <div className="mt-3 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveSlideIdx(i => Math.max(0, i - 1))}
              disabled={safeSlideIdx === 0}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.06] px-4 text-xs text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              type="button"
              onClick={() => setActiveSlideIdx(i => Math.min(activeDeckSlides.length - 1, i + 1))}
              disabled={safeSlideIdx >= activeDeckSlides.length - 1}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#d11a2a] px-4 text-xs font-semibold text-white disabled:opacity-30 cursor-pointer"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* + New Poster / Overlay Creator Modal */}
      {showNewPosterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="glass-panel w-full max-w-md space-y-4 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">Create New Poster / Overlay</h2>
                <p className="text-[11px] text-[#a1a1aa]">Exact HTML/SVG artboard — editable, exportable &amp; Live Studio ready</p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPosterModal(false)}
                className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1 text-[#a1a1aa]">
                <span>Design Name</span>
                <input
                  value={newPosterName}
                  onChange={e => setNewPosterName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/[0.1] bg-black/40 px-3 text-white outline-none focus:border-[#ff3746]/55"
                />
              </label>
              <label className="block space-y-1 text-[#a1a1aa]">
                <span>Format &amp; Dimensions</span>
                <select
                  value={newPosterFormat}
                  onChange={e => setNewPosterFormat(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/[0.1] bg-black/40 px-2.5 text-white outline-none focus:border-[#ff3746]/55"
                >
                  <option value="1240x1754">A4 Portrait Poster · 1240×1754</option>
                  <option value="1754x1240">A4 Landscape Poster · 1754×1240</option>
                  <option value="1080x1350">Portrait 4:5 · 1080×1350</option>
                  <option value="1080x1920">Story / Reel 9:16 · 1080×1920</option>
                  <option value="1080x1080">Square Post 1:1 · 1080×1080</option>
                  <option value="1920x1080">16:9 Screen / Broadcast Overlay · 1920×1080</option>
                  <option value="1200x628">Wide Banner 1.91:1 · 1200×628</option>
                </select>
              </label>
              <label className="block space-y-1 text-[#a1a1aa]">
                <span>Starting Style</span>
                <select
                  value={newPosterStyle}
                  onChange={e => {
                    const next = e.target.value as typeof newPosterStyle;
                    setNewPosterStyle(next);
                    if (next === "broadcast") setNewPosterFormat("1920x1080");
                  }}
                  className="h-9 w-full rounded-lg border border-white/[0.1] bg-black/40 px-2.5 text-white outline-none focus:border-[#ff3746]/55"
                >
                  <option value="swiss">Bold Swiss Poster</option>
                  <option value="sports">Matchday / Sports Flyer</option>
                  <option value="church">Church / Ministry Arch</option>
                  <option value="broadcast">Transparent Broadcast Overlay (Camera Clear)</option>
                  <option value="blank">Blank Canvas</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[#a1a1aa]">
                  <span>Background</span>
                  <input
                    type="color"
                    disabled={newPosterStyle === "broadcast"}
                    value={newPosterBg}
                    onChange={e => setNewPosterBg(e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent disabled:opacity-40"
                  />
                </label>
                <label className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[#a1a1aa]">
                  <span>Accent</span>
                  <input
                    type="color"
                    value={newPosterAccent}
                    onChange={e => setNewPosterAccent(e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewPosterModal(false)}
                className="h-9 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3.5 text-xs text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateNewPoster}
                className="h-9 rounded-lg bg-[#d11a2a] px-4 text-xs font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
              >
                Create &amp; Edit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
