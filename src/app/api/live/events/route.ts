import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateLiveBroadcastEvent } from "@/lib/live-broadcast-events";
import { getUserConnectionWithSecrets } from "@/lib/social-connections-store";
import {
  createYouTubeLiveBroadcast,
  ensureFreshYouTubeToken,
  parseYouTubeThumbnailDataUrl,
  type YouTubeVisibility
} from "@/lib/server/youtube-live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to view scheduled broadcasts." },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  let query = supabase
    .from("live_broadcast_events")
    .select("*")
    .order("starts_at", { ascending: true })
    .limit(100);
  if (from && Number.isFinite(Date.parse(from))) {
    query = query.gte("starts_at", new Date(from).toISOString());
  }
  if (to && Number.isFinite(Date.parse(to))) {
    query = query.lte("starts_at", new Date(to).toISOString());
  }

  const [{ data, error }, ytConn] = await Promise.all([
    query,
    getUserConnectionWithSecrets(user.id, "youtube").catch(() => null)
  ]);

  if (error) {
    return NextResponse.json(
      { error: "Could not load scheduled broadcasts." },
      { status: 500 }
    );
  }

  const youtubeOAuthConnected = Boolean(ytConn?.secrets.access_token);
  return NextResponse.json(
    {
      events: data ?? [],
      youtube: {
        connected: youtubeOAuthConnected,
        accountName: youtubeOAuthConnected ? ytConn?.accountName ?? null : null
      }
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to schedule a broadcast." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "A valid JSON request is required." },
      { status: 400 }
    );
  }

  const validated = validateLiveBroadcastEvent(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const wantsYouTube =
    raw.scheduleOnYouTube === true ||
    (raw.scheduleOnYouTube !== false &&
      validated.value.destinations.some(d => d.platform === "youtube"));
  const visibility: YouTubeVisibility =
    raw.visibility === "unlisted" || raw.visibility === "private"
      ? raw.visibility
      : "public";
  const thumbnail = parseYouTubeThumbnailDataUrl(
    typeof raw.thumbnailDataUrl === "string" ? raw.thumbnailDataUrl : undefined
  );

  let youtubeResult: {
    synced: boolean;
    broadcastId?: string;
    watchUrl?: string;
    warning?: string;
  } = { synced: false };

  const metadata: Record<string, unknown> = {
    ...validated.value.metadata,
    visibility
  };

  if (wantsYouTube) {
    const startMs = Date.parse(validated.value.starts_at);
    const ytConn = await getUserConnectionWithSecrets(user.id, "youtube").catch(
      () => null
    );
    if (!ytConn || !ytConn.secrets.access_token) {
      if (raw.scheduleOnYouTube === true) {
        return NextResponse.json(
          {
            error:
              "Connect your YouTube channel with Google Sign-In in Live Studio first so DRIX STUDIO can publish scheduled streams to YouTube."
          },
          { status: 400 }
        );
      }
      youtubeResult = {
        synced: false,
        warning:
          "Saved in DRIX Broadcast Calendar only. Connect YouTube with Google Sign-In to automatically create it on your YouTube channel."
      };
    } else if (startMs < Date.now() - 60_000) {
      return NextResponse.json(
        {
          error:
            "Choose a future start date and time to schedule this broadcast on YouTube."
        },
        { status: 400 }
      );
    } else {
      try {
        const freshToken = await ensureFreshYouTubeToken(user.id, ytConn);
        const created = await createYouTubeLiveBroadcast(freshToken, {
          title: validated.value.title,
          description: validated.value.description,
          visibility,
          scheduledStartTime: validated.value.starts_at,
          scheduledEndTime: validated.value.ends_at,
          thumbnail,
          enableAutoStart: true,
          enableAutoStop: true
        });
        metadata.youtubeBroadcastId = created.broadcastId;
        metadata.youtubeWatchUrl = created.watchUrl;
        metadata.youtubeStreamId = created.streamId;
        metadata.youtubeVisibility = visibility;
        metadata.youtubeSyncedAt = new Date().toISOString();
        metadata.youtubeThumbnailApplied = created.thumbnailApplied;
        youtubeResult = {
          synced: true,
          broadcastId: created.broadcastId,
          watchUrl: created.watchUrl,
          warning: created.thumbnailWarning
        };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Could not schedule this broadcast on YouTube.";
        return NextResponse.json({ error: msg }, { status: 400 });
      }
    }
  }

  const { data, error } = await supabase
    .from("live_broadcast_events")
    .insert({
      ...validated.value,
      metadata,
      user_id: user.id,
      status: "scheduled"
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: youtubeResult.synced
          ? `Broadcast was scheduled on YouTube (${youtubeResult.watchUrl}), but saving it locally failed. Check YouTube Studio.`
          : "We couldn't save this broadcast event. Please try again later."
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { event: data, youtube: youtubeResult },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
