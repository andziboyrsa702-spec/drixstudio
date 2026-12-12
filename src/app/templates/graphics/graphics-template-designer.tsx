"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, ImagePlus, Layers3, Palette, Save, Trash2, WandSparkles, FileUp, Radio } from "lucide-react";
import { parseLiveGraphicTemplate, type LiveGraphicAnimation, type LiveGraphicTemplate } from "@/lib/live-graphic-template";

type Variant = "lower-third" | "full-screen" | "scoreboard" | "podcast" | "church" | "countdown";
type GraphicDesign = {
  id: string;
  name: string;
  category: "Church" | "News" | "Sports" | "Podcast" | "Corporate" | "Events";
  variant: Variant;
  eyebrow: string;
  title: string;
  subtitle: string;
  brandLabel: string;
  accent: string;
  background: string;
  foreground: string;
  muted: string;
  showLogo: boolean;
  showEyebrow: boolean;
  showSubtitle: boolean;
  titleScale: number;
  titleY: number;
  logoDataUrl?: string;
  fontFamily?: string;
  animation?: LiveGraphicAnimation;
  animationDurationMs?: number;
  showTicker?: boolean;
  tickerText?: string;
};
type BrandKit = {
  id: string; name: string; primaryColor: string; accentColor: string;
  surfaceColor: string; textColor: string; fontFamily: string;
  lowerThirdTitle: string; lowerThirdSubtitle: string;
};

const SAVED_KEY = "drix_graphic_templates_v1";
const BRAND_KEY = "drix_brand_kits_v1";
const STARTERS: GraphicDesign[] = [
  { id:"news-prime", name:"Prime News Lower Third", category:"News", variant:"lower-third", eyebrow:"BREAKING NEWS", title:"Headline goes here", subtitle:"Reporter Name  ·  Johannesburg", brandLabel:"DRIX NEWS", accent:"#e5484d", background:"#101722", foreground:"#ffffff", muted:"#c2ccd8", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:100, titleY:760 },
  { id:"church-worship", name:"Worship Service Title", category:"Church", variant:"church", eyebrow:"SUNDAY WORSHIP EXPERIENCE", title:"WELCOME TO WORSHIP", subtitle:"A place of faith, hope and love", brandLabel:"YOUR CHURCH", accent:"#d6b36a", background:"#11131b", foreground:"#fffaf0", muted:"#d5d0c5", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:100, titleY:570 },
  { id:"sports-live", name:"Live Match Scoreboard", category:"Sports", variant:"scoreboard", eyebrow:"LIVE MATCH", title:"CITY UNITED  2 — 1  ROVERS", subtitle:"PREMIER DIVISION  ·  72:18", brandLabel:"DRIX SPORTS", accent:"#28c4b3", background:"#101923", foreground:"#ffffff", muted:"#c5d2df", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:100, titleY:540 },
  { id:"podcast-guest", name:"Podcast Guest Introduction", category:"Podcast", variant:"podcast", eyebrow:"THE CONVERSATION", title:"ALEX MORGAN", subtitle:"Founder · Creative Director", brandLabel:"THE DRIX PODCAST", accent:"#ff784f", background:"#17151a", foreground:"#ffffff", muted:"#d2c8c5", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:100, titleY:760 },
  { id:"corporate-keynote", name:"Corporate Keynote Opener", category:"Corporate", variant:"full-screen", eyebrow:"ANNUAL LEADERSHIP SUMMIT", title:"BUILDING WHAT'S NEXT", subtitle:"Ideas. People. Progress.", brandLabel:"YOUR ORGANISATION", accent:"#6f9cff", background:"#101827", foreground:"#ffffff", muted:"#c4d0e3", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:100, titleY:550 },
  { id:"event-countdown", name:"Event Countdown", category:"Events", variant:"countdown", eyebrow:"WE GO LIVE IN", title:"05:00", subtitle:"Please take your seats", brandLabel:"LIVE EVENT", accent:"#e7b75b", background:"#15120e", foreground:"#fff8e9", muted:"#d8cdb9", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:100, titleY:550 },
  { id:"church-scripture", name:"Scripture & Message Slide", category:"Church", variant:"full-screen", eyebrow:"TODAY'S SCRIPTURE  ·  JOHN 3:16", title:"FOR GOD SO LOVED THE WORLD", subtitle:"Sunday message · Pastor's name", brandLabel:"YOUR CHURCH", accent:"#c9a66b", background:"#171510", foreground:"#fffaf0", muted:"#d8cdbb", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:92, titleY:550 },
  { id:"concert-title", name:"Concert Artist Title", category:"Events", variant:"lower-third", eyebrow:"LIVE PERFORMANCE", title:"ARTIST NAME", subtitle:"Main Stage  ·  Doors open 19:00", brandLabel:"FESTIVAL LIVE", accent:"#c37aff", background:"#17111f", foreground:"#ffffff", muted:"#d8c9e7", showLogo:true, showEyebrow:true, showSubtitle:true, titleScale:110, titleY:760 }
];

function GraphicPreview({ design }: { design: GraphicDesign }) {
  const lower = design.variant === "lower-third" || design.variant === "podcast";
  return (
    <svg viewBox="0 0 1920 1080" role="img" aria-label={design.name + " graphic preview"} className="block h-full w-full" fontFamily={design.fontFamily ?? "Arial, sans-serif"}>
      <defs>
        <linearGradient id="drix-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={design.background} />
          <stop offset="100%" stopColor="#080b11" />
        </linearGradient>
        <linearGradient id="drix-accent" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={design.accent} />
          <stop offset="100%" stopColor={design.accent} stopOpacity=".35" />
        </linearGradient>
        <pattern id="drix-grid" width="72" height="72" patternUnits="userSpaceOnUse">
          <path d="M72 0H0V72" fill="none" stroke="#ffffff" strokeOpacity=".045" strokeWidth="1"/>
        </pattern>
      </defs>
      <rect width="1920" height="1080" fill="url(#drix-bg)" />
      <rect width="1920" height="1080" fill="url(#drix-grid)" />
      <circle cx="1600" cy="180" r="430" fill={design.accent} opacity=".07" />
      <path d="M0 920L650 1080H0Z" fill={design.accent} opacity=".08" />
      {design.showLogo && (
        <g>
          {design.logoDataUrl ? <image href={design.logoDataUrl} x="1510" y="62" width="300" height="112" preserveAspectRatio="xMidYMid meet" /> : (
            <g>
              <rect x="1510" y="62" width="8" height="46" rx="4" fill={design.accent}/>
              <text x="1540" y="98" fill={design.foreground} fontSize="32" fontWeight="800" letterSpacing="4">{design.brandLabel.toUpperCase().slice(0,26)}</text>
            </g>
          )}
        </g>
      )}
      {design.variant === "scoreboard" && (
        <g>
          <rect x="480" y="70" width="960" height="230" rx="22" fill="#080d14" fillOpacity=".94" stroke="#ffffff" strokeOpacity=".12"/>
          <rect x="480" y="70" width="960" height="9" rx="4" fill={design.accent}/>
          <text x="960" y="142" fill={design.accent} textAnchor="middle" fontSize="28" fontWeight="800" letterSpacing="6">{design.eyebrow}</text>
          <text x="960" y="220" fill={design.foreground} textAnchor="middle" fontSize="54" fontWeight="900">{design.title.slice(0,34)}</text>
          <text x="960" y="265" fill={design.muted} textAnchor="middle" fontSize="25">{design.subtitle}</text>
        </g>
      )}
      {design.variant === "countdown" && (
        <g textAnchor="middle">
          {design.showEyebrow && <text x="960" y={design.titleY-180} fill={design.accent} fontSize="34" fontWeight="800" letterSpacing="10">{design.eyebrow}</text>}
          <text x="960" y={design.titleY} fill={design.foreground} fontSize={250*design.titleScale/100} fontWeight="900" letterSpacing="-8">{design.title}</text>
          <rect x="760" y={design.titleY+70} width="400" height="7" rx="4" fill="url(#drix-accent)"/>
          {design.showSubtitle && <text x="960" y={design.titleY+145} fill={design.muted} fontSize="34">{design.subtitle}</text>}
        </g>
      )}
      {design.variant === "church" && (
        <g textAnchor="middle">
          <path d="M500 320H1420" stroke={design.accent} strokeOpacity=".8" strokeWidth="3"/>
          {design.showEyebrow && <text x="960" y="395" fill={design.accent} fontSize="28" fontWeight="700" letterSpacing="8">{design.eyebrow}</text>}
          <text x="960" y={design.titleY} fill={design.foreground} fontSize={86*design.titleScale/100} fontWeight="800" letterSpacing="2">{design.title.slice(0,36)}</text>
          {design.showSubtitle && <text x="960" y={design.titleY+82} fill={design.muted} fontSize="34">{design.subtitle}</text>}
          <path d="M500 760H1420" stroke={design.accent} strokeOpacity=".8" strokeWidth="3"/>
        </g>
      )}
      {design.variant === "full-screen" && (
        <g>
          <rect x="130" y="270" width="12" height="520" rx="6" fill="url(#drix-accent)"/>
          {design.showEyebrow && <text x="205" y="420" fill={design.accent} fontSize="30" fontWeight="800" letterSpacing="7">{design.eyebrow}</text>}
          <text x="200" y="570" fill={design.foreground} fontSize={94*design.titleScale/100} fontWeight="900" letterSpacing="-2">{design.title.slice(0,30)}</text>
          {design.showSubtitle && <text x="205" y="650" fill={design.muted} fontSize="38">{design.subtitle}</text>}
          <path d="M205 720H840" stroke={design.accent} strokeWidth="5"/>
        </g>
      )}
      {lower && (
        <g>
          <rect x="92" y="760" width="1120" height="220" rx="14" fill="#070b12" fillOpacity=".93" stroke="#ffffff" strokeOpacity=".12"/>
          <rect x="92" y="760" width="12" height="220" rx="6" fill="url(#drix-accent)"/>
          {design.variant === "podcast" && <circle cx="225" cy="870" r="72" fill={design.accent} fillOpacity=".18" stroke={design.accent} strokeWidth="4"/>}
          {design.variant === "podcast" && <text x="225" y="885" fill={design.foreground} fontSize="58" fontWeight="800" textAnchor="middle">{design.title.slice(0,1).toUpperCase()}</text>}
          {design.showEyebrow && <text x={design.variant === "podcast" ? 340 : 150} y="830" fill={design.accent} fontSize="24" fontWeight="800" letterSpacing="5">{design.eyebrow}</text>}
          <text x={design.variant === "podcast" ? 340 : 150} y="895" fill={design.foreground} fontSize={58*design.titleScale/100} fontWeight="900">{design.title.slice(0,28)}</text>
          {design.showSubtitle && <text x={design.variant === "podcast" ? 340 : 150} y="940" fill={design.muted} fontSize="27">{design.subtitle.slice(0,64)}</text>}
        </g>
      )}
      {design.showTicker && (
        <g>
          <defs><clipPath id="drix-ticker-clip"><rect x="170" y="1038" width="1750" height="42"/></clipPath></defs>
          <rect x="0" y="1038" width="1920" height="42" fill="#070b12" fillOpacity=".96"/>
          <rect x="0" y="1038" width="160" height="42" fill={design.accent}/>
          <text x="80" y="1066" fill="#ffffff" fontSize="16" fontWeight="800" textAnchor="middle">UPDATES</text>
          <g clipPath="url(#drix-ticker-clip)" style={{ animation: "drix-ticker-loop 16s linear infinite" }}>
            <text x="180" y="1066" fill="#ffffff" fontSize="18" fontWeight="600">{design.tickerText ?? "LATEST UPDATES"}</text>
            <text x="1140" y="1066" fill="#ffffff" fontSize="18" fontWeight="600">{design.tickerText ?? "LATEST UPDATES"}</text>
          </g>
        </g>
      )}
      <text x="96" y="1030" fill={design.muted} opacity=".65" fontSize="18" letterSpacing="4">DRIX STUDIO  /  GRAPHICS</text>
    </svg>
  );
}

export function GraphicsTemplateDesigner() {
  const [design, setDesign] = useState<GraphicDesign>(STARTERS[0]);
  const [saved, setSaved] = useState<GraphicDesign[]>([]);
  const [kits, setKits] = useState<BrandKit[]>([]);
  const [activeKitId, setActiveKitId] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("Choose a visual template, customise it, then save or export.");
  const [logoError, setLogoError] = useState("");
  const [importError, setImportError] = useState("");
  const categories = ["All", "Church", "News", "Sports", "Podcast", "Corporate", "Events"];

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SAVED_KEY);
      if (stored) setSaved(JSON.parse(stored) as GraphicDesign[]);
      const brandRaw = localStorage.getItem(BRAND_KEY);
      if (brandRaw) {
        const parsed = JSON.parse(brandRaw) as BrandKit[];
        setKits(parsed);
        if (parsed[0]) setActiveKitId(parsed[0].id);
      }
      const handoffRaw = localStorage.getItem("drix_graphic_template_handoff_v1");
      if (handoffRaw) {
        const handoff = JSON.parse(handoffRaw) as GraphicDesign;
        if (handoff && typeof handoff.title === "string" && typeof handoff.variant === "string") {
          setDesign(handoff);
          setStatus(`Opened brand-linked template: ${handoff.name}`);
        }
        localStorage.removeItem("drix_graphic_template_handoff_v1");
      }
    } catch { setStatus("Some saved browser data could not be loaded."); }
  }, []);

  const library = useMemo(() => [...saved, ...STARTERS], [saved]);
  const visible = library.filter(item => category === "All" || item.category === category);
  const update = (patch: Partial<GraphicDesign>) => setDesign(current => ({ ...current, ...patch }));
  const packaged = (value: GraphicDesign): LiveGraphicTemplate => ({
    ...value,
    schemaVersion: 1,
    animation: value.animation ?? "fade",
    animationDurationMs: value.animationDurationMs ?? 650,
    showTicker: value.showTicker ?? false,
    tickerText: value.tickerText ?? "LATEST UPDATES  ·  LIVE COVERAGE  ·  THANK YOU FOR WATCHING"
  });

  function applyBrandKit(id: string) {
    const kit = kits.find(item => item.id === id);
    if (!kit) return;
    setActiveKitId(id);
    update({
      accent: kit.accentColor, background: kit.surfaceColor, foreground: kit.textColor,
      muted: kit.primaryColor, brandLabel: kit.name, fontFamily: kit.fontFamily, title: design.title || kit.lowerThirdTitle,
      subtitle: design.subtitle || kit.lowerThirdSubtitle
    });
    setStatus(`Applied brand kit: ${kit.name}`);
  }

  function saveDesign() {
    const item = { ...design, id: `custom-${Date.now()}` };
    const next = [item, ...saved.filter(entry => entry.id !== design.id)];
    setSaved(next);
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { setStatus("Browser storage is full. Remove an older saved design or use a smaller logo."); return; }
    setDesign(item);
    setStatus(`Saved “${item.name}” to your graphics library.`);
  }

  function deleteSaved(id: string) {
    const next = saved.filter(item => item.id !== id);
    setSaved(next);
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { setStatus("Could not update browser storage."); return; }
    setStatus("Saved graphic template deleted.");
  }

  function exportTemplatePackage() {
    const packageData = { format: "drix-studio-graphic-template", version: 1, template: packaged(design) };
    const blob = new Blob([JSON.stringify(packageData, null, 2)], { type: "application/vnd.drix.graphic-template+json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-template"}.drixgraphic.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus("Editable DRIX template package exported with brand and animation settings.");
  }

  async function importTemplatePackage(file?: File) {
    if (!file) return;
    try {
      const template = parseLiveGraphicTemplate(await file.text());
      setDesign({ ...template });
      setImportError("");
      setStatus(`Imported editable template: ${template.name}`);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Could not import this template package.");
    }
  }

  function sendToLiveStudio() {
    const template = packaged(design);
    const handoff = { template, nonce: Date.now() };
    try {
      localStorage.setItem("drix_live_graphic_handoff_v1", JSON.stringify(handoff));
      window.open("/live?graphics=1", "drix-live-studio");
      setStatus("Template sent to Live Studio. Check its Preview monitor, then TAKE TO PGM.");
    } catch {
      setStatus("Could not hand off the template. Check browser storage space and logo size.");
    }
  }

  function exportSvg() {
    const svg = document.querySelector("#drix-graphic-preview svg");
    if (!svg) return;
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const source = new XMLSerializer().serializeToString(copy);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-graphic"}.svg`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus("SVG graphic exported.");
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
      setStatus("Logo added to this design. Save the template to keep it in this browser.");
    };
    reader.onerror = () => setLogoError("Could not read that image.");
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2b3443] bg-[#171c25] p-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><WandSparkles className="h-4 w-4 text-[#79a6ff]"/> Drix Graphics Studio</div>
          <p className="mt-1 text-xs text-[#8e9aab]">Designed broadcast artwork · editable layers · reusable brand styling</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/brand" className="rounded-lg border border-[#3a4558] px-3 py-2 text-xs text-[#d8e0ed] hover:bg-[#252d3a]">Open Brand Kits</Link>
          <button onClick={saveDesign} className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3978ed]"><Save className="h-3.5 w-3.5"/> Save Template</button>
          <button onClick={exportSvg} className="inline-flex items-center gap-2 rounded-lg border border-[#3a4558] px-3 py-2 text-xs text-white hover:bg-[#252d3a]"><Download className="h-3.5 w-3.5"/> Export SVG</button>
          <button onClick={exportTemplatePackage} className="inline-flex items-center gap-2 rounded-lg border border-[#3a4558] px-3 py-2 text-xs text-white hover:bg-[#252d3a]"><Download className="h-3.5 w-3.5"/> Export Template</button>
          <button onClick={sendToLiveStudio} className="inline-flex items-center gap-2 rounded-lg bg-[#285f4c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#33765d]"><Radio className="h-3.5 w-3.5"/> Send to Live</button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#303949] bg-[#141a23] p-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#46536a] px-3 py-2 text-[11px] font-medium text-[#dce5f2] hover:bg-white/5"><FileUp className="h-3.5 w-3.5"/> Import .drixgraphic.json<input type="file" accept=".json,.drixgraphic.json,application/json" className="hidden" onChange={event => { void importTemplatePackage(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
        <span className="text-[10px] text-[#8794a7]">Packages preserve editable layers, brand identity, animation and supported logo assets.</span>
        {importError && <span role="alert" className="text-[10px] text-[#ff8e8e]">{importError}</span>}
      </div>
      <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
        <aside className="space-y-3 rounded-xl border border-[#2b3443] bg-[#171c25] p-3">
          <div className="text-xs font-semibold text-white">Template Library <span className="ml-1 text-[#7e8a9b]">{visible.length}</span></div>
          <div className="flex flex-wrap gap-1">
            {categories.map(item => <button key={item} onClick={() => setCategory(item)} className={`rounded-md px-2 py-1 text-[10px] ${category === item ? "bg-[#2b4774] text-white" : "bg-[#202733] text-[#9ca8b9] hover:text-white"}`}>{item}</button>)}
          </div>
          <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
            {visible.map(item => (
              <button key={item.id} onClick={() => { setDesign({ ...item }); setStatus(`Loaded ${item.name}`); }} className={`w-full rounded-lg border p-2 text-left ${design.id === item.id ? "border-[#4b8bf5] bg-[#202d42]" : "border-[#303a4b] bg-[#1d232d] hover:border-[#53647e]"}`}>
                <div className="mb-2 aspect-video overflow-hidden rounded bg-[#0d121a]"><GraphicPreview design={item}/></div>
                <div className="text-[11px] font-semibold text-white">{item.name}</div>
                <div className="mt-0.5 text-[10px] text-[#8794a7]">{item.category} · 16:9</div>
                {item.id.startsWith("custom-") && <span className="mt-1 inline-block text-[9px] text-[#86b3ff]">SAVED TEMPLATE</span>}
              </button>
            ))}
          </div>
        </aside>

        <section className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><div className="text-sm font-semibold text-white">{design.name}</div><div className="text-[11px] text-[#8491a4]">1920 × 1080 · 16:9 · vector artwork</div></div>
            <div className="text-[10px] text-[#8e9aab]">{status}</div>
          </div>
          <div id="drix-graphic-preview" className="overflow-hidden rounded-xl border border-[#3a4558] bg-[#0b1017] shadow-2xl">
            <style>{`@keyframes drix-fade-in { from { opacity: 0; } to { opacity: 1; } } @keyframes drix-slide-up { from { opacity: 0; transform: translateY(5%); } to { opacity: 1; transform: translateY(0); } } @keyframes drix-slide-left { from { opacity: 0; transform: translateX(5%); } to { opacity: 1; transform: translateX(0); } } @keyframes drix-zoom-in { from { opacity: 0; transform: scale(.92); } to { opacity: 1; transform: scale(1); } } @keyframes drix-ticker-loop { from { transform: translateX(0); } to { transform: translateX(-960px); } }`}</style>
            <div key={`${design.id}-${design.animation ?? "fade"}-${design.animationDurationMs ?? 650}`} className="aspect-video w-full" style={{ animation: design.animation === "none" ? "none" : `drix-${design.animation === "slide-up" ? "slide-up" : design.animation === "slide-left" ? "slide-left" : design.animation === "zoom" ? "zoom-in" : "fade-in"} ${design.animationDurationMs ?? 650}ms ease-out both` }}><GraphicPreview design={design}/></div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#8592a5]"><Layers3 className="h-3.5 w-3.5"/> Editable design layers: background · brand mark · eyebrow · title · subtitle · accent elements</div>
        </section>

        <aside className="space-y-4 rounded-xl border border-[#2b3443] bg-[#171c25] p-4">
          <div className="flex items-center gap-2 border-b border-[#2d3747] pb-3 text-xs font-semibold text-white"><Palette className="h-4 w-4"/> Design &amp; Brand Properties</div>
          <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Template name<input value={design.name} onChange={e => update({ name:e.target.value })} className="h-9 w-full rounded-md border border-[#354052] bg-[#10151d] px-2.5 text-xs text-white"/></label>
          <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Apply existing Brand Kit
            <select value={activeKitId} onChange={e => applyBrandKit(e.target.value)} className="h-9 w-full rounded-md border border-[#354052] bg-[#10151d] px-2.5 text-xs text-white">
              <option value="">Choose a saved Brand Kit</option>{kits.map(kit => <option key={kit.id} value={kit.id}>{kit.name}</option>)}
            </select>
            {kits.length === 0 && <span className="block text-[9px] text-[#78869a]">Create a kit in Brand Library first. Brand kits are stored in this browser.</span>}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {([["accent","Accent"],["background","Background"],["foreground","Main text"],["muted","Secondary text"]] as const).map(([key,label]) => <label key={key} className="space-y-1 text-[10px] text-[#9aa6b7]">{label}<input type="color" value={design[key]} onChange={e => update({ [key]:e.target.value })} className="h-9 w-full cursor-pointer rounded border border-[#354052] bg-[#10151d] p-1"/></label>)}
          </div>
          <div className="space-y-2 border-t border-[#2d3747] pt-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8e9bae]">Motion &amp; timing</div>
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Entrance animation
              <select value={design.animation ?? "fade"} onChange={e => update({ animation: e.target.value as LiveGraphicAnimation })} className="h-8 w-full rounded-md border border-[#354052] bg-[#10151d] px-2 text-xs text-white">
                <option value="none">None</option><option value="fade">Fade</option><option value="slide-up">Slide up</option><option value="slide-left">Slide left</option><option value="zoom">Scale / zoom</option>
              </select>
            </label>
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Animation duration · {design.animationDurationMs ?? 650} ms<input type="range" min="150" max="2500" step="50" value={design.animationDurationMs ?? 650} onChange={e => update({ animationDurationMs:Number(e.target.value) })} className="w-full accent-[#4387f5]"/></label>
            <label className="flex items-center justify-between text-[11px] text-[#c5cfdd]"><span>Scrolling ticker layer</span><input type="checkbox" checked={design.showTicker ?? false} onChange={e => update({ showTicker:e.target.checked })} className="accent-[#4387f5]"/></label>
            {(design.showTicker ?? false) && <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Ticker message<input value={design.tickerText ?? ""} maxLength={240} onChange={e => update({ tickerText:e.target.value })} className="h-9 w-full rounded-md border border-[#354052] bg-[#10151d] px-2.5 text-xs text-white"/></label>}
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8e9bae]">Graphic layers</div>
            {([["showLogo","Brand mark"],["showEyebrow","Eyebrow"],["showSubtitle","Subtitle"]] as const).map(([key,label]) => <label key={key} className="flex items-center justify-between text-[11px] text-[#c5cfdd]"><span>{label}</span><input type="checkbox" checked={design[key]} onChange={e => update({ [key]:e.target.checked })} className="accent-[#4387f5]"/></label>)}
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Brand label<input value={design.brandLabel} maxLength={26} onChange={e => update({ brandLabel:e.target.value })} className="h-8 w-full rounded-md border border-[#354052] bg-[#10151d] px-2 text-xs text-white"/></label>
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Eyebrow<input value={design.eyebrow} maxLength={48} onChange={e => update({ eyebrow:e.target.value })} className="h-8 w-full rounded-md border border-[#354052] bg-[#10151d] px-2 text-xs text-white"/></label>
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Main title<input value={design.title} maxLength={64} onChange={e => update({ title:e.target.value })} className="h-9 w-full rounded-md border border-[#354052] bg-[#10151d] px-2.5 text-xs text-white"/></label>
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Subtitle<input value={design.subtitle} maxLength={100} onChange={e => update({ subtitle:e.target.value })} className="h-9 w-full rounded-md border border-[#354052] bg-[#10151d] px-2.5 text-xs text-white"/></label>
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Title scale · {design.titleScale}%<input type="range" min="70" max="125" value={design.titleScale} onChange={e => update({ titleScale:Number(e.target.value) })} className="w-full accent-[#4387f5]"/></label>
            <label className="block space-y-1 text-[10px] text-[#9aa6b7]">Title vertical position · {design.titleY}<input type="range" min="400" max="850" value={design.titleY} onChange={e => update({ titleY:Number(e.target.value) })} className="w-full accent-[#4387f5]"/></label>
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-[#43516a] p-2 text-[10px] text-[#c4cfde]"><ImagePlus className="h-4 w-4"/> Upload logo (PNG, JPG, WebP · max 700 KB)<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => uploadLogo(e.target.files?.[0])}/></label>
            {logoError && <p className="text-[10px] text-[#ff8e8e]">{logoError}</p>}
            {design.logoDataUrl && <button onClick={() => update({ logoDataUrl:undefined })} className="text-[10px] text-[#f19a9a]">Remove uploaded logo</button>}
          </div>
          {design.id.startsWith("custom-") && <button onClick={() => deleteSaved(design.id)} className="inline-flex items-center gap-2 text-[10px] text-[#f19a9a]"><Trash2 className="h-3.5 w-3.5"/> Delete saved template</button>}
        </aside>
      </div>
    </div>
  );
}
