import assert from "node:assert/strict";
import test from "node:test";
import { validateLiveBroadcastEvent } from "../live-broadcast-events.js";

const validEvent = {
  title: "Sunday Live Production",
  description: "Main programme and guest interviews.",
  event_type: "community",
  starts_at: "2027-01-10T15:00:00.000Z",
  ends_at: "2027-01-10T17:00:00.000Z",
  timezone: "Africa/Johannesburg",
  destinations: [
    { platform: "youtube", label: "YouTube Live" },
    { platform: "custom_rtmp", label: "Venue stream" }
  ],
  metadata: { coverImageUrl: "https://cdn.example.com/event.jpg" }
};

test("accepts a bounded broadcast event and normalizes timestamps", () => {
  const result = validateLiveBroadcastEvent(validEvent);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.title, "Sunday Live Production");
  assert.equal(result.value.starts_at, "2027-01-10T15:00:00.000Z");
  assert.equal(result.value.destinations.length, 2);
});

test("rejects invalid event categories and malformed dates", () => {
  assert.equal(validateLiveBroadcastEvent({ ...validEvent, event_type: "unsupported" }).ok, false);
  assert.equal(validateLiveBroadcastEvent({ ...validEvent, starts_at: "tomorrow" }).ok, false);
});

test("rejects an end time before the start time", () => {
  assert.equal(validateLiveBroadcastEvent({ ...validEvent, ends_at: "2027-01-10T14:59:00.000Z" }).ok, false);
});

test("rejects invalid time zones and insecure cover URLs", () => {
  assert.equal(validateLiveBroadcastEvent({ ...validEvent, timezone: "Mars/Olympus" }).ok, false);
  assert.equal(validateLiveBroadcastEvent({ ...validEvent, metadata: { coverImageUrl: "http://example.com/image.jpg" } }).ok, false);
});

test("caps destinations and does not accept stream keys or URLs in destination records", () => {
  const tooMany = Array.from({ length: 7 }, (_, index) => ({ platform: "youtube", label: "Destination " + index }));
  assert.equal(validateLiveBroadcastEvent({ ...validEvent, destinations: tooMany }).ok, false);
  const withUrl = { ...validEvent, destinations: [{ platform: "custom_rtmp", label: "Custom", url: "rtmps://example.com/live/key" }] };
  const result = validateLiveBroadcastEvent(withUrl);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal("url" in result.value.destinations[0], false);
});
