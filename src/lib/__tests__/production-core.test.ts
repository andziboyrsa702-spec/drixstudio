import assert from "node:assert/strict";
import {test} from "node:test";
import {projectFrame, sampleAtFrame, scopedDraftKey, selectProjectId, sourceRangeValid, studioProjectHref, recordingFormat} from "../production-core.ts";
import {isRevisionMediaPath,saveCloudSession,loadCloudSession,type CloudSession} from "../audio-session-cloud.ts";
import type {SupabaseClient} from "@supabase/supabase-js";
const p="1c5cf359-ccfd-4851-9cd1-3034343701bd", r="a4e895aa-68a1-45db-965c-850686238491", u="61832a73-fb88-4c76-951f-2b74b7eb81ca";
test("project links preserve scope and reject malformed identifiers",()=>{
  assert.equal(studioProjectHref("editor",p),"/editor/"+p);
  assert.equal(studioProjectHref("podcast",p),"/podcast?project="+p);
  assert.throws(()=>studioProjectHref("media","../admin"));
  assert.equal(selectProjectId([{id:p},{id:r}],r),r);
  assert.notEqual(scopedDraftKey("draft",u,p),scopedDraftKey("draft",u,r));
  assert.notEqual(scopedDraftKey("draft",u,p),scopedDraftKey("draft",r,p));
});
test("absolute frame-to-sample conversions and source bounds",()=>{
  assert.equal(projectFrame(3600,30000/1001),107892);
  assert.equal(sampleAtFrame(30000,30000/1001),48048000);
  assert.throws(()=>projectFrame(NaN,30));
  assert.equal(sourceRangeValid(0,5,5000),true);
  assert.equal(sourceRangeValid(0,6,5000),false);
  assert.equal(sourceRangeValid(0,181,null,180),false);
  assert.equal(sourceRangeValid(1,NaN,5000),false);
  assert.deepEqual(recordingFormat("video/mp4;codecs=avc1"),{mime:"video/mp4",extension:"mp4"});
  assert.throws(()=>recordingFormat("text/html"));
});
test("revision paths cannot cross project or revision boundaries",()=>{
  assert.equal(isRevisionMediaPath(p+"/audio-sessions-v2/"+r+"/0-dry.wav",p,r),true);
  assert.equal(isRevisionMediaPath(p+"/audio-sessions-v2/"+r+"/0.wav",p,u),false);
  assert.equal(isRevisionMediaPath(u+"/audio-sessions-v2/"+r+"/0.wav",p,r),false);
  assert.equal(isRevisionMediaPath(p+"/audio-sessions-v2/"+r+"/../0.wav",p,r),false);
});
test("revisions snapshot original assets and edited audio without overwrite",async()=>{
  const blobs=new Map<string,Blob>(), rows=new Map<string,{id:string;project_id:string;manifest:CloudSession;created_at:string}>();
  const db={
    auth:{getUser:async()=>({data:{user:{id:u}},error:null})},
    storage:{from:()=>({upload:async(k:string,b:Blob)=>{assert(!blobs.has(k));blobs.set(k,b);return{error:null};},download:async(k:string)=>({data:blobs.get(k),error:null}),remove:async(ks:string[])=>{ks.forEach(k=>blobs.delete(k));return {error:null};}})},
    from:(table:string)=>{
      const filters:Record<string,string>={};
      const query={select:()=>query,eq:(k:string,v:string)=>{filters[k]=v;return query;},order:()=>query,limit:async()=>({data:[...rows.values()],error:null}),maybeSingle:async()=>({data:table==="projects"?{id:p,owner_id:u}:rows.get(filters.id),error:null}),insert:async(row:{id:string;project_id:string;manifest:CloudSession})=>{rows.set(row.id,{...row,created_at:new Date().toISOString()});return{error:null};}};
      return query;
    }
  } as unknown as SupabaseClient;
  const session={savedTracks:[{trackId:"one",assetId:r}]};
  const first=await saveCloudSession(db,p,session,()=>new Blob(["original"]));
  const second=await saveCloudSession(db,p,session,()=>new Blob(["edited"]));
  assert.notEqual(first,second);assert.equal(blobs.size,2);
  const loaded=new Map<string,Blob>();
  await loadCloudSession(db,p,async(k,b)=>{loaded.set(k,b);},first);
  await loadCloudSession(db,p,async(k,b)=>{loaded.set(k,b);},second);
  assert.deepEqual(await Promise.all([...loaded.values()].map(b=>b.text())),["original","edited"]);
  assert.equal(rows.get(first)?.manifest.savedTracks?.[0].assetId,undefined);
  await assert.rejects(saveCloudSession(db,p,{savedTracks:[{trackId:"one"},{trackId:"two"}]},t=>t.trackId==="one"?new Blob(["temp"]):null));
  assert.equal(blobs.size,2);
});
