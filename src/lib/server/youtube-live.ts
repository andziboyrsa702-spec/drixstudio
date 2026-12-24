import {
  saveUserConnection,
  type FullSocialConnection
} from "@/lib/social-connections-store";

export type YouTubeVisibility = "public" | "unlisted" | "private";

export type YouTubeThumbnailPayload = {
  buffer: Buffer;
  mimeType: string;
};

export async function ensureFreshYouTubeToken(
  userId: string,
  conn: FullSocialConnection
): Promise<string> {
  let token = conn.secrets.access_token || "";
  const expiresSoon =
    !conn.expiresAt || new Date(conn.expiresAt).getTime() < Date.now() + 60_000;

  if (
    expiresSoon &&
    conn.secrets.refresh_token &&
    process.env.YOUTUBE_CLIENT_ID &&
    process.env.YOUTUBE_CLIENT_SECRET
  ) {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.YOUTUBE_CLIENT_ID,
        client_secret: process.env.YOUTUBE_CLIENT_SECRET,
        refresh_token: conn.secrets.refresh_token,
        grant_type: "refresh_token"
      }),
      cache: "no-store"
    });
    const data = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      expires_in?: number;
    };
    if (res.ok && data.access_token) {
      token = data.access_token;
      const expiresAt = new Date(
        Date.now() + Number(data.expires_in ?? 3600) * 1000
      ).toISOString();
      await saveUserConnection(userId, {
        platform: "youtube",
        accountId: conn.accountId,
        accountName: conn.accountName,
        expiresAt,
        secrets: {
          ...conn.secrets,
          access_token: token,
          expires_at: expiresAt
        }
      });
    }
  }
  return token;
}

export function parseYouTubeThumbnailDataUrl(
  raw?: string
): YouTubeThumbnailPayload | null {
  if (!raw || typeof raw !== "string") return null;
  const match = raw.match(
    /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) return null;
  const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.byteLength === 0 || buffer.byteLength > 2_500_000) return null;
  return { buffer, mimeType };
}

export async function uploadYouTubeThumbnail(
  accessToken: string,
  videoId: string,
  thumbnail: YouTubeThumbnailPayload
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(
      `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}&uploadType=media`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": thumbnail.mimeType
        },
        body: new Uint8Array(thumbnail.buffer),
        cache: "no-store"
      }
    );
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      return {
        ok: false,
        error:
          json.error?.message ||
          "YouTube thumbnail could not be uploaded automatically."
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "YouTube thumbnail upload failed."
    };
  }
}

async function ensureReusableYouTubeStream(
  accessToken: string
): Promise<{ streamId: string; ingestUrl: string }> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json"
  };

  const listRes = await fetch(
    "https://www.googleapis.com/youtube/v3/liveStreams?part=id,cdn,snippet&mine=true&maxResults=10",
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (listRes.ok) {
    const listJson = (await listRes.json().catch(() => ({}))) as {
      items?: Array<{
        id?: string;
        cdn?: {
          ingestionInfo?: {
            ingestionAddress?: string;
            rtmpsIngestionAddress?: string;
            streamName?: string;
          };
        };
      }>;
    };
    const reusable = listJson.items?.find(
      item =>
        item.id &&
        item.cdn?.ingestionInfo?.streamName &&
        (item.cdn.ingestionInfo.rtmpsIngestionAddress ||
          item.cdn.ingestionInfo.ingestionAddress)
    );
    if (reusable?.id && reusable.cdn?.ingestionInfo?.streamName) {
      const addr = (
        reusable.cdn.ingestionInfo.rtmpsIngestionAddress ||
        reusable.cdn.ingestionInfo.ingestionAddress ||
        "rtmps://a.rtmps.youtube.com/live2"
      ).replace(/\/+$/, "");
      return {
        streamId: reusable.id,
        ingestUrl: `${addr}/${reusable.cdn.ingestionInfo.streamName}`
      };
    }
  }

  const createStreamRes = await fetch(
    "https://www.googleapis.com/youtube/v3/liveStreams?part=snippet,cdn",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        snippet: { title: "DRIX STUDIO Live Stream" },
        cdn: {
          frameRate: "variable",
          ingestionType: "rtmp",
          resolution: "variable"
        }
      }),
      cache: "no-store"
    }
  );
  const streamJson = (await createStreamRes.json().catch(() => ({}))) as {
    id?: string;
    cdn?: {
      ingestionInfo?: {
        ingestionAddress?: string;
        rtmpsIngestionAddress?: string;
        streamName?: string;
      };
    };
  };
  if (
    !createStreamRes.ok ||
    !streamJson.id ||
    !streamJson.cdn?.ingestionInfo?.streamName
  ) {
    throw new Error(
      "Could not create YouTube stream link. Try reconnecting YouTube."
    );
  }
  const addr = (
    streamJson.cdn.ingestionInfo.rtmpsIngestionAddress ||
    streamJson.cdn.ingestionInfo.ingestionAddress ||
    "rtmps://a.rtmps.youtube.com/live2"
  ).replace(/\/+$/, "");
  return {
    streamId: streamJson.id,
    ingestUrl: `${addr}/${streamJson.cdn.ingestionInfo.streamName}`
  };
}

export async function createYouTubeLiveBroadcast(
  accessToken: string,
  opts: {
    title: string;
    description: string;
    visibility: YouTubeVisibility;
    scheduledStartTime?: string;
    scheduledEndTime?: string | null;
    thumbnail?: YouTubeThumbnailPayload | null;
    enableAutoStart?: boolean;
    enableAutoStop?: boolean;
  }
): Promise<{
  ingestUrl: string;
  watchUrl: string;
  broadcastId: string;
  streamId: string;
  thumbnailApplied: boolean;
  thumbnailWarning?: string;
}> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json"
  };

  const startIso =
    opts.scheduledStartTime && Number.isFinite(Date.parse(opts.scheduledStartTime))
      ? new Date(opts.scheduledStartTime).toISOString()
      : new Date().toISOString();

  const snippet: Record<string, unknown> = {
    title: opts.title.slice(0, 100) || "DRIX STUDIO Live",
    description: opts.description.slice(0, 4000),
    scheduledStartTime: startIso
  };
  if (
    opts.scheduledEndTime &&
    Number.isFinite(Date.parse(opts.scheduledEndTime)) &&
    Date.parse(opts.scheduledEndTime) > Date.parse(startIso)
  ) {
    snippet.scheduledEndTime = new Date(opts.scheduledEndTime).toISOString();
  }

  const broadcastRes = await fetch(
    "https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status,contentDetails",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        snippet,
        status: {
          privacyStatus: opts.visibility,
          selfDeclaredMadeForKids: false
        },
        contentDetails: {
          enableAutoStart: opts.enableAutoStart ?? true,
          enableAutoStop: opts.enableAutoStop ?? true,
          enableDvr: true,
          latencyPreference: "low"
        }
      }),
      cache: "no-store"
    }
  );
  const broadcastJson = (await broadcastRes.json().catch(() => ({}))) as {
    id?: string;
    error?: { message?: string; errors?: Array<{ reason?: string }> };
  };
  if (!broadcastRes.ok || !broadcastJson.id) {
    const reason = broadcastJson.error?.errors?.[0]?.reason || "";
    if (reason === "liveStreamingNotEnabled") {
      throw new Error(
        "Your YouTube channel needs live streaming enabled once in YouTube Studio (YouTube requires a 24-hour first-time activation)."
      );
    }
    if (reason === "invalidScheduledStartTime") {
      throw new Error(
        "YouTube requires the scheduled start time to be in the future (or choose a time a few minutes from now)."
      );
    }
    if (broadcastRes.status === 401 || broadcastRes.status === 403) {
      throw new Error(
        "Your YouTube sign-in expired or needs live streaming permission. Click Reconnect YouTube."
      );
    }
    throw new Error(
      broadcastJson.error?.message || "Could not create YouTube Live broadcast."
    );
  }

  const { streamId, ingestUrl } = await ensureReusableYouTubeStream(accessToken);

  const bindRes = await fetch(
    `https://www.googleapis.com/youtube/v3/liveBroadcasts/bind?id=${encodeURIComponent(broadcastJson.id)}&part=id,contentDetails&streamId=${encodeURIComponent(streamId)}`,
    { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (!bindRes.ok) {
    throw new Error(
      "Your YouTube broadcast was created, but linking the stream failed. Open YouTube Studio or reconnect YouTube."
    );
  }

  let thumbnailApplied = false;
  let thumbnailWarning: string | undefined;
  if (opts.thumbnail) {
    const thumbRes = await uploadYouTubeThumbnail(
      accessToken,
      broadcastJson.id,
      opts.thumbnail
    );
    thumbnailApplied = thumbRes.ok;
    if (!thumbRes.ok) {
      thumbnailWarning = `Scheduled on YouTube, but thumbnail wasn't applied: ${thumbRes.error}`;
    }
  }

  return {
    broadcastId: broadcastJson.id,
    streamId,
    ingestUrl,
    watchUrl: `https://www.youtube.com/watch?v=${broadcastJson.id}`,
    thumbnailApplied,
    thumbnailWarning
  };
}

/**
 * Reuses an already-scheduled YouTube broadcast so pressing GO LIVE in Live Studio
 * streams directly into the scheduled upcoming event on the user's YouTube channel.
 */
export async function resolveScheduledYouTubeBroadcast(
  accessToken: string,
  broadcastId: string
): Promise<{
  broadcastId: string;
  ingestUrl: string;
  watchUrl: string;
}> {
  const { streamId, ingestUrl } = await ensureReusableYouTubeStream(accessToken);

  // Verify broadcast exists and read any already-bound stream
  const checkRes = await fetch(
    `https://www.googleapis.com/youtube/v3/liveBroadcasts?part=id,contentDetails,status&id=${encodeURIComponent(broadcastId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  const checkJson = (await checkRes.json().catch(() => ({}))) as {
    items?: Array<{
      id?: string;
      status?: { lifeCycleStatus?: string };
      contentDetails?: { boundStreamId?: string };
    }>;
  };
  const item = checkJson.items?.[0];
  if (!checkRes.ok || !item?.id) {
    throw new Error(
      "That scheduled YouTube broadcast could not be found. It may have been deleted in YouTube Studio."
    );
  }

  const boundId = item.contentDetails?.boundStreamId;
  if (boundId) {
    const sRes = await fetch(
      `https://www.googleapis.com/youtube/v3/liveStreams?part=id,cdn&id=${encodeURIComponent(boundId)}`,
      { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
    );
    const sJson = (await sRes.json().catch(() => ({}))) as {
      items?: Array<{
        cdn?: {
          ingestionInfo?: {
            ingestionAddress?: string;
            rtmpsIngestionAddress?: string;
            streamName?: string;
          };
        };
      }>;
    };
    const info = sJson.items?.[0]?.cdn?.ingestionInfo;
    if (sRes.ok && info?.streamName && (info.rtmpsIngestionAddress || info.ingestionAddress)) {
      const addr = (info.rtmpsIngestionAddress || info.ingestionAddress || "").replace(/\/+$/, "");
      return {
        broadcastId: item.id,
        ingestUrl: `${addr}/${info.streamName}`,
        watchUrl: `https://www.youtube.com/watch?v=${item.id}`
      };
    }
  }

  // Otherwise bind our reusable stream right now
  await fetch(
    `https://www.googleapis.com/youtube/v3/liveBroadcasts/bind?id=${encodeURIComponent(item.id)}&part=id,contentDetails&streamId=${encodeURIComponent(streamId)}`,
    { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );

  return {
    broadcastId: item.id,
    ingestUrl,
    watchUrl: `https://www.youtube.com/watch?v=${item.id}`
  };
}

export async function deleteYouTubeLiveBroadcast(
  accessToken: string,
  broadcastId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/liveBroadcasts?id=${encodeURIComponent(broadcastId)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store"
      }
    );
    if (!res.ok && res.status !== 404) {
      const json = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      return {
        ok: false,
        error: json.error?.message || "Could not remove the scheduled broadcast from YouTube."
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not reach YouTube to remove the broadcast."
    };
  }
}
