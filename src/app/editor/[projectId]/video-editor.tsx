"use client";

import Link from "next/link";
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
  Eye,
  EyeOff,
  Film,
  Flag,
  Grid2x2,
  Grid3x3,
  Image as ImageIcon,
  Keyboard,
  List,
  Lock,
  Magnet,
  Maximize2,
  Mic,
  MousePointer2,
  Move,
  MoveLeft,
  MoveRight,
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
  Square,
  Trash2,
  Type,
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
import { ColorWheel } from "@/components/color-wheel";
import { CanvasStageOverlay, type SelectedCanvasItem } from "@/components/canvas-stage-overlay";
import {
  CapCutAutoSuitePanel,
  CapCutClipControls,
  CapCutEffectsFiltersBin,
  CapCutStickersSfxBin,
  CapCutTransitionsBin,
  DrixAudioMixerPanel
} from "@/components/capcut-panels";
import {
  AutoCaptionsStudioModal,
  CoverThumbnailModal,
  StabilizeTrackModal,
  StudioAudioGeneratorModal,
  type AutoCaptionOptions
} from "@/components/drix-capcut-modals";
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
  alignClipsToBeats,
  alignScriptToSpeechSegments,
  autoCapitalizeCaptions,
  buildColorWheelFilterCss,
  buildKenBurnsKeyframes,
  closeTimelineGaps,
  computeAutoWhiteBalanceFromRgb,
  computeColorMatchGrade,
  computeProjectDiagnostics,
  createLiveVideoAudioRig,
  equalizeClipDurations,
  findReplaceCaptions,
  getPipFrameClipPath,
  LETTERBOX_PRESETS,
  mergeShortCaptionCues,
  reverseClipOrder,
  shiftCaptionsTiming,
  type KenBurnsPresetId,
  type LiveVideoAudioRig
} from "@/lib/drix-pro-nle";
import { CanvaFontPicker } from "@/components/canva-font-picker";
import { LiveGraphicCanvas } from "@/components/live-graphic-canvas";
import { VideoBgRemovalCanvas } from "@/components/video-bg-removal-canvas";
import { VideoTextureOverlay } from "@/components/video-texture-overlay";
import {
  CANVA_TEXT_EFFECTS,
  SURFACE_TEXTURES,
  type CanvaTextEffect,
  type SurfaceTextureKind
} from "@/lib/canva-fonts-textures";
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
  evaluateSpeedCurve,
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
  CAPCUT_CAPTION_STYLES,
  CAPCUT_TRANSITIONS,
  CAPCUT_VOICE_EFFECTS,
  analyzeAutoColorFromPixels,
  analyzeAutoReframeFromPixels,
  analyzeCameraTracking,
  analyzeVideoStabilization,
  cleanCaptionFillerWords,
  detectAudioBeatsFromSamples,
  evaluateCameraTrackAtTime,
  evaluateClipAnimationState,
  evaluateEffectMotion,
  evaluateKeyframeTrack,
  evaluateStabilizationOffset,
  evaluateTransitionState,
  generateCapCutSfxWav,
  getActiveCaptionWordIndex,
  getCropClipPathCss,
  getMaskClipPathCss,
  splitCaptionsIntoViralChunks,
  type CapCutSfxId,
  type CapCutStickerDef,
  type SampledVideoFrame
} from "@/lib/capcut-engine";
import {
  exportToSRT,
  exportToVTT,
  formatBytes,
  formatDuration,
  formatTimecode,
  parseSubtitles
} from "@/lib/timecode";
import { renderSequenceLocally } from "@/lib/local-renderer";
import { analyzeClipAudio, type SilenceAnalysisResult } from "@/lib/auto-edit";
import { encodePcmToWav } from "@/lib/pitch-dsp";
import { getTimelineDuration, normalizeTimelinePlacements, rippleDeletePlacement, moveTimelinePlacement } from "@/lib/timeline-engine";
import { detectVideoScenes, type VideoSceneAnalysis } from "@/lib/video-intelligence";
import { analyzeEditorialIntelligence, type IntelligenceReport } from "@/lib/video-intelligence-pro";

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
  transform: ClipTransform;
  chromaKey: ClipChromaKey;
  keyframes: ClipKeyframes;
  color: ClipColorGrade;
  effects: ClipEffects;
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

const ASPECT_CLASS: Record<AspectRatio, string> = {
  "16:9": "aspect-video h-auto max-h-full w-full max-w-full",
  "9:16": "aspect-[9/16] h-full max-h-full w-auto max-w-full",
  "4:5": "aspect-[4/5] h-full max-h-full w-auto max-w-full",
  "1:1": "aspect-square h-full max-h-full w-auto max-w-full"
};

async function probeVideoDuration(url: string): Promise<number> {
  return new Promise(resolve => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      const dur = Number.isFinite(v.duration) ? v.duration : 0;
      v.src = "";
      resolve(dur);
    };
    v.onerror = () => resolve(0);
    v.src = url;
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
  initialTimeline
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
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const blurBackdropVideoRef = useRef<HTMLVideoElement>(null);
  const abRawVideoRef = useRef<HTMLVideoElement>(null);
  const liveAudioRigRef = useRef<LiveVideoAudioRig | null>(null);
  const timelineResizeDragRef = useRef<{ startY: number; startH: number } | null>(null);
  const layerVideoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const musicAudioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const musicAudioRef = useRef<HTMLAudioElement>(null);
  const monitorBoxRef = useRef<HTMLDivElement>(null);
  const scopeCanvasRef = useRef<HTMLCanvasElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const scrubbingRulerRef = useRef(false);

  const [assets, setAssets] = useState<EditorAsset[]>(initialAssets);
  const [clips, setClips] = useState<TimelineClip[]>([]);
  const [past, setPast] = useState<TimelineClip[][]>([]);
  const [future, setFuture] = useState<TimelineClip[][]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [waveformCache, setWaveformCache] = useState<Record<string, number[]>>({});
  const [videoThumbnailCache, setVideoThumbnailCache] = useState<Record<string, string[]>>({});
  const thumbnailRequestsRef = useRef<Set<string>>(new Set());

  const [overlays, setOverlays] = useState<OverlayLayer[]>([]);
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
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [gridOverlayMode, setGridOverlayMode] = useState<"off" | "thirds" | "social-safe" | "crosshair">("off");
  const [showZebras, setShowZebras] = useState(false);
  const [scopeMode, setScopeMode] = useState<"histogram" | "waveform" | "parade">("histogram");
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
  }>({
    fontSize: 20,
    position: "bottom",
    background: true,
    uppercase: true,
    accentColor: "#FFFFFF",
    preset: "hormozi-pop",
    highlightColor: "#facc15",
    karaokeWordHighlight: true
  });

  const [mediaTab, setMediaTab] = useState<MediaTab>("video");
  const [mediaViewMode, setMediaViewMode] = useState<"grid" | "list">("grid");
  const [mediaSearch, setMediaSearch] = useState("");
  const [monitorZoom, setMonitorZoom] = useState<"fit" | "50" | "75" | "100" | "125" | "150">("fit");
  const [monitorExpanded, setMonitorExpanded] = useState(false);
  const [isMonitorFullscreen, setIsMonitorFullscreen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsMonitorFullscreen(document.fullscreenElement === monitorBoxRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);
  const [activeTool, setActiveTool] = useState<"select" | "razor">("select");
  const scrubbingMiniBarRef = useRef(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("color");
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
  const [timelineHeight, setTimelineHeight] = useState(196);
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
    ccVisible: true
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
  const [exportFps, setExportFps] = useState(projectSpecs.fps);

  // Instant Local Baked Render state
  const [localRendering, setLocalRendering] = useState(false);
  const [localProgress, setLocalProgress] = useState(0);
  const [localLabel, setLocalLabel] = useState("");
  const [localResult, setLocalResult] = useState<{ url: string; ext: string; size: number } | null>(
    null
  );

  // Auto-Cut Silence Engine state
  const [silenceThresholdDb, setSilenceThresholdDb] = useState(-34);
  const [minSilenceSec, setMinSilenceSec] = useState(0.7);
  const [analyzingAudio, setAnalyzingAudio] = useState(false);
  const [silenceAnalysis, setSilenceAnalysis] = useState<SilenceAnalysisResult | null>(null);

  const fps = projectSpecs.fps || 30;

  useEffect(() => {
    const assetMap = new Map(initialAssets.map(a => [a.id, a]));
    let restoreCursor = 0;
    const restoredRaw: TimelineClip[] = initialTimeline.flatMap((item, index) => {
      const asset = assetMap.get(item.assetId);
      if (!asset?.url || asset.type !== "video") return [];
      const clipDuration = Math.max(0, ((item.trimEnd || 0) - (item.trimStart || 0)) / (item.speed || 1));
      const startTime = Number.isFinite(item.startTime) ? Math.max(0, item.startTime as number) : restoreCursor;
      restoreCursor = Math.max(restoreCursor, startTime + clipDuration);
      return [
        {
          id: `${asset.id}-${index}`,
          assetId: asset.id,
          trackId: item.trackId ?? "V1",
          startTime,
          name: item.label || asset.name,
          url: asset.url,
          trimStart: Number.isFinite(item.trimStart) ? item.trimStart : 0,
          trimEnd: Number.isFinite(item.trimEnd) ? item.trimEnd : 0,
          duration: Math.max(item.trimEnd || 0, 0),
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
          transform: { ...DEFAULT_TRANSFORM, ...(item.transform ?? {}) },
          chromaKey: { ...DEFAULT_CHROMA_KEY, ...(item.chromaKey ?? {}) },
          keyframes: { ...DEFAULT_KEYFRAMES, ...(item.keyframes ?? {}) },
          color: { ...DEFAULT_COLOR_GRADE, ...(item.color ?? {}) },
          effects: { ...DEFAULT_CLIP_EFFECTS, ...(item.effects ?? {}) },
          audio: { ...DEFAULT_CLIP_AUDIO, ...(item.audio ?? {}) }
        }
      ];
    });
    const restored = normalizeTimelinePlacements(restoredRaw);
    setClips(restored);
    setSelectedId(restored[0]?.id ?? "");
    setPast([]);
    setFuture([]);
    setDirty(false);

    const meta = initialTimeline[0]?.sequenceMeta;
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
          karaokeWordHighlight: meta.captionStyle?.karaokeWordHighlight ?? prev.karaokeWordHighlight
        }));
      }
      if (Array.isArray(meta.markers)) setMarkers(meta.markers);
      if (Array.isArray(meta.overlays)) setOverlays(meta.overlays);
      if (Array.isArray(meta.textLayers)) setTextLayers(meta.textLayers);
      if (Array.isArray(meta.canvasShapes)) setCanvasShapes(meta.canvasShapes);
      if (Array.isArray(meta.stickers)) setStickers(meta.stickers);
      if (Array.isArray(meta.templateOverlays)) setTemplateOverlays(meta.templateOverlays);
      if (meta.canvasBackdrop) setCanvasBackdrop({ ...DEFAULT_CANVAS_BACKDROP, ...meta.canvasBackdrop });
      if (meta.cover) setProjectCover(meta.cover);
      if (meta.letterbox) setLetterbox(meta.letterbox);
      if (typeof meta.timecodeBurnIn === "boolean") setTimecodeBurnIn(meta.timecodeBurnIn);
      if (Array.isArray(meta.mosaicBoxes)) setMosaicBoxes(meta.mosaicBoxes);
      if (Array.isArray(meta.musicTracks)) setMusicTracks(meta.musicTracks);
      if (meta.trackStates) setTrackState(current => ({ ...current, ...meta.trackStates }));
      if (Array.isArray(meta.versions)) setVersions(meta.versions);
    }
  }, [initialTimeline, initialAssets]);

  const selected = useMemo(
    () => clips.find(c => c.id === selectedId) ?? null,
    [clips, selectedId]
  );

  // Decode real waveform peaks for every timeline source, not only the selected clip.
  // This keeps the A1 lane honest: each clip gets its own measured waveform as soon as decoding completes.
  const waveformRequestsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const clip of clips) {
      if (!clip.url || waveformCache[clip.assetId] || waveformRequestsRef.current.has(clip.assetId)) continue;
      waveformRequestsRef.current.add(clip.assetId);
      void analyzeClipAudio(clip.url, { waveformBins: 192 })
        .then(result => {
          setWaveformCache(prev => prev[clip.assetId]
            ? prev
            : { ...prev, [clip.assetId]: result.waveformPeaks });
        })
        .catch(() => {
          waveformRequestsRef.current.delete(clip.assetId);
        });
    }
  }, [clips, waveformCache]);

  // Extract a small filmstrip from real source frames for each unique video asset.
  // Canvas security/codec failures are intentionally non-fatal: the clip remains usable.
  useEffect(() => {
    const sources = new Map<string, { url: string; trimStart: number; trimEnd: number }>();
    for (const clip of clips) {
      const thumbnailKey = `${clip.id}:${clip.trimStart.toFixed(3)}:${clip.trimEnd.toFixed(3)}`;
      if (clip.url && !videoThumbnailCache[thumbnailKey]) {
        sources.set(thumbnailKey, { url: clip.url, trimStart: clip.trimStart, trimEnd: clip.trimEnd });
      }
    }

    for (const [thumbnailKey, source] of sources) {
      if (thumbnailRequestsRef.current.has(thumbnailKey)) continue;
      thumbnailRequestsRef.current.add(thumbnailKey);
      const { url, trimStart, trimEnd } = source;
      const video = document.createElement("video");
      video.crossOrigin = "anonymous";
      video.muted = true;
      video.preload = "auto";
      video.playsInline = true;
      let settled = false;

      const finish = (frames: string[]) => {
        if (settled) return;
        settled = true;
        setVideoThumbnailCache(prev => prev[thumbnailKey] ? prev : { ...prev, [thumbnailKey]: frames });
        video.removeAttribute("src");
        video.load();
      };

      video.onerror = () => finish([]);
      video.onloadedmetadata = async () => {
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        if (!duration || video.videoWidth < 2 || video.videoHeight < 2) {
          finish([]);
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = 112;
        canvas.height = 63;
        const context = canvas.getContext("2d");
        if (!context) {
          finish([]);
          return;
        }
        const inPoint = Math.max(0, Math.min(duration, trimStart));
        const outPoint = Math.max(inPoint, Math.min(duration, trimEnd > inPoint ? trimEnd : duration));
        const span = Math.max(0, outPoint - inPoint);
        const samples = Array.from({ length: 5 }, (_, index) =>
          Math.min(Math.max(0, duration - 0.05), inPoint + span * ((index + 0.5) / 5))
        );
        const frames: string[] = [];
        try {
          for (const time of samples) {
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
              const timeout = window.setTimeout(
                () => finishSeek(new Error("Frame seek timed out")),
                2500
              );
              video.addEventListener("seeked", onSeeked, { once: true });
              video.addEventListener("error", onError, { once: true });
              video.currentTime = time;
              if (Math.abs(video.currentTime - time) < 0.015 && video.readyState >= 2) {
                finishSeek();
              }
            });
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            frames.push(canvas.toDataURL("image/jpeg", 0.58));
          }
          finish(frames);
        } catch {
          finish([]);
        }
      };

      video.src = url;
      video.load();
    }
  }, [clips, videoThumbnailCache]);

  const clipOffsets = useMemo(() => clips.map(clip => {
    const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
    return { id: clip.id, trackId: clip.trackId, start: clip.startTime, end: clip.startTime + len, length: len };
  }).sort((left, right) => left.start - right.start), [clips]);

  const sequenceDuration = useMemo(() => {
    const videoEnd = getTimelineDuration(clips.map(clip => ({
      id: clip.id, trackId: clip.trackId, startTime: clip.startTime,
      duration: Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1))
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

  // The sequence clock, not an individual clip element, owns transport time.
  // This keeps overlaps, empty gaps and music tracks on one shared timeline.
  useEffect(() => {
    if (!playing || sequenceDuration <= 0) return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, Math.min(0.1, (now - previous) / 1000));
      previous = now;
      setSequencePlayhead(current => {
        const next = current + elapsed * playbackRate;
        if (next >= sequenceDuration) {
          if (loopEnabled) return 0;
          setPlaying(false);
          return sequenceDuration;
        }
        return next;
      });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [playing, playbackRate, sequenceDuration, loopEnabled]);

  // Seamless Multi-Clip V1 Playback: automatically switch active V1 clip when playhead crosses cuts
  useEffect(() => {
    if (!playing) return;
    const activeV1 = clips.find(c => {
      if (c.trackId !== "V1") return false;
      const len = Math.max(0.1, (c.trimEnd - c.trimStart) / (c.speed || 1));
      return sequenceTime >= c.startTime && sequenceTime < c.startTime + len;
    });
    if (activeV1 && activeV1.id !== selectedId && selected?.trackId === "V1") {
      setSelectedId(activeV1.id);
    }
  }, [playing, sequenceTime, clips, selectedId, selected?.trackId]);

  const activeLayerClips = useMemo(() => {
    const trackVisibility = { V1: trackState.v1Visible, V2: trackState.v2Visible, V3: trackState.v3Visible };
    return (["V1", "V2", "V3"] as const)
      .filter(trackId => trackVisibility[trackId])
      .map(trackId => {
        const activeOnTrack = clips
          .filter(clip => clip.trackId === trackId && sequenceTime >= clip.startTime &&
            sequenceTime < clip.startTime + Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1)))
          .sort((left, right) => left.startTime - right.startTime);
        return activeOnTrack[activeOnTrack.length - 1];
      })
      .filter((clip): clip is TimelineClip => clip !== undefined && clip.id !== selectedId);
  }, [clips, sequenceTime, selectedId, trackState.v1Visible, trackState.v2Visible, trackState.v3Visible]);

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    for (const clip of activeLayerClips) {
      const layerVideo = layerVideoRefs.current[clip.id];
      if (!layerVideo) continue;
      layerVideo.muted = masterMuted || trackState.a1Muted || clip.audio.muted;
      layerVideo.volume = Math.min(1, Math.max(0, clip.audio.volume));
      layerVideo.playbackRate = Math.min(4, Math.max(0.25, playbackRate * (clip.speed || 1)));
      const syncLayer = () => {
        if (!layerVideo.isConnected) return;
        const localTime = Math.min(clip.trimEnd, clip.trimStart + Math.max(0, sequenceTime - clip.startTime) * (clip.speed || 1));
        if (Math.abs(layerVideo.currentTime - localTime) > 0.12) {
          try { layerVideo.currentTime = localTime; } catch { /* Wait for metadata or seek readiness. */ }
        }
        if (playing) void layerVideo.play().catch(() => undefined);
        else layerVideo.pause();
      };
      if (layerVideo.readyState >= 1) syncLayer();
      else {
        layerVideo.addEventListener("loadedmetadata", syncLayer, { once: true });
        cleanups.push(() => layerVideo.removeEventListener("loadedmetadata", syncLayer));
      }
    }
    return () => cleanups.forEach(cleanup => cleanup());
  }, [activeLayerClips, sequenceTime, playing, playbackRate, masterMuted, trackState.a1Muted]);

  const activeCaption = useMemo(() => {
    if (!trackState.ccVisible) return null;
    return captions.find(c => sequenceTime >= c.start && sequenceTime <= c.end) ?? null;
  }, [captions, sequenceTime, trackState.ccVisible]);

  // Live Real Luma / RGB Histogram Scope in Color Tab
  useEffect(() => {
    if (inspectorTab !== "color" || !selected) return;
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
        if (scopeMode === "waveform") {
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
  }, [inspectorTab, selected, clipTime, scopeMode]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    const wasPlaying = playing;
    video.crossOrigin = "anonymous";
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
      const pendingSeek = pendingSeekRef.current;
      const hasPendingSeek = pendingSeek?.clipId === selected.id;
      const startAt = hasPendingSeek
        ? Math.min(selected.trimEnd > 0 ? selected.trimEnd : dur, Math.max(selected.trimStart, pendingSeek.localTime))
        : Math.min(selected.trimStart, dur || selected.trimStart);
      video.currentTime = startAt;
      video.playbackRate = playbackRate * (selected.speed || 1);
      setClipTime(startAt);
      setSequencePlayhead(hasPendingSeek ? pendingSeek.sequenceTime : selected.startTime);
      if (hasPendingSeek) pendingSeekRef.current = null;
      if (wasPlaying) {
        void video.play().catch(() => setPlaying(false));
      }
    };

    video.addEventListener("loadedmetadata", onMeta);
    return () => video.removeEventListener("loadedmetadata", onMeta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selected?.url]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    video.muted = masterMuted || trackState.a1Muted || selected.audio.muted;
    video.volume = Math.min(1, Math.max(0, selected.audio.volume));
    const clipLen = Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1));
    const p = Math.max(0, Math.min(1, ((clipTime - selected.trimStart) / (selected.speed || 1)) / clipLen));
    const curveMult = evaluateSpeedCurve(selected.speedCurve, p);
    const voiceRateBoost =
      selected.audio.voiceEffect === "chipmunk"
        ? 1.35
        : selected.audio.voiceEffect === "deep-voice"
          ? 0.82
          : selected.audio.pitchSemitones
            ? Math.pow(2, selected.audio.pitchSemitones / 12)
            : 1;
    const videoWithPitch = video as HTMLVideoElement & { preservesPitch?: boolean };
    if ("preservesPitch" in videoWithPitch) {
      videoWithPitch.preservesPitch =
        selected.audio.voiceEffect === "chipmunk" ||
        selected.audio.voiceEffect === "deep-voice" ||
        Boolean(selected.audio.pitchSemitones)
          ? false
          : selected.audio.keepPitch !== false;
    }
    video.playbackRate = Math.min(4, Math.max(0.25, playbackRate * (selected.speed || 1) * curveMult * voiceRateBoost));

    // Attach real Live Web Audio 5-Band EQ + Pan + Voice FX DSP when any processor is engaged
    const eq = selected.audio.eq5;
    const hasEq = Boolean(eq && (eq.sub80 || eq.warm250 || eq.mid1k || eq.pres4k || eq.air10k));
    const hasDsp =
      hasEq ||
      Math.abs(selected.audio.pan || 0) > 0.02 ||
      (selected.audio.voiceEffect && selected.audio.voiceEffect !== "none") ||
      Boolean(selected.audio.reduceNoise) ||
      Boolean(selected.audio.normalizeLoudness);
    if (hasDsp && !liveAudioRigRef.current) {
      try {
        liveAudioRigRef.current = createLiveVideoAudioRig(video);
      } catch {
        // Ignore if element is already bound or cross-origin blocked
      }
    }
    if (liveAudioRigRef.current) {
      liveAudioRigRef.current.apply({
        eq5: selected.audio.eq5,
        pan: selected.audio.pan,
        volume: selected.audio.volume,
        muted: masterMuted || trackState.a1Muted || selected.audio.muted,
        voiceEffect: selected.audio.voiceEffect,
        reduceNoise: selected.audio.reduceNoise,
        normalizeLoudness: selected.audio.normalizeLoudness
      });
    }
  }, [masterMuted, trackState.a1Muted, selected, playbackRate, clipTime]);

  // Keep the inspector's selected source AND Blur Fill backdrop aligned to the shared sequence clock.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selected) return;
    const clipEnd = selected.trimEnd > selected.trimStart ? selected.trimEnd : video.duration || selected.duration || 1;
    const end = selected.startTime + Math.max(0.1, (clipEnd - selected.trimStart) / (selected.speed || 1));
    const active = sequenceTime >= selected.startTime && sequenceTime < end;
    const blurBg = blurBackdropVideoRef.current;
    const abRaw = abRawVideoRef.current;
    if (!active) {
      video.pause();
      blurBg?.pause();
      abRaw?.pause();
      return;
    }
    const elapsed = Math.max(0, sequenceTime - selected.startTime) * (selected.speed || 1);
    const localTime = selected.reversed
      ? Math.max(selected.trimStart, clipEnd - elapsed)
      : Math.min(clipEnd, selected.trimStart + elapsed);

    if (selected.reversed) {
      video.pause();
      if (video.readyState >= 1 && Math.abs(video.currentTime - localTime) > 0.04) {
        try {
          video.currentTime = localTime;
          setClipTime(localTime);
        } catch {
          // Wait for seekable
        }
      }
    } else {
      if (video.readyState >= 1 && Math.abs(video.currentTime - localTime) > 0.12) {
        try { video.currentTime = localTime; } catch { /* Resync when seekable */ }
      }
      if (playing && video.paused) void video.play().catch(() => undefined);
      if (!playing) video.pause();
    }

    // Keep Blur Fill backdrop & A/B raw comparison video in lockstep
    if (blurBg && canvasBackdrop.mode === "blur") {
      if (blurBg.readyState >= 1 && Math.abs(blurBg.currentTime - localTime) > 0.14) {
        try { blurBg.currentTime = localTime; } catch { /* ignore */ }
      }
      blurBg.playbackRate = video.playbackRate;
      if (playing && !selected.reversed && blurBg.paused) void blurBg.play().catch(() => undefined);
      if (!playing || selected.reversed) blurBg.pause();
    }
    if (abRaw && compareGrade) {
      if (abRaw.readyState >= 1 && Math.abs(abRaw.currentTime - localTime) > 0.1) {
        try { abRaw.currentTime = localTime; } catch { /* ignore */ }
      }
      abRaw.playbackRate = video.playbackRate;
      if (playing && !selected.reversed && abRaw.paused) void abRaw.play().catch(() => undefined);
      if (!playing || selected.reversed) abRaw.pause();
    }
  }, [selected, selectedId, sequenceTime, playing, canvasBackdrop.mode, compareGrade]);

  const primaryMusic = musicTracks[0] ?? null;

  useEffect(() => {
    for (const track of musicTracks) {
      const asset = assets.find(item => item.id === track.assetId);
      const audio = track.id === primaryMusic?.id ? musicAudioRef.current : musicAudioRefs.current[track.id];
      if (!audio || !asset?.url) continue;
      audio.muted = masterMuted || track.muted ||
        ((track.trackId ?? "A2") === "A2" ? trackState.a2Muted : trackState.a3Muted);
      audio.volume = Math.min(1, Math.max(0, track.duckOnSpeech ? track.volume * 0.35 : track.volume));
      audio.playbackRate = Math.min(4, Math.max(0.25, playbackRate));
      const endTime = track.startTime + track.duration;
      if (sequenceTime < track.startTime || sequenceTime >= endTime || !playing) {
        audio.pause();
        continue;
      }
      const localTime = sequenceTime - track.startTime;
      if (Math.abs(audio.currentTime - localTime) > 0.12) audio.currentTime = localTime;
      if (audio.paused) void audio.play().catch(() => undefined);
    }
  }, [musicTracks, assets, sequenceTime, playing, playbackRate, masterMuted, trackState.a2Muted, trackState.a3Muted, primaryMusic?.id]);

  const primaryMusicAsset = primaryMusic
    ? assets.find(a => a.id === primaryMusic.assetId) ?? null
    : null;

  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio || !primaryMusic) return;
    audio.muted = masterMuted || primaryMusic.muted ||
      ((primaryMusic.trackId ?? "A2") === "A2" ? trackState.a2Muted : trackState.a3Muted);
    audio.volume = Math.min(
      1,
      Math.max(0, primaryMusic.duckOnSpeech ? primaryMusic.volume * 0.35 : primaryMusic.volume)
    );
  }, [masterMuted, trackState.a2Muted, trackState.a3Muted, primaryMusic]);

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

  async function addVideoClip(asset: EditorAsset) {
    const targetTrack = !trackState.v1Locked ? "V1" : !trackState.v2Locked ? "V2" : !trackState.v3Locked ? "V3" : null;
    if (!asset.url || !targetTrack) return;
    const probedDuration = await probeVideoDuration(asset.url);
    const clip: TimelineClip = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      trackId: targetTrack,
      startTime: sequenceDuration,
      name: asset.name,
      url: asset.url,
      trimStart: 0,
      trimEnd: probedDuration > 0 ? Number(probedDuration.toFixed(2)) : 0,
      duration: probedDuration,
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

  // ── CAPCUT PRO AUTO & CREATIVE HANDLERS ───────────────────────────────────
  function handleAddCapCutSticker(def: CapCutStickerDef) {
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

  function handlePreviewCapCutSfx(sfxId: CapCutSfxId) {
    const wavBytes = generateCapCutSfxWav(sfxId);
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    void audio.play().catch(() => URL.revokeObjectURL(url));
  }

  function handleAddCapCutSfxToTimeline(sfxId: CapCutSfxId, label: string, durationSec: number) {
    const wavBytes = generateCapCutSfxWav(sfxId);
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const sfxAssetId = `capcut-sfx-${sfxId}-${crypto.randomUUID().slice(0, 8)}`;
    const asset: EditorAsset = {
      id: sfxAssetId,
      name: `${label}.wav`,
      type: "audio",
      mimeType: "audio/wav",
      sizeBytes: blob.size,
      url
    };
    setAssets(prev => [asset, ...prev]);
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

  function handleAutoColorEnhance() {
    if (!selected) return;
    const pixels = sampleSelectedVideoPixels();
    const autoGrade = pixels
      ? analyzeAutoColorFromPixels(pixels.data, pixels.width, pixels.height)
      : { ...COLOR_PRESETS["Broadcast Crisp"], preset: "Auto Enhanced" };
    updateSelectedClip({ color: autoGrade });
    setStatus(
      `Auto Color enhanced (Exp ${autoGrade.exposure > 0 ? "+" : ""}${autoGrade.exposure}, Con ${autoGrade.contrast > 0 ? "+" : ""}${autoGrade.contrast}, Sat ${autoGrade.saturation > 0 ? "+" : ""}${autoGrade.saturation})`
    );
  }

  function handleAutoReframe(targetAspect: AspectRatio) {
    if (!selected) return;
    const pixels = sampleSelectedVideoPixels();
    const reframe = pixels
      ? analyzeAutoReframeFromPixels(pixels.data, pixels.width, pixels.height)
      : { xPct: 0, yPct: 0, recommendedScale: targetAspect === "16:9" ? 100 : 128 };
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
    setStatus(`Auto Reframed to ${targetAspect} (subject centered at X:${reframe.xPct}%, Y:${reframe.yPct}%)`);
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
          setStatus(`Auto Beat Sync detected ${res.beats.length} beats (~${res.estimatedBpm || 120} BPM)`);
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
    setStatus(`Applied DRIX Velocity speed ramp to ${selected.name}`);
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
    setStatus("Auto Cutout background removal enabled — pick any studio backdrop in Canvas!");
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
    const autoGrade = pixels
      ? analyzeAutoColorFromPixels(pixels.data, pixels.width, pixels.height)
      : { ...COLOR_PRESETS["Broadcast Crisp"], preset: "Auto Enhanced" };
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
    textEffect?: CanvaTextEffect;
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
        setPast(prev => [...prev.slice(-49), originalClips]);
        setFuture([]);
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
    if (!selected || selected.trackId === "V1" || isTrackLocked("V1") || isTrackLocked(selected.trackId)) return;
    const angleDuration = Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1));
    const angleEnd = selected.startTime + angleDuration;
    if (sequenceTime < selected.startTime || sequenceTime >= angleEnd - 0.05) {
      setStatus("Move the playhead inside the selected V2/V3 camera angle before cutting it to V1.");
      return;
    }
    const currentProgram = clips.find(clip => {
      if (clip.trackId !== "V1") return false;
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
    const next = clips.filter(clip => clip.id !== currentProgram?.id);
    if (currentProgram && sequenceTime > currentProgram.startTime + 0.05) {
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
    if (currentProgram && switchEnd < programEnd - 0.05) {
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
    const styleDef = CAPCUT_CAPTION_STYLES.find(s => s.id === opts.preset);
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
    const targetUrl =
      opts?.source === "audio" && primaryMusicAsset?.url ? primaryMusicAsset.url : selected.url;
    let segments: Array<{ start: number; end: number }> = [];
    try {
      const analysis = await analyzeClipAudio(targetUrl, {
        thresholdDb: -36,
        minSilenceSec: 0.45
      });
      segments = analysis.keptSegments.map(s => ({
        start: Number((selected.startTime + Math.max(0, s.start - selected.trimStart) / (selected.speed || 1)).toFixed(2)),
        end: Number((selected.startTime + Math.max(0.25, s.end - selected.trimStart) / (selected.speed || 1)).toFixed(2))
      }));
    } catch {
      const len = Math.max(2, (selected.trimEnd > selected.trimStart ? selected.trimEnd : selected.duration || 6) - selected.trimStart);
      segments = [{ start: selected.startTime, end: selected.startTime + len }];
    }
    let built = alignScriptToSpeechSegments(segments, opts?.scriptText, opts?.maxWordsPerCue ?? 3);
    if (opts?.removeFillers) built = cleanCaptionFillerWords(built);
    setCaptions(prev => (opts?.clearExisting === false ? [...prev, ...built].sort((a, b) => a.start - b.start) : built));
    setDirty(true);
    setInspectorTab("captions");
    setAutoCaptionsOpen(false);
    setStatus(
      fallbackReason
        ? `Cloud speech unavailable (${fallbackReason}) — generated ${built.length} local audio-synced caption cue(s). Edit inline in Captions.`
        : `Synced ${built.length} caption cue(s) to clip audio waveform.`
    );
  }

  async function runCloudTranscribe(opts?: Partial<AutoCaptionOptions>) {
    if (!selected) return;
    setTranscribing(true);
    setCaptionModalFeedback("");
    applyCaptionTemplateOpts(opts);
    setStatus("Running DRIX STUDIO Auto Captions…");
    try {
      if (opts?.mode === "local-script") {
        await runOfflineAudioCaptions(opts);
        return;
      }
      let targetAssetId = selected.assetId;
      if (opts?.source === "audio") {
        const voiceTrack = musicTracks.find(t => (t.trackId ?? "A2") === "A2") ?? musicTracks[0];
        if (voiceTrack?.assetId) targetAssetId = voiceTrack.assetId;
      }
      const clipDurSec = Math.max(1, Math.ceil(selected.duration || selected.trimEnd || sequenceDuration || 10));
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          assetId: targetAssetId,
          durationSeconds: clipDurSec,
          ...(opts?.language && opts.language !== "auto" ? { language: opts.language } : {})
        })
      });
      const json = (await res.json()) as { captions?: CaptionCue[]; error?: string };
      if (!res.ok) {
        // Automatic real local Web Audio speech-timing fallback so Auto Captions ALWAYS works!
        await runOfflineAudioCaptions(opts, json.error || `HTTP ${res.status}`);
        return;
      }
      let imported = (json.captions ?? []).map(c => ({
        ...c,
        start: Number((selected.startTime + Math.max(0, c.start - selected.trimStart) / (selected.speed || 1)).toFixed(2)),
        end: Number((selected.startTime + Math.max(0.15, c.end - selected.trimStart) / (selected.speed || 1)).toFixed(2))
      }));
      if (opts?.removeFillers) {
        imported = cleanCaptionFillerWords(imported);
      }
      if (opts?.maxWordsPerCue && opts.maxWordsPerCue > 0) {
        imported = splitCaptionsIntoViralChunks(imported, opts.maxWordsPerCue);
      }
      if (imported.length === 0) {
        await runOfflineAudioCaptions(opts, "no spoken words detected by cloud engine");
        return;
      }
      setCaptions(prev => (opts?.clearExisting === false ? [...prev, ...imported].sort((a, b) => a.start - b.start) : imported));
      setDirty(true);
      setAutoCaptionsOpen(false);
      setInspectorTab("captions");
      setStatus(`Generated ${imported.length} caption cues via DRIX STUDIO Speech-to-Text.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transcription failed.";
      setCaptionModalFeedback(msg);
      await runOfflineAudioCaptions(opts, msg);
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
      setStatus(`Stabilized "${selected.name}" (${strength}, ${stab.samples.length} frames, ${stab.zoomScale.toFixed(2)}× safety crop).`);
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
          ? `Camera locked to subject across ${points.length} tracked frames.`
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
      if (result.removedPauses.length > 0 && result.keptSegments.length > 0) {
        const idx = clips.findIndex(c => c.id === selected.id);
        let cursor = selected.startTime;
        const segments: TimelineClip[] = result.keptSegments.map((seg, i) => {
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
        commit(next, segments[0]?.id ?? selected.id, `Smart Clipper trimmed ${result.removedPauses.length} pauses (${result.timeSavedSeconds}s saved) into ${segments.length} tight clips.`);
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
    const remaining = rippleDeletePlacement(
      clips.map(c => ({
        ...c,
        duration: Math.max(0.1, ((c.trimEnd > c.trimStart ? c.trimEnd : c.duration || 4) - c.trimStart) / (c.speed || 1))
      })),
      selected.id
    ).map(item => {
      const orig = clips.find(c => c.id === item.id)!;
      return { ...orig, startTime: item.startTime };
    });
    commit(remaining, remaining[0]?.id ?? "", `Ripple-deleted "${selected.name}" and closed gap`);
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
      version: 1,
      app: "DRIX STUDIO",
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
    setStatus("Exported portable .drix.json project backup.");
  }

  async function handleImportBackupJson(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as Record<string, unknown>;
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

  function seekToSequenceTime(targetSec: number) {
    if (!clips.length) return;
    const safeTarget = Math.max(0, Math.min(sequenceDuration, targetSec));
    const activeAtTarget = clipOffsets
      .filter(offset => safeTarget >= offset.start && safeTarget < offset.end)
      .sort((left, right) => (left.trackId === "V1" ? 1 : left.trackId === "V2" ? 2 : 3) -
        (right.trackId === "V1" ? 1 : right.trackId === "V2" ? 2 : 3));
    const match = activeAtTarget[activeAtTarget.length - 1] ??
      clipOffsets.find(offset => offset.start >= safeTarget) ??
      clipOffsets[clipOffsets.length - 1];
    if (!match) return;
    const targetClip = clips.find(c => c.id === match.id);
    if (!targetClip) return;
    const localOffset = (safeTarget - match.start) * (targetClip.speed || 1);
    const localTime = Math.max(targetClip.trimStart, Math.min(targetClip.trimEnd, targetClip.trimStart + localOffset));
    setSequencePlayhead(safeTarget);
    if (targetClip.id !== selectedId) {
      pendingSeekRef.current = { clipId: targetClip.id, localTime, sequenceTime: safeTarget };
      setSelectedId(targetClip.id);
    } else if (videoRef.current) {
      pendingSeekRef.current = null;
      videoRef.current.currentTime = localTime;
      setClipTime(localTime);
    }
    // Seek every music lane in its own source-time domain. A lane's media
    // currentTime is relative to its clip, not the sequence's absolute clock.
    for (const track of musicTracks) {
      const audio = track.id === primaryMusic?.id ? musicAudioRef.current : musicAudioRefs.current[track.id];
      if (!audio) continue;
      const localTime = Math.max(0, Math.min(track.duration, safeTarget - track.startTime));
      try { audio.currentTime = localTime; } catch { /* The media element will resync when seekable. */ }
    }
  }

  const togglePlay = useCallback(() => {
    if (!clips.length) return;
    if (playing) {
      videoRef.current?.pause();
      Object.values(layerVideoRefs.current).forEach(video => video?.pause());
      Object.values(musicAudioRefs.current).forEach(audio => audio?.pause());
      musicAudioRef.current?.pause();
      setPlaying(false);
      return;
    }
    if (sequenceTime >= sequenceDuration - 0.01) setSequencePlayhead(0);
    const selectedEnd = selected
      ? selected.startTime + Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1))
      : 0;
    const selectedIsActive = Boolean(selected && sequenceTime >= selected.startTime && sequenceTime < selectedEnd);
    if (selectedIsActive) void videoRef.current?.play().catch(() => undefined);
    Object.values(layerVideoRefs.current).forEach(video => {
      if (video) void video.play().catch(() => undefined);
    });
    Object.values(musicAudioRefs.current).forEach(audio => {
      if (audio) void audio.play().catch(() => undefined);
    });
    if (musicAudioRef.current) void musicAudioRef.current.play().catch(() => undefined);
    setPlaying(true);
  }, [clips.length, playing, sequenceTime, sequenceDuration, selected]);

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
    setSequencePlayhead(selected.startTime + Math.max(0, nextTime - selected.trimStart) / (selected.speed || 1));
  }

  // Fast direct save (no redundant auth.getUser() round-trip)
  const saveTimeline = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    setStatus("Saving…");
    try {
      const db = createClient();
      const serialized: SavedTimelineItem[] = clips.map((clip, idx) => ({
        assetId: clip.assetId,
        trackId: clip.trackId,
        startTime: Number(clip.startTime.toFixed(3)),
        trimStart: Number(clip.trimStart.toFixed(3)),
        trimEnd: Number(Math.max(clip.trimEnd, clip.trimStart + 0.1).toFixed(3)),
        label: clip.name,
        speed: clip.speed,
        speedCurve: clip.speedCurve,
        reversed: clip.reversed,
        transitionIn: clip.transitionIn,
        transitionDuration: clip.transitionDuration,
        animation: clip.animation,
        mask: clip.mask,
        crop: clip.crop,
        stabilization: clip.stabilization,
        cameraTrack: clip.cameraTrack,
        colorWheels: clip.colorWheels,
        pipFrame: clip.pipFrame,
        matteColor: clip.matteColor,
        transform: clip.transform,
        chromaKey: clip.chromaKey,
        keyframes: clip.keyframes,
        color: clip.color,
        effects: clip.effects,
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
                textLayers,
                canvasShapes,
                stickers,
                templateOverlays,
                canvasBackdrop,
                cover: projectCover,
                letterbox,
                timecodeBurnIn,
                mosaicBoxes,
                musicTracks,
                trackStates: {
                  v1Visible: trackState.v1Visible,
                  v2Visible: trackState.v2Visible,
                  v3Visible: trackState.v3Visible,
                  a1Muted: trackState.a1Muted,
                  a2Muted: trackState.a2Muted,
                  a3Muted: trackState.a3Muted
                },
                versions
              }
            }
          : {})
      }));

      const { error } = await db.from("edit_sessions").upsert(
        {
          project_id: projectId,
          timeline: serialized,
          updated_by: userId
        },
        { onConflict: "project_id" }
      );
      if (error) throw error;
      setDirty(false);
      setStatus("Saved");
      return true;
    } catch (err) {
      setStatus(`Save failed: ${err instanceof Error ? err.message : "Error"}`);
      return false;
    } finally {
      setSaving(false);
    }
  }, [
    clips,
    aspectRatio,
    exportFps,
    exportRes,
    captions,
    captionStyle,
    markers,
    overlays,
    textLayers,
    canvasShapes,
    stickers,
    templateOverlays,
    canvasBackdrop,
    projectCover,
    letterbox,
    timecodeBurnIn,
    mosaicBoxes,
    musicTracks,
    trackState,
    versions,
    projectId,
    userId
  ]);

  // Debounced autosave (2.5s after edit)
  useEffect(() => {
    if (!autosaveEnabled || !dirty || saving || clips.length === 0) return;
    const timer = setTimeout(() => {
      void saveTimeline();
    }, Math.max(5, Math.min(120, autosaveSeconds)) * 1000);
    return () => clearTimeout(timer);
  }, [autosaveEnabled, dirty, saving, clips.length, saveTimeline, autosaveSeconds]);

  // Instant Local Baked Video Render (bakes ALL color, transform, logo, captions & audio!)
  async function runLocalBakedExport() {
    if (!clips.length || localRendering) return;
    const orderedPrimaryClips = clips.filter(clip => clip.trackId === "V1").slice().sort((a, b) => a.startTime - b.startTime);
    let expectedStart = 0;
    const localVideoIsLinear = trackState.v1Visible && clips.every(clip => clip.trackId === "V1") && orderedPrimaryClips.every(clip => {
      const matches = Math.abs(clip.startTime - expectedStart) <= 0.04;
      expectedStart += Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
      return matches;
    });
    const localAudioIsLinear = !trackState.a1Muted && !trackState.a2Muted && musicTracks.length <= 1 && musicTracks.every(track =>
      (track.trackId ?? "A2") === "A2" && track.startTime <= 0.04 && track.duration >= expectedStart
    );
    const localOverlayIsLinear = (trackState.v2Visible || overlays.length === 0) && overlays.every(layer => layer.startTime <= 0.04 && layer.endTime >= expectedStart);
    if (!localVideoIsLinear || !localAudioIsLinear || !localOverlayIsLinear) {
      setStatus("This timeline uses layered tracks or non-linear placement. Use Cloud FFmpeg Export to preserve the full arrangement.");
      setInspectorTab("deliver");
      return;
    }
    if (dirty) void saveTimeline();
    setLocalRendering(true);
    setLocalProgress(0);
    setLocalLabel("Starting local render…");
    setInspectorTab("deliver");
    if (localResult?.url) URL.revokeObjectURL(localResult.url);
    setLocalResult(null);

    try {
      const activeOverlayItem = overlays[0] ?? null;
      const overlayAsset = activeOverlayItem
        ? assets.find(a => a.id === activeOverlayItem.assetId) ?? null
        : null;

      const rendered = await renderSequenceLocally({
        clips: orderedPrimaryClips.map(c => ({
          url: c.url,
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
          audio: c.audio
        })),
        aspectRatio,
        fps: exportFps,
        overlay:
          activeOverlayItem && overlayAsset?.url
            ? { url: overlayAsset.url, layer: activeOverlayItem }
            : null,
        textLayers,
        canvasShapes,
        stickers,
        templateOverlays,
        canvasBackdrop,
        letterbox,
        timecodeBurnIn,
        mosaicBoxes,
        music:
          primaryMusic && primaryMusicAsset?.url
            ? {
                url: primaryMusicAsset.url,
                volume: primaryMusic.volume,
                duckOnSpeech: primaryMusic.duckOnSpeech,
                muted: primaryMusic.muted
              }
            : null,
        captions,
        captionStyle,
        onProgress: (pct, label) => {
          setLocalProgress(pct);
          setLocalLabel(label);
        }
      });

      setLocalResult({ url: rendered.url, ext: rendered.ext, size: rendered.blob.size });
      setStatus("Edited video rendered and ready for preview & download");
    } catch (err) {
      setLocalLabel(err instanceof Error ? err.message : "Local render failed");
      setStatus("Local render failed");
    } finally {
      setLocalRendering(false);
    }
  }

  async function queueCloudExport() {
    if (!clips.length || exportingCloud) return;
    const ok = await saveTimeline();
    if (!ok) return;
    setExportingCloud(true);
    setInspectorTab("deliver");
    try {
      const response = await fetch("/api/render-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not queue cloud export.");
      setExportJob({ id: result.job.id, status: result.job.status, progress: 0 });
      setStatus("Cloud FFmpeg MP4 render queued");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExportingCloud(false);
    }
  }

  async function handleInlineUpload(file: File) {
    setUploadingInline(true);
    setStatus(`Uploading ${file.name}…`);
    try {
      const supabase = createClient();
      const cleaned = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-120);
      const objectPath = `${projectId}/${crypto.randomUUID()}-${cleaned}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, file, { contentType: file.type, upsert: false });
      if (upErr) throw new Error(upErr.message);

      const lowerName = file.name.toLowerCase();
      const mType = file.type.startsWith("video/") || /\.(mp4|mov|mkv|webm|m4v)$/.test(lowerName)
        ? "video"
        : file.type.startsWith("audio/") || /\.(mp3|wav|aac|m4a|flac|ogg)$/.test(lowerName)
          ? "audio"
          : file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg|avif)$/.test(lowerName)
            ? "image"
            : "other";

      let durationMs: number | null = null;
      if (mType === "video" || mType === "audio") {
        const localObjUrl = URL.createObjectURL(file);
        try {
          const secs = await probeVideoDuration(localObjUrl);
          if (secs > 0) durationMs = Math.round(secs * 1000);
        } finally {
          URL.revokeObjectURL(localObjUrl);
        }
      }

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
      if (mType === "video" && added.url && clips.length === 0) {
        const newClip: TimelineClip = {
          id: crypto.randomUUID(),
          assetId: added.id,
          trackId: "V1",
          startTime: 0,
          name: added.name,
          url: added.url,
          trimStart: 0,
          trimEnd: 0,
          duration: 0,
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
        setClips([newClip]);
        setSelectedId(newClip.id);
        setDirty(true);
      }
      setStatus(`Imported ${file.name}`);
    } catch (err) {
      setStatus(`Import failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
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
      } else if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === "s" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        splitAtPlayhead();
      } else if (e.key.toLowerCase() === "c" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        splitAtPlayhead();
      } else if (e.key.toLowerCase() === "i" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        if (clipTime < selected.trimEnd - 0.1) {
          updateSelectedClip({ trimStart: Number(clipTime.toFixed(2)) });
          setStatus(`Marked In point at ${formatTimecode(clipTime, fps)}`);
        }
      } else if (e.key.toLowerCase() === "o" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        if (clipTime > selected.trimStart + 0.1) {
          updateSelectedClip({ trimEnd: Number(clipTime.toFixed(2)) });
          setStatus(`Marked Out point at ${formatTimecode(clipTime, fps)}`);
        }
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
        if (!playing) {
          void videoRef.current?.play().then(() => setPlaying(true)).catch(() => {});
        }
        setStatus(`Shuttle forward ${nextRate}× (J/K/L)`);
      } else if (e.key.toLowerCase() === "j" && !e.ctrlKey && !e.metaKey && selected) {
        e.preventDefault();
        if (videoRef.current) {
          const prevT = Math.max(selected.trimStart, videoRef.current.currentTime - 2);
          videoRef.current.currentTime = prevT;
          setClipTime(prevT);
        }
        setStatus("Shuttle back 2s (J/K/L)");
      } else if (e.key.toLowerCase() === "v" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTool("select");
        setStatus("Selection tool (V)");
      } else if (e.key.toLowerCase() === "t" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        addCaptionAtPlayhead();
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
        handleRippleDeleteSelected();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function handleImportCubeLut(file: File) {
    if (!selected) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/);
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;
      let minLuma = 1;
      let maxLuma = 0;
      for (const raw of lines) {
        const line = raw.trim();
        if (!line || line.startsWith("#") || /^[A-Z_]+/.test(line)) continue;
        const parts = line.split(/\s+/).map(Number);
        if (parts.length === 3 && parts.every(n => Number.isFinite(n))) {
          sumR += parts[0];
          sumG += parts[1];
          sumB += parts[2];
          const luma = 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
          if (luma < minLuma) minLuma = luma;
          if (luma > maxLuma) maxLuma = luma;
          count += 1;
        }
      }
      if (count < 8) {
        setStatus("Invalid .cube LUT file (no RGB table entries found).");
        return;
      }
      const avgR = sumR / count;
      const avgG = sumG / count;
      const avgB = sumB / count;
      const avgLuma = 0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB;
      const exposure = Math.max(-50, Math.min(50, Math.round((avgLuma - 0.5) * 90)));
      const contrast = Math.max(-40, Math.min(60, Math.round(((maxLuma - minLuma) - 0.92) * 85)));
      const temperature = Math.max(-50, Math.min(50, Math.round((avgR - avgB) * 140)));
      const tint = Math.max(-50, Math.min(50, Math.round((avgG - (avgR + avgB) / 2) * 140)));
      const lutName = file.name.replace(/\.cube$/i, "").slice(0, 28);
      updateSelectedClip({
        color: {
          ...selected.color,
          preset: `LUT: ${lutName}`,
          exposure,
          contrast,
          temperature,
          tint
        }
      });
      setStatus(`Imported .cube LUT "${file.name}" (${count} entries) and applied to ${selected.name}`);
    } catch {
      setStatus("Could not read .cube LUT file.");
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
  const activeOverlay = overlays[0] ?? null;
  const activeOverlayAsset = activeOverlay
    ? assets.find(a => a.id === activeOverlay.assetId) ?? null
    : null;

  const playheadPercent =
    sequenceDuration > 0 ? Math.min(100, Math.max(0, (sequenceTime / sequenceDuration) * 100)) : 0;

  return (
    <div className="video-workstation flex h-screen flex-col overflow-hidden bg-[#121212] text-[#e2e2e2]">
      {primaryMusicAsset?.url && (
        <audio ref={musicAudioRef} src={primaryMusicAsset.url} preload="auto" />
      )}
      {musicTracks.filter(track => track.id !== primaryMusic?.id).map(track => {
        const asset = assets.find(item => item.id === track.assetId);
        return asset?.url ? (
          <audio key={track.id} ref={element => { musicAudioRefs.current[track.id] = element; }} src={asset.url} preload="auto" />
        ) : null;
      })}

      {/* Top Ultra-Minimal Flat NLE Bar */}
      <header className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[#2b2b2b] bg-[#1a1a1a] px-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" title="Overview" className="opacity-90 hover:opacity-100">
            <DrixWordmark compact />
          </Link>
          <Link
            href="/projects"
            title="All Projects"
            className="inline-flex items-center gap-1 text-[11px] text-[#8e8e8e] hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" />
          </Link>
          <nav className="flex items-center gap-4 text-[11.5px] font-medium">
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="text-[#8f8f8f] hover:text-white cursor-pointer"
            >
              Import
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab(inspectorTab === "deliver" ? "color" : inspectorTab)}
              className={`py-1 cursor-pointer ${
                inspectorTab !== "deliver"
                  ? "border-b-2 border-[#2d8cff] text-white"
                  : "text-[#8f8f8f] hover:text-white"
              }`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab("deliver")}
              disabled={clips.length === 0}
              className={`py-1 disabled:opacity-35 cursor-pointer ${
                inspectorTab === "deliver"
                  ? "border-b-2 border-[#2d8cff] text-white"
                  : "text-[#8f8f8f] hover:text-white"
              }`}
            >
              Export
            </button>
          </nav>
        </div>

        {/* Center Sequence Title & Status */}
        <div className="hidden items-center gap-2 md:flex">
          <select
            value={projectId}
            onChange={e => router.push(`/editor/${e.target.value}`)}
            aria-label="Switch project"
            className="max-w-[220px] truncate border-0 bg-transparent text-center text-[11.5px] font-medium text-[#c8c8c8] hover:text-white focus:outline-none cursor-pointer"
          >
            {otherProjects.map(p => (
              <option key={p.id} value={p.id} className="bg-[#1d1d1d] text-[#e2e2e2]">
                {p.name}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-[#6d6d6d]">
            — {saving ? "Saving…" : dirty ? "Edited" : "Saved"}
          </span>
          <span className="hidden font-mono text-[10px] text-[#5e5e5e] xl:inline">
            ({exportRes.toUpperCase()} · {exportFps}fps)
          </span>
        </div>

        {/* Right Subtle Utilities */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={!past.length}
            title="Undo (Ctrl+Z)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#8e8e8e] hover:bg-[#2a2a2a] hover:text-white disabled:opacity-25 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!future.length}
            title="Redo (Ctrl+Shift+Z)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#8e8e8e] hover:bg-[#2a2a2a] hover:text-white disabled:opacity-25 cursor-pointer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setVoiceoverOpen(true)}
            title="Record Live Voiceover (Track A2)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#8e8e8e] hover:bg-[#2a2a2a] hover:text-[#ed1c2b] cursor-pointer"
          >
            <Mic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard Shortcuts (?)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#8e8e8e] hover:bg-[#2a2a2a] hover:text-white cursor-pointer"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAutosaveEnabled(v => !v)}
            title="Toggle automatic saving"
            className="hidden h-6 items-center px-1.5 text-[10.5px] text-[#7c7c7c] hover:text-[#d0d0d0] sm:inline-flex cursor-pointer"
          >
            {autosaveEnabled ? "ESSENTIALS" : "MANUAL"}
          </button>
          <button
            type="button"
            onClick={() => void saveTimeline()}
            disabled={saving}
            title="Save Project (Ctrl+S)"
            className={`inline-flex h-6 items-center gap-1 rounded-[3px] px-2 text-[11px] font-medium cursor-pointer ${
              dirty
                ? "border border-[#3f4756] bg-[#242934] text-white hover:bg-[#2c3340]"
                : "text-[#9c9c9c] hover:bg-[#2a2a2a] hover:text-white"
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
              className="inline-flex h-6 items-center gap-1 rounded-[3px] border border-[#313744] bg-[#20242c] px-2 font-mono text-[10px] font-medium text-[#e6eaf0] hover:border-[#4b5364] cursor-pointer"
            >
              <span>{exportRes === "4k" ? "4K UHD" : exportRes === "1440p" ? "2K QHD" : exportRes.toUpperCase()}</span>
              <ChevronDown className="h-3 w-3 text-[#98a0ae]" />
            </button>
            {qualityMenuOpen && (
              <div className="absolute right-0 top-8 z-50 w-56 space-y-2.5 rounded-[5px] border border-[#2f3542] bg-[#14171d] p-3 shadow-2xl">
                <div className="text-[11px] font-semibold text-white">Output Quality</div>
                <div className="space-y-1">
                  <div className="text-[10px] text-[#8a92a1]">Resolution</div>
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
                            ? "border-[#ed1c2b] bg-[#29171b] text-white"
                            : "border-[#2a2f39] bg-[#1a1d24] text-[#b8c1d1] hover:text-white"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] text-[#8a92a1]">Frame rate</div>
                  <div className="grid grid-cols-3 gap-1">
                    {([24, 30, 60] as const).map(f => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setExportFps(f);
                          setDirty(true);
                        }}
                        className={`rounded-[3px] border py-1 font-mono text-[10px] cursor-pointer ${
                          exportFps === f
                            ? "border-[#ed1c2b] bg-[#29171b] text-white"
                            : "border-[#2a2f39] bg-[#1a1d24] text-[#b8c1d1] hover:text-white"
                        }`}
                      >
                        {f}fps
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between border-t border-[#252a34] pt-2 text-[11px] text-[#cfd6e3] cursor-pointer">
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
                    className="accent-[#ed1c2b]"
                  />
                </label>
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={clips.length === 0}
            onClick={() => {
              setQualityMenuOpen(false);
              setInspectorTab("deliver");
            }}
            className="inline-flex h-6 items-center gap-1 rounded-[3px] bg-[#c91522] px-2.5 text-[11px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-35 cursor-pointer"
          >
            Export
          </button>
        </div>
      </header>

      {/* Upper 3-Column Docking Workspace */}
      <div
        data-monitor-expanded={monitorExpanded ? "true" : undefined}
        data-panels-custom={!leftPanelOpen || !rightPanelOpen ? "true" : undefined}
        className={`grid min-h-0 flex-1 grid-cols-1 gap-[3px] bg-[#111111] p-[3px] ${
          monitorExpanded || (!leftPanelOpen && !rightPanelOpen)
            ? ""
            : leftPanelOpen && !rightPanelOpen
              ? "lg:grid-cols-[216px_minmax(0,1fr)]"
              : !leftPanelOpen && rightPanelOpen
                ? "lg:grid-cols-[minmax(0,1fr)_272px]"
                : "lg:grid-cols-[216px_minmax(0,1fr)_272px]"
        }`}
      >
        {/* Left: Project Bin + Effects, Transitions & Canvas Drawer */}
        <aside className={`flex min-h-0 flex-col border border-[#2b2b2b] bg-[#1d1d1d] ${monitorExpanded || !leftPanelOpen ? "hidden" : ""}`}>
          <div className="flex h-7 shrink-0 items-center justify-between border-b border-[#2a2a2a] bg-[#212121] px-2">
            <div className="flex items-center gap-2 overflow-x-auto text-[11px]">
              {(
                [
                  { id: "media", label: "Media" },
                  { id: "templates", label: "Templates" },
                  { id: "text", label: "Text" },
                  { id: "stickers", label: "Overlays" },
                  { id: "effects", label: "Effects" },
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
                      ? "border-b-2 border-[#ed1c2b] text-[#f2f4f8]"
                      : "text-[#8a92a1] hover:text-[#d5dce8]"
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
              className="inline-flex h-5 shrink-0 items-center gap-1 rounded-[2px] px-1.5 text-[10.5px] text-[#9c9c9c] hover:bg-[#2d2d2d] hover:text-white cursor-pointer"
            >
              <UploadCloud className="h-3 w-3" />
              {uploadingInline ? "…" : "Add"}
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

          {binSection === "media" && (
            <>
              {/* Media Type Sub-tabs + Search */}
              <div className="flex items-center justify-between border-b border-[#262626] bg-[#1a1a1a] px-2 py-1 text-[10.5px]">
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
                          ? "bg-[#2b2b2b] text-[#3b9bff]"
                          : "text-[#7c7c7c] hover:text-[#d0d0d0]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[9.5px] text-[#6d6d6d]">
                  {filteredAssets.length} items
                </span>
              </div>

              <div className="border-b border-[#262626] bg-[#1a1a1a] px-2 py-1.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#6e6e6e]" />
                  <input
                    type="text"
                    value={mediaSearch}
                    onChange={e => setMediaSearch(e.target.value)}
                    placeholder="Search bin…"
                    aria-label="Search media bin"
                    className="h-6 w-full rounded-[2px] border border-[#2f2f2f] bg-[#131313] pl-6 pr-2 text-[11px] text-[#e0e0e0] placeholder:text-[#606060] focus:border-[#2d8cff] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-[#181818] p-2">
                {mediaTab === "audio" && (
                  <div className="mb-3 space-y-1.5 border-b border-[#262626] pb-2.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
                      <span>Built-in Sound FX</span>
                      <span className="font-mono text-[9px] text-[#2ec28b]">48kHz WAV</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {BUILTIN_SFX_PRESETS.map(sfx => (
                        <button
                          key={sfx.id}
                          type="button"
                          onClick={() => addBuiltInSfx(sfx.id)}
                          className="flex items-center justify-between rounded-[2px] border border-[#2a2a2a] bg-[#202020] px-1.5 py-1 text-left text-[10px] text-[#d6d6d6] hover:border-[#2ec28b] hover:text-white cursor-pointer"
                        >
                          <span className="truncate">{sfx.name}</span>
                          <Plus className="h-3 w-3 shrink-0 text-[#2ec28b]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredAssets.length > 0 ? (
                  mediaViewMode === "grid" ? (
                    <div className="grid grid-cols-2 gap-2">
                      {filteredAssets.map(asset => (
                        <div
                          key={asset.id}
                          onDoubleClick={() => {
                            if (!asset.url) return;
                            if (asset.type === "video") void addVideoClip(asset);
                            else if (asset.type === "audio") addMusicClip(asset);
                            else attachLogoOverlay(asset);
                          }}
                          className="group relative flex flex-col overflow-hidden rounded-[2px] border border-[#2c2c2c] bg-[#222222] transition-colors hover:border-[#2d8cff]"
                        >
                          <div
                            className={`relative aspect-video w-full overflow-hidden ${
                              asset.type === "image" ? "checkerboard" : "bg-[#0d0d0d]"
                            }`}
                          >
                            {asset.type === "video" && asset.url ? (
                              <video
                                src={`${asset.url}#t=0.4`}
                                muted
                                playsInline
                                preload="metadata"
                                className="h-full w-full object-cover"
                              />
                            ) : asset.type === "image" && asset.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={asset.url} alt="" className="h-full w-full object-contain p-1.5" />
                            ) : asset.type === "audio" ? (
                              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#14231d]">
                                <AudioLines className="h-5 w-5 text-[#2ec28b]" />
                              </div>
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <Film className="h-5 w-5 text-[#5a5a5a]" />
                              </div>
                            )}
                            <div className="absolute right-1 top-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                              {asset.type === "video" && (
                                <button
                                  type="button"
                                  disabled={!asset.url}
                                  onClick={() => void addPipOverlayClip(asset)}
                                  title="Add as Picture-in-Picture overlay on V2"
                                  className="flex h-5 items-center justify-center rounded-[2px] bg-[#161a22]/90 px-1 font-mono text-[8.5px] font-bold text-[#38bdf8] ring-1 ring-[#38bdf8]/60 hover:bg-[#1f2937] disabled:opacity-30 cursor-pointer"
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
                                className="flex h-5 w-5 items-center justify-center rounded-[2px] bg-[#2d8cff] text-white disabled:opacity-30 cursor-pointer"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-1 bg-[#252525] px-1.5 py-1">
                            <span className="truncate text-[10px] text-[#d6d6d6]" title={asset.name}>
                              {asset.name}
                            </span>
                            <span className="shrink-0 font-mono text-[9px] text-[#888888]">
                              {formatBytes(asset.sizeBytes)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {filteredAssets.map(asset => (
                        <div
                          key={asset.id}
                          className="flex items-center gap-2 rounded-[2px] border border-[#292929] bg-[#202020] p-1 hover:border-[#2d8cff]"
                        >
                          <div
                            className={`flex h-7 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[1px] ${
                              asset.type === "image" ? "checkerboard" : "bg-[#0d0d0d]"
                            }`}
                          >
                            {asset.type === "video" && asset.url ? (
                              <video
                                src={`${asset.url}#t=0.4`}
                                muted
                                playsInline
                                preload="metadata"
                                className="h-full w-full object-cover"
                              />
                            ) : asset.type === "image" && asset.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={asset.url} alt="" className="h-full w-full object-contain p-0.5" />
                            ) : asset.type === "audio" ? (
                              <AudioLines className="h-3.5 w-3.5 text-[#2ec28b]" />
                            ) : (
                              <Film className="h-3.5 w-3.5 text-[#666666]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] text-[#dedede]" title={asset.name}>
                              {asset.name}
                            </div>
                            <div className="font-mono text-[9px] text-[#7a7a7a]">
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
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[#a0a0a0] hover:bg-[#2d8cff] hover:text-white cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="rounded-[2px] border border-dashed border-[#303030] bg-[#151515] p-4 text-center text-[11px] text-[#7a7a7a]">
                    {mediaSearch.trim() ? (
                      <>No {mediaTab} matches &ldquo;{mediaSearch}&rdquo;.</>
                    ) : (
                      <>
                        No {mediaTab} files yet. Click <strong>Add</strong> or visit{" "}
                        <Link href="/media" className="text-[#3b9bff] underline">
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
            <div className="flex flex-1 flex-col overflow-hidden bg-[#181818] p-2">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
                <span>Video &amp; Motion Templates</span>
                <span className="font-mono text-[9.5px] text-[#ed1c2b]">{LIVE_GRAPHIC_CATALOG.length}</span>
              </div>
              <input
                value={templateBinSearch}
                onChange={e => setTemplateBinSearch(e.target.value)}
                placeholder="Search 100 templates…"
                className="mb-1.5 h-6 w-full rounded-[2px] border border-[#2f2f2f] bg-[#121212] px-2 text-[10.5px] text-white"
              />
              <div className="mb-2 flex flex-wrap gap-1">
                {(["All", "Video", "Social", "Podcast", "Church", "Sports", "News", "Corporate", "Events"] as const).map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTemplateBinCat(c)}
                    className={`rounded-[2px] px-1.5 py-0.5 text-[9px] font-medium cursor-pointer ${
                      templateBinCat === c ? "bg-[#c91522] text-white" : "bg-[#242424] text-[#9b9b9b] hover:text-white"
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
                    className="group w-full overflow-hidden rounded-[3px] border border-[#2b2b2b] bg-[#1e1e1e] text-left hover:border-[#ed1c2b] cursor-pointer"
                  >
                    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[#0a0c10]">
                      <LiveGraphicCanvas template={tpl} scale={0.18} backdrop="stage" />
                      <span className="absolute right-1 top-1 rounded bg-black/75 px-1 py-0.5 font-mono text-[8px] text-[#d5dce8]">
                        {tpl.aspectRatio ?? "16:9"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                      <div className="min-w-0">
                        <div className="truncate text-[10.5px] font-medium text-[#efefef]">{tpl.name}</div>
                        <div className="truncate text-[9px] text-[#808080]">{tpl.category}</div>
                      </div>
                      <Plus className="h-3.5 w-3.5 shrink-0 text-[#ed1c2b]" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* DRIX STUDIO TEXT & TITLE PRESETS */}
          {binSection === "text" && (
            <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#181818] p-2.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
                <span>DRIX Title Presets</span>
                <span className="text-[#3b9bff]">14 Styles</span>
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
                    preset: { text: "BREAKDOWN →", style: "callout" as const, y: 24, fontSize: 18, fontFamily: "'Space Grotesk', sans-serif", textEffect: "none" as const, uppercase: true, color: "#FFFFFF", bgColor: "#2D8CFF", bgOpacity: 95, strokeColor: "#000000", strokeWidth: 0, animation: "slide-up" as const }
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
                    className="flex items-center justify-between gap-2 rounded-[2px] border border-[#2a2a2a] bg-[#212121] px-2.5 py-2 text-left hover:border-[#2d8cff] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-medium text-[#efefef]">{item.label}</div>
                      <div className="text-[10px] text-[#7a7a7a]">{item.sub}</div>
                    </div>
                    <Plus className="h-3.5 w-3.5 shrink-0 text-[#3b9bff]" />
                  </button>
                ))}
              </div>
              <div className="border-t border-[#262626] pt-2 text-[10px] text-[#757575]">
                Tip: Open <strong>Graphics</strong> inspector on the right to choose from all 112 DRIX Studio fonts and 12 text effects.
              </div>
            </div>
          )}

          {/* CAPCUT STICKERS (36) + SYNTHESIZED SFX (12) */}
          {binSection === "stickers" && (
            <CapCutStickersSfxBin
              onAddSticker={handleAddCapCutSticker}
              onPreviewSfx={handlePreviewCapCutSfx}
              onAddSfxToTimeline={handleAddCapCutSfxToTimeline}
            />
          )}

          {/* CAPCUT VIDEO EFFECTS (24) + FILTERS (20) + RETOUCH */}
          {binSection === "effects" && (
            <CapCutEffectsFiltersBin
              hasSelected={Boolean(selected)}
              effects={selected?.effects}
              color={selected?.color}
              onUpdateEffects={nextFx => {
                updateSelectedClip({ effects: nextFx });
                setStatus(`Updated visual effect: ${nextFx.preset}`);
              }}
              onApplyFilter={presetName => {
                const preset = COLOR_PRESETS[presetName];
                if (!preset) return;
                updateSelectedClip({ color: { ...preset, preset: presetName } });
                setStatus(`Applied filter "${presetName}"`);
              }}
            />
          )}

          {/* CAPCUT TRANSITIONS (31 CATEGORIZED + DURATION + APPLY ALL) */}
          {binSection === "transitions" && (
            <CapCutTransitionsBin
              selectedName={selected?.name}
              transitionIn={selected?.transitionIn}
              transitionDuration={selected?.transitionDuration ?? 0.6}
              hasClips={clips.length > 0}
              onSelectTransition={kind => {
                updateSelectedClip({ transitionIn: kind });
                setStatus(`Applied transition "${kind}" to ${selected?.name}`);
              }}
              onChangeDuration={sec => {
                updateSelectedClip({ transitionDuration: sec });
              }}
              onApplyToAll={handleApplyTransitionToAll}
            />
          )}

          {/* CANVA ELEMENTS + CAPCUT CANVAS BACKDROP */}
          {binSection === "canvas" && (
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#181818] p-2.5">
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#9aa2b1]">
                  Background Canvas
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-[3px] border border-[#2a2f39] bg-[#111318] p-0.5 text-[10px]">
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
                        backdropSubTab === t.id ? "bg-[#c91522] text-white" : "text-[#949cab] hover:text-white"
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
                              ? "border-[#ed1c2b] ring-1 ring-[#ed1c2b]"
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
                            ? "border-[#ed1c2b] bg-[#29171b] text-white"
                            : "border-[#2a2f39] bg-[#1c1f26] text-[#b4bcc9]"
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
                            ? "border-[#ed1c2b] bg-[#29171b] text-white"
                            : "border-[#2a2f39] bg-[#1c1f26] text-[#b4bcc9]"
                        }`}
                      >
                        Studio Gradient
                      </button>
                    </div>
                    <div className="flex items-center gap-3 pt-0.5">
                      <label className="flex items-center gap-1.5 text-[10px] text-[#9ea6b4]">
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
                        <label className="flex items-center gap-1.5 text-[10px] text-[#9ea6b4]">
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
                      className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[3px] border border-[#343b48] bg-[#1d2129] text-[11px] font-medium text-white hover:border-[#555e70] cursor-pointer"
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
                              ? "border-[#ed1c2b]"
                              : "border-[#2c313c]"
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
                              ? "border-[#ed1c2b] bg-[#29171b] text-white"
                              : "border-[#2a2f39] bg-[#1c1f26] text-[#b4bcc9] hover:text-white"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-[#949cab]">Blur Intensity</span>
                        <span className="font-mono text-[#e8ecf2]">{canvasBackdrop.blurAmount}px</span>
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
                    <div className="text-[10px] text-[#8a92a1]">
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
                          className="flex w-full items-center gap-2 rounded-[3px] border border-[#2a2f39] bg-[#1c1f26] p-1.5 text-left hover:border-[#ed1c2b] cursor-pointer"
                        >
                          <span
                            className="h-7 w-10 shrink-0 rounded-[2px] border border-white/15"
                            style={{ background: `linear-gradient(135deg, ${bg.start}, ${bg.end})` }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-medium text-white">{bg.name}</div>
                            <div className="text-[10px] text-[#828a99]">{bg.sub}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 12 Canva & Adobe Surface Textures */}
              <div className="space-y-1.5 border-t border-[#262626] pt-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
                  Surface &amp; Film Textures (12)
                </div>
                <select
                  value={canvasBackdrop.texture ?? "none"}
                  onChange={e => {
                    setCanvasBackdrop(prev => ({ ...prev, texture: e.target.value as SurfaceTextureKind }));
                    setDirty(true);
                    setStatus(`Surface texture: ${e.target.value}`);
                  }}
                  className="h-7 w-full rounded-[2px] border border-[#323232] bg-[#121212] px-2 text-[10.5px] text-white"
                >
                  {SURFACE_TEXTURES.map(tex => (
                    <option key={tex.id} value={tex.id}>
                      {tex.label}
                    </option>
                  ))}
                </select>
                {canvasBackdrop.texture && canvasBackdrop.texture !== "none" && (
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10px] text-[#8e8e8e]">
                      <span>Texture Opacity</span>
                      <span className="font-mono text-[#d6d6d6]">{canvasBackdrop.textureOpacity ?? 28}%</span>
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

              <div className="space-y-1.5 border-t border-[#262626] pt-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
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
                        accent: "#2D8CFF",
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
                      className="flex items-center justify-between rounded-[2px] border border-[#2a2a2a] bg-[#212121] px-2.5 py-2 text-left text-[11px] text-[#e0e0e0] hover:border-[#2d8cff] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Square className="h-3 w-3 text-[#3b9bff]" />
                        {el.title}
                      </span>
                      <Plus className="h-3.5 w-3.5 text-[#3b9bff]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Bottom Bin Footer Bar (View Toggles) */}
          <div className="flex h-6 shrink-0 items-center justify-between border-t border-[#282828] bg-[#1e1e1e] px-2 text-[#808080]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMediaViewMode("list")}
                title="List View"
                className={`rounded-[2px] p-0.5 cursor-pointer ${
                  mediaViewMode === "list" ? "text-[#3b9bff]" : "hover:text-white"
                }`}
              >
                <List className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setMediaViewMode("grid")}
                title="Icon / Grid View"
                className={`rounded-[2px] p-0.5 cursor-pointer ${
                  mediaViewMode === "grid" ? "text-[#3b9bff]" : "hover:text-white"
                }`}
              >
                <Grid2x2 className="h-3 w-3" />
              </button>
            </div>
            <span className="text-[10px] text-[#7a8290]">Double-click to insert</span>
          </div>
        </aside>

        {/* Center: Program Monitor + Tick Scrubber + Clean Transport */}
        <section className="flex min-h-0 flex-col border border-[#2b2b2b] bg-[#1d1d1d]">
          <div className="flex h-7 shrink-0 items-center justify-between gap-2 border-b border-[#2a2a2a] bg-[#212121] px-2 text-[11px]">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setLeftPanelOpen(v => !v)}
                title={leftPanelOpen ? "Hide Media Bin ([)" : "Show Media Bin ([)"}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[#8d96a6] hover:bg-[#2c313b] hover:text-white cursor-pointer"
              >
                {leftPanelOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5 text-[#ed1c2b]" />}
              </button>
              <span className="flex h-7 shrink-0 items-center border-b-2 border-[#ed1c2b] font-medium text-[#efefef]">
                Program: {projectName}
              </span>
              {selected && (
                <span className="hidden truncate text-[10px] text-[#8a92a1] xl:inline">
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
                    setDirty(true);
                  }}
                  className={`px-1 py-0.5 font-mono text-[10px] cursor-pointer ${
                    aspectRatio === ratio
                      ? "font-semibold text-[#ed1c2b]"
                      : "text-[#838b9a] hover:text-[#e2e7f0]"
                  }`}
                >
                  {ratio}
                </button>
              ))}
              <div className="h-3 w-px bg-[#333844]" />
              <select
                value={monitorZoom}
                onChange={e => setMonitorZoom(e.target.value as "fit" | "50" | "75" | "100" | "125" | "150")}
                aria-label="Monitor zoom"
                className="compact-ctrl h-5 border-0 bg-transparent px-1 font-mono text-[10px] text-[#b4bccb] hover:text-white focus:outline-none cursor-pointer"
              >
                <option value="fit" className="bg-[#181b22]">Fit</option>
                <option value="50" className="bg-[#181b22]">50%</option>
                <option value="75" className="bg-[#181b22]">75%</option>
                <option value="100" className="bg-[#181b22]">100%</option>
                <option value="125" className="bg-[#181b22]">125%</option>
                <option value="150" className="bg-[#181b22]">150%</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setGridOverlayMode(m =>
                    m === "off" ? "thirds" : m === "thirds" ? "social-safe" : m === "social-safe" ? "crosshair" : "off"
                  )
                }
                title={`Grid Overlay: ${gridOverlayMode} (Click to cycle Off / 3×3 Thirds / 9:16 Safe / Crosshair)`}
                className={`inline-flex items-center gap-0.5 rounded-[2px] px-1 py-0.5 font-mono text-[9.5px] cursor-pointer ${
                  gridOverlayMode !== "off" ? "bg-[#29171b] text-[#ed1c2b]" : "text-[#838b9a] hover:text-white"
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
                className={`px-1 py-0.5 font-mono text-[10px] cursor-pointer ${
                  compareGrade ? "font-semibold text-[#ed1c2b]" : "text-[#838b9a] hover:text-white"
                }`}
                title="Draggable Split-Screen Raw vs Graded Comparison"
              >
                A/B
              </button>
              <button
                type="button"
                onClick={() => setSafeGuides(v => !v)}
                className={`px-1 py-0.5 font-mono text-[10px] cursor-pointer ${
                  safeGuides ? "font-semibold text-[#ed1c2b]" : "text-[#838b9a] hover:text-white"
                }`}
                title="Broadcast Safe Action & Title Margins"
              >
                Guides
              </button>
              <button
                type="button"
                onClick={() => setMonitorExpanded(v => !v)}
                title={monitorExpanded ? "Restore Side Panels & Timeline (F)" : "Maximize Video Monitor (F)"}
                className={`px-1 py-0.5 font-mono text-[10px] cursor-pointer ${
                  monitorExpanded ? "font-semibold text-[#ed1c2b]" : "text-[#838b9a] hover:text-white"
                }`}
              >
                {monitorExpanded ? "Dock" : "Expand"}
              </button>
              <button
                type="button"
                onClick={() => setRightPanelOpen(v => !v)}
                title={rightPanelOpen ? "Hide Inspector (])" : "Show Inspector (])"}
                className="flex h-5 w-5 items-center justify-center rounded-[2px] text-[#8d96a6] hover:bg-[#2c313b] hover:text-white cursor-pointer"
              >
                {rightPanelOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5 text-[#ed1c2b]" />}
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
                  isMonitorFullscreen ? "text-[#ed1c2b]" : "text-[#838b9a] hover:text-white"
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
            className="program-monitor-box relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#0a0a0a] p-1"
          >
            <div
              data-aspect={aspectRatio}
              style={{
                transform:
                  monitorZoom === "fit"
                    ? undefined
                    : `scale(${Number(monitorZoom) / 100})`,
                background:
                  canvasBackdrop.mode === "color"
                    ? canvasBackdrop.color
                    : canvasBackdrop.mode === "gradient"
                      ? `linear-gradient(135deg, ${canvasBackdrop.color}, ${canvasBackdrop.gradientEnd})`
                      : "#000000"
              }}
              className={`program-monitor-frame relative flex items-center justify-center overflow-hidden transition-transform duration-150 ${ASPECT_CLASS[aspectRatio]}`}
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

              {/* Live Synced Blur Fill Backdrop Video */}
              {selected?.url && canvasBackdrop.mode === "blur" && (
                <video
                  ref={blurBackdropVideoRef}
                  src={selected.url}
                  muted
                  playsInline
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-75"
                  style={{ filter: `blur(${canvasBackdrop.blurAmount}px) brightness(0.7)` }}
                />
              )}

              {selected ? (
                (() => {
                  const clipLen = Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1));
                  const elapsedInClip = Math.max(0, (clipTime - selected.trimStart) / (selected.speed || 1));
                  const transDur = Math.max(0.15, selected.transitionDuration || 0.6);
                  const transP = Math.max(0, Math.min(1, elapsedInClip / transDur));
                  const tr = evaluateTransitionState(selected.transitionIn, transP);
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
                  const transformCss = `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${(sc / 100).toFixed(3)}) rotate(${rot.toFixed(2)}deg) scaleX(${selected.transform.flipH ? -1 : 1}) scaleY(${selected.transform.flipV ? -1 : 1})`;
                  const flashAlpha = Math.max(tr.flashAlpha, mot.flashAlpha);
                  const flashColor = tr.flashAlpha >= mot.flashAlpha ? tr.flashColor || "#ffffff" : "#ffffff";
                  return (
                    <>
                      {selected.matteColor && (
                        <div
                          className="absolute inset-0"
                          style={{
                            zIndex: selected.trackId === "V1" ? 1 : selected.trackId === "V2" ? 2 : 3,
                            backgroundColor: selected.matteColor,
                            opacity: isVis ? effOpacity : 0,
                            transform: transformCss,
                            clipPath: activeClipPath
                          }}
                        />
                      )}
                      <video
                        ref={videoRef}
                        crossOrigin="anonymous"
                        playsInline
                        preload="metadata"
                        className="absolute inset-0 h-full w-full object-contain"
                        style={{
                          zIndex: selected.trackId === "V1" ? 1 : selected.trackId === "V2" ? 2 : 3,
                          filter: fullFilter,
                          opacity: selected.matteColor || selected.chromaKey.enabled ? 0 : isVis ? effOpacity : 0,
                          transform: transformCss,
                          clipPath: activeClipPath,
                          mixBlendMode: (selected.transform.blendMode ?? "normal") as React.CSSProperties["mixBlendMode"]
                        }}
                      />
                      {/* Split-Screen A/B Raw Video Layer on Left of Divider */}
                      {compareGrade && !selected.matteColor && selected.url && (
                        <video
                          ref={abRawVideoRef}
                          src={selected.url}
                          muted
                          playsInline
                          preload="metadata"
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                          style={{
                            zIndex: 4,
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
                <div className="flex flex-col items-center gap-2 text-center text-[#666666]">
                  <Video className="h-7 w-7 text-[#333333]" />
                  <div className="text-[13px] font-medium text-[#8a8a8a]">
                    {clips.length === 0 ? "No clips on timeline" : "No active video at playhead"}
                  </div>
                  <div className="text-[11.5px]">
                    Add a video source from the Media Pool to start editing.
                  </div>
                </div>
              )}

              {activeLayerClips.map(clip => (
                <video
                  key={clip.id}
                  ref={element => { layerVideoRefs.current[clip.id] = element; }}
                  src={clip.url}
                  crossOrigin="anonymous"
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
              ))}

              {/* Live CapCut Vignette Effect Preview */}
              {selected && selected.effects.vignette > 0 && !compareGrade && (
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: `radial-gradient(circle, transparent 42%, rgba(0,0,0,${Math.min(0.86, (selected.effects.vignette / 100) * 0.84).toFixed(2)}) 100%)`
                  }}
                />
              )}
              {selected && selected.effects.glow > 0 && !compareGrade && (
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: "radial-gradient(ellipse at center, rgba(255,235,220,.24), transparent 72%)",
                    opacity: selected.effects.glow / 100,
                    mixBlendMode: "screen"
                  }}
                />
              )}
              {selected && selected.effects.grain > 0 && !compareGrade && (
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    backgroundImage: "repeating-radial-gradient(circle at 17% 29%, rgba(255,255,255,.18) 0 .55px, transparent .8px 2.8px)",
                    opacity: selected.effects.grain / 100 * 0.38,
                    mixBlendMode: "soft-light"
                  }}
                />
              )}
              {selected && selected.effects.chromatic > 0 && !compareGrade && (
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
                      backdropFilter: `blur(${box.strength}px)`,
                      WebkitBackdropFilter: `blur(${box.strength}px)`,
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
                  <span className="absolute right-2.5 top-2.5 rounded bg-[#ed1c2b]/85 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-white">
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
                  <div className="absolute inset-y-0 left-1/2 w-px bg-[#ed1c2b]/55" />
                  <div className="absolute inset-x-0 top-1/2 h-px bg-[#ed1c2b]/55" />
                  <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ed1c2b]/70" />
                </div>
              )}
              {gridOverlayMode === "social-safe" && (
                <div className="pointer-events-none absolute inset-0 z-25">
                  <div className="absolute inset-x-0 top-0 h-[12%] border-b border-dashed border-amber-400/70 bg-amber-500/10" />
                  <div className="absolute inset-x-0 bottom-0 h-[22%] border-t border-dashed border-amber-400/70 bg-amber-500/10" />
                  <div className="absolute bottom-[22%] right-0 top-[25%] w-[16%] border-l border-dashed border-amber-400/70 bg-amber-500/10" />
                  <span className="absolute left-2 top-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[8.5px] uppercase text-amber-300">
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
                    <div className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-[#14171d]/90 font-mono text-[9px] font-bold text-white shadow">
                      A|B
                    </div>
                  </div>
                  <span className="pointer-events-none absolute left-2.5 top-2.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-white">
                    RAW ORIGINAL
                  </span>
                  <span className="pointer-events-none absolute right-2.5 top-2.5 rounded bg-[#c91522]/90 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-white">
                    GRADED · {selected.color.preset}
                  </span>
                </div>
              )}

              {/* Live Canva / Adobe Procedural Surface Texture Overlay */}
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
                  className="absolute inset-0 z-25 cursor-move border border-[#ed1c2b]/80"
                >
                  <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-[3px] bg-black/75 px-2 py-0.5 text-[10px] font-medium text-[#e6eaf0]">
                    Drag to position · Scroll or pull corner to resize (<span className="font-mono">{selected.transform.scale}%</span>)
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
                    className="absolute bottom-2 right-2 h-4 w-4 cursor-nwse-resize rounded-[2px] border-2 border-white bg-[#ed1c2b] shadow"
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
                  setOverlays([{ ...activeOverlay, ...patch }]);
                  setDirty(true);
                }}
                onDeleteOverlay={() => {
                  setOverlays([]);
                  setSelectedCanvasItem(null);
                  setDirty(true);
                }}
              />

              {activeCaption &&
                (() => {
                  const styleDef =
                    CAPCUT_CAPTION_STYLES.find(s => s.id === captionStyle.preset) ?? CAPCUT_CAPTION_STYLES[0];
                  const words = activeCaption.text.trim().split(/\s+/).filter(Boolean);
                  const activeWordIdx = getActiveCaptionWordIndex(activeCaption, sequenceTime);
                  const highlightColor = captionStyle.highlightColor || styleDef.highlightColor;
                  const useKaraoke = captionStyle.karaokeWordHighlight ?? styleDef.karaoke;
                  return (
                    <div
                      className={`pointer-events-none absolute inset-x-5 z-25 flex justify-center text-center ${
                        captionStyle.position === "top"
                          ? "top-5"
                          : captionStyle.position === "center"
                            ? "top-1/2 -translate-y-1/2"
                            : "bottom-5"
                      }`}
                    >
                      <span
                        className={`inline-flex flex-wrap items-center justify-center gap-x-1.5 rounded-md px-3 py-1 font-extrabold leading-tight ${
                          captionStyle.uppercase || styleDef.uppercase ? "uppercase tracking-wide" : ""
                        }`}
                        style={{
                          fontSize: `${captionStyle.fontSize}px`,
                          fontFamily: styleDef.fontFamily,
                          color: styleDef.textColor,
                          backgroundColor:
                            styleDef.bgColor !== "transparent"
                              ? styleDef.bgColor
                              : captionStyle.background && styleDef.id === "classic-box"
                                ? "rgba(0,0,0,0.8)"
                                : "transparent",
                          textShadow:
                            styleDef.strokeColor !== "transparent"
                              ? `-2px -2px 0 ${styleDef.strokeColor}, 2px -2px 0 ${styleDef.strokeColor}, -2px 2px 0 ${styleDef.strokeColor}, 2px 2px 0 ${styleDef.strokeColor}, 0 4px 12px rgba(0,0,0,0.9)`
                              : "0 2px 8px rgba(0,0,0,0.9)"
                        }}
                      >
                        {activeCaption.speaker && (
                          <span className="mr-1 text-[0.78em] opacity-75">{activeCaption.speaker}:</span>
                        )}
                        {useKaraoke && words.length > 0 ? (
                          words.map((word, wi) => {
                            const isActive = wi === activeWordIdx;
                            return (
                              <span
                                key={`${word}-${wi}`}
                                style={
                                  isActive
                                    ? styleDef.id === "highlight-pill"
                                      ? { backgroundColor: highlightColor, color: "#ffffff", borderRadius: "5px", padding: "0 6px" }
                                      : {
                                          color: highlightColor,
                                          transform: "scale(1.12)",
                                          display: "inline-block",
                                          filter: styleDef.id === "karaoke-neon" ? `drop-shadow(0 0 8px ${highlightColor})` : undefined
                                        }
                                    : undefined
                                }
                              >
                                {word}
                              </span>
                            );
                          })
                        ) : (
                          activeCaption.text
                        )}
                      </span>
                    </div>
                  );
                })()}

              {safeGuides && (
                <>
                  <div className="safe-action-guide" />
                  <div className="safe-title-guide" />
                </>
              )}
            </div>
            {isMonitorFullscreen && (
              <div className="absolute bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-black/75 px-4 py-2 text-[12px] text-white backdrop-blur-md">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="rounded px-2 py-0.5 font-medium hover:bg-white/15 cursor-pointer"
                >
                  {playing ? "Pause" : "Play"}
                </button>
                <span className="font-mono text-[11px] text-[#9ec5ff]">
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
          </div>

          {/* Compact Program Monitor Controls: Slim Scrubber + Unified Transport + Studio Dock */}
          <div className="shrink-0 border-t border-[#282828] bg-[#1a1d24] px-2 py-1">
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
              className="nle-ruler-ticks relative mb-1 flex h-3 w-full cursor-ew-resize items-center border-b border-[#2c313b] bg-[#12151b] touch-none select-none"
            >
              {sequenceDuration > 0 && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 -ml-[5px] flex flex-col items-center"
                  style={{ left: `${playheadPercent}%` }}
                >
                  <div
                    className="h-3 w-[10px] bg-[#ed1c2b]"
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
                <span className="font-mono text-[10px] text-[#7c8493]">
                  / {formatTimecode(sequenceDuration, fps)}
                </span>
                <select
                  value={playbackRate}
                  onChange={e => setPlaybackRate(Number(e.target.value))}
                  aria-label="Playback speed"
                  className="compact-ctrl h-5 border-0 bg-transparent px-1 font-mono text-[10px] text-[#aeb6c4] hover:text-white focus:outline-none cursor-pointer"
                >
                  <option value={0.5} className="bg-[#181b22]">0.5×</option>
                  <option value={1} className="bg-[#181b22]">1.0×</option>
                  <option value={1.5} className="bg-[#181b22]">1.5×</option>
                  <option value={2} className="bg-[#181b22]">2.0×</option>
                </select>
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={addMarkerAtPlayhead}
                  disabled={!clips.length}
                  title="Add Marker (M)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#b4bccb] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={markInAtPlayhead}
                  disabled={!selected}
                  title="Mark In (I)"
                  className="flex h-6 w-5 items-center justify-center rounded-[2px] font-mono text-[12px] font-semibold text-[#b4bccb] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  &#123;
                </button>
                <button
                  type="button"
                  onClick={markOutAtPlayhead}
                  disabled={!selected}
                  title="Mark Out (O)"
                  className="flex h-6 w-5 items-center justify-center rounded-[2px] font-mono text-[12px] font-semibold text-[#b4bccb] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  &#125;
                </button>
                <div className="mx-1 h-3.5 w-px bg-[#2e3440]" />
                <button
                  type="button"
                  onClick={() => seekToSequenceTime(0)}
                  disabled={!clips.length}
                  title="Go to Start"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#c8cfd9] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepFrame(-1)}
                  disabled={!selected}
                  title="Step Back 1 Frame (Left Arrow)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#c8cfd9] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  disabled={!selected}
                  aria-label={playing ? "Pause" : "Play"}
                  title="Play / Pause (Space)"
                  className="flex h-6 w-8 items-center justify-center rounded-[3px] bg-[#c91522] text-white hover:bg-[#ed1c2b] disabled:opacity-30 cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => stepFrame(1)}
                  disabled={!selected}
                  title="Step Forward 1 Frame (Right Arrow)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#c8cfd9] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => seekToSequenceTime(sequenceDuration)}
                  disabled={!clips.length}
                  title="Go to End"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#c8cfd9] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLoopEnabled(v => !v)}
                  title="Loop Sequence Playback"
                  className={`flex h-6 w-6 items-center justify-center rounded-[2px] cursor-pointer ${
                    loopEnabled ? "bg-[#2a171b] text-[#ed1c2b]" : "text-[#9ca5b4] hover:bg-[#2a2f3a] hover:text-white"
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
                      ? "bg-[#2a171b] text-[#ed1c2b]"
                      : "text-[#b4bccb] hover:bg-[#2a2f3a] hover:text-white"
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
                      ? "bg-[#2a171b] text-[#ed1c2b]"
                      : "text-[#b4bccb] hover:bg-[#2a2f3a] hover:text-white"
                  }`}
                >
                  <Move className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={exportCurrentFrame}
                  disabled={!selected}
                  title="Export Frame (PNG Snapshot)"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#b4bccb] hover:bg-[#2a2f3a] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMasterMuted(m => !m)}
                  aria-label={masterMuted ? "Unmute" : "Mute"}
                  title="Toggle Master Audio Mute"
                  className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#b4bccb] hover:bg-[#2a2f3a] hover:text-white cursor-pointer"
                >
                  {masterMuted ? <VolumeX className="h-3.5 w-3.5 text-[#ef4444]" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Compact Quick Studio Feature Tool Strip */}
            <div className="mt-1 flex items-center gap-1 overflow-x-auto border-t border-[#252a34] pt-1">
              {(
                [
                  {
                    id: "transform",
                    label: "Transform",
                    icon: Crop,
                    active: directResizeMode,
                    onClick: () => {
                      setDirectResizeMode(v => !v);
                      setInspectorTab("video");
                    }
                  },
                  {
                    id: "reframe",
                    label: "Auto Reframe",
                    icon: Maximize2,
                    active: false,
                    onClick: () => handleAutoReframe(aspectRatio === "9:16" ? "16:9" : "9:16")
                  },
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
                    id: "captions",
                    label: "Auto Captions",
                    icon: Captions,
                    active: autoCaptionsOpen,
                    onClick: () => {
                      setCaptionModalFeedback("");
                      setAutoCaptionsOpen(true);
                    }
                  },
                  {
                    id: "voiceover",
                    label: "Voiceover",
                    icon: Mic,
                    active: voiceoverOpen,
                    onClick: () => setVoiceoverOpen(true)
                  },
                  {
                    id: "background",
                    label: "Background",
                    icon: Palette,
                    active: binSection === "canvas" && leftPanelOpen,
                    onClick: () => {
                      setLeftPanelOpen(true);
                      setBinSection("canvas");
                    }
                  },
                  {
                    id: "blur-bg",
                    label: "Blur Fill",
                    icon: Droplets,
                    active: canvasBackdrop.mode === "blur",
                    onClick: () => {
                      setLeftPanelOpen(true);
                      setBinSection("canvas");
                      setBackdropSubTab("blur");
                      setCanvasBackdrop(prev => ({ ...prev, mode: "blur" }));
                      setDirty(true);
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
                  },
                  {
                    id: "diagnostics",
                    label: "Diagnostics",
                    icon: Film,
                    active: diagnosticsOpen,
                    onClick: () => setDiagnosticsOpen(true)
                  }
                ] as const
              ).map(tool => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={tool.onClick}
                    className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-[3px] border px-2 text-[10px] font-medium cursor-pointer ${
                      tool.active
                        ? "border-[#ed1c2b] bg-[#29171b] text-white"
                        : "border-[#2a2f39] bg-[#151820] text-[#c5ccd8] hover:border-[#464e5e] hover:text-white"
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Clean Text-Tabbed Precision Inspector */}
        <aside className={`flex min-h-0 flex-col border border-[#2b2b2b] bg-[#1d1d1d] ${monitorExpanded || !rightPanelOpen ? "hidden" : ""}`}>
          <div className="flex h-7 shrink-0 items-center gap-1 overflow-x-auto border-b border-[#2a2a2a] bg-[#212121] px-2 text-[11px]">
            {(
              [
                { id: "video", label: "Effects" },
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
                    ? "border-b-2 border-[#ed1c2b] text-[#f2f4f8]"
                    : "text-[#8a92a1] hover:text-[#d5dce8]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-[12.5px]">
            {/* VIDEO TAB */}
            {inspectorTab === "video" &&
              (selected ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#272e3b] pb-2.5">
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-white">Transform & trim</div>
                      <div className="truncate text-[11px] text-[#757575]">{selected.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedClip({ transform: { ...DEFAULT_TRANSFORM }, speed: 1 })
                      }
                      title="Reset"
                      className="rounded p-1 text-[#7a7a7a] hover:bg-[#30282c] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#808080]">In (sec)</span>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={clipDuration || undefined}
                        value={Number(selected.trimStart.toFixed(2))}
                        onChange={e => trimClipById(selected.id, "trimStart", Number(e.target.value))}
                        className="h-8 w-full rounded-md border border-[#323a4b] bg-[#11141a] px-2.5 font-mono text-[11.5px] text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#808080]">Out (sec)</span>
                      <input
                        type="number"
                        step="0.1"
                        min={selected.trimStart}
                        max={clipDuration || undefined}
                        value={Number(selected.trimEnd.toFixed(2))}
                        onChange={e => trimClipById(selected.id, "trimEnd", Number(e.target.value))}
                        className="h-8 w-full rounded-md border border-[#323a4b] bg-[#11141a] px-2.5 font-mono text-[11.5px] text-white"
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
                        <span className="text-[#8a8a8a]">{ctrl.label}</span>
                        <span className="font-mono text-[#e6e6e6]">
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

                  <div className="grid grid-cols-2 gap-2.5 border-t border-[#262626] pt-3">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#8a8a8a]">Speed</span>
                      <select
                        value={selected.speed}
                        onChange={e => updateSelectedClip({ speed: Number(e.target.value) })}
                        className="h-7 w-full rounded-[2px] border border-[#323232] bg-[#141414] px-2 font-mono text-[11px]"
                      >
                        <option value={0.5}>0.5×</option>
                        <option value={0.75}>0.75×</option>
                        <option value={1}>1.0×</option>
                        <option value={1.25}>1.25×</option>
                        <option value={1.5}>1.5×</option>
                        <option value={2}>2.0×</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#8a8a8a]">Transition in</span>
                      <select
                        value={selected.transitionIn}
                        onChange={e =>
                          updateSelectedClip({
                            transitionIn: e.target.value as TransitionKind
                          })
                        }
                        className="h-7 w-full rounded-[2px] border border-[#323232] bg-[#141414] px-2 text-[11px]"
                      >
                        {CAPCUT_TRANSITIONS.map(t => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* DRIX Pro Clip Controls: Keyframes, Crop, Speed Ramp Graph, Animations & Masks */}
                  <CapCutClipControls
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
                    onUpdateAnimation={nextAnim => {
                      updateSelectedClip({ animation: nextAnim });
                      setStatus("Updated clip animation");
                    }}
                    onUpdateMask={nextMask => {
                      updateSelectedClip({ mask: nextMask });
                      setStatus(`Updated video mask: ${nextMask.kind}`);
                    }}
                    onUpdateCrop={nextCrop => {
                      updateSelectedClip({ crop: nextCrop });
                      setStatus("Updated clip crop framing");
                    }}
                    onAddKeyframeAtPlayhead={handleAddKeyframeAtPlayhead}
                    onDeleteKeyframe={handleDeleteKeyframe}
                    onClearKeyframes={handleClearKeyframes}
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

                  {/* Motion Keyframes (Start -> End Interpolation) */}
                  <div className="space-y-2.5 border-t border-[#272e3b] pt-3.5">
                    <label className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-white">Keyframe motion (Start → End)</span>
                      <input
                        type="checkbox"
                        checked={selected.keyframes.enabled}
                        onChange={e =>
                          updateSelectedClip({
                            keyframes: { ...selected.keyframes, enabled: e.target.checked }
                          })
                        }
                        className="accent-[#ca4a53]"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { label: "Smooth Zoom In", startScale: 100, endScale: 118, endX: 0, endY: 0 },
                        { label: "Ken Burns Drift", startScale: 108, endScale: 122, endX: 6, endY: -3 },
                        { label: "Punch-In Hook", startScale: 100, endScale: 132, endX: 0, endY: -4 },
                        { label: "Slow Pull Out", startScale: 120, endScale: 100, endX: 0, endY: 0 }
                      ].map(p => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            updateSelectedClip({
                              transform: { ...selected.transform, scale: p.startScale, x: 0, y: 0 },
                              keyframes: { enabled: true, endScale: p.endScale, endX: p.endX, endY: p.endY }
                            });
                            setStatus(`Applied motion preset: ${p.label}`);
                          }}
                          className="studio-keycap rounded px-2 py-1 text-left text-[10.5px] text-[#d6d6d6] hover:text-white cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    {selected.keyframes.enabled && (
                      <div className="space-y-2 rounded-md border border-[#2c3442] bg-[#202530] p-2.5">
                        <label className="block space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-[#8a8a8a]">End scale</span>
                            <span className="font-mono">{selected.keyframes.endScale}%</span>
                          </div>
                          <input
                            type="range"
                            min={50}
                            max={250}
                            value={selected.keyframes.endScale}
                            onChange={e =>
                              updateSelectedClip({
                                keyframes: { ...selected.keyframes, endScale: Number(e.target.value) }
                              })
                            }
                            className="studio-slider w-full"
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1">
                            <span className="text-[10.5px] text-[#8a8a8a]">End X%</span>
                            <input
                              type="number"
                              min={-50}
                              max={50}
                              value={selected.keyframes.endX}
                              onChange={e =>
                                updateSelectedClip({
                                  keyframes: { ...selected.keyframes, endX: Number(e.target.value) }
                                })
                              }
                              className="h-7 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11px]"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10.5px] text-[#8a8a8a]">End Y%</span>
                            <input
                              type="number"
                              min={-50}
                              max={50}
                              value={selected.keyframes.endY}
                              onChange={e =>
                                updateSelectedClip({
                                  keyframes: { ...selected.keyframes, endY: Number(e.target.value) }
                                })
                              }
                              className="h-7 w-full rounded border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11px]"
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Smart Auto Background Removal & Pro Chroma Key Studio */}
                  <div className="space-y-2.5 border-t border-[#272e3b] pt-3.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-white">Background Removal</span>
                      <span className="font-mono text-[9.5px] text-[#ed1c2b]">
                        {selected.chromaKey.enabled ? (selected.chromaKey.mode === "smart-auto" ? "SMART AUTO" : "CHROMA") : "OFF"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ["off", "Off"],
                          ["smart-auto", "Auto Remove"],
                          ["chroma", "Chroma Key"]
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
                                    : "Chroma Key active — adjust key color, tolerance & spill suppression."
                                );
                              }
                            }}
                            className={`rounded border py-1 text-[10px] font-semibold cursor-pointer ${
                              isActive
                                ? "border-[#ed1c2b] bg-[#2c1519] text-white"
                                : "border-[#2f3745] bg-[#1a1f28] text-[#9aa4b4] hover:text-white"
                            }`}
                          >
                            {modeLabel}
                          </button>
                        );
                      })}
                    </div>

                    {selected.chromaKey.enabled && (
                      <div className="space-y-2 rounded-md border border-[#2c3442] bg-[#1b202a] p-2.5">
                        {(selected.chromaKey.mode ?? "chroma") === "chroma" && (
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#8a8a8a]">Key color</span>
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
                            <span className="text-[#96a0b0]">Sensitivity</span>
                            <span className="font-mono">{Math.round(selected.chromaKey.similarity * 100)}%</span>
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
                            <span className="text-[#96a0b0]">Edge Smoothness</span>
                            <span className="font-mono">{Math.round((selected.chromaKey.blend ?? 0.12) * 100)}%</span>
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
                            <span className="text-[#96a0b0]">Spill Suppression</span>
                            <span className="font-mono">{Math.round((selected.chromaKey.spillSuppression ?? 0.55) * 100)}%</span>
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
                        <div className="space-y-1 border-t border-[#2a3240] pt-2">
                          <div className="text-[10px] font-medium text-[#96a0b0]">Replace Background With:</div>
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
                                    ? "border-[#ed1c2b]"
                                    : "border-[#323b4a]"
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

                  <button
                    type="button"
                    onClick={insertFreezeFrame}
                    className="flex h-8 w-full items-center justify-center rounded-md border border-[#374053] bg-[#222834] text-[12px] text-[#d4d4d4] hover:border-[#4a4a4a] hover:text-white cursor-pointer"
                  >
                    Insert freeze frame at playhead
                  </button>
                </div>
              ) : (
                <p className="py-10 text-center text-[12.5px] text-[#707070]">
                  Select a clip on V1 to adjust transform controls.
                </p>
              ))}

            {/* DRIX COLOR TAB: RGB SCOPE + INTERACTIVE COLOR WHEEL + SPECTRUM SLIDERS */}
            {inspectorTab === "color" &&
              (selected ? (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between border-b border-[#252b36] pb-2">
                    <div>
                      <span className="text-[12px] font-semibold text-white">DRIX Color</span>
                      <div className="font-mono text-[9.5px] text-[#7c8799]">{selected.color.preset}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={lutInputRef}
                        type="file"
                        accept=".cube"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) void handleImportCubeLut(f);
                          e.target.value = "";
                        }}
                      />
                      <button
                        type="button"
                        onClick={autoBalanceColor}
                        className="rounded-[3px] border border-[#323b4b] bg-[#202633] px-2 py-1 text-[10.5px] font-medium text-[#dce5f2] hover:border-[#2d8cff] hover:text-white cursor-pointer"
                      >
                        Auto
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedClip({ color: { ...DEFAULT_COLOR_GRADE } })}
                        className="rounded-[3px] border border-[#2d3442] bg-[#1a1f29] px-2 py-1 text-[10.5px] text-[#98a3b5] hover:text-white cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  {/* Input LUT Row */}
                  <div className="flex items-center justify-between gap-2 rounded-[3px] border border-[#252c38] bg-[#12151b] px-2.5 py-1.5">
                    <span className="text-[11px] text-[#8d98a9]">Input LUT</span>
                    <button
                      type="button"
                      onClick={() => lutInputRef.current?.click()}
                      className="rounded-[2px] border border-[#323b4b] bg-[#1e2430] px-2 py-0.5 font-mono text-[10px] text-[#d6e0ee] hover:border-[#2d8cff] cursor-pointer"
                    >
                      Import .cube
                    </button>
                  </div>

                  {/* Live Switchable RGB Histogram / Luma Waveform / RGB Parade Scope */}
                  <div className="overflow-hidden rounded-[3px] border border-[#252c38] bg-[#07090d]">
                    <div className="flex items-center justify-between border-b border-[#1d232e] bg-[#0f1218] px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#6e798c]">
                      <span>Live Scope</span>
                      <div className="flex items-center gap-1">
                        {(
                          [
                            ["histogram", "Hist"],
                            ["waveform", "Wave"],
                            ["parade", "Parade"]
                          ] as const
                        ).map(([m, lbl]) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setScopeMode(m)}
                            className={`rounded-[2px] px-1.5 py-0.5 text-[8.5px] font-semibold cursor-pointer ${
                              scopeMode === m ? "bg-[#c91522] text-white" : "text-[#838c9c] hover:text-white"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <canvas ref={scopeCanvasRef} width={280} height={88} className="block h-[88px] w-full" />
                  </div>

                  {/* Interactive Primary Color Wheel */}
                  <div className="rounded-[3px] border border-[#252c38] bg-[#12151b] p-2.5">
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

                  {/* 3-Way Lift / Gamma / Gain Color Wheels + Auto WB + Match Prev Clip + Zebras */}
                  <ProColorWheelsPanel
                    wheels={selected.colorWheels}
                    showZebras={showZebras}
                    hasMultipleClips={clips.length > 1}
                    onChangeWheels={nextW => updateSelectedClip({ colorWheels: nextW })}
                    onAutoWhiteBalance={handleAutoWhiteBalance}
                    onMatchPreviousClip={() => void handleMatchPreviousClip()}
                    onToggleZebras={() => setShowZebras(v => !v)}
                  />

                  {/* Spectrum-Graded Color Sliders */}
                  <div className="space-y-2.5 border-t border-[#252b36] pt-2.5">
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#788496]">
                      Color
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
                          <span className="text-[#9ca7b8]">{ctrl.label}</span>
                          <span className="font-mono text-[#3b9bff]">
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
                  </div>

                  {/* Light / Tone Controls */}
                  <div className="space-y-2.5 border-t border-[#252b36] pt-2.5">
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#788496]">
                      Light
                    </div>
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
                          <span className="text-[#9ca7b8]">{ctrl.label}</span>
                          <span className="font-mono text-[#dce4f0]">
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

                  {/* Look Presets */}
                  <div className="space-y-1.5 border-t border-[#252b36] pt-2.5">
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#788496]">
                      Look Presets
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.entries(COLOR_PRESETS).map(([presetName, vals]) => (
                        <button
                          key={presetName}
                          type="button"
                          onClick={() =>
                            updateSelectedClip({ color: { ...vals, preset: presetName } })
                          }
                          className={`rounded-[3px] border px-2 py-1 text-left text-[10.5px] cursor-pointer ${
                            selected.color.preset === presetName
                              ? "border-[#2d8cff] bg-[#182940] text-[#dcebff]"
                              : "border-[#262d3a] bg-[#1b2029] text-[#96a1b2] hover:border-[#3c4658] hover:text-white"
                          }`}
                        >
                          {presetName}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="py-10 text-center text-[12px] text-[#758195]">
                  Select a clip on the timeline to color grade.
                </p>
              ))}

            {/* AUDIO TAB */}
            {inspectorTab === "audio" && (
              <div className="space-y-4">
                <div className="border-b border-[#272e3b] pb-2.5 text-[12.5px] font-medium text-white">
                  DRIX Studio Audio Mixer
                </div>

                <DrixAudioMixerPanel
                  a1Volume={selected?.audio.volume ?? 1}
                  a1Muted={trackState.a1Muted}
                  a2Volume={primaryMusic?.volume ?? 0.65}
                  a2Muted={trackState.a2Muted}
                  a3Muted={trackState.a3Muted}
                  masterMuted={masterMuted}
                  onChangeA1Volume={v => {
                    if (!selected) return;
                    updateSelectedClip({ audio: { ...selected.audio, volume: v } });
                  }}
                  onToggleA1Mute={() => setTrackState(s => ({ ...s, a1Muted: !s.a1Muted }))}
                  onChangeA2Volume={v => {
                    if (!primaryMusic) return;
                    setMusicTracks(prev => prev.map((m, i) => (i === 0 ? { ...m, volume: v } : m)));
                    setDirty(true);
                  }}
                  onToggleA2Mute={() => setTrackState(s => ({ ...s, a2Muted: !s.a2Muted }))}
                  onToggleA3Mute={() => setTrackState(s => ({ ...s, a3Muted: !s.a3Muted }))}
                  onToggleMasterMute={() => setMasterMuted(m => !m)}
                />

                <button
                  type="button"
                  onClick={() => setVoiceoverOpen(true)}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#c91522] text-[11px] font-semibold text-white hover:bg-[#ed1c2b] cursor-pointer"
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
                    <label className="block space-y-1.5">
                      <div className="flex justify-between text-[11.5px]">
                        <span className="text-[#8a8a8a]">Clip gain</span>
                        <span className="font-mono text-[#e6e6e6]">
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

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#808080]">Fade in (s)</span>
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
                          className="h-8 w-full rounded-md border border-[#323a4b] bg-[#11141a] px-2 font-mono text-[11.5px]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#808080]">Fade out (s)</span>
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
                          className="h-8 w-full rounded-md border border-[#323a4b] bg-[#11141a] px-2 font-mono text-[11.5px]"
                        />
                      </label>
                    </div>

                    {/* DRIX Studio Voice FX & Noise Reduction */}
                    <div className="space-y-2 rounded-md border border-[#2c3442] bg-[#1a202b] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-medium text-white">DRIX Studio Voice FX</span>
                        <button
                          type="button"
                          onClick={handleAutoVoiceEnhance}
                          className="rounded bg-[#1e4633] px-2 py-0.5 text-[10px] font-medium text-[#86efac] hover:bg-[#255940] cursor-pointer"
                        >
                          Studio Vocal
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {CAPCUT_VOICE_EFFECTS.map(ve => (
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
                                ? "border-[#2d8cff] bg-[#1b2938] text-white"
                                : "border-[#2e3746] bg-[#131822] text-[#aeb7c4] hover:text-white"
                            }`}
                          >
                            {ve.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-[#b4bcc9]">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selected.audio.reduceNoise)}
                            onChange={e =>
                              updateSelectedClip({ audio: { ...selected.audio, reduceNoise: e.target.checked } })
                            }
                            className="accent-[#2d8cff]"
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
                            className="accent-[#2d8cff]"
                          />
                          <span>Auto Loudness</span>
                        </label>
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-md border border-[#2c3442] bg-[#1d222b] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-medium text-white">
                          Audio / Video Separation
                        </span>
                        <span className="font-mono text-[10px] text-[#787878]">PCM WAV</span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#828282]">
                        Non-destructively extract the audio track from this video clip into an
                        independent WAV stem while preserving the original video.
                      </p>
                      <label className="flex items-center justify-between text-[11px] text-[#b0b0b0]">
                        <span>Mute embedded video audio after detach</span>
                        <input
                          type="checkbox"
                          checked={muteVideoOnDetach}
                          onChange={e => setMuteVideoOnDetach(e.target.checked)}
                          className="accent-[#ca4a53]"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={extractingAudio}
                          onClick={() => void handleExtractAudioFromClip(true)}
                          className="h-8 rounded-md bg-[#b83b44] px-2 text-[11px] font-medium text-white hover:bg-[#ca4a53] disabled:opacity-50 cursor-pointer"
                        >
                          {extractingAudio ? "Extracting…" : "Detach to A2 & Library"}
                        </button>
                        <button
                          type="button"
                          disabled={extractingAudio}
                          onClick={() => void handleExtractAudioFromClip(false)}
                          className="h-8 rounded-md border border-[#374053] bg-[#252b38] px-2 text-[11px] font-medium text-[#e0e0e0] hover:border-[#444444] disabled:opacity-50 cursor-pointer"
                        >
                          Extract WAV only
                        </button>
                      </div>
                      {extractedStem && (
                        <div className="flex items-center justify-between gap-2 rounded border border-[#2f3747] bg-[#151921] px-2.5 py-1.5">
                          <div className="min-w-0">
                            <div className="truncate text-[11px] text-[#e6e6e6]">
                              {extractedStem.filename}
                            </div>
                            <div className="font-mono text-[10px] text-[#7a7a7a]">
                              {formatBytes(extractedStem.size)}
                              {extractedStem.savedToLibrary ? " · Saved to Library" : ""}
                            </div>
                          </div>
                          <a
                            href={extractedStem.url}
                            download={extractedStem.filename}
                            className="shrink-0 inline-flex items-center gap-1 rounded border border-[#394356] bg-[#252b38] px-2 py-1 text-[10.5px] text-white hover:border-[#4a4a4a]"
                          >
                            <Download className="h-3 w-3" /> WAV
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-[12px] text-[#757575]">Select a clip to adjust A1 gain.</p>
                )}

                <div className="space-y-3 border-t border-[#272e3b] pt-4">
                  <div className="text-[12px] font-medium text-[#b5b5b5]">A2 music bed</div>
                  {primaryMusic ? (
                    <div className="space-y-3 rounded-md border border-[#2c3442] bg-[#202530] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-medium text-white">
                          {primaryMusic.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setMusicTracks([]);
                            setDirty(true);
                          }}
                          className="text-[#757575] hover:text-[#e56b6f] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11.5px]">
                          <span className="text-[#8a8a8a]">Level</span>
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
                      <label className="flex items-center justify-between text-[11.5px] text-[#b0b0b0]">
                        <span>Auto-duck under dialogue</span>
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
                          className="accent-[#ca4a53]"
                        />
                      </label>
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-[#707070]">
                      Add an audio file from Media Pool → Audio.
                    </p>
                  )}

                  <Link
                    href={`/audio?project=${projectId}`}
                    className="flex h-8 w-full items-center justify-center rounded-md border border-[#374053] bg-[#242a36] text-[12px] font-medium text-[#e6e6e6] hover:border-[#444444]"
                  >
                    Open Audio Studio
                  </Link>
                </div>
              </div>
            )}

            {/* GRAPHICS & CANVA STAGE INSPECTOR TAB */}
            {inspectorTab === "overlay" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#262626] pb-2">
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
                      className="rounded-[2px] border border-[#323232] bg-[#242424] px-1.5 py-0.5 text-[10px] text-[#e0e0e0] hover:border-[#2d8cff] cursor-pointer"
                    >
                      + Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setBinSection("canvas")}
                      className="rounded-[2px] border border-[#323232] bg-[#242424] px-1.5 py-0.5 text-[10px] text-[#3b9bff] hover:border-[#2d8cff] cursor-pointer"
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
                    <div className="space-y-2 rounded-[2px] border border-[#3a2428] bg-[#191417] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="truncate text-[11px] font-semibold text-[#ff737d]">
                          Template ({templateOverlays.length}): {selTpl.template.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTemplateOverlays(prev => prev.filter(item => item.id !== selTpl.id));
                            setSelectedCanvasItem(null);
                            setDirty(true);
                          }}
                          className="text-[#8a8a8a] hover:text-[#ef4444] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        value={selTpl.template.title}
                        onChange={e => updateTpl({ title: e.target.value })}
                        placeholder="Template headline"
                        className="h-7 w-full rounded-[2px] border border-[#323232] bg-[#111111] px-2 text-[11px] text-white"
                      />
                      <input
                        value={selTpl.template.subtitle}
                        onChange={e => updateTpl({ subtitle: e.target.value })}
                        placeholder="Template subtitle"
                        className="h-6 w-full rounded-[2px] border border-[#2c2c2c] bg-[#111111] px-2 text-[10.5px] text-[#cfcfcf]"
                      />
                      <CanvaFontPicker
                        compact
                        value={selTpl.template.fontFamily || "'Playfair Display', serif"}
                        onChange={fontStack => updateTpl({ fontFamily: fontStack })}
                      />
                      <div className="grid grid-cols-2 gap-2 text-[10px] text-[#98a3b3]">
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
                            className="h-6 w-full rounded border border-[#323232] bg-[#111111] px-1.5 font-mono text-white"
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
                            className="h-6 w-full rounded border border-[#323232] bg-[#111111] px-1.5 font-mono text-white"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-[10px] text-[#98a3b3]">
                          Accent
                          <input
                            type="color"
                            value={selTpl.template.accent}
                            onChange={e => updateTpl({ accent: e.target.value })}
                            className="h-5 w-7 cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                        <label className="flex-1 text-[10px] text-[#98a3b3]">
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
                    <div className="space-y-2.5 rounded-[2px] border border-[#2c2c2c] bg-[#161616] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#3b9bff]">
                          Text Layer ({textLayers.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTextLayers(prev => prev.filter(t => t.id !== selText.id));
                            setSelectedCanvasItem(null);
                            setDirty(true);
                          }}
                          className="text-[#787878] hover:text-[#ef4444] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {textLayers.length > 1 && (
                        <select
                          value={selText.id}
                          onChange={e => setSelectedCanvasItem({ kind: "text", id: e.target.value })}
                          className="h-6 w-full rounded-[2px] border border-[#2f2f2f] bg-[#121212] px-2 text-[10.5px]"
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
                        className="h-7 w-full rounded-[2px] border border-[#323232] bg-[#111111] px-2 text-[11.5px] text-white focus:border-[#2d8cff] focus:outline-none"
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
                        className="h-6 w-full rounded-[2px] border border-[#2c2c2c] bg-[#111111] px-2 text-[10.5px] text-[#cfcfcf] focus:border-[#2d8cff] focus:outline-none"
                      />
                      <div className="space-y-1">
                        <span className="text-[10px] text-[#888888]">DRIX Studio Font (112)</span>
                        <CanvaFontPicker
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
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#888888]">
                          <span>DRIX Text Effect</span>
                          <select
                            value={selText.textEffect ?? "none"}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t =>
                                  t.id === selText.id ? { ...t, textEffect: e.target.value as CanvaTextEffect } : t
                                )
                              );
                              setDirty(true);
                            }}
                            className="h-6 w-full rounded-[2px] border border-[#323232] bg-[#111111] px-1 text-[10px] text-white"
                          >
                            {CANVA_TEXT_EFFECTS.map(ef => (
                              <option key={ef.id} value={ef.id}>
                                {ef.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex items-end gap-1.5 pb-1 text-[10.5px] text-[#c8c8c8] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selText.uppercase)}
                            onChange={e => {
                              setTextLayers(prev =>
                                prev.map(t => (t.id === selText.id ? { ...t, uppercase: e.target.checked } : t))
                              );
                              setDirty(true);
                            }}
                            className="accent-[#ed1c2b]"
                          />
                          <span>UPPERCASE</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#888888]">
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
                            className="h-6 w-full cursor-pointer border border-[#323232] bg-transparent"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#888888]">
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
                            className="h-6 w-full cursor-pointer border border-[#323232] bg-transparent"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5 text-[10px] text-[#888888]">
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
                            className="h-6 w-full rounded-[2px] border border-[#323232] bg-[#111111] px-1 text-[10px]"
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
                          <div className="flex justify-between text-[10px] text-[#8e8e8e]">
                            <span>Size</span>
                            <span className="font-mono">{selText.fontSize}px</span>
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
                          <div className="flex justify-between text-[10px] text-[#8e8e8e]">
                            <span>Box Fill</span>
                            <span className="font-mono">{selText.bgOpacity}%</span>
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
                    <div className="space-y-2 rounded-[2px] border border-[#2c2c2c] bg-[#161616] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#e2aa3b]">
                          Graphic Element ({canvasShapes.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCanvasShapes(prev => prev.filter(s => s.id !== selShape.id));
                            setSelectedCanvasItem(null);
                            setDirty(true);
                          }}
                          className="text-[#787878] hover:text-[#ef4444] cursor-pointer"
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
                        className="h-7 w-full rounded-[2px] border border-[#323232] bg-[#111111] px-2 text-[11px] text-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center justify-between text-[10px] text-[#8e8e8e]">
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
                        <label className="flex items-center justify-between text-[10px] text-[#8e8e8e]">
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
                  <div className="space-y-3 rounded-[2px] border border-[#2c2c2c] bg-[#161616] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="truncate text-[11px] font-medium text-white">
                        V2 Logo: {activeOverlay.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOverlays([]);
                          setDirty(true);
                        }}
                        className="text-[#757575] hover:text-[#ef4444] cursor-pointer"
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
                          <span className="text-[#8a8a8a]">{ctrl.label}</span>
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
                  textLayers.length === 0 &&
                  canvasShapes.length === 0 && (
                    <p className="text-[11.5px] text-[#757575]">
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
                <div className="flex items-center justify-between border-b border-[#272e3b] pb-2.5">
                  <span className="text-[12.5px] font-medium text-white">
                    Captions ({captions.length})
                  </span>
                  <button
                    type="button"
                    onClick={addCaptionAtPlayhead}
                    className="inline-flex items-center gap-1 rounded-md bg-[#b83b44] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add cue
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={!selected || transcribing}
                    onClick={() => setAutoCaptionsOpen(true)}
                    className="rounded-[3px] bg-[#c91522] py-1.5 text-[11px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
                  >
                    {transcribing ? "Transcribing…" : "Auto Captions Studio"}
                  </button>
                  <button
                    type="button"
                    onClick={() => srtInputRef.current?.click()}
                    className="rounded-md border border-[#343d4f] bg-[#202530] py-1.5 text-[11px] text-[#d4d4d4] hover:text-white cursor-pointer"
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
                        className="rounded-md border border-[#343d4f] bg-[#222834] py-1 font-mono text-[11px] text-[#d4d4d4] hover:text-white cursor-pointer"
                      >
                        Export .SRT
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadSubtitles("vtt")}
                        className="rounded-md border border-[#343d4f] bg-[#222834] py-1 font-mono text-[11px] text-[#d4d4d4] hover:text-white cursor-pointer"
                      >
                        Export .VTT
                      </button>
                    </div>
                    {/* Batch Caption Timing, Merge, Auto-Cap & Find/Replace */}
                    <div className="space-y-1.5 rounded-[4px] border border-[#2a2f39] bg-[#161920] p-2">
                      <div className="grid grid-cols-4 gap-1 text-[9.5px]">
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => shiftCaptionsTiming(prev, -0.25));
                            setDirty(true);
                            setStatus("Shifted all captions −0.25s");
                          }}
                          className="rounded border border-[#2e3440] bg-[#1c2028] py-1 font-mono text-[#cfd6e3] hover:border-[#ed1c2b] cursor-pointer"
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
                          className="rounded border border-[#2e3440] bg-[#1c2028] py-1 font-mono text-[#cfd6e3] hover:border-[#ed1c2b] cursor-pointer"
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
                          className="rounded border border-[#2e3440] bg-[#1c2028] py-1 text-[#cfd6e3] hover:border-[#ed1c2b] cursor-pointer"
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
                          className="rounded border border-[#2e3440] bg-[#1c2028] py-1 text-[#cfd6e3] hover:border-[#ed1c2b] cursor-pointer"
                        >
                          Auto-Cap
                        </button>
                      </div>
                      <div className="grid grid-cols-[1fr_1fr_auto] gap-1">
                        <input
                          value={captionFind}
                          onChange={e => setCaptionFind(e.target.value)}
                          placeholder="Find word…"
                          className="h-7 rounded border border-[#2e3440] bg-[#101217] px-1.5 text-[10px] text-white"
                        />
                        <input
                          value={captionReplace}
                          onChange={e => setCaptionReplace(e.target.value)}
                          placeholder="Replace…"
                          className="h-7 rounded border border-[#2e3440] bg-[#101217] px-1.5 text-[10px] text-white"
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
                          className="h-7 rounded bg-[#c91522] px-2 text-[10px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-35 cursor-pointer"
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
                          ? "border-[#ca4a53] bg-[#33272c] text-white"
                          : "border-[#2c3442] bg-[#202530] text-[#808080]"
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>

                {/* 10 Dynamic DRIX Studio Caption Styles + Word Highlight */}
                <div className="space-y-2 rounded-md border border-[#2c3442] bg-[#1a202b] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-white">DRIX Dynamic Caption Styles</span>
                    <span className="font-mono text-[9.5px] text-[#facc15]">{captionStyle.preset}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {CAPCUT_CAPTION_STYLES.map(cs => (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => {
                          setCaptionStyle(s => ({
                            ...s,
                            preset: cs.id,
                            highlightColor: cs.highlightColor,
                            uppercase: cs.uppercase,
                            karaokeWordHighlight: cs.karaoke,
                            background: cs.bgColor !== "transparent"
                          }));
                          setDirty(true);
                        }}
                        className={`rounded border px-2 py-1 text-left cursor-pointer ${
                          captionStyle.preset === cs.id
                            ? "border-[#2d8cff] bg-[#1b2938] text-white"
                            : "border-[#2e3746] bg-[#131822] text-[#b4bcc9] hover:border-[#4b566d]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[10px] font-semibold">{cs.label}</span>
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                            style={{ backgroundColor: cs.highlightColor }}
                          />
                        </div>
                        <div className="truncate text-[8.5px] text-[#7c8799]">{cs.desc}</div>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10.5px]">
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span className="text-[#8a93a2]">Font Size</span>
                        <span className="font-mono">{captionStyle.fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={14}
                        max={42}
                        value={captionStyle.fontSize}
                        onChange={e => {
                          setCaptionStyle(s => ({ ...s, fontSize: Number(e.target.value) }));
                          setDirty(true);
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-1 text-[#b4bcc9]">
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
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#b4bcc9]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captionStyle.karaokeWordHighlight}
                        onChange={e => setCaptionStyle(s => ({ ...s, karaokeWordHighlight: e.target.checked }))}
                        className="accent-[#2d8cff]"
                      />
                      <span>Karaoke Word Highlight</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={captionStyle.uppercase}
                        onChange={e => setCaptionStyle(s => ({ ...s, uppercase: e.target.checked }))}
                        className="accent-[#2d8cff]"
                      />
                      <span>ALL CAPS</span>
                    </label>
                  </div>
                  {captions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSplitViralCaptions}
                      className="h-7 w-full rounded border border-[#394b63] bg-[#172536] text-[10.5px] font-medium text-[#b9d9ff] hover:bg-[#1f334a] cursor-pointer"
                    >
                      Auto-Split into Viral 3-Word Captions
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {captions.map(cue => (
                    <div
                      key={cue.id}
                      className="space-y-1.5 rounded-md border border-[#2c3442] bg-[#202530] p-2.5"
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
                          className="h-6 w-24 rounded border border-[#343d4f] bg-[#11141a] px-1.5 text-[11px] text-white"
                        />
                        <div className="flex items-center gap-1 font-mono text-[10.5px]">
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
                            className="h-6 w-12 rounded border border-[#343d4f] bg-[#11141a] px-1 text-center"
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
                            className="h-6 w-12 rounded border border-[#343d4f] bg-[#11141a] px-1 text-center"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCaptions(prev => prev.filter(c => c.id !== cue.id));
                            setDirty(true);
                          }}
                          className="text-[#707070] hover:text-[#e56b6f] cursor-pointer"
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
                        className="w-full rounded border border-[#343d4f] bg-[#11141a] p-1.5 text-[12px] text-white focus:border-[#4a4a4a] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CAPCUT AUTO AI SUITE + AUTOMATED SILENCE & FIRST-CUT ENGINE */}
            {inspectorTab === "autocut" && (
              <div className="space-y-4">
                <CapCutAutoSuitePanel
                  hasSelected={Boolean(selected)}
                  hasClips={clips.length > 0}
                  transcribing={transcribing}
                  analyzingBeats={analyzingBeats}
                  beatCount={detectedBeats.length}
                  estimatedBpm={estimatedBpm}
                  analyzingScenes={sceneScanBusy}
                  hasCaptions={captions.length > 0}
                  voiceEffect={selected?.audio.voiceEffect ?? "none"}
                  reduceNoise={Boolean(selected?.audio.reduceNoise)}
                  normalizeLoudness={Boolean(selected?.audio.normalizeLoudness)}
                  onAutoViralEdit={handleAutoViralEdit}
                  onAutoCaptions={() => setAutoCaptionsOpen(true)}
                  onSplitViralCaptions={handleSplitViralCaptions}
                  onAutoBeatDetect={() => void handleAutoBeatDetect()}
                  onAutoCutToBeats={handleAutoCutToBeats}
                  onAutoVelocity={handleAutoVelocity}
                  onAutoReframe={handleAutoReframe}
                  onAutoCutout={handleAutoCutout}
                  onAutoColorEnhance={handleAutoColorEnhance}
                  onAutoSceneSplit={() => void analyzeSelectedScenes()}
                  onAutoDynamicZoom={handleAutoDynamicZoom}
                  onAutoVoiceEnhance={handleAutoVoiceEnhance}
                  onSelectVoiceEffect={effect => {
                    if (!selected) return;
                    updateSelectedClip({ audio: { ...selected.audio, voiceEffect: effect } });
                    setStatus(`Applied voice effect: ${effect}`);
                  }}
                  onToggleReduceNoise={val => {
                    if (!selected) return;
                    updateSelectedClip({ audio: { ...selected.audio, reduceNoise: val } });
                  }}
                  onToggleNormalize={val => {
                    if (!selected) return;
                    updateSelectedClip({ audio: { ...selected.audio, normalizeLoudness: val } });
                  }}
                />
                <div className="border-b border-[#272e3b] pb-2.5">
                  <div className="text-[12.5px] font-medium text-white">Automated silence cut</div>
                  <p className="mt-0.5 text-[11px] text-[#757575]">
                    Non-destructive pause detection via real Web Audio analysis. Original media is
                    never altered.
                  </p>
                </div>

                {selected ? (
                  <div className="space-y-3.5">
                    <label className="block space-y-1.5">
                      <div className="flex justify-between text-[11.5px]">
                        <span className="text-[#8a8a8a]">Silence threshold</span>
                        <span className="font-mono text-[#e6e6e6]">{silenceThresholdDb} dB</span>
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
                        <span className="text-[#8a8a8a]">Minimum pause duration</span>
                        <span className="font-mono text-[#e6e6e6]">{minSilenceSec.toFixed(1)}s</span>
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
                      className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[#333333] bg-[#272e3c] text-[12px] font-medium text-white hover:border-[#555555] disabled:opacity-45 cursor-pointer"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                      {analyzingAudio ? "Analyzing audio…" : "Analyze selected clip"}
                    </button>

                    {silenceAnalysis && (
                      <div className="space-y-3 rounded-md border border-[#2f3747] bg-[#202530] p-3">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#9a9a9a]">Detected pauses</span>
                          <span className="font-mono text-white">
                            {silenceAnalysis.removedPauses.length}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#9a9a9a]">Time saved</span>
                          <span className="font-mono text-[#4ec98c]">
                            {silenceAnalysis.timeSavedSeconds}s
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#9a9a9a]">Resulting segments</span>
                          <span className="font-mono text-white">
                            {silenceAnalysis.keptSegments.length}
                          </span>
                        </div>

                        {silenceAnalysis.removedPauses.length > 0 ? (
                          <button
                            type="button"
                            onClick={applyAutoCut}
                            className="flex h-8 w-full items-center justify-center rounded-md bg-[#b83b44] text-[12px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
                          >
                            Apply auto-cut (reversible)
                          </button>
                        ) : (
                          <p className="text-[11px] text-[#757575]">
                            No long silent pauses found at {silenceThresholdDb} dB. Try raising the
                            threshold slightly.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="py-6 text-center text-[12px] text-[#707070]">
                    Select a video clip on V1 to analyze pauses.
                  </p>
                )}

                {/* Project Version History & Rollback */}
                <div className="space-y-2.5 border-t border-[#272e3b] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-white">
                      Version history ({versions.length})
                    </span>
                    <button
                      type="button"
                      disabled={!clips.length}
                      onClick={saveVersionSnapshot}
                      className="rounded border border-[#3b4559] bg-[#252b38] px-2 py-0.5 text-[11px] text-[#e0e0e0] hover:border-[#555555] disabled:opacity-35 cursor-pointer"
                    >
                      Save snapshot
                    </button>
                  </div>
                  {versions.length > 0 ? (
                    <div className="space-y-1.5">
                      {versions.map(v => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between rounded border border-[#2c3442] bg-[#202530] px-2.5 py-1.5 text-[11px]"
                        >
                          <div>
                            <div className="font-medium text-[#e6e6e6]">{v.label}</div>
                            <div className="font-mono text-[10px] text-[#707070]">
                              {v.clipCount} clips
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => restoreVersion(v)}
                            className="rounded border border-[#3b4559] bg-[#1f1f1f] px-2 py-0.5 text-[10.5px] text-white hover:border-[#555555] cursor-pointer"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#707070]">
                      Save timeline snapshots before major edits to roll back anytime.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* DELIVER TAB: INSTANT BAKED RENDER + CLOUD FFMPEG MP4 */}
            {inspectorTab === "deliver" && (
              <div className="space-y-4">
                <div className="border-b border-[#272e3b] pb-2.5 text-[12.5px] font-medium text-white">
                  Render & export edited video
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#808080]">Resolution</span>
                    <select
                      value={exportRes}
                      onChange={e => {
                        setExportRes(e.target.value as ProjectSpecs["resolution"]);
                        setDirty(true);
                      }}
                      className="h-8 w-full rounded-md border border-[#323a4b] bg-[#11141a] px-2 font-mono text-[11.5px]"
                    >
                      <option value="720p">720p</option>
                      <option value="1080p">1080p</option>
                      <option value="1440p">1440p</option>
                      <option value="4k">4K UHD</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#808080]">Frame rate</span>
                    <select
                      value={exportFps}
                      onChange={e => {
                        setExportFps(Number(e.target.value) as ProjectSpecs["fps"]);
                        setDirty(true);
                      }}
                      className="h-8 w-full rounded-md border border-[#323a4b] bg-[#11141a] px-2 font-mono text-[11.5px]"
                    >
                      <option value={24}>24 fps</option>
                      <option value={25}>25 fps</option>
                      <option value={30}>30 fps</option>
                      <option value={50}>50 fps</option>
                      <option value={60}>60 fps</option>
                    </select>
                  </label>
                </div>

                {/* Instant Local Baked Export */}
                <div className="space-y-2.5 rounded-md border border-[#2f3747] bg-[#202530] p-3">
                  <div>
                    <div className="text-[12px] font-medium text-white">
                      Instant local render (all edits baked)
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#7a7a7a]">
                      Renders a linear V1 edit in your browser. Use Cloud FFmpeg Export for layered V1/V2/V3 timelines and positioned audio.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void runLocalBakedExport()}
                    disabled={localRendering || clips.length === 0}
                    className="flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[#b83b44] text-[12px] font-medium text-white hover:bg-[#ca4a53] disabled:opacity-35 cursor-pointer"
                  >
                    <Video className="h-3.5 w-3.5" />
                    {localRendering ? `Rendering (${localProgress}%)…` : "Render edited video now"}
                  </button>

                  {localRendering && (
                    <div className="space-y-1">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[#11141a]">
                        <div
                          className="h-full bg-white transition-all"
                          style={{ width: `${Math.max(4, localProgress)}%` }}
                        />
                      </div>
                      <div className="text-[10.5px] text-[#8a8a8a]">{localLabel}</div>
                    </div>
                  )}

                  {localResult && (
                    <div className="space-y-2 border-t border-[#2c3442] pt-2.5">
                      <video
                        src={localResult.url}
                        controls
                        className="aspect-video w-full rounded border border-[#343d4f] bg-black"
                      />
                      <a
                        href={localResult.url}
                        download={`${projectName.replace(/[^a-zA-Z0-9_-]+/g, "_")}_edited.${localResult.ext}`}
                        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#363636] bg-[#1f1f1f] text-[12px] font-medium text-white hover:border-[#555555]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download edited .{localResult.ext.toUpperCase()} ({formatBytes(localResult.size)})
                      </a>
                    </div>
                  )}
                </div>

                {/* Cloud FFmpeg Worker Export */}
                <div className="space-y-2.5 rounded-md border border-[#2a313f] bg-[#1f242e] p-3">
                  <div>
                    <div className="text-[12px] font-medium text-[#e6e6e6]">
                      Cloud FFmpeg master (H.264 / AAC MP4)
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#757575]">
                      Background server render saved to your private DRIX STUDIO Cloud vault.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void queueCloudExport()}
                    disabled={saving || exportingCloud || clips.length === 0}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#3b4559] bg-[#1d1d1d] text-[12px] font-medium text-white hover:border-[#4a4a4a] disabled:opacity-35 cursor-pointer"
                  >
                    {exportingCloud ? "Queueing…" : "Queue cloud MP4 render"}
                  </button>

                  {exportJob && (
                    <div className="space-y-2 border-t border-[#2a313f] pt-2.5">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[#8a8a8a]">Cloud job</span>
                        <span
                          className={
                            exportJob.status === "succeeded"
                              ? "text-[#4ec98c]"
                              : exportJob.status === "failed"
                                ? "text-[#e56b6f]"
                                : "text-white"
                          }
                        >
                          {exportJob.status} · {exportJob.progress}%
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[#11141a]">
                        <div
                          className="h-full bg-[#f2f2f2] transition-all"
                          style={{ width: `${Math.max(4, exportJob.progress)}%` }}
                        />
                      </div>
                      {exportJob.errorMessage && (
                        <p className="text-[11px] text-[#f0a5a5]">{exportJob.errorMessage}</p>
                      )}
                      {exportJob.downloadUrl && (
                        <div className="space-y-2">
                          <video
                            src={exportJob.downloadUrl}
                            controls
                            className="aspect-video w-full rounded border border-[#343d4f] bg-black"
                          />
                          <a
                            href={exportJob.downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#363636] bg-[#1f1f1f] text-[12px] font-medium text-white hover:border-[#555555]"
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
                <section className="space-y-3 rounded-md border border-[#303a49] bg-[#171c24] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[13px] font-semibold text-white">DRIX Scene Cut Scanner</h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#929cab]">
                        Scans video frames locally to detect hard camera cuts and luminance transitions so you can split multi-shot footage in one click.
                      </p>
                    </div>
                    <span className="rounded border border-[#38506a] px-1.5 py-0.5 text-[9px] font-mono text-[#8fc4ff]">FRAME ANALYSIS</span>
                  </div>
                  <button
                    type="button"
                    disabled={!selected || sceneScanBusy}
                    onClick={() => void analyzeSelectedScenes()}
                    className="flex h-9 w-full items-center justify-center gap-2 rounded border border-[#ed1c2b]/40 bg-[#c91522] text-[11.5px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-40 cursor-pointer"
                  >
                    <Film className="h-3.5 w-3.5" />
                    {sceneScanBusy ? "Analyzing frames…" : "Analyze selected clip"}
                  </button>
                  {sceneScanError && <p role="alert" className="text-[11px] text-[#f0a5a5]">{sceneScanError}</p>}
                  {sceneAnalysis && sceneAnalysisClipId === selected?.id && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded border border-[#303a49] bg-[#10151c] p-2">
                          <div className="text-[9px] uppercase tracking-wide text-[#7f8b9d]">Candidate cuts</div>
                          <div className="mt-1 font-mono text-xl text-white">{sceneAnalysis.cuts.length}</div>
                        </div>
                        <div className="rounded border border-[#303a49] bg-[#10151c] p-2">
                          <div className="text-[9px] uppercase tracking-wide text-[#7f8b9d]">Frames sampled</div>
                          <div className="mt-1 font-mono text-xl text-white">{sceneAnalysis.samples.length}</div>
                        </div>
                      </div>
                      <div className="max-h-36 space-y-1 overflow-y-auto">
                        {sceneAnalysis.cuts.length ? sceneAnalysis.cuts.map(time => (
                          <button
                            key={time}
                            type="button"
                            onClick={() => seekToSequenceTime(selected.startTime + Math.max(0, time - selected.trimStart) / (selected.speed || 1))}
                            className="flex w-full items-center justify-between rounded bg-[#222a35] px-2 py-1.5 text-left text-[10.5px] text-[#d8e2ef] hover:bg-[#2c394a]"
                          >
                            <span>Scene boundary</span><span className="font-mono">{formatTimecode(time, fps)}</span>
                          </button>
                        )) : <p className="text-[10.5px] text-[#8d98a8]">No candidate cuts found. Try a lower threshold by reviewing the source manually.</p>}
                      </div>
                      <button
                        type="button"
                        disabled={!selected || !sceneAnalysis.cuts.length || isTrackLocked(selected.trackId)}
                        onClick={splitSelectedAtDetectedScenes}
                        className="h-9 w-full rounded bg-[#2d8cff] px-3 text-[11.5px] font-semibold text-white hover:bg-[#459aff] disabled:opacity-40"
                      >
                        Apply detected cuts to timeline
                      </button>
                    </div>
                  )}
                </section>

                {intelligenceReport && sceneAnalysisClipId === selected?.id && (
                  <section className="space-y-3 rounded-md border border-[#3b4b61] bg-[#151c27] p-3">
                    <div>
                      <h3 className="text-[13px] font-semibold text-white">DRIX Frame Telemetry &amp; Diagnostics</h3>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-[#929cab]">Measured luminance, contrast, clipping, and motion stability across sampled frames.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded bg-[#10151c] p-2">
                        <div className="text-[9px] uppercase text-[#7f8b9d]">Technical quality score</div>
                        <div className="mt-1 font-mono text-xl text-white">{intelligenceReport.directorScore}/100</div>
                      </div>
                      <div className="rounded bg-[#10151c] p-2">
                        <div className="text-[9px] uppercase text-[#7f8b9d]">Motion variation</div>
                        <div className="mt-1 text-[12px] font-semibold capitalize text-white">{intelligenceReport.motionProfile.stability}</div>
                      </div>
                    </div>
                    {intelligenceReport.frameDna && (
                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        <div className="rounded bg-[#10151c] p-2"><div className="text-[9px] text-[#8290a3]">Mean luma</div><div className="font-mono text-[11px] text-white">{intelligenceReport.frameDna.meanLuma.toFixed(3)}</div></div>
                        <div className="rounded bg-[#10151c] p-2"><div className="text-[9px] text-[#8290a3]">Contrast</div><div className="font-mono text-[11px] text-white">{intelligenceReport.frameDna.contrast.toFixed(3)}</div></div>
                        <div className="rounded bg-[#10151c] p-2"><div className="text-[9px] text-[#8290a3]">Clipped</div><div className="font-mono text-[11px] text-white">{intelligenceReport.frameDna.clippedPercent.toFixed(1)}%</div></div>
                      </div>
                    )}
                    {intelligenceReport.findings.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#aab8ca]">Review findings</div>
                        {intelligenceReport.findings.slice(0, 8).map(finding => (
                          <div key={finding.id} className="rounded border border-[#303a49] bg-[#10151c] p-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10.5px] font-medium text-white">{finding.title}</span>
                              <span className="text-[9px] uppercase text-[#8fa8c6]">{finding.severity}</span>
                            </div>
                            <p className="mt-1 text-[10px] leading-relaxed text-[#929cab]">{finding.detail}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#aab8ca]">Feature implementation status</div>
                      {intelligenceReport.capabilityStatus.map(item => (
                        <div key={item.name} className="flex items-start gap-2 rounded bg-[#10151c] px-2 py-1.5">
                          <span className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${item.status === "active" ? "bg-[#58c58b]" : item.status === "assistive" ? "bg-[#d5ad59]" : "bg-[#77869b]"}`} />
                          <div className="min-w-0">
                            <div className="text-[10.5px] font-medium text-[#e0e7f0]">{item.name}</div>
                            <div className="text-[9.5px] leading-relaxed text-[#8995a5]">{item.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
                <section className="space-y-3 rounded-md border border-[#303a49] bg-[#171c24] p-3">
                  <div>
                    <h3 className="text-[13px] font-semibold text-white">Precision slip & roll editing</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#929cab]">
                      Slip changes the selected source in/out while keeping its timeline position and duration. Roll moves a shared edit point between adjacent clips while preserving the sequence end.
                    </p>
                  </div>
                  <div className="rounded bg-[#10151c] px-2 py-2">
                    <div className="text-[10px] text-[#929cab]">Selected source range</div>
                    <div className="mt-1 font-mono text-[11px] text-white">
                      {selected ? `${formatTimecode(selected.trimStart, fps)} – ${formatTimecode(selected.trimEnd, fps)}` : "Select a clip"}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => slipSelectedSource(-10)} className="h-8 rounded border border-[#3a4554] bg-[#10151c] text-[10.5px] text-[#dbe6f4] hover:border-[#5798d8] disabled:opacity-40">Slip −10 frames</button>
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => slipSelectedSource(10)} className="h-8 rounded border border-[#3a4554] bg-[#10151c] text-[10.5px] text-[#dbe6f4] hover:border-[#5798d8] disabled:opacity-40">Slip +10 frames</button>
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => rollSelectedEdit(-1)} className="h-8 rounded border border-[#3a4554] bg-[#10151c] text-[10.5px] text-[#dbe6f4] hover:border-[#5798d8] disabled:opacity-40">Roll −1 frame</button>
                    <button type="button" disabled={!selected || isTrackLocked(selected.trackId)} onClick={() => rollSelectedEdit(1)} className="h-8 rounded border border-[#3a4554] bg-[#10151c] text-[10.5px] text-[#dbe6f4] hover:border-[#5798d8] disabled:opacity-40">Roll +1 frame</button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-[#7f8b9d]">Slip is bounded by source duration. Roll is enabled only when a following clip is directly adjacent on the same track; use Undo to reverse any edit.</p>
                </section>

                <section className="space-y-3 rounded-md border border-[#303a49] bg-[#171c24] p-3">
                  <div>
                    <h3 className="text-[13px] font-semibold text-white">Multi-angle program cutting</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#929cab]">
                      Place synchronized camera sources on V2/V3, select an angle and cut it into the V1 program at the playhead. This is a manual angle switch; source synchronization and audio matching remain your responsibility.
                    </p>
                  </div>
                  {selected && selected.trackId !== "V1" ? (
                    <>
                      <div className="flex items-center justify-between rounded bg-[#10151c] px-2 py-2 text-[10.5px]">
                        <span className="text-[#929cab]">Selected angle</span>
                        <span className="max-w-[65%] truncate font-medium text-white">{selected.name} · {selected.trackId}</span>
                      </div>
                      <button
                        type="button"
                        disabled={isTrackLocked("V1") || isTrackLocked(selected.trackId) || sequenceTime < selected.startTime || sequenceTime >= selected.startTime + Math.max(0.1, (selected.trimEnd - selected.trimStart) / (selected.speed || 1))}
                        onClick={cutSelectedAngleToProgram}
                        className="h-9 w-full rounded border border-[#3978b7] bg-[#17395b] text-[11.5px] font-semibold text-white hover:bg-[#204b75] disabled:opacity-40"
                      >
                        Cut selected camera to V1 at playhead
                      </button>
                    </>
                  ) : (
                    <p className="rounded bg-[#10151c] px-2 py-2 text-[10.5px] text-[#929cab]">Select a camera clip on V2 or V3 and position the playhead inside it.</p>
                  )}
                </section>

                <section className="space-y-3 rounded-md border border-[#303a49] bg-[#171c24] p-3">
                  <div>
                    <h3 className="text-[13px] font-semibold text-white">Social & delivery reframing</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#929cab]">
                      Creates a centered crop for a delivery ratio. This does not track a face or move the crop automatically; fine-tune X/Y in Effects.
                    </p>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[10.5px] text-[#aab4c2]">Target frame</span>
                    <select
                      value={reframeTarget}
                      onChange={event => setReframeTarget(event.target.value as AspectRatio)}
                      className="h-9 w-full rounded border border-[#3a4554] bg-[#10151c] px-2 text-[11.5px] text-white"
                    >
                      <option value="16:9">16:9 · Widescreen</option>
                      <option value="9:16">9:16 · Vertical</option>
                      <option value="4:5">4:5 · Portrait</option>
                      <option value="1:1">1:1 · Square</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={!selected || !videoRef.current || isTrackLocked(selected.trackId)}
                    onClick={applyCenterCropReframe}
                    className="h-9 w-full rounded border border-[#3a78b7] bg-[#1c3b59] text-[11.5px] font-semibold text-white hover:bg-[#254d73] disabled:opacity-40"
                  >
                    Apply centered crop to selected clip
                  </button>
                </section>

                {sceneAnalysis && sceneAnalysisClipId === selected?.id && sceneAnalysis.samples.length > 0 && (
                  <section className="space-y-2 rounded-md border border-[#303a49] bg-[#171c24] p-3">
                    <h3 className="text-[12px] font-semibold text-white">Shot exposure screening</h3>
                    <p className="text-[10.5px] leading-relaxed text-[#929cab]">Measured from sampled frames. Use the Color scopes and visual review before making grading decisions.</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded bg-[#10151c] p-2">
                        <div className="text-[9px] text-[#7f8b9d]">Average luma</div>
                        <div className="font-mono text-[14px] text-white">
                          {(sceneAnalysis.samples.reduce((sum, sample) => sum + sample.meanLuma, 0) / sceneAnalysis.samples.length * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div className="rounded bg-[#10151c] p-2">
                        <div className="text-[9px] text-[#7f8b9d]">Clipped pixels</div>
                        <div className="font-mono text-[14px] text-white">
                          {(sceneAnalysis.samples.reduce((sum, sample) => sum + sample.clippedPercent, 0) / sceneAnalysis.samples.length).toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                <section className="space-y-2 rounded-md border border-[#303a49] bg-[#171c24] p-3">
                  <h3 className="text-[12px] font-semibold text-white">Professional workflow status</h3>
                  <ul className="space-y-1.5 text-[10.5px] leading-relaxed text-[#aab4c2]">
                    <li>Available here: multitrack editing, multi-point keyframes, precision crop, 31 transitions, 26 animations, 8 masks, LUT import, colour scopes, dynamic captions, 4-bus studio audio mixer, markers, versions, local rendering and DRIX Cloud renders.</li>
                    <li>DRIX Desktop adds local hardware export acceleration, native audio routing, and direct workspace folder sync.</li>
                    <li>Browser scene analysis requires media that permits frame access; cross-origin media without CORS permission cannot be analyzed.</li>
                  </ul>
                </section>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Draggable Horizontal Resize Splitter Bar between Video Monitor and Timeline */}
      {!monitorExpanded && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Drag to resize video preview and timeline height"
          title="Drag up or down to resize Video Preview vs Timeline"
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId);
            timelineResizeDragRef.current = { startY: e.clientY, startH: timelineHeight };
          }}
          onPointerMove={e => {
            const drag = timelineResizeDragRef.current;
            if (!drag) return;
            const deltaY = drag.startY - e.clientY;
            setTimelineHeight(Math.max(130, Math.min(460, Math.round(drag.startH + deltaY))));
          }}
          onPointerUp={e => {
            timelineResizeDragRef.current = null;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          className="group flex h-[6px] shrink-0 cursor-ns-resize items-center justify-center bg-[#111318] hover:bg-[#232833] select-none touch-none"
        >
          <div className="h-[2px] w-14 rounded-full bg-[#363d4b] transition-colors group-hover:bg-[#ed1c2b]" />
        </div>
      )}

      {/* Bottom Multi-Track Timeline Dock (Left Tool Strip + Active Timeline + Right Stereo Meter) */}
      <section
        className={`video-timeline flex shrink-0 gap-[3px] bg-[#111111] px-[3px] pb-[3px] ${
          monitorExpanded ? "hidden" : ""
        }`}
        style={{ height: `${timelineHeight}px` }}
      >
        {/* Left Docked Vertical NLE Tool Strip */}
        <div
          aria-label="Timeline tools"
          className="flex w-8 shrink-0 flex-col items-center gap-1 border border-[#2b2b2b] bg-[#1d1d1d] py-1.5"
        >
          <button
            type="button"
            onClick={() => {
              setActiveTool("select");
              setStatus("Selection tool (V)");
            }}
            title="Selection Tool (V)"
            className={`flex h-6 w-6 items-center justify-center rounded-[2px] cursor-pointer ${
              activeTool === "select"
                ? "text-[#3b9bff]"
                : "text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-white"
            }`}
          >
            <MousePointer2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTool("razor");
              setStatus("Razor tool (C) — click any clip to split at playhead");
            }}
            title="Razor / Split Tool (C)"
            className={`flex h-6 w-6 items-center justify-center rounded-[2px] cursor-pointer ${
              activeTool === "razor"
                ? "text-[#3b9bff]"
                : "text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-white"
            }`}
          >
            <Scissors className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={duplicateSelected}
            disabled={!selected}
            title="Duplicate Selected Clip"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <div className="my-0.5 h-px w-4 bg-[#303030]" />
          <button
            type="button"
            onClick={markInAtPlayhead}
            disabled={!selected}
            title="Mark In (I)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] font-mono text-[11px] font-semibold text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-white disabled:opacity-30 cursor-pointer"
          >
            &#123;
          </button>
          <button
            type="button"
            onClick={markOutAtPlayhead}
            disabled={!selected}
            title="Mark Out (O)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] font-mono text-[11px] font-semibold text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-white disabled:opacity-30 cursor-pointer"
          >
            &#125;
          </button>
          <button
            type="button"
            onClick={addMarkerAtPlayhead}
            disabled={!clips.length}
            title="Add Marker (M)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <Bookmark className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={addCaptionAtPlayhead}
            title="Type / Add Caption Cue (T)"
            className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-[#f0be59] cursor-pointer"
          >
            <Type className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={removeSelected}
            disabled={!selected}
            title="Delete Selected Clip (Del)"
            className="mt-auto flex h-6 w-6 items-center justify-center rounded-[2px] text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-[#ef4444] disabled:opacity-30 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Center Active Timeline Panel (Framed with Precision Blue Active Outline) */}
        <div className="flex min-w-0 flex-1 flex-col border border-[#2d8cff]/75 bg-[#1a1a1a]">
          {/* Slim Sequence Tab Bar */}
          <div className="flex h-6 shrink-0 items-center justify-between gap-2 border-b border-[#2b2b2b] bg-[#212121] px-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-[1px] bg-[#2ec28b]" />
              <span className="text-[11px] font-medium text-[#efefef]">{projectName}</span>
              <span className="hidden text-[10px] text-[#6d6d6d] xl:inline" role="status">
                · {status}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => moveSelected(-1)}
                disabled={!selected}
                title="Nudge Left"
                className="text-[#8a8a8a] hover:text-white disabled:opacity-25 cursor-pointer"
              >
                <MoveLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => moveSelected(1)}
                disabled={!selected}
                title="Nudge Right"
                className="text-[#8a8a8a] hover:text-white disabled:opacity-25 cursor-pointer"
              >
                <MoveRight className="h-3 w-3" />
              </button>
              <div className="h-3 w-px bg-[#333333]" />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTimelineZoom(z => Math.max(1, Number((z - 0.5).toFixed(1))))}
                  className="text-[#8a8a8a] hover:text-white cursor-pointer"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <span className="w-7 text-center font-mono text-[9.5px] text-[#9a9a9a]">
                  {timelineZoom.toFixed(1)}×
                </span>
                <button
                  type="button"
                  onClick={() => setTimelineZoom(z => Math.min(4, Number((z + 0.5).toFixed(1))))}
                  className="text-[#8a8a8a] hover:text-white cursor-pointer"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
              </div>
              <input
                aria-label="Timeline panel height"
                type="range"
                min={130}
                max={460}
                step={10}
                value={timelineHeight}
                onChange={e => setTimelineHeight(Number(e.target.value))}
                className="hidden w-14 accent-[#ed1c2b] lg:block"
                title="Resize timeline height (130px–460px)"
              />
            </div>
          </div>

          {/* Scrollable Multi-Track Body (Proportioned so CC + V3/V2/V1 + A1/A2/A3 ALL FIT AT ONCE) */}
          <div className="flex min-h-0 flex-1 overflow-x-auto overflow-y-auto">
            {/* Track Headers Column */}
            <div className="sticky left-0 z-20 flex w-[144px] shrink-0 flex-col border-r border-[#2b2b2b] bg-[#1d1d1d]">
              {/* Top Timecode + Compact Tool Icons Row (Aligned with Ruler) */}
              <div className="flex h-11 flex-col justify-between border-b border-[#2b2b2b] bg-[#1f1f1f] px-2 py-1">
                <span className="font-mono text-[12px] font-semibold tracking-wider text-[#3b9bff]">
                  {formatTimecode(sequenceTime, fps)}
                </span>
                <div className="flex items-center gap-2 text-[#8c8c8c]">
                  <button
                    type="button"
                    onClick={() => setSnapEnabled(s => !s)}
                    title="Magnetic Snap"
                    className={`cursor-pointer ${snapEnabled ? "text-[#3b9bff]" : "hover:text-white"}`}
                  >
                    <Magnet className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={splitAtPlayhead}
                    disabled={!selected}
                    title="Split at Playhead (C)"
                    className="hover:text-white disabled:opacity-25 cursor-pointer"
                  >
                    <Scissors className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={addMarkerAtPlayhead}
                    disabled={!clips.length}
                    title="Add Marker (M)"
                    className="hover:text-white disabled:opacity-25 cursor-pointer"
                  >
                    <Bookmark className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={addCaptionAtPlayhead}
                    title="Add Subtitle Cue (T)"
                    className="font-mono text-[9.5px] font-semibold hover:text-[#f0be59] cursor-pointer"
                  >
                    CC
                  </button>
                </div>
              </div>

              {/* CC Subtitle Track Header (26px) */}
              <div className="flex h-[26px] items-center justify-between border-b border-[#262626] px-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[9.5px] font-semibold text-[#c0c0c0]">C1</span>
                  <span className="text-[10px] text-[#808080]">Subtitle</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTrackState(s => ({ ...s, ccVisible: !s.ccVisible }))}
                  className="text-[#888888] hover:text-white cursor-pointer"
                >
                  {trackState.ccVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ef4444]" />}
                </button>
              </div>

              {/* V3 Header (28px) */}
              <div className="flex h-[28px] items-center justify-between border-b border-[#262626] px-2">
                <span className="font-mono text-[10px] text-[#969696]">V3</span>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setTrackState(s => ({ ...s, v3Locked: !s.v3Locked }))} className="text-[#787878] hover:text-white cursor-pointer">{trackState.v3Locked ? <Lock className="h-2.5 w-2.5 text-[#3b9bff]" /> : <Unlock className="h-2.5 w-2.5" />}</button>
                  <button type="button" onClick={() => setTrackState(s => ({ ...s, v3Visible: !s.v3Visible }))} className="text-[#787878] hover:text-white cursor-pointer">{trackState.v3Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ef4444]" />}</button>
                </div>
              </div>

              {/* V2 Header (28px) */}
              <div className="flex h-[28px] items-center justify-between border-b border-[#262626] px-2">
                <span className="font-mono text-[10px] text-[#969696]">V2</span>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setTrackState(s => ({ ...s, v2Locked: !s.v2Locked }))} className="text-[#787878] hover:text-white cursor-pointer">{trackState.v2Locked ? <Lock className="h-2.5 w-2.5 text-[#3b9bff]" /> : <Unlock className="h-2.5 w-2.5" />}</button>
                  <button type="button" onClick={() => setTrackState(s => ({ ...s, v2Visible: !s.v2Visible }))} className="text-[#787878] hover:text-white cursor-pointer">{trackState.v2Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ef4444]" />}</button>
                </div>
              </div>

              {/* V1 Primary Header with Mute, Smart Clipper, & Cover Quick Controls (68px) */}
              <div className="flex h-[68px] flex-col justify-between border-b-2 border-[#333333] px-1.5 py-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="flex h-5 items-center rounded-[2px] bg-[#c91522] px-1.5 font-mono text-[9.5px] font-semibold text-white">
                    V1
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setTrackState(s => ({ ...s, v1Locked: !s.v1Locked }))} title="Lock V1" className="text-[#8e8e8e] hover:text-white cursor-pointer">{trackState.v1Locked ? <Lock className="h-3 w-3 text-[#ed1c2b]" /> : <Unlock className="h-3 w-3" />}</button>
                    <button type="button" onClick={() => setTrackState(s => ({ ...s, v1Visible: !s.v1Visible }))} title="Hide V1" className="text-[#8e8e8e] hover:text-white cursor-pointer">{trackState.v1Visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#ef4444]" />}</button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => setTrackState(s => ({ ...s, a1Muted: !s.a1Muted }))}
                    title="Mute Clip Audio"
                    className={`flex h-6 flex-col items-center justify-center rounded-[2px] border text-[8.5px] cursor-pointer ${
                      trackState.a1Muted
                        ? "border-[#ed1c2b] bg-[#29171b] text-white"
                        : "border-[#2e333d] bg-[#1a1d24] text-[#b4bccb] hover:text-white"
                    }`}
                  >
                    {trackState.a1Muted ? <VolumeX className="h-2.5 w-2.5" /> : <Volume2 className="h-2.5 w-2.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={!selected || analyzingAudio}
                    onClick={() => void handleSmartClipper()}
                    title="Smart Clipper (Auto trim pauses)"
                    className="flex h-6 flex-col items-center justify-center rounded-[2px] border border-[#2e333d] bg-[#1a1d24] text-[8.5px] text-[#b4bccb] hover:border-[#ed1c2b] hover:text-white disabled:opacity-35 cursor-pointer"
                  >
                    <Scissors className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverModalOpen(true)}
                    title="Set Video Cover / Thumbnail"
                    className={`flex h-6 items-center justify-center overflow-hidden rounded-[2px] border text-[8.5px] cursor-pointer ${
                      projectCover?.dataUrl
                        ? "border-[#ed1c2b]"
                        : "border-[#2e333d] bg-[#1a1d24] text-[#b4bccb] hover:border-[#ed1c2b] hover:text-white"
                    }`}
                  >
                    {projectCover?.dataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={projectCover.dataUrl} alt="Cover" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-2.5 w-2.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* A1 Primary Audio Header (46px — Immediately Visible Below V1!) */}
              <div className="flex h-[46px] items-center justify-between border-b border-[#262626] px-1.5">
                <div className="flex items-center gap-1">
                  <span className="flex h-7 w-6 items-center justify-center rounded-[1px] bg-[#1e74b8] font-mono text-[9.5px] font-semibold text-white">
                    A1
                  </span>
                  <span className="font-mono text-[9.5px] text-[#9a9a9a]">A1</span>
                </div>
                <div className="flex items-center gap-1 pr-0.5">
                  <button
                    type="button"
                    onClick={() => setTrackState(s => ({ ...s, a1Muted: !s.a1Muted }))}
                    className={`flex h-5 w-5 items-center justify-center rounded-[2px] font-mono text-[9.5px] font-semibold cursor-pointer ${
                      trackState.a1Muted ? "bg-[#3b9bff] text-white" : "text-[#9a9a9a] hover:bg-[#2a2a2a] hover:text-white"
                    }`}
                  >
                    M
                  </button>
                </div>
              </div>

              {/* A2 Music Header (32px) */}
              <div className="flex h-[32px] items-center justify-between border-b border-[#262626] px-2">
                <span className="font-mono text-[10px] text-[#8e8e8e]">A2</span>
                <button
                  type="button"
                  onClick={() => setTrackState(s => ({ ...s, a2Muted: !s.a2Muted }))}
                  className={`flex h-5 w-5 items-center justify-center rounded-[2px] font-mono text-[9.5px] font-semibold cursor-pointer ${
                    trackState.a2Muted ? "bg-[#3b9bff] text-white" : "text-[#8e8e8e] hover:bg-[#2a2a2a] hover:text-white"
                  }`}
                >
                  M
                </button>
              </div>

              {/* A3 Stems Header (26px) */}
              <div className="flex h-[26px] items-center justify-between px-2">
                <span className="font-mono text-[10px] text-[#787878]">A3</span>
                <button
                  type="button"
                  onClick={() => setTrackState(s => ({ ...s, a3Muted: !s.a3Muted }))}
                  className={`flex h-5 w-5 items-center justify-center rounded-[2px] font-mono text-[9.5px] font-semibold cursor-pointer ${
                    trackState.a3Muted ? "bg-[#3b9bff] text-white" : "text-[#787878] hover:bg-[#2a2a2a] hover:text-white"
                  }`}
                >
                  M
                </button>
              </div>
            </div>

            {/* Tracks Surface */}
            <div
              className={`timeline-grid-bg relative flex-1 ${activeTool === "razor" ? "cursor-crosshair" : ""}`}
              style={{ minWidth: `${Math.max(100, timelineZoom * 100)}%` }}
            >
              {/* Broadcast Blue Playhead with Pentagonal Cap */}
              {sequenceDuration > 0 && (
                <div
                  className="pointer-events-none absolute bottom-0 top-0 z-10 w-[1.5px] bg-[#2d8cff]"
                  style={{ left: `${playheadPercent}%` }}
                >
                  <div
                    className="-ml-[5px] mt-[28px] h-3 w-[11px] bg-[#2d8cff]"
                    style={{ clipPath: "polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)" }}
                  />
                </div>
              )}

              {/* Tick-Marked Drag-to-Scrub Timecode Ruler (44px tall, aligned with left timecode header) */}
              <div
                role="slider"
                tabIndex={sequenceDuration > 0 ? 0 : -1}
                aria-label="Timeline playhead"
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={Math.round(sequenceDuration)}
                aria-valuenow={Math.round((playheadPercent / 100) * sequenceDuration)}
                aria-valuetext={formatDuration((playheadPercent / 100) * sequenceDuration)}
                aria-disabled={sequenceDuration <= 0}
                onPointerDown={e => {
                  if (!sequenceDuration) return;
                  scrubbingRulerRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  seekToSequenceTime(ratio * sequenceDuration);
                }}
                onPointerMove={e => {
                  if (!scrubbingRulerRef.current || !sequenceDuration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  seekToSequenceTime(ratio * sequenceDuration);
                }}
                onPointerUp={e => {
                  scrubbingRulerRef.current = false;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onPointerCancel={e => {
                  scrubbingRulerRef.current = false;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onKeyDown={e => {
                  if (!sequenceDuration) return;
                  const current = (playheadPercent / 100) * sequenceDuration;
                  const step = e.shiftKey ? 5 : 1;
                  if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                    e.preventDefault();
                    seekToSequenceTime(Math.max(0, current - step));
                  } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                    e.preventDefault();
                    seekToSequenceTime(Math.min(sequenceDuration, current + step));
                  } else if (e.key === "Home") {
                    e.preventDefault();
                    seekToSequenceTime(0);
                  } else if (e.key === "End") {
                    e.preventDefault();
                    seekToSequenceTime(sequenceDuration);
                  }
                }}
                className="nle-ruler-ticks relative flex h-11 touch-none cursor-ew-resize items-center justify-between border-b border-[#2b2b2b] bg-[#1f1f1f] px-2.5 pb-2 font-mono text-[9.5px] text-[#858585] select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2d8cff] focus-visible:outline-offset-[-2px]"
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i}>{formatTimecode((sequenceDuration / 8) * i, fps)}</span>
                ))}
                {/* Yellow/Green Render Status Line right under ruler */}
                {clips.length > 0 && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#c99b38]" />
                )}
                {markers.map(m => (
                  <span
                    key={m.id}
                    title={`${m.label} (${formatDuration(m.time)})`}
                    className="absolute bottom-1 -translate-x-1/2 text-[#22c55e]"
                    style={{ left: `${sequenceDuration > 0 ? (m.time / sequenceDuration) * 100 : 0}%` }}
                  >
                    <Flag className="h-2.5 w-2.5 fill-current" />
                  </span>
                ))}
              </div>

              {/* CC Subtitle Track (26px, Warm Broadcast Amber Blocks) */}
              <div
                style={{ opacity: trackState.ccVisible ? 1 : 0.35 }}
                className="relative flex h-[26px] items-center border-b border-[#262626] bg-[#171717] px-1"
              >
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
                        className="absolute h-[20px] truncate rounded-[2px] border border-[#f5c969] bg-[#e2aa3b] px-1.5 text-left font-sans text-[10px] font-semibold text-[#151515] hover:bg-[#ebb64b] cursor-pointer"
                      >
                        {cue.text}
                      </button>
                    );
                  })
                ) : (
                  <span className="px-1.5 text-[9.5px] text-[#454545]">Subtitle track</span>
                )}
              </div>

              {/* V3: Top Compositing Layer (28px) */}
              <div
                data-video-track="V3"
                style={{ opacity: trackState.v3Visible ? 1 : 0.42 }}
                className="relative h-[28px] border-b border-[#262626] px-1"
                onDragOver={e => { if (!trackState.v3Locked) e.preventDefault(); }}
                onDrop={e => dropClipOnTrack(e, "V3")}
                aria-label="Video track 3"
              >
                {clips.filter(clip => clip.trackId === "V3").map(clip => {
                  const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
                  const isSel = clip.id === selectedId;
                  return (
                    <div
                      key={clip.id}
                      draggable={!trackState.v3Locked}
                      onClick={() => {
                        setSelectedId(clip.id);
                        if (activeTool === "razor") splitAtPlayhead();
                      }}
                      onMouseDown={e => { if (activeTool !== "razor") startClipMove(e, clip); }}
                      onDragStart={e => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", clip.id); setSelectedId(clip.id); }}
                      style={{ left: `${sequenceDuration > 0 ? clip.startTime / sequenceDuration * 100 : 0}%`, width: `${sequenceDuration > 0 ? Math.max(2, len / sequenceDuration * 100) : 20}%`, top: "2px", position: "absolute" }}
                      className={`relative flex h-[23px] cursor-grab items-center overflow-hidden rounded-[2px] border px-1.5 text-left text-[9.5px] ${isSel ? "border-white ring-1 ring-[#3b9bff]" : "border-[#9982c9]"} bg-[#8572b3] text-[#141414] font-medium`}
                    >
                      <span className="mr-1 rounded-[1px] bg-black/25 px-1 font-mono text-[8px] text-white">fx</span>
                      <span className="truncate">{clip.name}</span>
                      <div onMouseDown={e => startEdgeDrag(e, clip, "trimStart")} data-trim-handle="true" title="Trim In" className="absolute inset-y-0 left-0 w-1 cursor-ew-resize bg-white/15 hover:bg-white" />
                      <div onMouseDown={e => startEdgeDrag(e, clip, "trimEnd")} data-trim-handle="true" title="Trim Out" className="absolute inset-y-0 right-0 w-1 cursor-ew-resize bg-white/15 hover:bg-white" />
                    </div>
                  );
                })}
              </div>

              {/* V2: Secondary Video Layer & Overlays (28px) */}
              <div
                data-video-track="V2"
                style={{ opacity: trackState.v2Visible ? 1 : 0.42 }}
                className="relative h-[28px] border-b border-[#262626] px-1"
                onDragOver={e => { if (!trackState.v2Locked) e.preventDefault(); }}
                onDrop={e => dropClipOnTrack(e, "V2")}
                aria-label="Video track 2"
              >
                {clips.filter(clip => clip.trackId === "V2").map(clip => {
                  const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
                  const isSel = clip.id === selectedId;
                  return (
                    <div
                      key={clip.id}
                      draggable={!trackState.v2Locked}
                      onClick={() => {
                        setSelectedId(clip.id);
                        if (activeTool === "razor") splitAtPlayhead();
                      }}
                      onMouseDown={e => { if (activeTool !== "razor") startClipMove(e, clip); }}
                      onDragStart={e => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", clip.id); setSelectedId(clip.id); }}
                      style={{ left: `${sequenceDuration > 0 ? clip.startTime / sequenceDuration * 100 : 0}%`, width: `${sequenceDuration > 0 ? Math.max(2, len / sequenceDuration * 100) : 20}%`, top: "2px", position: "absolute" }}
                      className={`relative flex h-[23px] cursor-grab items-center overflow-hidden rounded-[2px] border px-1.5 text-left text-[9.5px] ${isSel ? "border-white ring-1 ring-[#3b9bff]" : "border-[#b597e6]"} bg-[#9b84cf] text-[#141414] font-medium`}
                    >
                      <span className="mr-1 rounded-[1px] bg-black/25 px-1 font-mono text-[8px] text-white">fx</span>
                      <span className="truncate">{clip.name}</span>
                      <div onMouseDown={e => startEdgeDrag(e, clip, "trimStart")} data-trim-handle="true" title="Trim In" className="absolute inset-y-0 left-0 w-1 cursor-ew-resize bg-white/15 hover:bg-white" />
                      <div onMouseDown={e => startEdgeDrag(e, clip, "trimEnd")} data-trim-handle="true" title="Trim Out" className="absolute inset-y-0 right-0 w-1 cursor-ew-resize bg-white/15 hover:bg-white" />
                    </div>
                  );
                })}
                {activeOverlay && (
                  <button
                    type="button"
                    onClick={() => setInspectorTab("overlay")}
                    style={{ left: `${sequenceDuration > 0 ? activeOverlay.startTime / sequenceDuration * 100 : 0}%`, width: `${sequenceDuration > 0 ? Math.max(3, (activeOverlay.endTime - activeOverlay.startTime) / sequenceDuration * 100) : 20}%` }}
                    className="absolute top-[2px] flex h-[23px] items-center gap-1 overflow-hidden rounded-[2px] border border-[#f472b6] bg-[#d9468f] px-1.5 text-left text-[9.5px] font-medium text-white"
                  >
                    <ImageIcon className="h-3 w-3 shrink-0" /><span className="truncate">{activeOverlay.name}</span>
                  </button>
                )}
              </div>

              {/* V1: Primary Video Layer — Larger 18px Header + 44px Filmstrip (68px) */}
              <div
                data-video-track="V1"
                style={{ opacity: trackState.v1Visible ? 1 : 0.42 }}
                className="relative h-[68px] border-b-2 border-[#333333] px-1"
                onDragOver={e => { if (!trackState.v1Locked) e.preventDefault(); }}
                onDrop={e => dropClipOnTrack(e, "V1")}
                aria-label="Video track 1"
              >
                {clips.filter(clip => clip.trackId === "V1").map(clip => {
                  const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
                  const pct = sequenceDuration > 0 ? (len / sequenceDuration) * 100 : 20;
                  const isSel = clip.id === selectedId;
                  return (
                    <div
                      key={clip.id}
                      draggable={!trackState.v1Locked}
                      onClick={() => {
                        setSelectedId(clip.id);
                        if (activeTool === "razor") splitAtPlayhead();
                      }}
                      onMouseDown={e => { if (activeTool !== "razor") startClipMove(e, clip); }}
                      onDragStart={e => { if (trackState.v1Locked) { e.preventDefault(); return; } e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", clip.id); setSelectedId(clip.id); }}
                      style={{ left: `${sequenceDuration > 0 ? clip.startTime / sequenceDuration * 100 : 0}%`, width: `${Math.max(2, pct)}%`, top: "2px", position: "absolute" }}
                      aria-label={`Timeline clip ${clip.name}. Drag to another video track to change its layer.`}
                      className={`group flex h-[62px] cursor-grab flex-col overflow-hidden rounded-[2px] border text-left select-none ${isSel ? "border-white" : "border-[#4b7fb3]"}`}
                    >
                      {/* Thin 14px Pro NLE Clip Header Bar */}
                      <div className={`relative z-10 flex h-[18px] shrink-0 items-center justify-between gap-1 px-1.5 text-[10px] font-medium ${isSel ? "bg-[#5a96d6] text-[#0d1117]" : "bg-[#3f72a8] text-[#eef6ff]"}`}>
                        <div className="flex min-w-0 items-center gap-1">
                          <span className="rounded-[1px] bg-[#2e8555] px-0.5 font-mono text-[7.5px] font-bold text-white">fx</span>
                          <span className="truncate">{clip.name}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          {clip.reversed && (
                            <span className="rounded-[1px] bg-[#ed1c2b] px-1 font-mono text-[7px] font-bold text-white">
                              REV
                            </span>
                          )}
                          {clip.transitionIn !== "none" && (
                            <span className="rounded-[1px] bg-[#e2aa3b] px-1 font-mono text-[7.5px] font-bold text-[#141414]">
                              {CAPCUT_TRANSITIONS.find(t => t.id === clip.transitionIn)?.short ?? "TR"}
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Bright Edge-to-Edge Filmstrip Frames + Keyframe Diamond Markers */}
                      <div className="relative flex flex-1 overflow-hidden bg-[#10151b]">
                        {(videoThumbnailCache[`${clip.id}:${clip.trimStart.toFixed(3)}:${clip.trimEnd.toFixed(3)}`] ?? []).map((src, frameIndex) => (
                          <img key={frameIndex} src={src} alt="" draggable={false} className="h-full min-w-0 flex-1 object-cover" />
                        ))}
                        {(clip.keyframes.points ?? []).map(kfPt => {
                          const leftPct = Math.max(2, Math.min(98, (kfPt.time / Math.max(0.1, len)) * 100));
                          return (
                            <span
                              key={kfPt.id}
                              title={`Keyframe @ ${kfPt.time.toFixed(2)}s (${Math.round(kfPt.scale)}%)`}
                              style={{ left: `${leftPct}%` }}
                              className="pointer-events-none absolute bottom-1 z-20 -translate-x-1/2 text-[9px] leading-none text-[#facc15] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                            >
                              ◆
                            </span>
                          );
                        })}
                      </div>
                      <div onMouseDown={e => startEdgeDrag(e, clip, "trimStart")} title="Drag to trim In point" data-trim-handle="true" className="absolute inset-y-0 left-0 z-20 w-1.5 cursor-ew-resize bg-white/10 hover:bg-[#3b9bff]" />
                      <div onMouseDown={e => startEdgeDrag(e, clip, "trimEnd")} title="Drag to trim Out point" data-trim-handle="true" className="absolute inset-y-0 right-0 z-20 w-1.5 cursor-ew-resize bg-white/10 hover:bg-[#3b9bff]" />
                    </div>
                  );
                })}
                {!clips.some(clip => clip.trackId === "V1") && <span className="px-2 text-[10px] leading-[46px] text-[#4c4c4c]">V1 · Drag or double-click media from Project Bin</span>}
              </div>

              {/* A1: Full Vivid Emerald Green Audio Waveform (46px — 100% VISIBLE RIGHT UNDER V1!) */}
              <div className="relative h-[46px] border-b border-[#262626] px-1">
                {clips.length > 0 ? (
                  clips.map(clip => {
                    const len = Math.max(0.1, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
                    const pct = sequenceDuration > 0 ? (len / sequenceDuration) * 100 : 20;
                    const peaks = waveformCache[clip.assetId];
                    const ptsTop = peaks?.map((v, i) =>
                      `${(i / Math.max(1, peaks.length - 1)) * 100},${50 - Math.min(47, v * 0.48)}`
                    ).join(" ") ?? "";
                    const ptsBot = peaks ? [...peaks].reverse().map((v, i) =>
                      `${((peaks.length - 1 - i) / Math.max(1, peaks.length - 1)) * 100},${50 + Math.min(47, v * 0.48)}`
                    ).join(" ") : "";
                    return (
                      <div
                        key={`a1-${clip.id}`}
                        style={{ left: `${sequenceDuration > 0 ? (clip.startTime / sequenceDuration) * 100 : 0}%`, width: `${Math.max(2, pct)}%`, top: "2px", position: "absolute" }}
                        onClick={() => {
                          setSelectedId(clip.id);
                          setInspectorTab("audio");
                        }}
                        className="flex h-[40px] cursor-pointer flex-col overflow-hidden rounded-[2px] border border-[#248f64] bg-[#115037]"
                      >
                        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#47f0a8]/35" />
                        <span className="pointer-events-none absolute left-1 top-0.5 z-10 rounded-[1px] bg-[#d6c940] px-0.5 font-mono text-[7.5px] font-bold text-[#141414]">
                          fx
                        </span>
                        {peaks ? (
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="h-full w-full"
                            aria-label={`Measured audio waveform for ${clip.name}`}
                          >
                            <polygon
                              points={`${ptsTop} ${ptsBot}`}
                              fill={clip.audio.muted || trackState.a1Muted ? "rgba(140,140,140,0.35)" : "#2ee09a"}
                            />
                          </svg>
                        ) : (
                          <div className="flex h-full items-center pl-6 font-mono text-[9px] text-[#7df2c4]">
                            Decoding waveform…
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <span className="px-2 text-[10px] leading-[46px] text-[#454545]">A1 · Audio Waveform</span>
                )}
              </div>

              {/* A2 Music Bed (32px) */}
              <div data-audio-track="A2" onDragOver={e => e.preventDefault()} onDrop={e => dropAudioClipOnTrack(e, "A2")} className="relative h-[32px] border-b border-[#262626] px-1">
                {musicTracks.filter(track => (track.trackId ?? "A2") === "A2").map(track => (
                  <button
                    key={track.id}
                    type="button"
                    draggable
                    onDragStart={e => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", `audio:${track.id}`); }}
                    onClick={() => setInspectorTab("audio")}
                    title={track.name}
                    style={{ left: `${sequenceDuration > 0 ? track.startTime / sequenceDuration * 100 : 0}%`, width: `${sequenceDuration > 0 ? Math.max(3, track.duration / sequenceDuration * 100) : 25}%` }}
                    className={`absolute top-[2px] flex h-[26px] items-center justify-between overflow-hidden rounded-[2px] border border-[#248f64] bg-[#135c3f] px-2 font-mono text-[9.5px] text-[#b9f7dc] ${track.muted || trackState.a2Muted ? "opacity-40" : ""}`}
                  >
                    <span className="truncate">{track.name}</span><span className="ml-2 shrink-0">{Math.round(track.volume * 100)}%</span>
                  </button>
                ))}
              </div>

              {/* A3 Stems (26px) */}
              <div data-audio-track="A3" onDragOver={e => e.preventDefault()} onDrop={e => dropAudioClipOnTrack(e, "A3")} className="relative h-[26px] px-1">
                {musicTracks.filter(track => track.trackId === "A3").map(track => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setInspectorTab("audio")}
                    title={track.name}
                    style={{ left: `${sequenceDuration > 0 ? track.startTime / sequenceDuration * 100 : 0}%`, width: `${sequenceDuration > 0 ? Math.max(3, track.duration / sequenceDuration * 100) : 25}%` }}
                    className={`absolute top-[2px] flex h-[22px] items-center justify-between overflow-hidden rounded-[2px] border border-[#248f64] bg-[#135c3f] px-2 font-mono text-[9.5px] text-[#b9f7dc] ${track.muted || trackState.a3Muted ? "opacity-40" : ""}`}
                  >
                    <span className="truncate">{track.name}</span><span className="ml-2 shrink-0">{Math.round(track.volume * 100)}%</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Docked Full-Height Calibrated Stereo Master Audio Meter (0 to -54 dB + S S) */}
        <div
          aria-label="Master stereo audio meter"
          className="hidden w-12 shrink-0 flex-col border border-[#2b2b2b] bg-[#1a1a1a] px-1.5 py-1.5 sm:flex"
        >
          <div className="flex min-h-0 flex-1 items-stretch gap-1">
            {/* L & R Stereo Meter Bars */}
            <div className="flex flex-1 gap-[2px]">
              {[0, 1].map(ch => {
                const peaks = selected ? waveformCache[selected.assetId] : undefined;
                const idx =
                  peaks && selected && selected.duration > 0
                    ? Math.min(
                        peaks.length - 1,
                        Math.max(0, Math.floor((clipTime / selected.duration) * peaks.length))
                      )
                    : 0;
                const rawLvl =
                  playing && !masterMuted && !trackState.a1Muted && !selected?.audio.muted
                    ? Math.min(100, (peaks?.[idx] ?? 26) * (selected?.audio.volume ?? 1) * (ch === 0 ? 1 : 0.94))
                    : 0;
                return (
                  <div
                    key={ch}
                    className="relative h-full flex-1 overflow-hidden border border-[#262626] bg-[#111111]"
                  >
                    <div
                      className="absolute inset-x-0 bottom-0 transition-all duration-75"
                      style={{
                        height: `${rawLvl}%`,
                        background:
                          "linear-gradient(180deg, #ef4444 0%, #eab308 18%, #22c55e 42%, #16a34a 100%)"
                      }}
                    />
                  </div>
                );
              })}
            </div>
            {/* Calibrated dB Scale */}
            <div className="flex flex-col justify-between py-0.5 text-right font-mono text-[7.5px] leading-none text-[#787878]">
              <span>0</span>
              <span>-6</span>
              <span>-12</span>
              <span>-18</span>
              <span>-24</span>
              <span>-30</span>
              <span>-36</span>
              <span>-42</span>
              <span>-48</span>
              <span>-54</span>
              <span>dB</span>
            </div>
          </div>
          <div className="mt-1 flex items-center justify-around border-t border-[#262626] pt-1 font-mono text-[8.5px] text-[#7a7a7a]">
            <span>S</span>
            <span>S</span>
          </div>
        </div>
      </section>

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
