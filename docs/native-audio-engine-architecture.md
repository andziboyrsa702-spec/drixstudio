# DRIX STUDIO native audio engine — integration contract

## Goal

Move device I/O and real-time routing out of Chromium Web Audio and into a native, callback-driven engine owned by the Electron main process. The existing Web Audio console remains the compatibility/fallback path. The native engine must be an optional capability until its binary and required SDKs are installed.

## Eight workstreams and acceptance criteria

1. **Windows ASIO** — build the Windows backend against the official ASIO SDK and enumerate ASIO devices separately from WASAPI. Never label WASAPI as ASIO. The ASIO SDK and any driver are installed by the end user; do not redistribute vendor drivers.
2. **Independent hardware inputs** — enumerate physical input channel counts and allow each console strip to select a device plus a physical channel index. Reject unavailable channel indices and show the selected device/channel in the UI.
3. **Physical outputs** — enumerate output channel counts and map Main L/R, Groups and Cue outputs to explicit physical channel pairs. Validate channel bounds before opening the stream.
4. **Low latency** — expose sample rate and callback buffer size, report the actual negotiated values, and measure callback overruns. Never promise a fixed latency; driver, interface and buffer settings determine it.
5. **Headphone/cue mixes** — provide at least two independent stereo cue buses with per-input sends, pre/post-fader mode, independent master level and output-pair assignment.
6. **External hardware inserts** — model an insert as a physical send pair and return pair, with explicit enable/bypass and measured round-trip latency. Do not silently loop an insert through the main output.
7. **Shared DAW/live routing** — define one canonical routing graph and session representation. DAW tracks, live inputs, groups, aux returns and master must target the same bus IDs; avoid duplicating the live console's private buses.
8. **Native plugin hosting** — host VST3 processors in the native audio callback using the official VST3 hosting interfaces. Scan only user-selected plugin folders, validate plugin architecture, isolate crashes where possible, and persist plugin state with the session. Do not load arbitrary plugin binaries in the renderer.

## Proposed implementation stack

- Native C++17 engine process, isolated from the renderer.
- RtAudio device I/O layer, built with its ASIO backend enabled for Windows and with WASAPI as a fallback. The ASIO SDK is a local build prerequisite.
- Steinberg VST3 SDK host adapter, supplied locally by the developer under its SDK terms. No SDK binaries or vendor driver binaries are committed.
- JSON-lines control protocol over stdin/stdout; audio samples never travel over IPC. The audio callback owns all real-time buffers.
- Electron main process starts/stops the engine and forwards typed status/events. Renderer receives only a narrow, validated API through preload.

## Current code status

- The Electron-side process bridge, typed preload API, command allowlist and fallback tests are added in this milestone.
- The native engine executable, ASIO backend, physical I/O callback, cue mixer, insert delay compensation, shared routing graph and VST3 host are **not yet implemented by this bridge alone**.
- The native engine must not report `ready` until it has initialized its device backend and real-time callback.
- A missing native binary must return a clear capability-unavailable result and leave the existing Web Audio console usable.
- Hardware tests require a Windows machine, an ASIO-capable interface and its vendor driver. Plugin-host tests additionally require redistributable test plugins and the local VST3 SDK.

## JSON-lines protocol

Requests: `{"id":1,"command":"list-devices","args":{}}\n`

Responses: `{"id":1,"ok":true,"devices":[]}\n`

Startup event: `{"type":"ready","message":"..."}\n`

Status event: `{"type":"status","status":"...","message":"..."}\n`

Supported commands are versioned by the native engine. The bridge rejects no command on behalf of the engine; the native process must validate every command and all device/channel indices.
