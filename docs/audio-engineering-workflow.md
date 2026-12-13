# DRIX STUDIO — Audio Engineering Workflow Audit

This document records the operational audio path currently present on `main`. It distinguishes live playback, offline rendering and native hardware I/O so that a UI control is not mistaken for a fully connected engine feature.

## Working software workflow

### Track ingest and editing
- Local audio files are decoded through the browser's Web Audio decoder. Actual codec support depends on the installed browser/Electron Chromium build and the input container/codec.
- Tracks hold decoded PCM buffers and expose trim, split, move/offset, fades, clip gain, mute/solo, pan, mono handling and track grouping.
- Local imports are preserved in IndexedDB (original file bytes); microphone takes are preserved as 24-bit PCM WAV. Workspace metadata restores those local tracks after navigation/reload when browser storage remains available.
- Playback and seek rebuild the scheduled buffer-source graph at the selected timeline position.
- Track-level channel inserts and FX racks are separate from the master processing graph.

### Mixer and routing
- Tracks route to Master or the Vocals, Dialogue, Music and SFX group buses.
- Group levels/mutes, per-track pre/post delay and reverb sends, auxiliary returns and sidechain ducking are represented in the live and offline software graphs.
- The Live Input Console is a separate browser-captured hardware-input mixer; it is not a replacement for the DAW's multitrack file playback graph.
- Audio Studio can select a browser/Chromium output device when the runtime exposes `AudioContext.setSinkId`; otherwise playback uses the system default output.

### Live processing
- Channel EQ and compressor inserts use Web Audio filter/compressor nodes.
- The master processing graph includes the six-band EQ, dynamics, reorderable FX rack, modulation routes, master glue compressor and master gain.
- A dedicated AudioWorklet now applies linked-stereo dynamic EQ, envelope-following transient shaping, dynamic de-essing and an expander gate to the live master signal when enabled.
- The live master limiter is a 5 ms lookahead sample-peak limiter in AudioWorklet. It is not advertised as a true-peak limiter; inter-sample peak compliance is checked by the offline mastering path.
- Sidechain detector updates and track automation scheduling still have main-thread/Web Audio scheduling limits; this is not yet a sample-accurate automation engine.

### Recording
- Microphone recording now captures Float32 PCM blocks in an AudioWorklet rather than relying on lossy MediaRecorder WebM/Opus output.
- Captured audio is assembled into a stereo 24-bit PCM WAV and decoded into a new DAW track.
- Browser permission, input selection and actual device channel count remain controlled by the browser/operating system.

### Offline rendering and mastering
- Full-mix and single-track WAV rendering use OfflineAudioContext and the software processing graph.
- Export options include 44.1, 48 and 96 kHz, 16-bit PCM, 24-bit PCM and 32-bit float WAV.
- Dynamic EQ and transient shaping are applied to rendered PCM. The transient slot's wet and parallel blend are respected.
- Track automation is scheduled relative to each track's timeline offset; the offline renderer no longer treats every track's automation as if its clip began at time zero.
- When mastering limiting is enabled, the offline path applies loudness normalization and a true-peak-aware PCM ceiling stage.
- Freeze/bounce now renders the selected track's own channel inserts and track FX. It deliberately leaves mixer gain, pan and master-bus processing live.

## Native hardware boundary

The C++/RtAudio engine currently provides a Windows WASAPI physical-input/output stream, input-to-output routing, channel gain/mute, monitor controls, cue-output controls and callback/clock telemetry. The desktop bridge can manage that engine.

**The DAW's file-backed multitrack playback is still rendered through Web Audio in Chromium. It is not yet routed as PCM through the C++ native engine.** Therefore:
- Native WASAPI stream compilation is not proof that DAW playback is using the native engine.
- ASIO is not validated or enabled as a production path.
- Real interface loopback, round-trip latency, multichannel cue playback and long-session stability still require testing on physical hardware.
- VST3 plug-in scanning/loading and hosted plug-in audio processing are not complete.

## Validation added in this pass

- AudioWorklet regression tests cover linked dynamic EQ, transient envelope shaping, sibilance-selective de-essing, below-threshold gate attenuation, lookahead limiter ceiling/delay and silent PCM capture output.
- Existing TypeScript, lint, DSP tests and packaging checks remain in CI.
- Browser microphone permission, real speakers/headphones, audio interfaces and driver behavior cannot be certified by GitHub CI; they require an on-device acceptance run.
