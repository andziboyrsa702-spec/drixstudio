import test from "node:test";
import assert from "node:assert/strict";
import {createRenderScheduleCursor,throwIfRenderCancelled} from "../editor-render-schedule";
import {planProxyBatch,removeAngleInterval,intersectsRange} from "../editor-edit-operations";
import {encodeRecovery,decodeRecovery,recoveryKey} from "../editor-recovery";
const video={id:"a",assetId:"source-a",trackId:"V2" as const,startTime:2,trimStart:3,trimEnd:11,duration:20,speed:2,url:"/clip.mp4"};
test("render cursor matches a full scan over 300 clips, overlaps, gaps, and backward seeks",()=>{
 const schedule=Array.from({length:300},(_,index)=>({index,startSec:index*.3,endSec:index*.3+.7,clip:{trackId:["V1","V2","V3"][index%3]}})).reverse();
 const cursor=createRenderScheduleCursor(schedule);
 for(const t of [...Array.from({length:3000},(_,i)=>i/30),2,3,0,90]){
  const expected=schedule.filter(e=>t>=e.startSec-1e-6&&t<e.endSec-1e-6).sort((a,b)=>a.clip.trackId.localeCompare(b.clip.trackId)||a.index-b.index);
  assert.deepEqual(cursor(t).map(e=>e.index),expected.map(e=>e.index));
 }
});
test("browser cancellation throws AbortError, not a successful result",()=>{
 const controller=new AbortController();throwIfRenderCancelled(controller.signal);controller.abort();
 assert.throws(()=>throwIfRenderCancelled(controller.signal),{name:"AbortError"});
});
test("proxy batches deduplicate asset IDs, respect ready status and exclude non-media/oversized sources",()=>{
 const clips=[video,{...video,id:"b",duration:21},{...video,id:"c",assetId:"ready"},{...video,id:"d",assetId:"matte",matteColor:"#000"},{...video,id:"e",assetId:"too-long",duration:7201}];
 assert.deepEqual(planProxyBatch(clips,new Set(["ready"])),[{assetId:"source-a",sourceDuration:21}]);
});
test("camera cut removes only its copied interval from its source layer",()=>{
 let n=0;
 const pieces=removeAngleInterval(video,3,5,()=>String(++n));
 assert.equal(pieces.length,2);assert.deepEqual(pieces.map(c=>[c.startTime,c.trimStart,c.trimEnd]),[[2,3,5],[5,9,11]]);
 assert.ok(pieces.every(c=>!intersectsRange(c,3,5)));
});
test("device metadata recovery is scoped and removes private URL fields",()=>{
 const draft={version:1 as const,projectId:"p",userId:"u",baseRevision:"r",updatedAt:42,timeline:[{assetId:"a",trimStart:0,trimEnd:2,label:"Scene",sequenceMeta:{canvasBackdrop:{mode:"photo",photoUrl:"https://storage.invalid/signed?token=secret"}}}]} as unknown as Parameters<typeof encodeRecovery>[0];
 const raw=encodeRecovery(draft);
 assert.ok(!raw.includes("token=secret"));assert.equal(decodeRecovery(raw,"u","p")?.timeline[0].label,"Scene");
 assert.equal(decodeRecovery(raw,"other","p"),null);assert.equal(decodeRecovery(raw,"u","other"),null);assert.notEqual(recoveryKey("u","p"),recoveryKey("u","other"));
 assert.throws(()=>encodeRecovery({...draft,timeline:[{assetId:"a",trimStart:0,trimEnd:1,label:"x".repeat(1024*1024)}]}),/limit/);
});
import {mappedSourceProgress,mappedTimelineProgress,normalizedCurveRate} from "../editor-transport";
test("speed presets share monotonic endpoint-preserving timing with inverse mapping",()=>{
 for(const curve of ["montage","hero","bullet","velocity","slow-mo-smooth"] as const){
  assert.equal(mappedSourceProgress(curve,0),0);assert.equal(mappedSourceProgress(curve,1),1);
  let prev=-1;for(let i=0;i<=100;i++){const t=i/100,m=mappedSourceProgress(curve,t);assert.ok(m>=prev);assert.ok(Math.abs(mappedTimelineProgress(curve,m)-t)<1e-9);assert.ok(normalizedCurveRate(curve,t)>0);prev=m;}
 }
});
import {editorDeliveryIssues} from "../editor-delivery-safety";
test("browser delivery supports hidden visual layers and offline EQ/pan but rejects unsupported manual pitch",()=>{
 const base={id:"a",assetId:"11111111-1111-4111-8111-111111111111",trackId:"V1",trimStart:0,trimEnd:2,startTime:0,speed:1,audio:{volume:1,pan:.8,eq5:{sub80:3}},sequenceMeta:{trackStates:{v1Visible:false}}};
 assert.deepEqual(editorDeliveryIssues([base],"local"),[]);
 assert.ok(editorDeliveryIssues([{...base,audio:{volume:1,pitchSemitones:2}}],"local").some(s=>s.includes("pitch")));
});
