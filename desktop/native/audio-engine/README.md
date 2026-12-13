# DRIX native audio engine (Windows)

This is the first native device-I/O implementation. It is a separate C++ process so audio callbacks never cross Electron IPC.

## Build prerequisites

- Windows 10/11 x64
- Visual Studio 2022 C++ build tools
- CMake 3.24+
- Network access for the pinned RtAudio and nlohmann/json source dependencies
- The audio interface's own Windows driver for hardware testing

## Build

From the repository root:

```powershell
cmake -S desktop/native/audio-engine -B desktop/native/audio-engine/build -A x64 -DDRIX_ENABLE_WASAPI=ON -DDRIX_ENABLE_ASIO=OFF
cmake --build desktop/native/audio-engine/build --config Release
```

The executable is emitted to `desktop/native/audio-engine/bin/DRIX-Audio-Engine.exe`, the path used by the Electron bridge in development.

## ASIO build

RtAudio includes an ASIO backend, but Steinberg's ASIO SDK licensing requirements apply to proprietary host applications. Before distributing an ASIO-enabled proprietary DRIX STUDIO build, the project owner must review and complete the applicable Steinberg agreement. After confirming the licensing path, build with:

```powershell
cmake -S desktop/native/audio-engine -B desktop/native/audio-engine/build-asio -A x64 -DDRIX_ENABLE_WASAPI=ON -DDRIX_ENABLE_ASIO=ON
cmake --build desktop/native/audio-engine/build-asio --config Release
```

Do not bundle audio-interface vendor drivers. Users install the drivers supplied by their interface manufacturer.

## Protocol

The process accepts newline-delimited JSON over stdin and writes newline-delimited JSON responses to stdout. Diagnostics are sent to stderr. Audio samples remain inside the native RtAudio callback; they are never sent through JSON or Electron IPC.

Commands implemented in this first engine increment:

- `list-devices`: enumerate compiled APIs and physical device channel counts.
- `open-stream`: open a real input/output or duplex stream, selecting independent physical device IDs, channel counts and first-channel offsets.
- `close-stream`: stop and close the hardware stream.
- `set-routing`: set an input-to-physical-output channel gain.
- `get-metrics`: report negotiated sample rate/buffer, driver-reported stream latency, callback count, maximum callback duration, overflows, underflows and callback overruns.
- `shutdown`: stop the stream and exit.

The callback uses preallocated fixed routing storage and atomic route gains; it does not allocate memory or acquire locks. The initial routing graph is a simple channel matrix. Cue buses, external inserts, shared DAW graph and VST3 hosting are subsequent increments, not claimed as complete here.

## Important measurement note

The reported RtAudio stream latency is the driver's reported stream latency in frames. It is not a guaranteed end-to-end round-trip latency measurement. A physical loopback test is still required to measure real input-to-output round-trip latency on each interface and buffer configuration.
