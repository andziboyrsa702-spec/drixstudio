type Part={id:string;seq:number;blob:Blob};
export type RecordingInfo={id:string;name:string;mime:string;created:number;closed:boolean;bytes:number;count:number};
const DB="drix-live-recordings-v1";
let dbPromise:Promise<IDBDatabase>|undefined;
function db() {
  if(!dbPromise) dbPromise=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open(DB,1);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore("records",{keyPath:"id"});
      req.result.createObjectStore("parts",{keyPath:["id","seq"]});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  }).catch(e=>{dbPromise=undefined;throw e;});
  return dbPromise;
}
async function transaction<T>(stores:string[],mode:IDBTransactionMode,run:(tx:IDBTransaction)=>IDBRequest<T>) {
  const database=await db();
  return new Promise<T>((resolve,reject)=>{
    const tx=database.transaction(stores,mode),req=run(tx);
    tx.oncomplete=()=>resolve(req.result);
    tx.onabort=()=>reject(tx.error??Error("Recording storage interrupted"));
  });
}
export function listRecordings() {
  return transaction(["records"],"readonly",tx=>tx.objectStore("records").getAll()) as Promise<RecordingInfo[]>;
}
function partRange(id:string){return IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER]);}
export async function readRecording(id:string) {
  const database=await db();
  const {record,parts}=await new Promise<{record:RecordingInfo|undefined;parts:Part[]}>((resolve,reject)=>{
    const tx=database.transaction(["records","parts"],"readonly");
    const r=tx.objectStore("records").get(id),p=tx.objectStore("parts").getAll(partRange(id));
    tx.oncomplete=()=>resolve({record:r.result,parts:p.result});
    tx.onabort=()=>reject(tx.error??Error("Recording read interrupted"));
  });
  if(!record)throw Error("Recording no longer available");
  if(parts.length!==record.count || parts.some((p,i)=>p.seq!==i))throw Error("Recording has missing chunks.");
  return new Blob(parts.map(p=>p.blob),{type:record.mime});
}
export async function deleteRecording(id:string) {
  await transaction(["records","parts"],"readwrite",tx=>{
    tx.objectStore("parts").delete(partRange(id));
    return tx.objectStore("records").delete(id);
  });
}
export class RecordingJournal {
  info:RecordingInfo;
  private pending:Promise<void>;
  private failed:unknown;
  private queuedBytes=0;
  constructor(name:string,mime:string,private onError:(message:string)=>void) {
    this.info={id:crypto.randomUUID(),name,mime,created:Date.now(),closed:false,bytes:0,count:0};
    this.pending=transaction(["records"],"readwrite",tx=>tx.objectStore("records").put(this.info)).then(()=>{}).catch(e=>this.fail(e));
  }
  private fail(e:unknown) {if(!this.failed){this.failed=e;this.onError(String(e));}}
  add(blob:Blob) {
    if(!blob.size || this.failed)return;
    if(this.queuedBytes+blob.size>64*1024*1024){this.fail(Error("Recording storage cannot keep up."));return;}
    this.queuedBytes+=blob.size;
    this.pending=this.pending.then(async()=>{
      if(this.failed)return;
      const seq=this.info.count;
      const next={...this.info,count:seq+1,bytes:this.info.bytes+blob.size};
      await transaction(["records","parts"],"readwrite",tx=>{
        tx.objectStore("parts").put({id:next.id,seq,blob} satisfies Part);
        return tx.objectStore("records").put(next);
      });
      this.info=next;
    }).catch(e=>this.fail(e)).finally(()=>{this.queuedBytes-=blob.size;});
  }
  async close() {
    await this.pending;
    if(this.failed)throw this.failed;
    this.info={...this.info,closed:true};
    await transaction(["records"],"readwrite",tx=>tx.objectStore("records").put(this.info));
  }
}
export function videoMime() {
  return ["video/webm;codecs=vp8,opus","video/webm;codecs=vp9,opus","video/webm"].find(m=>MediaRecorder.isTypeSupported(m))??"";
}
export function downloadRecording(blob:Blob,name:string) {
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=name.replace(/[^a-z0-9._-]/gi,"-")+".webm";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
