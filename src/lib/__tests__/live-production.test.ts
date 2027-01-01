import test from "node:test";
import assert from "node:assert/strict";
import {evaluateCamera,bestCamera,guardianDecision,dueCues,validateCues,normalizeLayer,keyGreen} from "../live-production.ts";
import {resolveBroadcastEncoderProfile,ADAPTIVE_BROADCAST_LADDER} from "../live-broadcast-engine.ts";
import {remoteRoleAllows} from "../live-remote-store.ts";
test("guardian detects stalled decoded frames and selects only a healthy backup",()=>{
 const a=evaluateCamera(undefined,0,true,5,0,.5,.2);
 const frozen=evaluateCamera(a,0,true,5,4000,.5,0);
 const backup=evaluateCamera(undefined,1,true,10,4000,.5,.3);
 assert.equal(frozen.frozen,true);assert.equal(guardianDecision("cam1",[frozen,backup],"cam2"),"cam2");
 assert.equal(guardianDecision("cam1",[frozen],"cam2"),"slate");
 assert.equal(guardianDecision("cam1",[backup],"cam2"),null);
 assert.equal(bestCamera([frozen,backup],0),1);
 assert.equal(evaluateCamera(frozen,0,true,6,5000,.5,.2).frozen,false);
});
test("cue data is bounded, ordered and executed exactly once",()=>{
 const cues=validateCues([{id:"b",at:10,scene:"cam2"},{id:"a",at:0,scene:"cam1"}]);
 assert.deepEqual(dueCues(cues,new Set(),11).map(x=>x.id),["a","b"]);
 assert.deepEqual(dueCues(cues,new Set(["a"]),1),[]);
 assert.throws(()=>validateCues([{at:-1,scene:"cam1"}]));
 assert.throws(()=>validateCues([{id:"a",at:1,scene:"cam1"},{id:"a",at:2,scene:"cam2"}]));
});
test("layer bounds and green key do not remove foreground red",()=>{
 assert.deepEqual(normalizeLayer({slot:9,x:1,y:-1,w:.4,h:1,key:true}),{slot:5,x:.6,y:0,w:.4,h:1,key:true});
 const pixels=new Uint8ClampedArray([0,255,0,255,255,0,0,255]);keyGreen(pixels);
 assert.equal(pixels[3],0);assert.equal(pixels[7],255);
});
test("4K is opt-in and remote roles restrict actions",()=>{
 assert.equal(resolveBroadcastEncoderProfile("uhd-2160p30").width,3840);
 assert.equal(ADAPTIVE_BROADCAST_LADDER.includes("uhd-2160p30"),false);
 assert.equal(remoteRoleAllows("observer","cut"),false);
 assert.equal(remoteRoleAllows("director","cut"),true);
 assert.equal(remoteRoleAllows("director","mute-master"),false);
 assert.equal(remoteRoleAllows("audio","set-gain"),true);
 assert.equal(remoteRoleAllows("audio","take"),false);
});
