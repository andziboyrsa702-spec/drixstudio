"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  ArrowDown,
  ArrowUp,
  Play,
  Plus,
  Power,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Upload
} from "lucide-react";
import {
  AUDIO_PLUGIN_CATEGORIES,
  DRIX_PLUGIN_CATALOG_50,
  PLUGIN_BY_ID,
  PLUGIN_CHAIN_PRESETS,
  connectPluginChain,
  createPluginSlot,
  type AudioPluginCategory,
  type PluginChainSlot
} from "@/lib/audio-plugin-rack-50";


function formatParamValue(val: number, unit: string, step: number): string {
  const rounded = step < 1 ? val.toFixed(step < 0.1 ? 2 : 1) : String(Math.round(val));
  return unit ? `${rounded} ${unit}` : rounded;
}

export function DrixPluginRack({
  activeBuffer, chain, setChain, chainBypass, setChainBypass, inMix, setInMix
}: {
  activeBuffer?: AudioBuffer | null;
  chain: PluginChainSlot[];
  setChain: Dispatch<SetStateAction<PluginChainSlot[]>>;
  chainBypass: boolean;
  setChainBypass: Dispatch<SetStateAction<boolean>>;
  inMix: boolean;
  setInMix: Dispatch<SetStateAction<boolean>>;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | AudioPluginCategory>("All");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [auditioning, setAuditioning] = useState(false);
  const [localFileName, setLocalFileName] = useState("");
  const [localBuffer, setLocalBuffer] = useState<AudioBuffer | null>(null);
  const [peakDb, setPeakDb] = useState(-60);
  const [notice, setNotice] = useState("");

  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const disposeChainRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (chain.length > 0 && !chain.some(s => s.slotId === selectedSlotId)) {
      setSelectedSlotId(chain[0].slotId);
    }
  }, [chain, selectedSlotId]);

  const filteredPlugins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DRIX_PLUGIN_CATALOG_50.filter(p => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slotCode.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const selectedSlot = useMemo(
    () => chain.find(s => s.slotId === selectedSlotId) ?? chain[0] ?? null,
    [chain, selectedSlotId]
  );
  const selectedDef = selectedSlot ? PLUGIN_BY_ID.get(selectedSlot.pluginId) ?? null : null;

  const stopAudition = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    try { sourceRef.current?.stop(); } catch { /* ignore */ }
    try { sourceRef.current?.disconnect(); } catch { /* ignore */ }
    sourceRef.current = null;
    disposeChainRef.current?.();
    disposeChainRef.current = null;
    setAuditioning(false);
    setPeakDb(-60);
  }, []);

  useEffect(() => () => stopAudition(), [stopAudition]);

  const ensureAudioContext = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      ctxRef.current = new AudioContext();
    }
    if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
    return ctxRef.current;
  }, []);

  const buildTestToneBuffer = useCallback((ctx: AudioContext): AudioBuffer => {
    const sr = ctx.sampleRate;
    const len = sr * 2;
    const buf = ctx.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.sin(Math.min(1, t / 0.04) * Math.PI * 0.5) * Math.exp(-((t % 0.5) * 3.8));
      const chord =
        0.34 * Math.sin(2 * Math.PI * 220 * t) +
        0.24 * Math.sin(2 * Math.PI * 277.18 * t) +
        0.22 * Math.sin(2 * Math.PI * 329.63 * t) +
        0.14 * Math.sin(2 * Math.PI * 440 * t);
      L[i] = chord * env * 0.7;
      R[i] = chord * env * 0.7;
    }
    return buf;
  }, []);

  const rebuildLiveGraph = useCallback(() => {
    const ctx = ctxRef.current;
    const src = sourceRef.current;
    const analyser = analyserRef.current;
    if (!ctx || !src || !analyser) return;
    disposeChainRef.current?.();
    disposeChainRef.current = connectPluginChain(ctx, src, analyser, chain, chainBypass).dispose;
  }, [chain, chainBypass]);

  // Real-time graph rewire when user tweaks any plugin slider, bypass, or slot order while playing
  useEffect(() => {
    if (auditioning) rebuildLiveGraph();
  }, [auditioning, rebuildLiveGraph]);

  const startAudition = useCallback(() => {
    stopAudition();
    const ctx = ensureAudioContext();
    const buffer = localBuffer ?? activeBuffer ?? buildTestToneBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.connect(ctx.destination);

    sourceRef.current = src;
    analyserRef.current = analyser;
    disposeChainRef.current = connectPluginChain(ctx, src, analyser, chain, chainBypass).dispose;

    src.start();
    setAuditioning(true);

    const data = new Float32Array(analyser.fftSize);
    const tick = () => {
      if (!analyserRef.current) return;
      analyserRef.current.getFloatTimeDomainData(data);
      let peak = 0;
      for (let i = 0; i < data.length; i++) {
        const a = Math.abs(data[i]);
        if (a > peak) peak = a;
      }
      setPeakDb(peak > 1e-4 ? Math.max(-60, Math.min(3, 20 * Math.log10(peak))) : -60);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [activeBuffer, buildTestToneBuffer, chain, chainBypass, ensureAudioContext, localBuffer, stopAudition]);

  async function handleFileImport(file: File) {
    try {
      const ctx = ensureAudioContext();
      const arr = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      setLocalBuffer(decoded);
      setLocalFileName(file.name);
      setNotice(`Loaded "${file.name}" for plugin chain audition.`);
    } catch {
      setNotice("Could not decode that audio file.");
    }
  }

  function addPlugin(pluginId: string) {
    if (chain.length >= 16) {
      setNotice("Maximum 16 active plugin slots per FX chain.");
      return;
    }
    const next = createPluginSlot(pluginId);
    setChain(prev => [...prev, next]);
    setSelectedSlotId(next.slotId);
    const def = PLUGIN_BY_ID.get(pluginId);
    if (def) setNotice(`Inserted ${def.name} into slot ${chain.length + 1}.`);
  }

  function moveSlot(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= chain.length) return;
    setChain(prev => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function removeSlot(slotId: string) {
    setChain(prev => prev.filter(s => s.slotId !== slotId));
  }

  function updateSlot(slotId: string, patch: Partial<PluginChainSlot>) {
    setChain(prev => prev.map(s => (s.slotId === slotId ? { ...s, ...patch } : s)));
  }

  function loadChainPreset(presetId: string) {
    const found = PLUGIN_CHAIN_PRESETS.find(p => p.id === presetId);
    if (!found) return;
    const nextSlots = found.slots.map(s => {
      const slot = createPluginSlot(s.pluginId);
      return {
        ...slot,
        p1: s.p1 ?? slot.p1,
        p2: s.p2 ?? slot.p2,
        p3: s.p3 ?? slot.p3,
        mix: s.mix ?? slot.mix
      };
    });
    setChain(nextSlots);
    if (nextSlots[0]) setSelectedSlotId(nextSlots[0].slotId);
    setNotice(`Loaded chain preset: ${found.name}.`);
  }

  const meterPct = Math.max(0, Math.min(100, ((peakDb + 60) / 63) * 100));

  return (
    <section className="space-y-3 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] p-4">
      {/* Top Transport & Chain Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3">
        <div>
          <h2 className="font-[family-name:var(--font-drix-display)] text-[15px] font-semibold text-white">
            FX Plugin Rack · 50 Studio Plugins
          </h2>
          <p className="text-[11.5px] text-[var(--ink-secondary)]">
            REAPER / FL Studio style serial FX chain with real-time Web Audio DSP processing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Load FX chain preset"
            defaultValue=""
            onChange={e => {
              if (e.target.value) loadChainPreset(e.target.value);
              e.target.value = "";
            }}
            className="h-8 rounded border border-[var(--hairline-strong)] bg-[var(--canvas)] px-2.5 text-[11.5px] text-white"
          >
            <option value="">Load FX Chain Preset…</option>
            {PLUGIN_CHAIN_PRESETS.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setChainBypass(b => !b)}
            className={`inline-flex h-8 items-center gap-1.5 rounded border px-3 text-[11.5px] font-semibold cursor-pointer ${
              chainBypass
                ? "border-[#ffd60a]/40 bg-[rgba(255,214,10,0.14)] text-[#ffd60a]"
                : "border-[var(--hairline-strong)] bg-[var(--elevated)] text-white"
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {chainBypass ? "Chain Bypassed (Dry)" : "Chain Active (Wet)"}
          </button>

          <button
            type="button"
            aria-pressed={inMix}
            onClick={() => setInMix(v => !v)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-semibold cursor-pointer ${
              inMix
                ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#63e884]"
                : "border-[var(--hairline-strong)] bg-[var(--elevated)] text-white"
            }`}
          >
            {inMix ? "In master mix and export" : "Add chain to master mix"}
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) void handleFileImport(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[var(--hairline-strong)] bg-[var(--elevated)] px-2.5 text-[11.5px] text-[#f5f5f7] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            {localFileName ? "Swap Audio" : "Load Test Audio"}
          </button>

          <button
            type="button"
            onClick={() => (auditioning ? stopAudition() : startAudition())}
            className={`inline-flex h-8 items-center gap-1.5 rounded px-3.5 text-[11.5px] font-semibold text-white cursor-pointer ${
              auditioning ? "bg-[var(--accent)]" : "bg-[var(--accent-solid)] hover:bg-[var(--accent)]"
            }`}
          >
            {auditioning ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {auditioning ? "Stop Audition" : "Audition Chain"}
          </button>

          <div className="flex items-center gap-2 rounded border border-[var(--hairline)] bg-[var(--canvas)] px-2.5 py-1">
            <div className="h-2 w-20 overflow-hidden rounded bg-[rgba(18,18,24,0.58)]">
              <div
                className={`h-full transition-[width] duration-75 ${peakDb > -1 ? "bg-[var(--accent)]" : peakDb > -9 ? "bg-[#ffd60a]" : "bg-[#30d158]"}`}
                style={{ width: `${meterPct}%` }}
              />
            </div>
            <span className="w-12 text-right font-mono text-[10.5px] text-[var(--ink-secondary)]">
              {peakDb <= -59 ? "-∞" : `${peakDb.toFixed(1)}`} dB
            </span>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded border border-[var(--hairline-strong)] bg-[var(--elevated)] px-3 py-1.5 text-[11px] text-[#f5f5f7]">
          {notice}
        </div>
      )}

      {/* 3-Column REAPER / FL Studio Workspace */}
      <div className="grid gap-3 lg:grid-cols-[300px_280px_1fr]">
        {/* Column 1: 50-Plugin Browser */}
        <div className="flex h-[520px] flex-col rounded-md border border-[var(--hairline)] bg-[var(--canvas)]">
          <div className="space-y-2 border-b border-[var(--hairline)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={`Search ${DRIX_PLUGIN_CATALOG_50.length} plugins…`}
                className="h-8 w-full rounded border border-[var(--hairline-strong)] bg-[var(--surface)] pl-8 pr-2.5 text-[11.5px] text-white placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {(["All", ...AUDIO_PLUGIN_CATEGORIES] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                    category === cat
                      ? "bg-[var(--accent-solid)] text-white"
                      : "bg-[var(--elevated)] text-[var(--ink-secondary)] hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 divide-y divide-white/[0.08] overflow-y-auto">
            {filteredPlugins.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => addPlugin(p.id)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[var(--elevated)] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded border border-[var(--hairline-strong)] bg-[var(--surface)] px-1 py-0.5 font-mono text-[9px] font-semibold text-[#f5f5f7]">
                      {p.slotCode}
                    </span>
                    <span className="truncate text-[11.5px] font-medium text-white">{p.name}</span>
                  </div>
                  <div className="truncate text-[10px] text-[var(--ink-muted)]">{p.category}</div>
                </div>
                <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
              </button>
            ))}
          </div>
        </div>

        {/* Column 2: Active FX Chain Slots (Mixer Insert Order) */}
        <div className="flex h-[520px] flex-col rounded-md border border-[var(--hairline)] bg-[var(--canvas)]">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <span>Active Chain ({chain.length}/16)</span>
            <button
              type="button"
              onClick={() => setChain([])}
              className="text-[10px] font-normal text-[var(--ink-muted)] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
            {chain.map((slot, idx) => {
              const def = PLUGIN_BY_ID.get(slot.pluginId);
              if (!def) return null;
              const isSelected = selectedSlot?.slotId === slot.slotId;
              return (
                <div
                  key={slot.slotId}
                  onClick={() => setSelectedSlotId(slot.slotId)}
                  className={`flex items-center gap-1.5 rounded border p-2 transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent)] bg-[rgba(18,18,24,0.58)]"
                      : "border-[var(--hairline)] bg-[var(--surface)] hover:border-[var(--hairline-strong)]"
                  }`}
                >
                  <button
                    type="button"
                    aria-label={`Toggle ${def.name}`}
                    onClick={e => {
                      e.stopPropagation();
                      updateSlot(slot.slotId, { enabled: !slot.enabled });
                    }}
                    className={`h-2.5 w-2.5 shrink-0 rounded-full cursor-pointer ${
                      slot.enabled && !chainBypass ? "bg-[#30d158]" : "bg-white/[0.06]"
                    }`}
                  />
                  <span className="font-mono text-[9.5px] text-[var(--ink-muted)]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11.5px] font-medium text-white">{def.name}</div>
                    <div className="font-mono text-[9.5px] text-[var(--ink-muted)]">
                      {def.slotCode} · {Math.round(slot.mix * 100)}% wet
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-label="Move up"
                      onClick={e => { e.stopPropagation(); moveSlot(idx, -1); }}
                      className="rounded p-0.5 text-[var(--ink-muted)] hover:text-white cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      onClick={e => { e.stopPropagation(); moveSlot(idx, 1); }}
                      className="rounded p-0.5 text-[var(--ink-muted)] hover:text-white cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${def.name}`}
                      onClick={e => { e.stopPropagation(); removeSlot(slot.slotId); }}
                      className="rounded p-0.5 text-[var(--ink-muted)] hover:text-[#ff453a] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
            {chain.length === 0 && (
              <p className="p-4 text-center text-[11.5px] text-[var(--ink-muted)]">
                Click any plugin on the left to insert it into this FX chain.
              </p>
            )}
          </div>
        </div>

        {/* Column 3: Focused Plugin Faceplate */}
        <div className="flex h-[520px] flex-col justify-between rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-5">
          {selectedSlot && selectedDef ? (
            <>
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--hairline)] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] px-2 py-0.5 font-mono text-[10px] font-bold text-[#ff453a]">
                        {selectedDef.slotCode}
                      </span>
                      <span className="text-[10.5px] uppercase tracking-wider text-[var(--ink-muted)]">
                        {selectedDef.category}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-[family-name:var(--font-drix-display)] text-lg font-semibold text-white">
                      {selectedDef.name}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
                      {selectedDef.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Plugin preset"
                      defaultValue=""
                      onChange={e => {
                        const preset = selectedDef.presets.find(p => p.name === e.target.value);
                        if (preset) {
                          updateSlot(selectedSlot.slotId, {
                            p1: preset.p1,
                            p2: preset.p2,
                            p3: preset.p3,
                            mix: preset.mix,
                            presetName: preset.name
                          });
                        }
                        e.target.value = "";
                      }}
                      className="h-8 rounded border border-[var(--hairline-strong)] bg-[var(--surface)] px-2 text-[11px] text-white"
                    >
                      <option value="">Factory Presets…</option>
                      {selectedDef.presets.map(p => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateSlot(selectedSlot.slotId, {
                          p1: selectedDef.defaults.p1,
                          p2: selectedDef.defaults.p2,
                          p3: selectedDef.defaults.p3,
                          mix: selectedDef.defaults.mix
                        })
                      }
                      className="inline-flex h-8 items-center gap-1 rounded border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 text-[11px] text-[#f5f5f7] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                </div>

                {/* 3 Primary DSP Controls + Wet/Dry Mix */}
                <div className="grid gap-4 sm:grid-cols-2">
                  {([
                    { key: "p1" as const, def: selectedDef.params[0], value: selectedSlot.p1 },
                    { key: "p2" as const, def: selectedDef.params[1], value: selectedSlot.p2 },
                    { key: "p3" as const, def: selectedDef.params[2], value: selectedSlot.p3 }
                  ]).map(ctrl => (
                    <label key={ctrl.key} className="space-y-2 rounded-md border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="font-semibold text-[#f5f5f7]">{ctrl.def.label}</span>
                        <span className="font-mono text-[12px] text-white">
                          {formatParamValue(ctrl.value, ctrl.def.unit, ctrl.def.step)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={ctrl.def.min}
                        max={ctrl.def.max}
                        step={ctrl.def.step}
                        value={ctrl.value}
                        onChange={e => updateSlot(selectedSlot.slotId, { [ctrl.key]: Number(e.target.value) })}
                        className="studio-slider w-full"
                      />
                      <div className="flex justify-between font-mono text-[9.5px] text-[var(--ink-muted)]">
                        <span>{ctrl.def.min}{ctrl.def.unit}</span>
                        <span>{ctrl.def.max}{ctrl.def.unit}</span>
                      </div>
                    </label>
                  ))}

                  <label className="space-y-2 rounded-md border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-semibold text-[#f5f5f7]">Dry / Wet Mix</span>
                      <span className="font-mono text-[12px] text-white">
                        {Math.round(selectedSlot.mix * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={selectedSlot.mix}
                      onChange={e => updateSlot(selectedSlot.slotId, { mix: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                    <div className="flex justify-between font-mono text-[9.5px] text-[var(--ink-muted)]">
                      <span>0% Dry</span>
                      <span>100% Wet</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3 text-[11px] text-[var(--ink-muted)]">
                <span>
                  Source: {localFileName || (activeBuffer ? "Loaded Audio Studio track" : "Built-in harmonic audition loop")}
                </span>
                <span className="font-mono">Chain saved automatically</span>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-[13px] text-[var(--ink-muted)]">
              Select a plugin slot or insert one from the 50-plugin browser.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
