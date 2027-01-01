"use client";
import {useEffect,useState,type RefObject} from "react";
/** These are observed browser counters, not GPU detection. */
export function EditorDecodeStatus({video,sourceKey,fps}:{video:RefObject<HTMLVideoElement|null>;sourceKey:string;fps:number}){
 const [stats,setStats]=useState("Waiting for video");
 useEffect(()=>{
 let el:HTMLVideoElement|null=null,frame=0,mediaTime:number|null=null;
 const bind=()=>{
  if(el&&frame)el.cancelVideoFrameCallback?.(frame);
  el=video.current;mediaTime=null;frame=0;
  if(el?.requestVideoFrameCallback){const current=el;const presented=(_now:number,m:VideoFrameCallbackMetadata)=>{mediaTime=m.mediaTime;frame=current.requestVideoFrameCallback(presented);};frame=current.requestVideoFrameCallback(presented);}
 };
 const tick=()=>{if(el!==video.current)bind();if(!el){setStats("Waiting for video");return;}const q=el.getVideoPlaybackQuality?.();setStats((mediaTime===null?"Decode":mediaTime.toFixed(3)+"s presented")+" · "+(q?q.droppedVideoFrames+" dropped":"drops unavailable"));};
 tick();const timer=window.setInterval(tick,500);return()=>{window.clearInterval(timer);if(el&&frame)el.cancelVideoFrameCallback?.(frame);};
 },[video,sourceKey,fps]);
 return <span className="hidden xl:inline text-[9px] text-zinc-400 whitespace-nowrap" title="Native browser decoding; hardware use depends on device, codec and browser. Presented source frame time and dropped frames are measured.">{stats}</span>;
}
