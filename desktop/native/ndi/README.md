# DRIX STUDIO NDI® sender bridge (Windows x64)

This helper sends Live Studio Program video and the shared post-master stereo audio mix as one NDI High Bandwidth source.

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

- Video: Program canvas, RGBA frames converted to BGRA in the helper, 1280×720 at up to 15 fps.
- Audio: post-master stereo broadcast mix, 32-bit float PCM at the active Web Audio sample rate, forwarded in 1024-sample blocks.
- Transport: typed binary packets over the helper's standard input; the native process converts interleaved PCM to NDI's planar float format.
- Timing: video and audio use NDI synthesized timecodes; video is the sender clock and audio is submitted from the same input thread.
- Platform: Windows x64 only.
- The source is advertised only while the desktop sender process is running.

The helper uses the official NDI send API and synchronous frame submission so each input buffer can be released safely after its send call returns. The audio tap is taken from the post-master MediaStream destination, so channel gain, pan, master level, mute, and master dynamics are reflected in the NDI feed.

The desktop bridge expects a 24-byte little-endian packet header followed by its payload. Packet type 1 carries RGBA video; packet type 2 carries interleaved stereo float audio. Both packet types are length-validated before they reach the NDI SDK.
