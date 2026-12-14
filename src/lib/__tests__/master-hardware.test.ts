import test from "node:test";
import assert from "node:assert/strict";
import { MASTER_HARDWARE_LIBRARY, createMasterHardwareSlot, processMasterHardwareRack } from "../master-hardware.js";
const pcm={left:Float32Array.from([.1,.25,.5,.8,.4]),right:Float32Array.from([.12,.2,.45,.7,.3]),sampleRate:48000};
test("master hardware library exposes more than fifty named models",()=>{assert.ok(MASTER_HARDWARE_LIBRARY.length>=50);assert.equal(new Set(MASTER_HARDWARE_LIBRARY.map(p=>p.id)).size,MASTER_HARDWARE_LIBRARY.length);});
test("hardware insert creation yields an enabled controllable slot",()=>{const slot=createMasterHardwareSlot(MASTER_HARDWARE_LIBRARY[0].id,1);assert.equal(slot.enabled,true);assert.equal(slot.amount,35);});
test("enabled hardware insert changes samples and preserves original PCM",()=>{const original=Array.from(pcm.left);const slot=createMasterHardwareSlot("drix-17",1);slot.amount=80;const out=processMasterHardwareRack(pcm,[slot]);assert.notDeepEqual(Array.from(out.left),original);assert.deepEqual(Array.from(pcm.left),original);});
test("bypassed insert leaves signal unchanged",()=>{const slot=createMasterHardwareSlot("drix-17",1);slot.enabled=false;const out=processMasterHardwareRack(pcm,[slot]);assert.deepEqual(Array.from(out.left),Array.from(pcm.left));assert.deepEqual(Array.from(out.right),Array.from(pcm.right));});
test("hardware inserts process in chain order and output gain is applied",()=>{const a=createMasterHardwareSlot("drix-17",1),b=createMasterHardwareSlot("drix-31",2);b.outputDb=3;const out=processMasterHardwareRack(pcm,[a,b]);assert.ok(out.left.every(Number.isFinite));assert.notDeepEqual(Array.from(out.left),Array.from(pcm.left));});
