import { getUserConnectionWithSecrets, saveUserConnection } from "@/lib/social-connections-store";

export type YouTubeUploadParams = {
  userId: string;
  signedVideoUrl: string;
  sizeBytes: number;
  title: string;
  description: string;
  visibility: "public" | "private" | "unlisted";
  tags?: string[];
  categoryId?: string;
  publishAtIso?: string | null;
  thumbnailDataUrl?: string | null;
};

export type YouTubeUploadResult = {
  videoId: string;
  url: string;
  thumbnailUploaded: boolean;
  thumbnailError?: string;
};

async function refreshGoogleToken(refreshToken: string) {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("YouTube sign-in credentials are not configured on this server.");
  }
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token"
    }),
    cache: "no-store"
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok || typeof data.access_token !== "string") {
    throw new Error("YouTube session expired. Reconnect your account to continue.");
  }
  return data;
}

export async function getValidYouTubeAccessToken(userId: string) {
  const connection = await getUserConnectionWithSecrets(userId, "youtube");
  if (!connection) {
    throw new Error("Connect your YouTube account before publishing.");
  }
  let accessToken = connection.secrets.access_token || "";
  if (!accessToken) {
    throw new Error("Reconnect your YouTube account to enable direct uploads.");
  }
  const expiresSoon =
    !connection.expiresAt || new Date(connection.expiresAt).getTime() < Date.now() + 60_000;
  if (
    expiresSoon &&
    connection.secrets.refresh_token &&
    process.env.YOUTUBE_CLIENT_ID &&
    process.env.YOUTUBE_CLIENT_SECRET
  ) {
    const refreshed = await refreshGoogleToken(connection.secrets.refresh_token);
    accessToken = String(refreshed.access_token);
    const expiresAt = new Date(
      Date.now() + Number(refreshed.expires_in ?? 3600) * 1000
    ).toISOString();
    await saveUserConnection(userId, {
      platform: "youtube",
      accountId: connection.accountId,
      accountName: connection.accountName,
      expiresAt,
      secrets: {
        ...connection.secrets,
        access_token: accessToken,
        expires_at: expiresAt
      }
    });
  }
  return { accessToken, connection };
}

export async function uploadYouTubeThumbnail(
  accessToken: string,
  videoId: string,
  dataUrl: string
): Promise<{ ok: boolean; error?: string }> {
  const match = /^data:(image\/(?:png|jpeg|jpg));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return { ok: false, error: "Thumbnail must be PNG or JPEG for YouTube." };
  const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.byteLength > 2_000_000) {
    return { ok: false, error: "Thumbnail exceeds YouTube's 2 MB limit." };
  }
  const res = await fetch(
    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}&uploadType=media`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": mimeType,
        "Content-Length": String(bytes.byteLength)
      },
      body: bytes,
      cache: "no-store"
    }
  );
  if (!res.ok) {
    return { ok: false, error: `Thumbnail upload returned HTTP ${res.status}.` };
  }
  return { ok: true };
}

export async function performYouTubeResumableUpload(
  params: YouTubeUploadParams
): Promise<YouTubeUploadResult> {
  const { accessToken } = await getValidYouTubeAccessToken(params.userId);
  const source = await fetch(params.signedVideoUrl, { cache: "no-store" });
  if (!source.ok || !source.body) {
    throw new Error("Could not read the completed MP4 export.");
  }

  const snippet: Record<string, unknown> = {
    title: params.title.slice(0, 100),
    description: params.description.slice(0, 5000)
  };
  if (params.tags?.length) snippet.tags = params.tags.slice(0, 30);
  if (params.categoryId) snippet.categoryId = params.categoryId;

  const statusObj: Record<string, unknown> = {
    privacyStatus: params.publishAtIso ? "private" : params.visibility,
    selfDeclaredMadeForKids: false
  };
  if (params.publishAtIso) {
    statusObj.publishAt = params.publishAtIso;
  }

  const initiation = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": "video/mp4",
        "X-Upload-Content-Length": String(params.sizeBytes)
      },
      body: JSON.stringify({ snippet, status: statusObj }),
      cache: "no-store"
    }
  );

  if (!initiation.ok) {
    await source.body.cancel();
    const detail = await initiation.text();
    throw new Error(`YouTube upload initialization failed (${initiation.status}): ${detail.slice(0, 400)}`);
  }

  const uploadUrl = initiation.headers.get("Location");
  if (!uploadUrl) {
    await source.body.cancel();
    throw new Error("YouTube did not return a resumable upload URL.");
  }

  const uploadOptions = {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Length": String(params.sizeBytes) },
    body: source.body,
    duplex: "half"
  } as RequestInit & { duplex: "half" };

  const uploaded = await fetch(uploadUrl, uploadOptions);
  const result = (await uploaded.json().catch(() => ({}))) as Record<string, unknown>;
  if (!uploaded.ok || typeof result.id !== "string") {
    throw new Error(
      `YouTube video upload failed (${uploaded.status}): ${String(result.error ?? "Unknown provider response").slice(0, 400)}`
    );
  }

  let thumbnailUploaded = false;
  let thumbnailError: string | undefined;
  if (params.thumbnailDataUrl) {
    const thumbRes = await uploadYouTubeThumbnail(accessToken, result.id, params.thumbnailDataUrl);
    thumbnailUploaded = thumbRes.ok;
    thumbnailError = thumbRes.error;
  }

  return {
    videoId: result.id,
    url: `https://www.youtube.com/watch?v=${result.id}`,
    thumbnailUploaded,
    thumbnailError
  };
}

export async function fetchYouTubeVideoStats(
  userId: string,
  videoIds: string[]
): Promise<Map<string, { views: number; likes: number; comments: number }>> {
  const stats = new Map<string, { views: number; likes: number; comments: number }>();
  const cleanIds = videoIds.filter((id) => /^[A-Za-z0-9_-]{6,24}$/.test(id)).slice(0, 50);
  if (!cleanIds.length) return stats;

  const { accessToken } = await getValidYouTubeAccessToken(userId);
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(cleanIds.join(","))}`,
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (!res.ok) return stats;

  const json = (await res.json().catch(() => ({}))) as {
    items?: Array<{
      id?: string;
      statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
    }>;
  };
  for (const item of json.items ?? []) {
    if (!item.id || !item.statistics) continue;
    stats.set(item.id, {
      views: Number(item.statistics.viewCount ?? 0) || 0,
      likes: Number(item.statistics.likeCount ?? 0) || 0,
      comments: Number(item.statistics.commentCount ?? 0) || 0
    });
  }
  return stats;
}

export async function uploadMetaVideoOrReel(input: {
  userId: string;
  platform: "facebook" | "instagram";
  signedVideoUrl: string;
  title: string;
  description: string;
}): Promise<{ postId: string; url: string }> {
  const connection = await getUserConnectionWithSecrets(input.userId, input.platform);
  if (!connection) {
    throw new Error(`Connect your ${input.platform === "facebook" ? "Facebook" : "Instagram"} account first.`);
  }
  if (!process.env.META_APP_ID || !process.env.META_APP_SECRET) {
    throw new Error("Meta publishing credentials are not enabled on this server yet.");
  }

  if (input.platform === "facebook") {
    const pageId = connection.secrets.page_id;
    const pageToken = connection.secrets.page_access_token;
    if (!pageId || !pageToken) {
      throw new Error("Reconnect Facebook and grant Page publishing permission.");
    }
    const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/videos`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        access_token: pageToken,
        file_url: input.signedVideoUrl,
        title: input.title.slice(0, 255),
        description: input.description.slice(0, 5000)
      }),
      cache: "no-store"
    });
    const json = (await res.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
    if (!res.ok || !json.id) {
      throw new Error(json.error?.message || `Facebook video publish failed (${res.status}).`);
    }
    return { postId: json.id, url: `https://www.facebook.com/${pageId}/videos/${json.id}` };
  }

  // Instagram Reels container publish
  const igToken = connection.secrets.page_access_token || connection.secrets.access_token;
  if (!igToken || !connection.accountId) {
    throw new Error("Reconnect an Instagram Business account linked to a Facebook Page.");
  }
  const createRes = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(connection.accountId)}/media`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        access_token: igToken,
        media_type: "REELS",
        video_url: input.signedVideoUrl,
        caption: [input.title, input.description].filter(Boolean).join("\n\n").slice(0, 2200)
      }),
      cache: "no-store"
    }
  );
  const created = (await createRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!createRes.ok || !created.id) {
    throw new Error(created.error?.message || `Instagram container creation failed (${createRes.status}).`);
  }

  const pubRes = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(connection.accountId)}/media_publish`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ access_token: igToken, creation_id: created.id }),
      cache: "no-store"
    }
  );
  const published = (await pubRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!pubRes.ok || !published.id) {
    throw new Error(published.error?.message || "Instagram media container is still processing or failed to publish.");
  }
  return { postId: published.id, url: `https://www.instagram.com/${connection.accountName.replace(/^@/, "")}` };
}
