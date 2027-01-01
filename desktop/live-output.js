"use strict";
function outputProtocol(value) {
  if(typeof value!=="string"||value.length>2048||/[\s\x00-\x1f]/.test(value)) return null;
  try {
    const u=new URL(value);
    const scheme=u.protocol.slice(0,-1);
    if(!u.hostname||!["rtmp","rtmps","srt","rist"].includes(scheme)) return null;
    if(["srt","rist"].includes(scheme)){
      if(!u.port||+u.port<1||u.username||u.password||u.hash||!["","/"].includes(u.pathname))return null;
      const allowed=scheme==="srt"?["mode","latency","peerlatency","rcvlatency","streamid","passphrase","pbkeylen","pkt_size"]:["rist_profile","buffer_size","secret","encryption"];
      for(const k of u.searchParams.keys())if(!allowed.includes(k)) return null;
      if(scheme==="srt"&&u.searchParams.has("mode")&&u.searchParams.get("mode")!=="caller")return null;
    }
    return scheme;
  }catch{return null;}
}
function outputMuxArgs(protocol){
  return protocol==="srt"||protocol==="rist"?["-f","mpegts","-mpegts_flags","+resend_headers"]:["-rtmp_buffer","0","-flvflags","no_duration_filesize","-f","flv"];
}
module.exports={outputProtocol,outputMuxArgs};
const {execFile}=require("node:child_process");
function desktopVideoArgs(encoder,profile){
 const codec={
  h264_nvenc:["-c:v","h264_nvenc","-preset","p3","-tune","ll","-rc","cbr","-zerolatency","1","-bf","0","-pix_fmt","yuv420p"],
  h264_amf:["-c:v","h264_amf","-quality","speed","-usage","ultralowlatency","-rc","cbr","-pix_fmt","yuv420p"],
  h264_qsv:["-c:v","h264_qsv","-preset","veryfast","-bf","0","-pix_fmt","nv12"],
  h264_videotoolbox:["-c:v","h264_videotoolbox","-realtime","1","-allow_sw","0","-pix_fmt","yuv420p"],
  libx264:["-c:v","libx264","-preset","superfast","-tune","zerolatency","-x264-params","repeat-headers=1:scenecut=0:rc-lookahead=0:sync-lookahead=0:bframes=0","-pix_fmt","yuv420p","-sc_threshold","0"]
 }[encoder]||["-c:v","libx264","-preset","superfast","-tune","zerolatency","-pix_fmt","yuv420p"];
 return ["-vf","scale="+profile.width+":"+profile.height+":flags=lanczos",...codec,"-r",String(profile.fps),"-g",String(profile.fps),"-b:v",profile.bitrate,"-maxrate",profile.maxrate,"-bufsize",profile.bufsize];
}
async function probeDesktopEncoder(ffmpeg,profile,platform=process.platform,run=execFile) {
 const candidates=platform==="darwin"?["h264_videotoolbox"]:["h264_nvenc","h264_amf","h264_qsv"];
 for(const encoder of candidates) {
  const ok=await new Promise(resolve=>run(ffmpeg,["-hide_banner","-loglevel","error","-f","lavfi","-i","color=size="+profile.width+"x"+profile.height+":rate="+profile.fps,...desktopVideoArgs(encoder,profile),"-frames:v","2","-f","null","-"],{timeout:2500,windowsHide:true,maxBuffer:262144},err=>resolve(!err)));
  if(ok)return encoder;
 }
 return "libx264";
}
module.exports.desktopVideoArgs=desktopVideoArgs;
module.exports.probeDesktopEncoder=probeDesktopEncoder;
