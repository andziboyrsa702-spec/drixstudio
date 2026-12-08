"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Download,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Square,
  UploadCloud
} from "lucide-react";
import { formatDuration, formatTimecode } from "@/lib/timecode";

export type StudioAudioAsset = {
  id: string;
  project_id: string;
  projectName: string;
  name: string;
  media_type: string;
  url: string | null;
};

type DspSettings = {
  bypass: boolean;
  highPassHz: number;
  eqLowDb: number;
  eqMidDb: number;
  eqHighDb: number;
  compThreshold: number;
  compRatio: number;
  gainDb: number;
  pan: number;
  fadeIn: number;
  fadeOut: number;
};

const DEFAULT_DSP: DspSettings = {
  bypass: false,
  highPassHz: 80,
  eqLowDb: 0,
  eqMidDb: 0,
  eqHighDb: 0,
  compThreshold: -18,
  compRatio: 3,
  gainDb: 0,
  pan: 0,
  fadeIn: 0,
  fadeOut: 0
};

const DSP_PRESETS: Record<string, Partial<DspSettings>> = {
  "Broadcast Voice": {
    bypass: false,
    highPassHz: 95,
    eqLowDb: -1.5,
    eqMidDb: 2.5,
    eqHighDb: 2.0,
    compThreshold: -20,
    compRatio: 4,
    gainDb: 2.5
  },
  "Podcast Warmth": {
    bypass: false,
    highPassHz: 75,
    eqLowDb: 2.5,
    eqMidDb: 1.0,
    eqHighDb: 1.5,
    compThreshold: -18,
    compRatio: 3.5,
    gainDb: 2.0
  },
  "De-Hum / Clean": {
    bypass: false,
    highPassHz: 140,
    eqLowDb: -3.0,
    eqMidDb: 1.5,
    eqHighDb: 0.5,
    compThreshold: -16,
    compRatio: 2.5,
    gainDb: 1.0
  },
  "Flat Bypass": { ...DEFAULT_DSP, bypass: true }
};

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export function AudioStudioClient({
  assets,
  initialProjectId
}: {
  assets: StudioAudioAsset[];
  initialProjectId?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localFileRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const nodesRef = useRef<{
    hp: BiquadFilterNode;
    low: BiquadFilterNode;
    mid: BiquadFilterNode;
    high: BiquadFilterNode;
    comp: DynamicsCompressorNode;
    gain: GainNode;
    pan: StereoPannerNode;
    analyser: AnalyserNode;
  } | null>(null);
  const rafRef = useRef<number>(0);
  const playStartedAtRef = useRef<number>(0);
  const offsetRef = useRef<number>(0);

  const initialAsset =
    (initialProjectId ? assets.find(a => a.project_id === initialProjectId) : null) ??
    assets[0] ??
    null;

  const [selectedId, setSelectedId] = useState<string>(initialAsset?.id ?? "");
  const [loadedName, setLoadedName] = useState<string>(initialAsset?.name ?? "");
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [dsp, setDsp] = useState<DspSettings>(DEFAULT_DSP);
  const [activePreset, setActivePreset] = useState("Custom");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [meterDb, setMeterDb] = useState(-60);
  const [peakDb, setPeakDb] = useState(-60);
  const [bouncing, setBouncing] = useState(false);

  const duration = audioBuffer?.duration ?? 0;

  // Draw real decoded PCM waveform on canvas
  const drawWaveform = (buf: AudioBuffer | null, playheadSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.fillStyle = "#08090b";
    ctx.fillRect(0, 0, width, height);

    // Center line
    ctx.strokeStyle = "#1f242e";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    if (!buf) return;
    const data = buf.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / width));
    const amp = height / 2 - 8;

    ctx.fillStyle = "#329977";
    for (let x = 0; x < width; x++) {
      let min = 1;
      let max = -1;
      const base = x * step;
      for (let j = 0; j < step && base + j < data.length; j++) {
        const val = data[base + j];
        if (val < min) min = val;
        if (val > max) max = val;
      }
      const yTop = height / 2 - max * amp;
      const barH = Math.max(1.5, (max - min) * amp);
      ctx.fillRect(x, yTop, 1, barH);
    }

    // Playhead
    if (buf.duration > 0) {
      const px = Math.min(width - 1, Math.max(0, (playheadSec / buf.duration) * width));
      ctx.fillStyle = "#d64545";
      ctx.fillRect(px, 0, 2, height);
    }
  };

  useEffect(() => {
    drawWaveform(audioBuffer, currentTime);
  }, [audioBuffer, currentTime]);

  const stopPlayback = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // already stopped
      }
      sourceNodeRef.current = null;
    }
    cancelAnimationFrame(rafRef.current);
    setPlaying(false);
    setMeterDb(-60);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      void audioCtxRef.current?.close();
    };
  }, []);

  async function decodeArrayBuffer(ab: ArrayBuffer, name: string) {
    stopPlayback();
    setLoadingAudio(true);
    setErrorMsg("");
    try {
      const ctx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = ctx;
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      setAudioBuffer(decoded);
      setLoadedName(name);
      offsetRef.current = 0;
      setCurrentTime(0);
      setPeakDb(-60);
    } catch {
      setErrorMsg("Could not decode audio stream from this file. Try WAV, MP3, AAC or MP4 with audio.");
    } finally {
      setLoadingAudio(false);
    }
  }

  async function loadStudioAsset(asset: StudioAudioAsset) {
    if (!asset.url) return;
    setSelectedId(asset.id);
    setLoadingAudio(true);
    setErrorMsg("");
    try {
      const res = await fetch(asset.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ab = await res.arrayBuffer();
      await decodeArrayBuffer(ab, asset.name);
    } catch (err) {
      setLoadingAudio(false);
      setErrorMsg(`Failed to load audio asset: ${err instanceof Error ? err.message : "Network error"}`);
    }
  }

  // Update live DSP parameters without stopping playback
  useEffect(() => {
    const n = nodesRef.current;
    const ctx = audioCtxRef.current;
    if (!n || !ctx) return;
    const now = ctx.currentTime;
    n.hp.frequency.setTargetAtTime(dsp.bypass ? 10 : dsp.highPassHz, now, 0.02);
    n.low.gain.setTargetAtTime(dsp.bypass ? 0 : dsp.eqLowDb, now, 0.02);
    n.mid.gain.setTargetAtTime(dsp.bypass ? 0 : dsp.eqMidDb, now, 0.02);
    n.high.gain.setTargetAtTime(dsp.bypass ? 0 : dsp.eqHighDb, now, 0.02);
    n.comp.threshold.setTargetAtTime(dsp.bypass ? 0 : dsp.compThreshold, now, 0.02);
    n.comp.ratio.setTargetAtTime(dsp.bypass ? 1 : dsp.compRatio, now, 0.02);
    n.gain.gain.setTargetAtTime(dsp.bypass ? 1 : Math.pow(10, dsp.gainDb / 20), now, 0.02);
    n.pan.pan.setTargetAtTime(dsp.bypass ? 0 : dsp.pan, now, 0.02);
  }, [dsp]);

  function startPlayback(fromSec = offsetRef.current) {
    if (!audioBuffer) return;
    stopPlayback();
    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === "suspended") void ctx.resume();

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = dsp.bypass ? 10 : dsp.highPassHz;

    const low = ctx.createBiquadFilter();
    low.type = "lowshelf";
    low.frequency.value = 100;
    low.gain.value = dsp.bypass ? 0 : dsp.eqLowDb;

    const mid = ctx.createBiquadFilter();
    mid.type = "peaking";
    mid.frequency.value = 1200;
    mid.Q.value = 1.0;
    mid.gain.value = dsp.bypass ? 0 : dsp.eqMidDb;

    const high = ctx.createBiquadFilter();
    high.type = "highshelf";
    high.frequency.value = 8000;
    high.gain.value = dsp.bypass ? 0 : dsp.eqHighDb;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = dsp.bypass ? 0 : dsp.compThreshold;
    comp.ratio.value = dsp.bypass ? 1 : dsp.compRatio;
    comp.attack.value = 0.008;
    comp.release.value = 0.15;

    const gain = ctx.createGain();
    gain.gain.value = dsp.bypass ? 1 : Math.pow(10, dsp.gainDb / 20);

    const pan = ctx.createStereoPanner();
    pan.pan.value = dsp.bypass ? 0 : dsp.pan;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;

    source
      .connect(hp)
      .connect(low)
      .connect(mid)
      .connect(high)
      .connect(comp)
      .connect(gain)
      .connect(pan)
      .connect(analyser)
      .connect(ctx.destination);

    nodesRef.current = { hp, low, mid, high, comp, gain, pan, analyser };
    sourceNodeRef.current = source;

    const startOffset = Math.max(0, Math.min(audioBuffer.duration - 0.05, fromSec));
    playStartedAtRef.current = ctx.currentTime - startOffset;
    source.start(0, startOffset);
    setPlaying(true);

    const timeData = new Float32Array(analyser.fftSize);
    const loop = () => {
      const elapsed = ctx.currentTime - playStartedAtRef.current;
      if (elapsed >= audioBuffer.duration) {
        offsetRef.current = 0;
        setCurrentTime(0);
        stopPlayback();
        return;
      }
      offsetRef.current = elapsed;
      setCurrentTime(elapsed);

      analyser.getFloatTimeDomainData(timeData);
      let sumSq = 0;
      for (let i = 0; i < timeData.length; i++) sumSq += timeData[i] * timeData[i];
      const rms = Math.sqrt(sumSq / timeData.length);
      const db = rms > 0.00001 ? Math.max(-60, 20 * Math.log10(rms)) : -60;
      setMeterDb(db);
      setPeakDb(prev => Math.max(prev, db));

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }

  async function bounceMasterWav() {
    if (!audioBuffer) return;
    setBouncing(true);
    try {
      const offline = new OfflineAudioContext(
        audioBuffer.numberOfChannels,
        audioBuffer.length,
        audioBuffer.sampleRate
      );
      const src = offline.createBufferSource();
      src.buffer = audioBuffer;

      const hp = offline.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = dsp.bypass ? 10 : dsp.highPassHz;

      const low = offline.createBiquadFilter();
      low.type = "lowshelf";
      low.frequency.value = 100;
      low.gain.value = dsp.bypass ? 0 : dsp.eqLowDb;

      const mid = offline.createBiquadFilter();
      mid.type = "peaking";
      mid.frequency.value = 1200;
      mid.gain.value = dsp.bypass ? 0 : dsp.eqMidDb;

      const high = offline.createBiquadFilter();
      high.type = "highshelf";
      high.frequency.value = 8000;
      high.gain.value = dsp.bypass ? 0 : dsp.eqHighDb;

      const comp = offline.createDynamicsCompressor();
      comp.threshold.value = dsp.bypass ? 0 : dsp.compThreshold;
      comp.ratio.value = dsp.bypass ? 1 : dsp.compRatio;

      const gain = offline.createGain();
      const targetGain = dsp.bypass ? 1 : Math.pow(10, dsp.gainDb / 20);
      gain.gain.setValueAtTime(targetGain, 0);
      if (dsp.fadeIn > 0) {
        gain.gain.setValueAtTime(0.0001, 0);
        gain.gain.linearRampToValueAtTime(targetGain, Math.min(dsp.fadeIn, audioBuffer.duration));
      }
      if (dsp.fadeOut > 0) {
        const outStart = Math.max(0, audioBuffer.duration - dsp.fadeOut);
        gain.gain.setValueAtTime(targetGain, outStart);
        gain.gain.linearRampToValueAtTime(0.0001, audioBuffer.duration);
      }

      src.connect(hp).connect(low).connect(mid).connect(high).connect(comp).connect(gain).connect(offline.destination);
      src.start(0);

      const rendered = await offline.startRendering();
      const wavBlob = encodeWav(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(loadedName || "drix_master").replace(/\.[^.]+$/, "")}_mastered.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(`WAV render failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setBouncing(false);
    }
  }

  const meterPercent = Math.max(0, Math.min(100, ((meterDb + 60) / 60) * 100));

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {errorMsg && (
        <div className="rounded-[3px] border border-[#6e2f2f] bg-[#241315] px-4 py-2.5 text-[12px] text-[#f3a8a8]">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
        {/* Left: Audio Track Rack / Source Selector */}
        <aside className="rounded-[4px] border border-[#222730] bg-[#111317] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#222730] pb-2.5">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3fc194]">
              AUDIO SOURCES
            </span>
            <button
              type="button"
              onClick={() => localFileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-[2px] border border-[#2c323e] bg-[#16191e] px-2 py-1 text-[11px] text-[#e0a130] hover:border-[#e0a130] cursor-pointer"
            >
              <UploadCloud className="h-3 w-3" /> Local File
            </button>
            <input
              ref={localFileRef}
              type="file"
              accept="audio/*,video/mp4,video/webm"
              className="hidden"
              onChange={async e => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                const ab = await f.arrayBuffer();
                await decodeArrayBuffer(ab, f.name);
              }}
            />
          </div>

          <div className="space-y-1.5 max-h-[480px] overflow-y-auto">
            {assets.length > 0 ? (
              assets.map(asset => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => void loadStudioAsset(asset)}
                  className={`flex w-full items-center gap-2.5 rounded-[3px] border p-2.5 text-left transition-colors cursor-pointer ${
                    selectedId === asset.id
                      ? "border-[#3fc194] bg-[#12261f] text-[#eceef2]"
                      : "border-[#222730] bg-[#14171c] text-[#b8bfcc] hover:border-[#343b49]"
                  }`}
                >
                  <AudioLines className="h-4 w-4 shrink-0 text-[#3fc194]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-medium">{asset.name}</div>
                    <div className="font-mono text-[9.5px] text-[#767f90]">
                      {asset.projectName} · {asset.media_type}
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-[3px] border border-dashed border-[#2c323e] bg-[#0e1014] p-4 text-center text-[11.5px] text-[#7c8494]">
                No audio/video files in Supabase yet. Click <strong>Local File</strong> above to
                test the live mastering engine immediately, or upload media in the Media Library.
              </div>
            )}
          </div>
        </aside>

        {/* Right: Waveform Monitor + Live DSP Console */}
        <div className="space-y-5">
          {/* Waveform Deck */}
          <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#3fc194]">
                  MULTITRACK WAVEFORM & TRANSPORT · 48 KHZ DSP
                </div>
                <div className="mt-0.5 text-[14px] font-semibold text-[#eceef2]">
                  {loadingAudio
                    ? "Decoding PCM audio stream…"
                    : loadedName || "Select a project track or load a local audio file"}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!audioBuffer || bouncing}
                  onClick={() => void bounceMasterWav()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-3.5 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] disabled:opacity-45 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {bouncing ? "Rendering WAV…" : "Export Master WAV"}
                </button>
              </div>
            </div>

            {/* Interactive Canvas Waveform */}
            <div className="overflow-hidden rounded-[3px] border border-[#262b34] bg-[#08090b]">
              <canvas
                ref={canvasRef}
                width={960}
                height={150}
                onClick={e => {
                  if (!audioBuffer) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const target = ratio * audioBuffer.duration;
                  offsetRef.current = target;
                  setCurrentTime(target);
                  if (playing) startPlayback(target);
                }}
                className="h-[150px] w-full cursor-ew-resize block"
              />
            </div>

            {/* Transport & Live Loudness Meter */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[#222730] pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!audioBuffer}
                  onClick={() => (playing ? stopPlayback() : startPlayback(offsetRef.current))}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#3fc194] px-3.5 text-[12px] font-semibold text-[#081410] hover:bg-[#53d4a7] disabled:opacity-40 cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  {playing ? "Pause" : "Play Live DSP"}
                </button>
                <button
                  type="button"
                  disabled={!audioBuffer}
                  onClick={() => {
                    stopPlayback();
                    offsetRef.current = 0;
                    setCurrentTime(0);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-[#2c323e] bg-[#16191e] text-[#b8bfcc] hover:text-white disabled:opacity-40 cursor-pointer"
                  title="Stop & rewind"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
                <span className="ml-2 font-mono text-[12px] text-[#eceef2]">
                  {formatTimecode(currentTime, 30)}{" "}
                  <span className="text-[#687080]">/ {formatDuration(duration)}</span>
                </span>
              </div>

              {/* Real RMS/LUFS Meter */}
              <div className="flex min-w-[260px] flex-1 max-w-md items-center gap-3">
                <span className="font-mono text-[10px] text-[#8d96a5]">RMS</span>
                <div className="relative h-3 flex-1 overflow-hidden rounded-[2px] border border-[#252a33] bg-[#0a0b0d]">
                  <div
                    className={`h-full transition-all duration-75 ${
                      meterDb > -3
                        ? "bg-[#d64545]"
                        : meterDb > -12
                          ? "bg-[#e0a130]"
                          : "bg-[#2d9b78]"
                    }`}
                    style={{ width: `${meterPercent}%` }}
                  />
                </div>
                <span className="w-20 text-right font-mono text-[11px] text-[#dce0e8]">
                  {meterDb <= -59 ? "-∞ dB" : `${meterDb.toFixed(1)} dB`}
                </span>
                <span className="font-mono text-[10px] text-[#767f90]">
                  PK {peakDb <= -59 ? "—" : `${peakDb.toFixed(1)}`}
                </span>
              </div>
            </div>
          </section>

          {/* DSP Mastering Rack */}
          <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222730] pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#e0a130]" />
                <h2 className="text-[13px] font-semibold text-[#eceef2]">
                  Real-Time Mastering Chain (Web Audio API)
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {Object.entries(DSP_PRESETS).map(([name, preset]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setDsp(prev => ({ ...prev, ...preset }));
                      setActivePreset(name);
                    }}
                    className={`rounded-[2px] border px-2.5 py-1 text-[11px] cursor-pointer ${
                      activePreset === name
                        ? "border-[#e0a130] bg-[#211c12] text-[#f0b94e]"
                        : "border-[#262b34] bg-[#15181e] text-[#9aa2b1] hover:text-white"
                    }`}
                  >
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDsp(DEFAULT_DSP);
                    setActivePreset("Custom");
                  }}
                  className="rounded-[2px] border border-[#2c323e] bg-[#16191e] p-1 text-[#9aa2b1] hover:text-white cursor-pointer"
                  title="Reset chain"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Module 1: 3-Band EQ & Hum Filter */}
              <div className="rounded-[3px] border border-[#222730] bg-[#14171c] p-3.5 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#e0a130]">
                  01 · FILTER & 3-BAND EQ
                </div>
                {[
                  { key: "highPassHz" as const, label: "High-Pass / Hum Cut", min: 20, max: 240, unit: " Hz" },
                  { key: "eqLowDb" as const, label: "Low Shelf (100 Hz)", min: -12, max: 12, unit: " dB" },
                  { key: "eqMidDb" as const, label: "Vocal Presence (1.2 kHz)", min: -12, max: 12, unit: " dB" },
                  { key: "eqHighDb" as const, label: "Air / High Shelf (8 kHz)", min: -12, max: 12, unit: " dB" }
                ].map(item => (
                  <label key={item.key} className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#9aa2b1]">{item.label}</span>
                      <span className="font-mono text-[#eceef2]">
                        {dsp[item.key]}
                        {item.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={item.key === "highPassHz" ? 5 : 0.5}
                      value={dsp[item.key]}
                      onChange={e => {
                        setActivePreset("Custom");
                        setDsp(prev => ({ ...prev, bypass: false, [item.key]: Number(e.target.value) }));
                      }}
                      className="studio-slider w-full"
                    />
                  </label>
                ))}
              </div>

              {/* Module 2: Dynamics Compressor */}
              <div className="rounded-[3px] border border-[#222730] bg-[#14171c] p-3.5 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#3fc194]">
                  02 · DYNAMICS COMPRESSOR
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#9aa2b1]">Threshold</span>
                    <span className="font-mono text-[#eceef2]">{dsp.compThreshold} dB</span>
                  </div>
                  <input
                    type="range"
                    min={-48}
                    max={0}
                    step={1}
                    value={dsp.compThreshold}
                    onChange={e =>
                      setDsp(prev => ({ ...prev, bypass: false, compThreshold: Number(e.target.value) }))
                    }
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#9aa2b1]">Compression Ratio</span>
                    <span className="font-mono text-[#eceef2]">{dsp.compRatio}:1</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={dsp.compRatio}
                    onChange={e =>
                      setDsp(prev => ({ ...prev, bypass: false, compRatio: Number(e.target.value) }))
                    }
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#9aa2b1]">Makeup Output Gain</span>
                    <span className="font-mono text-[#eceef2]">
                      {dsp.gainDb > 0 ? "+" : ""}
                      {dsp.gainDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={dsp.gainDb}
                    onChange={e =>
                      setDsp(prev => ({ ...prev, bypass: false, gainDb: Number(e.target.value) }))
                    }
                    className="studio-slider w-full"
                  />
                </label>
              </div>

              {/* Module 3: Stereo & Fades */}
              <div className="rounded-[3px] border border-[#222730] bg-[#14171c] p-3.5 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#5e96cc]">
                  03 · STEREO STAGE & FADES
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#9aa2b1]">Stereo Pan</span>
                    <span className="font-mono text-[#eceef2]">
                      {dsp.pan === 0
                        ? "Center"
                        : dsp.pan < 0
                          ? `L ${Math.round(Math.abs(dsp.pan) * 100)}%`
                          : `R ${Math.round(dsp.pan * 100)}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={dsp.pan}
                    onChange={e => setDsp(prev => ({ ...prev, pan: Number(e.target.value) }))}
                    className="studio-slider w-full"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] text-[#8d96a5]">FADE IN (sec)</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.2}
                      value={dsp.fadeIn}
                      onChange={e => setDsp(prev => ({ ...prev, fadeIn: Number(e.target.value) }))}
                      className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11.5px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] text-[#8d96a5]">FADE OUT (sec)</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.2}
                      value={dsp.fadeOut}
                      onChange={e => setDsp(prev => ({ ...prev, fadeOut: Number(e.target.value) }))}
                      className="h-8 w-full rounded-[2px] border border-[#2c323e] bg-[#0a0b0d] px-2 font-mono text-[11.5px]"
                    />
                  </label>
                </div>

                <label className="flex items-center justify-between rounded-[2px] border border-[#262b34] bg-[#0f1115] px-3 py-2 text-[11.5px]">
                  <span className="text-[#b8bfcc]">Bypass All Processing</span>
                  <input
                    type="checkbox"
                    checked={dsp.bypass}
                    onChange={e => setDsp(prev => ({ ...prev, bypass: e.target.checked }))}
                    className="accent-[#e0a130]"
                  />
                </label>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
