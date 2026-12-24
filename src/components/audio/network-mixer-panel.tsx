"use client";

import { useCallback, useEffect, useState } from "react";
import { Plug, Radio, RefreshCw, Unplug, Wifi } from "lucide-react";
import {
  formatDbReadout,
  FUTURE_MIXER_ROADMAP,
  isPrivateLocalIpv4,
  SUPPORTED_MIXER_PROFILES,
  xAirFaderToDb,
  type SupportedMixerModelId,
} from "@/lib/network-mixer-engine";

type DiscoveredMixer = { host: string; name: string; model: string; firmware: string };

type MixerChannelState = {
  channel: number;
  name: string;
  fader: number; // 0..1
  muted: boolean;
  pan: number; // 0..1
  eqOn: boolean;
  dynOn: boolean;
  hpOn: boolean;
  meter: number; // 0..1
};

type DesktopMixerApi = {
  discoverMixers?: (opts?: { timeoutMs?: number }) => Promise<{ ok: boolean; mixers?: DiscoveredMixer[]; error?: string }>;
  connectMixer?: (opts: { host: string; port?: number; model: string }) => Promise<{ ok: boolean; state?: Record<string, unknown>; error?: string }>;
  disconnectMixer?: () => Promise<{ ok: boolean }>;
  setMixerChannel?: (payload: { channel: number; param: string; value: number | boolean }) => Promise<{ ok: boolean; error?: string }>;
  setMixerMaster?: (payload: { param: string; value: number | boolean }) => Promise<{ ok: boolean; error?: string }>;
  recallMixerSnapshot?: (index: number) => Promise<{ ok: boolean; error?: string }>;
  onMixerEvent?: (cb: (event: Record<string, unknown>) => void) => () => void;
};

function getDesktopMixerApi(): DesktopMixerApi | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { drixDesktop?: DesktopMixerApi };
  return w.drixDesktop?.connectMixer ? w.drixDesktop : null;
}

function makeInitialChannels(count: number): MixerChannelState[] {
  return Array.from({ length: count }, (_, idx) => ({
    channel: idx + 1,
    name: `CH ${String(idx + 1).padStart(2, "0")}`,
    fader: 0.75,
    muted: false,
    pan: 0.5,
    eqOn: false,
    dynOn: false,
    hpOn: false,
    meter: 0,
  }));
}

export function NetworkMixerPanel() {
  const [model, setModel] = useState<SupportedMixerModelId>("XR18");
  const [host, setHost] = useState("192.168.1.100");
  const [connected, setConnected] = useState(false);
  const [identity, setIdentity] = useState<{ name?: string; model?: string; firmware?: string }>({});
  const [discovered, setDiscovered] = useState<DiscoveredMixer[]>([]);
  const [channels, setChannels] = useState<MixerChannelState[]>(() => makeInitialChannels(SUPPORTED_MIXER_PROFILES.XR18.channels));
  const [masterFader, setMasterFader] = useState(0.75);
  const [masterMuted, setMasterMuted] = useState(false);
  const [snapshotIndex, setSnapshotIndex] = useState(1);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const profile = SUPPORTED_MIXER_PROFILES[model];
  const desktopApi = getDesktopMixerApi();

  useEffect(() => {
    setChannels(makeInitialChannels(SUPPORTED_MIXER_PROFILES[model].channels));
  }, [model]);

  useEffect(() => {
    if (!desktopApi?.onMixerEvent) return;
    const unsubscribe = desktopApi.onMixerEvent(event => {
      if (event.type === "identity") {
        setConnected(true);
        setIdentity({
          name: typeof event.name === "string" ? event.name : undefined,
          model: typeof event.model === "string" ? event.model : undefined,
          firmware: typeof event.firmware === "string" ? event.firmware : undefined,
        });
        setStatus(`Connected to ${String(event.model || model)} (${String(event.host || host)}).`);
      } else if (event.type === "disconnected") {
        setConnected(false);
      } else if (event.type === "error") {
        setError(String(event.message || "Mixer communication error."));
      } else if (event.type === "channel") {
        const ch = Number(event.channel);
        const param = String(event.param);
        setChannels(prev =>
          prev.map(item => {
            if (item.channel !== ch) return item;
            if (param === "fader") return { ...item, fader: Number(event.value) || 0 };
            if (param === "muted") return { ...item, muted: Boolean(event.value) };
            if (param === "pan") return { ...item, pan: Number(event.value) ?? 0.5 };
            if (param === "name") return { ...item, name: String(event.value || item.name) };
            return item;
          })
        );
      } else if (event.type === "master") {
        if (event.param === "fader") setMasterFader(Number(event.value) || 0);
        if (event.param === "muted") setMasterMuted(Boolean(event.value));
      } else if (event.type === "meters" && Array.isArray(event.levels)) {
        const levels = event.levels as number[];
        setChannels(prev => prev.map((c, idx) => ({ ...c, meter: levels[idx] ?? 0 })));
      }
    });
    return unsubscribe;
  }, [desktopApi, model, host]);

  const handleDiscover = useCallback(async () => {
    if (!desktopApi?.discoverMixers) return;
    setBusy(true); setError(""); setStatus("Scanning local network (UDP 10024) for X AIR / M AIR consoles…");
    try {
      const res = await desktopApi.discoverMixers({ timeoutMs: 1400 });
      const list = res.mixers ?? [];
      setDiscovered(list);
      setStatus(list.length > 0 ? `Found ${list.length} mixer(s) on your LAN.` : "No mixers responded to broadcast /xinfo. Enter IP manually.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discovery failed.");
    } finally { setBusy(false); }
  }, [desktopApi]);

  async function handleConnect() {
    setError(""); setStatus("");
    if (!isPrivateLocalIpv4(host)) {
      setError("Enter a valid private local IPv4 address (10.x, 172.16–31.x, 192.168.x, 169.254.x, or 127.0.0.1).");
      return;
    }
    if (!desktopApi?.connectMixer) {
      setError("Direct UDP OSC mixer connections require the DRIX Studio Desktop application (browsers cannot open raw UDP sockets).");
      return;
    }
    setBusy(true);
    try {
      const res = await desktopApi.connectMixer({ host: host.trim(), port: 10024, model });
      if (!res.ok) throw new Error(res.error || "Connection failed.");
      setStatus(`Sent /xinfo identity handshake to ${host.trim()}:10024… waiting for console response.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect to mixer.");
    } finally { setBusy(false); }
  }

  async function handleDisconnect() {
    if (!desktopApi?.disconnectMixer) return;
    await desktopApi.disconnectMixer();
    setConnected(false);
    setIdentity({});
    setStatus("Disconnected cleanly from network mixer.");
  }

  async function updateChannel(ch: number, param: "fader" | "muted" | "pan" | "hpon" | "eqon" | "dynon", value: number | boolean) {
    setChannels(prev =>
      prev.map(item => {
        if (item.channel !== ch) return item;
        if (param === "fader") return { ...item, fader: Number(value) };
        if (param === "muted") return { ...item, muted: Boolean(value) };
        if (param === "pan") return { ...item, pan: Number(value) };
        if (param === "hpon") return { ...item, hpOn: Boolean(value) };
        if (param === "eqon") return { ...item, eqOn: Boolean(value) };
        if (param === "dynon") return { ...item, dynOn: Boolean(value) };
        return item;
      })
    );
    if (connected && desktopApi?.setMixerChannel) {
      await desktopApi.setMixerChannel({ channel: ch, param, value });
    }
  }

  return (
    <div className="space-y-3 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-4 text-[#f5f5f7]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
        <div>
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-white">
            <Radio className={`h-4 w-4 ${connected ? "text-emerald-400" : "text-[#a1a1aa]"}`} />
            Network Digital Mixer Control (LAN · OSC/UDP)
          </div>
          <p className="mt-0.5 text-[11px] text-[#a1a1aa]">
            {profile.vendor} {profile.family} {profile.id} · Control: {profile.protocol} · Audio: {profile.audioTransport}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${connected ? "border-[#30d158]/35 bg-[rgba(18,18,24,0.58)] text-[#30d158]" : "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>
          <Wifi className="h-3 w-3" /> {connected ? `Connected · ${identity.model || model}` : "Disconnected"}
        </span>
      </div>

      {!desktopApi && (
        <div className="rounded border border-[#ffd60a]/40 bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11.5px] text-[#ffd60a]">
          Running in web browser mode. Web browsers cannot open raw UDP port 10024 sockets for X AIR / M AIR consoles — open <strong>DRIX Studio Desktop</strong> to establish a live LAN connection.
        </div>
      )}
      {error && <div role="alert" className="rounded border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11.5px] text-[#ff453a]">{error}</div>}
      {status && <div role="status" className="rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-3 py-1.5 text-[11.5px] text-[#f5f5f7]">{status}</div>}

      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1">
          <span className="block text-[10.5px] text-[#a1a1aa]">Model Profile</span>
          <select value={model} onChange={e => setModel(e.target.value as SupportedMixerModelId)} className="h-8 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2.5 text-[12px] text-white">
            {(Object.keys(SUPPORTED_MIXER_PROFILES) as SupportedMixerModelId[]).map(id => {
              const p = SUPPORTED_MIXER_PROFILES[id];
              return <option key={id} value={id}>{p.vendor} {id} ({p.channels} ch)</option>;
            })}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-[10.5px] text-[#a1a1aa]">Mixer Local IPv4</span>
          <input value={host} onChange={e => setHost(e.target.value)} placeholder="192.168.1.100" className="h-8 w-44 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2.5 font-mono text-[12px] text-white" />
        </label>
        <button type="button" disabled={busy || !desktopApi} onClick={() => void handleDiscover()} className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] text-white disabled:opacity-40 cursor-pointer">
          <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} /> Discover
        </button>
        {!connected ? (
          <button type="button" disabled={busy} onClick={() => void handleConnect()} className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-3.5 text-[11.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">
            <Plug className="h-3.5 w-3.5" /> Connect
          </button>
        ) : (
          <button type="button" onClick={() => void handleDisconnect()} className="inline-flex h-8 items-center gap-1.5 rounded border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] px-3 text-[11.5px] text-[#ff453a] cursor-pointer">
            <Unplug className="h-3.5 w-3.5" /> Disconnect
          </button>
        )}

        <div className="ml-auto flex items-center gap-1.5">
          <input type="number" min={1} max={64} value={snapshotIndex} onChange={e => setSnapshotIndex(Number(e.target.value))} className="h-8 w-14 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[11.5px] text-white" />
          <button
            type="button"
            disabled={!connected || !desktopApi}
            onClick={() => void desktopApi?.recallMixerSnapshot?.(snapshotIndex)}
            className="h-8 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-white disabled:opacity-40 cursor-pointer"
          >
            Recall Snapshot
          </button>
        </div>
      </div>

      {discovered.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {discovered.map(d => (
            <button key={d.host} type="button" onClick={() => setHost(d.host)} className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 font-mono text-[11px] text-[#f5f5f7] hover:border-white/[0.16] cursor-pointer">
              {d.name} · {d.model} ({d.host})
            </button>
          ))}
        </div>
      )}

      {/* Channel strips synced over OSC */}
      <div className="overflow-x-auto pb-1">
        <div className="flex gap-1.5 min-w-max">
          {channels.map(ch => (
            <div key={ch.channel} className="flex w-[64px] flex-col items-center gap-1.5 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-1.5">
              <div className="w-full truncate rounded bg-[#30d158]/80 px-1 py-0.5 text-center font-mono text-[9px] font-semibold text-white">
                {ch.channel} {ch.name}
              </div>
              <button
                type="button"
                disabled={!connected}
                onClick={() => void updateChannel(ch.channel, "muted", !ch.muted)}
                className={`h-5 w-full rounded text-[9.5px] font-semibold cursor-pointer disabled:opacity-50 ${ch.muted ? "bg-[#d11a2a] text-white" : "bg-white/[0.06] text-[#a1a1aa]"}`}
              >
                {ch.muted ? "MUTED" : "MUTE"}
              </button>
              <div className="flex w-full gap-0.5">
                <button type="button" disabled={!connected} onClick={() => void updateChannel(ch.channel, "hpon", !ch.hpOn)} className={`flex-1 rounded py-0.5 text-[8.5px] ${ch.hpOn ? "bg-[#ffd60a] text-black" : "bg-white/[0.06] text-[#71717a]"}`}>HPF</button>
                <button type="button" disabled={!connected} onClick={() => void updateChannel(ch.channel, "eqon", !ch.eqOn)} className={`flex-1 rounded py-0.5 text-[8.5px] ${ch.eqOn ? "bg-[#ffd60a] text-black" : "bg-white/[0.06] text-[#71717a]"}`}>EQ</button>
              </div>
              <div className="relative flex h-28 items-center justify-center gap-1">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={ch.fader}
                  disabled={!connected}
                  onChange={e => void updateChannel(ch.channel, "fader", Number(e.target.value))}
                  aria-label={`${ch.name} fader`}
                  className="h-24 w-4 cursor-pointer accent-[#a1a1aa] [writing-mode:vertical-lr] [direction:rtl]"
                />
                <div className="relative h-24 w-1.5 overflow-hidden rounded-sm bg-[rgba(8,8,12,0.68)]">
                  <div className="absolute bottom-0 left-0 right-0 bg-emerald-400" style={{ height: `${Math.round(ch.meter * 100)}%` }} />
                </div>
              </div>
              <div className="font-mono text-[9.5px] text-[#f5f5f7]">{formatDbReadout(xAirFaderToDb(ch.fader))}</div>
            </div>
          ))}
          {/* Master LR strip */}
          <div className="flex w-[72px] flex-col items-center gap-1.5 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-1.5">
            <div className="w-full rounded bg-white/[0.11] px-1 py-0.5 text-center font-mono text-[9px] font-semibold text-white">MAIN LR</div>
            <button
              type="button"
              disabled={!connected}
              onClick={() => {
                const next = !masterMuted;
                setMasterMuted(next);
                if (desktopApi?.setMixerMaster) void desktopApi.setMixerMaster({ param: "muted", value: next });
              }}
              className={`h-5 w-full rounded text-[9.5px] font-semibold cursor-pointer disabled:opacity-50 ${masterMuted ? "bg-[#d11a2a] text-white" : "bg-white/[0.06] text-[#a1a1aa]"}`}
            >
              {masterMuted ? "MUTED" : "MUTE"}
            </button>
            <div className="flex h-[132px] items-center justify-center">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={masterFader}
                disabled={!connected}
                onChange={e => {
                  const val = Number(e.target.value);
                  setMasterFader(val);
                  if (desktopApi?.setMixerMaster) void desktopApi.setMixerMaster({ param: "fader", value: val });
                }}
                aria-label="Main LR fader"
                className="h-28 w-5 cursor-pointer accent-[#d11a2a] [writing-mode:vertical-lr] [direction:rtl]"
              />
            </div>
            <div className="font-mono text-[9.5px] text-white">{formatDbReadout(xAirFaderToDb(masterFader))}</div>
          </div>
        </div>
      </div>

      <p className="text-[10px] text-[#71717a]">
        Protocol status: X AIR / M AIR OSC implemented and tested against a loopback UDP simulator; physical hardware validation pending. Future adapters not yet implemented: {FUTURE_MIXER_ROADMAP.map(f => `${f.vendor} ${f.family}`).join(" · ")}.
      </p>
    </div>
  );
}
