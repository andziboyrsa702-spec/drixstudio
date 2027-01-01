import { speakers, checkFrames, type Layout } from "./audio-delivery";
import { scheduleEnvelope, scheduleTrackAutomation } from "./audio-timeline";
import type { DawTrack, TrackAutomation } from "./audio-studio-helpers";

const positions:Record<string,[number,number,number]>={
  FL:[-1,0,-1],FR:[1,0,-1],FC:[0,0,-1],LFE:[0,0,-1],BL:[-1,0,1],BR:[1,0,1],
  SL:[-1,0,0],SR:[1,0,0],TFL:[-1,1,-1],TFR:[1,1,-1],TBL:[-1,1,1],TBR:[1,1,1]
};

export function destination(track:DawTrack,layout:Layout) {
  return track.speaker && speakers[layout].includes(track.speaker)?track.speaker:track.pan<-.2?"FL":track.pan>.2?"FR":"FC";
}

export async function renderBed(tracks:DawTrack[],lanes:Record<string,TrackAutomation>,layout:Layout,rate:number,duration:number,binaural:boolean) {
  const labels=speakers[layout];
  const count=binaural?2:labels.length;
  const frames=Math.ceil(duration*rate);
  checkFrames(frames,count,4);
  if(frames*count*4>512*1024**2) throw Error("This bed exceeds 512 MiB. Shorten the session or lower the sample rate.");
  const ctx=new OfflineAudioContext(count,frames,rate);
  const merger=ctx.createChannelMerger(count);
  if(!binaural) merger.connect(ctx.destination);
  const solo=tracks.some(t=>t.solo);
  for(const t of tracks) {
    if(t.muted || (solo&&!t.solo)) continue;
    const speaker=destination(t,layout);
    const src=ctx.createBufferSource();
    src.buffer=t.buffer;
    const clip=ctx.createGain(),fader=ctx.createGain();
    clip.channelCountMode="explicit";clip.channelCount=1;
    scheduleEnvelope(clip.gain,t,t.offset,0);
    scheduleTrackAutomation(fader.gain,lanes[t.id]?.volume??[],t.offset,t.offset,t.volume,0,2);
    const polarity=ctx.createGain();polarity.gain.value=t.inverted?-1:1;
    src.connect(polarity).connect(clip).connect(fader);
    if(speaker==="LFE") {
      const filter=ctx.createBiquadFilter();
      filter.type="lowpass";filter.frequency.value=120;filter.Q.value=-3;
      fader.connect(filter);
      if(binaural) filter.connect(ctx.destination);
      else filter.connect(merger,0,3);
    } else if(binaural) {
      const spatial=ctx.createPanner();
      spatial.panningModel="HRTF";spatial.rolloffFactor=0;
      const [x,y,z]=positions[speaker];
      spatial.positionX.value=x;spatial.positionY.value=y;spatial.positionZ.value=z;
      fader.connect(spatial).connect(ctx.destination);
    } else fader.connect(merger,0,labels.indexOf(speaker));
    src.start(t.offset,t.trimStart,t.trimEnd-t.trimStart);
  }
  const output=await ctx.startRendering();
  return Array.from({length:count},(_,i)=>output.getChannelData(i));
}
