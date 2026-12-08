"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Download,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Square,
  UploadCloud,
  Wand2
} from "lucide-react";
import { formatDuration, formatTimecode } from "@/lib/timecode";
import {
  applyPitchCorrectionOffline,
  detectPitchAutocorrelation,
  hzToMidi,
  midiToNoteName,
  NOTE_NAMES,
  type ScaleType
} from "@/lib/pitch-dsp";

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
  deEsserDb: number; // 0 to -12 dB at 6.5 kHz
  compThreshold: number;
  compRatio: number;
  limiterEnabled: boolean;
  reverbWet: number; // 0 to 0.6
  delayMs: number; // 0 to 450 ms
  delayMix: number; // 0 to 0.5
  pitchRate: number; // 0.75 to 1.25
  gainDb: number;
  pan: number;
  fadeIn: number;
  fadeOut: number;
  trimStart: number;
  trimEnd: number;
  musicVolume: number;
  musicDuck: boolean;
};

const DEFAULT_DSP: DspSettings = {
  bypass: false,
  highPassHz: 80,
  eqLowDb: 0,
  eqMidDb: 0,
  eqHighDb: 0,
  deEsserDb: 0,
  compThreshold: -18,
  compRatio: 3,
  limiterEnabled: true,
  reverbWet: 0,
  delayMs: 0,
  delayMix: 0,
  pitchRate: 1,
  gainDb: 0,
  pan: 0,
  fadeIn: 0,
  fadeOut: 0,
  trimStart: 0,
  trimEnd: 0,
  musicVolume: 0.25,
  musicDuck: true
};

const DSP_PRESETS: Record<string, Partial<DspSettings>> = {
  "Broadcast Voice": {
    bypass: false,
    highPassHz: 95,
    eqLowDb: -1.5,
    eqMidDb: 2.5,
    eqHighDb: 2.0,
    deEsserDb: -4,
    compThreshold: -20,
    compRatio: 4,
    limiterEnabled: true,
    reverbWet: 0.05,
    gainDb: 2.5
  },
  "Podcast Warmth": {
    bypass: false,
    highPassHz: 75,
    eqLowDb: 2.5,
    eqMidDb: 1.0,
    eqHighDb: 1.5,
    deEsserDb: -3,
    compThreshold: -18,
    compRatio: 3.5,
    limiterEnabled: true,
    reverbWet: 0,
    gainDb: 2.0
  },
  "De-Hum & Clean": {
    bypass: false,
    highPassHz: 140,
    eqLowDb: -3.0,
    eqMidDb: 1.5,
    eqHighDb: 0.5,
    deEsserDb: -5,
    compThreshold: -16,
    compRatio: 2.5,
    limiterEnabled: true,
    reverbWet: 0,
    gainDb: 1.0
  },
  "Room Reverb": {
    bypass: false,
    highPassHz: 85,
    eqLowDb: 0,
    eqMidDb: 1,
    eqHighDb: 1.5,
    reverbWet: 0.28,
    delayMs: 120,
    delayMix: 0.12,
    limiterEnabled: true
  },
  "Flat Bypass": { ...DEFAULT_DSP, bypass: true }
};

function createImpulseResponse(ctx: BaseAudioContext, durationSec = 1.4, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const blockAlign = numChannels * 2;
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
  view.setUint16(20, 1, true);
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
  const spectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const localFileRef = useRef<HTMLInputElement>(null);
  const musicFileRef = useRef<HTMLInputElement>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const originalBufferRef = useRef<AudioBuffer | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const musicNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const nodesRef = useRef<{
    hp: BiquadFilterNode;
    low: BiquadFilterNode;
    mid: BiquadFilterNode;
    high: BiquadFilterNode;
    deEss: BiquadFilterNode;
    comp: DynamicsCompressorNode;
    limiter: DynamicsCompressorNode;
    dryGain: GainNode;
    wetGain: GainNode;
    delayNode: DelayNode;
    delayWet: GainNode;
    gain: GainNode;
    pan: StereoPannerNode;
    musicGain: GainNode | null;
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
  const [musicBuffer, setMusicBuffer] = useState<AudioBuffer | null>(null);
  const [musicName, setMusicName] = useState<string>("");
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [dsp, setDsp] = useState<DspSettings>(DEFAULT_DSP);
  const [activePreset, setActivePreset] = useState("Custom");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [meterDb, setMeterDb] = useState(-60);
  const [peakDb, setPeakDb] = useState(-60);
  const [bouncing, setBouncing] = useState(false);

  // Live Mic Recording & Vocal Pitch Correction (Auto-Tune)
  const [recordingMic, setRecordingMic] = useState(false);
  const [detectedNote, setDetectedNote] = useState<string>("—");
  const [tuneKey, setTuneKey] = useState<number>(0); // 0 = C
  const [tuneScale, setTuneScale] = useState<ScaleType>("major");
  const [tuneStrength, setTuneStrength] = useState<number>(80);
  const [tuneSpeed, setTuneSpeed] = useState<number>(40);
  const [tuningBusy, setTuningBusy] = useState(false);
  const [tuneReport, setTuneReport] = useState("");

  const duration = audioBuffer?.duration ?? 0;

  const drawWaveform = (buf: AudioBuffer | null, playheadSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.fillStyle = "#080808";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#1f1f1f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    if (!buf) return;
    const data = buf.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / width));
    const amp = height / 2 - 8;

    ctx.fillStyle = "#48967d";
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

    // Trim region shade
    if (buf.duration > 0) {
      const startPx = (dsp.trimStart / buf.duration) * width;
      const endPx = ((dsp.trimEnd > dsp.trimStart ? dsp.trimEnd : buf.duration) / buf.duration) * width;
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      if (startPx > 0) ctx.fillRect(0, 0, startPx, height);
      if (endPx < width) ctx.fillRect(endPx, 0, width - endPx, height);

      const px = Math.min(width - 1, Math.max(0, (playheadSec / buf.duration) * width));
      ctx.fillStyle = "#e5484d";
      ctx.fillRect(px, 0, 2, height);
    }
  };

  useEffect(() => {
    drawWaveform(audioBuffer, currentTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBuffer, currentTime, dsp.trimStart, dsp.trimEnd]);

  const stopPlayback = () => {
    for (const ref of [sourceNodeRef, musicNodeRef]) {
      if (ref.current) {
        try {
          ref.current.stop();
          ref.current.disconnect();
        } catch {
          // ignore
        }
        ref.current = null;
      }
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

  async function decodeArrayBuffer(ab: ArrayBuffer, name: string, asMusic = false) {
    if (!asMusic) stopPlayback();
    setLoadingAudio(true);
    setErrorMsg("");
    try {
      const ctx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = ctx;
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      if (asMusic) {
        setMusicBuffer(decoded);
        setMusicName(name);
      } else {
        originalBufferRef.current = decoded;
        setAudioBuffer(decoded);
        setLoadedName(name);
        setTuneReport("");
        setDsp(prev => ({ ...prev, trimStart: 0, trimEnd: Number(decoded.duration.toFixed(2)) }));
        offsetRef.current = 0;
        setCurrentTime(0);
        setPeakDb(-60);
      }
    } catch {
      setErrorMsg("Could not decode audio stream. Try WAV, MP3, AAC or MP4.");
    } finally {
      setLoadingAudio(false);
    }
  }

  async function toggleMicRecording() {
    if (recordingMic) {
      mediaRecRef.current?.stop();
      micStreamRef.current?.getTracks().forEach(t => t.stop());
      micStreamRef.current = null;
      setRecordingMic(false);
      return;
    }
    setErrorMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      micStreamRef.current = stream;
      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = async () => {
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        const ab = await blob.arrayBuffer();
        await decodeArrayBuffer(ab, `Mic_Recording_${new Date().toLocaleTimeString().replace(/[: ]/g, "-")}.webm`, false);
      };
      mediaRecRef.current = rec;
      rec.start();
      setRecordingMic(true);
    } catch (err) {
      setErrorMsg(
        `Microphone access denied or unavailable: ${err instanceof Error ? err.message : "Permission required"}`
      );
    }
  }

  function applyVocalAutoTune() {
    const sourceBuf = originalBufferRef.current ?? audioBuffer;
    if (!sourceBuf) return;
    stopPlayback();
    setTuningBusy(true);
    setErrorMsg("");
    try {
      const ctx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = ctx;
      const res = applyPitchCorrectionOffline(ctx, sourceBuf, {
        rootKey: tuneKey,
        scale: tuneScale,
        strength: tuneStrength / 100,
        retuneSpeed: tuneSpeed / 100
      });
      setAudioBuffer(res.buffer);
      setTuneReport(
        `Pitch corrected ${res.correctedFrames} of ${res.totalVoicedFrames} voiced frames to ${NOTE_NAMES[tuneKey]} ${tuneScale}.`
      );
    } catch (err) {
      setErrorMsg(`Pitch correction failed: ${err instanceof Error ? err.message : "DSP error"}`);
    } finally {
      setTuningBusy(false);
    }
  }

  function revertOriginalAudio() {
    if (!originalBufferRef.current) return;
    stopPlayback();
    setAudioBuffer(originalBufferRef.current);
    setTuneReport("Reverted to original untouched recording.");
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
      setErrorMsg(`Failed to load audio: ${err instanceof Error ? err.message : "Error"}`);
    }
  }

  // Live real-time DSP parameter updates
  useEffect(() => {
    const n = nodesRef.current;
    const ctx = audioCtxRef.current;
    if (!n || !ctx) return;
    const now = ctx.currentTime;
    const b = dsp.bypass;
    n.hp.frequency.setTargetAtTime(b ? 10 : dsp.highPassHz, now, 0.02);
    n.low.gain.setTargetAtTime(b ? 0 : dsp.eqLowDb, now, 0.02);
    n.mid.gain.setTargetAtTime(b ? 0 : dsp.eqMidDb, now, 0.02);
    n.high.gain.setTargetAtTime(b ? 0 : dsp.eqHighDb, now, 0.02);
    n.deEss.gain.setTargetAtTime(b ? 0 : dsp.deEsserDb, now, 0.02);
    n.comp.threshold.setTargetAtTime(b ? 0 : dsp.compThreshold, now, 0.02);
    n.comp.ratio.setTargetAtTime(b ? 1 : dsp.compRatio, now, 0.02);
    n.limiter.threshold.setTargetAtTime(!b && dsp.limiterEnabled ? -1 : 0, now, 0.02);
    n.limiter.ratio.setTargetAtTime(!b && dsp.limiterEnabled ? 20 : 1, now, 0.02);
    n.wetGain.gain.setTargetAtTime(b ? 0 : dsp.reverbWet, now, 0.02);
    n.dryGain.gain.setTargetAtTime(b ? 1 : Math.max(0.4, 1 - dsp.reverbWet * 0.5), now, 0.02);
    n.delayNode.delayTime.setTargetAtTime(b ? 0 : dsp.delayMs / 1000, now, 0.02);
    n.delayWet.gain.setTargetAtTime(b || dsp.delayMs === 0 ? 0 : dsp.delayMix, now, 0.02);
    n.gain.gain.setTargetAtTime(b ? 1 : Math.pow(10, dsp.gainDb / 20), now, 0.02);
    n.pan.pan.setTargetAtTime(b ? 0 : dsp.pan, now, 0.02);
    if (n.musicGain) {
      n.musicGain.gain.setTargetAtTime(
        dsp.musicDuck ? dsp.musicVolume * 0.35 : dsp.musicVolume,
        now,
        0.02
      );
    }
    if (sourceNodeRef.current) {
      sourceNodeRef.current.playbackRate.setTargetAtTime(dsp.pitchRate, now, 0.02);
    }
  }, [dsp]);

  function startPlayback(fromSec = offsetRef.current) {
    if (!audioBuffer) return;
    stopPlayback();
    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === "suspended") void ctx.resume();

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = dsp.pitchRate;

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

    const deEss = ctx.createBiquadFilter();
    deEss.type = "peaking";
    deEss.frequency.value = 6500;
    deEss.Q.value = 4.5;
    deEss.gain.value = dsp.bypass ? 0 : dsp.deEsserDb;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = dsp.bypass ? 0 : dsp.compThreshold;
    comp.ratio.value = dsp.bypass ? 1 : dsp.compRatio;
    comp.attack.value = 0.008;
    comp.release.value = 0.15;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = !dsp.bypass && dsp.limiterEnabled ? -1 : 0;
    limiter.ratio.value = !dsp.bypass && dsp.limiterEnabled ? 20 : 1;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.05;

    // Parallel Reverb + Stereo Delay bus
    const dryGain = ctx.createGain();
    dryGain.gain.value = dsp.bypass ? 1 : Math.max(0.4, 1 - dsp.reverbWet * 0.5);

    const convolver = ctx.createConvolver();
    convolver.buffer = createImpulseResponse(ctx);
    const wetGain = ctx.createGain();
    wetGain.gain.value = dsp.bypass ? 0 : dsp.reverbWet;

    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = dsp.bypass ? 0 : dsp.delayMs / 1000;
    const delayWet = ctx.createGain();
    delayWet.gain.value = dsp.bypass || dsp.delayMs === 0 ? 0 : dsp.delayMix;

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
      .connect(deEss)
      .connect(comp)
      .connect(limiter);

    limiter.connect(dryGain).connect(gain);
    limiter.connect(convolver).connect(wetGain).connect(gain);
    limiter.connect(delayNode).connect(delayWet).connect(gain);
    gain.connect(pan).connect(analyser).connect(ctx.destination);

    let musicGain: GainNode | null = null;
    if (musicBuffer) {
      const mSrc = ctx.createBufferSource();
      mSrc.buffer = musicBuffer;
      mSrc.loop = true;
      musicGain = ctx.createGain();
      musicGain.gain.value = dsp.musicDuck ? dsp.musicVolume * 0.35 : dsp.musicVolume;
      mSrc.connect(musicGain).connect(analyser);
      mSrc.start(0);
      musicNodeRef.current = mSrc;
    }

    nodesRef.current = {
      hp,
      low,
      mid,
      high,
      deEss,
      comp,
      limiter,
      dryGain,
      wetGain,
      delayNode,
      delayWet,
      gain,
      pan,
      musicGain,
      analyser
    };
    sourceNodeRef.current = source;

    const effectiveEnd = dsp.trimEnd > dsp.trimStart ? dsp.trimEnd : audioBuffer.duration;
    const startOffset = Math.max(dsp.trimStart, Math.min(effectiveEnd - 0.05, fromSec));
    playStartedAtRef.current = ctx.currentTime - startOffset;
    source.start(0, startOffset, Math.max(0.1, effectiveEnd - startOffset));
    setPlaying(true);

    const timeData = new Float32Array(analyser.fftSize);
    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      const elapsed = ctx.currentTime - playStartedAtRef.current;
      if (elapsed >= effectiveEnd) {
        offsetRef.current = dsp.trimStart;
        setCurrentTime(dsp.trimStart);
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

      // Live vocal pitch readout
      const f0 = detectPitchAutocorrelation(timeData, ctx.sampleRate);
      if (f0) {
        const midi = hzToMidi(f0);
        const cents = Math.round((midi - Math.round(midi)) * 100);
        setDetectedNote(`${midiToNoteName(midi)} (${cents >= 0 ? "+" : ""}${cents}¢)`);
      }

      // Real-time Frequency Spectrum canvas
      const specCanvas = spectrumCanvasRef.current;
      if (specCanvas) {
        const sCtx = specCanvas.getContext("2d");
        if (sCtx) {
          analyser.getByteFrequencyData(freqData);
          const sw = specCanvas.width;
          const sh = specCanvas.height;
          sCtx.fillStyle = "#080808";
          sCtx.fillRect(0, 0, sw, sh);
          const bars = 48;
          const step = Math.max(1, Math.floor((freqData.length * 0.65) / bars));
          const barW = sw / bars;
          for (let b = 0; b < bars; b++) {
            const val = freqData[b * step] / 255;
            const bh = Math.max(2, val * (sh - 4));
            sCtx.fillStyle = val > 0.85 ? "#e5484d" : "#a1a1a1";
            sCtx.fillRect(b * barW + 1, sh - bh, Math.max(1, barW - 2), bh);
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }

  async function bounceMasterWav() {
    if (!audioBuffer) return;
    setBouncing(true);
    try {
      const effectiveEnd = dsp.trimEnd > dsp.trimStart ? dsp.trimEnd : audioBuffer.duration;
      const outDuration = Math.max(0.2, (effectiveEnd - dsp.trimStart) / dsp.pitchRate);
      const offline = new OfflineAudioContext(
        audioBuffer.numberOfChannels,
        Math.ceil(outDuration * audioBuffer.sampleRate),
        audioBuffer.sampleRate
      );
      const src = offline.createBufferSource();
      src.buffer = audioBuffer;
      src.playbackRate.value = dsp.pitchRate;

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

      const deEss = offline.createBiquadFilter();
      deEss.type = "peaking";
      deEss.frequency.value = 6500;
      deEss.Q.value = 4.5;
      deEss.gain.value = dsp.bypass ? 0 : dsp.deEsserDb;

      const comp = offline.createDynamicsCompressor();
      comp.threshold.value = dsp.bypass ? 0 : dsp.compThreshold;
      comp.ratio.value = dsp.bypass ? 1 : dsp.compRatio;

      const limiter = offline.createDynamicsCompressor();
      limiter.threshold.value = !dsp.bypass && dsp.limiterEnabled ? -1 : 0;
      limiter.ratio.value = !dsp.bypass && dsp.limiterEnabled ? 20 : 1;

      const dryGain = offline.createGain();
      dryGain.gain.value = dsp.bypass ? 1 : Math.max(0.4, 1 - dsp.reverbWet * 0.5);
      const conv = offline.createConvolver();
      conv.buffer = createImpulseResponse(offline);
      const wetGain = offline.createGain();
      wetGain.gain.value = dsp.bypass ? 0 : dsp.reverbWet;

      const gain = offline.createGain();
      const targetGain = dsp.bypass ? 1 : Math.pow(10, dsp.gainDb / 20);
      gain.gain.setValueAtTime(targetGain, 0);
      if (dsp.fadeIn > 0) {
        gain.gain.setValueAtTime(0.0001, 0);
        gain.gain.linearRampToValueAtTime(targetGain, Math.min(dsp.fadeIn, outDuration));
      }
      if (dsp.fadeOut > 0) {
        const outStart = Math.max(0, outDuration - dsp.fadeOut);
        gain.gain.setValueAtTime(targetGain, outStart);
        gain.gain.linearRampToValueAtTime(0.0001, outDuration);
      }

      src.connect(hp).connect(low).connect(mid).connect(high).connect(deEss).connect(comp).connect(limiter);
      limiter.connect(dryGain).connect(gain);
      limiter.connect(conv).connect(wetGain).connect(gain);
      gain.connect(offline.destination);
      src.start(0, dsp.trimStart, effectiveEnd - dsp.trimStart);

      if (musicBuffer) {
        const mSrc = offline.createBufferSource();
        mSrc.buffer = musicBuffer;
        mSrc.loop = true;
        const mGain = offline.createGain();
        mGain.gain.value = dsp.musicDuck ? dsp.musicVolume * 0.35 : dsp.musicVolume;
        mSrc.connect(mGain).connect(offline.destination);
        mSrc.start(0);
      }

      const rendered = await offline.startRendering();
      const wavBlob = encodeWav(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(loadedName || "drix_master").replace(/\.[^.]+$/, "")}_mastered.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(`WAV export failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setBouncing(false);
    }
  }

  const meterPercent = Math.max(0, Math.min(100, ((meterDb + 60) / 60) * 100));

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {errorMsg && (
        <div className="rounded-lg border border-[#4a2020] bg-[#1a1010] px-4 py-2.5 text-[12.5px] text-[#f0a5a5]">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[270px_minmax(0,1fr)]">
        {/* Left: Track & Music Rack */}
        <aside className="rounded-xl border border-[#222222] bg-[#121212] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1f1f1f] pb-2.5">
            <span className="text-[12.5px] font-medium text-white">Audio sources</span>
            <button
              type="button"
              onClick={() => localFileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded border border-[#2c2c2c] bg-[#181818] px-2 py-1 text-[11px] text-[#e6e6e6] hover:border-[#444444] cursor-pointer"
            >
              <UploadCloud className="h-3 w-3" /> Local
            </button>
            <input
              ref={localFileRef}
              type="file"
              accept="audio/*,video/mp4,video/webm"
              className="hidden"
              onChange={async e => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) await decodeArrayBuffer(await f.arrayBuffer(), f.name, false);
              }}
            />
          </div>

          <div className="space-y-1.5 max-h-[320px] overflow-y-auto">
            {assets.length > 0 ? (
              assets.map(asset => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => void loadStudioAsset(asset)}
                  className={`flex w-full items-center gap-2.5 rounded-md border p-2.5 text-left transition-colors cursor-pointer ${
                    selectedId === asset.id
                      ? "border-[#f2f2f2] bg-[#1e1e1e] text-white"
                      : "border-[#222222] bg-[#161616] text-[#b5b5b5] hover:border-[#363636]"
                  }`}
                >
                  <AudioLines className="h-4 w-4 shrink-0 text-[#8a8a8a]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-medium">{asset.name}</div>
                    <div className="font-mono text-[10px] text-[#707070]">{asset.projectName}</div>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-md border border-dashed border-[#2a2a2a] bg-[#0e0e0e] p-4 text-center text-[11.5px] text-[#7a7a7a]">
                Load a local audio file above or upload media in Media Library.
              </div>
            )}
          </div>

          {/* Background Music Layer */}
          <div className="space-y-2.5 border-t border-[#1f1f1f] pt-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white">
                <Music className="h-3.5 w-3.5 text-[#8a8a8a]" /> Music bed
              </span>
              <button
                type="button"
                onClick={() => musicFileRef.current?.click()}
                className="rounded border border-[#2c2c2c] bg-[#181818] px-2 py-0.5 text-[11px] text-[#d4d4d4] hover:text-white cursor-pointer"
              >
                Load track
              </button>
              <input
                ref={musicFileRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={async e => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) await decodeArrayBuffer(await f.arrayBuffer(), f.name, true);
                }}
              />
            </div>

            {musicBuffer ? (
              <div className="space-y-2 rounded-md border border-[#242424] bg-[#161616] p-2.5 text-[11.5px]">
                <div className="truncate font-medium text-white">{musicName}</div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-[#8a8a8a]">
                    <span>Bed volume</span>
                    <span className="font-mono">{Math.round(dsp.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(dsp.musicVolume * 100)}
                    onChange={e => setDsp(p => ({ ...p, musicVolume: Number(e.target.value) / 100 }))}
                    className="studio-slider w-full"
                  />
                </label>
                <label className="flex items-center justify-between text-[11px] text-[#b0b0b0]">
                  <span>Auto-duck under voice</span>
                  <input
                    type="checkbox"
                    checked={dsp.musicDuck}
                    onChange={e => setDsp(p => ({ ...p, musicDuck: e.target.checked }))}
                    className="accent-white"
                  />
                </label>
              </div>
            ) : (
              <p className="text-[11px] text-[#707070]">
                Layer background music into your real-time mix and WAV bounce.
              </p>
            )}
          </div>
        </aside>

        {/* Right: Waveform + Expanded Mastering Rack */}
        <div className="space-y-5">
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11.5px] text-[#8a8a8a]">Waveform & 48 kHz mastering</div>
                <div className="mt-0.5 text-[14px] font-medium text-white">
                  {loadingAudio
                    ? "Decoding PCM stream…"
                    : loadedName || "Select a project track or load a local file"}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleMicRecording()}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[12px] font-medium cursor-pointer ${
                    recordingMic
                      ? "border-[#e5484d] bg-[#2a1213] text-[#f49ea1]"
                      : "border-[#2c2c2c] bg-[#181818] text-[#e6e6e6] hover:border-[#4a4a4a]"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  {recordingMic ? "Stop mic rec" : "Record mic"}
                </button>
                <button
                  type="button"
                  disabled={!audioBuffer || bouncing}
                  onClick={() => void bounceMasterWav()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#f2f2f2] px-3.5 text-[12px] font-medium text-[#0a0a0a] hover:bg-white disabled:opacity-35 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {bouncing ? "Rendering WAV…" : "Export 48 kHz WAV"}
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-[1.6fr_0.8fr]">
              <div className="overflow-hidden rounded-lg border border-[#242424] bg-[#080808]">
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
                  className="block h-[150px] w-full cursor-ew-resize"
                />
              </div>
              <div className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#242424] bg-[#080808] p-2.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#7a7a7a]">
                  <span>SPECTRUM RTA</span>
                  <span className="text-white">PITCH: {detectedNote}</span>
                </div>
                <canvas
                  ref={spectrumCanvasRef}
                  width={320}
                  height={112}
                  className="mt-1.5 block h-[112px] w-full"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[#1f1f1f] pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!audioBuffer}
                  onClick={() => (playing ? stopPlayback() : startPlayback(offsetRef.current))}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#f2f2f2] px-3.5 text-[12px] font-medium text-[#0a0a0a] hover:bg-white disabled:opacity-35 cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  {playing ? "Pause" : "Play Live DSP"}
                </button>
                <button
                  type="button"
                  disabled={!audioBuffer}
                  onClick={() => {
                    stopPlayback();
                    offsetRef.current = dsp.trimStart;
                    setCurrentTime(dsp.trimStart);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2c2c2c] bg-[#181818] text-[#b5b5b5] hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
                <span className="ml-2 font-mono text-[12px] text-white">
                  {formatTimecode(currentTime, 30)}{" "}
                  <span className="text-[#6e6e6e]">/ {formatDuration(duration)}</span>
                </span>
              </div>

              <div className="flex min-w-[260px] max-w-md flex-1 items-center gap-3">
                <span className="font-mono text-[10px] text-[#8a8a8a]">RMS</span>
                <div className="relative h-2.5 flex-1 overflow-hidden rounded bg-[#0b0b0b] border border-[#242424]">
                  <div
                    className={`h-full transition-all duration-75 ${
                      meterDb > -3 ? "bg-[#e5484d]" : meterDb > -12 ? "bg-[#d4d4d4]" : "bg-[#30a46c]"
                    }`}
                    style={{ width: `${meterPercent}%` }}
                  />
                </div>
                <span className="w-20 text-right font-mono text-[11px] text-[#dedede]">
                  {meterDb <= -59 ? "-∞ dB" : `${meterDb.toFixed(1)} dB`}
                </span>
                <span className="font-mono text-[10px] text-[#707070]">
                  PK {peakDb <= -59 ? "—" : `${peakDb.toFixed(1)}`}
                </span>
              </div>
            </div>
          </section>

          {/* Vocal Pitch Correction (Auto-Tune DSP) Rack */}
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f1f1f] pb-3">
              <div className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-[#a1a1a1]" />
                <div>
                  <h2 className="text-[13.5px] font-medium text-white">
                    Vocal pitch correction (Auto-Tune DSP)
                  </h2>
                  <p className="text-[11px] text-[#7a7a7a]">
                    Autocorrelation pitch detection & Hann-windowed scale quantization (non-destructive)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {originalBufferRef.current && (
                  <button
                    type="button"
                    onClick={revertOriginalAudio}
                    className="h-8 rounded-md border border-[#2c2c2c] bg-[#181818] px-3 text-[11.5px] text-[#cccccc] hover:text-white cursor-pointer"
                  >
                    Revert original
                  </button>
                )}
                <button
                  type="button"
                  disabled={!audioBuffer || tuningBusy}
                  onClick={applyVocalAutoTune}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#f2f2f2] px-3.5 text-[12px] font-medium text-[#0a0a0a] hover:bg-white disabled:opacity-35 cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  {tuningBusy ? "Processing…" : "Apply pitch correction"}
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1">
                <span className="text-[11.5px] text-[#8a8a8a]">Musical key</span>
                <select
                  value={tuneKey}
                  onChange={e => setTuneKey(Number(e.target.value))}
                  className="h-8 w-full rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 font-mono text-[12px] text-white"
                >
                  {NOTE_NAMES.map((note, idx) => (
                    <option key={note} value={idx}>
                      {note}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11.5px] text-[#8a8a8a]">Scale</span>
                <select
                  value={tuneScale}
                  onChange={e => setTuneScale(e.target.value as ScaleType)}
                  className="h-8 w-full rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 text-[12px] text-white"
                >
                  <option value="chromatic">Chromatic (All 12)</option>
                  <option value="major">Major</option>
                  <option value="minor">Natural Minor</option>
                  <option value="pentatonic">Pentatonic</option>
                </select>
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[#8a8a8a]">Correction strength</span>
                  <span className="font-mono text-[#e6e6e6]">{tuneStrength}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={tuneStrength}
                  onChange={e => setTuneStrength(Number(e.target.value))}
                  className="studio-slider mt-2 w-full"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[#8a8a8a]">Retune speed</span>
                  <span className="font-mono text-[#e6e6e6]">
                    {tuneSpeed >= 80 ? "Robotic" : tuneSpeed >= 40 ? "Modern" : "Natural"} ({tuneSpeed}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={tuneSpeed}
                  onChange={e => setTuneSpeed(Number(e.target.value))}
                  className="studio-slider mt-2 w-full"
                />
              </label>
            </div>

            {tuneReport && (
              <div className="rounded-md border border-[#1f4230] bg-[#0e1f16] px-3 py-2 text-[12px] text-[#8fd9b2]">
                {tuneReport}
              </div>
            )}
          </section>

          {/* 4-Module Mastering Rack */}
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f1f1f] pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#a1a1a1]" />
                <h2 className="text-[13.5px] font-medium text-white">Mastering rack</h2>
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
                    className={`rounded border px-2.5 py-1 text-[11px] cursor-pointer ${
                      activePreset === name
                        ? "border-[#f2f2f2] bg-[#242424] text-white"
                        : "border-[#252525] bg-[#171717] text-[#9a9a9a] hover:text-white"
                    }`}
                  >
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDsp(prev => ({
                      ...DEFAULT_DSP,
                      trimStart: prev.trimStart,
                      trimEnd: prev.trimEnd
                    }));
                    setActivePreset("Custom");
                  }}
                  className="rounded border border-[#2c2c2c] bg-[#181818] p-1 text-[#9a9a9a] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {/* EQ & De-Esser */}
              <div className="rounded-lg border border-[#222222] bg-[#161616] p-3.5 space-y-3">
                <div className="text-[12px] font-medium text-white">EQ & de-esser</div>
                {[
                  { key: "highPassHz" as const, label: "High-pass hum cut", min: 20, max: 240, unit: " Hz", step: 5 },
                  { key: "eqLowDb" as const, label: "Low (100 Hz)", min: -12, max: 12, unit: " dB", step: 0.5 },
                  { key: "eqMidDb" as const, label: "Presence (1.2 kHz)", min: -12, max: 12, unit: " dB", step: 0.5 },
                  { key: "eqHighDb" as const, label: "Air (8 kHz)", min: -12, max: 12, unit: " dB", step: 0.5 },
                  { key: "deEsserDb" as const, label: "De-esser (6.5 kHz)", min: -12, max: 0, unit: " dB", step: 0.5 }
                ].map(item => (
                  <label key={item.key} className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#8a8a8a]">{item.label}</span>
                      <span className="font-mono text-[#e6e6e6]">
                        {dsp[item.key]}
                        {item.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={item.step}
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

              {/* Compressor & Limiter */}
              <div className="rounded-lg border border-[#222222] bg-[#161616] p-3.5 space-y-3">
                <div className="text-[12px] font-medium text-white">Dynamics & limiter</div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#8a8a8a]">Threshold</span>
                    <span className="font-mono text-[#e6e6e6]">{dsp.compThreshold} dB</span>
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
                    <span className="text-[#8a8a8a]">Ratio</span>
                    <span className="font-mono text-[#e6e6e6]">{dsp.compRatio}:1</span>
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
                    <span className="text-[#8a8a8a]">Output gain</span>
                    <span className="font-mono text-[#e6e6e6]">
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

                <label className="flex items-center justify-between rounded border border-[#242424] bg-[#111111] px-2.5 py-2 text-[11.5px]">
                  <span className="text-[#b5b5b5]">Brickwall limiter (-1 dB)</span>
                  <input
                    type="checkbox"
                    checked={dsp.limiterEnabled}
                    onChange={e => setDsp(prev => ({ ...prev, limiterEnabled: e.target.checked }))}
                    className="accent-white"
                  />
                </label>
              </div>

              {/* Reverb, Delay & Pitch */}
              <div className="rounded-lg border border-[#222222] bg-[#161616] p-3.5 space-y-3">
                <div className="text-[12px] font-medium text-white">Space & effects</div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#8a8a8a]">Studio reverb</span>
                    <span className="font-mono text-[#e6e6e6]">{Math.round(dsp.reverbWet * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={2}
                    value={Math.round(dsp.reverbWet * 100)}
                    onChange={e =>
                      setDsp(prev => ({ ...prev, bypass: false, reverbWet: Number(e.target.value) / 100 }))
                    }
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#8a8a8a]">Delay time</span>
                    <span className="font-mono text-[#e6e6e6]">{dsp.delayMs} ms</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={450}
                    step={10}
                    value={dsp.delayMs}
                    onChange={e =>
                      setDsp(prev => ({ ...prev, bypass: false, delayMs: Number(e.target.value) }))
                    }
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#8a8a8a]">Delay mix</span>
                    <span className="font-mono text-[#e6e6e6]">{Math.round(dsp.delayMix * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={2}
                    value={Math.round(dsp.delayMix * 100)}
                    onChange={e =>
                      setDsp(prev => ({ ...prev, bypass: false, delayMix: Number(e.target.value) / 100 }))
                    }
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#8a8a8a]">Pitch / speed</span>
                    <span className="font-mono text-[#e6e6e6]">{dsp.pitchRate.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.25}
                    step={0.05}
                    value={dsp.pitchRate}
                    onChange={e => setDsp(prev => ({ ...prev, pitchRate: Number(e.target.value) }))}
                    className="studio-slider w-full"
                  />
                </label>
              </div>

              {/* Trim, Pan & Fades */}
              <div className="rounded-lg border border-[#222222] bg-[#161616] p-3.5 space-y-3">
                <div className="text-[12px] font-medium text-white">Trim, pan & fades</div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#8a8a8a]">Stereo pan</span>
                    <span className="font-mono text-[#e6e6e6]">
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

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-[#8a8a8a]">Trim In (s)</span>
                    <input
                      type="number"
                      min={0}
                      max={duration || undefined}
                      step={0.2}
                      value={dsp.trimStart}
                      onChange={e => setDsp(prev => ({ ...prev, trimStart: Number(e.target.value) }))}
                      className="h-7 w-full rounded border border-[#2c2c2c] bg-[#0b0b0b] px-2 font-mono text-[11px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-[#8a8a8a]">Trim Out (s)</span>
                    <input
                      type="number"
                      min={dsp.trimStart}
                      max={duration || undefined}
                      step={0.2}
                      value={dsp.trimEnd}
                      onChange={e => setDsp(prev => ({ ...prev, trimEnd: Number(e.target.value) }))}
                      className="h-7 w-full rounded border border-[#2c2c2c] bg-[#0b0b0b] px-2 font-mono text-[11px]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-[#8a8a8a]">Fade in (s)</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.2}
                      value={dsp.fadeIn}
                      onChange={e => setDsp(prev => ({ ...prev, fadeIn: Number(e.target.value) }))}
                      className="h-7 w-full rounded border border-[#2c2c2c] bg-[#0b0b0b] px-2 font-mono text-[11px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-[#8a8a8a]">Fade out (s)</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.2}
                      value={dsp.fadeOut}
                      onChange={e => setDsp(prev => ({ ...prev, fadeOut: Number(e.target.value) }))}
                      className="h-7 w-full rounded border border-[#2c2c2c] bg-[#0b0b0b] px-2 font-mono text-[11px]"
                    />
                  </label>
                </div>

                <label className="flex items-center justify-between rounded border border-[#242424] bg-[#111111] px-2.5 py-2 text-[11.5px]">
                  <span className="text-[#b5b5b5]">Bypass DSP</span>
                  <input
                    type="checkbox"
                    checked={dsp.bypass}
                    onChange={e => setDsp(prev => ({ ...prev, bypass: e.target.checked }))}
                    className="accent-white"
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
