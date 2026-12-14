# DRIX STUDIO video editor — CapCut / Premiere feature audit

Audit date: 14 December 2026. Scope: current `main` video editor source plus the DRIX scene-analysis increment. This is a source audit, not a full production acceptance test.

## Implemented in the editor

| Capability | Current implementation | Boundary |
|---|---|---|
| Multitrack editing | V1/V2/V3 video lanes, caption lane, A1/A2/A3 audio lanes, drag placement, trim handles, track visibility/locking | Three video lanes are not an unlimited track graph. |
| Core editing | Split, duplicate, delete/ripple delete, move/nudge, trim, undo/redo, frame stepping, freeze-frame beat, source slip edits and adjacent roll edits | Dedicated slip/roll controls are frame-stepped; full trim monitor and drag-based roll/slip tools are not implemented. |
| Playback and preview | Program monitor, sequence playhead, overlays, captions, multiple active video layers, monitor zoom and aspect presets | Browser codec/CORS behavior varies by source. |
| Motion and speed | Transform, opacity, rotation, flip, keyframe transform, speed curves and speed presets | No general Bezier keyframe graph or arbitrary effect-parameter animation. |
| Transitions and effects | Cross dissolve, dip-to-black/white, slide, zoom, effect presets, blur, grain, glow, vignette and chromatic effects | Not an After Effects-style node compositor or third-party effect host. |
| Colour | Exposure/contrast/saturation/temperature/tint/highlights/shadows, color presets, .cube import workflow and live RGB/luma scope | Full 32-bit float/HDR-managed finishing and validated display calibration are not established. |
| Keying and graphics | Chroma-key controls, image overlays, text layers, canvas shapes, lower thirds, title styles and safe guides | No semantic subject/object tracking or full roto brush. |
| Captions | Manual caption cues, cloud speech-to-text via `/api/transcribe`, subtitle import/export (SRT/VTT), caption styling and timeline caption lane | Provider availability, word-level transcript editing and multilingual translation are not established by this editor source alone. |
| Audio | Source audio controls, music/stem tracks, waveform analysis, fades, mute, audio extraction to WAV, built-in SFX and silence analysis/auto-cut | This is not a replacement for the dedicated DRIX audio-engineering workstation. |
| Project workflow | Autosave, manual save, undo/redo, markers, version snapshots, project restore and asset library | Version snapshots are limited and are not a collaborative source-control system. |
| Export | Local browser render for supported linear timelines, cloud FFmpeg render jobs, 720p/1080p/1440p/4K choices and frame-rate choices | Local render has documented arrangement limits; cloud render availability depends on deployment/worker configuration. |
| Scene intelligence (new) | Downscaled frame luminance-histogram analysis, candidate scene boundaries, split-at-detected-scenes action and sampled exposure/clipping screening | Heuristic editorial assistance, not semantic AI; review suggested cuts. |
| Reframing (new) | Centered crop application for 16:9, 9:16, 4:5 and 1:1 using the selected clip transform | Does not detect or track faces/subjects; adjust framing manually. |

## Not yet delivered as complete CapCut / Premiere parity

These items must remain labelled as gaps until their full implementation and acceptance tests exist:

1. Full multicamera sequence with synchronized source angles, angle viewer, automatic sync and dedicated live angle switching. A manual V2/V3-to-V1 program cut action now exists, but source synchronization and an angle viewer do not.
2. Proxy media generation, proxy attachment/relinking, resolution switching and proxy-aware export.
3. Motion-compensated stabilization and rolling-shutter correction.
4. Semantic AI subject tracking, face tracking, object removal and automatic subject-aware reframing.
5. Full speech-to-text transcription, word-level transcript editing, multilingual translation and caption timing QA.
6. Generative video/image/audio creation and AI avatar workflows.
7. Advanced rotoscoping, object masks, planar tracking and compositing.
8. Full professional keyframe graph with Bezier handles, easing curves, motion paths and effect parameter automation.
9. Slip, slide, roll and trim-monitor editing with professional keyboard-driven trim modes.
10. Full multichannel audio mapping, surround monitoring and immersive delivery.
11. Render queue batching, render-region previews, resumable exports and complete render parity for every layered effect.
12. Native GPU accelerated decode/encode and hardware-specific codec validation.
13. Third-party video effect/plugin hosting and Adobe interchange/project compatibility.
14. Built-in team review, frame-accurate comments, shared production locks and collaborative version history.
15. Broadcast-grade HDR colour management, scopes, legal-range checking and calibrated output validation.\n16. Dedicated slide edits, dynamic trim monitor, drag-based slip/roll controls and full professional keyboard trim modes.

## New implementation in this increment\n\n- Added frame-stepped source slip editing. It changes a selected clip's source in/out points while preserving its timeline placement and duration, and refuses to cross source-media boundaries.\n- Added adjacent roll editing. It adjusts the outgoing and incoming source points together, shifts the next clip's timeline start by the corresponding frame amount, and preserves the sequence end. The operation requires directly adjacent clips on the same unlocked track and participates in the existing undo/redo history.

- Added `src/lib/video-intelligence.ts` with a browser-side video frame sampler, luminance histogram scene-change detector and sampled exposure/clipping measurements.
- Frame metadata/seek listeners are registered before load/seek operations to avoid missing fast media events; timeouts and decoder errors return actionable UI errors.
- Added a Pro Tools inspector tab to the existing Video Editor.
- Added a reviewable scene-boundary list and an action that splits the selected clip at detected source-time boundaries while preserving its clip settings and timeline placement.
- Added centered aspect-ratio crop presets for the selected clip.
- Added manual multi-angle program cuts: a selected V2/V3 camera clip can be cut onto V1 at the playhead, preserving the outgoing V1 segment and its remaining tail.
- Added explicit UI copy describing heuristic limitations and native/service integration gaps.

## Acceptance requirements before calling the editor production-complete

- Run typecheck, lint, unit tests and production build.
- Test scene detection on local files and CORS-enabled remote media, plus unsupported-codec and seek-error paths.
- Verify that scene splits preserve source trims, speed, track, start-time placement, audio settings, effects, colour and keyframes; then save, reload, undo and redo.
- Compare monitor output against local/cloud exports for every effect, transform, caption, overlay and transition.
- Validate 4K/HDR/codec behavior on supported Windows desktop hardware.
- Build and test multicam, proxy, stabilization, semantic AI and collaborative workflows as separate real implementations rather than UI-only placeholders.

## Engineering honesty

A feature name, panel, or settings control is not proof of a working processing engine. Do not describe scene histogram comparison as semantic AI, centered cropping as subject tracking, browser rendering as native GPU rendering, or multiple visible tracks as a complete multicamera editor.


## DRIX Editorial Intelligence increment

- Added `src/lib/video-intelligence-pro.ts`: deterministic frame classification, clipping-risk findings, motion-variation screening, coarse continuity comparisons, caption-keyword pacing cues, a basic multicam image-quality score, frame-signature comparison, a non-destructive EditPilot intent parser, and explicit implementation status for all ten requested systems.
- Connected the selected-clip scene scan to a DRIX Editorial Intelligence report in the Pro inspector. The report shows measured frame metrics, review findings, a coarse director score, and transparent status for each system.
- The ten systems are Semantic Scene Understanding, Multi-Subject Tracking, Intelligent Multicam Director, Advanced Rotoscoping, Motion-Aware Stabilization, DRIX Continuity Brain, DRIX EmotionFlow, DRIX Frame DNA, DRIX Motion Recovery and DRIX EditPilot.
- Honest implementation boundary: the current browser-side analysis is assistive and deterministic. It does not claim object identity tracking, segmentation/rotoscoping, optical-flow stabilization, temporal frame synthesis, automatic multicamera synchronization or autonomous timeline edits. Those require dedicated trained models and/or native GPU processing and renderer integration.
- Added automated tests for the analysis report, continuity warnings, caption cue classification, ten-system status inventory and safe EditPilot intent parsing.
