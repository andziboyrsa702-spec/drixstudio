"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Edit3,
  ExternalLink,
  Film,
  Grid2x2,
  HardDrive,
  Image as ImageIcon,
  List,
  Search,
  Trash2,
  UploadCloud,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatBytes, formatRelativeDate } from "@/lib/timecode";

export type LibraryAsset = {
  id: string;
  project_id: string;
  projectName: string;
  object_path: string;
  original_filename: string;
  media_type: "video" | "audio" | "image" | "other";
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  signedUrl: string | null;
};

type ProjectOption = { id: string; name: string };

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
  "audio/mpeg",
  "audio/mp4",
  "audio/aac",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/webm",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);

function safeFilename(name: string) {
  const cleaned = name
    .normalize("NFKC")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-140);
  return cleaned || "media-file";
}

function detectMediaType(mime: string): "video" | "audio" | "image" | "other" {
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("image/")) return "image";
  return "other";
}

type UploadQueueItem = {
  id: string;
  name: string;
  size: number;
  status: "queued" | "uploading" | "done" | "error" | "cancelled";
  error?: string;
};

export function MediaLibraryClient({
  projects,
  initialAssets,
  userId
}: {
  projects: ProjectOption[];
  initialAssets: LibraryAsset[];
  userId: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);

  const [assets, setAssets] = useState<LibraryAsset[]>(initialAssets);
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id ?? "");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [bannerError, setBannerError] = useState("");
  const [bannerMessage, setBannerMessage] = useState("");

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "video" | "audio" | "image">("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [selectedAsset, setSelectedAsset] = useState<LibraryAsset | null>(null);
  const [editingName, setEditingName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter(asset => {
      if (typeFilter !== "all" && asset.media_type !== typeFilter) return false;
      if (projectFilter !== "all" && asset.project_id !== projectFilter) return false;
      if (!q) return true;
      return (
        asset.original_filename.toLowerCase().includes(q) ||
        asset.projectName.toLowerCase().includes(q) ||
        (asset.mime_type || "").toLowerCase().includes(q)
      );
    });
  }, [assets, search, typeFilter, projectFilter]);

  async function processFiles(files: File[]) {
    setBannerError("");
    setBannerMessage("");
    if (!files.length) return;
    if (!targetProjectId) {
      setBannerError("Create a project first before uploading source media.");
      return;
    }

    const validFiles: File[] = [];
    const errors: string[] = [];
    for (const file of files) {
      const mime = file.type.toLowerCase();
      if (!ACCEPTED_MIME_TYPES.has(mime)) {
        errors.push(`"${file.name}" (${mime || "unknown type"}) is not in the supported media whitelist.`);
      } else if (file.size > MAX_FILE_BYTES) {
        errors.push(`"${file.name}" exceeds the 100 MB single-request limit.`);
      } else {
        validFiles.push(file);
      }
    }
    if (errors.length) setBannerError(errors.join(" "));
    if (!validFiles.length) return;

    cancelRef.current = false;
    setUploading(true);
    const queue: UploadQueueItem[] = validFiles.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      status: "queued"
    }));
    setUploadQueue(queue);

    const supabase = createClient();
    let completed = 0;

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      const qItem = queue[i];
      if (cancelRef.current) {
        setUploadQueue(prev =>
          prev.map(item => (item.id === qItem.id ? { ...item, status: "cancelled" } : item))
        );
        continue;
      }

      setUploadQueue(prev =>
        prev.map(item => (item.id === qItem.id ? { ...item, status: "uploading" } : item))
      );

      try {
        const objectPath = `${targetProjectId}/${crypto.randomUUID()}-${safeFilename(file.name)}`;
        const { error: uploadError } = await supabase.storage
          .from("project-media")
          .upload(objectPath, file, {
            cacheControl: "3600",
            contentType: file.type,
            upsert: false
          });
        if (uploadError) throw new Error(uploadError.message);

        const { data: inserted, error: metaError } = await supabase
          .from("media_assets")
          .insert({
            project_id: targetProjectId,
            uploaded_by: userId,
            bucket_id: "project-media",
            object_path: objectPath,
            original_filename: file.name,
            media_type: detectMediaType(file.type),
            mime_type: file.type,
            size_bytes: file.size
          })
          .select(
            "id, project_id, object_path, original_filename, media_type, mime_type, size_bytes, created_at"
          )
          .single();

        if (metaError || !inserted) {
          await supabase.storage.from("project-media").remove([objectPath]);
          throw new Error(metaError?.message || "Metadata save failed.");
        }

        const { data: signed } = await supabase.storage
          .from("project-media")
          .createSignedUrl(objectPath, 3600);

        const projectName = projects.find(p => p.id === targetProjectId)?.name ?? "Project";
        const nextAsset: LibraryAsset = {
          ...(inserted as Omit<LibraryAsset, "projectName" | "signedUrl">),
          projectName,
          signedUrl: signed?.signedUrl ?? null
        };

        setAssets(prev => [nextAsset, ...prev]);
        setUploadQueue(prev =>
          prev.map(item => (item.id === qItem.id ? { ...item, status: "done" } : item))
        );
        completed += 1;
      } catch (err) {
        setUploadQueue(prev =>
          prev.map(item =>
            item.id === qItem.id
              ? {
                  ...item,
                  status: "error",
                  error: err instanceof Error ? err.message : "Upload failed"
                }
              : item
          )
        );
      }
    }

    setUploading(false);
    if (completed > 0) {
      setBannerMessage(`Uploaded ${completed} source file${completed === 1 ? "" : "s"} to private project storage.`);
      router.refresh();
    }
  }

  async function handleRename(asset: LibraryAsset) {
    const trimmed = editingName.trim();
    if (!trimmed || trimmed === asset.original_filename) {
      setRenaming(false);
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("media_assets")
      .update({ original_filename: trimmed })
      .eq("id", asset.id);
    if (error) {
      setBannerError(`Rename failed: ${error.message}`);
      return;
    }
    setAssets(prev =>
      prev.map(item => (item.id === asset.id ? { ...item, original_filename: trimmed } : item))
    );
    setSelectedAsset(prev =>
      prev && prev.id === asset.id ? { ...prev, original_filename: trimmed } : prev
    );
    setRenaming(false);
    setBannerMessage("Media asset renamed.");
  }

  async function handleDelete(asset: LibraryAsset) {
    if (!confirm(`Permanently delete "${asset.original_filename}" from project storage?`)) return;
    setDeletingId(asset.id);
    setBannerError("");
    const supabase = createClient();
    const { error: dbError } = await supabase.from("media_assets").delete().eq("id", asset.id);
    if (dbError) {
      setBannerError(`Could not delete asset record: ${dbError.message}`);
      setDeletingId(null);
      return;
    }
    await supabase.storage.from("project-media").remove([asset.object_path]);
    setAssets(prev => prev.filter(item => item.id !== asset.id));
    if (selectedAsset?.id === asset.id) setSelectedAsset(null);
    setDeletingId(null);
    setBannerMessage(`Deleted "${asset.original_filename}".`);
    router.refresh();
  }

  function openInspector(asset: LibraryAsset) {
    setSelectedAsset(asset);
    setEditingName(asset.original_filename);
    setRenaming(false);
  }

  const totalBytes = assets.reduce((sum, a) => sum + (a.size_bytes ?? 0), 0);

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Drag & Drop Ingest Panel */}
      <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#eceef2]">Media Ingest</h2>
            <p className="text-[11.5px] text-[#7c8494]">
              Upload MP4, MOV, WebM, WAV, MP3, AAC, PNG (transparent), JPG or WebP directly into
              private Supabase project storage
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-[11.5px] text-[#9aa2b1]">
              <span>Destination:</span>
              <select
                value={targetProjectId}
                onChange={e => setTargetProjectId(e.target.value)}
                disabled={!projects.length || uploading}
                className="h-8 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
              >
                {projects.length ? (
                  projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))
                ) : (
                  <option value="">No projects yet</option>
                )}
              </select>
            </label>
          </div>
        </div>

        {!projects.length ? (
          <div className="mt-4 rounded-[3px] border border-dashed border-[#343b49] bg-[#0d0f13] p-6 text-center">
            <p className="text-[12.5px] text-[#b8bfcc]">
              Create a project first so uploaded footage stays scoped to an authorised workspace.
            </p>
            <Link
              href="/projects?new=1"
              className="mt-3 inline-flex h-8 items-center rounded-[3px] bg-[#e0a130] px-4 text-[12px] font-semibold text-[#0b0c0e]"
            >
              Create Project
            </Link>
          </div>
        ) : (
          <div
            onDragOver={e => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => {
              e.preventDefault();
              setDragging(false);
              void processFiles(Array.from(e.dataTransfer.files));
            }}
            className={`mt-4 flex flex-col items-center justify-center rounded-[3px] border border-dashed px-6 py-7 text-center transition-colors ${
              dragging
                ? "border-[#e0a130] bg-[#1e1a12]"
                : "border-[#303744] bg-[#0d0f13] hover:border-[#444e60]"
            }`}
          >
            <UploadCloud className="h-6 w-6 text-[#e0a130]" />
            <p className="mt-2 text-[13px] font-medium text-[#eceef2]">
              Drop source footage, audio stems or transparent PNG logos here
            </p>
            <p className="mt-1 font-mono text-[10.5px] text-[#767f90]">
              Up to 100 MB per file · Originals are preserved non-destructively
            </p>
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-4 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] disabled:opacity-50 cursor-pointer"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {uploading ? "Uploading…" : "Select Media Files"}
              </button>
              {uploading && (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="inline-flex h-8 items-center rounded-[3px] border border-[#6e2f2f] bg-[#241315] px-3 text-[11.5px] text-[#f3a8a8] cursor-pointer"
                >
                  Cancel Remaining
                </button>
              )}
            </div>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={[...ACCEPTED_MIME_TYPES].join(",")}
              className="hidden"
              onChange={e => {
                const list = Array.from(e.target.files ?? []);
                e.target.value = "";
                void processFiles(list);
              }}
            />
          </div>
        )}

        {uploadQueue.length > 0 && (
          <div className="mt-3 divide-y divide-[#1e232c] rounded-[3px] border border-[#222730] bg-[#0d0f13]">
            {uploadQueue.map(item => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-3 py-2 text-[11.5px]"
              >
                <span className="truncate text-[#dce0e8]">{item.name}</span>
                <div className="flex shrink-0 items-center gap-3 font-mono text-[10.5px]">
                  <span className="text-[#767f90]">{formatBytes(item.size)}</span>
                  <span
                    className={
                      item.status === "done"
                        ? "text-[#4ad0a0]"
                        : item.status === "error"
                          ? "text-[#ea6868]"
                          : item.status === "uploading"
                            ? "text-[#f0b94e]"
                            : "text-[#8d96a5]"
                    }
                  >
                    {item.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {bannerError && (
          <div
            role="alert"
            className="mt-3 rounded-[3px] border border-[#6e2f2f] bg-[#241315] px-3.5 py-2 text-[12px] text-[#f3a8a8]"
          >
            {bannerError}
          </div>
        )}
        {bannerMessage && (
          <div
            role="status"
            className="mt-3 rounded-[3px] border border-[#2a5946] bg-[#11241c] px-3.5 py-2 text-[12px] text-[#8be0be]"
          >
            {bannerMessage}
          </div>
        )}
      </section>

      {/* Filter & View Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#222730] bg-[#111317] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#687080]" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search media files…"
              className="h-8 w-52 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] pl-8 pr-3 text-[12px] text-[#eceef2] placeholder:text-[#5b6270] focus:border-[#e0a130] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-[3px] border border-[#262b34] bg-[#0c0e11] p-0.5 text-[11.5px]">
            {(["all", "video", "audio", "image"] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-[2px] px-2.5 py-1 capitalize cursor-pointer ${
                  typeFilter === t
                    ? "bg-[#1e232c] font-medium text-[#eceef2]"
                    : "text-[#7c8494] hover:text-[#c7cdd8]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <select
            value={projectFilter}
            onChange={e => setProjectFilter(e.target.value)}
            aria-label="Filter by project"
            className="h-8 rounded-[3px] border border-[#262b34] bg-[#0c0e11] px-2.5 text-[11.5px] text-[#c7cdd8] focus:border-[#e0a130] focus:outline-none"
          >
            <option value="all">All projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#7c8494]">
            {filtered.length} file{filtered.length === 1 ? "" : "s"} · {formatBytes(totalBytes)}
          </span>
          <div className="flex items-center rounded-[3px] border border-[#262b34] bg-[#0c0e11] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`rounded-[2px] p-1.5 cursor-pointer ${
                viewMode === "grid" ? "bg-[#1e232c] text-[#f0b94e]" : "text-[#7c8494]"
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={`rounded-[2px] p-1.5 cursor-pointer ${
                viewMode === "list" ? "bg-[#1e232c] text-[#f0b94e]" : "text-[#7c8494]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content + Optional Preview Inspector */}
      <div className={`grid gap-5 ${selectedAsset ? "xl:grid-cols-[1fr_360px]" : ""}`}>
        <div>
          {filtered.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-[#2d3340] bg-[#111317] px-6 py-14 text-center">
              <HardDrive className="mx-auto h-7 w-7 text-[#687080]" />
              <p className="mt-3 text-[13.5px] font-semibold text-[#eceef2]">No media assets found</p>
              <p className="mt-1 text-[12px] text-[#7c8494]">
                Upload video, audio or graphic files above or adjust your active filters.
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map(asset => {
                const active = selectedAsset?.id === asset.id;
                return (
                  <article
                    key={asset.id}
                    onClick={() => openInspector(asset)}
                    className={`group cursor-pointer overflow-hidden rounded-[4px] border bg-[#111317] transition-colors ${
                      active
                        ? "border-[#e0a130]"
                        : "border-[#222730] hover:border-[#3b4352]"
                    }`}
                  >
                    <div
                      className={`relative flex aspect-video items-center justify-center overflow-hidden border-b border-[#1d2129] ${
                        asset.media_type === "image" ? "checkerboard" : "bg-[#08090b]"
                      }`}
                    >
                      {asset.media_type === "image" && asset.signedUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.signedUrl}
                          alt={asset.original_filename}
                          className="h-full w-full object-contain p-2"
                        />
                      ) : asset.media_type === "video" && asset.signedUrl ? (
                        <video
                          src={asset.signedUrl}
                          muted
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : asset.media_type === "audio" ? (
                        <div className="flex flex-col items-center gap-1.5 text-[#3fc194]">
                          <AudioLines className="h-7 w-7" />
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#7c8494]">
                            AUDIO MASTER
                          </span>
                        </div>
                      ) : (
                        <Film className="h-7 w-7 text-[#5e96cc]" />
                      )}
                      <span className="absolute left-2 top-2 rounded-[2px] bg-[#0a0b0d]/85 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-[#c5cbd6]">
                        {asset.media_type}
                      </span>
                      <span className="absolute bottom-2 right-2 rounded-[2px] bg-[#0a0b0d]/85 px-1.5 py-0.5 font-mono text-[9.5px] text-[#9aa2b1]">
                        {formatBytes(asset.size_bytes)}
                      </span>
                    </div>
                    <div className="p-3">
                      <div
                        className="truncate text-[12.5px] font-medium text-[#eceef2]"
                        title={asset.original_filename}
                      >
                        {asset.original_filename}
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#767f90]">
                        <span className="truncate">{asset.projectName}</span>
                        <span>{formatRelativeDate(asset.created_at)}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[4px] border border-[#222730] bg-[#111317]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#222730] bg-[#14171c] font-mono text-[10px] uppercase tracking-wider text-[#7c8494]">
                    <th className="px-4 py-2.5 font-medium">File</th>
                    <th className="px-3 py-2.5 font-medium">Project</th>
                    <th className="px-3 py-2.5 font-medium">Format</th>
                    <th className="px-3 py-2.5 font-medium">Size</th>
                    <th className="px-3 py-2.5 font-medium">Added</th>
                    <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1d2129] text-[12.5px]">
                  {filtered.map(asset => (
                    <tr
                      key={asset.id}
                      onClick={() => openInspector(asset)}
                      className={`cursor-pointer ${
                        selectedAsset?.id === asset.id ? "bg-[#1b1f27]" : "hover:bg-[#161a20]"
                      }`}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          {asset.media_type === "video" ? (
                            <Film className="h-4 w-4 shrink-0 text-[#5e96cc]" />
                          ) : asset.media_type === "audio" ? (
                            <AudioLines className="h-4 w-4 shrink-0 text-[#3fc194]" />
                          ) : (
                            <ImageIcon className="h-4 w-4 shrink-0 text-[#e0a130]" />
                          )}
                          <span className="max-w-[260px] truncate font-medium text-[#eceef2]">
                            {asset.original_filename}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[#9aa2b1]">{asset.projectName}</td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#7c8494]">
                        {asset.mime_type || asset.media_type}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#9aa2b1]">
                        {formatBytes(asset.size_bytes)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#7c8494]">
                        {formatRelativeDate(asset.created_at)}
                      </td>
                      <td className="px-4 py-2.5 text-right" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openInspector(asset)}
                          className="rounded-[2px] border border-[#2c323e] bg-[#181b21] px-2.5 py-1 text-[11px] text-[#dce0e8] hover:border-[#e0a130] cursor-pointer"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Media Inspector Drawer */}
        {selectedAsset && (
          <aside className="h-fit rounded-[4px] border border-[#2b313d] bg-[#111317]">
            <div className="flex items-center justify-between border-b border-[#222730] bg-[#15181e] px-4 py-3">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#e0a130]">
                ASSET INSPECTOR
              </span>
              <button
                type="button"
                onClick={() => setSelectedAsset(null)}
                className="rounded p-1 text-[#8d96a5] hover:bg-[#232830] hover:text-white cursor-pointer"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Live Media Player */}
              <div
                className={`overflow-hidden rounded-[3px] border border-[#252a33] ${
                  selectedAsset.media_type === "image" ? "checkerboard" : "bg-[#050608]"
                }`}
              >
                {selectedAsset.media_type === "video" && selectedAsset.signedUrl ? (
                  <video
                    key={selectedAsset.id}
                    src={selectedAsset.signedUrl}
                    controls
                    className="aspect-video w-full bg-black"
                  />
                ) : selectedAsset.media_type === "audio" && selectedAsset.signedUrl ? (
                  <div className="p-5 text-center">
                    <AudioLines className="mx-auto h-8 w-8 text-[#3fc194]" />
                    <audio
                      key={selectedAsset.id}
                      src={selectedAsset.signedUrl}
                      controls
                      className="mt-4 w-full"
                    />
                  </div>
                ) : selectedAsset.media_type === "image" && selectedAsset.signedUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedAsset.signedUrl}
                    alt={selectedAsset.original_filename}
                    className="max-h-56 w-full object-contain p-3"
                  />
                ) : (
                  <div className="p-8 text-center text-[12px] text-[#7c8494]">
                    Preview unavailable
                  </div>
                )}
              </div>

              {/* Filename & Rename */}
              <div>
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-[#767f90]">
                  Filename
                </div>
                {renaming ? (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <input
                      value={editingName}
                      onChange={e => setEditingName(e.target.value)}
                      className="h-8 flex-1 rounded-[3px] border border-[#e0a130] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleRename(selectedAsset)}
                      className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#e0a130] text-[#0b0c0e] cursor-pointer"
                      aria-label="Save filename"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="mt-1 flex items-start justify-between gap-2">
                    <p className="break-all text-[13px] font-medium text-[#eceef2]">
                      {selectedAsset.original_filename}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRenaming(true)}
                      className="rounded p-1 text-[#8d96a5] hover:bg-[#1e232c] hover:text-white cursor-pointer"
                      title="Rename file"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Technical Metadata */}
              <dl className="grid grid-cols-2 gap-2.5 border-t border-[#222730] pt-3 text-[11.5px]">
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#687080]">Project</dt>
                  <dd className="mt-0.5 text-[#dce0e8]">{selectedAsset.projectName}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#687080]">Type</dt>
                  <dd className="mt-0.5 font-mono text-[#dce0e8]">
                    {selectedAsset.mime_type || selectedAsset.media_type}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#687080]">File Size</dt>
                  <dd className="mt-0.5 font-mono text-[#dce0e8]">
                    {formatBytes(selectedAsset.size_bytes)}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#687080]">Uploaded</dt>
                  <dd className="mt-0.5 font-mono text-[#dce0e8]">
                    {formatRelativeDate(selectedAsset.created_at)}
                  </dd>
                </div>
              </dl>

              {/* Actions */}
              <div className="space-y-2 border-t border-[#222730] pt-3">
                <Link
                  href={`/editor/${selectedAsset.project_id}`}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[3px] bg-[#e0a130] text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e]"
                >
                  <Film className="h-3.5 w-3.5" />
                  Open Project in Video Editor
                </Link>
                {selectedAsset.media_type === "audio" && (
                  <Link
                    href={`/audio?project=${selectedAsset.project_id}`}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[3px] border border-[#2c323e] bg-[#16191e] text-[12px] font-medium text-[#dce0e8] hover:border-[#3fc194]"
                  >
                    <AudioLines className="h-3.5 w-3.5 text-[#3fc194]" />
                    Open in Audio Studio
                  </Link>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {selectedAsset.signedUrl && (
                    <a
                      href={selectedAsset.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-8 items-center justify-center gap-1.5 rounded-[3px] border border-[#2c323e] bg-[#16191e] text-[11.5px] text-[#c7cdd8] hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open Signed
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={deletingId === selectedAsset.id}
                    onClick={() => void handleDelete(selectedAsset)}
                    className="flex h-8 items-center justify-center gap-1.5 rounded-[3px] border border-[#5e2a2a] bg-[#211214] text-[11.5px] text-[#f09e9e] hover:bg-[#2b1619] disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
