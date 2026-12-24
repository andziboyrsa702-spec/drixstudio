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
  Folder,
  Grid2x2,
  HardDrive,
  Image as ImageIcon,
  List,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatBytes, formatRelativeDate } from "@/lib/timecode";
import { uploadResumableTus } from "@/lib/tus-upload";

export type LibraryAsset = {
  id: string;
  project_id: string;
  projectName: string;
  object_path: string;
  original_filename: string;
  media_type: "video" | "audio" | "image" | "other";
  mime_type: string | null;
  size_bytes: number | null;
  folder: string;
  created_at: string;
  signedUrl: string | null;
};

type ProjectOption = { id: string; name: string };

const MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB via TUS resumable
const RESUMABLE_THRESHOLD_BYTES = 18 * 1024 * 1024; // >18 MB automatically uses TUS chunked upload
const ACCEPTED_MIME_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
  "video/x-matroska",
  "audio/mpeg",
  "audio/mp4",
  "audio/aac",
  "audio/wav",
  "audio/x-wav",
  "audio/flac",
  "audio/ogg",
  "audio/webm",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml"
]);

const DEFAULT_FOLDERS = ["General", "A-Roll", "B-Roll", "Audio & Music", "Graphics & Logos"];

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
  progress: number;
  mode: "direct" | "resumable";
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
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [assets, setAssets] = useState<LibraryAsset[]>(initialAssets);
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id ?? "");
  const [targetFolder, setTargetFolder] = useState("General");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [bannerError, setBannerError] = useState("");
  const [bannerMessage, setBannerMessage] = useState("");

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "video" | "audio" | "image">("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [folderFilter, setFolderFilter] = useState<string>("all");
  const [selectedAsset, setSelectedAsset] = useState<LibraryAsset | null>(null);
  const [editingName, setEditingName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const allFolders = useMemo(() => {
    const set = new Set(DEFAULT_FOLDERS);
    for (const a of assets) if (a.folder) set.add(a.folder);
    return Array.from(set);
  }, [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter(asset => {
      if (typeFilter !== "all" && asset.media_type !== typeFilter) return false;
      if (projectFilter !== "all" && asset.project_id !== projectFilter) return false;
      if (folderFilter !== "all" && asset.folder !== folderFilter) return false;
      if (!q) return true;
      return (
        asset.original_filename.toLowerCase().includes(q) ||
        asset.projectName.toLowerCase().includes(q) ||
        asset.folder.toLowerCase().includes(q) ||
        (asset.mime_type || "").toLowerCase().includes(q)
      );
    });
  }, [assets, search, typeFilter, projectFilter, folderFilter]);

  async function readMediaDurationMs(file: File): Promise<number | null> {
    if (!file.type.startsWith("audio/") && !file.type.startsWith("video/")) return null;
    const objectUrl = URL.createObjectURL(file);
    const media = document.createElement(file.type.startsWith("video/") ? "video" : "audio");
    media.preload = "metadata";
    return new Promise(resolve => {
      let settled = false;
      const finish = (duration: number | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        media.onloadedmetadata = null;
        media.onerror = null;
        media.removeAttribute("src");
        media.load();
        URL.revokeObjectURL(objectUrl);
        resolve(duration && Number.isFinite(duration) && duration > 0 ? Math.round(duration * 1000) : null);
      };
      const timeout = window.setTimeout(() => finish(null), 10_000);
      media.onloadedmetadata = () => finish(media.duration);
      media.onerror = () => finish(null);
      media.src = objectUrl;
    });
  }

  async function uploadSingleObject(
    file: File,
    objectPath: string,
    onPct: (pct: number) => void,
    signal: AbortSignal
  ) {
    const supabase = createClient();
    if (file.size >= RESUMABLE_THRESHOLD_BYTES) {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!session?.access_token || !supabaseUrl) {
        throw new Error("Missing active session for resumable upload.");
      }
      await uploadResumableTus({
        supabaseUrl,
        accessToken: session.access_token,
        bucketName: "project-media",
        objectPath,
        file,
        signal,
        onProgress: (up, total) => onPct(Math.round((up / Math.max(1, total)) * 100))
      });
    } else {
      onPct(25);
      const { error } = await supabase.storage.from("project-media").upload(objectPath, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false
      });
      if (error) throw new Error(error.message);
      onPct(100);
    }
  }

  async function processFiles(files: File[]) {
    setBannerError("");
    setBannerMessage("");
    if (!files.length) return;
    if (!targetProjectId) {
      setBannerError("Create a project first before uploading source media.");
      return;
    }

    const validFiles: File[] = [];
    const notices: string[] = [];
    for (const file of files) {
      const mime = file.type.toLowerCase();
      if (!ACCEPTED_MIME_TYPES.has(mime)) {
        notices.push(`"${file.name}" (${mime || "unknown"}) is not supported.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        notices.push(`"${file.name}" exceeds the 2 GB file limit.`);
        continue;
      }
      // Duplicate detection within destination project
      const dup = assets.find(
        a =>
          a.project_id === targetProjectId &&
          a.original_filename === file.name &&
          a.size_bytes === file.size
      );
      if (dup && !confirm(`"${file.name}" (${formatBytes(file.size)}) already exists in this project. Upload another copy?`)) {
        notices.push(`Skipped duplicate "${file.name}".`);
        continue;
      }
      validFiles.push(file);
    }
    if (notices.length) setBannerError(notices.join(" "));
    if (!validFiles.length) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);

    const queue: UploadQueueItem[] = validFiles.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      progress: 0,
      mode: file.size >= RESUMABLE_THRESHOLD_BYTES ? "resumable" : "direct",
      status: "queued"
    }));
    setUploadQueue(queue);

    const supabase = createClient();
    let completed = 0;

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      const qItem = queue[i];
      if (controller.signal.aborted) {
        setUploadQueue(prev =>
          prev.map(item => (item.id === qItem.id ? { ...item, status: "cancelled" } : item))
        );
        continue;
      }

      setUploadQueue(prev =>
        prev.map(item => (item.id === qItem.id ? { ...item, status: "uploading", progress: 5 } : item))
      );

      try {
        const durationMs = await readMediaDurationMs(file);
        const objectPath = `${targetProjectId}/${crypto.randomUUID()}-${safeFilename(file.name)}`;
        await uploadSingleObject(
          file,
          objectPath,
          pct => {
            setUploadQueue(prev =>
              prev.map(item => (item.id === qItem.id ? { ...item, progress: pct } : item))
            );
          },
          controller.signal
        );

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
            size_bytes: file.size,
            duration_ms: durationMs,
            metadata: { folder: targetFolder }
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
          ...(inserted as Omit<LibraryAsset, "projectName" | "signedUrl" | "folder">),
          projectName,
          folder: targetFolder,
          signedUrl: signed?.signedUrl ?? null
        };

        setAssets(prev => [nextAsset, ...prev]);
        setUploadQueue(prev =>
          prev.map(item => (item.id === qItem.id ? { ...item, status: "done", progress: 100 } : item))
        );
        completed += 1;
      } catch (err) {
        const isAbort = err instanceof DOMException && err.name === "AbortError";
        setUploadQueue(prev =>
          prev.map(item =>
            item.id === qItem.id
              ? {
                  ...item,
                  status: isAbort ? "cancelled" : "error",
                  error: err instanceof Error ? err.message : "Upload failed"
                }
              : item
          )
        );
      }
    }

    setUploading(false);
    abortRef.current = null;
    if (completed > 0) {
      setBannerMessage(`Uploaded ${completed} file${completed === 1 ? "" : "s"} to "${targetFolder}".`);
      router.refresh();
    }
  }

  async function handleReplaceFile(asset: LibraryAsset, file: File) {
    setReplacing(true);
    setBannerError("");
    setBannerMessage("");
    try {
      const supabase = createClient();
      const durationMs = await readMediaDurationMs(file);
      const newPath = `${asset.project_id}/${crypto.randomUUID()}-${safeFilename(file.name)}`;
      const controller = new AbortController();
      await uploadSingleObject(file, newPath, () => {}, controller.signal);

      const { error: dbError } = await supabase
        .from("media_assets")
        .update({
          object_path: newPath,
          original_filename: file.name,
          media_type: detectMediaType(file.type),
          mime_type: file.type,
          size_bytes: file.size,
          duration_ms: durationMs
        })
        .eq("id", asset.id);
      if (dbError) {
        await supabase.storage.from("project-media").remove([newPath]);
        throw new Error(dbError.message);
      }

      // Remove old object cleanly without breaking timeline references to asset.id
      await supabase.storage.from("project-media").remove([asset.object_path]);
      const { data: signed } = await supabase.storage
        .from("project-media")
        .createSignedUrl(newPath, 3600);

      const updated: LibraryAsset = {
        ...asset,
        object_path: newPath,
        original_filename: file.name,
        media_type: detectMediaType(file.type),
        mime_type: file.type,
        size_bytes: file.size,
        signedUrl: signed?.signedUrl ?? null
      };
      setAssets(prev => prev.map(a => (a.id === asset.id ? updated : a)));
      setSelectedAsset(updated);
      setBannerMessage(`Replaced "${asset.original_filename}" without breaking timeline references.`);
      router.refresh();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Media replacement failed.");
    } finally {
      setReplacing(false);
    }
  }

  async function handleFolderChange(asset: LibraryAsset, nextFolder: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("media_assets")
      .update({ metadata: { folder: nextFolder } })
      .eq("id", asset.id);
    if (error) {
      setBannerError(`Could not update folder: ${error.message}`);
      return;
    }
    setAssets(prev => prev.map(a => (a.id === asset.id ? { ...a, folder: nextFolder } : a)));
    setSelectedAsset(prev => (prev && prev.id === asset.id ? { ...prev, folder: nextFolder } : prev));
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
    setBannerMessage("Asset renamed.");
  }

  async function handleDelete(asset: LibraryAsset) {
    if (!confirm(`Permanently delete "${asset.original_filename}"?`)) return;
    setDeletingId(asset.id);
    setBannerError("");
    const supabase = createClient();
    const { error: dbError } = await supabase.from("media_assets").delete().eq("id", asset.id);
    if (dbError) {
      setBannerError(`Delete failed: ${dbError.message}`);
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
    <div className="mx-auto max-w-[1380px] space-y-6">
      {/* Resumable Ingest Dropzone */}
      <section className="studio-panel rounded-md border border-white/[0.09] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-medium text-white">Upload media</h2>
            <p className="text-[12px] text-[#71717a]">
              MP4, MOV, MKV, WebM, WAV, MP3, AAC, FLAC, PNG/SVG logos — automatic TUS resumable
              chunked uploads for large files up to 2 GB
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 text-[12px] text-[#a1a1aa]">
              <span>Project</span>
              <select
                value={targetProjectId}
                onChange={e => setTargetProjectId(e.target.value)}
                disabled={!projects.length || uploading}
                className="h-8 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 text-[12.5px] text-white"
              >
                {projects.length ? (
                  projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))
                ) : (
                  <option value="">No projects</option>
                )}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[12px] text-[#a1a1aa]">
              <span>Folder</span>
              <select
                value={targetFolder}
                onChange={e => setTargetFolder(e.target.value)}
                disabled={uploading}
                className="h-8 rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 text-[12.5px] text-white"
              >
                {allFolders.map(f => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {!projects.length ? (
          <div className="mt-4 rounded-lg border border-dashed border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-6 text-center">
            <p className="text-[13px] text-[#a1a1aa]">
              Create a project first to store uploaded files privately.
            </p>
            <Link
              href="/projects?new=1"
              className="mt-3 inline-flex h-8 items-center rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a]"
            >
              Create project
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
            className={`mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-7 text-center transition-colors ${
              dragging
                ? "border-white/50 bg-[rgba(255,255,255,0.07)]"
                : "border-white/[0.13] bg-[rgba(18,18,24,0.58)] hover:border-white/[0.13]"
            }`}
          >
            <UploadCloud className="h-5 w-5 text-[#a1a1aa]" />
            <p className="mt-2 text-[13px] font-medium text-[#f5f5f7]">
              Drag and drop footage, audio or transparent logos here
            </p>
            <div className="mt-3.5 flex items-center gap-2.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer"
              >
                {uploading ? "Uploading…" : "Browse files"}
              </button>
              {uploading && (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="inline-flex h-8 items-center rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[12px] text-[#ff453a] cursor-pointer"
                >
                  Cancel upload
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
          <div className="mt-3 divide-y divide-white/[0.08] rounded-lg border border-white/[0.09] bg-[rgba(18,18,24,0.58)]">
            {uploadQueue.map(item => (
              <div key={item.id} className="space-y-1.5 px-3.5 py-2.5 text-[12px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-[#f5f5f7]">
                    {item.name}{" "}
                    {item.mode === "resumable" && (
                      <span className="ml-1 font-mono text-[10px] text-[#71717a]">TUS</span>
                    )}
                  </span>
                  <div className="flex shrink-0 items-center gap-3 font-mono text-[11px]">
                    <span className="text-[#71717a]">{formatBytes(item.size)}</span>
                    <span
                      className={
                        item.status === "done"
                          ? "text-[#30d158]"
                          : item.status === "error"
                            ? "text-[#ff453a]"
                            : "text-[#a1a1aa]"
                      }
                    >
                      {item.status === "uploading" ? `${item.progress}%` : item.status}
                    </span>
                  </div>
                </div>
                {item.status === "uploading" && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[rgba(18,18,24,0.58)]">
                    <div
                      className="h-full bg-white transition-all"
                      style={{ width: `${Math.max(4, item.progress)}%` }}
                    />
                  </div>
                )}
                {item.error && <p className="text-[11px] text-[#ff453a]">{item.error}</p>}
              </div>
            ))}
          </div>
        )}

        {bannerError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3.5 py-2 text-[12.5px] text-[#ff453a]"
          >
            {bannerError}
          </div>
        )}
        {bannerMessage && (
          <div
            role="status"
            className="mt-3 rounded-lg border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-3.5 py-2 text-[12.5px] text-[#30d158]"
          >
            {bannerMessage}
          </div>
        )}
      </section>

      {/* Filter & Folder Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search media"
              className="h-9 w-52 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] pl-8.5 pr-3 text-[13px] text-white placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] p-0.5 text-[12px]">
            {(["all", "video", "audio", "image"] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded px-2.5 py-1 capitalize cursor-pointer ${
                  typeFilter === t
                    ? "bg-[rgba(255,255,255,0.11)] font-medium text-white"
                    : "text-[#71717a] hover:text-[#f5f5f7]"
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
            className="h-9 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[12px] text-[#a1a1aa]"
          >
            <option value="all">All projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={folderFilter}
            onChange={e => setFolderFilter(e.target.value)}
            aria-label="Filter by folder"
            className="h-9 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[12px] text-[#a1a1aa]"
          >
            <option value="all">All folders</option>
            {allFolders.map(f => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11.5px] text-[#71717a]">
            {filtered.length} files · {formatBytes(totalBytes)}
          </span>
          <div className="flex items-center rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`rounded p-1.5 cursor-pointer ${
                viewMode === "grid" ? "bg-[rgba(255,255,255,0.11)] text-white" : "text-[#71717a]"
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={`rounded p-1.5 cursor-pointer ${
                viewMode === "list" ? "bg-[rgba(255,255,255,0.11)] text-white" : "text-[#71717a]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Media Grid / Table + Inspector */}
      <div className={`grid gap-6 ${selectedAsset ? "xl:grid-cols-[1fr_360px]" : ""}`}>
        <div>
          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-6 py-14 text-center">
              <HardDrive className="mx-auto h-6 w-6 text-[#71717a]" />
              <p className="mt-3 text-[14px] font-medium text-white">No media assets</p>
              <p className="mt-1 text-[12.5px] text-[#71717a]">
                Upload files above or clear your active folder/type filters.
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map(asset => {
                const active = selectedAsset?.id === asset.id;
                return (
                  <article
                    key={asset.id}
                    onClick={() => openInspector(asset)}
                    className={`group cursor-pointer overflow-hidden rounded-lg border bg-[rgba(18,18,24,0.58)] transition-colors ${
                      active ? "border-[#ff3746]/50" : "border-white/[0.09] hover:border-white/[0.13]"
                    }`}
                  >
                    <div
                      className={`relative flex aspect-video items-center justify-center overflow-hidden border-b border-white/[0.09] ${
                        asset.media_type === "image" ? "checkerboard" : "bg-[var(--well)]"
                      }`}
                    >
                      {asset.media_type === "image" && asset.signedUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.signedUrl}
                          alt={asset.original_filename}
                          className="h-full w-full object-contain p-2.5"
                        />
                      ) : asset.media_type === "video" && asset.signedUrl ? (
                        <video
                          src={asset.signedUrl}
                          muted
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : asset.media_type === "audio" ? (
                        <AudioLines className="h-6 w-6 text-[#71717a]" />
                      ) : (
                        <Film className="h-6 w-6 text-[#71717a]" />
                      )}
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] text-[#a1a1aa]">
                        <Folder className="h-2.5 w-2.5" /> {asset.folder}
                      </span>
                      <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-[#a1a1aa]">
                        {formatBytes(asset.size_bytes)}
                      </span>
                    </div>
                    <div className="p-3">
                      <div
                        className="truncate text-[13px] font-medium text-[#f5f5f7]"
                        title={asset.original_filename}
                      >
                        {asset.original_filename}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#71717a]">
                        <span className="truncate">{asset.projectName}</span>
                        <span>{formatRelativeDate(asset.created_at)}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-white/[0.09] bg-[rgba(18,18,24,0.58)]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/[0.09] text-[11.5px] text-[#71717a]">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-3 py-3 font-medium">Folder</th>
                    <th className="px-3 py-3 font-medium">Project</th>
                    <th className="px-3 py-3 font-medium">Size</th>
                    <th className="px-4 py-3 text-right font-medium">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08] text-[13px]">
                  {filtered.map(asset => (
                    <tr
                      key={asset.id}
                      onClick={() => openInspector(asset)}
                      className={`cursor-pointer ${
                        selectedAsset?.id === asset.id ? "bg-[rgba(255,255,255,0.07)]" : "hover:bg-[rgba(255,255,255,0.07)]"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {asset.media_type === "video" ? (
                            <Film className="h-4 w-4 shrink-0 text-[#a1a1aa]" />
                          ) : asset.media_type === "audio" ? (
                            <AudioLines className="h-4 w-4 shrink-0 text-[#a1a1aa]" />
                          ) : (
                            <ImageIcon className="h-4 w-4 shrink-0 text-[#a1a1aa]" />
                          )}
                          <span className="max-w-[260px] truncate font-medium text-[#f5f5f7]">
                            {asset.original_filename}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[12px] text-[#a1a1aa]">{asset.folder}</td>
                      <td className="px-3 py-3 text-[#a1a1aa]">{asset.projectName}</td>
                      <td className="px-3 py-3 font-mono text-[11.5px] text-[#a1a1aa]">
                        {formatBytes(asset.size_bytes)}
                      </td>
                      <td className="px-4 py-3 text-right text-[12px] text-[#71717a]">
                        {formatRelativeDate(asset.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Media Inspector */}
        {selectedAsset && (
          <aside className="h-fit rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)]">
            <div className="flex items-center justify-between border-b border-white/[0.09] px-4 py-3">
              <span className="text-[12.5px] font-medium text-[#f5f5f7]">Inspector</span>
              <button
                type="button"
                onClick={() => setSelectedAsset(null)}
                className="rounded p-1 text-[#71717a] hover:bg-[rgba(255,255,255,0.07)] hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-4">
              <div
                className={`overflow-hidden rounded-lg border border-white/[0.09] ${
                  selectedAsset.media_type === "image" ? "checkerboard" : "bg-black"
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
                    <AudioLines className="mx-auto h-7 w-7 text-[#a1a1aa]" />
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
                  <div className="p-8 text-center text-[12.5px] text-[#71717a]">
                    Preview unavailable
                  </div>
                )}
              </div>

              <div>
                {renaming ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      value={editingName}
                      onChange={e => setEditingName(e.target.value)}
                      className="h-8 flex-1 rounded-md border border-[var(--hairline-strong)] bg-[var(--canvas)] px-2.5 text-[12.5px] text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleRename(selectedAsset)}
                      className="flex h-8 w-8 items-center justify-center rounded-md bg-[#d11a2a] text-white hover:bg-[#d11a2a] cursor-pointer"
                      aria-label="Save name"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <p className="break-all text-[13.5px] font-medium text-white">
                      {selectedAsset.original_filename}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRenaming(true)}
                      className="rounded p-1 text-[#71717a] hover:bg-[rgba(255,255,255,0.07)] hover:text-white cursor-pointer"
                      title="Rename"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <label className="block space-y-1">
                <span className="text-[11.5px] text-[#71717a]">Folder / Collection</span>
                <select
                  value={selectedAsset.folder}
                  onChange={e => void handleFolderChange(selectedAsset, e.target.value)}
                  className="h-8 w-full rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 text-[12px] text-white"
                >
                  {allFolders.map(f => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>

              <dl className="grid grid-cols-2 gap-3 border-t border-white/[0.09] pt-3.5 text-[12px]">
                <div>
                  <dt className="text-[#71717a]">Project</dt>
                  <dd className="mt-0.5 text-[#f5f5f7]">{selectedAsset.projectName}</dd>
                </div>
                <div>
                  <dt className="text-[#71717a]">Format</dt>
                  <dd className="mt-0.5 font-mono text-[11.5px] text-[#f5f5f7]">
                    {selectedAsset.mime_type || selectedAsset.media_type}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#71717a]">Size</dt>
                  <dd className="mt-0.5 font-mono text-[11.5px] text-[#f5f5f7]">
                    {formatBytes(selectedAsset.size_bytes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#71717a]">Uploaded</dt>
                  <dd className="mt-0.5 text-[#f5f5f7]">
                    {formatRelativeDate(selectedAsset.created_at)}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 border-t border-white/[0.09] pt-3.5">
                <Link
                  href={`/editor/${selectedAsset.project_id}`}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-[#d11a2a] text-[12.5px] font-medium text-white hover:bg-[#d11a2a]"
                >
                  Open in Video Editor
                </Link>

                <button
                  type="button"
                  disabled={replacing}
                  onClick={() => replaceInputRef.current?.click()}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[12px] text-[#f5f5f7] hover:border-white/[0.13] hover:text-white disabled:opacity-45 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {replacing ? "Replacing…" : "Replace media file"}
                </button>
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept={[...ACCEPTED_MIME_TYPES].join(",")}
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f && selectedAsset) void handleReplaceFile(selectedAsset, f);
                  }}
                />

                <div className="grid grid-cols-2 gap-2">
                  {selectedAsset.signedUrl && (
                    <a
                      href={selectedAsset.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-8 items-center justify-center gap-1.5 rounded-md border border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[12px] text-[#f5f5f7] hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open file
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={deletingId === selectedAsset.id}
                    onClick={() => void handleDelete(selectedAsset)}
                    className="flex h-8 items-center justify-center gap-1.5 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] text-[12px] text-[#ff453a] hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-50 cursor-pointer"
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
