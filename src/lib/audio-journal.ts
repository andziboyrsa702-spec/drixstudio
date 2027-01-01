import { LOCAL_AUDIO_STORE, openLocalAudioDatabase } from "./audio-studio-helpers";
import { encodeWavWithFormat } from "./audio-dsp-engine";

const prefix="take:";
const range=(id:string)=>IDBKeyRange.bound(prefix+id,prefix+id+"\uffff");
async function transact<T>(mode:IDBTransactionMode,run:(store:IDBObjectStore)=>IDBRequest<T>) {
  const db=await openLocalAudioDatabase();
  try {
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction(LOCAL_AUDIO_STORE,mode);
      const req=run(tx.objectStore(LOCAL_AUDIO_STORE));
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error??Error("Recovery storage unavailable"));
    });
  } finally {db.close();}
}

export async function listTakes() {
  const keys=await transact("readonly",s=>s.getAllKeys(range("")));
  return [...new Set(keys.map(k=>String(k).split(":")[1]))].reverse();
}
export function discardTake(id:string) {
  return transact("readwrite",s=>s.delete(range(id+":")));
}
export async function recoverTake(id:string) {
  const parts=await transact("readonly",s=>s.getAll(range(id+":"))) as {left:Float32Array;right:Float32Array;rate:number;offset:number;index:number}[];
  if(!parts.length) throw Error("This recording is no longer available.");
  const size=parts.reduce((sum,c)=>sum+c.left.length,0);
  const left=new Float32Array(size),right=new Float32Array(size);
  let cursor=0;
  parts.forEach((c,i)=>{
    if(c.index!==i) throw Error("Recording checkpoint is incomplete.");
    left.set(c.left,cursor);right.set(c.right,cursor);cursor+=c.left.length;
  });
  return {wav:encodeWavWithFormat([left,right],parts[0].rate,24),offset:parts[0].offset};
}

export class TakeJournal {
  readonly id=Date.now()+"-"+crypto.randomUUID();
  private index=0;
  private cursor=0;
  private left:Float32Array;
  private right:Float32Array;
  private pending=Promise.resolve();
  private failed=false;
  constructor(private rate:number,private offset:number,private warn:()=>void) {
    this.left=new Float32Array(rate); this.right=new Float32Array(rate);
  }
  add(left:Float32Array,right:Float32Array) {
    if(this.failed) return;
    let pos=0;
    while(pos<left.length) {
      const count=Math.min(this.rate-this.cursor,left.length-pos);
      this.left.set(left.subarray(pos,pos+count),this.cursor);
      this.right.set(right.subarray(pos,pos+count),this.cursor);
      this.cursor+=count;pos+=count;
      if(this.cursor===this.rate) this.flush();
    }
  }
  flush() {
    if(this.cursor && !this.failed) {
      const index=this.index++;
      const part={index,left:this.left.slice(0,this.cursor),right:this.right.slice(0,this.cursor),rate:this.rate,offset:this.offset};
      this.cursor=0;
      this.pending=this.pending.then(async()=>{
        if(!this.failed) await transact("readwrite",s=>s.put(part,prefix+this.id+":"+String(index).padStart(9,"0")));
      }).catch(()=>{this.failed=true;this.warn();});
    }
    return this.pending;
  }
}
