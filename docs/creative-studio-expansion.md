# DRIX Creative Studio Expansion

This slice adds a dedicated Sound Design Lab on top of the existing Audio Studio and the six-system audio branch.

## Added in this slice

### Polyphonic software instrument
- Two detuned oscillators per note voice with selectable sine, triangle, square and sawtooth waveforms.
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

## Existing systems reused, not duplicated
- Existing Audio Studio FX rack, EQ, dynamics, channel automation, sidechain and WAV export.
- Existing Dynamic EQ, Transient Designer, modulation routing and serial/parallel FX work on the audio PR stack.
- Existing video editor timeline, transforms, chroma key, colour controls, captions, markers, audio clips, SFX generation and FFmpeg render queue.
- Existing media library, project persistence and template infrastructure.

## Deliberate boundaries
- The new synth is a browser/Web Audio instrument, not a native C++ instrument and not a VST instrument.
- It does not yet provide sample import, multisample mapping, wavetable editing, FM operator routing, patch serialization, MIDI file recording or external MIDI hardware support.
- Visualizer recording produces WebM. MP4 delivery remains the responsibility of the existing render pipeline.
- The visualizer is a real-time canvas renderer, not a replacement for a full GPU compositor or the existing video timeline.
- The current visualizer records the synth output; it is not yet a general-purpose visualizer for arbitrary imported audio tracks.
- Real-time behaviour depends on the browser audio device and the user's machine. Hardware/ASIO performance is not claimed.

## Integration and acceptance
- The route is authenticated through the existing studio user gate.
- The navigation entry is additive.
- Validate typecheck, lint, unit tests and production build in CI.
- Test pointer/touch keyboard interaction, keyboard note mapping, audio context resume, recording and WebM playback in supported desktop browsers.
