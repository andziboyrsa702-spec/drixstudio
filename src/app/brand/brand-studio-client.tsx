"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, Layers, Palette, Plus, Save, Trash2, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatBytes } from "@/lib/timecode";

export type BrandLogoAsset = {
  id: string;
  project_id: string;
  projectName: string;
  original_filename: string;
  mime_type: string | null;
  size_bytes: number | null;
  signedUrl: string | null;
};

type BrandProfile = {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  watermarkCorner: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  watermarkOpacity: number;
  watermarkScale: number;
  lowerThirdName: string;
  lowerThirdTitle: string;
  logoAssetId: string | null;
};

const STORAGE_KEY = "drix_studio_brand_profiles_v1";

const DEFAULT_BRAND: BrandProfile = {
  id: "default-brand",
  name: "Primary Broadcast Brand",
  primaryColor: "#E0A130",
  secondaryColor: "#141820",
  fontFamily: "Inter",
  watermarkCorner: "top-right",
  watermarkOpacity: 85,
  watermarkScale: 16,
  lowerThirdName: "Jordan Vance",
  lowerThirdTitle: "Executive Producer · DRIX Media",
  logoAssetId: null
};

export function BrandStudioClient({
  projects,
  initialLogos,
  userId
}: {
  projects: { id: string; name: string }[];
  initialLogos: BrandLogoAsset[];
  userId: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [logos, setLogos] = useState<BrandLogoAsset[]>(initialLogos);
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id ?? "");
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [brands, setBrands] = useState<BrandProfile[]>([DEFAULT_BRAND]);
  const [activeBrandId, setActiveBrandId] = useState<string>(DEFAULT_BRAND.id);
  const [showChecker, setShowChecker] = useState(false);
  const [showLowerThird, setShowLowerThird] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BrandProfile[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBrands(parsed);
          setActiveBrandId(parsed[0].id);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const activeBrand = brands.find(b => b.id === activeBrandId) ?? brands[0];
  const selectedLogo =
    logos.find(l => l.id === activeBrand.logoAssetId) ?? logos[0] ?? null;

  function updateActiveBrand(patch: Partial<BrandProfile>) {
    setBrands(prev => prev.map(b => (b.id === activeBrand.id ? { ...b, ...patch } : b)));
  }

  function saveBrands() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(brands));
    setStatusMsg("Brand kit presets saved locally and available across editor sessions.");
  }

  function addBrandProfile() {
    const next: BrandProfile = {
      ...DEFAULT_BRAND,
      id: crypto.randomUUID(),
      name: `Client Brand ${brands.length + 1}`
    };
    setBrands(prev => [...prev, next]);
    setActiveBrandId(next.id);
  }

  function deleteBrandProfile(id: string) {
    if (brands.length <= 1) return;
    const next = brands.filter(b => b.id !== id);
    setBrands(next);
    setActiveBrandId(next[0].id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  async function uploadLogo(file: File) {
    setErrorMsg("");
    setStatusMsg("");
    if (!targetProjectId) {
      setErrorMsg("Create a project first to store uploaded logo assets.");
      return;
    }
    if (!["image/png", "image/webp", "image/jpeg", "image/gif"].includes(file.type)) {
      setErrorMsg("Upload a transparent PNG, WebP or JPEG logo file.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const cleaned = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100);
      const objectPath = `${targetProjectId}/${crypto.randomUUID()}-${cleaned}`;
      const { error: uploadError } = await supabase.storage
        .from("project-media")
        .upload(objectPath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error(uploadError.message);

      const { data: row, error: dbError } = await supabase
        .from("media_assets")
        .insert({
          project_id: targetProjectId,
          uploaded_by: userId,
          bucket_id: "project-media",
          object_path: objectPath,
          original_filename: file.name,
          media_type: "image",
          mime_type: file.type,
          size_bytes: file.size
        })
        .select("id, project_id, original_filename, mime_type, size_bytes")
        .single();
      if (dbError || !row) throw new Error(dbError?.message || "Could not save logo record.");

      const { data: signed } = await supabase.storage
        .from("project-media")
        .createSignedUrl(objectPath, 3600);

      const newLogo: BrandLogoAsset = {
        ...row,
        projectName: projects.find(p => p.id === targetProjectId)?.name ?? "Project",
        signedUrl: signed?.signedUrl ?? null
      };
      setLogos(prev => [newLogo, ...prev]);
      updateActiveBrand({ logoAssetId: newLogo.id });
      setStatusMsg(`Uploaded "${file.name}" with alpha transparency preserved.`);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Logo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const cornerClass: Record<BrandProfile["watermarkCorner"], string> = {
    "top-left": "top-4 left-4",
    "top-right": "top-4 right-4",
    "bottom-left": "bottom-4 left-4",
    "bottom-right": "bottom-4 right-4"
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {errorMsg && (
        <div className="rounded-[3px] border border-[#6e2f2f] bg-[#241315] px-4 py-2.5 text-[12px] text-[#f3a8a8]">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-[3px] border border-[#2a5946] bg-[#11241c] px-4 py-2.5 text-[12px] text-[#8be0be]">
          {statusMsg}
        </div>
      )}

      {/* Brand Profile Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#222730] bg-[#111317] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {brands.map(brand => (
            <button
              key={brand.id}
              type="button"
              onClick={() => setActiveBrandId(brand.id)}
              className={`inline-flex items-center gap-2 rounded-[3px] border px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                brand.id === activeBrand.id
                  ? "border-[#e0a130] bg-[#211c12] text-[#f4d48e]"
                  : "border-[#262b34] bg-[#15181e] text-[#9aa2b1] hover:text-white"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/20"
                style={{ backgroundColor: brand.primaryColor }}
              />
              {brand.name}
            </button>
          ))}
          <button
            type="button"
            onClick={addBrandProfile}
            className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-dashed border-[#343b49] px-2.5 text-[11.5px] text-[#9aa2b1] hover:border-[#e0a130] hover:text-[#eceef2] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Brand
          </button>
        </div>

        <div className="flex items-center gap-2">
          {brands.length > 1 && (
            <button
              type="button"
              onClick={() => deleteBrandProfile(activeBrand.id)}
              className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-[#5e2a2a] bg-[#211214] px-2.5 text-[11.5px] text-[#f09e9e] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          )}
          <button
            type="button"
            onClick={saveBrands}
            className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-3.5 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" /> Save Preset
          </button>
        </div>
      </div>

      {/* Studio Workspace Grid */}
      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        {/* Left: Broadcast Overlay Monitor + Transparency Verification */}
        <div className="space-y-5">
          <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#e0a130]" />
                <h2 className="text-[13px] font-semibold text-[#eceef2]">
                  Live Broadcast Overlay & Alpha Verification Monitor
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowChecker(v => !v)}
                  className={`rounded-[2px] border px-2 py-1 font-mono text-[10px] cursor-pointer ${
                    showChecker
                      ? "border-[#e0a130] bg-[#211c12] text-[#f0b94e]"
                      : "border-[#2c323e] bg-[#16191e] text-[#9aa2b1]"
                  }`}
                >
                  ALPHA GRID: {showChecker ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLowerThird(v => !v)}
                  className={`rounded-[2px] border px-2 py-1 font-mono text-[10px] cursor-pointer ${
                    showLowerThird
                      ? "border-[#255745] bg-[#12261f] text-[#4ad0a0]"
                      : "border-[#2c323e] bg-[#16191e] text-[#9aa2b1]"
                  }`}
                >
                  LOWER THIRD: {showLowerThird ? "ON" : "OFF"}
                </button>
              </div>
            </div>

            <div
              className={`relative aspect-video w-full overflow-hidden rounded-[3px] border border-[#2a303c] ${
                showChecker ? "checkerboard" : "bg-[#090b0e]"
              }`}
            >
              <div className="safe-action-guide" />
              <div className="safe-title-guide" />

              {!showChecker && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-mono text-[11px] tracking-[0.14em] text-[#454d5c]">
                    16:9 PROGRAM SAFE COMPOSITE
                  </span>
                </div>
              )}

              {/* Transparent Watermark Logo */}
              {selectedLogo?.signedUrl ? (
                <div
                  className={`absolute ${cornerClass[activeBrand.watermarkCorner]} pointer-events-none`}
                  style={{
                    width: `${activeBrand.watermarkScale}%`,
                    opacity: activeBrand.watermarkOpacity / 100
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedLogo.signedUrl}
                    alt={selectedLogo.original_filename}
                    className="h-auto w-full object-contain"
                  />
                </div>
              ) : (
                <div
                  className={`absolute ${cornerClass[activeBrand.watermarkCorner]} rounded-[2px] border border-dashed border-[#4c5566] bg-[#111317]/80 px-2.5 py-1.5 font-mono text-[10px] text-[#8d96a5]`}
                >
                  LOGO BUG AREA
                </div>
              )}

              {/* Broadcast Lower Third */}
              {showLowerThird && (
                <div className="absolute bottom-7 left-7 max-w-[65%]">
                  <div
                    className="flex items-stretch overflow-hidden rounded-[2px] border border-white/10 shadow-lg"
                    style={{ backgroundColor: `${activeBrand.secondaryColor}ee` }}
                  >
                    <div
                      className="w-1.5 shrink-0"
                      style={{ backgroundColor: activeBrand.primaryColor }}
                    />
                    <div className="px-3.5 py-2">
                      <div className="text-[14px] font-semibold tracking-tight text-white">
                        {activeBrand.lowerThirdName || "Speaker Name"}
                      </div>
                      <div
                        className="text-[11px] font-medium"
                        style={{ color: activeBrand.primaryColor }}
                      >
                        {activeBrand.lowerThirdTitle || "Title / Organization"}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Uploaded Transparent Logos Library */}
          <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#e0a130]" />
                <h2 className="text-[13px] font-semibold text-[#eceef2]">
                  Transparent Logos & Graphic Overlays ({logos.length})
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={targetProjectId}
                  onChange={e => setTargetProjectId(e.target.value)}
                  className="h-8 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2 text-[11.5px] text-[#dce0e8]"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={uploading || !projects.length}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#343b49] bg-[#181b21] px-3 text-[11.5px] font-medium text-[#eceef2] hover:border-[#e0a130] disabled:opacity-50 cursor-pointer"
                >
                  <UploadCloud className="h-3.5 w-3.5 text-[#e0a130]" />
                  {uploading ? "Uploading…" : "Upload PNG Logo"}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void uploadLogo(f);
                  }}
                />
              </div>
            </div>

            {logos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {logos.map(logo => {
                  const chosen = selectedLogo?.id === logo.id;
                  return (
                    <button
                      key={logo.id}
                      type="button"
                      onClick={() => updateActiveBrand({ logoAssetId: logo.id })}
                      className={`overflow-hidden rounded-[3px] border text-left transition-colors cursor-pointer ${
                        chosen
                          ? "border-[#e0a130] bg-[#1b1914]"
                          : "border-[#252a33] bg-[#14171c] hover:border-[#3c4454]"
                      }`}
                    >
                      <div className="checkerboard relative flex h-24 items-center justify-center p-3">
                        {logo.signedUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={logo.signedUrl}
                            alt={logo.original_filename}
                            className="max-h-full max-w-full object-contain"
                          />
                        )}
                        {chosen && (
                          <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#e0a130] text-[#0b0c0e]">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="border-t border-[#222730] px-2.5 py-2">
                        <div className="truncate text-[11px] font-medium text-[#eceef2]">
                          {logo.original_filename}
                        </div>
                        <div className="font-mono text-[9.5px] text-[#767f90]">
                          {formatBytes(logo.size_bytes)} · {logo.projectName}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-[3px] border border-dashed border-[#2d3340] bg-[#0d0f13] px-5 py-8 text-center text-[12px] text-[#8d96a5]">
                No transparent PNG/WebP logos uploaded yet. Upload your studio or client logo above
                to verify alpha transparency and attach it to productions.
              </div>
            )}
          </section>
        </div>

        {/* Right: Brand Inspector Controls */}
        <aside className="space-y-4 rounded-[4px] border border-[#222730] bg-[#111317] p-5">
          <div className="flex items-center gap-2 border-b border-[#222730] pb-3">
            <Palette className="h-4 w-4 text-[#e0a130]" />
            <h2 className="text-[13px] font-semibold text-[#eceef2]">Brand Parameters</h2>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium text-[#9aa2b1]">Brand Profile Name</span>
            <input
              value={activeBrand.name}
              onChange={e => updateActiveBrand({ name: e.target.value })}
              className="h-8 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12.5px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-[11px] font-medium text-[#9aa2b1]">Accent Swatch</span>
              <div className="flex items-center gap-2 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2 py-1">
                <input
                  type="color"
                  value={activeBrand.primaryColor}
                  onChange={e => updateActiveBrand({ primaryColor: e.target.value })}
                  className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                />
                <span className="font-mono text-[11px] text-[#dce0e8]">
                  {activeBrand.primaryColor.toUpperCase()}
                </span>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-medium text-[#9aa2b1]">Plate Surface</span>
              <div className="flex items-center gap-2 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2 py-1">
                <input
                  type="color"
                  value={activeBrand.secondaryColor}
                  onChange={e => updateActiveBrand({ secondaryColor: e.target.value })}
                  className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                />
                <span className="font-mono text-[11px] text-[#dce0e8]">
                  {activeBrand.secondaryColor.toUpperCase()}
                </span>
              </div>
            </label>
          </div>

          <div className="space-y-3 border-t border-[#222730] pt-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#7c8494]">
              Watermark Placement
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(["top-left", "top-right", "bottom-left", "bottom-right"] as const).map(corner => (
                <button
                  key={corner}
                  type="button"
                  onClick={() => updateActiveBrand({ watermarkCorner: corner })}
                  className={`rounded-[3px] border py-1.5 font-mono text-[10.5px] uppercase cursor-pointer ${
                    activeBrand.watermarkCorner === corner
                      ? "border-[#e0a130] bg-[#211c12] text-[#f0b94e]"
                      : "border-[#262b34] bg-[#15181e] text-[#8d96a5]"
                  }`}
                >
                  {corner}
                </button>
              ))}
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9aa2b1]">Logo Scale</span>
                <span className="font-mono text-[#eceef2]">{activeBrand.watermarkScale}%</span>
              </div>
              <input
                type="range"
                min={6}
                max={40}
                value={activeBrand.watermarkScale}
                onChange={e => updateActiveBrand({ watermarkScale: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9aa2b1]">Logo Opacity</span>
                <span className="font-mono text-[#eceef2]">{activeBrand.watermarkOpacity}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={activeBrand.watermarkOpacity}
                onChange={e => updateActiveBrand({ watermarkOpacity: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>
          </div>

          <div className="space-y-3 border-t border-[#222730] pt-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#7c8494]">
              Lower-Third Graphic
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] text-[#9aa2b1]">Speaker / Subject Name</span>
              <input
                value={activeBrand.lowerThirdName}
                onChange={e => updateActiveBrand({ lowerThirdName: e.target.value })}
                className="h-8 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-[#9aa2b1]">Role / Title Line</span>
              <input
                value={activeBrand.lowerThirdTitle}
                onChange={e => updateActiveBrand({ lowerThirdTitle: e.target.value })}
                className="h-8 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
              />
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
}
