"use client";
import {useEffect,useMemo,useRef} from "react";
type Track={id:string;name:string;buffer:AudioBuffer};
export function SonicField3D({tracks}:{tracks:Track[]}){
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const selected=tracks[0];
 const spectrum=useMemo(()=>{
  if(!selected?.buffer)return [];
  const data=selected.buffer.getChannelData(0),sr=selected.buffer.sampleRate,bins=72,size=512,result:number[]=[];
  const windows=Math.max(1,Math.min(6,Math.floor(data.length/size)));
  for(let b=0;b<bins;b++){
   const frequency=20*Math.pow(Math.max(1,(sr*.48)/20),b/(bins-1));
   const omega=2*Math.PI*frequency/sr,coefficient=2*Math.cos(omega);
   let magnitude=0;
   for(let window=0;window<windows;window++){
    const offset=Math.floor(window*(Math.max(0,data.length-size))/Math.max(1,windows-1));
    let s1=0,s2=0;
    for(let i=0;i<size;i++){const sample=data[offset+i]||0;const s0=sample+coefficient*s1-s2;s2=s1;s1=s0;}
    const power=Math.max(0,s1*s1+s2*s2-coefficient*s1*s2);
    magnitude+=Math.sqrt(power)/size;
   }
   result.push(Math.min(1,magnitude/windows*7));
  }
  return result;
 },[selected?.id,selected?.buffer]);[selected?.id,selected?.buffer]);
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;
  const ctx=canvas.getContext("2d");if(!ctx)return;
  let frame=0,raf=0,alive=true,rotation=0;
  const resize=()=>{const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);};
  resize();const observer=new ResizeObserver(resize);observer.observe(canvas);
  const draw=()=>{
   if(!alive)return;const w=canvas.clientWidth,h=canvas.clientHeight,cx=w*.5,cy=h*.56;
   ctx.clearRect(0,0,w,h);
   const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#07111c");bg.addColorStop(.55,"#101a2c");bg.addColorStop(1,"#080d18");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   const project=(x:number,y:number,z:number)=>{const a=rotation,rx=x*Math.cos(a)-z*Math.sin(a),rz=x*Math.sin(a)+z*Math.cos(a),depth=5.5+rz,scale=3.8/depth;return {x:cx+rx*scale*w*.34,y:cy-y*scale*h*.32+rz*5,scale};};
   ctx.lineWidth=.65;ctx.strokeStyle="rgba(111,153,201,.18)";
   for(let row=0;row<=12;row++){ctx.beginPath();for(let col=0;col<=48;col++){const p=project((col/48-.5)*4.5,-.25,(row/12-.5)*3);if(col===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.stroke();}
   for(let col=0;col<=48;col+=2){ctx.beginPath();for(let row=0;row<=12;row++){const p=project((col/48-.5)*4.5,-.25,(row/12-.5)*3);if(row===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.stroke();}
   const points:{x:number;y:number;scale:number;v:number}[][]=[];
   for(let row=0;row<13;row++){const line=[];for(let col=0;col<73;col++){const idx=Math.min(71,col),v=spectrum[idx]||0,depth=row/12;const ripple=Math.sin(frame*.012+col*.18+row*.4)*.035;const ridge=v*(.34+Math.sin(depth*Math.PI)*.85)+ripple;line.push({...project((col/72-.5)*4.5,ridge,(depth-.5)*3),v});}points.push(line);}
   for(let row=12;row>=0;row--){ctx.beginPath();for(let col=0;col<73;col++){const p=points[row][col];if(col===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}const hue=190+row*4;ctx.strokeStyle=`hsla(${hue},92%,${55+row*.8}%,${.28+row*.035})`;ctx.lineWidth=row===6?1.6:.8;ctx.shadowBlur=row===6?12:4;ctx.shadowColor="rgba(62,190,255,.45)";ctx.stroke();}
   ctx.shadowBlur=0;
   const front=points[12];for(let col=0;col<front.length;col+=3){const p=front[col];ctx.beginPath();ctx.arc(p.x,p.y,1.1+p.v*1.4,0,Math.PI*2);ctx.fillStyle="rgba(126,222,255,.8)";ctx.fill();}
   ctx.fillStyle="rgba(184,202,229,.72)";ctx.font="9px ui-monospace,monospace";ctx.fillText("20 Hz",12,h-12);ctx.fillText("SPECTRAL DEPTH · LIVE 3D PROJECTION",Math.max(12,w*.34),h-12);ctx.fillText("20 kHz",w-54,h-12);
   rotation+=.0018;frame++;raf=requestAnimationFrame(draw);
  };
  raf=requestAnimationFrame(draw);
  return()=>{alive=false;cancelAnimationFrame(raf);observer.disconnect();};
 },[spectrum]);
 return <section className="mt-4 overflow-hidden rounded-xl border border-[#28435d] bg-[#08111d] shadow-[0_16px_60px_rgba(0,0,0,.35)]"><div className="flex items-center justify-between gap-3 border-b border-[#28435d] px-4 py-3"><div><h3 className="text-[12px] font-semibold tracking-[.18em] text-[#d9efff]">DRIX SONIC FIELD · 3D</h3><p className="mt-1 text-[9px] text-[#8daac5]">Frequency terrain · depth projection · slow orbital camera</p></div><span className="rounded-full border border-[#39708f] px-2 py-1 text-[8px] tracking-wider text-[#9edcff]">SPECTRAL MESH</span></div><canvas ref={canvasRef} className="block h-[230px] w-full sm:h-[300px]" aria-label="Animated three-dimensional spectral terrain graph"/><div className="flex flex-wrap justify-between gap-2 border-t border-[#28435d] px-4 py-2 text-[8px] text-[#6f8ca9]"><span>{selected?.name||"No track selected"}</span><span>Amplitude surface · logarithmic bin sampling · perspective rotation</span></div></section>;
}
