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
  FolderPlus,
  Layers,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Power,
  Repeat,
  RotateCcw,
  Save,
  Scissors,
  SkipBack,
  Sliders,
  Snowflake,
  Square,
  Trash2,
  Upload,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AutomationLaneEditor } from "@/components/audio/automation-lane-editor";
import { FlChannelRack } from "@/components/audio/fl-channel-rack";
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
import { normalizeToLufs, processStereoDynamics, processStereoDynamicEq, processStereoTransientDesigner } from "@/lib/audio-engine-pro";
import { processMasterRack } from "@/lib/mastering-suite";
import { MASTER_HARDWARE_LIBRARY, DEFAULT_MASTER_HARDWARE, createMasterHardwareSlot, processMasterHardwareRack, type MasterHardwareSlot } from "@/lib/master-hardware";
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

export type StudioAudioAsset = {
  id: string;
  project_id: string;
  projectName: string;
  name: string;
  media_type: string;
  url: string | null;
};

type TrackGroup = "Vocals" | "Dialogue" | "Music" | "SFX" | "Master";

type DawTrack = {
  id: string;
  assetId?: string;
  localAudioKey?: string;
  name: string;
  group: TrackGroup;
  buffer: AudioBuffer;
  originalBuffer: AudioBuffer;
  volume: number;         // 0..2
  pan: number;            // -1..1
  mono: boolean;
  muted: boolean;
  solo: boolean;
  frozen: boolean;
  trimStart: number;      // seconds
  trimEnd: number;        // seconds
  offset: number;         // timeline start offset (seconds)
  crossfadeSec: number;   // 0..3
  peaks: number[];
  clipGainDb: number;
  fadeInSec: number;
  fadeOutSec: number;
};

type AutomationPoint = { time: number; value: number };
type TrackAutomation = { volume: AutomationPoint[]; pan: AutomationPoint[] };
type SidechainSettings = { sourceTrackId: string; amount: number; thresholdDb: number; attackMs: number; releaseMs: number };
type ChannelSendSettings = { delay: number; reverb: number; preFader: boolean };
type GroupBusSettings = { gain: number; muted: boolean };
type AuxReturnSettings = { delayTimeSec: number; delayFeedback: number; delayLevel: number; reverbLevel: number };
const DEFAULT_AUX_RETURNS: AuxReturnSettings = { delayTimeSec: 0.28, delayFeedback: 0.24, delayLevel: 0.65, reverbLevel: 0.55 };
const AUDIO_GROUPS: TrackGroup[] = ["Vocals", "Dialogue", "Music", "SFX"];
const DEFAULT_SEND: ChannelSendSettings = { delay: 0, reverb: 0, preFader: false };
function valueAtAutomation(points: AutomationPoint[], time: number, fallback: number) {
  const sorted = [...points].sort((a, b) => a.time - b.time);
  if (!sorted.length) return fallback;
  if (time < sorted[0].time) return fallback;
  if (time === sorted[0].time) return sorted[0].value;
  for (let i = 1; i < sorted.length; i++) {
    if (time <= sorted[i].time) {
      const a = sorted[i - 1], b = sorted[i];
      const span = Math.max(0.0001, b.time - a.time);
      const t = Math.max(0, Math.min(1, (time - a.time) / span));
      return a.value + (b.value - a.value) * t;
    }
  }
  return sorted[sorted.length - 1].value;
}
function scheduleTrackAutomation(param: AudioParam, points: AutomationPoint[], timelineOffset: number, contextStart: number, fallback: number, min: number, max: number) {
  const now = contextStart;
  const sorted = [...points].filter(p => Number.isFinite(p.time) && Number.isFinite(p.value)).sort((a, b) => a.time - b.time);
  const initial = Math.max(min, Math.min(max, valueAtAutomation(sorted, timelineOffset, fallback)));
  param.cancelScheduledValues(now);
  param.setValueAtTime(initial, now);
  for (const point of sorted) {
    if (point.time <= timelineOffset) continue;
    const at = contextStart + (point.time - timelineOffset);
    param.linearRampToValueAtTime(Math.max(min, Math.min(max, point.value)), at);
  }
}
type ChannelProcessingSettings = {
  eqEnabled: boolean; lowGainDb: number; midGainDb: number; midFreq: number; highGainDb: number;
  compEnabled: boolean; thresholdDb: number; ratio: number; attack: number; release: number; bypass: boolean;
};
const DEFAULT_CHANNEL_PROCESSING: ChannelProcessingSettings = {
  eqEnabled: false, lowGainDb: 0, midGainDb: 0, midFreq: 1000, highGainDb: 0,
  compEnabled: false, thresholdDb: -18, ratio: 3, attack: 0.01, release: 0.15, bypass: false
};
type ChannelInsertNodes = { low: BiquadFilterNode; mid: BiquadFilterNode; high: BiquadFilterNode; compressor: DynamicsCompressorNode };
function configureChannelInsertNodes(nodes: ChannelInsertNodes, settings: ChannelProcessingSettings | undefined, now: number) {
  const active = !!settings && !settings.bypass;
  const eqActive = active && !!settings?.eqEnabled;
  const compActive = active && !!settings?.compEnabled;
  const smooth = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, 0.015);
  smooth(nodes.low.gain, eqActive ? settings!.lowGainDb : 0);
  smooth(nodes.mid.gain, eqActive ? settings!.midGainDb : 0);
  smooth(nodes.mid.frequency, eqActive ? Math.max(120, Math.min(10000, settings!.midFreq)) : 1000);
  smooth(nodes.high.gain, eqActive ? settings!.highGainDb : 0);
  smooth(nodes.compressor.threshold, compActive ? settings!.thresholdDb : 0);
  smooth(nodes.compressor.ratio, compActive ? Math.max(1, Math.min(20, settings!.ratio)) : 1);
  smooth(nodes.compressor.attack, compActive ? Math.max(0.001, settings!.attack) : 0.01);
  smooth(nodes.compressor.release, compActive ? Math.max(0.01, settings!.release) : 0.15);
}
function connectChannelProcessing(ctx: BaseAudioContext, input: AudioNode, settings?: ChannelProcessingSettings): AudioNode {
  const low = ctx.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 120;
  const mid = ctx.createBiquadFilter(); mid.type = "peaking"; mid.Q.value = 0.9;
  const high = ctx.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 8000;
  const compressor = ctx.createDynamicsCompressor(); compressor.knee.value = 6;
  const nodes = { low, mid, high, compressor };
  input.connect(low); low.connect(mid); mid.connect(high); high.connect(compressor);
  configureChannelInsertNodes(nodes, settings, ctx.currentTime);
  return compressor;
}
type DynamicsSettings = {
  compEnabled: boolean;
  multiband: boolean;
  threshold: number;      // -48..0 dB
  ratio: number;          // 1..20
  attack: number;         // 0.001..0.1 s
  release: number;        // 0.05..1.0 s
  knee: number;           // 0..30 dB
  makeupDb: number;       // 0..18 dB
  gateEnabled: boolean;
  gateThreshold: number;  // -60..-10 dB
  deEsserEnabled: boolean;
  deEsserFreq: number;    // 4500..9500 Hz
  deEsserAmount: number;  // 0..12 dB cut
  humRemoval: "off" | "50hz" | "60hz";
  plosiveFilter: boolean;
  roomDenoise: number;    // 0..100%
  voiceIsolate: boolean;
  breathControl: number;  // 0..100%
};

type MasteringSettings = {
  masterComp: boolean;
  masterLimiter: boolean;
  limiterCeilingDb: number;
  lowShelfDb: number; bellDb: number; airDb: number; compThresholdDb: number; compRatio: number; compAttackMs: number; compReleaseMs: number; compMakeupDb: number; saturationDrive: number; saturationMix: number; stereoWidth: number;
  hardwareRack: MasterHardwareSlot[];
  masterGainDb: number;
  targetLufs: number;
};

type RackTab = "eq" | "dynamics" | "pitch" | "fx" | "master";
type AudioWorkspace = "session" | "recording" | "editing" | "processing" | "plugins" | "mixing" | "mastering" | "analysis";

type SavedCustomPreset = {
  name: string;
  eqBands: EqBandConfig[];
  fxRack: FxSlot[];
  dynamics: DynamicsSettings;
};

const CUSTOM_PRESETS_KEY = "drix_daw_custom_presets_v1";
const WORKSPACE_STATE_KEY = "drix_daw_workspace_v2";
const LOCAL_AUDIO_DB_NAME = "drix-audio-workspace";
const LOCAL_AUDIO_STORE = "pcm-assets";
const TRACK_ACCENT_COLORS = ["#ff4d63", "#ffb02e", "#4ade80", "#60a5fa", "#c084fc", "#2dd4bf"] as const;

function formatTimeTenths(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalTenths = Math.floor(safe * 10);
  const tenths = totalTenths % 10;
  const totalSec = Math.floor(totalTenths / 10);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

function formatRulerTick(seconds: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function buildMirroredWaveformPath(peaks: number[], width: number, height: number): string {
  if (!peaks.length) return "";
  const mid = height / 2;
  const maxAmp = mid - 3;
  const step = width / Math.max(1, peaks.length - 1);
  let upper = "";
  let lower = "";
  for (let i = 0; i < peaks.length; i++) {
    const x = (i * step).toFixed(1);
    const amp = Math.max(1.2, Math.min(1, peaks[i] || 0) * maxAmp);
    upper += `${i === 0 ? "M" : "L"}${x},${(mid - amp).toFixed(1)} `;
  }
  for (let i = peaks.length - 1; i >= 0; i--) {
    const x = (i * step).toFixed(1);
    const amp = Math.max(1.2, Math.min(1, peaks[i] || 0) * maxAmp);
    lower += `L${x},${(mid + amp).toFixed(1)} `;
  }
  return `${upper}${lower}Z`;
}

function openLocalAudioDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(LOCAL_AUDIO_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LOCAL_AUDIO_STORE)) db.createObjectStore(LOCAL_AUDIO_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local audio storage."));
  });
}

async function saveLocalAudioBlob(key: string, blob: Blob): Promise<void> {
  const db = await openLocalAudioDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(LOCAL_AUDIO_STORE, "readwrite");
    tx.objectStore(LOCAL_AUDIO_STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save local audio."));
    tx.onabort = () => reject(tx.error ?? new Error("Local audio save was aborted."));
  });
  db.close();
}

async function loadLocalAudioBlob(key: string): Promise<Blob | null> {
  const db = await openLocalAudioDatabase();
  const result = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(LOCAL_AUDIO_STORE, "readonly");
    const request = tx.objectStore(LOCAL_AUDIO_STORE).get(key);
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null);
    request.onerror = () => reject(request.error ?? new Error("Could not restore local audio."));
  });
  db.close();
  return result;
}

function audioBufferToPcmWav(buffer: AudioBuffer): Blob {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, channel) => buffer.getChannelData(channel).slice());
  return new Blob([encodeWavWithFormat(channels, buffer.sampleRate, 24)], { type: "audio/wav" });
}


const DEFAULT_DYNAMICS: DynamicsSettings = {
  compEnabled: false,
  multiband: false,
  threshold: -18,
  ratio: 3.5,
  attack: 0.008,
  release: 0.18,
  knee: 12,
  makeupDb: 0,
  gateEnabled: false,
  gateThreshold: -42,
  deEsserEnabled: false,
  deEsserFreq: 6800,
  deEsserAmount: 0,
  humRemoval: "off",
  plosiveFilter: false,
  roomDenoise: 0,
  voiceIsolate: false,
  breathControl: 0
};

const DEFAULT_MASTERING: MasteringSettings = {
  masterComp: false,
  masterLimiter: false,
  limiterCeilingDb: -1.0,
  masterGainDb: 0,
  targetLufs: -14,
  lowShelfDb: 0, bellDb: 0, airDb: 0, compThresholdDb: -18, compRatio: 2, compAttackMs: 15, compReleaseMs: 120, compMakeupDb: 0, saturationDrive: 0, saturationMix: 0, stereoWidth: 100, hardwareRack: DEFAULT_MASTER_HARDWARE
};

function computePeaks(buffer: AudioBuffer, bars = 180): number[] {
  const ch = buffer.getChannelData(0);
  const block = Math.max(1, Math.floor(ch.length / bars));
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    let max = 0;
    const start = i * block;
    const end = Math.min(ch.length, start + block);
    for (let j = start; j < end; j += Math.max(1, Math.floor(block / 64))) {
      const v = Math.abs(ch[j]);
      if (v > max) max = v;
    }
    out.push(max);
  }
  return out;
}

export function AudioStudioClient({
  assets,
  initialProjectId,
  initialSampleRate
}: {
  assets: StudioAudioAsset[];
  initialProjectId?: string;
  initialSampleRate: ExportSampleRate;
}) {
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
  const [showBrowser, setShowBrowser] = useState(true);
  const [browserTab, setBrowserTab] = useState<"media" | "tools" | "presets">("media");
  const [showInspector, setShowInspector] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  function openTool(workspace: AudioWorkspace, nextRack?: RackTab) {
    setActiveWorkspace(workspace);
    if (nextRack) setRackTab(nextRack);
    setDrawerOpen(true);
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
  const [recordingMic, setRecordingMic] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  // Export & Reference
  const [exportBitDepth, setExportBitDepth] = useState<WavBitDepth>(24);
  const [exportSampleRate, setExportSampleRate] = useState<ExportSampleRate>(initialSampleRate);
  const [exporting, setExporting] = useState(false);
  const [savingToProject, setSavingToProject] = useState(false);
  const [status, setStatus] = useState("Load a project track, import audio, or record from your microphone to begin mastering.");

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
  const dspWorkletContextRef = useRef<BaseAudioContext | null>(null);
  const dspWorkletLoadRef = useRef<Promise<boolean> | null>(null);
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

  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || trackNodesRef.current.size === 0) return;
    const now = ctx.currentTime;
    const anySolo = tracks.some(t => t.solo);
    for (const track of tracks) {
      const nodes = trackNodesRef.current.get(track.id);
      if (!nodes) continue;
      const audible = !track.muted && (!anySolo || track.solo);
      nodes.gain.gain.setTargetAtTime(audible ? 1 : 0, now, 0.015);
      const automation = trackAutomation[track.id];
      if (automation?.volume?.length) scheduleTrackAutomation(nodes.automationGain.gain, automation.volume, playhead, now, track.volume, 0, 2);
      else nodes.automationGain.gain.setTargetAtTime(track.volume, now, 0.015);
      if (automation?.pan?.length) scheduleTrackAutomation(nodes.panner.pan, automation.pan, playhead, now, track.pan, -1, 1);
      else nodes.panner.pan.setTargetAtTime(track.mono ? 0 : track.pan, now, 0.015);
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
      const setting = groupBusSettings[group] ?? { gain: 1, muted: false };
      if (node) node.gain.setTargetAtTime(setting.muted ? 0 : setting.gain, now, 0.015);
    }
  }, [channelSends, groupBusSettings, trackAutomation, trackRouting, tracks]);

  const activeTrack = useMemo(
    () => tracks.find(t => t.id === activeTrackId) ?? tracks[0] ?? null,
    [tracks, activeTrackId]
  );

  const totalDuration = useMemo(() => {
    if (tracks.length === 0) return 0;
    return Math.max(
      ...tracks.map(t => t.offset + Math.max(0.1, t.trimEnd - t.trimStart))
    );
  }, [tracks]);

  const overviewPeaks = useMemo(() => {
    const bins = 240;
    if (tracks.length === 0 || totalDuration <= 0) return new Array<number>(bins).fill(0);
    const out = new Array<number>(bins).fill(0);
    for (const track of tracks) {
      if (track.muted) continue;
      const clipStart = track.offset;
      const clipLen = Math.max(0.1, track.trimEnd - track.trimStart);
      const srcLen = Math.max(0.1, track.buffer.duration);
      const n = track.peaks.length;
      if (!n) continue;
      for (let i = 0; i < bins; i++) {
        const t = (i / (bins - 1)) * totalDuration;
        if (t < clipStart || t > clipStart + clipLen) continue;
        const srcTime = track.trimStart + (t - clipStart);
        const idx = Math.max(0, Math.min(n - 1, Math.floor((srcTime / srcLen) * (n - 1))));
        const val = (track.peaks[idx] ?? 0) * Math.min(1.5, Math.max(0.15, track.volume));
        if (val > out[i]) out[i] = val;
      }
    }
    return out;
  }, [tracks, totalDuration]);

  const activeTrackIndex = activeTrack ? tracks.findIndex(t => t.id === activeTrack.id) : -1;
  const playheadPct = totalDuration > 0 ? Math.max(0, Math.min(100, (playhead / totalDuration) * 100)) : 0;
  const rulerTicks = useMemo(() => {
    const span = totalDuration > 0 ? totalDuration : 360;
    return Array.from({ length: 7 }, (_, i) => formatRulerTick((span * i) / 6));
  }, [totalDuration]);

  const restoredWorkspaceRef = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
      if (raw) setCustomPresets(JSON.parse(raw) as SavedCustomPreset[]);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Auto-restore saved Audio Studio workspace (EQ, Dynamics, FX, Auto-Tune, Master & project tracks)
  useEffect(() => {
    if (restoredWorkspaceRef.current) return;
    try {
      const raw = localStorage.getItem(WORKSPACE_STATE_KEY);
      if (!raw) { restoredWorkspaceRef.current = true; return; }
      const saved = JSON.parse(raw) as {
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
        savedTracks?: {
          trackId?: string;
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
      // Wait for project media metadata when this workspace references server assets.
      // Local-only sessions can restore immediately from IndexedDB without project assets.
      if (assets.length === 0 && saved.savedTracks?.some(track => track.assetId && !track.localAudioKey)) return;
      restoredWorkspaceRef.current = true;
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

      if (saved.savedTracks?.length) {
        void (async () => {
          const restored: DawTrack[] = [];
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
              if (!audioData) continue;
              const decoded = await ctx.decodeAudioData(audioData);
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
                frozen: false,
                trimStart: Math.min(st.trimStart, decoded.duration),
                trimEnd: Math.min(st.trimEnd || decoded.duration, decoded.duration),
                offset: st.offset,
                crossfadeSec: st.crossfadeSec,
                peaks: computePeaks(decoded),
                clipGainDb: st.clipGainDb ?? 0, fadeInSec: st.fadeInSec ?? 0, fadeOutSec: st.fadeOutSec ?? 0
              });
            } catch {
              // skip unreadable track
            }
          }
          if (restored.length > 0) {
            setTracks(restored);
            setActiveTrackId(restored[0].id);
            setStatus(`Restored your previous Audio Studio session (${restored.length} track${restored.length > 1 ? "s" : ""} + DSP settings).`);
          }
        })();
      }
    } catch {
      restoredWorkspaceRef.current = true;
      // ignore invalid saved state
    }
  }, [assets]);

  // Continuously persist Audio Studio workspace (debounced so slider drags stay silky smooth)
  useEffect(() => {
    const saveTimer = window.setTimeout(() => {
      try {
        const payload = {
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
        arrangementMarkers,
        savedTracks: tracks
          .filter(t => t.assetId || t.localAudioKey)
          .map(t => ({
            trackId: t.id,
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
          }))
      };
        localStorage.setItem(WORKSPACE_STATE_KEY, JSON.stringify(payload));
      } catch {
        // ignore storage quota errors
      }
    }, 400);
    return () => window.clearTimeout(saveTimer);
  }, [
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
    arrangementMarkers,
    tracks,
  ]);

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
    (name: string, buffer: AudioBuffer, group: TrackGroup = "Vocals", assetId?: string, localAudioKey?: string) => {
      const id = crypto.randomUUID();
      const newTrack: DawTrack = {
        id,
        assetId,
        localAudioKey,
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
        offset: 0,
        crossfadeSec: 0,
        peaks: computePeaks(buffer), clipGainDb: 0, fadeInSec: 0, fadeOutSec: 0
      };
      setTracks(prev => [...prev, newTrack]);
      setActiveTrackId(id);
      setStatus(`Added track "${name}" (${buffer.sampleRate} Hz, ${buffer.numberOfChannels}ch, ${formatDuration(buffer.duration)})`);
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
      const decoded = await ctx.decodeAudioData(ab);
      appendBufferAsTrack(asset.name, decoded, asset.media_type === "audio" ? "Music" : "Dialogue", asset.id);
    } catch (err) {
      setStatus(`Decode error: ${err instanceof Error ? err.message : "Unsupported audio"}`);
    } finally {
      setLoadingAsset(false);
    }
  }

  async function appendPersistentLocalBuffer(name: string, buffer: AudioBuffer, group: TrackGroup, originalFile?: Blob) {
    const key = crypto.randomUUID();
    try {
      await saveLocalAudioBlob(key, originalFile ?? audioBufferToPcmWav(buffer));
      appendBufferAsTrack(name, buffer, group, undefined, key);
      setStatus(`Imported "${name}" and saved its PCM source in this workstation's local audio library.`);
    } catch (err) {
      appendBufferAsTrack(name, buffer, group);
      setStatus(`Imported "${name}", but browser storage could not preserve its source: ${err instanceof Error ? err.message : "Storage unavailable"}`);
    }
  }

  async function handleImportLocalFile(file: File) {
    setLoadingAsset(true);
    setStatus(`Importing ${file.name}…`);
    try {
      const ab = await file.arrayBuffer();
      const ctx = getAudioContext();
      const decoded = await ctx.decodeAudioData(ab);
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
    if (dspWorkletContextRef.current !== ctx) {
      dspWorkletContextRef.current = ctx;
      dspWorkletLoadRef.current = ctx.audioWorklet
        .addModule("/audio/drix-live-dsp.js")
        .then(() => true)
        .catch(() => false);
    }
    return (await dspWorkletLoadRef.current) ?? false;
  }

  async function handleToggleMicRecording() {
    if (recordingMic) {
      const node = micRecorderRef.current;
      const source = micSourceRef.current;
      const context = micContextRef.current;
      try { source?.disconnect(); node?.disconnect(); micSilentGainRef.current?.disconnect(); } catch { /* already disconnected */ }
      // Let the final render quantum's transferred PCM message reach the main thread.
      await new Promise(resolve => setTimeout(resolve, 0));
      node?.port.close();
      micStreamRef.current?.getTracks().forEach(track => track.stop());
      micRecorderRef.current = null;
      micSourceRef.current = null;
      micSilentGainRef.current = null;
      micStreamRef.current = null;
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      setRecordingMic(false);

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
          const decoded = await getAudioContext().decodeAudioData(wav.slice(0));
          await appendPersistentLocalBuffer(`Vocal Take ${tracks.length + 1}`, decoded, "Vocals");
          setStatus(`Recorded lossless ${sampleRate} Hz / 24-bit PCM vocal take and preserved it in the local audio library.`);
        } catch (err) {
          setStatus(`Could not decode the recorded PCM take: ${err instanceof Error ? err.message : "Decode error"}`);
        }
      }
      if (context && context.state !== "closed") await context.close();
      micContextRef.current = null;
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 }
      });
      micStreamRef.current = stream;
      const context = new AudioContext({ sampleRate: 48000 });
      micContextRef.current = context;
      const loaded = await ensureAudioWorklet(context);
      if (!loaded) throw new Error("This browser does not support the DRIX PCM recording worklet.");
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      micSourceRef.current = source;
      const recorder = new AudioWorkletNode(context, "drix-pcm-recorder", {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2
      });
      const silent = context.createGain();
      micRecorderRef.current = recorder;
      micSilentGainRef.current = silent;
      silent.gain.value = 0;
      micStreamRef.current = stream;
      micContextRef.current = context;
      micSourceRef.current = source;
      micRecorderRef.current = recorder;
      micSilentGainRef.current = silent;
      micChunksRef.current = [];
      recorder.port.onmessage = event => {
        const data = event.data as { left?: Float32Array; right?: Float32Array };
        if (data.left && data.right) micChunksRef.current.push({ left: data.left, right: data.right });
      };
      source.connect(recorder);
      recorder.connect(silent);
      silent.connect(context.destination);
      setRecSeconds(0);
      setRecordingMic(true);
      setStatus("Recording uncompressed stereo PCM from the selected microphone input…");
      recTimerRef.current = setInterval(() => setRecSeconds(s => s + 1), 1000);
    } catch (err) {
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

      if (bypassAll || (!hasActiveEq && !hasActiveDyn && !hasActiveFx && !hasActiveMaster)) {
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

      // 5. Master Bus (Glue Compressor + Lookahead Peak Limiter + Master Gain)
      if (mastering.masterComp) {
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
    [bypassAll, dynamicEq, dynamics, eqBands, eqBypass, soloEqBandId, formantShift, fxRack, fxModulation, mastering]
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
        const rawElapsed = startOffsetRef.current + (ctx.currentTime - startWallRef.current);
        if (!loopEnabled && rawElapsed >= duration) {
          setPlayhead(0);
          stopPlayback();
          return;
        }
        const elapsed = loopEnabled && duration > 0 ? rawElapsed % duration : rawElapsed;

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
            if (activeWorkspaceRef.current === "analysis") {
              const fieldSamples: Array<{ left: number; right: number }> = [];
              for (let sample = 0; sample < timeL.length; sample += 16) fieldSamples.push({ left: timeL[sample], right: timeR[sample] });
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
    [eqBands, eqBypass, soloEqBandId, loopEnabled, stopPlayback]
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
      const setting = groupBusSettings[group] ?? { gain: 1, muted: false };
      bus.gain.value = setting.muted ? 0 : setting.gain;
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
    const offset = playhead >= totalDuration - 0.05 ? 0 : playhead;

    for (const track of tracks) {
      const clipLen = Math.max(0.05, track.trimEnd - track.trimStart);
      const trackEnd = track.offset + clipLen;
      if (offset >= trackEnd) continue;

      const src = ctx.createBufferSource();
      src.buffer = track.buffer;
      const delay = Math.max(0, track.offset - offset);
      const startInClip = track.trimStart + Math.max(0, offset - track.offset);
      const playLen = Math.max(0.01, track.trimEnd - startInClip);

      const isAudible = !track.muted && (!anySolo || track.solo);
      const gain = ctx.createGain();
      gain.gain.value = isAudible ? 1 : 0;

      const panner = ctx.createStereoPanner();
      panner.pan.value = track.mono ? 0 : track.pan;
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
      configureChannelInsertNodes(inserts, channelProcessing[track.id], ctx.currentTime);
      src.connect(low); low.connect(mid); mid.connect(high); high.connect(compressor);
      const channelFxOutput = buildFxChain(ctx, compressor, channelFxRacks[track.id] ?? DEFAULT_FX_RACK, ctx.currentTime, [], workletReadyRef.current);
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
      channelFxOutput.connect(delaySendPre); sidechainGain.connect(delaySendPost);
      channelFxOutput.connect(reverbSendPre); sidechainGain.connect(reverbSendPost);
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
      const automationStart = ctx.currentTime + delay;
      scheduleTrackAutomation(automationGain.gain, automation?.volume ?? [], offset + delay, automationStart, track.volume, 0, 2);
      scheduleTrackAutomation(panner.pan, automation?.pan ?? [], offset + delay, automationStart, track.mono ? 0 : track.pan, -1, 1);
      trackNodesRef.current.set(track.id, { gain, clipEnvelope, automationGain, sidechainGain, panner, analyserL, analyserR, inserts, delaySendPre, delaySendPost, reverbSendPre, reverbSendPost, routeGains });

      // Apply smooth crossfade envelope when audible
      const clipStartAt = ctx.currentTime + delay;
      const clipGain = Math.pow(10, track.clipGainDb / 20);
      const fadeIn = Math.min(track.fadeInSec, playLen / 2);
      const fadeOut = Math.min(track.fadeOutSec, playLen / 2);
      const elapsedInClip = Math.max(0, offset - track.offset);
      const remainingClip = Math.max(0, trackEnd - offset);
      clipEnvelope.gain.setValueAtTime(clipGain * (fadeIn > elapsedInClip && fadeIn > 0 ? elapsedInClip / fadeIn : 1), clipStartAt);
      if (fadeIn > elapsedInClip + 0.005) clipEnvelope.gain.linearRampToValueAtTime(clipGain, clipStartAt + fadeIn - elapsedInClip);
      if (fadeOut > 0.005 && remainingClip > fadeOut) { clipEnvelope.gain.setValueAtTime(clipGain, clipStartAt + remainingClip - fadeOut); clipEnvelope.gain.linearRampToValueAtTime(0.0001, clipStartAt + remainingClip); }
      const fade = Math.min(track.crossfadeSec, playLen / 3);
      if (isAudible && fade > 0.005) {
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
        gain.gain.linearRampToValueAtTime(1, ctx.currentTime + delay + fade);
        gain.gain.setValueAtTime(1, ctx.currentTime + delay + playLen - fade);
        gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + delay + playLen);
      }

      if (loopEnabled) {
        src.loop = true;
        src.loopStart = track.trimStart;
        src.loopEnd = Math.max(track.trimStart + 0.1, track.trimEnd);
        src.start(ctx.currentTime + delay, startInClip);
      } else {
        src.start(ctx.currentTime + delay, startInClip, playLen);
      }
      sources.push(src);
    }

    activeSourcesRef.current = sources;
    startWallRef.current = ctx.currentTime;
    startOffsetRef.current = offset;
    skipNextHotSwapRef.current = true;
    setPlaying(true);
    startTelemetryLoop(ctx, totalDuration);
  }, [
    buildProcessingGraph,
    getAudioContext,
    loopEnabled,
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
    dynamicEq,
    fxRack
  ]);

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

  // REAL-TIME TRACK GAIN / PAN / MUTE / SOLO LIVE UPDATES
  useEffect(() => {
    if (!playing || !audioCtxRef.current) return;
    const now = audioCtxRef.current.currentTime;
    const anySolo = tracks.some(t => t.solo);
    for (const track of tracks) {
      const nodes = trackNodesRef.current.get(track.id);
      if (!nodes) continue;
      const isAudible = !track.muted && (!anySolo || track.solo);
      nodes.gain.gain.cancelScheduledValues(now);
      nodes.gain.gain.setTargetAtTime(isAudible ? 1 : 0, now, 0.015);
      if (!trackAutomation[track.id]?.volume?.length) nodes.automationGain.gain.setTargetAtTime(track.volume, now, 0.015);
      if (!trackAutomation[track.id]?.pan?.length) nodes.panner.pan.setTargetAtTime(track.mono ? 0 : track.pan, now, 0.015);
    }
  }, [playing, tracks, trackAutomation]);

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

  // Pro DAW Keyboard Shortcuts (Space = Play/Pause, L = Loop, B = A/B Bypass)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key.toLowerCase() === "l" && !e.ctrlKey && !e.metaKey) {
        setLoopEnabled(v => !v);
      } else if (e.key.toLowerCase() === "b" && !e.ctrlKey && !e.metaKey) {
        setBypassAll(v => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleTogglePlay]);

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
      setTracks(prev =>
        prev.map(t =>
          t.id === activeTrack.id ? { ...t, buffer, peaks: computePeaks(buffer) } : t
        )
      );
      setStatus(
        `Pitch corrected ${correctedFrames}/${totalVoicedFrames} voiced frames (${NOTE_NAMES[pitchKey]} ${pitchScale}) on ${activeTrack.name}`
      );
    } catch (err) {
      setStatus(`Pitch DSP failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setProcessingPitch(false);
    }
  }

  function handleRevertPitch() {
    if (!activeTrack) return;
    setTracks(prev =>
      prev.map(t =>
        t.id === activeTrack.id
          ? { ...t, buffer: t.originalBuffer, peaks: computePeaks(t.originalBuffer) }
          : t
      )
    );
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

  function handleDuplicateTrack(track: DawTrack) {
    const copy: DawTrack = {
      ...track,
      id: crypto.randomUUID(),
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

  function handleSplitActiveTrack() {
    if (!activeTrack) return;
    const localSplit = playhead - activeTrack.offset + activeTrack.trimStart;
    if (localSplit <= activeTrack.trimStart + 0.1 || localSplit >= activeTrack.trimEnd - 0.1) {
      setStatus("Move playhead inside the active region to split.");
      return;
    }
    const rightRegion: DawTrack = {
      ...activeTrack,
      id: crypto.randomUUID(),
      name: `${activeTrack.name} (Part 2)`,
      trimStart: localSplit,
      offset: playhead
    };
    if (channelProcessing[activeTrack.id]) setChannelProcessing(previous => ({ ...previous, [rightRegion.id]: { ...previous[activeTrack.id] } }));
    if (channelFxRacks[activeTrack.id]) setChannelFxRacks(previous => ({ ...previous, [rightRegion.id]: previous[activeTrack.id].map(slot => ({ ...slot })) }));
    if (channelSends[activeTrack.id]) setChannelSends(previous => ({ ...previous, [rightRegion.id]: { ...previous[activeTrack.id] } }));
    if (trackRouting[activeTrack.id]) setTrackRouting(previous => ({ ...previous, [rightRegion.id]: previous[activeTrack.id] }));
    if (trackAutomation[activeTrack.id]) setTrackAutomation(previous => ({ ...previous, [rightRegion.id]: { volume: [...previous[activeTrack.id].volume], pan: [...previous[activeTrack.id].pan] } }));
    setTracks(prev =>
      prev.flatMap(t =>
        t.id === activeTrack.id ? [{ ...t, trimEnd: localSplit }, rightRegion] : [t]
      )
    );
    setStatus(`Split "${activeTrack.name}" at ${formatDuration(playhead)}`);
  }

  // Render full multitrack mix or single track offline at chosen Sample Rate & Bit Depth
  async function renderOfflineWav(singleTrack?: DawTrack): Promise<{ blob: Blob; filename: string }> {
    const targetTracks = singleTrack ? [singleTrack] : tracks;
    const anySolo = !singleTrack && targetTracks.some(t => t.solo);
    const baseDuration = singleTrack
      ? Math.max(0.1, singleTrack.trimEnd - singleTrack.trimStart)
      : Math.max(0.1, totalDuration);
    const hasAuxReturns = targetTracks.some(track => {
      const send = channelSends[track.id];
      return (send?.delay ?? 0) > 0 || (send?.reverb ?? 0) > 0;
    });
    const dur = baseDuration + (hasAuxReturns ? 3 : 0);

    const frameCount = Math.ceil(dur * exportSampleRate);
    const offline = new OfflineAudioContext(2, frameCount, exportSampleRate);
    const offlineWorkletReady = await ensureAudioWorklet(offline);
    const mixBus = offline.createGain();
    buildProcessingGraph(offline, mixBus, offline.destination, 0, false, offlineWorkletReady);
    const groupBuses = new Map<string, GainNode>();
    for (const group of AUDIO_GROUPS) {
      const bus = offline.createGain();
      const setting = groupBusSettings[group] ?? { gain: 1, muted: false };
      bus.gain.value = setting.muted ? 0 : setting.gain;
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

    for (const track of targetTracks) {
      if (!singleTrack && (track.muted || (anySolo && !track.solo))) continue;
      const src = offline.createBufferSource();
      src.buffer = track.buffer;
      const g = offline.createGain();
      g.gain.value = 1;
      const pan = offline.createStereoPanner();
      pan.pan.value = track.mono ? 0 : track.pan;
      const channelInput = connectChannelProcessing(offline, src, channelProcessing[track.id]);
      const fxOutput = buildFxChain(offline, channelInput, channelFxRacks[track.id] ?? DEFAULT_FX_RACK, 0, [], offlineWorkletReady);
      const clipEnvelope = offline.createGain();
      const clipGain = Math.pow(10, track.clipGainDb / 20);
      const fadeIn = Math.min(track.fadeInSec, Math.max(0.05, track.trimEnd-track.trimStart)/2);
      const fadeOut = Math.min(track.fadeOutSec, Math.max(0.05, track.trimEnd-track.trimStart)/2);
      clipEnvelope.gain.setValueAtTime(fadeIn > 0 ? 0.0001 : clipGain, singleTrack ? 0 : track.offset);
      if (fadeIn > 0) clipEnvelope.gain.linearRampToValueAtTime(clipGain, (singleTrack ? 0 : track.offset)+fadeIn);
      if (fadeOut > 0) { const start=(singleTrack ? 0 : track.offset)+Math.max(0.05,track.trimEnd-track.trimStart); clipEnvelope.gain.setValueAtTime(clipGain,start-fadeOut); clipEnvelope.gain.linearRampToValueAtTime(0.0001,start); }
      const automationGain = offline.createGain();
      automationGain.gain.value = track.volume;
      fxOutput.connect(g); g.connect(clipEnvelope); clipEnvelope.connect(automationGain); automationGain.connect(pan);
      const send = { ...DEFAULT_SEND, ...channelSends[track.id] };
      const delaySendPre = offline.createGain(); delaySendPre.gain.value = send.preFader ? send.delay : 0;
      const delaySendPost = offline.createGain(); delaySendPost.gain.value = send.preFader ? 0 : send.delay;
      const reverbSendPre = offline.createGain(); reverbSendPre.gain.value = send.preFader ? send.reverb : 0;
      const reverbSendPost = offline.createGain(); reverbSendPost.gain.value = send.preFader ? 0 : send.reverb;
      fxOutput.connect(delaySendPre); automationGain.connect(delaySendPost);
      fxOutput.connect(reverbSendPre); automationGain.connect(reverbSendPost);
      delaySendPre.connect(delayNode); delaySendPost.connect(delayNode);
      reverbSendPre.connect(reverbInput); reverbSendPost.connect(reverbInput);
      const route = trackRouting[track.id] ?? (track.group === "Master" ? "master" : track.group);
      pan.connect(route === "master" ? mixBus : (groupBuses.get(route) ?? mixBus));
      const timelineOffset = track.offset;
      const contextStart = singleTrack ? 0 : track.offset;
      scheduleTrackAutomation(automationGain.gain, trackAutomation[track.id]?.volume ?? [], timelineOffset, contextStart, track.volume, 0, 2);
      scheduleTrackAutomation(pan.pan, trackAutomation[track.id]?.pan ?? [], timelineOffset, contextStart, track.mono ? 0 : track.pan, -1, 1);

      const startAt = singleTrack ? 0 : track.offset;
      const len = Math.max(0.05, track.trimEnd - track.trimStart);
      src.start(startAt, track.trimStart, len);
    }

    const rendered = await offline.startRendering();
    let channels: Float32Array<ArrayBufferLike>[] = [rendered.getChannelData(0), rendered.getChannelData(1)];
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
    const masterRackOutput = processMasterRack({ left: channels[0], right: channels[1], sampleRate: exportSampleRate }, { ...mastering, compEnabled: mastering.masterComp, limiterEnabled: mastering.masterLimiter });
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
    if (tracks.length === 0) return;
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
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setStatus(`Exported ${filename} (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);
    } catch (err) {
      setStatus(`Export failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setExporting(false);
    }
  }

  async function handleSaveMasterToProject() {
    const projectId =
      initialProjectId ?? assets.find(a => a.id === selectedAssetId)?.project_id ?? assets[0]?.project_id;
    if (!projectId || tracks.length === 0) {
      setStatus("Select a project asset first to save master WAV back to your DRIX STUDIO project.");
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
      if (dbErr) throw new Error(dbErr.message);
      setStatus(`Saved ${filename} to DRIX STUDIO Media Library.`);
    } catch (err) {
      setStatus(`Save failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setSavingToProject(false);
    }
  }

  async function handleFreezeTrack(track: DawTrack) {
    setStatus(`Freezing "${track.name}" through its channel inserts and track FX…`);
    try {
      const dur = Math.max(0.1, track.trimEnd - track.trimStart);
      const sampleRate = track.buffer.sampleRate;
      const offline = new OfflineAudioContext(2, Math.ceil(dur * sampleRate), sampleRate);
      const offlineWorkletReady = await ensureAudioWorklet(offline);
      const src = offline.createBufferSource();
      src.buffer = track.buffer;
      const channelInput = connectChannelProcessing(offline, src, channelProcessing[track.id]);
      const fxOutput = buildFxChain(offline, channelInput, channelFxRacks[track.id] ?? DEFAULT_FX_RACK, 0, [], offlineWorkletReady);
      const fade = offline.createGain();
      const fadeIn = Math.min(track.fadeInSec, dur / 2);
      const fadeOut = Math.min(track.fadeOutSec, dur / 2);
      fade.gain.setValueAtTime(fadeIn > 0 ? 0.0001 : 1, 0);
      if (fadeIn > 0) fade.gain.linearRampToValueAtTime(1, fadeIn);
      if (fadeOut > 0) {
        fade.gain.setValueAtTime(1, Math.max(0, dur - fadeOut));
        fade.gain.linearRampToValueAtTime(0.0001, dur);
      }
      fxOutput.connect(fade);
      fade.connect(offline.destination);
      src.start(0, track.trimStart, dur);
      const rendered = await offline.startRendering();
      updateTrack(track.id, {
        buffer: rendered,
        frozen: true,
        trimStart: 0,
        trimEnd: rendered.duration,
        fadeInSec: 0,
        fadeOutSec: 0,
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

  return (
    <div className="audio-workstation flex h-[calc(100vh-116px)] min-h-[620px] flex-col gap-1.5 overflow-hidden">
      {/* 1. UNIFIED CAPSULE TRANSPORT BAR + CENTER LCD + TRACK ACTIONS */}
      <div className="studio-toolbar shrink-0 overflow-hidden rounded-[12px] border border-white/[0.11]">
        {/* Row A: Transport Capsule | Center LCD Well | Project & FX Capsule */}
        <div className="flex min-h-[54px] flex-wrap items-center gap-2 border-b border-white/[0.08] px-2.5 py-1.5">
          {/* Left Transport Capsule */}
          <div className="inline-flex flex-wrap items-center gap-[2px] rounded-[11px] border border-white/[0.10] bg-[rgba(255,255,255,0.04)] p-[3px]">
            <button
              type="button"
              onClick={() => {
                if (playing) seekToPlayhead(0);
                else setPlayhead(0);
              }}
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[#f5f5f7] hover:bg-white/[0.10] cursor-pointer"
              aria-label="Return to start"
              title="Return to 00:00"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              disabled={tracks.length === 0}
              className={`inline-flex h-[30px] items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-semibold text-white disabled:opacity-40 cursor-pointer ${
                playing
                  ? "bg-[#d11a2a] shadow-[0_2px_10px_rgba(209,26,42,0.5)]"
                  : "bg-gradient-to-b from-[#ff3b5c] to-[#c70f2d] shadow-[0_2px_10px_rgba(209,26,42,0.4)] hover:brightness-110"
              }`}
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setPlayhead(0);
              }}
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[#f5f5f7] hover:bg-white/[0.10] cursor-pointer"
              aria-label="Stop"
              title="Stop & return to 00:00"
            >
              <Square className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => void handleToggleMicRecording()}
              className={`inline-flex h-[30px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-semibold cursor-pointer ${
                recordingMic
                  ? "bg-gradient-to-b from-[#ff3b5c] to-[#c70f2d] text-white shadow-[0_2px_10px_rgba(209,26,42,0.55)]"
                  : "text-[#ff6b7f] hover:bg-white/[0.10]"
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              {recordingMic ? `REC ${formatDuration(recSeconds)}` : "Record"}
            </button>
            <button
              type="button"
              onClick={() => setLoopEnabled(v => !v)}
              className={`inline-flex h-[30px] items-center gap-1 rounded-[8px] px-2 text-[11.5px] font-medium cursor-pointer ${
                loopEnabled
                  ? "bg-white/[0.14] text-white"
                  : "text-[#a1a1aa] hover:bg-white/[0.10] hover:text-white"
              }`}
              title="Loop Playback (Hotkey: L)"
            >
              <Repeat className="h-3.5 w-3.5" /> Loop
            </button>
            <div className="flex h-[30px] items-center gap-1 rounded-[8px] px-2">
              <button
                type="button"
                onClick={() => setMetronomeOn(v => !v)}
                className={`text-[11px] font-medium cursor-pointer ${
                  metronomeOn ? "text-[#ff4d63]" : "text-[#a1a1aa] hover:text-white"
                }`}
                title="Toggle BPM Click Metronome"
              >
                Click
              </button>
              <input
                type="number"
                min={40}
                max={220}
                value={bpm}
                onChange={e => setBpm(Math.max(40, Math.min(220, Number(e.target.value) || 120)))}
                aria-label="BPM"
                className="h-[22px] w-10 border-0 bg-transparent text-right font-mono text-[11.5px] font-semibold text-white tabular-nums focus:outline-none"
              />
            </div>
          </div>

          {/* Center LCD Metering Well */}
          <div className="mx-auto flex items-center gap-3.5 rounded-[11px] border border-white/[0.13] bg-gradient-to-b from-[#000000] to-[#0c0a0d] px-4 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_16px_rgba(0,0,0,0.4)]">
            <div className="flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-[22px] font-light leading-none tracking-[-0.02em] text-white">
                {formatTimeTenths(playhead)}
              </span>
              <span className="text-[11px] text-[#71717a]">/{formatDuration(totalDuration)}</span>
            </div>
            <div className="hidden items-center gap-3 text-[11px] tabular-nums sm:flex">
              <span className="flex flex-col leading-tight">
                <i className="not-italic text-[9px] font-semibold tracking-[0.06em] text-[#71717a]">LUFS</i>
                <b className="font-mono text-[11.5px] text-white">{liveMetrics.lufs.toFixed(1)}</b>
              </span>
              <span className="flex flex-col leading-tight">
                <i className="not-italic text-[9px] font-semibold tracking-[0.06em] text-[#71717a]">TP</i>
                <b className={`font-mono text-[11.5px] ${liveMetrics.truePeakDb >= -1 ? "text-[#ff4d63]" : "text-white"}`}>{liveMetrics.truePeakDb.toFixed(1)}</b>
              </span>
              <span className="flex flex-col leading-tight">
                <i className="not-italic text-[9px] font-semibold tracking-[0.06em] text-[#71717a]">GR</i>
                <b className="font-mono text-[11.5px] text-white">-{liveMetrics.grDb.toFixed(1)}</b>
              </span>
              <span className="flex flex-col leading-tight">
                <i className="not-italic text-[9px] font-semibold tracking-[0.06em] text-[#71717a]">CORR</i>
                <b className={`font-mono text-[11.5px] ${liveMetrics.phase < 0 ? "text-[#ff4d63]" : "text-[#6ee7a0]"}`}>{playing ? liveMetrics.phase.toFixed(2) : "—"}</b>
              </span>
              <span className="hidden flex-col leading-tight 2xl:flex">
                <i className="not-italic text-[9px] font-semibold tracking-[0.06em] text-[#71717a]">PITCH</i>
                <b className="font-mono text-[11.5px] text-white">{liveMetrics.note}</b>
              </span>
            </div>
          </div>

          {/* Right Import / Export / FX Capsule */}
          <div className="inline-flex flex-wrap items-center gap-[2px] rounded-[11px] border border-white/[0.10] bg-[rgba(255,255,255,0.04)] p-[3px]">
            <select
              aria-label="Project media"
              value={selectedAssetId}
              onChange={e => setSelectedAssetId(e.target.value)}
              className="h-[30px] max-w-[140px] rounded-[8px] border-0 bg-transparent px-2 text-[11px] text-[#f5f5f7] outline-none"
            >
              {assets.length === 0 && <option value="">Project media</option>}
              {assets.map(a => (
                <option key={a.id} value={a.id}>
                  {a.projectName} · {a.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleLoadProjectAsset()}
              disabled={loadingAsset || !selectedAssetId}
              title={!selectedAssetId ? "Choose project media first" : "Add selected project media as track"}
              className="inline-flex h-[30px] items-center gap-1 rounded-[8px] px-2 text-[11.5px] font-medium text-white hover:bg-white/[0.10] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) void handleImportLocalFile(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-[30px] items-center gap-1 rounded-[8px] px-2.5 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.10] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" /> Import
            </button>
            <button
              type="button"
              onClick={() => void handleExportWav()}
              disabled={tracks.length === 0 || exporting}
              className="inline-flex h-[30px] items-center gap-1 rounded-[8px] px-2.5 text-[11.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.10] disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button
              type="button"
              onClick={handleResetAllEffects}
              className="inline-flex h-[30px] items-center gap-1 rounded-[8px] px-2 text-[11.5px] text-[#a1a1aa] hover:bg-white/[0.10] hover:text-white cursor-pointer"
              title="Reset all EQ, Dynamics, FX & Master to pure dry"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
            <button
              type="button"
              onClick={() => setBypassAll(b => !b)}
              className={`inline-flex h-[30px] items-center gap-1 rounded-[8px] px-2.5 text-[11.5px] font-semibold cursor-pointer ${
                bypassAll
                  ? "bg-[#d11a2a]/20 text-[#ff4d63]"
                  : "text-[#7ee2a8] hover:bg-white/[0.08]"
              }`}
            >
              <Power className="h-3 w-3" />
              {bypassAll ? "Bypass" : "FX On"}
            </button>
          </div>
        </div>

        {/* Row B: Edit Tools Capsule | Status | Output Device | Zoom | Inspector Toggle */}
        <div className="flex min-h-[40px] flex-wrap items-center gap-2 bg-[rgba(10,10,14,0.38)] px-2.5 py-1">
          <div className="inline-flex items-center gap-[2px] rounded-[9px] border border-white/[0.09] bg-[rgba(255,255,255,0.035)] p-[2px]">
            <button
              type="button"
              onClick={handleSplitActiveTrack}
              disabled={!activeTrack}
              className="inline-flex h-[26px] items-center gap-1 rounded-[6px] px-2 text-[11px] font-medium text-[#f5f5f7] hover:bg-white/[0.10] disabled:opacity-40 cursor-pointer"
            >
              <Scissors className="h-3 w-3" /> Split
            </button>
            <button
              type="button"
              onClick={() => openTool("processing", "pitch")}
              className={`inline-flex h-[26px] items-center gap-1 rounded-[6px] px-2 text-[11px] font-medium cursor-pointer ${
                rackTab === "pitch" && activeWorkspace === "processing"
                  ? "bg-[#d11a2a] text-white"
                  : "text-[#f5f5f7] hover:bg-white/[0.10]"
              }`}
            >
              <AudioLines className="h-3 w-3" /> Auto-Tune
            </button>
            <button
              type="button"
              disabled={!activeTrack}
              onClick={() => activeTrack && handleDuplicateTrack(activeTrack)}
              className="inline-flex h-[26px] items-center gap-1 rounded-[6px] px-2 text-[11px] text-[#f5f5f7] hover:bg-white/[0.10] disabled:opacity-40 cursor-pointer"
              title="Duplicate selected track"
            >
              <Copy className="h-3 w-3" /> Dup
            </button>
            <button
              type="button"
              disabled={!activeTrack}
              onClick={() => activeTrack && void handleFreezeTrack(activeTrack)}
              className="inline-flex h-[26px] items-center gap-1 rounded-[6px] px-2 text-[11px] text-[#f5f5f7] hover:bg-white/[0.10] disabled:opacity-40 cursor-pointer"
              title="Freeze / Render DSP onto selected track"
            >
              <Snowflake className="h-3 w-3" /> Freeze
            </button>
            <button
              type="button"
              disabled={!activeTrack}
              onClick={() => activeTrack && setTracks(prev => prev.filter(t => t.id !== activeTrack.id))}
              className="inline-flex h-[26px] items-center gap-1 rounded-[6px] px-2 text-[11px] text-[#a1a1aa] hover:bg-white/[0.10] hover:text-[#ff4d63] disabled:opacity-40 cursor-pointer"
              title="Delete selected track"
            >
              <Trash2 className="h-3 w-3" /> Del
            </button>
          </div>

          <span className="min-w-0 flex-1 truncate text-[11px] text-[#a1a1aa]" aria-live="polite">
            {status}
          </span>

          <div className="flex shrink-0 items-center gap-2">
            <select
              aria-label="Audio Studio output device"
              value={selectedAudioOutputId}
              onChange={event => void handleAudioOutputChange(event.target.value)}
              disabled={!supportsAudioOutputSelection}
              className="hidden h-[26px] max-w-[140px] rounded-[7px] border border-white/[0.10] bg-[rgba(12,12,16,0.62)] px-2 text-[10.5px] text-[#f5f5f7] md:block disabled:opacity-55"
            >
              <option value="default">Out: Default</option>
              {audioOutputDevices.map((device, index) => (
                <option key={device.deviceId || index} value={device.deviceId}>{device.label || `Audio Output ${index + 1}`}</option>
              ))}
            </select>
            <label className="hidden items-center gap-1.5 text-[10.5px] text-[#a1a1aa] sm:flex">
              <span>Zoom</span>
              <input
                type="range"
                aria-label="Timeline zoom"
                min={100}
                max={260}
                step={10}
                value={timelineZoom}
                onChange={e => setTimelineZoom(Number(e.target.value))}
                className="studio-slider w-20"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowBrowser(v => !v)}
              className="studio-keycap inline-flex h-[26px] items-center gap-1 rounded-[7px] px-2 text-[10.5px] text-[#f5f5f7] cursor-pointer"
              title={showBrowser ? "Hide left browser" : "Show left browser"}
            >
              {showBrowser ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">Browser</span>
            </button>
            <button
              type="button"
              onClick={() => setShowInspector(v => !v)}
              className="studio-keycap inline-flex h-[26px] items-center gap-1 rounded-[7px] px-2 text-[10.5px] text-[#f5f5f7] cursor-pointer"
              title={showInspector ? "Hide right inspector" : "Show right inspector"}
            >
              {showInspector ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">Inspector</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. FL STUDIO / REAPER MAIN SPLIT: LEFT BROWSER | PLAYLIST + (CHANNEL RACK | MIXER) | FX SLOT RACK */}
      <div className={`min-h-0 flex-1 grid grid-cols-1 gap-1.5 ${
        showBrowser && showInspector
          ? "lg:grid-cols-[204px_minmax(0,1fr)] xl:grid-cols-[204px_minmax(0,1fr)_236px]"
          : showBrowser
            ? "lg:grid-cols-[204px_minmax(0,1fr)]"
            : showInspector
              ? "xl:grid-cols-[minmax(0,1fr)_236px]"
              : ""
      }`}>
        {/* Left FL Studio-style Browser Panel (Media | Tools | Presets) */}
        {showBrowser && (
          <aside className="studio-panel hidden min-h-0 flex-col overflow-hidden rounded-[12px] border border-white/[0.11] lg:flex" aria-label="DAW Browser">
            <div className="grid grid-cols-3 border-b border-white/[0.08] bg-[rgba(10,10,14,0.58)] p-1 text-[10.5px]">
              {([["media", "Media"], ["tools", "FX/Tools"], ["presets", "Presets"]] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBrowserTab(id)}
                  className={`h-[24px] rounded-[6px] font-medium cursor-pointer ${
                    browserTab === id ? "bg-white/[0.12] text-white" : "text-[#a1a1aa] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2 text-[11px]">
              {browserTab === "media" && (
                <div className="space-y-1.5">
                  <div className="px-1 text-[9.5px] font-semibold uppercase tracking-[0.10em] text-[#71717a]">
                    Project Audio ({assets.length})
                  </div>
                  {assets.length === 0 ? (
                    <p className="px-1 text-[10.5px] leading-relaxed text-[#71717a]">No project stems yet. Import a local WAV, MP3 or FLAC below.</p>
                  ) : (
                    <div className="space-y-1">
                      {assets.map(asset => (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => setSelectedAssetId(asset.id)}
                          className={`flex w-full items-center gap-1.5 rounded-[7px] px-2 py-1.5 text-left transition cursor-pointer ${
                            selectedAssetId === asset.id
                              ? "bg-[#d11a2a]/20 text-white ring-1 ring-[#ff4d63]/40"
                              : "text-[#f5f5f7] hover:bg-white/[0.07]"
                          }`}
                        >
                          <AudioLines className="h-3 w-3 shrink-0 text-[#ff4d63]" />
                          <span className="truncate">{asset.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-col gap-1 border-t border-white/[0.08] pt-2">
                    <button
                      type="button"
                      disabled={loadingAsset || !selectedAssetId}
                      onClick={() => void handleLoadProjectAsset()}
                      className="studio-keycap inline-flex h-[28px] w-full items-center justify-center gap-1 rounded-[7px] text-[10.5px] font-medium text-white disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> Add Selected
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-[28px] w-full items-center justify-center gap-1 rounded-[7px] bg-[#d11a2a] text-[10.5px] font-semibold text-white hover:bg-[#e02435] cursor-pointer"
                    >
                      <Upload className="h-3 w-3" /> Import Audio
                    </button>
                  </div>
                </div>
              )}

              {browserTab === "tools" && (
                <div className="space-y-1">
                  <div className="px-1 pb-1 text-[9.5px] font-semibold uppercase tracking-[0.10em] text-[#71717a]">
                    Dock Modules
                  </div>
                  {([
                    ["Mixer (Full / DJ)", () => openTool("mixing")],
                    ["Parametric EQ & RTA", () => openTool("processing", "eq")],
                    ["Dynamics / Comp", () => openTool("processing", "dynamics")],
                    ["Vocal Auto-Tune", () => openTool("processing", "pitch")],
                    ["FX Rack & 3D", () => openTool("processing", "fx")],
                    ["50-Plugin Chain", () => openTool("plugins")],
                    ["Master Bus & WAV", () => openTool("mastering", "master")],
                    ["Comp & Stem Edit", () => openTool("editing")],
                    ["24-bit Capture", () => openTool("recording")],
                    ["Mix Analysis", () => openTool("analysis")]
                  ] as const).map(([label, action]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={action}
                      className="flex w-full items-center gap-1.5 rounded-[7px] px-2 py-1.5 text-left text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                    >
                      <Sliders className="h-3 w-3 shrink-0 text-[#a1a1aa]" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              )}

              {browserTab === "presets" && (
                <div className="space-y-1">
                  <div className="px-1 pb-1 text-[9.5px] font-semibold uppercase tracking-[0.10em] text-[#71717a]">
                    EQ Presets
                  </div>
                  {Object.entries(EQ_PRESETS).map(([key, preset]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setActiveEqPreset(key);
                        setEqBands(preset.bands.map(b => ({ ...b })));
                        openTool("processing", "eq");
                        setStatus(`Loaded EQ preset "${preset.label}"`);
                      }}
                      className={`flex w-full items-center justify-between rounded-[7px] px-2 py-1.5 text-left cursor-pointer ${
                        activeEqPreset === key ? "bg-[#d11a2a]/20 text-white" : "text-[#f5f5f7] hover:bg-white/[0.08]"
                      }`}
                    >
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                  {customPresets.length > 0 && (
                    <>
                      <div className="px-1 pt-2 pb-1 text-[9.5px] font-semibold uppercase tracking-[0.10em] text-[#71717a]">
                        Saved Presets
                      </div>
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
                          className="flex w-full rounded-[7px] px-2 py-1.5 text-left text-[#f5f5f7] hover:bg-white/[0.08] cursor-pointer"
                        >
                          <span className="truncate">{cp.name}</span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Center Column: Top Playlist Timeline + Bottom Side-by-Side Channel Rack & Mixer Inserts */}
        <div className="flex min-h-0 min-w-0 flex-col gap-1.5">
        <div className="studio-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-white/[0.11] p-1.5">
          {tracks.length === 0 ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[8px] border border-white/[0.08] bg-[rgba(6,6,10,0.68)]">
              {/* Time Ruler */}
              <div className="grid shrink-0 grid-cols-[190px_1fr] border-b border-white/[0.09] bg-[rgba(14,14,18,0.85)]">
                <div className="flex items-center justify-between border-r border-white/[0.08] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.10em] text-[#a1a1aa]">
                  <span>Tracks</span>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[#ff6b7d] hover:text-white cursor-pointer">+ Add</button>
                </div>
                <div className="flex items-center justify-between px-3 py-1 font-mono text-[9.5px] text-[#71717a] tabular-nums">
                  {["0:00", "0:30", "1:00", "1:30", "2:00", "2:30", "3:00", "3:30", "4:00"].map(tick => (
                    <span key={tick}>{tick}</span>
                  ))}
                </div>
              </div>
              {/* Ghost DAW Track Lanes (immediately reads as FL Studio / REAPER on frame 1) */}
              <div className="relative min-h-0 flex-1 overflow-y-auto divide-y divide-white/[0.06]">
                {TRACK_ACCENT_COLORS.map((accent, idx) => (
                  <div
                    key={accent}
                    onClick={() => fileInputRef.current?.click()}
                    className="grid h-[54px] cursor-pointer grid-cols-[190px_1fr] transition hover:bg-white/[0.025]"
                  >
                    <div
                      style={{ borderLeftColor: accent }}
                      className="flex items-center justify-between border-r border-l-[3px] border-white/[0.07] bg-[rgba(16,16,22,0.72)] px-2.5"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[10.5px] font-semibold text-[#a1a1aa]">
                          Track {idx + 1}
                        </div>
                        <div className="text-[9.5px] text-[#71717a]">Click to import</div>
                      </div>
                      <div className="flex items-center gap-1 font-mono text-[9px] text-[#71717a]">
                        <span className="rounded border border-white/[0.09] px-1">M</span>
                        <span className="rounded border border-white/[0.09] px-1">S</span>
                        <span className="rounded border border-[#ff4d63]/35 px-1 text-[#ff6b7d]">R</span>
                      </div>
                    </div>
                    <div
                      className="relative"
                      style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 12.5%)" }}
                    />
                  </div>
                ))}
                {/* Playhead line at 0:00 */}
                <span className="pointer-events-none absolute bottom-0 left-[190px] top-0 w-[2px] bg-[#ff4d63]/80 shadow-[0_0_8px_rgba(255,77,99,0.65)]" />
              </div>
              <div className="flex shrink-0 items-center justify-between border-t border-white/[0.08] bg-[rgba(12,12,16,0.78)] px-3 py-1 text-[10.5px] text-[#a1a1aa]">
                <span>Empty session · click any track lane to import WAV/MP3/FLAC, or press <strong className="text-white">Record</strong></span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => openTool("recording")} className="text-[#ff6b7d] hover:text-white cursor-pointer">Open Capture</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Overview Waveform Strip */}
              <div
                role="slider"
                tabIndex={totalDuration > 0 ? 0 : -1}
                aria-label="Seek session overview timeline"
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={Math.max(0, Math.round(totalDuration))}
                aria-valuenow={Math.round(playhead)}
                aria-valuetext={formatTimeTenths(playhead)}
                onPointerDown={e => {
                  if (!totalDuration) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  pendingSeekTimeRef.current = frac * totalDuration;
                  setPlayhead(frac * totalDuration);
                }}
                onPointerMove={e => {
                  if (!totalDuration || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  pendingSeekTimeRef.current = frac * totalDuration;
                  setPlayhead(frac * totalDuration);
                }}
                onPointerUp={e => {
                  if (pendingSeekTimeRef.current !== null) seekToPlayhead(pendingSeekTimeRef.current);
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                }}
                onPointerCancel={e => {
                  pendingSeekTimeRef.current = null;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                }}
                className="studio-well relative h-[34px] w-full touch-none cursor-ew-resize overflow-hidden rounded-[6px] border border-white/[0.08]"
              >
                <svg viewBox="0 0 900 34" preserveAspectRatio="none" aria-hidden="true" className="block h-full w-full">
                  <line x1="0" y1="17" x2="900" y2="17" stroke="#8c6a72" strokeOpacity="0.4" strokeWidth="1" />
                  <path d={buildMirroredWaveformPath(overviewPeaks, 900, 34)} fill="#8c6a72" fillOpacity="0.32" stroke="#b898a0" strokeWidth="0.8" strokeOpacity="0.85" />
                </svg>
                {totalDuration > 0 && (
                  <span
                    className="pointer-events-none absolute inset-y-0 w-[2px] bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]"
                    style={{ left: `${playheadPct}%` }}
                  />
                )}
              </div>

              {/* Scrollable Track Lanes Stage (zoomable horizontally, sticky 250px headers) */}
              <div className="max-h-[420px] overflow-auto rounded-[8px]">
                <div style={{ minWidth: timelineZoom > 100 ? `${250 + Math.round((timelineZoom / 100) * 900)}px` : undefined }}>
                  <div className="grid grid-cols-1 gap-y-1.5 lg:grid-cols-[250px_1fr] lg:gap-x-2">
                    <div className="sticky left-0 z-10 flex items-center bg-[rgba(14,14,18,0.88)] px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a1a1aa]">
                      Tracks ({tracks.length})
                    </div>
                    <div className="hidden items-center justify-between font-mono text-[10px] text-[#a1a1aa] tabular-nums lg:flex">
                      {rulerTicks.map((tick, ti) => (
                        <span key={`${tick}-${ti}`}>{tick}</span>
                      ))}
                    </div>

                    {tracks.map((track, idx) => {
                      const isSelected = track.id === activeTrack?.id;
                      const accent = TRACK_ACCENT_COLORS[idx % TRACK_ACCENT_COLORS.length];
                      const levels = trackLevels[track.id] ?? { left: 0, right: 0, leftRms: 0, rightRms: 0, leftHold: 0, rightHold: 0 };
                      const peak = Math.max(levels.left, levels.right);
                      const peakDb = peak > 0 ? (20 * Math.log10(peak)).toFixed(1) : "-∞";
                      const clipLen = Math.max(0.1, track.trimEnd - track.trimStart);
                      const startPct = totalDuration > 0 ? Math.max(0, Math.min(100, (track.offset / totalDuration) * 100)) : 0;
                      const widthPct = totalDuration > 0 ? Math.max(1, Math.min(100 - startPct, (clipLen / totalDuration) * 100)) : 100;
                      const gainDbLabel = track.volume > 0 ? `${(20 * Math.log10(track.volume)).toFixed(1)} dB` : "-∞ dB";
                      const panLabel = track.pan === 0 ? "C" : track.pan < 0 ? `L${Math.round(Math.abs(track.pan) * 100)}` : `R${Math.round(track.pan * 100)}`;

                      return (
                        <div key={track.id} className="contents">
                          <div
                            onClick={() => setActiveTrackId(track.id)}
                            style={{ borderLeftColor: accent }}
                            className={`sticky left-0 z-10 flex h-[124px] cursor-pointer flex-col justify-between overflow-hidden rounded-r-[8px] border border-l-[4px] px-2.5 py-2 transition-colors ${
                              isSelected
                                ? "border-white/[0.18] bg-[rgba(34,26,30,0.92)]"
                                : "border-white/[0.08] bg-[rgba(18,18,24,0.90)] hover:bg-[rgba(28,28,34,0.92)]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center justify-between gap-1.5">
                              <span className="truncate text-[12px] font-semibold text-white" title={track.name}>
                                T{String(idx + 1).padStart(2, "0")} · {track.name}
                              </span>
                              {track.frozen && (
                                <span className="shrink-0 rounded border border-white/[0.12] bg-[rgba(255,255,255,0.06)] px-1 text-[8.5px] font-semibold text-[#a1a1aa]">
                                  FRZ
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`Mute ${track.name}`}
                                aria-pressed={track.muted}
                                onClick={e => {
                                  e.stopPropagation();
                                  updateTrack(track.id, { muted: !track.muted });
                                }}
                                className={`h-[24px] w-[26px] shrink-0 rounded-[6px] text-[10.5px] font-bold cursor-pointer ${
                                  track.muted
                                    ? "bg-[#d11a2a] text-white"
                                    : "border border-white/[0.12] bg-[rgba(255,255,255,0.06)] text-[#f5f5f7] hover:bg-[rgba(255,255,255,0.12)]"
                                }`}
                              >
                                M
                              </button>
                              <button
                                type="button"
                                aria-label={`Solo ${track.name}`}
                                aria-pressed={track.solo}
                                onClick={e => {
                                  e.stopPropagation();
                                  updateTrack(track.id, { solo: !track.solo });
                                }}
                                className={`h-[24px] w-[26px] shrink-0 rounded-[6px] text-[10.5px] font-bold cursor-pointer ${
                                  track.solo
                                    ? "bg-[#e9a21b] text-[#09090b]"
                                    : "border border-white/[0.12] bg-[rgba(255,255,255,0.06)] text-[#f5f5f7] hover:bg-[rgba(255,255,255,0.12)]"
                                }`}
                              >
                                S
                              </button>
                              <select
                                aria-label={`Role for ${track.name}`}
                                value={track.group}
                                onClick={e => e.stopPropagation()}
                                onChange={e => updateTrack(track.id, { group: e.target.value as TrackGroup })}
                                className="h-[24px] min-w-0 flex-1 rounded-[6px] border border-white/[0.12] bg-[rgba(12,12,16,0.72)] px-1.5 text-[10.5px] text-[#f5f5f7]"
                              >
                                {(["Vocals", "Dialogue", "Music", "SFX", "Master"] as TrackGroup[]).map(g => (
                                  <option key={g} value={g}>{g}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  updateTrack(track.id, { mono: !track.mono });
                                }}
                                className="shrink-0 text-[10px] font-medium text-[#a1a1aa] hover:text-white cursor-pointer"
                                title="Toggle Stereo / Mono"
                              >
                                {track.mono ? "Mono" : "Stereo"}
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <label className="space-y-0.5 text-[10px] text-[#a1a1aa]" onClick={e => e.stopPropagation()}>
                                <div className="flex justify-between tabular-nums">
                                  <span>Gain</span>
                                  <span className="font-mono text-[#f5f5f7]">{gainDbLabel}</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={200}
                                  value={Math.round(track.volume * 100)}
                                  onChange={e => updateTrack(track.id, { volume: Number(e.target.value) / 100 })}
                                  className="studio-slider w-full"
                                />
                              </label>
                              <label className="space-y-0.5 text-[10px] text-[#a1a1aa]" onClick={e => e.stopPropagation()}>
                                <div className="flex justify-between tabular-nums">
                                  <span>Pan</span>
                                  <span className="font-mono text-[#f5f5f7]">{panLabel}</span>
                                </div>
                                <input
                                  type="range"
                                  min={-100}
                                  max={100}
                                  value={Math.round(track.pan * 100)}
                                  onChange={e => updateTrack(track.id, { pan: Number(e.target.value) / 100 })}
                                  className="studio-slider w-full"
                                />
                              </label>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <div className="flex flex-1 flex-col gap-[2px]">
                                {(["left", "right"] as const).map(side => {
                                  const value = side === "left" ? levels.left : levels.right;
                                  const hold = side === "left" ? levels.leftHold : levels.rightHold;
                                  return (
                                    <div key={side} className="relative h-[3px] w-full overflow-hidden rounded-full bg-[rgba(8,8,12,0.72)]">
                                      <div
                                        className="absolute inset-y-0 left-0 rounded-full"
                                        style={{
                                          width: `${Math.min(100, value * 100)}%`,
                                          backgroundColor: value >= 0.98 ? "#ff453a" : value >= 0.72 ? "#e9a21b" : accent
                                        }}
                                      />
                                      <div
                                        className="absolute inset-y-0 w-px bg-white/75"
                                        style={{ left: `${Math.min(100, hold * 100)}%` }}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                              <span className={`w-12 text-right font-mono text-[9px] tabular-nums ${peak >= 0.98 ? "text-[#ff453a]" : "text-[#a1a1aa]"}`}>
                                {peakDb} dB
                              </span>
                            </div>
                          </div>

                          <div
                            role="slider"
                            tabIndex={totalDuration > 0 ? 0 : -1}
                            aria-label={`Seek timeline for ${track.name}`}
                            aria-orientation="horizontal"
                            aria-valuemin={0}
                            aria-valuemax={Math.max(0, Math.round(totalDuration))}
                            aria-valuenow={Math.round(playhead)}
                            aria-valuetext={formatTimeTenths(playhead)}
                            aria-disabled={totalDuration <= 0}
                            onClick={() => setActiveTrackId(track.id)}
                            onPointerDown={e => {
                              setActiveTrackId(track.id);
                              if (!totalDuration) return;
                              e.currentTarget.setPointerCapture(e.pointerId);
                              const rect = e.currentTarget.getBoundingClientRect();
                              const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                              pendingSeekTimeRef.current = frac * totalDuration;
                              setPlayhead(frac * totalDuration);
                            }}
                            onPointerMove={e => {
                              if (!totalDuration || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                              const rect = e.currentTarget.getBoundingClientRect();
                              const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                              pendingSeekTimeRef.current = frac * totalDuration;
                              setPlayhead(frac * totalDuration);
                            }}
                            onPointerUp={e => {
                              if (pendingSeekTimeRef.current !== null) seekToPlayhead(pendingSeekTimeRef.current);
                              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                            }}
                            onPointerCancel={e => {
                              pendingSeekTimeRef.current = null;
                              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                            }}
                            onKeyDown={e => {
                              if (!totalDuration) return;
                              const step = e.shiftKey ? 5 : 1;
                              if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                                e.preventDefault();
                                seekToPlayhead(Math.max(0, playhead - step));
                              } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                                e.preventDefault();
                                seekToPlayhead(Math.min(totalDuration, playhead + step));
                              } else if (e.key === "Home") {
                                e.preventDefault();
                                seekToPlayhead(0);
                              } else if (e.key === "End") {
                                e.preventDefault();
                                seekToPlayhead(totalDuration);
                              }
                            }}
                            className={`studio-well relative h-[124px] w-full touch-none cursor-ew-resize overflow-hidden rounded-[8px] border focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff3746]/45 focus-visible:outline-offset-2 ${
                              isSelected ? "border-white/[0.16]" : "border-white/[0.08]"
                            }`}
                          >
                            <div
                              className="absolute inset-y-0"
                              style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                            >
                              <svg viewBox="0 0 900 124" preserveAspectRatio="none" aria-hidden="true" className="block h-full w-full">
                                <line x1="0" y1="62" x2="900" y2="62" stroke={track.muted ? "#52525b" : accent} strokeOpacity="0.45" strokeWidth="1" />
                                <path
                                  d={buildMirroredWaveformPath(track.peaks, 900, 124)}
                                  fill={track.muted ? "#52525b" : accent}
                                  fillOpacity={track.muted ? 0.2 : 0.34}
                                  stroke={track.muted ? "#71717a" : accent}
                                  strokeWidth="1"
                                  strokeOpacity={track.muted ? 0.45 : 0.92}
                                />
                              </svg>
                            </div>
                            {totalDuration > 0 && (
                              <span
                                className="pointer-events-none absolute inset-y-0 w-[2px] bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]"
                                style={{ left: `${playheadPct}%` }}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Center Split: FL Studio Channel Rack (16-step sequencer) + Vertical Mixer Inserts */}
        <div className="grid h-[238px] shrink-0 grid-cols-1 gap-1.5 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
          <FlChannelRack
            bpm={bpm}
            playing={playing}
            onEnsureContext={getAudioContext}
            trackNames={tracks.map(t => t.name)}
          />

          {/* Compact FL Studio Vertical Mixer Console Inserts (Master + Inserts 1–8) */}
          <section
            className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[10px] border border-white/[0.11] bg-[rgba(12,12,16,0.72)]"
            aria-label="Channel Mixer Inserts"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(18,18,24,0.85)] px-2.5 py-1">
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white">Mixer</span>
                <span className="font-mono text-[9.5px] text-[#a1a1aa]">
                  {tracks.length} routed · Main 1/2
                </span>
              </div>
              <button
                type="button"
                onClick={() => openTool("mixing")}
                className="h-[20px] rounded-[5px] border border-white/[0.12] bg-white/[0.06] px-2 text-[9.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
              >
                Full / DJ Decks
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-x-auto p-1.5">
              <div className="flex h-full min-w-max items-stretch gap-1">
                {/* Pinned Master Insert Strip */}
                <div className="flex w-[64px] shrink-0 flex-col items-center gap-1 rounded-[7px] border border-[#ff4d63]/35 bg-[rgba(28,18,22,0.85)] px-1 py-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#ff6b7d]">Master</span>
                  <div className="flex min-h-0 flex-1 items-center justify-center gap-1.5">
                    <input
                      type="range"
                      aria-label="Master mixer fader"
                      min={-12}
                      max={12}
                      step={0.1}
                      value={mastering.masterGainDb}
                      onChange={e => setMastering(m => ({ ...m, masterGainDb: Number(e.target.value) }))}
                      className="studio-slider h-full w-3.5 cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
                    />
                    <div className="relative h-full w-[7px] overflow-hidden rounded-[2px] bg-black/80">
                      <div
                        className={`absolute bottom-0 left-0 right-0 transition-all duration-75 ${
                          liveMetrics.clipping ? "bg-[#ff3b50]" : "bg-gradient-to-t from-[#3fbf74] via-[#ffd84d] to-[#ff3b50]"
                        }`}
                        style={{ height: `${playing ? Math.max(4, Math.min(100, ((liveMetrics.peakDb + 60) / 60) * 100)) : 0}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-mono text-[8.5px] font-semibold text-white tabular-nums">
                    {mastering.masterGainDb > 0 ? `+${mastering.masterGainDb.toFixed(1)}` : mastering.masterGainDb.toFixed(1)}
                  </span>
                </div>

                {/* Inserts 1–8 mapped to real loaded tracks (empty assignable slots when fewer tracks) */}
                {Array.from({ length: Math.max(8, tracks.length) }, (_, idx) => {
                  const track = tracks[idx];
                  const accent = TRACK_ACCENT_COLORS[idx % TRACK_ACCENT_COLORS.length];
                  const isSel = Boolean(track && track.id === activeTrack?.id);
                  const levels = track ? (trackLevels[track.id] ?? { left: 0, right: 0 }) : { left: 0, right: 0 };
                  const peak = Math.max(levels.left, levels.right);
                  return (
                    <div
                      key={track ? track.id : `slot-${idx}`}
                      onClick={() => track && setActiveTrackId(track.id)}
                      style={{ borderTopColor: track ? accent : "rgba(255,255,255,0.08)" }}
                      className={`flex w-[56px] shrink-0 flex-col items-center gap-1 rounded-[7px] border border-t-[3px] px-1 py-1.5 transition ${
                        track ? "cursor-pointer" : "opacity-60"
                      } ${
                        isSel
                          ? "border-white/[0.25] bg-[rgba(38,30,36,0.9)]"
                          : "border-white/[0.08] bg-[rgba(20,20,26,0.8)] hover:bg-[rgba(28,28,36,0.85)]"
                      }`}
                    >
                      <span className="w-full truncate text-center font-mono text-[8.5px] font-semibold text-[#e4e4e7]" title={track?.name ?? `Insert ${idx + 1}`}>
                        {track ? track.name : `Ins ${idx + 1}`}
                      </span>
                      <div className="flex min-h-0 flex-1 items-center justify-center gap-1">
                        <input
                          type="range"
                          aria-label={track ? `${track.name} mixer fader` : `Insert ${idx + 1} fader`}
                          min={0}
                          max={200}
                          value={track ? Math.round(track.volume * 100) : 100}
                          disabled={!track}
                          onClick={e => e.stopPropagation()}
                          onChange={e => track && updateTrack(track.id, { volume: Number(e.target.value) / 100 })}
                          className="studio-slider h-full w-3 cursor-pointer [writing-mode:vertical-lr] [direction:rtl] disabled:opacity-40"
                        />
                        <div className="relative h-full w-[5px] overflow-hidden rounded-[2px] bg-black/80">
                          <div
                            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#3fbf74] via-[#ffd84d] to-[#ff3b50]"
                            style={{ height: `${track && !track.muted ? Math.min(100, peak * 100) : 0}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex w-full justify-center gap-1" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={!track}
                          onClick={() => track && updateTrack(track.id, { muted: !track.muted })}
                          aria-label={track ? `Mute ${track.name}` : `Mute Insert ${idx + 1}`}
                          className={`h-[16px] w-[18px] rounded-[4px] font-mono text-[8px] font-bold cursor-pointer disabled:opacity-30 ${
                            track?.muted ? "bg-[#d11a2a] text-white" : "bg-white/[0.08] text-[#a1a1aa]"
                          }`}
                        >
                          M
                        </button>
                        <button
                          type="button"
                          disabled={!track}
                          onClick={() => track && updateTrack(track.id, { solo: !track.solo })}
                          aria-label={track ? `Solo ${track.name}` : `Solo Insert ${idx + 1}`}
                          className={`h-[16px] w-[18px] rounded-[4px] font-mono text-[8px] font-bold cursor-pointer disabled:opacity-30 ${
                            track?.solo ? "bg-[#e9a21b] text-[#09090b]" : "bg-white/[0.08] text-[#a1a1aa]"
                          }`}
                        >
                          S
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
        </div>

        {/* Right FL Studio Plugin / FX Slot Rack + Live Spectrum & Correlation */}
        {showInspector && (
          <aside className="studio-panel hidden min-h-0 flex-col gap-2 overflow-y-auto rounded-[12px] border border-white/[0.11] p-2.5 xl:flex" aria-label="FX Slot Rack and Master meters">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
              <div className="min-w-0">
                <h4 className="truncate text-[10px] font-semibold uppercase tracking-[0.10em] text-white">
                  {activeTrack ? `FX · ${activeTrack.name}` : "FX · Master"}
                </h4>
                <span className="font-mono text-[9px] text-[#71717a]">Click a slot to edit</span>
              </div>
              <span className={`font-mono text-[9px] font-semibold ${bypassAll ? "text-[#ff4d63]" : "text-[#6ee7a0]"}`}>
                {bypassAll ? "DRY" : "ON"}
              </span>
            </div>

            {/* FL Studio 10-Slot FX Stack */}
            <div className="space-y-1">
              {([
                ["Slot 1", "Parametric EQ", !eqBypass && !bypassAll, () => setEqBypass(v => !v), () => openTool("processing", "eq")],
                ["Slot 2", "Dynamics / Comp", (dynamics.compEnabled || dynamics.gateEnabled || dynamics.deEsserEnabled) && !bypassAll, () => setDynamics(d => ({ ...d, compEnabled: !d.compEnabled })), () => openTool("processing", "dynamics")],
                ["Slot 3", "Vocal Auto-Tune", !bypassAll, null, () => openTool("processing", "pitch")],
                ["Slot 4", "FX & 3D Spatial", fxRack.some(s => s.enabled) && !bypassAll, null, () => openTool("processing", "fx")],
                ["Slot 5", "50-Plugin Rack", true, null, () => openTool("plugins")],
                ["Slot 6", "Master Limiter", mastering.masterLimiter && !bypassAll, () => setMastering(m => ({ ...m, masterLimiter: !m.masterLimiter })), () => openTool("mastering", "master")],
                ["Slot 7", "Comp & Stems", true, null, () => openTool("editing")],
                ["Slot 8", "Capture / Mics", true, null, () => openTool("recording")],
                ["Slot 9", "Mix Analysis", true, null, () => openTool("analysis")],
                ["Slot 10", "DJ Dual-Deck", true, null, () => openTool("mixing")]
              ] as const).map(([slot, label, active, onToggle, onOpen]) => (
                <div
                  key={slot}
                  className="flex items-center gap-1.5 rounded-[7px] border border-white/[0.09] bg-[rgba(18,18,24,0.82)] px-2 py-1 hover:border-white/[0.18]"
                >
                  <button
                    type="button"
                    onClick={() => (onToggle ? onToggle() : onOpen())}
                    title={onToggle ? `Toggle ${label}` : `Open ${label}`}
                    className={`h-2.5 w-2.5 shrink-0 rounded-full cursor-pointer ${
                      active ? "bg-[#6ee7a0] shadow-[0_0_6px_rgba(110,231,160,0.6)]" : "bg-[#3f3f46]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={onOpen}
                    className="flex min-w-0 flex-1 items-center justify-between gap-1 text-left cursor-pointer"
                  >
                    <span className="truncate text-[11px] font-medium text-[#f5f5f7]">{label}</span>
                    <span className="shrink-0 font-mono text-[8.5px] text-[#71717a]">{slot}</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Live Spectrum Analyser */}
            <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-semibold uppercase tracking-[0.10em] text-[#a1a1aa]">Spectrum Analyser</h4>
                <span className={`font-mono text-[9px] font-semibold ${playing ? "text-[#6ee7a0]" : "text-[#71717a]"}`}>
                  {playing ? "LIVE" : "IDLE"}
                </span>
              </div>
              <div className="studio-well overflow-hidden rounded-[8px] border border-white/[0.08]">
                <canvas
                  ref={sessionSpectrumCanvasRef}
                  width={320}
                  height={96}
                  aria-label="Live audio spectrum analyser"
                  className="block h-[76px] w-full bg-[#060609]"
                />
              </div>
              <div className="flex justify-between font-mono text-[9px] text-[#71717a]">
                <span>60</span><span>250</span><span>1k</span><span>4k</span><span>16k</span>
              </div>
            </div>

            {/* Stereo Correlation */}
            <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-semibold uppercase tracking-[0.10em] text-[#a1a1aa]">Stereo Correlation</h4>
                <span className="font-mono text-[10px] font-semibold text-white tabular-nums">
                  {playing ? liveMetrics.phase.toFixed(2) : "—"}
                </span>
              </div>
              <div
                className="relative h-[9px] rounded-full"
                style={{ background: "linear-gradient(90deg, #7f1d2d, #241a1d 50%, #1f6b43)" }}
              >
                {playing && (
                  <span
                    className="absolute top-1/2 h-3 w-1.5 -translate-y-1/2 rounded-[2px] bg-white shadow"
                    style={{ left: `calc(${Math.round(((liveMetrics.phase + 1) / 2) * 96 + 2)}% - 3px)` }}
                  />
                )}
              </div>
              <div className="flex justify-between font-mono text-[9px] text-[#71717a]">
                <span>−1</span><span>0</span><span>+1</span>
              </div>
            </div>

            {/* Selected Clip Boundaries */}
            <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
              <h4 className="truncate text-[10px] font-semibold uppercase tracking-[0.10em] text-[#a1a1aa]">
                {activeTrack ? `Clip · T${String(activeTrackIndex + 1).padStart(2, "0")}` : "Selected Clip"}
              </h4>
              {activeTrack ? (
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <label className="rounded-[7px] border border-white/[0.10] bg-[rgba(10,10,14,0.58)] px-2 py-1 text-[#a1a1aa]">
                    <span className="block text-[8.5px]">IN (s)</span>
                    <input
                      type="number"
                      min={0}
                      max={activeTrack.trimEnd}
                      step={0.1}
                      value={Number(activeTrack.trimStart.toFixed(2))}
                      onChange={e => updateTrack(activeTrack.id, { trimStart: Math.max(0, Number(e.target.value)) })}
                      className="w-full border-0 bg-transparent font-mono text-[11px] text-white tabular-nums focus:outline-none"
                    />
                  </label>
                  <label className="rounded-[7px] border border-white/[0.10] bg-[rgba(10,10,14,0.58)] px-2 py-1 text-[#a1a1aa]">
                    <span className="block text-[8.5px]">OUT (s)</span>
                    <input
                      type="number"
                      min={activeTrack.trimStart + 0.1}
                      max={activeTrack.buffer.duration}
                      step={0.1}
                      value={Number(activeTrack.trimEnd.toFixed(2))}
                      onChange={e => updateTrack(activeTrack.id, { trimEnd: Math.min(activeTrack.buffer.duration, Number(e.target.value)) })}
                      className="w-full border-0 bg-transparent font-mono text-[11px] text-white tabular-nums focus:outline-none"
                    />
                  </label>
                  <label className="rounded-[7px] border border-white/[0.10] bg-[rgba(10,10,14,0.58)] px-2 py-1 text-[#a1a1aa]">
                    <span className="block text-[8.5px]">SYNC (s)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.05}
                      value={Number(activeTrack.offset.toFixed(2))}
                      onChange={e => updateTrack(activeTrack.id, { offset: Math.max(0, Number(e.target.value)) })}
                      className="w-full border-0 bg-transparent font-mono text-[11px] text-white tabular-nums focus:outline-none"
                    />
                  </label>
                  <label className="rounded-[7px] border border-white/[0.10] bg-[rgba(10,10,14,0.58)] px-2 py-1 text-[#a1a1aa]">
                    <span className="block text-[8.5px]">XFADE (s)</span>
                    <input
                      type="number"
                      min={0}
                      max={3}
                      step={0.05}
                      value={Number(activeTrack.crossfadeSec.toFixed(2))}
                      onChange={e => updateTrack(activeTrack.id, { crossfadeSec: Math.max(0, Math.min(3, Number(e.target.value))) })}
                      className="w-full border-0 bg-transparent font-mono text-[11px] text-white tabular-nums focus:outline-none"
                    />
                  </label>
                </div>
              ) : (
                <p className="text-[10.5px] text-[#71717a]">Select a track to edit trim, sync &amp; crossfade.</p>
              )}
            </div>

            {/* Session Markers */}
            <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
              <div className="flex items-center justify-between gap-1">
                <h4 className="text-[10px] font-semibold uppercase tracking-[0.10em] text-[#a1a1aa]">Markers</h4>
                <button
                  type="button"
                  onClick={() => setArrangementMarkers(v => [...v, { id: crypto.randomUUID(), name: markerName.trim() || `M${v.length + 1}`, time: playhead }].sort((a, b) => a.time - b.time))}
                  className="text-[10px] font-semibold text-[#ff6b7d] hover:text-white cursor-pointer"
                >
                  + Add
                </button>
              </div>
              {arrangementMarkers.length === 0 ? (
                <p className="text-[10.5px] text-[#71717a]">No markers added.</p>
              ) : (
                <div className="max-h-[96px] space-y-1 overflow-auto">
                  {arrangementMarkers.map(m => (
                    <div key={m.id} className="flex items-center justify-between gap-1 rounded-[6px] bg-white/[0.04] px-2 py-1 text-[10.5px]">
                      <button type="button" onClick={() => seekToPlayhead(m.time)} className="truncate text-left text-[#f5f5f7] hover:text-white cursor-pointer">
                        {m.name}
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="font-mono text-[9.5px] text-[#a1a1aa] tabular-nums">{formatDuration(m.time)}</span>
                        <button type="button" aria-label={`Remove marker ${m.name}`} onClick={() => setArrangementMarkers(v => v.filter(x => x.id !== m.id))} className="text-[#71717a] hover:text-[#ff4d63] cursor-pointer">×</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* 3. FLOATING / DOCKED FL STUDIO TOOL WINDOW (opens on any FX Slot / Browser click) */}
      <section className={drawerOpen
        ? "fixed inset-4 z-50 flex flex-col overflow-hidden rounded-[14px] border border-white/[0.18] bg-[rgba(12,12,16,0.96)] shadow-[0_24px_90px_rgba(0,0,0,0.8)] backdrop-blur-md"
        : "hidden"
      } aria-label="Audio Studio tool window">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.10] bg-[rgba(18,18,24,0.9)] px-3 py-2">
          <div className="inline-flex flex-wrap items-center gap-[2px] rounded-[9px] border border-white/[0.09] bg-[rgba(255,255,255,0.04)] p-[2px]" role="tablist" aria-label="Tool window tab">
            {([
              ["mixer", "Mixer & DJ", AudioLines, activeWorkspace === "mixing", () => setActiveWorkspace("mixing")],
              ["eq", "EQ & RTA", Sliders, activeWorkspace === "processing" && rackTab === "eq", () => { setActiveWorkspace("processing"); setRackTab("eq"); }],
              ["dynamics", "Dynamics", Activity, activeWorkspace === "processing" && rackTab === "dynamics", () => { setActiveWorkspace("processing"); setRackTab("dynamics"); }],
              ["pitch", "Auto-Tune", AudioLines, activeWorkspace === "processing" && rackTab === "pitch", () => { setActiveWorkspace("processing"); setRackTab("pitch"); }],
              ["fx", "FX Rack", Compass, activeWorkspace === "processing" && rackTab === "fx", () => { setActiveWorkspace("processing"); setRackTab("fx"); }],
              ["plugins", "Plugins (50)", Layers, activeWorkspace === "plugins", () => setActiveWorkspace("plugins")],
              ["master", "Master", Disc, activeWorkspace === "mastering" || (activeWorkspace === "processing" && rackTab === "master"), () => { setActiveWorkspace("mastering"); setRackTab("master"); }],
              ["editing", "Comp & Edit", Scissors, activeWorkspace === "editing", () => setActiveWorkspace("editing")],
              ["recording", "Capture", Mic, activeWorkspace === "recording", () => setActiveWorkspace("recording")],
              ["analysis", "Analysis", Activity, activeWorkspace === "analysis", () => setActiveWorkspace("analysis")]
            ] as const).map(([id, label, Icon, isActive, onSelect]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={onSelect}
                className={`inline-flex h-[26px] items-center gap-1 rounded-[6px] px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-b from-[#ff3b5c] to-[#c70f2d] text-white shadow-[0_2px_10px_rgba(209,26,42,0.4)]"
                    : "text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                <Icon className="h-3 w-3" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="studio-keycap inline-flex h-[28px] items-center gap-1 rounded-[7px] px-2.5 text-[11px] font-semibold text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> Close
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
      <div data-audio-workspaces="editing" className={activeWorkspace === "editing" ? "space-y-4" : "hidden"}>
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
            <div className="flex flex-wrap gap-2"><button type="button" disabled={!activeTrack||compOut<=compIn||compOut>(activeTrack?.buffer.duration??0)} onClick={()=>{if(!activeTrack)return;const ctx=getAudioContext();const target=tracks.find(t=>t.id===compTrackId);const duration=Math.max(activeTrack.buffer.duration,target?.buffer.duration??0);const merged=ctx.createBuffer(Math.max(activeTrack.buffer.numberOfChannels,target?.buffer.numberOfChannels??1),Math.ceil(duration*activeTrack.buffer.sampleRate),activeTrack.buffer.sampleRate);for(let ch=0;ch<merged.numberOfChannels;ch++){const out=merged.getChannelData(ch);if(target){const old=target.buffer.getChannelData(Math.min(ch,target.buffer.numberOfChannels-1));out.set(old.subarray(0,Math.min(old.length,out.length)));}const input=activeTrack.buffer.getChannelData(Math.min(ch,activeTrack.buffer.numberOfChannels-1));const from=Math.floor(compIn*activeTrack.buffer.sampleRate);const to=Math.min(input.length,Math.floor(compOut*activeTrack.buffer.sampleRate));out.set(input.subarray(from,to),from);}if(target){updateTrack(target.id,{buffer:merged,originalBuffer:merged,trimStart:0,trimEnd:merged.duration,peaks:computePeaks(merged)});}else{const id=crypto.randomUUID();const comp:DawTrack={...activeTrack,id,name:"Vocal Comp",assetId:undefined,buffer:merged,originalBuffer:merged,group:"Vocals",volume:1,pan:0,mono:merged.numberOfChannels===1,muted:false,solo:false,frozen:false,trimStart:0,trimEnd:merged.duration,offset:activeTrack.offset,crossfadeSec:0,clipGainDb:0,fadeInSec:0,fadeOutSec:0,peaks:computePeaks(merged)};setTracks(v=>[...v,comp]);setCompTrackId(id);setActiveTrackId(id);}setStatus("Captured selected take region into Vocal Comp.");}} className="h-8 rounded bg-[#d11a2a] px-3 text-[11px] text-white disabled:opacity-40">Capture Region to Comp</button><button type="button" disabled={!activeTrack} onClick={()=>{setCompIn(activeTrack?.trimStart??0);setCompOut(activeTrack?.trimEnd??0);}} className="studio-keycap h-8 rounded px-3 text-[11px] text-white">Use Clip Range</button></div><p className="text-[10px] text-[#a1a1aa]">Choose a take and region, then capture. Further captures replace only that time range in the same comp.</p>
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
      <div data-audio-workspaces="processing mastering" className={activeWorkspace === "processing" || activeWorkspace === "mastering" ? "space-y-4" : "hidden"}>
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
                onClick={() => setRackTab(id)}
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
                  const depth = Math.cos(azimuth);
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
                    disabled={tracks.length === 0 || exporting}
                    onClick={() => void handleExportWav()}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded bg-[#d11a2a] text-[12px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {exporting ? "Rendering Master WAV…" : "Export Master WAV"}
                  </button>
                  <button
                    type="button"
                    disabled={tracks.length === 0 || savingToProject}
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
      <div data-audio-workspaces="plugins" className={activeWorkspace === "plugins" ? "space-y-4" : "hidden"}>
        <DrixPluginRack activeBuffer={tracks[0]?.buffer ?? null} />
      </div>
      <div data-audio-workspaces="analysis" className={activeWorkspace === "analysis" ? "space-y-4" : "hidden"}>
      <SonicField3D tracks={tracks} analyser={analyserLRef.current} isPlaying={playing} />
      <AudioIntelligenceStudio tracks={intelligenceTracks} onApplyGain={(trackId, gainDb) => setTracks(current => current.map(track => track.id === trackId ? { ...track, volume: Math.max(0, Math.min(2, track.volume * Math.pow(10, gainDb / 20))) } : track))} />
      <SignalPathAutopilot tracks={signalPathTracks} onApply={(trackId, volume) => setTracks(current => current.map(track => track.id === trackId ? { ...track, volume } : track))} />
      </div>
      <div data-audio-workspaces="processing" className={activeWorkspace === "processing" ? "space-y-4" : "hidden"}>
      <Vst3SubstitutionPanel />
      </div>

      <div data-audio-workspaces="mixing" className={activeWorkspace === "mixing" ? "space-y-4" : "hidden"}>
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
              <div className="grid w-full grid-cols-2 gap-2"><button type="button" onClick={() => void handleTogglePlay()} disabled={!tracks.length} className="h-9 rounded-sm border border-white/[0.14] bg-[rgba(255,255,255,0.12)] font-mono text-[10px] font-bold text-[#a1a1aa] disabled:opacity-40">{playing ? "PAUSE MIX" : "PLAY MIX"}</button><button type="button" onClick={() => { stopPlayback(); setPlayhead(0); }} className="h-9 rounded-sm border border-white/[0.13] bg-[rgba(255,255,255,0.07)] font-mono text-[10px] font-bold text-[#f5f5f7]">STOP / RESET</button></div>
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
                <span className="text-[10px] text-[#a1a1aa]">48 kHz · 24/32-bit</span>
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
                    <span className="text-[8px] text-[#71717a]">External trigger · live playback</span>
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
        </div>
      </section>

    </div>
  );
}
