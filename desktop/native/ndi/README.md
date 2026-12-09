# DRIX STUDIO NDI® native sender bridge

This helper sends Live Studio Program video and the shared post-master stereo audio mix as one NDI High Bandwidth source.

## Prerequisites

- Windows x64, macOS x64/arm64, or Linux x64 desktop build.
- CMake 3.20+ and a C++17 compiler (Visual Studio, Xcode/Clang, or GCC/Clang).
- Official NDI SDK for software from https://ndi.video/for-developers/ndi-sdk/download/.
- Matching platform runtime libraries from that SDK.

Review the SDK license shipped with your download before distributing a build. The SDK license requires product attribution and an ndi.video link near NDI features. Do not bundle NDI Tools. Keep SDK runtime DLLs in the application folder rather than the system PATH. NDI® is a registered trademark of Vizrt NDI AB.

## Build the helper

Set NDI_SDK_DIR to the official SDK root, then build for the current host platform.

**Windows PowerShell**
```powershell
$env:NDI_SDK_DIR = "C:\Program Files\NDI\NDI 6 SDK"
cmake -S . -B build -DNDI_SDK_DIR="$env:NDI_SDK_DIR" -A x64
cmake --build build --config Release
```

**macOS**
```bash
export NDI_SDK_DIR="/Library/NDI SDK"
cmake -S . -B build -DNDI_SDK_DIR="$NDI_SDK_DIR" -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
```

**Linux x64**
```bash
export NDI_SDK_DIR="/opt/ndi"
cmake -S . -B build -DNDI_SDK_DIR="$NDI_SDK_DIR" -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
```

The helper is written to desktop/native/bin (with .exe on Windows). Copy the matching NDI runtime DLL/dylib/shared objects beside the helper, following the SDK distribution guide. Build on each target operating system; these are native builds, not cross-compilation presets.

The desktop package scripts are `npm run build:ndi:win`, `npm run build:ndi:mac`, and `npm run build:ndi:linux`. Package with `npm run dist:win:ndi`, `npm run dist:mac:ndi`, or `npm run dist:linux:ndi` on the corresponding host.

## Current transport scope

- Video: Program canvas, RGBA frames converted to BGRA in the helper, 1280×720 at up to 15 fps.
- Audio: post-master stereo broadcast mix, 32-bit float PCM at the active Web Audio sample rate, forwarded in 1024-sample blocks.
- Transport: typed binary packets over the helper's standard input; the native process converts interleaved PCM to NDI's planar float format.
- Timing: video and audio use NDI synthesized timecodes; video is the sender clock and audio is submitted from the same input thread.
- Platform targets: Windows x64, macOS x64/arm64, and Linux x64 when built with the matching SDK and runtime.
- The source is advertised only while the desktop sender process is running.

The helper uses the official NDI send API and synchronous frame submission so each input buffer can be released safely after its send call returns. The audio tap is taken from the post-master MediaStream destination, so channel gain, pan, master level, mute, and master dynamics are reflected in the NDI feed.

The desktop bridge expects a 24-byte little-endian packet header followed by its payload. Packet type 1 carries RGBA video; packet type 2 carries interleaved stereo float audio. Both packet types are length-validated before they reach the NDI SDK.
