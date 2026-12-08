"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  AudioLines,
  Bookmark,
  Captions,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Flag,
  Image as ImageIcon,
  Layers,
  Lock,
  Magnet,
  Maximize2,
  MoveLeft,
  MoveRight,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Trash2,
  Undo2,
  Unlock,
  UploadCloud,
  Video,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DrixWordmark } from "@/components/studio-shell";
import {
  buildVideoFilterCss,
  COLOR_PRESETS,
  DEFAULT_CLIP_AUDIO,
  DEFAULT_COLOR_GRADE,
  DEFAULT_TRANSFORM,
  type AspectRatio,
  type AudioTrackClip,
  type CaptionCue,
  type ClipAudioSettings,
  type ClipColorGrade,
  type ClipTransform,
  type OverlayLayer,
  type ProjectSpecs,
  type SavedTimelineItem,
  type TimelineMarker
} from "@/lib/types";
import {
  exportToSRT,
  exportToVTT,
  formatBytes,
  formatDuration,
  formatTimecode
} from "@/lib/timecode";

type EditorAsset = {
  id: string;
  name: string;
  type: "video" | "audio" | "image" | "other";
  mimeType: string | null;
  sizeBytes: number | null;
  url: string | null;
};

type TimelineClip = {
  id: string;
  assetId: string;
  name: string;
  url: string;
  trimStart: number;
  trimEnd: number;
  duration: number;
  speed: number;
  transitionIn: "none" | "cross-dissolve" | "dip-to-black";
  transform: ClipTransform;
  color: ClipColorGrade;
  audio: ClipAudioSettings;
};

type ExportJobState = {
  id: string;
  status: string;
  progress: number;
  downloadUrl?: string | null;
  errorMessage?: string | null;
};

type InspectorTab = "video" | "color" | "audio" | "overlay" | "captions" | "deliver";
type MediaTab = "video" | "audio" | "image";

const ASPECT_CLASS: Record<AspectRatio, string> = {
  "16:9": "aspect-video max-w-full",
  "9:16": "aspect-[9/16] h-full max-h-[380px]",
  "4:5": "aspect-[4/5] h-full max-h-[380px]",
  "1:1": "aspect-square h-full max-h-[380px]"
};

export function VideoEditor({
  projectId,
  projectName,
  projectSpecs,
  otherProjects,
  userId,
  initialAssets,
  initialTimeline
}: {
  projectId: string;
  projectName: string;
  projectSpecs: ProjectSpecs;
  otherProjects: { id: string; name: string }[];
  userId: string;
  initialAssets: EditorAsset[];
  initialTimeline: SavedTimelineItem[];
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const musicAudioRef = useRef<HTMLAudioElement>(null);
  const monitorBoxRef = useRef<HTMLDivElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const [assets, setAssets] = useState<EditorAsset[]>(initialAssets);
  const [clips, setClips] = useState<TimelineClip[]>([]);
  const [past, setPast] = useState<TimelineClip[][]>([]);
  const [future, setFuture] = useState<TimelineClip[][]>([]);
  const [selectedId, setSelectedId] = useState("");

  // Sequence-level layers
  const [overlays, setOverlays] = useState<OverlayLayer[]>([]);
  const [musicTracks, setMusicTracks] = useState<AudioTrackClip[]>([]);
  const [captions, setCaptions] = useState<CaptionCue[]>([]);
  const [markers, setMarkers] = useState<TimelineMarker[]>([]);
  const [captionStyle, setCaptionStyle] = useState({
    fontSize: 18,
    position: "bottom" as "bottom" | "center" | "top",
    background: true,
    uppercase: false,
    accentColor: "#E0A130"
  });

  // Workspace UI state
  const [mediaTab, setMediaTab] = useState<MediaTab>("video");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("video");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(projectSpecs.aspectRatio);
  const [safeGuides, setSafeGuides] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [trackState, setTrackState] = useState({
    v2Visible: true,
    v2Locked: false,
    v1Visible: true,
    v1Locked: false,
    a1Muted: false,
    a2Muted: false,
    ccVisible: true
  });

  // Playback state
  const [playing, setPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [clipTime, setClipTime] = useState(0);
  const [clipDuration, setClipDuration] = useState(0);
  const [masterMuted, setMasterMuted] = useState(false);

  // Save / Upload / Export status
  const [status, setStatus] = useState("Ready");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportJob, setExportJob] = useState<ExportJobState | null>(null);
  const [exportRes, setExportRes] = useState(projectSpecs.resolution);
  const [exportFps, setExportFps] = useState(projectSpecs.fps);

  const fps = projectSpecs.fps || 30;

  // Hydrate initial saved timeline & sequence metadata
  useEffect(() => {
    const assetMap = new Map(initialAssets.map(a => [a.id, a]));
    const restored: TimelineClip[] = initialTimeline.flatMap((item, index) => {
      const asset = assetMap.get(item.assetId);
      if (!asset?.url || asset.type !== "video") return [];
      return [
        {
          id: `${asset.id}-${index}`,
          assetId: asset.id,
          name: item.label || asset.name,
          url: asset.url,
          trimStart: Number.isFinite(item.trimStart) ? item.trimStart : 0,
          trimEnd: Number.isFinite(item.trimEnd) ? item.trimEnd : 0,
          duration: Math.max(item.trimEnd || 0, 0),
          speed: item.speed ?? 1,
          transitionIn: item.transitionIn ?? "none",
          transform: { ...DEFAULT_TRANSFORM, ...(item.transform ?? {}) },
          color: { ...DEFAULT_COLOR_GRADE, ...(item.color ?? {}) },
          audio: { ...DEFAULT_CLIP_AUDIO, ...(item.audio ?? {}) }
        }
      ];
    });
    setClips(restored);
    setSelectedId(restored[0]?.id ?? "");
    setPast([]);
    setFuture([]);

    const meta = initialTimeline[0]?.sequenceMeta;
    if (meta) {
      if (meta.aspectRatio) setAspectRatio(meta.aspectRatio);
      if (Array.isArray(meta.captions)) setCaptions(meta.captions);
      if (meta.captionStyle) setCaptionStyle(meta.captionStyle);
      if (Array.isArray(meta.markers)) setMarkers(meta.markers);
      if (Array.isArray(meta.overlays)) setOverlays(meta.overlays);
      if (Array.isArray(meta.musicTracks)) setMusicTracks(meta.musicTracks);
    }
  }, [initialTimeline, initialAssets]);

  const selected = useMemo(
    () => clips.find(c => c.id === selectedId) ?? null,
    [clips, selectedId]
  );

  // Compute cumulative sequence offsets for each clip
  const clipOffsets = useMemo(() => {
    let cursor = 0;
    return clips.map(clip => {
      const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
      const start = cursor;
      cursor += len;
      return { id: clip.id, start, end: cursor, length: len };
    });
  }, [clips]);

  const sequenceDuration = clipOffsets.length ? clipOffsets[clipOffsets.length - 1].end : 0;

  // Global playhead time across the full sequence
  const sequenceTime = useMemo(() => {
    if (!selected) return 0;
    const offset = clipOffsets.find(o => o.id === selected.id);
    if (!offset) return 0;
    const local = Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1));
    return Math.min(sequenceDuration, offset.start + local);
  }, [selected, clipOffsets, clipTime, sequenceDuration]);

  // Active caption cue at current sequenceTime
  const activeCaption = useMemo(() => {
    if (!trackState.ccVisible) return null;
    return captions.find(c => sequenceTime >= c.start && sequenceTime <= c.end) ?? null;
  }, [captions, sequenceTime, trackState.ccVisible]);

  // Load selected clip source into video element
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    const wasPlaying = playing;
    video.src = selected.url;
    video.load();

    const onMeta = () => {
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      setClipDuration(dur);
      setClips(prev =>
        prev.map(c =>
          c.id === selected.id
            ? {
                ...c,
                duration: dur,
                trimStart: Math.min(c.trimStart, dur),
                trimEnd: c.trimEnd > c.trimStart && c.trimEnd <= dur ? c.trimEnd : dur
              }
            : c
        )
      );
      const startAt = Math.min(selected.trimStart, dur || selected.trimStart);
      video.currentTime = startAt;
      video.playbackRate = playbackRate * (selected.speed || 1);
      setClipTime(startAt);
      if (wasPlaying) {
        void video.play().catch(() => setPlaying(false));
      }
    };

    video.addEventListener("loadedmetadata", onMeta);
    return () => video.removeEventListener("loadedmetadata", onMeta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selected?.url]);

  // Keep volume, mute and playbackRate synchronized
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    video.muted = masterMuted || trackState.a1Muted || selected.audio.muted;
    video.volume = Math.min(1, Math.max(0, selected.audio.volume));
    video.playbackRate = Math.min(4, Math.max(0.25, playbackRate * (selected.speed || 1)));
  }, [masterMuted, trackState.a1Muted, selected, playbackRate]);

  // Continuous sequence playback handler
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => {
      setClipTime(video.currentTime);
      if (selected && selected.trimEnd > selected.trimStart && video.currentTime >= selected.trimEnd) {
        const idx = clips.findIndex(c => c.id === selected.id);
        const nextClip = idx >= 0 && idx + 1 < clips.length ? clips[idx + 1] : null;
        if (nextClip && playing) {
          setSelectedId(nextClip.id);
        } else {
          video.pause();
          musicAudioRef.current?.pause();
          video.currentTime = selected.trimEnd;
          setPlaying(false);
        }
      }
    };

    const onEnded = () => {
      const idx = clips.findIndex(c => c.id === selected?.id);
      if (idx >= 0 && idx + 1 < clips.length && playing) {
        setSelectedId(clips[idx + 1].id);
      } else {
        musicAudioRef.current?.pause();
        setPlaying(false);
      }
    };

    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("ended", onEnded);
    return () => {
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("ended", onEnded);
    };
  }, [clips, selected, playing]);

  // Sync background music track play/pause
  const primaryMusic = musicTracks[0] ?? null;
  const primaryMusicAsset = primaryMusic
    ? assets.find(a => a.id === primaryMusic.assetId) ?? null
    : null;

  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio || !primaryMusic) return;
    audio.muted = masterMuted || trackState.a2Muted || primaryMusic.muted;
    audio.volume = Math.min(1, Math.max(0, primaryMusic.duckOnSpeech ? primaryMusic.volume * 0.35 : primaryMusic.volume));
  }, [masterMuted, trackState.a2Muted, primaryMusic]);

  const commit = useCallback(
    (next: TimelineClip[], nextSelected = selectedId, label = "Unsaved changes") => {
      setPast(prev => [...prev.slice(-49), clips]);
      setFuture([]);
      setClips(next);
      setSelectedId(nextSelected);
      setDirty(true);
      setStatus(label);
    },
    [clips, selectedId]
  );

  const undo = useCallback(() => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setFuture(f => [clips, ...f].slice(0, 50));
    setPast(p => p.slice(0, -1));
    setClips(prev);
    setSelectedId(prev.some(c => c.id === selectedId) ? selectedId : prev[0]?.id ?? "");
    setDirty(true);
    setStatus("Undo applied");
  }, [past, clips, selectedId]);

  const redo = useCallback(() => {
    if (!future.length) return;
    const next = future[0];
    setPast(p => [...p, clips].slice(-50));
    setFuture(f => f.slice(1));
    setClips(next);
    setSelectedId(next.some(c => c.id === selectedId) ? selectedId : next[0]?.id ?? "");
    setDirty(true);
    setStatus("Redo applied");
  }, [future, clips, selectedId]);

  function addVideoClip(asset: EditorAsset) {
    if (!asset.url || trackState.v1Locked) return;
    const clip: TimelineClip = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      name: asset.name,
      url: asset.url,
      trimStart: 0,
      trimEnd: 0,
      duration: 0,
      speed: 1,
      transitionIn: "none",
      transform: { ...DEFAULT_TRANSFORM },
      color: { ...DEFAULT_COLOR_GRADE },
      audio: { ...DEFAULT_CLIP_AUDIO }
    };
    commit([...clips, clip], clip.id, `Added "${asset.name}" to V1`);
  }

  function addMusicClip(asset: EditorAsset) {
    if (!asset.url) return;
    const next: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      name: asset.name,
      startTime: 0,
      duration: Math.max(15, sequenceDuration || 30),
      volume: 0.45,
      duckOnSpeech: true,
      muted: false
    };
    setMusicTracks(prev => [next, ...prev.slice(0, 2)]);
    setDirty(true);
    setStatus(`Added "${asset.name}" to A2 Music`);
  }

  function attachLogoOverlay(asset: EditorAsset) {
    if (!asset.url || trackState.v2Locked) return;
    const layer: OverlayLayer = {
      assetId: asset.id,
      name: asset.name,
      x: 82,
      y: 12,
      scale: 16,
      opacity: 90,
      startTime: 0,
      endTime: Math.max(sequenceDuration, 600)
    };
    setOverlays([layer]);
    setInspectorTab("overlay");
    setDirty(true);
    setStatus(`Attached logo overlay "${asset.name}" to V2`);
  }

  function updateSelectedClip(patch: Partial<TimelineClip>) {
    if (!selected || trackState.v1Locked) return;
    setClips(prev => prev.map(c => (c.id === selected.id ? { ...c, ...patch } : c)));
    setDirty(true);
  }

  function trimClip(field: "trimStart" | "trimEnd", value: number) {
    if (!selected || trackState.v1Locked) return;
    const clamped = Math.max(0, Math.min(clipDuration || Number.MAX_SAFE_INTEGER, value));
    const next = clips.map(c => {
      if (c.id !== selected.id) return c;
      if (field === "trimStart") {
        return { ...c, trimStart: Math.min(clamped, Math.max(0, c.trimEnd - 0.1)) };
      }
      return { ...c, trimEnd: Math.max(clamped, c.trimStart + 0.1) };
    });
    commit(next, selected.id, "Trim points updated");
  }

  function splitAtPlayhead() {
    if (!selected || trackState.v1Locked) return;
    const cut = videoRef.current?.currentTime ?? clipTime;
    if (cut <= selected.trimStart + 0.1 || cut >= selected.trimEnd - 0.1) {
      setStatus("Move playhead inside the selected clip before splitting (S).");
      return;
    }
    const idx = clips.findIndex(c => c.id === selected.id);
    const left: TimelineClip = { ...selected, id: crypto.randomUUID(), trimEnd: Number(cut.toFixed(2)) };
    const right: TimelineClip = { ...selected, id: crypto.randomUUID(), trimStart: Number(cut.toFixed(2)) };
    const next = [...clips];
    next.splice(idx, 1, left, right);
    commit(next, right.id, "Split clip at playhead");
  }

  function duplicateSelected() {
    if (!selected || trackState.v1Locked) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    const copy: TimelineClip = {
      ...selected,
      id: crypto.randomUUID(),
      name: `${selected.name} (copy)`
    };
    const next = [...clips];
    next.splice(idx + 1, 0, copy);
    commit(next, copy.id, "Duplicated clip");
  }

  function removeSelected() {
    if (!selected || trackState.v1Locked) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    const next = clips.filter(c => c.id !== selected.id);
    commit(next, next[Math.min(idx, next.length - 1)]?.id ?? "", "Removed clip from timeline");
  }

  function moveSelected(dir: -1 | 1) {
    if (!selected || trackState.v1Locked) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    const dest = idx + dir;
    if (dest < 0 || dest >= clips.length) return;
    const next = [...clips];
    [next[idx], next[dest]] = [next[dest], next[idx]];
    commit(next, selected.id, "Reordered clips");
  }

  function addMarkerAtPlayhead() {
    const marker: TimelineMarker = {
      id: crypto.randomUUID(),
      time: Number(sequenceTime.toFixed(2)),
      label: `M${markers.length + 1}`,
      color: "amber"
    };
    setMarkers(prev => [...prev, marker]);
    setDirty(true);
    setStatus(`Added marker ${marker.label} at ${formatTimecode(sequenceTime, fps)}`);
  }

  function addCaptionAtPlayhead() {
    const start = Number(sequenceTime.toFixed(2));
    const end = Number(Math.min(Math.max(sequenceDuration, start + 3), start + 3).toFixed(2));
    const cue: CaptionCue = {
      id: crypto.randomUUID(),
      start,
      end,
      speaker: "Host",
      text: "Enter caption dialogue here"
    };
    setCaptions(prev => [...prev, cue].sort((a, b) => a.start - b.start));
    setInspectorTab("captions");
    setDirty(true);
    setStatus("Added caption cue at playhead");
  }

  function seekToSequenceTime(targetSec: number) {
    if (!clips.length) return;
    const safeTarget = Math.max(0, Math.min(sequenceDuration, targetSec));
    const match =
      clipOffsets.find(o => safeTarget >= o.start && safeTarget <= o.end) ??
      clipOffsets[clipOffsets.length - 1];
    if (!match) return;
    const targetClip = clips.find(c => c.id === match.id);
    if (!targetClip) return;
    const localOffset = (safeTarget - match.start) * (targetClip.speed || 1);
    const localTime = Math.min(targetClip.trimEnd, targetClip.trimStart + localOffset);
    if (targetClip.id !== selectedId) {
      setSelectedId(targetClip.id);
    }
    if (videoRef.current && targetClip.id === selectedId) {
      videoRef.current.currentTime = localTime;
      setClipTime(localTime);
    }
    if (musicAudioRef.current && primaryMusic) {
      musicAudioRef.current.currentTime = safeTarget;
    }
  }

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    if (video.paused) {
      if (video.currentTime < selected.trimStart || video.currentTime >= selected.trimEnd) {
        video.currentTime = selected.trimStart;
      }
      void video
        .play()
        .then(() => {
          setPlaying(true);
          if (musicAudioRef.current && primaryMusicAsset?.url) {
            musicAudioRef.current.currentTime = sequenceTime;
            void musicAudioRef.current.play().catch(() => {});
          }
        })
        .catch(() => setStatus("Browser could not decode this media format."));
    } else {
      video.pause();
      musicAudioRef.current?.pause();
      setPlaying(false);
    }
  }, [selected, primaryMusicAsset?.url, sequenceTime]);

  function stepFrame(direction: -1 | 1) {
    const video = videoRef.current;
    if (!video || !selected) return;
    video.pause();
    musicAudioRef.current?.pause();
    setPlaying(false);
    const step = 1 / fps;
    const nextTime = Math.max(
      selected.trimStart,
      Math.min(selected.trimEnd || clipDuration, video.currentTime + direction * step)
    );
    video.currentTime = nextTime;
    setClipTime(nextTime);
  }

  async function saveTimeline(): Promise<boolean> {
    setSaving(true);
    setStatus("Saving sequence…");
    try {
      const db = createClient();
      const {
        data: { user }
      } = await db.auth.getUser();

      const serialized: SavedTimelineItem[] = clips.map((clip, idx) => ({
        assetId: clip.assetId,
        trimStart: Number(clip.trimStart.toFixed(3)),
        trimEnd: Number(Math.max(clip.trimEnd, clip.trimStart + 0.1).toFixed(3)),
        label: clip.name,
        speed: clip.speed,
        transitionIn: clip.transitionIn,
        transform: clip.transform,
        color: clip.color,
        audio: clip.audio,
        ...(idx === 0
          ? {
              sequenceMeta: {
                aspectRatio,
                fps: exportFps,
                resolution: exportRes,
                captions,
                captionStyle,
                markers,
                overlays,
                musicTracks
              }
            }
          : {})
      }));

      const { error } = await db.from("edit_sessions").upsert(
        {
          project_id: projectId,
          timeline: serialized,
          updated_by: user?.id
        },
        { onConflict: "project_id" }
      );
      if (error) throw error;
      setDirty(false);
      setStatus("Sequence saved to Supabase");
      return true;
    } catch (err) {
      setStatus(`Save failed: ${err instanceof Error ? err.message : "Unknown error"}`);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function queueExport() {
    if (!clips.length || exporting) return;
    const ok = await saveTimeline();
    if (!ok) return;
    setExporting(true);
    setInspectorTab("deliver");
    try {
      const response = await fetch("/api/render-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not queue export.");
      setExportJob({ id: result.job.id, status: result.job.status, progress: 0 });
      setStatus("MP4 export queued for FFmpeg render worker.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Export request failed.");
    } finally {
      setExporting(false);
    }
  }

  async function handleInlineUpload(file: File) {
    setUploadingInline(true);
    setStatus(`Uploading "${file.name}"…`);
    try {
      const supabase = createClient();
      const cleaned = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-120);
      const objectPath = `${projectId}/${crypto.randomUUID()}-${cleaned}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, file, { contentType: file.type, upsert: false });
      if (upErr) throw new Error(upErr.message);

      const mType = file.type.startsWith("video/")
        ? "video"
        : file.type.startsWith("audio/")
          ? "audio"
          : file.type.startsWith("image/")
            ? "image"
            : "other";

      const { data: row, error: dbErr } = await supabase
        .from("media_assets")
        .insert({
          project_id: projectId,
          uploaded_by: userId,
          bucket_id: "project-media",
          object_path: objectPath,
          original_filename: file.name,
          media_type: mType,
          mime_type: file.type,
          size_bytes: file.size
        })
        .select("id, original_filename, media_type, mime_type, size_bytes")
        .single();
      if (dbErr || !row) throw new Error(dbErr?.message || "Failed to save media record.");

      const { data: signed } = await supabase.storage
        .from("project-media")
        .createSignedUrl(objectPath, 3600);

      const added: EditorAsset = {
        id: row.id,
        name: row.original_filename,
        type: row.media_type as EditorAsset["type"],
        mimeType: row.mime_type,
        sizeBytes: row.size_bytes,
        url: signed?.signedUrl ?? null
      };
      setAssets(prev => [added, ...prev]);
      setMediaTab(mType === "other" ? "video" : mType);
      setStatus(`Imported "${file.name}" into Project Media Pool.`);
    } catch (err) {
      setStatus(`Import failed: ${err instanceof Error ? err.message : "Upload error"}`);
    } finally {
      setUploadingInline(false);
    }
  }

  // Fetch & poll latest export job
  useEffect(() => {
    let active = true;
    void fetch(`/api/render-jobs?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" })
      .then(async res => {
        const json = await res.json();
        if (active && res.ok && json.job) setExportJob(json.job);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [projectId]);

  const exportJobId = exportJob?.id;
  const exportJobStatus = exportJob?.status;

  useEffect(() => {
    if (!exportJobId || !exportJobStatus || !["queued", "running"].includes(exportJobStatus)) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/render-jobs?projectId=${encodeURIComponent(projectId)}`, {
          cache: "no-store"
        });
        const json = await res.json();
        if (active && res.ok && json.job) setExportJob(json.job);
      } catch {
        // ignore transient poll errors
      }
    };
    const interval = setInterval(() => void poll(), 2500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [exportJobId, exportJobStatus, projectId]);

  // Global NLE Keyboard Shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLElement && t.closest("input, textarea, select, [contenteditable='true']")) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveTimeline();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === "s" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        splitAtPlayhead();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        addMarkerAtPlayhead();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepFrame(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepFrame(1);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function downloadSubtitles(format: "srt" | "vtt") {
    const content = format === "srt" ? exportToSRT(captions) : exportToVTT(captions);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName.replace(/[^a-zA-Z0-9_-]+/g, "_")}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredAssets = assets.filter(a =>
    mediaTab === "video" ? a.type === "video" : mediaTab === "audio" ? a.type === "audio" : a.type === "image"
  );
  const activeOverlay = overlays[0] ?? null;
  const activeOverlayAsset = activeOverlay
    ? assets.find(a => a.id === activeOverlay.assetId) ?? null
    : null;

  const playheadPercent =
    sequenceDuration > 0 ? Math.min(100, Math.max(0, (sequenceTime / sequenceDuration) * 100)) : 0;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0a0b0d] text-[#eceef2]">
      {/* Hidden music audio element for real dual-track preview */}
      {primaryMusicAsset?.url && (
        <audio ref={musicAudioRef} src={primaryMusicAsset.url} preload="auto" />
      )}

      {/* Top Broadcast NLE Bar */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[#222730] bg-[#0e1014] px-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href="/" title="Back to Dashboard">
            <DrixWordmark compact />
          </Link>
          <Link
            href="/projects"
            className="inline-flex h-7 items-center gap-1 rounded-[2px] border border-[#262b34] bg-[#15181e] px-2 text-[11px] text-[#9aa2b1] hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Projects</span>
          </Link>
          <div className="h-4 w-px bg-[#252a33]" />
          <select
            value={projectId}
            onChange={e => router.push(`/editor/${e.target.value}`)}
            aria-label="Switch project"
            className="h-7 max-w-[190px] truncate rounded-[2px] border border-[#2a303c] bg-[#14171c] px-2 text-[12px] font-medium text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
          >
            {otherProjects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span className="hidden rounded-[2px] border border-[#262b34] bg-[#14171c] px-1.5 py-0.5 font-mono text-[10px] text-[#8d96a5] xl:inline">
            {exportRes.toUpperCase()} · {exportFps}p · {aspectRatio}
          </span>
        </div>

        {/* Center Workspace Mode Tabs */}
        <nav className="hidden items-center rounded-[3px] border border-[#252a33] bg-[#0a0b0d] p-0.5 md:flex">
          {(
            [
              { id: "video", label: "Edit" },
              { id: "color", label: "Color" },
              { id: "audio", label: "Audio" },
              { id: "overlay", label: "Graphics" },
              { id: "captions", label: "Captions" },
              { id: "deliver", label: "Deliver" }
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInspectorTab(tab.id)}
              className={`rounded-[2px] px-3 py-1 text-[11.5px] font-medium cursor-pointer ${
                inspectorTab === tab.id
                  ? "bg-[#1e232c] text-[#f0b94e]"
                  : "text-[#8d96a5] hover:text-[#eceef2]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Right Action Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={!past.length}
            title="Undo (Ctrl+Z)"
            className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#262b34] bg-[#15181e] text-[#b8bfcc] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!future.length}
            title="Redo (Ctrl+Shift+Z)"
            className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#262b34] bg-[#15181e] text-[#b8bfcc] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void saveTimeline()}
            disabled={saving}
            className={`inline-flex h-7 items-center gap-1.5 rounded-[2px] border px-2.5 text-[11.5px] font-medium cursor-pointer ${
              dirty
                ? "border-[#e0a130]/70 bg-[#221c11] text-[#f0b94e]"
                : "border-[#2c323e] bg-[#16191e] text-[#dce0e8] hover:border-[#3e4656]"
            }`}
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : dirty ? "Save *" : "Saved"}
          </button>
          <button
            type="button"
            onClick={() => void queueExport()}
            disabled={saving || exporting || clips.length === 0}
            className="inline-flex h-7 items-center gap-1.5 rounded-[2px] bg-[#e0a130] px-3 text-[11.5px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] disabled:opacity-45 cursor-pointer"
          >
            <Video className="h-3.5 w-3.5" />
            {exporting ? "Queueing…" : "Export MP4"}
          </button>
        </div>
      </header>

      {/* Main Upper Deck: Media Pool | Program Monitor | Contextual Inspector */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[264px_minmax(0,1fr)_312px]">
        {/* Left Dock: Media Pool */}
        <aside className="flex min-h-0 flex-col border-b border-[#222730] bg-[#0f1115] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-[#222730] px-3 py-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9aa2b1]">
              MEDIA POOL ({assets.length})
            </span>
            <button
              type="button"
              disabled={uploadingInline}
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-[2px] border border-[#2c323e] bg-[#16191e] px-2 py-0.5 text-[10.5px] font-medium text-[#e0a130] hover:border-[#e0a130] cursor-pointer"
            >
              <UploadCloud className="h-3 w-3" />
              {uploadingInline ? "…" : "Import"}
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav,audio/aac,audio/mp4,image/png,image/webp,image/jpeg"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void handleInlineUpload(f);
              }}
            />
          </div>

          <div className="grid grid-cols-3 border-b border-[#222730] bg-[#0c0e11] p-1 text-[11px]">
            {(
              [
                { id: "video", label: "Video" },
                { id: "audio", label: "Audio" },
                { id: "image", label: "Logos" }
              ] as const
            ).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMediaTab(t.id)}
                className={`rounded-[2px] py-1 font-medium cursor-pointer ${
                  mediaTab === t.id
                    ? "bg-[#1e232c] text-[#eceef2]"
                    : "text-[#7c8494] hover:text-[#c7cdd8]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {filteredAssets.length > 0 ? (
              filteredAssets.map(asset => (
                <div
                  key={asset.id}
                  className="flex items-center gap-2 rounded-[3px] border border-[#222730] bg-[#14171c] p-2 hover:border-[#343b49]"
                >
                  <div
                    className={`flex h-9 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-[#252a33] ${
                      asset.type === "image" ? "checkerboard" : "bg-[#0a0b0d]"
                    }`}
                  >
                    {asset.type === "image" && asset.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={asset.url} alt="" className="h-full w-full object-contain p-0.5" />
                    ) : asset.type === "audio" ? (
                      <AudioLines className="h-4 w-4 text-[#3fc194]" />
                    ) : (
                      <Film className="h-4 w-4 text-[#5e96cc]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11.5px] font-medium text-[#eceef2]" title={asset.name}>
                      {asset.name}
                    </div>
                    <div className="font-mono text-[9.5px] text-[#767f90]">
                      {formatBytes(asset.sizeBytes)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!asset.url}
                    onClick={() =>
                      asset.type === "video"
                        ? addVideoClip(asset)
                        : asset.type === "audio"
                          ? addMusicClip(asset)
                          : attachLogoOverlay(asset)
                    }
                    title={
                      asset.type === "video"
                        ? "Append to V1"
                        : asset.type === "audio"
                          ? "Add to A2 Music"
                          : "Attach to V2 Overlay"
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[#323846] bg-[#1b2028] text-[#e0a130] hover:border-[#e0a130] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <div className="rounded-[3px] border border-dashed border-[#2c323e] bg-[#12151a] p-4 text-center text-[11.5px] text-[#7c8494]">
                No {mediaTab} files in this project yet. Click <strong>Import</strong> above or
                visit the{" "}
                <Link href="/media" className="text-[#e0a130] hover:underline">
                  Media Library
                </Link>
                .
              </div>
            )}
          </div>
        </aside>

        {/* Center Dock: Program Monitor + Transport */}
        <section className="flex min-h-0 flex-col bg-[#08090b]">
          {/* Monitor Sub-Header */}
          <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#1d2129] bg-[#0e1014] px-3 font-mono text-[10px] text-[#8d96a5]">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d64545]" />
              <span>PROGRAM MONITOR</span>
              {selected && <span className="text-[#687080]">· {selected.name}</span>}
            </div>
            <div className="flex items-center gap-1.5">
              {(["16:9", "9:16", "4:5", "1:1"] as AspectRatio[]).map(ratio => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => {
                    setAspectRatio(ratio);
                    setDirty(true);
                  }}
                  className={`rounded-[2px] px-1.5 py-0.5 cursor-pointer ${
                    aspectRatio === ratio
                      ? "bg-[#222732] text-[#f0b94e]"
                      : "text-[#687080] hover:text-[#c5cbd6]"
                  }`}
                >
                  {ratio}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSafeGuides(v => !v)}
                className={`ml-1 rounded-[2px] border px-1.5 py-0.5 cursor-pointer ${
                  safeGuides
                    ? "border-[#e0a130] text-[#f0b94e]"
                    : "border-[#252a33] text-[#767f90]"
                }`}
              >
                GUIDES
              </button>
              <button
                type="button"
                onClick={() => void monitorBoxRef.current?.requestFullscreen?.()}
                title="Fullscreen monitor"
                className="rounded-[2px] border border-[#252a33] p-1 text-[#7c8494] hover:text-white cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Viewport Stage */}
          <div
            ref={monitorBoxRef}
            className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3"
          >
            <div
              className={`relative flex items-center justify-center overflow-hidden border border-[#222730] bg-black ${ASPECT_CLASS[aspectRatio]} w-full`}
            >
              {selected && trackState.v1Visible ? (
                <video
                  ref={videoRef}
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-contain"
                  style={{
                    filter: buildVideoFilterCss(selected.color),
                    opacity: selected.transform.opacity / 100,
                    transform: `translate(${selected.transform.x}%, ${selected.transform.y}%) scale(${selected.transform.scale / 100}) rotate(${selected.transform.rotation}deg) scaleX(${selected.transform.flipH ? -1 : 1})`
                  }}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-center text-[#687080]">
                  <Video className="h-8 w-8 text-[#3a4252]" />
                  <div className="text-[12.5px] font-medium text-[#9aa2b1]">
                    {clips.length === 0 ? "Timeline is empty" : "V1 track hidden"}
                  </div>
                  <div className="text-[11px]">
                    Click + on a video clip in the Media Pool to begin editing.
                  </div>
                </div>
              )}

              {/* Live V2 Transparent Logo Overlay */}
              {trackState.v2Visible && activeOverlay && activeOverlayAsset?.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeOverlayAsset.url}
                  alt={activeOverlay.name}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 object-contain"
                  style={{
                    left: `${activeOverlay.x}%`,
                    top: `${activeOverlay.y}%`,
                    width: `${activeOverlay.scale}%`,
                    opacity: activeOverlay.opacity / 100
                  }}
                />
              )}

              {/* Live Synchronized Captions Overlay */}
              {activeCaption && (
                <div
                  className={`pointer-events-none absolute inset-x-6 flex justify-center text-center ${
                    captionStyle.position === "top"
                      ? "top-5"
                      : captionStyle.position === "center"
                        ? "top-1/2 -translate-y-1/2"
                        : "bottom-5"
                  }`}
                >
                  <span
                    className={`rounded-[3px] px-3 py-1 font-semibold leading-snug text-white ${
                      captionStyle.background ? "bg-black/80" : "drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                    } ${captionStyle.uppercase ? "uppercase tracking-wide" : ""}`}
                    style={{ fontSize: `${captionStyle.fontSize}px` }}
                  >
                    {activeCaption.speaker && (
                      <span className="mr-1.5" style={{ color: captionStyle.accentColor }}>
                        {activeCaption.speaker}:
                      </span>
                    )}
                    {activeCaption.text}
                  </span>
                </div>
              )}

              {safeGuides && (
                <>
                  <div className="safe-action-guide" />
                  <div className="safe-title-guide" />
                </>
              )}
            </div>
          </div>

          {/* Broadcast Transport Deck */}
          <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-t border-[#222730] bg-[#111317] px-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => seekToSequenceTime(0)}
                disabled={!clips.length}
                title="Jump to start"
                className="flex h-7 w-7 items-center justify-center rounded-[2px] text-[#9aa2b1] hover:bg-[#1e232c] hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => stepFrame(-1)}
                disabled={!selected}
                title="Previous frame (←)"
                className="flex h-7 w-7 items-center justify-center rounded-[2px] text-[#9aa2b1] hover:bg-[#1e232c] hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                disabled={!selected}
                aria-label={playing ? "Pause" : "Play"}
                className="flex h-7 w-8 items-center justify-center rounded-[2px] bg-[#e0a130] text-[#0b0c0e] hover:bg-[#f0b94e] disabled:opacity-35 cursor-pointer"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              </button>
              <button
                type="button"
                onClick={() => stepFrame(1)}
                disabled={!selected}
                title="Next frame (→)"
                className="flex h-7 w-7 items-center justify-center rounded-[2px] text-[#9aa2b1] hover:bg-[#1e232c] hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => seekToSequenceTime(sequenceDuration)}
                disabled={!clips.length}
                title="Jump to end"
                className="flex h-7 w-7 items-center justify-center rounded-[2px] text-[#9aa2b1] hover:bg-[#1e232c] hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="font-mono text-[11.5px] font-medium tracking-wider text-[#eceef2]">
              <span className="text-[#f0b94e]">{formatTimecode(sequenceTime, fps)}</span>
              <span className="mx-1.5 text-[#565d6b]">/</span>
              <span className="text-[#8d96a5]">{formatTimecode(sequenceDuration, fps)}</span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={playbackRate}
                onChange={e => setPlaybackRate(Number(e.target.value))}
                aria-label="Playback speed"
                className="h-6 rounded-[2px] border border-[#2a303c] bg-[#16191e] px-1.5 font-mono text-[10.5px] text-[#dce0e8]"
              >
                <option value={0.5}>0.5×</option>
                <option value={1}>1.0×</option>
                <option value={1.5}>1.5×</option>
                <option value={2}>2.0×</option>
              </select>
              <button
                type="button"
                onClick={() => setMasterMuted(m => !m)}
                aria-label={masterMuted ? "Unmute monitor" : "Mute monitor"}
                className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#262b34] bg-[#15181e] text-[#9aa2b1] hover:text-white cursor-pointer"
              >
                {masterMuted ? <VolumeX className="h-3.5 w-3.5 text-[#ea6868]" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </section>

        {/* Right Dock: Contextual Inspector */}
        <aside className="flex min-h-0 flex-col border-t border-[#222730] bg-[#0f1115] lg:border-l lg:border-t-0">
          <div className="grid grid-cols-6 border-b border-[#222730] bg-[#0c0e11] p-1 text-[10px]">
            {(
              [
                { id: "video", icon: Sliders, label: "Vid" },
                { id: "color", icon: Sparkles, label: "Clr" },
                { id: "audio", icon: AudioLines, label: "Aud" },
                { id: "overlay", icon: Layers, label: "Brd" },
                { id: "captions", icon: Captions, label: "CC" },
                { id: "deliver", icon: Download, label: "Exp" }
              ] as const
            ).map(t => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInspectorTab(t.id)}
                  className={`flex flex-col items-center gap-0.5 rounded-[2px] py-1 cursor-pointer ${
                    inspectorTab === t.id
                      ? "bg-[#1e232c] text-[#f0b94e]"
                      : "text-[#767f90] hover:text-[#c7cdd8]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 text-[12px]">
            {/* VIDEO / TRANSFORM TAB */}
            {inspectorTab === "video" &&
              (selected ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#222730] pb-2">
                    <div>
                      <div className="font-mono text-[10px] uppercase text-[#e0a130]">CLIP TRANSFORM</div>
                      <div className="max-w-[200px] truncate text-[12px] font-medium text-[#eceef2]">
                        {selected.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedClip({ transform: { ...DEFAULT_TRANSFORM }, speed: 1 })
                      }
                      title="Reset transform"
                      className="rounded p-1 text-[#8d96a5] hover:bg-[#1e232c] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Trim In / Out */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="font-mono text-[10px] text-[#8d96a5]">IN POINT (sec)</span>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={clipDuration || undefined}
                        value={Number(selected.trimStart.toFixed(2))}
                        onChange={e => trimClip("trimStart", Number(e.target.value))}
                        className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11.5px] text-[#eceef2]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-mono text-[10px] text-[#8d96a5]">OUT POINT (sec)</span>
                      <input
                        type="number"
                        step="0.1"
                        min={selected.trimStart}
                        max={clipDuration || undefined}
                        value={Number(selected.trimEnd.toFixed(2))}
                        onChange={e => trimClip("trimEnd", Number(e.target.value))}
                        className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11.5px] text-[#eceef2]"
                      />
                    </label>
                  </div>

                  {/* Sliders */}
                  {(
                    [
                      { key: "scale", label: "Scale", min: 25, max: 250, unit: "%" },
                      { key: "x", label: "Position X", min: -50, max: 50, unit: "%" },
                      { key: "y", label: "Position Y", min: -50, max: 50, unit: "%" },
                      { key: "rotation", label: "Rotation", min: -180, max: 180, unit: "°" },
                      { key: "opacity", label: "Opacity", min: 0, max: 100, unit: "%" }
                    ] as const
                  ).map(ctrl => (
                    <label key={ctrl.key} className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#9aa2b1]">{ctrl.label}</span>
                        <span className="font-mono text-[#dce0e8]">
                          {selected.transform[ctrl.key]}
                          {ctrl.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        value={selected.transform[ctrl.key]}
                        onChange={e =>
                          updateSelectedClip({
                            transform: { ...selected.transform, [ctrl.key]: Number(e.target.value) }
                          })
                        }
                        className="studio-slider w-full"
                      />
                    </label>
                  ))}

                  <div className="grid grid-cols-2 gap-2.5 border-t border-[#222730] pt-3">
                    <label className="space-y-1">
                      <span className="font-mono text-[10px] text-[#8d96a5]">CLIP SPEED</span>
                      <select
                        value={selected.speed}
                        onChange={e => updateSelectedClip({ speed: Number(e.target.value) })}
                        className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11px]"
                      >
                        <option value={0.5}>0.5× Slow</option>
                        <option value={0.75}>0.75×</option>
                        <option value={1}>1.0× Normal</option>
                        <option value={1.25}>1.25×</option>
                        <option value={1.5}>1.5×</option>
                        <option value={2}>2.0× Fast</option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="font-mono text-[10px] text-[#8d96a5]">TRANSITION IN</span>
                      <select
                        value={selected.transitionIn}
                        onChange={e =>
                          updateSelectedClip({
                            transitionIn: e.target.value as TimelineClip["transitionIn"]
                          })
                        }
                        className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 text-[11px]"
                      >
                        <option value="none">Cut (None)</option>
                        <option value="cross-dissolve">Cross Dissolve</option>
                        <option value="dip-to-black">Dip to Black</option>
                      </select>
                    </label>
                  </div>

                  <label className="flex items-center justify-between rounded-[2px] border border-[#222730] bg-[#14171c] px-3 py-2 text-[11.5px]">
                    <span className="text-[#b8bfcc]">Flip Horizontal</span>
                    <input
                      type="checkbox"
                      checked={selected.transform.flipH}
                      onChange={e =>
                        updateSelectedClip({
                          transform: { ...selected.transform, flipH: e.target.checked }
                        })
                      }
                      className="accent-[#e0a130]"
                    />
                  </label>
                </div>
              ) : (
                <p className="py-8 text-center text-[#7c8494]">
                  Select a clip on V1 to edit transform, speed and trim controls.
                </p>
              ))}

            {/* COLOR GRADING TAB */}
            {inspectorTab === "color" &&
              (selected ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#222730] pb-2">
                    <span className="font-mono text-[10px] uppercase text-[#e0a130]">
                      COLOR CORRECTION
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSelectedClip({ color: { ...DEFAULT_COLOR_GRADE } })}
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] text-[#8d96a5] hover:bg-[#1e232c] hover:text-white cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {Object.entries(COLOR_PRESETS).map(([presetName, vals]) => (
                      <button
                        key={presetName}
                        type="button"
                        onClick={() =>
                          updateSelectedClip({ color: { ...vals, preset: presetName } })
                        }
                        className={`rounded-[2px] border px-2 py-1.5 text-left text-[10.5px] cursor-pointer ${
                          selected.color.preset === presetName
                            ? "border-[#e0a130] bg-[#211c12] text-[#f0b94e]"
                            : "border-[#252a33] bg-[#14171c] text-[#9aa2b1] hover:text-white"
                        }`}
                      >
                        {presetName}
                      </button>
                    ))}
                  </div>

                  {(
                    [
                      { key: "exposure", label: "Exposure" },
                      { key: "contrast", label: "Contrast" },
                      { key: "saturation", label: "Saturation" },
                      { key: "temperature", label: "Temperature" },
                      { key: "tint", label: "Tint" },
                      { key: "highlights", label: "Highlights" },
                      { key: "shadows", label: "Shadows" }
                    ] as const
                  ).map(ctrl => (
                    <label key={ctrl.key} className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#9aa2b1]">{ctrl.label}</span>
                        <span className="font-mono text-[#dce0e8]">
                          {selected.color[ctrl.key] > 0 ? "+" : ""}
                          {selected.color[ctrl.key]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={selected.color[ctrl.key]}
                        onChange={e =>
                          updateSelectedClip({
                            color: {
                              ...selected.color,
                              preset: "Custom",
                              [ctrl.key]: Number(e.target.value)
                            }
                          })
                        }
                        className="studio-slider w-full"
                      />
                    </label>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-[#7c8494]">
                  Select a clip on V1 to adjust color grading.
                </p>
              ))}

            {/* AUDIO MIX TAB */}
            {inspectorTab === "audio" && (
              <div className="space-y-4">
                <div className="border-b border-[#222730] pb-2 font-mono text-[10px] uppercase text-[#3fc194]">
                  CLIP & MUSIC MIXER
                </div>

                {selected ? (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#9aa2b1]">A1 Clip Gain</span>
                        <span className="font-mono text-[#dce0e8]">
                          {Math.round(selected.audio.volume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        value={Math.round(selected.audio.volume * 100)}
                        onChange={e =>
                          updateSelectedClip({
                            audio: { ...selected.audio, volume: Number(e.target.value) / 100 }
                          })
                        }
                        className="studio-slider w-full"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-mono text-[10px] text-[#8d96a5]">FADE IN (s)</span>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step={0.1}
                          value={selected.audio.fadeIn}
                          onChange={e =>
                            updateSelectedClip({
                              audio: { ...selected.audio, fadeIn: Number(e.target.value) }
                            })
                          }
                          className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11px]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-mono text-[10px] text-[#8d96a5]">FADE OUT (s)</span>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step={0.1}
                          value={selected.audio.fadeOut}
                          onChange={e =>
                            updateSelectedClip({
                              audio: { ...selected.audio, fadeOut: Number(e.target.value) }
                            })
                          }
                          className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11px]"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11.5px] text-[#7c8494]">Select a clip to adjust A1 gain.</p>
                )}

                <div className="space-y-2.5 border-t border-[#222730] pt-3">
                  <div className="font-mono text-[10px] uppercase text-[#8d96a5]">
                    A2 BACKGROUND MUSIC
                  </div>
                  {primaryMusic ? (
                    <div className="space-y-2.5 rounded-[3px] border border-[#222730] bg-[#14171c] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11.5px] font-medium text-[#eceef2]">
                          {primaryMusic.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setMusicTracks([]);
                            setDirty(true);
                          }}
                          className="text-[#8d96a5] hover:text-[#ea6868] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#9aa2b1]">Music Level</span>
                          <span className="font-mono">{Math.round(primaryMusic.volume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(primaryMusic.volume * 100)}
                          onChange={e => {
                            setMusicTracks(prev =>
                              prev.map((m, i) =>
                                i === 0 ? { ...m, volume: Number(e.target.value) / 100 } : m
                              )
                            );
                            setDirty(true);
                          }}
                          className="studio-slider w-full"
                        />
                      </label>
                      <label className="flex items-center justify-between text-[11px] text-[#b8bfcc]">
                        <span>Auto-duck music during speech (-9 dB)</span>
                        <input
                          type="checkbox"
                          checked={primaryMusic.duckOnSpeech}
                          onChange={e => {
                            setMusicTracks(prev =>
                              prev.map((m, i) =>
                                i === 0 ? { ...m, duckOnSpeech: e.target.checked } : m
                              )
                            );
                            setDirty(true);
                          }}
                          className="accent-[#3fc194]"
                        />
                      </label>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#767f90]">
                      Switch the left Media Pool to <strong>Audio</strong> and click + to layer
                      background music.
                    </p>
                  )}

                  <Link
                    href={`/audio?project=${projectId}`}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[2px] border border-[#255745] bg-[#12261f] text-[11.5px] font-medium text-[#4ad0a0] hover:bg-[#163027]"
                  >
                    <AudioLines className="h-3.5 w-3.5" />
                    Open Full Audio Mastering Studio
                  </Link>
                </div>
              </div>
            )}

            {/* BRAND OVERLAY TAB */}
            {inspectorTab === "overlay" && (
              <div className="space-y-4">
                <div className="border-b border-[#222730] pb-2 font-mono text-[10px] uppercase text-[#e0a130]">
                  V2 GRAPHICS & TRANSPARENT LOGO
                </div>
                {activeOverlay ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-[3px] border border-[#262b34] bg-[#14171c] px-3 py-2">
                      <span className="truncate text-[11.5px] font-medium">{activeOverlay.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOverlays([]);
                          setDirty(true);
                        }}
                        className="text-[#8d96a5] hover:text-[#ea6868] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {(
                      [
                        { key: "x", label: "Horizontal X", min: 5, max: 95, unit: "%" },
                        { key: "y", label: "Vertical Y", min: 5, max: 95, unit: "%" },
                        { key: "scale", label: "Logo Width", min: 5, max: 50, unit: "%" },
                        { key: "opacity", label: "Opacity", min: 10, max: 100, unit: "%" }
                      ] as const
                    ).map(ctrl => (
                      <label key={ctrl.key} className="block space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#9aa2b1]">{ctrl.label}</span>
                          <span className="font-mono">
                            {activeOverlay[ctrl.key]}
                            {ctrl.unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          value={activeOverlay[ctrl.key]}
                          onChange={e => {
                            setOverlays([{ ...activeOverlay, [ctrl.key]: Number(e.target.value) }]);
                            setDirty(true);
                          }}
                          className="studio-slider w-full"
                        />
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11.5px] text-[#7c8494]">
                    Switch the Media Pool to <strong>Logos</strong> and click + on any transparent
                    PNG or WebP logo to composite it live over the video monitor.
                  </p>
                )}
              </div>
            )}

            {/* CAPTIONS TAB */}
            {inspectorTab === "captions" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#222730] pb-2">
                  <span className="font-mono text-[10px] uppercase text-[#e0a130]">
                    CAPTIONS ({captions.length})
                  </span>
                  <button
                    type="button"
                    onClick={addCaptionAtPlayhead}
                    className="inline-flex items-center gap-1 rounded-[2px] bg-[#e0a130] px-2 py-0.5 text-[10.5px] font-semibold text-[#0b0c0e] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Cue
                  </button>
                </div>

                {captions.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => downloadSubtitles("srt")}
                      className="rounded-[2px] border border-[#2c323e] bg-[#16191e] py-1 font-mono text-[10.5px] text-[#dce0e8] hover:border-[#e0a130] cursor-pointer"
                    >
                      Export .SRT
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadSubtitles("vtt")}
                      className="rounded-[2px] border border-[#2c323e] bg-[#16191e] py-1 font-mono text-[10.5px] text-[#dce0e8] hover:border-[#e0a130] cursor-pointer"
                    >
                      Export .VTT
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  {(["bottom", "center", "top"] as const).map(pos => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setCaptionStyle(s => ({ ...s, position: pos }))}
                      className={`rounded-[2px] border py-1 text-[10.5px] capitalize cursor-pointer ${
                        captionStyle.position === pos
                          ? "border-[#e0a130] bg-[#211c12] text-[#f0b94e]"
                          : "border-[#252a33] bg-[#14171c] text-[#8d96a5]"
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  {captions.map(cue => (
                    <div
                      key={cue.id}
                      className="space-y-1.5 rounded-[3px] border border-[#252a33] bg-[#14171c] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <input
                          value={cue.speaker}
                          onChange={e => {
                            setCaptions(prev =>
                              prev.map(c => (c.id === cue.id ? { ...c, speaker: e.target.value } : c))
                            );
                            setDirty(true);
                          }}
                          placeholder="Speaker"
                          className="h-6 w-24 rounded-[2px] border border-[#2a303c] bg-[#0a0b0d] px-1.5 text-[10.5px] text-[#f0b94e]"
                        />
                        <div className="flex items-center gap-1 font-mono text-[10px]">
                          <input
                            type="number"
                            step="0.1"
                            value={cue.start}
                            onChange={e =>
                              setCaptions(prev =>
                                prev.map(c =>
                                  c.id === cue.id ? { ...c, start: Number(e.target.value) } : c
                                )
                              )
                            }
                            className="h-6 w-12 rounded-[2px] border border-[#2a303c] bg-[#0a0b0d] px-1 text-center"
                          />
                          <span>–</span>
                          <input
                            type="number"
                            step="0.1"
                            value={cue.end}
                            onChange={e =>
                              setCaptions(prev =>
                                prev.map(c =>
                                  c.id === cue.id ? { ...c, end: Number(e.target.value) } : c
                                )
                              )
                            }
                            className="h-6 w-12 rounded-[2px] border border-[#2a303c] bg-[#0a0b0d] px-1 text-center"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => prev.filter(c => c.id !== cue.id));
                            setDirty(true);
                          }}
                          className="text-[#767f90] hover:text-[#ea6868] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={cue.text}
                        onChange={e => {
                          setCaptions(prev =>
                            prev.map(c => (c.id === cue.id ? { ...c, text: e.target.value } : c))
                          );
                          setDirty(true);
                        }}
                        className="w-full rounded-[2px] border border-[#2a303c] bg-[#0a0b0d] p-1.5 text-[11.5px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
                      />
                    </div>
                  ))}
                  {!captions.length && (
                    <p className="py-4 text-center text-[11.5px] text-[#7c8494]">
                      Click <strong>Add Cue</strong> to place synchronized captions at the current
                      playhead.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* DELIVER / EXPORT TAB */}
            {inspectorTab === "deliver" && (
              <div className="space-y-4">
                <div className="border-b border-[#222730] pb-2 font-mono text-[10px] uppercase text-[#e0a130]">
                  FFMPEG CLOUD RENDER DELIVERY
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] text-[#8d96a5]">RESOLUTION</span>
                    <select
                      value={exportRes}
                      onChange={e => setExportRes(e.target.value as ProjectSpecs["resolution"])}
                      className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11px]"
                    >
                      <option value="720p">720p HD</option>
                      <option value="1080p">1080p Full HD</option>
                      <option value="1440p">1440p QHD</option>
                      <option value="4k">4K UHD</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] text-[#8d96a5]">FRAME RATE</span>
                    <select
                      value={exportFps}
                      onChange={e => setExportFps(Number(e.target.value) as ProjectSpecs["fps"])}
                      className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11px]"
                    >
                      <option value={24}>24 fps</option>
                      <option value={25}>25 fps</option>
                      <option value={30}>30 fps</option>
                      <option value={50}>50 fps</option>
                      <option value={60}>60 fps</option>
                    </select>
                  </label>
                </div>

                <div className="rounded-[3px] border border-[#222730] bg-[#14171c] p-3 font-mono text-[10.5px] text-[#9aa2b1] space-y-1">
                  <div>Container: MP4 (H.264 / yuv420p + faststart)</div>
                  <div>Audio: AAC 192 kbps · 48 kHz Stereo</div>
                  <div>Clips: {clips.length} · Sequence: {formatDuration(sequenceDuration)}</div>
                </div>

                <button
                  type="button"
                  onClick={() => void queueExport()}
                  disabled={saving || exporting || clips.length === 0}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-[3px] bg-[#e0a130] text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] disabled:opacity-45 cursor-pointer"
                >
                  <Video className="h-4 w-4" />
                  {exporting ? "Queueing Render Job…" : "Render & Export MP4"}
                </button>

                {exportJob && (
                  <div className="rounded-[3px] border border-[#2a303c] bg-[#14171c] p-3 space-y-2">
                    <div className="flex items-center justify-between font-mono text-[10.5px]">
                      <span className="text-[#9aa2b1]">LATEST RENDER</span>
                      <span
                        className={
                          exportJob.status === "succeeded"
                            ? "text-[#4ad0a0]"
                            : exportJob.status === "failed"
                              ? "text-[#ea6868]"
                              : "text-[#f0b94e]"
                        }
                      >
                        {exportJob.status.toUpperCase()} · {exportJob.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[#0a0b0d]">
                      <div
                        className={`h-full transition-all ${
                          exportJob.status === "succeeded"
                            ? "bg-[#3fc194]"
                            : exportJob.status === "failed"
                              ? "bg-[#d64545]"
                              : "bg-[#e0a130]"
                        }`}
                        style={{ width: `${Math.max(4, exportJob.progress)}%` }}
                      />
                    </div>
                    {exportJob.errorMessage && (
                      <p className="text-[11px] text-[#f3a8a8]">{exportJob.errorMessage}</p>
                    )}
                    {exportJob.downloadUrl && (
                      <a
                        href={exportJob.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[2px] border border-[#255745] bg-[#12261f] text-[11.5px] font-medium text-[#4ad0a0] hover:bg-[#173229]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Validated MP4
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Lower Deck: Multi-Track Non-Linear Timeline */}
      <section className="flex h-[258px] shrink-0 flex-col border-t border-[#262b34] bg-[#0e1014]">
        {/* Timeline Tool Bar */}
        <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[#222730] bg-[#12151a] px-3">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={splitAtPlayhead}
              disabled={!selected}
              className="inline-flex h-6 items-center gap-1 rounded-[2px] border border-[#2c323e] bg-[#181b21] px-2 text-[11px] text-[#dce0e8] hover:border-[#e0a130] disabled:opacity-35 cursor-pointer"
            >
              <Scissors className="h-3 w-3 text-[#e0a130]" /> Split <kbd className="font-mono text-[9px] text-[#7c8494]">S</kbd>
            </button>
            <button
              type="button"
              onClick={duplicateSelected}
              disabled={!selected}
              className="inline-flex h-6 items-center gap-1 rounded-[2px] border border-[#2c323e] bg-[#181b21] px-2 text-[11px] text-[#dce0e8] hover:border-[#3e4656] disabled:opacity-35 cursor-pointer"
            >
              <Copy className="h-3 w-3" /> Duplicate
            </button>
            <button
              type="button"
              onClick={() => moveSelected(-1)}
              disabled={!selected}
              title="Move clip earlier"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#2c323e] bg-[#181b21] text-[#b8bfcc] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <MoveLeft className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => moveSelected(1)}
              disabled={!selected}
              title="Move clip later"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#2c323e] bg-[#181b21] text-[#b8bfcc] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <MoveRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={removeSelected}
              disabled={!selected}
              className="inline-flex h-6 items-center gap-1 rounded-[2px] border border-[#5e2a2a] bg-[#211214] px-2 text-[11px] text-[#f09e9e] disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" /> Delete
            </button>
            <div className="mx-1 h-4 w-px bg-[#262b34]" />
            <button
              type="button"
              onClick={addMarkerAtPlayhead}
              disabled={!clips.length}
              className="inline-flex h-6 items-center gap-1 rounded-[2px] border border-[#2c323e] bg-[#181b21] px-2 text-[11px] text-[#dce0e8] hover:border-[#e0a130] disabled:opacity-35 cursor-pointer"
            >
              <Bookmark className="h-3 w-3 text-[#e0a130]" /> Marker <kbd className="font-mono text-[9px] text-[#7c8494]">M</kbd>
            </button>
            <button
              type="button"
              onClick={() => setSnapEnabled(s => !s)}
              className={`inline-flex h-6 items-center gap-1 rounded-[2px] border px-2 text-[11px] cursor-pointer ${
                snapEnabled
                  ? "border-[#e0a130]/60 bg-[#211c12] text-[#f0b94e]"
                  : "border-[#2c323e] bg-[#181b21] text-[#7c8494]"
              }`}
            >
              <Magnet className="h-3 w-3" /> Snap
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[10.5px] text-[#8d96a5] xl:inline" role="status">
              {status}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTimelineZoom(z => Math.max(1, Number((z - 0.5).toFixed(1))))}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#2c323e] bg-[#181b21] text-[#9aa2b1] hover:text-white cursor-pointer"
                aria-label="Zoom out timeline"
              >
                <ZoomOut className="h-3 w-3" />
              </button>
              <span className="w-9 text-center font-mono text-[10px] text-[#9aa2b1]">
                {timelineZoom.toFixed(1)}×
              </span>
              <button
                type="button"
                onClick={() => setTimelineZoom(z => Math.min(4, Number((z + 0.5).toFixed(1))))}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#2c323e] bg-[#181b21] text-[#9aa2b1] hover:text-white cursor-pointer"
                aria-label="Zoom in timeline"
              >
                <ZoomIn className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Multi-Track Grid */}
        <div className="flex min-h-0 flex-1 overflow-x-auto overflow-y-auto">
          {/* Fixed Track Headers */}
          <div className="sticky left-0 z-20 flex w-[112px] shrink-0 flex-col border-r border-[#252a33] bg-[#111317]">
            <div className="flex h-7 items-center border-b border-[#222730] px-2.5 font-mono text-[9.5px] text-[#687080]">
              TIMECODE
            </div>
            {/* V2 Header */}
            <div className="flex h-9 items-center justify-between border-b border-[#1d2129] px-2.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#c99754]">V2</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTrackState(s => ({ ...s, v2Visible: !s.v2Visible }))}
                  className="text-[#8d96a5] hover:text-white cursor-pointer"
                  title="Toggle V2 visibility"
                >
                  {trackState.v2Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ea6868]" />}
                </button>
                <button
                  type="button"
                  onClick={() => setTrackState(s => ({ ...s, v2Locked: !s.v2Locked }))}
                  className="text-[#8d96a5] hover:text-white cursor-pointer"
                  title="Lock V2"
                >
                  {trackState.v2Locked ? <Lock className="h-3 w-3 text-[#e0a130]" /> : <Unlock className="h-3 w-3" />}
                </button>
              </div>
            </div>
            {/* V1 Header */}
            <div className="flex h-12 items-center justify-between border-b border-[#1d2129] px-2.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#5e96cc]">V1</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTrackState(s => ({ ...s, v1Visible: !s.v1Visible }))}
                  className="text-[#8d96a5] hover:text-white cursor-pointer"
                  title="Toggle V1 visibility"
                >
                  {trackState.v1Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ea6868]" />}
                </button>
                <button
                  type="button"
                  onClick={() => setTrackState(s => ({ ...s, v1Locked: !s.v1Locked }))}
                  className="text-[#8d96a5] hover:text-white cursor-pointer"
                  title="Lock V1"
                >
                  {trackState.v1Locked ? <Lock className="h-3 w-3 text-[#e0a130]" /> : <Unlock className="h-3 w-3" />}
                </button>
              </div>
            </div>
            {/* A1 Header */}
            <div className="flex h-10 items-center justify-between border-b border-[#1d2129] px-2.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#3fc194]">A1</span>
              <button
                type="button"
                onClick={() => setTrackState(s => ({ ...s, a1Muted: !s.a1Muted }))}
                className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] cursor-pointer ${
                  trackState.a1Muted ? "bg-[#5e2a2a] text-[#f3a8a8]" : "bg-[#1c2028] text-[#8d96a5]"
                }`}
              >
                M
              </button>
            </div>
            {/* A2 Header */}
            <div className="flex h-9 items-center justify-between border-b border-[#1d2129] px-2.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#2d9b78]">A2</span>
              <button
                type="button"
                onClick={() => setTrackState(s => ({ ...s, a2Muted: !s.a2Muted }))}
                className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] cursor-pointer ${
                  trackState.a2Muted ? "bg-[#5e2a2a] text-[#f3a8a8]" : "bg-[#1c2028] text-[#8d96a5]"
                }`}
              >
                M
              </button>
            </div>
            {/* CC Header */}
            <div className="flex h-8 items-center justify-between px-2.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#9aa2b1]">CC</span>
              <button
                type="button"
                onClick={() => setTrackState(s => ({ ...s, ccVisible: !s.ccVisible }))}
                className="text-[#8d96a5] hover:text-white cursor-pointer"
                title="Toggle Captions visibility"
              >
                {trackState.ccVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ea6868]" />}
              </button>
            </div>
          </div>

          {/* Tracks Canvas */}
          <div
            className="timeline-grid-bg relative flex-1"
            style={{ minWidth: `${Math.max(100, timelineZoom * 100)}%` }}
          >
            {/* Broadcast Red Playhead Needle */}
            {sequenceDuration > 0 && (
              <div
                className="pointer-events-none absolute bottom-0 top-0 z-10 w-[1.5px] bg-[#d64545]"
                style={{ left: `${playheadPercent}%` }}
              >
                <div className="-ml-[4.5px] h-2.5 w-[10px] bg-[#d64545]" />
              </div>
            )}

            {/* Scrubbable SMPTE Ruler */}
            <div
              onClick={e => {
                if (!sequenceDuration) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seekToSequenceTime(ratio * sequenceDuration);
              }}
              className="relative flex h-7 cursor-ew-resize items-center justify-between border-b border-[#222730] bg-[#13161b] px-2 font-mono text-[9.5px] text-[#767f90] select-none"
            >
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i}>{formatDuration((sequenceDuration / 8) * i)}</span>
              ))}
              {/* Markers on ruler */}
              {markers.map(m => (
                <span
                  key={m.id}
                  title={`${m.label} (${formatDuration(m.time)})`}
                  className="absolute bottom-0.5 -translate-x-1/2 text-[#e0a130]"
                  style={{ left: `${sequenceDuration > 0 ? (m.time / sequenceDuration) * 100 : 0}%` }}
                >
                  <Flag className="h-2.5 w-2.5 fill-current" />
                </span>
              ))}
            </div>

            {/* V2 Graphics / Logo Track */}
            <div className="flex h-9 items-center border-b border-[#1d2129] px-1.5">
              {activeOverlay ? (
                <button
                  type="button"
                  onClick={() => setInspectorTab("overlay")}
                  className="flex h-6 w-full items-center gap-2 rounded-[2px] border border-[#9a6b3e] bg-[#442f1c] px-2.5 text-left font-mono text-[10px] text-[#f0d5b5] cursor-pointer"
                >
                  <ImageIcon className="h-3 w-3 shrink-0 text-[#e0a130]" />
                  <span className="truncate">{activeOverlay.name} (Alpha Overlay)</span>
                </button>
              ) : (
                <span className="px-2 font-mono text-[9.5px] text-[#565d6b]">
                  V2 · Add transparent PNG logo from Media Pool → Logos
                </span>
              )}
            </div>

            {/* V1 Video Track */}
            <div className="flex h-12 items-center gap-1 border-b border-[#1d2129] px-1.5">
              {clips.length > 0 ? (
                clips.map((clip, idx) => {
                  const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
                  const pct = sequenceDuration > 0 ? (len / sequenceDuration) * 100 : 20;
                  const isSel = clip.id === selectedId;
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={() => setSelectedId(clip.id)}
                      style={{ width: `${Math.max(8, pct)}%` }}
                      className={`flex h-9 flex-col justify-center overflow-hidden rounded-[2px] border px-2 text-left transition-colors cursor-pointer ${
                        isSel
                          ? "border-[#f0b94e] bg-[#2a4a6b] text-white"
                          : "border-[#45729e] bg-[#1f364f] text-[#d5e5f5] hover:bg-[#254261]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10.5px] font-medium">
                          {String(idx + 1).padStart(2, "0")} · {clip.name}
                        </span>
                        {clip.transitionIn !== "none" && (
                          <span className="shrink-0 rounded-[1px] bg-[#0e1014]/70 px-1 font-mono text-[8.5px] text-[#f0b94e]">
                            FX
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[9px] text-[#a7c4e0]">
                        {formatDuration(len)} {clip.speed !== 1 ? `· ${clip.speed}×` : ""}
                      </div>
                    </button>
                  );
                })
              ) : (
                <span className="px-2 font-mono text-[10px] text-[#687080]">
                  V1 · Click + on video sources in the Media Pool to assemble your timeline
                </span>
              )}
            </div>

            {/* A1 Embedded Audio Track */}
            <div className="flex h-10 items-center gap-1 border-b border-[#1d2129] px-1.5">
              {clips.length > 0 ? (
                clips.map(clip => {
                  const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
                  const pct = sequenceDuration > 0 ? (len / sequenceDuration) * 100 : 20;
                  return (
                    <div
                      key={`a1-${clip.id}`}
                      style={{ width: `${Math.max(8, pct)}%` }}
                      onClick={() => {
                        setSelectedId(clip.id);
                        setInspectorTab("audio");
                      }}
                      className="flex h-7 cursor-pointer items-center gap-[2px] overflow-hidden rounded-[2px] border border-[#2f7d63] bg-[#16382e] px-1.5"
                    >
                      {Array.from({ length: 24 }, (_, i) => {
                        const h = 25 + ((clip.name.charCodeAt(i % clip.name.length) * (i + 3)) % 65);
                        return (
                          <span
                            key={i}
                            className="w-[2px] shrink-0 bg-[#48c99d]/75"
                            style={{ height: `${h}%` }}
                          />
                        );
                      })}
                    </div>
                  );
                })
              ) : (
                <span className="px-2 font-mono text-[9.5px] text-[#565d6b]">
                  A1 · Synced dialogue audio
                </span>
              )}
            </div>

            {/* A2 Music / SFX Track */}
            <div className="flex h-9 items-center border-b border-[#1d2129] px-1.5">
              {primaryMusic ? (
                <button
                  type="button"
                  onClick={() => setInspectorTab("audio")}
                  className="flex h-6 w-full items-center justify-between rounded-[2px] border border-[#286352] bg-[#132c25] px-2.5 font-mono text-[10px] text-[#8be0be] cursor-pointer"
                >
                  <span className="truncate">♪ {primaryMusic.name}</span>
                  <span>
                    {Math.round(primaryMusic.volume * 100)}%{" "}
                    {primaryMusic.duckOnSpeech ? "· AUTO-DUCK" : ""}
                  </span>
                </button>
              ) : (
                <span className="px-2 font-mono text-[9.5px] text-[#565d6b]">
                  A2 · Background music & SFX layer
                </span>
              )}
            </div>

            {/* CC Captions Track */}
            <div className="relative flex h-8 items-center px-1.5">
              {captions.length > 0 ? (
                captions.map(cue => {
                  const leftPct = sequenceDuration > 0 ? (cue.start / sequenceDuration) * 100 : 0;
                  const widthPct =
                    sequenceDuration > 0
                      ? Math.max(4, ((cue.end - cue.start) / sequenceDuration) * 100)
                      : 12;
                  return (
                    <button
                      key={cue.id}
                      type="button"
                      onClick={() => {
                        seekToSequenceTime(cue.start);
                        setInspectorTab("captions");
                      }}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className="absolute h-5 truncate rounded-[2px] border border-[#5c557a] bg-[#2a2738] px-1.5 text-left font-mono text-[9px] text-[#d6d0ed] cursor-pointer"
                    >
                      {cue.text}
                    </button>
                  );
                })
              ) : (
                <span className="px-2 font-mono text-[9.5px] text-[#565d6b]">
                  CC · Synchronized subtitles track
                </span>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
