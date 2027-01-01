import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {canUserEditProject} from "@/lib/server-project-access";
import {getEffectiveEntitlementsForUser} from "@/lib/server/effective-entitlements";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail=(error:string,status:number)=>NextResponse.json({error},{status});
export async function GET(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return fail("Sign in required.",401);
 const projectId=new URL(request.url).searchParams.get("projectId")??"";if(!uuid.test(projectId))return fail("Invalid project.",400);
 const {data:jobs,error}=await db.from("render_jobs").select("id,status,progress,input_timeline,output_bucket,output_path,error_message").eq("project_id",projectId).eq("job_type","proxy").order("created_at",{ascending:false}).limit(200);
 if(error)return fail("Proxy queue unavailable.",503);
 const {data:assets,error:assetError}=await db.from("media_assets").select("id,object_path").eq("project_id",projectId).eq("media_type","video");
 if(assetError)return fail("Media unavailable.",503);
 const paths=new Map((assets??[]).map(a=>[a.id,a.object_path]));
 const seen=new Set<string>();
 const entries=[];
 for(const job of jobs??[]){
  const input=Array.isArray(job.input_timeline)?job.input_timeline[0]:null;
  if(!input||paths.get(input.assetId)!==input.sourcePath||seen.has(input.assetId))continue;
  seen.add(input.assetId);
  let url:string|null=null;
  if(job.status==="succeeded"&&job.output_path){const {data}=await db.storage.from(job.output_bucket).createSignedUrl(job.output_path,3600);url=data?.signedUrl??null;}
  entries.push({jobId:job.id,assetId:input.assetId,status:job.status,progress:job.progress,url,error:job.status==="failed"?"Proxy generation failed. Retry or use original media.":null});
 }
 return NextResponse.json({entries},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return fail("Sign in required.",401);
 const body=await request.json().catch(()=>null);const projectId=String(body?.projectId??""),assetId=String(body?.assetId??"");
 if(!uuid.test(projectId)||!uuid.test(assetId))return fail("Select an uploaded source.",400);
 if(!await canUserEditProject(db,user.id,projectId))return fail("Project edit permission required.",403);
 const [{data:asset},{data:project}]=await Promise.all([db.from("media_assets").select("object_path,bucket_id,media_type,duration_ms,size_bytes").eq("id",assetId).eq("project_id",projectId).maybeSingle(),db.from("projects").select("owner_id").eq("id",projectId).maybeSingle()]);
 if(!asset||asset.media_type!=="video"||asset.bucket_id!=="project-media"||!project)return fail("Uploaded video not found.",404);
 const duration=asset.duration_ms?asset.duration_ms/1000:Number(body?.sourceDuration);
 if(!Number.isFinite(duration)||duration<=0||duration>7200||Number(asset.size_bytes)>2*1024**3)return fail("Proxy source must be at most two hours and 2 GiB.",422);
 const input={assetId,sourcePath:asset.object_path,reservedSeconds:Math.ceil(duration)};
 const existing=await db.from("render_jobs").select("id,status").eq("project_id",projectId).eq("job_type","proxy").contains("input_timeline",[{assetId,sourcePath:asset.object_path}]).in("status",["queued","running","succeeded"]).limit(1).maybeSingle();
 if(existing.error)return fail("Proxy queue unavailable.",503);
 if(existing.data)return NextResponse.json({job:existing.data});
 const {entitlements,error}=await getEffectiveEntitlementsForUser(db,project.owner_id);if(error)return fail("Cannot verify render allowance.",503);
 let admin:ReturnType<typeof createAdminClient>;try{admin=createAdminClient();}catch{return fail("Render service not configured.",503);}
 const reserve=await admin.rpc("reserve_user_usage",{p_user_id:project.owner_id,p_project_id:projectId,p_metric:"render_seconds",p_quantity:input.reservedSeconds,p_monthly_limit:entitlements.limits.renderMinutesPerMonth*60});
 if(reserve.error||!reserve.data)return fail("Proxy render allowance unavailable.",429);
 const {data:job,error:insertError}=await admin.from("render_jobs").insert({project_id:projectId,created_by:user.id,input_timeline:[input],job_type:"proxy",usage_reservation_id:reserve.data}).select("id,status").single();
 if(insertError||!job){await admin.from("usage_records").delete().eq("id",reserve.data).eq("user_id",project.owner_id);return fail("Proxy could not be queued; refresh status and retry.",409);}
 return NextResponse.json({job},{status:202});
}
