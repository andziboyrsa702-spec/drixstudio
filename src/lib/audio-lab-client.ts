import type { Job, Result } from "./audio-lab.worker";
import type { DawTrack } from "./audio-studio-helpers";

export function runAudioJob(job:Job,signal?:AbortSignal):Promise<Result> {
  return new Promise((resolve,reject)=>{
    signal?.throwIfAborted();
    const worker=new Worker(new URL("./audio-lab.worker.ts",import.meta.url));
    const close=()=>{worker.terminate();signal?.removeEventListener("abort",cancel);};
    const cancel=()=>{close();reject(Error("Cancelled"));};
    signal?.addEventListener("abort",cancel,{once:true});
    worker.onmessage=e=>{close();if(e.data.error) reject(Error(e.data.error));else resolve(e.data);};
    worker.onerror=e=>{close();reject(Error(e.message||"Audio worker failed"));};
    try {worker.postMessage(job,job.channels.map(c=>c.buffer as ArrayBuffer));}
    catch(e){close();reject(e);}
  });
}

export function excerpt(track:DawTrack,start:number,end:number) {
  const b=track.buffer,rate=b.sampleRate;
  const from=Math.round((track.trimStart+start)*rate);
  const to=Math.min(b.length,Math.round((track.trimStart+end)*rate));
  if(!(start>=0 && end<=track.trimEnd-track.trimStart+.00001 && to>from && to-from<=rate*60))
    throw Error("Choose a range inside the clip, up to 60 seconds.");
  const channels=Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i).slice(from,to));
  return {channels,rate,from};
}

export function download(blob:Blob,name:string) {
  const link=document.createElement("a");
  link.href=URL.createObjectURL(blob);
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

export function toBuffer(channels:Float32Array[],sampleRate:number) {
  const buffer=new AudioBuffer({numberOfChannels:channels.length,length:channels[0].length,sampleRate});
  channels.forEach((c,i)=>buffer.getChannelData(i).set(c));
  return buffer;
}
