import fs from "node:fs/promises";
import { mkdirSync, readFileSync, writeFileSync, renameSync, readdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {PROJECT_ID_RE} from "./production-core";

export type PodcastRenderJobStatus = "queued" | "downloading" | "rendering" | "mixing" | "done" | "error";

export type PodcastRenderJobRecord = {
  id: string;
  userId: string;
  projectId: string;
  status: PodcastRenderJobStatus;
  phaseLabel: string;
  currentSegment: number;
  totalSegments: number;
  percent: number;
  filename?: string;
  contentType?: string;
  outputPath?: string;
  workDir?: string;
  sizeBytes?: number;
  savedAssetId?: string;
  error?: string;
  ownerPid?: number;
  createdAt: number;
  updatedAt: number;
};

const MAX_JOBS = 40;
const JOB_TTL_MS = 30 * 60 * 1000; // retry window on the same host
const ROOT = path.join(tmpdir(), "drix-podcast-job-journal-v2");
function init(){mkdirSync(ROOT,{recursive:true,mode:0o700});}
function file(id:string){return path.join(ROOT,id+".json");}
function read(id:string):PodcastRenderJobRecord|null{
  if(!PROJECT_ID_RE.test(id))return null;
  try {return JSON.parse(readFileSync(file(id),"utf8")) as PodcastRenderJobRecord;}catch{return null;}
}
function persist(job:PodcastRenderJobRecord){
  init();const temp=file(job.id)+"."+process.pid+".tmp";
  writeFileSync(temp,JSON.stringify(job),{mode:0o600});renameSync(temp,file(job.id));
}
function terminal(job:PodcastRenderJobRecord){return job.status==="done"||job.status==="error";}
function ownerAlive(pid?:number){if(!pid)return false;try{process.kill(pid,0);return true;}catch(e){return (e as NodeJS.ErrnoException).code==="EPERM";}}
function all(){init();return readdirSync(ROOT).filter(n=>n.endsWith(".json")).map(n=>read(n.slice(0,-5))).filter((j):j is PodcastRenderJobRecord=>!!j);}
export function cleanupExpiredPodcastRenderJobs(){
  const now=Date.now();
  for(const job of all()){
    if(!terminal(job)&&!ownerAlive(job.ownerPid)){
      persist({...job,status:"error",error:"Render worker stopped. Start a new export.",phaseLabel:"Interrupted",updatedAt:now});
    }else if(terminal(job)&&now-job.updatedAt>JOB_TTL_MS){
      deletePodcastRenderJob(job.id);
    }
  }
}

export function createPodcastRenderJob(input: {
  id: string;
  userId: string;
  projectId: string;
  totalSegments: number;
}): PodcastRenderJobRecord {
  cleanupExpiredPodcastRenderJobs();
  if(!PROJECT_ID_RE.test(input.id))throw Error("Invalid render ID.");
  if(all().length>=MAX_JOBS)throw Error("Render queue is full.");
  const now = Date.now();
  const job: PodcastRenderJobRecord = {
    id: input.id,
    userId: input.userId,
    projectId: input.projectId,
    status: "queued",
    phaseLabel: "Preparing render queue…",
    currentSegment: 0,
    totalSegments: Math.max(1, input.totalSegments),
    percent: 2,
    ownerPid:process.pid,
    createdAt: now,
    updatedAt: now
  };
  persist(job);
  return job;
}

export function updatePodcastRenderJob(
  id: string,
  patch: Partial<Omit<PodcastRenderJobRecord, "id" | "userId" | "projectId" | "createdAt">>
): PodcastRenderJobRecord | null {
  const existing = read(id);
  if (!existing) return null;
  const updated: PodcastRenderJobRecord = {
    ...existing,
    ...patch,
    updatedAt: Date.now()
  };
  persist(updated);
  return updated;
}

export function getPodcastRenderJob(id: string): PodcastRenderJobRecord | null {
  cleanupExpiredPodcastRenderJobs();
  return read(id);
}

export function deletePodcastRenderJob(id: string) {
  const job = read(id);
  if(!job||!terminal(job))return;
  const dir=job.workDir;
  if(dir&&path.dirname(dir)===tmpdir()&&path.basename(dir).startsWith("drix-pod-job-")){
    void fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
  }
  try{unlinkSync(file(id));}catch{/* already removed */}
}
