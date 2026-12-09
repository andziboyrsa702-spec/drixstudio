"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Download,
  Film,
  FolderPlus,
  Pause,
  Play,
  Plus,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatBytes, formatDuration } from "@/lib/timecode";
import { renderSequenceLocally } from "@/lib/local-renderer";
import {
  buildVideoFilterCss,
  COLOR_PRESETS,
  DEFAULT_CLIP_AUDIO,
  DEFAULT_COLOR_GRADE,
  type AspectRatio,
  type SavedTimelineItem
} from "@/lib/types";

export type ShortsSourceVideo = {
  id: string;
  project_id: string;
  name: string;
  url: string | null;
};

type CandidateShort = {
  id: string;
  title: string;
  hook: string;
  start: number;
  end: number;
  energyScore: number;
  status: "pending" | "approved" | "rejected";
  panX: number;
  zoom: number;
  speed: number;
  colorPreset: string;
};

export function ShortsFactoryClient({
  projects,
  videos,
  initialProjectId
}: {
  projects: { id: string; name: string }[];
  videos: ShortsSourceVideo[];
  initialProjectId?: string;
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [projectId, setProjectId] = useState(initialProjectId || projects[0]?.id || "");
  const projectVideos = useMemo(
    () => videos.filter(v => v.project_id === projectId && v.url),
    [videos, projectId]
  );
  const [sourceAssetId, setSourceAssetId] = useState(projectVideos[0]?.id ?? "");
  const activeVideo =
    projectVideos.find(v => v.id === sourceAssetId) ?? projectVideos[0] ?? null;

  const [aspect, setAspect] = useState<AspectRatio>("9:16");
  const [targetLengthSec, setTargetLengthSec] = useState(30);
  const [candidates, setCandidates] = useState<CandidateShort[]>([]);
  const [activeCandId, setActiveCandId] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Caption Styling
  const [captionPos, setCaptionPos] = useState<"bottom" | "center" | "top">("bottom");
  const [captionUpper, setCaptionUpper] = useState(true);
  const [captionBg, setCaptionBg] = useState(true);
  const [captionFontSize, setCaptionFontSize] = useState(22);

  // Direct Baked Export State
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderLabel, setRenderLabel] = useState("");
  const [renderedShort, setRenderedShort] = useState<{
    url: string;
    blob: Blob;
    ext: string;
    filename: string;
  } | null>(null);
  const [uploadingShort, setUploadingShort] = useState(false);

  const [statusMsg, setStatusMsg] = useState(
    "Scan source audio energy peaks or mark custom highlights to generate and export vertical shorts."
  );

  const activeCandidate = candidates.find(c => c.id === activeCandId) ?? candidates[0] ?? null;

  const activeColorGrade = useMemo(() => {
    const presetName = activeCandidate?.colorPreset ?? "Neutral";
    const vals = COLOR_PRESETS[presetName as keyof typeof COLOR_PRESETS] ?? DEFAULT_COLOR_GRADE;
    return { ...DEFAULT_COLOR_GRADE, ...vals, preset: presetName };
  }, [activeCandidate?.colorPreset]);

  // Real Web Audio RMS energy peak scanner for candidate highlight boundaries
  async function scanHighlights() {
    if (!activeVideo?.url) return;
    setScanning(true);
    setStatusMsg(`Analyzing audio energy peaks for ${targetLengthSec}s viral hooks…`);
    try {
      const res = await fetch(activeVideo.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ab = await res.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(ab);
      await ctx.close();

      const data = decoded.getChannelData(0);
      const sr = decoded.sampleRate;
      const totalSec = decoded.duration;
      const windowSec = Math.min(targetLengthSec, Math.max(6, Math.floor(totalSec / 2)));
      const stepSec = Math.max(3, Math.floor(windowSec / 2));

      const windows: { start: number; end: number; rms: number }[] = [];
      for (let start = 0; start + 4 < totalSec; start += stepSec) {
        const end = Math.min(totalSec, start + windowSec);
        const sIdx = Math.floor(start * sr);
        const eIdx = Math.min(data.length, Math.floor(end * sr));
        let sumSq = 0;
        const stride = Math.max(1, Math.floor((eIdx - sIdx) / 4000));
        let count = 0;
        for (let i = sIdx; i < eIdx; i += stride) {
          sumSq += data[i] * data[i];
          count += 1;
        }
        windows.push({ start, end, rms: Math.sqrt(sumSq / Math.max(1, count)) });
      }

      const maxRms = Math.max(...windows.map(w => w.rms), 0.0001);
      const top = [...windows]
        .sort((a, b) => b.rms - a.rms)
        .slice(0, 5)
        .sort((a, b) => a.start - b.start);

      const generated: CandidateShort[] = top.map((w, idx) => ({
        id: crypto.randomUUID(),
        title: `Short Clip #${idx + 1}`,
        hook: `Highlight ${idx + 1}`,
        start: Number(w.start.toFixed(1)),
        end: Number(w.end.toFixed(1)),
        energyScore: Math.round((w.rms / maxRms) * 100),
        status: idx === 0 ? "approved" : "pending",
        panX: 0,
        zoom: 125,
        speed: 1,
        colorPreset: "Cinema Contrast"
      }));

      setCandidates(generated);
      setActiveCandId(generated[0]?.id ?? "");
      setStatusMsg(
        `Detected ${generated.length} high-energy viral moments. Reframe, caption, and export directly to ${aspect}.`
      );
    } catch (err) {
      setStatusMsg(
        `Audio scan unavailable (${err instanceof Error ? err.message : "decode error"}). Use "+ Mark Highlight" to add clips manually.`
      );
    } finally {
      setScanning(false);
    }
  }

  function addManualClip() {
    const start = Number(currentTime.toFixed(1));
    const end = Number(Math.min(duration || start + targetLengthSec, start + targetLengthSec).toFixed(1));
    const clip: CandidateShort = {
      id: crypto.randomUUID(),
      title: `Short #${candidates.length + 1}`,
      hook: "Opening title",
      start,
      end: Math.max(end, start + 3),
      energyScore: 100,
      status: "approved",
      panX: 0,
      zoom: 120,
      speed: 1,
      colorPreset: "Neutral"
    };
    setCandidates(prev => [...prev, clip]);
    setActiveCandId(clip.id);
    setStatusMsg(`Marked ${clip.title} (${formatDuration(clip.start)} → ${formatDuration(clip.end)})`);
  }

  function updateCandidate(id: string, patch: Partial<CandidateShort>) {
    setCandidates(prev => prev.map(c => (c.id === id ? { ...c, ...patch } : c)));
  }

  // Direct 1-Click Baked Vertical Video Export using renderSequenceLocally
  async function handleExportActiveShort() {
    if (!activeVideo?.url || !activeCandidate || rendering) return;
    setRendering(true);
    setRenderProgress(0);
    setRenderLabel("Initializing vertical renderer…");
    if (renderedShort?.url) URL.revokeObjectURL(renderedShort.url);
    setRenderedShort(null);

    try {
      const clipLen = Math.max(0.5, activeCandidate.end - activeCandidate.start);
      const rendered = await renderSequenceLocally({
        clips: [
          {
            url: activeVideo.url,
            trimStart: activeCandidate.start,
            trimEnd: Math.max(activeCandidate.end, activeCandidate.start + 0.5),
            speed: activeCandidate.speed || 1,
            transitionIn: "none",
            transform: {
              scale: activeCandidate.zoom,
              x: activeCandidate.panX,
              y: 0,
              rotation: 0,
              opacity: 100,
              flipH: false
            },
            color: activeColorGrade,
            audio: { ...DEFAULT_CLIP_AUDIO }
          }
        ],
        aspectRatio: aspect,
        fps: 30,
        captions: activeCandidate.hook.trim()
          ? [
              {
                id: "hook",
                start: 0,
                end: Math.min(clipLen, 6),
                speaker: "",
                text: activeCandidate.hook.trim()
              }
            ]
          : [],
        captionStyle: {
          fontSize: captionFontSize,
          position: captionPos,
          background: captionBg,
          uppercase: captionUpper
        },
        onProgress: (pct, lbl) => {
          setRenderProgress(pct);
          setRenderLabel(lbl);
        }
      });

      const cleanTitle = activeCandidate.title.replace(/[^a-zA-Z0-9._-]+/g, "-");
      const filename = `${cleanTitle}-${aspect.replace(":", "x")}.${rendered.ext}`;
      setRenderedShort({
        url: rendered.url,
        blob: rendered.blob,
        ext: rendered.ext,
        filename
      });
      setStatusMsg(`Rendered ${filename} (${formatBytes(rendered.blob.size)}) — ready to download or save to project.`);
    } catch (err) {
      setStatusMsg(`Export failed: ${err instanceof Error ? err.message : "Render error"}`);
    } finally {
      setRendering(false);
    }
  }

  async function handleSaveShortToProject() {
    if (!renderedShort || !projectId) return;
    setUploadingShort(true);
    setStatusMsg(`Uploading ${renderedShort.filename} to project Media Library…`);
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in required.");
      const objectPath = `${projectId}/${crypto.randomUUID()}-${renderedShort.filename}`;
      const mime = renderedShort.ext === "mp4" ? "video/mp4" : "video/webm";
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, renderedShort.blob, { contentType: mime, upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { error: dbErr } = await supabase.from("media_assets").insert({
        project_id: projectId,
        uploaded_by: auth.user.id,
        bucket_id: "project-media",
        object_path: objectPath,
        original_filename: renderedShort.filename,
        media_type: "video",
        mime_type: mime,
        size_bytes: renderedShort.blob.size,
        metadata: { folder: "Shorts Exports", aspectRatio: aspect }
      });
      if (dbErr) throw new Error(dbErr.message);
      setStatusMsg(`Saved ${renderedShort.filename} to Supabase Project Media Library.`);
    } catch (err) {
      setStatusMsg(`Save failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setUploadingShort(false);
    }
  }

  async function saveApprovedToEditor() {
    if (!activeVideo || !projectId) return;
    const chosen = candidates.filter(c => c.status === "approved");
    const list = chosen.length > 0 ? chosen : activeCandidate ? [activeCandidate] : [];
    if (!list.length) {
      setStatusMsg("Approve or mark at least one short clip first.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      const timeline: SavedTimelineItem[] = list.map((clip, idx) => ({
        assetId: activeVideo.id,
        trimStart: clip.start,
        trimEnd: Math.max(clip.end, clip.start + 0.5),
        label: clip.title,
        speed: clip.speed || 1,
        transform: {
          scale: clip.zoom,
          x: clip.panX,
          y: 0,
          rotation: 0,
          opacity: 100,
          flipH: false
        },
        ...(idx === 0
          ? {
              sequenceMeta: {
                aspectRatio: aspect,
                captions: [
                  {
                    id: crypto.randomUUID(),
                    start: 0,
                    end: Math.min(5, clip.end - clip.start),
                    speaker: "",
                    text: clip.hook
                  }
                ]
              }
            }
          : {})
      }));

      const { error } = await supabase.from("edit_sessions").upsert(
        {
          project_id: projectId,
          timeline,
          updated_by: user?.id
        },
        { onConflict: "project_id" }
      );
      if (error) throw error;
      router.push(`/editor/${projectId}`);
    } catch (err) {
      setStatusMsg(`Save failed: ${err instanceof Error ? err.message : "Error"}`);
      setSaving(false);
    }
  }

  const aspectFrame: Record<AspectRatio, string> = {
    "9:16": "aspect-[9/16] w-[260px]",
    "4:5": "aspect-[4/5] w-[300px]",
    "1:1": "aspect-square w-[320px]",
    "16:9": "aspect-video w-full max-w-[520px]"
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      {/* TOP HARDWARE TOOLBAR */}
      <div className="studio-toolbar flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2e3645] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={projectId}
            onChange={e => {
              setProjectId(e.target.value);
              setCandidates([]);
            }}
            aria-label="Project"
            className="h-8 rounded border border-[#374053] bg-[#11141a] px-2.5 text-[12px] text-[#f2f2f2]"
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={activeVideo?.id ?? ""}
            onChange={e => setSourceAssetId(e.target.value)}
            aria-label="Source video"
            className="h-8 max-w-[230px] rounded border border-[#374053] bg-[#11141a] px-2.5 text-[12px] text-[#f2f2f2]"
          >
            {projectVideos.length === 0 && <option value="">No videos in project</option>}
            {projectVideos.map(v => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <select
            value={targetLengthSec}
            onChange={e => setTargetLengthSec(Number(e.target.value))}
            aria-label="Target short length"
            className="h-8 rounded border border-[#374053] bg-[#11141a] px-2 font-mono text-[11.5px] text-[#e0e0e0]"
          >
            <option value={15}>15s Hook</option>
            <option value={30}>30s Reel</option>
            <option value={45}>45s Short</option>
            <option value={60}>60s Clip</option>
          </select>

          <button
            type="button"
            disabled={!activeVideo || scanning}
            onClick={() => void scanHighlights()}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-[#2563eb] px-3 text-[12px] font-medium text-white hover:bg-[#3b82f6] disabled:opacity-40 cursor-pointer"
          >
            <Activity className="h-3.5 w-3.5" />
            {scanning ? "Scanning Audio Peaks…" : "Auto-Detect Highlights"}
          </button>

          <button
            type="button"
            disabled={!activeVideo}
            onClick={addManualClip}
            className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded px-3 text-[12px] text-[#e6e6e6] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Mark Highlight
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded border border-[#343d4f] bg-[#12161c] p-0.5 font-mono text-[11px]">
            {(["9:16", "4:5", "1:1", "16:9"] as AspectRatio[]).map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setAspect(r)}
                className={`rounded px-2 py-0.5 cursor-pointer ${
                  aspect === r ? "bg-[#2563eb] font-semibold text-white hover:bg-[#3b82f6]" : "text-[#8a8a8a] hover:text-white"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!activeVideo || saving}
            onClick={() => void saveApprovedToEditor()}
            className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded px-3 text-[12px] text-white disabled:opacity-40 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Opening…" : "Send to Video Editor"}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-[11.5px] text-[#8a8a8a]">
        <span>{statusMsg}</span>
        {projectId && (
          <Link href={`/media?project=${projectId}`} className="text-[#cccccc] hover:text-white">
            Upload more footage →
          </Link>
        )}
      </div>

      {/* MAIN WORKSPACE */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_1fr_340px]">
        {/* LEFT: VIRAL HIGHLIGHT CANDIDATES */}
        <div className="studio-panel flex flex-col overflow-hidden rounded-lg border border-[#2e3645]">
          <div className="studio-toolbar flex items-center justify-between border-b border-[#2a313f] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-white">
              <Scissors className="h-3.5 w-3.5" /> Highlight Clips ({candidates.length})
            </span>
            <span className="font-mono text-[10px] text-[#808080]">
              {candidates.filter(c => c.status === "approved").length} APPROVED
            </span>
          </div>

          <div className="max-h-[580px] flex-1 space-y-2 overflow-y-auto p-3">
            {candidates.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
                <Film className="h-7 w-7 text-[#454545]" />
                <p className="text-[12.5px] font-medium text-[#d4d4d4]">No highlight clips yet</p>
                <p className="text-[11.5px] text-[#7a7a7a]">
                  Click <strong>Auto-Detect Highlights</strong> to scan audio energy peaks, or scrub
                  and click <strong>Mark Highlight</strong>.
                </p>
              </div>
            ) : (
              candidates.map(c => {
                const isSel = c.id === activeCandidate?.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setActiveCandId(c.id);
                      if (videoRef.current) {
                        videoRef.current.currentTime = c.start;
                        setCurrentTime(c.start);
                      }
                    }}
                    className={`studio-card cursor-pointer space-y-2 rounded-md p-3 transition-colors ${
                      isSel ? "border-[#e6e6e6]" : "hover:border-[#3c3c3c]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] font-medium text-white">{c.title}</span>
                      <span className="rounded border border-[#374053] bg-[#1b2028] px-1.5 py-0.5 font-mono text-[10px] text-[#dcdcdc]">
                        {c.energyScore}% PEAK
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10.5px] text-[#8a8a8a]">
                      <span>
                        {formatDuration(c.start)} → {formatDuration(c.end)}
                      </span>
                      <span>{(c.end - c.start).toFixed(1)}s</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          updateCandidate(c.id, { status: "approved" });
                        }}
                        className={`inline-flex h-6 items-center gap-1 rounded px-2 text-[10.5px] cursor-pointer ${
                          c.status === "approved"
                            ? "bg-[#2563eb] font-medium text-white hover:bg-[#3b82f6]"
                            : "border border-[#353e50] bg-[#222834] text-[#b0b0b0]"
                        }`}
                      >
                        <Check className="h-3 w-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          updateCandidate(c.id, { status: "rejected" });
                        }}
                        className={`inline-flex h-6 items-center gap-1 rounded px-2 text-[10.5px] cursor-pointer ${
                          c.status === "rejected"
                            ? "bg-[#e5484d] text-white"
                            : "border border-[#353e50] bg-[#222834] text-[#b0b0b0]"
                        }`}
                      >
                        <X className="h-3 w-3" /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setCandidates(prev => prev.filter(x => x.id !== c.id));
                        }}
                        className="ml-auto rounded p-1 text-[#787878] hover:text-[#e5484d] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* CENTER: LIVE 9:16 VERTICAL PREVIEW MONITOR */}
        <div className="studio-panel flex flex-col overflow-hidden rounded-lg border border-[#2e3645]">
          <div className="studio-toolbar flex items-center justify-between border-b border-[#2a313f] px-3.5 py-2 text-[12px] font-medium text-[#cbd5e1]">
            <span>Preview · {aspect}</span>
            <span className="font-mono text-[11.5px] text-[#8d98ab]">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          <div className="studio-well flex flex-1 flex-col items-center justify-center gap-4 p-5">
            {activeVideo?.url ? (
              <div
                className={`relative overflow-hidden rounded border border-[#374053] bg-black shadow-[0_14px_40px_rgba(0,0,0,0.85)] ${aspectFrame[aspect]}`}
              >
                <video
                  ref={videoRef}
                  src={activeVideo.url}
                  crossOrigin="anonymous"
                  playsInline
                  onLoadedMetadata={e => setDuration(e.currentTarget.duration || 0)}
                  onTimeUpdate={e => {
                    const t = e.currentTarget.currentTime;
                    setCurrentTime(t);
                    if (activeCandidate && playing && t >= activeCandidate.end) {
                      e.currentTarget.currentTime = activeCandidate.start;
                    }
                  }}
                  className="h-full w-full object-cover"
                  style={{
                    filter: buildVideoFilterCss(activeColorGrade),
                    transform: activeCandidate
                      ? `translateX(${activeCandidate.panX}%) scale(${activeCandidate.zoom / 100})`
                      : undefined
                  }}
                />
                {activeCandidate?.hook && (
                  <div
                    className={`pointer-events-none absolute inset-x-3 flex justify-center text-center ${
                      captionPos === "top"
                        ? "top-5"
                        : captionPos === "center"
                          ? "top-1/2 -translate-y-1/2"
                          : "bottom-6"
                    }`}
                  >
                    <span
                      className={`rounded px-2.5 py-1 font-semibold leading-tight text-white ${
                        captionBg ? "bg-black/80" : "drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                      } ${captionUpper ? "uppercase tracking-wide" : ""}`}
                      style={{ fontSize: `${Math.max(12, Math.round(captionFontSize * 0.72))}px` }}
                    >
                      {activeCandidate.hook}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-20 text-center text-[12.5px] text-[#787878]">
                Upload a video to your project to preview and generate shorts.
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!activeVideo?.url}
                onClick={() => {
                  const v = videoRef.current;
                  if (!v) return;
                  if (playing) {
                    v.pause();
                    setPlaying(false);
                  } else {
                    if (activeCandidate) v.currentTime = activeCandidate.start;
                    v.playbackRate = activeCandidate?.speed || 1;
                    void v.play();
                    setPlaying(true);
                  }
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[#2563eb] px-4 text-[12px] font-medium text-white hover:bg-[#3b82f6] disabled:opacity-40 cursor-pointer"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? "Pause Short" : "Preview Short"}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: REFRAME, CAPTIONS, COLOR & DIRECT 9:16 EXPORT */}
        <div className="studio-panel flex flex-col overflow-hidden rounded-lg border border-[#2e3645]">
          <div className="studio-toolbar border-b border-[#2a313f] px-3.5 py-2.5 text-[12px] font-medium text-white">
            Reframe, Captions & Direct Export
          </div>

          <div className="space-y-4 p-4">
            {activeCandidate ? (
              <>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#8f8f8f]">Clip Title</span>
                  <input
                    type="text"
                    value={activeCandidate.title}
                    onChange={e => updateCandidate(activeCandidate.id, { title: e.target.value })}
                    className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11.5px] text-[#98a2b3]">Caption / Hook Overlay</span>
                  <input
                    type="text"
                    value={activeCandidate.hook}
                    onChange={e => updateCandidate(activeCandidate.id, { hook: e.target.value })}
                    className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2.5 text-[12px] text-white"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#8f8f8f]">In (sec)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={activeCandidate.start}
                      onChange={e =>
                        updateCandidate(activeCandidate.id, { start: Math.max(0, Number(e.target.value)) })
                      }
                      className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11.5px] text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#8f8f8f]">Out (sec)</span>
                    <input
                      type="number"
                      min={activeCandidate.start + 1}
                      step={0.5}
                      value={activeCandidate.end}
                      onChange={e =>
                        updateCandidate(activeCandidate.id, {
                          end: Math.max(activeCandidate.start + 1, Number(e.target.value))
                        })
                      }
                      className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11.5px] text-white"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-[#8f8f8f]">
                    <span>Smart Reframe Pan X</span>
                    <span className="font-mono text-white">{activeCandidate.panX}%</span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={activeCandidate.panX}
                    onChange={e => updateCandidate(activeCandidate.id, { panX: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-[#8f8f8f]">
                    <span>Subject Zoom</span>
                    <span className="font-mono text-white">{activeCandidate.zoom}%</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={220}
                    value={activeCandidate.zoom}
                    onChange={e => updateCandidate(activeCandidate.id, { zoom: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#8f8f8f]">Color Look</span>
                    <select
                      value={activeCandidate.colorPreset}
                      onChange={e => updateCandidate(activeCandidate.id, { colorPreset: e.target.value })}
                      className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 text-[11.5px] text-white"
                    >
                      {Object.keys(COLOR_PRESETS).map(k => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#8f8f8f]">Caption Position</span>
                    <select
                      value={captionPos}
                      onChange={e => setCaptionPos(e.target.value as "bottom" | "center" | "top")}
                      className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 text-[11.5px] text-white"
                    >
                      <option value="bottom">Bottom</option>
                      <option value="center">Center</option>
                      <option value="top">Top</option>
                    </select>
                  </label>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#b8b8b8]">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={captionUpper}
                      onChange={e => setCaptionUpper(e.target.checked)}
                      className="accent-[#3b82f6]"
                    />
                    ALL CAPS
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={captionBg}
                      onChange={e => setCaptionBg(e.target.checked)}
                      className="accent-[#3b82f6]"
                    />
                    Caption Box
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span>Size</span>
                    <input
                      type="number"
                      min={14}
                      max={40}
                      value={captionFontSize}
                      onChange={e => setCaptionFontSize(Number(e.target.value))}
                      className="h-6 w-12 rounded border border-[#343d4f] bg-[#11141a] px-1 font-mono text-white"
                    />
                  </label>
                </div>

                {/* DIRECT BAKED 9:16 RENDER & EXPORT */}
                <div className="space-y-2.5 border-t border-[#2a313f] pt-3">
                  <button
                    type="button"
                    disabled={rendering}
                    onClick={() => void handleExportActiveShort()}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded bg-[#2563eb] text-[12px] font-medium text-white hover:bg-[#3b82f6] disabled:opacity-40 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {rendering
                      ? `Rendering ${renderProgress}%…`
                      : `Render & Export ${aspect} Short`}
                  </button>

                  {rendering && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded bg-[#1d1d1d]">
                        <div
                          className="h-full bg-[#f2f2f2] transition-all"
                          style={{ width: `${renderProgress}%` }}
                        />
                      </div>
                      <div className="font-mono text-[10px] text-[#8a8a8a]">{renderLabel}</div>
                    </div>
                  )}

                  {renderedShort && (
                    <div className="space-y-2 rounded border border-[#374053] bg-[#181c24] p-2.5">
                      <div className="truncate font-mono text-[10.5px] text-white">
                        {renderedShort.filename} ({formatBytes(renderedShort.blob.size)})
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <a
                          href={renderedShort.url}
                          download={renderedShort.filename}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded bg-[#2563eb] text-[11px] font-medium text-white hover:bg-[#3b82f6]"
                        >
                          <Download className="h-3 w-3" /> Download
                        </a>
                        <button
                          type="button"
                          disabled={uploadingShort}
                          onClick={() => void handleSaveShortToProject()}
                          className="studio-keycap inline-flex h-8 items-center justify-center gap-1 rounded text-[11px] text-white disabled:opacity-40 cursor-pointer"
                        >
                          <FolderPlus className="h-3 w-3" />
                          {uploadingShort ? "Saving…" : "Save to Library"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="py-10 text-center text-[12px] text-[#7a7a7a]">
                Select or create a highlight clip to reframe, caption, and export.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
