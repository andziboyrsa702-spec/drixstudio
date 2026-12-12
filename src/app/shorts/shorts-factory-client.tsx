"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Download,
  Film,
  Image as ImageIcon,
  Music2,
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
import { exportToSRT, formatDuration } from "@/lib/timecode";
import { buildTranscriptHighlights, type TranscriptSegment } from "@/lib/shorts-engine";
import {
  buildVideoFilterCss,
  COLOR_PRESETS,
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

export type ShortsFactoryAsset = {
  id: string;
  project_id: string;
  name: string;
  media_type: "image" | "audio";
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
  captions: TranscriptSegment[];
  signals: string[];
  logoAssetId: string;
  musicAssetId: string;
  musicVolume: number;
  logoScale: number;
  logoX: number;
  logoY: number;
  logoOpacity: number;
  renderJobId?: string;
};

export function ShortsFactoryClient({
  projects,
  videos,
  assets,
  initialProjectId
}: {
  projects: { id: string; name: string }[];
  videos: ShortsSourceVideo[];
  assets: ShortsFactoryAsset[];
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
  const [candidateLimit, setCandidateLimit] = useState(10);
  const [candidates, setCandidates] = useState<CandidateShort[]>([]);
  const [candidatesHydrated, setCandidatesHydrated] = useState(false);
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
  const [renderJob, setRenderJob] = useState<{
    id: string;
    status: "queued" | "running" | "succeeded" | "failed" | "cancelled";
    progress: number;
    downloadUrl: string | null;
    errorMessage: string | null;
  } | null>(null);

  const [statusMsg, setStatusMsg] = useState(
    "Scan source audio energy peaks or mark custom highlights to generate and export vertical shorts."
  );

  const activeCandidate = candidates.find(c => c.id === activeCandId) ?? candidates[0] ?? null;

  const activeCaptionCue = activeCandidate?.captions.find(cue =>
    currentTime - activeCandidate.start >= cue.start && currentTime - activeCandidate.start < cue.end
  ) ?? null;
  const activeLogo = assets.find(asset => asset.id === activeCandidate?.logoAssetId && asset.media_type === "image");
  const projectMusicAssets = assets.filter(asset => asset.project_id === projectId && asset.media_type === "audio");
  const projectLogoAssets = assets.filter(asset => asset.project_id === projectId && asset.media_type === "image");

  // Load the saved candidate set whenever the selected project/source changes.
  useEffect(() => {
    if (!projectId || !activeVideo?.id) {
      setCandidates([]);
      setCandidatesHydrated(true);
      return;
    }
    let cancelled = false;
    setCandidatesHydrated(false);
    void fetch(`/api/shorts/clips?projectId=${encodeURIComponent(projectId)}&sourceAssetId=${encodeURIComponent(activeVideo.id)}`)
      .then(async response => {
        const payload = await response.json() as { clips?: Array<Record<string, unknown>>; error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Could not load saved candidates.");
        if (cancelled) return;
        const restored: CandidateShort[] = (payload.clips ?? []).map(row => {
          const settings = row.reframe_config && typeof row.reframe_config === "object"
            ? row.reframe_config as Record<string, unknown> : {};
          return {
            id: String(row.id),
            title: String(row.title ?? "Untitled Short"),
            hook: String(row.hook_text ?? ""),
            start: Number(row.start_seconds ?? 0),
            end: Number(row.end_seconds ?? 0),
            energyScore: Number(row.analysis_score ?? 0),
            status: row.approval_status === "approved" || row.approval_status === "rejected" ? row.approval_status : "pending",
            panX: Number(settings.panX ?? 0),
            zoom: Number(settings.zoom ?? 120),
            speed: Number(settings.speed ?? 1),
            colorPreset: String(settings.colorPreset ?? "Rec.709 Neutral"),
            captions: Array.isArray(row.caption_segments) ? row.caption_segments as TranscriptSegment[] : [],
            signals: Array.isArray(row.analysis_signals) ? row.analysis_signals.map(String) : [],
            logoAssetId: String(settings.logoAssetId ?? ""),
            musicAssetId: String(settings.musicAssetId ?? ""),
            musicVolume: Number(settings.musicVolume ?? 0.24),
            logoScale: Number(settings.logoScale ?? 16),
            logoX: Number(settings.logoX ?? 84),
            logoY: Number(settings.logoY ?? 12),
            logoOpacity: Number(settings.logoOpacity ?? 88),
            renderJobId: typeof row.render_job_id === "string" ? row.render_job_id : undefined
          };
        });
        setCandidates(restored);
        setActiveCandId(restored[0]?.id ?? "");
      })
      .then(() => { if (!cancelled) setCandidatesHydrated(true); })
      .catch(error => {
        if (!cancelled) {
          setCandidatesHydrated(false);
          setStatusMsg(error instanceof Error ? error.message : "Could not load saved candidates; autosave is paused.");
        }
      });
    return () => { cancelled = true; };
  }, [projectId, activeVideo?.id]);

  // Debounced autosave: candidate timing, approval, transcript captions and reframe settings.
  useEffect(() => {
    if (!candidatesHydrated || !projectId || !activeVideo?.id) return;
    const timer = window.setTimeout(() => {
      void fetch("/api/shorts/clips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          sourceAssetId: activeVideo.id,
          clips: candidates.map(candidate => ({
            id: candidate.id,
            title: candidate.title,
            hook: candidate.hook,
            start: candidate.start,
            end: candidate.end,
            score: candidate.energyScore,
            status: candidate.status,
            aspect,
            signals: candidate.signals,
            captions: candidate.captions,
            settings: {
              panX: candidate.panX,
              zoom: candidate.zoom,
              speed: candidate.speed,
              colorPreset: candidate.colorPreset,
              captionStyle: {
                fontSize: captionFontSize,
                position: captionPos,
                background: captionBg,
                uppercase: captionUpper
              },
              logoAssetId: candidate.logoAssetId,
              musicAssetId: candidate.musicAssetId,
              musicVolume: candidate.musicVolume,
              logoScale: candidate.logoScale,
              logoX: candidate.logoX,
              logoY: candidate.logoY,
              logoOpacity: candidate.logoOpacity
            }
          }))
        })
      }).then(async response => {
        if (!response.ok) {
          const payload = await response.json().catch(() => ({})) as { error?: string };
          throw new Error(payload.error ?? "Autosave failed.");
        }
      }).catch(error => setStatusMsg(error instanceof Error ? error.message : "Shorts autosave failed."));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [candidates, candidatesHydrated, projectId, activeVideo?.id, aspect, captionFontSize, captionPos, captionBg, captionUpper]);

  // Restore the selected candidate's last render after a reload.
  useEffect(() => {
    if (!activeCandidate?.renderJobId) {
      setRenderJob(null);
      return;
    }
    let cancelled = false;
    void fetch(`/api/shorts/render?jobId=${encodeURIComponent(activeCandidate.renderJobId)}`, { cache: "no-store" })
      .then(async response => {
        const payload = await response.json() as { job?: typeof renderJob };
        if (!response.ok || !payload.job) return;
        if (!cancelled) {
          setRenderJob(payload.job);
          setRenderProgress(payload.job.progress);
          setRendering(payload.job.status === "queued" || payload.job.status === "running");
        }
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [activeCandidate?.renderJobId]);

  // Poll the real worker job; progress and download links come only from persisted job state.
  useEffect(() => {
    if (!renderJob || !["queued", "running"].includes(renderJob.status)) return;
    let cancelled = false;
    let timer: number | undefined;
    const poll = async () => {
      try {
        const response = await fetch(`/api/shorts/render?jobId=${encodeURIComponent(renderJob.id)}`, { cache: "no-store" });
        const payload = await response.json() as { job?: typeof renderJob; error?: string };
        if (!response.ok || !payload.job) throw new Error(payload.error ?? "Could not read render status.");
        if (cancelled) return;
        setRenderJob(payload.job);
        setRenderProgress(payload.job.progress);
        setRenderLabel(payload.job.status === "succeeded" ? "Render complete" : payload.job.status === "failed" ? "Render failed" : payload.job.status === "running" ? "FFmpeg is rendering" : "Waiting for render worker");
        if (payload.job.status === "succeeded" || payload.job.status === "failed" || payload.job.status === "cancelled") {
          setRendering(false);
          setStatusMsg(payload.job.status === "succeeded" ? "Short rendered successfully. Download the private project export below." : payload.job.errorMessage ?? "Render did not complete.");
        } else {
          timer = window.setTimeout(poll, 2500);
        }
      } catch (error) {
        if (!cancelled) {
          setRenderLabel(error instanceof Error ? error.message : "Render status unavailable");
          timer = window.setTimeout(poll, 5000);
        }
      }
    };
    void poll();
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); };
  }, [renderJob?.id, renderJob?.status]);

  const activeColorGrade = useMemo(() => {
    const presetName = activeCandidate?.colorPreset ?? "Neutral";
    const vals = COLOR_PRESETS[presetName as keyof typeof COLOR_PRESETS] ?? DEFAULT_COLOR_GRADE;
    return { ...DEFAULT_COLOR_GRADE, ...vals, preset: presetName };
  }, [activeCandidate?.colorPreset]);

  // Prefer full-recording speech transcription and transparent semantic heuristics.
  // Audio energy scanning remains a fallback when a transcription provider is unavailable.
  async function scanHighlights() {
    if (!activeVideo?.url || !projectId) return;
    setScanning(true);
    setStatusMsg("Transcribing the full recording and ranking meaningful moments…");
    try {
      const transcriptResponse = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, assetId: activeVideo.id })
      });
      if (transcriptResponse.ok) {
        const transcriptData = await transcriptResponse.json() as { captions?: TranscriptSegment[]; provider?: string };
        const segments = Array.isArray(transcriptData.captions) ? transcriptData.captions : [];
        const ranked = buildTranscriptHighlights(segments, targetLengthSec, candidateLimit);
        if (ranked.length) {
          const generated: CandidateShort[] = ranked.map((candidate, index) => ({
            id: crypto.randomUUID(),
            title: `Clip ${String(index + 1).padStart(2, "0")} · ${candidate.title.replace(/^Highlight · /, "").slice(0, 42)}`,
            hook: candidate.hook,
            start: candidate.start,
            end: candidate.end,
            energyScore: candidate.score,
            status: "pending",
            panX: 0,
            zoom: 125,
            speed: 1,
            colorPreset: "Broadcast Crisp",
            captions: candidate.captions,
            signals: candidate.signals,
            logoAssetId: "",
            musicAssetId: "",
            musicVolume: 0.24,
            logoScale: 16,
            logoX: 84,
            logoY: 12,
            logoOpacity: 88
          }));
          setCandidates(generated);
          setActiveCandId(generated[0]?.id ?? "");
          setStatusMsg(`Analysed ${segments.length} transcript segments with ${transcriptData.provider ?? "speech recognition"}; found ${generated.length} review candidates. Scores show explainable transcript signals, not guaranteed virality.`);
          return;
        }
        setStatusMsg("Transcription returned no usable speech segments. Falling back to audio-energy analysis…");
      } else {
        const failure = await transcriptResponse.json().catch(() => ({})) as { error?: string };
        setStatusMsg(`Speech analysis unavailable: ${failure.error ?? "provider unavailable"}. Falling back to audio-energy analysis…`);
      }

      const res = await fetch(activeVideo.url);
      if (!res.ok) throw new Error(`Source download failed (HTTP ${res.status}).`);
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
      const maxRms = Math.max(...windows.map(window => window.rms), 0.0001);
      const top = [...windows].sort((a, b) => b.rms - a.rms).slice(0, candidateLimit).sort((a, b) => a.start - b.start);
      const generated: CandidateShort[] = top.map((window, index) => ({
        id: crypto.randomUUID(),
        title: `Audio Highlight ${String(index + 1).padStart(2, "0")}`,
        hook: "",
        start: Number(window.start.toFixed(1)),
        end: Number(window.end.toFixed(1)),
        energyScore: Math.round((window.rms / maxRms) * 100),
        status: "pending",
        panX: 0,
        zoom: 125,
        speed: 1,
        colorPreset: "Broadcast Crisp",
        captions: [],
        signals: ["Audio energy peak"],
        logoAssetId: "",
        musicAssetId: "",
        musicVolume: 0.24,
        logoScale: 16,
        logoX: 84,
        logoY: 12,
        logoOpacity: 88
      }));
      setCandidates(generated);
      setActiveCandId(generated[0]?.id ?? "");
      setStatusMsg(`Found ${generated.length} high-energy moments. These are audio-only suggestions; review boundaries and add captions before rendering.`);
    } catch (err) {
      setStatusMsg(`Analysis failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setScanning(false);
    }
  }

  function addManualClip() {
    if (duration > 0 && duration < 3) { setStatusMsg("This source is too short to create a Short."); return; }
    const start = Number(Math.min(currentTime, Math.max(0, duration - 3)).toFixed(1));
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
      colorPreset: "Rec.709 Neutral",
      captions: [],
      signals: ["Manual marker"],
      logoAssetId: "",
      musicAssetId: "",
      musicVolume: 0.24,
      logoScale: 16,
      logoX: 84,
      logoY: 12,
      logoOpacity: 88
    };
    setCandidates(prev => [...prev, clip]);
    setActiveCandId(clip.id);
    setStatusMsg(`Marked ${clip.title} (${formatDuration(clip.start)} → ${formatDuration(clip.end)})`);
  }

  function updateCandidate(id: string, patch: Partial<CandidateShort>) {
    setCandidates(prev => prev.map(c => (c.id === id ? { ...c, ...patch } : c)));
  }

  // Queue approved candidate renders on the dedicated FFmpeg worker.
  async function handleExportActiveShort() {
    if (!activeCandidate || !projectId || rendering) return;
    if (activeCandidate.status !== "approved") {
      setStatusMsg("Approve this candidate before sending it to the render worker.");
      return;
    }
    setRendering(true);
    setRenderProgress(0);
    setRenderLabel("Submitting render job…");
    setRenderJob(null);
    try {
      const response = await fetch("/api/shorts/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, clipId: activeCandidate.id })
      });
      const payload = await response.json() as { job?: { id: string; status: "queued" | "running" }; error?: string };
      if (!response.ok || !payload.job) throw new Error(payload.error ?? "Could not queue the Short.");
      setRenderJob({
        id: payload.job.id,
        status: payload.job.status,
        progress: 0,
        downloadUrl: null,
        errorMessage: null
      });
      updateCandidate(activeCandidate.id, { renderJobId: payload.job.id });
      setStatusMsg("Short queued on the DRIX FFmpeg render worker. You can continue editing other candidates.");
    } catch (err) {
      setRendering(false);
      setStatusMsg(`Render queue failed: ${err instanceof Error ? err.message : "Unknown error"}`);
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
              const nextProjectId = e.target.value;
              setProjectId(nextProjectId);
              setSourceAssetId(videos.find(video => video.project_id === nextProjectId && video.url)?.id ?? "");
              setCandidates([]);
              setCandidatesHydrated(false);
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
            onChange={e => {
              setSourceAssetId(e.target.value);
              setCandidates([]);
              setCandidatesHydrated(false);
            }}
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

          <label className="flex h-8 items-center gap-1.5 rounded border border-[#374053] bg-[#11141a] px-2 text-[10px] text-[#aab3c2]">
            LENGTH
            <input type="number" min={10} max={180} step={5} value={targetLengthSec}
              onChange={e => setTargetLengthSec(Math.max(10, Math.min(180, Number(e.target.value) || 30)))}
              className="w-12 bg-transparent text-right font-mono text-[11.5px] text-white outline-none" />
            SEC
          </label>
          <label className="flex h-8 items-center gap-1.5 rounded border border-[#374053] bg-[#11141a] px-2 text-[10px] text-[#aab3c2]">
            CANDIDATES
            <select value={candidateLimit} onChange={e => setCandidateLimit(Number(e.target.value))}
              className="bg-transparent font-mono text-[11.5px] text-white outline-none">
              <option value={5}>5</option><option value={10}>10</option><option value={20}>20</option>
            </select>
          </label>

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
                        {c.energyScore}% SCORE
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10.5px] text-[#8a8a8a]">
                      <span>
                        {formatDuration(c.start)} → {formatDuration(c.end)}
                      </span>
                      <span>{(c.end - c.start).toFixed(1)}s</span>
                    </div>
                    {c.signals.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {c.signals.map(signal => (
                          <span key={signal} className="rounded bg-[#202a39] px-1.5 py-0.5 text-[9.5px] text-[#a9c5ef]">{signal}</span>
                        ))}
                      </div>
                    )}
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
                {(activeCaptionCue?.text || (!activeCandidate?.captions.length ? activeCandidate?.hook : "")) && (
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
                      {activeCaptionCue?.text ?? activeCandidate.hook}
                    </span>
                  </div>
                )}
                {activeLogo?.url && (
                  <img
                    src={activeLogo.url}
                    alt="Selected brand logo"
                    className="pointer-events-none absolute z-10 max-h-[24%] max-w-[40%] object-contain"
                    style={{
                      left: `${activeCandidate?.logoX ?? 84}%`,
                      top: `${activeCandidate?.logoY ?? 12}%`,
                      width: `${activeCandidate?.logoScale ?? 16}%`,
                      opacity: (activeCandidate?.logoOpacity ?? 88) / 100,
                      transform: "translate(-50%, -50%)"
                    }}
                  />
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

                {activeCandidate.captions.length > 0 && (
                  <div className="space-y-2 rounded border border-[#30394a] bg-[#151a22] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#cbd5e1]">Transcript captions ({activeCandidate.captions.length})</span>
                      <a
                        href={`data:text/plain;charset=utf-8,${encodeURIComponent(exportToSRT(activeCandidate.captions))}`}
                        download={`${activeCandidate.title.replace(/[^a-z0-9-_]+/gi, "-")}.srt`}
                        className="text-[10px] text-[#93c5fd] hover:text-white"
                      >Export SRT</a>
                    </div>
                    <div className="max-h-44 space-y-2 overflow-y-auto">
                      {activeCandidate.captions.map((cue, index) => (
                        <label key={cue.id} className="block space-y-1">
                          <span className="text-[9.5px] text-[#7f8da3]">{cue.speaker || "Speaker"} · {formatDuration(cue.start)}</span>
                          <textarea
                            rows={2}
                            value={cue.text}
                            onChange={e => updateCandidate(activeCandidate.id, {
                              captions: activeCandidate.captions.map((item, cueIndex) => cueIndex === index ? { ...item, text: e.target.value } : item)
                            })}
                            className="w-full resize-y rounded border border-[#343d4f] bg-[#0e1218] px-2 py-1.5 text-[11px] text-white"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}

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

                <div className="space-y-3 rounded border border-[#30394a] bg-[#151a22] p-2.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#cbd5e1]">
                    <ImageIcon className="h-3.5 w-3.5" /> Brand & soundtrack
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-[#8f8f8f]">Logo / watermark</span>
                    <select value={activeCandidate.logoAssetId}
                      onChange={e => updateCandidate(activeCandidate.id, { logoAssetId: e.target.value })}
                      className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 text-[11px] text-white">
                      <option value="">No logo overlay</option>
                      {projectLogoAssets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
                    </select>
                  </label>
                  {activeCandidate.logoAssetId && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1 text-[9.5px] text-[#8f8f8f]">Logo size · {activeCandidate.logoScale}%
                        <input type="range" min={5} max={40} value={activeCandidate.logoScale}
                          onChange={e => updateCandidate(activeCandidate.id, { logoScale: Number(e.target.value) })} className="studio-slider w-full" />
                      </label>
                      <label className="space-y-1 text-[9.5px] text-[#8f8f8f]">Opacity · {activeCandidate.logoOpacity}%
                        <input type="range" min={5} max={100} value={activeCandidate.logoOpacity}
                          onChange={e => updateCandidate(activeCandidate.id, { logoOpacity: Number(e.target.value) })} className="studio-slider w-full" />
                      </label>
                      <label className="space-y-1 text-[9.5px] text-[#8f8f8f]">Horizontal · {activeCandidate.logoX}%
                        <input type="range" min={0} max={100} value={activeCandidate.logoX}
                          onChange={e => updateCandidate(activeCandidate.id, { logoX: Number(e.target.value) })} className="studio-slider w-full" />
                      </label>
                      <label className="space-y-1 text-[9.5px] text-[#8f8f8f]">Vertical · {activeCandidate.logoY}%
                        <input type="range" min={0} max={100} value={activeCandidate.logoY}
                          onChange={e => updateCandidate(activeCandidate.id, { logoY: Number(e.target.value) })} className="studio-slider w-full" />
                      </label>
                    </div>
                  )}
                  <label className="block space-y-1">
                    <span className="flex items-center gap-1 text-[10px] text-[#8f8f8f]"><Music2 className="h-3 w-3" /> Background music</span>
                    <select value={activeCandidate.musicAssetId}
                      onChange={e => updateCandidate(activeCandidate.id, { musicAssetId: e.target.value })}
                      className="h-8 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 text-[11px] text-white">
                      <option value="">Original audio only</option>
                      {projectMusicAssets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
                    </select>
                  </label>
                  {activeCandidate.musicAssetId && (
                    <label className="block space-y-1 text-[9.5px] text-[#8f8f8f]">Music level · {Math.round(activeCandidate.musicVolume * 100)}%
                      <input type="range" min={0} max={100} value={Math.round(activeCandidate.musicVolume * 100)}
                        onChange={e => updateCandidate(activeCandidate.id, { musicVolume: Number(e.target.value) / 100 })} className="studio-slider w-full" />
                      <span className="block text-[9px] text-[#6f7c90]">Music is mixed as a separate track; worker ducking is currently a fixed attenuation.</span>
                    </label>
                  )}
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
                    disabled={rendering || activeCandidate.status !== "approved"}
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

                  {renderJob && (
                    <div className="space-y-2 rounded border border-[#374053] bg-[#181c24] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-semibold uppercase tracking-wide text-white">Worker render</span>
                        <span className="font-mono text-[10px] text-[#a9c5ef]">{renderJob.status} · {renderJob.progress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded bg-[#242b36]">
                        <div className="h-full bg-[#3b82f6] transition-all" style={{ width: `${renderJob.progress}%` }} />
                      </div>
                      {renderJob.status === "succeeded" && renderJob.downloadUrl && (
                        <a
                          href={renderJob.downloadUrl}
                          download
                          className="inline-flex h-8 w-full items-center justify-center gap-1 rounded bg-[#2563eb] text-[11px] font-medium text-white hover:bg-[#3b82f6]"
                        >
                          <Download className="h-3 w-3" /> Download rendered MP4
                        </a>
                      )}
                      {renderJob.status === "failed" && (
                        <p className="text-[10px] text-[#fca5a5]">{renderJob.errorMessage ?? "The render failed."}</p>
                      )}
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
