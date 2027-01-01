const test=require("node:test");
const assert=require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const {encodeStereo}=require("./audio-encode");

test("Local codec delivery accepts only supported formats, rates and complete frames",async()=>{
  await assert.rejects(encodeStereo("ffmpeg",new ArrayBuffer(7),48000,"aac"),/stereo/);
  await assert.rejects(encodeStereo("ffmpeg",new ArrayBuffer(8),48000,"other"),/Unsupported/);
  await assert.rejects(encodeStereo("ffmpeg",new ArrayBuffer(8),100,"mp3"),/Unsupported/);
});

const ffmpeg=process.env.FFMPEG_PATH||"ffmpeg";
const available=spawnSync(ffmpeg,["-version"]).status===0;
test("Local stereo encoders produce decodable FLAC, ADTS AAC and MP3", {skip:!available},async()=>{
  const samples=Float32Array.from({length:96000},(_,i)=>.2*Math.sin(Math.PI*880*Math.floor(i/2)/96000));
  for(const format of ["flac","aac","mp3"]) {
    const {data,rate}=await encodeStereo(ffmpeg,samples.buffer,96000,format);
    assert.equal(rate,format==="mp3"?48000:96000);
    const decoded=spawnSync(ffmpeg,["-v","error","-i","pipe:0","-f","f32le","pipe:1"],{input:Buffer.from(data)});
    assert.equal(decoded.status,0,decoded.stderr.toString());
    assert.ok(decoded.stdout.length>=rate*4);
    if(format==="flac") assert.equal(decoded.stdout.length,samples.byteLength);
  }
});
