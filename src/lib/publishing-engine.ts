export type PublishingPlatformId =
  | "youtube"
  | "tiktok"
  | "instagram"
  | "facebook"
  | "twitch"
  | "linkedin"
  | "x";

export type PublishingJobStatus =
  | "draft"
  | "scheduled"
  | "queued"
  | "uploading"
  | "processing"
  | "published"
  | "failed"
  | "cancelled"
  | "dead_letter";

export type PublishingCapability = {
  id: PublishingPlatformId;
  name: string;
  shortLabel: string;
  directUpload: boolean;
  directUploadStatus: "ready" | "requires_provider_approval" | "live_only" | "manual_package";
  statusSummary: string;
  maxTitleChars: number;
  maxDescriptionChars: number;
  maxFileSizeBytes: number;
  aspectHint: string;
  supportsThumbnailUpload: boolean;
  supportsNativeSchedule: boolean;
  supportsAnalytics: boolean;
  thumbnailSpec: {
    recommendedWidth: number;
    recommendedHeight: number;
    aspectRatio: "16:9" | "9:16" | "4:5" | "1:1";
    maxBytes: number;
  };
};

export const PUBLISHING_CAPABILITIES: Record<PublishingPlatformId, PublishingCapability> = {
  youtube: {
    id: "youtube",
    name: "YouTube",
    shortLabel: "YT",
    directUpload: true,
    directUploadStatus: "ready",
    statusSummary: "Direct resumable MP4 upload, custom thumbnail upload, scheduling & channel stats",
    maxTitleChars: 100,
    maxDescriptionChars: 5000,
    maxFileSizeBytes: 2_000_000_000,
    aspectHint: "16:9 landscape or 9:16 Shorts",
    supportsThumbnailUpload: true,
    supportsNativeSchedule: true,
    supportsAnalytics: true,
    thumbnailSpec: { recommendedWidth: 1280, recommendedHeight: 720, aspectRatio: "16:9", maxBytes: 2_000_000 }
  },
  facebook: {
    id: "facebook",
    name: "Facebook",
    shortLabel: "FB",
    directUpload: true,
    directUploadStatus: "requires_provider_approval",
    statusSummary: "Meta Page video publishing adapter wired (requires META_APP_ID/SECRET & pages permissions)",
    maxTitleChars: 255,
    maxDescriptionChars: 5000,
    maxFileSizeBytes: 1_500_000_000,
    aspectHint: "16:9, 1:1 or 4:5 MP4",
    supportsThumbnailUpload: false,
    supportsNativeSchedule: false,
    supportsAnalytics: false,
    thumbnailSpec: { recommendedWidth: 1280, recommendedHeight: 720, aspectRatio: "16:9", maxBytes: 4_000_000 }
  },
  instagram: {
    id: "instagram",
    name: "Instagram",
    shortLabel: "IG",
    directUpload: true,
    directUploadStatus: "requires_provider_approval",
    statusSummary: "Reels container adapter wired (requires Meta Business account & instagram_content_publish)",
    maxTitleChars: 120,
    maxDescriptionChars: 2200,
    maxFileSizeBytes: 1_000_000_000,
    aspectHint: "9:16 Reels or 4:5 Feed",
    supportsThumbnailUpload: false,
    supportsNativeSchedule: false,
    supportsAnalytics: false,
    thumbnailSpec: { recommendedWidth: 1080, recommendedHeight: 1920, aspectRatio: "9:16", maxBytes: 4_000_000 }
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok",
    shortLabel: "TT",
    directUpload: false,
    directUploadStatus: "requires_provider_approval",
    statusSummary: "Release package ready — direct posting requires approved TikTok Content Posting API app",
    maxTitleChars: 150,
    maxDescriptionChars: 2200,
    maxFileSizeBytes: 500_000_000,
    aspectHint: "9:16 vertical 1080×1920",
    supportsThumbnailUpload: false,
    supportsNativeSchedule: false,
    supportsAnalytics: false,
    thumbnailSpec: { recommendedWidth: 1080, recommendedHeight: 1920, aspectRatio: "9:16", maxBytes: 4_000_000 }
  },
  twitch: {
    id: "twitch",
    name: "Twitch",
    shortLabel: "TW",
    directUpload: false,
    directUploadStatus: "live_only",
    statusSummary: "Live broadcast only — Twitch API does not support direct VOD uploads",
    maxTitleChars: 140,
    maxDescriptionChars: 500,
    maxFileSizeBytes: 0,
    aspectHint: "16:9 live broadcast",
    supportsThumbnailUpload: false,
    supportsNativeSchedule: false,
    supportsAnalytics: false,
    thumbnailSpec: { recommendedWidth: 1280, recommendedHeight: 720, aspectRatio: "16:9", maxBytes: 2_000_000 }
  },
  linkedin: {
    id: "linkedin",
    name: "LinkedIn",
    shortLabel: "LI",
    directUpload: false,
    directUploadStatus: "manual_package",
    statusSummary: "Manual release package — OAuth & Videos API credentials not yet enabled",
    maxTitleChars: 200,
    maxDescriptionChars: 3000,
    maxFileSizeBytes: 5_000_000_000,
    aspectHint: "16:9 or 1:1 MP4",
    supportsThumbnailUpload: false,
    supportsNativeSchedule: false,
    supportsAnalytics: false,
    thumbnailSpec: { recommendedWidth: 1280, recommendedHeight: 720, aspectRatio: "16:9", maxBytes: 5_000_000 }
  },
  x: {
    id: "x",
    name: "X",
    shortLabel: "X",
    directUpload: false,
    directUploadStatus: "manual_package",
    statusSummary: "Manual release package — OAuth 2.0 PKCE & chunked media API not yet enabled",
    maxTitleChars: 140,
    maxDescriptionChars: 280,
    maxFileSizeBytes: 512_000_000,
    aspectHint: "16:9 or 1:1 MP4",
    supportsThumbnailUpload: false,
    supportsNativeSchedule: false,
    supportsAnalytics: false,
    thumbnailSpec: { recommendedWidth: 1280, recommendedHeight: 720, aspectRatio: "16:9", maxBytes: 5_000_000 }
  }
};

export const PUBLISHING_PLATFORM_LIST = Object.values(PUBLISHING_CAPABILITIES);

export function isPublishingPlatformId(value: string): value is PublishingPlatformId {
  return value in PUBLISHING_CAPABILITIES;
}

export type MetadataValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

export function validateReleaseMetadata(input: {
  platform: PublishingPlatformId;
  title: string;
  description: string;
  sizeBytes?: number | null;
  scheduledFor?: string | null;
}): MetadataValidationResult {
  const cap = PUBLISHING_CAPABILITIES[input.platform];
  const errors: string[] = [];
  const warnings: string[] = [];

  const title = input.title.trim();
  const desc = input.description.trim();

  if (!title) errors.push("A release title is required.");
  if (title.length > cap.maxTitleChars) {
    errors.push(`${cap.name} titles must be ${cap.maxTitleChars} characters or fewer (currently ${title.length}).`);
  }
  if (desc.length > cap.maxDescriptionChars) {
    errors.push(`${cap.name} descriptions must be ${cap.maxDescriptionChars} characters or fewer (currently ${desc.length}).`);
  }
  if (cap.maxFileSizeBytes > 0 && input.sizeBytes && input.sizeBytes > cap.maxFileSizeBytes) {
    errors.push(`File exceeds ${cap.name}'s ${Math.round(cap.maxFileSizeBytes / 1_000_000)} MB upload limit.`);
  }
  if (input.scheduledFor) {
    const ts = Date.parse(input.scheduledFor);
    if (!Number.isFinite(ts)) {
      errors.push("Scheduled publish time is invalid.");
    } else if (ts < Date.now() + 60_000) {
      warnings.push("Scheduled time is less than 1 minute away; consider publishing immediately.");
    }
  }
  if (!cap.directUpload) {
    warnings.push(`${cap.name}: ${cap.statusSummary}`);
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function buildIdempotencyKey(input: {
  exportId: string;
  platform: PublishingPlatformId;
  title: string;
  scheduledFor?: string | null;
}): string {
  const base = `${input.exportId}|${input.platform}|${input.title.trim().toLowerCase()}|${input.scheduledFor ?? "now"}`;
  // Deterministic 32-bit FNV-1a double-mix hex (works identically in browser & Node without deps)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < base.length; i++) {
    const c = base.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `pub-${input.platform}-${hex1}${hex2}`;
}

export function computeRetryDelayMs(attemptCount: number): number {
  const clamped = Math.max(1, Math.min(8, Math.round(attemptCount)));
  return Math.min(60 * 60_000, 30_000 * Math.pow(2, clamped - 1));
}

export function nextStatusAfterFailure(
  attemptCount: number,
  maxAttempts: number
): "failed" | "dead_letter" {
  return attemptCount >= maxAttempts ? "dead_letter" : "failed";
}

export function parseChapters(raw: string): Array<{ timestamp: string; label: string }> {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const results: Array<{ timestamp: string; label: string }> = [];
  for (const line of lines) {
    const match = /^(\d{1,2}:\d{2}(?::\d{2})?)\s+[-–—:]?\s*(.+)$/.exec(line);
    if (match) {
      results.push({ timestamp: match[1], label: match[2].trim().slice(0, 120) });
    }
  }
  return results;
}

export function validateThumbnailDataUrl(
  dataUrl: string,
  platform: PublishingPlatformId
): { valid: boolean; errors: string[]; estimatedBytes: number } {
  const cap = PUBLISHING_CAPABILITIES[platform];
  const errors: string[] = [];
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    return { valid: false, errors: ["Thumbnail must be a valid PNG, JPEG or WebP image."], estimatedBytes: 0 };
  }
  const base64Len = match[2].length;
  const estimatedBytes = Math.floor((base64Len * 3) / 4);
  if (estimatedBytes > cap.thumbnailSpec.maxBytes) {
    errors.push(
      `Thumbnail (${(estimatedBytes / 1_000_000).toFixed(2)} MB) exceeds ${cap.name}'s ${(cap.thumbnailSpec.maxBytes / 1_000_000).toFixed(1)} MB limit.`
    );
  }
  return { valid: errors.length === 0, errors, estimatedBytes };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? "");
  // Neutralize CSV formula injection (=, +, -, @) for Excel/Sheets safety
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportPublishingReportCsv(
  rows: Array<{
    jobId: string;
    platform: string;
    title: string;
    status: string;
    scheduledFor?: string | null;
    publishedAt?: string | null;
    publishedUrl?: string | null;
    views?: number | null;
    likes?: number | null;
    comments?: number | null;
  }>
): string {
  const header = [
    "Job ID",
    "Platform",
    "Title",
    "Status",
    "Scheduled For",
    "Published At",
    "Published URL",
    "Views",
    "Likes",
    "Comments"
  ].join(",");
  const lines = rows.map((r) =>
    [
      r.jobId,
      r.platform,
      r.title,
      r.status,
      r.scheduledFor ?? "",
      r.publishedAt ?? "",
      r.publishedUrl ?? "",
      r.views ?? "N/A",
      r.likes ?? "N/A",
      r.comments ?? "N/A"
    ]
      .map(escapeCsvCell)
      .join(",")
  );
  return `${[header, ...lines].join("\n")}\n`;
}

export function formatScheduledInTimezone(iso: string | null | undefined, timezone = "UTC"): string {
  if (!iso) return "Immediate";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone || "UTC"
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function publishingStatusLabel(status: PublishingJobStatus): string {
  switch (status) {
    case "draft": return "Draft";
    case "scheduled": return "Scheduled";
    case "queued": return "Queued";
    case "uploading": return "Uploading";
    case "processing": return "Processing";
    case "published": return "Published";
    case "failed": return "Retrying";
    case "cancelled": return "Cancelled";
    case "dead_letter": return "Needs attention";
    default: return status;
  }
}
