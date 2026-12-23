import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizePlatformPreferences } from "@/lib/platform-settings-engine";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const [{ data: profile }, { data: prefRow }, { data: projects }, { data: usage }, { data: profilesRes }] =
    await Promise.all([
      supabase.from("profiles").select("display_name, updated_at").eq("id", user.id).maybeSingle(),
      supabase.from("user_preferences").select("preferences, updated_at").eq("user_id", user.id).maybeSingle(),
      supabase.from("projects").select("id, name, status, created_at, updated_at").eq("owner_id", user.id).limit(200),
      supabase.from("usage_records").select("metric, quantity, created_at").eq("user_id", user.id).limit(500),
      supabase.from("user_settings_profiles").select("name, version, preferences, updated_at").eq("user_id", user.id),
    ]);

  const payload = {
    schema: "drix-account-export",
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      displayName: profile?.display_name ?? null,
      studioName: user.user_metadata?.studio_name ?? null,
      roleTitle: user.user_metadata?.role_title ?? null,
      timezone: user.user_metadata?.timezone ?? null,
      createdAt: user.created_at,
    },
    preferences: normalizePlatformPreferences(prefRow?.preferences),
    settingsProfiles: profilesRes ?? [],
    projects: projects ?? [],
    usageSummaryCount: usage?.length ?? 0,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="drix-studio-account-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
