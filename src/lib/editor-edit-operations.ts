import {transportLength,type TransportClip} from "./editor-transport";
export type ProxyCandidate={assetId:string;sourceDuration:number};
/** Deduplicate source assets rather than metering repeated timeline instances. */
export function planProxyBatch(clips:readonly (TransportClip&{assetId:string})[],ready:ReadonlySet<string>,max=50):ProxyCandidate[]{
 const byAsset=new Map<string,ProxyCandidate>();
 for(const clip of clips){
  const assetId=clip.assetId??"";
  if(clip.disabled||clip.matteColor||!clip.url||!assetId||!Number.isFinite(clip.duration)||clip.duration<=0||clip.duration>7200||ready.has(assetId))continue;
  if(!byAsset.has(assetId)&&byAsset.size>=max)continue;
  const old=byAsset.get(assetId);
  if(!old||old.sourceDuration<clip.duration)byAsset.set(assetId,{assetId,sourceDuration:clip.duration});
 }
 return [...byAsset.values()];
}
export function intersectsRange(c:TransportClip,start:number,end:number){return !c.disabled&&c.startTime<end-1e-6&&c.startTime+transportLength(c)>start+1e-6;}
/** Remove only the selected camera interval, retain earlier/later source trims.
 * Caller rejects reverse/ramped/animated edits because their trim semantics differ. */
export function removeAngleInterval<T extends TransportClip>(clip:T,start:number,end:number,makeId:()=>string):T[]{
 const result:T[]=[];const clipEnd=clip.startTime+transportLength(clip),speed=clip.speed||1;
 if(start>clip.startTime+1e-6)result.push({...clip,id:makeId(),trimEnd:clip.trimStart+(start-clip.startTime)*speed});
 if(end<clipEnd-1e-6)result.push({...clip,id:makeId(),startTime:end,trimStart:clip.trimStart+(end-clip.startTime)*speed});
 return result;
}
