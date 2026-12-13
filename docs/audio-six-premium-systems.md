# DRIX six premium audio systems — implementation and boundaries

This branch extends existing DRIX audio systems instead of replacing them. Existing six-band parametric EQ, draggable EQ response, live RTA, phase-correlation telemetry, stereo width, HRTF spatial effects, reorderable FX rack, physical input/output routing and the native monitor output remain in place.

## 1. Dynamic EQ Matrix

- Reuses the existing six-band EQ and live RTA.
- Adds live local spectral-peak candidates, clearly labelled as candidates rather than confirmed room resonances.
- Adds linked-stereo band-pass detection with attack/release smoothing and bounded downward gain reduction.
- Dynamic processing is applied to enabled bell bands during WAV rendering. The existing static EQ remains part of live playback; this dynamic stage is not yet a live AudioWorklet insert.

## 2. Intelligent Transient Designer

- Promotes the already-declared `transient` FX type into the master FX rack.
- Implements linked-stereo fast peak and slower body envelopes, with separate attack and sustain gain controls.
- Applies the envelope-following processor during WAV rendering and honours the rack wet/dry mix.
- The current transient processor is an offline render stage, not a real-time playback insert.

## 3. FX Modulation Matrix

- Adds an actual Web Audio graph modulation route from an LFO, a one-shot envelope, or the pre-rack audio signal.
- Supports exposed targets for mix, rate, depth, delay time and feedback, depending on the selected enabled effect.
- The current UI exposes one modulation route at a time. It is not yet a multi-lane modulation sequencer or a modulation system for arbitrary third-party plugin parameters.

## 4. 3D Stereo Field

- Adds a live Mid/Side projection using current left/right analyser samples.
- Displays phase correlation and mono-versus-stereo RMS compatibility.
- The display is an audio image projection, not a calibrated acoustic room-position estimator or surround renderer.

## 5. Modular FX Designer

- Keeps the existing ordered rack and adds per-slot serial or parallel processing.
- Parallel mode blends the processed branch with the pre-slot signal before the next rack stage.
- Adds a visible signal-flow overview and per-slot parallel blend.
- This is a structured rack graph, not yet a freeform patch-cable canvas with arbitrary node ports or cross-rack feedback loops.

## 6. Native Cue Matrix

- Builds on the existing native physical input-to-output gain matrix.
- Adds independent per-output gain and mute controls for stereo cue output pairs.
- Outputs beyond the main 1/2 pair are isolated from the main monitor fader/pan/mute, so separate physical pairs can retain independent cue levels.
- The UI configures source-to-output sends using the existing route matrix and applies pair-level gain/mute through the native C++ callback.
- This is currently a physical-input cue foundation. DAW file PCM is not yet routed through the native graph; remote network audio transport and per-musician saved cue scenes are not included.

## Validation boundaries

- DSP unit tests cover dynamic-EQ selectivity, transient envelope response, and FX modulation graph construction.
- CI must still confirm TypeScript, lint, test, Next.js build and native Windows compilation on this branch.
- Graph-construction tests do not prove audible quality. Listening tests, mono compatibility checks, CPU profiling, and physical-interface loopback tests remain required.
- No physical interface has been tested by this code change; output availability and routing depend on the connected device and selected stream channel count.
