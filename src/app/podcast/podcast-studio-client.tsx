"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Columns2,
  Copy,
  Download,
  Maximize2,
  Mic,
  Mic2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  Square,
  Upload,
  UserCheck,
  UserPlus,
  Video,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import { PodcastProWorkbench } from "./podcast-pro-workbench";
import { createClient } from "@/lib/supabase/client";
import { formatTimecode } from "@/lib/timecode";
import { createVdoNinjaPair } from "@/lib/live-broadcast-engine";
import {
  analyzeAudioBuffer,
  getAudioRecommendations,
  type AudioFingerprint
} from "@/lib/audio-intelligence";
import {
  applySkipRangesToCuts,
  buildAutoSplitWideShotCuts,
  buildAutoSwitchCuts,
  buildPodcastRssXml,
  buildPodcastSrt,
  buildPodcastVtt,
  computeColorMatchAdjustment,
  computeFaceFramingCrop,
  detectFillerWordsAndPauses,
  downsampleWaveformPeaks,
  estimateCrossCamSyncOffsetMs,
  formatPodcastRecordingName,
  formatYouTubeChapters,
  getSecondaryCameraSlot,
  normalizeCutList,
  removeCueRangeFromCuts,
  selectActiveSpeakerFace,
  splitCutAtTime,
  type CameraColorStats,
  type ColorMatchAdjustment,
  type PodcastCameraProfile,
  type PodcastCaptionStyle,
  type PodcastCutItem,
  type PodcastSlotNumber,
  type SpeakerFaceBox
} from "@/lib/podcast-engine";
import {
  appendRecoveryChunk,
  clearRecoveryRecording,
  initRecoverySession,
  loadRecoveryRecording
} from "@/lib/podcast-recovery-db";
import {
  PodcastAiDock,
  type PodcastAiShowNotes,
  type PodcastDockTab,
  type PodcastTranscriptCue
} from "@/components/podcast/podcast-ai-dock";
import { PodcastTimeline } from "@/components/podcast/podcast-timeline";
import type { SavedTimelineItem } from "@/lib/types";

export type PodcastVideoAsset = {
  id: string;
  project_id: string;
  name: string;
  url: string | null;
  sizeBytes?: number | null;
  mimeType?: string;
};

export type PodcastAudioAsset = {
  id: string;
  project_id: string;
  name: string;
  url: string | null;
};

async function sampleCameraColorStats(url: string): Promise<CameraColorStats> {
  const probe = document.createElement("video");
  probe.crossOrigin = "anonymous";
  probe.muted = true;
  probe.playsInline = true;
  probe.preload = "auto";
  probe.src = url;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Timed out")), 6000);
    probe.onloadeddata = () => { window.clearTimeout(timer); resolve(); };
    probe.onerror = () => { window.clearTimeout(timer); reject(new Error("CORS blocked color read")); };
  });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 36;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(probe, 0, 0, 64, 36);
    const data = ctx.getImageData(0, 0, 64, 36).data;
    let sumLuma = 0;
    let sumSat = 0;
    const lumas: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      lumas.push(luma);
      sumLuma += luma;
      sumSat += sat;
    }
    const meanLuma = sumLuma / Math.max(1, lumas.length);
    const variance = lumas.reduce((acc, l) => acc + (l - meanLuma) ** 2, 0) / Math.max(1, lumas.length);
    return {
      meanLuma,
      contrast: Math.sqrt(variance),
      saturation: sumSat / Math.max(1, lumas.length)
    };
  } finally {
    probe.removeAttribute("src");
  }
}

type LowerThirdStyle = "bar" | "pill" | "minimal";
type LayoutMode = "active" | "split" | "pip";

type PersistedPodcastState = {
  cameras: PodcastCameraProfile[];
  cuts: PodcastCutItem[];
  introAssetId: string;
  outroAssetId: string;
  minShotSec: number;
  silenceThreshold: number;
  crosstalkToWide: boolean;
  layoutMode: LayoutMode;
  showLowerThird: boolean;
  lowerThirdStyle: LowerThirdStyle;
  faceCropMode: "off" | "auto" | "closeup";
  targetAspect: "16:9" | "9:16";
  detectedFaces: SpeakerFaceBox[];
  transcript: PodcastTranscriptCue[];
  showNotes: PodcastAiShowNotes | null;
  pauseThresholdSec: number;
  skipFillersEnabled: boolean;
  loudnessTarget: -16 | -14 | -19;
};

const DEFAULT_CAMERAS: PodcastCameraProfile[] = [
  { slot: 1, label: "CAM A · Host", speakerName: "Host", speakerRole: "Lead Anchor", assetId: "", syncOffsetMs: 0, color: "#ff4d63" },
  { slot: 2, label: "CAM B · Guest", speakerName: "Guest", speakerRole: "Featured Guest", assetId: "", syncOffsetMs: 0, color: "#6b95ff" },
  { slot: 3, label: "CAM C · Studio Wide", speakerName: "Studio Wide", speakerRole: "Two-Shot", assetId: "", syncOffsetMs: 0, color: "#3fbf74" },
  { slot: 4, label: "CAM D · Co-Host", speakerName: "Co-Host / Screen", speakerRole: "Angle 4", assetId: "", syncOffsetMs: 0, color: "#e9a21b" }
];

const MAX_BROWSER_AUDIO_BYTES = 220 * 1024 * 1024;
const STORAGE_PREFIX = "drix_podcast_state_v2_";
const LEGACY_CUTS_PREFIX = "drix_podcast_cuts_";

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function defaultCamerasFor(videos: PodcastVideoAsset[]): PodcastCameraProfile[] {
  return DEFAULT_CAMERAS.map((cam, idx) => ({
    ...cam,
    assetId: videos[idx]?.id ?? (idx === 0 ? videos[0]?.id ?? "" : "")
  }));
}

async function decodeAudioFromUrl(url: string): Promise<AudioBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ab = await res.arrayBuffer();
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    return await ctx.decodeAudioData(ab);
  } finally {
    await ctx.close();
  }
}

function buildRmsFromBuffer(decoded: AudioBuffer, stepSec: number): { duration: number; rms: number[] } {
  const data = decoded.getChannelData(0);
  const sr = decoded.sampleRate;
  const win = Math.max(1, Math.floor(sr * stepSec));
  const rms: number[] = [];
  for (let i = 0; i < data.length; i += win) {
    const end = Math.min(data.length, i + win);
    let sumSq = 0;
    const stride = Math.max(1, Math.floor((end - i) / 512));
    let count = 0;
    for (let j = i; j < end; j += stride) {
      sumSq += data[j] * data[j];
      count += 1;
    }
    rms.push(Math.sqrt(sumSq / Math.max(1, count)));
  }
  return { duration: decoded.duration, rms };
}

async function probeVideoDuration(url: string | null | undefined, fallbackSec = 5): Promise<number> {
  if (!url) return fallbackSec;
  return new Promise(resolve => {
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.muted = true;
    const timer = window.setTimeout(() => {
      probe.removeAttribute("src");
      resolve(fallbackSec);
    }, 3500);
    probe.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : fallbackSec;
      probe.removeAttribute("src");
      resolve(Number(dur.toFixed(2)));
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      probe.removeAttribute("src");
      resolve(fallbackSec);
    };
    probe.src = url;
  });
}

async function sampleKeyframesFromVideo(
  url: string,
  sampleCount = 4
): Promise<Array<{ frameIndex: number; timeSec: number; imageDataUrl: string }>> {
  const captureFromEl = (videoEl: HTMLVideoElement, dur: number) =>
    new Promise<Array<{ frameIndex: number; timeSec: number; imageDataUrl: string }>>(async (resolve, reject) => {
      const canvas = document.createElement("canvas");
      const maxW = 640;
      const vw = videoEl.videoWidth || 640;
      const vh = videoEl.videoHeight || 360;
      const scale = Math.min(1, maxW / vw);
      canvas.width = Math.max(160, Math.round(vw * scale));
      canvas.height = Math.max(90, Math.round(vh * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas unavailable"));

      const frames: Array<{ frameIndex: number; timeSec: number; imageDataUrl: string }> = [];
      for (let i = 0; i < sampleCount; i++) {
        const fraction = sampleCount === 1 ? 0.25 : 0.1 + (0.8 * i) / (sampleCount - 1);
        const targetTime = Math.max(0.2, Math.min(Math.max(0.2, dur - 0.3), dur * fraction));
        await new Promise<void>(r => {
          const timeout = window.setTimeout(r, 1500);
          videoEl.onseeked = () => {
            window.clearTimeout(timeout);
            r();
          };
          try {
            videoEl.currentTime = targetTime;
          } catch {
            window.clearTimeout(timeout);
            r();
          }
        });
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        frames.push({ frameIndex: i, timeSec: Number(targetTime.toFixed(2)), imageDataUrl: dataUrl });
      }
      resolve(frames);
    });

  // Load with CORS enabled so canvas capture is untainted
  const probe = document.createElement("video");
  probe.crossOrigin = "anonymous";
  probe.muted = true;
  probe.playsInline = true;
  probe.preload = "auto";
  probe.src = url;

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Timed out loading video frames")), 8000);
    probe.onloadedmetadata = () => {
      window.clearTimeout(timer);
      resolve();
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("Could not read frames due to CORS restriction"));
    };
  });

  try {
    const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 10;
    return await captureFromEl(probe, dur);
  } finally {
    probe.removeAttribute("src");
  }
}

export function PodcastStudioClient({
  projects,
  videos: initialVideos,
  musicAssets = [],
  initialProjectId,
  userId
}: {
  projects: { id: string; name: string }[];
  videos: PodcastVideoAsset[];
  musicAssets?: PodcastAudioAsset[];
  initialProjectId?: string;
  userId?: string;
}) {
  const router = useRouter();
  const mainVideoRef = useRef<HTMLVideoElement>(null);
  const secondaryVideoRef = useRef<HTMLVideoElement>(null);
  const monitorContainerRef = useRef<HTMLDivElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const recorderPreviewRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const pendingSeekRef = useRef<{ time: number; resumePlay: boolean } | null>(null);
  const hydratedProjectRef = useRef<string | null>(null);

  // Web Audio broadcast voice chain refs
  const voiceCtxRef = useRef<AudioContext | null>(null);
  const voiceSrcRef = useRef<MediaElementAudioSourceNode | null>(null);
  const voiceBoundVideoRef = useRef<HTMLVideoElement | null>(null);
  const voiceNodesRef = useRef<{
    hpf: BiquadFilterNode;
    eq: BiquadFilterNode;
    comp: DynamicsCompressorNode;
    makeup: GainNode;
  } | null>(null);

  const [videos, setVideos] = useState<PodcastVideoAsset[]>(initialVideos);
  const [projectId, setProjectId] = useState(initialProjectId || projects[0]?.id || "");
  const projectVideos = useMemo(
    () => videos.filter(v => v.project_id === projectId && v.url),
    [videos, projectId]
  );

  const [dockTab, setDockTab] = useState<PodcastDockTab>("cuts");
  const [cameras, setCameras] = useState<PodcastCameraProfile[]>(DEFAULT_CAMERAS);
  const [introAssetId, setIntroAssetId] = useState("");
  const [outroAssetId, setOutroAssetId] = useState("");
  const [minShotSec, setMinShotSec] = useState(3);
  const [silenceThreshold, setSilenceThreshold] = useState(0.03);
  const [crosstalkToWide, setCrosstalkToWide] = useState(true);
  const [autoSwitching, setAutoSwitching] = useState(false);

  const [activeSlot, setActiveSlot] = useState<PodcastSlotNumber>(1);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("active");
  const [showLowerThird, setShowLowerThird] = useState(true);
  const [lowerThirdStyle, setLowerThirdStyle] = useState<LowerThirdStyle>("bar");

  // AI Speaker Face Director state
  const [faceCropMode, setFaceCropMode] = useState<"off" | "auto" | "closeup">("off");
  const [targetAspect, setTargetAspect] = useState<"16:9" | "9:16">("16:9");
  const [detectedFaces, setDetectedFaces] = useState<SpeakerFaceBox[]>([]);
  const [selectedFaceId, setSelectedFaceId] = useState<string | null>(null);
  const [detectingFaces, setDetectingFaces] = useState(false);
  const [pinFaceMode, setPinFaceMode] = useState(false);
  const [faceProviderLabel, setFaceProviderLabel] = useState("");

  // AI Transcript, Filler Removal & Show Notes state
  const [transcript, setTranscript] = useState<PodcastTranscriptCue[]>([]);
  const [transcribing, setTranscribing] = useState(false);
  const [pauseThresholdSec, setPauseThresholdSec] = useState(0.85);
  const [skipFillersEnabled, setSkipFillersEnabled] = useState(false);
  const [showNotes, setShowNotes] = useState<PodcastAiShowNotes | null>(null);
  const [generatingNotes, setGeneratingNotes] = useState(false);

  // Audio Lab, Music Bed, Color Match, Cloud Sync & Render Queue state
  const [syncingCameras, setSyncingCameras] = useState(false);
  const [voiceChainEnabled, setVoiceChainEnabled] = useState(false);
  const [denoiseEnabled, setDenoiseEnabled] = useState(false);
  const [autoPiloting, setAutoPiloting] = useState(false);
  const [loudnessTarget, setLoudnessTarget] = useState<-16 | -14 | -19>(-16);
  const [musicAssetId, setMusicAssetId] = useState("");
  const [musicVolume, setMusicVolume] = useState(0.18);
  const [musicDuckEnabled, setMusicDuckEnabled] = useState(true);
  const [colorMatches, setColorMatches] = useState<Partial<Record<PodcastSlotNumber, ColorMatchAdjustment>>>({});
  const [matchingColors, setMatchingColors] = useState(false);
  const [batchClipStatus, setBatchClipStatus] = useState("");
  const [cloudSyncState, setCloudSyncState] = useState<"idle" | "saving" | "synced" | "local-only">("idle");
  const [renderProgress, setRenderProgress] = useState<{ percent: number; label: string } | null>(null);
  const [analyzingAudio, setAnalyzingAudio] = useState(false);
  const [audioFingerprint, setAudioFingerprint] = useState<AudioFingerprint | null>(null);
  const [audioRecommendations, setAudioRecommendations] = useState<string[]>([]);

  // Transport & Playback state
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  // Cuts, Upload, Recording & Export state
  const [cuts, setCuts] = useState<PodcastCutItem[]>([]);
  const [cutUndoStack, setCutUndoStack] = useState<PodcastCutItem[][]>([]);
  const [cutRedoStack, setCutRedoStack] = useState<PodcastCutItem[][]>([]);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [loadingWaveform, setLoadingWaveform] = useState(false);
  const [captionStyle, setCaptionStyle] = useState<PodcastCaptionStyle>("off");
  const [saving, setSaving] = useState(false);
  const [showExportBar, setShowExportBar] = useState(false);
  const [exportFormat, setExportFormat] = useState<"mp4" | "audiogram" | "mp3" | "wav">("mp4");
  const [recoveredInfo, setRecoveredInfo] = useState<{ blob: Blob; startedAt: number } | null>(null);
  const [exportResolution, setExportResolution] = useState<"720p" | "1080p">("1080p");
  const [exportSaveToProject, setExportSaveToProject] = useState(false);
  const [exportingMp4, setExportingMp4] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestPair, setGuestPair] = useState<{ streamId: string; pushUrl: string; viewUrl: string } | null>(null);
  const [copiedGuestUrl, setCopiedGuestUrl] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copiedChapters, setCopiedChapters] = useState(false);
  const [status, setStatus] = useState(
    "Ready · Assign cameras, detect speaker faces with AI, transcribe, or auto-sync. Space plays · 1–4 cut."
  );

  // In-Studio Recorder state
  const [showRecorder, setShowRecorder] = useState(false);
  const [recordMode, setRecordMode] = useState<"av" | "audio">("av");
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsedSec, setRecordElapsedSec] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [savingRecording, setSavingRecording] = useState(false);

  useEffect(() => {
    setVideos(initialVideos);
  }, [initialVideos]);

  // Load persisted state per project
  useEffect(() => {
    if (!projectId) return;
    hydratedProjectRef.current = null;
    const available = videos.filter(v => v.project_id === projectId && v.url);
    const availableIds = new Set(available.map(v => v.id));

    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${projectId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedPodcastState>;
        if (Array.isArray(parsed.cameras) && parsed.cameras.length > 0) {
          setCameras(
            DEFAULT_CAMERAS.map(def => {
              const found = parsed.cameras?.find(c => c.slot === def.slot);
              if (!found) return def;
              return {
                ...def,
                ...found,
                color: found.color || def.color,
                assetId: found.assetId && availableIds.has(found.assetId) ? found.assetId : ""
              };
            })
          );
        } else {
          setCameras(defaultCamerasFor(available));
        }
        setCuts(Array.isArray(parsed.cuts) ? normalizeCutList(parsed.cuts) : []);
        setIntroAssetId(parsed.introAssetId && availableIds.has(parsed.introAssetId) ? parsed.introAssetId : "");
        setOutroAssetId(parsed.outroAssetId && availableIds.has(parsed.outroAssetId) ? parsed.outroAssetId : "");
        if (typeof parsed.minShotSec === "number") setMinShotSec(parsed.minShotSec);
        if (typeof parsed.silenceThreshold === "number") setSilenceThreshold(parsed.silenceThreshold);
        if (typeof parsed.crosstalkToWide === "boolean") setCrosstalkToWide(parsed.crosstalkToWide);
        if (parsed.layoutMode === "active" || parsed.layoutMode === "split" || parsed.layoutMode === "pip") {
          setLayoutMode(parsed.layoutMode);
        }
        if (typeof parsed.showLowerThird === "boolean") setShowLowerThird(parsed.showLowerThird);
        if (parsed.lowerThirdStyle === "bar" || parsed.lowerThirdStyle === "pill" || parsed.lowerThirdStyle === "minimal") {
          setLowerThirdStyle(parsed.lowerThirdStyle);
        }
        if (parsed.faceCropMode === "off" || parsed.faceCropMode === "auto" || parsed.faceCropMode === "closeup") {
          setFaceCropMode(parsed.faceCropMode);
        }
        if (parsed.targetAspect === "16:9" || parsed.targetAspect === "9:16") setTargetAspect(parsed.targetAspect);
        if (Array.isArray(parsed.detectedFaces)) setDetectedFaces(parsed.detectedFaces);
        if (Array.isArray(parsed.transcript)) setTranscript(parsed.transcript);
        if (parsed.showNotes) setShowNotes(parsed.showNotes);
        if (typeof parsed.pauseThresholdSec === "number") setPauseThresholdSec(parsed.pauseThresholdSec);
        if (typeof parsed.skipFillersEnabled === "boolean") setSkipFillersEnabled(parsed.skipFillersEnabled);
        if (parsed.loudnessTarget === -16 || parsed.loudnessTarget === -14 || parsed.loudnessTarget === -19) {
          setLoudnessTarget(parsed.loudnessTarget);
        }
      } else {
        const legacyRaw = localStorage.getItem(`${LEGACY_CUTS_PREFIX}${projectId}`);
        setCameras(defaultCamerasFor(available));
        setCuts(legacyRaw ? normalizeCutList(JSON.parse(legacyRaw) as PodcastCutItem[]) : []);
        setIntroAssetId("");
        setOutroAssetId("");
        setDetectedFaces([]);
        setTranscript([]);
        setShowNotes(null);
      }
    } catch {
      setCameras(defaultCamerasFor(available));
      setCuts([]);
    }

    setPlayhead(0);
    setDuration(0);
    setPlaying(false);
    setActiveSlot(1);
    setAudioFingerprint(null);
    setAudioRecommendations([]);
    hydratedProjectRef.current = projectId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Persist complete state per project
  useEffect(() => {
    if (!projectId || hydratedProjectRef.current !== projectId) return;
    try {
      const payload: PersistedPodcastState = {
        cameras,
        cuts,
        introAssetId,
        outroAssetId,
        minShotSec,
        silenceThreshold,
        crosstalkToWide,
        layoutMode,
        showLowerThird,
        lowerThirdStyle,
        faceCropMode,
        targetAspect,
        detectedFaces,
        transcript,
        showNotes,
        pauseThresholdSec,
        skipFillersEnabled,
        loudnessTarget
      };
      localStorage.setItem(`${STORAGE_PREFIX}${projectId}`, JSON.stringify(payload));
      if (cuts.length === 0) localStorage.removeItem(`${LEGACY_CUTS_PREFIX}${projectId}`);
    } catch {
      // ignore quota errors
    }
  }, [
    projectId,
    cameras,
    cuts,
    introAssetId,
    outroAssetId,
    minShotSec,
    silenceThreshold,
    crosstalkToWide,
    layoutMode,
    showLowerThird,
    lowerThirdStyle,
    faceCropMode,
    targetAspect,
    detectedFaces,
    transcript,
    showNotes,
    pauseThresholdSec,
    skipFillersEnabled,
    loudnessTarget
  ]);

  // Check IndexedDB for any crash-interrupted recording from a previous session
  useEffect(() => {
    void loadRecoveryRecording()
      .then(rec => {
        if (rec && rec.blob.size > 1024) {
          setRecoveredInfo({ blob: rec.blob, startedAt: rec.meta.startedAt });
        }
      })
      .catch(() => {});
  }, []);

  // Clean up object URLs, recorder streams, and voice AudioContext on unmount
  useEffect(() => {
    return () => {
      recordStreamRef.current?.getTracks().forEach(t => t.stop());
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (voiceCtxRef.current && voiceCtxRef.current.state !== "closed") {
        void voiceCtxRef.current.close().catch(() => {});
      }
    };
  }, [recordedUrl]);

  const activeCamera = cameras.find(c => c.slot === activeSlot) ?? cameras[0];
  const secondarySlot = getSecondaryCameraSlot(cameras, activeSlot);
  const secondaryCamera = cameras.find(c => c.slot === secondarySlot) ?? null;
  const activeVideoAsset = projectVideos.find(v => v.id === activeCamera.assetId) ?? null;
  const secondaryVideoAsset =
    secondaryCamera && secondaryCamera.assetId
      ? projectVideos.find(v => v.id === secondaryCamera.assetId) ?? null
      : null;

  const allTranscriptWords = useMemo(
    () => transcript.flatMap(cue => cue.words ?? []),
    [transcript]
  );

  const skipRanges = useMemo(
    () => detectFillerWordsAndPauses(allTranscriptWords, pauseThresholdSec, makeId),
    [allTranscriptWords, pauseThresholdSec]
  );

  const activeSpeakerFace = useMemo(() => {
    if (selectedFaceId) {
      const explicit = detectedFaces.find(f => f.id === selectedFaceId);
      if (explicit) return explicit;
    }
    return selectActiveSpeakerFace(detectedFaces, playhead);
  }, [detectedFaces, selectedFaceId, playhead]);

  const faceCropTransform = useMemo(() => {
    if (faceCropMode === "off" || !activeSpeakerFace) return null;
    return computeFaceFramingCrop(activeSpeakerFace, faceCropMode, targetAspect);
  }, [faceCropMode, activeSpeakerFace, targetAspect]);

  const totalEpisodeDuration = useMemo(() => {
    const maxCutEnd = cuts.reduce((acc, c) => Math.max(acc, c.end), 0);
    return Math.max(duration, maxCutEnd, 1);
  }, [duration, cuts]);

  const activeCaptionCue = useMemo(() => {
    if (captionStyle === "off" || transcript.length === 0) return null;
    return transcript.find(c => playhead >= c.start && playhead <= c.end + 0.15) ?? null;
  }, [captionStyle, transcript, playhead]);

  const pushCutHistory = useCallback((snapshot: PodcastCutItem[]) => {
    setCutUndoStack(prev => [...prev.slice(-29), snapshot]);
    setCutRedoStack([]);
  }, []);

  const handleUndoCuts = useCallback(() => {
    setCutUndoStack(prev => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setCutRedoStack(r => [...r.slice(-29), cuts]);
      setCuts(previous);
      setStatus("Undid last cut edit.");
      return prev.slice(0, -1);
    });
  }, [cuts]);

  const handleRedoCuts = useCallback(() => {
    setCutRedoStack(prev => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setCutUndoStack(u => [...u.slice(-29), cuts]);
      setCuts(next);
      setStatus("Redid cut edit.");
      return prev.slice(0, -1);
    });
  }, [cuts]);

  const handleSplitAtPlayhead = useCallback(() => {
    const t = mainVideoRef.current?.currentTime ?? playhead;
    const next = splitCutAtTime(cuts, t, 0.25, makeId);
    if (next.length === cuts.length) {
      setStatus("Move playhead inside a cut segment to split.");
      return;
    }
    pushCutHistory(cuts);
    setCuts(next);
    setStatus(`Split cut at ${formatTimecode(t, 30)}.`);
  }, [cuts, playhead, pushCutHistory]);

  // Decode audio waveform peaks automatically for the visual timeline (guarded at 120 MB)
  useEffect(() => {
    const url = activeVideoAsset?.url;
    const size = activeVideoAsset?.sizeBytes;
    if (!url || (typeof size === "number" && size > 120 * 1024 * 1024)) {
      setWaveformPeaks([]);
      return;
    }
    let cancelled = false;
    setLoadingWaveform(true);
    decodeAudioFromUrl(url)
      .then(buf => {
        if (cancelled) return;
        const { rms } = buildRmsFromBuffer(buf, Math.max(0.08, buf.duration / 360));
        setWaveformPeaks(downsampleWaveformPeaks(rms, 160));
      })
      .catch(() => {
        if (!cancelled) setWaveformPeaks([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingWaveform(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeVideoAsset?.url, activeVideoAsset?.sizeBytes]);

  // Apply volume/mute/playbackRate
  useEffect(() => {
    const main = mainVideoRef.current;
    const sec = secondaryVideoRef.current;
    if (main) {
      main.volume = Math.max(0, Math.min(1, volume));
      main.muted = muted;
      main.playbackRate = playbackRate;
    }
    if (sec) {
      sec.muted = true;
      sec.playbackRate = playbackRate;
    }
  }, [volume, muted, playbackRate, layoutMode, activeVideoAsset?.id, secondaryVideoAsset?.id]);

  // Real Web Audio API Broadcast Voice Chain toggle
  const handleToggleVoiceChain = useCallback((next: boolean) => {
    setVoiceChainEnabled(next);
    const main = mainVideoRef.current;
    if (!main) return;
    if (!next) {
      if (voiceNodesRef.current && voiceCtxRef.current && voiceSrcRef.current) {
        try {
          voiceSrcRef.current.disconnect();
          voiceSrcRef.current.connect(voiceCtxRef.current.destination);
        } catch {
          // ignore
        }
      }
      setStatus("Broadcast voice chain bypassed.");
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!voiceCtxRef.current || voiceCtxRef.current.state === "closed") {
        voiceCtxRef.current = new AC();
      }
      const ctx = voiceCtxRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      if (voiceBoundVideoRef.current !== main || !voiceSrcRef.current) {
        voiceSrcRef.current = ctx.createMediaElementSource(main);
        voiceBoundVideoRef.current = main;
        const hpf = ctx.createBiquadFilter();
        hpf.type = "highpass";
        hpf.frequency.value = 80;
        const eq = ctx.createBiquadFilter();
        eq.type = "peaking";
        eq.frequency.value = 3500;
        eq.gain.value = 2.5;
        eq.Q.value = 1.1;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 8;
        comp.ratio.value = 4;
        comp.attack.value = 0.008;
        comp.release.value = 0.14;
        const makeup = ctx.createGain();
        makeup.gain.value = loudnessTarget === -14 ? 1.45 : loudnessTarget === -16 ? 1.25 : 1.05;
        voiceNodesRef.current = { hpf, eq, comp, makeup };
      }
      const nodes = voiceNodesRef.current!;
      nodes.makeup.gain.value = loudnessTarget === -14 ? 1.45 : loudnessTarget === -16 ? 1.25 : 1.05;
      voiceSrcRef.current.disconnect();
      voiceSrcRef.current.connect(nodes.hpf);
      nodes.hpf.connect(nodes.eq);
      nodes.eq.connect(nodes.comp);
      nodes.comp.connect(nodes.makeup);
      nodes.makeup.connect(ctx.destination);
      setStatus(`Broadcast voice chain active (80 Hz HPF · +2.5 dB Presence · 4:1 Comp · ${loudnessTarget} LUFS target).`);
    } catch {
      setVoiceChainEnabled(false);
      setStatus("Live voice processing requires CORS-enabled media. Use Audio Diagnostics to inspect this file.");
    }
  }, [loudnessTarget]);

  const syncSecondaryVideo = useCallback(
    (forcePlayState?: boolean) => {
      const main = mainVideoRef.current;
      const sec = secondaryVideoRef.current;
      if (!main || !sec || layoutMode === "active" || !secondaryVideoAsset?.url) return;
      const relativeOffsetSec = ((secondaryCamera?.syncOffsetMs ?? 0) - activeCamera.syncOffsetMs) / 1000;
      const targetTime = Math.max(0, main.currentTime + relativeOffsetSec);
      if (Math.abs(sec.currentTime - targetTime) > 0.14) {
        try {
          sec.currentTime = targetTime;
        } catch {
          // ignore
        }
      }
      const shouldPlay = forcePlayState ?? !main.paused;
      if (shouldPlay && sec.paused) void sec.play().catch(() => {});
      else if (!shouldPlay && !sec.paused) sec.pause();
    },
    [layoutMode, secondaryVideoAsset?.url, secondaryCamera?.syncOffsetMs, activeCamera.syncOffsetMs]
  );

  useEffect(() => {
    syncSecondaryVideo();
  }, [layoutMode, syncSecondaryVideo]);

  const seekTo = useCallback(
    (targetSeconds: number) => {
      const clamped = Math.max(0, Math.min(totalEpisodeDuration, targetSeconds));
      const main = mainVideoRef.current;
      if (main) {
        try {
          main.currentTime = clamped;
        } catch {
          // ignore
        }
      }
      setPlayhead(clamped);
      const sec = secondaryVideoRef.current;
      if (sec && layoutMode !== "active") {
        const relativeOffsetSec = ((secondaryCamera?.syncOffsetMs ?? 0) - activeCamera.syncOffsetMs) / 1000;
        try {
          sec.currentTime = Math.max(0, clamped + relativeOffsetSec);
        } catch {
          // ignore
        }
      }
    },
    [totalEpisodeDuration, layoutMode, secondaryCamera?.syncOffsetMs, activeCamera.syncOffsetMs]
  );

  const togglePlay = useCallback(() => {
    const main = mainVideoRef.current;
    if (!main || !activeVideoAsset?.url) return;
    if (main.paused) {
      void main
        .play()
        .then(() => {
          setPlaying(true);
          syncSecondaryVideo(true);
        })
        .catch(() => {});
    } else {
      main.pause();
      secondaryVideoRef.current?.pause();
      setPlaying(false);
    }
  }, [activeVideoAsset?.url, syncSecondaryVideo]);

  const switchCamera = useCallback(
    (slot: PodcastSlotNumber, options?: { recordCut?: boolean; seekTime?: number }) => {
      const targetCam = cameras.find(c => c.slot === slot);
      if (!targetCam || !targetCam.assetId) return;
      const main = mainVideoRef.current;
      const currentPos = options?.seekTime ?? main?.currentTime ?? playhead;
      const resumePlay = main ? !main.paused : playing;
      const assetChanged = targetCam.assetId !== activeCamera.assetId;

      if (assetChanged) {
        const relOffset = (targetCam.syncOffsetMs - activeCamera.syncOffsetMs) / 1000;
        pendingSeekRef.current = {
          time: Math.max(0, currentPos + relOffset),
          resumePlay
        };
      } else if (options?.seekTime !== undefined && main) {
        try {
          main.currentTime = Math.max(0, options.seekTime);
        } catch {
          // ignore
        }
      }

      setActiveSlot(slot);

      if (options?.recordCut !== false) {
        const cutAt = Number(Math.max(0, currentPos).toFixed(2));
        setCuts(prev =>
          normalizeCutList([
            ...prev.map((c, idx) =>
              idx === prev.length - 1 && c.start < cutAt ? { ...c, end: cutAt } : c
            ),
            {
              id: makeId(),
              slot,
              assetId: targetCam.assetId,
              label: targetCam.label,
              start: cutAt,
              end: Number((cutAt + 5).toFixed(2)),
              reason: "manual"
            }
          ])
        );
        setStatus(`Cut to ${targetCam.label} at ${formatTimecode(cutAt, 30)}`);
      }
    },
    [cameras, playhead, playing, activeCamera.assetId, activeCamera.syncOffsetMs]
  );

  function handleMainLoadedMetadata(e: React.SyntheticEvent<HTMLVideoElement>) {
    const el = e.currentTarget;
    if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
    const pending = pendingSeekRef.current;
    if (pending) {
      pendingSeekRef.current = null;
      const safeTime = Number.isFinite(el.duration) && el.duration > 0
        ? Math.min(Math.max(0, pending.time), Math.max(0, el.duration - 0.05))
        : Math.max(0, pending.time);
      try {
        el.currentTime = safeTime;
      } catch {
        // ignore
      }
      setPlayhead(safeTime);
      if (pending.resumePlay) {
        void el.play().then(() => { setPlaying(true); syncSecondaryVideo(true); }).catch(() => setPlaying(false));
      } else {
        syncSecondaryVideo(false);
      }
    }
  }

  function handleMainTimeUpdate(e: React.SyntheticEvent<HTMLVideoElement>) {
    const el = e.currentTarget;
    const t = el.currentTime;
    // Live Filler Word & Dead-Air auto-skip during playback
    if (skipFillersEnabled && !el.paused && skipRanges.length > 0) {
      const hit = skipRanges.find(s => t >= s.start && t < s.end - 0.08);
      if (hit) {
        try {
          el.currentTime = hit.end;
          setPlayhead(hit.end);
          syncSecondaryVideo();
          return;
        } catch {
          // ignore
        }
      }
    }
    setPlayhead(t);
    syncSecondaryVideo();
  }

  // AI Speaker Face Detection (DRIX AI Gemini Vision + local FaceDetector fallback)
  async function handleRunAiFaceDetection() {
    if (!activeVideoAsset?.url) {
      setStatus("Assign a camera video first before detecting speaker faces.");
      return;
    }
    setDetectingFaces(true);
    setDockTab("faces");
    setStatus("Analysing sampled frames to lock speaker positions…");
    try {
      const frames = await sampleKeyframesFromVideo(activeVideoAsset.url, 4);
      const speakerHint = cameras
        .filter(c => c.assetId)
        .map(c => c.speakerName)
        .filter(Boolean)
        .join(", ");

      const res = await fetch("/api/podcast/ai-director", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "detect-speaker-faces",
          frames,
          speakerHint
        })
      });

      if (res.ok) {
        const data = (await res.json()) as {
          model?: string;
          faces?: SpeakerFaceBox[];
        };
        const found = Array.isArray(data.faces) ? data.faces : [];
        if (found.length > 0) {
          setDetectedFaces(found);
          setSelectedFaceId(null);
          if (faceCropMode === "off") setFaceCropMode("auto");
          setFaceProviderLabel("Vision framing");
          setStatus(`Detected ${found.length} speaker face locks. Active speaker framing is ready.`);
          return;
        }
      }

      // Honest fallback: try Chromium FaceDetector API if supported locally
      const FaceDetectorCtor = (window as unknown as {
        FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => {
          detect: (source: HTMLImageElement) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
        };
      }).FaceDetector;

      if (FaceDetectorCtor) {
        const detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 6 });
        const img = new Image();
        img.src = frames[0].imageDataUrl;
        await new Promise<void>((r, rej) => {
          img.onload = () => r();
          img.onerror = () => rej(new Error("Image decode error"));
        });
        const localFaces = await detector.detect(img);
        if (localFaces.length > 0) {
          const mapped: SpeakerFaceBox[] = localFaces.map((f, idx) => ({
            id: `local-face-${idx}-${Date.now()}`,
            label: `Speaker ${idx + 1}`,
            cx: Number(((f.boundingBox.x + f.boundingBox.width / 2) / img.width).toFixed(4)),
            cy: Number(((f.boundingBox.y + f.boundingBox.height / 2) / img.height).toFixed(4)),
            w: Number((f.boundingBox.width / img.width).toFixed(4)),
            h: Number((f.boundingBox.height / img.height).toFixed(4)),
            speakingScore: idx === 0 ? 0.85 : 0.65,
            timeSec: frames[0].timeSec
          }));
          setDetectedFaces(mapped);
          setSelectedFaceId(null);
          if (faceCropMode === "off") setFaceCropMode("auto");
          setFaceProviderLabel("Local FaceDetector");
          setStatus(`Detected ${mapped.length} faces locally! Click any speaker card to lock their face.`);
          return;
        }
      }

      const errData = res.ok ? null : ((await res.json().catch(() => null)) as { error?: string } | null);
      setPinFaceMode(true);
      setStatus(
        `${errData?.error || "No faces returned automatically."} Click directly on any speaker's face on the monitor to lock framing manually.`
      );
    } catch (err) {
      setPinFaceMode(true);
      setStatus(
        `Automatic face scan unavailable (${err instanceof Error ? err.message : "Error"}). Click directly on a face on the monitor to pin it manually.`
      );
    } finally {
      setDetectingFaces(false);
    }
  }

  // Click-to-Pin Face on the Program Monitor
  function handleMonitorClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!pinFaceMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const cy = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height));
    const label = activeCamera.speakerName?.trim() || `Speaker ${detectedFaces.length + 1}`;
    const newFace: SpeakerFaceBox = {
      id: `pin-${makeId()}`,
      label,
      cx: Number(cx.toFixed(4)),
      cy: Number(cy.toFixed(4)),
      w: 0.17,
      h: 0.28,
      speakingScore: 1,
      timeSec: Number(playhead.toFixed(2)),
      slot: activeSlot
    };
    setDetectedFaces(prev => [...prev, newFace]);
    setSelectedFaceId(newFace.id);
    if (faceCropMode === "off") setFaceCropMode("auto");
    setFaceProviderLabel("Manual Pin");
    setPinFaceMode(false);
    setStatus(`Pinned "${label}" face at (${Math.round(cx * 100)}%, ${Math.round(cy * 100)}%). Framing locked!`);
  }

  // AI Transcription via /api/transcribe (automatically uses FFmpeg server-side audio extraction for videos > 20 MB!)
  async function handleRunTranscribe(): Promise<PodcastTranscriptCue[]> {
    if (!projectId || !activeVideoAsset) {
      setStatus("Assign a camera video first to transcribe.");
      return [];
    }
    setTranscribing(true);
    setDockTab("transcript");
    const isLarge = typeof activeVideoAsset.sizeBytes === "number" && activeVideoAsset.sizeBytes > 20 * 1024 * 1024;
    try {
      let res: Response;
      if (isLarge) {
        setStatus(`Extracting lightweight 16 kHz audio from "${activeVideoAsset.name}" via FFmpeg…`);
        const extRes = await fetch("/api/podcast/extract-audio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, assetId: activeVideoAsset.id })
        });
        if (!extRes.ok) {
          const e = (await extRes.json().catch(() => null)) as { error?: string } | null;
          throw new Error(e?.error || `Audio extract HTTP ${extRes.status}`);
        }
        const mp3Blob = await extRes.blob();
        setStatus(`Transcribing ${(mp3Blob.size / (1024 * 1024)).toFixed(1)} MB extracted audio with DRIX AI…`);
        const fd = new FormData();
        fd.append("projectId", projectId);
        fd.append("durationSeconds", String(Math.max(5, Math.round(duration || 60))));
        fd.append("file", mp3Blob, "podcast-audio.mp3");
        res = await fetch("/api/transcribe", { method: "POST", body: fd });
      } else {
        setStatus(`Transcribing "${activeVideoAsset.name}"…`);
        res = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId,
            assetId: activeVideoAsset.id,
            durationSeconds: Math.max(5, Math.round(duration || 60))
          })
        });
      }

      const data = (await res.json()) as {
        provider?: string;
        captions?: PodcastTranscriptCue[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const cues = Array.isArray(data.captions) ? data.captions : [];
      setTranscript(cues);
      setStatus(`Transcribed ${cues.length} phrases (${data.provider || "DRIX AI"}). Karaoke captions & filler scan ready!`);
      return cues;
    } catch (err) {
      setStatus(`Transcription failed: ${err instanceof Error ? err.message : "Error"}`);
      return [];
    } finally {
      setTranscribing(false);
    }
  }

  function handleAutoSplitWideShot() {
    if (!activeVideoAsset || detectedFaces.length === 0) {
      setStatus("Detect or pin speaker faces first before splitting the wide shot.");
      return;
    }
    const generated = buildAutoSplitWideShotCuts(
      activeVideoAsset.id,
      activeSlot,
      activeCamera.label,
      totalEpisodeDuration,
      detectedFaces,
      Math.max(1.5, minShotSec),
      makeId
    );
    pushCutHistory(cuts);
    setCuts(generated.map(({ face: _face, ...cut }) => {
      void _face;
      return cut;
    }));
    if (faceCropMode === "off") setFaceCropMode("auto");
    setStatus(`Split wide shot into ${generated.length} speaker-face cuts! Ready to preview or Export MP4.`);
  }

  function handleDeleteTranscriptCue(cue: PodcastTranscriptCue) {
    const baseCuts =
      cuts.length > 0
        ? cuts
        : activeVideoAsset
          ? [{ id: makeId(), slot: activeSlot, assetId: activeVideoAsset.id, label: activeCamera.label, start: 0, end: totalEpisodeDuration }]
          : [];
    pushCutHistory(baseCuts);
    const updated = removeCueRangeFromCuts(baseCuts, cue.start, cue.end);
    setCuts(updated);
    setTranscript(prev => prev.filter(item => item.id !== cue.id));
    setStatus(`Removed "${cue.text.slice(0, 32)}…" from transcript & video timeline (Ctrl+Z to undo).`);
  }

  function handleDownloadRssXml() {
    const title = projects.find(p => p.id === projectId)?.name || "DRIX Podcast";
    const xml = buildPodcastRssXml({
      title,
      description: showNotes?.summary || "Published from DRIX Studio Podcast Studio",
      author: activeCamera.speakerName || "DRIX Creator",
      siteUrl: typeof window !== "undefined" ? window.location.origin : "https://www.drixstudio.drixelsa.co.za",
      episodes: [
        {
          title: showNotes?.titles[0] || title,
          description: showNotes?.summary || "Episode export from DRIX Studio",
          audioUrl: `${typeof window !== "undefined" ? window.location.origin : "https://www.drixstudio.drixelsa.co.za"}/podcast-master.mp3`,
          durationSec: totalEpisodeDuration
        }
      ]
    });
    const blob = new Blob([xml], { type: "application/rss+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^\w\- ]+/g, "").trim() || "podcast"}-feed.xml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus("Downloaded Spotify / Apple Podcasts RSS XML feed.");
  }

  // 1-Click Auto-Pilot Pipeline: Transcribe -> AI Detect Faces -> Auto-Split / Auto-Switch -> AI Show Notes & Clips
  async function handleRunAutoPilot() {
    if (!projectId || !activeVideoAsset) {
      setStatus("Assign a camera video first to prepare this episode.");
      return;
    }
    setAutoPiloting(true);
    try {
      setStatus("Step 1/4: Transcribing audio & scanning fillers…");
      const cues = transcript.length > 0 ? transcript : await handleRunTranscribe();
      setStatus("Step 2/4: Detecting speaker positions…");
      await handleRunAiFaceDetection();
      setStatus("Step 3/4: Building camera cut list…");
      if (cameras.filter(c => Boolean(c.assetId)).length >= 2) {
        await runVoiceActivityAutoSwitch();
      } else if (detectedFaces.length > 0) {
        handleAutoSplitWideShot();
      }
      if (cues.length > 0) {
        setStatus("Step 4/4: Preparing titles, summary, chapters and clip suggestions…");
        await handleGenerateShowNotes();
      }
      if (captionStyle === "off" && cues.length > 0) setCaptionStyle("yellow");
      setDockTab("notes");
      setStatus("Episode preparation complete. Review cuts, captions, and export clips when ready.");
    } finally {
      setAutoPiloting(false);
    }
  }

  // AI Show Notes & Viral Clips via /api/podcast/ai-director (Groq/Gemini auto-routing)
  async function handleGenerateShowNotes() {
    if (transcript.length === 0) {
      setDockTab("transcript");
      setStatus("Transcribe the episode first in the Text tab.");
      return;
    }
    setGeneratingNotes(true);
    setDockTab("notes");
    setStatus("Preparing episode titles, summary, takeaways and clip moments…");
    try {
      const flatText = transcript.map(c => `[${formatTimecode(c.start, 30)}] ${c.text}`).join("\n");
      const res = await fetch("/api/podcast/ai-director", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "show-notes-and-clips",
          episodeTitle: projects.find(p => p.id === projectId)?.name || "Podcast Episode",
          durationSec: totalEpisodeDuration,
          transcript: flatText
        })
      });
      const data = (await res.json()) as PodcastAiShowNotes & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setShowNotes({
        provider: data.provider || "drix-ai",
        model: data.model || "auto",
        titles: data.titles ?? [],
        summary: data.summary ?? "",
        takeaways: data.takeaways ?? [],
        chapters: data.chapters ?? [],
        viralClips: data.viralClips ?? []
      });
      setStatus(`Show notes ready. Identified ${data.viralClips?.length ?? 0} candidate clip moments.`);
    } catch (err) {
      setStatus(`Show Notes failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setGeneratingNotes(false);
    }
  }

  // Real Cross-Camera Waveform Auto-Sync (normalized cross-correlation)
  async function handleAutoSyncCameras() {
    const assigned = cameras
      .map(cam => ({ cam, asset: projectVideos.find(v => v.id === cam.assetId) }))
      .filter((x): x is { cam: PodcastCameraProfile; asset: PodcastVideoAsset } => Boolean(x.asset?.url));
    if (assigned.length < 2) {
      setStatus("Assign at least 2 camera angles to auto-sync their waveforms.");
      return;
    }
    const oversized = assigned.find(
      item => typeof item.asset.sizeBytes === "number" && item.asset.sizeBytes > MAX_BROWSER_AUDIO_BYTES
    );
    if (oversized) {
      setStatus(`"${oversized.asset.name}" is over 220 MB — nudge Sync (ms) manually.`);
      return;
    }
    setSyncingCameras(true);
    setStatus(`Aligning ${assigned.length} cameras via audio cross-correlation…`);
    try {
      const stepSec = 0.05; // 50ms precision
      const buffers = await Promise.all(
        assigned.map(async item => ({
          cam: item.cam,
          rms: buildRmsFromBuffer(await decodeAudioFromUrl(item.asset.url!), stepSec).rms
        }))
      );
      const ref = buffers[0];
      const nextOffsets = new Map<PodcastSlotNumber, number>([[ref.cam.slot, 0]]);
      const summary: string[] = [];
      for (let i = 1; i < buffers.length; i++) {
        const tgt = buffers[i];
        const res = estimateCrossCamSyncOffsetMs(ref.rms, tgt.rms, stepSec, 10);
        nextOffsets.set(tgt.cam.slot, res.offsetMs);
        summary.push(`${tgt.cam.label}: ${res.offsetMs >= 0 ? "+" : ""}${res.offsetMs}ms (${Math.round(res.confidence * 100)}%)`);
      }
      setCameras(prev =>
        prev.map(c => (nextOffsets.has(c.slot) ? { ...c, syncOffsetMs: nextOffsets.get(c.slot)! } : c))
      );
      setStatus(`Auto-sync complete! ${summary.join(" · ")}`);
    } catch (err) {
      setStatus(`Auto-sync failed: ${err instanceof Error ? err.message : "Audio decode error"}`);
    } finally {
      setSyncingCameras(false);
    }
  }

  // Real Audio Health Diagnostics using existing src/lib/audio-intelligence.ts
  async function handleAnalyzeAudio() {
    if (!activeVideoAsset?.url) return;
    setAnalyzingAudio(true);
    setDockTab("audio");
    setStatus(`Inspecting audio headroom, clipping & silence on "${activeVideoAsset.name}"…`);
    try {
      const decoded = await decodeAudioFromUrl(activeVideoAsset.url);
      const fp = analyzeAudioBuffer(decoded);
      const notes = getAudioRecommendations(fp);
      setAudioFingerprint(fp);
      setAudioRecommendations(notes);
      setStatus(`Audio check complete · Peak ${fp.peakDbfs.toFixed(1)} dBFS · Avg ${fp.rmsDbfs.toFixed(1)} dBFS.`);
    } catch (err) {
      setStatus(`Audio check failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setAnalyzingAudio(false);
    }
  }

  // Real Voice-Activity Auto-Switcher
  async function runVoiceActivityAutoSwitch() {
    const assigned = cameras
      .map(cam => ({ cam, asset: projectVideos.find(v => v.id === cam.assetId) }))
      .filter((x): x is { cam: PodcastCameraProfile; asset: PodcastVideoAsset } => Boolean(x.asset?.url));
    if (assigned.length === 0) {
      setStatus("Assign at least one camera video before running Auto-Switch.");
      return;
    }
    const oversized = assigned.find(
      item => typeof item.asset.sizeBytes === "number" && item.asset.sizeBytes > MAX_BROWSER_AUDIO_BYTES
    );
    if (oversized) {
      setStatus(`"${oversized.asset.name}" is over 220 MB — cut manually with keys 1–4.`);
      return;
    }

    setAutoSwitching(true);
    setStatus(`Analyzing ${assigned.length} speaker audio tracks at 250ms resolution…`);
    try {
      const stepSec = 0.25;
      const profiles = await Promise.all(
        assigned.map(async item => {
          const decoded = await decodeAudioFromUrl(item.asset.url!);
          const env = buildRmsFromBuffer(decoded, stepSec);
          return {
            slot: item.cam.slot,
            assetId: item.cam.assetId,
            label: item.cam.label,
            syncOffsetMs: item.cam.syncOffsetMs,
            duration: env.duration,
            rms: env.rms
          };
        })
      );

      const wideAssigned = assigned.some(a => a.cam.slot === 3) ? 3 : undefined;
      const generated = buildAutoSwitchCuts(
        profiles,
        {
          stepSec,
          minShotSec,
          silenceThreshold,
          crosstalkToWide: crosstalkToWide && Boolean(wideAssigned),
          crosstalkRatio: 0.72,
          wideSlot: wideAssigned
        },
        makeId
      );

      setCuts(generated);
      const crosstalkCount = generated.filter(c => c.reason === "crosstalk").length;
      setStatus(
        `Generated ${generated.length} speaker-driven cuts${
          crosstalkCount > 0 ? ` (${crosstalkCount} wide crosstalk shots)` : ""
        }. Click any block to preview.`
      );
    } catch (err) {
      setStatus(`Auto-switch failed: ${err instanceof Error ? err.message : "Audio decode error"}`);
    } finally {
      setAutoSwitching(false);
    }
  }

  // Keyboard shortcuts
  const shortcutRef = useRef({ togglePlay, seekTo, switchCamera, playhead, handleSplitAtPlayhead, handleUndoCuts, handleRedoCuts });
  shortcutRef.current = { togglePlay, seekTo, switchCamera, playhead, handleSplitAtPlayhead, handleUndoCuts, handleRedoCuts };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLElement && t.closest("input, textarea, select, [contenteditable]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) shortcutRef.current.handleRedoCuts();
        else shortcutRef.current.handleUndoCuts();
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        shortcutRef.current.togglePlay();
      } else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        shortcutRef.current.seekTo(shortcutRef.current.playhead - 5);
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "l") {
        e.preventDefault();
        shortcutRef.current.seekTo(shortcutRef.current.playhead + 5);
      } else if (e.key === "1") shortcutRef.current.switchCamera(1);
      else if (e.key === "2") shortcutRef.current.switchCamera(2);
      else if (e.key === "3") shortcutRef.current.switchCamera(3);
      else if (e.key === "4") shortcutRef.current.switchCamera(4);
      else if (e.key.toLowerCase() === "x") shortcutRef.current.handleSplitAtPlayhead();
      else if (e.key.toLowerCase() === "s") setLayoutMode("split");
      else if (e.key.toLowerCase() === "p") setLayoutMode("pip");
      else if (e.key.toLowerCase() === "f") setLayoutMode("active");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function handleQuickUpload(file: File | null) {
    if (!file || !projectId) return;
    setUploading(true);
    setStatus(`Uploading "${file.name}" to project…`);
    try {
      const supabase = createClient();
      let resolvedUserId = userId;
      if (!resolvedUserId) {
        const { data: { user } } = await supabase.auth.getUser();
        resolvedUserId = user?.id;
      }
      if (!resolvedUserId) throw new Error("Sign in required to upload media.");

      const safeName = file.name.replace(/[^\w.\- ()]+/g, "_");
      const objectPath = `${projectId}/${makeId()}-${safeName}`;
      const mimeType = file.type || "video/mp4";
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, file, { contentType: mimeType, upsert: false });
      if (upErr) throw upErr;

      const { data: inserted, error: dbErr } = await supabase
        .from("media_assets")
        .insert({
          project_id: projectId,
          uploaded_by: resolvedUserId,
          bucket_id: "project-media",
          object_path: objectPath,
          original_filename: file.name,
          media_type: "video",
          mime_type: mimeType,
          size_bytes: file.size,
          metadata: { folder: "Podcast" }
        })
        .select("id")
        .single();
      if (dbErr) throw dbErr;

      const { data: signed } = await supabase.storage
        .from("project-media")
        .createSignedUrl(objectPath, 3600);

      const newAsset: PodcastVideoAsset = {
        id: inserted.id,
        project_id: projectId,
        name: file.name,
        url: signed?.signedUrl ?? null,
        sizeBytes: file.size,
        mimeType
      };
      setVideos(prev => [newAsset, ...prev]);
      setCameras(prev => {
        const openIdx = prev.findIndex(c => !c.assetId);
        if (openIdx < 0) return prev;
        return prev.map((c, idx) => (idx === openIdx ? { ...c, assetId: newAsset.id } : c));
      });
      setStatus(`Uploaded "${file.name}" and added to Podcast Studio.`);
    } catch (err) {
      setStatus(`Upload failed: ${err instanceof Error ? err.message : "Storage error"}`);
    } finally {
      setUploading(false);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  }

  async function startStudioRecording() {
    if (isRecording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: recordMode === "av" ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      recordStreamRef.current = stream;
      if (recorderPreviewRef.current && recordMode === "av") {
        recorderPreviewRef.current.srcObject = stream;
        void recorderPreviewRef.current.play().catch(() => {});
      }
      const preferredTypes =
        recordMode === "av"
          ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
          : ["audio/webm;codecs=opus", "audio/webm"];
      const mimeType = preferredTypes.find(t => MediaRecorder.isTypeSupported(t)) ?? "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordChunksRef.current = [];
      let chunkIdx = 0;
      void initRecoverySession(projectId, mimeType || (recordMode === "av" ? "video/webm" : "audio/webm")).catch(() => {});
      recorder.ondataavailable = ev => {
        if (ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
          void appendRecoveryChunk(chunkIdx++, ev.data).catch(() => {});
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(recordChunksRef.current, {
          type: mimeType || (recordMode === "av" ? "video/webm" : "audio/webm")
        });
        setRecordedUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        setRecordedBlob(blob);
        setRecoveredInfo(null);
        void clearRecoveryRecording().catch(() => {});
        stream.getTracks().forEach(t => t.stop());
        recordStreamRef.current = null;
        if (recorderPreviewRef.current) recorderPreviewRef.current.srcObject = null;
      };
      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setRecordElapsedSec(0);
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => setRecordElapsedSec(p => p + 1), 1000);
      setStatus(`Recording ${recordMode === "av" ? "camera & mic" : "podcast audio"} directly in studio…`);
    } catch (err) {
      setStatus(`Could not access mic/camera: ${err instanceof Error ? err.message : "Permission denied"}`);
    }
  }

  function stopStudioRecording() {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setStatus("Podcast recording ready · Download or save directly into a camera slot.");
  }

  async function saveRecordingToProject() {
    if (!recordedBlob || !projectId) return;
    setSavingRecording(true);
    try {
      const file = new File([recordedBlob], formatPodcastRecordingName(new Date(), "webm"), {
        type: recordedBlob.type || "video/webm"
      });
      await handleQuickUpload(file);
    } finally {
      setSavingRecording(false);
    }
  }

  function downloadRecordedFile() {
    if (!recordedUrl) return;
    const a = document.createElement("a");
    a.href = recordedUrl;
    a.download = formatPodcastRecordingName(new Date(), "webm");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function handleCopyChapters() {
    const text = formatYouTubeChapters(cuts, cameras, 10);
    if (!text) return setStatus("Create or auto-generate cuts first.");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedChapters(true);
      setStatus("Copied YouTube-ready chapters to clipboard.");
      window.setTimeout(() => setCopiedChapters(false), 1800);
    } catch {
      setStatus("Clipboard blocked — use Cut Sheet download.");
    }
  }

  function handleDownloadCutSheet() {
    if (cuts.length === 0) return;
    const lines = [
      `DRIX Studio Podcast Cut Sheet`,
      `Chapters:`,
      formatYouTubeChapters(cuts, cameras, 10),
      ``,
      `Cuts:`,
      ...normalizeCutList(cuts).map((cut, i) => {
        const cam = cameras.find(c => c.slot === cut.slot);
        return `${String(i + 1).padStart(2, "0")}. ${formatTimecode(cut.start, 30)} -> ${formatTimecode(
          cut.end,
          30
        )} | ${cam?.label ?? cut.label} (${cam?.speakerName || "Speaker"})`;
      })
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Podcast Cut Sheet.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleExportFaceCroppedMp4() {
    if (!projectId) return;
    const baseCuts =
      normalizeCutList(cuts).length > 0
        ? normalizeCutList(cuts)
        : activeVideoAsset
          ? [
              {
                id: "default",
                slot: activeSlot,
                assetId: activeVideoAsset.id,
                label: activeCamera.label,
                start: 0,
                end: Math.max(2, Number((duration || mainVideoRef.current?.duration || 10).toFixed(2)))
              }
            ]
          : [];

    const cleanedCuts = skipFillersEnabled && skipRanges.length > 0
      ? applySkipRangesToCuts(baseCuts, skipRanges, 0.25)
      : baseCuts;

    const segments: Array<{
      assetId: string;
      startSec: number;
      endSec: number;
      label?: string;
      face?: { cx: number; cy: number; w: number; h: number } | null;
    }> = [];

    if (introAssetId) {
      const introDur = await probeVideoDuration(projectVideos.find(v => v.id === introAssetId)?.url, 5);
      segments.push({ assetId: introAssetId, startSec: 0, endSec: introDur, label: "Podcast Intro", face: null });
    }

    for (const cut of cleanedCuts) {
      const cam = cameras.find(c => c.slot === cut.slot);
      const offsetSec = (cam?.syncOffsetMs ?? 0) / 1000;
      const startSec = Math.max(0, Number((cut.start + offsetSec).toFixed(2)));
      const endSec = Math.max(startSec + 0.25, Number((cut.end + offsetSec).toFixed(2)));
      const midTime = (cut.start + cut.end) / 2;
      const facePick = faceCropMode !== "off"
        ? (selectedFaceId ? detectedFaces.find(f => f.id === selectedFaceId) ?? null : null) ??
          selectActiveSpeakerFace(detectedFaces, midTime)
        : null;
      segments.push({
        assetId: cut.assetId,
        startSec,
        endSec,
        label: cut.label,
        face: facePick ? { cx: facePick.cx, cy: facePick.cy, w: facePick.w, h: facePick.h } : null
      });
    }

    if (outroAssetId) {
      const outroDur = await probeVideoDuration(projectVideos.find(v => v.id === outroAssetId)?.url, 5);
      segments.push({ assetId: outroAssetId, startSec: 0, endSec: outroDur, label: "Podcast Outro", face: null });
    }

    if (segments.length === 0) {
      setStatus("Assign at least one camera video before exporting MP4.");
      return;
    }

    setExportingMp4(true);
    setRenderProgress({ percent: 4, label: "Starting background render job…" });
    setStatus(
      `Queueing ${segments.length} segment${segments.length === 1 ? "" : "s"} (${targetAspect} ${exportResolution}${
        faceCropMode !== "off" ? " · Face Focus" : ""
      }${musicAssetId ? " · Music Bed" : ""})…`
    );
    try {
      const enrichedSegments = segments.map((seg, idx) => {
        const slot = idx < cleanedCuts.length && !introAssetId ? cleanedCuts[idx]?.slot : undefined;
        const cm = slot ? colorMatches[slot] : undefined;
        return cm ? { ...seg, colorMatch: { brightness: cm.brightness, contrast: cm.contrast, saturation: cm.saturation } } : seg;
      });

      const startRes = await fetch("/api/podcast/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          projectName: projects.find(p => p.id === projectId)?.name || "Podcast Episode",
          segments: enrichedSegments,
          aspect: targetAspect,
          resolution: exportResolution,
          outputFormat: exportFormat,
          faceCropMode,
          voiceChainEnabled,
          denoiseEnabled,
          loudnessTarget,
          captionStyle,
          subtitleCues: transcript.map(c => ({
            start: c.start,
            end: c.end,
            text: c.text,
            speaker: c.speaker,
            ...(c.words ? { words: c.words } : {})
          })),
          musicAssetId: musicAssetId || undefined,
          musicVolume,
          musicDuckEnabled,
          saveToProject: exportSaveToProject,
          async: true
        })
      });

      if (!startRes.ok) {
        const err = (await startRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error || `HTTP ${startRes.status}`);
      }

      const { jobId } = (await startRes.json()) as { jobId: string };
      let finalJob: { status: string; percent: number; phaseLabel: string; error?: string; filename?: string; savedAssetId?: string } | null = null;
      for (let attempt = 0; attempt < 240; attempt++) {
        await new Promise(r => window.setTimeout(r, 1200));
        const pollRes = await fetch(`/api/podcast/export?jobId=${encodeURIComponent(jobId)}`);
        if (!pollRes.ok) throw new Error("Lost connection to render queue.");
        const poll = (await pollRes.json()) as {
          status: string;
          percent: number;
          phaseLabel: string;
          error?: string;
          filename?: string;
          savedAssetId?: string;
        };
        setRenderProgress({ percent: poll.percent, label: poll.phaseLabel });
        if (poll.status === "done") {
          finalJob = poll;
          break;
        }
        if (poll.status === "error") {
          throw new Error(poll.error || "Background render failed.");
        }
      }
      if (!finalJob) throw new Error("Render timed out.");

      const dlRes = await fetch(`/api/podcast/export?jobId=${encodeURIComponent(jobId)}&download=1`);
      if (!dlRes.ok) throw new Error("Could not download finished export.");
      const filename = dlRes.headers.get("X-Drix-Export-Filename") || finalJob.filename || "Podcast Export.mp4";
      const savedAssetId = dlRes.headers.get("X-Drix-Saved-Asset-Id") || finalJob.savedAssetId;
      const blob = await dlRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatus(
        `Exported "${filename}" (${(blob.size / (1024 * 1024)).toFixed(1)} MB)${
          savedAssetId ? " and saved to Project Library!" : "!"
        }`
      );
      setShowExportBar(false);
    } catch (err) {
      setStatus(`Export failed: ${err instanceof Error ? err.message : "Render error"}`);
    } finally {
      setExportingMp4(false);
      setRenderProgress(null);
    }
  }

  async function sendToVideoEditor() {
    if (!projectId) return;
    const baseCuts =
      normalizeCutList(cuts).length > 0
        ? normalizeCutList(cuts)
        : activeVideoAsset
          ? [
              {
                id: "default",
                slot: activeSlot,
                assetId: activeVideoAsset.id,
                label: activeCamera.label,
                start: 0,
                end: Math.max(5, Math.round(duration || mainVideoRef.current?.duration || 10))
              }
            ]
          : [];

    const cleanedCuts = skipFillersEnabled && skipRanges.length > 0
      ? applySkipRangesToCuts(baseCuts, skipRanges, 0.25)
      : baseCuts;

    const bodyCuts: SavedTimelineItem[] = cleanedCuts.map(cut => {
      const cam = cameras.find(c => c.slot === cut.slot);
      const offsetSec = (cam?.syncOffsetMs ?? 0) / 1000;
      const trimStart = Math.max(0, Number((cut.start + offsetSec).toFixed(2)));
      const trimEnd = Math.max(trimStart + 0.5, Number((cut.end + offsetSec).toFixed(2)));
      const suffix = faceCropMode !== "off" && activeSpeakerFace ? ` · Face:${activeSpeakerFace.label}` : "";
      return { assetId: cut.assetId, trimStart, trimEnd, label: `${cut.label}${suffix}` };
    });

    const sequenceItems: SavedTimelineItem[] = [];
    if (introAssetId) {
      const introDur = await probeVideoDuration(projectVideos.find(v => v.id === introAssetId)?.url, 5);
      sequenceItems.push({ assetId: introAssetId, trimStart: 0, trimEnd: introDur, label: "Podcast Intro" });
    }
    sequenceItems.push(...bodyCuts);
    if (outroAssetId) {
      const outroDur = await probeVideoDuration(projectVideos.find(v => v.id === outroAssetId)?.url, 5);
      sequenceItems.push({ assetId: outroAssetId, trimStart: 0, trimEnd: outroDur, label: "Podcast Outro" });
    }

    if (!sequenceItems.length) {
      setStatus("Upload or assign at least one camera source first.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("edit_sessions").upsert(
        { project_id: projectId, timeline: sequenceItems, updated_by: user?.id },
        { onConflict: "project_id" }
      );
      if (error) throw error;
      router.push(`/editor/${projectId}`);
    } catch (err) {
      setStatus(`Failed to save cut list: ${err instanceof Error ? err.message : "Error"}`);
      setSaving(false);
    }
  }

  function handleDownloadSubtitles(kind: "srt" | "vtt") {
    if (transcript.length === 0) return;
    const content = kind === "srt" ? buildPodcastSrt(transcript) : buildPodcastVtt(transcript);
    const blob = new Blob([content], { type: kind === "srt" ? "text/plain;charset=utf-8" : "text/vtt;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const base = (projects.find(p => p.id === projectId)?.name || "Podcast").replace(/[^\w\- ]+/g, "").trim() || "Podcast";
    a.download = `${base}.${kind}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus(`Downloaded ${kind.toUpperCase()} subtitles.`);
  }

  function handleDownloadShowNotesMd() {
    if (!showNotes) return;
    const title = projects.find(p => p.id === projectId)?.name || "Podcast Episode";
    const lines = [
      `# ${title}`,
      ``,
      `## Title Ideas`,
      ...showNotes.titles.map(t => `- ${t}`),
      ``,
      `## Summary`,
      showNotes.summary,
      ``,
      `## Key Takeaways`,
      ...showNotes.takeaways.map(t => `- ${t}`),
      ``,
      `## Chapters`,
      ...showNotes.chapters.map(c => `- ${formatTimecode(c.timeSec, 30)} ${c.title}`),
      ``,
      `## Candidate Clip Moments`,
      ...showNotes.viralClips.map(c => `- **${c.title}** (${formatTimecode(c.start, 30)}–${formatTimecode(c.end, 30)}): ${c.hook}`)
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^\w\- ]+/g, "").trim() || "Podcast"} Show Notes.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus("Downloaded Show Notes Markdown.");
  }

  async function handleExportViralClip(clip: { start: number; end: number; title: string }) {
    if (!projectId || !activeVideoAsset) {
      setStatus("Assign an active camera video to export this highlight clip.");
      return;
    }
    const mid = (clip.start + clip.end) / 2;
    const facePick =
      (selectedFaceId ? detectedFaces.find(f => f.id === selectedFaceId) ?? null : null) ??
      selectActiveSpeakerFace(detectedFaces, mid);
    const shiftedCues = transcript
      .filter(c => c.end > clip.start && c.start < clip.end)
      .map(c => ({
        start: Math.max(0, Number((c.start - clip.start).toFixed(2))),
        end: Math.min(clip.end - clip.start, Number((c.end - clip.start).toFixed(2))),
        text: c.text,
        speaker: c.speaker,
        ...(c.words
          ? {
              words: c.words
                .filter(w => w.end > clip.start && w.start < clip.end)
                .map(w => ({
                  word: w.word,
                  start: Math.max(0, Number((w.start - clip.start).toFixed(2))),
                  end: Math.min(clip.end - clip.start, Number((w.end - clip.start).toFixed(2)))
                }))
            }
          : {})
      }));

    setExportingMp4(true);
    setStatus(`Exporting 9:16 Highlight Clip "${clip.title}" with face focus & voice mastering…`);
    try {
      const res = await fetch("/api/podcast/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          projectName: clip.title,
          segments: [
            {
              assetId: activeVideoAsset.id,
              startSec: Math.max(0, clip.start),
              endSec: Math.max(clip.start + 1, clip.end),
              label: clip.title,
              face: facePick ? { cx: facePick.cx, cy: facePick.cy, w: facePick.w, h: facePick.h } : null
            }
          ],
          aspect: "9:16",
          resolution: "1080p",
          outputFormat: "mp4",
          faceCropMode: facePick ? "auto" : "off",
          voiceChainEnabled: true,
          denoiseEnabled,
          loudnessTarget: -14,
          captionStyle: captionStyle === "off" ? "bold" : captionStyle,
          subtitleCues: shiftedCues,
          musicAssetId: musicAssetId || undefined,
          musicVolume,
          musicDuckEnabled,
          saveToProject: exportSaveToProject
        })
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error || `HTTP ${res.status}`);
      }
      const filename = res.headers.get("X-Drix-Export-Filename") || `${clip.title}.mp4`;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatus(`Exported highlight clip "${filename}"!`);
    } catch (err) {
      setStatus(`Clip export failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setExportingMp4(false);
    }
  }

  async function handleExportAllViralClips() {
    if (!showNotes || showNotes.viralClips.length === 0) return;
    const list = showNotes.viralClips;
    for (let i = 0; i < list.length; i++) {
      setBatchClipStatus(`Exporting clip ${i + 1}/${list.length}: ${list[i].title}…`);
      await handleExportViralClip(list[i]);
    }
    setBatchClipStatus(`Done! Exported ${list.length} vertical 9:16 clips.`);
    window.setTimeout(() => setBatchClipStatus(""), 5000);
  }

  async function handleMatchCameraColors() {
    const assigned = cameras
      .map(cam => ({ cam, asset: projectVideos.find(v => v.id === cam.assetId) }))
      .filter((x): x is { cam: PodcastCameraProfile; asset: PodcastVideoAsset } => Boolean(x.asset?.url));
    if (assigned.length < 2) {
      setStatus("Assign at least 2 camera angles to match their exposure & color.");
      return;
    }
    setMatchingColors(true);
    setStatus("Analyzing brightness, contrast & saturation across cameras…");
    try {
      const refStats = await sampleCameraColorStats(assigned[0].asset.url!);
      const nextMatches: Partial<Record<PodcastSlotNumber, ColorMatchAdjustment>> = {};
      for (let i = 1; i < assigned.length; i++) {
        const tgtStats = await sampleCameraColorStats(assigned[i].asset.url!);
        nextMatches[assigned[i].cam.slot] = computeColorMatchAdjustment(refStats, tgtStats);
      }
      setColorMatches(nextMatches);
      setStatus(`Matched ${Object.keys(nextMatches).length} camera angle(s) to ${assigned[0].cam.label}.`);
    } catch (err) {
      setStatus(`Color match unavailable: ${err instanceof Error ? err.message : "CORS restricted"}`);
    } finally {
      setMatchingColors(false);
    }
  }

  // Cloud Session Sync (gracefully stays local-only if migration hasn't run yet)
  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    fetch(`/api/podcast/session?projectId=${encodeURIComponent(projectId)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (cancelled || !data) return;
        setCloudSyncState(data.available ? "synced" : "local-only");
      })
      .catch(() => {
        if (!cancelled) setCloudSyncState("local-only");
      });
    return () => { cancelled = true; };
  }, [projectId]);

  useEffect(() => {
    if (!projectId || cloudSyncState === "local-only" || hydratedProjectRef.current !== projectId) return;
    const timer = window.setTimeout(() => {
      setCloudSyncState("saving");
      fetch("/api/podcast/session", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          state: { cameras, cuts, detectedFaces, transcript, showNotes, musicAssetId, musicVolume, musicDuckEnabled, colorMatches }
        })
      })
        .then(r => (r.ok ? r.json() : null))
        .then(data => setCloudSyncState(data?.available ? "synced" : "local-only"))
        .catch(() => setCloudSyncState("local-only"));
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [projectId, cloudSyncState, cameras, cuts, detectedFaces, transcript, showNotes, musicAssetId, musicVolume, musicDuckEnabled, colorMatches]);

  function toggleMonitorFullscreen() {
    const el = monitorContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void el.requestFullscreen?.().catch(() => {});
  }

  const assignedCamCount = cameras.filter(c => Boolean(c.assetId)).length;
  const activeColorMatch = colorMatches[activeSlot];

  const mainVideoStyle: React.CSSProperties | undefined =
    faceCropTransform || activeColorMatch
      ? {
          ...(faceCropTransform
            ? {
                transform: `scale(${faceCropTransform.scale})`,
                transformOrigin: `${faceCropTransform.originX}% ${faceCropTransform.originY}%`,
                transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), transform-origin 280ms cubic-bezier(0.22, 1, 0.36, 1)"
              }
            : {}),
          ...(activeColorMatch ? { filter: activeColorMatch.cssFilter } : {})
        }
      : undefined;

  return (
    <div className="mx-auto max-w-[1480px] space-y-2.5 font-sans">
      <input
        ref={uploadInputRef}
        type="file"
        accept="video/*,audio/webm,audio/mp4"
        className="hidden"
        onChange={e => void handleQuickUpload(e.target.files?.[0] ?? null)}
      />

      {/* Unified 2-Row DRIX Podcast Studio Header */}
      <div className="glass-panel overflow-hidden rounded-xl">
        {/* Row 1: Show Selector & Layout Switcher */}
        <div className="flex h-12 flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={projectId}
              onChange={e => setProjectId(e.target.value)}
              aria-label="Show"
              className="h-8 min-w-[156px] rounded-[9px] border border-white/[0.12] bg-black/35 px-2.5 text-[12px] font-medium text-[#f5f5f7] outline-none focus:border-[#ff4d63]/55"
            >
              {projects.length ? projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>) : <option value="">No projects</option>}
            </select>

            <div className="flex items-center gap-0.5 rounded-[11px] bg-black/35 p-0.5 ring-1 ring-white/[0.08]">
              {(
                [
                  { id: "active", label: "Speaker", icon: UserCheck, hint: "F" },
                  { id: "split", label: "2-Up", icon: Columns2, hint: "S" },
                  { id: "pip", label: "PiP", icon: PictureInPicture2, hint: "P" }
                ] as const
              ).map(mode => {
                const Icon = mode.icon;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    title={`${mode.label} (${mode.hint})`}
                    onClick={() => setLayoutMode(mode.id)}
                    className={`inline-flex h-[30px] items-center gap-1.5 rounded-[8px] px-2.5 text-[11.5px] font-medium transition cursor-pointer ${
                      layoutMode === mode.id ? "bg-white/[0.14] text-white" : "text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#a1a1aa]">
            <span className="hidden max-w-[320px] truncate lg:inline">{status}</span>
            {cloudSyncState !== "idle" && (
              <span className={`rounded-full border px-2 py-0.5 text-[10px] ${cloudSyncState === "synced" ? "border-[#30d158]/35 bg-[#30d158]/10 text-[#7ee2a8]" : "border-white/[0.12] bg-white/[0.04] text-[#a1a1aa]"}`}>
                {cloudSyncState === "synced" ? "Cloud Synced" : cloudSyncState === "saving" ? "Syncing…" : "Local Saved"}
              </span>
            )}
          </div>
        </div>

        {/* Row 2: Capture & Production Actions */}
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 px-3.5 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              disabled={uploading || !projectId}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.05] px-3 text-[12px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] disabled:opacity-45 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading…" : "Add Video"}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!guestPair) setGuestPair(createVdoNinjaPair());
                setShowGuestModal(true);
              }}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.05] px-3 text-[12px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Guest
            </button>

            <button
              type="button"
              onClick={() => setShowRecorder(v => !v)}
              className={`inline-flex h-[34px] items-center gap-1.5 rounded-[9px] px-3.5 text-[12px] font-semibold transition cursor-pointer ${
                isRecording
                  ? "bg-[#d11a2a] text-white ring-2 ring-[#ff4d63]/55 animate-pulse"
                  : "bg-[#d11a2a] text-white hover:bg-[#ff3746]"
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              {isRecording ? `REC ${formatTimecode(recordElapsedSec, 30)}` : "Record"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={autoPiloting || !activeVideoAsset}
              title={!activeVideoAsset ? "Assign a camera first" : "Transcribe, detect faces, cut & generate notes"}
              onClick={() => void handleRunAutoPilot()}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.11] bg-white/[0.04] px-3 text-[12px] font-medium text-[#f5f5f7] hover:bg-white/[0.09] disabled:opacity-45 cursor-pointer"
            >
              <Activity className="h-3.5 w-3.5" />
              {autoPiloting ? "Preparing…" : "Prepare Episode"}
            </button>
            <button
              type="button"
              disabled={detectingFaces || !activeVideoAsset}
              title={!activeVideoAsset ? "Assign a camera first" : "Detect & lock speaker faces"}
              onClick={() => void handleRunAiFaceDetection()}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.11] bg-white/[0.04] px-3 text-[12px] font-medium text-[#f5f5f7] hover:bg-white/[0.09] disabled:opacity-45 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {detectingFaces ? "Scanning…" : "Face Focus"}
            </button>
            <button
              type="button"
              disabled={autoSwitching || !projectVideos.length}
              title={!projectVideos.length ? "Assign cameras first" : "Auto-cut by voice activity"}
              onClick={() => void runVoiceActivityAutoSwitch()}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.11] bg-white/[0.04] px-3 text-[12px] font-medium text-[#f5f5f7] hover:bg-white/[0.09] disabled:opacity-45 cursor-pointer"
            >
              <Activity className="h-3.5 w-3.5" />
              {autoSwitching ? "Analyzing…" : "Auto-Switch"}
            </button>
            <button
              type="button"
              disabled={exportingMp4 || !projectVideos.length}
              title={!projectVideos.length ? "Add footage first" : "Export MP4 / Audiogram / Audio"}
              onClick={() => setShowExportBar(v => !v)}
              className={`inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border px-3 text-[12px] font-medium disabled:opacity-45 cursor-pointer ${
                showExportBar
                  ? "border-[#30d158]/50 bg-[#30d158]/15 text-[#7ee2a8]"
                  : "border-white/[0.11] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.09]"
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              {exportingMp4 ? "Rendering MP4…" : "Export MP4"}
            </button>
            <button
              type="button"
              disabled={saving || !projectVideos.length}
              title={!projectVideos.length ? "Add footage first" : "Save cut list & open in Video Editor"}
              onClick={() => void sendToVideoEditor()}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-white/[0.12] bg-white/[0.06] px-3 text-[12px] font-medium text-white hover:bg-white/[0.12] disabled:opacity-45 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving…" : "Send to Editor"}
            </button>
          </div>
        </div>
      </div>

      {/* Crash-Safe IndexedDB Recording Recovery Banner */}
      {recoveredInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-3 py-2 text-[11.5px] text-[#f5f5f7]">
          <span>
            Recovered an unsaved podcast recording from{" "}
            <strong>{new Date(recoveredInfo.startedAt).toLocaleString()}</strong> (
            {(recoveredInfo.blob.size / (1024 * 1024)).toFixed(1)} MB).
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const url = URL.createObjectURL(recoveredInfo.blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = formatPodcastRecordingName(new Date(recoveredInfo.startedAt), "webm");
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              }}
              className="rounded bg-[rgba(255,255,255,0.07)] px-2.5 py-1 font-semibold text-white cursor-pointer"
            >
              Download Recovery
            </button>
            <button
              type="button"
              onClick={() => {
                setRecordedBlob(recoveredInfo.blob);
                setRecordedUrl(URL.createObjectURL(recoveredInfo.blob));
                setShowRecorder(true);
                setRecoveredInfo(null);
              }}
              className="rounded border border-white/[0.13] px-2.5 py-1 font-medium text-[#f5f5f7] cursor-pointer"
            >
              Load in Recorder
            </button>
            <button
              type="button"
              onClick={() => {
                void clearRecoveryRecording().catch(() => {});
                setRecoveredInfo(null);
              }}
              className="rounded px-2 py-1 text-[#ff453a] hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Server-Side Face-Cropped MP4 / Audiogram / Podcast Audio Export Bar */}
      {showExportBar && (
        <section className="flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-3 py-2.5 text-[11.5px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#f5f5f7]">Server-Side Export</span>
            <select
              value={exportFormat}
              onChange={e => setExportFormat(e.target.value as "mp4" | "audiogram" | "mp3" | "wav")}
              aria-label="Export format"
              className="h-7 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 text-white"
            >
              <option value="mp4">MP4 Video</option>
              <option value="audiogram">Audiogram MP4 (Waveform)</option>
              <option value="mp3">MP3 Audio (Spotify/Apple)</option>
              <option value="wav">WAV Audio (24-bit Master)</option>
            </select>
            {(exportFormat === "mp4" || exportFormat === "audiogram") && (
              <>
                <select
                  value={targetAspect}
                  onChange={e => setTargetAspect(e.target.value as "16:9" | "9:16")}
                  aria-label="Export aspect ratio"
                  className="h-7 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 text-white"
                >
                  <option value="16:9">16:9 YouTube</option>
                  <option value="9:16">9:16 Shorts / Reels</option>
                </select>
                <select
                  value={exportResolution}
                  onChange={e => setExportResolution(e.target.value as "720p" | "1080p")}
                  aria-label="Export resolution"
                  className="h-7 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 text-white"
                >
                  <option value="720p">720p (Fast)</option>
                  <option value="1080p">1080p HD</option>
                </select>
                {exportFormat === "mp4" && (
                  <select
                    value={faceCropMode}
                    onChange={e => setFaceCropMode(e.target.value as "off" | "auto" | "closeup")}
                    aria-label="Export face crop mode"
                    className="h-7 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 text-white"
                  >
                    <option value="off">Full Frame</option>
                    <option value="auto">Bake Face Focus</option>
                    <option value="closeup">Bake Strict Close-Up</option>
                  </select>
                )}
                <select
                  value={captionStyle}
                  onChange={e => setCaptionStyle(e.target.value as PodcastCaptionStyle)}
                  aria-label="Burn-in captions"
                  className="h-7 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 text-white"
                >
                  <option value="off">No Burn-In Captions</option>
                  <option value="clean">Captions: Clean</option>
                  <option value="bold">Captions: Bold Karaoke</option>
                  <option value="yellow">Captions: Yellow Punch</option>
                  <option value="red">Captions: Red Pop</option>
                </select>
              </>
            )}
            <label className="inline-flex items-center gap-1.5 text-[#f5f5f7] cursor-pointer">
              <input
                type="checkbox"
                checked={voiceChainEnabled}
                onChange={e => handleToggleVoiceChain(e.target.checked)}
                className="accent-[#a1a1aa]"
              />
              Voice Master ({loudnessTarget} LUFS)
            </label>
            <label className="inline-flex items-center gap-1.5 text-[#f5f5f7] cursor-pointer">
              <input
                type="checkbox"
                checked={denoiseEnabled}
                onChange={e => setDenoiseEnabled(e.target.checked)}
                className="accent-[#a1a1aa]"
              />
              Denoise
            </label>
            {(exportFormat === "mp4" || exportFormat === "audiogram") && (
              <label className="inline-flex items-center gap-1.5 text-[#f5f5f7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={exportSaveToProject}
                  onChange={e => setExportSaveToProject(e.target.checked)}
                  className="accent-[#a1a1aa]"
                />
                Save to Library
              </label>
            )}
          </div>
          <button
            type="button"
            disabled={exportingMp4}
            onClick={() => void handleExportFaceCroppedMp4()}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-[rgba(255,255,255,0.07)] px-3.5 font-semibold text-white hover:bg-[rgba(255,255,255,0.11)] disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingMp4 ? `Rendering…` : `Render ${exportFormat === "audiogram" ? "Audiogram" : exportFormat.toUpperCase()}`}
          </button>
        </section>
      )}

      {/* Live Background Render Progress Bar */}
      {renderProgress && (
        <div className="rounded-md border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-3 py-2 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#f5f5f7]">
            <span>{renderProgress.label}</span>
            <span className="tabular-nums">{renderProgress.percent}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.07)]">
            <div
              className="h-full bg-white/[0.11] transition-all duration-300"
              style={{ width: `${Math.max(3, Math.min(100, renderProgress.percent))}%` }}
            />
          </div>
        </div>
      )}

      {/* Live Readiness Pills moved cleanly into right inspector footer */}

      {/* Collapsible In-Studio Recorder */}
      {showRecorder && (
        <section className="glass-panel rounded-xl p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-white">
              <Video className="h-4 w-4 text-[#ff453a]" />
              In-Studio Podcast Recorder
              <div className="ml-2 flex rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] p-0.5 text-[11px] font-normal">
                <button type="button" disabled={isRecording} onClick={() => setRecordMode("av")} className={`rounded px-2 py-0.5 cursor-pointer ${recordMode === "av" ? "bg-[rgba(255,255,255,0.07)] text-white" : "text-[#a1a1aa]"}`}>Camera + Mic</button>
                <button type="button" disabled={isRecording} onClick={() => setRecordMode("audio")} className={`rounded px-2 py-0.5 cursor-pointer ${recordMode === "audio" ? "bg-[rgba(255,255,255,0.07)] text-white" : "text-[#a1a1aa]"}`}>Audio Only</button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isRecording ? (
                <button type="button" onClick={() => void startStudioRecording()} className="inline-flex h-7 items-center gap-1.5 rounded bg-[#d11a2a] px-3 text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer">
                  <span className="h-2 w-2 rounded-full bg-white" /> Start Recording
                </button>
              ) : (
                <button type="button" onClick={stopStudioRecording} className="inline-flex h-7 items-center gap-1.5 rounded border border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] px-3 text-[11.5px] font-semibold text-white cursor-pointer">
                  <Square className="h-3 w-3 fill-current" /> Stop ({formatTimecode(recordElapsedSec, 30)})
                </button>
              )}
              {recordedUrl && (
                <>
                  <button type="button" onClick={downloadRecordedFile} className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2.5 text-[11.5px] text-white cursor-pointer">
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                  <button type="button" disabled={savingRecording || !projectId} onClick={() => void saveRecordingToProject()} className="inline-flex h-7 items-center gap-1 rounded bg-[rgba(255,255,255,0.07)] px-2.5 text-[11.5px] font-semibold text-white cursor-pointer">
                    <Save className="h-3.5 w-3.5" /> {savingRecording ? "Saving…" : "Save to Camera Slot"}
                  </button>
                </>
              )}
            </div>
          </div>
          {recordMode === "av" && isRecording && (
            <div className="aspect-video max-h-44 overflow-hidden rounded border border-white/[0.09] bg-black">
              <video ref={recorderPreviewRef} muted playsInline className="h-full w-full object-cover" />
            </div>
          )}
        </section>
      )}

      {/* 3-Column DRIX Podcast Studio Workspace */}
      <div className="grid min-h-[560px] gap-2.5 xl:grid-cols-[236px_minmax(0,1fr)_268px]">
        {/* Left Rail: Compact CAM A–D Cards */}
        <aside className="glass-panel flex flex-col gap-1.5 overflow-y-auto rounded-xl p-2.5">
          {cameras.map(cam => {
            const isLive = activeSlot === cam.slot;
            const isSecondary = layoutMode !== "active" && secondarySlot === cam.slot && Boolean(cam.assetId);
            return (
              <div
                key={cam.slot}
                style={isLive ? { borderColor: "#ff3b50" } : undefined}
                className={`flex flex-col gap-1.5 rounded-[12px] border p-2 transition-colors ${
                  isLive
                    ? "bg-[#1f1316]/90"
                    : isSecondary
                      ? "border-white/[0.18] bg-white/[0.04]"
                      : "border-white/[0.09] bg-black/25"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cam.color }} />
                  <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-white">{cam.label}</span>
                  <button
                    type="button"
                    onClick={() => switchCamera(cam.slot)}
                    disabled={!cam.assetId}
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium transition cursor-pointer disabled:opacity-40 ${
                      isLive ? "text-white" : "text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    {isLive ? "LIVE" : `Cut ${cam.slot}`}
                  </button>
                </div>
                <select
                  value={cam.assetId}
                  onChange={e => setCameras(prev => prev.map(c => (c.slot === cam.slot ? { ...c, assetId: e.target.value } : c)))}
                  aria-label={`${cam.label} source`}
                  className="h-7 w-full rounded-[8px] border border-white/[0.11] bg-black/40 px-2 text-[11px] text-[#f5f5f7] outline-none focus:border-[#ff4d63]/55"
                >
                  <option value="">Unassigned</option>
                  {projectVideos.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    value={cam.speakerName}
                    onChange={e => setCameras(prev => prev.map(c => (c.slot === cam.slot ? { ...c, speakerName: e.target.value } : c)))}
                    aria-label={`${cam.label} speaker name`}
                    placeholder="Name"
                    className="h-7 w-full min-w-0 rounded-[8px] border border-white/[0.11] bg-black/40 px-2 text-[11px] text-white outline-none focus:border-[#ff4d63]/55"
                  />
                  <input
                    value={cam.speakerRole}
                    onChange={e => setCameras(prev => prev.map(c => (c.slot === cam.slot ? { ...c, speakerRole: e.target.value } : c)))}
                    aria-label={`${cam.label} role`}
                    placeholder="Role"
                    className="h-7 w-full min-w-0 rounded-[8px] border border-white/[0.11] bg-black/40 px-2 text-[10.5px] text-[#a1a1aa] outline-none focus:border-[#ff4d63]/55"
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-[#a1a1aa]">
                  <span>Sync (ms)</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCameras(prev => prev.map(c => (c.slot === cam.slot ? { ...c, syncOffsetMs: c.syncOffsetMs - 50 } : c)))}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[7px] border border-white/[0.11] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                      aria-label={`Decrease ${cam.label} sync`}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      step={25}
                      value={cam.syncOffsetMs}
                      onChange={e => setCameras(prev => prev.map(c => (c.slot === cam.slot ? { ...c, syncOffsetMs: Number(e.target.value) || 0 } : c)))}
                      className="h-6 w-11 rounded-[7px] border border-white/[0.09] bg-black/35 px-1 text-center font-mono text-[10.5px] text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setCameras(prev => prev.map(c => (c.slot === cam.slot ? { ...c, syncOffsetMs: c.syncOffsetMs + 50 } : c)))}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[7px] border border-white/[0.11] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                      aria-label={`Increase ${cam.label} sync`}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </aside>

        {/* Center Stage: Program Monitor + Transport + Timeline + Auto-Switch Bar */}
        <div className="flex min-w-0 flex-col gap-2.5">
          {/* Program Monitor + Transport + Visual Timeline */}
          <section className="glass-panel flex flex-1 flex-col gap-2.5 rounded-xl p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#a1a1aa]">
              <span className="flex flex-wrap items-center gap-2 font-medium text-white">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: activeCamera.color }} />
                Program · {activeCamera.label}
                {faceCropMode !== "off" && activeSpeakerFace && (
                  <span className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[10px] text-[#f5f5f7]">
                    Face-Only: {activeSpeakerFace.label}
                  </span>
                )}
                {voiceChainEnabled && (
                  <span className="rounded border border-white/[0.13] bg-[rgba(24,24,30,0.58)] px-1.5 py-0.5 text-[10px] text-[#f5f5f7]">
                    Voice Chain ON
                  </span>
                )}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTargetAspect(v => (v === "16:9" ? "9:16" : "16:9"))}
                  className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-0.5 text-[10.5px] font-medium text-[#f5f5f7] hover:text-white cursor-pointer"
                >
                  {targetAspect}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLowerThird(v => !v)}
                  className={`rounded border px-2 py-0.5 text-[10.5px] cursor-pointer ${showLowerThird ? "border-[#ff3746]/50 bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.13] text-[#a1a1aa]"}`}
                >
                  Lower third
                </button>
                {showLowerThird && (
                  <select
                    value={lowerThirdStyle}
                    onChange={e => setLowerThirdStyle(e.target.value as LowerThirdStyle)}
                    aria-label="Lower third style"
                    className="h-5 rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-1.5 text-[10px] text-[#f5f5f7]"
                  >
                    <option value="bar">Bar</option>
                    <option value="pill">Pill</option>
                    <option value="minimal">Minimal</option>
                  </select>
                )}
                <button
                  type="button"
                  onClick={toggleMonitorFullscreen}
                  title="Fullscreen monitor"
                  aria-label="Fullscreen monitor"
                  className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-1 text-[#f5f5f7] hover:text-white cursor-pointer"
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="flex justify-center bg-[rgba(8,8,12,0.68)] rounded border border-white/[0.09] overflow-hidden">
              <div
                ref={monitorContainerRef}
                onClick={handleMonitorClick}
                className={`relative overflow-hidden bg-black ${
                  targetAspect === "9:16" ? "aspect-[9/16] h-[440px]" : "aspect-video w-full"
                } ${pinFaceMode ? "cursor-crosshair ring-2 ring-white/60" : ""}`}
              >
                {activeVideoAsset?.url ? (
                  layoutMode === "split" && secondaryVideoAsset?.url ? (
                    <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-[rgba(8,8,12,0.68)]">
                      <video
                        ref={mainVideoRef}
                        src={activeVideoAsset.url}
                        onLoadedMetadata={handleMainLoadedMetadata}
                        onTimeUpdate={handleMainTimeUpdate}
                        onPlay={() => { setPlaying(true); syncSecondaryVideo(true); }}
                        onPause={() => { setPlaying(false); secondaryVideoRef.current?.pause(); }}
                        playsInline
                        style={mainVideoStyle}
                        className="h-full w-full object-cover"
                      />
                      <video
                        ref={secondaryVideoRef}
                        src={secondaryVideoAsset.url}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <>
                      <video
                        ref={mainVideoRef}
                        src={activeVideoAsset.url}
                        onLoadedMetadata={handleMainLoadedMetadata}
                        onTimeUpdate={handleMainTimeUpdate}
                        onPlay={() => { setPlaying(true); syncSecondaryVideo(true); }}
                        onPause={() => { setPlaying(false); secondaryVideoRef.current?.pause(); }}
                        playsInline
                        style={mainVideoStyle}
                        className={`h-full w-full ${targetAspect === "9:16" || faceCropTransform ? "object-cover" : "object-contain"}`}
                      />
                      {layoutMode === "pip" && secondaryVideoAsset?.url && (
                        <div className="absolute bottom-3.5 right-3.5 aspect-video w-[28%] overflow-hidden rounded border border-white/50 bg-black shadow-2xl">
                          <video ref={secondaryVideoRef} src={secondaryVideoAsset.url} muted playsInline className="h-full w-full object-cover" />
                        </div>
                      )}
                    </>
                  )
                ) : (
                  <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-2.5 px-4 text-center text-[#a1a1aa]">
                    <Mic2 className="h-8 w-8 text-[#71717a]" />
                    <p className="text-[14px] font-semibold text-[#f5f5f7]">No camera footage assigned</p>
                    <div className="flex flex-wrap items-center justify-center gap-2 text-[12px]">
                      <button type="button" onClick={() => uploadInputRef.current?.click()} className="inline-flex h-[34px] items-center rounded-[9px] border border-white/[0.12] bg-white/[0.06] px-3 font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer">Upload video</button>
                      <button type="button" onClick={() => setShowRecorder(true)} className="inline-flex h-[34px] items-center rounded-[9px] bg-[#d11a2a] px-3.5 font-semibold text-white hover:bg-[#ff3746] cursor-pointer">Record here</button>
                      <Link href="/media" className="inline-flex h-[34px] items-center rounded-[9px] border border-white/[0.12] bg-white/[0.06] px-3 font-medium text-[#f5f5f7] hover:bg-white/[0.12]">Media Library</Link>
                    </div>
                  </div>
                )}

                {pinFaceMode && (
                  <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
                    <span className="rounded-full bg-[rgba(18,18,24,0.58)] border border-white/[0.16] px-3 py-1 text-[11px] font-semibold text-[#f5f5f7]">
                      Click directly on the speaking person&apos;s face to lock framing
                    </span>
                  </div>
                )}

                {showLowerThird && activeVideoAsset && !pinFaceMode && (
                  lowerThirdStyle === "bar" ? (
                    <div className="pointer-events-none absolute bottom-4 left-4 flex items-stretch overflow-hidden rounded border border-white/10 bg-[rgba(18,18,24,0.58)] backdrop-blur-sm">
                      <div className="w-1" style={{ backgroundColor: activeCamera.color }} />
                      <div className="px-3 py-1.5">
                        <div className="text-[13px] font-semibold text-white">
                          {faceCropMode !== "off" && activeSpeakerFace ? activeSpeakerFace.label : activeCamera.speakerName}
                        </div>
                        <div className="text-[11px] text-[#a1a1aa]">{activeCamera.speakerRole}</div>
                      </div>
                    </div>
                  ) : lowerThirdStyle === "pill" ? (
                    <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-[rgba(8,8,12,0.68)] px-3.5 py-1.5 shadow-lg">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activeCamera.color }} />
                      <span className="text-[12.5px] font-semibold text-white">
                        {faceCropMode !== "off" && activeSpeakerFace ? activeSpeakerFace.label : activeCamera.speakerName}
                      </span>
                      <span className="text-[11px] text-[#a1a1aa]">· {activeCamera.speakerRole}</span>
                    </div>
                  ) : (
                    <div className="pointer-events-none absolute bottom-4 left-4 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                      <div className="text-[14px] font-bold text-white">
                        {faceCropMode !== "off" && activeSpeakerFace ? activeSpeakerFace.label : activeCamera.speakerName}
                      </div>
                      <div className="text-[11px] font-medium" style={{ color: activeCamera.color }}>
                        {activeCamera.speakerRole}
                      </div>
                    </div>
                  )
                )}
                {activeCaptionCue && !pinFaceMode && (
                  <div className="pointer-events-none absolute inset-x-4 bottom-14 flex justify-center">
                    <span
                      className={`max-w-[92%] rounded px-3 py-1 text-center leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                        captionStyle === "yellow" || captionStyle === "red"
                          ? "bg-black/65 text-[15px] font-extrabold text-white uppercase tracking-wide"
                          : captionStyle === "bold"
                            ? "bg-black/75 text-[15px] font-extrabold text-white"
                            : "bg-black/70 text-[13.5px] font-medium text-white"
                      }`}
                    >
                      {activeCaptionCue.words && activeCaptionCue.words.length > 0
                        ? activeCaptionCue.words.map((w, idx) => {
                            const active = playhead >= w.start && playhead <= w.end + 0.08;
                            const activeCls =
                              captionStyle === "yellow"
                                ? "text-[#ffd60a] scale-105"
                                : captionStyle === "red"
                                  ? "text-[#ff453a] scale-105"
                                  : captionStyle === "bold"
                                    ? "text-white scale-105"
                                    : "underline decoration-white/70";
                            return (
                              <span
                                key={`${w.word}-${idx}`}
                                className={`inline-block mx-[2px] transition-all duration-75 ${active ? activeCls : "opacity-90"}`}
                              >
                                {w.word}
                              </span>
                            );
                          })
                        : activeCaptionCue.text}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Real Canvas Waveform + Speaker Lanes Timeline */}
            <div className="mt-2.5 space-y-1.5">
              <PodcastTimeline
                cameras={cameras}
                cuts={cuts}
                skipRanges={skipRanges}
                skipFillersEnabled={skipFillersEnabled}
                waveformPeaks={waveformPeaks}
                loadingWaveform={loadingWaveform}
                playhead={playhead}
                totalDuration={totalEpisodeDuration}
                canUndo={cutUndoStack.length > 0}
                canRedo={cutRedoStack.length > 0}
                onUndo={handleUndoCuts}
                onRedo={handleRedoCuts}
                onSplitAtPlayhead={handleSplitAtPlayhead}
                onSeek={seekTo}
                onSelectCut={(slot, sec) => switchCamera(slot, { recordCut: false, seekTime: sec })}
              />

              {/* Transport Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" disabled={!activeVideoAsset} onClick={() => seekTo(playhead - 5)} title="Back 5s (← / J)" className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:text-white disabled:opacity-35 cursor-pointer">
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" disabled={!activeVideoAsset} onClick={togglePlay} className="inline-flex h-7 items-center gap-1.5 rounded bg-[#d11a2a] px-3 text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-35 cursor-pointer">
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                    {playing ? "Pause" : "Play"}
                  </button>
                  <button type="button" disabled={!activeVideoAsset} onClick={() => seekTo(playhead + 5)} title="Forward 5s (→ / L)" className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:text-white disabled:opacity-35 cursor-pointer">
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <span className="ml-1 tabular-nums text-[12px] font-medium text-white">
                    {formatTimecode(playhead, 30)}
                    <span className="text-[#71717a]"> / {formatTimecode(totalEpisodeDuration, 30)}</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select value={playbackRate} onChange={e => setPlaybackRate(Number(e.target.value))} aria-label="Playback speed" className="h-7 rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-1.5 text-[11px] text-[#f5f5f7]">
                    <option value={0.75}>0.75×</option>
                    <option value={1}>1×</option>
                    <option value={1.25}>1.25×</option>
                    <option value={1.5}>1.5×</option>
                    <option value={2}>2×</option>
                  </select>
                  <button type="button" onClick={() => setMuted(v => !v)} aria-label={muted ? "Unmute" : "Mute"} className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] hover:text-white cursor-pointer">
                    {muted || volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                  <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={e => { const v = Number(e.target.value); setVolume(v); if (v > 0 && muted) setMuted(false); }} aria-label="Volume" className="h-1.5 w-16 accent-[#d11a2a] cursor-pointer" />
                </div>
              </div>
              <p className="truncate text-[11px] text-[#a1a1aa]">{status}</p>
            </div>

            {/* Compact Auto-Switch Tuning & Intro/Outro Row */}
            <div className="grid gap-2 border-t border-white/[0.08] pt-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.75fr_0.8fr_auto]">
              <label className="flex flex-col gap-1 text-[10.5px] text-[#a1a1aa]">
                <span>Intro clip</span>
                <select value={introAssetId} onChange={e => setIntroAssetId(e.target.value)} className="h-[34px] w-full rounded-[9px] border border-white/[0.11] bg-black/35 px-2 text-[11.5px] text-white outline-none focus:border-[#ff4d63]/55">
                  <option value="">None</option>
                  {projectVideos.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[10.5px] text-[#a1a1aa]">
                <span>Outro clip</span>
                <select value={outroAssetId} onChange={e => setOutroAssetId(e.target.value)} className="h-[34px] w-full rounded-[9px] border border-white/[0.11] bg-black/35 px-2 text-[11.5px] text-white outline-none focus:border-[#ff4d63]/55">
                  <option value="">None</option>
                  {projectVideos.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[10.5px] text-[#a1a1aa]">
                <span>Min shot</span>
                <select value={minShotSec} onChange={e => setMinShotSec(Number(e.target.value))} className="h-[34px] w-full rounded-[9px] border border-white/[0.11] bg-black/35 px-2 text-[11.5px] text-white outline-none focus:border-[#ff4d63]/55">
                  <option value={1.5}>1.5s</option>
                  <option value={2}>2s</option>
                  <option value={3}>3s</option>
                  <option value={5}>5s</option>
                  <option value={8}>8s</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[10.5px] text-[#a1a1aa]">
                <span>Silence gate</span>
                <select value={silenceThreshold} onChange={e => setSilenceThreshold(Number(e.target.value))} aria-label="Noise gate threshold" className="h-[34px] w-full rounded-[9px] border border-white/[0.11] bg-black/35 px-2 text-[11.5px] text-white outline-none focus:border-[#ff4d63]/55">
                  <option value={0.015}>Sensitive</option>
                  <option value={0.03}>Normal</option>
                  <option value={0.06}>Strict</option>
                </select>
              </label>
              <label className="flex h-[34px] items-center gap-2 self-end whitespace-nowrap px-1 text-[11.5px] text-[#f5f5f7] cursor-pointer">
                <input type="checkbox" checked={crosstalkToWide} onChange={e => setCrosstalkToWide(e.target.checked)} className="accent-[#d11a2a]" />
                <span>Wide on crosstalk</span>
              </label>
            </div>
          </section>
        </div>

        {/* Right: 5-Tab AI Engineering Dock */}
        <PodcastAiDock
          activeTab={dockTab}
          onTabChange={setDockTab}
          projectId={projectId}
          cameras={cameras}
          activeCamera={activeCamera}
          cuts={cuts}
          onSwitchAndSeek={(slot, sec) => switchCamera(slot, { recordCut: false, seekTime: sec })}
          onLogCut={() => switchCamera(activeSlot)}
          onChangeCutSlot={(cutId, nextSlot) => {
            const nextCam = cameras.find(c => c.slot === nextSlot);
            if (!nextCam || !nextCam.assetId) return;
            setCuts(prev =>
              prev.map(item =>
                item.id === cutId ? { ...item, slot: nextSlot, assetId: nextCam.assetId, label: nextCam.label, auto: false, reason: "manual" } : item
              )
            );
          }}
          onDeleteCut={cutId => setCuts(prev => prev.filter(c => c.id !== cutId))}
          onClearCuts={() => { setCuts([]); setStatus("Cleared cut list."); }}
          onCopyChapters={() => void handleCopyChapters()}
          copiedChapters={copiedChapters}
          onDownloadCutSheet={handleDownloadCutSheet}
          faceCropMode={faceCropMode}
          onFaceCropModeChange={setFaceCropMode}
          targetAspect={targetAspect}
          onTargetAspectChange={setTargetAspect}
          detectedFaces={detectedFaces}
          selectedFaceId={activeSpeakerFace?.id ?? null}
          onSelectFace={face => {
            setSelectedFaceId(face.id);
            if (faceCropMode === "off") setFaceCropMode("auto");
            if (typeof face.timeSec === "number") seekTo(face.timeSec);
            setStatus(`Locked face focus on "${face.label}".`);
          }}
          onRemoveFace={faceId => {
            setDetectedFaces(prev => prev.filter(f => f.id !== faceId));
            if (selectedFaceId === faceId) setSelectedFaceId(null);
          }}
          onClearFaces={() => { setDetectedFaces([]); setSelectedFaceId(null); setFaceCropMode("off"); }}
          detectingFaces={detectingFaces}
          onRunAiFaceDetection={() => void handleRunAiFaceDetection()}
          onAutoSplitWideShot={handleAutoSplitWideShot}
          pinFaceMode={pinFaceMode}
          onTogglePinFaceMode={() => setPinFaceMode(v => !v)}
          faceProviderLabel={faceProviderLabel}
          transcript={transcript}
          transcribing={transcribing}
          onRunTranscribe={() => void handleRunTranscribe()}
          onDeleteTranscriptCue={handleDeleteTranscriptCue}
          skipRanges={skipRanges}
          skipFillersEnabled={skipFillersEnabled}
          onToggleSkipFillers={setSkipFillersEnabled}
          pauseThresholdSec={pauseThresholdSec}
          onPauseThresholdChange={setPauseThresholdSec}
          captionStyle={captionStyle}
          onCaptionStyleChange={setCaptionStyle}
          onDownloadSrt={() => handleDownloadSubtitles("srt")}
          onDownloadVtt={() => handleDownloadSubtitles("vtt")}
          onSeek={seekTo}
          showNotes={showNotes}
          generatingNotes={generatingNotes}
          onGenerateShowNotes={() => void handleGenerateShowNotes()}
          onDownloadShowNotesMd={handleDownloadShowNotesMd}
          onDownloadRssXml={handleDownloadRssXml}
          onExportViralClip={clip => void handleExportViralClip(clip)}
          onExportAllViralClips={() => void handleExportAllViralClips()}
          batchClipStatus={batchClipStatus}
          exportingMp4={exportingMp4}
          matchingColors={matchingColors}
          onMatchCameraColors={() => void handleMatchCameraColors()}
          colorMatchCount={Object.keys(colorMatches).length}
          musicAssets={musicAssets.filter(a => a.project_id === projectId).map(a => ({ id: a.id, name: a.name }))}
          musicAssetId={musicAssetId}
          onMusicAssetChange={setMusicAssetId}
          musicVolume={musicVolume}
          onMusicVolumeChange={setMusicVolume}
          musicDuckEnabled={musicDuckEnabled}
          onToggleMusicDuck={setMusicDuckEnabled}
          syncingCameras={syncingCameras}
          onAutoSyncCameras={() => void handleAutoSyncCameras()}
          voiceChainEnabled={voiceChainEnabled}
          onToggleVoiceChain={handleToggleVoiceChain}
          denoiseEnabled={denoiseEnabled}
          onToggleDenoise={setDenoiseEnabled}
          loudnessTarget={loudnessTarget}
          onLoudnessTargetChange={lufs => {
            setLoudnessTarget(lufs);
            if (voiceNodesRef.current) {
              voiceNodesRef.current.makeup.gain.value = lufs === -14 ? 1.45 : lufs === -16 ? 1.25 : 1.05;
            }
          }}
          analyzingAudio={analyzingAudio}
          onAnalyzeAudio={() => void handleAnalyzeAudio()}
          audioFingerprint={audioFingerprint}
          audioRecommendations={audioRecommendations}
          readinessSection={
            <div className="space-y-2">
              <div className="text-[12.5px] font-semibold text-white">Readiness</div>
              <div className="flex flex-wrap gap-1.5 text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setDockTab("cuts")}
                  className={`rounded-full border px-2.5 py-1 transition cursor-pointer ${assignedCamCount > 0 ? "border-[#30d158]/40 bg-[#30d158]/10 text-[#7ee2a8]" : "border-white/[0.12] bg-white/[0.03] text-[#d4d4d8]"}`}
                >
                  {assignedCamCount}/4 Cameras
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab("faces")}
                  className={`rounded-full border px-2.5 py-1 transition cursor-pointer ${detectedFaces.length > 0 && faceCropMode !== "off" ? "border-[#30d158]/40 bg-[#30d158]/10 text-[#7ee2a8]" : "border-white/[0.12] bg-white/[0.03] text-[#d4d4d8]"}`}
                >
                  {detectedFaces.length > 0 ? `Faces (${detectedFaces.length})` : "No Face Locks"}
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab("transcript")}
                  className={`rounded-full border px-2.5 py-1 transition cursor-pointer ${transcript.length > 0 ? "border-[#30d158]/40 bg-[#30d158]/10 text-[#7ee2a8]" : "border-white/[0.12] bg-white/[0.03] text-[#d4d4d8]"}`}
                >
                  {transcript.length > 0 ? `Transcript · ${skipRanges.length} skips` : "Not Transcribed"}
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab("audio")}
                  className={`rounded-full border px-2.5 py-1 transition cursor-pointer ${audioFingerprint ? "border-[#30d158]/40 bg-[#30d158]/10 text-[#7ee2a8]" : "border-white/[0.12] bg-white/[0.03] text-[#d4d4d8]"}`}
                >
                  {audioFingerprint ? `Audio ${audioFingerprint.peakDbfs.toFixed(1)} dBFS` : "Audio Unchecked"}
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab("notes")}
                  className={`rounded-full border px-2.5 py-1 transition cursor-pointer ${showNotes ? "border-[#30d158]/40 bg-[#30d158]/10 text-[#7ee2a8]" : "border-white/[0.12] bg-white/[0.03] text-[#d4d4d8]"}`}
                >
                  {showNotes ? `${showNotes.viralClips.length} Clips Ready` : "Show Notes Needed"}
                </button>
              </div>
            </div>
          }
        />
      </div>

      {/* Remote Guest / Co-Host Invite Modal (Riverside-style via VDO.Ninja) */}
      {showGuestModal && guestPair && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
          onClick={() => setShowGuestModal(false)}
        >
          <div
            className="w-full max-w-lg space-y-3 rounded-xl border border-white/[0.13] bg-[rgba(8,8,12,0.68)] p-4 text-white shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-2.5">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold">
                <UserPlus className="h-4 w-4 text-[#a1a1aa]" />
                Invite Remote Podcast Guest
              </div>
              <button
                type="button"
                onClick={() => setShowGuestModal(false)}
                className="rounded p-1 text-[#a1a1aa] hover:bg-[rgba(255,255,255,0.07)] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[11.5px] text-[#a1a1aa]">
              Send this link to your guest or co-host. Their camera &amp; mic will appear below in crisp 16:9 landscape ready for your podcast.
            </p>
            <div className="flex items-center gap-1.5">
              <input
                readOnly
                value={guestPair.pushUrl}
                aria-label="Guest invite link"
                className="h-8 flex-1 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-[#f5f5f7]"
              />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(guestPair.pushUrl);
                  setCopiedGuestUrl(true);
                  window.setTimeout(() => setCopiedGuestUrl(false), 1800);
                }}
                className="inline-flex h-8 items-center gap-1 rounded bg-[rgba(255,255,255,0.07)] px-3 text-[11.5px] font-semibold text-white hover:bg-[rgba(255,255,255,0.11)] cursor-pointer"
              >
                {copiedGuestUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedGuestUrl ? "Copied!" : "Copy Link"}
              </button>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded border border-white/[0.09] bg-black">
              <iframe
                src={guestPair.viewUrl}
                title="Remote Podcast Guest Preview"
                allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0 bg-black"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setGuestPair(createVdoNinjaPair())}
                className="h-7 rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2.5 text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
              >
                Generate New Room Link
              </button>
            </div>
          </div>
        </div>
      )}

      <PodcastProWorkbench
        projectId={projectId}
        sourceAssetId={activeVideoAsset?.id ?? ""}
        projectName={projects.find(p => p.id === projectId)?.name ?? "Podcast Episode"}
        durationSec={duration}
        transcript={transcript.map(c => ({
          id: c.id,
          start: c.start,
          end: c.end,
          speaker: c.speaker ?? "",
          text: c.text,
          ...(c.words ? { words: c.words } : {}),
        }))}
        onReplaceTranscript={next => setTranscript(next)}
      />
    </div>
  );
}
