// Pure types, constants and helpers for the Audio Studio. No React in here.
import { encodeWavWithFormat, type EqBandConfig, type FxSlot } from "@/lib/audio-dsp-engine";
import { DEFAULT_MASTER_HARDWARE, type MasterHardwareSlot } from "@/lib/master-hardware";

export type TrackGroup = "Vocals" | "Dialogue" | "Music" | "SFX" | "Master";

export type DawTrack = {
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
  color?: string;
  speaker?: string;
  inverted?: boolean;
  thaw?: { key:string; start:number };
  trimStart: number;      // seconds
  trimEnd: number;        // seconds
  offset: number;         // timeline start offset (seconds)
  crossfadeSec: number;   // 0..3
  peaks: number[];
  clipGainDb: number;
  fadeInSec: number;
  fadeOutSec: number;
  laneKey?: string;
};

import type { AutomationPoint } from "./audio-timeline";
export type { AutomationPoint };
export { valueAtAutomation, scheduleTrackAutomation } from "./audio-timeline";
export type TrackAutomation = { volume: AutomationPoint[]; pan: AutomationPoint[] };
export type SidechainSettings = { sourceTrackId: string; amount: number; thresholdDb: number; attackMs: number; releaseMs: number };
export type ChannelSendSettings = { delay: number; reverb: number; preFader: boolean };
export type GroupBusSettings = { gain: number; muted: boolean; parent?:string };
export type AuxReturnSettings = { delayTimeSec: number; delayFeedback: number; delayLevel: number; reverbLevel: number };
export const DEFAULT_AUX_RETURNS: AuxReturnSettings = { delayTimeSec: 0.28, delayFeedback: 0.24, delayLevel: 0.65, reverbLevel: 0.55 };
export const AUDIO_GROUPS: TrackGroup[] = ["Vocals", "Dialogue", "Music", "SFX"];
export const DEFAULT_SEND: ChannelSendSettings = { delay: 0, reverb: 0, preFader: false };
export type ChannelProcessingSettings = {
  eqEnabled: boolean; lowGainDb: number; midGainDb: number; midFreq: number; highGainDb: number;
  compEnabled: boolean; thresholdDb: number; ratio: number; attack: number; release: number; bypass: boolean;
};
export const DEFAULT_CHANNEL_PROCESSING: ChannelProcessingSettings = {
  eqEnabled: false, lowGainDb: 0, midGainDb: 0, midFreq: 1000, highGainDb: 0,
  compEnabled: false, thresholdDb: -18, ratio: 3, attack: 0.01, release: 0.15, bypass: false
};
export type ChannelInsertNodes = { low: BiquadFilterNode; mid: BiquadFilterNode; high: BiquadFilterNode; compressor: DynamicsCompressorNode };
export function configureChannelInsertNodes(nodes: ChannelInsertNodes, settings: ChannelProcessingSettings | undefined, now: number, initial=false) {
  const active = !!settings && !settings.bypass;
  const eqActive = active && !!settings?.eqEnabled;
  const compActive = active && !!settings?.compEnabled;
  const smooth = (param: AudioParam, value: number) => initial ? param.setValueAtTime(value, now) : param.setTargetAtTime(value, now, 0.015);
  smooth(nodes.low.gain, eqActive ? settings!.lowGainDb : 0);
  smooth(nodes.mid.gain, eqActive ? settings!.midGainDb : 0);
  smooth(nodes.mid.frequency, eqActive ? Math.max(120, Math.min(10000, settings!.midFreq)) : 1000);
  smooth(nodes.high.gain, eqActive ? settings!.highGainDb : 0);
  smooth(nodes.compressor.threshold, compActive ? settings!.thresholdDb : 0);
  smooth(nodes.compressor.ratio, compActive ? Math.max(1, Math.min(20, settings!.ratio)) : 1);
  smooth(nodes.compressor.attack, compActive ? Math.max(0.001, settings!.attack) : 0.01);
  smooth(nodes.compressor.release, compActive ? Math.max(0.01, settings!.release) : 0.15);
}
export function connectChannelProcessing(ctx: BaseAudioContext, input: AudioNode, settings?: ChannelProcessingSettings): AudioNode {
  const low = ctx.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 120;
  const mid = ctx.createBiquadFilter(); mid.type = "peaking"; mid.Q.value = 0.9;
  const high = ctx.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 8000;
  const compressor = ctx.createDynamicsCompressor(); compressor.knee.value = 6;
  const nodes = { low, mid, high, compressor };
  input.connect(low); low.connect(mid); mid.connect(high); high.connect(compressor);
  configureChannelInsertNodes(nodes, settings, ctx.currentTime,true);
  return compressor;
}
export type DynamicsSettings = {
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

export type MasteringSettings = {
  masterComp: boolean;
  masterLimiter: boolean;
  limiterCeilingDb: number;
  lowShelfDb: number; bellDb: number; airDb: number; compThresholdDb: number; compRatio: number; compAttackMs: number; compReleaseMs: number; compMakeupDb: number; saturationDrive: number; saturationMix: number; stereoWidth: number;
  hardwareRack: MasterHardwareSlot[];
  masterGainDb: number;
  targetLufs: number;
};

export type RackTab = "eq" | "dynamics" | "pitch" | "fx" | "master";
export type AudioWorkspace = "session" | "recording" | "editing" | "processing" | "plugins" | "mixing" | "mastering" | "analysis";

export type SavedCustomPreset = {
  name: string;
  eqBands: EqBandConfig[];
  fxRack: FxSlot[];
  dynamics: DynamicsSettings;
};

export const CUSTOM_PRESETS_KEY = "drix_daw_custom_presets_v1";
export const WORKSPACE_STATE_KEY = "drix_daw_workspace_v2";
export const LOCAL_AUDIO_DB_NAME = "drix-audio-workspace";
export const LOCAL_AUDIO_STORE = "pcm-assets";
export const TRACK_ACCENT_COLORS = [
  "#a8324a",
  "#4b5263",
  "#66487f",
  "#35598a",
  "#80673a",
  "#7a3a4c",
  "#465069",
  "#2f6b52"
] as const;

export const TRACK_WAVE_COLORS = [
  "#ff6b81",
  "#a9b4cc",
  "#b894de",
  "#74aef0",
  "#d9b874",
  "#e58fa4",
  "#9fb4e0",
  "#6fcfa0"
] as const;

export function formatTimeMs(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.floor(safe * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60);
  return `${mins}:${String(secs).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

export function formatBarsBeats(seconds: number, bpm: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const beatDur = 60 / Math.max(40, Math.min(220, bpm));
  const totalBeats = safe / beatDur;
  const bar = Math.floor(totalBeats / 4) + 1;
  const beat = Math.floor(totalBeats % 4) + 1;
  const hundredths = Math.floor((totalBeats % 1) * 100);
  return `${bar}.${beat}.${String(hundredths).padStart(2, "0")}`;
}

export function openLocalAudioDatabase(): Promise<IDBDatabase> {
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

export async function saveLocalAudioBlob(key: string, blob: Blob): Promise<void> {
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

export async function loadLocalAudioBlob(key: string): Promise<Blob | null> {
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

export function audioBufferToPcmWav(buffer: AudioBuffer, bitDepth: 24 | 32 = 24): Blob {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, channel) => buffer.getChannelData(channel).slice());
  return new Blob([encodeWavWithFormat(channels, buffer.sampleRate, bitDepth)], { type: "audio/wav" });
}


export const DEFAULT_DYNAMICS: DynamicsSettings = {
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

export const DEFAULT_MASTERING: MasteringSettings = {
  masterComp: false,
  masterLimiter: false,
  limiterCeilingDb: -1.0,
  masterGainDb: 0,
  targetLufs: -14,
  lowShelfDb: 0, bellDb: 0, airDb: 0, compThresholdDb: -18, compRatio: 2, compAttackMs: 15, compReleaseMs: 120, compMakeupDb: 0, saturationDrive: 0, saturationMix: 0, stereoWidth: 100, hardwareRack: DEFAULT_MASTER_HARDWARE
};

export function computePeaks(buffer: AudioBuffer, bars = 180): number[] {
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

// Preserve source-rate WAV samples through editing and local session reload.
// AudioContext.decodeAudioData normally resamples to the output device rate.
export function decodeStudioAudio(ctx:AudioContext,bytes:ArrayBuffer) {
  if(bytes.byteLength>=28) {
    const view=new DataView(bytes);
    if(view.getUint32(0)===0x52494646 && view.getUint32(8)===0x57415645) {
      for(let p=12;p+16<=bytes.byteLength;) {
        const size=view.getUint32(p+4,true);
        if(view.getUint32(p)===0x666d7420 && size>=16) {
          const rate=view.getUint32(p+12,true);
          if(rate!==ctx.sampleRate && rate>=8000 && rate<=96000)
            return new OfflineAudioContext(2,1,rate).decodeAudioData(bytes);
          break;
        }
        p+=8+size+(size%2);
      }
    }
  }
  return ctx.decodeAudioData(bytes);
}

const delays=new Map<number,Promise<number>>();
export function compressorDelayFrames(rate:number) {
  const pending=delays.get(rate);
  if(pending) return pending;
  const result=(async()=>{
    const ctx=new OfflineAudioContext(1,Math.ceil(rate*.05),rate);
    const source=ctx.createBufferSource();
    source.buffer=ctx.createBuffer(1,128,rate);
    source.buffer.getChannelData(0)[0]=.25;
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=0;comp.ratio.value=1;
    source.connect(comp).connect(ctx.destination);
    source.start();
    const impulse=(await ctx.startRendering()).getChannelData(0);
    return Math.max(0,impulse.findIndex(v=>Math.abs(v)>.001));
  })().catch(()=>{delays.delete(rate);return 0;});
  delays.set(rate,result);
  return result;
}

export async function saveFloatSource(buffer:AudioBuffer) {
  const key=crypto.randomUUID();
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
  await saveLocalAudioBlob(key,new Blob([encodeWavWithFormat(channels,buffer.sampleRate,32)],{type:"audio/wav"}));
  return key;
}
