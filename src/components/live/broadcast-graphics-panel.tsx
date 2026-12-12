"use client";

import { createBroadcastGraphicsPreset, type BroadcastGraphicsConfig, type GraphicsProfile } from "@/lib/live-broadcast-engine";

const profiles: { id: GraphicsProfile; label: string }[] = [
  { id: "news", label: "Newsroom" },
  { id: "sports", label: "Sports" },
  { id: "concert", label: "Concert" },
  { id: "community", label: "Community" },
  { id: "corporate", label: "Corporate" }
];

export function BroadcastGraphicsPanel({
  value,
  onChange,
  onTake,
  onClear
}: {
  value: BroadcastGraphicsConfig;
  onChange: (next: BroadcastGraphicsConfig) => void;
  onTake: () => void;
  onClear: () => void;
}) {
  const update = (patch: Partial<BroadcastGraphicsConfig>) => onChange({ ...value, ...patch });
  const field = "h-8 min-w-0 w-full rounded border border-[#343d4f] bg-[#10141b] px-2.5 text-[11px] text-white outline-none focus:border-[#7788a8]";
  const toggle = (key: "enabled" | "lowerThird" | "ticker" | "bug" | "scoreboard", label: string) => (
    <label className="flex items-center justify-between gap-2 rounded border border-[#303949] bg-[#11161e] px-2.5 py-2 text-[10px] text-[#cbd5e1]">
      <span>{label}</span>
      <input type="checkbox" checked={value[key]} onChange={event => update({ [key]: event.target.checked } as Partial<BroadcastGraphicsConfig>)} className="accent-[#d83b45]" />
    </label>
  );

  return (
    <section className="studio-panel space-y-3 rounded-lg border border-[#2e3645] p-3.5">
      <div className="flex items-center justify-between border-b border-[#2a313f] pb-2">
        <div>
          <h3 className="text-[12px] font-semibold text-white">DRIX Broadcast Graphics</h3>
          <p className="mt-0.5 text-[9px] text-[#8490a3]">Program-safe titles, scoreboards, channel bug and ticker</p>
        </div>
        <span className={`rounded px-2 py-1 text-[9px] font-bold ${value.enabled ? "bg-[#173b2c] text-[#8fd9b2]" : "bg-[#252b35] text-[#8b96a8]"}`}>{value.enabled ? "PREVIEW READY" : "PREVIEW OFF"}</span>
      </div>

      <div className="grid grid-cols-5 gap-1">
        {profiles.map(profile => (
          <button key={profile.id} type="button" onClick={() => onChange(createBroadcastGraphicsPreset(profile.id))}
            className={`rounded border px-1 py-2 text-[9px] font-semibold ${value.profile === profile.id ? "border-[#b83b44] bg-[#482329] text-white" : "border-[#343d4f] bg-[#171c24] text-[#9aa6b8]"}`}>
            {profile.label}
          </button>
        ))}
      </div>

      {toggle("enabled", "Enable graphics in Preview")}
      <div className="grid grid-cols-2 gap-2">
        {toggle("lowerThird", "Lower third")}
        {toggle("bug", "Channel bug")}
        {toggle("ticker", "News / event ticker")}
        {toggle("scoreboard", "Sports scoreboard")}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[9px] text-[#8994a5]">Accent colour
          <select className={field} value={value.accent} onChange={event => update({ accent: event.target.value as BroadcastGraphicsConfig["accent"] })}>
            <option value="#d83b45">Broadcast red</option>
            <option value="#16a6a0">Sports teal</option>
            <option value="#d6a84b">Concert gold</option>
            <option value="#5278d8">Studio blue</option>
          </select>
        </label>
        <label className="space-y-1 text-[9px] text-[#8994a5]">Channel bug
          <input className={field} maxLength={18} value={value.bugText} onChange={event => update({ bugText: event.target.value })} placeholder="LIVE" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[9px] text-[#8994a5]">Eyebrow / category
          <input className={field} maxLength={70} value={value.eyebrow} onChange={event => update({ eyebrow: event.target.value })} />
        </label>
        <label className="space-y-1 text-[9px] text-[#8994a5]">Main title
          <input className={field} maxLength={100} value={value.title} onChange={event => update({ title: event.target.value })} />
        </label>
      </div>
      <label className="block space-y-1 text-[9px] text-[#8994a5]">Subtitle / speaker / venue
        <input className={field} maxLength={120} value={value.subtitle} onChange={event => update({ subtitle: event.target.value })} />
      </label>

      {value.scoreboard && (
        <div className="space-y-2 rounded border border-[#303949] bg-[#11161e] p-2.5">
          <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#9aa6b8]">Live scoreboard</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[9px] text-[#8994a5]">Home team
              <input className={field} maxLength={18} value={value.homeTeam} onChange={event => update({ homeTeam: event.target.value })} />
            </label>
            <label className="space-y-1 text-[9px] text-[#8994a5]">Away team
              <input className={field} maxLength={18} value={value.awayTeam} onChange={event => update({ awayTeam: event.target.value })} />
            </label>
            <label className="space-y-1 text-[9px] text-[#8994a5]">Home score
              <input className={field} inputMode="numeric" maxLength={3} value={value.homeScore} onChange={event => update({ homeScore: event.target.value.replace(/[^0-9]/g, "").slice(0, 3) })} />
            </label>
            <label className="space-y-1 text-[9px] text-[#8994a5]">Away score
              <input className={field} inputMode="numeric" maxLength={3} value={value.awayScore} onChange={event => update({ awayScore: event.target.value.replace(/[^0-9]/g, "").slice(0, 3) })} />
            </label>
          </div>
          <label className="block space-y-1 text-[9px] text-[#8994a5]">Match clock / period
            <input className={field} maxLength={12} value={value.clock} onChange={event => update({ clock: event.target.value })} placeholder="45:00 · 2ND HALF" />
          </label>
        </div>
      )}

      {value.ticker && (
        <label className="block space-y-1 text-[9px] text-[#8994a5]">Ticker text
          <textarea className="min-h-16 w-full resize-y rounded border border-[#343d4f] bg-[#10141b] p-2.5 text-[11px] text-white outline-none focus:border-[#7788a8]" maxLength={240} value={value.tickerText} onChange={event => update({ tickerText: event.target.value })} />
        </label>
      )}
      <div className="grid grid-cols-2 gap-2 border-t border-[#2a313f] pt-3">
        <button type="button" onClick={onTake} disabled={!value.enabled} className="h-9 rounded bg-[#285f4c] px-2 text-[10px] font-bold text-white disabled:opacity-40">TAKE GRAPHICS TO PGM</button>
        <button type="button" onClick={onClear} className="h-9 rounded border border-[#71383c] px-2 text-[10px] font-bold text-[#ef9a9e]">TAKE OFF AIR</button>
      </div>
      <p className="text-[9px] leading-relaxed text-[#778397]">Edit in Preview, then take the graphic layer to Program. Only committed Program graphics enter recording, RTMP and NDI output. Take Off Air clears the live layer without deleting your design.</p>
    </section>
  );
}
