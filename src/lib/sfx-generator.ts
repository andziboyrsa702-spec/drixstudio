import { encodePcmToWav } from "./pitch-dsp";

export type BuiltinSfxKind =
  | "whoosh"
  | "sub-drop"
  | "pop"
  | "shutter"
  | "riser"
  | "chime";

export type BuiltinSfxPreset = {
  id: BuiltinSfxKind;
  name: string;
  category: string;
  durationSec: number;
};

export const BUILTIN_SFX_PRESETS: BuiltinSfxPreset[] = [
  { id: "whoosh", name: "Transition Whoosh", category: "Transition", durationSec: 0.85 },
  { id: "sub-drop", name: "Cinema Sub Impact", category: "Impact", durationSec: 1.4 },
  { id: "pop", name: "Caption Pop Click", category: "UI / Pop", durationSec: 0.28 },
  { id: "shutter", name: "Camera Shutter", category: "Foley", durationSec: 0.32 },
  { id: "riser", name: "Tension Riser", category: "Build", durationSec: 2.0 },
  { id: "chime", name: "Broadcast Chime", category: "Accent", durationSec: 1.1 }
];

/**
 * Generates a genuine 48kHz stereo 16-bit PCM WAV Blob for built-in broadcast SFX.
 */
export function synthesizeSfxWav(kind: BuiltinSfxKind): { blob: Blob; duration: number } {
  const sampleRate = 48000;
  const preset = BUILTIN_SFX_PRESETS.find(p => p.id === kind) ?? BUILTIN_SFX_PRESETS[0];
  const length = Math.round(sampleRate * preset.durationSec);
  const left = new Float32Array(length);
  const right = new Float32Array(length);

  // Simple deterministic PRNG for clean filtered noise
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 1073741823.5) - 1;
  };

  let lpL = 0;
  let lpR = 0;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const p = i / length;
    let sL = 0;
    let sR = 0;

    if (kind === "whoosh") {
      const env = Math.sin(Math.PI * p) ** 1.6;
      const cutoff = 0.02 + 0.38 * Math.sin(Math.PI * p);
      lpL += cutoff * (rand() - lpL);
      lpR += cutoff * (rand() - lpR);
      const sweep = Math.sin(2 * Math.PI * (90 + 260 * Math.sin(Math.PI * p)) * t) * 0.25;
      sL = (lpL * 0.95 + sweep) * env * 0.85;
      sR = (lpR * 0.95 + sweep) * env * 0.85;
    } else if (kind === "sub-drop") {
      const env = Math.exp(-t * 2.6) * Math.min(1, t / 0.008);
      const freq = 135 * Math.exp(-t * 3.8) + 36;
      const sub = Math.sin(2 * Math.PI * freq * t);
      const punch = Math.sin(2 * Math.PI * 220 * t) * Math.exp(-t * 28) * 0.5;
      sL = Math.tanh((sub + punch) * 1.4) * env * 0.9;
      sR = sL;
    } else if (kind === "pop") {
      const env = Math.exp(-t * 26) * Math.min(1, t / 0.003);
      const freq = 420 + 680 * Math.exp(-t * 32);
      sL = Math.sin(2 * Math.PI * freq * t) * env * 0.85;
      sR = sL;
    } else if (kind === "shutter") {
      const click1 = Math.exp(-Math.pow((t - 0.02) / 0.006, 2)) * rand();
      const click2 = Math.exp(-Math.pow((t - 0.085) / 0.009, 2)) * rand() * 0.75;
      sL = (click1 + click2) * 0.9;
      sR = (click1 * 0.92 + click2 * 1.05) * 0.9;
    } else if (kind === "riser") {
      const env = Math.pow(p, 1.8) * (p > 0.94 ? (1 - p) / 0.06 : 1);
      const freq = 110 + 980 * Math.pow(p, 2.2);
      lpL += (0.04 + 0.35 * p) * (rand() - lpL);
      const tone = Math.sin(2 * Math.PI * freq * t) * 0.45 + Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.2;
      sL = (tone + lpL * 0.45) * env * 0.85;
      sR = (tone + lpL * 0.4) * env * 0.85;
    } else {
      // Broadcast chime (clean fifth + octave bell)
      const env = Math.exp(-t * 3.2) * Math.min(1, t / 0.005);
      const f1 = Math.sin(2 * Math.PI * 523.25 * t);
      const f2 = Math.sin(2 * Math.PI * 783.99 * t) * 0.65;
      const f3 = Math.sin(2 * Math.PI * 1046.5 * t) * 0.35;
      sL = (f1 + f2 + f3) * 0.38 * env;
      sR = (f1 * 0.95 + f2 * 1.05 + f3) * 0.38 * env;
    }

    left[i] = Math.max(-0.98, Math.min(0.98, sL));
    right[i] = Math.max(-0.98, Math.min(0.98, sR));
  }

  const wavBuffer = encodePcmToWav([left, right], sampleRate);
  return {
    blob: new Blob([wavBuffer], { type: "audio/wav" }),
    duration: preset.durationSec
  };
}
