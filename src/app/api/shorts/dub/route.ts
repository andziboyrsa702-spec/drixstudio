import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {canUserEditProject} from "@/lib/server-project-access";
import {getEffectiveEntitlementsForUser} from "@/lib/server/effective-entitlements";
import {createAdminClient} from "@/lib/supabase/admin";
import {resolveFfmpegExecutable} from "@/lib/ffmpeg-path";
import {spawn} from "node:child_process";
export const runtime="nodejs";
export const maxDuration=300;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const rate=24000;
function ffmpeg(input:Buffer,args:string[]):Promise<Buffer>{return new Promise((resolve,reject)=>{
 const child=spawn(resolveFfmpegExecutable().path,["-hide_banner","-loglevel","error","-i","pipe:0",...args,"-f","s16le","-ar",String(rate),"-ac","1","pipe:1"],{stdio:["pipe","pipe","pipe"]});
 const chunks:Buffer[]=[];let size=0;const timer=setTimeout(()=>child.kill(),15000);
 child.stdout.on("data",(b:Buffer)=>{size+=b.length;if(size>rate*2*190){child.kill();return;}chunks.push(b);});child.stderr.resume();child.stdin.on("error",()=>{});child.on("error",reject);child.on("close",code=>{clearTimeout(timer);if(code===0)resolve(Buffer.concat(chunks));else reject(Error("Speech processing failed."));});child.stdin.end(input);
 });}
function wav(pcm:Buffer){const h=Buffer.alloc(44);h.write("RIFF");h.writeUInt32LE(pcm.length+36,4);h.write("WAVEfmt ",8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write("data",36);h.writeUInt32LE(pcm.length,40);return Buffer.concat([h,pcm]);}
export async function POST(req:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const key=process.env.DRIX_TTS_OPENAI_API_KEY||process.env.OPENAI_API_KEY;if(!key)return NextResponse.json({error:"Configure DRIX_TTS_OPENAI_API_KEY on the server to enable synthetic voice rendering."},{status:503});
 let body:Record<string,unknown>;try{body=await req.json();}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}
 const projectId=String(body.projectId??""),duration=Number(body.duration);if(!uuid.test(projectId)||!Number.isFinite(duration)||duration<=0||duration>180||!await canUserEditProject(supabase,user.id,projectId))return NextResponse.json({error:"Invalid project or duration."},{status:400});
 const cues=(Array.isArray(body.captions)?body.captions:[]).map(c=>({start:Number(c?.start),end:Number(c?.end),text:typeof c?.text==="string"?c.text.trim():""})).sort((a,b)=>a.start-b.start);
 if(!cues.length||cues.length>40||cues.reduce((n,c)=>n+c.text.length,0)>3500||cues.some((c,i)=>!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end>duration+.01||c.end-c.start<.2||!c.text||i>0&&c.start<cues[i-1].end-.01))return NextResponse.json({error:"Voice rendering requires up to 40 non-overlapping timed captions (3,500 characters)."}, {status:400});
 const {data:project}=await supabase.from("projects").select("owner_id").eq("id",projectId).maybeSingle();if(!project)return NextResponse.json({error:"Project missing."},{status:404});
 const {entitlements,error}=await getEffectiveEntitlementsForUser(supabase,project.owner_id);if(error)return NextResponse.json({error:"Could not check quota."},{status:503});
 let admin:ReturnType<typeof createAdminClient>;try{admin=createAdminClient();}catch{return NextResponse.json({error:"Usage metering unavailable."},{status:503});}
 const reservation=await admin.rpc("reserve_user_usage",{p_user_id:project.owner_id,p_project_id:projectId,p_metric:"render_seconds",p_quantity:Math.ceil(duration),p_monthly_limit:entitlements.limits.renderMinutesPerMonth*60});
 if(reservation.error||!reservation.data)return NextResponse.json({error:"Render allowance unavailable."},{status:429});
 try{
 const pcm=Buffer.alloc(Math.ceil(duration*rate)*2);
 for(const c of cues){const res=await fetch("https://api.openai.com/v1/audio/speech",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model:"tts-1",voice:"alloy",input:c.text,response_format:"wav"}),signal:AbortSignal.timeout(25000)});
 if(!res.ok)throw Error("Speech provider unavailable.");const source=Buffer.from(await res.arrayBuffer());if(source.length>12_000_000)throw Error("Speech response too large.");
 const decoded=await ffmpeg(source,[]),span=c.end-c.start,ratio=decoded.length/2/rate/span;
 if(ratio>4||ratio<.18)throw Error("Translation length does not fit the source timing. Edit caption wording.");
 const factors:number[]=[];let tempo=Math.max(.5,ratio);while(tempo>2){factors.push(2);tempo/=2;}factors.push(tempo);
 const processed=await ffmpeg(source,["-af",factors.map(f=>"atempo="+f.toFixed(5)).join(",")+",apad","-t",span.toFixed(4)]);
 const offset=Math.floor(c.start*rate)*2;processed.copy(pcm,offset,0,Math.min(processed.length,Math.floor(span*rate)*2,pcm.length-offset));}
 return new Response(new Uint8Array(wav(pcm)),{headers:{"Content-Type":"audio/wav","Cache-Control":"no-store"}});
 }catch(e){await admin.from("usage_records").delete().eq("id",reservation.data).eq("user_id",project.owner_id);return NextResponse.json({error:e instanceof Error?e.message:"Synthetic voice failed."},{status:502});}
}
