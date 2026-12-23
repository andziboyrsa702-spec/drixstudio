/**
 * DRIX STUDIO — 50-Plugin Audio FX Catalog & Real-Time Web Audio DSP Host
 * REAPER FX Chain / FL Studio Mixer Slot architecture.
 * Every plugin maps to a real connected Web Audio processing node graph (zero stubs).
 */

export type AudioPluginCategory =
  | "EQ & Filters"
  | "Dynamics"
  | "Saturation & Drive"
  | "Reverb & Space"
  | "Delay & Time"
  | "Modulation"
  | "Stereo & Imaging"
  | "Broadcast & Utility";

export type PluginEngineKind =
  | "eq_parametric"
  | "filter_hpf"
  | "filter_lpf"
  | "filter_bandpass"
  | "filter_notch"
  | "tilt_eq"
  | "shelf_air"
  | "formant_peak"
  | "compressor"
  | "limiter"
  | "deesser"
  | "soft_clip"
  | "parallel_comp"
  | "saturator"
  | "tape"
  | "bitcrush"
  | "exciter"
  | "sub_harmonic"
  | "reverb"
  | "delay"
  | "ping_pong"
  | "doubler"
  | "chorus"
  | "flanger"
  | "phaser"
  | "tremolo"
  | "vibrato"
  | "autopan"
  | "stereo_width"
  | "mono_bass"
  | "haas"
  | "spatial_pan"
  | "gain_trim"
  | "voice_strip"
  | "master_strip";

export type PluginParamDef = {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
};

export type PluginPresetDef = {
  name: string;
  p1: number;
  p2: number;
  p3: number;
  mix: number;
};

export type AudioPluginDef = {
  id: string;
  name: string;
  slotCode: string;
  category: AudioPluginCategory;
  engine: PluginEngineKind;
  description: string;
  params: [PluginParamDef, PluginParamDef, PluginParamDef];
  defaults: { p1: number; p2: number; p3: number; mix: number };
  /** Internal flavor parameters that make sibling plugins audibly distinct */
  voicing?: {
    freqHint?: number;
    qHint?: number;
    irDuration?: number;
    irDecay?: number;
    irDamping?: number;
    driveCurve?: "tube" | "tape" | "iron" | "fuzz" | "softclip";
    attackMs?: number;
    releaseMs?: number;
    ratio?: number;
    lfoShape?: OscillatorType;
  };
  presets: PluginPresetDef[];
};

export type PluginChainSlot = {
  slotId: string;
  pluginId: string;
  enabled: boolean;
  mix: number;
  p1: number;
  p2: number;
  p3: number;
  presetName?: string;
};

export const AUDIO_PLUGIN_CATEGORIES: readonly AudioPluginCategory[] = [
  "EQ & Filters",
  "Dynamics",
  "Saturation & Drive",
  "Reverb & Space",
  "Delay & Time",
  "Modulation",
  "Stereo & Imaging",
  "Broadcast & Utility"
];

/**
 * 50 distinct studio plugins across 8 categories (REAPER FX Chain / FL Studio Mixer style).
 */
export const DRIX_PLUGIN_CATALOG_50: readonly AudioPluginDef[] = [
  // ── 1. EQ & FILTERS (8) ────────────────────────────────────────────────
  {
    id: "drix-eq-q7",
    name: "DrixEQ Q7 Parametric",
    slotCode: "EQ7",
    category: "EQ & Filters",
    engine: "eq_parametric",
    description: "Surgical peaking equalizer with wide Q sweep and musical gain.",
    params: [
      { label: "Freq", unit: "Hz", min: 60, max: 14000, step: 10 },
      { label: "Gain", unit: "dB", min: -15, max: 15, step: 0.2 },
      { label: "Q", unit: "", min: 0.3, max: 8, step: 0.1 }
    ],
    defaults: { p1: 2400, p2: 2.5, p3: 1.2, mix: 1 },
    presets: [
      { name: "Vocal Presence", p1: 3200, p2: 3.0, p3: 1.1, mix: 1 },
      { name: "Mud Cut", p1: 320, p2: -4.2, p3: 2.0, mix: 1 },
      { name: "Kick Click", p1: 4200, p2: 4.5, p3: 1.6, mix: 1 }
    ]
  },
  {
    id: "subsculpt-hpf",
    name: "SubSculpt HPF",
    slotCode: "HPF",
    category: "EQ & Filters",
    engine: "filter_hpf",
    description: "Steep cascaded high-pass rumble remover for mics, acoustics and buses.",
    params: [
      { label: "Cutoff", unit: "Hz", min: 20, max: 600, step: 2 },
      { label: "Resonance", unit: "Q", min: 0.5, max: 4, step: 0.05 },
      { label: "Slope", unit: "dB/oct", min: 12, max: 24, step: 12 }
    ],
    defaults: { p1: 85, p2: 0.71, p3: 24, mix: 1 },
    presets: [
      { name: "Vocal 85 Hz", p1: 85, p2: 0.71, p3: 24, mix: 1 },
      { name: "Radio Cut 140 Hz", p1: 140, p2: 0.8, p3: 24, mix: 1 },
      { name: "Master Sub Clean", p1: 30, p2: 0.71, p3: 12, mix: 1 }
    ]
  },
  {
    id: "warm-tilt-eq",
    name: "WarmTilt Console EQ",
    slotCode: "TLT",
    category: "EQ & Filters",
    engine: "tilt_eq",
    description: "Single-knob seesaw tilt balancing warmth against top-end brightness.",
    params: [
      { label: "Tilt", unit: "dB", min: -9, max: 9, step: 0.2 },
      { label: "Pivot", unit: "Hz", min: 300, max: 2400, step: 25 },
      { label: "Trim", unit: "dB", min: -6, max: 6, step: 0.2 }
    ],
    defaults: { p1: 1.5, p2: 850, p3: 0, mix: 1 },
    presets: [
      { name: "Warm Analog", p1: -2.8, p2: 900, p3: 0, mix: 1 },
      { name: "Open & Bright", p1: 2.6, p2: 1100, p3: -0.5, mix: 1 }
    ]
  },
  {
    id: "airlift-16k",
    name: "AirLift 16k Silk Shelf",
    slotCode: "AIR",
    category: "EQ & Filters",
    engine: "shelf_air",
    description: "Ultra-smooth high-shelf air band modeled on mastering consoles.",
    params: [
      { label: "Air Gain", unit: "dB", min: -6, max: 12, step: 0.2 },
      { label: "Corner", unit: "Hz", min: 6000, max: 18000, step: 200 },
      { label: "Smooth", unit: "Q", min: 0.4, max: 1.5, step: 0.05 }
    ],
    defaults: { p1: 3.0, p2: 12000, p3: 0.71, mix: 1 },
    presets: [
      { name: "Vocal Silk", p1: 3.8, p2: 12500, p3: 0.6, mix: 1 },
      { name: "Master Sheen", p1: 1.8, p2: 14500, p3: 0.71, mix: 1 }
    ]
  },
  {
    id: "midscoop-notch",
    name: "MidScoop Resonance Notch",
    slotCode: "NTC",
    category: "EQ & Filters",
    engine: "filter_notch",
    description: "Ultra-narrow notch filter for killing room ring, hum and harsh whistles.",
    params: [
      { label: "Freq", unit: "Hz", min: 50, max: 8000, step: 5 },
      { label: "Width", unit: "Q", min: 2, max: 24, step: 0.5 },
      { label: "Depth", unit: "%", min: 10, max: 100, step: 1 }
    ],
    defaults: { p1: 420, p2: 10, p3: 100, mix: 1 },
    presets: [
      { name: "60 Hz Hum", p1: 60, p2: 20, p3: 100, mix: 1 },
      { name: "50 Hz Hum", p1: 50, p2: 20, p3: 100, mix: 1 },
      { name: "Boxy 380 Hz", p1: 380, p2: 8, p3: 75, mix: 1 }
    ]
  },
  {
    id: "radioband-pass",
    name: "RadioBand Pass",
    slotCode: "BPF",
    category: "EQ & Filters",
    engine: "filter_bandpass",
    description: "Classic telephone, megaphone and lo-fi broadcast bandpass filter.",
    params: [
      { label: "Center", unit: "Hz", min: 300, max: 4500, step: 20 },
      { label: "Focus", unit: "Q", min: 0.4, max: 6, step: 0.1 },
      { label: "Drive", unit: "dB", min: 0, max: 12, step: 0.5 }
    ],
    defaults: { p1: 1400, p2: 1.6, p3: 3, mix: 1 },
    presets: [
      { name: "Phone Line", p1: 1350, p2: 2.2, p3: 4, mix: 1 },
      { name: "AM Radio", p1: 1850, p2: 1.1, p3: 2.5, mix: 1 }
    ]
  },
  {
    id: "resosweep-lpf",
    name: "ResoSweep Ladder LPF",
    slotCode: "LPF",
    category: "EQ & Filters",
    engine: "filter_lpf",
    description: "Resonant low-pass filter for smooth roll-offs, risers and underwater FX.",
    params: [
      { label: "Cutoff", unit: "Hz", min: 180, max: 18000, step: 20 },
      { label: "Resonance", unit: "Q", min: 0.5, max: 8, step: 0.1 },
      { label: "Slope", unit: "dB/oct", min: 12, max: 24, step: 12 }
    ],
    defaults: { p1: 6500, p2: 0.9, p3: 24, mix: 1 },
    presets: [
      { name: "Warm Top Cut", p1: 9500, p2: 0.71, p3: 12, mix: 1 },
      { name: "Club Underwater", p1: 620, p2: 2.8, p3: 24, mix: 1 }
    ]
  },
  {
    id: "formant-peak-eq",
    name: "FormantPeak Vocal Focus",
    slotCode: "FRM",
    category: "EQ & Filters",
    engine: "formant_peak",
    description: "Dual-formant harmonic EQ enhancing speech intelligibility and chest tone.",
    params: [
      { label: "Body", unit: "dB", min: -6, max: 8, step: 0.2 },
      { label: "Formant", unit: "dB", min: -6, max: 8, step: 0.2 },
      { label: "Vowel Hz", unit: "Hz", min: 800, max: 4200, step: 50 }
    ],
    defaults: { p1: 1.5, p2: 2.5, p3: 2100, mix: 1 },
    presets: [
      { name: "Broadcast Voice", p1: 2.2, p2: 3.0, p3: 2600, mix: 1 },
      { name: "Intimate Podcast", p1: 2.8, p2: 1.4, p3: 1950, mix: 1 }
    ]
  },

  // ── 2. DYNAMICS (8) ────────────────────────────────────────────────────
  {
    id: "optolevel-2a",
    name: "OptoLevel 2A",
    slotCode: "OPT",
    category: "Dynamics",
    engine: "compressor",
    description: "Smooth optical leveling compressor ideal for vocals, bass and speech.",
    params: [
      { label: "Threshold", unit: "dB", min: -42, max: 0, step: 0.5 },
      { label: "Ratio", unit: ":1", min: 1.5, max: 8, step: 0.5 },
      { label: "Makeup", unit: "dB", min: 0, max: 16, step: 0.2 }
    ],
    defaults: { p1: -20, p2: 3, p3: 3.5, mix: 1 },
    voicing: { attackMs: 14, releaseMs: 260 },
    presets: [
      { name: "Silky Vocal", p1: -22, p2: 3, p3: 4, mix: 1 },
      { name: "Bass Leveler", p1: -18, p2: 4, p3: 3.5, mix: 1 }
    ]
  },
  {
    id: "fetpunch-76",
    name: "FETPunch 76",
    slotCode: "FET",
    category: "Dynamics",
    engine: "compressor",
    description: "Fast-attack FET dynamics unit for punchy drums, rap vocals and snares.",
    params: [
      { label: "Threshold", unit: "dB", min: -42, max: 0, step: 0.5 },
      { label: "Ratio", unit: ":1", min: 4, max: 20, step: 1 },
      { label: "Makeup", unit: "dB", min: 0, max: 18, step: 0.2 }
    ],
    defaults: { p1: -18, p2: 8, p3: 4, mix: 1 },
    voicing: { attackMs: 1.2, releaseMs: 75 },
    presets: [
      { name: "Snare Crack", p1: -16, p2: 8, p3: 4.5, mix: 1 },
      { name: "All-Buttons Aggressive", p1: -24, p2: 20, p3: 6.5, mix: 0.7 }
    ]
  },
  {
    id: "busglue-vca",
    name: "BusGlue VCA",
    slotCode: "VCA",
    category: "Dynamics",
    engine: "compressor",
    description: "Classic console mix-bus VCA compressor for cohesive group glue.",
    params: [
      { label: "Threshold", unit: "dB", min: -30, max: 0, step: 0.5 },
      { label: "Ratio", unit: ":1", min: 1.5, max: 10, step: 0.5 },
      { label: "Makeup", unit: "dB", min: 0, max: 12, step: 0.2 }
    ],
    defaults: { p1: -14, p2: 2, p3: 1.8, mix: 1 },
    voicing: { attackMs: 30, releaseMs: 180 },
    presets: [
      { name: "2 dB Mix Glue", p1: -14, p2: 2, p3: 2.0, mix: 1 },
      { name: "Drum Bus Punch", p1: -16, p2: 4, p3: 3.0, mix: 0.8 }
    ]
  },
  {
    id: "bricklimit-l2",
    name: "BrickLimit L2",
    slotCode: "LIM",
    category: "Dynamics",
    engine: "limiter",
    description: "Fast broadcast peak limiter holding ceilings transparently below 0 dBFS.",
    params: [
      { label: "Ceiling", unit: "dB", min: -12, max: -0.1, step: 0.1 },
      { label: "Release", unit: "ms", min: 20, max: 400, step: 5 },
      { label: "Input Drive", unit: "dB", min: 0, max: 16, step: 0.2 }
    ],
    defaults: { p1: -1.0, p2: 90, p3: 2.0, mix: 1 },
    presets: [
      { name: "Broadcast -1.0 dBTP", p1: -1.0, p2: 90, p3: 1.5, mix: 1 },
      { name: "Streaming Loud", p1: -0.3, p2: 65, p3: 5.0, mix: 1 }
    ]
  },
  {
    id: "vocalrider-comp",
    name: "VocalRider Leveler",
    slotCode: "RDR",
    category: "Dynamics",
    engine: "compressor",
    description: "Gentle auto-leveling compressor keeping spoken dialogue even and upfront.",
    params: [
      { label: "Target", unit: "dB", min: -36, max: -4, step: 0.5 },
      { label: "Speed", unit: "ms", min: 40, max: 500, step: 10 },
      { label: "Output", unit: "dB", min: 0, max: 14, step: 0.2 }
    ],
    defaults: { p1: -22, p2: 220, p3: 4, mix: 1 },
    voicing: { attackMs: 22, releaseMs: 320, ratio: 2.5 },
    presets: [
      { name: "Podcast Even", p1: -24, p2: 240, p3: 5, mix: 1 },
      { name: "Quiet Speaker Lift", p1: -28, p2: 180, p3: 7, mix: 1 }
    ]
  },
  {
    id: "softclip-tape",
    name: "SoftClip Clipper",
    slotCode: "CLP",
    category: "Dynamics",
    engine: "soft_clip",
    description: "Zero-latency soft-knee clipper adding loudness without harsh digital overs.",
    params: [
      { label: "Drive", unit: "dB", min: 0, max: 18, step: 0.2 },
      { label: "Ceiling", unit: "dB", min: -9, max: 0, step: 0.1 },
      { label: "Knee", unit: "%", min: 0, max: 100, step: 1 }
    ],
    defaults: { p1: 3.5, p2: -0.5, p3: 55, mix: 1 },
    voicing: { driveCurve: "softclip" },
    presets: [
      { name: "Master Shave", p1: 2.5, p2: -0.5, p3: 65, mix: 1 },
      { name: "Drum Ceiling", p1: 6.0, p2: -1.0, p3: 35, mix: 1 }
    ]
  },
  {
    id: "deess-sibilance",
    name: "DeEss Sibilance",
    slotCode: "DES",
    category: "Dynamics",
    engine: "deesser",
    description: "Focused high-frequency dynamic controller taming harsh S and T transients.",
    params: [
      { label: "Freq", unit: "Hz", min: 3500, max: 11000, step: 100 },
      { label: "Amount", unit: "dB", min: 0, max: 14, step: 0.2 },
      { label: "Q", unit: "", min: 0.8, max: 5, step: 0.1 }
    ],
    defaults: { p1: 6800, p2: 4.5, p3: 1.8, mix: 1 },
    presets: [
      { name: "Male Speech 5.8k", p1: 5800, p2: 4.0, p3: 1.8, mix: 1 },
      { name: "Female Vocal 7.6k", p1: 7600, p2: 5.0, p3: 2.2, mix: 1 }
    ]
  },
  {
    id: "drumsmash-parallel",
    name: "DrumSmash Parallel",
    slotCode: "NYP",
    category: "Dynamics",
    engine: "parallel_comp",
    description: "New York style parallel squash blending explosive sustain beneath raw peaks.",
    params: [
      { label: "Crush", unit: "dB", min: -40, max: -6, step: 0.5 },
      { label: "Body", unit: "dB", min: 0, max: 14, step: 0.2 },
      { label: "Tone", unit: "Hz", min: 1500, max: 12000, step: 200 }
    ],
    defaults: { p1: -28, p2: 6, p3: 6500, mix: 0.4 },
    presets: [
      { name: "Classic NY Blend", p1: -28, p2: 7, p3: 7000, mix: 0.35 },
      { name: "Room Explosion", p1: -34, p2: 10, p3: 5200, mix: 0.5 }
    ]
  },

  // ── 3. SATURATION & DRIVE (7) ──────────────────────────────────────────
  {
    id: "tubewarmth-12ax7",
    name: "TubeWarmth 12AX7",
    slotCode: "TUB",
    category: "Saturation & Drive",
    engine: "saturator",
    description: "Even-order vacuum tube warmth adding thickness and silky vocal depth.",
    params: [
      { label: "Drive", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Bias", unit: "Hz", min: 1200, max: 16000, step: 200 },
      { label: "Output", unit: "dB", min: -12, max: 6, step: 0.2 }
    ],
    defaults: { p1: 28, p2: 9500, p3: 0, mix: 0.55 },
    voicing: { driveCurve: "tube" },
    presets: [
      { name: "Vocal Velvet", p1: 25, p2: 11000, p3: -0.5, mix: 0.5 },
      { name: "Hot Triode", p1: 68, p2: 7200, p3: -2.0, mix: 0.65 }
    ]
  },
  {
    id: "reeltape-15ips",
    name: "ReelTape 15ips",
    slotCode: "TAP",
    category: "Saturation & Drive",
    engine: "tape",
    description: "Analog magnetic tape head compression with gentle high-end glue.",
    params: [
      { label: "Saturation", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Head Roll", unit: "Hz", min: 4500, max: 18000, step: 200 },
      { label: "Low Bump", unit: "dB", min: 0, max: 6, step: 0.2 }
    ],
    defaults: { p1: 32, p2: 13500, p3: 1.5, mix: 0.7 },
    voicing: { driveCurve: "tape" },
    presets: [
      { name: "Mastering 30ips", p1: 18, p2: 16500, p3: 0.8, mix: 0.8 },
      { name: "Lo-Fi Cassette", p1: 58, p2: 6200, p3: 2.5, mix: 0.9 }
    ]
  },
  {
    id: "consoleiron-pre",
    name: "ConsoleIron Preamp",
    slotCode: "IRN",
    category: "Saturation & Drive",
    engine: "saturator",
    description: "Transformer-coupled console preamp color for punchy midweight presence.",
    params: [
      { label: "Pre Gain", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Tilt", unit: "Hz", min: 2000, max: 14000, step: 200 },
      { label: "Trim", unit: "dB", min: -12, max: 6, step: 0.2 }
    ],
    defaults: { p1: 34, p2: 8500, p3: 0, mix: 0.65 },
    voicing: { driveCurve: "iron" },
    presets: [
      { name: "Clean Console", p1: 18, p2: 12000, p3: 0, mix: 0.8 },
      { name: "Driven Bus", p1: 52, p2: 7500, p3: -1.5, mix: 0.7 }
    ]
  },
  {
    id: "bitcrunch-12",
    name: "BitCrunch 12 Sampler",
    slotCode: "BIT",
    category: "Saturation & Drive",
    engine: "bitcrush",
    description: "Vintage 12-bit / 8-bit hardware sampler grit and quantized texture.",
    params: [
      { label: "Bits", unit: "bit", min: 3, max: 16, step: 1 },
      { label: "Tone", unit: "Hz", min: 1500, max: 16000, step: 200 },
      { label: "Drive", unit: "%", min: 0, max: 100, step: 1 }
    ],
    defaults: { p1: 8, p2: 6500, p3: 30, mix: 0.45 },
    presets: [
      { name: "SP-1200 Grit", p1: 12, p2: 9000, p3: 20, mix: 0.65 },
      { name: "Retro Arcade", p1: 5, p2: 4200, p3: 45, mix: 0.8 }
    ]
  },
  {
    id: "fuzzydrive-od",
    name: "FuzzyDrive Overdrive",
    slotCode: "DRV",
    category: "Saturation & Drive",
    engine: "saturator",
    description: "Asymmetric overdrive pedal tuned for guitars, synths and gritty bass.",
    params: [
      { label: "Gain", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Cabinet", unit: "Hz", min: 1800, max: 9000, step: 150 },
      { label: "Level", unit: "dB", min: -18, max: 6, step: 0.2 }
    ],
    defaults: { p1: 55, p2: 4600, p3: -3, mix: 0.85 },
    voicing: { driveCurve: "fuzz" },
    presets: [
      { name: "Crunch Lead", p1: 60, p2: 4800, p3: -3, mix: 1 },
      { name: "Bass Grit", p1: 42, p2: 3200, p3: -1, mix: 0.45 }
    ]
  },
  {
    id: "harmonic-exciter-x",
    name: "HarmonicExciter X",
    slotCode: "EXC",
    category: "Saturation & Drive",
    engine: "exciter",
    description: "High-band harmonic generator adding airy sparkle without raising hiss floor.",
    params: [
      { label: "Excite", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Band", unit: "Hz", min: 2500, max: 12000, step: 150 },
      { label: "Blend", unit: "%", min: 0, max: 100, step: 1 }
    ],
    defaults: { p1: 45, p2: 5500, p3: 55, mix: 0.35 },
    presets: [
      { name: "Airy Vocal", p1: 42, p2: 6500, p3: 50, mix: 0.3 },
      { name: "Crisp Acoustic", p1: 55, p2: 5200, p3: 65, mix: 0.4 }
    ]
  },
  {
    id: "subharmonic-gen",
    name: "SubHarmonic Generator",
    slotCode: "SUB",
    category: "Saturation & Drive",
    engine: "sub_harmonic",
    description: "Low-frequency resonant weight enhancer reinforcing kicks, bass and voice chest.",
    params: [
      { label: "Sub Freq", unit: "Hz", min: 35, max: 140, step: 1 },
      { label: "Weight", unit: "dB", min: 0, max: 12, step: 0.2 },
      { label: "Drive", unit: "%", min: 0, max: 100, step: 1 }
    ],
    defaults: { p1: 68, p2: 4.5, p3: 30, mix: 0.6 },
    presets: [
      { name: "Cinema Boom", p1: 48, p2: 6.5, p3: 35, mix: 0.7 },
      { name: "Voice Chest", p1: 110, p2: 3.5, p3: 18, mix: 0.45 }
    ]
  },

  // ── 4. REVERB & SPACE (7) ──────────────────────────────────────────────
  {
    id: "studioroom-ir",
    name: "StudioRoom IR",
    slotCode: "ROM",
    category: "Reverb & Space",
    engine: "reverb",
    description: "Tight acoustic tracking room placing dry vocals in a natural space.",
    params: [
      { label: "Decay", unit: "s", min: 0.2, max: 1.5, step: 0.05 },
      { label: "Damping", unit: "%", min: 0, max: 90, step: 1 },
      { label: "PreDelay", unit: "ms", min: 0, max: 60, step: 1 }
    ],
    defaults: { p1: 0.65, p2: 45, p3: 12, mix: 0.18 },
    voicing: { irDuration: 0.8, irDecay: 3.6, irDamping: 0.45 },
    presets: [
      { name: "Vocal Booth", p1: 0.5, p2: 50, p3: 10, mix: 0.15 },
      { name: "Live Room", p1: 0.95, p2: 35, p3: 18, mix: 0.25 }
    ]
  },
  {
    id: "concerthall-ir",
    name: "ConcertHall IR",
    slotCode: "HAL",
    category: "Reverb & Space",
    engine: "reverb",
    description: "Wide symphonic hall convolution tail for cinematic scores and choirs.",
    params: [
      { label: "Decay", unit: "s", min: 1.0, max: 4.5, step: 0.1 },
      { label: "Damping", unit: "%", min: 0, max: 85, step: 1 },
      { label: "PreDelay", unit: "ms", min: 0, max: 120, step: 2 }
    ],
    defaults: { p1: 2.6, p2: 38, p3: 32, mix: 0.26 },
    voicing: { irDuration: 2.8, irDecay: 2.1, irDamping: 0.35 },
    presets: [
      { name: "Grand Hall", p1: 3.0, p2: 35, p3: 38, mix: 0.3 },
      { name: "Worship Choir", p1: 3.6, p2: 30, p3: 45, mix: 0.35 }
    ]
  },
  {
    id: "plategold-140",
    name: "PlateGold 140",
    slotCode: "PLT",
    category: "Reverb & Space",
    engine: "reverb",
    description: "Dense metallic vocal plate reverb with bright, silky shimmer.",
    params: [
      { label: "Decay", unit: "s", min: 0.5, max: 3.5, step: 0.1 },
      { label: "Bright", unit: "%", min: 10, max: 100, step: 1 },
      { label: "PreDelay", unit: "ms", min: 0, max: 100, step: 2 }
    ],
    defaults: { p1: 1.8, p2: 72, p3: 28, mix: 0.24 },
    voicing: { irDuration: 1.9, irDecay: 2.5, irDamping: 0.18 },
    presets: [
      { name: "Pop Lead Plate", p1: 1.6, p2: 78, p3: 32, mix: 0.22 },
      { name: "Ballad Snare", p1: 2.4, p2: 65, p3: 20, mix: 0.32 }
    ]
  },
  {
    id: "springtank-63",
    name: "SpringTank 63",
    slotCode: "SPR",
    category: "Reverb & Space",
    engine: "reverb",
    description: "Vintage amp spring tank with bright resonant mid bounce.",
    params: [
      { label: "Dwell", unit: "s", min: 0.4, max: 2.8, step: 0.1 },
      { label: "Tone", unit: "%", min: 10, max: 95, step: 1 },
      { label: "PreDelay", unit: "ms", min: 0, max: 40, step: 1 }
    ],
    defaults: { p1: 1.4, p2: 62, p3: 8, mix: 0.25 },
    voicing: { irDuration: 1.4, irDecay: 2.9, irDamping: 0.28 },
    presets: [
      { name: "Surf Guitar", p1: 1.9, p2: 75, p3: 5, mix: 0.38 },
      { name: "Subtle Retro", p1: 0.9, p2: 50, p3: 10, mix: 0.16 }
    ]
  },
  {
    id: "cathedral-vault",
    name: "CathedralVault",
    slotCode: "CAT",
    category: "Reverb & Space",
    engine: "reverb",
    description: "Cavernous long-tail ambient space for worship pads, intros and soundscapes.",
    params: [
      { label: "Size", unit: "s", min: 2.0, max: 5.5, step: 0.1 },
      { label: "Darken", unit: "%", min: 10, max: 90, step: 1 },
      { label: "PreDelay", unit: "ms", min: 0, max: 140, step: 2 }
    ],
    defaults: { p1: 4.2, p2: 55, p3: 50, mix: 0.38 },
    voicing: { irDuration: 4.4, irDecay: 1.5, irDamping: 0.52 },
    presets: [
      { name: "Endless Pad", p1: 5.2, p2: 45, p3: 60, mix: 0.48 },
      { name: "Sanctuary Tail", p1: 3.8, p2: 58, p3: 42, mix: 0.32 }
    ]
  },
  {
    id: "tiled-chamber",
    name: "TiledChamber",
    slotCode: "CHM",
    category: "Reverb & Space",
    engine: "reverb",
    description: "Reflective studio echo chamber built for classic drums, brass and strings.",
    params: [
      { label: "Decay", unit: "s", min: 0.4, max: 2.5, step: 0.1 },
      { label: "Damping", unit: "%", min: 5, max: 85, step: 1 },
      { label: "PreDelay", unit: "ms", min: 0, max: 80, step: 1 }
    ],
    defaults: { p1: 1.25, p2: 28, p3: 16, mix: 0.22 },
    voicing: { irDuration: 1.3, irDecay: 3.0, irDamping: 0.22 },
    presets: [
      { name: "Motown Chamber", p1: 1.4, p2: 32, p3: 14, mix: 0.26 },
      { name: "Tight Slap Room", p1: 0.7, p2: 24, p3: 18, mix: 0.2 }
    ]
  },
  {
    id: "dark-shimmer",
    name: "DarkShimmer Ambient",
    slotCode: "SHM",
    category: "Reverb & Space",
    engine: "reverb",
    description: "Lush filtered wash with gentle movement for film transitions and atmospheres.",
    params: [
      { label: "Tail", unit: "s", min: 1.5, max: 5.5, step: 0.1 },
      { label: "Tone", unit: "%", min: 10, max: 90, step: 1 },
      { label: "PreDelay", unit: "ms", min: 0, max: 140, step: 2 }
    ],
    defaults: { p1: 3.8, p2: 32, p3: 55, mix: 0.35 },
    voicing: { irDuration: 3.8, irDecay: 1.7, irDamping: 0.62 },
    presets: [
      { name: "Cinema Cloud", p1: 4.6, p2: 28, p3: 65, mix: 0.45 },
      { name: "Soft Glow", p1: 2.8, p2: 45, p3: 40, mix: 0.28 }
    ]
  },

  // ── 5. DELAY & TIME (6) ────────────────────────────────────────────────
  {
    id: "pingpong-echo",
    name: "PingPong Stereo Echo",
    slotCode: "PPG",
    category: "Delay & Time",
    engine: "ping_pong",
    description: "Cross-fed left/right stereo echo creating wide rhythmic movement.",
    params: [
      { label: "Time", unit: "ms", min: 60, max: 950, step: 5 },
      { label: "Feedback", unit: "%", min: 0, max: 82, step: 1 },
      { label: "Hi-Cut", unit: "Hz", min: 1200, max: 16000, step: 200 }
    ],
    defaults: { p1: 320, p2: 42, p3: 7500, mix: 0.28 },
    presets: [
      { name: "Wide 1/4 Bounce", p1: 375, p2: 48, p3: 6800, mix: 0.3 },
      { name: "Fast Stereo Snap", p1: 145, p2: 32, p3: 9000, mix: 0.22 }
    ]
  },
  {
    id: "tapedelay-301",
    name: "TapeDelay 301",
    slotCode: "TDL",
    category: "Delay & Time",
    engine: "delay",
    description: "Warm band-limited magnetic tape echo that softens with every repeat.",
    params: [
      { label: "Time", unit: "ms", min: 80, max: 1100, step: 5 },
      { label: "Feedback", unit: "%", min: 0, max: 85, step: 1 },
      { label: "Filter", unit: "Hz", min: 900, max: 9000, step: 100 }
    ],
    defaults: { p1: 380, p2: 46, p3: 3800, mix: 0.3 },
    presets: [
      { name: "Space Echo", p1: 420, p2: 56, p3: 3200, mix: 0.35 },
      { name: "Vintage Dub", p1: 310, p2: 72, p3: 2400, mix: 0.42 }
    ]
  },
  {
    id: "slapback-90ms",
    name: "Slapback 90ms",
    slotCode: "SLP",
    category: "Delay & Time",
    engine: "delay",
    description: "Short rockabilly and vocal thickening slap delay with zero clutter.",
    params: [
      { label: "Time", unit: "ms", min: 40, max: 160, step: 2 },
      { label: "Feedback", unit: "%", min: 0, max: 45, step: 1 },
      { label: "Tone", unit: "Hz", min: 1500, max: 12000, step: 200 }
    ],
    defaults: { p1: 92, p2: 14, p3: 5500, mix: 0.24 },
    presets: [
      { name: "Classic Vocal Slap", p1: 95, p2: 10, p3: 5200, mix: 0.22 },
      { name: "Tight Booth Depth", p1: 58, p2: 8, p3: 6800, mix: 0.16 }
    ]
  },
  {
    id: "dubmatrix-delay",
    name: "DubMatrix Feedback",
    slotCode: "DUB",
    category: "Delay & Time",
    engine: "ping_pong",
    description: "Long dark rhythmic feedback delay engineered for drops and reggae throws.",
    params: [
      { label: "Time", unit: "ms", min: 150, max: 1200, step: 10 },
      { label: "Repeats", unit: "%", min: 10, max: 90, step: 1 },
      { label: "Dark Cut", unit: "Hz", min: 600, max: 6000, step: 100 }
    ],
    defaults: { p1: 480, p2: 68, p3: 2200, mix: 0.36 },
    presets: [
      { name: "Heavy Dub Throw", p1: 500, p2: 76, p3: 1850, mix: 0.45 },
      { name: "Ambient Trail", p1: 680, p2: 60, p3: 2600, mix: 0.3 }
    ]
  },
  {
    id: "micro-double-adt",
    name: "MicroDouble ADT",
    slotCode: "ADT",
    category: "Delay & Time",
    engine: "doubler",
    description: "Automatic double-tracking widening lead vocals across the stereo field.",
    params: [
      { label: "Spread", unit: "ms", min: 8, max: 45, step: 1 },
      { label: "Motion", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Tone", unit: "Hz", min: 2000, max: 14000, step: 200 }
    ],
    defaults: { p1: 22, p2: 35, p3: 9500, mix: 0.32 },
    presets: [
      { name: "Subtle Vocal Thick", p1: 18, p2: 28, p3: 10000, mix: 0.25 },
      { name: "Wide Chorus Stack", p1: 32, p2: 52, p3: 8500, mix: 0.42 }
    ]
  },
  {
    id: "rhythmic-triplet",
    name: "Rhythmic Dotted Delay",
    slotCode: "DOT",
    category: "Delay & Time",
    engine: "ping_pong",
    description: "Crisp dotted-eighth stereo bounce locked cleanly to modern productions.",
    params: [
      { label: "Time", unit: "ms", min: 100, max: 850, step: 5 },
      { label: "Feedback", unit: "%", min: 0, max: 80, step: 1 },
      { label: "Filter", unit: "Hz", min: 1500, max: 15000, step: 200 }
    ],
    defaults: { p1: 375, p2: 44, p3: 8200, mix: 0.25 },
    presets: [
      { name: "120 BPM Dotted 1/8", p1: 375, p2: 45, p3: 8200, mix: 0.28 },
      { name: "140 BPM Dotted 1/8", p1: 321, p2: 40, p3: 9000, mix: 0.25 }
    ]
  },

  // ── 6. MODULATION (6) ──────────────────────────────────────────────────
  {
    id: "lushchorus-4",
    name: "LushChorus 4-Voice",
    slotCode: "CHR",
    category: "Modulation",
    engine: "chorus",
    description: "Silky stereo ensemble chorus widening pads, guitars and backing vocals.",
    params: [
      { label: "Rate", unit: "Hz", min: 0.1, max: 4.5, step: 0.05 },
      { label: "Depth", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Delay", unit: "ms", min: 6, max: 32, step: 1 }
    ],
    defaults: { p1: 0.85, p2: 45, p3: 16, mix: 0.35 },
    presets: [
      { name: "80s Dimension", p1: 0.65, p2: 55, p3: 18, mix: 0.42 },
      { name: "Acoustic Polish", p1: 1.1, p2: 28, p3: 12, mix: 0.22 }
    ]
  },
  {
    id: "jetflanger-pro",
    name: "JetFlanger Pro",
    slotCode: "FLG",
    category: "Modulation",
    engine: "flanger",
    description: "Metallic comb-filtering flanger sweep with resonant feedback.",
    params: [
      { label: "Rate", unit: "Hz", min: 0.05, max: 3.0, step: 0.05 },
      { label: "Depth", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Feedback", unit: "%", min: 0, max: 85, step: 1 }
    ],
    defaults: { p1: 0.35, p2: 65, p3: 55, mix: 0.4 },
    presets: [
      { name: "Slow Jet Plane", p1: 0.18, p2: 80, p3: 70, mix: 0.5 },
      { name: "Crisp Guitar Flange", p1: 0.55, p2: 50, p3: 40, mix: 0.32 }
    ]
  },
  {
    id: "phasersix",
    name: "PhaserSix Optical",
    slotCode: "PHS",
    category: "Modulation",
    engine: "phaser",
    description: "Sweeping 6-stage all-pass phaser for keys, guitars and vocal ear candy.",
    params: [
      { label: "Rate", unit: "Hz", min: 0.1, max: 5.0, step: 0.05 },
      { label: "Depth", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Center", unit: "Hz", min: 250, max: 3500, step: 50 }
    ],
    defaults: { p1: 0.6, p2: 70, p3: 1100, mix: 0.42 },
    presets: [
      { name: "Rhodes Classic", p1: 0.45, p2: 65, p3: 950, mix: 0.4 },
      { name: "Fast Psyche", p1: 1.8, p2: 85, p3: 1500, mix: 0.55 }
    ]
  },
  {
    id: "optotremolo",
    name: "OptoTremolo Pulse",
    slotCode: "TRM",
    category: "Modulation",
    engine: "tremolo",
    description: "Vintage amp amplitude pulse with selectable smooth sine-to-chop depth.",
    params: [
      { label: "Rate", unit: "Hz", min: 0.5, max: 12.0, step: 0.1 },
      { label: "Depth", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Smooth", unit: "%", min: 0, max: 100, step: 1 }
    ],
    defaults: { p1: 4.0, p2: 55, p3: 80, mix: 1 },
    voicing: { lfoShape: "sine" },
    presets: [
      { name: "Warm Amp Vibe", p1: 3.6, p2: 45, p3: 90, mix: 1 },
      { name: "Stutter Chop", p1: 8.0, p2: 90, p3: 20, mix: 1 }
    ]
  },
  {
    id: "univibrato",
    name: "UniVibrato Wobble",
    slotCode: "VBR",
    category: "Modulation",
    engine: "vibrato",
    description: "Warm tape-style pitch drift for lo-fi keys, leads and expressive melodies.",
    params: [
      { label: "Rate", unit: "Hz", min: 0.5, max: 8.0, step: 0.1 },
      { label: "Depth", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Warmth", unit: "Hz", min: 2500, max: 16000, step: 200 }
    ],
    defaults: { p1: 4.2, p2: 28, p3: 9500, mix: 1 },
    presets: [
      { name: "Vinyl Wow", p1: 1.1, p2: 35, p3: 6500, mix: 1 },
      { name: "Synth Vibrato", p1: 5.5, p2: 30, p3: 12000, mix: 1 }
    ]
  },
  {
    id: "autopan-drift",
    name: "AutoPan Stereo Orbit",
    slotCode: "APN",
    category: "Modulation",
    engine: "autopan",
    description: "Hypnotic left-right stereo LFO panning for hats, percussion and pads.",
    params: [
      { label: "Rate", unit: "Hz", min: 0.08, max: 6.0, step: 0.05 },
      { label: "Width", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Bias", unit: "%", min: -50, max: 50, step: 1 }
    ],
    defaults: { p1: 0.45, p2: 70, p3: 0, mix: 1 },
    presets: [
      { name: "Slow Pad Drift", p1: 0.22, p2: 65, p3: 0, mix: 1 },
      { name: "Ping Hi-Hats", p1: 1.6, p2: 85, p3: 0, mix: 1 }
    ]
  },

  // ── 7. STEREO & IMAGING (4) ────────────────────────────────────────────
  {
    id: "widefield-ms",
    name: "WideField M/S Imager",
    slotCode: "M/S",
    category: "Stereo & Imaging",
    engine: "stereo_width",
    description: "True Mid/Side width matrix from mono check (0%) to ultra-wide (200%).",
    params: [
      { label: "Width", unit: "%", min: 0, max: 200, step: 1 },
      { label: "Mid Gain", unit: "dB", min: -6, max: 6, step: 0.2 },
      { label: "Side Gain", unit: "dB", min: -6, max: 6, step: 0.2 }
    ],
    defaults: { p1: 125, p2: 0, p3: 1.0, mix: 1 },
    presets: [
      { name: "Mono Check", p1: 0, p2: 0, p3: 0, mix: 1 },
      { name: "Master Polish", p1: 118, p2: 0, p3: 0.8, mix: 1 }
    ]
  },
  {
    id: "monobass-anchor",
    name: "MonoBass Phase Anchor",
    slotCode: "MBA",
    category: "Stereo & Imaging",
    engine: "mono_bass",
    description: "Sums sub-bass cleanly to mono while preserving wide upper harmonics.",
    params: [
      { label: "Crossover", unit: "Hz", min: 60, max: 320, step: 5 },
      { label: "Low Trim", unit: "dB", min: -6, max: 6, step: 0.2 },
      { label: "Air Side", unit: "%", min: 50, max: 160, step: 1 }
    ],
    defaults: { p1: 120, p2: 0, p3: 110, mix: 1 },
    presets: [
      { name: "Club Safe 120 Hz", p1: 120, p2: 0, p3: 115, mix: 1 },
      { name: "Tight Sub 90 Hz", p1: 90, p2: 0.5, p3: 105, mix: 1 }
    ]
  },
  {
    id: "haas-spread-18",
    name: "HaasSpread 18ms",
    slotCode: "HAS",
    category: "Stereo & Imaging",
    engine: "haas",
    description: "Precedence-effect micro-delay turning mono guitars/synths wide instantly.",
    params: [
      { label: "Delay", unit: "ms", min: 2, max: 35, step: 1 },
      { label: "Side Balance", unit: "%", min: -100, max: 100, step: 2 },
      { label: "Blend", unit: "%", min: 0, max: 100, step: 1 }
    ],
    defaults: { p1: 16, p2: 100, p3: 70, mix: 0.65 },
    presets: [
      { name: "Acoustic Width", p1: 14, p2: 100, p3: 65, mix: 0.55 },
      { name: "Super Wide Lead", p1: 22, p2: -100, p3: 85, mix: 0.75 }
    ]
  },
  {
    id: "azimuth-3d-pan",
    name: "3DAzimuth Binaural Pan",
    slotCode: "3DP",
    category: "Stereo & Imaging",
    engine: "spatial_pan",
    description: "Direction and distance placement with subtle air absorption.",
    params: [
      { label: "Pan", unit: "%", min: -100, max: 100, step: 1 },
      { label: "Distance", unit: "%", min: 0, max: 100, step: 1 },
      { label: "Air Cut", unit: "Hz", min: 2500, max: 18000, step: 200 }
    ],
    defaults: { p1: 0, p2: 20, p3: 14000, mix: 1 },
    presets: [
      { name: "Far Left Room", p1: -72, p2: 55, p3: 7500, mix: 1 },
      { name: "Front Center", p1: 0, p2: 0, p3: 18000, mix: 1 }
    ]
  },

  // ── 8. BROADCAST & UTILITY (4) ─────────────────────────────────────────
  {
    id: "trimgain-24",
    name: "TrimGain ±24 dB",
    slotCode: "TRM",
    category: "Broadcast & Utility",
    engine: "gain_trim",
    description: "Sample-accurate gain staging utility with polarity and fine trim.",
    params: [
      { label: "Gain", unit: "dB", min: -24, max: 24, step: 0.1 },
      { label: "Pan", unit: "%", min: -100, max: 100, step: 1 },
      { label: "Phase Flip", unit: "", min: 0, max: 1, step: 1 }
    ],
    defaults: { p1: 0, p2: 0, p3: 0, mix: 1 },
    presets: [
      { name: "Unity 0 dB", p1: 0, p2: 0, p3: 0, mix: 1 },
      { name: "Invert Polarity", p1: 0, p2: 0, p3: 1, mix: 1 }
    ]
  },
  {
    id: "dcblock-clean",
    name: "DcBlockClean Guard",
    slotCode: "DCB",
    category: "Broadcast & Utility",
    engine: "filter_hpf",
    description: "Removes inaudible DC offset and ultra-subsonic wind below 24 Hz.",
    params: [
      { label: "Sub Cut", unit: "Hz", min: 15, max: 45, step: 1 },
      { label: "Q", unit: "", min: 0.5, max: 1.5, step: 0.05 },
      { label: "Slope", unit: "dB/oct", min: 12, max: 24, step: 12 }
    ],
    defaults: { p1: 22, p2: 0.71, p3: 12, mix: 1 },
    presets: [{ name: "Clean 22 Hz", p1: 22, p2: 0.71, p3: 12, mix: 1 }]
  },
  {
    id: "voice-presence-strip",
    name: "VoicePresence Broadcast Strip",
    slotCode: "VOX",
    category: "Broadcast & Utility",
    engine: "voice_strip",
    description: "One-slot HPF + mud cut + presence lift + smooth vocal compressor.",
    params: [
      { label: "Clarity", unit: "dB", min: -4, max: 8, step: 0.2 },
      { label: "Compress", unit: "dB", min: -36, max: -6, step: 0.5 },
      { label: "Makeup", unit: "dB", min: 0, max: 12, step: 0.2 }
    ],
    defaults: { p1: 2.8, p2: -20, p3: 3.5, mix: 1 },
    presets: [
      { name: "Radio Host", p1: 3.5, p2: -22, p3: 4.5, mix: 1 },
      { name: "Natural YouTube", p1: 2.0, p2: -18, p3: 2.5, mix: 1 }
    ]
  },
  {
    id: "master-loudness-strip",
    name: "MasterLoudness Broadcast",
    slotCode: "MST",
    category: "Broadcast & Utility",
    engine: "master_strip",
    description: "Final mastering strip combining sub-clean, air shelf, glue and ceiling limiter.",
    params: [
      { label: "Push", unit: "dB", min: 0, max: 10, step: 0.2 },
      { label: "Air", unit: "dB", min: -2, max: 6, step: 0.2 },
      { label: "Ceiling", unit: "dB", min: -3, max: -0.1, step: 0.1 }
    ],
    defaults: { p1: 2.5, p2: 1.5, p3: -1.0, mix: 1 },
    presets: [
      { name: "Podcast -16 LUFS", p1: 2.0, p2: 1.2, p3: -1.0, mix: 1 },
      { name: "Streaming -14 LUFS", p1: 4.0, p2: 1.8, p3: -0.5, mix: 1 }
    ]
  }
];

export const PLUGIN_BY_ID: ReadonlyMap<string, AudioPluginDef> = new Map(
  DRIX_PLUGIN_CATALOG_50.map(p => [p.id, p])
);

export type PluginChainPreset = {
  id: string;
  name: string;
  description: string;
  slots: Array<{ pluginId: string; p1?: number; p2?: number; p3?: number; mix?: number }>;
};

export const PLUGIN_CHAIN_PRESETS: readonly PluginChainPreset[] = [
  {
    id: "chain-broadcast-vocal",
    name: "Broadcast Vocal Chain",
    description: "SubSculpt → OptoLevel → DeEss → AirLift → StudioRoom",
    slots: [
      { pluginId: "subsculpt-hpf", p1: 85, p2: 0.71, p3: 24, mix: 1 },
      { pluginId: "optolevel-2a", p1: -22, p2: 3, p3: 4, mix: 1 },
      { pluginId: "deess-sibilance", p1: 6800, p2: 4.2, p3: 1.8, mix: 1 },
      { pluginId: "airlift-16k", p1: 2.6, p2: 12000, p3: 0.71, mix: 1 },
      { pluginId: "studioroom-ir", p1: 0.55, p2: 50, p3: 10, mix: 0.12 }
    ]
  },
  {
    id: "chain-mastering-suite",
    name: "Final Mastering Chain",
    description: "DcBlock → WarmTilt → BusGlue → WideField → BrickLimit",
    slots: [
      { pluginId: "dcblock-clean", p1: 22, p2: 0.71, p3: 12, mix: 1 },
      { pluginId: "warm-tilt-eq", p1: 1.0, p2: 900, p3: 0, mix: 1 },
      { pluginId: "busglue-vca", p1: -14, p2: 2, p3: 1.8, mix: 1 },
      { pluginId: "widefield-ms", p1: 118, p2: 0, p3: 0.8, mix: 1 },
      { pluginId: "bricklimit-l2", p1: -1.0, p2: 90, p3: 2.0, mix: 1 }
    ]
  },
  {
    id: "chain-hiphop-vocal",
    name: "Modern Rap / Trap Vocal",
    description: "HPF → FETPunch → TubeWarmth → PingPong → PlateGold",
    slots: [
      { pluginId: "subsculpt-hpf", p1: 110, p2: 0.71, p3: 24, mix: 1 },
      { pluginId: "fetpunch-76", p1: -20, p2: 8, p3: 4.5, mix: 1 },
      { pluginId: "tubewarmth-12ax7", p1: 30, p2: 11000, p3: -0.5, mix: 0.45 },
      { pluginId: "pingpong-echo", p1: 280, p2: 36, p3: 6800, mix: 0.18 },
      { pluginId: "plategold-140", p1: 1.7, p2: 75, p3: 28, mix: 0.16 }
    ]
  },
  {
    id: "chain-drum-bus",
    name: "Punchy Drum Bus",
    description: "DrumSmash → Tape → SoftClip → MonoBass",
    slots: [
      { pluginId: "drumsmash-parallel", p1: -26, p2: 7, p3: 7000, mix: 0.35 },
      { pluginId: "reeltape-15ips", p1: 28, p2: 14500, p3: 1.5, mix: 0.7 },
      { pluginId: "softclip-tape", p1: 3.5, p2: -0.8, p3: 45, mix: 1 },
      { pluginId: "monobass-anchor", p1: 110, p2: 0, p3: 115, mix: 1 }
    ]
  },
  {
    id: "chain-worship-pad",
    name: "Worship Ambient Wash",
    description: "LushChorus → TapeDelay → CathedralVault → AutoPan",
    slots: [
      { pluginId: "lushchorus-4", p1: 0.55, p2: 50, p3: 16, mix: 0.35 },
      { pluginId: "tapedelay-301", p1: 420, p2: 52, p3: 3200, mix: 0.28 },
      { pluginId: "cathedral-vault", p1: 4.5, p2: 45, p3: 55, mix: 0.42 },
      { pluginId: "autopan-drift", p1: 0.2, p2: 55, p3: 0, mix: 1 }
    ]
  }
];

let slotCounter = 1;
export function createPluginSlot(pluginId: string): PluginChainSlot {
  const def = PLUGIN_BY_ID.get(pluginId) ?? DRIX_PLUGIN_CATALOG_50[0];
  return {
    slotId: `plg-${Date.now()}-${slotCounter++}`,
    pluginId: def.id,
    enabled: true,
    mix: def.defaults.mix,
    p1: def.defaults.p1,
    p2: def.defaults.p2,
    p3: def.defaults.p3
  };
}

function dbToLin(db: number): number {
  return Math.pow(10, db / 20);
}

function makeDriveCurve(amount: number, mode: NonNullable<AudioPluginDef["voicing"]>["driveCurve"] = "tube"): Float32Array<ArrayBuffer> {
  const n = 2048;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  const k = Math.max(0.5, amount);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    if (mode === "tube") {
      curve[i] = Math.tanh((x + 0.14 * x * x) * (1 + k * 0.045));
    } else if (mode === "tape") {
      curve[i] = Math.tanh(x * (1 + k * 0.032)) * 0.94;
    } else if (mode === "iron") {
      curve[i] = Math.sin(Math.min(1.5, Math.max(-1.5, x * (1 + k * 0.025))));
    } else if (mode === "fuzz") {
      curve[i] = Math.max(-0.85, Math.min(0.85, Math.tanh(x * (1 + k * 0.12)) * 1.15));
    } else {
      curve[i] = Math.tanh(x * (1 + k * 0.06));
    }
  }
  return curve;
}

function makeBitcrushCurve(bits: number): Float32Array<ArrayBuffer> {
  const n = 2048;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  const steps = Math.max(2, Math.pow(2, Math.max(2, Math.min(16, Math.round(bits)))));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.round(x * steps) / steps;
  }
  return curve;
}

function createSynthImpulse(ctx: BaseAudioContext, durationSec: number, decay: number, damping: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sr * Math.max(0.2, Math.min(5.5, durationSec))));
  const ir = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    const damp = Math.max(0.05, Math.min(0.95, damping));
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const white = (Math.random() * 2 - 1) * Math.pow(1 - t, Math.max(0.8, decay));
      lp = lp + (1 - damp) * (white - lp);
      d[i] = lp * 0.72;
    }
  }
  return ir;
}

function buildSinglePluginNode(
  ctx: BaseAudioContext,
  def: AudioPluginDef,
  slot: PluginChainSlot,
  cleanup: Array<() => void>
): { input: AudioNode; output: AudioNode } {
  const input = ctx.createGain();
  const output = ctx.createGain();
  if (!slot.enabled) {
    input.connect(output);
    return { input, output };
  }

  const mix = Math.max(0, Math.min(1, slot.mix));
  const dry = ctx.createGain();
  const wet = ctx.createGain();
  dry.gain.value = 1 - mix;
  wet.gain.value = mix;
  input.connect(dry);
  dry.connect(output);
  wet.connect(output);

  const wire = (nodeIn: AudioNode, nodeOut: AudioNode) => {
    input.connect(nodeIn);
    nodeOut.connect(wet);
  };

  switch (def.engine) {
    case "eq_parametric": {
      const f = ctx.createBiquadFilter();
      f.type = "peaking";
      f.frequency.value = Math.max(20, Math.min(20000, slot.p1));
      f.gain.value = slot.p2;
      f.Q.value = Math.max(0.2, slot.p3);
      wire(f, f);
      break;
    }
    case "filter_hpf":
    case "filter_lpf": {
      const f1 = ctx.createBiquadFilter();
      f1.type = def.engine === "filter_hpf" ? "highpass" : "lowpass";
      f1.frequency.value = Math.max(15, Math.min(20000, slot.p1));
      f1.Q.value = Math.max(0.3, slot.p2);
      if (slot.p3 >= 24) {
        const f2 = ctx.createBiquadFilter();
        f2.type = f1.type;
        f2.frequency.value = f1.frequency.value;
        f2.Q.value = 0.71;
        f1.connect(f2);
        wire(f1, f2);
      } else {
        wire(f1, f1);
      }
      break;
    }
    case "filter_bandpass": {
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = slot.p1;
      f.Q.value = Math.max(0.3, slot.p2);
      const g = ctx.createGain();
      g.gain.value = dbToLin(slot.p3);
      f.connect(g);
      wire(f, g);
      break;
    }
    case "filter_notch": {
      const f = ctx.createBiquadFilter();
      f.type = "notch";
      f.frequency.value = slot.p1;
      f.Q.value = Math.max(1, slot.p2);
      wet.gain.value = Math.max(0, Math.min(1, (slot.p3 / 100) * mix));
      dry.gain.value = 1 - wet.gain.value;
      wire(f, f);
      break;
    }
    case "tilt_eq": {
      const lo = ctx.createBiquadFilter();
      lo.type = "lowshelf";
      lo.frequency.value = slot.p2;
      lo.gain.value = -slot.p1 * 0.5;
      const hi = ctx.createBiquadFilter();
      hi.type = "highshelf";
      hi.frequency.value = slot.p2;
      hi.gain.value = slot.p1 * 0.5;
      const trim = ctx.createGain();
      trim.gain.value = dbToLin(slot.p3);
      lo.connect(hi);
      hi.connect(trim);
      wire(lo, trim);
      break;
    }
    case "shelf_air": {
      const hi = ctx.createBiquadFilter();
      hi.type = "highshelf";
      hi.frequency.value = slot.p2;
      hi.gain.value = slot.p1;
      hi.Q.value = Math.max(0.3, slot.p3);
      wire(hi, hi);
      break;
    }
    case "formant_peak": {
      const body = ctx.createBiquadFilter();
      body.type = "peaking";
      body.frequency.value = 260;
      body.gain.value = slot.p1;
      body.Q.value = 1.0;
      const peak = ctx.createBiquadFilter();
      peak.type = "peaking";
      peak.frequency.value = slot.p3;
      peak.gain.value = slot.p2;
      peak.Q.value = 1.3;
      body.connect(peak);
      wire(body, peak);
      break;
    }
    case "compressor":
    case "parallel_comp": {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = slot.p1;
      comp.ratio.value = Math.max(1, Math.min(20, def.voicing?.ratio ?? slot.p2));
      comp.attack.value = Math.max(0.001, (def.voicing?.attackMs ?? 10) / 1000);
      comp.release.value = Math.max(0.02, (def.voicing?.releaseMs ?? 180) / 1000);
      comp.knee.value = def.engine === "parallel_comp" ? 4 : 8;
      const outGain = ctx.createGain();
      outGain.gain.value = dbToLin(def.engine === "parallel_comp" ? slot.p2 : slot.p3);
      comp.connect(outGain);
      wire(comp, outGain);
      break;
    }
    case "limiter": {
      const pre = ctx.createGain();
      pre.gain.value = dbToLin(slot.p3);
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = slot.p1;
      lim.ratio.value = 20;
      lim.attack.value = 0.001;
      lim.release.value = Math.max(0.015, slot.p2 / 1000);
      lim.knee.value = 0;
      pre.connect(lim);
      wire(pre, lim);
      break;
    }
    case "deesser": {
      const cut = ctx.createBiquadFilter();
      cut.type = "peaking";
      cut.frequency.value = slot.p1;
      cut.gain.value = -Math.abs(slot.p2);
      cut.Q.value = Math.max(0.8, slot.p3);
      wire(cut, cut);
      break;
    }
    case "soft_clip":
    case "saturator":
    case "tape": {
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDriveCurve(slot.p1, def.voicing?.driveCurve ?? "tube");
      shaper.oversample = "2x";
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(1200, Math.min(20000, def.engine === "soft_clip" ? 18500 : slot.p2));
      const trim = ctx.createGain();
      trim.gain.value = def.engine === "tape" ? 1 : dbToLin(def.engine === "soft_clip" ? slot.p2 : slot.p3);
      shaper.connect(lp);
      lp.connect(trim);
      wire(shaper, trim);
      break;
    }
    case "bitcrush": {
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeBitcrushCurve(slot.p1);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(800, slot.p2);
      shaper.connect(lp);
      wire(shaper, lp);
      break;
    }
    case "exciter": {
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = Math.max(1200, slot.p2);
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDriveCurve(slot.p1 * 0.9, "tube");
      const blend = ctx.createGain();
      blend.gain.value = Math.max(0, Math.min(1, slot.p3 / 100));
      hp.connect(shaper);
      shaper.connect(blend);
      wire(hp, blend);
      break;
    }
    case "sub_harmonic": {
      const sub = ctx.createBiquadFilter();
      sub.type = "lowshelf";
      sub.frequency.value = Math.max(30, slot.p1);
      sub.gain.value = slot.p2;
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDriveCurve(slot.p3 * 0.5, "tape");
      sub.connect(shaper);
      wire(sub, shaper);
      break;
    }
    case "reverb": {
      const preDelay = ctx.createDelay(0.25);
      preDelay.delayTime.value = Math.max(0, Math.min(0.2, slot.p3 / 1000));
      const conv = ctx.createConvolver();
      const dur = Math.max(0.25, Math.min(5.5, slot.p1));
      const damp = Math.max(0.05, Math.min(0.95, def.voicing?.irDamping ?? slot.p2 / 100));
      conv.buffer = createSynthImpulse(ctx, dur, def.voicing?.irDecay ?? 2.3, damp);
      preDelay.connect(conv);
      wire(preDelay, conv);
      break;
    }
    case "delay": {
      const delay = ctx.createDelay(2.0);
      delay.delayTime.value = Math.max(0.02, Math.min(1.5, slot.p1 / 1000));
      const fb = ctx.createGain();
      fb.gain.value = Math.max(0, Math.min(0.88, slot.p2 / 100));
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(500, slot.p3);
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      wire(delay, lp);
      break;
    }
    case "ping_pong": {
      const dL = ctx.createDelay(2.0);
      const dR = ctx.createDelay(2.0);
      dL.delayTime.value = Math.max(0.04, Math.min(1.5, slot.p1 / 1000));
      dR.delayTime.value = dL.delayTime.value;
      const fb = ctx.createGain();
      fb.gain.value = Math.max(0, Math.min(0.86, slot.p2 / 100));
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(500, slot.p3);
      const pL = ctx.createStereoPanner();
      const pR = ctx.createStereoPanner();
      pL.pan.value = -0.82;
      pR.pan.value = 0.82;
      input.connect(dL);
      dL.connect(lp);
      lp.connect(dR);
      dR.connect(fb);
      fb.connect(dL);
      dL.connect(pL);
      dR.connect(pR);
      pL.connect(wet);
      pR.connect(wet);
      break;
    }
    case "doubler": {
      const dL = ctx.createDelay(0.1);
      const dR = ctx.createDelay(0.1);
      dL.delayTime.value = Math.max(0.005, slot.p1 / 1000);
      dR.delayTime.value = Math.max(0.008, (slot.p1 * 1.35) / 1000);
      const pL = ctx.createStereoPanner();
      const pR = ctx.createStereoPanner();
      pL.pan.value = -0.9;
      pR.pan.value = 0.9;
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = Math.max(1500, slot.p3);
      input.connect(tone);
      tone.connect(dL);
      tone.connect(dR);
      dL.connect(pL);
      dR.connect(pR);
      pL.connect(wet);
      pR.connect(wet);
      break;
    }
    case "chorus":
    case "flanger": {
      const delay = ctx.createDelay(0.1);
      delay.delayTime.value = def.engine === "chorus" ? Math.max(0.005, slot.p3 / 1000) : 0.004;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = Math.max(0.05, slot.p1);
      lfoGain.gain.value = (def.engine === "chorus" ? 0.004 : 0.0025) * (slot.p2 / 100);
      lfo.connect(lfoGain);
      lfoGain.connect(delay.delayTime);
      lfo.start();
      cleanup.push(() => { try { lfo.stop(); lfo.disconnect(); } catch { /* ignore */ } });
      if (def.engine === "flanger") {
        const fb = ctx.createGain();
        fb.gain.value = Math.max(0, Math.min(0.85, slot.p3 / 100));
        delay.connect(fb);
        fb.connect(delay);
      }
      wire(delay, delay);
      break;
    }
    case "phaser": {
      const stages: BiquadFilterNode[] = [];
      for (let i = 0; i < 4; i++) {
        const ap = ctx.createBiquadFilter();
        ap.type = "allpass";
        ap.frequency.value = slot.p3 * (0.6 + i * 0.35);
        stages.push(ap);
        if (i > 0) stages[i - 1].connect(ap);
      }
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = Math.max(0.08, slot.p1);
      lfoGain.gain.value = slot.p3 * 0.65 * (slot.p2 / 100);
      lfo.connect(lfoGain);
      for (const ap of stages) lfoGain.connect(ap.frequency);
      lfo.start();
      cleanup.push(() => { try { lfo.stop(); lfo.disconnect(); } catch { /* ignore */ } });
      wire(stages[0], stages[stages.length - 1]);
      break;
    }
    case "tremolo": {
      const vca = ctx.createGain();
      vca.gain.value = 1 - slot.p2 / 200;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = slot.p3 < 45 ? "square" : "sine";
      lfo.frequency.value = Math.max(0.2, slot.p1);
      lfoGain.gain.value = slot.p2 / 200;
      lfo.connect(lfoGain);
      lfoGain.connect(vca.gain);
      lfo.start();
      cleanup.push(() => { try { lfo.stop(); lfo.disconnect(); } catch { /* ignore */ } });
      wire(vca, vca);
      break;
    }
    case "vibrato": {
      const delay = ctx.createDelay(0.05);
      delay.delayTime.value = 0.012;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = Math.max(0.2, slot.p1);
      lfoGain.gain.value = 0.004 * (slot.p2 / 100);
      lfo.connect(lfoGain);
      lfoGain.connect(delay.delayTime);
      lfo.start();
      cleanup.push(() => { try { lfo.stop(); lfo.disconnect(); } catch { /* ignore */ } });
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(1500, slot.p3);
      delay.connect(lp);
      wire(delay, lp);
      break;
    }
    case "autopan": {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, slot.p3 / 100));
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = Math.max(0.05, slot.p1);
      lfoGain.gain.value = Math.max(0, Math.min(1, slot.p2 / 100));
      lfo.connect(lfoGain);
      lfoGain.connect(panner.pan);
      lfo.start();
      cleanup.push(() => { try { lfo.stop(); lfo.disconnect(); } catch { /* ignore */ } });
      wire(panner, panner);
      break;
    }
    case "stereo_width": {
      // Mid/Side matrix via ChannelSplitter -> M/S -> Gain -> L/R -> ChannelMerger
      const splitter = ctx.createChannelSplitter(2);
      const merger = ctx.createChannelMerger(2);
      const width = Math.max(0, Math.min(2, slot.p1 / 100));
      const midG = dbToLin(slot.p2);
      const sideG = dbToLin(slot.p3) * width;
      const gLL = ctx.createGain(); gLL.gain.value = 0.5 * (midG + sideG);
      const gRL = ctx.createGain(); gRL.gain.value = 0.5 * (midG - sideG);
      const gLR = ctx.createGain(); gLR.gain.value = 0.5 * (midG - sideG);
      const gRR = ctx.createGain(); gRR.gain.value = 0.5 * (midG + sideG);
      splitter.connect(gLL, 0); splitter.connect(gRL, 1);
      splitter.connect(gLR, 0); splitter.connect(gRR, 1);
      gLL.connect(merger, 0, 0); gRL.connect(merger, 0, 0);
      gLR.connect(merger, 0, 1); gRR.connect(merger, 0, 1);
      wire(splitter, merger);
      break;
    }
    case "mono_bass": {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(50, slot.p1);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = Math.max(50, slot.p1);
      const monoGain = ctx.createGain();
      monoGain.channelCount = 1;
      monoGain.channelCountMode = "explicit";
      monoGain.gain.value = dbToLin(slot.p2);
      lp.connect(monoGain);
      monoGain.connect(wet);
      hp.connect(wet);
      input.connect(lp);
      input.connect(hp);
      break;
    }
    case "haas": {
      const splitter = ctx.createChannelSplitter(2);
      const merger = ctx.createChannelMerger(2);
      const delay = ctx.createDelay(0.08);
      delay.delayTime.value = Math.max(0.001, Math.min(0.04, slot.p1 / 1000));
      splitter.connect(merger, 0, 0);
      splitter.connect(delay, 1);
      delay.connect(merger, 0, 1);
      wire(splitter, merger);
      break;
    }
    case "spatial_pan": {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, slot.p1 / 100));
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = Math.max(1500, slot.p3 - slot.p2 * 60);
      const dist = ctx.createGain();
      dist.gain.value = 1 - Math.min(0.55, slot.p2 / 180);
      panner.connect(lp);
      lp.connect(dist);
      wire(panner, dist);
      break;
    }
    case "gain_trim": {
      const g = ctx.createGain();
      g.gain.value = dbToLin(slot.p1) * (slot.p3 >= 0.5 ? -1 : 1);
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, slot.p2 / 100));
      g.connect(p);
      wire(g, p);
      break;
    }
    case "voice_strip": {
      const hpf = ctx.createBiquadFilter();
      hpf.type = "highpass";
      hpf.frequency.value = 85;
      const mud = ctx.createBiquadFilter();
      mud.type = "peaking";
      mud.frequency.value = 340;
      mud.gain.value = -2.4;
      mud.Q.value = 1.4;
      const pres = ctx.createBiquadFilter();
      pres.type = "peaking";
      pres.frequency.value = 3200;
      pres.gain.value = slot.p1;
      pres.Q.value = 1.1;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = slot.p2;
      comp.ratio.value = 3.2;
      const outG = ctx.createGain();
      outG.gain.value = dbToLin(slot.p3);
      hpf.connect(mud); mud.connect(pres); pres.connect(comp); comp.connect(outG);
      wire(hpf, outG);
      break;
    }
    case "master_strip": {
      const hpf = ctx.createBiquadFilter();
      hpf.type = "highpass";
      hpf.frequency.value = 26;
      const air = ctx.createBiquadFilter();
      air.type = "highshelf";
      air.frequency.value = 12000;
      air.gain.value = slot.p2;
      const push = ctx.createGain();
      push.gain.value = dbToLin(slot.p1);
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = slot.p3;
      lim.ratio.value = 20;
      lim.attack.value = 0.001;
      lim.release.value = 0.08;
      hpf.connect(air); air.connect(push); push.connect(lim);
      wire(hpf, lim);
      break;
    }
  }

  return { input, output };
}

/**
 * Connects an ordered REAPER/FL-style serial plugin chain from `source` to `destination`.
 * Returns a `dispose()` function that stops all LFO oscillators and disconnects nodes cleanly.
 */
export function connectPluginChain(
  ctx: BaseAudioContext,
  source: AudioNode,
  destination: AudioNode,
  slots: readonly PluginChainSlot[],
  chainBypass = false
): { dispose: () => void } {
  const cleanup: Array<() => void> = [];
  if (chainBypass || slots.length === 0) {
    source.connect(destination);
    return {
      dispose: () => {
        try { source.disconnect(destination); } catch { /* ignore */ }
      }
    };
  }

  const built: Array<{ input: AudioNode; output: AudioNode }> = [];
  for (const slot of slots) {
    const def = PLUGIN_BY_ID.get(slot.pluginId);
    if (!def) continue;
    built.push(buildSinglePluginNode(ctx, def, slot, cleanup));
  }

  if (built.length === 0) {
    source.connect(destination);
    return {
      dispose: () => {
        try { source.disconnect(destination); } catch { /* ignore */ }
      }
    };
  }

  source.connect(built[0].input);
  for (let i = 0; i < built.length - 1; i++) {
    built[i].output.connect(built[i + 1].input);
  }
  built[built.length - 1].output.connect(destination);

  return {
    dispose: () => {
      for (const fn of cleanup) fn();
      for (const node of built) {
        try { node.input.disconnect(); } catch { /* ignore */ }
        try { node.output.disconnect(); } catch { /* ignore */ }
      }
      try { source.disconnect(built[0].input); } catch { /* ignore */ }
    }
  };
}
