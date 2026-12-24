"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Clock3,
  ExternalLink,
  ImagePlus,
  Radio,
  RefreshCw,
  Trash2
} from "lucide-react";

type EventMetadata = {
  youtubeBroadcastId?: string;
  youtubeWatchUrl?: string;
  youtubeVisibility?: "public" | "unlisted" | "private";
  youtubeSyncedAt?: string;
  youtubeThumbnailApplied?: boolean;
};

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
  metadata?: EventMetadata;
};

const eventTypes = ["community", "news", "sports", "concert", "corporate", "other"];
const destinationTypes = [
  { id: "youtube", label: "YouTube Live" },
  { id: "facebook", label: "Facebook Live" },
  { id: "instagram", label: "Instagram Live" },
  { id: "tiktok", label: "TikTok LIVE" },
  { id: "custom_rtmp", label: "Custom RTMP" },
  { id: "ndi", label: "NDI" }
];

function defaultFutureDateTime(hoursAhead: number): string {
  const d = new Date(Date.now() + hoursAhead * 3_600_000);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function LiveEventsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [youtubeConnected, setYoutubeConnected] = useState(false);
  const [youtubeAccountName, setYoutubeAccountName] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState("community");
  const [startsAt, setStartsAt] = useState(() => defaultFutureDateTime(2));
  const [endsAt, setEndsAt] = useState("");
  const [visibility, setVisibility] = useState<"public" | "unlisted" | "private">("public");
  const [scheduleOnYouTube, setScheduleOnYouTube] = useState(true);
  const [destinations, setDestinations] = useState<string[]>(["youtube"]);
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [thumbnailName, setThumbnailName] = useState("");
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastWatchUrl, setLastWatchUrl] = useState<string | null>(null);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/live/events", { cache: "no-store" });
      const data = (await response.json()) as {
        events?: EventRow[];
        youtube?: { connected: boolean; accountName: string | null };
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Could not load events.");
      setEvents(data.events ?? []);
      setYoutubeConnected(Boolean(data.youtube?.connected));
      setYoutubeAccountName(data.youtube?.accountName ?? null);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  async function handleThumbnailPick(file: File | null) {
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setError("Choose a JPG, PNG, or WebP image for the YouTube thumbnail.");
      return;
    }
    try {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not read image."));
        img.src = objectUrl;
      });
      URL.revokeObjectURL(objectUrl);

      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      const scale = Math.max(1280 / img.naturalWidth, 720 / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, 1280, 720);
      ctx.drawImage(img, (1280 - dw) / 2, (720 - dh) / 2, dw, dh);
      let dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      if (dataUrl.length > 1_800_000) dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      setThumbnailDataUrl(dataUrl);
      setThumbnailName(file.name);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process thumbnail.");
    }
  }

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    setLastWatchUrl(null);
    const shouldSyncYT = scheduleOnYouTube && destinations.includes("youtube");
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
      metadata: {},
      scheduleOnYouTube: shouldSyncYT && youtubeConnected ? true : shouldSyncYT ? undefined : false,
      visibility,
      thumbnailDataUrl: thumbnailDataUrl || undefined
    };
    try {
      const response = await fetch("/api/live/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = (await response.json()) as {
        error?: string;
        youtube?: { synced: boolean; watchUrl?: string; warning?: string };
      };
      if (!response.ok) throw new Error(data.error || "Could not schedule event.");
      setTitle("");
      setDescription("");
      setStartsAt(defaultFutureDateTime(2));
      setEndsAt("");
      setThumbnailDataUrl(null);
      setThumbnailName("");
      if (data.youtube?.synced) {
        setLastWatchUrl(data.youtube.watchUrl ?? null);
        setNotice(
          data.youtube.warning ||
            "Scheduled on your YouTube channel and saved in DRIX Broadcast Calendar."
        );
      } else {
        setNotice(
          data.youtube?.warning || "Broadcast event added to your schedule."
        );
      }
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not schedule event.");
    } finally {
      setSaving(false);
    }
  }

  async function cancelEvent(id: string) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/live/events/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" })
      });
      const data = (await response.json()) as { error?: string; warning?: string };
      if (!response.ok) throw new Error(data.error || "Could not cancel event.");
      if (data.warning) setNotice(data.warning);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel event.");
    }
  }

  async function deleteEvent(id: string) {
    if (!window.confirm("Delete this scheduled event (and remove it from YouTube if synced)?")) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/live/events/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string; warning?: string };
      if (!response.ok) throw new Error(data.error || "Could not delete event.");
      if (data.warning) setNotice(data.warning);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete event.");
    }
  }

  const field =
    "h-10 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-3 text-[12px] text-[#f5f5f7] placeholder:text-[#71717a] outline-none transition-colors focus:border-[#ff3746]/50";
  const label =
    "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a1a1aa]";

  return (
    <main className="relative z-10 min-h-screen px-4 py-6 text-[#f5f5f7] md:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-4">
          <div>
            <Link
              href="/live"
              className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#a1a1aa] transition-colors hover:text-[#f5f5f7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Live Studio
            </Link>
            <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-semibold text-[#f5f5f7]">
              <CalendarClock className="h-5 w-5 text-[#ff453a]" /> Broadcast Calendar
            </h1>
            <p className="mt-0.5 text-[12px] text-[#a1a1aa]">
              Schedule live productions and publish upcoming events directly to your YouTube channel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-medium ${
                youtubeConnected
                  ? "border-[#30d158]/35 bg-[rgba(48,209,88,0.14)] text-[#30d158]"
                  : "border-white/[0.12] bg-white/[0.04] text-[#a1a1aa]"
              }`}
            >
              {youtubeConnected ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  YouTube Connected{youtubeAccountName ? ` · ${youtubeAccountName}` : ""}
                </>
              ) : (
                <>
                  YouTube Not Linked ·{" "}
                  <Link href="/live" className="underline text-[#f5f5f7]">
                    Connect in Live Studio
                  </Link>
                </>
              )}
            </span>
            <div className="rounded-full border border-white/[0.11] bg-white/[0.04] px-3 py-1.5 text-[10.5px] text-[#a1a1aa]">
              <span className="font-mono text-[#f5f5f7]">{timezone}</span>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[#ff3746]/45 bg-[rgba(209,26,42,0.14)] px-4 py-2.5 text-[11.5px] text-[#ff453a]"
          >
            <CircleAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#30d158]/35 bg-[rgba(48,209,88,0.14)] px-4 py-2.5 text-[11.5px] text-[#30d158]"
          >
            <span>{notice}</span>
            {lastWatchUrl && (
              <a
                href={lastWatchUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#30d158]/40 bg-white/[0.06] px-2.5 py-1 text-[10.5px] font-semibold text-[#f5f5f7] hover:bg-white/[0.12]"
              >
                View on YouTube <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(340px,0.92fr)_1.08fr]">
          <form
            onSubmit={createEvent}
            className="glass-panel space-y-4 rounded-xl p-5"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h2 className="text-[14px] font-semibold text-[#f5f5f7]">Schedule a Live Broadcast</h2>
                <p className="mt-0.5 text-[10.5px] text-[#a1a1aa]">
                  Creates the upcoming live event on YouTube and saves it here.
                </p>
              </div>
              <Radio className="h-4 w-4 text-[#ff453a]" />
            </div>

            <label className="block">
              <span className={label}>Event title</span>
              <input
                required
                minLength={2}
                maxLength={100}
                value={title}
                onChange={e => setTitle(e.target.value)}
                className={field}
                placeholder="e.g. Sunday Live Service"
              />
            </label>

            <label className="block">
              <span className={label}>Description / production brief</span>
              <textarea
                maxLength={4000}
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                className={field + " h-auto py-2"}
                placeholder="Programme notes, presenters, match details, guest names, hashtags…"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Production type</span>
                <select value={eventType} onChange={e => setEventType(e.target.value)} className={field}>
                  {eventTypes.map(item => (
                    <option key={item} value={item}>
                      {item.replace("_", " ").toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={label}>YouTube visibility</span>
                <select
                  value={visibility}
                  onChange={e => setVisibility(e.target.value as "public" | "unlisted" | "private")}
                  className={field}
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private (Test)</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Start date &amp; time</span>
                <input
                  required
                  type="datetime-local"
                  value={startsAt}
                  onChange={e => setStartsAt(e.target.value)}
                  className={field}
                />
              </label>
              <label className="block">
                <span className={label}>End date &amp; time (optional)</span>
                <input
                  type="datetime-local"
                  value={endsAt}
                  min={startsAt || undefined}
                  onChange={e => setEndsAt(e.target.value)}
                  className={field}
                />
              </label>
            </div>

            <div>
              <span className={label}>Thumbnail (optional · 1280×720)</span>
              <input
                ref={thumbInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={e => {
                  void handleThumbnailPick(e.target.files?.[0] ?? null);
                  e.currentTarget.value = "";
                }}
              />
              {thumbnailDataUrl ? (
                <div className="flex items-center gap-3 rounded-lg border border-white/[0.11] bg-white/[0.03] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumbnailDataUrl}
                    alt="Thumbnail preview"
                    className="h-12 w-20 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-medium text-[#f5f5f7]">
                      {thumbnailName}
                    </div>
                    <div className="text-[10px] text-[#a1a1aa]">1280×720 JPEG · uploaded to YouTube</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnailDataUrl(null);
                      setThumbnailName("");
                    }}
                    className="rounded-lg border border-white/[0.1] p-1.5 text-[#a1a1aa] hover:text-[#ff453a] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => thumbInputRef.current?.click()}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-white/[0.13] bg-white/[0.025] text-[11.5px] font-medium text-[#a1a1aa] transition-colors hover:border-[#ff3746]/50 hover:text-[#f5f5f7] cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4" /> Upload YouTube Stream Thumbnail
                </button>
              )}
            </div>

            <div>
              <span className={label}>Destinations</span>
              <div className="grid grid-cols-2 gap-2">
                {destinationTypes.map(item => (
                  <label
                    key={item.id}
                    className="flex items-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.03] px-2.5 py-2 text-[11px] text-[#f5f5f7] cursor-pointer hover:bg-white/[0.06]"
                  >
                    <input
                      type="checkbox"
                      className="accent-[#d11a2a]"
                      checked={destinations.includes(item.id)}
                      onChange={e =>
                        setDestinations(current =>
                          e.target.checked
                            ? [...current, item.id]
                            : current.filter(x => x !== item.id)
                        )
                      }
                    />
                    {item.label}
                  </label>
                ))}
              </div>
              {destinations.includes("youtube") && (
                <label className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-white/[0.1] bg-white/[0.035] p-3 text-[11px] text-[#f5f5f7] cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 accent-[#d11a2a]"
                    checked={scheduleOnYouTube}
                    onChange={e => setScheduleOnYouTube(e.target.checked)}
                  />
                  <span>
                    <strong className="block text-[11.5px]">
                      Publish directly to my YouTube channel
                    </strong>
                    <span className="mt-0.5 block text-[10px] text-[#a1a1aa]">
                      {youtubeConnected
                        ? "Creates an upcoming live stream immediately on YouTube Studio & your channel's Live tab."
                        : "Requires Google Sign-In for YouTube in Live Studio first."}
                    </span>
                  </span>
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-10 w-full rounded-lg bg-[#d11a2a] text-[12px] font-semibold text-white shadow-lg shadow-[#d11a2a]/20 transition-colors hover:bg-[#ff3746] disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? "Scheduling broadcast…"
                : scheduleOnYouTube && youtubeConnected && destinations.includes("youtube")
                  ? "Schedule on YouTube & Save"
                  : "Add to Broadcast Calendar"}
            </button>
          </form>

          <section className="glass-panel space-y-3 rounded-xl p-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h2 className="text-[14px] font-semibold text-[#f5f5f7]">Upcoming productions</h2>
                <p className="mt-0.5 text-[10.5px] text-[#a1a1aa]">
                  Synced YouTube broadcasts appear immediately on your channel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadEvents()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] px-3 text-[11px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>

            {loading ? (
              <div className="py-12 text-center text-[11.5px] text-[#a1a1aa]">
                Loading broadcast calendar…
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.12] px-4 py-12 text-center">
                <CalendarClock className="mx-auto h-7 w-7 text-[#71717a]" />
                <p className="mt-3 text-[12.5px] font-medium text-[#f5f5f7]">
                  No events scheduled
                </p>
                <p className="mt-1 text-[11px] text-[#a1a1aa]">
                  Schedule your first live stream to publish it directly to YouTube.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {events.map(item => {
                  const ytId = item.metadata?.youtubeBroadcastId;
                  const ytUrl = item.metadata?.youtubeWatchUrl;
                  return (
                    <article
                      key={item.id}
                      className="rounded-xl border border-white/[0.09] bg-white/[0.03] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-[13px] font-semibold text-[#f5f5f7]">
                              {item.title}
                            </h3>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase ${
                                item.status === "cancelled"
                                  ? "bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                                  : "bg-[rgba(48,209,88,0.14)] text-[#30d158]"
                              }`}
                            >
                              {item.status}
                            </span>
                            {ytId && (
                              <span className="rounded-full border border-white/[0.12] bg-white/[0.06] px-2 py-0.5 text-[9px] font-semibold text-[#f5f5f7]">
                                Live on YouTube Schedule
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-[#a1a1aa]">
                            {item.event_type} · {item.destinations?.length ?? 0} destination
                            {(item.destinations?.length ?? 0) === 1 ? "" : "s"}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          {item.status === "scheduled" && (
                            <button
                              type="button"
                              onClick={() => void cancelEvent(item.id)}
                              className="rounded-lg border border-white/[0.12] bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                          {item.status !== "live" && (
                            <button
                              type="button"
                              title="Delete event"
                              onClick={() => void deleteEvent(item.id)}
                              className="rounded-lg border border-[#ff3746]/35 bg-[rgba(209,26,42,0.1)] p-1.5 text-[#ff453a] hover:bg-[rgba(209,26,42,0.2)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] text-[#f5f5f7]">
                        <Clock3 className="h-3.5 w-3.5 text-[#a1a1aa]" />
                        {new Intl.DateTimeFormat(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: item.timezone
                        }).format(new Date(item.starts_at))}{" "}
                        <span className="text-[#71717a]">({item.timezone})</span>
                      </div>
                      {item.description && (
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#a1a1aa]">
                          {item.description}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {item.destinations?.map((destination, index) => (
                          <span
                            key={index}
                            className="rounded-md border border-white/[0.09] bg-white/[0.03] px-2 py-0.5 text-[9.5px] text-[#a1a1aa]"
                          >
                            {destination.label}
                          </span>
                        ))}
                        {ytUrl && item.status === "scheduled" && (
                          <a
                            href={ytUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.14] bg-white/[0.07] px-2.5 py-1 text-[10px] font-medium text-[#f5f5f7] hover:bg-white/[0.14]"
                          >
                            Watch on YouTube <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {item.status === "scheduled" && ytId && (
                          <Link
                            href={`/live?ytBroadcastId=${encodeURIComponent(ytId)}&title=${encodeURIComponent(item.title)}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#d11a2a] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#ff3746]"
                          >
                            <Radio className="h-3 w-3" /> Load in Live Studio
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
