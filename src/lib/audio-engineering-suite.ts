/**
 * DRIX STUDIO — Audio Engineering Intelligence Suite.
 * Deterministic offline PCM utilities. No source buffer is mutated.
 * These algorithms are analysis/repair building blocks, not substitutes for
 * calibrated room measurement, a native multi-I/O engine, or a VST3 host.
 */
export type StereoPcm = { left: Float32Array; right: Float32Array; sampleRate: number };
export type SonicDna = {
  fingerprint: string; peakDbfs: number; rmsDbfs: number; crestDb: number;
  dcOffset: number; stereoCorrelation: number; lowEnergy: number;
  midEnergy: number; highEnergy: number; durationSeconds: number;
};
export type MixGuardianFinding = { severity: "info" | "warning" | "critical"; code: string; message: string };
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const db=(v:number)=>v>1e-9?20*Math.log10(v):-180;
const rms=(a:Float32Array)=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/Math.max(1,a.length));
const hash32=(values:number[])=>{let h=2166136261;for(const v of values){h^=v|0;h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,"0");};

/** Deterministic multi-band sonic fingerprint for repeatable A/B comparisons. */
export function analyzeSonicDna(pcm:StereoPcm):SonicDna {
  const n=Math.min(pcm.left.length,pcm.right.length);let peak=0,sum=0,cross=0,ll=0,rr=0,count=0;
  const stride=Math.max(1,Math.floor(n/120000));
  for(let i=0;i<n;i+=stride){const l=pcm.left[i]||0,r=pcm.right[i]||0,m=(l+r)*.5;
    peak=Math.max(peak,Math.abs(l),Math.abs(r));sum+=m;cross+=l*r;ll+=l*l;rr+=r*r;count++;
  }
  const correlation=ll*rr>1e-18?clamp(cross/Math.sqrt(ll*rr),-1,1):0;
  const energies=[0,0,0],bins=36,window=Math.min(4096,n),hop=Math.max(window,Math.floor(n/8));
  for(let b=0;b<bins;b++){
    const hz=35*Math.pow(18000/35,b/(bins-1)),omega=2*Math.PI*hz/pcm.sampleRate,coefficient=2*Math.cos(omega);
    let total=0;
    for(let start=0;start+window<=n;start+=hop){let s1=0,s2=0;
      for(let i=0;i<window;i++){const sample=((pcm.left[start+i]||0)+(pcm.right[start+i]||0))*.5;const s0=sample+coefficient*s1-s2;s2=s1;s1=s0;}
      total+=Math.max(0,s1*s1+s2*s2-coefficient*s1*s2);
    }
    const band=hz<250?0:hz<4000?1:2;energies[band]+=total;
  }
  const totalEnergy=energies.reduce((a,b)=>a+b,0)||1,meanRms=Math.sqrt((ll+rr)/(2*Math.max(1,count)));
  return {fingerprint:hash32([pcm.sampleRate,n,Math.round(peak*1e6),Math.round(meanRms*1e6),...energies.map(v=>Math.round(v/totalEnergy*1e6)),Math.round(correlation*10000)]),
    peakDbfs:db(peak),rmsDbfs:db(meanRms),crestDb:db(peak)-db(meanRms),dcOffset:sum/Math.max(1,count),
    stereoCorrelation:correlation,lowEnergy:energies[0]/totalEnergy,midEnergy:energies[1]/totalEnergy,highEnergy:energies[2]/totalEnergy,
    durationSeconds:n/Math.max(1,pcm.sampleRate)};
}
/** Mix Guardian flags measurable signal-chain risks; it never changes routing or gain. */
export function inspectMixGuardian(pcm:StereoPcm,chain:string[]=[]):MixGuardianFinding[] {
  const dna=analyzeSonicDna(pcm),findings:MixGuardianFinding[]=[];
  if(dna.peakDbfs>=-0.1)findings.push({severity:"critical",code:"PEAK_HEADROOM",message:"Signal is at the digital ceiling; inspect upstream gain and true-peak headroom."});
  else if(dna.peakDbfs>-3)findings.push({severity:"warning",code:"LOW_HEADROOM",message:"Less than 3 dB of sample-peak headroom remains."});
  if(dna.stereoCorrelation<0)findings.push({severity:"warning",code:"POLARITY_RISK",message:"Negative stereo correlation can cause mono cancellation; audition a mono fold-down."});
  if(Math.abs(dna.dcOffset)>.01)findings.push({severity:"warning",code:"DC_OFFSET",message:"DC offset exceeds 0.01; inspect the recording chain before correcting."});
  const normalized=chain.map(x=>x.toLowerCase());
  if(normalized.filter(x=>x.includes("limiter")).length>1)findings.push({severity:"warning",code:"LIMITER_STACK",message:"Multiple limiter stages are listed; check cumulative gain reduction and pumping."});
  if(normalized.some(x=>x.includes("noise gate"))&&normalized.some(x=>x.includes("reverb"))&&normalized.indexOf("noise gate")>normalized.indexOf("reverb"))
    findings.push({severity:"info",code:"GATE_AFTER_TAIL",message:"A gate after a reverb stage may truncate effect tails; verify the intended order."});
  if(!findings.length)findings.push({severity:"info",code:"NO_FLAGS",message:"No configured Mix Guardian threshold was triggered. This is not a mastering certification."});
  return findings;
}

/** Broadband noise profile reducer. Estimate noise from a supplied quiet section and attenuate only below its threshold. */
export function reduceNoiseFromProfile(pcm:StereoPcm,noiseProfile:Float32Array,amount=0.65):StereoPcm {
  const floor=Math.max(1e-7,rms(noiseProfile)),strength=clamp(amount,0,1),threshold=floor*(1+strength*2);
  const process=(src:Float32Array)=>{const out=new Float32Array(src.length);let env=0;
    const attack=Math.exp(-1/(pcm.sampleRate*.004)),release=Math.exp(-1/(pcm.sampleRate*.08));
    for(let i=0;i<src.length;i++){const x=src[i],a=Math.abs(x),c=a>env?attack:release;env=c*env+(1-c)*a;
      const reduction=env<threshold?strength*(1-env/Math.max(threshold,1e-9)):0;out[i]=x*(1-reduction);}
    return out;};
  return {...pcm,left:process(pcm.left),right:process(pcm.right)};
}

/** Interpolate isolated click candidates using a local neighbourhood; preserves original input. */
export function repairShortClicks(pcm:StereoPcm,threshold=0.82,maxWidth=4):StereoPcm {
  const width=Math.max(1,Math.min(8,Math.floor(maxWidth))),limit=clamp(threshold,.1,1);
  const repair=(src:Float32Array)=>{const out=new Float32Array(src);for(let i=width;i<src.length-width;i++){
    const before=src[i-1],after=src[i+1],pred=(before+after)*.5;
    if(Math.abs(src[i]-pred)>limit&&Math.abs(before-after)<limit*.35){
      const end=Math.min(src.length-1,i+width);for(let j=i;j<=end;j++){const t=(j-i+1)/(end-i+2);out[j]=src[i-1]*(1-t)+src[end+1]*t;}i=end;
    }}return out;};
  return {...pcm,left:repair(pcm.left),right:repair(pcm.right)};
}

/** Narrowband 50/60 Hz hum attenuation with harmonics, using stable biquad notches. */
export function reduceMainsHum(pcm:StereoPcm,baseHz:50|60=50,depth=.85):StereoPcm {
  const q=clamp(18+depth*30,18,48),strength=clamp(depth,0,1);
  const process=(src:Float32Array)=>{let current=new Float32Array(src);for(let f=baseHz;f<pcm.sampleRate*.45;f+=baseHz){
    const w=2*Math.PI*f/pcm.sampleRate,alpha=Math.sin(w)/(2*q),a0=1+alpha;
    const b0=1/a0,b1=-2*Math.cos(w)/a0,b2=1/a0,a1=-2*Math.cos(w)/a0,a2=(1-alpha)/a0;
    let x1=0,x2=0,y1=0,y2=0;const out=new Float32Array(current.length);
    for(let i=0;i<current.length;i++){const x=current[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;out[i]=x+(y-x)*strength;}
    current=out;
  }return current;};
  return {...pcm,left:process(pcm.left),right:process(pcm.right)};
}

/** Three-band transient shaping with linked stereo envelopes. */
export function processMultibandTransient(pcm:StereoPcm,settings:{lowAttackDb?:number;midAttackDb?:number;highAttackDb?:number;sustainDb?:number;mix?:number}):StereoPcm {
  const n=Math.min(pcm.left.length,pcm.right.length),mix=clamp(settings.mix??1,0,1),sustain=clamp(settings.sustainDb??0,-12,12);
  const lowAlpha=1-Math.exp(-2*Math.PI*250/pcm.sampleRate),midAlpha=1-Math.exp(-2*Math.PI*2500/pcm.sampleRate);
  const attack=[settings.lowAttackDb??0,settings.midAttackDb??0,settings.highAttackDb??0].map(v=>clamp(v,-12,12));
  const fast=[0,0,0],body=[0,0,0],low=[0,0],midLow=[0,0];
  const outL=new Float32Array(pcm.left.length),outR=new Float32Array(pcm.right.length);
  const fastA=Math.exp(-1/(pcm.sampleRate*.002)),fastR=Math.exp(-1/(pcm.sampleRate*.08));
  const bodyA=Math.exp(-1/(pcm.sampleRate*.025)),bodyR=Math.exp(-1/(pcm.sampleRate*.18));
  for(let i=0;i<n;i++){
    const x=[pcm.left[i],pcm.right[i]],bands:[[number,number],[number,number],[number,number]]=[[0,0],[0,0],[0,0]];
    for(let ch=0;ch<2;ch++){low[ch]+=lowAlpha*(x[ch]-low[ch]);const highPassed=x[ch]-low[ch];midLow[ch]+=midAlpha*(highPassed-midLow[ch]);
      bands[0][ch]=low[ch];bands[1][ch]=midLow[ch];bands[2][ch]=highPassed-midLow[ch];}
    let out=[0,0];
    for(let band=0;band<3;band++){const detector=Math.max(Math.abs(bands[band][0]),Math.abs(bands[band][1]));
      const fc=detector>fast[band]?fastA:fastR,bc=detector>body[band]?bodyA:bodyR;
      fast[band]=fc*fast[band]+(1-fc)*detector;body[band]=bc*body[band]+(1-bc)*detector;
      const share=clamp((fast[band]-body[band]*.85)/Math.max(1e-9,fast[band]),0,1);
      const gain=Math.pow(10,(attack[band]*share+sustain*(1-share))/20);
      out[0]+=bands[band][0]*gain;out[1]+=bands[band][1]*gain;
    }
    outL[i]=pcm.left[i]*(1-mix)+out[0]*mix;outR[i]=pcm.right[i]*(1-mix)+out[1]*mix;
  }
  return {...pcm,left:outL,right:outR};
}
export type LoudnessDelivery="streaming"|"broadcast"|"podcast"|"archive";
export function getDeliveryLoudnessTarget(profile:LoudnessDelivery):{targetLufs:number;truePeakDb:number;note:string} {
  const values={streaming:{targetLufs:-14,truePeakDb:-1,note:"Common streaming-oriented starting point; platform normalization varies."},
    broadcast:{targetLufs:-23,truePeakDb:-1,note:"EBU-style broadcast target; confirm the broadcaster's delivery specification."},
    podcast:{targetLufs:-16,truePeakDb:-1,note:"Stereo podcast starting point; mono delivery often uses a different target."},
    archive:{targetLufs:-18,truePeakDb:-2,note:"Conservative archival target; preserve dynamics and source fidelity."}};
  return values[profile];
}

/** Compare a mix and reference after a non-destructive loudness estimate. */
export function compareReferenceMetrics(mix:{lufs:number;truePeakDb:number;centroidHz:number},reference:{lufs:number;truePeakDb:number;centroidHz:number}) {
  return {loudnessDeltaLufs:mix.lufs-reference.lufs,truePeakDeltaDb:mix.truePeakDb-reference.truePeakDb,
    centroidDeltaHz:mix.centroidHz-reference.centroidHz,warning:"Metric matching does not establish perceptual or artistic equivalence."};
}

/** Acoustic impulse response summary. A calibrated mic and known test signal are still required for room claims. */
export function analyzeRoomImpulseResponse(impulse:Float32Array,sampleRate:number) {
  let peak=0,peakIndex=0,energy=0,early=0;for(let i=0;i<impulse.length;i++){const e=impulse[i]*impulse[i];energy+=e;if(e>peak){peak=e;peakIndex=i;}if(i<sampleRate*.08)early+=e;}
  let tail=0;for(let i=impulse.length-1;i>=0;i--){tail+=impulse[i]*impulse[i];if(tail>=energy*.001) return {peakTimeMs:peakIndex/sampleRate*1000,earlyEnergyRatio:early/Math.max(energy,1e-12),estimatedDecayMs:(impulse.length-i)/sampleRate*1000,valid:energy>1e-12,limitation:"Uncalibrated impulse response summary; not a room-correction measurement."};}
  return {peakTimeMs:peakIndex/sampleRate*1000,earlyEnergyRatio:early/Math.max(energy,1e-12),estimatedDecayMs:0,valid:energy>1e-12,limitation:"Insufficient impulse-response energy."};
}

/** Suggests routing corrections from a declared graph; never edits it. */
export function suggestSignalFlow(nodes:string[],edges:Array<[string,string]>) {
  const findings:string[]=[];const ids=new Set(nodes);
  for(const [from,to] of edges)if(!ids.has(from)||!ids.has(to))findings.push(`Unresolved route endpoint: ${from} → ${to}.`);
  const seen=new Set<string>();for(const [from,to] of edges){if(edges.some(([a,b])=>a===to&&b===from)&&from!==to)findings.push(`Potential two-node feedback loop: ${from} ↔ ${to}.`);seen.add(from);}
  for(const node of nodes)if(!seen.has(node))findings.push(`No outgoing route declared for ${node}.`);
  return findings.length?findings:["No basic topology issue detected; validate the actual native graph and physical ports."];
}

/** Build independent software cue mixes from channel PCM and a per-cue gain matrix. */
export function renderCueMix(channels:StereoPcm[],gains:number[]):StereoPcm {
  const length=Math.max(0,...channels.map(c=>Math.min(c.left.length,c.right.length))),rate=channels[0]?.sampleRate??48000;
  const left=new Float32Array(length),right=new Float32Array(length);
  channels.forEach((c,index)=>{const gain=clamp(gains[index]??0,0,2);for(let i=0;i<Math.min(length,c.left.length,c.right.length);i++){left[i]+=c.left[i]*gain;right[i]+=c.right[i]*gain;}});
  return {left,right,sampleRate:rate};
}

/** Validates speaker map completeness for common surround layouts. */
export function validateSpeakerLayout(layout:string[]) {
  const required=["L","R","C","LFE","Ls","Rs"];const missing=required.filter(x=>!layout.includes(x));
  return {valid:missing.length===0,missing,warning:"Layout validation only; channel routing, bass management and speaker calibration are not provided here."};
}

/** Dynamics-oriented Performance DNA. This is not pitch scoring or a judgment of musical quality. */
export function analyzePerformanceDna(pcm:StereoPcm) {
  const frame=Math.max(64,Math.floor(pcm.sampleRate*.01)),levels:number[]=[],n=Math.min(pcm.left.length,pcm.right.length);
  for(let start=0;start<n;start+=frame){let energy=0,peak=0;const end=Math.min(n,start+frame);
    for(let i=start;i<end;i++){const v=(pcm.left[i]+pcm.right[i])*.5;energy+=v*v;peak=Math.max(peak,Math.abs(v));}
    levels.push(Math.sqrt(energy/Math.max(1,end-start)));
  }
  const sorted=[...levels].sort((a,b)=>a-b),at=(p:number)=>sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*p))]??0;
  const mean=levels.reduce((a,b)=>a+b,0)/Math.max(1,levels.length);
  const variance=levels.reduce((a,b)=>a+(b-mean)**2,0)/Math.max(1,levels.length);
  return {frameCount:levels.length,dynamicRangeDb:db(at(.95))-db(Math.max(at(.1),1e-9)),
    envelopeVariation:Math.sqrt(variance)/Math.max(mean,1e-9),quietFrameRatio:levels.filter(v=>v<.001).length/Math.max(1,levels.length),
    limitation:"Dynamics and phrasing-envelope summary only; pitch, timing accuracy and expressive intent are not inferred."};
}

/** Coarse Goertzel resonance scan. Candidates require listening confirmation. */
export function detectResonanceCandidates(pcm:StereoPcm,lowHz=80,highHz=12000,bins=48) {
  const n=Math.min(pcm.left.length,pcm.right.length),window=Math.min(4096,n),hop=Math.max(window,Math.floor(n/8));
  const values:Array<{frequencyHz:number;energy:number}>=[];
  for(let b=0;b<Math.max(8,Math.min(128,bins));b++){
    const frequencyHz=lowHz*Math.pow(highHz/lowHz,b/(Math.max(8,Math.min(128,bins))-1));
    const omega=2*Math.PI*frequencyHz/pcm.sampleRate,coefficient=2*Math.cos(omega);let total=0;
    for(let start=0;start+window<=n;start+=hop){let s1=0,s2=0;
      for(let i=0;i<window;i++){const sample=((pcm.left[start+i]||0)+(pcm.right[start+i]||0))*.5;const s0=sample+coefficient*s1-s2;s2=s1;s1=s0;}
      total+=Math.max(0,s1*s1+s2*s2-coefficient*s1*s2);
    }
    values.push({frequencyHz,energy:total});
  }
  const average=values.reduce((s,v)=>s+v.energy,0)/Math.max(1,values.length);
  return values.filter(v=>v.energy>average*2.5).sort((a,b)=>b.energy-a.energy).slice(0,8);
}

/** Export QA screening with explicit limits; true-peak estimation should be supplied by the mastering engine. */
export function inspectAudioQuality(pcm:StereoPcm,truePeakDb?:number) {
  const dna=analyzeSonicDna(pcm),n=Math.min(pcm.left.length,pcm.right.length);
  let clipped=0,nearSilence=0;for(let i=0;i<n;i++){if(Math.abs(pcm.left[i])>=.999||Math.abs(pcm.right[i])>=.999)clipped++;if(Math.max(Math.abs(pcm.left[i]),Math.abs(pcm.right[i]))<1e-5)nearSilence++;}
  return {samplePeakDbfs:dna.peakDbfs,truePeakDbfs:truePeakDb??null,clippedSamples:clipped,nearSilenceRatio:nearSilence/Math.max(1,n),
    dcOffset:dna.dcOffset,phaseCorrelation:dna.stereoCorrelation,issues:[
      ...(clipped?["Sample clipping detected."]:[]),...(truePeakDb!==undefined&&truePeakDb> -1?["True peak exceeds -1 dBTP screening target."]:[]),
      ...(nearSilence/n>.5?["More than half the file is near-silent."]:[]),...(dna.stereoCorrelation<0?["Potential mono cancellation from negative correlation."]:[])]};
}
