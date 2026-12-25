"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  Maximize2,
  Presentation,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Tv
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
  buildPresentationIdeaStandaloneHtml,
  PRESENTATION_IDEAS_22,
  PRESENTATION_IDEAS_SCOPED_CSS,
  type PresentationIdeaItem
} from "@/lib/presentation-ideas-22";
import { DRIX_ALL_TEMPLATE_GOOGLE_FONTS_URL } from "@/lib/template-replacement-policy";

export type ExactCollectionKind = "broadcast" | "church" | "sports" | "presentations";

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
    <div
      ref={ref}
      className={`relative overflow-hidden ${className}`}
      style={{ aspectRatio: "16 / 9", ...bgStyle }}
    >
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
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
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
      className={`drix-se-root relative flex items-center justify-center overflow-hidden ${className}`}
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
  className = ""
}: {
  item: PresentationIdeaItem;
  slide?: "cover" | "content";
  className?: string;
}) {
  useEffect(ensureFontsAndStyles, []);
  return (
    <div
      className={`drix-pi-slide relative overflow-hidden ${className}`}
      style={{ aspectRatio: "16 / 9" }}
      dangerouslySetInnerHTML={{
        __html: slide === "cover" ? item.coverSlideHtml : item.contentSlideHtml
      }}
    />
  );
}

/** Extracts editable text tokens from HTML strings without breaking markup structure. */
function extractTextSegments(html: string): string[] {
  const segs: string[] = [];
  const re = />([^<>]+)</g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const val = m[1];
    if (val.trim().length > 0) segs.push(val);
  }
  return segs;
}

function replaceTextSegmentAt(html: string, targetIndex: number, nextValue: string): string {
  let idx = 0;
  return html.replace(/>([^<>]+)</g, (full, text: string) => {
    if (text.trim().length === 0) return full;
    const current = idx++;
    if (current !== targetIndex) return full;
    return `>${nextValue}<`;
  });
}

function extractHexColors(input: string): string[] {
  const set = new Set<string>();
  for (const m of input.matchAll(/#[0-9a-fA-F]{6}\b/g)) set.add(m[0].toLowerCase());
  return [...set].slice(0, 14);
}

export function ExactTemplateCollectionsStudio({
  initialCollection = "broadcast",
  initialItemId
}: {
  initialCollection?: ExactCollectionKind;
  initialItemId?: string;
}) {
  useEffect(ensureFontsAndStyles, []);

  const [collection, setCollection] = useState<ExactCollectionKind>(initialCollection);
  const [query, setQuery] = useState("");
  const [broadcastCat, setBroadcastCat] = useState<"All" | BroadcastOverlayCategory>("All");
  const [sportsCat, setSportsCat] = useState<"All" | "Football" | "Events & Sports">("All");
  const [backdrop, setBackdrop] = useState<"alpha" | "field" | "dark">("field");
  const [animateKey, setAnimateKey] = useState(0);
  const [presView, setPresView] = useState<"pair" | "cover" | "content">("pair");
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("Exact reference designs loaded verbatim. Edit text, colors, or export standalone HTML.");

  const [selectedBroadcastId, setSelectedBroadcastId] = useState<string>(() => {
    if (initialCollection === "broadcast" && initialItemId && BROADCAST_OVERLAYS_25.some(x => x.id === initialItemId)) {
      return initialItemId;
    }
    return BROADCAST_OVERLAYS_25[0].id;
  });
  const [selectedChurchId, setSelectedChurchId] = useState<string>(() => {
    if (initialCollection === "church" && initialItemId && CHURCH_DESIGNS_10.some(x => x.id === initialItemId)) {
      return initialItemId;
    }
    return CHURCH_DESIGNS_10[0].id;
  });
  const [selectedSportsId, setSelectedSportsId] = useState<string>(() => {
    if (initialCollection === "sports" && initialItemId && SPORTS_EVENTS_DESIGNS_15.some(x => x.id === initialItemId)) {
      return initialItemId;
    }
    return SPORTS_EVENTS_DESIGNS_15[0].id;
  });
  const [selectedPresId, setSelectedPresId] = useState<string>(() => {
    if (initialCollection === "presentations" && initialItemId && PRESENTATION_IDEAS_22.some(x => x.id === initialItemId)) {
      return initialItemId;
    }
    return PRESENTATION_IDEAS_22[0].id;
  });

  // Editable overrides keyed by item ID
  const [broadcastOverrides, setBroadcastOverrides] = useState<Record<string, string>>({});
  const [churchOverrides, setChurchOverrides] = useState<Record<string, { bg: string; html: string }>>({});
  const [sportsOverrides, setSportsOverrides] = useState<Record<string, { vars: SportsEventVars; html: string }>>({});

  useEffect(() => {
    setCollection(initialCollection);
    if (!initialItemId) return;
    if (initialCollection === "broadcast" && BROADCAST_OVERLAYS_25.some(x => x.id === initialItemId)) {
      setSelectedBroadcastId(initialItemId);
    } else if (initialCollection === "church" && CHURCH_DESIGNS_10.some(x => x.id === initialItemId)) {
      setSelectedChurchId(initialItemId);
    } else if (initialCollection === "sports" && SPORTS_EVENTS_DESIGNS_15.some(x => x.id === initialItemId)) {
      setSelectedSportsId(initialItemId);
    } else if (initialCollection === "presentations" && PRESENTATION_IDEAS_22.some(x => x.id === initialItemId)) {
      setSelectedPresId(initialItemId);
    }
  }, [initialCollection, initialItemId]);

  const activeBroadcast = useMemo(
    () => BROADCAST_OVERLAYS_25.find(x => x.id === selectedBroadcastId) ?? BROADCAST_OVERLAYS_25[0],
    [selectedBroadcastId]
  );
  const activeChurch = useMemo(
    () => CHURCH_DESIGNS_10.find(x => x.id === selectedChurchId) ?? CHURCH_DESIGNS_10[0],
    [selectedChurchId]
  );
  const activeSports = useMemo(
    () => SPORTS_EVENTS_DESIGNS_15.find(x => x.id === selectedSportsId) ?? SPORTS_EVENTS_DESIGNS_15[0],
    [selectedSportsId]
  );
  const activePres = useMemo(
    () => PRESENTATION_IDEAS_22.find(x => x.id === selectedPresId) ?? PRESENTATION_IDEAS_22[0],
    [selectedPresId]
  );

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
      CHURCH_DESIGNS_10.filter(item => {
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.formatLabel.toLowerCase().includes(q) || item.code.toLowerCase().includes(q);
      }),
    [q]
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

  const filteredPres = useMemo(
    () =>
      PRESENTATION_IDEAS_22.filter(item => {
        if (!q) return true;
        return item.fullLabel.toLowerCase().includes(q) || item.name.toLowerCase().includes(q);
      }),
    [q]
  );

  const currentBroadcastHtml = broadcastOverrides[activeBroadcast.id] ?? activeBroadcast.stageHtml;
  const currentChurchBg = churchOverrides[activeChurch.id]?.bg ?? activeChurch.background;
  const currentChurchHtml = churchOverrides[activeChurch.id]?.html ?? activeChurch.innerHtml;
  const currentSportsVars = sportsOverrides[activeSports.id]?.vars ?? activeSports.vars;
  const currentSportsHtml = sportsOverrides[activeSports.id]?.html ?? activeSports.innerHtml;

  const editableSegments = useMemo(() => {
    if (collection === "broadcast") return extractTextSegments(currentBroadcastHtml);
    if (collection === "church") return extractTextSegments(currentChurchHtml);
    if (collection === "sports") return extractTextSegments(currentSportsHtml);
    return [];
  }, [collection, currentBroadcastHtml, currentChurchHtml, currentSportsHtml]);

  const paletteSwatches = useMemo(() => {
    if (collection === "broadcast") return extractHexColors(currentBroadcastHtml);
    if (collection === "church") return extractHexColors(`${currentChurchBg} ${currentChurchHtml}`);
    return [];
  }, [collection, currentBroadcastHtml, currentChurchBg, currentChurchHtml]);

  function getExportHtml(solo = false): string {
    if (collection === "broadcast") {
      return buildBroadcastOverlayStandaloneHtml(activeBroadcast, currentBroadcastHtml, { solo });
    }
    if (collection === "church") {
      return buildChurchDesignStandaloneHtml(activeChurch, {
        background: currentChurchBg,
        innerHtml: currentChurchHtml
      });
    }
    if (collection === "sports") {
      return buildSportsEventStandaloneHtml(activeSports, {
        vars: currentSportsVars,
        innerHtml: currentSportsHtml
      });
    }
    return buildPresentationIdeaStandaloneHtml(activePres);
  }

  function handleExportHtml(solo = false) {
    const slug =
      collection === "broadcast"
        ? activeBroadcast.id
        : collection === "church"
        ? activeChurch.id
        : collection === "sports"
        ? activeSports.id
        : activePres.id;
    downloadFile(`${slug}${solo ? "-solo" : ""}.html`, getExportHtml(solo));
    setStatus(`Exported ${slug}${solo ? "-solo" : ""}.html`);
  }

  async function handleCopyHtml() {
    try {
      await navigator.clipboard.writeText(getExportHtml(false));
      setCopied(true);
      setStatus("Copied exact standalone HTML to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatus("Clipboard copy blocked by browser.");
    }
  }

  function handleResetActive() {
    if (collection === "broadcast") {
      setBroadcastOverrides(prev => {
        const next = { ...prev };
        delete next[activeBroadcast.id];
        return next;
      });
    } else if (collection === "church") {
      setChurchOverrides(prev => {
        const next = { ...prev };
        delete next[activeChurch.id];
        return next;
      });
    } else if (collection === "sports") {
      setSportsOverrides(prev => {
        const next = { ...prev };
        delete next[activeSports.id];
        return next;
      });
    }
    setStatus("Restored original verbatim template.");
  }

  function handleTextEdit(index: number, nextValue: string) {
    if (collection === "broadcast") {
      setBroadcastOverrides(prev => ({
        ...prev,
        [activeBroadcast.id]: replaceTextSegmentAt(prev[activeBroadcast.id] ?? activeBroadcast.stageHtml, index, nextValue)
      }));
    } else if (collection === "church") {
      setChurchOverrides(prev => {
        const cur = prev[activeChurch.id] ?? { bg: activeChurch.background, html: activeChurch.innerHtml };
        return {
          ...prev,
          [activeChurch.id]: { ...cur, html: replaceTextSegmentAt(cur.html, index, nextValue) }
        };
      });
    } else if (collection === "sports") {
      setSportsOverrides(prev => {
        const cur = prev[activeSports.id] ?? { vars: activeSports.vars, html: activeSports.innerHtml };
        return {
          ...prev,
          [activeSports.id]: { ...cur, html: replaceTextSegmentAt(cur.html, index, nextValue) }
        };
      });
    }
  }

  function handleReplaceColor(oldHex: string, newHex: string) {
    const re = new RegExp(oldHex, "gi");
    if (collection === "broadcast") {
      setBroadcastOverrides(prev => ({
        ...prev,
        [activeBroadcast.id]: (prev[activeBroadcast.id] ?? activeBroadcast.stageHtml).replace(re, newHex)
      }));
    } else if (collection === "church") {
      setChurchOverrides(prev => {
        const cur = prev[activeChurch.id] ?? { bg: activeChurch.background, html: activeChurch.innerHtml };
        return {
          ...prev,
          [activeChurch.id]: {
            bg: cur.bg.replace(re, newHex),
            html: cur.html.replace(re, newHex)
          }
        };
      });
    }
  }

  function handlePushOverlayToLive() {
    try {
      const html = buildBroadcastOverlayStandaloneHtml(activeBroadcast, currentBroadcastHtml, { solo: true });
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      localStorage.setItem(
        "drix_broadcast_overlay_handoff_v1",
        JSON.stringify({ id: activeBroadcast.id, name: activeBroadcast.fullLabel, html, nonce: Date.now() })
      );
      window.open(`${url}#${activeBroadcast.id}`, "drix-broadcast-overlay-solo", "width=1280,height=720");
      setStatus(`Opened “${activeBroadcast.fullLabel}” in transparent solo browser-source preview.`);
    } catch {
      setStatus("Could not open transparent preview.");
    }
  }

  const tabs: Array<{ id: ExactCollectionKind; label: string; count: number; icon: typeof Tv }> = [
    { id: "broadcast", label: "Broadcast Overlays", count: BROADCAST_OVERLAYS_25.length, icon: Tv },
    { id: "church", label: "Church", count: CHURCH_DESIGNS_10.length, icon: Sparkles },
    { id: "sports", label: "Sports & Events", count: SPORTS_EVENTS_DESIGNS_15.length, icon: Trophy },
    { id: "presentations", label: "Slide Ideas", count: PRESENTATION_IDEAS_22.length, icon: Presentation }
  ];

  const activeTitle =
    collection === "broadcast"
      ? `${activeBroadcast.fullLabel} · ${activeBroadcast.category}`
      : collection === "church"
      ? `${activeChurch.code} · ${activeChurch.name} (${activeChurch.formatLabel})`
      : collection === "sports"
      ? `${activeSports.code} · ${activeSports.name} (${activeSports.formatLabel})`
      : `${activePres.fullLabel} · Cover + Slide 2`;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden text-[#f5f5f7]">
      {/* Top Collection Bar — Apple Liquid Glass */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.025] px-4 py-2.5 backdrop-blur-xl">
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
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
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

        <div className="flex items-center gap-1.5">
          {collection !== "presentations" && (
            <button
              type="button"
              onClick={handleResetActive}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#a1a1aa] transition hover:border-white/[0.16] hover:text-white"
              title="Reset active design to verbatim original"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyHtml}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#f5f5f7] transition hover:border-white/[0.16] hover:bg-white/[0.06]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#30d158]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy HTML"}
          </button>
          {collection === "broadcast" && (
            <>
              <button
                type="button"
                onClick={handlePushOverlayToLive}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#f5f5f7] transition hover:border-white/[0.16] hover:bg-white/[0.06]"
              >
                <Radio className="h-3.5 w-3.5 text-[#ff3746]" />
                Solo Overlay
              </button>
              <button
                type="button"
                onClick={() => handleExportHtml(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#f5f5f7] transition hover:border-white/[0.16] hover:bg-white/[0.06]"
              >
                <Code2 className="h-3.5 w-3.5" />
                Export ?solo
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => handleExportHtml(false)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3 text-[11px] font-semibold text-white transition hover:bg-[#ff3746]"
          >
            <Download className="h-3.5 w-3.5" />
            Export HTML
          </button>
        </div>
      </div>

      {/* Main 3-column Studio */}
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[290px_minmax(0,1fr)_310px]">
        {/* Left Browser Rail */}
        <aside className="flex min-h-0 flex-col border-b border-white/[0.08] bg-white/[0.02] lg:border-b-0 lg:border-r">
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
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      broadcastCat === c
                        ? "bg-[#d11a2a] text-white"
                        : "border border-white/[0.06] bg-white/[0.03] text-[#a1a1aa] hover:text-white"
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
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      sportsCat === c
                        ? "bg-[#d11a2a] text-white"
                        : "border border-white/[0.06] bg-white/[0.03] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
            {collection === "broadcast" &&
              filteredBroadcast.map(item => {
                const selected = item.id === activeBroadcast.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedBroadcastId(item.id);
                      setAnimateKey(k => k + 1);
                    }}
                    className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition ${
                      selected
                        ? "border-[#ff3746]/55 bg-[#d11a2a]/12"
                        : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                    }`}
                  >
                    <BroadcastOverlayPreview item={item} backdrop="field" className="w-full rounded-lg" />
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.fullLabel}</span>
                      <span className="shrink-0 text-[10px] text-[#71717a]">{item.category}</span>
                    </div>
                  </button>
                );
              })}

            {collection === "church" &&
              filteredChurch.map(item => {
                const selected = item.id === activeChurch.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedChurchId(item.id)}
                    className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition ${
                      selected
                        ? "border-[#ff3746]/55 bg-[#d11a2a]/12"
                        : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                    }`}
                  >
                    <ChurchDesignPreview item={item} className="max-h-36 w-full rounded-lg bg-black/30" />
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[11px] font-medium text-[#f5f5f7]">
                        {item.code} · {item.name}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#71717a]">{item.formatLabel}</span>
                    </div>
                  </button>
                );
              })}

            {collection === "sports" &&
              filteredSports.map(item => {
                const selected = item.id === activeSports.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedSportsId(item.id)}
                    className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition ${
                      selected
                        ? "border-[#ff3746]/55 bg-[#d11a2a]/12"
                        : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                    }`}
                  >
                    <SportsEventPreview item={item} className="max-h-36 w-full rounded-lg bg-black/30" />
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[11px] font-medium text-[#f5f5f7]">
                        {item.code} · {item.name}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#71717a]">{item.subCategory}</span>
                    </div>
                  </button>
                );
              })}

            {collection === "presentations" &&
              filteredPres.map(item => {
                const selected = item.id === activePres.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPresId(item.id)}
                    className={`block w-full overflow-hidden rounded-xl border p-1.5 text-left transition ${
                      selected
                        ? "border-[#ff3746]/55 bg-[#d11a2a]/12"
                        : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16]"
                    }`}
                  >
                    <PresentationIdeaPreview item={item} slide="cover" className="w-full rounded-lg" />
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{item.fullLabel}</span>
                      <span className="shrink-0 text-[10px] text-[#71717a]">2 slides</span>
                    </div>
                  </button>
                );
              })}
          </div>
        </aside>

        {/* Center Stage */}
        <main className="flex min-h-0 flex-col overflow-hidden bg-black/25">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2 text-[11px]">
            <span className="truncate font-medium text-[#f5f5f7]">{activeTitle}</span>
            <div className="flex items-center gap-1.5">
              {collection === "broadcast" && (
                <>
                  {(["field", "alpha", "dark"] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setBackdrop(mode)}
                      className={`rounded-md px-2 py-0.5 text-[10px] capitalize transition ${
                        backdrop === mode
                          ? "bg-white/15 text-white"
                          : "text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAnimateKey(k => k + 1)}
                    className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] text-[#f5f5f7] hover:bg-white/[0.08]"
                  >
                    Replay Wipe
                  </button>
                </>
              )}
              {collection === "presentations" &&
                (["pair", "cover", "content"] as const).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setPresView(v)}
                    className={`rounded-md px-2 py-0.5 text-[10px] capitalize transition ${
                      presView === v
                        ? "bg-white/15 text-white"
                        : "text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {v === "pair" ? "Both Slides" : v === "cover" ? "Cover" : "Slide 2"}
                  </button>
                ))}
            </div>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-6">
            {collection === "broadcast" && (
              <div className="w-full max-w-5xl overflow-hidden rounded-xl border border-white/[0.1] shadow-2xl">
                <BroadcastOverlayPreview
                  item={activeBroadcast}
                  stageHtmlOverride={currentBroadcastHtml}
                  backdrop={backdrop}
                  animateKey={animateKey}
                  className="w-full"
                />
              </div>
            )}

            {collection === "church" && (
              <div
                className="flex h-full max-h-[70vh] w-full max-w-4xl items-center justify-center"
              >
                <ChurchDesignPreview
                  item={activeChurch}
                  backgroundOverride={currentChurchBg}
                  innerHtmlOverride={currentChurchHtml}
                  className="max-h-full max-w-full rounded-xl border border-white/[0.1] shadow-2xl"
                />
              </div>
            )}

            {collection === "sports" && (
              <div className="flex h-full max-h-[70vh] w-full max-w-4xl items-center justify-center">
                <SportsEventPreview
                  item={activeSports}
                  varsOverride={currentSportsVars}
                  innerHtmlOverride={currentSportsHtml}
                  className="max-h-full max-w-full rounded-xl border border-white/[0.1] shadow-2xl"
                />
              </div>
            )}

            {collection === "presentations" && (
              <div
                className={`grid w-full max-w-6xl gap-4 ${
                  presView === "pair" ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1"
                }`}
              >
                {(presView === "pair" || presView === "cover") && (
                  <div className="space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#71717a]">
                      Slide 01 · Cover
                    </div>
                    <PresentationIdeaPreview
                      item={activePres}
                      slide="cover"
                      className="w-full rounded-xl border border-white/[0.1] shadow-2xl"
                    />
                  </div>
                )}
                {(presView === "pair" || presView === "content") && (
                  <div className="space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#71717a]">
                      Slide 02 · Layout
                    </div>
                    <PresentationIdeaPreview
                      item={activePres}
                      slide="content"
                      className="w-full rounded-xl border border-white/[0.1] shadow-2xl"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-white/[0.06] px-4 py-1.5 text-[11px] text-[#71717a]">
            {status}
          </div>
        </main>

        {/* Right Inspector */}
        <aside className="flex min-h-0 flex-col overflow-y-auto border-t border-white/[0.08] bg-white/[0.02] p-3.5 lg:border-l lg:border-t-0">
          {collection === "sports" && (
            <div className="mb-4 space-y-2.5 border-b border-white/[0.08] pb-4">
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
                      value={/^#[0-9a-fA-F]{6}$/.test(currentSportsVars[key]) ? currentSportsVars[key] : "#14141f"}
                      onChange={e =>
                        setSportsOverrides(prev => {
                          const cur = prev[activeSports.id] ?? { vars: activeSports.vars, html: activeSports.innerHtml };
                          return {
                            ...prev,
                            [activeSports.id]: {
                              ...cur,
                              vars: { ...cur.vars, [key]: e.target.value }
                            }
                          };
                        })
                      }
                      className="h-6 w-7 cursor-pointer rounded border border-white/[0.12] bg-transparent p-0"
                    />
                    <span className="w-16 font-mono text-[10px] text-[#f5f5f7]">{currentSportsVars[key]}</span>
                  </div>
                </label>
              ))}
            </div>
          )}

          {collection === "church" && (
            <div className="mb-4 space-y-2 border-b border-white/[0.08] pb-4">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717a]">
                Canvas Background
              </h3>
              <input
                value={currentChurchBg}
                onChange={e =>
                  setChurchOverrides(prev => {
                    const cur = prev[activeChurch.id] ?? { bg: activeChurch.background, html: activeChurch.innerHtml };
                    return { ...prev, [activeChurch.id]: { ...cur, bg: e.target.value } };
                  })
                }
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/35 px-2.5 font-mono text-[10px] text-[#f5f5f7] focus:border-[#ff3746]/50 focus:outline-none"
              />
            </div>
          )}

          {paletteSwatches.length > 0 && (
            <div className="mb-4 space-y-2 border-b border-white/[0.08] pb-4">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717a]">
                Palette Colors
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {paletteSwatches.map(hex => (
                  <label
                    key={hex}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.025] px-2 py-1 text-[10px] font-mono text-[#a1a1aa]"
                  >
                    <input
                      type="color"
                      value={hex}
                      onChange={e => handleReplaceColor(hex, e.target.value)}
                      className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="truncate">{hex}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {collection === "presentations" ? (
            <div className="space-y-3">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717a]">
                Slide Concept
              </h3>
              <div className="glass-panel space-y-2 rounded-xl p-3 text-xs text-[#a1a1aa]">
                <div className="text-sm font-semibold text-white">{activePres.fullLabel}</div>
                <p className="leading-relaxed">
                  Exact 16:9 responsive <code className="font-mono text-[11px] text-[#f5f5f7]">cqw</code> cover and layout pair preserved verbatim with its original Google Fonts and color hierarchy.
                </p>
                <div className="flex items-center gap-1.5 pt-1 font-mono text-[10px] text-[#71717a]">
                  <Maximize2 className="h-3 w-3" />
                  <span>Scales cleanly from thumbnail to 4K</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717a]">
                  Live Text Fields
                </h3>
                <span className="font-mono text-[10px] text-[#71717a]">{editableSegments.length}</span>
              </div>
              <div className="space-y-2">
                {editableSegments.map((seg, i) => (
                  <input
                    key={`${i}-${seg.slice(0, 12)}`}
                    value={seg}
                    onChange={e => handleTextEdit(i, e.target.value)}
                    className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/35 px-2.5 text-[11px] text-[#f5f5f7] focus:border-[#ff3746]/50 focus:outline-none"
                  />
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
