import assert from "node:assert/strict";
import test from "node:test";
import { getPitchMotionSettings, buildEqResponsePath, buildFxChain, DEFAULT_EQ_BANDS, type FxSlot } from "../audio-dsp-engine.ts";
import {
  analyzeStereoPcm,
  estimateTruePeakDb,
  limitStereoPcm,
  measureIntegratedLufs,
  normalizeToLufs,
  processStereoDynamics,
  processStereoDynamicEq,
  processStereoTransientDesigner,
  processStereoEq,
  type StereoPcm
} from "../audio-engine-pro.ts";

const makeTone = (frequency: number, amplitude: number, seconds = 1, sampleRate = 48000): StereoPcm => {
  const length = Math.floor(seconds * sampleRate);
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const value = amplitude * Math.sin(2 * Math.PI * frequency * i / sampleRate);
    left[i] = value;
    right[i] = value;
  }
  return { left, right, sampleRate };
};

test("BS.1770 loudness returns a stable finite reading and gates silence", () => {
  const tone = makeTone(1000, 0.1, 4);
  const reading = measureIntegratedLufs(tone.left, tone.right, tone.sampleRate);
  assert.ok(Number.isFinite(reading.integratedLufs));
  assert.ok(reading.integratedLufs > -35 && reading.integratedLufs < -15);
  const silence = new Float32Array(48000);
  assert.equal(measureIntegratedLufs(silence, silence, 48000).integratedLufs, -70);
});

test("stereo analysis distinguishes in-phase and polarity-inverted signals", () => {
  const tone = makeTone(440, 0.5, 1);
  const inPhase = analyzeStereoPcm(tone.left, tone.right, tone.sampleRate);
  assert.ok(inPhase.phaseCorrelation > 0.999);
  const inverted = Float32Array.from(tone.right, value => -value);
  const outOfPhase = analyzeStereoPcm(tone.left, inverted, tone.sampleRate);
  assert.ok(outOfPhase.phaseCorrelation < -0.999);
  assert.ok(outOfPhase.truePeakDb >= outOfPhase.samplePeakDb - 0.1);
});

test("true-peak estimator detects inter-sample overs above sample peak", () => {
  const sampleRate = 48000;
  const length = 1024;
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const v = 0.92 * Math.sin(2 * Math.PI * 997 * (i + 0.23) / sampleRate);
    left[i] = v; right[i] = v;
  }
  const samplePeak = 20 * Math.log10(Math.max(...left.map(Math.abs)));
  assert.ok(estimateTruePeakDb(left, right, 4) >= samplePeak - 0.05);
});

test("linked compressor, gate and limiter remain finite and respect ceiling", () => {
  const tone = makeTone(180, 0.9, 0.5);
  const compressed = processStereoDynamics(tone, {
    thresholdDb: -18, ratio: 4, attackMs: 5, releaseMs: 100, kneeDb: 6,
    gateThresholdDb: -55, gateRangeDb: -48, makeupDb: 0
  });
  const limited = limitStereoPcm(compressed, -1, 5, 80);
  const peak = Math.max(...limited.left.map(Math.abs), ...limited.right.map(Math.abs));
  assert.ok(peak <= Math.pow(10, -1 / 20) + 1e-5);
  assert.ok(limited.left.every(Number.isFinite));
});

test("offline EQ supports cascaded filter slopes without changing buffer length", () => {
  const tone = makeTone(80, 0.5, 0.25);
  const filtered = processStereoEq(tone, [{ type: "highpass", frequency: 120, slopeDbOct: 24 }]);
  assert.equal(filtered.left.length, tone.left.length);
  const before = tone.left.reduce((sum, value) => sum + value * value, 0);
  const after = filtered.left.reduce((sum, value) => sum + value * value, 0);
  assert.ok(after < before);
});

test("LUFS normalization is bounded and final output is peak limited", () => {
  const tone = makeTone(1000, 0.08, 2);
  const mastered = normalizeToLufs(tone, -14, -1);
  const metrics = analyzeStereoPcm(mastered.left, mastered.right, mastered.sampleRate);
  assert.ok(metrics.truePeakDb <= -0.8);
  assert.ok(metrics.lufs > -18 && metrics.lufs < -10);
});

test("pitch-motion settings stay bounded and keep delay modulation positive", () => {
  const vibrato: FxSlot = { id: "v", type: "vibrato", label: "Vibrato", enabled: true, mix: 0.5, param1: 0.4, param2: 0.7 };
  const microPitch: FxSlot = { id: "m", type: "micro_pitch", label: "Micro Pitch", enabled: true, mix: 0.6, param1: 0.3, param2: 0.8 };
  const a = getPitchMotionSettings(vibrato);
  const b = getPitchMotionSettings(microPitch);
  assert.ok(a.rateHz >= 0.2 && a.rateHz <= 8);
  assert.ok(b.rateHz >= 0.08 && b.rateHz <= 1);
  assert.ok(a.baseDelaySeconds > a.depthSeconds);
  assert.ok(b.baseDelaySeconds > b.depthSeconds);
  assert.equal(a.mix, 0.5);
  assert.equal(b.mix, 0.6);
});

test("vibrato and micro-pitch build live Web Audio node graphs with running LFOs", () => {
  const started: number[] = [];
  const nodes: Array<{ kind: string; connect: () => void }> = [];
  const makeNode = (kind: string) => {
    const node = {
      kind,
      gain: { value: 0 },
      delayTime: { value: 0 },
      frequency: { value: 0 },
      pan: { value: 0 },
      connect: (_destination: unknown) => { nodes.push({ kind, connect: () => undefined }); },
      start: (time = 0) => { started.push(time); }
    };
    return node;
  };
  const context = {
    createGain: () => makeNode("gain"),
    createDelay: () => makeNode("delay"),
    createOscillator: () => makeNode("oscillator"),
    createStereoPanner: () => makeNode("panner")
  } as unknown as BaseAudioContext;
  const source = makeNode("source") as unknown as AudioNode;
  const vibrato: FxSlot = { id: "v", type: "vibrato", label: "Vibrato", enabled: true, mix: 0.5, param1: 0.4, param2: 0.7 };
  const microPitch: FxSlot = { id: "m", type: "micro_pitch", label: "Micro Pitch", enabled: true, mix: 0.6, param1: 0.3, param2: 0.8 };
  buildFxChain(context, source, [vibrato], 1.25);
  assert.equal(started.length, 1);
  assert.equal(started[0], 1.25);
  started.length = 0;
  buildFxChain(context, source, [microPitch], 2.5);
  assert.equal(started.length, 2);
  assert.ok(started.every(time => time === 2.5));
  assert.ok(nodes.length > 0);
});

test("dynamic EQ applies linked, frequency-selective gain reduction", () => {
  const tone = makeTone(1000, 0.8, 0.5);
  const processed = processStereoDynamicEq(tone, [{ frequency: 1000, q: 1, enabled: true }], {
    thresholdDb: -24, rangeDb: 9, attackMs: 5, releaseMs: 120
  });
  const rms = (data: Float32Array) => Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length);
  assert.ok(rms(processed.left) < rms(tone.left) * 0.8);
  assert.ok(processed.left.every(Number.isFinite));
  assert.ok(processed.right.every(Number.isFinite));
  const unrelated = processStereoDynamicEq(makeTone(100, 0.2, 0.5), [{ frequency: 6000, q: 1 }], {
    thresholdDb: -36, rangeDb: 12, attackMs: 5, releaseMs: 120
  });
  assert.ok(Math.abs(rms(unrelated.left) - rms(makeTone(100, 0.2, 0.5).left)) < 0.01);
});

test("transient designer uses separate fast and body envelopes for attack and sustain", () => {
  const sampleRate = 48000;
  const length = sampleRate;
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const value = 0.55 * Math.sin(2 * Math.PI * 220 * i / sampleRate);
    left[i] = value;
    right[i] = value;
  }
  const processed = processStereoTransientDesigner({ left, right, sampleRate }, {
    attackDb: 9, sustainDb: -6, attackMs: 2, releaseMs: 90
  });
  const rmsRange = (data: Float32Array, start: number, end: number) => {
    let energy = 0;
    for (let i = start; i < end; i++) energy += data[i] * data[i];
    return Math.sqrt(energy / Math.max(1, end - start));
  };
  const attackRms = rmsRange(processed.left, 0, 240);
  const bodyRms = rmsRange(processed.left, 12000, 18000);
  assert.ok(attackRms > bodyRms * 1.15);
  assert.ok(processed.left.every(Number.isFinite));
  assert.ok(processed.right.every(Number.isFinite));
});

test("FX modulation matrix connects LFO, envelope and audio sources to real FX parameters", () => {
  const started: number[] = [];
  let connections = 0;
  const makeNode = () => ({
    gain: { value: 0 },
    delayTime: { value: 0 },
    frequency: { value: 0 },
    pan: { value: 0 },
    offset: {
      value: 0,
      setValueAtTime: () => undefined,
      linearRampToValueAtTime: () => undefined,
      setTargetAtTime: () => undefined
    },
    connect: (_destination: unknown) => { connections++; },
    start: (time = 0) => { started.push(time); }
  });
  const context = {
    createGain: () => makeNode(),
    createDelay: () => makeNode(),
    createOscillator: () => makeNode(),
    createConstantSource: () => makeNode(),
    createStereoPanner: () => makeNode()
  } as unknown as BaseAudioContext;
  const source = makeNode() as unknown as AudioNode;
  const vibrato: FxSlot = {
    id: "v", type: "vibrato", label: "Vibrato", enabled: true, mix: 0.4,
    param1: 0.35, param2: 0.3, routingMode: "parallel", parallelMix: 0.35
  };
  const routes = [
    { id: "lfo", enabled: true, source: "lfo" as const, targetSlotId: "v", targetParam: "rate" as const, amount: 0.2, rateHz: 1.2, attackMs: 10, decayMs: 100, releaseMs: 200 },
    { id: "env", enabled: true, source: "envelope" as const, targetSlotId: "v", targetParam: "depth" as const, amount: 0.3, rateHz: 1, attackMs: 20, decayMs: 100, releaseMs: 300 },
    { id: "audio", enabled: true, source: "audio" as const, targetSlotId: "v", targetParam: "mix" as const, amount: 0.1, rateHz: 1, attackMs: 20, decayMs: 100, releaseMs: 300 }
  ];
  const output = buildFxChain(context, source, [vibrato], 3.5, routes);
  assert.ok(output);
  assert.equal(started.length, 3); // Effect LFO, modulation LFO and envelope source.
  assert.ok(started.every(time => time === 3.5));
  assert.ok(connections >= 15); // Includes the parallel dry/wet split and all modulation links.
});


test("every declared FX module builds a connected processing graph", () => {
  let connections = 0;
  let starts = 0;
  const parameter = () => ({
    value: 0,
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    setTargetAtTime: () => undefined,
    cancelScheduledValues: () => undefined
  });
  const node = () => ({
    gain: parameter(), delayTime: parameter(), frequency: parameter(), pan: parameter(),
    Q: parameter(), positionX: parameter(), positionY: parameter(), positionZ: parameter(),
    offset: parameter(), type: "lowpass", panningModel: "equalpower", distanceModel: "inverse",
    refDistance: 1, maxDistance: 10000, rolloffFactor: 1, curve: null, oversample: "none",
    connect: () => { connections++; },
    start: () => { starts++; }
  });
  const context = {
    sampleRate: 48000,
    createGain: node,
    createDelay: node,
    createOscillator: node,
    createStereoPanner: node,
    createBiquadFilter: node,
    createWaveShaper: node,
    createConvolver: () => ({ ...node(), buffer: null }),
    createPanner: node,
    createChannelSplitter: node,
    createChannelMerger: node,
    createConstantSource: node,
    createBuffer: (_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length)
    })
  } as unknown as BaseAudioContext;
  const source = node() as unknown as AudioNode;
  const types: FxSlot["type"][] = [
    "reverb", "convolution", "delay", "echo", "chorus", "flanger", "phaser",
    "saturation", "distortion", "exciter", "stereo_width", "spatial_3d",
    "spectral_orbit", "vibrato", "micro_pitch", "tremolo", "transient"
  ];
  const fakeWorklet = class {
    connect() { connections++; }
    constructor(_ctx: BaseAudioContext, _name: string, _options: unknown) {}
  };
  const globalBag = globalThis as unknown as Record<string, unknown>;
  const previousWorklet = globalBag.AudioWorkletNode;
  globalBag.AudioWorkletNode = fakeWorklet;
  try {
    for (const type of types) {
      const before = connections;
      const slot: FxSlot = {
        id: type, type, label: type, enabled: true, mix: 0.65,
        param1: 0.45, param2: 0.6, param3: type === "stereo_width" ? 180 : 35
      };
      const output = buildFxChain(context, source, [slot], 0, [], true);
      assert.ok(output, `missing output for ${type}`);
      assert.ok(connections > before, `${type} did not connect any processing nodes`);
    }
  } finally {
    if (previousWorklet === undefined) delete globalBag.AudioWorkletNode;
    else globalBag.AudioWorkletNode = previousWorklet;
  }
  assert.ok(starts >= 10, "modulated effects should start their LFO or modulation sources");
});

test("stereo width and 3D spatial effects honor their wet mix", () => {
  let gainNodes = 0;
  const param = () => ({ value: 0 });
  const makeNode = () => ({
    gain: param(), delayTime: param(), frequency: param(), pan: param(),
    positionX: param(), positionY: param(), positionZ: param(),
    connect: () => undefined, start: () => undefined
  });
  const context = {
    sampleRate: 48000,
    createGain: () => { gainNodes++; return makeNode(); },
    createChannelSplitter: makeNode,
    createChannelMerger: makeNode,
    createPanner: () => ({ ...makeNode(), panningModel: "", distanceModel: "" })
  } as unknown as BaseAudioContext;
  const source = makeNode() as unknown as AudioNode;
  const beforeWidth = gainNodes;
  buildFxChain(context, source, [{
    id: "width", type: "stereo_width", label: "Width", enabled: true,
    mix: 0.5, param1: 0.5, param2: 0.5, param3: 200
  }]);
  assert.ok(gainNodes > beforeWidth, "stereo width should create a blended processing path");
  const beforeSpatial = gainNodes;
  buildFxChain(context, source, [{
    id: "spatial", type: "spatial_3d", label: "Spatial", enabled: true,
    mix: 0.5, param1: 0.5, param2: 0.5, param3: 90
  }]);
  assert.ok(gainNodes >= beforeSpatial + 3, "3D panning should have dry, wet and sum gain stages");
});

test("parametric EQ response curve follows enabled filters, gain, Q and bypass", () => {
  const flat = buildEqResponsePath(DEFAULT_EQ_BANDS);
  assert.match(flat, /^M 0\.00 125\.00/);
  const boosted = DEFAULT_EQ_BANDS.map(b => b.id === "presence" ? { ...b, enabled: true, gain: 8, freq: 3000, q: 1.2 } : b);
  const boostPath = buildEqResponsePath(boosted);
  assert.notEqual(boostPath, flat);
  assert.equal(buildEqResponsePath(boosted, true), flat);
  assert.equal(buildEqResponsePath(boosted, false, "missing"), flat);
  const highpass = DEFAULT_EQ_BANDS.map(b => b.id === "hpf" ? { ...b, enabled: true, freq: 120 } : b);
  assert.notEqual(buildEqResponsePath(highpass), flat);
  assert.notEqual(buildEqResponsePath(boosted, false, "presence"), flat);
});
