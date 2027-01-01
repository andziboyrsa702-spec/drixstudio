/** Device-local, opt-in metadata recovery. Never persists media blobs, signed URLs or credentials. */
import type {SavedTimelineItem} from "./types";
export type EditorRecoveryDraft={version:1;projectId:string;userId:string;baseRevision:string|null;updatedAt:number;timeline:SavedTimelineItem[]};
const limit=1024*1024;
export const recoveryKey=(userId:string,projectId:string)=>"drix.editor.recovery.v1:"+userId+":"+projectId;
export const recoveryPreference=(userId:string,projectId:string)=>recoveryKey(userId,projectId)+":enabled";
export function encodeRecovery(draft:EditorRecoveryDraft){
 const raw=JSON.stringify(draft,(_key,value)=>{
  if(typeof value==="string"&&/^(?:blob:|data:|https?:\/\/)/i.test(value)&&/url|src|uri|token|credential/i.test(_key))return undefined;
  return value;
 });
 if(raw.length>limit)throw Error("Recovery metadata exceeds the 1 MB local limit. Download a project backup instead.");
 return raw;
}
export function decodeRecovery(raw:string|null,userId:string,projectId:string):EditorRecoveryDraft|null{
 if(!raw||raw.length>limit)return null;
 try{const v=JSON.parse(raw);
  if(v.version!==1||v.userId!==userId||v.projectId!==projectId||!Number.isFinite(v.updatedAt)||!Array.isArray(v.timeline)||v.timeline.length>2000||v.timeline.some((x:unknown)=>!x||typeof x!=="object"||typeof (x as SavedTimelineItem).assetId!=="string"||!Number.isFinite((x as SavedTimelineItem).trimStart)||!Number.isFinite((x as SavedTimelineItem).trimEnd)))return null;
  return v as EditorRecoveryDraft;
 }catch{return null;}
}
