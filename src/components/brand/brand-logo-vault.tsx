"use client";

import { useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FolderPlus,
  Image as ImageIcon,
  Pipette,
  Search,
  ShieldCheck,
  Upload
} from "lucide-react";
import { formatBytes } from "@/lib/timecode";
import {
  auditLogoReadiness,
  extractDominantColorsFromRgba,
  type BrandAssetRole,
  type BrandLogoAsset,
  type BrandLogoVariant
} from "@/lib/brand-engine";
import { classifyAssetHeuristic, findDuplicateAssetGroups } from "@/lib/brand-intelligence";

const ROLE_TABS: Array<{ id: BrandAssetRole; label: string }> = [
  { id: "all", label: "All" },
  { id: "logo", label: "Logo" },
  { id: "primary", label: "Primary" },
  { id: "reverse", label: "Reverse" },
  { id: "monochrome", label: "Mono" },
  { id: "icon", label: "Icon" },
  { id: "pattern", label: "Pattern" },
  { id: "background", label: "Background" }
];

type Props = {
  logos: BrandLogoAsset[];
  selectedLogoId: string;
  onSelectLogo: (id: string) => void;
  logoVariants: BrandLogoVariant[];
  onBindVariant: (variantIndex: number, assetId: string) => void;
  onUploadFile: (file: File, role: Exclude<BrandAssetRole, "all">) => Promise<void>;
  uploading: boolean;
  hasProject: boolean;
  onUpdateAssetRole: (assetId: string, role: Exclude<BrandAssetRole, "all">) => Promise<void>;
  onApplyExtractedPalette: (hexes: string[]) => void;
  onCopy: (value: string, label?: string) => void;
  copyState: string;
};

export function BrandLogoVault({
  logos,
  selectedLogoId,
  onSelectLogo,
  logoVariants,
  onBindVariant,
  onUploadFile,
  uploading,
  hasProject,
  onUpdateAssetRole,
  onApplyExtractedPalette,
  onCopy,
  copyState
}: Props) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<BrandAssetRole>("all");
  const [uploadRole, setUploadRole] = useState<Exclude<BrandAssetRole, "all">>("logo");
  const [dragging, setDragging] = useState(false);
  const [dimensions, setDimensions] = useState<Record<string, { w: number; h: number }>>({});
  const [extracted, setExtracted] = useState<string[]>([]);
  const [extractMsg, setExtractMsg] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [newCollection, setNewCollection] = useState("");
  const [collections, setCollections] = useState<string[]>(["Core Marks", "Campaigns", "Print & Merch"]);
  const fileRef = useRef<HTMLInputElement>(null);

  const duplicateGroups = useMemo(
    () =>
      findDuplicateAssetGroups(
        logos.map((l) => ({
          id: l.id,
          filename: l.original_filename,
          sizeBytes: l.size_bytes,
          sha256: typeof l.metadata?.sha256 === "string" ? l.metadata.sha256 : null,
          phash: typeof l.metadata?.phash === "string" ? l.metadata.phash : null
        }))
      ),
    [logos]
  );

  const visibleLogos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logos.filter((item) => {
      const matchName = !q || item.original_filename.toLowerCase().includes(q) || item.projectName.toLowerCase().includes(q);
      if (!matchName) return false;
      if (collectionFilter !== "all") {
        const col = String(item.metadata?.collection ?? "");
        if (col !== collectionFilter) return false;
      }
      if (roleFilter === "all") return true;
      const itemRole = String(item.metadata?.asset_role ?? "logo").toLowerCase();
      return itemRole === roleFilter;
    });
  }, [logos, search, roleFilter, collectionFilter]);

  const selected = logos.find((l) => l.id === selectedLogoId) ?? visibleLogos[0] ?? null;
  const selectedDims = selected ? dimensions[selected.id] : undefined;
  const readiness = useMemo(
    () =>
      selected
        ? auditLogoReadiness({
            width: selectedDims?.w ?? 0,
            height: selectedDims?.h ?? 0,
            mimeType: selected.mime_type,
            sizeBytes: selected.size_bytes
          })
        : null,
    [selected, selectedDims]
  );

  async function extractColorsFromAsset(asset: BrandLogoAsset) {
    if (!asset.signedUrl) return;
    setExtracting(true);
    setExtractMsg("");
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image could not be read for sampling."));
        img.src = asset.signedUrl as string;
      });
      const maxDim = 96;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas sampling unavailable.");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const palette = extractDominantColorsFromRgba(imageData.data, 6);
      if (!palette.length) {
        setExtractMsg("No opaque colour regions found.");
        setExtracted([]);
      } else {
        setExtracted(palette);
        setExtractMsg(`Extracted ${palette.length} dominant colour(s) from ${asset.original_filename}.`);
      }
    } catch {
      setExtracted([]);
      setExtractMsg("Browser CORS blocked pixel sampling on this signed URL. Upload a new PNG/WebP to extract directly.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleFileInput(file?: File) {
    if (!file) return;
    // Also extract colors locally from the raw File object before upload finishes!
    try {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image decode error"));
        img.src = objectUrl;
      });
      const maxDim = 96;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const colors = extractDominantColorsFromRgba(ctx.getImageData(0, 0, canvas.width, canvas.height).data, 6);
        if (colors.length) {
          setExtracted(colors);
          setExtractMsg(`Extracted ${colors.length} dominant colour(s) locally from ${file.name}.`);
        }
      }
      URL.revokeObjectURL(objectUrl);
    } catch {
      /* best effort local preview extraction */
    }
    await onUploadFile(file, uploadRole);
  }

  return (
    <div className="space-y-4">
      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) void handleFileInput(dropped);
        }}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed p-4 transition-colors ${
          dragging ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)]"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
            <Upload className="h-4 w-4 text-[#a1a1aa]" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#f5f5f7]">
              {dragging ? "Drop asset to upload" : "Upload brand mark or visual asset"}
            </div>
            <p className="mt-0.5 text-[11px] text-[#71717a]">
              PNG, JPEG or WebP up to 15 MB · private storage · auto palette extraction
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadRole}
            onChange={(e) => setUploadRole(e.target.value as Exclude<BrandAssetRole, "all">)}
            className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none [color-scheme:dark]"
          >
            {ROLE_TABS.filter((t) => t.id !== "all").map((t) => (
              <option key={t.id} value={t.id}>
                Tag: {t.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading || !hasProject}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-3 text-[11px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40"
          >
            <Upload className="h-3 w-3" /> {uploading ? "Uploading…" : "Choose file"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              void handleFileInput(e.target.files?.[0]);
              e.currentTarget.value = "";
            }}
          />
        </div>
      </div>

      {/* Duplicate Detection Banner */}
      {duplicateGroups.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-3.5 py-2 text-[11px] text-[#f5f5f7]">
          <span>
            Duplicate alert: <strong>{duplicateGroups.length}</strong> duplicate group(s) detected ({duplicateGroups.map((g) => g.reason).join(" · ")}).
          </span>
        </div>
      )}

      {/* Collections Bar + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setCollectionFilter("all")}
            className={`rounded border px-2 py-1 text-[10px] cursor-pointer ${
              collectionFilter === "all" ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
            }`}
          >
            All Folders
          </button>
          {collections.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCollectionFilter(c)}
              className={`rounded border px-2 py-1 text-[10px] cursor-pointer ${
                collectionFilter === c ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            value={newCollection}
            onChange={(e) => setNewCollection(e.target.value)}
            placeholder="New folder…"
            className="h-7 w-28 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] text-[#f5f5f7] outline-none"
          />
          <button
            type="button"
            onClick={() => {
              const name = newCollection.trim();
              if (!name || collections.includes(name)) return;
              setCollections((prev) => [...prev, name]);
              setCollectionFilter(name);
              setNewCollection("");
            }}
            className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2 text-[10px] text-[#f5f5f7] hover:text-white cursor-pointer"
          >
            <FolderPlus className="h-3 w-3" /> Add
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`rounded border px-2.5 py-1 text-[10px] ${
                roleFilter === tab.id
                  ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                  : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a] hover:text-[#f5f5f7]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#71717a]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter assets…"
            className="h-8 w-44 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] pl-7 pr-2 text-[11px] text-[#f5f5f7] outline-none focus:border-white/[0.11]"
          />
        </div>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_316px]">
        {/* Asset Grid */}
        <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
          {visibleLogos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ImageIcon className="h-7 w-7 text-[#71717a]" />
              <div className="mt-2 text-xs text-[#a1a1aa]">No matching assets in this view.</div>
              <p className="mt-1 text-[11px] text-[#71717a]">Upload a PNG/WebP logo above or clear your role filter.</p>
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleLogos.map((asset) => {
                const isSelected = selected?.id === asset.id;
                const role = String(asset.metadata?.asset_role ?? "logo");
                const dims = dimensions[asset.id];
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => onSelectLogo(asset.id)}
                    className={`overflow-hidden rounded border text-left transition-colors ${
                      isSelected ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] hover:border-white/[0.08]"
                    }`}
                  >
                    <div className="checkerboard flex h-32 items-center justify-center p-3">
                      {asset.signedUrl && (
                        <img
                          src={asset.signedUrl}
                          alt={asset.original_filename}
                          onLoad={(e) => {
                            const w = e.currentTarget.naturalWidth;
                            const h = e.currentTarget.naturalHeight;
                            if (w > 0 && h > 0) {
                              setDimensions((prev) =>
                                prev[asset.id]?.w === w && prev[asset.id]?.h === h
                                  ? prev
                                  : { ...prev, [asset.id]: { w, h } }
                              );
                            }
                          }}
                          className="max-h-full max-w-full object-contain"
                        />
                      )}
                    </div>
                    <div className="border-t border-white/[0.08] p-2.5">
                      <div className="truncate text-[11px] font-medium text-[#f5f5f7]">{asset.original_filename}</div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-mono text-[9px] text-[#71717a]">
                          {dims ? `${dims.w}×${dims.h}` : asset.projectName} · {formatBytes(asset.size_bytes ?? 0)}
                        </span>
                        <span className="shrink-0 rounded border border-white/[0.08] px-1.5 py-0.5 font-mono text-[8px] uppercase text-[#a1a1aa]">
                          {role} · {classifyAssetHeuristic({ filename: asset.original_filename, mimeType: asset.mime_type, width: dims?.w, height: dims?.h, hasAlpha: asset.mime_type === "image/png" || asset.mime_type === "image/webp" }).classification}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
              {visibleLogos.length < 3 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading || !hasProject}
                  className="flex min-h-[188px] flex-col items-center justify-center gap-1.5 rounded border border-dashed border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 text-center transition-colors hover:border-white/[0.11] disabled:opacity-40"
                >
                  <Upload className="h-4 w-4 text-[#71717a]" />
                  <span className="text-[11px] font-medium text-[#a1a1aa]">Add logo or mark</span>
                  <span className="font-mono text-[9px] text-[#71717a]">Transparent PNG / WebP</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* Inspector Sidebar */}
        <aside className="space-y-2.5">
          {selected && (
            <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#f5f5f7]">Asset Inspector</span>
                {readiness && (
                  <span className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 font-mono text-[9px] text-[#f5f5f7]">
                    {readiness.score}% ready
                  </span>
                )}
              </div>
              <div className="mt-0.5 truncate font-mono text-[10px] text-[#a1a1aa]">{selected.original_filename}</div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5">
                  <div className="text-[8px] uppercase text-[#71717a]">Dimensions</div>
                  <div className="text-[#f5f5f7]">{selectedDims ? `${selectedDims.w}×${selectedDims.h}` : "Loading…"}</div>
                </div>
                <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5">
                  <div className="text-[8px] uppercase text-[#71717a]">Ratio</div>
                  <div className="text-[#f5f5f7]">{readiness?.aspectRatioLabel ?? "—"}</div>
                </div>
              </div>

              <label className="mt-2.5 block text-[10px] text-[#a1a1aa]">
                Asset role tag
                <select
                  value={String(selected.metadata?.asset_role ?? "logo")}
                  onChange={(e) => void onUpdateAssetRole(selected.id, e.target.value as Exclude<BrandAssetRole, "all">)}
                  className="mt-1 h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none [color-scheme:dark]"
                >
                  {ROLE_TABS.filter((t) => t.id !== "all").map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-2.5">
                <div className="text-[10px] text-[#a1a1aa]">Assign to Logo Variant slot</div>
                <div className="mt-1 grid grid-cols-2 gap-1">
                  {logoVariants.map((variant, vIdx) => {
                    const bound = variant.assetId === selected.id;
                    return (
                      <button
                        key={`${vIdx}-${variant.name}`}
                        type="button"
                        onClick={() => onBindVariant(vIdx, selected.id)}
                        className={`rounded border px-2 py-1 text-[10px] ${
                          bound
                            ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] font-medium text-[#f5f5f7]"
                            : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white"
                        }`}
                      >
                        {bound ? `✓ ${variant.name}` : variant.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2.5 flex gap-1.5">
                {selected.signedUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => onCopy(selected.signedUrl as string, "Signed URL")}
                      className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] text-[#f5f5f7] hover:border-white/[0.11]"
                    >
                      {copyState === selected.signedUrl ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      Copy URL
                    </button>
                    <a
                      href={selected.signedUrl}
                      download={selected.original_filename}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] text-[#f5f5f7] hover:border-white/[0.11]"
                    >
                      <Download className="h-3 w-3" /> Open
                    </a>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => void extractColorsFromAsset(selected)}
                disabled={extracting || !selected.signedUrl}
                className="mt-1.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 text-[10.5px] font-medium text-[#f5f5f7] hover:border-white/[0.16] disabled:opacity-40"
              >
                <Pipette className="h-3 w-3" />
                {extracting ? "Sampling pixels…" : "Extract palette from logo"}
              </button>

              {readiness && (
                <div className="mt-2.5 border-t border-white/[0.08] pt-2.5">
                  <div className="flex items-center justify-between text-[10px] font-medium text-[#f5f5f7]">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" /> Broadcast Readiness
                    </span>
                  </div>
                  <ul className="mt-1.5 grid gap-1">
                    {readiness.checks.map((chk) => (
                      <li key={chk.label} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1 text-[9.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className={chk.pass ? "text-[#f5f5f7]" : "text-[#a1a1aa]"}>
                            {chk.pass ? "✓" : "○"} {chk.label}
                          </span>
                        </div>
                        <div className="pl-3 font-mono text-[8.5px] text-[#71717a]">{chk.detail}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {(extracted.length > 0 || extractMsg) && (
            <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3.5">
              <div className="text-xs font-semibold text-[#f5f5f7]">Extracted Palette</div>
              {extractMsg && <p className="mt-1 text-[10px] text-[#a1a1aa]">{extractMsg}</p>}
              {extracted.length > 0 && (
                <>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    {extracted.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onCopy(hex, "Extracted HEX")}
                        className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1 text-left hover:border-white/[0.11]"
                      >
                        <div className="h-8 rounded-sm border border-white/10" style={{ backgroundColor: hex }} />
                        <div className="mt-1 font-mono text-[9px] text-[#f5f5f7]">{hex}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyExtractedPalette(extracted)}
                    className="mt-2.5 w-full rounded bg-[#d11a2a] py-1.5 text-[11px] font-medium text-white hover:bg-[#d11a2a]"
                  >
                    Apply extracted palette
                  </button>
                </>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
