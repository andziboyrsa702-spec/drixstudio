# Live Production Engine · Phases 1–3

This upgrade extends the existing Live Studio rather than replacing its camera ingest, dual-bus switcher, audio mixer, RTMP publisher, NDI helper or scene presets.

## Phase 1 — Broadcast engine foundation
- Explicit, validated encoder profiles: 720p30, 1080p30 and 1080p60.
- Program canvas raster follows the selected profile; camera capture requests up to 1080p where the hardware supports it. The browser may still negotiate a lower source resolution or frame rate. Camera constraints are negotiated when a source connects; reconnect cameras after changing profiles to request the new target.
- Native FFmpeg output scales the Program feed to the selected raster and applies a predictable video bitrate, max rate, buffer, GOP and AAC bitrate.
- The browser compositor remains the current capture source. This is a staged native-engine foundation, not a claim that browser capture has already been replaced by a fully native GPU pipeline.
- 1080p60 requires a capable desktop, source and GPU; the UI does not promise that every camera can supply 60 fps. Encoder profile changes are locked while recording, RTMP or NDI output is active to avoid resetting the live canvas.

## Phase 2 — Production switcher
- Preserve the existing Preview/Program buses, eight scene modes, hotkeys and saved presets.
- Add four continuously refreshed camera source monitors with red Program / green Preview tally and direct CUT / QUEUE actions.
- Add a wipe transition while retaining CUT and AUTO FADE.
- Keep Preview composition separate from Program recording/output.

## Phase 3 — Graphics engine
- Profile presets for newsroom, sports, concert, community and corporate productions.
- Separate graphics Preview and Program states with explicit TAKE GRAPHICS TO PGM / TAKE OFF AIR actions.
- Program-composited lower thirds, channel bug, continuously scrolling ticker and scoreboard.
- Graphics are drawn into the Program canvas before recording/RTMP/NDI capture, so outputs remain consistent.
- Score values and clock are operator-entered; this release does not pretend to be a live sports data feed or an automatically running match clock.

## Validation boundary
The app's CI can validate TypeScript, lint, build and deterministic drawing/configuration helpers. Real camera timing, sustained 1080p60, encoder performance, RTMP provider acceptance, NDI receiver interoperability and long-duration thermal/network behavior still require desktop hardware tests.
