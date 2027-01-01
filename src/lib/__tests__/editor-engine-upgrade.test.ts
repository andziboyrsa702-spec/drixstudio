import test from "node:test";
import assert from "node:assert/strict";
import {sampleLevels} from "../editor-monitor-audio.ts";
import {activeVideoLayers,frameTime,sourceTimeAt} from "../editor-transport.ts";
test("stereo meter reports measured sample peak/RMS and clips",()=>{
 assert.ok(Math.abs(sampleLevels([.5,-.5]).peak+6.0206)<.001);
 assert.ok(Math.abs(sampleLevels([1,0]).rms+3.0103)<.001);
 assert.equal(sampleLevels([0,0]).peak,-90);
 assert.ok(sampleLevels([1.2]).peak>0);
});
test("layer ordering, reverse timing and frame-grid seeking preserve absolute positions",()=>{
 const base={id:"a",trackId:"V1" as const,startTime:2,trimStart:3,trimEnd:7,duration:10,speed:2};
 const upper={...base,id:"b",trackId:"V3" as const,startTime:3,reversed:true};
 assert.deepEqual(activeVideoLayers([upper,base],3).map(c=>c.id),["a","b"]);
 assert.deepEqual(activeVideoLayers([base,upper],4).map(c=>c.id),["b"]);
 assert.equal(sourceTimeAt(upper,3.5),6);
 assert.equal(frameTime(1.019,25),1);
 assert.equal(frameTime(1.021,25),1.04);
});
