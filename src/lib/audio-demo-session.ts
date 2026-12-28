// Synthesized 5-track multitrack demo session (pure Web Audio PCM synthesis — zero external files).
// Only invoked when the user explicitly clicks "Load Demo Session".

export type DemoStem = {
  name: string;
  group: "Vocals" | "Dialogue" | "Music" | "SFX" | "Master";
  volume: number;
  buffer: AudioBuffer;
};

export function createSynthesizedDemoStems(ctx: AudioContext): DemoStem[] {
  const sr = ctx.sampleRate || 48000;
  const len = 12;
  const N = Math.floor(len * sr);
  const TAU = Math.PI * 2;
  let seed = 11;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const white = () => rand() * 2 - 1;
  const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

  const make = (chs: number, fill: (d: Float32Array[]) => void): AudioBuffer => {
    const b = ctx.createBuffer(chs, N, sr);
    const arrays = Array.from({ length: chs }, (_, c) => b.getChannelData(c));
    fill(arrays);
    let pk = 0;
    for (const arr of arrays) for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(arr[i]));
    if (pk > 0) {
      const gain = 0.72 / pk;
      for (const arr of arrays) for (let i = 0; i < N; i++) arr[i] *= gain;
    }
    return b;
  };

  const reson = (f: number, bw: number) => {
    const r = Math.exp((-Math.PI * bw) / sr);
    const c = 2 * r * Math.cos((TAU * f) / sr);
    let y1 = 0;
    let y2 = 0;
    return (x: number) => {
      const y = x * (1 - r) + c * y1 - r * r * y2;
      y2 = y1;
      y1 = y;
      return y;
    };
  };

  const CHORDS = [
    [48, 55, 60, 64, 67],
    [45, 52, 57, 60, 64],
    [41, 48, 53, 57, 60],
    [43, 50, 55, 59, 62]
  ];

  // Lead Vocal-style formant melody
  const vox = make(1, ([d]) => {
    const notes: Array<[number, number, number]> = [
      [0.45, 64, 0.4], [0.95, 67, 0.4], [1.45, 69, 0.3], [1.85, 67, 0.75],
      [2.75, 64, 0.35], [3.2, 62, 0.65], [4.25, 60, 0.35], [4.7, 64, 0.4],
      [5.2, 67, 0.35], [5.65, 72, 0.9], [6.7, 71, 0.3], [7.1, 69, 0.65],
      [8.2, 69, 0.35], [8.65, 67, 0.4], [9.15, 64, 0.35], [9.6, 65, 0.45],
      [10.2, 67, 1.1]
    ];
    for (const [start, midi, dur] of notes) {
      const f1 = reson(650, 110);
      const f2 = reson(1400, 140);
      const n = Math.floor(dur * sr);
      const st = Math.floor(start * sr);
      let ph = 0;
      for (let i = 0; i < n && st + i < N; i++) {
        const u = i / sr;
        const fr = hz(midi) * (1 + 0.01 * Math.sin(TAU * 5.2 * u));
        ph = (ph + fr / sr) % 1;
        const glot = Math.sin(TAU * ph) + 0.4 * Math.sin(TAU * 2 * ph) + 0.15 * Math.sin(TAU * 3 * ph);
        const env = Math.min(1, u * 18) * Math.min(1, (dur - u) * 14);
        d[st + i] += (f1(glot) * 0.8 + f2(glot) * 0.45) * env;
      }
    }
  });

  // Acoustic Guitar-style Karplus-Strong plucks
  const gtr = make(2, ([L, R]) => {
    const pluck = (out: Float32Array, at: number, f: number, vel: number, dur: number) => {
      const P = Math.max(2, Math.round(sr / f));
      const ring = new Float32Array(P);
      let lp = 0;
      for (let i = 0; i < P; i++) {
        lp += 0.6 * (white() - lp);
        ring[i] = lp;
      }
      const n = Math.floor(dur * sr);
      const st = Math.floor(at * sr);
      for (let i = 0, p = 0; i < n && st + i < N; i++, p = (p + 1) % P) {
        const y = ring[p];
        ring[p] = (y + ring[(p + 1) % P]) * 0.4975;
        out[st + i] += y * vel * Math.min(1, (n - i) / 800);
      }
    };
    for (let bar = 0; bar < 6; bar++) {
      const c = CHORDS[bar % 4];
      for (const b of [0, 0.75, 1.0, 1.5]) {
        c.forEach((m, k) => {
          const t = bar * 2 + b + k * 0.012;
          pluck(L, t, hz(m + 12), k % 2 ? 0.65 : 0.9, 0.7);
          pluck(R, t + 0.002, hz(m + 12) * 1.002, k % 2 ? 0.9 : 0.65, 0.7);
        });
      }
    }
  });

  // Electric Piano-style warm chords
  const piano = make(2, ([L, R]) => {
    for (let bar = 0; bar < 6; bar++) {
      const c = CHORDS[bar % 4];
      c.slice(0, 4).forEach((m, idx) => {
        const f = hz(m + (idx === 0 ? 0 : 12));
        const st = Math.floor((bar * 2 + idx * 0.01) * sr);
        const n = Math.floor(1.7 * sr);
        const pan = clamp((m - 60) / 28, -0.5, 0.5);
        for (let i = 0; i < n && st + i < N; i++) {
          const t = i / sr;
          const y = (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 2.5)) *
            Math.exp(-t * 1.7) * Math.min(1, i / 160);
          L[st + i] += y * (1 - pan);
          R[st + i] += y * (1 + pan);
        }
      });
    }
  });

  // Bass
  const bass = make(1, ([d]) => {
    for (let bar = 0; bar < 6; bar++) {
      const root = CHORDS[bar % 4][0] - 12;
      for (const [b, offset, dur] of [[0, 0, 0.65], [0.75, 0, 0.25], [1.0, 12, 0.28], [1.5, 7, 0.4]]) {
        const f = hz(root + offset);
        const st = Math.floor((bar * 2 + b) * sr);
        const n = Math.floor(dur * sr);
        for (let i = 0; i < n && st + i < N; i++) {
          const t = i / sr;
          const y = (Math.sin(TAU * f * t) + 0.2 * Math.sin(TAU * f * 2 * t)) *
            Math.exp(-t * 3.8) * Math.min(1, i / 100);
          d[st + i] += y;
        }
      }
    }
  });

  // Drums
  const drums = make(2, ([L, R]) => {
    const hit = (at: number, fn: (u: number) => number, dur: number, pan: number) => {
      const st = Math.max(0, Math.floor(at * sr));
      const n = Math.floor(dur * sr);
      for (let i = 0; i < n && st + i < N; i++) {
        const y = fn(i / sr);
        L[st + i] += y * (1 - pan);
        R[st + i] += y * (1 + pan);
      }
    };
    for (let bar = 0; bar < 6; bar++) {
      const t = bar * 2;
      for (const kt of [0, 0.75, 1.0]) {
        hit(t + kt, u => Math.sin(TAU * (48 * u + 3.4 * (1 - Math.exp(-u * 30)))) * Math.exp(-u * 10), 0.35, 0);
      }
      for (const st of [0.5, 1.5]) {
        hit(t + st, u => white() * Math.exp(-u * 18) * 0.7 + Math.sin(TAU * 180 * u) * Math.exp(-u * 26) * 0.45, 0.28, -0.06);
      }
      for (let e = 0; e < 8; e++) {
        hit(t + e * 0.25, u => white() * Math.exp(-u * (e === 7 ? 14 : 65)) * (e % 2 ? 0.2 : 0.34), 0.2, 0.28);
      }
    }
  });

  return [
    { name: "Lead Vocal", group: "Vocals", volume: 1.0, buffer: vox },
    { name: "Guitar", group: "Music", volume: 0.65, buffer: gtr },
    { name: "Piano", group: "Music", volume: 0.58, buffer: piano },
    { name: "Bass", group: "Music", volume: 0.72, buffer: bass },
    { name: "Drums", group: "SFX", volume: 0.7, buffer: drums }
  ];
}

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v));
}
