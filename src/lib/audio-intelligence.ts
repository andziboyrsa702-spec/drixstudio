export type AudioFingerprint = { durationSeconds:number; sampleRate:number; channels:number; peakDbfs:number; rmsDbfs:number; crestFactorDb:number; clippedSamples:number; dcOffset:number; silenceRatio:number; spectralCentroidHz:number; lowEnergyRatio:number; midEnergyRatio:number; highEnergyRatio:number; stereoCorrelation:number|null; fingerprint:string };
const db=(v:number)=>v>1e-8?20*Math.log10(v):-160;
/** Deterministic read-only analysis; source samples are never modified. */
export function analyzeAudioBuffer(buffer:AudioBuffer):AudioFingerprint {
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)), length=buffer.length, stride=Math.max(1,Math.floor(length/200000));
 let peak=0,sumSquares=0,sum=0,count=0,clipped=0,nearSilent=0,leftRight=0,leftSquares=0,rightSquares=0;
 const bins=new Float64Array(48), rate=buffer.sampleRate;
 for(let i=0;i<length;i+=stride){
  const mono=channels.reduce((v,c)=>v+(c[i]||0),0)/channels.length, absolute=Math.abs(mono);
  peak=Math.max(peak,absolute);sumSquares+=mono*mono;sum+=mono;count++;
  if(absolute>=0.999)clipped++;if(absolute<0.0001)nearSilent++;
  if(channels.length>1){const l=channels[0][i]||0,r=channels[1][i]||0;leftRight+=l*r;leftSquares+=l*l;rightSquares+=r*r;}
 }
 // Goertzel probes over bounded windows provide a lightweight spectral fingerprint.
 const window=Math.min(2048,length), hop=Math.max(window,Math.floor(length/64));
 for(let start=0;start+window<=length;start+=hop){
  for(let b=0;b<bins.length;b++){
   const hz=35*Math.pow(18000/35,b/(bins.length-1)),omega=2*Math.PI*hz/rate,coeff=2*Math.cos(omega);
   let s1=0,s2=0;
   for(let n=0;n<window;n+=8){const s0=(channels[0][start+n]||0)+coeff*s1-s2;s2=s1;s1=s0;}
   bins[b]+=Math.max(0,s1*s1+s2*s2-coeff*s1*s2);
  }
 }
 const rms=Math.sqrt(sumSquares/Math.max(1,count)),total=bins.reduce((a,b)=>a+b,0)||1;
 const freq=(i:number)=>35*Math.pow(18000/35,i/(bins.length-1));
 const centroid=bins.reduce((a,v,i)=>a+v*freq(i),0)/total;
 const band=(lo:number,hi:number)=>bins.reduce((a,v,i)=>a+(freq(i)>=lo&&freq(i)<hi?v:0),0)/total;
 const denom=Math.sqrt(leftSquares*rightSquares),correlation=channels.length>1&&denom>1e-12?Math.max(-1,Math.min(1,leftRight/denom)):null;
 const values=[rate,buffer.numberOfChannels,length,Math.round(peak*1e6),Math.round(rms*1e6),Math.round(centroid),Math.round(sum/Math.max(1,count)*1e6),...Array.from(bins).filter((_,i)=>i%4===0).map(v=>Math.round(v/total*1e6))];
 let hash=2166136261;for(const value of values){hash^=value|0;hash=Math.imul(hash,16777619);}
 return {durationSeconds:buffer.duration,sampleRate:rate,channels:buffer.numberOfChannels,peakDbfs:db(peak),rmsDbfs:db(rms),crestFactorDb:db(peak)-db(rms),clippedSamples:clipped,dcOffset:sum/Math.max(1,count),silenceRatio:nearSilent/Math.max(1,count),spectralCentroidHz:centroid,lowEnergyRatio:band(35,250),midEnergyRatio:band(250,4000),highEnergyRatio:band(4000,18000),stereoCorrelation:correlation,fingerprint:(hash>>>0).toString(16).padStart(8,"0")};
}
export function getAudioRecommendations(a:AudioFingerprint):string[]{
 const notes:string[]=[];
 if(a.clippedSamples)notes.push(`Potential clipping: ${a.clippedSamples.toLocaleString()} sampled points reached the full-scale ceiling. Check upstream gain.`);
 if(a.peakDbfs>-1)notes.push("Very little peak headroom remains. Review transients before adding processing.");
 else if(a.peakDbfs<-18)notes.push("Peak level is conservative. Review recording gain and noise floor before make-up gain.");
 if(Math.abs(a.dcOffset)>0.01)notes.push("Measurable DC offset detected. Inspect the recording chain before corrective filtering.");
 if(a.silenceRatio>0.35)notes.push("Many samples are near-silent. Check edit boundaries, gating and source continuity.");
 if(a.stereoCorrelation!==null&&a.stereoCorrelation<0.1)notes.push("Low stereo correlation. Check mono compatibility and polarity across the stereo path.");
 if(a.crestFactorDb>18)notes.push("High crest factor: transient peaks are well above average level.");
 if(a.spectralCentroidHz>6000)notes.push("High spectral centroid. Listen for excess brightness or hiss; this metric alone is not a diagnosis.");
 if(a.spectralCentroidHz<900)notes.push("Low spectral centroid. Check for bandwidth limitation or strong low-frequency dominance.");
 if(!notes.length)notes.push("No threshold-based warning was triggered. This is a screening result, not a mix-quality score.");
 return notes;
}