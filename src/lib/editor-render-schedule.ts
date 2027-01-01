/** Sweep active half-open intervals once, rather than filtering every clip on every export frame. */
export type ScheduledInterval={index:number;startSec:number;endSec:number;clip:{trackId?:string}};
export function createRenderScheduleCursor<T extends ScheduledInterval>(schedule:readonly T[]){
 const sorted=[...schedule].sort((a,b)=>a.startSec-b.startSec||a.index-b.index);
 let next=0,last=-Infinity,active:T[]=[];
 return (time:number)=>{
  if(time<last){next=0;active=[];}
  last=time;
  active=active.filter(e=>time<e.endSec-1e-6);
  while(next<sorted.length&&sorted[next].startSec<=time+1e-6){
   const e=sorted[next++];if(time<e.endSec-1e-6)active.push(e);
  }
  return [...active].sort((a,b)=>(a.clip.trackId??"V1").localeCompare(b.clip.trackId??"V1")||a.index-b.index);
 };
}
export function throwIfRenderCancelled(signal?:AbortSignal){if(signal?.aborted)throw new DOMException("Export cancelled.","AbortError");}
