"use client";
import {useMemo,useState} from "react";
import {scoreVst3Substitutions,validateVst3Catalog,type Vst3PluginDescriptor} from "@/lib/vst3-substitution";

export function Vst3SubstitutionPanel(){
 const [catalog,setCatalog]=useState<Vst3PluginDescriptor[]>([]);
 const [selectedUid,setSelectedUid]=useState("");
 const [message,setMessage]=useState("Import a VST3 scanner catalog to compare compatible replacements.");
 const selected=catalog.find(plugin=>plugin.uid===selectedUid);
 const matches=useMemo(()=>selected?scoreVst3Substitutions(selected,catalog.filter(plugin=>plugin.uid!==selected.uid)):[],[selected,catalog]);
 const importCatalog=async(file?:File)=>{
  if(!file)return;
  try{const parsed=JSON.parse(await file.text());const valid=validateVst3Catalog(parsed);setCatalog(valid);setSelectedUid(valid[0]?.uid||"");setMessage(`Imported ${valid.length} validated VST3 descriptor(s).`);}
  catch(error){setMessage(error instanceof Error?error.message:"Could not read VST3 catalog.");}
 };
 return <section className="mt-4 space-y-3 rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-4" aria-label="VST3 plugin substitution intelligence">
  <div><h3 className="text-[12px] font-semibold tracking-wide text-[#f5f5f7]">INTELLIGENT VST3 SUBSTITUTION</h3><p className="mt-1 text-[10px] text-[#a1a1aa]">Capability-based matching · channel layout · sidechain · role · platform</p></div>
  <label className="block text-[9px] text-[#a1a1aa]">Import scanner catalog JSON<input type="file" accept=".json,application/json" onChange={event=>void importCatalog(event.target.files?.[0])} className="mt-1 block w-full text-[10px] text-[#f5f5f7] file:mr-2 file:rounded file:border-0 file:bg-white/[0.05] file:px-3 file:py-2 file:text-[9px] file:text-white"/></label>
  <div className="flex flex-wrap items-center gap-2"><select value={selectedUid} onChange={event=>setSelectedUid(event.target.value)} disabled={!catalog.length} className="min-w-56 rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-2 text-[10px] text-white"><option value="">Choose source plugin</option>{catalog.map(plugin=><option key={plugin.uid} value={plugin.uid}>{plugin.name} · {plugin.vendor}</option>)}</select><span className="text-[9px] text-[#a1a1aa]">{catalog.length} VST3 descriptor(s)</span></div>
  {selected&&<div className="space-y-2"><div className="rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-2 text-[9px] text-[#a1a1aa]">Matching requirement: {selected.category} · {selected.inputChannels} in / {selected.outputChannels} out · {selected.sidechain?"sidechain":"no sidechain"} · {selected.instrument?"instrument":"effect"}</div>
   {matches.length?<ul className="space-y-2">{matches.slice(0,8).map(match=><li key={match.plugin.uid} className="rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-3"><div className="flex items-center justify-between gap-2"><div className="text-[10px] font-semibold text-[#f5f5f7]">{match.plugin.name} · {match.plugin.vendor}</div><span className="font-mono text-[10px] text-[#30d158]">{match.score}/100</span></div><div className="mt-1 text-[9px] text-[#a1a1aa]">{match.reasons.join(" · ")}</div>{match.warnings.length>0&&<div className="mt-1 text-[9px] text-[#ffd60a]">{match.warnings.join(" · ")}</div>}</li>)}</ul>:<p className="text-[10px] text-[#a1a1aa]">No compatible candidates in the imported catalog.</p>}
  </div>}
  <p className="text-[9px] leading-relaxed text-[#71717a]">{message} · This engine ranks scanner metadata only. It does not load, install, replace, or claim audio equivalence. Actual VST3 scanning/hosting and project-state migration remain separate host work.</p>
 </section>;
}
