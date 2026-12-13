# DRIX Creative Studio Expansion

This slice adds a dedicated Sound Design Lab on top of the existing Audio Studio and the six-system audio branch.

## Added in this slice

### Polyphonic software instrument
- Two detuned oscillators per note voice with selectable sine, triangle, square and sawtooth waveforms.
- Four curated starting patches: Warm Pad, Bright Lead, Deep Sub and Glass Pluck.
- Single-sample chromatic sampler: load a browser-decodable audio file, treat it as C4 and transpose it across the performance keyboard.
- Polyphonic keyboard with mouse/touch and computer-keyboard note triggering.
- Per-note amplitude attack/release ramps.
- Shared low-pass filter with resonance.
- LFO modulation of filter detune.
- Waveshaper saturation with 4x oversampling.
- Feedback delay with adjustable time and wet send.
- Live stereo output through Web Audio.

### Audio-reactive visual production
- Live FFT spectrum bars.
- Oscilloscope waveform.
- Radial spectrum display.
- Particle-style frequency display.
- WebM capture combining the visualizer canvas stream and synthesizer audio stream.
- The video editor now composites optional glow/bloom, chromatic colour fringes and tiled film grain during local rendering; the editor preview includes matching lightweight overlays.

## Existing systems reused, not duplicated
- Existing Audio Studio FX rack, EQ, dynamics, channel automation, sidechain and WAV export.
- Existing Dynamic EQ, Transient Designer, modulation routing and serial/parallel FX work on the audio PR stack.
- Existing video editor timeline, transforms, chroma key, colour controls, captions, markers, audio clips, SFX generation and FFmpeg render queue.
- Existing media library, project persistence and template infrastructure.

## Deliberate boundaries
- The new synth is a browser/Web Audio instrument, not a native C++ instrument and not a VST instrument.
- The sampler currently maps one loaded sample to C4 and transposes it; multisample zones, velocity layers, sample-loop editing and patch serialization are not included yet.
- Wavetable editing, FM operator routing, MIDI file recording and external MIDI hardware support are not included yet.
- Visualizer recording produces WebM. MP4 delivery remains the responsibility of the existing render pipeline.
- The visualizer is a real-time canvas renderer, not a replacement for a full GPU compositor or the existing video timeline.
- The editor video effects use a lightweight Canvas 2D bloom, chromatic-fringe and tiled-grain pass; they are not a film-emulation colour-science pipeline.
- The current visualizer records the synth output; it is not yet a general-purpose visualizer for arbitrary imported audio tracks.
- Real-time behaviour depends on the browser audio device and the user's machine. Hardware/ASIO performance is not claimed.

## Integration and acceptance
- The route is authenticated through the existing studio user gate.
- The navigation entry is additive.
- Validate typecheck, lint, unit tests and production build in CI.
- Test pointer/touch keyboard interaction, keyboard note mapping, audio context resume, recording and WebM playback in supported desktop browsers.
