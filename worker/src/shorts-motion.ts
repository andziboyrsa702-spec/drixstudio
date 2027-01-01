type Keyframe={timeSec:number;cx:number;cy:number;zoom:number};
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function buildShortMotionFilters(keyframes:Keyframe[]|undefined,width:number,height:number,fps:number,clipOutDuration:number,scalePct:number,posX:number,posY:number):string[]{
  const frames=(Array.isArray(keyframes)?keyframes:[]).slice(0,50).filter(k=>[k.timeSec,k.cx,k.cy,k.zoom].every(Number.isFinite)&&k.timeSec>=0&&k.timeSec<=clipOutDuration+.05).sort((a,b)=>a.timeSec-b.timeSec).filter((k,i,arr)=>i===0||k.timeSec-arr[i-1].timeSec>.001);
  const expr=(key:"cx"|"cy"|"zoom",clock:string,low:number,high:number,fallback:number)=>{
    if(!frames.length)return String(fallback);
    let result=clamp(frames.at(-1)![key],low,high).toFixed(4);
    for(let i=frames.length-2;i>=0;i--){const a=frames[i],b=frames[i+1],v=clamp(a[key],low,high),delta=clamp(b[key],low,high)-v;
      result=`if(lt(${clock},${b.timeSec.toFixed(4)}),${v.toFixed(4)}+${delta.toFixed(4)}*(1-cos(PI*clip((${clock}-${a.timeSec.toFixed(4)})/${(b.timeSec-a.timeSec).toFixed(4)},0,1)))/2,${result})`;
    }
    return result;
  };
  {
    const ratio=width/height,cx=expr("cx","t",.05,.95,clamp(.5-posX/80,.05,.95)),cy=expr("cy","t",.05,.95,clamp(.5-posY/80,.05,.95)),z=expr("zoom",`on/${fps}`,100,250,Math.max(100,scalePct));
    return [`crop=w='trunc(min(iw,ih*${ratio.toFixed(8)})/2)*2':h='trunc(min(ih,iw/${ratio.toFixed(8)})/2)*2':x='clip((${cx})*iw-ow/2,0,iw-ow)':y='clip((${cy})*ih-oh/2,0,ih-oh)'`,`scale=${width}:${height}`,`fps=${fps}`,`zoompan=z='(${z})/100':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=${width}x${height}:fps=${fps}`];

  }
}
