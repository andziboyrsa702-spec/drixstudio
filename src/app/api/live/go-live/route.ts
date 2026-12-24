import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserConnectionWithSecrets } from "@/lib/social-connections-store";
import {
  buildPlatformIngestUrl,
  isBareRtmpServerUrl,
  isSocialPlatformId,
  SOCIAL_PLATFORMS,
  type SocialPlatformId
} from "@/lib/social-platforms";
import {
  createYouTubeLiveBroadcast,
  ensureFreshYouTubeToken,
  parseYouTubeThumbnailDataUrl,
  resolveScheduledYouTubeBroadcast
} from "@/lib/server/youtube-live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ResolvedBroadcastTarget = {
  platform: SocialPlatformId;
  accountName: string;
  ingestUrl: string;
  watchUrl: string | null;
  broadcastId?: string;
};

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
    youtubeBroadcastId?: string;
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
  const thumbnail = parseYouTubeThumbnailDataUrl(body.thumbnailDataUrl);
  const scheduledYouTubeId = String(body.youtubeBroadcastId ?? "").trim();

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
      // Stream Key fallback (works for any of the 5 platforms)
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

      // YouTube OAuth: reuse scheduled broadcast if supplied, else create live broadcast now
      if (platform === "youtube" && conn.secrets.access_token) {
        const freshToken = await ensureFreshYouTubeToken(user.id, conn);
        if (scheduledYouTubeId) {
          const scheduled = await resolveScheduledYouTubeBroadcast(
            freshToken,
            scheduledYouTubeId
          );
          targets.push({
            platform: "youtube",
            accountName: conn.accountName,
            ingestUrl: scheduled.ingestUrl,
            watchUrl: scheduled.watchUrl,
            broadcastId: scheduled.broadcastId
          });
          continue;
        }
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
