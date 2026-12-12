"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatBytes } from "@/lib/timecode";
import { ArrowDownToLine, BookOpen, Check, Copy, FileImage, FileJson, FileText, History, Image as ImageIcon, Layers3, Palette, Plus, Radio, ShieldCheck, Sparkles, Type, Upload } from "lucide-react";

type Status = "draft" | "in_review" | "approved" | "archived";
type BrandIdentity = {
  primaryColor: string; accentColor: string; surfaceColor: string; textColor: string;
  fontFamily: string; lowerThirdTitle: string; lowerThirdSubtitle: string;
  watermarkPosition: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  watermarkOpacity: number;
  palette: { name: string; hex: string; role: string }[];
  typography: { heading: string; body: string; caption: string; weights: string };
  voice: { tone: string; keywords: string; avoid: string };
  imagery: { direction: string; treatment: string };
  patterns: string;
  guidelines: string;
  logoVariants: { name: string; usage: string; assetId?: string }[];
};
type BrandKit = {
  id: string; name: string; description: string; status: Status; version: number;
  project_id: string | null; identity: BrandIdentity; review_note: string;
};
type LogoAsset = {
  id: string; project_id: string; projectName: string; original_filename: string;
  mime_type: string | null; size_bytes: number | null; signedUrl: string | null;
  metadata?: Record<string, unknown>;
};
type GraphicTemplate = { id: string; name: string; category: string; template_data: Record<string, unknown>; is_favorite: boolean; brand_kit_id: string | null };
type Version = { id: string; brand_kit_id: string; version: number; snapshot: Record<string, unknown>; created_at: string };

const FONT_OPTIONS = [
  { label: "San Francisco", value: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' },
  { label: "Clash Grotesk", value: '"Clash Grotesk", sans-serif' },
  { label: "Poppins", value: '"Poppins", sans-serif' },
  { label: "DM Sans", value: '"DM Sans", sans-serif' }
];
const DEFAULT_IDENTITY: BrandIdentity = {
  primaryColor: "#F2F2F2", accentColor: "#E5484D", surfaceColor: "#0E0E0E", textColor: "#FFFFFF",
  fontFamily: FONT_OPTIONS[0].value, lowerThirdTitle: "DRIX STUDIO", lowerThirdSubtitle: "Executive Production",
  watermarkPosition: "top-right", watermarkOpacity: 85,
  palette: [
    { name: "Primary", hex: "#F2F2F2", role: "primary" },
    { name: "Accent", hex: "#E5484D", role: "accent" },
    { name: "Surface", hex: "#0E0E0E", role: "surface" },
    { name: "Text", hex: "#FFFFFF", role: "text" }
  ],
  typography: { heading: "San Francisco", body: "DM Sans", caption: "DM Sans", weights: "400, 500, 600, 700, 800" },
  voice: { tone: "Confident, clear, human", keywords: "Precise, modern, purposeful", avoid: "Unclear jargon, exaggerated claims" },
  imagery: { direction: "Cinematic, authentic, intentional", treatment: "Natural contrast; preserve realistic skin tones and brand colour accuracy" },
  patterns: "Use restrained geometry, consistent spacing and purposeful negative space.",
  guidelines: "Protect clear space around logos. Never stretch, recolour or place marks on low-contrast backgrounds. Use approved colour and typography tokens.",
  logoVariants: [
    { name: "Primary", usage: "Default identity on light or neutral backgrounds" },
    { name: "Reverse", usage: "White mark on dark backgrounds" },
    { name: "Monochrome", usage: "Single-colour production and watermark use" },
    { name: "Icon", usage: "Compact avatar, app and corner bug" }
  ]
};
const SECTIONS = [
  ["overview", "Overview", Sparkles], ["identity", "Identity builder", Layers3],
  ["logos", "Logo vault", ImageIcon], ["colours", "Colour studio", Palette],
  ["type", "Typography", Type], ["broadcast", "Broadcast identity", Radio],
  ["templates", "Graphics & templates", FileImage], ["guidelines", "Brand guidelines", BookOpen],
  ["governance", "Team & approvals", ShieldCheck], ["export", "Export centre", ArrowDownToLine]
] as const;
type Section = typeof SECTIONS[number][0];

function hexToRgb(hex: string) {
  const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "000000";
  return { r: parseInt(clean.slice(0,2),16), g: parseInt(clean.slice(2,4),16), b: parseInt(clean.slice(4,6),16) };
}
function luminance(hex: string) {
  const c = Object.values(hexToRgb(hex)).map(v => { const n=v/255; return n<=0.04045?n/12.92:Math.pow((n+0.055)/1.055,2.4); });
  return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];
}
function contrast(a: string,b: string) { const x=luminance(a),y=luminance(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }
function rgbToHsl(hex: string) {
  const {r:rr,g:gg,b:bb}=hexToRgb(hex); const r=rr/255,g=gg/255,b=bb/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min; let h=0,s=0; const l=(max+min)/2;
  if(d){s=d/(1-Math.abs(2*l-1));switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}
  return `HSL(${Math.round(h)}°, ${Math.round(s*100)}%, ${Math.round(l*100)}%)`;
}
function rgbToCmyk(hex: string) {
  const {r,g,b}=hexToRgb(hex); const k=1-Math.max(r,g,b)/255;
  if(k===1)return "CMYK(0%, 0%, 0%, 100%)";
  const c=(1-r/255-k)/(1-k),m=(1-g/255-k)/(1-k),y=(1-b/255-k)/(1-k);
  return `CMYK(${Math.round(c*100)}%, ${Math.round(m*100)}%, ${Math.round(y*100)}%, ${Math.round(k*100)}%)`;
}
function download(name: string, content: string, type: string) {
  const url=URL.createObjectURL(new Blob([content],{type})); const a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
function statusLabel(s: Status) { return s==="in_review"?"In review":s==="approved"?"Approved":s==="archived"?"Archived":"Draft"; }

export function BrandStudioClient({ projects, initialLogos, initialKits, initialTemplates, initialVersions, userId }: {
  projects: {id:string;name:string}[]; initialLogos: LogoAsset[]; initialKits: BrandKit[];
  initialTemplates: GraphicTemplate[]; initialVersions: Version[]; userId: string;
}) {
  const [kits,setKits]=useState(initialKits); const [activeId,setActiveId]=useState(initialKits[0]?.id ?? "");
  const [section,setSection]=useState<Section>("overview"); const [logos,setLogos]=useState(initialLogos);
  const [templates,setTemplates]=useState(initialTemplates); const [versions,setVersions]=useState(initialVersions);
  const [selectedLogo,setSelectedLogo]=useState(initialLogos[0]?.id ?? "");
  const [projectId,setProjectId]=useState(projects[0]?.id ?? "");
  const [search,setSearch]=useState(""); const [uploading,setUploading]=useState(false);
  const [saving,setSaving]=useState(false); const [status,setStatus]=useState("Your brand system is ready.");
  const [copyState,setCopyState]=useState(""); const [previewBg,setPreviewBg]=useState<"dark"|"light"|"alpha"|"key">("dark");
  const fileRef=useRef<HTMLInputElement>(null);

  // One-time bridge for existing browser-only kits. The cloud record becomes
  // the source of truth; the legacy key remains mirrored for Graphics Studio.
  useEffect(() => {
    if (initialKits.length) return;
    let cancelled = false;
    async function migrateLegacyKits() {
      try {
        const raw = window.localStorage.getItem("drix_brand_kits_v1");
        if (!raw) return;
        const legacy = JSON.parse(raw) as Array<Record<string, unknown>>;
        if (!Array.isArray(legacy) || !legacy.length) return;
        const rows = legacy.slice(0, 25).map(old => ({
          owner_id: userId,
          project_id: null,
          name: typeof old.name === "string" ? old.name.slice(0, 120) : "Imported Brand Identity",
          description: "Migrated from this browser's previous Brand Library.",
          status: "draft",
          version: 1,
          identity_data: {
            ...DEFAULT_IDENTITY,
            primaryColor: typeof old.primaryColor === "string" ? old.primaryColor : DEFAULT_IDENTITY.primaryColor,
            accentColor: typeof old.accentColor === "string" ? old.accentColor : DEFAULT_IDENTITY.accentColor,
            surfaceColor: typeof old.surfaceColor === "string" ? old.surfaceColor : DEFAULT_IDENTITY.surfaceColor,
            textColor: typeof old.textColor === "string" ? old.textColor : DEFAULT_IDENTITY.textColor,
            fontFamily: typeof old.fontFamily === "string" ? old.fontFamily : DEFAULT_IDENTITY.fontFamily,
            lowerThirdTitle: typeof old.lowerThirdTitle === "string" ? old.lowerThirdTitle : DEFAULT_IDENTITY.lowerThirdTitle,
            lowerThirdSubtitle: typeof old.lowerThirdSubtitle === "string" ? old.lowerThirdSubtitle : DEFAULT_IDENTITY.lowerThirdSubtitle,
            watermarkPosition: old.watermarkPosition ?? DEFAULT_IDENTITY.watermarkPosition,
            watermarkOpacity: typeof old.watermarkOpacity === "number" ? old.watermarkOpacity : DEFAULT_IDENTITY.watermarkOpacity
          }
        }));
        const { data, error } = await createClient().from("brand_kits").insert(rows).select("id,name,description,status,version,project_id,identity_data,review_note");
        if (error) throw error;
        if (cancelled || !data?.length) return;
        const migrated: BrandKit[] = data.map(row => ({
          id: row.id, name: row.name, description: row.description, status: row.status,
          version: row.version, project_id: row.project_id, identity: row.identity_data as BrandIdentity,
          review_note: row.review_note ?? ""
        }));
        setKits(migrated);
        setActiveId(migrated[0].id);
        setStatus(`Imported ${migrated.length} existing browser brand kit(s) into cloud storage.`);
      } catch (error) {
        if (!cancelled) setStatus(`Legacy kit import could not complete: ${error instanceof Error ? error.message : "Unknown error"}`);
      }
    }
    void migrateLegacyKits();
    return () => { cancelled = true; };
  }, [initialKits.length, userId]);
  const active=kits.find(k=>k.id===activeId) ?? null;
  const visibleLogos=useMemo(()=>logos.filter(l=>l.original_filename.toLowerCase().includes(search.toLowerCase())),[logos,search]);
  const selected=logos.find(l=>l.id===selectedLogo) ?? logos[0] ?? null;

  function patchIdentity(patch: Partial<BrandIdentity>) {
    if(!active)return;
    setKits(current=>current.map(k=>{
      if(k.id!==active.id)return k;
      const next={...k.identity,...patch};
      const colourRoles:[keyof Pick<BrandIdentity,"primaryColor"|"accentColor"|"surfaceColor"|"textColor">,string][]=[
        ["primaryColor","primary"],["accentColor","accent"],["surfaceColor","surface"],["textColor","text"]
      ];
      if(patch.palette){
        for(const [field,role] of colourRoles){const match=patch.palette.find(token=>token.role===role||token.name.toLowerCase()===role);if(match)next[field]=match.hex;}
      } else {
        next.palette=[...k.identity.palette];
        for(const [field,role] of colourRoles){if(patch[field]){const index=next.palette.findIndex(token=>token.role===role||token.name.toLowerCase()===role);if(index>=0)next.palette[index]={...next.palette[index],hex:patch[field] as string};}}
      }
      return {...k,identity:next};
    }));
  }
  function patchKit(patch: Partial<BrandKit>) {
    if(!active)return; setKits(current=>current.map(k=>k.id===active.id?{...k,...patch}:k));
  }
  async function createKit() {
    const supabase=createClient(); const row={owner_id:userId,project_id:projectId||null,name:"New Brand Identity",description:"",status:"draft",identity_data:DEFAULT_IDENTITY,version:1};
    const {data,error}=await supabase.from("brand_kits").insert(row).select("*").single();
    if(error||!data){setStatus(`Could not create identity: ${error?.message ?? "Unknown error"}`);return;}
    const kit:BrandKit={id:data.id,name:data.name,description:data.description,status:data.status,version:data.version,project_id:data.project_id,identity:data.identity_data as BrandIdentity,review_note:data.review_note??""};
    setKits(current=>[kit,...current]);setActiveId(kit.id);setSection("identity");setStatus("New cloud brand identity created.");
  }
  async function saveKit() {
    if(!active)return;setSaving(true);
    try{
      const supabase=createClient();const nextVersion=active.version+1;
      const {error}=await supabase.from("brand_kits").update({
        name:active.name,description:active.description,status:active.status,identity_data:active.identity,
        version:nextVersion,project_id:active.project_id,review_note:active.review_note,updated_at:new Date().toISOString()
      }).eq("id",active.id).eq("owner_id",userId).select("id").single();
      if(error)throw error;
      const updated={...active,version:nextVersion};setKits(current=>current.map(k=>k.id===active.id?updated:k));
      const {data:history}=await supabase.from("brand_kit_versions").select("id,brand_kit_id,version,snapshot,created_at").eq("brand_kit_id",active.id).order("created_at",{ascending:false}).limit(50);
      if(history)setVersions(current=>[...history.filter(row=>!current.some(v=>v.id===row.id)),...current].slice(0,100));
      try{
        localStorage.setItem("drix_brand_kits_v1",JSON.stringify(kits.map(k=>({
          id:k.id,name:k.name,primaryColor:k.identity.primaryColor,accentColor:k.identity.accentColor,
          surfaceColor:k.identity.surfaceColor,textColor:k.identity.textColor,fontFamily:k.identity.fontFamily,
          lowerThirdTitle:k.identity.lowerThirdTitle,lowerThirdSubtitle:k.identity.lowerThirdSubtitle,
          watermarkPosition:k.identity.watermarkPosition,watermarkOpacity:k.identity.watermarkOpacity
        }))));
      }catch{/* legacy bridge is best effort */}
      setStatus(`Saved ${active.name} · version ${nextVersion}`);
    }catch(e){setStatus(`Save failed: ${e instanceof Error?e.message:"Unknown error"}`);}
    finally{setSaving(false);}
  }
  async function uploadLogo(file?:File) {
    if(!file)return;
    if(!projectId){setStatus("Choose a project before uploading an asset.");return;}
    const allowed=["image/png","image/jpeg","image/webp"];
    if(!allowed.includes(file.type)||file.size>15*1024*1024){setStatus("Use PNG, JPEG or WebP files up to 15 MB. SVG is disabled until server-side sanitisation is available.");return;}
    setUploading(true);
    try{
      const supabase=createClient();const safe=file.name.replace(/[^a-zA-Z0-9._-]+/g,"-").slice(-100);
      const path=`${projectId}/brand-${crypto.randomUUID()}-${safe}`;
      const {error:uploadError}=await supabase.storage.from("project-media").upload(path,file,{contentType:file.type,upsert:false});
      if(uploadError)throw uploadError;
      const {data,error}=await supabase.from("media_assets").insert({
        project_id:projectId,uploaded_by:userId,bucket_id:"project-media",object_path:path,
        original_filename:file.name,media_type:"image",mime_type:file.type,size_bytes:file.size,
        metadata:{folder:"Brand Library",brand_kit_id:active?.id??null,asset_role:"logo"}
      }).select("id,project_id,original_filename,mime_type,size_bytes,metadata").single();
      if(error||!data)throw error??new Error("Asset metadata could not be saved");
      const {data:signed}=await supabase.storage.from("project-media").createSignedUrl(path,3600);
      setLogos(current=>[{...data,projectName:projects.find(p=>p.id===projectId)?.name??"Project",signedUrl:signed?.signedUrl??null},...current]);
      setSelectedLogo(data.id);setStatus(`Uploaded ${file.name} to the private Brand Library vault.`);
    }catch(e){setStatus(`Upload failed: ${e instanceof Error?e.message:"Unknown error"}`);}
    finally{setUploading(false);}
  }
  async function createTemplate(category:string,variant:string) {
    if(!active){setStatus("Create a brand identity first.");return;}
    const categoryMap:Record<string,"Church"|"News"|"Sports"|"Podcast"|"Corporate"|"Events">={Broadcast:"News",News:"News",Sports:"Sports",Events:"Events",Social:"Events",Podcast:"Podcast"};
    const variantMap:Record<string,"lower-third"|"full-screen"|"scoreboard"|"podcast"|"church"|"countdown">={"lower-third":"lower-third",ticker:"lower-third","breaking-news":"lower-third",scoreboard:"scoreboard","title-card":"full-screen","square-post":"full-screen","vertical-story":"full-screen","guest-intro":"podcast"};
    const design={
      id:`brand-${crypto.randomUUID()}`,name:`${category} ${variant.replaceAll("-"," ")}`,
      category:categoryMap[category]??"Events",variant:variantMap[variant]??"lower-third",
      eyebrow:category.toUpperCase(),title:"Your headline",subtitle:"Supporting information",
      brandLabel:active.name.slice(0,26),accent:active.identity.accentColor,
      background:active.identity.surfaceColor,foreground:active.identity.textColor,
      muted:active.identity.primaryColor,showLogo:true,showEyebrow:true,showSubtitle:true,
      titleScale:100,titleY:760,fontFamily:active.identity.fontFamily
    };
    const template={schemaVersion:1,design,brand:{accent:active.identity.accentColor,background:active.identity.surfaceColor,foreground:active.identity.textColor,fontFamily:active.identity.fontFamily},canvas:{width:1920,height:1080,ratio:"16:9"},layers:["background","brand-mark","eyebrow","title","subtitle","accent"]};
    const supabase=createClient();const {data,error}=await supabase.from("brand_graphic_templates").insert({owner_id:userId,brand_kit_id:active.id,name:`${category} ${variant.replaceAll("-"," ")}`,category,template_data:template}).select("*").single();
    if(error||!data){setStatus(`Template save failed: ${error?.message??"Unknown error"}`);return;}
    setTemplates(current=>[data as GraphicTemplate,...current]);setStatus("Brand-linked editable template record created.");
  }
  function openTemplate(item:GraphicTemplate) {
    const design=item.template_data.design;
    if(!design||typeof design!=="object"||typeof (design as Record<string,unknown>).title!=="string"){
      setStatus("This saved template does not contain an editable Graphics Studio design.");
      return;
    }
    try{
      localStorage.setItem("drix_graphic_template_handoff_v1",JSON.stringify(design));
      window.location.href="/templates/graphics";
    }catch{setStatus("Could not hand off the template to Graphics Studio.");}
  }
  async function toggleFavorite(item:GraphicTemplate) {
    const supabase=createClient();const {error}=await supabase.from("brand_graphic_templates").update({is_favorite:!item.is_favorite}).eq("id",item.id).eq("owner_id",userId);
    if(error){setStatus(error.message);return;}setTemplates(current=>current.map(t=>t.id===item.id?{...t,is_favorite:!item.is_favorite}:t));
  }
  async function changeStatus(next:Status) {
    if(!active)return;
    const supabase=createClient();const payload:Record<string,unknown>={status:next,updated_at:new Date().toISOString()};
    if(next==="approved"){payload.reviewed_by=userId;payload.reviewed_at=new Date().toISOString();}
    const {error}=await supabase.from("brand_kits").update(payload).eq("id",active.id).eq("owner_id",userId);
    if(error){setStatus(`Approval update failed: ${error.message}`);return;}
    patchKit({status:next});setStatus(`Brand identity moved to ${statusLabel(next)}.`);
  }
  async function rollback(version:Version) {
    if(!active)return;
    const snapshot=version.snapshot as unknown as BrandIdentity;
    patchIdentity(snapshot);setStatus(`Version ${version.version} loaded into the editor. Save to create a new version.`);
  }
  function copy(value:string) { void navigator.clipboard.writeText(value);setCopyState(value);window.setTimeout(()=>setCopyState(""),1200); }
  function exportJson() {
    if(!active)return;
    download(`${active.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")}.drixbrand.json`,JSON.stringify({format:"drix-brand-identity",schemaVersion:1,brand:{...active,identity:active.identity},assets:logos.filter(l=>l.metadata?.brand_kit_id===active.id).map(l=>({name:l.original_filename,mimeType:l.mime_type,project:l.projectName}))},null,2),"application/json");
  }
  function exportCss() {
    if(!active)return;const i=active.identity;
    const css=`:root {\n  --brand-primary: ${i.primaryColor};\n  --brand-accent: ${i.accentColor};\n  --brand-surface: ${i.surfaceColor};\n  --brand-text: ${i.textColor};\n  --brand-font: ${i.fontFamily};\n}\n`;
    download("brand-tokens.css",css,"text/css");
  }
  function exportGuidelines() { window.print(); }
  const i=active?.identity ?? DEFAULT_IDENTITY;
  const contrastRatio=contrast(i.textColor,i.surfaceColor);
  const activeLogo=logos.find(l=>l.id===i.logoVariants[0]?.assetId)??selected;
  const wmClass=i.watermarkPosition==="top-left"?"top-5 left-5":i.watermarkPosition==="top-right"?"top-5 right-5":i.watermarkPosition==="bottom-left"?"bottom-5 left-5":"bottom-5 right-5";

  return <div className="mx-auto max-w-[1600px] space-y-4">
    <style>{`@media print { body { background: white !important; color: #111 !important; } .brand-no-print { display:none !important; } .brand-print { display:block !important; color:#111 !important; } }`}</style>
    <div className="brand-no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2c3442] bg-[#171c25] p-4">
      <div><div className="flex items-center gap-2 text-sm font-semibold text-white"><Sparkles className="h-4 w-4 text-[#7da8ff]"/> DRIX Brand Studio</div><p className="mt-1 text-xs text-[#8e9aab]">One source of truth for identity, production assets, graphics and brand governance.</p></div>
      <div className="flex flex-wrap items-center gap-2">
        {active&&<><span className="rounded-md border border-[#354052] px-2.5 py-2 text-[11px] text-[#b8c4d5]">v{active.version}</span><button onClick={()=>void saveKit()} disabled={saving} className="rounded-md bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Save changes"}</button></>}
        <button onClick={()=>void createKit()} className="inline-flex items-center gap-1.5 rounded-md border border-[#40506a] px-3 py-2 text-xs text-white"><Plus className="h-3.5 w-3.5"/> New identity</button>
      </div>
    </div>
    <div className="brand-no-print grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="rounded-xl border border-[#2c3442] bg-[#171c25] p-3">
        <div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-white">Brand workspace</span><span className="text-[10px] text-[#8390a3]">{kits.length} identities</span></div>
        <div className="mb-3 space-y-1">
          {kits.map(k=><button key={k.id} onClick={()=>{setActiveId(k.id);setProjectId(k.project_id??"");}} className={`w-full rounded-lg border px-2.5 py-2 text-left ${activeId===k.id?"border-[#4a83e8] bg-[#202d42]":"border-transparent hover:bg-[#222a36]"}`}><span className="block truncate text-[11px] font-medium text-white">{k.name}</span><span className="mt-1 block text-[9px] text-[#8794a7]">{statusLabel(k.status)} · v{k.version}</span></button>)}
          {!kits.length&&<p className="px-2 py-4 text-[10px] text-[#8b98aa]">Create your first brand identity to begin.</p>}
        </div>
        <div className="space-y-1 border-t border-[#2d3747] pt-3">
          {SECTIONS.map(([id,label,Icon])=><button key={id} onClick={()=>setSection(id)} className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[11px] ${section===id?"bg-[#2a3d5b] text-white":"text-[#aab5c5] hover:bg-[#222a36] hover:text-white"}`}><Icon className="h-3.5 w-3.5"/>{label}</button>)}
        </div>
        <div className="mt-3 border-t border-[#2d3747] pt-3"><div className="text-[9px] text-[#78869a]">CONNECTED WORKFLOWS</div><Link href="/templates/graphics" className="mt-2 block text-[10px] text-[#9fc0ff] hover:text-white">Open Graphics Studio ↗</Link>{projectId&&<Link href={`/editor/${projectId}`} className="mt-1 block text-[10px] text-[#9fc0ff] hover:text-white">Open Video Editor ↗</Link>}</div>
      </aside>
      <main className="min-w-0 space-y-4">
        {!active?<div className="rounded-xl border border-dashed border-[#3b4658] bg-[#171c25] p-12 text-center"><Sparkles className="mx-auto h-8 w-8 text-[#7298d8]"/><h2 className="mt-3 text-lg font-semibold text-white">Build your first brand identity</h2><p className="mx-auto mt-2 max-w-md text-xs text-[#8c99aa]">Create a cloud-saved identity with logo variants, design tokens, typography, broadcast rules, reusable templates and approval history.</p><button onClick={()=>void createKit()} className="mt-5 rounded-lg bg-[#2563eb] px-4 py-2.5 text-xs font-semibold text-white">Create brand identity</button></div>:<>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2c3442] bg-[#171c25] p-3">
            <div className="min-w-0 flex-1"><input value={active.name} onChange={e=>patchKit({name:e.target.value})} className="w-full bg-transparent text-sm font-semibold text-white outline-none" aria-label="Brand identity name"/><input value={active.description} onChange={e=>patchKit({description:e.target.value})} placeholder="Add a short brand description…" className="mt-1 w-full bg-transparent text-[10px] text-[#8f9caf] outline-none"/></div>
            <div className="flex items-center gap-2"><span className={`rounded-md px-2 py-1 text-[10px] ${active.status==="approved"?"bg-[#183c30] text-[#8fe0b5]":"bg-[#292f3b] text-[#b8c3d2]"}`}>{statusLabel(active.status)}</span><select value={projectId} onChange={e=>{setProjectId(e.target.value);patchKit({project_id:e.target.value||null});}} className="max-w-[150px] rounded-md border border-[#374255] bg-[#10151d] px-2 py-1.5 text-[10px] text-white"><option value="">Personal library</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          </div>
          {section==="overview"&&<div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[[ "Brand assets",logos.length,"Logo & image files"],["Saved templates",templates.filter(t=>t.brand_kit_id===active.id).length,"Reusable graphic layouts"],["Identity version",`v${active.version}`,"Cloud revision history"],["Colour contrast",contrastRatio.toFixed(2)+":1",contrastRatio>=4.5?"Meets normal text AA":"Needs contrast review"]].map(([label,value,sub])=><div key={String(label)} className="rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><div className="text-[10px] text-[#8996a8]">{label}</div><div className="mt-2 text-2xl font-semibold text-white">{value}</div><div className="mt-1 text-[9px] text-[#78869a]">{sub}</div></div>)}</div>
            <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]"><section className="rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="text-xs font-semibold text-white">Identity at a glance</h3><div className="mt-4 flex gap-2">{i.palette.map(c=><div key={c.name} className="min-w-0 flex-1"><div className="h-16 rounded-lg border border-white/10" style={{background:c.hex}}/><div className="mt-2 truncate text-[9px] text-[#b9c4d3]">{c.name}</div><div className="text-[9px] text-[#7e8b9e]">{c.hex}</div></div>)}</div><div className="mt-4 rounded-lg bg-[#10151d] p-4" style={{fontFamily:i.fontFamily}}><div className="text-[9px] uppercase tracking-[.2em]" style={{color:i.accentColor}}>Typography preview</div><div className="mt-2 text-2xl font-bold text-white">Make every frame count.</div><div className="mt-1 text-xs text-[#aeb9c8]">A consistent identity across every production surface.</div></div></section>
              <section className="rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="text-xs font-semibold text-white">Quick actions</h3><div className="mt-3 grid grid-cols-2 gap-2">{[["Edit identity","identity"],["Manage logos","logos"],["Build graphics","templates"],["Export guidelines","export"]].map(([label,target])=><button key={target} onClick={()=>setSection(target as Section)} className="rounded-lg border border-[#364154] bg-[#1c2430] p-3 text-left text-[10px] text-[#dce5f2] hover:border-[#628bd0]">{label} ↗</button>)}</div><div className="mt-4 text-[10px] text-[#8290a4]">Recent activity: {new Date().toLocaleDateString()} · {active.name} · v{active.version}</div></section></div>
          </div>}
          {section==="identity"&&<div className="grid gap-4 lg:grid-cols-2">
            <section className="space-y-3 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="text-xs font-semibold text-white">Brand identity system</h3><label className="block text-[10px] text-[#9ba8b9]">Primary brand colour<input type="color" value={i.primaryColor} onChange={e=>patchIdentity({primaryColor:e.target.value})} className="mt-1 h-10 w-full rounded border border-[#3b4658] bg-transparent"/></label><label className="block text-[10px] text-[#9ba8b9]">Accent colour<input type="color" value={i.accentColor} onChange={e=>patchIdentity({accentColor:e.target.value})} className="mt-1 h-10 w-full rounded border border-[#3b4658] bg-transparent"/></label><label className="block text-[10px] text-[#9ba8b9]">Surface colour<input type="color" value={i.surfaceColor} onChange={e=>patchIdentity({surfaceColor:e.target.value})} className="mt-1 h-10 w-full rounded border border-[#3b4658] bg-transparent"/></label><label className="block text-[10px] text-[#9ba8b9]">Text colour<input type="color" value={i.textColor} onChange={e=>patchIdentity({textColor:e.target.value})} className="mt-1 h-10 w-full rounded border border-[#3b4658] bg-transparent"/></label><div className="text-[10px] text-[#9ba8b9]">Contrast: <strong className={contrastRatio>=4.5?"text-[#8fe0b5]":"text-[#ffbf78]"}>{contrastRatio.toFixed(2)}:1</strong> · WCAG AA normal text target 4.5:1</div></section>
            <section className="space-y-3 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="text-xs font-semibold text-white">Logo usage & brand voice</h3>{i.logoVariants.map((v,n)=><div key={v.name} className="grid grid-cols-[100px_1fr] gap-2"><input value={v.name} onChange={e=>patchIdentity({logoVariants:i.logoVariants.map((x,j)=>j===n?{...x,name:e.target.value}:x)})} className="rounded border border-[#364154] bg-[#10151d] px-2 py-2 text-[10px] text-white"/><input value={v.usage} onChange={e=>patchIdentity({logoVariants:i.logoVariants.map((x,j)=>j===n?{...x,usage:e.target.value}:x)})} className="rounded border border-[#364154] bg-[#10151d] px-2 py-2 text-[10px] text-white"/><select value={v.assetId??""} onChange={e=>patchIdentity({logoVariants:i.logoVariants.map((x,j)=>j===n?{...x,assetId:e.target.value||undefined}:x)})} className="col-span-2 h-8 rounded border border-[#364154] bg-[#10151d] px-2 text-[10px] text-white"><option value="">No asset linked</option>{logos.map(asset=><option key={asset.id} value={asset.id}>{asset.original_filename}</option>)}</select></div>)}<label className="block text-[10px] text-[#9ba8b9]">Brand tone<input value={i.voice.tone} onChange={e=>patchIdentity({voice:{...i.voice,tone:e.target.value}})} className="mt-1 h-9 w-full rounded border border-[#364154] bg-[#10151d] px-2 text-xs text-white"/></label><label className="block text-[10px] text-[#9ba8b9]">Brand keywords<textarea value={i.voice.keywords} onChange={e=>patchIdentity({voice:{...i.voice,keywords:e.target.value}})} className="mt-1 min-h-16 w-full rounded border border-[#364154] bg-[#10151d] p-2 text-xs text-white"/></label><label className="block text-[10px] text-[#9ba8b9]">Avoid<textarea value={i.voice.avoid} onChange={e=>patchIdentity({voice:{...i.voice,avoid:e.target.value}})} className="mt-1 min-h-14 w-full rounded border border-[#364154] bg-[#10151d] p-2 text-xs text-white"/></label></section>
          </div>}
          {section==="logos"&&<section className="space-y-4 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-xs font-semibold text-white">Logo & asset vault</h3><p className="mt-1 text-[10px] text-[#8491a4]">Private project storage · signed previews · original files preserved</p></div><div className="flex gap-2"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search assets…" className="w-36 rounded-md border border-[#364154] bg-[#10151d] px-2 text-[10px] text-white"/><button onClick={()=>fileRef.current?.click()} disabled={uploading||!projectId} className="inline-flex items-center gap-1 rounded-md bg-[#2563eb] px-3 py-2 text-[10px] text-white disabled:opacity-50"><Upload className="h-3 w-3"/>{uploading?"Uploading…":"Upload asset"}</button><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e=>{void uploadLogo(e.target.files?.[0]);e.currentTarget.value="";}}/></div></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{visibleLogos.map(l=><button key={l.id} onClick={()=>setSelectedLogo(l.id)} className={`overflow-hidden rounded-lg border text-left ${selectedLogo===l.id?"border-[#5792f2]":"border-[#354052]"}`}><div className="checkerboard flex h-32 items-center justify-center p-4">{l.signedUrl&&<img src={l.signedUrl} alt={l.original_filename} className="max-h-full max-w-full object-contain"/>}</div><div className="p-2"><div className="truncate text-[10px] font-medium text-white">{l.original_filename}</div><div className="mt-1 text-[9px] text-[#8190a3]">{l.projectName} · {formatBytes(l.size_bytes??0)}</div></div></button>)}</div>{selected&&<div className="rounded-lg border border-[#3a4659] bg-[#10151d] p-3 text-[10px] text-[#c6d0de]">Selected: {selected.original_filename} · {selected.mime_type??"image"} · {formatBytes(selected.size_bytes??0)}<button onClick={()=>{if(selected)patchIdentity({logoVariants:i.logoVariants.map((v,n)=>n===0?{...v,assetId:selected.id}:v)});}} disabled={!selected} className="mt-2 rounded border border-[#40516a] px-2 py-1 text-[9px] text-[#a9c7ff] disabled:opacity-40">Use selected asset as primary logo</button><div className="mt-2 text-[#8491a4]">Logo variants can be tagged in the identity builder; asset deletion remains in Media Library to preserve existing media governance.</div></div>}</section>}
          {section==="colours"&&<div className="space-y-4 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><div className="flex items-center justify-between"><h3 className="text-xs font-semibold text-white">Colour tokens & accessibility</h3><button onClick={()=>patchIdentity({palette:[...i.palette,{name:`Colour ${i.palette.length+1}`,hex:"#7C8DAA",role:"support"}]})} className="text-[10px] text-[#9fc0ff]">+ Add colour</button></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{i.palette.map((c,n)=><div key={n} className="rounded-lg border border-[#364154] bg-[#1c2430] p-3"><div className="flex items-center gap-3"><input type="color" value={c.hex} onChange={e=>patchIdentity({palette:i.palette.map((x,j)=>j===n?{...x,hex:e.target.value}:x)})} className="h-12 w-12 cursor-pointer rounded border-0 bg-transparent"/><div className="min-w-0 flex-1"><input value={c.name} onChange={e=>patchIdentity({palette:i.palette.map((x,j)=>j===n?{...x,name:e.target.value}:x)})} className="w-full bg-transparent text-[11px] font-semibold text-white"/><input value={c.role} onChange={e=>patchIdentity({palette:i.palette.map((x,j)=>j===n?{...x,role:e.target.value}:x)})} className="w-full bg-transparent text-[9px] text-[#8491a4]"/></div></div><div className="mt-2 flex items-center justify-between font-mono text-[9px] text-[#aab6c6]"><span>{c.hex.toUpperCase()}</span><button onClick={()=>copy(c.hex)}>{copyState===c.hex?<Check className="h-3 w-3"/>:<Copy className="h-3 w-3"/>}</button></div><div className="mt-1 text-[9px] text-[#8190a3]">{rgbToHsl(c.hex)} · {rgbToCmyk(c.hex)}</div></div>)}</div><div className="rounded-lg bg-[#10151d] p-3 text-[10px] text-[#b7c4d5]">Contrast check · text on surface: <strong className={contrastRatio>=4.5?"text-[#8fe0b5]":"text-[#ffc17e]"}>{contrastRatio.toFixed(2)}:1</strong>. WCAG AA: 4.5:1 normal text, 3:1 large text.</div></div>}
          {section==="type"&&<div className="grid gap-4 lg:grid-cols-2"><section className="space-y-3 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="text-xs font-semibold text-white">Approved font system</h3>{(["heading","body","caption"] as const).map(role=><label key={role} className="block text-[10px] capitalize text-[#9ba8b9]">{role} font<select value={i.typography[role]} onChange={e=>patchIdentity({typography:{...i.typography,[role]:e.target.value},...(role==="heading"?{fontFamily:FONT_OPTIONS.find(f=>f.label===e.target.value)?.value??i.fontFamily}:{})})} className="mt-1 h-9 w-full rounded border border-[#364154] bg-[#10151d] px-2 text-xs text-white">{["San Francisco","Clash Grotesk","Poppins","DM Sans"].map(f=><option key={f}>{f}</option>)}</select></label>)}<label className="block text-[10px] text-[#9ba8b9]">Approved weights<input value={i.typography.weights} onChange={e=>patchIdentity({typography:{...i.typography,weights:e.target.value}})} className="mt-1 h-9 w-full rounded border border-[#364154] bg-[#10151d] px-2 text-xs text-white"/></label></section><section className="rounded-xl border border-[#2d3747] bg-[#171c25] p-5"><div className="text-[10px] text-[#8290a4]">LIVE TYPE SPECIMEN</div><div className="mt-3 text-3xl font-bold text-white" style={{fontFamily:i.fontFamily}}>Create with purpose.</div><p className="mt-2 text-sm text-[#b6c2d1]" style={{fontFamily:i.fontFamily}}>A coherent visual language across every screen, story and broadcast.</p><p className="mt-4 text-[10px] uppercase tracking-[.18em]" style={{color:i.accentColor}}>Caption · DRIX BRAND STUDIO</p></section></div>}
          {section==="broadcast"&&<div className="space-y-4 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-semibold text-white">Broadcast identity & safe-zone monitor</h3><div className="flex gap-1">{(["dark","alpha","light","key"] as const).map(v=><button key={v} onClick={()=>setPreviewBg(v)} className={`rounded px-2 py-1 text-[9px] ${previewBg===v?"bg-[#31558a] text-white":"bg-[#252d39] text-[#9eacbf]"}`}>{v.toUpperCase()}</button>)}</div></div><div className="relative aspect-video overflow-hidden rounded-lg border border-[#3b4658]" style={{background:previewBg==="light"?"#e5e7eb":previewBg==="key"?"#00b140":previewBg==="alpha"?"repeating-conic-gradient(#aaa 0% 25%,#fff 0% 50%) 50% / 24px 24px":"radial-gradient(circle at 50% 40%,#202a39,#080b10)"}}><div className="absolute inset-[5%] border border-dashed border-white/20"/><div className="absolute inset-[10%] border border-dashed border-white/10"/><div className={`absolute ${wmClass} flex max-h-12 max-w-[140px] items-center justify-center rounded px-3 py-1.5 text-xs font-bold`} style={{background:i.surfaceColor,color:i.textColor,opacity:i.watermarkOpacity/100}}>{activeLogo?.signedUrl?<img src={activeLogo.signedUrl} alt={activeLogo.original_filename} className="max-h-10 max-w-[120px] object-contain"/>:"YOUR LOGO"}</div><div className="absolute bottom-[9%] left-[5%] flex overflow-hidden rounded shadow-xl" style={{background:i.surfaceColor,fontFamily:i.fontFamily}}><div className="w-1.5" style={{background:i.accentColor}}/><div className="px-4 py-3"><div className="text-sm font-bold" style={{color:i.textColor}}>{i.lowerThirdTitle}</div><div className="text-[10px]" style={{color:i.primaryColor}}>{i.lowerThirdSubtitle}</div></div></div></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-[10px] text-[#9ba8b9]">Lower-third title<input value={i.lowerThirdTitle} onChange={e=>patchIdentity({lowerThirdTitle:e.target.value})} className="mt-1 h-9 w-full rounded border border-[#364154] bg-[#10151d] px-2 text-xs text-white"/></label><label className="text-[10px] text-[#9ba8b9]">Subtitle<input value={i.lowerThirdSubtitle} onChange={e=>patchIdentity({lowerThirdSubtitle:e.target.value})} className="mt-1 h-9 w-full rounded border border-[#364154] bg-[#10151d] px-2 text-xs text-white"/></label><label className="text-[10px] text-[#9ba8b9]">Watermark position<select value={i.watermarkPosition} onChange={e=>patchIdentity({watermarkPosition:e.target.value as BrandIdentity["watermarkPosition"]})} className="mt-1 h-9 w-full rounded border border-[#364154] bg-[#10151d] px-2 text-xs text-white">{["top-left","top-right","bottom-left","bottom-right"].map(x=><option key={x}>{x}</option>)}</select></label><label className="text-[10px] text-[#9ba8b9]">Opacity · {i.watermarkOpacity}%<input type="range" min="10" max="100" value={i.watermarkOpacity} onChange={e=>patchIdentity({watermarkOpacity:Number(e.target.value)})} className="mt-3 w-full"/></label></div><Link href="/live" className="inline-flex items-center gap-2 text-[10px] text-[#9fc0ff]">Open Live Studio ↗</Link></div>}
          {section==="templates"&&<div className="space-y-4 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><div><h3 className="text-xs font-semibold text-white">Brand-linked template vault</h3><p className="mt-1 text-[10px] text-[#8794a7]">Templates inherit your current colour tokens and font. Create reusable starting layouts for production.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[["Broadcast","lower-third"],["Broadcast","ticker"],["News","breaking-news"],["Sports","scoreboard"],["Events","title-card"],["Social","square-post"],["Social","vertical-story"],["Podcast","guest-intro"]].map(([cat,variant])=><button key={variant} onClick={()=>void createTemplate(cat,variant)} className="rounded-lg border border-[#364154] bg-[#1c2430] p-4 text-left hover:border-[#5b86c7]"><div className="mb-3 flex h-20 items-center justify-center rounded-md" style={{background:i.surfaceColor,color:i.textColor,fontFamily:i.fontFamily}}><div className="text-center"><div className="text-[9px] tracking-widest" style={{color:i.accentColor}}>{cat.toUpperCase()}</div><div className="mt-1 text-sm font-bold">{variant.replaceAll("-"," ").toUpperCase()}</div></div></div><div className="text-[10px] font-semibold text-white">{variant.replaceAll("-"," ")}</div><div className="mt-1 text-[9px] text-[#8794a7]">Create brand-linked template record</div></button>)}</div><div className="space-y-2">{templates.filter(t=>t.brand_kit_id===active.id).map(t=><div key={t.id} className="flex items-center justify-between rounded-lg border border-[#364154] p-3"><div><div className="text-[10px] font-medium text-white">{t.name}</div><div className="text-[9px] text-[#8391a4]">{t.category} · DRIX template schema</div></div><div className="flex items-center gap-3"><button onClick={()=>openTemplate(t)} className="text-[10px] text-[#9fc0ff]">Open in Designer ↗</button><button onClick={()=>void toggleFavorite(t)} className="text-[10px] text-[#9fc0ff]">{t.is_favorite?"★ Favourite":"☆ Favourite"}</button></div></div>)}</div><Link href="/templates/graphics" className="inline-flex text-[10px] text-[#9fc0ff]">Open full Graphics Template Designer ↗</Link></div>}
          {section==="guidelines"&&<div className="space-y-4 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="text-xs font-semibold text-white">Brand guidelines & visual direction</h3><label className="block text-[10px] text-[#9ba8b9]">Logo and layout rules<textarea value={i.guidelines} onChange={e=>patchIdentity({guidelines:e.target.value})} className="mt-1 min-h-32 w-full rounded border border-[#364154] bg-[#10151d] p-3 text-xs text-white"/></label><label className="block text-[10px] text-[#9ba8b9]">Imagery direction<textarea value={i.imagery.direction} onChange={e=>patchIdentity({imagery:{...i.imagery,direction:e.target.value}})} className="mt-1 min-h-20 w-full rounded border border-[#364154] bg-[#10151d] p-3 text-xs text-white"/></label><label className="block text-[10px] text-[#9ba8b9]">Image treatment<textarea value={i.imagery.treatment} onChange={e=>patchIdentity({imagery:{...i.imagery,treatment:e.target.value}})} className="mt-1 min-h-20 w-full rounded border border-[#364154] bg-[#10151d] p-3 text-xs text-white"/></label><label className="block text-[10px] text-[#9ba8b9]">Patterns & graphic motifs<textarea value={i.patterns} onChange={e=>patchIdentity({patterns:e.target.value})} className="mt-1 min-h-20 w-full rounded border border-[#364154] bg-[#10151d] p-3 text-xs text-white"/></label></div>}
          {section==="governance"&&<div className="grid gap-4 lg:grid-cols-[1fr_1fr]"><section className="space-y-3 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="text-xs font-semibold text-white">Approval workflow</h3><p className="text-[10px] text-[#8491a4]">Move an identity through draft, review and approved states. Approval is owner-controlled in this release; team invitations and delegated reviewers are not yet wired.</p><div className="flex flex-wrap gap-2">{(["draft","in_review","approved","archived"] as Status[]).map(s=><button key={s} onClick={()=>void changeStatus(s)} className={`rounded-md border px-3 py-2 text-[10px] ${active.status===s?"border-[#5b8ee0] bg-[#233b5d] text-white":"border-[#3a4658] text-[#b5c1d1]"}`}>{statusLabel(s)}</button>)}</div><label className="block text-[10px] text-[#9ba8b9]">Review note<input value={active.review_note} onChange={e=>patchKit({review_note:e.target.value})} className="mt-1 h-9 w-full rounded border border-[#364154] bg-[#10151d] px-2 text-xs text-white"/></label><div className="text-[10px] text-[#8491a4]">Current state: {statusLabel(active.status)} · revision {active.version}</div></section><section className="space-y-3 rounded-xl border border-[#2d3747] bg-[#171c25] p-4"><h3 className="flex items-center gap-2 text-xs font-semibold text-white"><History className="h-4 w-4"/> Version history</h3>{versions.filter(v=>v.brand_kit_id===active.id&&v.snapshot&&v.id).map(v=><div key={v.id} className="flex items-center justify-between rounded-lg border border-[#364154] p-3"><div><div className="text-[10px] font-medium text-white">Version {v.version}</div><div className="text-[9px] text-[#8491a4]">{new Date(v.created_at).toLocaleString()}</div></div><button onClick={()=>void rollback(v)} className="text-[10px] text-[#9fc0ff]">Restore to editor</button></div>)}{!versions.length&&<p className="text-[10px] text-[#8491a4]">Previous versions appear after you save identity changes.</p>}</section></div>}
          {section==="export"&&<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{([[FileJson,"Brand package","JSON identity, design tokens and asset manifest",exportJson],[Palette,"CSS design tokens","CSS custom properties for connected projects",exportCss],[FileText,"Brand guideline document","Open print-ready guidelines; choose Save as PDF",exportGuidelines]] as const).map(([Icon,title,desc,fn])=><button key={String(title)} onClick={fn as ()=>void} className="rounded-xl border border-[#364154] bg-[#171c25] p-4 text-left hover:border-[#5c83c3]"><Icon className="h-5 w-5 text-[#8fb5ff]"/><div className="mt-3 text-xs font-semibold text-white">{String(title)}</div><p className="mt-1 text-[10px] text-[#8794a7]">{String(desc)}</p><div className="mt-4 text-[10px] text-[#9fc0ff]">Export ↗</div></button>)}</div>}
        </>}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2c3442] bg-[#171c25] px-3 py-2"><span className="text-[10px] text-[#8996a8]">{status}</span><span className="text-[9px] text-[#69788c]">Cloud persistence · Private assets · User-scoped access</span></div>
      </main>
    </div>
    {active&&<section className="brand-print hidden rounded-xl border border-slate-300 bg-white p-8 text-slate-900"><h1 className="text-3xl font-bold">{active.name} — Brand Guidelines</h1><p className="mt-2">{active.description}</p><h2 className="mt-8 text-xl font-semibold">Colour system</h2><div className="mt-3 flex gap-3">{i.palette.map(c=><div key={c.name}><div className="h-16 w-24 rounded" style={{background:c.hex}}/><p className="mt-1 text-sm">{c.name}: {c.hex}</p></div>)}</div><h2 className="mt-8 text-xl font-semibold">Typography</h2><p>{i.typography.heading} · {i.typography.body} · {i.typography.caption}</p><h2 className="mt-8 text-xl font-semibold">Guidelines</h2><p className="whitespace-pre-wrap">{i.guidelines}</p><p className="mt-8 text-sm">Generated by DRIX Brand Studio · Version {active.version}</p></section>}
  </div>;
}
