"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type NativeDevice = {
  api: string;
  id: number;
  name: string;
  inputChannels: number;
  outputChannels: number;
  sampleRates: number[];
  preferredSampleRate: number;
};

type NativeApi = { id: string; name: string };
type EngineMetrics = {
  running?: boolean;
  sampleRate?: number;
  bufferFrames?: number;
  inputChannels?: number;
  outputChannels?: number;
  cueOutputControls?: number;
  reportedStreamLatencyMs?: number;
  callbacks?: number;
  inputOverflows?: number;
  outputUnderflows?: number;
  callbackOverruns?: number;
  maxCallbackDurationUs?: number;
  maxStreamClockJitterUs?: number;
  streamClockDiscontinuities?: number;
  streamClockDriftPpmEstimate?: number;
};

export function NativeAudioEnginePanel() {
  const [isDesktop, setIsDesktop] = useState(false);
  const [engineReady, setEngineReady] = useState(false);
  const [apis, setApis] = useState<NativeApi[]>([]);
  const [devices, setDevices] = useState<NativeDevice[]>([]);
  const [api, setApi] = useState("wasapi");
  const [inputDeviceId, setInputDeviceId] = useState("");
  const [outputDeviceId, setOutputDeviceId] = useState("");
  const [inputChannels, setInputChannels] = useState(2);
  const [outputChannels, setOutputChannels] = useState(2);
  const [inputFirstChannel, setInputFirstChannel] = useState(0);
  const [outputFirstChannel, setOutputFirstChannel] = useState(0);
  const [sampleRate, setSampleRate] = useState(48000);
  const [bufferFrames, setBufferFrames] = useState(128);
  const [routeInput, setRouteInput] = useState(0);
  const [routeOutput, setRouteOutput] = useState(0);
  const [routeGain, setRouteGain] = useState(1);
  const [cueLeftOutput, setCueLeftOutput] = useState(2);
  const [cueRightOutput, setCueRightOutput] = useState(3);
  const [cueGainDb, setCueGainDb] = useState(0);
  const [cueMuted, setCueMuted] = useState(false);
  const [metrics, setMetrics] = useState<EngineMetrics>({});
  const [message, setMessage] = useState("Native hardware engine is not started.");
  const [busy, setBusy] = useState(false);

  const apiDevices = useMemo(() => devices.filter(device => device.api === api), [devices, api]);
  const inputDevices = useMemo(() => apiDevices.filter(device => device.inputChannels > 0), [apiDevices]);
  const outputDevices = useMemo(() => apiDevices.filter(device => device.outputChannels > 0), [apiDevices]);
  const selectedInput = inputDevices.find(device => String(device.id) === inputDeviceId);
  const selectedOutput = outputDevices.find(device => String(device.id) === outputDeviceId);
  const apiAvailable = apis.some(item => item.id === api);
  const hardwareWarning = (metrics.inputOverflows ?? 0) > 0 || (metrics.outputUnderflows ?? 0) > 0 ||
    (metrics.callbackOverruns ?? 0) > 0 || (metrics.streamClockDiscontinuities ?? 0) > 0;

  const refreshDevices = useCallback(async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop) return;
    const result = await desktop.sendAudioEngineCommand("list-devices", { api: "all" });
    if (!result.ok) throw new Error(String(result.error || "Unable to enumerate audio devices."));
    const nextApis = Array.isArray(result.apis) ? result.apis as NativeApi[] : [];
    const nextDevices = Array.isArray(result.devices) ? result.devices as NativeDevice[] : [];
    setApis(nextApis);
    setDevices(nextDevices);
    const selectedApi = nextApis.some(item => item.id === api) ? api : (nextApis[0]?.id || "wasapi");
    setApi(selectedApi);
    setInputDeviceId(String(nextDevices.find(item => item.api === selectedApi && item.inputChannels > 0)?.id ?? ""));
    setOutputDeviceId(String(nextDevices.find(item => item.api === selectedApi && item.outputChannels > 0)?.id ?? ""));
    setMessage(`Found ${nextDevices.length} device(s) across ${nextApis.length} audio API(s).`);
  }, [api]);

  const refreshMetrics = useCallback(async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop || !engineReady) return;
    const result = await desktop.sendAudioEngineCommand("get-metrics");
    if (result.ok) setMetrics(result as EngineMetrics);
  }, [engineReady]);

  useEffect(() => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop) return;
    setIsDesktop(true);
    void desktop.getAudioEngineStatus().then(status => {
      setEngineReady(Boolean(status.ready));
      if (status.ready) setMessage("Native audio engine is ready.");
    });
    const unsubscribe = desktop.onAudioEngineStatus(status => {
      if (status.status === "ready") {
        setEngineReady(true);
        setMessage(status.detail || "Native audio engine ready.");
      } else if (status.status === "stopped") {
        setEngineReady(false);
        setMetrics({});
        setMessage(status.detail || "Native audio engine stopped.");
      } else if (status.status === "error") {
        setMessage(status.detail || "Native audio engine error.");
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!engineReady || !metrics.running) return;
    const timer = window.setInterval(() => { void refreshMetrics(); }, 1000);
    return () => window.clearInterval(timer);
  }, [engineReady, metrics.running, refreshMetrics]);

  const startEngine = async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop) return;
    setBusy(true);
    try {
      const result = await desktop.startAudioEngine();
      if (!result.ok) throw new Error(result.error || "Native engine could not start.");
      setEngineReady(true);
      await refreshDevices();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Native engine startup failed.");
    } finally {
      setBusy(false);
    }
  };

  const connectHardware = async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop || !selectedInput || !selectedOutput) return;
    setBusy(true);
    try {
      const result = await desktop.sendAudioEngineCommand("open-stream", {
        api,
        inputDeviceId: selectedInput.id,
        outputDeviceId: selectedOutput.id,
        inputChannels,
        outputChannels,
        inputFirstChannel,
        outputFirstChannel,
        sampleRate,
        bufferFrames
      });
      if (!result.ok) throw new Error(String(result.error || "The audio driver refused this stream."));
      setMessage(`Connected ${api.toUpperCase()} at ${String(result.sampleRate)} Hz · ${String(result.bufferFrames)} frames.`);
      await refreshMetrics();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to connect the selected interface.");
    } finally {
      setBusy(false);
    }
  };

  const disconnectHardware = async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop) return;
    setBusy(true);
    try {
      const result = await desktop.sendAudioEngineCommand("close-stream");
      if (!result.ok) throw new Error(String(result.error || "Unable to close audio stream."));
      setMetrics({});
      setMessage("Hardware stream disconnected.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to disconnect audio hardware.");
    } finally {
      setBusy(false);
    }
  };

  const applyRoute = async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop) return;
    const result = await desktop.sendAudioEngineCommand("set-routing", {
      inputChannel: routeInput,
      outputChannel: routeOutput,
      gain: routeGain
    });
    setMessage(result.ok ? `Input ${routeInput + 1} routed to physical output ${routeOutput + 1}.` : String(result.error || "Routing update failed."));
  };

  const applyCueOutput = async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop || !metrics.running) return;
    if (cueLeftOutput === cueRightOutput) {
      setMessage("Choose two different stream output channels for the stereo cue pair.");
      return;
    }
    if (cueLeftOutput < 0 || cueRightOutput < 0 || cueLeftOutput >= (metrics.outputChannels ?? 0) || cueRightOutput >= (metrics.outputChannels ?? 0)) {
      setMessage("Cue output channels must be inside the currently open hardware stream.");
      return;
    }
    const left = await desktop.sendAudioEngineCommand("set-output-control", { outputChannel: cueLeftOutput, gainDb: cueGainDb, muted: cueMuted });
    if (!left.ok) { setMessage(String(left.error || "Left cue output update failed.")); return; }
    const right = await desktop.sendAudioEngineCommand("set-output-control", { outputChannel: cueRightOutput, gainDb: cueGainDb, muted: cueMuted });
    if (!right.ok) { setMessage(String(right.error || "Right cue output update failed.")); return; }
    setMessage(`Cue output pair ${cueLeftOutput + 1}/${cueRightOutput + 1} updated on the native hardware stream.`);
  };

  const stopEngine = async () => {
    const desktop = window.drixDesktop;
    if (!desktop?.isDesktop) return;
    await desktop.stopAudioEngine();
    setEngineReady(false);
    setMetrics({});
    setMessage("Native audio engine stopped.");
  };

  if (!isDesktop) {
    return (
      <section className="studio-card rounded-[16px] border border-white/[0.10] p-3.5 text-[11.5px] text-[#a1a1aa]">
        <h3 className="text-[13px] font-semibold text-white">Native Hardware I/O</h3>
        <p className="mt-1.5 leading-relaxed">Physical ASIO/WASAPI device control is available in the DRIX STUDIO desktop build. Set phantom power, preamp gain and channel mapping on your interface.</p>
      </section>
    );
  }

  return (
    <section className="mb-4 space-y-3 rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-4" aria-label="Native audio hardware engine">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[13px] font-semibold tracking-wide text-[#f5f5f7]">Native Hardware I/O</h2>
          <p className="mt-1 text-[10px] text-[#a1a1aa]">Direct physical device discovery, duplex streams and output-channel routing.</p>
        </div>
        <span className={`rounded border px-2 py-1 font-mono text-[9px] ${engineReady ? "border-emerald-700 text-emerald-300" : "border-white/[0.16] text-[#a1a1aa]"}`}>
          {engineReady ? "ENGINE READY" : "ENGINE STOPPED"}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || engineReady} onClick={() => void startEngine()} className="rounded border border-white/[0.16] bg-white/[0.05] px-3 py-2 text-[10px] text-white disabled:opacity-40">Start Native Engine</button>
        <button type="button" disabled={busy || !engineReady} onClick={() => void refreshDevices().catch(error => setMessage(error.message))} className="rounded border border-white/[0.11] bg-white/[0.06] px-3 py-2 text-[10px] text-[#f5f5f7] disabled:opacity-40">Refresh Devices</button>
        <button type="button" disabled={busy || !engineReady} onClick={() => void stopEngine()} className="rounded border border-white/[0.11] bg-white/[0.06] px-3 py-2 text-[10px] text-[#f5f5f7] disabled:opacity-40">Stop Engine</button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-[10px] text-[#a1a1aa]">
          <span>Audio driver API</span>
          <select value={api} onChange={event => { const nextApi = event.target.value; setApi(nextApi); setInputDeviceId(String(devices.find(device => device.api === nextApi && device.inputChannels > 0)?.id ?? "")); setOutputDeviceId(String(devices.find(device => device.api === nextApi && device.outputChannels > 0)?.id ?? "")); }} disabled={!engineReady} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white">
            {apis.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <div className="flex items-end text-[10px] text-[#a1a1aa]">
          {apiAvailable ? `${api.toUpperCase()} backend compiled into this build.` : "Selected driver backend is not present in this build."}
        </div>
        <label className="space-y-1 text-[10px] text-[#a1a1aa]">
          <span>Physical input device</span>
          <select value={inputDeviceId} onChange={event => setInputDeviceId(event.target.value)} disabled={!engineReady} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white">
            {inputDevices.map(device => <option key={device.id} value={device.id}>{device.name} · {device.inputChannels} inputs</option>)}
          </select>
        </label>
        <label className="space-y-1 text-[10px] text-[#a1a1aa]">
          <span>Physical output device</span>
          <select value={outputDeviceId} onChange={event => setOutputDeviceId(event.target.value)} disabled={!engineReady} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white">
            {outputDevices.map(device => <option key={device.id} value={device.id}>{device.name} · {device.outputChannels} outputs</option>)}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <label className="space-y-1 text-[9px] text-[#a1a1aa]">Input channels<input type="number" min={1} max={64} value={inputChannels} onChange={event => setInputChannels(Number(event.target.value))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
        <label className="space-y-1 text-[9px] text-[#a1a1aa]">Output channels<input type="number" min={1} max={64} value={outputChannels} onChange={event => setOutputChannels(Number(event.target.value))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
        <label className="space-y-1 text-[9px] text-[#a1a1aa]">Input start channel<input type="number" min={0} max={63} value={inputFirstChannel} onChange={event => setInputFirstChannel(Number(event.target.value))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
        <label className="space-y-1 text-[9px] text-[#a1a1aa]">Output start channel<input type="number" min={0} max={63} value={outputFirstChannel} onChange={event => setOutputFirstChannel(Number(event.target.value))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
        <label className="space-y-1 text-[9px] text-[#a1a1aa]">Sample rate<input type="number" min={8000} max={192000} step={1000} value={sampleRate} onChange={event => setSampleRate(Number(event.target.value))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-[9px] text-[#a1a1aa]">Buffer frames<input type="number" min={16} max={4096} value={bufferFrames} onChange={event => setBufferFrames(Number(event.target.value))} className="w-28 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
        <button type="button" disabled={busy || !engineReady || !selectedInput || !selectedOutput || !apiAvailable} onClick={() => void connectHardware()} className="rounded border border-white/[0.16] bg-white/[0.05] px-3 py-2 text-[10px] text-white disabled:opacity-40">Connect Hardware Stream</button>
        <button type="button" disabled={busy || !engineReady || !metrics.running} onClick={() => void disconnectHardware()} className="rounded border border-white/[0.11] bg-white/[0.06] px-3 py-2 text-[10px] text-[#f5f5f7] disabled:opacity-40">Disconnect Stream</button>
        <button type="button" disabled={!engineReady} onClick={() => void refreshMetrics()} className="rounded border border-white/[0.11] bg-white/[0.06] px-3 py-2 text-[10px] text-[#f5f5f7] disabled:opacity-40">Refresh Metrics</button>
      </div>

      <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-3">
        <div className="mb-2 text-[10px] font-semibold text-[#f5f5f7]">Physical input → output routing matrix</div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-[9px] text-[#a1a1aa]">Input channel<input type="number" min={0} max={63} value={routeInput} onChange={event => setRouteInput(Number(event.target.value))} className="w-20 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
          <label className="space-y-1 text-[9px] text-[#a1a1aa]">Output channel<input type="number" min={0} max={63} value={routeOutput} onChange={event => setRouteOutput(Number(event.target.value))} className="w-20 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
          <label className="space-y-1 text-[9px] text-[#a1a1aa]">Linear gain<input type="number" min={-4} max={4} step={0.05} value={routeGain} onChange={event => setRouteGain(Number(event.target.value))} className="w-24 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
          <button type="button" disabled={!engineReady || !metrics.running} onClick={() => void applyRoute()} className="rounded border border-white/[0.11] bg-white/[0.06] px-3 py-2 text-[10px] text-[#f5f5f7] disabled:opacity-40">Apply Route</button>
        </div>
      </div>

      <div className="rounded border border-white/[0.14] bg-[rgba(18,18,24,0.58)] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold tracking-wide text-[#f5f5f7]">DRIX Native Cue Output Pair</div>
            <p className="mt-1 text-[9px] text-[#a1a1aa]">Independent physical output-pair trim/mute. Per-input send levels are set in the routing matrix above.</p>
          </div>
          <span className="font-mono text-[9px] text-[#a1a1aa]">{metrics.cueOutputControls ?? 0} output controls</span>
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <label className="space-y-1 text-[9px] text-[#a1a1aa]">Cue left stream output<input type="number" min={0} max={63} value={cueLeftOutput} onChange={event => setCueLeftOutput(Number(event.target.value))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
          <label className="space-y-1 text-[9px] text-[#a1a1aa]">Cue right stream output<input type="number" min={0} max={63} value={cueRightOutput} onChange={event => setCueRightOutput(Number(event.target.value))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
          <label className="space-y-1 text-[9px] text-[#a1a1aa]">Cue output gain · dB<input type="number" min={-60} max={12} step={0.5} value={cueGainDb} onChange={event => setCueGainDb(Math.max(-60, Math.min(12, Number(event.target.value))))} className="w-full rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2 text-[11px] text-white"/></label>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 pb-2 text-[10px] text-[#f5f5f7]"><input type="checkbox" checked={cueMuted} onChange={event => setCueMuted(event.target.checked)} className="accent-[#d11a2a]"/> Mute cue pair</label>
            <button type="button" disabled={!engineReady || !metrics.running} onClick={() => void applyCueOutput()} className="rounded border border-white/[0.16] bg-white/[0.05] px-3 py-2 text-[10px] text-white disabled:opacity-40">Apply Cue</button>
          </div>
        </div>
        <p className="mt-2 text-[9px] text-[#71717a]">Output numbers are zero-based within the open stream. Configure source-to-output sends above for each cue mix. This controls physical output channels; it does not yet route DAW file playback or create network audio streams.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
        <Metric label="Driver latency" value={metrics.reportedStreamLatencyMs !== undefined ? `${metrics.reportedStreamLatencyMs.toFixed(2)} ms` : "—"}/>
        <Metric label="Callbacks" value={metrics.callbacks?.toLocaleString() ?? "—"}/>
        <Metric label="Callback overruns" value={metrics.callbackOverruns?.toLocaleString() ?? "—"}/>
        <Metric label="Input / output xruns" value={`${metrics.inputOverflows ?? 0} / ${metrics.outputUnderflows ?? 0}`}/>
        <Metric label="Max stream-clock jitter" value={metrics.maxStreamClockJitterUs !== undefined ? `${metrics.maxStreamClockJitterUs.toLocaleString()} μs` : "—"}/>
        <Metric label="Clock discontinuities" value={metrics.streamClockDiscontinuities?.toLocaleString() ?? "—"}/>
        <Metric label="Clock drift estimate" value={metrics.streamClockDriftPpmEstimate !== undefined ? `${metrics.streamClockDriftPpmEstimate.toFixed(1)} ppm` : "—"}/>
      </div>
      <p className={`rounded border px-3 py-2 text-[10px] ${!metrics.running ? "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]" : hardwareWarning ? "border-[#ffd60a]/40 bg-[rgba(18,18,24,0.58)] text-[#ffd60a]" : "border-[#30d158]/35 bg-[rgba(18,18,24,0.58)] text-[#30d158]"}`} role="status">
        {!metrics.running ? "Hardware health monitor is waiting for an active physical stream." : hardwareWarning ? "DRIX detected stream timing or xrun warnings. Inspect the interface, driver, buffer size and system load." : "No xrun or callback-clock warning has been reported in the current stream."}
      </p>
      <p className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 py-2 text-[10px] text-[#a1a1aa]" role="status">{message}</p>
      <p className="text-[9px] leading-relaxed text-[#71717a]">Latency shown is the driver&apos;s reported stream latency, not a guaranteed end-to-end measurement. Clock jitter/drift are estimates from the driver callback stream-time sequence, not an independent hardware clock calibration. Physical loopback and clock-sync testing are still required. ASIO appears only in builds compiled with the ASIO backend and after the required licensing checks.</p>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-2"><div className="text-[9px] text-[#71717a]">{label}</div><div className="mt-1 font-mono text-[12px] text-[#f5f5f7]">{value}</div></div>;
}
