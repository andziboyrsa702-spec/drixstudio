import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateLiveBroadcastEvent } from "@/lib/live-broadcast-events";

export const runtime = "nodejs";

type Context = { params: Promise<{ eventId: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ownedEvent(request: Request, eventId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: "Sign in to manage broadcasts." }, { status: 401 }) };
  if (!UUID.test(eventId)) return { response: NextResponse.json({ error: "Invalid event identifier." }, { status: 400 }) };
  return { supabase, user };
}

export async function PATCH(request: Request, context: Context) {
  const { eventId } = await context.params;
  const auth = await ownedEvent(request, eventId);
  if ("response" in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "A valid event object is required." }, { status: 400 });

  const input = body as Record<string, unknown>;
  if (input.status === "cancelled") {
    const { data, error } = await auth.supabase.from("live_broadcast_events").update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", eventId).eq("user_id", auth.user.id).select("*").maybeSingle();
    if (error) return NextResponse.json({ error: "Could not cancel this event." }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    return NextResponse.json({ event: data });
  }

  const validated = validateLiveBroadcastEvent(input);
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });
  const { data, error } = await auth.supabase.from("live_broadcast_events").update({ ...validated.value, updated_at: new Date().toISOString() })
    .eq("id", eventId).eq("user_id", auth.user.id).eq("status", "scheduled").select("*").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update this event." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Scheduled event not found or can no longer be edited." }, { status: 404 });
  return NextResponse.json({ event: data });
}

export async function DELETE(request: Request, context: Context) {
  const { eventId } = await context.params;
  const auth = await ownedEvent(request, eventId);
  if ("response" in auth) return auth.response;
  const { data, error } = await auth.supabase.from("live_broadcast_events").delete()
    .eq("id", eventId).eq("user_id", auth.user.id).eq("status", "scheduled").select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not delete this scheduled event." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Scheduled event not found or cannot be deleted." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
