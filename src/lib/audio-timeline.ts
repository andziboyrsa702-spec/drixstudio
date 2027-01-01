export type AutomationPoint = { time: number; value: number; curve?: "linear" | "step" | "smooth" };

export function interpolate(a: AutomationPoint, b: AutomationPoint, t: number) {
  const x = Math.min(1, Math.max(0, (t - a.time) / (b.time - a.time || 1)));
  const y = a.curve === "smooth" ? x*x*(3-2*x) : a.curve === "step" && x < 1 ? 0 : x;
  return a.value + (b.value - a.value) * y;
}

function ordered(points: AutomationPoint[]) {
  return points.filter(p => Number.isFinite(p.time) && Number.isFinite(p.value))
    .sort((a,b) => a.time-b.time).filter((p,i,list) => p.time !== list[i+1]?.time);
}

export function valueAtAutomation(points: AutomationPoint[], time: number, fallback: number) {
  const list = ordered(points);
  if (!list.length || time < list[0].time) return fallback;
  const i = list.findIndex(p => p.time > time);
  return i < 0 ? list[list.length-1].value : interpolate(list[i-1], list[i], time);
}

export function scheduleTrackAutomation(param: AudioParam, points: AutomationPoint[], offset: number, start: number, fallback: number, min: number, max: number) {
  const list = ordered(points);
  const clamp = (x:number) => Math.max(min,Math.min(max,x));
  param.cancelScheduledValues(start);
  param.setValueAtTime(clamp(valueAtAutomation(list, offset, fallback)), start);
  list.forEach((p,i) => {
    if (p.time <= offset) return;
    const a = list[i-1];
    const end = start + (p.time-offset);
    if (!a || a.curve === "step") param.setValueAtTime(clamp(p.value),end);
    else {
      if (a.curve === "smooth") {
        for (let j=1;j<64;j++) {
          const t = a.time + (p.time-a.time)*j/64;
          if (t>offset) param.linearRampToValueAtTime(clamp(interpolate(a,p,t)),start+(t-offset));
        }
      }
      param.linearRampToValueAtTime(clamp(p.value),end);
    }
  });
}

// All times are clip-relative, including seeks into either fade.
export function scheduleEnvelope(param: AudioParam, track: {trimStart:number;trimEnd:number;clipGainDb:number;fadeInSec:number;fadeOutSec:number;crossfadeSec:number}, start:number, elapsed:number) {
  const length = track.trimEnd-track.trimStart;
  const cross = Math.min(track.crossfadeSec || 0,length/3);
  const attack = Math.max(cross,Math.min(track.fadeInSec,length/2));
  const release = Math.max(cross,Math.min(track.fadeOutSec,length/2));
  const gain = 10**(track.clipGainDb/20);
  param.setValueAtTime(gain * Math.max(0,Math.min(1,attack ? elapsed/attack : 1,release ? (length-elapsed)/release : 1)),start);
  if (elapsed < attack) param.linearRampToValueAtTime(gain,start+attack-elapsed);
  if (release && elapsed < length-release) param.setValueAtTime(gain,start+length-release-elapsed);
  if (release) param.linearRampToValueAtTime(0,start+length-elapsed);
}

type Bus = {gain:number;muted:boolean;parent?:string};
export function busPath(settings:Record<string,Bus>,group:string) {
  const path:string[]=[];
  let gain=1;
  while(group && group!=="master") {
    if(path.includes(group) || !Object.prototype.hasOwnProperty.call(settings,group)) return {gain:0,path,invalid:true};
    path.push(group);
    const b=settings[group];
    gain*=b.muted?0:b.gain;
    group=b.parent??"master";
  }
  return {gain,path,invalid:false};
}

export function writeGesture(points:AutomationPoint[],gesture:AutomationPoint[],mode:"touch"|"write"|"latch",fallback:number,stop:number) {
  if(!gesture.length) return points;
  const first=gesture[0],last=gesture[gesture.length-1];
  const end=mode==="touch"?last.time:Math.max(last.time,stop);
  const before=points.filter(p=>p.time<first.time-.005);
  const after=points.filter(p=>p.time>end+.03);
  if(first.time>.005) before.push({time:first.time-.005,value:valueAtAutomation(points,first.time-.005,fallback)});
  const result=[...before,...gesture];
  if(end>last.time) result.push({...last,time:end});
  if(mode==="touch"||after.length) result.push({time:end+.03,value:valueAtAutomation(points,end+.03,fallback)});
  return [...result,...after];
}

export function compRegion(destination:Float32Array,source:Float32Array,from:number,to:number,fadeFrames:number) {
  const length=Math.min(source.length,destination.length,to)-from;
  if(from<0 || length<=0) throw Error("Empty comp selection.");
  const fade=Math.min(Math.floor(length/2),fadeFrames);
  for(let j=0;j<length;j++) {
    const w=fade?Math.min(1,j/fade,(length-1-j)/fade):1;
    const i=from+j;
    destination[i]+=w*(source[i]-destination[i]);
  }
}
