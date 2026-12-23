import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = ["todo", "in_progress", "in_review", "approved", "blocked"] as const;
const PRIORITIES = ["low", "medium", "high", "urgent"] as const;

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("project_assignments"));
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid project ID required." }, { status: 400 });

  const { data, error } = await supabase
    .from("project_assignments")
    .select("id, project_id, assignee_id, responsibility, status, priority, due_at, review_required, notes, created_by, created_at, updated_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ assignments: [], migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ error: "Could not load assignments." }, { status: 500 });
  }
  return NextResponse.json({ assignments: data ?? [], migrationPending: false }, { headers: { "Cache-Control": "no-store" } });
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

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const assigneeId = typeof body.assigneeId === "string" ? body.assigneeId : "";
  const responsibility = typeof body.responsibility === "string" ? body.responsibility.trim().slice(0, 120) : "";
  const priority = PRIORITIES.includes(body.priority as (typeof PRIORITIES)[number]) ? String(body.priority) : "medium";
  const dueAt = typeof body.dueAt === "string" && body.dueAt.trim() ? new Date(body.dueAt).toISOString() : null;
  const reviewRequired = body.reviewRequired !== false;
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 1000) : "";

  if (!UUID.test(projectId) || !UUID.test(assigneeId) || !responsibility) {
    return NextResponse.json({ error: "Provide a valid project, assignee and responsibility." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("project_assignments")
    .insert({
      project_id: projectId,
      assignee_id: assigneeId,
      responsibility,
      priority,
      due_at: dueAt,
      review_required: reviewRequired,
      notes,
      created_by: user.id,
    })
    .select("id, project_id, assignee_id, responsibility, status, priority, due_at, review_required, notes, created_by, created_at, updated_at")
    .single();

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not create assignment. Check project permissions." }, { status: 403 });
  }
  return NextResponse.json({ assignment: data }, { status: 201 });
}

export async function PATCH(request: Request) {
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
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid assignment ID required." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (STATUSES.includes(body.status as (typeof STATUSES)[number])) patch.status = body.status;
  if (PRIORITIES.includes(body.priority as (typeof PRIORITIES)[number])) patch.priority = body.priority;
  if (typeof body.notes === "string") patch.notes = body.notes.trim().slice(0, 1000);
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const { data, error } = await supabase
    .from("project_assignments")
    .update(patch)
    .eq("id", id)
    .select("id, status, priority, notes, updated_at")
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "Could not update assignment." }, { status: 403 });
  return NextResponse.json({ assignment: data });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid assignment ID required." }, { status: 400 });

  const { error } = await supabase.from("project_assignments").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Could not delete assignment." }, { status: 403 });
  return NextResponse.json({ deleted: true });
}
