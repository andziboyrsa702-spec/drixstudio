export type SocialPlatformId = "youtube" | "facebook" | "instagram" | "twitch" | "tiktok";

export type SocialPlatformMeta = {
  id: SocialPlatformId;
  name: string;
  shortLabel: string;
  accentColor: string;
  /** Official platform RTMPS ingest base URL (hidden behind the scenes for users) */
  ingestBaseUrl: string;
  /** Direct browser URL where users sign in to manage Live on that platform */
  liveDashboardUrl: string;
  /** Direct browser URL for uploading videos on that platform */
  uploadStudioUrl: string;
  /** Friendly, zero-jargon 1-line description */
  tagline: string;
  /** Friendly format hint for Publishing Centre */
  formatNotes: string;
  /** Step-by-step plain-English instructions for quick browser link */
  quickConnectHint: string;
};

export const SOCIAL_PLATFORM_IDS: SocialPlatformId[] = [
  "youtube",
  "facebook",
  "instagram",
  "twitch",
  "tiktok"
];

export const SOCIAL_PLATFORMS: Record<SocialPlatformId, SocialPlatformMeta> = {
  youtube: {
    id: "youtube",
    name: "YouTube",
    shortLabel: "YT",
    accentColor: "#ed1c2b",
    ingestBaseUrl: "rtmps://a.rtmps.youtube.com/live2/",
    liveDashboardUrl: "https://studio.youtube.com/channel/UC/livestreaming",
    uploadStudioUrl: "https://studio.youtube.com/",
    tagline: "Sign in with your Google account to go live & upload directly.",
    formatNotes: "16:9 1080p/4K MP4 or 9:16 Shorts.",
    quickConnectHint: "Open YouTube Studio Live, sign in to Google, and copy your Stream Key."
  },
  facebook: {
    id: "facebook",
    name: "Facebook",
    shortLabel: "FB",
    accentColor: "#1877f2",
    ingestBaseUrl: "rtmps://live-api-s.facebook.com:443/rtmp/",
    liveDashboardUrl: "https://www.facebook.com/live/producer",
    uploadStudioUrl: "https://business.facebook.com/latest/home",
    tagline: "Connect your Facebook account or Page to stream & share live.",
    formatNotes: "16:9 Landscape or 1:1 Square MP4.",
    quickConnectHint: "Open Facebook Live Producer in your browser, select Streaming Software, and copy the Stream Key."
  },
  instagram: {
    id: "instagram",
    name: "Instagram",
    shortLabel: "IG",
    accentColor: "#f59e0b",
    ingestBaseUrl: "rtmps://live-upload.instagram.com:443/rtmp/",
    liveDashboardUrl: "https://www.instagram.com/",
    uploadStudioUrl: "https://www.instagram.com/",
    tagline: "Connect Instagram Live Producer for vertical & studio broadcasts.",
    formatNotes: "9:16 Reels or 4:5 Portrait MP4.",
    quickConnectHint: "Open Instagram in your browser, click Create -> Live video, and copy the Stream Key."
  },
  twitch: {
    id: "twitch",
    name: "Twitch",
    shortLabel: "TW",
    accentColor: "#38bdf8",
    ingestBaseUrl: "rtmps://ingest.global-contribute.live-video.net/app/",
    liveDashboardUrl: "https://dashboard.twitch.tv/settings/stream",
    uploadStudioUrl: "https://dashboard.twitch.tv/",
    tagline: "Sign in with Twitch to broadcast straight to your channel.",
    formatNotes: "16:9 1080p60 Broadcast Stream.",
    quickConnectHint: "Open Twitch Creator Dashboard -> Settings -> Stream, and copy your Primary Stream Key."
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok",
    shortLabel: "TT",
    accentColor: "#22d3ee",
    ingestBaseUrl: "rtmps://push.tiktokv.com/live/",
    liveDashboardUrl: "https://www.tiktok.com/live",
    uploadStudioUrl: "https://www.tiktok.com/creator-center/upload",
    tagline: "Connect TikTok LIVE & Creator Center in one step.",
    formatNotes: "9:16 Vertical 1080×1920 MP4.",
    quickConnectHint: "Open TikTok LIVE Center in your browser and copy your Stream Key."
  }
};

export const SOCIAL_PLATFORM_LIST: SocialPlatformMeta[] = SOCIAL_PLATFORM_IDS.map(
  id => SOCIAL_PLATFORMS[id]
);

export function isSocialPlatformId(value: string): value is SocialPlatformId {
  return (SOCIAL_PLATFORM_IDS as string[]).includes(value);
}

/**
 * Detects an rtmp:// or rtmps:// URL that only contains the server/application path
 * (e.g. "rtmp://a.rtmp.youtube.com/live2") with no stream key appended after it.
 */
export function isBareRtmpServerUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!/^rtmps?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed.replace(/^rtmps?:\/\//i, "https://"));
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments.length === 0) return true;
    if (segments.length === 1 && /^(live|live2|rtmp|app|stream|ingest|publish)$/i.test(segments[0])) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Joins the official platform RTMPS server URL with a pasted Stream Key cleanly.
 * If the user pasted a complete rtmp:// or rtmps:// URL, returns it trimmed as-is.
 */
export function buildPlatformIngestUrl(platform: SocialPlatformId, rawStreamKey: string): string {
  const cleaned = rawStreamKey.trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  if (/^rtmps?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  const base = SOCIAL_PLATFORMS[platform].ingestBaseUrl;
  return `${base.replace(/\/+$/, "")}/${cleaned.replace(/^\/+/, "")}`;
}

/**
 * Validates relative app return paths so post-OAuth redirects can never leave the app origin.
 */
export function sanitizeReturnPath(raw: string | null | undefined, fallback = "/live"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (raw.includes("\\") || /[\r\n]/.test(raw)) return fallback;
  return raw;
}
