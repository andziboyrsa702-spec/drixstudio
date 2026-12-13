# DRIX SONIC LAB — Native Graph & Spectral Orbit

## New effect: Spectral Orbit Engine
A three-band HRTF motion processor splits the source into low, mid and high regions. Each region follows an independent elliptical orbit with separate modulation rate, phase, distance and depth. This creates moving frequency layers rather than moving the whole stereo image as one object. It is implemented in the shared buildFxChain path, so the same DSP path is available to live AudioContext and OfflineAudioContext rendering.

## Sonic Field 3D
The Audio Studio visualizer computes a logarithmic frequency profile with Goertzel analysis, then draws a perspective spectral terrain mesh with animated camera rotation, depth grid and energy peaks. It is a rendered 2D canvas projection of a 3D field, not a WebGL scene or calibrated analyzer.

## Shared native graph controls
The C++ callback now exposes physical-input gain/mute nodes and a monitor-output node. The remote musician's approved gain/pan/mute command updates both the local Web Audio monitor and the native monitor-output node when the desktop engine is running. Signal Path Autopilot can explicitly map a DAW analysis row to a physical input channel and apply the approved gain/mute to that native input node.

Important boundary: DAW file PCM is not yet transported into the C++ engine. The native input nodes control physical capture channels already opened in the native stream; this milestone is a shared native control graph, not yet a unified PCM graph for every DAW source, VST3 insert, and hardware I/O path. Independent cue-bus outputs and network audio transport remain future native graph work.

## Transport seek correction
Timeline seeking during playback now stops and rebuilds one-shot Web Audio buffer sources at the requested playhead, then resumes playback from that offset. The video editor also seeks every music lane in its own clip-local time domain instead of assigning the sequence's absolute time to the primary music element.

## Acceptance tests still required
- Run TypeScript, lint, unit tests, Next.js build, and Windows C++ build in CI.
- Listen to Spectral Orbit at low mix levels and verify mono compatibility, HRTF headphone rendering and CPU use.
- Verify remote musician monitor commands against a running native desktop stream and confirm the local browser fallback.
- Test seek while playing across multiple tracks, gaps, loop mode and clip offsets.
- Physical interface loopback, disconnect/reconnect and multi-device clock acceptance still require real hardware.


## Premium FX Innovation Suite

- Add **Pitch Motion Vibrato**, implemented as a modulated delay with independently exposed rate, pitch depth and wet/dry controls.
- Add **Micro Pitch Dimension**, implemented as two counter-modulated delay voices with opposing modulation, separate stereo panning and wet/dry blend.
- Add effect-specific visual panels for both effects, with clear signal-path descriptions and distinct pitch-motion graphics.
- Expose the secondary parameter for supported FX rather than leaving DSP controls inaccessible. Labels describe the function per effect (feedback, damping, modulation depth, pitch depth, detune amount, and spatial depth).
- Add unit coverage for bounded pitch-motion settings and for construction/start timing of both Web Audio node graphs.

### Validation boundaries

The tests validate parameter bounds and that the graph nodes and LFOs are created and started at the requested context time. They do not replace listening tests, frequency-response measurement, mono-compatibility checks, CPU profiling, or testing on physical audio interfaces. The FX visual panels are explanatory parameter-driven graphics; they are not claimed to be calibrated live measurements of each individual effect's output.

### Competitive capability audit (current code review)

- **Present in the current DRIX code:** six-band parametric EQ and filter slopes, real-time RTA and EQ response drawing, stereo vectorscope/phase correlation, peak/RMS/LUFS/true-peak analysis, single- and three-band dynamics, gate/de-esser/hum and plosive processing, track sidechain ducking, reorderable browser FX rack, offline WAV processing/export, native WASAPI audio I/O foundation, and the new pitch-motion FX.
- **Partially present:** monitor mixing and native input controls are not yet independent per-musician hardware cue buses; automation exists but does not yet provide REAPER-level parameter modulation for arbitrary hosted plugins; the current 3D field is a canvas projection rather than a calibrated WebGL analyzer; the current convolution-labelled effect generates an impulse response rather than offering a user-managed IR library.
- **Not yet present / not verified:** a unified low-latency DAW PCM graph through the C++ engine, production VST3 scanning/loading/state migration, a complete native plugin sandbox, gapless remote network audio transport, independent native cue outputs per musician, full hardware preamp/phantom control, and complete mixer scene/snapshot recall across physical devices.

The competitor comparison is capability-oriented, not a claim that DRIX is already equivalent to X AIR, FL Studio or REAPER. The next major engineering milestones remain the shared native PCM graph, real plugin hosting, independent cue buses, and deep FX parameter automation.
