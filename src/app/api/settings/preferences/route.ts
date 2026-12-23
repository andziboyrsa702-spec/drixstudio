import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizePlatformPreferences } from "@/lib/platform-settings-engine";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data, error } = await supabase
    .from("user_preferences")
    .select("preferences, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load preferences." }, { status: 500 });
  return NextResponse.json(
    { preferences: normalizePlatformPreferences(data?.preferences), updatedAt: data?.updated_at ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const preferences = normalizePlatformPreferences(body.preferences);
  const { error } = await supabase
    .from("user_preferences")
    .upsert({ user_id: user.id, preferences, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: "Could not save preferences." }, { status: 500 });
  return NextResponse.json({ preferences, saved: true });
}
