"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";

type DrumKind = "kick" | "snare" | "hat" | "clap";

type SequencerChannel = {
  id: string;
  label: string;
  kind: DrumKind;
  color: string;
  gain: number;
  muted: boolean;
  steps: boolean[];
};

const STEPS = 16;

function makeInitialChannels(): SequencerChannel[] {
  return [
    {
      id: "kick",
      label: "Kick",
      kind: "kick",
      color: "#ff4d63",
      gain: 0.85,
      muted: false,
      steps: [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false]
    },
    {
      id: "clap",
      label: "Clap",
      kind: "clap",
      color: "#ffb02e",
      gain: 0.65,
      muted: false,
      steps: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false]
    },
    {
      id: "hat",
      label: "Hi-Hat",
      kind: "hat",
      color: "#4ade80",
      gain: 0.45,
      muted: false,
      steps: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false]
    },
    {
      id: "snare",
      label: "Snare",
      kind: "snare",
      color: "#60a5fa",
      gain: 0.7,
      muted: false,
      steps: [false, false, false, false, false, false, false, true, false, false, false, false, false, false, true, false]
    }
  ];
}

function triggerDrum(ctx: AudioContext, destination: AudioNode, kind: DrumKind, gainLevel: number) {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = gainLevel;
  master.connect(destination);

  if (kind === "kick") {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    env.gain.setValueAtTime(1, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(env).connect(master);
    osc.start(now);
    osc.stop(now + 0.25);
    return;
  }

  if (kind === "hat") {
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7200;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.65, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    src.connect(hp).connect(env).connect(master);
    src.start(now);
    return;
  }

  if (kind === "clap") {
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1650;
    bp.Q.value = 1.4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.9, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.25, now + 0.015);
    env.gain.linearRampToValueAtTime(0.85, now + 0.022);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(bp).connect(env).connect(master);
    src.start(now);
    return;
  }

  // snare
  const len = Math.floor(ctx.sampleRate * 0.14);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1400;
  const nEnv = ctx.createGain();
  nEnv.gain.setValueAtTime(0.7, now);
  nEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  noise.connect(hp).connect(nEnv).connect(master);
  noise.start(now);

  const osc = ctx.createOscillator();
  const oEnv = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(195, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
  oEnv.gain.setValueAtTime(0.55, now);
  oEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(oEnv).connect(master);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function FlChannelRack({
  bpm,
  playing,
  onEnsureContext,
  trackNames
}: {
  bpm: number;
  playing: boolean;
  onEnsureContext: () => AudioContext;
  trackNames: string[];
}) {
  const [channels, setChannels] = useState<SequencerChannel[]>(makeInitialChannels);
  const [currentStep, setCurrentStep] = useState(-1);
  const [patternPlaying, setPatternPlaying] = useState(false);
  const [swing, setSwing] = useState(0);
  const channelsRef = useRef(channels);
  channelsRef.current = channels;
  const stepRef = useRef(0);

  const active = playing || patternPlaying;

  useEffect(() => {
    if (!active) {
      setCurrentStep(-1);
      stepRef.current = 0;
      return;
    }
    const baseMs = (60_000 / Math.max(40, Math.min(220, bpm))) / 4;
    let timer = 0;
    const tick = () => {
      const idx = stepRef.current % STEPS;
      setCurrentStep(idx);
      try {
        const ctx = onEnsureContext();
        if (ctx.state === "running" || ctx.state === "suspended") {
          for (const ch of channelsRef.current) {
            if (!ch.muted && ch.steps[idx]) {
              triggerDrum(ctx, ctx.destination, ch.kind, ch.gain * 0.45);
            }
          }
        }
      } catch {
        // ignore audio context block before user gesture
      }
      stepRef.current = (idx + 1) % STEPS;
      const swingFactor = idx % 2 === 0 ? 1 + swing * 0.25 : 1 - swing * 0.25;
      timer = window.setTimeout(tick, Math.max(30, baseMs * swingFactor));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [active, bpm, swing, onEnsureContext]);

  const toggleStep = (chId: string, stepIdx: number) => {
    setChannels(prev =>
      prev.map(ch =>
        ch.id === chId ? { ...ch, steps: ch.steps.map((v, i) => (i === stepIdx ? !v : v)) } : ch
      )
    );
  };

  return (
    <section
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-white/[0.11] bg-[rgba(12,12,16,0.72)]"
      aria-label="Channel Rack step sequencer"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(18,18,24,0.85)] px-2.5 py-1">
        <div className="flex items-center gap-2">
          <span className="text-[10.5px] font-semibold tracking-[0.08em] text-white uppercase">Channel Rack</span>
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9.5px] text-[#a1a1aa]">
            Pattern 1 · 16 steps
          </span>
          <button
            type="button"
            onClick={() => setPatternPlaying(v => !v)}
            className={`h-[20px] rounded-[5px] px-2 text-[9.5px] font-bold cursor-pointer ${
              active
                ? "bg-[#d11a2a] text-white"
                : "border border-white/[0.12] bg-white/[0.06] text-[#f5f5f7] hover:bg-white/[0.12]"
            }`}
          >
            {active ? "■ Stop Beat" : "▶ Play Beat"}
          </button>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-[#a1a1aa]">
          <label className="hidden items-center gap-1 sm:flex">
            <span>Swing</span>
            <input
              type="range"
              aria-label="Pattern swing"
              min={0}
              max={1}
              step={0.05}
              value={swing}
              onChange={e => setSwing(Number(e.target.value))}
              className="studio-slider w-12"
            />
          </label>
          <button
            type="button"
            onClick={() => setChannels(makeInitialChannels())}
            title="Reset default groove"
            className="inline-flex h-[20px] items-center gap-0.5 rounded px-1.5 text-[9.5px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-2.5 w-2.5" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setChannels(prev => prev.map(ch => ({ ...ch, steps: Array.from({ length: STEPS }, () => false) })))}
            title="Clear all steps"
            className="inline-flex h-[20px] items-center gap-0.5 rounded px-1.5 text-[9.5px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-[#ff4d63] cursor-pointer"
          >
            <Trash2 className="h-2.5 w-2.5" /> Clear
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-2">
        <div className="min-w-[540px] space-y-1.5">
          {channels.map(ch => (
            <div key={ch.id} className="grid grid-cols-[126px_1fr] items-center gap-2">
              <div
                style={{ borderLeftColor: ch.color }}
                className="flex h-[28px] items-center gap-1.5 rounded-r-[6px] border border-l-[3px] border-white/[0.09] bg-[rgba(22,22,28,0.82)] px-2"
              >
                <button
                  type="button"
                  aria-label={`Mute ${ch.label}`}
                  aria-pressed={ch.muted}
                  onClick={() => setChannels(prev => prev.map(c => (c.id === ch.id ? { ...c, muted: !c.muted } : c)))}
                  className={`h-2.5 w-2.5 shrink-0 rounded-full cursor-pointer ${
                    ch.muted ? "bg-[#3f3f46]" : "bg-[#6ee7a0] shadow-[0_0_6px_rgba(110,231,160,0.65)]"
                  }`}
                />
                <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-white">{ch.label}</span>
                <input
                  type="range"
                  aria-label={`${ch.label} volume`}
                  min={0}
                  max={1}
                  step={0.05}
                  value={ch.gain}
                  onChange={e => setChannels(prev => prev.map(c => (c.id === ch.id ? { ...c, gain: Number(e.target.value) } : c)))}
                  className="studio-slider w-9"
                />
              </div>

              <div className="grid grid-cols-16 gap-[3px]">
                {ch.steps.map((on, idx) => {
                  const isBeatGroupAlt = Math.floor(idx / 4) % 2 === 1;
                  const isHead = currentStep === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`${ch.label} step ${idx + 1}`}
                      aria-pressed={on}
                      onClick={() => toggleStep(ch.id, idx)}
                      style={on ? { backgroundColor: ch.color, borderColor: "rgba(255,255,255,0.45)" } : undefined}
                      className={`h-[28px] rounded-[4px] border transition-colors cursor-pointer ${
                        on
                          ? "shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                          : isBeatGroupAlt
                            ? "border-white/[0.11] bg-[rgba(48,38,44,0.65)] hover:bg-white/[0.14]"
                            : "border-white/[0.08] bg-[rgba(24,24,30,0.85)] hover:bg-white/[0.12]"
                      } ${isHead ? "ring-2 ring-white/85" : ""}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          {trackNames.slice(0, 3).map((name, i) => (
            <div key={`${name}-${i}`} className="grid grid-cols-[126px_1fr] items-center gap-2 opacity-75">
              <div className="flex h-[24px] items-center gap-1.5 rounded-r-[6px] border border-l-[3px] border-white/[0.08] border-l-[#c084fc] bg-[rgba(20,20,26,0.7)] px-2">
                <span className="h-2 w-2 rounded-full bg-[#c084fc]" />
                <span className="truncate text-[10.5px] font-medium text-[#d4d4d8]">T{String(i + 1).padStart(2, "0")} · {name}</span>
              </div>
              <div className="flex h-[24px] items-center rounded-[4px] border border-white/[0.07] bg-[rgba(18,18,24,0.5)] px-2 font-mono text-[9.5px] text-[#71717a]">
                Audio clip lane active in Playlist above
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
