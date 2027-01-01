"use client";
import {useState} from "react";
import {AudioLines,Clapperboard,FileCheck,Focus,MessageSquare,Palette,Scissors,Layers} from "lucide-react";
import {planEditorCommand,searchTranscript,type PilotAction,type ReviewNote} from "@/lib/editor-production";
import type {CaptionCue} from "@/lib/types";
type Clip={id:string;name:string;trackId:string;startTime:number;url:string};
type Props={
 clips:Clip[];selectedId:string;captions:CaptionCue[];time:number;duration:number;fps:number;
 localIssues:string[];cloudIssues:string[];notes:ReviewNote[];saveConflict:boolean;unsynced:number;
 onSeek:(t:number)=>void;onSplitCue:(cue:CaptionCue)=>void;onRunPilot:(action:PilotAction)=>void;
 onAlign:(reference:string,target:string)=>Promise<{offsetSec:number;correlation:number}>;onApplyAlign:(reference:string,target:string,offset:number)=>void;
 onVision:()=>void;onStabilize:()=>void;onSceneScan:()=>void;onCaptureGrade:()=>void;onMatchGrade:()=>void;hasGradeReference:boolean;
 onFusion:()=>void;onAddPrivacy:()=>void;onRetryMedia:()=>void;onSave:()=>void;onSnapshot:()=>void;onBackup:()=>void;
 onLocal:()=>void;onCloud:()=>void;onNote:(text:string)=>void;onResolve:(id:string)=>void;onProxy:()=>void;proxyBusy:boolean;proxyEnabled:boolean;proxyPlaying:boolean;proxyStatus:string;onToggleProxy:()=>void;onFrameCheck:()=>void;checkingFrame:boolean;frameCheck:string|null
};
const btn="rounded-full border border-white/15 bg-white/[.07] px-3 py-2 text-[11px] text-white hover:bg-white/[.13] disabled:opacity-35";
const input="w-full rounded-lg border border-white/10 bg-black/35 p-2 text-xs text-white outline-none focus:border-[#ff5468]";
export function EditorProductionDesk(p:Props){
 const [tab,setTab]=useState("render"),[reference,setReference]=useState(""),[target,setTarget]=useState(""),[align,setAlign]=useState<{reference:string;target:string;offsetSec:number;correlation:number}|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[query,setQuery]=useState(""),[command,setCommand]=useState(""),[pilot,setPilot]=useState<PilotAction|null>(null),[note,setNote]=useState("");
 const tabs=[["render","Render Intelligence",FileCheck],["multicam","Multicam Pro",Clapperboard],["vision","Vision Intelligence",Focus],["color","Cinema Color",Palette],["narrative","Narrative Intelligence",AudioLines],["fusion","Fusion Studio",Layers],["pilot","EditPilot Pro",Scissors],["review","Collaborative Studio",MessageSquare]] as const;
 return <section className="drix-editor-glass space-y-3 p-3" aria-label="Production intelligence">
  <h2 className="text-sm font-semibold text-white">Production intelligence</h2>
  <div className="grid grid-cols-2 gap-1">{tabs.map(([id,label,Icon])=><button key={id} aria-pressed={tab===id} className={btn+(tab===id?" !bg-gradient-to-b !from-[#ff5468] !to-[#c4122f]":"")} onClick={()=>{setTab(id);setMessage("");}}><Icon className="mr-1 inline h-3.5 w-3.5"/>{label}</button>)}</div>
  <div className="space-y-3 rounded-xl border border-white/10 bg-black/25 p-2.5 text-xs text-zinc-300">
  {tab==="render"&&<>
   <div className="space-y-1"><b className="text-white">Export preflight</b><p>Unsupported edits are blocked instead of omitted. Check the actual output before publishing.</p></div>
   {([["Browser",p.localIssues,p.onLocal],["Cloud MP4",p.cloudIssues,p.onCloud]] as const).map(([label,issues,action])=><div key={label} className="rounded-lg border border-white/10 p-2"><div className="flex justify-between gap-1"><b>{label}</b><span className={issues.length?"text-rose-300":"text-emerald-300"}>{issues.length?issues.length+" blockers":"Preflight clear"}</span></div>{issues.map(x=><p key={x} className="mt-1 text-[10px] text-rose-200">{x}</p>)}<button className={btn+" mt-2"} disabled={!!issues.length} onClick={action}>Export {label}</button></div>)}
   <div className="flex gap-1 flex-wrap"><button className={btn} onClick={p.onSave} disabled={p.saveConflict}>Save project</button><button className={btn} onClick={p.onBackup}>Backup JSON</button><button className={btn} onClick={p.onSnapshot}>Save revision</button></div>
   {p.saveConflict&&<p className="text-rose-200">Revision conflict — backup and reload before saving again.</p>}
   {p.unsynced>0&&<button className={btn} onClick={p.onRetryMedia}>Retry {p.unsynced} local media sync</button>}
   <button className={btn} disabled={p.checkingFrame||!!p.localIssues.length} onClick={p.onFrameCheck}>{p.checkingFrame?"Rendering frame…":"Check browser export frame"}</button>
   {p.frameCheck&&<img src={p.frameCheck} alt="Original-source rendered frame" className="w-full rounded-lg"/>}
   <div className="space-y-2 rounded-lg border border-white/10 p-2"><b className="text-white">Full-source editing proxies</b>
   <p role="status">{p.proxyStatus}</p>
   <button className={btn} disabled={p.proxyBusy||!p.selectedId} onClick={p.onProxy}>{p.proxyBusy?"Requesting…":"Generate editing proxy"}</button>
   <button className={btn+" ml-1"} aria-pressed={p.proxyEnabled} disabled={p.proxyPlaying} onClick={p.onToggleProxy}>{p.proxyEnabled?"Editing with proxies":"Editing with originals"}</button>
   <p className="text-[10px]">Ready proxies replace monitor sources only. Pause to switch. Original media always used for export; render allowance applies.</p></div>
  </>}
  {tab==="multicam"&&<>
   <b className="text-white">Audio-envelope synchronization</b><p>Choose clips on different video tracks. Correlation estimates recording offset; reject ambiguous or silent sources. Review synchronization before applying.</p>
   <select className={input} value={reference} onChange={e=>{setReference(e.target.value);setAlign(null);}}><option value="">Reference angle</option>{p.clips.map(c=><option key={c.id} value={c.id}>{c.trackId} · {c.name}</option>)}</select>
   <select className={input} value={target} onChange={e=>{setTarget(e.target.value);setAlign(null);}}><option value="">Angle to synchronize</option>{p.clips.filter(c=>c.id!==reference).map(c=><option key={c.id} value={c.id}>{c.trackId} · {c.name}</option>)}</select>
   <button className={btn} disabled={busy||!reference||!target||target===reference} onClick={async()=>{setBusy(true);setAlign(null);try{const result=await p.onAlign(reference,target);setAlign({...result,reference,target});setMessage("");}catch(e){setMessage(String(e));}finally{setBusy(false);}}}>{busy?"Analyzing audio…":"Analyze alignment"}</button>
   {align&&<><p>Offset: {align.offsetSec.toFixed(2)} s · correlation {align.correlation.toFixed(2)}</p><button className={btn} onClick={()=>{p.onApplyAlign(align.reference,align.target,align.offsetSec);setAlign(null);}}>Apply reviewed alignment</button></>}
   <p className="text-[10px]">Use aligned V2/V3 angles with manual program cuts. Live automatic angle selection is not implemented.</p>
  </>}
  {tab==="vision"&&<><b className="text-white">Measured frame analysis</b><p>Sampled patch tracking, scene detection and translational stabilization. These do not identify people or generate semantic masks.</p><div className="flex flex-wrap gap-1"><button className={btn} disabled={!p.selectedId} onClick={p.onVision}>Track image patch</button><button className={btn} disabled={!p.selectedId} onClick={p.onStabilize}>Stabilize</button><button className={btn} disabled={!p.selectedId} onClick={p.onSceneScan}>Analyze cuts</button></div></>}
  {tab==="color"&&<><b className="text-white">Sampled shot match</b><p>Capture luminance and contrast from the current monitor frame, then select another shot and match its grade. This is not HDR calibration.</p><div className="flex flex-wrap gap-1"><button className={btn} disabled={!p.selectedId} onClick={p.onCaptureGrade}>Capture reference</button><button className={btn} disabled={!p.selectedId||!p.hasGradeReference} onClick={p.onMatchGrade}>Match target</button></div></>}
  {tab==="narrative"&&<><b className="text-white">Transcript search & cut</b><input className={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search speech…"/><div className="max-h-48 overflow-auto space-y-2">{searchTranscript(p.captions,query).slice(0,80).map(c=><div className="border-b border-white/10 pb-2" key={c.id}><button className="text-left text-white" onClick={()=>p.onSeek(c.start)}>{c.start.toFixed(2)}s · {c.text}</button><button className={btn+" mt-1"} onClick={()=>p.onSplitCue(c)}>Split at cue boundaries</button></div>)}</div>{!p.captions.length&&<p>Transcribe or import captions first.</p>}<p>Splits preserve sequence timing; no automatic deletion.</p></>}
  {tab==="fusion"&&<><b className="text-white">Compositing controls</b><p>Open the existing overlay and graphic tools or place a persistent privacy mask. Review every exported frame that contains private subject matter.</p><button className={btn} onClick={p.onFusion}>Open layer controls</button> <button className={btn} onClick={p.onAddPrivacy}>Add opaque privacy cover</button></>}
  {tab==="pilot"&&<><b className="text-white">Reviewed edit commands</b><p>Supported commands: seek 12, marker at 12, split at 12, review export. This deterministic command planner is not a general-purpose AI.</p><input className={input} placeholder="split at 12" value={command} onChange={e=>{setCommand(e.target.value);setPilot(null);}}/><button className={btn} onClick={()=>{const a=planEditorCommand(command,p.duration);setPilot(a);setMessage(a?"":"Unsupported command or time outside the sequence.");}}>Preview action</button>{pilot&&<div className="rounded-lg border border-white/10 p-2"><p>{pilot.kind==="review"?"Open export preflight":pilot.kind+" at "+pilot.time.toFixed(2)+" seconds"}</p><button className={btn} onClick={()=>{p.onRunPilot(pilot);if(pilot.kind==="review")setTab("render");setPilot(null);}}>Apply action</button></div>}</>}
  {tab==="review"&&<><b className="text-white">Project review notes</b><p>Notes save with the project revision. This is shared project data, not live co-editing.</p><input className={input} placeholder="Add feedback at playhead" value={note} maxLength={400} onChange={e=>setNote(e.target.value)}/><button className={btn} disabled={!note.trim()} onClick={()=>{p.onNote(note.trim());setNote("");}}>Add note at {(Math.round(p.time*p.fps)/p.fps).toFixed(2)}s</button><div className="max-h-48 overflow-auto space-y-2">{p.notes.map(n=><div key={n.id} className="rounded border border-white/10 p-2"><button className="text-left" onClick={()=>p.onSeek(n.time)}>{n.time.toFixed(2)}s · {n.text}</button><button className={btn+" mt-1"} onClick={()=>p.onResolve(n.id)}>{n.resolved?"Reopen":"Resolve"}</button></div>)}</div></>}
  {message&&<p role="status">{message}</p>}
  </div>
 </section>;
}
