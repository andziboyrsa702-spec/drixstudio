"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  CheckCheck,
  Copy,
  Download,
  Eye,
  Film,
  Image as ImageIcon,
  Music2,
  Pause,
  Play,
  Plus,
  Scissors,
  Trash2,
  Upload,
  SlidersHorizontal,
  X
} from "lucide-react";
import { ShortsPremiumDesk } from "./shorts-premium-desk";
import {normalizeProduction,clipRanges,sourceToEditedTime,remapCaptions,type ShortsProductionConfig} from "@/lib/shorts-production";
import {interpolateFaceTrack,type FaceTrackKeyframe} from "@/lib/shorts-editorial-engine";
import { ShortsProWorkbench } from "./shorts-pro-workbench";
import { createClient } from "@/lib/supabase/client";
import { exportToSRT, formatDuration } from "@/lib/timecode";
import { buildPodcastVtt, type PodcastCaptionStyle } from "@/lib/podcast-engine";
import {
  buildSocialPostPackage,
  buildTranscriptHighlights,
  faceCenterToPanX,
  type TranscriptSegment
} from "@/lib/shorts-engine";
import {
  buildAntiScrollBeats,
  buildColdOpenSegments,
  scoreOpeningHook,
  type AntiScrollIntensity,
  type ShortsSeriesPreset
} from "@/lib/shorts-pro-engine";
import {
  ShortsProLabPanel,
  type CoverPickResult,
  type HookVariant,
  type TranslatedPack
} from "@/components/shorts/shorts-pro-lab";
import {
  buildVideoFilterCss,
  COLOR_PRESETS,
  DEFAULT_COLOR_GRADE,
  type AspectRatio
} from "@/lib/types";

export type ShortsSourceVideo = {
  id: string;
  project_id: string;
  name: string;
  url: string | null;
  sizeBytes?: number | null;
  mimeType?: string;
  durationSec?:number;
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
  production?:ShortsProductionConfig;
  dubAssetId?:string;
  faceBox?: { cx: number; cy: number; w: number; h: number } | null;
  renderJobId?: string;
};

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function captureFrameDataUrl(videoEl: HTMLVideoElement): Promise<string> {
  const canvas = document.createElement("canvas");
  const maxW = 640;
  const vw = videoEl.videoWidth || 640;
  const vh = videoEl.videoHeight || 360;
  const scale = Math.min(1, maxW / vw);
  canvas.width = Math.max(160, Math.round(vw * scale));
  canvas.height = Math.max(90, Math.round(vh * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.78);
}

export function ShortsFactoryClient({
  projects,
  videos: initialVideos,
  assets,
  initialProjectId,
  userId
}: {
  projects: { id: string; name: string }[];
  videos: ShortsSourceVideo[];
  assets: ShortsFactoryAsset[];
  initialProjectId?: string;
  userId?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const [extraAudio,setExtraAudio]=useState<ShortsFactoryAsset[]>([]);
  const [fullTranscript,setFullTranscript]=useState<TranscriptSegment[]>([]);
  const [tracking,setTracking]=useState(false),[dubbing,setDubbing]=useState(false);
  const [saving,setSaving]=useState(false);const saveChain=useRef<Promise<void>>(Promise.resolve());
  const brollRef=useRef<HTMLVideoElement>(null),dubRef=useRef<HTMLAudioElement>(null);
  const [videos, setVideos] = useState<ShortsSourceVideo[]>(initialVideos);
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
  const [uploading, setUploading] = useState(false);
  const [reframing, setReframing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);

  // Caption & Karaoke Styling
  const [captionPos, setCaptionPos] = useState<"bottom" | "center" | "top">("bottom");
  const [captionUpper, setCaptionUpper] = useState(true);
  const [captionBg, setCaptionBg] = useState(true);
  const [captionFontSize, setCaptionFontSize] = useState(22);
  const [karaokeStyle, setKaraokeStyle] = useState<PodcastCaptionStyle>("yellow");
  const [denoiseEnabled, setDenoiseEnabled] = useState(true);
  const [duckMusicEnabled, setDuckMusicEnabled] = useState(true);

  // Shock-the-World Pro Lab state
  const [rightTab, setRightTab] = useState<"reframe" | "hooks" | "global" | "brand">("reframe");
  const [antiScroll, setAntiScroll] = useState<AntiScrollIntensity>("subtle");
  const [splitWave, setSplitWave] = useState(false);
  const [loopEnd, setLoopEnd] = useState(false);
  const [hookVariants, setHookVariants] = useState<HookVariant[]>([]);
  const [generatingHooks, setGeneratingHooks] = useState(false);
  const [selectedLang, setSelectedLang] = useState("Spanish");
  const [translating, setTranslating] = useState(false);
  const [translatedClipId,setTranslatedClipId]=useState("");
  const [translatedPack, setTranslatedPack] = useState<TranslatedPack | null>(null);
  const [pickingCover, setPickingCover] = useState(false);
  const [coverResult, setCoverResult] = useState<CoverPickResult | null>(null);
  const [seriesPresets, setSeriesPresets] = useState<ShortsSeriesPreset[]>([]);
  const [presetName, setPresetName] = useState("");

  // Instant FFmpeg export state + batch queue
  const [instantExporting, setInstantExporting] = useState(false);
  const [batchStatus, setBatchStatus] = useState("");
  const [saveExportToLibrary, setSaveExportToLibrary] = useState(false);

  // Durable worker render state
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
    "Pick or upload a video, click Auto-Detect Highlights, auto-reframe to the speaker's face, and export instant 9:16 karaoke MP4s."
  );

  useEffect(() => {
    setVideos(initialVideos);
  }, [initialVideos]);

  // Load saved Series Identity DNA presets
  useEffect(() => {
    try {
      const raw = localStorage.getItem("drix_shorts_series_presets_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as ShortsSeriesPreset[];
        if (Array.isArray(parsed)) setSeriesPresets(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("drix_shorts_series_presets_v1", JSON.stringify(seriesPresets));
    } catch {
      // ignore
    }
  }, [seriesPresets]);

  const activeCandidate = candidates.find(c => c.id === activeCandId) ?? candidates[0] ?? null;

  const activeCaptionCue = activeCandidate?.captions.find(cue =>
    currentTime - activeCandidate.start >= cue.start && currentTime - activeCandidate.start < cue.end
  ) ?? null;
  const activeLogo = assets.find(asset => asset.id === activeCandidate?.logoAssetId && asset.media_type === "image");
  const projectMusicAssets = [...assets,...extraAudio].filter(asset => asset.project_id === projectId && asset.media_type === "audio");
  const projectLogoAssets = assets.filter(asset => asset.project_id === projectId && asset.media_type === "image");
  const approvedCandidates = candidates.filter(c => c.status === "approved");

  // Load saved candidates whenever project/source changes
  useEffect(() => {
    if (!projectId || !activeVideo?.id) {
      setCandidates([]);
      setCandidatesHydrated(true);
      return;
    }
    let cancelled = false;
    setFullTranscript([]);setCandidatesHydrated(false);
    void fetch(`/api/shorts/clips?projectId=${encodeURIComponent(projectId)}&sourceAssetId=${encodeURIComponent(activeVideo.id)}`)
      .then(async response => {
        const payload = await response.json() as { clips?: Array<Record<string, unknown>>; error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Could not load saved candidates.");
        if (cancelled) return;
        const firstRow = payload.clips?.[0];
        if (firstRow && ["9:16", "4:5", "1:1", "16:9"].includes(String(firstRow.aspect_ratio))) {
          setAspect(firstRow.aspect_ratio as AspectRatio);
        }
        if (firstRow?.reframe_config && typeof firstRow.reframe_config === "object") {
          const firstSettings = firstRow.reframe_config as Record<string, unknown>;
          const style = firstSettings.captionStyle && typeof firstSettings.captionStyle === "object"
            ? firstSettings.captionStyle as Record<string, unknown> : {};
          if (style.position === "top" || style.position === "center" || style.position === "bottom") setCaptionPos(style.position);
          if (typeof style.background === "boolean") setCaptionBg(style.background);
          if (typeof style.uppercase === "boolean") setCaptionUpper(style.uppercase);
          const prod=normalizeProduction(firstSettings.production,Number(firstRow.end_seconds)-Number(firstRow.start_seconds));
          if(prod.karaoke!=="underline")setKaraokeStyle(prod.karaoke);setAntiScroll(prod.antiScroll??"off");setSplitWave(!!prod.splitWave);setLoopEnd(!!prod.loopEnd);setDenoiseEnabled(!!prod.denoise);setDuckMusicEnabled(prod.duckMusic!==false);
          if (typeof style.fontSize === "number") setCaptionFontSize(Math.max(14, Math.min(48, style.fontSize)));
        }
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
            production:normalizeProduction(settings.production,Number(row.end_seconds)-Number(row.start_seconds)),
            dubAssetId:String(settings.dubAssetId??""),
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
          setStatusMsg(error instanceof Error ? error.message : "Could not load saved candidates; autosave paused.");
        }
      });
    return () => { cancelled = true; };
  }, [projectId, activeVideo?.id]);

  function persistCandidates():Promise<void>{
    if(!projectId||!activeVideo?.id||!candidatesHydrated)return Promise.reject(Error("Wait for the saved clip session to load."));
    const payload=JSON.stringify({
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
              captionStyle: { fontSize: captionFontSize, position: captionPos, background: captionBg, uppercase: captionUpper },
              logoAssetId: candidate.logoAssetId,
              musicAssetId: candidate.musicAssetId,
              musicVolume: candidate.musicVolume,
              logoScale: candidate.logoScale,
              logoX: candidate.logoX,
              logoY: candidate.logoY,
              logoOpacity: candidate.logoOpacity,
              production:{...normalizeProduction(candidate.production,candidate.end-candidate.start),karaoke:karaokeStyle,antiScroll,splitWave,loopEnd,denoise:denoiseEnabled,duckMusic:duckMusicEnabled},dubAssetId:candidate.dubAssetId??""
            }
          }))
        });
    const run=saveChain.current.catch(()=>{}).then(async()=>{
      setSaving(true);
      try{const res=await fetch("/api/shorts/clips",{method:"POST",headers:{"Content-Type":"application/json"},body:payload});const result=await res.json();if(!res.ok)throw Error(result.error||"Candidate save failed");}
      finally{setSaving(false);}
    });saveChain.current=run;return run;
  }
  useEffect(()=>{
    if(!candidatesHydrated||!projectId||!activeVideo?.id)return;
    const timer=window.setTimeout(()=>void persistCandidates().catch(e=>setStatusMsg("Save failed: "+String(e))),800);
    return ()=>window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[candidates,candidatesHydrated,projectId,activeVideo?.id,aspect,captionFontSize,captionPos,captionBg,captionUpper,karaokeStyle,antiScroll,splitWave,loopEnd,denoiseEnabled,duckMusicEnabled]);

  // Restore worker render job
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
        setRenderLabel(payload.job.status === "succeeded" ? "Worker render complete" : payload.job.status === "failed" ? "Render failed" : "Worker rendering…");
        if (["succeeded", "failed", "cancelled"].includes(payload.job.status)) {
          setRendering(false);
        } else {
          timer = window.setTimeout(poll, 2500);
        }
      } catch {
        if (!cancelled) timer = window.setTimeout(poll, 5000);
      }
    };
    void poll();
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); };
  }, [renderJob?.id, renderJob?.status]);

  const activeColorGrade = useMemo(() => {
    const presetName = activeCandidate?.colorPreset ?? "Rec.709 Neutral";
    const vals = COLOR_PRESETS[presetName as keyof typeof COLOR_PRESETS] ?? DEFAULT_COLOR_GRADE;
    return { ...DEFAULT_COLOR_GRADE, ...vals, preset: presetName };
  }, [activeCandidate?.colorPreset]);

  function updateCandidate(id: string, patch: Partial<CandidateShort>) {
    setCandidates(prev => prev.map(c => (c.id === id ? { ...c, ...patch, ...(!("dubAssetId" in patch)&&(patch.start!==undefined||patch.end!==undefined||patch.speed!==undefined||patch.production?.keepRanges!==undefined&&JSON.stringify(patch.production.keepRanges)!==JSON.stringify(c.production?.keepRanges))?{dubAssetId:""}:{}) } : c)));
  }

  // Direct quick upload inside Shorts Factory
  async function handleQuickUpload(file: File | null) {
    if (!file || !projectId) return;
    setUploading(true);
    setStatusMsg(`Uploading "${file.name}" to project…`);
    try {
      if(candidatesHydrated&&activeVideo) await persistCandidates();
      const supabase = createClient();
      let uid = userId;
      if (!uid) {
        const { data: { user } } = await supabase.auth.getUser();
        uid = user?.id;
      }
      if (!uid) throw new Error("Sign in required to upload media.");
      const safeName = file.name.replace(/[^\w.\- ()]+/g, "_");
      const objectPath = `${projectId}/${makeId()}-${safeName}`;
      const mimeType = file.type || "video/mp4";
      const durationSec = await new Promise<number>(resolve => {
        const probe = document.createElement("video");
        const url = URL.createObjectURL(file);
        let settled = false;
        const finish = (seconds: number) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          probe.removeAttribute("src");
          probe.load();
          URL.revokeObjectURL(url);
          resolve(Number.isFinite(seconds) && seconds > 0 ? seconds : 0);
        };
        const timer = setTimeout(() => finish(0), 5000);
        probe.preload = "metadata";
        probe.onloadedmetadata = () => finish(probe.duration);
        probe.onerror = () => finish(0);
        probe.src = url;
      });
      const { error: upErr } = await supabase.storage.from("project-media").upload(objectPath, file, { contentType: mimeType, upsert: false });
      if (upErr) throw upErr;
      const { data: inserted, error: dbErr } = await supabase
        .from("media_assets")
        .insert({
          project_id: projectId,
          uploaded_by: uid,
          bucket_id: "project-media",
          object_path: objectPath,
          original_filename: file.name,
          media_type: "video",
          mime_type: mimeType,
          size_bytes: file.size,
          duration_ms: durationSec ? Math.round(durationSec * 1000) : null,
          metadata: { folder: "Shorts" }
        })
        .select("id")
        .single();
      if (dbErr) throw dbErr;
      const { data: signed } = await supabase.storage.from("project-media").createSignedUrl(objectPath, 3600);
      const newVideo: ShortsSourceVideo = {
        id: inserted.id,
        project_id: projectId,
        name: file.name,
        url: signed?.signedUrl ?? null,
        sizeBytes: file.size,
        durationSec,
        mimeType
      };
      setVideos(prev => [newVideo, ...prev]);
      setSourceAssetId(newVideo.id);
      setCandidates([]);
      setCandidatesHydrated(false);setStatusMsg(`Uploaded "${file.name}"! Click Auto-Detect Highlights to scan it.`);
    } catch (err) {
      setStatusMsg(`Upload failed: ${err instanceof Error ? err.message : "Storage error"}`);
    } finally {
      setUploading(false);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  }

  // Highlight scanner with automatic FFmpeg audio extraction for videos > 20 MB
  async function scanHighlights() {
    if (!activeVideo?.url || !projectId) return;
    setScanning(true);
    try {
      const isLarge = typeof activeVideo.sizeBytes === "number" && activeVideo.sizeBytes > 20 * 1024 * 1024;
      const total = duration || activeVideo.durationSec || 0;
      const transcriptData: { captions?: TranscriptSegment[]; provider?: string } = { captions: [] };
      if (total > 7200) throw new Error("Long-recording scan currently supports up to two hours. Split this source into smaller recordings.");
      if (isLarge || total > 480) {
        if (!total) throw new Error("Wait for the video metadata to load before scanning a large recording.");
        const count = Math.ceil(total / 480);
        const merged: TranscriptSegment[] = [];
        for (let i = 0; i < count; i++) {
          const start = i * 480, length = Math.min(480, total - start);
          setStatusMsg(`Extracting audio section ${i + 1}/${count}…`);
          const extRes = await fetch("/api/podcast/extract-audio", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId, assetId: activeVideo.id, startSeconds: start, durationSeconds: length })
          });
          if (!extRes.ok) throw new Error(`Audio extraction failed at section ${i + 1}/${count}.`);
          const fd = new FormData();
          fd.append("projectId", projectId);
          fd.append("durationSeconds", String(Math.max(1, Math.ceil(length))));
          fd.append("file", await extRes.blob(), "shorts-source.mp3");
          setStatusMsg(`Transcribing section ${i + 1}/${count}…`);
          const response = await fetch("/api/transcribe", { method: "POST", body: fd });
          if (!response.ok) throw new Error(`Transcription failed at section ${i + 1}/${count}. Retry to scan the complete recording.`);
          const data = await response.json() as { captions?: TranscriptSegment[]; provider?: string };
          transcriptData.provider = data.provider;
          for (const cue of data.captions ?? []) {
            merged.push({ ...cue, id: `${i}-${cue.id}`, start: cue.start + start, end: cue.end + start,
              words: cue.words?.map(w => ({ ...w, start: w.start + start, end: w.end + start })) });
          }
        }
        transcriptData.captions = merged;
      } else {
        setStatusMsg("Transcribing full recording and ranking highlight moments…");
        const response = await fetch("/api/transcribe", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, assetId: activeVideo.id })
        });
        if (response.ok) Object.assign(transcriptData, await response.json());
      }
      {
        const segments = Array.isArray(transcriptData.captions) ? transcriptData.captions : [];
        setFullTranscript(segments);
        const ranked = buildTranscriptHighlights(segments, targetLengthSec, candidateLimit);
        if (ranked.length) {
          const generated: CandidateShort[] = ranked.map((candidate, index) => ({
            id: makeId(),
            title: `Clip ${String(index + 1).padStart(2, "0")} · ${candidate.title.replace(/^Highlight · /, "").slice(0, 40)}`,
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
            musicVolume: 0.22,
            logoScale: 16,
            logoX: 84,
            logoY: 12,
            logoOpacity: 88
          }));
          setCandidates(generated);
          setActiveCandId(generated[0]?.id ?? "");
          setStatusMsg(`Found ${generated.length} ranked highlight clips with word-level karaoke captions (${transcriptData.provider ?? "DRIX AI"}).`);
          return;
        }
      }

      setStatusMsg("Speech transcription unavailable — falling back to audio-energy peak detection…");
      const res = await fetch(activeVideo.url);
      if (!res.ok) throw new Error(`Source download failed (HTTP ${res.status}).`);
      const ab = await res.arrayBuffer();
      if (ab.byteLength > 150 * 1024 * 1024) throw new Error("Source exceeds 150 MB browser fallback limit.");
      const ctx = new AudioContext();
      let decoded: AudioBuffer;
      try {
        decoded = await ctx.decodeAudioData(ab);
      } finally {
        await ctx.close().catch(() => undefined);
      }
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
        for (let i = sIdx; i < eIdx; i += stride) { sumSq += data[i] * data[i]; count += 1; }
        windows.push({ start, end, rms: Math.sqrt(sumSq / Math.max(1, count)) });
      }
      const maxRms = Math.max(...windows.map(w => w.rms), 0.0001);
      const top = [...windows].sort((a, b) => b.rms - a.rms).slice(0, candidateLimit).sort((a, b) => a.start - b.start);
      const generated: CandidateShort[] = top.map((w, idx) => ({
        id: makeId(),
        title: `Audio Peak ${String(idx + 1).padStart(2, "0")}`,
        hook: "",
        start: Number(w.start.toFixed(1)),
        end: Number(w.end.toFixed(1)),
        energyScore: Math.round((w.rms / maxRms) * 100),
        status: "pending",
        panX: 0,
        zoom: 125,
        speed: 1,
        colorPreset: "Broadcast Crisp",
        captions: [],
        signals: ["Audio energy peak"],
        logoAssetId: "",
        musicAssetId: "",
        musicVolume: 0.22,
        logoScale: 16,
        logoX: 84,
        logoY: 12,
        logoOpacity: 88
      }));
      setCandidates(generated);
      setActiveCandId(generated[0]?.id ?? "");
      setStatusMsg(`Found ${generated.length} high-energy moments.`);
    } catch (err) {
      setStatusMsg(`Analysis failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setScanning(false);
    }
  }

  // 1-Click AI Face Auto-Reframe using Gemini Vision (+ local FaceDetector fallback)
  async function handleAutoReframeFace() {
    if (!activeCandidate || !videoRef.current) return;
    setReframing(true);
    setStatusMsg("Detecting speaker position to lock vertical framing…");
    try {
      const dataUrl = await captureFrameDataUrl(videoRef.current);
      const res = await fetch("/api/podcast/ai-director", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "detect-speaker-faces",
          frames: [{ frameIndex: 0, timeSec: videoRef.current.currentTime || activeCandidate.start, imageDataUrl: dataUrl }],
          speakerHint: activeCandidate.title
        })
      });
      if (res.ok) {
        const data = await res.json() as { faces?: Array<{ cx: number; cy: number; w: number; h: number; speakingScore: number }> };
        const best = [...(data.faces ?? [])].sort((a, b) => b.speakingScore - a.speakingScore)[0];
        if (best) {
          const panX = faceCenterToPanX(best.cx);
          updateCandidate(activeCandidate.id, {
            panX,
            zoom: 125,
            faceBox: { cx: best.cx, cy: best.cy, w: best.w, h: best.h }
          });
          setStatusMsg(`Speaker face locked (Pan X: ${panX}% · Zoom: 125%). Ready for vertical export.`);
          return;
        }
      }
      setStatusMsg("Could not detect a face automatically — adjust Pan X manually.");
    } catch (err) {
      setStatusMsg(`Face auto-reframe unavailable: ${err instanceof Error ? err.message : "CORS restricted"}`);
    } finally {
      setReframing(false);
    }
  }

  const antiScrollBeats = useMemo(() => {
    if (!activeCandidate) return [];
    const dur = Math.max(2, activeCandidate.end - activeCandidate.start);
    return buildAntiScrollBeats(dur, activeCandidate.captions, antiScroll);
  }, [activeCandidate, antiScroll]);

  const hookAnalysis = useMemo(() => {
    if (!activeCandidate) return { score: 0, notes: ["Select a clip to score its 2-second opening hook."] };
    const firstDur = activeCandidate.captions[0]
      ? Math.max(0.5, activeCandidate.captions[0].end - activeCandidate.captions[0].start)
      : 4;
    return scoreOpeningHook(activeCandidate.hook, firstDur, Boolean(activeCandidate.faceBox || activeCandidate.panX !== 0));
  }, [activeCandidate]);

  // Instant Server-Side FFmpeg Export (supports overrides for cold-open hooks & translated packs!)
  async function handleInstantExportShort(
    clip: CandidateShort,
    override?: {
      customSegments?: Array<{ assetId: string; startSec: number; endSec: number; label: string; face?: { cx: number; cy: number; w: number; h: number } | null }>;
      customCaptions?: Array<{ start: number; end: number; speaker?: string; text: string; words?: Array<{ word: string; start: number; end: number }> }>;
      projectNameOverride?: string;
    }
  ) {
    if (!projectId || !activeVideo) return;
    if(clip.status!=="approved"){setStatusMsg("Approve the candidate before export.");return;}
    if(!override){await queueCandidate(clip);return;}
    if(aspect==="4:5"||aspect==="1:1"){setStatusMsg("Specialized variants support 9:16 or 16:9. Use the unified worker for other aspect ratios.");return;}
    setInstantExporting(true);
    setStatusMsg(`Rendering "${override?.projectNameOverride || clip.title}" (${aspect}${antiScroll !== "off" ? ` · Anti-Scroll ${antiScroll}` : ""}${splitWave ? " · Split Wave" : ""} · -14 LUFS)…`);
    try {
      await persistCandidates();
      const exportAspect: "9:16" | "16:9" = aspect === "16:9" ? "16:9" : "9:16";
      const faceVal = clip.faceBox ?? (clip.panX !== 0 ? { cx: Math.max(0.08, Math.min(0.92, 0.5 - clip.panX / 80)), cy: 0.36, w: 0.22, h: 0.32 } : null);
      const segments = override?.customSegments ?? [
        {
          assetId: activeVideo.id,
          startSec: Math.max(0, clip.start),
          endSec: Math.max(clip.start + 1, clip.end),
          label: clip.title,
          face: faceVal
        }
      ];
      const captionsToUse = override?.customCaptions ?? (
        clip.captions.length > 0
          ? clip.captions.map(c => ({ start: c.start, end: c.end, text: c.text, speaker: c.speaker, ...(c.words ? { words: c.words } : {}) }))
          : clip.hook.trim()
            ? [{ start: 0, end: Math.max(2, Math.min(5, clip.end - clip.start)), text: clip.hook.trim() }]
            : []
      );
      const beats = buildAntiScrollBeats(Math.max(2, clip.end - clip.start), captionsToUse, antiScroll);

      const res = await fetch("/api/podcast/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,shortsClipId:clip.id,
          projectName: override?.projectNameOverride || clip.title,
          segments,
          aspect: exportAspect,
          resolution: "1080p",
          outputFormat: "mp4",
          faceCropMode: faceVal ? "auto" : "off",
          layoutMode: splitWave ? "split-wave" : "standard",
          antiScrollBeats: beats,
          loopEnd,
          voiceChainEnabled: true,
          denoiseEnabled,
          loudnessTarget: -14,
          captionStyle: karaokeStyle,
          subtitleCues: captionsToUse,
          musicAssetId: clip.musicAssetId || undefined,
          musicVolume: clip.musicVolume,
          musicDuckEnabled: duckMusicEnabled,
          saveToProject: saveExportToLibrary
        })
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error || `HTTP ${res.status}`);
      }
      const filename = res.headers.get("X-Drix-Export-Filename") || `${clip.title.replace(/[^\w\- ]+/g, "")}.mp4`;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMsg(`Exported "${filename}" (${(blob.size / (1024 * 1024)).toFixed(1)} MB)!`);
    } catch (err) {
      setStatusMsg(`Instant export failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setInstantExporting(false);
    }
  }

  async function handleGenerateHooks() {
    if (!activeCandidate) return;
    setGeneratingHooks(true);
    setStatusMsg("Preparing 3 cold-open opening hook variants…");
    try {
      const res = await fetch("/api/shorts/ai-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "hook-lab",
          title: activeCandidate.title,
          clipStart: activeCandidate.start,
          clipEnd: activeCandidate.end,
          captions: activeCandidate.captions
        })
      });
      const data = await res.json() as { hooks?: HookVariant[]; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setHookVariants(data.hooks ?? []);
      setStatusMsg(`Generated ${data.hooks?.length ?? 0} cold-open hook variants! Click Export Splice MP4 on any variant.`);
    } catch (err) {
      setStatusMsg(`Hook Lab failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setGeneratingHooks(false);
    }
  }

  async function handleExportHookVariant(hook: HookVariant) {
    if (!activeCandidate || !activeVideo) return;
    const segs = buildColdOpenSegments({
      assetId: activeVideo.id,
      clipStart: activeCandidate.start,
      clipEnd: activeCandidate.end,
      hookStart: hook.sourceStart,
      hookEnd: hook.sourceEnd,
      title: hook.headline,
      face: activeCandidate.faceBox ?? null
    });
    const teaserDur = segs[0].endSec - segs[0].startSec;
    const shiftedCaps = [
      { start: 0, end: Number(teaserDur.toFixed(2)), text: hook.headline },
      ...activeCandidate.captions.map(c => ({
        start: Number((c.start + teaserDur).toFixed(2)),
        end: Number((c.end + teaserDur).toFixed(2)),
        text: c.text,
        speaker: c.speaker
      }))
    ];
    await handleInstantExportShort(activeCandidate, {
      customSegments: segs,
      customCaptions: shiftedCaps,
      projectNameOverride: `${activeCandidate.title} - Hook`
    });
  }

  async function handleTranslateClip() {
    if (!activeCandidate) return;
    setTranslating(true);
    setStatusMsg(`Translating hook & captions into ${selectedLang}…`);
    try {
      const res = await fetch("/api/shorts/ai-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "translate-pack",
          language: selectedLang,
          hook: activeCandidate.hook,
          captions: activeCandidate.captions
        })
      });
      const data = await res.json() as TranslatedPack & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setTranslatedClipId(activeCandidate.id);
      setTranslatedPack({
        language: data.language,
        hook: data.hook,
        captions: data.captions ?? [],
        hashtags: data.hashtags ?? []
      });
      setStatusMsg(`Translated into ${data.language}! Download .SRT or Export localized MP4.`);
    } catch (err) {
      setStatusMsg(`Translation failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setTranslating(false);
    }
  }

  async function handlePickAiCover() {
    if (!activeCandidate || !videoRef.current) return;
    setPickingCover(true);
    setStatusMsg("Evaluating candidate frames for sharpest cover expression…");
    const vid = videoRef.current;
    const origTime = vid.currentTime;
    try {
      const frames: Array<{ timeSec: number; imageDataUrl: string }> = [];
      const dur = Math.max(2, activeCandidate.end - activeCandidate.start);
      for (let i = 0; i < 4; i++) {
        const t = activeCandidate.start + (dur * (i + 0.5)) / 4;
        await new Promise<void>(r => {
          const to = window.setTimeout(r, 900);
          vid.onseeked = () => { window.clearTimeout(to); r(); };
          try { vid.currentTime = t; } catch { window.clearTimeout(to); r(); }
        });
        frames.push({ timeSec: t, imageDataUrl: await captureFrameDataUrl(vid) });
      }
      const res = await fetch("/api/shorts/ai-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "pick-thumbnail", title: activeCandidate.title, frames })
      });
      const data = await res.json() as { bestFrameIndex?: number; headline?: string; reason?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const chosen = frames[data.bestFrameIndex ?? 0] ?? frames[0];
      const headline = data.headline || activeCandidate.hook.split(/\s+/).slice(0, 4).join(" ").toUpperCase() || "WATCH THIS";

      // Compose crisp 1080x1920 vertical cover PNG with burned headline
      const img = new Image();
      img.src = chosen.imageDataUrl;
      await new Promise<void>((r, rej) => { img.onload = () => r(); img.onerror = () => rej(new Error("Frame decode failed")); });
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d")!;
      const scale = Math.max(1080 / img.width, 1920 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (1080 - dw) / 2, (1920 - dh) / 2, dw, dh);
      const grad = ctx.createLinearGradient(0, 1200, 0, 1920);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.88)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 1200, 1080, 720);
      ctx.fillStyle = "#ffe600";
      ctx.font = "900 104px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,0.9)";
      ctx.shadowBlur = 18;
      const words = headline.split(/\s+/);
      const line1 = words.slice(0, 2).join(" ");
      const line2 = words.slice(2, 5).join(" ");
      ctx.fillText(line1, 540, line2 ? 1560 : 1650);
      if (line2) ctx.fillText(line2, 540, 1690);
      setCoverResult({
        imageDataUrl: canvas.toDataURL("image/png"),
        headline,
        reason: data.reason || "Best expression & sharpness",
        timeSec: chosen.timeSec
      });
      setStatusMsg(`Selected cover "${headline}". Ready to download PNG.`);
    } catch (err) {
      setStatusMsg(`Cover picker failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      try { vid.currentTime = origTime; } catch { /* ignore */ }
      setPickingCover(false);
    }
  }

  function handleSaveSeriesPreset() {
    const clean = presetName.trim();
    if (!clean || !activeCandidate) return;
    const preset: ShortsSeriesPreset = {
      id: makeId(),
      name: clean,
      aspect,
      colorPreset: activeCandidate.colorPreset,
      karaokeStyle,
      antiScroll,
      splitWave,
      loopEnd,
      denoise: denoiseEnabled,
      duckMusic: duckMusicEnabled,
      captionUpper,
      captionBg
    };
    setSeriesPresets(prev => [preset, ...prev]);
    setPresetName("");
    setStatusMsg(`Saved Series Identity Preset "${clean}".`);
  }

  function handleApplySeriesPreset(preset: ShortsSeriesPreset) {
    setAspect(preset.aspect);
    setKaraokeStyle(preset.karaokeStyle);
    setAntiScroll(preset.antiScroll);
    setSplitWave(preset.splitWave);
    setLoopEnd(preset.loopEnd);
    setDenoiseEnabled(preset.denoise);
    setDuckMusicEnabled(preset.duckMusic);
    setCaptionUpper(preset.captionUpper);
    setCaptionBg(preset.captionBg);
    if (activeCandidate) updateCandidate(activeCandidate.id, { colorPreset: preset.colorPreset });
    setStatusMsg(`Applied Series Preset "${preset.name}".`);
  }

  async function handleExportAllApproved(){
    if(!approvedCandidates.length)return;
    setInstantExporting(true);
    try{await persistCandidates();const res=await fetch("/api/shorts/batch",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectId,name:"Approved Shorts batch",clipIds:approvedCandidates.map(c=>c.id)})});const result=await res.json();if(!res.ok)throw Error(result.error||"Batch queue failed");setBatchStatus(`Queued ${result.queuedJobs??0}/${approvedCandidates.length} approved clips. Review progress in Series & Batch Queue.`);}
    catch(e){setStatusMsg(String(e));}finally{setInstantExporting(false);}
  }
  async function queueCandidate(candidate:CandidateShort){
    if(!projectId||candidate.status!=="approved"||rendering)return;
    setRendering(true);setRenderProgress(0);setRenderLabel("Saving and submitting…");setRenderJob(null);
    try{await persistCandidates();const response=await fetch("/api/shorts/render",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectId,clipId:candidate.id})});const payload=await response.json();if(!response.ok||!payload.job)throw Error(payload.error||"Could not queue Short.");setRenderJob({id:payload.job.id,status:payload.job.status,progress:0,downloadUrl:null,errorMessage:null});updateCandidate(candidate.id,{renderJobId:payload.job.id});setStatusMsg("Queued approved clip with saved framing, caption, B-roll and audio settings. Download when worker completes.");}
    catch(e){setRendering(false);setStatusMsg(String(e));}
  }
  async function handleQueueWorkerRender(){if(activeCandidate)await queueCandidate(activeCandidate);}
  async function handleTrackClip(){
    const c=activeCandidate,v=videoRef.current;if(!c||!v||!activeVideo?.url)return;
    if(!confirm("Send up to six sampled video frames to the configured vision provider for subject tracking?"))return;
    setTracking(true);const original=v.currentTime;v.pause();setPlaying(false);
    try{const frames=[];const length=c.end-c.start;
      for(let i=0;i<6;i++){const t=c.start+length*(i+.25)/6;if(Math.abs(v.currentTime-t)>.02)await new Promise<void>((resolve,reject)=>{const done=()=>{clearTimeout(timer);v.removeEventListener("seeked",done);resolve();};const timer=setTimeout(()=>{v.removeEventListener("seeked",done);reject(Error("Video seek timed out"));},4000);v.addEventListener("seeked",done,{once:true});v.currentTime=t;});frames.push({frameIndex:i,timeSec:t,imageDataUrl:await captureFrameDataUrl(v)});}
      const res=await fetch("/api/podcast/ai-director",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"detect-speaker-faces",frames,speakerHint:c.title})});
      const result=await res.json();if(!res.ok)throw Error(result.error||"Face analysis failed");const points:FaceTrackKeyframe[]=frames.flatMap(f=>{const best=(Array.isArray(result.faces)?result.faces:[]).filter((face:{frameIndex:number})=>face.frameIndex===f.frameIndex).sort((a:{speakingScore:number},b:{speakingScore:number})=>b.speakingScore-a.speakingScore)[0];return best?[{timeSec:f.timeSec-c.start,cx:best.cx,cy:best.cy,zoom:125,source:"detected" as const}]:[];});if(!points.length)throw Error("No reliable face detections.");
      updateCandidate(c.id,{production:{...normalizeProduction(c.production,length),keyframes:points}});setStatusMsg(`Saved ${points.length} sampled subject keyframes. Preview tracking before export.`);
    }catch(e){setStatusMsg(String(e));}finally{v.currentTime=original;setTracking(false);}
  }
  function createChapter(start:number,end:number,title:string){
    if(!activeVideo||end-start<.22||candidates.length>=40)return;
    const captions=fullTranscript.filter(c=>c.end>start&&c.start<end).map(c=>({...c,start:Math.max(0,c.start-start),end:Math.min(end-start,c.end-start),words:c.words?.filter(w=>w.end>start&&w.start<end).map(w=>({...w,start:Math.max(0,w.start-start),end:Math.min(end-start,w.end-start)}))}));
    const clip:CandidateShort={id:makeId(),title:title.slice(0,120),hook:captions[0]?.text.slice(0,180)||title,start,end,energyScore:0,status:"pending",panX:0,zoom:120,speed:1,colorPreset:"Rec.709 Neutral",captions,signals:["Topic chapter"],logoAssetId:"",musicAssetId:"",musicVolume:.24,logoScale:16,logoX:84,logoY:12,logoOpacity:88};setCandidates(old=>[...old,clip]);setActiveCandId(clip.id);
  }
  async function generateDub(){
    const c=activeCandidate;if(!c||!translatedPack||translatedClipId!==c.id){setStatusMsg("Translate this clip in the Global inspector first.");return;}
    if(!confirm("Generate a synthetic voice using the configured speech provider? Translated caption text will be sent to that provider."))return;
    setDubbing(true);try{
      const config=normalizeProduction(c.production,c.end-c.start),ranges=clipRanges(config,c.end-c.start),editedDuration=ranges.reduce((n,r)=>n+r.end-r.start,0)/c.speed;
      const translated=translatedPack.captions.map((cue,i)=>({...cue,id:"dub-"+i,speaker:cue.speaker??""}));
      const timed=remapCaptions(translated,ranges,c.speed);
      const res=await fetch("/api/shorts/dub",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectId,duration:editedDuration,captions:timed})});if(!res.ok){const e=await res.json();throw Error(e.error||"Speech render failed");}
      const blob=await res.blob(),supabase=createClient(),{data:{user}}=await supabase.auth.getUser();if(!user)throw Error("Sign in required");
      const name=c.title.slice(0,50)+" - "+translatedPack.language+" voice.wav",path=projectId+"/"+makeId()+"-dub.wav";
      const {error:up}=await supabase.storage.from("project-media").upload(path,blob,{contentType:"audio/wav",upsert:false});if(up)throw up;
      const {data:asset,error:dbErr}=await supabase.from("media_assets").insert({project_id:projectId,uploaded_by:user.id,bucket_id:"project-media",object_path:path,original_filename:name,media_type:"audio",mime_type:"audio/wav",size_bytes:blob.size,duration_ms:Math.round(editedDuration*1000),metadata:{syntheticVoice:true,language:translatedPack.language}}).select("id").single();if(dbErr){await supabase.storage.from("project-media").remove([path]);throw dbErr;}
      const {data:signed}=await supabase.storage.from("project-media").createSignedUrl(path,3600);setExtraAudio(a=>[...a,{id:asset.id,project_id:projectId,name,media_type:"audio",url:signed?.signedUrl??null}]);updateCandidate(c.id,{dubAssetId:asset.id,captions:translated});setStatusMsg("Synthetic voice saved and assigned. Review timing; changing cuts or speed requires regenerating the voice.");
    }catch(e){setStatusMsg(String(e));}finally{setDubbing(false);}
  }

  function addManualClip() {
    if (duration > 0 && duration < 3) { setStatusMsg("This source is too short to create a Short."); return; }
    const start = Number(Math.min(currentTime, Math.max(0, duration - 3)).toFixed(1));
    const end = Number(Math.min(duration || start + targetLengthSec, start + targetLengthSec).toFixed(1));
    const clip: CandidateShort = {
      id: makeId(),
      title: `Short #${candidates.length + 1}`,
      hook: "Opening hook",
      start,
      end: Math.max(end, start + 3),
      energyScore: 0,
      status: "pending",
      panX: 0,
      zoom: 120,
      speed: 1,
      colorPreset: "Rec.709 Neutral",
      captions: [],
      signals: ["Manual marker"],
      logoAssetId: "",
      musicAssetId: "",
      musicVolume: 0.22,
      logoScale: 16,
      logoX: 84,
      logoY: 12,
      logoOpacity: 88
    };
    setCandidates(prev => [...prev, clip]);
    setActiveCandId(clip.id);
    setStatusMsg(`Marked ${clip.title} (${formatDuration(clip.start)} → ${formatDuration(clip.end)})`);
  }

  async function handleCopyPostCaption() {
    if (!activeCandidate) return;
    const pkg = buildSocialPostPackage({
      title: activeCandidate.title,
      hook: activeCandidate.hook,
      captions: activeCandidate.captions
    });
    try {
      await navigator.clipboard.writeText(pkg.caption);
      setCopiedPost(true);
      setStatusMsg("Copied post caption & hashtags for TikTok / Reels / YouTube Shorts!");
      window.setTimeout(() => setCopiedPost(false), 1800);
    } catch {
      setStatusMsg("Clipboard unavailable.");
    }
  }

  function handleDownloadVtt() {
    if (!activeCandidate || activeCandidate.captions.length === 0) return;
    const blob = new Blob([buildPodcastVtt(activeCandidate.captions)], { type: "text/vtt;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeCandidate.title.replace(/[^\w\- ]+/g, "-")}.vtt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const aspectFrame: Record<AspectRatio, string> = {
    "9:16": "aspect-[9/16] w-[252px]",
    "4:5": "aspect-[4/5] w-[290px]",
    "1:1": "aspect-square w-[310px]",
    "16:9": "aspect-video w-full max-w-[500px]"
  };

  const relPlayhead = activeCandidate ? Math.max(0, currentTime - activeCandidate.start) : 0;
  const currentProduction=useMemo(()=>normalizeProduction(activeCandidate?.production,activeCandidate?activeCandidate.end-activeCandidate.start:0),[activeCandidate]);
  const track=currentProduction.keyframes.length?interpolateFaceTrack(currentProduction.keyframes,relPlayhead):null;
  const cutaway=currentProduction.broll.find(b=>relPlayhead>=b.start&&relPlayhead<b.start+b.duration);
  const cutawaySource=projectVideos.find(v=>v.id===cutaway?.assetId);
  const dubSource=projectMusicAssets.find(a=>a.id===activeCandidate?.dubAssetId);
  useEffect(()=>{const v=brollRef.current;if(!v||!cutaway)return;const target=cutaway.sourceStart+relPlayhead-cutaway.start;if(Math.abs(v.currentTime-target)>.25)v.currentTime=target;v.playbackRate=activeCandidate?.speed??1;if(playing)void v.play().catch(()=>{});else v.pause();},[cutaway,relPlayhead,playing,activeCandidate?.speed]);
  useEffect(()=>{const audio=dubRef.current;if(!audio||!activeCandidate)return;const t=sourceToEditedTime(relPlayhead,clipRanges(currentProduction,activeCandidate.end-activeCandidate.start),activeCandidate.speed);if(t!==null&&Math.abs(audio.currentTime-t)>.25)audio.currentTime=t;if(playing&&t!==null)void audio.play().catch(()=>{});else audio.pause();},[relPlayhead,playing,activeCandidate,currentProduction]);

  return (
    <div className="shorts-studio mx-auto max-w-[1560px] space-y-4 font-sans">
      <section className="relative overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#51232e] via-[#25171f] to-[#100c13] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_24px_60px_rgba(0,0,0,.25)]">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold tracking-tight text-white">Shorts Factory</h1><p className="mt-2 text-sm text-[#d1c0cf]">{activeVideo?.name??"Select a project video to begin"} · {aspect}</p></div><div className="flex gap-3">{[["Candidates",candidates.length],["Approved",approvedCandidates.length],["Saved",saving?"Saving…":candidatesHydrated?"Ready":"Loading"]].map(([label,value])=><div key={label} className="min-w-[92px] rounded-2xl border border-white/10 bg-black/20 px-4 py-3"><div className="text-xs text-[#c9b5c4]">{label}</div><div className="mt-1 text-xl font-semibold text-white">{value}</div></div>)}</div></div>
      </section>
      <input
        ref={uploadInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={e => void handleQuickUpload(e.target.files?.[0] ?? null)}
      />

      {/* TOP ACTION TOOLBAR */}
      <div className="shorts-glass flex min-h-[52px] flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={projectId}
            disabled={scanning||uploading||tracking||dubbing||reframing||rendering}
            onChange={async e => {
              const nextProjectId = e.target.value;
              if(candidatesHydrated&&activeVideo){try{await persistCandidates();}catch(err){setStatusMsg("Could not save current source: "+String(err));return;}}
              setProjectId(nextProjectId);
              setSourceAssetId(videos.find(video => video.project_id === nextProjectId && video.url)?.id ?? "");
              setCandidates([]);
              setCandidatesHydrated(false);setTranslatedPack(null);setTranslatedClipId("");setPlaying(false);videoRef.current?.pause();
            }}
            aria-label="Project"
            className="h-[34px] rounded-[9px] border border-white/[0.12] bg-black/35 px-2.5 text-[12px] font-medium text-[#f5f5f7] outline-none focus:border-[#ff4d63]/55"
          >
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>

          <select
            value={activeVideo?.id ?? ""}
            disabled={scanning||uploading||tracking||dubbing||reframing||rendering}
            onChange={async e => {
              const next=e.target.value;
              if(candidatesHydrated&&activeVideo){try{await persistCandidates();}catch(err){setStatusMsg("Could not save current source: "+String(err));return;}}
              setSourceAssetId(next);
              setCandidates([]);
              setCandidatesHydrated(false);setTranslatedPack(null);setTranslatedClipId("");setPlaying(false);videoRef.current?.pause();
            }}
            aria-label="Source video"
            className="h-[34px] max-w-[180px] rounded-[9px] border border-white/[0.12] bg-black/35 px-2.5 text-[12px] text-[#f5f5f7] outline-none focus:border-[#ff4d63]/55"
          >
            {projectVideos.length === 0 && <option value="">No videos in project</option>}
            {projectVideos.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>

          <button
            type="button"
            disabled={scanning || uploading || tracking || dubbing || reframing || rendering || !projectId}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.05] px-3 text-[12px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] disabled:opacity-45 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading…" : "Add Video"}
          </button>

          <label className="flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-black/35 px-2.5 text-[11.5px] text-[#a1a1aa]">
            Length
            <input type="number" min={10} max={180} step={5} value={targetLengthSec}
              onChange={e => setTargetLengthSec(Math.max(10, Math.min(180, Number(e.target.value) || 30)))}
              className="w-8 bg-transparent text-right font-mono text-[12px] text-white outline-none" />s
          </label>
          <label className="flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-black/35 px-2.5 text-[11.5px] text-[#a1a1aa]">
            Max
            <select value={candidateLimit} onChange={e => setCandidateLimit(Number(e.target.value))}
              className="bg-transparent font-mono text-[12px] text-white outline-none">
              <option value={5}>5</option><option value={10}>10</option><option value={20}>20</option>
            </select>
          </label>

          <button
            type="button"
            disabled={!activeVideo || scanning}
            onClick={() => void scanHighlights()}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.06] px-3 text-[12px] font-medium text-white hover:bg-white/[0.12] disabled:opacity-45 cursor-pointer"
          >
            <Activity className="h-3.5 w-3.5" />
            {scanning ? "Scanning…" : "Auto-Detect Highlights"}
          </button>

          <button
            type="button"
            disabled={!activeVideo}
            onClick={addManualClip}
            className="inline-flex h-[34px] items-center gap-1 rounded-[9px] border border-white/[0.12] bg-white/[0.05] px-2.5 text-[12px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Mark
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-[11px] bg-black/35 p-0.5 ring-1 ring-white/[0.08] font-mono text-[11px]">
            {(["9:16", "4:5", "1:1", "16:9"] as AspectRatio[]).map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setAspect(r)}
                className={`h-[30px] rounded-[8px] px-2.5 transition cursor-pointer ${aspect === r ? "bg-white/[0.14] font-semibold text-white" : "text-[#a1a1aa] hover:text-white"}`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowSafeZones(v => !v)}
            title="Toggle TikTok/Reels/Shorts safe-zone guides"
            className={`inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border px-3 text-[12px] font-medium transition cursor-pointer ${showSafeZones ? "border-[#ff4d63]/50 bg-[#d11a2a]/20 text-white" : "border-white/[0.12] bg-white/[0.05] text-[#a1a1aa] hover:text-white"}`}
          >
            <Eye className="h-3.5 w-3.5" /> Safe Zone
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px] text-[#a1a1aa]">
        <span role="status">{statusMsg}</span>
        {batchStatus && <span className="font-semibold text-[#7ee2a8]">{batchStatus}</span>}
      </div>

      {renderJob&&<section className="shorts-glass flex flex-wrap items-center gap-3 px-4 py-3 text-xs"><span className="font-semibold text-white">Render · {renderJob.status}</span><div className="h-2 min-w-24 flex-1 rounded-full bg-black/40"><div className="h-full rounded-full bg-gradient-to-r from-[#c4122f] to-[#ff5468]" style={{width:Math.max(0,Math.min(100,renderJob.progress))+"%"}}/></div><span>{renderJob.progress}%</span>{renderJob.downloadUrl&&renderJob.status==="succeeded"&&<a href={renderJob.downloadUrl} target="_blank" rel="noopener" className="rounded-full bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-4 py-2 font-semibold text-white">Download MP4</a>}{renderJob.status==="queued"&&<button className="rounded-full border border-white/15 px-3 py-2" onClick={async()=>{try{const res=await fetch("/api/shorts/render?jobId="+encodeURIComponent(renderJob.id),{method:"DELETE"});const data=await res.json();if(!res.ok)throw Error(data.error);setRenderJob({...renderJob,status:"cancelled"});setRendering(false);setStatusMsg(data.warning||"Queued job cancelled.");}catch(e){setStatusMsg(String(e));}}}>Cancel</button>}{renderJob.errorMessage&&<p className="text-rose-300">{renderJob.errorMessage}</p>}</section>}
      {/* 3-COLUMN DRIX SHORTS FACTORY WORKSPACE */}
      <div className="grid min-h-[540px] grid-cols-1 gap-2.5 xl:grid-cols-[300px_minmax(0,1fr)_300px]">
        {/* LEFT: RANKED HIGHLIGHT CLIPS */}
        <section className="shorts-glass flex min-h-0 flex-col overflow-hidden rounded-[14px] p-3">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
              <Scissors className="h-3.5 w-3.5 text-[#ff4d63]" /> Clips ({candidates.length})
            </h2>
            <div className="flex items-center gap-1">
              {candidates.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCandidates(prev => prev.map(c => ({ ...c, status: "approved" })))}
                  title="Approve all clips"
                  className="inline-flex h-6 items-center gap-1 rounded-md border border-white/[0.11] bg-white/[0.05] px-2 text-[10.5px] text-[#f5f5f7] hover:text-white cursor-pointer"
                >
                  <CheckCheck className="h-3 w-3" /> All
                </button>
              )}
              {candidates.some(c => c.status === "rejected") && (
                <button
                  type="button"
                  onClick={() => setCandidates(prev => prev.filter(c => c.status !== "rejected"))}
                  className="h-6 rounded-md border border-white/[0.11] bg-white/[0.05] px-2 text-[10.5px] text-[#ff4d63] cursor-pointer"
                >
                  Prune
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[500px] flex-1 space-y-2 overflow-y-auto pr-0.5">
            {candidates.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-[11px] border border-dashed border-white/[0.12] bg-black/20 px-4 py-12 text-center">
                <Film className="h-7 w-7 text-[#71717a]" />
                <p className="text-[12.5px] font-medium text-[#f5f5f7]">No highlight clips yet</p>
                <p className="text-[11px] leading-relaxed text-[#a1a1aa]">
                  Click <strong>Auto-Detect Highlights</strong> to rank moments with word-level karaoke captions.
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
                    className={`cursor-pointer space-y-2 rounded-[11px] border p-2 transition ${
                      isSel
                        ? "border-[#ff4d63] bg-[#33171e]/85"
                        : "border-white/[0.09] bg-black/25 hover:border-white/[0.2]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-14 w-9 shrink-0 rounded-[6px] bg-gradient-to-b from-[#6d3a44] to-[#2a151a] ring-1 ring-white/[0.08]" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-semibold text-white">{c.title}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#a1a1aa]">
                          {formatDuration(c.start)} · {Math.round(c.end - c.start)} s
                        </div>
                        {c.signals.length > 0 && (
                          <div className="mt-1 truncate text-[10px] text-[#b5a8ab]">
                            {c.signals.slice(0, 2).join(" · ")}
                          </div>
                        )}
                      </div>
                      <b className="shrink-0 font-mono text-[18px] font-bold text-[#7ee2a8]">
                        {c.energyScore}
                      </b>
                    </div>
                    {isSel && (
                      <div className="flex items-center gap-1 border-t border-white/[0.08] pt-1.5">
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); updateCandidate(c.id, { status: "approved" }); }}
                          className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10.5px] font-medium cursor-pointer ${c.status === "approved" ? "bg-[#30d158]/20 text-[#7ee2a8]" : "border border-white/[0.11] bg-white/[0.05] text-[#f5f5f7]"}`}
                        >
                          <Check className="h-3 w-3" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); updateCandidate(c.id, { status: "rejected" }); }}
                          className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10.5px] cursor-pointer ${c.status === "rejected" ? "bg-[#d11a2a] text-white" : "border border-white/[0.11] bg-white/[0.05] text-[#f5f5f7]"}`}
                        >
                          <X className="h-3 w-3" /> Reject
                        </button>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); setCandidates(prev => prev.filter(x => x.id !== c.id)); }}
                          className="ml-auto rounded p-1 text-[#a1a1aa] hover:text-[#ff4d63] cursor-pointer"
                          aria-label="Delete clip"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            disabled={instantExporting || candidates.length === 0}
            onClick={() => {
              if (approvedCandidates.length === 0) {
                setCandidates(prev => prev.map(c => ({ ...c, status: "approved" })));
                setStatusMsg("Approved all clips — click Queue all for export again to render.");
                return;
              }
              void handleExportAllApproved();
            }}
            className="mt-2.5 inline-flex h-[34px] w-full shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.06] text-[12px] font-medium text-white hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {instantExporting
              ? "Exporting…"
              : approvedCandidates.length > 0
                ? `Queue all for export (${approvedCandidates.length})`
                : "Queue all for export"}
          </button>
        </section>

        {/* CENTER: PHONE-STYLE VERTICAL PREVIEW STAGE */}
        <main className="shorts-glass flex flex-col items-center justify-center gap-3 rounded-[14px] p-4">
          <div className="flex w-full items-center justify-between text-[11px] text-[#a1a1aa]">
            <span>Preview · {aspect}</span>
            <span className="font-mono">{formatDuration(currentTime)} / {formatDuration(duration)}</span>
          </div>

          <div className="flex flex-1 items-center justify-center py-2">
            {activeVideo?.url ? (
              <div className={`relative overflow-hidden rounded-[22px] border border-[#5a3f46] bg-gradient-to-b from-[#4a2a31] to-[#140a0d] shadow-[0_24px_60px_rgba(0,0,0,0.75)] ${aspectFrame[aspect]}`}>
                <video
                  ref={videoRef}
                  src={activeVideo.url}
                  crossOrigin="anonymous"
                  playsInline
                  muted={!!dubSource}
                  onLoadedMetadata={e => {const d=e.currentTarget.duration||0;setDuration(d);if(activeVideo&&d&&!activeVideo.durationSec)setVideos(v=>v.map(x=>x.id===activeVideo.id?{...x,durationSec:d}:x));}}
                  onTimeUpdate={e => {
                    const t = e.currentTarget.currentTime;
                    setCurrentTime(t);
                    if(activeCandidate&&playing){const ranges=clipRanges(currentProduction,activeCandidate.end-activeCandidate.start);const rel=t-activeCandidate.start;if(!ranges.some(r=>rel>=r.start&&rel<r.end)){const next=ranges.find(r=>r.start>rel);e.currentTarget.currentTime=activeCandidate.start+(next?.start??ranges[0].start);}}
                  }}
                  className={`w-full object-cover ${splitWave ? "h-[56%]" : "h-full"}`}
                  style={{
                    filter: buildVideoFilterCss(activeColorGrade),
                    objectPosition: activeCandidate?`${Math.max(0,Math.min(100,(track?.cx??(.5-activeCandidate.panX/80))*100))}% ${(track?.cy??.5)*100}%`:undefined,
                    transform: activeCandidate ? `scale(${(track?.zoom??activeCandidate.zoom) / 100})` : undefined,
                    transition: "transform 180ms ease-out"
                  }}
                />
                {cutawaySource?.url&&<video key={cutawaySource.id} ref={brollRef} src={cutawaySource.url} className="absolute inset-0 h-full w-full object-cover" muted playsInline />}
                {dubSource?.url&&<audio ref={dubRef} src={dubSource.url} preload="auto"/>}
                {splitWave && (
                  <div className="flex h-[44%] w-full flex-col items-center justify-center gap-2 border-t border-[#ff3746]/50 bg-[rgba(8,8,12,0.68)] px-3 text-center">
                    <Activity className="h-9 w-9 text-[#ff5468]" aria-hidden="true"/>
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#a1a1aa]">
                      Audio waveform renders from real audio during export
                    </span>
                  </div>
                )}

                {/* Safe-Zone Guide */}
                {showSafeZones && (
                  <div className="pointer-events-none absolute inset-[36px_20px_54px] rounded-[8px] border border-dashed border-white/40" />
                )}

                {/* Word-Level Karaoke Live Caption Overlay */}
                {karaokeStyle !== "off" && (activeCaptionCue?.text || (!activeCandidate?.captions.length ? activeCandidate?.hook : "")) && (
                  <div className={`pointer-events-none absolute inset-x-3 flex justify-center text-center ${captionPos === "top" ? "top-6" : captionPos === "center" ? "top-1/2 -translate-y-1/2" : "bottom-16"}`}>
                    <span
                      className={`rounded px-2.5 py-1 font-bold leading-tight text-white ${captionBg ? "bg-black/75" : "drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"} ${captionUpper ? "uppercase tracking-wide" : ""}`}
                      style={{ fontSize: `${Math.max(12, Math.round(captionFontSize * 0.72))}px` }}
                    >
                      {activeCaptionCue?.words && activeCaptionCue.words.length > 0
                        ? activeCaptionCue.words.map((w, idx) => {
                            const active = relPlayhead >= w.start && relPlayhead <= w.end + 0.08;
                            const cls = karaokeStyle === "yellow" ? "text-[#ffd84d] scale-105" : karaokeStyle === "red" ? "text-[#ff4d63] scale-105" : karaokeStyle === "bold" ? "text-white scale-105" : "underline";
                            return <span key={`${w.word}-${idx}`} className={`mx-[2px] inline-block ${active ? cls : "opacity-90"}`}>{w.word}</span>;
                          })
                        : activeCaptionCue?.text ?? activeCandidate?.hook}
                    </span>
                  </div>
                )}

                {activeLogo?.url && (
                  <img
                    src={activeLogo.url}
                    alt="Brand logo"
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
              <div className={`relative flex flex-col items-center justify-center gap-2 rounded-[22px] border border-[#5a3f46] bg-gradient-to-b from-[#4a2a31] to-[#140a0d] p-5 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)] ${aspectFrame[aspect]}`}>
                {showSafeZones && (
                  <div className="pointer-events-none absolute inset-[36px_20px_54px] rounded-[8px] border border-dashed border-white/35" />
                )}
                <Film className="h-8 w-8 text-white/40" />
                <p className="text-[12.5px] font-medium text-white/80">Upload a video to preview</p>
                <button
                  type="button"
                  disabled={!projectId}
                  onClick={() => uploadInputRef.current?.click()}
                  className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-white/[0.15] bg-white/[0.08] px-3 text-[11.5px] font-medium text-white hover:bg-white/[0.14] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" /> Add Video
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={!activeVideo?.url}
              onClick={() => {
                const v = videoRef.current;
                if (!v) return;
                if (playing) { v.pause(); setPlaying(false); }
                else {
                  if (activeCandidate) v.currentTime = activeCandidate.start+clipRanges(currentProduction,activeCandidate.end-activeCandidate.start)[0].start;
                  v.playbackRate = activeCandidate?.speed || 1;
                  void v.play().catch(() => {});
                  setPlaying(true);
                }
              }}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.06] px-3.5 text-[12px] font-medium text-white hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Preview Short"}
            </button>
            <span className="font-mono text-[11.5px] text-[#a1a1aa]">
              {activeCandidate ? `${formatDuration(relPlayhead)} / ${formatDuration(Math.max(0, activeCandidate.end - activeCandidate.start))}` : `${formatDuration(currentTime)} / ${formatDuration(duration)}`}
            </span>
            <button
              type="button"
              disabled={instantExporting || rendering || !activeVideo || !activeCandidate || activeCandidate.status!=="approved"}
              onClick={() => activeCandidate && void handleInstantExportShort(activeCandidate)}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] bg-[#d11a2a] px-4 text-[12px] font-bold text-white hover:bg-[#ff3746] disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {rendering ? "Rendering…" : "Queue MP4"}
            </button>
            {activeCandidate && (
              <button
                type="button"
                onClick={() => void handleCopyPostCaption()}
                className="inline-flex h-[34px] items-center gap-1 rounded-[9px] border border-white/[0.12] bg-white/[0.05] px-2.5 text-[11.5px] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
              >
                {copiedPost ? <Check className="h-3.5 w-3.5 text-[#7ee2a8]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedPost ? "Copied" : "Hashtags"}
              </button>
            )}
          </div>
        </main>

        {/* RIGHT: 4-TAB INSPECTOR (REFRAME · HOOK LAB · GLOBAL · SERIES) */}
        <section className="shorts-glass flex min-h-0 flex-col overflow-hidden rounded-[14px] p-3">
          <div className="mb-3 flex items-center gap-0.5 rounded-[11px] bg-black/35 p-0.5 ring-1 ring-white/[0.08] text-[11px] font-medium">
            {([
              { id: "reframe", label: "Reframe" },
              { id: "hooks", label: "Hook Lab" },
              { id: "global", label: "Global" },
              { id: "brand", label: "Series" }
            ] as const).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRightTab(tab.id)}
                className={`h-[30px] flex-1 rounded-[8px] px-2 transition cursor-pointer ${rightTab === tab.id ? "bg-white/[0.14] text-white" : "text-[#a1a1aa] hover:text-white"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-[560px] flex-1 space-y-3 overflow-y-auto pr-0.5">
            {rightTab !== "reframe" ? (
              <ShortsProLabPanel
                mode={rightTab}
                hookScore={hookAnalysis.score}
                hookNotes={hookAnalysis.notes}
                hookVariants={hookVariants}
                generatingHooks={generatingHooks}
                onGenerateHooks={() => void handleGenerateHooks()}
                onPreviewTimestamp={sec => {
                  if (videoRef.current) {
                    videoRef.current.currentTime = sec;
                    setCurrentTime(sec);
                  }
                }}
                onExportHookVariant={h => void handleExportHookVariant(h)}
                antiScroll={antiScroll}
                antiScrollBeats={antiScrollBeats}
                onAntiScrollChange={setAntiScroll}
                splitWave={splitWave}
                onToggleSplitWave={setSplitWave}
                loopEnd={loopEnd}
                onToggleLoopEnd={setLoopEnd}
                selectedLang={selectedLang}
                onSelectLang={setSelectedLang}
                translating={translating}
                translatedPack={translatedPack}
                onTranslateClip={() => void handleTranslateClip()}
                onExportTranslatedMp4={() => {
                  if (!activeCandidate || !translatedPack || translatedClipId!==activeCandidate.id) return;
                  void handleInstantExportShort(activeCandidate, {
                    customCaptions: translatedPack.captions,
                    projectNameOverride: `${activeCandidate.title} - ${translatedPack.language}`
                  });
                }}
                onDownloadTranslatedSrt={() => {
                  if (!translatedPack || !activeCandidate) return;
                  const blob = new Blob([exportToSRT(translatedPack.captions)], { type: "text/plain;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${activeCandidate.title.replace(/[^\w\- ]+/g, "-")}-${translatedPack.language}.srt`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                pickingCover={pickingCover}
                coverResult={coverResult}
                onPickAiCover={() => void handlePickAiCover()}
                onDownloadCoverPng={() => {
                  if (!coverResult || !activeCandidate) return;
                  const a = document.createElement("a");
                  a.href = coverResult.imageDataUrl;
                  a.download = `${activeCandidate.title.replace(/[^\w\- ]+/g, "-")}-cover.png`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                }}
                seriesPresets={seriesPresets}
                presetName={presetName}
                onPresetNameChange={setPresetName}
                onSaveSeriesPreset={handleSaveSeriesPreset}
                onApplySeriesPreset={handleApplySeriesPreset}
                onDeleteSeriesPreset={id => setSeriesPresets(prev => prev.filter(p => p.id !== id))}
                exporting={instantExporting}
              />
            ) : (
              <>
                <div className="space-y-2.5">
                  <h2 className="text-[13px] font-semibold text-white">Speaker framing</h2>
                  <button
                    type="button"
                    disabled={reframing || !activeVideo?.url || !activeCandidate}
                    onClick={() => void handleAutoReframeFace()}
                    className="inline-flex h-[34px] w-full items-center justify-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.06] text-[12px] font-medium text-white hover:bg-white/[0.12] disabled:opacity-45 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    {reframing ? "Detecting face…" : "Auto-reframe to face"}
                  </button>
                  <label className="block space-y-1 text-[11.5px] text-[#a1a1aa]">
                    <div className="flex justify-between">
                      <span>Zoom</span>
                      <span className="font-mono text-white">{activeCandidate?.zoom ?? 120}%</span>
                    </div>
                    <input
                      type="range"
                      min={100}
                      max={220}
                      disabled={!activeCandidate}
                      value={activeCandidate?.zoom ?? 120}
                      onChange={e => activeCandidate && updateCandidate(activeCandidate.id, { zoom: Number(e.target.value) })}
                      className="h-1.5 w-full accent-[#d11a2a] cursor-pointer"
                    />
                  </label>
                  <label className="block space-y-1 text-[11.5px] text-[#a1a1aa]">
                    <div className="flex justify-between">
                      <span>Horizontal position</span>
                      <span className="font-mono text-white">{activeCandidate?.panX ?? 0}%</span>
                    </div>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      disabled={!activeCandidate}
                      value={activeCandidate?.panX ?? 0}
                      onChange={e => activeCandidate && updateCandidate(activeCandidate.id, { panX: Number(e.target.value) })}
                      className="h-1.5 w-full accent-[#d11a2a] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="space-y-2 border-t border-white/[0.08] pt-3">
                  <h2 className="text-[13px] font-semibold text-white">Captions</h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { id: "yellow", label: "Karaoke", bg: false, activeCls: "text-white" },
                      { id: "bold", label: "Bold pop", bg: false, activeCls: "text-[#ffd84d]" },
                      { id: "clean", label: "Clean", bg: false, activeCls: "text-white" },
                      { id: "red", label: "Boxed", bg: true, activeCls: "text-white" }
                    ] as const).map(opt => {
                      const active = karaokeStyle === opt.id && (opt.id !== "red" || captionBg);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setKaraokeStyle(opt.id);
                            setCaptionBg(opt.bg);
                          }}
                          className={`inline-flex h-[34px] items-center justify-center rounded-[9px] border text-[12px] font-medium transition cursor-pointer ${
                            active
                              ? `border-[#ff4d63]/60 bg-[#d11a2a]/20 ${opt.activeCls}`
                              : "border-white/[0.11] bg-white/[0.04] text-[#d4d4d8] hover:border-white/[0.22]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/[0.08] pt-3">
                  <h2 className="text-[13px] font-semibold text-white">
                    Editorial score · {activeCandidate ? activeCandidate.energyScore : "—"}
                  </h2>
                  <p className="text-[11.5px] leading-relaxed text-[#a1a1aa]">
                    Open Caption Studio, Keyframes or Batch Queue from the Production Workbench.
                  </p>
                  <button
                    type="button"
                    onClick={() => document.getElementById("shorts-pro-workbench")?.scrollIntoView({ behavior: "smooth" })}
                    className="inline-flex h-[34px] w-full items-center justify-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.05] text-[12px] font-medium text-white hover:bg-white/[0.1] cursor-pointer"
                  >
                    <Film className="h-3.5 w-3.5" /> Production Workbench
                  </button>
                </div>

                {activeCandidate && (
                  <details className="rounded-[10px] border border-white/[0.08] bg-black/20 p-2.5">
                    <summary className="cursor-pointer text-[11.5px] font-medium text-[#d4d4d8] select-none">
                      More clip settings (Trim, Brand, Music &amp; Worker)
                    </summary>
                    <div className="mt-2.5 space-y-2.5">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#a1a1aa]">Clip Title</span>
                        <input type="text" value={activeCandidate.title} onChange={e => updateCandidate(activeCandidate.id, { title: e.target.value })}
                          className="h-8 w-full rounded-[8px] border border-white/[0.12] bg-black/40 px-2.5 text-[12px] text-white" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#a1a1aa]">Opening Hook</span>
                        <input type="text" value={activeCandidate.hook} onChange={e => updateCandidate(activeCandidate.id, { hook: e.target.value })}
                          className="h-8 w-full rounded-[8px] border border-white/[0.12] bg-black/40 px-2.5 text-[12px] text-white" />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[10.5px] text-[#a1a1aa]">In (sec)</span>
                          <div className="flex gap-1">
                            <button type="button" onClick={() => updateCandidate(activeCandidate.id, { start: Math.max(0, Number((activeCandidate.start - 0.5).toFixed(1))) })} className="h-7 w-7 rounded border border-white/[0.12] bg-black/40 text-xs text-white cursor-pointer">−</button>
                            <input type="number" min={0} step={0.5} value={activeCandidate.start}
                              onChange={e => updateCandidate(activeCandidate.id, { start: Math.max(0, Number(e.target.value)) })}
                              className="h-7 w-full rounded border border-white/[0.12] bg-black/40 px-1 text-center font-mono text-[11px] text-white" />
                            <button type="button" onClick={() => updateCandidate(activeCandidate.id, { start: Math.min(activeCandidate.end - 1, Number((activeCandidate.start + 0.5).toFixed(1))) })} className="h-7 w-7 rounded border border-white/[0.12] bg-black/40 text-xs text-white cursor-pointer">+</button>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10.5px] text-[#a1a1aa]">Out (sec)</span>
                          <div className="flex gap-1">
                            <button type="button" onClick={() => updateCandidate(activeCandidate.id, { end: Math.max(activeCandidate.start + 1, Number((activeCandidate.end - 0.5).toFixed(1))) })} className="h-7 w-7 rounded border border-white/[0.12] bg-black/40 text-xs text-white cursor-pointer">−</button>
                            <input type="number" min={activeCandidate.start + 1} step={0.5} value={activeCandidate.end}
                              onChange={e => updateCandidate(activeCandidate.id, { end: Math.max(activeCandidate.start + 1, Number(e.target.value)) })}
                              className="h-7 w-full rounded border border-white/[0.12] bg-black/40 px-1 text-center font-mono text-[11px] text-white" />
                            <button type="button" onClick={() => updateCandidate(activeCandidate.id, { end: Number((activeCandidate.end + 0.5).toFixed(1)) })} className="h-7 w-7 rounded border border-white/[0.12] bg-black/40 text-xs text-white cursor-pointer">+</button>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="space-y-1">
                          <span className="text-[10px] text-[#a1a1aa]">Speed</span>
                          <select value={activeCandidate.speed} onChange={e => {
                            const spd = Number(e.target.value);
                            updateCandidate(activeCandidate.id, { speed: spd });
                            if (videoRef.current) videoRef.current.playbackRate = spd;
                          }} className="h-7 w-full rounded border border-white/[0.12] bg-black/40 px-1 text-[11px] text-white">
                            <option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.15}>1.15×</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] text-[#a1a1aa]">Color</span>
                          <select value={activeCandidate.colorPreset} onChange={e => updateCandidate(activeCandidate.id, { colorPreset: e.target.value })}
                            className="h-7 w-full rounded border border-white/[0.12] bg-black/40 px-1 text-[11px] text-white">
                            {Object.keys(COLOR_PRESETS).map(k => <option key={k} value={k}>{k}</option>)}
                          </select>
                        </label>
                      </div>
                      {activeCandidate.captions.length > 0 && (
                        <div className="space-y-1.5 rounded border border-white/[0.09] bg-black/30 p-2">
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="font-semibold text-[#f5f5f7]">Captions ({activeCandidate.captions.length})</span>
                            <div className="flex gap-2">
                              <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(exportToSRT(activeCandidate.captions))}`} download={`${activeCandidate.title.replace(/[^a-z0-9-_]+/gi, "-")}.srt`} className="text-[#f5f5f7] hover:text-white">.SRT</a>
                              <button type="button" onClick={handleDownloadVtt} className="text-[#f5f5f7] hover:text-white cursor-pointer">.VTT</button>
                            </div>
                          </div>
                          <div className="max-h-28 space-y-1 overflow-y-auto">
                            {activeCandidate.captions.map((cue, index) => (
                              <textarea key={cue.id} rows={2} value={cue.text}
                                onChange={e => updateCandidate(activeCandidate.id, {
                                  captions: activeCandidate.captions.map((item, idx) => idx === index ? { ...item, text: e.target.value } : item)
                                })}
                                className="w-full resize-none rounded border border-white/[0.1] bg-black/40 px-2 py-1 text-[10.5px] text-white" />
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="space-y-2 rounded border border-white/[0.09] bg-black/30 p-2">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#f5f5f7]">
                          <ImageIcon className="h-3 w-3" /> Brand &amp; Music
                        </div>
                        <select value={activeCandidate.logoAssetId} onChange={e => updateCandidate(activeCandidate.id, { logoAssetId: e.target.value })}
                          className="h-7 w-full rounded border border-white/[0.12] bg-black/40 px-2 text-[11px] text-white">
                          <option value="">No logo overlay</option>
                          {projectLogoAssets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
                        </select>
                        <label className="block space-y-1">
                          <span className="flex items-center gap-1 text-[10px] text-[#a1a1aa]"><Music2 className="h-3 w-3" /> Background music</span>
                          <select value={activeCandidate.musicAssetId} onChange={e => updateCandidate(activeCandidate.id, { musicAssetId: e.target.value })}
                            className="h-7 w-full rounded border border-white/[0.12] bg-black/40 px-2 text-[11px] text-white">
                            <option value="">Original audio only</option>
                            {projectMusicAssets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
                          </select>
                        </label>
                        {activeCandidate.musicAssetId && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] text-[#a1a1aa]"><span>Music level</span><span className="font-mono">{Math.round(activeCandidate.musicVolume * 100)}%</span></div>
                            <input type="range" min={0} max={60} value={Math.round(activeCandidate.musicVolume * 100)}
                              onChange={e => updateCandidate(activeCandidate.id, { musicVolume: Number(e.target.value) / 100 })} className="h-1.5 w-full accent-[#d11a2a]" />
                            <label className="flex items-center gap-1.5 text-[10px] text-[#f5f5f7] cursor-pointer">
                              <input type="checkbox" checked={duckMusicEnabled} onChange={e => setDuckMusicEnabled(e.target.checked)} className="accent-[#d11a2a]" />
                              Auto-duck music under speech
                            </label>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#f5f5f7]">
                        <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={captionUpper} onChange={e => setCaptionUpper(e.target.checked)} className="accent-[#d11a2a]" />CAPS</label>
                        <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={captionBg} onChange={e => setCaptionBg(e.target.checked)} className="accent-[#d11a2a]" />Box</label>
                        <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={denoiseEnabled} onChange={e => setDenoiseEnabled(e.target.checked)} className="accent-[#d11a2a]" />Denoise</label>
                        <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={saveExportToLibrary} onChange={e => setSaveExportToLibrary(e.target.checked)} className="accent-[#d11a2a]" />Save</label>
                      </div>
                      <button
                        type="button"
                        disabled={rendering || activeCandidate.status !== "approved"}
                        onClick={() => void handleQueueWorkerRender()}
                        className="flex h-7 w-full items-center justify-center gap-1.5 rounded border border-white/[0.12] bg-white/[0.05] text-[11px] font-medium text-[#f5f5f7] hover:text-white disabled:opacity-40 cursor-pointer"
                      >
                        <Film className="h-3 w-3" />
                        {rendering ? `Worker ${renderProgress}%…` : "Queue Worker Render (Approved)"}
                      </button>
                      {renderJob && (
                        <div className="space-y-1.5 rounded border border-white/[0.1] bg-black/30 p-2">
                          <div className="flex justify-between text-[10px] text-[#f5f5f7]">
                            <span>{renderLabel || renderJob.status}</span>
                            <span className="font-mono">{renderJob.progress}%</span>
                          </div>
                          {renderJob.status === "succeeded" && renderJob.downloadUrl && (
                            <a href={renderJob.downloadUrl} download className="inline-flex h-7 w-full items-center justify-center gap-1 rounded bg-white/[0.08] text-[11px] font-medium text-white">
                              <Download className="h-3 w-3" /> Download Worker MP4
                            </a>
                          )}
                          {renderJob.status === "failed" && <p className="text-[10px] text-[#ff4d63]">{renderJob.errorMessage}</p>}
                        </div>
                      )}
                    </div>
                  </details>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      <ShortsPremiumDesk candidate={activeCandidate} transcript={fullTranscript} videos={projectVideos.filter(v=>v.id!==activeVideo?.id&&!!v.durationSec).map(v=>({id:v.id,name:v.name,durationSec:v.durationSec!}))} audio={projectMusicAssets} onUpdate={patch=>{if(activeCandidate)updateCandidate(activeCandidate.id,patch);}} onTrack={()=>void handleTrackClip()} tracking={tracking} onChapter={createChapter} onTranslate={()=>{setRightTab("global");void handleTranslateClip();}} onDub={()=>void generateDub()} dubbing={dubbing}/>
      <div id="shorts-pro-workbench">
      <ShortsProWorkbench
        projectId={projectId}
        candidates={candidates.map(c => ({
          id: c.id,
          title: c.title,
          hook: c.hook,
          start: c.start,
          end: c.end,
          status: c.status,
          captions: c.captions,
          panX: c.panX,
          zoom: c.zoom,
          colorPreset: c.colorPreset,
        }))}
        activeCandidate={activeCandidate ? {
          id: activeCandidate.id,
          title: activeCandidate.title,
          hook: activeCandidate.hook,
          start: activeCandidate.start,
          end: activeCandidate.end,
          status: activeCandidate.status,
          captions: activeCandidate.captions,
          panX: activeCandidate.panX,
          zoom: activeCandidate.zoom,
          colorPreset: activeCandidate.colorPreset,production:activeCandidate.production,
        } : null}
        aspect={aspect}
        onApplySeriesPreset={preset => {
          setAspect(preset.aspect);
          if (preset.colorPreset && activeCandidate) {
            updateCandidate(activeCandidate.id, { colorPreset: preset.colorPreset });
          }
        }}
        onBeforeQueue={persistCandidates}
        onUpdateTrack={keyframes=>{if(activeCandidate)updateCandidate(activeCandidate.id,{production:{...normalizeProduction(activeCandidate.production,activeCandidate.end-activeCandidate.start),keyframes}});}}
        onUpdateActiveFraming={patch => {
          if (activeCandidate) updateCandidate(activeCandidate.id, patch);
        }}
      />
      </div>
    </div>
  );
}
