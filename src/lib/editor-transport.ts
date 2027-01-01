import {evaluateSpeedCurve,type SpeedCurvePreset} from "./types";
/** Pure transport helpers: selection is never a substitute for sequence time. */
export type TransportClip = {id:string;trackId:"V1"|"V2"|"V3";startTime:number;trimStart:number;trimEnd:number;duration:number;speed:number;speedCurve?:SpeedCurvePreset;reversed?:boolean;disabled?:boolean;matteColor?:string;url?:string};
export function transportLength(c:TransportClip) {
  return Math.max(.1, ((c.trimEnd>c.trimStart?c.trimEnd:c.duration||5)-c.trimStart)/Math.max(.1,c.speed||1));
}
export function clipAtTime<T extends TransportClip>(clips:readonly T[],time:number):T|undefined {
  // V1 drives the source audio clock; upper tracks composite independently.
  for(const track of ["V1","V3","V2"] as const){
    let hit:T|undefined;
    for(const c of clips) if(!c.disabled&&c.trackId===track&&time>=c.startTime&&time<c.startTime+transportLength(c)&&(!hit||c.startTime>=hit.startTime))hit=c;
    if(hit)return hit;
  }
}
const CURVE_STEPS=512;
const curves=new Map<SpeedCurvePreset,{samples:number[];mean:number}>();
function curveTable(preset:SpeedCurvePreset){
 let table=curves.get(preset);if(table)return table;
 const samples=[0];for(let i=0;i<CURVE_STEPS;i++)samples.push(samples[i]+evaluateSpeedCurve(preset,(i+.5)/CURVE_STEPS));
 const sum=samples[CURVE_STEPS];table={samples:samples.map(n=>n/sum),mean:sum/CURVE_STEPS};curves.set(preset,table);return table;
}
export function mappedSourceProgress(preset:SpeedCurvePreset|undefined,progress:number){
 const p=Math.max(0,Math.min(1,progress));if(!preset||preset==="normal"||p===1)return p;
 const {samples}=curveTable(preset),index=Math.floor(p*CURVE_STEPS),frac=p*CURVE_STEPS-index;
 return samples[index]+(samples[index+1]-samples[index])*frac;
}
export function mappedTimelineProgress(preset:SpeedCurvePreset|undefined,sourceProgress:number){
 const p=Math.max(0,Math.min(1,sourceProgress));if(!preset||preset==="normal"||p===1)return p;
 const {samples}=curveTable(preset);let lo=0,hi=CURVE_STEPS;
 while(hi-lo>1){const mid=(hi+lo)>>1;if(samples[mid]<=p)lo=mid;else hi=mid;}
 return (lo+(p-samples[lo])/(samples[hi]-samples[lo]))/CURVE_STEPS;
}
export function normalizedCurveRate(preset:SpeedCurvePreset|undefined,progress:number){
 if(!preset||preset==="normal")return 1;
 return evaluateSpeedCurve(preset,progress)/curveTable(preset).mean;
}
export function sourceTimeAt(c:TransportClip,time:number) {
 const end=c.trimEnd>c.trimStart?c.trimEnd:c.duration||c.trimStart+5;
 const progress=mappedSourceProgress(c.speedCurve,(time-c.startTime)/transportLength(c));
 return c.reversed?end-(end-c.trimStart)*progress:c.trimStart+(end-c.trimStart)*progress;
}
export function timelineTimeAtSource(c:TransportClip,source:number){
 const end=c.trimEnd>c.trimStart?c.trimEnd:c.duration||c.trimStart+5;
 const progress=(c.reversed?end-source:source-c.trimStart)/Math.max(.001,end-c.trimStart);
 return c.startTime+mappedTimelineProgress(c.speedCurve,progress)*transportLength(c);
}
export function nearbyDeck<T extends TransportClip>(clips:readonly T[],selected:T|null):T[] {
  const out:T[]=[];
  const add=(c:T|undefined|null)=>{if(c&&!c.disabled&&!c.matteColor&&c.url&&!out.some(v=>v.id===c.id)&&out.length<3)out.push(c);};
  add(selected);
  if(!selected)return out;
  const ordered=clips.filter(c=>c.trackId===selected.trackId&&!c.disabled).sort((a,b)=>a.startTime-b.startTime);
  const i=ordered.findIndex(c=>c.id===selected.id);
  if(i>=0){add(ordered[i+1]);add(ordered[i-1]);}
  return out;
}
export function timelinePanelHeight(viewportHeight:number,ratio=.43) {
  return Math.round(Math.max(150,Math.min(640,viewportHeight-175,viewportHeight*ratio)));
}
export function transportLoopBounds(duration:number,loop:boolean,range:{start:number;end:number}|null) {
  if(loop&&range&&range.start>=0&&range.end>range.start&&range.start<duration)return {start:range.start,end:Math.min(duration,range.end)};
  return {start:0,end:duration};
}

/** One enabled layer per track, in bottom-to-top compositing order. */
export function activeVideoLayers<T extends TransportClip>(clips:readonly T[],time:number):T[]{
 return (["V1","V2","V3"] as const).flatMap(track=>{
  let hit:T|undefined;
  for(const c of clips)if(!c.disabled&&c.trackId===track&&time>=c.startTime&&time<c.startTime+transportLength(c)&&(!hit||c.startTime>=hit.startTime))hit=c;
  return hit?[hit]:[];
 });
}
export function frameTime(seconds:number,fps:number){
 if(!Number.isFinite(seconds)||!Number.isFinite(fps)||fps<=0)return 0;
 return Math.round(Math.max(0,seconds)*fps)/fps;
}
