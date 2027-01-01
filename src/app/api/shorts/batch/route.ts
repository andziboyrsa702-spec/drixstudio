import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUserEditProject } from "@/lib/server-project-access";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { shortsTimeline } from "@/lib/shorts-render-plan";
import { normalizeProduction } from "@/lib/shorts-production";
import { canUseResolution } from "@/lib/entitlement-access";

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
    const failed = jobs.filter(j => j.status === "failed" || j.status==="cancelled").length;
    const running = jobs.filter(j => j.status === "running").length;
    const derivedStatus =
      jobs.length === 0 ? batch.status
        : succeeded === ids.length ? "succeeded"
        : failed === ids.length ? "failed"
        : running > 0 ? "running"
        : failed > 0 && succeeded+failed===ids.length ? "partial"
        : "queued";
    return {
      ...batch,
      status: derivedStatus,
      jobs: jobs.map(j => ({
        id: j.id,
        clipId:Array.isArray(batch.clip_ids)?batch.clip_ids[ids.indexOf(j.id)]:null,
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
  if(!canUseResolution(entitlements,"1080p"))return NextResponse.json({error:"Current plan does not include 1080p Shorts."},{status:403});
  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); }
  catch { return NextResponse.json({ error: "Usage metering is not configured on the server." }, { status: 503 }); }

  const renderJobIds: string[] = [];
  const queuedClipIds:string[]=[];
  const failures:{clipId:string;error:string}[]=[];
  for (const clip of approved) {
    const settings=clip.reframe_config&&typeof clip.reframe_config==="object"?clip.reframe_config as Record<string,unknown>:{};
    const production=normalizeProduction(settings.production,clip.end_seconds-clip.start_seconds);
    const ids=[...new Set([clip.source_asset_id,settings.logoAssetId,settings.musicAssetId,settings.dubAssetId,...production.broll.map(b=>b.assetId)].filter((x):x is string=>typeof x==="string"&&UUID.test(x)))];
    const {data:assets,error:assetErr}=await supabase.from("media_assets").select("id,media_type,duration_ms").eq("project_id",projectId).in("id",ids);
    let plan:ReturnType<typeof shortsTimeline>;
    try{if(assetErr)throw Error("Could not read media.");plan=shortsTimeline(clip,assets??[],sharedStyle);}catch(e){failures.push({clipId:clip.id,error:String(e)});continue;}
    const duration=Math.max(1,Math.ceil(plan.editedDuration));
    const reservation = await admin.rpc("reserve_user_usage", {
      p_user_id: project.owner_id,
      p_project_id: projectId,
      p_metric: "render_seconds",
      p_quantity: duration,
      p_monthly_limit: entitlements.limits.renderMinutesPerMonth * 60,
    });
    if (reservation.error || !reservation.data){failures.push({clipId:clip.id,error:"Render allowance unavailable"});continue;}

    const timeline=plan.timeline;

    const { data: job, error: jobErr } = await admin
      .from("render_jobs")
      .insert({
        project_id: projectId,
        created_by: user.id,
        input_timeline: timeline,
      job_type: "short_batch",
        usage_reservation_id: reservation.data,
      })
      .select("id")
      .single();

    if (jobErr || !job) {
      await admin.from("usage_records").delete().eq("id", reservation.data).eq("user_id", project.owner_id);
      failures.push({clipId:clip.id,error:"Queue insert failed"});continue;
    }
    renderJobIds.push(job.id);queuedClipIds.push(clip.id);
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
      clip_ids: queuedClipIds,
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

  return NextResponse.json({ batch, queuedJobs: renderJobIds.length, failures }, { status: 202 });
}
