# DRIX STUDIO NDI® sender bridge (Windows x64)

This helper sends Live Studio Program video as an NDI High Bandwidth source.

## Prerequisites

- Windows x64 desktop build.
- CMake 3.20+ and a C++17 compiler.
- Official NDI SDK for software from https://ndi.video/for-developers/ndi-sdk/download/.
- Matching NDI runtime DLLs from that SDK.

Review the SDK license shipped with your download before distributing a build. The SDK license requires product attribution and an ndi.video link near NDI features. Do not bundle NDI Tools. Keep SDK runtime DLLs in the application folder rather than the system PATH. NDI® is a registered trademark of Vizrt NDI AB.

## Build the helper

Open a Developer PowerShell in this directory and set NDI_SDK_DIR to the SDK root:

```powershell
$env:NDI_SDK_DIR = "C:\Program Files\NDI\NDI 6 SDK"
cmake -S . -B build -DNDI_SDK_DIR="$env:NDI_SDK_DIR" -A x64
cmake --build build --config Release
```

The executable is written to desktop/native/bin/DRIX-NDI-Sender.exe. Place the SDK runtime DLLs required by your SDK version beside the helper, following the SDK distribution guide.

## Current transport scope

- Video: Program canvas, RGBA frames converted to BGRA in the helper, 30 fps NDI sender clock.
- Audio: not yet sent over NDI in this first native slice. RTMP continues to carry the shared broadcast audio mix.
- Platform: Windows x64 only.
- The source is advertised only while the desktop sender process is running.

The helper uses the official NDI send API and synchronous frame submission so the input buffer can be released safely after each send call returns.
