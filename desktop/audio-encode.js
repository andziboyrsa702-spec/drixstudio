const { spawn } = require("node:child_process");

const formats = new Map([
  ["flac", ["-c:a","flac","-sample_fmt","s32","-f","flac"]],
  ["mp3", ["-c:a","libmp3lame","-b:a","320k","-f","mp3"]],
  ["aac", ["-c:a","aac","-b:a","256k","-f","adts"]]
]);
let busy=false;
async function encodeStereo(binary, pcm, rate, format) {
  if (busy) throw Error("A local encode is already in progress.");
  if (!formats.has(format) || ![44100,48000,96000].includes(rate)) throw Error("Unsupported delivery format or rate.");
  if (!(pcm instanceof ArrayBuffer) || !pcm.byteLength || pcm.byteLength%8 || pcm.byteLength>256*1024*1024)
    throw Error("Expected stereo float PCM up to 256 MiB.");
  const outputRate=format==="mp3" && rate===96000 ? 48000 : rate;
  busy=true;
  try {
    return await new Promise((resolve,reject)=>{
      const child=spawn(binary,["-v","error","-nostdin","-f","f32le","-ar",String(rate),"-ac","2","-i","pipe:0",
        "-ar",String(outputRate),...formats.get(format),"pipe:1"],{windowsHide:true,stdio:["pipe","pipe","ignore"],timeout:180000});
      const chunks=[];
      let size=0;
      child.on("error",reject);
      child.stdin.on("error",()=>{}); // Exit status reports encoding failure.
      child.stdout.on("data",data=>{
        size+=data.length;
        if(size>256*1024*1024) child.kill();
        else chunks.push(data);
      });
      child.on("close",code=>{
        if(code!==0||!size||size>256*1024*1024) return reject(Error("Local FFmpeg encoding failed. Check codec availability."));
        const data=Buffer.concat(chunks);
        resolve({rate:outputRate,data:data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)});
      });
      child.stdin.end(Buffer.from(pcm));
    });
  } finally {busy=false;}
}
module.exports={encodeStereo};
