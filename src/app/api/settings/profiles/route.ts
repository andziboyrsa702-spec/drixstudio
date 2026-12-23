import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  normalizePlatformPreferences,
  parseImportedSettingsProfile,
  SETTINGS_SCHEMA_VERSION,
} from "@/lib/platform-settings-engine";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("user_settings_profiles"));
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data, error } = await supabase
    .from("user_settings_profiles")
    .select("id, name, version, preferences, is_default, created_at, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    if (isMissingTable(error)) {
      return NextResponse.json(
        { profiles: [], migrationPending: true },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json({ error: "Could not load settings profiles." }, { status: 500 });
  }

  return NextResponse.json(
    {
      profiles: (data ?? []).map(row => ({
        ...row,
        preferences: normalizePlatformPreferences(row.preferences),
      })),
      migrationPending: false,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  let name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  let preferences = normalizePlatformPreferences(body.preferences);
  let version = SETTINGS_SCHEMA_VERSION;

  if (body.imported) {
    const parsed = parseImportedSettingsProfile(body.imported);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    name = parsed.profile.name;
    preferences = parsed.profile.preferences;
    version = parsed.profile.version;
  }

  if (!name) return NextResponse.json({ error: "Profile name is required." }, { status: 400 });

  const { data, error } = await supabase
    .from("user_settings_profiles")
    .insert({
      user_id: user.id,
      name,
      version,
      preferences,
      is_default: body.is_default === true,
    })
    .select("id, name, version, preferences, is_default, created_at, updated_at")
    .single();

  if (error) {
    if (isMissingTable(error)) {
      return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    }
    if (error.code === "23505") {
      return NextResponse.json({ error: "A profile with that name already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not save settings profile." }, { status: 500 });
  }

  return NextResponse.json({ profile: data }, { status: 201 });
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
  const id = typeof body.id === "string" ? body.id : "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid profile ID required." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 80);
  if (body.preferences && typeof body.preferences === "object") {
    patch.preferences = normalizePlatformPreferences(body.preferences);
  }
  if (typeof body.is_default === "boolean") patch.is_default = body.is_default;
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("user_settings_profiles")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, name, version, preferences, is_default, created_at, updated_at")
    .maybeSingle();

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not update profile." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  return NextResponse.json({ profile: data });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid profile ID required." }, { status: 400 });

  const { error } = await supabase
    .from("user_settings_profiles")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not delete profile." }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
