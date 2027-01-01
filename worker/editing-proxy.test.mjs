import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {proxyArgs,validProxyDuration} from "./dist/editing-proxy.js";
test("4K source proxy is complete, bounded, and preserves frame count and audio",()=>{
 const dir=mkdtempSync(join(tmpdir(),"drix-proxy-test-"));
 try{
 const source=join(dir,"source.mp4"),output=join(dir,"proxy.mp4");
 execFileSync("ffmpeg",["-v","error","-f","lavfi","-i","testsrc2=size=3840x2160:rate=25","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t","1.2","-c:v","libx264","-threads","2","-preset","ultrafast","-c:a","aac",source]);
 execFileSync("ffmpeg",proxyArgs(source,output,false));
 const probe=file=>JSON.parse(execFileSync("ffprobe",["-v","error","-show_streams","-show_format","-of","json",file],{encoding:"utf8"}));
 const a=probe(source),b=probe(output),v=b.streams.find(s=>s.codec_type==="video");
 assert.ok(validProxyDuration(+a.format.duration,+b.format.duration));
 assert.equal(v.width,960);assert.equal(v.height,540);
 assert.equal(v.nb_frames,a.streams.find(s=>s.codec_type==="video").nb_frames);
 assert.equal(b.streams.find(s=>s.codec_type==="audio").channels,2);
 assert.ok(proxyArgs(source,output,true).includes("-hwaccel"));
 assert.ok(!proxyArgs(source,output,false).includes("-t"));
 assert.equal(validProxyDuration(3600,60),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test("proxy generation is not truncated at the review tool's former 60 second limit",()=>{
 const dir=mkdtempSync(join(tmpdir(),"drix-proxy-long-"));
 try{
 const source=join(dir,"source.mp4"),output=join(dir,"proxy.mp4");
 execFileSync("ffmpeg",["-v","error","-f","lavfi","-i","testsrc2=size=160x90:rate=8","-t","65","-c:v","libx264","-threads","2","-preset","ultrafast",source]);
 execFileSync("ffmpeg",proxyArgs(source,output,false));
 const duration=+execFileSync("ffprobe",["-v","error","-show_entries","format=duration","-of","csv=p=0",output],{encoding:"utf8"}).trim();
 assert.ok(validProxyDuration(65,duration));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
