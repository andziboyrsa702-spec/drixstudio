import type { TranscriptSegment } from "./shorts-engine.ts";
import type { FaceTrackKeyframe } from "./shorts-editorial-engine.ts";
export type EditRange={start:number;end:number};
export type BrollPlacement={assetId:string;start:number;duration:number;sourceStart:number};
export type ShortsProductionConfig={keyframes:FaceTrackKeyframe[];keepRanges:EditRange[];broll:BrollPlacement[];karaoke:"off"|"yellow"|"red"|"bold"|"underline"|"clean";antiScroll?:"off"|"subtle"|"hyper";splitWave?:boolean;denoise?:boolean;duckMusic?:boolean;loopEnd?:boolean};
const num=(x:unknown,d:number,min:number,max:number)=>typeof x==="number"&&Number.isFinite(x)?Math.max(min,Math.min(max,x)):d;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"?x as Record<string,unknown>:{};
export function normalizeProduction(value:unknown,duration:number):ShortsProductionConfig {
 const s=obj(value),d=Math.max(0,Math.min(180,duration));
 const keyframes=(Array.isArray(s.keyframes)?s.keyframes:[]).slice(0,48).map(obj).filter(f=>typeof f.timeSec==="number"&&Number.isFinite(f.timeSec)&&f.timeSec>=0&&f.timeSec<=d).map(f=>({timeSec:num(f.timeSec,0,0,d),cx:num(f.cx,.5,.05,.95),cy:num(f.cy,.42,.05,.95),zoom:num(f.zoom,120,100,250),source:f.source==="detected"?"detected" as const:"manual" as const})).sort((a,b)=>a.timeSec-b.timeSec).filter((f,i,a)=>i===0||f.timeSec-a[i-1].timeSec>=.04);
 const keepRanges=(Array.isArray(s.keepRanges)?s.keepRanges:[]).slice(0,40).map(obj).map(r=>({start:num(r.start,0,0,d),end:num(r.end,0,0,d)})).filter(r=>r.end-r.start>=.22).sort((a,b)=>a.start-b.start).reduce<EditRange[]>((a,r)=>{const last=a.at(-1);if(last&&r.start<=last.end){last.end=Math.max(last.end,r.end);}else a.push(r);return a;},[]);
 const broll=(Array.isArray(s.broll)?s.broll:[]).slice(0,12).map(obj).filter(r=>typeof r.assetId==="string"&&uuid.test(r.assetId)).map(r=>({assetId:String(r.assetId),start:num(r.start,0,0,d),duration:num(r.duration,2,.25,8),sourceStart:num(r.sourceStart,0,0,86400)})).filter(r=>r.start+r.duration<=d+.001);
 return {keyframes,keepRanges,broll,karaoke:["off","yellow","red","bold","underline","clean"].includes(String(s.karaoke))?s.karaoke as ShortsProductionConfig["karaoke"]:"yellow",antiScroll:s.antiScroll==="hyper"?"hyper":s.antiScroll==="subtle"?"subtle":"off",splitWave:s.splitWave===true,denoise:s.denoise===true,duckMusic:s.duckMusic!==false,loopEnd:s.loopEnd===true};
}
export function planSilenceCuts(captions:TranscriptSegment[],duration:number,gap=.65,pad=.14):EditRange[]{
 const ranges=captions.filter(c=>Number.isFinite(c.start)&&Number.isFinite(c.end)&&c.end>c.start).map(c=>({start:Math.max(0,c.start-pad),end:Math.min(duration,c.end+pad)})).filter(c=>c.end>c.start).sort((a,b)=>a.start-b.start);
 const merged:EditRange[]=[];for(const r of ranges){const last=merged.at(-1);if(last&&r.start-last.end<gap)last.end=Math.max(r.end,last.end);else merged.push({...r});}
 if(!merged.length||merged.length>40)return [];return merged.filter(r=>r.end-r.start>=.22);
}
export function remapCaptions(captions:TranscriptSegment[],ranges:EditRange[],speed=1):TranscriptSegment[]{
 let offset=0;const result:TranscriptSegment[]=[];
 for(let i=0;i<ranges.length;i++){const r=ranges[i];for(const cue of captions){const a=Math.max(r.start,cue.start),b=Math.min(r.end,cue.end);if(b<=a)continue;
 const words=cue.words?.filter(w=>typeof w.word==="string"&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.end>a&&w.start<b).map(w=>({...w,start:offset+(Math.max(a,w.start)-r.start)/speed,end:offset+(Math.min(b,w.end)-r.start)/speed})).filter(w=>w.end>w.start);
 result.push({...cue,text:words?.length&&(a>cue.start||b<cue.end)?words.map(w=>w.word).join(" "):cue.text,id:cue.id+"-"+i,start:offset+(a-r.start)/speed,end:offset+(b-r.start)/speed,words});}offset+=(r.end-r.start)/speed;}
 return result.sort((a,b)=>a.start-b.start);
}
export function clipRanges(config:ShortsProductionConfig,duration:number):EditRange[]{return config.keepRanges.length?config.keepRanges:[{start:0,end:duration}];}
export function sourceToEditedTime(t:number,ranges:EditRange[],speed=1){let elapsed=0;for(const r of ranges){if(t<r.start)return null;if(t<=r.end)return elapsed+(t-r.start)/speed;elapsed+=(r.end-r.start)/speed;}return null;}
export function topicChapters(cues:TranscriptSegment[],window=90){
 const sorted=[...cues].filter(c=>Number.isFinite(c.start)&&c.end>c.start).sort((a,b)=>a.start-b.start);const out:{start:number;end:number;title:string;text:string}[]=[];
 for(const c of sorted){let last=out.at(-1);if(!last||c.start-last.start>=window||c.start-last.end>12){last={start:c.start,end:c.end,title:c.text.split(/\s+/).slice(0,8).join(" ").slice(0,90),text:""};out.push(last);}last.end=Math.max(last.end,c.end);last.text=(last.text+" "+c.text).slice(0,500);}
 return out.slice(0,100);
}
export function suggestBroll(captions:TranscriptSegment[],assets:{id:string;name:string;durationSec:number}[],duration:number):BrollPlacement[]{
 const tokenize=(x:string)=>new Set(x.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=4));const result:BrollPlacement[]=[];
 for(const c of captions){if(result.length>=6)break;const words=tokenize(c.text);const best=assets.map(a=>({a,score:[...tokenize(a.name)].filter(w=>words.has(w)).length})).filter(x=>x.score>0&&x.a.durationSec>=1).sort((a,b)=>b.score-a.score)[0];const start=Math.max(0,c.start),length=Math.min(3,c.end-start,duration-start,best?.a.durationSec??0);if(best&&length>=1&&!result.some(r=>r.start+r.duration>start&&r.start<start+length))result.push({assetId:best.a.id,start,duration:length,sourceStart:0});}
 return result;
}
export type PerformanceRow={title:string;views:number;averageWatchSeconds:number;durationSeconds:number;retention:number};
export function parsePerformanceCsv(csv:string):PerformanceRow[]{
 const lines=csv.trim().split(/\r?\n/);if(lines[0]?.trim().toLowerCase()!=="title,views,average_watch_seconds,duration_seconds")throw Error("Expected title,views,average_watch_seconds,duration_seconds");
 return lines.slice(1,501).filter(Boolean).map((line,i)=>{const [title,v,w,d,...rest]=line.split(",");const views=Number(v),averageWatchSeconds=Number(w),durationSeconds=Number(d);if(rest.length||!title||![views,averageWatchSeconds,durationSeconds].every(Number.isFinite)||views<0||averageWatchSeconds<0||durationSeconds<=0)throw Error("Invalid analytics row "+(i+2));return {title,views,averageWatchSeconds,durationSeconds,retention:Math.round(averageWatchSeconds/durationSeconds*100)};}).sort((a,b)=>b.retention-a.retention);
}
