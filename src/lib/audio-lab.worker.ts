import { analyzeStereoPcm } from "./audio-engine-pro";
import { analyzeSonicDna, detectResonanceCandidates, inspectAudioQuality } from "./audio-engineering-suite";
import { interpolatedPeak, voiceContour, stretchRegion, attenuate, onsets, repairOverloads, spectrogram, type Band } from "./audio-repair";

export type Job={channels:Float32Array[];rate:number;operation:"inspect"|"repair"|"declip"|"report"|"stretch"|"mute";ratio?:number;band?:Band};
function processJob({channels,rate,operation,band,ratio}:Job) {
  if(operation==="stretch") return {audio:stretchRegion(channels,rate,ratio??1)};
  if(operation==="mute") return {audio:channels.map(c=>{
    const ramp=Math.min(rate*.003,c.length/2);
    return c.map((value,i)=>value*Math.max(0,1-Math.min(i,c.length-1-i)/ramp));
  })};
  if(operation==="repair" || operation==="declip") {
    return {audio:channels.map(c=>operation==="repair"?attenuate(c,rate,band!):repairOverloads(c,rate))};
  }
  const [left,right=left]=channels;
  const pcm={left,right,sampleRate:rate};
  const metrics=analyzeStereoPcm(left,right,rate);
  metrics.truePeakDb=interpolatedPeak(channels);
  const quality=inspectAudioQuality(pcm,metrics.truePeakDb);
  const dna=analyzeSonicDna(pcm);
  const report={...metrics,quality,dna};
  if(operation==="report") return {report};
  return {report,pitch:voiceContour(left,rate),pixels:spectrogram(channels),attacks:onsets(channels,rate),peaks:detectResonanceCandidates(pcm,80,Math.min(rate/2,16000))};
}
export type Result=ReturnType<typeof processJob>;
self.onmessage=(event:MessageEvent<Job>)=>{
  try {self.postMessage(processJob(event.data));}
  catch(error){self.postMessage({error:String(error)});}
};
