"use client";
import {useEffect,useRef,useState} from "react";
import {bestCamera,dueCues,evaluateCamera,guardianDecision,normalizeLayer,productionScenes,validateCues,type CameraHealth,type Cue,type Layer,type ProductionIncident,type ProductionScene} from "@/lib/live-production";
import {deleteRecording,downloadRecording,listRecordings,readRecording,RecordingJournal,videoMime,type RecordingInfo} from "@/lib/live-recording-journal";

import {BROADCAST_ENCODER_PROFILES,type BroadcastEncoderPreset} from "@/lib/live-broadcast-engine";
type Props={
  open:boolean;close:()=>void;scene:ProductionScene;take:(scene:ProductionScene)=>void;
  preview:(scene:ProductionScene)=>void;emergency:()=>void;camera:(slot:number)=>HTMLVideoElement|null;
  cameraStream:(slot:number)=>MediaStream|null;cameraCheckable:(slot:number)=>boolean;guardianEnabled:boolean;cameraCount:number;isLive:boolean;recording:boolean;
  fps:number;fpsTarget:number;kbps:number;targetKbps:number;dropped:number;masterDb:number;clip:boolean;
  mic:boolean;external:boolean;onCaption:(text:string)=>void;
  onGraphics:(title:string,subtitle:string)=>void;onLayers:(layers:Layer[]|null)=>void;
  micDelay:number;setMicDelay:(ms:number)=>void;recordGain:number;setRecordGain:(v:number)=>void;
  minusMic:boolean;setMinusMic:(v:boolean)=>void;manualQuality:boolean;setManualQuality:(v:boolean)=>void;profile:BroadcastEncoderPreset;setProfile:(v:BroadcastEncoderPreset)=>void;onReplay:(blob:Blob,rate:number)=>void;
  monitorGain:number;setMonitorGain:(v:number)=>void;onRemote:()=>void;onStopReplay:()=>void;
};
const button="rounded-lg border border-white/15 bg-white/[.07] px-3 py-2 text-xs hover:bg-white/[.14] disabled:opacity-40";
const input="rounded-lg border border-white/15 bg-[#15161b] px-2 py-1.5 text-xs text-white";
const storeKey="drix-live-production-v1";
function loadSettings() {
  try {
    const v=JSON.parse(localStorage.getItem(storeKey)||"{}");
    return {cues:validateCues(v.cues??[]),incidents:(Array.isArray(v.incidents)?v.incidents:[]).slice(0,100) as ProductionIncident[]};
  } catch {return {cues:[],incidents:[]};}
}
function SelectScene({value,onChange}:{value:ProductionScene;onChange:(s:ProductionScene)=>void}) {
  return <select aria-label="Scene" className={input} value={value} onChange={e=>onChange(e.target.value as ProductionScene)}>{productionScenes.map(s=><option key={s}>{s}</option>)}</select>;
}
export function ProductionDesk(props:Props) {
  const dialog=useRef<HTMLDialogElement>(null),latest=useRef(props);latest.current=props;
  const [tab,setTab]=useState("Guardian"),[message,setMessage]=useState("");
  const [health,setHealth]=useState<CameraHealth[]>([]),healthRef=useRef<CameraHealth[]>([]);
  const [armed,setArmed]=useState(false),armedRef=useRef(false);armedRef.current=armed;
  const [backup,setBackup]=useState<ProductionScene>("slate"),backupRef=useRef(backup);backupRef.current=backup;
  const [incidents,setIncidents]=useState<ProductionIncident[]>([]);
  const [cues,setCues]=useState<Cue[]>([]),[hydrated,setHydrated]=useState(false);
  const [run,setRun]=useState(false),[elapsed,setElapsed]=useState(0);
  const started=useRef(0),executed=useRef(new Set<string>()),conditions=useRef(new Set<string>()),failedSince=useRef(0),quietSince=useRef(0);
  const [draftLayer,setDraftLayer]=useState<Layer[]>([{slot:0,x:0,y:0,w:1,h:1,key:false},{slot:1,x:.68,y:.06,w:.3,h:.3,key:false}]);
  const [speechActive,setSpeechActive]=useState(false),[speechLang,setSpeechLang]=useState("en-ZA");
  const recognition=useRef<{start:()=>void;stop:()=>void;abort:()=>void}|null>(null);
  const [caption,setCaption]=useState(""),[title,setTitle]=useState(""),[subtitle,setSubtitle]=useState("");
  const [saved,setSaved]=useState<RecordingInfo[]>([]),[busy,setBusy]=useState(false);
  const [iso,setIso]=useState<number[]>([]),[capturing,setCapturing]=useState(false);
  const isoRef=useRef<{rec:MediaRecorder;stream:MediaStream;done:Promise<void>}[]>([]);
  const samples=useRef<Map<number,Uint8ClampedArray>>(new Map());
  const [cueAt,setCueAt]=useState(0),[cueScene,setCueScene]=useState<ProductionScene>("cam1");
  const [cueTitle,setCueTitle]=useState(""),[cueCaption,setCueCaption]=useState("");
  function note(kind:string,message:string) {
    setIncidents(old=>[{id:crypto.randomUUID(),at:Date.now(),kind,message,ack:false},...old].slice(0,100));
  }
  useEffect(()=>{
    const data=loadSettings();setCues(data.cues);setIncidents(data.incidents);setHydrated(true);
  },[]);
  useEffect(()=>{if(hydrated)try{localStorage.setItem(storeKey,JSON.stringify({cues,incidents}));}catch{/* storage unavailable */}},[cues,incidents,hydrated]);
  useEffect(()=>{
    const node=dialog.current;if(!node)return;
    if(props.open && !node.open){node.showModal(); void listRecordings().then(setSaved).catch(e=>setMessage(String(e)));}
    else if(!props.open && node.open)node.close();
  },[props.open]);
  useEffect(()=>{
    const canvas=document.createElement("canvas");canvas.width=32;canvas.height=18;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    let priorDropped=0;
    let lastScene:ProductionScene|null=null;
    const interval=setInterval(()=>{
      const p=latest.current,now=performance.now();
      const next=Array.from({length:Math.min(6,p.cameraCount)},(_,slot)=>{
        const video=p.camera(slot);
        const ready=!!video && video.readyState>=2 && video.videoWidth>0 && !video.paused &&
          (!p.cameraStream(slot)||!!p.cameraStream(slot)?.getVideoTracks().some(t=>t.readyState==="live"&&!t.muted));
        let brightness=0,motion=0;
        if(ready&&ctx&&video) {
          try{
            ctx.drawImage(video,0,0,32,18);
            const pixels=ctx.getImageData(0,0,32,18).data,old=samples.current.get(slot);
            for(let i=0;i<pixels.length;i+=4){brightness+=(pixels[i]+pixels[i+1]+pixels[i+2])/3; if(old)motion+=Math.abs(pixels[i]-old[i]);}
            brightness/=32*18*255;motion/=32*18*255;samples.current.set(slot,pixels);
          }catch{/* cross-origin source */}
        }
        const frames=video?.getVideoPlaybackQuality?.().totalVideoFrames||Math.round((video?.currentTime??0)*1000);
        return evaluateCamera(healthRef.current[slot],slot,ready,frames,now,brightness,motion);
      });
      healthRef.current=next;setHealth(next);
      const issues=new Map<string,string>();
      if(p.clip)issues.set("clipping","Program audio clipping");
      if((p.mic||p.external)&&p.masterDb<-55){if(!quietSince.current)quietSince.current=now;if(now-quietSince.current>5000)issues.set("silence","Program audio quiet for over five seconds");}else quietSince.current=0;
      if(p.isLive&&p.fps>0&&p.fps<p.fpsTarget*.8)issues.set("fps","Encoder running below target frame rate");
      if(p.isLive&&p.dropped>priorDropped)issues.set("drop","New dropped input chunks: "+(p.dropped-priorDropped));
      priorDropped=p.dropped;
      const fallback=p.guardianEnabled?guardianDecision(p.scene,next.filter(h=>p.cameraCheckable(h.slot)),backupRef.current):null;
      if(p.scene!==lastScene){failedSince.current=0;lastScene=p.scene;}
      if(fallback&&(p.isLive||p.recording)){
        if(!failedSince.current)failedSince.current=now;
        if(now-failedSince.current>=3000){
          issues.set("camera","Program camera unavailable or frozen");
          if(armedRef.current&&(!conditions.current.has("camera") || now-failedSince.current>=8000)){
            note("failover","Guardian switched "+p.scene+" to "+fallback);
            if(fallback==="slate")p.emergency();else p.take(fallback);
            failedSince.current=0;
          }
        }
      }else failedSince.current=0;
      for(const [key,value] of issues)if(!conditions.current.has(key))note(key,value);
      conditions.current=new Set(issues.keys());
    },1000);
    return ()=>{clearInterval(interval);for(const cap of isoRef.current){if(cap.rec.state!=="inactive")cap.rec.stop();}};
  },[]);
  function execute(cue:Cue) {
    const p=latest.current;p.onLayers(null);p.take(cue.scene);p.onCaption(cue.caption);p.onGraphics(cue.title,cue.subtitle);
    note("cue","Executed "+cue.scene+" at "+cue.at+"s");
  }
  useEffect(()=>{
    if(!run)return;
    const tick=()=>{
      const t=(performance.now()-started.current)/1000;setElapsed(t);
      for(const cue of dueCues(cues,executed.current,t)){executed.current.add(cue.id);execute(cue);}
      if(cues.length && executed.current.size>=cues.length)setRun(false);
    };
    tick();const id=setInterval(tick,100);return ()=>clearInterval(id);
    // Cue edits are locked during execution.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[run,cues]);
  useEffect(()=>()=>recognition.current?.abort(),[]);
  function startSpeech() {
    type SpeechInstance={lang:string;continuous:boolean;interimResults:boolean;onresult:((ev:{resultIndex:number;results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onerror:((ev:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void};
    const w=window as unknown as {SpeechRecognition?:new()=>SpeechInstance;webkitSpeechRecognition?:new()=>SpeechInstance};
    const Speech=w.SpeechRecognition??w.webkitSpeechRecognition;
    if(!Speech){setMessage("Speech recognition is not supported in this browser.");return;}
    if(!confirm("Live speech recognition may transmit microphone audio to your browser provider. Start automatic captions?"))return;
    try{
      const r=new Speech();r.lang=speechLang;r.continuous=true;r.interimResults=true;
      r.onresult=ev=>{const words=Array.from(ev.results).slice(ev.resultIndex).map(x=>x[0]?.transcript??"").join(" ").slice(-300);setCaption(words);latest.current.onCaption(words);};
      r.onerror=e=>{setMessage("Speech recognition: "+e.error);};
      r.onend=()=>{setSpeechActive(false);recognition.current=null;};
      recognition.current=r;r.start();setSpeechActive(true);
    }catch(e){setMessage(String(e));setSpeechActive(false);}
  }
  async function refresh(){setSaved(await listRecordings());}
  async function withBusy(fn:()=>Promise<void>) {
    if(busy)return;setBusy(true);setMessage("");
    try{await fn();}catch(e){setMessage(String(e));}finally{setBusy(false);}
  }
  function startIso() {
    if(capturing||!iso.length)return;
    const sources=iso.map(slot=>({slot,source:props.cameraStream(slot)})).filter(s=>s.source?.getVideoTracks().some(t=>t.readyState==="live"));
    if(sources.length!==iso.length){setMessage("Connect all selected local cameras first.");return;}
    try{
      for(const {slot,source} of sources) {
        const stream=new MediaStream(source!.getVideoTracks().map(t=>t.clone()));
        const rec=new MediaRecorder(stream,{mimeType:videoMime(),videoBitsPerSecond:5_000_000});
        const journal=new RecordingJournal("ISO-camera-"+(slot+1),rec.mimeType,e=>{setMessage("ISO storage failed: "+e);if(rec.state!=="inactive")rec.stop();});
        const done=new Promise<void>(resolve=>{
          rec.ondataavailable=e=>journal.add(e.data);
          rec.onerror=()=>setMessage("ISO recorder error");
          rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());void journal.close().catch(e=>setMessage(String(e))).finally(resolve);};
        });
        isoRef.current.push({rec,stream,done});
      }
      isoRef.current.forEach(({rec})=>rec.start(1000));setCapturing(true);setMessage("Recording independent video-only ISO files.");
    }catch(e){for(const c of isoRef.current){if(c.rec.state!=="inactive")c.rec.stop();else c.stream.getTracks().forEach(t=>t.stop());}isoRef.current=[];setMessage(String(e));}
  }
  async function stopIso() {
    for(const c of isoRef.current)if(c.rec.state!=="inactive")c.rec.stop();
    await Promise.all(isoRef.current.map(c=>c.done));isoRef.current=[];setCapturing(false);await refresh();
  }
  const current=Number(props.scene.slice(3))-1,suggestion=bestCamera(health.filter(h=>props.cameraCheckable(h.slot)),Number.isFinite(current)?current:-1);
  const tabs=["Guardian","Director","Rundown","Graphics","Audio","Recording","Remote"];
  return <dialog ref={dialog} onCancel={e=>{e.preventDefault();props.close();}} className="m-auto max-h-[92dvh] w-[min(960px,96vw)] rounded-2xl border border-white/15 bg-[#111319] p-0 text-white shadow-2xl backdrop:bg-black/70">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-4">
      <div><h2 className="text-lg font-semibold">Production control</h2><p className="text-xs text-zinc-400">{props.scene.toUpperCase()} · {props.isLive?"ON AIR":"STANDBY"} · {capturing?"ISO REC · ":""}{run?"RUNDOWN RUNNING":""}</p></div>
      <div className="flex gap-2"><button className={button} onClick={()=>{setRun(false);props.onStopReplay();props.onLayers(null);props.emergency();note("emergency","Operator cut to emergency scene");}}>Emergency slate</button><button className={button} onClick={props.close}>Close</button></div>
    </header>
    <nav className="flex flex-wrap gap-2 border-b border-white/10 px-4 py-3">{tabs.map(t=><button key={t} onClick={()=>setTab(t)} aria-pressed={t===tab} className={button+(t===tab?" !bg-[#b81735]":"")}>{t}</button>)}</nav>
    <main className="max-h-[65dvh] space-y-4 overflow-y-auto p-5 text-sm">
      {tab==="Guardian"&&<>
        <h3 className="font-semibold">Broadcast Guardian / Intelligence</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Encoder FPS",props.fps+" / "+props.fpsTarget],["Egress kbps",props.kbps+" / "+props.targetKbps],["Dropped chunks",props.dropped],["Program level",props.masterDb.toFixed(1)+" dBFS"]].map(([k,v])=><div key={k} className="rounded-xl border border-white/10 bg-white/[.04] p-3"><div className="text-xs text-zinc-400">{k}</div><strong className="font-mono">{v}</strong></div>)}</div>
        <label className="flex flex-wrap items-center gap-3"><input type="checkbox" checked={armed} onChange={e=>setArmed(e.target.checked)}/> Arm automatic camera failover <SelectScene value={backup} onChange={setBackup}/></label>
        <p className="text-xs text-zinc-400">Arming is optional and resets on reload. A missing or stalled local camera on Program triggers the selected healthy backup or emergency slate during recording/streaming. Network camera slots cannot be frame-checked here. Auto-failover pauses during custom compositions and replay.</p>
        <h3>Output quality</h3><label className="flex gap-2 items-center"><input type="checkbox" disabled={props.isLive||props.recording} checked={props.manualQuality} onChange={e=>props.setManualQuality(e.target.checked)}/> Manual encoder quality</label><select aria-label="Encoder quality" className={input} disabled={!props.manualQuality||props.isLive||props.recording} value={props.profile} onChange={e=>props.setProfile(e.target.value as BroadcastEncoderPreset)}>{Object.values(BROADCAST_ENCODER_PROFILES).map(p=><option key={p.id} value={p.id}>{p.label} · {p.videoBitrate}</option>)}</select><p className="text-xs text-zinc-400">High resolutions require suitable hardware, uplink and destination support. Auto mode remains capped at 1080p60.</p><h3>Incident log</h3>
        {!incidents.length&&<p className="text-zinc-400">No incidents logged.</p>}
        {incidents.map(i=><div key={i.id} className="flex items-center justify-between gap-2 border-b border-white/10 py-2"><span><span className="font-mono text-xs text-zinc-400">{new Date(i.at).toLocaleTimeString()} · </span>{i.message}</span><button className={button} disabled={i.ack} onClick={()=>setIncidents(v=>v.map(x=>x.id===i.id?{...x,ack:true}:x))}>{i.ack?"Acknowledged":"Acknowledge"}</button></div>)}
      </>}
      {tab==="Director"&&<>
        <h3 className="font-semibold">Intelligent Director</h3>
        <p className="text-xs text-zinc-400">Recommendations use availability, decoded frame progress, brightness and visual motion. They do not infer speaker identity.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{health.map(h=><div key={h.slot} className="space-y-2 rounded-xl border border-white/10 p-3"><strong>CAM {h.slot+1}</strong><div className={h.ready&&!h.frozen?"text-green-400":"text-amber-400"}>{!props.cameraCheckable(h.slot)?"Not frame-checkable":h.frozen?"Stalled":h.ready?"Ready":"Unavailable"}</div><div className="text-xs text-zinc-400">Light {Math.round(h.brightness*100)}% · motion {Math.round(h.motion*100)}%</div><button className={button} disabled={!props.cameraCheckable(h.slot)||!h.ready||h.frozen} onClick={()=>props.preview(("cam"+(h.slot+1)) as ProductionScene)}>Queue</button></div>)}</div>
        <button className={button} disabled={suggestion===null} onClick={()=>suggestion!==null&&props.preview(("cam"+(suggestion+1)) as ProductionScene)}>Queue recommendation {suggestion!==null?"CAM "+(suggestion+1):""}</button>
        <h3>Custom composition</h3><p className="text-xs text-zinc-400">Layers are stacked back to front. Positions and sizes are percentages of the Program frame. Green key is available for local video layers.</p>
        {draftLayer.map((l,i)=><div key={i} className="flex flex-wrap items-center gap-2"><select className={input} value={l.slot} onChange={e=>setDraftLayer(v=>v.map((x,j)=>j===i?{...x,slot:+e.target.value}:x))}>{Array.from({length:Math.min(6,props.cameraCount)},(_,s)=><option key={s} value={s}>CAM {s+1}</option>)}</select>{(["x","y","w","h"] as const).map(k=><label key={k} className="flex items-center gap-1">{k}<input className={input+" w-16"} type="number" min={0} max={100} value={Math.round(l[k]*100)} onChange={e=>setDraftLayer(v=>v.map((x,j)=>j===i?{...x,[k]:+e.target.value/100}:x))}/></label>)}<label><input type="checkbox" checked={l.key} onChange={e=>setDraftLayer(v=>v.map((x,j)=>j===i?{...x,key:e.target.checked}:x))}/> Key</label><button className={button} onClick={()=>setDraftLayer(v=>v.filter((_,j)=>j!==i))}>Remove</button></div>)}
        <div className="flex gap-2"><button className={button} disabled={draftLayer.length>=6} onClick={()=>setDraftLayer(v=>[...v,{slot:0,x:0,y:0,w:.3,h:.3,key:false}])}>Add layer</button><button className={button} disabled={!draftLayer.length} onClick={()=>props.onLayers(draftLayer.map(normalizeLayer))}>Take composition</button><button className={button} onClick={()=>props.onLayers(null)}>Return to switcher</button></div>
      </>}
      {tab==="Rundown"&&<>
        <h3>Production Automation</h3><p className="text-xs text-zinc-400">Cues run relative to the moment you press Start. Each cue takes its scene, title and caption. Review every cue before starting.</p>
        <div className="flex flex-wrap items-center gap-2"><label>At seconds <input type="number" min={0} className={input+" w-24"} value={cueAt} onChange={e=>setCueAt(+e.target.value)}/></label><SelectScene value={cueScene} onChange={setCueScene}/><input placeholder="Lower third" value={cueTitle} onChange={e=>setCueTitle(e.target.value)} className={input}/><input placeholder="Caption" value={cueCaption} onChange={e=>setCueCaption(e.target.value)} className={input}/><button className={button} disabled={run||cueAt<0||cueAt>86400||cues.length>=250} onClick={()=>setCues(v=>[...v,{id:crypto.randomUUID(),at:cueAt,scene:cueScene,title:cueTitle,subtitle:"",caption:cueCaption}].sort((a,b)=>a.at-b.at))}>Add cue</button></div>
        <div className="space-y-2">{cues.map(c=><div key={c.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-white/10 p-2"><span className="font-mono">{c.at}s</span><b>{c.scene}</b><span className="flex-1 text-zinc-400">{c.title||c.caption}</span><button disabled={run} className={button} onClick={()=>execute(c)}>Take now</button><button disabled={run} className={button} onClick={()=>setCues(v=>v.filter(x=>x.id!==c.id))}>Remove</button></div>)}</div>
        <button className={button} disabled={run||!cues.length} onClick={()=>{executed.current.clear();started.current=performance.now();setElapsed(0);setRun(true);}}>Start rundown</button> <button className={button} disabled={!run} onClick={()=>setRun(false)}>Stop rundown</button> <span>{elapsed.toFixed(1)} s</span>
        <label className="block text-xs text-zinc-400">Import cue JSON <input disabled={run} type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];if(f)void withBusy(async()=>setCues(validateCues(JSON.parse(await f.text()))));}}/></label>
        <button className={button} onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(cues,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="DRIX-rundown.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}}>Export cues</button>
      </>}
      {tab==="Graphics"&&<>
        <h3>Live caption and graphic control</h3><p className="text-xs text-zinc-400">Enter operator captions, including translated text. They are burned into Program video. Manual entry stays local. Optional automatic captions use browser speech recognition, which may send microphone audio to the browser provider.</p>
        <textarea rows={3} className={input+" w-full"} maxLength={300} value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Caption text"/>
        <div className="flex gap-2"><button className={button} onClick={()=>props.onCaption(caption)}>Take caption</button><button className={button} onClick={()=>props.onCaption("")}>Clear caption</button></div>
        <div className="flex flex-wrap items-center gap-2"><select aria-label="Caption language" className={input} disabled={speechActive} value={speechLang} onChange={e=>setSpeechLang(e.target.value)}>{[["en-ZA","English (South Africa)"],["en-US","English (US)"],["af-ZA","Afrikaans"],["zu-ZA","isiZulu"],["fr-FR","French"],["es-ES","Spanish"]].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select><button className={button} onClick={()=>speechActive?recognition.current?.stop():startSpeech()}>{speechActive?"Stop automatic captions":"Start automatic captions"}</button></div><p className="text-xs text-zinc-400">Recognition and language support depend on the browser; these are microphone captions, not translation or the full Program mix.</p><h3>Lower third</h3><input className={input+" w-full"} maxLength={100} placeholder="Name / title" value={title} onChange={e=>setTitle(e.target.value)}/><input className={input+" w-full"} maxLength={140} placeholder="Subtitle" value={subtitle} onChange={e=>setSubtitle(e.target.value)}/><button className={button} onClick={()=>props.onGraphics(title,subtitle)}>Take graphic</button> <button className={button} onClick={()=>props.onGraphics("","")}>Clear graphic</button>
      </>}
      {tab==="Audio"&&<>
        <h3>Audio synchronization and output levels</h3><label className="flex gap-2 items-center"><input type="checkbox" checked={props.minusMic} onChange={e=>props.setMinusMic(e.target.checked)}/> Headphone mix-minus (exclude own microphone)</label><p className="text-xs text-zinc-400">The external input has its own sync delay in Audio. These controls apply to the microphone, local Program recording and headphone monitoring.</p>
        {([["Mic delay (ms)",props.micDelay,500,1,props.setMicDelay],["Recording trim",props.recordGain,2,.01,props.setRecordGain],["Monitor trim",props.monitorGain,1,.01,props.setMonitorGain]] as const).map(([label,value,max,step,change])=><label key={label} className="flex gap-3 items-center">{label}<input type="range" min={0} max={max} step={step} value={value} onChange={e=>change(+e.target.value)}/><span className="font-mono">{value}</span></label>)}
      </>}
      {tab==="Recording"&&<>
        <h3>Independent camera recording</h3><p className="text-xs text-zinc-400">Capture local connected cameras to independent video-only WebM files. Program audio/video is recorded separately using the regular Record control. Chunks are stored locally every second.</p>
        <div className="flex flex-wrap gap-3">{health.map(h=><label key={h.slot}><input type="checkbox" checked={iso.includes(h.slot)} disabled={capturing||!props.cameraStream(h.slot)} onChange={e=>setIso(v=>e.target.checked?[...v,h.slot]:v.filter(x=>x!==h.slot))}/> CAM {h.slot+1}</label>)}</div>
        {capturing?<button className={button} disabled={busy} onClick={()=>void withBusy(stopIso)}>Stop ISO</button>:<button className={button} disabled={!iso.length} onClick={startIso}>Start ISO recordings</button>}
        <h3>Local recordings and recovery</h3><button className={button} onClick={()=>void withBusy(refresh)}>Refresh recordings</button>
        {[...saved].sort((a,b)=>b.created-a.created).map(r=><div key={r.id} className="flex flex-wrap gap-2 items-center border-b border-white/10 py-2"><span className="flex-1">{r.name} · {(r.bytes/1048576).toFixed(1)} MB · {r.closed?"Finalized":"Open / interrupted"}</span><button className={button} disabled={busy||!r.count} onClick={()=>void withBusy(async()=>downloadRecording(await readRecording(r.id),r.name+"-"+r.created))}>Download</button>{r.closed&&r.count>0&&<button className={button} disabled={busy} onClick={()=>void withBusy(async()=>props.onReplay(await readRecording(r.id),.5))}>Take ½× replay</button>}<button className={button} disabled={busy||capturing||props.recording} onClick={()=>{if(confirm("Delete these local recording chunks?"))void withBusy(async()=>{await deleteRecording(r.id);await refresh();});}}>Delete</button></div>)}
      </>}
      {tab==="Remote"&&<>
        <h3>Remote Production</h3><p className="text-zinc-400">Generate a paired operator link and approve the device before it can control the switcher or mixer. Assigned remote phone/network cameras are configured through Cameras.</p><button className={button} onClick={()=>{props.close();props.onRemote();}}>Open remote pairing</button>
      </>}
    </main>
    <footer role="status" className="border-t border-white/10 p-4 text-xs text-zinc-400">{message||"Local production controls"}{busy?" · Working…":""}</footer>
  </dialog>;
}
