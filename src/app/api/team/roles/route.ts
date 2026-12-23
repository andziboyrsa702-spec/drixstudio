import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/effective-entitlements";
import {
  isWorkspaceRoleId,
  sanitizePermissions,
  WORKSPACE_ROLES,
} from "@/lib/team-rbac-engine";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("workspace_custom_roles")) ||
    Boolean(error.message?.includes("workspaces"))
  );
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data: workspace, error: wsErr } = await supabase
    .from("workspaces")
    .select("id, name, owner_id")
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();

  if (wsErr) {
    if (isMissingTable(wsErr)) {
      return NextResponse.json(
        { builtInRoles: Object.values(WORKSPACE_ROLES), customRoles: [], migrationPending: true },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json({ error: "Could not load roles." }, { status: 500 });
  }

  if (!workspace) {
    return NextResponse.json(
      { builtInRoles: Object.values(WORKSPACE_ROLES), customRoles: [], workspaceId: null, migrationPending: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data: customRoles } = await supabase
    .from("workspace_custom_roles")
    .select("id, workspace_id, name, description, permissions, created_at, updated_at")
    .eq("workspace_id", workspace.id)
    .order("name", { ascending: true });

  return NextResponse.json(
    {
      workspaceId: workspace.id,
      builtInRoles: Object.values(WORKSPACE_ROLES),
      customRoles: customRoles ?? [],
      migrationPending: false,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "customRoles", "Custom Workspace Roles");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 240) : "";
  const permissions = sanitizePermissions(body.permissions);

  if (name.length < 2) {
    return NextResponse.json({ error: "Role name must be at least 2 characters." }, { status: 400 });
  }
  if (isWorkspaceRoleId(name.toLowerCase())) {
    return NextResponse.json({ error: "Choose a name that does not conflict with a built-in role." }, { status: 400 });
  }

  const { data: workspace, error: wsErr } = await supabase
    .from("workspaces")
    .select("id")
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();

  if (wsErr) {
    if (isMissingTable(wsErr)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not load workspace." }, { status: 500 });
  }
  if (!workspace) {
    return NextResponse.json({ error: "Create your workspace under Settings → Workspace Management first." }, { status: 409 });
  }

  const { data, error } = await supabase
    .from("workspace_custom_roles")
    .insert({
      workspace_id: workspace.id,
      name,
      description,
      permissions,
      created_by: user.id,
    })
    .select("id, workspace_id, name, description, permissions, created_at, updated_at")
    .single();

  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "A custom role with that name already exists." }, { status: 409 });
    return NextResponse.json({ error: "Could not create custom role." }, { status: 500 });
  }
  return NextResponse.json({ role: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "customRoles", "Custom Workspace Roles");
  if (!gate.ok) return gate.response;

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid role ID required." }, { status: 400 });

  const { error } = await supabase.from("workspace_custom_roles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Could not delete custom role." }, { status: 403 });
  return NextResponse.json({ deleted: true });
}
