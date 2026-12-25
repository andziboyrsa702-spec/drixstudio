/**
 * DRIX STUDIO — Original Web Audio Soundtrack Synthesizer for the 20 10-second Intros
 * Exact real-time port of the `soundtrack()` generator from `intros.py`
 * (warm chord pad, rhythmic arpeggio, kick/snare groove, riser whoosh, impact sub, subscribe chime).
 */

import type { IntroSoundPreset } from "./drix-intros-pack-20";

const SEC = 10;

export function synthesizeIntroBuffer(ctx: BaseAudioContext, preset: IntroSoundPreset): AudioBuffer {
  const sr = ctx.sampleRate;
  const n = Math.floor(sr * SEC);
  const buffer = ctx.createBuffer(1, n, sr);
  const out = buffer.getChannelData(0);

  // Seeded deterministic noise for whooshes/snares
  let seed = 1337;
  const noise = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    noise[i] = ((seed - 1) / 2147483646) * 2 - 1;
  }

  const add = (atSec: number, gain: number, samples: number, fn: (x: number, idx: number) => number) => {
    const start = Math.floor(atSec * sr);
    const len = Math.min(samples, n - start);
    if (start < 0 || len <= 0) return;
    for (let i = 0; i < len; i++) {
      out[start + i] += gain * fn(i / sr, i);
    }
  };

  const tone = (freq: number, dur: number, decay: number, kind: IntroSoundPreset["waveKind"], gain: number, at: number) => {
    add(at, gain, Math.floor(dur * sr), x => {
      let s = Math.sin(Math.PI * 2 * freq * x);
      if (kind === "square") s = (s >= 0 ? 1 : -1) * 0.4;
      else if (kind === "soft") s = s + 0.3 * Math.sin(Math.PI * 4 * freq * x);
      return s * Math.exp(-x * decay) * Math.min(1, x * 80);
    });
  };

  // Warm chord pad
  for (const semi of preset.chord) {
    const f = preset.root * Math.pow(2, semi / 12);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] += 0.05 * Math.sin(Math.PI * 2 * f * t) * Math.min(1, t / 2);
    }
  }

  // Arpeggio + drums
  const beat = 60 / preset.bpm;
  const steps = Math.floor((SEC / beat) * 2);
  for (let i = 0; i < steps; i++) {
    const at = (i * beat) / 2;
    const semi = preset.chord[i % preset.chord.length];
    tone(preset.root * 2 * Math.pow(2, semi / 12), 0.5, 8, preset.waveKind, 0.16, at);
    if (preset.drums && i % 2 === 0) {
      add(at, 0.48, Math.floor(0.25 * sr), x =>
        Math.sin(Math.PI * 2 * (50 * x + 4 * (1 - Math.exp(-x * 30)))) * Math.exp(-x * 14)
      );
    }
    if (preset.drums && i % 2 === 1) {
      add(at, 0.08, Math.min(n, 3000), (_x, idx) => noise[idx] * Math.exp(-idx / 500));
    }
  }

  // Impact risers & bass hits
  for (const h of preset.hits) {
    const riseLen = Math.floor(0.6 * sr);
    add(Math.max(0, h - 0.6), 0.22, riseLen, (_x, idx) => {
      const k = idx / Math.max(1, riseLen);
      return noise[idx % n] * k * k * k;
    });
    tone(preset.root / 2, 1.2, 3, "soft", 0.52, h);
  }

  // Subscribe bell chime at 8.5s
  tone(1320, 1.0, 5, "sine", 0.28, 8.5);

  // Fade out & normalize safely
  let peak = 1;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    out[i] *= Math.max(0, Math.min(1, (SEC - t) / 0.8));
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const scale = 0.85 / peak;
  for (let i = 0; i < n; i++) out[i] *= scale;
  return buffer;
}

export function startIntroSoundtrack(preset: IntroSoundPreset): { stop: () => void } {
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  const buffer = synthesizeIntroBuffer(ctx, preset);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const gain = ctx.createGain();
  gain.gain.value = 0.65;
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  return {
    stop: () => {
      try { src.stop(); } catch { /* ignore */ }
      void ctx.close().catch(() => {});
    }
  };
}
