"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Headphones,
  Play,
  Plus,
  Radio,
  Repeat,
  SkipBack,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NetworkMixerPanel } from "@/components/audio/network-mixer-panel";
import {
  TIMECODE_FPS_OPTIONS,
  computeStereoCorrelation,
  dbToLinearGain,
  encodeStereoPcm24Wav,
  extractWaveformPeaks,
  formatSmpteTimecode,
  linearToDb,
  mapFftToLogBands,
  shouldTrackBeAudible,
  type TimecodeFps,
} from "@/lib/audio-recording-math";

type TrackTake = {
  id: string;
  name: string;
  blob: Blob;
  url: string;
  seconds: number;
  sampleRate: number;
  peaks: number[];
  left: Float32Array;
  right: Float32Array;
};

type RecordingTrack = {
  id: string;
  name: string;
  deviceId: string;
  armed: boolean;
  monitor: boolean;
  muted: boolean;
  solo: boolean;
  pan: number; // -1..+1
  faderDb: number; // -90..+6
  level: number; // live RMS 0..1
  peakDb: number; // live peak hold dBFS
  takes: TrackTake[];
};

type SectionMarker = {
  id: string;
  name: string;
  startSec: number;
  endSec: number;
};

type Props = { onRecorded: (blob: Blob, name: string) => void };

type CaptureGraph = {
  trackId: string;
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  gain: GainNode;
  panner: StereoPannerNode;
  monitorGain: GainNode;
  worklet: AudioWorkletNode;
  chunks: Array<{ left: Float32Array; right: Float32Array }>;
};

type PlaybackNode = {
  trackId: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  panner: StereoPannerNode;
};

const RTA_BANDS = 48;
const RTA_LABELS = ["20", "63", "200", "630", "2k", "6.3k", "20k"];
const DB_MARKS = [6, 0, -6, -12, -24, -48, -90];

export function RecordingSuite({ onRecorded }: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [tracks, setTracks] = useState<RecordingTrack[]>([]);
  const [fps, setFps] = useState<TimecodeFps>(30);
  const [masterDb, setMasterDb] = useState(0);
  const [masterMuted, setMasterMuted] = useState(false);

  const [recording, setRecording] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [looping, setLooping] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [markers, setMarkers] = useState<SectionMarker[]>([]);
  const [showCorMeter, setShowCorMeter] = useState(true);
  const [showRta, setShowRta] = useState(true);
  const [showLanMixer, setShowLanMixer] = useState(false);
  const [rtaFrozen, setRtaFrozen] = useState(false);

  // Strictly real readings: null / zeroes when idle or silent
  const [correlation, setCorrelation] = useState<number | null>(null);
  const [rtaBands, setRtaBands] = useState<number[]>(() => Array.from({ length: RTA_BANDS }, () => 0));
  const [rtaPeakHold, setRtaPeakHold] = useState<number[]>(() => Array.from({ length: RTA_BANDS }, () => 0));
  const [masterLevel, setMasterLevel] = useState(0);
  const [message, setMessage] = useState("Empty session. Add a track and assign a real audio input device to begin.");

  const tracksRef = useRef<RecordingTrack[]>([]);
  const masterCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const capturesRef = useRef<Map<string, CaptureGraph>>(new Map());
  const playbackRef = useRef<Map<string, PlaybackNode>>(new Map());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);
  const rtaFrozenRef = useRef(false);
  const liveCorrelationRef = useRef<number | null>(null);
  const peakHoldRef = useRef<number[]>(Array.from({ length: RTA_BANDS }, () => 0));

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    rtaFrozenRef.current = rtaFrozen;
  }, [rtaFrozen]);

  const anySolo = useMemo(() => tracks.some(t => t.solo), [tracks]);
  const armedCount = useMemo(() => tracks.filter(t => t.armed).length, [tracks]);

  const ensureAudioContext = useCallback((): AudioContext => {
    let ctx = masterCtxRef.current;
    if (!ctx || ctx.state === "closed") {
      ctx = new AudioContext({ sampleRate: 48000 });
      const masterGain = ctx.createGain();
      masterGain.gain.value = masterMuted ? 0 : dbToLinearGain(masterDb);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.72;
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);
      masterCtxRef.current = ctx;
      masterGainRef.current = masterGain;
      analyserRef.current = analyser;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }, [masterDb, masterMuted]);

  const syncGraphGains = useCallback(
    (nextTracks: RecordingTrack[], nextMasterDb: number, nextMasterMuted: boolean) => {
      const ctx = masterCtxRef.current;
      const masterGain = masterGainRef.current;
      const now = ctx?.currentTime ?? 0;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(nextMasterMuted ? 0 : dbToLinearGain(nextMasterDb), now, 0.015);
      }
      const soloActive = nextTracks.some(t => t.solo);
      for (const track of nextTracks) {
        const audible = shouldTrackBeAudible(track, soloActive);
        const linear = audible ? dbToLinearGain(track.faderDb) : 0;
        const cap = capturesRef.current.get(track.id);
        if (cap && ctx) {
          cap.gain.gain.setTargetAtTime(linear, now, 0.015);
          cap.panner.pan.setTargetAtTime(track.pan, now, 0.015);
          cap.monitorGain.gain.setTargetAtTime(track.monitor && audible ? 1 : 0, now, 0.015);
        }
        const pb = playbackRef.current.get(track.id);
        if (pb && ctx) {
          pb.gain.gain.setTargetAtTime(linear, now, 0.015);
          pb.panner.pan.setTargetAtTime(track.pan, now, 0.015);
        }
      }
    },
    []
  );

  useEffect(() => {
    syncGraphGains(tracks, masterDb, masterMuted);
  }, [tracks, masterDb, masterMuted, syncGraphGains]);

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter(item => item.kind === "audioinput"));
    } catch {
      setMessage("Audio input devices could not be enumerated in this environment.");
    }
  }, []);

  const stopMeterLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startMeterLoop = useCallback(() => {
    stopMeterLoop();
    const analyser = analyserRef.current;
    if (!analyser) return;
    const freqBuf = new Uint8Array(analyser.frequencyBinCount);
    const timeBuf = new Float32Array(analyser.fftSize);
    const sampleRate = masterCtxRef.current?.sampleRate ?? 48000;

    const tick = () => {
      const activeAnalyser = analyserRef.current;
      if (!activeAnalyser) return;
      activeAnalyser.getFloatTimeDomainData(timeBuf);
      let sumSq = 0;
      for (let i = 0; i < timeBuf.length; i++) sumSq += timeBuf[i] * timeBuf[i];
      const rms = Math.sqrt(sumSq / timeBuf.length);
      setMasterLevel(Math.min(1, rms * 2.5));

      if (!rtaFrozenRef.current) {
        activeAnalyser.getByteFrequencyData(freqBuf);
        const mapped = mapFftToLogBands(freqBuf, sampleRate, RTA_BANDS, 20, 20000);
        const nextPeaks = peakHoldRef.current.map((p, idx) => Math.max(mapped[idx], p * 0.985));
        peakHoldRef.current = nextPeaks;
        setRtaBands(mapped);
        setRtaPeakHold(nextPeaks);
        setCorrelation(liveCorrelationRef.current);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [stopMeterLoop]);

  const stopPlayback = useCallback(() => {
    for (const node of playbackRef.current.values()) {
      try {
        node.source.stop();
        node.source.disconnect();
        node.gain.disconnect();
        node.panner.disconnect();
      } catch {
        // already stopped
      }
    }
    playbackRef.current.clear();
    if (timerRef.current && !capturesRef.current.size) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
    if (capturesRef.current.size === 0) {
      stopMeterLoop();
      setMasterLevel(0);
      liveCorrelationRef.current = null;
      setCorrelation(null);
    }
  }, [stopMeterLoop]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const ctx = masterCtxRef.current;
    const sampleRate = ctx?.sampleRate ?? 48000;
    const savedNames: string[] = [];
    const newTakesByTrack = new Map<string, TrackTake>();

    for (const [trackId, cap] of capturesRef.current.entries()) {
      try {
        cap.worklet.disconnect();
        cap.source.disconnect();
        cap.gain.disconnect();
        cap.panner.disconnect();
        cap.monitorGain.disconnect();
      } catch {
        // already disconnected
      }
      cap.stream.getTracks().forEach(t => t.stop());

      const total = cap.chunks.reduce((sum, c) => sum + c.left.length, 0);
      if (total > 0) {
        const left = new Float32Array(total);
        const right = new Float32Array(total);
        let cursor = 0;
        for (const c of cap.chunks) {
          left.set(c.left, cursor);
          right.set(c.right, cursor);
          cursor += c.left.length;
        }
        const wavBuf = encodeStereoPcm24Wav(left, right, sampleRate);
        const blob = new Blob([wavBuf], { type: "audio/wav" });
        const trackObj = tracksRef.current.find(t => t.id === trackId);
        const takeNum = (trackObj?.takes.length ?? 0) + 1;
        const name = `${trackObj?.name || "Track"} — Take ${takeNum}.wav`;
        const take: TrackTake = {
          id: crypto.randomUUID(),
          name,
          blob,
          url: URL.createObjectURL(blob),
          seconds: total / sampleRate,
          sampleRate,
          peaks: extractWaveformPeaks(left, right, 160),
          left,
          right,
        };
        newTakesByTrack.set(trackId, take);
        savedNames.push(name);
        onRecorded(blob, name);
      }
    }

    capturesRef.current.clear();
    setRecording(false);
    setPlaying(false);
    stopMeterLoop();
    setMasterLevel(0);
    liveCorrelationRef.current = null;
    setCorrelation(null);

    if (newTakesByTrack.size > 0) {
      setTracks(prev =>
        prev.map(t => {
          const take = newTakesByTrack.get(t.id);
          return take ? { ...t, takes: [take, ...t.takes], level: 0 } : { ...t, level: 0 };
        })
      );
      setMessage(`Saved ${savedNames.length} real 24-bit WAV take(s) @ ${sampleRate} Hz.`);
    } else {
      setMessage("Recording stopped. No audio frames were captured.");
    }
  }, [onRecorded, stopMeterLoop]);

  useEffect(() => {
    void refreshDevices();
    navigator.mediaDevices?.addEventListener?.("devicechange", refreshDevices);
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", refreshDevices);
      if (timerRef.current) clearInterval(timerRef.current);
      stopMeterLoop();
      for (const cap of capturesRef.current.values()) {
        cap.stream.getTracks().forEach(t => t.stop());
      }
      capturesRef.current.clear();
      for (const pb of playbackRef.current.values()) {
        try { pb.source.stop(); } catch { /* ignore */ }
      }
      playbackRef.current.clear();
      if (masterCtxRef.current && masterCtxRef.current.state !== "closed") {
        void masterCtxRef.current.close();
      }
      for (const t of tracksRef.current) {
        for (const take of t.takes) URL.revokeObjectURL(take.url);
      }
    };
  }, [refreshDevices, stopMeterLoop]);

  function addTrack() {
    const nextIdx = tracks.length + 1;
    const newTrack: RecordingTrack = {
      id: crypto.randomUUID(),
      name: `Track ${nextIdx}`,
      deviceId: "default",
      armed: true,
      monitor: false, // OFF by default to prevent acoustic feedback
      muted: false,
      solo: false,
      pan: 0,
      faderDb: 0,
      level: 0,
      peakDb: -90,
      takes: [],
    };
    setTracks(prev => [...prev, newTrack]);
    setMessage(`Added ${newTrack.name}. Select its input device and press Record.`);
  }

  function updateTrack(id: string, patch: Partial<RecordingTrack>) {
    setTracks(prev => prev.map(t => (t.id === id ? { ...t, ...patch } : t)));
  }

  function removeTrack(id: string) {
    const target = tracksRef.current.find(t => t.id === id);
    if (target) for (const take of target.takes) URL.revokeObjectURL(take.url);
    setTracks(prev => prev.filter(t => t.id !== id));
  }

  async function startRecording() {
    if (recording) return;
    const armedTracks = tracksRef.current.filter(t => t.armed);
    if (armedTracks.length === 0) {
      setMessage("Add a track and arm at least one track before recording.");
      return;
    }
    stopPlayback();
    setMessage("Initialising real 24-bit PCM capture worklet…");

    try {
      const ctx = ensureAudioContext();
      // Unified worklet file registered as "drix-pcm-recorder" inside public/audio/drix-live-dsp.js
      await ctx.audioWorklet.addModule("/audio/drix-live-dsp.js");

      const masterGain = masterGainRef.current!;
      const soloActive = tracksRef.current.some(t => t.solo);

      for (const track of armedTracks) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            ...(track.deviceId && track.deviceId !== "default" ? { deviceId: { exact: track.deviceId } } : {}),
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
        const source = ctx.createMediaStreamSource(stream);
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        const monitorGain = ctx.createGain();

        const audible = shouldTrackBeAudible(track, soloActive);
        gain.gain.value = audible ? dbToLinearGain(track.faderDb) : 0;
        panner.pan.value = track.pan;
        monitorGain.gain.value = track.monitor && audible ? 1 : 0;

        const worklet = new AudioWorkletNode(ctx, "drix-pcm-recorder", { numberOfInputs: 1, numberOfOutputs: 0 });
        const cap: CaptureGraph = { trackId: track.id, stream, source, gain, panner, monitorGain, worklet, chunks: [] };

        worklet.port.onmessage = event => {
          const data = event.data as { left?: Float32Array; right?: Float32Array };
          if (!data.left || !data.right) return;
          cap.chunks.push({ left: data.left, right: data.right });

          let sumSq = 0;
          let peak = 0;
          for (let i = 0; i < data.left.length; i++) {
            const absL = Math.abs(data.left[i]);
            const absR = Math.abs(data.right[i]);
            if (absL > peak) peak = absL;
            if (absR > peak) peak = absR;
            sumSq += data.left[i] * data.left[i];
          }
          const rms = Math.sqrt(sumSq / Math.max(1, data.left.length));
          const peakDb = linearToDb(peak);
          liveCorrelationRef.current = computeStereoCorrelation(data.left, data.right);

          setTracks(prev =>
            prev.map(t =>
              t.id === track.id ? { ...t, level: Math.min(1, rms * 2.5), peakDb: Math.max(t.peakDb, peakDb) } : t
            )
          );
        };

        source.connect(worklet);
        source.connect(gain);
        gain.connect(panner);
        panner.connect(monitorGain);
        monitorGain.connect(masterGain);

        capturesRef.current.set(track.id, cap);
      }

      setRecording(true);
      setPlaying(true);
      setSeconds(0);
      const startedAt = Date.now();
      timerRef.current = setInterval(() => {
        setSeconds((Date.now() - startedAt) / 1000);
      }, 100);
      startMeterLoop();
      setMessage(`Recording ${armedTracks.length} armed track(s) · 24-bit WAV @ ${ctx.sampleRate} Hz.`);
    } catch (err) {
      for (const cap of capturesRef.current.values()) cap.stream.getTracks().forEach(t => t.stop());
      capturesRef.current.clear();
      setMessage(err instanceof Error ? err.message : "Could not open the selected audio input.");
    }
  }

  function startPlayback() {
    if (recording) return;
    const playable = tracksRef.current.filter(t => t.takes.length > 0);
    if (playable.length === 0) {
      setMessage("Record a take first before playing back.");
      return;
    }
    stopPlayback();
    const ctx = ensureAudioContext();
    const masterGain = masterGainRef.current!;
    const soloActive = tracksRef.current.some(t => t.solo);
    let maxDur = 0;

    for (const track of playable) {
      const take = track.takes[0];
      const buffer = ctx.createBuffer(2, take.left.length, take.sampleRate);
      buffer.copyToChannel(new Float32Array(take.left), 0);
      buffer.copyToChannel(new Float32Array(take.right), 1);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = looping;

      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      const audible = shouldTrackBeAudible(track, soloActive);
      gain.gain.value = audible ? dbToLinearGain(track.faderDb) : 0;
      panner.pan.value = track.pan;

      source.connect(gain);
      gain.connect(panner);
      panner.connect(masterGain);

      if (take.seconds > maxDur) maxDur = take.seconds;
      liveCorrelationRef.current = computeStereoCorrelation(take.left, take.right);

      source.onended = () => {
        if (!looping && playbackRef.current.has(track.id)) {
          playbackRef.current.delete(track.id);
          if (playbackRef.current.size === 0) stopPlayback();
        }
      };

      playbackRef.current.set(track.id, { trackId: track.id, source, gain, panner });
      source.start(0);
    }

    const startedAt = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      setSeconds(looping && maxDur > 0 ? elapsed % maxDur : elapsed);
    }, 100);
    setPlaying(true);
    startMeterLoop();
    setMessage(`Playing latest take across ${playable.length} track(s).`);
  }

  function addMarker() {
    const start = Math.floor(seconds);
    setMarkers(prev => [...prev, { id: crypto.randomUUID(), name: `Marker ${prev.length + 1}`, startSec: start, endSec: start + 10 }]);
  }

  return (
    <div className="overflow-hidden rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]">
      {/* 1. Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button type="button" title="Return to start" onClick={() => setSeconds(0)} className="flex h-8 w-8 items-center justify-center rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:text-white cursor-pointer"><SkipBack className="h-3.5 w-3.5" /></button>
          <button type="button" title="Play" onClick={() => (playing && !recording ? stopPlayback() : startPlayback())} className={`flex h-8 w-8 items-center justify-center rounded border cursor-pointer ${playing && !recording ? "border-[#ff3746]/45 bg-[#d11a2a] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)]"}`}><Play className="h-3.5 w-3.5 fill-current" /></button>
          <button type="button" title="Stop" onClick={() => (recording ? stopRecording() : stopPlayback())} className="flex h-8 w-8 items-center justify-center rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"><Square className="h-3 w-3 fill-current" /></button>
          <button type="button" title="Record" onClick={() => (recording ? stopRecording() : void startRecording())} className={`flex h-8 w-8 items-center justify-center rounded border cursor-pointer ${recording ? "border-[#ff3746]/45 bg-[#d11a2a] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#ff453a] hover:bg-[rgba(18,18,24,0.58)]"}`}><span className="h-2.5 w-2.5 rounded-full bg-current" /></button>
          <button type="button" title="Loop playback" onClick={() => setLooping(l => !l)} className={`flex h-8 w-8 items-center justify-center rounded border cursor-pointer ${looping ? "border-white/[0.16] bg-white/[0.06] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"}`}><Repeat className="h-3.5 w-3.5" /></button>
        </div>

        {/* Project-Aware Timecode */}
        <div className="flex items-center gap-2">
          <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3.5 py-1 text-[18px] font-semibold tabular-nums tracking-[0.06em] text-white">
            {formatSmpteTimecode(seconds, fps)}
          </div>
          <select aria-label="Timecode frame rate" value={fps} onChange={e => setFps(Number(e.target.value) as TimecodeFps)} className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7]">
            {TIMECODE_FPS_OPTIONS.map(rate => <option key={rate} value={rate}>{rate} fps</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button type="button" onClick={addTrack} className="inline-flex h-8 items-center gap-1 rounded bg-[#d11a2a] px-3 font-medium text-white hover:bg-[#d11a2a] cursor-pointer"><Plus className="h-3.5 w-3.5" /> Add Track</button>
          <button type="button" onClick={() => setTracks(prev => prev.map(t => ({ ...t, peakDb: -90 })))} className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[#f5f5f7] hover:text-white cursor-pointer">Reset Peaks</button>
          <button type="button" onClick={() => setTracks(prev => prev.map(t => ({ ...t, solo: false })))} className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[#f5f5f7] hover:text-white cursor-pointer">Clear Solos</button>
          <button type="button" onClick={() => setShowCorMeter(v => !v)} className={`h-8 rounded border px-2.5 cursor-pointer ${showCorMeter ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"}`}>Correlation</button>
          <button type="button" onClick={() => setShowRta(v => !v)} className={`h-8 rounded border px-2.5 cursor-pointer ${showRta ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"}`}>Spectrum</button>
          <button type="button" onClick={() => setShowLanMixer(v => !v)} className={`inline-flex h-8 items-center gap-1 rounded border px-2.5 cursor-pointer ${showLanMixer ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]"}`}><Radio className="h-3.5 w-3.5" /> LAN Mixer</button>
        </div>
      </div>

      {showLanMixer && (
        <div className="border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
          <NetworkMixerPanel />
        </div>
      )}

      {/* Status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-1.5 text-[11px] text-[#a1a1aa]">
        <span>{message}</span>
        <span className="tabular-nums text-[#f5f5f7]">24-bit WAV · {armedCount} armed · {tracks.length} track(s){anySolo ? " · SOLO ACTIVE" : ""}</span>
      </div>

      {/* 2. Tracks & Real Waveforms + Markers */}
      <div className="grid grid-cols-1 border-b border-white/[0.08] lg:grid-cols-[240px_1fr_190px]">
        <div className="border-r border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
          <div className="flex h-8 items-center justify-between border-b border-white/[0.08] px-3 text-[11px] text-[#a1a1aa]">
            <span>Tracks</span>
            <button type="button" onClick={addMarker} className="inline-flex items-center gap-0.5 text-[#f5f5f7] hover:text-white cursor-pointer"><Plus className="h-3 w-3" /> Marker</button>
          </div>
          {tracks.length === 0 ? (
            <div className="p-4 text-[11px] text-[#71717a]">No tracks yet. Click <strong>Add Track</strong> to assign a hardware input.</div>
          ) : (
            tracks.map((track, idx) => (
              <div key={track.id} className="space-y-1 border-b border-white/[0.08] px-2.5 py-2 text-[11px]">
                <div className="flex items-center justify-between gap-1">
                  <input value={track.name} onChange={e => updateTrack(track.id, { name: e.target.value })} aria-label={`Track ${idx + 1} name`} className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 font-medium text-white focus:border-white/[0.11] focus:bg-[rgba(8,8,12,0.68)] focus:outline-none" />
                  <button type="button" title="Remove track" onClick={() => removeTrack(track.id)} className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"><Trash2 className="h-3 w-3" /></button>
                </div>
                <select value={track.deviceId} onChange={e => updateTrack(track.id, { deviceId: e.target.value })} aria-label={`${track.name} input device`} className="h-6 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10.5px] text-[#f5f5f7]">
                  <option value="default">System Default Input</option>
                  {devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || `Input ${d.deviceId.slice(0, 6)}`}</option>)}
                </select>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => updateTrack(track.id, { armed: !track.armed })} className={`h-5 rounded px-2 text-[10px] font-medium cursor-pointer ${track.armed ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>ARM</button>
                  <button type="button" title="Monitor live input (use headphones)" onClick={() => updateTrack(track.id, { monitor: !track.monitor })} className={`inline-flex h-5 items-center gap-1 rounded px-1.5 text-[10px] cursor-pointer ${track.monitor ? "bg-white/[0.06] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}><Headphones className="h-3 w-3" /> MON</button>
                  <button type="button" onClick={() => updateTrack(track.id, { muted: !track.muted })} className={`h-5 w-6 rounded text-[10px] font-medium cursor-pointer ${track.muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>M</button>
                  <button type="button" onClick={() => updateTrack(track.id, { solo: !track.solo })} className={`h-5 w-6 rounded text-[10px] font-medium cursor-pointer ${track.solo ? "bg-white/[0.11] text-black" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>S</button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Real Waveform Display (only real captured PCM peaks!) */}
        <div className="min-h-[220px] bg-[rgba(8,8,12,0.68)] p-3 space-y-2">
          {tracks.length === 0 ? (
            <div className="flex h-full min-h-[190px] flex-col items-center justify-center rounded border border-dashed border-white/[0.08] text-center p-6">
              <p className="text-[13px] font-medium text-[#f5f5f7]">Session ready for real capture</p>
              <p className="mt-1 max-w-md text-[11.5px] text-[#71717a]">No placeholder tracks or simulated waveforms are loaded. Click <strong>Add Track</strong>, pick your interface input, arm the track, and record uncompressed 24-bit WAV.</p>
            </div>
          ) : (
            tracks.map(track => {
              const latest = track.takes[0];
              return (
                <div key={track.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#f5f5f7]">{track.name}</span>
                    {latest ? (
                      <div className="flex items-center gap-2 text-[#a1a1aa] tabular-nums">
                        <span>{latest.seconds.toFixed(1)}s · {latest.sampleRate} Hz</span>
                        <a href={latest.url} download={latest.name} className="inline-flex items-center gap-1 text-white hover:text-[#ff453a]"><Download className="h-3 w-3" /> WAV</a>
                      </div>
                    ) : (
                      <span className="text-[#71717a]">No take recorded yet</span>
                    )}
                  </div>
                  <div className="flex h-12 items-center gap-[1px] rounded bg-[rgba(8,8,12,0.68)] px-1">
                    {latest && latest.peaks.length > 0 ? (
                      latest.peaks.map((amp, i) => (
                        <div key={i} className="flex-1 bg-[#d11a2a]/85" style={{ height: `${Math.max(4, Math.round(amp * 100))}%` }} />
                      ))
                    ) : (
                      <div className="w-full border-t border-dashed border-white/[0.08]" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Markers sidebar */}
        <div className="hidden border-l border-white/[0.08] bg-[rgba(8,8,12,0.68)] lg:block">
          <div className="border-b border-white/[0.08] px-3 py-2 text-[11px] font-medium text-[#a1a1aa]">Session Markers</div>
          {markers.length === 0 ? (
            <p className="p-3 text-[11px] text-[#71717a]">No markers added.</p>
          ) : (
            <div className="divide-y divide-white/[0.08]">
              {markers.map(m => (
                <button key={m.id} type="button" onClick={() => setSeconds(m.startSec)} className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] text-[#f5f5f7] hover:bg-[rgba(18,18,24,0.58)] cursor-pointer">
                  <span className="truncate">{m.name}</span>
                  <span className="tabular-nums text-[#a1a1aa]">{formatSmpteTimecode(m.startSec, fps).slice(0, 8)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Authentic Measurement Panels (Logarithmic 2048-FFT RTA + True Pearson Stereo Correlation) */}
      {(showRta || showCorMeter) && (
        <div className="grid gap-3 border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 lg:grid-cols-[1fr_280px]">
          {showRta && (
            <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#f5f5f7]">Spectrum Analyzer (2048-pt Logarithmic FFT)</span>
                <button type="button" onClick={() => setRtaFrozen(f => !f)} className={`text-[10.5px] cursor-pointer ${rtaFrozen ? "text-[#ff453a]" : "text-[#a1a1aa] hover:text-white"}`}>{rtaFrozen ? "Frozen" : "Freeze"}</button>
              </div>
              <div className="relative flex h-[110px] items-end gap-[2px] rounded bg-[rgba(8,8,12,0.68)] px-2 pt-2 pb-1">
                {rtaBands.map((val, i) => (
                  <div key={i} className="relative flex h-full flex-1 items-end">
                    <div className="w-full rounded-t-[1px] bg-[#d11a2a]/85" style={{ height: `${Math.round(val * 100)}%` }} />
                    {rtaPeakHold[i] > 0.02 && (
                      <div className="absolute left-0 right-0 h-[1.5px] bg-white/[0.11]" style={{ bottom: `${Math.round(rtaPeakHold[i] * 100)}%` }} />
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-1 flex justify-between px-1 text-[10px] tabular-nums text-[#71717a]">
                {RTA_LABELS.map(lbl => <span key={lbl}>{lbl} Hz</span>)}
              </div>
            </div>
          )}

          {showCorMeter && (
            <div className="flex flex-col justify-between rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#f5f5f7]">Stereo Correlation</span>
                <span className="tabular-nums text-[#f5f5f7]">{correlation === null ? "—" : correlation.toFixed(2)}</span>
              </div>
              <div className="my-3">
                <div className="relative flex h-5 items-center justify-between rounded bg-[rgba(8,8,12,0.68)] px-2 text-[10px] tabular-nums text-[#71717a]">
                  <span>-1</span>
                  <div className="h-3 w-[1px] bg-white/[0.06]" />
                  <span>0</span>
                  <div className="h-3 w-[1px] bg-white/[0.06]" />
                  <span>+1</span>
                  {correlation !== null && (
                    <div
                      className="absolute top-0.5 bottom-0.5 w-2.5 rounded-[1px]"
                      style={{
                        left: `calc(${Math.round(((correlation + 1) / 2) * 90 + 5)}% - 5px)`,
                        backgroundColor: correlation < 0 ? "#ed1c2b" : "#e5e5e5",
                      }}
                    />
                  )}
                </div>
              </div>
              <p className="text-[10px] text-[#71717a]">True Pearson L/R correlation. Shows “—” when idle or silent.</p>
            </div>
          )}
        </div>
      )}

      {/* 4. Real-Gain Console Mixer Strips */}
      <div className="overflow-x-auto bg-[rgba(8,8,12,0.68)] p-3">
        <div className="flex min-w-max gap-2">
          {tracks.map(track => (
            <div key={track.id} className="flex w-[86px] flex-col items-center rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2">
              <div className="w-full truncate text-center text-[10.5px] font-medium text-white">{track.name}</div>
              <div className="mt-1.5 flex w-full gap-1">
                <button type="button" onClick={() => updateTrack(track.id, { muted: !track.muted })} className={`h-5 flex-1 rounded text-[10px] font-medium cursor-pointer ${track.muted ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>M</button>
                <button type="button" onClick={() => updateTrack(track.id, { solo: !track.solo })} className={`h-5 flex-1 rounded text-[10px] font-medium cursor-pointer ${track.solo ? "bg-white/[0.11] text-black" : "bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>S</button>
              </div>
              <label className="mt-2 w-full text-center text-[9.5px] text-[#a1a1aa]">
                Pan {track.pan === 0 ? "C" : track.pan < 0 ? `L${Math.round(Math.abs(track.pan) * 100)}` : `R${Math.round(track.pan * 100)}`}
                <input type="range" min={-1} max={1} step={0.05} value={track.pan} onChange={e => updateTrack(track.id, { pan: Number(e.target.value) })} className="mt-0.5 w-full accent-[#a1a1aa]" />
              </label>
              <div className="mt-2 flex h-[132px] w-full items-center justify-center gap-1.5">
                <div className="flex h-full flex-col justify-between text-[8px] tabular-nums text-[#71717a]">
                  {DB_MARKS.map(m => <span key={m}>{m}</span>)}
                </div>
                <input
                  type="range"
                  min={-90}
                  max={6}
                  step={0.5}
                  value={track.faderDb}
                  onChange={e => updateTrack(track.id, { faderDb: Number(e.target.value) })}
                  aria-label={`${track.name} gain dB`}
                  className="h-32 w-4 cursor-pointer accent-[#d11a2a] [writing-mode:vertical-lr] [direction:rtl]"
                />
                <div className="relative h-32 w-2 overflow-hidden rounded-[1px] bg-[rgba(8,8,12,0.68)]">
                  <div className="absolute bottom-0 left-0 right-0 bg-[#30d158]" style={{ height: `${Math.round(track.level * 100)}%` }} />
                </div>
              </div>
              <div className="mt-1.5 text-[10px] tabular-nums text-[#f5f5f7]">{track.faderDb <= -89 ? "-inf" : `${track.faderDb.toFixed(1)} dB`}</div>
              <div className="text-[9.5px] tabular-nums text-[#71717a]">pk {track.peakDb <= -89 ? "-inf" : track.peakDb.toFixed(1)}</div>
            </div>
          ))}

          {/* Master Output Strip */}
          <div className="flex w-[96px] flex-col items-center rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2">
            <div className="text-[10.5px] font-semibold text-white">MASTER</div>
            <button type="button" onClick={() => setMasterMuted(m => !m)} className={`mt-1.5 inline-flex h-6 w-full items-center justify-center gap-1 rounded text-[10px] font-medium cursor-pointer ${masterMuted ? "bg-[#d11a2a] text-white" : "bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"}`}>
              {masterMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />} {masterMuted ? "Muted" : "Active"}
            </button>
            <div className="mt-3 flex h-[156px] w-full items-center justify-center gap-2">
              <input
                type="range"
                min={-90}
                max={6}
                step={0.5}
                value={masterDb}
                onChange={e => setMasterDb(Number(e.target.value))}
                aria-label="Master output fader"
                className="h-36 w-5 cursor-pointer accent-[#d11a2a] [writing-mode:vertical-lr] [direction:rtl]"
              />
              <div className="relative h-36 w-2.5 overflow-hidden rounded-[1px] bg-[rgba(8,8,12,0.68)]">
                <div className="absolute bottom-0 left-0 right-0 bg-[#30d158]" style={{ height: `${masterMuted ? 0 : Math.round(masterLevel * 100)}%` }} />
              </div>
            </div>
            <div className="mt-1.5 text-[10.5px] tabular-nums text-white">{masterDb <= -89 ? "-inf" : `${masterDb.toFixed(1)} dB`}</div>
            <div className="text-[9.5px] text-[#71717a]">MAIN 1/2</div>
          </div>
        </div>
      </div>
    </div>
  );
}
