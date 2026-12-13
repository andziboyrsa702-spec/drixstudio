# Native audio engine phase 2: validation and graph architecture

## Current verified state

- The Windows GitHub Actions workflow compiled the WASAPI native executable on the PR #29 merge ref.
- This is a compile check only. It does not prove a device can be opened on a real machine.
- No physical audio interface, ASIO driver, analog loopback, or round-trip latency measurement has been tested by CI.
- The native process currently routes physical input channels directly to physical output channels. It is not yet a DAW mixer graph.
- The Web Audio DAW and the native RtAudio process do not yet share a sample-accurate audio data plane.

## Hardware acceptance procedure (Windows)

Run this only on a Windows system with an interface and its manufacturer driver installed.

1. Build the WASAPI target from `desktop/` with `npm run build:audio-engine:win`.
2. Launch DRIX STUDIO Desktop, open Audio Studio, start the native engine, and refresh the device list.
3. Select the interface explicitly. Start with a conservative buffer (512 frames) and a supported sample rate (normally 48 kHz if the device reports it).
4. Begin with output monitoring muted or at a low level. Connect a known line-level test source to one interface input; do not connect an output directly to a microphone input. If a physical loopback cable is used, use the interface manufacturer's line-level guidance and keep the output level low.
5. Open a duplex stream with one input and one output channel. Confirm that the negotiated sample rate and buffer are reported and that callback count increases.
6. Apply a single input-to-output route at unity gain. Increase monitoring gradually while checking for feedback, clipping, and unexpected noise.
7. Run for at least five minutes. Record callback overruns, input overflows, and output underflows before and after the run.
8. Repeat at 256 and 128 frames only if the interface remains stable. Stop if the stream becomes unstable or produces unexpected loud output.
9. For round-trip latency, use a proper line-level physical loopback and an impulse/correlation measurement. Do not treat the driver's reported latency as a measured round-trip result.
10. Repeat separately for WASAPI and ASIO after an ASIO-enabled build is available and its distribution/licensing requirements have been reviewed.

Record: Windows version, interface and driver version, API, sample rate, buffer frames, channel mapping, driver-reported latency, measured round-trip latency (if measured), run duration, and xrun/overrun deltas.

## Required engine architecture before feature claims

### 1. Shared native audio data plane

The browser DAW currently renders through Web Audio while RtAudio owns a separate physical stream. Shared routing cannot be sample-accurate while the only bridge is JSON control IPC. Introduce a versioned, bounded, lock-free shared-memory transport with preallocated planar float buffers, sequence counters, explicit sample-rate/channel metadata, and underrun/overrun telemetry. JSON remains control-plane only. The protocol needs lifecycle, crash recovery, format negotiation, and bounded backpressure tests.

### 2. Mixer graph and independent cue mixes

Build an immutable or double-buffered graph snapshot consumed by the audio callback. Nodes: track inputs, channel strips, group buses, main bus, and multiple cue buses. Each channel needs independent pre/post-fader sends, mute/solo semantics, pan, gain, and per-bus routing. Graph edits are prepared on the control thread and swapped at a callback boundary; no locks, allocations, or blocking calls in the callback. Add offline deterministic graph tests before connecting hardware.

### 3. External hardware inserts

Represent an insert as a send/return pair with explicit physical I/O mapping, bypass, wet/dry, and measured round-trip delay. Compensation must use a bounded delay line and be configured from a calibration measurement; never infer it from the driver's reported stream latency. Detect invalid or conflicting channel mappings and prevent accidental feedback loops in the graph.

### 4. VST3 hosting

Use the official Steinberg VST 3.8 SDK and retain its MIT license and required copyright notices. Implement plug-in scanning in a separate worker process, architecture/bitness checks, safe metadata extraction, component/controller lifecycle, bus negotiation, parameter queues, state persistence, and a processing sandbox boundary. Plug-in processing must be preallocated and bounded; plug-in UI must not run on the audio callback thread. Add the SDK's validator and a small known test plug-in to CI before exposing arbitrary third-party plug-ins in the UI.

### 5. Shared DAW/live routing

Move DAW track audio and live inputs onto the same native graph through the shared data plane. Keep the current Web Audio path as a fallback until native playback, recording, transport synchronization, and graph state restoration pass parity tests.

## Definition of done

A feature is not marked complete until its control protocol, DSP behavior, failure handling, UI state, automated tests, Windows build, and relevant hardware tests all pass. CI compilation alone is not hardware validation.
