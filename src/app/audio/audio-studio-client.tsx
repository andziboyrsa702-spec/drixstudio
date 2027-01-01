"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  AudioLines,
  Compass,
  Copy,
  Disc,
  Download,
  Flag,
  FolderPlus,
  Headphones,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Power,
  Redo2,
  Repeat,
  RotateCcw,
  Save,
  Scissors,
  SkipBack,
  Sliders,
  Snowflake,
  Square,
  Trash2,
  Undo2,
  Upload,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { defaultKeys,isKeyMap,studioKeys } from "@/lib/audio-shortcuts";
import { DetachedMixer } from "@/components/audio/detached-mixer";
import { EngineeringDesk } from "@/components/audio/engineering-desk";
import { TakeJournal, discardTake } from "@/lib/audio-journal";
import { compRegion, busPath, scheduleEnvelope } from "@/lib/audio-timeline";
import { AutomationLaneEditor } from "@/components/audio/automation-lane-editor";
import { ClipWaveformEditor } from "@/components/audio/clip-waveform-editor";
import { OverviewWaveformCanvas, TimelineClipCanvas } from "@/components/audio/timeline-clip-canvas";
import { StudioMetersRack } from "@/components/audio/studio-meters-rack";
import { RotaryKnob } from "@/components/audio/rotary-knob";
import { CompressorCurveCanvas, DraggableEqNodeStrip } from "@/components/audio/pro-dock-visuals";
import { createSynthesizedDemoStems } from "@/lib/audio-demo-session";
import { removeSilenceFromBuffer, reverseAudioBuffer } from "@/lib/audio-waveform-cache";
import { LiveInputConsole } from "@/components/audio/live-input-console";
import { NativeAudioEnginePanel } from "@/components/audio/native-audio-engine-panel";
import { RecordingSuite } from "@/components/audio/recording-suite";
import { AudioIntelligenceStudio } from "@/components/audio/audio-intelligence-studio";
import { DrixPluginRack } from "@/components/audio/drix-plugin-rack";
import { SonicField3D } from "@/components/audio/sonic-field-3d";
import { FxEffectVisual } from "@/components/audio/fx-effect-visual";
import { StereoFieldMonitor } from "@/components/audio/stereo-field-monitor";
import { SignalPathAutopilot } from "@/components/audio/signal-path-autopilot";
import { Vst3SubstitutionPanel } from "@/components/audio/vst3-substitution-panel";
import { formatDuration } from "@/lib/timecode";
import { resampleAudioBuffer, normalizeToLufs, processStereoDynamics, processStereoDynamicEq, processStereoTransientDesigner } from "@/lib/audio-engine-pro";
import { processMasterRack } from "@/lib/mastering-suite";
import { MASTER_HARDWARE_LIBRARY, createMasterHardwareSlot, processMasterHardwareRack } from "@/lib/master-hardware";
import {
  applyPitchCorrectionAsync,
  detectPitchAutocorrelation,
  hzToMidi,
  midiToNoteName,
  NOTE_NAMES,
  type ScaleType
} from "@/lib/pitch-dsp";
import {
  buildEqResponsePath,
  buildFxChain,
  buildImpulseResponse,
  DEFAULT_EQ_BANDS,
  DEFAULT_FX_RACK,
  encodeWavWithFormat,
  EQ_PRESETS,
  measureAudioMetrics,
  measureStereoMeter,
  normalizeEqBands,
  type EqBandConfig,
  type ExportSampleRate,
  type FxSlot,
  type FxModulationRoute,
  type WavBitDepth
} from "@/lib/audio-dsp-engine";

import {
  type TrackGroup,
  type DawTrack,
  type AutomationPoint,
  type TrackAutomation,
  type SidechainSettings,
  type ChannelSendSettings,
  type GroupBusSettings,
  type AuxReturnSettings,
  DEFAULT_AUX_RETURNS,
  AUDIO_GROUPS,
  DEFAULT_SEND,
  scheduleTrackAutomation,
  type ChannelProcessingSettings,
  DEFAULT_CHANNEL_PROCESSING,
  type ChannelInsertNodes,
  configureChannelInsertNodes, compressorDelayFrames, decodeStudioAudio,
  connectChannelProcessing,
  type DynamicsSettings,
  type MasteringSettings,
  type RackTab,
  type AudioWorkspace,
  type SavedCustomPreset,
  CUSTOM_PRESETS_KEY,
  WORKSPACE_STATE_KEY,
  TRACK_ACCENT_COLORS,
  TRACK_WAVE_COLORS,
  formatTimeMs,
  formatBarsBeats,
  saveLocalAudioBlob,
  loadLocalAudioBlob,
  audioBufferToPcmWav, saveFloatSource,
  DEFAULT_DYNAMICS,
  DEFAULT_MASTERING,
  computePeaks,
} from "@/lib/audio-studio-helpers";
import { connectPluginChain, createPluginSlot, PLUGIN_BY_ID, type PluginChainSlot } from "@/lib/audio-plugin-rack-50";
import { useMixHistory } from "@/components/audio/use-mix-history";
import { StudioModeBar, modeForDockKey, MODE_TABS, type StudioMode } from "@/components/audio/studio-mode-bar";
import { scopedDraftKey } from "@/lib/production-core";
import { loadCloudSession, saveCloudSession, listCloudRevisions } from "@/lib/audio-session-cloud";

export type StudioAudioAsset = {
  id: string;
  project_id: string;
  projectName: string;
  name: string;
  media_type: string;
  url: string | null;
};

const PLUGIN_CHAIN_KEY = "drix_plugin_chain_v1";

type SavedWorkspace = {
  layout?:{showInspector:boolean;drawerOpen:boolean;dockSize:number;timelineZoom:number;gridSnap:boolean};
  bpm?:number; bypassAll?:boolean; loopEnabled?:boolean;
  loopRange?:{start:number;end:number}|null;
  exportSampleRate?: ExportSampleRate;
  exportBitDepth?: WavBitDepth;
  rackTab?: RackTab;
  arrangementMarkers?: { id: string; name: string; time: number }[];
  channelProcessing?: Record<string, ChannelProcessingSettings>;
  channelFxRacks?: Record<string, FxSlot[]>;
  channelSends?: Record<string, ChannelSendSettings>;
  trackRouting?: Record<string, "master" | TrackGroup>;
  groupBusSettings?: Record<string, GroupBusSettings>;
  trackAutomation?: Record<string, TrackAutomation>;
  sidechainSettings?: Record<string, SidechainSettings>;
  auxReturnSettings?: AuxReturnSettings;
  eqBands?: EqBandConfig[];
  activeEqPreset?: string;
  eqBypass?: boolean;
  soloEqBandId?: string | null;
  dynamics?: DynamicsSettings;
  fxRack?: FxSlot[];
  mastering?: MasteringSettings;
  pitchKey?: number;
  pitchScale?: ScaleType;
  pitchStrength?: number;
  pitchSpeed?: number;
  pitchMode?: "natural" | "robotic";
  formantShift?: number;
  dynamicEq?: MixSnapshot["dynamicEq"];
  fxModulation?: FxModulationRoute;
  pluginChain?: PluginChainSlot[];
  pluginBypass?: boolean;
  pluginsInMix?: boolean;
  savedTracks?: {
    trackId?: string;
    laneKey?: string;
    frozen?: boolean;
    color?:string;
    speaker?: string;
    inverted?: boolean;
    thaw?: DawTrack["thaw"];
    assetId?: string;
    localAudioKey?: string;
    name?: string;
    group: TrackGroup;
    volume: number;
    pan: number;
    mono: boolean;
    muted: boolean;
    solo: boolean;
    trimStart: number;
    trimEnd: number;
    offset: number;
    crossfadeSec: number;
    clipGainDb?: number; fadeInSec?: number; fadeOutSec?: number;
  }[];
};

/** Everything about processing that Undo can put back. Tracks are kept separately. */
type MixSnapshot = {
  eqBands: EqBandConfig[]; eqBypass: boolean; activeEqPreset: string;
  dynamics: DynamicsSettings; dynamicEq: { enabled: boolean; thresholdDb: number; rangeDb: number; attackMs: number; releaseMs: number };
  fxRack: FxSlot[]; fxModulation: FxModulationRoute; mastering: MasteringSettings;
  channelProcessing: Record<string, ChannelProcessingSettings>; channelFxRacks: Record<string, FxSlot[]>;
  channelSends: Record<string, ChannelSendSettings>; trackRouting: Record<string, "master" | TrackGroup>;
  groupBusSettings: Record<string, GroupBusSettings>; trackAutomation: Record<string, TrackAutomation>;
  sidechainSettings: Record<string, SidechainSettings>; auxReturnSettings: AuxReturnSettings;
  pitchKey: number; pitchScale: ScaleType; pitchStrength: number; pitchSpeed: number; pitchMode: "natural" | "robotic"; formantShift: number;
  pluginChain: PluginChainSlot[]; pluginBypass: boolean; pluginsInMix: boolean;
};

type HistoryEntry=DawTrack[]|MixSnapshot;
// Count shared source buffers once. Keep at least one undo step even for
// very large sessions and allow deeper history for lightweight edits.
function appendHistory(stack:HistoryEntry[],entry:HistoryEntry) {
  const items=[...stack.slice(-499),entry];
  const seen=new Set<AudioBuffer>();
  let bytes=0;
  for(let i=items.length-1;i>=0;i--) {
    const item=items[i];
    if(!Array.isArray(item))continue;
    for(const t of item) for(const b of [t.buffer,t.originalBuffer]) {
      if(seen.has(b))continue;
      seen.add(b);
      bytes+=b.length*b.numberOfChannels*4;
    }
    if(bytes>384*1024**2)return items.slice(Math.min(items.length-1,i+1));
  }
  return items;
}

export function AudioStudioClient({
  assets,
  initialProjectId,
  initialSampleRate,
  userId,
  projects
}: {
  assets: StudioAudioAsset[];
  initialProjectId?: string;
  initialSampleRate: ExportSampleRate;
  userId:string;
  projects: Array<{ id: string; name: string }>;
}) {
  const workspaceKey=scopedDraftKey(WORKSPACE_STATE_KEY,userId,initialProjectId);
  const [selectedAssetId, setSelectedAssetId] = useState(
    () => assets.find(a => a.project_id === initialProjectId)?.id ?? assets[0]?.id ?? ""
  );
  const [audioOutputDevices, setAudioOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioOutputId, setSelectedAudioOutputId] = useState("default");
  const [supportsAudioOutputSelection, setSupportsAudioOutputSelection] = useState(false);
  const audioOutputDeviceIdRef = useRef("default");
  useEffect(() => { audioOutputDeviceIdRef.current = selectedAudioOutputId; }, [selectedAudioOutputId]);
  useEffect(() => {
    setSupportsAudioOutputSelection(typeof AudioContext !== "undefined" && "setSinkId" in AudioContext.prototype);
    const refresh = async () => {
      try {
        const devices = await navigator.mediaDevices?.enumerateDevices();
        setAudioOutputDevices((devices ?? []).filter(device => device.kind === "audiooutput" && device.deviceId !== "default"));
      } catch { setAudioOutputDevices([]); }
    };
    void refresh();
    navigator.mediaDevices?.addEventListener?.("devicechange", refresh);
    return () => navigator.mediaDevices?.removeEventListener?.("devicechange", refresh);
  }, []);

  const [missing,setMissing]=useState<NonNullable<SavedWorkspace["savedTracks"]>>([]);
  const [tracks, setTracks] = useState<DawTrack[]>([]);
  const [trackLevels, setTrackLevels] = useState<Record<string, { left: number; right: number; leftRms: number; rightRms: number; leftHold: number; rightHold: number }>>({});
  const [channelProcessing, setChannelProcessing] = useState<Record<string, ChannelProcessingSettings>>({});
  const [channelFxRacks, setChannelFxRacks] = useState<Record<string, FxSlot[]>>({});
  const [channelSends, setChannelSends] = useState<Record<string, ChannelSendSettings>>({});
  const [trackRouting, setTrackRouting] = useState<Record<string, "master" | TrackGroup>>({});
  const [groupBusSettings, setGroupBusSettings] = useState<Record<string, GroupBusSettings>>({
    Vocals: { gain: 1, muted: false }, Dialogue: { gain: 1, muted: false },
    Music: { gain: 1, muted: false }, SFX: { gain: 1, muted: false }
  });
  const [trackAutomation, setTrackAutomation] = useState<Record<string, TrackAutomation>>({});
  const [sidechainSettings, setSidechainSettings] = useState<Record<string, SidechainSettings>>({});
  const sidechainSettingsRef = useRef(sidechainSettings);
  useEffect(() => { sidechainSettingsRef.current = sidechainSettings; }, [sidechainSettings]);
  const [auxReturnSettings, setAuxReturnSettings] = useState<AuxReturnSettings>(DEFAULT_AUX_RETURNS);
  const meterHoldRef = useRef<Record<string, { left: number; right: number }>>({});
  const [activeTrackId, setActiveTrackId] = useState<string>("");
  const [rackTab, setRackTab] = useState<RackTab>("eq");
  const [activeWorkspace, setActiveWorkspace] = useState<AudioWorkspace>("mixing");
  const activeWorkspaceRef = useRef<AudioWorkspace>("mixing");
  useEffect(() => { activeWorkspaceRef.current = activeWorkspace; }, [activeWorkspace]);
  const [timelineZoom, setTimelineZoom] = useState(100);
  const [showInspector, setShowInspector] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [dockView, setDockView] = useState<"editor" | "tool">("editor");
  const [dockExpanded, setDockExpanded] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [armedTrackIds, setArmedTrackIds] = useState<Record<string, boolean>>({});
  const [monitoredTrackIds, setMonitoredTrackIds] = useState<Record<string, boolean>>({});
  const [gridSnap, setGridSnap] = useState(true);
  const [timelineTool, setTimelineTool] = useState<"select" | "cut">("select");
  const [cutPreview, setCutPreview] = useState<{ clipId: string; pct: number; timeSec: number } | null>(null);
  const dragTooltipRef = useRef<HTMLDivElement | null>(null);
  const [undoStack, setUndoStack] = useState<Array<DawTrack[] | MixSnapshot>>([]);
  const [redoStack, setRedoStack] = useState<Array<DawTrack[] | MixSnapshot>>([]);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; trackId: string | null; timeSec?: number } | null>(null);
  const [clipClipboard, setClipClipboard] = useState<DawTrack | null>(null);
  const [loopRange, setLoopRange] = useState<{ start: number; end: number } | null>(null);
  const rulerDragRef = useRef<{ startSec: number; startX: number; dragging: boolean } | null>(null);
  const clipDragRef = useRef<{
    id: string;
    mode: "move" | "trimL" | "trimR" | "fadeIn" | "fadeOut";
    startX: number;
    laneWidth: number;
    origTimelineDuration: number;
    origOffset: number;
    origTrimStart: number;
    origTrimEnd: number;
    origFadeIn: number;
    origFadeOut: number;
    pendingPatch: Partial<DawTrack> | null;
    clipEl: HTMLElement | null;
    dotEl: HTMLElement | null;
    bufferDuration: number;
    beforeTracks: DawTrack[];
    moved: boolean;
  } | null>(null);

  const historyRef = useRef<{ undo: () => void; redo: () => void }>({ undo: () => {}, redo: () => {} });
  function openTool(workspace: AudioWorkspace, nextRack?: RackTab, toggleIfActive = false) {
    const isSame =
      dockView === "tool" &&
      activeWorkspace === workspace &&
      (!nextRack || rackTab === nextRack);
    if (toggleIfActive && drawerOpen && isSame) {
      setDrawerOpen(false);
      setDockExpanded(false);
      setOpenMenu(null);
      return;
    }
    setDockView("tool");
    setActiveWorkspace(workspace);
    if (nextRack) setRackTab(nextRack);
    setDrawerOpen(true);
    setOpenMenu(null);
  }
  const [djDeckAId, setDjDeckAId] = useState("");
  const [djDeckBId, setDjDeckBId] = useState("");
  const [djCrossfade, setDjCrossfade] = useState(0);
  const djBaseGainRef = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!tracks.length) {
      setDjDeckAId("");
      setDjDeckBId("");
      return;
    }
    setDjDeckAId(current => tracks.some(track => track.id === current) ? current : tracks[0].id);
    setDjDeckBId(current => tracks.some(track => track.id === current) ? current : (tracks[1] ?? tracks[0]).id);
  }, [tracks]);
  const [bypassAll, setBypassAll] = useState(false);

  // DSP Rack States (100% clean flat passthrough by default — no auto-applied effects)
  const [eqBands, setEqBands] = useState<EqBandConfig[]>(() =>
    EQ_PRESETS.flat.bands.map(b => ({ ...b }))
  );
  const [activeEqPreset, setActiveEqPreset] = useState("flat");
  const [eqCompare, setEqCompare] = useState<EqBandConfig[] | null>(null);
  const [eqCompareActive, setEqCompareActive] = useState(false);
  const [eqHistory, setEqHistory] = useState<EqBandConfig[][]>([]);
  const [eqFuture, setEqFuture] = useState<EqBandConfig[][]>([]);
  const eqPreviousRef = useRef<EqBandConfig[] | null>(null);
  const eqHistoryLockRef = useRef(false);
  const [eqBypass, setEqBypass] = useState(false);
  const [soloEqBandId, setSoloEqBandId] = useState<string | null>(null);
  const [dynamics, setDynamics] = useState<DynamicsSettings>(DEFAULT_DYNAMICS);
  const [dynamicEq, setDynamicEq] = useState({ enabled: false, thresholdDb: -24, rangeDb: 6, attackMs: 8, releaseMs: 160 });
  const [spectrumPeaks, setSpectrumPeaks] = useState<number[]>([]);
  const [stereoFieldSamples, setStereoFieldSamples] = useState<Array<{ left: number; right: number }>>([]);
  const [fxRack, setFxRack] = useState<FxSlot[]>(() => DEFAULT_FX_RACK.map(s => ({ ...s })));
  const [fxModulation, setFxModulation] = useState<FxModulationRoute>({
    id: "fx-mod-1", enabled: false, source: "lfo", targetSlotId: "fx-vibrato",
    targetParam: "rate", amount: 0.12, rateHz: 0.7, attackMs: 15, decayMs: 120, releaseMs: 250
  });
  const [mastering, setMastering] = useState<MasteringSettings>(DEFAULT_MASTERING);

  const [pluginChain, setPluginChain] = useState<PluginChainSlot[]>(() => [
    createPluginSlot("subsculpt-hpf"),
    createPluginSlot("optolevel-2a"),
    createPluginSlot("tubewarmth-12ax7"),
    createPluginSlot("plategold-140")
  ]);
  const [pluginBypass, setPluginBypass] = useState(false);
  // Off by default so existing sessions sound exactly as before.
  const [pluginsInMix, setPluginsInMix] = useState(false);
  const pluginDisposeRef = useRef<(() => void) | null>(null);
  const chainLoadedRef = useRef(false);
  const [historyEpoch, setHistoryEpoch] = useState(0);
  const [studioMode, setStudioMode] = useState<StudioMode>("edit");
  const [keys,setKeys]=useState<Record<string,string>>(defaultKeys);
  const [engineering,setEngineering]=useState(false);
  const journal=useRef<TakeJournal|null>(null);
  const journalCleanup=useRef(new Map<string,string>());
  const exportDialog = useRef<HTMLDialogElement>(null);
  const [dockSize, setDockSize] = useState(32);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [cloudProjectId, setCloudProjectId] = useState(initialProjectId ?? projects[0]?.id ?? "");
  const [cloudBusy, setCloudBusy] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(PLUGIN_CHAIN_KEY) ?? "null") as PluginChainSlot[] | null;
      if (Array.isArray(saved) && saved.every(slot => PLUGIN_BY_ID.has(slot.pluginId))) setPluginChain(saved);
    } catch {
      // ignore corrupted saved chain
    }
  }, []);
  useEffect(() => {
    // Skip the first run so the default chain cannot overwrite the saved one before it loads.
    if (!chainLoadedRef.current) { chainLoadedRef.current = true; return; }
    try { window.localStorage.setItem(PLUGIN_CHAIN_KEY, JSON.stringify(pluginChain)); } catch { /* quota */ }
  }, [pluginChain]);

  // Vocal Pitch / Auto-Tune State
  const [pitchKey, setPitchKey] = useState(0); // 0=C
  const [pitchScale, setPitchScale] = useState<ScaleType>("major");
  const [pitchStrength, setPitchStrength] = useState(0.85);
  const [pitchSpeed, setPitchSpeed] = useState(0.35);
  const [pitchMode, setPitchMode] = useState<"natural" | "robotic">("natural");
  const [formantShift, setFormantShift] = useState(0); // -12..+12 semitones eq shift
  const [processingPitch, setProcessingPitch] = useState(false);
  const [pitchProgress, setPitchProgress] = useState(0);

  // Transport & Live Mic Recording
  const [playing, setPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [playhead, setPlayhead] = useState(0);
  const pendingSeekResumeRef = useRef(false);
  const loopRef = useRef({ enabled: loopEnabled, range: loopRange });
  useEffect(() => { loopRef.current = { enabled: loopEnabled, range: loopRange }; }, [loopEnabled, loopRange]);
  const pendingSeekTimeRef = useRef<number | null>(null);
  const [arrangementMarkers, setArrangementMarkers] = useState<{id:string;name:string;time:number}[]>([]);
  const [markerName,setMarkerName]=useState("Verse");
  const [compIn,setCompIn]=useState(0);
  const [compOut,setCompOut]=useState(0);
  const [compTrackId,setCompTrackId]=useState<string|null>(null);
  const [referenceTrackId,setReferenceTrackId]=useState<string|null>(null);
  const [referenceCompare,setReferenceCompare]=useState(false);
  const referenceSoloSnapshotRef=useRef<Record<string,boolean>|null>(null);
  const [batchExportIds,setBatchExportIds]=useState<string[]>([]);
  const [batchExporting,setBatchExporting]=useState(false);
  const [loadingAsset, setLoadingAsset] = useState(false);
  const [punchToRange,setPunchToRange]=useState(false);
  const [punchComplete,setPunchComplete]=useState(false);
  const missingFrames=useRef(0);
  const [recordingMic, setRecordingMic] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  // Export & Reference
  const [exportBitDepth, setExportBitDepth] = useState<WavBitDepth>(24);
  const [exportSampleRate, setExportSampleRate] = useState<ExportSampleRate>(initialSampleRate);
  const [exporting, setExporting] = useState(false);
  const [savingToProject, setSavingToProject] = useState(false);
  const [status, setStatus] = useState("Space to play or pause · S to split · B to bypass master effects");

  // Custom presets
  const [customPresets, setCustomPresets] = useState<SavedCustomPreset[]>([]);
  const [presetNameInput, setPresetNameInput] = useState("");

  // Live Telemetry
  const [liveMetrics, setLiveMetrics] = useState({
    lufs: -70,
    peakDb: -70,
    truePeakDb: -70,
    phase: 1,
    monoCompatibilityDb: 0,
    grDb: 0,
    clipping: false,
    note: "--",
    hz: 0
  });

  // Web Audio & Canvas Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const compNodeRef = useRef<DynamicsCompressorNode | null>(null);
  const analyserLRef = useRef<AnalyserNode | null>(null);
  const analyserRRef = useRef<AnalyserNode | null>(null);
  const startWallRef = useRef(0);
  const startOffsetRef = useRef(0);
  const rafRef = useRef(0);

  const micRecorderRef = useRef<AudioWorkletNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micContextRef = useRef<AudioContext | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micSilentGainRef = useRef<GainNode | null>(null);
  const micChunksRef = useRef<Array<{ left: Float32Array; right: Float32Array }>>([]);
  const recordStartOffsetRef = useRef(0);
  const recordStartWallRef = useRef(0);
  const recordLaneKeyRef = useRef<string | null>(null);
  const liveRecPeaksRef = useRef<Array<{ peak: number; rms: number; t: number }>>([]);
  const liveRecCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveRecClipRef = useRef<HTMLDivElement | null>(null);
  const liveRecRafRef = useRef(0);
  const liveRecAutoStartedPlayRef = useRef(false);
  const togglePlayRef = useRef<(() => Promise<void>) | null>(null);
  const workletLoads = useRef(new WeakMap<BaseAudioContext, Promise<boolean>>());
  const recorderBusy = useRef(false);
  const workletReadyRef = useRef(false);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const eqDragRef = useRef<number | null>(null);
  const rtaCanvasRef = useRef<HTMLCanvasElement>(null);
  const sessionSpectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const goniometerCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mixBusRef = useRef<GainNode | null>(null);
  const meterTapRef = useRef<GainNode | null>(null);
  const dspTailRef = useRef<AudioNode | null>(null);
  const skipNextHotSwapRef = useRef(false);
  const trackNodesRef = useRef<Map<string, { gain: GainNode; clipEnvelope: GainNode; automationGain: GainNode; sidechainGain: GainNode; panner: StereoPannerNode; analyserL: AnalyserNode; analyserR: AnalyserNode; inserts: ChannelInsertNodes; delaySendPre: GainNode; delaySendPost: GainNode; reverbSendPre: GainNode; reverbSendPost: GainNode; routeGains: Map<string, GainNode> }>>(new Map());
  const groupBusNodesRef = useRef<Map<string, GainNode>>(new Map());
  const auxReturnNodesRef = useRef<{ delay: DelayNode; feedback: GainNode; delayReturn: GainNode; reverbReturn: GainNode } | null>(null);

  useEffect(() => {
    const previous = eqPreviousRef.current;
    if (eqHistoryLockRef.current) { eqHistoryLockRef.current = false; eqPreviousRef.current = eqBands.map(b => ({ ...b })); return; }
    if (previous && JSON.stringify(previous) !== JSON.stringify(eqBands)) { setEqHistory(history => [...history.slice(-49), previous]); setEqFuture([]); }
    eqPreviousRef.current = eqBands.map(b => ({ ...b }));
  }, [eqBands]);

  useEffect(() => {
    const ctx = audioCtxRef.current;
    const nodes = auxReturnNodesRef.current;
    if (!ctx || !nodes) return;
    const now = ctx.currentTime;
    nodes.delay.delayTime.setTargetAtTime(auxReturnSettings.delayTimeSec, now, 0.02);
    nodes.feedback.gain.setTargetAtTime(auxReturnSettings.delayFeedback, now, 0.02);
    nodes.delayReturn.gain.setTargetAtTime(auxReturnSettings.delayLevel, now, 0.02);
    nodes.reverbReturn.gain.setTargetAtTime(auxReturnSettings.reverbLevel, now, 0.02);
  }, [auxReturnSettings]);

  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || trackNodesRef.current.size === 0) return;
    for (const [trackId, nodes] of trackNodesRef.current) {
      configureChannelInsertNodes(nodes.inserts, channelProcessing[trackId], ctx.currentTime);
    }
  }, [channelProcessing]);

  // Reschedule only on mix edits, not on each animation frame.

  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || trackNodesRef.current.size === 0) return;
    const now = ctx.currentTime;
    const anySolo = tracks.some(t => t.solo);
    for (const track of tracks) {
      const nodes = trackNodesRef.current.get(track.id);
      if (!nodes) continue;
      nodes.panner.channelCount = track.mono ? 1 : 2;
      const audible = !track.muted && (!anySolo || track.solo);
      nodes.gain.gain.setTargetAtTime(audible ? (track.inverted ? -1 : 1) : 0, now, 0.015);
      const automation = trackAutomation[track.id];
      if (automation?.volume?.length) scheduleTrackAutomation(nodes.automationGain.gain, automation.volume, startOffsetRef.current + Math.max(0, now-startWallRef.current), Math.max(now,startWallRef.current), track.volume, 0, 2);
      else { nodes.automationGain.gain.cancelScheduledValues(now); nodes.automationGain.gain.setTargetAtTime(track.volume, now, 0.015); }
      if (automation?.pan?.length) scheduleTrackAutomation(nodes.panner.pan, automation.pan, startOffsetRef.current + Math.max(0, now-startWallRef.current), Math.max(now,startWallRef.current), track.pan, -1, 1);
      else { nodes.panner.pan.cancelScheduledValues(now); nodes.panner.pan.setTargetAtTime(track.pan, now, 0.015); }
      const send = { ...DEFAULT_SEND, ...channelSends[track.id] };
      nodes.delaySendPre.gain.setTargetAtTime(send.preFader ? send.delay : 0, now, 0.015);
      nodes.delaySendPost.gain.setTargetAtTime(send.preFader ? 0 : send.delay, now, 0.015);
      nodes.reverbSendPre.gain.setTargetAtTime(send.preFader ? send.reverb : 0, now, 0.015);
      nodes.reverbSendPost.gain.setTargetAtTime(send.preFader ? 0 : send.reverb, now, 0.015);
      const route = trackRouting[track.id] ?? (track.group === "Master" ? "master" : track.group);
      for (const [key, routeGain] of nodes.routeGains) routeGain.gain.setTargetAtTime(audible && key === route ? 1 : 0, now, 0.015);
    }
    for (const group of AUDIO_GROUPS) {
      const node = groupBusNodesRef.current.get(group);
      if (node) node.gain.setTargetAtTime(busPath(groupBusSettings,group).gain, now, 0.015);
    }
  }, [channelSends, groupBusSettings, trackAutomation, trackRouting, tracks]);

  const activeTrack = useMemo(
    () => tracks.find(t => t.id === activeTrackId) ?? tracks[0] ?? null,
    [tracks, activeTrackId]
  );

  const totalDuration = useMemo(() => {
    if (tracks.length === 0) return 0;
    return Math.max(
      ...tracks.map(t => t.offset + Math.max(1/t.buffer.sampleRate, t.trimEnd - t.trimStart))
    );
  }, [tracks]);

  const overviewTracks = useMemo(
    () =>
      tracks.map((track, idx) => ({
        buffer: track.buffer,
        offset: track.offset,
        trimStart: track.trimStart,
        trimEnd: track.trimEnd,
        muted: track.muted,
        color: TRACK_WAVE_COLORS[idx % TRACK_WAVE_COLORS.length],
        clipGainDb: track.clipGainDb
      })),
    [tracks]
  );

  const activeTrackIndex = activeTrack ? tracks.findIndex(t => t.id === activeTrack.id) : -1;
  const barDurationSec = (60 / Math.max(40, Math.min(220, bpm))) * 4;
  // Add right-side headroom so clips can always be grabbed and dragged freely to the right
  const timelineDuration = Math.max(
    totalDuration > 0 ? totalDuration + barDurationSec * 2 : barDurationSec * 8,
    barDurationSec * 8
  );
  const totalBars = Math.max(8, Math.ceil(timelineDuration / barDurationSec));
  const barLabelStep = totalBars <= 12 ? 2 : totalBars <= 28 ? 4 : totalBars <= 64 ? 8 : 16;
  const barTicks = useMemo(() => {
    const list: Array<{ bar: number; timeSec: number; pct: number }> = [];
    for (let b = 1; b <= totalBars + 1; b += barLabelStep) {
      const t = (b - 1) * barDurationSec;
      const pct = timelineDuration > 0 ? (t / timelineDuration) * 100 : 0;
      if (pct <= 99.5) list.push({ bar: b, timeSec: t, pct });
    }
    return list;
  }, [totalBars, barLabelStep, barDurationSec, timelineDuration]);
  const playheadPct = timelineDuration > 0 ? Math.max(0, Math.min(100, (playhead / timelineDuration) * 100)) : 0;

  const restoredWorkspaceRef = useRef(false);
  const [restoring, setRestoring] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    try {
      const keyMap=JSON.parse(localStorage.getItem("drix_studio_keys")??"null");
      if(isKeyMap(keyMap))setKeys(keyMap);
      const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
      if (raw) setCustomPresets(JSON.parse(raw) as SavedCustomPreset[]);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Auto-restore saved Audio Studio workspace (EQ, Dynamics, FX, Auto-Tune, Master & project tracks)
  const applyWorkspace = useCallback((saved: SavedWorkspace) => {
    if(saved.layout){
      setShowInspector(saved.layout.showInspector);
      setDrawerOpen(saved.layout.drawerOpen);
      setDockSize(saved.layout.dockSize);
      setTimelineZoom(saved.layout.timelineZoom);
      setGridSnap(saved.layout.gridSnap);
    }
    if(saved.bpm) setBpm(saved.bpm);
    setBypassAll(!!saved.bypassAll);
    setLoopEnabled(!!saved.loopEnabled);
    setLoopRange(saved.loopRange??null);
    setMissing([]);
    if (saved.exportSampleRate && [44100, 48000, 96000].includes(saved.exportSampleRate)) setExportSampleRate(saved.exportSampleRate);
    if (saved.exportBitDepth && [16, 24, 32].includes(saved.exportBitDepth)) setExportBitDepth(saved.exportBitDepth);
    if (saved.rackTab) setRackTab(saved.rackTab);
    if (saved.arrangementMarkers) setArrangementMarkers(saved.arrangementMarkers);
    if (saved.channelProcessing) setChannelProcessing(saved.channelProcessing);
    if (saved.channelFxRacks) setChannelFxRacks(saved.channelFxRacks);
    if (saved.channelSends) setChannelSends(saved.channelSends);
    if (saved.trackRouting) setTrackRouting(saved.trackRouting);
    if (saved.groupBusSettings) setGroupBusSettings(saved.groupBusSettings);
    if (saved.trackAutomation) setTrackAutomation(saved.trackAutomation);
    if (saved.sidechainSettings) setSidechainSettings(saved.sidechainSettings);
    if (saved.auxReturnSettings) setAuxReturnSettings({ ...DEFAULT_AUX_RETURNS, ...saved.auxReturnSettings });
    if (saved.eqBands?.length) setEqBands(normalizeEqBands(saved.eqBands));
    if (saved.activeEqPreset) setActiveEqPreset(saved.activeEqPreset);
    if (typeof saved.eqBypass === "boolean") setEqBypass(saved.eqBypass);
    if (saved.soloEqBandId) setSoloEqBandId(saved.soloEqBandId);
    if (saved.dynamics) setDynamics({ ...DEFAULT_DYNAMICS, ...saved.dynamics });
    if (saved.fxRack?.length) setFxRack(saved.fxRack);
    if (saved.mastering) setMastering({ ...DEFAULT_MASTERING, ...saved.mastering });
    if (typeof saved.pitchKey === "number") setPitchKey(saved.pitchKey);
    if (saved.pitchScale) setPitchScale(saved.pitchScale);
    if (typeof saved.pitchStrength === "number") setPitchStrength(saved.pitchStrength);
    if (typeof saved.pitchSpeed === "number") setPitchSpeed(saved.pitchSpeed);
    if (saved.pitchMode) setPitchMode(saved.pitchMode);
    if (typeof saved.formantShift === "number") setFormantShift(saved.formantShift);
    if (saved.dynamicEq) setDynamicEq(saved.dynamicEq);
    if (saved.fxModulation) setFxModulation(saved.fxModulation);
    if (saved.pluginChain?.every(slot => PLUGIN_BY_ID.has(slot.pluginId))) setPluginChain(saved.pluginChain);
    if (typeof saved.pluginBypass === "boolean") setPluginBypass(saved.pluginBypass);
    if (typeof saved.pluginsInMix === "boolean") setPluginsInMix(saved.pluginsInMix);

    if (saved.savedTracks?.length) {
      setRestoring(true);
      void (async () => {
        const restored: DawTrack[] = [];
        const unavailable:NonNullable<SavedWorkspace["savedTracks"]>=[];
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = audioCtxRef.current ?? new AC();
        audioCtxRef.current = ctx;
        for (const st of saved.savedTracks ?? []) {
          const match = st.assetId ? assets.find(a => a.id === st.assetId && a.url) : undefined;
          try {
            let audioData: ArrayBuffer | null = null;
            if (st.localAudioKey) {
              const localBlob = await loadLocalAudioBlob(st.localAudioKey);
              if (localBlob) audioData = await localBlob.arrayBuffer();
            }
            if (!audioData && match?.url) {
              const res = await fetch(match.url);
              if (res.ok) audioData = await res.arrayBuffer();
            }
            if (!audioData) {unavailable.push(st);continue;}
            const decoded = await decodeStudioAudio(ctx,audioData);
            restored.push({
              id: st.trackId ?? crypto.randomUUID(),
              assetId: st.assetId,
              localAudioKey: st.localAudioKey,
              name: st.name ?? match?.name ?? "Restored Audio",
              group: st.group,
              buffer: decoded,
              originalBuffer: decoded,
              volume: st.volume,
              pan: st.pan,
              mono: st.mono,
              muted: st.muted,
              solo: st.solo,
              frozen: st.frozen ?? false, color: st.color, speaker: st.speaker, inverted: st.inverted, thaw: st.thaw,
              laneKey: st.laneKey,
              trimStart: Math.min(st.trimStart, decoded.duration),
              trimEnd: Math.min(st.trimEnd || decoded.duration, decoded.duration),
              offset: st.offset,
              crossfadeSec: st.crossfadeSec,
              peaks: computePeaks(decoded),
              clipGainDb: st.clipGainDb ?? 0, fadeInSec: st.fadeInSec ?? 0, fadeOutSec: st.fadeOutSec ?? 0
            });
          } catch {
            unavailable.push(st);
          }
        }
        setMissing(unavailable);
        if(!restored.length) {setTracks([]);setActiveTrackId("");}
        if (restored.length !== saved.savedTracks?.length) {
          setStatus(`Recovered ${restored.length} of ${saved.savedTracks?.length} clips. Some source audio is unavailable.`);
        }
        if (restored.length > 0) {
          setTracks(restored);
          setActiveTrackId(restored[0].id);
          if (restored.length === saved.savedTracks?.length) setStatus(`Restored your previous Audio Studio session (${restored.length} track${restored.length > 1 ? "s" : ""} + DSP settings).`);
        }
      })().catch(() => setStatus("Session audio could not be restored.")).finally(() => setRestoring(false));
    } else if (saved.savedTracks) {
      setTracks([]);
      setActiveTrackId("");
      setStatus("Opened an empty session.");
    }
  }, [assets]);

  useEffect(() => {
    if (restoredWorkspaceRef.current) return;
    setInitialized(true);
    try {
      const raw = localStorage.getItem(workspaceKey);
      if (!raw) { restoredWorkspaceRef.current = true; return; }
      const saved = JSON.parse(raw) as SavedWorkspace;
      restoredWorkspaceRef.current = true;
      applyWorkspace(saved);
      // Restoring is not an edit, so it must not appear in Undo.
      setHistoryEpoch(n => n + 1);
    } catch {
      restoredWorkspaceRef.current = true;
      // ignore invalid saved state
    }
  }, [assets, applyWorkspace, workspaceKey]);

  const buildWorkspacePayload = useCallback(() => {
    return {
        layout:{showInspector,drawerOpen,dockSize,timelineZoom,gridSnap},
        exportSampleRate, exportBitDepth, bpm, bypassAll, loopEnabled, loopRange,
        rackTab,
        channelProcessing,
        channelFxRacks,
        channelSends,
        trackRouting,
        groupBusSettings,
        trackAutomation,
        sidechainSettings,
        auxReturnSettings,
        eqBands,
        activeEqPreset,
        eqBypass,
        soloEqBandId,
        dynamics,
        fxRack,
        mastering,
        pitchKey,
        pitchScale,
        pitchStrength,
        pitchSpeed,
        pitchMode,
        formantShift,
        dynamicEq,
        fxModulation,
        pluginChain,
        pluginBypass,
        pluginsInMix,
        arrangementMarkers,
        savedTracks: [...missing,...tracks
          .filter(t => t.assetId || t.localAudioKey)
          .map(t => ({
            trackId: t.id, laneKey: t.laneKey, frozen: t.frozen, color:t.color, speaker:t.speaker, inverted:t.inverted, thaw:t.thaw,
            assetId: t.assetId,
            localAudioKey: t.localAudioKey,
            name: t.name,
            group: t.group,
            volume: t.volume,
            pan: t.pan,
            mono: t.mono,
            muted: t.muted,
            solo: t.solo,
            trimStart: t.trimStart,
            trimEnd: t.trimEnd,
            offset: t.offset,
            crossfadeSec: t.crossfadeSec, clipGainDb: t.clipGainDb, fadeInSec: t.fadeInSec, fadeOutSec: t.fadeOutSec
          }))]
      };
  }, [
    exportSampleRate, exportBitDepth, bpm, bypassAll, loopEnabled, loopRange, missing,showInspector,drawerOpen,dockSize,timelineZoom,gridSnap,
    rackTab,
    channelProcessing,
    channelFxRacks,
    channelSends,
    trackRouting,
    groupBusSettings,
    trackAutomation,
    sidechainSettings,
    auxReturnSettings,
    eqBands,
    activeEqPreset,
    eqBypass,
    soloEqBandId,
    dynamics,
    fxRack,
    mastering,
    pitchKey,
    pitchScale,
    pitchStrength,
    pitchSpeed,
    pitchMode,
    formantShift,
    dynamicEq,
    fxModulation,
    pluginChain,
    pluginBypass,
    pluginsInMix,
    arrangementMarkers,
    tracks,
  ]);

  // Keep slider updates debounced, but flush the latest take on reload or navigation.
  const pendingSave = useRef<(() => void) | null>(null);
  useEffect(() => {
    const flush = () => pendingSave.current?.();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);
  useEffect(() => {
    if (!initialized || restoring || !restoredWorkspaceRef.current) {
      pendingSave.current = null;
      return;
    }
    const save = () => {
      try {
        const snapshot=buildWorkspacePayload();
        const previous=localStorage.getItem(workspaceKey);
        const next=JSON.stringify(snapshot);
        if(previous && previous!==next && !sessionStorage.getItem(workspaceKey+".backup-initialized")) {
          try {
            localStorage.setItem(workspaceKey+".backup",previous);
            sessionStorage.setItem(workspaceKey+".backup-initialized","1");
          } catch { /* prioritize current session */ }
        }
        localStorage.setItem(workspaceKey,next);
        for(const track of snapshot.savedTracks) {
          const key=track.localAudioKey;
          const id=key && journalCleanup.current.get(key);
          if(key && id) {
            journalCleanup.current.delete(key);
            void discardTake(id).catch(()=>setStatus("Saved take. Recovery copy retained."));
          }
        }
        pendingSave.current = null;
      } catch {
        setStatus("Local session storage is full or unavailable. Save to a project before leaving.");
      }
    };
    pendingSave.current = save;
    const timer = window.setTimeout(save, 400);
    return () => window.clearTimeout(timer);
  }, [buildWorkspacePayload, restoring, initialized,workspaceKey]);

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AC();
      const sinkContext = audioCtxRef.current as AudioContext & { setSinkId?: (deviceId: string) => Promise<void> };
      if (audioOutputDeviceIdRef.current !== "default" && sinkContext.setSinkId) {
        void sinkContext.setSinkId(audioOutputDeviceIdRef.current).catch(() => {
          setStatus("Could not select the requested audio output; using the browser's current output.");
        });
      }
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    try {
      mixBusRef.current?.disconnect();
      dspTailRef.current?.disconnect();
      meterTapRef.current?.disconnect();
    } catch {
      // ignore disconnect errors
    }
    pluginDisposeRef.current?.();
    pluginDisposeRef.current = null;
    mixBusRef.current = null;
    dspTailRef.current = null;
    meterTapRef.current = null;
    trackNodesRef.current.clear();
    for (const node of groupBusNodesRef.current.values()) { try { node.disconnect(); } catch { /* already disconnected */ } }
    groupBusNodesRef.current.clear();
    const auxNodes = auxReturnNodesRef.current;
    if (auxNodes) {
      try { auxNodes.delay.disconnect(); auxNodes.feedback.disconnect(); auxNodes.delayReturn.disconnect(); auxNodes.reverbReturn.disconnect(); } catch { /* already disconnected */ }
    }
    auxReturnNodesRef.current = null;
    meterHoldRef.current = {};
    setTrackLevels({});
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setPlaying(false);
  }, []);

  const appendBufferAsTrack = useCallback(
    (name: string, buffer: AudioBuffer, group: TrackGroup = "Vocals", assetId?: string, localAudioKey?: string, offsetSec = 0, laneKey?: string) => {
      const id = crypto.randomUUID();
      const newTrack: DawTrack = {
        id,
        assetId,
        localAudioKey,
        laneKey,
        name,
        group,
        buffer,
        originalBuffer: buffer,
        volume: 1,
        pan: 0,
        mono: buffer.numberOfChannels === 1,
        muted: false,
        solo: false,
        frozen: false,
        trimStart: 0,
        trimEnd: buffer.duration,
        offset: Math.max(0, offsetSec),
        crossfadeSec: 0,
        peaks: computePeaks(buffer), clipGainDb: 0, fadeInSec: 0, fadeOutSec: 0
      };
      setTracks(prev => [...prev, newTrack]);
      setActiveTrackId(id);
      setStatus(`Added track "${name}" (${buffer.sampleRate} Hz, ${buffer.numberOfChannels}ch, ${formatDuration(buffer.duration)})`);
      return id;
    },
    []
  );

  async function handleLoadProjectAsset() {
    const asset = assets.find(a => a.id === selectedAssetId);
    if (!asset?.url) return;
    setLoadingAsset(true);
    setStatus(`Decoding ${asset.name} into DAW multitrack engine…`);
    try {
      const res = await fetch(asset.url);
      if (!res.ok) throw new Error("Failed to fetch media asset.");
      const ab = await res.arrayBuffer();
      const ctx = getAudioContext();
      const decoded = await decodeStudioAudio(ctx,ab);
      appendBufferAsTrack(asset.name, decoded, asset.media_type === "audio" ? "Music" : "Dialogue", asset.id);
    } catch (err) {
      setStatus(`Decode error: ${err instanceof Error ? err.message : "Unsupported audio"}`);
    } finally {
      setLoadingAsset(false);
    }
  }

  async function appendPersistentLocalBuffer(name: string, buffer: AudioBuffer, group: TrackGroup, originalFile?: Blob, offsetSec = 0, laneKey?: string) {
    const key = crypto.randomUUID();
    try {
      await saveLocalAudioBlob(key, originalFile ?? audioBufferToPcmWav(buffer));
      appendBufferAsTrack(name, buffer, group, undefined, key, offsetSec, laneKey);
      setStatus(`Imported "${name}" and saved its PCM source in this workstation's local audio library.`);
      return key;
    } catch (err) {
      appendBufferAsTrack(name, buffer, group, undefined, undefined, offsetSec, laneKey);
      setStatus(`Imported "${name}", but browser storage could not preserve its source: ${err instanceof Error ? err.message : "Storage unavailable"}`);
    }
  }

  async function importFiles(files: File[]) {
    if (!files.length || loadingAsset || restoring) return;
    pushTrackHistory();
    for (const file of files) await handleImportLocalFile(file);
  }

  async function handleImportLocalFile(file: File) {
    setLoadingAsset(true);
    setStatus(`Importing ${file.name}…`);
    try {
      const ab = await file.arrayBuffer();
      const ctx = getAudioContext();
      const decoded = await decodeStudioAudio(ctx,ab);
      await appendPersistentLocalBuffer(file.name, decoded, "Vocals", file);
    } catch (err) {
      setStatus(`Import failed: ${err instanceof Error ? err.message : "Invalid audio file"}`);
    } finally {
      setLoadingAsset(false);
    }
  }

  async function handleAudioOutputChange(deviceId: string) {
    setSelectedAudioOutputId(deviceId);
    audioOutputDeviceIdRef.current = deviceId;
    const context = audioCtxRef.current as (AudioContext & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (!context) {
      setStatus(deviceId === "default" ? "Audio will use the system default output." : "Audio output selected for the next playback session.");
      return;
    }
    if (!context.setSinkId) {
      setStatus("This Chromium runtime does not support per-app audio output selection; choose the output in Windows sound settings.");
      return;
    }
    try {
      await context.setSinkId(deviceId);
      setStatus(deviceId === "default" ? "Audio output returned to the system default device." : "Audio output changed successfully.");
    } catch (err) {
      setStatus(`Could not change audio output: ${err instanceof Error ? err.message : "Device unavailable"}`);
    }
  }

  async function ensureAudioWorklet(ctx: BaseAudioContext): Promise<boolean> {
    if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") return false;
    const cached = workletLoads.current.get(ctx);
    if (cached) return cached;
    const load = ctx.audioWorklet.addModule("/audio/drix-live-dsp.js")
      .then(() => true)
      .catch(() => { workletLoads.current.delete(ctx); return false; });
    workletLoads.current.set(ctx, load);
    return load;
  }

  useEffect(() => () => {
    if (recTimerRef.current) clearInterval(recTimerRef.current);
    micRecorderRef.current?.port.close();
    micStreamRef.current?.getTracks().forEach(track => track.stop());
    void micContextRef.current?.close();
    micContextRef.current = null;
    void audioCtxRef.current?.close();
    audioCtxRef.current = null;
  }, []);

  async function handleToggleMicRecording() {
    if (recorderBusy.current) return;
    recorderBusy.current = true;
    try {
      await toggleRecorder();
    } finally {
      recorderBusy.current = false;
    }
  }

  useEffect(()=>{
    if(punchComplete && recordingMic && !recorderBusy.current) {
      setPunchComplete(false);
      void handleToggleMicRecording();
    }
  },[punchComplete,recordingMic]); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleRecorder() {
    if (recordingMic) {
      if (liveRecRafRef.current) cancelAnimationFrame(liveRecRafRef.current);
      liveRecRafRef.current = 0;
      if (liveRecAutoStartedPlayRef.current) {
        liveRecAutoStartedPlayRef.current = false;
        stopPlayback();
      }
      const node = micRecorderRef.current;
      const source = micSourceRef.current;
      const context = micContextRef.current;
      try { source?.disconnect(); node?.disconnect(); micSilentGainRef.current?.disconnect(); } catch { /* already disconnected */ }
      // Let the final render quantum's transferred PCM message reach the main thread.
      await new Promise(resolve => setTimeout(resolve, 0));
      node?.port.close();
      const checkpoint=journal.current;
      journal.current=null;
      const flushed=checkpoint?.flush();
      micStreamRef.current?.getTracks().forEach(track => track.stop());
      micRecorderRef.current = null;
      micSourceRef.current = null;
      micSilentGainRef.current = null;
      micStreamRef.current = null;
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      setRecordingMic(false);

      const punchInOffset = recordStartOffsetRef.current;
      const targetLaneKey = recordLaneKeyRef.current ?? undefined;
      liveRecPeaksRef.current = [];
      recordLaneKeyRef.current = null;

      const sampleRate = context?.sampleRate ?? 48000;
      const chunks = micChunksRef.current;
      micChunksRef.current = [];
      const total = chunks.reduce((sum, chunk) => sum + chunk.left.length, 0);
      if (total > 0) {
        const left = new Float32Array(total);
        const right = new Float32Array(total);
        let offset = 0;
        for (const chunk of chunks) {
          left.set(chunk.left, offset);
          right.set(chunk.right, offset);
          offset += chunk.left.length;
        }
        const wav = encodeWavWithFormat([left, right], sampleRate, 24);
        try {
          const decoded = await decodeStudioAudio(getAudioContext(),wav.slice(0));
          pushTrackHistory();
          await flushed;
          const key=await appendPersistentLocalBuffer(
            `Vocal Take ${tracks.length + 1}`,
            decoded,
            "Vocals",
            undefined,
            punchInOffset,
            targetLaneKey
          );
          if(key && checkpoint) journalCleanup.current.set(key,checkpoint.id);
          if(key) setStatus(`Recorded ${formatDuration(decoded.duration)} take at ${formatTimeMs(punchInOffset)} (${sampleRate} Hz / 24-bit PCM). ${missingFrames.current?missingFrames.current+" missing frames padded with silence.":""}`);
        } catch (err) {
          setStatus(`Could not decode the recorded PCM take: ${err instanceof Error ? err.message : "Decode error"}`);
        }
      }
      if (!total) setStatus("No microphone audio was captured. Check the input and try again.");
      if (context && context.state !== "closed") await context.close();
      micContextRef.current = null;
      return;
    }

    setPunchComplete(false);
    const punch=punchToRange && loopRange && loopRange.end>loopRange.start ? loopRange : null;
    if(punch && playing) {setStatus("Stop playback before punching into the selected range.");return;}
    const punchInSec = punch?.start ?? Math.max(0,playhead);
    if(punch) {setPlayhead(punch.start);setLoopEnabled(false);}
    missingFrames.current=0;
    recordStartOffsetRef.current = punchInSec;
    const armedId = Object.keys(armedTrackIds).find(id => armedTrackIds[id]);
    const armedTrack = armedId ? tracks.find(t => t.id === armedId) : undefined;
    recordLaneKeyRef.current = armedTrack ? (armedTrack.laneKey ?? armedTrack.id) : null;
    liveRecPeaksRef.current = [];

    try {
      // Open mic + dedicated 48 kHz recording context in parallel for immediate punch-in
      const context = new AudioContext({ sampleRate: 48000 });
      micContextRef.current = context;
      const [stream, loaded] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 }
        }),
        ensureAudioWorklet(context)
      ]);
      if (micContextRef.current !== context) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      micStreamRef.current = stream;
      if (!loaded) throw new Error("This browser does not support the DRIX PCM recording worklet.");
      await context.resume();

      if (micContextRef.current !== context) return;
      const source = context.createMediaStreamSource(stream);
      micSourceRef.current = source;
      const recorder = new AudioWorkletNode(context, "drix-pcm-recorder", {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2
      });
      const silent = context.createGain();
      silent.gain.value = 0;
      micRecorderRef.current = recorder;
      micSilentGainRef.current = silent;
      micChunksRef.current = [];

      journal.current=new TakeJournal(context.sampleRate,punchInSec,()=>setStatus("Recording continues, but local recovery storage is unavailable."));
      const recStartMs = performance.now();
      recordStartWallRef.current = recStartMs;

      // Accumulate live peak + RMS values on every PCM chunk (zero React re-renders!)
      let accPeak = 0;
      let accSq = 0;
      let accN = 0;
      const bucketSamples = Math.max(512, Math.floor((context.sampleRate || 48000) * 0.03)); // ~30ms columns
      const limit=punch?Math.max(1,Math.round((punch.end-punch.start)*context.sampleRate)):Infinity;
      let written=0,expected=0;
      let firstFrame=tracks.length && !playing?Infinity:0;
      recorder.port.onmessage = event => {
        const data=event.data as {left:Float32Array;right:Float32Array;frame:number};
        if(!data.left||!data.right||!Number.isFinite(firstFrame)||written>=limit)return;
        const frame=data.frame;
        const skip=Math.max(0,firstFrame-frame);
        if(skip>=data.left.length)return;
        const gap=expected?Math.min(limit-written,Math.max(0,frame-expected)):0;
        if(gap>context.sampleRate*5) {setPunchComplete(true);setStatus("Capture interrupted for more than five seconds.");return;}
        if(gap) {
          const silence=new Float32Array(gap);
          journal.current?.add(silence,silence);
          micChunksRef.current.push({left:silence,right:silence});
          missingFrames.current+=gap;
          written+=gap;
        }
        expected=frame+data.left.length;
        const L=data.left.subarray(skip,skip+limit-written);
        const R=data.right.subarray(skip,skip+limit-written);
        journal.current?.add(L,R);
        micChunksRef.current.push({left:L,right:R});
        written+=L.length;
        if(written>=limit)setPunchComplete(true);
        for (let i = 0; i < L.length; i++) {
          const s = Math.max(Math.abs(L[i]), Math.abs(R[i]));
          if (s > accPeak) accPeak = s;
          accSq += s * s;
          accN += 1;
          if (accN >= bucketSamples) {
            liveRecPeaksRef.current.push({
              peak: Math.min(1, accPeak),
              rms: Math.min(1, Math.sqrt(accSq / accN)),
              t: (performance.now() - recStartMs) / 1000
            });
            accPeak = 0;
            accSq = 0;
            accN = 0;
          }
        }
      };

      source.connect(recorder);
      recorder.connect(silent);
      silent.connect(context.destination);

      setRecSeconds(0);
      setRecordingMic(true);
      setStatus(`Recording live at ${formatTimeMs(punchInSec)} (uncompressed stereo PCM)…`);
      recTimerRef.current = setInterval(() => setRecSeconds(s => s + 1), 1000);

      // Immediately roll backing tracks from the current playhead if not already playing
      if (tracks.length > 0 && !playing && togglePlayRef.current) {
        liveRecAutoStartedPlayRef.current = true;
        await togglePlayRef.current();
        const backing=audioCtxRef.current;
        const lead=backing?Math.max(0,startWallRef.current-backing.currentTime):0;
        firstFrame=Math.round((context.currentTime+lead)*context.sampleRate);
        expected=firstFrame;
        recordStartWallRef.current=performance.now()+lead*1000;
      } else {
        liveRecAutoStartedPlayRef.current = false;
      }
    } catch (err) {
      if (liveRecRafRef.current) cancelAnimationFrame(liveRecRafRef.current);
      if(recTimerRef.current)clearInterval(recTimerRef.current);
      setRecordingMic(false);
      journal.current=null;
      try {
        micSourceRef.current?.disconnect();
        micRecorderRef.current?.disconnect();
        micRecorderRef.current?.port.close();
        micSilentGainRef.current?.disconnect();
      } catch { /* partially constructed graph */ }
      micStreamRef.current?.getTracks().forEach(track => track.stop());
      if (micContextRef.current && micContextRef.current.state !== "closed") await micContextRef.current.close();
      micStreamRef.current = null;
      micContextRef.current = null;
      micSourceRef.current = null;
      micRecorderRef.current = null;
      micSilentGainRef.current = null;
      micChunksRef.current = [];
      liveRecPeaksRef.current = [];
      setStatus(`Microphone recording failed: ${err instanceof Error ? err.message : "Permission denied"}`);
    }
  }

  /**
   * Builds the full professional signal path (Cleanup -> 7-band EQ -> Dynamics -> FX Chain -> Master Bus)
   * on either live AudioContext or OfflineAudioContext.
   */
  const buildProcessingGraph = useCallback(
    (
      ctx: BaseAudioContext,
      sourceBus: AudioNode,
      destination: AudioNode,
      startTime: number,
      captureRefs: boolean,
      transientWorkletReady = false
    ) => {
      const hasActiveEq = !eqBypass && eqBands.some(b => b.enabled && (!soloEqBandId || b.id === soloEqBandId) && (b.type === "highpass" || b.type === "lowpass" || Math.abs(b.gain) > 0.05));
      const hasActiveDyn =
        dynamicEq.enabled ||
        dynamics.compEnabled ||
        dynamics.gateEnabled ||
        (dynamics.deEsserEnabled && dynamics.deEsserAmount > 0) ||
        dynamics.humRemoval !== "off" ||
        dynamics.plosiveFilter ||
        dynamics.roomDenoise > 0 ||
        dynamics.voiceIsolate ||
        Math.abs(formantShift) > 0.2;
      const hasActiveFx = fxRack.some(s => s.enabled);
      const hasActiveMaster =
        mastering.masterComp || mastering.masterLimiter || Math.abs(mastering.masterGainDb) > 0.05;

      // Drop the previous live plugin graph (stops its LFOs) before building a new one.
      if (captureRefs) { pluginDisposeRef.current?.(); pluginDisposeRef.current = null; }
      const hasActivePlugins = pluginsInMix && !pluginBypass && pluginChain.length > 0;

      if (bypassAll || (!hasActiveEq && !hasActiveDyn && !hasActiveFx && !hasActiveMaster && !hasActivePlugins)) {
        sourceBus.connect(destination);
        if (captureRefs) {
          compNodeRef.current = null;
          dspTailRef.current = sourceBus;
        }
        return;
      }

      let node: AudioNode = sourceBus;

      // 1. Vocal Cleanup: Hum Notch (50/60 Hz) + Plosive HPF + De-Esser + Room/Voice Isolate
      if (dynamics.humRemoval !== "off") {
        const baseFreq = dynamics.humRemoval === "50hz" ? 50 : 60;
        for (const mult of [1, 2]) {
          const notch = ctx.createBiquadFilter();
          notch.type = "notch";
          notch.frequency.value = baseFreq * mult;
          notch.Q.value = 18;
          node.connect(notch);
          node = notch;
        }
      }
      if (dynamics.plosiveFilter) {
        const plosiveHpf = ctx.createBiquadFilter();
        plosiveHpf.type = "highpass";
        plosiveHpf.frequency.value = 72;
        plosiveHpf.Q.value = 0.85;
        node.connect(plosiveHpf);
        node = plosiveHpf;
      }
      if (dynamics.voiceIsolate) {
        const vhp = ctx.createBiquadFilter();
        vhp.type = "highpass";
        vhp.frequency.value = 120;
        const vlp = ctx.createBiquadFilter();
        vlp.type = "lowpass";
        vlp.frequency.value = 7500;
        const presence = ctx.createBiquadFilter();
        presence.type = "peaking";
        presence.frequency.value = 2600;
        presence.gain.value = 3.2;
        presence.Q.value = 0.9;
        node.connect(vhp);
        vhp.connect(vlp);
        vlp.connect(presence);
        node = presence;
      }
      if (dynamics.roomDenoise > 0) {
        const roomCut = ctx.createBiquadFilter();
        roomCut.type = "peaking";
        roomCut.frequency.value = 440;
        roomCut.Q.value = 1.1;
        roomCut.gain.value = -(dynamics.roomDenoise / 100) * 3.8;
        node.connect(roomCut);
        node = roomCut;
      }
      if (captureRefs && !workletReadyRef.current && dynamics.deEsserEnabled && dynamics.deEsserAmount > 0) {
        const deEss = ctx.createBiquadFilter();
        deEss.type = "peaking";
        deEss.frequency.value = dynamics.deEsserFreq;
        deEss.Q.value = 3.2;
        deEss.gain.value = -dynamics.deEsserAmount;
        node.connect(deEss);
        node = deEss;
      }
      if (Math.abs(formantShift) > 0.2) {
        // Formant tilt filter approximation
        const formant = ctx.createBiquadFilter();
        formant.type = "peaking";
        formant.frequency.value = formantShift > 0 ? 2200 : 650;
        formant.Q.value = 1.0;
        formant.gain.value = Math.min(8, Math.abs(formantShift) * 0.7);
        node.connect(formant);
        node = formant;
      }

      // 2. 7-Band Parametric Equalizer
      for (const band of eqBands) {
        if (!band.enabled || eqBypass || (soloEqBandId && band.id !== soloEqBandId)) continue;
        const stages = (band.type === "highpass" || band.type === "lowpass") ? Math.max(1, Math.min(3, Math.round((band.slope ?? 12) / 12))) : 1;
        for (let stage = 0; stage < stages; stage++) {
          const bq = ctx.createBiquadFilter();
          bq.type = band.type;
          bq.frequency.value = band.freq;
          bq.gain.value = band.gain;
          bq.Q.value = (band.type === "highpass" || band.type === "lowpass") && stages > 1 ? 0.707 : band.q;
          node.connect(bq);
          node = bq;
        }
      }

      // 3. Single-band or 3-band Multiband Compression + Makeup Gain
      if (dynamics.compEnabled) {
        if (dynamics.multiband) {
          const sum = ctx.createGain();
          const createLinkwitzRiley4 = (type: "lowpass" | "highpass", frequency: number) => {
            const first = ctx.createBiquadFilter();
            const second = ctx.createBiquadFilter();
            for (const filter of [first, second]) {
              filter.type = type;
              filter.frequency.value = frequency;
              filter.Q.value = Math.SQRT1_2;
            }
            first.connect(second);
            return { input: first, output: second };
          };

          // Complementary LR4 crossovers keep the three bands phase-aligned at 250 Hz and 3.6 kHz.
          const lowBand = createLinkwitzRiley4("lowpass", 250);
          const midHighPass = createLinkwitzRiley4("highpass", 250);
          const midLowPass = createLinkwitzRiley4("lowpass", 3600);
          const highBand = createLinkwitzRiley4("highpass", 3600);
          midHighPass.output.connect(midLowPass.input);

          const cLow = ctx.createDynamicsCompressor();
          const cMid = ctx.createDynamicsCompressor();
          const cHigh = ctx.createDynamicsCompressor();
          for (const c of [cLow, cMid, cHigh]) {
            c.threshold.value = dynamics.threshold;
            c.ratio.value = dynamics.ratio;
            c.attack.value = dynamics.attack;
            c.release.value = dynamics.release;
            c.knee.value = dynamics.knee;
          }
          if (captureRefs) compNodeRef.current = cMid;

          node.connect(lowBand.input);
          lowBand.output.connect(cLow);
          cLow.connect(sum);

          node.connect(midHighPass.input);
          midLowPass.output.connect(cMid);
          cMid.connect(sum);

          node.connect(highBand.input);
          highBand.output.connect(cHigh);
          cHigh.connect(sum);
          node = sum;
        } else {
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = dynamics.threshold;
          comp.ratio.value = dynamics.ratio;
          comp.attack.value = dynamics.attack;
          comp.release.value = dynamics.release;
          comp.knee.value = dynamics.knee;
          if (captureRefs) compNodeRef.current = comp;
          node.connect(comp);
          node = comp;
        }

        if (Math.abs(dynamics.makeupDb) > 0.05) {
          const makeup = ctx.createGain();
          makeup.gain.value = Math.pow(10, dynamics.makeupDb / 20);
          node.connect(makeup);
          node = makeup;
        }
      } else if (captureRefs) {
        compNodeRef.current = null;
      }

      // 4. Chainable / Reorderable Pro FX Rack (incl. Stereo Imager & 3D Sound Direction)
      node = buildFxChain(ctx, node, fxRack, startTime, fxModulation.enabled ? [fxModulation] : [], transientWorkletReady);

      if (hasActivePlugins) {
        const pluginOut = ctx.createGain();
        const plugins = connectPluginChain(ctx, node, pluginOut, pluginChain, false);
        if (captureRefs) pluginDisposeRef.current = plugins.dispose;
        node = pluginOut;
      }

      // 5. Master Bus (Glue Compressor + Lookahead Peak Limiter + Master Gain)
      if (captureRefs && mastering.masterComp) {
        const mComp = ctx.createDynamicsCompressor();
        mComp.threshold.value = -10;
        mComp.ratio.value = 2.0;
        mComp.attack.value = 0.015;
        mComp.release.value = 0.2;
        mComp.knee.value = 6;
        node.connect(mComp);
        node = mComp;
      }
      if (Math.abs(mastering.masterGainDb) > 0.05) {
        const mg = ctx.createGain();
        mg.gain.value = Math.pow(10, mastering.masterGainDb / 20);
        node.connect(mg);
        node = mg;
      }
      // Sample-domain dynamic EQ and transient shaping run in an AudioWorklet on the live
      // master path. Offline rendering uses the same envelope model in audio-engine-pro.ts.
      const transientSlot = fxRack.find(slot => slot.type === "transient" && slot.enabled);
      if (captureRefs && workletReadyRef.current && (dynamicEq.enabled || dynamics.gateEnabled || (dynamics.deEsserEnabled && dynamics.deEsserAmount > 0) || transientSlot)) {
        const dynamicBands = eqBands
          .filter(band => dynamicEq.enabled && !eqBypass && band.enabled && band.type === "peaking" && (!soloEqBandId || band.id === soloEqBandId))
          .map(band => ({ frequency: band.freq, q: band.q }));
        const liveDsp = new AudioWorkletNode(ctx as AudioContext, "drix-live-dsp", {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [2],
          processorOptions: {
            dynamicEq: {
              enabled: dynamicEq.enabled && dynamicBands.length > 0,
              bands: dynamicBands,
              thresholdDb: dynamicEq.thresholdDb,
              rangeDb: dynamicEq.rangeDb,
              attackMs: dynamicEq.attackMs,
              releaseMs: dynamicEq.releaseMs
            },
            transient: transientSlot ? {
              enabled: true,
              attackDb: (transientSlot.param1 * 24) - 12,
              sustainDb: (transientSlot.param2 * 24) - 12,
              attackMs: 2,
              releaseMs: 120,
              mix: transientSlot.mix,
              parallelMix: transientSlot.routingMode === "parallel"
                ? Math.max(0, Math.min(1, transientSlot.parallelMix ?? 0.5))
                : 1
            } : null,
            gate: {
              enabled: dynamics.gateEnabled,
              thresholdDb: dynamics.gateThreshold,
              rangeDb: -48
            },
            deEsser: {
              enabled: dynamics.deEsserEnabled,
              frequency: dynamics.deEsserFreq,
              thresholdDb: -28,
              reductionDb: dynamics.deEsserAmount
            }
          }
        });
        node.connect(liveDsp);
        node = liveDsp;
      }

      if (mastering.masterLimiter) {
        if (captureRefs && workletReadyRef.current) {
          const limiter = new AudioWorkletNode(ctx as AudioContext, "drix-lookahead-limiter", {
            numberOfInputs: 1,
            numberOfOutputs: 1,
            outputChannelCount: [2],
            processorOptions: { ceilingDb: mastering.limiterCeilingDb, lookAheadMs: 5, releaseMs: 80 }
          });
          node.connect(limiter);
          node = limiter;
        } else if (captureRefs) {
          // Safe playback fallback only when AudioWorklet is unavailable. Offline
          // mastering applies its true-peak-aware PCM limiter after all DSP stages.
          const limiter = ctx.createDynamicsCompressor();
          limiter.threshold.value = mastering.limiterCeilingDb;
          limiter.ratio.value = 20;
          limiter.attack.value = 0.001;
          limiter.release.value = 0.06;
          limiter.knee.value = 0;
          node.connect(limiter);
          node = limiter;
        }
      }

      node.connect(destination);
      if (captureRefs) dspTailRef.current = node;
    },
    [bypassAll, dynamicEq, dynamics, eqBands, eqBypass, soloEqBandId, formantShift, fxRack, fxModulation, mastering, pluginChain, pluginBypass, pluginsInMix]
  );

  // Real-time Metering, RTA Spectrum, & Stereo Goniometer Loop (throttled React state to prevent audio cutting)
  const startTelemetryLoop = useCallback(
    (ctx: AudioContext, duration: number) => {
      const freqBins = new Uint8Array(1024);
      const inputFreqBins = new Uint8Array(1024);
      const responseHz = new Float32Array(320);
      const responseDb = new Float32Array(320);
      const responseMagnitude = new Float32Array(320);
      const responsePhase = new Float32Array(320);
      const rtaSmooth = new Float32Array(96);
      const rtaPeak = new Float32Array(96);
      for (let i = 0; i < responseHz.length; i++) responseHz[i] = 20 * Math.pow(1000, i / (responseHz.length - 1));
      const responseFilters = eqBands.filter(band => band.enabled && !eqBypass && (!soloEqBandId || band.id === soloEqBandId)).flatMap(band => {
        const stages = (band.type === "highpass" || band.type === "lowpass") ? Math.max(1, Math.min(3, Math.round((band.slope ?? 12) / 12))) : 1;
        return Array.from({ length: stages }, () => {
          const filter = ctx.createBiquadFilter();
          filter.type = band.type;
          filter.frequency.value = band.freq;
          filter.gain.value = band.gain;
          filter.Q.value = (band.type === "highpass" || band.type === "lowpass") && stages > 1 ? 0.707 : band.q;
          return filter;
        });
      });
      const timeL = new Float32Array(2048);
      const timeR = new Float32Array(2048);
      const sidechainLeft = new Float32Array(256);
      const sidechainRight = new Float32Array(256);
      let meterScratchL = new Float32Array(2048);
      let meterScratchR = new Float32Array(2048);
      const rtaInMag = new Float32Array(96);
      let lastUiUpdate = 0;

      const tick = (nowMs: number) => {
        const rawElapsed = startOffsetRef.current + Math.max(0, ctx.currentTime - startWallRef.current);
        const { enabled, range } = loopRef.current;
        const end = enabled && range && range.start < duration ? Math.min(range.end, duration) : duration;
        if (rawElapsed >= end) {
          // Restart the arrangement as one unit so shorter clips retain their offsets.
          pendingSeekResumeRef.current = enabled;
          setPlayhead(enabled && range && range.start < end ? range.start : 0);
          stopPlayback();
          return;
        }
        const elapsed = rawElapsed;

        // External sidechain ducking: a trigger track's stereo RMS drives a smoothed
        // gain reduction stage on the destination track, without feeding detector audio.
        const liveSidechains = sidechainSettingsRef.current;
        for (const [targetId, targetNodes] of trackNodesRef.current) {
          const settings = liveSidechains[targetId];
          if (!settings?.sourceTrackId || settings.sourceTrackId === targetId) {
            targetNodes.sidechainGain.gain.setTargetAtTime(1, ctx.currentTime, 0.04);
            continue;
          }
          const sourceNodes = trackNodesRef.current.get(settings.sourceTrackId);
          if (!sourceNodes) {
            targetNodes.sidechainGain.gain.setTargetAtTime(1, ctx.currentTime, 0.04);
            continue;
          }
          sourceNodes.analyserL.getFloatTimeDomainData(sidechainLeft);
          sourceNodes.analyserR.getFloatTimeDomainData(sidechainRight);
          let energy = 0;
          for (let i = 0; i < sidechainLeft.length; i++) {
            energy += sidechainLeft[i] * sidechainLeft[i] + sidechainRight[i] * sidechainRight[i];
          }
          const rms = Math.sqrt(energy / Math.max(1, sidechainLeft.length * 2));
          const levelDb = rms > 1e-6 ? 20 * Math.log10(rms) : -120;
          const activity = Math.max(0, Math.min(1, (levelDb - settings.thresholdDb) / 18));
          const gain = 1 - activity * Math.max(0, Math.min(0.9, settings.amount));
          const timeConstant = (activity > 0.01 ? settings.attackMs : settings.releaseMs) / 1000;
          targetNodes.sidechainGain.gain.setTargetAtTime(gain, ctx.currentTime, Math.max(0.001, timeConstant));
        }

        const anL = analyserLRef.current;
        const anR = analyserRRef.current;
        if (anL && anR) {
          anL.getByteFrequencyData(freqBins);
          const inputTap = trackNodesRef.current.values().next().value?.analyserL;
          if (inputTap) inputTap.getByteFrequencyData(inputFreqBins);
          anL.getFloatTimeDomainData(timeL);
          anR.getFloatTimeDomainData(timeR);

          // Update React HUD state at ~8 fps (every 120ms) so main thread never starves Web Audio
          if (nowMs - lastUiUpdate >= 120) {
            lastUiUpdate = nowMs;
            setPlayhead(elapsed);
            if (activeWorkspaceRef.current === "processing" || activeWorkspaceRef.current === "mastering") {
              const peakCandidates: Array<{ frequency: number; level: number }> = [];
              for (let bin = 2; bin < freqBins.length - 2; bin++) {
                const level = freqBins[bin];
                if (level > 158 && level >= freqBins[bin - 1] && level > freqBins[bin + 1]) {
                  peakCandidates.push({ frequency: Math.round(bin * ctx.sampleRate / anL.fftSize), level });
                }
              }
              setSpectrumPeaks(peakCandidates.sort((a, b) => b.level - a.level).slice(0, 3).map(item => item.frequency));
            }
            const m = measureAudioMetrics(timeL, timeR, ctx.sampleRate);
            let stereoEnergy = 0;
            let monoEnergy = 0;
            for (let sample = 0; sample < timeL.length; sample++) {
              const leftSample = timeL[sample];
              const rightSample = timeR[sample];
              stereoEnergy += (leftSample * leftSample + rightSample * rightSample) * 0.5;
              const monoSample = (leftSample + rightSample) * 0.5;
              monoEnergy += monoSample * monoSample;
            }
            const stereoRms = Math.sqrt(stereoEnergy / Math.max(1, timeL.length));
            const monoRms = Math.sqrt(monoEnergy / Math.max(1, timeL.length));
            const monoCompatibilityDb = stereoRms > 1e-8 ? 20 * Math.log10(Math.max(1e-8, monoRms) / stereoRms) : 0;
            if (sessionSpectrumCanvasRef.current || activeWorkspaceRef.current === "analysis" || activeWorkspaceRef.current === "processing") {
              const fieldSamples: Array<{ left: number; right: number }> = [];
              for (let sample = 0; sample < timeL.length; sample += 4) fieldSamples.push({ left: timeL[sample], right: timeR[sample] });
              setStereoFieldSamples(fieldSamples);
            }
            const f0 = detectPitchAutocorrelation(timeL, ctx.sampleRate);
            const gr = compNodeRef.current ? Math.abs(compNodeRef.current.reduction) : 0;
            const channelLevels: Record<string, { left: number; right: number; leftRms: number; rightRms: number; leftHold: number; rightHold: number }> = {};
            for (const [trackId, nodes] of trackNodesRef.current) {
              const fftSize = nodes.analyserL.fftSize;
              if (meterScratchL.length !== fftSize) meterScratchL = new Float32Array(fftSize);
              if (meterScratchR.length !== fftSize) meterScratchR = new Float32Array(fftSize);
              nodes.analyserL.getFloatTimeDomainData(meterScratchL);
              nodes.analyserR.getFloatTimeDomainData(meterScratchR);
              const reading = measureStereoMeter(meterScratchL, meterScratchR);
              const previousHold = meterHoldRef.current[trackId] ?? { left: 0, right: 0 };
              const leftHold = Math.max(reading.leftPeak, previousHold.left * 0.94);
              const rightHold = Math.max(reading.rightPeak, previousHold.right * 0.94);
              meterHoldRef.current[trackId] = { left: leftHold, right: rightHold };
              channelLevels[trackId] = {
                left: reading.leftPeak,
                right: reading.rightPeak,
                leftRms: reading.leftRms,
                rightRms: reading.rightRms,
                leftHold,
                rightHold
              };
            }
            setTrackLevels(channelLevels);

            setLiveMetrics({
              lufs: m.lufs,
              peakDb: m.peakDb,
              truePeakDb: m.truePeakDb,
              phase: m.phaseCorrelation,
              monoCompatibilityDb,
              grDb: gr,
              clipping: m.clipping,
              note: f0 ? midiToNoteName(hzToMidi(f0)) : "--",
              hz: f0 ? Math.round(f0) : 0
            });
          }

          // Compute 96 log-frequency bands once per frame so both RTA and Session Spectrum stay live.
          const rta = rtaCanvasRef.current;
          const sessionSpec = sessionSpectrumCanvasRef.current;
          if (rta || sessionSpec) {
            const maxHz = Math.min(20000, ctx.sampleRate * 0.5);
            for (let i = 0; i < 96; i++) {
              const loHz = 20 * Math.pow(maxHz / 20, i / 96);
              const hiHz = 20 * Math.pow(maxHz / 20, (i + 1) / 96);
              const loBin = Math.max(1, Math.floor(loHz * anL.fftSize / ctx.sampleRate));
              const hiBin = Math.max(loBin, Math.min(freqBins.length - 1, Math.ceil(hiHz * anL.fftSize / ctx.sampleRate)));
              let outMag = 0;
              let inMag = 0;
              for (let bin = loBin; bin <= hiBin; bin++) { outMag = Math.max(outMag, freqBins[bin] / 255); inMag = Math.max(inMag, inputFreqBins[bin] / 255); }
              rtaSmooth[i] += (outMag - rtaSmooth[i]) * (outMag > rtaSmooth[i] ? 0.72 : 0.16);
              rtaPeak[i] = Math.max(rtaSmooth[i], rtaPeak[i] * 0.996);
              rtaInMag[i] = inMag;
            }
          }

          // Draw RTA + EQ Curve
          if (rta && (activeWorkspaceRef.current === "processing" || activeWorkspaceRef.current === "mastering")) {
            const g = rta.getContext("2d");
            if (g) {
              const w = rta.width;
              const h = rta.height;
              g.fillStyle = "#080808";
              g.fillRect(0, 0, w, h);

              // Calibrated log-frequency grid with amplitude reference lines.
              g.strokeStyle = "#29313a";
              g.lineWidth = 1;
              for (let x = 1; x < 8; x++) { g.beginPath(); g.moveTo((w / 8) * x, 0); g.lineTo((w / 8) * x, h); g.stroke(); }
              for (let y = 1; y < 6; y++) { g.beginPath(); g.moveTo(0, (h / 6) * y); g.lineTo(w, (h / 6) * y); g.stroke(); }

              // 96 logarithmic analysis bands with fast attack, smoothed release and a decaying peak trace.
              const barW = w / 96;
              for (let i = 0; i < 96; i++) {
                const outHeight = rtaSmooth[i] * (h - 10);
                const inHeight = rtaInMag[i] * (h - 10);
                const x = i * barW;
                const gradient = g.createLinearGradient(0, h - outHeight, 0, h);
                gradient.addColorStop(0, rtaSmooth[i] > 0.86 ? "rgba(238,88,82,0.86)" : "rgba(205,177,120,0.74)");
                gradient.addColorStop(1, "rgba(205,177,120,0.08)");
                g.fillStyle = gradient;
                g.fillRect(x, h - outHeight, Math.max(1, barW - 1), outHeight);
                g.strokeStyle = "rgba(94,174,216,0.72)";
                g.lineWidth = 1;
                g.beginPath(); g.moveTo(x + barW * 0.5, h - inHeight); g.lineTo(x + barW * 0.5, h); g.stroke();
                g.fillStyle = "#f0d39b";
                g.fillRect(x, h - rtaPeak[i] * (h - 10), Math.max(1, barW - 1), 1.5);
              }

              // Refresh the disconnected response filters directly (no AudioParam automation queue buildup).
              let responseFilterIndex = 0;
              for (const band of eqBands) {
                if (!band.enabled || eqBypass || (soloEqBandId && band.id !== soloEqBandId)) continue;
                const stages = (band.type === "highpass" || band.type === "lowpass")
                  ? Math.max(1, Math.min(3, Math.round((band.slope ?? 12) / 12)))
                  : 1;
                for (let stage = 0; stage < stages; stage++) {
                  const filter = responseFilters[responseFilterIndex++];
                  if (!filter) continue;
                  filter.type = band.type;
                  filter.frequency.value = band.freq;
                  filter.gain.value = band.gain;
                  filter.Q.value = (band.type === "highpass" || band.type === "lowpass") && stages > 1 ? 0.707 : band.q;
                }
              }

              // Exact Web Audio filter response, summed in dB across the active EQ stages.
              responseDb.fill(0);
              for (const filter of responseFilters) {
                filter.getFrequencyResponse(responseHz, responseMagnitude, responsePhase);
                for (let i = 0; i < responseDb.length; i++) responseDb[i] += 20 * Math.log10(Math.max(0.00001, responseMagnitude[i]));
              }
              g.strokeStyle = "#f2f2f2";
              g.lineWidth = 1.75;
              g.beginPath();
              for (let px = 0; px < w; px += 3) {
                const index = Math.min(responseDb.length - 1, Math.round((px / w) * (responseDb.length - 1)));
                const db = responseDb[index];
                const y = h / 2 - (db / 18) * (h / 2 - 12);
                if (px === 0) g.moveTo(px, y);
                else g.lineTo(px, y);
              }
              g.stroke();
            }
          }

          // Mirror live FFT energy into the always-visible Right Inspector Spectrum canvas
          if (sessionSpec) {
            const sg = sessionSpec.getContext("2d");
            if (sg) {
              const sw = sessionSpec.width;
              const sh = sessionSpec.height;
              sg.fillStyle = "#08080a";
              sg.fillRect(0, 0, sw, sh);
              sg.strokeStyle = "rgba(255,255,255,0.06)";
              sg.lineWidth = 1;
              for (let gy = 1; gy < 4; gy++) {
                const yy = (sh / 4) * gy;
                sg.beginPath();
                sg.moveTo(0, yy);
                sg.lineTo(sw, yy);
                sg.stroke();
              }
              const bars = 64;
              const gap = 3;
              const bw = (sw - gap * (bars - 1)) / bars;
              const grad = sg.createLinearGradient(0, sh, 0, 0);
              grad.addColorStop(0, "#6d0f1f");
              grad.addColorStop(0.6, "#ff4d63");
              grad.addColorStop(1, "#ffd84d");
              for (let i = 0; i < bars; i++) {
                const srcIdx = Math.min(95, Math.round((i / (bars - 1)) * 95));
                const level = Math.max(0.015, Math.min(1, rtaSmooth[srcIdx] ?? 0));
                const peak = Math.max(level, Math.min(1, rtaPeak[srcIdx] ?? 0));
                const bh = level * (sh - 8);
                const bx = i * (bw + gap);
                sg.fillStyle = grad;
                sg.fillRect(bx, sh - bh, Math.max(2, bw), bh);
                sg.fillStyle = "rgba(255,255,255,0.72)";
                sg.fillRect(bx, Math.max(1, sh - peak * (sh - 8) - 4), Math.max(2, bw), 2);
              }
            }
          }

          // Draw Stereo Goniometer / Vectorscope
          const gonio = goniometerCanvasRef.current;
          if (gonio) {
            const g = gonio.getContext("2d");
            if (g) {
              const w = gonio.width;
              const h = gonio.height;
              g.fillStyle = "#080808";
              g.fillRect(0, 0, w, h);
              g.strokeStyle = "#1f1f1f";
              g.beginPath();
              g.moveTo(w / 2, 0);
              g.lineTo(w / 2, h);
              g.moveTo(0, h / 2);
              g.lineTo(w, h / 2);
              g.stroke();

              g.strokeStyle = "rgba(242,242,242,0.65)";
              g.lineWidth = 1;
              g.beginPath();
              for (let i = 0; i < timeL.length; i += 8) {
                const mid = (timeL[i] + timeR[i]) * 0.5;
                const side = (timeL[i] - timeR[i]) * 0.5;
                const x = w / 2 + side * (w * 0.45);
                const y = h / 2 - mid * (h * 0.45);
                if (i === 0) g.moveTo(x, y);
                else g.lineTo(x, y);
              }
              g.stroke();
            }
          }
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [eqBands, eqBypass, soloEqBandId, stopPlayback]
  );

  const handleTogglePlay = useCallback(async () => {
    if (playing) {
      stopPlayback();
      return;
    }
    if (tracks.length === 0) return;

    const ctx = getAudioContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    workletReadyRef.current = await ensureAudioWorklet(ctx);
    if (!workletReadyRef.current && (dynamicEq.enabled || dynamics.gateEnabled || dynamics.deEsserEnabled || mastering.masterLimiter || fxRack.some(slot => slot.type === "transient" && slot.enabled))) {
      setStatus("Advanced live DSP worklets are unavailable in this runtime; dynamic EQ, de-essing, gate and transient processing remain available in offline WAV rendering, with compressor fallback for the limiter.");
    }
    const delayFrames=await compressorDelayFrames(ctx.sampleRate);
    const anySolo = tracks.some(t => t.solo);
    const mixBus = ctx.createGain();

    const splitter = ctx.createChannelSplitter(2);
    const anL = ctx.createAnalyser();
    const anR = ctx.createAnalyser();
    anL.fftSize = 2048;
    anR.fftSize = 2048;
    analyserLRef.current = anL;
    analyserRRef.current = anR;

    const meterTap = ctx.createGain();
    meterTap.connect(splitter);
    splitter.connect(anL, 0);
    splitter.connect(anR, 1);
    meterTap.connect(ctx.destination);

    mixBusRef.current = mixBus;
    meterTapRef.current = meterTap;
    trackNodesRef.current.clear();

    buildProcessingGraph(ctx, mixBus, meterTap, ctx.currentTime, true);

    const groupBuses = new Map<string, GainNode>();
    for (const group of AUDIO_GROUPS) {
      const bus = ctx.createGain();
      bus.gain.value = busPath(groupBusSettings,group).gain;
      bus.connect(mixBus);
      groupBuses.set(group, bus);
    }
    groupBusNodesRef.current = groupBuses;
    const delayNode = ctx.createDelay(2);
    delayNode.delayTime.value = auxReturnSettings.delayTimeSec;
    const delayTone = ctx.createBiquadFilter(); delayTone.type = "lowpass"; delayTone.frequency.value = 5200;
    const delayFeedback = ctx.createGain(); delayFeedback.gain.value = auxReturnSettings.delayFeedback;
    const delayReturn = ctx.createGain(); delayReturn.gain.value = auxReturnSettings.delayLevel;
    delayNode.connect(delayTone); delayTone.connect(delayReturn); delayReturn.connect(mixBus);
    delayTone.connect(delayFeedback); delayFeedback.connect(delayNode);
    const reverbInput = ctx.createGain();
    const reverb = ctx.createConvolver(); reverb.buffer = buildImpulseResponse(ctx, 2.2, 2.8, 0.55);
    const reverbReturn = ctx.createGain(); reverbReturn.gain.value = auxReturnSettings.reverbLevel;
    reverbInput.connect(reverb); reverb.connect(reverbReturn); reverbReturn.connect(mixBus);
    auxReturnNodesRef.current = { delay: delayNode, feedback: delayFeedback, delayReturn, reverbReturn };

    const sources: AudioBufferSourceNode[] = [];
    const starts: Array<(epoch:number)=>void> = [];
    const range = loopEnabled && loopRange && loopRange.start < totalDuration ? loopRange : null;
    const offset = range && (playhead < range.start || playhead >= Math.min(range.end, totalDuration))
      ? range.start : playhead >= totalDuration ? 0 : playhead;

    for (const track of tracks) {
      const clipLen = Math.max(1/track.buffer.sampleRate, track.trimEnd - track.trimStart);
      const trackEnd = track.offset + clipLen;
      if (offset >= trackEnd) continue;

      const src = ctx.createBufferSource();
      src.buffer = track.buffer;
      const delay = Math.max(0, track.offset - offset);
      const startInClip = track.trimStart + Math.max(0, offset - track.offset);
      const playLen = Math.max(1/track.buffer.sampleRate, track.trimEnd - startInClip);

      const isAudible = !track.muted && (!anySolo || track.solo);
      const gain = ctx.createGain();
      gain.gain.value = isAudible ? (track.inverted ? -1 : 1) : 0;

      const panner = ctx.createStereoPanner();
      panner.channelCountMode = "explicit";
      panner.channelCount = track.mono ? 1 : 2;
      panner.pan.value = track.pan;
      const splitter = ctx.createChannelSplitter(2);
      const analyserL = ctx.createAnalyser();
      const analyserR = ctx.createAnalyser();
      const meterSilence = ctx.createGain();
      analyserL.fftSize = 2048;
      analyserR.fftSize = 2048;
      meterSilence.gain.value = 0;

      const low = ctx.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 120;
      const mid = ctx.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 1000; mid.Q.value = 0.9;
      const high = ctx.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 8000;
      const compressor = ctx.createDynamicsCompressor(); compressor.knee.value = 6;
      const inserts = { low, mid, high, compressor };
      configureChannelInsertNodes(inserts, channelProcessing[track.id], ctx.currentTime,true);
      if (!track.frozen) src.connect(low);
      low.connect(mid); mid.connect(high); high.connect(compressor);
      const channelFxOutput = track.frozen ? src : buildFxChain(ctx, compressor, channelFxRacks[track.id] ?? DEFAULT_FX_RACK, ctx.currentTime, [], workletReadyRef.current);
      channelFxOutput.connect(gain);
      const clipEnvelope = ctx.createGain();
      clipEnvelope.gain.value = Math.pow(10, track.clipGainDb / 20);
      gain.connect(clipEnvelope);
      const automationGain = ctx.createGain();
      automationGain.gain.value = track.volume;
      clipEnvelope.connect(automationGain);
      const sidechainGain = ctx.createGain();
      sidechainGain.gain.value = 1;
      automationGain.connect(sidechainGain);
      sidechainGain.connect(panner);
      const send = { ...DEFAULT_SEND, ...channelSends[track.id] };
      const delaySendPre = ctx.createGain(); delaySendPre.gain.value = send.preFader ? send.delay : 0;
      const delaySendPost = ctx.createGain(); delaySendPost.gain.value = send.preFader ? 0 : send.delay;
      const reverbSendPre = ctx.createGain(); reverbSendPre.gain.value = send.preFader ? send.reverb : 0;
      const reverbSendPost = ctx.createGain(); reverbSendPost.gain.value = send.preFader ? 0 : send.reverb;
      clipEnvelope.connect(delaySendPre); sidechainGain.connect(delaySendPost);
      clipEnvelope.connect(reverbSendPre); sidechainGain.connect(reverbSendPost);
      delaySendPre.connect(delayNode); delaySendPost.connect(delayNode);
      reverbSendPre.connect(reverbInput); reverbSendPost.connect(reverbInput);
      const routeGains = new Map<string, GainNode>();
      const route = trackRouting[track.id] ?? (track.group === "Master" ? "master" : track.group);
      const destinations = new Map<string, AudioNode>([["master", mixBus]]);
      for (const group of AUDIO_GROUPS) destinations.set(group, groupBuses.get(group)!);
      for (const [key, destination] of destinations) {
        const routeGain = ctx.createGain(); routeGain.gain.value = key === route && !track.muted && (!anySolo || track.solo) ? 1 : 0;
        routeGain.connect(destination); panner.connect(routeGain); routeGains.set(key, routeGain);
      }
      panner.connect(splitter);
      splitter.connect(analyserL, 0);
      splitter.connect(analyserR, 1);
      analyserL.connect(meterSilence);
      analyserR.connect(meterSilence);
      meterSilence.connect(mixBus);
      const automation = trackAutomation[track.id];
      trackNodesRef.current.set(track.id, { gain, clipEnvelope, automationGain, sidechainGain, panner, analyserL, analyserR, inserts, delaySendPre, delaySendPost, reverbSendPre, reverbSendPost, routeGains });
      starts.push(epoch => {
        const at = epoch + delay;
        scheduleTrackAutomation(automationGain.gain, automation?.volume ?? [], offset + delay, at, track.volume, 0, 2);
        scheduleTrackAutomation(panner.pan, automation?.pan ?? [], offset + delay, at, track.pan, -1, 1);
        scheduleEnvelope(clipEnvelope.gain, track, at, Math.max(0, offset-track.offset));
        src.start(at-(track.frozen?0:delayFrames/ctx.sampleRate), startInClip, playLen);
      });
      sources.push(src);
    }

    activeSourcesRef.current = sources;
    const epoch = (Math.ceil(ctx.currentTime * ctx.sampleRate) + 2048 + delayFrames) / ctx.sampleRate;
    startWallRef.current = epoch;
    starts.forEach(start => start(epoch));
    startOffsetRef.current = offset;
    skipNextHotSwapRef.current = true;
    setPlaying(true);
    startTelemetryLoop(ctx, totalDuration);
  }, [
    buildProcessingGraph,
    getAudioContext,
    loopEnabled,
    loopRange,
    playhead,
    playing,
    startTelemetryLoop,
    stopPlayback,
    totalDuration,
    tracks,
    channelProcessing,
    channelFxRacks,
    channelSends,
    trackRouting,
    groupBusSettings,
    trackAutomation,
    auxReturnSettings,
    dynamics.gateEnabled,
    dynamics.deEsserEnabled,
    mastering.masterLimiter,
    dynamicEq,
    fxRack
  ]);

  useEffect(() => {
    togglePlayRef.current = handleTogglePlay;
  }, [handleTogglePlay]);

  // 60 FPS zero-lag live recording waveform pickup (draws directly on canvas — zero React re-renders)
  useEffect(() => {
    if (!recordingMic) return;
    let cancelled = false;
    const drawLive = () => {
      if (cancelled) return;
      const elapsed = Math.max(0.05, (performance.now() - recordStartWallRef.current) / 1000);
      const startSec = recordStartOffsetRef.current;
      const dur = Math.max(0.1, timelineDuration);
      const clipEl = liveRecClipRef.current;
      const canvas = liveRecCanvasRef.current;

      if (!liveRecAutoStartedPlayRef.current && !playing) {
        setPlayhead(startSec + elapsed);
      }

      if (clipEl) {
        const leftPct = Math.max(0, Math.min(99.5, (startSec / dur) * 100));
        const widthPct = Math.max(0.4, Math.min(100 - leftPct, (elapsed / dur) * 100));
        clipEl.style.left = `${leftPct}%`;
        clipEl.style.width = `${widthPct}%`;
      }

      if (canvas) {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w > 1 && h > 4) {
          const dpr = Math.min(1.5, window.devicePixelRatio || 1);
          const pw = Math.max(1, Math.round(w * dpr));
          const ph = Math.max(1, Math.round(h * dpr));
          if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            const mid = h / 2;
            const amp = h / 2 - 2;
            ctx.fillStyle = "rgba(255,255,255,0.18)";
            ctx.fillRect(0, mid, w, 0.75);

            const samples = liveRecPeaksRef.current;
            const count = samples.length;
            if (count > 0) {
              const barW = Math.max(1.2, w / Math.max(1, count));
              // Outer crimson peak envelope
              ctx.fillStyle = "#ff6b81";
              for (let i = 0; i < count; i++) {
                const s = samples[i];
                const x = (s.t / elapsed) * w;
                const bh = Math.max(1.2, s.peak * amp * 2);
                ctx.fillRect(x, mid - bh / 2, barW, bh);
              }
              // Bright white RMS inner core
              ctx.fillStyle = "rgba(255,255,255,0.75)";
              for (let i = 0; i < count; i++) {
                const s = samples[i];
                const x = (s.t / elapsed) * w;
                const rh = s.rms * amp * 2;
                if (rh > 1.2) ctx.fillRect(x, mid - rh / 2, barW, rh);
              }
            }
          }
        }
      }

      liveRecRafRef.current = requestAnimationFrame(drawLive);
    };
    liveRecRafRef.current = requestAnimationFrame(drawLive);
    return () => {
      cancelled = true;
      if (liveRecRafRef.current) cancelAnimationFrame(liveRecRafRef.current);
      liveRecRafRef.current = 0;
    };
  }, [recordingMic, timelineDuration, playing]);

  // A seek during playback must rebuild the one-shot AudioBufferSourceNodes at the
  // requested timeline offset. Updating React playhead state alone only moved the UI.
  const seekToPlayhead = useCallback((target: number) => {
    const safeTarget = Math.max(0, Math.min(totalDuration, target));
    const resume = playing;
    pendingSeekResumeRef.current = resume;
    pendingSeekTimeRef.current = null;
    if (resume) stopPlayback();
    setPlayhead(safeTarget);
    if (!resume) pendingSeekResumeRef.current = false;
  }, [playing, stopPlayback, totalDuration]);

  useEffect(() => {
    if (!pendingSeekResumeRef.current || playing) return;
    pendingSeekResumeRef.current = false;
    void handleTogglePlay();
  }, [playing, playhead, handleTogglePlay]);

  // REAL-TIME LIVE DSP HOT-SWAP: only runs when the user changes an EQ/Dynamics/FX/Master control while playing
  useEffect(() => {
    if (!playing || !audioCtxRef.current || !mixBusRef.current || !meterTapRef.current) return;
    if (skipNextHotSwapRef.current) {
      skipNextHotSwapRef.current = false;
      return;
    }
    const ctx = audioCtxRef.current;
    const mixBus = mixBusRef.current;
    const meterTap = meterTapRef.current;
    const timer = setTimeout(() => {
      try {
        mixBus.disconnect();
        if (dspTailRef.current && dspTailRef.current !== mixBus) {
          dspTailRef.current.disconnect();
        }
      } catch {
        // ignore already disconnected nodes
      }
      buildProcessingGraph(ctx, mixBus, meterTap, ctx.currentTime, true);
    }, 60);
    return () => clearTimeout(timer);
  }, [playing, buildProcessingGraph]);

  useEffect(() => () => stopPlayback(), [stopPlayback]);

  // Synthesized Web Audio BPM Metronome Click Track (Accented Beat 1 + Beats 2-4)
  useEffect(() => {
    if (!metronomeOn || (!playing && !recordingMic)) return;
    const ctx = getAudioContext();
    let beat = 0;
    const triggerClick = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = beat % 4 === 0 ? 1320 : 880;
      gain.gain.setValueAtTime(beat % 4 === 0 ? 0.22 : 0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
      beat += 1;
    };
    triggerClick();
    const intervalMs = Math.max(220, Math.round(60000 / Math.max(40, Math.min(220, bpm))));
    const id = setInterval(triggerClick, intervalMs);
    return () => clearInterval(id);
  }, [metronomeOn, playing, recordingMic, bpm, getAudioContext]);

  // Pro DAW Keyboard Shortcuts (matches prototype hotkeys)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (restoring || document.querySelector("dialog.engineering[open]") || exportDialog.current?.open || e.defaultPrevented) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      // Sliders are inputs too: let Undo work straight after moving one.
      const isSlider = (e.target as HTMLInputElement | null)?.type === "range";
      const isUndoKey = (e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key.toLowerCase());
      if ((tag === "INPUT" && !(isSlider && isUndoKey)) || tag === "TEXTAREA" || tag === "SELECT") return;
      const mod = e.ctrlKey || e.metaKey;
      if(e.altKey)return;
      const pressed=e.key.toLowerCase();
      const key=!mod && /^[a-z]$/.test(pressed)?Object.keys(studioKeys).find(k=>keys[k]===pressed)??"":pressed;
      if (e.repeat && [" ", "r", "s", "l", "b"].includes(key)) return;
      if (key === " " && !mod) {
        e.preventDefault();
        if (recordingMic) void handleToggleMicRecording();
        else void handleTogglePlay();
      } else if (mod && key === "d" && activeTrack) {
        e.preventDefault();
        handleDuplicateTrack(activeTrack);
      } else if (key === "delete" && activeTrack) {
        deleteClip(activeTrack);
      } else if (mod && (key === "z" || key === "y")) {
        e.preventDefault();
        if (key === "y" || e.shiftKey) historyRef.current.redo();
        else historyRef.current.undo();
      } else if (key === "l" && !mod) {
        setLoopEnabled(v => !v);
      } else if (key === "b" && !mod) {
        setBypassAll(v => !v);
      } else if (key === "n" && !mod) {
        setGridSnap(v => !v);
      } else if (key === "v" && !mod) {
        setTimelineTool("select");
        setCutPreview(null);
        setStatus("Select / Move tool (drag clips, edges to trim, corner dots to fade)");
      } else if (key === "c" && !mod) {
        setTimelineTool(t => {
          const next = t === "cut" ? "select" : "cut";
          if (next === "select") setCutPreview(null);
          setStatus(next === "cut" ? "Cut / Blade tool active — click anywhere on a clip to slice it" : "Select / Move tool active");
          return next;
        });
      } else if (key === "f" && !mod) {
        setTimelineZoom(100);
      } else if (key === "r" && !mod) {
        void handleToggleMicRecording();
      } else if (key === "s" && !mod) {
        handleSplitActiveTrack();
      } else if (key === "m" && !mod) {
        setArrangementMarkers(v => [...v, { id: crypto.randomUUID(), name: `M${v.length + 1}`, time: playhead }].sort((a, b) => a.time - b.time));
      } else if (e.key === "Home") {
        seekToPlayhead(0);
      } else if (e.key === "+" || e.key === "=") {
        setTimelineZoom(z => Math.min(320, z + 20));
      } else if (e.key === "-") {
        setTimelineZoom(z => Math.max(100, z - 20));
      } else if (e.key === "Escape") {
        setOpenMenu(null);
        setContextMenu(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleTogglePlay, tracks, activeTrackId, playhead, recordingMic, armedTrackIds, restoring,keys,punchToRange,loopRange]);

  function handleResetAllEffects() {
    setEqBands(EQ_PRESETS.flat.bands.map(b => ({ ...b })));
    setActiveEqPreset("flat");
    setDynamics({ ...DEFAULT_DYNAMICS });
    const dryRack = () => DEFAULT_FX_RACK.map(slot => ({ ...slot, enabled: false }));
    setFxRack(dryRack());
    setChannelFxRacks(previous => Object.fromEntries(
      [...new Set([...tracks.map(track => track.id), ...Object.keys(previous)])].map(trackId => [trackId, dryRack()])
    ));
    setChannelProcessing(previous => Object.fromEntries(
      [...new Set([...tracks.map(track => track.id), ...Object.keys(previous)])].map(trackId => [trackId, { ...DEFAULT_CHANNEL_PROCESSING }])
    ));
    setChannelSends(previous => Object.fromEntries(
      [...new Set([...tracks.map(track => track.id), ...Object.keys(previous)])].map(trackId => [trackId, { ...DEFAULT_SEND }])
    ));
    setAuxReturnSettings({ ...DEFAULT_AUX_RETURNS });
    setSidechainSettings({});
    setDynamicEq({ enabled: false, thresholdDb: -24, rangeDb: 6, attackMs: 8, releaseMs: 160 });
    setFxModulation(previous => ({ ...previous, enabled: false }));
    setEqBypass(false);
    setSoloEqBandId(null);
    setMastering({ ...DEFAULT_MASTERING });
    setFormantShift(0);
    setBypassAll(false);
    setStatus("All master and per-track EQ, dynamics, inserts, modulation and FX sends reset. Volume/pan automation and audio clips were preserved.");
  }

  // Apply real non-blocking chunked pitch correction to active track (never freezes UI)
  async function handleApplyPitchCorrection() {
    if (!activeTrack) return;
    setProcessingPitch(true);
    setPitchProgress(1);
    setStatus(`Running Auto-Tune DSP (${NOTE_NAMES[pitchKey]} ${pitchScale}, ${pitchMode}) on ${activeTrack.name}…`);
    try {
      const ctx = getAudioContext();
      const speed = pitchMode === "robotic" ? 0.98 : pitchSpeed;
      const strength = pitchMode === "robotic" ? 1.0 : pitchStrength;
      const { buffer, correctedFrames, totalVoicedFrames } = await applyPitchCorrectionAsync(
        ctx,
        activeTrack.originalBuffer,
        { rootKey: pitchKey, scale: pitchScale, strength, retuneSpeed: speed },
        pct => setPitchProgress(pct)
      );
      await commitSource(activeTrack,buffer);
      setStatus(
        `Pitch corrected ${correctedFrames}/${totalVoicedFrames} voiced frames (${NOTE_NAMES[pitchKey]} ${pitchScale}) on ${activeTrack.name}`
      );
    } catch (err) {
      setStatus(`Pitch DSP failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setProcessingPitch(false);
    }
  }

  async function commitSource(track:DawTrack,buffer:AudioBuffer,patch:Partial<DawTrack>={}) {
    const localAudioKey=await saveFloatSource(buffer);
    stopPlayback();
    pushTrackHistory();
    updateTrack(track.id,{localAudioKey,assetId:undefined,buffer,peaks:computePeaks(buffer),...patch});
  }

  async function handleRevertPitch() {
    if (!activeTrack) return;
    try {
      await commitSource(activeTrack,activeTrack.originalBuffer,{trimEnd:Math.min(activeTrack.trimEnd,activeTrack.originalBuffer.duration)});
    } catch(error) {setStatus("Revert failed: "+String(error));return;}
    setStatus(`Reverted ${activeTrack.name} to original dry recording.`);
  }

  // Track operations
  function applyDjCrossfade(value: number) {
    const position = Math.max(-1, Math.min(1, value));
    setDjCrossfade(position);
    const deckA = tracks.find(track => track.id === djDeckAId);
    const deckB = tracks.find(track => track.id === djDeckBId);
    if (deckA && !Number.isFinite(djBaseGainRef.current[deckA.id])) djBaseGainRef.current[deckA.id] = deckA.volume;
    if (deckB && !Number.isFinite(djBaseGainRef.current[deckB.id])) djBaseGainRef.current[deckB.id] = deckB.volume;
    const blend = (position + 1) / 2;
    const gainA = Math.cos(blend * Math.PI / 2);
    const gainB = Math.sin(blend * Math.PI / 2);
    if (deckA) updateTrack(deckA.id, { volume: (djBaseGainRef.current[deckA.id] ?? deckA.volume) * gainA });
    if (deckB && deckB.id !== deckA?.id) updateTrack(deckB.id, { volume: (djBaseGainRef.current[deckB.id] ?? deckB.volume) * gainB });
  }

  function updateDjDeckGain(track: DawTrack, value: number) {
    const base = Math.max(0, Math.min(2, value));
    djBaseGainRef.current[track.id] = base;
    const blend = (djCrossfade + 1) / 2;
    const multiplier = track.id === djDeckAId ? Math.cos(blend * Math.PI / 2) : track.id === djDeckBId ? Math.sin(blend * Math.PI / 2) : 1;
    updateTrack(track.id, { volume: base * multiplier });
  }

  function updateTrack(id: string, patch: Partial<DawTrack>) {
    setTracks(prev => prev.map(t => (t.id === id ? { ...t, ...patch } : t)));
  }

  function deleteClip(track: DawTrack) {
    stopPlayback();
    pushTrackHistory();
    setTracks(prev => prev.filter(t => t.id !== track.id));
    setStatus(`Deleted "${track.name}"`);
  }

  function handleDuplicateTrack(track: DawTrack) {
    pushTrackHistory();
    const copy: DawTrack = {
      ...track,
      id: crypto.randomUUID(),
      laneKey: undefined,
      name: `${track.name} (Copy)`
    };
    if (channelProcessing[track.id]) setChannelProcessing(previous => ({ ...previous, [copy.id]: { ...previous[track.id] } }));
    if (channelFxRacks[track.id]) setChannelFxRacks(previous => ({ ...previous, [copy.id]: previous[track.id].map(slot => ({ ...slot })) }));
    if (channelSends[track.id]) setChannelSends(previous => ({ ...previous, [copy.id]: { ...previous[track.id] } }));
    if (trackRouting[track.id]) setTrackRouting(previous => ({ ...previous, [copy.id]: previous[track.id] }));
    if (trackAutomation[track.id]) setTrackAutomation(previous => ({ ...previous, [copy.id]: { volume: [...previous[track.id].volume], pan: [...previous[track.id].pan] } }));
    setTracks(prev => [...prev, copy]);
    setActiveTrackId(copy.id);
    setStatus(`Duplicated track "${track.name}"`);
  }

  function handleSplitTrackAtTime(target: DawTrack, splitTimeSec: number) {
    const clipLen = Math.max(0.05, target.trimEnd - target.trimStart);
    const localDelta = splitTimeSec - target.offset;
    if (localDelta <= 0.05 || localDelta >= clipLen - 0.05) {
      setStatus("Click or move the playhead inside the clip to split it.");
      return;
    }
    const localSplit = target.trimStart + localDelta;
    const sharedLaneKey = target.laneKey ?? target.id;
    const rightRegion: DawTrack = {
      ...target,
      id: crypto.randomUUID(),
      laneKey: sharedLaneKey,
      name: `${target.name.replace(/ \(Part \d+\)$/, "")} (Part 2)`,
      trimStart: localSplit,
      offset: splitTimeSec,
      fadeInSec: 0
    };
    if (channelProcessing[target.id]) setChannelProcessing(previous => ({ ...previous, [rightRegion.id]: { ...previous[target.id] } }));
    if (channelFxRacks[target.id]) setChannelFxRacks(previous => ({ ...previous, [rightRegion.id]: previous[target.id].map(slot => ({ ...slot })) }));
    if (channelSends[target.id]) setChannelSends(previous => ({ ...previous, [rightRegion.id]: { ...previous[target.id] } }));
    if (trackRouting[target.id]) setTrackRouting(previous => ({ ...previous, [rightRegion.id]: previous[target.id] }));
    if (trackAutomation[target.id]) setTrackAutomation(previous => ({ ...previous, [rightRegion.id]: { volume: [...previous[target.id].volume], pan: [...previous[target.id].pan] } }));
    pushTrackHistory();
    setTracks(prev =>
      prev.flatMap(t =>
        t.id === target.id
          ? [{ ...t, laneKey: sharedLaneKey, trimEnd: localSplit, fadeOutSec: 0 }, rightRegion]
          : [t]
      )
    );
    setActiveTrackId(rightRegion.id);
    setStatus(`Split "${target.name}" at ${formatTimeMs(splitTimeSec)} (kept on same lane)`);
  }

  function handleSplitActiveTrack() {
    if (!activeTrack) return;
    handleSplitTrackAtTime(activeTrack, playhead);
  }

  // Render full multitrack mix or single track offline at chosen Sample Rate & Bit Depth
  async function renderOfflinePcm(singleTrack?: DawTrack, aligned=false) {
    const stem = !!singleTrack && aligned;
    const compact = !!singleTrack && !aligned;
    const targetTracks = singleTrack ? [singleTrack] : tracks;
    const anySolo = !singleTrack && targetTracks.some(t => t.solo);
    const baseDuration = compact && singleTrack
      ? Math.max(1/exportSampleRate, singleTrack.trimEnd - singleTrack.trimStart)
      : Math.max(1/exportSampleRate, totalDuration);
    const hasAuxReturns = (aligned ? tracks : targetTracks).some(track => {
      const send = channelSends[track.id];
      return (send?.delay ?? 0) > 0 || (send?.reverb ?? 0) > 0;
    });
    const dur = baseDuration + (hasAuxReturns ? 3 : 0);

    const frameCount = Math.ceil(dur * exportSampleRate);
    if (frameCount * 2 * (exportBitDepth / 8) > 0xffffffff - 36) {
      throw new Error("WAV exceeds 4 GB. Choose a lower sample rate or bit depth.");
    }
    const insertDelay=await compressorDelayFrames(exportSampleRate);
    const masterDelay=!bypassAll && !stem && dynamics.compEnabled ? insertDelay : 0;
    const preroll=insertDelay/exportSampleRate;
    const offline = new OfflineAudioContext(2, frameCount+insertDelay+masterDelay, exportSampleRate);
    const offlineWorkletReady = await ensureAudioWorklet(offline);
    const mixBus = offline.createGain();
    // The master transient shaper and compressor run once on rendered PCM.
    if(stem) mixBus.connect(offline.destination);
    else buildProcessingGraph(offline, mixBus, offline.destination, 0, false, false);
    const groupBuses = new Map<string, GainNode>();
    for (const group of AUDIO_GROUPS) {
      const bus = offline.createGain();
      bus.gain.value = busPath(groupBusSettings,group).gain;
      bus.connect(mixBus); groupBuses.set(group, bus);
    }
    const delayNode = offline.createDelay(2); delayNode.delayTime.value = auxReturnSettings.delayTimeSec;
    const delayTone = offline.createBiquadFilter(); delayTone.type = "lowpass"; delayTone.frequency.value = 5200;
    const delayFeedback = offline.createGain(); delayFeedback.gain.value = auxReturnSettings.delayFeedback;
    const delayReturn = offline.createGain(); delayReturn.gain.value = auxReturnSettings.delayLevel;
    delayNode.connect(delayTone); delayTone.connect(delayReturn); delayReturn.connect(mixBus);
    delayTone.connect(delayFeedback); delayFeedback.connect(delayNode);
    const reverbInput = offline.createGain();
    const reverb = offline.createConvolver(); reverb.buffer = buildImpulseResponse(offline, 2.2, 2.8, 0.55);
    const reverbReturn = offline.createGain(); reverbReturn.gain.value = auxReturnSettings.reverbLevel;
    reverbInput.connect(reverb); reverb.connect(reverbReturn); reverbReturn.connect(mixBus);

    // Tap pre-duck faders to avoid feedback even when two channels key each other.
    const faders = new Map<string, GainNode>();
    const detectors = new Map<AudioWorkletNode, string>();
    for (const track of targetTracks) {
      if (!singleTrack && (track.muted || (anySolo && !track.solo))) continue;
      const src = offline.createBufferSource();
      src.buffer = track.buffer;
      const g = offline.createGain();
      g.gain.value = track.inverted ? -1 : 1;
      const pan = offline.createStereoPanner();
      pan.channelCountMode = "explicit";
      pan.channelCount = track.mono ? 1 : 2;
      pan.pan.value = track.pan;
      const channelInput = track.frozen ? src : connectChannelProcessing(offline, src, channelProcessing[track.id]);
      const fxOutput = track.frozen ? src : buildFxChain(offline, channelInput, channelFxRacks[track.id] ?? DEFAULT_FX_RACK, 0, [], offlineWorkletReady);
      const clipEnvelope = offline.createGain();
      scheduleEnvelope(clipEnvelope.gain, track, preroll+(compact ? 0 : track.offset), 0);
      const automationGain = offline.createGain();
      automationGain.gain.value = track.volume;
      fxOutput.connect(g);
      g.connect(clipEnvelope);
      clipEnvelope.connect(automationGain);
      faders.set(track.id, automationGain);
      let postFader: AudioNode = automationGain;
      const key = sidechainSettings[track.id];
      if (!singleTrack && key?.sourceTrackId && key.sourceTrackId !== track.id && key.amount > 0) {
        if (!offlineWorkletReady) throw new Error("Sidechain export requires AudioWorklet support.");
        const duck = new AudioWorkletNode(offline, "drix-offline-sidechain", {
          numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: key
        });
        automationGain.connect(duck, 0, 0);
        detectors.set(duck, key.sourceTrackId);
        postFader = duck;
      }
      postFader.connect(pan);
      const send = stem ? DEFAULT_SEND : { ...DEFAULT_SEND, ...channelSends[track.id] };
      const delaySendPre = offline.createGain(); delaySendPre.gain.value = send.preFader ? send.delay : 0;
      const delaySendPost = offline.createGain(); delaySendPost.gain.value = send.preFader ? 0 : send.delay;
      const reverbSendPre = offline.createGain(); reverbSendPre.gain.value = send.preFader ? send.reverb : 0;
      const reverbSendPost = offline.createGain(); reverbSendPost.gain.value = send.preFader ? 0 : send.reverb;
      clipEnvelope.connect(delaySendPre); postFader.connect(delaySendPost);
      clipEnvelope.connect(reverbSendPre); postFader.connect(reverbSendPost);
      delaySendPre.connect(delayNode); delaySendPost.connect(delayNode);
      reverbSendPre.connect(reverbInput); reverbSendPost.connect(reverbInput);
      const route = trackRouting[track.id] ?? (track.group === "Master" ? "master" : track.group);
      pan.connect(stem || route === "master" ? mixBus : (groupBuses.get(route) ?? mixBus));
      const timelineOffset = track.offset;
      const contextStart = preroll+(compact ? 0 : track.offset);
      scheduleTrackAutomation(automationGain.gain, trackAutomation[track.id]?.volume ?? [], timelineOffset, contextStart, track.volume, 0, 2);
      scheduleTrackAutomation(pan.pan, trackAutomation[track.id]?.pan ?? [], timelineOffset, contextStart, track.pan, -1, 1);

      const startAt = (track.frozen?preroll:0)+(compact ? 0 : track.offset);
      const len = Math.max(1/track.buffer.sampleRate, track.trimEnd - track.trimStart);
      src.start(startAt, track.trimStart, len);
    }

    for (const [detector, source] of detectors) faders.get(source)?.connect(detector, 0, 1);
    const rendered = await offline.startRendering();
    let channels: Float32Array<ArrayBufferLike>[] = [0,1].map(i=>rendered.getChannelData(i).subarray(insertDelay+masterDelay));
    if (!bypassAll && !stem) {
      const dynamicBands = eqBands.filter(band => !eqBypass && band.enabled && band.type === "peaking" && (!soloEqBandId || band.id === soloEqBandId)).map(band => ({ frequency: band.freq, q: band.q, enabled: true }));
      if (dynamicEq.enabled && dynamicBands.length) {
        const shaped = processStereoDynamicEq(
          { left: channels[0], right: channels[1], sampleRate: exportSampleRate },
          dynamicBands,
          { thresholdDb: dynamicEq.thresholdDb, rangeDb: dynamicEq.rangeDb, attackMs: dynamicEq.attackMs, releaseMs: dynamicEq.releaseMs }
        );
        channels = [shaped.left, shaped.right];
      }
      const transientSlot = fxRack.find(slot => slot.type === "transient" && slot.enabled);
      if (transientSlot && transientSlot.mix > 0) {
        const shaped = processStereoTransientDesigner(
          { left: channels[0], right: channels[1], sampleRate: exportSampleRate },
          { attackDb: (transientSlot.param1 * 24) - 12, sustainDb: (transientSlot.param2 * 24) - 12, attackMs: 2, releaseMs: 120 }
        );
        const mix = Math.max(0, Math.min(1, transientSlot.mix));
        const parallelMix = transientSlot.routingMode === "parallel"
          ? Math.max(0, Math.min(1, transientSlot.parallelMix ?? 0.5))
          : 1;
        channels = [
          Float32Array.from(channels[0], (sample, index) => {
            const processed = sample * (1 - mix) + shaped.left[index] * mix;
            return sample * (1 - parallelMix) + processed * parallelMix;
          }),
          Float32Array.from(channels[1], (sample, index) => {
            const processed = sample * (1 - mix) + shaped.right[index] * mix;
            return sample * (1 - parallelMix) + processed * parallelMix;
          })
        ];
      }
      // Gate and de-esser are evaluated on the rendered stereo program, using linked detection.
      if (dynamics.gateEnabled || dynamics.deEsserEnabled) {
        const cleaned = processStereoDynamics(
          { left: channels[0], right: channels[1], sampleRate: exportSampleRate },
          {
            thresholdDb: 0, ratio: 1, attackMs: 5, releaseMs: 100, kneeDb: 0,
            gateThresholdDb: dynamics.gateEnabled ? dynamics.gateThreshold : undefined,
            gateRangeDb: -48,
            deEsserFrequency: dynamics.deEsserFreq,
            deEsserReductionDb: dynamics.deEsserEnabled ? dynamics.deEsserAmount : 0
          }
        );
        channels = [cleaned.left, cleaned.right];
      }
      const masterRackOutput = processMasterRack({ left: channels[0], right: channels[1], sampleRate: exportSampleRate }, { ...mastering, compEnabled: mastering.masterComp, limiterEnabled: false });
      const hardwareOutput = processMasterHardwareRack(masterRackOutput, mastering.hardwareRack);
      channels = [hardwareOutput.left, hardwareOutput.right];
      // Target loudness is applied only when the Master Limiter is enabled; no hidden auto-normalization.
      if (mastering.masterLimiter) {
        const mastered = normalizeToLufs(
          { left: channels[0], right: channels[1], sampleRate: exportSampleRate },
          mastering.targetLufs,
          mastering.limiterCeilingDb
        );
        channels = [mastered.left, mastered.right];
      }
    }
    return channels;
  }

  async function renderOfflineWav(singleTrack?: DawTrack) {
    const channels=await renderOfflinePcm(singleTrack);
    const wavBuf = encodeWavWithFormat(channels, exportSampleRate, exportBitDepth);
    const blob = new Blob([wavBuf], { type: "audio/wav" });
    const base = (singleTrack ? singleTrack.name : "drix-master-mix")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-");
    return {
      blob,
      filename: `${base}-${exportSampleRate / 1000}kHz-${exportBitDepth}bit.wav`
    };
  }

  async function handleExportWav(singleTrack?: DawTrack) {
    if (tracks.length === 0 || exporting || savingToProject) return;
    setExporting(true);
    setStatus(
      `Rendering ${exportSampleRate / 1000} kHz / ${exportBitDepth}-bit ${exportBitDepth === 32 ? "Float " : ""}WAV…`
    );
    try {
      const { blob, filename } = await renderOfflineWav(singleTrack);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setStatus(`Exported ${filename} (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);
    } catch (err) {
      setStatus(`Export failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setExporting(false);
    }
  }

  async function handleSaveMasterToProject() {
    if (exporting || savingToProject) return;
    const projectId = cloudProjectId;
    if (!projectId || tracks.length === 0) {
      setStatus("Select a project first to save master WAV back to your DRIX STUDIO project.");
      return;
    }
    setSavingToProject(true);
    setStatus("Mastering and uploading WAV to project Media Library…");
    try {
      const { blob, filename } = await renderOfflineWav();
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in required.");
      const objectPath = `${projectId}/${crypto.randomUUID()}-${filename}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, blob, { contentType: "audio/wav", upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { error: dbErr } = await supabase.from("media_assets").insert({
        project_id: projectId,
        uploaded_by: auth.user.id,
        bucket_id: "project-media",
        object_path: objectPath,
        original_filename: filename,
        media_type: "audio",
        mime_type: "audio/wav",
        size_bytes: blob.size,
        metadata: { folder: "Mastered Audio", sampleRate: exportSampleRate, bitDepth: exportBitDepth }
      });
      if (dbErr) {
        await supabase.storage.from("project-media").remove([objectPath]);
        throw new Error(dbErr.message);
      }
      setStatus(`Saved ${filename} to DRIX STUDIO Media Library.`);
    } catch (err) {
      setStatus(`Save failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setSavingToProject(false);
    }
  }

  async function handleFreezeTrack(track: DawTrack) {
    if (track.frozen) {
      if (!track.thaw) {setStatus("No dry source was stored with this older freeze.");return;}
      try {
        const blob=await loadLocalAudioBlob(track.thaw.key);
        if(!blob) throw Error("Dry source unavailable");
        const buffer=await decodeStudioAudio(getAudioContext(),await blob.arrayBuffer());
        stopPlayback();pushTrackHistory();
        updateTrack(track.id,{frozen:false,localAudioKey:track.thaw.key,thaw:undefined,buffer,originalBuffer:buffer,
          trimStart:track.thaw.start+track.trimStart,trimEnd:Math.min(buffer.duration,track.thaw.start+track.trimEnd),peaks:computePeaks(buffer)});
        setStatus("Unfroze "+track.name);
      } catch(error) {setStatus(String(error));}
      return;
    }
    setStatus(`Freezing "${track.name}" through its channel inserts and track FX…`);
    try {
      const dur = Math.max(1/track.buffer.sampleRate, track.trimEnd - track.trimStart);
      const sampleRate = track.buffer.sampleRate;
      const insertDelay=await compressorDelayFrames(sampleRate);
      const frames=Math.max(1,Math.round(dur*sampleRate));
      const offline = new OfflineAudioContext(2, frames+insertDelay, sampleRate);
      const offlineWorkletReady = await ensureAudioWorklet(offline);
      const src = offline.createBufferSource();
      src.buffer = track.buffer;
      const channelInput = connectChannelProcessing(offline, src, channelProcessing[track.id]);
      const fxOutput = buildFxChain(offline, channelInput, channelFxRacks[track.id] ?? DEFAULT_FX_RACK, 0, [], offlineWorkletReady);
      // Fades and clip gain remain editable after freezing.
      fxOutput.connect(offline.destination);
      src.start(0, track.trimStart, dur);
      const wet = await offline.startRendering();
      const rendered=offline.createBuffer(2,frames,sampleRate);
      for(let i=0;i<2;i++) rendered.getChannelData(i).set(wet.getChannelData(i).subarray(insertDelay));
      const dryKey=await saveFloatSource(track.buffer);
      const localAudioKey=await saveFloatSource(rendered);
      stopPlayback();
      pushTrackHistory();
      updateTrack(track.id, {
        localAudioKey,
        assetId: undefined,
        originalBuffer: rendered,
        buffer: rendered,
        frozen: true,
        trimStart: 0,
        trimEnd: rendered.duration,
        thaw:{key:dryKey,start:track.trimStart},
        peaks: computePeaks(rendered)
      });
      setStatus(`Froze "${track.name}" with its channel processing and track FX. Mixer gain, pan and master processing remain live.`);
    } catch (err) {
      setStatus(`Track freeze failed: ${err instanceof Error ? err.message : "Render error"}`);
    }
  }

  function moveFxSlot(index: number, delta: -1 | 1) {
    setFxRack(prev => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function handleSaveCustomPreset() {
    const clean = presetNameInput.trim();
    if (!clean) return;
    const entry: SavedCustomPreset = {
      name: clean,
      eqBands: eqBands.map(b => ({ ...b })),
      fxRack: fxRack.map(f => ({ ...f })),
      dynamics: { ...dynamics }
    };
    const next = [entry, ...customPresets.filter(p => p.name !== clean)].slice(0, 12);
    setCustomPresets(next);
    setPresetNameInput("");
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setStatus(`Saved custom FX & EQ preset "${clean}"`);
  }

  const intelligenceTracks = useMemo(() => tracks.map(track => ({
    id: track.id, name: track.name, buffer: track.buffer, volume: track.volume
  })), [tracks]);
  const signalPathTracks = useMemo(() => tracks.map(track => ({
    id: track.id, name: track.name, buffer: track.buffer, volume: track.volume,
    pan: track.pan, muted: track.muted, route: String(trackRouting[track.id] || track.group)
  })), [tracks, trackRouting]);

  const spatialSlot = fxRack.find(f => f.type === "spatial_3d");
  const modulationTargetSlot = fxRack.find(slot => slot.id === fxModulation.targetSlotId);
  const modulationParams = [
    ...(!["stereo_width", "spatial_3d", "transient"].includes(modulationTargetSlot?.type ?? "") ? ["mix"] : []),
    ...(["chorus", "flanger", "phaser", "tremolo", "spectral_orbit", "vibrato", "micro_pitch"].includes(modulationTargetSlot?.type ?? "") ? ["rate", "depth"] : []),
    ...(["delay", "echo", "vibrato", "micro_pitch"].includes(modulationTargetSlot?.type ?? "") ? ["time"] : []),
    ...(["delay", "echo"].includes(modulationTargetSlot?.type ?? "") ? ["feedback"] : [])
  ];

  const seekFromPointer = (clientX: number, rect: DOMRect, commit: boolean) => {
    if (!timelineDuration || rect.width <= 0) return;
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    let target = frac * timelineDuration;
    if (gridSnap) {
      const beatSec = barDurationSec / 4;
      const snapped = Math.round(target / beatSec) * beatSec;
      target = Math.max(0, Math.min(timelineDuration, snapped));
    }
    pendingSeekTimeRef.current = target;
    setPlayhead(target);
    if (commit) seekToPlayhead(target);
  };

  // Group split clips that share a laneKey onto the same visual timeline row (just like REAPER / Logic)
  const laneGroups = useMemo(() => {
    const map = new Map<string, DawTrack[]>();
    for (const t of tracks) {
      const k = t.laneKey ?? t.id;
      const list = map.get(k);
      if (list) list.push(t);
      else map.set(k, [t]);
    }
    return Array.from(map.entries()).map(([key, clips]) => ({ key, clips }));
  }, [tracks]);

  const displayRowCount = Math.max(8, laneGroups.length);
  const barPct = totalBars > 0 ? 100 / totalBars : 12.5;
  const beatPct = barPct / 4;
  const reaperStatusLabel = recordingMic ? "Recording" : playing ? "Playing" : "Stopped";
  const reaperDeviceBadge = recordingMic
    ? "48 kHz · Recording"
    : playing
      ? `${(audioCtxRef.current?.sampleRate ?? initialSampleRate) / 1000} kHz · Active`
      : audioOutputDevices.find(d => d.deviceId === selectedAudioOutputId)?.label
        ? `Output · ${audioOutputDevices.find(d => d.deviceId === selectedAudioOutputId)?.label?.slice(0, 22)}`
        : "System output · Ready";

  const mixSnapshot: MixSnapshot = {
    eqBands, eqBypass, activeEqPreset, dynamics, dynamicEq, fxRack, fxModulation, mastering,
    channelProcessing, channelFxRacks, channelSends, trackRouting, groupBusSettings, trackAutomation,
    sidechainSettings, auxReturnSettings, pitchKey, pitchScale, pitchStrength, pitchSpeed, pitchMode,
    formantShift, pluginChain, pluginBypass, pluginsInMix
  };
  const takePendingMix = useMixHistory(mixSnapshot, historyEpoch, previous => {
    setUndoStack(u => appendHistory(u,previous));
    setRedoStack([]);
  });

  function applyMix(mix: MixSnapshot) {
    setEqBands(mix.eqBands); setEqBypass(mix.eqBypass); setActiveEqPreset(mix.activeEqPreset);
    setDynamics(mix.dynamics); setDynamicEq(mix.dynamicEq); setFxRack(mix.fxRack);
    setFxModulation(mix.fxModulation); setMastering(mix.mastering);
    setChannelProcessing(mix.channelProcessing); setChannelFxRacks(mix.channelFxRacks);
    setChannelSends(mix.channelSends); setTrackRouting(mix.trackRouting);
    setGroupBusSettings(mix.groupBusSettings); setTrackAutomation(mix.trackAutomation);
    setSidechainSettings(mix.sidechainSettings); setAuxReturnSettings(mix.auxReturnSettings);
    setPitchKey(mix.pitchKey); setPitchScale(mix.pitchScale); setPitchStrength(mix.pitchStrength);
    setPitchSpeed(mix.pitchSpeed); setPitchMode(mix.pitchMode); setFormantShift(mix.formantShift);
    setPluginChain(mix.pluginChain); setPluginBypass(mix.pluginBypass); setPluginsInMix(mix.pluginsInMix);
    setHistoryEpoch(n => n + 1);
  }

  function pushTrackHistory() {
    setUndoStack(prev => appendHistory(prev,tracks));
    setRedoStack([]);
  }

  function handleUndoTracks() {
    const pending = takePendingMix();
    if (pending) {
      setRedoStack(r => appendHistory(r,mixSnapshot));
      applyMix(pending);
      setStatus("Undid last processing change.");
      return;
    }
    if (!undoStack.length) {
      setStatus("Nothing to undo.");
      return;
    }
    const prev = undoStack[undoStack.length - 1];
    setUndoStack(u => u.slice(0, -1));
    if (Array.isArray(prev)) {
      setRedoStack(r => appendHistory(r,tracks));
      setTracks(prev);
      setStatus("Undid last track change.");
    } else {
      setRedoStack(r => appendHistory(r,mixSnapshot));
      applyMix(prev);
      setStatus("Undid last processing change.");
    }
  }

  function handleRedoTracks() {
    if (!redoStack.length) {
      setStatus("Nothing to redo.");
      return;
    }
    const next = redoStack[redoStack.length - 1];
    setRedoStack(r => r.slice(0, -1));
    if (Array.isArray(next)) {
      setUndoStack(u => appendHistory(u,tracks));
      setTracks(next);
      setStatus("Redid track change.");
    } else {
      setUndoStack(u => appendHistory(u,mixSnapshot));
      applyMix(next);
      setStatus("Redid processing change.");
    }
  }
  historyRef.current = { undo: handleUndoTracks, redo: handleRedoTracks };

  function handleNormalizeTrack(track: DawTrack) {
    let peak = 0;
    for (let ch = 0; ch < track.buffer.numberOfChannels; ch++) {
      const data = track.buffer.getChannelData(ch);
      for (let i = Math.round(track.trimStart*track.buffer.sampleRate); i < Math.min(data.length,Math.round(track.trimEnd*track.buffer.sampleRate)); i++) {
        const v = Math.abs(data[i]);
        if (v > peak) peak = v;
      }
    }
    if (peak <= 0.0001) {
      setStatus("Clip is silent.");
      return;
    }
    const db = -1 - 20 * Math.log10(peak);
    const clamped = Math.max(-24, Math.min(12, Number(db.toFixed(1))));
    pushTrackHistory();
    updateTrack(track.id, { clipGainDb: clamped });
    setStatus(`Normalized "${track.name}" to −1 dBFS peak (${clamped >= 0 ? "+" : ""}${clamped} dB)`);
  }

  function handleCopyTrack(track: DawTrack) {
    setClipClipboard({ ...track });
    setStatus(`Copied "${track.name}" to clipboard`);
  }

  function handlePasteTrack(atTimeSec?: number) {
    if (!clipClipboard) {
      setStatus("Clipboard is empty — copy a clip first (Ctrl+C).");
      return;
    }
    const pasted: DawTrack = {
      ...clipClipboard,
      id: crypto.randomUUID(),
      name: `${clipClipboard.name} (Paste)`,
      offset: Math.max(0, atTimeSec ?? playhead)
    };
    if (channelProcessing[clipClipboard.id]) setChannelProcessing(p => ({ ...p, [pasted.id]: { ...p[clipClipboard.id] } }));
    if (channelFxRacks[clipClipboard.id]) setChannelFxRacks(p => ({ ...p, [pasted.id]: p[clipClipboard.id].map(s => ({ ...s })) }));
    if (channelSends[clipClipboard.id]) setChannelSends(p => ({ ...p, [pasted.id]: { ...p[clipClipboard.id] } }));
    if (trackRouting[clipClipboard.id]) setTrackRouting(p => ({ ...p, [pasted.id]: p[clipClipboard.id] }));
    if (trackAutomation[clipClipboard.id]) setTrackAutomation(p => ({ ...p, [pasted.id]: { volume: [...p[clipClipboard.id].volume], pan: [...p[clipClipboard.id].pan] } }));
    pushTrackHistory();
    setTracks(prev => [...prev, pasted]);
    setActiveTrackId(pasted.id);
    setStatus(`Pasted "${clipClipboard.name}" at ${formatTimeMs(pasted.offset)}`);
  }

  async function handleReverseTrack(track: DawTrack) {
    const ctx = getAudioContext();
    const reversed = reverseAudioBuffer(ctx, track.buffer);
    try {await commitSource(track,reversed);} catch(error){setStatus("Reverse failed: "+String(error));return;}
    setStatus(`Reversed "${track.name}"`);
  }

  async function handleRemoveSilenceTrack(track: DawTrack) {
    const ctx = getAudioContext();
    const trimmed = removeSilenceFromBuffer(ctx, track.buffer, -40, 0.25, 0.04);
    if (!trimmed) {
      setStatus(`No removable silence found in "${track.name}".`);
      return;
    }
    try {
      await commitSource(track,trimmed,{
        trimStart:0,trimEnd:trimmed.duration,
        fadeInSec:Math.min(track.fadeInSec,trimmed.duration*.45),
        fadeOutSec:Math.min(track.fadeOutSec,trimmed.duration*.45)
      });
    } catch(error) {setStatus("Silence removal failed: "+String(error));return;}
    setStatus(`Removed silence from "${track.name}" (${formatTimeMs(track.buffer.duration)} → ${formatTimeMs(trimmed.duration)})`);
  }

  async function captureComp() {
    if(!activeTrack)return;
    try {
      const target=tracks.find(t=>t.id===compTrackId);
      if(target===activeTrack)throw Error("Choose a different source take.");
      const input=activeTrack.buffer;
      const rate=input.sampleRate;
      const prior=target?await resampleAudioBuffer(target.buffer,rate):null;
      const merged=getAudioContext().createBuffer(Math.max(input.numberOfChannels,prior?.numberOfChannels??1),Math.max(input.length,prior?.length??0),rate);
      for(let i=0;i<merged.numberOfChannels;i++) {
        const dest=merged.getChannelData(i);
        if(prior)dest.set(prior.getChannelData(Math.min(i,prior.numberOfChannels-1)));
        compRegion(dest,input.getChannelData(Math.min(i,input.numberOfChannels-1)),Math.round(compIn*rate),Math.round(compOut*rate),Math.round(.005*rate));
      }
      if(target) await commitSource(target,merged,{originalBuffer:merged,trimStart:0,trimEnd:merged.duration,mono:merged.numberOfChannels===1});
      else {
        const key=await saveFloatSource(merged);
        pushTrackHistory();
        const id=appendBufferAsTrack("Vocal Comp",merged,"Vocals",undefined,key,activeTrack.offset);
        setCompTrackId(id);
      }
      setStatus("Captured take region with 5 ms edge fades.");
    } catch(error) {setStatus("Comp failed: "+String(error));}
  }

  function handleApplyDeliveryPreset(targetValue: string) {
    if (!targetValue) {
      setMastering(m => ({ ...m, masterLimiter: false }));
      setStatus("Delivery normalization off. Mix levels preserved.");
      return;
    }
    setBypassAll(false);
    const targetLufs = Number(targetValue);
    const ceiling = targetLufs <= -20 ? -2.0 : targetLufs <= -15 ? -1.0 : -1.0;
    setMastering(m => ({ ...m, targetLufs, limiterCeilingDb: ceiling, masterLimiter: true }));
    const label = targetLufs <= -20 ? "Broadcast (−23 LUFS)" : targetLufs <= -15 ? "Podcast (−16 LUFS)" : "YouTube 4K Cinema (−14 LUFS)";
    setStatus(`Delivery preset set: ${label} · limiter enabled`);
  }

  function handleLoadDemoSession() {
    try {
      const ctx = getAudioContext();
      const stems = createSynthesizedDemoStems(ctx);
      pushTrackHistory();
      const newTracks: DawTrack[] = stems.map(stem => ({
        id: crypto.randomUUID(),
        name: stem.name,
        group: stem.group,
        buffer: stem.buffer,
        originalBuffer: stem.buffer,
        volume: stem.volume,
        pan: 0,
        mono: stem.buffer.numberOfChannels === 1,
        muted: false,
        solo: false,
        frozen: false,
        trimStart: 0,
        trimEnd: stem.buffer.duration,
        offset: 0,
        crossfadeSec: 0,
        clipGainDb: 0,
        fadeInSec: 0,
        fadeOutSec: 0.25,
        peaks: computePeaks(stem.buffer)
      }));
      setTracks(newTracks);
      setActiveTrackId(newTracks[0]?.id ?? "");
      setArrangementMarkers([
        { id: crypto.randomUUID(), name: "Verse", time: 0 },
        { id: crypto.randomUUID(), name: "Chorus", time: 6 }
      ]);
      setStatus("Loaded 5-track synthesized demo session (Lead Vocal, Guitar, Piano, Bass, Drums).");
    } catch (err) {
      setStatus(`Could not load demo session: ${err instanceof Error ? err.message : "Audio error"}`);
    }
  }

  const dawMenus: Array<{ id: string; label: string; items: Array<{ label: string; hint?: string; onClick: () => void; disabled?: boolean }> }> = [
    {
      id: "file",
      label: "File",
      items: [
        { label: "Import Audio File…", hint: "WAV/MP3/FLAC", onClick: () => { setOpenMenu(null); fileInputRef.current?.click(); } },
        { label: "Load 5-Track Demo Session", hint: "Synth", onClick: () => { setOpenMenu(null); handleLoadDemoSession(); } },
        { label: "Add Selected Project Media", disabled: loadingAsset || !selectedAssetId, onClick: () => { setOpenMenu(null); void handleLoadProjectAsset(); } },
        { label: "Export Master WAV…", disabled: tracks.length === 0 || exporting, onClick: () => { setOpenMenu(null); exportDialog.current?.showModal(); } },
        { label: "Batch Stem Export…", onClick: () => openTool("editing") },
        { label: "Save Master to Project", disabled: tracks.length === 0 || savingToProject, onClick: () => { setOpenMenu(null); void handleSaveMasterToProject(); } }
      ]
    },
    {
      id: "edit",
      label: "Edit",
      items: [
        { label: "Undo", hint: "Ctrl Z", onClick: () => { setOpenMenu(null); handleUndoTracks(); } },
        { label: "Redo", hint: "Ctrl Y", disabled: redoStack.length === 0, onClick: () => { setOpenMenu(null); handleRedoTracks(); } },
        { label: "Split Active Track at Playhead", hint: keys.s.toUpperCase(), disabled: !activeTrack, onClick: () => { setOpenMenu(null); handleSplitActiveTrack(); } },
        { label: "Normalize Active Track to −1 dB", disabled: !activeTrack, onClick: () => { setOpenMenu(null); if (activeTrack) handleNormalizeTrack(activeTrack); } },
        { label: "Duplicate Active Track", disabled: !activeTrack, onClick: () => { setOpenMenu(null); if (activeTrack) handleDuplicateTrack(activeTrack); } },
        { label: activeTrack?.frozen ? "Unfreeze track" : "Freeze / Render Track DSP", disabled: !activeTrack, onClick: () => { setOpenMenu(null); if (activeTrack) void handleFreezeTrack(activeTrack); } },
        { label: "Delete Active Track", disabled: !activeTrack, onClick: () => { setOpenMenu(null); if (activeTrack) deleteClip(activeTrack); } },
        { label: bypassAll ? "Enable master FX" : "Bypass master FX", onClick: () => { setOpenMenu(null); setBypassAll(b => !b); } },
        { label: "Reset All FX & EQ to Flat", onClick: () => { setOpenMenu(null); handleResetAllEffects(); } }
      ]
    },
    {
      id: "view",
      label: "View",
      items: [
        { label: showInspector ? "Hide FX & Spectrum Inspector" : "Show FX & Spectrum Inspector", onClick: () => { setOpenMenu(null); setShowInspector(v => !v); } },
        { label: "Mixer & Dual-Deck DJ", onClick: () => openTool("mixing") },
        { label: "Parametric EQ & RTA", onClick: () => openTool("processing", "eq") },
        { label: "Dynamics & Vocal Cleanup", onClick: () => openTool("processing", "dynamics") },
        { label: "Vocal Auto-Tune DSP", onClick: () => openTool("processing", "pitch") },
        { label: "FX Rack & 3D Spatial", onClick: () => openTool("processing", "fx") },
        { label: "50-Plugin Chain", onClick: () => openTool("plugins") },
        { label: "Master Bus & Delivery", onClick: () => openTool("mastering", "master") },
        { label: "Comp & Edit Workstation", onClick: () => openTool("editing") },
        { label: "Mix Analysis & Autopilot", onClick: () => openTool("analysis") }
      ]
    },
    {
      id: "insert",
      label: "Insert",
      items: [
        { label: "Audio Track from File…", onClick: () => { setOpenMenu(null); fileInputRef.current?.click(); } },
        { label: "Record New Microphone Take", onClick: () => { setOpenMenu(null); void handleToggleMicRecording(); } },
        { label: "Marker at Playhead", onClick: () => { setOpenMenu(null); setArrangementMarkers(v => [...v, { id: crypto.randomUUID(), name: markerName.trim() || `M${v.length + 1}`, time: playhead }].sort((a, b) => a.time - b.time)); } }
      ]
    },
    {
      id: "track",
      label: "Track",
      items: [
        { label: activeTrack?.muted ? "Unmute Active Track" : "Mute Active Track", disabled: !activeTrack, onClick: () => { setOpenMenu(null); if (activeTrack) updateTrack(activeTrack.id, { muted: !activeTrack.muted }); } },
        { label: activeTrack?.solo ? "Unsolo Active Track" : "Solo Active Track", disabled: !activeTrack, onClick: () => { setOpenMenu(null); if (activeTrack) updateTrack(activeTrack.id, { solo: !activeTrack.solo }); } },
        { label: activeTrack?.mono ? "Switch Track to Stereo" : "Switch Track to Mono", disabled: !activeTrack, onClick: () => { setOpenMenu(null); if (activeTrack) updateTrack(activeTrack.id, { mono: !activeTrack.mono }); } },
        { label: "Track Inserts & Routing…", onClick: () => openTool("editing") }
      ]
    },
    {
      id: "options",
      label: "Options",
      items: [
        { label: gridSnap ? "Disable Grid Snap" : "Enable Grid Snap", onClick: () => { setOpenMenu(null); setGridSnap(v => !v); } },
        { label: loopEnabled ? "Disable Loop Playback" : "Enable Loop Playback", onClick: () => { setOpenMenu(null); setLoopEnabled(v => !v); } },
        { label: metronomeOn ? "Mute Metronome Click" : "Enable Metronome Click", onClick: () => { setOpenMenu(null); setMetronomeOn(v => !v); } },
        { label: punchToRange ? "Disable punch to range" : "Punch recording to selected range", disabled: recordingMic || (!loopRange && !punchToRange), onClick:()=>{setOpenMenu(null);setPunchToRange(v=>!v);setStatus(punchToRange?"Range punch disabled.":"Recording will start and stop at the selected range.");} },
        { label: "Clear Loop Range", disabled: !loopRange, onClick: () => { setOpenMenu(null); setPunchToRange(false); setLoopRange(null); } }
      ]
    },
    {
      id: "actions",
      label: "Actions",
      items: [
        { label: "Open Capture & Live Input Console", onClick: () => openTool("recording") },
        { label: "Open 50-Plugin Rack", onClick: () => openTool("plugins") },
        { label: "Open Signal Path Autopilot", onClick: () => openTool("analysis") },
        { label: "Open Master Limiter & Export", onClick: () => openTool("mastering", "master") }
      ]
    },
    {
      id: "help",
      label: "Help",
      items: [
        { label: "Shortcuts: Space=Play · L=Loop · M=Marker · S=Split", onClick: () => setOpenMenu(null) },
        { label: "Tip: Click FX or Plugins (50) for full DSP rack", onClick: () => setOpenMenu(null) },
        { label: "Tip: Double-click ruler to jump to start", onClick: () => { setOpenMenu(null); seekToPlayhead(0); } }
      ]
    }
  ];

  const activeDockKey = !drawerOpen
    ? ""
    : dockView === "editor"
      ? "editor"
      : activeWorkspace === "recording"
        ? "capture"
        : activeWorkspace === "mixing"
          ? "mixer"
          : activeWorkspace === "plugins"
            ? "plugins"
            : activeWorkspace === "editing"
              ? "comp"
              : activeWorkspace === "analysis"
                ? "analysis"
                : activeWorkspace === "mastering" || rackTab === "master"
                  ? "master"
                  : rackTab === "dynamics"
                    ? "dyn"
                    : rackTab === "pitch"
                      ? "tune"
                      : rackTab === "fx"
                        ? "fx"
                        : "eq";

  const dockTabs: Array<{ id: string; label: string; onClick: () => void }> = [
    {
      id: "editor",
      label: "Editor",
      onClick: () => {
        if (drawerOpen && dockView === "editor") {
          setDrawerOpen(false);
          setDockExpanded(false);
        } else {
          setDockView("editor");
          setDrawerOpen(true);
        }
      }
    },
    { id: "capture", label: "Capture", onClick: () => openTool("recording", undefined, true) },
    { id: "mixer", label: "Mixer", onClick: () => openTool("mixing", undefined, true) },
    { id: "eq", label: "EQ", onClick: () => openTool("processing", "eq", true) },
    { id: "dyn", label: "Dyn", onClick: () => openTool("processing", "dynamics", true) },
    { id: "tune", label: "Tune", onClick: () => openTool("processing", "pitch", true) },
    { id: "fx", label: "FX", onClick: () => openTool("processing", "fx", true) },
    { id: "plugins", label: "Plugins (50)", onClick: () => openTool("plugins", undefined, true) },
    { id: "master", label: "Master", onClick: () => openTool("mastering", "master", true) },
    { id: "comp", label: "Comp", onClick: () => openTool("editing", undefined, true) },
    { id: "analysis", label: "Analysis", onClick: () => openTool("analysis", undefined, true) }
  ];

  function handleMode(next: StudioMode) {
    setStudioMode(next);
    if (next === "record") openTool("recording");
    else if (next === "mix") openTool("mixing");
    else if (next === "master") openTool("mastering", "master");
    else { setDockView("editor"); setDrawerOpen(true); }
  }

  async function handleCloudSave() {
    if (!cloudProjectId) return;
    setCloudBusy(true);
    setStatus("Saving session to your project…");
    try {
      const payload = buildWorkspacePayload();
      if(missing.length) throw Error("Relink missing tracks before saving a complete revision.");
      const savedTracks=tracks.map(t=>({
        ...payload.savedTracks.find(saved=>saved.trackId===t.id),
        trackId:t.id,laneKey:t.laneKey,frozen:t.frozen,color:t.color,speaker:t.speaker,inverted:t.inverted,thaw:t.thaw,
        assetId:t.assetId,localAudioKey:t.localAudioKey,name:t.name,group:t.group,volume:t.volume,pan:t.pan,mono:t.mono,
        muted:t.muted,solo:t.solo,trimStart:t.trimStart,trimEnd:t.trimEnd,offset:t.offset,crossfadeSec:t.crossfadeSec,
        clipGainDb:t.clipGainDb,fadeInSec:t.fadeInSec,fadeOutSec:t.fadeOutSec
      }));
      await saveCloudSession(createClient(), cloudProjectId, { ...payload, savedTracks }, saved => {
        const track = tracks.find(t => t.id === saved.trackId);
        return track ? audioBufferToPcmWav(track.buffer, 32) : null;
      }, async saved=> saved.thaw?await loadLocalAudioBlob(saved.thaw.key):null);
      setStatus("Session saved to your project.");
    } catch (err) {
      setStatus(`Cloud save failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setCloudBusy(false);
    }
  }

  async function handleCloudOpen(revisionId?:string) {
    if (!cloudProjectId) return;
    if (tracks.length > 0 && !window.confirm("Replace the session on screen with the saved one?")) return;
    setCloudBusy(true);
    setStatus("Opening saved session…");
    try {
      const saved = await loadCloudSession<SavedWorkspace>(createClient(), cloudProjectId, saveLocalAudioBlob, revisionId);
      stopPlayback();
      if (tracks.length > 0) pushTrackHistory();
      applyWorkspace(saved);
    } catch (err) {
      setStatus(`Could not open: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setCloudBusy(false);
    }
  }

  useEffect(() => {
    const next = modeForDockKey(activeDockKey);
    if (next) setStudioMode(next);
  }, [activeDockKey]);

  const chainItems = [
    { label: "Low cut", active: !eqBypass && !bypassAll && eqBands.some(b => b.type === "highpass" && b.freq > 25), onClick: () => openTool("processing", "eq") },
    { label: "Parametric EQ", active: !eqBypass && !bypassAll && eqBands.some(b => Math.abs(b.gain) > 0.1), onClick: () => openTool("processing", "eq") },
    { label: "Compressor", active: !bypassAll && dynamics.compEnabled, onClick: () => openTool("processing", "dynamics") },
    { label: "Drive", active: !bypassAll && fxRack.some(s => s.enabled && (s.type === "saturation" || s.type === "distortion")), onClick: () => openTool("processing", "fx") },
    { label: "Reverb", active: !bypassAll && fxRack.some(s => s.enabled && s.type === "reverb"), onClick: () => openTool("processing", "fx") },
    { label: "Delay", active: !bypassAll && fxRack.some(s => s.enabled && (s.type === "delay" || s.type === "echo")), onClick: () => openTool("processing", "fx") }
  ];

  const fmtMeter = (v: number) => (!playing || !Number.isFinite(v) || v <= -70 ? "-inf" : v.toFixed(1));
  const activeLevels = activeTrack ? (trackLevels[activeTrack.id] ?? { left: 0, right: 0 }) : null;
  const masterLeftDb = activeLevels && activeLevels.left > 0 ? 20 * Math.log10(activeLevels.left) : liveMetrics.peakDb;
  const masterRightDb = activeLevels && activeLevels.right > 0 ? 20 * Math.log10(activeLevels.right) : liveMetrics.peakDb;

  return (
    <div
      className="audio-workstation studio-desktop"
      onDragOver={e => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDraggingFiles(true);
      }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDraggingFiles(false); }}
      onDrop={e => {
        e.preventDefault();
        setDraggingFiles(false);
        void importFiles(Array.from(e.dataTransfer.files));
      }}
      onClick={() => { if (openMenu) setOpenMenu(null); }}
    >
      {restoring && <div className="studio-drop restoring">Restoring session…</div>}
      {draggingFiles && <div className="studio-drop">Drop files to add tracks</div>}
      {engineering && <EngineeringDesk
        keys={keys} changeKeys={next=>{localStorage.setItem("drix_studio_keys",JSON.stringify(next));setKeys(next);}}
        track={activeTrack} tracks={tracks} select={setActiveTrackId} close={()=>{stopPlayback();setEngineering(false);}}
        context={getAudioContext} rate={exportSampleRate} depth={exportBitDepth} duration={totalDuration}
        lanes={trackAutomation} routes={trackRouting} buses={groupBusSettings}
        time={playhead} playing={playing} play={()=>void handleTogglePlay()}
        patch={(id,change)=>{pushTrackHistory();updateTrack(id,change);}}
        route={(id,bus)=>setTrackRouting(prev=>({...prev,[id]:bus}))}
        bus={(id,setting)=>setGroupBusSettings(prev=>({...prev,[id]:setting}))}
        automate={(id,lanes)=>setTrackAutomation(prev=>({...prev,[id]:lanes}))}
        render={renderOfflinePcm}
        split={t=>{if(activeTrack)handleSplitTrackAtTime(activeTrack,t);setEngineering(false);}}
        commit={async buffer=>{
          if(!activeTrack)throw Error("Select a clip first.");
          const localAudioKey=await saveFloatSource(buffer);
          const trimEnd=Math.min(buffer.duration,activeTrack.trimEnd+(buffer.duration-activeTrack.buffer.duration));
          pushTrackHistory();updateTrack(activeTrack.id,{localAudioKey,assetId:undefined,buffer,trimEnd,peaks:computePeaks(buffer)});
        }}
        workspaceKey={workspaceKey}
        legacyWorkspaceKey={WORKSPACE_STATE_KEY}
        session={buildWorkspacePayload}
        restore={json=>{
          const saved=JSON.parse(json) as SavedWorkspace;
          if(!Array.isArray(saved?.savedTracks)) throw Error("Invalid session.");
          setEngineering(false);setUndoStack([]);setRedoStack([]);setHistoryEpoch(e=>e+1);applyWorkspace(saved);
        }}
        missing={missing.map(t=>t.name??"Unnamed clip")}
        relink={async(i,file)=>{
          const old=missing[i],buffer=await decodeStudioAudio(getAudioContext(),await file.arrayBuffer());
          if(buffer.duration+.001<old.trimEnd) throw Error("The replacement is shorter than the saved region.");
          const localAudioKey=crypto.randomUUID();
          await saveLocalAudioBlob(localAudioKey,file);
          const id=old.trackId??crypto.randomUUID();
          setTracks(prev=>[...prev,{...old,id,name:old.name??file.name,assetId:undefined,localAudioKey,buffer,originalBuffer:buffer,
            peaks:computePeaks(buffer),frozen:!!old.frozen,clipGainDb:old.clipGainDb??0,fadeInSec:old.fadeInSec??0,fadeOutSec:old.fadeOutSec??0}]);
          setMissing(prev=>prev.filter((_,n)=>n!==i));setActiveTrackId(id);
        }}
        recover={async(wav,offset)=>{
          const buffer=await decodeStudioAudio(getAudioContext(),wav);
          pushTrackHistory();await appendPersistentLocalBuffer("Recovered take",buffer,"Vocals",undefined,offset);
        }}
      />}
      <StudioModeBar
        mode={studioMode}
        mixer={<DetachedMixer tracks={tracks} levels={trackLevels} change={updateTrack} time={playhead}
          playing={playing} play={()=>{if(!engineering&&!restoring)void handleTogglePlay();}}/>}
        onEngineering={()=>{if(recordingMic||restoring||exporting){setStatus("Finish recording, restoration or export first.");return;}stopPlayback();setEngineering(true);}}
        onMode={handleMode}
        onExport={() => exportDialog.current?.showModal()}
        canExport={!!tracks.length && !exporting && !savingToProject}
        onError={setStatus}
        projects={projects}
        projectId={cloudProjectId}
        onProject={setCloudProjectId}
        busy={cloudBusy}
        onSave={() => void handleCloudSave()}
        onOpen={() => void handleCloudOpen()}
        onVersions={async()=>{if(!cloudProjectId)return [];return listCloudRevisions(createClient(),cloudProjectId);}}
        onOpenRevision={id=>void handleCloudOpen(id)}
      />
      <dialog ref={exportDialog} aria-labelledby="render-title" className="render-sheet">
        <form method="dialog">
          <div className="render-title"><AudioLines size={24}/><h2 id="render-title">Export master</h2>
            <button aria-label="Close export" className="ml-auto">✕</button>
          </div>
          <p>Stereo WAV · {formatTimeMs(totalDuration)} timeline · {bypassAll ? "Master FX bypassed" : mastering.masterLimiter ? `${mastering.targetLufs} LUFS target` : "Original mix level"}</p>
          <div className="grid grid-cols-2 gap-3">
            <label>Sample rate<select value={exportSampleRate} onChange={e => setExportSampleRate(Number(e.target.value) as ExportSampleRate)}>
              {[44100,48000,96000].map(rate => <option key={rate} value={rate}>{rate / 1000} kHz</option>)}
            </select></label>
            <label>Bit depth<select value={exportBitDepth} onChange={e => setExportBitDepth(Number(e.target.value) as WavBitDepth)}>
              {[16,24,32].map(depth => <option key={depth} value={depth}>{depth}-bit {depth === 32 ? "Float" : "PCM"}</option>)}
            </select></label>
          </div>
          {cloudProjectId && <button className="render-project" onClick={() => void handleSaveMasterToProject()}>Save to {projects.find(p => p.id === cloudProjectId)?.name ?? "project"}</button>}
          <button className="studio-export" onClick={() => void handleExportWav()}><Download size={16}/> Download WAV</button>
        </form>
      </dialog>
      {/* Hidden global audio importer */}
      <input
        multiple
        ref={fileInputRef}
        type="file"
        accept="audio/*,video/*"
        className="hidden"
        onChange={e => {
          void importFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      {/* 1. CLASSIC DESKTOP MENU BAR */}
      <div
        className="studio-menus relative z-40 flex h-[28px] shrink-0 items-center gap-0.5 border-b border-white/[0.09] bg-white/[0.03] px-2.5 text-[11px] backdrop-blur-md"
        onClick={e => e.stopPropagation()}
      >
        {dawMenus.map(menu => {
          const isOpen = openMenu === menu.id;
          return (
            <div key={menu.id} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(isOpen ? null : menu.id)}
                className={`h-[22px] rounded-[6px] px-2 text-[11px] font-semibold transition cursor-pointer ${
                  isOpen ? "bg-[#ff375f]/25 text-[#ffd5dd]" : "text-[#d4d4d8] hover:bg-white/[0.09] hover:text-white"
                }`}
              >
                {menu.label}
              </button>
              {isOpen && (
                <div className="absolute left-0 top-[24px] z-50 min-w-[230px] rounded-[12px] border border-white/[0.14] bg-[#1e1b20]/95 p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.75)] backdrop-blur-md">
                  {menu.items.map(item => (
                    <button
                      key={item.label}
                      type="button"
                      disabled={item.disabled}
                      onClick={item.onClick}
                      className="flex w-full items-center justify-between gap-3 rounded-[7px] px-2.5 py-1.5 text-left text-[11px] text-[#f5f5f7] hover:bg-[#3a101b] hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <span className="truncate">{item.label}</span>
                      {item.hint && <span className="shrink-0 font-mono text-[9px] text-[#a1a1a8]">{item.hint}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <span className={`ml-auto font-mono text-[10.5px] ${recordingMic ? "text-[#ff6b81]" : playing ? "text-[#63e884]" : "text-[#a1a1a8]"}`}>
          [{reaperDeviceBadge}]
        </span>
      </div>

      {/* 2. UNIFIED GLASS ACTION & DOCK-TAB TOOLBAR */}
      <div className="studio-actions flex min-h-[40px] shrink-0 items-center gap-1.5 overflow-x-auto border-b border-white/[0.09] bg-white/[0.025] px-2.5 py-1 backdrop-blur-md">
        {/* Import / Media / Export */}
        <div className="inline-flex shrink-0 items-center gap-[3px] rounded-[10px] border border-white/[0.08] bg-black/25 p-[2px]">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-[26px] items-center gap-1 rounded-[7px] px-2 text-[11px] font-semibold text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#ff6b81]" /> Import
          </button>
          {assets.length > 0 && (
            <>
              <select
                aria-label="Project media"
                value={selectedAssetId}
                onChange={e => setSelectedAssetId(e.target.value)}
                className="h-[26px] max-w-[144px] rounded-[7px] border border-white/[0.08] bg-white/[0.05] px-1.5 text-[10.5px] text-[#f5f5f7] outline-none"
              >
                {assets.map(a => (
                  <option key={a.id} value={a.id} className="bg-[#1c1a1d]">{a.projectName} · {a.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void handleLoadProjectAsset()}
                disabled={loadingAsset || !selectedAssetId}
                title="Add selected project media as track"
                className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] text-[#f5f5f7] hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <select
            aria-label="Delivery preset"
            value={mastering.masterLimiter && !bypassAll ? String(mastering.targetLufs) : ""}
            onChange={e => handleApplyDeliveryPreset(e.target.value)}
            className="h-[26px] max-w-[138px] rounded-[7px] border border-white/[0.08] bg-white/[0.05] px-1.5 text-[10.5px] text-[#f5f5f7] outline-none"
          >
            <option value="" className="bg-[#1c1a1d]">Mix level</option>
            {![-14, -16, -23].includes(mastering.targetLufs) && <option value={mastering.targetLufs}>Custom ({mastering.targetLufs} LUFS)</option>}
            <option value="-14" className="bg-[#1c1a1d]">YouTube 4K (−14)</option>
            <option value="-16" className="bg-[#1c1a1d]">Podcast (−16)</option>
            <option value="-23" className="bg-[#1c1a1d]">Broadcast (−23)</option>
          </select>

        </div>

        {/* Edit Tools */}
        <div className="inline-flex shrink-0 items-center gap-[2px] rounded-[10px] border border-white/[0.08] bg-black/25 p-[2px]">
          <button
            type="button"
            onClick={() => {
              setTimelineTool(t => (t === "cut" ? "select" : "cut"));
              setCutPreview(null);
            }}
            title={timelineTool === "cut" ? "Cut / Blade tool active (press V for Move)" : "Cut / Blade tool — click any clip to slice (C)"}
            className={`inline-flex h-[26px] items-center gap-1 rounded-[7px] px-2 text-[10px] font-semibold cursor-pointer ${
              timelineTool === "cut"
                ? "border border-[#ff375f]/60 bg-[#ff375f]/30 text-white"
                : "text-[#e4e4e7] hover:bg-white/[0.12]"
            }`}
          >
            <Scissors className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{timelineTool === "cut" ? "CUT" : "Cut"}</span>
          </button>
          <button
            type="button"
            onClick={handleSplitActiveTrack}
            disabled={!activeTrack}
            title="Split selected clip at playhead (S)"
            className="inline-flex h-[26px] items-center rounded-[7px] px-1.5 font-mono text-[9.5px] font-semibold text-[#e4e4e7] hover:bg-white/[0.12] disabled:opacity-35 cursor-pointer"
          >
            S
          </button>
          <button type="button" onClick={() => activeTrack && handleDuplicateTrack(activeTrack)} disabled={!activeTrack} title="Duplicate track" className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] text-[#e4e4e7] hover:bg-white/[0.12] disabled:opacity-35 cursor-pointer"><Copy className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => activeTrack && void handleFreezeTrack(activeTrack)} disabled={!activeTrack || (activeTrack.frozen && !activeTrack.thaw)} title={activeTrack?.frozen ? "Unfreeze track" : "Freeze track with FX"} className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] text-[#e4e4e7] hover:bg-white/[0.12] disabled:opacity-35 cursor-pointer"><Snowflake className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => activeTrack && deleteClip(activeTrack)} disabled={!activeTrack} title="Delete track" className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] text-[#a1a1a8] hover:bg-white/[0.12] hover:text-[#ff453a] disabled:opacity-35 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
          <button
            type="button"
            onClick={() => setGridSnap(v => !v)}
            className={`inline-flex h-[26px] items-center rounded-[7px] px-2 font-mono text-[9.5px] font-semibold cursor-pointer ${
              gridSnap ? "border border-[#30d158]/40 bg-[#30d158]/15 text-[#63e884]" : "text-[#a1a1a8] hover:bg-white/[0.10]"
            }`}
          >
            SNAP
          </button>
          <button type="button" onClick={handleUndoTracks} title="Undo (Ctrl+Z)" className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] text-[#e4e4e7] hover:bg-white/[0.12] disabled:opacity-35 cursor-pointer"><Undo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleRedoTracks} disabled={redoStack.length === 0} title="Redo (Ctrl+Y)" className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] text-[#e4e4e7] hover:bg-white/[0.12] disabled:opacity-35 cursor-pointer"><Redo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleResetAllEffects} title="Reset FX to dry" className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] text-[#a1a1a8] hover:bg-white/[0.12] hover:text-white cursor-pointer"><RotateCcw className="h-3.5 w-3.5" /></button>
        </div>

        {/* 11 Dock Tabs (matches Audio Engineering Studio prototype 1:1) */}
        <div className="inline-flex shrink-0 items-center gap-[2px] rounded-[10px] border border-white/[0.08] bg-black/25 p-[2px]" role="tablist" aria-label="Studio dock tabs">
          {dockTabs.filter(t => MODE_TABS[studioMode].includes(t.id)).map(t => {
            const active = activeDockKey === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={t.onClick}
                className={`inline-flex h-[26px] items-center rounded-[7px] px-2 text-[11px] font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "border border-white/[0.14] bg-gradient-to-b from-white/[0.18] to-white/[0.10] text-white"
                    : "text-[#d4d4d8] hover:bg-white/[0.09] hover:text-white"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <span className="flex-1" />

        {/* Right FX & Meters toggles */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBypassAll(b => !b)}
            title="Toggle master effects (B)"
            aria-pressed={!bypassAll}
            className={`inline-flex h-[28px] items-center gap-1 rounded-[8px] border px-2.5 text-[11px] font-medium cursor-pointer ${
              bypassAll
                ? "border-[#ff375f]/50 bg-[#ff375f]/20 text-[#ffd5dd]"
                : "border-[#30d158]/40 bg-[#30d158]/15 text-[#63e884]"
            }`}
          >
            <Power className="h-3 w-3" /> {bypassAll ? "FX off" : "FX"}
          </button>
          <button
            type="button"
            onClick={() => setShowInspector(v => !v)}
            className={`inline-flex h-[28px] items-center gap-1 rounded-[8px] border px-2.5 text-[11px] font-medium cursor-pointer ${
              showInspector
                ? "border-[#ff375f]/50 bg-[#ff375f]/20 text-[#ffd5dd]"
                : "border-white/[0.10] bg-white/[0.05] text-[#f5f5f7] hover:bg-white/[0.12]"
            }`}
          >
            {showInspector ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
            <span>Meters</span>
          </button>
        </div>
      </div>

      {/* 3. WORK AREA: TIMELINE + BOTTOM DOCK | RIGHT LED VU METERS RACK */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left/Center Column: TCP + Timeline + Dock */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Unified scrollable TCP + Lanes Grid */}
          <div className="studio-arrange min-h-0 flex-1 overflow-auto">
            <div
              className="relative"
              style={{
                minWidth: timelineZoom > 100 ? `${372 + Math.round((timelineZoom / 100) * 940)}px` : "max(100%, 710px)"
              }}
            >
              {/* Sticky Overview + Dual-Line Ruler */}
              <div className="sticky top-0 z-30 grid h-[38px] grid-cols-[372px_minmax(0,1fr)] border-b border-white/[0.10] bg-[#121014]">
                <div className="sticky left-0 z-40 flex items-center gap-2 border-r border-white/[0.10] bg-[#151218] px-2">
                  <div
                    onClick={e => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      seekFromPointer(e.clientX, rect, true);
                    }}
                    title="Click to seek session overview"
                    className="relative h-[24px] flex-1 cursor-ew-resize overflow-hidden rounded-[5px] border border-white/[0.10] bg-[#09080a]"
                  >
                    <OverviewWaveformCanvas tracks={overviewTracks} duration={timelineDuration} />
                    <span className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-[#4fd1c5]" style={{ left: `${playheadPct}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-[24px] shrink-0 rounded-[7px] border border-white/[0.12] bg-white/[0.08] px-2.5 text-[11px] font-medium text-white hover:bg-white/[0.16] cursor-pointer"
                  >
                    + Track
                  </button>
                </div>

                {/* Right Dual-Line Ruler */}
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Seek timeline ruler"
                  aria-orientation="horizontal"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(timelineDuration)}
                  aria-valuenow={Math.round(playhead)}
                  aria-valuetext={formatTimeMs(playhead)}
                  onDoubleClick={() => seekToPlayhead(0)}
                  onPointerDown={e => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                    rulerDragRef.current = { startSec: frac * timelineDuration, startX: e.clientX, dragging: false };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={e => {
                    const drag = rulerDragRef.current;
                    if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    if (Math.abs(e.clientX - drag.startX) > 6) {
                      drag.dragging = true;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                      const curSec = frac * timelineDuration;
                      setLoopRange({ start: Math.min(drag.startSec, curSec), end: Math.max(drag.startSec, curSec) });
                      setLoopEnabled(true);
                    }
                  }}
                  onPointerUp={e => {
                    const drag = rulerDragRef.current;
                    if (drag && !drag.dragging) {
                      seekFromPointer(e.clientX, e.currentTarget.getBoundingClientRect(), true);
                    }
                    rulerDragRef.current = null;
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                  onPointerCancel={e => {
                    pendingSeekTimeRef.current = null;
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                  className="relative h-full touch-none cursor-ew-resize select-none bg-[#171519]"
                  style={{
                    backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,0.16) 0 1px, transparent 1px ${barPct}%), repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 1px, transparent 1px ${beatPct}%)`
                  }}
                >
                  {barTicks.map(tick => (
                    <div
                      key={tick.bar}
                      style={{ left: `${tick.pct}%` }}
                      className="pointer-events-none absolute top-0 bottom-0 flex flex-col justify-center border-l border-white/[0.18] pl-1 leading-[1.15]"
                    >
                      <span className="font-mono text-[10px] font-semibold text-[#e8e6ea] tabular-nums">{tick.bar}.1</span>
                      <span className="font-mono text-[9px] text-[#8b8891] tabular-nums">{formatTimeMs(tick.timeSec)}</span>
                    </div>
                  ))}
                  {loopRange && loopRange.end > loopRange.start && (
                    <span
                      className="pointer-events-none absolute top-0 h-[4px] bg-[#4fd1c5]"
                      style={{
                        left: `${(loopRange.start / timelineDuration) * 100}%`,
                        width: `${((loopRange.end - loopRange.start) / timelineDuration) * 100}%`
                      }}
                    />
                  )}
                  {arrangementMarkers.map(m => {
                    const mPct = timelineDuration > 0 ? Math.max(0, Math.min(100, (m.time / timelineDuration) * 100)) : 0;
                    return (
                      <div key={m.id} style={{ left: `${mPct}%` }} className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-[#f59e0b]">
                        <span className="absolute left-0 top-0 whitespace-nowrap rounded-r bg-[#f59e0b] px-1 text-[8px] font-bold text-[#160f00]">
                          {m.name}
                        </span>
                      </div>
                    );
                  })}
                  <span
                    className="pointer-events-none absolute inset-y-0 z-10 w-[1.5px] -translate-x-1/2 bg-[#f5f5f7]"
                    style={{ left: `${playheadPct}%` }}
                  >
                    <span className="absolute -left-[5.5px] top-[24px] h-0 w-0 border-l-[6px] border-r-[6px] border-t-[13px] border-l-transparent border-r-transparent border-t-[#f5f5f7]" />
                  </span>
                </div>
              </div>

              {/* Track Rows (grouped by laneKey so split clips stay side-by-side on the SAME row) */}
              <div className="relative">
                {Array.from({ length: displayRowCount }, (_, idx) => {
                  const laneGroup = laneGroups[idx];
                  const laneClips = laneGroup ? laneGroup.clips : [];
                  const track = laneClips.find(c => c.id === activeTrack?.id) ?? laneClips[0];
                  const col = track?.color ?? TRACK_ACCENT_COLORS[idx % TRACK_ACCENT_COLORS.length];
                  const waveCol = track?.color ?? TRACK_WAVE_COLORS[idx % TRACK_WAVE_COLORS.length];
                  const isSelected = laneClips.length > 0
                    ? laneClips.some(c => c.id === activeTrack?.id)
                    : idx === 0 && tracks.length === 0;
                  const isArmed = Boolean(track && armedTrackIds[track.id]);
                  const isMonitored = Boolean(track && monitoredTrackIds[track.id]);
                  const levels = track ? (trackLevels[track.id] ?? { left: 0, right: 0 }) : { left: 0, right: 0 };
                  const gainDb = track ? (track.volume > 0 ? `${(20 * Math.log10(track.volume)).toFixed(1)}` : "-∞") : "0.0";

                  return (
                    <div
                      key={laneGroup ? laneGroup.key : `slot-${idx}`}
                      className={`grid grid-cols-[372px_minmax(0,1fr)] border-b border-black/50 ${isSelected || isArmed ? "h-[78px]" : "h-[54px]"}`}
                    >
                      {/* LEFT: Glass Track Header */}
                      <div
                        onClick={() => track && setActiveTrackId(track.id)}
                        className={`sticky left-0 z-20 flex h-full items-stretch border-r border-white/[0.08] transition ${
                          isSelected ? "bg-[#ff375f]/[0.12]" : "bg-white/[0.03]"
                        } ${track ? "cursor-pointer" : "opacity-90"}`}
                      >
                        <div
                          style={{ backgroundColor: col }}
                          className="grid w-[22px] shrink-0 place-items-center text-[11px] font-semibold text-white shadow-[inset_-1px_0_rgba(0,0,0,0.4),inset_0_1px_rgba(255,255,255,0.2)]"
                        >
                          {idx + 1}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-1.5">
                          <div className="flex items-center gap-[3px]">
                            <button
                              type="button"
                              aria-label={track ? `Arm ${track.name}` : `Record track ${idx + 1}`}
                              onClick={e => {
                                e.stopPropagation();
                                if (!track) {
                                  void handleToggleMicRecording();
                                  return;
                                }
                                setArmedTrackIds(prev => ({ ...prev, [track.id]: !prev[track.id] }));
                              }}
                              className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border cursor-pointer ${
                                (isArmed && track) || (recordingMic && isSelected)
                                  ? "animate-pulse border-[#ff375f] bg-[#ff375f] text-white"
                                  : "border-white/[0.14] bg-white/[0.06] text-[#ff453a] hover:bg-white/[0.14]"
                              }`}
                            >
                              <span className="h-[9px] w-[9px] rounded-full bg-current" />
                            </button>

                            <button
                              type="button"
                              disabled={!track}
                              aria-label={track ? `Listen to ${track.name}` : `Listen track ${idx + 1}`}
                              onClick={e => {
                                e.stopPropagation();
                                if (track) setMonitoredTrackIds(prev => ({ ...prev, [track.id]: !prev[track.id] }));
                              }}
                              className={`grid h-[20px] w-[20px] shrink-0 place-items-center rounded-[6px] border cursor-pointer disabled:opacity-40 ${
                                isMonitored
                                  ? "border-[#ff375f]/60 bg-[#ff375f]/25 text-[#ffd5dd]"
                                  : "border-white/[0.10] bg-white/[0.06] text-[#e4e4e7] hover:bg-white/[0.14]"
                              }`}
                            >
                              <Headphones className="h-3 w-3" />
                            </button>

                            {track ? (
                              <input
                                type="text"
                                aria-label={`Track name ${idx + 1}`}
                                value={track.name}
                                onClick={e => e.stopPropagation()}
                                onChange={e => updateTrack(track.id, { name: e.target.value })}
                                className="h-[22px] w-[76px] shrink-0 rounded-[6px] border border-white/[0.10] bg-white/[0.06] px-1.5 text-[10.5px] font-medium text-[#f5f5f7] outline-none focus:border-[#ff375f]/70"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  fileInputRef.current?.click();
                                }}
                                className="h-[22px] w-[76px] shrink-0 truncate rounded-[6px] border border-white/[0.10] bg-white/[0.06] px-1.5 text-left text-[10.5px] font-medium text-[#a1a1a8] hover:text-white cursor-pointer"
                                title="Click to import audio"
                              >
                                Track {idx + 1}
                              </button>
                            )}

                            <input
                              type="range"
                              aria-label={track ? `Volume ${track.name}` : `Volume track ${idx + 1}`}
                              title={`${gainDb} dB`}
                              min={0}
                              max={200}
                              value={track ? Math.round(track.volume * 100) : 100}
                              disabled={!track}
                              onClick={e => e.stopPropagation()}
                              onChange={e => track && updateTrack(track.id, { volume: Number(e.target.value) / 100 })}
                              className="studio-slider w-[38px] shrink-0 disabled:opacity-35"
                            />

                            <button
                              type="button"
                              disabled={!track}
                              onClick={e => { e.stopPropagation(); if (track) updateTrack(track.id, { muted: !track.muted }); }}
                              className={`h-[20px] shrink-0 rounded-[6px] border px-1.5 text-[10px] font-bold cursor-pointer disabled:opacity-40 ${
                                track?.muted ? "border-[#ff375f]/60 bg-[#ff375f]/30 text-[#ffd5dd]" : "border-white/[0.10] bg-white/[0.06] text-[#f5f5f7]"
                              }`}
                            >
                              M
                            </button>
                            <button
                              type="button"
                              disabled={!track}
                              onClick={e => { e.stopPropagation(); if (track) updateTrack(track.id, { solo: !track.solo }); }}
                              className={`h-[20px] shrink-0 rounded-[6px] border px-1.5 text-[10px] font-bold cursor-pointer disabled:opacity-40 ${
                                track?.solo ? "border-[#ff375f]/60 bg-[#ff375f]/30 text-[#ffd5dd]" : "border-white/[0.10] bg-white/[0.06] text-[#f5f5f7]"
                              }`}
                            >
                              S
                            </button>
                            <button
                              type="button"
                              disabled={!track}
                              onClick={e => { e.stopPropagation(); if (track) { setActiveTrackId(track.id); openTool("processing", "fx"); } }}
                              className="h-[20px] shrink-0 rounded-[6px] border border-white/[0.10] bg-white/[0.06] px-1.5 text-[9.5px] font-bold text-[#f5f5f7] hover:bg-white/[0.14] disabled:opacity-40 cursor-pointer"
                            >
                              ROUTE
                            </button>
                            <button
                              type="button"
                              disabled={!track}
                              onClick={e => { e.stopPropagation(); if (track) { setActiveTrackId(track.id); openTool("processing", "eq"); } }}
                              className={`h-[20px] shrink-0 rounded-[6px] border px-1.5 text-[9.5px] font-bold cursor-pointer disabled:opacity-40 ${
                                !bypassAll ? "border-[#30d158]/40 bg-[#30d158]/15 text-[#63e884]" : "border-white/[0.10] bg-white/[0.06] text-[#a1a1a8]"
                              }`}
                            >
                              FX
                            </button>
                            <input
                              type="range"
                              aria-label={track ? `Pan ${track.name}` : `Pan track ${idx + 1}`}
                              min={-100}
                              max={100}
                              value={track ? Math.round(track.pan * 100) : 0}
                              disabled={!track}
                              onClick={e => e.stopPropagation()}
                              onChange={e => track && updateTrack(track.id, { pan: Number(e.target.value) / 100 })}
                              className="studio-slider w-[24px] shrink-0 disabled:opacity-35"
                            />
                          </div>

                          {(isSelected || isArmed) && (
                            <div className="flex items-center gap-[3px]" onClick={e => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="h-[20px] rounded-[6px] border border-white/[0.10] bg-white/[0.06] px-1.5 text-[10px] font-bold text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"
                              >
                                in
                              </button>
                              <button
                                type="button"
                                onClick={() => openTool("plugins")}
                                className="h-[20px] rounded-[6px] border border-white/[0.10] bg-white/[0.06] px-1.5 text-[10px] font-bold text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"
                              >
                                IN FX
                              </button>
                              <select
                                aria-label={track ? `Track type ${track.name}` : `Track ${idx + 1} type`}
                                value={track?.group ?? "Vocals"}
                                disabled={!track}
                                onChange={e => track && updateTrack(track.id, { group: e.target.value as TrackGroup })}
                                className="h-[20px] min-w-0 flex-1 rounded-[6px] border border-white/[0.10] bg-white/[0.06] px-1 text-[10px] text-[#f5f5f7] disabled:opacity-60"
                              >
                                {(["Vocals", "Dialogue", "Music", "SFX", "Master"] as TrackGroup[]).map(g => (
                                  <option key={g} value={g} className="bg-[#1c1a1d]">{g}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => openTool("editing")}
                                className="h-[20px] rounded-[6px] border border-white/[0.10] bg-white/[0.06] px-1.5 font-mono text-[9.5px] font-bold text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"
                              >
                                TRIM {track ? (track.clipGainDb >= 0 ? `+${track.clipGainDb.toFixed(1)}` : track.clipGainDb.toFixed(1)) : "0.0"}
                              </button>
                              <button
                                type="button"
                                disabled={!track}
                                onClick={() => track && updateTrack(track.id, { mono: !track.mono })}
                                className={`h-[20px] rounded-[6px] border px-1.5 text-[9.5px] font-bold cursor-pointer disabled:opacity-50 ${
                                  track?.mono ? "border-[#ff375f]/60 bg-[#ff375f]/25 text-[#ffd5dd]" : "border-white/[0.10] bg-white/[0.06] text-[#f5f5f7]"
                                }`}
                              >
                                {track?.mono ? "MONO" : "ST"}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Slim Right Stereo Peak Meter Bar */}
                        <div className="flex w-[30px] shrink-0 items-stretch justify-center gap-[2px] border-l border-white/[0.08] bg-[#09080a] px-1 py-1">
                          {([levels.left, levels.right] as const).map((val, ch) => (
                            <div key={ch} className="relative h-full w-[4px] overflow-hidden rounded-[1px] bg-white/[0.08]">
                              <div
                                className="absolute bottom-0 left-0 right-0"
                                style={{
                                  height: `${track && !track.muted ? Math.min(100, val * 100) : 0}%`,
                                  backgroundColor: val >= 0.9 ? "#ff453a" : val >= 0.7 ? "#ffd60a" : "#30d158"
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* RIGHT: Glass Arrange Lane */}
                      <div
                        onClick={() => {
                          if (!track) fileInputRef.current?.click();
                        }}
                        onPointerDown={e => {
                          if (!track) return;
                          if ((e.target as HTMLElement).closest("[data-clip]")) return;
                          setActiveTrackId(track.id);
                          e.currentTarget.setPointerCapture(e.pointerId);
                          seekFromPointer(e.clientX, e.currentTarget.getBoundingClientRect(), false);
                        }}
                        onPointerMove={e => {
                          if (!track || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                          seekFromPointer(e.clientX, e.currentTarget.getBoundingClientRect(), false);
                        }}
                        onPointerUp={e => {
                          if (pendingSeekTimeRef.current !== null) seekToPlayhead(pendingSeekTimeRef.current);
                          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                        }}
                        onPointerCancel={e => {
                          pendingSeekTimeRef.current = null;
                          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                        }}
                        onContextMenu={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                          if (track) setActiveTrackId(track.id);
                          setContextMenu({ x: e.clientX, y: e.clientY, trackId: null, timeSec: frac * timelineDuration });
                        }}
                        data-lane="1"
                        className={`relative h-full w-full touch-none select-none overflow-visible ${track ? (timelineTool === "cut" ? "cursor-crosshair" : "cursor-ew-resize") : "cursor-pointer"}`}
                        style={{
                          backgroundColor: isSelected ? "rgba(255,55,95,0.08)" : idx % 2 === 1 ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.04)",
                          backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,0.11) 0 1px, transparent 1px ${barPct}%), repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0 1px, transparent 1px ${beatPct}%)`
                        }}
                      >
                        {loopRange && loopRange.end > loopRange.start && (
                          <span
                            className="pointer-events-none absolute inset-y-0 bg-[#4fd1c5]/[0.09]"
                            style={{
                              left: `${(loopRange.start / timelineDuration) * 100}%`,
                              width: `${((loopRange.end - loopRange.start) / timelineDuration) * 100}%`
                            }}
                          />
                        )}
                        {laneClips.length > 0 ? laneClips.map(clip => {
                          const clipLen = Math.max(0.05, clip.trimEnd - clip.trimStart);
                          const startPct = timelineDuration > 0 ? Math.max(0, Math.min(99.5, (clip.offset / timelineDuration) * 100)) : 0;
                          const widthPct = timelineDuration > 0 ? Math.max(0.8, Math.min(100 - startPct, (clipLen / timelineDuration) * 100)) : 1;
                          const fadeInPct = Math.min(48, (clip.fadeInSec / clipLen) * 100);
                          const fadeOutPct = Math.min(48, (clip.fadeOutSec / clipLen) * 100);
                          const clipSelected = clip.id === activeTrack?.id;

                          const showTooltip = (text: string, clientX: number, clientY: number) => {
                            const tip = dragTooltipRef.current;
                            if (!tip) return;
                            tip.textContent = text;
                            tip.style.display = "block";
                            tip.style.transform = `translate3d(${Math.round(clientX + 12)}px, ${Math.round(clientY - 28)}px, 0)`;
                          };
                          const hideTooltip = () => {
                            const tip = dragTooltipRef.current;
                            if (tip) tip.style.display = "none";
                          };

                          const beginClipDrag = (
                            mode: "move" | "trimL" | "trimR" | "fadeIn" | "fadeOut",
                            e: React.PointerEvent<HTMLElement>
                          ) => {
                            if (e.button !== 0) return;
                            e.stopPropagation();
                            e.preventDefault();

                            if (timelineTool === "cut" && mode === "move") {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                              let splitAt = clip.offset + frac * clipLen;
                              if (gridSnap) {
                                const snapUnit = barDurationSec / 8;
                                const snapped = Math.round(splitAt / snapUnit) * snapUnit;
                                if (snapped > clip.offset + 0.05 && snapped < clip.offset + clipLen - 0.05) splitAt = snapped;
                              }
                              handleSplitTrackAtTime(clip, splitAt);
                              setCutPreview(null);
                              return;
                            }

                            const lane = e.currentTarget.closest("[data-lane]") as HTMLElement | null;
                            const laneWidth = lane?.getBoundingClientRect().width || 800;
                            const clipEl = e.currentTarget.closest("[data-clip]") as HTMLElement | null;
                            const dotEl = mode === "fadeIn" || mode === "fadeOut" ? e.currentTarget : null;
                            clipDragRef.current = {
                              id: clip.id,
                              mode,
                              startX: e.clientX,
                              laneWidth,
                              origTimelineDuration: timelineDuration,
                              origOffset: clip.offset,
                              origTrimStart: clip.trimStart,
                              origTrimEnd: clip.trimEnd,
                              origFadeIn: clip.fadeInSec,
                              origFadeOut: clip.fadeOutSec,
                              pendingPatch: null,
                              clipEl,
                              dotEl,
                              bufferDuration: clip.buffer.duration,
                              beforeTracks: tracks,
                              moved: false
                            };
                            if (clipEl && mode === "move") {
                              clipEl.style.willChange = "transform";
                              clipEl.style.zIndex = "25";
                              clipEl.style.opacity = "0.94";
                            }
                            e.currentTarget.setPointerCapture(e.pointerId);
                          };

                          const onClipMove = (e: React.PointerEvent<HTMLElement>) => {
                            const d = clipDragRef.current;
                            if (!d || d.id !== clip.id) {
                              if (timelineTool === "cut") {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                                setCutPreview({ clipId: clip.id, pct: frac * 100, timeSec: clip.offset + frac * clipLen });
                              }
                              return;
                            }
                            const dx = e.clientX - d.startX;
                            if (Math.abs(dx) > 2) d.moved = true;
                            if (!d.moved) return;

                            const dt = (dx / Math.max(1, d.laneWidth)) * d.origTimelineDuration;
                            const beatSnap = barDurationSec / 16;
                            const snapFn = (v: number) => (gridSnap ? Math.round(v / beatSnap) * beatSnap : v);
                            const origLen = Math.max(0.05, d.origTrimEnd - d.origTrimStart);

                            if (d.mode === "move") {
                              const nextOffset = Math.max(0, snapFn(d.origOffset + dt));
                              const visualDx = ((nextOffset - d.origOffset) / d.origTimelineDuration) * d.laneWidth;
                              if (d.clipEl) d.clipEl.style.transform = `translate3d(${visualDx}px, 0, 0)`;
                              d.pendingPatch = { offset: nextOffset };
                              showTooltip(`Move · ${formatTimeMs(nextOffset)}`, e.clientX, e.clientY);
                            } else if (d.mode === "trimL") {
                              const maxShift = d.origTrimEnd - d.origTrimStart - 0.1;
                              const shift = Math.max(-Math.min(d.origTrimStart, d.origOffset), Math.min(maxShift, snapFn(dt)));
                              const nextOffset = d.origOffset + shift;
                              const nextStart = d.origTrimStart + shift;
                              const nextLen = d.origTrimEnd - nextStart;
                              if (d.clipEl) {
                                d.clipEl.style.left = `${(nextOffset / d.origTimelineDuration) * 100}%`;
                                d.clipEl.style.width = `${Math.max(0.8, (nextLen / d.origTimelineDuration) * 100)}%`;
                              }
                              d.pendingPatch = { offset: nextOffset, trimStart: nextStart };
                              showTooltip(`Trim L · ${formatTimeMs(nextOffset)}`, e.clientX, e.clientY);
                            } else if (d.mode === "trimR") {
                              const nextEnd = Math.max(d.origTrimStart + 0.1, Math.min(d.bufferDuration, snapFn(d.origTrimEnd + dt)));
                              const nextLen = nextEnd - d.origTrimStart;
                              if (d.clipEl) {
                                d.clipEl.style.width = `${Math.max(0.8, (nextLen / d.origTimelineDuration) * 100)}%`;
                              }
                              d.pendingPatch = { trimEnd: nextEnd };
                              showTooltip(`Length · ${formatTimeMs(nextLen)}`, e.clientX, e.clientY);
                            } else if (d.mode === "fadeIn") {
                              const nextFade = Math.max(0, Math.min(origLen - d.origFadeOut, d.origFadeIn + dt));
                              if (d.dotEl) {
                                d.dotEl.style.left = `calc(${Math.min(48, (nextFade / origLen) * 100)}% + 5px)`;
                              }
                              d.pendingPatch = { fadeInSec: nextFade };
                              showTooltip(`Fade In · ${nextFade.toFixed(2)}s`, e.clientX, e.clientY);
                            } else if (d.mode === "fadeOut") {
                              const nextFade = Math.max(0, Math.min(origLen - d.origFadeIn, d.origFadeOut - dt));
                              if (d.dotEl) {
                                d.dotEl.style.right = `calc(${Math.min(48, (nextFade / origLen) * 100)}% + 5px)`;
                              }
                              d.pendingPatch = { fadeOutSec: nextFade };
                              showTooltip(`Fade Out · ${nextFade.toFixed(2)}s`, e.clientX, e.clientY);
                            }
                          };

                          const endClipDrag = (e: React.PointerEvent<HTMLElement>) => {
                            const d = clipDragRef.current;
                            hideTooltip();
                            if (d) {
                              if (d.clipEl) {
                                d.clipEl.style.transform = "";
                                d.clipEl.style.willChange = "";
                                d.clipEl.style.zIndex = "";
                                d.clipEl.style.opacity = "";
                              }
                              if (d.moved && d.pendingPatch) {
                                setUndoStack(u => appendHistory(u,d.beforeTracks));
                                setRedoStack([]);
                                updateTrack(d.id, d.pendingPatch);
                              } else {
                                setActiveTrackId(d.id);
                              }
                            }
                            clipDragRef.current = null;
                            if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                          };

                          return (
                            <div
                              key={clip.id}
                              data-clip="1"
                              onDragStart={e => e.preventDefault()}
                              onDoubleClick={e => {
                                e.stopPropagation();
                                setActiveTrackId(clip.id);
                                setDockView("editor");
                                setDrawerOpen(true);
                              }}
                              onPointerDown={e => beginClipDrag("move", e)}
                              onPointerMove={onClipMove}
                              onPointerUp={endClipDrag}
                              onPointerCancel={endClipDrag}
                              onPointerLeave={() => {
                                if (cutPreview?.clipId === clip.id) setCutPreview(null);
                              }}
                              onContextMenu={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                setActiveTrackId(clip.id);
                                setContextMenu({ x: e.clientX, y: e.clientY, trackId: clip.id });
                              }}
                              className={`group/clip absolute inset-y-[3px] select-none touch-none ${
                                timelineTool === "cut" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"
                              } ${clipSelected ? "z-[5]" : "z-[2]"}`}
                              style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                            >
                              {/* Inner rounded clipped waveform surface */}
                              <div
                                className="h-full w-full overflow-hidden rounded-[7px] border"
                                style={{
                                  borderColor: clipSelected ? "#ffffff" : `${waveCol}aa`,
                                  background: `linear-gradient(180deg, ${col}8c 0%, ${col}4d 100%)`
                                }}
                              >
                                <div
                                  style={{ backgroundColor: `${col}e6` }}
                                  className="pointer-events-none flex h-[15px] items-center justify-between border-t border-white/20 px-1.5 font-sans text-[10px] font-semibold text-white"
                                >
                                  <span className="truncate">{clip.name}{clip.clipGainDb !== 0 ? `  ${clip.clipGainDb > 0 ? "+" : ""}${clip.clipGainDb.toFixed(1)} dB` : ""}</span>
                                </div>
                                <TimelineClipCanvas
                                  buffer={clip.buffer}
                                  waveColor={waveCol}
                                  trimStart={clip.trimStart}
                                  trimEnd={clip.trimEnd}
                                  fadeInSec={clip.fadeInSec}
                                  fadeOutSec={clip.fadeOutSec}
                                  clipGainDb={clip.clipGainDb}
                                  muted={clip.muted}
                                />
                              </div>

                              {/* Blade / Cut hover preview line */}
                              {timelineTool === "cut" && cutPreview?.clipId === clip.id && (
                                <span
                                  className="pointer-events-none absolute inset-y-0 z-30 w-[2px] -translate-x-1/2 bg-[#ff375f] shadow-[0_0_8px_#ff375f]"
                                  style={{ left: `${cutPreview.pct}%` }}
                                >
                                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#ff375f] px-1 font-mono text-[8.5px] font-bold text-white">
                                    {formatTimeMs(cutPreview.timeSec)}
                                  </span>
                                </span>
                              )}

                              {/* Easy-to-grab Left / Right trim handles (10px wide, visible hover glow) */}
                              <div
                                onPointerDown={e => beginClipDrag("trimL", e)}
                                onPointerMove={onClipMove}
                                onPointerUp={endClipDrag}
                                onPointerCancel={endClipDrag}
                                title="Drag to trim clip start"
                                className="absolute inset-y-0 left-0 z-20 w-[10px] rounded-l-[7px] bg-transparent transition group-hover/clip:bg-white/10 hover:!bg-white/40 cursor-ew-resize"
                              />
                              <div
                                onPointerDown={e => beginClipDrag("trimR", e)}
                                onPointerMove={onClipMove}
                                onPointerUp={endClipDrag}
                                onPointerCancel={endClipDrag}
                                title="Drag to trim clip end"
                                className="absolute inset-y-0 right-0 z-20 w-[10px] rounded-r-[7px] bg-transparent transition group-hover/clip:bg-white/10 hover:!bg-white/40 cursor-ew-resize"
                              />

                              {/* Unclipped draggable white fade corner dots (selected or hovered) */}
                              <button
                                type="button"
                                aria-label="Drag fade in"
                                title="Drag to adjust fade in"
                                onPointerDown={e => beginClipDrag("fadeIn", e)}
                                onPointerMove={onClipMove}
                                onPointerUp={endClipDrag}
                                onPointerCancel={endClipDrag}
                                style={{ left: `calc(${fadeInPct}% + 5px)` }}
                                className={`absolute top-[13px] z-30 h-[12px] w-[12px] -translate-x-1/2 rounded-full border-2 border-[#161518] bg-white shadow transition hover:scale-125 hover:border-[#ff375f] cursor-ew-resize ${
                                  clipSelected ? "opacity-100" : "opacity-0 group-hover/clip:opacity-100"
                                }`}
                              />
                              <button
                                type="button"
                                aria-label="Drag fade out"
                                title="Drag to adjust fade out"
                                onPointerDown={e => beginClipDrag("fadeOut", e)}
                                onPointerMove={onClipMove}
                                onPointerUp={endClipDrag}
                                onPointerCancel={endClipDrag}
                                style={{ right: `calc(${fadeOutPct}% + 5px)` }}
                                className={`absolute top-[13px] z-30 h-[12px] w-[12px] translate-x-1/2 rounded-full border-2 border-[#161518] bg-white shadow transition hover:scale-125 hover:border-[#ff375f] cursor-ew-resize ${
                                  clipSelected ? "opacity-100" : "opacity-0 group-hover/clip:opacity-100"
                                }`}
                              />
                            </div>
                          );
                        }) : (
                          <div className="pointer-events-none flex h-full items-center gap-3 px-3 text-[12px] text-white/[0.28]">
                            <span>{idx === 0 && !tracks.length ? "Drop audio here or click to import" : ""}</span>
                            {idx === 0 && tracks.length === 0 && (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  handleLoadDemoSession();
                                }}
                                className="pointer-events-auto rounded-[6px] border border-white/[0.14] bg-white/[0.06] px-2 py-0.5 text-[10.5px] font-medium text-[#e4e4e7] hover:bg-[#ff375f]/25 hover:text-white cursor-pointer"
                              >
                                Load 5-track demo
                              </button>
                            )}
                          </div>
                        )}
                        {recordingMic && (() => {
                          const targetLaneIdx = recordLaneKeyRef.current
                            ? laneGroups.findIndex(g => g.key === recordLaneKeyRef.current)
                            : Math.min(displayRowCount - 1, laneGroups.length);
                          if (idx !== Math.max(0, targetLaneIdx)) return null;
                          return (
                            <div
                              ref={liveRecClipRef}
                              className="pointer-events-none absolute inset-y-[3px] z-[15] overflow-hidden rounded-[7px] border border-[#ff375f] bg-gradient-to-b from-[#9e1b32]/90 to-[#5e0f1e]/60 shadow-[0_0_14px_rgba(255,55,95,0.45)]"
                              style={{ left: `${(recordStartOffsetRef.current / Math.max(0.1, timelineDuration)) * 100}%`, width: "0.4%" }}
                            >
                              <div className="flex h-[15px] items-center gap-1.5 bg-[#d11a2a]/90 px-1.5 text-[9.5px] font-bold text-white">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                                <span className="truncate">REC LIVE</span>
                              </div>
                              <canvas ref={liveRecCanvasRef} className="block h-[calc(100%-15px)] w-full" aria-label="Live recording waveform" />
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}

                {/* Full-height white playhead hairline */}
                <span
                  className="pointer-events-none absolute inset-y-0 z-10 w-[1px] bg-[#f5f5f7]"
                  style={{ left: `calc(372px + (100% - 372px) * ${playheadPct / 100})` }}
                />
              </div>
            </div>
          </div>

          {drawerOpen && !dockExpanded && (
            <div className="dock-grip" role="separator" aria-label="Resize tools" tabIndex={0}
              aria-valuemin={15} aria-valuemax={70} aria-valuenow={dockSize}
              onDoubleClick={() => setDockSize(32)}
              onKeyDown={event => {
                if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
                event.preventDefault();
                setDockSize(size => Math.min(70, Math.max(15, size + (event.key === "ArrowUp" ? 3 : -3))));
              }}
              onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
              onPointerMove={event => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const bottom = event.currentTarget.parentElement!.getBoundingClientRect().bottom;
                setDockSize(Math.min(70, Math.max(15, Math.round((bottom - event.clientY) * 100 / window.innerHeight))));
              }}
            />
          )}
          {/* Pinned Bottom Dock (#dock) — Editor waveform OR full real DRIX tool panel */}
          <section
            className={
              !drawerOpen
                ? "hidden"
                : dockExpanded
                  ? "fixed inset-4 z-50 flex flex-col overflow-hidden rounded-[14px] border border-white/[0.18] bg-[rgba(12,12,16,0.97)] shadow-[0_24px_90px_rgba(0,0,0,0.85)] backdrop-blur-md"
                  : "flex h-[clamp(170px,30vh,270px)] shrink-0 flex-col overflow-hidden border-t border-white/[0.12] bg-gradient-to-b from-[#171216]/95 to-[#100f12]/95"
            }
            style={dockExpanded ? undefined : { height: `min(${dockSize}dvh, max(100px, 100dvh - 330px))` }}
            aria-label="Audio Studio dock panel"
          >
            <div className="flex h-[28px] shrink-0 items-center justify-between border-b border-white/[0.08] bg-white/[0.03] px-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#a1a1a8]">
                {dockView === "editor"
                  ? activeTrack ? `Waveform Editor · ${activeTrack.name}` : "Waveform Editor"
                  : dockTabs.find(t => t.id === activeDockKey)?.label || "Studio Tool"}
              </span>
              <div className="flex items-center gap-1">
                {dockView === "tool" && (
                  <button
                    type="button"
                    onClick={() => setDockExpanded(v => !v)}
                    title={dockExpanded ? "Dock to bottom" : "Expand full screen"}
                    className="inline-flex h-[20px] items-center gap-1 rounded-[5px] px-1.5 text-[10px] text-[#d4d4d8] hover:bg-white/[0.10] hover:text-white cursor-pointer"
                  >
                    {dockExpanded ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                    {dockExpanded ? "Dock" : "Expand"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { setDrawerOpen(false); setDockExpanded(false); }}
                  aria-label="Hide dock panel"
                  className="inline-flex h-[20px] w-[20px] items-center justify-center rounded-[5px] text-[#a1a1a8] hover:bg-white/[0.10] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Close-up Clip Waveform Editor View */}
            {dockView === "editor" && (
              <div className="min-h-0 flex-1 p-2.5">
                {activeTrack ? (
                  <ClipWaveformEditor
                    name={activeTrack.name}
                    buffer={activeTrack.buffer}
                    color={TRACK_WAVE_COLORS[Math.max(0, activeTrackIndex) % TRACK_WAVE_COLORS.length]}
                    trimStart={activeTrack.trimStart}
                    trimEnd={activeTrack.trimEnd}
                    offset={activeTrack.offset}
                    clipGainDb={activeTrack.clipGainDb}
                    fadeInSec={activeTrack.fadeInSec}
                    fadeOutSec={activeTrack.fadeOutSec}
                    playhead={playhead}
                    onSeek={t => seekToPlayhead(t)}
                  />
                ) : (
                  <div className="studio-start">
                    <AudioLines size={36} strokeWidth={1.6}/>
                    <h2>Start a session</h2>
                    <p>Drop audio files onto the timeline, or record a new take.</p>
                    <div>
                      <button onClick={() => fileInputRef.current?.click()}><Upload size={15}/> Import files</button>
                      <button onClick={() => handleMode("record")}><Disc size={15}/> Set up recording</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className={dockView === "tool" ? "min-h-0 flex-1 space-y-4 overflow-y-auto p-3" : "hidden"}>
              {activeWorkspace === "processing" && rackTab === "eq" && (
                <div className="rounded-[12px] border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-2.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#a1a1a8]">Interactive Parametric EQ Nodes (drag points · double-click resets)</span>
                    <button type="button" onClick={() => setEqBands(EQ_PRESETS.flat.bands.map(b => ({ ...b })))} className="rounded px-2 py-0.5 text-[10px] text-[#d4d4d8] hover:bg-white/[0.10] cursor-pointer">Flat</button>
                  </div>
                  <DraggableEqNodeStrip
                    bands={eqBands}
                    onChangeBand={(id, patch) => setEqBands(prev => prev.map(b => (b.id === id ? { ...b, ...patch } : b)))}
                    onReset={() => setEqBands(EQ_PRESETS.flat.bands.map(b => ({ ...b })))}
                  />
                </div>
              )}
              {activeWorkspace === "processing" && rackTab === "dynamics" && (
                <div className="flex flex-wrap items-center gap-4 rounded-[12px] border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-3">
                  <div className="w-[190px] shrink-0">
                    <CompressorCurveCanvas
                      thresholdDb={dynamics.threshold}
                      ratio={dynamics.ratio}
                      makeupDb={dynamics.makeupDb}
                      inputDb={liveMetrics.peakDb}
                      enabled={dynamics.compEnabled && !bypassAll}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RotaryKnob label="Thresh" value={dynamics.threshold} min={-48} max={0} defaultValue={-18} format={v => `${v.toFixed(1)} dB`} onChange={v => setDynamics(d => ({ ...d, threshold: v }))} />
                    <RotaryKnob label="Ratio" value={dynamics.ratio} min={1} max={20} defaultValue={3} log format={v => `${v.toFixed(1)}:1`} onChange={v => setDynamics(d => ({ ...d, ratio: v }))} />
                    <RotaryKnob label="Attack" value={dynamics.attack * 1000} min={1} max={100} defaultValue={10} log format={v => `${Math.round(v)} ms`} onChange={v => setDynamics(d => ({ ...d, attack: v / 1000 }))} />
                    <RotaryKnob label="Release" value={dynamics.release * 1000} min={50} max={1000} defaultValue={150} log format={v => `${Math.round(v)} ms`} onChange={v => setDynamics(d => ({ ...d, release: v / 1000 }))} />
                    <RotaryKnob label="Makeup" value={dynamics.makeupDb} min={0} max={18} defaultValue={0} format={v => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`} onChange={v => setDynamics(d => ({ ...d, makeupDb: v }))} />
                  </div>
                </div>
              )}
              {activeWorkspace === "processing" && rackTab === "fx" && (
                <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-3">
                  {(["saturation", "reverb", "delay"] as const).map(type => {
                    const slot = fxRack.find(s => s.type === type);
                    if (!slot) return null;
                    const label = type === "saturation" ? "Drive" : type === "reverb" ? "Hall" : "Echo";
                    return (
                      <RotaryKnob
                        key={type}
                        label={label}
                        value={slot.enabled ? slot.mix : 0}
                        min={0}
                        max={1}
                        defaultValue={0}
                        format={v => `${Math.round(v * 100)}%`}
                        onChange={v => setFxRack(prev => prev.map(s => (s.id === slot.id ? { ...s, enabled: v > 0.01, mix: v } : s)))}
                      />
                    );
                  })}
                  {activeTrack && (
                    <>
                      <div className="mx-1 h-12 w-px bg-white/[0.10]" />
                      <RotaryKnob label="Trim" value={activeTrack.clipGainDb} min={-18} max={18} defaultValue={0} format={v => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`} onChange={v => updateTrack(activeTrack.id, { clipGainDb: v })} />
                      <RotaryKnob label="Pan" value={activeTrack.pan} min={-1} max={1} defaultValue={0} format={v => (Math.abs(v) < 0.02 ? "C" : `${v < 0 ? "L" : "R"} ${Math.round(Math.abs(v) * 100)}`)} onChange={v => updateTrack(activeTrack.id, { pan: v })} />
                      <RotaryKnob label="Level" value={activeTrack.volume > 0 ? Math.max(-48, 20 * Math.log10(activeTrack.volume)) : -48} min={-48} max={12} defaultValue={0} format={v => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`} onChange={v => updateTrack(activeTrack.id, { volume: v <= -48 ? 0 : Math.pow(10, v / 20) })} />
                    </>
                  )}
                </div>
              )}
      {drawerOpen && dockView === "tool" && (activeWorkspace === "editing") && (
      <div data-audio-workspaces="editing" className="space-y-4">
      <section className="studio-panel overflow-hidden rounded-md border border-white/[0.13]">
        <div className="studio-toolbar flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.13] px-4 py-3">
          <div><div className="text-[13px] font-semibold text-white">Production Workstation</div><div className="text-[10px] text-[#a1a1aa]">Arrangement · Vocal Comping · Clip Envelopes · Reference · Inserts · Stem Delivery</div></div>
          <div className="flex flex-wrap items-center gap-2"><input aria-label="Marker name" value={markerName} onChange={e=>setMarkerName(e.target.value)} className="h-8 w-28 rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 text-[11px] text-white"/><button type="button" onClick={()=>setArrangementMarkers(v=>[...v,{id:crypto.randomUUID(),name:markerName.trim()||"Marker",time:playhead}].sort((a,b)=>a.time-b.time))} className="studio-keycap h-8 rounded px-3 text-[11px] text-white">+ Add Marker</button></div>
        </div>
        <div className="grid gap-3 p-3 xl:grid-cols-2">
          <div className="studio-card space-y-2 rounded-md p-3"><div className="flex justify-between"><strong className="text-[12px] text-white">Arrangement Markers</strong><span className="text-[10px] text-[#a1a1aa]">{arrangementMarkers.length} MARKERS</span></div>
            {arrangementMarkers.length===0?<p className="text-[11px] text-[#a1a1aa]">Add named Intro, Verse, Chorus, Bridge and Outro locations.</p>:<div className="flex flex-wrap gap-1.5">{arrangementMarkers.map(m=><div key={m.id} className="flex items-center gap-1 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-1"><button type="button" onClick={()=>seekToPlayhead(m.time)} className="text-[10px] text-[#f5f5f7]">{m.name} · {formatDuration(m.time)}</button><button type="button" onClick={()=>setArrangementMarkers(v=>v.filter(x=>x.id!==m.id))} className="text-[#a1a1aa]">×</button></div>)}</div>}
          </div>
          <div className="studio-card space-y-2 rounded-md p-3"><div className="flex justify-between"><strong className="text-[12px] text-white">Vocal Take Comping</strong><span className="text-[10px] text-[#a1a1aa]">REGION ASSEMBLY</span></div>
            <div className="grid grid-cols-2 gap-2"><label className="text-[10px] text-[#a1a1aa]">In · seconds<input type="number" min={0} max={activeTrack?.buffer.duration??0} step={0.01} value={compIn} onChange={e=>setCompIn(Math.max(0,Number(e.target.value)||0))} className="h-8 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 text-white"/></label><label className="text-[10px] text-[#a1a1aa]">Out · seconds<input type="number" min={0} max={activeTrack?.buffer.duration??0} step={0.01} value={compOut} onChange={e=>setCompOut(Math.max(0,Number(e.target.value)||0))} className="h-8 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 text-white"/></label></div>
            <div className="flex flex-wrap gap-2"><button type="button" disabled={!activeTrack||compOut<=compIn||compOut>(activeTrack?.buffer.duration??0)} onClick={()=>void captureComp()} className="h-8 rounded bg-[#d11a2a] px-3 text-[11px] text-white disabled:opacity-40">Capture Region to Comp</button><button type="button" disabled={!activeTrack} onClick={()=>{setCompIn(activeTrack?.trimStart??0);setCompOut(activeTrack?.trimEnd??0);}} className="studio-keycap h-8 rounded px-3 text-[11px] text-white">Use Clip Range</button></div><p className="text-[10px] text-[#a1a1aa]">Choose a take and region, then capture. Further captures replace only that time range in the same comp.</p>
          </div>
          <div className="studio-card space-y-2 rounded-md p-3"><div className="flex justify-between"><strong className="text-[12px] text-white">Clip Gain & Fade Editor</strong><span className="text-[10px] text-[#a1a1aa]">{activeTrack?.name??"NO CLIP"}</span></div>
            {activeTrack?<><label className="block text-[10px] text-[#a1a1aa]">Clip Gain · {activeTrack.clipGainDb.toFixed(1)} dB<input type="range" min={-24} max={12} step={0.1} value={activeTrack.clipGainDb} onChange={e=>updateTrack(activeTrack.id,{clipGainDb:Number(e.target.value)})} className="studio-slider w-full"/></label><div className="grid grid-cols-2 gap-2"><label className="text-[10px] text-[#a1a1aa]">Fade In · {activeTrack.fadeInSec.toFixed(2)} s<input type="range" min={0} max={Math.min(10,(activeTrack.trimEnd-activeTrack.trimStart)/2)} step={0.01} value={activeTrack.fadeInSec} onChange={e=>updateTrack(activeTrack.id,{fadeInSec:Number(e.target.value)})} className="studio-slider w-full"/></label><label className="text-[10px] text-[#a1a1aa]">Fade Out · {activeTrack.fadeOutSec.toFixed(2)} s<input type="range" min={0} max={Math.min(10,(activeTrack.trimEnd-activeTrack.trimStart)/2)} step={0.01} value={activeTrack.fadeOutSec} onChange={e=>updateTrack(activeTrack.id,{fadeOutSec:Number(e.target.value)})} className="studio-slider w-full"/></label></div></>:<p className="text-[11px] text-[#a1a1aa]">Select a track to edit clip envelope.</p>}
          </div>
          <div className="studio-card space-y-2 rounded-md p-3"><div className="flex justify-between"><strong className="text-[12px] text-white">Reference Mix A/B</strong><span className="text-[10px] text-[#a1a1aa]">SOLO / RESTORE</span></div>
            <div className="flex flex-wrap gap-2"><button type="button" disabled={!activeTrack} onClick={()=>{setReferenceTrackId(activeTrack?.id??null);setReferenceCompare(false);}} className="studio-keycap h-8 rounded px-3 text-[11px] text-white">Set Active as Reference</button><button type="button" disabled={!referenceTrackId||!tracks.some(t=>t.id===referenceTrackId)} onClick={()=>{if(!referenceCompare){referenceSoloSnapshotRef.current=Object.fromEntries(tracks.map(t=>[t.id,t.solo]));setTracks(v=>v.map(t=>({...t,solo:t.id===referenceTrackId})));setReferenceCompare(true);}else{const saved=referenceSoloSnapshotRef.current??{};setTracks(v=>v.map(t=>({...t,solo:!!saved[t.id]})));referenceSoloSnapshotRef.current=null;setReferenceCompare(false);}}} className="h-8 rounded bg-[#d11a2a] px-3 text-[11px] text-white">{referenceCompare?"Restore Mix":"A/B Reference"}</button></div><p className="text-[10px] text-[#a1a1aa]">Reference: {tracks.find(t=>t.id===referenceTrackId)?.name??"Not assigned"}. A/B solo restores your previous solo states.</p>
          </div>
          <div className="studio-card space-y-2 rounded-md p-3 xl:col-span-2"><div className="flex flex-wrap justify-between"><strong className="text-[12px] text-white">Per-Track Insert Chain & Batch Stem Export</strong><span className="text-[10px] text-[#a1a1aa]">ORDERED FX · WAV STEMS</span></div>
            {activeTrack&&<div className="space-y-2 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2"><div className="text-[10px] text-[#f5f5f7]">{activeTrack.name} · INSERTS</div><div className="flex flex-wrap gap-1.5">{(channelFxRacks[activeTrack.id]??DEFAULT_FX_RACK.map(x=>({...x}))).map((slot,idx,slots)=><div key={slot.id} className="flex items-center gap-1 rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2 py-1"><label className="flex items-center gap-1 text-[10px] text-white"><input type="checkbox" checked={slot.enabled} onChange={e=>setChannelFxRacks(v=>({...v,[activeTrack.id]:slots.map((x,i)=>i===idx?{...x,enabled:e.target.checked}:x)}))} className="accent-[#d11a2a]"/>{slot.label}</label><button type="button" disabled={idx===0} onClick={()=>setChannelFxRacks(v=>({...v,[activeTrack.id]:slots.map((x,i)=>i===idx?slots[idx-1]:i===idx-1?slots[idx]:x)}))} className="text-[#a1a1aa] disabled:opacity-30">↑</button><button type="button" disabled={idx===slots.length-1} onClick={()=>setChannelFxRacks(v=>({...v,[activeTrack.id]:slots.map((x,i)=>i===idx?slots[idx+1]:i===idx+1?slots[idx]:x)}))} className="text-[#a1a1aa] disabled:opacity-30">↓</button></div>)}</div></div>}
            <div className="flex flex-wrap items-center gap-2"><span className="text-[10px] text-[#a1a1aa]">Stems:</span>{tracks.map(t=><label key={t.id} className="flex items-center gap-1 rounded border border-white/[0.13] px-2 py-1 text-[10px] text-[#f5f5f7]"><input type="checkbox" checked={batchExportIds.includes(t.id)} onChange={e=>setBatchExportIds(v=>e.target.checked?[...v,t.id]:v.filter(id=>id!==t.id))} className="accent-[#d11a2a]"/>{t.name}</label>)}<button type="button" onClick={()=>setBatchExportIds(tracks.map(t=>t.id))} className="text-[10px] text-[#f5f5f7] underline">Select all</button><button type="button" onClick={()=>setBatchExportIds([])} className="text-[10px] text-[#f5f5f7] underline">Clear</button><button type="button" disabled={!batchExportIds.length||batchExporting} onClick={async()=>{setBatchExporting(true);let count=0;try{for(const id of batchExportIds){const track=tracks.find(t=>t.id===id);if(!track)continue;const result=await renderOfflineWav(track);const url=URL.createObjectURL(result.blob);const a=document.createElement("a");a.href=url;a.download=result.filename;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),15000);count++;await new Promise(resolve=>window.setTimeout(resolve,350));}setStatus("Batch export complete: "+count+" stem files.");}catch(err){setStatus("Batch export stopped after "+count+" files: "+(err instanceof Error?err.message:"Render error"));}finally{setBatchExporting(false);}}} className="h-8 rounded bg-[#d11a2a] px-3 text-[11px] text-white disabled:opacity-40">{batchExporting?"Rendering…":"Export "+batchExportIds.length+" Selected Stems"}</button></div>
          </div>
        </div>
      </section>
      </div>
      )}
      {drawerOpen && dockView === "tool" && (activeWorkspace === "processing" || activeWorkspace === "mastering") && (
      <div data-audio-workspaces="processing mastering" className="space-y-4">
      {/* PRO DSP CONSOLE RACK TABS */}
      <div className="studio-panel overflow-hidden rounded-md border border-white/[0.13]">
        <div className="studio-toolbar flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] px-3 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ["eq", "Parametric EQ & RTA", Sliders],
                ["dynamics", "Dynamics & Vocal Cleanup", Activity],
                ["pitch", "Vocal Auto-Tune DSP", AudioLines],
                ["fx", "FX Rack & 3D Direction", Compass],
                ["master", "Master Bus & Export", Disc]
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => openTool(id === "master" ? "mastering" : "processing", id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded px-3 text-[12px] font-medium cursor-pointer ${
                  rackTab === id
                    ? "bg-[#d11a2a] text-white hover:bg-[#d11a2a]"
                    : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          {/* Save Custom Preset */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="Save preset name…"
              value={presetNameInput}
              onChange={e => setPresetNameInput(e.target.value)}
              className="h-7 w-36 rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 text-[11px] text-white"
            />
            <button
              type="button"
              onClick={handleSaveCustomPreset}
              className="studio-keycap inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] text-[#f5f5f7] cursor-pointer"
            >
              <Save className="h-3 w-3" /> Save Preset
            </button>
          </div>
        </div>

        <div className="p-4">
          {/* TAB 1: 7-BAND PARAMETRIC EQ + REAL-TIME SPECTRUM RTA */}
          {rackTab === "eq" && (
            <div className="space-y-4">
              <section className="studio-card space-y-3 rounded-md border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3.5" aria-label="Dynamic EQ Matrix">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[12px] font-semibold text-[#f5f5f7]">DRIX Dynamic EQ Matrix</h3>
                    <p className="mt-1 text-[9px] text-[#a1a1aa]">Frequency-selective envelope detection · applied during WAV render</p>
                  </div>
                  <label className="flex items-center gap-2 text-[10px] text-[#f5f5f7]">
                    <input type="checkbox" checked={dynamicEq.enabled} onChange={event => setDynamicEq(value => ({ ...value, enabled: event.target.checked }))} className="accent-[#d11a2a]"/>
                    Dynamic processing
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {([
                    ["Detector threshold", "thresholdDb", -60, 0, 1, "dB"],
                    ["Maximum reduction", "rangeDb", 0, 18, 0.5, "dB"],
                    ["Attack", "attackMs", 0.1, 200, 0.5, "ms"],
                    ["Release", "releaseMs", 5, 1000, 5, "ms"]
                  ] as const).map(([label, key, min, max, step, unit]) => (
                    <label key={key} className="space-y-1 text-[9px] text-[#a1a1aa]">
                      <span className="flex justify-between gap-2"><span>{label}</span><strong className="font-mono text-white">{dynamicEq[key]} {unit}</strong></span>
                      <input type="range" min={min} max={max} step={step} value={dynamicEq[key]} onChange={event => setDynamicEq(value => ({ ...value, [key]: Number(event.target.value) }))} className="studio-slider w-full" disabled={!dynamicEq.enabled}/>
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[9px] text-[#a1a1aa]">
                  <span className="font-semibold tracking-wider">LIVE SPECTRAL PEAK CANDIDATES</span>
                  {spectrumPeaks.length ? spectrumPeaks.map(freq => <span key={freq} className="rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2 py-1 font-mono text-[#f5f5f7]">{freq >= 1000 ? (freq / 1000).toFixed(2) + " kHz" : freq + " Hz"}</span>) : <span>Play audio to detect prominent local peaks.</span>}
                </div>
                <p className="text-[9px] text-[#a1a1aa]">Peak candidates are spectrum peaks, not automatic proof of acoustic resonance. Dynamic EQ currently processes enabled bell bands in offline WAV rendering; live RTA remains active.</p>
              </section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setEqBypass(v => !v)} className="h-7 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-white cursor-pointer">{eqBypass ? "EQ BYPASSED" : "EQ ACTIVE"}</button>
                  <button type="button" onClick={() => setSoloEqBandId(null)} className="h-7 rounded border border-white/[0.13] px-2 text-[11px] text-[#a1a1aa] cursor-pointer">Clear Solo</button>
                  <button type="button" disabled={!eqHistory.length} onClick={() => { const previous = eqHistory[eqHistory.length - 1]; setEqFuture(next => [...next, eqBands.map(b => ({ ...b }))]); eqHistoryLockRef.current = true; setEqBands(previous); setEqHistory(next => next.slice(0, -1)); }} className="h-7 rounded border border-white/[0.13] px-2 text-[11px] text-white disabled:opacity-30 cursor-pointer">Undo</button>
                  <button type="button" disabled={!eqFuture.length} onClick={() => { const next = eqFuture[eqFuture.length - 1]; setEqHistory(history => [...history, eqBands.map(b => ({ ...b }))]); eqHistoryLockRef.current = true; setEqBands(next); setEqFuture(items => items.slice(0, -1)); }} className="h-7 rounded border border-white/[0.13] px-2 text-[11px] text-white disabled:opacity-30 cursor-pointer">Redo</button>
                  <button type="button" onClick={() => { if (!eqCompare) { setEqCompare(eqBands.map(b => ({ ...b }))); setEqCompareActive(false); } else { eqHistoryLockRef.current = true; setEqBands(eqCompare.map(b => ({ ...b }))); setEqCompareActive(false); setEqCompare(null); } }} className="h-7 rounded border border-white/[0.13] px-2 text-[11px] text-white cursor-pointer">{eqCompare ? "Clear A/B" : "Capture A"}</button>
                  {eqCompare && <button type="button" onClick={() => { const current = eqBands.map(b => ({ ...b })); eqHistoryLockRef.current = true; setEqBands(eqCompare.map(b => ({ ...b }))); setEqCompare(current); setEqCompareActive(v => !v); }} className="h-7 rounded border border-white/[0.13] px-2 text-[11px] text-white cursor-pointer">A/B · {eqCompareActive ? "A" : "B"}</button>}
                  {Object.entries(EQ_PRESETS).map(([key, preset]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setActiveEqPreset(key);
                        setEqBands(preset.bands.map(b => ({ ...b })));
                      }}
                      className={`h-7 rounded px-2.5 text-[11.5px] cursor-pointer ${
                        activeEqPreset === key
                          ? "bg-[#d11a2a] font-medium text-white hover:bg-[#d11a2a]"
                          : "border border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#a1a1aa] hover:border-white/[0.11]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                  {customPresets.map(cp => (
                    <button
                      key={cp.name}
                      type="button"
                      onClick={() => {
                        setActiveEqPreset(cp.name);
                        setEqBands(normalizeEqBands(cp.eqBands));
                        setFxRack(cp.fxRack.map(f => ({ ...f })));
                        setDynamics({ ...cp.dynamics });
                        setStatus(`Loaded custom preset "${cp.name}"`);
                      }}
                      className="h-7 rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2.5 text-[11.5px] text-white cursor-pointer"
                    >
                      {cp.name}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveEqPreset("flat");
                    setEqBands(DEFAULT_EQ_BANDS.map(b => ({ ...b })));
                  }}
                  className="inline-flex items-center gap-1 text-[11.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> Flatten EQ
                </button>
              </div>

              <div className="studio-well relative overflow-hidden rounded border border-white/[0.09] p-2">
                <canvas ref={rtaCanvasRef} width={960} height={250} className="h-[250px] w-full" />
                <div className="absolute bottom-2 right-3 flex items-center gap-3 rounded bg-[rgba(8,8,12,0.68)] px-2 py-1 text-[9px] uppercase tracking-wider">
                  <span className="flex items-center gap-1 text-[#a1a1aa]"><i className="h-2 w-2 border border-white/[0.14]" /> Input</span>
                  <span className="flex items-center gap-1 text-[#f5f5f7]"><i className="h-2 w-2 bg-white/[0.11]" /> Output</span>
                </div>
                <svg
                  viewBox="0 0 960 250"
                  preserveAspectRatio="none"
                  className="absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)] touch-none overflow-visible"
                  role="group"
                  aria-label="Parametric EQ control graph. Drag a band point horizontally to change frequency and vertically to change gain."
                  onPointerMove={e => {
                    const bandIndex = eqDragRef.current;
                    if (bandIndex === null) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    if (!rect.width || !rect.height) return;
                    // Use the SVG's own viewport, not the padded card around it.
                    // This keeps the pointer mapped to the same 960x250 viewBox as the EQ nodes.
                    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                    const freq = 20 * Math.pow(1000, x);
                    const gain = Math.max(-15, Math.min(15, (0.5 - y) * 30));
                    setEqBands(prev => prev.map((band, index) => index === bandIndex
                      ? { ...band, freq, gain: band.type === "highpass" || band.type === "lowpass" ? band.gain : gain }
                      : band
                    ));
                    setActiveEqPreset("custom");
                  }}
                  onPointerUp={e => {
                    eqDragRef.current = null;
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                  onPointerCancel={e => {
                    eqDragRef.current = null;
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                >
                  {[20, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 20000].map(freq => {
                    const x = (Math.log10(freq / 20) / 3) * 960;
                    return (
                      <g key={freq}>
                        <line x1={x} x2={x} y1="0" y2="250" stroke="#667085" strokeOpacity="0.24" strokeWidth="1" />
                        <text x={x + 3} y="12" fill="#a1a1aa" fontSize="9">{freq >= 1000 ? `${freq / 1000}k` : freq}</text>
                      </g>
                    );
                  })}
                  {[-15, -10, -5, 0, 5, 10, 15].map(db => {
                    const y = ((15 - db) / 30) * 250;
                    return (
                      <g key={db}>
                        <line x1="0" x2="960" y1={y} y2={y} stroke="#667085" strokeOpacity={db === 0 ? 0.78 : 0.2} strokeWidth={db === 0 ? 1.5 : 1} />
                        <text x="5" y={Math.max(10, y - 3)} fill="#a1a1aa" fontSize="9">{db > 0 ? `+${db}` : db} dB</text>
                      </g>
                    );
                  })}
                  <path d={buildEqResponsePath(eqBands, eqBypass, soloEqBandId)} fill="none" stroke="#e6c27a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity={eqBypass ? 0.28 : 0.98} />
                  <path d={`${buildEqResponsePath(eqBands, eqBypass, soloEqBandId)} L 960 125 L 0 125 Z`} fill="#e6c27a" fillOpacity="0.075" stroke="none" />
                  {eqBands.map((band, index) => {
                    const x = (Math.log10(Math.max(20, Math.min(20000, band.freq)) / 20) / 3) * 960;
                    // Exact alignment to the 250px SVG viewBox (-15 dB to +15 dB, 0 dB at y=125)
                    const gainForY = band.type === "highpass" || band.type === "lowpass" ? 0 : (band.gain ?? 0);
                    const y = ((15 - Math.max(-15, Math.min(15, gainForY))) / 30) * 250;
                    const bandColors = ["#5ca4d6", "#5eb894", "#d9a44b", "#d96b73", "#a27cd6", "#7a90a8"];
                    const color = bandColors[index % bandColors.length];
                    return (
                      <g key={band.id}>
                        {band.type === "peaking" && (
                          <ellipse cx={x} cy={y} rx={Math.max(12, Math.min(130, 112 / Math.sqrt(Math.max(0.3, band.q))))} ry={Math.max(8, Math.min(34, 28 / Math.sqrt(Math.max(0.3, band.q))))} fill={color} fillOpacity={band.enabled ? 0.055 : 0.015} stroke={color} strokeOpacity={band.enabled ? 0.32 : 0.1} strokeDasharray="4 5" />
                        )}
                        <circle
                          cx={x}
                          cy={y}
                          r="9"
                          fill={band.enabled ? color : "#495364"}
                          fillOpacity={band.enabled ? 0.95 : 0.5}
                          stroke={band.enabled ? "#f4f6f9" : "#a1a1aa"}
                          strokeWidth="1.5"
                          className="cursor-grab active:cursor-grabbing"
                          onPointerDown={e => {
                            e.stopPropagation();
                            eqDragRef.current = index;
                            e.currentTarget.ownerSVGElement?.setPointerCapture(e.pointerId);
                          }}
                          onDoubleClick={e => {
                            e.stopPropagation();
                            setEqBands(prev =>
                              prev.map((b, idx) => (idx === index ? { ...b, gain: 0 } : b))
                            );
                          }}
                          onWheel={e => {
                            e.preventDefault();
                            e.stopPropagation();
                            const delta = e.deltaY < 0 ? 0.15 : -0.15;
                            setEqBands(prev =>
                              prev.map((b, idx) =>
                                idx === index
                                  ? { ...b, q: Math.max(0.3, Math.min(8, Number((b.q + delta).toFixed(2)))) }
                                  : b
                              )
                            );
                          }}
                        />
                        <text
                          x={x}
                          y={y + 3.5}
                          textAnchor="middle"
                          fill="#050505"
                          fontSize="9.5"
                          fontWeight="700"
                          className="pointer-events-none select-none"
                        >
                          {index + 1}
                        </text>
                        <text
                          x={x + 12}
                          y={Math.max(16, y - 8)}
                          fill={band.enabled ? "#e8edf3" : "#7e8a9c"}
                          fontSize="10"
                          className="pointer-events-none select-none"
                        >
                          {band.label} · {band.freq >= 1000 ? `${(band.freq / 1000).toFixed(1)}k` : `${Math.round(band.freq)}Hz`}
                          {band.type !== "highpass" && band.type !== "lowpass"
                            ? ` (${band.gain > 0 ? `+${band.gain.toFixed(1)}` : band.gain.toFixed(1)} dB · Q${band.q.toFixed(1)})`
                            : ""}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
                {eqBands.map((band, i) => (
                  <div
                    key={band.id}
                    className={`group relative overflow-hidden rounded-[5px] border border-white/[0.20] bg-[linear-gradient(112deg,#c6c4b9_0%,#858982_7%,#c4c2b6_14%,#6c7474_15%,#313a40_16%,#1a2228_82%,#080d11_100%)] p-3 shadow-[inset_0_1px_1px_#ffffffaa,inset_0_-2px_5px_#000d,0_10px_22px_#000c] transition-all duration-300 before:pointer-events-none before:absolute before:inset-0 before:bg-[repeating-linear-gradient(0deg,#ffffff08_0px,#ffffff08_1px,transparent_1px,transparent_3px)] before:opacity-40 ${
                      band.enabled ? "opacity-100 ring-1 ring-[#ffd60a]/40" : "opacity-55"
                    }`}
                  >
                    <div className="pointer-events-none absolute left-2 right-2 top-2 flex justify-between opacity-80"><span className="h-2 w-2 rounded-full border border-white/[0.13] bg-[radial-gradient(circle_at_35%_30%,#f3f0df,#656b69_55%,#20272a)] shadow-[0_1px_2px_#000]"/><span className="h-2 w-2 rounded-full border border-white/[0.13] bg-[radial-gradient(circle_at_35%_30%,#f3f0df,#656b69_55%,#20272a)] shadow-[0_1px_2px_#000]"/></div>
                    <div className="mb-2 flex items-center justify-between border-b border-black/50 pb-2 text-[#f5f5f7]">
                      <div><div className="font-mono text-[8px] font-black tracking-[.18em] text-[#ffd60a]">DRIX / EQ-{String(i+1).padStart(2,"0")}</div><span className="text-[11px] font-black uppercase tracking-wide">{band.label}</span></div>
                      <div className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full border border-black/70 ${band.enabled ? "bg-[#30d158] shadow-[0_0_7px_#65e58a]" : "bg-[rgba(255,255,255,0.11)]"}`} /><button type="button" onClick={() => setSoloEqBandId(current => current === band.id ? null : band.id)} className="rounded border border-white/[0.16] bg-[rgba(255,255,255,0.07)] px-1.5 py-0.5 text-[8px] font-bold text-[#ffd60a]">{soloEqBandId === band.id ? "SOLO" : "S"}</button><input aria-label={band.label+" power"} type="checkbox" checked={band.enabled} onChange={e => setEqBands(prev => prev.map((b, idx) => idx === i ? { ...b, enabled: e.target.checked } : b))} className="accent-[#ffd60a]" /></div>
                    </div>
                    <div className="mb-2 grid grid-cols-3 gap-2 rounded-[3px] border border-white/[0.09] bg-[linear-gradient(180deg,#080d11,#20282d_45%,#090e12)] px-2 py-3 shadow-[inset_0_2px_7px_#000,inset_0_1px_1px_#ffffff22]">
                      {[{label:"FREQ",value:Math.max(0,Math.min(1,Math.log(band.freq/(band.type==="highpass"?20:band.type==="lowpass"?4000:40))/Math.log((band.type==="highpass"?300:20000)/(band.type==="highpass"?20:band.type==="lowpass"?4000:40)))),min:band.type==="highpass"?20:band.type==="lowpass"?4000:40,max:band.type==="highpass"?300:20000,step:1,onChange:(v:number)=>setEqBands(prev=>prev.map((b,idx)=>idx===i?{...b,freq:v}:b))},{label:"GAIN",value:(band.gain+15)/30,min:-15,max:15,step:0.1,onChange:(v:number)=>setEqBands(prev=>prev.map((b,idx)=>idx===i?{...b,gain:v}:b))},{label:"Q",value:(band.q-.3)/7.7,min:0.3,max:8,step:0.05,onChange:(v:number)=>setEqBands(prev=>prev.map((b,idx)=>idx===i?{...b,q:v}:b))}].map(dial=><label key={dial.label} className="flex min-w-0 flex-col items-center gap-1.5">
                        <span
                          role="slider"
                          aria-label={band.label+" "+dial.label+" rotary control"}
                          aria-valuemin={dial.min}
                          aria-valuemax={dial.max}
                          aria-valuenow={dial.label==="FREQ"?band.freq:dial.label==="GAIN"?band.gain:band.q}
                          tabIndex={0}
                          onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.dataset.startY=String(event.clientY);event.currentTarget.dataset.startValue=String(dial.value);}}
                          onPointerMove={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId))return;const start=Number(event.currentTarget.dataset.startValue??dial.value);const next=Math.max(0,Math.min(1,start+(Number(event.currentTarget.dataset.startY??event.clientY)-event.clientY)/180));const value=dial.label==="FREQ"?dial.min*Math.pow(dial.max/dial.min,next):dial.min+(dial.max-dial.min)*next;dial.onChange(dial.label==="FREQ"?Math.round(value):Number(value.toFixed(dial.label==="GAIN"?1:2)));}}
                          onKeyDown={event=>{if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;event.preventDefault();const current=dial.label==="FREQ"?band.freq:dial.label==="GAIN"?band.gain:band.q;const next=event.key==="Home"?dial.min:event.key==="End"?dial.max:Math.max(dial.min,Math.min(dial.max,current+(event.key==="ArrowUp"||event.key==="ArrowRight"?1:-1)*dial.step*(event.shiftKey?10:1)));dial.onChange(next);}}
                          className="relative block h-[58px] w-[58px] touch-none cursor-ns-resize select-none rounded-full border border-white/[0.16] bg-[radial-gradient(circle_at_34%_25%,#aeb2ae_0%,#656c6e_22%,#252d32_58%,#080c10_74%,#000_100%)] shadow-[inset_0_2px_3px_#ffffff88,inset_0_-5px_8px_#000,0_2px_4px_#000] outline-none focus-visible:ring-2 focus-visible:ring-[#ffd60a]/40"
                        >
                          {Array.from({length:11},(_,tick)=><i key={tick} className="pointer-events-none absolute left-1/2 top-1/2 h-[5px] w-px bg-white/[0.11]" style={{transform:`translate(-50%,-50%) rotate(${-135+tick*27}deg) translateY(-24px)`,opacity:tick===0||tick===10?0.55:0.9}}/>)}
                          <span className="pointer-events-none absolute left-1/2 top-[7px] h-[19px] w-[3px] origin-[50%_22px] rounded-full bg-[linear-gradient(90deg,#6d5a38,#f0d49a,#8e7448)] shadow-[0_0_2px_#000]" style={{transform:`translateX(-50%) rotate(${-135+dial.value*270}deg)`}}/>
                          <span className="pointer-events-none absolute inset-[13px] rounded-full border border-white/[0.16] bg-[radial-gradient(circle_at_35%_25%,#566168,#20272c_70%,#0a0e11)] shadow-[inset_0_1px_3px_#ffffff44,inset_0_-3px_5px_#000]"/>
                        </span><span className="font-mono text-[8px] font-black tracking-[.2em] text-[#a1a1aa]">{dial.label}</span>
                        <span className="font-mono text-[8px] tabular-nums text-[#f5f5f7]">{dial.label==="FREQ"?(band.freq>=1000?(band.freq/1000).toFixed(2)+"kHz":Math.round(band.freq)+"Hz"):dial.label==="GAIN"?(band.gain>0?"+":"")+band.gain.toFixed(1)+"dB":"Q "+band.q.toFixed(2)}</span>
                      </label>)}
                    </div>
                    <div className="mb-2 flex items-center justify-between border-y border-white/[0.16] py-1.5 font-mono text-[7px] tracking-[.16em] text-[#a1a1aa]"><span>DRIX PRECISION AUDIO · CLASS-A CONTROL</span><span>CH {String(i+1).padStart(2,"0")}</span></div>
                    <label className="block space-y-1">
                      <span className="text-[10px] text-[#a1a1aa]">Filter type</span>
                      <select value={band.type} onChange={e => setEqBands(prev => prev.map((b, idx) => idx === i ? { ...b, type: e.target.value as BiquadFilterType } : b))} className="h-7 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-1.5 text-[10px] text-white"><option value="peaking">Bell</option><option value="lowshelf">Low shelf</option><option value="highshelf">High shelf</option><option value="highpass">High-pass</option><option value="lowpass">Low-pass</option></select>
                    </label>
                    {(band.type === "highpass" || band.type === "lowpass") && <label className="block space-y-1"><span className="text-[10px] text-[#a1a1aa]">Slope</span><select value={band.slope ?? 12} onChange={e => setEqBands(prev => prev.map((b, idx) => idx === i ? { ...b, slope: Number(e.target.value) as 12 | 24 | 36 } : b))} className="h-7 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-1.5 text-[10px] text-white"><option value={12}>12 dB/oct</option><option value={24}>24 dB/oct</option><option value={36}>36 dB/oct</option></select></label>}
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                        <span>Freq</span>
                        <input aria-label={band.label+" frequency in Hz"} type="number" min={band.type === "highpass" ? 20 : band.type === "lowpass" ? 4000 : 40} max={band.type === "highpass" ? 300 : 20000} step={1} value={Math.round(band.freq)} onChange={e => { const minHz = band.type === "highpass" ? 20 : band.type === "lowpass" ? 4000 : 40; const maxHz = band.type === "highpass" ? 300 : 20000; const hz = Number(e.target.value); if (Number.isFinite(hz)) setEqBands(prev => prev.map((b, idx) => idx === i ? { ...b, freq: Math.max(minHz, Math.min(maxHz, hz)) } : b)); }} className="w-20 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-1 py-0.5 text-right font-mono text-[10px] text-[#f5f5f7]" />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1000}
                        step={1}
                        value={Math.round(Math.log(band.freq / (band.type === "highpass" ? 20 : band.type === "lowpass" ? 4000 : 40)) / Math.log((band.type === "highpass" ? 300 : 20000) / (band.type === "highpass" ? 20 : band.type === "lowpass" ? 4000 : 40)) * 1000)}
                        onChange={e => {
                          const minHz = band.type === "highpass" ? 20 : band.type === "lowpass" ? 4000 : 40;
                          const maxHz = band.type === "highpass" ? 300 : 20000;
                          const hz = minHz * Math.pow(maxHz / minHz, Number(e.target.value) / 1000);
                          setEqBands(prev => prev.map((b, idx) => idx === i ? { ...b, freq: hz } : b));
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                    {band.type !== "highpass" && band.type !== "lowpass" && (
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                          <span>Gain</span>
                          <span className="font-mono text-[#f5f5f7]">
                            {band.gain > 0 ? `+${band.gain.toFixed(1)}` : band.gain.toFixed(1)} dB
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-15}
                          max={15}
                          step={0.2}
                          value={band.gain}
                          onChange={e =>
                            setEqBands(prev =>
                              prev.map((b, idx) => (idx === i ? { ...b, gain: Number(e.target.value) } : b))
                            )
                          }
                          className="studio-slider w-full"
                        />
                      </label>
                    )}
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[10px] text-[#a1a1aa]">
                        <span>Q</span>
                        <span className="font-mono text-[#f5f5f7]">{band.q.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0.3}
                        max={8}
                        step={0.1}
                        value={band.q}
                        onChange={e =>
                          setEqBands(prev =>
                            prev.map((b, idx) => (idx === i ? { ...b, q: Number(e.target.value) } : b))
                          )
                        }
                        className="studio-slider w-full"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: DYNAMICS, MULTIBAND COMPRESSION & VOCAL CLEANUP */}
          {rackTab === "dynamics" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="studio-card space-y-3 rounded-md border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3.5 lg:col-span-2" aria-label="Intelligent Transient Designer">
                <div>
                  <h3 className="text-[12px] font-semibold text-[#f5f5f7]">DRIX Intelligent Transient Designer</h3>
                  <p className="mt-1 text-[9px] text-[#a1a1aa]">Fast peak envelope vs slower body envelope · configure the master FX rack module below</p>
                </div>
                <p className="text-[10px] leading-relaxed text-[#a1a1aa]">Enable “Intelligent Transient Designer” in the FX rack and adjust Attack and Sustain there. This uses linked-stereo envelope-following PCM processing on WAV export; it is not yet a real-time playback insert.</p>
              </section>
              <div className="studio-card space-y-3.5 rounded-md p-4">
                <div className="flex items-center justify-between border-b border-white/[0.09] pb-2">
                  <span className="text-[12.5px] font-medium text-white">Compressor & Gain Reduction</span>
                  <div className="flex items-center gap-3 text-[11px]">
                    <label className="flex items-center gap-1.5 text-[#a1a1aa]">
                      <input
                        type="checkbox"
                        checked={dynamics.multiband}
                        onChange={e => setDynamics(d => ({ ...d, multiband: e.target.checked }))}
                        className="accent-[#d11a2a]"
                      />
                      3-Band Multiband
                    </label>
                    <label className="flex items-center gap-1.5 text-[#a1a1aa]">
                      <input
                        type="checkbox"
                        checked={dynamics.compEnabled}
                        onChange={e => setDynamics(d => ({ ...d, compEnabled: e.target.checked }))}
                        className="accent-[#d11a2a]"
                      />
                      Active
                    </label>
                  </div>
                </div>

                {/* Live GR Meter */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                    <span>Gain Reduction</span>
                    <span className="font-mono text-white">-{liveMetrics.grDb.toFixed(1)} dB</span>
                  </div>
                  <div className="studio-well h-2.5 w-full overflow-hidden rounded border border-white/[0.09]">
                    <div
                      className="h-full bg-[#d11a2a] transition-all duration-75"
                      style={{ width: `${Math.min(100, (liveMetrics.grDb / 24) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ["Threshold", "threshold", -48, 0, 1, "dB"],
                      ["Ratio", "ratio", 1, 20, 0.5, ":1"],
                      ["Attack", "attack", 0.001, 0.1, 0.002, "s"],
                      ["Release", "release", 0.05, 1.0, 0.02, "s"],
                      ["Knee", "knee", 0, 30, 1, "dB"],
                      ["Makeup Gain", "makeupDb", 0, 18, 0.5, "dB"]
                    ] as const
                  ).map(([label, key, min, max, step, unit]) => (
                    <label key={key} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                        <span>{label}</span>
                        <span className="font-mono text-[#f5f5f7]">
                          {Number(dynamics[key]).toFixed(key === "attack" ? 3 : 1)} {unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={dynamics[key]}
                        onChange={e => setDynamics(d => ({ ...d, [key]: Number(e.target.value) }))}
                        className="studio-slider w-full"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="studio-card space-y-3.5 rounded-md p-4">
                <div className="border-b border-white/[0.09] pb-2 text-[12.5px] font-medium text-white">
                  Vocal Cleanup, De-Esser, Gate & Restoration
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                      <span>De-Esser Cut</span>
                      <span className="font-mono text-[#f5f5f7]">-{dynamics.deEsserAmount.toFixed(1)} dB</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      step={0.5}
                      value={dynamics.deEsserAmount}
                      onChange={e => setDynamics(d => ({ ...d, deEsserAmount: Number(e.target.value) }))}
                      className="studio-slider w-full"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                      <span>De-Esser Freq</span>
                      <span className="font-mono text-[#f5f5f7]">{dynamics.deEsserFreq} Hz</span>
                    </div>
                    <input
                      type="range"
                      min={4500}
                      max={9500}
                      step={100}
                      value={dynamics.deEsserFreq}
                      onChange={e => setDynamics(d => ({ ...d, deEsserFreq: Number(e.target.value) }))}
                      className="studio-slider w-full"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                      <span>Room & Echo Reduction</span>
                      <span className="font-mono text-[#f5f5f7]">{dynamics.roomDenoise}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={dynamics.roomDenoise}
                      onChange={e => setDynamics(d => ({ ...d, roomDenoise: Number(e.target.value) }))}
                      className="studio-slider w-full"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                      <span>Noise Gate / Breath</span>
                      <span className="font-mono text-[#f5f5f7]">{dynamics.gateThreshold} dB</span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={-10}
                      value={dynamics.gateThreshold}
                      onChange={e => setDynamics(d => ({ ...d, gateThreshold: Number(e.target.value) }))}
                      className="studio-slider w-full"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1 text-[11.5px]">
                  <label className="flex items-center justify-between rounded border border-white/[0.09] bg-[rgba(24,24,30,0.58)] px-2.5 py-2">
                    <span className="text-[#a1a1aa]">Mains Hum Removal</span>
                    <select
                      value={dynamics.humRemoval}
                      onChange={e =>
                        setDynamics(d => ({ ...d, humRemoval: e.target.value as DynamicsSettings["humRemoval"] }))
                      }
                      className="rounded border border-[var(--hairline-strong)] bg-[var(--canvas)] px-1.5 py-0.5 font-mono text-[10.5px] text-white"
                    >
                      <option value="off">Off</option>
                      <option value="50hz">50 Hz</option>
                      <option value="60hz">60 Hz</option>
                    </select>
                  </label>
                  <label className="flex items-center justify-between rounded border border-white/[0.09] bg-[rgba(24,24,30,0.58)] px-2.5 py-2">
                    <span className="text-[#a1a1aa]">Plosive Pop Filter</span>
                    <input
                      type="checkbox"
                      checked={dynamics.plosiveFilter}
                      onChange={e => setDynamics(d => ({ ...d, plosiveFilter: e.target.checked }))}
                      className="accent-[#d11a2a]"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded border border-white/[0.09] bg-[rgba(24,24,30,0.58)] px-2.5 py-2">
                    <span className="text-[#a1a1aa]">Voice Isolation Focus</span>
                    <input
                      type="checkbox"
                      checked={dynamics.voiceIsolate}
                      onChange={e => setDynamics(d => ({ ...d, voiceIsolate: e.target.checked }))}
                      className="accent-[#d11a2a]"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded border border-white/[0.09] bg-[rgba(24,24,30,0.58)] px-2.5 py-2">
                    <span className="text-[#a1a1aa]">De-Esser Active</span>
                    <input
                      type="checkbox"
                      checked={dynamics.deEsserEnabled}
                      onChange={e => setDynamics(d => ({ ...d, deEsserEnabled: e.target.checked }))}
                      className="accent-[#d11a2a]"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: VOCAL PITCH CORRECTION & AUTO-TUNE DSP */}
          {rackTab === "pitch" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
              <div className="studio-well flex flex-col items-center justify-center rounded-md border border-white/[0.09] p-5 text-center">
                <span className="text-[11px] font-medium text-[#a1a1aa]">
                  Live Pitch Detector
                </span>
                <div className="mt-2 font-mono text-4xl font-semibold text-white">
                  {liveMetrics.note}
                </div>
                <div className="mt-1 font-mono text-[12px] text-[#a1a1aa]">
                  {liveMetrics.hz > 0 ? `${liveMetrics.hz} Hz` : "Play vocal track to detect"}
                </div>
                <div className="mt-4 w-full space-y-1.5 border-t border-white/[0.09] pt-3 text-[11px] text-[#a1a1aa]">
                  <div>Target Scale: <strong className="text-white">{NOTE_NAMES[pitchKey]} {pitchScale}</strong></div>
                  <div>Active Track: <strong className="text-white">{activeTrack?.name ?? "None"}</strong></div>
                </div>
              </div>

              <div className="studio-card space-y-4 rounded-md p-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#a1a1aa]">Musical Key</span>
                    <select
                      value={pitchKey}
                      onChange={e => setPitchKey(Number(e.target.value))}
                      className="h-8 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 font-mono text-[12px] text-white"
                    >
                      {NOTE_NAMES.map((n, idx) => (
                        <option key={n} value={idx}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#a1a1aa]">Scale</span>
                    <select
                      value={pitchScale}
                      onChange={e => setPitchScale(e.target.value as ScaleType)}
                      className="h-8 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 text-[12px] text-white"
                    >
                      <option value="chromatic">Chromatic</option>
                      <option value="major">Major</option>
                      <option value="minor">Minor</option>
                      <option value="pentatonic">Pentatonic</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#a1a1aa]">Tuning Style</span>
                    <select
                      value={pitchMode}
                      onChange={e => setPitchMode(e.target.value as "natural" | "robotic")}
                      className="h-8 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 text-[12px] text-white"
                    >
                      <option value="natural">Natural Vocal Correction</option>
                      <option value="robotic">Hard Creative Auto-Tune</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                      <span>Formant Shift</span>
                      <span className="font-mono text-white">{formantShift > 0 ? `+${formantShift}` : formantShift}</span>
                    </div>
                    <input
                      type="range"
                      min={-12}
                      max={12}
                      step={1}
                      value={formantShift}
                      onChange={e => setFormantShift(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                      <span>Retune Speed</span>
                      <span className="font-mono text-white">{Math.round(pitchSpeed * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={Math.round(pitchSpeed * 100)}
                      onChange={e => setPitchSpeed(Number(e.target.value) / 100)}
                      className="studio-slider w-full"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#a1a1aa]">
                      <span>Correction Strength</span>
                      <span className="font-mono text-white">{Math.round(pitchStrength * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round(pitchStrength * 100)}
                      onChange={e => setPitchStrength(Number(e.target.value) / 100)}
                      className="studio-slider w-full"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!activeTrack || processingPitch}
                    onClick={() => void handleApplyPitchCorrection()}
                    className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
                  >
                    <AudioLines className="h-3.5 w-3.5" />
                    {processingPitch ? `Processing Auto-Tune ${pitchProgress}%…` : "Apply Non-Destructive Pitch Correction"}
                  </button>
                  <button
                    type="button"
                    disabled={!activeTrack}
                    onClick={handleRevertPitch}
                    className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded px-3 text-[12px] text-[#f5f5f7] disabled:opacity-40 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Revert Original Vocal
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CHAINABLE / REORDERABLE FX RACK & 3D SOUND DIRECTION */}
          {rackTab === "fx" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_270px]">
              <section className="studio-card space-y-3 rounded-md border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3.5 lg:col-span-2" aria-label="Modular FX routing and modulation matrix">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[12px] font-semibold text-[#f5f5f7]">DRIX Modular FX Designer</h3>
                    <p className="mt-1 text-[9px] text-[#a1a1aa]">Each enabled module can run serially or as a parallel blend into the next stage.</p>
                  </div>
                  <span className="font-mono text-[8px] tracking-wider text-[#a1a1aa]">LIVE GRAPH ROUTING</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2 py-1 text-[9px] font-mono text-[#f5f5f7]">INPUT</span>
                  {fxRack.filter(slot => slot.enabled).map(slot => (
                    <div key={slot.id} className="flex items-center gap-1">
                      <span className="text-[#71717a]">→</span>
                      <span className={`rounded border px-2 py-1 text-[9px] font-mono ${slot.routingMode === "parallel" ? "border-white/[0.20] bg-[rgba(255,255,255,0.07)] text-[#ffd60a]" : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#f5f5f7]"}`}>
                        {slot.label}{slot.routingMode === "parallel" ? " · PARALLEL" : " · SERIAL"}
                      </span>
                    </div>
                  ))}
                  <span className="text-[#71717a]">→</span>
                  <span className="rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2 py-1 text-[9px] font-mono text-[#f5f5f7]">OUTPUT</span>
                  {!fxRack.some(slot => slot.enabled) && <span className="text-[9px] text-[#a1a1aa]">Enable an effect to build the signal path.</span>}
                </div>
                <div className="border-t border-white/[0.13] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-[11px] font-semibold text-[#f5f5f7]">FX Modulation Matrix</h4>
                      <p className="mt-1 text-[9px] text-[#a1a1aa]">Route an LFO, one-shot envelope or audio-rate signal to a supported FX parameter.</p>
                    </div>
                    <label className="flex items-center gap-2 text-[10px] text-[#f5f5f7]">
                      <input type="checkbox" checked={fxModulation.enabled} onChange={event => setFxModulation(value => ({ ...value, enabled: event.target.checked }))} className="accent-[#d11a2a]"/>
                      Enable modulation route
                    </label>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
                    <label className="space-y-1 text-[9px] text-[#a1a1aa]">Source
                      <select value={fxModulation.source} onChange={event => setFxModulation(value => ({ ...value, source: event.target.value as FxModulationRoute["source"] }))} className="w-full rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2 text-[10px] text-white">
                        <option value="lfo">LFO · cyclic</option><option value="envelope">Envelope · one-shot</option><option value="audio">Audio signal · audio-rate</option>
                      </select>
                    </label>
                    <label className="space-y-1 text-[9px] text-[#a1a1aa]">Target effect
                      <select value={fxModulation.targetSlotId} onChange={event => setFxModulation(value => ({ ...value, targetSlotId: event.target.value, targetParam: "mix" }))} className="w-full rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2 text-[10px] text-white">
                        {fxRack.map(slot => <option key={slot.id} value={slot.id}>{slot.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1 text-[9px] text-[#a1a1aa]">Target parameter
                      <select value={modulationParams.includes(fxModulation.targetParam) ? fxModulation.targetParam : "mix"} onChange={event => setFxModulation(value => ({ ...value, targetParam: event.target.value as FxModulationRoute["targetParam"] }))} className="w-full rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2 text-[10px] text-white">
                        {modulationParams.map(param => <option key={param} value={param}>{param.toUpperCase()}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1 text-[9px] text-[#a1a1aa]">Modulation depth · {fxModulation.amount.toFixed(2)}
                      <input type="range" min={0} max={0.5} step={0.01} value={fxModulation.amount} onChange={event => setFxModulation(value => ({ ...value, amount: Number(event.target.value) }))} className="studio-slider w-full" disabled={!fxModulation.enabled}/>
                    </label>
                    {fxModulation.source === "lfo" && <label className="space-y-1 text-[9px] text-[#a1a1aa]">LFO rate · {fxModulation.rateHz.toFixed(2)} Hz
                      <input type="range" min={0.05} max={20} step={0.05} value={fxModulation.rateHz} onChange={event => setFxModulation(value => ({ ...value, rateHz: Number(event.target.value) }))} className="studio-slider w-full" disabled={!fxModulation.enabled}/>
                    </label>}
                    {fxModulation.source === "envelope" && <>
                      <label className="space-y-1 text-[9px] text-[#a1a1aa]">Attack · {fxModulation.attackMs} ms<input type="range" min={1} max={500} value={fxModulation.attackMs} onChange={event => setFxModulation(value => ({ ...value, attackMs: Number(event.target.value) }))} className="studio-slider w-full" disabled={!fxModulation.enabled}/></label>
                      <label className="space-y-1 text-[9px] text-[#a1a1aa]">Decay · {fxModulation.decayMs} ms<input type="range" min={1} max={1500} value={fxModulation.decayMs} onChange={event => setFxModulation(value => ({ ...value, decayMs: Number(event.target.value) }))} className="studio-slider w-full" disabled={!fxModulation.enabled}/></label>
                      <label className="space-y-1 text-[9px] text-[#a1a1aa]">Release · {fxModulation.releaseMs} ms<input type="range" min={5} max={3000} value={fxModulation.releaseMs} onChange={event => setFxModulation(value => ({ ...value, releaseMs: Number(event.target.value) }))} className="studio-slider w-full" disabled={!fxModulation.enabled}/></label>
                    </>}
                  </div>
                  <p className="mt-2 text-[9px] text-[#a1a1aa]">Modulation targets are available only when the target effect is enabled and exposes that parameter. Audio-rate modulation uses the pre-rack input signal; envelope mode is a one-shot triggered at playback/render start.</p>
                </div>
              </section>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {fxRack.map((slot, idx) => (
                  <div
                    key={slot.id}
                    className={`studio-card space-y-2.5 rounded-md p-3 ${
                      slot.enabled ? "border-white/[0.20] shadow-[0_0_24px_rgba(50,180,220,.09)]" : "border-white/[0.13] opacity-85"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-[12px] font-medium text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={slot.enabled}
                          onChange={e =>
                            setFxRack(prev =>
                              prev.map((s, i) => (i === idx ? { ...s, enabled: e.target.checked } : s))
                            )
                          }
                          className="accent-[#d11a2a]"
                        />
                        {slot.label}
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveFxSlot(idx, -1)}
                          className="rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] p-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                          title="Move earlier in FX chain"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveFxSlot(idx, 1)}
                          className="rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] p-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                          title="Move later in FX chain"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <FxEffectVisual slot={slot} />
                    {slot.type === "transient" && <p className="text-[9px] text-[#a1a1aa]">Envelope-following DSP is applied on WAV export; real-time insert processing is a separate milestone.</p>}
                    <div className="flex flex-wrap items-center gap-2 rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-1.5">
                      <span className="text-[9px] text-[#a1a1aa]">Routing</span>
                      <select value={slot.routingMode ?? "serial"} onChange={event => setFxRack(prev => prev.map((item, i) => i === idx ? { ...item, routingMode: event.target.value as "serial" | "parallel" } : item))} className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-1 text-[9px] text-white">
                        <option value="serial">Serial</option><option value="parallel">Parallel</option>
                      </select>
                      {slot.routingMode === "parallel" && <label className="flex flex-1 items-center gap-2 text-[9px] text-[#a1a1aa]">Blend {Math.round((slot.parallelMix ?? 0.5) * 100)}%
                        <input type="range" min={0} max={100} value={Math.round((slot.parallelMix ?? 0.5) * 100)} onChange={event => setFxRack(prev => prev.map((item, i) => i === idx ? { ...item, parallelMix: Number(event.target.value) / 100 } : item))} className="studio-slider min-w-16 flex-1"/>
                      </label>}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {slot.type === "stereo_width" ? (
                        <label className="col-span-2 space-y-1">
                          <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                            <span>Stereo Width (0% Mono · 100% Normal · 200% Wide)</span>
                            <span className="font-mono text-white">{Math.round(slot.param3 ?? 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={200}
                            value={slot.param3 ?? 100}
                            onChange={e =>
                              setFxRack(prev =>
                                prev.map((s, i) => (i === idx ? { ...s, param3: Number(e.target.value) } : s))
                              )
                            }
                            className="studio-slider w-full"
                          />
                        </label>
                      ) : slot.type === "spatial_3d" ? (
                        <>
                          <label className="space-y-1">
                            <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                              <span>Azimuth Direction</span>
                              <span className="font-mono text-white">{Math.round(slot.param3 ?? 0)}°</span>
                            </div>
                            <input
                              type="range"
                              min={-180}
                              max={180}
                              value={slot.param3 ?? 0}
                              onChange={e =>
                                setFxRack(prev =>
                                  prev.map((s, i) => (i === idx ? { ...s, param3: Number(e.target.value) } : s))
                                )
                              }
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="space-y-1">
                            <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                              <span>Distance Depth</span>
                              <span className="font-mono text-white">{Math.round(slot.param2 * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={Math.round(slot.param2 * 100)}
                              onChange={e =>
                                setFxRack(prev =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, param2: Number(e.target.value) / 100 } : s
                                  )
                                )
                              }
                              className="studio-slider w-full"
                            />
                          </label>
                        </>
                      ) : (
                        <>
                          <label className="space-y-1">
                            <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                              <span>Wet / Dry Blend</span>
                              <span className="font-mono text-white">{Math.round(slot.mix * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={Math.round(slot.mix * 100)}
                              onChange={e =>
                                setFxRack(prev =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, mix: Number(e.target.value) / 100 } : s
                                  )
                                )
                              }
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="space-y-1">
                            <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                              <span>{slot.type === "saturation" || slot.type === "distortion" ? "Drive" : slot.type === "exciter" ? "Harmonic Amount" : slot.type === "reverb" || slot.type === "convolution" ? "Decay Time" : slot.type === "delay" || slot.type === "echo" ? "Delay Time" : slot.type === "chorus" || slot.type === "flanger" || slot.type === "phaser" || slot.type === "tremolo" ? "Modulation Rate" : slot.type === "spectral_orbit" ? "Orbit Speed" : slot.type === "vibrato" ? "Vibrato Rate" : slot.type === "micro_pitch" ? "Detune Rate" : slot.type === "transient" ? "Attack Amount" : "Effect Depth"}</span>
                              <span className="font-mono text-white">{Math.round(slot.param1 * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={Math.round(slot.param1 * 100)}
                              onChange={e =>
                                setFxRack(prev =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, param1: Number(e.target.value) / 100 } : s
                                  )
                                )
                              }
                              className="studio-slider w-full"
                            />
                          </label>
                        </>
                      )}
                      {!["stereo_width", "spatial_3d", "saturation", "distortion"].includes(slot.type) && (
                        <label className="col-span-2 space-y-1">
                          <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                            <span>{slot.type === "exciter" ? "Harmonic Brightness" : slot.type === "chorus" || slot.type === "flanger" ? "Modulation Depth" : slot.type === "phaser" ? "Sweep Depth" : slot.type === "tremolo" ? "Amplitude Depth" : slot.type === "delay" || slot.type === "echo" ? "Feedback" : slot.type === "reverb" || slot.type === "convolution" ? "High-Frequency Damping" : slot.type === "spectral_orbit" ? "Spatial Depth" : slot.type === "vibrato" ? "Pitch Depth" : slot.type === "micro_pitch" ? "Detune Amount" : slot.type === "transient" ? "Sustain Amount" : "Character"}</span>
                            <span className="font-mono text-white">{Math.round(slot.param2 * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round(slot.param2 * 100)}
                            onChange={e => setFxRack(prev => prev.map((s, i) => i === idx ? { ...s, param2: Number(e.target.value) / 100 } : s))}
                            className="studio-slider w-full"
                          />
                        </label>
                      )}
                    </div>
                    {slot.type === "spectral_orbit" && (
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                          <span>Orbit Radius</span>
                          <span className="font-mono text-white">{Math.round(slot.param3 ?? 110)}%</span>
                        </div>
                        <input type="range" min={20} max={220} value={slot.param3 ?? 110}
                          onChange={e => setFxRack(prev => prev.map((s, i) => i === idx ? { ...s, param3: Number(e.target.value) } : s))}
                          className="studio-slider w-full" />
                      </label>
                    )}
                    {slot.type === "spatial_3d" && (
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[10.5px] text-[#a1a1aa]">
                          <span>Elevation</span>
                          <span className="font-mono text-white">{Math.round((slot.param1 - 0.5) * 180)}°</span>
                        </div>
                        <input type="range" min={0} max={100} value={Math.round(slot.param1 * 100)}
                          onChange={e => setFxRack(prev => prev.map((s, i) => i === idx ? { ...s, param1: Number(e.target.value) / 100 } : s))}
                          className="studio-slider w-full" />
                      </label>
                    )}
                  </div>
                ))}
              </div>

              {/* HRTF source position shown as a projected 3D coordinate view */}
              <div className="studio-card flex flex-col items-center justify-between rounded-md p-4">
                <div className="w-full text-center">
                  <div className="text-[12px] font-medium text-white">3D HRTF Source Position</div>
                  <div className="text-[10.5px] text-[#71717a]">Projected azimuth · elevation · distance</div>
                </div>
                {(() => {
                  const azimuth = ((spatialSlot?.param3 ?? 0) * Math.PI) / 180;
                  const elevation = ((spatialSlot?.param1 ?? 0.5) - 0.5) * 2.5;
                  const distance = 1 + (spatialSlot?.param2 ?? 0.4) * 4;
                  const normalizedDistance = distance / 5;
                  const x = 100 + Math.sin(azimuth) * normalizedDistance * 66;
                  const y = 80 - Math.sin(elevation) * 43 + Math.cos(azimuth) * normalizedDistance * 16;
                  return (
                    <svg viewBox="0 0 200 160" role="img" aria-label={`HRTF source at ${Math.round(spatialSlot?.param3 ?? 0)} degrees azimuth and ${Math.round(elevation * 57.2958)} degrees elevation`} className="my-3 h-44 w-full max-w-[230px]">
                      <ellipse cx="100" cy="80" rx="76" ry="25" fill="none" stroke="#374053" strokeWidth="1"/>
                      <ellipse cx="100" cy="80" rx="52" ry="17" fill="none" stroke="#272e3b" strokeWidth="1"/>
                      <ellipse cx="100" cy="80" rx="27" ry="9" fill="none" stroke="#272e3b" strokeWidth="1"/>
                      <path d="M24 80 H176 M100 18 V142 M39 42 L161 118 M39 118 L161 42" stroke="#252e3b" strokeWidth="1"/>
                      <path d="M100 80 L100 25" stroke="#64748b" strokeDasharray="3 3"/>
                      <path d={`M100 80 L${x} ${y}`} stroke={spatialSlot?.enabled ? "#68c9ff" : "#7f8998"} strokeWidth="1.5" strokeDasharray="4 3"/>
                      <circle cx="100" cy="80" r="3" fill="#64748b"/>
                      <circle cx={x} cy={y} r={4 + normalizedDistance * 3} fill={spatialSlot?.enabled ? "#9edcff" : "#a1a1aa"} stroke="#07111c" strokeWidth="2"/>
                      <text x="100" y="12" textAnchor="middle" fill="#94a3b8" fontSize="8">UP</text>
                      <text x="100" y="155" textAnchor="middle" fill="#94a3b8" fontSize="8">DOWN</text>
                      <text x="9" y="83" fill="#94a3b8" fontSize="8">L</text>
                      <text x="184" y="83" fill="#94a3b8" fontSize="8">R</text>
                    </svg>
                  );
                })()}
                <div className="text-center font-mono text-[10px] text-[#a1a1aa]">
                  <div>Azimuth {Math.round(spatialSlot?.param3 ?? 0)}° · Elevation {Math.round(((spatialSlot?.param1 ?? 0.5) - 0.5) * 143.24)}°</div>
                  <div className="mt-1">{spatialSlot?.enabled ? "HRTF PROCESSOR ENABLED" : "HRTF PROCESSOR DISABLED"} · Position preview</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MASTER BUS, LOUDNESS, PHASE CORRELATION & HI-RES EXPORT */}
          {rackTab === "master" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr_320px]">
              {/* Stereo Goniometer & Phase Correlation */}
              <div className="studio-card space-y-3 rounded-md p-3.5">
                <div className="text-[11.5px] font-medium text-white">Stereo Vectorscope & Phase</div>
                <div className="studio-well overflow-hidden rounded border border-white/[0.09]">
                  <canvas ref={goniometerCanvasRef} width={200} height={150} className="h-[150px] w-full" />
                </div>
                <StereoFieldMonitor samples={stereoFieldSamples} phaseCorrelation={liveMetrics.phase} monoCompatibilityDb={liveMetrics.monoCompatibilityDb}/>
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-[#a1a1aa]">
                    <span>-1 (OUT)</span>
                    <span className="text-white">PHASE {liveMetrics.phase.toFixed(2)}</span>
                    <span>+1 (MONO)</span>
                  </div>
                  <div className="studio-well relative h-2 rounded border border-white/[0.09]">
                    <div
                      className="absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-sm bg-[#f5f5f7]"
                      style={{ left: `${((liveMetrics.phase + 1) / 2) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* DRIX analog-style mastering hardware: every control is bound to the existing master signal chain. */}
              <div className="overflow-hidden rounded-sm border-[5px] border-white/[0.13] bg-white/[0.11] text-[#71717a] shadow-[inset_0_0_0_2px_#e5e3d9,0_12px_28px_#0009]">
                <div className="flex items-center justify-between border-b border-white/[0.20] bg-gradient-to-r from-white/[0.06] via-white/[0.06] to-[rgba(18,18,24,0.58)] px-3 py-2 font-mono text-[9px] tracking-[0.16em] text-[#ffd60a]">
                  <span>DRIX MASTERING · WHITE 2A LEVELING AMPLIFIER</span>
                  <span className="text-[#30d158]">MASTER INSERT</span>
                </div>
                <div className="grid gap-3 p-3 md:grid-cols-[1fr_1.2fr_1fr] md:items-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="text-[9px] font-bold tracking-[0.16em] text-[#71717a]">INPUT / OUTPUT</div>
                    <div className="flex h-24 w-full flex-col justify-center gap-2 rounded border border-white/[0.20] bg-white/[0.11] p-2 shadow-inner">
                      {[
                        { label: "LEFT", value: liveMetrics.peakDb },
                        { label: "RIGHT", value: liveMetrics.peakDb }
                      ].map(meter => <div key={meter.label}><div className="mb-1 flex justify-between font-mono text-[8px] text-[#71717a]"><span>{meter.label}</span><span>{meter.value.toFixed(1)} dBFS</span></div><div className="h-2 overflow-hidden rounded-sm border border-white/[0.13] bg-[rgba(255,255,255,0.07)]"><div className="h-full bg-gradient-to-r from-white/[0.11] via-[#ffd60a] to-[#d11a2a]" style={{ width: `${Math.max(0, Math.min(100, (meter.value + 60) / 60 * 100))}%` }}/></div></div>)}
                    </div>
                    <span className="font-mono text-[8px] text-[#71717a]">LIVE SAMPLE PEAK · STEREO LINKED</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="mb-2 text-[9px] font-bold tracking-[0.16em] text-[#71717a]">MASTER VU / PEAK METER</div>
                    <div className="relative w-full max-w-[300px] rounded-md border-[7px] border-white/[0.09] bg-[#ffd60a] p-2 shadow-[inset_0_0_12px_#5e4c2c]">
                      <svg viewBox="0 0 300 112" role="img" aria-label={`Live master peak meter: ${liveMetrics.peakDb.toFixed(1)} dBFS`} className="w-full">
                        <path d="M22 91 A128 78 0 0 1 278 91" fill="none" stroke="#4a4437" strokeWidth="3"/>
                        {Array.from({length: 21},(_,i)=>{const angle=(-180+i*9)*Math.PI/180;const x1=150+Math.cos(angle)*108;const y1=91+Math.sin(angle)*62;const x2=150+Math.cos(angle)*118;const y2=91+Math.sin(angle)*72;return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#494335" strokeWidth={i%5===0?2:1}/>;})}
                        <text x="26" y="104" fill="#4c4639" fontSize="9">-60</text><text x="140" y="18" fill="#4c4639" fontSize="9">-18</text><text x="262" y="104" fill="#9d3028" fontSize="9">0 dBFS</text>
                        <line x1="150" y1="91" x2={150+Math.cos((-180+Math.max(0,Math.min(60,(liveMetrics.peakDb+60)))*3)*Math.PI/180)*102} y2={91+Math.sin((-180+Math.max(0,Math.min(60,(liveMetrics.peakDb+60)))*3)*Math.PI/180)*102} stroke="#b52f28" strokeWidth="3" strokeLinecap="round"/>
                        <circle cx="150" cy="91" r="7" fill="#35332e"/><text x="150" y="49" textAnchor="middle" fill="#4a463a" fontSize="9" fontWeight="bold">DRIX ANALOG METER</text>
                      </svg>
                    </div>
                    <div className="mt-2 font-mono text-[10px] font-bold text-[#71717a]">{liveMetrics.peakDb.toFixed(1)} dBFS <span className="ml-2 text-[8px] font-normal">TRUE PEAK {liveMetrics.truePeakDb.toFixed(1)} dBTP</span></div>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="text-[9px] font-bold tracking-[0.16em] text-[#71717a]">PROCESSOR STATUS</div>
                    <label className="flex w-full items-center justify-between rounded border border-white/[0.20] bg-white/[0.11] px-2 py-2 text-[9px] font-bold"><span>GLUE COMPRESSOR</span><input type="checkbox" checked={mastering.masterComp} onChange={e=>setMastering(m=>({...m,masterComp:e.target.checked}))} className="h-4 w-4 accent-[#d11a2a]"/></label>
                    <label className="flex w-full items-center justify-between rounded border border-white/[0.20] bg-white/[0.11] px-2 py-2 text-[9px] font-bold"><span>LOOKAHEAD LIMITER</span><input type="checkbox" checked={mastering.masterLimiter} onChange={e=>setMastering(m=>({...m,masterLimiter:e.target.checked}))} className="h-4 w-4 accent-[#d11a2a]"/></label>
                    <div className={`h-3 w-3 rounded-full border border-[#ff3746]/50 ${mastering.masterLimiter?"bg-[#d11a2a] shadow-[0_0_10px_#f04438]":"bg-[rgba(255,255,255,0.11)]"}`} aria-label={mastering.masterLimiter?"Limiter active":"Limiter bypassed"}/>
                    <span className="font-mono text-[8px] text-[#71717a]">{mastering.masterLimiter?"LIMITER ACTIVE":"LIMITER BYPASSED"}</span>
                  </div>
                </div>
                <div className="grid gap-3 border-t border-white/[0.20] bg-gradient-to-b from-white/[0.11] to-white/[0.11] p-3 sm:grid-cols-2">
                  <label className="space-y-1"><span className="flex justify-between text-[9px] font-bold text-[#71717a]"><span>OUTPUT GAIN</span><strong>{mastering.masterGainDb>0?"+":""}{mastering.masterGainDb.toFixed(1)} dB</strong></span><input aria-label="Master hardware output gain" type="range" min={-12} max={12} step={0.5} value={mastering.masterGainDb} onChange={e=>setMastering(m=>({...m,masterGainDb:Number(e.target.value)}))} className="w-full accent-[#d11a2a]"/></label>
                  <label className="space-y-1"><span className="flex justify-between text-[9px] font-bold text-[#71717a]"><span>PEAK CEILING</span><strong>{mastering.limiterCeilingDb.toFixed(1)} dBFS</strong></span><input aria-label="Master hardware limiter ceiling" type="range" min={-6} max={-0.1} step={0.1} value={mastering.limiterCeilingDb} onChange={e=>setMastering(m=>({...m,limiterCeilingDb:Number(e.target.value)}))} className="w-full accent-[#d11a2a]"/></label>
                </div>
                <div className="border-t border-white/[0.20] bg-[rgba(255,255,255,0.07)] p-3 text-[#f5f5f7]"><div className="mb-3 flex justify-between font-mono text-[9px] tracking-widest"><span>DRIX MASTER RACK · REAL OFFLINE DSP</span><span>EXPORT SIGNAL PATH</span></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{([{label:"LOW SHELF",key:"lowShelfDb",min:-12,max:12,step:.5,unit:"dB"},{label:"PRESENCE BELL",key:"bellDb",min:-12,max:12,step:.5,unit:"dB"},{label:"AIR SHELF",key:"airDb",min:-12,max:12,step:.5,unit:"dB"},{label:"COMP THRESHOLD",key:"compThresholdDb",min:-48,max:0,step:1,unit:"dB"},{label:"COMP RATIO",key:"compRatio",min:1,max:12,step:.1,unit:":1"},{label:"ATTACK",key:"compAttackMs",min:.1,max:100,step:.1,unit:"ms"},{label:"RELEASE",key:"compReleaseMs",min:5,max:500,step:1,unit:"ms"},{label:"MAKEUP",key:"compMakeupDb",min:0,max:18,step:.5,unit:"dB"},{label:"TAPE DRIVE",key:"saturationDrive",min:0,max:1,step:.01,unit:""},{label:"TAPE MIX",key:"saturationMix",min:0,max:1,step:.01,unit:""},{label:"STEREO WIDTH",key:"stereoWidth",min:0,max:200,step:1,unit:"%"}] as const).map(x=><label key={x.key} className="space-y-1"><span className="flex justify-between font-mono text-[8px] text-[#a1a1aa]"><span>{x.label}</span><b className="text-white">{mastering[x.key].toFixed(x.step<1?1:0)} {x.unit}</b></span><input aria-label={x.label} type="range" min={x.min} max={x.max} step={x.step} value={mastering[x.key]} onChange={e=>setMastering(m=>({...m,[x.key]:Number(e.target.value)}))} className="w-full accent-[#ffd60a]"/></label>)}</div><p className="mt-3 font-mono text-[8px] text-[#a1a1aa]">PROCESS ORDER: TONE → LINKED COMPRESSOR → TAPE SATURATION → MID/SIDE WIDTH → PEAK LIMITER. Applies during master WAV render; original tracks remain untouched.</p></div>

                <section className="border-t-[5px] border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3 text-[#f5f5f7] shadow-[inset_0_1px_0_#555]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><div className="font-mono text-[11px] font-bold tracking-[.2em] text-[#ffd60a]">DRIX HARDWARE INSERT BAY</div><div className="mt-1 text-[9px] text-[#a1a1aa]">56 original processor models · individual inserts · offline master signal path</div></div><div className="rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-2 py-1 font-mono text-[9px] text-[#ffd60a]">{mastering.hardwareRack.length} INSERTS LOADED</div></div>
                  <div className="mb-3 flex flex-wrap gap-2"><select aria-label="Select mastering hardware processor" id="drix-master-hardware-select" className="min-w-[220px] flex-1 rounded border border-white/[0.20] bg-[rgba(255,255,255,0.07)] px-3 py-2 text-[10px] text-white"><option value="">Choose a hardware processor to insert…</option>{MASTER_HARDWARE_LIBRARY.map(p=><option key={p.id} value={p.id}>{p.name} · {p.family.toUpperCase()}</option>)}</select><button type="button" onClick={()=>{const el=document.getElementById("drix-master-hardware-select") as HTMLSelectElement|null;const id=el?.value;if(!id)return;setMastering(m=>({...m,hardwareRack:[...m.hardwareRack,createMasterHardwareSlot(id,m.hardwareRack.length+1)]}));el.value="";}} className="rounded border border-white/[0.20] bg-gradient-to-b from-[#ffd60a] to-[rgba(255,214,10,0.14)] px-4 py-2 font-mono text-[9px] font-bold text-[#71717a] hover:brightness-110">+ INSERT PROCESSOR</button></div>
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{mastering.hardwareRack.map((slot,index)=>{const plugin=MASTER_HARDWARE_LIBRARY.find(p=>p.id===slot.pluginId);if(!plugin)return null;const face=plugin.skin==="ivory"?"from-white/[0.11] to-white/[0.11] text-[#71717a]":plugin.skin==="bronze"?"from-[rgba(255,214,10,0.14)] to-[rgba(18,18,24,0.58)] text-[#ffd60a]":plugin.skin==="blue"?"from-white/[0.11] to-[rgba(18,18,24,0.58)] text-[#f5f5f7]":"from-white/[0.11] to-[rgba(18,18,24,0.58)] text-[#f5f5f7]";return <article key={slot.id} className={`overflow-hidden rounded border-[3px] border-white/[0.13] bg-gradient-to-b ${face} shadow-[inset_0_1px_3px_#ffffff55,0_5px_12px_#0008]`}><header className="flex items-center justify-between border-b border-black/30 bg-black/20 px-3 py-2"><div><div className="font-mono text-[9px] font-black tracking-widest">{plugin.name}</div><div className="text-[7px] uppercase tracking-[.18em] opacity-70">{plugin.family} · INSERT {index+1}</div></div><button type="button" onClick={()=>setMastering(m=>({...m,hardwareRack:m.hardwareRack.filter(x=>x.id!==slot.id)}))} className="rounded border border-current/30 px-2 py-1 text-[8px]">REMOVE</button></header><div className="grid grid-cols-[1fr_1fr] gap-2 p-3"><div className="flex flex-col items-center"><div className="grid h-16 w-16 place-items-center rounded-full border-[5px] border-white/[0.16] bg-[radial-gradient(circle_at_35%_30%,#777,#252525_65%,#111)] shadow-[0_3px_5px_#0009,inset_0_2px_4px_#ffffff55]"><div className="h-6 w-[2px] -translate-y-3 rotate-[35deg] bg-[#ffd60a]"/></div><div className="mt-2 font-mono text-[8px] font-bold">DRIVE / DEPTH</div><div className="text-[10px] font-black">{slot.amount.toFixed(0)}%</div><input aria-label={plugin.name+" drive or depth"} type="range" min={0} max={100} value={slot.amount} onChange={e=>setMastering(m=>({...m,hardwareRack:m.hardwareRack.map(x=>x.id===slot.id?{...x,amount:Number(e.target.value)}:x)}))} className="mt-2 w-full accent-[#ffd60a]"/></div><div className="flex flex-col justify-center gap-2"><label className="flex items-center justify-between text-[8px] font-bold"><span>POWER / BYPASS</span><input type="checkbox" checked={slot.enabled} onChange={e=>setMastering(m=>({...m,hardwareRack:m.hardwareRack.map(x=>x.id===slot.id?{...x,enabled:e.target.checked}:x)}))}/></label><label className="space-y-1 text-[8px]"><span className="flex justify-between"><span>OUTPUT</span><b>{slot.outputDb.toFixed(1)} dB</b></span><input aria-label={plugin.name+" output gain"} type="range" min={-12} max={12} step={.5} value={slot.outputDb} onChange={e=>setMastering(m=>({...m,hardwareRack:m.hardwareRack.map(x=>x.id===slot.id?{...x,outputDb:Number(e.target.value)}:x)}))} className="w-full accent-[#ffd60a]"/></label></div></div><div className="border-t border-black/20 px-3 pb-2 text-[8px] opacity-75">{plugin.description}</div><div className="flex items-center justify-between border-t border-black/30 bg-black/20 px-3 py-2 font-mono text-[7px]"><span>{slot.enabled?"PROCESSOR ACTIVE":"HARDWARE BYPASSED"}</span><span>DRIX · {plugin.id.toUpperCase()}</span></div></article>})}</div>
                  <div className="mt-3 border-t border-white/[0.13] pt-2 font-mono text-[8px] text-[#a1a1aa]">SIGNAL ORDER: MAIN MASTER PROCESSORS → HARDWARE INSERTS IN DISPLAY ORDER → WAV ENCODER. Disabled inserts are skipped. Changes apply to offline master export.</div>
                </section>
                <div className="flex items-center justify-between border-t border-white/[0.20] bg-[rgba(255,255,255,0.07)] px-3 py-2 font-mono text-[8px] tracking-wider text-[#a1a1aa]"><span>DRIX STUDIO · ANALOG-INSPIRED MASTER BUS</span><span>LUFS {liveMetrics.lufs.toFixed(1)} · PHASE {liveMetrics.phase.toFixed(2)}</span></div>
              </div>

              {/* Hi-Res Mastering Export */}
              <div className="studio-card space-y-3 rounded-md p-4">
                <div className="border-b border-white/[0.09] pb-2 text-[12.5px] font-medium text-white">
                  Studio Mastering Export
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#a1a1aa]">Sample Rate</span>
                    <select
                      value={exportSampleRate}
                      onChange={e => setExportSampleRate(Number(e.target.value) as ExportSampleRate)}
                      className="h-8 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 font-mono text-[11.5px] text-white"
                    >
                      <option value={44100}>44.1 kHz (CD)</option>
                      <option value={48000}>48 kHz (Broadcast)</option>
                      <option value={96000}>96 kHz (Hi-Res)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#a1a1aa]">Bit Depth</span>
                    <select
                      value={exportBitDepth}
                      onChange={e => setExportBitDepth(Number(e.target.value) as WavBitDepth)}
                      className="h-8 w-full rounded border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2 font-mono text-[11.5px] text-white"
                    >
                      <option value={16}>16-bit PCM</option>
                      <option value={24}>24-bit Studio</option>
                      <option value={32}>32-bit Float</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={tracks.length === 0 || exporting || savingToProject}
                    onClick={() => void handleExportWav()}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded bg-[#d11a2a] text-[12px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {exporting ? "Rendering Master WAV…" : "Export Master WAV"}
                  </button>
                  <button
                    type="button"
                    disabled={tracks.length === 0 || savingToProject || exporting || !cloudProjectId}
                    onClick={() => void handleSaveMasterToProject()}
                    className="studio-keycap flex h-9 w-full items-center justify-center gap-1.5 rounded text-[12px] text-[#f5f5f7] disabled:opacity-40 cursor-pointer"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    {savingToProject ? "Uploading to Library…" : "Save Master to Project Library"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
      )}
      <div data-audio-workspaces="recording" className={activeWorkspace === "recording" ? "space-y-5" : "hidden"}>
        <RecordingSuite onRecorded={(blob, name) => {
          const file = new File([blob], `${name.replace(/[^a-z0-9-_ ]/gi, "").trim() || "DRIX Take"}-${Date.now()}.wav`, { type: "audio/wav" });
          void handleImportLocalFile(file);
        }} />
        <LiveInputConsole onRecorded={(blob, name) => {
          const extension = blob.type.includes("ogg") ? "ogg" : "webm";
          const file = new File([blob], `${name.replace(/[^a-z0-9-_ ]/gi, "").trim() || "Live Input"}-${Date.now()}.${extension}`, { type: blob.type || "audio/webm" });
          void handleImportLocalFile(file);
        }} />
        <section className="space-y-2.5" aria-label="Hardware and browser capture">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[12px] font-bold text-[#ff6b7d]">04</span>
            <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-white">Hardware and capture</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="min-w-0">
              <NativeAudioEnginePanel />
            </div>
            <details className="studio-card h-fit rounded-[16px] border border-white/[0.10] p-3.5">
              <summary className="cursor-pointer text-[13px] font-semibold text-white hover:text-[#f5f5f7]">
                Quick Browser Stream Capture (WebM / Ogg)
              </summary>
              <p className="mt-2 text-[11.5px] leading-relaxed text-[#a1a1aa]">
                Use the <strong className="text-[#f5f5f7]">REC</strong> button on any connected strip in Section 02 (Live Input Console) above to capture compressed WebM / Ogg audio directly after its channel EQ, HPF, and compressor, or click <strong className="text-[#f5f5f7]">Record Mic</strong> in the top bar for uncompressed stereo PCM.
              </p>
            </details>
          </div>
        </section>
      </div>
      {drawerOpen && dockView === "tool" && (activeWorkspace === "plugins") && (
      <div data-audio-workspaces="plugins" className="space-y-4">
        <DrixPluginRack
          activeBuffer={activeTrack?.buffer ?? null}
          chain={pluginChain}
          setChain={setPluginChain}
          chainBypass={pluginBypass}
          setChainBypass={setPluginBypass}
          inMix={pluginsInMix}
          setInMix={setPluginsInMix}
        />
      </div>
      )}
      {drawerOpen && dockView === "tool" && (activeWorkspace === "analysis") && (
      <div data-audio-workspaces="analysis" className="space-y-4">
      <SonicField3D tracks={tracks} analyser={analyserLRef.current} isPlaying={playing} />
      <AudioIntelligenceStudio tracks={intelligenceTracks} onApplyGain={(trackId, gainDb) => setTracks(current => current.map(track => track.id === trackId ? { ...track, volume: Math.max(0, Math.min(2, track.volume * Math.pow(10, gainDb / 20))) } : track))} />
      <SignalPathAutopilot tracks={signalPathTracks} onApply={(trackId, volume) => setTracks(current => current.map(track => track.id === trackId ? { ...track, volume } : track))} />
      </div>
      )}
      {drawerOpen && dockView === "tool" && (activeWorkspace === "processing") && (
      <div data-audio-workspaces="processing" className="space-y-4">
      <Vst3SubstitutionPanel />
      </div>

      )}
      {drawerOpen && dockView === "tool" && (activeWorkspace === "mixing") && (
      <div data-audio-workspaces="mixing" className="space-y-4">
      {/* PROFESSIONAL MIXING CONSOLE — Studio One / Cubase Pro channel-strip architecture */}
      <section className="studio-mixer studio-panel overflow-hidden rounded-md border border-white/[0.13]" aria-label="Professional audio mixer">
        <div className="overflow-hidden border-b border-white/[0.13] bg-[rgba(8,8,12,0.68)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 py-2">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-[#f5f5f7]"><AudioLines className="h-4 w-4 text-[#a1a1aa]"/> DRIX PERFORMANCE MIXER <span className="rounded-sm bg-[rgba(255,255,255,0.11)] px-1.5 py-0.5 text-[8px] text-[#a1a1aa]">DUAL DECK</span></div>
            <div className="flex items-center gap-3 font-mono text-[10px] text-[#a1a1aa]"><span>QUANTIZE <strong className="text-white">{bpm.toFixed(2)} BPM</strong></span><span className="text-[#a1a1aa]">LIVE MIX BUS</span></div>
          </div>
          <div className="grid min-w-0 gap-px bg-[rgba(255,255,255,0.11)] xl:grid-cols-[minmax(0,1fr)_minmax(230px,0.58fr)_minmax(0,1fr)]">
            {([
              { deck: "A", id: djDeckAId, setId: setDjDeckAId, accent: "#e64d65", side: "LEFT DECK" },
              { deck: "B", id: djDeckBId, setId: setDjDeckBId, accent: "#4fdb58", side: "RIGHT DECK" }
            ] as const).map(({ deck, id, setId, accent, side }) => {
              const track = tracks.find(item => item.id === id);
              const level = track ? trackLevels[track.id] : undefined;
              const channel = track ? { ...DEFAULT_CHANNEL_PROCESSING, ...(channelProcessing[track.id] ?? {}) } : DEFAULT_CHANNEL_PROCESSING;
              return (
                <div key={deck} className={`min-w-0 bg-[rgba(18,18,24,0.58)] p-3 ${deck === "A" ? "xl:col-start-1 xl:row-start-1" : "xl:col-start-3 xl:row-start-1"}`} style={{ borderTop: `3px solid ${accent}` }}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold tracking-[0.18em]" style={{ color: accent }}>DECK {deck} · {side}</span>
                    <span className="font-mono text-[9px] text-[#a1a1aa]">{track ? formatDuration(track.buffer.duration) : "--:--"}</span>
                  </div>
                  <select aria-label={`Load track to Deck ${deck}`} value={id} onChange={event => setId(event.target.value)} className="h-8 w-full rounded-sm border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white">
                    <option value="">Load a track…</option>
                    {tracks.map(item => <option key={item.id} value={item.id}>{item.name} · {item.group}</option>)}
                  </select>
                  <div className="mt-2 flex min-w-0 items-center gap-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-white/[0.13] bg-[rgba(18,18,24,0.58)]"><AudioLines className="h-5 w-5" style={{ color: accent }}/></div>
                    <div className="min-w-0 flex-1"><div className="truncate text-[12px] font-semibold text-white">{track?.name ?? "No track loaded"}</div><div className="truncate text-[9px] text-[#a1a1aa]">{track?.group ?? "Choose a source track"} · {track ? `${track.buffer.numberOfChannels} CH · ${track.buffer.sampleRate} Hz` : "—"}</div></div>
                    <div className="text-right font-mono text-[9px] text-[#a1a1aa]">{level ? `${(Math.max(level.left, level.right) > 0 ? 20 * Math.log10(Math.max(level.left, level.right)) : -70).toFixed(1)} dB` : "—"}</div>
                  </div>
                  <div className="mt-3 flex h-[92px] items-center gap-px overflow-hidden rounded-sm border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-1.5" aria-label={`Deck ${deck} source waveform`}>
                    {track?.peaks?.length ? track.peaks.slice(0, 180).map((peak, index) => <span key={index} className="min-w-0 flex-1 rounded-[1px]" style={{ height: `${Math.max(4, Math.min(100, peak * 100))}%`, backgroundColor: index % 9 === 0 ? accent : `${accent}b8`, opacity: 0.45 + Math.min(0.55, peak) }}/>) : <span className="text-[10px] text-[#71717a]">Load audio to display its source waveform</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button type="button" disabled={!track} onClick={() => track && setActiveTrackId(track.id)} className="h-7 rounded-sm border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-3 font-mono text-[9px] font-bold text-[#f5f5f7] disabled:opacity-40">FOCUS CHANNEL</button>
                    <button type="button" disabled={!track} onClick={() => track && updateTrack(track.id, { muted: !track.muted })} className={`h-7 rounded-sm border px-3 font-mono text-[9px] font-bold ${track?.muted ? "border-[#ff3746]/50 bg-[#d11a2a] text-white" : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#f5f5f7]"} disabled:opacity-40`}>{track?.muted ? "MUTED" : "MUTE"}</button>
                    <button type="button" disabled={!track} onClick={() => track && updateTrack(track.id, { solo: !track.solo })} className={`h-7 rounded-sm border px-3 font-mono text-[9px] font-bold ${track?.solo ? "border-[#ffd60a]/40 bg-[rgba(255,214,10,0.14)] text-white" : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#f5f5f7]"} disabled:opacity-40`}>SOLO</button>
                    <span className="ml-auto font-mono text-[9px] text-[#a1a1aa]">{track?.muted ? "CHANNEL MUTED" : track?.solo ? "SOLO ACTIVE" : "CHANNEL READY"}</span>
                  </div>
                  {track && <div className="mt-3 grid grid-cols-[1fr_1fr_1fr] gap-2 rounded-sm border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2">
                    {([["LOW", "lowGainDb"], ["MID", "midGainDb"], ["HIGH", "highGainDb"]] as const).map(([label, key]) => <label key={key} className="min-w-0 text-center"><span className="block font-mono text-[8px] tracking-wider text-[#a1a1aa]">{label}</span><input aria-label={`Deck ${deck} ${label} EQ`} type="range" min={-12} max={12} step={0.5} value={channel[key]} onChange={event => setChannelProcessing(previous => ({ ...previous, [track.id]: { ...DEFAULT_CHANNEL_PROCESSING, ...previous[track.id], eqEnabled: true, [key]: Number(event.target.value) } }))} className="studio-slider mt-1 w-full"/><span className="font-mono text-[8px] text-[#f5f5f7]">{channel[key].toFixed(1)} dB</span></label>)}
                  </div>}
                  {track && <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2"><label className="min-w-0 text-[9px] text-[#a1a1aa]">CHANNEL GAIN <input aria-label={`Deck ${deck} channel gain`} type="range" min={0} max={200} value={Math.round(track.volume * 100)} onChange={event => updateDjDeckGain(track, Number(event.target.value) / 100)} className="studio-slider mt-1 w-full"/></label><span className="font-mono text-[10px] text-white">{track.volume > 0 ? (20 * Math.log10(track.volume)).toFixed(1) : "-∞"} dB</span></div>}
                </div>
              );
            })}
            <div className="flex flex-col items-center justify-center gap-3 bg-[rgba(8,8,12,0.68)] px-4 py-4 xl:col-start-2 xl:row-start-1">
              <div className="text-center"><div className="font-mono text-[9px] tracking-[0.2em] text-[#a1a1aa]">CENTRAL MIX SECTION</div><div className="mt-1 text-[15px] font-bold text-white">MASTER CONTROL</div><div className="mt-1 font-mono text-[9px] text-[#a1a1aa]">REAL CHANNEL SIGNALS</div></div>
              <div className="grid w-full grid-cols-2 gap-2">
                {[{ label: "DECK A", track: tracks.find(item => item.id === djDeckAId) }, { label: "DECK B", track: tracks.find(item => item.id === djDeckBId) }].map(({ label, track }) => <div key={label} className="rounded-sm border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2 text-center"><div className="font-mono text-[8px] text-[#a1a1aa]">{label}</div><div className="mt-1 truncate text-[10px] font-semibold text-white">{track?.name ?? "EMPTY"}</div><div className="mt-2 flex h-16 items-end justify-center gap-1">{[0,1].map(side => <div key={side} className="relative h-full w-3 overflow-hidden rounded-sm bg-[rgba(8,8,12,0.68)]"><span className="absolute bottom-0 left-0 right-0" style={{ height: `${Math.max(0, Math.min(100, (side === 0 ? (track ? trackLevels[track.id]?.left ?? 0 : 0) : (track ? trackLevels[track.id]?.right ?? 0 : 0)) * 100))}%`, background: label === "DECK A" ? "#e64d65" : "#4fdb58" }}/></div>)}</div></div>)}
              </div>
              <div className="w-full rounded-sm border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2 text-center"><div className="font-mono text-[8px] tracking-widest text-[#a1a1aa]">MASTER OUTPUT</div><div className="mt-1 text-[18px] font-bold text-white">{liveMetrics.peakDb.toFixed(1)} <span className="text-[9px] font-normal text-[#a1a1aa]">dBFS</span></div><div className={`mt-1 font-mono text-[9px] ${liveMetrics.clipping ? "text-[#ff453a]" : "text-[#30d158]"}`}>{liveMetrics.clipping ? "CLIPPING · CHECK LEVELS" : "SIGNAL NOMINAL"}</div><div className="mt-1 font-mono text-[8px] text-[#a1a1aa]">{liveMetrics.lufs.toFixed(1)} LUFS · {liveMetrics.phase.toFixed(2)} PHASE</div></div>
              <div className="w-full rounded-sm border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2"><div className="mb-1 flex items-center justify-between font-mono text-[8px] tracking-widest text-[#a1a1aa]"><span>CROSSFADER · A / B</span><span>{djCrossfade === 0 ? "CENTER" : djCrossfade < 0 ? `A ${Math.round(-djCrossfade * 100)}%` : `B ${Math.round(djCrossfade * 100)}%`}</span></div><input aria-label="DJ crossfader A to B" type="range" min={-1} max={1} step={0.01} value={djCrossfade} onChange={event => applyDjCrossfade(Number(event.target.value))} className="studio-slider w-full"/><div className="flex justify-between font-mono text-[8px] text-[#a1a1aa]"><span>DECK A</span><span>CENTER</span><span>DECK B</span></div></div>
              <div className="grid w-full grid-cols-2 gap-2"><button type="button" onClick={() => void handleTogglePlay()} disabled={!tracks.length} className="h-9 rounded-sm border border-white/[0.14] bg-[rgba(255,255,255,0.12)] font-mono text-[10px] font-bold text-[#a1a1aa] disabled:opacity-40">{playing ? "PAUSE MIX" : "PLAY MIX"}</button><button type="button" onClick={() => { if (recordingMic) void handleToggleMicRecording(); stopPlayback(); setPlayhead(0); }} className="h-9 rounded-sm border border-white/[0.13] bg-[rgba(255,255,255,0.07)] font-mono text-[10px] font-bold text-[#f5f5f7]">STOP / RESET</button></div>
              <div className="w-full text-center font-mono text-[8px] leading-relaxed text-[#71717a]">Deck focus, EQ and channel gain control the selected source channels. Transport controls the current multitrack mix.</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 py-2">
            <span className="font-mono text-[9px] tracking-widest text-[#a1a1aa]">TRACK COLLECTION · LOADED SOURCES</span>
            <div className="flex flex-wrap gap-1.5">{tracks.map(track => <button key={track.id} type="button" onClick={() => setActiveTrackId(track.id)} className={`max-w-[190px] truncate rounded-sm border px-2 py-1 text-[9px] ${track.id === activeTrack?.id ? "border-white/[0.14] bg-[rgba(255,255,255,0.07)] text-white" : "border-white/[0.13] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"}`}>{track.name}</button>)}{!tracks.length && <span className="text-[9px] text-[#71717a]">Import or record audio to populate the deck library.</span>}</div>
          </div>
        </div>
        <div className="studio-toolbar flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.13] px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-4 w-4 text-[#ff453a]" />
            <span className="text-[12.5px] font-semibold tracking-wide text-[#f5f5f7]">Mix Console</span>
            <span className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-0.5 font-mono text-[10.5px] text-[#a1a1aa]">
              {tracks.length} {tracks.length === 1 ? "Channel" : "Channels"} + Master
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#a1a1aa]">
            <span>Peak <strong className="text-[#f5f5f7]">{liveMetrics.peakDb.toFixed(1)} dBFS</strong></span>
            <span>Loudness <strong className="text-[#f5f5f7]">{liveMetrics.lufs.toFixed(1)} LUFS</strong></span>
            <span>Phase <strong className="text-[#f5f5f7]">{liveMetrics.phase.toFixed(2)}</strong></span>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                liveMetrics.clipping
                  ? "border border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                  : "border border-white/[0.13] bg-[rgba(48,209,88,0.16)] text-[#30d158]"
              }`}
            >
              {liveMetrics.clipping ? "OVERLOAD CLIP" : "NOMINAL"}
            </span>
          </div>
        </div>

        <div className="studio-mixer-scroll overflow-x-auto bg-[rgba(8,8,12,0.68)] p-2">
          <div className="studio-mixer-bank flex min-w-max items-stretch gap-1.5">
            {tracks.length === 0 ? (
              <div className="flex min-h-[200px] w-[320px] flex-col items-center justify-center rounded border border-dashed border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-6 text-center">
                <span className="text-[12.5px] font-medium text-[#f5f5f7]">No mixer channels yet</span>
                <span className="mt-1 text-[11.5px] text-[#a1a1aa]">
                  Add a project track, local audio file, or record from your microphone to populate channel strips.
                </span>
              </div>
            ) : (
              tracks.map((track, index) => {
                const levels = trackLevels[track.id] ?? { left: 0, right: 0, leftRms: 0, rightRms: 0, leftHold: 0, rightHold: 0 };
                const peak = Math.max(levels.left, levels.right);
                const db = peak > 0 ? 20 * Math.log10(peak) : -70;
                const isClip = peak >= 0.98;
                const groupAccent =
                  track.group === "Vocals"
                    ? "#d96b73"
                    : track.group === "Dialogue"
                      ? "#5ca4d6"
                      : track.group === "Music"
                        ? "#52b788"
                        : track.group === "SFX"
                          ? "#d4a04a"
                          : "#b85d66";
                const channelInsertSettings = channelProcessing[track.id] ?? DEFAULT_CHANNEL_PROCESSING;
                const eqActive = channelInsertSettings.eqEnabled && !channelInsertSettings.bypass;
                const dynActive = channelInsertSettings.compEnabled && !channelInsertSettings.bypass;
                const fxActive = (channelFxRacks[track.id] ?? []).some(s => s.enabled);
                return (
                  <div
                    key={track.id}
                    className={`studio-channel-strip relative flex shrink-0 flex-col gap-2 overflow-hidden rounded-[3px] border ${
                      track.id === activeTrack?.id
                        ? "border-white/[0.20] shadow-[inset_0_0_0_1px_rgba(214,106,112,0.28)]"
                        : "border-white/[0.13]"
                    }`}
                  >
                    {/* Group Color Identification Bar */}
                    <div className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: groupAccent }} />

                    {/* Channel Header & Routing */}
                    <button
                      type="button"
                      onClick={() => setActiveTrackId(track.id)}
                      className="mt-0.5 truncate border-b border-white/[0.13] pb-1.5 text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-[#a1a1aa]">
                        <span>CH {String(index + 1).padStart(2, "0")}</span>
                        <span>{track.mono ? "MONO" : "ST"}</span>
                      </div>
                      <span className="mt-0.5 block truncate text-[12px] font-semibold text-[#f5f5f7]" title={track.name}>
                        {track.name}
                      </span>
                      <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#a1a1aa]">
                        <span>{track.group}</span>
                        <span className="font-mono text-[9.5px] text-[#71717a]">→ {trackRouting[track.id] ?? (track.group === "Master" ? "Master" : track.group)}</span>
                      </div>
                    </button>
                    <label className="space-y-1 px-0.5"><span className="text-[9px] uppercase tracking-wide text-[#71717a]">Output Bus</span><select aria-label={`${track.name} output bus`} value={trackRouting[track.id] ?? (track.group === "Master" ? "master" : track.group)} onChange={event => setTrackRouting(previous => ({ ...previous, [track.id]: event.target.value as "master" | TrackGroup }))} className="h-6 w-full rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-1 text-[10px] text-[#f5f5f7]"><option value="master">Master</option>{AUDIO_GROUPS.map(group => <option key={group} value={group}>{group} Bus</option>)}</select></label>

                    {/* Inserts Bay — live signal chain visibility & 1-click access */}
                    <div className="grid grid-cols-3 gap-1" aria-label="Channel inserts">
                      {(
                        [
                          ["eq", "EQ", eqActive],
                          ["dynamics", "DYN", dynActive],
                          ["fx", "FX", fxActive]
                        ] as const
                      ).map(([tabId, shortLabel, active]) => (
                        <button
                          key={tabId}
                          type="button"
                          onClick={() => {
                            setActiveTrackId(track.id);
                            document.getElementById("audio-channel-processing")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                          }}
                          title={`Open ${shortLabel} insert rack`}
                          className={`flex h-5 items-center justify-center gap-1 rounded-[2px] border font-mono text-[9.5px] cursor-pointer ${
                            active
                              ? "border-white/[0.13] bg-[rgba(48,209,88,0.16)] text-[#30d158]"
                              : "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:text-white"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#30d158]" : "bg-[rgba(255,255,255,0.11)]"}`} />
                          {shortLabel}
                        </button>
                      ))}
                    </div>

                    {/* Pan Control with Center Detent + Double-Click to Center */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[#a1a1aa]">
                        <span>Pan</span>
                        <button
                          type="button"
                          onClick={() => updateTrack(track.id, { pan: 0 })}
                          title="Reset pan to Center"
                          className="font-mono text-[#f5f5f7] hover:underline cursor-pointer"
                        >
                          {track.pan === 0 ? "C" : track.pan < 0 ? `L${Math.round(-track.pan * 100)}` : `R${Math.round(track.pan * 100)}`}
                        </button>
                      </div>
                      <div className="relative flex items-center">
                        <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white/[0.11]" />
                        <input
                          aria-label={`${track.name} pan`}
                          type="range"
                          min={-100}
                          max={100}
                          value={Math.round(track.pan * 100)}
                          onDoubleClick={() => updateTrack(track.id, { pan: 0 })}
                          onChange={e => updateTrack(track.id, { pan: Number(e.target.value) / 100 })}
                          className="studio-slider w-full"
                        />
                      </div>
                    </div>

                    {/* Mute / Solo / Mono-Stereo / Select Switches */}
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        aria-pressed={track.muted}
                        onClick={() => updateTrack(track.id, { muted: !track.muted })}
                        className={`h-6 rounded-[2px] border font-mono text-[10px] font-semibold cursor-pointer ${
                          track.muted
                            ? "border-[#ff3746]/50 bg-[#d11a2a] text-white"
                            : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        M
                      </button>
                      <button
                        type="button"
                        aria-pressed={track.solo}
                        onClick={() => updateTrack(track.id, { solo: !track.solo })}
                        className={`h-6 rounded-[2px] border font-mono text-[10px] font-semibold cursor-pointer ${
                          track.solo
                            ? "border-[#ffd60a]/40 bg-[#ffd60a] text-white"
                            : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        S
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTrackId(track.id)}
                        className={`h-6 rounded-[2px] border font-mono text-[10px] font-medium cursor-pointer ${
                          track.id === activeTrack?.id
                            ? "border-white/[0.20] bg-[rgba(255,255,255,0.07)] text-white"
                            : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        SEL
                      </button>
                    </div>

                    {/* Side-by-Side Vertical Fader + Calibrated dB Scale + Stereo RMS/Peak Meter */}
                    <div className="grid flex-1 grid-cols-[1fr_24px_34px] items-stretch gap-1 rounded-[3px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-1.5 py-2">
                      {/* Vertical Fader */}
                      <div className="flex items-center justify-center">
                        <input
                          aria-label={`${track.name} gain`}
                          type="range"
                          min={0}
                          max={200}
                          value={Math.round(track.volume * 100)}
                          onDoubleClick={() => updateTrack(track.id, { volume: 1 })}
                          onChange={e => updateTrack(track.id, { volume: Number(e.target.value) / 100 })}
                          className="studio-mixer-fader"
                        />
                      </div>

                      {/* Calibrated dB Scale */}
                      <div className="flex flex-col justify-between py-0.5 text-right font-mono text-[8.5px] leading-none text-[#71717a] select-none">
                        <span>+6</span>
                        <span className="text-[#f5f5f7]">0</span>
                        <span>-6</span>
                        <span>-12</span>
                        <span>-24</span>
                        <span>-48</span>
                        <span>-∞</span>
                      </div>

                      {/* Stereo Peak + RMS + Peak-Hold Meter + Clip LED */}
                      <div className="flex flex-col gap-1">
                        <div
                          className={`h-2 w-full rounded-[1px] ${
                            isClip ? "bg-[#d11a2a] shadow-[0_0_5px_#ef4444]" : "bg-[rgba(255,255,255,0.07)]"
                          }`}
                          title={isClip ? "Channel Clipping!" : "Peak nominal"}
                        />
                        <div className="flex flex-1 items-stretch justify-center gap-1">
                          {(["left", "right"] as const).map(side => {
                            const peakLevel = levels[side] ?? 0;
                            const rmsLevel = levels[side === "left" ? "leftRms" : "rightRms"] ?? 0;
                            const holdLevel = levels[side === "left" ? "leftHold" : "rightHold"] ?? peakLevel;
                            return (
                              <div key={side} className="relative flex w-3 flex-col justify-end overflow-hidden rounded-[1px] bg-[rgba(18,18,24,0.58)]">
                                <div className="absolute inset-x-0 top-[14%] h-px bg-[#ffd60a]/60" />
                                <div className="absolute inset-x-0 top-[4%] h-px bg-[#d11a2a]/75" />
                                <div
                                  className="absolute bottom-0 left-0 w-full opacity-40"
                                  style={{ height: `${rmsLevel * 100}%`, background: "#7fd1a3" }}
                                />
                                <div
                                  className="absolute bottom-0 left-0 w-full"
                                  style={{
                                    height: `${peakLevel * 100}%`,
                                    background: db > -3 ? "#e05259" : db > -12 ? "#d7a34e" : "#56b587",
                                    opacity: 0.85
                                  }}
                                />
                                <div
                                  className="studio-meter-peak-hold absolute left-0 right-0 h-[2px] bg-[#ffd60a]"
                                  style={{ bottom: `${Math.min(99, holdLevel * 100)}%` }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Numeric Gain & Peak dB Readout */}
                    <div className="flex items-center justify-between border-t border-white/[0.13] pt-1.5 font-mono text-[10.5px] tabular-nums">
                      <span className="text-[#f5f5f7]" title="Fader gain (double-click fader for 0.0 dB)">
                        {track.volume > 0 ? `${(20 * Math.log10(track.volume)).toFixed(1)} dB` : "-∞ dB"}
                      </span>
                      <span className={isClip ? "font-semibold text-[#ff453a]" : "text-[#a1a1aa]"}>
                        {db <= -69 ? "-∞" : db.toFixed(1)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}

            {/* EXECUTIVE MASTER OUTPUT CHANNEL STRIP */}
            <div className="studio-master-strip relative flex shrink-0 flex-col gap-2 overflow-hidden rounded-[3px] border">
              <div className="absolute inset-x-0 top-0 h-[3px] bg-[#d11a2a]" />

              <div className="mt-0.5 border-b border-white/[0.13] pb-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#ff453a]">
                  <span>MAIN OUT</span>
                  <span>STEREO</span>
                </div>
                <span className="mt-0.5 block text-[13px] font-bold tracking-tight text-white">MASTER BUS</span>
                <span className="text-[10px] text-[#a1a1aa]">{exportSampleRate / 1000} kHz · {exportBitDepth}-bit</span>
              </div>

              {/* Master Bus Side-by-Side Output Fader + dB Scale + Stereo Peak Meter */}
              <div className="grid flex-1 grid-cols-[1fr_24px_38px] items-stretch gap-1 rounded-[3px] border border-white/[0.13] bg-[rgba(8,8,12,0.68)] px-2 py-2">
                <div className="flex items-center justify-center">
                  <input
                    aria-label="Master output gain"
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={mastering.masterGainDb}
                    onDoubleClick={() => setMastering(m => ({ ...m, masterGainDb: 0 }))}
                    onChange={e => setMastering(m => ({ ...m, masterGainDb: Number(e.target.value) }))}
                    className="studio-mixer-fader"
                  />
                </div>

                <div className="flex flex-col justify-between py-0.5 text-right font-mono text-[8.5px] leading-none text-[#71717a] select-none">
                  <span>+12</span>
                  <span>+6</span>
                  <span className="text-[#ff453a]">0</span>
                  <span>-6</span>
                  <span>-12</span>
                </div>

                <div className="flex flex-col gap-1">
                  <div
                    className={`h-2 w-full rounded-[1px] ${
                      liveMetrics.clipping ? "bg-[#d11a2a] shadow-[0_0_6px_#ef4444]" : "bg-[rgba(18,18,24,0.58)]"
                    }`}
                  />
                  <div className="flex flex-1 items-stretch justify-center gap-1">
                    {[0, 1].map(side => {
                      const pct = Math.min(100, Math.max(0, ((liveMetrics.peakDb + 60) / 60) * 100));
                      return (
                        <div key={side} className="relative flex w-3.5 flex-col justify-end overflow-hidden rounded-[1px] bg-[rgba(18,18,24,0.58)]">
                          <div className="absolute inset-x-0 top-[14%] h-px bg-[#ffd60a]/60" />
                          <div className="absolute inset-x-0 top-[4%] h-px bg-[#d11a2a]/80" />
                          <div
                            className="w-full"
                            style={{
                              height: `${pct}%`,
                              background: liveMetrics.clipping ? "#e05259" : liveMetrics.peakDb > -6 ? "#d7a34e" : "#64be90"
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Master Telemetry Readouts */}
              <div className="space-y-1 border-t border-white/[0.13] pt-1.5 font-mono text-[10px] text-[#a1a1aa]">
                <div className="flex justify-between">
                  <span>TRIM</span>
                  <span className="text-white">{mastering.masterGainDb > 0 ? `+${mastering.masterGainDb.toFixed(1)}` : mastering.masterGainDb.toFixed(1)} dB</span>
                </div>
                <div className="flex justify-between">
                  <span>LUFS / TP</span>
                  <span className={liveMetrics.clipping ? "text-[#ff453a]" : "text-white"}>
                    {liveMetrics.lufs.toFixed(1)} / {liveMetrics.peakDb.toFixed(1)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GR / PHASE</span>
                  <span className="text-white">-{liveMetrics.grDb.toFixed(1)} · {liveMetrics.phase.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setMastering(s => ({ ...s, masterComp: !s.masterComp }))}
                  aria-pressed={mastering.masterComp}
                  className={`h-6 rounded-[2px] border font-mono text-[9.5px] font-semibold cursor-pointer ${
                    mastering.masterComp
                      ? "border-white/[0.20] bg-[#d11a2a] text-white"
                      : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#a1a1aa]"
                  }`}
                >
                  COMP {mastering.masterComp ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => setMastering(s => ({ ...s, masterLimiter: !s.masterLimiter }))}
                  aria-pressed={mastering.masterLimiter}
                  className={`h-6 rounded-[2px] border font-mono text-[9.5px] font-semibold cursor-pointer ${
                    mastering.masterLimiter
                      ? "border-[#ff3746]/50 bg-[#d11a2a] text-white"
                      : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#a1a1aa]"
                  }`}
                >
                  LIM {mastering.masterLimiter ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GROUP BUS CONSOLE */}
      <section className="studio-panel rounded-md border border-white/[0.13] p-3" aria-label="Group buses and auxiliary sends">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><div className="text-[12px] font-semibold text-[#f5f5f7]">Group Buses & Auxiliary Returns</div><div className="text-[10px] text-[#a1a1aa]">Dedicated group summing, shared delay and convolution reverb returns</div></div><span className="font-mono text-[9px] text-[#71717a]">PRE / POST FADER SENDS</span></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {AUDIO_GROUPS.map(group => {
            const setting = groupBusSettings[group] ?? { gain: 1, muted: false };
            return <div key={group} className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2.5">
              <div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-semibold text-[#f5f5f7]">{group.toUpperCase()} BUS</span><button type="button" aria-pressed={setting.muted} onClick={() => setGroupBusSettings(previous => ({ ...previous, [group]: { ...setting, muted: !setting.muted } }))} className={`rounded border px-2 py-0.5 text-[9px] ${setting.muted ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-white" : "border-white/[0.13] text-[#a1a1aa]"}`}>{setting.muted ? "MUTED" : "ACTIVE"}</button></div>
              <div className="flex items-center gap-2"><input aria-label={`${group} bus level`} type="range" min={0} max={150} value={Math.round(setting.gain * 100)} onChange={event => setGroupBusSettings(previous => ({ ...previous, [group]: { ...setting, gain: Number(event.target.value) / 100 } }))} className="studio-slider w-full"/><span className="w-10 text-right font-mono text-[9px] text-[#a1a1aa]">{(20 * Math.log10(Math.max(0.0001, setting.gain))).toFixed(1)} dB</span></div>
            </div>;
          })}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2.5">
            <div className="mb-2 text-[10px] font-semibold text-[#f5f5f7]">AUX 1 · DELAY RETURN</div>
            <label className="mb-2 block text-[9px] text-[#a1a1aa]">Time · {Math.round(auxReturnSettings.delayTimeSec * 1000)} ms<input aria-label="Aux delay time" type="range" min={50} max={900} step={10} value={Math.round(auxReturnSettings.delayTimeSec * 1000)} onChange={event => setAuxReturnSettings(previous => ({ ...previous, delayTimeSec: Number(event.target.value) / 1000 }))} className="studio-slider mt-1 w-full"/></label>
            <label className="mb-2 block text-[9px] text-[#a1a1aa]">Feedback · {Math.round(auxReturnSettings.delayFeedback * 100)}%<input aria-label="Aux delay feedback" type="range" min={0} max={80} value={Math.round(auxReturnSettings.delayFeedback * 100)} onChange={event => setAuxReturnSettings(previous => ({ ...previous, delayFeedback: Number(event.target.value) / 100 }))} className="studio-slider mt-1 w-full"/></label>
            <label className="block text-[9px] text-[#a1a1aa]">Return · {Math.round(auxReturnSettings.delayLevel * 100)}%<input aria-label="Aux delay return level" type="range" min={0} max={100} value={Math.round(auxReturnSettings.delayLevel * 100)} onChange={event => setAuxReturnSettings(previous => ({ ...previous, delayLevel: Number(event.target.value) / 100 }))} className="studio-slider mt-1 w-full"/></label>
          </div>
          <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-2.5">
            <div className="mb-2 text-[10px] font-semibold text-[#f5f5f7]">AUX 2 · REVERB RETURN</div>
            <div className="mb-2 text-[9px] text-[#a1a1aa]">Convolution room tail · shared stereo return</div>
            <label className="block text-[9px] text-[#a1a1aa]">Return · {Math.round(auxReturnSettings.reverbLevel * 100)}%<input aria-label="Aux reverb return level" type="range" min={0} max={100} value={Math.round(auxReturnSettings.reverbLevel * 100)} onChange={event => setAuxReturnSettings(previous => ({ ...previous, reverbLevel: Number(event.target.value) / 100 }))} className="studio-slider mt-1 w-full"/></label>
          </div>
        </div>
      </section>

      {/* PER-CHANNEL INSERT PROCESSING */}
      <section id="audio-channel-processing" className="studio-panel rounded-md border border-white/[0.13] p-3" aria-label="Selected channel processing">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div><div className="text-[12px] font-semibold text-[#f5f5f7]">Channel Processing & Automation</div><div className="text-[10px] text-[#a1a1aa]">Independent EQ, dynamics, FX, sends and playback automation for the selected channel</div></div>
          {activeTrack ? <span className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-1 font-mono text-[10px] text-[#f5f5f7]">{activeTrack.name}</span> : <span className="text-[10px] text-[#a1a1aa]">Select a mixer channel</span>}
        </div>
        {activeTrack && (() => {
          const settings = channelProcessing[activeTrack.id] ?? DEFAULT_CHANNEL_PROCESSING;
          const patch = (value: Partial<ChannelProcessingSettings>) => setChannelProcessing(previous => ({ ...previous, [activeTrack.id]: { ...DEFAULT_CHANNEL_PROCESSING, ...previous[activeTrack.id], ...value } }));
          const rangeClass = "studio-slider w-full";
          const valueClass = "font-mono text-[10px] tabular-nums text-[#f5f5f7]";
          return (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3">
                <div className="mb-3 flex items-center justify-between"><span className="text-[11px] font-semibold text-[#f5f5f7]">3-BAND CHANNEL EQ</span><button type="button" aria-pressed={settings.eqEnabled} onClick={() => patch({ eqEnabled: !settings.eqEnabled })} className={`rounded border px-2 py-1 text-[10px] font-semibold ${settings.eqEnabled ? "border-white/[0.20] bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>{settings.eqEnabled ? "INSERT ON" : "BYPASSED"}</button></div>
                <div className="grid grid-cols-3 gap-3">
                  {([["Low · 120 Hz", "lowGainDb"], ["Mid · bell", "midGainDb"], ["High · 8 kHz", "highGainDb"]] as const).map(([label, key]) => (
                    <label key={key} className="min-w-0 space-y-1"><div className="flex justify-between gap-1 text-[9px] text-[#a1a1aa]"><span>{label}</span><span className={valueClass}>{settings[key].toFixed(1)} dB</span></div><input aria-label={label} type="range" min={-12} max={12} step={0.5} value={settings[key]} disabled={!settings.eqEnabled || settings.bypass} onChange={event => patch({ [key]: Number(event.target.value) })} className={rangeClass}/></label>
                  ))}
                </div>
                <label className="mt-3 block space-y-1"><div className="flex justify-between text-[9px] text-[#a1a1aa]"><span>Mid frequency</span><span className={valueClass}>{Math.round(settings.midFreq)} Hz</span></div><input aria-label="Channel EQ mid frequency" type="range" min={200} max={8000} step={50} value={settings.midFreq} disabled={!settings.eqEnabled || settings.bypass} onChange={event => patch({ midFreq: Number(event.target.value) })} className={rangeClass}/></label>
              </div>
              <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3">
                <div className="mb-3 flex items-center justify-between"><span className="text-[11px] font-semibold text-[#f5f5f7]">CHANNEL COMPRESSOR</span><button type="button" aria-pressed={settings.compEnabled} onClick={() => patch({ compEnabled: !settings.compEnabled })} className={`rounded border px-2 py-1 text-[10px] font-semibold ${settings.compEnabled ? "border-white/[0.20] bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>{settings.compEnabled ? "INSERT ON" : "BYPASSED"}</button></div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1"><div className="flex justify-between text-[9px] text-[#a1a1aa]"><span>Threshold</span><span className={valueClass}>{settings.thresholdDb} dB</span></div><input aria-label="Channel compressor threshold" type="range" min={-48} max={0} step={1} value={settings.thresholdDb} disabled={!settings.compEnabled || settings.bypass} onChange={event => patch({ thresholdDb: Number(event.target.value) })} className={rangeClass}/></label>
                  <label className="space-y-1"><div className="flex justify-between text-[9px] text-[#a1a1aa]"><span>Ratio</span><span className={valueClass}>{settings.ratio.toFixed(1)}:1</span></div><input aria-label="Channel compressor ratio" type="range" min={1} max={20} step={0.5} value={settings.ratio} disabled={!settings.compEnabled || settings.bypass} onChange={event => patch({ ratio: Number(event.target.value) })} className={rangeClass}/></label>
                  <label className="space-y-1"><div className="flex justify-between text-[9px] text-[#a1a1aa]"><span>Attack</span><span className={valueClass}>{(settings.attack * 1000).toFixed(0)} ms</span></div><input aria-label="Channel compressor attack" type="range" min={1} max={100} step={1} value={settings.attack * 1000} disabled={!settings.compEnabled || settings.bypass} onChange={event => patch({ attack: Number(event.target.value) / 1000 })} className={rangeClass}/></label>
                  <label className="space-y-1"><div className="flex justify-between text-[9px] text-[#a1a1aa]"><span>Release</span><span className={valueClass}>{(settings.release * 1000).toFixed(0)} ms</span></div><input aria-label="Channel compressor release" type="range" min={10} max={1000} step={10} value={settings.release * 1000} disabled={!settings.compEnabled || settings.bypass} onChange={event => patch({ release: Number(event.target.value) / 1000 })} className={rangeClass}/></label>
                </div>
              </div>
              <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3 md:col-span-2">
                <div className="mb-2 flex items-center justify-between"><span className="text-[11px] font-semibold text-[#f5f5f7]">INDEPENDENT CHANNEL FX RACK</span><span className="font-mono text-[9px] text-[#71717a]">{(channelFxRacks[activeTrack.id] ?? DEFAULT_FX_RACK).filter(slot => slot.enabled).length} ACTIVE</span></div>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {(channelFxRacks[activeTrack.id] ?? DEFAULT_FX_RACK).map(slot => <div key={slot.id} className="flex items-center gap-2 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-1.5">
                    <button type="button" aria-pressed={slot.enabled} onClick={() => setChannelFxRacks(previous => { const rack = (previous[activeTrack.id] ?? DEFAULT_FX_RACK).map(item => item.id === slot.id ? { ...item, enabled: !item.enabled } : item); return { ...previous, [activeTrack.id]: rack }; })} className={`w-7 shrink-0 rounded border py-1 font-mono text-[9px] ${slot.enabled ? "border-white/[0.20] bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "border-white/[0.13] text-[#a1a1aa]"}`}>{slot.enabled ? "ON" : "OFF"}</button>
                    <span className="min-w-0 flex-1 truncate text-[9px] text-[#f5f5f7]">{slot.label}</span>
                    <input aria-label={`${slot.label} amount`} type="range" min={0} max={100} value={Math.round(slot.param1 * 100)} onChange={event => setChannelFxRacks(previous => { const rack = (previous[activeTrack.id] ?? DEFAULT_FX_RACK).map(item => item.id === slot.id ? { ...item, param1: Number(event.target.value) / 100 } : item); return { ...previous, [activeTrack.id]: rack }; })} className="studio-slider w-12"/>
                    <input aria-label={`${slot.label} wet mix`} type="range" min={0} max={100} value={Math.round(slot.mix * 100)} onChange={event => setChannelFxRacks(previous => { const rack = (previous[activeTrack.id] ?? DEFAULT_FX_RACK).map(item => item.id === slot.id ? { ...item, mix: Number(event.target.value) / 100 } : item); return { ...previous, [activeTrack.id]: rack }; })} className="studio-slider w-12"/>
                    <span className="w-7 text-right font-mono text-[8px] text-[#a1a1aa]">{Math.round(slot.mix * 100)}%</span>
                  </div>)}
                </div>
                <div className="mt-2 text-[9px] text-[#71717a]">FX are channel-specific and are included in live playback and offline WAV export. Changes to this rack take effect on the next playback start.</div>
              </div>
              <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3 md:col-span-2">
                <div className="mb-2 text-[11px] font-semibold text-[#f5f5f7]">AUX SENDS · {activeTrack.name}</div>
                {(() => { const send = { ...DEFAULT_SEND, ...channelSends[activeTrack.id] }; const patchSend = (value: Partial<ChannelSendSettings>) => setChannelSends(previous => ({ ...previous, [activeTrack.id]: { ...DEFAULT_SEND, ...previous[activeTrack.id], ...value } })); return <div className="grid gap-3 sm:grid-cols-2">
                  {([["Delay", "delay"], ["Reverb", "reverb"]] as const).map(([label, key]) => <label key={key} className="space-y-1"><div className="flex justify-between text-[9px] text-[#a1a1aa]"><span>{label} send</span><span className="font-mono text-[#f5f5f7]">{Math.round(send[key] * 100)}%</span></div><input aria-label={`${label} send level`} type="range" min={0} max={100} value={Math.round(send[key] * 100)} onChange={event => patchSend({ [key]: Number(event.target.value) / 100 })} className={rangeClass}/></label>)}
                  <label className="flex items-center gap-2 text-[10px] text-[#a1a1aa] sm:col-span-2"><input type="checkbox" checked={send.preFader} onChange={event => patchSend({ preFader: event.target.checked })}/> Pre-fader sends <span className="text-[#71717a]">— off = post-fader</span></label>
                </div>; })()}
              </div>
              <div className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] p-3 md:col-span-2">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#f5f5f7]">AUTOMATION LANES</span>
                  <span className="font-mono text-[9px] text-[#71717a]">PROJECT TIME · {formatDuration(playhead)}</span>
                </div>
                {(() => {
                  const automation = trackAutomation[activeTrack.id] ?? { volume: [], pan: [] };
                  const updateLane = (lane: "volume" | "pan", points: AutomationPoint[]) => setTrackAutomation(previous => {
                    const current = previous[activeTrack.id] ?? { volume: [], pan: [] };
                    return { ...previous, [activeTrack.id]: { ...current, [lane]: points } };
                  });
                  return (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <AutomationLaneEditor
                        label="Volume"
                        points={automation.volume}
                        duration={totalDuration}
                        minValue={0}
                        maxValue={2}
                        cursorTime={playhead}
                        onChange={points => updateLane("volume", points)}
                      />
                      <AutomationLaneEditor
                        label="Pan"
                        points={automation.pan}
                        duration={totalDuration}
                        minValue={-1}
                        maxValue={1}
                        cursorTime={playhead}
                        onChange={points => updateLane("pan", points)}
                      />
                    </div>
                  );
                })()}
                <div className="mt-2 text-[9px] text-[#71717a]">Click a lane to add or replace a point; select a point to remove it. Curves are scheduled during playback and included in offline WAV exports.</div>
                <div className="mt-3 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-[#f5f5f7]">SIDECHAIN DUCKING</span>
                    <span className="text-[8px] text-[#71717a]">External trigger · playback & master WAV</span>
                  </div>
                  {(() => {
                    const settings = sidechainSettings[activeTrack.id] ?? { sourceTrackId: "", amount: 0.65, thresholdDb: -28, attackMs: 8, releaseMs: 160 };
                    const patch = (values: Partial<SidechainSettings>) => setSidechainSettings(previous => ({
                      ...previous,
                      [activeTrack.id]: { ...settings, ...values }
                    }));
                    return (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="space-y-1 text-[9px] text-[#a1a1aa]">
                          <span>Trigger track</span>
                          <select aria-label="Sidechain trigger track" value={settings.sourceTrackId} onChange={event => patch({ sourceTrackId: event.target.value })} className="w-full rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2 py-1.5 text-[10px] text-white">
                            <option value="">Off</option>
                            {tracks.filter(track => track.id !== activeTrack.id).map(track => <option key={track.id} value={track.id}>{track.name} · {track.group}</option>)}
                          </select>
                        </label>
                        <label className="space-y-1 text-[9px] text-[#a1a1aa]">
                          <span className="flex justify-between"><span>Duck amount</span><span>{Math.round(settings.amount * 100)}%</span></span>
                          <input aria-label="Sidechain duck amount" type="range" min={0} max={0.9} step={0.05} value={settings.amount} onChange={event => patch({ amount: Number(event.target.value) })} className="studio-slider w-full" disabled={!settings.sourceTrackId}/>
                        </label>
                        <label className="space-y-1 text-[9px] text-[#a1a1aa]">
                          <span className="flex justify-between"><span>Threshold</span><span>{settings.thresholdDb} dB</span></span>
                          <input aria-label="Sidechain threshold" type="range" min={-48} max={-12} step={1} value={settings.thresholdDb} onChange={event => patch({ thresholdDb: Number(event.target.value) })} className="studio-slider w-full" disabled={!settings.sourceTrackId}/>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1 text-[9px] text-[#a1a1aa]">
                            <span>Attack · {settings.attackMs} ms</span>
                            <input aria-label="Sidechain attack" type="range" min={1} max={50} step={1} value={settings.attackMs} onChange={event => patch({ attackMs: Number(event.target.value) })} className="studio-slider w-full" disabled={!settings.sourceTrackId}/>
                          </label>
                          <label className="space-y-1 text-[9px] text-[#a1a1aa]">
                            <span>Release · {settings.releaseMs} ms</span>
                            <input aria-label="Sidechain release" type="range" min={50} max={600} step={10} value={settings.releaseMs} onChange={event => patch({ releaseMs: Number(event.target.value) })} className="studio-slider w-full" disabled={!settings.sourceTrackId}/>
                          </label>
                        </div>
                      </div>
                    );
                  })()}
                  <p className="mt-2 text-[8px] leading-relaxed text-[#71717a]">The selected trigger track controls gain reduction on this channel. The detector is not routed into the audible mix. Settings are saved with the workspace.</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-2">
                <label className="flex items-center gap-2 text-[10px] text-[#a1a1aa]"><input type="checkbox" checked={settings.bypass} onChange={event => patch({ bypass: event.target.checked })}/> Bypass EQ and compressor inserts on this channel</label>
                <button type="button" onClick={() => setChannelProcessing(previous => { const next = { ...previous }; delete next[activeTrack.id]; return next; })} className="rounded border border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5 text-[10px] text-[#a1a1aa] hover:text-white">Reset channel inserts</button>
                <span className="text-[9px] text-[#71717a]">Channel FX, sends, routing and automation are saved with this workspace.</span>
              </div>
            </div>
          );
        })()}
      </section>
      </div>
      )}
            </div>
          </section>
        </div>

        {/* Right Apple Glass LED VU Meters Rack */}
        {showInspector && (
          <StudioMetersRack
            playing={playing}
            lufs={liveMetrics.lufs}
            truePeakDb={liveMetrics.truePeakDb}
            phase={liveMetrics.phase}
            leftDb={masterLeftDb}
            rightDb={masterRightDb}
            trackName={activeTrack?.name ?? "Track 1"}
            chainItems={chainItems}
            spectrumCanvasRef={sessionSpectrumCanvasRef}
            oscSamples={stereoFieldSamples}
          />
        )}
      </div>

      {/* 4. STATUS & ZOOM STRIP */}
      <div className="flex h-[24px] shrink-0 items-center gap-2 border-t border-white/[0.09] bg-white/[0.025] px-2.5 font-mono text-[10.5px] text-[#a1a1a8]">
        <span className="truncate">
          {activeTrack
            ? `${activeTrack.name} · ${activeTrack.group} · ${activeTrack.mono ? "Mono" : "Stereo"} · ${formatDuration(activeTrack.trimEnd - activeTrack.trimStart)}`
            : "Track 1 · Ready · Vocals"}
        </span>
        <select
          aria-label="Audio Studio output device"
          value={selectedAudioOutputId}
          onChange={event => void handleAudioOutputChange(event.target.value)}
          disabled={!supportsAudioOutputSelection}
          className="ml-auto hidden h-[18px] max-w-[160px] rounded-[4px] border border-white/[0.08] bg-white/[0.04] px-1.5 text-[9.5px] text-[#d4d4d8] outline-none sm:block disabled:opacity-50"
        >
          <option value="default" className="bg-[#1c1a1d]">Out: Default</option>
          {audioOutputDevices.map((device, index) => (
            <option key={device.deviceId || index} value={device.deviceId} className="bg-[#1c1a1d]">{device.label || `Audio Output ${index + 1}`}</option>
          ))}
        </select>
        <span>zoom</span>
        <input
          type="range"
          aria-label="Timeline zoom"
          min={100}
          max={320}
          step={10}
          value={timelineZoom}
          onChange={e => setTimelineZoom(Number(e.target.value))}
          className="studio-slider w-[110px]"
        />
        <button
          type="button"
          onClick={() => setTimelineZoom(100)}
          className="h-[18px] rounded-[5px] border border-white/[0.10] bg-white/[0.06] px-2 text-[10px] text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"
        >
          fit
        </button>
      </div>

      <div className="studio-feedback" role="status" title={status}>{status}</div>
      {/* 5. PINNED FULL-WIDTH HARDWARE TRANSPORT BAR */}
      <footer className="flex h-[48px] shrink-0 items-center gap-2 overflow-x-auto border-t border-white/[0.09] bg-white/[0.03] px-2.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => { if (playing) seekToPlayhead(0); else setPlayhead(0); }}
          title="Back to start"
          aria-label="Back to start"
          className="grid h-[32px] w-[38px] shrink-0 place-items-center rounded-[8px] border border-white/[0.10] bg-white/[0.07] text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"
        >
          <SkipBack className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => { if (recordingMic) void handleToggleMicRecording(); stopPlayback(); setPlayhead(0); }}
          title="Stop"
          aria-label="Stop"
          className="grid h-[32px] w-[38px] shrink-0 place-items-center rounded-[8px] border border-white/[0.10] bg-white/[0.07] text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"
        >
          <Square className="h-3 w-3 fill-current" />
        </button>
        <button
          type="button"
          onClick={() => void handleTogglePlay()}
          disabled={tracks.length === 0}
          title={playing ? "Pause (Space)" : "Play (Space)"}
          aria-label={playing ? "Pause" : "Play"}
          className={`grid h-[32px] w-[52px] shrink-0 place-items-center rounded-[8px] border transition disabled:opacity-40 cursor-pointer ${
            playing
              ? "border-[#30d158]/45 bg-[#30d158]/20 text-[#63e884]"
              : "border-white/[0.14] bg-white/[0.10] text-white hover:bg-white/[0.18]"
          }`}
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={() => void handleToggleMicRecording()}
          title={(recordingMic?"Finish take":"Record")+" ("+keys.r.toUpperCase()+")"}
          aria-label={recordingMic ? "Finish take" : "Record audio"}
          className={`grid h-[32px] w-[38px] shrink-0 place-items-center rounded-[8px] border transition cursor-pointer ${
            recordingMic
              ? "border-[#ff453a] bg-[#ff453a] text-white"
              : "border-white/[0.10] bg-white/[0.07] text-[#ff453a] hover:bg-white/[0.14]"
          }`}
        >
          <span className="h-3 w-3 rounded-full bg-current" />
        </button>
        <button
          type="button"
          onClick={() => setLoopEnabled(v => !v)}
          title="Loop (L)"
          aria-label="Loop"
          className={`grid h-[32px] w-[38px] shrink-0 place-items-center rounded-[8px] border cursor-pointer ${
            loopEnabled
              ? "border-[#ff375f]/50 bg-[#ff375f]/25 text-[#ffd5dd]"
              : "border-white/[0.10] bg-white/[0.07] text-[#f5f5f7] hover:bg-white/[0.14]"
          }`}
        >
          <Repeat className="h-3.5 w-3.5" />
        </button>

        <div className="shrink-0 rounded-[8px] border border-white/[0.08] bg-black/55 px-3 py-1 font-mono text-[17px] leading-none tabular-nums">
          <b className="text-white">{formatBarsBeats(playhead, bpm)}</b>
          <span className="mx-1.5 text-[#a1a1a8]">/</span>
          <span className="text-[#f5f5f7]">{formatTimeMs(playhead)}</span>
        </div>

        <span
          className={`shrink-0 rounded-[8px] border px-2.5 py-1 font-mono text-[11px] ${
            recordingMic
              ? "border-[#ff375f]/50 bg-[#ff375f]/25 text-[#ffd5dd]"
              : playing
                ? "border-[#30d158]/40 bg-[#30d158]/15 text-[#63e884]"
                : "border-white/[0.08] bg-black/55 text-[#f5f5f7]"
          }`}
        >
          [{recordingMic ? `Rec ${formatDuration(recSeconds)}` : reaperStatusLabel}]
        </span>

        <div className="hidden shrink-0 items-center gap-3 rounded-[8px] border border-white/[0.08] bg-black/55 px-3 py-1.5 font-mono text-[11px] text-[#f5f5f7] tabular-nums xl:flex">
          <span>LUFS {fmtMeter(liveMetrics.lufs)}</span>
          <span>TP {fmtMeter(liveMetrics.truePeakDb)}</span>
          <span>GR {playing ? (-liveMetrics.grDb).toFixed(1) : "0.0"}</span>
          <span>CORR {playing ? liveMetrics.phase.toFixed(2) : "0.00"}</span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <span className="rounded-[8px] border border-white/[0.08] bg-black/55 px-2.5 py-1.5 font-mono text-[11px] text-[#f5f5f7]">4/4</span>
          <label className="inline-flex items-center gap-1 rounded-[8px] border border-white/[0.08] bg-black/55 px-2 py-1 font-mono text-[11px] text-[#f5f5f7]">
            <span>♩</span>
            <input
              type="number"
              min={40}
              max={240}
              value={bpm}
              onChange={e => setBpm(Math.max(40, Math.min(240, Number(e.target.value) || 120)))}
              aria-label="BPM"
              className="w-11 border-0 bg-transparent text-right font-mono text-[11px] text-white focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setMetronomeOn(v => !v)}
            className={`h-[30px] rounded-[8px] border px-2.5 text-[11px] font-medium cursor-pointer ${
              metronomeOn ? "border-[#ff375f]/50 bg-[#ff375f]/25 text-[#ffd5dd]" : "border-white/[0.10] bg-white/[0.07] text-[#f5f5f7]"
            }`}
          >
            MET
          </button>
          <button
            type="button"
            onClick={() => setArrangementMarkers(v => [...v, { id: crypto.randomUUID(), name: markerName.trim() || `M${v.length + 1}`, time: playhead }].sort((a, b) => a.time - b.time))}
            className="inline-flex h-[30px] items-center gap-1 rounded-[8px] border border-white/[0.10] bg-white/[0.07] px-2.5 text-[11px] font-medium text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"
          >
            <Flag className="h-3 w-3" /> Marker
          </button>
        </div>
      </footer>

      {/* Zero-rerender GPU Drag Tooltip */}
      <div
        ref={dragTooltipRef}
        style={{ display: "none", left: 0, top: 0 }}
        className="pointer-events-none fixed z-[60] rounded bg-black/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-white shadow ring-1 ring-white/25"
      />

      {/* Right-click Context Menu (Clip & Empty Lane — exact prototype EDIT actions) */}
      {contextMenu && (() => {
        const target = contextMenu.trackId ? tracks.find(t => t.id === contextMenu.trackId) ?? null : null;
        const menuItems: Array<[string, string, () => void, boolean?]> = target
          ? [
              ["Split at playhead", "S", () => { handleSplitActiveTrack(); }],
              ["Copy", "Ctrl C", () => handleCopyTrack(target)],
              ["Paste", "Ctrl V", () => handlePasteTrack(), !clipClipboard],
              ["Duplicate", "Ctrl D", () => { handleDuplicateTrack(target); }],
              ["Normalise to −1 dB", "", () => handleNormalizeTrack(target)],
              ["Reverse", "", () => handleReverseTrack(target)],
              ["Remove silence", "", () => handleRemoveSilenceTrack(target)],
              [target.frozen ? "Unfreeze track" : "Freeze with effects", "", () => void handleFreezeTrack(target)],
              ["Export clip as WAV", "", () => void handleExportWav(target)],
              ["Delete clip", "Del", () => { deleteClip(target); }]
            ]
          : [
              ["Import audio here", "", () => fileInputRef.current?.click()],
              ["Paste", "Ctrl V", () => handlePasteTrack(contextMenu.timeSec), !clipClipboard],
              ["Add marker", "M", () => setArrangementMarkers(v => [...v, { id: crypto.randomUUID(), name: `M${v.length + 1}`, time: contextMenu.timeSec ?? playhead }].sort((a, b) => a.time - b.time))]
            ];
        return (
          <div
            className="fixed inset-0 z-50"
            onClick={() => setContextMenu(null)}
            onContextMenu={e => { e.preventDefault(); setContextMenu(null); }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                left: Math.min(contextMenu.x, typeof window !== "undefined" ? window.innerWidth - 220 : contextMenu.x),
                top: Math.min(contextMenu.y, typeof window !== "undefined" ? window.innerHeight - (menuItems.length * 30 + 20) : contextMenu.y)
              }}
              className="fixed min-w-[210px] rounded-[11px] border border-white/[0.16] bg-[#1e1b20]/95 p-1 shadow-[0_18px_40px_rgba(0,0,0,0.75)] backdrop-blur-md"
            >
              {menuItems.map(([label, hint, action, disabled]) => (
                <button
                  key={label}
                  type="button"
                  disabled={disabled}
                  onClick={() => { if (disabled) return; setContextMenu(null); action(); }}
                  className="flex w-full items-center justify-between gap-4 rounded-[7px] px-2.5 py-1.5 text-left text-[11.5px] text-[#f5f5f7] hover:bg-[#3a101b] hover:text-white disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{label}</span>
                  {hint && <small className="font-mono text-[9.5px] text-[#a1a1a8]">{hint}</small>}
                </button>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}