"use client";
import {useEffect,useState,type RefObject} from "react";
import type {EditorMonitorAudio} from "@/lib/editor-monitor-audio";
export function EditorStereoMeter({monitor,playing,partial}:{monitor:RefObject<EditorMonitorAudio|null>;playing:boolean;partial:boolean}){
 const [levels,setLevels]=useState([{peak:-90,rms:-90},{peak:-90,rms:-90}]);
 const [clipped,setClipped]=useState(false);
 useEffect(()=>{if(!playing){setLevels([{peak:-90,rms:-90},{peak:-90,rms:-90}]);return;}const id=window.setInterval(()=>{if(monitor.current?.ctx.state==="running"){const next=monitor.current.read();setLevels(next);if(next.some(x=>x.peak>=0))setClipped(true);}},66);return()=>window.clearInterval(id);},[monitor,playing]);
 return <div className="flex min-w-[135px] flex-col gap-0.5 rounded-lg border border-white/10 bg-black/35 px-2 py-1 text-[9px] text-zinc-300" aria-label="Stereo output meter">
 <div className="flex justify-between"><span>{partial?"Partial mix":monitor.current?"Stereo · dBFS":"Stereo · start playback"}</span><button type="button" onClick={()=>setClipped(false)} className={clipped?"text-red-400":"text-zinc-500"} title="Reset clipping indicator">{clipped?"CLIP":"peak"}</button></div>
 {levels.map((level,i)=><div key={i} className="flex items-center gap-1"><span>{i?"R":"L"}</span><div className="relative h-1.5 flex-1 bg-white/10 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500" style={{width:Math.max(0,Math.min(100,(level.rms+60)/60*100))+"%"}}/><i className="absolute top-0 h-full w-px bg-white" style={{left:Math.max(0,Math.min(99,(level.peak+60)/60*100))+"%"}}/></div><span className="w-7 text-right tabular-nums">{level.peak<=-90?"−∞":level.peak.toFixed(0)}</span></div>)}
 </div>;
}
