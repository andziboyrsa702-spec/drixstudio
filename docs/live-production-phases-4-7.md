# Live Production · Phases 4–7

This release builds on the Phase 1–3 switcher and graphics engine. It adds broadcast-bus processing, a bounded replay buffer, multi-target RTMP publishing, a persistent event calendar, and regression coverage.

## Phase 4 — Broadcast audio and replay

- The shared post-master broadcast bus now has an operator-adjustable compressor threshold and ratio.
- An optional 80 Hz high-pass low-cut filter reduces handling and subsonic rumble before the master compressor.
- The same processed bus feeds the main recording, RTMP outputs and NDI audio.
- Instant Replay captures self-contained 12-second WebM segments from Program video and the processed stereo mix.
- The replay ring retains up to five segments and is capped at 100 MB. Operators can save individual segments as WebM clips.
- Replay segments are held in application memory and are cleared when Live Studio closes. They are not automatically uploaded or included in the main recording.

## Phase 5 — Multi-destination distribution

- Desktop Live Studio can publish the same Program capture to up to three RTMP/RTMPS destinations simultaneously.
- Each destination has its own FFmpeg process, connection state, error reporting and input backpressure handling.
- Stream keys are entered into password fields, kept in component memory and passed only through the desktop IPC bridge. They are not written to the event schedule or persisted by this feature.
- Each output process encodes independently. This isolates destination failures but increases CPU/GPU and network load per destination; operators must test the selected profile with the intended number of outputs before a real programme.
- NDI remains a separate local-network output.
- This phase provides generic RTMP distribution. It does not claim direct OAuth-based live publishing to YouTube, Facebook, Instagram or TikTok. Provider APIs, account eligibility and permissions must be implemented and validated separately.

## Phase 6 — Broadcast event scheduler

- Adds an authenticated event calendar with title, description, production category, start/end date, IANA time zone, and planned destinations.
- Event metadata is stored in `public.live_broadcast_events` with row-level security, per-user ownership policies, bounded JSON fields, and indexes for upcoming events.
- The API validates event fields server-side and never accepts destination stream keys or ingest URLs into the schedule.
- Events can be cancelled or deleted. The calendar is a production planning tool; it does not automatically wake the desktop app, start a local encoder, create a provider-side scheduled broadcast, or send reminders while the app is closed.
- Apply `supabase/migrations/20261212000100_live_broadcast_events.sql` through the project's normal migration deployment process before enabling the calendar in a deployed environment.

## Phase 7 — Reliability and validation

- Adds deterministic tests for event validation, time-zone handling, date ordering, destination count limits, and rejection of insecure cover URLs.
- The desktop fan-out validates destination count, IDs, URL scheme and whitespace before starting child processes.
- Each publisher applies an 8 MB input backpressure ceiling; congested outputs skip chunks rather than allowing an unbounded queue.
- FFmpeg processes are terminated during application shutdown.
- CI still needs to prove TypeScript, lint, unit tests, Next.js build and worker container compatibility.

## Operator validation still required

CI cannot substitute for physical broadcast tests. Before relying on the new functions for a real production, validate:

1. One, two and three RTMP destinations with independent ingest endpoints.
2. A destination going offline while another remains healthy.
3. CPU/GPU load, dropped frames, audio/video sync and thermal stability at 720p30, 1080p30 and 1080p60.
4. Replay segment playback in VLC and common browser players, including audio sync and segment rotation.
5. Audio low-cut and compressor settings with headphones, speech and music; avoid clipping.
6. Scheduler create/list/cancel/delete under two separate authenticated user accounts to confirm row isolation.
7. NDI reception and long-duration operation on the actual desktop hardware.

## Known architectural boundary

The current source is still captured by the browser compositor and passed to desktop FFmpeg as WebM chunks. Multi-destination mode starts one encoder process per destination. A future native GPU compositor and encode-once distribution layer would reduce overhead and improve professional-scale reliability.
