export const LIVE_EVENT_TYPES = ["news", "sports", "concert", "community", "corporate", "other"] as const;
export const LIVE_DESTINATION_TYPES = ["youtube", "facebook", "instagram", "tiktok", "custom_rtmp", "ndi"] as const;

export type LiveEventType = (typeof LIVE_EVENT_TYPES)[number];
export type LiveDestinationType = (typeof LIVE_DESTINATION_TYPES)[number];
export type LiveEventDestination = {
  platform: LiveDestinationType;
  label: string;
  accountId?: string;
};

export type LiveBroadcastEventInput = {
  title: string;
  description: string;
  event_type: LiveEventType;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  destinations: LiveEventDestination[];
  metadata: Record<string, unknown>;
};

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export function validateLiveBroadcastEvent(value: unknown):
  | { ok: true; value: LiveBroadcastEventInput }
  | { ok: false; error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "A valid event object is required." };
  }
  const input = value as Record<string, unknown>;
  const title = text(input.title, 120);
  const description = text(input.description, 5000);
  const eventType = input.event_type;
  const startsAt = text(input.starts_at, 80);
  const endsAt = input.ends_at === null || input.ends_at === "" ? null : text(input.ends_at, 80);
  const timezone = text(input.timezone, 80) || "UTC";

  if (title.length < 2) return { ok: false, error: "Event title must contain at least two characters." };
  if (!LIVE_EVENT_TYPES.includes(eventType as LiveEventType)) return { ok: false, error: "Choose a supported event category." };
  if (!startsAt || !Number.isFinite(Date.parse(startsAt))) return { ok: false, error: "A valid event start date and time are required." };
  if (endsAt && (!Number.isFinite(Date.parse(endsAt)) || Date.parse(endsAt) <= Date.parse(startsAt))) {
    return { ok: false, error: "Event end time must be later than its start time." };
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
  } catch {
    return { ok: false, error: "Choose a valid IANA time zone." };
  }

  const rawDestinations = Array.isArray(input.destinations) ? input.destinations : [];
  if (rawDestinations.length > 6) return { ok: false, error: "An event can have up to six destinations." };
  const destinations: LiveEventDestination[] = [];
  for (const raw of rawDestinations) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "A destination entry is invalid." };
    const item = raw as Record<string, unknown>;
    if (!LIVE_DESTINATION_TYPES.includes(item.platform as LiveDestinationType)) return { ok: false, error: "A destination platform is not supported." };
    const label = text(item.label, 64);
    const accountId = text(item.accountId, 180);
    if (!label) return { ok: false, error: "Every destination needs a display label." };
    destinations.push({
      platform: item.platform as LiveDestinationType,
      label,
      ...(accountId ? { accountId } : {})
    });
  }

  const rawMetadata = input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
    ? input.metadata as Record<string, unknown>
    : {};
  const coverImageUrl = text(rawMetadata.coverImageUrl, 1000);
  if (coverImageUrl && !/^https:\/\//i.test(coverImageUrl)) return { ok: false, error: "Cover image URL must use HTTPS." };

  return {
    ok: true,
    value: {
      title,
      description,
      event_type: eventType as LiveEventType,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      timezone,
      destinations,
      metadata: coverImageUrl ? { coverImageUrl } : {}
    }
  };
}
