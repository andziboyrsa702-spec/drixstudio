"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Copy,
  Download,
  Edit3,
  Film,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Mic2,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  Search,
  Trash2,
  Upload
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatBytes } from "@/lib/timecode";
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

const MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024;
const RESUMABLE_THRESHOLD_BYTES = 18 * 1024 * 1024;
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

const DEFAULT_FOLDERS = ["General", "Extracted Audio"];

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

function formatShortMonthDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatFullDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fileBadgeLabel(asset: LibraryAsset): string {
  const dot = asset.original_filename.lastIndexOf(".");
  if (dot > -1 && dot < asset.original_filename.length - 1) {
    return asset.original_filename.slice(dot + 1).toUpperCase().slice(0, 5);
  }
  return asset.media_type.toUpperCase();
}

function fileTypeLabel(asset: LibraryAsset): string {
  const ext = fileBadgeLabel(asset);
  if (asset.media_type === "video") return `${ext} video`;
  if (asset.media_type === "audio") return `${ext} audio`;
  if (asset.media_type === "image") return `${ext} image`;
  return asset.mime_type || "File";
}

function buildSeededWaveformPath(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const parts: string[] = [];
  for (let x = 4; x < 298; x += 4) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const norm = ((h >>> 0) % 1000) / 1000;
    const amp = 4 + norm * 28;
    const y1 = (40 - amp).toFixed(1);
    const y2 = (40 + amp).toFixed(1);
    parts.push(`M${x} ${y1}V${y2}`);
  }
  return parts.join("");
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

export function MediaUploadHeaderButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("drix:media-upload"))}
      className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-gradient-to-b from-[#ff3b5c] to-[#c30e2c] px-3 text-[12px] font-bold text-white shadow-[0_6px_20px_rgba(224,24,60,0.4)] transition hover:brightness-110 cursor-pointer"
    >
      <Upload className="h-3.5 w-3.5" />
      Upload
    </button>
  );
}

export function MediaLibraryClient({
  projects,
  initialAssets,
  initialProjectId,
  userId
}: {
  projects: ProjectOption[];
  initialAssets: LibraryAsset[];
  initialProjectId?: string;
  userId: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const moveSelectRef = useRef<HTMLSelectElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [assets, setAssets] = useState<LibraryAsset[]>(initialAssets);
  const [customFolders, setCustomFolders] = useState<string[]>([]);
  const [targetProjectId, setTargetProjectId] = useState(initialProjectId??projects[0]?.id??"");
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
  const [projectFilter, setProjectFilter] = useState<string>(initialProjectId??"all");
  const [folderFilter, setFolderFilter] = useState<string>("all");
  const [selectedAsset, setSelectedAsset] = useState<LibraryAsset | null>((initialProjectId ? initialAssets.find(a=>a.project_id===initialProjectId) : initialAssets[0]) ?? null);
  const [checkedIds, setCheckedIds] = useState<string[]>(initialAssets[0] ? [initialAssets[0].id] : []);
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [editingName, setEditingName] = useState(initialAssets[0]?.original_filename ?? "");
  const [renaming, setRenaming] = useState(false);
  const [copiedName, setCopiedName] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [showLimit, setShowLimit] = useState(9);

  useEffect(() => {
    const onUpload = () => inputRef.current?.click();
    window.addEventListener("drix:media-upload", onUpload);
    return () => window.removeEventListener("drix:media-upload", onUpload);
  }, []);

  const allFolders = useMemo(() => {
    const set = new Set<string>([...DEFAULT_FOLDERS, ...customFolders]);
    for (const a of assets) if (a.folder) set.add(a.folder);
    return Array.from(set);
  }, [assets, customFolders]);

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

  const visibleGridItems = filtered.slice(0, showLimit);
  const remainingCount = Math.max(0, filtered.length - visibleGridItems.length);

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
        setSelectedAsset(nextAsset);
        setCheckedIds([nextAsset.id]);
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
    setBannerMessage(`Moved "${asset.original_filename}" to ${nextFolder}.`);
  }

  async function handleBulkMove(nextFolder: string) {
    if (!checkedIds.length) return;
    setBulkMoveOpen(false);
    const supabase = createClient();
    const { error } = await supabase
      .from("media_assets")
      .update({ metadata: { folder: nextFolder } })
      .in("id", checkedIds);
    if (error) {
      setBannerError(`Move failed: ${error.message}`);
      return;
    }
    const idSet = new Set(checkedIds);
    setAssets(prev => prev.map(a => (idSet.has(a.id) ? { ...a, folder: nextFolder } : a)));
    setSelectedAsset(prev => (prev && idSet.has(prev.id) ? { ...prev, folder: nextFolder } : prev));
    setBannerMessage(`Moved ${checkedIds.length} item${checkedIds.length === 1 ? "" : "s"} to "${nextFolder}".`);
  }

  function handleBulkDownload() {
    const targets = assets.filter(a => checkedIds.includes(a.id) && a.signedUrl);
    for (const item of targets) {
      if (!item.signedUrl) continue;
      const a = document.createElement("a");
      a.href = item.signedUrl;
      a.download = item.original_filename;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.click();
    }
  }

  async function handleBulkDelete() {
    const targets = assets.filter(a => checkedIds.includes(a.id));
    if (!targets.length) return;
    if (!confirm(`Permanently delete ${targets.length} selected file${targets.length === 1 ? "" : "s"}?`)) return;
    const supabase = createClient();
    const ids = targets.map(t => t.id);
    const { error } = await supabase.from("media_assets").delete().in("id", ids);
    if (error) {
      setBannerError(`Delete failed: ${error.message}`);
      return;
    }
    await supabase.storage.from("project-media").remove(targets.map(t => t.object_path));
    const idSet = new Set(ids);
    const remaining = assets.filter(a => !idSet.has(a.id));
    setAssets(remaining);
    setCheckedIds([]);
    if (selectedAsset && idSet.has(selectedAsset.id)) {
      setSelectedAsset(remaining[0] ?? null);
    }
    setBannerMessage(`Deleted ${targets.length} file${targets.length === 1 ? "" : "s"}.`);
    router.refresh();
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
    const remaining = assets.filter(item => item.id !== asset.id);
    setAssets(remaining);
    setCheckedIds(prev => prev.filter(id => id !== asset.id));
    if (selectedAsset?.id === asset.id) setSelectedAsset(remaining[0] ?? null);
    setDeletingId(null);
    setBannerMessage(`Deleted "${asset.original_filename}".`);
    router.refresh();
  }

  function handleCreateFolder() {
    const raw = window.prompt("New folder name:");
    const name = raw?.trim();
    if (!name) return;
    if (!allFolders.includes(name)) {
      setCustomFolders(prev => [...prev, name]);
    }
    setTargetFolder(name);
    setFolderFilter(name);
    setBannerMessage(`Created folder "${name}". Upload or move files into it anytime.`);
  }

  function openInspector(asset: LibraryAsset) {
    setSelectedAsset(asset);
    setEditingName(asset.original_filename);
    setRenaming(false);
    setPreviewPlaying(false);
    setCheckedIds([asset.id]);
  }

  function toggleChecked(id: string) {
    setCheckedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  }

  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* Left Main Content Column */}
      <div className="min-w-0 space-y-4">
        {/* Compact Horizontal Upload Strip */}
        <section
          aria-label="Upload media"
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
          className={`flex flex-wrap items-center gap-3.5 rounded-[16px] border-[1.5px] border-dashed px-[18px] py-[14px] transition ${
            dragging ? "border-[#ff4d63] bg-[#3a1620]/60" : "border-[#7a3c4a]"
          }`}
          style={{ background: dragging ? undefined : "linear-gradient(100deg, rgba(58,22,32,0.4), rgba(21,16,18,0))" }}
        >
          <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] bg-[#3a1a22] text-[#ff7a8c]">
            <Upload className="h-5 w-5" />
          </span>

          <div className="min-w-[200px] flex-1">
            <b className="block text-[14px] font-semibold text-white">
              Drag and drop footage, audio or transparent logos
            </b>
            <span className="text-[12px] text-[#aea1a5]">
              MP4, MOV, MKV, WebM, WAV, MP3, AAC, FLAC, PNG, SVG · resumable uploads up to 2 GB
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 text-[12px] text-[#aea1a5]">
              <span>Project</span>
              <select
                value={targetProjectId}
                onChange={e => setTargetProjectId(e.target.value)}
                disabled={!projects.length || uploading}
                className="h-7 rounded-full border-0 bg-white/[0.06] px-2.5 text-[12px] text-white focus:outline-none cursor-pointer"
              >
                {projects.length ? (
                  projects.map(p => (
                    <option key={p.id} value={p.id} className="text-black">
                      {p.name}
                    </option>
                  ))
                ) : (
                  <option value="" className="text-black">No projects</option>
                )}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[12px] text-[#aea1a5]">
              <span>Folder</span>
              <select
                value={targetFolder}
                onChange={e => setTargetFolder(e.target.value)}
                disabled={uploading}
                className="h-7 rounded-full border-0 bg-white/[0.06] px-2.5 text-[12px] text-white focus:outline-none cursor-pointer"
              >
                {allFolders.map(f => (
                  <option key={f} value={f} className="text-black">
                    {f}
                  </option>
                ))}
              </select>
            </label>

            {projects.length ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex h-8 items-center rounded-[9px] bg-gradient-to-b from-[#ff3b5c] to-[#c30e2c] px-3.5 text-[12px] font-bold text-white shadow-[0_6px_20px_rgba(224,24,60,0.4)] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {uploading ? "Uploading…" : "Browse files"}
              </button>
            ) : (
              <Link
                href="/projects?new=1"
                className="inline-flex h-8 items-center rounded-[9px] bg-gradient-to-b from-[#ff3b5c] to-[#c30e2c] px-3.5 text-[12px] font-bold text-white"
              >
                Create project
              </Link>
            )}

            {uploading && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex h-8 items-center rounded-[9px] border border-white/[0.12] bg-white/[0.05] px-3 text-[12px] text-[#ff4d63] cursor-pointer"
              >
                Cancel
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
        </section>

        {/* Active Upload Queue & Status Banners */}
        {uploadQueue.length > 0 && (
          <div className="divide-y divide-white/[0.08] rounded-[12px] border border-white/[0.09] bg-[#1a1316]">
            {uploadQueue.map(item => (
              <div key={item.id} className="space-y-1.5 px-3.5 py-2.5 text-[12px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-[#f6f2f3]">
                    {item.name}
                    {item.mode === "resumable" && (
                      <span className="ml-1.5 font-mono text-[10px] text-[#aea1a5]">TUS</span>
                    )}
                  </span>
                  <div className="flex shrink-0 items-center gap-3 font-mono text-[11px]">
                    <span className="text-[#aea1a5]">{formatBytes(item.size)}</span>
                    <span
                      className={
                        item.status === "done"
                          ? "text-[#6ee7a0]"
                          : item.status === "error"
                            ? "text-[#ff4d63]"
                            : "text-[#aea1a5]"
                      }
                    >
                      {item.status === "uploading" ? `${item.progress}%` : item.status}
                    </span>
                  </div>
                </div>
                {item.status === "uploading" && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full bg-[#ff3b5c] transition-all"
                      style={{ width: `${Math.max(4, item.progress)}%` }}
                    />
                  </div>
                )}
                {item.error && <p className="text-[11px] text-[#ff4d63]">{item.error}</p>}
              </div>
            ))}
          </div>
        )}

        {bannerError && (
          <div role="alert" className="rounded-[10px] border border-[#ff4d63]/35 bg-[#1a1316] px-3.5 py-2 text-[12px] text-[#ff6b7d]">
            {bannerError}
          </div>
        )}
        {bannerMessage && (
          <div role="status" className="rounded-[10px] border border-[#6ee7a0]/35 bg-[rgba(48,209,88,0.12)] px-3.5 py-2 text-[12px] text-[#6ee7a0]">
            {bannerMessage}
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-9 w-[200px] items-center gap-2 rounded-[11px] bg-[#0b0809] px-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.11)] focus-within:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#aea1a5]" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search media"
              aria-label="Search media"
              className="w-full border-0 bg-transparent text-[12px] text-white placeholder:text-[#aea1a5]/70 focus:outline-none"
            />
          </label>

          <div className="inline-flex items-center gap-[2px] rounded-[11px] bg-white/[0.04] p-[3px] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.11)]">
            {(["all", "video", "audio", "image"] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`h-7 rounded-[8px] px-3 text-[12px] capitalize cursor-pointer ${
                  typeFilter === t
                    ? "bg-white/[0.10] font-medium text-white shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.18)]"
                    : "text-[#aea1a5] hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <select
            value={projectFilter}
            onChange={e => setProjectFilter(e.target.value)}
            aria-label="Project filter"
            className="h-9 rounded-full border-0 bg-white/[0.06] px-3 text-[12px] text-[#f6f2f3] focus:outline-none cursor-pointer"
          >
            <option value="all" className="text-black">All projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id} className="text-black">{p.name}</option>
            ))}
          </select>

          <select
            value={folderFilter}
            onChange={e => setFolderFilter(e.target.value)}
            aria-label="Folder filter"
            className="h-9 rounded-full border-0 bg-white/[0.06] px-3 text-[12px] text-[#f6f2f3] focus:outline-none cursor-pointer"
          >
            <option value="all" className="text-black">All folders</option>
            {allFolders.map(f => (
              <option key={f} value={f} className="text-black">{f}</option>
            ))}
          </select>

          <div className="ml-auto inline-flex items-center gap-[2px] rounded-[11px] bg-white/[0.04] p-[3px] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.11)]">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid view"
              aria-label="Grid view"
              className={`flex h-7 w-[30px] items-center justify-center rounded-[8px] cursor-pointer ${
                viewMode === "grid" ? "bg-white/[0.12] text-white" : "text-[#aea1a5] hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="List view"
              aria-label="List view"
              className={`flex h-7 w-[30px] items-center justify-center rounded-[8px] cursor-pointer ${
                viewMode === "list" ? "bg-white/[0.12] text-white" : "text-[#aea1a5] hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Folders & Bulk Selection Row */}
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-[12px] font-semibold text-white">Folders</b>
          {allFolders.slice(0, 5).map(folder => {
            const active = folderFilter === folder;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => setFolderFilter(active ? "all" : folder)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[12px] font-medium transition cursor-pointer ${
                  active
                    ? "bg-white/[0.14] text-white shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.28)]"
                    : "bg-white/[0.06] text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10]"
                }`}
              >
                <Folder className="h-3.5 w-3.5 text-[#aea1a5]" />
                {folder}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleCreateFolder}
            className="inline-flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-[12px] font-medium text-[#aea1a5] hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New folder
          </button>

          {checkedIds.length > 0 && (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className="text-[12px] text-[#aea1a5] tabular-nums">{checkedIds.length} selected</span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setBulkMoveOpen(v => !v)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-white/[0.06] px-3 text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10] cursor-pointer"
                >
                  <Folder className="h-3.5 w-3.5" /> Move
                </button>
                {bulkMoveOpen && (
                  <div className="absolute right-0 top-9 z-30 min-w-[160px] rounded-[10px] border border-white/[0.14] bg-[#1a1316] p-1 shadow-xl">
                    {allFolders.map(folder => (
                      <button
                        key={folder}
                        type="button"
                        onClick={() => void handleBulkMove(folder)}
                        className="flex w-full items-center gap-2 rounded-[7px] px-2.5 py-1.5 text-left text-[12px] text-[#f6f2f3] hover:bg-[#ff3b5c]/80 hover:text-white cursor-pointer"
                      >
                        <Folder className="h-3.5 w-3.5 opacity-75" /> {folder}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleBulkDownload}
                className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-white/[0.06] px-3 text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </button>
              <button
                type="button"
                onClick={() => void handleBulkDelete()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-white/[0.06] px-3 text-[12px] font-medium text-[#ff6b7d] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-[#d11a2a]/25 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          )}
        </div>

        {/* Media 3-Column Card Grid or List View */}
        {filtered.length === 0 ? (
          <div className="rounded-[18px] border-[1.5px] border-dashed border-[#6a3a45] px-6 py-14 text-center" style={{ background: "radial-gradient(circle, rgba(58,22,32,0.33), transparent 70%)" }}>
            <HardDrive className="mx-auto h-7 w-7 text-[#aea1a5]" />
            <p className="mt-3 text-[14px] font-semibold text-white">No media assets</p>
            <p className="mt-1 text-[12px] text-[#aea1a5]">
              Upload files above or clear your active folder and type filters.
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2 lg:grid-cols-3">
            {visibleGridItems.map(asset => {
              const isSelected = selectedAsset?.id === asset.id;
              const isChecked = checkedIds.includes(asset.id);
              return (
                <article
                  key={asset.id}
                  tabIndex={0}
                  onClick={() => openInspector(asset)}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openInspector(asset);
                    }
                  }}
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-[18px] border bg-[#1a1316] transition ${
                    isSelected
                      ? "border-[#ff3b5c] shadow-[0_0_0_2px_rgba(255,59,92,0.4),0_18px_44px_rgba(0,0,0,0.53)]"
                      : "border-white/[0.06] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18),0_18px_44px_rgba(0,0,0,0.53)] hover:border-white/[0.18]"
                  }`}
                >
                  <div className="relative h-[148px] overflow-hidden bg-[#0a0809]">
                    {asset.media_type === "image" && asset.signedUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={asset.signedUrl}
                        alt={asset.original_filename}
                        className="h-full w-full object-cover"
                      />
                    ) : asset.media_type === "video" && asset.signedUrl ? (
                      <video
                        src={asset.signedUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : asset.media_type === "audio" ? (
                      <div
                        className="flex h-full items-center px-4"
                        style={{ background: "radial-gradient(circle, #10332f, #0a0809 75%)" }}
                      >
                        <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-label="Audio waveform" role="img" className="h-[70px] w-full">
                          <path d={buildSeededWaveformPath(asset.id)} stroke="#4fe0cc" strokeWidth="2" />
                        </svg>
                      </div>
                    ) : (
                      <div
                        className="flex h-full flex-col items-center justify-center gap-2"
                        style={{ background: "radial-gradient(circle, #3a2414, #0a0809 75%)" }}
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30">
                          <Play className="ml-0.5 h-4 w-4 text-white" />
                        </span>
                        <span className="text-[10px] text-[#aea1a5]">Thumbnail preview</span>
                      </div>
                    )}

                    <span className="absolute left-2.5 top-2.5 rounded-[7px] bg-black/65 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                      {asset.folder}
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 rounded-[7px] bg-black/65 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                      {formatBytes(asset.size_bytes)}
                    </span>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      aria-label={`Select ${asset.original_filename}`}
                      onClick={e => e.stopPropagation()}
                      onChange={() => toggleChecked(asset.id)}
                      className="absolute right-2.5 top-2.5 h-[17px] w-[17px] cursor-pointer accent-[#ff3b5c]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 px-3.5 py-3">
                    <b className="truncate text-[13px] font-semibold text-white" title={asset.original_filename}>
                      {asset.original_filename}
                    </b>
                    <div className="flex items-center gap-2 text-[11.5px] text-[#aea1a5]">
                      <span className="rounded-[7px] bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                        {asset.media_type === "audio" ? "AUDIO" : fileBadgeLabel(asset)}
                      </span>
                      <span className="truncate">{asset.projectName}</span>
                      <span className="ml-auto shrink-0">{formatShortMonthDay(asset.created_at)}</span>
                    </div>
                  </div>
                </article>
              );
            })}

            {remainingCount > 0 && (
              <button
                type="button"
                onClick={() => setShowLimit(n => n + 12)}
                className="flex min-h-[214px] flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-[#6a3a45] p-6 text-center transition hover:border-[#ff4d63]/70 cursor-pointer"
                style={{
                  gridColumn: remainingCount > 0 && visibleGridItems.length % 3 === 1 ? "span 2 / span 2" : undefined,
                  background: "radial-gradient(circle, rgba(58,22,32,0.34), transparent 70%)"
                }}
              >
                <FolderPlus className="h-7 w-7 text-white" />
                <b className="text-[14px] font-semibold text-white">{remainingCount} more file{remainingCount === 1 ? "" : "s"}</b>
                <span className="text-[12px] text-[#aea1a5]">Click to load the rest of your library</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[16px] border border-white/[0.08] bg-[#1a1316]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#aea1a5]">
                  <th className="w-9 px-3 py-3" />
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3">Folder</th>
                  <th className="px-3 py-3">Project</th>
                  <th className="px-3 py-3">Size</th>
                  <th className="px-4 py-3 text-right">Added</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-[12.5px]">
                {filtered.map(asset => {
                  const isSelected = selectedAsset?.id === asset.id;
                  return (
                    <tr
                      key={asset.id}
                      onClick={() => openInspector(asset)}
                      className={`cursor-pointer ${isSelected ? "bg-[#3a1a22]/55" : "hover:bg-white/[0.04]"}`}
                    >
                      <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checkedIds.includes(asset.id)}
                          aria-label={`Select ${asset.original_filename}`}
                          onChange={() => toggleChecked(asset.id)}
                          className="h-4 w-4 cursor-pointer accent-[#ff3b5c]"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          {asset.media_type === "video" ? (
                            <Film className="h-4 w-4 shrink-0 text-[#aea1a5]" />
                          ) : asset.media_type === "audio" ? (
                            <AudioLines className="h-4 w-4 shrink-0 text-[#4fe0cc]" />
                          ) : (
                            <ImageIcon className="h-4 w-4 shrink-0 text-[#aea1a5]" />
                          )}
                          <span className="max-w-[260px] truncate font-medium text-white">
                            {asset.original_filename}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#aea1a5]">{asset.folder}</td>
                      <td className="px-3 py-3 text-[#aea1a5]">{asset.projectName}</td>
                      <td className="px-3 py-3 font-mono text-[11.5px] text-[#aea1a5]">
                        {formatBytes(asset.size_bytes)}
                      </td>
                      <td className="px-4 py-3 text-right text-[11.5px] text-[#aea1a5]">
                        {formatShortMonthDay(asset.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Right Sticky File Details Inspector */}
      <aside
        aria-label="File details"
        className="flex h-fit flex-col gap-3 rounded-[18px] border border-white/[0.06] bg-[#150e11]/90 p-[18px] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12),0_18px_44px_rgba(0,0,0,0.45)] xl:sticky xl:top-4"
      >
        <div className="flex items-center justify-between">
          <b className="text-[13px] font-semibold text-white">File details</b>
          {selectedAsset && (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(selectedAsset.original_filename);
                setCopiedName(true);
                setTimeout(() => setCopiedName(false), 1500);
              }}
              aria-label="Copy file name"
              title="Copy file name"
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[#aea1a5] hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              {copiedName ? <Check className="h-3.5 w-3.5 text-[#6ee7a0]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {selectedAsset ? (
          <>
            <div className="relative overflow-hidden rounded-[14px] bg-[#0a0809]">
              {selectedAsset.media_type === "video" && selectedAsset.signedUrl ? (
                previewPlaying ? (
                  <video
                    key={selectedAsset.id}
                    src={selectedAsset.signedUrl}
                    controls
                    autoPlay
                    className="h-[156px] w-full bg-black object-cover"
                  />
                ) : (
                  <>
                    <video
                      key={selectedAsset.id}
                      src={selectedAsset.signedUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-[156px] w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPreviewPlaying(true)}
                      aria-label="Preview video"
                      className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/55 text-white hover:bg-black/75 cursor-pointer"
                    >
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </button>
                  </>
                )
              ) : selectedAsset.media_type === "audio" && selectedAsset.signedUrl ? (
                <div className="p-3.5" style={{ background: "radial-gradient(circle, #10332f, #0a0809 75%)" }}>
                  <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true" className="h-[64px] w-full">
                    <path d={buildSeededWaveformPath(selectedAsset.id)} stroke="#4fe0cc" strokeWidth="2" />
                  </svg>
                  <audio key={selectedAsset.id} src={selectedAsset.signedUrl} controls className="mt-2 w-full" />
                </div>
              ) : selectedAsset.media_type === "image" && selectedAsset.signedUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedAsset.signedUrl}
                  alt={selectedAsset.original_filename}
                  className="max-h-[168px] w-full object-cover"
                />
              ) : (
                <div className="flex h-[148px] items-center justify-center text-[12px] text-[#aea1a5]">
                  Preview unavailable
                </div>
              )}
            </div>

            {renaming ? (
              <div className="flex items-center gap-1.5">
                <input
                  value={editingName}
                  onChange={e => setEditingName(e.target.value)}
                  className="h-8 flex-1 rounded-[8px] border border-white/[0.18] bg-[#0b0809] px-2.5 text-[12px] text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleRename(selectedAsset)}
                  aria-label="Save name"
                  className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#d11a2a] text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <b className="text-[14px] font-semibold leading-snug text-white [overflow-wrap:anywhere]">
                  {selectedAsset.original_filename}
                </b>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(selectedAsset.original_filename);
                    setRenaming(true);
                  }}
                  title="Rename"
                  aria-label="Rename file"
                  className="shrink-0 rounded p-1 text-[#aea1a5] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-col text-[12px]">
              <div className="flex items-center justify-between border-b border-white/[0.06] py-[7px]">
                <span className="text-[#aea1a5]">Type</span>
                <span className="text-[#f6f2f3]">{fileTypeLabel(selectedAsset)}</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/[0.06] py-[7px]">
                <span className="text-[#aea1a5]">Size</span>
                <span className="text-[#f6f2f3] tabular-nums">{formatBytes(selectedAsset.size_bytes)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] py-[7px]">
                <span className="text-[#aea1a5]">Project</span>
                <span className="truncate text-[#f6f2f3]">{selectedAsset.projectName}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] py-[7px]">
                <span className="text-[#aea1a5]">Folder</span>
                <select
                  ref={moveSelectRef}
                  aria-label="Move to folder"
                  value={selectedAsset.folder}
                  onChange={e => void handleFolderChange(selectedAsset, e.target.value)}
                  className="rounded-md border-0 bg-transparent text-right text-[12px] text-[#f6f2f3] focus:outline-none cursor-pointer"
                >
                  {allFolders.map(f => (
                    <option key={f} value={f} className="text-black">{f}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between border-b border-white/[0.06] py-[7px]">
                <span className="text-[#aea1a5]">Added</span>
                <span className="text-[#f6f2f3]">{formatFullDate(selectedAsset.created_at)}</span>
              </div>
            </div>

            <Link
              href={`/editor/${selectedAsset.project_id}`}
              className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-gradient-to-b from-[#ff3b5c] to-[#c30e2c] text-[12px] font-bold text-white shadow-[0_6px_20px_rgba(224,24,60,0.4)] hover:brightness-110"
            >
              <Film className="h-3.5 w-3.5" /> Open in Video Editor
            </Link>

            <div className="grid grid-cols-2 gap-1.5">
              <Link
                href={`/shorts?project=${selectedAsset.project_id}`}
                className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-white/[0.06] text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10]"
              >
                <Scissors className="h-3.5 w-3.5" /> Shorts
              </Link>
              <Link
                href={`/audio?project=${selectedAsset.project_id}`}
                className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-white/[0.06] text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10]"
              >
                <AudioLines className="h-3.5 w-3.5" /> Audio
              </Link>
              <Link
                href={`/podcast?project=${selectedAsset.project_id}`}
                className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-white/[0.06] text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10]"
              >
                <Mic2 className="h-3.5 w-3.5" /> Podcast
              </Link>
              {selectedAsset.signedUrl ? (
                <a
                  href={selectedAsset.signedUrl}
                  download={selectedAsset.original_filename}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-white/[0.06] text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10]"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              ) : (
                <button type="button" disabled className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-white/[0.04] text-[12px] text-[#aea1a5] opacity-40">
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              )}
              <button
                type="button"
                onClick={() => moveSelectRef.current?.showPicker?.() ?? moveSelectRef.current?.focus()}
                className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-white/[0.06] text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.10] cursor-pointer"
              >
                <Folder className="h-3.5 w-3.5" /> Move
              </button>
              <button
                type="button"
                disabled={deletingId === selectedAsset.id}
                onClick={() => void handleDelete(selectedAsset)}
                className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] bg-white/[0.06] text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-[#d11a2a]/25 hover:text-[#ff6b7d] disabled:opacity-45 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>

            <button
              type="button"
              disabled={replacing}
              onClick={() => replaceInputRef.current?.click()}
              className="flex h-8 items-center justify-center gap-1.5 rounded-[9px] border border-white/[0.10] bg-transparent text-[11.5px] font-medium text-[#aea1a5] hover:bg-white/[0.06] hover:text-white disabled:opacity-45 cursor-pointer"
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
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-[12px] text-[#aea1a5]">
            <HardDrive className="h-6 w-6 opacity-60" />
            <span>Select a file to inspect its details, preview playback, or send to a studio.</span>
          </div>
        )}
      </aside>
    </div>
  );
}
