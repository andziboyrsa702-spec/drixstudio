"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Film,
  FolderPlus,
  Globe,
  ImagePlus,
  LayoutGrid,
  Link2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Sliders,
  Smartphone,
  Square,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  Wifi,
  X
} from "lucide-react";
import { SocialConnectPanel, type ActiveLiveTarget } from "@/components/social-connect-panel";
import { createClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/timecode";
import {
  classifyAudioInputDevice,
  createBroadcastGraphicsPreset,
  createVdoNinjaPair,
  drawBroadcastGraphics,
  isPreferredExternalAudioLabel,
  normalizeWebCameraUrl,
  resolveBroadcastEncoderProfile,
  selectAdaptiveBroadcastPreset,
  stepDownAdaptiveBroadcastPreset,
  type BroadcastEncoderPreset,
  type BroadcastGraphicsConfig,
  type BroadcastNetworkQuality
} from "@/lib/live-broadcast-engine";
import { BroadcastGraphicsPanel } from "@/components/live/broadcast-graphics-panel";
import { drawLiveGraphicTemplate, validateLiveGraphicTemplate, type LiveGraphicCommand } from "@/lib/live-graphic-template";
import {
  EXACT_LIVE_OVERLAY_KEY,
  formatLocalWallClock,
  formatMatchClock,
  parseBroadcastOverlaySlots,
  parseMatchClockToSeconds,
  renderExactHtmlBoxesToCanvas,
  type BroadcastOverlaySlot,
  type ExactLiveOverlayPayload
} from "@/lib/send-to-live-studio";
import { INTRO_H, INTRO_W, renderDrixIntroFrame } from "@/lib/drix-intros-renderer";
import { ReplayBufferPanel } from "@/components/live/replay-buffer-panel";
import { BroadcastAudioProcessingPanel } from "@/components/live/broadcast-audio-processing-panel";
import { ProductionDesk } from "@/components/live/production-desk";
import { keyGreen, type Layer } from "@/lib/live-production";
import { recordingFormat } from "@/lib/production-core";
import { RecordingJournal, readRecording, videoMime } from "@/lib/live-recording-journal";
import { QrCodeSvg } from "@/components/live/qr-code-svg";

type ProjectOption = { id: string; name: string };

type SceneMode =
  | "cam1"
  | "cam2"
  | "cam3"
  | "cam4"
  | "cam5"
  | "cam6"
  | "net"
  | "split2"
  | "quad4"
  | "screen_pip"
  | "slate";

type SlateMode = "starting" | "brb" | "ending" | "image" | "video";

type TransitionType = "cut" | "fade" | "wipe";
type ScenePreset = {
  id: string;
  name: string;
  scene: SceneMode;
  previewScene: SceneMode;
  transition: TransitionType;
  showLowerThird: boolean;
  lowerThirdTitle: string;
  lowerThirdSub: string;
  graphics?: BroadcastGraphicsConfig;
};

type CamSlotIndex = 0 | 1 | 2 | 3 | 4 | 5;
const MAX_FREE_CAMERAS = 6;
const CAM_SCENES: readonly SceneMode[] = ["cam1", "cam2", "cam3", "cam4", "cam5", "cam6"];

type WebCameraEntry = {
  id: string;
  name: string;
  rawUrl: string;
  embedUrl: string;
  kind: "vdo-ninja" | "webrtc-iframe" | "mjpeg" | "hls" | "http-video";
  assignedSlot: CamSlotIndex | null;
  capturedLive: boolean;
  warning?: string;
};

type LiveMediaItem = {
  id: string;
  name: string;
  kind: "video" | "image";
  url: string;
  loop: boolean;
  persisted?: boolean;
};

const MEDIA_LIBRARY_STORAGE_KEY = "drix-live-media-library-v1";
const WEB_CAMERAS_STORAGE_KEY = "drix-live-web-cameras-v1";

type FullscreenTarget =
  | { mode: "grid" }
  | { mode: "preview" }
  | { mode: "program" }
  | { mode: "scene"; scene: SceneMode };

const ALL_SCENES: ReadonlyArray<{ id: SceneMode; label: string; short: string }> = [
  { id: "cam1", label: "CAM 1", short: "CAM 1" },
  { id: "cam2", label: "CAM 2", short: "CAM 2" },
  { id: "cam3", label: "CAM 3", short: "CAM 3" },
  { id: "cam4", label: "CAM 4", short: "CAM 4" },
  { id: "cam5", label: "CAM 5", short: "CAM 5" },
  { id: "cam6", label: "CAM 6", short: "CAM 6" },
  { id: "split2", label: "2-UP", short: "2-UP" },
  { id: "quad4", label: "4-QUAD", short: "4-QUAD" },
  { id: "screen_pip", label: "SCR+PIP", short: "SCR+PIP" },
  { id: "slate", label: "MEDIA", short: "MEDIA" }
];

const SLATE_PRESET_COPY: Record<Exclude<SlateMode, "image" | "video">, { title: string; subtitle: string; accent: string }> = {
  starting: { title: "STARTING SOON", subtitle: "Live broadcast begins shortly", accent: "#ed1c2b" },
  brb: { title: "BE RIGHT BACK", subtitle: "We'll be back live in a moment", accent: "#f59e0b" },
  ending: { title: "THANKS FOR WATCHING", subtitle: "Stream ending · See you next time", accent: "#ff3746" }
};

const SETTINGS_STORAGE_KEY = "drix-live-studio-settings-v1";

function isNonRetryableRtmpError(message: string, httpStatus?: number): boolean {
  if (httpStatus === 400 || httpStatus === 401 || httpStatus === 403) return true;
  return /401|403|unauthorized|invalid|rejected|stream key|error opening output|connection refused|econnrefused|enotfound|eai_again|cert|tls|ssl|handshake|enoent|ffmpeg.*not found|live streaming.*not enabled|could not reach streaming server|session expired|session not found|already stopped|stopped cleanly/i.test(
    message
  );
}

function classifyCameraDevice(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("ndi")) return "NDI Virtual";
  if (l.includes("droidcam") || l.includes("iriun") || l.includes("epoccam") || l.includes("camo")) {
    return "Mobile / Phone Cam";
  }
  if (l.includes("virtual") || l.includes("snap")) return "Virtual Camera";
  if (l.includes("cam link") || l.includes("elgato") || l.includes("capture") || l.includes("hdmi") || l.includes("blackmagic") || l.includes("magewell")) {
    return "USB Capture Card";
  }
  if (l.includes("integrated") || l.includes("facetime") || l.includes("built-in") || l.includes("hd user")) {
    return "Built-in Laptop";
  }
  return "USB / External Cam";
}

export function LiveStudioClient({
  projects,
  initialProjectId,
  userId,
  planTier = "starter",
  isSubscribed = false,
  maxLiveCameras = 2,
  maxRtmpDestinations = 1
}: {
  projects: ProjectOption[];
  initialProjectId?: string;
  userId: string;
  planTier?: "starter" | "creator" | "professional" | "studio";
  isSubscribed?: boolean;
  maxLiveCameras?: number;
  maxRtmpDestinations?: number;
}) {
  const planCameraLimit = Math.max(1, Math.min(12, Math.round(maxLiveCameras || MAX_FREE_CAMERAS)));
  const planRtmpLimit = Math.max(1, Math.min(8, Math.round(maxRtmpDestinations || 1)));
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [visibleCamCount, setVisibleCamCount] = useState<number>(Math.min(4, planCameraLimit));
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(false);
  const [camDeviceIds, setCamDeviceIds] = useState<string[]>(["", "", "", "", "", ""]);
  const [camLive, setCamLive] = useState<boolean[]>([false, false, false, false, false, false]);
  const [screenLive, setScreenLive] = useState(false);

  // Network / IP / VDO.Ninja / Mobile / RTSP / NDI Stream + Multi Web Cameras
  const [netUrl, setNetUrl] = useState("");
  const [netCameraName, setNetCameraName] = useState("");
  const [netAssignSlot, setNetAssignSlot] = useState<CamSlotIndex | "none">("none");
  const [webCameras, setWebCameras] = useState<WebCameraEntry[]>([]);
  const [webCamReloadNonce, setWebCamReloadNonce] = useState<Record<string, number>>({});
  const [generatedPhonePair, setGeneratedPhonePair] = useState<{ streamId: string; pushUrl: string; viewUrl: string } | null>(null);
  const [copiedPushUrl, setCopiedPushUrl] = useState(false);
  const [netEmbedUrl, setNetEmbedUrl] = useState("");
  const [netMode, setNetMode] = useState<"off" | "mjpeg" | "video" | "iframe">("off");
  const [netInfo, setNetInfo] = useState<string>("");
  const [bridgeCmd, setBridgeCmd] = useState<string>("");
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Named Media Library (MP4/WebM Videos & Pictures ready for Live)
  const [mediaLibrary, setMediaLibrary] = useState<LiveMediaItem[]>([]);
  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);
  const [mediaVolume, setMediaVolume] = useState<number>(1.0);
  const [mediaMuted, setMediaMuted] = useState<boolean>(false);
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaGainRef = useRef<GainNode | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const mediaVideoBoundRef = useRef<HTMLVideoElement | null>(null);
  const webCamStreamsRef = useRef<Record<string, MediaStream | null>>({});
  const webCamSlotRef = useRef<(WebCameraEntry | null)[]>([null, null, null, null, null, null]);
  const webCamImgRefs = useRef<Record<string, HTMLImageElement | null>>({});
  const webCamVideoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const mediaItemImgRefs = useRef<Record<string, HTMLImageElement | null>>({});
  const mediaItemVideoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const mediaLibraryRef = useRef<LiveMediaItem[]>(mediaLibrary);
  const activeMediaIdRef = useRef<string | null>(activeMediaId);
  mediaLibraryRef.current = mediaLibrary;
  activeMediaIdRef.current = activeMediaId;
  // Keep fast slot lookup for canvas compositor (supports 6 main camera slots)
  webCamSlotRef.current = [0, 1, 2, 3, 4, 5].map(slot => webCameras.find(c => c.assignedSlot === slot) ?? null);

  // Audio Mixer
  const [micId, setMicId] = useState("");
  const [micLive, setMicLive] = useState(false);
  const [micConnecting, setMicConnecting] = useState(false);
  const [micFeedback, setMicFeedback] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [micGain, setMicGain] = useState(1.0);
  const [micPan, setMicPan] = useState(0);
  const [peakLevel, setPeakLevel] = useState(0);
  const [micPeakDb, setMicPeakDb] = useState(-60);
  const [clipping, setClipping] = useState(false);
  const [masterGain, setMasterGain] = useState(1);
  const [masterMuted, setMasterMuted] = useState(false);
  const [monitorEnabled, setMonitorEnabled] = useState(false);
  const [compressorThreshold, setCompressorThreshold] = useState(-3);
  const [compressorRatio, setCompressorRatio] = useState(3);
  const [highPassEnabled, setHighPassEnabled] = useState(true);
  // External Console / DAW / Loopback Feed (Behringer X-AIR, X32, REAPER, VB-Cable, Voicemeeter, Dante, App/System Audio)
  const [extAudioDeviceId, setExtAudioDeviceId] = useState("");
  const [extAudioLive, setExtAudioLive] = useState(false);
  const [extAudioConnecting, setExtAudioConnecting] = useState(false);
  const [extAudioFeedback, setExtAudioFeedback] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [extAudioSourceLabel, setExtAudioSourceLabel] = useState("");
  const [extAudioSourceKind, setExtAudioSourceKind] = useState<"device" | "system" | null>(null);
  const [extAudioMuted, setExtAudioMuted] = useState(false);
  const [extAudioGain, setExtAudioGain] = useState(1.0);
  const [extAudioDelayMs, setExtAudioDelayMs] = useState(0);
  const [extAudioBypassMaster, setExtAudioBypassMaster] = useState(true);
  const [extAudioPeakL, setExtAudioPeakL] = useState(0);
  const [extAudioPeakR, setExtAudioPeakR] = useState(0);
  const [extAudioPeakDb, setExtAudioPeakDb] = useState(-60);
  const [showExtAudioGuide, setShowExtAudioGuide] = useState(false);

  // Switcher & Graphics (DRIX Dual-Bus PVW -> PGM + Broadcast Bitrate/FPS)
  const [productionOpen,setProductionOpen]=useState(false);
  const [micDelayMs,setMicDelayMs]=useState(0);
  const [recordTrim,setRecordTrim]=useState(1);
  const [monitorTrim,setMonitorTrim]=useState(.65);
  const [minusMic,setMinusMic]=useState(false);
  const [productionLayers,setProductionLayers]=useState<Layer[]|null>(null);
  const [manualCaption,setManualCaption]=useState("");
  const [replayOnAir,setReplayOnAir]=useState(false);
  const replayRef=useRef<{video:HTMLVideoElement;url:string}|null>(null);
  const layerRef=useRef<Layer[]|null>(null);
  layerRef.current=productionLayers;
  const captionRef=useRef("");captionRef.current=manualCaption;
  const [manualQuality,setManualQuality]=useState(false);
  const manualQualityRef=useRef(false);manualQualityRef.current=manualQuality;
  const [scene, setScene] = useState<SceneMode>("cam1");
  const [previewScene, setPreviewScene] = useState<SceneMode>("cam2");
  const [scenePresets, setScenePresets] = useState<ScenePreset[]>([]);
  const [scenePresetName, setScenePresetName] = useState("");
  const [selectedScenePresetId, setSelectedScenePresetId] = useState("");
  const [transition, setTransition] = useState<TransitionType>("cut");
  const [transitionDurationMs, setTransitionDurationMs] = useState<number>(350);
  const [ftbActive, setFtbActive] = useState(false);
  const [ftbMuteAudio, setFtbMuteAudio] = useState(false);
  const [streamTitleForRemote, setStreamTitleForRemote] = useState("DRIX STUDIO Live");
  // Media / Slate / Video Clip Source
  const [slateMode, setSlateMode] = useState<SlateMode>("starting");
  const [slateTitle, setSlateTitle] = useState("STARTING SOON");
  const [slateSubtitle, setSlateSubtitle] = useState("Live broadcast begins shortly");
  const [slateCountdownSec, setSlateCountdownSec] = useState(300);
  const [slateCountdownRunning, setSlateCountdownRunning] = useState(false);
  const [slateImageUrl, setSlateImageUrl] = useState<string | null>(null);
  const [slateVideoUrl, setSlateVideoUrl] = useState<string | null>(null);
  const [slateMediaName, setSlateMediaName] = useState("");
  // Combined Program Master L/R output meter
  const [masterOutPeakL, setMasterOutPeakL] = useState(0);
  const [masterOutPeakR, setMasterOutPeakR] = useState(0);
  const [masterOutDb, setMasterOutDb] = useState(-60);
  const [masterOutClip, setMasterOutClip] = useState(false);
  // Mobile Remote pairing (one-time 8-char code + explicit host approval)
  const [remoteRoomId, setRemoteRoomId] = useState("");
  const [remoteCode, setRemoteCode] = useState("");
  const [remoteCodeConsumed, setRemoteCodeConsumed] = useState(false);
  const [remoteUrl, setRemoteUrl] = useState("");
  const [remoteOriginUrl, setRemoteOriginUrl] = useState("");
  const [remoteSecret, setRemoteSecret] = useState("");
  const [remoteDevices, setRemoteDevices] = useState<Array<{ id: string; label: string; status: "pending" | "approved" | "revoked"; requestedAt: number; lastSeenAt: number;operatorRole?:"director"|"audio"|"observer"|"full" }>>([]);
  const [remoteDecisionBusyId, setRemoteDecisionBusyId] = useState<string | null>(null);
  const [remoteActionError, setRemoteActionError] = useState("");
  const [remoteMobileConnected, setRemoteMobileConnected] = useState(false);
  const [showRemoteModal, setShowRemoteModal] = useState(false);
  const [copiedRemoteUrl, setCopiedRemoteUrl] = useState(false);
  const [encoderPreset, setEncoderPreset] = useState<BroadcastEncoderPreset>("hd-720p30-eco");
  const encoderPresetRef = useRef<BroadcastEncoderPreset>("hd-720p30-eco");
  useEffect(() => {
    encoderPresetRef.current = encoderPreset;
  }, [encoderPreset]);
  const [networkProbe, setNetworkProbe] = useState<{
    checking: boolean;
    checkedAt: number | null;
    uploadMbps: number | null;
    rttMs: number | null;
    source: "origin-up" | "cloudflare-up" | "rtt-only" | "navigator-hint" | "safe-fallback" | null;
    quality: BroadcastNetworkQuality | null;
    reason: string;
  }>({
    checking: false,
    checkedAt: null,
    uploadMbps: null,
    rttMs: null,
    source: null,
    quality: null,
    reason: ""
  });
  const networkProbeInFlightRef = useRef<Promise<{ preset: BroadcastEncoderPreset; uploadMbps: number | null; rttMs: number | null; reason: string }> | null>(null);
  const [liveTelemetry, setLiveTelemetry] = useState<{
    fps: number;
    bitrateKbps: number;
    targetBitrateKbps: number;
    uptimeSec: number;
    transport: "desktop" | "web" | null;
    encoderLabel: string;
    encodingMode: "single" | "tee" | "multi" | null;
    droppedChunks: number;
  }>({
    fps: 0,
    bitrateKbps: 0,
    targetBitrateKbps: 0,
    uptimeSec: 0,
    transport: null,
    encoderLabel: "",
    encodingMode: null,
    droppedChunks: 0
  });
  const webRtmpSessionIdRef = useRef<string | null>(null);
  const webRtmpTokenRef = useRef<string | null>(null);
  const webRtmpAbortedRef = useRef(false);
  const webRtmpAbortControllerRef = useRef<AbortController | null>(null);
  const webRtmpPendingChunksRef = useRef(0);
  const webRtmpPollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const liveScenePresetsCloudMissingRef = useRef(false);
  const rtmpOutputStartingRef = useRef(false);
  const [graphics, setGraphics] = useState<BroadcastGraphicsConfig>(() => ({ ...createBroadcastGraphicsPreset("news"), enabled: false }));
  const [programGraphics, setProgramGraphics] = useState<BroadcastGraphicsConfig>(() => ({ ...createBroadcastGraphicsPreset("news"), enabled: false }));
  const [customGraphicPreview, setCustomGraphicPreview] = useState<LiveGraphicCommand | null>(null);
  const [customGraphicProgram, setCustomGraphicProgram] = useState<LiveGraphicCommand | null>(null);
  const [exactOverlayPreview, setExactOverlayPreview] = useState<ExactLiveOverlayPayload | null>(null);
  const [exactOverlayProgram, setExactOverlayProgram] = useState<{ active: boolean; overlay: ExactLiveOverlayPayload } | null>(null);
  // Live Broadcast Overlay runtime controls (match clock, scoreboard, ticker, wall clock & live text editor)
  const [overlaySlots, setOverlaySlots] = useState<BroadcastOverlaySlot[]>([]);
  const [overlayTextOverrides, setOverlayTextOverrides] = useState<Record<number, string>>({});
  const [overlayClockRunning, setOverlayClockRunning] = useState(false);
  const [overlayClockDisplaySec, setOverlayClockDisplaySec] = useState(0);
  const [overlayAddedTime, setOverlayAddedTime] = useState("");
  const [overlayTickerRunning, setOverlayTickerRunning] = useState(true);
  const [overlayLiveWallClock, setOverlayLiveWallClock] = useState(true);
  const [overlayEditOpen, setOverlayEditOpen] = useState(false);
  const overlayTextOverridesRef = useRef<Record<number, string>>({});
  const overlayClockRunningRef = useRef(false);
  const overlayClockBaseSecRef = useRef(0);
  const overlayClockAnchorMsRef = useRef(0);
  const overlayAddedTimeRef = useRef("");
  const overlayTickerRunningRef = useRef(true);
  const overlayLiveWallClockRef = useRef(true);
  const overlayTickerStartMsRef = useRef(0);
  useEffect(() => { overlayTextOverridesRef.current = overlayTextOverrides; }, [overlayTextOverrides]);
  useEffect(() => { overlayClockRunningRef.current = overlayClockRunning; }, [overlayClockRunning]);
  useEffect(() => { overlayAddedTimeRef.current = overlayAddedTime; }, [overlayAddedTime]);
  useEffect(() => { overlayTickerRunningRef.current = overlayTickerRunning; }, [overlayTickerRunning]);
  useEffect(() => { overlayLiveWallClockRef.current = overlayLiveWallClock; }, [overlayLiveWallClock]);

  const getCurrentMatchClockSec = useCallback((nowMs?: number): number => {
    const base = overlayClockBaseSecRef.current;
    if (!overlayClockRunningRef.current) return base;
    const t = nowMs ?? performance.now();
    return base + Math.max(0, (t - overlayClockAnchorMsRef.current) / 1000);
  }, []);

  const setMatchClockSeconds = useCallback((nextSec: number, keepRunning?: boolean) => {
    const clamped = Math.max(0, Math.floor(Number.isFinite(nextSec) ? nextSec : 0));
    overlayClockBaseSecRef.current = clamped;
    overlayClockAnchorMsRef.current = performance.now();
    setOverlayClockDisplaySec(clamped);
    if (keepRunning !== undefined) {
      overlayClockRunningRef.current = keepRunning;
      setOverlayClockRunning(keepRunning);
    }
  }, []);

  const toggleMatchClockRunning = useCallback(() => {
    const nowMs = performance.now();
    if (overlayClockRunningRef.current) {
      const current = getCurrentMatchClockSec(nowMs);
      overlayClockBaseSecRef.current = current;
      overlayClockRunningRef.current = false;
      setOverlayClockDisplaySec(Math.floor(current));
      setOverlayClockRunning(false);
    } else {
      overlayClockAnchorMsRef.current = nowMs;
      overlayClockRunningRef.current = true;
      setOverlayClockRunning(true);
    }
  }, [getCurrentMatchClockSec]);

  // Keep UI readout in sync with live ticking clock (1 Hz only while running — zero 60fps re-renders).
  useEffect(() => {
    if (!overlayClockRunning) return;
    const id = setInterval(() => {
      setOverlayClockDisplaySec(Math.floor(getCurrentMatchClockSec()));
    }, 500);
    return () => clearInterval(id);
  }, [overlayClockRunning, getCurrentMatchClockSec]);
  const [recFps, setRecFps] = useState<30 | 60>(30);
  const [recBitrateMbps, setRecBitrateMbps] = useState<4 | 8 | 14>(8);
  const [showLowerThird, setShowLowerThird] = useState(false);
  const [lowerThirdTitle, setLowerThirdTitle] = useState("DRIX STUDIO LIVE");
  const [lowerThirdSub, setLowerThirdSub] = useState("Multi-Camera Broadcast Feed");

  // Recording & Project Save
  const [recording, setRecording] = useState(false);
  const [rtmpOutputUrl, setRtmpOutputUrl] = useState("");
  const [rtmpOutputUrl2, setRtmpOutputUrl2] = useState("");
  const [rtmpOutputUrl3, setRtmpOutputUrl3] = useState("");
  const [showAdvancedRtmp, setShowAdvancedRtmp] = useState(false);
  const [activeControlTab, setActiveControlTab] = useState<"multiview" | "audio" | "media" | "graphics">("multiview");
  const [studioView, setStudioView] = useState<"operate" | "stream" | "cameras" | "audio" | "graphics" | "media">("operate");
  const operateMode = studioView === "operate";
  const [operateDspOpen, setOperateDspOpen] = useState(false);
  const [confirmEndLive, setConfirmEndLive] = useState(false);
  const operateModeRef = useRef(true);
  operateModeRef.current = operateMode;
  const prevRtmpLiveForOperateRef = useRef(false);
  const operateStripCanvasRefs = useRef<Partial<Record<SceneMode, HTMLCanvasElement | null>>>({});
  const operateOverlayTileCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const operateStripLastTickRef = useRef(0);
  useEffect(() => {
    if (!confirmEndLive) return;
    const t = setTimeout(() => setConfirmEndLive(false), 3500);
    return () => clearTimeout(t);
  }, [confirmEndLive]);
  useEffect(() => {
    if (!operateDspOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOperateDspOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [operateDspOpen]);
  const [rtmpDestinationStatuses, setRtmpDestinationStatuses] = useState<Record<string, { state: string; detail: string }>>({});
  const [rtmpOutputLive, setRtmpOutputLive] = useState(false);
  const [rtmpOutputStarting, setRtmpOutputStarting] = useState(false);
  const [rtmpConnectionState, setRtmpConnectionState] = useState("standby");
  const [rtmpConnectionDetail, setRtmpConnectionDetail] = useState("");
  const [ndiSourceName, setNdiSourceName] = useState("DRIX STUDIO Program");
  const [ndiOutputLive, setNdiOutputLive] = useState(false);
  const [ndiOutputStarting, setNdiOutputStarting] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [targetProjectId, setTargetProjectId] = useState(projects.find(p=>p.id===initialProjectId)?.id ?? projects[0]?.id ?? "");
  const [savingToProject, setSavingToProject] = useState(false);
  const [status, setStatus] = useState("Click Scan Cameras & Mics to detect built-in webcams, USB capture cards, virtual cameras, and microphones.");

  // Refs
  const keyCanvasRef=useRef<HTMLCanvasElement|null>(null);
  const programCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const multiviewCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([null, null, null, null, null, null]);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const camVideoRefs = useRef<(HTMLVideoElement | null)[]>([null, null, null, null, null, null]);
  const camStreamRefs = useRef<(MediaStream | null)[]>([null, null, null, null, null, null]);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const netImgRef = useRef<HTMLImageElement | null>(null);
  const netVideoRef = useRef<HTMLVideoElement | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micSyncRef=useRef<DelayNode|null>(null);
  const recordBusRef=useRef<MediaStreamAudioDestinationNode|null>(null);
  const recordGainRef=useRef<GainNode|null>(null);
  const programMuteRef=useRef<GainNode|null>(null);
  const minusBusRef=useRef<GainNode|null>(null);
  const minusGainRef=useRef<GainNode|null>(null);
  const journalRef=useRef<RecordingJournal|null>(null);
  const recordBusy=useRef(false);
  const audioControlsRef=useRef({micDelayMs,recordTrim,monitorTrim,minusMic,monitorEnabled,masterMuted,masterGain,compressorThreshold,compressorRatio,highPassEnabled});
  audioControlsRef.current={micDelayMs,recordTrim,monitorTrim,minusMic,monitorEnabled,masterMuted,masterGain,compressorThreshold,compressorRatio,highPassEnabled};
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micGainNodeRef = useRef<GainNode | null>(null);
  const micPanNodeRef = useRef<StereoPannerNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const masterCompressorRef = useRef<DynamicsCompressorNode | null>(null);
  const masterHighPassRef = useRef<BiquadFilterNode | null>(null);
  const monitorGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mixDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const masterBusSumRef = useRef<GainNode | null>(null);
  const masterOutSplitterRef = useRef<ChannelSplitterNode | null>(null);
  const masterOutAnalyserLRef = useRef<AnalyserNode | null>(null);
  const masterOutAnalyserRRef = useRef<AnalyserNode | null>(null);
  const slateImgRef = useRef<HTMLImageElement | null>(null);
  const slateVideoRef = useRef<HTMLVideoElement | null>(null);
  const slateFileInputRef = useRef<HTMLInputElement | null>(null);
  const slateModeRef = useRef<SlateMode>(slateMode);
  const slateTitleRef = useRef(slateTitle);
  const slateSubtitleRef = useRef(slateSubtitle);
  const slateCountdownSecRef = useRef(slateCountdownSec);
  const ftbActiveRef = useRef(ftbActive);
  const ftbAlphaRef = useRef(0);
  const transitionDurationMsRef = useRef(transitionDurationMs);
  const settingsHydratedRef = useRef(false);
  slateModeRef.current = slateMode;
  slateTitleRef.current = slateTitle;
  slateSubtitleRef.current = slateSubtitle;
  slateCountdownSecRef.current = slateCountdownSec;
  ftbActiveRef.current = ftbActive;
  transitionDurationMsRef.current = transitionDurationMs;
  const extAudioStreamRef = useRef<MediaStream | null>(null);
  const extAudioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const extAudioGainRef = useRef<GainNode | null>(null);
  const extAudioDelayRef = useRef<DelayNode | null>(null);
  const extAudioSplitterRef = useRef<ChannelSplitterNode | null>(null);
  const extAudioAnalyserLRef = useRef<AnalyserNode | null>(null);
  const extAudioAnalyserRRef = useRef<AnalyserNode | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const rtmpRecorderRef = useRef<MediaRecorder | null>(null);
  const rtmpWriteQueueRef = useRef<Promise<void>>(Promise.resolve());
  const rtmpAutoReconnectEnabledRef = useRef(false);
  const rtmpReconnectAttemptsRef = useRef(0);
  const rtmpReconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rtmpReconnectHandlerRef = useRef<() => void>(() => { });
  const lastRtmpTargetsRef = useRef<Array<{ id: string; url: string }>>([]);
  const lastRtmpAbortErrorRef = useRef<string | null>(null);
  const startRtmpOutputRef = useRef<
    ((isAutomaticRetry?: boolean, overrideTargets?: Array<{ id: string; url: string }>) => Promise<void>) | null
  >(null);
  const audioCarrierNodesRef = useRef<{ osc: OscillatorNode; gain: GainNode } | null>(null);
  const rtmpOutputLiveRef = useRef(false);
  const recordingRef = useRef(false);
  const activeLiveTargetsRef = useRef<ActiveLiveTarget[]>([]);
  const forceDrawRef = useRef<() => void>(() => { });
  const [fullscreenTarget, setFullscreenTarget] = useState<FullscreenTarget | null>(null);
  const fullscreenTargetRef = useRef<FullscreenTarget | null>(null);
  const fullscreenOverlayRef = useRef<HTMLDivElement | null>(null);
  const fsSingleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fsGridCanvasRefs = useRef<Partial<Record<SceneMode, HTMLCanvasElement | null>>>({});
  fullscreenTargetRef.current = fullscreenTarget;
  rtmpOutputLiveRef.current = rtmpOutputLive;
  recordingRef.current = recording;
  useEffect(() => {
    if (rtmpOutputLive && !prevRtmpLiveForOperateRef.current) {
      setStudioView("operate");
    }
    prevRtmpLiveForOperateRef.current = rtmpOutputLive;
  }, [rtmpOutputLive]);

  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeAlphaRef = useRef(1);
  const wipeProgressRef = useRef(1);
  const wipeSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const graphicsRef = useRef(graphics);
  const programGraphicsRef = useRef(programGraphics);
  const customGraphicPreviewRef = useRef<LiveGraphicCommand | null>(null);
  const customGraphicProgramRef = useRef<LiveGraphicCommand | null>(null);
  const exactOverlayPreviewRef = useRef<ExactLiveOverlayPayload | null>(null);
  const exactOverlayProgramRef = useRef<{ active: boolean; overlay: ExactLiveOverlayPayload; startedAt: number } | null>(null);
  const exactOverlayPreviewStartRef = useRef<number>(0);
  const exactOverlayImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const exactHtmlCanvasCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const introLiveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fsIntroTileCanvasRef = useRef<HTMLCanvasElement | null>(null);
  graphicsRef.current = graphics;
  programGraphicsRef.current = programGraphics;
  customGraphicPreviewRef.current = customGraphicPreview;
  customGraphicProgramRef.current = customGraphicProgram;
  const sceneRef = useRef<SceneMode>(scene);
  const previewSceneRef = useRef<SceneMode>(previewScene);
  const visibleCamCountRef = useRef<number>(visibleCamCount);
  sceneRef.current = scene;
  previewSceneRef.current = previewScene;
  visibleCamCountRef.current = visibleCamCount;

  // Single-iframe ownership: each VDO.Ninja / WebRTC camera mounts ONCE on the highest-priority
  // visible surface so the phone never negotiates 4-5 duplicate WebRTC PeerConnections at once.
  const activeFullscreenScene: SceneMode | null = fullscreenTarget
    ? fullscreenTarget.mode === "scene"
      ? fullscreenTarget.scene
      : fullscreenTarget.mode === "program"
        ? scene
        : fullscreenTarget.mode === "preview"
          ? previewScene
          : null
    : null;

  const getWebCamSurfaceOwner = (
    cam: WebCameraEntry
  ): "fullscreen-single" | "fullscreen-grid" | "program" | "preview" | "multiview" | "card" => {
    const slot = cam.assignedSlot;
    if (fullscreenTarget) {
      if (fullscreenTarget.mode === "grid") {
        if (slot !== null && slot < visibleCamCount) return "fullscreen-grid";
      } else if (slot !== null && CAM_SCENES[slot] === activeFullscreenScene) {
        return "fullscreen-single";
      }
    }
    if (slot !== null && CAM_SCENES[slot] === scene) return "program";
    if (slot !== null && CAM_SCENES[slot] === previewScene) return "preview";
    if (slot !== null && slot < visibleCamCount) return "multiview";
    return "card";
  };

  const buildWebCamIframeSrc = (cam: WebCameraEntry): string => {
    const nonce = webCamReloadNonce[cam.id] ?? 0;
    if (!nonce) return cam.embedUrl;
    try {
      const url = new URL(cam.embedUrl);
      url.searchParams.set("drixr", String(nonce));
      return url.toString();
    } catch {
      const sep = cam.embedUrl.includes("?") ? "&" : "?";
      return `${cam.embedUrl}${sep}drixr=${nonce}`;
    }
  };

  const reloadWebCamera = (camId: string) => {
    setWebCamReloadNonce(prev => ({ ...prev, [camId]: (prev[camId] ?? 0) + 1 }));
  };
  const showLowerThirdRef = useRef(showLowerThird);
  const lowerThirdTitleRef = useRef(lowerThirdTitle);
  const lowerThirdSubRef = useRef(lowerThirdSub);
  const netModeRef = useRef(netMode);

  useEffect(() => {
    const applyIncomingTemplate = (template: unknown) => {
      if (!validateLiveGraphicTemplate(template)) {
        setStatus("Rejected an unsupported graphics template package.");
        return;
      }
      const command: LiveGraphicCommand = { active: true, template, changedAt: Date.now() };
      customGraphicPreviewRef.current = command;
      setCustomGraphicPreview(command);
      if (customGraphicProgramRef.current?.active && customGraphicProgramRef.current.template.id === template.id) {
        const liveCmd: LiveGraphicCommand = {
          active: true,
          template,
          changedAt: customGraphicProgramRef.current.changedAt
        };
        customGraphicProgramRef.current = liveCmd;
        setCustomGraphicProgram(liveCmd);
        setStatus(`Live graphic updated on air: ${template.name}.`);
      } else {
        setStatus(`Custom graphic ready in Preview: ${template.name}. Take it to Program when ready.`);
      }
    };
    const acceptHandoff = (raw: string | null) => {
      if (!raw) return;
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !("template" in parsed)) return;
        applyIncomingTemplate((parsed as { template: unknown }).template);
      } catch {
        setStatus("Could not read the incoming graphics template.");
      }
    };
    const drawExactOverlay = (
      ctx: CanvasRenderingContext2D,
      overlay: ExactLiveOverlayPayload | null | undefined,
      w: number,
      h: number
    ): boolean => {
      if (!overlay?.dataUrl) return false;
      const cache = exactOverlayImgCacheRef.current;
      let img = cache.get(overlay.dataUrl);
      if (!img) {
        img = new Image();
        img.src = overlay.dataUrl;
        cache.set(overlay.dataUrl, img);
        return false;
      }
      if (!img.complete || img.naturalWidth <= 0) return false;
      ctx.drawImage(img, 0, 0, w, h);
      return true;
    };
    const applyIncomingExactOverlay = (overlay: unknown) => {
      if (!overlay || typeof overlay !== "object") return;
      const cand = overlay as Partial<ExactLiveOverlayPayload>;
      const hasPng = typeof cand.dataUrl === "string" && cand.dataUrl.startsWith("data:image/png");
      const hasHtml = typeof cand.rawHtml === "string" && cand.rawHtml.trim().length > 0;
      const hasIntro = Boolean(cand.introScene && typeof cand.introScene.index === "number" && cand.introScene.config);
      if (!hasPng && !hasHtml && !hasIntro) return;
      const full: ExactLiveOverlayPayload = {
        id: typeof cand.id === "string" ? cand.id : "exact-overlay",
        name: typeof cand.name === "string" ? cand.name : "Design Overlay",
        dataUrl: hasPng ? cand.dataUrl : undefined,
        rawHtml: hasHtml ? cand.rawHtml : undefined,
        extraCss: typeof cand.extraCss === "string" ? cand.extraCss : undefined,
        background: typeof cand.background === "string" ? cand.background : undefined,
        introScene: hasIntro ? cand.introScene : undefined,
        width: typeof cand.width === "number" ? cand.width : 1920,
        height: typeof cand.height === "number" ? cand.height : 1080,
        transparent: Boolean(cand.transparent),
        nonce: typeof cand.nonce === "number" ? cand.nonce : Date.now()
      };
      exactOverlayPreviewRef.current = full;
      exactOverlayPreviewStartRef.current = performance.now();
      overlayTickerStartMsRef.current = performance.now();
      setExactOverlayPreview(full);
      // Parse live-editable slots (match clock, wall clock, scores, scrolling ticker, text fields)
      const parsedSlots = full.rawHtml ? parseBroadcastOverlaySlots(full.rawHtml) : [];
      setOverlaySlots(parsedSlots);
      setOverlayTextOverrides({});
      overlayTextOverridesRef.current = {};
      setOverlayAddedTime("");
      overlayAddedTimeRef.current = "";
      const clockSlot = parsedSlots.find(s => s.kind === "clock");
      if (clockSlot) {
        const initSec = parseMatchClockToSeconds(clockSlot.text) ?? 0;
        overlayClockBaseSecRef.current = initSec;
        overlayClockAnchorMsRef.current = performance.now();
        overlayClockRunningRef.current = true;
        setOverlayClockDisplaySec(initSec);
        setOverlayClockRunning(true);
      } else {
        overlayClockRunningRef.current = false;
        setOverlayClockRunning(false);
      }
      setOverlayTickerRunning(true);
      overlayTickerRunningRef.current = true;
      setOverlayLiveWallClock(true);
      overlayLiveWallClockRef.current = true;
      // Preload PNG into image cache for instant zero-flicker TAKE TO PGM
      if (full.dataUrl && !exactOverlayImgCacheRef.current.has(full.dataUrl)) {
        const pre = new Image();
        pre.src = full.dataUrl;
        exactOverlayImgCacheRef.current.set(full.dataUrl, pre);
      }
      // Pre-render rawHtml broadcast overlays straight to a cached transparent 1920x1080 Canvas 2D surface
      // so Preview, Program, Recording, RTMP, NDI and All Scenes ALWAYS draw them even without a PNG dataUrl.
      if (full.rawHtml && typeof document !== "undefined") {
        const key = `${full.id}:${full.nonce}`;
        if (!exactHtmlCanvasCacheRef.current.has(key)) {
          const off = document.createElement("canvas");
          off.width = 1920;
          off.height = 1080;
          const octx = off.getContext("2d");
          if (octx && renderExactHtmlBoxesToCanvas(octx, full.rawHtml, 1920, 1080, {
            sourceWidth: full.width,
            sourceHeight: full.height,
            background: full.background,
            transparent: full.transparent
          })) {
            const cache = exactHtmlCanvasCacheRef.current;
            if (cache.size >= 4) {
              const oldest = cache.keys().next().value;
              if (oldest) cache.delete(oldest);
            }
            cache.set(key, off);
          }
        }
      }
      setStatus(
        full.introScene
          ? `Live animated intro ready in Preview & All Scenes: ${full.name}. Click TAKE TO PGM to play on air.`
          : `Overlay ready in Preview & All Scenes: ${full.name}. Click TAKE TO PGM to put it on air.`
      );
    };
    void drawExactOverlay;
    const onStorage = (event: StorageEvent) => {
      if (event.key === "drix_live_graphic_handoff_v1") acceptHandoff(event.newValue);
      if (event.key === EXACT_LIVE_OVERLAY_KEY && event.newValue) {
        try {
          applyIncomingExactOverlay(JSON.parse(event.newValue));
        } catch { /* ignore */ }
      }
    };
    const onHandoff = (event: Event) => {
      const detail = (event as CustomEvent<{ template: unknown }>).detail;
      if (detail?.template) applyIncomingTemplate(detail.template);
    };
    const onExactHandoff = (event: Event) => {
      const detail = (event as CustomEvent<ExactLiveOverlayPayload>).detail;
      if (detail) applyIncomingExactOverlay(detail);
    };
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel("drix-live-graphics");
        channel.onmessage = (event: MessageEvent<{ template?: unknown; kind?: string; overlay?: unknown }>) => {
          if (event.data?.kind === "exact-overlay" && event.data?.overlay) {
            applyIncomingExactOverlay(event.data.overlay);
          } else if (event.data?.template) {
            applyIncomingTemplate(event.data.template);
          }
        };
      } catch {
        channel = null;
      }
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("drix-live-graphic-handoff", onHandoff);
    window.addEventListener("drix-exact-live-overlay", onExactHandoff);
    acceptHandoff(localStorage.getItem("drix_live_graphic_handoff_v1"));
    const savedExact = localStorage.getItem(EXACT_LIVE_OVERLAY_KEY);
    if (savedExact) {
      try {
        applyIncomingExactOverlay(JSON.parse(savedExact));
      } catch { /* ignore */ }
    }
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("drix-live-graphic-handoff", onHandoff);
      window.removeEventListener("drix-exact-live-overlay", onExactHandoff);
      try { channel?.close(); } catch { /* ignore */ }
    };
  }, []);

  useEffect(() => {
    sceneRef.current = scene;
  }, [scene]);
  useEffect(() => {
    showLowerThirdRef.current = showLowerThird;
    lowerThirdTitleRef.current = lowerThirdTitle;
    lowerThirdSubRef.current = lowerThirdSub;
  }, [showLowerThird, lowerThirdTitle, lowerThirdSub]);
  useEffect(() => {
    netModeRef.current = netMode;
  }, [netMode]);

  const scanDevices = useCallback(
    async (requestPermission = false) => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices) {
        setStatus(
          "Camera API unavailable in this context. Open DRIX STUDIO on http://localhost:4000, HTTPS, or the Desktop App."
        );
        return;
      }
      try {
        if (requestPermission && navigator.mediaDevices.getUserMedia) {
          // Unlock OS/browser camera & microphone device labels and real deviceIds
          try {
            const probe = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            probe.getTracks().forEach(t => t.stop());
          } catch {
            try {
              const vProbe = await navigator.mediaDevices.getUserMedia({ video: true });
              vProbe.getTracks().forEach(t => t.stop());
            } catch {
              try {
                const aProbe = await navigator.mediaDevices.getUserMedia({ audio: true });
                aProbe.getTracks().forEach(t => t.stop());
              } catch {
                // proceed to enumerate whatever is visible
              }
            }
          }
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        const vids = devices.filter(d => d.kind === "videoinput");
        const auds = devices.filter(d => d.kind === "audioinput");
        setVideoDevices(vids);
        setAudioDevices(auds);
        setCamDeviceIds(prev => [
          prev[0] || vids[0]?.deviceId || "",
          prev[1] || vids[1]?.deviceId || vids[0]?.deviceId || "",
          prev[2] || vids[2]?.deviceId || "",
          prev[3] || vids[3]?.deviceId || "",
          prev[4] || vids[4]?.deviceId || "",
          prev[5] || vids[5]?.deviceId || ""
        ]);
        const validMicExists = Boolean(micId && auds.some(d => d.deviceId === micId));
        if (!validMicExists && auds[0]?.deviceId) {
          setMicId(auds[0].deviceId);
        } else if (!validMicExists && micId && auds.length === 0) {
          setMicId("");
        }
        // Auto-select the first detected mixer / DAW / loopback / interface — and repair stale saved IDs.
        const validExtExists = Boolean(extAudioDeviceId && auds.some(d => d.deviceId === extAudioDeviceId));
        if (!validExtExists && auds.length > 0) {
          const preferred = auds.find(d => isPreferredExternalAudioLabel(d.label || ""));
          if (preferred?.deviceId) setExtAudioDeviceId(preferred.deviceId);
          else if (auds[0]?.deviceId) setExtAudioDeviceId(auds[0].deviceId);
        } else if (!validExtExists && extAudioDeviceId && auds.length === 0) {
          setExtAudioDeviceId("");
        }
        if (vids.length === 0) {
          setStatus(
            "No camera detected yet. Click 'Scan Cameras & Mics' to grant Windows camera permission, or verify your webcam isn't locked by another app."
          );
        } else {
          const namedCount = vids.filter(v => v.label).length;
          setStatus(
            namedCount > 0
              ? `Ready: detected ${vids.length} camera(s) and ${auds.length} microphone(s). Click CONNECT on CAM 1.`
              : `Detected ${vids.length} camera(s). Click 'Scan Cameras & Mics' or CONNECT to unlock camera names.`
          );
        }
      } catch (err) {
        setStatus(`Device scan error: ${err instanceof Error ? err.message : "Permission denied"}`);
      }
    },
    [micId, extAudioDeviceId]
  );

  useEffect(() => {
    const desktop = (window as Window & {
      drixDesktop?: {
        onRtmpStatus?: (callback: (event: { state: string; detail: string; at?: number } | string) => void) => () => void;
        onRtmpDestinationStatus?: (callback: (event: { id: string; state: string; detail: string }) => void) => () => void;
        onNdiStatus?: (callback: (message: string) => void) => () => void;
      };
    }).drixDesktop;
    const unsubscribeDestinations = desktop?.onRtmpDestinationStatus?.(event => {
      if (event.detail) setRtmpConnectionDetail(event.detail);
      setRtmpDestinationStatuses(current => {
        const next = { ...current, [event.id]: { state: event.state, detail: event.detail } };
        if (event.state === "publishing") {
          rtmpReconnectAttemptsRef.current = 0;
          setRtmpConnectionState("publishing");
        }
        if (["disconnected", "error", "backpressure", "transport-error"].includes(event.state)) {
          setStatus("RTMP " + event.id + ": " + event.detail);
          const expected = Math.max(1, lastRtmpTargetsRef.current.length);
          const terminal = Object.values(next).filter(item => ["disconnected", "error", "stopped"].includes(item.state)).length;
          if (terminal >= expected) {
            if (event.detail) {
              lastRtmpAbortErrorRef.current = event.detail;
              if (isNonRetryableRtmpError(event.detail)) {
                rtmpAutoReconnectEnabledRef.current = false;
              }
            }
            setRtmpOutputLive(false);
            setRtmpConnectionState("error");
            if (rtmpRecorderRef.current?.state === "recording") rtmpRecorderRef.current.stop();
          } else {
            setRtmpConnectionState("degraded");
          }
        }
        return next;
      });
    });
    const unsubscribeNdi = desktop?.onNdiStatus?.(message => {
      if (message.toLowerCase().includes("error") || message.toLowerCase().includes("failed") || message.toLowerCase().includes("exited")) {
        setNdiOutputLive(false);
        setStatus(`NDI: ${message}`);
      }
    });
    const unsubscribe = desktop?.onRtmpStatus?.(event => {
      const state = typeof event === "string" ? "diagnostic" : event.state;
      const detail = typeof event === "string" ? event : event.detail;
      if (state !== "stats" && state !== "diagnostic") setRtmpConnectionState(state || "diagnostic");
      if (detail) setRtmpConnectionDetail(detail);
      if (state === "disconnected" || state === "error") {
        setRtmpOutputLive(false);
        if (rtmpRecorderRef.current?.state === "recording") rtmpRecorderRef.current.stop();
        setStatus(`RTMP disconnected: ${detail || "Publisher process stopped."}`);
        rtmpReconnectHandlerRef.current();
      } else if (state === "connection-error" || state === "transport-error" || state === "backpressure") {
        setStatus(`RTMP ${state}: ${detail}`);
      } else if (state === "publishing") {
        setStatus("RTMP publisher is sending media.");
      }
    });
    return () => { unsubscribe?.(); unsubscribeNdi?.(); unsubscribeDestinations?.(); };
  }, []);

  useEffect(() => {
    if (!ndiOutputLive) return;
    const desktop = (window as Window & {
      drixDesktop?: {
        sendNdiFrame?: (frame: ArrayBuffer, width: number, height: number) => void;
        sendNdiAudio?: (frame: ArrayBuffer, sampleRate: number, channels: number, samples: number) => void;
      };
    }).drixDesktop;
    if (!desktop?.sendNdiFrame) return;
    let active = true;
    let lastFrameAt = 0;
    let animationFrame = 0;
    const sendFrame = (timestamp: number) => {
      if (!active) return;
      if (timestamp - lastFrameAt >= 66) {
        lastFrameAt = timestamp;
        const canvas = programCanvasRef.current;
        const context = canvas?.getContext("2d", { willReadFrequently: true });
        if (canvas && context) {
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
          const frameBuffer = pixels.data.buffer.slice(pixels.data.byteOffset, pixels.data.byteOffset + pixels.data.byteLength) as ArrayBuffer;
          desktop.sendNdiFrame?.(frameBuffer, canvas.width, canvas.height);
        }
      }
      animationFrame = window.requestAnimationFrame(sendFrame);
    };
    animationFrame = window.requestAnimationFrame(sendFrame);

    // Tap the post-master broadcast stream and forward short interleaved float PCM blocks.
    // The zero-gain monitor branch keeps ScriptProcessor callbacks active without audible duplication.
    const ctx = audioCtxRef.current;
    const destination = mixDestRef.current;
    let audioSource: MediaStreamAudioSourceNode | null = null;
    let audioProcessor: ScriptProcessorNode | null = null;
    let silentOutput: GainNode | null = null;
    if (ctx && destination && desktop.sendNdiAudio) {
      audioSource = ctx.createMediaStreamSource(destination.stream);
      audioProcessor = ctx.createScriptProcessor(1024, 2, 2);
      silentOutput = ctx.createGain();
      silentOutput.gain.value = 0;
      audioProcessor.onaudioprocess = event => {
        if (!active) return;
        const input = event.inputBuffer;
        const samples = input.length;
        if (!samples) return;
        const left = input.getChannelData(0);
        const right = input.numberOfChannels > 1 ? input.getChannelData(1) : left;
        const interleaved = new Float32Array(samples * 2);
        for (let i = 0; i < samples; i++) {
          interleaved[i * 2] = left[i];
          interleaved[i * 2 + 1] = right[i];
        }
        const pcmBuffer = interleaved.buffer.slice(0) as ArrayBuffer;
        desktop.sendNdiAudio?.(pcmBuffer, ctx.sampleRate, 2, samples);
      };
      audioSource.connect(audioProcessor);
      audioProcessor.connect(silentOutput);
      silentOutput.connect(ctx.destination);
    }

    return () => {
      active = false;
      window.cancelAnimationFrame(animationFrame);
      if (audioProcessor) {
        audioProcessor.onaudioprocess = null;
        audioProcessor.disconnect();
      }
      audioSource?.disconnect();
      silentOutput?.disconnect();
    };
  }, [ndiOutputLive]);

  useEffect(() => {
    void scanDevices(false);
    const onChange = () => void scanDevices(false);
    navigator.mediaDevices?.addEventListener?.("devicechange", onChange);
    const streams = camStreamRefs.current;
    const webStreams = webCamStreamsRef.current;
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", onChange);
      streams.forEach(s => s?.getTracks().forEach(t => t.stop()));
      Object.values(webStreams).forEach(s => s?.getTracks().forEach(t => t.stop()));
      screenStreamRef.current?.getTracks().forEach(t => t.stop());
      micStreamRef.current?.getTracks().forEach(t => t.stop());
      extAudioStreamRef.current?.getTracks().forEach(track => track.stop());
      if (webRtmpPollTimerRef.current) {
        clearInterval(webRtmpPollTimerRef.current);
        webRtmpPollTimerRef.current = null;
      }
      if(recorderRef.current?.state==="recording")recorderRef.current.stop();
      if(replayRef.current){replayRef.current.video.pause();URL.revokeObjectURL(replayRef.current.url);replayRef.current=null;}
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [scanDevices]);

  // Restore saved camera, external audio (X-AIR/REAPER), encoder, and switcher settings across reloads
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<{
          camDeviceIds: string[];
          micId: string;
          micGain: number;
          micPan: number;
          extAudioDeviceId: string;
          extAudioGain: number;
          extAudioDelayMs: number;
          extAudioBypassMaster: boolean;
          transition: TransitionType;
          transitionDurationMs: number;
          slateMode: SlateMode;
          slateTitle: string;
          slateSubtitle: string;
          recFps: 30 | 60;
          recBitrateMbps: 4 | 8 | 14;
        }>;
        if (Array.isArray(s.camDeviceIds) && s.camDeviceIds.length >= 4) {
          setCamDeviceIds([
            String(s.camDeviceIds[0] || ""),
            String(s.camDeviceIds[1] || ""),
            String(s.camDeviceIds[2] || ""),
            String(s.camDeviceIds[3] || ""),
            String(s.camDeviceIds[4] || ""),
            String(s.camDeviceIds[5] || "")
          ]);
        }
        if (typeof s.micId === "string") setMicId(s.micId);
        if (typeof s.micGain === "number" && Number.isFinite(s.micGain)) setMicGain(s.micGain);
        if (typeof s.micPan === "number" && Number.isFinite(s.micPan)) setMicPan(s.micPan);
        if (typeof s.extAudioDeviceId === "string") setExtAudioDeviceId(s.extAudioDeviceId);
        if (typeof s.extAudioGain === "number" && Number.isFinite(s.extAudioGain)) setExtAudioGain(s.extAudioGain);
        if (typeof s.extAudioDelayMs === "number" && Number.isFinite(s.extAudioDelayMs)) setExtAudioDelayMs(s.extAudioDelayMs);
        if (typeof s.extAudioBypassMaster === "boolean") setExtAudioBypassMaster(s.extAudioBypassMaster);
        if (s.transition === "cut" || s.transition === "fade" || s.transition === "wipe") setTransition(s.transition);
        if (typeof s.transitionDurationMs === "number" && s.transitionDurationMs >= 100 && s.transitionDurationMs <= 2000) {
          setTransitionDurationMs(s.transitionDurationMs);
        }
        if (s.slateMode === "starting" || s.slateMode === "brb" || s.slateMode === "ending") {
          setSlateMode(s.slateMode);
        }
        if (typeof s.slateTitle === "string" && s.slateTitle) setSlateTitle(s.slateTitle);
        if (typeof s.slateSubtitle === "string") setSlateSubtitle(s.slateSubtitle);
        if (s.recFps === 30 || s.recFps === 60) setRecFps(s.recFps);
        if (s.recBitrateMbps === 4 || s.recBitrateMbps === 8 || s.recBitrateMbps === 14) {
          setRecBitrateMbps(s.recBitrateMbps);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      settingsHydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!settingsHydratedRef.current) return;
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          camDeviceIds,
          micId,
          micGain,
          micPan,
          extAudioDeviceId,
          extAudioGain,
          extAudioDelayMs,
          extAudioBypassMaster,
          transition,
          transitionDurationMs,
          slateMode: slateMode === "image" || slateMode === "video" ? "starting" : slateMode,
          slateTitle,
          slateSubtitle,
          recFps,
          recBitrateMbps
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    camDeviceIds,
    extAudioBypassMaster,
    extAudioDelayMs,
    extAudioDeviceId,
    extAudioGain,
    micGain,
    micId,
    micPan,
    recBitrateMbps,
    recFps,
    slateMode,
    slateSubtitle,
    slateTitle,
    transition,
    transitionDurationMs
  ]);

  // Slate countdown timer
  useEffect(() => {
    if (!slateCountdownRunning) return;
    const id = setInterval(() => {
      setSlateCountdownSec(prev => {
        if (prev <= 1) {
          setSlateCountdownRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [slateCountdownRunning]);

  // Restore saved Web Cameras & Picture Media Library
  useEffect(() => {
    try {
      const savedCamsRaw = window.localStorage.getItem(WEB_CAMERAS_STORAGE_KEY);
      if (savedCamsRaw) {
        const parsed = JSON.parse(savedCamsRaw) as WebCameraEntry[];
        if (Array.isArray(parsed)) {
          setWebCameras(parsed.map(c => ({ ...c, capturedLive: false })));
        }
      }
      const savedMediaRaw = window.localStorage.getItem(MEDIA_LIBRARY_STORAGE_KEY);
      if (savedMediaRaw) {
        const parsedMedia = JSON.parse(savedMediaRaw) as LiveMediaItem[];
        if (Array.isArray(parsedMedia)) {
          setMediaLibrary(parsedMedia.filter(m => m && m.kind === "image" && typeof m.url === "string"));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        WEB_CAMERAS_STORAGE_KEY,
        JSON.stringify(webCameras.map(c => ({ ...c, capturedLive: false })))
      );
    } catch {
      // ignore storage errors
    }
  }, [webCameras]);

  useEffect(() => {
    try {
      const persistable = mediaLibrary.filter(m => m.persisted && m.kind === "image" && m.url.startsWith("data:") && m.url.length < 1_500_000);
      window.localStorage.setItem(MEDIA_LIBRARY_STORAGE_KEY, JSON.stringify(persistable));
    } catch {
      // ignore quota errors
    }
  }, [mediaLibrary]);

  useEffect(() => {
    if (mediaGainRef.current) {
      mediaGainRef.current.gain.value = mediaMuted ? 0 : mediaVolume;
    }
  }, [mediaMuted, mediaVolume]);

  // Mute final broadcast bus sum while FTB is active if "Mute on FTB" is checked
  useEffect(() => {
    if (masterBusSumRef.current) {
      masterBusSumRef.current.gain.value = ftbActive && ftbMuteAudio ? 0 : 1;
    }
  }, [ftbActive, ftbMuteAudio]);

  function handleAddCameraSlot() {
    if (visibleCamCount >= planCameraLimit) {
      setShowUpgradeBanner(true);
      setStatus(`Your ${planTier} plan supports up to ${planCameraLimit} camera${planCameraLimit === 1 ? "" : "s"} and ${planRtmpLimit} stream destination${planRtmpLimit === 1 ? "" : "s"}. Upgrade in Billing for more.`);
      return;
    }
    setShowUpgradeBanner(false);
    const nextCount = Math.min(planCameraLimit, visibleCamCount + 1);
    setVisibleCamCount(nextCount);
    setStatus(`Added CAM ${nextCount}. Connect a USB/capture camera or assign a web camera to CAM ${nextCount}.`);
  }

  async function toggleCamera(slot: CamSlotIndex) {
    if (camLive[slot]) {
      camStreamRefs.current[slot]?.getTracks().forEach(t => t.stop());
      camStreamRefs.current[slot] = null;
      setCamLive(prev => prev.map((v, i) => (i === slot ? false : v)));
      setStatus(`CAM ${slot + 1} disconnected.`);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Camera API not available. Ensure you are running on localhost, HTTPS, or DRIX Desktop.");
      return;
    }

    try {
      const devId = camDeviceIds[slot];
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: devId
            ? { deviceId: { ideal: devId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: resolveBroadcastEncoderProfile(encoderPreset).fps } }
            : { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: resolveBroadcastEncoderProfile(encoderPreset).fps } },
          audio: false
        });
      } catch {
        // Automatic universal fallback for built-in laptop cameras / strict drivers
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      camStreamRefs.current[slot] = stream;
      const vid = camVideoRefs.current[slot];
      if (vid) {
        vid.srcObject = stream;
        await vid.play();
      }
      const track=stream.getVideoTracks()[0];
      if(track)track.addEventListener("ended",()=>{
        if(camStreamRefs.current[slot]===stream){
          camStreamRefs.current[slot]=null;setCamLive(old=>old.map((v,i)=>i===slot?false:v));setStatus("CAM "+(slot+1)+" input ended.");
        }
      },{once:true});
      const trackLabel = stream.getVideoTracks()[0]?.label || `Camera ${slot + 1}`;
      const settings = stream.getVideoTracks()[0]?.getSettings?.();
      setCamLive(prev => prev.map((v, i) => (i === slot ? true : v)));
      await scanDevices(false);
      setStatus(
        `CAM ${slot + 1} LIVE: ${trackLabel}${settings?.width ? ` (${settings.width}×${settings.height})` : ""}`
      );
    } catch (err) {
      setStatus(
        `CAM ${slot + 1} error: ${err instanceof Error ? err.message : "Camera busy or Windows privacy permission denied"}`
      );
    }
  }

  async function toggleScreenShare() {
    if (screenLive) {
      screenStreamRef.current?.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
      setScreenLive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: false
      });
      screenStreamRef.current = stream;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
        await screenVideoRef.current.play();
      }
      stream.getVideoTracks()[0].onended = () => setScreenLive(false);
      setScreenLive(true);
      setStatus("Screen / Window capture active.");
    } catch {
      setStatus("Screen capture canceled.");
    }
  }

  async function handleConnectNetworkCamera(customUrl?: string, customName?: string, targetSlot?: CamSlotIndex | "none") {
    const trimmed = (customUrl ?? netUrl).trim();
    if (!trimmed) return;
    setBridgeCmd("");
    setNetInfo("Validating camera stream protocol…");
    try {
      const res = await fetch("/api/live/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed })
      });
      const json = (await res.json()) as {
        protocol?: string;
        embedUrl?: string;
        browserDirect?: boolean;
        warning?: string;
        ffmpegArgs?: string[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        // Client-side fallback validation so VDO.Ninja links still work cleanly
        const localCheck = normalizeWebCameraUrl(trimmed);
        if (!localCheck.ok) {
          setNetInfo(json.error ?? localCheck.error);
          return;
        }
        setNetInfo(localCheck.warning || "Web camera added.");
      } else {
        setNetInfo(json.message ?? "Web camera added.");
      }

      if (Array.isArray(json.ffmpegArgs)) {
        const quotePowerShell = (value: string) => "'" + value.replace(/'/g, "''") + "'";
        setBridgeCmd("& ffmpeg " + json.ffmpegArgs.map(quotePowerShell).join(" "));
        setNetMode("off");
        return;
      }

      const normalized = normalizeWebCameraUrl(trimmed);
      if (!normalized.ok) return;
      if (normalized.kind === "rtsp" || normalized.kind === "ndi") {
        setNetMode("off");
        return;
      }

      // Enforce 6-camera limit on free plan when adding new web cameras
      const totalAssigned = Math.max(visibleCamCount, webCameras.length + 1);
      if (webCameras.length >= planCameraLimit) {
        setShowUpgradeBanner(true);
        setNetInfo(`Your ${planTier} plan supports up to ${planCameraLimit} camera${planCameraLimit === 1 ? "" : "s"}. Upgrade in Billing to add more.`);
        return;
      }

      const chosenSlot = targetSlot !== undefined ? targetSlot : netAssignSlot;
      const autoSlot: CamSlotIndex | null =
        chosenSlot !== "none"
          ? chosenSlot
          : (([0, 1, 2, 3, 4, 5] as CamSlotIndex[]).find(
            s => s < Math.max(visibleCamCount, MAX_FREE_CAMERAS) && !camLive[s] && !webCameras.some(c => c.assignedSlot === s)
          ) ?? null);

      if (autoSlot !== null && autoSlot + 1 > visibleCamCount) {
        setVisibleCamCount(Math.min(MAX_FREE_CAMERAS, autoSlot + 1));
      } else if (totalAssigned > visibleCamCount && visibleCamCount < MAX_FREE_CAMERAS) {
        setVisibleCamCount(Math.min(MAX_FREE_CAMERAS, totalAssigned));
      }

      const newCam: WebCameraEntry = {
        id: `wcam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: (customName ?? netCameraName).trim() || (normalized.kind === "vdo-ninja" ? `VDO Cam ${webCameras.length + 1}` : `Web Cam ${webCameras.length + 1}`),
        rawUrl: trimmed,
        embedUrl: json.embedUrl || normalized.embedUrl,
        kind: normalized.kind,
        assignedSlot: autoSlot,
        capturedLive: false,
        warning: json.warning || normalized.warning
      };

      setWebCameras(prev => {
        const cleared = autoSlot !== null ? prev.map(c => (c.assignedSlot === autoSlot ? { ...c, assignedSlot: null } : c)) : prev;
        return [...cleared, newCam];
      });

      if (newCam.kind === "vdo-ninja" || newCam.kind === "webrtc-iframe") {
        setNetEmbedUrl(newCam.embedUrl);
        setNetMode("iframe");
      } else if (newCam.kind === "mjpeg") {
        setNetEmbedUrl("");
        setNetMode("mjpeg");
      } else {
        setNetEmbedUrl("");
        setNetMode("video");
      }

      setNetUrl("");
      setNetCameraName("");
      if (autoSlot !== null) {
        setCamLive(prev => prev.map((v, i) => (i === autoSlot ? true : v)));
        const targetScene = CAM_SCENES[autoSlot];
        previewSceneRef.current = targetScene;
        setPreviewScene(targetScene);
        forceDrawRef.current();
        setStatus(`Added web camera "${newCam.name}" on CAM ${autoSlot + 1} and queued in Preview.`);
      } else {
        setStatus(`Added web camera "${newCam.name}". Click Preview or Assign CAM 1–6.`);
      }
    } catch {
      setNetInfo("Failed to validate stream URL.");
    }
  }

  function handleGenerateVdoPhoneLink() {
    const pair = createVdoNinjaPair();
    setGeneratedPhonePair(pair);
    void handleConnectNetworkCamera(pair.viewUrl, `Phone Cam ${webCameras.length + 1}`, netAssignSlot);
  }

  function previewWebCamera(cam: WebCameraEntry) {
    // Queue the web camera straight onto the Preview monitor (never shares screen or removes the camera!)
    if (cam.assignedSlot !== null) {
      const targetScene = CAM_SCENES[cam.assignedSlot];
      previewSceneRef.current = targetScene;
      setPreviewScene(targetScene);
      forceDrawRef.current();
      setStatus(`Queued "${cam.name}" (CAM ${cam.assignedSlot + 1}) in Preview.`);
      return;
    }
    const freeSlot = ([0, 1, 2, 3, 4, 5] as CamSlotIndex[]).find(
      s => s < visibleCamCount && !webCameras.some(c => c.assignedSlot === s)
    );
    if (freeSlot !== undefined) {
      assignWebCameraToSlot(cam.id, freeSlot);
      const targetScene = CAM_SCENES[freeSlot];
      previewSceneRef.current = targetScene;
      setPreviewScene(targetScene);
      forceDrawRef.current();
      setStatus(`Queued "${cam.name}" on CAM ${freeSlot + 1} in Preview.`);
    } else {
      setNetEmbedUrl(cam.embedUrl);
      setNetMode(cam.kind === "mjpeg" ? "mjpeg" : cam.kind === "vdo-ninja" || cam.kind === "webrtc-iframe" ? "iframe" : "video");
      previewSceneRef.current = "net";
      setPreviewScene("net");
      forceDrawRef.current();
      setStatus(`Queued "${cam.name}" in Preview.`);
    }
  }

  function assignWebCameraToSlot(camId: string, slot: CamSlotIndex | null) {
    setWebCameras(prev =>
      prev.map(c => {
        if (c.id === camId) return { ...c, assignedSlot: slot };
        if (slot !== null && c.assignedSlot === slot) return { ...c, assignedSlot: null };
        return c;
      })
    );
    if (slot !== null) {
      if (slot + 1 > visibleCamCount) setVisibleCamCount(Math.min(MAX_FREE_CAMERAS, slot + 1));
      setCamLive(prev => prev.map((v, i) => (i === slot ? true : v)));
      forceDrawRef.current();
    }
  }

  function removeWebCamera(camId: string) {
    const stream = webCamStreamsRef.current[camId];
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      delete webCamStreamsRef.current[camId];
    }
    setWebCameras(prev => prev.filter(c => c.id !== camId));
  }

  async function ensureMediaAudioRouted(videoEl: HTMLVideoElement | null) {
    if (!videoEl) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      let ctx = audioCtxRef.current;
      if (!ctx) {
        try {
          ctx = new AC({ sampleRate: 48000 });
        } catch {
          // Fall back to OS/driver native sample rate (e.g. 44.1 kHz Bluetooth / laptop mics).
          ctx = new AC();
        }
      }
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") {
        await Promise.race([ctx.resume(), new Promise<void>(resolve => setTimeout(resolve, 1000))]);
      }
      ensureBroadcastBus(ctx);
      if (mediaVideoBoundRef.current === videoEl) return;
      if (mediaSourceRef.current) {
        try { mediaSourceRef.current.disconnect(); } catch { /* ignore */ }
      }
      const source = ctx.createMediaElementSource(videoEl);
      const gain = mediaGainRef.current ?? ctx.createGain();
      gain.gain.value = mediaMuted ? 0 : mediaVolume;
      source.connect(gain);
      gain.disconnect();
      if (masterBusSumRef.current) gain.connect(masterBusSumRef.current);
      if(minusBusRef.current)gain.connect(minusBusRef.current);
      mediaSourceRef.current = source;
      mediaGainRef.current = gain;
      mediaVideoBoundRef.current = videoEl;
    } catch {
      // Ignore if media element already bound or browser blocked autoplay audio
    }
  }

  async function handleUploadMediaItems(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added: LiveMediaItem[] = [];
    for (const file of Array.from(files)) {
      const isImage = file.type.startsWith("image/");
      const isVideo = file.type.startsWith("video/");
      if (!isImage && !isVideo) continue;
      const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || (isVideo ? "Video Clip" : "Picture");
      if (isImage && file.size < 1_200_000) {
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("read failed"));
            reader.readAsDataURL(file);
          });
          added.push({
            id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: baseName,
            kind: "image",
            url: dataUrl,
            loop: false,
            persisted: true
          });
          continue;
        } catch {
          // fallback to object URL
        }
      }
      const objUrl = URL.createObjectURL(file);
      added.push({
        id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: baseName,
        kind: isVideo ? "video" : "image",
        url: objUrl,
        loop: isVideo,
        persisted: false
      });
    }
    if (added.length === 0) {
      setStatus("Select MP4/WebM videos or JPG/PNG/WebP pictures to add to the Live Media Library.");
      return;
    }
    setMediaLibrary(prev => [...prev, ...added]);
    if (!activeMediaId) setActiveMediaId(added[0].id);
    setStatus(`Added ${added.length} media item${added.length > 1 ? "s" : ""} ready for live broadcast.`);
  }

  function triggerMediaItem(item: LiveMediaItem, target: "program" | "preview") {
    setActiveMediaId(item.id);
    activeMediaIdRef.current = item.id;
    setSlateMode(item.kind);
    slateModeRef.current = item.kind;
    if (item.kind === "video") {
      const vid = mediaItemVideoRefs.current[item.id];
      if (vid) {
        vid.loop = item.loop;
        vid.muted = false;
        void ensureMediaAudioRouted(vid);
        void vid.play().catch(() => { });
      }
    }
    if (target === "program") {
      switchScene("slate");
      setStatus(`LIVE MEDIA: ${item.name}`);
    } else {
      previewSceneRef.current = "slate";
      setPreviewScene("slate");
      forceDrawRef.current();
      setStatus(`QUEUED IN PREVIEW: ${item.name}`);
    }
  }

  const ensureBroadcastBus = useCallback((ctx: AudioContext) => {
    if (!mixDestRef.current) {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = audioControlsRef.current.compressorThreshold;
      compressor.knee.value = 4;
      compressor.ratio.value = audioControlsRef.current.compressorRatio;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.22;
      const masterGainNode = ctx.createGain();
      masterGainNode.gain.value = 1;
      const highPass = ctx.createBiquadFilter();
      highPass.type = "highpass";
      highPass.frequency.value = audioControlsRef.current.highPassEnabled ? 80 : 10;
      highPass.Q.value = 0.707;
      masterGainNode.connect(highPass);
      highPass.connect(compressor);

      // Final post-sum broadcast bus so BOTH processed mic/aux AND Clean Stereo Bypass X-AIR/REAPER
      // flow through the exact same Program Master L/R output meter & clip indicator.
      const busSum = ctx.createGain();
      busSum.gain.value = 1;
      compressor.connect(busSum);

      const monitorGainNode = ctx.createGain();
      monitorGainNode.gain.value = 0;
      const finalGain=ctx.createGain();
      finalGain.gain.value=audioControlsRef.current.masterMuted?0:audioControlsRef.current.masterGain;
      busSum.connect(finalGain);
      finalGain.connect(monitorGainNode);
      programMuteRef.current=finalGain;
      const recordingGain=ctx.createGain(),recordingDest=ctx.createMediaStreamDestination();
      recordingGain.gain.value=audioControlsRef.current.recordTrim;
      finalGain.connect(recordingGain).connect(recordingDest);
      recordGainRef.current=recordingGain;recordBusRef.current=recordingDest;
      const minusBus=ctx.createGain(),minusGain=ctx.createGain();
      minusGain.gain.value=audioControlsRef.current.monitorEnabled&&audioControlsRef.current.minusMic?audioControlsRef.current.monitorTrim:0;
      minusBus.connect(minusGain).connect(ctx.destination);
      minusBusRef.current=minusBus;minusGainRef.current=minusGain;
      monitorGainNode.gain.value=audioControlsRef.current.monitorEnabled&&!audioControlsRef.current.minusMic?audioControlsRef.current.monitorTrim:0;
      monitorGainNode.connect(ctx.destination);

      const splitter = ctx.createChannelSplitter(2);
      const outAnalyserL = ctx.createAnalyser();
      const outAnalyserR = ctx.createAnalyser();
      outAnalyserL.fftSize = 256;
      outAnalyserR.fftSize = 256;
      finalGain.connect(splitter);
      splitter.connect(outAnalyserL, 0);
      splitter.connect(outAnalyserR, 1);

      const destination = ctx.createMediaStreamDestination();
      finalGain.connect(destination);
      // Continuous ultra-quiet non-DC stereo carrier (-86 dB at 200 Hz, connected directly to
      // broadcast destination so neither master mute nor the 80 Hz HPF can silence the audio clock).
      // Guarantees YouTube, Facebook, Twitch & Instagram always receive valid 48 kHz AAC packets.
      try {
        const carrier = ctx.createOscillator();
        carrier.type = "sine";
        carrier.frequency.value = 200;
        const carrierGain = ctx.createGain();
        carrierGain.gain.value = 0.00005;
        carrier.connect(carrierGain);
        carrierGain.connect(destination);
        carrier.start();
        audioCarrierNodesRef.current = { osc: carrier, gain: carrierGain };
      } catch {
        // ignore if unsupported
      }
      masterGainRef.current = masterGainNode;
      masterCompressorRef.current = compressor;
      masterHighPassRef.current = highPass;
      masterBusSumRef.current = busSum;
      masterOutSplitterRef.current = splitter;
      masterOutAnalyserLRef.current = outAnalyserL;
      masterOutAnalyserRRef.current = outAnalyserR;
      monitorGainRef.current = monitorGainNode;
      mixDestRef.current = destination;
    }
    return mixDestRef.current;
  }, []);

  useEffect(() => {
    if(programMuteRef.current)programMuteRef.current.gain.value=masterMuted?0:masterGain;
    if (monitorGainRef.current) monitorGainRef.current.gain.value = monitorEnabled && !minusMic ? monitorTrim : 0;
    if(minusGainRef.current)minusGainRef.current.gain.value=monitorEnabled&&minusMic?monitorTrim:0;
    if(recordGainRef.current)recordGainRef.current.gain.value=recordTrim;
    if(micSyncRef.current)micSyncRef.current.delayTime.setTargetAtTime(micDelayMs/1000,micSyncRef.current.context.currentTime,.01);
    if (masterCompressorRef.current) {
      masterCompressorRef.current.threshold.value = compressorThreshold;
      masterCompressorRef.current.ratio.value = compressorRatio;
    }
    if (masterHighPassRef.current) masterHighPassRef.current.frequency.value = highPassEnabled ? 80 : 10;
  }, [masterGain, masterMuted, monitorEnabled, compressorThreshold, compressorRatio, highPassEnabled,recordTrim,monitorTrim,minusMic,micDelayMs]);

  const disconnectExternalAudio = useCallback(() => {
    try {
      extAudioStreamRef.current?.getTracks().forEach(t => t.stop());
    } catch {
      // ignore
    }
    extAudioStreamRef.current = null;
    try { extAudioSourceRef.current?.disconnect(); } catch { /* ignore */ }
    try { extAudioGainRef.current?.disconnect(); } catch { /* ignore */ }
    try { extAudioDelayRef.current?.disconnect(); } catch { /* ignore */ }
    try { extAudioSplitterRef.current?.disconnect(); } catch { /* ignore */ }
    extAudioSourceRef.current = null;
    extAudioGainRef.current = null;
    extAudioDelayRef.current = null;
    extAudioSplitterRef.current = null;
    extAudioAnalyserLRef.current = null;
    extAudioAnalyserRRef.current = null;
    setExtAudioLive(false);
    setExtAudioSourceLabel("");
    setExtAudioSourceKind(null);
    setExtAudioPeakL(0);
    setExtAudioPeakR(0);
    setExtAudioPeakDb(-60);
  }, []);

  const routeExternalAudioOutput = useCallback(
    (bypassMaster: boolean) => {
      const delay = extAudioDelayRef.current;
      const busSum = masterBusSumRef.current;
      const dest = mixDestRef.current;
      const master = masterGainRef.current;
      if (!delay || !dest || !master) return;
      try { delay.disconnect(); } catch { /* ignore */ }
      if (extAudioSplitterRef.current) {
        delay.connect(extAudioSplitterRef.current);
      }
      if(minusBusRef.current)delay.connect(minusBusRef.current);
      if (bypassMaster) {
        // Direct 48 kHz clean stereo straight into the final post-sum broadcast bus
        // (skips voice HPF & compressor, still metered by Program Master L/R output meter!)
        delay.connect(busSum || dest);
      } else {
        delay.connect(master);
      }
    },
    []
  );

  const attachExternalAudioStream = useCallback(
    async (stream: MediaStream, label: string, kind: "device" | "system") => {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      let ctx = audioCtxRef.current;
      if (!ctx) {
        try {
          ctx = new AC({ sampleRate: 48000 });
        } catch {
          // Fall back to OS/driver native sample rate (e.g. 44.1 kHz Bluetooth / laptop mics).
          ctx = new AC();
        }
      }
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") {
        await Promise.race([ctx.resume(), new Promise<void>(resolve => setTimeout(resolve, 1000))]);
      }
      ensureBroadcastBus(ctx);

      const source = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = extAudioMuted ? 0 : extAudioGain;
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = Math.max(0, Math.min(0.5, extAudioDelayMs / 1000));
      const splitter = ctx.createChannelSplitter(2);
      const analyserL = ctx.createAnalyser();
      const analyserR = ctx.createAnalyser();
      analyserL.fftSize = 256;
      analyserR.fftSize = 256;

      source.connect(gain);
      gain.connect(delay);
      splitter.connect(analyserL, 0);
      splitter.connect(analyserR, 1);

      extAudioStreamRef.current = stream;
      extAudioSourceRef.current = source;
      extAudioGainRef.current = gain;
      extAudioDelayRef.current = delay;
      extAudioSplitterRef.current = splitter;
      extAudioAnalyserLRef.current = analyserL;
      extAudioAnalyserRRef.current = analyserR;

      routeExternalAudioOutput(extAudioBypassMaster);

      const track = stream.getAudioTracks()[0];
      if (track) {
        track.onended = () => {
          disconnectExternalAudio();
          setStatus("External console / app audio feed disconnected.");
        };
      }

      setExtAudioLive(true);
      setExtAudioSourceLabel(label);
      setExtAudioSourceKind(kind);
      setStatus(
        `LIVE STREAM AUDIO CONNECTED: ${label} · 48 kHz Stereo${extAudioBypassMaster ? " (Clean Bypass)" : " (Master Bus)"}.`
      );
    },
    [
      disconnectExternalAudio,
      ensureBroadcastBus,
      extAudioBypassMaster,
      extAudioDelayMs,
      extAudioGain,
      extAudioMuted,
      routeExternalAudioOutput
    ]
  );

  async function toggleExternalAudioDevice() {
    if (extAudioConnecting) return;
    if (extAudioLive && extAudioSourceKind === "device") {
      disconnectExternalAudio();
      setExtAudioFeedback(null);
      setStatus("External audio feed stopped.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      const msg = "Audio capture API unavailable. Open DRIX STUDIO on localhost, HTTPS, or Desktop.";
      setExtAudioFeedback({ kind: "error", text: msg });
      setStatus(msg);
      return;
    }
    setExtAudioConnecting(true);
    setExtAudioFeedback(null);
    try {
      const preferredId = extAudioDeviceId && audioDevices.some(d => d.deviceId === extAudioDeviceId)
        ? extAudioDeviceId
        : "";
      const attempts: MediaTrackConstraints[] = [
        {
          ...(preferredId ? { deviceId: { exact: preferredId } } : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: { ideal: 2 },
          sampleRate: { ideal: 48000 },
          sampleSize: { ideal: 24 }
        },
        ...(preferredId
          ? [{ deviceId: { ideal: preferredId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }]
          : []),
        { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        {}
      ];
      let stream: MediaStream | null = null;
      let lastErr: unknown = null;
      for (const audioConstraints of attempts) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: Object.keys(audioConstraints).length ? audioConstraints : true,
            video: false
          });
          break;
        } catch (err) {
          lastErr = err;
        }
      }
      if (!stream) {
        throw lastErr instanceof Error ? lastErr : new Error("Could not open mixer / DAW audio input.");
      }
      if (extAudioLive) disconnectExternalAudio();
      const track = stream.getAudioTracks()[0];
      const realId = track?.getSettings?.().deviceId;
      if (realId) setExtAudioDeviceId(realId);
      const trackLabel =
        track?.label ||
        audioDevices.find(d => d.deviceId === (realId || preferredId))?.label ||
        "External Mixer / DAW";
      await attachExternalAudioStream(stream, trackLabel, "device");
      setExtAudioFeedback({ kind: "ok", text: `Connected: ${trackLabel}` });
      await scanDevices(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not open mixer / DAW audio input.";
      setExtAudioFeedback({ kind: "error", text: `Could not connect: ${msg}` });
      setStatus(`External audio error: ${msg}`);
    } finally {
      setExtAudioConnecting(false);
    }
  }

  async function captureSystemOrAppAudio() {
    if (extAudioConnecting) return;
    if (extAudioLive && extAudioSourceKind === "system") {
      disconnectExternalAudio();
      setExtAudioFeedback(null);
      setStatus("System / app audio capture stopped.");
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      const msg = "System / app audio capture is not supported in this browser. Use Chrome/Edge or DRIX Desktop.";
      setExtAudioFeedback({ kind: "error", text: msg });
      setStatus(msg);
      return;
    }
    setExtAudioConnecting(true);
    setExtAudioFeedback(null);
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: { ideal: 2 },
          sampleRate: { ideal: 48000 }
        }
      });
      const audioTracks = displayStream.getAudioTracks();
      // Drop video tracks immediately — we only need the pure stereo audio stream!
      displayStream.getVideoTracks().forEach(t => t.stop());
      if (audioTracks.length === 0) {
        const msg = "No audio track was shared. Turn ON 'Share system audio' / 'Share tab audio' in the popup.";
        setExtAudioFeedback({ kind: "error", text: msg });
        setStatus(msg);
        return;
      }
      if (extAudioLive) disconnectExternalAudio();
      const audioOnlyStream = new MediaStream(audioTracks);
      const label = audioTracks[0]?.label || "System / App Audio (REAPER / DAW)";
      await attachExternalAudioStream(audioOnlyStream, label, "system");
      setExtAudioFeedback({ kind: "ok", text: `Capturing: ${label}` });
    } catch {
      setExtAudioFeedback({ kind: "error", text: "App / system audio capture was canceled." });
      setStatus("App / system audio capture canceled.");
    } finally {
      setExtAudioConnecting(false);
    }
  }

  useEffect(() => {
    if (extAudioGainRef.current) {
      extAudioGainRef.current.gain.value = extAudioMuted ? 0 : extAudioGain;
    }
  }, [extAudioGain, extAudioMuted]);

  useEffect(() => {
    if (extAudioDelayRef.current) {
      extAudioDelayRef.current.delayTime.value = Math.max(0, Math.min(0.5, extAudioDelayMs / 1000));
    }
  }, [extAudioDelayMs]);

  useEffect(() => {
    if (extAudioLive) routeExternalAudioOutput(extAudioBypassMaster);
  }, [extAudioBypassMaster, extAudioLive, routeExternalAudioOutput]);

  async function toggleMic() {
    if (micConnecting) return;
    if (micLive) {
      micStreamRef.current?.getTracks().forEach(t => t.stop());
      micStreamRef.current = null;
      try { micSourceRef.current?.disconnect(); } catch { /* ignore */ }
      try { micGainNodeRef.current?.disconnect(); } catch { /* ignore */ }
      try { micPanNodeRef.current?.disconnect(); } catch { /* ignore */ }
      micSourceRef.current = null;
      micGainNodeRef.current = null;
      micPanNodeRef.current = null;
      micSyncRef.current?.disconnect();micSyncRef.current=null;
      analyserRef.current = null;
      setMicLive(false);
      setMicFeedback(null);
      setStatus("Microphone stopped.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      const msg = "Microphone API unavailable. Open DRIX STUDIO on localhost, HTTPS, or Desktop.";
      setMicFeedback({ kind: "error", text: msg });
      setStatus(msg);
      return;
    }
    setMicConnecting(true);
    setMicFeedback(null);
    try {
      const preferredMicId = micId && audioDevices.some(d => d.deviceId === micId) ? micId : "";
      const attempts: (MediaTrackConstraints | true)[] = [
        ...(preferredMicId
          ? [{ deviceId: { exact: preferredMicId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }]
          : []),
        ...(preferredMicId
          ? [{ deviceId: { ideal: preferredMicId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }]
          : []),
        { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        true
      ];
      let stream: MediaStream | null = null;
      let lastErr: unknown = null;
      for (const audio of attempts) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio, video: false });
          break;
        } catch (err) {
          lastErr = err;
        }
      }
      if (!stream) {
        throw lastErr instanceof Error ? lastErr : new Error("Permission denied or microphone unavailable.");
      }
      micStreamRef.current = stream;
      const track = stream.getAudioTracks()[0];
      const realMicId = track?.getSettings?.().deviceId;
      if (realMicId) setMicId(realMicId);
      const micLabel = track?.label || "Microphone";

      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      let ctx = audioCtxRef.current;
      if (!ctx) {
        try {
          ctx = new AC({ sampleRate: 48000 });
        } catch {
          ctx = new AC();
        }
      }
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") {
        await Promise.race([ctx.resume(), new Promise<void>(resolve => setTimeout(resolve, 1000))]);
      }

      const src = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = micMuted ? 0 : micGain;
      const pan = ctx.createStereoPanner();
      pan.pan.value = micPan;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ensureBroadcastBus(ctx);

      src.connect(gain);
      gain.connect(pan);
      pan.connect(analyser);
      const sync=ctx.createDelay(.5);sync.delayTime.value=audioControlsRef.current.micDelayMs/1000;
      pan.connect(sync).connect(masterGainRef.current!);micSyncRef.current=sync;

      micSourceRef.current = src;
      micGainNodeRef.current = gain;
      micPanNodeRef.current = pan;
      analyserRef.current = analyser;
      setMicLive(true);
      setMicFeedback({ kind: "ok", text: `Connected: ${micLabel}` });
      setStatus(`Live microphone connected: ${micLabel}`);
      await scanDevices(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Permission denied";
      setMicFeedback({ kind: "error", text: `Could not arm mic: ${msg}` });
      setStatus(`Microphone error: ${msg}`);
    } finally {
      setMicConnecting(false);
    }
  }

  useEffect(() => {
    if (micGainNodeRef.current) {
      micGainNodeRef.current.gain.value = micMuted ? 0 : micGain;
    }
  }, [micGain, micMuted]);

  useEffect(() => {
    if (micPanNodeRef.current) micPanNodeRef.current.pan.value = micPan;
  }, [micPan]);

  const openFullscreen = useCallback((target: FullscreenTarget) => {
    setFullscreenTarget(target);
    fullscreenTargetRef.current = target;
    forceDrawRef.current();
    requestAnimationFrame(() => {
      const el = fullscreenOverlayRef.current;
      if (el && !document.fullscreenElement && typeof el.requestFullscreen === "function") {
        void el.requestFullscreen().catch(() => {
          // Graceful fixed full-viewport overlay fallback when native Fullscreen API is unavailable
        });
      }
      forceDrawRef.current();
    });
  }, []);

  const closeFullscreen = useCallback(() => {
    setFullscreenTarget(null);
    fullscreenTargetRef.current = null;
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      void document.exitFullscreen().catch(() => { });
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenTarget(null);
        fullscreenTargetRef.current = null;
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fullscreenTargetRef.current) {
        closeFullscreen();
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onEscape);
    };
  }, [closeFullscreen]);

  const switchScene = useCallback(
    (next: SceneMode, overrideTransition?: TransitionType) => {
      const replay=replayRef.current;
      if(replay){replay.video.pause();URL.revokeObjectURL(replay.url);replayRef.current=null;setReplayOnAir(false);}
      layerRef.current=null;setProductionLayers(null);
      const mode = overrideTransition ?? transition;
      if (mode === "fade") {
        fadeAlphaRef.current = 0;
        wipeSnapshotRef.current = null;
      } else if (mode === "wipe") {
        const current = programCanvasRef.current;
        if (current) {
          const snapshot = document.createElement("canvas");
          snapshot.width = current.width;
          snapshot.height = current.height;
          const snapshotContext = snapshot.getContext("2d");
          if (snapshotContext) {
            snapshotContext.drawImage(current, 0, 0);
            wipeSnapshotRef.current = snapshot;
            wipeProgressRef.current = 0;
          }
        }
      } else {
        wipeSnapshotRef.current = null;
      }
      sceneRef.current = next;
      setScene(next);
      // Paint immediately so scene switches hit the broadcast encoder on the very next frame
      forceDrawRef.current();
    },
    [transition]
  );

  const takePreviewToProgram = useCallback(
    (overrideTransition?: TransitionType) => {
      const prevPgm = scene;
      switchScene(previewScene, overrideTransition);
      previewSceneRef.current = prevPgm;
      setPreviewScene(prevPgm);
      forceDrawRef.current();
    },
    [previewScene, scene, switchScene]
  );

  const persistScenePresets = useCallback((next: ScenePreset[]) => {
    setScenePresets(next);
    try {
      window.localStorage.setItem("drix-live-scene-presets", JSON.stringify(next));
    } catch {
      setStatus("Unable to save scenes in this browser. Check available local storage.");
    }

    if (liveScenePresetsCloudMissingRef.current) return;
    void (async () => {
      try {
        const supabase = createClient();
        const rows = next.map(preset => ({
          id: preset.id,
          owner_id: userId,
          project_id: targetProjectId || null,
          name: preset.name,
          preset
        }));
        if (rows.length) {
          const { error } = await supabase.from("live_scene_presets").upsert(rows, { onConflict: "id" });
          if (error) {
            if (error.code === "PGRST205" || error.code === "42P01" || /not find the table|does not exist/i.test(error.message)) {
              liveScenePresetsCloudMissingRef.current = true;
              return;
            }
            throw error;
          }
        }
      } catch (error) {
        setStatus(`Scene saved locally; cloud sync unavailable: ${error instanceof Error ? error.message : "DRIX STUDIO Cloud error"}`);
      }
    })();
  }, [targetProjectId, userId]);

  useEffect(() => {
    let active = true;
    let supabaseClient: ReturnType<typeof createClient> | null = null;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;
    void (async () => {
      let localPresets: ScenePreset[] = [];
      try {
        const cached = window.localStorage.getItem("drix-live-scene-presets");
        if (cached) localPresets = JSON.parse(cached) as ScenePreset[];
      } catch { }

      try {
        const supabase = createClient();
        supabaseClient = supabase;
        const { data, error } = await supabase
          .from("live_scene_presets")
          .select("id,preset")
          .eq("owner_id", userId)
          .order("updated_at", { ascending: true });
        if (error) {
          if (error.code === "PGRST205" || error.code === "42P01" || /not find the table|does not exist/i.test(error.message)) {
            liveScenePresetsCloudMissingRef.current = true;
            if (active && localPresets.length) setScenePresets(localPresets);
            return;
          }
          throw error;
        }
        if (!active) return;
        const cloudPresets = (data ?? []).map(row => row.preset as ScenePreset);
        if (cloudPresets.length) {
          setScenePresets(cloudPresets);
          window.localStorage.setItem("drix-live-scene-presets", JSON.stringify(cloudPresets));
        } else if (localPresets.length) {
          persistScenePresets(localPresets);
        }
        channel = supabase
          .channel(`live-scenes-${userId}`)
          .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "live_scene_presets",
            filter: `owner_id=eq.${userId}`
          }, payload => {
            if (!active) return;
            if (payload.eventType === "DELETE") {
              const deletedId = (payload.old as { id?: string }).id;
              if (deletedId) setScenePresets(current => current.filter(item => item.id !== deletedId));
              return;
            }
            const row = payload.new as { preset?: ScenePreset };
            if (row.preset) {
              setScenePresets(current => {
                const without = current.filter(item => item.id !== row.preset?.id);
                const next = [...without, row.preset as ScenePreset];
                try { window.localStorage.setItem("drix-live-scene-presets", JSON.stringify(next)); } catch { }
                return next;
              });
            }
          })
          .subscribe();
      } catch (error) {
        if (active && localPresets.length) setScenePresets(localPresets);
        if (active) setStatus(`Using local scene presets; cloud sync unavailable: ${error instanceof Error ? error.message : "DRIX STUDIO Cloud error"}`);
      }
    })();
    return () => {
      active = false;
      if (channel && supabaseClient) void supabaseClient.removeChannel(channel);
    };
  }, [persistScenePresets, userId]);

  function saveCurrentScenePreset() {
    const name = scenePresetName.trim();
    if (!name) {
      setStatus("Enter a name before saving this scene.");
      return;
    }
    const preset: ScenePreset = {
      id: crypto.randomUUID(),
      name,
      scene,
      previewScene,
      transition,
      showLowerThird,
      lowerThirdTitle,
      lowerThirdSub,
      graphics
    };
    persistScenePresets([...scenePresets, preset]);
    setSelectedScenePresetId(preset.id);
    setScenePresetName("");
    setStatus(`Scene preset “${name}” saved locally and syncing to your DRIX account.`);
  }

  function loadScenePreset() {
    const preset = scenePresets.find(item => item.id === selectedScenePresetId);
    if (!preset) return;
    setScene(preset.scene);
    setPreviewScene(preset.previewScene);
    setTransition(preset.transition);
    setShowLowerThird(preset.showLowerThird);
    setLowerThirdTitle(preset.lowerThirdTitle);
    setLowerThirdSub(preset.lowerThirdSub);
    if (preset.graphics) {
      setGraphics(preset.graphics);
      setProgramGraphics(preset.graphics);
    }
    setStatus(`Loaded scene preset “${preset.name}”.`);
  }

  async function deleteScenePreset() {
    if (!selectedScenePresetId) return;
    const deletedId = selectedScenePresetId;
    const next = scenePresets.filter(item => item.id !== deletedId);
    persistScenePresets(next);
    setSelectedScenePresetId("");
    if (liveScenePresetsCloudMissingRef.current) {
      setStatus("Scene preset removed locally.");
      return;
    }
    try {
      const supabase = createClient();
      const { error } = await supabase.from("live_scene_presets").delete().eq("id", deletedId).eq("owner_id", userId);
      if (error) throw error;
      setStatus("Scene preset deleted and synchronized.");
    } catch {
      setStatus("Scene preset removed locally; cloud deletion could not be confirmed.");
    }
  }

  // DRIX Switcher Hotkeys: 1-9 switch scenes, Shift+1-9 queue Preview, Space = Take Preview -> Program
  useEffect(() => {
    const order: SceneMode[] = ["cam1", "cam2", "cam3", "cam4", "cam5", "cam6", "split2", "quad4", "slate"];
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const num = Number(e.key);
      if (num >= 1 && num <= 9) {
        const target = order[num - 1];
        if (e.shiftKey) setPreviewScene(target);
        else switchScene(target);
      } else if (e.code === "Space") {
        e.preventDefault();
        takePreviewToProgram();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [switchScene, takePreviewToProgram]);

  // Mobile Live Remote sync (authenticated HTTP polling — ALL live switching & sound controls live on /live/remote)
  const applyRemoteCommand = useCallback(
    (cmd: {
      action: string;
      scene?: SceneMode;
      transition?: TransitionType;
      durationMs?: number;
      ftbActive?: boolean;
      muted?: boolean;
      channel?: "master" | "mic" | "ext" | "media";
      value?: number;
      mediaId?: string;
    }) => {
      if (cmd.action === "cut" && cmd.scene) {
        switchScene(cmd.scene, cmd.transition);
      } else if (cmd.action === "preview" && cmd.scene) {
        previewSceneRef.current = cmd.scene;
        setPreviewScene(cmd.scene);
        forceDrawRef.current();
      } else if (cmd.action === "take") {
        takePreviewToProgram(cmd.transition);
      } else if (cmd.action === "ftb") {
        const nextFtb = typeof cmd.ftbActive === "boolean" ? cmd.ftbActive : !ftbActiveRef.current;
        ftbActiveRef.current = nextFtb;
        setFtbActive(nextFtb);
        forceDrawRef.current();
      } else if (cmd.action === "ftb-mute-audio") {
        setFtbMuteAudio(prev => (typeof cmd.muted === "boolean" ? cmd.muted : !prev));
      } else if (cmd.action === "transition" && cmd.transition) {
        setTransition(cmd.transition);
      } else if (cmd.action === "duration" && typeof cmd.durationMs === "number") {
        setTransitionDurationMs(Math.max(100, Math.min(2000, cmd.durationMs)));
      } else if (cmd.action === "mute-mic") {
        setMicMuted(prev => (typeof cmd.muted === "boolean" ? cmd.muted : !prev));
      } else if (cmd.action === "mute-master") {
        setMasterMuted(prev => (typeof cmd.muted === "boolean" ? cmd.muted : !prev));
      } else if (cmd.action === "mute-ext") {
        setExtAudioMuted(prev => (typeof cmd.muted === "boolean" ? cmd.muted : !prev));
      } else if (cmd.action === "mute-media") {
        setMediaMuted(prev => (typeof cmd.muted === "boolean" ? cmd.muted : !prev));
      } else if (cmd.action === "mute-all") {
        const next = typeof cmd.muted === "boolean" ? cmd.muted : true;
        setMasterMuted(next);
        setMicMuted(next);
        setExtAudioMuted(next);
        setMediaMuted(next);
      } else if (cmd.action === "set-gain" && cmd.channel && typeof cmd.value === "number") {
        const v = Math.max(0, Math.min(2, cmd.value));
        if (cmd.channel === "master") setMasterGain(v);
        else if (cmd.channel === "mic") setMicGain(v);
        else if (cmd.channel === "ext") setExtAudioGain(v);
        else if (cmd.channel === "media") setMediaVolume(v);
      } else if ((cmd.action === "media-live" || cmd.action === "media-preview") && cmd.mediaId) {
        const found = mediaLibraryRef.current.find(m => m.id === cmd.mediaId);
        if (found) {
          triggerMediaItem(found, cmd.action === "media-live" ? "program" : "preview");
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [switchScene, takePreviewToProgram]
  );

  useEffect(() => {
    if (!remoteRoomId || !remoteSecret) return;
    let active = true;
    const sync = async () => {
      try {
        const currentMedia = activeMediaIdRef.current
          ? mediaLibraryRef.current.find(m => m.id === activeMediaIdRef.current)
          : null;
        const res = await fetch("/api/live/remote", {
          method: "PUT",
          headers: { "Content-Type": "application/json", "x-drix-remote-secret": remoteSecret },
          body: JSON.stringify({
            role: "host",
            roomId: remoteRoomId,
            state: {
              scene: sceneRef.current,
              previewScene: previewSceneRef.current,
              transition,
              transitionDurationMs,
              ftbActive: ftbActiveRef.current,
              ftbMuteAudio,
              isLive: rtmpOutputLiveRef.current,
              isRecording: recordingRef.current,
              micMuted,
              micGain,
              micPeak: peakLevel,
              masterMuted,
              masterGain,
              masterPeakL: masterOutPeakL,
              masterPeakR: masterOutPeakR,
              masterClip: masterOutClip,
              extAudioMuted,
              extAudioGain,
              extAudioPeakL,
              extAudioPeakR,
              extAudioLive,
              extAudioLabel: extAudioSourceLabel,
              mediaMuted,
              mediaVolume,
              activeMediaId: activeMediaIdRef.current,
              activeMediaName: currentMedia?.name || "",
              mediaItems: mediaLibraryRef.current.map(m => ({ id: m.id, name: m.name, kind: m.kind })),
              visibleCamCount,
              title: streamTitleForRemote,
              slateMode: slateModeRef.current,
              camLive
            }
          })
        });
        if (!active || !res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          code?: string;
          codeConsumed?: boolean;
          devices?: Array<{ id: string; label: string; status: "pending" | "approved" | "revoked"; requestedAt: number; lastSeenAt: number;operatorRole?:"director"|"audio"|"observer"|"full" }>;
          mobileConnected?: boolean;
          commands?: Array<{
            action: string;
            scene?: SceneMode;
            transition?: TransitionType;
            durationMs?: number;
            ftbActive?: boolean;
            muted?: boolean;
            channel?: "master" | "mic" | "ext" | "media";
            value?: number;
            mediaId?: string;
          }>;
        };
        if (json.ok) {
          setRemoteMobileConnected(Boolean(json.mobileConnected));
          if (typeof json.codeConsumed === "boolean") setRemoteCodeConsumed(json.codeConsumed);
          if (typeof json.code === "string") setRemoteCode(json.code);
          if (Array.isArray(json.devices)) setRemoteDevices(json.devices);
          if (Array.isArray(json.commands)) {
            json.commands.forEach(cmd => applyRemoteCommand(cmd));
          }
        }
      } catch {
        // ignore transient network glitches
      }
    };
    void sync();
    const timer = setInterval(() => void sync(), 500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [
    applyRemoteCommand,
    camLive,
    extAudioGain,
    extAudioLive,
    extAudioMuted,
    extAudioPeakL,
    extAudioPeakR,
    extAudioSourceLabel,
    ftbMuteAudio,
    masterGain,
    masterMuted,
    masterOutClip,
    masterOutPeakL,
    masterOutPeakR,
    mediaMuted,
    mediaVolume,
    micGain,
    micMuted,
    peakLevel,
    remoteRoomId,
    remoteSecret,
    streamTitleForRemote,
    transition,
    transitionDurationMs,
    visibleCamCount
  ]);

  async function openMobileRemote() {
    setShowRemoteModal(true);
    if (remoteRoomId && remoteSecret) return;
    try {
      const res = await fetch("/api/live/remote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: {
            scene: sceneRef.current,
            previewScene: previewSceneRef.current,
            transition,
            transitionDurationMs,
            ftbActive: ftbActiveRef.current,
            isLive: rtmpOutputLiveRef.current,
            isRecording: recordingRef.current,
            title: streamTitleForRemote,
            slateMode: slateModeRef.current,
            camLive
          }
        })
      });
      const json = (await res.json()) as {
        ok?: boolean;
        roomId?: string;
        code?: string;
        hostSecret?: string;
        devices?: Array<{ id: string; label: string; status: "pending" | "approved" | "revoked"; requestedAt: number; lastSeenAt: number;operatorRole?:"director"|"audio"|"observer"|"full" }>;
        url?: string;
        originUrl?: string;
        error?: string;
      };
      if (res.ok && json.ok && json.roomId && json.code && json.hostSecret) {
        setRemoteRoomId(json.roomId);
        setRemoteCode(json.code);
        setRemoteCodeConsumed(false);
        setRemoteSecret(json.hostSecret);
        setRemoteDevices(Array.isArray(json.devices) ? json.devices : []);
        setRemoteUrl(json.url || json.originUrl || "");
        setRemoteOriginUrl(json.originUrl || json.url || "");
        setStatus(`Mobile Remote ready — one-time pairing code ${json.code}`);
      } else {
        setStatus(json.error || "Could not create Mobile Remote session.");
      }
    } catch {
      setStatus("Could not reach Mobile Remote service.");
    }
  }

  async function rotateRemoteCode() {
    if (!remoteRoomId || !remoteSecret) return;
    try {
      const res = await fetch("/api/live/remote", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-drix-remote-secret": remoteSecret },
        body: JSON.stringify({ role: "host", roomId: remoteRoomId, hostAction: "rotate-code" })
      });
      const json = (await res.json()) as { ok?: boolean; code?: string; url?: string; originUrl?: string };
      if (res.ok && json.ok && json.code) {
        setRemoteCode(json.code);
        setRemoteCodeConsumed(false);
        setRemoteUrl(json.url || json.originUrl || "");
        setRemoteOriginUrl(json.originUrl || json.url || "");
        setStatus(`Generated fresh pairing code ${json.code}`);
      }
    } catch {
      setStatus("Could not rotate pairing code.");
    }
  }

  async function handleRemoteDeviceDecision(deviceId: string, decision: "approved" | "revoked",operatorRole:"director"|"audio"|"observer"|"full"="full") {
    if (!remoteRoomId || !remoteSecret) {
      setRemoteActionError("Remote session not ready. Close and reopen Mobile Remote.");
      return;
    }
    setRemoteActionError("");
    setRemoteDecisionBusyId(deviceId);
    const sendDecision = async (roomId: string, secret: string) => {
      const res = await fetch("/api/live/remote", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-drix-remote-secret": secret },
        body: JSON.stringify({
          role: "host",
          roomId,
          hostAction: decision === "approved" ? "approve-device" : "revoke-device",
          deviceId,operatorRole
        })
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        devices?: Array<{ id: string; label: string; status: "pending" | "approved" | "revoked"; requestedAt: number; lastSeenAt: number;operatorRole?:"director"|"audio"|"observer"|"full" }>;
      };
      return { res, json };
    };
    try {
      let { res, json } = await sendDecision(remoteRoomId, remoteSecret);
      // Auto-refresh host session secret if another tab or HMR rotated it
      if (res.status === 404 || res.status === 401) {
        const refreshRes = await fetch("/api/live/remote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({})
        });
        const refreshJson = (await refreshRes.json().catch(() => ({}))) as {
          ok?: boolean;
          roomId?: string;
          hostSecret?: string;
          code?: string;
          devices?: Array<{ id: string; label: string; status: "pending" | "approved" | "revoked"; requestedAt: number; lastSeenAt: number;operatorRole?:"director"|"audio"|"observer"|"full" }>;
        };
        if (refreshRes.ok && refreshJson.ok && refreshJson.roomId && refreshJson.hostSecret) {
          setRemoteRoomId(refreshJson.roomId);
          setRemoteSecret(refreshJson.hostSecret);
          if (refreshJson.code) setRemoteCode(refreshJson.code);
          const retried = await sendDecision(refreshJson.roomId, refreshJson.hostSecret);
          res = retried.res;
          json = retried.json;
        }
      }
      if (res.ok && json.ok && Array.isArray(json.devices)) {
        setRemoteDevices(json.devices);
        setRemoteMobileConnected(json.devices.some(d => d.status === "approved"));
        setStatus(decision === "approved" ? "Mobile controller approved." : "Mobile controller access revoked.");
      } else {
        const msg = json.error || `Could not update device access (HTTP ${res.status}).`;
        setRemoteActionError(msg);
        setStatus(msg);
      }
    } catch {
      setRemoteActionError("Network error while updating paired device access.");
      setStatus("Could not update paired device access.");
    } finally {
      setRemoteDecisionBusyId(null);
    }
  }

  function handleSlateFileUpload(file: File | null) {
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      if (slateImageUrl) URL.revokeObjectURL(slateImageUrl);
      setSlateImageUrl(url);
      setSlateMode("image");
      setSlateMediaName(file.name);
      setStatus(`Loaded slate image: ${file.name}. Switch to 9 · SLATE to show it live.`);
    } else if (file.type.startsWith("video/")) {
      const url = URL.createObjectURL(file);
      if (slateVideoUrl) URL.revokeObjectURL(slateVideoUrl);
      setSlateVideoUrl(url);
      setSlateMode("video");
      setSlateMediaName(file.name);
      setStatus(`Loaded looping video clip: ${file.name}. Switch to 9 · SLATE to play it live.`);
    } else {
      setStatus("Choose an image (JPG/PNG/WebP) or video clip (MP4/WebM) for the Slate source.");
    }
  }

  // 1280×720 30fps Program Compositor + Live Audio Waveform Monitor
  useEffect(() => {
    let raf = 0;
    let lastDrawAt = 0;
    let lastFrameTs = performance.now();
    let lastPeakSent = -1;
    let lastDbSent = -999;
    let lastClipSent = false;
    let lastExtLSent = -1;
    let lastExtRSent = -1;
    let lastExtDbSent = -999;
    let lastMasterLSent = -1;
    let lastMasterRSent = -1;
    let lastMasterDbSent = -999;
    let lastMasterClipSent = false;
    const waveData = new Uint8Array(256);
    const extDataL = new Uint8Array(256);
    const extDataR = new Uint8Array(256);
    const masterDataL = new Uint8Array(256);
    const masterDataR = new Uint8Array(256);
    let meterFrame = 0;

    const getCamSlotDrawable = (slotIdx: CamSlotIndex): HTMLVideoElement | HTMLImageElement | null => {
      const assigned = webCamSlotRef.current[slotIdx];
      if (assigned) {
        if (assigned.capturedLive && webCamVideoRefs.current[assigned.id]) {
          return webCamVideoRefs.current[assigned.id];
        }
        if (assigned.kind === "mjpeg" && webCamImgRefs.current[assigned.id]) {
          return webCamImgRefs.current[assigned.id];
        }
        if ((assigned.kind === "hls" || assigned.kind === "http-video") && webCamVideoRefs.current[assigned.id]) {
          return webCamVideoRefs.current[assigned.id];
        }
      }
      return camVideoRefs.current[slotIdx];
    };

    const drawSlate = (g: CanvasRenderingContext2D, w: number, h: number, nowMs: number) => {
      const mode = slateModeRef.current;
      const activeId = activeMediaIdRef.current;
      const activeMedia = activeId ? mediaLibraryRef.current.find(m => m.id === activeId) : null;
      if (activeMedia && mode === activeMedia.kind) {
        if (activeMedia.kind === "image" && mediaItemImgRefs.current[activeMedia.id]) {
          drawFit(g, mediaItemImgRefs.current[activeMedia.id], 0, 0, w, h, activeMedia.name.toUpperCase());
          return;
        }
        if (activeMedia.kind === "video" && mediaItemVideoRefs.current[activeMedia.id]) {
          drawFit(g, mediaItemVideoRefs.current[activeMedia.id], 0, 0, w, h, activeMedia.name.toUpperCase());
          return;
        }
      }
      if (mode === "image" && slateImgRef.current) {
        drawFit(g, slateImgRef.current, 0, 0, w, h, "SLATE IMAGE");
        return;
      }
      if (mode === "video" && slateVideoRef.current) {
        drawFit(g, slateVideoRef.current, 0, 0, w, h, "SLATE VIDEO");
        return;
      }
      const preset =
        mode === "brb" || mode === "ending" || mode === "starting"
          ? SLATE_PRESET_COPY[mode]
          : SLATE_PRESET_COPY.starting;
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#05070b");
      grad.addColorStop(0.5, "#0e121a");
      grad.addColorStop(1, "#050507");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);

      // Subtle animated broadcast signal bars
      const pulse = 0.55 + 0.45 * Math.sin(nowMs / 750);
      g.fillStyle = preset.accent;
      g.globalAlpha = 0.85 * pulse;
      g.fillRect(0, 0, w, Math.max(4, h * 0.008));
      g.fillRect(0, h - Math.max(4, h * 0.008), w, Math.max(4, h * 0.008));
      g.globalAlpha = 1;

      g.textAlign = "center";
      g.fillStyle = "rgba(255,255,255,0.65)";
      g.font = `700 ${Math.max(12, Math.round(h * 0.032))}px monospace`;
      g.fillText("DRIX STUDIO · LIVE BROADCAST", w / 2, h * 0.31);

      g.fillStyle = "#ffffff";
      g.font = `800 ${Math.max(24, Math.round(h * 0.095))}px Inter, sans-serif`;
      g.fillText(slateTitleRef.current || preset.title, w / 2, h * 0.48, w * 0.88);

      g.fillStyle = "#b8c2d0";
      g.font = `400 ${Math.max(14, Math.round(h * 0.042))}px Inter, sans-serif`;
      g.fillText(slateSubtitleRef.current || preset.subtitle, w / 2, h * 0.58, w * 0.84);

      if (mode === "starting" && slateCountdownSecRef.current > 0) {
        const secs = slateCountdownSecRef.current;
        const mm = String(Math.floor(secs / 60)).padStart(2, "0");
        const ss = String(secs % 60).padStart(2, "0");
        const boxW = Math.round(w * 0.24);
        const boxH = Math.round(h * 0.14);
        g.fillStyle = "rgba(0,0,0,0.55)";
        g.strokeStyle = preset.accent;
        g.lineWidth = Math.max(2, w / 480);
        g.fillRect((w - boxW) / 2, h * 0.65, boxW, boxH);
        g.strokeRect((w - boxW) / 2, h * 0.65, boxW, boxH);
        g.fillStyle = "#ffffff";
        g.font = `700 ${Math.max(22, Math.round(h * 0.082))}px monospace`;
        g.fillText(`${mm}:${ss}`, w / 2, h * 0.65 + boxH * 0.7);
      }
      g.textAlign = "left";
    };

    const drawFit = (
      g: CanvasRenderingContext2D,
      src: HTMLVideoElement | HTMLImageElement | null,
      x: number,
      y: number,
      w: number,
      h: number,
      label: string
    ) => {
      g.fillStyle = "#0b0b0b";
      g.fillRect(x, y, w, h);
      const ready =
        src instanceof HTMLVideoElement
          ? src.readyState >= 2 && src.videoWidth > 0
          : src instanceof HTMLImageElement
            ? src.complete && src.naturalWidth > 0
            : false;
      if (src && ready) {
        const sw = src instanceof HTMLVideoElement ? src.videoWidth : src.naturalWidth;
        const sh = src instanceof HTMLVideoElement ? src.videoHeight : src.naturalHeight;
        const scale = Math.max(w / sw, h / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        g.save();
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = "medium";
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        g.restore();
      } else {
        g.fillStyle = "#484848";
        g.font = "600 18px monospace";
        g.textAlign = "center";
        g.fillText(`${label} · NO SIGNAL`, x + w / 2, y + h / 2 + 6);
        g.textAlign = "left";
      }
    };

    const drawFrame = () => {
      const now = performance.now();
      // Cap compositing to the selected output FPS so high-refresh monitors do not starve recording.
      const profile=resolveBroadcastEncoderProfile(encoderPresetRef.current);
      if (lastDrawAt > 0 && now - lastDrawAt < 1000/profile.fps - 1.5) return;
      const dtMs = Math.max(16, Math.min(200, now - lastFrameTs));
      lastFrameTs = now;
      lastDrawAt = now;
      const step = dtMs / Math.max(100, transitionDurationMsRef.current);
      const canvas = programCanvasRef.current;
      if (canvas) {
        const g = canvas.getContext("2d");
        if (g) {
          const w = canvas.width;
          const h = canvas.height;
          if (fadeAlphaRef.current < 1) {
            fadeAlphaRef.current = Math.min(1, fadeAlphaRef.current + step);
          }
          g.globalAlpha = fadeAlphaRef.current;

          const cur = sceneRef.current;
          const netSrc =
            netModeRef.current === "mjpeg"
              ? netImgRef.current
              : netModeRef.current === "video"
                ? netVideoRef.current
                : null;

          if (cur === "cam1") drawFit(g, getCamSlotDrawable(0), 0, 0, w, h, webCamSlotRef.current[0]?.name || "CAM 1");
          else if (cur === "cam2") drawFit(g, getCamSlotDrawable(1), 0, 0, w, h, webCamSlotRef.current[1]?.name || "CAM 2");
          else if (cur === "cam3") drawFit(g, getCamSlotDrawable(2), 0, 0, w, h, webCamSlotRef.current[2]?.name || "CAM 3");
          else if (cur === "cam4") drawFit(g, getCamSlotDrawable(3), 0, 0, w, h, webCamSlotRef.current[3]?.name || "CAM 4");
          else if (cur === "cam5") drawFit(g, getCamSlotDrawable(4), 0, 0, w, h, webCamSlotRef.current[4]?.name || "CAM 5");
          else if (cur === "cam6") drawFit(g, getCamSlotDrawable(5), 0, 0, w, h, webCamSlotRef.current[5]?.name || "CAM 6");
          else if (cur === "net") drawFit(g, netSrc, 0, 0, w, h, "NETWORK / IP CAM");
          else if (cur === "slate") drawSlate(g, w, h, now);
          else if (cur === "split2") {
            drawFit(g, getCamSlotDrawable(0), 0, 0, w / 2 - 2, h, "CAM 1");
            drawFit(g, getCamSlotDrawable(1), w / 2 + 2, 0, w / 2 - 2, h, "CAM 2");
          } else if (cur === "quad4") {
            drawFit(g, getCamSlotDrawable(0), 0, 0, w / 2 - 2, h / 2 - 2, "CAM 1");
            drawFit(g, getCamSlotDrawable(1), w / 2 + 2, 0, w / 2 - 2, h / 2 - 2, "CAM 2");
            drawFit(g, getCamSlotDrawable(2), 0, h / 2 + 2, w / 2 - 2, h / 2 - 2, "CAM 3");
            drawFit(g, getCamSlotDrawable(3) ?? netSrc, w / 2 + 2, h / 2 + 2, w / 2 - 2, h / 2 - 2, "CAM 4");
          } else if (cur === "screen_pip") {
            drawFit(g, screenVideoRef.current, 0, 0, w, h, "SCREEN");
            const pw = w * 0.265625;
            const ph = h * 0.266667;
            const margin = w * 0.01875;
            g.strokeStyle = "#f2f2f2";
            g.lineWidth = Math.max(2, w / 640);
            drawFit(g, getCamSlotDrawable(0), w - pw - margin, h - ph - margin, pw, ph, "CAM 1");
            g.strokeRect(w - pw - margin, h - ph - margin, pw, ph);
          }

          if(layerRef.current?.length) {
            g.fillStyle="#050608";g.fillRect(0,0,w,h);
            for(const layer of layerRef.current) {
              const source=getCamSlotDrawable(layer.slot as CamSlotIndex);
              const x=layer.x*w,y=layer.y*h,lw=layer.w*w,lh=layer.h*h;
              if(layer.key && source instanceof HTMLVideoElement && source.readyState>=2) {
                const keyCanvas=keyCanvasRef.current??document.createElement("canvas");
                keyCanvasRef.current=keyCanvas;
                const kw=Math.max(1,Math.min(640,Math.round(lw))),kh=Math.max(1,Math.round(kw*lh/lw));
                if(keyCanvas.width!==kw||keyCanvas.height!==kh){keyCanvas.width=kw;keyCanvas.height=kh;}
                try {
                  const k=keyCanvas.getContext("2d",{willReadFrequently:true})!;
                  k.clearRect(0,0,kw,kh);drawFit(k,source,0,0,kw,kh,"KEY");
                  const pixels=k.getImageData(0,0,kw,kh);keyGreen(pixels.data);k.putImageData(pixels,0,0);
                  g.drawImage(keyCanvas,x,y,lw,lh);
                } catch {drawFit(g,source,x,y,lw,lh,"CAM "+(layer.slot+1));}
              } else drawFit(g,source,x,y,lw,lh,"CAM "+(layer.slot+1));
            }
          }
          if(replayRef.current) {
            drawFit(g,replayRef.current.video,0,0,w,h,"REPLAY");
            g.fillStyle="#9d1830";g.fillRect(w*.025,h*.04,w*.14,h*.055);
            g.fillStyle="white";g.font="bold "+Math.round(h*.028)+"px sans-serif";
            g.fillText("REPLAY",w*.04,h*.077);
          }
          g.globalAlpha = 1;

          if (wipeSnapshotRef.current && wipeProgressRef.current < 1) {
            wipeProgressRef.current = Math.min(1, wipeProgressRef.current + step);
            const outgoingWidth = Math.round(w * (1 - wipeProgressRef.current));
            if (outgoingWidth > 0) {
              g.save();
              g.beginPath();
              g.rect(0, 0, outgoingWidth, h);
              g.clip();
              g.drawImage(wipeSnapshotRef.current, 0, 0, w, h);
              g.restore();
            } else {
              wipeSnapshotRef.current = null;
            }
          }

          const drawLiveOverlayFrame = (
            targetCtx: CanvasRenderingContext2D,
            overlay: ExactLiveOverlayPayload | null | undefined,
            startedAt: number,
            tw: number,
            th: number,
            isPreviewMode: boolean
          ): boolean => {
            if (!overlay) return false;
            if (overlay.introScene) {
              if (!introLiveCanvasRef.current && typeof document !== "undefined") {
                const off = document.createElement("canvas");
                off.width = INTRO_W;
                off.height = INTRO_H;
                introLiveCanvasRef.current = off;
              }
              const off = introLiveCanvasRef.current;
              const octx = off?.getContext("2d");
              if (off && octx) {
                const dur = Math.max(2, overlay.introScene.config.duration || 4);
                const spd = overlay.introScene.speed && overlay.introScene.speed > 0 ? overlay.introScene.speed : 1;
                const t = Math.max(0, ((now - startedAt) / 1000) * spd) % dur;
                renderDrixIntroFrame(octx, overlay.introScene.index, t, overlay.introScene.config);
                targetCtx.drawImage(off, 0, 0, tw, th);
                return true;
              }
            }
            // Live broadcast overlays with rawHtml render dynamically at 60 FPS so clocks tick,
            // tickers scroll, scores & headlines update immediately on air, and wipe-in plays cleanly.
            if (overlay.rawHtml && (overlay.transparent || Object.keys(overlayTextOverridesRef.current).length > 0)) {
              const elapsedSec = overlayClockRunningRef.current
                ? overlayClockBaseSecRef.current + Math.max(0, (now - overlayClockAnchorMsRef.current) / 1000)
                : overlayClockBaseSecRef.current;
              const added = overlayAddedTimeRef.current.trim();
              const clockText = `${formatMatchClock(elapsedSec)}${added ? `+${added.replace(/^\+/, "")}` : ""}`;
              const wallText = overlayLiveWallClockRef.current ? formatLocalWallClock() : undefined;
              const tickerOffset = overlayTickerRunningRef.current
                ? Math.max(0, (now - overlayTickerStartMsRef.current) * 0.11)
                : 0;
              const wipeProgress = !isPreviewMode && startedAt > 0
                ? Math.min(1, Math.max(0, (now - startedAt) / 450))
                : 1;
              const drawnLive = renderExactHtmlBoxesToCanvas(targetCtx, overlay.rawHtml, tw, th, {
                sourceWidth: overlay.width,
                sourceHeight: overlay.height,
                background: overlay.background,
                transparent: overlay.transparent,
                textOverrides: overlayTextOverridesRef.current,
                matchClockText: clockText,
                wallClockText: wallText,
                tickerOffsetPx: tickerOffset,
                wipeProgress
              });
              if (drawnLive) return true;
            }
            if (overlay.dataUrl) {
              const img = exactOverlayImgCacheRef.current.get(overlay.dataUrl);
              if (img && img.complete && img.naturalWidth > 0) {
                targetCtx.drawImage(img, 0, 0, tw, th);
                return true;
              }
            }
            if (overlay.rawHtml) {
              const key = `${overlay.id}:${overlay.nonce}`;
              let cached = exactHtmlCanvasCacheRef.current.get(key);
              if (!cached && typeof document !== "undefined") {
                const off = document.createElement("canvas");
                off.width = 1920;
                off.height = 1080;
                const octx = off.getContext("2d");
                if (octx && renderExactHtmlBoxesToCanvas(octx, overlay.rawHtml, 1920, 1080, {
                  sourceWidth: overlay.width,
                  sourceHeight: overlay.height,
                  background: overlay.background,
                  transparent: overlay.transparent
                })) {
                  cached = off;
                  exactHtmlCanvasCacheRef.current.set(key, off);
                }
              }
              if (cached) {
                targetCtx.drawImage(cached, 0, 0, tw, th);
                return true;
              }
            }
            return false;
          };

          const exactPgmState = exactOverlayProgramRef.current;
          const exactPgmDrawn = exactPgmState?.active
            ? drawLiveOverlayFrame(g, exactPgmState.overlay, exactPgmState.startedAt, w, h, false)
            : false;
          const customGraphicOnAir = exactPgmDrawn || (customGraphicProgramRef.current
            ? drawLiveGraphicTemplate(g, customGraphicProgramRef.current, w, h)
            : false);
          if (!customGraphicOnAir && programGraphicsRef.current.enabled) {
            drawBroadcastGraphics(g, programGraphicsRef.current, w, h);
          } else if (!customGraphicOnAir && showLowerThirdRef.current) {
            g.fillStyle = "rgba(10,10,10,0.88)";
            g.fillRect(42, h - 126, 540, 82);
            g.fillStyle = "#f2f2f2";
            g.fillRect(42, h - 126, 4, 82);
            g.font = "600 26px Inter, sans-serif";
            g.fillText(lowerThirdTitleRef.current, 64, h - 88);
            g.fillStyle = "#a8a8a8";
            g.font = "400 17px Inter, sans-serif";
            g.fillText(lowerThirdSubRef.current, 64, h - 58);
          }

          if(captionRef.current) {
            g.save();
            const fs=Math.round(h*.035);g.font="600 "+fs+"px sans-serif";g.textAlign="center";
            const words=captionRef.current.split(/\s+/),lines:string[]=[];let line="";
            for(const word of words) {
              if(line && g.measureText(line+" "+word).width>w*.86){lines.push(line);line=word;}else line+=(line?" ":"")+word;
            }
            if(line)lines.push(line);
            const visible=lines.slice(0,4);
            visible.forEach((text,i)=>{
              const ty=h*.85-(visible.length-1-i)*fs*1.35;
              const width=Math.min(w*.94,g.measureText(text).width+fs);
              g.fillStyle="rgba(0,0,0,.88)";g.fillRect((w-width)/2,ty-fs,width,fs*1.3);
              g.fillStyle="white";g.fillText(text,w/2,ty,w*.9);
            });g.restore();
          }
          // Smooth Fade-to-Black (FTB) emergency curtain over final Program output
          const ftbTarget = ftbActiveRef.current ? 1 : 0;
          if (ftbAlphaRef.current !== ftbTarget) {
            ftbAlphaRef.current =
              ftbTarget === 1
                ? Math.min(1, ftbAlphaRef.current + step)
                : Math.max(0, ftbAlphaRef.current - step);
          }
          if (ftbAlphaRef.current > 0) {
            g.fillStyle = `rgba(0,0,0,${ftbAlphaRef.current.toFixed(3)})`;
            g.fillRect(0, 0, w, h);
          }
        }
      }

      // Independent Preview monitor compositor (never enters the Program recording feed).
      const previewCanvas = previewCanvasRef.current;
      if (previewCanvas) {
        const pg = previewCanvas.getContext("2d");
        if (pg) {
          const pw = previewCanvas.width;
          const ph = previewCanvas.height;
          const cur = previewSceneRef.current;
          const netSrc =
            netModeRef.current === "mjpeg"
              ? netImgRef.current
              : netModeRef.current === "video"
                ? netVideoRef.current
                : null;
          if (cur === "cam1") drawFit(pg, getCamSlotDrawable(0), 0, 0, pw, ph, webCamSlotRef.current[0]?.name || "CAM 1");
          else if (cur === "cam2") drawFit(pg, getCamSlotDrawable(1), 0, 0, pw, ph, webCamSlotRef.current[1]?.name || "CAM 2");
          else if (cur === "cam3") drawFit(pg, getCamSlotDrawable(2), 0, 0, pw, ph, webCamSlotRef.current[2]?.name || "CAM 3");
          else if (cur === "cam4") drawFit(pg, getCamSlotDrawable(3), 0, 0, pw, ph, webCamSlotRef.current[3]?.name || "CAM 4");
          else if (cur === "cam5") drawFit(pg, getCamSlotDrawable(4), 0, 0, pw, ph, webCamSlotRef.current[4]?.name || "CAM 5");
          else if (cur === "cam6") drawFit(pg, getCamSlotDrawable(5), 0, 0, pw, ph, webCamSlotRef.current[5]?.name || "CAM 6");
          else if (cur === "net") drawFit(pg, netSrc, 0, 0, pw, ph, "NETWORK / IP CAM");
          else if (cur === "slate") drawSlate(pg, pw, ph, now);
          else if (cur === "split2") {
            drawFit(pg, getCamSlotDrawable(0), 0, 0, pw / 2 - 2, ph, "CAM 1");
            drawFit(pg, getCamSlotDrawable(1), pw / 2 + 2, 0, pw / 2 - 2, ph, "CAM 2");
          } else if (cur === "quad4") {
            drawFit(pg, getCamSlotDrawable(0), 0, 0, pw / 2 - 2, ph / 2 - 2, "CAM 1");
            drawFit(pg, getCamSlotDrawable(1), pw / 2 + 2, 0, pw / 2 - 2, ph / 2 - 2, "CAM 2");
            drawFit(pg, getCamSlotDrawable(2), 0, ph / 2 + 2, pw / 2 - 2, ph / 2 - 2, "CAM 3");
            drawFit(pg, getCamSlotDrawable(3) ?? netSrc, pw / 2 + 2, ph / 2 + 2, pw / 2 - 2, ph / 2 - 2, "CAM 4");
          } else if (cur === "screen_pip") {
            drawFit(pg, screenVideoRef.current, 0, 0, pw, ph, "SCREEN");
            const pipW = 170;
            const pipH = 96;
            drawFit(pg, getCamSlotDrawable(0), pw - pipW - 12, ph - pipH - 12, pipW, pipH, "CAM 1");
            pg.strokeStyle = "#f2f2f2";
            pg.lineWidth = 2;
            pg.strokeRect(pw - pipW - 12, ph - pipH - 12, pipW, pipH);
          }
          const exactPvwOverlay = exactOverlayPreviewRef.current;
          let exactPvwDrawn = false;
          if (exactPvwOverlay?.introScene) {
            if (!introLiveCanvasRef.current && typeof document !== "undefined") {
              const off = document.createElement("canvas");
              off.width = INTRO_W;
              off.height = INTRO_H;
              introLiveCanvasRef.current = off;
            }
            const off = introLiveCanvasRef.current;
            const octx = off?.getContext("2d");
            if (off && octx) {
              const dur = Math.max(2, exactPvwOverlay.introScene.config.duration || 4);
              const spd = exactPvwOverlay.introScene.speed && exactPvwOverlay.introScene.speed > 0 ? exactPvwOverlay.introScene.speed : 1;
              const t = Math.max(0, ((now - exactOverlayPreviewStartRef.current) / 1000) * spd) % dur;
              renderDrixIntroFrame(octx, exactPvwOverlay.introScene.index, t, exactPvwOverlay.introScene.config);
              pg.drawImage(off, 0, 0, pw, ph);
              exactPvwDrawn = true;
            }
          } else if (exactPvwOverlay?.rawHtml && (exactPvwOverlay.transparent || Object.keys(overlayTextOverridesRef.current).length > 0)) {
            const elapsedSec = overlayClockRunningRef.current
              ? overlayClockBaseSecRef.current + Math.max(0, (now - overlayClockAnchorMsRef.current) / 1000)
              : overlayClockBaseSecRef.current;
            const added = overlayAddedTimeRef.current.trim();
            exactPvwDrawn = renderExactHtmlBoxesToCanvas(pg, exactPvwOverlay.rawHtml, pw, ph, {
              sourceWidth: exactPvwOverlay.width,
              sourceHeight: exactPvwOverlay.height,
              background: exactPvwOverlay.background,
              transparent: exactPvwOverlay.transparent,
              textOverrides: overlayTextOverridesRef.current,
              matchClockText: `${formatMatchClock(elapsedSec)}${added ? `+${added.replace(/^\+/, "")}` : ""}`,
              wallClockText: overlayLiveWallClockRef.current ? formatLocalWallClock() : undefined,
              tickerOffsetPx: overlayTickerRunningRef.current ? Math.max(0, (now - overlayTickerStartMsRef.current) * 0.11) : 0,
              wipeProgress: 1
            });
          } else if (exactPvwOverlay?.dataUrl) {
            const img = exactOverlayImgCacheRef.current.get(exactPvwOverlay.dataUrl);
            if (img && img.complete && img.naturalWidth > 0) {
              pg.drawImage(img, 0, 0, pw, ph);
              exactPvwDrawn = true;
            }
          }
          if (!exactPvwDrawn && exactPvwOverlay?.rawHtml) {
            const cached = exactHtmlCanvasCacheRef.current.get(`${exactPvwOverlay.id}:${exactPvwOverlay.nonce}`);
            if (cached) {
              pg.drawImage(cached, 0, 0, pw, ph);
              exactPvwDrawn = true;
            }
          }
          const customGraphicInPreview = exactPvwDrawn || (customGraphicPreviewRef.current
            ? drawLiveGraphicTemplate(pg, customGraphicPreviewRef.current, pw, ph)
            : false);
          if (!customGraphicInPreview && graphicsRef.current.enabled) {
            drawBroadcastGraphics(pg, graphicsRef.current, pw, ph);
          } else if (!customGraphicInPreview && showLowerThirdRef.current) {
            pg.fillStyle = "rgba(10,10,10,0.88)";
            pg.fillRect(20, ph - 64, 310, 44);
            pg.fillStyle = "#f2f2f2";
            pg.fillRect(20, ph - 64, 3, 44);
            pg.font = "600 13px Inter, sans-serif";
            pg.fillText(lowerThirdTitleRef.current, 32, ph - 44, 286);
            pg.fillStyle = "#a8a8a8";
            pg.font = "400 9px Inter, sans-serif";
            pg.fillText(lowerThirdSubRef.current, 32, ph - 29, 286);
          }
        }
      }

      // Four-source multiview monitors use the same decoded camera feeds as the switcher.
      multiviewCanvasRefs.current.forEach((monitor, index) => {
        if (!monitor) return;
        const monitorContext = monitor.getContext("2d");
        if (monitorContext) {
          drawFit(
            monitorContext,
            getCamSlotDrawable(index as CamSlotIndex),
            0,
            0,
            monitor.width,
            monitor.height,
            webCamSlotRef.current[index]?.name || `CAM ${index + 1}`
          );
        }
      });

      // Flexible Fullscreen Preview & Operate Mode filmstrip renderer (zero cost when neither is open).
      const fsTarget = fullscreenTargetRef.current;
      if (fsTarget || operateModeRef.current) {
        const renderSceneTo = (targetCanvas: HTMLCanvasElement | null, targetScene: SceneMode, overlay: "program" | "preview" | "none") => {
          if (!targetCanvas) return;
          const fg = targetCanvas.getContext("2d");
          if (!fg) return;
          const fw = targetCanvas.width;
          const fh = targetCanvas.height;
          const netSrc =
            netModeRef.current === "mjpeg"
              ? netImgRef.current
              : netModeRef.current === "video"
                ? netVideoRef.current
                : null;
          if (targetScene === "cam1") drawFit(fg, getCamSlotDrawable(0), 0, 0, fw, fh, webCamSlotRef.current[0]?.name || "CAM 1");
          else if (targetScene === "cam2") drawFit(fg, getCamSlotDrawable(1), 0, 0, fw, fh, webCamSlotRef.current[1]?.name || "CAM 2");
          else if (targetScene === "cam3") drawFit(fg, getCamSlotDrawable(2), 0, 0, fw, fh, webCamSlotRef.current[2]?.name || "CAM 3");
          else if (targetScene === "cam4") drawFit(fg, getCamSlotDrawable(3), 0, 0, fw, fh, webCamSlotRef.current[3]?.name || "CAM 4");
          else if (targetScene === "cam5") drawFit(fg, getCamSlotDrawable(4), 0, 0, fw, fh, webCamSlotRef.current[4]?.name || "CAM 5");
          else if (targetScene === "cam6") drawFit(fg, getCamSlotDrawable(5), 0, 0, fw, fh, webCamSlotRef.current[5]?.name || "CAM 6");
          else if (targetScene === "net") drawFit(fg, netSrc, 0, 0, fw, fh, "NETWORK / IP CAM");
          else if (targetScene === "slate") drawSlate(fg, fw, fh, now);
          else if (targetScene === "split2") {
            drawFit(fg, getCamSlotDrawable(0), 0, 0, fw / 2 - 2, fh, webCamSlotRef.current[0]?.name || "CAM 1");
            drawFit(fg, getCamSlotDrawable(1), fw / 2 + 2, 0, fw / 2 - 2, fh, webCamSlotRef.current[1]?.name || "CAM 2");
          } else if (targetScene === "quad4") {
            drawFit(fg, getCamSlotDrawable(0), 0, 0, fw / 2 - 2, fh / 2 - 2, webCamSlotRef.current[0]?.name || "CAM 1");
            drawFit(fg, getCamSlotDrawable(1), fw / 2 + 2, 0, fw / 2 - 2, fh / 2 - 2, webCamSlotRef.current[1]?.name || "CAM 2");
            drawFit(fg, getCamSlotDrawable(2), 0, fh / 2 + 2, fw / 2 - 2, fh / 2 - 2, webCamSlotRef.current[2]?.name || "CAM 3");
            drawFit(fg, getCamSlotDrawable(3) ?? netSrc, fw / 2 + 2, fh / 2 + 2, fw / 2 - 2, fh / 2 - 2, webCamSlotRef.current[3]?.name || "CAM 4");
          } else if (targetScene === "screen_pip") {
            drawFit(fg, screenVideoRef.current, 0, 0, fw, fh, "SCREEN");
            const pw = fw * 0.265625;
            const ph = fh * 0.266667;
            const margin = fw * 0.01875;
            drawFit(fg, getCamSlotDrawable(0), fw - pw - margin, fh - ph - margin, pw, ph, webCamSlotRef.current[0]?.name || "CAM 1");
            fg.strokeStyle = "#f2f2f2";
            fg.lineWidth = Math.max(2, fw / 640);
            fg.strokeRect(fw - pw - margin, fh - ph - margin, pw, ph);
          }
          if (overlay === "program") {
            const ep = exactOverlayProgramRef.current;
            let exactFsDrawn = false;
            if (ep?.active && ep.overlay.introScene && introLiveCanvasRef.current) {
              fg.drawImage(introLiveCanvasRef.current, 0, 0, fw, fh);
              exactFsDrawn = true;
            } else if (ep?.active && ep.overlay.rawHtml && (ep.overlay.transparent || Object.keys(overlayTextOverridesRef.current).length > 0)) {
              const elapsedSec = overlayClockRunningRef.current
                ? overlayClockBaseSecRef.current + Math.max(0, (now - overlayClockAnchorMsRef.current) / 1000)
                : overlayClockBaseSecRef.current;
              const added = overlayAddedTimeRef.current.trim();
              exactFsDrawn = renderExactHtmlBoxesToCanvas(fg, ep.overlay.rawHtml, fw, fh, {
                sourceWidth: ep.overlay.width,
                sourceHeight: ep.overlay.height,
                background: ep.overlay.background,
                transparent: ep.overlay.transparent,
                textOverrides: overlayTextOverridesRef.current,
                matchClockText: `${formatMatchClock(elapsedSec)}${added ? `+${added.replace(/^\+/, "")}` : ""}`,
                wallClockText: overlayLiveWallClockRef.current ? formatLocalWallClock() : undefined,
                tickerOffsetPx: overlayTickerRunningRef.current ? Math.max(0, (now - overlayTickerStartMsRef.current) * 0.11) : 0,
                wipeProgress: ep.startedAt > 0 ? Math.min(1, Math.max(0, (now - ep.startedAt) / 450)) : 1
              });
            } else if (ep?.active && ep.overlay.dataUrl) {
              const img = exactOverlayImgCacheRef.current.get(ep.overlay.dataUrl);
              if (img && img.complete && img.naturalWidth > 0) {
                fg.drawImage(img, 0, 0, fw, fh);
                exactFsDrawn = true;
              }
            }
            if (!exactFsDrawn && ep?.active && ep.overlay.rawHtml) {
              const cached = exactHtmlCanvasCacheRef.current.get(`${ep.overlay.id}:${ep.overlay.nonce}`);
              if (cached) {
                fg.drawImage(cached, 0, 0, fw, fh);
                exactFsDrawn = true;
              }
            }
            const customOnAir = exactFsDrawn || (customGraphicProgramRef.current
              ? drawLiveGraphicTemplate(fg, customGraphicProgramRef.current, fw, fh)
              : false);
            if (!customOnAir && programGraphicsRef.current.enabled) {
              drawBroadcastGraphics(fg, programGraphicsRef.current, fw, fh);
            }
            if (ftbAlphaRef.current > 0) {
              fg.fillStyle = `rgba(0,0,0,${ftbAlphaRef.current.toFixed(3)})`;
              fg.fillRect(0, 0, fw, fh);
            }
          } else if (overlay === "preview") {
            const epv = exactOverlayPreviewRef.current;
            let exactFsPvw = false;
            if (epv?.introScene && introLiveCanvasRef.current) {
              fg.drawImage(introLiveCanvasRef.current, 0, 0, fw, fh);
              exactFsPvw = true;
            } else if (epv?.rawHtml && (epv.transparent || Object.keys(overlayTextOverridesRef.current).length > 0)) {
              const elapsedSec = overlayClockRunningRef.current
                ? overlayClockBaseSecRef.current + Math.max(0, (now - overlayClockAnchorMsRef.current) / 1000)
                : overlayClockBaseSecRef.current;
              const added = overlayAddedTimeRef.current.trim();
              exactFsPvw = renderExactHtmlBoxesToCanvas(fg, epv.rawHtml, fw, fh, {
                sourceWidth: epv.width,
                sourceHeight: epv.height,
                background: epv.background,
                transparent: epv.transparent,
                textOverrides: overlayTextOverridesRef.current,
                matchClockText: `${formatMatchClock(elapsedSec)}${added ? `+${added.replace(/^\+/, "")}` : ""}`,
                wallClockText: overlayLiveWallClockRef.current ? formatLocalWallClock() : undefined,
                tickerOffsetPx: overlayTickerRunningRef.current ? Math.max(0, (now - overlayTickerStartMsRef.current) * 0.11) : 0,
                wipeProgress: 1
              });
            } else if (epv?.dataUrl) {
              const img = exactOverlayImgCacheRef.current.get(epv.dataUrl);
              if (img && img.complete && img.naturalWidth > 0) {
                fg.drawImage(img, 0, 0, fw, fh);
                exactFsPvw = true;
              }
            }
            if (!exactFsPvw && epv?.rawHtml) {
              const cached = exactHtmlCanvasCacheRef.current.get(`${epv.id}:${epv.nonce}`);
              if (cached) {
                fg.drawImage(cached, 0, 0, fw, fh);
                exactFsPvw = true;
              }
            }
            const customInPvw = exactFsPvw || (customGraphicPreviewRef.current
              ? drawLiveGraphicTemplate(fg, customGraphicPreviewRef.current, fw, fh)
              : false);
            if (!customInPvw && graphicsRef.current.enabled) {
              drawBroadcastGraphics(fg, graphicsRef.current, fw, fh);
            }
          }
        };

        if (fsTarget?.mode === "grid") {
          for (const item of ALL_SCENES) {
            const idx = CAM_SCENES.indexOf(item.id);
            if (idx >= 0 && idx >= visibleCamCountRef.current) continue;
            renderSceneTo(fsGridCanvasRefs.current[item.id] ?? null, item.id, "none");
          }
          // Render live animated Intro / Overlay tile directly inside All Scenes Fullscreen!
          const tileCanvas = fsIntroTileCanvasRef.current;
          const activeTileOverlay = exactOverlayProgramRef.current?.active
            ? exactOverlayProgramRef.current.overlay
            : exactOverlayPreviewRef.current;
          if (tileCanvas && activeTileOverlay) {
            const tg = tileCanvas.getContext("2d");
            if (tg) {
              tg.clearRect(0, 0, tileCanvas.width, tileCanvas.height);
              if (activeTileOverlay.introScene && introLiveCanvasRef.current) {
                tg.drawImage(introLiveCanvasRef.current, 0, 0, tileCanvas.width, tileCanvas.height);
              } else if (activeTileOverlay.rawHtml && (activeTileOverlay.transparent || Object.keys(overlayTextOverridesRef.current).length > 0)) {
                const elapsedSec = overlayClockRunningRef.current
                  ? overlayClockBaseSecRef.current + Math.max(0, (now - overlayClockAnchorMsRef.current) / 1000)
                  : overlayClockBaseSecRef.current;
                const added = overlayAddedTimeRef.current.trim();
                renderExactHtmlBoxesToCanvas(tg, activeTileOverlay.rawHtml, tileCanvas.width, tileCanvas.height, {
                  sourceWidth: activeTileOverlay.width,
                  sourceHeight: activeTileOverlay.height,
                  background: activeTileOverlay.background,
                  transparent: activeTileOverlay.transparent,
                  textOverrides: overlayTextOverridesRef.current,
                  matchClockText: `${formatMatchClock(elapsedSec)}${added ? `+${added.replace(/^\+/, "")}` : ""}`,
                  wallClockText: overlayLiveWallClockRef.current ? formatLocalWallClock() : undefined,
                  tickerOffsetPx: overlayTickerRunningRef.current ? Math.max(0, (now - overlayTickerStartMsRef.current) * 0.11) : 0,
                  wipeProgress: 1
                });
              } else if (activeTileOverlay.dataUrl) {
                const img = exactOverlayImgCacheRef.current.get(activeTileOverlay.dataUrl);
                if (img && img.complete && img.naturalWidth > 0) {
                  tg.drawImage(img, 0, 0, tileCanvas.width, tileCanvas.height);
                } else if (activeTileOverlay.rawHtml) {
                  const cached = exactHtmlCanvasCacheRef.current.get(`${activeTileOverlay.id}:${activeTileOverlay.nonce}`);
                  if (cached) tg.drawImage(cached, 0, 0, tileCanvas.width, tileCanvas.height);
                }
              } else if (activeTileOverlay.rawHtml) {
                const cached = exactHtmlCanvasCacheRef.current.get(`${activeTileOverlay.id}:${activeTileOverlay.nonce}`);
                if (cached) tg.drawImage(cached, 0, 0, tileCanvas.width, tileCanvas.height);
              }
            }
          }
        } else if (fsTarget?.mode === "program") {
          const dst=fsSingleCanvasRef.current;
          if(dst&&programCanvasRef.current)dst.getContext("2d")?.drawImage(programCanvasRef.current,0,0,dst.width,dst.height);
        } else if (fsTarget?.mode === "preview") {
          renderSceneTo(fsSingleCanvasRef.current, previewSceneRef.current, "preview");
        } else if (fsTarget) {
          renderSceneTo(fsSingleCanvasRef.current, fsTarget.scene, "none");
        }

        // Paint live ~10fps source thumbnails in the Go Live Operate Console filmstrip
        if (operateModeRef.current && now - operateStripLastTickRef.current >= 100) {
          operateStripLastTickRef.current = now;
          for (const item of ALL_SCENES) {
            const idx = CAM_SCENES.indexOf(item.id);
            if (idx >= 0 && idx >= visibleCamCountRef.current) continue;
            renderSceneTo(operateStripCanvasRefs.current[item.id] ?? null, item.id, "none");
          }
          const opTile = operateOverlayTileCanvasRef.current;
          const opOverlay = exactOverlayProgramRef.current?.active
            ? exactOverlayProgramRef.current.overlay
            : exactOverlayPreviewRef.current;
          if (opTile) {
            const og = opTile.getContext("2d");
            if (og) {
              og.clearRect(0, 0, opTile.width, opTile.height);
              if (opOverlay?.introScene && introLiveCanvasRef.current) {
                og.drawImage(introLiveCanvasRef.current, 0, 0, opTile.width, opTile.height);
              } else if (opOverlay?.rawHtml && (opOverlay.transparent || Object.keys(overlayTextOverridesRef.current).length > 0)) {
                const elapsedSec = overlayClockRunningRef.current
                  ? overlayClockBaseSecRef.current + Math.max(0, (now - overlayClockAnchorMsRef.current) / 1000)
                  : overlayClockBaseSecRef.current;
                const added = overlayAddedTimeRef.current.trim();
                renderExactHtmlBoxesToCanvas(og, opOverlay.rawHtml, opTile.width, opTile.height, {
                  sourceWidth: opOverlay.width,
                  sourceHeight: opOverlay.height,
                  background: opOverlay.background,
                  transparent: opOverlay.transparent,
                  textOverrides: overlayTextOverridesRef.current,
                  matchClockText: `${formatMatchClock(elapsedSec)}${added ? `+${added.replace(/^\+/, "")}` : ""}`,
                  wallClockText: overlayLiveWallClockRef.current ? formatLocalWallClock() : undefined,
                  tickerOffsetPx: overlayTickerRunningRef.current ? Math.max(0, (now - overlayTickerStartMsRef.current) * 0.11) : 0,
                  wipeProgress: 1
                });
              } else if (opOverlay?.dataUrl) {
                const img = exactOverlayImgCacheRef.current.get(opOverlay.dataUrl);
                if (img && img.complete && img.naturalWidth > 0) {
                  og.drawImage(img, 0, 0, opTile.width, opTile.height);
                }
              } else if (customGraphicProgramRef.current?.active) {
                drawLiveGraphicTemplate(og, customGraphicProgramRef.current, opTile.width, opTile.height);
              } else if (customGraphicPreviewRef.current) {
                drawLiveGraphicTemplate(og, customGraphicPreviewRef.current, opTile.width, opTile.height);
              } else if (graphicsRef.current.enabled) {
                drawBroadcastGraphics(og, graphicsRef.current, opTile.width, opTile.height);
              } else {
                og.fillStyle = "#121218";
                og.fillRect(0, 0, opTile.width, opTile.height);
                og.fillStyle = "#71717a";
                og.font = "600 11px Inter, sans-serif";
                og.textAlign = "center";
                og.textBaseline = "middle";
                og.fillText("GRAPHICS", opTile.width / 2, opTile.height / 2);
              }
            }
          }
        }
      }

      meterFrame++;
      // Live audio waveform & peak monitor (React state throttled to ~10 Hz to avoid 60fps full-studio re-renders)
      if (analyserRef.current && waveCanvasRef.current) {
        analyserRef.current.getByteTimeDomainData(waveData);
        let maxDev = 0;
        for (let i = 0; i < waveData.length; i++) {
          const d = Math.abs(waveData[i] - 128) / 128;
          if (d > maxDev) maxDev = d;
        }
        if (meterFrame % 3 === 0) {
          const nextPeak = Math.min(100, Math.round(maxDev * 140));
          const nextDb = maxDev > 0 ? Math.max(-60, Math.round(20 * Math.log10(maxDev) * 10) / 10) : -60;
          const nextClip = maxDev > 0.94;
          if (nextPeak !== lastPeakSent) {
            lastPeakSent = nextPeak;
            setPeakLevel(nextPeak);
          }
          if (nextDb !== lastDbSent) {
            lastDbSent = nextDb;
            setMicPeakDb(nextDb);
          }
          if (nextClip !== lastClipSent) {
            lastClipSent = nextClip;
            setClipping(nextClip);
          }
        }

        const wc = waveCanvasRef.current;
        const wg = wc.getContext("2d");
        if (wg) {
          wg.fillStyle = "#080808";
          wg.fillRect(0, 0, wc.width, wc.height);
          wg.strokeStyle = maxDev > 0.94 ? "#e5484d" : "#e6e6e6";
          wg.lineWidth = 1.5;
          wg.beginPath();
          for (let i = 0; i < waveData.length; i++) {
            const x = (i / waveData.length) * wc.width;
            const y = (waveData[i] / 255) * wc.height;
            if (i === 0) wg.moveTo(x, y);
            else wg.lineTo(x, y);
          }
          wg.stroke();
        }
      }

      if (meterFrame % 3 === 0 && (extAudioAnalyserLRef.current || extAudioAnalyserRRef.current)) {
        let maxL = 0;
        let maxR = 0;
        if (extAudioAnalyserLRef.current) {
          extAudioAnalyserLRef.current.getByteTimeDomainData(extDataL);
          for (let i = 0; i < extDataL.length; i++) {
            const d = Math.abs(extDataL[i] - 128) / 128;
            if (d > maxL) maxL = d;
          }
        }
        if (extAudioAnalyserRRef.current) {
          extAudioAnalyserRRef.current.getByteTimeDomainData(extDataR);
          for (let i = 0; i < extDataR.length; i++) {
            const d = Math.abs(extDataR[i] - 128) / 128;
            if (d > maxR) maxR = d;
          }
        } else {
          maxR = maxL;
        }
        const peakLPct = Math.min(100, Math.round(maxL * 140));
        const peakRPct = Math.min(100, Math.round(maxR * 140));
        const peakMax = Math.max(maxL, maxR);
        const peakDb = peakMax > 0 ? Math.max(-60, Math.round(20 * Math.log10(peakMax) * 10) / 10) : -60;
        if (peakLPct !== lastExtLSent) {
          lastExtLSent = peakLPct;
          setExtAudioPeakL(peakLPct);
        }
        if (peakRPct !== lastExtRSent) {
          lastExtRSent = peakRPct;
          setExtAudioPeakR(peakRPct);
        }
        if (peakDb !== lastExtDbSent) {
          lastExtDbSent = peakDb;
          setExtAudioPeakDb(peakDb);
        }
      }

      if (meterFrame % 3 === 0 && (masterOutAnalyserLRef.current || masterOutAnalyserRRef.current)) {
        let maxL = 0;
        let maxR = 0;
        if (masterOutAnalyserLRef.current) {
          masterOutAnalyserLRef.current.getByteTimeDomainData(masterDataL);
          for (let i = 0; i < masterDataL.length; i++) {
            const d = Math.abs(masterDataL[i] - 128) / 128;
            if (d > maxL) maxL = d;
          }
        }
        if (masterOutAnalyserRRef.current) {
          masterOutAnalyserRRef.current.getByteTimeDomainData(masterDataR);
          for (let i = 0; i < masterDataR.length; i++) {
            const d = Math.abs(masterDataR[i] - 128) / 128;
            if (d > maxR) maxR = d;
          }
        } else {
          maxR = maxL;
        }
        const mLPct = Math.min(100, Math.round(maxL * 140));
        const mRPct = Math.min(100, Math.round(maxR * 140));
        const mMax = Math.max(maxL, maxR);
        const mDb = mMax > 0 ? Math.max(-60, Math.round(20 * Math.log10(mMax) * 10) / 10) : -60;
        const mClip = mMax >= 0.96;
        if (mLPct !== lastMasterLSent) { lastMasterLSent = mLPct; setMasterOutPeakL(mLPct); }
        if (mRPct !== lastMasterRSent) { lastMasterRSent = mRPct; setMasterOutPeakR(mRPct); }
        if (mDb !== lastMasterDbSent) { lastMasterDbSent = mDb; setMasterOutDb(mDb); }
        if (mClip !== lastMasterClipSent) { lastMasterClipSent = mClip; setMasterOutClip(mClip); }
      }
    };

    forceDrawRef.current = () => {
      lastDrawAt = 0;
      drawFrame();
    };

    const loop = () => {
      drawFrame();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    // Keep Program canvas drawing when browser throttles requestAnimationFrame in a background tab
    // (e.g. while checking YouTube Studio / Facebook Live Producer in another tab) so MediaRecorder never stalls.
    const bgTimer = setInterval(() => {
      if ((rtmpOutputLiveRef.current || recordingRef.current) && performance.now() - lastDrawAt > 150) {
        drawFrame();
      }
    }, 100);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(bgTimer);
      forceDrawRef.current = () => { };
    };
  }, []);

  async function toggleRecording() {
    if(recordBusy.current||recorderRef.current?.state==="inactive")return;
    if(recorderRef.current?.state==="recording") {
      recordBusy.current=true;recorderRef.current.stop();
      if(recTimerRef.current)clearInterval(recTimerRef.current);
      return;
    }
    const canvas=programCanvasRef.current;if(!canvas)return;
    recordBusy.current=true;
    let stream:MediaStream|null=null;
    try {
      const ctx=audioCtxRef.current??new AudioContext({sampleRate:48000});
      audioCtxRef.current=ctx;await ctx.resume();ensureBroadcastBus(ctx);
      const profile=resolveBroadcastEncoderProfile(encoderPresetRef.current);
      stream=canvas.captureStream(Math.min(recFps,profile.fps));
      recordBusRef.current?.stream.getAudioTracks().forEach(t=>stream!.addTrack(t.clone()));
      const media=stream;
      const rec=new MediaRecorder(media,{mimeType:videoMime(),videoBitsPerSecond:recBitrateMbps*1_000_000});
      const journal=new RecordingJournal("Program",rec.mimeType,message=>{
        setStatus("Recording storage failed: "+message);
        if(rec.state!=="inactive")rec.stop();
      });
      journalRef.current=journal;recorderRef.current=rec;
      rec.ondataavailable=e=>journal.add(e.data);
      rec.onerror=()=>setStatus("Program recorder interrupted. Check local recovery.");
      rec.onstop=async()=>{
        media.getTracks().forEach(t=>t.stop());
        if(recTimerRef.current)clearInterval(recTimerRef.current);
        try{
          await journal.close();const blob=await readRecording(journal.info.id);
          if(recordedUrl)URL.revokeObjectURL(recordedUrl);
          setRecordedBlob(blob);setRecordedUrl(URL.createObjectURL(blob));
          setStatus("Recording finalized and retained in local recovery.");
        }catch(error){setStatus("Recording interrupted: "+String(error)+" · open Production → Recording to recover.");}
        finally{journalRef.current=null;recorderRef.current=null;recordBusy.current=false;setRecording(false);}
      };
      rec.start(1000);setRecSeconds(0);setRecording(true);recordBusy.current=false;
      recTimerRef.current=setInterval(()=>setRecSeconds(s=>s+1),1000);
      setStatus("Recording Program to recoverable local chunks.");
    }catch(error){stream?.getTracks().forEach(t=>t.stop());recorderRef.current=null;journalRef.current=null;recordBusy.current=false;setStatus("Recording failed: "+String(error));}
  }

  function stopReplay() {
    const replay=replayRef.current;
    if(replay){replay.video.pause();replay.video.removeAttribute("src");URL.revokeObjectURL(replay.url);replayRef.current=null;}
    setReplayOnAir(false);forceDrawRef.current();
  }
  async function takeReplay(blob:Blob,rate:number) {
    stopReplay();
    const url=URL.createObjectURL(blob),video=document.createElement("video");
    video.src=url;video.muted=true;video.playsInline=true;video.playbackRate=rate;
    const replay={video,url};
    replayRef.current=replay;
    video.onended=()=>{if(replayRef.current===replay)stopReplay();};
    video.onerror=()=>{if(replayRef.current===replay){stopReplay();setStatus("Replay decode failed.");}};
    try{await video.play();if(replayRef.current===replay){setReplayOnAir(true);forceDrawRef.current();}}
    catch(error){if(replayRef.current===replay)stopReplay();setStatus("Replay could not play: "+String(error));}
  }

  const detectAdaptiveNetworkPreset = useCallback(async (opts?: { silent?: boolean }) => {
    if (networkProbeInFlightRef.current) return networkProbeInFlightRef.current;

    const run = (async () => {
      setNetworkProbe(prev => ({ ...prev, checking: true }));

      const nav = navigator as Navigator & {
        connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
      };
      const conn = nav.connection;
      const effectiveType = conn?.effectiveType;
      const downlinkMbps = typeof conn?.downlink === "number" ? conn.downlink : undefined;
      const saveData = Boolean(conn?.saveData);

      let uploadMbps: number | null = null;
      let rttMs: number | null = typeof conn?.rtt === "number" && conn.rtt > 0 ? Math.round(conn.rtt) : null;
      let source: "origin-up" | "cloudflare-up" | "rtt-only" | "navigator-hint" | "safe-fallback" = "safe-fallback";

      const host = window.location.hostname;
      const isLoopback = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";

      try {
        if (isLoopback) {
          // On localhost / Desktop app, origin POST only measures loopback speed.
          // Query the backend internet probe for real outbound RTT + upload speed.
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), 9500);
          try {
            const res = await fetch("/api/live/network-probe?mode=internet", {
              cache: "no-store",
              signal: ac.signal
            });
            if (res.ok) {
              const data = (await res.json()) as {
                uploadMbps?: number | null;
                rttMs?: number | null;
                source?: "cloudflare-up" | "rtt-only" | "unreachable";
              };
              if (typeof data.uploadMbps === "number" && Number.isFinite(data.uploadMbps) && data.uploadMbps > 0) {
                uploadMbps = data.uploadMbps;
                source = "cloudflare-up";
              }
              if (typeof data.rttMs === "number" && Number.isFinite(data.rttMs) && data.rttMs >= 0) {
                rttMs = data.rttMs;
                if (source !== "cloudflare-up") source = "rtt-only";
              }
            }
          } finally {
            clearTimeout(timer);
          }
        } else {
          // Remote server: measure true client -> relay RTT and upload throughput directly.
          const pingStart = performance.now();
          const pingAc = new AbortController();
          const pingTimer = setTimeout(() => pingAc.abort(), 3000);
          try {
            const pingRes = await fetch("/api/live/network-probe?mode=ping", { cache: "no-store", signal: pingAc.signal });
            if (pingRes.ok) rttMs = Math.max(1, Math.round(performance.now() - pingStart));
          } finally {
            clearTimeout(pingTimer);
          }

          const measureOriginUpload = async (byteCount: number, timeoutMs = 4500) => {
            const payload = new Uint8Array(byteCount);
            const upAc = new AbortController();
            const upTimer = setTimeout(() => upAc.abort(), timeoutMs);
            const upStart = performance.now();
            try {
              const upRes = await fetch("/api/live/network-probe", {
                method: "POST",
                cache: "no-store",
                headers: { "Content-Type": "application/octet-stream" },
                body: payload,
                signal: upAc.signal
              });
              const elapsedMs = Math.max(1, performance.now() - upStart);
              if (!upRes.ok) return { ok: false, elapsedMs, mbps: null as number | null, timedOut: false };
              return {
                ok: true,
                elapsedMs,
                mbps: (byteCount * 8) / (elapsedMs / 1000) / 1_000_000,
                timedOut: false
              };
            } catch (err) {
              const elapsedMs = Math.max(1, performance.now() - upStart);
              const timedOut = err instanceof DOMException && err.name === "AbortError";
              return {
                ok: false,
                elapsedMs,
                mbps: timedOut ? Math.max(0.15, ((byteCount * 8) / (timeoutMs / 1000) / 1_000_000) * 0.5) : null,
                timedOut
              };
            } finally {
              clearTimeout(upTimer);
            }
          };

          const stage1 = await measureOriginUpload(192 * 1024);
          if (stage1.mbps !== null) {
            uploadMbps = stage1.mbps;
            source = "origin-up";
            if (stage1.ok && stage1.elapsedMs < 550) {
              const stage2 = await measureOriginUpload(512 * 1024);
              if (stage2.ok && stage2.mbps !== null) uploadMbps = stage2.mbps;
              else if (stage2.timedOut && stage2.mbps !== null) uploadMbps = Math.min(uploadMbps, stage2.mbps);
            }
          }
        }
      } catch {
        // Fall through cleanly to navigator hint / safe low preset.
      }

      if (uploadMbps === null && typeof downlinkMbps === "number" && downlinkMbps > 0 && source === "safe-fallback") {
        source = "navigator-hint";
      }

      const decision = selectAdaptiveBroadcastPreset(uploadMbps, rttMs, {
        effectiveType,
        downlinkMbps,
        saveData
      });

      if(!manualQualityRef.current){encoderPresetRef.current = decision.preset;
      setEncoderPreset(decision.preset);}
      setNetworkProbe({
        checking: false,
        checkedAt: Date.now(),
        uploadMbps: uploadMbps !== null ? Number(uploadMbps.toFixed(2)) : null,
        rttMs,
        source,
        quality: decision.networkQuality,
        reason: decision.reason
      });

      if (!opts?.silent) {
        setStatus(`Auto quality: ${decision.profile.label} (${decision.profile.videoBitrate}) — ${decision.reason}`);
      }
      return {
        preset: decision.preset,
        uploadMbps,
        rttMs,
        reason: decision.reason
      };
    })();

    networkProbeInFlightRef.current = run;
    try {
      return await run;
    } finally {
      if (networkProbeInFlightRef.current === run) {
        networkProbeInFlightRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void detectAdaptiveNetworkPreset({ silent: true });
    }, 650);
    return () => clearTimeout(timer);
  }, [detectAdaptiveNetworkPreset]);

  async function startRtmpOutput(
    isAutomaticRetry = false,
    overrideTargets?: Array<{ id: string; url: string }>
  ) {
    if (rtmpOutputStartingRef.current || rtmpRecorderRef.current?.state === "recording") {
      return;
    }
    if (!isAutomaticRetry) {
      rtmpAutoReconnectEnabledRef.current = true;
      rtmpReconnectAttemptsRef.current = 0;
      if (rtmpReconnectTimerRef.current) {
        clearTimeout(rtmpReconnectTimerRef.current);
        rtmpReconnectTimerRef.current = null;
      }
    }
    const targets =
      overrideTargets && overrideTargets.length > 0
        ? overrideTargets
        : isAutomaticRetry && lastRtmpTargetsRef.current.length > 0
          ? lastRtmpTargetsRef.current
          : [
            { id: "primary", url: rtmpOutputUrl.trim() },
            { id: "secondary", url: rtmpOutputUrl2.trim() },
            { id: "tertiary", url: rtmpOutputUrl3.trim() }
          ].filter(item => item.url);
    const desktopTransport=Boolean((window as Window & {drixDesktop?:{startRtmpDestinations?:unknown}}).drixDesktop?.startRtmpDestinations);
    const validScheme=desktopTransport?/^(rtmps?|srt|rist):\/\//i:/^rtmps?:\/\//i;
    if (targets.length < 1 || targets.length > 3 || targets.some(item => !validScheme.test(item.url) || /[\s]/.test(item.url))) {
      rtmpAutoReconnectEnabledRef.current = false;
      setRtmpOutputLive(false);
      setRtmpConnectionState("standby");
      setRtmpConnectionDetail("");
      setStatus("Connect a platform or enter a valid custom destination. SRT caller and RIST require the desktop app.");
      return;
    }
    lastRtmpTargetsRef.current = targets;
    lastRtmpAbortErrorRef.current = null;
    const desktop = (window as Window & {
      drixDesktop?: {
        startRtmpDestinations?: (items: { id: string; url: string }[], options?: { preset?: BroadcastEncoderPreset; hasAudioTrack?: boolean }) => Promise<{ ok: boolean; error?: string; started?: string[]; failed?: { id: string; error: string }[] }>;
        writeRtmpDestinationChunk?: (chunk: ArrayBuffer) => void;
        stopRtmpDestinations?: () => Promise<{ ok: boolean }>;
        startRtmpOutput?: (url: string, options?: { preset?: BroadcastEncoderPreset; hasAudioTrack?: boolean }) => Promise<{ ok: boolean; error?: string }>;
        writeRtmpChunk?: (chunk: ArrayBuffer) => void;
        stopRtmpOutput?: () => Promise<{ ok: boolean }>;
        onRtmpStatus?: (callback: (event: { state: string; detail: string; at?: number } | string) => void) => () => void;
      };
    }).drixDesktop;
    const canvas = programCanvasRef.current;
    if (!canvas) return;
    rtmpOutputStartingRef.current = true;
    setRtmpOutputStarting(true);
    setRtmpDestinationStatuses({});

    // Ensure continuous 48 kHz broadcast audio bus exists even if no mic is connected yet
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AC();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") {
        await Promise.race([
          ctx.resume(),
          new Promise<void>(resolve => setTimeout(resolve, 1000))
        ]);
      }
      ensureBroadcastBus(ctx);
    } catch {
      // proceed — server relay also attaches paced silent audio safety fallback
    }

    const audioReady = Boolean(
      audioCtxRef.current?.state === "running" &&
      mixDestRef.current &&
      mixDestRef.current.stream.getAudioTracks().some(track => track.readyState === "live")
    );

    // Always auto-select safe output quality right before going live (never force 1080p/4K).
    let activePreset: BroadcastEncoderPreset = encoderPresetRef.current;
    if (!isAutomaticRetry && !manualQuality) {
      setRtmpConnectionState("connecting");
      setRtmpConnectionDetail("Checking your network speed to pick the best broadcast quality…");
      setStatus("Checking network speed before going live…");
      const probeResult = await detectAdaptiveNetworkPreset({ silent: true });
      activePreset = probeResult.preset;
    } else if (
      lastRtmpAbortErrorRef.current &&
      /stalled|timed out|congested|queue/i.test(lastRtmpAbortErrorRef.current)
    ) {
      activePreset = stepDownAdaptiveBroadcastPreset(encoderPresetRef.current);
      encoderPresetRef.current = activePreset;
      setEncoderPreset(activePreset);
      setNetworkProbe(prev => ({
        ...prev,
        reason: `Stepped down to ${resolveBroadcastEncoderProfile(activePreset).shortLabel} for unstable upload.`
      }));
    }

    const useDesktopBridge = Boolean(desktop?.startRtmpDestinations || desktop?.startRtmpOutput);
    const profile = resolveBroadcastEncoderProfile(activePreset);

    // Wait one animation frame so the backing program canvas matches the auto-selected dimensions.
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

    try {
      if (useDesktopBridge && desktop) {
        const result: { ok: boolean; error?: string; failed?: { id: string; error: string }[] } = desktop.startRtmpDestinations
          ? await desktop.startRtmpDestinations(targets, { preset: activePreset, hasAudioTrack: audioReady })
          : targets.length === 1 && desktop.startRtmpOutput
            ? await desktop.startRtmpOutput(targets[0].url, { preset: activePreset, hasAudioTrack: audioReady })
            : { ok: false, error: "This desktop build does not support multiple destinations." };
        if (!result.ok) throw new Error(result.error || "Could not start an RTMP destination.");
        if (result.failed?.length) {
          setRtmpDestinationStatuses(current => {
            const updated = { ...current };
            result.failed?.forEach(item => { updated[item.id] = { state: "error", detail: item.error }; });
            return updated;
          });
        }
      } else {
        // Seamless Browser Live Streaming via DRIX Server FFmpeg RTMP Relay!
        const startAbort = new AbortController();
        const startTimer = setTimeout(() => startAbort.abort(), 15_000);
        let startRes: Response;
        try {
          startRes = await fetch("/api/live/rtmp", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            signal: startAbort.signal,
            body: JSON.stringify({ destinations: targets, preset: activePreset, hasAudioTrack: audioReady })
          });
        } finally {
          clearTimeout(startTimer);
        }
        const startJson = (await startRes.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          ingestToken?: string;
          failed?: Array<{ id: string; error: string }>;
          session?: {
            sessionId: string;
            targetBitrateKbps?: number;
            encoderLabel?: string;
            encodingMode?: "single" | "tee" | "multi";
            droppedChunks?: number;
            destinations: Array<{ id: string; state: string; detail: string; fps: number; bitrateKbps: number }>;
            uptimeSec: number;
          };
        };
        if (!startRes.ok || !startJson.ok || !startJson.session?.sessionId) {
          const startErr = startJson.error || `Could not start live broadcast relay (HTTP ${startRes.status}).`;
          if (isNonRetryableRtmpError(startErr, startRes.status)) {
            rtmpAutoReconnectEnabledRef.current = false;
          }
          throw new Error(startErr);
        }
        webRtmpAbortedRef.current = false;
        webRtmpPendingChunksRef.current = 0;
        webRtmpSessionIdRef.current = startJson.session.sessionId;
        webRtmpTokenRef.current = startJson.ingestToken || null;
        if (startJson.session.encoderLabel || startJson.session.encodingMode) {
          setLiveTelemetry(prev => ({
            ...prev,
            targetBitrateKbps: startJson.session?.targetBitrateKbps || prev.targetBitrateKbps,
            encoderLabel: startJson.session?.encoderLabel || prev.encoderLabel,
            encodingMode: startJson.session?.encodingMode || prev.encodingMode,
            droppedChunks: startJson.session?.droppedChunks ?? 0
          }));
        }
        if (startJson.failed?.length) {
          setRtmpDestinationStatuses(current => {
            const updated = { ...current };
            startJson.failed?.forEach(item => { updated[item.id] = { state: "error", detail: item.error }; });
            return updated;
          });
        }
      }

      const stream = canvas.captureStream(profile.fps);
      if (audioReady && mixDestRef.current) {
        mixDestRef.current.stream
          .getAudioTracks()
          .filter(track => track.readyState === "live")
          .forEach(track => {
            try {
              stream.addTrack(track.clone());
            } catch {
              // continue with video + server silent audio fallback
            }
          });
      }
      // Prefer VP8+Opus first: most reliable Chromium MediaRecorder -> FFmpeg matroska live stream
      const mimeCandidates = audioReady
        ? [
          "video/webm;codecs=vp8,opus",
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=h264,opus",
          "video/webm"
        ]
        : [
          "video/webm;codecs=vp8",
          "video/webm;codecs=vp9",
          "video/webm"
        ];
      const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || "video/webm";
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: profile.captureBitrate,
        ...(audioReady ? { audioBitsPerSecond: profile.audioCaptureBitrate } : {})
      });
      rtmpWriteQueueRef.current = Promise.resolve();
      const abortWebRelay = (msg: string, httpStatus?: number) => {
        if (webRtmpAbortedRef.current) return;
        console.warn("[DRIX Live] Relay aborted:", msg, httpStatus ?? "");
        lastRtmpAbortErrorRef.current = msg;
        if (isNonRetryableRtmpError(msg, httpStatus)) {
          rtmpAutoReconnectEnabledRef.current = false;
        }
        webRtmpAbortedRef.current = true;
        webRtmpSessionIdRef.current = null;
        webRtmpTokenRef.current = null;
        try {
          webRtmpAbortControllerRef.current?.abort();
        } catch {
          // ignore
        }
        webRtmpAbortControllerRef.current = null;
        webRtmpPendingChunksRef.current = 0;
        setRtmpOutputLive(false);
        setRtmpConnectionState("error");
        setStatus(`Live stream alert: ${msg}`);
        setRtmpConnectionDetail(msg);
        if (!useDesktopBridge && rtmpRecorderRef.current?.state === "recording") {
          try {
            rtmpRecorderRef.current.stop();
          } catch {
            // ignore
          }
        }
      };
      recorder.onerror = event => {
        const mediaErr = (event as Event & { error?: { message?: string; name?: string } }).error;
        const msg = mediaErr?.message || mediaErr?.name || "Browser media encoder stopped unexpectedly.";
        abortWebRelay(msg);
      };
      recorder.ondataavailable = event => {
        if (!event.data.size) return;
        if (!useDesktopBridge && (webRtmpAbortedRef.current || !webRtmpSessionIdRef.current)) return;
        if (!useDesktopBridge && webRtmpPendingChunksRef.current >= 40) {
          abortWebRelay("Upload queue stalled — lowering stream quality automatically and reconnecting…");
          return;
        }
        if (!useDesktopBridge) webRtmpPendingChunksRef.current += 1;
        const blobData = event.data;
        rtmpWriteQueueRef.current = rtmpWriteQueueRef.current.then(async () => {
          if (!useDesktopBridge && (webRtmpAbortedRef.current || !webRtmpSessionIdRef.current)) return;
          const chunk = await blobData.arrayBuffer();
          if (useDesktopBridge && desktop) {
            if (desktop.writeRtmpDestinationChunk) desktop.writeRtmpDestinationChunk(chunk);
            else desktop.writeRtmpChunk?.(chunk);
          } else if (webRtmpSessionIdRef.current && !webRtmpAbortedRef.current) {
            const sid = webRtmpSessionIdRef.current;
            const token = webRtmpTokenRef.current;
            const headers: Record<string, string> = { "Content-Type": "application/octet-stream" };
            if (token) headers["X-Drix-Stream-Token"] = token;
            const putAbort = new AbortController();
            webRtmpAbortControllerRef.current = putAbort;
            const putTimer = setTimeout(() => putAbort.abort(), 20_000);
            let putRes: Response;
            try {
              putRes = await fetch(`/api/live/rtmp?sessionId=${encodeURIComponent(sid)}`, {
                method: "PUT",
                credentials: "same-origin",
                headers,
                signal: putAbort.signal,
                body: chunk
              });
            } finally {
              clearTimeout(putTimer);
              if (webRtmpAbortControllerRef.current === putAbort) {
                webRtmpAbortControllerRef.current = null;
              }
            }
            const putJson = (await putRes.json().catch(() => ({}))) as {
              ok?: boolean;
              error?: string;
              session?: {
                active: boolean;
                uptimeSec: number;
                targetBitrateKbps?: number;
                encoderLabel?: string;
                encodingMode?: "single" | "tee" | "multi";
                droppedChunks?: number;
                destinations: Array<{ id: string; state: string; detail: string; fps: number; bitrateKbps: number }>;
              };
            };
            if (putJson.session) {
              const statusMap: Record<string, { state: string; detail: string }> = {};
              let bestFps = 0;
              let bestKbps = 0;
              let anyPublishing = false;
              for (const d of putJson.session.destinations) {
                statusMap[d.id] = { state: d.state, detail: d.detail };
                if (d.state === "publishing") anyPublishing = true;
                bestFps = Math.max(bestFps, d.fps || 0);
                bestKbps = Math.max(bestKbps, d.bitrateKbps || 0);
              }
              setRtmpDestinationStatuses(statusMap);
              setLiveTelemetry({
                fps: bestFps,
                bitrateKbps: bestKbps,
                targetBitrateKbps: putJson.session.targetBitrateKbps || Math.round(profile.captureBitrate / 1000),
                uptimeSec: putJson.session.uptimeSec,
                transport: "web",
                encoderLabel: putJson.session.encoderLabel || "",
                encodingMode: putJson.session.encodingMode || null,
                droppedChunks: putJson.session.droppedChunks || 0
              });
              if (anyPublishing && !webRtmpAbortedRef.current) {
                rtmpReconnectAttemptsRef.current = 0;
                setRtmpConnectionState("publishing");
                setRtmpConnectionDetail(`LIVE · ${profile.width}×${profile.height} · ${bestFps || profile.fps} fps · ${bestKbps || Math.round(profile.captureBitrate / 1000)} kbps`);
              }
            }
            if (!putRes.ok || !putJson.ok) {
              const errMsg =
                putJson.error ||
                (putRes.status === 401
                  ? "Session expired — please sign in again."
                  : putRes.status >= 500
                    ? `Live relay server error (HTTP ${putRes.status}).`
                    : "Live broadcast connection dropped.");
              abortWebRelay(errMsg, putRes.status);
            }
          }
        }).catch(error => {
          if (webRtmpAbortedRef.current) return;
          const isTimeout = error instanceof DOMException && error.name === "AbortError";
          const msg = isTimeout
            ? "Live relay request timed out — retrying at a lower quality for your network."
            : error instanceof Error
              ? error.message
              : "Unable to forward media chunk";
          abortWebRelay(msg);
        }).finally(() => {
          if (!useDesktopBridge && webRtmpPendingChunksRef.current > 0) {
            webRtmpPendingChunksRef.current -= 1;
          }
        });
      };
      recorder.onstop = () => {
        if (webRtmpPollTimerRef.current) {
          clearInterval(webRtmpPollTimerRef.current);
          webRtmpPollTimerRef.current = null;
        }
        const hadAbortError = webRtmpAbortedRef.current;
        const finishedRecorder = recorder;
        finishedRecorder.stream.getTracks().forEach(track => track.stop());
        if (rtmpRecorderRef.current === finishedRecorder) {
          rtmpRecorderRef.current = null;
        }
        void rtmpWriteQueueRef.current.finally(async () => {
          if (useDesktopBridge && desktop) {
            if (desktop.stopRtmpDestinations) await desktop.stopRtmpDestinations();
            else await desktop.stopRtmpOutput?.();
          } else if (webRtmpSessionIdRef.current) {
            const sid = webRtmpSessionIdRef.current;
            const token = webRtmpTokenRef.current;
            webRtmpSessionIdRef.current = null;
            webRtmpTokenRef.current = null;
            const headers: Record<string, string> = {};
            if (token) headers["X-Drix-Stream-Token"] = token;
            await fetch(`/api/live/rtmp?sessionId=${encodeURIComponent(sid)}`, {
              method: "DELETE",
              credentials: "same-origin",
              headers
            }).catch(() => { });
          }
          setRtmpOutputLive(false);
          setLiveTelemetry({
            fps: 0,
            bitrateKbps: 0,
            targetBitrateKbps: 0,
            uptimeSec: 0,
            transport: null,
            encoderLabel: "",
            encodingMode: null,
            droppedChunks: 0
          });
          const abortReason = lastRtmpAbortErrorRef.current;
          if (rtmpAutoReconnectEnabledRef.current) {
            scheduleRtmpReconnect(abortReason || "Live broadcast stream disconnected.");
          } else if (hadAbortError || abortReason) {
            setRtmpConnectionState("error");
            if (abortReason) {
              setRtmpConnectionDetail(abortReason);
              setStatus(`Live stream alert: ${abortReason}`);
            }
          } else {
            setRtmpConnectionState("standby");
            setRtmpConnectionDetail("");
            setStatus("Live broadcast stopped cleanly.");
          }
        });
      };
      rtmpRecorderRef.current = recorder;
      // 500ms timeslice balances sub-second scene switching with reliable HTTP relay throughput
      recorder.start(500);
      setRtmpOutputLive(true);
      setRtmpConnectionState("connecting");
      setLiveTelemetry(prev => ({
        ...prev,
        fps: profile.fps,
        bitrateKbps: Math.round(profile.captureBitrate / 1000),
        targetBitrateKbps: Math.round(profile.captureBitrate / 1000),
        uptimeSec: 0,
        transport: useDesktopBridge ? "desktop" : "web"
      }));
      setRtmpConnectionDetail(`Starting ${profile.label} (${profile.videoBitrate}) broadcast…`);
      setStatus(`Going LIVE (${profile.label} · ${targets.length} channel${targets.length > 1 ? "s" : ""})…`);
    } catch (error) {
      if (useDesktopBridge && desktop) {
        if (desktop.stopRtmpDestinations) await desktop.stopRtmpDestinations();
        else await desktop.stopRtmpOutput?.();
      } else if (webRtmpSessionIdRef.current) {
        const sid = webRtmpSessionIdRef.current;
        const token = webRtmpTokenRef.current;
        webRtmpSessionIdRef.current = null;
        webRtmpTokenRef.current = null;
        const headers: Record<string, string> = {};
        if (token) headers["X-Drix-Stream-Token"] = token;
        await fetch(`/api/live/rtmp?sessionId=${encodeURIComponent(sid)}`, {
          method: "DELETE",
          credentials: "same-origin",
          headers
        }).catch(() => { });
      }
      const isTimeout = error instanceof DOMException && error.name === "AbortError";
      const message = isTimeout
        ? "Live relay server took too long to start. Restart DRIX STUDIO and try again."
        : error instanceof Error
          ? error.message
          : "Unknown error";
      lastRtmpAbortErrorRef.current = message;
      if (isNonRetryableRtmpError(message)) {
        rtmpAutoReconnectEnabledRef.current = false;
      }
      setRtmpConnectionState("error");
      setRtmpConnectionDetail(message);
      setStatus(`Go Live failed: ${message}`);
      if (rtmpAutoReconnectEnabledRef.current) scheduleRtmpReconnect(message);
    } finally {
      rtmpOutputStartingRef.current = false;
      setRtmpOutputStarting(false);
    }
  }
  startRtmpOutputRef.current = startRtmpOutput;

  function scheduleRtmpReconnect(reason: string) {
    if (!rtmpAutoReconnectEnabledRef.current || rtmpReconnectTimerRef.current) return;
    if (isNonRetryableRtmpError(reason)) {
      rtmpAutoReconnectEnabledRef.current = false;
      setRtmpConnectionState("error");
      setRtmpConnectionDetail(reason);
      setStatus(`Live stream alert: ${reason}`);
      return;
    }
    const attempt = rtmpReconnectAttemptsRef.current + 1;
    if (attempt > 6) {
      rtmpAutoReconnectEnabledRef.current = false;
      setRtmpConnectionState("disconnected");
      setRtmpConnectionDetail(`Automatic recovery stopped after six attempts (${reason}). Check the ingest URL and network, then restart manually.`);
      setStatus("RTMP automatic reconnection stopped after six attempts.");
      return;
    }
    rtmpReconnectAttemptsRef.current = attempt;
    const delayMs = Math.min(30000, 1000 * (2 ** (attempt - 1)));
    setRtmpConnectionState("reconnecting");
    setRtmpConnectionDetail(`Retry ${attempt}/6 in ${Math.ceil(delayMs / 1000)}s · ${reason}`);
    setStatus(`RTMP reconnecting in ${Math.ceil(delayMs / 1000)} seconds (attempt ${attempt}/6)…`);
    rtmpReconnectTimerRef.current = setTimeout(() => {
      rtmpReconnectTimerRef.current = null;
      if (rtmpAutoReconnectEnabledRef.current) {
        void startRtmpOutputRef.current?.(true, lastRtmpTargetsRef.current);
      }
    }, delayMs);
  }

  rtmpReconnectHandlerRef.current = () => {
    if (rtmpAutoReconnectEnabledRef.current) {
      scheduleRtmpReconnect(lastRtmpAbortErrorRef.current || "Publisher connection was lost.");
    }
  };

  function stopRtmpOutput() {
    rtmpAutoReconnectEnabledRef.current = false;
    lastRtmpAbortErrorRef.current = null;
    if (rtmpReconnectTimerRef.current) {
      clearTimeout(rtmpReconnectTimerRef.current);
      rtmpReconnectTimerRef.current = null;
    }
    rtmpReconnectAttemptsRef.current = 0;
    try {
      webRtmpAbortControllerRef.current?.abort();
    } catch {
      // ignore
    }
    webRtmpAbortControllerRef.current = null;

    // Also explicitly end active broadcasts on all connected platforms (YouTube, Facebook, etc.)
    const broadcastsToEnd = activeLiveTargetsRef.current.map(t => ({
      platform: t.platform,
      broadcastId: t.broadcastId
    }));
    activeLiveTargetsRef.current = [];
    if (broadcastsToEnd.length > 0) {
      void fetch("/api/live/end-live", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ broadcasts: broadcastsToEnd })
      })
        .then(res => res.json().catch(() => null))
        .then((data: { results?: Array<{ platform: string; detail: string }> } | null) => {
          const summary = data?.results?.map(r => r.detail).filter(Boolean).join(" · ");
          if (summary) setStatus(summary);
        })
        .catch(() => { });
    }

    if (rtmpRecorderRef.current?.state === "recording") {
      rtmpRecorderRef.current.stop();
    } else {
      setRtmpOutputLive(false);
      setLiveTelemetry({
        fps: 0,
        bitrateKbps: 0,
        targetBitrateKbps: 0,
        uptimeSec: 0,
        transport: null,
        encoderLabel: "",
        encodingMode: null,
        droppedChunks: 0
      });
      setRtmpConnectionState("standby");
      setRtmpConnectionDetail("");
      setStatus("Live broadcast stopped cleanly on DRIX STUDIO and connected platforms.");
    }
  }

  async function startNdiOutput() {
    const name = ndiSourceName.trim();
    if (!name || name.length > 253) {
      setStatus("Enter an NDI source name up to 253 characters.");
      return;
    }
    const desktop = (window as Window & {
      drixDesktop?: {
        startNdiOutput: (sourceName: string) => Promise<{ ok: boolean; error?: string }>;
      };
    }).drixDesktop;
    if (!desktop?.startNdiOutput) {
      setStatus("NDI output requires DRIX STUDIO Desktop.");
      return;
    }
    setNdiOutputStarting(true);
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AC();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();
      ensureBroadcastBus(ctx);
      const result = await desktop.startNdiOutput(name);
      if (!result.ok) throw new Error(result.error || "Could not start the NDI sender.");
      setNdiOutputLive(true);
      setStatus(`NDI source “${name}” is publishing Program video and the post-master stereo broadcast mix.`);
    } catch (error) {
      setNdiOutputLive(false);
      setStatus(`NDI start failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setNdiOutputStarting(false);
    }
  }

  async function stopNdiOutput() {
    const desktop = (window as Window & {
      drixDesktop?: { stopNdiOutput?: () => Promise<{ ok: boolean }> };
    }).drixDesktop;
    await desktop?.stopNdiOutput?.();
    setNdiOutputLive(false);
    setStatus("NDI output stopped.");
  }

  async function handleSaveRecordingToProject() {
    if (!recordedBlob || !targetProjectId) return;
    setSavingToProject(true);
    setStatus("Uploading live recording to DRIX STUDIO Media Library…");
    try {
      const supabase = createClient();
      const nowStamp = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const format=recordingFormat(recordedBlob.type);
      const filename = `Live Broadcast ${nowStamp.getFullYear()}-${pad(nowStamp.getMonth() + 1)}-${pad(nowStamp.getDate())} ${pad(nowStamp.getHours())}-${pad(nowStamp.getMinutes())}.${format.extension}`;
      const objectPath = `${targetProjectId}/${crypto.randomUUID()}-${filename}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, recordedBlob, { contentType: format.mime, upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { error: dbErr } = await supabase.from("media_assets").insert({
        project_id: targetProjectId,
        uploaded_by: userId,
        bucket_id: "project-media",
        object_path: objectPath,
        original_filename: filename,
        media_type: "video",
        mime_type: format.mime,
        size_bytes: recordedBlob.size,
        metadata: { folder: "Live Recordings", estimatedDurationMs: recSeconds>0?recSeconds*1000:null }
      });
      if (dbErr) { await supabase.storage.from("project-media").remove([objectPath]); throw new Error(dbErr.message); }
      setStatus(`Saved ${filename} to your project Media Library.`);
    } catch (err) {
      setStatus(`Upload failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setSavingToProject(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex h-screen w-screen flex-col gap-2 overflow-hidden bg-[#060608] p-2.5 text-[#f5f5f7]">
      {/* Subtle Apple × Suno ambient dark background glow (exact colors, zero GPU blur) */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(58vw 58vw at 12% 10%, rgba(209,26,42,0.16) 0%, rgba(6,6,8,0) 70%), radial-gradient(52vw 52vw at 90% 92%, rgba(48,209,88,0.08) 0%, rgba(6,6,8,0) 72%), #060608"
        }}
      />

      <ProductionDesk open={productionOpen} close={()=>setProductionOpen(false)} scene={scene}
        take={next=>switchScene(next,"cut")} preview={next=>{previewSceneRef.current=next;setPreviewScene(next);forceDrawRef.current();}}
        emergency={()=>{setSlateMode("brb");slateModeRef.current="brb";setSlateTitle("PROGRAM INTERRUPTED");slateTitleRef.current="PROGRAM INTERRUPTED";setSlateSubtitle("We will return shortly");slateSubtitleRef.current="We will return shortly";switchScene("slate","cut");setStatus("Emergency slate on Program.");}}
        camera={slot=>camVideoRefs.current[slot]??null} cameraStream={slot=>camStreamRefs.current[slot]??null} cameraCheckable={slot=>!webCameras.some(c=>c.assignedSlot===slot)} guardianEnabled={!productionLayers&&!replayOnAir} cameraCount={visibleCamCount}
        isLive={rtmpOutputLive||ndiOutputLive} recording={recording} fps={liveTelemetry.fps} fpsTarget={resolveBroadcastEncoderProfile(encoderPreset).fps}
        kbps={liveTelemetry.bitrateKbps} targetKbps={liveTelemetry.targetBitrateKbps} dropped={liveTelemetry.droppedChunks} masterDb={masterOutDb} clip={masterOutClip}
        mic={micLive&&!micMuted} external={extAudioLive&&!extAudioMuted} onCaption={text=>{captionRef.current=text;setManualCaption(text);forceDrawRef.current();}}
        onGraphics={(title,subtitle)=>{setLowerThirdTitle(title);setLowerThirdSub(subtitle);setShowLowerThird(!!title||!!subtitle);setProgramGraphics(g=>({...g,enabled:false}));setCustomGraphicProgram(null);setExactOverlayProgram(null);forceDrawRef.current();}}
        onLayers={layers=>{stopReplay();layerRef.current=layers;setProductionLayers(layers);forceDrawRef.current();}}
        micDelay={micDelayMs} setMicDelay={setMicDelayMs} recordGain={recordTrim} setRecordGain={setRecordTrim}
        monitorGain={monitorTrim} setMonitorGain={setMonitorTrim} minusMic={minusMic} setMinusMic={setMinusMic}
        manualQuality={manualQuality} setManualQuality={setManualQuality} profile={encoderPreset} setProfile={p=>{encoderPresetRef.current=p;setEncoderPreset(p);}}
        onRemote={()=>void openMobileRemote()} onStopReplay={stopReplay} onReplay={(blob,rate)=>{setProductionOpen(false);void takeReplay(blob,rate);}}/>
      {/* PERMANENT UNIFIED FULL-SCREEN LIVE STUDIO TOP BAR */}
      <header className="glass-panel flex h-11 shrink-0 items-center justify-between gap-2 rounded-xl px-2.5 sm:px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            title="Back to DRIX Studio"
            aria-label="Back to DRIX Studio"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="text-[14px] font-bold tracking-tight text-[#ff3746]">DRIX</span>
          <span className="h-3.5 w-px bg-white/[0.12]" />
          <nav className="flex items-center gap-0.5 overflow-x-auto" aria-label="Live studio views">
            {(
              [
                { id: "operate", label: "OPERATE" },
                { id: "stream", label: "STREAM" },
                { id: "cameras", label: "CAMERAS" },
                { id: "audio", label: "AUDIO" },
                { id: "graphics", label: "GRAPHICS" },
                { id: "media", label: "MEDIA" }
              ] as const
            ).map(tab => {
              const active = studioView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStudioView(tab.id);
                    setOperateDspOpen(false);
                    if (tab.id === "audio" || tab.id === "graphics" || tab.id === "media") {
                      setActiveControlTab(tab.id);
                    } else if (tab.id === "cameras") {
                      setActiveControlTab("multiview");
                    }
                  }}
                  className={`h-7 shrink-0 rounded-lg px-2.5 text-[10.5px] font-semibold tracking-wide transition cursor-pointer ${
                    active
                      ? "bg-white/[0.15] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                      : "text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
          <button type="button" className="h-7 shrink-0 rounded-lg border border-white/15 bg-white/[.08] px-2.5 text-[10px] font-semibold" onClick={()=>setProductionOpen(true)}>PRODUCTION</button>
          {replayOnAir&&<button type="button" className="rounded bg-[#b81735] p-1 text-xs" onClick={stopReplay}>RETURN LIVE</button>}
          <span className="hidden h-3.5 w-px bg-white/[0.12] md:inline-block" />
          <span
            className={`hidden h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 font-mono text-[10px] font-semibold md:inline-flex ${
              rtmpOutputLive
                ? "bg-[#d3112e]/25 text-[#ff453a] ring-1 ring-[#ff3746]/45"
                : "bg-[#30d158]/15 text-[#30d158] ring-1 ring-[#30d158]/35"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${rtmpOutputLive ? "bg-[#ff3746] animate-pulse" : "bg-[#30d158]"}`} />
            {rtmpOutputLive
              ? `LIVE · ${formatDuration(liveTelemetry.uptimeSec)} · ${liveTelemetry.fps || resolveBroadcastEncoderProfile(encoderPreset).fps}fps`
              : `READY · ${resolveBroadcastEncoderProfile(encoderPreset).shortLabel}`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void detectAdaptiveNetworkPreset()}
            disabled={networkProbe.checking || rtmpOutputLive || rtmpOutputStarting}
            title={networkProbe.reason || "Click to re-check adaptive network speed"}
            className="hidden items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-[#c7c7cc] hover:bg-white/[0.08] disabled:opacity-60 xl:inline-flex cursor-pointer"
          >
            <Wifi className={`h-3 w-3 ${networkProbe.checking ? "animate-pulse text-[#a1a1aa]" : networkProbe.quality === "poor" ? "text-[#ff453a]" : networkProbe.quality === "low" || networkProbe.quality === "fair" ? "text-[#ffd60a]" : "text-[#30d158]"}`} />
            {networkProbe.checking
              ? "Auto…"
              : `Auto ${resolveBroadcastEncoderProfile(encoderPreset).shortLabel}${networkProbe.uploadMbps !== null ? ` · ${networkProbe.uploadMbps.toFixed(1)}M` : ""}`}
          </button>
          <button
            type="button"
            onClick={() => openFullscreen({ mode: "grid" })}
            title="All scenes fullscreen grid"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.11] bg-white/[0.05] px-2.5 text-[10.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.11] cursor-pointer"
          >
            <LayoutGrid className="h-3 w-3" />
            <span className="hidden lg:inline">Multiview</span>
          </button>
          <button
            type="button"
            onClick={() => void toggleRecording()}
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[10.5px] font-semibold cursor-pointer ${
              recording
                ? "border-[#ff3746]/60 bg-[#d3112e] text-white"
                : "border-white/[0.11] bg-white/[0.05] text-[#f5f5f7] hover:bg-white/[0.11]"
            }`}
          >
            {recording ? <Square className="h-3 w-3" /> : <Circle className="h-3 w-3 fill-current text-[#ff453a]" />}
            <span>{recording ? formatDuration(recSeconds) : "Rec"}</span>
          </button>
          <button
            type="button"
            onClick={() => void openMobileRemote()}
            className={`hidden h-7 items-center gap-1 rounded-lg border px-2.5 text-[10.5px] font-medium sm:inline-flex cursor-pointer ${
              remoteMobileConnected
                ? "border-[#30d158]/40 bg-[#30d158]/15 text-[#30d158]"
                : "border-white/[0.11] bg-white/[0.05] text-[#f5f5f7] hover:bg-white/[0.11]"
            }`}
          >
            <Smartphone className="h-3 w-3" />
            <span>{remoteCode || "Remote"}</span>
          </button>
          {rtmpOutputLive || rtmpConnectionState === "reconnecting" ? (
            confirmEndLive ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmEndLive(false);
                    stopRtmpOutput();
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#d3112e] px-2.5 text-[10.5px] font-bold text-white ring-1 ring-white/40 hover:bg-[#e61c39] animate-pulse cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" /> Confirm End?
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEndLive(false)}
                  className="inline-flex h-7 items-center rounded-lg border border-white/[0.12] bg-white/[0.06] px-2 text-[10.5px] text-[#d4d4d8] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEndLive(true)}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#d3112e] px-3 text-[11px] font-semibold text-white hover:bg-[#e61c39] cursor-pointer"
              >
                <Square className="h-3 w-3 fill-current" /> End Live
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => {
                if (lastRtmpTargetsRef.current.length > 0) {
                  void startRtmpOutput(false, lastRtmpTargetsRef.current);
                } else {
                  setStudioView("stream");
                }
              }}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#1f9d45] px-3 text-[11px] font-semibold text-white hover:bg-[#24b850] cursor-pointer"
            >
              <Radio className="h-3 w-3" /> Go Live
            </button>
          )}
        </div>
      </header>

      {/* Active offscreen-decoded live video/MJPEG sources (never display:none so browsers decode frames) */}
      <div className="pointer-events-none fixed left-0 top-0 h-1 w-1 overflow-hidden opacity-0">
        {[0, 1, 2, 3, 4, 5].map(i => (
          <video
            key={i}
            ref={el => {
              camVideoRefs.current[i] = el;
            }}
            playsInline
            muted
          />
        ))}
        <video ref={screenVideoRef} playsInline muted />
        <video ref={netVideoRef} crossOrigin="anonymous" playsInline muted />
        {slateImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={slateImgRef} src={slateImageUrl} alt="Slate image" />
        )}
        {slateVideoUrl && (
          <video ref={slateVideoRef} src={slateVideoUrl} loop muted autoPlay playsInline />
        )}
        {/* Offscreen decoded elements for Multiple Web Cameras (VDO.Ninja captures, IP MJPEG, HLS) */}
        {webCameras.map(cam => (
          cam.kind === "mjpeg" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={cam.id}
              ref={el => { webCamImgRefs.current[cam.id] = el; }}
              src={`/api/live/proxy?url=${encodeURIComponent(cam.rawUrl)}`}
              alt={cam.name}
              crossOrigin="anonymous"
            />
          ) : (
            <video
              key={cam.id}
              ref={el => { webCamVideoRefs.current[cam.id] = el; }}
              src={!cam.capturedLive && (cam.kind === "hls" || cam.kind === "http-video") ? `/api/live/proxy?url=${encodeURIComponent(cam.rawUrl)}` : undefined}
              playsInline
              muted
              autoPlay
              crossOrigin="anonymous"
            />
          )
        ))}
        {/* Offscreen decoded elements for Named Media Library (MP4/WebM videos + Pictures) */}
        {mediaLibrary.map(item => (
          item.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={item.id}
              ref={el => { mediaItemImgRefs.current[item.id] = el; }}
              src={item.url}
              alt={item.name}
            />
          ) : (
            <video
              key={item.id}
              ref={el => { mediaItemVideoRefs.current[item.id] = el; }}
              src={item.url}
              loop={item.loop}
              playsInline
              crossOrigin="anonymous"
            />
          )
        ))}
        {netMode === "mjpeg" && netUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={netImgRef}
            src={`/api/live/proxy?url=${encodeURIComponent(netUrl.trim())}`}
            alt="Network camera"
            crossOrigin="anonymous"
          />
        )}
      </div>

      {/* MAIN STREAM / RECORDING SETTINGS BAR — shown inside the STREAM tab of the unified frame */}
      <div className={studioView === "stream" ? "glass-panel mx-auto flex w-full max-w-5xl shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-xl px-4 py-2.5" : "hidden"}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium ${rtmpOutputLive
            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
            : recording
              ? "border-[#ff3746]/40 bg-[rgba(209,26,42,0.12)] text-[#f5f5f7]"
              : "border-white/[0.11] bg-white/[0.05] text-[#f5f5f7]"
            }`}>
            <Radio className={`h-3.5 w-3.5 ${rtmpOutputLive || recording ? "text-[#ff453a] animate-pulse" : "text-[#a1a1aa]"}`} />
            {rtmpOutputLive
              ? `ON AIR · ${formatDuration(liveTelemetry.uptimeSec)} · ${liveTelemetry.fps || resolveBroadcastEncoderProfile(encoderPreset).fps}fps`
              : recording
                ? `Recording ${formatDuration(recSeconds)}`
                : "Live Studio · Ready"}
          </span>
          <div
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2.5 font-mono text-[11px] text-[#f5f5f7]"
            title={networkProbe.reason || "Broadcast quality is automatically detected from your live network speed before going live."}
          >
            <Wifi
              className={`h-3.5 w-3.5 ${
                networkProbe.checking
                  ? "animate-pulse text-[#a1a1aa]"
                  : networkProbe.quality === "poor"
                    ? "text-[#ff453a]"
                    : networkProbe.quality === "low" || networkProbe.quality === "fair"
                      ? "text-[#ffd60a]"
                      : "text-[#30d158]"
              }`}
            />
            <span>
              {networkProbe.checking
                ? "Auto · Checking…"
                : `Auto · ${resolveBroadcastEncoderProfile(encoderPreset).shortLabel}${networkProbe.uploadMbps !== null ? ` · ${networkProbe.uploadMbps.toFixed(1)} Mbps` : ""}`}
            </span>
            <button
              type="button"
              onClick={() => void detectAdaptiveNetworkPreset()}
              disabled={networkProbe.checking || rtmpOutputLive || rtmpOutputStarting}
              title="Re-check network speed"
              aria-label="Re-check network speed"
              className="ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded text-[#a1a1aa] transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${networkProbe.checking ? "animate-spin" : ""}`} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setStudioView("operate")}
            title="Return to live switcher monitors"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#30d158]/40 bg-[#30d158]/14 px-2.5 text-[11.5px] font-semibold text-[#30d158] transition-colors hover:bg-[#30d158]/22 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Back to Operate
          </button>
          <button
            type="button"
            onClick={() => void toggleRecording()}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11.5px] font-medium transition-colors cursor-pointer ${recording
              ? "border-[#ff3746]/60 bg-[#d11a2a] text-white"
              : "border-white/[0.14] bg-white/[0.08] text-[#f5f5f7] hover:bg-white/[0.14]"
              }`}
          >
            {recording ? <Square className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5 fill-current text-[#ff453a]" />}
            {recording ? "Stop Recording" : "Record"}
          </button>
          <button
            type="button"
            onClick={() => void openMobileRemote()}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${remoteMobileConnected
              ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.14)] text-[#30d158]"
              : "border-white/[0.11] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.09]"
              }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            {remoteCode ? `Remote: ${remoteCode}` : "Mobile Remote"}
          </button>
          <button
            type="button"
            onClick={() => void scanDevices(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2.5 text-[11.5px] font-medium text-[#f5f5f7] transition-colors hover:bg-white/[0.09] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Scan Devices
          </button>
          <select
            value={recFps}
            onChange={e => setRecFps(Number(e.target.value) as 30 | 60)}
            disabled={recording}
            aria-label="Recording FPS"
            className="h-8 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 font-mono text-[11px] text-[#f5f5f7]"
          >
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>
          <select
            value={recBitrateMbps}
            onChange={e => setRecBitrateMbps(Number(e.target.value) as 4 | 8 | 14)}
            disabled={recording}
            aria-label="Recording Bitrate"
            className="h-8 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 font-mono text-[11px] text-[#f5f5f7]"
          >
            <option value={4}>4 Mbps</option>
            <option value={8}>8 Mbps HD</option>
            <option value={14}>14 Mbps Studio</option>
          </select>
        </div>

        <span className="truncate text-[11.5px] text-[#a1a1aa]">{status}</span>
      </div>

      {/* OBS-STYLE 1-CLICK ACCOUNT CONNECT & GO LIVE DECK — mounted inside the unified frame under STREAM tab */}
      <div className={studioView === "stream" ? "glass-panel mx-auto w-full max-w-5xl min-h-0 flex-1 overflow-y-auto rounded-xl p-4 space-y-3.5" : "hidden"}>
        <SocialConnectPanel
          mode="live"
          returnTo="/live"
          isStreaming={rtmpOutputLive || rtmpConnectionState === "reconnecting"}
          startingStream={rtmpOutputStarting}
          onStopStream={stopRtmpOutput}
          onTitleChange={setStreamTitleForRemote}
          onStartConnectedStream={async (targets: ActiveLiveTarget[]) => {
            // Sync resolved stream targets cleanly behind the scenes and start broadcasting immediately
            activeLiveTargetsRef.current = targets;
            setRtmpOutputUrl(targets[0]?.ingestUrl ?? "");
            setRtmpOutputUrl2(targets[1]?.ingestUrl ?? "");
            setRtmpOutputUrl3(targets[2]?.ingestUrl ?? "");
            const mapped = targets.slice(0, 3).map((t, idx) => ({
              id: idx === 0 ? "primary" : idx === 1 ? "secondary" : "tertiary",
              url: t.ingestUrl
            }));
            await startRtmpOutput(false, mapped);
          }}
        />

        {/* Collapsible Advanced Custom Server & Encoder Drawer (keeps pro controls intact without clutter) */}
        <div className="border-t border-white/[0.09] pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowAdvancedRtmp(v => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              {showAdvancedRtmp ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              <span>Advanced: Stream Quality &amp; Custom Server</span>
              <span className={`ml-1 rounded px-1.5 py-0.5 text-[9px] font-semibold ${rtmpConnectionState === "publishing" ? "bg-[rgba(48,209,88,0.16)] text-[#30d158]" : rtmpConnectionState === "disconnected" || rtmpConnectionState === "error" || rtmpConnectionState === "connection-error" ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>
                {rtmpConnectionState === "publishing" ? "LIVE" : rtmpConnectionState.toUpperCase()}
              </span>
            </button>
            <a href="/live/events" className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-1 text-[10px] text-[#f5f5f7] hover:border-white/[0.13] hover:text-white">
              Broadcast Calendar
            </a>
          </div>

          {rtmpConnectionDetail ? (
            <p
              className={`mt-2 rounded border px-2.5 py-1.5 text-[11px] leading-relaxed ${rtmpConnectionState === "publishing"
                ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#30d158]"
                : rtmpConnectionState === "error" || rtmpConnectionState === "disconnected" || rtmpConnectionState === "connection-error"
                  ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                  : rtmpConnectionState === "reconnecting"
                    ? "border-[#ffd60a]/40 bg-[rgba(255,214,10,0.14)] text-[#ffd60a]"
                    : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                }`}
            >
              {rtmpConnectionDetail}
            </p>
          ) : null}

          {/* STREAM HEALTH PANEL (Encoder badge, Tee mode, Bitrate bar, Dropped chunks, Retry) */}
          <div className="mt-3 grid grid-cols-2 items-center gap-3 rounded-xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-2.5 sm:grid-cols-5">
            <div className="space-y-0.5">
              <div className="text-[9px] uppercase tracking-wider text-[#a1a1aa]">Stream Health</div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <span
                  className={`h-2 w-2 rounded-full ${rtmpConnectionState === "publishing"
                    ? liveTelemetry.droppedChunks > 0
                      ? "bg-[#ffd60a]"
                      : "bg-[#30d158]"
                    : rtmpConnectionState === "error" || rtmpConnectionState === "disconnected"
                      ? "bg-[#d11a2a]"
                      : rtmpConnectionState === "connecting" || rtmpConnectionState === "reconnecting"
                        ? "bg-[#ffd60a] animate-pulse"
                        : "bg-[rgba(255,255,255,0.11)]"
                    }`}
                />
                <span className="text-white">
                  {rtmpConnectionState === "publishing"
                    ? liveTelemetry.droppedChunks > 0
                      ? "CONGESTED"
                      : "HEALTHY"
                    : rtmpConnectionState.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-[9px] uppercase tracking-wider text-[#a1a1aa]">Encoder &amp; Mode</div>
              <div className="font-mono text-[10.5px] font-semibold text-[#f5f5f7]">
                {liveTelemetry.encoderLabel || "Auto GPU/CPU"}
                {liveTelemetry.encodingMode === "tee" ? " · TEE 1×" : ""}
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[9px] text-[#a1a1aa]">
                <span>BITRATE</span>
                <span className="font-mono text-white">
                  {liveTelemetry.bitrateKbps || 0} / {liveTelemetry.targetBitrateKbps || Math.round(resolveBroadcastEncoderProfile(encoderPreset).captureBitrate / 1000)}k
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded bg-[rgba(18,18,24,0.58)]">
                <div
                  className={`h-full transition-[width] duration-200 ${liveTelemetry.bitrateKbps > 0 ? "bg-[#30d158]" : "bg-[rgba(255,255,255,0.11)]"
                    }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        ((liveTelemetry.bitrateKbps || 0) /
                          Math.max(1, liveTelemetry.targetBitrateKbps || Math.round(resolveBroadcastEncoderProfile(encoderPreset).captureBitrate / 1000))) *
                        100
                      )
                    )}%`
                  }}
                />
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-[9px] uppercase tracking-wider text-[#a1a1aa]">FPS / Dropped</div>
              <div className="font-mono text-[10.5px] text-white">
                {liveTelemetry.fps || (rtmpOutputLive ? resolveBroadcastEncoderProfile(encoderPreset).fps : 0)} fps ·{" "}
                <span className={liveTelemetry.droppedChunks > 0 ? "text-[#ffd60a]" : "text-[#30d158]"}>
                  {liveTelemetry.droppedChunks} drop
                </span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              {rtmpOutputLive ? (
                <span className="font-mono text-[11px] font-bold text-[#30d158]">
                  {formatDuration(liveTelemetry.uptimeSec)}
                </span>
              ) : (rtmpConnectionState === "error" || rtmpConnectionState === "disconnected") && lastRtmpTargetsRef.current.length > 0 ? (
                <button
                  type="button"
                  onClick={() => void startRtmpOutput(false, lastRtmpTargetsRef.current)}
                  className="inline-flex h-7 items-center gap-1 rounded bg-[#d11a2a] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" /> Retry Live
                </button>
              ) : (
                <span className="font-mono text-[10px] text-[#71717a]">Standby</span>
              )}
            </div>
          </div>

          {showAdvancedRtmp && (
            <div className="mt-3 space-y-2.5 rounded-[5px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr]">
                <div className="space-y-1 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-2 text-[10px] leading-relaxed text-[#a1a1aa]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">Adaptive Quality (Automatic)</span>
                    <button
                      type="button"
                      onClick={() => void detectAdaptiveNetworkPreset()}
                      disabled={networkProbe.checking || rtmpOutputLive || rtmpOutputStarting}
                      className="inline-flex h-5 items-center gap-1 rounded border border-white/[0.11] bg-white/[0.05] px-1.5 text-[9.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] disabled:opacity-40 cursor-pointer"
                    >
                      <RefreshCw className={`h-2.5 w-2.5 ${networkProbe.checking ? "animate-spin" : ""}`} />
                      {networkProbe.checking ? "Checking…" : "Re-check"}
                    </button>
                  </div>
                  <p className="text-[#a1a1aa]">
                    {networkProbe.reason || "Automatically measures upload speed before going live and selects the safest tier from 240p up to 1080p60."}
                  </p>
                </div>
                <div className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-2 text-[10px] leading-relaxed text-[#a1a1aa]">
                  Output: {resolveBroadcastEncoderProfile(encoderPreset).width}×{resolveBroadcastEncoderProfile(encoderPreset).height} · {resolveBroadcastEncoderProfile(encoderPreset).fps} fps · {resolveBroadcastEncoderProfile(encoderPreset).videoBitrate} video · AAC {resolveBroadcastEncoderProfile(encoderPreset).audioBitrate}
                  <span className="mt-0.5 block text-[#30d158]">
                    {networkProbe.rttMs !== null ? `Ping ${networkProbe.rttMs} ms · ` : ""}
                    {networkProbe.uploadMbps !== null ? `${networkProbe.uploadMbps.toFixed(1)} Mbps up · ` : ""}
                    Auto-steps down if your network drops.
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={rtmpOutputUrl}
                  onChange={e => setRtmpOutputUrl(e.target.value)}
                  disabled={rtmpOutputLive || rtmpOutputStarting}
                  placeholder="Custom URL · RTMPS / desktop SRT or RIST"
                  aria-label="Custom stream server URL"
                  className="h-8 min-w-0 flex-1 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] text-white"
                />
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <input type="password" autoComplete="off" spellCheck={false} value={rtmpOutputUrl2} onChange={e => setRtmpOutputUrl2(e.target.value)} disabled={rtmpOutputLive || rtmpOutputStarting} placeholder="Destination 2 (optional custom URL)" aria-label="Second custom destination URL" className="h-8 min-w-0 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[10.5px] text-white" />
                  <input type="password" autoComplete="off" spellCheck={false} value={rtmpOutputUrl3} onChange={e => setRtmpOutputUrl3(e.target.value)} disabled={rtmpOutputLive || rtmpOutputStarting} placeholder="Destination 3 (optional custom URL)" aria-label="Third custom destination URL" className="h-8 min-w-0 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[10.5px] text-white" />
                </div>
                {rtmpOutputLive || rtmpConnectionState === "reconnecting" ? (
                  <button type="button" onClick={stopRtmpOutput} className="h-8 rounded bg-[#d11a2a] px-3.5 text-[11px] font-semibold text-white cursor-pointer">Stop</button>
                ) : (
                  <button type="button" onClick={() => void startRtmpOutput()} disabled={rtmpOutputStarting} className="h-8 rounded bg-[rgba(48,209,88,0.16)] px-3.5 text-[11px] font-semibold text-white disabled:opacity-50 cursor-pointer">{rtmpOutputStarting ? "Starting…" : "Start Custom"}</button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">{["primary", "secondary", "tertiary"].map((id, index) => {
                const url = index === 0 ? rtmpOutputUrl : index === 1 ? rtmpOutputUrl2 : rtmpOutputUrl3;
                if (index > 0 && !url.trim()) return null;
                const state = rtmpDestinationStatuses[id]?.state ?? "standby";
                return <span key={id} className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-0.5 text-[9px] text-[#a1a1aa]">DEST {index + 1} · {state.toUpperCase()}</span>;
              })}</div>
            </div>
          )}
        </div>
      </div>

      {/* MAIN BROADCAST CONTROL ROOM — unified inside the permanent full-screen frame */}
      <div
        className={
          operateMode
            ? "flex min-h-0 flex-1 flex-col gap-2"
            : studioView === "stream"
              ? "hidden"
              : studioView === "cameras" || studioView === "graphics"
                ? "grid min-h-0 flex-1 grid-cols-1 items-start gap-3 overflow-y-auto pr-0.5 xl:grid-cols-[minmax(0,1fr)_390px]"
                : "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5"
        }
      >
        {/* LEFT: MONITORS + UNIFIED TABBED PRODUCTION DECK */}
        <div className={operateMode ? "flex min-h-0 flex-1 flex-col gap-2" : "min-w-0 space-y-3.5"}>
          <div className={operateMode ? "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[rgba(10,10,14,0.65)]" : studioView === "cameras" ? "glass-panel overflow-hidden rounded-xl" : "hidden"}>
            <div className={operateMode ? "hidden" : "flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.025] px-4 py-2.5"}>
              <div className="flex items-center gap-2 text-[12px] font-medium text-[#f5f5f7]">
                <span className="h-2 w-2 rounded-full bg-[#d11a2a]" />
                Program &amp; Preview Monitors
              </div>
              <button
                type="button"
                onClick={() => void openMobileRemote()}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.08] px-3 text-[11px] font-medium text-[#f5f5f7] transition-colors hover:bg-white/[0.14] cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5" />
                {remoteCode ? `Open Remote (${remoteCode})` : "Switcher & Sound Remote"}
              </button>
            </div>

            <div className={operateMode ? "grid min-h-0 flex-1 grid-cols-1 gap-3 p-2.5 md:grid-cols-2" : "studio-well grid grid-cols-1 gap-3 p-3 md:grid-cols-2"}>
              <div
                className={operateMode ? "flex min-h-0 min-w-0 items-center justify-center" : "min-w-0 space-y-1.5"}
                style={operateMode ? { containerType: "size" } : undefined}
              >
                <div className={operateMode ? "hidden" : "flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#30d158]"}>
                  <span>Preview · PVW</span>
                  <span className="flex items-center gap-1.5 font-mono">
                    {previewScene.toUpperCase()}
                    <button
                      type="button"
                      onClick={() => openFullscreen({ mode: "preview" })}
                      title="Open Preview fullscreen"
                      aria-label="Open Preview fullscreen"
                      className="rounded border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] p-0.5 text-[#30d158] hover:bg-[rgba(48,209,88,0.16)] cursor-pointer"
                    >
                      <Maximize2 className="h-3 w-3" />
                    </button>
                  </span>
                </div>
                <div
                  onDoubleClick={() => openFullscreen({ mode: "preview" })}
                  className={
                    operateMode
                      ? "relative overflow-hidden rounded-lg border-2 border-[#30d158] bg-black shadow-[0_10px_32px_rgba(0,0,0,0.55),0_0_0_1px_rgba(48,209,88,0.22)] cursor-pointer"
                      : "relative aspect-video w-full overflow-hidden rounded border border-[#30d158]/40 bg-black cursor-pointer"
                  }
                  style={operateMode ? { width: "min(100cqw, 177.7778cqh)", height: "min(100cqh, 56.25cqw)" } : undefined}
                  title="Double-click for fullscreen preview"
                >
                  {operateMode && (
                    <>
                      <span className="pointer-events-none absolute left-2 top-2 z-10 rounded bg-[#30d158] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-black">
                        NEXT
                      </span>
                      <span className="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                        {ALL_SCENES.find(s => s.id === previewScene)?.label ?? previewScene.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          openFullscreen({ mode: "preview" });
                        }}
                        title="Fullscreen preview"
                        className="absolute right-2 top-2 z-10 rounded bg-black/65 p-1 text-white/80 hover:bg-black hover:text-white cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <canvas ref={previewCanvasRef} width={640} height={360} className={operateMode ? "h-full w-full object-contain" : "h-full w-full"} />
                  {(() => {
                    const pvwSlotIdx = CAM_SCENES.indexOf(previewScene);
                    const pvwWebCam = pvwSlotIdx >= 0 ? webCameras.find(c => c.assignedSlot === pvwSlotIdx && (c.kind === "vdo-ninja" || c.kind === "webrtc-iframe")) : null;
                    if (pvwWebCam) {
                      const owner = getWebCamSurfaceOwner(pvwWebCam);
                      if (owner === "preview") {
                        return (
                          <iframe
                            key={`pvw-${pvwWebCam.id}-${webCamReloadNonce[pvwWebCam.id] ?? 0}`}
                            src={buildWebCamIframeSrc(pvwWebCam)}
                            title={`${pvwWebCam.name} Preview`}
                            allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="absolute inset-0 h-full w-full border-0 bg-black"
                          />
                        );
                      }
                      return (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[rgba(48,209,88,0.16)] px-3 text-center">
                          <span className="rounded border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-2.5 py-1 text-[10px] font-semibold text-[#30d158]">
                            {pvwWebCam.name} · {owner === "program" ? "Live on Program Monitor" : owner.startsWith("fullscreen") ? "Shown in Fullscreen" : "Active in Multiview"}
                          </span>
                        </div>
                      );
                    }
                    if (previewScene === "net" && netMode === "iframe" && netEmbedUrl && activeFullscreenScene !== "net" && scene !== "net") {
                      return (
                        <iframe
                          src={netEmbedUrl}
                          title="Web Camera Preview"
                          allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                          referrerPolicy="no-referrer-when-downgrade"
                          className="absolute inset-0 h-full w-full border-0 bg-black"
                        />
                      );
                    }
                    return null;
                  })()}
                </div>
                <p className={operateMode ? "hidden" : "text-[9px] text-[#a1a1aa]"}>Queued source · double-click or press maximize for fullscreen.</p>
              </div>
              <div
                className={operateMode ? "flex min-h-0 min-w-0 items-center justify-center" : "min-w-0 space-y-1.5"}
                style={operateMode ? { containerType: "size" } : undefined}
              >
                <div className={operateMode ? "hidden" : "flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ff453a]"}>
                  <span>Program · PGM</span>
                  <span className="flex items-center gap-1.5 font-mono">
                    {scene.toUpperCase()}
                    <button
                      type="button"
                      onClick={() => openFullscreen({ mode: "program" })}
                      title="Open Program fullscreen"
                      aria-label="Open Program fullscreen"
                      className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-0.5 text-[#ff453a] hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                    >
                      <Maximize2 className="h-3 w-3" />
                    </button>
                  </span>
                </div>
                <div
                  onDoubleClick={() => openFullscreen({ mode: "program" })}
                  className={
                    operateMode
                      ? "relative overflow-hidden rounded-lg border-2 border-[#ff3746] bg-black shadow-[0_10px_32px_rgba(0,0,0,0.55),0_0_24px_rgba(255,55,70,0.18)] cursor-pointer"
                      : "relative aspect-video w-full overflow-hidden rounded border border-white/[0.13] bg-black cursor-pointer"
                  }
                  style={operateMode ? { width: "min(100cqw, 177.7778cqh)", height: "min(100cqh, 56.25cqw)" } : undefined}
                  title="Double-click for fullscreen program monitor"
                >
                  {operateMode && (
                    <>
                      <span className={`pointer-events-none absolute left-2 top-2 z-10 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white ${ftbActive ? "bg-[#ffd60a] text-black animate-pulse" : "bg-[#d3112e]"}`}>
                        {ftbActive ? "BLACK" : "LIVE"}
                      </span>
                      <span className="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                        {ALL_SCENES.find(s => s.id === scene)?.label ?? scene.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          openFullscreen({ mode: "program" });
                        }}
                        title="Fullscreen program"
                        className="absolute right-2 top-2 z-10 rounded bg-black/65 p-1 text-white/80 hover:bg-black hover:text-white cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <canvas ref={programCanvasRef} width={resolveBroadcastEncoderProfile(encoderPreset).width} height={resolveBroadcastEncoderProfile(encoderPreset).height} className={operateMode ? "h-full w-full object-contain" : "h-full w-full"} />
                  {(() => {
                    const slotIdx = CAM_SCENES.indexOf(scene);
                    const assignedCam = slotIdx >= 0 ? webCameras.find(c => c.assignedSlot === slotIdx && (c.kind === "vdo-ninja" || c.kind === "webrtc-iframe")) : null;
                    if (assignedCam) {
                      const owner = getWebCamSurfaceOwner(assignedCam);
                      if (owner === "program") {
                        return (
                          <iframe
                            key={`pgm-${assignedCam.id}-${webCamReloadNonce[assignedCam.id] ?? 0}`}
                            src={buildWebCamIframeSrc(assignedCam)}
                            title={`${assignedCam.name} Live`}
                            allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="absolute inset-0 h-full w-full border-0 bg-black"
                          />
                        );
                      }
                      return (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[rgba(209,26,42,0.16)] px-3 text-center">
                          <span className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 text-[10px] font-semibold text-[#ff453a]">
                            {assignedCam.name} · {owner.startsWith("fullscreen") ? "Live in Fullscreen" : "Active in Monitor"}
                          </span>
                        </div>
                      );
                    }
                    if (scene === "net" && netMode === "iframe" && netEmbedUrl && activeFullscreenScene !== "net") {
                      return (
                        <iframe
                          src={netEmbedUrl}
                          title="Web Camera Live"
                          allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                          referrerPolicy="no-referrer-when-downgrade"
                          className="absolute inset-0 h-full w-full border-0 bg-black"
                        />
                      );
                    }
                    return null;
                  })()}
                </div>
                <p className={operateMode ? "hidden" : "text-[9px] text-[#a1a1aa]"}>On-air source · double-click or press maximize for fullscreen.</p>
              </div>
            </div>

            {/* COMPACT SCENE PRESET BAR (hidden in Operate Mode) */}
            <div className={operateMode ? "hidden" : "border-t border-white/[0.08] bg-white/[0.02] p-3"}>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
                <div className="flex min-w-0 gap-1.5">
                  <input
                    value={scenePresetName}
                    onChange={e => setScenePresetName(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") saveCurrentScenePreset(); }}
                    placeholder="Name this scene preset…"
                    aria-label="Scene preset name"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2.5 text-[11px] text-[#f5f5f7] placeholder:text-[#71717a] outline-none focus:border-[#ff3746]/50"
                  />
                  <button type="button" onClick={saveCurrentScenePreset} className="h-8 rounded-lg border border-white/[0.14] bg-white/[0.08] px-3 text-[10.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer">Save Scene</button>
                </div>
                <select
                  value={selectedScenePresetId}
                  onChange={e => setSelectedScenePresetId(e.target.value)}
                  aria-label="Saved scene presets"
                  className="h-8 min-w-0 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 text-[11px] text-[#f5f5f7]"
                >
                  <option value="">Saved scenes ({scenePresets.length})</option>
                  {scenePresets.map(preset => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
                </select>
                <div className="flex gap-1.5">
                  <button type="button" onClick={loadScenePreset} disabled={!selectedScenePresetId} className="h-8 rounded-lg border border-white/[0.11] bg-white/[0.04] px-3 text-[10.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] disabled:opacity-30 cursor-pointer">Load</button>
                  <button type="button" onClick={deleteScenePreset} disabled={!selectedScenePresetId} className="h-8 rounded-lg border border-white/[0.11] bg-white/[0.04] px-3 text-[10.5px] font-medium text-[#ff453a] hover:bg-[rgba(209,26,42,0.14)] disabled:opacity-30 cursor-pointer">Delete</button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-medium text-[#30d158]">PVW: {previewScene.toUpperCase()}</span>
                  <span className={ftbActive ? "font-bold text-[#ff453a] animate-pulse" : "font-medium text-[#ff453a]"}>
                    {ftbActive ? "PGM: BLACK (FTB)" : `PGM: ${scene.toUpperCase()}`}
                  </span>
                  <span className="text-[#71717a]">Live switching, transitions, FTB &amp; faders are on Switcher Remote.</span>
                </div>
              </div>
            </div>
          </div>

          {/* OPERATE MODE: LIVE THUMBNAIL FILMSTRIP + 4-MODULE BROADCAST CONTROL DECK + STATUS STRIP */}
          {operateMode && (
            <>
              {/* Live 16:9 Source Filmstrip (scrollable without clipping left-most CAM 1!) */}
              <div className="glass-panel h-[80px] shrink-0 overflow-x-auto overflow-y-hidden rounded-xl px-2.5 py-2">
                <div className="mx-auto flex w-max items-center gap-2">
                  {ALL_SCENES.filter(item => {
                    const idx = CAM_SCENES.indexOf(item.id);
                    return idx < 0 || idx < visibleCamCount;
                  }).map(item => {
                    const isLive = scene === item.id;
                    const isPvw = previewScene === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPreviewScene(item.id)}
                        onDoubleClick={() => switchScene(item.id)}
                        title={`Click: queue ${item.label} to NEXT · Double-click: cut LIVE`}
                        className={`relative h-[62px] w-[110px] shrink-0 overflow-hidden rounded-lg bg-black transition cursor-pointer ${
                          isLive
                            ? "ring-2 ring-[#ff3746] shadow-[0_0_14px_rgba(255,55,70,0.34)]"
                            : isPvw
                              ? "ring-2 ring-[#30d158]"
                              : "ring-1 ring-white/[0.14] hover:ring-white/[0.4]"
                        }`}
                      >
                        <canvas
                          ref={el => {
                            operateStripCanvasRefs.current[item.id] = el;
                          }}
                          width={160}
                          height={90}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-white">
                          {item.short}
                        </span>
                        {(isLive || isPvw) && (
                          <span
                            className={`absolute right-1 top-1 rounded px-1 py-0.5 font-mono text-[8px] font-bold uppercase ${
                              isLive ? "bg-[#d3112e] text-white" : "bg-[#30d158] text-black"
                            }`}
                          >
                            {isLive ? "LIVE" : "NEXT"}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {/* Live Graphics / Overlay Thumbnail Tile */}
                  <button
                    type="button"
                    onClick={() => {
                      if (exactOverlayPreviewRef.current && !exactOverlayProgramRef.current?.active) {
                        const cmd = { active: true, overlay: exactOverlayPreviewRef.current, startedAt: performance.now() };
                        exactOverlayProgramRef.current = cmd;
                        setExactOverlayProgram(cmd);
                        setStatus(`Overlay ON AIR: ${exactOverlayPreviewRef.current.name}`);
                      } else if (exactOverlayProgramRef.current?.active) {
                        exactOverlayProgramRef.current = { active: false, overlay: exactOverlayProgramRef.current.overlay, startedAt: 0 };
                        setExactOverlayProgram(null);
                        setStatus("Overlay taken off air.");
                      } else {
                        setShowLowerThird(v => !v);
                      }
                    }}
                    title="Toggle live graphics / overlay on Program"
                    className={`relative h-[62px] w-[110px] shrink-0 overflow-hidden rounded-lg bg-[#101016] transition cursor-pointer ${
                      exactOverlayProgram?.active || customGraphicProgram?.active || showLowerThird
                        ? "ring-2 ring-[#ff9f0a] shadow-[0_0_12px_rgba(255,159,10,0.28)]"
                        : "ring-1 ring-white/[0.14] hover:ring-white/[0.4]"
                    }`}
                  >
                    <canvas ref={operateOverlayTileCanvasRef} width={160} height={90} className="h-full w-full object-cover" />
                    <span className="absolute bottom-1 left-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-white">
                      Graphics
                    </span>
                    {(exactOverlayProgram?.active || customGraphicProgram?.active || showLowerThird) && (
                      <span className="absolute right-1 top-1 rounded bg-[#ff9f0a] px-1 py-0.5 font-mono text-[8px] font-bold text-black">
                        ON
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Bottom 4-Module Hardware-Style Broadcast Control Deck */}
              <div className="relative grid shrink-0 grid-cols-1 gap-2 lg:grid-cols-[minmax(240px,0.95fr)_minmax(390px,1.5fr)_minmax(230px,0.95fr)_224px]">
                {/* MODULE 1: Live Camera Power, Screen Share, Slate & Saved Presets */}
                <div className="glass-panel flex flex-col gap-2 rounded-xl p-2.5">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a1a1aa]">
                    <span>Inputs &amp; Slates</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void scanDevices(true)}
                        title="Scan cameras & mics"
                        className="rounded border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                      >
                        Scan
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudioView("cameras")}
                        title="Manage devices & cameras"
                        className="rounded border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                      >
                        Cameras
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {Array.from({ length: Math.min(visibleCamCount, 6) }, (_, idx) => idx as CamSlotIndex).map(slot => {
                      const assignedWeb = webCameras.find(c => c.assignedSlot === slot);
                      const isActive = camLive[slot] || Boolean(assignedWeb);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            if (assignedWeb) {
                              previewWebCamera(assignedWeb);
                            } else {
                              void toggleCamera(slot);
                            }
                          }}
                          title={assignedWeb ? `Preview ${assignedWeb.name}` : isActive ? `Stop CAM ${slot + 1}` : `Connect CAM ${slot + 1}`}
                          className={`flex h-8 items-center justify-center gap-1 rounded-lg border text-[9.5px] font-semibold transition cursor-pointer ${
                            isActive
                              ? "border-[#30d158]/55 bg-[#30d158]/16 text-white"
                              : "border-white/[0.10] bg-white/[0.04] text-[#c7c7cc] hover:bg-white/[0.10]"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-[#30d158]" : "bg-white/25"}`} />
                          <span>C{slot + 1}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleScreenShare()}
                    className={`flex h-7 w-full items-center justify-center gap-1.5 rounded-lg border text-[10px] font-semibold transition cursor-pointer ${
                      screenLive
                        ? "border-[#ff3746]/55 bg-[#d3112e]/25 text-white"
                        : "border-white/[0.10] bg-white/[0.05] text-[#e5e5ea] hover:bg-white/[0.12]"
                    }`}
                  >
                    <Monitor className="h-3 w-3" />
                    {screenLive ? "Stop Screen Share" : "Share Screen"}
                  </button>
                  <div className="grid grid-cols-3 gap-1">
                    {(["starting", "brb", "ending"] as const).map(mode => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setSlateMode(mode);
                          setSlateTitle(SLATE_PRESET_COPY[mode].title);
                          setSlateSubtitle(SLATE_PRESET_COPY[mode].subtitle);
                          setPreviewScene("slate");
                          forceDrawRef.current();
                          setStatus(`Queued slate: ${SLATE_PRESET_COPY[mode].title}`);
                        }}
                        className={`h-6 rounded border font-mono text-[8.5px] font-semibold uppercase cursor-pointer ${
                          slateMode === mode && (scene === "slate" || previewScene === "slate")
                            ? "border-[#ffd60a]/60 bg-[#ffd60a]/20 text-[#ffd60a]"
                            : "border-white/[0.09] bg-white/[0.03] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        {mode === "starting" ? "START" : mode === "brb" ? "BRB" : "END"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* MODULE 2: Broadcast Audio System Console (Segmented LED Meters + Inline Routing + DSP) */}
                <div className="glass-panel relative flex flex-col gap-2 rounded-xl p-2.5">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a1a1aa]">
                    <span className="flex items-center gap-1.5 text-[#f5f5f7]">
                      <Sliders className="h-3 w-3 text-[#30d158]" /> Audio System
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setExtAudioBypassMaster(v => !v)}
                        title="Clean Stereo Bypass (skip mic HPF/compressor on console feed)"
                        className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-semibold cursor-pointer ${
                          extAudioBypassMaster
                            ? "border-[#30d158]/45 bg-[#30d158]/16 text-[#30d158]"
                            : "border-white/[0.1] bg-white/[0.04] text-[#a1a1aa]"
                        }`}
                      >
                        BYP
                      </button>
                      <button
                        type="button"
                        onClick={() => setMonitorEnabled(v => !v)}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-semibold cursor-pointer ${
                          monitorEnabled
                            ? "border-[#30d158]/50 bg-[#30d158]/18 text-[#30d158]"
                            : "border-white/[0.1] bg-white/[0.04] text-[#a1a1aa]"
                        }`}
                      >
                        HP {monitorEnabled ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOperateDspOpen(v => !v)}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-semibold cursor-pointer ${
                          operateDspOpen
                            ? "border-[#0a84ff]/60 bg-[#0a84ff]/20 text-white"
                            : "border-white/[0.1] bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.1]"
                        }`}
                      >
                        DSP
                      </button>
                    </div>
                  </div>

                  {/* 3-Bus Console: External Mixer / Main Mic / Master Out */}
                  <div className="grid flex-1 grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {/* EXT / MIXER */}
                    <div className={`flex flex-col justify-between gap-1 rounded-lg border p-2 ${extAudioLive ? "border-[#30d158]/45 bg-[#30d158]/[0.06]" : "border-white/[0.09] bg-black/40"}`}>
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[9px] font-bold text-[#f5f5f7]">MIXER</span>
                        <button
                          type="button"
                          disabled={!extAudioLive}
                          onClick={() => setExtAudioMuted(m => !m)}
                          title={extAudioMuted ? "Unmute mixer" : "Mute mixer"}
                          className="text-[#a1a1aa] hover:text-white disabled:opacity-35 cursor-pointer"
                        >
                          {extAudioMuted ? <VolumeX className="h-3 w-3 text-[#ff453a]" /> : <Volume2 className="h-3 w-3 text-[#30d158]" />}
                        </button>
                      </div>
                      <select
                        value={extAudioDeviceId}
                        onChange={e => setExtAudioDeviceId(e.target.value)}
                        disabled={extAudioLive || extAudioConnecting}
                        aria-label="Mixer audio input"
                        className="h-5 w-full truncate rounded border border-white/[0.09] bg-black/60 px-1 text-[8.5px] text-[#d4d4d8] disabled:opacity-55"
                      >
                        {audioDevices.length === 0 && <option value="">Default Input</option>}
                        {audioDevices.map((d, i) => (
                          <option key={d.deviceId || i} value={d.deviceId}>
                            {d.label || `Input ${i + 1}`}
                          </option>
                        ))}
                      </select>
                      <div className="space-y-0.5">
                        <div className="relative h-2 overflow-hidden rounded-sm bg-black/70 ring-1 ring-white/[0.08]">
                          <div className="h-full transition-[width] duration-75 bg-[linear-gradient(90deg,#30d158_0%,#30d158_68%,#ffd60a_68%,#ffd60a_88%,#ff3746_88%)]" style={{ width: `${extAudioPeakL}%` }} />
                          <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_4px,rgba(0,0,0,0.55)_4px_5px)]" />
                        </div>
                        <div className="relative h-2 overflow-hidden rounded-sm bg-black/70 ring-1 ring-white/[0.08]">
                          <div className="h-full transition-[width] duration-75 bg-[linear-gradient(90deg,#30d158_0%,#30d158_68%,#ffd60a_68%,#ffd60a_88%,#ff3746_88%)]" style={{ width: `${extAudioPeakR}%` }} />
                          <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_4px,rgba(0,0,0,0.55)_4px_5px)]" />
                        </div>
                      </div>
                      <input type="range" min={0} max={200} value={Math.round(extAudioGain * 100)} onChange={e => setExtAudioGain(Number(e.target.value) / 100)} aria-label="Mixer gain" className="studio-slider w-full" />
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[8.5px] text-[#a1a1aa] tabular-nums">
                          {extAudioPeakDb <= -59 ? "-∞" : extAudioPeakDb.toFixed(0)}dB · {Math.round(extAudioGain * 100)}%
                        </span>
                        <button
                          type="button"
                          disabled={extAudioConnecting}
                          onClick={() => void toggleExternalAudioDevice()}
                          className={`rounded px-1.5 py-0.5 text-[8.5px] font-bold text-white cursor-pointer disabled:opacity-50 ${extAudioLive && extAudioSourceKind === "device" ? "bg-[#d3112e]" : "bg-[#1f9d45]"}`}
                        >
                          {extAudioConnecting ? "…" : extAudioLive && extAudioSourceKind === "device" ? "OFF" : "CON"}
                        </button>
                      </div>
                    </div>

                    {/* MAIN MIC */}
                    <div className={`flex flex-col justify-between gap-1 rounded-lg border p-2 ${micLive ? "border-[#ff3746]/45 bg-[#d3112e]/[0.08]" : "border-white/[0.09] bg-black/40"}`}>
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[9px] font-bold text-[#f5f5f7]">MIC</span>
                        <button
                          type="button"
                          onClick={() => setMicMuted(m => !m)}
                          title={micMuted ? "Unmute mic" : "Mute mic"}
                          className="text-[#a1a1aa] hover:text-white cursor-pointer"
                        >
                          {micMuted ? <MicOff className="h-3 w-3 text-[#ff453a]" /> : <Mic className="h-3 w-3 text-[#f5f5f7]" />}
                        </button>
                      </div>
                      <select
                        value={micId}
                        onChange={e => setMicId(e.target.value)}
                        disabled={micLive || micConnecting}
                        aria-label="Microphone input"
                        className="h-5 w-full truncate rounded border border-white/[0.09] bg-black/60 px-1 text-[8.5px] text-[#d4d4d8] disabled:opacity-55"
                      >
                        {audioDevices.length === 0 && <option value="">Default Mic</option>}
                        {audioDevices.map((d, i) => (
                          <option key={d.deviceId || i} value={d.deviceId}>
                            {d.label || `Mic ${i + 1}`}
                          </option>
                        ))}
                      </select>
                      <div className="relative h-4 overflow-hidden rounded-sm bg-black/70 ring-1 ring-white/[0.08]">
                        <div className="h-full transition-[width] duration-75 bg-[linear-gradient(90deg,#30d158_0%,#30d158_68%,#ffd60a_68%,#ffd60a_88%,#ff3746_88%)]" style={{ width: `${Math.min(100, Math.max(0, Math.round((micPeakDb + 60) * 1.66)))}%` }} />
                        <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_4px,rgba(0,0,0,0.55)_4px_5px)]" />
                      </div>
                      <input type="range" min={0} max={200} value={Math.round(micGain * 100)} onChange={e => setMicGain(Number(e.target.value) / 100)} aria-label="Mic gain" className="studio-slider w-full" />
                      <div className="flex items-center justify-between gap-1">
                        <span className={`font-mono text-[8.5px] tabular-nums ${clipping ? "text-[#ff453a]" : "text-[#a1a1aa]"}`}>
                          {clipping ? "CLIP" : micPeakDb <= -59 ? "-∞" : `${micPeakDb.toFixed(0)}dB`} · {Math.round(micGain * 100)}%
                        </span>
                        <button
                          type="button"
                          disabled={micConnecting}
                          onClick={() => void toggleMic()}
                          className={`rounded px-1.5 py-0.5 text-[8.5px] font-bold text-white cursor-pointer disabled:opacity-50 ${micLive ? "bg-[#d3112e]" : "bg-white/[0.18] hover:bg-white/[0.28]"}`}
                        >
                          {micConnecting ? "…" : micLive ? "LIVE" : "ARM"}
                        </button>
                      </div>
                    </div>

                    {/* MASTER OUT */}
                    <div className={`flex flex-col justify-between gap-1 rounded-lg border p-2 ${masterOutClip ? "border-[#ff3746] bg-[#d3112e]/20" : "border-white/[0.09] bg-black/40"}`}>
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[9px] font-bold text-[#f5f5f7]">MASTER</span>
                        <span className={`font-mono text-[8.5px] font-bold tabular-nums ${masterOutClip ? "text-[#ff453a]" : "text-[#30d158]"}`}>
                          {masterOutClip ? "CLIP" : masterOutDb <= -59 ? "-∞" : `${masterOutDb.toFixed(1)}dB`}
                        </span>
                      </div>
                      <div className="flex justify-between px-3 font-mono text-[7px] text-[#71717a]">
                        <span>-48</span><span>-24</span><span>-12</span><span>0dB</span>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1">
                          <span className="text-[7.5px] font-mono text-[#71717a]">L</span>
                          <div className="relative h-2 flex-1 overflow-hidden rounded-sm bg-black/70 ring-1 ring-white/[0.08]">
                            <div className="h-full transition-[width] duration-75 bg-[linear-gradient(90deg,#30d158_0%,#30d158_68%,#ffd60a_68%,#ffd60a_88%,#ff3746_88%)]" style={{ width: `${masterOutPeakL}%` }} />
                            <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_4px,rgba(0,0,0,0.55)_4px_5px)]" />
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-[7.5px] font-mono text-[#71717a]">R</span>
                          <div className="relative h-2 flex-1 overflow-hidden rounded-sm bg-black/70 ring-1 ring-white/[0.08]">
                            <div className="h-full transition-[width] duration-75 bg-[linear-gradient(90deg,#30d158_0%,#30d158_68%,#ffd60a_68%,#ffd60a_88%,#ff3746_88%)]" style={{ width: `${masterOutPeakR}%` }} />
                            <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_4px,rgba(0,0,0,0.55)_4px_5px)]" />
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void captureSystemOrAppAudio()}
                        className={`rounded border py-1 text-[8.5px] font-semibold cursor-pointer ${extAudioLive && extAudioSourceKind === "system" ? "border-[#ff3746]/50 bg-[#d3112e]/25 text-[#ff6961]" : "border-white/[0.12] bg-white/[0.06] text-[#e5e5ea] hover:bg-white/[0.12]"}`}
                      >
                        {extAudioLive && extAudioSourceKind === "system" ? "Stop App Audio" : "Capture App Audio"}
                      </button>
                    </div>
                  </div>

                  {/* Floating DSP & Audio Status Popover */}
                  {operateDspOpen && (
                    <div className="glass-panel absolute bottom-[calc(100%+8px)] left-0 z-40 w-[min(92vw,460px)] space-y-2.5 rounded-xl p-3.5 shadow-2xl ring-1 ring-white/[0.14]">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                        <span>Broadcast Audio DSP &amp; Sync</span>
                        <button type="button" onClick={() => setOperateDspOpen(false)} className="rounded p-0.5 text-[#a1a1aa] hover:bg-white/[0.1] hover:text-white cursor-pointer">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {(extAudioFeedback || micFeedback) && (
                        <div className="space-y-1 text-[10px]">
                          {extAudioFeedback && (
                            <p className={`rounded border px-2 py-1 ${extAudioFeedback.kind === "error" ? "border-[#ff3746]/45 bg-[#d3112e]/15 text-[#ff6961]" : "border-[#30d158]/40 bg-[#30d158]/10 text-[#30d158]"}`}>
                              Mixer: {extAudioFeedback.text}
                            </p>
                          )}
                          {micFeedback && (
                            <p className={`rounded border px-2 py-1 ${micFeedback.kind === "error" ? "border-[#ff3746]/45 bg-[#d3112e]/15 text-[#ff6961]" : "border-[#30d158]/40 bg-[#30d158]/10 text-[#30d158]"}`}>
                              Mic: {micFeedback.text}
                            </p>
                          )}
                        </div>
                      )}
                      <label className="block space-y-0.5 text-[9.5px] text-[#a1a1aa]">
                        <span className="flex justify-between"><span>SYNC DELAY (LIP-SYNC)</span><span className="font-mono text-white">{extAudioDelayMs} ms</span></span>
                        <input type="range" min={0} max={500} step={10} value={extAudioDelayMs} onChange={e => setExtAudioDelayMs(Number(e.target.value))} className="studio-slider w-full" />
                      </label>
                      <BroadcastAudioProcessingPanel
                        threshold={compressorThreshold}
                        ratio={compressorRatio}
                        highPassEnabled={highPassEnabled}
                        onThresholdChange={setCompressorThreshold}
                        onRatioChange={setCompressorRatio}
                        onHighPassChange={setHighPassEnabled}
                      />
                    </div>
                  )}
                </div>

                {/* MODULE 3: Real Transitions, Stream Health & Context-Aware Live Data */}
                <div className="glass-panel flex flex-col justify-between gap-2 rounded-xl p-2.5">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a1a1aa]">
                    <span>Mix &amp; Live Data</span>
                    <span className={`font-mono text-[9px] font-bold ${rtmpOutputLive ? liveTelemetry.droppedChunks > 0 ? "text-[#ffd60a]" : "text-[#30d158]" : "text-[#71717a]"}`}>
                      {rtmpOutputLive ? `${liveTelemetry.bitrateKbps || 0}k · ${liveTelemetry.droppedChunks}d` : "STANDBY"}
                    </span>
                  </div>

                  {/* Only real supported transitions */}
                  <div className="flex items-center gap-1">
                    {(["cut", "fade", "wipe"] as const).map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTransition(t)}
                        className={`h-6 flex-1 rounded border text-[9px] font-semibold uppercase cursor-pointer ${
                          transition === t
                            ? "border-white/[0.25] bg-white/[0.16] text-white"
                            : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    {[250, 350, 600, 1000].map(ms => (
                      <button
                        key={ms}
                        type="button"
                        onClick={() => setTransitionDurationMs(ms)}
                        className={`h-6 flex-1 rounded border font-mono text-[8.5px] cursor-pointer ${
                          transitionDurationMs === ms
                            ? "border-[#0a84ff]/60 bg-[#0a84ff]/20 text-white"
                            : "border-white/[0.08] bg-white/[0.03] text-[#a1a1aa]"
                        }`}
                      >
                        {ms}ms
                      </button>
                    ))}
                  </div>

                  {/* Context-aware live data: Match Clock & Score +/- if loaded, else quick Lower-3rd editor */}
                  {exactOverlayPreview?.rawHtml && overlaySlots.some(s => s.kind === "clock" || s.kind === "score") ? (
                    <div className="space-y-1 rounded-lg border border-white/[0.1] bg-black/45 p-1.5">
                      {overlaySlots.some(s => s.kind === "clock") && (
                        <div className="flex items-center justify-between gap-1">
                          <span className="rounded bg-[#d6ff3f] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#111318]">
                            {formatMatchClock(overlayClockDisplaySec)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={toggleMatchClockRunning} className={`rounded px-1.5 py-0.5 text-[8.5px] font-bold text-white cursor-pointer ${overlayClockRunning ? "bg-[#d3112e]" : "bg-[#1f9d45]"}`}>
                              {overlayClockRunning ? "Pause" : "Start"}
                            </button>
                            <button type="button" onClick={() => setMatchClockSeconds(getCurrentMatchClockSec() - 60)} className="rounded bg-white/[0.08] px-1 py-0.5 font-mono text-[8.5px] text-white cursor-pointer">-1m</button>
                            <button type="button" onClick={() => setMatchClockSeconds(getCurrentMatchClockSec() + 60)} className="rounded bg-white/[0.08] px-1 py-0.5 font-mono text-[8.5px] text-white cursor-pointer">+1m</button>
                          </div>
                        </div>
                      )}
                      {overlaySlots.some(s => s.kind === "score") && (
                        <div className="grid grid-cols-2 gap-1">
                          {overlaySlots.filter(s => s.kind === "score").slice(0, 2).map(scoreSlot => {
                            const num = Number.parseInt(overlayTextOverrides[scoreSlot.index] ?? scoreSlot.text, 10) || 0;
                            return (
                              <div key={scoreSlot.index} className="flex items-center justify-between rounded bg-white/[0.06] px-1 py-0.5">
                                <button type="button" onClick={() => setOverlayTextOverrides(prev => ({ ...prev, [scoreSlot.index]: String(Math.max(0, num - 1)) }))} className="px-1 font-mono text-[9px] text-[#a1a1aa] hover:text-white cursor-pointer">-</button>
                                <span className="font-mono text-[10px] font-bold text-white">{num}</span>
                                <button type="button" onClick={() => setOverlayTextOverrides(prev => ({ ...prev, [scoreSlot.index]: String(Math.min(99, num + 1)) }))} className="px-1 font-mono text-[9px] text-[#30d158] hover:text-white cursor-pointer">+</button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <input
                        value={lowerThirdTitle}
                        onChange={e => setLowerThirdTitle(e.target.value)}
                        placeholder="Lower third title…"
                        aria-label="Live lower third title"
                        className="h-6 w-full rounded border border-white/[0.09] bg-black/50 px-2 text-[10px] text-white placeholder:text-[#71717a] outline-none focus:border-[#0a84ff]/60"
                      />
                      <div className="h-1.5 overflow-hidden rounded bg-white/[0.08]">
                        <div
                          className={`h-full transition-[width] duration-200 ${rtmpOutputLive ? liveTelemetry.droppedChunks > 0 ? "bg-[#ffd60a]" : "bg-[#30d158]" : "bg-white/20"}`}
                          style={{
                            width: `${Math.min(100, Math.round(((liveTelemetry.bitrateKbps || 0) / Math.max(1, liveTelemetry.targetBitrateKbps || Math.round(resolveBroadcastEncoderProfile(encoderPreset).captureBitrate / 1000))) * 100))}%`
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* MODULE 4: Classic Broadcast Take Deck (FADE / CUT / BLACK / LOWER 3RD or OVERLAY) */}
                <div className="glass-panel flex flex-col gap-2 rounded-xl p-2.5">
                  <div className="grid flex-1 grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => takePreviewToProgram("fade")}
                      className="flex min-h-[66px] flex-col items-center justify-center rounded-xl bg-[linear-gradient(180deg,#ff6a2b_0%,#d33c18_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_18px_rgba(211,60,24,0.35)] transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                    >
                      <span className="text-[16px] font-bold tracking-wide">FADE</span>
                      <span className="font-mono text-[8.5px] opacity-85">{transitionDurationMs}ms</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => takePreviewToProgram("cut")}
                      className="flex min-h-[66px] flex-col items-center justify-center rounded-xl border border-white/[0.18] bg-[linear-gradient(180deg,#303038_0%,#1c1c22_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition hover:brightness-115 active:scale-[0.98] cursor-pointer"
                    >
                      <span className="text-[16px] font-bold tracking-wide">CUT</span>
                      <span className="font-mono text-[8.5px] text-[#a1a1aa]">Space</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFtbActive(v => !v)}
                      className={`flex h-10 flex-col items-center justify-center rounded-lg border text-[10px] font-bold tracking-wide transition cursor-pointer ${
                        ftbActive
                          ? "border-[#ff3746] bg-[#d3112e] text-white animate-pulse"
                          : "border-white/[0.14] bg-black/60 text-[#e5e5ea] hover:bg-black/80"
                      }`}
                    >
                      <span>BLACK</span>
                      <span className="font-mono text-[7.5px] opacity-75">{ftbActive ? "ON AIR" : "OFF"}</span>
                    </button>
                    {exactOverlayPreview ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (exactOverlayProgramRef.current?.active) {
                            exactOverlayProgramRef.current = { active: false, overlay: exactOverlayProgramRef.current.overlay, startedAt: 0 };
                            setExactOverlayProgram(null);
                            setStatus("Overlay taken off air.");
                          } else if (exactOverlayPreviewRef.current) {
                            const cmd = { active: true, overlay: exactOverlayPreviewRef.current, startedAt: performance.now() };
                            exactOverlayProgramRef.current = cmd;
                            setExactOverlayProgram(cmd);
                            setStatus(`Overlay ON AIR: ${exactOverlayPreviewRef.current.name}`);
                          }
                        }}
                        className={`flex h-10 flex-col items-center justify-center rounded-lg border text-[10px] font-bold tracking-wide transition cursor-pointer ${
                          exactOverlayProgram?.active
                            ? "border-[#ff9f0a] bg-[#ff9f0a]/25 text-[#ff9f0a]"
                            : "border-white/[0.14] bg-white/[0.06] text-[#e5e5ea] hover:bg-white/[0.12]"
                        }`}
                      >
                        <span>OVERLAY</span>
                        <span className="font-mono text-[7.5px] opacity-75">{exactOverlayProgram?.active ? "ON AIR" : "OFF"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowLowerThird(v => !v)}
                        className={`flex h-10 flex-col items-center justify-center rounded-lg border text-[10px] font-bold tracking-wide transition cursor-pointer ${
                          showLowerThird
                            ? "border-[#30d158] bg-[#30d158]/25 text-[#30d158]"
                            : "border-white/[0.14] bg-white/[0.06] text-[#e5e5ea] hover:bg-white/[0.12]"
                        }`}
                      >
                        <span>LOWER 3RD</span>
                        <span className="font-mono text-[7.5px] opacity-75">{showLowerThird ? "ON" : "OFF"}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

            <div className="flex h-6 shrink-0 items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 text-[10px]">
              <span className={`truncate ${/error|alert|fail|denied|block/i.test(status) ? "font-semibold text-[#ff6961]" : "text-[#a1a1aa]"}`}>
                {status}
              </span>
              <span className="hidden shrink-0 font-mono text-[9px] text-[#71717a] sm:inline">
                1–9 Cut · Shift+1–9 Next · Space Take · Esc Close DSP
              </span>
            </div>
            </>
          )}

          {/* UNIFIED TABBED PRODUCTION DECK (Audio / Media / Multiview / Graphics — mounted directly inside the unified frame!) */}
          <div className={studioView === "audio" || studioView === "media" || studioView === "cameras" || studioView === "graphics" ? "glass-panel overflow-hidden rounded-xl" : "hidden"}>
            <div className="hidden">
              <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Production Console">
                {([
                  { id: "multiview", label: `Multiview (${visibleCamCount})` },
                  { id: "audio", label: "Audio System" },
                  { id: "media", label: `Media & Slate (${mediaLibrary.length})` },
                  { id: "graphics", label: "Graphics" }
                ] as const).map(tab => {
                  const active = activeControlTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setActiveControlTab(tab.id)}
                      className={`h-7 rounded-lg px-3 text-[11px] font-medium transition-colors cursor-pointer ${active
                        ? "border border-white/[0.16] bg-white/[0.12] text-[#f5f5f7]"
                        : "border border-transparent text-[#a1a1aa] hover:bg-white/[0.05] hover:text-[#f5f5f7]"
                        }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => openFullscreen({ mode: "grid" })}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2.5 text-[10.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.09] cursor-pointer"
              >
                <LayoutGrid className="h-3 w-3" /> All Scenes Fullscreen
              </button>
            </div>

            <div className="p-3.5">
              {/* TAB: AUDIO SYSTEM */}
              <div className={activeControlTab === "audio" ? "block" : "hidden"}>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {/* Left: External Mixer / DAW / App Audio (X-AIR, X32, REAPER, VB-Cable, Voicemeeter, Dante) */}
                  <div className={`space-y-2 rounded-md border p-2.5 ${extAudioLive ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)]" : "border-white/[0.13] bg-[rgba(18,18,24,0.58)]"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#f5f5f7]">
                        <Sliders className="h-3 w-3 text-[#30d158]" />
                        Mixer / DAW / App Audio
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowExtAudioGuide(v => !v)}
                        className="text-[9.5px] font-medium text-[#a1a1aa] hover:underline cursor-pointer"
                      >
                        {showExtAudioGuide ? "Hide Guide" : "X-AIR / REAPER Setup"}
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <select
                        value={extAudioDeviceId}
                        onChange={e => setExtAudioDeviceId(e.target.value)}
                        disabled={extAudioLive || extAudioConnecting}
                        aria-label="External console or DAW audio input"
                        className="h-7 min-w-0 flex-1 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10.5px] text-[#f5f5f7] disabled:opacity-60"
                      >
                        {audioDevices.length === 0 && <option value="">Default Audio Input (click Scan to list all)</option>}
                        {audioDevices.map((d, i) => (
                          <option key={d.deviceId || i} value={d.deviceId}>
                            [{classifyAudioInputDevice(d.label || "Audio")}] {d.label || `Audio Input ${i + 1}`}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void scanDevices(true)}
                        disabled={extAudioConnecting}
                        title="Scan & unlock audio devices"
                        aria-label="Scan audio devices"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:bg-white/[0.08] disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={extAudioConnecting}
                        onClick={() => void toggleExternalAudioDevice()}
                        className={`h-7 shrink-0 rounded px-2.5 text-[10px] font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer ${extAudioLive && extAudioSourceKind === "device" ? "bg-[#d11a2a] hover:bg-[#ff3746]" : "bg-[#1f9d45] hover:bg-[#24b850]"
                          }`}
                      >
                        {extAudioConnecting ? "Connecting…" : extAudioLive && extAudioSourceKind === "device" ? "Disconnect" : "Connect"}
                      </button>
                    </div>
                    {extAudioFeedback && (
                      <div
                        role={extAudioFeedback.kind === "error" ? "alert" : "status"}
                        className={`rounded border px-2 py-1 text-[10px] ${
                          extAudioFeedback.kind === "error"
                            ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.14)] text-[#ff6961]"
                            : "border-[#30d158]/40 bg-[rgba(48,209,88,0.12)] text-[#30d158]"
                        }`}
                      >
                        {extAudioFeedback.text}
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void captureSystemOrAppAudio()}
                        className={`inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border text-[10px] font-semibold cursor-pointer ${extAudioLive && extAudioSourceKind === "system"
                          ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                          : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:bg-white/[0.08]"
                          }`}
                      >
                        <Volume2 className="h-3 w-3" />
                        {extAudioLive && extAudioSourceKind === "system" ? "Stop App / System Audio" : "Capture App / System Audio"}
                      </button>
                      <button
                        type="button"
                        disabled={!extAudioLive}
                        onClick={() => setExtAudioMuted(m => !m)}
                        className="inline-flex h-7 w-8 shrink-0 items-center justify-center rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] disabled:opacity-35 cursor-pointer"
                      >
                        {extAudioMuted ? <VolumeX className="h-3.5 w-3.5 text-[#ff453a]" /> : <Volume2 className="h-3.5 w-3.5 text-[#30d158]" />}
                      </button>
                    </div>
                    {extAudioLive && (
                      <div className="truncate rounded border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-2 py-1 text-[10px] font-sans text-[#30d158]">
                        Live audio: {extAudioSourceLabel} · 48 kHz Stereo
                      </div>
                    )}
                    <div className="space-y-1 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-1.5">
                      <div className="flex items-center justify-between text-[9px] text-[#a1a1aa]">
                        <span>STEREO L/R</span>
                        <span className={extAudioPeakDb > -0.5 ? "text-[#ff453a]" : "text-[#f5f5f7]"}>
                          {extAudioPeakDb <= -59 ? "-∞" : extAudioPeakDb.toFixed(1)} dBFS
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 text-[8.5px] text-[#a1a1aa]">L</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded bg-[rgba(18,18,24,0.58)]">
                          <div className={`h-full transition-[width] duration-75 ${extAudioPeakL > 94 ? "bg-[#d11a2a]" : extAudioPeakL > 75 ? "bg-[#ffd60a]" : "bg-[#30d158]"}`} style={{ width: `${extAudioPeakL}%` }} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 text-[8.5px] text-[#a1a1aa]">R</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded bg-[rgba(18,18,24,0.58)]">
                          <div className={`h-full transition-[width] duration-75 ${extAudioPeakR > 94 ? "bg-[#d11a2a]" : extAudioPeakR > 75 ? "bg-[#ffd60a]" : "bg-[#30d158]"}`} style={{ width: `${extAudioPeakR}%` }} />
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-[9px] text-[#a1a1aa]"><span>GAIN</span><span className="text-white">{Math.round(extAudioGain * 100)}%</span></span>
                        <input type="range" min={0} max={200} value={Math.round(extAudioGain * 100)} onChange={e => setExtAudioGain(Number(e.target.value) / 100)} className="studio-slider w-full" />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-[9px] text-[#a1a1aa]"><span>SYNC DELAY</span><span className="text-white">{extAudioDelayMs} ms</span></span>
                        <input type="range" min={0} max={500} step={10} value={extAudioDelayMs} onChange={e => setExtAudioDelayMs(Number(e.target.value))} className="studio-slider w-full" />
                      </label>
                    </div>
                    <label className="flex items-center gap-1.5 text-[9.5px] text-[#a1a1aa] cursor-pointer">
                      <input type="checkbox" checked={extAudioBypassMaster} onChange={e => setExtAudioBypassMaster(e.target.checked)} className="accent-[#30d158]" />
                      Clean Stereo Bypass (skip mic HPF/compressor)
                    </label>
                    {showExtAudioGuide && (
                      <div className="space-y-1 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2 text-[9.5px] leading-relaxed text-[#a1a1aa]">
                        <p><strong className="text-white">Behringer X-AIR / X32:</strong> Connect via USB, click Scan Cameras &amp; Mics, select X-AIR / X18 / X32, and press Connect. Set USB Send to Main L/R.</p>
                        <p><strong className="text-white">REAPER / DAW:</strong> Route Master Out to VB-Cable, Voicemeeter, ReaRoute, or BlackHole — or use Capture App / System Audio.</p>
                      </div>
                    )}
                  </div>

                  {/* Right: Main Mic + Master Out L/R + Headphone Monitor + Dynamics */}
                  <div className="space-y-2.5">
                    <div className="space-y-2 rounded-md border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2.5">
                      <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#f5f5f7]">
                        <span className="flex items-center gap-1.5"><Mic className="h-3 w-3 text-[#ff453a]" /> Main Microphone</span>
                        <span className={clipping ? "text-[#ff453a]" : "text-[#a1a1aa]"}>{micPeakDb <= -59 ? "-∞" : `${micPeakDb.toFixed(1)}`} dBFS</span>
                      </div>
                      <div className="flex gap-1.5">
                        <select value={micId} onChange={e => setMicId(e.target.value)} className="h-7 min-w-0 flex-1 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10.5px] text-[#f5f5f7]">
                          {audioDevices.length === 0 && <option value="">Default Microphone</option>}
                          {audioDevices.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Mic ${i + 1}`}</option>)}
                        </select>
                        <button type="button" disabled={micConnecting} onClick={() => void toggleMic()} className={`h-7 rounded px-2.5 text-[10px] font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer ${micLive ? "bg-[#d11a2a] hover:bg-[#ff3746]" : "bg-[#d11a2a] hover:bg-[#ff3746]"}`}>{micConnecting ? "Arming…" : micLive ? "Stop" : "Arm"}</button>
                        <button type="button" onClick={() => setMicMuted(m => !m)} className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] cursor-pointer">{micMuted ? <MicOff className="h-3.5 w-3.5 text-[#ff453a]" /> : <Mic className="h-3.5 w-3.5" />}</button>
                      </div>
                      {micFeedback && (
                        <div
                          role={micFeedback.kind === "error" ? "alert" : "status"}
                          className={`rounded border px-2 py-1 text-[10px] ${
                            micFeedback.kind === "error"
                              ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.14)] text-[#ff6961]"
                              : "border-[#30d158]/40 bg-[rgba(48,209,88,0.12)] text-[#30d158]"
                          }`}
                        >
                          {micFeedback.text}
                        </div>
                      )}
                      <div className="overflow-hidden rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)]">
                        <canvas ref={waveCanvasRef} width={320} height={36} className="h-9 w-full" />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="space-y-0.5">
                          <span className="flex justify-between text-[9px] text-[#a1a1aa]"><span>MIC GAIN</span><span className="text-white">{Math.round(micGain * 100)}%</span></span>
                          <input type="range" min={0} max={200} value={Math.round(micGain * 100)} onChange={e => setMicGain(Number(e.target.value) / 100)} className="studio-slider w-full" />
                        </label>
                        <label className="space-y-0.5">
                          <span className="flex justify-between text-[9px] text-[#a1a1aa]"><span>PAN</span><span className="text-white">{micPan === 0 ? "C" : micPan < 0 ? `L${Math.round(-micPan * 100)}` : `R${Math.round(micPan * 100)}`}</span></span>
                          <input type="range" min={-100} max={100} value={Math.round(micPan * 100)} onChange={e => setMicPan(Number(e.target.value) / 100)} className="studio-slider w-full" />
                        </label>
                      </div>
                    </div>

                    <div className={`space-y-2 rounded-md border p-2.5 ${masterOutClip ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)]" : "border-white/[0.13] bg-[rgba(18,18,24,0.58)]"}`}>
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.06em] text-[#f5f5f7]">
                        <span>Program Master Out · L / R</span>
                        <span className={masterOutClip ? "text-[#ff453a]" : masterOutDb > -6 ? "text-[#ffd60a]" : "text-[#30d158]"}>
                          {masterOutClip ? "CLIP · " : ""}{masterOutDb <= -59 ? "-∞" : masterOutDb.toFixed(1)} dBFS
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 text-[8.5px] text-[#a1a1aa]">L</span>
                          <div className="h-2 flex-1 overflow-hidden rounded bg-[rgba(8,8,12,0.68)]"><div className={`h-full transition-[width] duration-75 ${masterOutPeakL >= 94 ? "bg-[#d11a2a]" : masterOutPeakL >= 78 ? "bg-[#ffd60a]" : "bg-[#30d158]"}`} style={{ width: `${masterOutPeakL}%` }} /></div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 text-[8.5px] text-[#a1a1aa]">R</span>
                          <div className="h-2 flex-1 overflow-hidden rounded bg-[rgba(8,8,12,0.68)]"><div className={`h-full transition-[width] duration-75 ${masterOutPeakR >= 94 ? "bg-[#d11a2a]" : masterOutPeakR >= 78 ? "bg-[#ffd60a]" : "bg-[#30d158]"}`} style={{ width: `${masterOutPeakR}%` }} /></div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/[0.09] pt-2">
                        <span className="text-[9.5px] text-[#f5f5f7]">Headphone Monitor (local speakers/cans)</span>
                        <button type="button" onClick={() => setMonitorEnabled(v => !v)} className={`h-6 rounded border px-2 text-[9.5px] font-semibold cursor-pointer ${monitorEnabled ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "border-white/[0.13] text-[#f5f5f7]"}`}>{monitorEnabled ? "ON" : "OFF"}</button>
                      </div>
                      <BroadcastAudioProcessingPanel threshold={compressorThreshold} ratio={compressorRatio} highPassEnabled={highPassEnabled} onThresholdChange={setCompressorThreshold} onRatioChange={setCompressorRatio} onHighPassChange={setHighPassEnabled} />
                    </div>
                  </div>
                </div>
              </div>

              {/* TAB: MEDIA & SLATE */}
              <div className={activeControlTab === "media" ? "space-y-3" : "hidden"}>
                <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#ffd60a]">
                        <Film className="h-3.5 w-3.5" /> Media / Slate Source (Scene 9)
                      </span>
                      {(["starting", "brb", "ending"] as const).map(mode => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setSlateMode(mode);
                            setSlateTitle(SLATE_PRESET_COPY[mode].title);
                            setSlateSubtitle(SLATE_PRESET_COPY[mode].subtitle);
                            forceDrawRef.current();
                          }}
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase cursor-pointer ${slateMode === mode
                            ? "bg-[#ffd60a] text-black"
                            : "border border-white/[0.09] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"
                            }`}
                        >
                          {mode === "starting" ? "Starting Soon" : mode === "brb" ? "Be Right Back" : "Ending Soon"}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={slateFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                        className="hidden"
                        onChange={e => {
                          handleSlateFileUpload(e.target.files?.[0] ?? null);
                          e.currentTarget.value = "";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => slateFileInputRef.current?.click()}
                        className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2.5 text-[10px] font-semibold text-[#ffd60a] hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                      >
                        <ImagePlus className="h-3 w-3" /> Load Image / MP4
                      </button>
                      <button
                        type="button"
                        onClick={() => switchScene("slate")}
                        className="h-7 rounded bg-[#d11a2a] px-2.5 text-[10px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                      >
                        Show Slate Live
                      </button>
                    </div>
                  </div>

                  {slateMode === "image" || slateMode === "video" ? (
                    <div className="flex items-center justify-between rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[10.5px] text-[#f5f5f7]">
                      <span>Playing {slateMode === "video" ? "looping video" : "image"}: <strong>{slateMediaName || "Custom media"}</strong></span>
                      <button
                        type="button"
                        onClick={() => {
                          setSlateMode("starting");
                          forceDrawRef.current();
                        }}
                        className="text-[#ff453a] hover:underline cursor-pointer"
                      >
                        Back to Slate Text
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <input
                        value={slateTitle}
                        onChange={e => setSlateTitle(e.target.value)}
                        placeholder="Slate headline"
                        className="h-8 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white"
                      />
                      <input
                        value={slateSubtitle}
                        onChange={e => setSlateSubtitle(e.target.value)}
                        placeholder="Slate subtitle"
                        className="h-8 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#a1a1aa]"
                      />
                      {slateMode === "starting" && (
                        <div className="flex items-center gap-1">
                          <span className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-1 font-mono text-[11px] font-bold text-[#ffd60a]">
                            {String(Math.floor(slateCountdownSec / 60)).padStart(2, "0")}:{String(slateCountdownSec % 60).padStart(2, "0")}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSlateCountdownRunning(r => !r)}
                            title={slateCountdownRunning ? "Pause countdown" : "Start countdown"}
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-white cursor-pointer"
                          >
                            {slateCountdownRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSlateCountdownRunning(false);
                              setSlateCountdownSec(300);
                            }}
                            title="Reset to 5:00"
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7] cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              {/* LIVE MEDIA LIBRARY: Upload, Name & Fire MP4 Videos and Pictures 1-Click */}
              <div className="space-y-2 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Film className="h-3.5 w-3.5 text-[#ffd60a]" />
                    <span className="text-[11px] font-semibold text-white">Live Media Library (MP4 Videos &amp; Pictures)</span>
                    <span className="font-mono text-[9.5px] text-[#a1a1aa]">{mediaLibrary.length} READY</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={mediaFileInputRef}
                      type="file"
                      multiple
                      accept="video/mp4,video/webm,image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={e => {
                        void handleUploadMediaItems(e.target.files);
                        e.currentTarget.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => mediaFileInputRef.current?.click()}
                      className="inline-flex h-7 items-center gap-1 rounded bg-[rgba(48,209,88,0.16)] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#30d158] cursor-pointer"
                    >
                      <Upload className="h-3 w-3" /> Upload MP4 / Pictures
                    </button>
                  </div>
                </div>

                {mediaLibrary.length === 0 ? (
                  <p className="rounded border border-dashed border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[10.5px] text-[#a1a1aa]">
                    Upload your <strong>MP4 videos</strong> (intros, bumpers, loops) or <strong>pictures</strong> (slides, graphics, logos), give each one a name, and click <strong>LIVE</strong> or <strong>PVW</strong> anytime during the broadcast.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {mediaLibrary.map(item => {
                      const isLive = scene === "slate" && activeMediaId === item.id;
                      const isPvw = previewScene === "slate" && activeMediaId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`space-y-1.5 rounded border p-2 ${isLive
                            ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)]"
                            : isPvw
                              ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)]"
                              : "border-white/[0.09] bg-[rgba(8,8,12,0.68)]"
                            }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase ${item.kind === "video" ? "bg-[rgba(255,255,255,0.11)] text-[#a1a1aa]" : "bg-[rgba(255,214,10,0.14)] text-[#ffd60a]"}`}>
                              {item.kind === "video" ? "MP4" : "IMG"}
                            </span>
                            <input
                              value={item.name}
                              onChange={e =>
                                setMediaLibrary(prev =>
                                  prev.map(m => (m.id === item.id ? { ...m, name: e.target.value } : m))
                                )
                              }
                              aria-label="Rename media item"
                              className="h-6 min-w-0 flex-1 rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-1.5 text-[10.5px] font-medium text-white focus:border-[#ff3746]/50 focus:outline-none"
                            />
                            <button
                              type="button"
                              title="Remove media item"
                              onClick={() => {
                                if (!item.persisted && item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
                                setMediaLibrary(prev => prev.filter(m => m.id !== item.id));
                                if (activeMediaId === item.id) setActiveMediaId(null);
                              }}
                              className="rounded p-1 text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => triggerMediaItem(item, "program")}
                              className="h-6 flex-1 rounded bg-[#d11a2a] text-[9.5px] font-bold text-white hover:bg-[#ff3746] cursor-pointer"
                            >
                              {isLive ? "ON AIR" : "LIVE (PGM)"}
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerMediaItem(item, "preview")}
                              className="h-6 flex-1 rounded border border-white/[0.13] text-[9.5px] font-semibold text-[#f5f5f7] hover:text-white cursor-pointer"
                            >
                              {isPvw ? "IN PVW" : "QUEUE PVW"}
                            </button>
                            {item.kind === "video" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setMediaLibrary(prev =>
                                    prev.map(m => (m.id === item.id ? { ...m, loop: !m.loop } : m))
                                  )
                                }
                                title="Toggle loop playback"
                                className={`h-6 rounded border px-1.5 font-mono text-[8.5px] font-bold cursor-pointer ${item.loop
                                  ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#30d158]"
                                  : "border-white/[0.09] text-[#a1a1aa]"
                                  }`}
                              >
                                LOOP
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              </div>

          {/* TAB: MULTIVIEW */}
          <section className={activeControlTab === "multiview" ? "space-y-2.5" : "hidden"}>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div><h3 className="text-[12px] font-semibold text-[#f5f5f7]">Camera Multiview</h3><p className="mt-0.5 text-[10px] text-[#a1a1aa]">{visibleCamCount} live source monitors · green preview tally · red program tally</p></div>
              <span className="font-mono text-[10.5px] font-medium text-[#a1a1aa]">{camLive.slice(0, visibleCamCount).filter(Boolean).length}/{visibleCamCount} LIVE</span>
            </div>
            <div className={`grid grid-cols-2 gap-2 ${visibleCamCount > 4 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
              {Array.from({ length: visibleCamCount }, (_, index) => index as CamSlotIndex).map(index => {
                const source = CAM_SCENES[index];
                const assignedWeb = webCameras.find(c => c.assignedSlot === index) ?? null;
                const onProgram = scene === source;
                const onPreview = previewScene === source;
                return (
                  <div key={index} className={"overflow-hidden rounded border " + (onProgram ? "border-[#ff3746]/50" : onPreview ? "border-[#30d158]/40" : "border-white/[0.13]") + " bg-[rgba(8,8,12,0.68)]"}>
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <span className="truncate font-sans text-[10px] font-semibold text-[#f5f5f7]">CAM {index + 1}{assignedWeb ? ` · ${assignedWeb.name}` : ""}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={"text-[8.5px] font-semibold " + (onProgram ? "text-[#ff453a]" : onPreview ? "text-[#30d158]" : camLive[index] || assignedWeb ? "text-[#a1a1aa]" : "text-[#71717a]")}>{onProgram ? "LIVE" : onPreview ? "PVW" : camLive[index] || assignedWeb ? "READY" : "OFF"}</span>
                        <button
                          type="button"
                          onClick={() => openFullscreen({ mode: "scene", scene: source })}
                          title={`View CAM ${index + 1} fullscreen`}
                          aria-label={`View CAM ${index + 1} fullscreen`}
                          className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-0.5 text-[#f5f5f7] hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                        >
                          <Maximize2 className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                    <div className="relative aspect-video w-full bg-black">
                      <canvas
                        ref={element => { multiviewCanvasRefs.current[index] = element; }}
                        width={320}
                        height={180}
                        onDoubleClick={() => openFullscreen({ mode: "scene", scene: source })}
                        title="Double-click to view fullscreen"
                        className="block h-full w-full cursor-pointer"
                      />
                      {assignedWeb && (assignedWeb.kind === "vdo-ninja" || assignedWeb.kind === "webrtc-iframe") && (() => {
                        const owner = getWebCamSurfaceOwner(assignedWeb);
                        if (owner === "multiview") {
                          return (
                            <iframe
                              key={`mv-${assignedWeb.id}-${webCamReloadNonce[assignedWeb.id] ?? 0}`}
                              src={buildWebCamIframeSrc(assignedWeb)}
                              title={`${assignedWeb.name} Multiview`}
                              allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                              referrerPolicy="no-referrer-when-downgrade"
                              className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-black"
                            />
                          );
                        }
                        return (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[rgba(8,8,12,0.68)] px-2 text-center">
                            <span className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-0.5 text-[9.5px] font-semibold text-[#f5f5f7]">
                              {owner === "program" ? "On Program" : owner === "preview" ? "In Preview" : "In Fullscreen"}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                    <div className="flex gap-1 p-1.5">
                      <button type="button" onClick={() => switchScene(source)} className="h-6 flex-1 rounded bg-[#d11a2a] text-[9px] font-semibold text-white cursor-pointer">CUT LIVE</button>
                      <button type="button" onClick={() => setPreviewScene(source)} className="h-6 flex-1 rounded border border-white/[0.13] text-[9px] font-semibold text-[#f5f5f7] cursor-pointer">PREVIEW</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

              {/* TAB: GRAPHICS */}
              <div className={activeControlTab === "graphics" ? "space-y-3" : "hidden"}>
                <BroadcastGraphicsPanel
                  value={graphics}
                  onChange={setGraphics}
                  onTake={() => setProgramGraphics(graphics)}
                  onClear={() => setProgramGraphics(current => ({ ...current, enabled: false }))}
                />
              </div>
            </div>
          </div>

          {/* Recorded Master Actions */}
          {recordedUrl && (
            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5">
              <div className="text-[12px] text-[#f5f5f7]">
                Live recording ready ·{" "}
                <span className="font-mono text-[#a1a1aa]">
                  {recordedBlob ? `${(recordedBlob.size / (1024 * 1024)).toFixed(2)} MB WebM` : ""}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={recordedUrl}
                  download={`Live Broadcast ${new Date().toISOString().slice(0, 16).replace("T", " ").replace(":", "-")}.webm`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d11a2a] px-3 text-[11.5px] font-medium text-white hover:bg-[#ff3746]"
                >
                  <Download className="h-3.5 w-3.5" /> Download Recording
                </a>
                {projects.length > 0 && (
                  <>
                    <select
                      value={targetProjectId}
                      onChange={e => setTargetProjectId(e.target.value)}
                      className="h-8 rounded-lg border border-white/[0.11] bg-white/[0.04] px-2 text-[11.5px] text-[#f5f5f7]"
                    >
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={savingToProject}
                      onClick={() => void handleSaveRecordingToProject()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.08] px-3 text-[11.5px] text-[#f5f5f7] hover:bg-white/[0.14] disabled:opacity-40 cursor-pointer"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      {savingToProject ? "Saving…" : "Save to Project"}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: CAMERAS / LOWER-THIRD / EXACT OVERLAY / NDI / REPLAY — shown cleanly inside CAMERAS & GRAPHICS tabs of the unified frame */}
        <div className={studioView === "cameras" || studioView === "graphics" ? "min-w-0 space-y-3.5" : "hidden"}>
          <div className={studioView === "cameras" ? "glass-panel space-y-2.5 rounded-xl p-3.5" : "hidden"}>
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-2">
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-white">
                <Camera className="h-3.5 w-3.5" /> Cameras (USB, Capture &amp; Web / VDO.Ninja)
              </span>
              <span className="text-[10px] font-medium text-[#a1a1aa]">
                {visibleCamCount}/{planCameraLimit} slots · {planRtmpLimit} RTMP{isSubscribed ? ` · ${planTier}` : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Array.from({ length: visibleCamCount }, (_, idx) => idx as CamSlotIndex).map(slot => {
                const assignedWeb = webCameras.find(c => c.assignedSlot === slot) ?? null;
                return (
                  <div key={slot} className={`space-y-1.5 rounded border p-2 ${assignedWeb ? "border-[#ff3746]/50 bg-[rgba(8,8,12,0.68)]" : "border-white/[0.09] bg-[rgba(8,8,12,0.68)]"}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-sans text-[11px] font-semibold text-[#f5f5f7]">
                        CAM {slot + 1}{assignedWeb ? ` · ${assignedWeb.name}` : ""}
                      </span>
                      {assignedWeb ? (
                        <button
                          type="button"
                          onClick={() => assignWebCameraToSlot(assignedWeb.id, null)}
                          className="h-6 rounded border border-white/[0.13] px-1.5 text-[9px] font-medium text-[#a1a1aa] hover:text-white cursor-pointer"
                        >
                          USE USB
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void toggleCamera(slot)}
                          className={`h-6 rounded-md border px-2 text-[10px] font-semibold transition-colors cursor-pointer ${camLive[slot]
                            ? "border-[#ff3746]/50 bg-[#d11a2a] text-white"
                            : "border-white/[0.14] bg-white/[0.08] text-[#f5f5f7] hover:bg-white/[0.14]"
                            }`}
                        >
                          {camLive[slot] ? "STOP" : "CONNECT"}
                        </button>
                      )}
                    </div>
                    {assignedWeb ? (
                      <div className="flex items-center justify-between gap-1 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 py-1 text-[9.5px] text-[#f5f5f7]">
                        <span className="truncate">{assignedWeb.name}</span>
                        <button
                          type="button"
                          onClick={() => previewWebCamera(assignedWeb)}
                          className="shrink-0 rounded bg-[rgba(48,209,88,0.16)] px-1.5 py-0.5 text-[8.5px] font-bold text-white cursor-pointer"
                        >
                          PREVIEW
                        </button>
                      </div>
                    ) : (
                      <select
                        value={camDeviceIds[slot] || ""}
                        onChange={e =>
                          setCamDeviceIds(prev => {
                            const next = [...prev];
                            next[slot] = e.target.value;
                            return next;
                          })
                        }
                        className="h-7 w-full rounded border border-[var(--hairline-strong)] bg-[var(--canvas)] px-1.5 text-[10.5px] text-[#f5f5f7]"
                      >
                        {videoDevices.length === 0 && <option value="">Default System Camera</option>}
                        {videoDevices.map((d, idx) => (
                          <option key={d.deviceId || idx} value={d.deviceId}>
                            [{classifyCameraDevice(d.label || "Camera")}] {d.label || `Camera ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleAddCameraSlot}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-dashed border-[var(--hairline-strong)] bg-[var(--surface)] text-[11px] font-semibold text-white hover:border-[var(--accent)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {visibleCamCount < planCameraLimit
                ? `Add Camera (CAM ${visibleCamCount + 1} · ${planCameraLimit - visibleCamCount} left on ${planTier})`
                : `Camera Limit Reached (${planCameraLimit}/${planCameraLimit}) — Upgrade`}
            </button>

            {showUpgradeBanner && visibleCamCount >= planCameraLimit && (
              <div className="space-y-1.5 rounded border border-[#ff3746]/50 bg-[rgba(8,8,12,0.68)] p-2.5 text-[10.5px] text-[#ff453a]">
                <div className="font-semibold text-white">Upgrade to unlock more live cameras</div>
                <p className="text-[#a1a1aa]">
                  Your current <strong className="uppercase">{planTier}</strong> plan includes up to <strong>{planCameraLimit}</strong> cameras and <strong>{planRtmpLimit}</strong> simultaneous stream destination{planRtmpLimit === 1 ? "" : "s"}.
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <a href="/billing" className="rounded bg-[#d11a2a] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#ff3746]">
                    View Plans &amp; Trials
                  </a>
                  <button type="button" onClick={() => setShowUpgradeBanner(false)} className="text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer">
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void toggleScreenShare()}
              className={`flex h-8 w-full items-center justify-center gap-1.5 rounded border text-[11.5px] font-medium cursor-pointer ${screenLive
                ? "border-[#ff3746]/50 bg-[#d11a2a]/20 text-white"
                : "studio-keycap text-[#f5f5f7]"
                }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              {screenLive ? "Stop Screen / Window Capture" : "Add Screen / Display Capture"}
            </button>

            {/* WEB / VDO.NINJA / IP / MOBILE CAMERAS (Add multiple, treated as main cameras!) */}
            <div className="space-y-2 border-t border-white/[0.09] pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f5f5f7]">
                  <Globe className="h-3.5 w-3.5 text-[#a1a1aa]" /> Web Cameras (VDO.Ninja / IP / Phone)
                </span>
                <button
                  type="button"
                  onClick={handleGenerateVdoPhoneLink}
                  className="inline-flex h-6 items-center gap-1 rounded border border-[#ff3746]/50 bg-[rgba(18,18,24,0.58)] px-2 text-[9.5px] font-semibold text-[#ff453a] hover:bg-white/[0.08] cursor-pointer"
                >
                  <Link2 className="h-2.5 w-2.5" /> New Phone Cam Link
                </button>
              </div>

              {generatedPhonePair && (
                <div className="space-y-1 rounded border border-white/[0.20] bg-[rgba(18,18,24,0.58)] p-2 text-[10px] text-[#f5f5f7]">
                  <div className="flex items-center justify-between gap-1">
                    <strong className="text-white">Open this link on your phone:</strong>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(generatedPhonePair.pushUrl);
                          setCopiedPushUrl(true);
                          setTimeout(() => setCopiedPushUrl(false), 1800);
                        }}
                        className="inline-flex items-center gap-0.5 rounded bg-[#d11a2a] px-1.5 py-0.5 text-[9px] font-bold text-white cursor-pointer"
                      >
                        {copiedPushUrl ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
                        {copiedPushUrl ? "Copied" : "Copy Phone Link"}
                      </button>
                      <button type="button" onClick={() => setGeneratedPhonePair(null)} className="text-[#a1a1aa] hover:text-white cursor-pointer">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <code className="block break-all font-mono text-[9px] text-[#a1a1aa]">{generatedPhonePair.pushUrl}</code>
                  <p className="text-[9px] text-[#a1a1aa]">Viewer feed is already added to your Cameras below! Press Start on the phone, then click <strong>Bind</strong> to send it live to YouTube/Twitch/Facebook.</p>
                </div>
              )}

              <div className="grid grid-cols-[1fr_auto] gap-1.5">
                <input
                  type="text"
                  placeholder="Camera name (e.g. Pastor Phone)"
                  value={netCameraName}
                  onChange={e => setNetCameraName(e.target.value)}
                  className="h-7 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 text-[10.5px] text-white"
                />
                <select
                  value={netAssignSlot === "none" ? "none" : String(netAssignSlot)}
                  onChange={e => setNetAssignSlot(e.target.value === "none" ? "none" : (Number(e.target.value) as CamSlotIndex))}
                  aria-label="Assign camera slot"
                  className="h-7 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-1.5 text-[10px] text-[#f5f5f7]"
                >
                  <option value="none">Auto CAM 1–6</option>
                  <option value="0">Assign CAM 1</option>
                  <option value="1">Assign CAM 2</option>
                  <option value="2">Assign CAM 3</option>
                  <option value="3">Assign CAM 4</option>
                  <option value="4">Assign CAM 5</option>
                  <option value="5">Assign CAM 6</option>
                </select>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="https://vdo.ninja/?view=... or http://ip:4747/video"
                  value={netUrl}
                  onChange={e => setNetUrl(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") void handleConnectNetworkCamera(); }}
                  className="h-8 min-w-0 flex-1 rounded border border-[var(--hairline-strong)] bg-[var(--canvas)] px-2.5 text-[11px] text-white"
                />
                <button
                  type="button"
                  onClick={() => void handleConnectNetworkCamera()}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded bg-[#d11a2a] px-2.5 text-[11px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Cam
                </button>
              </div>
              {netInfo && (
                <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2 text-[10.5px] text-[#f5f5f7]">
                  {netInfo}
                </div>
              )}

              {/* Active Multiple Web Cameras Rack */}
              {webCameras.length > 0 && (
                <div className="space-y-2 pt-1">
                  {webCameras.map(cam => {
                    const isIframe = cam.kind === "vdo-ninja" || cam.kind === "webrtc-iframe";
                    return (
                      <div key={cam.id} className="overflow-hidden rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)]">
                        <div className="flex items-center justify-between gap-1.5 border-b border-white/[0.09] px-2 py-1.5">
                          <span className="truncate text-[10.5px] font-semibold text-white">
                            {cam.name}
                            {cam.assignedSlot !== null ? (
                              <span className="ml-1.5 rounded bg-[rgba(255,255,255,0.12)] px-1 py-0.5 font-mono text-[8.5px] text-[#a1a1aa]">
                                CAM {cam.assignedSlot + 1}
                              </span>
                            ) : null}
                          </span>
                          <div className="flex items-center gap-1">
                            {isIframe && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => reloadWebCamera(cam.id)}
                                  title="Reconnect web camera stream"
                                  aria-label={`Reload ${cam.name}`}
                                  className="rounded border border-white/[0.09] p-0.5 text-[#a1a1aa] hover:text-white cursor-pointer"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                </button>
                                <a
                                  href={cam.embedUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Open clean feed in pop-out tab"
                                  className="rounded border border-white/[0.09] p-0.5 text-[#f5f5f7] hover:text-white"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => removeWebCamera(cam.id)}
                              title="Remove web camera"
                              className="rounded p-0.5 text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {isIframe && (() => {
                          const owner = getWebCamSurfaceOwner(cam);
                          if (owner === "card") {
                            return (
                              <div className="relative aspect-video w-full bg-black">
                                <iframe
                                  key={`card-${cam.id}-${webCamReloadNonce[cam.id] ?? 0}`}
                                  src={buildWebCamIframeSrc(cam)}
                                  title={cam.name}
                                  allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                                  referrerPolicy="no-referrer-when-downgrade"
                                  className="h-full w-full border-0 bg-black"
                                />
                              </div>
                            );
                          }
                          return (
                            <div className="flex items-center justify-between bg-[rgba(18,18,24,0.58)] px-2 py-1.5 text-[9.5px] text-[#a1a1aa]">
                              <span>
                                Single fast stream active in{" "}
                                <strong className="text-white">
                                  {owner === "program"
                                    ? "Program Monitor"
                                    : owner === "preview"
                                      ? "Preview Monitor"
                                      : owner === "fullscreen-single" || owner === "fullscreen-grid"
                                        ? "Fullscreen"
                                        : `Multiview (CAM ${(cam.assignedSlot ?? 0) + 1})`}
                                </strong>
                              </span>
                            </div>
                          );
                        })()}

                        {cam.warning && (
                          <div className="bg-[rgba(255,214,10,0.14)] px-2 py-1 text-[9.5px] text-[#ffd60a]">
                            {cam.warning}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1 p-1.5">
                          <select
                            value={cam.assignedSlot === null ? "none" : String(cam.assignedSlot)}
                            onChange={e =>
                              assignWebCameraToSlot(
                                cam.id,
                                e.target.value === "none" ? null : (Number(e.target.value) as CamSlotIndex)
                              )
                            }
                            aria-label={`Assign ${cam.name} to camera slot`}
                            className="h-6 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-1 text-[9.5px] text-[#f5f5f7]"
                          >
                            <option value="none">Unassigned</option>
                            <option value="0">CAM 1</option>
                            <option value="1">CAM 2</option>
                            <option value="2">CAM 3</option>
                            <option value="3">CAM 4</option>
                            <option value="4">CAM 5</option>
                            <option value="5">CAM 6</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => previewWebCamera(cam)}
                            className="h-6 flex-1 rounded bg-[rgba(48,209,88,0.16)] px-2 text-[9.5px] font-bold text-white hover:bg-[#30d158] cursor-pointer"
                          >
                            Preview (PVW)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (cam.assignedSlot !== null) {
                                switchScene(CAM_SCENES[cam.assignedSlot]);
                                setStatus(`Cut "${cam.name}" LIVE on CAM ${cam.assignedSlot + 1}.`);
                              } else {
                                const free = ([0, 1, 2, 3, 4, 5] as CamSlotIndex[]).find(
                                  s => s < visibleCamCount && !webCameras.some(c => c.assignedSlot === s)
                                ) ?? ([0, 1, 2, 3, 4, 5] as CamSlotIndex[]).find(
                                  s => !webCameras.some(c => c.assignedSlot === s)
                                );
                                if (free !== undefined) {
                                  assignWebCameraToSlot(cam.id, free);
                                  switchScene(CAM_SCENES[free]);
                                  setStatus(`Cut "${cam.name}" LIVE on CAM ${free + 1}.`);
                                } else {
                                  setNetEmbedUrl(cam.embedUrl);
                                  setNetMode(cam.kind === "mjpeg" ? "mjpeg" : cam.kind === "vdo-ninja" || cam.kind === "webrtc-iframe" ? "iframe" : "video");
                                  switchScene("net");
                                  setStatus(`Cut "${cam.name}" LIVE.`);
                                }
                              }
                            }}
                            className="h-6 rounded bg-[#d11a2a] px-2 text-[9.5px] font-bold text-white hover:bg-[#ff3746] cursor-pointer"
                          >
                            LIVE
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {bridgeCmd && (
                <div className="space-y-1 rounded border border-white/[0.13] bg-[rgba(8,8,12,0.68)] p-2">
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#a1a1aa]">
                    <span>LOCAL FFMPEG RTSP → LIVE BRIDGE (POWERSHELL)</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(bridgeCmd);
                        setCopiedCmd(true);
                        setTimeout(() => setCopiedCmd(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 text-white cursor-pointer"
                    >
                      {copiedCmd ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedCmd ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <code className="block break-all font-mono text-[10px] text-[#f5f5f7]">{bridgeCmd}</code>
                </div>
              )}
            </div>
          </div>

          {/* Compact Broadcast Lower-Third Quick Toggle */}
          <div className={studioView === "graphics" ? "glass-panel space-y-2.5 rounded-xl p-3.5" : "hidden"}>
            <label className="flex items-center justify-between text-[11.5px] font-medium text-[#f5f5f7]">
              <span className="flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5" /> Broadcast Lower-Third
              </span>
              <input
                type="checkbox"
                checked={showLowerThird}
                onChange={e => setShowLowerThird(e.target.checked)}
                className="accent-[#d11a2a]"
              />
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={lowerThirdTitle}
                onChange={e => setLowerThirdTitle(e.target.value)}
                className="h-7 rounded border border-[var(--hairline-strong)] bg-[var(--canvas)] px-2 text-[11px] text-white"
              />
              <input
                type="text"
                value={lowerThirdSub}
                onChange={e => setLowerThirdSub(e.target.value)}
                className="h-7 rounded border border-[var(--hairline-strong)] bg-[var(--canvas)] px-2 text-[11px] text-[#a1a1aa]"
              />
            </div>
          </div>

          {/* Custom Template Deck (balances right column cleanly alongside left column) */}
          <section className={studioView === "graphics" ? "glass-panel space-y-2.5 rounded-xl p-2.5" : "hidden"}>
            <div className="flex items-center justify-between gap-2">
              <div><h3 className="text-[12px] font-semibold text-white">Custom Template Deck</h3><p className="mt-0.5 text-[9px] text-[#a1a1aa]">Design Studio handoff · Preview → Program</p></div>
              <span className={`rounded px-2 py-1 text-[9px] font-bold ${(exactOverlayProgram?.active || customGraphicProgram?.active) ? "bg-[rgba(255,255,255,0.07)] text-[#ff453a]" : (exactOverlayPreview || customGraphicPreview) ? "bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "bg-[rgba(255,255,255,0.07)] text-[#a1a1aa]"}`}>{(exactOverlayProgram?.active || customGraphicProgram?.active) ? "ON AIR" : (exactOverlayPreview || customGraphicPreview) ? "PREVIEW READY" : "NO TEMPLATE"}</span>
            </div>
            <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2.5 py-2 text-[10px] text-[#f5f5f7]">
              {exactOverlayPreview?.name ?? customGraphicPreview?.template.name ?? "Open Design Studio and click Send to Live on any overlay, poster, church, sports or slide design."}
              {exactOverlayPreview?.rawHtml && !exactOverlayPreview.introScene && (
                <div className="mt-1 flex items-center justify-between gap-2 text-[9px] text-[#30d158]">
                  <span>LIVE broadcast layer · edits update on air immediately</span>
                  <button
                    type="button"
                    onClick={() => setOverlayEditOpen(v => !v)}
                    className="rounded border border-white/[0.14] bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
                  >
                    {overlayEditOpen ? "Hide Editor" : "Edit Live"}
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={!exactOverlayPreview && !customGraphicPreview} onClick={() => {
                if (exactOverlayPreviewRef.current) {
                  const cmd = { active: true, overlay: exactOverlayPreviewRef.current, startedAt: performance.now() };
                  exactOverlayProgramRef.current = cmd;
                  setExactOverlayProgram(cmd);
                  setStatus(
                    exactOverlayPreviewRef.current.introScene
                      ? `Live animated intro playing on Program: ${exactOverlayPreviewRef.current.name}`
                      : `Live overlay wiped on air: ${exactOverlayPreviewRef.current.name}`
                  );
                  return;
                }
                if (!customGraphicPreviewRef.current) return;
                const command: LiveGraphicCommand = { active: true, template: customGraphicPreviewRef.current.template, changedAt: Date.now() };
                customGraphicProgramRef.current = command;
                setCustomGraphicProgram(command);
                setStatus(`Custom graphic taken to Program: ${command.template.name}`);
              }} className="h-8 rounded bg-[#1f9d45] px-2 text-[10px] font-bold text-white hover:bg-[#24b850] disabled:opacity-40 cursor-pointer">TAKE TO PGM</button>
              <button type="button" disabled={!exactOverlayProgram?.active && !customGraphicProgram?.active} onClick={() => {
                if (exactOverlayProgramRef.current?.active) {
                  exactOverlayProgramRef.current = { active: false, overlay: exactOverlayProgramRef.current.overlay, startedAt: 0 };
                  setExactOverlayProgram(null);
                  setStatus("Overlay taken off air.");
                }
                const current = customGraphicProgramRef.current;
                if (!current) return;
                const command: LiveGraphicCommand = { ...current, active: false, changedAt: Date.now() };
                customGraphicProgramRef.current = command;
                setCustomGraphicProgram(command);
                setStatus("Custom graphic is animating off air.");
              }} className="h-8 rounded border border-white/[0.13] px-2 text-[10px] font-bold text-[#ff453a] disabled:opacity-40 cursor-pointer">TAKE OFF AIR</button>
            </div>

            {/* LIVE MATCH CLOCK / SCORE / TICKER / ON-AIR TEXT CONTROLS */}
            {exactOverlayPreview?.rawHtml && !exactOverlayPreview.introScene && overlaySlots.length > 0 && (
              <div className="space-y-2 rounded border border-white/[0.1] bg-[rgba(8,8,12,0.58)] p-2">
                {/* Match Clock controls (Football Scorebug etc.) */}
                {overlaySlots.some(s => s.kind === "clock") && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Live Match Clock</span>
                      <span className="rounded bg-[#d6ff3f] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111318]">
                        {formatMatchClock(overlayClockDisplaySec)}{overlayAddedTime ? `+${overlayAddedTime.replace(/^\+/, "")}` : ""}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={toggleMatchClockRunning}
                        className={`inline-flex h-6 items-center gap-1 rounded px-2 text-[9.5px] font-semibold text-white cursor-pointer ${overlayClockRunning ? "bg-[#d11a2a] hover:bg-[#ff3746]" : "bg-[#1f9d45] hover:bg-[#24b850]"}`}
                      >
                        {overlayClockRunning ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                        {overlayClockRunning ? "Pause" : "Start"}
                      </button>
                      <button type="button" onClick={() => setMatchClockSeconds(getCurrentMatchClockSec() - 60)} className="h-6 rounded border border-white/[0.12] bg-white/[0.05] px-1.5 font-mono text-[9.5px] text-white hover:bg-white/[0.1] cursor-pointer">-1m</button>
                      <button type="button" onClick={() => setMatchClockSeconds(getCurrentMatchClockSec() + 60)} className="h-6 rounded border border-white/[0.12] bg-white/[0.05] px-1.5 font-mono text-[9.5px] text-white hover:bg-white/[0.1] cursor-pointer">+1m</button>
                      <button type="button" onClick={() => setMatchClockSeconds(0, false)} className="h-6 rounded border border-white/[0.12] bg-white/[0.05] px-1.5 font-mono text-[9.5px] text-white hover:bg-white/[0.1] cursor-pointer">00:00</button>
                      <button type="button" onClick={() => setMatchClockSeconds(45 * 60, false)} className="h-6 rounded border border-white/[0.12] bg-white/[0.05] px-1.5 font-mono text-[9.5px] text-white hover:bg-white/[0.1] cursor-pointer">HT</button>
                      <input
                        type="text"
                        value={overlayAddedTime}
                        onChange={e => setOverlayAddedTime(e.target.value.replace(/[^0-9+]/g, "").slice(0, 3))}
                        placeholder="+3"
                        aria-label="Added stoppage time"
                        title="Stoppage / added time (e.g. +3)"
                        className="h-6 w-10 rounded border border-white/[0.12] bg-black/50 px-1 text-center font-mono text-[9.5px] text-[#d6ff3f] placeholder:text-[#71717a]"
                      />
                    </div>
                  </div>
                )}

                {/* Live Score +/- controls */}
                {overlaySlots.some(s => s.kind === "score") && (
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {overlaySlots.filter(s => s.kind === "score").slice(0, 2).map(scoreSlot => {
                      const raw = overlayTextOverrides[scoreSlot.index] ?? scoreSlot.text;
                      const num = Number.parseInt(raw, 10) || 0;
                      return (
                        <div key={scoreSlot.index} className="flex items-center justify-between gap-1 rounded border border-white/[0.1] bg-black/35 px-1.5 py-1">
                          <span className="truncate text-[9px] text-[#a1a1aa]">{scoreSlot.label}</span>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => setOverlayTextOverrides(prev => ({ ...prev, [scoreSlot.index]: String(Math.max(0, num - 1)) }))} className="h-5 w-5 rounded bg-white/[0.08] font-mono text-[10px] text-white hover:bg-white/[0.16] cursor-pointer">-</button>
                            <span className="w-4 text-center font-mono text-[10.5px] font-bold text-white">{num}</span>
                            <button type="button" onClick={() => setOverlayTextOverrides(prev => ({ ...prev, [scoreSlot.index]: String(Math.min(99, num + 1)) }))} className="h-5 w-5 rounded bg-[#1f9d45] font-mono text-[10px] text-white hover:bg-[#24b850] cursor-pointer">+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Ticker / Wall Clock / Replay Wipe bar */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {overlaySlots.some(s => s.kind === "ticker") && (
                    <button
                      type="button"
                      onClick={() => setOverlayTickerRunning(v => !v)}
                      className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.12] bg-white/[0.05] px-2 text-[9.5px] text-white hover:bg-white/[0.1] cursor-pointer"
                    >
                      {overlayTickerRunning ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                      {overlayTickerRunning ? "Pause Ticker" : "Scroll Ticker"}
                    </button>
                  )}
                  {overlaySlots.some(s => s.kind === "wallclock") && (
                    <button
                      type="button"
                      onClick={() => setOverlayLiveWallClock(v => !v)}
                      className={`inline-flex h-6 items-center gap-1 rounded border px-2 text-[9.5px] cursor-pointer ${overlayLiveWallClock ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.12)] text-[#30d158]" : "border-white/[0.12] bg-white/[0.05] text-[#a1a1aa]"}`}
                    >
                      {overlayLiveWallClock ? "Auto Clock ON" : "Auto Clock OFF"}
                    </button>
                  )}
                  {exactOverlayProgram?.active && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!exactOverlayProgramRef.current) return;
                        exactOverlayProgramRef.current = { ...exactOverlayProgramRef.current, startedAt: performance.now() };
                      }}
                      className="inline-flex h-6 items-center gap-1 rounded border border-white/[0.12] bg-white/[0.05] px-2 text-[9.5px] text-white hover:bg-white/[0.1] cursor-pointer"
                    >
                      <RotateCcw className="h-2.5 w-2.5" /> Replay Wipe
                    </button>
                  )}
                </div>

                {/* Full On-Air Text Editor */}
                {overlayEditOpen && (
                  <div className="max-h-52 space-y-1.5 overflow-y-auto border-t border-white/[0.09] pt-2">
                    {overlaySlots.map(slot => {
                      const val =
                        overlayTextOverrides[slot.index] ??
                        (slot.kind === "clock" ? formatMatchClock(overlayClockDisplaySec) : slot.text);
                      return (
                        <label key={slot.index} className="block space-y-0.5">
                          <span className="flex items-center justify-between text-[9px] text-[#a1a1aa]">
                            <span>{slot.label}</span>
                            <span className="font-mono uppercase text-[8px] text-[#71717a]">{slot.kind}</span>
                          </span>
                          <input
                            type="text"
                            value={val}
                            onChange={e => {
                              const next = e.target.value;
                              if (slot.kind === "clock") {
                                const parsed = parseMatchClockToSeconds(next);
                                if (parsed !== null) {
                                  setMatchClockSeconds(parsed);
                                  setOverlayTextOverrides(prev => {
                                    const copy = { ...prev };
                                    delete copy[slot.index];
                                    return copy;
                                  });
                                  return;
                                }
                              }
                              setOverlayTextOverrides(prev => ({ ...prev, [slot.index]: next }));
                            }}
                            className="h-7 w-full rounded border border-white/[0.11] bg-black/55 px-2 text-[10.5px] text-white outline-none focus:border-[#ff3746]/50"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <p className="text-[9px] leading-relaxed text-[#a1a1aa]">The Preview monitor shows the incoming design. TAKE TO PGM composites it into the Program canvas, recording, RTMP and NDI feed.</p>
          </section>

          {/* Compact NDI® Program Video Output */}
          <div className={studioView === "cameras" ? "glass-panel space-y-2.5 rounded-xl p-2.5" : "hidden"}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#f5f5f7]">
                <Radio className="h-3.5 w-3.5" /> NDI® Output
              </div>
              <span className={`rounded px-1.5 py-0.5 text-[9px] ${ndiOutputLive ? "bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "bg-[rgba(255,255,255,0.07)] text-[#a1a1aa]"}`}>{ndiOutputLive ? "ON AIR" : "STANDBY"}</span>
            </div>
            <div className="flex gap-1.5">
              <input
                value={ndiSourceName}
                onChange={e => setNdiSourceName(e.target.value)}
                disabled={ndiOutputLive || ndiOutputStarting}
                maxLength={253}
                placeholder="DRIX STUDIO Program"
                aria-label="NDI source name"
                className="h-8 min-w-0 flex-1 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 text-[10.5px] text-white"
              />
              {ndiOutputLive ? (
                <button type="button" onClick={() => void stopNdiOutput()} className="h-8 shrink-0 rounded bg-[#d11a2a] px-3 text-[10.5px] font-semibold text-white cursor-pointer">Stop NDI</button>
              ) : (
                <button type="button" onClick={() => void startNdiOutput()} disabled={ndiOutputStarting} className="h-8 shrink-0 rounded bg-[rgba(48,209,88,0.16)] px-3 text-[10.5px] font-semibold text-white disabled:opacity-50 cursor-pointer">{ndiOutputStarting ? "Starting…" : "Start NDI"}</button>
              )}
            </div>
            <p className="text-[9px] leading-relaxed text-[#a1a1aa]">720p Program + stereo broadcast mix via official NDI SDK helper (Desktop). <a href="https://ndi.video/for-developers/ndi-sdk/" target="_blank" rel="noreferrer" className="text-[#a1a1aa] underline">SDK info</a>.</p>
          </div>

          {/* Instant Replay Buffer */}
          <div className={studioView === "cameras" ? "block" : "hidden"}>
          <ReplayBufferPanel onTake={(blob,rate)=>void takeReplay(blob,rate)} getProgramStream={() => {
            const canvas = programCanvasRef.current;
            if (!canvas) throw new Error("Program canvas is not ready.");
            const stream = canvas.captureStream(resolveBroadcastEncoderProfile(encoderPreset).fps);
            mixDestRef.current?.stream.getAudioTracks().forEach(track => stream.addTrack(track.clone()));
            return stream;
          }} />
          </div>
        </div>
      </div>

      {/* Persistent live status bar across all views in the unified Live Studio frame */}
      {!operateMode && (
        <div className="flex h-6 shrink-0 items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 text-[10px]">
          <span className={`truncate ${/error|alert|fail|denied|block/i.test(status) ? "font-semibold text-[#ff6961]" : "text-[#a1a1aa]"}`}>
            {status}
          </span>
          <span className="hidden shrink-0 font-mono text-[9px] text-[#71717a] sm:inline">
            Live frame stays connected across all tabs · Press OPERATE to return to switcher
          </span>
        </div>
      )}

      {/* FLEXIBLE FULLSCREEN PREVIEW (ALL SCENES GRID OR SINGLE SCENE) */}
      {fullscreenTarget && (
        <div
          ref={fullscreenOverlayRef}
          className="fixed inset-0 z-[100] flex h-screen w-screen flex-col overflow-hidden bg-black text-white"
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3 py-1.5 backdrop-blur-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next: FullscreenTarget = { mode: "grid" };
                  setFullscreenTarget(next);
                  fullscreenTargetRef.current = next;
                  forceDrawRef.current();
                }}
                className={`inline-flex h-7 items-center gap-1 rounded px-2.5 text-[10.5px] font-semibold cursor-pointer ${fullscreenTarget.mode === "grid"
                  ? "bg-white text-black"
                  : "border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:text-white"
                  }`}
              >
                <LayoutGrid className="h-3 w-3" /> All Scenes Grid
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: FullscreenTarget = { mode: "program" };
                  setFullscreenTarget(next);
                  fullscreenTargetRef.current = next;
                  forceDrawRef.current();
                }}
                className={`h-7 rounded px-2.5 font-mono text-[10px] font-semibold cursor-pointer ${fullscreenTarget.mode === "program"
                  ? "bg-[#d11a2a] text-white"
                  : "border border-white/[0.13] bg-[rgba(209,26,42,0.16)] text-[#ff453a] hover:bg-[rgba(209,26,42,0.16)]"
                  }`}
              >
                PGM · {scene.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: FullscreenTarget = { mode: "preview" };
                  setFullscreenTarget(next);
                  fullscreenTargetRef.current = next;
                  forceDrawRef.current();
                }}
                className={`h-7 rounded px-2.5 font-mono text-[10px] font-semibold cursor-pointer ${fullscreenTarget.mode === "preview"
                  ? "bg-[#30d158] text-white"
                  : "border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#30d158] hover:bg-[rgba(48,209,88,0.16)]"
                  }`}
              >
                PVW · {previewScene.toUpperCase()}
              </button>
              {ALL_SCENES.filter(item => {
                const idx = CAM_SCENES.indexOf(item.id);
                return idx < 0 || idx < visibleCamCount;
              }).map(item => {
                const isSelected = fullscreenTarget.mode === "scene" && fullscreenTarget.scene === item.id;
                const isLive = scene === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const next: FullscreenTarget = { mode: "scene", scene: item.id };
                      setFullscreenTarget(next);
                      fullscreenTargetRef.current = next;
                      forceDrawRef.current();
                    }}
                    className={`h-7 rounded px-2 font-mono text-[10px] font-medium cursor-pointer ${isSelected
                      ? "bg-[#d11a2a] text-white"
                      : isLive
                        ? "border border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                        : "border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                      }`}
                  >
                    {item.short}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {fullscreenTarget.mode === "scene" && (
                <>
                  <button
                    type="button"
                    onClick={() => switchScene(fullscreenTarget.scene, "cut")}
                    className="h-7 rounded bg-[#d11a2a] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                  >
                    CUT LIVE (PGM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewScene(fullscreenTarget.scene)}
                    className="h-7 rounded border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-2.5 text-[10.5px] font-semibold text-[#30d158] hover:bg-[rgba(48,209,88,0.16)] cursor-pointer"
                  >
                    QUEUE PVW
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setFtbActive(v => !v)}
                className={`inline-flex h-7 items-center gap-1 rounded border px-2.5 font-mono text-[10px] font-bold cursor-pointer ${ftbActive
                  ? "border-[#ff3746]/50 bg-[#d11a2a] text-white animate-pulse"
                  : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]"
                  }`}
              >
                <EyeOff className="h-3 w-3" /> FTB
              </button>
              {fullscreenTarget.mode === "preview" && (
                <button
                  type="button"
                  onClick={() => takePreviewToProgram("cut")}
                  className="h-7 rounded bg-[#d11a2a] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                >
                  TAKE TO PGM
                </button>
              )}
              <button
                type="button"
                onClick={closeFullscreen}
                className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
              >
                <Minimize2 className="h-3 w-3" /> Exit
                <X className="h-3 w-3 opacity-70" />
              </button>
            </div>
          </div>

          {fullscreenTarget.mode === "grid" ? (() => {
            const fsVisibleScenes = ALL_SCENES.filter(item => {
              const idx = CAM_SCENES.indexOf(item.id);
              return idx < 0 || idx < visibleCamCount;
            });
            return (
              <div
                className={`grid flex-1 min-h-0 min-w-0 grid-cols-2 auto-rows-fr gap-2 overflow-hidden p-2 ${fsVisibleScenes.length > 8 ? "md:grid-cols-4 lg:grid-cols-5" : "md:grid-cols-4"
                  }`}
              >
                {fsVisibleScenes.map(item => {
                  const onProgram = scene === item.id;
                  const onPreview = previewScene === item.id;
                  const gridSlotIdx = CAM_SCENES.indexOf(item.id);
                  const gridWebCam = gridSlotIdx >= 0
                    ? webCameras.find(c => c.assignedSlot === gridSlotIdx && (c.kind === "vdo-ninja" || c.kind === "webrtc-iframe")) ?? null
                    : null;
                  return (
                    <div
                      key={item.id}
                      className={`flex min-h-0 min-w-0 flex-col overflow-hidden rounded border bg-[rgba(8,8,12,0.68)] ${onProgram ? "border-[#ff3746]/50" : onPreview ? "border-[#30d158]/40" : "border-white/[0.09]"
                        }`}
                    >
                      <div className="flex shrink-0 items-center justify-between px-2 py-1">
                        <span className="truncate font-sans text-[10.5px] font-bold text-white">
                          {item.label}{gridWebCam ? ` · ${gridWebCam.name}` : ""}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[8.5px] font-bold ${onProgram ? "text-[#ff453a]" : onPreview ? "text-[#30d158]" : "text-[#71717a]"
                              }`}
                          >
                            {onProgram ? "LIVE" : onPreview ? "PVW" : "READY"}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const next: FullscreenTarget = { mode: "scene", scene: item.id };
                              setFullscreenTarget(next);
                              fullscreenTargetRef.current = next;
                              forceDrawRef.current();
                            }}
                            title={`Expand ${item.short} fullscreen`}
                            className="rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] p-0.5 text-[#f5f5f7] hover:bg-[rgba(255,255,255,0.07)] cursor-pointer"
                          >
                            <Maximize2 className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </div>
                      <div
                        onClick={() => {
                          const next: FullscreenTarget = { mode: "scene", scene: item.id };
                          setFullscreenTarget(next);
                          fullscreenTargetRef.current = next;
                          forceDrawRef.current();
                        }}
                        title={`Click to view ${item.short} fullscreen`}
                        className="relative flex flex-1 min-h-0 min-w-0 items-center justify-center overflow-hidden bg-black cursor-pointer"
                      >
                        <canvas
                          ref={el => {
                            fsGridCanvasRefs.current[item.id] = el;
                          }}
                          width={640}
                          height={360}
                          className="h-full w-full object-contain"
                        />
                        {gridWebCam && getWebCamSurfaceOwner(gridWebCam) === "fullscreen-grid" && (
                          <iframe
                            key={`fsgrid-${gridWebCam.id}-${webCamReloadNonce[gridWebCam.id] ?? 0}`}
                            src={buildWebCamIframeSrc(gridWebCam)}
                            title={`${gridWebCam.name} Fullscreen Grid`}
                            allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-black"
                          />
                        )}
                      </div>
                      <div className="flex shrink-0 gap-1 border-t border-white/[0.09] p-1">
                        <button
                          type="button"
                          onClick={() => switchScene(item.id, "cut")}
                          className="h-6 flex-1 rounded bg-[#d11a2a] text-[9.5px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                        >
                          CUT LIVE
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewScene(item.id)}
                          className="h-6 flex-1 rounded border border-white/[0.09] text-[9.5px] font-semibold text-[#f5f5f7] hover:text-white cursor-pointer"
                        >
                          QUEUE PVW
                        </button>
                      </div>
                    </div>
                  );
                })}
                {(exactOverlayPreview || exactOverlayProgram?.active) && (
                  <div
                    className={`flex flex-col overflow-hidden rounded-lg border-2 ${
                      exactOverlayProgram?.active
                        ? "border-[#d11a2a] bg-black"
                        : "border-[#30d158] bg-black"
                    }`}
                  >
                    <div className="flex shrink-0 items-center justify-between gap-1 border-b border-white/[0.09] bg-[rgba(12,12,16,0.92)] px-2 py-1">
                      <span className="truncate text-[10px] font-semibold text-[#f5f5f7]">
                        {(exactOverlayProgram?.overlay ?? exactOverlayPreview)?.introScene ? "LIVE INTRO" : "OVERLAY"} · {(exactOverlayProgram?.overlay ?? exactOverlayPreview)?.name}
                      </span>
                      {exactOverlayProgram?.active ? (
                        <span className="rounded bg-[#d11a2a] px-1 py-0.5 text-[8.5px] font-bold text-white">PGM</span>
                      ) : (
                        <span className="rounded bg-[rgba(48,209,88,0.2)] px-1 py-0.5 text-[8.5px] font-bold text-[#30d158]">PVW</span>
                      )}
                    </div>
                    <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden bg-black">
                      <canvas
                        ref={el => {
                          fsIntroTileCanvasRef.current = el;
                        }}
                        width={640}
                        height={360}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="flex shrink-0 gap-1 border-t border-white/[0.09] p-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!exactOverlayPreviewRef.current) return;
                          const cmd = { active: true, overlay: exactOverlayPreviewRef.current, startedAt: performance.now() };
                          exactOverlayProgramRef.current = cmd;
                          setExactOverlayProgram(cmd);
                        }}
                        className="h-6 flex-1 rounded bg-[#d11a2a] text-[9.5px] font-semibold text-white hover:bg-[#ff3746] cursor-pointer"
                      >
                        CUT LIVE
                      </button>
                      <button
                        type="button"
                        disabled={!exactOverlayProgram?.active}
                        onClick={() => {
                          if (exactOverlayProgramRef.current) {
                            exactOverlayProgramRef.current = { active: false, overlay: exactOverlayProgramRef.current.overlay, startedAt: 0 };
                          }
                          setExactOverlayProgram(null);
                        }}
                        className="h-6 flex-1 rounded border border-white/[0.09] text-[9.5px] font-semibold text-[#f5f5f7] disabled:opacity-40 cursor-pointer"
                      >
                        OFF AIR
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })() : (
            <div className="flex flex-1 min-h-0 min-w-0 items-center justify-center overflow-hidden bg-black p-1">
              <div
                className="relative max-h-full max-w-full overflow-hidden bg-black"
                style={{ width: "min(100%, calc((100dvh - 56px) * 16 / 9))", aspectRatio: "16 / 9" }}
              >
                <canvas
                  ref={fsSingleCanvasRef}
                  width={1920}
                  height={1080}
                  className="block h-full w-full object-contain"
                />
                {(() => {
                  const fsSlotIdx = activeFullscreenScene ? CAM_SCENES.indexOf(activeFullscreenScene) : -1;
                  const fsWebCam = fsSlotIdx >= 0 ? webCameras.find(c => c.assignedSlot === fsSlotIdx && (c.kind === "vdo-ninja" || c.kind === "webrtc-iframe")) : null;
                  if (fsWebCam && getWebCamSurfaceOwner(fsWebCam) === "fullscreen-single") {
                    return (
                      <iframe
                        key={`fssingle-${fsWebCam.id}-${webCamReloadNonce[fsWebCam.id] ?? 0}`}
                        src={buildWebCamIframeSrc(fsWebCam)}
                        title={fsWebCam.name}
                        allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="absolute inset-0 h-full w-full border-0 bg-black"
                      />
                    );
                  }
                  if (activeFullscreenScene === "net" && netMode === "iframe" && netEmbedUrl) {
                    return (
                      <iframe
                        src={netEmbedUrl}
                        title="Fullscreen Remote Camera"
                        allow="camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture; encrypted-media"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="absolute inset-0 h-full w-full border-0 bg-black"
                      />
                    );
                  }
                  return null;
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MOBILE REMOTE PAIRING MODAL */}
      {showRemoteModal && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          onClick={() => setShowRemoteModal(false)}
        >
          <div
            className="glass-panel w-full max-w-md space-y-4 rounded-2xl p-5 text-[#f5f5f7] shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Smartphone className="h-4 w-4 text-[#ff453a]" />
                Mobile Scene Switcher Remote
              </div>
              <button
                type="button"
                onClick={() => setShowRemoteModal(false)}
                className="rounded p-1 text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 rounded-xl border border-white/[0.09] bg-white/[0.035] p-4 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a1a1aa]">
                Scan QR on Phone or Enter Code (Expires in 10 min)
              </div>
              {!remoteCodeConsumed && (remoteUrl || remoteOriginUrl) ? (
                <div className="mx-auto w-fit overflow-hidden rounded-xl bg-white p-1.5 shadow-lg">
                  <QrCodeSvg value={remoteUrl || remoteOriginUrl} size={172} />
                </div>
              ) : (
                <div className="mx-auto flex h-[172px] w-[172px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.14] bg-black/40 px-3 text-[11px] text-[#a1a1aa]">
                  <span>{remoteCodeConsumed ? "Code already used" : "Preparing QR…"}</span>
                  {remoteCodeConsumed && (
                    <button
                      type="button"
                      onClick={() => void rotateRemoteCode()}
                      className="rounded bg-[#d11a2a] px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer"
                    >
                      New QR &amp; Code
                    </button>
                  )}
                </div>
              )}
              <div className="font-mono text-2xl font-extrabold tracking-[0.22em] text-white">
                {remoteCodeConsumed ? "USED" : remoteCode ? `${remoteCode.slice(0, 4)}-${remoteCode.slice(4)}` : "--------"}
              </div>
              <p className="text-[10.5px] text-[#a1a1aa]">
                Scanning fills the code automatically — then tap <strong className="text-white">Request Host Approval</strong>.
              </p>
              <div className="flex items-center justify-center gap-2">
                <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${remoteMobileConnected ? "bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${remoteMobileConnected ? "bg-[#30d158]" : "bg-[#71717a]"}`} />
                  {remoteMobileConnected ? "Approved Device Connected" : "Waiting for approval…"}
                </div>
                <button
                  type="button"
                  onClick={() => void rotateRemoteCode()}
                  className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-0.5 text-[10px] font-semibold text-[#f5f5f7] hover:border-[#ff3746]/50 cursor-pointer"
                >
                  New Code
                </button>
              </div>
            </div>

            {remoteDevices.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a1a1aa]">
                  Device Requests &amp; Paired Controllers
                </div>
                <div className="max-h-36 space-y-1.5 overflow-y-auto">
                  {remoteDevices.map(dev => (
                    <div key={dev.id} className="flex items-center justify-between gap-2 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11px]">
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">{dev.label}</div>
                        <div className={`text-[10px] ${dev.status === "approved" ? "text-[#30d158]" : dev.status === "pending" ? "text-[#ffd60a]" : "text-[#a1a1aa]"}`}>
                          {dev.status === "approved" ? "Approved · "+(dev.operatorRole??"full") : dev.status === "pending" ? "Awaiting approval" : "Revoked"}
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {dev.status === "pending" && <select aria-label="Operator role" id={"remote-role-"+dev.id} className="bg-[#15161b] rounded text-xs" defaultValue="observer"><option value="observer">Observer</option><option value="director">Director</option><option value="audio">Audio</option><option value="full">Full</option></select>}
                        {dev.status === "pending" && (
                          <button
                            type="button"
                            disabled={remoteDecisionBusyId === dev.id}
                            onClick={e => {
                              e.stopPropagation();
                              void handleRemoteDeviceDecision(dev.id, "approved",(document.getElementById("remote-role-"+dev.id) as HTMLSelectElement)?.value as "director"|"audio"|"observer"|"full" || "observer");
                            }}
                            className="rounded border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-2.5 py-1 text-[10px] font-semibold text-[#30d158] hover:bg-[rgba(48,209,88,0.26)] disabled:opacity-45 cursor-pointer"
                          >
                            {remoteDecisionBusyId === dev.id ? "Saving…" : "Approve"}
                          </button>
                        )}
                        {dev.status !== "revoked" && (
                          <button
                            type="button"
                            disabled={remoteDecisionBusyId === dev.id}
                            onClick={e => {
                              e.stopPropagation();
                              void handleRemoteDeviceDecision(dev.id, "revoked");
                            }}
                            className="rounded border border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] px-2.5 py-1 text-[10px] font-semibold text-[#ff453a] hover:bg-[rgba(209,26,42,0.26)] disabled:opacity-45 cursor-pointer"
                          >
                            {dev.status === "pending" ? "Deny" : "Revoke"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {remoteActionError && (
                  <p className="rounded border border-[#ff3746]/45 bg-[rgba(209,26,42,0.14)] px-2.5 py-1.5 text-[10.5px] text-[#ff453a]">
                    {remoteActionError}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11px] text-[#a1a1aa]">
                Open this link on your phone (same Wi-Fi network), submit the one-time code, then approve the device above:
              </div>
              <div className="flex gap-1.5">
                <input
                  readOnly
                  value={remoteUrl || remoteOriginUrl || "Creating link…"}
                  className="h-9 min-w-0 flex-1 rounded border border-white/[0.09] bg-black px-2.5 font-mono text-[11px] text-[#f5f5f7]"
                />
                <button
                  type="button"
                  disabled={!remoteUrl && !remoteOriginUrl}
                  onClick={() => {
                    void navigator.clipboard.writeText(remoteUrl || remoteOriginUrl);
                    setCopiedRemoteUrl(true);
                    setTimeout(() => setCopiedRemoteUrl(false), 1800);
                  }}
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded bg-[#d11a2a] px-3 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  {copiedRemoteUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedRemoteUrl ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <a
                  href={remoteOriginUrl || "/live/remote"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-medium text-[#f5f5f7] hover:text-[#ff453a] hover:underline"
                >
                  Open Remote in New Tab →
                </a>
                <span className="text-[10px] text-[#71717a]">Also works at /live/remote</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
