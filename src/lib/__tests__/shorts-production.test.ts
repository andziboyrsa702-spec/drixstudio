import test from "node:test";
import assert from "node:assert/strict";
import {normalizeProduction,planSilenceCuts,remapCaptions,sourceToEditedTime,topicChapters,suggestBroll,parsePerformanceCsv} from "../shorts-production.ts";
import {shortsTimeline} from "../shorts-render-plan.ts";
const cues=[{id:"a",start:1,end:3,speaker:"",text:"Camera setup",words:[{word:"Camera",start:1,end:2},{word:"setup",start:2,end:3}]},{id:"b",start:5,end:7,speaker:"",text:"Audio recording"}];
const main="11111111-1111-4111-8111-111111111111",broll="22222222-2222-4222-8222-222222222222",logo="33333333-3333-4333-8333-333333333333",music="44444444-4444-4444-8444-444444444444";
test("silence edits preserve speech and remap word and cue timing for playback speed",()=>{
 const ranges=planSilenceCuts(cues,8,.6,0);assert.deepEqual(ranges,[{start:1,end:3},{start:5,end:7}]);
 const out=remapCaptions(cues,ranges,2);assert.equal(out[1].start,1);assert.equal(out[1].end,2);assert.equal(out[0].words?.[0].end,.5);
 assert.equal(sourceToEditedTime(4,ranges,1),null);assert.equal(sourceToEditedTime(6,ranges,1),3);
});
test("production settings bound malformed ranges, deduplicate keyframes and validate cutaways",()=>{
 const p=normalizeProduction({keyframes:[{timeSec:0,cx:99,cy:-3,zoom:999},{timeSec:.01,cx:.5},{timeSec:999}],keepRanges:[{start:1,end:4},{start:3,end:6}],broll:[{assetId:"bad",start:0,duration:2}]},10);
 assert.equal(p.keyframes.length,1);assert.equal(p.keyframes[0].zoom,250);assert.equal(p.keyframes[0].cx,.95);assert.deepEqual(p.keepRanges,[{start:1,end:6}]);assert.equal(p.broll.length,0);
});
test("single and batch timeline plan includes tracks, captions, aspect, branding, mute B-roll",()=>{
 const clip={source_asset_id:main,start_seconds:10,end_seconds:18,aspect_ratio:"4:5",hook_text:"",caption_segments:cues,reframe_config:{speed:1,logoAssetId:logo,musicAssetId:music,production:{keepRanges:[{start:1,end:3},{start:5,end:7}],keyframes:[{timeSec:0,cx:.4,cy:.5,zoom:120},{timeSec:7,cx:.6,cy:.4,zoom:140}],broll:[{assetId:broll,start:1.1,duration:1,sourceStart:0}],karaoke:"red"}}};
 const assets=[{id:main,media_type:"video",duration_ms:20000},{id:broll,media_type:"video",duration_ms:5000},{id:logo,media_type:"image"},{id:music,media_type:"audio"}];
 const {timeline,editedDuration}=shortsTimeline(clip,assets);assert.equal(editedDuration,4);assert.equal(timeline.length,3);assert.equal(timeline[1].startTime,2);assert.equal(timeline[2].trackId,"V2");assert.equal(timeline[2].audio.muted,true);assert.equal(timeline[0].sequenceMeta.overlays.length,1);assert.equal(timeline[0].sequenceMeta.musicTracks.length,1);assert.equal(timeline[0].sequenceMeta.captionStyle.karaoke,"red");assert.equal(timeline[0].sequenceMeta.aspectRatio,"4:5");assert.ok(timeline[0].transform.keyframes.length>=2);assert.throws(()=>shortsTimeline(clip,assets.filter(a=>a.id!==broll)));
});
test("topic chapters and footage suggestions are derived from supplied material",()=>{
 assert.equal(topicChapters(cues).length,1);assert.deepEqual(suggestBroll(cues,[{id:broll,name:"camera.mp4",durationSec:6}],8),[{assetId:broll,start:1,duration:2,sourceStart:0}]);
 assert.equal(parsePerformanceCsv("title,views,average_watch_seconds,duration_seconds\nClip,100,15,20")[0].retention,75);
 assert.throws(()=>parsePerformanceCsv("title,views,average_watch_seconds,duration_seconds\nClip,100,15,0"));
});
