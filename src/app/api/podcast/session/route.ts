import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isTableMissing(message: string): boolean {
  return /podcast_sessions|does not exist|schema cache|42P01/i.test(message);
}

function isMissingVersionColumn(message: string): boolean {
  return /version|updated_by/i.test(message) && /column/i.test(message);
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID_RE.test(projectId)) {
    return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });
  }

  // Allow project members (including viewers/reviewers) to read session state via RLS
  const { data, error } = await supabase
    .from("podcast_sessions")
    .select("state, updated_at, version")
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) {
    if (isTableMissing(error.message)) {
      return NextResponse.json({ available: false, state: null }, { status: 200 });
    }
    if (isMissingVersionColumn(error.message)) {
      const legacy = await supabase
        .from("podcast_sessions")
        .select("state, updated_at")
        .eq("project_id", projectId)
        .maybeSingle();
      if (legacy.error) return NextResponse.json({ error: legacy.error.message }, { status: 500 });
      return NextResponse.json(
        { available: true, state: legacy.data?.state ?? null, updatedAt: legacy.data?.updated_at ?? null, version: 1 },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      available: true,
      state: data?.state ?? null,
      updatedAt: data?.updated_at ?? null,
      version: typeof data?.version === "number" ? data.version : 1,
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
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!UUID_RE.test(projectId)) {
    return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Editor or owner access is required to modify this episode." }, { status: 403 });
  }

  const state = body.state && typeof body.state === "object" ? body.state : null;
  if (!state) return NextResponse.json({ error: "state object required." }, { status: 400 });
  if (JSON.stringify(state).length > 1_500_000) {
    return NextResponse.json({ error: "Podcast session payload too large." }, { status: 413 });
  }

  const expectedVersion = typeof body.expectedVersion === "number" && Number.isInteger(body.expectedVersion)
    ? body.expectedVersion
    : null;
  const nowIso = new Date().toISOString();

  // Check existing row so collaborator edits NEVER overwrite project owner_id
  const { data: existing, error: existingErr } = await supabase
    .from("podcast_sessions")
    .select("owner_id, updated_at, version")
    .eq("project_id", projectId)
    .maybeSingle();

  if (existingErr) {
    if (isTableMissing(existingErr.message)) {
      return NextResponse.json({ available: false, saved: false }, { status: 200 });
    }
    if (isMissingVersionColumn(existingErr.message)) {
      const { data: projectRow } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
      const { error: legacyErr } = await supabase.from("podcast_sessions").upsert(
        { project_id: projectId, owner_id: projectRow?.owner_id ?? user.id, state, updated_at: nowIso },
        { onConflict: "project_id" }
      );
      if (legacyErr) return NextResponse.json({ error: legacyErr.message }, { status: 500 });
      return NextResponse.json({ available: true, saved: true, updatedAt: nowIso, version: 1 });
    }
    return NextResponse.json({ error: existingErr.message }, { status: 500 });
  }

  if (existing) {
    const currentVersion = typeof existing.version === "number" ? existing.version : 1;
    if (expectedVersion !== null && expectedVersion !== currentVersion) {
      return NextResponse.json(
        {
          error: "This episode was updated by another collaborator. Refresh to load the latest version before saving.",
          conflict: true,
          currentVersion,
          updatedAt: existing.updated_at,
        },
        { status: 409 }
      );
    }

    const nextVersion = currentVersion + 1;
    const { data: updated, error: updateErr } = await supabase
      .from("podcast_sessions")
      .update({
        state,
        version: nextVersion,
        updated_by: user.id,
        updated_at: nowIso,
      })
      .eq("project_id", projectId)
      .eq("version", currentVersion)
      .select("version, updated_at")
      .maybeSingle();

    if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 });
    if (!updated) {
      return NextResponse.json(
        { error: "Concurrent edit detected. Refresh to merge the latest changes.", conflict: true },
        { status: 409 }
      );
    }

    return NextResponse.json({ available: true, saved: true, updatedAt: updated.updated_at, version: updated.version });
  }

  // First-time insert: tie owner_id to the project's canonical owner
  const { data: projectRow } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  const { data: inserted, error: insertErr } = await supabase
    .from("podcast_sessions")
    .insert({
      project_id: projectId,
      owner_id: projectRow?.owner_id ?? user.id,
      updated_by: user.id,
      version: 1,
      state,
      updated_at: nowIso,
    })
    .select("version, updated_at")
    .single();

  if (insertErr) return NextResponse.json({ error: insertErr.message }, { status: 500 });
  return NextResponse.json({ available: true, saved: true, updatedAt: inserted.updated_at, version: inserted.version });
}
