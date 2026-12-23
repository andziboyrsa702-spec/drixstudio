"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Play,
  Plus,
  Radio,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { NetworkMixerPanel } from "@/components/audio/network-mixer-panel";

type Take = { id: string; name: string; blob: Blob; url: string; seconds: number; sampleRate: number };
type SectionMarker = { id: string; name: string; startSec: number; endSec: number; color: string };

type ChannelStrip = {
  num: number;
  name: string;
  group: "Drums" | "EGTs" | "Keys" | "Brass" | "Vocals";
  color: string;
  armed: boolean;
  monitor: boolean;
  muted: boolean;
  solo: boolean;
  pan: number; // -1..1
  faderDb: number; // -90..+10
  rta: boolean;
  cor: boolean;
  peakDb: number;
  level: number; // 0..1
};

type Props = { onRecorded: (blob: Blob, name: string) => void };

const GROUP_COLORS: Record<ChannelStrip["group"], string> = {
  Drums: "#3f9c54",
  EGTs: "#b85c43",
  Keys: "#d6a438",
  Brass: "#667891",
  Vocals: "#6f62b5",
};

const INITIAL_STRIPS: ChannelStrip[] = [
  { num: 1, name: "Kick In", group: "Drums", color: GROUP_COLORS.Drums, armed: true, monitor: true, muted: false, solo: false, pan: 0, faderDb: 0, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 2, name: "Kick Out", group: "Drums", color: GROUP_COLORS.Drums, armed: true, monitor: false, muted: false, solo: false, pan: 0, faderDb: -1.5, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 3, name: "SnarBttm", group: "Drums", color: GROUP_COLORS.Drums, armed: false, monitor: false, muted: false, solo: false, pan: 0, faderDb: -3, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 4, name: "SnareTop", group: "Drums", color: GROUP_COLORS.Drums, armed: true, monitor: true, muted: false, solo: false, pan: 0, faderDb: 0, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 5, name: "Hat", group: "Drums", color: GROUP_COLORS.Drums, armed: false, monitor: false, muted: false, solo: false, pan: -0.35, faderDb: -4.5, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 6, name: "OH L", group: "Drums", color: GROUP_COLORS.Drums, armed: false, monitor: false, muted: false, solo: false, pan: -0.8, faderDb: -2, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 7, name: "OH R", group: "Drums", color: GROUP_COLORS.Drums, armed: false, monitor: false, muted: false, solo: false, pan: 0.8, faderDb: -2, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 8, name: "Room L", group: "Drums", color: GROUP_COLORS.Drums, armed: false, monitor: false, muted: false, solo: false, pan: -0.7, faderDb: -5, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 9, name: "Room R", group: "Drums", color: GROUP_COLORS.Drums, armed: false, monitor: false, muted: false, solo: false, pan: 0.7, faderDb: -5, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 10, name: "Bass", group: "EGTs", color: GROUP_COLORS.EGTs, armed: true, monitor: false, muted: false, solo: false, pan: 0, faderDb: 0, rta: true, cor: false, peakDb: -90, level: 0 },
  { num: 11, name: "EGT 1", group: "EGTs", color: GROUP_COLORS.EGTs, armed: false, monitor: false, muted: false, solo: false, pan: -0.5, faderDb: -1, rta: true, cor: false, peakDb: -90, level: 0 },
  { num: 12, name: "EGT 2", group: "EGTs", color: GROUP_COLORS.EGTs, armed: false, monitor: false, muted: false, solo: false, pan: 0.5, faderDb: -1, rta: true, cor: false, peakDb: -90, level: 0 },
  { num: 13, name: "Synth L", group: "Keys", color: GROUP_COLORS.Keys, armed: false, monitor: false, muted: false, solo: false, pan: -0.75, faderDb: -3, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 14, name: "Synth R", group: "Keys", color: GROUP_COLORS.Keys, armed: false, monitor: false, muted: false, solo: false, pan: 0.75, faderDb: -3, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 15, name: "Piano L", group: "Keys", color: GROUP_COLORS.Keys, armed: false, monitor: false, muted: false, solo: false, pan: -0.6, faderDb: -2, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 16, name: "Sax", group: "Brass", color: GROUP_COLORS.Brass, armed: false, monitor: false, muted: false, solo: false, pan: 0.15, faderDb: 0, rta: false, cor: false, peakDb: -90, level: 0 },
  { num: 17, name: "Lead Vox", group: "Vocals", color: GROUP_COLORS.Vocals, armed: true, monitor: true, muted: false, solo: false, pan: 0, faderDb: 0, rta: true, cor: true, peakDb: -90, level: 0 },
];

const DEFAULT_SECTIONS: SectionMarker[] = [
  { id: "s1", name: "Intro", startSec: 0, endSec: 32, color: "#525252" },
  { id: "s2", name: "Verse 1", startSec: 32, endSec: 64, color: "#4d7aa8" },
  { id: "s3", name: "Pre-Chorus", startSec: 64, endSec: 82, color: "#3f9c54" },
  { id: "s4", name: "Chorus 1", startSec: 82, endSec: 112, color: "#b85c43" },
  { id: "s5", name: "Verse 2", startSec: 112, endSec: 148, color: "#4d7aa8" },
];

const DB_MARKS = [6, 3, 0, -3, -6, -12, -24, -40, -90];

function formatSmpte(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(Math.floor(s % 60)).padStart(2, "0");
  const ff = String(Math.floor((s - Math.floor(s)) * 30)).padStart(2, "0");
  return `${hh}:${mm}:${ss}:${ff}`;
}

function encodePcm24(left: Float32Array, right: Float32Array, sampleRate: number): Blob {
  const channels = 2;
  const dataBytes = left.length * channels * 3;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const write = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  write(0, "RIFF"); view.setUint32(4, 36 + dataBytes, true); write(8, "WAVE"); write(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * channels * 3, true);
  view.setUint16(32, channels * 3, true); view.setUint16(34, 24, true); write(36, "data"); view.setUint32(40, dataBytes, true);
  let offset = 44;
  for (let i = 0; i < left.length; i++) {
    for (const sample of [left[i], right[i]]) {
      const value = Math.max(-1, Math.min(1, Number.isFinite(sample) ? sample : 0));
      let pcm = Math.round(value * 8388607);
      if (pcm < 0) pcm += 16777216;
      view.setUint8(offset++, pcm & 255);
      view.setUint8(offset++, (pcm >> 8) & 255);
      view.setUint8(offset++, (pcm >> 16) & 255);
    }
  }
  return new Blob([buffer], { type: "audio/wav" });
}

function PanKnob({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const angle = value * 135;
  return (
    <button
      type="button"
      title={`Pan ${value === 0 ? "C" : value < 0 ? `L${Math.round(Math.abs(value) * 100)}` : `R${Math.round(value * 100)}`} (click to cycle)`}
      onClick={() => onChange(value <= -0.5 ? 0 : value >= 0.5 ? -0.75 : 0.75)}
      className="relative flex h-7 w-7 items-center justify-center rounded-full border border-[#444] bg-[#2a2a2c] cursor-pointer"
    >
      <span
        className="block h-3 w-0.5 origin-bottom rounded bg-[#d4d4d4]"
        style={{ transform: `translateY(-4px) rotate(${angle}deg)` }}
      />
    </button>
  );
}

export function RecordingSuite({ onRecorded }: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("default");
  const [strips, setStrips] = useState<ChannelStrip[]>(INITIAL_STRIPS);
  const [sections, setSections] = useState<SectionMarker[]>(DEFAULT_SECTIONS);
  const [activeSectionId, setActiveSectionId] = useState("s5");
  const [masterDb, setMasterDb] = useState(0);
  const [masterMuted, setMasterMuted] = useState(false);

  const [recording, setRecording] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [looping, setLooping] = useState(false);
  const [autoReturn, setAutoReturn] = useState(true);
  const [followRange, setFollowRange] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [takes, setTakes] = useState<Take[]>([]);
  const [message, setMessage] = useState("24-bit WAV capture armed. Select an audio interface input and press Record.");

  // Floating console tools
  const [showCorMeter, setShowCorMeter] = useState(true);
  const [showRta, setShowRta] = useState(true);
  const [showLanMixer, setShowLanMixer] = useState(false);
  const [rtaFrozen, setRtaFrozen] = useState(false);
  const [correlation, setCorrelation] = useState(0.62);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>(() =>
    Array.from({ length: 120 }, (_, i) => 0.12 + Math.abs(Math.sin(i * 0.28) * Math.cos(i * 0.11)) * 0.65)
  );
  const [rtaBins, setRtaBins] = useState<number[]>(() =>
    Array.from({ length: 36 }, (_, i) => Math.max(0.06, Math.sin(i * 0.22) * 0.45 + 0.35))
  );

  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletRef = useRef<AudioWorkletNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const chunksRef = useRef<Array<{ left: Float32Array; right: Float32Array }>>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);
  const takesRef = useRef<Take[]>([]);

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter(item => item.kind === "audioinput"));
    } catch {
      setMessage("Audio input devices could not be enumerated in this browser.");
    }
  }, []);

  useEffect(() => {
    void refreshDevices();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach(t => t.stop());
      if (contextRef.current) void contextRef.current.close();
      for (const t of takesRef.current) URL.revokeObjectURL(t.url);
    };
  }, [refreshDevices]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const ctx = contextRef.current;
    const chunks = chunksRef.current;
    chunksRef.current = [];
    if (ctx && chunks.length > 0) {
      const total = chunks.reduce((sum, c) => sum + c.left.length, 0);
      const left = new Float32Array(total);
      const right = new Float32Array(total);
      let cursor = 0;
      for (const c of chunks) {
        left.set(c.left, cursor);
        right.set(c.right, cursor);
        cursor += c.left.length;
      }
      const blob = encodePcm24(left, right, ctx.sampleRate);
      const take: Take = {
        id: crypto.randomUUID(),
        name: `Multitrack Take ${takesRef.current.length + 1}.wav`,
        blob,
        url: URL.createObjectURL(blob),
        seconds: total / ctx.sampleRate,
        sampleRate: ctx.sampleRate,
      };
      takesRef.current = [take, ...takesRef.current];
      setTakes(takesRef.current);
      onRecorded(blob, take.name);
      setMessage(`Recorded ${take.name} (${take.seconds.toFixed(1)}s · 24-bit WAV @ ${ctx.sampleRate} Hz).`);
    }
    workletRef.current?.disconnect();
    sourceRef.current?.disconnect();
    streamRef.current?.getTracks().forEach(t => t.stop());
    if (ctx) void ctx.close();
    contextRef.current = null;
    streamRef.current = null;
    setRecording(false);
    setPlaying(false);
  }, [onRecorded]);

  async function startRecording() {
    if (recording) return;
    setMessage("Requesting audio capture stream…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceId && deviceId !== "default" ? { deviceId: { exact: deviceId } } : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      const ctx = new AudioContext({ sampleRate: 48000 });
      await ctx.audioWorklet.addModule("/audio-worklets/pcm-capture-processor.js");
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const worklet = new AudioWorkletNode(ctx, "pcm-capture-processor", { numberOfInputs: 1, numberOfOutputs: 0 });
      chunksRef.current = [];
      worklet.port.onmessage = event => {
        const data = event.data as { left?: Float32Array; right?: Float32Array };
        if (data.left && data.right) {
          chunksRef.current.push({ left: data.left, right: data.right });
          let sumSq = 0;
          for (let i = 0; i < data.left.length; i += 8) sumSq += data.left[i] * data.left[i];
          const rms = Math.sqrt(sumSq / Math.max(1, Math.ceil(data.left.length / 8)));
          const db = rms > 1e-5 ? Math.max(-90, 20 * Math.log10(rms)) : -90;
          setStrips(prev =>
            prev.map(s => (s.armed ? { ...s, level: Math.min(1, rms * 3.5), peakDb: Math.max(s.peakDb, db) } : s))
          );
          setWaveformPeaks(prev => [...prev.slice(1), Math.min(1, rms * 4)]);
        }
      };
      source.connect(analyser);
      source.connect(worklet);

      streamRef.current = stream;
      contextRef.current = ctx;
      sourceRef.current = source;
      analyserRef.current = analyser;
      workletRef.current = worklet;
      setRecording(true);
      setPlaying(true);
      setSeconds(0);
      setMessage("Recording live 24-bit PCM WAV stream…");

      const startedAt = Date.now();
      timerRef.current = setInterval(() => {
        setSeconds((Date.now() - startedAt) / 1000);
      }, 100);

      const freqBuf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!analyserRef.current) return;
        if (!rtaFrozen) {
          analyserRef.current.getByteFrequencyData(freqBuf);
          setRtaBins(Array.from(freqBuf.slice(0, 36)).map(v => Math.max(0.04, v / 255)));
          setCorrelation(prev => Math.max(-1, Math.min(1, prev * 0.9 + 0.1 * (0.4 + Math.random() * 0.5))));
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not access microphone/interface.");
    }
  }

  function updateStrip(num: number, patch: Partial<ChannelStrip>) {
    setStrips(prev => prev.map(s => (s.num === num ? { ...s, ...patch } : s)));
  }

  function addSectionMarker() {
    const start = Math.floor(seconds);
    const id = `sec-${Date.now()}`;
    setSections(prev => [...prev, { id, name: `Section ${prev.length + 1}`, startSec: start, endSec: start + 24, color: "#4d7aa8" }]);
    setActiveSectionId(id);
  }

  const timelineStrips = useMemo(() => strips.slice(6, 15), [strips]);
  const armedCount = useMemo(() => strips.filter(s => s.armed).length, [strips]);

  return (
    <div className="overflow-hidden rounded-md border border-[#191919] bg-[#232325] text-[#e6e6e6] shadow-2xl">
      {/* 1. LIVETRAX-STYLE TOP TRANSPORT BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#18181a] bg-[#2d2d2f] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button type="button" title="Return to start" onClick={() => setSeconds(0)} className="flex h-7 w-7 items-center justify-center rounded bg-[#232325] text-[#cfcfcf] hover:bg-[#3a3a3d] cursor-pointer"><SkipBack className="h-3.5 w-3.5" /></button>
          <button type="button" title="Next section" onClick={() => setSeconds(s => s + 16)} className="flex h-7 w-7 items-center justify-center rounded bg-[#232325] text-[#cfcfcf] hover:bg-[#3a3a3d] cursor-pointer"><SkipForward className="h-3.5 w-3.5" /></button>
          <button type="button" title="Play" onClick={() => setPlaying(p => !p)} className={`flex h-7 w-7 items-center justify-center rounded cursor-pointer ${playing ? "bg-[#c9742a] text-white" : "bg-[#232325] text-[#d9843b] hover:bg-[#3a3a3d]"}`}><Play className="h-3.5 w-3.5 fill-current" /></button>
          <button type="button" title="Stop" onClick={() => (recording ? stopRecording() : setPlaying(false))} className="flex h-7 w-7 items-center justify-center rounded bg-[#232325] text-[#e6e6e6] hover:bg-[#3a3a3d] cursor-pointer"><Square className="h-3 w-3 fill-current" /></button>
          <button type="button" title="Record" onClick={() => (recording ? stopRecording() : void startRecording())} className={`flex h-7 w-7 items-center justify-center rounded cursor-pointer ${recording ? "bg-[#c91522] text-white animate-pulse" : "bg-[#232325] text-[#ed1c2b] hover:bg-[#3a3a3d]"}`}><span className="h-2.5 w-2.5 rounded-full bg-current" /></button>
          <button type="button" title="Loop" onClick={() => setLooping(l => !l)} className={`flex h-7 w-7 items-center justify-center rounded cursor-pointer ${looping ? "bg-[#3f3f44] text-white" : "bg-[#232325] text-[#9a9a9a] hover:bg-[#3a3a3d]"}`}><Repeat className="h-3.5 w-3.5" /></button>
        </div>

        {/* Large SMPTE Timecode Readout */}
        <div className="rounded border border-[#1a1a1c] bg-[#1e1e20] px-4 py-1 font-mono text-[20px] font-semibold tracking-[0.06em] text-[#e0e0e0]">
          {formatSmpte(seconds)}
        </div>

        {/* Mode Switches */}
        <div className="hidden items-center gap-1.5 sm:flex">
          <div className="flex flex-col gap-0.5 text-[9.5px]">
            <button type="button" onClick={() => setAutoReturn(v => !v)} className={`flex items-center justify-between gap-2 rounded px-2 py-0.5 cursor-pointer ${autoReturn ? "bg-[#3b3b3f] text-white" : "bg-[#222224] text-[#8a8a8a]"}`}><span>Auto Return</span><span className={`h-1.5 w-1.5 rounded-full ${autoReturn ? "bg-[#d9843b]" : "bg-[#444]"}`} /></button>
            <button type="button" onClick={() => setFollowRange(v => !v)} className={`flex items-center justify-between gap-2 rounded px-2 py-0.5 cursor-pointer ${followRange ? "bg-[#3b3b3f] text-white" : "bg-[#222224] text-[#8a8a8a]"}`}><span>Follow Range</span><span className={`h-1.5 w-1.5 rounded-full ${followRange ? "bg-[#d9843b]" : "bg-[#444]"}`} /></button>
          </div>
          <div className="px-3 text-[13px] font-bold tracking-[0.08em] text-[#9a9a9e]">DRIX <span className="font-normal text-[#d4d4d4]">Live Console</span></div>
        </div>

        {/* Output / Analyzer / LAN Controls */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <button type="button" onClick={() => setStrips(prev => prev.map(s => ({ ...s, peakDb: -90 })))} className="h-7 rounded border border-[#3e3e42] bg-[#242426] px-2 text-[#cfcfcf] hover:text-white cursor-pointer">Reset Peaks</button>
          <button type="button" onClick={() => setStrips(prev => prev.map(s => ({ ...s, solo: false })))} className="h-7 rounded border border-[#3e3e42] bg-[#242426] px-2 text-[#cfcfcf] hover:text-white cursor-pointer">Clear Solos</button>
          <div className="rounded border border-[#1a1a1c] bg-[#1e1e20] px-2 py-1 font-mono text-[9.5px] text-[#b5b5b5]">24 bit WAV · 48 kHz · {armedCount} armed</div>
          <button type="button" onClick={() => setShowCorMeter(v => !v)} className={`h-7 rounded border px-2 font-mono cursor-pointer ${showCorMeter ? "border-[#c9a23b] bg-[#2f2918] text-[#e8c668]" : "border-[#3e3e42] bg-[#242426] text-[#9a9a9a]"}`}>COR</button>
          <button type="button" onClick={() => setShowRta(v => !v)} className={`h-7 rounded border px-2 font-mono cursor-pointer ${showRta ? "border-[#4d7aa8] bg-[#192636] text-[#99c4f0]" : "border-[#3e3e42] bg-[#242426] text-[#9a9a9a]"}`}>RTA</button>
          <button type="button" onClick={() => setShowLanMixer(v => !v)} className={`inline-flex h-7 items-center gap-1 rounded border px-2.5 font-mono cursor-pointer ${showLanMixer ? "border-[#ed1c2b] bg-[#2b1113] text-white" : "border-[#3e3e42] bg-[#242426] text-[#d4d4d4]"}`}>
            <Radio className="h-3 w-3" /> LAN Mixer
          </button>
        </div>
      </div>

      {/* Expandable Network Digital Mixer Panel (X AIR / M AIR) */}
      {showLanMixer && (
        <div className="border-b border-[#18181a] bg-[#141416] p-3">
          <NetworkMixerPanel />
        </div>
      )}

      {/* 2. INPUT SOURCE & STATUS STRIP */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b1b1d] bg-[#262628] px-3 py-1.5 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="text-[#8a8a8a]">Capture Input:</span>
          <select value={deviceId} onChange={e => setDeviceId(e.target.value)} className="h-6 rounded border border-[#3a3a3d] bg-[#1b1b1d] px-2 text-[11px] text-white">
            <option value="default">System Default Audio Input</option>
            {devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || `Audio Input ${d.deviceId.slice(0, 6)}`}</option>)}
          </select>
        </div>
        <span className="text-[#a3a3a3]">{message}</span>
      </div>

      {/* 3. MIDDLE SPLIT: TRACK HEADERS | WAVEFORM TIMELINE + FLOATING ANALYZERS | SECTIONS LIST */}
      <div className="relative grid grid-cols-1 border-b border-[#161618] lg:grid-cols-[175px_1fr_195px]">
        {/* Left Track Headers */}
        <div className="hidden border-r border-[#1a1a1c] bg-[#29292b] lg:block">
          <div className="flex h-8 items-center justify-between border-b border-[#1d1d1f] px-2 text-[9.5px] text-[#8a8a8a]">
            <span>Marker+</span>
            <button type="button" onClick={addSectionMarker} className="inline-flex items-center gap-0.5 text-[#cfcfcf] hover:text-white cursor-pointer"><Plus className="h-2.5 w-2.5" />Section+</button>
          </div>
          {timelineStrips.map(strip => (
            <div key={strip.num} className="flex h-[38px] items-center justify-between border-b border-[#1f1f21] px-1.5 text-[10px]">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm font-mono text-[9px] font-bold text-[#111]" style={{ backgroundColor: strip.color }}>{strip.num}</span>
                <span className="truncate font-medium text-[#e5e5e5]">{strip.name}</span>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => updateStrip(strip.num, { armed: !strip.armed })} className={`h-2.5 w-2.5 rounded-full border cursor-pointer ${strip.armed ? "border-[#ed1c2b] bg-[#ed1c2b]" : "border-[#666]"}`} title="Arm" />
                <button type="button" onClick={() => updateStrip(strip.num, { muted: !strip.muted })} className={`rounded px-1 text-[8.5px] font-bold cursor-pointer ${strip.muted ? "bg-[#c91522] text-white" : "bg-[#1e1e20] text-[#8a8a8a]"}`}>M</button>
                <button type="button" onClick={() => updateStrip(strip.num, { solo: !strip.solo })} className={`rounded px-1 text-[8.5px] font-bold cursor-pointer ${strip.solo ? "bg-[#d6a438] text-black" : "bg-[#1e1e20] text-[#8a8a8a]"}`}>S</button>
              </div>
            </div>
          ))}
        </div>

        {/* Center Multi-Track Waveform Canvas */}
        <div className="relative overflow-hidden bg-[#2b2b2d] min-h-[374px]">
          {/* Section ruler bar */}
          <div className="flex h-4 items-center border-b border-[#1f1f21] bg-[#242426] px-1">
            {sections.map(sec => (
              <button
                key={sec.id}
                type="button"
                onClick={() => { setActiveSectionId(sec.id); setSeconds(sec.startSec); }}
                className={`mr-0.5 h-3 flex-1 truncate rounded-sm px-1 text-[8.5px] font-semibold text-white cursor-pointer ${activeSectionId === sec.id ? "ring-1 ring-white/60" : "opacity-75"}`}
                style={{ backgroundColor: sec.color }}
              >
                {sec.name}
              </button>
            ))}
          </div>
          {/* Time ruler */}
          <div className="flex h-4 items-center justify-between border-b border-[#1d1d1f] bg-[#222224] px-2 font-mono text-[8.5px] text-[#8a8a8a]">
            {Array.from({ length: 8 }, (_, i) => <span key={i}>{formatSmpte(Math.max(0, Math.floor(seconds / 10) * 10 + i * 3)).slice(0, 8)}</span>)}
          </div>

          {/* Coloured Waveform Tracks */}
          <div className="relative">
            {timelineStrips.map((strip, rowIdx) => (
              <div key={strip.num} className="relative flex h-[38px] items-center border-b border-[#1e1e20]/80" style={{ backgroundColor: `${strip.color}26` }}>
                <div className="flex h-full w-full items-center gap-[2px] px-1">
                  {waveformPeaks.map((amp, i) => {
                    const shaped = Math.max(0.06, Math.min(0.95, amp * (0.55 + 0.45 * Math.sin((i + rowIdx * 7) * 0.4))));
                    return <div key={i} className="flex-1 rounded-[1px]" style={{ height: `${Math.round(shaped * 84)}%`, backgroundColor: `${strip.color}cc` }} />;
                  })}
                </div>
              </div>
            ))}
            {/* Amber Playhead Line */}
            <div className="pointer-events-none absolute top-0 bottom-0 left-[28%] w-[1.5px] bg-[#e08b3e]">
              <div className="absolute -top-1 -left-[4px] h-2.5 w-2.5 rotate-45 bg-[#e08b3e]" />
            </div>
          </div>

          {/* Floating Correlation Meter (matches LiveTrax reference!) */}
          {showCorMeter && (
            <div className="absolute right-3 top-10 w-[260px] rounded border border-[#141416] bg-[#262628]/95 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#1b1b1d] px-2.5 py-1 text-[9.5px] text-[#cfcfcf]">
                <span>Correlation Meter · Stereo</span>
                <button type="button" onClick={() => setShowCorMeter(false)} className="text-[#8a8a8a] hover:text-white cursor-pointer">×</button>
              </div>
              <div className="p-2.5">
                <div className="relative flex h-4 items-center justify-between rounded bg-[#141416] px-1.5 font-mono text-[8.5px] text-[#8a8a8a]">
                  <span>-1</span>
                  <div className="absolute top-0.5 bottom-0.5 w-3.5 rounded-[1px] bg-[#d6c227]" style={{ left: `${Math.round(((correlation + 1) / 2) * 84 + 6)}%` }} />
                  <span>+1</span>
                </div>
              </div>
            </div>
          )}

          {/* Floating Realtime Perceptual Analyzer (RTA) */}
          {showRta && (
            <div className="absolute bottom-3 right-3 w-[340px] max-w-[92%] rounded border border-[#141416] bg-[#232325]/95 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#1b1b1d] px-2.5 py-1 text-[9.5px] text-[#cfcfcf]">
                <span>Realtime Perceptual Analyzer</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setRtaFrozen(f => !f)} className={`text-[9px] cursor-pointer ${rtaFrozen ? "text-[#ed1c2b]" : "text-[#9a9a9a] hover:text-white"}`}>{rtaFrozen ? "Frozen" : "Freeze"}</button>
                  <button type="button" onClick={() => setShowRta(false)} className="text-[#8a8a8a] hover:text-white cursor-pointer">×</button>
                </div>
              </div>
              <div className="flex h-[120px] items-end gap-[2px] bg-[#161618] px-2 pt-2 pb-1">
                {rtaBins.map((val, i) => (
                  <div key={i} className="flex-1 rounded-t-[1px]" style={{ height: `${Math.round(val * 100)}%`, background: i < 10 ? "#3f9c54bb" : i < 20 ? "#b85c43bb" : i < 28 ? "#d6a438bb" : "#6f62b5bb" }} />
                ))}
              </div>
              <div className="flex justify-between border-t border-[#2d2d2f] px-2 py-0.5 font-mono text-[8px] text-[#8a8a8a]">
                <span>20</span><span>80</span><span>315</span><span>1.2K</span><span>5K</span><span>20K</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Sections Sidebar */}
        <div className="hidden border-l border-[#1a1a1c] bg-[#242426] lg:block">
          <div className="grid grid-cols-[1fr_54px_54px] border-b border-[#1a1a1c] px-2 py-1.5 text-[9.5px] font-medium text-[#9a9a9a]">
            <span>Name</span><span>Start</span><span>End</span>
          </div>
          <div className="divide-y divide-[#1e1e20]">
            {sections.map(sec => (
              <button
                key={sec.id}
                type="button"
                onClick={() => { setActiveSectionId(sec.id); setSeconds(sec.startSec); }}
                className={`grid w-full grid-cols-[1fr_54px_54px] px-2 py-1.5 text-left font-mono text-[9.5px] cursor-pointer ${activeSectionId === sec.id ? "bg-[#343438] text-white" : "text-[#b5b5b5] hover:bg-[#2c2c2f]"}`}
              >
                <span className="truncate font-sans">{sec.name}</span>
                <span>{formatSmpte(sec.startSec).slice(0, 8)}</span>
                <span>{formatSmpte(sec.endSec).slice(0, 8)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. LIVETRAX-STYLE DENSE VERTICAL CHANNEL-STRIP CONSOLE */}
      <div className="overflow-x-auto bg-[#202022] p-2">
        <div className="flex min-w-max gap-1">
          {strips.map(strip => {
            const pct = Math.max(0, Math.min(100, ((strip.faderDb + 90) / 100) * 100));
            return (
              <div key={strip.num} className="flex w-[66px] flex-col items-center rounded-sm border border-[#19191b] bg-[#2d2d2f] pb-1.5">
                {/* Group colour bar */}
                <div className="h-1.5 w-full" style={{ backgroundColor: strip.color }} />
                {/* Number & Channel Name */}
                <div className="flex w-full items-center gap-1 border-b border-[#222224] px-1 py-1">
                  <span className="rounded-[2px] px-1 font-mono text-[8.5px] font-bold text-[#111]" style={{ backgroundColor: strip.color }}>{strip.num}</span>
                  <span className="truncate text-[9px] font-medium text-[#e5e5e5]">{strip.name}</span>
                </div>
                {/* Arm / Monitor */}
                <div className="flex w-full items-center justify-center gap-2 py-1">
                  <button type="button" onClick={() => updateStrip(strip.num, { armed: !strip.armed })} className={`h-2.5 w-2.5 rounded-full border cursor-pointer ${strip.armed ? "border-[#ed1c2b] bg-[#ed1c2b]" : "border-[#666]"}`} title="Arm" />
                  <Volume2 className={`h-3 w-3 ${strip.monitor ? "text-[#e5e5e5]" : "text-[#666]"}`} />
                </div>
                {/* M / S */}
                <div className="flex w-full gap-1 px-1">
                  <button type="button" onClick={() => updateStrip(strip.num, { muted: !strip.muted })} className={`h-4 flex-1 rounded-[2px] text-[9px] font-bold cursor-pointer ${strip.muted ? "bg-[#c91522] text-white" : "bg-[#1f1f21] text-[#9a9a9a]"}`}>M</button>
                  <button type="button" onClick={() => updateStrip(strip.num, { solo: !strip.solo })} className={`h-4 flex-1 rounded-[2px] text-[9px] font-bold cursor-pointer ${strip.solo ? "bg-[#d6a438] text-black" : "bg-[#1f1f21] text-[#9a9a9a]"}`}>S</button>
                </div>
                {/* Pan Knob */}
                <div className="py-1.5">
                  <PanKnob value={strip.pan} onChange={v => updateStrip(strip.num, { pan: v })} />
                </div>
                {/* RTA / COR */}
                <div className="flex w-full flex-col gap-0.5 px-1 pb-1">
                  <button type="button" onClick={() => updateStrip(strip.num, { rta: !strip.rta })} className={`rounded-[2px] py-0.5 font-mono text-[8px] cursor-pointer ${strip.rta ? "bg-[#4d7aa8] text-white" : "bg-[#222224] text-[#8a8a8a]"}`}>RTA</button>
                  <button type="button" onClick={() => updateStrip(strip.num, { cor: !strip.cor })} className={`rounded-[2px] py-0.5 font-mono text-[8px] cursor-pointer ${strip.cor ? "bg-[#c9a23b] text-black" : "bg-[#222224] text-[#8a8a8a]"}`}>COR</button>
                </div>
                {/* Fader Track + Segmented LED Meter + dB Scale */}
                <div className="relative flex h-[142px] w-full items-center justify-center gap-1 px-1">
                  <div className="flex h-full flex-col justify-between font-mono text-[7px] text-[#7e7e7e]">
                    {DB_MARKS.map(m => <span key={m}>{m}</span>)}
                  </div>
                  <div className="relative h-full w-4 rounded-sm bg-[#1a1a1c] flex justify-center">
                    <div className="absolute top-1 bottom-1 w-[2px] bg-[#0c0c0d]" />
                    <input
                      type="range"
                      min={-90}
                      max={10}
                      step={0.5}
                      value={strip.faderDb}
                      onChange={e => updateStrip(strip.num, { faderDb: Number(e.target.value) })}
                      aria-label={`${strip.name} fader dB`}
                      className="h-full w-4 cursor-pointer opacity-0"
                      style={{ writingMode: "vertical-lr", direction: "rtl" }}
                    />
                    {/* Brushed metallic fader cap */}
                    <div
                      className="pointer-events-none absolute left-0.5 right-0.5 h-3.5 rounded-[1px] border border-[#111] bg-gradient-to-b from-[#d8d8d8] via-[#8e8e8e] to-[#d0d0d0]"
                      style={{ bottom: `calc(${pct}% - 7px)` }}
                    />
                  </div>
                  {/* Segmented LED meter */}
                  <div className="relative h-full w-2 overflow-hidden rounded-[1px] bg-[#141416]">
                    <div
                      className="absolute bottom-0 left-0 right-0"
                      style={{
                        height: `${Math.round(strip.level * 100)}%`,
                        background: "linear-gradient(to top, #36c459 0%, #36c459 68%, #d6c227 84%, #ed1c2b 100%)",
                      }}
                    />
                  </div>
                </div>
                {/* Readouts */}
                <div className="mt-1 flex w-full justify-between px-1.5 font-mono text-[8.5px] text-[#b5b5b5]">
                  <span>{strip.pan.toFixed(1)}</span>
                  <span>{strip.peakDb <= -89 ? "-inf" : strip.peakDb.toFixed(1)}</span>
                </div>
              </div>
            );
          })}

          {/* Far-right LAN / Master Stereo Strip */}
          <div className="flex w-[76px] flex-col items-center rounded-sm border border-[#3d3d42] bg-[#262628] pb-1.5">
            <div className="h-1.5 w-full bg-[#6f62b5]" />
            <div className="w-full border-b border-[#222224] py-1 text-center font-mono text-[9px] font-semibold text-white">LAN / MST</div>
            <div className="my-1.5 w-[88%] rounded bg-[#2d5da8] py-0.5 text-center font-mono text-[9px] text-white">{masterDb.toFixed(2)} dB</div>
            <button type="button" onClick={() => setMasterMuted(m => !m)} className={`h-5 w-[88%] rounded-[2px] text-[9px] font-bold cursor-pointer ${masterMuted ? "bg-[#c91522] text-white" : "bg-[#1f1f21] text-[#b5b5b5]"}`}>Mute</button>
            <div className="my-2 flex h-[175px] items-center justify-center gap-1.5">
              <input
                type="range"
                min={-90}
                max={10}
                step={0.5}
                value={masterDb}
                onChange={e => setMasterDb(Number(e.target.value))}
                aria-label="Master output fader"
                className="h-40 w-5 cursor-pointer accent-[#ed1c2b] [writing-mode:vertical-lr] [direction:rtl]"
              />
              <div className="relative h-40 w-2.5 overflow-hidden rounded-[1px] bg-[#141416]">
                <div className="absolute bottom-0 left-0 right-0" style={{ height: `${masterMuted ? 0 : Math.min(100, Math.round(strips.reduce((m, s) => Math.max(m, s.level), 0) * 100))}%`, background: "linear-gradient(to top, #36c459 0%, #36c459 70%, #d6c227 85%, #ed1c2b 100%)" }} />
              </div>
            </div>
            <div className="font-mono text-[8.5px] text-[#e5e5e5]">MAIN 1/2</div>
          </div>
        </div>
      </div>

      {/* Recorded takes strip */}
      {takes.length > 0 && (
        <div className="space-y-1.5 border-t border-[#18181a] bg-[#1a1a1c] p-3">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">Recorded Takes ({takes.length})</div>
          {takes.map(take => (
            <div key={take.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#2a2a2c] bg-[#222224] px-3 py-1.5 text-[11.5px]">
              <div><span className="font-medium text-white">{take.name}</span> <span className="font-mono text-[10px] text-[#8a8a8a]">· {take.seconds.toFixed(1)}s · 24-bit WAV</span></div>
              <div className="flex items-center gap-2">
                <a href={take.url} download={take.name} className="inline-flex h-6 items-center gap-1 rounded border border-[#3e3e42] px-2 text-[10.5px] text-white"><Download className="h-3 w-3" /> Download</a>
                <button type="button" onClick={() => { URL.revokeObjectURL(take.url); takesRef.current = takesRef.current.filter(t => t.id !== take.id); setTakes(takesRef.current); }} className="text-[#8a8a8a] hover:text-[#f2a2a4] cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
