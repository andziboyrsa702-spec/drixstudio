import { COLOR_PRESETS, DEFAULT_CLIP_AUDIO, DEFAULT_COLOR_GRADE } from "./types.ts";
import { clipRanges,normalizeProduction,remapCaptions,sourceToEditedTime } from "./shorts-production.ts";
import {buildAntiScrollBeats} from "./shorts-pro-engine.ts";
import {interpolateFaceTrack} from "./shorts-editorial-engine.ts";
import type {TranscriptSegment} from "./shorts-engine.ts";
type Clip={source_asset_id:string;start_seconds:number;end_seconds:number;aspect_ratio:string;hook_text:string;reframe_config:unknown;caption_segments:unknown};
type Asset={id:string;media_type:string;duration_ms?:number|null};
const clamp=(value:unknown,defaultValue:number,min:number,max:number)=>typeof value==="number"&&Number.isFinite(value)?Math.max(min,Math.min(max,value)):defaultValue;
export function shortsTimeline(clip:Clip,assets:Asset[],sharedStyle:Record<string,unknown>={}){
 const s=clip.reframe_config&&typeof clip.reframe_config==="object"?clip.reframe_config as Record<string,unknown>:{};
 const duration=clip.end_seconds-clip.start_seconds;
 const source=assets.find(a=>a.id===clip.source_asset_id&&a.media_type==="video");
 if(!source||duration<=0||duration>180||clip.start_seconds<0||(source.duration_ms&&clip.end_seconds*1000>source.duration_ms+500))throw Error("Invalid source video or trim.");
 const production=normalizeProduction(s.production,duration),ranges=clipRanges(production,duration),speed=clamp(s.speed,1,.5,2);
 const editedDuration=ranges.reduce((sum,r)=>sum+(r.end-r.start)/speed,0);
 const style=s.captionStyle&&typeof s.captionStyle==="object"?s.captionStyle as Record<string,unknown>:{};
 const preset=String(sharedStyle.colorPreset??s.colorPreset??"Rec.709 Neutral"),grade=COLOR_PRESETS[preset]??DEFAULT_COLOR_GRADE;
 const aspect=String(sharedStyle.aspectRatio??clip.aspect_ratio);if(!["9:16","4:5","1:1","16:9"].includes(aspect))throw Error("Invalid aspect ratio.");
 const logo=typeof s.logoAssetId==="string"?s.logoAssetId:"",music=typeof s.musicAssetId==="string"?s.musicAssetId:"",dub=typeof s.dubAssetId==="string"?s.dubAssetId:"";
 for(const [id,type] of [[logo,"image"],[music,"audio"],[dub,"audio"]])if(id&&!assets.some(a=>a.id===id&&a.media_type===type))throw Error("A linked media asset is unavailable.");
 const captions=Array.isArray(clip.caption_segments)&&clip.caption_segments.length?clip.caption_segments as TranscriptSegment[]:clip.hook_text.trim()?[{id:"hook",start:0,end:Math.min(5,duration),speaker:"",text:clip.hook_text.trim()}]:[];
 const editedCaptions=remapCaptions(captions,ranges,speed);
 const meta={shortsExportVersion:1,loopEnd:production.loopEnd,splitWave:production.splitWave===true,antiScrollBeats:buildAntiScrollBeats(editedDuration,editedCaptions,production.antiScroll??"off"),aspectRatio:aspect,fps:30,resolution:"1080p",normalizeLufs:true,captions:editedCaptions,captionStyle:{fontSize:clamp(style.fontSize,22,14,48),position:["top","center","bottom"].includes(String(style.position))?style.position:"bottom",background:style.background!==false,uppercase:style.uppercase===true,karaoke:production.karaoke},overlays:logo?[{assetId:logo,startTime:0,endTime:editedDuration,x:clamp(s.logoX,84,0,100),y:clamp(s.logoY,12,0,100),scale:clamp(s.logoScale,16,5,40),opacity:clamp(s.logoOpacity,88,5,100)}]:[],musicTracks:[...(music?[{assetId:music,startTime:0,duration:editedDuration,trackId:"A2",volume:clamp(s.musicVolume,.24,0,1),duckOnSpeech:production.duckMusic!==false}]:[]),...(dub?[{assetId:dub,startTime:0,duration:editedDuration,trackId:"A3",volume:1,loop:false,voiceReplacement:true}]:[])],trackStates:{v1Visible:true,v2Visible:true,a1Muted:false,a2Muted:false,a3Muted:false}};
 let editedStart=0;
 const timeline=ranges.map(r=>{const points=production.keyframes.length?[r.start,...production.keyframes.map(f=>f.timeSec).filter(t=>t>r.start&&t<r.end),r.end].map(t=>{const f=interpolateFaceTrack(production.keyframes,t);return {timeSec:(t-r.start)/speed,cx:f.cx,cy:f.cy,zoom:f.zoom};}):[];
 const item={assetId:source.id,trackId:"V1",startTime:editedStart,trimStart:clip.start_seconds+r.start,trimEnd:clip.start_seconds+r.end,speed,transitionIn:"none",transform:{scale:clamp(s.zoom,120,100,250),x:clamp(s.panX,0,-50,50),y:0,rotation:0,opacity:100,flipH:false,keyframes:points,fill:true},chromaKey:{enabled:false},color:{...DEFAULT_COLOR_GRADE,...grade},audio:{...DEFAULT_CLIP_AUDIO,muted:!!dub,denoise:production.denoise===true},sequenceMeta:meta};editedStart+=(r.end-r.start)/speed;return item;});
 for(const b of production.broll){const a=assets.find(x=>x.id===b.assetId&&x.media_type==="video");if(!a||a.id===source.id||!a.duration_ms||b.sourceStart+b.duration>a.duration_ms/1000+.01)throw Error("B-roll asset or duration is invalid.");const start=sourceToEditedTime(b.start,ranges,speed),end=sourceToEditedTime(b.start+b.duration,ranges,speed);if(start===null||end===null||end-start<.22||Math.abs((end-start)*speed-b.duration)>.02)continue;
 timeline.push({...timeline[0],assetId:a.id,trackId:"V2",startTime:start,trimStart:b.sourceStart,trimEnd:b.sourceStart+b.duration,speed,transform:{...timeline[0].transform,scale:100,x:0,keyframes:[],fill:true},audio:{...DEFAULT_CLIP_AUDIO,muted:true,denoise:false}});}
 return {timeline,editedDuration};
}
