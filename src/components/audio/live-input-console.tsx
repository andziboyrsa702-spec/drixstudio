"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, CircleStop, Mic, Plus, RefreshCw, Unplug } from "lucide-react";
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
const makeChannel = (index: number): ChannelConfig => ({
  id: crypto.randomUUID(), name: `Input ${String(index + 1).padStart(2, "0")}`,
  deviceId: "", connected: false, recording: false, monitor: true, muted: false,
  solo: false, gain: 1, pan: 0, hpf: 80, low: 0, mid: 0, midFreq: 1000,
  high: 0, comp: false, threshold: -18, bus: "MAIN"
});

export function LiveInputConsole({ onRecorded }: { onRecorded: (blob: Blob, name: string) => void }) {
  const [devices, setDevices] = useState<InputDevice[]>([]);
  const [connectingIds, setConnectingIds] = useState<Record<string, boolean>>({});
  const [channels, setChannels] = useState<ChannelConfig[]>(() => Array.from({ length: 8 }, (_, i) => makeChannel(i)));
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
    <section className="studio-panel overflow-hidden rounded-md border border-white/[0.11]" aria-label="Live hardware input console">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-4 py-3">
        <div className="flex items-center gap-2">
          <AudioLines className="h-4 w-4 text-[#ff453a]" />
          <div><h2 className="text-[12px] font-semibold text-[#f5f5f7]">LIVE INPUT CONSOLE</h2>
            <p className="text-[10px] text-[#a1a1aa]">Hardware inputs · subgroup routing · channel processing · multichannel capture</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void refreshDevices()} disabled={refreshing} className="rounded border border-white/[0.11] px-2.5 py-1.5 text-[10px] text-[#f5f5f7] disabled:opacity-50">
            <RefreshCw className={`mr-1 inline h-3 w-3 ${refreshing ? "animate-spin" : ""}`}/> Refresh I/O
          </button>
          {(["GROUP A", "GROUP B"] as const).map(bus => <label key={bus} className="flex items-center gap-1 rounded border border-white/[0.11] px-2 py-1 text-[9px] text-[#a1a1aa]">
            {bus}
            <input aria-label={`${bus} bus level`} type="range" min={0} max={150} value={Math.round(busLevels[bus] * 100)} onChange={event => setBusLevels(current => ({ ...current, [bus]: Number(event.target.value) / 100 }))} className="studio-slider w-14"/>
            <span className="w-7 text-right font-mono">{Math.round(busLevels[bus] * 100)}%</span>
          </label>)}
          <label className="flex items-center gap-2 rounded border border-white/[0.11] px-2 py-1 text-[9px] text-[#a1a1aa]">
            MAIN OUT
            <input aria-label="Live input master output level" type="range" min={0} max={150} value={Math.round(masterLevel * 100)} onChange={event => setMasterLevel(Number(event.target.value) / 100)} className="studio-slider w-20"/>
            <span className="w-8 text-right font-mono">{Math.round(masterLevel * 100)}%</span>
          </label>
          <button type="button" onClick={addChannel} disabled={channels.length >= 16} className="rounded border border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] px-2.5 py-1.5 text-[10px] font-semibold text-white disabled:opacity-40">
            <Plus className="mr-1 inline h-3 w-3"/> Add input channel
          </button>
        </div>
      </div>
      <div className="border-b border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-4 py-2 text-[10px] text-[#a1a1aa]">
        {notice} {devices.length > 0 ? <span className="ml-1 text-[#30d158]">{devices.length} device(s) detected</span> : null}
      </div>
      {error ? <div role="alert" className="border-b border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] px-4 py-2 text-[11px] text-[#ff453a]">{error}</div> : null}
      {rescueAlerts.length > 0 ? <div role="status" aria-live="polite" className="border-b border-[#ffd60a]/40 bg-[rgba(18,18,24,0.58)] px-4 py-2"><div className="mb-1 text-[9px] font-semibold tracking-wide text-[#ffd60a]">DRIX LIVE RESCUE · ATTENTION REQUIRED</div><ul className="space-y-1">{rescueAlerts.map(alert => <li key={alert} className="text-[10px] text-[#ffd60a]">{alert}</li>)}</ul><p className="mt-1 text-[9px] text-[#ffd60a]">Alerts only: DRIX will not change gain, mute channels or switch devices automatically.</p></div> : <div className="border-b border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-4 py-1.5 text-[9px] text-[#a1a1aa]">DRIX LIVE RESCUE · Monitoring connected inputs for near-full-scale peaks and sustained silence.</div>}
      <div className="border-b border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-4 py-2">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-[9px] font-semibold tracking-wide text-[#f5f5f7]">BROADCAST INCIDENT HISTORY · {incidents.length}</span><span className="text-[8px] text-[#a1a1aa]">Saved locally on this workstation</span></div>
        {incidents.length ? <ul className="space-y-1.5">{incidents.slice(0, 8).map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 py-1.5"><div className="min-w-0"><div className="text-[9px] text-[#f5f5f7]">{item.summary}</div><div className="text-[8px] text-[#71717a]">{new Date(item.occurredAt).toLocaleString()} · {item.source}</div></div>{item.acknowledgedAt ? <span className="text-[8px] text-[#30d158]">ACKNOWLEDGED</span> : <button type="button" onClick={() => setIncidents(current => current.map(entry => entry.id === item.id ? { ...entry, acknowledgedAt: new Date().toISOString() } : entry))} className="rounded border border-[#ffd60a]/40 px-2 py-1 text-[8px] text-[#ffd60a]">Acknowledge</button>}</li>)}</ul> : <p className="text-[9px] text-[#71717a]">No incidents recorded yet. Live Rescue events will appear here.</p>}
      </div>
      <div className="overflow-x-auto bg-[rgba(8,8,12,0.68)] p-2">
        <div className="flex min-w-max items-stretch gap-2">
          {channels.map((channel, index) => {
            const level = meters[channel.id] ?? 0;
            const db = level > 0 ? 20 * Math.log10(level) : -70;
            const audible = channel.connected && channel.monitor && !channel.muted && (!anySolo || channel.solo);
            return <div key={channel.id} className="flex w-[204px] shrink-0 flex-col gap-2 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2">
              <div className="flex items-center justify-between border-b border-white/[0.11] pb-2">
                <span className="font-mono text-[9px] text-[#a1a1aa]">IN {String(index + 1).padStart(2, "0")}</span>
                <span className={`rounded px-1.5 py-0.5 text-[8px] ${channel.connected ? "bg-[rgba(48,209,88,0.14)] text-[#30d158]" : "bg-white/[0.06] text-[#a1a1aa]"}`}>{channel.connected ? "CONNECTED" : "OFFLINE"}</span>
              </div>
              <input aria-label={`Input ${index + 1} channel name`} value={channel.name} onChange={event => patchChannel(channel.id, { name: event.target.value })} className="w-full rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 py-1.5 text-[11px] font-semibold text-white"/>
              <label className="space-y-1 text-[8px] text-[#a1a1aa]">ROUTE TO
                <select aria-label={`${channel.name} output bus`} value={channel.bus} onChange={event => patchChannel(channel.id, { bus: event.target.value as BusName })} className="w-full rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-1.5 py-1.5 text-[9px] text-[#f5f5f7]">
                  <option value="MAIN">Main L/R</option><option value="GROUP A">Group A</option><option value="GROUP B">Group B</option>
                </select>
              </label>
              <select aria-label={`Input ${index + 1} hardware device`} value={channel.deviceId} onChange={event => patchChannel(channel.id, { deviceId: event.target.value })} disabled={channel.connected} className="w-full rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-1.5 py-1.5 text-[9px] text-[#f5f5f7]">
                <option value="">System default input</option>
                {devices.map((device, i) => <option key={device.deviceId || i} value={device.deviceId}>{device.label}</option>)}
              </select>
              <div className="space-y-1 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-1.5">
                <label className="block text-[8px] text-[#a1a1aa]">APPROVED BACKUP SOURCE
                  <select aria-label={channel.name + " backup source"} value={backupDevices[channel.id] || ""} onChange={event => setBackupDevices(current => ({ ...current, [channel.id]: event.target.value }))} className="mt-1 w-full rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-1.5 py-1.5 text-[9px] text-[#f5f5f7]">
                    <option value="">Choose backup input</option>
                    {devices.filter(device => device.deviceId !== channel.deviceId).map(device => <option key={device.deviceId} value={device.deviceId}>{device.label}</option>)}
                  </select>
                </label>
                <button type="button" disabled={channel.recording || !backupDevices[channel.id] || !devices.some(device => device.deviceId === backupDevices[channel.id])} onClick={() => void switchToBackup(channel)} className="w-full rounded border border-[#ffd60a]/40 bg-[rgba(18,18,24,0.58)] py-1.5 text-[9px] text-[#ffd60a] disabled:opacity-40">{channel.recording ? "Stop recording to switch source" : "Operator approve & switch source"}</button>
              </div>
              <div className="flex gap-1">
                {channel.connected ? <button type="button" onClick={() => disconnectChannel(channel.id)} className="flex-1 rounded border border-white/[0.16] bg-[rgba(209,26,42,0.16)] py-1.5 text-[9px] text-[#ff453a]"><Unplug className="mr-1 inline h-3 w-3"/> Disconnect</button>
                  : <button type="button" disabled={Boolean(connectingIds[channel.id])} onClick={() => void connectChannel(channel)} className="flex-1 rounded border border-[#30d158]/45 bg-[#1f9d45] py-1.5 text-[9px] font-semibold text-white hover:bg-[#24b850] disabled:opacity-50 cursor-pointer"><Mic className="mr-1 inline h-3 w-3"/> {connectingIds[channel.id] ? "Connecting…" : "Connect input"}</button>}
                <button type="button" disabled={!channel.connected} onClick={() => toggleRecord(channel)} className={`rounded border px-2 py-1.5 text-[9px] disabled:opacity-30 ${channel.recording ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white" : "border-white/[0.11] text-[#f5f5f7]"}`}>
                  {channel.recording ? <CircleStop className="inline h-3 w-3"/> : "REC"}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded bg-[rgba(8,8,12,0.68)]"><div className={`h-full ${db > -6 ? "bg-[#d11a2a]" : db > -18 ? "bg-[#ffd60a]" : "bg-[#30d158]"}`} style={{ width: `${level * 100}%` }}/></div>
                <span className="w-10 text-right font-mono text-[8px] text-[#a1a1aa]">{db <= -69 ? "-∞" : db.toFixed(1)} dBFS</span>
              </div>
              <label className="space-y-1 text-[9px] text-[#a1a1aa]">Digital channel level · {channel.gain.toFixed(2)}×
                <input aria-label={`${channel.name} digital trim`} type="range" min={0} max={2} step={0.01} value={channel.gain} onChange={event => patchChannel(channel.id, { gain: Number(event.target.value) })} className="studio-slider w-full" disabled={!channel.connected}/>
              </label>
              <label className="space-y-1 text-[9px] text-[#a1a1aa]">High-pass · {channel.hpf} Hz
                <input aria-label={`${channel.name} high pass filter`} type="range" min={20} max={300} step={5} value={channel.hpf} onChange={event => patchChannel(channel.id, { hpf: Number(event.target.value) })} className="studio-slider w-full" disabled={!channel.connected}/>
              </label>
              <div className="grid grid-cols-3 gap-1">
                {([["Low", "low"], ["Mid", "mid"], ["High", "high"]] as const).map(([label, key]) => <label key={key} className="text-center text-[8px] text-[#a1a1aa]">{label}<input aria-label={`${channel.name} ${label} EQ`} type="range" min={-12} max={12} step={0.5} value={channel[key]} onChange={event => patchChannel(channel.id, { [key]: Number(event.target.value) })} className="studio-slider w-full" disabled={!channel.connected}/><span className="font-mono">{channel[key] > 0 ? "+" : ""}{channel[key].toFixed(1)}</span></label>)}
              </div>
              <label className="space-y-1 text-[9px] text-[#a1a1aa]">Mid frequency · {channel.midFreq} Hz
                <input aria-label={`${channel.name} mid frequency`} type="range" min={150} max={8000} step={50} value={channel.midFreq} onChange={event => patchChannel(channel.id, { midFreq: Number(event.target.value) })} className="studio-slider w-full" disabled={!channel.connected}/>
              </label>
              <label className="flex items-center justify-between text-[9px] text-[#a1a1aa]"><span>Compressor · {channel.comp ? "ON" : "OFF"}</span><input type="checkbox" checked={channel.comp} onChange={event => patchChannel(channel.id, { comp: event.target.checked })} disabled={!channel.connected}/></label>
              <label className="space-y-1 text-[9px] text-[#a1a1aa]">Threshold · {channel.threshold} dB
                <input aria-label={`${channel.name} compressor threshold`} type="range" min={-48} max={0} value={channel.threshold} onChange={event => patchChannel(channel.id, { threshold: Number(event.target.value) })} className="studio-slider w-full" disabled={!channel.connected || !channel.comp}/>
              </label>
              <label className="space-y-1 text-[9px] text-[#a1a1aa]">Pan · {channel.pan < 0 ? `L${Math.round(-channel.pan * 100)}` : channel.pan > 0 ? `R${Math.round(channel.pan * 100)}` : "C"}
                <input aria-label={`${channel.name} pan`} type="range" min={-1} max={1} step={0.01} value={channel.pan} onChange={event => patchChannel(channel.id, { pan: Number(event.target.value) })} className="studio-slider w-full" disabled={!channel.connected}/>
              </label>
              <div className="grid grid-cols-3 gap-1">
                <button type="button" aria-pressed={channel.muted} onClick={() => patchChannel(channel.id, { muted: !channel.muted })} disabled={!channel.connected} className={`rounded border py-1 text-[9px] ${channel.muted ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.16)] text-white" : "border-white/[0.11] text-[#a1a1aa]"} disabled:opacity-30`}>MUTE</button>
                <button type="button" aria-pressed={channel.solo} onClick={() => patchChannel(channel.id, { solo: !channel.solo })} disabled={!channel.connected} className={`rounded border py-1 text-[9px] ${channel.solo ? "border-[#ffd60a]/40 bg-[rgba(255,214,10,0.14)] text-white" : "border-white/[0.11] text-[#a1a1aa]"} disabled:opacity-30`}>SOLO</button>
                <button type="button" aria-pressed={channel.monitor} onClick={() => patchChannel(channel.id, { monitor: !channel.monitor })} disabled={!channel.connected} className={`rounded border py-1 text-[9px] ${channel.monitor ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#30d158]" : "border-white/[0.11] text-[#a1a1aa]"} disabled:opacity-30`}>MON</button>
              </div>
              <div className="text-[8px] text-[#71717a]">{audible ? "Monitoring to system output" : channel.connected ? "Input active · monitor muted" : "Connect a hardware input"}</div>
            </div>;
          })}
        </div>
      </div>
      <RemoteMusicianMonitor onLocalMix={applyRemoteMonitorMix} />
      <div className="border-t border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-4 py-2 text-[9px] leading-relaxed text-[#a1a1aa]">
        Hardware note: connect microphones and instruments through an audio interface or USB input. Device selection and available channels are supplied by the operating system. Phantom power, analogue preamp gain, ASIO/CoreAudio channel mapping and hardware routing must be controlled on compatible interface hardware; this browser-based console does not pretend to switch those controls.
      </div>
    </section>
  );
}
