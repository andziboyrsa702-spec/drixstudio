import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateLiveBroadcastEvent } from "@/lib/live-broadcast-events";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view scheduled broadcasts." }, { status: 401 });

  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  let query = supabase.from("live_broadcast_events").select("*").order("starts_at", { ascending: true }).limit(100);
  if (from && Number.isFinite(Date.parse(from))) query = query.gte("starts_at", new Date(from).toISOString());
  if (to && Number.isFinite(Date.parse(to))) query = query.lte("starts_at", new Date(to).toISOString());
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Could not load scheduled broadcasts." }, { status: 500 });
  return NextResponse.json({ events: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to schedule a broadcast." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 }); }

  const validated = validateLiveBroadcastEvent(body);
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });

  const { data, error } = await supabase.from("live_broadcast_events")
    .insert({ ...validated.value, user_id: user.id, status: "scheduled" })
    .select("*").single();
  if (error) return NextResponse.json({ error: "Could not save this broadcast event. Confirm the live event migration has been applied." }, { status: 500 });
  return NextResponse.json({ event: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
