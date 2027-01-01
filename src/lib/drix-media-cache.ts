/** Private media cache: current authenticated editor session only. Never stores private media in CacheStorage. */
const CACHE_NAME="drix-media-v1";
const MAX_BYTES=40*1024*1024;
const MAX_FETCHED=4;
let epoch=0;
const urls=new Map<string,string>(),inflight=new Map<string,Promise<string|null>>();
const ownedUrls=new Set<string>();
export function buildMediaCacheKey(assetId:string){return "https://drix-local.cache/media/"+assetId.replace(/[^a-zA-Z0-9._-]/g,"_");}
export function selectPrefetchAssetOrder(clips:Array<{id:string;assetId:string;url:string;trackId:string;startTime:number;matteColor?:string}>,selectedId:string){
 const seen=new Set<string>(),result:Array<{assetId:string;url:string}>=[];
 for(const c of [...clips].sort((a,b)=>Number(b.id===selectedId)-Number(a.id===selectedId)||Number(b.trackId==="V1")-Number(a.trackId==="V1")||a.startTime-b.startTime)){
  if(c.matteColor||!c.assetId||!c.url||seen.has(c.assetId))continue;
  seen.add(c.assetId);result.push({assetId:c.assetId,url:c.url});
 }return result;
}
export function getCachedLocalMediaUrl(assetId:string){return urls.get(assetId)??null;}
export function registerLocalMediaBlobUrl(assetId:string,blobUrl:string){if(assetId&&blobUrl.startsWith("blob:"))urls.set(assetId,blobUrl);}
export async function readLocalMediaCacheOnly(assetId:string){return getCachedLocalMediaUrl(assetId);}
export function clearEditorMediaCache(){
 epoch++;for(const url of ownedUrls)URL.revokeObjectURL(url);ownedUrls.clear();urls.clear();inflight.clear();
 if(typeof window!=="undefined"&&"caches" in window)void window.caches.delete(CACHE_NAME).catch(()=>{});
}
export async function ensureLocalMediaBlobUrl(assetId:string,remoteUrl:string):Promise<string|null>{
 if(!assetId||!remoteUrl)return null;
 if(remoteUrl.startsWith("blob:")){registerLocalMediaBlobUrl(assetId,remoteUrl);return remoteUrl;}
 if(urls.has(assetId))return urls.get(assetId)!;
 if(inflight.has(assetId))return inflight.get(assetId)!;
 if(ownedUrls.size+inflight.size>=MAX_FETCHED)return null;
 const currentEpoch=epoch;
 const task=(async()=>{try{
  const response=await fetch(remoteUrl,{mode:"cors",cache:"no-store"});if(!response.ok||!response.body)return null;
  const len=Number(response.headers.get("content-length")||0);if(len>MAX_BYTES){await response.body.cancel();return null;}
  const reader=response.body.getReader(),chunks:Uint8Array<ArrayBuffer>[]=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BYTES||currentEpoch!==epoch){await reader.cancel();return null;}chunks.push(new Uint8Array(value));}}finally{reader.releaseLock();}
  if(!total||currentEpoch!==epoch)return null;const url=URL.createObjectURL(new Blob(chunks,{type:response.headers.get("content-type")||"video/mp4"}));ownedUrls.add(url);urls.set(assetId,url);return url;
 }catch{return null;}})().finally(()=>{if(currentEpoch===epoch)inflight.delete(assetId);});
 inflight.set(assetId,task);return task;
}
