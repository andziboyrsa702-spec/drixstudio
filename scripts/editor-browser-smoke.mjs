// Isolated Next fixture: synthetic media + mocked APIs, never production or authenticated data.
import {mkdtemp,cp,mkdir,writeFile,symlink,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {spawn,execFileSync} from "node:child_process";
import assert from "node:assert/strict";
import {chromium} from "playwright";
const root=resolve("."),dir=await mkdtemp(join(tmpdir(),"drix-editor-browser-"));
let server,browser;
try{
 await mkdir(join(dir,"src/app"),{recursive:true});await mkdir(join(dir,"public"),{recursive:true});
 for(const file of ["package.json","tsconfig.json","postcss.config.mjs","next.config.ts"])await cp(join(root,file),join(dir,file));
 await symlink(join(root,"node_modules"),join(dir,"node_modules"),"dir");
 for(const folder of ["lib","components"])await cp(join(root,"src",folder),join(dir,"src",folder),{recursive:true});
 for(const file of ["globals.css","glass.css"])await cp(join(root,"src/app",file),join(dir,"src/app",file));
 await cp(join(root,"src/app/editor/[projectId]/video-editor.tsx"),join(dir,"src/app/video-editor.tsx"));
 await writeFile(join(dir,"src/app/layout.jsx"),'import "./globals.css";import "./glass.css";export default function Layout({children}){return <html><body>{children}</body></html>}');
 const id="1c5cf359-ccfd-4851-9cd1-3034343701bd",a="61832a73-fb88-4c76-951f-2b74b7eb81ca",b="a4e895aa-68a1-45db-965c-850686238491";
 await writeFile(join(dir,"src/app/page.jsx"),`import {VideoEditor} from "./video-editor";import {DEFAULT_PROJECT_SPECS} from "@/lib/types";export default function Page(){const assets=[{id:"${a}",name:"Pattern A",type:"video",mimeType:"video/webm",sizeBytes:1000,url:"/a.webm"},{id:"${b}",name:"Pattern B",type:"video",mimeType:"video/webm",sizeBytes:1000,url:"/b.webm"}];return <VideoEditor projectId="${id}" projectName="Editor test fixture" projectSpecs={DEFAULT_PROJECT_SPECS} otherProjects={[{id:"${id}",name:"Fixture"}]} userId="${a}" autosaveSeconds={120} initialAssets={assets} initialTimeline={[{id:"a",assetId:assets[0].id,trackId:"V1",label:"Pattern A",startTime:0,trimStart:0,trimEnd:2,sourceDuration:4,speed:1,audio:{volume:1,muted:false}},{id:"b",assetId:assets[1].id,trackId:"V1",label:"Pattern B",startTime:3,trimStart:0,trimEnd:2,sourceDuration:4,speed:1,audio:{volume:1,muted:false}}]}/>}`);
 for(const [name,pattern] of [["a","testsrc2"],["b","smptebars"],["proxy","testsrc2"]]){
  execFileSync("ffmpeg",["-v","error","-f","lavfi","-i",pattern+"=size="+(name==="proxy"?"160x90":"320x180")+":rate=25","-f","lavfi","-i","aevalsrc=0.15*sin(2*PI*440*t)|0.05*sin(2*PI*660*t):s=48000","-t","4","-c:v","libvpx","-b:v","300k","-c:a","libopus",join(dir,"public",name+".webm")]);
 }
 const port=4147,base="http://127.0.0.1:"+port;
 server=spawn(process.execPath,[join(root,"node_modules/next/dist/bin/next"),"dev","--port",String(port)],{cwd:dir,env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:"https://example.invalid",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fixture-key",NEXT_TELEMETRY_DISABLED:"1"},stdio:"inherit"});
 for(let i=0;i<90;i++){try{if((await fetch(base)).ok)break;}catch{}if(i===89)throw Error("Fixture did not start");await new Promise(r=>setTimeout(r,1000));}
 browser=await chromium.launch({headless:true,args:["--autoplay-policy=no-user-gesture-required"]});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 let queued=false;
 await page.route("**/api/editor/proxy/jobs**",async route=>{if(route.request().method()==="POST"){queued=true;await route.fulfill({json:{job:{id:"test-proxy",status:"queued"}}});}else await route.fulfill({json:{entries:queued?[{jobId:"test-proxy",assetId:a,status:"succeeded",progress:100,url:"/proxy.webm",error:null}]:[]}});});
 await page.route("https://example.invalid/**",route=>route.fulfill({status:200,json:[]}));
 await page.goto(base);await page.getByRole("button",{name:"Play",exact:true}).waitFor({timeout:60000});
 await page.getByRole("button",{name:"Play",exact:true}).click();
 await page.waitForFunction(()=>[...document.querySelectorAll("video")].some(v=>v.currentTime>.2&&!v.paused));
 await page.waitForFunction(()=>[...document.querySelectorAll('[aria-label="Stereo output meter"]')].some(e=>e.textContent.includes("Stereo · dBFS")&&!e.textContent.includes("−∞")),null,{timeout:10000});
 await page.waitForFunction(()=>[...document.querySelectorAll("video")].some(v=>v.currentSrc.endsWith("/b.webm")&&!v.paused),null,{timeout:15000});
 await page.getByTitle("Go to Start",{exact:true}).click();
 const pause=page.getByRole("button",{name:"Pause",exact:true});if(await pause.isVisible())await pause.click();
 await page.getByTitle("Step Forward 1 Frame (Right Arrow)",{exact:true}).click();
 await page.getByTitle("Step Back 1 Frame (Left Arrow)",{exact:true}).click();
 await page.getByTitle("Full-screen editor",{exact:true}).click();
 await page.waitForFunction(()=>!!document.fullscreenElement);
 await page.getByRole("button",{name:"Exit full-screen editor"}).click();
 await page.getByTitle("Pro Inspector (Click again to collapse)").click();
 await page.getByRole("button",{name:"Generate editing proxy"}).click();
 assert.equal(queued,true);
 await page.getByText("succeeded",{exact:true}).waitFor({timeout:20000});
 await page.getByRole("button",{name:"Editing with originals"}).click();
 await page.waitForFunction(()=>[...document.querySelectorAll("video")].some(v=>v.currentSrc.endsWith("/proxy.webm")));
 await page.getByRole("button",{name:"Editing with proxies"}).click();
 await page.waitForFunction(()=>[...document.querySelectorAll("video")].some(v=>v.currentSrc.endsWith("/a.webm")));
 await page.getByRole("button",{name:"Check browser export frame"}).click();
 await page.getByAltText("Original-source rendered frame").waitFor({timeout:30000});
 await page.getByRole("button",{name:"EditPilot Pro"}).click();
 await page.getByPlaceholder("split at 12").fill("seek 1");
 await page.getByRole("button",{name:"Preview action"}).click();
 await page.getByRole("button",{name:"Apply action"}).click();
 await page.getByRole("button",{name:"Collaborative Studio"}).click();
 await page.getByPlaceholder("Add feedback at playhead").fill("Fixture note");
 await page.getByRole("button",{name:/Add note at/}).click();
 await page.getByText(/Fixture note/).waitFor();
 await page.getByRole("button",{name:"Resolve",exact:true}).click();
 await page.getByRole("button",{name:"Reopen",exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("Editor interactive smoke passed: playback across gap, stereo signal, frame controls, fullscreen, proxy switch, frame check, pilot, notes.");
}finally{await browser?.close();server?.kill("SIGTERM");await rm(dir,{recursive:true,force:true});}
