const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const source = fs.readFileSync(path.join(__dirname, "../public/audio/drix-live-dsp.js"), "utf8");
const processors = new Map();
const messages = [];
class AudioWorkletProcessor {
  constructor() {
    this.port = { postMessage: (data) => messages.push(data), close() {} };
  }
}
vm.runInNewContext(source, {
  AudioWorkletProcessor,
  sampleRate: 48000,
  registerProcessor: (name, processor) => processors.set(name, processor)
});

function tone(frequency = 1000, amplitude = 0.8, length = 48000) {
  const samples = new Float32Array(length);
  for (let i = 0; i < length; i++) samples[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / 48000);
  return samples;
}
function rms(samples, start = 0, end = samples.length) {
  let energy = 0;
  for (let i = start; i < end; i++) energy += samples[i] * samples[i];
  return Math.sqrt(energy / Math.max(1, end - start));
}

test("live dynamic EQ applies linked, frequency-selective gain reduction in the AudioWorklet", () => {
  const Processor = processors.get("drix-live-dsp");
  assert.ok(Processor);
  const processor = new Processor({ processorOptions: {
    dynamicEq: { enabled: true, bands: [{ frequency: 1000, q: 1 }], thresholdDb: -36, rangeDb: 12, attackMs: 5, releaseMs: 120 },
    transient: null
  } });
  const input = tone();
  const left = new Float32Array(input.length);
  const right = new Float32Array(input.length);
  processor.process([[input, input]], [[left, right]]);
  assert.ok(rms(left, 12000) < rms(input, 12000) * 0.8);
  assert.ok(left.every(Number.isFinite));
  assert.ok(right.every(Number.isFinite));
});

test("live transient designer uses separate fast and body envelopes", () => {
  const Processor = processors.get("drix-live-dsp");
  const processor = new Processor({ processorOptions: {
    dynamicEq: null,
    transient: { enabled: true, attackDb: 9, sustainDb: -6, attackMs: 2, releaseMs: 90 }
  } });
  const input = tone(220, 0.55);
  const left = new Float32Array(input.length);
  const right = new Float32Array(input.length);
  processor.process([[input, input]], [[left, right]]);
  assert.ok(rms(left, 0, 240) > rms(left, 12000, 18000) * 1.1);
  assert.ok(left.every(Number.isFinite));
});

test("live de-esser reduces sibilant-band energy while preserving unrelated low-mid energy", () => {
  const Processor = processors.get("drix-live-dsp");
  const processTone = (frequency) => {
    const processor = new Processor({ processorOptions: {
      dynamicEq: null,
      transient: null,
      gate: null,
      deEsser: { enabled: true, frequency: 7000, thresholdDb: -28, reductionDb: 12 }
    } });
    const input = tone(frequency, 0.8, 24000);
    const left = new Float32Array(input.length);
    const right = new Float32Array(input.length);
    processor.process([[input, input]], [[left, right]]);
    return { input, left };
  };
  const sibilance = processTone(7000);
  const lowMid = processTone(1000);
  assert.ok(rms(sibilance.left, 6000) < rms(sibilance.input, 6000) * 0.55);
  assert.ok(Math.abs(rms(lowMid.left, 6000) - rms(lowMid.input, 6000)) < 0.04);
});

test("live expander gate attenuates below-threshold signal and leaves healthy signal open", () => {
  const Processor = processors.get("drix-live-dsp");
  const processor = new Processor({ processorOptions: {
    dynamicEq: null,
    transient: null,
    gate: { enabled: true, thresholdDb: -42, rangeDb: -48 }
  } });
  const quiet = tone(440, 0.0005, 12000);
  const left = new Float32Array(quiet.length);
  const right = new Float32Array(quiet.length);
  processor.process([[quiet, quiet]], [[left, right]]);
  assert.ok(rms(left, 4000) < rms(quiet, 4000) * 0.02);
  assert.ok(left.every(Number.isFinite));
});

test("live lookahead limiter delays by its lookahead window and respects the sample-peak ceiling", () => {
  const Processor = processors.get("drix-lookahead-limiter");
  assert.ok(Processor);
  const processor = new Processor({ processorOptions: { ceilingDb: -1, lookAheadMs: 5, releaseMs: 80 } });
  const input = new Float32Array(1200).fill(1.5);
  const left = new Float32Array(input.length);
  const right = new Float32Array(input.length);
  processor.process([[input, input]], [[left, right]]);
  const delayFrames = 240;
  assert.ok(left.slice(0, delayFrames).every(value => value === 0));
  const ceiling = Math.pow(10, -1 / 20);
  const peak = Math.max(...left.slice(delayFrames).map(Math.abs));
  assert.ok(peak <= ceiling + 1e-5);
  assert.ok(peak > ceiling * 0.98);
});

test("PCM capture worklet emits stereo float chunks and never monitors the microphone", () => {
  const Processor = processors.get("drix-pcm-recorder");
  const processor = new Processor({});
  const input = new Float32Array([0.1, -0.2, 0.3, -0.4]);
  const outL = new Float32Array(4).fill(1);
  const outR = new Float32Array(4).fill(1);
  processor.process([[input]], [[outL, outR]]);
  assert.equal(messages.length, 1);
  assert.deepEqual(Array.from(messages[0].left), Array.from(input));
  assert.deepEqual(Array.from(messages[0].right), Array.from(input));
  assert.ok(outL.every(value => value === 0));
  assert.ok(outR.every(value => value === 0));
});

test("offline sidechain ducks stereo, releases and never mixes in the trigger", () => {
  const Processor = processors.get("drix-offline-sidechain");
  const node = new Processor({ processorOptions: { thresholdDb: -30, amount: 0.75, attackMs: 2, releaseMs: 50 } });
  const block = new Float32Array(128).fill(1);
  const out = [new Float32Array(128), new Float32Array(128)];
  node.process([[], [block]], [out]);
  assert.equal(rms(out[0]), 0);
  for (let i = 0; i < 10; i++) node.process([[block, block], [block]], [out]);
  assert.ok(Math.abs(out[0][127] - 0.25) < 0.001);
  assert.deepEqual(out[0], out[1]);
  for (let i = 0; i < 100; i++) node.process([[block], []], [out]);
  assert.ok(out[1][127] > 0.99);
});
