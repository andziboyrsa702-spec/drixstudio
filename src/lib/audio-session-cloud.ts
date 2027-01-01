// Immutable audio snapshots: each save owns its private source and dry audio.
import type { SupabaseClient } from "@supabase/supabase-js";
import {PROJECT_ID_RE} from "./production-core";
export type CloudTrack = { trackId?: string; assetId?: string; localAudioKey?: string; cloudPath?: string; thaw?: {key:string;start:number}; cloudDryPath?:string; };
export type CloudSession = { savedTracks?: CloudTrack[] };
export type AudioRevision = {id:string;created_at:string};
const BUCKET = "project-media";
const legacyFolder = (projectId:string)=>projectId+"/audio-sessions";
const folder=(projectId:string,revision:string)=>projectId+"/audio-sessions-v2/"+revision;
function assertProject(id:string){if(!PROJECT_ID_RE.test(id))throw Error("Invalid project ID.");}
export function isRevisionMediaPath(path:string,projectId:string,revisionId?:string):boolean {
  if(!PROJECT_ID_RE.test(projectId)||typeof path!=="string")return false;
  const parts=path.split("/");
  if(parts[0]!==projectId||parts.some(p=>p==="."||p===".."||!p))return false;
  if(revisionId)return PROJECT_ID_RE.test(revisionId)&&parts.length===4&&parts[1]==="audio-sessions-v2"&&parts[2]===revisionId&&/^\d+(?:-dry)?\.wav$/.test(parts[3]);
  return parts[1]==="audio-sessions"&&parts.length===4&&parts[2]==="audio"&&/^[A-Za-z0-9_-]+\.wav$/.test(parts[3]);
}
export async function listCloudRevisions(supabase:SupabaseClient,projectId:string):Promise<AudioRevision[]> {
  assertProject(projectId);
  const {data,error}=await supabase.from("audio_session_revisions").select("id,created_at").eq("project_id",projectId).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100);
  if(error)throw Error("Audio revision service unavailable: "+error.message);
  return data??[];
}
export async function saveCloudSession<T extends CloudSession>(
  supabase:SupabaseClient, projectId:string, session:T,
  localAudio:(track:CloudTrack)=>Blob|null|Promise<Blob|null>,
  dryAudio?:(track:CloudTrack)=>Promise<Blob|null>
):Promise<string> {
  assertProject(projectId);
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)throw Error("Sign in to save a project.");
  // Verify the authenticated user has an authorized project and revision API before uploading.
  const {data:project,error:projectError}=await supabase.from("projects").select("id,owner_id").eq("id",projectId).maybeSingle();
  if(projectError||!project)throw Error("Project is unavailable.");
  if(project.owner_id!==user.id){
    const {data:member,error}=await supabase.from("project_members").select("role").eq("project_id",projectId).eq("user_id",user.id).maybeSingle();
    if(error||!member||!["owner","editor"].includes(member.role))throw Error("Editor or owner access required.");
  }
  await listCloudRevisions(supabase,projectId);
  const revision=crypto.randomUUID(),prefix=folder(projectId,revision),bucket=supabase.storage.from(BUCKET),uploaded:string[]=[];
  const savedTracks:CloudTrack[]=[];
  async function put(path:string,blob:Blob) {
    if(!blob.size)throw Error("Audio source is empty.");
    const {error}=await bucket.upload(path,blob,{contentType:"audio/wav",upsert:false});
    if(error)throw Error(error.message);uploaded.push(path);
  }
  try {
    for(const [index,track] of (session.savedTracks??[]).entries()){
      const next={...track};delete next.cloudPath;delete next.cloudDryPath;delete next.localAudioKey;
      // Snapshot every source, including project assets: media replacement must not alter old revisions.
      const audio=await localAudio(track);
      if(!audio)throw Error("A clip has missing source audio. Relink it before saving.");
      next.cloudPath=prefix+"/"+index+".wav";delete next.assetId;
      await put(next.cloudPath,audio);
      if(track.thaw){
        const dry=await dryAudio?.(track);
        if(!dry)throw Error("A frozen clip's dry source is missing. Recover it before saving.");
        next.cloudDryPath=prefix+"/"+index+"-dry.wav";
        await put(next.cloudDryPath,dry);
        next.thaw={...track.thaw,key:""};
      }
      savedTracks.push(next);
    }
    const manifest={...session,savedTracks};
    if(new TextEncoder().encode(JSON.stringify(manifest)).length>4_000_000)throw Error("Session manifest exceeds size limit.");
    const {error}=await supabase.from("audio_session_revisions").insert({id:revision,project_id:projectId,created_by:user.id,manifest});
    if(error)throw Error(error.message);
    return revision;
  }catch(error){
    // Restrictive DB policy protects committed revisions even if an insert response was lost.
    if(uploaded.length)await bucket.remove(uploaded).catch(()=>undefined);
    throw error;
  }
}
export async function loadCloudSession<T extends CloudSession>(
  supabase:SupabaseClient,projectId:string,
  storeAudio:(key:string,blob:Blob)=>Promise<void>,revisionId?:string
):Promise<T>{
  assertProject(projectId);
  const bucket=supabase.storage.from(BUCKET);
  const revisions=await listCloudRevisions(supabase,projectId);
  const id=revisionId??revisions[0]?.id;
  let session:T;
  if(id){
    if(!PROJECT_ID_RE.test(id))throw Error("Invalid revision ID.");
    const {data,error}=await supabase.from("audio_session_revisions").select("manifest").eq("id",id).eq("project_id",projectId).maybeSingle();
    if(error||!data)throw Error("Audio revision unavailable.");
    session=data.manifest as T;
  }else{
    const {data,error}=await bucket.download(legacyFolder(projectId)+"/latest.json");
    if(error||!data)throw Error("No saved session found for this project.");
    session=JSON.parse(await data.text()) as T;
  }
  if(!session||!Array.isArray(session.savedTracks))throw Error("Invalid audio revision manifest.");
  for(const [i,track] of session.savedTracks.entries()){
    for(const [path,dry] of [[track.cloudPath,false],[track.cloudDryPath,true]] as const){
      if(!path)continue;
      if(!isRevisionMediaPath(path,projectId,id))throw Error("Audio revision has an invalid source path.");
      const {data,error}=await bucket.download(path);
      if(error||!data)throw Error("Could not download revision audio.");
      const key="cloud-"+projectId+"-"+(id??"legacy")+"-"+i+(dry?"-dry":"");
      await storeAudio(key,data);
      if(dry&&track.thaw)track.thaw={...track.thaw,key};else if(!dry)track.localAudioKey=key;
    }
  }
  return session;
}
