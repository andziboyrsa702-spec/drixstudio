"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, Save, Trash2, UploadCloud } from "lucide-react";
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
  name: "Primary Studio Brand",
  primaryColor: "#FFFFFF",
  secondaryColor: "#141414",
  fontFamily: "Inter",
  watermarkCorner: "top-right",
  watermarkOpacity: 85,
  watermarkScale: 15,
  lowerThirdName: "Jordan Vance",
  lowerThirdTitle: "Executive Producer",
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
  const selectedLogo = logos.find(l => l.id === activeBrand.logoAssetId) ?? logos[0] ?? null;

  function updateActiveBrand(patch: Partial<BrandProfile>) {
    setBrands(prev => prev.map(b => (b.id === activeBrand.id ? { ...b, ...patch } : b)));
  }

  function saveBrands() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(brands));
    setStatusMsg("Brand preset saved.");
  }

  function addBrandProfile() {
    const next: BrandProfile = {
      ...DEFAULT_BRAND,
      id: crypto.randomUUID(),
      name: `Brand ${brands.length + 1}`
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
      setErrorMsg("Create a project first to store logo assets.");
      return;
    }
    if (!["image/png", "image/webp", "image/jpeg", "image/gif"].includes(file.type)) {
      setErrorMsg("Upload a transparent PNG, WebP or JPEG logo.");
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
      setStatusMsg(`Uploaded "${file.name}" with transparency preserved.`);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Logo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const cornerClass: Record<BrandProfile["watermarkCorner"], string> = {
    "top-left": "top-5 left-5",
    "top-right": "top-5 right-5",
    "bottom-left": "bottom-5 left-5",
    "bottom-right": "bottom-5 right-5"
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-6">
      {errorMsg && (
        <div className="rounded-lg border border-[#4a2020] bg-[#1a1010] px-4 py-2.5 text-[12.5px] text-[#f0a5a5]">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-lg border border-[#1f4230] bg-[#0e1f16] px-4 py-2.5 text-[12.5px] text-[#8fd9b2]">
          {statusMsg}
        </div>
      )}

      {/* Brand Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {brands.map(brand => (
            <button
              key={brand.id}
              type="button"
              onClick={() => setActiveBrandId(brand.id)}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-[12.5px] font-medium cursor-pointer ${
                brand.id === activeBrand.id
                  ? "border-[#f2f2f2] bg-[#f2f2f2] text-[#0a0a0a]"
                  : "border-[#262626] bg-[#141414] text-[#9a9a9a] hover:text-white"
              }`}
            >
              {brand.name}
            </button>
          ))}
          <button
            type="button"
            onClick={addBrandProfile}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-dashed border-[#303030] px-3 text-[12px] text-[#8a8a8a] hover:border-[#555555] hover:text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New brand
          </button>
        </div>

        <div className="flex items-center gap-2">
          {brands.length > 1 && (
            <button
              type="button"
              onClick={() => deleteBrandProfile(activeBrand.id)}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#452222] bg-[#1a1010] px-2.5 text-[12px] text-[#e89598] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          )}
          <button
            type="button"
            onClick={saveBrands}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#f2f2f2] px-3.5 text-[12.5px] font-medium text-[#0a0a0a] hover:bg-white cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" /> Save preset
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          {/* Preview Monitor */}
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[13.5px] font-medium text-[#e6e6e6]">Overlay preview</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowChecker(v => !v)}
                  className={`rounded-md border px-2.5 py-1 text-[11.5px] cursor-pointer ${
                    showChecker
                      ? "border-[#f2f2f2] bg-[#242424] text-white"
                      : "border-[#2a2a2a] bg-[#161616] text-[#8a8a8a]"
                  }`}
                >
                  Alpha grid
                </button>
                <button
                  type="button"
                  onClick={() => setShowLowerThird(v => !v)}
                  className={`rounded-md border px-2.5 py-1 text-[11.5px] cursor-pointer ${
                    showLowerThird
                      ? "border-[#f2f2f2] bg-[#242424] text-white"
                      : "border-[#2a2a2a] bg-[#161616] text-[#8a8a8a]"
                  }`}
                >
                  Lower third
                </button>
              </div>
            </div>

            <div
              className={`relative aspect-video w-full overflow-hidden rounded-lg border border-[#242424] ${
                showChecker ? "checkerboard" : "bg-[#090909]"
              }`}
            >
              <div className="safe-action-guide" />
              <div className="safe-title-guide" />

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
                  className={`absolute ${cornerClass[activeBrand.watermarkCorner]} rounded border border-dashed border-[#3a3a3a] px-3 py-1.5 text-[11px] text-[#707070]`}
                >
                  Logo placement
                </div>
              )}

              {showLowerThird && (
                <div className="absolute bottom-7 left-7 max-w-[65%]">
                  <div
                    className="flex items-stretch overflow-hidden rounded border border-white/10 shadow-xl"
                    style={{ backgroundColor: `${activeBrand.secondaryColor}ee` }}
                  >
                    <div
                      className="w-1 shrink-0"
                      style={{ backgroundColor: activeBrand.primaryColor }}
                    />
                    <div className="px-4 py-2.5">
                      <div className="text-[14px] font-medium tracking-tight text-white">
                        {activeBrand.lowerThirdName || "Speaker name"}
                      </div>
                      <div className="text-[11.5px] text-[#a6a6a6]">
                        {activeBrand.lowerThirdTitle || "Role / organization"}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Logo Assets */}
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[13.5px] font-medium text-[#e6e6e6]">
                Logo assets ({logos.length})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={targetProjectId}
                  onChange={e => setTargetProjectId(e.target.value)}
                  className="h-8 rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 text-[12px] text-[#d4d4d4]"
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
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2e2e2e] bg-[#1a1a1a] px-3 text-[12px] font-medium text-white hover:border-[#4a4a4a] disabled:opacity-50 cursor-pointer"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  {uploading ? "Uploading…" : "Upload logo"}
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
                      className={`overflow-hidden rounded-lg border text-left transition-colors cursor-pointer ${
                        chosen
                          ? "border-[#f2f2f2] bg-[#1c1c1c]"
                          : "border-[#222222] bg-[#151515] hover:border-[#383838]"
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
                          <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-white text-black">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="border-t border-[#222222] px-2.5 py-2">
                        <div className="truncate text-[11.5px] font-medium text-[#e6e6e6]">
                          {logo.original_filename}
                        </div>
                        <div className="font-mono text-[10px] text-[#707070]">
                          {formatBytes(logo.size_bytes)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#2a2a2a] bg-[#0d0d0d] px-5 py-8 text-center text-[12.5px] text-[#7a7a7a]">
                Upload a transparent PNG or WebP logo above to inspect alpha transparency and attach
                it to productions.
              </div>
            )}
          </section>
        </div>

        {/* Parameters Panel */}
        <aside className="space-y-5 rounded-xl border border-[#222222] bg-[#121212] p-5">
          <h2 className="border-b border-[#1f1f1f] pb-3 text-[13.5px] font-medium text-white">
            Brand parameters
          </h2>

          <label className="block space-y-1.5">
            <span className="text-[12px] text-[#9a9a9a]">Profile name</span>
            <input
              value={activeBrand.name}
              onChange={e => updateActiveBrand({ name: e.target.value })}
              className="h-9 w-full rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-3 text-[13px] text-white focus:border-[#555555] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-[12px] text-[#9a9a9a]">Accent bar</span>
              <div className="flex items-center gap-2 rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 py-1.5">
                <input
                  type="color"
                  value={activeBrand.primaryColor}
                  onChange={e => updateActiveBrand({ primaryColor: e.target.value })}
                  className="h-5 w-6 cursor-pointer border-0 bg-transparent"
                />
                <span className="font-mono text-[11.5px] text-[#d4d4d4]">
                  {activeBrand.primaryColor.toUpperCase()}
                </span>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[12px] text-[#9a9a9a]">Plate fill</span>
              <div className="flex items-center gap-2 rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 py-1.5">
                <input
                  type="color"
                  value={activeBrand.secondaryColor}
                  onChange={e => updateActiveBrand({ secondaryColor: e.target.value })}
                  className="h-5 w-6 cursor-pointer border-0 bg-transparent"
                />
                <span className="font-mono text-[11.5px] text-[#d4d4d4]">
                  {activeBrand.secondaryColor.toUpperCase()}
                </span>
              </div>
            </label>
          </div>

          <div className="space-y-3 border-t border-[#1f1f1f] pt-4">
            <div className="text-[12px] font-medium text-[#b5b5b5]">Watermark position</div>
            <div className="grid grid-cols-2 gap-2">
              {(["top-left", "top-right", "bottom-left", "bottom-right"] as const).map(corner => (
                <button
                  key={corner}
                  type="button"
                  onClick={() => updateActiveBrand({ watermarkCorner: corner })}
                  className={`rounded-md border py-1.5 text-[11.5px] capitalize cursor-pointer ${
                    activeBrand.watermarkCorner === corner
                      ? "border-[#f2f2f2] bg-[#242424] text-white"
                      : "border-[#262626] bg-[#161616] text-[#8a8a8a]"
                  }`}
                >
                  {corner.replace("-", " ")}
                </button>
              ))}
            </div>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span className="text-[#8a8a8a]">Scale</span>
                <span className="font-mono text-[#e6e6e6]">{activeBrand.watermarkScale}%</span>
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

            <label className="block space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span className="text-[#8a8a8a]">Opacity</span>
                <span className="font-mono text-[#e6e6e6]">{activeBrand.watermarkOpacity}%</span>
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

          <div className="space-y-3 border-t border-[#1f1f1f] pt-4">
            <div className="text-[12px] font-medium text-[#b5b5b5]">Lower third</div>
            <label className="block space-y-1">
              <span className="text-[11.5px] text-[#8a8a8a]">Name</span>
              <input
                value={activeBrand.lowerThirdName}
                onChange={e => updateActiveBrand({ lowerThirdName: e.target.value })}
                className="h-9 w-full rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-3 text-[12.5px] text-white focus:border-[#555555] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11.5px] text-[#8a8a8a]">Title</span>
              <input
                value={activeBrand.lowerThirdTitle}
                onChange={e => updateActiveBrand({ lowerThirdTitle: e.target.value })}
                className="h-9 w-full rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-3 text-[12.5px] text-white focus:border-[#555555] focus:outline-none"
              />
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
}
