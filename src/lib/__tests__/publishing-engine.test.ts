import test from "node:test";
import assert from "node:assert/strict";
import {
  buildIdempotencyKey,
  computeRetryDelayMs,
  exportPublishingReportCsv,
  nextStatusAfterFailure,
  parseChapters,
  PUBLISHING_CAPABILITIES,
  validateReleaseMetadata,
  validateThumbnailDataUrl
} from "../publishing-engine.ts";

test("provider capabilities report truthful direct-upload readiness", () => {
  assert.equal(PUBLISHING_CAPABILITIES.youtube.directUpload, true);
  assert.equal(PUBLISHING_CAPABILITIES.youtube.directUploadStatus, "ready");
  assert.equal(PUBLISHING_CAPABILITIES.twitch.directUpload, false);
  assert.equal(PUBLISHING_CAPABILITIES.twitch.directUploadStatus, "live_only");
  assert.equal(PUBLISHING_CAPABILITIES.linkedin.directUpload, false);
  assert.equal(PUBLISHING_CAPABILITIES.x.directUpload, false);
});

test("validateReleaseMetadata enforces title, description and size caps", () => {
  const ok = validateReleaseMetadata({
    platform: "youtube",
    title: "DRIX Session 04",
    description: "Behind the scenes breakdown.",
    sizeBytes: 250_000_000
  });
  assert.equal(ok.valid, true);

  const bad = validateReleaseMetadata({
    platform: "youtube",
    title: "x".repeat(120),
    description: "",
    sizeBytes: 3_000_000_000
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 2);
});

test("buildIdempotencyKey is deterministic and distinguishes schedule changes", () => {
  const a = buildIdempotencyKey({ exportId: "exp-1", platform: "youtube", title: "My Video", scheduledFor: null });
  const b = buildIdempotencyKey({ exportId: "exp-1", platform: "youtube", title: "my video", scheduledFor: null });
  const c = buildIdempotencyKey({ exportId: "exp-1", platform: "youtube", title: "My Video", scheduledFor: "2026-12-25T10:00:00Z" });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test("computeRetryDelayMs grows exponentially and caps at 1 hour", () => {
  assert.equal(computeRetryDelayMs(1), 30_000);
  assert.equal(computeRetryDelayMs(2), 60_000);
  assert.equal(computeRetryDelayMs(10), 3_600_000);
  assert.equal(nextStatusAfterFailure(2, 3), "failed");
  assert.equal(nextStatusAfterFailure(3, 3), "dead_letter");
});

test("parseChapters extracts valid timestamps cleanly", () => {
  const chapters = parseChapters("00:00 Intro\n02:15 - Audio Setup\n1:04:00 Q&A\ninvalid line");
  assert.equal(chapters.length, 3);
  assert.equal(chapters[1].timestamp, "02:15");
  assert.equal(chapters[1].label, "Audio Setup");
});

test("validateThumbnailDataUrl accepts valid PNG and rejects malformed strings", () => {
  const valid = validateThumbnailDataUrl("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==", "youtube");
  assert.equal(valid.valid, true);
  const bad = validateThumbnailDataUrl("not-a-data-url", "youtube");
  assert.equal(bad.valid, false);
});

test("exportPublishingReportCsv neutralizes formula injection and escapes quotes", () => {
  const csv = exportPublishingReportCsv([
    {
      jobId: "job-1",
      platform: "youtube",
      title: '=SUM(1,2) "Live"',
      status: "published",
      views: 1200,
      likes: 45,
      comments: 6
    }
  ]);
  assert.ok(csv.includes('"\'=SUM(1,2) ""Live"""'));
  assert.ok(csv.includes("1200,45,6"));
});
