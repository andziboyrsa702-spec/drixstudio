/** Deterministic editorial tools, not claims of semantic understanding. */
export type ReviewNote={id:string;time:number;text:string;author:string;resolved:boolean};
export function audioEnvelope(samples:Float32Array,sampleRate:number,hz=20):number[]{
 const stride=Math.max(1,Math.round(sampleRate/hz));const output:number[]=[];
 for(let i=0;i<samples.length;i+=stride){let sum=0,n=0;for(let j=i;j<Math.min(samples.length,i+stride);j+=4){sum+=samples[j]*samples[j];n++;}output.push(Math.log1p(100*Math.sqrt(sum/Math.max(1,n))));}
 return output;
}
/** Return start offset for the second recording relative to the first, using loudness correlation.
 * A positive offset means the second recording starts later. Reject ambiguous/repetitive sources. */
export function estimateAngleOffset(reference:number[],target:number[],hz=20,maxOffset=15){
 if(reference.length<hz*4||target.length<hz*4)return null;
 const candidates:{lag:number;score:number}[]=[];
 for(let lag=-Math.round(maxOffset*hz);lag<=Math.round(maxOffset*hz);lag++){
  let n=0,sx=0,sy=0,xx=0,yy=0,xy=0;const from=Math.max(0,lag),to=Math.min(reference.length,target.length+lag);
  if(to-from<hz*4)continue;
  for(let i=from;i<to;i++){const x=reference[i],y=target[i-lag];n++;sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y;}
  const vx=xx-sx*sx/n,vy=yy-sy*sy/n;if(vx<=1e-8||vy<=1e-8)continue;
  candidates.push({lag,score:(xy-sx*sy/n)/Math.sqrt(vx*vy)});
 }
 candidates.sort((a,b)=>b.score-a.score);
 const best=candidates[0];if(!best)return null;
 const alternate=candidates.find(c=>Math.abs(c.lag-best.lag)>Math.round(hz*.4));
 if(best.score<.65||best.score-(alternate?.score??0)<.07)return null;
 return {offsetSec:best.lag/hz,correlation:best.score};
}
export function suggestGradeMatch(ref:{meanLuma:number;contrast:number},target:{meanLuma:number;contrast:number}){
 const clamp=(n:number)=>Math.max(-35,Math.min(35,Math.round(n)));
 return {exposure:clamp((ref.meanLuma-target.meanLuma)*100),contrast:clamp((ref.contrast-target.contrast)*150)};
}
export type PilotAction={kind:"seek"|"marker"|"split";time:number}|{kind:"review"};
export function planEditorCommand(text:string,duration:number):PilotAction|null{
 const q=text.trim().toLowerCase();
 if(q==="review export")return {kind:"review"};
 const m=q.match(/^(seek|marker|split)(?: at)?\s+(\d+(?:\.\d+)?)\s*(?:s|sec|seconds)?$/);
 if(!m)return null;const time=Number(m[2]);if(!Number.isFinite(time)||time<0||time>duration)return null;
 return {kind:m[1] as "seek"|"marker"|"split",time};
}
export function searchTranscript<T extends {text:string}>(cues:T[],query:string):T[]{
 const q=query.trim().toLocaleLowerCase();return q?cues.filter(c=>c.text.toLocaleLowerCase().includes(q)):cues;
}
