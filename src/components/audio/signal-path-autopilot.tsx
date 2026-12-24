"use client";
import {useMemo,useState} from "react";
import {analyzeAudioBuffer} from "@/lib/audio-intelligence";
type Track={id:string;name:string;buffer:AudioBuffer;volume:number;pan:number;muted:boolean;route:string};
type PlanItem={track:Track;peakDbfs:number;currentPeakDbfs:number;gainDb:number;nextVolume:number;path:string[]};
export function SignalPathAutopilot({tracks,onApply}:{tracks:Track[];onApply:(trackId:string,volume:number)=>void}){
 const [approved,setApproved]=useState<Record<string,boolean>>({});
 const [nativeInputs,setNativeInputs]=useState<Record<string,string>>({});
 const [nativeStatus,setNativeStatus]=useState("");
 const plan=useMemo<PlanItem[]>(()=>tracks.map(track=>{
  const report=analyzeAudioBuffer(track.buffer);
  const faderDb=track.volume>0?20*Math.log10(track.volume):-160;
  const currentPeakDbfs=report.peakDbfs+faderDb;
  const gainDb=track.muted||track.volume<=0||report.peakDbfs<=-150?0:Math.max(-12,Math.min(6,-6-currentPeakDbfs));
  const nextVolume=Math.max(0,Math.min(2,track.volume*Math.pow(10,gainDb/20)));
  return {track,peakDbfs:report.peakDbfs,currentPeakDbfs,gainDb,nextVolume,path:["Source: "+track.name,"Track channel","Route: "+track.route,"Master output"]};
 }),[tracks]);
 const actionable=plan.filter(item=>Math.abs(item.gainDb)>=0.25&&Math.abs(item.nextVolume-item.track.volume)>0.0001);
 const selected=actionable.filter(item=>approved[item.track.id]!==false);
 const apply=async()=>{
  for(const item of selected){
   onApply(item.track.id,item.nextVolume);
   const channel=nativeInputs[item.track.id];
   if(channel!==undefined&&channel!==""){
    const desktop=window.drixDesktop;
    if(!desktop?.isDesktop){setNativeStatus("Native graph controls are available in the desktop build.");continue;}
    const status=await desktop.getAudioEngineStatus();
    if(!status.ready){setNativeStatus("Start the native engine and connect the physical input stream before applying native automation.");continue;}
    const result=await desktop.sendAudioEngineCommand("set-channel-control",{inputChannel:Number(channel),gainDb:item.gainDb,muted:item.track.muted});
    setNativeStatus(result.ok? `Applied ${item.track.name} gain to native input ${Number(channel)+1}.`:String(result.error||"Native graph update failed."));
   }
  }
 };
 return <section className="mt-4 space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4" aria-label="Signal Path Recommendations">
  <div><h3 className="text-[12px] font-semibold tracking-wide text-[#f5f5f7]">Signal Path Recommendations</h3><p className="mt-1 text-[10px] text-[#a1a1aa]">Build a measurable plan · preview each channel · approve before applying</p></div>
  <div className="grid grid-cols-3 gap-2"><div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2"><div className="text-[8px] text-[#a1a1aa]">Tracks scanned</div><div className="text-lg text-white">{plan.length}</div></div><div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2"><div className="text-[8px] text-[#a1a1aa]">Fader actions</div><div className="text-lg text-white">{actionable.length}</div></div><div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2"><div className="text-[8px] text-[#a1a1aa]">Approved</div><div className="text-lg text-white">{selected.length}</div></div></div>
  {plan.length?<div className="space-y-2">{plan.map(item=>{
   const canApply=Math.abs(item.gainDb)>=0.25&&Math.abs(item.nextVolume-item.track.volume)>0.0001;
   return <div key={item.track.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-[10px] font-semibold text-[#f5f5f7]">{item.track.name}</div>{canApply?<label className="flex items-center gap-2 text-[9px] text-[#ffd60a]"><input type="checkbox" checked={approved[item.track.id]!==false} onChange={event=>setApproved(current=>({...current,[item.track.id]:event.target.checked}))}/> Include action</label>:<span className="text-[8px] text-[#a1a1aa]">No fader change proposed</span>}</div>
    <div className="mt-2 flex flex-wrap gap-1 text-[8px] text-[#a1a1aa]">{item.path.map((node,index)=><span key={node} className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2 py-1">{node}{index<item.path.length-1?" →":""}</span>)}</div>
    <div className="mt-2 flex flex-wrap items-center gap-2"><label className="text-[9px] text-[#a1a1aa]">Native input node<select value={nativeInputs[item.track.id]??""} onChange={event=>setNativeInputs(current=>({...current,[item.track.id]:event.target.value}))} className="ml-2 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-1.5 text-[9px] text-white"><option value="">DAW fader only</option>{Array.from({length:64},(_,index)=><option key={index} value={String(index)}>Physical input {index+1}</option>)}</select></label></div>
    <div className="mt-2 text-[9px] text-[#a1a1aa]">Measured source peak {item.peakDbfs.toFixed(1)} dBFS · current post-fader peak estimate {item.currentPeakDbfs.toFixed(1)} dBFS · {canApply?"proposed fader "+(item.gainDb>=0?"+":"")+item.gainDb.toFixed(1)+" dB":"no action"}</div>
   </div>;
  })}</div>:<p className="text-[10px] text-[#a1a1aa]">Load tracks to build a signal-path plan.</p>}
  {nativeStatus&&<p className="text-[9px] text-[#30d158]" role="status">{nativeStatus}</p>}
  <button type="button" disabled={!selected.length} onClick={()=>void apply()} className="rounded border border-white/[0.16] bg-white/[0.05] px-3 py-2 text-[10px] text-white disabled:opacity-40">Approve & apply {selected.length} fader action(s)</button>
  <p className="text-[9px] leading-relaxed text-[#71717a]">Approved actions update the DAW fader and, when a physical input node is explicitly assigned, its native C++ input gain/mute node. This does not transfer DAW file PCM into the hardware engine; native graph input controls apply to the connected physical input stream.</p>
 </section>;
}
