import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateLiveBroadcastEvent } from "@/lib/live-broadcast-events";
import { getUserConnectionWithSecrets } from "@/lib/social-connections-store";
import {
  deleteYouTubeLiveBroadcast,
  ensureFreshYouTubeToken
} from "@/lib/server/youtube-live";

export const runtime = "nodejs";

type Context = { params: Promise<{ eventId: string }> };
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ownedEvent(eventId: string) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      response: NextResponse.json(
        { error: "Sign in to manage broadcasts." },
        { status: 401 }
      )
    };
  }
  if (!UUID.test(eventId)) {
    return {
      response: NextResponse.json(
        { error: "Invalid event identifier." },
        { status: 400 }
      )
    };
  }
  return { supabase, user };
}

async function tryRemoveYouTubeBroadcast(
  userId: string,
  metadata: unknown
): Promise<string | undefined> {
  if (!metadata || typeof metadata !== "object") return undefined;
  const broadcastId = (metadata as Record<string, unknown>).youtubeBroadcastId;
  if (typeof broadcastId !== "string" || !broadcastId.trim()) return undefined;
  const ytConn = await getUserConnectionWithSecrets(userId, "youtube").catch(
    () => null
  );
  if (!ytConn?.secrets.access_token) {
    return "Event updated locally. Connect YouTube to remove the upcoming broadcast from your channel.";
  }
  const freshToken = await ensureFreshYouTubeToken(userId, ytConn);
  const res = await deleteYouTubeLiveBroadcast(freshToken, broadcastId);
  return res.ok ? undefined : res.error;
}

export async function PATCH(request: Request, context: Context) {
  const { eventId } = await context.params;
  const auth = await ownedEvent(eventId);
  if ("response" in auth) return auth.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "A valid JSON request is required." },
      { status: 400 }
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "A valid event object is required." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;
  if (input.status === "cancelled") {
    const { data, error } = await auth.supabase
      .from("live_broadcast_events")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", eventId)
      .eq("user_id", auth.user.id)
      .select("*")
      .maybeSingle();
    if (error) {
      return NextResponse.json(
        { error: "Could not cancel this event." },
        { status: 500 }
      );
    }
    if (!data) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    const warning = await tryRemoveYouTubeBroadcast(auth.user.id, data.metadata);
    return NextResponse.json({ event: data, ...(warning ? { warning } : {}) });
  }

  const validated = validateLiveBroadcastEvent(input);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }
  const { data, error } = await auth.supabase
    .from("live_broadcast_events")
    .update({ ...validated.value, updated_at: new Date().toISOString() })
    .eq("id", eventId)
    .eq("user_id", auth.user.id)
    .eq("status", "scheduled")
    .select("*")
    .maybeSingle();
  if (error) {
    return NextResponse.json(
      { error: "Could not update this event." },
      { status: 500 }
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Scheduled event not found or can no longer be edited." },
      { status: 404 }
    );
  }
  return NextResponse.json({ event: data });
}

export async function DELETE(_request: Request, context: Context) {
  const { eventId } = await context.params;
  const auth = await ownedEvent(eventId);
  if ("response" in auth) return auth.response;

  const { data, error } = await auth.supabase
    .from("live_broadcast_events")
    .delete()
    .eq("id", eventId)
    .eq("user_id", auth.user.id)
    .eq("status", "scheduled")
    .select("id, metadata")
    .maybeSingle();
  if (error) {
    return NextResponse.json(
      { error: "Could not delete this scheduled event." },
      { status: 500 }
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Scheduled event not found or cannot be deleted." },
      { status: 404 }
    );
  }
  const warning = await tryRemoveYouTubeBroadcast(auth.user.id, data.metadata);
  return NextResponse.json({ ok: true, ...(warning ? { warning } : {}) });
}
