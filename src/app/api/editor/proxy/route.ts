import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {canUserEditProject} from "@/lib/server-project-access";
import {getEffectiveEntitlementsForUser} from "@/lib/server/effective-entitlements";
import {resolveFfmpegExecutable} from "@/lib/ffmpeg-path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,readFile,rm,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
export const runtime="nodejs";export const maxDuration=120;
const exec=promisify(execFile),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function POST(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 let body:Record<string,unknown>;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid request."},{status:400});
 const projectId=String(body.projectId??""),assetId=String(body.assetId??""),start=Number(body.start),duration=Number(body.duration);
 if(!uuid.test(projectId)||!uuid.test(assetId)||!Number.isFinite(start)||start<0||start>7200||!Number.isFinite(duration)||duration<=0||duration>60)return NextResponse.json({error:"Select an uploaded clip and a review range up to 60 seconds."},{status:400});
 if(!await canUserEditProject(db,user.id,projectId))return NextResponse.json({error:"Project edit permission required."},{status:403});
 const [{data:asset},{data:project}]=await Promise.all([db.from("media_assets").select("object_path,bucket_id,media_type,duration_ms,size_bytes").eq("id",assetId).eq("project_id",projectId).maybeSingle(),db.from("projects").select("owner_id").eq("id",projectId).maybeSingle()]);
 if(!asset||asset.media_type!=="video"||asset.bucket_id!=="project-media"||!project)return NextResponse.json({error:"Project video not found."},{status:404});
 if(asset.duration_ms&&start+duration>asset.duration_ms/1000+.25)return NextResponse.json({error:"Review range exceeds source."},{status:400});
 if(asset.size_bytes&&asset.size_bytes>2*1024*1024*1024)return NextResponse.json({error:"Source exceeds review proxy size limit."},{status:413});
 const {entitlements,error:entitlementError}=await getEffectiveEntitlementsForUser(db,project.owner_id);if(entitlementError)return NextResponse.json({error:"Cannot verify render entitlement."},{status:503});
 let admin:ReturnType<typeof createAdminClient>;try{admin=createAdminClient();}catch{return NextResponse.json({error:"Render service not configured."},{status:503});}
 const reserve=await admin.rpc("reserve_user_usage",{p_user_id:project.owner_id,p_project_id:projectId,p_metric:"render_seconds",p_quantity:Math.ceil(duration),p_monthly_limit:entitlements.limits.renderMinutesPerMonth*60});
 if(reserve.error||!reserve.data)return NextResponse.json({error:"Render allowance unavailable."},{status:429});
 let dir:string|undefined;let succeeded=false;
 try{
  dir=await mkdtemp(join(tmpdir(),"drix-review-"));
  const {data:signed,error}=await db.storage.from("project-media").createSignedUrl(asset.object_path,300);
  if(error||!signed?.signedUrl)throw Error("Source unavailable");
  const target=join(dir,"review.mp4");
  await exec(resolveFfmpegExecutable().path,["-y","-hide_banner","-loglevel","error","-rw_timeout","45000000","-ss",String(start),"-i",signed.signedUrl,"-t",String(duration),"-map","0:v:0","-map","0:a:0?","-vf","scale=854:480:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=fast_bilinear,fps=24,setsar=1","-threads","2","-filter_threads","1","-c:v","libx264","-preset","ultrafast","-crf","27","-pix_fmt","yuv420p","-c:a","aac","-b:a","96k","-movflags","+faststart",target],{timeout:90000,maxBuffer:1024*1024});
  const info=await stat(target);if(!info.size||info.size>30*1024*1024)throw Error("Proxy exceeds output limit");
  const payload=await readFile(target);succeeded=true;return new NextResponse(new Uint8Array(payload),{headers:{"Content-Type":"video/mp4","Cache-Control":"no-store","Content-Disposition":"inline; filename=review-proxy.mp4"}});
 }catch{return NextResponse.json({error:"Review proxy creation failed. Confirm the source is accessible and the export service has FFmpeg."},{status:422});}
 finally{if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{});if(!succeeded)await admin.from("usage_records").delete().eq("id",reserve.data).eq("user_id",project.owner_id);}
}
