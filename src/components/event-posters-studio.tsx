"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  Copy,
  Download,
  ImagePlus,
  Radio,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Undo2
} from "lucide-react";
import {
  buildEventPosterStandaloneHtml,
  EVENT_POSTERS_20,
  EVENT_POSTERS_GOOGLE_FONTS_URL,
  type EventPosterItem
} from "@/lib/event-posters-20";
import { pushExactOverlayToLiveStudio, rasterizeExactHtmlToPngDataUrl } from "@/lib/send-to-live-studio";

const EVENT_POSTER_FONTS = [
  "Anton",
  "Bodoni Moda",
  "Playfair Display",
  "Bebas Neue",
  "DM Serif Display",
  "Syne",
  "Italiana",
  "Caveat",
  "Archivo Black",
  "Archivo",
  "Cormorant Garamond",
  "Space Mono",
  "Cinzel",
  "Shrikhand",
  "Monoton",
  "Bangers",
  "Pinyon Script",
  "Marcellus",
  "Great Vibes",
  "Monsieur La Doulaise",
  "Tenor Sans",
  "Unbounded",
  "Fraunces",
  "Inter",
  "Montserrat",
  "DM Sans"
] as const;

const EVENT_POSTER_CATEGORIES = [
  "All",
  "Music & Nightlife",
  "Celebrations",
  "Community & Faith",
  "Business & Sports",
  "Stories"
] as const;

type SavedPosterState = { bg: string; html: string };

const STORAGE_PREFIX = "drix_event_poster_v1:";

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

function toHexColor(val: string | undefined | null, fallback = "#111111"): string {
  if (!val) return fallback;
  const s = val.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  const rgb = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    return "#" + [rgb[1], rgb[2], rgb[3]].map(n => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0")).join("");
  }
  return fallback;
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

type EditableSlot = {
  idx: number;
  kind: "photo" | "text" | "shape";
  label: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  bg: string;
  textAlign: "left" | "center" | "right";
  left: number;
  top: number;
  hasPhoto: boolean;
};

function parsePosterHtml(html: string): EditableSlot[] {
  if (typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const children = Array.from(doc.body.children) as HTMLElement[];
  const slots: EditableSlot[] = [];
  children.forEach((el, idx) => {
    const isPhoto = el.hasAttribute("data-picture-slot");
    const plain = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    const s = el.style;
    const kind: EditableSlot["kind"] = isPhoto ? "photo" : plain ? "text" : "shape";
    const label = isPhoto
      ? `Photo Slot${plain ? ` (${plain})` : ""}`
      : plain
      ? plain.length > 22
        ? `${plain.slice(0, 22)}…`
        : plain
      : `Shape ${idx + 1}`;
    slots.push({
      idx,
      kind,
      label,
      text: el.innerHTML.replace(/<br\s*\/?>/gi, "\n").replace(/<img[^>]*>/gi, "").replace(/&amp;/g, "&"),
      fontFamily: (s.fontFamily || "Archivo").replace(/['"]/g, "").split(",")[0].trim(),
      fontSize: Number.parseFloat(s.fontSize) || 40,
      color: s.color || "#ffffff",
      bg: s.backgroundColor || s.background || "transparent",
      textAlign: (s.textAlign as "left" | "center" | "right") || "left",
      left: Number.parseFloat(s.left) || 0,
      top: Number.parseFloat(s.top) || 0,
      hasPhoto: Boolean(el.querySelector("img"))
    });
  });
  return slots;
}

function mutatePosterHtml(html: string, idx: number, mutator: (el: HTMLElement) => void): string {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}</body>`, "text/html");
  const target = doc.body.children[idx] as HTMLElement | undefined;
  if (!target) return html;
  mutator(target);
  return doc.body.innerHTML;
}

type PosterStylePresetId = "original" | "modern" | "red" | "gold";

function applyPosterStylePreset(
  currentHtml: string,
  originalHtml: string,
  originalBg: string,
  preset: PosterStylePresetId
): SavedPosterState {
  if (typeof DOMParser === "undefined") {
    return { bg: originalBg, html: currentHtml };
  }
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
      ? {
          bg: "#f3ede2",
          headline: "#c41e2a",
          body: "#1d1a18",
          accentBg: "#c41e2a",
          accentText: "#ffffff",
          photoBg: "#d8cdbb",
          photoColor: "#4a4036",
          fontOverride: ""
        }
      : preset === "red"
      ? {
          bg: "#c41e2a",
          headline: "#fff3dc",
          body: "#ffffff",
          accentBg: "#7f121b",
          accentText: "#fff3dc",
          photoBg: "#7f121b",
          photoColor: "#ffffff",
          fontOverride: ""
        }
      : {
          bg: "#110d0c",
          headline: "#f4e6c3",
          body: "#e8d9b5",
          accentBg: "#2a201c",
          accentText: "#c9a45c",
          photoBg: "#2a201c",
          photoColor: "#d8c49a",
          fontOverride: "'Playfair Display', Georgia, serif"
        };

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

    // Reset preset-only border/font before applying the new style
    if (orig) {
      el.style.border = orig.style.border;
      el.style.fontFamily = orig.style.fontFamily;
    }

    if (isPhoto) {
      if (!hasImg) {
        el.style.background = theme.photoBg;
        el.style.color = theme.photoColor;
      }
      if (preset === "gold") {
        el.style.border = "2px solid #c9a45c";
      }
      return;
    }

    if (!plain) {
      const bg = (orig ? orig.style.backgroundColor || orig.style.background : el.style.backgroundColor || el.style.background);
      if (bg && bg !== "transparent" && bg !== "none") {
        el.style.background = theme.accentBg;
      }
      if (orig?.style.border && orig.style.border !== "none") {
        el.style.borderColor = preset === "gold" ? "#c9a45c" : theme.accentBg;
      }
      return;
    }

    const isHeadline = fs > 0 && fs >= maxFont * 0.72;
    el.style.color = isHeadline ? theme.headline : theme.body;
    if (theme.fontOverride && isHeadline) {
      el.style.fontFamily = theme.fontOverride;
    }
  });

  return { bg: theme.bg, html: doc.body.innerHTML };
}

export function EventPostersStudio({ initialItemId }: { initialItemId?: string }) {
  const router = useRouter();
  useEffect(ensureEventPosterFonts, []);

  const [category, setCategory] = useState<(typeof EVENT_POSTER_CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(() =>
    initialItemId && EVENT_POSTERS_20.some(p => p.id === initialItemId)
      ? initialItemId
      : EVENT_POSTERS_20[0].id
  );
  const [savedMap, setSavedMap] = useState<Record<string, SavedPosterState>>({});
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [past, setPast] = useState<Array<{ id: string; bg: string; html: string }>>([]);
  const [future, setFuture] = useState<Array<{ id: string; bg: string; html: string }>>([]);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const [sendingLive, setSendingLive] = useState(false);
  const [leftTab, setLeftTab] = useState<"form" | "posters">("form");
  const [activeStyle, setActiveStyle] = useState<PosterStylePresetId>("original");
  const [status, setStatus] = useState("Fill in your poster on the left, pick a style on the right, or click any element directly.");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingPhotoSlotRef = useRef<number | null>(null);

  useEffect(() => {
    const loaded: Record<string, SavedPosterState> = {};
    try {
      for (const p of EVENT_POSTERS_20) {
        const raw = localStorage.getItem(`${STORAGE_PREFIX}${p.id}`);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedPosterState;
          if (parsed && typeof parsed.html === "string") loaded[p.id] = parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    setSavedMap(loaded);
  }, []);

  useEffect(() => {
    if (initialItemId && EVENT_POSTERS_20.some(p => p.id === initialItemId)) {
      setSelectedId(initialItemId);
      setSelectedIdx(null);
    }
  }, [initialItemId]);

  const activePoster = useMemo(
    () => EVENT_POSTERS_20.find(p => p.id === selectedId) ?? EVENT_POSTERS_20[0],
    [selectedId]
  );

  const activeBg = savedMap[activePoster.id]?.bg ?? activePoster.background;
  const activeHtml = savedMap[activePoster.id]?.html ?? activePoster.innerHtml;

  const { ref: fitRef, scale } = useScaledBox(activePoster.width, activePoster.height);
  const artRef = useRef<HTMLDivElement>(null);

  const slots = useMemo(() => parsePosterHtml(activeHtml), [activeHtml]);
  const selectedSlot = selectedIdx !== null ? slots.find(s => s.idx === selectedIdx) ?? null : null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EVENT_POSTERS_20.filter(item => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      return item.fullLabel.toLowerCase().includes(q) || item.category.toLowerCase().includes(q) || item.formatLabel.toLowerCase().includes(q);
    });
  }, [category, query]);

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
      setPast(prev => [...prev.slice(-24), { id: activePoster.id, bg: activeBg, html: activeHtml }]);
      setFuture([]);
      persistPoster(activePoster.id, { bg: nextBg ?? activeBg, html: nextHtml });
    },
    [activeBg, activeHtml, activePoster.id, persistPoster]
  );

  const handleSave = () => {
    const ok = persistPoster(activePoster.id, { bg: activeBg, html: activeHtml });
    setSaveState(ok ? "saved" : "error");
    setStatus(ok ? `Saved “${activePoster.fullLabel}” to browser storage.` : "Storage full — use Export HTML to back up.");
    setTimeout(() => setSaveState("idle"), 2000);
  };

  const handleUndo = () => {
    const lastIdx = [...past].reverse().findIndex(h => h.id === activePoster.id);
    if (lastIdx === -1) return;
    const realIdx = past.length - 1 - lastIdx;
    const entry = past[realIdx];
    setFuture(prev => [...prev, { id: activePoster.id, bg: activeBg, html: activeHtml }]);
    setPast(prev => prev.filter((_, i) => i !== realIdx));
    persistPoster(activePoster.id, { bg: entry.bg, html: entry.html });
  };

  const handleRedo = () => {
    const lastIdx = [...future].reverse().findIndex(h => h.id === activePoster.id);
    if (lastIdx === -1) return;
    const realIdx = future.length - 1 - lastIdx;
    const entry = future[realIdx];
    setPast(prev => [...prev, { id: activePoster.id, bg: activeBg, html: activeHtml }]);
    setFuture(prev => prev.filter((_, i) => i !== realIdx));
    persistPoster(activePoster.id, { bg: entry.bg, html: entry.html });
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
    setStatus(`Reset “${activePoster.fullLabel}” to original design.`);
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
        const nextHtml = mutatePosterHtml(activeHtml, slotIdx, el => {
          el.style.overflow = "hidden";
          el.innerHTML = `<img src="${dataUrl}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;" />`;
        });
        commitHtml(nextHtml);
        setSelectedIdx(slotIdx);
        setStatus(`Replaced photo in “${activePoster.name}”.`);
      };
      reader.readAsDataURL(file);
    },
    [activeHtml, activePoster.name, commitHtml]
  );

  const openPhotoPickerForSlot = (slotIdx: number) => {
    pendingPhotoSlotRef.current = slotIdx;
    fileInputRef.current?.click();
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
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
    if (match.hasAttribute("data-picture-slot")) {
      openPhotoPickerForSlot(idx);
    }
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const root = artRef.current;
    if (!root) return;
    const target = e.target as HTMLElement;
    const children = Array.from(root.children) as HTMLElement[];
    const match = children.find(child => child === target || child.contains(target));
    if (!match) return;
    const idx = children.indexOf(match);
    if (idx < 0) return;
    setSelectedIdx(idx);

    const startX = e.clientX;
    const startY = e.clientY;
    const origLeft = Number.parseFloat(match.style.left) || 0;
    const origTop = Number.parseFloat(match.style.top) || 0;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / Math.max(0.05, scale);
      const dy = (ev.clientY - startY) / Math.max(0.05, scale);
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
      match.style.left = `${Math.round(origLeft + dx)}px`;
      match.style.top = `${Math.round(origTop + dy)}px`;
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (moved) {
        commitHtml(root.innerHTML);
        setStatus("Moved element.");
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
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

  const photoSlots = slots.filter(s => s.kind === "photo");
  const textSlots = slots.filter(s => s.kind === "text");

  const stylePresets = useMemo<Array<{ id: PosterStylePresetId; label: string; state: SavedPosterState }>>(() => [
    { id: "original", label: "Original", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "original") },
    { id: "modern", label: "Modern", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "modern") },
    { id: "red", label: "Red bold", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "red") },
    { id: "gold", label: "Gold", state: applyPosterStylePreset(activeHtml, activePoster.innerHtml, activePoster.background, "gold") }
  ], [activeHtml, activePoster.background, activePoster.innerHtml]);

  const handleApplyStyle = (presetId: PosterStylePresetId) => {
    const chosen = stylePresets.find(p => p.id === presetId);
    if (!chosen) return;
    setActiveStyle(presetId);
    commitHtml(chosen.state.html, chosen.state.bg);
    setStatus(`Applied “${chosen.label}” style — all text and photos kept.`);
  };

  return (
    <div className="flex h-[calc(100vh-118px)] min-h-[620px] flex-col gap-2 overflow-hidden text-[#f5f5f7]">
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

      {/* Top Action Bar */}
      <div className="glass-panel flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-white">{activePoster.fullLabel}</span>
          <span className="text-[11.5px] text-[#a1a1aa]">
            {activePoster.width} × {activePoster.height} · {activePoster.formatLabel}
          </span>
          {activePoster.photoSlotsCount > 0 && (
            <span className="rounded-md bg-[#30d158]/15 px-2 py-0.5 text-[11px] font-medium text-[#7ee2a8]">
              {activePoster.photoSlotsCount} photo slot{activePoster.photoSlotsCount > 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={handleUndo} disabled={!past.some(h => h.id === activePoster.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer" title="Undo" aria-label="Undo">
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={handleRedo} disabled={!future.some(h => h.id === activePoster.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer" title="Redo" aria-label="Redo">
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium cursor-pointer ${
              saveState === "saved" ? "border-[#30d158]/50 bg-[#30d158]/20 text-[#30d158]" : "border-white/[0.1] bg-white/[0.04] text-[#f5f5f7] hover:border-white/[0.18]"
            }`}
          >
            {saveState === "saved" ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {saveState === "saved" ? "Saved" : "Save"}
          </button>
          <button type="button" onClick={handleReset} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 text-[11.5px] text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button type="button" onClick={() => void handleCopyHtml()} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 text-[11.5px] text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer">
            {copied ? <Check className="h-3.5 w-3.5 text-[#30d158]" /> : <Copy className="h-3.5 w-3.5" />} Copy
          </button>
          <button type="button" onClick={handleExportHtml} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] px-2.5 text-[11.5px] font-medium text-white hover:bg-white/[0.12] cursor-pointer">
            <Download className="h-3.5 w-3.5" /> HTML
          </button>
          <button
            type="button"
            disabled={sendingLive}
            onClick={() => void handleSendToLive()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3 text-[11.5px] font-semibold text-white hover:bg-[#ff3746] disabled:opacity-50 cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5" /> {sendingLive ? "Sending…" : "Send to Live"}
          </button>
        </div>
      </div>

      {/* 3-Column DRIX Poster Editor Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 xl:grid-cols-[330px_minmax(0,1fr)_300px]">
        {/* Left Panel: Fill in your poster + Switch Posters */}
        <aside className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl p-3.5">
          <div className="mb-3 flex items-center gap-1 rounded-lg bg-white/[0.05] p-0.5 ring-1 ring-white/[0.08]">
            <button
              type="button"
              onClick={() => setLeftTab("form")}
              className={`h-7 flex-1 rounded-md text-[11.5px] font-medium transition cursor-pointer ${
                leftTab === "form" ? "bg-white/[0.14] text-white" : "text-[#a1a1aa] hover:text-white"
              }`}
            >
              Fill in your poster
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("posters")}
              className={`h-7 flex-1 rounded-md text-[11.5px] font-medium transition cursor-pointer ${
                leftTab === "posters" ? "bg-white/[0.14] text-white" : "text-[#a1a1aa] hover:text-white"
              }`}
            >
              Posters ({EVENT_POSTERS_20.length})
            </button>
          </div>

          {leftTab === "form" ? (
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
              <div>
                <h2 className="text-[13px] font-semibold text-white">Fill in your poster</h2>
                <p className="text-[11.5px] text-[#a1a1aa]">The poster updates as you type.</p>
              </div>

              {textSlots.map((slot, i) => {
                const friendlyLabel =
                  i === 0
                    ? "Headline"
                    : i === 1
                    ? "Details / Date"
                    : i === 2
                    ? "Subline / Venue"
                    : `Text line ${i + 1}`;
                const isMultiline = slot.text.includes("\n") || slot.text.length > 44;
                return (
                  <label key={slot.idx} className="flex flex-col gap-1 text-[11.5px] text-[#a1a1aa]">
                    <span>{friendlyLabel}</span>
                    {isMultiline ? (
                      <textarea
                        rows={2}
                        value={slot.text}
                        onFocus={() => setSelectedIdx(slot.idx)}
                        onChange={e => {
                          const val = e.target.value;
                          const nextHtml = mutatePosterHtml(activeHtml, slot.idx, el => {
                            el.innerHTML = val
                              .replace(/&/g, "&amp;")
                              .replace(/</g, "&lt;")
                              .replace(/>/g, "&gt;")
                              .replace(/\n/g, "<br>");
                          });
                          persistPoster(activePoster.id, { bg: activeBg, html: nextHtml });
                        }}
                        className="w-full rounded-[9px] border border-white/[0.11] bg-black/35 px-2.5 py-2 text-[12px] text-[#f5f5f7] outline-none focus:border-[#ff3746]/55"
                      />
                    ) : (
                      <input
                        type="text"
                        value={slot.text}
                        onFocus={() => setSelectedIdx(slot.idx)}
                        onChange={e => {
                          const val = e.target.value;
                          const nextHtml = mutatePosterHtml(activeHtml, slot.idx, el => {
                            el.innerHTML = val
                              .replace(/&/g, "&amp;")
                              .replace(/</g, "&lt;")
                              .replace(/>/g, "&gt;");
                          });
                          persistPoster(activePoster.id, { bg: activeBg, html: nextHtml });
                        }}
                        className="h-[34px] w-full rounded-[9px] border border-white/[0.11] bg-black/35 px-2.5 text-[12px] text-[#f5f5f7] outline-none focus:border-[#ff3746]/55"
                      />
                    )}
                  </label>
                );
              })}

              {photoSlots.map(ps => (
                <button
                  key={ps.idx}
                  type="button"
                  onClick={() => openPhotoPickerForSlot(ps.idx)}
                  className="mt-1 flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-[10px] border border-dashed border-[#3fbf74] bg-[#12241a]/80 px-3 text-[12px] font-medium text-[#7ee2a8] transition hover:bg-[#193324] cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {ps.hasPhoto ? `Change ${ps.label.replace(/^Photo Slot\s*/i, "") || "photo"}` : `Upload ${ps.label.replace(/^Photo Slot\s*/i, "").replace(/[()]/g, "") || "photo"}`}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search posters 01–40…"
                  className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/35 pl-8 pr-2.5 text-[11.5px] text-white placeholder:text-[#71717a] outline-none focus:border-[#ff3746]/50"
                />
              </div>
              <div className="mb-2 flex flex-wrap gap-1">
                {EVENT_POSTER_CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-md px-2 py-1 text-[10px] font-medium cursor-pointer ${
                      category === cat ? "bg-white/[0.14] text-white" : "text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {filtered.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setSelectedIdx(null);
                      setActiveStyle("original");
                      setLeftTab("form");
                      setStatus(`Opened ${item.fullLabel}`);
                    }}
                    className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition cursor-pointer ${
                      item.id === activePoster.id ? "border-[#ff3746]/55 bg-[#d11a2a]/12" : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                    }`}
                  >
                    <EventPosterPreview
                      item={item}
                      backgroundOverride={savedMap[item.id]?.bg}
                      innerHtmlOverride={savedMap[item.id]?.html}
                      className="max-h-36 w-full rounded-lg bg-black/30"
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.fullLabel}</span>
                      <span className="shrink-0 font-mono text-[9.5px] text-[#71717a]">{item.formatLabel}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Center Stage */}
        <main className="glass-panel relative flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-1.5 text-[11px] text-[#a1a1aa]">
            <span className="truncate">{status}</span>
            <span className="shrink-0 font-mono text-[10px]">Fit page · {Math.round(scale * 100)}%</span>
          </div>
          <div
            ref={fitRef}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (!file) return;
              const targetIdx =
                (selectedIdx !== null && slots[selectedIdx]?.kind === "photo" ? selectedIdx : photoSlots[0]?.idx) ?? null;
              if (targetIdx !== null) injectPhotoIntoSlot(targetIdx, file);
            }}
            className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black/50 p-5"
          >
            <div
              ref={artRef}
              onClick={handleCanvasClick}
              onPointerDown={startDrag}
              className="relative shrink-0 overflow-hidden shadow-[0_18px_58px_rgba(0,0,0,0.68)] ring-1 ring-white/10"
              style={{
                width: activePoster.width,
                height: activePoster.height,
                background: activeBg,
                transform: `scale(${scale})`,
                transformOrigin: "center center",
                cursor: "pointer"
              }}
              dangerouslySetInnerHTML={{ __html: activeHtml }}
            />
          </div>
        </main>

        {/* Right Panel: Choose a style + Background + Selected Element Controls */}
        <aside className="glass-panel flex h-full min-h-0 flex-col gap-3.5 overflow-y-auto rounded-xl p-3.5">
          <div className="space-y-2.5">
            <h2 className="text-[13px] font-semibold text-white">Choose a style</h2>
            <div className="grid grid-cols-2 gap-2">
              {stylePresets.map(preset => {
                const isSelected = activeStyle === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyStyle(preset.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-[12px] border p-2 transition cursor-pointer ${
                      isSelected
                        ? "border-[#ff4d63] bg-[#d11a2a]/16"
                        : "border-white/[0.09] bg-white/[0.03] hover:border-white/[0.22]"
                    }`}
                  >
                    <EventPosterPreview
                      item={activePoster}
                      backgroundOverride={preset.state.bg}
                      innerHtmlOverride={preset.state.html}
                      className="h-[146px] w-full rounded-[6px] shadow-md"
                    />
                    <span className={`text-[11.5px] font-medium ${isSelected ? "text-white" : "text-[#d4d4d8]"}`}>
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
            <span className="text-[12px] text-[#a1a1aa]">Background</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase text-[#e5e5ea]">{toHexColor(activeBg, "#111111")}</span>
              <input
                aria-label="Canvas background"
                type="color"
                value={toHexColor(activeBg, "#111111")}
                onChange={e => persistPoster(activePoster.id, { bg: e.target.value, html: activeHtml })}
                className="h-7 w-8 cursor-pointer rounded border border-white/[0.12] bg-transparent"
              />
            </div>
          </div>

          {selectedSlot && selectedSlot.kind === "text" && (
            <div className="space-y-2.5 border-t border-white/[0.08] pt-3">
              <div className="flex items-center justify-between">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#ff453a]">Text Style</div>
                <button
                  type="button"
                  onClick={() => setSelectedIdx(null)}
                  className="text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
              <select
                value={selectedSlot.fontFamily}
                onChange={e => {
                  const nextHtml = mutatePosterHtml(activeHtml, selectedSlot.idx, el => {
                    el.style.fontFamily = `'${e.target.value}', sans-serif`;
                  });
                  commitHtml(nextHtml);
                }}
                className="h-8 w-full rounded-lg border border-white/[0.12] bg-black/50 px-2 text-[11px] text-white"
              >
                {EVENT_POSTER_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-[9.5px] text-[#a1a1aa]">
                  Size (px)
                  <input
                    type="number"
                    min={12}
                    max={800}
                    value={Math.round(selectedSlot.fontSize)}
                    onChange={e => {
                      const nextHtml = mutatePosterHtml(activeHtml, selectedSlot.idx, el => {
                        el.style.fontSize = `${Number(e.target.value) || 40}px`;
                      });
                      commitHtml(nextHtml);
                    }}
                    className="h-8 w-full rounded-lg border border-white/[0.12] bg-black/50 px-2 font-mono text-[11px] text-white"
                  />
                </label>
                <label className="space-y-1 text-[9.5px] text-[#a1a1aa]">
                  Color
                  <input
                    type="color"
                    value={toHexColor(selectedSlot.color, "#ffffff")}
                    onChange={e => {
                      const nextHtml = mutatePosterHtml(activeHtml, selectedSlot.idx, el => {
                        el.style.color = e.target.value;
                      });
                      persistPoster(activePoster.id, { bg: activeBg, html: nextHtml });
                    }}
                    className="h-8 w-full cursor-pointer rounded-lg border border-white/[0.12] bg-transparent"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([align, Icon]) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => {
                      const nextHtml = mutatePosterHtml(activeHtml, selectedSlot.idx, el => {
                        el.style.textAlign = align;
                      });
                      commitHtml(nextHtml);
                    }}
                    className={`flex h-7 items-center justify-center rounded-md border cursor-pointer ${
                      selectedSlot.textAlign === align ? "border-[#ff3746]/50 bg-[#d11a2a]/20 text-white" : "border-white/[0.1] bg-white/[0.04] text-[#a1a1aa]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedSlot && selectedSlot.kind === "shape" && (
            <div className="space-y-2 border-t border-white/[0.08] pt-3">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Shape Fill</div>
              <input
                type="color"
                value={toHexColor(selectedSlot.bg, "#d6af52")}
                onChange={e => {
                  const nextHtml = mutatePosterHtml(activeHtml, selectedSlot.idx, el => {
                    el.style.background = e.target.value;
                  });
                  persistPoster(activePoster.id, { bg: activeBg, html: nextHtml });
                }}
                className="h-8 w-full cursor-pointer rounded-lg border border-white/[0.12] bg-transparent"
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
