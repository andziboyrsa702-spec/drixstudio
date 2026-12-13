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
