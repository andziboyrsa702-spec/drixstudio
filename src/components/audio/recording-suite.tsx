"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Mic, Square, Trash2 } from "lucide-react";

type Take = { id: string; name: string; blob: Blob; url: string; seconds: number; sampleRate: number };

type Props = { onRecorded: (blob: Blob, name: string) => void };

function encodePcm24(left: Float32Array, right: Float32Array, sampleRate: number): Blob {
  const channels = 2;
  const dataBytes = left.length * channels * 3;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const write = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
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
      view.setUint8(offset++, pcm & 255); view.setUint8(offset++, (pcm >> 8) & 255); view.setUint8(offset++, (pcm >> 16) & 255);
    }
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function RecordingSuite({ onRecorded }: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("default");
  const [inputName, setInputName] = useState("Lead Vocal");
  const [preRoll, setPreRoll] = useState(2);
  const [countdown, setCountdown] = useState(0);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [takes, setTakes] = useState<Take[]>([]);
  const [monitor, setMonitor] = useState(false);
  const [message, setMessage] = useState("Arm an input and record a clean performance.");
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletRef = useRef<AudioWorkletNode | null>(null);
  const monitorGainRef = useRef<GainNode | null>(null);
  const chunksRef = useRef<Array<{ left: Float32Array; right: Float32Array }>>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);\n  const takesRef = useRef<Take[]>([]);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingRef = useRef(false);

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter(item => item.kind === "audioinput"));
    } catch { setMessage("Input devices could not be enumerated in this browser."); }
  }, []);

  useEffect(() => {
    takesRef.current = takes;
  }, [takes]);

  useEffect(() => {
    void refreshDevices();
    navigator.mediaDevices?.addEventListener?.("devicechange", refreshDevices);
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", refreshDevices);
      if (timerRef.current) clearInterval(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
      try { sourceRef.current?.disconnect(); workletRef.current?.disconnect(); monitorGainRef.current?.disconnect(); } catch { /* already stopped */ }
      streamRef.current?.getTracks().forEach(track => track.stop());
      if (contextRef.current && contextRef.current.state !== "closed") void contextRef.current.close();
      takesRef.current.forEach(take => URL.revokeObjectURL(take.url));
      takesRef.current = [];
    };
  }, [refreshDevices]);

  const stopAndSave = useCallback(async () => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    setRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
    try { sourceRef.current?.disconnect(); workletRef.current?.disconnect(); monitorGainRef.current?.disconnect(); } catch { /* already disconnected */ }
    await new Promise(resolve => setTimeout(resolve, 0));
    workletRef.current?.port.close();
    streamRef.current?.getTracks().forEach(track => track.stop());
    const context = contextRef.current;
    const sampleRate = context?.sampleRate ?? 48000;
    const chunks = chunksRef.current;
    chunksRef.current = [];
    const total = chunks.reduce((sum, chunk) => sum + chunk.left.length, 0);
    if (!total) { setMessage("No audio frames were captured. Check the selected input and permissions."); return; }
    const left = new Float32Array(total); const right = new Float32Array(total);
    let cursor = 0;
    for (const chunk of chunks) { left.set(chunk.left, cursor); right.set(chunk.right, cursor); cursor += chunk.left.length; }
    const blob = encodePcm24(left, right, sampleRate);
    const name = inputName.trim() || `Take ${takesRef.current.length + 1}`;
    const take: Take = { id: crypto.randomUUID(), name, blob, url: URL.createObjectURL(blob), seconds: total / sampleRate, sampleRate };
    setTakes(previous => [...previous, take]);
    onRecorded(blob, name);
    setMessage(`Captured ${name} · stereo 24-bit PCM · ${sampleRate.toLocaleString()} Hz.`);
    if (context && context.state !== "closed") await context.close();
    contextRef.current = null; streamRef.current = null; sourceRef.current = null; workletRef.current = null; monitorGainRef.current = null;
  }, [inputName, onRecorded]);

  const beginCapture = useCallback(async () => {
    let pendingStream: MediaStream | null = null;
    let pendingContext: AudioContext | null = null;
    try {
      const constraints: MediaTrackConstraints = {
        echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 }
      };
      if (deviceId !== "default") constraints.deviceId = { exact: deviceId };
      const stream = await navigator.mediaDevices.getUserMedia({ audio: constraints });
      pendingStream = stream;
      streamRef.current = stream;
      const context = new AudioContext({ sampleRate: 48000 });
      pendingContext = context;
      contextRef.current = context;
      await context.audioWorklet.addModule("/audio/drix-live-dsp.js");
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const recorder = new AudioWorkletNode(context, "drix-pcm-recorder", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2 });
      const silent = context.createGain(); silent.gain.value = 0;
      const monitorGain = context.createGain(); monitorGain.gain.value = monitor ? 0.65 : 0;
      recorder.port.onmessage = event => {
        const data = event.data as { left?: Float32Array; right?: Float32Array };
        if (data.left && data.right && recordingRef.current) chunksRef.current.push({ left: data.left, right: data.right });
      };
      source.connect(recorder); recorder.connect(silent); silent.connect(context.destination);
      if (monitor) { source.connect(monitorGain); monitorGain.connect(context.destination); }
      sourceRef.current = source; workletRef.current = recorder; monitorGainRef.current = monitorGain;
      chunksRef.current = []; recordingRef.current = true; setRecording(true); setSeconds(0);
      timerRef.current = setInterval(() => setSeconds(value => value + 1), 1000);
      setMessage("Recording input directly to PCM. Use headphones if input monitoring is enabled.");
      await refreshDevices();
    } catch (error) {
      try { sourceRef.current?.disconnect(); workletRef.current?.disconnect(); monitorGainRef.current?.disconnect(); } catch { /* partial graph */ }
      pendingStream?.getTracks().forEach(track => track.stop());
      if (pendingContext && pendingContext.state !== "closed") await pendingContext.close().catch(() => undefined);
      streamRef.current = null; contextRef.current = null; sourceRef.current = null; workletRef.current = null; monitorGainRef.current = null;
      setMessage(`Could not start recording: ${error instanceof Error ? error.message : "Microphone permission or device error"}`);
    }
  }, [deviceId, monitor, refreshDevices]);

  const removeTake = (id: string) => {
    setTakes(current => {
      const removed = current.find(take => take.id === id);
      if (removed) URL.revokeObjectURL(removed.url);
      return current.filter(take => take.id !== id);
    });
  };

  const startRecording = () => {
    if (recording || countdown > 0) return;
    let remaining = Math.max(0, Math.min(10, preRoll));
    setCountdown(remaining);
    if (remaining === 0) { void beginCapture(); return; }
    countdownRef.current = setInterval(() => {
      remaining -= 1; setCountdown(remaining);
      if (remaining <= 0) { if (countdownRef.current) clearInterval(countdownRef.current); void beginCapture(); }
    }, 1000);
  };

  return (
    <section className="studio-panel overflow-hidden rounded-md border border-[#39424f]" aria-label="DRIX professional recording suite">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#39424f] bg-[#151a22] px-4 py-3">
        <div><div className="text-[12px] font-semibold tracking-wide text-white">DRIX RECORDING SUITE</div><div className="mt-1 text-[10px] text-[#8f9bad]">Vocal · instruments · overdubs · original performances</div></div>
        <span className="rounded border border-[#355344] bg-[#14251d] px-2 py-1 text-[9px] text-[#8bd4aa]">24-BIT PCM CAPTURE</span>
      </div>
      <div className="grid gap-3 p-4 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-3">
          <label className="block space-y-1 text-[10px] text-[#9eabba]">RECORD INPUT
            <select value={deviceId} onChange={event => setDeviceId(event.target.value)} disabled={recording || countdown > 0} className="w-full rounded border border-[#394657] bg-[#10161e] px-3 py-2 text-[11px] text-white">
              <option value="default">System default input</option>
              {devices.map((device, index) => <option key={device.deviceId || index} value={device.deviceId}>{device.label || `Input ${index + 1}`}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-[10px] text-[#9eabba]">TRACK / PERFORMANCE NAME
            <input value={inputName} onChange={event => setInputName(event.target.value)} className="w-full rounded border border-[#394657] bg-[#10161e] px-3 py-2 text-[11px] text-white" placeholder="Lead Vocal, Guitar, Piano…" />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-[10px] text-[#9eabba]">PRE-ROLL
              <select value={preRoll} onChange={event => setPreRoll(Number(event.target.value))} className="ml-2 rounded border border-[#394657] bg-[#10161e] px-2 py-1.5 text-[10px] text-white">
                {[0,1,2,3,4,5,8,10].map(value => <option key={value} value={value}>{value}s</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[10px] text-[#aeb8c8]"><input type="checkbox" checked={monitor} onChange={event => setMonitor(event.target.checked)} disabled={recording || countdown > 0}/> Input monitor</label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={startRecording} disabled={recording || countdown > 0} className="inline-flex items-center gap-2 rounded bg-[#b83b44] px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-40"><Mic size={14}/>{countdown > 0 ? `Starting in ${countdown}` : "Record take"}</button>
            <button type="button" onClick={() => void stopAndSave()} disabled={!recording} className="inline-flex items-center gap-2 rounded border border-[#596474] px-3 py-2 text-[11px] text-white disabled:opacity-40"><Square size={12}/>Stop & save</button>
            <span className="font-mono text-[11px] text-[#e5eaf1]">{String(Math.floor(seconds / 60)).padStart(2,"0")}:{String(seconds % 60).padStart(2,"0")}</span>
          </div>
        </div>
        <div className="rounded border border-[#303b49] bg-[#0c1118] p-3">
          <div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-semibold text-[#dbe3ed]">TAKE PLAYLIST</span><span className="text-[9px] text-[#7f8da0]">{takes.length} takes</span></div>
          {takes.length === 0 ? <p className="py-5 text-center text-[10px] text-[#748195]">Your recorded vocal and instrument takes will appear here.</p> : <div className="max-h-48 space-y-2 overflow-y-auto">
            {takes.map((take, index) => <div key={take.id} className="flex items-center gap-2 rounded border border-[#2c3744] bg-[#131a23] p-2">
              <span className="w-5 font-mono text-[9px] text-[#7e8da1]">{String(index + 1).padStart(2,"0")}</span><div className="min-w-0 flex-1"><div className="truncate text-[10px] text-white">{take.name}</div><div className="text-[9px] text-[#7f8da0]">{take.seconds.toFixed(1)}s · {take.sampleRate.toLocaleString()} Hz · 24-bit WAV</div></div>
              <audio controls preload="none" src={take.url} className="h-7 w-28"/>
              <a href={take.url} download={`${take.name.replace(/[^a-z0-9-_ ]/gi,"").trim() || "DRIX-Take"}.wav`} aria-label={`Download ${take.name}`} className="rounded p-1.5 text-[#aeb8c8] hover:text-white"><Download size={13}/></a>
              <button type="button" onClick={() => removeTake(take.id)} aria-label={`Remove ${take.name}`} className="rounded p-1.5 text-[#aeb8c8] hover:text-[#ef858b]"><Trash2 size={13}/></button>
            </div>)}
          </div>}
        </div>
      </div>
      <div className="border-t border-[#303b49] px-4 py-2 text-[10px] text-[#8c9aab]">{message}</div>
      <p className="px-4 pb-3 text-[9px] leading-relaxed text-[#68778b]">Input monitoring can cause feedback through speakers; use headphones and start with a low monitor level. Browser recording is PCM-based; native ASIO/WASAPI low-latency routing and hardware round-trip validation remain separate engine work.</p>
    </section>
  );
}
