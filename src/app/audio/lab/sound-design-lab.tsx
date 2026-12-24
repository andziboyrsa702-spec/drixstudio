"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, Download, Music2, Pause, Play, Radio, Square } from "lucide-react";

type Waveform = OscillatorType;
type VisualMode = "spectrum" | "waveform" | "radial" | "particles";

type AudioGraph = {
  context: AudioContext;
  filter: BiquadFilterNode;
  shaper: WaveShaperNode;
  master: GainNode;
  analyser: AnalyserNode;
  delay: DelayNode;
  delayWet: GainNode;
  delayFeedback: GainNode;
  recordDestination: MediaStreamAudioDestinationNode;
};

type Voice = { sources: AudioScheduledSourceNode[]; gain: GainNode };

const NOTES = [
  { name: "C", midi: 60 }, { name: "C♯", midi: 61 }, { name: "D", midi: 62 },
  { name: "D♯", midi: 63 }, { name: "E", midi: 64 }, { name: "F", midi: 65 },
  { name: "F♯", midi: 66 }, { name: "G", midi: 67 }, { name: "G♯", midi: 68 },
  { name: "A", midi: 69 }, { name: "A♯", midi: 70 }, { name: "B", midi: 71 },
  { name: "C", midi: 72 }
];

const SOUND_PATCHES = {
  "Warm Pad": { waveform: "sawtooth", cutoff: 2400, resonance: 1.2, attack: 420, release: 1100, detune: 9, drive: 0.04, delayMix: 0.24, delayTime: 420, lfoRate: 0.18, lfoDepth: 22 },
  "Bright Lead": { waveform: "square", cutoff: 9800, resonance: 2.4, attack: 12, release: 180, detune: 5, drive: 0.16, delayMix: 0.12, delayTime: 190, lfoRate: 4.2, lfoDepth: 12 },
  "Deep Sub": { waveform: "sine", cutoff: 520, resonance: 0.6, attack: 8, release: 220, detune: 0, drive: 0.08, delayMix: 0, delayTime: 240, lfoRate: 0.25, lfoDepth: 0 },
  "Glass Pluck": { waveform: "triangle", cutoff: 7600, resonance: 1.8, attack: 3, release: 560, detune: 2, drive: 0.02, delayMix: 0.32, delayTime: 310, lfoRate: 2.1, lfoDepth: 6 }
} as const;

const KEY_BINDINGS: Record<string, number> = {
  a: 60, w: 61, s: 62, e: 63, d: 64, f: 65,
  t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72
};

function makeDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 2048;
  const curve = new Float32Array(samples);
  const drive = 1 + amount * 38;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  return curve;
}

function midiFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function SoundDesignLab() {
  const [waveform, setWaveform] = useState<Waveform>("sawtooth");
  const [patchName, setPatchName] = useState("Warm Pad");
  const [engineMode, setEngineMode] = useState<"synth" | "sampler">("synth");
  const [sampleName, setSampleName] = useState("");
  const sampleBufferRef = useRef<AudioBuffer | null>(null);
  const [cutoff, setCutoff] = useState(8200);
  const [resonance, setResonance] = useState(0.8);
  const [attack, setAttack] = useState(18);
  const [release, setRelease] = useState(260);
  const [detune, setDetune] = useState(7);
  const [drive, setDrive] = useState(0.08);
  const [delayMix, setDelayMix] = useState(0.16);
  const [delayTime, setDelayTime] = useState(280);
  const [lfoRate, setLfoRate] = useState(0.35);
  const [lfoDepth, setLfoDepth] = useState(0);
  const [visualMode, setVisualMode] = useState<VisualMode>("spectrum");
  const [recording, setRecording] = useState(false);
  const [graphReady, setGraphReady] = useState(false);
  const [playingNotes, setPlayingNotes] = useState<number[]>([]);
  const graphRef = useRef<AudioGraph | null>(null);
  const voicesRef = useRef<Map<number, Voice>>(new Map());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const lfoRef = useRef<OscillatorNode | null>(null);
  const lfoGainRef = useRef<GainNode | null>(null);

  const ensureGraph = useCallback(async (): Promise<AudioGraph> => {
    if (graphRef.current) {
      if (graphRef.current.context.state === "suspended") await graphRef.current.context.resume();
      return graphRef.current;
    }
    const context = new AudioContext();
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.Q.value = resonance;
    const shaper = context.createWaveShaper();
    shaper.oversample = "4x";
    shaper.curve = makeDriveCurve(drive);
    const master = context.createGain();
    master.gain.value = 0.72;
    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.78;
    const delay = context.createDelay(1.5);
    delay.delayTime.value = delayTime / 1000;
    const delayWet = context.createGain();
    delayWet.gain.value = delayMix;
    const delayFeedback = context.createGain();
    delayFeedback.gain.value = 0.26;
    const recordDestination = context.createMediaStreamDestination();

    filter.connect(shaper);
    shaper.connect(master);
    shaper.connect(delay);
    delay.connect(delayWet);
    delayWet.connect(master);
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    master.connect(analyser);
    analyser.connect(context.destination);
    master.connect(recordDestination);

    const graph = { context, filter, shaper, master, analyser, delay, delayWet, delayFeedback, recordDestination };
    graphRef.current = graph;
    setGraphReady(true);

    const lfo = context.createOscillator();
    const lfoGain = context.createGain();
    lfo.type = "sine";
    lfo.frequency.value = lfoRate;
    lfoGain.gain.value = lfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.detune);
    lfo.start();
    lfoRef.current = lfo;
    lfoGainRef.current = lfoGain;
    return graph;
  }, [attack, cutoff, delayMix, delayTime, drive, lfoDepth, lfoRate, release, resonance]);

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    graph.filter.frequency.setTargetAtTime(cutoff, graph.context.currentTime, 0.025);
    graph.filter.Q.setTargetAtTime(resonance, graph.context.currentTime, 0.025);
    graph.shaper.curve = makeDriveCurve(drive);
    graph.delay.delayTime.setTargetAtTime(delayTime / 1000, graph.context.currentTime, 0.025);
    graph.delayWet.gain.setTargetAtTime(delayMix, graph.context.currentTime, 0.025);
    if (lfoRef.current) lfoRef.current.frequency.setTargetAtTime(lfoRate, graph.context.currentTime, 0.025);
    if (lfoGainRef.current) lfoGainRef.current.gain.setTargetAtTime(lfoDepth, graph.context.currentTime, 0.025);
  }, [cutoff, resonance, drive, delayTime, delayMix, lfoRate, lfoDepth]);

  const startNote = useCallback(async (midi: number) => {
    const graph = await ensureGraph();
    if (voicesRef.current.has(midi)) return;
    if (engineMode === "sampler" && !sampleBufferRef.current) return;
    const now = graph.context.currentTime;
    const gain = graph.context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + Math.max(0.005, attack / 1000));
    gain.connect(graph.filter);
    const sources: AudioScheduledSourceNode[] = [];
    if (engineMode === "sampler" && sampleBufferRef.current) {
      const sample = graph.context.createBufferSource();
      sample.buffer = sampleBufferRef.current;
      sample.playbackRate.value = midiFrequency(midi) / midiFrequency(60);
      sample.connect(gain);
      sample.start(now);
      sources.push(sample);
    } else {
      const oscillator = graph.context.createOscillator();
      oscillator.type = waveform;
      oscillator.frequency.value = midiFrequency(midi);
      oscillator.detune.value = -detune;
      const second = graph.context.createOscillator();
      second.type = waveform;
      second.frequency.value = midiFrequency(midi);
      second.detune.value = detune;
      const voiceGain = graph.context.createGain();
      voiceGain.gain.value = 0.48;
      oscillator.connect(voiceGain);
      second.connect(voiceGain);
      voiceGain.connect(gain);
      oscillator.start(now);
      second.start(now);
      sources.push(oscillator, second);
    }
    voicesRef.current.set(midi, { sources, gain });
    setPlayingNotes(current => current.includes(midi) ? current : [...current, midi]);
  }, [attack, detune, engineMode, ensureGraph, waveform]);

  const stopNote = useCallback((midi: number) => {
    const graph = graphRef.current;
    const voice = voicesRef.current.get(midi);
    if (!graph || !voice) return;
    const now = graph.context.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
    voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.03, release / 1000));
    voice.sources.forEach(source => source.stop(now + Math.max(0.04, release / 1000) + 0.02));
    voicesRef.current.delete(midi);
    setPlayingNotes(current => current.filter(note => note !== midi));
  }, [release]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)) return;
      const midi = KEY_BINDINGS[event.key.toLowerCase()];
      if (midi !== undefined) {
        event.preventDefault();
        void startNote(midi);
      }
    };
    const up = (event: KeyboardEvent) => {
      const midi = KEY_BINDINGS[event.key.toLowerCase()];
      if (midi !== undefined) stopNote(midi);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [startNote, stopNote]);

  useEffect(() => {
    let frame = 0;
    const canvas = canvasRef.current;
    const graph = graphRef.current;
    if (!canvas || !graph) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const analyser = graph.analyser;
    const frequency = new Uint8Array(analyser.frequencyBinCount);
    const time = new Uint8Array(analyser.fftSize);
    const width = canvas.width;
    const height = canvas.height;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(frequency);
      analyser.getByteTimeDomainData(time);
      ctx.clearRect(0, 0, width, height);
      const background = ctx.createLinearGradient(0, 0, width, height);
      background.addColorStop(0, "#111827");
      background.addColorStop(1, "#090d14");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(148,163,184,.12)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(0, height * i / 5); ctx.lineTo(width, height * i / 5); ctx.stroke();
      }
      if (visualMode === "waveform") {
        ctx.beginPath();
        for (let i = 0; i < time.length; i++) {
          const x = i / (time.length - 1) * width;
          const y = (time[i] / 255) * height;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "#e87980"; ctx.lineWidth = 2; ctx.stroke();
      } else if (visualMode === "radial") {
        const cx = width / 2, cy = height / 2;
        const bars = 128;
        for (let i = 0; i < bars; i++) {
          const value = frequency[i * 3] / 255;
          const angle = i / bars * Math.PI * 2;
          const inner = 52, outer = inner + value * 118;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
          ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
          ctx.strokeStyle = `hsla(${i / bars * 300 + 330},85%,68%,.9)`;
          ctx.lineWidth = 2 + value * 2; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(232,121,128,.18)"; ctx.fill();
        ctx.strokeStyle = "#e87980"; ctx.lineWidth = 1.5; ctx.stroke();
      } else if (visualMode === "particles") {
        const count = 100;
        for (let i = 0; i < count; i++) {
          const value = frequency[(i * 7) % frequency.length] / 255;
          const x = (i * 83.17 % width);
          const y = (i * 47.73 % height);
          const radius = 1.5 + value * 8;
          ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${330 + value * 35},80%,68%,${0.3 + value * 0.65})`; ctx.fill();
        }
      } else {
        const bars = 100;
        const gap = 3;
        const barWidth = (width - gap * (bars - 1)) / bars;
        for (let i = 0; i < bars; i++) {
          const value = frequency[Math.floor(i * frequency.length / bars)] / 255;
          const barHeight = Math.max(2, value * height * 0.88);
          const x = i * (barWidth + gap);
          const gradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
          gradient.addColorStop(0, "#f5a2a6");
          gradient.addColorStop(1, "#a52c3b");
          ctx.fillStyle = gradient;
          ctx.fillRect(x, height - barHeight, barWidth, barHeight);
        }
      }
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [graphReady, visualMode]);

  const startRecording = async () => {
    const graph = await ensureGraph();
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === "undefined") return;
    const videoStream = canvas.captureStream(30);
    const stream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...graph.recordDestination.stream.getAudioTracks()
    ]);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType });
    chunksRef.current = [];
    recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `drix-visualizer-${new Date().toISOString().replace(/[:.]/g, "-")}.webm`;
      anchor.click();
      URL.revokeObjectURL(url);
      stream.getTracks().forEach(track => track.stop());
      setRecording(false);
    };
    recorder.start(250);
    recorderRef.current = recorder;
    setRecording(true);
  };

  const stopRecording = () => recorderRef.current?.stop();

  useEffect(() => () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    voicesRef.current.forEach(voice => voice.sources.forEach(source => {
      try { source.stop(); } catch { /* already stopped */ }
    }));
    graphRef.current?.context.close();
  }, []);

  return (
    <div className="space-y-5">
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
        <div className="overflow-hidden rounded-xl border border-white/[0.11] bg-[rgba(18,18,24,0.58)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.11] px-4 py-3">
            <div className="flex items-center gap-2"><AudioLines className="h-4 w-4 text-[#ff453a]"/><div><div className="text-sm font-semibold text-white">DRIX SYNTH ENGINE</div><div className="text-[10px] text-[#a1a1aa]">Polyphonic dual-oscillator Web Audio instrument</div></div></div>
            <div className="flex items-center gap-2 text-[10px] text-[#a1a1aa]"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/>{playingNotes.length} VOICES ACTIVE</div>
          </div>
          <div className="grid gap-4 p-4 md:grid-cols-2">
            <label className="space-y-2 text-xs text-[#a1a1aa]">Starter patch
              <select value={patchName} onChange={event => { const name = event.target.value as keyof typeof SOUND_PATCHES; const patch = SOUND_PATCHES[name]; setPatchName(name); setEngineMode("synth"); setWaveform(patch.waveform); setCutoff(patch.cutoff); setResonance(patch.resonance); setAttack(patch.attack); setRelease(patch.release); setDetune(patch.detune); setDrive(patch.drive); setDelayMix(patch.delayMix); setDelayTime(patch.delayTime); setLfoRate(patch.lfoRate); setLfoDepth(patch.lfoDepth); }} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 py-2 text-sm text-white">{Object.keys(SOUND_PATCHES).map(name => <option key={name} value={name}>{name}</option>)}</select>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Instrument mode
              <select value={engineMode} onChange={event => setEngineMode(event.target.value as "synth" | "sampler")} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 py-2 text-sm text-white"><option value="synth">Dual oscillator synthesizer</option><option value="sampler">Single-sample keyboard sampler</option></select>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Load a sample (C4 root note)
              <input type="file" accept="audio/*,.wav,.aif,.aiff,.mp3,.flac,.ogg" onChange={async event => { const file = event.target.files?.[0]; if (!file) return; const graph = await ensureGraph(); try { sampleBufferRef.current = await graph.context.decodeAudioData(await file.arrayBuffer()); setSampleName(file.name); setEngineMode("sampler"); } catch { setSampleName("Could not decode this audio file"); sampleBufferRef.current = null; } }} className="block w-full text-[10px] text-[#a1a1aa] file:mr-2 file:rounded file:border-0 file:bg-white/[0.06] file:px-2 file:py-1.5 file:text-[10px] file:text-white"/>
              <span className="block text-[10px] text-[#71717a]">{sampleName || "Choose a sample to play it chromatically from C4."}</span>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Oscillator waveform
              <select value={waveform} onChange={event => setWaveform(event.target.value as Waveform)} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 py-2 text-sm text-white">
                <option value="sawtooth">Sawtooth</option><option value="square">Square</option><option value="triangle">Triangle</option><option value="sine">Sine</option>
              </select>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Oscillator spread · {detune} cents
              <input aria-label="Oscillator spread" type="range" min="0" max="35" value={detune} onChange={event => setDetune(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Filter cutoff · {Math.round(cutoff)} Hz
              <input aria-label="Filter cutoff" type="range" min="80" max="18000" step="10" value={cutoff} onChange={event => setCutoff(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Resonance · {resonance.toFixed(1)}
              <input aria-label="Filter resonance" type="range" min="0.1" max="16" step="0.1" value={resonance} onChange={event => setResonance(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Attack · {attack} ms
              <input aria-label="Envelope attack" type="range" min="2" max="1000" step="2" value={attack} onChange={event => setAttack(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Release · {release} ms
              <input aria-label="Envelope release" type="range" min="30" max="2000" step="10" value={release} onChange={event => setRelease(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Saturation drive · {Math.round(drive * 100)}%
              <input aria-label="Saturation drive" type="range" min="0" max="0.8" step="0.01" value={drive} onChange={event => setDrive(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Delay send · {Math.round(delayMix * 100)}%
              <input aria-label="Delay mix" type="range" min="0" max="0.8" step="0.01" value={delayMix} onChange={event => setDelayMix(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Delay time · {delayTime} ms
              <input aria-label="Delay time" type="range" min="80" max="900" step="10" value={delayTime} onChange={event => setDelayTime(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa]">Filter modulation rate · {lfoRate.toFixed(2)} Hz
              <input aria-label="LFO rate" type="range" min="0.05" max="12" step="0.05" value={lfoRate} onChange={event => setLfoRate(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
            <label className="space-y-2 text-xs text-[#a1a1aa] md:col-span-2">LFO depth · {lfoDepth} cents
              <input aria-label="LFO depth" type="range" min="0" max="900" step="5" value={lfoDepth} onChange={event => setLfoDepth(Number(event.target.value))} className="w-full accent-[#d11a2a]"/>
            </label>
          </div>
          <div className="border-t border-white/[0.11] p-4">
            <div className="mb-3 flex items-center justify-between"><div className="text-xs font-semibold tracking-wide text-[#f5f5f7]">PERFORMANCE KEYBOARD</div><div className="text-[10px] text-[#a1a1aa]">Computer keys: A W S E D F T G Y H U J K</div></div>
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-13">
              {NOTES.map(note => <button key={note.midi} type="button" onPointerDown={event => { event.preventDefault(); void startNote(note.midi); }} onPointerUp={() => stopNote(note.midi)} onPointerLeave={() => stopNote(note.midi)} className={`min-h-20 rounded-md border px-1 py-2 text-center transition-colors ${playingNotes.includes(note.midi) ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white" : "border-white/[0.11] bg-white/[0.06] text-[#f5f5f7] hover:bg-white/[0.06]"}`}><span className="block text-xs font-semibold">{note.name}</span><span className="mt-1 block font-mono text-[9px] text-[#a1a1aa]">{note.midi}</span></button>)}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-4">
            <div className="mb-3 flex items-center gap-2"><Music2 className="h-4 w-4 text-[#ff453a]"/><div className="text-sm font-semibold text-white">INSTRUMENT ENGINE</div></div>
            <p className="text-xs leading-5 text-[#a1a1aa]">Dual-oscillator polyphonic synthesis or a chromatic single-sample instrument, with per-note envelopes, filter shaping, LFO filter modulation, waveshaper saturation and feedback delay. The signal is generated live by the browser audio engine.</p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-[10px]"><div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2"><div className="text-[#a1a1aa]">VOICE MODE</div><div className="mt-1 font-semibold text-white">Polyphonic</div></div><div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2"><div className="text-[#a1a1aa]">OUTPUT</div><div className="mt-1 font-semibold text-white">Live stereo</div></div></div>
          </div>
          <div className="rounded-xl border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-4">
            <div className="mb-3 flex items-center gap-2"><AudioLines className="h-4 w-4 text-[#ff453a]"/><div className="text-sm font-semibold text-white">AUDIO-REACTIVE VISUALIZER</div></div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {(["spectrum", "waveform", "radial", "particles"] as VisualMode[]).map(mode => <button key={mode} type="button" onClick={() => setVisualMode(mode)} className={`rounded border px-2.5 py-1.5 text-[10px] capitalize ${visualMode === mode ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white" : "border-white/[0.11] text-[#a1a1aa] hover:text-white"}`}>{mode}</button>)}
            </div>
            <canvas ref={canvasRef} width={960} height={320} className="aspect-[3/1] w-full rounded-lg border border-white/[0.11] bg-[rgba(8,8,12,0.68)]" aria-label="Live audio-reactive visualizer"/>
            <div className="mt-3 flex items-center justify-between gap-2"><div className="text-[10px] text-[#a1a1aa]">Live spectrum, waveform, radial and particle modes</div><div className="flex gap-1.5">{recording ? <button type="button" onClick={stopRecording} className="inline-flex items-center gap-1.5 rounded bg-[rgba(209,26,42,0.16)] px-3 py-2 text-[10px] font-semibold text-white"><Square className="h-3 w-3"/>Stop</button> : <button type="button" onClick={() => void startRecording()} className="inline-flex items-center gap-1.5 rounded bg-[#d11a2a] px-3 py-2 text-[10px] font-semibold text-white"><Radio className="h-3 w-3"/>Record WebM</button>}</div></div>
            <p className="mt-2 text-[9px] leading-4 text-[#71717a]">Recording captures the visualizer canvas and the synthesizer&apos;s audio stream. Output is WebM; MP4 export remains part of the video render pipeline.</p>
          </div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-4 py-3 text-[10px] text-[#a1a1aa]"><span>DRIX CREATIVE ENGINE · BROWSER AUDIO DSP</span><span>Use headphones at a comfortable listening level. Start audio from a key press to initialize the audio device.</span></div>
    </div>
  );
}
