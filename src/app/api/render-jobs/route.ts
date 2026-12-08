import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to queue an export." }, { status: 401 });
  }

  let body: { projectId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    return NextResponse.json({ error: "A valid project ID is required." }, { status: 400 });
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) {
    return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });
  }

  const { data: session, error: sessionError } = await supabase
    .from("edit_sessions")
    .select("timeline")
    .eq("project_id", projectId)
    .maybeSingle();

  if (sessionError) {
    return NextResponse.json({ error: "Could not load the saved edit timeline." }, { status: 500 });
  }
  if (!session || !Array.isArray(session.timeline) || session.timeline.length === 0) {
    return NextResponse.json({ error: "Save a timeline with at least one clip before exporting." }, { status: 409 });
  }

  const { data: job, error: insertError } = await supabase
    .from("render_jobs")
    .insert({
      project_id: projectId,
      created_by: user.id,
      input_timeline: session.timeline
    })
    .select("id, status, created_at")
    .single();

  if (insertError || !job) {
    return NextResponse.json({
      error: insertError?.message ?? "Could not queue this export."
    }, { status: 400 });
  }

  return NextResponse.json({
    job,
    message: "Export queued. A separately deployed render worker is required to process this job."
  }, { status: 202 });
}
