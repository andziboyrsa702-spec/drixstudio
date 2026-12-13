# DRIX Studio audio engineering phases 1–3

## Scope and truth boundary
This increment introduces offline read-only signal analysis and local session-memory snapshots. It does not claim a complete sample-accurate native graph, hardware cue sends, external insert compensation, VST3 hosting, calibrated room correction, or speaker/headphone emulation.

## Phase 1 — Native engine foundation
Required dependency order:
1. Versioned shared-memory audio transport with preallocated planar float buffers, sequence counters, bounded backpressure and crash recovery.
2. Immutable/double-buffered graph snapshots. The control thread prepares edits; the callback swaps snapshots without locks or allocations.
3. Track/channel-strip, group, main and independent cue buses with pre/post sends and mute/solo semantics.
4. External hardware insert nodes with explicit physical maps, loop prevention and measured loopback delay compensation.
5. Shared DAW/live routing through the same graph; retain Web Audio fallback until parity tests pass.
6. VST3 host with isolated scanner, SDK integration, bus negotiation, parameter/state handling, bounded processing and plug-in failure isolation.

## Phase 2 — Audio intelligence (first increment)
The Audio Intelligence module computes deterministic read-only fingerprints from decoded AudioBuffers: peak/RMS dBFS, crest factor, DC offset, near-silence ratio, sampled full-scale points, approximate spectral centroid, low/mid/high energy, stereo correlation and a compact repeatable fingerprint. Threshold-based diagnostic notes are screening hints only; no automatic gain or processing is applied.

Limitations: spectral probes are a lightweight estimator, not a standards-compliant FFT/RTA; the clip counter counts sampled points, not reconstructed inter-sample true peaks; no automatic mastering decisions are made.

## Phase 3 — Studio intelligence (first increment)
- Session Memory stores local snapshots of track fingerprints and headline metrics and compares a later session by track name.
- Audio Twin presents a conceptual signal path and explicitly labels the missing native graph integration.
- Mix Translation Screen exposes headroom, spectral distribution and mono-correlation checks without claiming room/speaker emulation.

Next: Room Intelligence requires calibrated measurements, a known test signal and microphone calibration; Hardware Intelligence needs persistent device/port identities and user-confirmed maps; full Audio Twin must read actual native graph snapshots; Mix Translation Lab needs calibrated target profiles and validated playback chains.

## Validation
Run npm run typecheck, npm test and npm run lint from the repository root. Validate native audio separately on Windows with a physical interface. Measure hardware loopback latency; do not treat driver-reported latency as round-trip measurement.
