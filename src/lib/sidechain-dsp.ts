/**
 * Offline linked-stereo sidechain compressor.
 * The detector is driven by an independent key signal (for example, a vocal bus)
 * while gain reduction is applied to the program signal (for example, music).
 */
export type SidechainSettings = {
  thresholdDb: number;
  ratio: number;
  attackMs: number;
  releaseMs: number;
  kneeDb?: number;
  makeupDb?: number;
};

export type StereoPcmBuffer = {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const toDb = (value: number) => 20 * Math.log10(Math.max(1e-12, value));
const toGain = (db: number) => Math.pow(10, db / 20);

function reductionForLevel(levelDb: number, thresholdDb: number, ratio: number, kneeDb: number) {
  const over = levelDb - thresholdDb;
  if (kneeDb > 0 && over > -kneeDb / 2 && over < kneeDb / 2) {
    const x = over + kneeDb / 2;
    return (1 / ratio - 1) * x * x / (2 * kneeDb);
  }
  return over > 0 ? (1 / ratio - 1) * over : 0;
}

/**
 * Compresses program audio according to the external key input.
 * Both inputs are linked to mono peak detection so stereo image remains stable.
 * Invalid samples are treated as silence; input buffers are never mutated.
 */
export function processSidechainCompression(
  program: StereoPcmBuffer,
  key: StereoPcmBuffer,
  settings: SidechainSettings
): StereoPcmBuffer {
  const sampleRate = Math.max(1, Math.floor(program.sampleRate));
  const length = Math.min(program.left.length, program.right.length);
  const keyLength = Math.min(key.left.length, key.right.length);
  if (length === 0 || keyLength === 0) {
    return { left: program.left.slice(0, length), right: program.right.slice(0, length), sampleRate };
  }

  const threshold = clamp(Number.isFinite(settings.thresholdDb) ? settings.thresholdDb : -24, -80, 0);
  const ratio = clamp(Number.isFinite(settings.ratio) ? settings.ratio : 4, 1, 20);
  const attackMs = clamp(Number.isFinite(settings.attackMs) ? settings.attackMs : 5, 0.1, 200);
  const releaseMs = clamp(Number.isFinite(settings.releaseMs) ? settings.releaseMs : 120, 5, 2000);
  const knee = clamp(Number.isFinite(settings.kneeDb) ? settings.kneeDb! : 6, 0, 24);
  const makeup = toGain(clamp(Number.isFinite(settings.makeupDb) ? settings.makeupDb! : 0, -24, 24));
  const attackCoeff = Math.exp(-1 / (sampleRate * attackMs / 1000));
  const releaseCoeff = Math.exp(-1 / (sampleRate * releaseMs / 1000));
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  let envelope = 0;

  for (let i = 0; i < length; i++) {
    const keyIndex = Math.min(keyLength - 1, i);
    const keyL = Number.isFinite(key.left[keyIndex]) ? Math.abs(key.left[keyIndex]) : 0;
    const keyR = Number.isFinite(key.right[keyIndex]) ? Math.abs(key.right[keyIndex]) : 0;
    const detector = Math.max(keyL, keyR);
    const coefficient = detector > envelope ? attackCoeff : releaseCoeff;
    envelope = coefficient * envelope + (1 - coefficient) * detector;

    const reductionDb = reductionForLevel(toDb(envelope), threshold, ratio, knee);
    const gain = toGain(reductionDb) * makeup;
    const inputL = Number.isFinite(program.left[i]) ? program.left[i] : 0;
    const inputR = Number.isFinite(program.right[i]) ? program.right[i] : 0;
    left[i] = inputL * gain;
    right[i] = inputR * gain;
  }

  return { left, right, sampleRate };
}
