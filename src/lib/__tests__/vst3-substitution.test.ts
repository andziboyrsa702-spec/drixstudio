import assert from "node:assert/strict";
import test from "node:test";
import { scoreVst3Substitutions, validateVst3Catalog, type Vst3PluginDescriptor } from "../vst3-substitution.ts";

const makePlugin=(overrides:Partial<Vst3PluginDescriptor>={}):Vst3PluginDescriptor=>({
 uid:"urn:test:compressor",name:"Test Compressor",vendor:"DRIX Test",category:"Dynamics",
 format:"VST3",inputChannels:2,outputChannels:2,instrument:false,sidechain:true,platforms:["win32"],...overrides
});

test("VST3 substitution ranks capability-compatible plugins above mismatched roles",()=>{
 const requirement=makePlugin();
 const ranked=scoreVst3Substitutions(requirement,[
  makePlugin({uid:"urn:test:bad",name:"Instrument",instrument:true,category:"Synth"}),
  makePlugin({uid:"urn:test:good",name:"Compatible Compressor"})
 ]);
 assert.equal(ranked[0].plugin.uid,"urn:test:good");
 assert.ok(ranked[0].score>ranked[1].score);
});

test("VST3 substitution warns when sidechain or channel layout is missing",()=>{
 const ranked=scoreVst3Substitutions(makePlugin(),[
  makePlugin({uid:"urn:test:limited",sidechain:false,inputChannels:1})
 ]);
 assert.ok(ranked[0].warnings.some(warning=>warning.includes("sidechain")));
 assert.ok(ranked[0].warnings.some(warning=>warning.includes("input channels")));
});

test("VST3 catalog validation rejects malformed entries and preserves valid metadata",()=>{
 const catalog=validateVst3Catalog([makePlugin(),{name:"incomplete"}]);
 assert.equal(catalog.length,1);
 assert.equal(catalog[0].format,"VST3");
 assert.throws(()=>validateVst3Catalog({plugins:[]}),/JSON array/);
});
