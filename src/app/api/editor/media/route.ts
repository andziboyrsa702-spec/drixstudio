import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function GET(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const id=new URL(request.url).searchParams.get("projectId")??"";
 if(!uuid.test(id))return NextResponse.json({error:"Invalid project."},{status:400});
 const {data:project,error:projectError}=await db.from("projects").select("id").eq("id",id).maybeSingle();
 if(projectError||!project)return NextResponse.json({error:"Project not accessible."},{status:404});
 const {data:media,error}=await db.from("media_assets").select("id,object_path").eq("project_id",id).eq("bucket_id","project-media").limit(1000);
 if(error)return NextResponse.json({error:"Media unavailable."},{status:503});
 if(!media?.length)return NextResponse.json({entries:[]},{headers:{"Cache-Control":"no-store"}});
 const {data:signed,error:signError}=await db.storage.from("project-media").createSignedUrls(media.map(a=>a.object_path),3600);
 if(signError)return NextResponse.json({error:"Media link renewal failed."},{status:503});
 const urls=new Map((signed??[]).map(item=>[item.path,item.signedUrl]));
 return NextResponse.json({entries:media.map(a=>({assetId:a.id,url:urls.get(a.object_path)||null}))},{headers:{"Cache-Control":"no-store"}});
}
