/* DRIX live PCM processing worklets.
 * Runs sample-domain envelope following and linked-stereo dynamic EQ off the UI thread.
 */
function drixMakeBiquad(type, frequency, q) {
  const w0 = 2 * Math.PI * Math.max(20, Math.min(sampleRate * 0.45, frequency)) / sampleRate;
  const cosine = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Math.max(0.2, q));
  let b0, b1, b2;
  if (type === "highpass") {
    b0 = (1 + cosine) / 2; b1 = -(1 + cosine); b2 = (1 + cosine) / 2;
  } else {
    b0 = (1 - cosine) / 2; b1 = 1 - cosine; b2 = (1 - cosine) / 2;
  }
  const a0 = 1 + alpha;
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cosine) / a0, a2: (1 - alpha) / a0 };
}
function drixFilterSample(input, state, coefficients) {
  const y = coefficients.b0 * input + coefficients.b1 * state.x1 + coefficients.b2 * state.x2
    - coefficients.a1 * state.y1 - coefficients.a2 * state.y2;
  state.x2 = state.x1; state.x1 = input;
  state.y2 = state.y1; state.y1 = y;
  return y;
}
function drixFilterState() { return { x1: 0, x2: 0, y1: 0, y2: 0 }; }

class DrixLiveDspProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const p = options.processorOptions || {};
    this.transient = p.transient || null;
    this.dynamicEq = p.dynamicEq || null;
    this.bands = (this.dynamicEq?.bands || []).map((band) => {
      const frequency = Math.max(20, Math.min(sampleRate * 0.45, Number(band.frequency) || 1000));
      const q = Math.max(0.2, Math.min(12, Number(band.q) || 1));
      const w0 = 2 * Math.PI * frequency / sampleRate;
      const alpha = Math.sin(w0) / (2 * q);
      const a0 = 1 + alpha;
      return {
        b0: alpha / a0, b1: 0, b2: -alpha / a0,
        a1: (-2 * Math.cos(w0)) / a0, a2: (1 - alpha) / a0,
        zL: [0, 0, 0, 0], zR: [0, 0, 0, 0],
        envelope: 0, gain: 1
      };
    });
    this.fastEnvelope = 0;
    this.bodyEnvelope = 0;
    this.fastAttack = Math.exp(-1 / (sampleRate * Math.max(0.0001, (this.transient?.attackMs || 2) / 1000)));
    this.fastRelease = Math.exp(-1 / (sampleRate * Math.max(0.01, (this.transient?.releaseMs || 120) / 1000)));
    this.bodyAttack = Math.exp(-1 / (sampleRate * 0.025));
    this.bodyRelease = Math.exp(-1 / (sampleRate * 0.18));
    this.eqAttack = Math.exp(-1 / (sampleRate * Math.max(0.0001, (this.dynamicEq?.attackMs || 8) / 1000)));
    this.eqRelease = Math.exp(-1 / (sampleRate * Math.max(0.005, (this.dynamicEq?.releaseMs || 160) / 1000)));
    this.gate = p.gate || null;
    this.gateEnvelope = 0;
    this.gateAttack = Math.exp(-1 / (sampleRate * 0.005));
    this.gateRelease = Math.exp(-1 / (sampleRate * 0.1));
    this.deEsser = p.deEsser || null;
    const essFrequency = Math.max(2000, Math.min(sampleRate * 0.4, Number(this.deEsser?.frequency ?? 6800)));
    this.essHigh = drixMakeBiquad("highpass", essFrequency * 0.72, 0.8);
    this.essLow = drixMakeBiquad("lowpass", Math.min(sampleRate * 0.45, essFrequency * 1.45), 0.8);
    this.essLeftHigh = drixFilterState(); this.essLeftLow = drixFilterState();
    this.essRightHigh = drixFilterState(); this.essRightLow = drixFilterState();
    this.essEnvelope = 0;
    this.essAttack = Math.exp(-1 / (sampleRate * 0.005));
    this.essRelease = Math.exp(-1 / (sampleRate * 0.1));
  }
  bandSample(x, state) {
    const y = state.b0 * x + state.b1 * state.zL[0] + state.b2 * state.zL[1]
      - state.a1 * state.zL[2] - state.a2 * state.zL[3];
    state.zL[1] = state.zL[0]; state.zL[0] = x;
    state.zL[3] = state.zL[2]; state.zL[2] = y;
    return y;
  }
  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!output || output.length === 0) return true;
    const leftIn = input?.[0];
    const rightIn = input?.[1] || leftIn;
    const leftOut = output[0];
    const rightOut = output[1] || output[0];
    if (!leftIn) {
      for (const channel of output) channel.fill(0);
      return true;
    }
    const threshold = Math.max(-60, Math.min(0, Number(this.dynamicEq?.thresholdDb ?? -24)));
    const range = Math.max(0, Math.min(18, Math.abs(Number(this.dynamicEq?.rangeDb ?? 6))));
    const attackDb = Math.max(-12, Math.min(12, Number(this.transient?.attackDb ?? 0)));
    const sustainDb = Math.max(-12, Math.min(12, Number(this.transient?.sustainDb ?? 0)));
    const db = (v) => v > 1e-9 ? 20 * Math.log10(v) : -120;
    const amp = (v) => Math.pow(10, v / 20);
    for (let i = 0; i < leftIn.length; i++) {
      let l = Number.isFinite(leftIn[i]) ? leftIn[i] : 0;
      let r = Number.isFinite(rightIn[i]) ? rightIn[i] : 0;
      if (this.dynamicEq?.enabled && this.bands.length) {
        for (const band of this.bands) {
          const dl = this.bandSample(l, band);
          // Use a separate state vector for the right detector.
          const zr = band.zR;
          const dr = band.b0 * r + band.b1 * zr[0] + band.b2 * zr[1] - band.a1 * zr[2] - band.a2 * zr[3];
          zr[1] = zr[0]; zr[0] = r; zr[3] = zr[2]; zr[2] = dr;
          const detector = Math.max(Math.abs(dl), Math.abs(dr));
          const envCoeff = detector > band.envelope ? this.eqAttack : this.eqRelease;
          band.envelope = envCoeff * band.envelope + (1 - envCoeff) * detector;
          const activity = Math.max(0, Math.min(1, (db(band.envelope) - threshold) / 18));
          const target = amp(-activity * range);
          const gainCoeff = target < band.gain ? this.eqAttack : this.eqRelease;
          band.gain = gainCoeff * band.gain + (1 - gainCoeff) * target;
          l += dl * (band.gain - 1);
          r += dr * (band.gain - 1);
        }
      }
      if (this.transient?.enabled) {
        const detector = Math.max(Math.abs(l), Math.abs(r));
        const fastCoeff = detector > this.fastEnvelope ? this.fastAttack : this.fastRelease;
        const bodyCoeff = detector > this.bodyEnvelope ? this.bodyAttack : this.bodyRelease;
        this.fastEnvelope = fastCoeff * this.fastEnvelope + (1 - fastCoeff) * detector;
        this.bodyEnvelope = bodyCoeff * this.bodyEnvelope + (1 - bodyCoeff) * detector;
        const share = Math.max(0, Math.min(1, (this.fastEnvelope - this.bodyEnvelope * 0.85) / Math.max(1e-9, this.fastEnvelope)));
        const gain = amp(attackDb * share + sustainDb * (1 - share));
        const mix = Math.max(0, Math.min(1, Number(this.transient.mix ?? 1)));
        const parallelMix = Math.max(0, Math.min(1, Number(this.transient.parallelMix ?? 1)));
        const wet = mix * parallelMix;
        l *= 1 + (gain - 1) * wet;
        r *= 1 + (gain - 1) * wet;
      }
      if (this.deEsser?.enabled && Number(this.deEsser.reductionDb) > 0) {
        const essL = drixFilterSample(drixFilterSample(l, this.essLeftHigh, this.essHigh), this.essLeftLow, this.essLow);
        const essR = drixFilterSample(drixFilterSample(r, this.essRightHigh, this.essHigh), this.essRightLow, this.essLow);
        const essLevel = Math.max(Math.abs(essL), Math.abs(essR));
        const essCoeff = essLevel > this.essEnvelope ? this.essAttack : this.essRelease;
        this.essEnvelope = essCoeff * this.essEnvelope + (1 - essCoeff) * essLevel;
        const thresholdDb = Math.max(-60, Math.min(0, Number(this.deEsser.thresholdDb ?? -28)));
        const reductionDb = Math.max(0, Math.min(18, Number(this.deEsser.reductionDb)));
        const essMix = Math.max(0, Math.min(1, (db(this.essEnvelope) - thresholdDb) / 18)) * reductionDb;
        const essGain = amp(-essMix);
        l = l - essL + essL * essGain;
        r = r - essR + essR * essGain;
      }
      if (this.gate?.enabled) {
        const detector = Math.max(Math.abs(l), Math.abs(r));
        const coeff = detector > this.gateEnvelope ? this.gateAttack : this.gateRelease;
        this.gateEnvelope = coeff * this.gateEnvelope + (1 - coeff) * detector;
        const levelDb = db(this.gateEnvelope);
        const thresholdDb = Math.max(-60, Math.min(-10, Number(this.gate.thresholdDb ?? -42)));
        const floorDb = Math.max(-96, Math.min(0, Number(this.gate.rangeDb ?? -48)));
        const reductionDb = floorDb * Math.max(0, Math.min(1, (thresholdDb - levelDb) / 18));
        const gateGain = amp(reductionDb);
        l *= gateGain; r *= gateGain;
      }
      leftOut[i] = l;
      if (rightOut !== leftOut) rightOut[i] = r;
    }
    return true;
  }
}
class DrixPcmRecorderProcessor extends AudioWorkletProcessor {
  process(inputs, outputs) {
    const output = outputs[0];
    if (output) for (const channel of output) channel.fill(0);
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const left = new Float32Array(input[0]);
    const right = new Float32Array(input[1] || input[0]);
    this.port.postMessage({ left, right, frame: typeof currentFrame === "number" ? currentFrame : 0 }, [left.buffer, right.buffer]);
    return true;
  }
}
class DrixLookaheadLimiterProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const p = options.processorOptions || {};
    this.lookAheadFrames = Math.max(1, Math.min(2048, Math.round(sampleRate * Math.max(1, Math.min(20, p.lookAheadMs ?? 5)) / 1000)));
    this.delayLeft = new Float32Array(this.lookAheadFrames);
    this.delayRight = new Float32Array(this.lookAheadFrames);
    this.writeIndex = 0;
    this.frameIndex = 0;
    this.queueCapacity = this.lookAheadFrames + 2;
    this.queueValues = new Float32Array(this.queueCapacity);
    this.queueIndices = new Float64Array(this.queueCapacity);
    this.queueHead = 0;
    this.queueTail = 0;
    this.ceiling = Math.pow(10, Math.max(-12, Math.min(0, p.ceilingDb ?? -1)) / 20);
    this.release = Math.exp(-1 / (sampleRate * Math.max(0.005, (p.releaseMs ?? 80) / 1000)));
    this.gain = 1;
  }
  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!output || output.length === 0) return true;
    const leftIn = input?.[0];
    const rightIn = input?.[1] || leftIn;
    const leftOut = output[0];
    const rightOut = output[1] || output[0];
    if (!leftIn) {
      for (const channel of output) channel.fill(0);
      return true;
    }
    for (let i = 0; i < leftIn.length; i++) {
      const l = Number.isFinite(leftIn[i]) ? leftIn[i] : 0;
      const r = Number.isFinite(rightIn[i]) ? rightIn[i] : 0;
      const delayedL = this.delayLeft[this.writeIndex];
      const delayedR = this.delayRight[this.writeIndex];
      this.delayLeft[this.writeIndex] = l;
      this.delayRight[this.writeIndex] = r;
      this.writeIndex = (this.writeIndex + 1) % this.lookAheadFrames;

      const peak = Math.max(Math.abs(l), Math.abs(r));
      while (this.queueTail > this.queueHead) {
        const last = (this.queueTail - 1) % this.queueCapacity;
        if (this.queueValues[last] > peak) break;
        this.queueTail--;
      }
      const tailIndex = this.queueTail % this.queueCapacity;
      this.queueValues[tailIndex] = peak;
      this.queueIndices[tailIndex] = this.frameIndex;
      this.queueTail++;
      const oldest = this.frameIndex - this.lookAheadFrames;
      while (this.queueTail > this.queueHead && this.queueIndices[this.queueHead % this.queueCapacity] < oldest) this.queueHead++;

      const windowPeak = this.queueTail > this.queueHead ? this.queueValues[this.queueHead % this.queueCapacity] : 0;
      const targetGain = windowPeak > this.ceiling ? this.ceiling / windowPeak : 1;
      this.gain = targetGain < this.gain ? targetGain : this.release * this.gain + (1 - this.release) * targetGain;
      leftOut[i] = delayedL * this.gain;
      if (rightOut !== leftOut) rightOut[i] = delayedR * this.gain;
      this.frameIndex++;
    }
    return true;
  }
}
registerProcessor("drix-live-dsp", DrixLiveDspProcessor);
registerProcessor("drix-lookahead-limiter", DrixLookaheadLimiterProcessor);
registerProcessor("drix-pcm-recorder", DrixPcmRecorderProcessor);

// During offline rendering there is no animation clock to drive the live RMS
// detector. Input 1 controls gain only and must never enter the output mix.
class DrixOfflineSidechain extends AudioWorkletProcessor {
  constructor({ processorOptions: settings }) {
    super();
    this.threshold = settings.thresholdDb;
    this.amount = Math.max(0, Math.min(0.9, settings.amount));
    this.attack = Math.exp(-1 / (sampleRate * Math.max(0.001, settings.attackMs / 1000)));
    this.release = Math.exp(-1 / (sampleRate * Math.max(0.001, settings.releaseMs / 1000)));
    this.gain = 1;
  }
  process([program, trigger], [output]) {
    let energy = 0;
    for (const channel of trigger) {
      for (let i = 0; i < channel.length; i++) energy += channel[i] * channel[i];
    }
    const rms = Math.sqrt(energy / Math.max(1, trigger.length * output[0].length));
    const activity = Math.min(1, Math.max(0, (20 * Math.log10(Math.max(1e-6, rms)) - this.threshold) / 18));
    const target = 1 - activity * this.amount;
    const coefficient = target < this.gain ? this.attack : this.release;
    for (let i = 0; i < output[0].length; i++) {
      this.gain = target + coefficient * (this.gain - target);
      for (let ch = 0; ch < output.length; ch++) {
        output[ch][i] = ((program[ch] || program[0])?.[i] ?? 0) * this.gain;
      }
    }
    return true;
  }
}
registerProcessor("drix-offline-sidechain", DrixOfflineSidechain);
