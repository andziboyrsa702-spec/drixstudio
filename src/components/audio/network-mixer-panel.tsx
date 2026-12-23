"use client";
import { useCallback, useEffect, useState } from "react";
import { Cable, RefreshCw, Wifi, WifiOff } from "lucide-react";
type MixerChannel = { channel: number; name: string; fader: number; muted: boolean };
type MixerSnapshot = { connected?: boolean; host?: string; profileId?: string | null; manufacturer?: string | null; model?: string | null; deviceName?: string | null; firmware?: string | null; channels?: MixerChannel[] };
type MixerApi = {
  getNetworkMixerStatus: () => Promise<MixerSnapshot>;
  connectNetworkMixer: (options: { host: string; profileId: string }) => Promise<{ ok: boolean; error?: string } & MixerSnapshot>;
  disconnectNetworkMixer: () => Promise<{ ok: boolean }>;
  refreshNetworkMixer: () => Promise<{ ok: boolean; error?: string }>;
  setNetworkMixerFader: (channel: number, value: number) => Promise<{ ok: boolean; error?: string }>;
  setNetworkMixerMute: (channel: number, muted: boolean) => Promise<{ ok: boolean; error?: string }>;
  onNetworkMixerEvent: (callback: (event: MixerSnapshot & { type?: string; status?: string; detail?: string }) => void) => () => void;
};
const profiles = [
  { id: "behringer-xr12", label: "Behringer XR12" }, { id: "behringer-xr16", label: "Behringer XR16" },
  { id: "behringer-xr18", label: "Behringer XR18" }, { id: "behringer-x18", label: "Behringer X18" },
  { id: "midas-mr12", label: "Midas MR12" }, { id: "midas-mr18", label: "Midas MR18" }
];
function desktopMixerApi(): MixerApi | null { return (window as Window & { drixDesktop?: MixerApi }).drixDesktop ?? null; }
export function NetworkMixerPanel() {
  const [host,setHost] = useState("192.168.1.1");
  const [profileId,setProfileId] = useState("behringer-xr18");
  const [snapshot,setSnapshot] = useState<MixerSnapshot>({});
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("Connect to a supported mixer on your local network.");
  const [desktopAvailable,setDesktopAvailable] = useState(false);
  const applySnapshot = useCallback((next: MixerSnapshot) => { setSnapshot(next); if (next.host) setHost(next.host); if (next.profileId) setProfileId(next.profileId); },[]);
  useEffect(() => {
    const api = desktopMixerApi(); setDesktopAvailable(Boolean(api)); if (!api) return;
    let mounted = true;
    void api.getNetworkMixerStatus().then(value => { if (mounted) applySnapshot(value); }).catch(() => {});
    const unsubscribe = api.onNetworkMixerEvent(event => { if (!mounted) return; applySnapshot(event); if (event.detail) setMessage(event.detail); });
    return () => { mounted = false; unsubscribe(); };
  },[applySnapshot]);
  const connect = async () => {
    const api = desktopMixerApi(); if (!api) return; setBusy(true); setMessage("Connecting to mixer…");
    try { const result = await api.connectNetworkMixer({host:host.trim(),profileId}); if (!result.ok) setMessage(result.error || "Mixer connection failed."); else { applySnapshot(result); setMessage("Connected. Mixer controls are synchronising."); } }
    catch(error) { setMessage(error instanceof Error ? error.message : "Mixer connection failed."); } finally { setBusy(false); }
  };
  const disconnect = async () => { const api = desktopMixerApi(); if (!api) return; setBusy(true); try { await api.disconnectNetworkMixer(); setSnapshot({}); setMessage("Mixer disconnected."); } finally { setBusy(false); } };
  const refresh = async () => { const api = desktopMixerApi(); if (!api) return; const result = await api.refreshNetworkMixer(); setMessage(result.ok ? "Requesting the latest mixer state…" : result.error || "Refresh failed."); };
  const setFader = async (channel:number,value:number) => { const api=desktopMixerApi(); if(!api)return; setSnapshot(current=>({...current,channels:current.channels?.map(item=>item.channel===channel?{...item,fader:value}:item)})); const result=await api.setNetworkMixerFader(channel,value); if(!result.ok)setMessage(result.error||"Fader update failed."); };
  const setMute = async (channel:number,muted:boolean) => { const api=desktopMixerApi(); if(!api)return; const result=await api.setNetworkMixerMute(channel,muted); if(!result.ok)setMessage(result.error||"Mute update failed."); };
  const connected = Boolean(snapshot.connected);
  return <section className="mb-4 overflow-hidden rounded-md border border-[#39424f] bg-[#111821]" aria-label="Network digital mixer control">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#303b49] bg-[#18212c] px-4 py-3">
      <div className="flex items-center gap-2"><Cable className="h-4 w-4 text-[#73d7d4]"/><div><h2 className="text-[12px] font-semibold tracking-[0.12em] text-[#e8edf4]">NETWORK MIXER CONTROL</h2><p className="mt-0.5 text-[9px] text-[#8795a7]">Local-network control · manufacturer adapter</p></div></div>
      <span className={connected?"flex items-center gap-1 rounded border border-emerald-700/70 px-2 py-1 font-mono text-[9px] text-emerald-300":"flex items-center gap-1 rounded border border-[#475365] px-2 py-1 font-mono text-[9px] text-[#aab4c2]"}>{connected?<Wifi className="h-3 w-3"/>:<WifiOff className="h-3 w-3"/>}{connected?"CONNECTED":"NOT CONNECTED"}</span>
    </div>
    <div className="space-y-3 p-4">
      {!desktopAvailable?<p className="rounded border border-[#66552f] bg-[#2b2519] p-3 text-[10px] leading-relaxed text-[#e6d1a4]">Network mixer control requires the DRIX STUDIO desktop application. A browser session cannot open the mixer's local UDP control connection.</p>:null}
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <label className="space-y-1 text-[10px] text-[#9aa6b8]">Mixer model<select value={profileId} onChange={event=>setProfileId(event.target.value)} disabled={connected||busy} className="w-full rounded border border-[#394653] bg-[#0b1118] p-2 text-[11px] text-white">{profiles.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <label className="space-y-1 text-[10px] text-[#9aa6b8]">Mixer IPv4 address<input value={host} onChange={event=>setHost(event.target.value)} disabled={connected||busy} placeholder="192.168.1.1" inputMode="decimal" className="w-full rounded border border-[#394653] bg-[#0b1118] p-2 text-[11px] text-white"/></label>
        <div className="flex items-end gap-2">{connected?<><button type="button" disabled={busy} onClick={()=>void refresh()} className="inline-flex items-center gap-1 rounded border border-[#46566a] px-3 py-2 text-[10px] text-[#dbe5f0] disabled:opacity-40"><RefreshCw className="h-3 w-3"/>Refresh</button><button type="button" disabled={busy} onClick={()=>void disconnect()} className="rounded border border-rose-800/70 px-3 py-2 text-[10px] text-rose-200 disabled:opacity-40">Disconnect</button></>:<button type="button" disabled={!desktopAvailable||busy||!host.trim()} onClick={()=>void connect()} className="rounded border border-[#287c7c] bg-[#17494c] px-4 py-2 text-[10px] font-semibold text-[#d9ffff] disabled:opacity-40">Connect mixer</button>}</div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#8795a7]"><span>{message}</span>{connected?<span>{snapshot.deviceName||snapshot.model||"Mixer"} · {snapshot.host} · {snapshot.firmware?"Firmware "+snapshot.firmware:"Firmware not reported"}</span>:<span>OSC control · UDP 10024</span>}</div>
      {connected&&snapshot.channels?.length?<div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">{snapshot.channels.map(channel=><div key={channel.channel} className="min-w-0 rounded border border-[#303b49] bg-[#0b1118] p-2"><div className="truncate text-[9px] font-semibold text-[#dce5ef]" title={channel.name}>{channel.name}</div><div className="my-2 flex items-center justify-center"><input aria-label={channel.name+" fader"} type="range" min="0" max="1" step="0.005" value={channel.fader} onChange={event=>void setFader(channel.channel,Number(event.target.value))} className="w-full accent-[#65c9c6]"/></div><div className="flex items-center justify-between gap-1"><span className="font-mono text-[8px] text-[#7f91a5]">CH {String(channel.channel).padStart(2,"0")}</span><button type="button" onClick={()=>void setMute(channel.channel,!channel.muted)} className={channel.muted?"rounded bg-rose-900/60 px-2 py-1 text-[8px] font-bold text-rose-200":"rounded border border-[#46566a] px-2 py-1 text-[8px] text-[#b8c5d4]"}>{channel.muted?"MUTED":"MUTE"}</button></div></div>)}</div>:null}
      <p className="text-[9px] leading-relaxed text-[#6f7e90]">This first adapter controls channel names, faders and mute state. It does not carry multichannel audio over Wi-Fi or route mixer audio into the DAW. Use a supported USB or network-audio interface for audio transport. Keep mixer control on a trusted local network.</p>
    </div>
  </section>;
}
