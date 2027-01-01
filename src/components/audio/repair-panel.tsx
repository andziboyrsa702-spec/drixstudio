"use client";
import { useEffect, useRef, useState } from "react";
import type { DawTrack } from "@/lib/audio-studio-helpers";
import { excerpt, runAudioJob, toBuffer } from "@/lib/audio-lab-client";
import type { Result } from "@/lib/audio-lab.worker";

type Inspection=Extract<Result,{pixels:Uint8Array}>;
type Props={
  track:DawTrack; tracks:DawTrack[]; context:()=>AudioContext;
  patch:(id:string,change:Partial<DawTrack>)=>void;
  commit:(b:AudioBuffer)=>Promise<void>; split:(t:number)=>void;
  run:(fn:(signal:AbortSignal)=>Promise<string>)=>void;
};

export function RepairPanel({track,tracks,context,commit,split,run,patch}:Props) {
  const duration=track.trimEnd-track.trimStart;
  const [sampleUnits,setSampleUnits]=useState(false);
  const unit=sampleUnits?track.buffer.sampleRate:1;
  const [start,setStart]=useState(0),[end,setEnd]=useState(Math.min(15,duration));
  const [low,setLow]=useState(700),[high,setHigh]=useState(1500),[db,setDb]=useState(-12);
  const [stretch,setStretch]=useState(100);
  const [view,setView]=useState<Inspection>();
  const [candidate,setCandidate]=useState<AudioBuffer>();
  const [refId,setRefId]=useState("");
  const [comparison,setComparison]=useState<{audio:AudioBuffer;metrics:Inspection["report"]}>();
  const canvas=useRef<HTMLCanvasElement>(null);
  const player=useRef<AudioBufferSourceNode|null>(null);
  const anchor=useRef<number|null>(null);
  const nyquist=track.buffer.sampleRate/2;
  const current=view?.report;
  const reference=comparison?.metrics;
  const target=Math.min(current?.lufs??0,reference?.lufs??0);
  useEffect(()=>()=>{player.current?.stop();},[]);
  useEffect(()=>{
    const ctx=canvas.current?.getContext("2d");
    if(!ctx || !view) return;
    const image=ctx.createImageData(480,160);
    view.pixels.forEach((v,i)=>image.data.set([Math.max(8,v*2-180),12+v,24+v*1.4,255],4*i));
    ctx.putImageData(image,0,0);
    const y=(hz:number)=>160*(1-Math.sqrt(hz/nyquist));
    ctx.fillStyle="#ffac4055";
    ctx.fillRect(0,y(high),480,y(low)-y(high));
  },[view,low,high,nyquist]);

  function invalidate() {setView(undefined);setCandidate(undefined);setComparison(undefined);player.current?.stop();}
  async function audition(b:AudioBuffer,level=0) {
    const ctx=context();
    await ctx.resume();
    player.current?.stop();
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=b;gain.gain.value=10**(level/20);
    src.connect(gain).connect(ctx.destination);
    src.start();player.current=src;
    return "Playing selected source audio without mixer processing.";
  }
  function hz(e:React.PointerEvent<HTMLCanvasElement>) {
    const rect=e.currentTarget.getBoundingClientRect();
    return Math.round(nyquist*Math.max(0,Math.min(1,1-(e.clientY-rect.top)/rect.height))**2);
  }
  return <>
    <h3>Inspect source audio</h3>
    <p>Times are relative to the trimmed clip. Inspect up to 60 seconds at a time. Reference analysis uses the start of the other clip.</p>
    <div>
      <label><input type="checkbox" checked={sampleUnits} onChange={e=>setSampleUnits(e.target.checked)}/> Samples</label>
      <label>From · {sampleUnits?"frames":"s"}<input type="number" step={sampleUnits?1:.001} value={sampleUnits?Math.round(start*unit):start} onChange={e=>{invalidate();setStart(+e.target.value/unit);}}/></label>
      <label>To · {sampleUnits?"frames":"s"}<input type="number" step={sampleUnits?1:.001} value={sampleUnits?Math.round(end*unit):end} onChange={e=>{invalidate();setEnd(+e.target.value/unit);}}/></label>
      <select aria-label="Reference clip" value={refId} onChange={e=>{invalidate();setRefId(e.target.value);}}>
        <option value="">No reference</option>
        {tracks.filter(t=>t.id!==track.id).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <button onClick={()=>run(async signal=>{
        invalidate();
        const ref=tracks.find(t=>t.id===refId);
        const b=ref?excerpt(ref,0,Math.min(end-start,ref.trimEnd-ref.trimStart)):null;
        const audio=b?toBuffer(b.channels,b.rate):null;
        const [result,other]=await Promise.all([
          runAudioJob({...excerpt(track,start,end),operation:"inspect"},signal),
          b?runAudioJob({...b,operation:"report"},signal):null
        ]);
        if(!result.pixels) throw Error("Inspection failed");
        setView(result);
        if(audio && other?.report) setComparison({audio,metrics:other.report});
        return "Drag vertically on the spectrum to select a frequency band.";
      })}>Analyse range</button>
    </div>
    {view && current && <>
      <canvas ref={canvas} width={480} height={160} aria-label="Spectrogram, low frequencies at bottom"
        onPointerDown={e=>{anchor.current=hz(e);e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{if(anchor.current===null)return;setCandidate(undefined);setLow(Math.min(anchor.current,hz(e)));setHigh(Math.max(anchor.current,hz(e)));}}
        onLostPointerCapture={()=>{anchor.current=null;}}/>
      <p>{start.toFixed(3)} – {end.toFixed(3)} s · 0 – {nyquist} Hz · {current.quality.issues.join(" ")}</p>
      {!!view.pitch.length&&<details>
        <summary>Pitch contour · first channel · {view.pitch.length} voiced estimates</summary>
        <p>For a single voice or instrument. Horizontal position follows time. The vertical scale runs from 70 to 600 Hz.</p>
        <svg viewBox="0 0 600 100" aria-label="Estimated pitch contour">
          {view.pitch.map(p=><circle key={p.time} cx={600*p.time/(end-start)} cy={98-95*Math.log(p.hz/70)/Math.log(600/70)} r="2" fill="#6edadf"><title>{p.time.toFixed(2)} s · {p.hz.toFixed(1)} Hz</title></circle>)}
        </svg>
      </details>}
      <table><thead><tr><th>Measurement</th><th>Source</th>{reference&&<><th>Reference</th><th>Difference</th></>}</tr></thead>
        <tbody>{(["lufs","momentaryLufs","shortTermLufs","rmsDb","truePeakDb","phaseCorrelation","crestDb"] as const).map(k=>{
          const a=k==="crestDb"?current.dna.crestDb:current[k],b=k==="crestDb"?reference?.dna.crestDb:reference?.[k];
          return <tr key={k}><td>{k==="truePeakDb"?"Estimated dBTP":k}</td><td>{a.toFixed(2)}</td>{b!==undefined&&<><td>{b.toFixed(2)}</td><td>{(a-b).toFixed(2)}</td></>}</tr>;
        })}</tbody>
        <tbody>{(["lowEnergy","midEnergy","highEnergy"] as const).map((k,i)=>{
          const a=current.dna[k]*100,b=reference?reference.dna[k]*100:0;
          return <tr key={k}><td>{["Low","Mid","High"][i]} band estimate · %</td><td>{a.toFixed(1)}</td>{reference&&<><td>{b.toFixed(1)}</td><td>{(a-b).toFixed(1)}</td></>}</tr>;
        })}</tbody>
      </table>
      {current.lufs> -70&&<div>
        {[-18,...(reference&&reference.lufs> -70?[reference.lufs]:[])].map((lufs,i)=>{
          const trim=Math.min(12,Math.max(-24,Math.min(lufs-current.lufs,-1-current.truePeakDb)));
          return <button key={i} onClick={()=>patch(track.id,{clipGainDb:trim})}>
            {i?"Match reference":"Target −18 LUFS"} · set clip gain to {trim.toFixed(1)} dB
          </button>;
        })}
        <span>Based on this range of the source audio. Check the final master.</span>
      </div>}
      <div>
        <button onClick={()=>run(async()=>audition(toBuffer(excerpt(track,start,end).channels,track.buffer.sampleRate),target-current.lufs))}>Listen A {reference?"· matched":""}</button>
        {comparison&&<button onClick={()=>run(()=>audition(comparison.audio,target-comparison.metrics.lufs))}>Listen B · matched</button>}
        <button onClick={()=>player.current?.stop()}>Stop</button>
      </div>
      <h3>Frequency repair</h3>
      <p>Peak candidates · audition before applying</p>
      <div>{view.peaks.slice(0,5).map(p=><button key={p.frequencyHz} onClick={()=>{setLow(Math.max(0,Math.round(p.frequencyHz*.95)-25));setHigh(Math.min(nyquist,Math.round(p.frequencyHz*1.05)+25));setCandidate(undefined);}}>{p.frequencyHz.toFixed(0)} Hz</button>)}</div>
      <div>
        <label>Low · Hz<input type="number" value={low} onChange={e=>{setLow(+e.target.value);setCandidate(undefined);}}/></label>
        <label>High · Hz<input type="number" value={high} onChange={e=>{setHigh(+e.target.value);setCandidate(undefined);}}/></label>
        <label>Gain · dB<input type="number" min={-96} max={0} value={db} onChange={e=>{setDb(+e.target.value);setCandidate(undefined);}}/></label>
        <label>Duration · %<input type="number" min={50} max={200} value={stretch} onChange={e=>{setStretch(+e.target.value);setCandidate(undefined);}}/></label>
        {(["repair","declip","stretch","mute"] as const).map(operation=><button key={operation} onClick={()=>run(async signal=>{
          setCandidate(undefined);
          const result=await runAudioJob({...excerpt(track,start,end),operation,ratio:stretch/100,band:{low,high,db}},signal);
          if(!result.audio) throw Error("Repair failed");
          const audio=toBuffer(result.audio,track.buffer.sampleRate);
          setCandidate(audio);
          return audition(audio,target-current.lufs);
        })}>{({repair:"Preview band cut",declip:"Preview de-clip",stretch:"Preview stretch",mute:"Preview silence"})[operation]}</button>)}
        {candidate&&<><button onClick={()=>run(()=>audition(candidate,target-current.lufs))}>Replay edit</button>
          <button onClick={()=>run(async()=>{
            const b=track.buffer;
            const first=Math.round((track.trimStart+start)*b.sampleRate);
            const last=Math.min(b.length,Math.round((track.trimStart+end)*b.sampleRate));
            const copy=new AudioBuffer({length:b.length+candidate.length-(last-first),sampleRate:b.sampleRate,numberOfChannels:b.numberOfChannels});
            for(let i=0;i<b.numberOfChannels;i++) {
              const dest=copy.getChannelData(i),source=b.getChannelData(i);
              dest.set(source.subarray(0,first));
              dest.set(candidate.getChannelData(i),first);
              dest.set(source.subarray(last),first+candidate.length);
            }
            await commit(copy);setEnd(start+candidate.duration);invalidate();return "Applied to a new local copy. Undo restores the previous audio.";
          })}>Apply to copy</button></>}
      </div>
      <h3>Split at an attack</h3>
      <div>{view.attacks.filter(t=>start+t>.05 && start+t<duration-.05).slice(0,20).map(t=><button key={t} onClick={()=>split(track.offset+start+t)}>{(start+t).toFixed(3)} s</button>)}</div>
    </>}
  </>;
}
