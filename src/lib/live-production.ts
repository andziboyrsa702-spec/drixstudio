export const productionScenes = ["cam1","cam2","cam3","cam4","cam5","cam6","net","split2","quad4","screen_pip","slate"] as const;
export type ProductionScene = typeof productionScenes[number];
export type CameraHealth = {slot:number;ready:boolean;frames:number;lastFrame:number;frozen:boolean;brightness:number;motion:number};
export type Cue = {id:string;at:number;scene:ProductionScene;caption:string;title:string;subtitle:string};
export type Layer = {slot:number;x:number;y:number;w:number;h:number;key:boolean};
export type ProductionIncident = {id:string;at:number;kind:string;message:string;ack:boolean};

export function evaluateCamera(previous:CameraHealth|undefined,slot:number,ready:boolean,frames:number,now:number,brightness:number,motion:number):CameraHealth {
  const lastFrame=!previous || !ready || !previous.ready || frames!==previous.frames ? now : previous.lastFrame;
  return {slot,ready,frames,lastFrame,frozen:ready && now-lastFrame>=3500,brightness,motion};
}
export function bestCamera(health:CameraHealth[],current:number,excluded:number[]=[]):number|null {
  const list=health.filter(h=>h.ready && !h.frozen && !excluded.includes(h.slot) && h.slot!==current);
  list.sort((a,b)=>(b.brightness>.06 && b.brightness<.96?1:0)-(a.brightness>.06 && a.brightness<.96?1:0)
    || b.motion-a.motion || a.slot-b.slot);
  return list[0]?.slot??null;
}
export function guardianDecision(scene:ProductionScene,health:CameraHealth[],backup:ProductionScene) {
  if(!/^cam[1-6]$/.test(scene)) return null;
  const current=health.find(h=>h.slot===Number(scene.slice(3))-1);
  if(!current || (current.ready&&!current.frozen))return null;
  if(/^cam[1-6]$/.test(backup)) {
    const h=health.find(h=>h.slot===Number(backup.slice(3))-1);
    if(h?.ready&&!h.frozen && backup!==scene) return backup;
  }
  return "slate";
}
export function dueCues(cues:Cue[],executed:Set<string>,elapsed:number):Cue[] {
  return cues.filter(c=>!executed.has(c.id)&&Number.isFinite(c.at)&&c.at>=0&&c.at<=elapsed)
    .sort((a,b)=>a.at-b.at);
}
export function validateCues(value:unknown):Cue[] {
  if(!Array.isArray(value)||value.length>250)throw Error("Expected up to 250 cues.");
  const ids=new Set<string>();
  return value.map((c,i)=>{
    if(!c||typeof c!=="object"||!Number.isFinite(c.at)||c.at<0||c.at>86400||!productionScenes.includes(c.scene))
       throw Error("Invalid cue "+(i+1));
    const id=typeof c.id==="string"&&c.id.length<100?c.id:"cue-"+i;
    if(ids.has(id))throw Error("Duplicate cue identifier");
    ids.add(id);
    return {id,at:c.at,scene:c.scene,caption:String(c.caption??"").slice(0,300),title:String(c.title??"").slice(0,100),subtitle:String(c.subtitle??"").slice(0,140)};
  });
}
export function normalizeLayer(layer:Layer):Layer {
  const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,Number.isFinite(v)?v:min));
  const w=clamp(layer.w,.05,1),h=clamp(layer.h,.05,1);
  return {slot:Math.round(clamp(layer.slot,0,5)),x:clamp(layer.x,0,1-w),y:clamp(layer.y,0,1-h),w,h,key:!!layer.key};
}
export function keyGreen(pixels:Uint8ClampedArray,threshold=.2) {
  for(let i=0;i<pixels.length;i+=4) {
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    const excess=(g-Math.max(r,b))/255;
    if(excess>threshold) pixels[i+3]=Math.round(pixels[i+3]*Math.max(0,1-(excess-threshold)/.12));
    if(g>Math.max(r,b)) pixels[i+1]=Math.max(Math.max(r,b),g-(g-Math.max(r,b))*(1-pixels[i+3]/255));
  }
}
