/** Full-source proxies preserve source timestamps and never bake timeline edits. */
export function proxyArgs(source:string,target:string,hardware:boolean):string[]{
 return ["-y","-hide_banner","-loglevel","error",...(hardware?["-hwaccel","auto"]:[]),"-i",source,
 "-map","0:v:0","-map","0:a:0?","-vf","scale=w='min(iw,960)':h='min(ih,960)':force_original_aspect_ratio=decrease:force_divisible_by=2",
 "-fps_mode","passthrough","-c:v","libx264","-preset","veryfast","-crf","25","-pix_fmt","yuv420p","-g","30","-c:a","aac","-b:a","128k","-ac","2","-ar","48000","-movflags","+faststart",target];
}
export function validProxyDuration(source:number,proxy:number){return Number.isFinite(source)&&source>0&&Number.isFinite(proxy)&&proxy>0&&Math.abs(source-proxy)<=.25;}
