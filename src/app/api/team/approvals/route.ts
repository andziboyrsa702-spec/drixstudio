import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STAGES = ["production", "creative", "publishing"] as const;
const DECISIONS = ["pending", "approved", "changes_requested"] as const;

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("project_approvals"));
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid project ID required." }, { status: 400 });

  const { data, error } = await supabase
    .from("project_approvals")
    .select("id, project_id, stage, title, status, requested_by, approver_id, decision_note, decided_at, created_at, updated_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ approvals: [], migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ error: "Could not load approvals." }, { status: 500 });
  }
  return NextResponse.json({ approvals: data ?? [], migrationPending: false }, { headers: { "Cache-Control": "no-store" } });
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
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
  const stage = STAGES.includes(body.stage as (typeof STAGES)[number]) ? String(body.stage) : "creative";
  const approverId = typeof body.approverId === "string" && UUID.test(body.approverId) ? body.approverId : null;

  if (!UUID.test(projectId) || !title) {
    return NextResponse.json({ error: "Valid project and approval title are required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("project_approvals")
    .insert({
      project_id: projectId,
      stage,
      title,
      status: "pending",
      requested_by: user.id,
      approver_id: approverId,
    })
    .select("id, project_id, stage, title, status, requested_by, approver_id, decision_note, decided_at, created_at, updated_at")
    .single();

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not request approval." }, { status: 403 });
  }
  return NextResponse.json({ approval: data }, { status: 201 });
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
  const status = body.status;
  const note = typeof body.decisionNote === "string" ? body.decisionNote.trim().slice(0, 1000) : "";

  if (!UUID.test(id) || !DECISIONS.includes(status as (typeof DECISIONS)[number])) {
    return NextResponse.json({ error: "Valid approval decision required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("project_approvals")
    .update({
      status,
      decision_note: note,
      decided_at: status === "pending" ? null : new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, status, decision_note, decided_at, updated_at")
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "You do not have permission to decide this approval." }, { status: 403 });
  return NextResponse.json({ approval: data });
}
