import {test} from "node:test";
import assert from "node:assert/strict";
import {clipAtTime,nearbyDeck,sourceTimeAt,timelinePanelHeight,transportLength,transportLoopBounds,type TransportClip} from "../editor-transport.ts";
const clip=(id:string,startTime:number,extra:Partial<TransportClip>={}):TransportClip=>({id,trackId:"V1",startTime,trimStart:2,trimEnd:6,duration:10,speed:1,url:"/test.webm",...extra});
test("transport follows absolute timeline through gaps and ignores disabled clips",()=>{
 const a=clip("a",1),b=clip("b",7),disabled=clip("off",5,{disabled:true}),overlay=clip("over",2,{trackId:"V3"});
 assert.equal(clipAtTime([a,b,disabled,overlay],0),undefined);
 assert.equal(clipAtTime([a,b,disabled,overlay],2)?.id,"a");
 assert.equal(clipAtTime([a,b,disabled,overlay],5)?.id,"over");
 assert.equal(clipAtTime([a,b,disabled,overlay],6),undefined);
 assert.equal(clipAtTime([a,b,disabled,overlay],7)?.id,"b");
 assert.equal(clipAtTime([a,b],11),undefined);
});
test("trim, reverse and rate map project seconds to bounded source seconds",()=>{
 const a=clip("a",3,{speed:2});
 assert.equal(transportLength(a),2);
 assert.equal(sourceTimeAt(a,4),4);
 assert.equal(sourceTimeAt(a,99),6);
 assert.equal(sourceTimeAt({...a,reversed:true},3),6);
 assert.equal(sourceTimeAt({...a,reversed:true},4.5),3);
 assert.equal(sourceTimeAt({...a,reversed:true},99),2);
});
test("decoder deck is bounded and follows adjacent cuts on a long timeline",()=>{
 const clips=Array.from({length:50},(_,i)=>clip(String(i),i*4));
 assert.deepEqual(nearbyDeck(clips,clips[40]).map(c=>c.id),["40","41","39"]);
 assert.deepEqual(nearbyDeck(clips,clips[0]).map(c=>c.id),["0","1"]);
 assert.equal(nearbyDeck(clips,null).length,0);
});
test("workspace and loop bounds preserve preview room and valid loop ranges",()=>{
 for(const height of [600,768,1080,1440]){const panel=timelinePanelHeight(height,.78);assert(panel>=150&&panel<=640&&height-panel>=175);}
 assert.deepEqual(transportLoopBounds(10,true,{start:2,end:15}),{start:2,end:10});
 assert.deepEqual(transportLoopBounds(10,false,{start:2,end:8}),{start:0,end:10});
 assert.deepEqual(transportLoopBounds(10,true,{start:9,end:1}),{start:0,end:10});
});
