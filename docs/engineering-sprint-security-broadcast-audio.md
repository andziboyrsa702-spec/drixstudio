# Engineering sprint: security, broadcast recovery and audio workflow

## Desktop security hardening

- Electron media, display-capture, fullscreen and clipboard permissions are granted only to the configured DRIX Studio origin.
- The preload IPC bridge is exposed only when the renderer origin matches the configured application origin.
- Main-frame navigation is restricted to the application origin and the configured Supabase project / known Google and Microsoft authentication hosts.
- External links are opened outside the privileged renderer and limited to credential-free HTTP(S) URLs.
- Display capture requests are checked against the requesting frame origin.
- The hosted camera proxy additionally blocks the special-purpose IPv4 ranges added in this sprint, and its regression tests cover those ranges.

This is targeted hardening, not a claim that the entire application has completed a formal security audit. Authentication/RLS policies, every API route, IPC payload validation and production deployment configuration still require a full review.

## Broadcast recovery

- Multi-destination RTMP publishers retry unexpected process exits up to four times, with 1, 2, 4 and 8 second backoff.
- Intentional stops and clean exits do not retry.
- A bounded WebM replay cache keeps the initial stream header plus a short recent-media window, capped at 8 MB of recent chunks, so a restarted publisher can attempt to re-establish a decodable input stream.
- Destination state reports reconnecting, publishing, backpressure, transport errors and final failure independently.
- A destination that exhausts retries is marked failed without automatically stopping other destinations.

The replay cache is best-effort: MediaRecorder chunk boundaries and keyframe placement vary by browser. Validate reconnect behavior against real RTMP ingest servers and confirm A/V continuity before using it for a critical programme. This sprint does not implement encode-once fan-out; each destination still has its own FFmpeg encoder.

## Audio engineering

- Volume and pan automation now have editable visual lanes. Clicking the graph adds or replaces a point; selecting a point removes it. Existing playback scheduling and offline WAV automation remain in place.
- Channel mixer sidechain ducking selects another track as the external detector. Detector RMS controls a smoothed gain stage on the destination channel, with adjustable amount, threshold, attack and release.
- Sidechain settings are stored in the local Audio Studio workspace.

Sidechain ducking currently runs during live Audio Studio playback. Offline WAV rendering and project interchange do not yet render the sidechain relationship. The detector uses the source channel's pre-duck meter signal; confirm thresholds and timing with real programme material.

## Validation still required

- CI: TypeScript, lint, unit tests, Next.js production build, render-worker typecheck and FFmpeg worker container build.
- Desktop acceptance: confirm camera/microphone/screen capture permissions from the trusted app origin and rejection from untrusted pages; test OAuth redirects and callback behavior.
- RTMP acceptance: one/two/three destinations, deliberate disconnect/recovery, destination isolation, replay continuity, stream-key secrecy and long-duration CPU/network load.
- Audio acceptance: automation edit/undo/save/restore/playback/export; sidechain attack/release/threshold behavior, latency and CPU impact; verify no unintended routing or clipping.
- NDI acceptance remains a separate physical-device test across supported operating systems.
