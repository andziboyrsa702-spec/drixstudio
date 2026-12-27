"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CircleStop, Mic, Plus, RefreshCw, Unplug } from "lucide-react";
import { RemoteMusicianMonitor, type RemoteMonitorMix } from "@/components/audio/remote-musician-monitor";

type InputDevice = { deviceId: string; label: string };
type BroadcastIncident = { id: string; summary: string; source: string; occurredAt: string; acknowledgedAt: string | null };
const INCIDENTS_KEY = "drix_broadcast_incidents_v1";
type BusName = "MAIN" | "GROUP A" | "GROUP B";
type ChannelConfig = {
  id: string; name: string; deviceId: string; connected: boolean; recording: boolean;
  monitor: boolean; muted: boolean; solo: boolean; gain: number; pan: number;
  hpf: number; low: number; mid: number; midFreq: number; high: number;
  comp: boolean; threshold: number; bus: BusName;
};
type ChannelRuntime = {
  stream: MediaStream; source: MediaStreamAudioSourceNode; trim: GainNode;
  hpf: BiquadFilterNode; low: BiquadFilterNode; mid: BiquadFilterNode;
  high: BiquadFilterNode; compressor: DynamicsCompressorNode; fader: GainNode;
  panner: StereoPannerNode; analyser: AnalyserNode; monitor: GainNode;
  recorderDestination: MediaStreamAudioDestinationNode; busSend: GainNode; recorder?: MediaRecorder;
  chunks: Blob[];
};
const STRIP_ACCENTS = ["#ff4d63", "#ff9f43", "#ffd84d", "#4ade80", "#60a5fa", "#c084fc"] as const;

function RotaryKnob({
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  disabled,
  size = 38,
  ariaLabel,
  onChange
}: {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  size?: number;
  ariaLabel: string;
  onChange: (next: number) => void;
}) {
  const ratio = Math.max(0, Math.min(1, (value - min) / Math.max(0.0001, max - min)));
  const arcDeg = Math.round(ratio * 270);
  const rotateDeg = Math.round(ratio * 270 - 135);
  return (
    <label className={`flex flex-1 flex-col items-center gap-0.5 select-none ${disabled ? "opacity-55" : "cursor-pointer"}`}>
      <span
        className="relative flex items-center justify-center rounded-full p-[3px]"
        style={{
          width: size,
          height: size,
          background: `conic-gradient(from 225deg, #ff3b50 0 ${arcDeg}deg, #3a2a2f 0 270deg, transparent 0)`
        }}
      >
        <span
          className="relative block h-full w-full rounded-full"
          style={{
            background: "radial-gradient(circle at 35% 30%, #56505a, #141115)",
            transform: `rotate(${rotateDeg}deg)`
          }}
        >
          <span className="absolute left-1/2 top-[3px] h-[8px] w-[2px] -translate-x-1/2 rounded-full bg-white" />
        </span>
        <input
          type="range"
          aria-label={ariaLabel}
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={e => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </span>
      <span className="text-[9.5px] leading-tight text-[#a1a1aa]">{label}</span>
      <b className="font-mono text-[10px] font-semibold leading-tight text-white tabular-nums">{valueLabel}</b>
    </label>
  );
}

const makeChannel = (index: number): ChannelConfig => ({
  id: crypto.randomUUID(), name: `Input ${String(index + 1).padStart(2, "0")}`,
  deviceId: "", connected: false, recording: false, monitor: true, muted: false,
  solo: false, gain: 1, pan: 0, hpf: 80, low: 0, mid: 0, midFreq: 1000,
  high: 0, comp: false, threshold: -18, bus: "MAIN"
});

export function LiveInputConsole({ onRecorded }: { onRecorded: (blob: Blob, name: string) => void }) {
  const [devices, setDevices] = useState<InputDevice[]>([]);
  const [connectingIds, setConnectingIds] = useState<Record<string, boolean>>({});
  const [channels, setChannels] = useState<ChannelConfig[]>(() => Array.from({ length: 6 }, (_, i) => makeChannel(i)));
  const [meters, setMeters] = useState<Record<string, number>>({});
  const [rescueAlerts, setRescueAlerts] = useState<string[]>([]);
  const [incidents, setIncidents] = useState<BroadcastIncident[]>([]);
  const [backupDevices, setBackupDevices] = useState<Record<string, string>>({});
  const incidentsHydratedRef = useRef(false);
  const previousAlertsRef = useRef<string[]>([]);
  const silenceFramesRef = useRef<Record<string, number>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("Connect an audio input to create a live channel.");
  const [refreshing, setRefreshing] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const remoteGainRef = useRef<GainNode | null>(null);
  const remotePannerRef = useRef<StereoPannerNode | null>(null);
  const remoteMixRef = useRef<RemoteMonitorMix>({ gainDb: 0, pan: 0, muted: false });
  const busGainRefs = useRef<Record<BusName, GainNode | null>>({ MAIN: null, "GROUP A": null, "GROUP B": null });
  const [busLevels, setBusLevels] = useState<Record<BusName, number>>({ MAIN: 1, "GROUP A": 1, "GROUP B": 1 });
  const busLevelsRef = useRef(busLevels);
  busLevelsRef.current = busLevels;
  const [masterLevel, setMasterLevel] = useState(1);
  const masterLevelRef = useRef(masterLevel);
  masterLevelRef.current = masterLevel;
  const runtimeRef = useRef<Map<string, ChannelRuntime>>(new Map());
  const channelsRef = useRef(channels);
  channelsRef.current = channels;

  const applyRemoteMonitorMix = useCallback((mix: RemoteMonitorMix) => {
    remoteMixRef.current = mix;
    const now = contextRef.current?.currentTime ?? 0;
    remoteGainRef.current?.gain.setTargetAtTime(mix.muted ? 0 : Math.pow(10, mix.gainDb / 20), now, 0.02);
    remotePannerRef.current?.pan.setTargetAtTime(mix.pan, now, 0.02);
    const desktop = window.drixDesktop;
    if (desktop?.isDesktop) {
      void desktop.getAudioEngineStatus().then(status => {
        if (status.ready) return desktop.sendAudioEngineCommand("set-monitor-mix", mix);
        return null;
      }).then(result => {
        if (result && !result.ok) console.warn("Native monitor graph did not accept the remote mix:", result.error);
      }).catch(error => console.warn("Native monitor graph is unavailable for this remote mix:", error));
    }
  }, []);

  const recordIncident = useCallback((summary: string, source: string) => {
    setIncidents(current => {
      if (current.some(item => item.summary === summary && !item.acknowledgedAt)) return current;
      return [{ id: crypto.randomUUID(), summary, source, occurredAt: new Date().toISOString(), acknowledgedAt: null }, ...current].slice(0, 100);
    });
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(INCIDENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BroadcastIncident[];
        if (Array.isArray(parsed)) setIncidents(parsed.filter(item => item && typeof item.id === "string" && typeof item.summary === "string").slice(0, 100));
      }
    } catch { /* retain an empty local incident history */ }
    incidentsHydratedRef.current = true;
  }, []);
  useEffect(() => {
    if (!incidentsHydratedRef.current) return;
    try { localStorage.setItem(INCIDENTS_KEY, JSON.stringify(incidents)); } catch { /* storage may be unavailable */ }
  }, [incidents]);
  useEffect(() => {
    for (const alert of rescueAlerts) if (!previousAlertsRef.current.includes(alert)) recordIncident(alert, "live-rescue");
    previousAlertsRef.current = rescueAlerts;
  }, [rescueAlerts, recordIncident]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      setError("Audio input discovery is not supported in this environment.");
      return;
    }
    setRefreshing(true);
    try {
      const found = await navigator.mediaDevices.enumerateDevices();
      const inputs = found.filter(item => item.kind === "audioinput").map((item, i) => ({
        deviceId: item.deviceId,
        label: item.label || `Audio input ${i + 1}`
      }));
      setDevices(inputs);
      setChannels(current => current.map((channel, index) => ({
        ...channel,
        deviceId: channel.deviceId || inputs[index]?.deviceId || ""
      })));
      setError("");
      setNotice(`Detected ${inputs.length} audio input device(s). Select an input for each channel.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not enumerate audio inputs.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshDevices();
    const onChange = () => void refreshDevices();
    navigator.mediaDevices?.addEventListener?.("devicechange", onChange);
    return () => navigator.mediaDevices?.removeEventListener?.("devicechange", onChange);
  }, [refreshDevices]);

  const getContext = useCallback(() => {
    if (!contextRef.current) contextRef.current = new AudioContext();
    if (!masterGainRef.current) {
      masterGainRef.current = contextRef.current.createGain();
      masterGainRef.current.gain.value = masterLevelRef.current;
      remoteGainRef.current = contextRef.current.createGain();
      remoteGainRef.current.gain.value = remoteMixRef.current.muted ? 0 : Math.pow(10, remoteMixRef.current.gainDb / 20);
      remotePannerRef.current = contextRef.current.createStereoPanner();
      remotePannerRef.current.pan.value = remoteMixRef.current.pan;
      masterGainRef.current.connect(remoteGainRef.current);
      remoteGainRef.current.connect(remotePannerRef.current);
      remotePannerRef.current.connect(contextRef.current.destination);
    }
    for (const bus of ["MAIN", "GROUP A", "GROUP B"] as const) {
      if (!busGainRefs.current[bus]) {
        const gain = contextRef.current.createGain();
        gain.gain.value = busLevelsRef.current[bus];
        gain.connect(masterGainRef.current);
        busGainRefs.current[bus] = gain;
      }
    }
    if (contextRef.current.state === "suspended") void contextRef.current.resume();
    return contextRef.current;
  }, []);

  const patchChannel = useCallback((id: string, patch: Partial<ChannelConfig>) => {
    setChannels(current => current.map(channel => channel.id === id ? { ...channel, ...patch } : channel));
    const runtime = runtimeRef.current.get(id);
    if (!runtime) return;
    const now = contextRef.current?.currentTime ?? 0;
    const current = channelsRef.current.find(c => c.id === id);
    const merged = current ? { ...current, ...patch } : null;
    if (merged && (patch.gain !== undefined || patch.muted !== undefined)) {
      runtime.fader.gain.setTargetAtTime(merged.muted ? 0 : merged.gain, now, 0.015);
    }
    if (patch.pan !== undefined) runtime.panner.pan.setTargetAtTime(patch.pan, now, 0.015);
    if (patch.bus !== undefined) {
      const destination = busGainRefs.current[patch.bus];
      if (destination) {
        try { runtime.busSend.disconnect(); } catch { /* no previous route */ }
        runtime.busSend.connect(destination);
      }
    }
    if (patch.hpf !== undefined) runtime.hpf.frequency.setTargetAtTime(patch.hpf, now, 0.015);
    if (patch.low !== undefined) runtime.low.gain.setTargetAtTime(patch.low, now, 0.015);
    if (patch.mid !== undefined) runtime.mid.gain.setTargetAtTime(patch.mid, now, 0.015);
    if (patch.midFreq !== undefined) runtime.mid.frequency.setTargetAtTime(patch.midFreq, now, 0.015);
    if (patch.high !== undefined) runtime.high.gain.setTargetAtTime(patch.high, now, 0.015);
    if (patch.comp !== undefined || patch.threshold !== undefined) {
      const current = channelsRef.current.find(c => c.id === id);
      runtime.compressor.threshold.setTargetAtTime(patch.comp === false ? 0 : (patch.threshold ?? current?.threshold ?? -18), now, 0.015);
      runtime.compressor.ratio.setTargetAtTime(patch.comp === false ? 1 : 3, now, 0.015);
    }
  }, []);

  const disconnectChannel = useCallback((id: string) => {
    const runtime = runtimeRef.current.get(id);
    if (runtime) {
      try { if (runtime.recorder?.state === "recording") runtime.recorder.stop(); } catch { /* recorder already stopped */ }
      runtime.stream.getTracks().forEach(track => track.stop());
      for (const node of [runtime.source, runtime.trim, runtime.hpf, runtime.low, runtime.mid, runtime.high,
        runtime.compressor, runtime.fader, runtime.panner, runtime.analyser, runtime.monitor, runtime.busSend, runtime.recorderDestination]) {
        try { node.disconnect(); } catch { /* already disconnected */ }
      }
      runtimeRef.current.delete(id);
    }
    setChannels(current => current.map(channel => channel.id === id ? { ...channel, connected: false, recording: false } : channel));
    setMeters(current => { const next = { ...current }; delete next[id]; return next; });
    delete silenceFramesRef.current[id];
    setRescueAlerts(current => current.filter(alert => !alert.startsWith(`${channelsRef.current.find(channel => channel.id === id)?.name || "Input"}:`)));
  }, []);

  const connectChannel = useCallback(async (channel: ChannelConfig) => {
    if (connectingIds[channel.id]) return;
    setConnectingIds(prev => ({ ...prev, [channel.id]: true }));
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Live audio capture is unavailable. Use a secure origin or the desktop app.");
      const preferredId = channel.deviceId && devices.some(d => d.deviceId === channel.deviceId) ? channel.deviceId : "";
      const attempts: (MediaTrackConstraints | true)[] = [
        ...(preferredId ? [{ deviceId: { exact: preferredId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }] : []),
        ...(preferredId ? [{ deviceId: { ideal: preferredId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }] : []),
        { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        true
      ];
      let stream: MediaStream | null = null;
      let lastErr: unknown = null;
      for (const audio of attempts) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio, video: false });
          break;
        } catch (attemptErr) {
          lastErr = attemptErr;
        }
      }
      if (!stream) throw lastErr instanceof Error ? lastErr : new Error("Could not connect this audio input.");
      const realDeviceId = stream.getAudioTracks()[0]?.getSettings?.().deviceId || channel.deviceId;
      const realLabel = stream.getAudioTracks()[0]?.label || "audio input";
      const ctx = getContext();
      if (ctx.state === "suspended") {
        await Promise.race([ctx.resume(), new Promise<void>(resolve => setTimeout(resolve, 1000))]);
      }
      const source = ctx.createMediaStreamSource(stream);
      const trim = ctx.createGain(); trim.gain.value = 1;
      const hpf = ctx.createBiquadFilter(); hpf.type = "highpass"; hpf.frequency.value = channel.hpf;
      const low = ctx.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 120; low.gain.value = channel.low;
      const mid = ctx.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = channel.midFreq; mid.Q.value = 0.9; mid.gain.value = channel.mid;
      const high = ctx.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 8000; high.gain.value = channel.high;
      const compressor = ctx.createDynamicsCompressor(); compressor.threshold.value = channel.comp ? channel.threshold : 0;
      compressor.ratio.value = channel.comp ? 3 : 1; compressor.knee.value = 6;
      const fader = ctx.createGain(); fader.gain.value = channel.muted ? 0 : channel.gain;
      const panner = ctx.createStereoPanner(); panner.pan.value = channel.pan;
      const analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
      const monitor = ctx.createGain(); monitor.gain.value = channel.monitor ? 1 : 0;
      const recorderDestination = ctx.createMediaStreamDestination();
      const busSend = ctx.createGain();
      const initialBus = busGainRefs.current[channel.bus] ?? masterGainRef.current ?? ctx.destination;
      source.connect(trim); trim.connect(hpf); hpf.connect(low); low.connect(mid); mid.connect(high);
      high.connect(compressor); compressor.connect(fader); fader.connect(panner);
      panner.connect(analyser); analyser.connect(monitor); monitor.connect(busSend);
      busSend.connect(initialBus);
      panner.connect(recorderDestination);
      const runtime: ChannelRuntime = {
        stream, source, trim, hpf, low, mid, high, compressor, fader, panner,
        analyser, monitor, recorderDestination, busSend, chunks: []
      };
      runtimeRef.current.set(channel.id, runtime);
      stream.getAudioTracks()[0]?.addEventListener("ended", () => {
        recordIncident(channel.name + ": input device stream ended unexpectedly.", "device-disconnect");
        disconnectChannel(channel.id);
      }, { once: true });
      setChannels(current => current.map(item => item.id === channel.id ? { ...item, deviceId: realDeviceId, connected: true } : item));
      setError("");
      setNotice(`${channel.name} connected (${realLabel}). Signal is processed locally on this device.`);
      await refreshDevices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect this audio input.");
    } finally {
      setConnectingIds(prev => ({ ...prev, [channel.id]: false }));
    }
  }, [connectingIds, devices, disconnectChannel, getContext, refreshDevices, recordIncident]);

  const switchToBackup = useCallback(async (channel: ChannelConfig) => {
    const backupId = backupDevices[channel.id];
    const backup = devices.find(device => device.deviceId === backupId);
    if (!backup || !backupId || backupId === channel.deviceId) return;
    if (channel.recording) { setError("Stop channel recording before switching the backup source."); return; }
    if (channel.connected) disconnectChannel(channel.id);
    const nextChannel = { ...channel, deviceId: backupId, connected: false, recording: false };
    setChannels(current => current.map(item => item.id === channel.id ? nextChannel : item));
    recordIncident(channel.name + ": operator approved source switch to " + backup.label + ".", "approved-backup-switch");
    setNotice("Operator approved backup source for " + channel.name + ": " + backup.label + ".");
    await connectChannel(nextChannel);
  }, [backupDevices, devices, disconnectChannel, connectChannel, recordIncident]);
  const toggleRecord = useCallback((channel: ChannelConfig) => {
    const runtime = runtimeRef.current.get(channel.id);
    if (!runtime) return;
    if (runtime.recorder?.state === "recording") {
      runtime.recorder.stop();
      return;
    }
    try {
      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
      const mimeType = preferred.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(runtime.recorderDestination.stream, mimeType ? { mimeType } : undefined);
      runtime.chunks = [];
      recorder.ondataavailable = event => { if (event.data.size) runtime.chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(runtime.chunks, { type: recorder.mimeType || "audio/webm" });
        if (blob.size) onRecorded(blob, channel.name);
        setChannels(current => current.map(item => item.id === channel.id ? { ...item, recording: false } : item));
        setNotice(`Recorded processed input from ${channel.name}.`);
      };
      runtime.recorder = recorder;
      recorder.start(250);
      setChannels(current => current.map(item => item.id === channel.id ? { ...item, recording: true } : item));
      setNotice(`Recording ${channel.name} after its channel processing chain.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start input recording.");
    }
  }, [onRecorded]);

  useEffect(() => {
    let frame = 0;
    let tick = 0;
    const dataById = new Map<string, Float32Array<ArrayBuffer>>();
    const draw = () => {
      tick += 1;
      const next: Record<string, number> = {};
      for (const [id, runtime] of runtimeRef.current) {
        let data: Float32Array<ArrayBuffer> | undefined = dataById.get(id);
        if (!data || data.length !== runtime.analyser.fftSize) {
          data = new Float32Array(runtime.analyser.fftSize);
          dataById.set(id, data);
        }
        runtime.analyser.getFloatTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
        next[id] = Math.min(1, peak);
        silenceFramesRef.current[id] = peak < 0.001 ? (silenceFramesRef.current[id] || 0) + 1 : 0;
      }
      if (tick % 4 === 0) {
        setMeters(next);
        const alerts: string[] = [];
        for (const channel of channelsRef.current) {
          if (!channel.connected) continue;
          const peak = next[channel.id] || 0;
          if (peak >= 0.98) alerts.push(`${channel.name}: peak is within 0.2 dB of full scale; check preamp gain.`);
          if ((silenceFramesRef.current[channel.id] || 0) >= 120) alerts.push(`${channel.name}: sustained near-silence detected; check cable, source and input selection.`);
        }
        setRescueAlerts(alerts);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => () => {
    for (const runtime of runtimeRef.current.values()) {
      try { if (runtime.recorder?.state === "recording") runtime.recorder.stop(); } catch { /* no-op */ }
      runtime.stream.getTracks().forEach(track => track.stop());
    }
    runtimeRef.current.clear();
    try { masterGainRef.current?.disconnect(); } catch { /* already disconnected */ }
    masterGainRef.current = null;
    for (const bus of ["MAIN", "GROUP A", "GROUP B"] as const) {
      try { busGainRefs.current[bus]?.disconnect(); } catch { /* already disconnected */ }
      busGainRefs.current[bus] = null;
    }
    void contextRef.current?.close();
  }, []);

  useEffect(() => {
    const ctx = contextRef.current;
    if (ctx && masterGainRef.current) masterGainRef.current.gain.setTargetAtTime(masterLevel, ctx.currentTime, 0.015);
  }, [masterLevel]);

  useEffect(() => {
    const ctx = contextRef.current;
    if (!ctx) return;
    for (const bus of ["MAIN", "GROUP A", "GROUP B"] as const) {
      const gain = busGainRefs.current[bus];
      if (gain) gain.gain.setTargetAtTime(busLevels[bus], ctx.currentTime, 0.015);
    }
  }, [busLevels]);

  const addChannel = () => {
    if (channels.length >= 16) return;
    setChannels(current => [...current, makeChannel(current.length)]);
  };
  const anySolo = channels.some(channel => channel.solo);
  useEffect(() => {
    const now = contextRef.current?.currentTime ?? 0;
    for (const channel of channels) {
      const runtime = runtimeRef.current.get(channel.id);
      if (!runtime) continue;
      const monitorOn = channel.monitor && !channel.muted && (!anySolo || channel.solo);
      runtime.monitor.gain.setTargetAtTime(monitorOn ? 1 : 0, now, 0.015);
    }
  }, [channels, anySolo]);
  return (
    <div className="space-y-4">
      <section className="space-y-2.5" aria-label="Live hardware input console">
        {/* Section 02 Header */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-[12px] font-bold text-[#ff6b7d]">02</span>
          <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-white">Live Input Console</h2>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void refreshDevices()} disabled={refreshing} className="studio-keycap inline-flex h-[36px] items-center gap-1.5 rounded-[9px] px-3 text-[12px] font-medium text-[#f5f5f7] disabled:opacity-50 cursor-pointer">
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Refresh I/O
            </button>
            {(["GROUP A", "GROUP B"] as const).map(bus => (
              <label key={bus} className="flex h-[36px] items-center gap-2 rounded-[9px] border border-white/[0.12] bg-[rgba(12,12,16,0.58)] px-2.5 text-[10px] font-semibold tracking-[0.06em] text-[#a1a1aa]">
                <span>{bus}</span>
                <input aria-label={`${bus} bus level`} type="range" min={0} max={150} value={Math.round(busLevels[bus] * 100)} onChange={event => setBusLevels(current => ({ ...current, [bus]: Number(event.target.value) / 100 }))} className="studio-slider w-[74px]" />
                <span className="w-8 text-right font-mono text-[11px] font-medium text-white tabular-nums">{Math.round(busLevels[bus] * 100)}%</span>
              </label>
            ))}
            <label className="flex h-[36px] items-center gap-2 rounded-[9px] border border-white/[0.12] bg-[rgba(12,12,16,0.58)] px-2.5 text-[10px] font-semibold tracking-[0.06em] text-[#a1a1aa]">
              <span>MAIN OUT</span>
              <input aria-label="Live input master output level" type="range" min={0} max={150} value={Math.round(masterLevel * 100)} onChange={event => setMasterLevel(Number(event.target.value) / 100)} className="studio-slider w-[74px]" />
              <span className="w-8 text-right font-mono text-[11px] font-medium text-white tabular-nums">{Math.round(masterLevel * 100)}%</span>
            </label>
            <button type="button" onClick={addChannel} disabled={channels.length >= 16} className="inline-flex h-[36px] items-center gap-1.5 rounded-[9px] bg-[#d11a2a] px-3.5 text-[12px] font-bold text-white shadow-[0_6px_18px_rgba(209,26,42,0.28)] hover:bg-[#e02435] disabled:opacity-40 cursor-pointer">
              <Plus className="h-3.5 w-3.5" /> Add input channel
            </button>
          </div>
        </div>

        {/* Status & Broadcast Incidents Banner */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[12px] border border-[#245237] bg-[#0f1d15] px-4 py-2.5 text-[11.5px]">
          <span className="text-[#6ee7a0]">
            <b>{devices.length > 0 ? `${devices.length} audio input device${devices.length === 1 ? "" : "s"} detected.` : notice}</b>
            {devices.length > 0 && " Select an input for each channel."}
          </span>
          <span className="text-[#a1a1aa]">
            DRIX Live Rescue is monitoring for near-full-scale peaks and sustained silence.
          </span>
          <span className="ml-auto font-semibold text-white tabular-nums">Broadcast incidents · {incidents.length}</span>
          <span className="text-[#a1a1aa]">Saved locally on this workstation</span>
        </div>

        {error ? <div role="alert" className="rounded-[10px] border border-[#ff3746]/45 bg-[rgba(209,26,42,0.12)] px-4 py-2 text-[11.5px] text-[#ff4d63]">{error}</div> : null}

        {rescueAlerts.length > 0 && (
          <div role="status" aria-live="polite" className="rounded-[10px] border border-[#ffd60a]/40 bg-[rgba(255,214,10,0.08)] px-4 py-2.5">
            <div className="mb-1 text-[10px] font-semibold tracking-wide text-[#ffd60a]">DRIX LIVE RESCUE · ATTENTION REQUIRED</div>
            <ul className="space-y-1">{rescueAlerts.map(alert => <li key={alert} className="text-[11px] text-[#ffd60a]">{alert}</li>)}</ul>
            <p className="mt-1 text-[10px] text-[#a1a1aa]">Alerts only: DRIX will not change gain, mute channels or switch devices automatically.</p>
          </div>
        )}

        {incidents.length > 0 && (
          <details className="rounded-[10px] border border-white/[0.10] bg-[rgba(12,12,16,0.58)] px-3.5 py-2">
            <summary className="cursor-pointer text-[11px] font-medium text-[#f5f5f7]">View broadcast incident history ({incidents.length})</summary>
            <ul className="mt-2 space-y-1.5">
              {incidents.slice(0, 8).map(item => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-white/[0.08] bg-[rgba(8,8,12,0.72)] px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="text-[10.5px] text-[#f5f5f7]">{item.summary}</div>
                    <div className="text-[9.5px] text-[#71717a]">{new Date(item.occurredAt).toLocaleString()} · {item.source}</div>
                  </div>
                  {item.acknowledgedAt ? (
                    <span className="text-[9.5px] font-medium text-[#6ee7a0]">ACKNOWLEDGED</span>
                  ) : (
                    <button type="button" onClick={() => setIncidents(current => current.map(entry => entry.id === item.id ? { ...entry, acknowledgedAt: new Date().toISOString() } : entry))} className="rounded border border-[#ffd60a]/40 px-2 py-1 text-[9.5px] text-[#ffd60a] cursor-pointer">Acknowledge</button>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* 6-Column Vertical Channel Strips */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {channels.map((channel, index) => {
            const level = meters[channel.id] ?? 0;
            const db = level > 0 ? 20 * Math.log10(level) : -70;
            const audible = channel.connected && channel.monitor && !channel.muted && (!anySolo || channel.solo);
            const accent = STRIP_ACCENTS[index % STRIP_ACCENTS.length];
            const panLabel = channel.pan < -0.02 ? `L${Math.round(-channel.pan * 100)}` : channel.pan > 0.02 ? `R${Math.round(channel.pan * 100)}` : "C";

            return (
              <div
                key={channel.id}
                className="flex min-w-0 flex-col gap-2 overflow-hidden rounded-[14px] border border-white/[0.11] bg-gradient-to-b from-[rgba(30,28,36,0.78)] to-[rgba(14,14,18,0.82)] px-2.5 pb-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              >
                <span className="-mx-2.5 h-[4px] shrink-0" style={{ backgroundColor: accent }} />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#a1a1aa]">IN {String(index + 1).padStart(2, "0")}</span>
                  <span className={`text-[9.5px] font-semibold ${channel.connected ? "text-[#6ee7a0]" : "text-[#a1a1aa]"}`}>{channel.connected ? "LIVE" : "OFFLINE"}</span>
                </div>

                <input
                  aria-label={`Input ${index + 1} channel name`}
                  value={channel.name}
                  onChange={event => patchChannel(channel.id, { name: event.target.value })}
                  className="h-[32px] w-full rounded-[8px] border border-white/[0.12] bg-[rgba(8,8,12,0.78)] px-2 text-[12px] font-bold text-white"
                />

                <label className="flex flex-col gap-1">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.09em] text-[#a1a1aa]">Route to</span>
                  <select aria-label={`${channel.name} output bus`} value={channel.bus} onChange={event => patchChannel(channel.id, { bus: event.target.value as BusName })} className="h-[32px] w-full rounded-[8px] border border-white/[0.12] bg-[rgba(8,8,12,0.78)] px-2 text-[11px] text-[#f5f5f7]">
                    <option value="MAIN">Main L/R</option>
                    <option value="GROUP A">Group A</option>
                    <option value="GROUP B">Group B</option>
                  </select>
                </label>

                <select aria-label={`Input ${index + 1} hardware device`} value={channel.deviceId} onChange={event => patchChannel(channel.id, { deviceId: event.target.value })} disabled={channel.connected} className="h-[32px] w-full rounded-[8px] border border-white/[0.12] bg-[rgba(8,8,12,0.78)] px-2 text-[11px] text-[#f5f5f7] disabled:opacity-60">
                  <option value="">System default input</option>
                  {devices.map((device, i) => <option key={device.deviceId || i} value={device.deviceId}>{device.label}</option>)}
                </select>

                <label className="flex flex-col gap-1">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.09em] text-[#a1a1aa]">Approved backup</span>
                  <select aria-label={channel.name + " backup source"} value={backupDevices[channel.id] || ""} onChange={event => setBackupDevices(current => ({ ...current, [channel.id]: event.target.value }))} className="h-[32px] w-full rounded-[8px] border border-white/[0.12] bg-[rgba(8,8,12,0.78)] px-2 text-[11px] text-[#f5f5f7]">
                    <option value="">Choose backup input</option>
                    {devices.filter(device => device.deviceId !== channel.deviceId).map(device => <option key={device.deviceId} value={device.deviceId}>{device.label}</option>)}
                  </select>
                </label>

                <button
                  type="button"
                  disabled={channel.recording || !backupDevices[channel.id] || !devices.some(device => device.deviceId === backupDevices[channel.id])}
                  onClick={() => void switchToBackup(channel)}
                  className="h-[32px] w-full rounded-[8px] border border-white/[0.12] bg-[rgba(255,255,255,0.05)] px-2 text-[10.5px] font-medium text-[#e5c15a] disabled:opacity-55 cursor-pointer"
                >
                  {channel.recording ? "Stop REC to switch" : "Approve & switch source"}
                </button>

                <div className="flex gap-1">
                  {channel.connected ? (
                    <button type="button" onClick={() => disconnectChannel(channel.id)} className="inline-flex h-[34px] flex-1 items-center justify-center gap-1 rounded-[8px] border border-[#ff3746]/45 bg-[rgba(209,26,42,0.20)] text-[11px] font-semibold text-[#ff4d63] cursor-pointer">
                      <Unplug className="h-3 w-3" /> Disconnect
                    </button>
                  ) : (
                    <button type="button" disabled={Boolean(connectingIds[channel.id])} onClick={() => void connectChannel(channel)} className="inline-flex h-[34px] flex-1 items-center justify-center gap-1 rounded-[8px] border border-[#22a355] bg-[#15803d] text-[11px] font-semibold text-white hover:bg-[#1a9648] disabled:opacity-50 cursor-pointer">
                      <Mic className="h-3 w-3" /> {connectingIds[channel.id] ? "Connecting…" : "Connect input"}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!channel.connected}
                    onClick={() => toggleRecord(channel)}
                    className={`h-[34px] rounded-[8px] border px-2 text-[10.5px] font-semibold disabled:opacity-45 cursor-pointer ${channel.recording ? "border-[#ff4d63] bg-[#d11a2a] text-white" : "border-white/[0.12] bg-[rgba(255,255,255,0.05)] text-[#f5f5f7]"}`}
                  >
                    {channel.recording ? <CircleStop className="inline h-3.5 w-3.5" /> : "REC"}
                  </button>
                </div>

                {/* Rotary EQ / Dynamics / Pan Knobs */}
                <div className="flex items-start gap-1">
                  <RotaryKnob label="High-pass" valueLabel={`${channel.hpf} Hz`} value={channel.hpf} min={20} max={300} step={5} ariaLabel={`${channel.name} high pass filter`} disabled={!channel.connected} onChange={v => patchChannel(channel.id, { hpf: v })} />
                  <RotaryKnob label="Mid freq" valueLabel={`${channel.midFreq} Hz`} value={channel.midFreq} min={150} max={8000} step={50} ariaLabel={`${channel.name} mid frequency`} disabled={!channel.connected} onChange={v => patchChannel(channel.id, { midFreq: v })} />
                </div>

                <div className="flex items-start gap-0.5">
                  <RotaryKnob size={32} label="Low" valueLabel={channel.low.toFixed(1)} value={channel.low} min={-12} max={12} step={0.5} ariaLabel={`${channel.name} Low EQ`} disabled={!channel.connected} onChange={v => patchChannel(channel.id, { low: v })} />
                  <RotaryKnob size={32} label="Mid" valueLabel={channel.mid.toFixed(1)} value={channel.mid} min={-12} max={12} step={0.5} ariaLabel={`${channel.name} Mid EQ`} disabled={!channel.connected} onChange={v => patchChannel(channel.id, { mid: v })} />
                  <RotaryKnob size={32} label="High" valueLabel={channel.high.toFixed(1)} value={channel.high} min={-12} max={12} step={0.5} ariaLabel={`${channel.name} High EQ`} disabled={!channel.connected} onChange={v => patchChannel(channel.id, { high: v })} />
                </div>

                <label className="flex items-center justify-between text-[10.5px] text-[#f5f5f7]">
                  <span>Compressor · {channel.comp ? "ON" : "OFF"}</span>
                  <input type="checkbox" checked={channel.comp} onChange={event => patchChannel(channel.id, { comp: event.target.checked })} disabled={!channel.connected} className="accent-[#d11a2a]" />
                </label>

                <div className="flex items-start gap-1">
                  <RotaryKnob label="Threshold" valueLabel={`${channel.threshold} dB`} value={channel.threshold} min={-48} max={0} step={1} ariaLabel={`${channel.name} compressor threshold`} disabled={!channel.connected || !channel.comp} onChange={v => patchChannel(channel.id, { threshold: v })} />
                  <RotaryKnob label="Pan" valueLabel={panLabel} value={channel.pan} min={-1} max={1} step={0.01} ariaLabel={`${channel.name} pan`} disabled={!channel.connected} onChange={v => patchChannel(channel.id, { pan: v })} />
                </div>

                {/* Vertical Fader + Segmented Level Meter */}
                <div className="flex items-center justify-center gap-2.5 rounded-[10px] bg-[rgba(6,6,10,0.78)] py-2.5">
                  <input
                    type="range"
                    aria-label={`${channel.name} digital trim`}
                    min={0}
                    max={2}
                    step={0.01}
                    value={channel.gain}
                    disabled={!channel.connected}
                    onChange={event => patchChannel(channel.id, { gain: Number(event.target.value) })}
                    className="studio-slider h-[116px] w-4 cursor-pointer [writing-mode:vertical-lr] [direction:rtl] disabled:opacity-50"
                  />
                  <div className="relative h-[116px] w-2 overflow-hidden rounded-[3px]" style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 4px, #000 4px 6px)" }}>
                    <div
                      className={`absolute bottom-0 left-0 right-0 ${db > -6 ? "bg-[#ff4d63]" : db > -18 ? "bg-[#ffd84d]" : "bg-[#4ade80]"}`}
                      style={{ height: `${Math.round(level * 100)}%` }}
                    />
                  </div>
                  <div className="flex flex-col items-center gap-0.5 tabular-nums">
                    <b className="font-mono text-[11px] font-semibold text-white">{channel.gain.toFixed(2)}×</b>
                    <span className="font-mono text-[9.5px] text-[#a1a1aa]">{db <= -69 ? "−∞" : db.toFixed(1)} dBFS</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  <button type="button" aria-pressed={channel.muted} onClick={() => patchChannel(channel.id, { muted: !channel.muted })} disabled={!channel.connected} className={`h-[30px] rounded-[8px] border text-[10.5px] font-medium disabled:opacity-45 cursor-pointer ${channel.muted ? "border-[#ff3746]/50 bg-[#d11a2a] text-white" : "border-white/[0.12] bg-[rgba(255,255,255,0.05)] text-[#f5f5f7]"}`}>Mute</button>
                  <button type="button" aria-pressed={channel.solo} onClick={() => patchChannel(channel.id, { solo: !channel.solo })} disabled={!channel.connected} className={`h-[30px] rounded-[8px] border text-[10.5px] font-medium disabled:opacity-45 cursor-pointer ${channel.solo ? "border-[#e9a21b] bg-[#e9a21b] text-[#09090b]" : "border-white/[0.12] bg-[rgba(255,255,255,0.05)] text-[#f5f5f7]"}`}>Solo</button>
                  <button type="button" aria-pressed={channel.monitor} onClick={() => patchChannel(channel.id, { monitor: !channel.monitor })} disabled={!channel.connected} className={`h-[30px] rounded-[8px] border text-[10.5px] font-medium disabled:opacity-45 cursor-pointer ${channel.monitor ? "border-white/[0.16] bg-[rgba(255,255,255,0.08)] text-[#6ee7a0]" : "border-white/[0.12] bg-[rgba(255,255,255,0.05)] text-[#a1a1aa]"}`}>Mon</button>
                </div>

                <span className="text-center text-[10px] text-[#a1a1aa]">
                  {audible ? "Monitoring to output" : channel.connected ? "Input active · muted" : "Connect a hardware input"}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <RemoteMusicianMonitor onLocalMix={applyRemoteMonitorMix} />
    </div>
  );
}
