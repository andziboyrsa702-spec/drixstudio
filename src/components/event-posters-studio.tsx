"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Lock,
  Minus,
  Plus,
  Radio,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock
} from "lucide-react";
import {
  buildEventPosterStandaloneHtml,
  EVENT_POSTERS_20,
  EVENT_POSTERS_GOOGLE_FONTS_URL,
  type EventPosterItem
} from "@/lib/event-posters-20";
import {
  BLANK_POSTER_FORMATS,
  nextElementUid,
  POSTER_ELEMENTS_LIBRARY,
  type BlankPosterFormatPreset,
  type PosterElementCategory
} from "@/lib/poster-elements-library";
import { removePhotoBackground } from "@/lib/poster-bg-removal";
import {
  appendPosterLayer,
  deletePosterLayer,
  duplicatePosterLayer,
  mutatePosterLayer,
  parsePosterLayers,
  recolorSvgLayer,
  reorderPosterLayer,
  setRotateInTransform,
  type ParsedLayer
} from "@/lib/poster-style-utils";
import { PosterInspectorPanel } from "@/components/poster-inspector-panel";
import { pushExactOverlayToLiveStudio, rasterizeExactHtmlToPngDataUrl } from "@/lib/send-to-live-studio";

const EVENT_POSTER_CATEGORIES = [
  "All",
  "Custom",
  "Music & Nightlife",
  "Celebrations",
  "Community & Faith",
  "Business & Sports",
  "Stories"
] as const;

const ELEMENT_CATEGORIES: Array<"All" | PosterElementCategory> = [
  "All",
  "Luxury",
  "Effects",
  "Botanical & Sky",
  "Retro & Comic",
  "Editorial"
];

type SavedPosterState = { bg: string; html: string };
type LeftTab = "fields" | "layers" | "elements" | "posters";
type PosterStylePresetId = "original" | "modern" | "red" | "gold";

const STORAGE_PREFIX = "drix_event_poster_v1:";
const CUSTOM_POSTERS_KEY = "drix_custom_posters_v1";

function ensureEventPosterFonts() {
  if (typeof document === "undefined") return;
  if (document.getElementById("drix-template-google-fonts") || document.getElementById("drix-event-posters-fonts")) return;
  const link = document.createElement("link");
  link.id = "drix-event-posters-fonts";
  link.rel = "stylesheet";
  link.href = EVENT_POSTERS_GOOGLE_FONTS_URL;
  document.head.appendChild(link);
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

export function EventPosterPreview({
  item,
  backgroundOverride,
  innerHtmlOverride,
  className = ""
}: {
  item: EventPosterItem;
  backgroundOverride?: string;
  innerHtmlOverride?: string;
  className?: string;
}) {
  useEffect(ensureEventPosterFonts, []);
  const { ref, scale } = useScaledBox(item.width, item.height);

  return (
    <div
      ref={ref}
      className={`pointer-events-none select-none relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ aspectRatio: `${item.width} / ${item.height}` }}
    >
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: item.width,
          height: item.height,
          background: backgroundOverride ?? item.background,
          transform: `scale(${scale})`,
          transformOrigin: "center center"
        }}
        dangerouslySetInnerHTML={{ __html: innerHtmlOverride ?? item.innerHtml }}
      />
    </div>
  );
}

function applyPosterStylePreset(
  currentHtml: string,
  originalHtml: string,
  originalBg: string,
  preset: PosterStylePresetId
): SavedPosterState {
  if (typeof DOMParser === "undefined") return { bg: originalBg, html: currentHtml };
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${currentHtml}</body>`, "text/html");
  const origDoc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${originalHtml}</body>`, "text/html");
  const children = Array.from(doc.body.children) as HTMLElement[];
  const origChildren = Array.from(origDoc.body.children) as HTMLElement[];

  if (preset === "original") {
    children.forEach((el, i) => {
      const orig = origChildren[i];
      if (!orig) return;
      const isPhoto = el.hasAttribute("data-picture-slot");
      const hasImg = Boolean(el.querySelector("img"));
      el.style.color = orig.style.color;
      el.style.fontFamily = orig.style.fontFamily;
      el.style.border = orig.style.border;
      el.style.borderColor = orig.style.borderColor;
      if (!isPhoto || !hasImg) {
        el.style.background = orig.style.background;
        if (orig.style.backgroundColor) el.style.backgroundColor = orig.style.backgroundColor;
      }
    });
    return { bg: originalBg, html: doc.body.innerHTML };
  }

  const theme =
    preset === "modern"
      ? { bg: "#f3ede2", headline: "#c41e2a", body: "#1d1a18", accentBg: "#c41e2a", photoBg: "#d8cdbb", photoColor: "#4a4036", fontOverride: "" }
      : preset === "red"
      ? { bg: "#c41e2a", headline: "#fff3dc", body: "#ffffff", accentBg: "#7f121b", photoBg: "#7f121b", photoColor: "#ffffff", fontOverride: "" }
      : { bg: "#110d0c", headline: "#f4e6c3", body: "#e8d9b5", accentBg: "#2a201c", photoBg: "#2a201c", photoColor: "#d8c49a", fontOverride: "'Playfair Display', Georgia, serif" };

  let maxFont = 0;
  children.forEach(el => {
    const fs = Number.parseFloat(el.style.fontSize) || 0;
    if (!el.hasAttribute("data-picture-slot") && fs > maxFont) maxFont = fs;
  });

  children.forEach((el, i) => {
    const orig = origChildren[i];
    const isPhoto = el.hasAttribute("data-picture-slot");
    const plain = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    const hasImg = Boolean(el.querySelector("img"));
    const fs = Number.parseFloat(el.style.fontSize) || 0;
    if (orig) {
      el.style.border = orig.style.border;
      el.style.fontFamily = orig.style.fontFamily;
    }
    if (isPhoto) {
      if (!hasImg) {
        el.style.background = theme.photoBg;
        el.style.color = theme.photoColor;
      }
      if (preset === "gold") el.style.border = "2px solid #c9a45c";
      return;
    }
    if (!plain) {
      const bg = orig ? orig.style.backgroundColor || orig.style.background : el.style.backgroundColor || el.style.background;
      if (bg && bg !== "transparent" && bg !== "none") el.style.background = theme.accentBg;
      if (orig?.style.border && orig.style.border !== "none") {
        el.style.borderColor = preset === "gold" ? "#c9a45c" : theme.accentBg;
      }
      return;
    }
    const isHeadline = fs > 0 && fs >= maxFont * 0.72;
    el.style.color = isHeadline ? theme.headline : theme.body;
    if (theme.fontOverride && isHeadline) el.style.fontFamily = theme.fontOverride;
  });

  return { bg: theme.bg, html: doc.body.innerHTML };
}

type OverlayRect = { left: number; top: number; width: number; height: number; rotate: number };
type HandleKey = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export function EventPostersStudio({ initialItemId }: { initialItemId?: string }) {
  const router = useRouter();
  useEffect(ensureEventPosterFonts, []);

  const [customPosters, setCustomPosters] = useState<EventPosterItem[]>([]);
  const [savedMap, setSavedMap] = useState<Record<string, SavedPosterState>>({});
  const [category, setCategory] = useState<(typeof EVENT_POSTER_CATEGORIES)[number]>("All");
  const [elCategory, setElCategory] = useState<"All" | PosterElementCategory>("All");
  const [query, setQuery] = useState("");
  const [elQuery, setElQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(() =>
    initialItemId && EVENT_POSTERS_20.some(p => p.id === initialItemId)
      ? initialItemId
      : EVENT_POSTERS_20[0].id
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [overlayRect, setOverlayRect] = useState<OverlayRect | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ cx: boolean; cy: boolean }>({ cx: false, cy: false });
  const [past, setPast] = useState<Array<{ id: string; bg: string; html: string }>>([]);
  const [future, setFuture] = useState<Array<{ id: string; bg: string; html: string }>>([]);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const [sendingLive, setSendingLive] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftTab>("layers");
  const [rightTab, setRightTab] = useState<"style" | "presets">("style");
  const [showBlankMenu, setShowBlankMenu] = useState(false);
  const [activeStyle, setActiveStyle] = useState<PosterStylePresetId>("original");
  const [status, setStatus] = useState("Click + Blank to start from scratch, insert SVG elements, or edit any layer.");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingPhotoSlotRef = useRef<number | null>(null);
  const artRef = useRef<HTMLDivElement>(null);

  const allPosters = useMemo(() => [...customPosters, ...EVENT_POSTERS_20], [customPosters]);

  useEffect(() => {
    const loaded: Record<string, SavedPosterState> = {};
    let loadedCustom: EventPosterItem[] = [];
    try {
      const rawCustom = localStorage.getItem(CUSTOM_POSTERS_KEY);
      if (rawCustom) {
        const parsed = JSON.parse(rawCustom);
        if (Array.isArray(parsed)) loadedCustom = parsed as EventPosterItem[];
      }
      for (const p of [...loadedCustom, ...EVENT_POSTERS_20]) {
        const raw = localStorage.getItem(`${STORAGE_PREFIX}${p.id}`);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedPosterState;
          if (parsed && typeof parsed.html === "string") loaded[p.id] = parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    setCustomPosters(loadedCustom);
    setSavedMap(loaded);
  }, []);

  useEffect(() => {
    if (initialItemId && allPosters.some(p => p.id === initialItemId)) {
      setSelectedId(initialItemId);
      setSelectedIdx(null);
    }
  }, [initialItemId, allPosters]);

  const activePoster = useMemo(
    () => allPosters.find(p => p.id === selectedId) ?? allPosters[0],
    [allPosters, selectedId]
  );

  const isCustomActive = customPosters.some(p => p.id === activePoster.id);
  const activeBg = savedMap[activePoster.id]?.bg ?? activePoster.background;
  const activeHtml = savedMap[activePoster.id]?.html ?? activePoster.innerHtml;

  const { ref: fitRef, scale } = useScaledBox(activePoster.width, activePoster.height);
  const layers = useMemo(() => parsePosterLayers(activeHtml), [activeHtml]);
  const selectedLayer = selectedIdx !== null ? layers.find(l => l.idx === selectedIdx) ?? null : null;

  const syncOverlayRect = useCallback((idx: number | null) => {
    const root = artRef.current;
    if (!root || idx === null) {
      setOverlayRect(null);
      return;
    }
    const el = root.children[idx] as HTMLElement | undefined;
    if (!el) {
      setOverlayRect(null);
      return;
    }
    const left = Number.parseFloat(el.style.left) || el.offsetLeft || 0;
    const top = Number.parseFloat(el.style.top) || el.offsetTop || 0;
    const width = Number.parseFloat(el.style.width) || el.offsetWidth || 80;
    const height = Number.parseFloat(el.style.height) || el.offsetHeight || 40;
    const rm = (el.style.transform || "").match(/rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)/i);
    setOverlayRect({ left, top, width, height, rotate: rm ? Number(rm[1]) : 0 });
  }, []);

  useEffect(() => {
    syncOverlayRect(selectedIdx);
  }, [selectedIdx, activeHtml, scale, syncOverlayRect]);

  const persistPoster = useCallback((id: string, nextState: SavedPosterState) => {
    setSavedMap(prev => ({ ...prev, [id]: nextState }));
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${id}`, JSON.stringify(nextState));
      return true;
    } catch {
      return false;
    }
  }, []);

  const commitHtml = useCallback(
    (nextHtml: string, nextBg?: string) => {
      setPast(prev => [...prev.slice(-29), { id: activePoster.id, bg: activeBg, html: activeHtml }]);
      setFuture([]);
      persistPoster(activePoster.id, { bg: nextBg ?? activeBg, html: nextHtml });
    },
    [activeBg, activeHtml, activePoster.id, persistPoster]
  );

  const handleUndo = useCallback(() => {
    const lastIdx = [...past].reverse().findIndex(h => h.id === activePoster.id);
    if (lastIdx === -1) return;
    const realIdx = past.length - 1 - lastIdx;
    const entry = past[realIdx];
    setFuture(prev => [...prev, { id: activePoster.id, bg: activeBg, html: activeHtml }]);
    setPast(prev => prev.filter((_, i) => i !== realIdx));
    persistPoster(activePoster.id, { bg: entry.bg, html: entry.html });
  }, [activeBg, activeHtml, activePoster.id, past, persistPoster]);

  const handleRedo = useCallback(() => {
    const lastIdx = [...future].reverse().findIndex(h => h.id === activePoster.id);
    if (lastIdx === -1) return;
    const realIdx = future.length - 1 - lastIdx;
    const entry = future[realIdx];
    setPast(prev => [...prev, { id: activePoster.id, bg: activeBg, html: activeHtml }]);
    setFuture(prev => prev.filter((_, i) => i !== realIdx));
    persistPoster(activePoster.id, { bg: entry.bg, html: entry.html });
  }, [activeBg, activeHtml, activePoster.id, future, persistPoster]);

  const handleMutate = useCallback(
    (idx: number, mutator: (el: HTMLElement) => void, commit = true) => {
      const next = mutatePosterLayer(activeHtml, idx, mutator);
      if (commit) commitHtml(next);
      else persistPoster(activePoster.id, { bg: activeBg, html: next });
    },
    [activeBg, activeHtml, activePoster.id, commitHtml, persistPoster]
  );

  const handleReorder = useCallback(
    (idx: number, action: "up" | "down" | "front" | "back") => {
      const res = reorderPosterLayer(activeHtml, idx, action);
      if (res.html !== activeHtml) {
        commitHtml(res.html);
        setSelectedIdx(res.nextIdx);
        setStatus(`Moved layer ${action}.`);
      }
    },
    [activeHtml, commitHtml]
  );

  const handleDuplicate = useCallback(
    (idx: number) => {
      const res = duplicatePosterLayer(activeHtml, idx);
      commitHtml(res.html);
      setSelectedIdx(res.nextIdx);
      setStatus("Duplicated layer.");
    },
    [activeHtml, commitHtml]
  );

  const handleDelete = useCallback(
    (idx: number) => {
      const next = deletePosterLayer(activeHtml, idx);
      commitHtml(next);
      setSelectedIdx(null);
      setStatus("Deleted layer.");
    },
    [activeHtml, commitHtml]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && selectedIdx !== null) {
        e.preventDefault();
        handleDuplicate(selectedIdx);
        return;
      }
      if (e.key === "Escape") {
        setSelectedIdx(null);
        setShowBlankMenu(false);
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedIdx !== null) {
        e.preventDefault();
        handleDelete(selectedIdx);
        return;
      }
      if (selectedIdx !== null && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        handleMutate(
          selectedIdx,
          el => {
            const lx = Number.parseFloat(el.style.left) || 0;
            const ly = Number.parseFloat(el.style.top) || 0;
            if (e.key === "ArrowLeft") el.style.left = `${lx - step}px`;
            if (e.key === "ArrowRight") el.style.left = `${lx + step}px`;
            if (e.key === "ArrowUp") el.style.top = `${ly - step}px`;
            if (e.key === "ArrowDown") el.style.top = `${ly + step}px`;
          },
          true
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDelete, handleDuplicate, handleMutate, handleRedo, handleUndo, selectedIdx]);

  const handleCreateBlankPoster = (preset: BlankPosterFormatPreset) => {
    const id = nextElementUid("custom-poster");
    const count = customPosters.length + 1;
    const item: EventPosterItem = {
      id,
      code: `C${count}`,
      name: `Blank ${preset.formatLabel}`,
      fullLabel: `Custom ${count}. ${preset.label}`,
      category: "Celebrations",
      formatLabel: preset.formatLabel,
      width: preset.width,
      height: preset.height,
      background: "#110d12",
      photoSlotsCount: 0,
      innerHtml: `<div style="position:absolute;left:${Math.round(preset.width * 0.1)}px;top:${Math.round(preset.height * 0.36)}px;width:${Math.round(preset.width * 0.8)}px;font-family:'Bodoni Moda',serif;font-size:${Math.round(preset.width * 0.12)}px;line-height:1.05;text-align:center;color:#f5ede0;">YOUR TITLE</div>`
    };
    const nextList = [item, ...customPosters];
    setCustomPosters(nextList);
    try {
      localStorage.setItem(CUSTOM_POSTERS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
    setSelectedId(id);
    setSelectedIdx(0);
    setShowBlankMenu(false);
    setLeftTab("elements");
    setRightTab("style");
    setStatus(`Created blank ${preset.width} × ${preset.height} poster — add elements, photos & layers.`);
  };

  const handleDeleteCustomPoster = (id: string) => {
    const nextList = customPosters.filter(p => p.id !== id);
    setCustomPosters(nextList);
    try {
      localStorage.setItem(CUSTOM_POSTERS_KEY, JSON.stringify(nextList));
      localStorage.removeItem(`${STORAGE_PREFIX}${id}`);
    } catch {
      // ignore
    }
    if (selectedId === id) setSelectedId(EVENT_POSTERS_20[0].id);
    setStatus("Deleted custom poster.");
  };

  const insertQuickLayer = (kind: "text" | "photo" | "box" | "arch" | "circle" | "glass" | "line") => {
    const w = activePoster.width;
    const h = activePoster.height;
    let html = "";
    if (kind === "text") {
      const tw = Math.round(w * 0.72);
      html = `<div style="position:absolute;left:${Math.round((w - tw) / 2)}px;top:${Math.round(h * 0.42)}px;width:${tw}px;font-family:'Bodoni Moda',serif;font-size:${Math.round(w * 0.095)}px;line-height:1.05;letter-spacing:0px;text-align:center;color:#ffffff;">Headline Text</div>`;
    } else if (kind === "photo") {
      const pw = Math.round(w * 0.56);
      const ph = Math.round(h * 0.48);
      html = `<div data-picture-slot style="position:absolute;left:${Math.round((w - pw) / 2)}px;top:${Math.round((h - ph) / 2)}px;width:${pw}px;height:${ph}px;box-sizing:border-box;overflow:hidden;border-radius:16px;background:linear-gradient(155deg,#5a4b52,#241c21);display:flex;align-items:center;justify-content:center;font:20px 'Montserrat',sans-serif;letter-spacing:2px;color:#fff;">Photo slot</div>`;
    } else if (kind === "box") {
      const bw = Math.round(w * 0.5);
      const bh = Math.round(h * 0.22);
      html = `<div style="position:absolute;left:${Math.round((w - bw) / 2)}px;top:${Math.round((h - bh) / 2)}px;width:${bw}px;height:${bh}px;box-sizing:border-box;background:#c4122f;border-radius:12px;"></div>`;
    } else if (kind === "arch") {
      const aw = Math.round(w * 0.48);
      const ah = Math.round(h * 0.56);
      html = `<div data-picture-slot style="position:absolute;left:${Math.round((w - aw) / 2)}px;top:${Math.round(h * 0.14)}px;width:${aw}px;height:${ah}px;box-sizing:border-box;overflow:hidden;border-radius:${Math.round(aw / 2)}px ${Math.round(aw / 2)}px 0 0;border:4px solid #e3c173;background:linear-gradient(180deg,#6e655f,#2c2623);display:flex;align-items:center;justify-content:center;font:18px 'Montserrat',sans-serif;letter-spacing:3px;color:#fff;">Arch photo</div>`;
    } else if (kind === "circle") {
      const cs = Math.round(Math.min(w, h) * 0.34);
      html = `<div style="position:absolute;left:${Math.round((w - cs) / 2)}px;top:${Math.round((h - cs) / 2)}px;width:${cs}px;height:${cs}px;border-radius:50%;background:#e3c173;"></div>`;
    } else if (kind === "glass") {
      const gw = Math.round(w * 0.78);
      const gh = Math.round(h * 0.26);
      html = `<div style="position:absolute;left:${Math.round((w - gw) / 2)}px;top:${Math.round(h * 0.64)}px;width:${gw}px;height:${gh}px;box-sizing:border-box;border-radius:36px;background:rgba(255,255,255,0.34);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border:2px solid rgba(255,255,255,0.75);box-shadow:0 24px 50px rgba(0,0,0,0.28);"></div>`;
    } else if (kind === "line") {
      const lw = Math.round(w * 0.65);
      html = `<div style="position:absolute;left:${Math.round((w - lw) / 2)}px;top:${Math.round(h * 0.5)}px;width:${lw}px;height:3px;background:#e3c173;"></div>`;
    }
    const res = appendPosterLayer(activeHtml, html);
    commitHtml(res.html);
    setSelectedIdx(res.nextIdx);
    setRightTab("style");
    setStatus(`Added ${kind} layer.`);
  };

  const insertLibraryElement = (elId: string) => {
    const def = POSTER_ELEMENTS_LIBRARY.find(e => e.id === elId);
    if (!def) return;
    const html = def.buildHtml(activePoster.width, activePoster.height, nextElementUid(elId));
    const res = appendPosterLayer(activeHtml, html);
    commitHtml(res.html);
    setSelectedIdx(res.nextIdx);
    setRightTab("style");
    setStatus(`Inserted “${def.name}”. Drag, resize, rotate, or recolor in the inspector.`);
  };

  const injectPhotoIntoSlot = useCallback(
    (slotIdx: number, file: File) => {
      if (!file.type.startsWith("image/")) {
        setStatus("Please choose a PNG, JPG, or WebP image.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        if (!dataUrl) return;
        const nextHtml = mutatePosterLayer(activeHtml, slotIdx, el => {
          el.style.overflow = "hidden";
          el.setAttribute("data-orig-src", dataUrl);
          el.innerHTML = `<img src="${dataUrl}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:50% 35%;display:block;pointer-events:none;" />`;
        });
        commitHtml(nextHtml);
        setSelectedIdx(slotIdx);
        setRightTab("style");
        setStatus(`Placed photo in “${activePoster.name}”. Try Remove Background or Photo Filters →`);
      };
      reader.readAsDataURL(file);
    },
    [activeHtml, activePoster.name, commitHtml]
  );

  const handleRemoveBg = async (slotIdx: number, tolerance: number, softness: number) => {
    const layer = layers.find(l => l.idx === slotIdx);
    if (!layer || !layer.photoSrc) return;
    setRemovingBg(true);
    try {
      const cutout = await removePhotoBackground(layer.photoSrc, { tolerance, softness });
      const nextHtml = mutatePosterLayer(activeHtml, slotIdx, el => {
        if (!el.getAttribute("data-orig-src")) el.setAttribute("data-orig-src", layer.photoSrc);
        el.style.background = "transparent";
        el.style.border = el.style.border || "none";
        const img = el.querySelector("img") as HTMLImageElement | null;
        if (img) img.src = cutout;
      });
      commitHtml(nextHtml);
      setStatus("Background removed locally. Adjust Tolerance/Softness or hit Restore to undo.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not remove background.");
    } finally {
      setRemovingBg(false);
    }
  };

  const handleRestoreOrigPhoto = (slotIdx: number) => {
    handleMutate(
      slotIdx,
      el => {
        const orig = el.getAttribute("data-orig-src");
        const img = el.querySelector("img") as HTMLImageElement | null;
        if (orig && img) img.src = orig;
      },
      true
    );
    setStatus("Restored original photo.");
  };

  const handleRecolorSvg = (idx: number, color: string) => {
    handleMutate(idx, el => recolorSvgLayer(el, color), true);
    setStatus(`Recolored vector layer to ${color}.`);
  };

  const openPhotoPickerForSlot = (slotIdx: number) => {
    pendingPhotoSlotRef.current = slotIdx;
    fileInputRef.current?.click();
  };

  const startMoveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const root = artRef.current;
    if (!root) return;
    const target = e.target as HTMLElement;
    const children = Array.from(root.children) as HTMLElement[];
    const match = children.find(child => child === target || child.contains(target));
    if (!match) {
      setSelectedIdx(null);
      return;
    }
    const idx = children.indexOf(match);
    if (idx < 0) return;
    setSelectedIdx(idx);
    if (match.getAttribute("data-locked") === "true") return;

    const startX = e.clientX;
    const startY = e.clientY;
    const origLeft = Number.parseFloat(match.style.left) || match.offsetLeft || 0;
    const origTop = Number.parseFloat(match.style.top) || match.offsetTop || 0;
    const w = Number.parseFloat(match.style.width) || match.offsetWidth || 0;
    const h = Number.parseFloat(match.style.height) || match.offsetHeight || 0;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / Math.max(0.05, scale);
      const dy = (ev.clientY - startY) / Math.max(0.05, scale);
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
      let nextL = Math.round(origLeft + dx);
      let nextT = Math.round(origTop + dy);
      const centerX = nextL + w / 2;
      const centerY = nextT + h / 2;
      const snapX = Math.abs(centerX - activePoster.width / 2) < 9;
      const snapY = Math.abs(centerY - activePoster.height / 2) < 9;
      if (snapX) nextL = Math.round(activePoster.width / 2 - w / 2);
      if (snapY) nextT = Math.round(activePoster.height / 2 - h / 2);
      setSnapGuides({ cx: snapX, cy: snapY });
      match.style.left = `${nextL}px`;
      match.style.top = `${nextT}px`;
      syncOverlayRect(idx);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setSnapGuides({ cx: false, cy: false });
      if (moved) {
        commitHtml(root.innerHTML);
        setStatus("Moved layer.");
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResizeDrag = (e: React.PointerEvent, handle: HandleKey) => {
    e.stopPropagation();
    const root = artRef.current;
    if (!root || selectedIdx === null) return;
    const el = root.children[selectedIdx] as HTMLElement | undefined;
    if (!el || el.getAttribute("data-locked") === "true") return;

    const startX = e.clientX;
    const startY = e.clientY;
    const origL = Number.parseFloat(el.style.left) || el.offsetLeft || 0;
    const origT = Number.parseFloat(el.style.top) || el.offsetTop || 0;
    const origW = Number.parseFloat(el.style.width) || el.offsetWidth || 80;
    const origH = Number.parseFloat(el.style.height) || el.offsetHeight || 40;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / Math.max(0.05, scale);
      const dy = (ev.clientY - startY) / Math.max(0.05, scale);
      let l = origL;
      let t = origT;
      let w = origW;
      let h = origH;
      if (handle.includes("e")) w = Math.max(20, origW + dx);
      if (handle.includes("s")) h = Math.max(20, origH + dy);
      if (handle.includes("w")) {
        w = Math.max(20, origW - dx);
        l = origL + (origW - w);
      }
      if (handle.includes("n")) {
        h = Math.max(20, origH - dy);
        t = origT + (origH - h);
      }
      el.style.left = `${Math.round(l)}px`;
      el.style.top = `${Math.round(t)}px`;
      el.style.width = `${Math.round(w)}px`;
      el.style.height = `${Math.round(h)}px`;
      syncOverlayRect(selectedIdx);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      commitHtml(root.innerHTML);
      setStatus("Resized layer.");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startRotateDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
    const root = artRef.current;
    if (!root || selectedIdx === null) return;
    const el = root.children[selectedIdx] as HTMLElement | undefined;
    if (!el || el.getAttribute("data-locked") === "true") return;

    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const onMove = (ev: PointerEvent) => {
      let deg = Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);
      if (deg > 180) deg -= 360;
      for (const snap of [0, 45, -45, 90, -90, 180, -180]) {
        if (Math.abs(deg - snap) <= 3) deg = snap;
      }
      el.style.transform = setRotateInTransform(el.style.transform || "", deg);
      syncOverlayRect(selectedIdx);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      commitHtml(root.innerHTML);
      setStatus("Rotated layer.");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleSave = () => {
    const ok = persistPoster(activePoster.id, { bg: activeBg, html: activeHtml });
    setSaveState(ok ? "saved" : "error");
    setStatus(ok ? `Saved “${activePoster.fullLabel}” locally.` : "Storage full — export HTML or PNG to keep your work.");
    setTimeout(() => setSaveState("idle"), 2000);
  };

  const handleReset = () => {
    setSavedMap(prev => {
      const next = { ...prev };
      delete next[activePoster.id];
      return next;
    });
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${activePoster.id}`);
    } catch {
      // ignore
    }
    setSelectedIdx(null);
    setActiveStyle("original");
    setStatus(`Reset “${activePoster.fullLabel}” to original.`);
  };

  const handleExportHtml = () => {
    const html = buildEventPosterStandaloneHtml(activePoster, activeHtml, activeBg);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activePoster.id}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`Exported ${activePoster.id}.html`);
  };

  const handleExportPng = async () => {
    setExportingPng(true);
    try {
      const dataUrl = await rasterizeExactHtmlToPngDataUrl({
        innerHtml: activeHtml,
        width: activePoster.width,
        height: activePoster.height,
        background: activeBg,
        transparent: false
      });
      if (!dataUrl) {
        setStatus("Could not rasterize PNG — try HTML export.");
        return;
      }
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${activePoster.id}.png`;
      a.click();
      setStatus(`Exported ${activePoster.width}×${activePoster.height} PNG.`);
    } finally {
      setExportingPng(false);
    }
  };

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(buildEventPosterStandaloneHtml(activePoster, activeHtml, activeBg));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      setStatus("Copied standalone HTML to clipboard.");
    } catch {
      setStatus("Clipboard copy blocked by browser.");
    }
  };

  const handleSendToLive = async () => {
    setSendingLive(true);
    try {
      const dataUrl = await rasterizeExactHtmlToPngDataUrl({
        innerHtml: activeHtml,
        width: activePoster.width,
        height: activePoster.height,
        background: activeBg,
        transparent: false
      });
      pushExactOverlayToLiveStudio(
        {
          id: activePoster.id,
          name: activePoster.fullLabel,
          dataUrl: dataUrl ?? undefined,
          rawHtml: activeHtml,
          background: activeBg,
          width: activePoster.width,
          height: activePoster.height,
          transparent: false
        },
        { onNavigate: () => router.push("/live?graphics=1") }
      );
    } finally {
      setSendingLive(false);
    }
  };

  const filteredPosters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPosters.filter(item => {
      const itemIsCustom = customPosters.some(c => c.id === item.id);
      if (category === "Custom" && !itemIsCustom) return false;
      if (category !== "All" && category !== "Custom" && item.category !== category) return false;
      if (!q) return true;
      return item.fullLabel.toLowerCase().includes(q) || item.category.toLowerCase().includes(q) || item.formatLabel.toLowerCase().includes(q);
    });
  }, [allPosters, category, customPosters, query]);

  const filteredElements = useMemo(() => {
    const q = elQuery.trim().toLowerCase();
    return POSTER_ELEMENTS_LIBRARY.filter(el => {
      if (elCategory !== "All" && el.category !== elCategory) return false;
      if (!q) return true;
      return el.name.toLowerCase().includes(q) || el.category.toLowerCase().includes(q);
    });
  }, [elCategory, elQuery]);

  const stylePresets = useMemo<Array<{ id: PosterStylePresetId; label: string; state: SavedPosterState }>>(
    () => [
      { id: "original", label: "Original", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "original") },
      { id: "modern", label: "Modern", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "modern") },
      { id: "red", label: "Red bold", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "red") },
      { id: "gold", label: "Gold", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "gold") }
    ],
    [activeHtml, activePoster.background, activePoster.innerHtml]
  );

  const photoSlots = layers.filter(l => l.kind === "photo");
  const textSlots = layers.filter(l => l.kind === "text");

  const handlePositions: Array<{ key: HandleKey; style: React.CSSProperties; cursor: string }> = [
    { key: "nw", style: { left: -6, top: -6 }, cursor: "nwse-resize" },
    { key: "n", style: { left: "50%", top: -6, transform: "translateX(-50%)" }, cursor: "ns-resize" },
    { key: "ne", style: { right: -6, top: -6 }, cursor: "nesw-resize" },
    { key: "e", style: { right: -6, top: "50%", transform: "translateY(-50%)" }, cursor: "ew-resize" },
    { key: "se", style: { right: -6, bottom: -6 }, cursor: "nwse-resize" },
    { key: "s", style: { left: "50%", bottom: -6, transform: "translateX(-50%)" }, cursor: "ns-resize" },
    { key: "sw", style: { left: -6, bottom: -6 }, cursor: "nesw-resize" },
    { key: "w", style: { left: -6, top: "50%", transform: "translateY(-50%)" }, cursor: "ew-resize" }
  ];

  const layerIcon = (kind: ParsedLayer["kind"]) => {
    if (kind === "text") return <Type className="h-3.5 w-3.5 text-[#ff8a97]" />;
    if (kind === "photo") return <ImageIcon className="h-3.5 w-3.5 text-[#7ee2a8]" />;
    if (kind === "svg") return <Sparkles className="h-3.5 w-3.5 text-[#e3c173]" />;
    return <Square className="h-3.5 w-3.5 text-[#b3aab6]" />;
  };

  return (
    <div className="flex h-[calc(100vh-118px)] min-h-[650px] flex-col gap-2 overflow-hidden text-[#fbf9fc]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={e => {
          const file = e.target.files?.[0];
          const slotIdx = pendingPhotoSlotRef.current;
          e.currentTarget.value = "";
          if (file && slotIdx !== null) injectPhotoIntoSlot(slotIdx, file);
        }}
      />

      {/* Top Glass Action Bar */}
      <div className="glass-panel relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-[18px] px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowBlankMenu(v => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-3 text-[11.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_18px_-6px_rgba(224,32,58,0.55)] hover:brightness-110 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Blank
            </button>
            {showBlankMenu && (
              <div className="absolute left-0 top-10 z-50 w-64 space-y-1 rounded-[18px] border border-white/[0.14] bg-[rgba(20,11,16,0.95)] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#b3aab6]">New Blank Poster</div>
                {BLANK_POSTER_FORMATS.map(fmt => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => handleCreateBlankPoster(fmt)}
                    className="flex w-full items-center justify-between rounded-[11px] px-2.5 py-2 text-left transition hover:bg-white/[0.09] cursor-pointer"
                  >
                    <div>
                      <div className="text-[11.5px] font-medium text-white">{fmt.label}</div>
                      <div className="text-[10px] text-[#9a909e]">{fmt.desc}</div>
                    </div>
                    <span className="font-mono text-[9.5px] text-[#b3aab6]">{fmt.width}×{fmt.height}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="text-[13px] font-semibold tracking-[-0.015em] text-white">{activePoster.fullLabel}</span>
          <span className="font-mono text-[11px] text-[#b3aab6]">{activePoster.width}×{activePoster.height}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={handleUndo} disabled={!past.some(h => h.id === activePoster.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-[#b3aab6] hover:text-white disabled:opacity-30 cursor-pointer" title="Undo (Ctrl+Z)" aria-label="Undo">
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={handleRedo} disabled={!future.some(h => h.id === activePoster.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-[#b3aab6] hover:text-white disabled:opacity-30 cursor-pointer" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium cursor-pointer ${
              saveState === "saved" ? "border-[#34d373]/50 bg-[#34d373]/20 text-[#6ee7a0]" : "border-white/[0.12] bg-white/[0.06] text-[#fbf9fc] hover:bg-white/[0.12]"
            }`}
          >
            {saveState === "saved" ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {saveState === "saved" ? "Saved" : "Save"}
          </button>
          {isCustomActive ? (
            <button type="button" onClick={() => handleDeleteCustomPoster(activePoster.id)} className="inline-flex h-8 items-center gap-1 rounded-full border border-[#ff5468]/35 bg-[#ff5468]/10 px-3 text-[11.5px] text-[#ff8a97] hover:bg-[#ff5468]/20 cursor-pointer">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          ) : (
            <button type="button" onClick={handleReset} className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] text-[#fbf9fc] hover:bg-white/[0.12] cursor-pointer">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          )}
          <button type="button" onClick={() => void handleCopyHtml()} className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] text-[#fbf9fc] hover:bg-white/[0.12] cursor-pointer">
            {copied ? <Check className="h-3.5 w-3.5 text-[#34d373]" /> : <Copy className="h-3.5 w-3.5" />} Copy
          </button>
          <button type="button" onClick={handleExportHtml} className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-white hover:bg-white/[0.12] cursor-pointer">
            <Download className="h-3.5 w-3.5" /> HTML
          </button>
          <button type="button" disabled={exportingPng} onClick={() => void handleExportPng()} className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.08] px-3 text-[11.5px] font-medium text-white hover:bg-white/[0.15] disabled:opacity-50 cursor-pointer">
            <Download className="h-3.5 w-3.5" /> {exportingPng ? "PNG…" : "PNG"}
          </button>
          <button
            type="button"
            disabled={sendingLive}
            onClick={() => void handleSendToLive()}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-3.5 text-[11.5px] font-semibold text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5" /> {sendingLive ? "Sending…" : "Send to Live"}
          </button>
        </div>
      </div>

      {/* 3-Column Freeform Builder Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 xl:grid-cols-[316px_minmax(0,1fr)_312px]">
        {/* LEFT PANEL: Layers | Elements | Fields | Posters */}
        <aside className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] p-3">
          <div className="mb-3 grid grid-cols-4 gap-0.5 rounded-full border border-white/[0.10] bg-black/30 p-1">
            {(
              [
                ["layers", "Layers"],
                ["elements", "Elements"],
                ["fields", "Fields"],
                ["posters", "Posters"]
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLeftTab(id)}
                className={`h-7 rounded-full text-[10.5px] font-medium transition cursor-pointer ${
                  leftTab === id ? "bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-white" : "text-[#b3aab6] hover:text-white"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* LAYERS PANEL (Real Z-order, Hide, Lock, Duplicate, Delete) */}
          {leftTab === "layers" && (
            <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
              <div className="flex items-center justify-between px-1 pb-1 text-[10.5px] text-[#b3aab6]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Layers className="h-3.5 w-3.5 text-[#ff5468]" /> {layers.length} layers (top first)
                </span>
              </div>
              {[...layers].reverse().map(layer => {
                const isSel = selectedIdx === layer.idx;
                return (
                  <div
                    key={layer.idx}
                    onClick={() => {
                      setSelectedIdx(layer.idx);
                      setRightTab("style");
                    }}
                    className={`group flex items-center gap-1.5 rounded-[12px] border px-2 py-1.5 transition cursor-pointer ${
                      isSel
                        ? "border-[#ff5468]/60 bg-[#c4122f]/20 text-white"
                        : "border-white/[0.07] bg-white/[0.03] text-[#d8cedb] hover:border-white/[0.16]"
                    } ${!layer.visible ? "opacity-45" : ""}`}
                  >
                    {layerIcon(layer.kind)}
                    <span className="min-w-0 flex-1 truncate text-[11px] font-medium">{layer.label}</span>
                    <button
                      type="button"
                      title="Bring Forward"
                      onClick={e => { e.stopPropagation(); handleReorder(layer.idx, "up"); }}
                      className="rounded p-0.5 text-[#9a909e] hover:bg-white/[0.12] hover:text-white cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Send Backward"
                      onClick={e => { e.stopPropagation(); handleReorder(layer.idx, "down"); }}
                      className="rounded p-0.5 text-[#9a909e] hover:bg-white/[0.12] hover:text-white cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title={layer.visible ? "Hide" : "Show"}
                      onClick={e => {
                        e.stopPropagation();
                        handleMutate(layer.idx, el => {
                          if (layer.visible) {
                            el.setAttribute("data-hidden", "true");
                            el.style.display = "none";
                          } else {
                            el.removeAttribute("data-hidden");
                            el.style.display = layer.kind === "photo" ? "flex" : "block";
                          }
                        }, true);
                      }}
                      className="rounded p-0.5 text-[#9a909e] hover:bg-white/[0.12] hover:text-white cursor-pointer"
                    >
                      {layer.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      title={layer.locked ? "Unlock" : "Lock"}
                      onClick={e => {
                        e.stopPropagation();
                        handleMutate(layer.idx, el => {
                          if (layer.locked) el.removeAttribute("data-locked");
                          else el.setAttribute("data-locked", "true");
                        }, true);
                      }}
                      className="rounded p-0.5 text-[#9a909e] hover:bg-white/[0.12] hover:text-white cursor-pointer"
                    >
                      {layer.locked ? <Lock className="h-3 w-3 text-[#ff8a97]" /> : <Unlock className="h-3 w-3" />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ELEMENTS & DECORATIVE SVG LIBRARY */}
          {leftTab === "elements" && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9a909e]" />
                <input
                  value={elQuery}
                  onChange={e => setElQuery(e.target.value)}
                  placeholder="Search SVGs, frames, effects…"
                  className="h-8 w-full rounded-full border border-white/[0.11] bg-black/35 pl-8 pr-3 text-[11px] text-white placeholder:text-[#7f7682] outline-none"
                />
              </div>
              <div className="mb-2 flex flex-wrap gap-1">
                {ELEMENT_CATEGORIES.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setElCategory(c)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                      elCategory === c ? "bg-white/[0.16] text-white" : "text-[#b3aab6] hover:bg-white/[0.07]"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="grid flex-1 grid-cols-2 content-start gap-2 overflow-y-auto pr-0.5">
                {filteredElements.map(def => (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => insertLibraryElement(def.id)}
                    className="group overflow-hidden rounded-[14px] border border-white/[0.09] bg-white/[0.03] p-1.5 text-left transition hover:border-[#ff5468]/60 hover:bg-white/[0.07] cursor-pointer"
                  >
                    <div
                      className="flex h-20 w-full items-center justify-center overflow-hidden rounded-[10px]"
                      style={{ background: def.previewBg }}
                      dangerouslySetInnerHTML={{ __html: def.previewHtml }}
                    />
                    <div className="mt-1 truncate px-0.5 text-[10.5px] font-medium text-[#fbf9fc]">{def.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* QUICK FORM FIELDS */}
          {leftTab === "fields" && (
            <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
              {textSlots.map((slot, i) => (
                <label key={slot.idx} className="flex flex-col gap-1 text-[11px] text-[#b3aab6]">
                  <span>{i === 0 ? "Headline" : i === 1 ? "Subline / Details" : `Text ${i + 1}`}</span>
                  <textarea
                    rows={slot.text.includes("\n") || slot.text.length > 36 ? 2 : 1}
                    value={slot.text}
                    onFocus={() => setSelectedIdx(slot.idx)}
                    onChange={e => {
                      const val = e.target.value;
                      handleMutate(
                        slot.idx,
                        el => {
                          el.innerHTML = val.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
                        },
                        false
                      );
                    }}
                    className="w-full rounded-[10px] border border-white/[0.11] bg-black/35 px-2.5 py-1.5 text-[11.5px] text-white outline-none focus:border-[#ff5468]/60"
                  />
                </label>
              ))}
              {photoSlots.map(ps => (
                <button
                  key={ps.idx}
                  type="button"
                  onClick={() => openPhotoPickerForSlot(ps.idx)}
                  className="flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-full border border-dashed border-[#3fbf74] bg-[#12241a]/80 px-3 text-[11.5px] font-medium text-[#7ee2a8] hover:bg-[#193324] cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4 shrink-0" />
                  <span className="truncate">{ps.hasPhoto ? `Replace ${ps.label}` : `Upload ${ps.label}`}</span>
                </button>
              ))}
            </div>
          )}

          {/* POSTERS BROWSER (127 Templates + Custom Blank Posters) */}
          {leftTab === "posters" && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9a909e]" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={`Search ${allPosters.length} posters…`}
                  className="h-8 w-full rounded-full border border-white/[0.11] bg-black/35 pl-8 pr-3 text-[11px] text-white placeholder:text-[#7f7682] outline-none"
                />
              </div>
              <div className="mb-2 flex flex-wrap gap-1">
                {EVENT_POSTER_CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                      category === cat ? "bg-white/[0.16] text-white" : "text-[#b3aab6] hover:bg-white/[0.07]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
                {filteredPosters.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setSelectedIdx(null);
                      setActiveStyle("original");
                      setLeftTab("layers");
                      setStatus(`Opened ${item.fullLabel}`);
                    }}
                    className={`block w-full overflow-hidden rounded-[14px] border p-1.5 text-left transition cursor-pointer ${
                      item.id === activePoster.id ? "border-[#ff5468]/65 bg-[#c4122f]/18" : "border-white/[0.08] bg-white/[0.03] hover:border-white/[0.18]"
                    }`}
                  >
                    <EventPosterPreview
                      item={item}
                      backgroundOverride={savedMap[item.id]?.bg}
                      innerHtmlOverride={savedMap[item.id]?.html}
                      className="max-h-36 w-full rounded-[10px] bg-black/30"
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[11px] font-medium text-[#fbf9fc]">{item.fullLabel}</span>
                      <span className="shrink-0 font-mono text-[9.5px] text-[#9a909e]">{item.formatLabel}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* CENTER STAGE: Quick Insert Toolbar + Interactive Canvas with Resize/Rotate Handles & Snap Guides */}
        <main className="glass-panel relative flex h-full min-h-0 flex-col overflow-hidden rounded-[20px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ["text", "Text", Type],
                  ["photo", "Photo", ImagePlus],
                  ["box", "Box", Square],
                  ["arch", "Arch", Sparkles],
                  ["circle", "Circle", Circle],
                  ["glass", "Glass", Layers],
                  ["line", "Line", Minus]
                ] as const
              ).map(([kind, label, Icon]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => insertQuickLayer(kind)}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-white/[0.10] bg-white/[0.05] px-2.5 text-[10.5px] font-medium text-[#fbf9fc] hover:bg-white/[0.13] cursor-pointer"
                >
                  <Icon className="h-3 w-3 text-[#ff8a97]" /> {label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[10px] text-[#b3aab6]">Fit · {Math.round(scale * 100)}%</span>
          </div>

          <div
            ref={fitRef}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (!file) return;
              const targetIdx =
                (selectedIdx !== null && layers[selectedIdx]?.kind === "photo" ? selectedIdx : photoSlots[0]?.idx) ?? null;
              if (targetIdx !== null) injectPhotoIntoSlot(targetIdx, file);
            }}
            onClick={e => {
              if (e.target === e.currentTarget) setSelectedIdx(null);
            }}
            className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black/50 p-6"
          >
            {/* Scaled Artboard Wrapper */}
            <div
              className="relative shrink-0"
              style={{
                width: activePoster.width * scale,
                height: activePoster.height * scale
              }}
            >
              {/* Actual Exportable Poster DOM (kept spotless without editor handles!) */}
              <div
                ref={artRef}
                data-poster-artboard="true"
                onPointerDown={startMoveDrag}
                onDoubleClick={() => {
                  if (selectedIdx !== null && layers[selectedIdx]?.kind === "photo") {
                    openPhotoPickerForSlot(selectedIdx);
                  }
                }}
                className="relative overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.75)] ring-1 ring-white/15"
                style={{
                  width: activePoster.width,
                  height: activePoster.height,
                  background: activeBg,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                  cursor: "move"
                }}
                dangerouslySetInnerHTML={{ __html: activeHtml }}
              />

              {/* Smart Center Snap Guides */}
              {snapGuides.cx && (
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-[#ff5468] shadow-[0_0_8px_#ff5468]" />
              )}
              {snapGuides.cy && (
                <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-[#ff5468] shadow-[0_0_8px_#ff5468]" />
              )}

              {/* Live Selection Box + 8-Point Resize Handles + Rotation Handle */}
              {overlayRect && selectedLayer && !selectedLayer.locked && (
                <div
                  className="pointer-events-none absolute border-[1.5px] border-[#ff5468]"
                  style={{
                    left: overlayRect.left * scale,
                    top: overlayRect.top * scale,
                    width: Math.max(12, overlayRect.width * scale),
                    height: Math.max(12, overlayRect.height * scale),
                    transform: `rotate(${overlayRect.rotate}deg)`,
                    transformOrigin: "center center"
                  }}
                >
                  {/* Rotation stem & knob */}
                  <div className="pointer-events-none absolute left-1/2 -top-6 h-6 w-px -translate-x-1/2 bg-[#ff5468]" />
                  <button
                    type="button"
                    title="Drag to rotate"
                    onPointerDown={startRotateDrag}
                    className="pointer-events-auto absolute left-1/2 -top-8 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full border border-white bg-[#c4122f] text-[10px] font-bold text-white shadow cursor-grab active:cursor-grabbing"
                  >
                    ↻
                  </button>
                  {/* 8 Resize handles */}
                  {handlePositions.map(h => (
                    <div
                      key={h.key}
                      onPointerDown={e => startResizeDrag(e, h.key)}
                      className="pointer-events-auto absolute h-3 w-3 rounded-full border-[1.5px] border-[#c4122f] bg-white shadow"
                      style={{ ...h.style, cursor: h.cursor }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.08] px-3.5 py-1 text-[10.5px] text-[#b3aab6]">
            <span className="truncate">{status}</span>
            <span className="hidden shrink-0 font-mono text-[9.5px] text-[#7f7682] sm:inline">Double-click photo to replace · Arrows nudge · Ctrl+D dup · Del remove</span>
          </div>
        </main>

        {/* RIGHT PANEL: Pro Style Inspector | Quick Style Presets */}
        <aside className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] p-3">
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-full border border-white/[0.10] bg-black/30 p-1">
            <button
              type="button"
              onClick={() => setRightTab("style")}
              className={`h-7 rounded-full text-[11px] font-medium transition cursor-pointer ${
                rightTab === "style" ? "bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-white" : "text-[#b3aab6] hover:text-white"
              }`}
            >
              Inspector
            </button>
            <button
              type="button"
              onClick={() => setRightTab("presets")}
              className={`h-7 rounded-full text-[11px] font-medium transition cursor-pointer ${
                rightTab === "presets" ? "bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-white" : "text-[#b3aab6] hover:text-white"
              }`}
            >
              Style Presets
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pr-0.5">
            {rightTab === "style" ? (
              <PosterInspectorPanel
                selected={selectedLayer}
                activeBg={activeBg}
                onChangeBg={(bg, commit = true) => {
                  if (commit) commitHtml(activeHtml, bg);
                  else persistPoster(activePoster.id, { bg, html: activeHtml });
                }}
                onMutate={handleMutate}
                onReorder={handleReorder}
                onDuplicate={handleDuplicate}
                onDelete={handleDelete}
                onUploadPhoto={openPhotoPickerForSlot}
                onRemoveBg={handleRemoveBg}
                onRestoreOrigPhoto={handleRestoreOrigPhoto}
                removingBg={removingBg}
                onRecolorSvg={handleRecolorSvg}
                onClearSelection={() => setSelectedIdx(null)}
              />
            ) : (
              <div className="space-y-2.5">
                <h2 className="text-[12.5px] font-semibold text-white">One-Click Theme Presets</h2>
                <div className="grid grid-cols-2 gap-2">
                  {stylePresets.map(preset => {
                    const isSelected = activeStyle === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setActiveStyle(preset.id);
                          commitHtml(preset.state.html, preset.state.bg);
                          setStatus(`Applied “${preset.label}” preset.`);
                        }}
                        className={`flex flex-col items-center gap-1.5 rounded-[14px] border p-2 transition cursor-pointer ${
                          isSelected ? "border-[#ff5468] bg-[#c4122f]/20" : "border-white/[0.09] bg-white/[0.03] hover:border-white/[0.22]"
                        }`}
                      >
                        <EventPosterPreview
                          item={activePoster}
                          backgroundOverride={preset.state.bg}
                          innerHtmlOverride={preset.state.html}
                          className="h-[140px] w-full rounded-[8px] shadow-md"
                        />
                        <span className={`text-[11px] font-medium ${isSelected ? "text-white" : "text-[#d8cedb]"}`}>
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
