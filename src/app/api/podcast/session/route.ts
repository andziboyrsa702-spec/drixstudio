import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isTableMissing(message: string): boolean {
  return /podcast_sessions|does not exist|schema cache|42P01/i.test(message);
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID_RE.test(projectId)) {
    return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("podcast_sessions")
    .select("state, updated_at")
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) {
    if (isTableMissing(error.message)) {
      return NextResponse.json({ available: false, state: null }, { status: 200 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      available: true,
      state: data?.state ?? null,
      updatedAt: data?.updated_at ?? null
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!UUID_RE.test(projectId)) {
    return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const state = body.state && typeof body.state === "object" ? body.state : null;
  if (!state) {
    return NextResponse.json({ error: "state object required." }, { status: 400 });
  }
  if (JSON.stringify(state).length > 1_500_000) {
    return NextResponse.json({ error: "Podcast session payload too large." }, { status: 413 });
  }

  const { error } = await supabase.from("podcast_sessions").upsert(
    {
      project_id: projectId,
      owner_id: user.id,
      state,
      updated_at: new Date().toISOString()
    },
    { onConflict: "project_id" }
  );

  if (error) {
    if (isTableMissing(error.message)) {
      return NextResponse.json({ available: false, saved: false }, { status: 200 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ available: true, saved: true, updatedAt: new Date().toISOString() });
}
