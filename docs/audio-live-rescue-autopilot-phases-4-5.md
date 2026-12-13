# DRIX Studio phases 4–5: Live Production and Automation

## Implemented in this increment

### DRIX Live Rescue
The browser live-input console now monitors connected input channels and surfaces:
- Sample-peak readings within approximately 0.2 dB of full scale.
- Sustained near-silence after roughly two seconds of very low input.
- Device-track termination through the existing disconnect lifecycle.

Alerts are informational. The console does not automatically change analogue preamp gain, mute channels, reroute signals, select another device or switch to a backup source. The browser API cannot reliably diagnose feedback, hardware clock faults or physical cable failure from peak level alone.

### DRIX Audio Autopilot
Audio Studio now proposes a conservative DAW track-fader adjustment using the sampled audio peak and current track fader level, aiming toward a -6 dBFS sampled peak. The user must explicitly approve the adjustment. It changes the track fader only; it does not rewrite source audio or insert processors.

This is not LUFS normalization, true-peak limiting, automatic mixing or a mastering preset. Silent tracks are not offered a gain proposal; suggestions are capped to a bounded range.

## Remaining phase 4 work
- Broadcast Continuity event log with timestamps and operator acknowledgement.
- Approved backup-source workflow and rehearsed failover, not automatic surprise switching.
- Independent monitor mixes, remote operator permissions and verified multi-output hardware routing.
- Hardware clock, device loss and output loopback telemetry from the native engine.

## Remaining phase 5 work
- Cross-session learning with explicit project/user consent and schema-versioned snapshots.
- Signal-path-aware Autopilot plans covering routing, processing and plugin parameters, all previewed before approval.
- Plugin substitution based on actual VST3 metadata and compatibility tests; never silently replace a plugin.
- Diagnostic confidence, evidence and reversible action history.
- Native graph integration so recommendations use actual live/DAW routing rather than browser-only observations.

## Safety and validation boundaries
No automatic muting, gain changes, failover, routing edits or plugin replacement are performed. A live production system must fail visibly and preserve operator control. Run typecheck, lint, tests and production build; then validate live-input alert timing and real interface disconnect/reconnect behavior on supported hardware.
