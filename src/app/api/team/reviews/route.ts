import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid project ID required." }, { status: 400 });
  const [{ data: notes, error }, { data: audit }, { data: notifications }] = await Promise.all([
    supabase.from("project_reviews").select("id, project_id, author_id, time_seconds, body, status, resolved_by, resolved_at, created_at, updated_at").eq("project_id", projectId).order("created_at", { ascending: false }).limit(100),
    supabase.from("project_audit_events").select("id, actor_id, event_type, entity_type, entity_id, summary, metadata, created_at").eq("project_id", projectId).order("created_at", { ascending: false }).limit(30),
    supabase.from("user_notifications").select("id, event_type, title, body, href, read_at, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30)
  ]);
  if (error) return NextResponse.json({ error: "Could not load review notes." }, { status: 500 });
  return NextResponse.json({ notes: notes ?? [], activity: audit ?? [], notifications: notifications ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const timeSeconds = Number(body.timeSeconds ?? 0);
  if (!UUID.test(projectId) || !note || note.length > 2000 || !Number.isFinite(timeSeconds) || timeSeconds < 0 || timeSeconds > 86400) {
    return NextResponse.json({ error: "Provide a valid project, note (1–2,000 characters) and timestamp." }, { status: 400 });
  }
  const { data, error } = await supabase.from("project_reviews").insert({ project_id: projectId, author_id: user.id, body: note, time_seconds: timeSeconds }).select("id, project_id, author_id, time_seconds, body, status, resolved_by, resolved_at, created_at, updated_at").single();
  if (error) return NextResponse.json({ error: "Could not create review note. Check project access." }, { status: 403 });
  return NextResponse.json({ note: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const id = typeof body.id === "string" ? body.id : "";
  const status = body.status;
  if (!UUID.test(id) || !["open", "resolved"].includes(String(status))) return NextResponse.json({ error: "Invalid review update." }, { status: 400 });
  const { data, error } = await supabase.from("project_reviews").update({ status, resolved_by: status === "resolved" ? user.id : null, resolved_at: status === "resolved" ? new Date().toISOString() : null }).eq("id", id).select("id, status, resolved_by, resolved_at, updated_at").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "You do not have permission to update this note." }, { status: 403 });
  return NextResponse.json({ note: data });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid note ID required." }, { status: 400 });
  const { error } = await supabase.from("project_reviews").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Could not delete review note." }, { status: 403 });
  return NextResponse.json({ deleted: true });
}
