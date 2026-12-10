class DrixSidechainProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const settings = options.processorOptions || {};
    this.thresholdDb = settings.thresholdDb ?? -24;
    this.ratio = settings.ratio ?? 4;
    this.attackMs = settings.attackMs ?? 5;
    this.releaseMs = settings.releaseMs ?? 120;
    this.envelope = 0;
    this.enabled = settings.enabled !== false;
    this.port.onmessage = event => {
      const next = event.data || {};
      if (typeof next.enabled === "boolean") this.enabled = next.enabled;
      if (Number.isFinite(next.thresholdDb)) this.thresholdDb = Math.max(-80, Math.min(0, next.thresholdDb));
      if (Number.isFinite(next.ratio)) this.ratio = Math.max(1, Math.min(20, next.ratio));
      if (Number.isFinite(next.attackMs)) this.attackMs = Math.max(0.1, Math.min(200, next.attackMs));
      if (Number.isFinite(next.releaseMs)) this.releaseMs = Math.max(5, Math.min(2000, next.releaseMs));
    };
  }

  process(inputs, outputs) {
    const program = inputs[0] || [];
    const key = inputs[1] || [];
    const output = outputs[0] || [];
    const frames = output[0]?.length || 0;
    const attack = Math.exp(-1 / (sampleRate * this.attackMs / 1000));
    const release = Math.exp(-1 / (sampleRate * this.releaseMs / 1000));
    for (let i = 0; i < frames; i++) {
      if (!this.enabled) {
        for (let channel = 0; channel < output.length; channel++) {
          const source = program[channel] || program[0];
          output[channel][i] = source?.[i] || 0;
        }
        continue;
      }
      const keyL = key[0]?.[i] || 0;
      const keyR = key[1]?.[i] ?? keyL;
      const detector = Math.max(Math.abs(keyL), Math.abs(keyR));
      const coefficient = detector > this.envelope ? attack : release;
      this.envelope = coefficient * this.envelope + (1 - coefficient) * detector;
      const levelDb = 20 * Math.log10(Math.max(1e-9, this.envelope));
      const over = levelDb - this.thresholdDb;
      const reductionDb = over > 0 ? (1 / this.ratio - 1) * over : 0;
      const gain = Math.pow(10, reductionDb / 20);
      for (let channel = 0; channel < output.length; channel++) {
        const source = program[channel] || program[0];
        output[channel][i] = (source?.[i] || 0) * gain;
      }
    }
    return true;
  }
}

registerProcessor("drix-sidechain-compressor", DrixSidechainProcessor);
