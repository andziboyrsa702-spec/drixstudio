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
  const field = "h-8 min-w-0 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-2.5 text-[11px] text-[#f5f5f7] placeholder:text-[#71717a] outline-none transition-colors focus:border-[#ff3746]/50";
  const toggle = (key: "enabled" | "lowerThird" | "ticker" | "bug" | "scoreboard", label: string) => (
    <label className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-[10.5px] text-[#f5f5f7] cursor-pointer transition-colors hover:bg-white/[0.06]">
      <span>{label}</span>
      <input type="checkbox" checked={value[key]} onChange={event => update({ [key]: event.target.checked } as Partial<BroadcastGraphicsConfig>)} className="accent-[#d11a2a]" />
    </label>
  );

  return (
    <section className="space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
        <div>
          <h3 className="text-[12px] font-semibold text-[#f5f5f7]">Broadcast Graphics</h3>
          <p className="mt-0.5 text-[10px] text-[#a1a1aa]">Program-safe titles, scoreboards, channel bug and ticker</p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${value.enabled ? "border border-[#30d158]/30 bg-[rgba(48,209,88,0.14)] text-[#30d158]" : "border border-white/[0.1] bg-white/[0.05] text-[#a1a1aa]"}`}>{value.enabled ? "PREVIEW READY" : "PREVIEW OFF"}</span>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {profiles.map(profile => (
          <button key={profile.id} type="button" onClick={() => onChange(createBroadcastGraphicsPreset(profile.id))}
            className={`rounded-lg border px-1.5 py-2 text-[10px] font-medium transition-colors cursor-pointer ${value.profile === profile.id ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-[#f5f5f7]" : "border-white/[0.09] bg-white/[0.03] text-[#a1a1aa] hover:bg-white/[0.07] hover:text-[#f5f5f7]"}`}>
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
        <label className="space-y-1 text-[10px] text-[#a1a1aa]">Output accent
          <select className={field} value={value.accent} onChange={event => update({ accent: event.target.value as BroadcastGraphicsConfig["accent"] })}>
            <option value="#d83b45">Broadcast red</option>
            <option value="#16a6a0">Sports teal</option>
            <option value="#d6a84b">Concert gold</option>
            <option value="#5278d8">Studio blue</option>
          </select>
        </label>
        <label className="space-y-1 text-[10px] text-[#a1a1aa]">Channel bug
          <input className={field} maxLength={18} value={value.bugText} onChange={event => update({ bugText: event.target.value })} placeholder="LIVE" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[10px] text-[#a1a1aa]">Eyebrow / category
          <input className={field} maxLength={70} value={value.eyebrow} onChange={event => update({ eyebrow: event.target.value })} />
        </label>
        <label className="space-y-1 text-[10px] text-[#a1a1aa]">Main title
          <input className={field} maxLength={100} value={value.title} onChange={event => update({ title: event.target.value })} />
        </label>
      </div>
      <label className="block space-y-1 text-[10px] text-[#a1a1aa]">Subtitle / speaker / venue
        <input className={field} maxLength={120} value={value.subtitle} onChange={event => update({ subtitle: event.target.value })} />
      </label>

      {value.scoreboard && (
        <div className="space-y-2 rounded-lg border border-white/[0.08] bg-white/[0.03] p-2.5">
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#a1a1aa]">Live scoreboard</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[10px] text-[#a1a1aa]">Home team
              <input className={field} maxLength={18} value={value.homeTeam} onChange={event => update({ homeTeam: event.target.value })} />
            </label>
            <label className="space-y-1 text-[10px] text-[#a1a1aa]">Away team
              <input className={field} maxLength={18} value={value.awayTeam} onChange={event => update({ awayTeam: event.target.value })} />
            </label>
            <label className="space-y-1 text-[10px] text-[#a1a1aa]">Home score
              <input className={field} inputMode="numeric" maxLength={3} value={value.homeScore} onChange={event => update({ homeScore: event.target.value.replace(/[^0-9]/g, "").slice(0, 3) })} />
            </label>
            <label className="space-y-1 text-[10px] text-[#a1a1aa]">Away score
              <input className={field} inputMode="numeric" maxLength={3} value={value.awayScore} onChange={event => update({ awayScore: event.target.value.replace(/[^0-9]/g, "").slice(0, 3) })} />
            </label>
          </div>
          <label className="block space-y-1 text-[10px] text-[#a1a1aa]">Match clock / period
            <input className={field} maxLength={12} value={value.clock} onChange={event => update({ clock: event.target.value })} placeholder="45:00 · 2ND HALF" />
          </label>
        </div>
      )}

      {value.ticker && (
        <label className="block space-y-1 text-[10px] text-[#a1a1aa]">Ticker text
          <textarea className="min-h-16 w-full resize-y rounded-lg border border-white/[0.11] bg-white/[0.04] p-2.5 text-[11px] text-[#f5f5f7] outline-none focus:border-[#ff3746]/50" maxLength={240} value={value.tickerText} onChange={event => update({ tickerText: event.target.value })} />
        </label>
      )}
      <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-3">
        <button type="button" onClick={onTake} disabled={!value.enabled} className="h-8 rounded-lg bg-[#d11a2a] px-2 text-[10.5px] font-semibold text-white transition-colors hover:bg-[#ff3746] disabled:opacity-40 cursor-pointer">Take Graphics to PGM</button>
        <button type="button" onClick={onClear} className="h-8 rounded-lg border border-white/[0.12] bg-white/[0.05] px-2 text-[10.5px] font-medium text-[#f5f5f7] transition-colors hover:bg-white/[0.1] cursor-pointer">Take Off Air</button>
      </div>
      <p className="text-[10px] leading-relaxed text-[#71717a]">Edit in Preview, then take the graphic layer to Program. Only committed Program graphics enter recording, RTMP and NDI output.</p>
    </section>
  );
}
