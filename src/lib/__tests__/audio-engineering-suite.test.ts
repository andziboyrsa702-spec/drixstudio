import test from "node:test";
import { DEFAULT_EQ_BANDS, EQ_PRESETS, normalizeEqBands } from "../audio-dsp-engine.ts";
import assert from "node:assert/strict";
import {
  analyzeSonicDna, inspectMixGuardian, reduceNoiseFromProfile, repairShortClicks,
  reduceMainsHum, processMultibandTransient, getDeliveryLoudnessTarget,
  compareReferenceMetrics, analyzeRoomImpulseResponse, suggestSignalFlow,
  renderCueMix, validateSpeakerLayout, analyzePerformanceDna, detectResonanceCandidates, inspectAudioQuality
} from "../audio-engineering-suite.ts";
const tone=(hz:number,amp:number=0.4,seconds=1,rate=48000)=>{
  const n=Math.floor(seconds*rate),left=new Float32Array(n),right=new Float32Array(n);
  for(let i=0;i<n;i++)left[i]=right[i]=amp*Math.sin(2*Math.PI*hz*i/rate);
  return {left,right,sampleRate:rate};
};
test("Sonic DNA is deterministic and reports stereo and dynamics metrics",()=>{
  const pcm=tone(440);const a=analyzeSonicDna(pcm),b=analyzeSonicDna(pcm);
  assert.equal(a.fingerprint,b.fingerprint);assert.ok(a.peakDbfs<0);assert.ok(a.rmsDbfs<0);
  assert.ok(a.stereoCorrelation>.99);assert.ok(a.durationSeconds>.99);
});
test("Mix Guardian identifies low headroom and negative stereo correlation",()=>{
  const pcm=tone(440,1);pcm.right=Float32Array.from(pcm.left,v=>-v);
  const findings=inspectMixGuardian(pcm,["Limiter A","Limiter B"]);
  assert.ok(findings.some(x=>x.code==="PEAK_HEADROOM"));
  assert.ok(findings.some(x=>x.code==="POLARITY_RISK"));
  assert.ok(findings.some(x=>x.code==="LIMITER_STACK"));
});
test("noise profile reduction remains finite and attenuates quiet samples",()=>{
  const pcm=tone(1000,.01),profile=new Float32Array(2048).fill(.02);
  const result=reduceNoiseFromProfile(pcm,profile,1);
  assert.ok(result.left.every(Number.isFinite));assert.ok(Math.abs(result.left[100])<=Math.abs(pcm.left[100]));
});
test("click repair interpolates isolated discontinuities without changing duration",()=>{
  const pcm=tone(300,.1);pcm.left[12000]=1;pcm.right[12000]=1;
  const repaired=repairShortClicks(pcm,.5,2);
  assert.equal(repaired.left.length,pcm.left.length);assert.ok(Math.abs(repaired.left[12000])<1);
});
test("hum reduction and multiband transient processing return finite PCM",()=>{
  const pcm=tone(50,.3);const hum=reduceMainsHum(pcm,50,.9);
  const shaped=processMultibandTransient(hum,{lowAttackDb:2,midAttackDb:1,highAttackDb:1,sustainDb:-2,mix:.5});
  assert.ok(shaped.left.every(Number.isFinite));assert.equal(shaped.right.length,pcm.right.length);
});
test("delivery profiles expose bounded loudness and true-peak targets",()=>{
  assert.equal(getDeliveryLoudnessTarget("broadcast").targetLufs,-23);
  assert.equal(getDeliveryLoudnessTarget("podcast").targetLufs,-16);
  assert.ok(getDeliveryLoudnessTarget("archive").truePeakDb<0);
});
test("reference comparison reports metric deltas without claiming equivalence",()=>{
  const result=compareReferenceMetrics({lufs:-14,truePeakDb:-1,centroidHz:2500},{lufs:-16,truePeakDb:-2,centroidHz:2200});
  assert.equal(result.loudnessDeltaLufs,2);assert.equal(result.centroidDeltaHz,300);assert.match(result.warning,/equivalence/);
});
test("room impulse response summary and signal-flow checks are explicit",()=>{
  const impulse=new Float32Array(48000);impulse[0]=1;impulse[4000]=.1;
  assert.equal(analyzeRoomImpulseResponse(impulse,48000).valid,true);
  assert.ok(suggestSignalFlow(["A","B"],[["A","B"],["B","A"]]).some(x=>x.includes("feedback")));
});
test("independent cue render sums channels and speaker layouts report missing channels",()=>{
  const a=tone(440,.2,.1),b=tone(880,.1,.1),mix=renderCueMix([a,b],[1,.5]);
  assert.equal(mix.left.length,a.left.length);assert.ok(mix.left.some(v=>Math.abs(v)>0));
  assert.equal(validateSpeakerLayout(["L","R"]).valid,false);
  assert.equal(validateSpeakerLayout(["L","R","C","LFE","Ls","Rs"]).valid,true);
});

test("Performance DNA and export quality inspection return bounded diagnostics",()=>{
  const pcm=tone(220,.25);const performance=analyzePerformanceDna(pcm),quality=inspectAudioQuality(pcm,-1.2);
  assert.ok(performance.frameCount>0);assert.ok(performance.dynamicRangeDb>=0);
  assert.equal(quality.truePeakDbfs,-1.2);assert.equal(quality.clippedSamples,0);
});
test("resonance scan returns finite frequency candidates",()=>{
  const pcm=tone(1000,.5);const candidates=detectResonanceCandidates(pcm,100,8000,32);
  assert.ok(candidates.every(x=>Number.isFinite(x.frequencyHz)&&x.frequencyHz>0));
});


test("parametric EQ ships seven independent hardware bands in every factory preset",()=>{
  assert.equal(DEFAULT_EQ_BANDS.length,7);
  assert.equal(new Set(DEFAULT_EQ_BANDS.map(b=>b.id)).size,7);
  assert.ok(DEFAULT_EQ_BANDS.some(b=>b.id==="high_mid"));
  for(const preset of Object.values(EQ_PRESETS)){
    assert.equal(preset.bands.length,7);
    assert.equal(new Set(preset.bands.map(b=>b.id)).size,7);
    assert.ok(preset.bands.some(b=>b.id==="high_mid"));
  }
  const legacy = DEFAULT_EQ_BANDS.filter(b => b.id !== "high_mid").map(b => ({ ...b, gain: 2 }));
  const migrated = normalizeEqBands(legacy);
  assert.equal(migrated.length,7);
  assert.equal(migrated.find(b => b.id === "low_mid")?.gain,2);
  assert.ok(migrated.some(b => b.id === "high_mid"));
});
