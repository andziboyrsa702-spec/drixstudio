"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Image as ImageIcon,
  Palette,
  Plus,
  Trash2,
  Type,
  Upload
} from "lucide-react";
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

type BrandKit = {
  id: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: string;
  lowerThirdTitle: string;
  lowerThirdSubtitle: string;
  watermarkPosition: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  watermarkOpacity: number;
};

const BRAND_KITS_KEY = "drix_brand_kits_v1";

const DEFAULT_KITS: BrandKit[] = [
  {
    id: "default-cinema",
    name: "Studio Master Identity",
    primaryColor: "#F2F2F2",
    accentColor: "#E5484D",
    surfaceColor: "#0E0E0E",
    textColor: "#FFFFFF",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
    lowerThirdTitle: "DRIX STUDIO",
    lowerThirdSubtitle: "Executive Production",
    watermarkPosition: "top-right",
    watermarkOpacity: 85
  }
];

export function BrandStudioClient({
  projects,
  initialLogos,
  userId
}: {
  projects: { id: string; name: string }[];
  initialLogos: BrandLogoAsset[];
  userId: string;
}) {
  const [kits, setKits] = useState<BrandKit[]>(DEFAULT_KITS);
  const [activeKitId, setActiveKitId] = useState(DEFAULT_KITS[0].id);
  const [logos, setLogos] = useState<BrandLogoAsset[]>(initialLogos);
  const [selectedLogoId, setSelectedLogoId] = useState(initialLogos[0]?.id ?? "");
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id ?? "");
  const [uploading, setUploading] = useState(false);
  const [copiedHex, setCopiedHex] = useState("");
  const [previewBg, setPreviewBg] = useState<"dark" | "checker" | "light" | "green">("dark");
  const [status, setStatus] = useState("Customize brand kits, upload transparent PNG/SVG logos, and preview broadcast overlays.");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BRAND_KITS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BrandKit[];
        if (parsed.length > 0) {
          setKits(parsed);
          setActiveKitId(parsed[0].id);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const activeKit = kits.find(k => k.id === activeKitId) ?? kits[0];
  const selectedLogo = logos.find(l => l.id === selectedLogoId) ?? logos[0] ?? null;

  function persistKits(next: BrandKit[]) {
    setKits(next);
    try {
      localStorage.setItem(BRAND_KITS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function updateKit(patch: Partial<BrandKit>) {
    persistKits(kits.map(k => (k.id === activeKit.id ? { ...k, ...patch } : k)));
  }

  function handleAddKit() {
    const created: BrandKit = {
      ...DEFAULT_KITS[0],
      id: crypto.randomUUID(),
      name: `Brand Kit #${kits.length + 1}`
    };
    persistKits([...kits, created]);
    setActiveKitId(created.id);
    setStatus(`Created "${created.name}"`);
  }

  function handleDeleteKit(id: string) {
    if (kits.length <= 1) return;
    const next = kits.filter(k => k.id !== id);
    persistKits(next);
    setActiveKitId(next[0].id);
  }

  async function handleLogoUpload(file: File) {
    if (!targetProjectId) {
      setStatus("Create a project first so your logo can be stored in Supabase project media.");
      return;
    }
    setUploading(true);
    setStatus(`Uploading ${file.name}…`);
    try {
      const supabase = createClient();
      const cleaned = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100);
      const objectPath = `${targetProjectId}/${crypto.randomUUID()}-${cleaned}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, file, { contentType: file.type, upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { data: row, error: dbErr } = await supabase
        .from("media_assets")
        .insert({
          project_id: targetProjectId,
          uploaded_by: userId,
          bucket_id: "project-media",
          object_path: objectPath,
          original_filename: file.name,
          media_type: "image",
          mime_type: file.type,
          size_bytes: file.size,
          metadata: { folder: "Brand Logos" }
        })
        .select("id, project_id, original_filename, mime_type, size_bytes")
        .single();
      if (dbErr || !row) throw new Error(dbErr?.message || "Database insert failed");

      const { data: signed } = await supabase.storage
        .from("project-media")
        .createSignedUrl(objectPath, 3600);

      const projName = projects.find(p => p.id === targetProjectId)?.name ?? "Project";
      const added: BrandLogoAsset = {
        ...row,
        projectName: projName,
        signedUrl: signed?.signedUrl ?? null
      };
      setLogos(prev => [added, ...prev]);
      setSelectedLogoId(added.id);
      setStatus(`Uploaded ${file.name} to Brand Library.`);
    } catch (err) {
      setStatus(`Upload failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setUploading(false);
    }
  }

  function copyColor(hex: string) {
    void navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(""), 1400);
  }

  const wmPosClass =
    activeKit.watermarkPosition === "top-left"
      ? "top-4 left-4"
      : activeKit.watermarkPosition === "top-right"
        ? "top-4 right-4"
        : activeKit.watermarkPosition === "bottom-left"
          ? "bottom-20 left-4"
          : "bottom-20 right-4";

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* Brand Kit Switcher Bar */}
      <div className="studio-toolbar flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#2c3442] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {kits.map(k => (
            <button
              key={k.id}
              type="button"
              onClick={() => setActiveKitId(k.id)}
              className={`h-8 rounded-md px-3 text-[12.5px] font-medium cursor-pointer ${
                k.id === activeKit.id
                  ? "bg-[#2563eb] text-white hover:bg-[#3b82f6]"
                  : "text-[#9a9a9a] hover:bg-[#2a3140] hover:text-white"
              }`}
            >
              {k.name}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAddKit}
            className="studio-keycap inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[12px] text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Brand Kit
          </button>
          {kits.length > 1 && (
            <button
              type="button"
              onClick={() => handleDeleteKit(activeKit.id)}
              className="rounded p-1.5 text-[#757575] hover:text-[#e5484d] cursor-pointer"
              title="Delete active brand kit"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <span className="truncate text-[12px] text-[#8a8a8a]">{status}</span>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_1fr]">
        {/* LEFT: LIVE BROADCAST OVERLAY PREVIEW + LOGOS */}
        <div className="space-y-5">
          <section className="studio-panel overflow-hidden rounded-md border border-[#2c3442]">
            <div className="studio-toolbar flex flex-wrap items-center justify-between gap-2 border-b border-[#2a313f] px-4 py-2.5">
              <span className="text-[12.5px] font-medium text-white">Live Broadcast Identity &amp; Safe-Zone Preview</span>
              <div className="flex items-center gap-2">
                <div className="flex rounded border border-[#343d4f] bg-[#151921] p-0.5 text-[10.5px]">
                  {(
                    [
                      ["dark", "Dark"],
                      ["checker", "Alpha"],
                      ["light", "Light"],
                      ["green", "Key"]
                    ] as const
                  ).map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPreviewBg(id)}
                      className={`rounded px-2 py-0.5 cursor-pointer ${
                        previewBg === id ? "bg-[#2563eb] font-medium text-white hover:bg-[#3b82f6]" : "text-[#888] hover:text-white"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                {targetProjectId && (
                  <Link
                    href={`/editor/${targetProjectId}`}
                    className="text-[12px] font-medium text-[#d4d4d4] hover:text-white"
                  >
                    Open in Editor →
                  </Link>
                )}
              </div>
            </div>

            <div className="studio-well p-4">
              <div
                className={`relative aspect-video w-full overflow-hidden rounded-lg border border-[#343d4f] ${
                  previewBg === "checker" ? "checkerboard" : ""
                }`}
                style={{
                  background:
                    previewBg === "light"
                      ? "#e5e5e5"
                      : previewBg === "green"
                        ? "#00b140"
                        : previewBg === "checker"
                          ? undefined
                          : "radial-gradient(circle at 50% 40%, #1d1d1d 0%, #090909 100%)"
                }}
              >
                <div className="safe-action-guide" />
                <div className="safe-title-guide" />

                {/* Live Watermark / Logo Bug */}
                {selectedLogo?.signedUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedLogo.signedUrl}
                    alt={selectedLogo.original_filename}
                    className={`absolute max-h-12 max-w-[140px] object-contain ${wmPosClass}`}
                    style={{ opacity: activeKit.watermarkOpacity / 100 }}
                  />
                )}

                {/* Live Broadcast Lower-Third Plate */}
                <div
                  className="absolute bottom-6 left-6 flex items-stretch overflow-hidden rounded-md shadow-xl"
                  style={{
                    backgroundColor: activeKit.surfaceColor,
                    fontFamily: activeKit.fontFamily
                  }}
                >
                  <div className="w-1.5" style={{ backgroundColor: activeKit.accentColor }} />
                  <div className="px-4 py-2.5">
                    <div
                      className="text-[16px] font-semibold leading-tight"
                      style={{ color: activeKit.textColor }}
                    >
                      {activeKit.lowerThirdTitle}
                    </div>
                    <div
                      className="mt-0.5 text-[12px] opacity-80"
                      style={{ color: activeKit.primaryColor }}
                    >
                      {activeKit.lowerThirdSubtitle}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Transparent PNG / SVG Logo Vault */}
          <section className="studio-panel space-y-4 rounded-md border border-[#2c3442] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a313f] pb-3">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-white">
                <ImageIcon className="h-4 w-4" /> Logo &amp; Watermark Vault ({logos.length})
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={targetProjectId}
                  onChange={e => setTargetProjectId(e.target.value)}
                  className="h-8 max-w-[180px] rounded-md border border-[#343d4f] bg-[#11141a] px-2 text-[11.5px] text-white"
                >
                  {projects.length === 0 && <option value="">No project yet</option>}
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/svg+xml,image/webp,image/jpeg"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) void handleLogoUpload(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={uploading || !targetProjectId}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#2563eb] px-3 text-[12px] font-medium text-white hover:bg-[#3b82f6] disabled:opacity-40 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Uploading…" : "Upload Logo"}
                </button>
              </div>
            </div>

            {logos.length === 0 ? (
              <p className="py-8 text-center text-[12.5px] text-[#7a7a7a]">
                Upload a transparent PNG or SVG logo to preview it over your video safe zones.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {logos.map(logo => (
                  <button
                    key={logo.id}
                    type="button"
                    onClick={() => setSelectedLogoId(logo.id)}
                    className={`group overflow-hidden rounded-lg border text-left transition-colors cursor-pointer ${
                      selectedLogo?.id === logo.id
                        ? "border-[#3b82f6] bg-[#262d3a]"
                        : "border-[#2f3747] bg-[#1c212a] hover:border-[#3e3e3e]"
                    }`}
                  >
                    <div className="checkerboard flex h-24 items-center justify-center p-3">
                      {logo.signedUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logo.signedUrl}
                          alt={logo.original_filename}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <ImageIcon className="h-6 w-6 text-[#555]" />
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="truncate text-[11.5px] font-medium text-white">
                        {logo.original_filename}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-[#7c7c7c]">
                        {logo.projectName} · {formatBytes(logo.size_bytes ?? 0)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT: COLOR PALETTE, TYPOGRAPHY & LOWER-THIRD CONTROLS */}
        <div className="space-y-5">
          <section className="studio-panel space-y-4 rounded-md border border-[#2c3442] p-5">
            <div className="flex items-center gap-2 border-b border-[#2a313f] pb-3 text-[13.5px] font-semibold text-white">
              <Palette className="h-4 w-4" /> Brand Kit Identity &amp; Palette
            </div>

            <label className="block space-y-1.5">
              <span className="text-[12px] text-[#a0a0a0]">Brand Kit Name</span>
              <input
                type="text"
                value={activeKit.name}
                onChange={e => updateKit({ name: e.target.value })}
                className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["primaryColor", "Primary Ink"],
                  ["accentColor", "Accent Bar"],
                  ["surfaceColor", "Plate Surface"],
                  ["textColor", "Title Text"]
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="rounded-lg border border-[#2e3645] bg-[#181c24] p-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#909090]">
                    <span>{label}</span>
                    <button
                      type="button"
                      onClick={() => copyColor(activeKit[key])}
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#d4d4d4] hover:text-white cursor-pointer"
                    >
                      {copiedHex === activeKit[key] ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {activeKit[key]}
                    </button>
                  </div>
                  <input
                    type="color"
                    value={activeKit[key]}
                    onChange={e => updateKit({ [key]: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded border border-[#374053] bg-transparent"
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="studio-panel space-y-4 rounded-md border border-[#2c3442] p-5">
            <div className="flex items-center gap-2 border-b border-[#2a313f] pb-3 text-[13.5px] font-semibold text-white">
              <Type className="h-4 w-4" /> Typography, Lower-Third &amp; Watermark
            </div>

            <label className="block space-y-1.5">
              <span className="text-[12px] text-[#a0a0a0]">Broadcast Font Stack</span>
              <select
                value={activeKit.fontFamily}
                onChange={e => updateKit({ fontFamily: e.target.value })}
                className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[12.5px] text-white"
              >
                <option value="-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif">SF Pro Display (Apple System)</option>
                <option value="'Helvetica Neue', Helvetica, Arial, sans-serif">Helvetica Neue Broadcast</option>
                <option value="Georgia, 'Times New Roman', serif">Editorial Cinema Serif</option>
                <option value="'SF Mono', Menlo, monospace">Technical Monospace</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11.5px] text-[#a0a0a0]">Lower-Third Title</span>
                <input
                  type="text"
                  value={activeKit.lowerThirdTitle}
                  onChange={e => updateKit({ lowerThirdTitle: e.target.value })}
                  className="h-8 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11.5px] text-[#a0a0a0]">Lower-Third Subtitle</span>
                <input
                  type="text"
                  value={activeKit.lowerThirdSubtitle}
                  onChange={e => updateKit({ lowerThirdSubtitle: e.target.value })}
                  className="h-8 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11.5px] text-[#a0a0a0]">Watermark Corner</span>
                <select
                  value={activeKit.watermarkPosition}
                  onChange={e =>
                    updateKit({ watermarkPosition: e.target.value as BrandKit["watermarkPosition"] })
                  }
                  className="h-8 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-2 text-[12px] text-white"
                >
                  <option value="top-left">Top Left</option>
                  <option value="top-right">Top Right</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="bottom-right">Bottom Right</option>
                </select>
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[11.5px] text-[#a0a0a0]">
                  <span>Logo Opacity</span>
                  <span className="font-mono text-white">{activeKit.watermarkOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={activeKit.watermarkOpacity}
                  onChange={e => updateKit({ watermarkOpacity: Number(e.target.value) })}
                  className="studio-slider mt-2 w-full"
                />
              </label>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
