import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUserEditProject } from "@/lib/server-project-access";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { COLOR_PRESETS, DEFAULT_CLIP_AUDIO, DEFAULT_COLOR_GRADE } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("shorts_batch_jobs"));
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });

  const { data: batches, error } = await supabase
    .from("shorts_batch_jobs")
    .select("id, project_id, name, status, clip_ids, render_job_ids, shared_style, series_id, created_at, updated_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ batches: [], migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ error: "Could not load batch render jobs." }, { status: 500 });
  }

  const allJobIds = Array.from(new Set((batches ?? []).flatMap(b => Array.isArray(b.render_job_ids) ? b.render_job_ids.map(String) : []).filter(id => UUID.test(id))));
  const jobMap = new Map<string, { id: string; status: string; progress: number; error_message: string | null; output_bucket: string; output_path: string | null }>();
  if (allJobIds.length > 0) {
    const { data: jobs } = await supabase
      .from("render_jobs")
      .select("id, status, progress, error_message, output_bucket, output_path")
      .in("id", allJobIds);
    for (const j of jobs ?? []) jobMap.set(j.id, j);
  }

  const hydrated = (batches ?? []).map(batch => {
    const ids = Array.isArray(batch.render_job_ids) ? batch.render_job_ids.map(String) : [];
    const jobs = ids.map(id => jobMap.get(id)).filter((j): j is NonNullable<typeof j> => Boolean(j));
    const succeeded = jobs.filter(j => j.status === "succeeded").length;
    const failed = jobs.filter(j => j.status === "failed").length;
    const running = jobs.filter(j => j.status === "running").length;
    const derivedStatus =
      jobs.length === 0 ? batch.status
        : succeeded === jobs.length ? "succeeded"
        : failed === jobs.length ? "failed"
        : failed > 0 && succeeded > 0 ? "partial"
        : running > 0 ? "running"
        : "queued";
    return {
      ...batch,
      status: derivedStatus,
      jobs: jobs.map(j => ({
        id: j.id,
        status: j.status,
        progress: j.progress,
        errorMessage: j.error_message,
        ready: j.status === "succeeded" && Boolean(j.output_path),
      })),
    };
  });

  return NextResponse.json({ batches: hydrated, migrationPending: false }, { headers: { "Cache-Control": "no-store" } });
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
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : `Batch ${new Date().toISOString().slice(0, 10)}`;
  const clipIds = Array.isArray(body.clipIds) ? Array.from(new Set(body.clipIds.map(String).filter(id => UUID.test(id)))).slice(0, 20) : [];
  const sharedStyle = body.sharedStyle && typeof body.sharedStyle === "object" ? body.sharedStyle as Record<string, unknown> : {};

  if (!UUID.test(projectId) || clipIds.length === 0) {
    return NextResponse.json({ error: "Select at least one approved clip to queue a batch." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Editor or owner access is required to queue batch renders." }, { status: 403 });
  }

  const { data: project } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const { data: clips } = await supabase
    .from("short_clips")
    .select("id, source_asset_id, title, hook_text, aspect_ratio, start_seconds, end_seconds, reframe_config, approval_status, caption_segments")
    .eq("project_id", projectId)
    .in("id", clipIds);

  const approved = (clips ?? []).filter(c => c.approval_status === "approved");
  if (approved.length === 0) {
    return NextResponse.json({ error: "Approve at least one selected clip before queuing batch production." }, { status: 409 });
  }

  const { entitlements, error: subscriptionError } = await getEffectiveEntitlementsForUser(supabase, project.owner_id);
  if (subscriptionError) return NextResponse.json({ error: "Could not verify the project owner render allowance." }, { status: 500 });
  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); }
  catch { return NextResponse.json({ error: "Usage metering is not configured on the server." }, { status: 503 }); }

  const renderJobIds: string[] = [];
  for (const clip of approved) {
    const duration = Math.max(1, Math.ceil(clip.end_seconds - clip.start_seconds));
    const reservation = await admin.rpc("reserve_user_usage", {
      p_user_id: project.owner_id,
      p_project_id: projectId,
      p_metric: "render_seconds",
      p_quantity: duration,
      p_monthly_limit: entitlements.limits.renderMinutesPerMonth * 60,
    });
    if (reservation.error || !reservation.data) break;

    const settings = clip.reframe_config && typeof clip.reframe_config === "object" ? clip.reframe_config as Record<string, unknown> : {};
    const presetName = typeof sharedStyle.colorPreset === "string"
      ? sharedStyle.colorPreset
      : typeof settings.colorPreset === "string" ? settings.colorPreset : "Rec.709 Neutral";
    const grade = COLOR_PRESETS[presetName] ?? DEFAULT_COLOR_GRADE;
    const timeline = [{
      assetId: clip.source_asset_id,
      trackId: "V1",
      startTime: 0,
      trimStart: clip.start_seconds,
      trimEnd: clip.end_seconds,
      speed: typeof settings.speed === "number" ? Math.max(0.5, Math.min(2, settings.speed)) : 1,
      transitionIn: "none",
      transform: { scale: typeof settings.zoom === "number" ? settings.zoom : 120, x: typeof settings.panX === "number" ? settings.panX : 0, y: 0, rotation: 0, opacity: 100, flipH: false },
      chromaKey: { enabled: false },
      color: { ...DEFAULT_COLOR_GRADE, ...grade },
      audio: { ...DEFAULT_CLIP_AUDIO },
      sequenceMeta: {
        aspectRatio: typeof sharedStyle.aspectRatio === "string" ? sharedStyle.aspectRatio : clip.aspect_ratio,
        fps: 30,
        resolution: "1080p",
        captions: Array.isArray(clip.caption_segments) ? clip.caption_segments : [],
        captionStyle: { fontSize: 22, position: "bottom", background: true, uppercase: false },
        overlays: [],
        musicTracks: [],
        trackStates: { v1Visible: true, v2Visible: true, a1Muted: false, a2Muted: false, a3Muted: false },
      },
    }];

    const { data: job, error: jobErr } = await supabase
      .from("render_jobs")
      .insert({
        project_id: projectId,
        created_by: user.id,
        input_timeline: timeline,
        usage_reservation_id: reservation.data,
      })
      .select("id")
      .single();

    if (jobErr || !job) {
      await admin.from("usage_records").delete().eq("id", reservation.data).eq("user_id", project.owner_id);
      continue;
    }
    renderJobIds.push(job.id);
    await supabase.from("short_clips").update({ render_job_id: job.id, updated_at: new Date().toISOString() }).eq("id", clip.id).eq("project_id", projectId);
  }

  if (renderJobIds.length === 0) {
    return NextResponse.json({ error: "Could not queue any render jobs (check monthly render allowance)." }, { status: 429 });
  }

  const { data: batch, error: batchErr } = await supabase
    .from("shorts_batch_jobs")
    .insert({
      project_id: projectId,
      created_by: user.id,
      name,
      status: "queued",
      clip_ids: approved.map(c => c.id),
      render_job_ids: renderJobIds,
      shared_style: sharedStyle,
    })
    .select("id, project_id, name, status, clip_ids, render_job_ids, created_at")
    .single();

  if (batchErr) {
    if (isMissingTable(batchErr)) {
      return NextResponse.json({ queuedJobs: renderJobIds.length, renderJobIds, migrationPending: true }, { status: 202 });
    }
    return NextResponse.json({ error: "Jobs queued, but batch record could not be saved." }, { status: 202 });
  }

  return NextResponse.json({ batch, queuedJobs: renderJobIds.length }, { status: 202 });
}
