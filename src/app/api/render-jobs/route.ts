import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleClassifiedError } from "@/lib/server/api-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { canUseResolution } from "@/lib/entitlement-access";
import { estimateTimelineRenderSeconds, resolveTimelineResolution } from "@/lib/render-usage";
import { canUserEditProject } from "@/lib/server-project-access";
import { timelineItemsToComposition, validateWorkerTimelineCompatibility } from "@/lib/engine/video-composition-engine";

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
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Project owner or editor access is required to queue exports." }, { status: 403 });
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, owner_id")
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

  const timelineCheck = validateWorkerTimelineCompatibility(session.timeline);
  if (!timelineCheck.valid) {
    return NextResponse.json({ error: timelineCheck.errors[0] || "The saved timeline cannot be rendered." }, { status: 400 });
  }
  const composition = timelineItemsToComposition(session.timeline, { id: projectId });

  const { entitlements, error: subscriptionError } = await getEffectiveEntitlementsForUser(supabase, project.owner_id);
  if (subscriptionError) return NextResponse.json({ error: "Could not verify the project owner render entitlement." }, { status: 500 });
  const resolution = resolveTimelineResolution(session.timeline);
  if (!canUseResolution(entitlements, resolution)) {
    return NextResponse.json({ error: `Your current plan does not include ${resolution.toUpperCase()} exports.` }, { status: 403 });
  }
  const estimatedSeconds = estimateTimelineRenderSeconds(session.timeline);
  if (!estimatedSeconds) return NextResponse.json({ error: "The saved timeline has no measurable render duration." }, { status: 400 });

  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); }
  catch { return NextResponse.json({ error: "Usage metering is not configured on the server." }, { status: 503 }); }
  const reservation = await admin.rpc("reserve_user_usage", {
    p_user_id: project.owner_id,
    p_project_id: projectId,
    p_metric: "render_seconds",
    p_quantity: estimatedSeconds,
    p_monthly_limit: entitlements.limits.renderMinutesPerMonth * 60
  });
  if (reservation.error) return NextResponse.json({ error: "Could not reserve monthly render usage." }, { status: 503 });
  if (!reservation.data) {
    return NextResponse.json({ error: "This export would exceed your plan's monthly render allowance." }, { status: 429 });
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
    await admin.from("usage_records").delete().eq("id", reservation.data).eq("user_id", project.owner_id);
    return handleClassifiedError(insertError ?? new Error("Could not queue export."));
  }

  return NextResponse.json({
    job,
    composition: {
      width: composition.width,
      height: composition.height,
      fps: composition.fps,
      videoTracks: composition.videoTracks.filter(t => t.clips.length > 0).length,
      audioTracks: composition.audioTracks.filter(t => t.clips.length > 0).length,
      durationSec: Math.round(timelineCheck.durationSec * 100) / 100
    },
    message: "Export queued. A separately deployed render worker is required to process this job."
  }, { status: 202 });
}


export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to view export status." }, { status: 401 });
  }

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    return NextResponse.json({ error: "A valid project ID is required." }, { status: 400 });
  }

  const { data: job, error } = await supabase
    .from("render_jobs")
    .select("id, status, progress, output_bucket, output_path, error_message, created_at, finished_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Could not load export status." }, { status: 500 });
  }
  if (!job) return NextResponse.json({ job: null });

  let downloadUrl: string | null = null;
  if (job.status === "succeeded" && job.output_path) {
    const { data: signed, error: signedError } = await supabase.storage
      .from(job.output_bucket)
      .createSignedUrl(job.output_path, 3600);
    if (!signedError) downloadUrl = signed?.signedUrl ?? null;
  }

  return NextResponse.json({
    job: {
      id: job.id,
      status: job.status,
      progress: job.progress,
      errorMessage: job.error_message,
      downloadUrl,
      createdAt: job.created_at,
      finishedAt: job.finished_at
    }
  }, { headers: { "Cache-Control": "no-store" } });
}
