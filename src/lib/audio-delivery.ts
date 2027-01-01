import { encodeWavWithFormat, type WavBitDepth } from "./audio-dsp-engine";

export const speakers = {
  "5.1": ["FL","FR","FC","LFE","BL","BR"],
  "7.1": ["FL","FR","FC","LFE","BL","BR","SL","SR"],
  "7.1.4": ["FL","FR","FC","LFE","BL","BR","SL","SR","TFL","TFR","TBL","TBR"]
};
export type Layout = keyof typeof speakers;
const masks:Record<Layout,number>={"5.1":0x3f,"7.1":0x63f,"7.1.4":0x2d63f};

function ascii(view:DataView,offset:number,text:string) {
  for(let i=0;i<text.length;i++) view.setUint8(offset+i,text.charCodeAt(i));
}

export function checkFrames(frames:number,channels:number,bytes:number) {
  if(!Number.isSafeInteger(frames)||frames<=0||frames*channels*bytes>0xffffffff-1024)
    throw Error("Invalid length or file exceeds the 4 GB format limit.");
}

export function ditherPcm(sources:Float32Array[],depth:WavBitDepth) {
  if(depth===32) return sources;
  const step=2**(1-depth);
  return sources.map(c=>Float32Array.from(c,x=>Math.round(x/step+Math.random()-Math.random())*step));
}

// Embed a v0 Broadcast Wave description and, for surround, an explicit
// speaker mask and PCM/float subformat in WAVEFORMATEXTENSIBLE.
export function broadcastWave(channels:Float32Array[],rate:number,depth:WavBitDepth,description:string,layout?:Layout) {
  if(channels.length!==(layout?speakers[layout].length:2) || channels.some(c=>c.length!==channels[0].length)) throw Error("Channel layout mismatch");
  checkFrames(channels[0].length,channels.length,depth/8);
  const raw=encodeWavWithFormat(channels,rate,depth);
  const header=new DataView(new ArrayBuffer(44+(layout?24:0)+610));
  const dataLength=raw.byteLength-44;
  new Uint8Array(header.buffer).set(new Uint8Array(raw,0,36));
  header.setUint32(4,header.byteLength-8+dataLength,true);
  let p=36;
  if(layout) {
    header.setUint32(16,40,true);
    header.setUint16(20,65534,true);
    header.setUint16(36,22,true);
    header.setUint16(38,depth,true);
    header.setUint32(40,masks[layout],true);
    new Uint8Array(header.buffer,44,16).set([depth===32?3:1,0,0,0,0,0,16,0,128,0,0,170,0,56,155,113]);
    p+=24;
  }
  ascii(header,p,"bext");
  header.setUint32(p+4,602,true);
  ascii(header,p+8,description.replace(/[^ -~]/g,"?").slice(0,255));
  ascii(header,p+264,"DRIX STUDIO");
  const date=new Date().toISOString();
  ascii(header,p+328,date.slice(0,10));
  ascii(header,p+338,date.slice(11,19));
  ascii(header,p+610,"data");
  header.setUint32(p+614,dataLength,true);
  return new Blob([header.buffer,new Uint8Array(raw,44)],{type:"audio/wav"});
}

export function encodeAiff(channels:Float32Array[],rate:number,depth:16|24) {
  const n=channels[0].length,count=channels.length,bytes=depth/8;
  checkFrames(n,count,bytes);
  if(channels.some(c=>c.length!==n)||!Number.isInteger(rate)||rate<1) throw Error("Invalid AIFF source");
  const size=n*count*bytes;
  const view=new DataView(new ArrayBuffer(54+size+(size%2)));
  ascii(view,0,"FORM"); view.setUint32(4,view.byteLength-8);
  ascii(view,8,"AIFFCOMM"); view.setUint32(16,18); view.setUint16(20,count);
  view.setUint32(22,n); view.setUint16(26,depth);
  const exp=Math.floor(Math.log2(rate));
  view.setUint16(28,16383+exp); view.setUint32(30,rate*2**(31-exp));
  ascii(view,38,"SSND"); view.setUint32(42,size+8);
  let p=54;
  const scale=2**(depth-1);
  for(let i=0;i<n;i++) for(const c of channels) {
    const v=Math.max(-scale,Math.min(scale-1,Math.round(c[i]*scale)));
    for(let k=bytes-1;k>=0;k--) view.setUint8(p++,v>>(8*k));
  }
  return view.buffer;
}
