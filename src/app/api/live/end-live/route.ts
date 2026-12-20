import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getUserConnectionWithSecrets,
  saveUserConnection,
  type FullSocialConnection
} from "@/lib/social-connections-store";
import { isSocialPlatformId, SOCIAL_PLATFORMS, type SocialPlatformId } from "@/lib/social-platforms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type EndBroadcastTarget = {
  platform: SocialPlatformId;
  broadcastId?: string;
};

type EndBroadcastResult = {
  platform: SocialPlatformId;
  ended: boolean;
  method: "api" | "rtmp-close";
  detail: string;
};

async function ensureFreshYouTubeToken(userId: string, conn: FullSocialConnection): Promise<string> {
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

async function endYouTubeBroadcast(accessToken: string, broadcastId?: string): Promise<string[]> {
  const idsToEnd: string[] = [];
  if (broadcastId) {
    idsToEnd.push(broadcastId);
  } else {
    // Best-effort lookup of currently active/testing broadcasts when no ID was passed
    const listRes = await fetch(
      "https://www.googleapis.com/youtube/v3/liveBroadcasts?part=id,status&broadcastStatus=active&maxResults=5",
      { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
    );
    if (listRes.ok) {
      const listJson = (await listRes.json().catch(() => ({}))) as {
        items?: Array<{ id?: string }>;
      };
      for (const item of listJson.items ?? []) {
        if (item.id && !idsToEnd.includes(item.id)) idsToEnd.push(item.id);
      }
    }
  }

  const endedIds: string[] = [];
  for (const id of idsToEnd) {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/liveBroadcasts/transition?broadcastStatus=complete&id=${encodeURIComponent(id)}&part=id,status`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store"
      }
    );
    if (res.ok) {
      endedIds.push(id);
    }
  }
  return endedIds;
}

async function endFacebookBroadcast(accessToken: string, broadcastId: string): Promise<boolean> {
  const res = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(broadcastId)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        access_token: accessToken,
        end_live_video: "true"
      }),
      cache: "no-store"
    }
  );
  return res.ok;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: {
    broadcasts?: Array<{ platform?: string; broadcastId?: string }>;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const targets: EndBroadcastTarget[] = (Array.isArray(body.broadcasts) ? body.broadcasts : [])
    .reduce<EndBroadcastTarget[]>((acc, item) => {
      const platform = String(item?.platform ?? "").toLowerCase();
      if (!isSocialPlatformId(platform)) return acc;
      acc.push({
        platform,
        broadcastId: typeof item?.broadcastId === "string" ? item.broadcastId.trim() : undefined
      });
      return acc;
    }, []);

  const results: EndBroadcastResult[] = [];

  await Promise.all(
    targets.slice(0, 5).map(async target => {
      const name = SOCIAL_PLATFORMS[target.platform].name;
      try {
        const conn = await getUserConnectionWithSecrets(user.id, target.platform);

        if (target.platform === "youtube" && conn?.secrets.access_token) {
          const freshToken = await ensureFreshYouTubeToken(user.id, conn);
          const endedIds = await endYouTubeBroadcast(freshToken, target.broadcastId);
          results.push({
            platform: "youtube",
            ended: true,
            method: endedIds.length > 0 ? "api" : "rtmp-close",
            detail:
              endedIds.length > 0
                ? `${name} live broadcast ended immediately.`
                : `${name} stream closed (auto-stop triggered on ingest disconnect).`
          });
          return;
        }

        if (
          target.platform === "facebook" &&
          target.broadcastId &&
          (conn?.secrets.page_access_token || conn?.secrets.access_token)
        ) {
          const fbToken = conn.secrets.page_access_token || conn.secrets.access_token || "";
          const ok = await endFacebookBroadcast(fbToken, target.broadcastId);
          results.push({
            platform: "facebook",
            ended: ok,
            method: ok ? "api" : "rtmp-close",
            detail: ok
              ? `${name} live video ended immediately.`
              : `${name} stream closed; verify in Live Producer if still live.`
          });
          return;
        }

        results.push({
          platform: target.platform,
          ended: true,
          method: "rtmp-close",
          detail: `${name} ingest closed cleanly (ends live stream automatically).`
        });
      } catch (err) {
        results.push({
          platform: target.platform,
          ended: false,
          method: "rtmp-close",
          detail: err instanceof Error ? err.message : `Could not confirm ${name} ended.`
        });
      }
    })
  );

  return NextResponse.json({
    ok: true,
    results
  });
}
