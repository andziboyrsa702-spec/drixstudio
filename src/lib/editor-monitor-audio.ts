/** Post-mix sample-peak and RMS; not a true-peak or LUFS meter. */
export function sampleLevels(buffer:ArrayLike<number>){
 let peak=0,sum=0;for(let i=0;i<buffer.length;i++){const value=buffer[i];peak=Math.max(peak,Math.abs(value));sum+=value*value;}
 const db=(n:number)=>n<=0?-90:Math.max(-90,20*Math.log10(n));
 return {peak:db(peak),rms:db(Math.sqrt(sum/Math.max(1,buffer.length)))};
}
export class EditorMonitorAudio{
 readonly ctx:AudioContext;
 readonly bus:GainNode;
 readonly meters:AnalyserNode[];
 private samples:Float32Array<ArrayBuffer>;
 private audio=new Map<HTMLAudioElement,MediaElementAudioSourceNode>();
 constructor(){
  this.ctx=new AudioContext();this.bus=this.ctx.createGain();this.bus.channelCount=2;this.bus.channelCountMode="explicit";
  this.bus.connect(this.ctx.destination);
  const splitter=this.ctx.createChannelSplitter(2);this.bus.connect(splitter);
  this.meters=[0,1].map(index=>{const meter=this.ctx.createAnalyser();meter.fftSize=2048;splitter.connect(meter,index);return meter;});
  this.samples=new Float32Array(2048);
 }
 connectAudio(element:HTMLAudioElement){
  if(this.audio.has(element))return;
  const source=this.ctx.createMediaElementSource(element);source.connect(this.bus);this.audio.set(element,source);
 }
 prune(){for(const [el,node] of this.audio)if(!el.isConnected){node.disconnect();this.audio.delete(el);}}
 read(){return this.meters.map(m=>{m.getFloatTimeDomainData(this.samples);return sampleLevels(this.samples);});}
 close(){for(const node of this.audio.values())node.disconnect();this.audio.clear();void this.ctx.close().catch(()=>{});}
}
