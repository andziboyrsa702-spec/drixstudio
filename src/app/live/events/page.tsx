"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, CircleAlert, Clock3, Radio, Trash2 } from "lucide-react";

type EventRow = {
  id: string;
  title: string;
  description: string;
  event_type: string;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  status: string;
  destinations: { platform: string; label: string; accountId?: string }[];
};

const eventTypes = ["news", "sports", "concert", "community", "corporate", "other"];
const destinationTypes = [
  { id: "youtube", label: "YouTube Live" },
  { id: "facebook", label: "Facebook Live" },
  { id: "instagram", label: "Instagram Live" },
  { id: "tiktok", label: "TikTok LIVE" },
  { id: "custom_rtmp", label: "Custom RTMP" },
  { id: "ndi", label: "NDI" }
];

function localDateTime(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function LiveEventsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState("community");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [destinations, setDestinations] = useState<string[]>(["youtube"]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/live/events", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load events.");
      setEvents(data.events ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadEvents(); }, [loadEvents]);

  async function createEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      title,
      description,
      event_type: eventType,
      starts_at: startsAt ? new Date(startsAt).toISOString() : "",
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      timezone,
      destinations: destinations.map(platform => ({
        platform,
        label: destinationTypes.find(item => item.id === platform)?.label ?? platform
      })),
      metadata: {}
    };
    try {
      const response = await fetch("/api/live/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not schedule event.");
      setTitle("");
      setDescription("");
      setStartsAt("");
      setEndsAt("");
      setNotice("Broadcast event added to your schedule.");
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not schedule event.");
    } finally {
      setSaving(false);
    }
  }

  async function cancelEvent(id: string) {
    setError("");
    try {
      const response = await fetch(`/api/live/events/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not cancel event.");
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel event.");
    }
  }

  async function deleteEvent(id: string) {
    if (!window.confirm("Delete this scheduled event?")) return;
    setError("");
    try {
      const response = await fetch(`/api/live/events/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete event.");
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete event.");
    }
  }

  const field = "h-10 w-full rounded-md border border-[#303949] bg-[#10151d] px-3 text-[12px] text-white outline-none focus:border-[#8295b6]";
  const label = "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8c99ac]";

  return (
    <main className="min-h-screen bg-[#090c11] px-4 py-6 text-white md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/live" className="text-[11px] text-[#9aa8bd] hover:text-white">← Back to Live Production</Link>
            <h1 className="mt-2 flex items-center gap-2 text-2xl font-semibold"><CalendarClock className="h-6 w-6 text-[#d75a62]" /> Broadcast Calendar</h1>
            <p className="mt-1 text-[12px] text-[#8793a6]">Plan newsroom, sports, concert and community productions.</p>
          </div>
          <div className="rounded-md border border-[#293445] bg-[#111823] px-3 py-2 text-[10px] text-[#aab5c5]">
            Local time zone · <span className="font-semibold text-white">{timezone}</span>
          </div>
        </div>

        {error && <div role="alert" className="flex items-center gap-2 rounded-md border border-red-900/70 bg-red-950/30 px-3 py-2 text-[11px] text-red-200"><CircleAlert className="h-4 w-4" />{error}</div>}
        {notice && <div role="status" className="rounded-md border border-emerald-900/70 bg-emerald-950/30 px-3 py-2 text-[11px] text-emerald-200">{notice}</div>}

        <div className="grid gap-5 lg:grid-cols-[minmax(320px,0.9fr)_1.1fr]">
          <form onSubmit={createEvent} className="space-y-4 rounded-xl border border-[#293343] bg-[#10151d] p-4 md:p-5">
            <div className="flex items-center justify-between border-b border-[#293343] pb-3">
              <div><h2 className="text-[14px] font-semibold">Schedule a production</h2><p className="mt-1 text-[10px] text-[#8491a4]">Create the event brief and planned destinations.</p></div>
              <Radio className="h-5 w-5 text-[#d75a62]" />
            </div>
            <label><span className={label}>Event title</span><input required minLength={2} maxLength={120} value={title} onChange={e => setTitle(e.target.value)} className={field} placeholder="e.g. Sunday Live Service" /></label>
            <label><span className={label}>Description / production brief</span><textarea maxLength={5000} rows={3} value={description} onChange={e => setDescription(e.target.value)} className={field + " h-auto py-2"} placeholder="Programme notes, presenters, match details, guest names…" /></label>
            <label><span className={label}>Production type</span><select value={eventType} onChange={e => setEventType(e.target.value)} className={field}>{eventTypes.map(item => <option key={item} value={item}>{item.replace("_", " ").toUpperCase()}</option>)}</select></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className={label}>Start date & time</span><input required type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} className={field} /></label>
              <label><span className={label}>End date & time</span><input type="datetime-local" value={endsAt} min={startsAt || undefined} onChange={e => setEndsAt(e.target.value)} className={field} /></label>
            </div>
            <div>
              <span className={label}>Planned destinations</span>
              <div className="grid grid-cols-2 gap-2">
                {destinationTypes.map(item => <label key={item.id} className="flex items-center gap-2 rounded-md border border-[#293343] bg-[#0c1118] px-2.5 py-2 text-[10px] text-[#cbd4e1]">
                  <input type="checkbox" checked={destinations.includes(item.id)} onChange={e => setDestinations(current => e.target.checked ? [...current, item.id] : current.filter(x => x !== item.id))} />
                  {item.label}
                </label>)}
              </div>
              <p className="mt-2 text-[9px] leading-relaxed text-[#748197]">This records your production plan only. Platform events and stream keys must be configured through approved provider access and the Live Studio output manager.</p>
            </div>
            <button type="submit" disabled={saving} className="h-10 w-full rounded-md bg-[#b83b44] text-[11px] font-semibold text-white hover:bg-[#ca4a53] disabled:opacity-50">{saving ? "Saving event…" : "Add to broadcast calendar"}</button>
          </form>

          <section className="space-y-3 rounded-xl border border-[#293343] bg-[#10151d] p-4 md:p-5">
            <div className="flex items-center justify-between border-b border-[#293343] pb-3">
              <div><h2 className="text-[14px] font-semibold">Upcoming productions</h2><p className="mt-1 text-[10px] text-[#8491a4]">Your next scheduled live events.</p></div>
              <button type="button" onClick={() => void loadEvents()} className="rounded border border-[#39465b] px-2.5 py-1.5 text-[10px] text-[#c3cede]">Refresh</button>
            </div>
            {loading ? <div className="py-12 text-center text-[11px] text-[#7d8ba0]">Loading broadcast calendar…</div> :
              events.length === 0 ? <div className="rounded-lg border border-dashed border-[#344054] px-4 py-12 text-center"><CalendarClock className="mx-auto h-7 w-7 text-[#66748a]" /><p className="mt-3 text-[12px] font-medium text-[#d5dce7]">No events scheduled</p><p className="mt-1 text-[10px] text-[#7f8da2]">Create your first production using the form.</p></div> :
              <div className="space-y-2.5">{events.map(item => <article key={item.id} className="rounded-lg border border-[#2a3545] bg-[#0c1118] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-[12px] font-semibold">{item.title}</h3><span className={`rounded px-1.5 py-0.5 text-[8px] font-semibold uppercase ${item.status === "cancelled" ? "bg-[#3a2529] text-[#e9a1a7]" : "bg-[#183b30] text-[#8ed6b3]"}`}>{item.status}</span></div>
                    <p className="mt-1 text-[9px] uppercase tracking-[0.1em] text-[#8492a6]">{item.event_type} · {item.destinations?.length ?? 0} destinations</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {item.status === "scheduled" && <button type="button" onClick={() => void cancelEvent(item.id)} className="rounded border border-[#4a4140] px-2 py-1 text-[9px] text-[#d5b6a7]">Cancel</button>}
                    {item.status !== "live" && <button type="button" title="Delete event" onClick={() => void deleteEvent(item.id)} className="rounded border border-[#49343a] p-1.5 text-[#d89ba1]"><Trash2 className="h-3 w-3" /></button>}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[10px] text-[#bdc8d8]"><Clock3 className="h-3.5 w-3.5 text-[#8493a8]" />{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: item.timezone }).format(new Date(item.starts_at))} <span className="text-[#66758b]">({item.timezone})</span></div>
                {item.description && <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-[#8491a4]">{item.description}</p>}
                <div className="mt-2 flex flex-wrap gap-1">{item.destinations?.map((destination, index) => <span key={index} className="rounded border border-[#2b3748] px-1.5 py-1 text-[8px] text-[#aeb9c9]">{destination.label}</span>)}</div>
              </article>)}</div>}
          </section>
        </div>
      </div>
    </main>
  );
}
