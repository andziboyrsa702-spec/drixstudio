"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Code2,
  Copy,
  Download,
  Image as ImageIcon,
  Plus,
  Radio,
  Redo2,
  Save,
  Search,
  Shapes,
  Trash2,
  Type,
  Undo2
} from "lucide-react";
import {
  exportVectorArtboardToHtml,
  extractSvgColors,
  replaceSvgColor,
  VECTOR_ARTBOARD_CATALOG,
  VECTOR_ARTBOARD_FONTS,
  VECTOR_GOOGLE_FONTS_URL,
  type VectorArtboardCategory,
  type VectorArtboardDesign,
  type VectorArtboardStyle,
  type VectorArtboardText
} from "@/lib/vector-artboard-catalog";
import { pushExactOverlayToLiveStudio, rasterizeVectorArtboardToPngDataUrl } from "@/lib/send-to-live-studio";

const SAVED_VECTOR_KEY = "drix_saved_vector_artboards_v1";

/** Safely renders text HTML allowing only <br> and inline <span style="..."> styling (no raw XSS). */
function renderSafeTextHtml(raw: string): React.ReactNode {
  const tokens = raw.split(/(<br\s*\/?>|<span\s+style="[^"]*">|<\/span>)/gi);
  const nodes: React.ReactNode[] = [];
  let activeStyle: React.CSSProperties | undefined;
  tokens.forEach((tok, idx) => {
    if (!tok) return;
    if (/^<br\s*\/?>$/i.test(tok)) {
      nodes.push(<br key={idx} />);
      return;
    }
    const spanMatch = tok.match(/^<span\s+style="([^"]*)">$/i);
    if (spanMatch) {
      const style: React.CSSProperties = {};
      for (const decl of spanMatch[1].split(";")) {
        const [k, v] = decl.split(":").map(s => s?.trim());
        if (!k || !v) continue;
        if (k === "font-weight") style.fontWeight = Number(v) || v;
        if (k === "font-size") style.fontSize = v;
        if (k === "color") style.color = v;
      }
      activeStyle = style;
      return;
    }
    if (/^<\/span>$/i.test(tok)) {
      activeStyle = undefined;
      return;
    }
    nodes.push(activeStyle ? <span key={idx} style={activeStyle}>{tok}</span> : tok);
  });
  return nodes;
}

export function VectorArtboardPreview({
  design,
  selectedTextId,
  onSelectText,
  onDragText,
  className = ""
}: {
  design: VectorArtboardDesign;
  selectedTextId?: string | null;
  onSelectText?: (id: string) => void;
  onDragText?: (id: string, dx: number, dy: number) => void;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setScale(Math.min(r.width / design.width, r.height / design.height));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [design.width, design.height]);

  function startDrag(e: React.PointerEvent, id: string) {
    if (!onDragText) return;
    e.stopPropagation();
    onSelectText?.(id);
    const startX = e.clientX;
    const startY = e.clientY;
    let lastX = startX;
    let lastY = startY;
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - lastX) / Math.max(0.01, scale);
      const dy = (ev.clientY - lastY) / Math.max(0.01, scale);
      lastX = ev.clientX;
      lastY = ev.clientY;
      onDragText(id, dx, dy);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const isInteractive = Boolean(onDragText || onSelectText);
  return (
    <div
      ref={wrapRef}
      className={`${isInteractive ? "" : "pointer-events-none select-none "}relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ aspectRatio: `${design.width} / ${design.height}` }}
    >
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: design.width,
          height: design.height,
          background: design.background,
          transform: `scale(${scale})`,
          transformOrigin: "center center"
        }}
      >
        <svg
          width={design.width}
          height={design.height}
          viewBox={`0 0 ${design.width} ${design.height}`}
          className="pointer-events-none absolute left-0 top-0"
          dangerouslySetInnerHTML={{ __html: design.svgInner }}
        />
        {design.texts.map(t => {
          const isSelected = selectedTextId === t.id;
          return (
            <div
              key={t.id}
              onPointerDown={onDragText ? e => startDrag(e, t.id) : undefined}
              onClick={onSelectText ? e => { e.stopPropagation(); onSelectText(t.id); } : undefined}
              style={{
                position: "absolute",
                left: t.left,
                top: t.top,
                width: t.width,
                fontFamily: t.fontFamily,
                fontSize: t.fontSize,
                color: t.color,
                fontWeight: t.fontWeight,
                lineHeight: t.lineHeight ?? 1.08,
                letterSpacing: t.letterSpacing,
                textAlign: t.textAlign,
                textTransform: t.textTransform,
                cursor: onDragText ? "grab" : "default",
                outline: isSelected ? `${Math.max(4, Math.round(2 / Math.max(0.05, scale)))}px solid #ff3746` : "none",
                outlineOffset: 10
              }}
            >
              {renderSafeTextHtml(t.html)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SHAPE_SNIPPETS: Array<{ label: string; build: (w: number, h: number, color: string) => string }> = [
  {
    label: "Rounded Card",
    build: (w, h, color) => `<rect x="${Math.round(w * 0.56)}" y="${Math.round(h * 0.22)}" width="${Math.round(w * 0.34)}" height="${Math.round(h * 0.56)}" fill="${color}" rx="56"/>`
  },
  {
    label: "Sun Circle",
    build: (w, h, color) => `<circle cx="${Math.round(w * 0.72)}" cy="${Math.round(h * 0.5)}" r="${Math.round(Math.min(w, h) * 0.28)}" fill="${color}"/>`
  },
  {
    label: "Half Split Panel",
    build: (w, h, color) => `<rect x="${Math.round(w * 0.5)}" y="0" width="${Math.round(w * 0.5)}" height="${h}" fill="${color}"/>`
  },
  {
    label: "Upward Arrow",
    build: (w, h, color) => `<path d="M${Math.round(w * 0.72)} ${Math.round(h * 0.26)}L${Math.round(w * 0.86)} ${Math.round(h * 0.48)}H${Math.round(w * 0.78)}V${Math.round(h * 0.78)}H${Math.round(w * 0.66)}V${Math.round(h * 0.48)}H${Math.round(w * 0.58)}Z" fill="${color}"/>`
  },
  {
    label: "Bottom Rule",
    build: (w, h, color) => `<rect x="0" y="${h - 140}" width="${w}" height="140" fill="${color}"/>`
  }
];

export function VectorArtboardStudio({ initialArtboardId }: { initialArtboardId?: string }) {
  const router = useRouter();
  // Ensure exact Google Fonts used by the reference designs are available
  useEffect(() => {
    const id = "drix-vector-artboard-fonts";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = VECTOR_GOOGLE_FONTS_URL;
      document.head.appendChild(link);
    }
  }, []);

  const [saved, setSaved] = useState<VectorArtboardDesign[]>([]);
  const [design, setDesign] = useState<VectorArtboardDesign>(() => {
    const found = initialArtboardId
      ? VECTOR_ARTBOARD_CATALOG.find(d => d.id === initialArtboardId)
      : undefined;
    return structuredClone(found ?? VECTOR_ARTBOARD_CATALOG[0]);
  });
  const [past, setPast] = useState<VectorArtboardDesign[]>([]);
  const [future, setFuture] = useState<VectorArtboardDesign[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(
    () => design.texts[1]?.id ?? design.texts[0]?.id ?? null
  );
  const [catFilter, setCatFilter] = useState<"All" | VectorArtboardCategory>("All");
  const [styleFilter, setStyleFilter] = useState<"All" | VectorArtboardStyle>("All");
  const [sourceFilter, setSourceFilter] = useState<"All" | "Reference" | "Originals">("All");
  const [query, setQuery] = useState("");
  const [newShapeColor, setNewShapeColor] = useState("#ffd84d");
  const [status, setStatus] = useState("Click or drag any text block on the canvas. Recolor shapes, add vector geometry, or export HTML / SVG / PNG.");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_VECTOR_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as VectorArtboardDesign[];
        if (Array.isArray(parsed)) setSaved(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!initialArtboardId) return;
    const found = VECTOR_ARTBOARD_CATALOG.find(d => d.id === initialArtboardId);
    if (found) {
      const clone = structuredClone(found);
      setDesign(clone);
      setSelectedTextId(clone.texts[1]?.id ?? clone.texts[0]?.id ?? null);
      setPast([]);
      setFuture([]);
    }
  }, [initialArtboardId]);

  function commit(next: VectorArtboardDesign) {
    setPast(p => [...p.slice(-24), design]);
    setFuture([]);
    setDesign(next);
  }

  function undo() {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast(p => p.slice(0, -1));
    setFuture(f => [design, ...f]);
    setDesign(prev);
  }

  function redo() {
    if (future.length === 0) return;
    const next = future[0];
    setFuture(f => f.slice(1));
    setPast(p => [...p, design]);
    setDesign(next);
  }

  const allDesigns = useMemo(() => [...saved, ...VECTOR_ARTBOARD_CATALOG], [saved]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allDesigns.filter(d => {
      if (catFilter !== "All" && d.category !== catFilter) return false;
      if (styleFilter !== "All" && d.style !== styleFilter) return false;
      if (sourceFilter === "Reference" && !d.isReference) return false;
      if (sourceFilter === "Originals" && d.isReference) return false;
      if (q && !d.name.toLowerCase().includes(q) && !d.style.toLowerCase().includes(q) && !d.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allDesigns, catFilter, styleFilter, sourceFilter, query]);

  const selectedText = design.texts.find(t => t.id === selectedTextId) ?? null;
  const svgColors = useMemo(() => extractSvgColors(design.svgInner), [design.svgInner]);

  function updateText(id: string, patch: Partial<VectorArtboardText>) {
    commit({
      ...design,
      texts: design.texts.map(t => (t.id === id ? { ...t, ...patch } : t))
    });
  }

  function handleDragText(id: string, dx: number, dy: number) {
    setDesign(curr => ({
      ...curr,
      texts: curr.texts.map(t =>
        t.id === id ? { ...t, left: Math.round(t.left + dx), top: Math.round(t.top + dy) } : t
      )
    }));
  }

  function addTextBlock() {
    const id = `t-${Date.now()}`;
    const newBlock: VectorArtboardText = {
      id,
      left: 120,
      top: Math.round(design.height * 0.55),
      width: Math.min(820, design.width - 200),
      fontFamily: design.style === "Editorial Data" ? "Lora" : "'Archivo Black'",
      fontSize: 64,
      color: design.background.toLowerCase() === "#ffffff" || design.background.toLowerCase() === "#ffd84d" || design.background.toLowerCase() === "#e8e4dc" ? "#14141f" : "#ffffff",
      fontWeight: design.style === "Editorial Data" ? 500 : 400,
      lineHeight: 1.08,
      html: "New headline"
    };
    commit({ ...design, texts: [...design.texts, newBlock] });
    setSelectedTextId(id);
    setStatus("Added new editable text block — drag it anywhere on the canvas.");
  }

  function saveDesign() {
    const copy: VectorArtboardDesign = {
      ...structuredClone(design),
      id: design.id.startsWith("saved-vec-") ? design.id : `saved-vec-${Date.now()}`,
      isReference: false
    };
    const next = [copy, ...saved.filter(s => s.id !== copy.id)];
    setSaved(next);
    setDesign(copy);
    try {
      localStorage.setItem(SAVED_VECTOR_KEY, JSON.stringify(next));
      setStatus(`Saved "${copy.name}" to your Vector Artboards.`);
    } catch {
      setStatus("Could not save — browser storage may be full.");
    }
  }

  function downloadFile(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function handleExportHtml() {
    const slug = design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-design";
    downloadFile(`${slug}.html`, exportVectorArtboardToHtml(design), "text/html;charset=utf-8");
    setStatus(`Exported standalone ${slug}.html (exact .d + <svg> + .t format).`);
  }

  function handleExportSvg() {
    const slug = design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-design";
    const textEls = design.texts
      .map(t => {
        const plainLines = t.html.replace(/<[^>]+>/g, line => (/^<br/i.test(line) ? "\n" : "")).split("\n");
        const anchor = t.textAlign === "center" ? "middle" : t.textAlign === "right" ? "end" : "start";
        const x = t.textAlign === "center" ? t.left + t.width / 2 : t.textAlign === "right" ? t.left + t.width : t.left;
        const lh = (t.lineHeight ?? 1.08) * t.fontSize;
        const tspans = plainLines
          .map((ln, idx) => `<tspan x="${x}" dy="${idx === 0 ? 0 : lh}">${ln.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</tspan>`)
          .join("");
        return `<text x="${x}" y="${t.top + t.fontSize * 0.9}" font-family="${t.fontFamily.replace(/"/g, "'")}" font-size="${t.fontSize}" font-weight="${t.fontWeight}" fill="${t.color}" text-anchor="${anchor}">${tspans}</text>`;
      })
      .join("\n");
    const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${design.width}" height="${design.height}" viewBox="0 0 ${design.width} ${design.height}">\n<rect width="${design.width}" height="${design.height}" fill="${design.background}"/>\n${design.svgInner}\n${textEls}\n</svg>`;
    downloadFile(`${slug}.svg`, svgDoc, "image/svg+xml;charset=utf-8");
    setStatus(`Exported vector ${slug}.svg.`);
  }

  async function handleExportPng() {
    try {
      const slug = design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-design";
      const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${design.width}" height="${design.height}" viewBox="0 0 ${design.width} ${design.height}"><rect width="${design.width}" height="${design.height}" fill="${design.background}"/>${design.svgInner}</svg>`;
      const canvas = document.createElement("canvas");
      canvas.width = design.width;
      canvas.height = design.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
      const svgUrl = URL.createObjectURL(svgBlob);
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, design.width, design.height);
          URL.revokeObjectURL(svgUrl);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(svgUrl);
          reject(new Error("Could not render SVG layer."));
        };
        img.src = svgUrl;
      });

      // Draw crisp typography on top
      await document.fonts.ready;
      for (const t of design.texts) {
        const cleanFam = t.fontFamily.replace(/['"]/g, "");
        ctx.font = `${t.fontWeight} ${t.fontSize}px "${cleanFam}", sans-serif`;
        ctx.fillStyle = t.color;
        ctx.textBaseline = "top";
        ctx.textAlign = t.textAlign ?? "left";
        const x = t.textAlign === "center" ? t.left + t.width / 2 : t.textAlign === "right" ? t.left + t.width : t.left;
        const lines = t.html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").split("\n");
        const step = t.fontSize * (t.lineHeight ?? 1.08);
        lines.forEach((line, i) => {
          const text = t.textTransform === "uppercase" ? line.toUpperCase() : line;
          ctx.fillText(text, x, t.top + i * step);
        });
      }

      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `${slug}-${design.width}x${design.height}.png`;
      a.click();
      setStatus(`Downloaded full-res ${design.width}×${design.height} PNG.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not export PNG.");
    }
  }

  return (
    <div className="flex h-[calc(100vh-118px)] min-h-[620px] flex-col gap-2 overflow-hidden">
      {/* Top Toolbar */}
      <div className="glass-panel flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={design.name}
            onChange={e => setDesign(curr => ({ ...curr, name: e.target.value }))}
            aria-label="Vector artboard name"
            className="h-8 w-64 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2.5 text-[12px] font-semibold text-[#f5f5f7] outline-none focus:border-[#ff3746]/50"
          />
          <span className="rounded-md border border-white/[0.1] bg-white/[0.05] px-2 py-1 font-mono text-[10px] text-[#a1a1aa]">
            {design.category} · {design.style} · {design.width}×{design.height}
          </span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={undo} disabled={!past.length} title="Undo" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.1] disabled:opacity-35 cursor-pointer">
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={redo} disabled={!future.length} title="Redo" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.1] disabled:opacity-35 cursor-pointer">
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={saveDesign} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer">
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button type="button" onClick={handleExportHtml} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer">
            <Code2 className="h-3.5 w-3.5" /> HTML
          </button>
          <button type="button" onClick={handleExportSvg} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer">
            <Shapes className="h-3.5 w-3.5" /> SVG
          </button>
          <button
            type="button"
            onClick={() => {
              setStatus("Sending vector artboard to Live Studio…");
              void rasterizeVectorArtboardToPngDataUrl(design)
                .then(dataUrl => {
                  pushExactOverlayToLiveStudio(
                    { id: design.id, name: design.name, dataUrl, width: 1920, height: 1080, transparent: false },
                    { onNavigate: () => router.push("/live?graphics=1") }
                  );
                  setStatus(`Sent “${design.name}” to Live Studio Preview. Click TAKE TO PGM.`);
                })
                .catch(() => setStatus("Could not send artboard to Live Studio."));
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#ff3746]/45 bg-[#d11a2a]/20 px-3 text-[11.5px] font-semibold text-white hover:bg-[#d11a2a]/35 cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5 text-[#ff3746]" /> Send to Live
          </button>
          <button type="button" onClick={() => void handleExportPng()} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3.5 text-[11.5px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer">
            <Download className="h-3.5 w-3.5" /> Export PNG
          </button>
        </div>
      </div>

      {/* 3-Zone Vector Artboard Workspace */}
      <div className="grid min-h-0 flex-1 items-stretch gap-2 overflow-hidden lg:grid-cols-[276px_minmax(0,1fr)_292px]">
        {/* Left: Grouped Reference & Original Artboard Library */}
        <aside className="glass-panel flex h-full min-h-0 flex-col space-y-2.5 overflow-hidden rounded-xl p-3">
          <div className="grid grid-cols-3 gap-1">
            {(["All", "Corporate", "Events"] as const).map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`rounded-lg border py-1 text-[10.5px] font-medium cursor-pointer ${
                  catFilter === c ? "border-white/[0.2] bg-white/[0.14] text-[#f5f5f7]" : "border-transparent bg-white/[0.04] text-[#a1a1aa] hover:text-[#f5f5f7]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(["All", "Bold Swiss", "Editorial Data"] as const).map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setStyleFilter(s)}
                className={`rounded-md border px-1 py-1 text-[9.5px] font-medium cursor-pointer ${
                  styleFilter === s ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.14)] text-[#f5f5f7]" : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa]"
                }`}
              >
                {s === "Editorial Data" ? "Editorial" : s}
              </button>
            ))}
          </div>

          <div className="flex gap-1">
            {(["All", "Reference", "Originals"] as const).map(src => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`flex-1 rounded-md py-1 text-[9.5px] font-medium cursor-pointer ${
                  sourceFilter === src ? "bg-white/[0.13] text-[#f5f5f7]" : "text-[#71717a] hover:text-[#a1a1aa]"
                }`}
              >
                {src}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={`Search ${allDesigns.length} artboards…`}
              className="h-8 w-full rounded-lg border border-white/[0.1] bg-white/[0.04] pl-8 pr-2 text-[11px] text-[#f5f5f7] placeholder:text-[#71717a] outline-none focus:border-[#ff3746]/50"
            />
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {filtered.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  const clone = structuredClone(item);
                  commit(clone);
                  setSelectedTextId(clone.texts[1]?.id ?? clone.texts[0]?.id ?? null);
                  setStatus(`Loaded "${item.name}" (${item.category} · ${item.style}).`);
                }}
                className={`w-full overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                  design.id === item.id ? "border-[#ff3746]/55 bg-white/[0.07]" : "border-white/[0.09] bg-white/[0.03] hover:border-white/[0.2]"
                }`}
              >
                <div className="flex max-h-36 items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black/40">
                  <VectorArtboardPreview design={item} className="w-full max-h-36" />
                </div>
                <div className="p-2">
                  <div className="truncate text-[11px] font-semibold text-[#f5f5f7]">{item.name}</div>
                  <div className="mt-0.5 flex items-center justify-between text-[9.5px] text-[#a1a1aa]">
                    <span>{item.category} · {item.style}</span>
                    <span className="font-mono">{item.formatLabel}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Center: Live Exact Vector Stage */}
        <main className="glass-panel flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[rgba(6,6,9,0.52)] p-4" onClick={() => setSelectedTextId(null)}>
            <VectorArtboardPreview
              design={design}
              selectedTextId={selectedTextId}
              onSelectText={setSelectedTextId}
              onDragText={handleDragText}
              className="max-h-full max-w-full rounded-md shadow-[0_28px_80px_rgba(0,0,0,0.75)] ring-1 ring-white/[0.12]"
            />
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-1 text-[10.5px] text-[#71717a]">
            <span className="truncate">{status}</span>
            <span className="font-mono text-[10px]">Drag any text to reposition · Exact HTML/SVG parity</span>
          </div>
        </main>

        {/* Right: Typography, Shape & Palette Inspector */}
        <aside className="glass-panel h-full min-h-0 space-y-3 overflow-y-auto rounded-xl p-3.5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f5f5f7]">Artboard Inspector</span>
            <button
              type="button"
              onClick={addTextBlock}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-white/[0.14] bg-white/[0.07] px-2 text-[10px] font-medium text-[#f5f5f7] hover:bg-white/[0.13] cursor-pointer"
            >
              <Type className="h-3 w-3" /> + Text
            </button>
          </div>

          {/* Canvas Background & Format */}
          <div className="space-y-2">
            <label className="flex items-center justify-between text-[10.5px] text-[#a1a1aa]">
              <span>Canvas Background</span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] text-[#f5f5f7]">
                {design.background}
                <input
                  type="color"
                  value={design.background.length === 4 ? "#" + design.background.slice(1).split("").map(c => c + c).join("") : design.background}
                  onChange={e => commit({ ...design, background: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border border-white/[0.15] bg-transparent p-0"
                />
              </span>
            </label>
            <select
              value={`${design.width}x${design.height}`}
              onChange={e => {
                const [w, h] = e.target.value.split("x").map(Number);
                const label = e.target.value === "1920x1080" ? "16:9 Slide" : e.target.value === "1240x1754" ? "A4 Poster" : e.target.value === "1080x1350" ? "4:5 Social" : "1:1 Square";
                commit({ ...design, width: w, height: h, formatLabel: label });
              }}
              className="h-8 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 font-mono text-[10.5px] text-[#f5f5f7]"
            >
              <option value="1920x1080">16:9 Slide · 1920×1080</option>
              <option value="1240x1754">A4 Poster · 1240×1754</option>
              <option value="1080x1350">4:5 Social · 1080×1350</option>
              <option value="1080x1080">1:1 Square · 1080×1080</option>
            </select>
          </div>

          {/* Live SVG Artwork Recoloring */}
          <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
              <ImageIcon className="h-3 w-3" /> Recolor Vector Shapes
            </div>
            <div className="flex flex-wrap gap-1.5">
              {svgColors.map(hex => (
                <label key={hex} title={`Replace ${hex} in artwork`} className="flex items-center gap-1 rounded-md border border-white/[0.11] bg-white/[0.04] px-1.5 py-1 text-[9.5px] font-mono text-[#f5f5f7] cursor-pointer">
                  <input
                    type="color"
                    value={hex.length === 4 ? "#" + hex.slice(1).split("").map(c => c + c).join("") : hex}
                    onChange={e => commit({ ...design, svgInner: replaceSvgColor(design.svgInner, hex, e.target.value) })}
                    className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span>{hex}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Add New Geometric Vector Shapes */}
          <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
              <span className="flex items-center gap-1.5"><Shapes className="h-3 w-3" /> Add Vector Shape</span>
              <input type="color" value={newShapeColor} onChange={e => setNewShapeColor(e.target.value)} className="h-5 w-6 cursor-pointer rounded border border-white/[0.12] bg-transparent p-0" />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SHAPE_SNIPPETS.map(sn => (
                <button
                  key={sn.label}
                  type="button"
                  onClick={() => {
                    commit({ ...design, svgInner: design.svgInner + sn.build(design.width, design.height, newShapeColor) });
                    setStatus(`Added vector shape "${sn.label}".`);
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2 text-[10px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                >
                  <Plus className="h-3 w-3 shrink-0" /> <span className="truncate">{sn.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Selected Text Block Editor */}
          <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Selected Text</span>
              {selectedText && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    title="Duplicate text"
                    onClick={() => {
                      const id = `t-${Date.now()}`;
                      commit({
                        ...design,
                        texts: [...design.texts, { ...selectedText, id, top: selectedText.top + 60 }]
                      });
                      setSelectedTextId(id);
                    }}
                    className="rounded border border-white/[0.1] p-1 text-[#a1a1aa] hover:text-[#f5f5f7] cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Delete text"
                    onClick={() => {
                      commit({ ...design, texts: design.texts.filter(t => t.id !== selectedText.id) });
                      setSelectedTextId(null);
                    }}
                    className="rounded border border-[#ff3746]/35 p-1 text-[#ff453a] hover:bg-[rgba(209,26,42,0.16)] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {selectedText ? (
              <div className="space-y-2">
                <textarea
                  rows={3}
                  value={selectedText.html.replace(/<br\s*\/?>/gi, "\n")}
                  onChange={e => updateText(selectedText.id, { html: e.target.value.replace(/\n/g, "<br>") })}
                  className="w-full rounded-lg border border-white/[0.11] bg-white/[0.04] p-2 text-[11.5px] text-[#f5f5f7] outline-none focus:border-[#ff3746]/50"
                />
                <select
                  value={selectedText.fontFamily.replace(/['"]/g, "")}
                  onChange={e => updateText(selectedText.id, { fontFamily: `'${e.target.value}'` })}
                  className="h-8 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 text-[11.5px] text-[#f5f5f7]"
                >
                  {VECTOR_ARTBOARD_FONTS.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5 text-[10px] text-[#a1a1aa]">
                    <span>Size (px)</span>
                    <input type="number" min={14} max={600} value={selectedText.fontSize} onChange={e => updateText(selectedText.id, { fontSize: Number(e.target.value) || 40 })} className="h-7 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 font-mono text-[11px] text-[#f5f5f7]" />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-[#a1a1aa]">
                    <span>Weight</span>
                    <select value={selectedText.fontWeight} onChange={e => updateText(selectedText.id, { fontWeight: Number(e.target.value) })} className="h-7 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 font-mono text-[11px] text-[#f5f5f7]">
                      {[200, 300, 400, 500, 600, 700, 800, 900].map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5 text-[10px] text-[#a1a1aa]">
                    <span>Line height</span>
                    <input type="number" step={0.05} min={0.7} max={2.5} value={selectedText.lineHeight ?? 1.08} onChange={e => updateText(selectedText.id, { lineHeight: Number(e.target.value) || 1.08 })} className="h-7 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 font-mono text-[11px] text-[#f5f5f7]" />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-[#a1a1aa]">
                    <span>Text color</span>
                    <input
                      type="color"
                      value={selectedText.color.length === 4 ? "#" + selectedText.color.slice(1).split("").map(c => c + c).join("") : selectedText.color}
                      onChange={e => updateText(selectedText.id, { color: e.target.value })}
                      className="h-7 w-full cursor-pointer rounded-lg border border-white/[0.12] bg-transparent p-0.5"
                    />
                  </label>
                </div>
                <div className="flex gap-1">
                  {(["left", "center", "right"] as const).map(al => {
                    const Icon = al === "left" ? AlignLeft : al === "center" ? AlignCenter : AlignRight;
                    return (
                      <button
                        key={al}
                        type="button"
                        onClick={() => updateText(selectedText.id, { textAlign: al })}
                        className={`flex h-7 flex-1 items-center justify-center rounded-lg border cursor-pointer ${
                          (selectedText.textAlign ?? "left") === al ? "border-white/[0.2] bg-white/[0.14] text-[#f5f5f7]" : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-white/[0.1] p-3 text-center text-[10.5px] text-[#71717a]">
                Click any text on the canvas to edit font, size, color &amp; spacing.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
