"use client";
import {useState} from "react";
import { broadcastWave,ditherPcm,encodeAiff,speakers,type Layout } from "@/lib/audio-delivery";
import { renderBed,destination } from "@/lib/audio-spatial";
import { download,runAudioJob } from "@/lib/audio-lab-client";
import { encodeWavWithFormat,type WavBitDepth } from "@/lib/audio-dsp-engine";
import type { DawTrack,TrackAutomation } from "@/lib/audio-studio-helpers";

type Props={
  tracks:DawTrack[];rate:number;depth:WavBitDepth;duration:number;
  lanes:Record<string,TrackAutomation>;
  patch:(id:string,change:Partial<DawTrack>)=>void;
  render:(stem?:DawTrack,aligned?:boolean)=>Promise<Float32Array[]>;
  run:(fn:(signal:AbortSignal)=>Promise<string>)=>void;
};
export function DeliveryPanel({tracks,rate,depth,duration,lanes,patch,render,run}:Props) {
  const [formats,setFormats]=useState<string[]>([]);
  const encoder=window.drixDesktop?.encodeStereo;
  const [layout,setLayout]=useState<Layout>("5.1");
  const [description,setDescription]=useState("DRIX STUDIO");
  const [dither,setDither]=useState(false);
  const [aiff,setAiff]=useState(false);
  const [stems,setStems]=useState(false);
  const [progress,setProgress]=useState("");
  const [meters,setMeters]=useState<string[]>([]);
  const quantize=(c:Float32Array[])=>dither?ditherPcm(c,depth):c;
  async function batch(signal:AbortSignal) {
    const {default:Zip}=await import("jszip");
    const zip=new Zip();
    const queue=[undefined,...(stems?tracks:[])];
    const report=[];
    const estimate=queue.length*(duration+3)*rate*2*depth/8*((aiff?2:1)+formats.length);
    if(estimate>512*1024**2) throw Error("Estimated package exceeds 512 MiB. Reduce the rate or export fewer formats.");
    for(const [i,t] of queue.entries()) {
      signal.throwIfAborted();
      const title=t?t.name:"Master";
      const base=String(i).padStart(3,"0")+"-"+title.replace(/[^a-z0-9_-]+/ig,"-");
      setProgress(`${i+1} / ${queue.length} · ${title}`);
      const channels=await render(t,true);
      signal.throwIfAborted();
      const samples=quantize(channels);
      const wave=broadcastWave(samples,rate,depth,description+" / "+title);
      if(wave.size!==654+samples[0].length*2*depth/8) throw Error("WAV size verification failed.");
      zip.file(base+".wav",wave);
      if(aiff && depth!==32) zip.file(base+".aiff",encodeAiff(samples,rate,depth));
      if(formats.length && encoder) {
        const pcm=encodeWavWithFormat(channels,rate,32).slice(44);
        for(const format of formats) {
          signal.throwIfAborted();
          const encoded=await encoder(pcm,rate,format);
          if(!encoded.ok || !encoded.data) throw Error(encoded.error??"Local encoding failed");
          zip.file(base+"-"+encoded.rate+"Hz."+format,encoded.data);
        }
      }
      const result=await runAudioJob({channels:samples.map(c=>c.slice()),rate,operation:"report"},signal);
      report.push({name:base,rate,depth,frames:samples[0].length,bytes:wave.size,preEncoding:result.report});
    }
    zip.file("quality.json",JSON.stringify(report,null,2));
    setProgress("Packaging");
    const file=await zip.generateAsync({type:"blob"});
    signal.throwIfAborted();
    download(file,"DRIX-delivery.zip");
    return "Delivery package downloaded. Check quality.json for level and clipping warnings.";
  }
  async function bed(signal:AbortSignal,binaural:boolean) {
    const channels=await renderBed(tracks,lanes,layout,rate,duration,binaural);
    signal.throwIfAborted();
    const labels=binaural?["L","R"]:speakers[layout];
    setMeters(channels.map((c,i)=>{
      let peak=0;for(const v of c) peak=Math.max(peak,Math.abs(v));
      return labels[i]+" "+(peak?(20*Math.log10(peak)).toFixed(1):"−∞")+" dBFS";
    }));
    const audio=quantize(channels);
    const file=binaural?new Blob([encodeWavWithFormat(audio,rate,depth)],{type:"audio/wav"}):broadcastWave(audio,rate,depth,description,layout);
    download(file,"DRIX-"+layout+(binaural?"-headphones":"")+".wav");
    return "Rendered "+labels.join(" · ")+". Check channel peaks below.";
  }
  return <>
    <h3>Delivery package · {rate} Hz / {depth} bit</h3>
    <p>Uses the main export settings. Master includes the mix bus. Aligned stems start at zero and include individual inserts, faders and pan, without group processing, sidechains, sends or mastering.</p>
    <div>
      <label>Broadcast WAV description<input value={description} maxLength={200} onChange={e=>setDescription(e.target.value)}/></label>
      <label><input type="checkbox" checked={stems} onChange={e=>setStems(e.target.checked)}/> All stems including muted clips</label>
      {depth!==32&&<>
        <label><input type="checkbox" checked={dither} onChange={e=>setDither(e.target.checked)}/> TPDF dither</label>
        <label><input type="checkbox" checked={aiff} onChange={e=>setAiff(e.target.checked)}/> Include AIFF</label>
      </>}
      {encoder && ["flac","mp3","aac"].map(format=><label key={format}>
        <input type="checkbox" checked={formats.includes(format)} onChange={e=>setFormats(e.target.checked?[...formats,format]:formats.filter(f=>f!==format))}/>
        {format.toUpperCase()} {format==="mp3"&&rate===96000?"· 48 kHz":""}
      </label>)}
      <button onClick={()=>run(async signal=>{try{return await batch(signal);}finally{setProgress("");}})}>Build ZIP + quality report</button>
      <output>{progress}</output>
    </div>
    <h3>Speaker assignments</h3>
    <p>Separate channel-based render. Each source folds to mono before its assigned speaker. Includes clip fades, volume automation, mute and solo. Freeze inserts first to include their sound. LFE uses a 120 Hz low-pass filter.</p>
    <div>
      <select aria-label="Speaker layout" value={layout} onChange={e=>{setLayout(e.target.value as Layout);setMeters([]);}}>
        {Object.keys(speakers).map(key=><option key={key}>{key}</option>)}
      </select>
      <button onClick={()=>run(signal=>bed(signal,false))}>Render surround WAV</button>
      <button onClick={()=>run(signal=>bed(signal,true))}>Render binaural WAV</button>
    </div>
    <p>{meters.join(" · ")}</p>
    <div>{tracks.map(t=><label key={t.id}>{t.name}
      <select value={destination(t,layout)} onChange={e=>patch(t.id,{speaker:e.target.value})}>
        {speakers[layout].map(key=><option key={key}>{key}</option>)}
      </select>
    </label>)}</div>
  </>;
}
