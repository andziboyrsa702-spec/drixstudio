"use client";
import { useEffect, useRef, useState } from "react";
import { PanelsTopLeft } from "lucide-react";
import { createPortal } from "react-dom";
import type { DawTrack } from "@/lib/audio-studio-helpers";

type Props={
  tracks:DawTrack[];
  levels:Record<string,{left:number;right:number}>;
  change:(id:string,patch:Partial<DawTrack>)=>void;
  play:()=>void;playing:boolean;time:number;
};
export function DetachedMixer({tracks,levels,change,play,playing,time}:Props) {
  const [popup,setPopup]=useState<Window|null>(null);
  const [blocked,setBlocked]=useState(false);
  const [width,setWidth]=useState(148);
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!popup)return;
    const closed=()=>setPopup(null);
    const shutdown=()=>popup.close();
    popup.addEventListener("pagehide",closed);
    window.addEventListener("pagehide",shutdown);
    return ()=>{
      window.removeEventListener("pagehide",shutdown);
      popup.removeEventListener("pagehide",closed);
      if(!popup.closed)popup.close();
    };
  },[popup]);
  function open() {
    if(popup&&!popup.closed){popup.focus();return;}
    const win=window.open("","_blank","popup,width=920,height=560");
    setBlocked(!win);
    if(!win)return;
    win.document.title="DRIX STUDIO · Mixer";
    win.document.body.style.cssText="margin:0;background:#101117;color:#f1f2f5;font:14px system-ui;color-scheme:dark";
    setPopup(win);
  }
  return <>
    <button className="studio-focus" title={popup?"Focus mixer":"Detach mixer"} aria-label={popup?"Focus mixer":"Detach mixer"} onClick={open}><PanelsTopLeft size={16}/></button>
    {blocked&&<span role="status">Mixer window unavailable in this runtime.</span>}
    {popup&&!popup.closed&&createPortal(<div ref={root} style={{padding:18}}>
      <style>{`
        header,main,aside {display:flex;gap:12px;align-items:center}
        header {margin-bottom:22px;flex-wrap:wrap}
        main {overflow-x:auto;align-items:stretch}
        section {border-radius:14px;background:#1c1f29;padding:16px;text-align:center}
        aside {justify-content:center;margin:18px auto}
        strong {display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
        input {accent-color:#fc495f;max-width:100%}
        button {background:#323847;color:white;padding:8px 12px;border:0;border-radius:8px;cursor:pointer}
        button[aria-pressed=true] {background:#b51631}
        meter {writing-mode:vertical-lr;direction:rtl;height:195px;width:16px}
      `}</style>
      <header><b>DRIX / Mixer</b><button onClick={play}>{playing?"Stop":"Play"}</button>
        <span>{time.toFixed(2)} s</span>
        <label>Strip width <input type="range" min="112" max="270" value={width} onChange={e=>setWidth(+e.target.value)}/></label>
        <button onClick={()=>root.current?.requestFullscreen().catch(()=>setBlocked(true))}>Full screen</button>
      </header>
      <main>{tracks.map(t=><section key={t.id} style={{flex:"0 0 auto",width,borderTop:"4px solid "+(t.color??"#ce304e")}}>
        <strong title={t.name}>{t.name}</strong>
        <aside>{(["left","right"] as const).map(k=><meter key={k} aria-label={k} max={1} value={playing?(levels[t.id]?.[k]??0):0}/>)}
          <input type="range" aria-label={t.name+" gain"} min="0" max="2" step=".005" value={t.volume}
            style={{writingMode:"vertical-lr",direction:"rtl",height:195}} onChange={e=>change(t.id,{volume:+e.target.value})}/>
        </aside>
        <div>{t.volume?(20*Math.log10(t.volume)).toFixed(1):"−∞"} dB</div>
        <label>Pan <input type="range" min="-1" max="1" step=".01" value={t.pan} onChange={e=>change(t.id,{pan:+e.target.value})}/></label>
        <aside><button aria-pressed={t.muted} onClick={()=>change(t.id,{muted:!t.muted})}>Mute</button>
          <button aria-pressed={t.solo} onClick={()=>change(t.id,{solo:!t.solo})}>Solo</button></aside>
      </section>)}</main>
    </div>,popup.document.body)}
  </>;
}
