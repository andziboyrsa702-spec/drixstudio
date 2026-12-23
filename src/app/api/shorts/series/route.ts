import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ASPECTS = ["9:16", "4:5", "1:1", "16:9"] as const;

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("shorts_series_presets"));
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  let query = supabase
    .from("shorts_series_presets")
    .select("id, project_id, owner_id, name, description, aspect_ratio, config, is_shared, created_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);

  if (UUID.test(projectId)) {
    query = query.or(`owner_id.eq.${user.id},and(project_id.eq.${projectId},is_shared.eq.true)`);
  }

  const { data, error } = await query;
  if (error) {
    if (isMissingTable(error)) {
      return NextResponse.json({ presets: [], migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ error: "Could not load series presets." }, { status: 500 });
  }
  return NextResponse.json({ presets: data ?? [], migrationPending: false }, { headers: { "Cache-Control": "no-store" } });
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

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 300) : "";
  const projectId = typeof body.projectId === "string" && UUID.test(body.projectId) ? body.projectId : null;
  const aspectRatio = ASPECTS.includes(body.aspectRatio as (typeof ASPECTS)[number]) ? String(body.aspectRatio) : "9:16";
  const config = body.config && typeof body.config === "object" ? body.config : {};
  const isShared = body.isShared === true && Boolean(projectId);

  if (!name) return NextResponse.json({ error: "Series preset name is required." }, { status: 400 });
  if (projectId && !(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Editor access required to share a series preset in this project." }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("shorts_series_presets")
    .insert({
      owner_id: user.id,
      project_id: projectId,
      name,
      description,
      aspect_ratio: aspectRatio,
      config,
      is_shared: isShared,
    })
    .select("id, project_id, owner_id, name, description, aspect_ratio, config, is_shared, created_at, updated_at")
    .single();

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not save series preset." }, { status: 500 });
  }
  return NextResponse.json({ preset: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid preset ID required." }, { status: 400 });

  const { error } = await supabase.from("shorts_series_presets").delete().eq("id", id).eq("owner_id", user.id);
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not delete series preset." }, { status: 403 });
  }
  return NextResponse.json({ deleted: true });
}
