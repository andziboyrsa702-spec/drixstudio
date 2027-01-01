/** Fail-closed delivery capability checks. The browser and cloud engines are not interchangeable. */
type R=Record<string,unknown>;
const rec=(v:unknown):R=>v&&typeof v==="object"?v as R:{};
const array=(v:unknown):R[]=>Array.isArray(v)?v.map(rec):[];
const number=(v:unknown,d=0)=>typeof v==="number"&&Number.isFinite(v)?v:d;
const nonzero=(v:unknown)=>Math.abs(number(v))>.0001;
const named=(v:unknown)=>typeof v==="string"&&v!=="none"&&v!=="off"&&v!=="normal";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const EMPTY_EDITOR_DOCUMENT="__drix_document__";
export function activeEditorClips(timeline:unknown):R[]{
 return array(timeline).filter(c=>c.assetId!==EMPTY_EDITOR_DOCUMENT&&!c.disabled);
}
export function editorDeliveryIssues(timeline:unknown,engine:"local"|"cloud",availableAssetIds?:ReadonlySet<string>):string[]{
 const rows=array(timeline),meta=rec(rows[0]?.sequenceMeta),tracks=rec(meta.trackStates),issues=new Set<string>();
 const add=(s:string)=>issues.add(s);
 const clips=activeEditorClips(rows);
 for(const box of array(meta.mosaicBoxes)){if(!["solid","blur","pixelate"].includes(String(box.mode))||![box.x,box.y,box.width,box.height,box.startTime,box.endTime].every(v=>typeof v==="number"&&Number.isFinite(v))||number(box.width)<=0||number(box.height)<=0||number(box.width)>100||number(box.height)>100||number(box.x)<0||number(box.x)>100||number(box.y)<0||number(box.y)>100||number(box.endTime)<=number(box.startTime)||number(box.startTime)<0)add("A privacy cover has invalid geometry or time. Fix it before exporting.");}
 if(!clips.length)add("Add an enabled video clip before exporting.");
 const visible=(c:R)=>tracks[c.trackId==="V2"?"v2Visible":c.trackId==="V3"?"v3Visible":"v1Visible"]!==false;
 const music=array(meta.musicTracks).filter(m=>!m.muted&&tracks[m.trackId==="A3"?"a3Muted":m.trackId==="A1"?"a1Muted":"a2Muted"]!==true);
 const overlays=tracks.v2Visible===false?[]:array(meta.overlays);
 if(tracks.a1Solo||tracks.a2Solo||tracks.a3Solo)add("Audio solo state is not supported in delivery. Clear solo or mute the unwanted tracks.");
 if(meta.masterMuted)add("Master monitor mute is active. Use track mutes to set export audio.");
 if(engine==="local"){
   if(clips.some(c=>!visible(c)))add("Local export cannot preserve hidden video layers and their audio. Use a supported cloud export or explicitly disable the clip.");
   const sorted=[...clips].sort((a,b)=>number(a.startTime)-number(b.startTime));
   const end=(c:R)=>number(c.startTime)+(number(c.trimEnd)-number(c.trimStart))/Math.max(.01,number(c.speed,1));
   for(let i=0;i<sorted.length;i++)for(let j=i+1;j<sorted.length&&number(sorted[j].startTime)<end(sorted[i])-.000001;j++){
     const a=sorted[i],b=sorted[j];
     if((a.trackId??"V1")===(b.trackId??"V1"))add("Overlapping clips on the same video track must be trimmed or moved.");
     for(const c of [a,b]){
       const fx=rec(c.effects);
       if(named(c.transitionIn)||nonzero(fx.vignette)||nonzero(fx.glow)||nonzero(fx.grain)||Object.keys(rec(c.proVfx)).some(k=>{const v=rec(c.proVfx)[k];return typeof v==="number"?nonzero(v):typeof v==="string"?named(v):Boolean(v);})||rec(c.cameraTrack).enabled||c.matteColor)add("Overlapping video layers with transitions, canvas-wide VFX, tracked overlays or colour cards require simplifying those edits before local export.");
     }
     if(rec(meta.canvasBackdrop).mode==="blur")add("Blur backdrop with overlapping video layers is not supported.");
   }
   if(overlays.length>12)add("Local export supports up to twelve image overlays.");
   if(music.some(m=>m.duckOnSpeech))add("Local export does not implement speech-triggered ducking; use cloud audio mixing or disable ducking.");
   if(clips.some(c=>c.reversed&&!rec(c.audio).muted))add("Local reverse video requires muted source audio; reversed source audio is not yet supported.");
 } else {
   if(overlays.length>12)add("Cloud export supports up to twelve image overlays.");
   if(array(meta.mosaicBoxes).some(b=>b.mode!=="solid"))add("Cloud export supports opaque privacy covers only; use local export for blur or pixelation.");
   for(const [key,label] of [["textLayers","titles"],["canvasShapes","shapes"],["stickers","stickers"],["templateOverlays","graphic templates"],["adjustmentLayers","adjustment layers"]] as const)if(array(meta[key]).length)add("Cloud export does not support "+label+".");
   if(named(meta.letterbox)||meta.timecodeBurnIn||rec(meta.canvasBackdrop).mode&&rec(meta.canvasBackdrop).mode!=="black")add("Cloud export cannot reproduce the selected backdrop, letterbox or timecode.");
   const style=rec(meta.captionStyle);
   if(tracks.ccVisible!==false&&array(meta.captions).length&&(style.karaokeWordHighlight||named(style.preset)&&style.preset!=="classic"||style.showSpeaker===false||nonzero(style.syncOffsetMs)||(named(style.wordMotionOverride)&&style.wordMotionOverride!=="auto")))add("Cloud export cannot reproduce this advanced caption style. Use local export or a basic caption preset.");
   if(meta.exportQuality&&meta.exportQuality!=="high")add("Cloud export uses a fixed quality profile. Choose High or local export.");
 }
 for(const c of clips){
   const a=rec(c.audio),t=rec(c.transform),chroma=rec(c.chromaKey),fx=rec(c.effects),anim=rec(c.animation),mask=rec(c.mask),crop=rec(c.crop);
   if(!c.matteColor&&(!c.assetId||availableAssetIds&&!availableAssetIds.has(String(c.assetId))))add("A video source is missing. Relink it before exporting.");
   if(!Number.isFinite(c.trimStart)||!Number.isFinite(c.trimEnd)||number(c.trimStart)<0||number(c.trimEnd)<=number(c.trimStart))add("A video clip has invalid source trim points.");
   if(number(c.sourceDuration)>0&&number(c.trimEnd)>number(c.sourceDuration)+.05)add("A clip trim exceeds its known source duration.");
   if(number(c.speed,1)<.25||number(c.speed,1)>4)add("A video clip is outside the supported speed range.");
   if(engine==="local"){
     if(named(c.speedCurve)&&!a.muted)add("Variable-speed video with source audio is not supported by the offline audio mixer. Mute the source or use constant speed.");
     if(c.trackId!=="V2"&&c.trackId!=="V3"&&!a.muted&&!tracks.a1Muted&&Math.abs(number(c.speed,1)-1)>.001&&a.keepPitch!==false)add("Local export cannot preserve pitch during speed changes. Disable keep-pitch or mute the source.");
     if(nonzero(a.pan)||a.normalizeLoudness||nonzero(a.pitchSemitones)||a.eq5&&Object.values(rec(a.eq5)).some(nonzero))add("Local export does not reproduce all selected source audio processing (pan, loudness, pitch or EQ).");
   } else {
     if(c.matteColor||!uuid.test(String(c.assetId)))add("Cloud export requires uploaded source video; local media and generated colour cards are unsupported.");
     if(c.reversed||named(c.speedCurve)||named(c.transitionIn)||named(anim.in)||named(anim.out)||named(anim.combo))add("Cloud export cannot reproduce reverse, speed curves, transitions or clip animations.");
     if(named(mask.kind)||Object.values(crop).some(nonzero)||chroma.enabled||rec(c.keyframes).enabled||rec(c.stabilization).enabled||rec(c.cameraTrack).enabled||named(c.pipFrame))add("Cloud export cannot reproduce selected crop, privacy mask, keying, motion tracking or animation.");
     if(Object.values(rec(c.colorWheels)).some(nonzero)||c.proVfx&&Object.keys(rec(c.proVfx)).length||["blur","vignette","grain","glow","chromatic","clarity","fade","skinSmooth"].some(k=>nonzero(fx[k]))||named(fx.motion)||number(fx.filterIntensity,100)!==100)add("Cloud export does not support the selected advanced colour or VFX settings.");
     if(t.flipV||number(t.opacity,100)!==100)add("Cloud export does not support vertical flip or transparency.");
     if(nonzero(a.pan)||named(a.voiceEffect)||a.reduceNoise||a.enhanceSpeech||a.deReverb||named(a.roomReverb)||a.normalizeLoudness||nonzero(a.pitchSemitones)||a.eq5&&Object.values(rec(a.eq5)).some(nonzero)||a.keepPitch===false)add("Cloud export cannot reproduce the selected source audio effects.");
   }
 }
 for(const m of music){
   if(availableAssetIds&&!availableAssetIds.has(String(m.assetId)))add("An audio source is missing. Relink it before exporting.");
   if(engine==="cloud"&&!uuid.test(String(m.assetId)))add("Upload all audio sources before cloud export.");
   if(engine==="cloud"&&(nonzero(m.fadeIn)||nonzero(m.fadeOut)))add("Cloud export does not currently render audio-track fades.");
   if(number(m.duration)<=0||number(m.startTime)<0)add("An audio track has invalid timing.");
 }
 for(const o of overlays){if(availableAssetIds&&!availableAssetIds.has(String(o.assetId)))add("An image overlay source is missing.");if(engine==="cloud"&&!uuid.test(String(o.assetId)))add("Upload the image overlay before cloud export.");}
 return [...issues];
}
export function editorCloudPayload(timeline:unknown):R[]{
 const rows=array(timeline),meta=rec(rows[0]?.sequenceMeta),track=rec(meta.trackStates);
 const clips=activeEditorClips(rows);
 const music=array(meta.musicTracks).filter(m=>!m.muted&&track[m.trackId==="A3"?"a3Muted":m.trackId==="A1"?"a1Muted":"a2Muted"]!==true).map(m=>({...m,loop:false}));
 const rest={...meta,captions:track.ccVisible===false?[]:meta.captions,musicTracks:music,overlays:track.v2Visible===false?[]:meta.overlays,editorExportVersion:1};
 return clips.map((c,i)=>{const {...copy}=c;delete copy.sequenceMeta;return {...copy,transform:{...rec(copy.transform),fill:meta.videoFitMode==="cover"},audio:{...rec(copy.audio),muted:copy.trackId==="V2"||copy.trackId==="V3"||rec(copy.audio).muted===true},...(i===0?{sequenceMeta:rest}:{})};});
}
