import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizePlatformPreferences } from "@/lib/platform-settings-engine";

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("workspace_settings")) ||
    Boolean(error.message?.includes("workspaces"))
  );
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base.length >= 2 ? base : "studio-workspace";
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data: workspace, error: wsErr } = await supabase
    .from("workspaces")
    .select("id, name, slug, owner_id, description, default_timezone, created_at, updated_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (wsErr) {
    if (isMissingTable(wsErr)) {
      return NextResponse.json(
        { workspace: null, settings: null, enforceDefaults: false, migrationPending: true },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json({ error: "Could not load workspace settings." }, { status: 500 });
  }

  if (!workspace) {
    return NextResponse.json(
      { workspace: null, settings: normalizePlatformPreferences({}), enforceDefaults: false, migrationPending: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data: settingsRow } = await supabase
    .from("workspace_settings")
    .select("settings, enforce_defaults, updated_at")
    .eq("workspace_id", workspace.id)
    .maybeSingle();

  return NextResponse.json(
    {
      workspace,
      settings: normalizePlatformPreferences(settingsRow?.settings),
      enforceDefaults: settingsRow?.enforce_defaults === true,
      updatedAt: settingsRow?.updated_at ?? null,
      migrationPending: false,
    },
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

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 500) : "";
  const defaultTimezone = typeof body.default_timezone === "string" && /^[A-Za-z0-9_+\-/]{2,64}$/.test(body.default_timezone.trim())
    ? body.default_timezone.trim()
    : "Africa/Johannesburg";
  const enforceDefaults = body.enforceDefaults === true;
  const settings = normalizePlatformPreferences(body.settings);

  const { data: existing, error: lookupErr } = await supabase
    .from("workspaces")
    .select("id")
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();

  if (lookupErr) {
    if (isMissingTable(lookupErr)) {
      return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    }
    return NextResponse.json({ error: "Could not verify workspace." }, { status: 500 });
  }

  let workspaceId = existing?.id as string | undefined;
  if (!workspaceId) {
    const safeName = name || String(user.user_metadata?.studio_name || "DRIX Workspace").slice(0, 120);
    const slug = `${slugify(safeName)}-${user.id.slice(0, 6)}`;
    const { data: created, error: createErr } = await supabase
      .from("workspaces")
      .insert({
        name: safeName,
        slug,
        owner_id: user.id,
        description,
        default_timezone: defaultTimezone,
      })
      .select("id")
      .single();
    if (createErr || !created) {
      return NextResponse.json({ error: "Could not create workspace record." }, { status: 500 });
    }
    workspaceId = created.id;
  } else if (name) {
    await supabase
      .from("workspaces")
      .update({ name, description, default_timezone: defaultTimezone })
      .eq("id", workspaceId)
      .eq("owner_id", user.id);
  }

  const { error: settingsErr } = await supabase
    .from("workspace_settings")
    .upsert(
      {
        workspace_id: workspaceId,
        settings,
        enforce_defaults: enforceDefaults,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "workspace_id" }
    );
  if (settingsErr) {
    return NextResponse.json({ error: "Could not save workspace settings." }, { status: 500 });
  }

  return NextResponse.json({ saved: true, workspaceId, settings, enforceDefaults });
}
