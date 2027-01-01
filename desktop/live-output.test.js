const test=require("node:test"),assert=require("node:assert/strict");
const {outputProtocol,outputMuxArgs}=require("./live-output");
test("desktop output chooses MPEGTS for SRT and RIST, FLV for RTMPS",()=>{
 assert.equal(outputProtocol("srt://example.test:9000?mode=caller&latency=200000"),"srt");
 assert.equal(outputProtocol("rist://example.test:9000?rist_profile=main"),"rist");
 assert.equal(outputProtocol("rtmps://example.test/live/key"),"rtmps");
 assert.ok(outputMuxArgs("srt").includes("mpegts"));assert.ok(outputMuxArgs("rist").includes("mpegts"));
 assert.ok(outputMuxArgs("rtmps").includes("flv"));
});
test("desktop output rejects listener URLs, invalid ports, protocols and injected flags",()=>{
 for(const url of ["srt://example.test:9000?mode=listener","srt://example.test","rist://example.test:99999","file:///tmp/x","srt://example.test:9000?protocol_whitelist=file","rist://user@host:9000","rtmp://host/live/a\n-b"])assert.equal(outputProtocol(url),null,url);
});
test("hardware probe selects a working GPU or falls back to CPU",async()=>{
 const {probeDesktopEncoder,desktopVideoArgs}=require("./live-output");
 const profile={width:1920,height:1080,fps:30,bitrate:"6000k",maxrate:"6500k",bufsize:"12000k"};
 const run=(_path,args,_opts,cb)=>cb(args.includes("h264_qsv")?null:new Error("unavailable"));
 assert.equal(await probeDesktopEncoder("ffmpeg",profile,"win32",run),"h264_qsv");
 assert.equal(await probeDesktopEncoder("ffmpeg",profile,"win32",(_p,_a,_o,cb)=>cb(Error("no GPU"))),"libx264");
 assert.ok(desktopVideoArgs("h264_qsv",profile).includes("nv12"));
 assert.ok(desktopVideoArgs("libx264",profile).includes("libx264"));
});
