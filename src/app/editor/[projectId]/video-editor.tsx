"use client";

import Link from "next/link";
import {planProxyBatch,intersectsRange,removeAngleInterval} from "@/lib/editor-edit-operations";
import {encodeRecovery,decodeRecovery,recoveryKey,recoveryPreference,type EditorRecoveryDraft} from "@/lib/editor-recovery";
import {normalizedCurveRate,timelineTimeAtSource,activeVideoLayers,frameTime,clipAtTime, nearbyDeck, sourceTimeAt, timelinePanelHeight, transportLoopBounds} from "@/lib/editor-transport";
import {editorDeliveryIssues,EMPTY_EDITOR_DOCUMENT} from "@/lib/editor-delivery-safety";
import {audioEnvelope,estimateAngleOffset,suggestGradeMatch,type PilotAction} from "@/lib/editor-production";
import {EditorProductionDesk} from "@/components/editor-production-desk";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  AudioLines,
  AudioWaveform,
  Bookmark,
  Camera,
  Captions,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Crosshair,
  Diamond,
  Download,
  Droplets,
  Film,
  Grid2x2,
  Grid3x3,
  Image as ImageIcon,
  Keyboard,
  Layers,
  List,
  Maximize2,
  Mic,
  Move,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Redo2,
  Repeat,
  RotateCcw,
  Save,
  Scissors,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
  Trash2,
  Type,
  Undo2,
  UploadCloud,
  Video,
  Volume2,
  VolumeX
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DrixWordmark } from "@/components/studio-shell";
import { ColorWheel } from "@/components/color-wheel";
import { CanvasStageOverlay, type SelectedCanvasItem } from "@/components/canvas-stage-overlay";
import {
  DrixAutoSuitePanel,
  DrixClipControls,
  DrixEffectsFiltersBin,
  DrixStickersSfxBin,
  DrixTransitionsBin,
  DrixAudioMixerPanel
} from "@/components/drix-editor-panels";
import {
  AutoCaptionsStudioModal,
  CoverThumbnailModal,
  StabilizeTrackModal,
  StudioAudioGeneratorModal,
  type AutoCaptionOptions
} from "@/components/drix-editor-modals";
import {
  DrixCaptionStageOverlay,
  DrixCaptionTemplateGallery
} from "@/components/drix-caption-renderer";
import {
  AdjustmentLayersPanel,
  LiveProVfxCanvas,
  LumetriProColorPanel,
  ProVfxStudioPanel
} from "@/components/drix-pro-vfx-panels";
import {
  DEFAULT_PRO_VFX,
  drawVectorscopeToCanvas,
  hasActiveProVfx,
  mergeProVfxWithAdjustments,
  parseCubeLutText,
  type AdjustmentLayer,
  type ClipProVfx,
  type RoomReverbPreset
} from "@/lib/drix-pro-vfx";
import {
  CopyPasteAttributesModal,
  KeyboardShortcutsModal,
  ProAudioEqPanel,
  ProColorWheelsPanel,
  ProNleToolboxPanel,
  ProjectDiagnosticsModal,
  VoiceoverRecorderModal,
  type AttributeCopyFlags
} from "@/components/drix-pro-modals";
import {
  DrixProTimeline,
  type ProTimelineAssetOption,
  type ProTimelineTool
} from "@/components/drix-pro-timeline";
import {
  alignClipsToBeats,
  alignScriptToSpeechSegments,
  autoCapitalizeCaptions,
  buildColorWheelFilterCss,
  buildKenBurnsKeyframes,
  closeTimelineGaps,
  computeAutoWhiteBalanceFromRgb,
  computeColorMatchGrade,
  computeProjectDiagnostics,
  computeTrackAppendTime,
  createLiveVideoAudioRig,
  equalizeClipDurations,
  extractWorkRange,
  findReplaceCaptions,
  getClipSequenceLength,
  getPipFrameClipPath,
  LETTERBOX_PRESETS,
  mergeShortCaptionCues,
  moveSelectedClipsGroup,
  packTrackSequentially,
  rateStretchClip,
  reorderClipByDirection,
  replaceClipMedia,
  reverseClipOrder,
  rippleTrimClipEdge,
  rollAdjacentEditPoint,
  shiftCaptionsTiming,
  slipClipSource,
  splitAllClipsAtTimestamp,
  splitClipAtTimestamp,
  swapTimelineClips,
  type KenBurnsPresetId,
  type LiveVideoAudioRig
} from "@/lib/drix-pro-nle";
import { DrixFontPicker } from "@/components/drix-font-picker";
import { LiveGraphicCanvas } from "@/components/live-graphic-canvas";
import { VideoBgRemovalCanvas } from "@/components/video-bg-removal-canvas";
import { VideoTextureOverlay } from "@/components/video-texture-overlay";
import {
  DRIX_TEXT_EFFECTS,
  SURFACE_TEXTURES,
  type DrixTextEffect,
  type SurfaceTextureKind
} from "@/lib/drix-fonts-textures";
import {
  LIVE_GRAPHIC_CATALOG,
  STUDIO_TEMPLATE_PHOTOS,
  type LiveGraphicCategory,
  type LiveGraphicTemplate
} from "@/lib/live-graphic-template";
import { BUILTIN_SFX_PRESETS, synthesizeSfxWav, type BuiltinSfxKind } from "@/lib/sfx-generator";
import {
  buildVideoFilterCss,
  COLOR_PRESETS,
  DEFAULT_CANVAS_BACKDROP,
  DEFAULT_CHROMA_KEY,
  DEFAULT_CLIP_ANIMATION,
  DEFAULT_CLIP_AUDIO,
  DEFAULT_CLIP_CROP,
  DEFAULT_CLIP_EFFECTS,
  DEFAULT_CLIP_MASK,
  DEFAULT_COLOR_GRADE,
  DEFAULT_KEYFRAMES,
  DEFAULT_TRANSFORM,
  type AspectRatio,
  type AudioTrackClip,
  type CanvasBackdrop,
  type CanvasShape,
  type CaptionCue,
  type CaptionStylePreset,
  type ClipAnimation,
  type ClipAudioSettings,
  type ClipCameraTrack,
  type ClipChromaKey,
  type ClipColorGrade,
  type ClipColorWheels,
  type ClipCrop,
  type ClipEffects,
  type ClipKeyframes,
  type ClipLabelColor,
  type ClipMask,
  type ClipStabilization,
  type ClipTransform,
  type KeyframeEasing,
  type KeyframePoint,
  type LetterboxKind,
  type MosaicBlurBox,
  type OverlayLayer,
  type PipFrameKind,
  type ProjectCoverMeta,
  type ProjectSpecs,
  type SavedTimelineItem,
  type SequenceMeta,
  type SpeedCurvePreset,
  type StabilizationStrength,
  type StickerLayer,
  type TextLayer,
  type TimelineMarker,
  type TimelineVersionSnapshot,
  type TransitionKind,
  type VideoTemplateOverlay,
  type VoiceEffectPreset
} from "@/lib/types";
import {
  DRIX_CAPTION_MOTIONS,
  DRIX_CAPTION_STYLES,
  DRIX_TRANSITIONS,
  DRIX_VOICE_EFFECTS,
  analyzeAutoColorFromPixels,
  analyzeAutoReframeFromPixels,
  analyzeCameraTracking,
  analyzeVideoStabilization,
  cleanCaptionFillerWords,
  computeMonitorStageSize,
  computeSpeechWavSampleRate,
  detectAudioBeatsFromSamples,
  encodeMonoPcm16Wav,
  evaluateCameraTrackAtTime,
  evaluateClipAnimationState,
  evaluateDualTransitionLayers,
  evaluateEffectMotion,
  evaluateKeyframeTrack,
  evaluateStabilizationOffset,
  generateDrixSfxWav,
  getCropClipPathCss,
  getMaskClipPathCss,
  splitCaptionsIntoViralChunks,
  type DrixSfxId,
  type DrixStickerDef,
  type SampledVideoFrame
} from "@/lib/drix-engine";
import {
  exportToSRT,
  exportToVTT,
  formatBytes,
  formatDuration,
  formatTimecode,
  parseSubtitles
} from "@/lib/timecode";
import {EditorMonitorAudio} from "@/lib/editor-monitor-audio";
import {EditorDecodeStatus} from "@/components/editor-decode-status";
import {EditorStereoMeter} from "@/components/editor-stereo-meter";
import { renderEditorFrame, renderSequenceLocally, type LocalRenderOptions, triggerBrowserFileDownload, type ExportQualityTier } from "@/lib/local-renderer";
import { analyzeClipAudio, type SilenceAnalysisResult } from "@/lib/auto-edit";
import { encodePcmToWav } from "@/lib/pitch-dsp";
import { getTimelineDuration, rippleDeletePlacement, moveTimelinePlacement } from "@/lib/timeline-engine";
import { detectVideoScenes, type VideoSceneAnalysis } from "@/lib/video-intelligence";
import { analyzeEditorialIntelligence, type IntelligenceReport } from "@/lib/video-intelligence-pro";
import {
  ensureLocalMediaBlobUrl,
  getCachedLocalMediaUrl,
  registerLocalMediaBlobUrl,
  clearEditorMediaCache,
} from "@/lib/drix-media-cache";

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
  trackId: "V1" | "V2" | "V3";
  startTime: number;
  name: string;
  url: string;
  trimStart: number;
  trimEnd: number;
  duration: number;
  speed: number;
  speedCurve: SpeedCurvePreset;
  reversed: boolean;
  transitionIn: TransitionKind;
  transitionDuration: number;
  animation: ClipAnimation;
  mask: ClipMask;
  crop: ClipCrop;
  stabilization?: ClipStabilization;
  cameraTrack?: ClipCameraTrack;
  colorWheels?: ClipColorWheels;
  pipFrame?: PipFrameKind;
  matteColor?: string;
  labelColor?: ClipLabelColor;
  disabled?: boolean;
  transform: ClipTransform;
  chromaKey: ClipChromaKey;
  keyframes: ClipKeyframes;
  color: ClipColorGrade;
  effects: ClipEffects;
  proVfx?: ClipProVfx;
  audio: ClipAudioSettings;
};

type ExportJobState = {
  id: string;
  status: string;
  progress: number;
  downloadUrl?: string | null;
  errorMessage?: string | null;
};

type InspectorTab = "video" | "color" | "audio" | "overlay" | "captions" | "autocut" | "deliver" | "pro";
type MediaTab = "video" | "audio" | "image";
type BinSection = "media" | "templates" | "text" | "stickers" | "effects" | "transitions" | "canvas";

const RATIO_DIM_LABEL: Record<AspectRatio, string> = {
  "16:9": "1920×1080",
  "9:16": "1080×1920",
  "4:5": "1080×1350",
  "1:1": "1080×1080"
};

/**
 * Extracts a compact 16 kHz mono 16-bit PCM WAV (~32 KB/s) from a video or audio clip URL
 * so Speech-to-Text works reliably on both local instant-loaded clips and large 4K MP4s.
 */
async function extractCompactWavForTranscription(
  url: string,
  trimStart = 0,
  trimEnd = 0
): Promise<Blob | null> {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!AudioCtx || !OfflineCtx) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const lenHeader = Number(res.headers.get("content-length") || 0);
    // For remote files > 65 MB, skip client download and let the server pull via signed URL
    if (!url.startsWith("blob:") && lenHeader > 65 * 1024 * 1024) return null;
    const ab = await res.arrayBuffer();
    const ctx = new AudioCtx();
    let decoded: AudioBuffer;
    try {
      decoded = await ctx.decodeAudioData(ab.slice(0));
    } finally {
      void ctx.close().catch(() => undefined);
    }
    const startSec = Math.max(0, Math.min(decoded.duration - 0.1, trimStart));
    const endSec =
      trimEnd > startSec + 0.1 ? Math.min(decoded.duration, trimEnd) : decoded.duration;
    // Cap speech window to 8 min & adapt sample rate (16kHz <= 4m, 8kHz > 4m) so WAV stays <= 7.6 MB!
    const segDur = Math.max(0.2, Math.min(480, endSec - startSec));
    const targetRate = computeSpeechWavSampleRate(segDur);
    const targetFrames = Math.max(1, Math.ceil(segDur * targetRate));
    const offline = new OfflineCtx(1, targetFrames, targetRate);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start(0, startSec, segDur);
    const rendered = await offline.startRendering();
    const wavBytes = encodeMonoPcm16Wav(rendered.getChannelData(0), targetRate);
    return new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
  } catch {
    return null;
  }
}

async function probeVideoDuration(url:string,kind:"video"|"audio"="video"):Promise<number>{
 return new Promise(resolve=>{
  const media=document.createElement(kind);let settled=false;
  const done=(d:number)=>{if(settled)return;settled=true;clearTimeout(timer);media.removeAttribute("src");media.load();resolve(Number.isFinite(d)&&d>0?d:0);};
  const timer=setTimeout(()=>done(0),5000);
  media.preload="metadata";media.onloadedmetadata=()=>done(media.duration);media.onerror=()=>done(0);media.src=url;
 });
}

export function VideoEditor({
  projectId,
  projectName,
  projectSpecs,
  otherProjects,
  brandKits = [],
  userId,
  autosaveSeconds,
  initialAssets,
  initialTimeline,initialUpdatedAt=null
}: {
  projectId: string;
  projectName: string;
  projectSpecs: ProjectSpecs;
  otherProjects: { id: string; name: string }[];
  brandKits?: Array<{
    id: string;
    name: string;
    primaryColor: string;
    accentColor: string;
    surfaceColor: string;
  }>;
  userId: string;
  autosaveSeconds: number;
  initialAssets: EditorAsset[];
  initialTimeline: SavedTimelineItem[];
  initialUpdatedAt?:string|null;
}) {
  const router = useRouter();
  const editorRootRef=useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const deckVideoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const deckLoadedSrcRef = useRef<Record<string, string>>({});
  const deckAudioRigsRef = useRef<Map<HTMLVideoElement, LiveVideoAudioRig>>(new Map());
  const blurBackdropVideoRef = useRef<HTMLVideoElement>(null);
  const abRawVideoRef = useRef<HTMLVideoElement>(null);
  const timelineResizeDragRef = useRef<{ startY: number; startH: number } | null>(null);
  const layerVideoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const monitorRef=useRef<EditorMonitorAudio|null>(null);
  const [meterPartial,setMeterPartial]=useState(false);
  const musicAudioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const musicAudioRef = useRef<HTMLAudioElement>(null);
  const monitorBoxRef = useRef<HTMLDivElement>(null);
  const scopeCanvasRef = useRef<HTMLCanvasElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const playingRef = useRef(false);
  const loadedVideoUrlRef = useRef("");
  const lastUiSyncRef = useRef(0);

  const [assets, setAssets] = useState<EditorAsset[]>(initialAssets);
  const [clips, setClips] = useState<TimelineClip[]>([]);
  const [past, setPast] = useState<SavedTimelineItem[][]>([]);
  const [future, setFuture] = useState<SavedTimelineItem[][]>([]);
  const historyRef=useRef<SavedTimelineItem[]|null>(null),skipHistory=useRef(false);
  const [hydrated,setHydrated]=useState(false);
  const revisionRef=useRef(initialUpdatedAt),saveRunning=useRef(false);
  const [saveConflict,setSaveConflict]=useState(false);
  const [gradeReference,setGradeReference]=useState<{meanLuma:number;contrast:number}|null>(null);
  const [proxyBusy,setProxyBusy]=useState(false),[useProxies,setUseProxies]=useState(false);
  const proxyBatchRef=useRef(false);
  const [proxyBatchProgress,setProxyBatchProgress]=useState("");
  const [recoveryEnabled,setRecoveryEnabled]=useState(false),[recoveryDraft,setRecoveryDraft]=useState<EditorRecoveryDraft|null>(null),[recoveryStatus,setRecoveryStatus]=useState("");
  const recoveryPending=useRef(false),recoveryWrite=useRef<string|null>(null);
  const [proxyEntries,setProxyEntries]=useState<Record<string,{jobId:string;status:string;progress:number;url:string|null;error:string|null;receivedAt:number}>>({});
  const [proxyError,setProxyError]=useState("");
  const proxyUrlFor=(assetId:string,original:string)=>useProxies?proxyEntries[assetId]?.url||original:original;
  useEffect(()=>{
    let cancelled=false;
    const refresh=async()=>{
      if(playingRef.current)return;
      try{
        const res=await fetch("/api/editor/proxy/jobs?projectId="+encodeURIComponent(projectId),{cache:"no-store"});
        if(!res.ok)throw Error("Proxy service unavailable");
        const {entries}=await res.json();
        if(cancelled||playingRef.current)return;
        setProxyError("");
        setProxyEntries(old=>{const next=Object.fromEntries(entries.map((e:{assetId:string;jobId:string;status:string;progress:number;url:string|null;error:string|null})=>{
          const previous=old[e.assetId]?.jobId===e.jobId?old[e.assetId]:undefined;
          return [e.assetId,{...e,url:e.url&&previous?.url&&Date.now()-previous.receivedAt<45*60000?previous.url:e.url,receivedAt:e.url?(previous?.url&&Date.now()-previous.receivedAt<45*60000?previous.receivedAt:Date.now()):0}];
        }));return JSON.stringify(old)===JSON.stringify(next)?old:next;});
      }catch{if(!cancelled)setProxyError("Proxy status unavailable. Original media remains available.");}
    };
    void refresh();const timer=window.setInterval(()=>void refresh(),8000);
    return()=>{cancelled=true;window.clearInterval(timer);};
  },[projectId]);
  const [reviewNotes,setReviewNotes]=useState<NonNullable<SequenceMeta["reviewNotes"]>>([]);
  const localAudioBlobs=useRef(new Map<string,{blob:Blob;name:string}>());
  const pendingMedia=useRef(new Set<string>());
  const [selectedId, setSelectedId] = useState("");
  const [selectedClipIds, setSelectedClipIds] = useState<string[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState("");
  const [selectedCaptionId, setSelectedCaptionId] = useState("");
  const [magneticMode, setMagneticMode] = useState(true);
  const [linkedSelection, setLinkedSelection] = useState(true);
  const [workRange, setWorkRange] = useState<{ start: number; end: number } | null>(null);
  const [waveformCache, setWaveformCache] = useState<Record<string, number[]>>({});
  const [videoThumbnailCache, setVideoThumbnailCache] = useState<Record<string, string[]>>({});
  const [localBlobUrls, setLocalBlobUrls] = useState<Record<string, string>>({});
  const [noCorsClipIds, setNoCorsClipIds] = useState<Record<string, boolean>>({});
  const thumbnailRequestsRef = useRef<Set<string>>(new Set());
  const [mainVideoReady, setMainVideoReady] = useState(false);
  const [lightPreview,setLightPreview]=useState(false);

  const [overlays, setOverlays] = useState<OverlayLayer[]>([]);
  const [overlayIndex,setOverlayIndex]=useState(0);
  const [textLayers, setTextLayers] = useState<TextLayer[]>([]);
  const [canvasShapes, setCanvasShapes] = useState<CanvasShape[]>([]);
  const [stickers, setStickers] = useState<StickerLayer[]>([]);
  const [templateOverlays, setTemplateOverlays] = useState<VideoTemplateOverlay[]>([]);
  const [templateBinCat, setTemplateBinCat] = useState<"All" | LiveGraphicCategory>("All");
  const [templateBinSearch, setTemplateBinSearch] = useState("");
  const [canvasBackdrop, setCanvasBackdrop] = useState<CanvasBackdrop>(DEFAULT_CANVAS_BACKDROP);
  const [selectedCanvasItem, setSelectedCanvasItem] = useState<SelectedCanvasItem>(null);
  const [binSection, setBinSection] = useState<BinSection>("media");
  const [musicTracks, setMusicTracks] = useState<AudioTrackClip[]>([]);
  const [captions, setCaptions] = useState<CaptionCue[]>([]);
  const [markers, setMarkers] = useState<TimelineMarker[]>([]);
  const [versions, setVersions] = useState<TimelineVersionSnapshot[]>([]);
  const [transcribing, setTranscribing] = useState(false);
  const [analyzingBeats, setAnalyzingBeats] = useState(false);
  const [detectedBeats, setDetectedBeats] = useState<number[]>([]);
  const [estimatedBpm, setEstimatedBpm] = useState(0);
  const [autoCaptionsOpen, setAutoCaptionsOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [projectCover, setProjectCover] = useState<ProjectCoverMeta | undefined>(undefined);
  const [stabTrackModal, setStabTrackModal] = useState<null | "stabilize" | "track">(null);
  const [stabTrackBusy, setStabTrackBusy] = useState(false);
  const [stabTrackProgress, setStabTrackProgress] = useState(0);
  const [audioGenOpen, setAudioGenOpen] = useState(false);
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [uhdSharpen, setUhdSharpen] = useState(false);
  const [directResizeMode, setDirectResizeMode] = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(() => initialTimeline.length === 0);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [leftPanelWidth, setLeftPanelWidth] = useState(224);
  const [rightPanelWidth, setRightPanelWidth] = useState(272);
  const panelResizeDragRef = useRef<{ side: "left" | "right"; startX: number; startW: number } | null>(null);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [gridOverlayMode, setGridOverlayMode] = useState<"off" | "thirds" | "social-safe" | "crosshair">("off");
  const [showZebras, setShowZebras] = useState(false);
  const [scopeMode, setScopeMode] = useState<"histogram" | "waveform" | "parade" | "vectorscope">("histogram");
  const [adjustmentLayers, setAdjustmentLayers] = useState<AdjustmentLayer[]>([]);
  const [penMaskDrawing, setPenMaskDrawing] = useState(false);
  const [abSplitPct, setAbSplitPct] = useState(50);
  const [captionModalFeedback, setCaptionModalFeedback] = useState("");
  const [captionFind, setCaptionFind] = useState("");
  const [captionReplace, setCaptionReplace] = useState("");
  const [letterbox, setLetterbox] = useState<LetterboxKind>("none");
  const [timecodeBurnIn, setTimecodeBurnIn] = useState(false);
  const [mosaicBoxes, setMosaicBoxes] = useState<MosaicBlurBox[]>([]);
  const [copiedClip, setCopiedClip] = useState<TimelineClip | null>(null);
  const [voiceoverOpen, setVoiceoverOpen] = useState(false);
  const [copyPasteOpen, setCopyPasteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [trackPreviewFrameUrl, setTrackPreviewFrameUrl] = useState<string | undefined>(undefined);
  const [backdropSubTab, setBackdropSubTab] = useState<"color" | "image" | "blur" | "brand">("color");
  const customBackdropInputRef = useRef<HTMLInputElement>(null);
  const stageDragRef = useRef<{ mode: "move" | "scale"; startX: number; startY: number; origX: number; origY: number; origScale: number } | null>(null);
  const srtInputRef = useRef<HTMLInputElement>(null);
  const lutInputRef = useRef<HTMLInputElement>(null);
  const [captionStyle, setCaptionStyle] = useState<{
    fontSize: number;
    position: "bottom" | "center" | "top";
    background: boolean;
    uppercase: boolean;
    accentColor: string;
    preset: CaptionStylePreset;
    highlightColor: string;
    karaokeWordHighlight: boolean;
    showSpeaker: boolean;
    syncOffsetMs: number;
    wordMotionOverride: string;
  }>({
    fontSize: 22,
    position: "bottom",
    background: true,
    uppercase: true,
    accentColor: "#FFFFFF",
    preset: "hormozi-pop",
    highlightColor: "#facc15",
    karaokeWordHighlight: true,
    showSpeaker: false,
    syncOffsetMs: 0,
    wordMotionOverride: "auto"
  });

  const [mediaTab, setMediaTab] = useState<MediaTab>("video");
  const [mediaViewMode, setMediaViewMode] = useState<"grid" | "list">("grid");
  const [mediaSearch, setMediaSearch] = useState("");
  const [monitorZoom, setMonitorZoom] = useState<"fit" | "full" | "50" | "75" | "100" | "125" | "150">("fit");
  const [monitorStageMode, setMonitorStageMode] = useState<"fit" | "full">("fit");
  const [videoFitMode, setVideoFitMode] = useState<"cover" | "contain">("cover");
  const [showQuickTools, setShowQuickTools] = useState(false);
  const [monitorBounds, setMonitorBounds] = useState<{ width: number; height: number }>({ width: 960, height: 540 });
  const [monitorExpanded, setMonitorExpanded] = useState(false);
  const [isMonitorFullscreen, setIsMonitorFullscreen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsMonitorFullscreen(document.fullscreenElement === monitorBoxRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Measure the Program Monitor box in real time so the video frame ALWAYS scales to 100% of available pixels
  useEffect(() => {
    const el = monitorBoxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setMonitorBounds(prev =>
          Math.abs(prev.width - rect.width) > 1 || Math.abs(prev.height - rect.height) > 1
            ? { width: Math.floor(rect.width), height: Math.floor(rect.height) }
            : prev
        );
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [activeTool, setActiveTool] = useState<ProTimelineTool>("select");
  const scrubbingMiniBarRef = useRef(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("video");
  const [editSubTab, setEditSubTab] = useState<"transform" | "animate" | "vfx" | "keying">("transform");
  const [colorSubTab, setColorSubTab] = useState<"basic" | "curves" | "looks">("basic");
  const [sceneAnalysis, setSceneAnalysis] = useState<VideoSceneAnalysis | null>(null);
  const [sceneAnalysisClipId, setSceneAnalysisClipId] = useState("");
  const [sceneScanBusy, setSceneScanBusy] = useState(false);
  const [sceneScanError, setSceneScanError] = useState("");
  const [intelligenceReport, setIntelligenceReport] = useState<IntelligenceReport | null>(null);
  const [reframeTarget, setReframeTarget] = useState<AspectRatio>(projectSpecs.aspectRatio);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(projectSpecs.aspectRatio);
  const [safeGuides, setSafeGuides] = useState(false);
  const [compareGrade, setCompareGrade] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [autosaveEnabled, setAutosaveEnabled] = useState(true);
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [timelineHeight, setTimelineHeight] = useState(340);
  const [workspaceFullscreen,setWorkspaceFullscreen]=useState(false);
  useEffect(()=>{
    const resize=()=>setTimelineHeight(h=>Math.min(h,timelinePanelHeight(window.innerHeight,.78)));
    setTimelineHeight(timelinePanelHeight(window.innerHeight));
    window.addEventListener("resize",resize);
    const full=()=>setWorkspaceFullscreen(document.fullscreenElement===editorRootRef.current);
    document.addEventListener("fullscreenchange",full);
    return ()=>{window.removeEventListener("resize",resize);document.removeEventListener("fullscreenchange",full);};
  },[]);
  const [trackState, setTrackState] = useState({
    v3Visible: true,
    v3Locked: false,
    v2Visible: true,
    v2Locked: false,
    v1Visible: true,
    v1Locked: false,
    a1Muted: false,
    a2Muted: false,
    a3Muted: false,
    a1Solo: false,
    a2Solo: false,
    a3Solo: false,
    ccVisible: true,
    g1Visible: true,
    g1Locked: false
  });

  const [playing, setPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [clipTime, setClipTime] = useState(0);
  const [sequencePlayhead, setSequencePlayhead] = useState(0);
  const pendingSeekRef = useRef<{ clipId: string; localTime: number; sequenceTime: number } | null>(null);
  const [clipDuration, setClipDuration] = useState(0);
  const [masterMuted, setMasterMuted] = useState(false);

  // Save / Auto-cut / Render states
  const [status, setStatus] = useState("Ready");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [extractingAudio, setExtractingAudio] = useState(false);
  const [muteVideoOnDetach, setMuteVideoOnDetach] = useState(true);
  const [extractedStem, setExtractedStem] = useState<{
    url: string;
    filename: string;
    size: number;
    savedToLibrary: boolean;
  } | null>(null);
  const [exportingCloud, setExportingCloud] = useState(false);
  const [exportJob, setExportJob] = useState<ExportJobState | null>(null);
  const [exportRes, setExportRes] = useState(projectSpecs.resolution);
  const [exportHistory,setExportHistory]=useState<Array<{id:string;status:string;progress:number;downloadUrl?:string|null;error_message?:string|null}>>([]);
  const [exportFps, setExportFps] = useState(projectSpecs.fps);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("high");

  // Instant Local Baked Render state
  const [localRendering, setLocalRendering] = useState(false);
  const localRenderController=useRef<AbortController|null>(null);
  useEffect(()=>()=>{localRenderController.current?.abort();proxyBatchRef.current=false;},[]);
  const [localProgress, setLocalProgress] = useState(0);
  const [localLabel, setLocalLabel] = useState("");
  const [localResult, setLocalResult] = useState<{ url: string; ext: string; size: number } | null>(
    null
  );

  useEffect(()=>()=>{if(localResult?.url)URL.revokeObjectURL(localResult.url);},[localResult]);

  // Auto-Cut Silence Engine state
  const [silenceThresholdDb, setSilenceThresholdDb] = useState(-34);
  const [minSilenceSec, setMinSilenceSec] = useState(0.7);
  const [analyzingAudio, setAnalyzingAudio] = useState(false);
  const [silenceAnalysis, setSilenceAnalysis] = useState<SilenceAnalysisResult | null>(null);

  const fps = projectSpecs.fps || 30;

  function restoreEditorDocument(document:SavedTimelineItem[],inventory:EditorAsset[]){
    const assetMap = new Map(inventory.map(a => [a.id, a]));
    let restoreCursor = 0;
    const restoredRaw: TimelineClip[] = document.flatMap((item, index) => {
      const asset = assetMap.get(item.assetId);
      if (item.assetId===EMPTY_EDITOR_DOCUMENT) return [];
      if(!item.matteColor && asset?.type && asset.type!=="video")return [];
      const clipDuration = Math.max(0, ((item.trimEnd || 0) - (item.trimStart || 0)) / (item.speed || 1));
      const startTime = Number.isFinite(item.startTime) ? Math.max(0, item.startTime as number) : restoreCursor;
      restoreCursor = Math.max(restoreCursor, startTime + clipDuration);
      return [
        {
          id: item.id??`${item.assetId}-${index}`,
          assetId: item.assetId,
          trackId: item.trackId ?? "V1",
          startTime,
          name: item.label || asset?.name || "Missing media",
          url: asset?.url??"",
          trimStart: Number.isFinite(item.trimStart) ? item.trimStart : 0,
          trimEnd: Number.isFinite(item.trimEnd) ? item.trimEnd : 0,
          duration: Math.max(item.sourceDuration??0,0),
          speed: item.speed ?? 1,
          speedCurve: item.speedCurve ?? "normal",
          reversed: Boolean(item.reversed),
          transitionIn: item.transitionIn ?? "none",
          transitionDuration: item.transitionDuration ?? 0.6,
          animation: { ...DEFAULT_CLIP_ANIMATION, ...(item.animation ?? {}) },
          mask: { ...DEFAULT_CLIP_MASK, ...(item.mask ?? {}) },
          crop: { ...DEFAULT_CLIP_CROP, ...(item.crop ?? {}) },
          stabilization: item.stabilization,
          cameraTrack: item.cameraTrack,
          colorWheels: item.colorWheels,
          pipFrame: item.pipFrame,
          matteColor: item.matteColor,
          labelColor: item.labelColor,
          disabled: Boolean(item.disabled),
          transform: { ...DEFAULT_TRANSFORM, ...(item.transform ?? {}) },
          chromaKey: { ...DEFAULT_CHROMA_KEY, ...(item.chromaKey ?? {}) },
          keyframes: { ...DEFAULT_KEYFRAMES, ...(item.keyframes ?? {}) },
          color: { ...DEFAULT_COLOR_GRADE, ...(item.color ?? {}) },
          effects: { ...DEFAULT_CLIP_EFFECTS, ...(item.effects ?? {}) },
          proVfx: item.proVfx,
          audio: { ...DEFAULT_CLIP_AUDIO, ...(item.audio ?? {}) }
        }
      ];
    });
    const restored = restoredRaw;
    setClips(restored);
    setSelectedId(restored[0]?.id ?? "");

    const meta = document[0]?.sequenceMeta;
    if (meta) {
      if (meta.aspectRatio) setAspectRatio(meta.aspectRatio);
      if (meta.resolution) setExportRes(meta.resolution);
      if (meta.fps) setExportFps(meta.fps);
      if (Array.isArray(meta.captions)) setCaptions(meta.captions);
      if (meta.captionStyle) {
        setCaptionStyle(prev => ({
          ...prev,
          ...meta.captionStyle,
          preset: meta.captionStyle?.preset ?? prev.preset,
          highlightColor: meta.captionStyle?.highlightColor ?? prev.highlightColor,
          karaokeWordHighlight: meta.captionStyle?.karaokeWordHighlight ?? prev.karaokeWordHighlight,
          showSpeaker: meta.captionStyle?.showSpeaker ?? prev.showSpeaker,
          syncOffsetMs: meta.captionStyle?.syncOffsetMs ?? prev.syncOffsetMs,
          wordMotionOverride: meta.captionStyle?.wordMotionOverride ?? prev.wordMotionOverride
        }));
      }
      if (Array.isArray(meta.markers)) setMarkers(meta.markers);
      if (Array.isArray(meta.overlays)) setOverlays(meta.overlays);
      if (Array.isArray(meta.textLayers)) setTextLayers(meta.textLayers);
      if (Array.isArray(meta.canvasShapes)) setCanvasShapes(meta.canvasShapes);
      if (Array.isArray(meta.stickers)) setStickers(meta.stickers);
      if (Array.isArray(meta.templateOverlays)) setTemplateOverlays(meta.templateOverlays);
      if (meta.canvasBackdrop) setCanvasBackdrop({ ...DEFAULT_CANVAS_BACKDROP, ...meta.canvasBackdrop });
      setProjectCover(meta.cover);
      if (meta.letterbox) setLetterbox(meta.letterbox);
      if (typeof meta.timecodeBurnIn === "boolean") setTimecodeBurnIn(meta.timecodeBurnIn);
      if (Array.isArray(meta.mosaicBoxes)) setMosaicBoxes(meta.mosaicBoxes);
      if (Array.isArray(meta.adjustmentLayers)) setAdjustmentLayers(meta.adjustmentLayers);
      if (meta.exportQuality) setExportQuality(meta.exportQuality);
      if (Array.isArray(meta.musicTracks)) setMusicTracks(meta.musicTracks);
      if (meta.trackStates) setTrackState(current => ({ ...current, ...meta.trackStates }));
      if (Array.isArray(meta.versions)) setVersions(meta.versions);
      if(meta.videoFitMode)setVideoFitMode(meta.videoFitMode);
      setReviewNotes(meta.reviewNotes??[]);
    }
  }
  useEffect(()=>{
    restoreEditorDocument(initialTimeline,initialAssets);setPast([]);setFuture([]);setDirty(false);historyRef.current=null;setHydrated(true);
    // Remove legacy persistent private cache; new cache lives only in this editor session.
    clearEditorMediaCache();
    return ()=>clearEditorMediaCache();
    // Initial authenticated project snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[projectId,initialTimeline,initialAssets]);


  const selected = useMemo(
    () => clips.find(c => c.id === selectedId) ?? null,
    [clips, selectedId]
  );

  // Resolves any asset to its instant local RAM `blob:` URL when cached, falling back to remote URL
  const resolveMediaUrl = useCallback(
    (assetId: string, fallbackUrl: string) =>
      localBlobUrls[assetId] || getCachedLocalMediaUrl(assetId) || fallbackUrl,
    [localBlobUrls]
  );

  const mediaRenewing=useRef(false);
  const lastMediaRenewal=useRef(Date.now());
  async function renewMediaLinks(){
    if(playingRef.current||mediaRenewing.current)return;
    mediaRenewing.current=true;
    try{
      const res=await fetch("/api/editor/media?projectId="+encodeURIComponent(projectId),{cache:"no-store"});
      const data=await res.json();if(!res.ok)throw Error(data.error??"Media links unavailable.");
      if(playingRef.current)return;
      const urls=new Map<string,string>((data.entries??[]).filter((e:{url:string|null})=>!!e.url).map((e:{assetId:string;url:string})=>[e.assetId,e.url]));
      if(!urls.size)return;
      setAssets(prev=>prev.map(a=>a.url?.startsWith("blob:")||!urls.has(a.id)?a:{...a,url:urls.get(a.id)!}));
      setClips(prev=>prev.map(c=>c.url?.startsWith("blob:")||!urls.has(c.assetId)?c:{...c,url:urls.get(c.assetId)!}));
      lastMediaRenewal.current=Date.now();setStatus("Project source links refreshed; original timeline unchanged.");
    }catch(error){setStatus("Media link refresh failed: "+String(error));}finally{mediaRenewing.current=false;}
  }
  useEffect(()=>{
    const timer=window.setInterval(()=>{if(!playingRef.current)void renewMediaLinks();},30*60*1000);
    return()=>window.clearInterval(timer);
    // renewal is project-scoped and never runs while playback is active
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[projectId]);
  useEffect(()=>{if(!playing&&Date.now()-lastMediaRenewal.current>25*60*1000)void renewMediaLinks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[playing,projectId]);

  // Only the current clip and its adjacent cuts are mounted. Inactive clips request metadata,
  // not full streams. Keep the program monitor independent of background analysis.
  const deckClips = useMemo(()=>nearbyDeck(clips,selected),[clips,selected]);
  useEffect(()=>{
    for(const [element,rig] of deckAudioRigsRef.current){
      if(!element.isConnected){rig.source.disconnect();rig.gain.disconnect();deckAudioRigsRef.current.delete(element);}
    }
  },[deckClips,noCorsClipIds,useProxies,proxyEntries]);
  useEffect(()=>()=>{for(const rig of deckAudioRigsRef.current.values()){rig.source.disconnect();rig.gain.disconnect();}deckAudioRigsRef.current.clear();monitorRef.current?.close();monitorRef.current=null;},[]);

  const analysisAssetsKey=JSON.stringify([...new Map(clips.filter(c=>!c.matteColor&&c.url).map(c=>[c.assetId,c.url])).entries()].sort());
  // Unlock background extraction for projects without a playable primary source.
  useEffect(() => {
    if (mainVideoReady) return;
    if (!selected || selected.matteColor || !selected.url) {
      const t = window.setTimeout(() => setMainVideoReady(true), 250);
      return () => window.clearTimeout(t);
    }
    // A video source must signal actual media readiness before analysis starts.
  }, [mainVideoReady, selected]);

  // Real waveforms only, one bounded source at a time, and only while paused.
  const waveformRequestsRef=useRef<Set<string>>(new Set());
  useEffect(()=>{
    if(!mainVideoReady||playing||lightPreview)return;
    let cancelled=false;const controller=new AbortController();
    const sources=JSON.parse(analysisAssetsKey) as [string,string][];
    const timer=window.setTimeout(()=>void(async()=>{
      for(const [id,url] of sources){
        if(cancelled)break;
        if(waveformRequestsRef.current.has(id))continue;
        const source=resolveMediaUrl(id,url);
        const meta=assets.find(a=>a.id===id);
        if(!meta?.sizeBytes||meta.sizeBytes>25*1024*1024)continue;
        waveformRequestsRef.current.add(id);
        try{
          const result=await analyzeClipAudio(source,{waveformBins:160,signal:controller.signal,maxBytes:25*1024*1024});
          if(!cancelled)setWaveformCache(prev=>({...prev,[id]:result.waveformPeaks}));
          else waveformRequestsRef.current.delete(id);
        }catch{if(cancelled)waveformRequestsRef.current.delete(id);/* No synthetic fallback. */}
      }
    })(),1200);
    return ()=>{cancelled=true;controller.abort();window.clearTimeout(timer);};
    // Changes to grade/trim/selection no longer restart analysis jobs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[mainVideoReady,playing,analysisAssetsKey,lightPreview]);
  // Per-Asset Serialized Filmstrip Sprite Cache (cached ONCE per assetId, sliced in memory for every trim/split!).
  // Eliminates redundant remote video downloads when splitting, trimming, or duplicating clips.
  useEffect(() => {
    if (!mainVideoReady || playing || lightPreview || clips.length === 0) return;
    let cancelled = false;

    const abortExtraction=new AbortController();
    const pendingAssets = new Map<string, string>();
    for (const clip of clips) {
      if (
        clip.url &&
        !clip.matteColor &&
        !videoThumbnailCache[clip.assetId] &&
        !thumbnailRequestsRef.current.has(clip.assetId)
      ) {
        pendingAssets.set(clip.assetId, resolveMediaUrl(clip.assetId, clip.url));
      }
    }
    if (pendingAssets.size === 0) return;

    const extractOneAsset = (assetId: string, url: string) =>
      new Promise<void>(resolveAsset => {
        thumbnailRequestsRef.current.add(assetId);
        const video = document.createElement("video");
        if (!url.startsWith("blob:")) video.crossOrigin = "anonymous";
        video.muted = true;
        video.preload = "metadata";
        video.playsInline = true;
        let settled = false;

        const finish = (frames: string[]) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(hardTimeout);
          abortExtraction.signal.removeEventListener("abort",cancel);
          if (cancelled) thumbnailRequestsRef.current.delete(assetId);
          if (!cancelled) {
            setVideoThumbnailCache(prev => (prev[assetId] ? prev : { ...prev, [assetId]: frames }));
          }
          video.removeAttribute("src");
          video.load();
          resolveAsset();
        };

        const cancel=()=>finish([]);
        const hardTimeout = window.setTimeout(() => finish([]), 12000);
        abortExtraction.signal.addEventListener("abort",cancel,{once:true});
        video.onerror = () => {
          window.clearTimeout(hardTimeout);
          finish([]);
        };
        video.onloadeddata = async () => {
          const duration = Number.isFinite(video.duration) ? video.duration : 0;
          if (!duration || video.videoWidth < 2 || video.videoHeight < 2) {
            window.clearTimeout(hardTimeout);
            finish([]);
            return;
          }
          const canvas = document.createElement("canvas");
          canvas.width = 96;
          canvas.height = 54;
          const context = canvas.getContext("2d");
          if (!context) {
            window.clearTimeout(hardTimeout);
            finish([]);
            return;
          }
          const sampleCount = 6;
          const samples = Array.from({ length: sampleCount }, (_, index) =>
            Math.min(Math.max(0, duration - 0.06), duration * ((index + 0.5) / sampleCount))
          );
          const frames: string[] = [];
          try {
            for (const time of samples) {
              if (cancelled) break;
              await new Promise<void>((resolve, reject) => {
                let settledSeek = false;
                const cleanup = () => {
                  window.clearTimeout(timeout);
                  video.removeEventListener("seeked", onSeeked);
                  video.removeEventListener("error", onError);
                };
                const finishSeek = (error?: Error) => {
                  if (settledSeek) return;
                  settledSeek = true;
                  cleanup();
                  if (error) reject(error);
                  else resolve();
                };
                const onSeeked = () => finishSeek();
                const onError = () => finishSeek(new Error("Frame seek failed"));
                const timeout = window.setTimeout(() => finishSeek(new Error("Frame seek timed out")), 3500);
                video.addEventListener("seeked", onSeeked, { once: true });
                video.addEventListener("error", onError, { once: true });
                if (Math.abs(video.currentTime - time) < 0.05 && video.readyState >= 2) {
                  finishSeek();
                } else {
                  video.currentTime = time;
                }
              });
              context.drawImage(video, 0, 0, canvas.width, canvas.height);
              frames.push(canvas.toDataURL("image/jpeg", 0.54));
            }
          } catch {
            // keep partial frames
          }
          window.clearTimeout(hardTimeout);
          finish(frames);
        };

        video.src = url;
        video.load();
      });

    const timer=window.setTimeout(()=>void (async () => {
      for (const [assetId, url] of pendingAssets) {
        if (cancelled) break;
        await extractOneAsset(assetId, url);
      }
    })(),1800);

    return () => {cancelled = true;abortExtraction.abort();window.clearTimeout(timer);};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainVideoReady, playing, analysisAssetsKey, lightPreview]);

  const sequenceDuration = useMemo(() => {
    const videoEnd = getTimelineDuration(clips.map(clip => ({
      id: clip.id, trackId: clip.trackId, startTime: clip.startTime,
      duration: getClipSequenceLength(clip)
    })));
    const audioEnd = musicTracks.reduce((end, track) => Math.max(end, track.startTime + track.duration), 0);
    return Math.max(videoEnd, audioEnd);
  }, [clips, musicTracks]);

  // The sequence playhead is independent of clip selection so scrubbing across
  // clips and gaps never derives its position from stale media-element state.
  const sequenceTime = useMemo(
    () => Math.min(sequenceDuration, Math.max(0, sequencePlayhead)),
    [sequenceDuration, sequencePlayhead]
  );

  playingRef.current = playing;

  // The sequence clock advances through gaps, matte cards and audio-only timelines.
  // Forward video uses its own clock only when the element belongs to the active clip.
  const sequenceClockRef=useRef(0);
  const lastRenderedClock=useRef(sequenceTime),lastPublishedClock=useRef(sequenceTime);
  if(lastRenderedClock.current!==sequenceTime){lastRenderedClock.current=sequenceTime;if(lastPublishedClock.current!==sequenceTime)sequenceClockRef.current=sequenceTime;}
  useEffect(()=>{
    if(!playing||sequenceDuration<=0)return;
    let frame=0,previous=performance.now();
    lastUiSyncRef.current=0;
    const tick=(now:number)=>{
      const elapsed=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;
      const t=Math.min(sequenceDuration,sequenceClockRef.current);
      const active=clipAtTime(clips,t);
      const video=active?deckVideoRefs.current[active.id]:null;
      let next=t;
      if(active&&active.id!==selectedId){
        pendingSeekRef.current={clipId:active.id,localTime:sourceTimeAt(active,t),sequenceTime:t};
        setSelectedId(active.id);
        setClipTime(sourceTimeAt(active,t));
      }else if(active&&!active.matteColor&&!active.url){
        setStatus("Playback stopped: source media is missing. Relink "+active.name+".");setPlaying(false);return;
      }else if(active&&active.url&&!active.matteColor&&!active.reversed){
        if(video?.ended){
          next=active.startTime+getClipSequenceLength(active);
        }else if(video&&!video.paused&&!video.seeking&&video.readyState>=2){
          const end=active.startTime+getClipSequenceLength(active);
          const derived=timelineTimeAtSource(active,video.currentTime);
          next=Math.min(end,Math.max(t,derived));
          if(active.trimEnd>active.trimStart&&video.currentTime>=active.trimEnd-.005)next=end;
          if(now-lastUiSyncRef.current>=33)setClipTime(video.currentTime);
        }
        // Buffering: hold the sequence clock rather than jump over footage.
      }else{
        next=t+elapsed*playbackRate;
        if(active?.reversed&&now-lastUiSyncRef.current>=33)setClipTime(sourceTimeAt(active,next));
      }
      const bounds=transportLoopBounds(sequenceDuration,loopEnabled,workRange);
      if(next>=bounds.end){
        if(loopEnabled){
          next=bounds.start;
          const target=clipAtTime(clips,next);
          if(target){
            const localTime=sourceTimeAt(target,next);
            pendingSeekRef.current={clipId:target.id,localTime,sequenceTime:next};
            const el=deckVideoRefs.current[target.id];
            if(el&&el.readyState>=1){try{el.currentTime=localTime;}catch{/* metadata pending */}pendingSeekRef.current=null;}
            setSelectedId(target.id);setClipTime(localTime);
          }
        }else{
          sequenceClockRef.current=sequenceDuration;
          lastPublishedClock.current=sequenceDuration;setSequencePlayhead(sequenceDuration);setPlaying(false);return;
        }
      }
      sequenceClockRef.current=next;
      if(now-lastUiSyncRef.current>=33||next<t){
        lastUiSyncRef.current=now;lastPublishedClock.current=next;setSequencePlayhead(next);
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing,playbackRate,sequenceDuration,loopEnabled,workRange,clips,selectedId]);
  // Secondary overlay tracks ONLY (never duplicate an overlapping V1 clip on top of the active V1 player!)
  const activeLayerClips = useMemo(() => {
    const trackVisibility = { V1: trackState.v1Visible, V2: trackState.v2Visible, V3: trackState.v3Visible };
    return activeVideoLayers(clips,sequenceTime).filter(clip=>trackVisibility[clip.trackId]&&clip.id!==selectedId&&!clip.matteColor);
  }, [clips, sequenceTime, selectedId, selected?.trackId, trackState.v1Visible, trackState.v2Visible, trackState.v3Visible]);

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    for (const clip of activeLayerClips) {
      const layerVideo = layerVideoRefs.current[clip.id];
      if (!layerVideo) continue;
      const shouldMute = masterMuted || trackState.a1Muted || clip.audio.muted || clip.trackId !== "V1";
      if (layerVideo.muted !== shouldMute) layerVideo.muted = shouldMute;
      const targetVol = Math.min(1, Math.max(0, clip.audio.volume));
      if (Math.abs(layerVideo.volume - targetVol) > 0.01) layerVideo.volume = targetVol;
      const targetRate = Math.min(4, Math.max(0.25, playbackRate * (clip.speed || 1)*normalizedCurveRate(clip.speedCurve,(sequenceTime-clip.startTime)/getClipSequenceLength(clip))));
      if (Math.abs(layerVideo.playbackRate - targetRate) > 0.01) layerVideo.playbackRate = targetRate;
      const syncLayer = () => {
        if (!layerVideo.isConnected) return;
        const localTime = sourceTimeAt(clip,sequenceClockRef.current);
        const tolerance = playing && !clip.reversed ? 2/Math.max(24,exportFps) : .005;
        if (Math.abs(layerVideo.currentTime - localTime) > tolerance) {
          try { layerVideo.currentTime = localTime; } catch { /* Wait for metadata or seek readiness. */ }
        }
        if (playing && !clip.reversed && layerVideo.paused) void layerVideo.play().catch(() => undefined);
        else if ((!playing||clip.reversed) && !layerVideo.paused) layerVideo.pause();
      };
      if (layerVideo.readyState >= 1) syncLayer();
      else {
        layerVideo.addEventListener("loadedmetadata", syncLayer, { once: true });
        cleanups.push(() => layerVideo.removeEventListener("loadedmetadata", syncLayer));
      }
    }
    return () => cleanups.forEach(cleanup => cleanup());
  }, [activeLayerClips, sequenceTime, playing, playbackRate, masterMuted, trackState.a1Muted, exportFps, useProxies, proxyEntries]);

  const activeCaption = useMemo(() => {
    if (!trackState.ccVisible) return null;
    const syncedTime = sequenceTime + (captionStyle.syncOffsetMs || 0) / 1000;
    return captions.find(c => syncedTime >= c.start - 0.02 && syncedTime <= c.end + 0.02) ?? null;
  }, [captions, sequenceTime, trackState.ccVisible, captionStyle.syncOffsetMs]);

  // Live Real Luma / RGB Histogram Scope in Color Tab
  useEffect(() => {
    if (!rightPanelOpen || inspectorTab !== "color" || !selected) return;
    const scope = scopeCanvasRef.current;
    const video = videoRef.current;
    if (!scope || !video) return;

    const sCtx = scope.getContext("2d");
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 96;
    sampleCanvas.height = 54;
    const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!sCtx || !sampleCtx) return;

    const drawScope = () => {
      sCtx.fillStyle = "#080808";
      sCtx.fillRect(0, 0, scope.width, scope.height);
      // Grid lines
      sCtx.strokeStyle = "#1c1c1c";
      sCtx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (scope.height / 4) * i;
        sCtx.beginPath();
        sCtx.moveTo(0, y);
        sCtx.lineTo(scope.width, y);
        sCtx.stroke();
      }

      if (video.readyState < 2) return;
      try {
        sampleCtx.filter = buildVideoFilterCss(selected.color, selected.effects);
        sampleCtx.drawImage(video, 0, 0, sampleCanvas.width, sampleCanvas.height);
        const { data } = sampleCtx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);
        if (scopeMode === "vectorscope") {
          drawVectorscopeToCanvas(scope, data);
        } else if (scopeMode === "waveform") {
          sCtx.fillStyle = "rgba(220, 232, 248, 0.28)";
          for (let x = 0; x < sampleCanvas.width; x++) {
            const sx = (x / sampleCanvas.width) * scope.width;
            for (let y = 0; y < sampleCanvas.height; y += 2) {
              const idx = (y * sampleCanvas.width + x) * 4;
              const luma = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
              const sy = scope.height - luma * (scope.height - 6) - 3;
              sCtx.fillRect(sx, sy, 2.5, 1.5);
            }
          }
        } else if (scopeMode === "parade") {
          const third = scope.width / 3;
          const colors = ["rgba(237,28,43,0.45)", "rgba(34,197,94,0.45)", "rgba(59,130,246,0.45)"];
          for (let ch = 0; ch < 3; ch++) {
            sCtx.fillStyle = colors[ch];
            for (let x = 0; x < sampleCanvas.width; x += 2) {
              const sx = ch * third + (x / sampleCanvas.width) * third;
              for (let y = 0; y < sampleCanvas.height; y += 3) {
                const idx = (y * sampleCanvas.width + x) * 4 + ch;
                const val = data[idx] / 255;
                const sy = scope.height - val * (scope.height - 6) - 3;
                sCtx.fillRect(sx, sy, 2, 1.5);
              }
            }
          }
        } else {
          const bins = 64;
          const rHist = new Uint32Array(bins);
          const gHist = new Uint32Array(bins);
          const bHist = new Uint32Array(bins);
          for (let i = 0; i < data.length; i += 4) {
            rHist[data[i] >> 2] += 1;
            gHist[data[i + 1] >> 2] += 1;
            bHist[data[i + 2] >> 2] += 1;
          }
          let maxCount = 1;
          for (let i = 0; i < bins; i++) {
            maxCount = Math.max(maxCount, rHist[i], gHist[i], bHist[i]);
          }
          const plotChannel = (hist: Uint32Array, color: string) => {
            sCtx.strokeStyle = color;
            sCtx.lineWidth = 1.25;
            sCtx.beginPath();
            for (let i = 0; i < bins; i++) {
              const x = (i / (bins - 1)) * scope.width;
              const y = scope.height - (hist[i] / maxCount) * (scope.height - 6) - 2;
              if (i === 0) sCtx.moveTo(x, y);
              else sCtx.lineTo(x, y);
            }
            sCtx.stroke();
          };
          plotChannel(rHist, "rgba(229, 72, 77, 0.85)");
          plotChannel(gHist, "rgba(78, 201, 140, 0.85)");
          plotChannel(bHist, "rgba(105, 152, 224, 0.85)");
        }
      } catch {
        // Cross-origin canvas security fallback
      }
    };

    drawScope();
    const timer = setInterval(drawScope, 200);
    return () => clearInterval(timer);
  }, [rightPanelOpen, inspectorTab, selected, scopeMode]);

  // Activate the selected decoder and pause unused deck elements.
  useEffect(() => {
    const activeEl = selected ? deckVideoRefs.current[selected.id] ?? null : null;
    videoRef.current = activeEl;
    if (!selected || selected.disabled || selected.matteColor || !activeEl) {Object.values(deckVideoRefs.current).forEach(v=>v?.pause());return;}

    // Pause inactive deck videos (keeping the outgoing transition clip rolling briefly if transitioning)
    const sameTrack = clips
      .filter(c => c.trackId === selected.trackId && !c.disabled)
      .sort((a, b) => a.startTime - b.startTime);
    const selIdx = sameTrack.findIndex(c => c.id === selected.id);
    const keepOutgoingId =
      playingRef.current && selected.transitionIn && selected.transitionIn !== "none" && selIdx > 0
        ? sameTrack[selIdx - 1].id
        : null;
    for (const [cid, el] of Object.entries(deckVideoRefs.current)) {
      if (!el || cid === selected.id || cid === keepOutgoingId) continue;
      if (!el.paused) el.pause();
      if (!el.muted) el.muted = true;
    }

    loadedVideoUrlRef.current = deckLoadedSrcRef.current[selected.id] || selected.url;

    const pending = pendingSeekRef.current;
    const hasPending = pending?.clipId === selected.id;
    if (activeEl.readyState >= 1) {
      setMainVideoReady(true);
      const dur = Number.isFinite(activeEl.duration) ? activeEl.duration : selected.duration || 0;
      if (dur > 0 && deckLoadedSrcRef.current[selected.id]===selected.url) setClipDuration(dur);
      const startAt = hasPending
        ? Math.min(selected.trimEnd > 0 ? selected.trimEnd : dur, Math.max(selected.trimStart, pending.localTime))
        : sourceTimeAt(selected,sequenceTime);
      if (hasPending) pendingSeekRef.current = null;
      if (Math.abs(activeEl.currentTime - startAt) > 0.16) {
        try { activeEl.currentTime = startAt; } catch { /* ignore */ }
      }
      setClipTime(startAt);
      if (playingRef.current && !selected.reversed && clipAtTime(clips,sequenceClockRef.current)?.id===selected.id && activeEl.paused) {
        void activeEl.play().catch(() => undefined);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selected?.url, selected?.disabled, useProxies, proxyEntries]);

  // Apply Audio Settings, Speed, Pitch & Live Web Audio DSP ONLY when settings actually change
  // (or on speed ramps — NEVER re-writing playbackRate every frame on normal speed!).
  const speedCurveTick = selected?.speedCurve && selected.speedCurve !== "normal" ? Math.round(clipTime * 10) : 0;
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;

    const anyAudioSolo = trackState.a1Solo || trackState.a2Solo || trackState.a3Solo;
    const a1MutedBySolo = anyAudioSolo && !trackState.a1Solo;
    const shouldMute = masterMuted || trackState.a1Muted || a1MutedBySolo || selected.audio.muted || selected.trackId!=="V1" || Boolean(selected.disabled);
    if (video.muted !== shouldMute) video.muted = shouldMute;
    const targetVol = Math.min(1, Math.max(0, selected.audio.volume));
    if (!deckAudioRigsRef.current.has(video)&&Math.abs(video.volume - targetVol) > 0.008) video.volume = targetVol;

    const clipLen = getClipSequenceLength(selected);
    const p = Math.max(0, Math.min(1, (timelineTimeAtSource(selected,clipTime)-selected.startTime)/clipLen));
    const curveMult = normalizedCurveRate(selected.speedCurve,p);
    const videoWithPitch = video as HTMLVideoElement & { preservesPitch?: boolean };
    const wantPreservePitch =
      selected.audio.voiceEffect === "chipmunk" ||
      selected.audio.voiceEffect === "deep-voice" ||
      Boolean(selected.audio.pitchSemitones)
        ? false
        : selected.audio.keepPitch !== false;
    if ("preservesPitch" in videoWithPitch && videoWithPitch.preservesPitch !== wantPreservePitch) {
      videoWithPitch.preservesPitch = wantPreservePitch;
    }
    const targetRate = Math.min(4, Math.max(0.25, playbackRate * (selected.speed || 1) * curveMult));
    if (Math.abs(video.playbackRate - targetRate) > 0.008) {
      video.playbackRate = targetRate;
    }

    // Attach real Live Web Audio 5-Band EQ + Pan + Voice FX DSP only when a processor is engaged
    // Attach real Live Web Audio 5-Band EQ + Pan + Voice FX DSP per persistent deck <video> element
    let rig = deckAudioRigsRef.current.get(video) ?? null;
    if (monitorRef.current && !rig && (video.crossOrigin==="anonymous"||video.src.startsWith("blob:"))) {
      try {
        rig = createLiveVideoAudioRig(video,monitorRef.current);
        if (rig) deckAudioRigsRef.current.set(video, rig);
      } catch {
        setMeterPartial(true);
      }
    }
    if(!rig&&monitorRef.current&&!shouldMute)setMeterPartial(true);
    if (rig) {
      video.volume=1;
      rig.apply({
        eq5: selected.audio.eq5,
        pan: selected.audio.pan,
        volume: selected.audio.volume,
        muted: shouldMute,
        voiceEffect: selected.audio.voiceEffect,
        reduceNoise: selected.audio.reduceNoise,
        enhanceSpeech: selected.audio.enhanceSpeech,
        deReverb: selected.audio.deReverb,
        roomReverb: selected.audio.roomReverb,
        normalizeLoudness: selected.audio.normalizeLoudness
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterMuted, trackState.a1Muted, trackState.a1Solo, trackState.a2Solo, trackState.a3Solo, selected, playbackRate, speedCurveTick, playing, useProxies, proxyEntries, noCorsClipIds]);

  useEffect(()=>{
    if(!selected)return;
    const el=deckVideoRefs.current[selected.id];if(!el)return;
    const elapsed=sequenceTime-selected.startTime,len=getClipSequenceLength(selected);
    const fade=Math.min(1,selected.audio.fadeIn>0?Math.max(0,elapsed/selected.audio.fadeIn):1,selected.audio.fadeOut>0?Math.max(0,(len-elapsed)/selected.audio.fadeOut):1);
    const mute=masterMuted||trackState.a1Muted||selected.disabled||selected.audio.muted||selected.trackId!=="V1"||((trackState.a1Solo||trackState.a2Solo||trackState.a3Solo)&&!trackState.a1Solo)||elapsed<0||elapsed>=len;
    const gain=mute?0:Math.max(0,selected.audio.volume*fade);
    const rig=deckAudioRigsRef.current.get(el);
    if(rig)rig.gain.gain.setTargetAtTime(Math.min(2,gain),rig.ctx.currentTime,.015);
    else if(Math.abs(el.volume-Math.min(1,gain))>.005)el.volume=Math.min(1,gain);
  },[selected,sequenceTime,masterMuted,trackState.a1Muted,trackState.a1Solo,trackState.a2Solo,trackState.a3Solo]);

  // Align the selected decoder and any auxiliary comparison/backdrop sources.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    const clipEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : video.duration || selected.duration || 5;
    const end = selected.startTime + Math.max(0.1, (clipEnd - selected.trimStart) / (selected.speed || 1));
    const active = !selected.disabled && sequenceTime >= selected.startTime && sequenceTime < end;
    const blurBg = blurBackdropVideoRef.current;
    const abRaw = abRawVideoRef.current;
    if (!active || selected.matteColor) {
      if (!video.paused) video.pause();
      if (blurBg && !blurBg.paused) blurBg.pause();
      if (abRaw && !abRaw.paused) abRaw.pause();
      return;
    }
    const localTime=sourceTimeAt(selected,sequenceTime);

    if (selected.reversed) {
      if (!video.paused) video.pause();
      if (video.readyState >= 1 && Math.abs(video.currentTime - localTime) > 0.05) {
        try {
          video.currentTime = localTime;
          setClipTime(localTime);
        } catch {
          // Wait for seekable
        }
      }
    } else if (!playing) {
      if (!video.paused) video.pause();
      if (video.readyState >= 1 && Math.abs(video.currentTime - localTime) > 0.06) {
        try { video.currentTime = localTime; } catch { /* ignore */ }
      }
      setClipTime(localTime);
    } else {
      // Playing forward: ONLY start playback if paused; NEVER force-seek tiny drifts while playing!
      if (video.readyState >= 1 && Math.abs(video.currentTime - localTime) > 0.85) {
        try { video.currentTime = localTime; } catch { /* ignore */ }
      }
      if (video.paused && video.readyState >= 1) {
        void video.play().catch(err=>{if(err?.name!=="AbortError"){setPlaying(false);setStatus("Video playback failed. Check the source or browser permissions.");}});
      }
    }

    // Keep Blur Fill backdrop, A/B raw comparison, and Outgoing A->B transition deck video aligned smoothly
    const auxTol = playing ? 0.35 : 0.08;
    if (selected.transitionIn && selected.transitionIn !== "none") {
      const sameTrackClips = clips
        .filter(c => c.trackId === selected.trackId && !c.disabled)
        .sort((a, b) => a.startTime - b.startTime);
      const selIdx = sameTrackClips.findIndex(c => c.id === selected.id);
      const prevClip = selIdx > 0 ? sameTrackClips[selIdx - 1] : null;
      const outVid = prevClip ? deckVideoRefs.current[prevClip.id] : null;
      if (prevClip && outVid) {
        const transDur = Math.max(0.15, selected.transitionDuration || 0.6);
        const elapsedSeq = Math.max(0, sequenceTime - selected.startTime);
        const inTransitionWindow = elapsedSeq >= -0.05 && elapsedSeq <= transDur + 0.08;
        const prevEnd = prevClip.trimEnd > prevClip.trimStart ? prevClip.trimEnd : prevClip.duration || 5;
        const prevTargetTime = Math.max(prevClip.trimStart, prevEnd - Math.max(0.04, transDur - elapsedSeq));
        if (inTransitionWindow) {
          if (!outVid.muted) outVid.muted = true;
          if (outVid.readyState >= 1 && Math.abs(outVid.currentTime - prevTargetTime) > 0.25) {
            try { outVid.currentTime = prevTargetTime; } catch { /* ignore */ }
          }
          if (playing && outVid.paused && outVid.readyState >= 1) void outVid.play().catch(() => undefined);
          if (!playing && !outVid.paused) outVid.pause();
        } else if (!outVid.paused) {
          outVid.pause();
        }
      }
    }
    if (blurBg && canvasBackdrop.mode === "blur") {
      if (blurBg.readyState >= 1 && Math.abs(blurBg.currentTime - localTime) > auxTol) {
        try { blurBg.currentTime = localTime; } catch { /* ignore */ }
      }
      if (Math.abs(blurBg.playbackRate - video.playbackRate) > 0.01) blurBg.playbackRate = video.playbackRate;
      if (playing && !selected.reversed && blurBg.paused) void blurBg.play().catch(() => undefined);
      if ((!playing || selected.reversed) && !blurBg.paused) blurBg.pause();
    }
    if (abRaw && compareGrade) {
      if (abRaw.readyState >= 1 && Math.abs(abRaw.currentTime - localTime) > auxTol) {
        try { abRaw.currentTime = localTime; } catch { /* ignore */ }
      }
      if (Math.abs(abRaw.playbackRate - video.playbackRate) > 0.01) abRaw.playbackRate = video.playbackRate;
      if (playing && !selected.reversed && abRaw.paused) void abRaw.play().catch(() => undefined);
      if ((!playing || selected.reversed) && !abRaw.paused) abRaw.pause();
    }
  }, [selected, selectedId, sequenceTime, playing, canvasBackdrop.mode, compareGrade]);

  const primaryMusic = musicTracks[0] ?? null;

  useEffect(() => {
    const anyAudioSolo = trackState.a1Solo || trackState.a2Solo || trackState.a3Solo;
    for (const track of musicTracks) {
      const asset = assets.find(item => item.id === track.assetId);
      const audio = track.id === primaryMusic?.id ? musicAudioRef.current : musicAudioRefs.current[track.id];
      if (!audio || !asset?.url) continue;
      if(monitorRef.current){try{monitorRef.current.connectAudio(audio);}catch{setMeterPartial(true);}monitorRef.current.prune();}
      const lane=track.trackId??"A2";
      const laneSolo=lane==="A1"?trackState.a1Solo:lane==="A2"?trackState.a2Solo:trackState.a3Solo;
      const laneMute=lane==="A1"?trackState.a1Muted:lane==="A2"?trackState.a2Muted:trackState.a3Muted;
      const shouldMute=masterMuted||track.muted||laneMute||(anyAudioSolo&&!laneSolo);
      if (audio.muted !== shouldMute) audio.muted = shouldMute;
      const localTime = Math.max(0, sequenceTime - track.startTime);
      let fadeGain = 1;
      const fi = track.fadeIn ?? 0;
      const fo = track.fadeOut ?? 0;
      if (fi > 0.01 && localTime < fi) fadeGain = Math.min(fadeGain, Math.max(0, localTime / fi));
      if (fo > 0.01 && track.duration - localTime < fo) fadeGain = Math.min(fadeGain, Math.max(0, (track.duration - localTime) / fo));
      const baseVol = track.duckOnSpeech ? track.volume * 0.35 : track.volume;
      const targetVol = Math.min(1, Math.max(0, baseVol * fadeGain));
      if (Math.abs(audio.volume - targetVol) > 0.01) audio.volume = targetVol;
      const targetRate = Math.min(4, Math.max(0.25, playbackRate));
      if (Math.abs(audio.playbackRate - targetRate) > 0.01) audio.playbackRate = targetRate;
      const endTime = track.startTime + track.duration;
      if (sequenceTime < track.startTime || sequenceTime >= endTime || !playing) {
        if (!audio.paused) audio.pause();
        continue;
      }
      if (Math.abs(audio.currentTime - localTime) > 0.38) {
        try { audio.currentTime = localTime; } catch { /* ignore */ }
      }
      if (audio.paused) void audio.play().catch(() => undefined);
    }
  }, [musicTracks, assets, sequenceTime, playing, playbackRate, masterMuted, trackState.a1Solo, trackState.a2Solo, trackState.a3Solo, trackState.a1Muted, trackState.a2Muted, trackState.a3Muted, primaryMusic?.id]);

  const primaryMusicAsset = primaryMusic
    ? assets.find(a => a.id === primaryMusic.assetId) ?? null
    : null;

  const commit = useCallback(
    (next: TimelineClip[], nextSelected = selectedId, label = "Unsaved changes") => {
      setClips(next);
      setSelectedId(nextSelected);
      setDirty(true);
      setStatus(label);
    },
    [clips, selectedId]
  );

  const undo = useCallback(() => {
    if(!past.length||!historyRef.current)return;
    const previous=past[past.length-1],current=historyRef.current;
    skipHistory.current=true;setFuture(f=>[current,...f].slice(0,50));setPast(p=>p.slice(0,-1));restoreEditorDocument(previous,assets);
    setDirty(true);setStatus("Undo applied");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[past,assets]);
  const redo = useCallback(() => {
    if(!future.length||!historyRef.current)return;
    const next=future[0],current=historyRef.current;
    skipHistory.current=true;setPast(p=>[...p,current].slice(-50));setFuture(f=>f.slice(1));restoreEditorDocument(next,assets);
    setDirty(true);setStatus("Redo applied");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[future,assets]);

  function addVideoClip(asset: EditorAsset) {
    const targetTrack = !trackState.v1Locked ? "V1" : !trackState.v2Locked ? "V2" : !trackState.v3Locked ? "V3" : null;
    if (!asset.url || !targetTrack) return;
    const appendAt = computeTrackAppendTime(clips, targetTrack);
    const clip: TimelineClip = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      trackId: targetTrack,
      startTime: appendAt,
      name: asset.name,
      url: resolveMediaUrl(asset.id, asset.url),
      trimStart: 0,
      trimEnd: 5,
      duration: 5,
      speed: 1,
      speedCurve: "normal",
      reversed: false,
      transitionIn: "none",
      transitionDuration: 0.6,
      animation: { ...DEFAULT_CLIP_ANIMATION },
      mask: { ...DEFAULT_CLIP_MASK },
      crop: { ...DEFAULT_CLIP_CROP },
      transform: { ...DEFAULT_TRANSFORM },
      chromaKey: { ...DEFAULT_CHROMA_KEY },
      keyframes: { ...DEFAULT_KEYFRAMES },
      color: { ...DEFAULT_COLOR_GRADE },
      effects: { ...DEFAULT_CLIP_EFFECTS },
      audio: { ...DEFAULT_CLIP_AUDIO }
    };
    commit([...clips, clip], clip.id, `Added ${asset.name} to ${targetTrack}`);
    if (!playingRef.current) {
      setSequencePlayhead(appendAt);
      setClipTime(0);
    }
  }

  async function addPipOverlayClip(asset: EditorAsset) {
    if (!asset.url || trackState.v2Locked) return;
    const probedDuration = await probeVideoDuration(asset.url);
    const clip: TimelineClip = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      trackId: "V2",
      startTime: Number(sequenceTime.toFixed(2)),
      name: `${asset.name} (PIP)`,
      url: asset.url,
      trimStart: 0,
      trimEnd: probedDuration > 0 ? Number(probedDuration.toFixed(2)) : 0,
      duration: probedDuration,
      speed: 1,
      speedCurve: "normal",
      reversed: false,
      transitionIn: "zoom-in",
      transitionDuration: 0.35,
      animation: { ...DEFAULT_CLIP_ANIMATION, in: "zoom-in", inDuration: 0.35 },
      mask: { ...DEFAULT_CLIP_MASK, kind: "rectangle", scale: 95, feather: 12 },
      crop: { ...DEFAULT_CLIP_CROP },
      transform: { ...DEFAULT_TRANSFORM, scale: 38, x: 28, y: 24 },
      chromaKey: { ...DEFAULT_CHROMA_KEY },
      keyframes: { ...DEFAULT_KEYFRAMES },
      color: { ...DEFAULT_COLOR_GRADE },
      effects: { ...DEFAULT_CLIP_EFFECTS },
      audio: { ...DEFAULT_CLIP_AUDIO, muted: true }
    };
    commit([...clips, clip], clip.id, `Added Picture-in-Picture overlay "${asset.name}" on V2`);
  }

  function handleAddKeyframeAtPlayhead(easing: KeyframeEasing) {
    if (!selected) return;
    const elapsed = Math.max(0, Number(((clipTime - selected.trimStart) / (selected.speed || 1)).toFixed(2)));
    const existing = (selected.keyframes.points ?? []).slice();
    const nearIdx = existing.findIndex(pt => Math.abs(pt.time - elapsed) <= 0.08);
    const point: KeyframePoint = {
      id: nearIdx >= 0 ? existing[nearIdx].id : crypto.randomUUID(),
      time: elapsed,
      scale: selected.transform.scale,
      x: selected.transform.x,
      y: selected.transform.y,
      rotation: selected.transform.rotation,
      opacity: selected.transform.opacity,
      easing
    };
    if (nearIdx >= 0) existing[nearIdx] = point;
    else existing.push(point);
    existing.sort((a, b) => a.time - b.time);
    updateSelectedClip({
      keyframes: { ...selected.keyframes, enabled: true, points: existing }
    });
    setStatus(`Stamped keyframe at ${elapsed.toFixed(2)}s (${existing.length} total)`);
  }

  function handleDeleteKeyframe(id: string) {
    if (!selected) return;
    const nextPts = (selected.keyframes.points ?? []).filter(pt => pt.id !== id);
    updateSelectedClip({
      keyframes: { ...selected.keyframes, enabled: nextPts.length > 0, points: nextPts }
    });
    setStatus("Removed keyframe");
  }

  function handleClearKeyframes() {
    if (!selected) return;
    updateSelectedClip({
      keyframes: { ...DEFAULT_KEYFRAMES, enabled: false, points: [] }
    });
    setStatus("Cleared all clip keyframes");
  }

  function handleSeekToClipOffset(offsetSec: number) {
    if (!selected) return;
    seekToSequenceTime(selected.startTime + Math.max(0, offsetSec));
  }

  async function persistGeneratedMedia(id:string,blob:Blob,name:string){
    localAudioBlobs.current.set(id,{blob,name});
    if(pendingMedia.current.has(id))return;
    pendingMedia.current.add(id);
    let objectPath:string|undefined;
    const db=createClient();
    try {
      objectPath=projectId+"/"+crypto.randomUUID()+"-"+name.replace(/[^a-zA-Z0-9._-]/g,"-").slice(-120);
      const mediaType=blob.type.startsWith("video/")?"video":blob.type.startsWith("image/")?"image":"audio";
      const {error:uploadError}=await db.storage.from("project-media").upload(objectPath,blob,{contentType:blob.type||"application/octet-stream",upsert:false});
      if(uploadError)throw Error(uploadError.message);
      const {data,error}=await db.from("media_assets").insert({project_id:projectId,uploaded_by:userId,bucket_id:"project-media",object_path:objectPath,original_filename:name,media_type:mediaType,mime_type:blob.type,size_bytes:blob.size}).select("id").single();
      if(error||!data){await db.storage.from("project-media").remove([objectPath]);throw Error(error?.message??"Media record failed");}
      const nextId=data.id;
      setAssets(prev=>prev.map(a=>a.id===id?{...a,id:nextId}:a));
      setMusicTracks(prev=>prev.map(t=>t.assetId===id?{...t,assetId:nextId}:t));
      setClips(prev=>prev.map(c=>c.assetId===id?{...c,assetId:nextId}:c));
      setOverlays(prev=>prev.map(o=>o.assetId===id?{...o,assetId:nextId}:o));
      localAudioBlobs.current.delete(id);setDirty(true);setStatus("Media synchronized: "+name);
      // Older undo entries may refer to a temporary ID; reset history on media identity changes.
      setPast([]);setFuture([]);skipHistory.current=true;
    }catch(e){setStatus("Media not synchronized: "+name+" — "+String(e));}
    finally{pendingMedia.current.delete(id);}
  }
  function retryLocalMedia(){for(const [id,item] of localAudioBlobs.current)void persistGeneratedMedia(id,item.blob,item.name);}

  function addBuiltInSfx(kind: BuiltinSfxKind) {
    const preset = BUILTIN_SFX_PRESETS.find(p => p.id === kind) ?? BUILTIN_SFX_PRESETS[0];
    const { blob, duration } = synthesizeSfxWav(kind);
    const url = URL.createObjectURL(blob);
    const sfxAssetId = `sfx-${kind}-${crypto.randomUUID().slice(0, 8)}`;
    const asset: EditorAsset = {
      id: sfxAssetId,
      name: `${preset.name}.wav`,
      type: "audio",
      mimeType: "audio/wav",
      sizeBytes: blob.size,
      url
    };
    setAssets(prev => [asset, ...prev]);
    void persistGeneratedMedia(sfxAssetId,blob,asset.name);
    const track: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId: sfxAssetId,
      name: preset.name,
      trackId: musicTracks.some(t => (t.trackId ?? "A2") === "A2") ? "A3" : "A2",
      startTime: Number(sequenceTime.toFixed(2)),
      duration,
      volume: 0.72,
      duckOnSpeech: false,
      muted: false
    };
    setMusicTracks(prev => [...prev, track]);
    setDirty(true);
    setStatus(`Generated SFX "${preset.name}" at ${formatTimecode(sequenceTime, fps)}`);
  }

  // ── DRIX PRO AUTO & CREATIVE HANDLERS ───────────────────────────────────
  function handleAddDrixSticker(def: DrixStickerDef) {
    const start = Number(sequenceTime.toFixed(2));
    const end = Number(Math.max(start + 4, Math.min(sequenceDuration || start + 6, start + 4.5)).toFixed(2));
    const item: StickerLayer = {
      id: crypto.randomUUID(),
      stickerId: def.id,
      label: def.label,
      glyph: def.glyph,
      iconKind: def.iconKind,
      badgeText: def.badgeText,
      bgColor: def.bgColor,
      textColor: def.textColor,
      x: 50,
      y: def.badgeText ? 76 : 32,
      scale: 100,
      rotation: 0,
      opacity: 100,
      animation: def.defaultAnimation,
      startTime: start,
      endTime: end
    };
    setStickers(prev => [...prev, item]);
    setSelectedCanvasItem({ kind: "sticker", id: item.id });
    setDirty(true);
    setStatus(`Added sticker "${def.label}" on stage`);
  }

  function handlePreviewDrixSfx(sfxId: DrixSfxId) {
    const wavBytes = generateDrixSfxWav(sfxId);
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    void audio.play().catch(() => URL.revokeObjectURL(url));
  }

  function handleAddDrixSfxToTimeline(sfxId: DrixSfxId, label: string, durationSec: number) {
    const wavBytes = generateDrixSfxWav(sfxId);
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const sfxAssetId = `drix-sfx-${sfxId}-${crypto.randomUUID().slice(0, 8)}`;
    const asset: EditorAsset = {
      id: sfxAssetId,
      name: `${label}.wav`,
      type: "audio",
      mimeType: "audio/wav",
      sizeBytes: blob.size,
      url
    };
    setAssets(prev => [asset, ...prev]);
    void persistGeneratedMedia(sfxAssetId,blob,asset.name);
    const track: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId: sfxAssetId,
      name: label,
      trackId: musicTracks.some(t => (t.trackId ?? "A2") === "A2") ? "A3" : "A2",
      startTime: Number(sequenceTime.toFixed(2)),
      duration: durationSec,
      volume: 0.78,
      duckOnSpeech: false,
      muted: false
    };
    setMusicTracks(prev => [...prev, track]);
    setDirty(true);
    setStatus(`Added DRIX Sound FX "${label}" at ${formatTimecode(sequenceTime, fps)}`);
  }

  function handleApplyTransitionToAll(kind: TransitionKind, duration: number) {
    if (!clips.length) return;
    const next = clips.map((c, idx) =>
      idx === 0 ? { ...c, transitionDuration: duration } : { ...c, transitionIn: kind, transitionDuration: duration }
    );
    commit(next, selectedId, `Applied "${kind}" (${duration.toFixed(1)}s) to all clips`);
  }

  function sampleSelectedVideoPixels(): ImageData | null {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;
    try {
      const c = document.createElement("canvas");
      c.width = 160;
      c.height = 90;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, c.width, c.height);
      return ctx.getImageData(0, 0, c.width, c.height);
    } catch {
      return null;
    }
  }

  function monitorMetrics(){
    const pixels=sampleSelectedVideoPixels();if(!pixels)return null;
    let sum=0,squares=0;const data=pixels.data,n=data.length/4;
    for(let i=0;i<data.length;i+=4){const x=(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722)/255;sum+=x;squares+=x*x;}
    const meanLuma=sum/n;return {meanLuma,contrast:Math.sqrt(Math.max(0,squares/n-meanLuma*meanLuma))};
  }
  function captureGrade(){const metrics=monitorMetrics();if(!metrics){setStatus("No readable source frame. Cannot capture grade.");return;}setGradeReference(metrics);setStatus("Captured sampled luma/contrast reference.");}
  function matchGrade(){if(!selected||!gradeReference||isTrackLocked(selected.trackId))return;const metrics=monitorMetrics();if(!metrics){setStatus("No readable target frame.");return;}const delta=suggestGradeMatch(gradeReference,metrics);
    updateSelectedClip({color:{...selected.color,exposure:Math.max(-100,Math.min(100,selected.color.exposure+delta.exposure)),contrast:Math.max(-100,Math.min(100,selected.color.contrast+delta.contrast)),preset:"Sampled match"}});setStatus("Applied sampled luma/contrast match; review grade.");
  }
  async function syncAngles(refId:string,targetId:string){
    const ref=clips.find(c=>c.id===refId),target=clips.find(c=>c.id===targetId);
    if(!ref||!target||ref.trackId===target.trackId||ref.speed!==1||target.speed!==1||ref.reversed||target.reversed||ref.speedCurve!=="normal"||target.speedCurve!=="normal")throw Error("Use two forward, constant-speed sources on different video tracks.");
    const ctx=new AudioContext();
    try{
      async function envelope(clip:TimelineClip){
        const asset=assets.find(a=>a.id===clip.assetId);if(!asset?.sizeBytes||asset.sizeBytes>60*1024*1024||clip.duration>180)throw Error("Audio alignment supports known files up to 60 MB / 3 minutes.");
        const response=await fetch(clip.url,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error("Source could not be downloaded.");
        const buffer=await response.arrayBuffer();if(buffer.byteLength>60*1024*1024)throw Error("Source too large.");
        const decoded=await ctx.decodeAudioData(buffer);
        return audioEnvelope(decoded.getChannelData(0).subarray(0,Math.min(decoded.length,decoded.sampleRate*90)),decoded.sampleRate);
      }
      const a=await envelope(ref),b=await envelope(target),result=estimateAngleOffset(a,b);
      if(!result)throw Error("No unambiguous shared audio pattern; align these angles manually.");
      return result;
    }finally{void ctx.close();}
  }
  function applyAngleSync(refId:string,targetId:string,offset:number){
    const ref=clips.find(c=>c.id===refId),target=clips.find(c=>c.id===targetId);
    if(!ref||!target||isTrackLocked(target.trackId)||ref.trackId===target.trackId||ref.speed!==1||target.speed!==1||ref.reversed||target.reversed)return;
    const start=Math.round((ref.startTime-ref.trimStart+offset+target.trimStart)*fps)/fps;
    if(start<0){setStatus("Alignment would start before the sequence. Adjust reference placement first.");return;}
    const end=start+getClipSequenceLength(target);
    if(clips.some(c=>c.id!==target.id&&c.trackId===target.trackId&&start<c.startTime+getClipSequenceLength(c)-.001&&end>c.startTime+.001)){setStatus("Alignment would overlap another clip on the target track.");return;}
    commit(clips.map(c=>c.id===targetId?{...c,startTime:start}:c),targetId,"Applied reviewed camera synchronization");
  }
  function splitCueBoundaries(cue:CaptionCue){
    const locks={V1:trackState.v1Locked,V2:trackState.v2Locked,V3:trackState.v3Locked};
    const first=splitAllClipsAtTimestamp(clips,cue.start,locks,()=>crypto.randomUUID());
    const second=splitAllClipsAtTimestamp(first.clips,cue.end,locks,()=>crypto.randomUUID());
    if(!first.splitCount&&!second.splitCount){setStatus("No unlocked video intersects cue boundaries.");return;}
    commit(second.clips,selectedId,"Split at caption boundaries without deleting media");
  }
  function runPilot(action:PilotAction){
    if(action.kind==="review"){setInspectorTab("pro");return;}
    if(action.kind==="seek")seekToSequenceTime(action.time);
    if(action.kind==="marker")handleTimelineAddMarkerAt(action.time);
    if(action.kind==="split")handleTimelineSplitAllAt(action.time);
  }
  function addOpaquePrivacy(){
    setMosaicBoxes(prev=>[...prev,{id:crypto.randomUUID(),label:"Opaque privacy cover",x:50,y:50,width:25,height:25,strength:24,mode:"solid",startTime:0,endTime:Math.max(.1,sequenceDuration)}]);setDirty(true);setStatus("Added opaque privacy cover. Adjust area and verify the final output.");
  }
  async function requestProxy(assetId:string,sourceDuration:number){
    const response=await fetch("/api/editor/proxy/jobs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectId,assetId,sourceDuration})});
    const result=await response.json();if(!response.ok)throw Error(result.error??"Proxy creation failed.");
    return result;
  }
  async function createReviewProxy(){
    if(!selected||proxyBusy||proxyBatchRef.current)return;setProxyBusy(true);
    try{await requestProxy(selected.assetId,selected.duration);setStatus("Full-source editing proxy requested. Turn on proxy editing when it is ready.");}
    catch(error){setStatus(String(error));}finally{setProxyBusy(false);}
  }
  const proxyBatchCandidates=useMemo(()=>planProxyBatch(clips.filter(c=>/^[0-9a-f-]{36}$/i.test(c.assetId)),new Set(Object.entries(proxyEntries).filter(([,p])=>["queued","running","succeeded"].includes(p.status)).map(([id])=>id))),[clips,proxyEntries]);
  async function queueProxyBatch(){
    if(proxyBusy||proxyBatchRef.current||!proxyBatchCandidates.length)return;
    if(!window.confirm("Queue up to "+proxyBatchCandidates.length+" full-source proxies? Render seconds count against the project allowance."))return;
    proxyBatchRef.current=true;setProxyBusy(true);let queued=0,failed=0;
    try{
      for(const candidate of proxyBatchCandidates){
        if(!proxyBatchRef.current)break;
        setProxyBatchProgress("Requesting "+(queued+failed+1)+" / "+proxyBatchCandidates.length);
        try{await requestProxy(candidate.assetId,candidate.sourceDuration);queued++;}
        catch(error){failed++;setStatus("Proxy batch source failed: "+String(error));}
      }
      setProxyBatchProgress(queued+" accepted · "+failed+" failed · "+(proxyBatchCandidates.length-queued-failed)+" not requested");
      setStatus("Proxy batch finished requesting sources. Jobs may still be queued; originals remain available.");
    }finally{proxyBatchRef.current=false;setProxyBusy(false);}
  }

  function handleAutoColorEnhance() {
    if (!selected) return;
    const pixels = sampleSelectedVideoPixels();
    if(!pixels){setStatus("Cannot sample the current frame. No grade was applied.");return;}
    const autoGrade = analyzeAutoColorFromPixels(pixels.data, pixels.width, pixels.height);
    updateSelectedClip({ color: autoGrade });
    setStatus(
      `Applied sampled colour grade (Exp ${autoGrade.exposure > 0 ? "+" : ""}${autoGrade.exposure}, Con ${autoGrade.contrast > 0 ? "+" : ""}${autoGrade.contrast}, Sat ${autoGrade.saturation > 0 ? "+" : ""}${autoGrade.saturation})`
    );
  }

  function handleAutoReframe(targetAspect: AspectRatio) {
    if (!selected) return;
    const pixels = sampleSelectedVideoPixels();
    if(!pixels){setStatus("Cannot sample the current frame. Reframing was not applied.");return;}
    const reframe = analyzeAutoReframeFromPixels(pixels.data, pixels.width, pixels.height);
    setAspectRatio(targetAspect);
    updateSelectedClip({
      transform: {
        ...selected.transform,
        x: targetAspect === "16:9" ? 0 : reframe.xPct,
        y: targetAspect === "16:9" ? 0 : reframe.yPct,
        scale: targetAspect === "16:9" ? 100 : reframe.recommendedScale
      }
    });
    if (targetAspect !== "16:9") {
      setCanvasBackdrop(prev => ({ ...prev, mode: "blur" }));
    }
    setDirty(true);
    setStatus(`Auto Reframed to ${targetAspect} (estimated focal point at X:${reframe.xPct}%, Y:${reframe.yPct}%)`);
  }

  async function handleAutoBeatDetect() {
    const sourceUrl = primaryMusicAsset?.url || selected?.url;
    if (!sourceUrl) return;
    setAnalyzingBeats(true);
    setStatus("Analyzing audio transients for Auto Beat Sync…");
    try {
      const resp = await fetch(sourceUrl);
      const arr = await resp.arrayBuffer();
      const ctx = new AudioContext();
      try {
        const decoded = await ctx.decodeAudioData(arr);
        const channel = decoded.getChannelData(0);
        const res = detectAudioBeatsFromSamples(channel, decoded.sampleRate, { sensitivity: 1.45, minGapSec: 0.35 });
        setDetectedBeats(res.beats);
        setEstimatedBpm(res.estimatedBpm);
        if (res.beats.length > 0) {
          const beatMarks: TimelineMarker[] = res.beats.slice(0, 60).map((t, i) => ({
            id: `beat-${i}-${Date.now()}`,
            time: t,
            label: `Beat ${i + 1}`,
            color: "teal"
          }));
          setMarkers(prev => [...prev.filter(m => !m.label.startsWith("Beat ")), ...beatMarks]);
          setDirty(true);
          setStatus(`Detected ${res.beats.length} audio transients (${res.estimatedBpm?Math.round(res.estimatedBpm)+" estimated BPM":"tempo unknown"})`);
        } else {
          setStatus("No strong rhythmic beats found in this audio track.");
        }
      } finally {
        void ctx.close();
      }
    } catch (err) {
      setStatus(`Auto Beat Sync error: ${err instanceof Error ? err.message : "Could not decode audio"}`);
    } finally {
      setAnalyzingBeats(false);
    }
  }

  function handleAutoCutToBeats() {
    if (!selected || detectedBeats.length === 0) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    if (idx === -1) return;
    const clipEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 10;
    const innerBeats = detectedBeats.filter(b => b > selected.trimStart + 0.35 && b < clipEnd - 0.35).slice(0, 24);
    if (!innerBeats.length) {
      setStatus("No detected beats fall inside the selected clip's trimmed range.");
      return;
    }
    const boundaries = [selected.trimStart, ...innerBeats, clipEnd];
    const beatTrans: TransitionKind[] = ["dip-to-white", "zoom-in", "whip-pan-left", "camera-shake", "burn-flash"];
    let cursor = selected.startTime;
    const segments: TimelineClip[] = boundaries.slice(0, -1).map((s, i) => {
      const e = boundaries[i + 1];
      const seg: TimelineClip = {
        ...selected,
        id: i === 0 ? selected.id : crypto.randomUUID(),
        startTime: Number(cursor.toFixed(3)),
        trimStart: Number(s.toFixed(3)),
        trimEnd: Number(e.toFixed(3)),
        name: `${selected.name} · Beat ${i + 1}`,
        transitionIn: i === 0 ? selected.transitionIn : beatTrans[i % beatTrans.length],
        transitionDuration: 0.3
      };
      cursor += Math.max(0.1, (e - s) / (selected.speed || 1));
      return seg;
    });
    const next = [...clips];
    next.splice(idx, 1, ...segments);
    commit(next, segments[0].id, `Auto-cut clip into ${segments.length} beat-synced segments`);
  }

  function handleAutoVelocity() {
    if (!selected) return;
    updateSelectedClip({
      speedCurve: "velocity",
      transitionIn: selected.transitionIn === "none" ? "dip-to-white" : selected.transitionIn,
      transitionDuration: 0.3
    });
    setStatus(`Applied preset speed curve to ${selected.name}`);
  }

  function handleAutoCutout() {
    if (!selected) return;
    updateSelectedClip({
      chromaKey: {
        ...selected.chromaKey,
        enabled: true,
        mode: "smart-auto",
        similarity: 0.24,
        blend: 0.14,
        spillSuppression: 0.55
      }
    });
    if (canvasBackdrop.mode === "black") {
      setCanvasBackdrop(prev => ({
        ...prev,
        mode: "photo",
        photoUrl: prev.photoUrl || STUDIO_TEMPLATE_PHOTOS[0]?.src
      }));
    }
    setStatus("Color-based background key enabled — pick any studio backdrop in Canvas!");
  }

  function handleAutoDynamicZoom() {
    if (!clips.length) return;
    const next = clips.map((c, idx) => ({
      ...c,
      keyframes: {
        enabled: true,
        endScale: idx % 2 === 0 ? 112 : 100,
        endX: 0,
        endY: 0
      },
      transform: {
        ...c.transform,
        scale: idx % 2 === 0 ? 100 : 112
      }
    }));
    commit(next, selectedId, `Applied DRIX Dynamic Zoom across ${clips.length} clip(s)`);
  }

  function handleAutoVoiceEnhance() {
    if (!selected) return;
    updateSelectedClip({
      audio: {
        ...selected.audio,
        voiceEffect: "studio-mic",
        reduceNoise: true,
        normalizeLoudness: true,
        volume: Math.min(2, Math.max(1.12, selected.audio.volume))
      }
    });
    setStatus("Applied Studio Mic Voice Enhance + Noise Reduction + Auto Loudness");
  }

  function handleSplitViralCaptions() {
    if (!captions.length) return;
    const chunked = splitCaptionsIntoViralChunks(captions, 3);
    setCaptions(chunked);
    setCaptionStyle(s => ({ ...s, preset: "hormozi-pop", karaokeWordHighlight: true, uppercase: true }));
    setDirty(true);
    setStatus(`Split captions into ${chunked.length} DRIX 3-word punch cues`);
  }

  function handleAutoViralEdit() {
    if (!clips.length) return;
    const pixels = sampleSelectedVideoPixels();
    if(!pixels){setStatus("Cannot sample the current frame. No grade was applied.");return;}
    const autoGrade = analyzeAutoColorFromPixels(pixels.data, pixels.width, pixels.height);
    const viralTransitions: TransitionKind[] = ["whip-pan-left", "zoom-in", "dip-to-white", "burn-flash", "camera-shake"];
    const next = clips.map((c, idx) => ({
      ...c,
      color: autoGrade,
      transitionIn: idx === 0 ? c.transitionIn : viralTransitions[idx % viralTransitions.length],
      transitionDuration: 0.35,
      keyframes: {
        enabled: true,
        endScale: idx % 2 === 0 ? 111 : 100,
        endX: 0,
        endY: 0
      },
      transform: {
        ...c.transform,
        scale: idx % 2 === 0 ? 100 : 111
      },
      audio: {
        ...c.audio,
        voiceEffect: "studio-mic" as VoiceEffectPreset,
        reduceNoise: true,
        normalizeLoudness: true
      }
    }));
    if (captions.length > 0) {
      setCaptions(splitCaptionsIntoViralChunks(captions, 3));
    }
    setCaptionStyle(s => ({ ...s, preset: "hormozi-pop", karaokeWordHighlight: true, uppercase: true }));
    commit(next, selectedId, "Applied 1-Click DRIX Studio Polish (Color + Dynamic Zoom + Transitions + Studio Voice + Bold Captions)");
  }

  function addPresetTextLayer(preset: {
    text: string;
    subtitle?: string;
    style: TextLayer["style"];
    y: number;
    fontSize: number;
    fontFamily?: string;
    textEffect?: DrixTextEffect;
    uppercase?: boolean;
    color: string;
    bgColor: string;
    bgOpacity: number;
    strokeColor: string;
    strokeWidth: number;
    animation: TextLayer["animation"];
  }) {
    const startTime = Number(Math.max(0, sequenceTime).toFixed(2));
    const endTime = Number(Math.max(startTime + 4, sequenceDuration || 6).toFixed(2));
    const next: TextLayer = {
      id: crypto.randomUUID(),
      text: preset.text,
      subtitle: preset.subtitle,
      style: preset.style,
      x: 50,
      y: preset.y,
      scale: 100,
      fontSize: preset.fontSize,
      fontFamily: preset.fontFamily || "'Montserrat', sans-serif",
      textEffect: preset.textEffect || "none",
      uppercase: preset.uppercase,
      color: preset.color,
      bgColor: preset.bgColor,
      bgOpacity: preset.bgOpacity,
      strokeColor: preset.strokeColor,
      strokeWidth: preset.strokeWidth,
      animation: preset.animation,
      startTime,
      endTime,
      opacity: 100
    };
    setTextLayers(prev => [...prev, next]);
    setSelectedCanvasItem({ kind: "text", id: next.id });
    setInspectorTab("overlay");
    setDirty(true);
    setStatus(`Added "${preset.text}" onto canvas`);
  }

  function addVideoTemplateOverlay(tpl: LiveGraphicTemplate) {
    const startTime = Number(Math.max(0, sequenceTime).toFixed(2));
    const endTime = Number(Math.max(startTime + 5, Math.min(sequenceDuration || 8, startTime + 6)).toFixed(2));
    const item: VideoTemplateOverlay = {
      id: crypto.randomUUID(),
      template: { ...tpl, customLayers: tpl.customLayers ? [...tpl.customLayers] : [] },
      startTime,
      endTime,
      opacity: 100
    };
    setTemplateOverlays(prev => [...prev, item]);
    setSelectedCanvasItem({ kind: "template", id: item.id });
    setInspectorTab("overlay");
    setDirty(true);
    setStatus(`Applied template "${tpl.name}" to timeline (${startTime.toFixed(1)}s – ${endTime.toFixed(1)}s)`);
  }

  function addCanvasShapeElement(preset: {
    kind: CanvasShape["kind"];
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
    accent: string;
    textColor: string;
    borderRadius: number;
  }) {
    const startTime = Number(Math.max(0, sequenceTime).toFixed(2));
    const endTime = Number(Math.max(startTime + 5, sequenceDuration || 8).toFixed(2));
    const shape: CanvasShape = {
      id: crypto.randomUUID(),
      ...preset,
      opacity: 96,
      startTime,
      endTime
    };
    setCanvasShapes(prev => [...prev, shape]);
    setSelectedCanvasItem({ kind: "shape", id: shape.id });
    setInspectorTab("overlay");
    setDirty(true);
    setStatus(`Added canvas element "${preset.label || preset.kind}"`);
  }

  function addMusicClip(asset: EditorAsset) {
    if (!asset.url) return;
    const next: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      name: asset.name,
      trackId: musicTracks.some(track => (track.trackId ?? "A2") === "A2") ? "A3" : "A2",
      startTime: 0,
      duration: Math.max(15, sequenceDuration || 30),
      volume: 0.45,
      duckOnSpeech: true,
      muted: false
    };
    setMusicTracks(prev => [next, ...prev.slice(0, 2)]);
    setDirty(true);
    setStatus(`Added ${asset.name} to A2`);
  }

  function attachLogoOverlay(asset: EditorAsset) {
    if (!asset.url || trackState.v2Locked) return;
    if(overlays.length>=12){setStatus("Maximum of 12 image layers reached.");return;}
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
    setOverlayIndex(overlays.length);
    setOverlays(prev=>[...prev,layer]);
    setInspectorTab("overlay");
    setDirty(true);
    setStatus(`Attached ${asset.name} to V2`);
  }

  function isTrackLocked(trackId: TimelineClip["trackId"]): boolean {
    return trackId === "V1" ? trackState.v1Locked : trackId === "V2" ? trackState.v2Locked : trackState.v3Locked;
  }

  function updateSelectedClip(patch: Partial<TimelineClip>) {
    if (!selected || isTrackLocked(selected.trackId)) return;
    setClips(prev => prev.map(c => (c.id === selected.id ? { ...c, ...patch } : c)));
    setDirty(true);
  }

  function trimClipById(clipId: string, field: "trimStart" | "trimEnd", value: number) {
    if (isTrackLocked(clips.find(c => c.id === clipId)?.trackId ?? "V1")) return;
    setClips(prev =>
      prev.map(c => {
        if (c.id !== clipId) return c;
        const maxDur = c.duration || (c.id === selected?.id ? clipDuration : Number.MAX_SAFE_INTEGER);
        const clamped = Math.max(0, Math.min(maxDur, value));
        if (field === "trimStart") {
          return { ...c, trimStart: Number(Math.min(clamped, Math.max(0, c.trimEnd - 0.15)).toFixed(2)) };
        }
        return { ...c, trimEnd: Number(Math.max(clamped, c.trimStart + 0.15).toFixed(2)) };
      })
    );
    setDirty(true);
  }

  function startEdgeDrag(
    e: React.MouseEvent,
    clip: TimelineClip,
    edge: "trimStart" | "trimEnd"
  ) {
    e.stopPropagation();
    if (isTrackLocked(clip.trackId)) return;
    const startX = e.clientX;
    const initialVal = edge === "trimStart" ? clip.trimStart : clip.trimEnd;
    const secPerPx = Math.max(0.02, sequenceDuration / Math.max(300, 680 * timelineZoom));

    const onMove = (moveEvt: MouseEvent) => {
      const deltaSec = (moveEvt.clientX - startX) * secPerPx;
      trimClipById(clip.id, edge, initialVal + deltaSec);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      setStatus("Trim handle updated");
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function startClipMove(e: React.MouseEvent, clip: TimelineClip) {
    if ((e.target as HTMLElement).closest("[data-trim-handle]")) return;
    const initialLane = (e.currentTarget as HTMLElement).closest<HTMLElement>("[data-video-track]");
    const initialTrack = (initialLane?.dataset.videoTrack || clip.trackId) as "V1" | "V2" | "V3";
    const initiallyLocked = initialTrack === "V1" ? trackState.v1Locked : initialTrack === "V2" ? trackState.v2Locked : trackState.v3Locked;
    if (initiallyLocked) return;
    e.preventDefault();
    const originalClips = clips;
    let changed = false;
    let finalTrack = initialTrack;
    const onMove = (moveEvt: MouseEvent) => {
      const target = document.elementFromPoint(moveEvt.clientX, moveEvt.clientY);
      const lane = target?.closest<HTMLElement>("[data-video-track]");
      const track = (lane?.dataset.videoTrack || initialTrack) as "V1" | "V2" | "V3";
      const locked = track === "V1" ? trackState.v1Locked : track === "V2" ? trackState.v2Locked : trackState.v3Locked;
      if (locked) return;
      const rect = (lane || initialLane)?.getBoundingClientRect();
      if (!rect) return;
      const raw = Math.max(0, Math.min(sequenceDuration, ((moveEvt.clientX - rect.left) / Math.max(1, rect.width)) * sequenceDuration));
      const candidates = snapEnabled
        ? originalClips.filter(c => c.id !== clip.id && c.trackId === track)
            .flatMap(c => [c.startTime, c.startTime + Math.max(0, (c.trimEnd - c.trimStart) / (c.speed || 1))])
        : [];
      const nearest = candidates.reduce<number | null>((best, point) =>
        best === null || Math.abs(point - raw) < Math.abs(best - raw) ? point : best, null);
      const nextStart = nearest !== null && Math.abs(nearest - raw) < 0.18 ? nearest : raw;
      finalTrack = track;
      changed = true;
      setClips(current => current.map(c => c.id === clip.id ? { ...c, trackId: track, startTime: nextStart } : c));
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (changed) {
        setDirty(true);
        setStatus(`Moved ${clip.name} to ${finalTrack}`);
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function splitAtPlayhead() {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const cut = videoRef.current?.currentTime ?? clipTime;
    if (cut <= selected.trimStart + 0.1 || cut >= selected.trimEnd - 0.1) {
      setStatus("Move playhead inside the selected clip to split.");
      return;
    }
    const idx = clips.findIndex(c => c.id === selected.id);
    const left: TimelineClip = { ...selected, id: crypto.randomUUID(), trimEnd: Number(cut.toFixed(2)) };
    const leftDuration = (cut - selected.trimStart) / (selected.speed || 1);
    const right: TimelineClip = {
      ...selected, id: crypto.randomUUID(), trimStart: Number(cut.toFixed(2)),
      startTime: selected.startTime + leftDuration
    };
    const next = [...clips];
    next.splice(idx, 1, left, right);
    commit(next, right.id, "Split clip at playhead");
  }

  async function analyzeSelectedScenes() {
    if (!selected || sceneScanBusy) return;
    setSceneScanBusy(true);
    setSceneScanError("");
    setSceneAnalysis(null);
    setSceneAnalysisClipId(selected.id);
    setStatus("Analyzing video frames for scene changes…");
    try {
      const result = await detectVideoScenes(selected.url, { sampleInterval: 0.5, threshold: 0.42, minSceneDuration: 1.2 });
      setSceneAnalysis(result);
      const measuredLuma = result.samples.length ? result.samples.reduce((sum, frame) => sum + frame.meanLuma, 0) / result.samples.length : 0;
      const measuredContrast = result.samples.length ? result.samples.reduce((sum, frame) => sum + frame.contrast, 0) / result.samples.length : 0;
      const report = analyzeEditorialIntelligence({
        frames: result.samples,
        captions: captions.map(cue => ({ start: cue.start, end: cue.end, text: cue.text })),
        clips: [{
          id: selected.id,
          name: selected.name,
          startTime: selected.startTime,
          duration: Math.max(0, (selected.trimEnd - selected.trimStart) / (selected.speed || 1)),
          meanLuma: measuredLuma,
          contrast: measuredContrast
        }]
      });
      setIntelligenceReport(report);
      setStatus(`DRIX Scene Scan complete · ${result.cuts.length} candidate cuts found`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Scene analysis failed.";
      setSceneScanError(message);
      setStatus("Scene analysis could not complete");
    } finally {
      setSceneScanBusy(false);
    }
  }

  function splitSelectedAtDetectedScenes() {
    if (!selected || !sceneAnalysis || sceneAnalysisClipId !== selected.id || isTrackLocked(selected.trackId)) return;
    const cuts = sceneAnalysis.cuts
      .filter(time => time > selected.trimStart + 0.12 && time < selected.trimEnd - 0.12)
      .sort((a, b) => a - b);
    if (!cuts.length) {
      setStatus("No usable scene boundaries were detected inside this clip.");
      return;
    }
    const boundaries = [selected.trimStart, ...cuts, selected.trimEnd];
    const segments: TimelineClip[] = boundaries.slice(0, -1).map((start, index) => ({
      ...selected,
      id: crypto.randomUUID(),
      trimStart: Number(start.toFixed(3)),
      trimEnd: Number(boundaries[index + 1].toFixed(3)),
      startTime: Number((selected.startTime + (start - selected.trimStart) / (selected.speed || 1)).toFixed(3))
    }));
    const selectedIndex = clips.findIndex(clip => clip.id === selected.id);
    if (selectedIndex < 0) return;
    const next = [...clips];
    next.splice(selectedIndex, 1, ...segments);
    commit(next, segments[0]?.id ?? selected.id, `Split ${selected.name} at ${cuts.length} detected scene changes`);
  }

  function applyCenterCropReframe() {
    if (!selected || !videoRef.current || isTrackLocked(selected.trackId)) return;
    const sourceAspect = videoRef.current.videoWidth / Math.max(1, videoRef.current.videoHeight);
    const targetDimensions: Record<AspectRatio, number> = {
      "16:9": 16 / 9,
      "9:16": 9 / 16,
      "4:5": 4 / 5,
      "1:1": 1
    };
    const targetAspect = targetDimensions[reframeTarget];
    const cropScale = Math.min(400, Math.max(100, (sourceAspect > targetAspect
      ? sourceAspect / targetAspect
      : targetAspect / sourceAspect) * 100));
    updateSelectedClip({
      transform: { ...selected.transform, scale: Number(cropScale.toFixed(1)) }
    });
    setAspectRatio(reframeTarget);
    setDirty(true);
    setStatus(`Applied centered ${reframeTarget} crop to ${selected.name}; adjust position for subject framing.`);
  }

  function cutSelectedAngleToProgram() {
    if (!selected || selected.disabled||selected.matteColor||selected.trackId === "V1" || isTrackLocked("V1") || isTrackLocked(selected.trackId)) return;
    const unsafe=(c:TimelineClip)=>c.reversed||c.speedCurve!=="normal"||c.keyframes?.enabled||c.stabilization?.enabled||c.cameraTrack?.enabled||c.transitionIn!=="none"||c.audio.fadeIn>0||c.audio.fadeOut>0||c.animation.in!=="none"||c.animation.out!=="none"||c.animation.combo!=="none";
    if(unsafe(selected)){setStatus("Camera cut requires a constant-speed angle without clip-relative animation or tracking.");return;}
    const angleDuration = Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1));
    const angleEnd = selected.startTime + angleDuration;
    if (sequenceTime < selected.startTime || sequenceTime >= angleEnd - 0.05) {
      setStatus("Move the playhead inside the selected V2/V3 camera angle before cutting it to V1.");
      return;
    }
    const currentProgram = clips.find(clip => {
      if (clip.trackId !== "V1"||clip.disabled) return false;
      const end = clip.startTime + Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
      return sequenceTime >= clip.startTime && sequenceTime < end;
    });
    const nextProgramStart = clips
      .filter(clip => clip.trackId === "V1" && clip.startTime > sequenceTime)
      .reduce<number | null>((nearest, clip) => nearest === null || clip.startTime < nearest ? clip.startTime : nearest, null);
    const programEnd = currentProgram
      ? currentProgram.startTime + Math.max(0.1, (currentProgram.trimEnd - currentProgram.trimStart) / (currentProgram.speed || 1))
      : nextProgramStart ?? angleEnd;
    const switchEnd = Math.min(angleEnd, programEnd);
    if (switchEnd <= sequenceTime + 0.05) {
      setStatus("The selected camera angle has no usable duration at the playhead.");
      return;
    }
    if(currentProgram&&unsafe(currentProgram)){setStatus("Camera cut requires a constant-speed program clip without clip-relative animation or tracking.");return;}
    if(clips.some(c=>c.id!==selected.id&&c.id!==currentProgram?.id&&intersectsRange(c,sequenceTime,switchEnd))){setStatus("Another active video layer would obscure this camera cut. Split, move or disable that overlapping layer first.");return;}
    const next = clips.filter(clip => clip.id !== currentProgram?.id&&clip.id!==selected.id);
    next.push(...removeAngleInterval(selected,sequenceTime,switchEnd,()=>crypto.randomUUID()));
    if (currentProgram && sequenceTime > currentProgram.startTime + .000001) {
      const beforeSourceEnd = currentProgram.trimStart + (sequenceTime - currentProgram.startTime) * (currentProgram.speed || 1);
      next.push({ ...currentProgram, id: crypto.randomUUID(), trimEnd: Number(beforeSourceEnd.toFixed(3)) });
    }
    const angleSourceStart = selected.trimStart + (sequenceTime - selected.startTime) * (selected.speed || 1);
    const angleSourceEnd = angleSourceStart + (switchEnd - sequenceTime) * (selected.speed || 1);
    const programAngle: TimelineClip = {
      ...selected,
      id: crypto.randomUUID(),
      trackId: "V1",
      name: `${selected.name} · Camera cut`,
      startTime: Number(sequenceTime.toFixed(3)),
      trimStart: Number(angleSourceStart.toFixed(3)),
      trimEnd: Number(Math.min(selected.trimEnd, angleSourceEnd).toFixed(3))
    };
    next.push(programAngle);
    if (currentProgram && switchEnd < programEnd - .000001) {
      const remainderSourceStart = currentProgram.trimStart + (switchEnd - currentProgram.startTime) * (currentProgram.speed || 1);
      next.push({
        ...currentProgram,
        id: crypto.randomUUID(),
        startTime: Number(switchEnd.toFixed(3)),
        trimStart: Number(remainderSourceStart.toFixed(3))
      });
    }
    commit(next, programAngle.id, `Cut ${selected.name} to the V1 program at ${formatTimecode(sequenceTime, fps)}`);
  }

  function duplicateSelected() {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    const copy: TimelineClip = {
      ...selected,
      id: crypto.randomUUID(),
      startTime: selected.startTime + Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1)),
      name: `${selected.name} (copy)`
    };
    const next = [...clips];
    next.splice(idx + 1, 0, copy);
    commit(next, copy.id, "Duplicated clip");
  }

  function removeSelected() {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    const next: TimelineClip[] = rippleDeletePlacement(
      clips.map(c => ({
        ...c,
        sourceDuration: c.duration,
        duration: Math.max(0.1, (c.trimEnd - c.trimStart) / (c.speed || 1))
      })),
      selected.id
    ).map(({ sourceDuration, ...clip }) => ({ ...clip, duration: sourceDuration }));
    commit(next, next[Math.min(idx, next.length - 1)]?.id ?? "", "Ripple deleted clip");
  }

  function moveSelected(dir: -1 | 1) {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    const dest = idx + dir;
    if (dest < 0 || dest >= clips.length) return;
    const next = [...clips];
    [next[idx], next[dest]] = [next[dest], next[idx]];
    commit(next, selected.id, "Reordered clips");
  }

  function slipSelectedSource(frames: number) {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const delta = frames / fps;
    const sourceEnd = selected.duration > 0 ? selected.duration : selected.trimEnd;
    const nextIn = selected.trimStart + delta;
    const nextOut = selected.trimEnd + delta;
    if (nextIn < 0 || nextOut > sourceEnd || nextOut - nextIn < 0.1) {
      setStatus("Slip edit reached the source media boundary.");
      return;
    }
    commit(clips.map(clip => clip.id === selected.id
      ? { ...clip, trimStart: Number(nextIn.toFixed(4)), trimEnd: Number(nextOut.toFixed(4)) }
      : clip), selected.id, `Slipped source by ${frames} frames; timeline placement unchanged`);
    const nextLocalTime = Math.max(nextIn, Math.min(nextOut, clipTime + delta));
    setClipTime(nextLocalTime);
    if (videoRef.current) videoRef.current.currentTime = nextLocalTime;
  }

  function rollSelectedEdit(frames: number) {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const ordered = clips.filter(clip => clip.trackId === selected.trackId)
      .slice().sort((a, b) => a.startTime - b.startTime);
    const index = ordered.findIndex(clip => clip.id === selected.id);
    const nextClip = ordered[index + 1];
    if (!nextClip || isTrackLocked(nextClip.trackId)) {
      setStatus("Roll edit needs an adjacent following clip on the same unlocked track.");
      return;
    }
    const selectedSpeed = Math.max(0.01, selected.speed || 1);
    const nextSpeed = Math.max(0.01, nextClip.speed || 1);
    const selectedEnd = selected.startTime + (selected.trimEnd - selected.trimStart) / selectedSpeed;
    const nextDelta = frames / fps;
    const tolerance = Math.max(0.08, 1 / fps);
    if (Math.abs(nextClip.startTime - selectedEnd) > tolerance) {
      setStatus("Roll edit requires two adjacent clips with no gap or overlap.");
      return;
    }
    const sourceDelta = nextDelta * selectedSpeed;
    const followingSourceDelta = nextDelta * nextSpeed;
    const selectedSourceEnd = selected.duration > 0 ? selected.duration : selected.trimEnd;
    if (selected.trimEnd + sourceDelta > selectedSourceEnd ||
        nextClip.trimStart + followingSourceDelta < 0 ||
        nextClip.trimEnd - (nextClip.trimStart + followingSourceDelta) < 0.1 ||
        selected.trimEnd + sourceDelta - selected.trimStart < 0.1) {
      setStatus("Roll edit reached a source-media boundary.");
      return;
    }
    const next = clips.map(clip => {
      if (clip.id === selected.id) {
        return { ...clip, trimEnd: Number((clip.trimEnd + sourceDelta).toFixed(4)) };
      }
      if (clip.id === nextClip.id) {
        return {
          ...clip,
          startTime: Number((clip.startTime + nextDelta).toFixed(4)),
          trimStart: Number((clip.trimStart + followingSourceDelta).toFixed(4))
        };
      }
      return clip;
    });
    commit(next, selected.id, `Rolled edit by ${frames} frame${Math.abs(frames) === 1 ? "" : "s"}; sequence end preserved`);
  }

  function dropClipOnTrack(e: React.DragEvent<HTMLDivElement>, trackId: "V1" | "V2" | "V3") {
    e.preventDefault();
    const clipId = e.dataTransfer.getData("text/plain");
    if (!clipId) return;
    const locked = trackId === "V1" ? trackState.v1Locked : trackId === "V2" ? trackState.v2Locked : trackState.v3Locked;
    if (locked) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const proposedStart = ratio * sequenceDuration;
    const placements = clips.map(clip => ({
      ...clip,
      sourceDuration: clip.duration,
      duration: Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1))
    }));
    const moved = moveTimelinePlacement(placements, clipId, { trackId, startTime: proposedStart }, snapEnabled ? 0.18 : 0);
    if (moved === placements) return;
    setClips(moved.map(({ sourceDuration, ...clip }) => ({ ...clip, duration: sourceDuration })));
    setSelectedId(clipId);
    setDirty(true);
    setStatus(`Moved clip to ${trackId}`);
  }

  function reorderClip(sourceId: string, targetId: string) {
    if (trackState.v1Locked || sourceId === targetId) return;
    const sourceIndex = clips.findIndex(c => c.id === sourceId);
    const targetIndex = clips.findIndex(c => c.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const next = [...clips];
    const [moved] = next.splice(sourceIndex, 1);
    const insertAt = next.findIndex(c => c.id === targetId);
    if (insertAt < 0) return;
    next.splice(insertAt, 0, moved);
    commit(next, sourceId, `Moved ${moved.name}`);
  }

  function dropAudioClipOnTrack(e: React.DragEvent<HTMLDivElement>, trackId: "A2" | "A3") {
    e.preventDefault();
    const trackKey = e.dataTransfer.getData("text/plain");
    if (!trackKey.startsWith("audio:")) return;
    const clipId = trackKey.slice("audio:".length);
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const proposed = ratio * sequenceDuration;
    const candidates = snapEnabled
      ? musicTracks.filter(track => track.id !== clipId && (track.trackId ?? "A2") === trackId)
          .flatMap(track => [track.startTime, track.startTime + track.duration])
      : [];
    const nearest = candidates.reduce<number | null>((best, point) =>
      best === null || Math.abs(point - proposed) < Math.abs(best - proposed) ? point : best, null);
    const startTime = Math.max(0, nearest !== null && Math.abs(nearest - proposed) < 0.18 ? nearest : proposed);
    setMusicTracks(current => current.map(track => track.id === clipId ? { ...track, trackId, startTime } : track));
    setDirty(true);
    setStatus(`Moved audio clip to ${trackId}`);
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
    setStatus(`Marker ${marker.label} added`);
  }

  function insertFreezeFrame() {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const t = Number((videoRef.current?.currentTime ?? clipTime).toFixed(2));
    const idx = clips.findIndex(c => c.id === selected.id);
    const freeze: TimelineClip = {
      ...selected,
      id: crypto.randomUUID(),
      name: `${selected.name} · Freeze`,
      trimStart: t,
      trimEnd: Number(Math.min(selected.duration || t + 0.4, t + 0.35).toFixed(2)),
      speed: 0.25,
      audio: { ...selected.audio, muted: true }
    };
    const next = [...clips];
    next.splice(idx + 1, 0, freeze);
    commit(next, freeze.id, "Inserted freeze-frame beat");
  }

  function saveVersionSnapshot() {
    if (!clips.length) return;
    const snap: TimelineVersionSnapshot = {
      id: crypto.randomUUID(),
      label: `v${versions.length + 1} · ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      createdAt: new Date().toISOString(),
      clipCount: clips.length,
      document: editorDocument,
      clips: clips.map(c => ({
        assetId: c.assetId,
        trimStart: c.trimStart,
        trimEnd: c.trimEnd,
        label: c.name
      }))
    };
    setVersions(prev => [snap, ...prev].slice(0, 12));
    setDirty(true);
    setStatus(`Saved version snapshot ${snap.label}`);
  }

  function restoreVersion(snap: TimelineVersionSnapshot) {
    if(snap.document){restoreEditorDocument(snap.document,assets);setDirty(true);setStatus("Restored full project snapshot "+snap.label);return;}
    if(!window.confirm("This legacy snapshot contains clip trims only. Restore it without other clip settings?"))return;
    const assetMap = new Map(assets.map(a => [a.id, a]));
    let restoreCursor = 0;
    const restored: TimelineClip[] = snap.clips.flatMap((c, idx) => {
      const a = assetMap.get(c.assetId);
      if (!a?.url) return [];
      return [
        {
          id: `${a.id}-v-${idx}-${Date.now()}`,
          assetId: a.id,
          trackId: "V1" as const,
          startTime: restoreCursor,
          name: c.label || a.name,
          url: a.url,
          trimStart: c.trimStart,
          trimEnd: c.trimEnd,
          duration: Math.max(c.trimEnd, 0),
          speed: 1,
          speedCurve: "normal" as const,
          reversed: false,
          transitionIn: "none" as const,
          transitionDuration: 0.6,
          animation: { ...DEFAULT_CLIP_ANIMATION },
          mask: { ...DEFAULT_CLIP_MASK },
          crop: { ...DEFAULT_CLIP_CROP },
          transform: { ...DEFAULT_TRANSFORM },
          chromaKey: { ...DEFAULT_CHROMA_KEY },
          keyframes: { ...DEFAULT_KEYFRAMES },
          color: { ...DEFAULT_COLOR_GRADE },
          effects: { ...DEFAULT_CLIP_EFFECTS },
          audio: { ...DEFAULT_CLIP_AUDIO }
        }
      ].map(clip => {
        restoreCursor += Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
        return clip;
      });
    });
    if (restored.length) {
      commit(restored, restored[0].id, `Restored snapshot ${snap.label}`);
    }
  }

  function applyCaptionTemplateOpts(opts?: Partial<AutoCaptionOptions>) {
    if (!opts?.preset) return;
    const styleDef = DRIX_CAPTION_STYLES.find(s => s.id === opts.preset);
    if (!styleDef) return;
    setCaptionStyle(s => ({
      ...s,
      preset: styleDef.id,
      highlightColor: styleDef.highlightColor,
      uppercase: opts.uppercase ?? styleDef.uppercase,
      karaokeWordHighlight: opts.karaokeHighlight ?? styleDef.karaoke,
      background: styleDef.bgColor !== "transparent"
    }));
  }

  function handleAppendDictatedCues(cues: CaptionCue[], opts: AutoCaptionOptions) {
    applyCaptionTemplateOpts(opts);
    let processed = cues;
    if (opts.removeFillers) processed = cleanCaptionFillerWords(processed);
    if (opts.maxWordsPerCue > 0) processed = splitCaptionsIntoViralChunks(processed, opts.maxWordsPerCue);
    setCaptions(prev => (opts.clearExisting ? processed : [...prev, ...processed].sort((a, b) => a.start - b.start)));
    setDirty(true);
    setInspectorTab("captions");
    setStatus(`Added ${processed.length} live-dictated caption cue(s).`);
  }

  async function runOfflineAudioCaptions(opts?: Partial<AutoCaptionOptions>, fallbackReason?: string) {
    if (!selected?.url) return;
    if(!opts?.scriptText?.trim()){setCaptionModalFeedback("Speech transcription is unavailable. Supply a script for estimated timing, or retry transcription.");setStatus("No captions were generated; existing captions preserved.");return;}
    const targetUrl =
      opts?.source === "audio" && primaryMusicAsset?.url ? primaryMusicAsset.url : selected.url;
    let segments: Array<{ start: number; end: number }> = [];
    try {
      const analysis = await analyzeClipAudio(targetUrl, {
        thresholdDb: -36,
        minSilenceSec: 0.45
      });
      const music=opts?.source==="audio"?primaryMusic:null;
      const start=music?0:selected.trimStart, end=music?music.duration:selected.trimEnd, origin=music?music.startTime:selected.startTime, speed=music?1:(selected.speed||1);
      segments=analysis.keptSegments.map(s=>({start:origin+(Math.max(start,s.start)-start)/speed,end:origin+(Math.min(end,s.end)-start)/speed})).filter(s=>s.end>s.start);
    } catch {
      setStatus("Audio could not be analyzed. Existing captions preserved.");return;
    }
    let built = alignScriptToSpeechSegments(segments, opts?.scriptText, opts?.maxWordsPerCue ?? 3);
    if(!built.length){setStatus("No script alignment could be produced. Existing captions preserved.");return;}
    if (opts?.removeFillers) built = cleanCaptionFillerWords(built);
    setCaptions(prev => (opts?.clearExisting === false ? [...prev, ...built].sort((a, b) => a.start - b.start) : built));
    setDirty(true);
    setInspectorTab("captions");
    setAutoCaptionsOpen(false);
    setStatus(
      fallbackReason
        ? `Cloud speech unavailable (${fallbackReason}) — aligned ${built.length} script cues with estimated timing. Review before export.`
        : `Estimated timing for ${built.length} supplied-script cues; review before export.`
    );
  }

  async function runCloudTranscribe(opts?: Partial<AutoCaptionOptions>) {
    if (!selected) return;
    setTranscribing(true);
    setCaptionModalFeedback("");
    applyCaptionTemplateOpts(opts);
    setStatus("Preparing audio for DRIX STUDIO Auto Captions…");
    try {
      if (opts?.mode === "local-script") {
        await runOfflineAudioCaptions(opts);
        return;
      }
      let targetAssetId = selected.assetId;
      let targetUrl = resolveMediaUrl(selected.assetId, selected.url);
      let segTrimStart = selected.trimStart;
      let segTrimEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 0;
      let timelineStart=selected.startTime,transcriptSpeed=selected.speed||1;
      if (opts?.source === "audio") {
        const voiceTrack = musicTracks.find(t => (t.trackId ?? "A2") === "A2") ?? musicTracks[0];
        if (voiceTrack?.assetId) {
          targetAssetId = voiceTrack.assetId;
          const voiceAsset = assets.find(a => a.id === voiceTrack.assetId);
          if (voiceAsset?.url) {
            targetUrl = resolveMediaUrl(voiceTrack.assetId, voiceAsset.url);
            segTrimStart = 0;
            segTrimEnd = voiceTrack.duration || 0;timelineStart=voiceTrack.startTime;transcriptSpeed=1;
          }
        }
      }
      const clipDurSec=Math.max(1,Math.ceil(segTrimEnd-segTrimStart));
      const langParam = opts?.language && opts.language !== "auto" ? opts.language : "";

      // Step 1: Extract compact 16 kHz mono WAV (~32 KB/sec) so even large 4K MP4s or instant local clips transcribe fast!
      let compactWav: Blob | null = null;
      if (targetUrl) {
        compactWav = await extractCompactWavForTranscription(targetUrl, segTrimStart, segTrimEnd);
      }

      const sendTranscribeRequest = async (): Promise<Response> => {
        if (compactWav) {
          setStatus("Transcribing speech via DRIX STUDIO Speech-to-Text…");
          const fd = new FormData();
          fd.append("file", compactWav, "clip-speech-16k.wav");
          fd.append("projectId", projectId);
          if (targetAssetId) fd.append("assetId", targetAssetId);
          fd.append("durationSeconds", String(clipDurSec));
          if (langParam) fd.append("language", langParam);
          return fetch("/api/transcribe", {
            method: "POST",
            body: fd,
            credentials: "same-origin"
          });
        }
        setStatus("Transcribing cloud media via DRIX STUDIO Speech-to-Text…");
        return fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            projectId,
            assetId: targetAssetId,
            durationSeconds: clipDurSec,
            ...(langParam ? { language: langParam } : {})
          })
        });
      };

      let res: Response;
      try {
        res = await sendTranscribeRequest();
      } catch {
        // Retry once cleanly in case of transient connection hiccup
        await new Promise(r => window.setTimeout(r, 450));
        res = await sendTranscribeRequest();
      }

      let json: { captions?: CaptionCue[]; provider?: string; error?: string } = {};
      try {
        json = (await res.json()) as { captions?: CaptionCue[]; provider?: string; error?: string };
      } catch {
        json = { error: `Server returned HTTP ${res.status}` };
      }
      if (!res.ok) {
        const errText = json.error || `HTTP ${res.status}`;
        setCaptionModalFeedback(errText);
        // Automatic local Web Audio speech-timing fallback so editing is never blocked
        await runOfflineAudioCaptions(opts, errText);
        return;
      }
      // When compactWav was sliced from segTrimStart, returned timestamps already start at 0 relative to trimStart!
      const rawCaptions = (json.captions??[]).filter(c=>compactWav?c.start<segTrimEnd-segTrimStart&&c.end>0:c.start<segTrimEnd&&c.end>segTrimStart);
      const clipSpeed = Math.max(0.1, transcriptSpeed);
      const mapClipTimeToSeq = (t: number) => {
        const span=segTrimEnd-segTrimStart;
        const rel=Math.max(0,Math.min(span,compactWav?t:t-segTrimStart));
        return Number((timelineStart+rel/clipSpeed).toFixed(3));
      };
      let imported = rawCaptions.map(c => {
        const mappedStart = mapClipTimeToSeq(c.start);
        const mappedEnd = Math.max(mappedStart + 0.14, mapClipTimeToSeq(c.end));
        const mappedWords = Array.isArray(c.words) && c.words.length > 0
          ? c.words.map(w => {
              const ws = mapClipTimeToSeq(w.start);
              const we = Math.max(ws + 0.04, mapClipTimeToSeq(w.end));
              return { word: w.word, start: ws, end: Number(we.toFixed(3)) };
            })
          : undefined;
        return {
          ...c,
          start: mappedWords ? mappedWords[0].start : mappedStart,
          end: mappedWords ? Math.max(mappedWords[0].start + 0.12, mappedWords[mappedWords.length - 1].end) : Number(mappedEnd.toFixed(3)),
          ...(mappedWords ? { words: mappedWords } : {})
        };
      });
      if (opts?.removeFillers) {
        imported = cleanCaptionFillerWords(imported);
      }
      if (opts?.maxWordsPerCue && opts.maxWordsPerCue > 0) {
        imported = splitCaptionsIntoViralChunks(imported, opts.maxWordsPerCue);
      }
      if (imported.length === 0) {
        await runOfflineAudioCaptions(opts, "no spoken dialogue detected in audio track");
        return;
      }
      setCaptions(prev => (opts?.clearExisting === false ? [...prev, ...imported].sort((a, b) => a.start - b.start) : imported));
      setDirty(true);
      setAutoCaptionsOpen(false);
      setInspectorTab("captions");
      setStatus(`Generated ${imported.length} caption cues (review accuracy) via ${json.provider || "DRIX STUDIO Speech-to-Text"}.`);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "Transcription request failed.";
      const friendlyMsg =
        /failed to fetch/i.test(rawMsg)
          ? "Could not reach the local transcription API — make sure DRIX Studio server is running, or use Audio / Script Sync."
          : rawMsg;
      setCaptionModalFeedback(friendlyMsg);
      await runOfflineAudioCaptions(opts, friendlyMsg);
    } finally {
      setTranscribing(false);
    }
  }

  async function sampleClipFramesForOptical(
    url: string,
    startSec: number,
    endSec: number,
    sampleCount: number,
    onProg: (pct: number) => void
  ): Promise<SampledVideoFrame[]> {
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve();
        }
      }, 4000);
      const ok = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve();
      };
      v.addEventListener("loadeddata", ok, { once: true });
      v.addEventListener("canplay", ok, { once: true });
      v.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(new Error("Could not load clip for optical frame analysis."));
      };
      v.load();
    });
    const w = 96;
    const h = 54;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];
    const maxDur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : Math.max(4, endSec);
    const span = Math.max(0.2, (endSec > startSec ? Math.min(endSec, maxDur) : maxDur) - startSec);
    const n = Math.max(6, Math.min(28, sampleCount));
    const frames: SampledVideoFrame[] = [];
    for (let i = 0; i < n; i++) {
      const rel = (i / Math.max(1, n - 1)) * span;
      const target = Math.max(0, Math.min(maxDur - 0.02, startSec + rel));
      if (Math.abs(v.currentTime - target) >= 0.025 || v.readyState < 2) {
        await new Promise<void>(resolve => {
          let doneFlag = false;
          const finish = () => {
            if (doneFlag) return;
            doneFlag = true;
            window.clearTimeout(to);
            v.removeEventListener("seeked", finish);
            resolve();
          };
          const to = window.setTimeout(finish, 1100);
          v.addEventListener("seeked", finish, { once: true });
          try {
            v.currentTime = target;
          } catch {
            finish();
          }
        });
      }
      try {
        ctx.drawImage(v, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        frames.push({ time: rel, width: w, height: h, rgba: new Uint8ClampedArray(data) });
      } catch {
        // Fallback synthetic luma sample if CORS blocks pixel read
        frames.push({ time: rel, width: w, height: h, rgba: new Uint8ClampedArray(w * h * 4) });
      }
      onProg(Math.round(((i + 1) / n) * 100));
    }
    v.removeAttribute("src");
    v.load();
    return frames;
  }

  function captureCurrentFramePreview(): string | undefined {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return undefined;
    try {
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 180;
      const ctx = c.getContext("2d");
      if (!ctx) return undefined;
      ctx.drawImage(video, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.72);
    } catch {
      return undefined;
    }
  }

  async function handleRunStabilize(strength: StabilizationStrength) {
    if (!selected?.url) return;
    if (strength === "off") {
      updateSelectedClip({ stabilization: { enabled: false, strength: "off", zoomScale: 1, maxShakePx: 0, samples: [] } });
      setStatus("Optical stabilization disabled.");
      return;
    }
    setStabTrackBusy(true);
    setStabTrackProgress(4);
    try {
      const clipEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 6;
      const frames = await sampleClipFramesForOptical(selected.url, selected.trimStart, clipEnd, 24, setStabTrackProgress);
      const stab = analyzeVideoStabilization(frames, strength);
      updateSelectedClip({ stabilization: stab });
      setStatus(`Estimated stabilization for "${selected.name}" (${strength}, ${stab.samples.length} frames, ${stab.zoomScale.toFixed(2)}× safety crop).`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not stabilize clip.");
    } finally {
      setStabTrackBusy(false);
    }
  }

  async function handleRunCameraTrack(opts: {
    targetX: number;
    targetY: number;
    mode: "lock-camera" | "attach-overlay";
    attachedItemKind?: "text" | "sticker";
    attachedItemId?: string;
  }) {
    if (!selected?.url) return;
    setStabTrackBusy(true);
    setStabTrackProgress(4);
    try {
      const clipEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 6;
      const frames = await sampleClipFramesForOptical(selected.url, selected.trimStart, clipEnd, 24, setStabTrackProgress);
      const points = analyzeCameraTracking(frames, opts.targetX, opts.targetY);
      const track: ClipCameraTrack = {
        enabled: true,
        mode: opts.mode,
        targetX: opts.targetX,
        targetY: opts.targetY,
        attachedItemKind: opts.attachedItemKind,
        attachedItemId: opts.attachedItemId,
        points
      };
      updateSelectedClip({ cameraTrack: track });
      setStatus(
        opts.mode === "lock-camera"
          ? `Estimated patch tracking across ${points.length} tracked frames.`
          : `Pinned graphic to tracked target across ${points.length} frames.`
      );
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Camera tracking failed.");
    } finally {
      setStabTrackBusy(false);
    }
  }

  async function handleSmartClipper() {
    if (!selected?.url || isTrackLocked(selected.trackId)) {
      setStatus("Select an unlocked video clip on V1 to run Smart Clipper.");
      return;
    }
    setAnalyzingAudio(true);
    setStatus("Smart Clipper scanning dialogue pauses & highlights…");
    try {
      const result = await analyzeClipAudio(selected.url, {
        thresholdDb: silenceThresholdDb,
        minSilenceSec
      });
      setSilenceAnalysis(result);
      const kept=result.keptSegments.map(seg=>({start:Math.max(seg.start,selected.trimStart),end:Math.min(seg.end,selected.trimEnd)})).filter(seg=>seg.end-seg.start>.05);
      if (result.removedPauses.length > 0 && kept.length > 0) {
        if(selected.reversed||selected.speedCurve!=="normal"){setStatus("Smart Clipper requires forward, constant-speed footage.");return;}
        const removed=(selected.trimEnd-selected.trimStart)-kept.reduce((a,b)=>a+b.end-b.start,0);
        if(removed<=.05||!window.confirm(`Remove approximately ${removed.toFixed(1)} seconds of detected silence from the selected trim? Other tracks will not ripple. You can undo this edit.`)){setStatus("Smart Clipper: no changes applied.");return;}
        const idx = clips.findIndex(c => c.id === selected.id);
        let cursor = selected.startTime;
        const segments: TimelineClip[] = kept.map((seg, i) => {
          const item: TimelineClip = {
            ...selected,
            id: i === 0 ? selected.id : crypto.randomUUID(),
            name: `${selected.name} · Clip ${i + 1}`,
            startTime: Number(cursor.toFixed(3)),
            trimStart: Number(seg.start.toFixed(2)),
            trimEnd: Number(seg.end.toFixed(2))
          };
          cursor += Math.max(0.1, (item.trimEnd - item.trimStart) / (item.speed || 1));
          return item;
        });
        const next = [...clips];
        next.splice(idx, 1, ...segments);
        commit(next, segments[0]?.id ?? selected.id, `Smart Clipper removed approximately ${removed.toFixed(1)}s of silence within the selected trim.`);
      } else {
        setInspectorTab("autocut");
        setStatus("No dead pauses found at current threshold — adjust threshold in Studio Tools or run Scene Split.");
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Smart Clipper could not analyze clip audio.");
    } finally {
      setAnalyzingAudio(false);
    }
  }

  function handleInsertGeneratedAudio(
    wavBytes: Uint8Array,
    label: string,
    durationSec: number,
    lane: "A2" | "A3"
  ) {
    const assetId = `drix-gen-audio-${crypto.randomUUID().slice(0, 8)}`;
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const asset: EditorAsset = {
      id: assetId,
      name: `${label}.wav`,
      type: "audio",
      mimeType: "audio/wav",
      sizeBytes: wavBytes.byteLength,
      url
    };
    setAssets(prev => [asset, ...prev]);
    void persistGeneratedMedia(assetId,blob,asset.name);
    const track: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId,
      name: label,
      trackId: lane,
      startTime: Number(sequenceTime.toFixed(2)),
      duration: durationSec,
      volume: lane === "A2" ? 0.55 : 0.85,
      duckOnSpeech: lane === "A2",
      muted: false
    };
    setMusicTracks(prev => [...prev, track]);
    setDirty(true);
    setStatus(`Generated "${label}" (${durationSec}s) on ${lane} at ${formatTimecode(sequenceTime, fps)}.`);
  }

  function handleTogglePlayheadKeyframe() {
    if (!selected) return;
    const elapsed = Number(Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1)).toFixed(2));
    const existing = (selected.keyframes.points ?? []).find(pt => Math.abs(pt.time - elapsed) < 0.08);
    if (existing) {
      handleDeleteKeyframe(existing.id);
    } else {
      handleAddKeyframeAtPlayhead("ease-in-out");
    }
  }

  // ── 20+ PRO NLE WORKFLOW HANDLERS ─────────────────────────────────────────
  function handleTrimStartToPlayhead() {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const clipEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 10;
    if (clipTime <= selected.trimStart + 0.05 || clipTime >= clipEnd - 0.1) return;
    const deltaSeq = (clipTime - selected.trimStart) / (selected.speed || 1);
    const next = clips.map(c => {
      if (c.id === selected.id) {
        return { ...c, trimStart: Number(clipTime.toFixed(2)) };
      }
      if (c.trackId === selected.trackId && c.startTime > selected.startTime) {
        return { ...c, startTime: Number(Math.max(0, c.startTime - deltaSeq).toFixed(3)) };
      }
      return c;
    });
    commit(next, selected.id, `Ripple-trimmed clip start to ${formatTimecode(clipTime, fps)} (Q)`);
  }

  function handleTrimEndToPlayhead() {
    if (!selected || isTrackLocked(selected.trackId)) return;
    const clipEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 10;
    if (clipTime <= selected.trimStart + 0.1 || clipTime >= clipEnd - 0.05) return;
    const deltaSeq = (clipEnd - clipTime) / (selected.speed || 1);
    const next = clips.map(c => {
      if (c.id === selected.id) {
        return { ...c, trimEnd: Number(clipTime.toFixed(2)) };
      }
      if (c.trackId === selected.trackId && c.startTime > selected.startTime) {
        return { ...c, startTime: Number(Math.max(0, c.startTime - deltaSeq).toFixed(3)) };
      }
      return c;
    });
    commit(next, selected.id, `Ripple-trimmed clip end to ${formatTimecode(clipTime, fps)} (W)`);
  }

  function handleRippleDeleteSelected() {
    if (!selected || isTrackLocked(selected.trackId)) return;
    handleTimelineRippleDeleteClip(selected.id);
  }

  // ── FLEXIBLE PRO TIMELINE HANDLERS (GRAB, SWAP, TRANSITIONS, RIGHT-CLICK DELETE) ──
  function handleTimelineDeleteClip(clipId: string) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    let remaining = clips.filter(c => c.id !== clipId);
    if (magneticMode && target.trackId === "V1") {
      remaining = packTrackSequentially(remaining, "V1");
    }
    const nextSel = selectedId === clipId ? remaining[0]?.id ?? "" : selectedId;
    commit(remaining, nextSel, `Deleted "${target.name}"`);
  }

  function handleTimelineRippleDeleteClip(clipId: string) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    const remaining = rippleDeletePlacement(
      clips.map(c => ({
        ...c,
        duration: getClipSequenceLength(c)
      })),
      clipId
    ).map(item => {
      const orig = clips.find(c => c.id === item.id)!;
      return { ...orig, startTime: item.startTime };
    });
    const nextSel = selectedId === clipId ? remaining[0]?.id ?? "" : selectedId;
    commit(remaining, nextSel, `Ripple-deleted "${target.name}" and closed gap`);
  }

  function handleTimelineDuplicateClip(clipId: string) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    const len = getClipSequenceLength(target);
    const copy: TimelineClip = {
      ...target,
      id: crypto.randomUUID(),
      name: `${target.name} (Copy)`,
      startTime: Number((target.startTime + len).toFixed(3))
    };
    let next = [...clips, copy];
    if (magneticMode && target.trackId === "V1") {
      next = packTrackSequentially(next, "V1");
    }
    commit(next, copy.id, `Duplicated "${target.name}"`);
  }

  function handleTimelineMoveClip(
    clipId: string,
    startTime: number,
    trackId: "V1" | "V2" | "V3",
    finalize = false
  ) {
    if (isTrackLocked(trackId)) return;
    setClips(prev => {
      let next = prev.map(c => (c.id === clipId ? { ...c, startTime: Math.max(0, startTime), trackId } : c));
      if (finalize && magneticMode && trackId === "V1") {
        next = packTrackSequentially(next, "V1");
      }
      return next;
    });
    if (finalize) {
      setDirty(true);
      setStatus(`Moved clip to ${trackId} @ ${formatTimecode(startTime, fps)}`);
    }
  }

  function handleTimelineTrimClip(
    clipId: string,
    trimStart: number,
    trimEnd: number,
    startTime?: number
  ) {
    setClips(prev =>
      prev.map(c =>
        c.id === clipId
          ? {
              ...c,
              trimStart,
              trimEnd,
              ...(startTime !== undefined ? { startTime } : {})
            }
          : c
      )
    );
    setDirty(true);
  }

  function handleTimelineSwapClips(idA: string, idB: string) {
    const clipA = clips.find(c => c.id === idA);
    const clipB = clips.find(c => c.id === idB);
    if (!clipA || !clipB) return;
    if (isTrackLocked(clipA.trackId) || isTrackLocked(clipB.trackId)) return;
    const swapped = swapTimelineClips(clips, idA, idB);
    commit(swapped, idA, `Swapped "${clipA.name}" ↔ "${clipB.name}"`);
  }

  function handleTimelineReorderClip(clipId: string, dir: -1 | 1) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    const reordered = reorderClipByDirection(clips, clipId, dir);
    if (reordered === clips) return;
    commit(reordered, clipId, `Swapped "${target.name}" ${dir < 0 ? "left" : "right"}`);
  }

  async function handleTimelineReplaceMedia(clipId: string, asset: ProTimelineAssetOption) {
    if (!asset.url) return;
    const probed = await probeVideoDuration(asset.url);
    const next = replaceClipMedia(clips, clipId, {
      assetId: asset.id,
      name: asset.name,
      url: asset.url,
      durationSec: probed > 0 ? probed : undefined
    });
    commit(next, clipId, `Swapped clip media to "${asset.name}" (edits preserved)`);
  }

  async function relinkSelectedSource(assetId:string){
    if(!selected||isTrackLocked(selected.trackId)||!assetId)return;
    const target=assets.find(a=>a.id===assetId&&a.type==="video"&&a.url);
    if(!target?.url)return;
    const duration=await probeVideoDuration(target.url);
    if(playingRef.current){setStatus("Pause playback before relinking media.");return;}
    if(!Number.isFinite(duration)||duration<selected.trimEnd-.01){setStatus("Relink rejected: replacement must decode and cover the original source trim.");return;}
    setClips(prev=>prev.map(c=>c.id===selected.id&&c.assetId===selected.assetId&&c.trimEnd<=duration+.01?{...c,assetId:target.id,url:target.url!,duration,name:target.name}:c));
    setStatus("Relinked selected clip to replacement media while preserving its source trim.");
  }

  function handleTimelineSetTransition(clipId: string, kind: TransitionKind, duration?: number) {
    const target = clips.find(c => c.id === clipId);
    if (!target) return;
    const next = clips.map(c =>
      c.id === clipId
        ? {
            ...c,
            transitionIn: kind,
            transitionDuration: duration ?? c.transitionDuration ?? 0.6
          }
        : c
    );
    commit(
      next,
      clipId,
      kind === "none" ? `Removed transition from "${target.name}"` : `Applied "${kind}" transition to "${target.name}"`
    );
  }

  function handleTimelineSplitClipAt(clipId: string, sec: number) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    const res = splitClipAtTimestamp(clips, clipId, sec, crypto.randomUUID());
    if (!res.splitCreated) {
      setStatus("Click inside a clip (away from its very edges) to blade cut.");
      return;
    }
    commit(res.clips, clipId, `Razor cut "${target.name}" at ${formatTimecode(sec, fps)}`);
  }

  function handleTimelineSplitAllAt(sec: number) {
    const res = splitAllClipsAtTimestamp(
      clips,
      sec,
      { V1: trackState.v1Locked, V2: trackState.v2Locked, V3: trackState.v3Locked },
      () => crypto.randomUUID()
    );
    if (res.splitCount === 0) {
      setStatus("No unlocked clips intersect that timestamp to cut.");
      return;
    }
    commit(res.clips, selectedId, `Blade-cut ${res.splitCount} track(s) at ${formatTimecode(sec, fps)}`);
  }

  function handleTimelineRippleTrim(clipId: string, edge: "trimStart" | "trimEnd", nextTrimVal: number) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    setClips(prev => rippleTrimClipEdge(prev, clipId, edge, nextTrimVal));
    setDirty(true);
  }

  function handleTimelineRollEdit(leftClipId: string, rightClipId: string, deltaSec: number) {
    const left = clips.find(c => c.id === leftClipId);
    if (!left || isTrackLocked(left.trackId)) return;
    setClips(prev => rollAdjacentEditPoint(prev, leftClipId, rightClipId, deltaSec));
    setDirty(true);
  }

  function handleTimelineSlipClip(clipId: string, deltaSourceSec: number) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    setClips(prev => prev.map(c => (c.id === clipId ? slipClipSource(c, deltaSourceSec) : c)));
    setDirty(true);
  }

  function handleTimelineRateStretch(clipId: string, targetLenSec: number) {
    const target = clips.find(c => c.id === clipId);
    if (!target || isTrackLocked(target.trackId)) return;
    setClips(prev => prev.map(c => (c.id === clipId ? rateStretchClip(c, targetLenSec) : c)));
    setDirty(true);
  }

  function handleTimelineMoveSelectedGroup(ids: string[], deltaSec: number, finalize = false) {
    const locked = { V1: trackState.v1Locked, V2: trackState.v2Locked, V3: trackState.v3Locked };
    setClips(prev => moveSelectedClipsGroup(prev, ids, deltaSec, locked));
    if (finalize) {
      setDirty(true);
      setStatus(`Moved ${ids.length} selected clip(s)`);
    }
  }

  function handleTimelineDeleteSelectedGroup(ids: string[], ripple: boolean) {
    const idSet = new Set(ids);
    const unlockedIds = clips.filter(c => idSet.has(c.id) && !isTrackLocked(c.trackId)).map(c => c.id);
    if (unlockedIds.length === 0) return;
    const delSet = new Set(unlockedIds);
    let remaining = clips.filter(c => !delSet.has(c.id));
    if (ripple || magneticMode) {
      remaining = packTrackSequentially(remaining, "V1");
    }
    const nextSel = remaining[0]?.id ?? "";
    setSelectedClipIds(nextSel ? [nextSel] : []);
    commit(remaining, nextSel, `${ripple ? "Ripple-deleted" : "Deleted"} ${unlockedIds.length} clip(s)`);
  }

  function handleTimelineSetClipSpeed(clipId: string, speed: number) {
    const clamped = Number(Math.max(0.25, Math.min(4, speed)).toFixed(2));
    const next = clips.map(c => (c.id === clipId ? { ...c, speed: clamped } : c));
    commit(next, clipId, `Clip speed set to ${clamped}×`);
  }

  function handleTimelineSetClipLabelColor(ids: string[], color: ClipLabelColor) {
    const idSet = new Set(ids);
    const next = clips.map(c => (idSet.has(c.id) ? { ...c, labelColor: color } : c));
    commit(next, selectedId, `Updated clip label color to ${color}`);
  }

  function handleTimelineToggleClipDisabled(ids: string[]) {
    const idSet = new Set(ids);
    const anyEnabled = clips.some(c => idSet.has(c.id) && !c.disabled);
    const next = clips.map(c => (idSet.has(c.id) ? { ...c, disabled: anyEnabled } : c));
    commit(next, selectedId, anyEnabled ? `Disabled ${ids.length} clip(s)` : `Enabled ${ids.length} clip(s)`);
  }

  function handleTimelineSetClipAudioVolume(clipId: string, volume: number) {
    const clamped = Number(Math.max(0, Math.min(2, volume)).toFixed(2));
    setClips(prev => prev.map(c => (c.id === clipId ? { ...c, audio: { ...c.audio, volume: clamped } } : c)));
    setDirty(true);
  }

  function handleTimelineSetClipAudioFade(clipId: string, edge: "fadeIn" | "fadeOut", sec: number) {
    const clamped = Number(Math.max(0, Math.min(6, sec)).toFixed(2));
    setClips(prev => prev.map(c => (c.id === clipId ? { ...c, audio: { ...c.audio, [edge]: clamped } } : c)));
    setDirty(true);
  }

  function handleTimelineSetClipOpacity(clipId: string, opacity: number) {
    const clamped = Math.round(Math.max(0, Math.min(100, opacity)));
    setClips(prev => prev.map(c => (c.id === clipId ? { ...c, transform: { ...c.transform, opacity: clamped } } : c)));
    setDirty(true);
  }

  function handleTimelineUpdateMarker(markerId: string, patch: Partial<TimelineMarker>) {
    setMarkers(prev =>
      prev.map(m => (m.id === markerId ? { ...m, ...patch } : m)).sort((a, b) => a.time - b.time)
    );
    setDirty(true);
  }

  async function handleTimelineDropAsset(
    assetId: string,
    trackId: "V1" | "V2" | "V3" | "A2" | "A3",
    startTimeSec: number
  ) {
    const asset = assets.find(a => a.id === assetId);
    if (!asset?.url) return;
    if (asset.type === "video" && (trackId === "V1" || trackId === "V2" || trackId === "V3")) {
      if (isTrackLocked(trackId)) return;
      const newClip: TimelineClip = {
        id: crypto.randomUUID(),
        assetId: asset.id,
        trackId,
        startTime: Number(Math.max(0, startTimeSec).toFixed(3)),
        name: asset.name,
        url: resolveMediaUrl(asset.id, asset.url),
        trimStart: 0,
        trimEnd: 5,
        duration: 5,
        speed: 1,
        speedCurve: "normal",
        reversed: false,
        transitionIn: "none",
        transitionDuration: 0.6,
        animation: { ...DEFAULT_CLIP_ANIMATION },
        mask: { ...DEFAULT_CLIP_MASK },
        crop: { ...DEFAULT_CLIP_CROP },
        transform: trackId === "V1" ? { ...DEFAULT_TRANSFORM } : { ...DEFAULT_TRANSFORM, scale: 52, x: 20, y: 18 },
        chromaKey: { ...DEFAULT_CHROMA_KEY },
        keyframes: { ...DEFAULT_KEYFRAMES },
        color: { ...DEFAULT_COLOR_GRADE },
        effects: { ...DEFAULT_CLIP_EFFECTS },
        audio: { ...DEFAULT_CLIP_AUDIO, muted: trackId !== "V1" }
      };
      let next = [...clips, newClip];
      if (magneticMode && trackId === "V1") {
        next = packTrackSequentially(next, "V1");
      }
      const placed = next.find(c => c.id === newClip.id) ?? newClip;
      commit(next, newClip.id, `Dropped "${asset.name}" onto ${trackId} @ ${formatTimecode(placed.startTime, fps)}`);
      if (!playingRef.current) {
        setSequencePlayhead(placed.startTime);
        setClipTime(0);
      }
    } else if (asset.type === "audio") {
      const lane = trackId === "A3" ? "A3" : "A2";
      const track: AudioTrackClip = {
        id: crypto.randomUUID(),
        assetId: asset.id,
        name: asset.name,
        trackId: lane,
        startTime: Number(Math.max(0, startTimeSec).toFixed(2)),
        duration: 15,
        volume: 0.85,
        duckOnSpeech: false,
        muted: false,
        fadeIn: 0,
        fadeOut: 0
      };
      setMusicTracks(prev => [...prev, track]);
      setSelectedAudioId(track.id);
      setDirty(true);
      setStatus(`Dropped audio "${asset.name}" onto ${lane} @ ${formatTimecode(startTimeSec, fps)}`);
    } else if (asset.type === "image") {
      attachLogoOverlay(asset);
    }
  }

  function handleTimelineDropDesktopFiles(
    files: File[],
    trackId: "V1" | "V2" | "V3" | "A2" | "A3",
    startTimeSec: number
  ) {
    let cursor = startTimeSec;
    for (const file of files) {
      void handleInlineUpload(file, { trackId, startTime: cursor });
      cursor += 4;
    }
  }

  function handleTimelineExtractWorkRange(ripple: boolean) {
    if (!workRange) return;
    const next = extractWorkRange(clips, workRange.start, workRange.end, ripple, () => crypto.randomUUID());
    setWorkRange(null);
    commit(
      next,
      next[0]?.id ?? "",
      ripple
        ? `Ripple-extracted ${formatDuration(workRange.end - workRange.start)} range`
        : `Lifted ${formatDuration(workRange.end - workRange.start)} range`
    );
  }

  function handleTimelineAddTextAt(sec?: number) {
    const start = Number((sec ?? sequenceTime).toFixed(2));
    const end = Number((start + 4).toFixed(2));
    const layer: TextLayer = {
      id: crypto.randomUUID(),
      text: "Title Headline",
      subtitle: "DRIX STUDIO",
      style: "title",
      x: 50,
      y: 78,
      scale: 100,
      fontSize: 34,
      fontFamily: "Inter, sans-serif",
      uppercase: false,
      color: "#FFFFFF",
      bgColor: "#000000",
      bgOpacity: 60,
      strokeColor: "#000000",
      strokeWidth: 0,
      animation: "fade",
      startTime: start,
      endTime: end,
      opacity: 100
    };
    setTextLayers(prev => [...prev, layer]);
    setSelectedCanvasItem({ kind: "text", id: layer.id });
    setInspectorTab("overlay");
    setRightPanelOpen(true);
    setDirty(true);
    setStatus(`Added title graphic at ${formatTimecode(start, fps)}`);
  }

  function handleTimelineUpdateTextLayer(id: string, patch: Partial<TextLayer>) {
    setTextLayers(prev => prev.map(t => (t.id === id ? { ...t, ...patch } : t)));
    setDirty(true);
  }

  function handleTimelineDeleteTextLayer(id: string) {
    setTextLayers(prev => prev.filter(t => t.id !== id));
    if (selectedCanvasItem?.kind === "text" && selectedCanvasItem.id === id) setSelectedCanvasItem(null);
    setDirty(true);
    setStatus("Deleted title layer");
  }

  function handleTimelineDuplicateTextLayer(id: string) {
    const orig = textLayers.find(t => t.id === id);
    if (!orig) return;
    const dur = Math.max(0.5, orig.endTime - orig.startTime);
    const copy: TextLayer = {
      ...orig,
      id: crypto.randomUUID(),
      startTime: Number(orig.endTime.toFixed(2)),
      endTime: Number((orig.endTime + dur).toFixed(2))
    };
    setTextLayers(prev => [...prev, copy]);
    setSelectedCanvasItem({ kind: "text", id: copy.id });
    setDirty(true);
    setStatus("Duplicated title layer");
  }

  function handleTimelineDeleteKeyframe(clipId: string, keyframeId: string) {
    setClips(prev =>
      prev.map(c => {
        if (c.id !== clipId) return c;
        const nextPts = (c.keyframes.points ?? []).filter(pt => pt.id !== keyframeId);
        return { ...c, keyframes: { ...c.keyframes, enabled: nextPts.length > 0, points: nextPts } };
      })
    );
    setDirty(true);
    setStatus("Deleted keyframe");
  }

  function applyWorkspacePreset(preset: "stage" | "edit" | "color" | "timeline"|"audio"|"deliver"|"graphics") {
    setMonitorExpanded(false);
    if (preset === "stage") {
      setLeftPanelOpen(false);
      setRightPanelOpen(false);
      setTimelineHeight(timelinePanelHeight(window.innerHeight,.32));
      setStatus("Workspace: Wide Stage (maximized monitor)");
    } else if (preset === "edit") {
      setLeftPanelOpen(true);
      setRightPanelOpen(true);
      setTimelineHeight(timelinePanelHeight(window.innerHeight,.43));
      setInspectorTab("video");setStatus("Workspace: Full Edit");
    } else if (preset === "color") {
      setLeftPanelOpen(false);
      setRightPanelOpen(true);
      setInspectorTab("color");
      setTimelineHeight(timelinePanelHeight(window.innerHeight,.32));
      setStatus("Workspace: Color Grading & Scopes");
    } else if(preset==="audio"||preset==="deliver"||preset==="graphics"){
      setLeftPanelOpen(false);setRightPanelOpen(true);setInspectorTab(preset==="graphics"?"overlay":preset);setTimelineHeight(timelinePanelHeight(window.innerHeight,preset==="audio"?.56:.36));setStatus("Workspace: "+preset);
    } else {
      setLeftPanelOpen(false);
      setRightPanelOpen(false);
      setTimelineHeight(timelinePanelHeight(window.innerHeight,.64));
      setStatus("Workspace: Pro Timeline Workstation");
    }
  }

  /** Jumps the playhead 0.9s before a clip's cut and plays straight across the real-life A -> B transition! */
  function previewTransitionCut(clipId?: string) {
    const orderedV1 = clips
      .filter(c => c.trackId === "V1" && !c.disabled)
      .sort((a, b) => a.startTime - b.startTime);
    let target = clipId ? clips.find(c => c.id === clipId) : selected;
    if (!target || (target.trackId === "V1" && orderedV1.length >= 2 && target.id === orderedV1[0].id)) {
      target = orderedV1[1] ?? target ?? orderedV1[0];
    }
    if (!target) return;
    const preRoll = Math.max(0, Number((target.startTime - 0.85).toFixed(2)));
    seekToSequenceTime(preRoll);
    try{if(!monitorRef.current)monitorRef.current=new EditorMonitorAudio();void monitorRef.current.ctx.resume().catch(()=>setMeterPartial(true));}catch{setMeterPartial(true);}
    setPlaying(true);
    setStatus(`Previewing transition "${target.transitionIn || "none"}" across cut into ${target.name}`);
  }

  function handleTimelineToggleClipMute(clipId: string) {
    const target = clips.find(c => c.id === clipId);
    if (!target) return;
    const next = clips.map(c => (c.id === clipId ? { ...c, audio: { ...c.audio, muted: !c.audio.muted } } : c));
    commit(next, clipId, target.audio.muted ? `Unmuted "${target.name}"` : `Muted "${target.name}"`);
  }

  function handleTimelineToggleClipReverse(clipId: string) {
    const target = clips.find(c => c.id === clipId);
    if (!target) return;
    const next = clips.map(c => (c.id === clipId ? { ...c, reversed: !c.reversed } : c));
    commit(next, clipId, target.reversed ? `Forward playback on "${target.name}"` : `Reversed "${target.name}"`);
  }

  function handleTimelineExtractAudio(clipId: string) {
    const target = clips.find(c => c.id === clipId);
    if (!target) return;
    const len = getClipSequenceLength(target);
    const extracted: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId: target.assetId,
      name: `${target.name} (Audio)`,
      trackId: "A2",
      startTime: target.startTime,
      duration: Number(len.toFixed(2)),
      volume: target.audio.volume,
      duckOnSpeech: false,
      muted: false
    };
    setMusicTracks(prev => [...prev, extracted]);
    const next = clips.map(c => (c.id === clipId ? { ...c, audio: { ...c.audio, muted: true } } : c));
    commit(next, clipId, `Detached audio from "${target.name}" to Track A2`);
  }

  function handleTimelineUpdateAudio(audioId: string, patch: Partial<AudioTrackClip>) {
    setMusicTracks(prev => prev.map(t => (t.id === audioId ? { ...t, ...patch } : t)));
    setDirty(true);
  }

  function handleTimelineDeleteAudio(audioId: string) {
    setMusicTracks(prev => prev.filter(t => t.id !== audioId));
    if (selectedAudioId === audioId) setSelectedAudioId("");
    setDirty(true);
    setStatus("Deleted audio track clip");
  }

  function handleTimelineDuplicateAudio(audioId: string) {
    const orig = musicTracks.find(t => t.id === audioId);
    if (!orig) return;
    const copy: AudioTrackClip = {
      ...orig,
      id: crypto.randomUUID(),
      name: `${orig.name} (Copy)`,
      startTime: Number((orig.startTime + orig.duration).toFixed(2))
    };
    setMusicTracks(prev => [...prev, copy]);
    setSelectedAudioId(copy.id);
    setDirty(true);
    setStatus(`Duplicated audio "${orig.name}"`);
  }

  function handleTimelineReplaceAudio(audioId: string, asset: ProTimelineAssetOption) {
    setMusicTracks(prev =>
      prev.map(t => (t.id === audioId ? { ...t, assetId: asset.id, name: asset.name } : t))
    );
    setDirty(true);
    setStatus(`Swapped audio clip to "${asset.name}"`);
  }

  function handleTimelineUpdateCaption(cueId: string, patch: Partial<CaptionCue>) {
    setCaptions(prev => prev.map(c => (c.id === cueId ? { ...c, ...patch } : c)));
    setDirty(true);
  }

  function handleTimelineDeleteCaption(cueId: string) {
    setCaptions(prev => prev.filter(c => c.id !== cueId));
    if (selectedCaptionId === cueId) setSelectedCaptionId("");
    setDirty(true);
    setStatus("Deleted caption cue");
  }

  function handleTimelineDuplicateCaption(cueId: string) {
    const orig = captions.find(c => c.id === cueId);
    if (!orig) return;
    const dur = Math.max(0.5, orig.end - orig.start);
    const copy: CaptionCue = {
      ...orig,
      id: crypto.randomUUID(),
      start: Number(orig.end.toFixed(2)),
      end: Number((orig.end + dur).toFixed(2))
    };
    setCaptions(prev => [...prev, copy].sort((a, b) => a.start - b.start));
    setSelectedCaptionId(copy.id);
    setDirty(true);
    setStatus("Duplicated caption cue");
  }

  function handleTimelineAddCaptionAt(sec?: number) {
    const start = Number((sec ?? sequenceTime).toFixed(2));
    const end = Number((start + 2.5).toFixed(2));
    const cue: CaptionCue = {
      id: crypto.randomUUID(),
      start,
      end,
      speaker: "Speaker",
      text: "Subtitle text"
    };
    setCaptions(prev => [...prev, cue].sort((a, b) => a.start - b.start));
    setSelectedCaptionId(cue.id);
    setInspectorTab("captions");
    setDirty(true);
    setStatus(`Added caption at ${formatTimecode(start, fps)}`);
  }

  function handleTimelineAddMarkerAt(sec?: number) {
    const t = Number((sec ?? sequenceTime).toFixed(2));
    const m: TimelineMarker = {
      id: crypto.randomUUID(),
      time: t,
      label: `Marker ${markers.length + 1}`,
      color: "teal"
    };
    setMarkers(prev => [...prev, m].sort((a, b) => a.time - b.time));
    setDirty(true);
    setStatus(`Marker added at ${formatTimecode(t, fps)}`);
  }

  function handleTimelineDeleteMarker(markerId: string) {
    setMarkers(prev => prev.filter(m => m.id !== markerId));
    setDirty(true);
    setStatus("Deleted timeline marker");
  }

  function handleExtractAudioToA2() {
    if (!selected) return;
    const len = Math.max(0.2, ((selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 6) - selected.trimStart) / (selected.speed || 1));
    const extracted: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId: selected.assetId,
      name: `${selected.name} (Extracted Audio)`,
      trackId: "A2",
      startTime: selected.startTime,
      duration: Number(len.toFixed(2)),
      volume: selected.audio.volume,
      duckOnSpeech: false,
      muted: false
    };
    setMusicTracks(prev => [...prev, extracted]);
    updateSelectedClip({ audio: { ...selected.audio, muted: true } });
    setStatus(`Extracted audio from "${selected.name}" onto Track A2.`);
  }

  function handleCloseAllGaps() {
    if (!clips.length) return;
    const packed = closeTimelineGaps(clips, "V1");
    commit(packed, selectedId, "Closed all timeline gaps on V1");
  }

  function handleSplitAllTracks() {
    if (!clips.length) return;
    const t = sequenceTime;
    const next: TimelineClip[] = [];
    let splits = 0;
    for (const c of clips) {
      const clipEnd = c.trimEnd > c.trimStart ? c.trimEnd : c.duration || 10;
      const len = Math.max(0.1, (clipEnd - c.trimStart) / (c.speed || 1));
      if (t > c.startTime + 0.12 && t < c.startTime + len - 0.12 && !isTrackLocked(c.trackId)) {
        const splitSrc = Number((c.trimStart + (t - c.startTime) * (c.speed || 1)).toFixed(2));
        next.push({ ...c, trimEnd: splitSrc });
        next.push({
          ...c,
          id: crypto.randomUUID(),
          name: `${c.name} (B)`,
          startTime: Number(t.toFixed(3)),
          trimStart: splitSrc
        });
        splits++;
      } else {
        next.push(c);
      }
    }
    if (splits > 0) commit(next, selectedId, `Split ${splits} clip(s) across tracks at ${formatTimecode(t, fps)}`);
    else setStatus("Move playhead inside a clip to split across tracks.");
  }

  function handleInsertColorMatte(hex: string, label: string) {
    const baseClip = selected ?? clips[0];
    const matte: TimelineClip = {
      id: crypto.randomUUID(),
      assetId: baseClip?.assetId ?? `matte-${Date.now()}`,
      trackId: "V1",
      startTime: Number(sequenceDuration.toFixed(3)),
      name: label,
      url: baseClip?.url ?? "",
      trimStart: 0,
      trimEnd: 4,
      duration: 4,
      speed: 1,
      speedCurve: "normal",
      reversed: false,
      transitionIn: "cross-dissolve",
      transitionDuration: 0.5,
      animation: { ...DEFAULT_CLIP_ANIMATION },
      mask: { ...DEFAULT_CLIP_MASK },
      crop: { ...DEFAULT_CLIP_CROP },
      matteColor: hex,
      transform: { ...DEFAULT_TRANSFORM },
      chromaKey: { ...DEFAULT_CHROMA_KEY },
      keyframes: { ...DEFAULT_KEYFRAMES },
      color: { ...DEFAULT_COLOR_GRADE },
      effects: { ...DEFAULT_CLIP_EFFECTS },
      audio: { ...DEFAULT_CLIP_AUDIO, muted: true }
    };
    commit([...clips, matte], matte.id, `Inserted 4s "${label}" card on V1`);
  }

  function handleEqualizeDurations(sec: number) {
    if (!clips.length) return;
    commit(equalizeClipDurations(clips, sec), selectedId, `Equalized V1 clips to ${sec}s montage cuts`);
  }

  function handleReverseClipOrder() {
    if (clips.length < 2) return;
    commit(reverseClipOrder(clips), selectedId, "Reversed V1 clip sequence order");
  }

  function handleAlignToBeats() {
    if (!detectedBeats.length) return;
    commit(alignClipsToBeats(clips, detectedBeats), selectedId, `Aligned V1 clips to ${detectedBeats.length} detected beats`);
  }

  function handleApplyKenBurns(preset: KenBurnsPresetId) {
    if (!selected) return;
    const len = Math.max(0.5, ((selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 5) - selected.trimStart) / (selected.speed || 1));
    const points = buildKenBurnsKeyframes(preset, len);
    updateSelectedClip({
      keyframes: {
        ...selected.keyframes,
        enabled: true,
        points
      }
    });
    setStatus(`Applied "${preset}" Ken Burns keyframe motion (${points.length} keyframes).`);
  }

  function handleAutoWhiteBalance() {
    if (!selected) return;
    const pixels = sampleSelectedVideoPixels();
    if (!pixels) {
      setStatus("Play or scrub onto a visible frame to run Auto White Balance.");
      return;
    }
    let r = 0, g = 0, b = 0;
    const n = Math.max(1, Math.floor(pixels.data.length / 4));
    for (let i = 0; i < pixels.data.length; i += 4) {
      r += pixels.data[i];
      g += pixels.data[i + 1];
      b += pixels.data[i + 2];
    }
    const balanced = computeAutoWhiteBalanceFromRgb(r / n, g / n, b / n, selected.color);
    updateSelectedClip({ color: balanced });
    setStatus(`Auto White Balance applied (Temp ${balanced.temperature}, Tint ${balanced.tint}).`);
  }

  async function handleMatchPreviousClip() {
    if (!selected || clips.length < 2) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    const refClip = idx > 0 ? clips[idx - 1] : clips[1];
    if (!refClip?.url) return;
    const currPixels = sampleSelectedVideoPixels();
    if (!currPixels) return;
    try {
      const refFrames = await sampleClipFramesForOptical(refClip.url, refClip.trimStart, refClip.trimStart + 0.5, 2, () => {});
      if (!refFrames.length) return;
      const matched = computeColorMatchGrade(refFrames[0].rgba, currPixels.data);
      updateSelectedClip({ color: matched });
      setStatus(`Matched color grade from "${refClip.name}" onto "${selected.name}".`);
    } catch {
      setStatus("Could not sample reference clip for color match.");
    }
  }

  function handlePasteAttributes(flags: AttributeCopyFlags, allClips: boolean) {
    if (!copiedClip) return;
    const applyTo = (c: TimelineClip): TimelineClip => ({
      ...c,
      ...(flags.color ? { color: { ...copiedClip.color }, colorWheels: copiedClip.colorWheels ? { ...copiedClip.colorWheels } : undefined } : {}),
      ...(flags.effects ? { effects: { ...copiedClip.effects } } : {}),
      ...(flags.transform ? { transform: { ...copiedClip.transform }, pipFrame: copiedClip.pipFrame } : {}),
      ...(flags.crop ? { crop: { ...copiedClip.crop }, mask: { ...copiedClip.mask } } : {}),
      ...(flags.speed ? { speed: copiedClip.speed, speedCurve: copiedClip.speedCurve } : {}),
      ...(flags.audio ? { audio: { ...copiedClip.audio, eq5: copiedClip.audio.eq5 ? { ...copiedClip.audio.eq5 } : undefined } } : {})
    });
    const next = allClips ? clips.map(applyTo) : clips.map(c => (c.id === selectedId ? applyTo(c) : c));
    commit(next, selectedId, allClips ? `Pasted attributes onto all ${clips.length} clips` : `Pasted attributes onto "${selected?.name}"`);
  }

  function handleInsertVoiceoverRecording(blob: Blob, durationSec: number, name: string) {
    const assetId = `drix-vo-${crypto.randomUUID().slice(0, 8)}`;
    const url = URL.createObjectURL(blob);
    const asset: EditorAsset = {
      id: assetId,
      name: `${name}.webm`,
      type: "audio",
      mimeType: blob.type || "audio/webm",
      sizeBytes: blob.size,
      url
    };
    setAssets(prev => [asset, ...prev]);
    void persistGeneratedMedia(assetId,blob,asset.name);
    const track: AudioTrackClip = {
      id: crypto.randomUUID(),
      assetId,
      name,
      trackId: "A2",
      startTime: Number(sequenceTime.toFixed(2)),
      duration: Number(durationSec.toFixed(2)),
      volume: 1.0,
      duckOnSpeech: false,
      muted: false
    };
    setMusicTracks(prev => [...prev, track]);
    setDirty(true);
    setStatus(`Recorded "${name}" (${durationSec.toFixed(1)}s) onto Track A2.`);
  }

  function handleExportBackupJson() {
    const payload = {
      version: 2,
      app: "DRIX STUDIO",
      projectId,
      document: saveDocument,
      assetManifest: assets.map(({id,name,type,sizeBytes})=>({id,name,type,sizeBytes})),
      exportedAt: new Date().toISOString(),
      projectName,
      aspectRatio,
      fps: exportFps,
      resolution: exportRes,
      letterbox,
      timecodeBurnIn,
      captions,
      captionStyle,
      markers,
      textLayers,
      canvasShapes,
      stickers,
      mosaicBoxes,
      canvasBackdrop
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "project"}.drix.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Exported project metadata backup (.drix.json). Media files are not embedded.");
  }

  async function handleImportBackupJson(file: File) {
    try {
      if(file.size>20*1024*1024)throw Error("Backup too large.");
      const parsed = JSON.parse(await file.text()) as Record<string, unknown>;
      if(parsed.version===2){
        if(parsed.app!=="DRIX STUDIO"||parsed.projectId!==projectId||!Array.isArray(parsed.document)||!parsed.document.every(c=>c&&typeof c.assetId==="string"))throw Error("Backup does not belong to this project or is invalid.");
        if(!window.confirm("Restore the project metadata from this backup? Media is not included. You can undo this change."))return;
        restoreEditorDocument(parsed.document as SavedTimelineItem[],assets);setDirty(true);setStatus("Restored project metadata. Relink any missing media before export.");return;
      }
      if (Array.isArray(parsed.captions)) setCaptions(parsed.captions as CaptionCue[]);
      if (Array.isArray(parsed.markers)) setMarkers(parsed.markers as TimelineMarker[]);
      if (Array.isArray(parsed.textLayers)) setTextLayers(parsed.textLayers as TextLayer[]);
      if (Array.isArray(parsed.canvasShapes)) setCanvasShapes(parsed.canvasShapes as CanvasShape[]);
      if (Array.isArray(parsed.stickers)) setStickers(parsed.stickers as StickerLayer[]);
      if (Array.isArray(parsed.mosaicBoxes)) setMosaicBoxes(parsed.mosaicBoxes as MosaicBlurBox[]);
      if (typeof parsed.letterbox === "string") setLetterbox(parsed.letterbox as LetterboxKind);
      if (typeof parsed.timecodeBurnIn === "boolean") setTimecodeBurnIn(parsed.timecodeBurnIn);
      setDirty(true);
      setStatus(`Restored graphics, captions & settings from ${file.name}`);
    } catch {
      setStatus("Could not import backup file — invalid .drix.json format.");
    }
  }

  async function handleExportAudioOnlyWav() {
    if (!selected?.url) {
      setStatus("Add a video clip first to export its audio WAV.");
      return;
    }
    setStatus("Decoding & exporting master WAV audio…");
    try {
      const resp = await fetch(selected.url);
      const ab = await resp.arrayBuffer();
      const ctx = new AudioContext();
      try {
        const decoded = await ctx.decodeAudioData(ab);
        const left = decoded.getChannelData(0);
        const right = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : left;
        const wavBuf = encodePcmToWav([left, right], decoded.sampleRate);
        const url = URL.createObjectURL(new Blob([wavBuf], { type: "audio/wav" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${projectName.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "drix-audio"}.wav`;
        a.click();
        URL.revokeObjectURL(url);
        setStatus("Exported stereo WAV audio file.");
      } finally {
        void ctx.close();
      }
    } catch {
      setStatus("Could not decode clip audio for WAV export.");
    }
  }

  async function importSubtitleFile(file: File) {
    const text = await file.text();
    const parsed = parseSubtitles(text);
    if (!parsed.length) {
      setStatus("Could not parse any valid subtitle cues from that file.");
      return;
    }
    setCaptions(parsed);
    setDirty(true);
    setStatus(`Imported ${parsed.length} caption cues from ${file.name}`);
  }

  function addCaptionAtPlayhead() {
    const start = Number(sequenceTime.toFixed(2));
    const end = Number(Math.min(Math.max(sequenceDuration, start + 3), start + 3).toFixed(2));
    const cue: CaptionCue = {
      id: crypto.randomUUID(),
      start,
      end,
      speaker: "Speaker",
      text: "Subtitle text"
    };
    setCaptions(prev => [...prev, cue].sort((a, b) => a.start - b.start));
    setInspectorTab("captions");
    setDirty(true);
    setStatus("Caption cue added");
  }

  async function runSilenceAnalysis() {
    if (!selected?.url) return;
    setAnalyzingAudio(true);
    setStatus("Analyzing audio for silent pauses…");
    try {
      const result = await analyzeClipAudio(selected.url, {
        thresholdDb: silenceThresholdDb,
        minSilenceSec
      });
      setSilenceAnalysis(result);
      setWaveformCache(prev => ({ ...prev, [selected.assetId]: result.waveformPeaks }));
      setStatus(
        `Found ${result.removedPauses.length} pause${result.removedPauses.length === 1 ? "" : "s"} (${result.timeSavedSeconds}s reducible).`
      );
    } catch (err) {
      setStatus(`Audio analysis failed: ${err instanceof Error ? err.message : "Decode error"}`);
    } finally {
      setAnalyzingAudio(false);
    }
  }

  function applyAutoCut() {
    if (!selected || !silenceAnalysis || !silenceAnalysis.keptSegments.length) return;
    const idx = clips.findIndex(c => c.id === selected.id);
    if (idx === -1) return;
    const segments: TimelineClip[] = silenceAnalysis.keptSegments.map((seg, i) => ({
      ...selected,
      id: crypto.randomUUID(),
      name: `${selected.name} · Cut ${i + 1}`,
      trimStart: seg.start,
      trimEnd: seg.end
    }));
    const next = [...clips];
    next.splice(idx, 1, ...segments);
    commit(
      next,
      segments[0].id,
      `Auto-cut applied (${silenceAnalysis.removedPauses.length} pauses removed · Ctrl+Z to undo)`
    );
    setSilenceAnalysis(null);
  }

  function seekToSequenceTime(targetSec:number) {
    const safeTarget=Math.max(0,Math.min(sequenceDuration,Number.isFinite(targetSec)?targetSec:0));
    sequenceClockRef.current=safeTarget;setSequencePlayhead(safeTarget);
    const target=clipAtTime(clips,safeTarget);
    pendingSeekRef.current=null;
    if(target){
      const localTime=sourceTimeAt(target,safeTarget),el=deckVideoRefs.current[target.id];
      setSelectedId(target.id);setClipTime(localTime);
      if(el&&el.readyState>=1){try{el.currentTime=localTime;}catch{/* metadata pending */}}
      else if(!target.matteColor)pendingSeekRef.current={clipId:target.id,localTime,sequenceTime:safeTarget};
    }else{Object.values(deckVideoRefs.current).forEach(el=>el?.pause());}
    for(const track of musicTracks){
      const audio=track.id===primaryMusic?.id?musicAudioRef.current:musicAudioRefs.current[track.id];
      if(audio){try{audio.currentTime=Math.max(0,Math.min(track.duration,safeTarget-track.startTime));}catch{/* metadata pending */}}
    }
  }

  const togglePlay=()=>{
    if(sequenceDuration<=0)return;
    if(playing){setPlaying(false);return;}
    try{if(!monitorRef.current)monitorRef.current=new EditorMonitorAudio();void monitorRef.current.ctx.resume().catch(()=>setMeterPartial(true));}catch{setMeterPartial(true);}
    const bounds=transportLoopBounds(sequenceDuration,loopEnabled,workRange);
    const t=sequenceTime>=bounds.end-.01||sequenceTime<bounds.start?bounds.start:sequenceTime;
    seekToSequenceTime(t);
    const active=clipAtTime(clips,t);
    const el=active?deckVideoRefs.current[active.id]:null;
    if(el&&active&&!active.reversed&&!active.matteColor){
      void el.play().catch(err=>{if(err?.name!=="AbortError"){setPlaying(false);setStatus("Preview could not play. Check the media format and try again.");}});
    }
    setPlaying(true);
  };

  useEffect(()=>{
    if(playing)return;
    Object.values(deckVideoRefs.current).forEach(v=>v?.pause());
    Object.values(layerVideoRefs.current).forEach(v=>v?.pause());
    Object.values(musicAudioRefs.current).forEach(v=>v?.pause());
    musicAudioRef.current?.pause();blurBackdropVideoRef.current?.pause();abRawVideoRef.current?.pause();
  },[playing]);

  function stepFrame(direction:-1|1){
    setPlaying(false);
    seekToSequenceTime(Math.max(0,Math.min(sequenceDuration,frameTime(sequenceTime,fps)+direction/fps)));
  }

  const editorMeta=useMemo<SequenceMeta>(()=>({
    aspectRatio,fps:exportFps,resolution:exportRes,exportQuality,videoFitMode,captions,captionStyle,markers,overlays,textLayers,canvasShapes,stickers,templateOverlays,canvasBackdrop,cover:projectCover,letterbox,timecodeBurnIn,mosaicBoxes,adjustmentLayers,musicTracks,trackStates:trackState,reviewNotes
  }),[aspectRatio,exportFps,exportRes,exportQuality,videoFitMode,captions,captionStyle,markers,overlays,textLayers,canvasShapes,stickers,templateOverlays,canvasBackdrop,projectCover,letterbox,timecodeBurnIn,mosaicBoxes,adjustmentLayers,musicTracks,trackState,reviewNotes]);
  const editorDocument=useMemo<SavedTimelineItem[]>(()=>{
    const items:SavedTimelineItem[]=clips.map(({url: _url,name, duration, ...clip})=>({...clip,label:name,sourceDuration:duration}));
    if(!items.length)return [{assetId:EMPTY_EDITOR_DOCUMENT,trimStart:0,trimEnd:0,sequenceMeta:editorMeta}];
    items[0]={...items[0],sequenceMeta:editorMeta};return items;
  },[clips,editorMeta]);
  const saveDocument=useMemo(()=>editorDocument.map((c,i)=>i===0?{...c,sequenceMeta:{...editorMeta,versions}}:c),[editorDocument,editorMeta,versions]);
  const latestSaveRef=useRef(saveDocument);latestSaveRef.current=saveDocument;
  const deliveryChecks=useMemo(()=>{const available=new Set(assets.filter(a=>a.url).map(a=>a.id));return {local:editorDeliveryIssues(editorDocument,"local",available),cloud:editorDeliveryIssues(editorDocument,"cloud",available)};},[editorDocument,assets]);
  const localDraftKey=recoveryKey(userId,projectId);
  useEffect(()=>{
    try{const enabled=localStorage.getItem(recoveryPreference(userId,projectId))==="1";setRecoveryEnabled(enabled);
      const draft=decodeRecovery(localStorage.getItem(localDraftKey),userId,projectId);
      recoveryPending.current=!!draft;setRecoveryDraft(draft);recoveryWrite.current=null;
      setRecoveryStatus(draft?"Unsaved device recovery found. Review or discard before starting a new recovery.":"");
    }catch{setRecoveryStatus("Device recovery storage unavailable.");}
  },[projectId,userId,localDraftKey]);
  useEffect(()=>{
    if(!recoveryEnabled||!hydrated||!dirty||recoveryPending.current)return;
    const persist=()=>{
      try{
        const raw=encodeRecovery({version:1,projectId,userId,baseRevision:revisionRef.current,updatedAt:Date.now(),timeline:latestSaveRef.current});
        localStorage.setItem(localDraftKey,raw);recoveryWrite.current=raw;setRecoveryStatus("Unsaved metadata backed up on this device.");
      }catch(error){setRecoveryStatus(String(error));}
    };
    const timer=window.setTimeout(persist,1500);window.addEventListener("pagehide",persist);
    return()=>{window.clearTimeout(timer);window.removeEventListener("pagehide",persist);};
  },[recoveryEnabled,hydrated,dirty,saveDocument,projectId,userId,localDraftKey]);
  function toggleRecovery(){
    try{
      if(recoveryEnabled){
        if(!window.confirm("Disable device recovery and remove stored draft metadata?"))return;
        localStorage.removeItem(localDraftKey);localStorage.removeItem(recoveryPreference(userId,projectId));recoveryPending.current=false;recoveryWrite.current=null;setRecoveryDraft(null);setRecoveryEnabled(false);setRecoveryStatus("Device recovery disabled.");
      }else{
        if(!window.confirm("Store unsaved timeline metadata on this browser? Do not enable on a shared computer. Media files and signed URLs are not saved."))return;
        localStorage.setItem(recoveryPreference(userId,projectId),"1");setRecoveryEnabled(true);
      }
    }catch{setRecoveryStatus("Device storage unavailable.");}
  }
  function restoreRecovery(){
    if(!recoveryDraft)return;
    const changed=recoveryDraft.baseRevision!==revisionRef.current;
    if(!window.confirm((changed?"The cloud revision changed since this draft. Restoring may conflict with newer work. ":"")+"Restore device metadata into the editor as unsaved edits? Missing media must be relinked."))return;
    setPlaying(false);restoreEditorDocument(recoveryDraft.timeline,assets);setDirty(true);setRecoveryDraft(null);recoveryPending.current=false;setRecoveryStatus("Recovered metadata. Inspect and save manually.");
    // A stale local draft must not automatically overwrite the newer authenticated revision.
    setAutosaveEnabled(false);
  }
  function discardRecovery(){
    if(!window.confirm("Discard the device recovery draft?"))return;
    try{localStorage.removeItem(localDraftKey);recoveryPending.current=false;recoveryWrite.current=null;setRecoveryDraft(null);setRecoveryStatus("Device recovery cleared.");}
    catch{setRecoveryStatus("Could not clear local recovery.");}
  }
  useEffect(()=>{
    if(!hydrated)return;
    if(!historyRef.current||skipHistory.current){historyRef.current=editorDocument;skipHistory.current=false;return;}
    if(historyRef.current===editorDocument)return;
    if(JSON.stringify(historyRef.current)===JSON.stringify(editorDocument)){historyRef.current=editorDocument;return;}
    const previous=historyRef.current;
    historyRef.current=editorDocument;setPast(p=>[...p.slice(-49),previous]);setFuture([]);setDirty(true);
  },[editorDocument,hydrated]);
  useEffect(()=>{
    if(!dirty)return;
    const warning=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    window.addEventListener("beforeunload",warning);return ()=>window.removeEventListener("beforeunload",warning);
  },[dirty]);

  const saveTimeline=useCallback(async():Promise<boolean>=>{
    if(saveRunning.current||saveConflict||!hydrated)return false;
    const snapshot=latestSaveRef.current,meta=snapshot[0]?.sequenceMeta;
    const persisted=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const invalid=[...snapshot.filter(c=>!c.matteColor&&c.assetId!==EMPTY_EDITOR_DOCUMENT).map(c=>c.assetId),...(meta?.musicTracks??[]).map(c=>c.assetId),...(meta?.overlays??[]).map(c=>c.assetId)].filter(id=>!persisted.test(id));
    if(invalid.length||pendingMedia.current.size){setStatus("Not saved: media is still local or uploading. Retry media sync in Production Desk before closing.");return false;}
    saveRunning.current=true;setSaving(true);setStatus("Saving…");
    try{
      const db=createClient();
      const row={project_id:projectId,timeline:snapshot,updated_by:userId};
      const result=revisionRef.current?await db.from("edit_sessions").update(row).eq("project_id",projectId).eq("updated_at",revisionRef.current).select("updated_at").maybeSingle():await db.from("edit_sessions").insert(row).select("updated_at").maybeSingle();
      if(result.error||!result.data){
        if(!result.data&&(!result.error||result.error.code==="23505")){setSaveConflict(true);throw Error("Another editor changed this project. Export a backup before reloading; this edit was not overwritten.");}
        throw Error(result.error?.message??"Save failed.");
      }
      revisionRef.current=result.data.updated_at;
      if(latestSaveRef.current===snapshot){setDirty(false);setStatus("Saved");try{if(!recoveryPending.current&&recoveryWrite.current&&localStorage.getItem(localDraftKey)===recoveryWrite.current){localStorage.removeItem(localDraftKey);recoveryWrite.current=null;setRecoveryStatus("Cloud saved; device draft cleared.");}}catch{/* cloud save succeeded */}return true;}
      setStatus("Newer edits are waiting to save.");return false;
    }catch(err){setStatus("Save failed: "+(err instanceof Error?err.message:"Unknown error"));return false;}
    finally{saveRunning.current=false;setSaving(false);}
  },[projectId,userId,saveConflict,hydrated,localDraftKey]);
  useEffect(()=>{
    if(!autosaveEnabled||!dirty||saving||saveConflict||!hydrated)return;
    const timer=setTimeout(()=>void saveTimeline(),Math.max(5,Math.min(120,autosaveSeconds))*1000);
    return ()=>clearTimeout(timer);
  },[autosaveEnabled,dirty,saving,saveConflict,hydrated,saveTimeline,autosaveSeconds,saveDocument]);

  async function handleInstantSaveOriginalClip() {
    const targetClip = selected && !selected.matteColor && selected.url
      ? selected
      : clips.find(c => !c.matteColor && c.url) ?? null;
    if (!targetClip) {
      setStatus("Add a video clip first to download.");
      return;
    }
    const safeName = (projectName.replace(/[^a-zA-Z0-9_-]+/g, "_") || "drix_video").slice(0, 48);
    const extMatch = targetClip.name.match(/\.([a-zA-Z0-9]{2,5})$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : "mp4";
    const resolved = resolveMediaUrl(targetClip.assetId, targetClip.url);
    setStatus("Saving original video straight to your Downloads…");
    try {
      const localUrl = resolved.startsWith("blob:")
        ? resolved
        : (await ensureLocalMediaBlobUrl(targetClip.assetId, resolved)) || resolved;
      triggerBrowserFileDownload(localUrl, `${safeName}_original.${ext}`);
      setStatus(`Original source download requested: ${safeName}_original.${ext}. No edits included.`);
    } catch {
      triggerBrowserFileDownload(resolved, `${safeName}_original.${ext}`);
      setStatus(`Download triggered for ${safeName}_original.${ext}.`);
    }
  }

  function localRenderOptions():LocalRenderOptions{
    const preparedClips=clips.filter(c=>!c.disabled).slice().sort((a,b)=>a.startTime-b.startTime).map(c=>{
          return {
            url: c.matteColor?"":resolveMediaUrl(c.assetId,c.url),
            trackId:c.trackId,
            visible:c.trackId==="V1"?trackState.v1Visible:c.trackId==="V2"?trackState.v2Visible:trackState.v3Visible,
            startTime: c.startTime,
            trimStart: c.trimStart,
            trimEnd: c.trimEnd > c.trimStart ? c.trimEnd : c.duration || 10,
            speed: c.speed,
            speedCurve: c.speedCurve,
            reversed: c.reversed,
            transitionIn: c.transitionIn,
            transitionDuration: c.transitionDuration,
            animation: c.animation,
            mask: c.mask,
            crop: c.crop,
            stabilization: c.stabilization,
            cameraTrack: c.cameraTrack,
            colorWheels: c.colorWheels,
            pipFrame: c.pipFrame,
            matteColor: c.matteColor,
            transform: c.transform,
            chromaKey: c.chromaKey,
            keyframes: c.keyframes,
            color: c.color,
            effects: c.effects,
            proVfx: c.proVfx,
            audio: c.trackId==="V1"?c.audio:{...c.audio,muted:true}
          };
    });
    return {
        clips: preparedClips,
        aspectRatio,
        resolution: exportRes,
        exportQuality,
        videoFitMode,
        a1Muted: trackState.a1Muted,
        fps: exportFps,
        overlays:trackState.v2Visible?overlays.map(layer=>{const asset=assets.find(a=>a.id===layer.assetId);if(!asset?.url)throw Error("Overlay media missing.");return {layer,url:resolveMediaUrl(asset.id,asset.url)};}):[],
        textLayers:trackState.v2Visible?textLayers:[],
        canvasShapes:trackState.v2Visible?canvasShapes:[],
        stickers:trackState.v2Visible?stickers:[],
        templateOverlays:trackState.v2Visible?templateOverlays:[],
        adjustmentLayers,
        canvasBackdrop,
        letterbox,
        timecodeBurnIn,
        mosaicBoxes,
        audioTracks: musicTracks.filter(t=>!t.muted&&!(t.trackId==="A3"?trackState.a3Muted:t.trackId==="A1"?trackState.a1Muted:trackState.a2Muted)).map(t=>{
          const asset=assets.find(a=>a.id===t.assetId);if(!asset?.url)throw Error("Audio source missing: "+t.name);
          return {...t,url:resolveMediaUrl(asset.id,asset.url)};
        }),
        captions: trackState.ccVisible ? captions : [],
        captionStyle,
        onProgress:(pct,label)=>{setLocalProgress(pct);setLocalLabel(label);}
    };
  }
  const [frameCheck,setFrameCheck]=useState<string|null>(null),[checkingFrame,setCheckingFrame]=useState(false);
  useEffect(()=>()=>{if(frameCheck)URL.revokeObjectURL(frameCheck);},[frameCheck]);
  async function checkExportFrame(){
    const issues=editorDeliveryIssues(editorDocument,"local",new Set(assets.filter(a=>a.url).map(a=>a.id)));
    if(issues.length){setStatus("Frame check blocked: "+issues.join(" "));return;}
    setPlaying(false);setCheckingFrame(true);setFrameCheck(null);
    try{const blob=await renderEditorFrame(localRenderOptions(),sequenceTime);setFrameCheck(URL.createObjectURL(blob));setStatus("Original-source browser export frame rendered. This is not a cloud render or an encoded MP4 test.");}
    catch(error){setStatus(String(error));}finally{setCheckingFrame(false);}
  }

  // One-Click Download & Local Baked Video Save (bakes ALL captions, color, transitions, transform, overlays & audio, then saves straight to Downloads!)
  async function runLocalBakedExport(opts?: { autoDownload?: boolean }) {
    const shouldAutoDownload = opts?.autoDownload !== false;
    if (!clips.length || localRendering||localRenderController.current) return;
    const issues=editorDeliveryIssues(editorDocument,"local",new Set(assets.filter(a=>a.url).map(a=>a.id)));
    if(issues.length){setStatus("Export blocked: "+issues.join(" "));setRightPanelOpen(true);setInspectorTab("pro");return;}
    const safeFileBase=(projectName.replace(/[^a-zA-Z0-9_-]+/g,"_")||"drix_video").slice(0,48);
    if (playingRef.current) {
      setPlaying(false);
      try {
        videoRef.current?.pause();
      } catch {
        // ignore
      }
    }

    if (dirty) void saveTimeline();
    const controller=new AbortController();localRenderController.current=controller;
    setLocalRendering(true);
    setLocalProgress(2);
    setLocalLabel("Preparing video & captions for save…");
    setRightPanelOpen(true);
    setInspectorTab("deliver");
    if (localResult?.url) URL.revokeObjectURL(localResult.url);
    setLocalResult(null);

    try {
      const rendered=await renderSequenceLocally({...localRenderOptions(),signal:controller.signal});
      if(controller.signal.aborted){URL.revokeObjectURL(rendered.url);throw new DOMException("Export cancelled.","AbortError");}

      setLocalResult({ url: rendered.url, ext: rendered.ext, size: rendered.blob.size });
      const outFilename = `${safeFileBase}_edited.${rendered.ext}`;
      if (shouldAutoDownload) {
        triggerBrowserFileDownload(rendered.url, outFilename);
        setStatus(`Download requested: ${outFilename} (${formatBytes(rendered.blob.size)}). Inspect the result before publishing.`);
      } else {
        setStatus("Edited video ready for preview & download");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save edited video";
      setLocalLabel(msg);
      setStatus(controller.signal.aborted?"Export cancelled. No partial file was downloaded.":`Save failed: ${msg}`);
    } finally {
      localRenderController.current=null;setLocalRendering(false);
    }
  }

  async function queueCloudExport() {
    if (!clips.length || exportingCloud || saveRunning.current) return;
    const issues=editorDeliveryIssues(editorDocument,"cloud",new Set(assets.filter(a=>a.url).map(a=>a.id)));
    if(issues.length){setStatus("Cloud export blocked: "+issues.join(" "));setRightPanelOpen(true);setInspectorTab("pro");return;}
    const ok = await saveTimeline();
    if (!ok) return;
    setExportingCloud(true);
    setInspectorTab("deliver");
    try {
      const response = await fetch("/api/render-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, revision:revisionRef.current })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not queue cloud export.");
      setExportJob({ id: result.job.id, status: result.job.status, progress: 0 });
      setStatus("Cloud FFmpeg MP4 render queued");void refreshExportHistory();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExportingCloud(false);
    }
  }

  async function handleInlineUpload(file: File, dropOptions?: { trackId?: "V1" | "V2" | "V3" | "A2" | "A3"; startTime?: number }) {
    const lowerName = file.name.toLowerCase();
    const mType: EditorAsset["type"] =
      file.type.startsWith("video/") || /\.(mp4|mov|mkv|webm|m4v)$/.test(lowerName)
        ? "video"
        : file.type.startsWith("audio/") || /\.(mp3|wav|aac|m4a|flac|ogg)$/.test(lowerName)
          ? "audio"
          : file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg|avif)$/.test(lowerName)
            ? "image"
            : "other";

    // ZERO-WAIT LOCAL MOUNT: mount local blob URL on the timeline & monitor in <16ms (onLoadedMetadata updates exact duration)
    const localPlaybackUrl = URL.createObjectURL(file);
    const tempAssetId = `local-${crypto.randomUUID()}`;
    localAudioBlobs.current.set(tempAssetId,{blob:file,name:file.name});pendingMedia.current.add(tempAssetId);
    registerLocalMediaBlobUrl(tempAssetId, localPlaybackUrl);
    setLocalBlobUrls(prev => ({ ...prev, [tempAssetId]: localPlaybackUrl }));

    const probedSec = mType==="video"||mType==="audio"?await probeVideoDuration(localPlaybackUrl,mType):0;
    const durationMs=probedSec?Math.round(probedSec*1000):null;

    const optimisticAsset: EditorAsset = {
      id: tempAssetId,
      name: file.name,
      type: mType,
      mimeType: file.type || null,
      sizeBytes: file.size,
      url: localPlaybackUrl
    };
    setAssets(prev => [optimisticAsset, ...prev]);
    setMediaTab(mType === "other" ? "video" : mType);

    if (mType === "video") {
      const targetTrack =
        dropOptions?.trackId === "V2" || dropOptions?.trackId === "V3" ? dropOptions.trackId : "V1";
      const initDur = probedSec;
      const newClipId = crypto.randomUUID();
      let insertedStart = 0;
      setClips(prev => {
        const startAt =
          dropOptions?.startTime !== undefined
            ? Number(Math.max(0, dropOptions.startTime).toFixed(3))
            : computeTrackAppendTime(prev, targetTrack);
        insertedStart = startAt;
        const newClip: TimelineClip = {
          id: newClipId,
          assetId: tempAssetId,
          trackId: targetTrack,
          startTime: startAt,
          name: file.name,
          url: localPlaybackUrl,
          trimStart: 0,
          trimEnd: initDur,
          duration: initDur,
          speed: 1,
          speedCurve: "normal" as const,
          reversed: false,
          transitionIn: "none" as const,
          transitionDuration: 0.6,
          animation: { ...DEFAULT_CLIP_ANIMATION },
          mask: { ...DEFAULT_CLIP_MASK },
          crop: { ...DEFAULT_CLIP_CROP },
          transform: { ...DEFAULT_TRANSFORM },
          chromaKey: { ...DEFAULT_CHROMA_KEY },
          keyframes: { ...DEFAULT_KEYFRAMES },
          color: { ...DEFAULT_COLOR_GRADE },
          effects: { ...DEFAULT_CLIP_EFFECTS },
          audio: { ...DEFAULT_CLIP_AUDIO }
        };
        return [...prev, newClip];
      });
      setSelectedId(newClipId);
      if (!playingRef.current) {
        setSequencePlayhead(insertedStart);
        setClipTime(0);
      }
      setDirty(true);
      setStatus(`Ready: ${file.name}`);
    } else if (mType === "audio") {
      const targetLane = dropOptions?.trackId === "A3" ? "A3" : "A2";
      const newAudio: AudioTrackClip = {
        id: crypto.randomUUID(),
        assetId: tempAssetId,
        name: file.name,
        trackId: targetLane,
        startTime: Number((dropOptions?.startTime ?? sequenceTime).toFixed(2)),
        duration: probedSec,
        volume: 0.85,
        duckOnSpeech: false,
        muted: false,
        fadeIn: 0,
        fadeOut: 0
      };
      setMusicTracks(prev => [...prev, newAudio]);
      setSelectedAudioId(newAudio.id);
      setDirty(true);
      setStatus(`Added audio ${file.name} (syncing to cloud…)`);
    } else {
      setStatus(`Loaded ${file.name} (syncing to cloud…)`);
    }

    // Background cloud persistence — NEVER blocks editing or instant local playback
    setUploadingInline(true);
    try {
      const supabase = createClient();
      const cleaned = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-120);
      const objectPath = `${projectId}/${crypto.randomUUID()}-${cleaned}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, file, { contentType: file.type, upsert: false });
      if (upErr) throw new Error(upErr.message);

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
          size_bytes: file.size,
          ...(durationMs ? { duration_ms: durationMs } : {})
        })
        .select("id, original_filename, media_type, mime_type, size_bytes")
        .single();
      if (dbErr || !row) throw new Error(dbErr?.message || "Failed to save media record.");

      // Silently upgrade tempAssetId -> persisted DB row.id while keeping instant localPlaybackUrl active
      registerLocalMediaBlobUrl(row.id, localPlaybackUrl);
      setLocalBlobUrls(prev => ({ ...prev, [row.id]: localPlaybackUrl }));
      setAssets(prev => prev.map(a => (a.id === tempAssetId ? { ...a, id: row.id } : a)));
      setClips(prev => prev.map(c => (c.assetId === tempAssetId ? { ...c, assetId: row.id } : c)));
      setMusicTracks(prev => prev.map(t => (t.assetId === tempAssetId ? { ...t, assetId: row.id } : t)));
      setOverlays(prev => prev.map(o => (o.assetId === tempAssetId ? { ...o, assetId: row.id } : o)));
      setWaveformCache(prev => {
        if (!prev[tempAssetId]) return prev;
        const next: Record<string, number[]> = { ...prev, [row.id]: prev[tempAssetId] };
        delete next[tempAssetId];
        return next;
      });
      setVideoThumbnailCache(prev => {
        if (!prev[tempAssetId]) return prev;
        const next: Record<string, string[]> = { ...prev, [row.id]: prev[tempAssetId] };
        delete next[tempAssetId];
        return next;
      });
      localAudioBlobs.current.delete(tempAssetId);setPast([]);setFuture([]);skipHistory.current=true;
      setDirty(true);
      setStatus(`Synced ${file.name}`);
    } catch (err) {
      setStatus(`Local ready (cloud sync skipped: ${err instanceof Error ? err.message : "offline"})`);
    } finally {
      pendingMedia.current.delete(tempAssetId);
      setUploadingInline(false);
    }
  }

  async function handleExtractAudioFromClip(saveToProject: boolean) {
    if (!selected?.url) return;
    setExtractingAudio(true);
    setStatus(`Extracting PCM audio track from ${selected.name}…`);
    try {
      const res = await fetch(selected.url);
      if (!res.ok) throw new Error("Unable to read video source audio.");
      const arrayBuf = await res.arrayBuffer();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(arrayBuf);
        const sr = decoded.sampleRate;
        const startSample = Math.max(0, Math.floor(selected.trimStart * sr));
        const endSample = Math.min(
          decoded.length,
          selected.trimEnd > selected.trimStart
            ? Math.floor(selected.trimEnd * sr)
            : decoded.length
        );
        const frameCount = Math.max(1, endSample - startSample);
        const channels: Float32Array[] = [];
        const chCount = Math.min(2, decoded.numberOfChannels);
        for (let ch = 0; ch < chCount; ch++) {
          channels.push(decoded.getChannelData(ch).slice(startSample, startSample + frameCount));
        }

        const wavBuffer = encodePcmToWav(channels, sr);
        const wavBlob = new Blob([wavBuffer], { type: "audio/wav" });
        const baseName = selected.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-");
        const filename = `${baseName}-audio-stem.wav`;

        if (extractedStem?.url) URL.revokeObjectURL(extractedStem.url);
        const blobUrl = URL.createObjectURL(wavBlob);

        let savedToLibrary = false;
        if (saveToProject) {
          setStatus(`Saving ${filename} to project Media Library…`);
          const supabase = createClient();
          const objectPath = `${projectId}/${crypto.randomUUID()}-${filename}`;
          const { error: upErr } = await supabase.storage
            .from("project-media")
            .upload(objectPath, wavBlob, { contentType: "audio/wav", upsert: false });
          if (upErr) throw new Error(upErr.message);

          const { data: row, error: dbErr } = await supabase
            .from("media_assets")
            .insert({
              project_id: projectId,
              uploaded_by: userId,
              bucket_id: "project-media",
              object_path: objectPath,
              original_filename: filename,
              media_type: "audio",
              mime_type: "audio/wav",
              size_bytes: wavBlob.size,
              metadata: { folder: "Extracted Audio", source_clip_id: selected.assetId }
            })
            .select("id, original_filename, media_type, mime_type, size_bytes")
            .single();
          if (dbErr || !row) throw new Error(dbErr?.message || "Failed to register audio stem.");

          const { data: signed } = await supabase.storage
            .from("project-media")
            .createSignedUrl(objectPath, 3600);

          const stemUrl = signed?.signedUrl ?? blobUrl;
          const addedAsset: EditorAsset = {
            id: row.id,
            name: row.original_filename,
            type: "audio",
            mimeType: "audio/wav",
            sizeBytes: row.size_bytes,
            url: stemUrl
          };
          setAssets(prev => [addedAsset, ...prev]);
          setMusicTracks([
            {
              id: crypto.randomUUID(),
              assetId: row.id,
              name: row.original_filename,
              startTime: 0,
              duration: frameCount / sr,
              volume: 1,
              duckOnSpeech: false,
              muted: false
            }
          ]);
          savedToLibrary = true;
        }

        if (muteVideoOnDetach) {
          updateSelectedClip({ audio: { ...selected.audio, muted: true } });
        }

        setExtractedStem({
          url: blobUrl,
          filename,
          size: wavBlob.size,
          savedToLibrary
        });
        setDirty(true);
        setStatus(
          savedToLibrary
            ? `Separated ${filename} (${formatBytes(wavBlob.size)}) to A2 & Media Library`
            : `Extracted ${filename} (${formatBytes(wavBlob.size)}) ready for download`
        );
      } finally {
        await ctx.close();
      }
    } catch (err) {
      setStatus(`Audio separation failed: ${err instanceof Error ? err.message : "No audio track found"}`);
    } finally {
      setExtractingAudio(false);
    }
  }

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

  async function refreshExportHistory(){
    try{const r=await fetch("/api/render-jobs?projectId="+encodeURIComponent(projectId)+"&list=1",{cache:"no-store"});const data=await r.json();if(!r.ok)throw Error(data.error);setExportHistory(data.jobs??[]);}
    catch(error){setStatus("Could not refresh render queue: "+String(error));}
  }
  async function cancelExport(id:string){
    try{const r=await fetch("/api/render-jobs?projectId="+encodeURIComponent(projectId)+"&jobId="+encodeURIComponent(id),{method:"DELETE"});const data=await r.json();if(!r.ok)throw Error(data.error);setExportJob(j=>j?.id===id?{...j,status:"cancelled"}:j);setStatus("Queued render cancelled.");void refreshExportHistory();}
    catch(error){setStatus(String(error));}
  }

  const exportJobId = exportJob?.id;
  const exportJobStatus = exportJob?.status;

  useEffect(() => {
    if (!exportJobId || !exportJobStatus || !["queued", "running"].includes(exportJobStatus)) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/render-jobs?projectId=${encodeURIComponent(projectId)}&jobId=${encodeURIComponent(exportJobId)}`, {
          cache: "no-store"
        });
        const json = await res.json();
        if (active && res.ok && json.job) setExportJob(json.job);
      } catch {
        // ignore transient poll error
      }
    };
    const interval = setInterval(() => void poll(), 2500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [exportJobId, exportJobStatus, projectId]);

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
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        handleTimelineSplitAllAt(sequenceTime);
      } else if (e.shiftKey && e.key.toLowerCase() === "e" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const targets = selectedClipIds.length > 0 ? selectedClipIds : selected ? [selected.id] : [];
        if (targets.length > 0) handleTimelineToggleClipDisabled(targets);
      } else if (e.key === "\\") {
        e.preventDefault();
        setTimelineZoom(1);
        setStatus("Timeline zoomed to Fit (1.0×)");
      } else if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === "s" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setSnapEnabled(v => !v);
        setStatus("Toggled Magnetic Snap (S)");
      } else if (e.key.toLowerCase() === "c" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("razor");
        setStatus("Razor Blade tool (C) — click any clip to cut, Shift+Click to cut all tracks");
      } else if (e.key.toLowerCase() === "a" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("track-forward");
        setStatus("Track Select Forward tool (A) — click to select clip & all clips to its right");
      } else if (e.key.toLowerCase() === "b" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("ripple");
        setStatus("Ripple Edit tool (B) — drag clip edges to ripple trim");
      } else if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("roll");
        setStatus("Rolling Edit tool (N) — drag shared edit boundary between adjacent clips");
      } else if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("rate-stretch");
        setStatus("Rate Stretch tool (R) — drag clip edge to speed up or slow down");
      } else if (e.key.toLowerCase() === "y" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("slip");
        setStatus("Slip tool (Y) — drag inside a clip to shift its source In/Out window");
      } else if (e.key.toLowerCase() === "h" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("hand");
        setStatus("Hand Pan tool (H) — drag to pan zoomed timeline");
      } else if (e.key.toLowerCase() === "i" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        setWorkRange(prev => ({ start: Number(sequenceTime.toFixed(2)), end: Math.max(Number((sequenceTime + 0.5).toFixed(2)), prev?.end ?? sequenceDuration) }));
        setStatus(`Set Work Area In at ${formatTimecode(sequenceTime, fps)}`);
      } else if (e.key.toLowerCase() === "o" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        setWorkRange(prev => ({ start: Math.min(prev?.start ?? 0, Number(Math.max(0, sequenceTime - 0.5).toFixed(2))), end: Number(sequenceTime.toFixed(2)) }));
        setStatus(`Set Work Area Out at ${formatTimecode(sequenceTime, fps)}`);
      } else if (e.key.toLowerCase() === "k" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        videoRef.current?.pause();
        musicAudioRef.current?.pause();
        setPlaying(false);
        setPlaybackRate(1);
      } else if (e.key.toLowerCase() === "l" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        const nextRate = playing ? (playbackRate === 1 ? 2 : playbackRate === 2 ? 4 : 1) : 1;
        setPlaybackRate(nextRate);
        if (!playing) togglePlay();
        setStatus(`Shuttle forward ${nextRate}× (J/K/L)`);
      } else if (e.key.toLowerCase() === "j" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        setPlaying(false);seekToSequenceTime(sequenceTime-2);
        setStatus("Shuttle back 2s (J/K/L)");
      } else if (e.key.toLowerCase() === "v" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("select");
        setStatus("Selection / Grab / Swap tool (V)");
      } else if (e.key.toLowerCase() === "t" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("text");
        setStatus("Caption & Title tool (T) — click C1 or G1 lane to insert");
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        addMarkerAtPlayhead();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepFrame(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepFrame(1);
      } else if (e.key.toLowerCase() === "q" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        handleTrimStartToPlayhead();
      } else if (e.key.toLowerCase() === "w" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        handleTrimEndToPlayhead();
      } else if (e.key === "[" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setLeftPanelOpen(v => !v);
      } else if (e.key === "]" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setRightPanelOpen(v => !v);
      } else if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setMonitorExpanded(v => !v);
      } else if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(v => !v);
      } else if ((e.key === "Delete" || e.key === "Backspace") && e.shiftKey) {
        e.preventDefault();
        if(selectedAudioId)handleTimelineDeleteAudio(selectedAudioId);
        else if(selectedCaptionId)handleTimelineDeleteCaption(selectedCaptionId);
        else if (selectedClipIds.length > 1) handleTimelineDeleteSelectedGroup(selectedClipIds, true);
        else handleRippleDeleteSelected();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        if (selectedAudioId) {
          setMusicTracks(prev => prev.filter(t => t.id !== selectedAudioId));
          setSelectedAudioId("");
          setDirty(true);
          setStatus("Deleted audio clip");
        } else if (selectedCaptionId) {
          setCaptions(prev => prev.filter(c => c.id !== selectedCaptionId));
          setSelectedCaptionId("");
          setDirty(true);
          setStatus("Deleted caption cue");
        } else if(selectedClipIds.length>1){handleTimelineDeleteSelectedGroup(selectedClipIds,false);}
        else {
          removeSelected();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function handleImportCubeLut(file: File) {
    if (!selected) return;
    try {
      const text = await file.text();
      const parsedLut = parseCubeLutText(text, file.name.replace(/\.cube$/i, "").slice(0, 32));
      if (!parsedLut) {
        setStatus("Invalid .cube 3D LUT file (expected LUT_3D_SIZE and RGB table entries).");
        return;
      }
      updateSelectedClip({
        color: {
          ...selected.color,
          preset: `3D LUT: ${parsedLut.name}`
        },
        proVfx: {
          ...(selected.proVfx ?? {}),
          cubeLut: parsedLut
        }
      });
      setStatus(`Loaded true ${parsedLut.size}×${parsedLut.size}×${parsedLut.size} 3D LUT "${parsedLut.name}".`);
      return;
    } catch {
      setStatus("Could not read .cube LUT file.");
      return;
    }
  }

  function markInAtPlayhead() {
    if (!selected) return;
    if (clipTime < selected.trimEnd - 0.1) {
      updateSelectedClip({ trimStart: Number(clipTime.toFixed(2)) });
      setStatus(`Marked In point at ${formatTimecode(clipTime, fps)}`);
    } else {
      setStatus("Playhead must be before Out point to mark In.");
    }
  }

  function markOutAtPlayhead() {
    if (!selected) return;
    if (clipTime > selected.trimStart + 0.1) {
      updateSelectedClip({ trimEnd: Number(clipTime.toFixed(2)) });
      setStatus(`Marked Out point at ${formatTimecode(clipTime, fps)}`);
    } else {
      setStatus("Playhead must be after In point to mark Out.");
    }
  }

  function exportCurrentFrame() {
    const v = videoRef.current;
    if (!v || !selected || v.videoWidth === 0 || v.videoHeight === 0) {
      setStatus("Load a video frame in Program Monitor to export a still.");
      return;
    }
    try {
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.filter = buildVideoFilterCss(selected.color);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      const tc = formatTimecode(sequenceTime, fps).replace(/:/g, "-");
      a.download = `${projectName.replace(/[^a-zA-Z0-9_-]+/g, "_")}_${tc}.png`;
      a.click();
      setStatus(`Exported still frame at ${formatTimecode(sequenceTime, fps)}`);
    } catch {
      setStatus("Frame export blocked by media CORS policy.");
    }
  }

  function autoBalanceColor() {
    const v = videoRef.current;
    if (!selected) return;
    if (!v || v.videoWidth === 0 || v.videoHeight === 0) {
      updateSelectedClip({
        color: { ...selected.color, preset: "Auto Balanced", exposure: 6, contrast: 12, saturation: 8 }
      });
      setStatus("Applied studio auto-balance.");
      return;
    }
    try {
      const c = document.createElement("canvas");
      c.width = 96;
      c.height = 54;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, c.width, c.height);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let sumR = 0, sumG = 0, sumB = 0, minL = 255, maxL = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        sumR += r; sumG += g; sumB += b;
        const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (l < minL) minL = l;
        if (l > maxL) maxL = l;
      }
      const avgR = sumR / pixels;
      const avgG = sumG / pixels;
      const avgB = sumB / pixels;
      const avgL = 0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB;
      const exposure = Math.max(-40, Math.min(40, Math.round(((126 - avgL) / 128) * 38)));
      const contrast = Math.max(-25, Math.min(45, Math.round(((220 - (maxL - minL)) / 255) * 42)));
      const temperature = Math.max(-45, Math.min(45, Math.round(((avgB - avgR) / 255) * 95)));
      const tint = Math.max(-35, Math.min(35, Math.round((((avgR + avgB) / 2 - avgG) / 255) * 75)));
      updateSelectedClip({
        color: {
          ...selected.color,
          preset: "Auto Balanced",
          exposure,
          contrast,
          temperature,
          tint,
          saturation: Math.max(0, selected.color.saturation + 6)
        }
      });
      setStatus("Auto-balanced exposure, contrast, and white balance from current frame.");
    } catch {
      updateSelectedClip({
        color: { ...selected.color, preset: "Auto Balanced", exposure: 6, contrast: 12, saturation: 8 }
      });
      setStatus("Applied studio auto-balance.");
    }
  }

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

  const filteredAssets = assets.filter(a => {
    const matchesTab =
      mediaTab === "video" ? a.type === "video" : mediaTab === "audio" ? a.type === "audio" : a.type === "image";
    if (!matchesTab) return false;
    const q = mediaSearch.trim().toLowerCase();
    return !q || a.name.toLowerCase().includes(q);
  });
  const selectedOverlayIndex=Math.min(overlayIndex,Math.max(0,overlays.length-1));
  const activeOverlay = overlays[selectedOverlayIndex] ?? null;
  function updateActiveOverlay(patch:Partial<OverlayLayer>){setOverlays(prev=>prev.map((layer,index)=>index===selectedOverlayIndex?{...layer,...patch}:layer));}
  function deleteActiveOverlay(){setOverlays(prev=>prev.filter((_,index)=>index!==selectedOverlayIndex));setOverlayIndex(Math.max(0,selectedOverlayIndex-1));}
  const activeOverlayAsset = activeOverlay
    ? assets.find(a => a.id === activeOverlay.assetId) ?? null
    : null;

  const playheadPercent =
    sequenceDuration > 0 ? Math.min(100, Math.max(0, (sequenceTime / sequenceDuration) * 100)) : 0;

  return (
    <div ref={editorRootRef} className="video-workstation drix-video-production flex h-[100dvh] flex-col overflow-hidden bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]">
      {primaryMusicAsset?.url && (
        <audio key={primaryMusicAsset.id} crossOrigin="anonymous" ref={musicAudioRef} src={primaryMusicAsset.url} preload="auto" />
      )}
      {musicTracks.filter(track => track.id !== primaryMusic?.id).map(track => {
        const asset = assets.find(item => item.id === track.assetId);
        return asset?.url ? (
          <audio key={track.id+"-"+asset.id} crossOrigin="anonymous" ref={element => { musicAudioRefs.current[track.id] = element; }} src={asset.url} preload="auto" />
        ) : null;
      })}

      {/* Top Ultra-Minimal Flat NLE Bar */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" title="Overview" className="opacity-90 hover:opacity-100">
            <DrixWordmark compact />
          </Link>
          <Link
            href={`/projects/${projectId}`}
            title="Project workspace"
            className="inline-flex items-center gap-1 text-[11px] text-[#a1a1aa] hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" />
          </Link>
          <nav className="flex min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap text-[11.5px] font-medium">
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              Import
            </button>
            <div className="h-3.5 w-px bg-[rgba(18,18,24,0.58)]" />
            {(
              [
                { id: "stage", label: "Stage", active: !leftPanelOpen && !rightPanelOpen && !monitorExpanded && timelineHeight < 320 },
                { id: "edit", label: "Edit", active: leftPanelOpen && rightPanelOpen && !monitorExpanded },
                { id: "color", label: "Color", active: !leftPanelOpen && rightPanelOpen && inspectorTab === "color" },
                { id: "timeline", label: "Timeline", active: !leftPanelOpen && !rightPanelOpen && timelineHeight >= 320 },
                {id:"audio",label:"Audio",active:!leftPanelOpen&&rightPanelOpen&&inspectorTab==="audio"},
                {id:"graphics",label:"Graphics",active:!leftPanelOpen&&rightPanelOpen&&inspectorTab==="overlay"},
                {id:"deliver",label:"Deliver",active:!leftPanelOpen&&rightPanelOpen&&inspectorTab==="deliver"}
              ] as const
            ).map(ws => (
              <button
                key={ws.id}
                type="button"
                onClick={() => applyWorkspacePreset(ws.id)}
                className={`py-1 cursor-pointer ${
                  ws.active
                    ? "border-b-2 border-[#ff3746]/45 text-white"
                    : "text-[#a1a1aa] hover:text-white"
                }`}
              >
                {ws.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setRightPanelOpen(true);
                setInspectorTab("deliver");
              }}
              disabled={clips.length === 0}
              className={`py-1 disabled:opacity-35 cursor-pointer ${
                rightPanelOpen && inspectorTab === "deliver"
                  ? "border-b-2 border-[#ff3746]/45 text-white"
                  : "text-[#a1a1aa] hover:text-white"
              }`}
            >
              Deliver
            </button>
          </nav>
        </div>

        {/* Center Sequence Title & Status */}
        <div className="hidden items-center gap-2 md:flex">
          <select
            value={projectId}
            onChange={e => router.push(`/editor/${e.target.value}`)}
            aria-label="Switch project"
            className="max-w-[220px] truncate border-0 bg-transparent text-center text-[11.5px] font-medium text-[#f5f5f7] hover:text-white focus:outline-none cursor-pointer"
          >
            {otherProjects.map(p => (
              <option key={p.id} value={p.id} className="bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]">
                {p.name}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-[#71717a]">
            — {saving ? "Saving…" : dirty ? "Edited" : "Saved"}
          </span>
          <span className="hidden tabular-nums text-[10px] text-[#71717a] xl:inline">
            ({exportRes.toUpperCase()} · {exportFps}fps)
          </span>
        </div>

        {/* Right Subtle Utilities */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" aria-pressed={lightPreview} title="Light preview pauses background waveform and thumbnail analysis and reduces VFX preview resolution. Export settings are unchanged." onClick={()=>{setLightPreview(v=>!v);setStatus(lightPreview?"Full preview analysis enabled.":"Light preview: background analysis paused.");}} className={`studio-keycap h-7 px-2 text-xs ${lightPreview?"text-[#ff8292]":"text-zinc-300"}`}>{lightPreview?"Light preview":"Full preview"}</button>
          <button type="button" aria-pressed={useProxies} disabled={playing} title="Toggle full-source editing proxies while playback is paused. Original sources are always used for export." onClick={()=>setUseProxies(v=>!v)} className="studio-keycap h-7 px-2 text-xs disabled:opacity-40">{useProxies?"Proxy on":"Proxy off"}</button>
          {recoveryDraft&&<button type="button" onClick={()=>{setRightPanelOpen(true);setInspectorTab("pro");}} className="studio-keycap px-2 text-xs text-amber-200">Recover draft</button>}
          <button type="button" aria-label={workspaceFullscreen?"Exit full-screen editor":"Full-screen editor"} title={workspaceFullscreen?"Exit full-screen editor":"Full-screen editor"} onClick={()=>{const task=document.fullscreenElement?document.exitFullscreen():editorRootRef.current?.requestFullscreen?.();void task?.catch(()=>setStatus("Fullscreen is unavailable in this browser."));}} className="studio-keycap flex h-7 items-center gap-1 px-2 text-xs"><Maximize2 size={14}/><span className="hidden xl:inline">Full screen</span></button>
          <button
            type="button"
            onClick={undo}
            disabled={!past.length}
            title="Undo (Ctrl+Z)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-25 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!future.length}
            title="Redo (Ctrl+Shift+Z)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-25 cursor-pointer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setVoiceoverOpen(true)}
            title="Record Live Voiceover (Track A2)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-[#ff453a] cursor-pointer"
          >
            <Mic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard Shortcuts (?)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAutosaveEnabled(v => !v)}
            title="Toggle automatic saving"
            className="hidden h-6 items-center px-1.5 text-[10.5px] text-[#71717a] hover:text-[#f5f5f7] sm:inline-flex cursor-pointer"
          >
            {autosaveEnabled ? "Autosave on" : "Autosave off"}
          </button>
          <button
            type="button"
            onClick={() => void saveTimeline()}
            disabled={saving}
            title="Save Project (Ctrl+S)"
            className={`inline-flex h-6 items-center gap-1 rounded-[3px] px-2 text-[11px] font-medium cursor-pointer ${
              dirty
                ? "border border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-white hover:bg-[rgba(18,18,24,0.58)]"
                : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
            }`}
          >
            <Save className="h-3 w-3" />
            <span className="hidden sm:inline">{dirty ? "Save" : "Saved"}</span>
          </button>

          {/* Top Bar Resolution / UHD Quality Dropdown + Primary Export Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setQualityMenuOpen(v => !v)}
              title="Output resolution & frame rate"
              className="inline-flex h-6 items-center gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 tabular-nums text-[10px] font-medium text-[#f5f5f7] hover:border-white/[0.11] cursor-pointer"
            >
              <span>{exportRes === "4k" ? "4K UHD" : exportRes === "1440p" ? "2K QHD" : exportRes.toUpperCase()}</span>
              <ChevronDown className="h-3 w-3 text-[#a1a1aa]" />
            </button>
            {qualityMenuOpen && (
              <div className="absolute right-0 top-8 z-50 w-56 space-y-2.5 rounded-[5px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 shadow-2xl">
                <div className="text-[11px] font-semibold text-white">Output Quality</div>
                <div className="space-y-1">
                  <div className="text-[10px] text-[#a1a1aa]">Resolution</div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ["720p", "720p HD"],
                        ["1080p", "1080p FHD"],
                        ["1440p", "2K QHD"],
                        ["4k", "4K UHD"]
                      ] as const
                    ).map(([resId, lbl]) => (
                      <button
                        key={resId}
                        type="button"
                        onClick={() => {
                          setExportRes(resId);
                          setDirty(true);
                        }}
                        className={`rounded-[3px] border py-1 text-[10px] font-medium cursor-pointer ${
                          exportRes === resId
                            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                            : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] text-[#a1a1aa]">Frame rate</div>
                  <div className="grid grid-cols-3 gap-1">
                    {([24, 30, 60] as const).map(f => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setExportFps(f);
                          setDirty(true);
                        }}
                        className={`rounded-[3px] border py-1 tabular-nums text-[10px] cursor-pointer ${
                          exportFps === f
                            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                            : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        {f}fps
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between border-t border-white/[0.08] pt-2 text-[11px] text-[#f5f5f7] cursor-pointer">
                  <span>UHD Detail Sharpen</span>
                  <input
                    type="checkbox"
                    checked={uhdSharpen}
                    onChange={e => {
                      const on = e.target.checked;
                      setUhdSharpen(on);
                      if (selected) {
                        updateSelectedClip({
                          effects: { ...selected.effects, clarity: on ? Math.max(24, selected.effects.clarity ?? 0) : 0 }
                        });
                      }
                    }}
                    className="accent-[#d11a2a]"
                  />
                </label>
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={clips.length === 0 || localRendering}
            onClick={() => {
              setQualityMenuOpen(false);
              void runLocalBakedExport({ autoDownload: true });
            }}
            title="Save edited video straight to your Downloads folder"
            className="inline-flex h-6 items-center gap-1 rounded-[3px] bg-[#d11a2a] px-2.5 text-[11px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-45 cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>{localRendering ? `Saving ${localProgress}%` : "Download"}</span>
          </button>
          <button
            type="button"
            disabled={clips.length === 0}
            onClick={() => {
              setQualityMenuOpen(false);
              setRightPanelOpen(true);
              setInspectorTab("deliver");
            }}
            title="Open export & format settings"
            className="inline-flex h-6 items-center gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.11] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            Export
          </button>
        </div>
      </header>

      {monitorExpanded&&<div role="status" className="shrink-0 truncate px-3 py-1 text-xs text-zinc-300">{status}</div>}
      {/* Upper Maximized Pure-Black Docking Workspace with Collapsible Icon Rails & Resizable Splitters */}
      <div
        data-monitor-expanded={monitorExpanded ? "true" : undefined}
        data-panels-custom={!leftPanelOpen || !rightPanelOpen ? "true" : undefined}
        className="flex min-h-0 flex-1 bg-[#000000]"
      >
        {/* Always-Visible Left Studio Tool Icon Rail (Every creative bin 1 click away, zero wasted width) */}
        {!monitorExpanded && (
          <nav
            aria-label="Media and creative bins"
            className="flex w-[40px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1.5 select-none"
          >
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              title="Import Video, Audio, or Images"
              className="mb-1 flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#d11a2a] text-white hover:bg-[#d11a2a] cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" />
            </button>
            {(
              [
                { id: "media", label: "Media", icon: Film },
                { id: "templates", label: "Tmpl", icon: Grid2x2 },
                { id: "text", label: "Text", icon: Type },
                { id: "stickers", label: "Stickers", icon: ImageIcon },
                { id: "effects", label: "Optics", icon: SlidersHorizontal },
                { id: "transitions", label: "Trans", icon: Layers },
                { id: "canvas", label: "Canvas", icon: Palette }
              ] as const
            ).map(item => {
              const Icon = item.icon;
              const isActive = leftPanelOpen && binSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isActive) {
                      setLeftPanelOpen(false);
                    } else {
                      setBinSection(item.id);
                      setLeftPanelOpen(true);
                    }
                  }}
                  title={`${item.label} Bin (Click again to collapse)`}
                  className={`flex w-[36px] flex-col items-center justify-center gap-0.5 rounded-[3px] py-1.5 text-[9px] font-medium cursor-pointer ${
                    isActive
                      ? "bg-[rgba(8,8,12,0.68)] text-[#ff453a] ring-1 ring-inset ring-[#ff3746]/45"
                      : "text-[#71717a] hover:bg-[rgba(8,8,12,0.68)] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Left Collapsible & Resizable Bin Drawer */}
        <aside
          style={{ width: `${leftPanelWidth}px` }}
          className={`flex min-h-0 shrink-0 flex-col border-r border-white/[0.08] bg-[rgba(8,8,12,0.68)] ${
            monitorExpanded || !leftPanelOpen ? "hidden" : ""
          }`}
        >
          <div className="flex h-7 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2">
            <div className="flex items-center gap-2 overflow-x-auto text-[11px]">
              {(
                [
                  { id: "media", label: "Media" },
                  { id: "templates", label: "Templates" },
                  { id: "text", label: "Text" },
                  { id: "stickers", label: "Stickers" },
                  { id: "effects", label: "Optics" },
                  { id: "transitions", label: "Trans" },
                  { id: "canvas", label: "Canvas" }
                ] as const
              ).map(sec => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setBinSection(sec.id)}
                  className={`h-7 shrink-0 cursor-pointer px-1 font-medium ${
                    binSection === sec.id
                      ? "border-b-2 border-[#ff3746]/45 text-[#f5f5f7]"
                      : "text-[#a1a1aa] hover:text-[#f5f5f7]"
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={uploadingInline}
              onClick={() => uploadInputRef.current?.click()}
              title="Import Media"
              className="inline-flex h-5 shrink-0 items-center gap-1 rounded-[2px] px-1.5 text-[10.5px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
            >
              <UploadCloud className="h-3 w-3" />
              {uploadingInline ? "…" : "Add"}
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              multiple
              accept="video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav,audio/aac,audio/mp4,image/png,image/webp,image/jpeg"
              className="hidden"
              onChange={e => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                for (const f of files) {
                  void handleInlineUpload(f);
                }
              }}
            />
          </div>

          {binSection === "media" && (
            <>
              {/* Media Type Sub-tabs + Search */}
              <div className="flex items-center justify-between border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1 text-[10.5px]">
                <div className="flex items-center gap-1">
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
                      className={`rounded-[2px] px-2 py-0.5 font-medium cursor-pointer ${
                        mediaTab === t.id
                          ? "bg-[rgba(18,18,24,0.58)] text-[#ff453a]"
                          : "text-[#71717a] hover:text-[#f5f5f7]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums text-[9.5px] text-[#71717a]">
                  {filteredAssets.length} items
                </span>
              </div>

              <div className="border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#71717a]" />
                  <input
                    type="text"
                    value={mediaSearch}
                    onChange={e => setMediaSearch(e.target.value)}
                    placeholder="Search bin…"
                    aria-label="Search media bin"
                    className="h-6 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] pl-6 pr-2 text-[11px] text-[#f5f5f7] placeholder:text-[#71717a] focus:border-[#ff3746]/45 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-[rgba(8,8,12,0.68)] p-2">
                {mediaTab === "audio" && (
                  <div className="mb-3 space-y-1.5 border-b border-white/[0.08] pb-2.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                      <span>Built-in Sound FX</span>
                      <span className="tabular-nums text-[9px] text-[#30d158]">48kHz WAV</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {BUILTIN_SFX_PRESETS.map(sfx => (
                        <button
                          key={sfx.id}
                          type="button"
                          onClick={() => addBuiltInSfx(sfx.id)}
                          className="flex items-center justify-between rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-1 text-left text-[10px] text-[#f5f5f7] hover:border-[#30d158]/35 hover:text-white cursor-pointer"
                        >
                          <span className="truncate">{sfx.name}</span>
                          <Plus className="h-3 w-3 shrink-0 text-[#30d158]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredAssets.length > 0 ? (
                  mediaViewMode === "grid" ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      {filteredAssets.map(asset => {
                        const cachedPoster = videoThumbnailCache[asset.id]?.[0];
                        return (
                          <div
                            key={asset.id}
                            draggable={Boolean(asset.url)}
                            onDragStart={e => {
                              e.dataTransfer.setData(
                                "application/x-drix-asset",
                                JSON.stringify({ id: asset.id, type: asset.type })
                              );
                              e.dataTransfer.effectAllowed = "copy";
                            }}
                            onDoubleClick={() => {
                              if (!asset.url) return;
                              if (asset.type === "video") void addVideoClip(asset);
                              else if (asset.type === "audio") addMusicClip(asset);
                              else attachLogoOverlay(asset);
                            }}
                            className="group relative flex cursor-grab flex-col overflow-hidden rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] transition-colors hover:border-[#ff3746]/45 active:cursor-grabbing"
                          >
                            <div
                              className={`relative aspect-video w-full overflow-hidden ${
                                asset.type === "image" ? "checkerboard" : "bg-[rgba(8,8,12,0.68)]"
                              }`}
                            >
                              {asset.type === "video" && asset.url ? (
                                cachedPoster ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={cachedPoster} alt="" draggable={false} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[rgba(8,8,12,0.68)]">
                                    <Film className="h-4 w-4 text-[#71717a]" />
                                    <span className="text-[9px] text-[#71717a]">Drag to Timeline</span>
                                  </div>
                                )
                              ) : asset.type === "image" && asset.url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={asset.url} alt="" draggable={false} className="h-full w-full object-contain p-1.5" />
                              ) : asset.type === "audio" ? (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[rgba(48,209,88,0.14)]">
                                  <AudioLines className="h-5 w-5 text-[#30d158]" />
                                </div>
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <Film className="h-5 w-5 text-[#71717a]" />
                                </div>
                              )}
                              <div className="absolute right-1 top-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                {asset.type === "video" && (
                                  <button
                                    type="button"
                                    disabled={!asset.url}
                                    onClick={() => void addPipOverlayClip(asset)}
                                    title="Add as Picture-in-Picture overlay on V2"
                                    className="flex h-5 items-center justify-center rounded-[2px] bg-[rgba(8,8,12,0.68)] px-1 tabular-nums text-[8.5px] font-semibold text-[#f5f5f7] ring-1 ring-white/[0.11] hover:bg-[rgba(18,18,24,0.58)] disabled:opacity-30 cursor-pointer"
                                  >
                                    PIP
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={!asset.url}
                                  onClick={() =>
                                    asset.type === "video"
                                      ? void addVideoClip(asset)
                                      : asset.type === "audio"
                                        ? addMusicClip(asset)
                                        : attachLogoOverlay(asset)
                                  }
                                  title="Add to timeline"
                                  className="flex h-5 w-5 items-center justify-center rounded-[2px] bg-[#d11a2a] text-white disabled:opacity-30 cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-1 bg-[rgba(8,8,12,0.68)] px-1.5 py-1">
                              <span className="truncate text-[10px] text-[#f5f5f7]" title={asset.name}>
                                {asset.name}
                              </span>
                              <span className="shrink-0 tabular-nums text-[9px] text-[#71717a]">
                                {formatBytes(asset.sizeBytes)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {filteredAssets.map(asset => {
                        const cachedPoster = videoThumbnailCache[asset.id]?.[0];
                        return (
                          <div
                            key={asset.id}
                            draggable={Boolean(asset.url)}
                            onDragStart={e => {
                              e.dataTransfer.setData(
                                "application/x-drix-asset",
                                JSON.stringify({ id: asset.id, type: asset.type })
                              );
                              e.dataTransfer.effectAllowed = "copy";
                            }}
                            onDoubleClick={() => {
                              if (!asset.url) return;
                              if (asset.type === "video") void addVideoClip(asset);
                              else if (asset.type === "audio") addMusicClip(asset);
                              else attachLogoOverlay(asset);
                            }}
                            className="flex cursor-grab items-center gap-2 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1 hover:border-[#ff3746]/45 active:cursor-grabbing"
                          >
                            <div
                              className={`flex h-7 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[1px] ${
                                asset.type === "image" ? "checkerboard" : "bg-[rgba(8,8,12,0.68)]"
                              }`}
                            >
                              {asset.type === "video" && asset.url ? (
                                cachedPoster ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={cachedPoster} alt="" draggable={false} className="h-full w-full object-cover" />
                                ) : (
                                  <Film className="h-3.5 w-3.5 text-[#71717a]" />
                                )
                              ) : asset.type === "image" && asset.url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={asset.url} alt="" draggable={false} className="h-full w-full object-contain p-0.5" />
                              ) : asset.type === "audio" ? (
                                <AudioLines className="h-3.5 w-3.5 text-[#30d158]" />
                              ) : (
                                <Film className="h-3.5 w-3.5 text-[#71717a]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[11px] text-[#f5f5f7]" title={asset.name}>
                                {asset.name}
                              </div>
                              <div className="tabular-nums text-[9px] text-[#71717a]">
                                {formatBytes(asset.sizeBytes)}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!asset.url}
                              onClick={() =>
                                asset.type === "video"
                                  ? void addVideoClip(asset)
                                  : asset.type === "audio"
                                    ? addMusicClip(asset)
                                    : attachLogoOverlay(asset)
                              }
                              title="Add to timeline"
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[#d11a2a] hover:text-white cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="rounded-[2px] border border-dashed border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 text-center text-[11px] text-[#71717a]">
                    {mediaSearch.trim() ? (
                      <>No {mediaTab} matches &ldquo;{mediaSearch}&rdquo;.</>
                    ) : (
                      <>
                        No {mediaTab} files yet. Click <strong>Add</strong> or visit{" "}
                        <Link href="/media" className="text-[#ff453a] underline">
                          Media Library
                        </Link>
                        .
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* 100+ VIDEO & BROADCAST TEMPLATES BIN */}
          {binSection === "templates" && (
            <div className="flex flex-1 flex-col overflow-hidden bg-[rgba(8,8,12,0.68)] p-2">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                <span>Video &amp; Motion Templates</span>
                <span className="tabular-nums text-[9.5px] text-[#ff453a]">{LIVE_GRAPHIC_CATALOG.length}</span>
              </div>
              <input
                value={templateBinSearch}
                onChange={e => setTemplateBinSearch(e.target.value)}
                placeholder="Search 100 templates…"
                className="mb-1.5 h-6 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px] text-white"
              />
              <div className="mb-2 flex flex-wrap gap-1">
                {(["All", "Video", "Social", "Podcast", "Church", "Sports", "News", "Corporate", "Events"] as const).map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTemplateBinCat(c)}
                    className={`rounded-[2px] px-1.5 py-0.5 text-[9px] font-medium cursor-pointer ${
                      templateBinCat === c ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
                {LIVE_GRAPHIC_CATALOG.filter(t => {
                  if (templateBinCat !== "All" && t.category !== templateBinCat) return false;
                  const q = templateBinSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    t.name.toLowerCase().includes(q) ||
                    t.category.toLowerCase().includes(q) ||
                    (t.archetype ?? "").toLowerCase().includes(q) ||
                    t.title.toLowerCase().includes(q)
                  );
                }).slice(0, 48).map(tpl => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => addVideoTemplateOverlay(tpl)}
                    className="group w-full overflow-hidden rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-left hover:border-[#ff3746]/45 cursor-pointer"
                  >
                    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[rgba(8,8,12,0.68)]">
                      <LiveGraphicCanvas template={tpl} scale={0.18} backdrop="stage" />
                      <span className="absolute right-1 top-1 rounded bg-black/75 px-1 py-0.5 tabular-nums text-[8px] text-[#f5f5f7]">
                        {tpl.aspectRatio ?? "16:9"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                      <div className="min-w-0">
                        <div className="truncate text-[10.5px] font-medium text-[#f5f5f7]">{tpl.name}</div>
                        <div className="truncate text-[9px] text-[#71717a]">{tpl.category}</div>
                      </div>
                      <Plus className="h-3.5 w-3.5 shrink-0 text-[#ff453a]" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* DRIX STUDIO TEXT & TITLE PRESETS */}
          {binSection === "text" && (
            <div className="flex-1 space-y-2.5 overflow-y-auto bg-[rgba(8,8,12,0.68)] p-2.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                <span>DRIX Title Presets</span>
                <span className="text-[#ff453a]">14 Styles</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  {
                    label: "Gold Foil Cinema Title",
                    sub: "Cinzel luxury metallic foil",
                    preset: { text: "BEYOND THE FRAME", style: "title" as const, y: 48, fontSize: 30, fontFamily: "'Cinzel', serif", textEffect: "gold-foil" as const, uppercase: true, color: "#FFE8A3", bgColor: "#D8B163", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "fade" as const }
                  },
                  {
                    label: "Glitch Viral Hook",
                    sub: "Anton RGB split attention hook",
                    preset: { text: "WATCH THIS FIRST", style: "title" as const, y: 22, fontSize: 30, fontFamily: "'Anton', sans-serif", textEffect: "glitch" as const, uppercase: true, color: "#FFFFFF", bgColor: "#ED1C2B", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "pop" as const }
                  },
                  {
                    label: "DRIX Splice Headline",
                    sub: "Bebas Neue hollow + offset accent",
                    preset: { text: "STUDIO SECRETS", style: "title" as const, y: 30, fontSize: 32, fontFamily: "'Bebas Neue', sans-serif", textEffect: "splice" as const, uppercase: true, color: "#FFFFFF", bgColor: "#F97316", bgOpacity: 0, strokeColor: "#FFFFFF", strokeWidth: 2, animation: "pop" as const }
                  },
                  {
                    label: "Hollow Editorial Masthead",
                    sub: "Playfair outline magazine masthead",
                    preset: { text: "AUTUMN EDITION", style: "outline" as const, y: 46, fontSize: 32, fontFamily: "'Playfair Display', serif", textEffect: "hollow" as const, uppercase: true, color: "#FFFFFF", bgColor: "#000000", bgOpacity: 0, strokeColor: "#FFFFFF", strokeWidth: 2, animation: "fade" as const }
                  },
                  {
                    label: "Broadcast Studio Title",
                    sub: "Syne crisp studio broadcast headline",
                    preset: { text: "LIVE TONIGHT", style: "title" as const, y: 28, fontSize: 28, fontFamily: "'Syne', sans-serif", textEffect: "lift" as const, uppercase: true, color: "#FFFFFF", bgColor: "#ED1C2B", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "pop" as const }
                  },
                  {
                    label: "Echo Kinetic Callout",
                    sub: "Unbounded cascading echo trail",
                    preset: { text: "NEXT LEVEL", style: "title" as const, y: 50, fontSize: 26, fontFamily: "'Unbounded', sans-serif", textEffect: "echo" as const, uppercase: true, color: "#FFFFFF", bgColor: "#2563EB", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "slide-up" as const }
                  },
                  {
                    label: "Liquid Chrome Tech",
                    sub: "Orbitron silver metallic finish",
                    preset: { text: "STUDIO PRO 4K", style: "title" as const, y: 50, fontSize: 26, fontFamily: "'Orbitron', sans-serif", textEffect: "chrome" as const, uppercase: true, color: "#FFFFFF", bgColor: "#64748B", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "fade" as const }
                  },
                  {
                    label: "Sunset Gradient Vlog",
                    sub: "Fraunces warm gradient display",
                    preset: { text: "Golden Hour", style: "title" as const, y: 42, fontSize: 32, fontFamily: "'Fraunces', serif", textEffect: "sunset-gradient" as const, color: "#FFFFFF", bgColor: "#EA580C", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "fade" as const }
                  },
                  {
                    label: "Luxury Script Signature",
                    sub: "Great Vibes wedding & lifestyle",
                    preset: { text: "Forever & Always", style: "minimal" as const, y: 52, fontSize: 34, fontFamily: "'Great Vibes', cursive", textEffect: "lift" as const, color: "#FFF8EC", bgColor: "#000000", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "fade" as const }
                  },
                  {
                    label: "Highlight Pill Badge",
                    sub: "High-contrast DRIX yellow pill",
                    preset: { text: "KEY TAKEAWAY", style: "pill" as const, y: 78, fontSize: 20, fontFamily: "'Montserrat', sans-serif", textEffect: "none" as const, uppercase: true, color: "#111111", bgColor: "#F5C438", bgOpacity: 96, strokeColor: "#000000", strokeWidth: 0, animation: "pop" as const }
                  },
                  {
                    label: "Broadcast Lower Third",
                    sub: "Oswald news & speaker nameplate",
                    preset: { text: "Marcus Ndlovu", subtitle: "Creative Director · DRIX Studio", style: "lower-third" as const, y: 82, fontSize: 21, fontFamily: "'Oswald', sans-serif", textEffect: "lift" as const, color: "#FFFFFF", bgColor: "#141820", bgOpacity: 90, strokeColor: "#000000", strokeWidth: 0, animation: "slide-up" as const }
                  },
                  {
                    label: "Documentary Chapter",
                    sub: "Cormorant clean editorial fade",
                    preset: { text: "CHAPTER ONE", subtitle: "THE BEGINNING", style: "minimal" as const, y: 50, fontSize: 28, fontFamily: "'Cormorant Garamond', serif", textEffect: "lift" as const, uppercase: true, color: "#F5F2EA", bgColor: "#000000", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "fade" as const }
                  },
                  {
                    label: "Callout Punch Label",
                    sub: "Accent blue editorial callout",
                    preset: { text: "BREAKDOWN →", style: "callout" as const, y: 24, fontSize: 18, fontFamily: "'Space Grotesk', sans-serif", textEffect: "none" as const, uppercase: true, color: "#FFFFFF", bgColor: "#C91522", bgOpacity: 95, strokeColor: "#000000", strokeWidth: 0, animation: "slide-up" as const }
                  },
                  {
                    label: "Handwritten Note Caption",
                    sub: "Caveat personal vlog note",
                    preset: { text: "shot on 35mm!", style: "minimal" as const, y: 78, fontSize: 26, fontFamily: "'Caveat', cursive", textEffect: "shadow" as const, color: "#FFF6E5", bgColor: "#000000", bgOpacity: 0, strokeColor: "#000000", strokeWidth: 0, animation: "pop" as const }
                  }
                ].map(item => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => addPresetTextLayer(item.preset)}
                    className="flex items-center justify-between gap-2 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-2 text-left hover:border-[#ff3746]/45 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-medium text-[#f5f5f7]">{item.label}</div>
                      <div className="text-[10px] text-[#71717a]">{item.sub}</div>
                    </div>
                    <Plus className="h-3.5 w-3.5 shrink-0 text-[#ff453a]" />
                  </button>
                ))}
              </div>
              <div className="border-t border-white/[0.08] pt-2 text-[10px] text-[#71717a]">
                Tip: Open <strong>Graphics</strong> inspector on the right to choose from all 112 DRIX Studio fonts and 12 text effects.
              </div>
            </div>
          )}

          {/* DRIX STICKERS (36) + SYNTHESIZED SFX (12) */}
          {binSection === "stickers" && (
            <DrixStickersSfxBin
              onAddSticker={handleAddDrixSticker}
              onPreviewSfx={handlePreviewDrixSfx}
              onAddSfxToTimeline={handleAddDrixSfxToTimeline}
            />
          )}

          {/* DRIX OPTICAL EFFECTS (24) + PORTRAIT RETOUCH */}
          {binSection === "effects" && (
            <DrixEffectsFiltersBin
              hasSelected={Boolean(selected)}
              effects={selected?.effects}
              onUpdateEffects={nextFx => {
                updateSelectedClip({ effects: nextFx });
                setStatus(`Updated optical effect: ${nextFx.preset}`);
              }}
            />
          )}

          {/* DRIX TRANSITIONS (31 CATEGORIZED + REAL-LIFE LIVE A->B PREVIEW STAGE + APPLY ALL) */}
          {binSection === "transitions" && (() => {
            const orderedV1 = clips
              .filter(c => c.trackId === "V1" && !c.disabled)
              .sort((a, b) => a.startTime - b.startTime);
            const activeTarget = selected ?? orderedV1[1] ?? orderedV1[0] ?? null;
            const targetIdx = activeTarget ? orderedV1.findIndex(c => c.id === activeTarget.id) : -1;
            const prevClip = targetIdx > 0 ? orderedV1[targetIdx - 1] : orderedV1.length >= 2 ? orderedV1[0] : null;
            const nextClip = targetIdx > 0 ? activeTarget : orderedV1.length >= 2 ? orderedV1[1] : activeTarget;
            const prevThumbs = prevClip ? videoThumbnailCache[prevClip.assetId] : undefined;
            const nextThumbs = nextClip ? videoThumbnailCache[nextClip.assetId] : undefined;
            return (
              <DrixTransitionsBin
                selectedName={activeTarget?.name}
                transitionIn={activeTarget?.transitionIn}
                transitionDuration={activeTarget?.transitionDuration ?? 0.6}
                hasClips={clips.length > 0}
                frameAUrl={prevThumbs?.[prevThumbs.length - 1] ?? null}
                frameBUrl={nextThumbs?.[0] ?? null}
                labelA={prevClip?.name}
                labelB={nextClip?.name}
                onSelectTransition={kind => {
                  if (activeTarget) {
                    handleTimelineSetTransition(activeTarget.id, kind, activeTarget.transitionDuration || 0.6);
                  }
                }}
                onChangeDuration={sec => {
                  if (activeTarget) {
                    handleTimelineSetTransition(
                      activeTarget.id,
                      activeTarget.transitionIn === "none" ? "cross-dissolve" : activeTarget.transitionIn,
                      sec
                    );
                  }
                }}
                onApplyToAll={handleApplyTransitionToAll}
                onPreviewCut={() => previewTransitionCut(activeTarget?.id)}
              />
            );
          })()}

          {/* DRIX ELEMENTS + DRIX CANVAS BACKDROP */}
          {binSection === "canvas" && (
            <div className="flex-1 space-y-3 overflow-y-auto bg-[rgba(8,8,12,0.68)] p-2.5">
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#a1a1aa]">
                  Background Canvas
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[10px]">
                  {(
                    [
                      { id: "color", label: "Color" },
                      { id: "image", label: "Image" },
                      { id: "blur", label: "Blur" },
                      { id: "brand", label: "Brand" }
                    ] as const
                  ).map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setBackdropSubTab(t.id);
                        if (t.id === "blur") {
                          setCanvasBackdrop(prev => ({ ...prev, mode: "blur" }));
                          setDirty(true);
                        } else if (t.id === "image") {
                          setCanvasBackdrop(prev => ({ ...prev, mode: "photo" }));
                          setDirty(true);
                        }
                      }}
                      className={`rounded-[2px] py-1 font-medium cursor-pointer ${
                        backdropSubTab === t.id ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {backdropSubTab === "color" && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        { label: "Black", hex: "#090a0d", mode: "black" as const },
                        { label: "Graphite", hex: "#171a20", mode: "color" as const },
                        { label: "Slate", hex: "#1e293b", mode: "color" as const },
                        { label: "Crimson", hex: "#991b1b", mode: "color" as const },
                        { label: "Ivory", hex: "#f1efe9", mode: "color" as const }
                      ].map(sw => (
                        <button
                          key={sw.label}
                          type="button"
                          title={sw.label}
                          onClick={() => {
                            setCanvasBackdrop(prev => ({ ...prev, mode: sw.mode, color: sw.hex }));
                            setDirty(true);
                            setStatus(`Backdrop color: ${sw.label}`);
                          }}
                          className={`h-7 rounded-[3px] border cursor-pointer ${
                            canvasBackdrop.color === sw.hex && (canvasBackdrop.mode === "color" || canvasBackdrop.mode === "black")
                              ? "border-[#ff3746]/45 ring-1 ring-[#ff3746]/45"
                              : "border-white/15"
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCanvasBackdrop(prev => ({ ...prev, mode: "color" }));
                          setDirty(true);
                        }}
                        className={`rounded-[3px] border py-1 text-[10px] font-medium cursor-pointer ${
                          canvasBackdrop.mode === "color"
                            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                            : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                        }`}
                      >
                        Solid Fill
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCanvasBackdrop(prev => ({ ...prev, mode: "gradient" }));
                          setDirty(true);
                        }}
                        className={`rounded-[3px] border py-1 text-[10px] font-medium cursor-pointer ${
                          canvasBackdrop.mode === "gradient"
                            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                            : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                        }`}
                      >
                        Studio Gradient
                      </button>
                    </div>
                    <div className="flex items-center gap-3 pt-0.5">
                      <label className="flex items-center gap-1.5 text-[10px] text-[#a1a1aa]">
                        <span>Primary</span>
                        <input
                          type="color"
                          value={canvasBackdrop.color}
                          onChange={e => {
                            setCanvasBackdrop(prev => ({
                              ...prev,
                              mode: prev.mode === "gradient" ? "gradient" : "color",
                              color: e.target.value
                            }));
                            setDirty(true);
                          }}
                          className="h-6 w-8 cursor-pointer border-0 bg-transparent"
                        />
                      </label>
                      {canvasBackdrop.mode === "gradient" && (
                        <label className="flex items-center gap-1.5 text-[10px] text-[#a1a1aa]">
                          <span>End</span>
                          <input
                            type="color"
                            value={canvasBackdrop.gradientEnd}
                            onChange={e => {
                              setCanvasBackdrop(prev => ({ ...prev, gradientEnd: e.target.value }));
                              setDirty(true);
                            }}
                            className="h-6 w-8 cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {backdropSubTab === "image" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => customBackdropInputRef.current?.click()}
                      className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[3px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[11px] font-medium text-white hover:border-white/[0.16] cursor-pointer"
                    >
                      <UploadCloud className="h-3.5 w-3.5" /> Upload Custom Image
                    </button>
                    <input
                      ref={customBackdropInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            setCanvasBackdrop(prev => ({ ...prev, mode: "photo", photoUrl: reader.result as string }));
                            setDirty(true);
                            setStatus(`Custom background applied: ${f.name}`);
                          }
                        };
                        reader.readAsDataURL(f);
                      }}
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      {STUDIO_TEMPLATE_PHOTOS.map(photo => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => {
                            setCanvasBackdrop(prev => ({ ...prev, mode: "photo", photoUrl: photo.src }));
                            setDirty(true);
                            setStatus(`Backdrop image: ${photo.name}`);
                          }}
                          className={`overflow-hidden rounded-[3px] border cursor-pointer ${
                            canvasBackdrop.mode === "photo" && canvasBackdrop.photoUrl === photo.src
                              ? "border-[#ff3746]/45"
                              : "border-white/[0.08]"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photo.src} alt={photo.name} className="h-11 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {backdropSubTab === "blur" && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ["Subtle", 8],
                          ["Soft", 14],
                          ["Medium", 22],
                          ["Heavy", 32]
                        ] as const
                      ).map(([lbl, amt]) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => {
                            setCanvasBackdrop(prev => ({ ...prev, mode: "blur", blurAmount: amt }));
                            setDirty(true);
                            setStatus(`Blur background: ${lbl} (${amt}px)`);
                          }}
                          className={`rounded-[3px] border py-1.5 text-[10px] font-medium cursor-pointer ${
                            canvasBackdrop.mode === "blur" && canvasBackdrop.blurAmount === amt
                              ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                              : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-[#a1a1aa]">Blur Intensity</span>
                        <span className="tabular-nums text-[#f5f5f7]">{canvasBackdrop.blurAmount}px</span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={34}
                        value={canvasBackdrop.blurAmount}
                        onChange={e => {
                          setCanvasBackdrop(prev => ({ ...prev, mode: "blur", blurAmount: Number(e.target.value) }));
                          setDirty(true);
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                  </div>
                )}

                {backdropSubTab === "brand" && (
                  <div className="space-y-2">
                    <div className="text-[10px] text-[#a1a1aa]">
                      Apply saved DRIX Brand Library identities or studio palettes as video backdrops.
                    </div>
                    <div className="space-y-1.5">
                      {[
                        ...brandKits.map(kit => ({
                          id: kit.id,
                          name: kit.name,
                          start: kit.surfaceColor,
                          end: kit.accentColor,
                          sub: "Saved Brand Kit"
                        })),
                        { id: "drix-obsidian", name: "DRIX Broadcast Matte", start: "#090a0d", end: "#22262e", sub: "Studio Palette" },
                        { id: "drix-crimson", name: "DRIX On-Air Crimson", start: "#14171d", end: "#5c1118", sub: "Studio Palette" },
                        { id: "drix-slate", name: "DRIX Newsroom Slate", start: "#0f172a", end: "#1e293b", sub: "Studio Palette" },
                        { id: "drix-editorial", name: "DRIX Editorial Stone", start: "#1c1917", end: "#44403c", sub: "Studio Palette" }
                      ].map(bg => (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => {
                            setCanvasBackdrop(prev => ({
                              ...prev,
                              mode: "gradient",
                              color: bg.start,
                              gradientEnd: bg.end
                            }));
                            setDirty(true);
                            setStatus(`Applied brand background "${bg.name}"`);
                          }}
                          className="flex w-full items-center gap-2 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1.5 text-left hover:border-[#ff3746]/45 cursor-pointer"
                        >
                          <span
                            className="h-7 w-10 shrink-0 rounded-[2px] border border-white/15"
                            style={{ background: `linear-gradient(135deg, ${bg.start}, ${bg.end})` }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-medium text-white">{bg.name}</div>
                            <div className="text-[10px] text-[#71717a]">{bg.sub}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 12 DRIX & DRIX Surface Textures */}
              <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                  Surface &amp; Film Textures (12)
                </div>
                <select
                  value={canvasBackdrop.texture ?? "none"}
                  onChange={e => {
                    setCanvasBackdrop(prev => ({ ...prev, texture: e.target.value as SurfaceTextureKind }));
                    setDirty(true);
                    setStatus(`Surface texture: ${e.target.value}`);
                  }}
                  className="h-7 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px] text-white"
                >
                  {SURFACE_TEXTURES.map(tex => (
                    <option key={tex.id} value={tex.id}>
                      {tex.label}
                    </option>
                  ))}
                </select>
                {canvasBackdrop.texture && canvasBackdrop.texture !== "none" && (
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                      <span>Texture Opacity</span>
                      <span className="tabular-nums text-[#f5f5f7]">{canvasBackdrop.textureOpacity ?? 28}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={85}
                      value={canvasBackdrop.textureOpacity ?? 28}
                      onChange={e => {
                        setCanvasBackdrop(prev => ({ ...prev, textureOpacity: Number(e.target.value) }));
                        setDirty(true);
                      }}
                      className="studio-slider w-full"
                    />
                  </label>
                )}
              </div>

              <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                  DRIX Graphic Elements
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    {
                      title: "LIVE Broadcast Badge",
                      preset: {
                        kind: "badge-live" as const,
                        label: "LIVE",
                        x: 16,
                        y: 12,
                        width: 15,
                        height: 8,
                        fill: "#DC2626",
                        accent: "#FFFFFF",
                        textColor: "#FFFFFF",
                        borderRadius: 3
                      }
                    },
                    {
                      title: "Subscribe Callout Pill",
                      preset: {
                        kind: "badge-sub" as const,
                        label: "SUBSCRIBE",
                        x: 82,
                        y: 86,
                        width: 24,
                        height: 8,
                        fill: "#E11D48",
                        accent: "#FFFFFF",
                        textColor: "#FFFFFF",
                        borderRadius: 999
                      }
                    },
                    {
                      title: "Editorial Lower-Third Bar",
                      preset: {
                        kind: "lower-bar" as const,
                        label: "FEATURED STORY",
                        x: 34,
                        y: 85,
                        width: 52,
                        height: 11,
                        fill: "#141820",
                        accent: "#ED1C2B",
                        textColor: "#F3F4F6",
                        borderRadius: 2
                      }
                    },
                    {
                      title: "Safe Frame Border",
                      preset: {
                        kind: "frame" as const,
                        label: "",
                        x: 50,
                        y: 50,
                        width: 90,
                        height: 86,
                        fill: "transparent",
                        accent: "#FFFFFF",
                        textColor: "#FFFFFF",
                        borderRadius: 0
                      }
                    }
                  ].map(el => (
                    <button
                      key={el.title}
                      type="button"
                      onClick={() => addCanvasShapeElement(el.preset)}
                      className="flex items-center justify-between rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-2 text-left text-[11px] text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Square className="h-3 w-3 text-[#ff453a]" />
                        {el.title}
                      </span>
                      <Plus className="h-3.5 w-3.5 text-[#ff453a]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Bottom Bin Footer Bar (View Toggles) */}
          <div className="flex h-6 shrink-0 items-center justify-between border-t border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[#71717a]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMediaViewMode("list")}
                title="List View"
                className={`rounded-[2px] p-0.5 cursor-pointer ${
                  mediaViewMode === "list" ? "text-[#ff453a]" : "hover:text-white"
                }`}
              >
                <List className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setMediaViewMode("grid")}
                title="Icon / Grid View"
                className={`rounded-[2px] p-0.5 cursor-pointer ${
                  mediaViewMode === "grid" ? "text-[#ff453a]" : "hover:text-white"
                }`}
              >
                <Grid2x2 className="h-3 w-3" />
              </button>
            </div>
            <span className="text-[10px] text-[#71717a]">Double-click to insert</span>
          </div>
        </aside>

        {/* Left Vertical Width Resize Splitter */}
        {!monitorExpanded && leftPanelOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize left media bin width"
            onPointerDown={e => {
              e.currentTarget.setPointerCapture(e.pointerId);
              panelResizeDragRef.current = { side: "left", startX: e.clientX, startW: leftPanelWidth };
            }}
            onPointerMove={e => {
              const drag = panelResizeDragRef.current;
              if (!drag || drag.side !== "left") return;
              setLeftPanelWidth(Math.max(180, Math.min(380, Math.round(drag.startW + (e.clientX - drag.startX)))));
            }}
            onPointerUp={e => {
              panelResizeDragRef.current = null;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            }}
            className="w-[4px] shrink-0 cursor-ew-resize bg-[#000000] hover:bg-[#d11a2a]/70 transition-colors select-none touch-none"
          />
        )}

        {/* Center: Maximized Edge-to-Edge Pure-Black Program Monitor + Compact Broadcast Transport */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#000000]">
          <div className="flex h-6 shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px]">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setLeftPanelOpen(v => !v)}
                title={leftPanelOpen ? "Hide Media Bin ([)" : "Show Media Bin ([)"}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
              >
                {leftPanelOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5 text-[#ff453a]" />}
              </button>
              <span className="flex h-6 shrink-0 items-center border-b-2 border-[#ff3746]/45 font-medium text-[#f5f5f7]">
                Program: {projectName}
              </span>
              <span className="hidden shrink-0 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 tabular-nums text-[9.5px] font-medium text-[#a1a1aa] md:inline">
                {aspectRatio} · {RATIO_DIM_LABEL[aspectRatio]}
              </span>
              {selected && (
                <span className="hidden truncate text-[10px] text-[#71717a] xl:inline">
                  {selected.name}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {(["16:9", "9:16", "4:5", "1:1"] as AspectRatio[]).map(ratio => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => {
                    setAspectRatio(ratio);
                    setMonitorStageMode("fit");
                    if (monitorZoom === "full") setMonitorZoom("fit");
                    setDirty(true);
                    setStatus(`Stage ratio set to ${ratio} (${RATIO_DIM_LABEL[ratio]})`);
                  }}
                  className={`rounded-[2px] px-1.5 py-0.5 tabular-nums text-[10px] cursor-pointer ${
                    aspectRatio === ratio && monitorStageMode === "fit"
                      ? "bg-[rgba(209,26,42,0.16)] font-semibold text-[#ff453a]"
                      : aspectRatio === ratio
                        ? "font-semibold text-white"
                        : "text-[#71717a] hover:text-[#f5f5f7]"
                  }`}
                >
                  {ratio}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = videoFitMode === "cover" ? "contain" : "cover";
                  setVideoFitMode(next);
                  setStatus(
                    next === "cover"
                      ? `Video Framing: Fill ${aspectRatio} ratio frame edge-to-edge`
                      : `Video Framing: Fit inside ${aspectRatio} frame (no crop)`
                  );
                }}
                title={
                  videoFitMode === "cover"
                    ? "Fill Frame: video dynamically fills the chosen aspect ratio (click for Fit)"
                    : "Fit Inside: video shows full original frame inside ratio (click for Fill)"
                }
                className={`rounded-[2px] border px-1.5 py-0.5 text-[9.5px] font-medium cursor-pointer ${
                  videoFitMode === "cover"
                    ? "border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-white hover:border-[#ff3746]/45"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                }`}
              >
                {videoFitMode === "cover" ? "Fill Ratio" : "Fit Inside"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMonitorStageMode(m => {
                    const next = m === "full" ? "fit" : "full";
                    setMonitorZoom(next === "full" ? "full" : "fit");
                    setStatus(
                      next === "full"
                        ? "Full Stage Monitor ON — video fills 100% of preview screen with all tools visible"
                        : `Exact ${aspectRatio} Ratio Frame ON`
                    );
                    return next;
                  });
                }}
                title="Expand video across 100% of the monitor stage while keeping all editor tools visible"
                className={`rounded-[2px] border px-1.5 py-0.5 text-[9.5px] font-semibold cursor-pointer ${
                  monitorStageMode === "full"
                    ? "border-[#ff3746]/45 bg-[#d11a2a] text-white"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white"
                }`}
              >
                {monitorStageMode === "full" ? "Full Stage ✓" : "Full Stage"}
              </button>
              <div className="h-3 w-px bg-[rgba(18,18,24,0.58)]" />
              <select
                value={monitorZoom}
                onChange={e => {
                  const val = e.target.value as "fit" | "full" | "50" | "75" | "100" | "125" | "150";
                  setMonitorZoom(val);
                  setMonitorStageMode(val === "full" ? "full" : "fit");
                }}
                aria-label="Monitor zoom"
                className="compact-ctrl h-5 border-0 bg-transparent px-1 tabular-nums text-[10px] text-[#a1a1aa] hover:text-white focus:outline-none cursor-pointer"
              >
                <option value="fit" className="bg-[rgba(8,8,12,0.68)]">Fit</option>
                <option value="full" className="bg-[rgba(8,8,12,0.68)]">Full Stage</option>
                <option value="50" className="bg-[rgba(8,8,12,0.68)]">50%</option>
                <option value="75" className="bg-[rgba(8,8,12,0.68)]">75%</option>
                <option value="100" className="bg-[rgba(8,8,12,0.68)]">100%</option>
                <option value="125" className="bg-[rgba(8,8,12,0.68)]">125%</option>
                <option value="150" className="bg-[rgba(8,8,12,0.68)]">150%</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setGridOverlayMode(m =>
                    m === "off" ? "thirds" : m === "thirds" ? "social-safe" : m === "social-safe" ? "crosshair" : "off"
                  )
                }
                title={`Grid Overlay: ${gridOverlayMode} (Click to cycle Off / 3×3 Thirds / 9:16 Safe / Crosshair)`}
                className={`inline-flex items-center gap-0.5 rounded-[2px] px-1 py-0.5 tabular-nums text-[9.5px] cursor-pointer ${
                  gridOverlayMode !== "off" ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]" : "text-[#71717a] hover:text-white"
                }`}
              >
                <Grid3x3 className="h-3 w-3" />
                {gridOverlayMode !== "off" && (
                  <span>{gridOverlayMode === "thirds" ? "3×3" : gridOverlayMode === "social-safe" ? "9:16" : "+"}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCompareGrade(v => !v)}
                className={`px-1 py-0.5 tabular-nums text-[10px] cursor-pointer ${
                  compareGrade ? "font-semibold text-[#ff453a]" : "text-[#71717a] hover:text-white"
                }`}
                title="Draggable Split-Screen Raw vs Graded Comparison"
              >
                A/B
              </button>
              <button
                type="button"
                onClick={() => setSafeGuides(v => !v)}
                className={`px-1 py-0.5 tabular-nums text-[10px] cursor-pointer ${
                  safeGuides ? "font-semibold text-[#ff453a]" : "text-[#71717a] hover:text-white"
                }`}
                title="Broadcast Safe Action & Title Margins"
              >
                Guides
              </button>
              <button
                type="button"
                onClick={() => setMonitorExpanded(v => !v)}
                title={monitorExpanded ? "Restore Side Panels & Timeline (F)" : "Maximize Video Monitor (F)"}
                className={`px-1 py-0.5 tabular-nums text-[10px] cursor-pointer ${
                  monitorExpanded ? "font-semibold text-[#ff453a]" : "text-[#71717a] hover:text-white"
                }`}
              >
                {monitorExpanded ? "Dock" : "Expand"}
              </button>
              <button
                type="button"
                onClick={() => setRightPanelOpen(v => !v)}
                title={rightPanelOpen ? "Hide Inspector (])" : "Show Inspector (])"}
                className="flex h-5 w-5 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
              >
                {rightPanelOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5 text-[#ff453a]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) {
                    void document.exitFullscreen?.();
                  } else {
                    void monitorBoxRef.current?.requestFullscreen?.();
                  }
                }}
                title={isMonitorFullscreen ? "Exit Fullscreen Monitor" : "Fullscreen Monitor"}
                className={`p-0.5 cursor-pointer ${
                  isMonitorFullscreen ? "text-[#ff453a]" : "text-[#71717a] hover:text-white"
                }`}
              >
                <Maximize2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div
            ref={monitorBoxRef}
            onDoubleClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen?.();
              else void monitorBoxRef.current?.requestFullscreen?.();
            }}
            className="program-monitor-box relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#000000] p-0"
          >
            {(() => {
              const stageGeo = computeMonitorStageSize(
                monitorBounds.width,
                monitorBounds.height,
                aspectRatio,
                monitorStageMode
              );
              const zoomScale =
                monitorZoom === "fit" || monitorZoom === "full"
                  ? 1
                  : Number(monitorZoom) / 100;
              // Use object-cover when Fill Ratio is selected on a pure-black canvas (or Full Stage mode) so video communicates with the chosen ratio cleanly!
              const videoObjectClass =
                monitorStageMode === "full" ||
                (videoFitMode === "cover" && canvasBackdrop.mode === "black")
                  ? "object-cover"
                  : "object-contain";

              return (
                <>
            <div
              data-aspect={aspectRatio}
              style={{
                width: `${stageGeo.width}px`,
                height: `${stageGeo.height}px`,
                transform: zoomScale === 1 ? undefined : `scale(${zoomScale})`,
                background:
                  canvasBackdrop.mode === "color"
                    ? canvasBackdrop.color
                    : canvasBackdrop.mode === "gradient"
                      ? `linear-gradient(135deg, ${canvasBackdrop.color}, ${canvasBackdrop.gradientEnd})`
                      : "#000000"
              }}
              className="program-monitor-frame relative flex items-center justify-center overflow-hidden transition-[width,height] duration-150"
            >
              {/* Studio Photo Backdrop (for scaled clips & Background Removal replacement!) */}
              {canvasBackdrop.mode === "photo" && canvasBackdrop.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={canvasBackdrop.photoUrl}
                  alt="Canvas studio backdrop"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              )}

              {/* Live Synced Blur Fill Backdrop Video (backed by local RAM blob cache!) */}
              {selected?.url && canvasBackdrop.mode === "blur" && (
                <video
                  ref={blurBackdropVideoRef}
                  src={proxyUrlFor(selected.assetId,resolveMediaUrl(selected.assetId, selected.url))}
                  muted
                  playsInline
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-75"
                  style={{ filter: `blur(${canvasBackdrop.blurAmount}px) brightness(0.7)` }}
                />
              )}

              {selected ? (
                (() => {
                  const clipLen = getClipSequenceLength(selected);
                  const elapsedInClip = Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1));
                  const transDur = Math.max(0.15, selected.transitionDuration || 0.6);
                  const transP = Math.max(0, Math.min(1, elapsedInClip / transDur));
                  const dualTr = evaluateDualTransitionLayers(selected.transitionIn, transP);
                  const tr = dualTr.incoming;
                  const outTr = dualTr.outgoing;
                  const sameTrackOrdered = clips
                    .filter(c => c.trackId === selected.trackId && !c.disabled)
                    .sort((a, b) => a.startTime - b.startTime);
                  const selTrackIdx = sameTrackOrdered.findIndex(c => c.id === selected.id);
                  const prevTransitionClip =
                    selected.transitionIn && selected.transitionIn !== "none" && selTrackIdx > 0
                      ? sameTrackOrdered[selTrackIdx - 1]
                      : null;
                  const prevTransitionThumbs = prevTransitionClip
                    ? videoThumbnailCache[prevTransitionClip.assetId]
                    : undefined;
                  const prevTransitionPoster = prevTransitionThumbs?.[prevTransitionThumbs.length - 1] ?? null;
                  const showOutgoingTransition = Boolean(
                    prevTransitionClip &&
                      selected.transitionIn &&
                      selected.transitionIn !== "none" &&
                      transP < 0.995 &&
                      (outTr.opacity > 0.01 || outTr.splitDoors !== "none")
                  );
                  const an = evaluateClipAnimationState(selected.animation, elapsedInClip, clipLen);
                  const mot = evaluateEffectMotion(selected.effects.motion, elapsedInClip);
                  const kfEval = evaluateKeyframeTrack(selected.keyframes, selected.transform, elapsedInClip, clipLen);
                  const stabEval = evaluateStabilizationOffset(selected.stabilization, elapsedInClip);
                  const trackEval = evaluateCameraTrackAtTime(selected.cameraTrack, elapsedInClip);
                  const lockCam = selected.cameraTrack?.mode === "lock-camera" && trackEval ? trackEval : null;
                  const sc = kfEval.scale * tr.scale * an.scale * mot.scale * stabEval.scale * (lockCam ? lockCam.lockScale : 1);
                  const tx = kfEval.x + tr.translateXPct + an.translateXPct + mot.dxPct + stabEval.dxPct + (lockCam ? lockCam.lockDxPct : 0);
                  const ty = kfEval.y + tr.translateYPct + an.translateYPct + mot.dyPct + stabEval.dyPct + (lockCam ? lockCam.lockDyPct : 0);
                  const rot = kfEval.rotation + tr.rotateDeg + an.rotateDeg + mot.rotDeg;
                  const isVis =
                    !selected.disabled &&
                    sequenceTime >= selected.startTime &&
                    sequenceTime < selected.startTime + clipLen &&
                    (selected.trackId === "V1" ? trackState.v1Visible : selected.trackId === "V2" ? trackState.v2Visible : trackState.v3Visible);
                  const effOpacity = (kfEval.opacity / 100) * tr.opacity * an.opacity;
                  const primaryGradeFilter = buildVideoFilterCss(selected.color, selected.effects);
                  const wheelFilter = buildColorWheelFilterCss(selected.colorWheels);
                  const hasPrimary = Boolean(primaryGradeFilter && primaryGradeFilter !== "none");
                  const hasWheel = Boolean(wheelFilter && wheelFilter !== "none");
                  const mergedGradeFilter =
                    !hasPrimary && !hasWheel
                      ? "none"
                      : [hasPrimary ? primaryGradeFilter : "", hasWheel ? wheelFilter : ""]
                          .filter(Boolean)
                          .join(" ");
                  const fullFilter =
                    tr.blurPx > 0.2
                      ? `${mergedGradeFilter === "none" ? "" : `${mergedGradeFilter} `}blur(${tr.blurPx.toFixed(1)}px)`
                      : mergedGradeFilter;
                  const maskClip = getMaskClipPathCss(selected.mask);
                  const pipClip = getPipFrameClipPath(selected.pipFrame);
                  const cropClip = getCropClipPathCss(selected.crop);
                  const activeClipPath = tr.clipPathCss || maskClip || pipClip || cropClip;
                  const mergedLiveVfx = mergeProVfxWithAdjustments(selected.proVfx, adjustmentLayers, sequenceTime);
                  const hasLiveProVfx =
                    hasActiveProVfx(mergedLiveVfx) ||
                    adjustmentLayers.some(
                      a =>
                        a.enabled &&
                        sequenceTime >= a.startTime &&
                        sequenceTime <= a.endTime &&
                        (Math.abs(a.exposure ?? 0) > 0.5 ||
                          Math.abs(a.contrast ?? 0) > 0.5 ||
                          Math.abs(a.saturation ?? 0) > 0.5)
                    );
                  const tiltX = mergedLiveVfx.tilt3dX ?? 0;
                  const tiltY = mergedLiveVfx.tilt3dY ?? 0;
                  const tilt3dPrefix =
                    Math.abs(tiltX) > 0.2 || Math.abs(tiltY) > 0.2
                      ? `perspective(900px) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg) `
                      : "";
                  const transformCss = `${tilt3dPrefix}translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${(sc / 100).toFixed(3)}) rotate(${rot.toFixed(2)}deg) scaleX(${selected.transform.flipH ? -1 : 1}) scaleY(${selected.transform.flipV ? -1 : 1})`;
                  const flashAlpha = Math.max(tr.flashAlpha, mot.flashAlpha);
                  const flashColor = tr.flashAlpha >= mot.flashAlpha ? tr.flashColor || "#ffffff" : "#ffffff";
                  const outTransformCss = `translate(${outTr.translateXPct.toFixed(2)}%, ${outTr.translateYPct.toFixed(2)}%) scale(${outTr.scale.toFixed(3)}) rotate(${outTr.rotateDeg.toFixed(2)}deg)`;
                  const outFilterCss = outTr.blurPx > 0.2 ? `blur(${outTr.blurPx.toFixed(1)}px)` : undefined;
                  return (
                    <>
                      {/* Cached outgoing poster fallback during transitions */}
                      {isVis && showOutgoingTransition && prevTransitionPoster && outTr.splitDoors === "none" && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prevTransitionPoster}
                          alt=""
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 h-full w-full ${videoObjectClass}`}
                          style={{
                            zIndex: 0,
                            opacity: outTr.opacity,
                            transform: outTransformCss,
                            filter: outFilterCss
                          }}
                        />
                      )}
                      {selected.matteColor && (
                        <div
                          className="absolute inset-0"
                          style={{
                            zIndex: selected.trackId === "V1" ? 2 : selected.trackId === "V2" ? 3 : 4,
                            backgroundColor: selected.matteColor,
                            opacity: isVis ? effOpacity : 0,
                            transform: transformCss,
                            clipPath: activeClipPath
                          }}
                        />
                      )}
                      {/* Bounded adjacent-clip decoder deck */}
                      {deckClips.map(deckClip => {
                        const isActiveClip = deckClip.id === selected.id;
                        const isOutgoingClip =
                          isVis && showOutgoingTransition &&
                          prevTransitionClip?.id === deckClip.id &&
                          outTr.splitDoors === "none";
                        // A replaced source must not retain an older clip's blob URL.
                        const boundSrc=proxyUrlFor(deckClip.assetId,deckClip.url);
                        const isProxy=boundSrc!==deckClip.url;
                        deckLoadedSrcRef.current[deckClip.id]=boundSrc;
                        const useCors = !boundSrc.startsWith("blob:") && !noCorsClipIds[deckClip.id];
                        return (
                          <video
                            key={`${deckClip.id}-${deckClip.assetId}-${boundSrc}-${useCors ? "cors" : "plain"}`}
                            ref={el => {
                              deckVideoRefs.current[deckClip.id] = el;
                              if (isActiveClip) videoRef.current = el;
                            }}
                            src={boundSrc}
                            crossOrigin={useCors ? "anonymous" : undefined}
                            playsInline
                            preload={isActiveClip?"auto":"metadata"}
                            onLoadedMetadata={e => {
                              const el = e.currentTarget;
                              const dur = Number.isFinite(el.duration) ? el.duration : 0;
                              if (isActiveClip) {
                                if (dur > 0 && !isProxy) setClipDuration(dur);
                                setMainVideoReady(true);
                              }
                              if (!isProxy && dur > 0 && Math.abs((deckClip.duration || 0) - dur) > 0.08) {
                                setClips(prev => {
                                  const updated = prev.map(c => {
                                    if (c.id !== deckClip.id) return c;
                                    const wasUntrimmed =
                                      c.trimEnd <= c.trimStart ||
                                      c.trimEnd > dur ||
                                      (c.duration>0&&Math.abs(c.trimEnd - c.duration)<0.15);
                                    return {
                                      ...c,
                                      duration: dur,
                                      trimStart: Math.min(c.trimStart, dur),
                                      trimEnd: wasUntrimmed ? Number(dur.toFixed(2)) : c.trimEnd
                                    };
                                  });
                                  return updated;
                                });
                              }
                              const pending = pendingSeekRef.current;
                              const hasPending = pending?.clipId === deckClip.id;
                              const targetT = hasPending
                                ? Math.min(deckClip.trimEnd > 0 ? deckClip.trimEnd : dur, Math.max(deckClip.trimStart, pending.localTime))
                                : isActiveClip ? sourceTimeAt(deckClip,sequenceClockRef.current) : Math.min(deckClip.trimStart, dur || deckClip.trimStart);
                              if (Math.abs(el.currentTime - targetT) > 0.05) {
                                try { el.currentTime = targetT; } catch { /* ignore */ }
                              }
                              if (isActiveClip) {
                                const targetRate = Math.min(4, Math.max(0.25, playbackRate * (deckClip.speed || 1)));
                                if (Math.abs(el.playbackRate - targetRate) > 0.008) el.playbackRate = targetRate;
                                setClipTime(targetT);
                                if (hasPending) {
                                  setSequencePlayhead(pending.sequenceTime);
                                  pendingSeekRef.current = null;
                                }
                                if (playingRef.current && !deckClip.reversed && !deckClip.disabled && clipAtTime(clips,sequenceClockRef.current)?.id===deckClip.id) {
                                  void el.play().catch(() => undefined);
                                }
                              }
                            }}
                            onLoadedData={e => {
                              if (isActiveClip) {
                                setMainVideoReady(true);
                                if (playingRef.current && !deckClip.reversed && !deckClip.disabled && clipAtTime(clips,sequenceClockRef.current)?.id===deckClip.id && e.currentTarget.paused) {
                                  void e.currentTarget.play().catch(() => undefined);
                                }
                              }
                            }}
                            onCanPlay={e => {
                              if (isActiveClip) {
                                setMainVideoReady(true);
                                if (playingRef.current && !deckClip.reversed && !deckClip.disabled && clipAtTime(clips,sequenceClockRef.current)?.id===deckClip.id && e.currentTarget.paused) {
                                  void e.currentTarget.play().catch(() => undefined);
                                }
                              }
                            }}
                            onError={() => {
                              if(isProxy){setUseProxies(false);setPlaying(false);setStatus("Proxy could not be decoded. Switched to originals.");return;}
                              if (useCors) {
                                setNoCorsClipIds(prev => (prev[deckClip.id] ? prev : { ...prev, [deckClip.id]: true }));
                              } else if (isActiveClip) {
                                setMainVideoReady(false);setPlaying(false);setStatus("Preview source cannot be decoded. Relink or transcode the media.");
                              }
                            }}
                            className={`absolute inset-0 h-full w-full ${videoObjectClass} ${
                              isActiveClip ? "" : "pointer-events-none"
                            }`}
                            style={
                              isActiveClip
                                ? {
                                    zIndex: selected.trackId === "V1" ? 2 : selected.trackId === "V2" ? 3 : 4,
                                    filter: fullFilter,
                                    opacity: selected.matteColor || selected.chromaKey.enabled || hasLiveProVfx ? 0 : isVis ? effOpacity : 0,
                                    transform: transformCss,
                                    clipPath: activeClipPath,
                                    mixBlendMode: (selected.transform.blendMode ?? "normal") as React.CSSProperties["mixBlendMode"]
                                  }
                                : isOutgoingClip
                                  ? {
                                      zIndex: 1,
                                      opacity: outTr.opacity,
                                      transform: outTransformCss,
                                      filter: outFilterCss
                                    }
                                  : {
                                      zIndex: 0,
                                      opacity: 0
                                    }
                            }
                          />
                        );
                      })}
                      {/* Split Vertical / Split Horizontal Twin Parting Cinema Doors showing Clip A opening to reveal Clip B! */}
                      {showOutgoingTransition && outTr.splitDoors !== "none" && prevTransitionPoster && (
                        outTr.splitDoors === "vertical" ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={prevTransitionPoster}
                              alt=""
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 z-[5] h-full w-full ${videoObjectClass}`}
                              style={{
                                clipPath: "inset(0 50% 0 0)",
                                transform: `translateX(${(-outTr.splitOpenPct * 2).toFixed(2)}%)`
                              }}
                            />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={prevTransitionPoster}
                              alt=""
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 z-[5] h-full w-full ${videoObjectClass}`}
                              style={{
                                clipPath: "inset(0 0 0 50%)",
                                transform: `translateX(${(outTr.splitOpenPct * 2).toFixed(2)}%)`
                              }}
                            />
                          </>
                        ) : (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={prevTransitionPoster}
                              alt=""
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 z-[5] h-full w-full ${videoObjectClass}`}
                              style={{
                                clipPath: "inset(0 0 50% 0)",
                                transform: `translateY(${(-outTr.splitOpenPct * 2).toFixed(2)}%)`
                              }}
                            />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={prevTransitionPoster}
                              alt=""
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 z-[5] h-full w-full ${videoObjectClass}`}
                              style={{
                                clipPath: "inset(50% 0 0 0)",
                                transform: `translateY(${(outTr.splitOpenPct * 2).toFixed(2)}%)`
                              }}
                            />
                          </>
                        )
                      )}
                      {/* Split-Screen A/B Raw Video Layer on Left of Divider (backed by local RAM cache!) */}
                      {compareGrade && !selected.matteColor && selected.url && (
                        <video
                          ref={abRawVideoRef}
                          src={proxyUrlFor(selected.assetId,resolveMediaUrl(selected.assetId, selected.url))}
                          muted
                          playsInline
                          preload="metadata"
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 h-full w-full ${videoObjectClass}`}
                          style={{
                            zIndex: 6,
                            filter: "none",
                            opacity: isVis ? effOpacity : 0,
                            transform: transformCss,
                            clipPath: `inset(0 ${(100 - abSplitPct).toFixed(1)}% 0 0)`
                          }}
                        />
                      )}
                      {selected.chromaKey.enabled && (
                        <VideoBgRemovalCanvas
                          videoRef={videoRef}
                          chromaKey={selected.chromaKey}
                          filterCss={fullFilter}
                          transformCss={transformCss}
                          opacity={effOpacity}
                        />
                      )}
                      {isVis && hasLiveProVfx && !selected.chromaKey.enabled && !selected.matteColor && (
                        <LiveProVfxCanvas
                          videoRef={videoRef}
                          clipVfx={selected.proVfx}
                          adjustmentLayers={adjustmentLayers}
                          sequenceTime={sequenceTime}
                          filterCss={fullFilter}
                          transformCss={transformCss}
                          clipPath={activeClipPath}
                          opacity={isVis ? effOpacity : 0}
                          videoFitMode={videoFitMode}
                          lightPreview={lightPreview}
                        />
                      )}
                      {penMaskDrawing && selected && (
                        <div
                          onClick={e => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const px = Number(Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100)).toFixed(1));
                            const py = Number(Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100)).toFixed(1));
                            const pts = [...(selected.mask.customPoints ?? []), { x: px, y: py }];
                            updateSelectedClip({ mask: { ...selected.mask, kind: "pen", customPoints: pts } });
                          }}
                          className="absolute inset-0 z-30 cursor-crosshair border border-dashed border-[#ff3746]/45"
                        >
                          <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded bg-black/85 px-2.5 py-0.5 text-[10px] font-medium text-white">
                            Pen Mask Active · Click points on video ({selected.mask.customPoints?.length ?? 0} pts)
                          </div>
                          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none h-full w-full">
                            {(selected.mask.customPoints?.length ?? 0) >= 2 && (
                              <polygon
                                points={(selected.mask.customPoints ?? []).map(p => `${p.x},${p.y}`).join(" ")}
                                fill="rgba(237,28,43,0.14)"
                                stroke="#ed1c2b"
                                strokeWidth="0.6"
                              />
                            )}
                            {(selected.mask.customPoints ?? []).map((p, idx) => (
                              <circle key={idx} cx={p.x} cy={p.y} r="1.2" fill="#ffffff" stroke="#ed1c2b" strokeWidth="0.4" />
                            ))}
                          </svg>
                        </div>
                      )}
                      {flashAlpha > 0.01 && (
                        <div
                          className="pointer-events-none absolute inset-0 z-15"
                          style={{ backgroundColor: flashColor, opacity: Math.min(1, flashAlpha) }}
                        />
                      )}
                      {tr.glitchPx > 1 && (
                        <div
                          className="pointer-events-none absolute inset-0 z-15"
                          style={{
                            background: "linear-gradient(90deg, rgba(255,0,90,0.28), transparent 25%, transparent 75%, rgba(0,220,255,0.28))",
                            transform: `translateX(${tr.glitchPx}px)`,
                            mixBlendMode: "screen"
                          }}
                        />
                      )}
                      {selected.effects.motion === "vhs-scan" && (
                        <div
                          className="pointer-events-none absolute inset-0 z-10 opacity-30"
                          style={{
                            backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 3px)"
                          }}
                        />
                      )}
                    </>
                  );
                })()
              ) : (
                <div className="flex flex-col items-center gap-2 text-center text-[#71717a]">
                  <Video className="h-7 w-7 text-[#71717a]" />
                  <div className="text-[13px] font-medium text-[#a1a1aa]">
                    {clips.length === 0 ? "No clips on timeline" : "No active video at playhead"}
                  </div>
                  <div className="text-[11.5px]">
                    Add a video source from the Media Pool to start editing.
                  </div>
                </div>
              )}

              {activeLayerClips.map(clip => {
                const layerUrl = proxyUrlFor(clip.assetId,resolveMediaUrl(clip.assetId, clip.url));
                return (
                <video
                  key={clip.id+"-"+layerUrl}
                  onError={()=>{if(useProxies){setUseProxies(false);setPlaying(false);setStatus("Layer proxy unavailable; originals restored.");}}}
                  ref={element => { layerVideoRefs.current[clip.id] = element; }}
                  src={layerUrl}
                  crossOrigin={layerUrl.startsWith("blob:") ? undefined : "anonymous"}
                  playsInline
                  muted
                  preload="auto"
                  className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  style={{
                    zIndex: clip.trackId === "V1" ? 1 : clip.trackId === "V2" ? 2 : 3,
                    opacity: clip.transform.opacity / 100,
                    filter: buildVideoFilterCss(clip.color, clip.effects),
                    clipPath: getMaskClipPathCss(clip.mask) || getCropClipPathCss(clip.crop),
                    mixBlendMode: (clip.transform.blendMode ?? "normal") as React.CSSProperties["mixBlendMode"],
                    transform: `translate(${clip.transform.x}%, ${clip.transform.y}%) scale(${clip.transform.scale / 100}) rotate(${clip.transform.rotation}deg) scaleX(${clip.transform.flipH ? -1 : 1}) scaleY(${clip.transform.flipV ? -1 : 1})`
                  }}
                />
                );
              })}

              {/* Live DRIX Vignette Effect Preview */}
              {selected && !selected.disabled && sequenceTime>=selected.startTime && sequenceTime<selected.startTime+getClipSequenceLength(selected) && selected.effects.vignette > 0 && !compareGrade && (
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: `radial-gradient(circle, transparent 42%, rgba(0,0,0,${Math.min(0.86, (selected.effects.vignette / 100) * 0.84).toFixed(2)}) 100%)`
                  }}
                />
              )}
              {selected && !selected.disabled && sequenceTime>=selected.startTime && sequenceTime<selected.startTime+getClipSequenceLength(selected) && selected.effects.glow > 0 && !compareGrade && (
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: "radial-gradient(ellipse at center, rgba(255,235,220,.24), transparent 72%)",
                    opacity: selected.effects.glow / 100,
                    mixBlendMode: "screen"
                  }}
                />
              )}
              {selected && !selected.disabled && sequenceTime>=selected.startTime && sequenceTime<selected.startTime+getClipSequenceLength(selected) && selected.effects.grain > 0 && !compareGrade && (
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    backgroundImage: "repeating-radial-gradient(circle at 17% 29%, rgba(255,255,255,.18) 0 .55px, transparent .8px 2.8px)",
                    opacity: selected.effects.grain / 100 * 0.38,
                    mixBlendMode: "soft-light"
                  }}
                />
              )}
              {selected && !selected.disabled && sequenceTime>=selected.startTime && sequenceTime<selected.startTime+getClipSequenceLength(selected) && selected.effects.chromatic > 0 && !compareGrade && (
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: "linear-gradient(90deg, rgba(255,35,95,.22), transparent 20%, transparent 80%, rgba(35,205,255,.22))",
                    opacity: selected.effects.chromatic / 100,
                    mixBlendMode: "screen"
                  }}
                />
              )}

              {/* Privacy Mosaic / Blur Censor Boxes */}
              {mosaicBoxes
                .filter(box => sequenceTime >= box.startTime && sequenceTime <= box.endTime)
                .map(box => (
                  <div
                    key={box.id}
                    className="pointer-events-none absolute z-20 overflow-hidden rounded-[4px] border border-white/25"
                    style={{
                      left: `${box.x}%`,
                      top: `${box.y}%`,
                      width: `${box.width}%`,
                      height: `${box.height}%`,
                      transform: "translate(-50%, -50%)",
                      backgroundColor:box.mode==="solid"?"#000":undefined,
                      backdropFilter: box.mode==="solid"?"none":`blur(${box.strength}px)`,
                      WebkitBackdropFilter:box.mode==="solid"?"none": `blur(${box.strength}px)`,
                      backgroundImage:
                        box.mode === "pixelate"
                          ? "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0 4px, transparent 4px 8px), repeating-linear-gradient(90deg, rgba(0,0,0,0.16) 0 4px, transparent 4px 8px)"
                          : undefined
                    }}
                  />
                ))}

              {/* Cinema Letterbox / Pillarbox Matte Bars */}
              {letterbox !== "none" && (() => {
                const preset = LETTERBOX_PRESETS.find(p => p.id === letterbox);
                if (!preset) return null;
                if (preset.pillarPct > 0) {
                  return (
                    <>
                      <div className="pointer-events-none absolute inset-y-0 left-0 z-25 bg-black" style={{ width: `${preset.pillarPct}%` }} />
                      <div className="pointer-events-none absolute inset-y-0 right-0 z-25 bg-black" style={{ width: `${preset.pillarPct}%` }} />
                    </>
                  );
                }
                if (preset.barPct > 0) {
                  return (
                    <>
                      <div className="pointer-events-none absolute inset-x-0 top-0 z-25 bg-black" style={{ height: `${preset.barPct}%` }} />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-25 bg-black" style={{ height: `${preset.barPct}%` }} />
                    </>
                  );
                }
                return null;
              })()}

              {/* SMPTE Timecode Burn-In Stamp */}
              {timecodeBurnIn && (
                <div className="pointer-events-none absolute bottom-2.5 right-2.5 z-30 rounded-[3px] border border-white/15 bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-white">
                  {formatTimecode(sequenceTime, fps)}
                </div>
              )}

              {/* Overexposure Zebra Warning Overlay */}
              {showZebras && (
                <div
                  className="pointer-events-none absolute inset-0 z-25"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(135deg, rgba(237,28,43,0.18) 0 4px, transparent 4px 12px)",
                    mixBlendMode: "screen"
                  }}
                >
                  <span className="absolute right-2.5 top-2.5 rounded bg-[#d11a2a]/85 px-1.5 py-0.5 tabular-nums text-[9px] font-semibold uppercase tracking-wider text-white">
                    ZEBRA 95 IRE
                  </span>
                </div>
              )}

              {/* Grid / 9:16 Social Safe Overlay */}
              {gridOverlayMode === "thirds" && (
                <div className="pointer-events-none absolute inset-0 z-25">
                  <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
                  <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
                </div>
              )}
              {gridOverlayMode === "crosshair" && (
                <div className="pointer-events-none absolute inset-0 z-25">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-[#d11a2a]/55" />
                  <div className="absolute inset-x-0 top-1/2 h-px bg-[#d11a2a]/55" />
                  <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ff3746]/45" />
                </div>
              )}
              {gridOverlayMode === "social-safe" && (
                <div className="pointer-events-none absolute inset-0 z-25">
                  <div className="absolute inset-x-0 top-0 h-[12%] border-b border-dashed border-amber-400/70 bg-amber-500/10" />
                  <div className="absolute inset-x-0 bottom-0 h-[22%] border-t border-dashed border-amber-400/70 bg-amber-500/10" />
                  <div className="absolute bottom-[22%] right-0 top-[25%] w-[16%] border-l border-dashed border-amber-400/70 bg-amber-500/10" />
                  <span className="absolute left-2 top-1.5 rounded bg-black/75 px-1.5 py-0.5 tabular-nums text-[8.5px] uppercase text-amber-300">
                    9:16 Social UI Safe Zone
                  </span>
                </div>
              )}

              {compareGrade && selected && (
                <div
                  className="absolute inset-0 z-30 select-none"
                  onPointerDown={e => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const rect = e.currentTarget.getBoundingClientRect();
                    setAbSplitPct(Math.max(5, Math.min(95, Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100))));
                  }}
                  onPointerMove={e => {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setAbSplitPct(Math.max(5, Math.min(95, Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100))));
                  }}
                  onPointerUp={e => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                >
                  <div
                    className="absolute inset-y-0 w-[2px] -translate-x-1/2 cursor-ew-resize bg-white shadow-[0_0_8px_rgba(0,0,0,0.9)]"
                    style={{ left: `${abSplitPct}%` }}
                  >
                    <div className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-[rgba(8,8,12,0.68)] tabular-nums text-[9px] font-bold text-white shadow">
                      A|B
                    </div>
                  </div>
                  <span className="pointer-events-none absolute left-2.5 top-2.5 rounded bg-black/75 px-1.5 py-0.5 tabular-nums text-[9.5px] uppercase tracking-wider text-white">
                    RAW ORIGINAL
                  </span>
                  <span className="pointer-events-none absolute right-2.5 top-2.5 rounded bg-[#d11a2a]/90 px-1.5 py-0.5 tabular-nums text-[9.5px] uppercase tracking-wider text-white">
                    GRADED · {selected.color.preset}
                  </span>
                </div>
              )}

              {/* Live DRIX Procedural Surface Texture Overlay */}
              <VideoTextureOverlay
                texture={canvasBackdrop.texture}
                opacity={canvasBackdrop.textureOpacity ?? 28}
                accent={canvasBackdrop.color}
              />

              {/* Direct Stage Video Pan & Corner Resize Mode */}
              {selected && directResizeMode && (
                <div
                  onPointerDown={e => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    stageDragRef.current = {
                      mode: "move",
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: selected.transform.x,
                      origY: selected.transform.y,
                      origScale: selected.transform.scale
                    };
                  }}
                  onPointerMove={e => {
                    const drag = stageDragRef.current;
                    if (!drag) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    if (drag.mode === "move") {
                      const dxPct = ((e.clientX - drag.startX) / Math.max(1, rect.width)) * 100;
                      const dyPct = ((e.clientY - drag.startY) / Math.max(1, rect.height)) * 100;
                      updateSelectedClip({
                        transform: {
                          ...selected.transform,
                          x: Number(Math.max(-50, Math.min(50, drag.origX + dxPct)).toFixed(1)),
                          y: Number(Math.max(-50, Math.min(50, drag.origY + dyPct)).toFixed(1))
                        }
                      });
                    } else {
                      const delta = ((e.clientX - drag.startX) + (e.clientY - drag.startY)) * 0.45;
                      updateSelectedClip({
                        transform: {
                          ...selected.transform,
                          scale: Math.round(Math.max(30, Math.min(240, drag.origScale + delta)))
                        }
                      });
                    }
                  }}
                  onPointerUp={() => {
                    stageDragRef.current = null;
                  }}
                  onWheel={e => {
                    e.preventDefault();
                    const step = e.deltaY < 0 ? 4 : -4;
                    updateSelectedClip({
                      transform: {
                        ...selected.transform,
                        scale: Math.round(Math.max(30, Math.min(240, selected.transform.scale + step)))
                      }
                    });
                  }}
                  className="absolute inset-0 z-25 cursor-move border border-[#ff3746]/45"
                >
                  <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-[3px] bg-black/75 px-2 py-0.5 text-[10px] font-medium text-[#f5f5f7]">
                    Drag to position · Scroll or pull corner to resize (<span className="tabular-nums">{selected.transform.scale}%</span>)
                  </div>
                  <div
                    onPointerDown={e => {
                      e.stopPropagation();
                      e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
                      stageDragRef.current = {
                        mode: "scale",
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: selected.transform.x,
                        origY: selected.transform.y,
                        origScale: selected.transform.scale
                      };
                    }}
                    title="Drag corner to resize video"
                    className="absolute bottom-2 right-2 h-4 w-4 cursor-nwse-resize rounded-[2px] border-2 border-white bg-[#d11a2a] shadow"
                  />
                </div>
              )}

              {/* Interactive Direct-Manipulation Canvas (Templates, Text, Shapes & Overlays) */}
              <CanvasStageOverlay
                sequenceTime={sequenceTime}
                textLayers={(() => {
                  if (!selected?.cameraTrack?.enabled || selected.cameraTrack.mode !== "attach-overlay" || selected.cameraTrack.attachedItemKind !== "text") {
                    return textLayers;
                  }
                  const el = Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1));
                  const trk = evaluateCameraTrackAtTime(selected.cameraTrack, el);
                  if (!trk) return textLayers;
                  return textLayers.map(t => (t.id === selected.cameraTrack?.attachedItemId ? { ...t, x: trk.x, y: trk.y } : t));
                })()}
                canvasShapes={canvasShapes}
                stickers={(() => {
                  if (!selected?.cameraTrack?.enabled || selected.cameraTrack.mode !== "attach-overlay" || selected.cameraTrack.attachedItemKind !== "sticker") {
                    return stickers;
                  }
                  const el = Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1));
                  const trk = evaluateCameraTrackAtTime(selected.cameraTrack, el);
                  if (!trk) return stickers;
                  return stickers.map(st => (st.id === selected.cameraTrack?.attachedItemId ? { ...st, x: trk.x, y: trk.y } : st));
                })()}
                templateOverlays={templateOverlays}
                activeOverlay={activeOverlay}
                activeOverlayUrl={activeOverlayAsset?.url ?? null}
                otherOverlays={overlays.flatMap((layer,index)=>{const url=assets.find(a=>a.id===layer.assetId)?.url;return index!==selectedOverlayIndex&&url?[{layer,url,index}]:[];})}
                overlayIndex={selectedOverlayIndex}
                showV2={trackState.v2Visible}
                selectedItem={selectedCanvasItem}
                onSelectItem={item => {
                  setSelectedCanvasItem(item);
                  if (item) setInspectorTab("overlay");
                }}
                onUpdateText={(id, patch) => {
                  setTextLayers(prev => prev.map(t => (t.id === id ? { ...t, ...patch } : t)));
                  setDirty(true);
                }}
                onDuplicateText={id => {
                  const found = textLayers.find(t => t.id === id);
                  if (!found) return;
                  const copy: TextLayer = { ...found, id: crypto.randomUUID(), y: Math.min(90, found.y + 8) };
                  setTextLayers(prev => [...prev, copy]);
                  setSelectedCanvasItem({ kind: "text", id: copy.id });
                  setDirty(true);
                }}
                onDeleteText={id => {
                  setTextLayers(prev => prev.filter(t => t.id !== id));
                  setSelectedCanvasItem(null);
                  setDirty(true);
                }}
                onUpdateShape={(id, patch) => {
                  setCanvasShapes(prev => prev.map(s => (s.id === id ? { ...s, ...patch } : s)));
                  setDirty(true);
                }}
                onDuplicateShape={id => {
                  const found = canvasShapes.find(s => s.id === id);
                  if (!found) return;
                  const copy: CanvasShape = { ...found, id: crypto.randomUUID(), y: Math.min(90, found.y + 6) };
                  setCanvasShapes(prev => [...prev, copy]);
                  setSelectedCanvasItem({ kind: "shape", id: copy.id });
                  setDirty(true);
                }}
                onDeleteShape={id => {
                  setCanvasShapes(prev => prev.filter(s => s.id !== id));
                  setSelectedCanvasItem(null);
                  setDirty(true);
                }}
                onUpdateSticker={(id, patch) => {
                  setStickers(prev => prev.map(st => (st.id === id ? { ...st, ...patch } : st)));
                  setDirty(true);
                }}
                onDuplicateSticker={id => {
                  const found = stickers.find(st => st.id === id);
                  if (!found) return;
                  const copy: StickerLayer = { ...found, id: crypto.randomUUID(), y: Math.min(90, found.y + 6) };
                  setStickers(prev => [...prev, copy]);
                  setSelectedCanvasItem({ kind: "sticker", id: copy.id });
                  setDirty(true);
                }}
                onDeleteSticker={id => {
                  setStickers(prev => prev.filter(st => st.id !== id));
                  setSelectedCanvasItem(null);
                  setDirty(true);
                }}
                onUpdateOverlay={patch => {
                  if (!activeOverlay) return;
                  updateActiveOverlay(patch);
                  setDirty(true);
                }}
                onDeleteOverlay={() => {
                  deleteActiveOverlay();
                  setSelectedCanvasItem(null);
                  setDirty(true);
                }}
              />

              {activeCaption && (
                <DrixCaptionStageOverlay
                  cue={activeCaption}
                  currentSec={sequenceTime}
                  captionStyle={captionStyle}
                />
              )}

              {safeGuides && (
                <>
                  <div className="safe-action-guide" />
                  <div className="safe-title-guide" />
                </>
              )}
            </div>
            {isMonitorFullscreen && (
              <div className="absolute bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-black/75 px-4 py-2 text-[12px] text-white backdrop-blur-md">
                <EditorStereoMeter monitor={monitorRef} playing={playing} partial={meterPartial}/>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="rounded px-2 py-0.5 font-medium hover:bg-white/15 cursor-pointer"
                >
                  {playing ? "Pause" : "Play"}
                </button>
                <span className="font-mono text-[11px] text-[#f5f5f7]">
                  {formatTimecode(sequenceTime, fps)} / {formatTimecode(sequenceDuration, fps)}
                </span>
                <button
                  type="button"
                  onClick={() => void document.exitFullscreen?.()}
                  className="rounded bg-white/15 px-2.5 py-0.5 font-medium hover:bg-white/25 cursor-pointer"
                >
                  Exit Fullscreen
                </button>
              </div>
            )}
                </>
              );
            })()}
          </div>

          {/* Compact Program Monitor Controls: Slim Scrubber + Unified Transport + Studio Dock */}
          <div className="shrink-0 border-t border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1">
            {/* Slim Tick-Marked Scrubber Bar */}
            <div
              role="slider"
              tabIndex={sequenceDuration > 0 ? 0 : -1}
              aria-label="Program monitor scrubber"
              aria-valuemin={0}
              aria-valuemax={Math.round(sequenceDuration)}
              aria-valuenow={Math.round(sequenceTime)}
              onPointerDown={e => {
                if (!sequenceDuration) return;
                scrubbingMiniBarRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seekToSequenceTime(ratio * sequenceDuration);
              }}
              onPointerMove={e => {
                if (!scrubbingMiniBarRef.current || !sequenceDuration) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seekToSequenceTime(ratio * sequenceDuration);
              }}
              onPointerUp={e => {
                scrubbingMiniBarRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              onPointerCancel={e => {
                scrubbingMiniBarRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="nle-ruler-ticks relative mb-1 flex h-3 w-full cursor-ew-resize items-center border-b border-white/[0.11] bg-[rgba(8,8,12,0.68)] touch-none select-none"
            >
              {sequenceDuration > 0 && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 -ml-[5px] flex flex-col items-center"
                  style={{ left: `${playheadPercent}%` }}
                >
                  <div
                    className="h-3 w-[10px] bg-[#d11a2a]"
                    style={{ clipPath: "polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)" }}
                  />
                </div>
              )}
            </div>

            {/* Unified Single-Row Broadcast Transport + Timecode */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold tracking-wider text-white">
                  {formatTimecode(sequenceTime, fps)}
                </span>
                <span className="font-mono text-[10px] text-[#71717a]">
                  / {formatTimecode(sequenceDuration, fps)}
                </span>
                <select
                  value={playbackRate}
                  onChange={e => setPlaybackRate(Number(e.target.value))}
                  aria-label="Playback speed"
                  className="compact-ctrl h-5 border-0 bg-transparent px-1 tabular-nums text-[10px] text-[#a1a1aa] hover:text-white focus:outline-none cursor-pointer"
                >
                  <option value={0.5} className="bg-[rgba(8,8,12,0.68)]">0.5×</option>
                  <option value={1} className="bg-[rgba(8,8,12,0.68)]">1.0×</option>
                  <option value={1.5} className="bg-[rgba(8,8,12,0.68)]">1.5×</option>
                  <option value={2} className="bg-[rgba(8,8,12,0.68)]">2.0×</option>
                </select>
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={addMarkerAtPlayhead}
                  disabled={!clips.length}
                  title="Add Marker (M)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={markInAtPlayhead}
                  disabled={!selected}
                  title="Trim source In to playhead"
                  className="flex h-6 w-5 items-center justify-center rounded-[2px] tabular-nums text-[12px] font-semibold text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  &#123;
                </button>
                <button
                  type="button"
                  onClick={markOutAtPlayhead}
                  disabled={!selected}
                  title="Trim source Out to playhead"
                  className="flex h-6 w-5 items-center justify-center rounded-[2px] tabular-nums text-[12px] font-semibold text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  &#125;
                </button>
                <div className="mx-1 h-3.5 w-px bg-white/[0.06]" />
                <button
                  type="button"
                  onClick={() => seekToSequenceTime(0)}
                  disabled={sequenceDuration<=0}
                  title="Go to Start"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepFrame(-1)}
                  disabled={sequenceDuration<=0}
                  title="Step Back 1 Frame (Left Arrow)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  disabled={sequenceDuration<=0}
                  aria-label={playing ? "Pause" : "Play"}
                  title="Play / Pause (Space)"
                  className="flex h-6 w-8 items-center justify-center rounded-[3px] bg-[#d11a2a] text-white hover:bg-[#d11a2a] disabled:opacity-30 cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                </button>
                <EditorStereoMeter monitor={monitorRef} playing={playing} partial={meterPartial}/>
                <EditorDecodeStatus video={videoRef} sourceKey={selectedId+"-"+useProxies} fps={fps}/>
                <button
                  type="button"
                  onClick={() => stepFrame(1)}
                  disabled={sequenceDuration<=0}
                  title="Step Forward 1 Frame (Right Arrow)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => seekToSequenceTime(sequenceDuration)}
                  disabled={sequenceDuration<=0}
                  title="Go to End"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLoopEnabled(v => !v)}
                  title="Loop Sequence Playback"
                  className={`flex h-6 w-6 items-center justify-center rounded-[2px] cursor-pointer ${
                    loopEnabled ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]" : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={handleTogglePlayheadKeyframe}
                  disabled={!selected}
                  title="Stamp / Remove Keyframe at Playhead"
                  className={`flex h-6 w-6 items-center justify-center rounded-[2px] disabled:opacity-30 cursor-pointer ${
                    selected && (selected.keyframes.points ?? []).some(pt => Math.abs(pt.time - Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1))) < 0.08)
                      ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                      : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                  }`}
                >
                  <Diamond className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDirectResizeMode(v => !v)}
                  disabled={!selected}
                  title="Direct Video Resize & Pan on Stage"
                  className={`flex h-6 w-6 items-center justify-center rounded-[2px] disabled:opacity-30 cursor-pointer ${
                    directResizeMode
                      ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                      : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                  }`}
                >
                  <Move className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={exportCurrentFrame}
                  disabled={!selected}
                  title="Export Frame (PNG Snapshot)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMasterMuted(m => !m)}
                  aria-label={masterMuted ? "Unmute" : "Mute"}
                  title="Toggle Master Audio Mute"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
                >
                  {masterMuted ? <VolumeX className="h-3.5 w-3.5 text-[#ff453a]" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickTools(v => !v)}
                  title={showQuickTools ? "Collapse Quick Tools Strip for Even Larger Preview" : "Show Quick Tools Strip"}
                  className={`ml-0.5 rounded-[2px] border px-1.5 py-0.5 text-[9.5px] font-medium cursor-pointer ${
                    showQuickTools
                      ? "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:text-white"
                      : "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                  }`}
                >
                  Tools {showQuickTools ? "▾" : "▸"}
                </button>
              </div>
            </div>

            {/* Compact Quick Studio Modals Strip (Unique tools only — zero sidebar duplicates) */}
            {showQuickTools && (
            <div className="mt-0.5 flex items-center gap-1 overflow-x-auto border-t border-white/[0.08] pt-0.5">
              {(
                [
                  {
                    id: "stabilize",
                    label: "Stabilize",
                    icon: Activity,
                    active: Boolean(selected?.stabilization?.enabled),
                    onClick: () => {
                      setTrackPreviewFrameUrl(captureCurrentFramePreview());
                      setStabTrackModal("stabilize");
                    }
                  },
                  {
                    id: "track",
                    label: "Camera Track",
                    icon: Crosshair,
                    active: Boolean(selected?.cameraTrack?.enabled),
                    onClick: () => {
                      setTrackPreviewFrameUrl(captureCurrentFramePreview());
                      setStabTrackModal("track");
                    }
                  },
                  {
                    id: "audiogen",
                    label: "Audio Gen",
                    icon: AudioWaveform,
                    active: audioGenOpen,
                    onClick: () => setAudioGenOpen(true)
                  },
                  {
                    id: "cover",
                    label: "Cover",
                    icon: ImageIcon,
                    active: Boolean(projectCover?.dataUrl),
                    onClick: () => setCoverModalOpen(true)
                  },
                  {
                    id: "clipper",
                    label: analyzingAudio ? "Clipping…" : "Smart Clipper",
                    icon: Scissors,
                    active: false,
                    onClick: () => void handleSmartClipper()
                  },
                  {
                    id: "copypaste",
                    label: "Copy/Paste FX",
                    icon: Copy,
                    active: copyPasteOpen,
                    onClick: () => setCopyPasteOpen(true)
                  }
                ] as const
              ).map(tool => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={tool.onClick}
                    className={`inline-flex h-5 shrink-0 items-center gap-1 rounded-[2px] border px-1.5 text-[9.5px] font-medium cursor-pointer ${
                      tool.active
                        ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                        : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:border-white/[0.11] hover:text-white"
                    }`}
                  >
                    <Icon className="h-2.5 w-2.5 shrink-0" />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
            </div>
            )}
          </div>
        </section>

        {/* Right Vertical Width Resize Splitter */}
        {!monitorExpanded && rightPanelOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize right inspector width"
            onPointerDown={e => {
              e.currentTarget.setPointerCapture(e.pointerId);
              panelResizeDragRef.current = { side: "right", startX: e.clientX, startW: rightPanelWidth };
            }}
            onPointerMove={e => {
              const drag = panelResizeDragRef.current;
              if (!drag || drag.side !== "right") return;
              setRightPanelWidth(Math.max(220, Math.min(420, Math.round(drag.startW - (e.clientX - drag.startX)))));
            }}
            onPointerUp={e => {
              panelResizeDragRef.current = null;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            }}
            className="w-[4px] shrink-0 cursor-ew-resize bg-[#000000] hover:bg-[#d11a2a]/70 transition-colors select-none touch-none"
          />
        )}

        {/* Right Collapsible & Resizable Precision Inspector Drawer */}
        <aside
          style={{ width: `${rightPanelWidth}px` }}
          className={`flex min-h-0 shrink-0 flex-col border-l border-white/[0.08] bg-[rgba(8,8,12,0.68)] ${
            monitorExpanded || !rightPanelOpen ? "hidden" : ""
          }`}
        >
          <div className="flex h-7 shrink-0 items-center gap-1 overflow-x-auto border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px]">
            {(
              [
                { id: "video", label: "Edit" },
                { id: "color", label: "DRIX Color" },
                { id: "overlay", label: "Graphics" },
                { id: "audio", label: "Audio" },
                { id: "captions", label: "Captions" },
                { id: "autocut", label: "Studio Tools" },
                { id: "pro", label: "Pro Tools" },
                { id: "deliver", label: "Export" }
              ] as const
            ).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setInspectorTab(t.id)}
                className={`h-7 shrink-0 px-1.5 font-medium cursor-pointer ${
                  inspectorTab === t.id
                    ? "border-b-2 border-[#ff3746]/45 text-[#f5f5f7]"
                    : "text-[#a1a1aa] hover:text-[#f5f5f7]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-[12.5px]">
            {/* EDIT & PRO VFX TAB (Clean 4-Sub-Tab Layout: Transform | Animate | Pro VFX | Keying) */}
            {inspectorTab === "video" &&
              (selected ? (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-white">Clip Edit &amp; VFX</div>
                      <div className="truncate text-[10.5px] text-[#71717a]">{selected.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedClip({ transform: { ...DEFAULT_TRANSFORM }, speed: 1 })
                      }
                      title="Reset Transform & Speed"
                      className="rounded p-1 text-[#71717a] hover:bg-white/[0.06] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* 4 Focused Sub-Tabs — zero vertical wall, zero repeated sections */}
                  <div className="grid grid-cols-4 gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[10px]">
                    {(
                      [
                        ["transform", "Transform"],
                        ["animate", "Animate"],
                        ["vfx", "Pro VFX"],
                        ["keying", "Keying"]
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setEditSubTab(id)}
                        className={`truncate rounded-[2px] py-1 font-medium cursor-pointer ${
                          editSubTab === id ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* SUB-TAB 1: TRANSFORM, TRIM & SPEED */}
                  {editSubTab === "transform" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#71717a]">In (sec)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={clipDuration || undefined}
                            value={Number(selected.trimStart.toFixed(2))}
                            onChange={e => trimClipById(selected.id, "trimStart", Number(e.target.value))}
                            className="h-8 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 tabular-nums text-[11.5px] text-white"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#71717a]">Out (sec)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={selected.trimStart}
                            max={clipDuration || undefined}
                            value={Number(selected.trimEnd.toFixed(2))}
                            onChange={e => trimClipById(selected.id, "trimEnd", Number(e.target.value))}
                            className="h-8 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 tabular-nums text-[11.5px] text-white"
                          />
                        </label>
                      </div>

                      {(
                        [
                          { key: "scale", label: "Scale", min: 25, max: 250, unit: "%" },
                          { key: "x", label: "Position X", min: -50, max: 50, unit: "%" },
                          { key: "y", label: "Position Y", min: -50, max: 50, unit: "%" },
                          { key: "rotation", label: "Rotation", min: -180, max: 180, unit: "°" },
                          { key: "opacity", label: "Opacity", min: 0, max: 100, unit: "%" }
                        ] as const
                      ).map(ctrl => (
                        <label key={ctrl.key} className="block space-y-1.5">
                          <div className="flex justify-between text-[11.5px]">
                            <span className="text-[#a1a1aa]">{ctrl.label}</span>
                            <span className="tabular-nums text-[#f5f5f7]">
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

                      <label className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                        <span className="text-[11px] text-[#a1a1aa]">Playback Speed</span>
                        <select
                          value={selected.speed}
                          onChange={e => updateSelectedClip({ speed: Number(e.target.value) })}
                          className="h-7 w-28 rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 tabular-nums text-[11px]"
                        >
                          <option value={0.5}>0.5×</option>
                          <option value={0.75}>0.75×</option>
                          <option value={1}>1.0×</option>
                          <option value={1.25}>1.25×</option>
                          <option value={1.5}>1.5×</option>
                          <option value={2}>2.0×</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {/* SUB-TAB 2: MOTION, KEYFRAMES, SPEED RAMP, CROP & UNIFIED MASK (incl. Pen Mask) */}
                  {editSubTab === "animate" && (
                    <DrixClipControls
                      animation={selected.animation}
                      mask={selected.mask}
                      crop={selected.crop}
                      keyframes={selected.keyframes}
                      clipElapsedSec={Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1))}
                      clipDurationSec={Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1))}
                      blendMode={selected.transform.blendMode}
                      flipH={selected.transform.flipH}
                      flipV={Boolean(selected.transform.flipV)}
                      reversed={selected.reversed}
                      speedCurve={selected.speedCurve}
                      penMaskDrawing={penMaskDrawing}
                      onUpdateAnimation={nextAnim => {
                        updateSelectedClip({ animation: nextAnim });
                        setStatus("Updated clip animation");
                      }}
                      onUpdateMask={nextMask => {
                        updateSelectedClip({ mask: nextMask });
                        setStatus(`Updated video mask: ${nextMask.kind}`);
                      }}
                      onTogglePenMask={() => {
                        setPenMaskDrawing(v => !v);
                        if (!penMaskDrawing) {
                          setStatus("Pen Mask active — click vertices directly on the Program Monitor.");
                        }
                      }}
                      onClearPenMask={() => {
                        setPenMaskDrawing(false);
                        updateSelectedClip({ mask: { ...selected.mask, kind: "none", customPoints: [] } });
                      }}
                      onUpdateCrop={nextCrop => {
                        updateSelectedClip({ crop: nextCrop });
                        setStatus("Updated clip crop framing");
                      }}
                      onAddKeyframeAtPlayhead={handleAddKeyframeAtPlayhead}
                      onDeleteKeyframe={handleDeleteKeyframe}
                      onClearKeyframes={handleClearKeyframes}
                      onApplyMotionPreset={p => {
                        updateSelectedClip({
                          transform: { ...selected.transform, scale: p.startScale, x: 0, y: 0 },
                          keyframes: { enabled: true, endScale: p.endScale, endX: p.endX, endY: p.endY }
                        });
                        setStatus(`Applied motion preset: ${p.label}`);
                      }}
                      onSeekToClipOffset={handleSeekToClipOffset}
                      onUpdateTransform={patch => {
                        updateSelectedClip({ transform: { ...selected.transform, ...patch } });
                      }}
                      onToggleReverse={() => {
                        updateSelectedClip({ reversed: !selected.reversed });
                        setStatus(!selected.reversed ? "Clip Reverse playback enabled" : "Clip Reverse playback disabled");
                      }}
                      onSelectSpeedCurve={curve => {
                        updateSelectedClip({ speedCurve: curve });
                        setStatus(`Applied speed curve: ${curve}`);
                      }}
                    />
                  )}

                  {/* SUB-TAB 3: PRO VFX STUDIO & ADJUSTMENT LAYERS */}
                  {editSubTab === "vfx" && (
                    <div className="space-y-3">
                      <ProVfxStudioPanel
                        vfx={selected.proVfx}
                        onChange={nextVfx => {
                          updateSelectedClip({ proVfx: nextVfx });
                          setDirty(true);
                        }}
                        onReset={() => {
                          updateSelectedClip({ proVfx: { ...DEFAULT_PRO_VFX } });
                          setStatus("Reset clip Pro VFX.");
                        }}
                      />

                      <AdjustmentLayersPanel
                        layers={adjustmentLayers}
                        totalDuration={sequenceDuration}
                        onAdd={() => {
                          const nextLayer: AdjustmentLayer = {
                            id: crypto.randomUUID(),
                            name: `Adjustment Layer ${adjustmentLayers.length + 1}`,
                            startTime: 0,
                            endTime: Math.max(5, Number(sequenceDuration.toFixed(1))),
                            enabled: true,
                            opacity: 100,
                            exposure: 0,
                            contrast: 10,
                            saturation: 8
                          };
                          setAdjustmentLayers(prev => [...prev, nextLayer]);
                          setDirty(true);
                          setStatus(`Added ${nextLayer.name} across timeline.`);
                        }}
                        onUpdate={(id, patch) => {
                          setAdjustmentLayers(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
                          setDirty(true);
                        }}
                        onDelete={id => {
                          setAdjustmentLayers(prev => prev.filter(l => l.id !== id));
                          setDirty(true);
                        }}
                      />
                    </div>
                  )}

                  {/* SUB-TAB 4: SMART AUTO BACKGROUND, CHROMA & LUMA KEY */}
                  {editSubTab === "keying" && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-white">Background &amp; Luma Key</span>
                      <span className="tabular-nums text-[9.5px] text-[#ff453a]">
                        {selected.chromaKey.enabled
                          ? selected.chromaKey.mode === "smart-auto"
                            ? "SMART AUTO"
                            : selected.chromaKey.mode === "luma"
                              ? "LUMA KEY"
                              : "CHROMA"
                          : "OFF"}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ["off", "Off"],
                          ["smart-auto", "Auto"],
                          ["chroma", "Chroma"],
                          ["luma", "Luma"]
                        ] as const
                      ).map(([modeKey, modeLabel]) => {
                        const isActive =
                          modeKey === "off"
                            ? !selected.chromaKey.enabled
                            : selected.chromaKey.enabled && (selected.chromaKey.mode ?? "chroma") === modeKey;
                        return (
                          <button
                            key={modeKey}
                            type="button"
                            onClick={() => {
                              if (modeKey === "off") {
                                updateSelectedClip({ chromaKey: { ...selected.chromaKey, enabled: false } });
                              } else {
                                updateSelectedClip({
                                  chromaKey: {
                                    ...selected.chromaKey,
                                    enabled: true,
                                    mode: modeKey,
                                    similarity: selected.chromaKey.similarity || 0.24,
                                    blend: selected.chromaKey.blend ?? 0.12,
                                    spillSuppression: selected.chromaKey.spillSuppression ?? 0.55
                                  }
                                });
                                if (canvasBackdrop.mode === "black") {
                                  setCanvasBackdrop(prev => ({
                                    ...prev,
                                    mode: "photo",
                                    photoUrl: prev.photoUrl || "/templates/photos/podcast-studio.jpg"
                                  }));
                                }
                                setStatus(
                                  modeKey === "smart-auto"
                                    ? "Smart Auto Background Removal active — pick any studio backdrop below."
                                    : modeKey === "luma"
                                      ? "Luma Key active — adjust brightness threshold & edge smoothness."
                                      : "Chroma Key active — adjust key color, tolerance & spill suppression."
                                );
                              }
                            }}
                            className={`rounded border py-1 text-[10px] font-semibold cursor-pointer ${
                              isActive
                                ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-white"
                                : "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:text-white"
                            }`}
                          >
                            {modeLabel}
                          </button>
                        );
                      })}
                    </div>

                    {selected.chromaKey.enabled && (
                      <div className="space-y-2 rounded-md border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-2.5">
                        {(selected.chromaKey.mode ?? "chroma") !== "smart-auto" && (
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#a1a1aa]">Key color</span>
                            <div className="flex items-center gap-1">
                              {[
                                ["#00b140", "Green"],
                                ["#0047bb", "Blue"],
                                ["#ffffff", "White"]
                              ].map(([hexVal, title]) => (
                                <button
                                  key={hexVal}
                                  type="button"
                                  title={title}
                                  onClick={() =>
                                    updateSelectedClip({ chromaKey: { ...selected.chromaKey, color: hexVal } })
                                  }
                                  className="h-5 w-5 rounded border border-white/25 cursor-pointer"
                                  style={{ background: hexVal }}
                                />
                              ))}
                              <input
                                type="color"
                                value={selected.chromaKey.color}
                                onChange={e =>
                                  updateSelectedClip({ chromaKey: { ...selected.chromaKey, color: e.target.value } })
                                }
                                className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                              />
                            </div>
                          </div>
                        )}
                        <label className="block space-y-0.5">
                          <div className="flex justify-between text-[10.5px]">
                            <span className="text-[#a1a1aa]">Sensitivity</span>
                            <span className="tabular-nums">{Math.round(selected.chromaKey.similarity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={6}
                            max={62}
                            value={Math.round(selected.chromaKey.similarity * 100)}
                            onChange={e =>
                              updateSelectedClip({
                                chromaKey: { ...selected.chromaKey, similarity: Number(e.target.value) / 100 }
                              })
                            }
                            className="studio-slider w-full"
                          />
                        </label>
                        <label className="block space-y-0.5">
                          <div className="flex justify-between text-[10.5px]">
                            <span className="text-[#a1a1aa]">Edge Smoothness</span>
                            <span className="tabular-nums">{Math.round((selected.chromaKey.blend ?? 0.12) * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={2}
                            max={35}
                            value={Math.round((selected.chromaKey.blend ?? 0.12) * 100)}
                            onChange={e =>
                              updateSelectedClip({
                                chromaKey: { ...selected.chromaKey, blend: Number(e.target.value) / 100 }
                              })
                            }
                            className="studio-slider w-full"
                          />
                        </label>
                        <label className="block space-y-0.5">
                          <div className="flex justify-between text-[10.5px]">
                            <span className="text-[#a1a1aa]">Spill Suppression</span>
                            <span className="tabular-nums">{Math.round((selected.chromaKey.spillSuppression ?? 0.55) * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round((selected.chromaKey.spillSuppression ?? 0.55) * 100)}
                            onChange={e =>
                              updateSelectedClip({
                                chromaKey: { ...selected.chromaKey, spillSuppression: Number(e.target.value) / 100 }
                              })
                            }
                            className="studio-slider w-full"
                          />
                        </label>
                        <div className="space-y-1 border-t border-white/[0.11] pt-2">
                          <div className="text-[10px] font-medium text-[#a1a1aa]">Replace Background With:</div>
                          <div className="grid grid-cols-3 gap-1">
                            {STUDIO_TEMPLATE_PHOTOS.slice(0, 6).map(p => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setCanvasBackdrop(prev => ({ ...prev, mode: "photo", photoUrl: p.src }));
                                  setDirty(true);
                                }}
                                className={`overflow-hidden rounded border cursor-pointer ${
                                  canvasBackdrop.mode === "photo" && canvasBackdrop.photoUrl === p.src
                                    ? "border-[#ff3746]/45"
                                    : "border-white/[0.11]"
                                }`}
                                title={p.name}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={p.src} alt={p.name} className="h-8 w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  )}
                </div>
              ) : (
                <p className="py-10 text-center text-[12.5px] text-[#71717a]">
                  Select a clip on V1 to edit transform, animation, VFX, or keying.
                </p>
              ))}

            {/* DRIX COLOR TAB: LIVE SCOPES + TABBED BASIC/WHEELS | LUT & CURVES | LOOKS */}
            {inspectorTab === "color" &&
              (selected ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <div>
                      <span className="text-[12px] font-semibold text-white">DRIX Color</span>
                      <div className="tabular-nums text-[9.5px] text-[#a1a1aa]">{selected.color.preset}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={autoBalanceColor}
                        className="rounded-[3px] border border-white/[0.11] bg-white/[0.06] px-2 py-1 text-[10.5px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:text-white cursor-pointer"
                      >
                        Auto
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedClip({ color: { ...DEFAULT_COLOR_GRADE } })}
                        className="rounded-[3px] border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 py-1 text-[10.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  {/* Live Switchable RGB Histogram / Luma Waveform / RGB Parade / Vectorscope */}
                  <div className="overflow-hidden rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
                    <div className="flex items-center justify-between border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1 tabular-nums text-[9px] uppercase tracking-wider text-[#71717a]">
                      <span>Live Scope</span>
                      <div className="flex items-center gap-1">
                        {(
                          [
                            ["histogram", "Hist"],
                            ["waveform", "Wave"],
                            ["parade", "Parade"],
                            ["vectorscope", "Vec"]
                          ] as const
                        ).map(([m, lbl]) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setScopeMode(m)}
                            className={`rounded-[2px] px-1.5 py-0.5 text-[8.5px] font-semibold cursor-pointer ${
                              scopeMode === m ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <canvas ref={scopeCanvasRef} width={280} height={88} className="block h-[88px] w-full" />
                  </div>

                  {/* 3 Focused Color Sub-Tabs — zero scrolling clutter, zero duplicate .cube loaders */}
                  <div className="grid grid-cols-3 gap-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[10px]">
                    {(
                      [
                        ["basic", "Basic & Wheels"],
                        ["curves", "3D LUT & Curves"],
                        ["looks", `Looks (${Object.keys(COLOR_PRESETS).length})`]
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setColorSubTab(id)}
                        className={`truncate rounded-[2px] py-1 font-medium cursor-pointer ${
                          colorSubTab === id ? "bg-[#d11a2a] text-white" : "text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {colorSubTab === "basic" && (
                    <div className="space-y-3">
                      <div className="rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
                        <ColorWheel
                          label="Primary Color Balance Wheel"
                          temperature={selected.color.temperature}
                          tint={selected.color.tint}
                          exposure={selected.color.exposure}
                          size={146}
                          onChange={({ temperature, tint }) =>
                            updateSelectedClip({
                              color: {
                                ...selected.color,
                                preset: "Custom",
                                temperature,
                                tint
                              }
                            })
                          }
                          onReset={() =>
                            updateSelectedClip({
                              color: {
                                ...selected.color,
                                preset: "Custom",
                                temperature: 0,
                                tint: 0
                              }
                            })
                          }
                        />
                      </div>

                      <ProColorWheelsPanel
                        wheels={selected.colorWheels}
                        showZebras={showZebras}
                        hasMultipleClips={clips.length > 1}
                        onChangeWheels={nextW => updateSelectedClip({ colorWheels: nextW })}
                        onAutoWhiteBalance={handleAutoWhiteBalance}
                        onMatchPreviousClip={() => void handleMatchPreviousClip()}
                        onToggleZebras={() => setShowZebras(v => !v)}
                      />

                      <div className="space-y-2.5 border-t border-white/[0.08] pt-2.5">
                        <div className="tabular-nums text-[9.5px] uppercase tracking-wider text-[#a1a1aa]">
                          Color &amp; Tone
                        </div>
                        {(
                          [
                            {
                              key: "temperature",
                              label: "Temperature",
                              track: "linear-gradient(90deg, #3b82f6 0%, #64748b 50%, #f59e0b 100%)"
                            },
                            {
                              key: "tint",
                              label: "Tint",
                              track: "linear-gradient(90deg, #22c55e 0%, #64748b 50%, #d946ef 100%)"
                            },
                            {
                              key: "saturation",
                              label: "Saturation",
                              track: "linear-gradient(90deg, #525866 0%, #7f8ca3 50%, #ef4444 75%, #3b82f6 100%)"
                            }
                          ] as const
                        ).map(ctrl => (
                          <label key={ctrl.key} className="block space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-[#a1a1aa]">{ctrl.label}</span>
                              <span className="tabular-nums text-[#ff453a]">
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
                              style={{ background: ctrl.track }}
                              className="nle-spectrum-slider w-full"
                            />
                          </label>
                        ))}
                        {(
                          [
                            { key: "exposure", label: "Exposure" },
                            { key: "contrast", label: "Contrast" },
                            { key: "highlights", label: "Highlights" },
                            { key: "shadows", label: "Shadows" }
                          ] as const
                        ).map(ctrl => (
                          <label key={ctrl.key} className="block space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-[#a1a1aa]">{ctrl.label}</span>
                              <span className="tabular-nums text-[#f5f5f7]">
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
                    </div>
                  )}

                  {colorSubTab === "curves" && (
                    <LumetriProColorPanel
                      vfx={selected.proVfx}
                      onChange={nextVfx => {
                        updateSelectedClip({ proVfx: nextVfx });
                        setDirty(true);
                      }}
                    />
                  )}

                  {colorSubTab === "looks" && (
                    <div className="space-y-2.5">
                      <label className="block space-y-1 rounded-[3px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#a1a1aa]">Look Intensity</span>
                          <span className="tabular-nums text-[#f5f5f7]">{selected.effects.filterIntensity ?? 100}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={selected.effects.filterIntensity ?? 100}
                          onChange={e =>
                            updateSelectedClip({
                              effects: { ...selected.effects, filterIntensity: Number(e.target.value) }
                            })
                          }
                          className="studio-slider w-full"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {Object.entries(COLOR_PRESETS).map(([presetName, vals]) => (
                          <button
                            key={presetName}
                            type="button"
                            onClick={() =>
                              updateSelectedClip({ color: { ...vals, preset: presetName } })
                            }
                            className={`rounded-[3px] border px-2 py-1.5 text-left text-[10.5px] cursor-pointer ${
                              selected.color.preset === presetName
                                ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                                : "border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white"
                            }`}
                          >
                            {presetName}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="py-10 text-center text-[12px] text-[#a1a1aa]">
                  Select a clip on the timeline to color grade.
                </p>
              ))}

            {/* AUDIO TAB */}
            {inspectorTab === "audio" && (
              <div className="space-y-4">
                <div className="border-b border-white/[0.08] pb-2.5 text-[12.5px] font-medium text-white">
                  DRIX Studio Audio Mixer
                </div>

                <DrixAudioMixerPanel
                  a1Volume={selected?.audio.volume ?? 1}
                  a1Muted={trackState.a1Muted}
                  a2Volume={musicTracks.find(m=>(m.trackId??"A2")==="A2")?.volume ?? 0.65}
                  a2Muted={trackState.a2Muted}
                  a3Muted={trackState.a3Muted}
                  masterMuted={masterMuted}
                  onChangeA1Volume={v => {
                    if (!selected) return;
                    updateSelectedClip({ audio: { ...selected.audio, volume: v } });
                  }}
                  onToggleA1Mute={() => setTrackState(s => ({ ...s, a1Muted: !s.a1Muted }))}
                  onChangeA2Volume={v => {
                    setMusicTracks(prev => prev.map(m => ((m.trackId??"A2")==="A2" ? { ...m, volume: v } : m)));
                    setDirty(true);
                  }}
                  onToggleA2Mute={() => setTrackState(s => ({ ...s, a2Muted: !s.a2Muted }))}
                  onToggleA3Mute={() => setTrackState(s => ({ ...s, a3Muted: !s.a3Muted }))}
                  onToggleMasterMute={() => setMasterMuted(m => !m)}
                />

                <button
                  type="button"
                  onClick={() => setVoiceoverOpen(true)}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#d11a2a] text-[11px] font-semibold text-white hover:bg-[#d11a2a] cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" /> Record Live Voiceover (Track A2)
                </button>

                {selected && (
                  <ProAudioEqPanel
                    eq5={selected.audio.eq5}
                    pan={selected.audio.pan ?? 0}
                    pitchSemitones={selected.audio.pitchSemitones ?? 0}
                    onChangeEq5={eq5 => updateSelectedClip({ audio: { ...selected.audio, eq5 } })}
                    onChangePan={pan => updateSelectedClip({ audio: { ...selected.audio, pan } })}
                    onChangePitch={pitchSemitones => updateSelectedClip({ audio: { ...selected.audio, pitchSemitones } })}
                  />
                )}

                {selected ? (
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#71717a]">Fade in (s)</span>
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
                          className="h-8 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 tabular-nums text-[11.5px]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#71717a]">Fade out (s)</span>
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
                          className="h-8 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 tabular-nums text-[11.5px]"
                        />
                      </label>
                    </div>

                    {/* DRIX Studio Voice FX & Noise Reduction */}
                    <div className="space-y-2 rounded-md border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-medium text-white">DRIX Studio Voice FX</span>
                        <button
                          type="button"
                          onClick={handleAutoVoiceEnhance}
                          className="rounded bg-[rgba(48,209,88,0.14)] px-2 py-0.5 text-[10px] font-medium text-[#30d158] hover:bg-[rgba(48,209,88,0.14)] cursor-pointer"
                        >
                          Studio Vocal
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {DRIX_VOICE_EFFECTS.map(ve => (
                          <button
                            key={ve.id}
                            type="button"
                            onClick={() => {
                              updateSelectedClip({ audio: { ...selected.audio, voiceEffect: ve.id } });
                              setStatus(`Applied voice effect: ${ve.label}`);
                            }}
                            title={ve.desc}
                            className={`truncate rounded border px-1.5 py-1 text-[10px] cursor-pointer ${
                              (selected.audio.voiceEffect ?? "none") === ve.id
                                ? "border-[#ff3746]/45 bg-white/[0.05] text-white"
                                : "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:text-white"
                            }`}
                          >
                            {ve.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-[#a1a1aa]">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selected.audio.reduceNoise)}
                            onChange={e =>
                              updateSelectedClip({ audio: { ...selected.audio, reduceNoise: e.target.checked } })
                            }
                            className="accent-[#d11a2a]"
                          />
                          <span>Reduce Noise</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selected.audio.normalizeLoudness)}
                            onChange={e =>
                              updateSelectedClip({ audio: { ...selected.audio, normalizeLoudness: e.target.checked } })
                            }
                            className="accent-[#d11a2a]"
                          />
                          <span>Auto Loudness</span>
                        </label>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/[0.08] pt-2 text-[10.5px] text-[#f5f5f7]">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selected.audio.enhanceSpeech)}
                            onChange={e =>
                              updateSelectedClip({ audio: { ...selected.audio, enhanceSpeech: e.target.checked } })
                            }
                            className="accent-[#d11a2a]"
                          />
                          <span className="font-medium text-white">Enhance Speech</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selected.audio.deReverb)}
                            onChange={e =>
                              updateSelectedClip({ audio: { ...selected.audio, deReverb: e.target.checked } })
                            }
                            className="accent-[#d11a2a]"
                          />
                          <span>DeReverb</span>
                        </label>
                      </div>
                      <label className="flex items-center justify-between gap-2 text-[10.5px] text-[#a1a1aa]">
                        <span>Acoustic Room Reverb</span>
                        <select
                          value={selected.audio.roomReverb ?? "none"}
                          onChange={e =>
                            updateSelectedClip({
                              audio: { ...selected.audio, roomReverb: e.target.value as RoomReverbPreset }
                            })
                          }
                          className="h-7 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] text-white"
                        >
                          <option value="none">Dry (Off)</option>
                          <option value="studio-booth">Studio Booth</option>
                          <option value="plate">Vintage Plate</option>
                          <option value="concert-hall">Concert Hall</option>
                          <option value="cathedral">Cathedral Space</option>
                        </select>
                      </label>
                    </div>

                    <div className="space-y-2.5 rounded-md border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-medium text-white">
                          Audio / Video Separation
                        </span>
                        <span className="tabular-nums text-[10px] text-[#71717a]">PCM WAV</span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#71717a]">
                        Non-destructively extract the audio track from this video clip into an
                        independent WAV stem while preserving the original video.
                      </p>
                      <label className="flex items-center justify-between text-[11px] text-[#a1a1aa]">
                        <span>Mute embedded video audio after detach</span>
                        <input
                          type="checkbox"
                          checked={muteVideoOnDetach}
                          onChange={e => setMuteVideoOnDetach(e.target.checked)}
                          className="accent-[#d11a2a]"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={extractingAudio}
                          onClick={() => void handleExtractAudioFromClip(true)}
                          className="h-8 rounded-md bg-[#d11a2a] px-2 text-[11px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer"
                        >
                          {extractingAudio ? "Extracting…" : "Detach to A2 & Library"}
                        </button>
                        <button
                          type="button"
                          disabled={extractingAudio}
                          onClick={() => void handleExtractAudioFromClip(false)}
                          className="h-8 rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.11] disabled:opacity-50 cursor-pointer"
                        >
                          Extract WAV only
                        </button>
                      </div>
                      {extractedStem && (
                        <div className="flex items-center justify-between gap-2 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5">
                          <div className="min-w-0">
                            <div className="truncate text-[11px] text-[#f5f5f7]">
                              {extractedStem.filename}
                            </div>
                            <div className="tabular-nums text-[10px] text-[#71717a]">
                              {formatBytes(extractedStem.size)}
                              {extractedStem.savedToLibrary ? " · Saved to Library" : ""}
                            </div>
                          </div>
                          <a
                            href={extractedStem.url}
                            download={extractedStem.filename}
                            className="shrink-0 inline-flex items-center gap-1 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 py-1 text-[10.5px] text-white hover:border-white/[0.11]"
                          >
                            <Download className="h-3 w-3" /> WAV
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-[12px] text-[#71717a]">Select a clip to adjust A1 gain.</p>
                )}

                <div className="space-y-3 border-t border-white/[0.08] pt-4">
                  <div className="text-[12px] font-medium text-[#a1a1aa]">A2 music bed</div>
                  {primaryMusic ? (
                    <div className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-medium text-white">
                          {primaryMusic.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            handleTimelineDeleteAudio(primaryMusic.id);
                          }}
                          className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <label className="flex items-center justify-between text-[11.5px] text-[#a1a1aa]">
                        <span title="Preview applies fixed attenuation; cloud export performs sidechain ducking.">Cloud ducking (preview reduced)</span>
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
                          className="accent-[#d11a2a]"
                        />
                      </label>
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-[#71717a]">
                      Add an audio file from Media Pool → Audio.
                    </p>
                  )}

                  <Link
                    href={`/audio?project=${projectId}`}
                    className="flex h-8 w-full items-center justify-center rounded-md border border-white/[0.11] bg-white/[0.06] text-[12px] font-medium text-[#f5f5f7] hover:border-white/[0.11]"
                  >
                    Open Audio Studio
                  </Link>
                </div>
              </div>
            )}

            {/* GRAPHICS & DRIX STAGE INSPECTOR TAB */}
            {inspectorTab === "overlay" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                  <span className="text-[12px] font-medium text-white">Canvas &amp; Graphics</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        addPresetTextLayer({
                          text: "NEW TITLE",
                          style: "title",
                          y: 50,
                          fontSize: 24,
                          color: "#FFFFFF",
                          bgColor: "#000000",
                          bgOpacity: 0,
                          strokeColor: "#000000",
                          strokeWidth: 2,
                          animation: "pop"
                        });
                      }}
                      className="rounded-[2px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[10px] text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                    >
                      + Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setBinSection("canvas")}
                      className="rounded-[2px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[10px] text-[#ff453a] hover:border-[#ff3746]/45 cursor-pointer"
                    >
                      Elements
                    </button>
                  </div>
                </div>

                {/* Active Video Template Overlay Editor */}
                {(() => {
                  const selTpl =
                    selectedCanvasItem?.kind === "template"
                      ? templateOverlays.find(t => t.id === selectedCanvasItem.id) ?? null
                      : templateOverlays[templateOverlays.length - 1] ?? null;
                  if (!selTpl) return null;
                  const updateTpl = (patch: Partial<LiveGraphicTemplate>) => {
                    setTemplateOverlays(prev =>
                      prev.map(item =>
                        item.id === selTpl.id ? { ...item, template: { ...item.template, ...patch } } : item
                      )
                    );
                    setDirty(true);
                  };
                  return (
                    <div className="space-y-2 rounded-[2px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="truncate text-[11px] font-semibold text-[#ff453a]">
                          Template ({templateOverlays.length}): {selTpl.template.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTemplateOverlays(prev => prev.filter(item => item.id !== selTpl.id));
                            setSelectedCanvasItem(null);
                            setDirty(true);
                          }}
                          className="text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        value={selTpl.template.title}
                        onChange={e => updateTpl({ title: e.target.value })}
                        placeholder="Template headline"
                        className="h-7 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                      />
                      <input
                        value={selTpl.template.subtitle}
                        onChange={e => updateTpl({ subtitle: e.target.value })}
                        placeholder="Template subtitle"
                        className="h-6 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px] text-[#f5f5f7]"
                      />
                      <DrixFontPicker
                        compact
                        value={selTpl.template.fontFamily || "'Playfair Display', serif"}
                        onChange={fontStack => updateTpl({ fontFamily: fontStack })}
                      />
                      <div className="grid grid-cols-2 gap-2 text-[10px] text-[#a1a1aa]">
                        <label className="space-y-0.5">
                          Start (s)
                          <input
                            type="number"
                            step={0.5}
                            min={0}
                            value={selTpl.startTime}
                            onChange={e => {
                              setTemplateOverlays(prev =>
                                prev.map(i => (i.id === selTpl.id ? { ...i, startTime: Math.max(0, Number(e.target.value)) } : i))
                              );
                              setDirty(true);
                            }}
                            className="h-6 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 tabular-nums text-white"
                          />
                        </label>
                        <label className="space-y-0.5">
                          End (s)
                          <input
                            type="number"
                            step={0.5}
                            min={0.5}
                            value={selTpl.endTime}
                            onChange={e => {
                              setTemplateOverlays(prev =>
                                prev.map(i => (i.id === selTpl.id ? { ...i, endTime: Math.max(0.5, Number(e.target.value)) } : i))
                              );
                              setDirty(true);
                            }}
                            className="h-6 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 tabular-nums text-white"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-[10px] text-[#a1a1aa]">
                          Accent
                          <input
                            type="color"
                            value={selTpl.template.accent}
                            onChange={e => updateTpl({ accent: e.target.value })}
                            className="h-5 w-7 cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                        <label className="flex-1 text-[10px] text-[#a1a1aa]">
                          Opacity {selTpl.opacity}%
                          <input
                            type="range"
                            min={15}
                            max={100}
                            value={selTpl.opacity}
                            onChange={e => {
                              setTemplateOverlays(prev =>
                                prev.map(i => (i.id === selTpl.id ? { ...i, opacity: Number(e.target.value) } : i))
                              );
                              setDirty(true);
                            }}
                            className="studio-slider w-full"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })()}

                {/* Active Selected Text Layer Editor */}
                {(() => {
                  const selText =
                    selectedCanvasItem?.kind === "text"
                      ? textLayers.find(t => t.id === selectedCanvasItem.id) ?? null
                      : textLayers[textLayers.length - 1] ?? null;
                  if (!selText) return null;
                  return (
                    <div className="space-y-2.5 rounded-[2px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#ff453a]">
                          Text Layer ({textLayers.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTextLayers(prev => prev.filter(t => t.id !== selText.id));
                            setSelectedCanvasItem(null);
                            setDirty(true);
                          }}
                          className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {textLayers.length > 1 && (
                        <select
                          value={selText.id}
                          onChange={e => setSelectedCanvasItem({ kind: "text", id: e.target.value })}
                          className="h-6 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px]"
                        >
                          {textLayers.map(t => (
                            <option key={t.id} value={t.id}>{t.text}</option>
                          ))}
                        </select>
                      )}
                      <input
                        value={selText.text}
                        onChange={e => {
                          setTextLayers(prev =>
                            prev.map(t => (t.id === selText.id ? { ...t, text: e.target.value } : t))
                          );
                          setDirty(true);
                        }}
                        placeholder="Heading text"
                        className="h-7 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white focus:border-[#ff3746]/45 focus:outline-none"
                      />
                      <input
                        value={selText.subtitle ?? ""}
                        onChange={e => {
                          setTextLayers(prev =>
                            prev.map(t => (t.id === selText.id ? { ...t, subtitle: e.target.value } : t))
                          );
                          setDirty(true);
                        }}
                        placeholder="Optional subtitle line"
                        className="h-6 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px] text-[#f5f5f7] focus:border-[#ff3746]/45 focus:outline-none"
                      />
                      <div className="space-y-1">
                        <span className="text-[10px] text-[#a1a1aa]">DRIX Studio Font (112)</span>
                        <DrixFontPicker
                          compact
                          value={selText.fontFamily}
                          onChange={fontStack => {
                            setTextLayers(prev =>
                              prev.map(t => (t.id === selText.id ? { ...t, fontFamily: fontStack } : t))
                            );
                            setDirty(true);
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#a1a1aa]">
                          <span>DRIX Text Effect</span>
                          <select
                            value={selText.textEffect ?? "none"}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t =>
                                  t.id === selText.id ? { ...t, textEffect: e.target.value as DrixTextEffect } : t
                                )
                              );
                              setDirty(true);
                            }}
                            className="h-6 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1 text-[10px] text-white"
                          >
                            {DRIX_TEXT_EFFECTS.map(ef => (
                              <option key={ef.id} value={ef.id}>
                                {ef.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex items-end gap-1.5 pb-1 text-[10.5px] text-[#f5f5f7] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selText.uppercase)}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t => (t.id === selText.id ? { ...t, uppercase: e.target.checked } : t))
                              );
                              setDirty(true);
                            }}
                            className="accent-[#d11a2a]"
                          />
                          <span>UPPERCASE</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#a1a1aa]">
                          <span>Text</span>
                          <input
                            type="color"
                            value={selText.color}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t => (t.id === selText.id ? { ...t, color: e.target.value } : t))
                              );
                              setDirty(true);
                            }}
                            className="h-6 w-full cursor-pointer border border-white/[0.08] bg-transparent"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#a1a1aa]">
                          <span>Pill Fill</span>
                          <input
                            type="color"
                            value={selText.bgColor}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t => (t.id === selText.id ? { ...t, bgColor: e.target.value } : t))
                              );
                              setDirty(true);
                            }}
                            className="h-6 w-full cursor-pointer border border-white/[0.08] bg-transparent"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#a1a1aa]">
                          <span>Animate</span>
                          <select
                            value={selText.animation}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t =>
                                  t.id === selText.id
                                    ? { ...t, animation: e.target.value as TextLayer["animation"] }
                                    : t
                                )
                              );
                              setDirty(true);
                            }}
                            className="h-6 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1 text-[10px]"
                          >
                            <option value="none">None</option>
                            <option value="pop">Pop</option>
                            <option value="fade">Fade</option>
                            <option value="slide-up">Slide Up</option>
                          </select>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block space-y-1">
                          <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                            <span>Size</span>
                            <span className="tabular-nums">{selText.fontSize}px</span>
                          </div>
                          <input
                            type="range"
                            min={12}
                            max={48}
                            value={selText.fontSize}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t =>
                                  t.id === selText.id ? { ...t, fontSize: Number(e.target.value) } : t
                                )
                              );
                              setDirty(true);
                            }}
                            className="studio-slider w-full"
                          />
                        </label>
                        <label className="block space-y-1">
                          <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                            <span>Box Fill</span>
                            <span className="tabular-nums">{selText.bgOpacity}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={selText.bgOpacity}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t =>
                                  t.id === selText.id ? { ...t, bgOpacity: Number(e.target.value) } : t
                                )
                              );
                              setDirty(true);
                            }}
                            className="studio-slider w-full"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })()}

                {/* Active Graphic Element / Shape Editor */}
                {(() => {
                  const selShape =
                    selectedCanvasItem?.kind === "shape"
                      ? canvasShapes.find(s => s.id === selectedCanvasItem.id) ?? null
                      : canvasShapes[canvasShapes.length - 1] ?? null;
                  if (!selShape) return null;
                  return (
                    <div className="space-y-2 rounded-[2px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#ffd60a]">
                          Graphic Element ({canvasShapes.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCanvasShapes(prev => prev.filter(s => s.id !== selShape.id));
                            setSelectedCanvasItem(null);
                            setDirty(true);
                          }}
                          className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        value={selShape.label}
                        onChange={e => {
                          setCanvasShapes(prev =>
                            prev.map(s => (s.id === selShape.id ? { ...s, label: e.target.value } : s))
                          );
                          setDirty(true);
                        }}
                        placeholder="Badge / Bar Label"
                        className="h-7 w-full rounded-[2px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center justify-between text-[10px] text-[#a1a1aa]">
                          <span>Fill</span>
                          <input
                            type="color"
                            value={selShape.fill === "transparent" ? "#141820" : selShape.fill}
                            onChange={e => {
                              setCanvasShapes(prev =>
                                prev.map(s => (s.id === selShape.id ? { ...s, fill: e.target.value } : s))
                              );
                              setDirty(true);
                            }}
                            className="h-5 w-8 cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                        <label className="flex items-center justify-between text-[10px] text-[#a1a1aa]">
                          <span>Accent</span>
                          <input
                            type="color"
                            value={selShape.accent}
                            onChange={e => {
                              setCanvasShapes(prev =>
                                prev.map(s => (s.id === selShape.id ? { ...s, accent: e.target.value } : s))
                              );
                              setDirty(true);
                            }}
                            className="h-5 w-8 cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })()}

                {/* V2 Logo Overlay */}
                {activeOverlay ? (
                  <div className="space-y-3 rounded-[2px] border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-2.5">
                    <div className="flex items-center justify-between">
                      <select aria-label="Select image layer" value={selectedOverlayIndex} onChange={e=>setOverlayIndex(Number(e.target.value))} className="min-w-0 flex-1 bg-[#17171e] text-[11px] text-white">{overlays.map((layer,i)=><option value={i} key={i}>{layer.name}</option>)}</select>
                      <button
                        type="button"
                        onClick={() => {
                          deleteActiveOverlay();
                          setDirty(true);
                        }}
                        className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {(
                      [
                        { key: "x", label: "Horizontal X", min: 5, max: 95, unit: "%" },
                        { key: "y", label: "Vertical Y", min: 5, max: 95, unit: "%" },
                        { key: "scale", label: "Scale", min: 5, max: 50, unit: "%" },
                        { key: "opacity", label: "Opacity", min: 10, max: 100, unit: "%" }
                      ] as const
                    ).map(ctrl => (
                      <label key={ctrl.key} className="block space-y-1">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-[#a1a1aa]">{ctrl.label}</span>
                          <span className="tabular-nums">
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
                            updateActiveOverlay({[ctrl.key]:Number(e.target.value)});
                            setDirty(true);
                          }}
                          className="studio-slider w-full"
                        />
                      </label>
                    ))}
                  </div>
                ) : (
                  textLayers.length === 0 &&
                  canvasShapes.length === 0 && (
                    <p className="text-[11.5px] text-[#71717a]">
                      Add <strong>Text</strong>, <strong>Elements</strong> from the left Canvas tab, or
                      drop a transparent PNG logo from <strong>Media → Logos</strong> — then drag and resize
                      everything live inside the video monitor.
                    </p>
                  )
                )}
              </div>
            )}

            {/* CAPTIONS TAB */}
            {inspectorTab === "captions" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <span className="text-[12.5px] font-medium text-white">
                    Captions ({captions.length})
                  </span>
                  <button
                    type="button"
                    onClick={addCaptionAtPlayhead}
                    className="inline-flex items-center gap-1 rounded-md bg-[#d11a2a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add cue
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={!selected || transcribing}
                    onClick={() => setAutoCaptionsOpen(true)}
                    className="rounded-[3px] bg-[#d11a2a] py-1.5 text-[11px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
                  >
                    {transcribing ? "Transcribing…" : "Auto Captions Studio"}
                  </button>
                  <button
                    type="button"
                    onClick={() => srtInputRef.current?.click()}
                    className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1.5 text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
                  >
                    Import .SRT / .VTT
                  </button>
                  <input
                    ref={srtInputRef}
                    type="file"
                    accept=".srt,.vtt,text/vtt,application/x-subrip"
                    className="hidden"
                    onChange={e => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void importSubtitleFile(f);
                    }}
                  />
                </div>

                {captions.length > 0 && (
                  <>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => downloadSubtitles("srt")}
                        className="rounded-md border border-white/[0.08] bg-white/[0.06] py-1 tabular-nums text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
                      >
                        Export .SRT
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadSubtitles("vtt")}
                        className="rounded-md border border-white/[0.08] bg-white/[0.06] py-1 tabular-nums text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
                      >
                        Export .VTT
                      </button>
                    </div>
                    {/* Batch Caption Timing, Merge, Auto-Cap & Find/Replace */}
                    <div className="space-y-1.5 rounded-[4px] border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
                      <div className="grid grid-cols-4 gap-1 text-[9.5px]">
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => shiftCaptionsTiming(prev, -0.25));
                            setDirty(true);
                            setStatus("Shifted all captions −0.25s");
                          }}
                          className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 tabular-nums text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                        >
                          −0.25s
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => shiftCaptionsTiming(prev, 0.25));
                            setDirty(true);
                            setStatus("Shifted all captions +0.25s");
                          }}
                          className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 tabular-nums text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                        >
                          +0.25s
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => mergeShortCaptionCues(prev, 1.2));
                            setDirty(true);
                            setStatus("Merged adjacent short caption cues");
                          }}
                          className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                        >
                          Merge
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => autoCapitalizeCaptions(prev));
                            setDirty(true);
                            setStatus("Auto-capitalized caption sentences");
                          }}
                          className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1 text-[#f5f5f7] hover:border-[#ff3746]/45 cursor-pointer"
                        >
                          Auto-Cap
                        </button>
                      </div>
                      <div className="grid grid-cols-[1fr_1fr_auto] gap-1">
                        <input
                          value={captionFind}
                          onChange={e => setCaptionFind(e.target.value)}
                          placeholder="Find word…"
                          className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
                        />
                        <input
                          value={captionReplace}
                          onChange={e => setCaptionReplace(e.target.value)}
                          placeholder="Replace…"
                          className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-white"
                        />
                        <button
                          type="button"
                          disabled={!captionFind.trim()}
                          onClick={() => {
                            const res = findReplaceCaptions(captions, captionFind, captionReplace);
                            setCaptions(res.cues);
                            setDirty(true);
                            setStatus(`Replaced ${res.count} occurrence(s) in captions.`);
                          }}
                          className="h-7 rounded bg-[#d11a2a] px-2 text-[10px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-35 cursor-pointer"
                        >
                          Fix
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  {(["bottom", "center", "top"] as const).map(pos => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setCaptionStyle(s => ({ ...s, position: pos }))}
                      className={`rounded-md border py-1 text-[11px] capitalize cursor-pointer ${
                        captionStyle.position === pos
                          ? "border-[#ff3746]/45 bg-white/[0.06] text-white"
                          : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]"
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>

                {/* 54 Dynamic DRIX Studio Caption Templates + Exact Word-Level Sync */}
                <div className="space-y-2.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-white">
                      DRIX Caption Templates ({DRIX_CAPTION_STYLES.length})
                    </span>
                    <span className="tabular-nums text-[9.5px] font-medium text-[#ff453a]">
                      Word-Level Sync
                    </span>
                  </div>
                  <DrixCaptionTemplateGallery
                    variant="inspector"
                    selectedPreset={captionStyle.preset}
                    sampleText={activeCaption?.text || captions[0]?.text}
                    wordMotionOverride={captionStyle.wordMotionOverride}
                    onSelectPreset={cs => {
                      setCaptionStyle(s => ({
                        ...s,
                        preset: cs.id,
                        highlightColor: cs.highlightColor,
                        uppercase: cs.uppercase,
                        karaokeWordHighlight: cs.karaoke,
                        background: cs.bgColor !== "transparent",
                        wordMotionOverride: "auto"
                      }));
                      setDirty(true);
                    }}
                  />
                  <div className="space-y-1 pt-0.5 text-[10.5px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#a1a1aa]">Word Animation</span>
                      <span className="text-[9px] text-[#a1a1aa]">
                        {captionStyle.wordMotionOverride === "auto"
                          ? "Template Default"
                          : DRIX_CAPTION_MOTIONS.find(m => m.id === captionStyle.wordMotionOverride)?.label ||
                            captionStyle.wordMotionOverride}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCaptionStyle(s => ({ ...s, wordMotionOverride: "auto" }));
                          setDirty(true);
                        }}
                        className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-medium cursor-pointer ${
                          captionStyle.wordMotionOverride === "auto"
                            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                            : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        Auto
                      </button>
                      {DRIX_CAPTION_MOTIONS.slice(0, 8).map(mot => (
                        <button
                          key={mot.id}
                          type="button"
                          onClick={() => {
                            setCaptionStyle(s => ({ ...s, wordMotionOverride: mot.id }));
                            setDirty(true);
                          }}
                          className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-medium cursor-pointer ${
                            captionStyle.wordMotionOverride === mot.id
                              ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white"
                              : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                          }`}
                        >
                          {mot.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10.5px]">
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span className="text-[#a1a1aa]">Font Size</span>
                        <span className="tabular-nums text-white">{captionStyle.fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={14}
                        max={46}
                        value={captionStyle.fontSize}
                        onChange={e => {
                          setCaptionStyle(s => ({ ...s, fontSize: Number(e.target.value) }));
                          setDirty(true);
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-1 text-[#a1a1aa]">
                      <span>Word Pop</span>
                      <input
                        type="color"
                        value={captionStyle.highlightColor}
                        onChange={e => {
                          setCaptionStyle(s => ({ ...s, highlightColor: e.target.value }));
                          setDirty(true);
                        }}
                        className="h-6 w-8 cursor-pointer border-0 bg-transparent"
                      />
                    </label>
                  </div>
                  <label className="block space-y-0.5 text-[10.5px]">
                    <div className="flex justify-between">
                      <span className="text-[#a1a1aa]">Speech Sync Fine-Tune</span>
                      <span className="tabular-nums text-[#f5f5f7]">
                        {captionStyle.syncOffsetMs > 0 ? `+${captionStyle.syncOffsetMs}ms` : `${captionStyle.syncOffsetMs}ms`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-300}
                      max={300}
                      step={10}
                      value={captionStyle.syncOffsetMs}
                      onChange={e => {
                        setCaptionStyle(s => ({ ...s, syncOffsetMs: Number(e.target.value) }));
                        setDirty(true);
                      }}
                      className="studio-slider w-full"
                    />
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#a1a1aa]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captionStyle.karaokeWordHighlight}
                        onChange={e => {
                          setCaptionStyle(s => ({ ...s, karaokeWordHighlight: e.target.checked }));
                          setDirty(true);
                        }}
                        className="accent-[#d11a2a]"
                      />
                      <span>Word Sync</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captionStyle.uppercase}
                        onChange={e => {
                          setCaptionStyle(s => ({ ...s, uppercase: e.target.checked }));
                          setDirty(true);
                        }}
                        className="accent-[#d11a2a]"
                      />
                      <span>ALL CAPS</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captionStyle.showSpeaker}
                        onChange={e => {
                          setCaptionStyle(s => ({ ...s, showSpeaker: e.target.checked }));
                          setDirty(true);
                        }}
                        className="accent-[#d11a2a]"
                      />
                      <span>Speaker</span>
                    </label>
                  </div>
                  {captions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSplitViralCaptions}
                      className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[10.5px] font-medium text-[#f5f5f7] hover:border-[#ff3746]/45 hover:bg-[rgba(209,26,42,0.16)] hover:text-white cursor-pointer"
                    >
                      Auto-Split into Punchy 3-Word Captions
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {captions.map(cue => (
                    <div
                      key={cue.id}
                      className="space-y-1.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5"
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
                          className="h-6 w-24 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[11px] text-white"
                        />
                        <div className="flex items-center gap-1 tabular-nums text-[10.5px]">
                          <input
                            type="number"
                            step="0.1"
                            value={cue.start}
                            onChange={e =>
                              setCaptions(prev =>
                                prev.map(c =>
                                  c.id === cue.id ? { ...c, start: Number(e.target.value), words: undefined } : c
                                )
                              )
                            }
                            className="h-6 w-12 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1 text-center"
                          />
                          <span>–</span>
                          <input
                            type="number"
                            step="0.1"
                            value={cue.end}
                            onChange={e =>
                              setCaptions(prev =>
                                prev.map(c =>
                                  c.id === cue.id ? { ...c, end: Number(e.target.value), words: undefined } : c
                                )
                              )
                            }
                            className="h-6 w-12 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1 text-center"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => prev.filter(c => c.id !== cue.id));
                            setDirty(true);
                          }}
                          className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={cue.text}
                        onChange={e => {
                          setCaptions(prev =>
                            prev.map(c => (c.id === cue.id ? { ...c, text: e.target.value, words: undefined } : c))
                          );
                          setDirty(true);
                        }}
                        className="w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1.5 text-[12px] text-white focus:border-white/[0.11] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* DRIX STUDIO AUTOMATION + SILENCE CUT + VERSION HISTORY */}
            {inspectorTab === "autocut" && (
              <div className="space-y-4">
                <DrixAutoSuitePanel
                  hasSelected={Boolean(selected)}
                  hasClips={clips.length > 0}
                  analyzingBeats={analyzingBeats}
                  beatCount={detectedBeats.length}
                  estimatedBpm={estimatedBpm}
                  analyzingScenes={sceneScanBusy}
                  hasCaptions={captions.length > 0}
                  onAutoViralEdit={handleAutoViralEdit}
                  onSplitViralCaptions={handleSplitViralCaptions}
                  onAutoBeatDetect={() => void handleAutoBeatDetect()}
                  onAutoCutToBeats={handleAutoCutToBeats}
                  onAutoReframe={handleAutoReframe}
                  onAutoSceneSplit={() => void analyzeSelectedScenes()}
                  onAutoDynamicZoom={handleAutoDynamicZoom}
                />
                <div className="border-b border-white/[0.08] pb-2.5">
                  <div className="text-[12.5px] font-medium text-white">Automated silence cut</div>
                  <p className="mt-0.5 text-[11px] text-[#71717a]">
                    Non-destructive pause detection via real Web Audio analysis. Original media is
                    never altered.
                  </p>
                </div>

                {selected ? (
                  <div className="space-y-3.5">
                    <label className="block space-y-1.5">
                      <div className="flex justify-between text-[11.5px]">
                        <span className="text-[#a1a1aa]">Silence threshold</span>
                        <span className="tabular-nums text-[#f5f5f7]">{silenceThresholdDb} dB</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={-18}
                        step={1}
                        value={silenceThresholdDb}
                        onChange={e => setSilenceThresholdDb(Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <div className="flex justify-between text-[11.5px]">
                        <span className="text-[#a1a1aa]">Minimum pause duration</span>
                        <span className="tabular-nums text-[#f5f5f7]">{minSilenceSec.toFixed(1)}s</span>
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={2.5}
                        step={0.1}
                        value={minSilenceSec}
                        onChange={e => setMinSilenceSec(Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </label>

                    <button
                      type="button"
                      disabled={analyzingAudio}
                      onClick={() => void runSilenceAnalysis()}
                      className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-white/[0.11] bg-white/[0.06] text-[12px] font-medium text-white hover:border-white/[0.11] disabled:opacity-45 cursor-pointer"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                      {analyzingAudio ? "Analyzing audio…" : "Analyze selected clip"}
                    </button>

                    {silenceAnalysis && (
                      <div className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#a1a1aa]">Detected pauses</span>
                          <span className="tabular-nums text-white">
                            {silenceAnalysis.removedPauses.length}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#a1a1aa]">Time saved</span>
                          <span className="tabular-nums text-[#30d158]">
                            {silenceAnalysis.timeSavedSeconds}s
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#a1a1aa]">Resulting segments</span>
                          <span className="tabular-nums text-white">
                            {silenceAnalysis.keptSegments.length}
                          </span>
                        </div>

                        {silenceAnalysis.removedPauses.length > 0 ? (
                          <button
                            type="button"
                            onClick={applyAutoCut}
                            className="flex h-8 w-full items-center justify-center rounded-md bg-[#d11a2a] text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
                          >
                            Apply auto-cut (reversible)
                          </button>
                        ) : (
                          <p className="text-[11px] text-[#71717a]">
                            No long silent pauses found at {silenceThresholdDb} dB. Try raising the
                            threshold slightly.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="py-6 text-center text-[12px] text-[#71717a]">
                    Select a video clip on V1 to analyze pauses.
                  </p>
                )}

                {/* Project Version History & Rollback */}
                <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-white">
                      Version history ({versions.length})
                    </span>
                    <button
                      type="button"
                      disabled={!clips.length}
                      onClick={saveVersionSnapshot}
                      className="rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2 py-0.5 text-[11px] text-[#f5f5f7] hover:border-white/[0.11] disabled:opacity-35 cursor-pointer"
                    >
                      Save snapshot
                    </button>
                  </div>
                  {versions.length > 0 ? (
                    <div className="space-y-1.5">
                      {versions.map(v => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11px]"
                        >
                          <div>
                            <div className="font-medium text-[#f5f5f7]">{v.label}</div>
                            <div className="tabular-nums text-[10px] text-[#71717a]">
                              {v.clipCount} clips
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => restoreVersion(v)}
                            className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-0.5 text-[10.5px] text-white hover:border-white/[0.11] cursor-pointer"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#71717a]">
                      Save timeline snapshots before major edits to roll back anytime.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* DELIVER TAB: INSTANT BAKED RENDER + CLOUD FFMPEG MP4 */}
            {inspectorTab === "deliver" && (
              <div className="space-y-4">
                <div className="border-b border-white/[0.08] pb-2.5 text-[12.5px] font-medium text-white">
                  Render & export edited video
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#71717a]">Resolution</span>
                    <select
                      value={exportRes}
                      onChange={e => {
                        setExportRes(e.target.value as ProjectSpecs["resolution"]);
                        setDirty(true);
                      }}
                      className="h-8 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 tabular-nums text-[11.5px]"
                    >
                      <option value="720p">720p</option>
                      <option value="1080p">1080p</option>
                      <option value="1440p">1440p</option>
                      <option value="4k">4K UHD</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#71717a]">Frame rate</span>
                    <select
                      value={exportFps}
                      onChange={e => {
                        setExportFps(Number(e.target.value) as ProjectSpecs["fps"]);
                        setDirty(true);
                      }}
                      className="h-8 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 tabular-nums text-[11.5px]"
                    >
                      <option value={24}>24 fps</option>
                      <option value={25}>25 fps</option>
                      <option value={30}>30 fps</option>
                      <option value={50}>50 fps</option>
                      <option value={60}>60 fps</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#71717a]">Video &amp; Audio Quality</span>
                    <span className="font-mono text-[10px] text-[#ff453a]">
                      {exportQuality === "master"
                        ? "Master Bitrate · 256k AAC"
                        : exportQuality === "high"
                          ? "Studio HD · 256k AAC"
                          : "Web Fast · 192k AAC"}
                    </span>
                  </div>
                  <select
                    value={exportQuality}
                    onChange={e => {
                      setExportQuality(e.target.value as ExportQualityTier);
                      setDirty(true);
                    }}
                    className="h-8 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white"
                  >
                    <option value="standard">Web Compact (Smaller File · Fast Share)</option>
                    <option value="high">Studio High HD (Recommended · Sharp 16–42 Mbps)</option>
                    <option value="master">Broadcast Master (Maximum Sharpness · Up to 58 Mbps)</option>
                  </select>
                </label>

                {/* One-Click Direct Save to Device Storage */}
                <div className="space-y-2.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                  <div>
                    <div className="text-[12px] font-semibold text-white">
                      Download Video to Storage
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#a1a1aa]">
                      Saves straight to your Downloads folder automatically. Browser export renders supported edits into an MP4. Large projects may need cloud rendering; review the output before publishing.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void runLocalBakedExport({ autoDownload: true })}
                    disabled={localRendering || clips.length === 0}
                    className="flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[#d11a2a] text-[12px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-35 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {localRendering ? `Rendering (${localProgress}%)…` : "Download Edited Video"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleInstantSaveOriginalClip()}
                    disabled={clips.length === 0}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[11.5px] font-medium text-[#f5f5f7] hover:border-white/[0.11] hover:text-white disabled:opacity-35 cursor-pointer"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Instant Download Raw Source Clip (No Render)
                  </button>

                  {localRendering && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(18,18,24,0.58)]">
                        <div
                          className="h-full bg-[#d11a2a] transition-all"
                          style={{ width: `${Math.max(4, localProgress)}%` }}
                        />
                      </div>
                      <div className="text-[10.5px] text-[#a1a1aa]">{localLabel}</div>
                      <button type="button" className="rounded-full border border-white/20 px-3 py-1.5 text-xs" onClick={()=>{localRenderController.current?.abort();setLocalLabel("Cancelling export…");}}>Cancel browser export</button>
                    </div>
                  )}

                  {localResult && (
                    <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
                      <video
                        src={localResult.url}
                        controls
                        className="aspect-video w-full rounded border border-white/[0.08] bg-black"
                      />
                      <a
                        href={localResult.url}
                        download={`${projectName.replace(/[^a-zA-Z0-9_-]+/g, "_")}_edited.${localResult.ext}`}
                        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] text-[12px] font-medium text-white hover:bg-[rgba(209,26,42,0.16)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Save .{localResult.ext.toUpperCase()} Again ({formatBytes(localResult.size)})
                      </a>
                    </div>
                  )}
                </div>

                {/* Cloud FFmpeg Worker Export */}
                <div className="space-y-2.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                  <div>
                    <div className="text-[12px] font-medium text-[#f5f5f7]">
                      Cloud FFmpeg master (H.264 / AAC MP4)
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#71717a]">
                      Background server render saved to your private DRIX STUDIO Cloud vault.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void queueCloudExport()}
                    disabled={saving || exportingCloud || clips.length === 0}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[12px] font-medium text-white hover:border-white/[0.11] disabled:opacity-35 cursor-pointer"
                  >
                    {exportingCloud ? "Queueing…" : "Queue cloud MP4 render"}
                  </button>

                  <button className="rounded-full border border-white/15 px-3 py-1.5 text-xs" onClick={()=>void refreshExportHistory()}>Refresh render queue</button>
                  {exportHistory.map(j=><div key={j.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 p-2 text-xs"><span>{j.status} · {j.progress}%</span>{j.status==="queued"&&<button className="underline" onClick={()=>void cancelExport(j.id)}>Cancel</button>}{j.downloadUrl&&<a className="underline" href={j.downloadUrl} target="_blank" rel="noreferrer">Download</a>}{j.error_message&&<span className="text-rose-200">{j.error_message}</span>}</div>)}
                  {exportJob && (
                    <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
                      <div className="flex items-center justify-between tabular-nums text-[11px]">
                        <span className="text-[#a1a1aa]">Cloud job</span>
                        <span
                          className={
                            exportJob.status === "succeeded"
                              ? "text-[#30d158]"
                              : exportJob.status === "failed"
                                ? "text-[#ff453a]"
                                : "text-white"
                          }
                        >
                          {exportJob.status} · {exportJob.progress}%
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[rgba(8,8,12,0.68)]">
                        <div
                          className="h-full bg-white/[0.11] transition-all"
                          style={{ width: `${Math.max(0,Math.min(100,exportJob.progress))}%` }}
                        />
                      </div>
                      {exportJob.status==="queued"&&<button className="rounded-full border border-white/15 px-3 py-1.5 text-xs" onClick={()=>void cancelExport(exportJob.id)}>Cancel queued job</button>}
                      {exportJob.errorMessage && (
                        <p className="text-[11px] text-[#ff453a]">{exportJob.errorMessage}</p>
                      )}
                      {exportJob.downloadUrl && (
                        <div className="space-y-2">
                          <video
                            src={exportJob.downloadUrl}
                            controls
                            className="aspect-video w-full rounded border border-white/[0.08] bg-black"
                          />
                          <a
                            href={exportJob.downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[12px] font-medium text-white hover:border-white/[0.11]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download cloud MP4
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            {inspectorTab === "pro" && (
              <div className="space-y-4">
                <EditorProductionDesk
                  clips={clips.filter(c=>!c.disabled&&!c.matteColor)} selectedId={selectedId} captions={captions}
                  time={sequenceTime} duration={sequenceDuration} fps={fps}
                  localIssues={deliveryChecks.local}
                  cloudIssues={deliveryChecks.cloud}
                  notes={reviewNotes} saveConflict={saveConflict} unsynced={localAudioBlobs.current.size}
                  onSeek={seekToSequenceTime} onSplitCue={splitCueBoundaries} onRunPilot={runPilot}
                  onAlign={syncAngles} onApplyAlign={applyAngleSync}
                  onVision={()=>setStabTrackModal("track")} onStabilize={()=>setStabTrackModal("stabilize")} onSceneScan={()=>void analyzeSelectedScenes()}
                  onCaptureGrade={captureGrade} onMatchGrade={matchGrade} hasGradeReference={!!gradeReference}
                  onFusion={()=>setInspectorTab("overlay")} onAddPrivacy={addOpaquePrivacy}
                  onRetryMedia={retryLocalMedia} onSave={()=>void saveTimeline()} onSnapshot={saveVersionSnapshot} onBackup={handleExportBackupJson}
                  onLocal={()=>void runLocalBakedExport()} onCloud={()=>void queueCloudExport()}
                  onNote={text=>setReviewNotes(prev=>[...prev,{id:crypto.randomUUID(),time:Math.round(sequenceTime*fps)/fps,text,author:userId,resolved:false}].slice(-100))}
                  onResolve={id=>setReviewNotes(prev=>prev.map(n=>n.id===id?{...n,resolved:!n.resolved}:n))}
                  onProxy={()=>void createReviewProxy()} proxyBusy={proxyBusy} proxyEnabled={useProxies} proxyPlaying={playing}
                  proxyStatus={proxyError|| (selected&&proxyEntries[selected.assetId]?proxyEntries[selected.assetId].status+(proxyEntries[selected.assetId].status==="running"?" · "+proxyEntries[selected.assetId].progress+"%":""):"No proxy for selected source")}
                  onToggleProxy={()=>{if(!playing)setUseProxies(v=>!v);}}
                  proxyBatchCount={proxyBatchCandidates.length} proxyBatchProgress={proxyBatchProgress} onProxyBatch={()=>void queueProxyBatch()} onStopProxyBatch={()=>{proxyBatchRef.current=false;setProxyBatchProgress("Stopping requests; queued jobs continue.");}}
                  recoveryEnabled={recoveryEnabled} recoveryFound={!!recoveryDraft} recoveryStatus={recoveryStatus} onToggleRecovery={toggleRecovery} onRestoreRecovery={restoreRecovery} onDiscardRecovery={discardRecovery}
                  onCameraCut={()=>cutSelectedAngleToProgram()} projectId={projectId}
                  missingSources={clips.filter(c=>!c.disabled&&!c.matteColor&&!c.url).length} onRenewMedia={()=>void renewMediaLinks()}
                  relinkOptions={assets.filter(a=>a.type==="video"&&a.url).map(a=>({id:a.id,name:a.name}))} onRelink={id=>void relinkSelectedSource(id)}
                  potentialDuplicates={assets.length-new Set(assets.map(a=>a.name.toLowerCase()+"|"+a.type+"|"+a.sizeBytes)).size}
                  onFrameCheck={()=>void checkExportFrame()} checkingFrame={checkingFrame} frameCheck={frameCheck}
                />
                <ProNleToolboxPanel
                  hasSelected={Boolean(selected)}
                  hasClips={clips.length > 0}
                  hasBeats={detectedBeats.length > 0}
                  pipFrame={selected?.pipFrame}
                  letterbox={letterbox}
                  timecodeBurnIn={timecodeBurnIn}
                  mosaicBoxes={mosaicBoxes}
                  onApplyKenBurns={handleApplyKenBurns}
                  onSelectPipFrame={pipFrame => updateSelectedClip({ pipFrame })}
                  onSelectLetterbox={lb => {
                    setLetterbox(lb);
                    setDirty(true);
                    setStatus(`Cinema letterbox set to ${lb}`);
                  }}
                  onToggleTimecodeBurnIn={() => {
                    setTimecodeBurnIn(v => !v);
                    setDirty(true);
                  }}
                  onAddMosaicBox={() => {
                    const box: MosaicBlurBox = {
                      id: crypto.randomUUID(),
                      label: `Blur Box ${mosaicBoxes.length + 1}`,
                      x: 50,
                      y: 45,
                      width: 24,
                      height: 24,
                      strength: 14,
                      mode: "blur",
                      startTime: 0,
                      endTime: Math.max(10, Number(sequenceDuration.toFixed(2)))
                    };
                    setMosaicBoxes(prev => [...prev, box]);
                    setDirty(true);
                    setStatus("Added privacy blur box to canvas.");
                  }}
                  onUpdateMosaicBox={(id, patch) => {
                    setMosaicBoxes(prev => prev.map(b => (b.id === id ? { ...b, ...patch } : b)));
                    setDirty(true);
                  }}
                  onDeleteMosaicBox={id => {
                    setMosaicBoxes(prev => prev.filter(b => b.id !== id));
                    setDirty(true);
                  }}
                  onRippleDelete={handleRippleDeleteSelected}
                  onTrimStartToPlayhead={handleTrimStartToPlayhead}
                  onTrimEndToPlayhead={handleTrimEndToPlayhead}
                  onExtractAudio={handleExtractAudioToA2}
                  onCloseAllGaps={handleCloseAllGaps}
                  onSplitAllTracks={handleSplitAllTracks}
                  onInsertFreezeFrame={insertFreezeFrame}
                  onInsertColorMatte={handleInsertColorMatte}
                  onEqualizeDurations={handleEqualizeDurations}
                  onReverseClipOrder={handleReverseClipOrder}
                  onAlignToBeats={handleAlignToBeats}
                  onOpenCopyPaste={() => setCopyPasteOpen(true)}
                  onOpenVoiceover={() => setVoiceoverOpen(true)}
                  onOpenDiagnostics={() => setDiagnosticsOpen(true)}
                />
                <section className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[13px] font-semibold text-white">DRIX Scene Cut Scanner</h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#a1a1aa]">
                        Scans video frames locally to detect hard camera cuts and luminance transitions so you can split multi-shot footage in one click.
                      </p>
                    </div>
                    <span className="rounded border border-white/[0.11] px-1.5 py-0.5 text-[9px] tabular-nums text-[#f5f5f7]">FRAME ANALYSIS</span>
                  </div>
                  <button
                    type="button"
                    disabled={!selected || sceneScanBusy}
                    onClick={() => void analyzeSelectedScenes()}
                    className="flex h-9 w-full items-center justify-center gap-2 rounded border border-[#ff3746]/45 bg-[#d11a2a] text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
                  >
                    <Film className="h-3.5 w-3.5" />
                    {sceneScanBusy ? "Analyzing frames…" : "Analyze selected clip"}
                  </button>
                  {sceneScanError && <p role="alert" className="text-[11px] text-[#ff453a]">{sceneScanError}</p>}
                  {sceneAnalysis && sceneAnalysisClipId === selected?.id && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
                          <div className="text-[9px] uppercase tracking-wide text-[#71717a]">Candidate cuts</div>
                          <div className="mt-1 tabular-nums text-xl text-white">{sceneAnalysis.cuts.length}</div>
                        </div>
                        <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
                          <div className="text-[9px] uppercase tracking-wide text-[#71717a]">Frames sampled</div>
                          <div className="mt-1 tabular-nums text-xl text-white">{sceneAnalysis.samples.length}</div>
                        </div>
                      </div>
                      <div className="max-h-36 space-y-1 overflow-y-auto">
                        {sceneAnalysis.cuts.length ? sceneAnalysis.cuts.map(time => (
                          <button
                            key={time}
                            type="button"
                            onClick={() => seekToSequenceTime(selected.startTime + Math.max(0, time - selected.trimStart) / (selected.speed || 1))}
                            className="flex w-full items-center justify-between rounded bg-[rgba(18,18,24,0.58)] px-2 py-1.5 text-left text-[10.5px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)]"
                          >
                            <span>Scene boundary</span><span className="font-mono">{formatTimecode(time, fps)}</span>
                          </button>
                        )) : <p className="text-[10.5px] text-[#a1a1aa]">No candidate cuts found. Try a lower threshold by reviewing the source manually.</p>}
                      </div>
                      <button
                        type="button"
                        disabled={!selected || !sceneAnalysis.cuts.length || isTrackLocked(selected.trackId)}
                        onClick={splitSelectedAtDetectedScenes}
                        className="h-9 w-full rounded bg-[#d11a2a] px-3 text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40"
                      >
                        Apply detected cuts to timeline
                      </button>
                    </div>
                  )}
                </section>

                {intelligenceReport && sceneAnalysisClipId === selected?.id && (
                  <section className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                    <div>
                      <h3 className="text-[13px] font-semibold text-white">DRIX Frame Telemetry &amp; Diagnostics</h3>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-[#a1a1aa]">Measured luminance, contrast, clipping, and motion stability across sampled frames.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded bg-[rgba(8,8,12,0.68)] p-2">
                        <div className="text-[9px] uppercase text-[#71717a]">Technical quality score</div>
                        <div className="mt-1 tabular-nums text-xl text-white">{intelligenceReport.directorScore}/100</div>
                      </div>
                      <div className="rounded bg-[rgba(8,8,12,0.68)] p-2">
                        <div className="text-[9px] uppercase text-[#71717a]">Motion variation</div>
                        <div className="mt-1 text-[12px] font-semibold capitalize text-white">{intelligenceReport.motionProfile.stability}</div>
                      </div>
                    </div>
                    {intelligenceReport.frameDna && (
                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        <div className="rounded bg-[rgba(8,8,12,0.68)] p-2"><div className="text-[9px] text-[#71717a]">Mean luma</div><div className="tabular-nums text-[11px] text-white">{intelligenceReport.frameDna.meanLuma.toFixed(3)}</div></div>
                        <div className="rounded bg-[rgba(8,8,12,0.68)] p-2"><div className="text-[9px] text-[#71717a]">Contrast</div><div className="tabular-nums text-[11px] text-white">{intelligenceReport.frameDna.contrast.toFixed(3)}</div></div>
                        <div className="rounded bg-[rgba(8,8,12,0.68)] p-2"><div className="text-[9px] text-[#71717a]">Clipped</div><div className="tabular-nums text-[11px] text-white">{intelligenceReport.frameDna.clippedPercent.toFixed(1)}%</div></div>
                      </div>
                    )}
                    {intelligenceReport.findings.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#a1a1aa]">Review findings</div>
                        {intelligenceReport.findings.slice(0, 8).map(finding => (
                          <div key={finding.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10.5px] font-medium text-white">{finding.title}</span>
                              <span className="text-[9px] uppercase text-[#a1a1aa]">{finding.severity}</span>
                            </div>
                            <p className="mt-1 text-[10px] leading-relaxed text-[#a1a1aa]">{finding.detail}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#a1a1aa]">Feature implementation status</div>
                      {intelligenceReport.capabilityStatus.map(item => (
                        <div key={item.name} className="flex items-start gap-2 rounded bg-[rgba(8,8,12,0.68)] px-2 py-1.5">
                          <span className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${item.status === "active" ? "bg-[#30d158]" : item.status === "assistive" ? "bg-[#ffd60a]" : "bg-white/[0.11]"}`} />
                          <div className="min-w-0">
                            <div className="text-[10.5px] font-medium text-[#f5f5f7]">{item.name}</div>
                            <div className="text-[9.5px] leading-relaxed text-[#a1a1aa]">{item.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
                <section className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                  <div>
                    <h3 className="text-[13px] font-semibold text-white">Precision slip & roll editing</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#a1a1aa]">
                      Slip changes the selected source in/out while keeping its timeline position and duration. Roll moves a shared edit point between adjacent clips while preserving the sequence end.
                    </p>
                  </div>
                  <div className="rounded bg-[rgba(8,8,12,0.68)] px-2 py-2">
                    <div className="text-[10px] text-[#a1a1aa]">Selected source range</div>
                    <div className="mt-1 font-mono text-[11px] text-white">
                      {selected ? `${formatTimecode(selected.trimStart, fps)} – ${formatTimecode(selected.trimEnd, fps)}` : "Select a clip"}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => slipSelectedSource(-10)} className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[10.5px] text-[#f5f5f7] hover:border-[#ff3746]/45 disabled:opacity-40">Slip −10 frames</button>
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => slipSelectedSource(10)} className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[10.5px] text-[#f5f5f7] hover:border-[#ff3746]/45 disabled:opacity-40">Slip +10 frames</button>
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => rollSelectedEdit(-1)} className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[10.5px] text-[#f5f5f7] hover:border-[#ff3746]/45 disabled:opacity-40">Roll −1 frame</button>
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => rollSelectedEdit(1)} className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[10.5px] text-[#f5f5f7] hover:border-[#ff3746]/45 disabled:opacity-40">Roll +1 frame</button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-[#71717a]">Slip is bounded by source duration. Roll is enabled only when a following clip is directly adjacent on the same track; use Undo to reverse any edit.</p>
                </section>

                <section className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                  <div>
                    <h3 className="text-[13px] font-semibold text-white">Multi-angle program cutting</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#a1a1aa]">
                      Place synchronized camera sources on V2/V3, select an angle and cut it into the V1 program at the playhead. This is a manual angle switch; source synchronization and audio matching remain your responsibility.
                    </p>
                  </div>
                  {selected && selected.trackId !== "V1" ? (
                    <>
                      <div className="flex items-center justify-between rounded bg-[rgba(8,8,12,0.68)] px-2 py-2 text-[10.5px]">
                        <span className="text-[#a1a1aa]">Selected angle</span>
                        <span className="max-w-[65%] truncate font-medium text-white">{selected.name} · {selected.trackId}</span>
                      </div>
                      <button
                        type="button"
                        disabled={isTrackLocked("V1") || isTrackLocked(selected.trackId) || sequenceTime < selected.startTime || sequenceTime >= selected.startTime + Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1))}
                        onClick={cutSelectedAngleToProgram}
                        className="h-9 w-full rounded border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-[11.5px] font-semibold text-white hover:bg-[rgba(209,26,42,0.16)] disabled:opacity-40"
                      >
                        Cut selected camera to V1 at playhead
                      </button>
                    </>
                  ) : (
                    <p className="rounded bg-[rgba(8,8,12,0.68)] px-2 py-2 text-[10.5px] text-[#a1a1aa]">Select a camera clip on V2 or V3 and position the playhead inside it.</p>
                  )}
                </section>

                {sceneAnalysis && sceneAnalysisClipId === selected?.id && sceneAnalysis.samples.length > 0 && (
                  <section className="space-y-2 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                    <h3 className="text-[12px] font-semibold text-white">Shot exposure screening</h3>
                    <p className="text-[10.5px] leading-relaxed text-[#a1a1aa]">Measured from sampled frames. Use the Color scopes and visual review before making grading decisions.</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded bg-[rgba(8,8,12,0.68)] p-2">
                        <div className="text-[9px] text-[#71717a]">Average luma</div>
                        <div className="tabular-nums text-[14px] text-white">
                          {(sceneAnalysis.samples.reduce((sum, sample) => sum + sample.meanLuma, 0) / sceneAnalysis.samples.length * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div className="rounded bg-[rgba(8,8,12,0.68)] p-2">
                        <div className="text-[9px] text-[#71717a]">Clipped pixels</div>
                        <div className="tabular-nums text-[14px] text-white">
                          {(sceneAnalysis.samples.reduce((sum, sample) => sum + sample.clippedPercent, 0) / sceneAnalysis.samples.length).toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Always-Visible Right Inspector Icon Rail (Every Inspector Panel 1 Click Away!) */}
        {!monitorExpanded && (
          <nav
            aria-label="Inspector tools"
            className="flex w-[40px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-l border-white/[0.08] bg-[rgba(8,8,12,0.68)] py-1.5 select-none"
          >
            {(
              [
                { id: "video", label: "Edit", icon: Crop },
                { id: "color", label: "Color", icon: Palette },
                { id: "overlay", label: "Gfx", icon: ImageIcon },
                { id: "audio", label: "Audio", icon: AudioWaveform },
                { id: "captions", label: "Sub", icon: Captions },
                { id: "autocut", label: "Tools", icon: Scissors },
                { id: "pro", label: "Pro", icon: Activity },
                { id: "deliver", label: "Export", icon: Download }
              ] as const
            ).map(item => {
              const Icon = item.icon;
              const isActive = rightPanelOpen && inspectorTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isActive) {
                      setRightPanelOpen(false);
                    } else {
                      setInspectorTab(item.id);
                      setRightPanelOpen(true);
                    }
                  }}
                  title={`${item.label} Inspector (Click again to collapse)`}
                  className={`flex w-[36px] flex-col items-center justify-center gap-0.5 rounded-[3px] py-1.5 text-[9px] font-medium cursor-pointer ${
                    isActive
                      ? "bg-[rgba(8,8,12,0.68)] text-[#ff453a] ring-1 ring-inset ring-[#ff3746]/45"
                      : "text-[#71717a] hover:bg-[rgba(8,8,12,0.68)] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Draggable Horizontal Resize Splitter Bar between Video Monitor and Pro Timeline */}
      {!monitorExpanded && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize preview and timeline"
          tabIndex={0}
          onKeyDown={e=>{if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();setTimelineHeight(h=>Math.max(150,Math.min(timelinePanelHeight(window.innerHeight,.78),h+(e.key==="ArrowUp"?20:-20))));}}}
          onPointerCancel={()=>{timelineResizeDragRef.current=null;}}
          title="Drag up or down to resize Video Preview vs Timeline"
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId);
            timelineResizeDragRef.current = { startY: e.clientY, startH: timelineHeight };
          }}
          onPointerMove={e => {
            const drag = timelineResizeDragRef.current;
            if (!drag) return;
            const deltaY = drag.startY - e.clientY;
            setTimelineHeight(Math.max(150, Math.min(timelinePanelHeight(window.innerHeight,.78), Math.round(drag.startH + deltaY))));
          }}
          onPointerUp={e => {
            timelineResizeDragRef.current = null;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          className="group flex h-[6px] shrink-0 cursor-ns-resize items-center justify-center border-y border-white/[0.08] bg-[rgba(8,8,12,0.68)] hover:bg-[rgba(8,8,12,0.68)] select-none touch-none"
        >
          <div className="h-[2px] w-16 rounded-full bg-white/[0.06] transition-colors group-hover:bg-[#d11a2a]" />
        </div>
      )}

      {/* Pure-Black DRIX Pro Multi-Track Timeline Workstation */}
      {!monitorExpanded && (
        <DrixProTimeline
          projectName={projectName}
          status={status}
          fps={fps}
          clips={clips}
          selectedId={selectedId}
          selectedClipIds={selectedClipIds}
          selectedAudioId={selectedAudioId}
          selectedCaptionId={selectedCaptionId}
          musicTracks={musicTracks}
          captions={captions}
          textLayers={textLayers}
          markers={markers}
          detectedBeats={detectedBeats}
          workRange={workRange}
          activeOverlay={activeOverlay}
          assets={assets}
          waveformCache={waveformCache}
          assetThumbCache={videoThumbnailCache}
          trackState={trackState}
          sequenceTime={sequenceTime}
          sequenceDuration={sequenceDuration}
          loopEnabled={loopEnabled}
          activeTool={activeTool}
          snapEnabled={snapEnabled}
          magneticMode={magneticMode}
          linkedSelection={linkedSelection}
          timelineZoom={timelineZoom}
          timelineHeight={timelineHeight}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          hasCopiedClip={Boolean(copiedClip)}
          analyzingAudio={analyzingAudio}
          hasCover={Boolean(projectCover?.dataUrl)}
          onSelectClip={id => {
            setPlaying(false);
            setSelectedId(id);
            setSelectedClipIds(id ? [id] : []);
            setSelectedAudioId("");
            setSelectedCaptionId("");
            if (id && !playing) {
              const clicked = clips.find(c => c.id === id);
              if (clicked) {
                const cEnd = clicked.startTime + getClipSequenceLength(clicked);
                if (sequenceTime < clicked.startTime - 0.02 || sequenceTime > cEnd + 0.02) {
                  setSequencePlayhead(clicked.startTime);
                  setClipTime(sourceTimeAt(clicked,clicked.startTime));
                }else{
                  setClipTime(sourceTimeAt(clicked,sequenceTime));
                }
              }
            }
          }}
          onSelectClips={(ids, primaryId) => {
            setSelectedClipIds(ids);
            if (primaryId) setSelectedId(primaryId);
            else if (ids[0]) setSelectedId(ids[0]);
            setSelectedAudioId("");
            setSelectedCaptionId("");
          }}
          onSelectAudio={id => {
            setPlaying(false);setRightPanelOpen(true);
            setSelectedClipIds([]);
            setSelectedAudioId(id);
            setSelectedCaptionId("");
            setInspectorTab("audio");
          }}
          onSelectCaption={id => {
            setPlaying(false);setRightPanelOpen(true);setInspectorTab("captions");
            setSelectedClipIds([]);
            setSelectedCaptionId(id);
            setSelectedAudioId("");
          }}
          onSetActiveTool={tool => {
            setActiveTool(tool);
            const hint: Record<ProTimelineTool, string> = {
              select: "Selection / Grab / Swap / Marquee tool (V)",
              "track-forward": "Track Select Forward tool (A) — click to select clip & everything right",
              ripple: "Ripple Edit tool (B) — drag edges to auto-ripple downstream clips",
              roll: "Rolling Edit tool (N) — drag shared cut boundary between adjacent clips",
              "rate-stretch": "Rate Stretch tool (R) — drag clip edge to change speed visually",
              razor: "Razor Blade tool (C) — click anywhere on a clip to cut · Shift+Click cuts all tracks",
              slip: "Slip tool (Y) — drag inside clip to slide source In/Out without moving clip",
              text: "Text & Caption tool (T) — click C1 or G1 lane to insert at cursor",
              hand: "Hand Pan tool (H) — click and drag to pan zoomed timeline"
            };
            setStatus(hint[tool]);
          }}
          onToggleSnap={() => setSnapEnabled(s => !s)}
          onToggleMagneticMode={() => {
            setMagneticMode(m => {
              const next = !m;
              if (next) {
                setClips(prev => packTrackSequentially(prev, "V1"));
                setDirty(true);
              }
              setStatus(next ? "Magnetic Auto-Ripple ON (V1 clips snap end-to-end)" : "Free Timeline Placement Mode");
              return next;
            });
          }}
          onToggleLinkedSelection={() => setLinkedSelection(v => !v)}
          onToggleLoop={() => setLoopEnabled(v => !v)}
          onSetZoom={z => setTimelineZoom(z)}
          onSetHeight={h => setTimelineHeight(Math.min(h,timelinePanelHeight(window.innerHeight,.78)))}
          onSeek={seekToSequenceTime}
          onUndo={undo}
          onRedo={redo}
          onToggleTrackState={key => setTrackState(s => ({ ...s, [key]: !s[key] }))}
          onSplitAtPlayhead={splitAtPlayhead}
          onSplitClipAt={handleTimelineSplitClipAt}
          onSplitAllAt={handleTimelineSplitAllAt}
          onSplitAllTracks={handleSplitAllTracks}
          onRippleTrimStart={handleTrimStartToPlayhead}
          onRippleTrimEnd={handleTrimEndToPlayhead}
          onRippleTrimClip={handleTimelineRippleTrim}
          onRollEdit={handleTimelineRollEdit}
          onSlipClip={handleTimelineSlipClip}
          onRateStretchClip={handleTimelineRateStretch}
          onDuplicateClip={handleTimelineDuplicateClip}
          onDeleteClip={handleTimelineDeleteClip}
          onRippleDeleteClip={handleTimelineRippleDeleteClip}
          onDeleteSelectedGroup={handleTimelineDeleteSelectedGroup}
          onMoveSelectedGroup={handleTimelineMoveSelectedGroup}
          onCloseAllGaps={handleCloseAllGaps}
          onMoveClip={handleTimelineMoveClip}
          onTrimClip={handleTimelineTrimClip}
          onSwapClips={handleTimelineSwapClips}
          onReorderClipDirection={handleTimelineReorderClip}
          onReplaceClipMedia={(clipId, asset) => void handleTimelineReplaceMedia(clipId, asset)}
          onSetClipTransition={handleTimelineSetTransition}
          onPreviewTransitionCut={previewTransitionCut}
          onApplyTransitionToAll={(kind, dur) => {
            const next = clips.map((c, idx) =>
              idx === 0 ? c : { ...c, transitionIn: kind, transitionDuration: dur }
            );
            commit(next, selectedId, `Applied "${kind}" (${dur.toFixed(1)}s) to all cuts`);
          }}
          onSetClipSpeed={handleTimelineSetClipSpeed}
          onSetClipLabelColor={handleTimelineSetClipLabelColor}
          onToggleClipDisabled={handleTimelineToggleClipDisabled}
          onSetClipAudioVolume={handleTimelineSetClipAudioVolume}
          onSetClipAudioFade={handleTimelineSetClipAudioFade}
          onSetClipOpacity={handleTimelineSetClipOpacity}
          onToggleClipMute={handleTimelineToggleClipMute}
          onToggleClipReverse={handleTimelineToggleClipReverse}
          onExtractAudioToA2={handleTimelineExtractAudio}
          onCopyClipAttributes={clipId => {
            const target = clips.find(c => c.id === clipId);
            if (!target) return;
            setCopiedClip(target);
            setStatus(`Copied FX & grade from "${target.name}"`);
          }}
          onOpenCopyPasteModal={() => setCopyPasteOpen(true)}
          onUpdateAudioTrack={handleTimelineUpdateAudio}
          onDeleteAudioTrack={handleTimelineDeleteAudio}
          onDuplicateAudioTrack={handleTimelineDuplicateAudio}
          onReplaceAudioMedia={handleTimelineReplaceAudio}
          onUpdateCaption={handleTimelineUpdateCaption}
          onDeleteCaption={handleTimelineDeleteCaption}
          onDuplicateCaption={handleTimelineDuplicateCaption}
          onAddCaptionAt={handleTimelineAddCaptionAt}
          onAddTextAt={handleTimelineAddTextAt}
          onUpdateTextLayer={handleTimelineUpdateTextLayer}
          onDeleteTextLayer={handleTimelineDeleteTextLayer}
          onDuplicateTextLayer={handleTimelineDuplicateTextLayer}
          onAddMarkerAt={handleTimelineAddMarkerAt}
          onUpdateMarker={handleTimelineUpdateMarker}
          onDeleteMarker={handleTimelineDeleteMarker}
          onSetWorkRange={setWorkRange}
          onExtractWorkRange={handleTimelineExtractWorkRange}
          onUpdateOverlayTiming={(startTime, endTime) => {
            if (!activeOverlay) return;
            updateActiveOverlay({startTime,endTime});
            setDirty(true);
          }}
          onDeleteOverlay={() => {
            deleteActiveOverlay();
            setDirty(true);
            setStatus("Deleted logo overlay");
          }}
          onDropAssetOnTrack={(assetId, trackId, startTimeSec) =>
            void handleTimelineDropAsset(assetId, trackId, startTimeSec)
          }
          onDropDesktopFiles={handleTimelineDropDesktopFiles}
          onInsertMatteAt={() => handleInsertColorMatte("#000000", "Black Title Slate")}
          onInsertFreezeFrame={insertFreezeFrame}
          onAlignToBeats={handleAlignToBeats}
          onEqualizeDurations={handleEqualizeDurations}
          onReverseClipOrder={handleReverseClipOrder}
          onStampKeyframe={handleTogglePlayheadKeyframe}
          onDeleteKeyframe={handleTimelineDeleteKeyframe}
          onOpenSmartClipper={() => void handleSmartClipper()}
          onOpenCoverModal={() => setCoverModalOpen(true)}
          onOpenVoiceoverModal={() => setVoiceoverOpen(true)}
          onOpenAudioGenModal={() => setAudioGenOpen(true)}
          onFocusInspectorTab={tab => {
            setInspectorTab(tab);
            setRightPanelOpen(true);
          }}
        />
      )}

      {/* DRIX STUDIO Interactive Feature Modals */}
      <AutoCaptionsStudioModal
        open={autoCaptionsOpen}
        onClose={() => setAutoCaptionsOpen(false)}
        transcribing={transcribing}
        feedbackMessage={captionModalFeedback}
        hasVideoClip={Boolean(selected)}
        hasVoiceoverTrack={musicTracks.length > 0}
        currentPreset={captionStyle.preset}
        currentSeqSec={sequenceTime}
        sampleText={activeCaption?.text || captions[0]?.text}
        onGenerate={opts => void runCloudTranscribe(opts)}
        onAppendDictatedCues={handleAppendDictatedCues}
      />

      <CoverThumbnailModal
        open={coverModalOpen}
        onClose={() => setCoverModalOpen(false)}
        videoUrl={selected?.url}
        durationSec={selected ? (selected.duration || selected.trimEnd || 10) : sequenceDuration || 10}
        initialCover={projectCover}
        onSaveCover={nextCover => {
          setProjectCover(nextCover);
          setDirty(true);
          setStatus("Saved project cover thumbnail.");
        }}
      />

      <StabilizeTrackModal
        open={stabTrackModal !== null}
        initialTab={stabTrackModal ?? "stabilize"}
        onClose={() => setStabTrackModal(null)}
        hasSelected={Boolean(selected)}
        clipName={selected?.name}
        previewFrameUrl={trackPreviewFrameUrl}
        stabilization={selected?.stabilization}
        cameraTrack={selected?.cameraTrack}
        textLayers={textLayers}
        stickers={stickers}
        busy={stabTrackBusy}
        progressPct={stabTrackProgress}
        onRunStabilize={strength => void handleRunStabilize(strength)}
        onClearStabilize={() => {
          updateSelectedClip({ stabilization: { enabled: false, strength: "off", zoomScale: 1, maxShakePx: 0, samples: [] } });
          setStatus("Cleared optical stabilization.");
        }}
        onRunCameraTrack={opts => void handleRunCameraTrack(opts)}
        onClearCameraTrack={() => {
          updateSelectedClip({ cameraTrack: undefined });
          setStatus("Cleared camera tracking.");
        }}
      />

      <StudioAudioGeneratorModal
        open={audioGenOpen}
        onClose={() => setAudioGenOpen(false)}
        onInsertTrack={handleInsertGeneratedAudio}
      />

      <VoiceoverRecorderModal
        open={voiceoverOpen}
        onClose={() => setVoiceoverOpen(false)}
        playheadLabel={formatTimecode(sequenceTime, fps)}
        onStartPlayback={() => {
          if (!playing) togglePlay();
        }}
        onStopPlayback={() => {
          if (playing) togglePlay();
        }}
        onInsertRecording={handleInsertVoiceoverRecording}
      />

      <CopyPasteAttributesModal
        open={copyPasteOpen}
        onClose={() => setCopyPasteOpen(false)}
        sourceClipName={copiedClip?.name}
        hasCopiedSource={Boolean(copiedClip)}
        clipCount={clips.length}
        onCopyFromSelected={() => {
          if (!selected) return;
          setCopiedClip(selected);
          setStatus(`Copied attributes from "${selected.name}"`);
        }}
        onPasteToSelected={flags => handlePasteAttributes(flags, false)}
        onPasteToAll={flags => handlePasteAttributes(flags, true)}
      />

      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <ProjectDiagnosticsModal
        open={diagnosticsOpen}
        onClose={() => setDiagnosticsOpen(false)}
        diagnostics={computeProjectDiagnostics({
          clips,
          captionsCount: captions.length,
          hasCover: Boolean(projectCover?.dataUrl),
          resolution: exportRes,
          fps: exportFps,
          hasMutedA1: trackState.a1Muted
        })}
        onCloseGaps={handleCloseAllGaps}
        onExportBackupJson={handleExportBackupJson}
        onImportBackupJson={file => void handleImportBackupJson(file)}
        onExportAudioOnly={() => void handleExportAudioOnlyWav()}
      />
    </div>
  );
}
