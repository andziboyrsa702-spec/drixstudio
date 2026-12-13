"use client";

import type { FxSlot } from "@/lib/audio-dsp-engine";

const EFFECT_INFO: Record<FxSlot["type"], { family: string; description: string; signal: string }> = {
  reverb: { family: "SPACE / ROOM", description: "Creates the impression of a room or hall by adding a dense, decaying field of reflections.", signal: "DRY SIGNAL  +  DECAYING REFLECTIONS" },
  convolution: { family: "SPACE / ROOM", description: "Shapes the sound with an impulse response, modelling the reflections of an acoustic space.", signal: "INPUT  →  IMPULSE RESPONSE  →  ROOM TAIL" },
  delay: { family: "TIME / ECHO", description: "Repeats the incoming sound after a set time; feedback controls how many repeats remain.", signal: "INPUT  →  TIME OFFSET  →  FEEDBACK" },
  echo: { family: "TIME / ECHO", description: "Creates distinct repeats that become quieter as they feed back through the delay.", signal: "DIRECT  /  ECHO 1  /  ECHO 2  /  ECHO 3" },
  chorus: { family: "MODULATION", description: "Blends slightly delayed, moving copies to create a wider, thicker ensemble sound.", signal: "DRY  +  MOVING DETUNED VOICES" },
  flanger: { family: "MODULATION", description: "Sweeps a very short modulated delay against the dry signal for a moving comb-filter effect.", signal: "DRY  +  SHORT MODULATED DELAY" },
  phaser: { family: "MODULATION", description: "Moves a series of phase-shifted notches through the spectrum for a swirling tone.", signal: "MOVING PHASE NOTCHES" },
  saturation: { family: "HARMONICS", description: "Adds controlled soft clipping and harmonics for density and warmth.", signal: "INPUT LEVEL  →  SOFT-KNEE TRANSFER" },
  distortion: { family: "HARMONICS", description: "Uses stronger clipping for a more aggressive harmonic change.", signal: "INPUT LEVEL  →  HARDER CLIP CURVE" },
  exciter: { family: "HARMONICS", description: "Adds harmonics to the upper frequencies to bring detail and presence forward.", signal: "HIGH-PASS  →  HARMONIC GENERATION" },
  stereo_width: { family: "STEREO IMAGE", description: "Adjusts the side information relative to the centre to change perceived stereo width.", signal: "MID  +  SCALED SIDE" },
  spatial_3d: { family: "SPATIAL", description: "Positions the signal around the listener using an HRTF binaural panner.", signal: "AZIMUTH  /  DISTANCE  /  BINAURAL OUTPUT" },
  spectral_orbit: { family: "SPATIAL / SPECTRAL", description: "Splits the sound into low, mid and high regions and moves each band on a separate spatial orbit.", signal: "LOW ORBIT  ·  MID ORBIT  ·  HIGH ORBIT" },
  vibrato: { family: "PITCH / MODULATION", description: "Uses a continuously moving delay to create controlled pitch variation. Rate sets the movement speed; depth sets how far the pitch moves.", signal: "PITCH MODULATION  /  RATE  /  DEPTH" },
  micro_pitch: { family: "STEREO / PITCH", description: "Creates two subtly detuned, counter-moving voices and spreads them across the stereo field for added dimension.", signal: "LEFT DETUNE  /  RIGHT DETUNE" },
  tremolo: { family: "MODULATION", description: "Applies periodic volume movement for rhythmic amplitude modulation.", signal: "AMPLITUDE  ×  LFO" },
  vibrato: { family: "PITCH / MODULATION", description: "Applies periodic pitch movement to create a subtle or pronounced wavering tone.", signal: "PITCH  ×  LFO" },
  transient: { family: "DYNAMICS", description: "Shapes the attack and sustain envelope to change punch and perceived impact.", signal: "ATTACK  /  SUSTAIN ENVELOPE" }
};

function curveFor(type: FxSlot["type"], amount: number) {
  const points = Array.from({ length: 49 }, (_, i) => {
    const x = i / 48;
    let y = x;
    if (type === "saturation" || type === "distortion") {
      const drive = 1 + amount * (type === "distortion" ? 10 : 5);
      const input = (x * 2 - 1) * drive;
      y = (Math.tanh(input) / Math.tanh(drive) + 1) / 2;
    } else if (type === "reverb" || type === "convolution") {
      y = x < 0.13 ? 0.08 : Math.exp(-(x - 0.13) * (2.2 + amount * 5)) * 0.9;
    } else if (type === "delay" || type === "echo") {
      y = 0.08;
    } else if (type === "stereo_width") {
      y = 0.5 + Math.sin(x * Math.PI * 2) * (0.12 + amount * 0.28);
    } else if (type === "phaser") {
      y = 0.5 + Math.sin(x * Math.PI * 8) * (0.12 + amount * 0.18);
    } else if (type === "tremolo" || type === "chorus" || type === "flanger" || type === "spectral_orbit") {
      y = 0.5 + Math.sin(x * Math.PI * (type === "spectral_orbit" ? 4 : 6)) * (0.1 + amount * 0.3);
    } else if (type === "vibrato" || type === "micro_pitch") {
      y = 0.5 + Math.sin(x * Math.PI * (type === "micro_pitch" ? 5.2 : 7.5)) * (0.12 + amount * 0.3);
    } else if (type === "exciter") {
      y = 0.12 + Math.pow(x, 1.8 + amount * 2) * 0.78;
    }
    return { x: 14 + x * 272, y: 78 - Math.max(0.03, Math.min(0.97, y)) * 58 };
  });
  return points.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

function EffectGraphic({ slot }: { slot: FxSlot }) {
  const amount = Math.max(0, Math.min(1, slot.param1));
  const path = curveFor(slot.type, amount);
  const isEcho = slot.type === "delay" || slot.type === "echo";
  const isSpatial = slot.type === "spatial_3d" || slot.type === "spectral_orbit";
  const isPitch = slot.type === "vibrato" || slot.type === "micro_pitch";
  return (
    <div className="relative overflow-hidden rounded-lg border border-[#263b52] bg-[radial-gradient(ellipse_at_50%_100%,#142e46_0%,#091522_68%)]">
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(rgba(105,165,210,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(105,165,210,.12) 1px,transparent 1px)", backgroundSize: "22px 22px" }} />
      <svg viewBox="0 0 300 100" className="relative block h-[112px] w-full" role="img" aria-label={`${slot.label} effect response visualization`}>
        <defs>
          <linearGradient id={`fx-fill-${slot.id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#55d9ff" stopOpacity=".32"/><stop offset="100%" stopColor="#55d9ff" stopOpacity="0"/></linearGradient>
          <filter id={`fx-glow-${slot.id}`}><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <path d="M14 20H286 M14 49H286 M14 78H286" stroke="#42617d" strokeOpacity=".35" strokeDasharray="3 5" />
        {isEcho ? (
          <g>
            <path d="M14 78 L14 23 L42 23 L42 78 L90 78 L90 39 L118 39 L118 78 L166 78 L166 52 L194 52 L194 78 L242 78 L242 62 L270 62 L270 78" fill="none" stroke="#6bdcff" strokeWidth="2.4" filter={`url(#fx-glow-${slot.id})`} />
            <path d="M14 78 L14 23 L42 23 L42 78 L90 78 L90 39 L118 39 L118 78 L166 78 L166 52 L194 52 L194 78 L242 78 L242 62 L270 62 L270 78 L14 78Z" fill={`url(#fx-fill-${slot.id})`} />
          </g>
        ) : isPitch ? (
          <g>
            <path d="M14 49 C36 14 58 14 80 49 S124 84 146 49 S190 14 212 49 S256 84 286 49" fill="none" stroke="#66dfff" strokeWidth="2.3" filter={"url(#fx-glow-" + slot.id + ")"} />
            <path d="M14 49 C36 84 58 84 80 49 S124 14 146 49 S190 84 212 49 S256 14 286 49" fill="none" stroke="#b39cff" strokeWidth="1.8" strokeOpacity=".9" />
            <path d="M14 49H286" stroke="#8bb4d3" strokeOpacity=".35" strokeDasharray="3 5"/>
            <circle cx={150 + Math.sin(amount * Math.PI * 2) * 95} cy="49" r="4" fill="#f2fcff"><animate attributeName="r" values="3;5;3" dur="1.6s" repeatCount="indefinite"/></circle>
          </g>
        ) : isSpatial ? (
          <g>
            <ellipse cx="150" cy="51" rx="118" ry="29" fill="none" stroke="#42617d" strokeDasharray="4 5"/>
            <ellipse cx="150" cy="51" rx="76" ry="18" fill="none" stroke="#42617d" strokeDasharray="3 5"/>
            <path d="M32 51 Q90 5 150 51 T268 51" fill="none" stroke="#6bdcff" strokeWidth="2.2" filter={`url(#fx-glow-${slot.id})`}/>
            <circle cx="150" cy="51" r="5" fill="#f4fbff"/><circle cx="150" cy="51" r="12" fill="none" stroke="#6bdcff" strokeOpacity=".6"/>
            <circle cx={150 + Math.sin(amount * Math.PI * 2) * 100} cy={51 - Math.cos(amount * Math.PI * 2) * 22} r="4" fill="#9ef4ff"><animate attributeName="r" values="3;5;3" dur="1.8s" repeatCount="indefinite"/></circle>
          </g>
        ) : (
          <g>
            <path d={`${path} L286 78 L14 78Z`} fill={`url(#fx-fill-${slot.id})`}/>
            <path d={path} fill="none" stroke="#69dcff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" filter={`url(#fx-glow-${slot.id})`}/>
            <path d="M14 78H286" stroke="#8bb4d3" strokeOpacity=".55"/>
            <circle cx={14 + amount * 272} cy="49" r="3.5" fill="#f2fcff"><animate attributeName="opacity" values=".45;1;.45" dur="1.4s" repeatCount="indefinite"/></circle>
          </g>
        )}
        <text x="14" y="94" fill="#7e9db9" fontSize="7" letterSpacing="1.2">{isEcho ? "DIRECT" : isPitch ? "PITCH MOVEMENT" : isSpatial ? "SPATIAL FIELD" : "INPUT"}</text>
        <text x="286" y="94" fill="#7e9db9" fontSize="7" textAnchor="end" letterSpacing="1.2">{isEcho ? "REPEATS" : isPitch ? "DETUNE" : isSpatial ? "MOVEMENT" : "RESPONSE"}</text>
      </svg>
      <div className="absolute right-2 top-2 rounded border border-[#34546d] bg-[#081522]/85 px-1.5 py-0.5 font-mono text-[8px] tracking-widest text-[#9bdfff]">{slot.enabled ? "PROCESSING" : "STANDBY"}</div>
    </div>
  );
}

export function FxEffectVisual({ slot }: { slot: FxSlot }) {
  const info = EFFECT_INFO[slot.type];
  return (
    <div className="space-y-2.5">
      <EffectGraphic slot={slot}/>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9px] font-semibold tracking-[.18em] text-[#83b9d8]">{info.family}</span>
          <span className="font-mono text-[9px] text-[#7c99b1]">{slot.type.replaceAll("_", " ").toUpperCase()}</span>
        </div>
        <p className="text-[11px] leading-relaxed text-[#c1d2df]">{info.description}</p>
        <p className="font-mono text-[8px] tracking-[.08em] text-[#64839d]">{info.signal}</p>
      </div>
    </div>
  );
}
