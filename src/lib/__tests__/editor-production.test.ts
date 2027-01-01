import test from "node:test";
import assert from "node:assert/strict";
import {editorDeliveryIssues,editorCloudPayload,EMPTY_EDITOR_DOCUMENT} from "../editor-delivery-safety.ts";
import {estimateAngleOffset,audioEnvelope,planEditorCommand,suggestGradeMatch,searchTranscript} from "../editor-production.ts";
import {canDirectDownloadOriginalClip} from "../drix-engine.ts";
import {alignScriptToSpeechSegments} from "../drix-pro-nle.ts";
const id="11111111-1111-4111-8111-111111111111",id2="22222222-2222-4222-8222-222222222222";
const clip={assetId:id,trimStart:0,trimEnd:5,startTime:0,speed:1,trackId:"V1",audio:{volume:1,muted:false},transform:{scale:100}};
test("privacy and layered delivery preflight rejects unsupported effects and accepts opaque privacy cover",()=>{
 const bad=[{...clip,mask:{kind:"circle"},reversed:true,sequenceMeta:{mosaicBoxes:[{mode:"blur",x:50,y:50,width:20,height:20,startTime:0,endTime:5}]}}];
 assert.ok(editorDeliveryIssues(bad,"cloud").some(x=>x.includes("privacy")));
 assert.ok(editorDeliveryIssues(bad,"cloud").some(x=>x.includes("reverse")));
 const solid=[{...clip,sequenceMeta:{mosaicBoxes:[{mode:"solid",x:50,y:50,width:20,height:20,startTime:0,endTime:5}]}}];
 assert.deepEqual(editorDeliveryIssues(solid,"cloud"),[]);
 assert.ok(editorDeliveryIssues([{...clip,sequenceMeta:{mosaicBoxes:[{mode:"solid",x:NaN,y:50,width:20,height:20,startTime:0,endTime:5}]}}],"local").length);
 assert.deepEqual(editorDeliveryIssues([clip,{...clip,assetId:id2,trackId:"V2",startTime:2}],"local"),[]);
 assert.ok(editorDeliveryIssues([clip,{...clip,assetId:id2,trackId:"V1",startTime:2}],"local").some(x=>x.includes("Overlapping")));
 assert.ok(editorDeliveryIssues([clip,{...clip,assetId:id2,trackId:"V2",startTime:2,effects:{glow:50}}],"local").some(x=>x.includes("Overlapping")));
 assert.deepEqual(editorDeliveryIssues([clip,{...clip,assetId:id2,trackId:"V2",startTime:5}],"local"),[]);
});
test("cloud payload does not lose enabled clips or visibility and does not resurrect disabled sources",()=>{
 const rows=[{...clip,disabled:true,sequenceMeta:{videoFitMode:"cover",captions:[{text:"hello",start:0,end:1}],overlays:[{assetId:id}],trackStates:{ccVisible:false,v2Visible:false,a3Muted:true},musicTracks:[{assetId:id,trackId:"A2"},{assetId:id2,trackId:"A3"}]}},{...clip,assetId:id2,trackId:"V2",startTime:2}];
 const output=editorCloudPayload(rows) as Array<{assetId:string;audio:{muted:boolean};transform:{fill:boolean};sequenceMeta:{captions:unknown[];overlays:unknown[];musicTracks:Array<{loop:boolean}>}}>;
 assert.equal(output.length,1);assert.equal(output[0].assetId,id2);assert.equal(output[0].audio.muted,true);assert.equal(output[0].transform.fill,true);
 assert.deepEqual(output[0].sequenceMeta.captions,[]);assert.deepEqual(output[0].sequenceMeta.overlays,[]);assert.equal(output[0].sequenceMeta.musicTracks.length,1);assert.equal(output[0].sequenceMeta.musicTracks[0].loop,false);
 assert.ok(editorDeliveryIssues([{assetId:EMPTY_EDITOR_DOCUMENT,trimStart:0,trimEnd:0,sequenceMeta:{captions:[]}}],"cloud").length);
});
test("offline caption failure does not fabricate dialogue and original fast path rejects active keying",()=>{
 assert.deepEqual(alignScriptToSpeechSegments([{start:0,end:4}]),[]);
 const options={clipCount:1,singleClip:{url:"blob:test",trimStart:0,trimEnd:5,duration:5,speed:1,chromaKey:{enabled:true},keyframes:{enabled:true},audio:{fadeIn:1}},captionsCount:0,textLayersCount:0,overlaysCount:0,stickersCount:0,shapesCount:0,templateOverlaysCount:0,musicTracksCount:0};
 assert.equal(canDirectDownloadOriginalClip(options),false);
});
test("multicam correlation estimates known offset and rejects silence",()=>{
 let state=123;const ref=Array.from({length:500},()=>{state=(state*1664525+1013904223)>>>0;return state/2**32;});
 const target=ref.slice(60,460);const match=estimateAngleOffset(ref,target,20,10);
 assert.ok(match);assert.equal(match.offsetSec,3);assert.ok(match.correlation>.99);
 assert.equal(estimateAngleOffset(Array(400).fill(0),Array(400).fill(0)),null);
 assert.equal(audioEnvelope(new Float32Array(1000),1000,20).length,20);
});
test("reviewed editing commands and grade suggestion are bounded",()=>{
 assert.deepEqual(planEditorCommand("split at 12.5",20),{kind:"split",time:12.5});assert.equal(planEditorCommand("split at 80",20),null);
 assert.equal(planEditorCommand("delete everything",20),null);
 assert.deepEqual(suggestGradeMatch({meanLuma:.9,contrast:.4},{meanLuma:.1,contrast:.1}),{exposure:35,contrast:35});
 assert.equal(searchTranscript([{text:"A Camera"},{text:"Sound"}],"camera").length,1);
});
