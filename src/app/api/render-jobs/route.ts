import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleClassifiedError } from "@/lib/server/api-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { canUseResolution } from "@/lib/entitlement-access";
import { estimateTimelineRenderSeconds, resolveTimelineResolution } from "@/lib/render-usage";
import { canUserEditProject } from "@/lib/server-project-access";
import { editorDeliveryIssues,editorCloudPayload } from "@/lib/editor-delivery-safety";
import { timelineItemsToComposition, validateWorkerTimelineCompatibility } from "@/lib/engine/video-composition-engine";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to queue an export." }, { status: 401 });
  }

  let body: { projectId?: unknown;revision?:unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 });
  }

  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid request."},{status:400});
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
    .select("timeline,updated_at")
    .eq("project_id", projectId)
    .maybeSingle();

  if (sessionError) {
    return NextResponse.json({ error: "Could not load the saved edit timeline." }, { status: 500 });
  }
  if (!session || !Array.isArray(session.timeline) || session.timeline.length === 0) {
    return NextResponse.json({ error: "Save a timeline with at least one clip before exporting." }, { status: 409 });
  }

  if(body.revision!==undefined&&body.revision!==session.updated_at)return NextResponse.json({error:"The saved timeline revision changed. Reload and review before queuing a render."},{status:409});
  const issues=editorDeliveryIssues(session.timeline,"cloud");
  if(issues.length)return NextResponse.json({error:issues.join(" "),issues},{status:422});
  const inputTimeline=editorCloudPayload(session.timeline);
  const timelineCheck = validateWorkerTimelineCompatibility(inputTimeline);
  if (!timelineCheck.valid) {
    return NextResponse.json({ error: timelineCheck.errors[0] || "The saved timeline cannot be rendered." }, { status: 400 });
  }
  const composition = timelineItemsToComposition(inputTimeline, { id: projectId });
  const metadata=inputTimeline[0]?.sequenceMeta as {musicTracks?:Array<{assetId:string}>;overlays?:Array<{assetId:string}>}|undefined;
  const required=new Map<string,string>();
  for(const item of inputTimeline)required.set(String(item.assetId),"video");
  for(const track of metadata?.musicTracks??[])required.set(String(track.assetId),"audio");
  for(const overlay of metadata?.overlays??[])required.set(String(overlay.assetId),"image");
  const {data:media,error:mediaError}=await supabase.from("media_assets").select("id,media_type,duration_ms").eq("project_id",projectId).in("id",[...required.keys()]);
  if(mediaError||!media||media.length!==required.size||media.some(a=>a.media_type!==required.get(a.id)))return NextResponse.json({error:"Every render source must be available in this project with the correct media type."},{status:422});
  for(const item of inputTimeline){const asset=media.find(a=>a.id===item.assetId);if(asset?.duration_ms&&Number(item.trimEnd)*1000>asset.duration_ms+250)return NextResponse.json({error:"Clip trim exceeds stored source duration."},{status:422});}


  const { entitlements, error: subscriptionError } = await getEffectiveEntitlementsForUser(supabase, project.owner_id);
  if (subscriptionError) return NextResponse.json({ error: "Could not verify the project owner render entitlement." }, { status: 500 });
  const resolution = resolveTimelineResolution(inputTimeline);
  if (!canUseResolution(entitlements, resolution)) {
    return NextResponse.json({ error: `Your current plan does not include ${resolution.toUpperCase()} exports.` }, { status: 403 });
  }
  const estimatedSeconds = estimateTimelineRenderSeconds(inputTimeline);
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

  const { data: job, error: insertError } = await admin
    .from("render_jobs")
    .insert({
      project_id: projectId,
      created_by: user.id,
      input_timeline: inputTimeline, job_type:"video", usage_reservation_id: reservation.data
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

  const params=new URL(request.url).searchParams;
  const projectId = params.get("projectId") ?? "";
  const jobId=params.get("jobId");
  const list=params.get("list")==="1";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    return NextResponse.json({ error: "A valid project ID is required." }, { status: 400 });
  }

  if(jobId&&!/^[0-9a-f-]{36}$/i.test(jobId))return NextResponse.json({error:"Invalid job ID."},{status:400});
  const query=supabase.from("render_jobs").select("id,status,progress,output_bucket,output_path,error_message,created_at,finished_at").eq("project_id",projectId).eq("job_type","video");
  if(list){
    const {data,error}=await query.order("created_at",{ascending:false}).limit(30);
    if(error)return NextResponse.json({error:"Could not load export history."},{status:500});
    const jobs=await Promise.all((data??[]).map(async job=>{let downloadUrl:string|null=null;if(job.status==="succeeded"&&job.output_path){const {data:signed}=await supabase.storage.from(job.output_bucket).createSignedUrl(job.output_path,3600);downloadUrl=signed?.signedUrl??null;}return {...job,downloadUrl};}));
    return NextResponse.json({jobs},{headers:{"Cache-Control":"no-store"}});
  }
  const {data:job,error}=await (jobId?query.eq("id",jobId):query.order("created_at",{ascending:false}).limit(1)).maybeSingle();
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

export async function DELETE(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const params=new URL(request.url).searchParams,projectId=params.get("projectId")??"",jobId=params.get("jobId")??"";
 if(!/^[0-9a-f-]{36}$/i.test(projectId)||!/^[0-9a-f-]{36}$/i.test(jobId))return NextResponse.json({error:"Invalid project or job."},{status:400});
 if(!await canUserEditProject(db,user.id,projectId))return NextResponse.json({error:"Project edit permission required."},{status:403});
 let admin:ReturnType<typeof createAdminClient>;try{admin=createAdminClient();}catch{return NextResponse.json({error:"Render service unavailable."},{status:503});}
 const {data,error}=await admin.from("render_jobs").update({status:"cancelled",finished_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("project_id",projectId).eq("id",jobId).eq("status","queued").eq("job_type","video").select("id").maybeSingle();
 if(error||!data)return NextResponse.json({error:"Only unclaimed queued jobs may be cancelled."},{status:409});
 return NextResponse.json({status:"cancelled"});
}
