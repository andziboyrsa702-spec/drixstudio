import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getUserConnectionWithSecrets,
  saveUserConnection,
  type FullSocialConnection
} from "@/lib/social-connections-store";
import {
  buildPlatformIngestUrl,
  isBareRtmpServerUrl,
  isSocialPlatformId,
  SOCIAL_PLATFORMS,
  type SocialPlatformId
} from "@/lib/social-platforms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ResolvedBroadcastTarget = {
  platform: SocialPlatformId;
  accountName: string;
  ingestUrl: string;
  watchUrl: string | null;
  broadcastId?: string;
};

async function ensureFreshYouTubeToken(userId: string, conn: FullSocialConnection): Promise<string> {
  let token = conn.secrets.access_token || "";
  const expiresSoon =
    !conn.expiresAt || new Date(conn.expiresAt).getTime() < Date.now() + 60_000;

  if (expiresSoon && conn.secrets.refresh_token && process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET) {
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
    const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
    if (res.ok && data.access_token) {
      token = data.access_token;
      const expiresAt = new Date(Date.now() + Number(data.expires_in ?? 3600) * 1000).toISOString();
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

function parseThumbnailDataUrl(
  raw?: string
): { buffer: Buffer; mimeType: string } | null {
  if (!raw || typeof raw !== "string") return null;
  const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.byteLength === 0 || buffer.byteLength > 2_500_000) return null;
  return { buffer, mimeType };
}

async function uploadYouTubeThumbnail(
  accessToken: string,
  videoId: string,
  thumbnail: { buffer: Buffer; mimeType: string }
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
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      return {
        ok: false,
        error: json.error?.message || "YouTube thumbnail could not be uploaded automatically."
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "YouTube thumbnail upload failed."
    };
  }
}

async function createYouTubeLiveBroadcast(
  accessToken: string,
  opts: {
    title: string;
    description: string;
    visibility: "public" | "unlisted" | "private";
    thumbnail?: { buffer: Buffer; mimeType: string } | null;
  }
): Promise<{ ingestUrl: string; watchUrl: string; broadcastId: string; thumbnailWarning?: string }> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json"
  };

  // 1. Create YouTube Live Broadcast with Auto-Start & Auto-Stop so hitting Go Live starts immediately like OBS Studio
  const broadcastRes = await fetch(
    "https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status,contentDetails",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        snippet: {
          title: opts.title.slice(0, 100) || "DRIX STUDIO Live",
          description: opts.description.slice(0, 4000),
          scheduledStartTime: new Date().toISOString()
        },
        status: {
          privacyStatus: opts.visibility,
          selfDeclaredMadeForKids: false
        },
        contentDetails: {
          enableAutoStart: true,
          enableAutoStop: true,
          enableDvr: false,
          latencyPreference: "ultraLow"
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
    if (broadcastRes.status === 401 || broadcastRes.status === 403) {
      throw new Error("Your YouTube sign-in expired or needs live streaming permission. Click Reconnect YouTube.");
    }
    throw new Error(broadcastJson.error?.message || "Could not start YouTube Live broadcast.");
  }

  // 2. Reuse existing YouTube Live Stream key if available, otherwise create one automatically
  let streamId = "";
  let ingestUrl = "";
  const listRes = await fetch(
    "https://www.googleapis.com/youtube/v3/liveStreams?part=id,cdn,snippet&mine=true&maxResults=10",
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (listRes.ok) {
    const listJson = (await listRes.json().catch(() => ({}))) as {
      items?: Array<{
        id?: string;
        cdn?: {
          ingestionInfo?: { ingestionAddress?: string; rtmpsIngestionAddress?: string; streamName?: string };
        };
      }>;
    };
    const reusable = listJson.items?.find(
      item =>
        item.id &&
        item.cdn?.ingestionInfo?.streamName &&
        (item.cdn.ingestionInfo.rtmpsIngestionAddress || item.cdn.ingestionInfo.ingestionAddress)
    );
    if (reusable?.id && reusable.cdn?.ingestionInfo?.streamName) {
      streamId = reusable.id;
      const addr = (
        reusable.cdn.ingestionInfo.rtmpsIngestionAddress ||
        reusable.cdn.ingestionInfo.ingestionAddress ||
        "rtmps://a.rtmps.youtube.com/live2"
      ).replace(/\/+$/, "");
      ingestUrl = `${addr}/${reusable.cdn.ingestionInfo.streamName}`;
    }
  }

  if (!streamId) {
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
        ingestionInfo?: { ingestionAddress?: string; rtmpsIngestionAddress?: string; streamName?: string };
      };
    };
    if (!createStreamRes.ok || !streamJson.id || !streamJson.cdn?.ingestionInfo?.streamName) {
      throw new Error("Could not create YouTube stream link. Try reconnecting YouTube.");
    }
    streamId = streamJson.id;
    const addr = (
      streamJson.cdn.ingestionInfo.rtmpsIngestionAddress ||
      streamJson.cdn.ingestionInfo.ingestionAddress ||
      "rtmps://a.rtmps.youtube.com/live2"
    ).replace(/\/+$/, "");
    ingestUrl = `${addr}/${streamJson.cdn.ingestionInfo.streamName}`;
  }

  // 3. Bind stream to broadcast
  const bindRes = await fetch(
    `https://www.googleapis.com/youtube/v3/liveBroadcasts/bind?id=${encodeURIComponent(broadcastJson.id)}&part=id,contentDetails&streamId=${encodeURIComponent(streamId)}`,
    { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (!bindRes.ok) {
    throw new Error("Could not link your YouTube broadcast stream. Please try again.");
  }

  let thumbnailWarning: string | undefined;
  if (opts.thumbnail) {
    const thumbRes = await uploadYouTubeThumbnail(accessToken, broadcastJson.id, opts.thumbnail);
    if (!thumbRes.ok) {
      thumbnailWarning = `Stream started, but YouTube thumbnail wasn't applied: ${thumbRes.error}`;
    }
  }

  return {
    broadcastId: broadcastJson.id,
    ingestUrl,
    watchUrl: `https://www.youtube.com/watch?v=${broadcastJson.id}`,
    thumbnailWarning
  };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to go live." }, { status: 401 });
  }

  let body: {
    platforms?: string[];
    title?: string;
    description?: string;
    visibility?: string;
    thumbnailDataUrl?: string;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const requested = Array.isArray(body.platforms)
    ? body.platforms.map(p => String(p).toLowerCase()).filter(isSocialPlatformId)
    : [];
  if (requested.length === 0) {
    return NextResponse.json(
      { error: "Select at least one connected account (YouTube, Facebook, Instagram, Twitch, or TikTok)." },
      { status: 400 }
    );
  }

  const title = String(body.title ?? "").trim().slice(0, 100) || "DRIX STUDIO Live";
  const description = String(body.description ?? "").trim().slice(0, 4000);
  const visibility: "public" | "unlisted" | "private" =
    body.visibility === "private" || body.visibility === "unlisted" ? body.visibility : "public";
  const thumbnail = parseThumbnailDataUrl(body.thumbnailDataUrl);

  const targets: ResolvedBroadcastTarget[] = [];
  const warnings: Array<{ platform: SocialPlatformId; message: string }> = [];

  for (const platform of requested.slice(0, 3)) {
    const conn = await getUserConnectionWithSecrets(user.id, platform);
    if (!conn) {
      warnings.push({
        platform,
        message: `${SOCIAL_PLATFORMS[platform].name} is not connected yet.`
      });
      continue;
    }

    try {
      // If connected via Stream Key (works for any of the 5 platforms)
      if (conn.secrets.stream_key) {
        const ingestUrl = buildPlatformIngestUrl(platform, conn.secrets.stream_key);
        if (!ingestUrl) throw new Error("Saved stream key is empty.");
        if (isBareRtmpServerUrl(ingestUrl)) {
          throw new Error(
            `Your saved ${SOCIAL_PLATFORMS[platform].name} connection only has the Server URL (${ingestUrl}) without a Stream Key. Disconnect ${SOCIAL_PLATFORMS[platform].name}, copy your Stream Key from ${SOCIAL_PLATFORMS[platform].name} Live, and reconnect.`
          );
        }
        targets.push({
          platform,
          accountName: conn.accountName,
          ingestUrl,
          watchUrl: conn.channelUrl || SOCIAL_PLATFORMS[platform].liveDashboardUrl
        });
        continue;
      }

      // YouTube OAuth automatic broadcast creation
      if (platform === "youtube" && conn.secrets.access_token) {
        const freshToken = await ensureFreshYouTubeToken(user.id, conn);
        const live = await createYouTubeLiveBroadcast(freshToken, {
          title,
          description,
          visibility,
          thumbnail
        });
        if (live.thumbnailWarning) {
          warnings.push({ platform: "youtube", message: live.thumbnailWarning });
        }
        targets.push({
          platform: "youtube",
          accountName: conn.accountName,
          ingestUrl: live.ingestUrl,
          watchUrl: live.watchUrl,
          broadcastId: live.broadcastId
        });
        continue;
      }

      // Facebook OAuth automatic Live Video creation
      if (platform === "facebook" && (conn.secrets.page_access_token || conn.secrets.access_token)) {
        const fbToken = conn.secrets.page_access_token || conn.secrets.access_token || "";
        const targetNode = conn.secrets.page_id || "me";
        const fbRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(targetNode)}/live_videos`,
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              access_token: fbToken,
              status: "LIVE_NOW",
              title,
              description
            }),
            cache: "no-store"
          }
        );
        const fbJson = (await fbRes.json().catch(() => ({}))) as {
          id?: string;
          secure_stream_url?: string;
          stream_url?: string;
          permalink_url?: string;
          error?: { message?: string };
        };
        const streamUrl = fbJson.secure_stream_url || fbJson.stream_url;
        if (!fbRes.ok || !streamUrl) {
          throw new Error(fbJson.error?.message || "Could not start Facebook Live right now. Try reconnecting Facebook.");
        }
        targets.push({
          platform: "facebook",
          accountName: conn.accountName,
          ingestUrl: streamUrl,
          watchUrl: fbJson.permalink_url ? `https://www.facebook.com${fbJson.permalink_url}` : "https://www.facebook.com/live/producer",
          broadcastId: fbJson.id
        });
        continue;
      }

      // Twitch OAuth automatic stream key + title update
      if (platform === "twitch" && conn.secrets.access_token && process.env.TWITCH_CLIENT_ID) {
        const broadcasterId = conn.secrets.broadcaster_id || conn.accountId;
        const headers = {
          Authorization: `Bearer ${conn.secrets.access_token}`,
          "Client-Id": process.env.TWITCH_CLIENT_ID,
          "Content-Type": "application/json"
        };
        // Update channel title best-effort
        await fetch(
          `https://api.twitch.tv/helix/channels?broadcaster_id=${encodeURIComponent(broadcasterId)}`,
          { method: "PATCH", headers, body: JSON.stringify({ title }), cache: "no-store" }
        ).catch(() => undefined);

        const keyRes = await fetch(
          `https://api.twitch.tv/helix/streams/key?broadcaster_id=${encodeURIComponent(broadcasterId)}`,
          { headers, cache: "no-store" }
        );
        const keyJson = (await keyRes.json().catch(() => ({}))) as {
          data?: Array<{ stream_key?: string }>;
        };
        const key = keyJson.data?.[0]?.stream_key;
        if (!keyRes.ok || !key) {
          throw new Error("Could not read your Twitch stream key. Click Reconnect Twitch.");
        }
        targets.push({
          platform: "twitch",
          accountName: conn.accountName,
          ingestUrl: buildPlatformIngestUrl("twitch", key),
          watchUrl: conn.channelUrl || "https://dashboard.twitch.tv/"
        });
        continue;
      }

      warnings.push({
        platform,
        message: `Reconnect ${SOCIAL_PLATFORMS[platform].name} to go live.`
      });
    } catch (err) {
      warnings.push({
        platform,
        message: err instanceof Error ? err.message : `Could not prepare ${SOCIAL_PLATFORMS[platform].name} live stream.`
      });
    }
  }

  if (targets.length === 0) {
    return NextResponse.json(
      { error: warnings[0]?.message || "Could not prepare any connected live channel.", warnings },
      { status: 400 }
    );
  }

  return NextResponse.json({ targets, warnings });
}
