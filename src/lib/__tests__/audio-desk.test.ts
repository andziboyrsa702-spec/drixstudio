import assert from "node:assert/strict";
import test from "node:test";
import { attenuate, spectrogram, repairOverloads, onsets } from "../audio-repair.ts";
import { busPath, scheduleEnvelope, scheduleTrackAutomation, valueAtAutomation, writeGesture } from "../audio-timeline.ts";
import { broadcastWave, encodeAiff, speakers, type Layout } from "../audio-delivery.ts";
import { alignPackets } from "../audio-recording-math.ts";

function events() {
  const log:number[][]=[];
  const param={
    setValueAtTime:(v:number,t:number)=>log.push([0,v,t]),
    linearRampToValueAtTime:(v:number,t:number)=>log.push([1,v,t]),
    cancelScheduledValues:()=>{}
  } as unknown as AudioParam;
  return {log,param};
}
test("Automation preserves fallback before first point and steps on the clock",()=>{
  const points=[{time:1,value:0,curve:"step" as const},{time:3,value:1}];
  const {param,log}=events();
  scheduleTrackAutomation(param,points,0,5,.8,0,1);
  assert.deepEqual(log,[[0,.8,5],[0,0,6],[0,1,8]]);
  assert.equal(valueAtAutomation(points,2.9,.8),0);
  assert.equal(valueAtAutomation(points,3,.8),1);
});
test("Smooth ramps resume at the interpolated value without scheduling past events",()=>{
  const points=[{time:0,value:0,curve:"smooth" as const},{time:4,value:1}];
  const {param,log}=events();
  scheduleTrackAutomation(param,points,1,0,.8,0,1);
  assert.equal(log[0][1],.15625);
  assert.deepEqual(log.at(-1),[1,1,3]);
  assert.ok(log.every((e,i)=>!i||e[2]>log[i-1][2]));
});
test("Seek into fade out starts partway down and finishes exactly at clip end",()=>{
  const {param,log}=events();
  scheduleEnvelope(param,{trimStart:3,trimEnd:13,clipGainDb:0,fadeInSec:0,fadeOutSec:2,crossfadeSec:0},4,9);
  assert.deepEqual(log,[[0,.5,4],[1,0,5]]);
});
test("Touch returns to original curve and latch holds until stop",()=>{
  const gesture=[{time:1,value:.1},{time:2,value:.5}];
  assert.equal(valueAtAutomation(writeGesture([],gesture,"touch",1,4),3,1),1);
  assert.equal(valueAtAutomation(writeGesture([],gesture,"latch",1,4),3,1),.5);
});
test("Parent groups propagate mute and gain, feedback is silenced",()=>{
  const buses={a:{gain:.8,muted:false,parent:"b"},b:{gain:.5,muted:false,parent:"master"}};
  assert.equal(busPath(buses,"a").gain,.4);
  buses.b.muted=true;assert.equal(busPath(buses,"a").gain,0);
  buses.b.parent="a";assert.ok(busPath(buses,"a").invalid);
});
test("Missing capture frames preserve timeline with silence",()=>{
  const packet={frame:5,left:Float32Array.of(.2,.5),right:Float32Array.of(.3,.6)};
  const a=alignPackets([packet,{...packet,frame:9}],6,11);
  assert.deepEqual(a.left,Float32Array.of(.5,0,0,.2,.5));
  assert.equal(a.missing,2);
});
test("Spectral cut rejects selected tone and preserves distant tone, source and endpoints",()=>{
  const rate=48000;
  const tone=(i:number,hz:number)=>Math.sin(2*Math.PI*i*hz/rate);
  const input=Float32Array.from({length:rate},(_,i)=>.25*(tone(i,750)+tone(i,3000)));
  const original=input.slice();
  const output=attenuate(input,rate,{low:600,high:900,db:-60});
  const amplitude=(hz:number)=>output.reduce((sum,v,i)=>sum+v*tone(i,hz),0)*2/rate;
  assert.ok(amplitude(750)<.01);
  assert.ok(Math.abs(amplitude(3000)-.25)<.001);
  assert.deepEqual(input,original);
  assert.equal(output.at(-1),original.at(-1));
  assert.throws(()=>attenuate(input,rate,{low:100,high:25000,db:-1}));
  assert.ok(spectrogram([input],10,20).some(v=>v>0));
});
test("Overlap-add at unity gain reconstructs short and non-aligned regions",()=>{
  for(const n of [1,61,2519]){
    const input=Float32Array.from({length:n},(_,i)=>Math.sin(i/7));
    const out=attenuate(input,48000,{low:0,high:24000,db:0});
    assert.ok(out.every((v,i)=>Math.abs(v-input[i])<1e-6));
  }
});
test("Attack detection and short overload repair keep sample count",()=>{
  const input=new Float32Array(8000);
  input.fill(.5,800,1200);
  assert.deepEqual(onsets([input],8000),[.1]);
  const overload=Float32Array.of(.6,.95,1,1,.95,.6);
  const repaired=repairOverloads(overload,48000);
  assert.equal(repaired.length,6);assert.ok(repaired[2]>1);
});
test("Broadcast WAV sizes, channel masks, subformat and interleaving",async()=>{
  for(const layout of Object.keys(speakers) as Layout[]){
    const channels=speakers[layout].map((_,i)=>Float32Array.of(i*.0625,0));
    const blob=broadcastWave(channels,48000,32,"QA",layout);
    const view=new DataView(await blob.arrayBuffer());
    assert.equal(view.getUint32(4,true)+8,view.byteLength);
    assert.equal(view.getUint16(20,true),65534);
    assert.equal(view.getUint16(22,true),channels.length);
    assert.equal(view.getUint32(40,true).toString(2).replaceAll("0","").length,channels.length);
    assert.equal(view.getUint32(44,true),3);
    assert.equal(view.getUint32(674,true),channels.length*8);
    assert.equal(view.getFloat32(682,true),.0625);
  }
});
test("AIFF exports signed big endian PCM with valid 80-bit sample rate",()=>{
  const v=new DataView(encodeAiff([Float32Array.of(-1,1)],48000,16));
  assert.equal(v.getUint32(4),50);
  assert.equal(v.getUint16(28),16398);
  assert.equal(v.getUint32(30),0xbb800000);
  assert.equal(v.getInt16(54),-32768);
  assert.equal(v.getInt16(56),32767);
});

import { stretchRegion, voiceContour } from "../audio-repair.ts";
test("Elastic edits keep duration, channels and monophonic pitch",()=>{
  const rate=24000;
  const tone=Float32Array.from({length:rate},(_,i)=>.3*Math.sin(2*Math.PI*i*200/rate));
  for(const ratio of [.6,1.25,2]) {
    const [left,right]=stretchRegion([tone,tone.map(v=>-v)],rate,ratio);
    assert.equal(left.length,Math.round(rate*ratio));
    assert.ok(left.every((v,i)=>v===-right[i]));
    assert.equal(left[0],tone[0]);
    assert.equal(left.at(-1),tone.at(-1));
    const contour=voiceContour(left,rate);
    assert.ok(contour.filter(p=>Math.abs(p.hz-200)<6).length>contour.length*.8);
  }
  assert.throws(()=>stretchRegion([tone],rate,3));
  assert.equal(voiceContour(new Float32Array(rate),rate).length,0);
});

import { compRegion } from "../audio-timeline.ts";
import { defaultKeys,isKeyMap } from "../audio-shortcuts.ts";
test("Comp replacement leaves unrelated samples intact and fades both edges",()=>{
  const dest=new Float32Array(15).fill(.5);
  compRegion(dest,new Float32Array(15).fill(1),2,13,2);
  assert.deepEqual([...dest],[.5,.5,.5,.75,1,1,1,1,1,1,1,.75,.5,.5,.5]);
  assert.throws(()=>compRegion(dest,dest,15,20,2));
});
test("Shortcut maps require unique single-letter bindings",()=>{
  assert.ok(isKeyMap(defaultKeys));
  assert.ok(isKeyMap({...defaultKeys,s:"x"}));
  assert.ok(!isKeyMap({...defaultKeys,s:"r"}));
  assert.ok(!isKeyMap({...defaultKeys,s:""}));
});

import { interpolatedPeak } from "../audio-repair.ts";
test("Offline peak screen resolves a quarter-rate sine crest between samples",()=>{
  const input=Float32Array.from({length:4800},(_,i)=>Math.sin(Math.PI/2*(i+.5))*Math.min(1,i/200,(4799-i)/200));
  assert.ok(Math.abs(interpolatedPeak([input]))<.01);
  assert.equal(interpolatedPeak([new Float32Array(64)]),-120);
});
