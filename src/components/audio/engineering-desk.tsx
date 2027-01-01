"use client";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { studioKeys,defaultKeys,isKeyMap } from "@/lib/audio-shortcuts";
import { RepairPanel } from "./repair-panel";
import { DeliveryPanel } from "./delivery-panel";
import { AutomationLaneEditor } from "./automation-lane-editor";
import { AUDIO_GROUPS, type TrackGroup, type GroupBusSettings, type TrackAutomation, type DawTrack } from "@/lib/audio-studio-helpers";
import { busPath, valueAtAutomation, writeGesture, type AutomationPoint } from "@/lib/audio-timeline";
import { discardTake, listTakes, recoverTake } from "@/lib/audio-journal";
import { download } from "@/lib/audio-lab-client";
import { encodeWavWithFormat } from "@/lib/audio-dsp-engine";

type Props=Omit<ComponentProps<typeof DeliveryPanel>,"run"> & Pick<ComponentProps<typeof RepairPanel>,"context"|"commit"|"split"> & {
  track:DawTrack|null;select:(id:string)=>void;close:()=>void;
  routes:Record<string,TrackGroup|"master">;buses:Record<string,GroupBusSettings>;
  route:(id:string,bus:TrackGroup|"master")=>void;bus:(id:string,b:GroupBusSettings)=>void;
  automate:(id:string,a:TrackAutomation)=>void;play:()=>void;playing:boolean;time:number;
  workspaceKey:string;legacyWorkspaceKey:string;session:()=>unknown;restore:(json:string)=>void;recover:(wav:ArrayBuffer,offset:number)=>Promise<void>;
  keys:Record<string,string>;changeKeys:(keys:Record<string,string>)=>void;
  missing:string[];relink:(i:number,file:File)=>Promise<void>;
};
const tabs=["Mix","Automation","Repair","Delivery","Recovery","Settings"];
function versionKeys(workspaceKey:string) {
  return Object.keys(localStorage).filter(key=>key.startsWith(workspaceKey+".version.")||key===workspaceKey+".backup").sort().reverse();
}
function Automation({track,tracks,time,playing,play,lanes,automate,duration}:Props & {track:DawTrack}) {
  const [key,setKey]=useState<"volume"|"pan">("volume");
  const [mode,setMode]=useState<"read"|"touch"|"latch"|"write">("read");
  const [source,setSource]=useState("");
  const [held,setHeld]=useState<number>();
  const gesture=useRef<AutomationPoint[]>([]);
  const original=useRef<AutomationPoint[]>([]);
  const lastTime=useRef(time);
  const lane=lanes[track.id]??{volume:[],pan:[]};
  const points=lane[key],min=key==="pan"?-1:0,max=key==="pan"?1:2;
  const change=(points:AutomationPoint[])=>automate(track.id,{...lane,[key]:points});
  function record(value:number,at:number) {
    if(!gesture.current.length) original.current=points;
    const point={value,time:at};
    if(gesture.current.at(-1)?.time===at) gesture.current.pop();
    gesture.current.push(point);
    change(writeGesture(original.current,gesture.current,mode==="read"?"touch":mode,track[key],at));
    setHeld(value);
  }
  function release() {gesture.current=[];setHeld(undefined);}
  useEffect(()=>{
    if(!playing || time<lastTime.current) {
      if(gesture.current.length) release();
    } else if(mode==="write" && held===undefined) record(valueAtAutomation(points,time,track[key]),time);
    else if(held!==undefined && time-lastTime.current>=.05) record(held,time);
    else if(playing && time>=lastTime.current) return;
    lastTime.current=time;
  // Record at most 20 control events per second from the audio-clock playhead.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[time,playing]);
  const current=held??valueAtAutomation(points,time,track[key]);
  return <>
    <h3>Automation · {time.toFixed(2)} s</h3>
    <div>
      <select aria-label="Parameter" disabled={playing} value={key} onChange={e=>setKey(e.target.value as typeof key)}><option value="volume">Volume</option><option value="pan">Pan</option></select>
      <select aria-label="Mode" disabled={playing} value={mode} onChange={e=>setMode(e.target.value as typeof mode)}>{["read","touch","latch","write"].map(m=><option key={m}>{m}</option>)}</select>
      <button onClick={play}>{playing?"Stop":"Play"}</button>
      <label>Live fader · {current.toFixed(2)}<input aria-label="Live automation fader" type="range" disabled={!playing||mode==="read"} min={min} max={max} step=".01" value={current}
        onChange={e=>record(+e.target.value,time)} onPointerUp={()=>{if(mode==="touch")release();}} onKeyUp={()=>{if(mode==="touch")release();}} onBlur={()=>{if(mode==="touch")release();}}/></label>
    </div>
    <p>Touch returns on release. Latch holds the last change until stop. Write overwrites from playback start. Stop before editing the curve.</p>
    <fieldset disabled={playing} style={{pointerEvents:playing?"none":"auto"}}>
      <AutomationLaneEditor label={key} points={points} duration={duration} minValue={min} maxValue={max} cursorTime={time} onChange={change}/>
      <div>{(["linear","smooth","step"] as const).map(curve=><button key={curve} disabled={!points.length} onClick={()=>change(points.map(p=>({...p,curve})))}>{curve==="smooth"?"Smooth Bézier":curve}</button>)}
        {[-.05,.05].map(d=><button key={d} onClick={()=>change(points.map(p=>({...p,value:Math.min(max,Math.max(min,p.value+d))})))}>Trim {d>0?"+":""}{d}</button>)}
        <select value={source} aria-label="Copy from" onChange={e=>setSource(e.target.value)}><option value="">Copy from…</option>{tracks.filter(t=>t.id!==track.id&&lanes[t.id]?.[key]?.length).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <button disabled={!lanes[source]?.[key]?.length} onClick={()=>change(lanes[source][key].map(p=>({...p})))}>Replace lane</button>
      </div>
    </fieldset>
  </>;
}

export function EngineeringDesk(props:Props) {
  const {tracks,track,buses,routes,route,bus,patch,close,playing,play}=props;
  const versionPrefix=props.workspaceKey+".version.";
  const dialog=useRef<HTMLDialogElement>(null);
  const [tab,setTab]=useState(track?"Mix":"Recovery");
  const [bindings,setBindings]=useState(props.keys);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [versions,setVersions]=useState<string[]>([]);
  const [takes,setTakes]=useState<string[]>([]);
  const [name,setName]=useState("");
  const job=useRef<AbortController|null>(null);
  useEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    try {setVersions(versionKeys(props.workspaceKey));} catch {setMessage("Local versions unavailable.");}
    void listTakes().then(setTakes).catch(()=>setMessage("Recording recovery unavailable."));
    return ()=>{node.close();job.current?.abort();};
  },[props.workspaceKey]);
  async function run(fn:(signal:AbortSignal)=>Promise<string>) {
    if(job.current) return;
    const controller=new AbortController();
    job.current=controller;setBusy(true);setMessage("Working…");
    try {setMessage(await fn(controller.signal));}
    catch(e){setMessage(controller.signal.aborted?"Cancelled":String(e));}
    finally{job.current=null;setBusy(false);}
  }
  const bytes=Array.from(new Set(tracks.map(t=>t.buffer))).reduce((sum,b)=>sum+b.length*b.numberOfChannels*4,0);
  return <dialog ref={dialog} className="engineering" aria-labelledby="engineering-title" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <header><h2 id="engineering-title">Audio engineering</h2>
      <span>{tracks.length} clips · {(bytes/1048576).toFixed(1)} MiB source PCM</span>
      <button disabled={busy} onClick={close}>Close</button>
    </header>
    <nav>{tabs.map(t=><button key={t} aria-pressed={t===tab} disabled={busy||playing||(!track&&t!=="Recovery"&&t!=="Settings")} onClick={()=>{setMessage("");setTab(t);}}>{t}</button>)}</nav>
    <main>
      <fieldset disabled={busy}>
        {track && ["Automation","Repair"].includes(tab)&&<div><label>Clip<select value={track.id} disabled={playing} onChange={e=>props.select(e.target.value)}>{tracks.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></div>}
        {tab==="Mix"&&<>
          <div><button onClick={play}>{playing?"Stop":"Play mix"}</button><span>{props.time.toFixed(2)} s</span></div>
          <h3>Signal routing</h3>
          <table><thead><tr><th>Clip</th><th>Output</th><th>Polarity</th><th>Path</th></tr></thead>
            <tbody>{tracks.map(t=>{
              const out=routes[t.id]??(t.group==="Master"?"master":t.group);
              const path=busPath(buses,out);
              return <tr key={t.id}><td><input type="color" aria-label={t.name+" colour"} value={t.color??"#cb1941"} onChange={e=>patch(t.id,{color:e.target.value})}/> {t.name}</td>
                <td><select aria-label={t.name+" output"} value={out} onChange={e=>route(t.id,e.target.value as TrackGroup|"master")}>{[...AUDIO_GROUPS,"master"].map(k=><option key={k}>{k}</option>)}</select></td>
                <td><button aria-pressed={!!t.inverted} onClick={()=>patch(t.id,{inverted:!t.inverted})}>{t.inverted?"Inverted":"Normal"}</button></td>
                <td>{[...path.path,"Master"].join(" → ")} {path.invalid?"· invalid":!path.gain||t.muted||tracks.some(c=>c.solo)&&!t.solo?"· silent":""}</td></tr>;
            })}</tbody></table>
          <h3>Group level and mute links</h3>
          <p>Parent gain and mute apply to the entire linked group. Sends remain independent.</p>
          {AUDIO_GROUPS.map(k=>{
            const b=buses[k]??{gain:1,muted:false};
            return <div key={k}><label>{k}<input type="range" min="0" max="1.5" step=".01" value={b.gain} onChange={e=>bus(k,{...b,gain:+e.target.value})}/>{Math.round(b.gain*100)}%</label>
              <button aria-pressed={b.muted} onClick={()=>bus(k,{...b,muted:!b.muted})}>Mute</button>
              <label>Parent<select value={b.parent??"master"} onChange={e=>bus(k,{...b,parent:e.target.value})}>
                {["master",...AUDIO_GROUPS].filter(parent=>!busPath({...buses,[k]:{...b,parent}},k).invalid).map(p=><option key={p}>{p}</option>)}
              </select></label></div>;
          })}
        </>}
        {track&&tab==="Automation"&&<Automation {...props} key={track.id} track={track}/>}
        {track&&tab==="Repair"&&<RepairPanel {...props} key={track.id} track={track} run={run}/>}
        {tab==="Delivery"&&<DeliveryPanel {...props} run={run}/>}
        {tab==="Settings"&&<>
          <h3>Keyboard shortcuts</h3>
          <p>Use a different letter for each command. Space controls playback. Your assignments are stored on this workstation.</p>
          <div>{Object.entries(studioKeys).map(([key,label])=><label key={key}>{label}
            <input value={bindings[key]} style={{width:46}} maxLength={1} onFocus={e=>e.target.select()} onChange={e=>setBindings({...bindings,[key]:e.target.value.toLowerCase()})}/>
          </label>)}</div>
          <div><button onClick={()=>setBindings(defaultKeys)}>Reset letters</button>
            <button disabled={!isKeyMap(bindings)} onClick={()=>run(async()=>{props.changeKeys(bindings);return "Shortcuts saved.";})}>Save shortcuts</button></div>
        </>}
        {tab==="Recovery"&&<>
          <h3>Session versions</h3>
          <p>Versions refer to audio on this workstation. The ZIP includes source audio and a session manifest for manual transfer.</p>
          <div><input placeholder="Version name" value={name} onChange={e=>setName(e.target.value)}/>
            <button disabled={!tracks.length} onClick={()=>run(async()=>{
              const data=props.session();
              if(tracks.some(t=>!t.localAudioKey&&!t.assetId)) throw Error("Some sources are temporary. Use the ZIP archive for these clips.");
              localStorage.setItem(versionPrefix+new Date().toISOString()+" "+name,JSON.stringify(data));
              setVersions(versionKeys(props.workspaceKey));return "Version saved.";
            })}>Save version</button>
            <button disabled={!tracks.length} onClick={()=>run(async signal=>{
              const {default:Zip}=await import("jszip");
              if(tracks.reduce((sum,t)=>sum+t.buffer.length*t.buffer.numberOfChannels*4,0)>512*1024**2) throw Error("Archive exceeds 512 MiB.");
              const zip=new Zip();
              zip.file("session.json",JSON.stringify(props.session(),null,2));
              const files=[];
              for(const [i,t] of tracks.entries()) {
                signal.throwIfAborted();
                const path="sources/"+(i+1)+".wav";
                const {buffer,originalBuffer,peaks,...settings}=t;
                void originalBuffer;void peaks;
                files.push({path,settings});
                zip.file(path,encodeWavWithFormat(Array.from({length:buffer.numberOfChannels},(_,j)=>buffer.getChannelData(j)),buffer.sampleRate,32));
                await new Promise(r=>setTimeout(r,0));
              }
              zip.file("sources.json",JSON.stringify(files,null,2));
              const blob=await zip.generateAsync({type:"blob"});signal.throwIfAborted();
              download(blob,"DRIX-session.zip");return "Archive downloaded.";
            })}>Archive ZIP</button></div>
          {versions.map(key=><div key={key}><span>{key.endsWith(".backup")?"Previous session":key.slice(versionPrefix.length)}</span>
            <button onClick={()=>run(async()=>{
              const json=localStorage.getItem(key);
              if(!json)throw Error("Version unavailable");
              if(confirm("Replace the current session with this version?"))props.restore(json);
              return "";
            })}>Restore version</button>
            <button onClick={()=>run(async()=>{if(confirm("Delete this version?"))localStorage.removeItem(key);setVersions(versionKeys(props.workspaceKey));return "";})}>Delete</button></div>)}
          <button onClick={()=>run(async()=>{
            if(!confirm("Older local sessions were not tied to an account. Only restore if this is your session on this device."))return "";
            const json=localStorage.getItem(props.legacyWorkspaceKey)??localStorage.getItem(props.legacyWorkspaceKey+".backup");
            if(!json)return "No older local draft found.";
            props.restore(json);return "Older draft restored.";
          })}>Recover older local draft</button>
          {!!props.missing.length&&<h3>Missing sources</h3>}
          {props.missing.map((label,i)=><div key={i}><label>Relink {label}<input type="file" accept="audio/*" onChange={e=>{
            const file=e.target.files?.[0];if(file)void run(async()=>{await props.relink(i,file);return "Relinked "+label;});
          }}/></label></div>)}
          <h3>Interrupted microphone takes</h3>
          {!takes.length&&<p>No checkpoints found.</p>}
          {takes.map(id=><div key={id}>{new Date(Number(id.split("-")[0])).toLocaleString()}
            <button onClick={()=>run(async()=>{const t=await recoverTake(id);await props.recover(t.wav,t.offset);return "Added recovered take. Check playback before deleting its checkpoint.";})}>Recover copy</button>
            <button onClick={()=>run(async()=>{if(confirm("Delete this recording checkpoint?"))await discardTake(id);setTakes(await listTakes());return "";})}>Delete checkpoint</button></div>)}
        </>}
      </fieldset>
    </main>
    <footer role="status">{message||"Local processing"}{busy&&<button onClick={()=>{job.current?.abort();setMessage("Stopping after current operation…");}}>Cancel</button>}</footer>
  </dialog>;
}
