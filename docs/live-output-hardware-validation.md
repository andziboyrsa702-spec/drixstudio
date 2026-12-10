# DRIX STUDIO Live Output — Hardware Validation Plan

Status: implementation checklist plus opt-in native SDK smoke workflow. No physical receiver/ingest hardware validation is claimed.

## Required test equipment

- Windows x64, macOS (Apple Silicon and/or Intel), and Linux x64 hosts for platform-specific NDI builds.
- Official NDI SDK and matching runtime for each host.
- A second device on the same LAN running an NDI receiver/monitor.
- A valid RTMP/RTMPS test destination or a controlled local ingest server.
- A camera, microphone, and a second audio input for stereo/mix verification.
- A stable wired network plus a separate constrained-network scenario.

## NDI validation

The repository now includes an opt-in GitHub Actions workflow at `.github/workflows/ndi-hardware.yml`. It requires self-hosted runners labelled `ndi-windows`, `ndi-macos`, or `ndi-linux`, with the official SDK/runtime installed and `NDI_SDK_DIR` configured. Dispatch the workflow for one target to compile the native sender and verify that the NDI runtime initializes. This smoke test does **not** prove that a second physical receiver sees video/audio; complete the receiver checklist below before calling the feature hardware-validated.


For each supported operating system:

1. Build the native helper using the official SDK for that OS and architecture.
2. Place only the runtime libraries permitted by the SDK license beside the helper.
3. Package the desktop app for that OS.
4. Start an NDI source with a unique source name and verify it appears on a second LAN device.
5. Confirm Program video is 1280×720 and inspect motion smoothness, color channels, aspect ratio and latency.
6. Confirm left/right audio, channel gain, pan, master mute and master level are reflected in the received NDI audio.
7. Run a sustained session and inspect CPU, memory, audio continuity and receiver stability.
8. Stop output and confirm the source disappears and the helper exits.

Acceptance: source discovery, stable video, correct stereo mix, no persistent audio/video drift, clean stop/restart, and no unbounded memory or pipe growth.

## Automated RTMP ingest smoke

The CI workflow runs `scripts/ci/rtmp-ingest-smoke.sh` against a temporary local RTMP ingest container. It sends two fresh synthetic A/V publishing sessions, restarting the ingest container between them, and verifies the server accepts a publish after restart. The pure retry/backoff policy is also covered by unit tests.

This validates FFmpeg-to-ingest connectivity and server restart acceptance; it does **not** simulate the DRIX Desktop bridge's reconnect callback or prove recovery on an external network. Complete the device/network test below for that release claim.

## RTMP validation

1. Publish to a controlled RTMP/RTMPS ingest endpoint.
2. Confirm the server receives both Program video and the post-master audio mix.
3. Record the egress bitrate, encoded-frame count, estimated frame shortfall and dropped input chunks shown in Live Studio.
4. Interrupt network connectivity and confirm the publisher transitions to disconnected/reconnecting.
5. Restore connectivity and confirm exponential-backoff recovery starts a fresh MediaRecorder/WebM session and FFmpeg process.
6. Repeat with an invalid key, rejected destination, server restart and sustained network congestion.
7. Manually stop during a retry delay and confirm no further retry starts.

Acceptance: clear connection states, bounded retry attempts, fresh stream initialization on every retry, no duplicate FFmpeg processes, and understandable failure diagnostics.

## Metrics interpretation

- **FFmpeg egress kbps** is estimated from FFmpeg's output-size progress reports over the reporting interval.
- **Encoded frames** is the cumulative FFmpeg output frame count.
- **Estimated frame shortfall** compares elapsed-time 30 fps expectation with FFmpeg's encoded frame count. It is an estimate, not a packet-level network-loss counter.
- **Dropped input chunks** counts WebM chunks discarded by the desktop bridge under queue pressure or when the publisher is unavailable. It is not identical to dropped video frames.

## Release gate

Do not describe NDI or RTMP as hardware-validated until this matrix has been completed on the target operating systems, with the SDK/runtime versions, receiver/ingest software, OS build, and results recorded.
